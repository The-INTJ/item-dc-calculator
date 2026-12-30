import { offset } from './calendar';
import { credit, daily, expenditure } from './energy';
import { netTarget, planAt } from './plans';
import type { Day, Mode, Plan, Snapshot } from './types';

export const outcomes = {
  good: 'Goal met', close: 'Off target', maintain: 'Maintenance', miss: 'Miss', setback: 'Multi-day miss',
  cheat: 'Cheat day',
};
export type Outcome = keyof typeof outcomes;
type Samples = Record<'cut' | 'bulk', number[]>;
export interface Result {
  mode: Mode;
  balance: number;
  net: number;
  target: number;
  band: number;
  rawOutcome: Exclude<Outcome, 'cheat'>;
  outcome: Outcome;
  carriedIn: number;
  remaining: number;
  pace: number;
  samples: number;
}

export function splitResult({ carriedIn, rawOutcome, outcome }: Result) {
  return carriedIn !== 0 && outcome !== 'cheat' && rawOutcome !== 'setback' && rawOutcome !== 'miss';
}

export function outcomeLabel(result: Result) {
  const { mode, outcome } = result;
  if (splitResult(result)) return outcome === 'miss' ? 'Carryover miss' : outcomes[outcome];
  if (outcome !== 'close') return outcomes[outcome];
  return mode === 'cut' ? 'Still cutting' : mode === 'bulk' ? 'Still bulking' : 'Outside range';
}

export interface Recovery {
  start: string;
  remaining: number;
  direction: number;
  pace: number;
  returned?: string;
  estimate?: string;
  stopped?: string;
}
export interface Progress {
  results: Map<string, Result>;
  recoveries: Map<string, Recovery>;
  active?: Recovery;
  preview?: Result;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}

function classify(plan: Plan, balance: number, net: number, pace: number): Result['rawOutcome'] {
  const { mode, maintenanceBand, targets } = plan;
  if (Math.abs(balance) <= maintenanceBand) return 'maintain';
  if (mode !== 'maintain' && (balance < 0) === (mode === 'cut')) {
    return (mode === 'cut' ? net <= targets.cut : net >= targets.bulk) ? 'good' : 'close';
  }
  if (Math.abs(balance) > pace) return 'setback';
  return mode === 'maintain' ? 'close' : 'miss';
}

function assess(day: Day, plan: Plan, history: Samples, prior?: Recovery): Result | undefined {
  const balance = daily(day);
  if (balance == null) return;
  const breakEvenNet = expenditure(day) - credit(day);
  const net = balance + breakEvenNet;
  // A surplus takes deficit days to offset, and vice versa. Maintenance
  // borrows the corresponding directional history instead of near-zero days.
  const direction = plan.mode === 'maintain' ? balance > 0 ? 'cut' : 'bulk' : plan.mode;
  const sample = history[direction];
  const gap = Math.abs(breakEvenNet - plan.targets[direction]);
  const pace = sample.length ? median(sample) : Math.max(1, plan.maintenanceBand, gap);
  const rawOutcome = classify(plan, balance, net, pace);
  const carriedIn = prior ? prior.remaining * prior.direction : 0;
  const result: Result = { mode: plan.mode, balance, net, target: netTarget(plan, day), band: plan.maintenanceBand,
    rawOutcome, outcome: day.cheatDay ? 'cheat' : rawOutcome, carriedIn, remaining: 0, pace, samples: sample.length };
  if (splitResult(result)) {
    const adjusted = afterCarry(balance, carriedIn);
    // Only exact payoff turns the adjusted half blue. A nonzero balance
    // inside the band stays orange, and a surplus beyond it is a miss.
    const grade = classify(plan, adjusted, net + carriedIn, pace);
    if (adjusted === 0) result.outcome = 'maintain';
    else if (adjusted * Math.sign(carriedIn) > result.band) result.outcome = 'miss';
    else result.outcome = grade === 'good' ? 'good' : 'close';
  }
  return result;
}

// Fractional meal values can leave a sub-microcalorie residue at exact payoff.
function afterCarry(balance: number, carriedIn: number) {
  const sum = balance + carriedIn;
  return Math.abs(sum) < 1e-7 ? 0 : sum;
}

function recover(date: string, result: Result, prior?: Recovery): Recovery | undefined {
  const { balance, pace, rawOutcome, mode, outcome } = result;
  let loss = Math.abs(balance);
  if (prior) {
    const left = afterCarry(balance, result.carriedIn) * prior.direction;
    prior.remaining = Math.max(0, left);
    if (left > 0) return prior;
    prior.returned = date;
    // In Maintain, only an overshoot can start an opposite recovery.
    loss = -left;
  }
  const cheatSurplus = outcome === 'cheat' && mode !== 'bulk' && balance > 0;
  const setback = rawOutcome === 'setback' && loss > Math.max(result.band, pace);
  if (loss > 0 && (cheatSurplus || setback)) {
    return { start: date, remaining: loss, direction: Math.sign(balance), pace };
  }
}

// Recovery links the whole stretch to its eventual return. Each result keeps
// its own end-of-day amount so later offsets never repaint earlier misses.
export function progress(data: Snapshot): Progress {
  const results = new Map<string, Result>();
  const recoveries = new Map<string, Recovery>();
  const history: Samples = { cut: [], bulk: [] };
  let active: Recovery | undefined;
  let preview: Result | undefined;
  const plans = data.plans ?? [];
  let index = 0;
  function advance(date: string) {
    while (index + 1 < plans.length && plans[index + 1].from <= date) {
      if (active && plans[index].mode !== plans[index + 1].mode) {
        active.stopped = plans[index + 1].from;
        active = undefined;
      }
      index++;
    }
  }
  for (const day of data.days) {
    const { date } = day;
    advance(date);
    const result = assess(day, plans[index] ?? planAt(data, date), history, active);
    if (!result) continue;
    const today = date === data.today;
    const next = recover(date, result, today && active ? { ...active } : active);
    result.remaining = next?.remaining ?? 0;
    if (today) {
      preview = result;
      continue;
    }
    results.set(date, result);
    const recovery = next ?? active;
    if (recovery) recoveries.set(date, recovery);
    active = next;
    const { mode, rawOutcome, balance } = result;
    if (rawOutcome === 'good' && mode !== 'maintain') {
      history[mode].push(Math.abs(balance));
      if (history[mode].length > 14) history[mode].shift();
    }
  }
  advance(data.today);
  if (active) {
    const skip = data.days.some(d => d.date === data.today && d.status === 'partial') ? 1 : 0;
    const days = Math.ceil(active.remaining / active.pace);
    const distance = days - 1 + skip;
    if (distance <= (Date.parse('9999-12-31') - Date.parse(data.today)) / 86400000) {
      active.estimate = offset(data.today, distance);
    }
  }
  return { results, recoveries, active, preview };
}
