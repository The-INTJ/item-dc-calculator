import { offset } from './calendar';
import { credit, daily, expenditure } from './energy';
import { netTarget, planAt } from './plans';
import type { Day, Mode, Plan, Snapshot } from './types';

export const outcomes = {
  good: 'Goal met', close: 'Off target', maintain: 'Maintenance', miss: 'Miss', setback: 'Multi-day miss',
};
export type Outcome = keyof typeof outcomes;
type Samples = Record<'cut' | 'bulk', number[]>;
export interface Result {
  mode: Mode;
  balance: number;
  net: number;
  target: number;
  band: number;
  outcome: Outcome;
  pace: number;
  samples: number;
}

export function outcomeLabel({ mode, outcome }: Result) {
  if (outcome !== 'close') return outcomes[outcome];
  return mode === 'cut' ? 'Still cutting' : mode === 'bulk' ? 'Still bulking' : 'Outside range';
}

export interface Recovery {
  start: string;
  remaining: number;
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

function classify(plan: Plan, balance: number, net: number, pace: number): Outcome {
  const { mode, maintenanceBand, targets } = plan;
  if (Math.abs(balance) <= maintenanceBand) return 'maintain';
  if (mode !== 'maintain' && (balance < 0) === (mode === 'cut')) {
    return (mode === 'cut' ? net <= targets.cut : net >= targets.bulk) ? 'good' : 'close';
  }
  if (Math.abs(balance) > pace) return 'setback';
  return mode === 'maintain' ? 'close' : 'miss';
}

function assess(day: Day, plan: Plan, history: Samples): Result | undefined {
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
  const outcome = classify(plan, balance, net, pace);
  return { mode: plan.mode, balance, net, target: netTarget(plan, day), band: plan.maintenanceBand,
    outcome, pace, samples: sample.length };
}

// Replay the ordered diary before applying any month or chart filters. The
// shared recovery object links a red date and each offset to the same return.
export function progress(data: Snapshot): Progress {
  const results = new Map<string, Result>();
  const recoveries = new Map<string, Recovery>();
  const history: Samples = { cut: [], bulk: [] };
  let active: Recovery | undefined;
  let preview: Result | undefined;
  let direction = 0;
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
    const result = assess(day, plans[index] ?? planAt(data, date), history);
    if (!result) continue;
    if (date === data.today) {
      preview = result;
      continue;
    }
    results.set(date, result);
    const { mode, outcome, balance, pace } = result;
    if (outcome === 'good' && mode !== 'maintain') {
      history[mode].push(Math.abs(balance));
      if (history[mode].length > 14) history[mode].shift();
    }
    let loss = Math.abs(balance);
    if (active) {
      active.remaining += balance * direction;
      if (active.remaining <= 0) {
        // A large opposite swing in Maintain can cross zero. Only the
        // remainder can open a second setback. Don't count the offset twice.
        loss = -active.remaining;
        active.remaining = 0;
        active.returned = date;
        recoveries.set(date, active);
        active = undefined;
      }
    }
    if (outcome === 'setback' && !active && loss > Math.max(result.band, pace)) {
      direction = Math.sign(balance);
      active = { start: date, remaining: loss, pace };
    }
    if (active) recoveries.set(date, active);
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
