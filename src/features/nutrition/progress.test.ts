import { describe, expect, it } from 'vitest';
import { offset } from './calendar';
import { checkIn } from './checkIn';
import { emptyDay, emptyLedger, expenditure } from './energy';
import { applyChanges, running } from './ledger';
import { planAt, savePlan } from './plans';
import { progress } from './progress';
import { validate } from './server/validation';
import type { Day, Mode, Settings, Snapshot } from './types';

const start = '2026-01-01';
const date = (index: number) => offset(start, index);
const settings: Settings = { resting: 1900, active: 200, weeklyGoal: 0, goals: { calories: 1600 }, bulk: false };
function day(index: number, calories: number): Day {
  return { ...emptyDay(date(index), settings), meals: [{
    id: crypto.randomUUID(), name: 'Test meal', source: 'reported', time: '12:00', values: { calories },
  }] };
}

function diary(mode: Mode, ...calories: number[]): Snapshot {
  const days = calories.map((value, i) => day(i, value));
  return { ...emptyLedger(), version: 1, settings: { ...settings, mode, targets: { cut: 1600, bulk: 2450 } },
    today: date(days.length), time: '12:30', running: 0, days };
}

describe('daily energy and target attainment', () => {
  it.each([
    ['cut', 1500, 'good'], ['cut', 1600, 'good'], ['cut', 1800, 'close'], ['cut', 1999, 'close'],
    ['cut', 2000, 'maintain'], ['cut', 2200, 'maintain'], ['cut', 2201, 'miss'],
    ['cut', 2600, 'miss'], ['cut', 2601, 'setback'],
    ['bulk', 2600, 'good'], ['bulk', 2450, 'good'], ['bulk', 2300, 'close'], ['bulk', 2200, 'maintain'],
    ['bulk', 2000, 'maintain'], ['bulk', 1999, 'miss'], ['bulk', 1750, 'miss'], ['bulk', 1749, 'setback'],
    ['maintain', 2100, 'maintain'], ['maintain', 2200, 'maintain'], ['maintain', 2000, 'maintain'],
    ['maintain', 1900, 'close'], ['maintain', 2300, 'close'], ['maintain', 1700, 'setback'], ['maintain', 2700, 'setback'],
  ] as const)('%s with %i kcal is %s', (mode, kcal, outcome) => {
    const result = progress(diary(mode, kcal)).results.get(start);
    expect(result).toMatchObject({ outcome, balance: kcal - 2100, net: kcal });
  });

  it('uses 2,100 without readings and keeps net credit separate from full burn', () => {
    expect(expenditure(emptyDay(start, emptyLedger().settings))).toBe(2100);
    const data = diary('cut', 1800, 2260, 2060, 1600);
    data.days[1].energy = data.days[2].energy = { source: 'health', active: 500, workout: 100 };
    data.days[3].energy = { source: 'manual', total: 1350 };
    const { results } = progress(data);
    expect(results.get(start)).toMatchObject({ net: 1800, balance: -300, outcome: 'close', target: 1600 });
    expect(results.get(date(1))).toMatchObject({ net: 1800, balance: -140, outcome: 'close' });
    expect(results.get(date(2))).toMatchObject({ net: 1600, balance: -340, outcome: 'good' });
    expect(results.get(date(3))).toMatchObject({ net: 1600, balance: 250, outcome: 'miss' });
  });

  it('uses burn for Maintain, including workout and discounted credit exactly once', () => {
    const data = diary('maintain', 2400);
    data.days[0].energy = { source: 'health', active: 500, workout: 100 };
    data.today = start;
    expect(checkIn(data).current).toMatchObject({ netTarget: 1940, foodTarget: 2400, netMinusTarget: 0 });
    expect(progress(data).preview).toMatchObject({ outcome: 'maintain', target: 1940, balance: 0 });
  });
});

describe('typical daily progress and recovery', () => {
  it('uses a rolling, backward-only median of 14 hits and ignores misses, yellow, partial and open days', () => {
    const data = diary('cut', 400, ...Array(7).fill(1600), 1800, 1300, ...Array(7).fill(1400), 2700, 2701, 0);
    data.days[9].status = 'partial';
    data.today = date(19);
    const { results, active, preview } = progress(data);
    expect(results.get(date(17))).toMatchObject({ outcome: 'miss', samples: 14, pace: 600 });
    expect(results.get(date(18))).toMatchObject({ outcome: 'setback', samples: 14, pace: 600 });
    expect(results.has(data.today)).toBe(false);
    expect(preview?.outcome).toBe('good');
    expect(active).toMatchObject({ remaining: 601, estimate: date(20) });
  });

  it('combines consecutive setbacks, counts actual offset even on yellow days, and replays edits', () => {
    const data = diary('cut', 1600, 2900, 2700, 1800, 1500, 1500, 1600);
    data.days[4].status = 'partial';
    const report = progress(data);
    expect(report.recoveries.get(date(1))).toMatchObject({ start: date(1), remaining: 0, returned: date(6) });
    expect(report.recoveries.get(date(2))).toBe(report.recoveries.get(date(6)));
    expect(report.active).toBeUndefined();
    data.days[5] = day(5, 1800);
    expect(progress(data).active).toMatchObject({ remaining: 300, estimate: date(7) });
    data.days[1].status = 'partial';
    expect(progress(data).recoveries.get(date(2))?.returned).toBe(date(5));
  });

  it('recovers in bulk and handles both directions in Maintain using matching historical samples', () => {
    const data = diary('bulk', 2600, 1500, 2450, 2350, 1200, 2800, 1400, 1650, 2550);
    savePlan(data, { ...data.settings, mode: 'cut' }, date(4));
    savePlan(data, { ...data.settings, mode: 'maintain' }, date(5));
    const report = progress(data);
    expect(report.recoveries.get(date(1))?.returned).toBe(date(3));
    expect(report.results.get(date(5))).toMatchObject({ outcome: 'close', pace: 900 });
    expect(report.results.get(date(6))).toMatchObject({ outcome: 'setback', pace: 425 });
    expect(report.active?.remaining).toBe(700);
  });

  it('ends an old forecast even if a new mode had no logged days', () => {
    const data = diary('cut', 3000);
    data.today = date(5);
    savePlan(data, { ...data.settings, mode: 'bulk' }, date(2));
    savePlan(data, { ...data.settings, mode: 'cut' }, date(4));
    const report = progress(data);
    expect(report.recoveries.get(start)?.stopped).toBe(date(2));
    expect(report.active).toBeUndefined();
  });

  it('avoids double-counting a large opposite swing in Maintain', () => {
    const even = progress(diary('maintain', 3000, 1200));
    expect(even.active).toBeUndefined();
    expect(even.recoveries.get(start)?.returned).toBe(date(1));
    const overshot = progress(diary('maintain', 3000, 700));
    expect(overshot.active).toMatchObject({ start: date(1), remaining: 500, pace: 350 });
  });

  it('skips an explicitly partial today and forecasts across a month boundary', () => {
    const data = diary('cut', 1600, 3000, 1000);
    data.today = '2026-01-31';
    data.days[2] = { ...data.days[2], date: data.today, status: 'partial' };
    expect(progress(data).active?.estimate).toBe('2026-02-02');
  });
});

describe('effective dates and compatibility', () => {
  it('can explicitly set a goal from a selected day until the next switch without changing the ledger totals', () => {
    const data = diary('cut', 1800, 1800, 1800, 1800);
    savePlan(data, { ...data.settings, mode: 'bulk' }, date(3));
    const goal = { mode: 'maintain' as const, targets: { cut: 1500, bulk: 2500 }, maintenanceBand: 75 };
    const changes = [{ op: 'goal' as const, from: date(1), goal }];
    const { ledger, days } = applyChanges(data, data.days, changes, data.today, data.today);
    expect([0, 1, 2, 3, 4].map(i => planAt(ledger, date(i)).mode))
      .toEqual(['cut', 'maintain', 'maintain', 'bulk', 'bulk']);
    expect(ledger.settings).toEqual(data.settings);
    expect(ledger.balance).toEqual(data.balance);
    expect(days.map(d => d.date)).toEqual([data.today]);
    const payload = { requestId: crypto.randomUUID(), changes, version: data.version };
    expect(validate(payload, data.today)).toEqual(payload);
    expect(() => validate(payload, start)).toThrow();
  });

  it('uses the newest selected plan for today and preserves earlier days when switching on an empty date', () => {
    const data = diary('cut', 1600);
    const goal = { mode: 'bulk' as const, targets: { cut: 1600, bulk: 2550 }, maintenanceBand: 100 };
    const { ledger } = applyChanges(data, [], [{ op: 'goal', from: date(4), goal }], date(7), date(7));
    expect(ledger.settings.goals.calories).toBe(2550);
    const past = day(2, 1800);
    const future = day(9, 2650);
    const changes = [past, future].map(d => ({ op: 'add' as const, date: d.date, meal: d.meals[0] }));
    const result = applyChanges(ledger, [], changes, date(10), date(10));
    const report = progress({ ...data, ...result.ledger, today: date(10), days: [past, future] });
    expect(report.results.get(date(2))).toMatchObject({ outcome: 'close', mode: 'cut', target: 1600 });
    expect(report.results.get(date(9))).toMatchObject({ outcome: 'good', mode: 'bulk', target: 2550 });
  });

  it('preserves legacy Cut, same-day changes, target edits and backfilled dates across a switch', () => {
    const data = diary('cut', 1550, 1800);
    data.settings = settings;
    const old = progress(data).results;
    const change = { ...settings, mode: 'bulk' as const, targets: { cut: 1450, bulk: 2500 }, maintenanceBand: 50 };
    const updated = applyChanges(data, [], [{ op: 'settings', settings: change }], date(3), date(3)).ledger;
    expect(updated.settings).toMatchObject({ bulk: true, goals: { calories: 2500 } });
    expect(progress({ ...data, ...updated }).results).toEqual(old);
    expect(planAt(updated, date(2))).toMatchObject({ mode: 'cut', targets: { cut: 1600 } });
    expect(planAt(updated, date(3))).toMatchObject({ mode: 'bulk', targets: { bulk: 2500 } });
    expect(planAt(updated, date(30)).mode).toBe('bulk');
    savePlan(updated, { ...change, mode: 'maintain' }, date(3));
    expect(updated.plans).toHaveLength(2);
    expect(updated.settings.goals.calories).toBeUndefined();
    expect(planAt(updated, date(3)).mode).toBe('maintain');
    savePlan(updated, { ...change, mode: 'cut' }, date(5));
    expect(planAt(updated, date(3)).mode).toBe('maintain');
    expect(updated.settings.goals.calories).toBe(1450);
    expect(planAt(updated, start).targets.cut).toBe(1600);
  });

  it('keeps the closed balance and past baselines when updating the fallback today', () => {
    const data = diary('cut', 1800, 1800);
    data.settings.active = 500;
    data.days.forEach(d => { d.baseline.active = 500; });
    data.balance.value = -1200;
    const { ledger, days } = applyChanges(data, data.days, [
      { op: 'settings', settings: { ...settings, mode: 'bulk', goals: { calories: 2450 } } },
      { op: 'day', status: 'auto', date: start },
    ], date(1), date(1));
    expect(expenditure(days.find(d => d.date === start)!)).toBe(2400);
    expect(expenditure(days.find(d => d.date === date(1))!)).toBe(2100);
    expect(running(ledger, days.find(d => d.date === date(1))!)).toBe(-600);
    expect(ledger.balance.value).toBe(-900);
  });

  it('accepts the existing API and new profiles and rejects bad modes and ranges', () => {
    const parse = (s: unknown) => validate({ requestId: crypto.randomUUID(), version: 1,
      changes: [{ op: 'settings', settings: s }] }, start);
    expect(parse(settings)).toBeDefined();
    expect(parse({ ...settings, mode: 'maintain', maintenanceBand: 0, targets: { cut: 1600, bulk: 2450 } })).toBeDefined();
    expect(() => parse({ ...settings, mode: 'fast' })).toThrow();
    expect(() => parse({ ...settings, maintenanceBand: -1 })).toThrow();
    expect(() => parse({ ...settings, targets: { cut: 2000, bulk: 0 } })).toThrow();
  });
});
