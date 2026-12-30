import { describe, expect, it } from 'vitest';
import { eastern, monday, offset } from './calendar';
import { credit, daily, emptyDay, emptyLedger, expenditure, label, signed, totals } from './energy';
import { applyChanges, running } from './ledger';
import { validate } from './server/validation';
import type { Change, Day, Ledger, Meal } from './types';

const today = '2025-01-06';
const yesterday = '2025-01-05';
const now = today + 'T16:00:00Z';

function meal(calories: number, time = '12:00'): Meal {
  return { id: crypto.randomUUID(), name: 'Fixture', time, source: 'reported', values: { calories, protein: 15 } };
}

function log(kcal: number, date = yesterday): Change {
  return { op: 'add', date, meal: meal(kcal) };
}

function diary() {
  let ledger: Ledger = emptyLedger();
  // These accounting fixtures predate the 2,100 kcal fallback.
  ledger.settings.active = 500;
  const days = new Map<string, Day>();
  return {
    change(...changes: Change[]) {
      const result = applyChanges(ledger, [...days.values()], changes, today, now);
      ledger = result.ledger;
      for (const d of result.days) days.set(d.date, d);
      return running(ledger, days.get(today)!);
    },
    get ledger() { return ledger; },
    get days() { return days; },
  };
}

describe('energy diary', () => {
  it('uses signed energy, display mode never changes the arithmetic', () => {
    expect(signed(-600)).toBe('−600');
    expect(signed(600)).toBe('+600');
    expect(label(-600)).toBe('Deficit');
    expect(label(600)).toBe('Surplus');
    expect(label(0)).toBe('Maintenance');
  });

  it('keeps the seven-day example at −600 going into Monday', () => {
    const d = diary();
    const net = [-500, -700, -300, -600, 2200, -300, -400];
    const result = d.change(...net.map((n, i) => log(2400 + n, offset(today, i - 7))));
    expect(result).toBe(-600);
    expect(d.change(log(1100, today))).toBe(-600);
    expect(d.ledger.balance.value).toBe(-1900);
    expect(d.ledger.lifetime.days).toBe(8);
    expect(monday(today)).toBe(today);
    expect(monday(yesterday)).toBe('2024-12-30');
  });

  it('does not cap a large overage and does not count unlogged dates', () => {
    const d = diary();
    expect(d.change(log(10000))).toBe(7600);
    expect(d.change({ op: 'day', date: '2024-12-31', energy: { source: 'health', active: 800 } })).toBe(7600);
    expect(d.change({ op: 'day', date: yesterday, status: 'partial' })).toBe(0);
    expect(d.ledger.lifetime.calories).toBe(10000);
    expect(d.change({ op: 'day', date: yesterday, status: 'auto' })).toBe(7600);
  });

  it('keeps cheat days separate from meals, expenditure, status, weight and signed totals', () => {
    const d = diary();
    const energy = { source: 'manual' as const, total: 2000 };
    const toggle = (cheatDay: boolean): Change => ({ op: 'day', date: yesterday, cheatDay });
    expect(d.change(toggle(true))).toBe(0);
    expect(daily(d.days.get(yesterday)!)).toBeNull();
    expect(d.change(log(3000), { op: 'day', date: yesterday, energy, weightLb: 175 })).toBe(1000);
    expect(d.days.get(yesterday)).toMatchObject({ cheatDay: true, status: 'auto', weightLb: 175, energy });
    const before = structuredClone(d.ledger.lifetime);
    expect(d.change(toggle(false))).toBe(1000);
    expect(d.days.get(yesterday)).toMatchObject({ cheatDay: false, status: 'auto', weightLb: 175, energy });
    expect(d.change(toggle(true), { op: 'day', date: yesterday, status: 'partial' })).toBe(0);
    expect(d.days.get(yesterday)?.cheatDay).toBe(true);
    expect(d.ledger.lifetime).toEqual(before);
  });

  it('handles backfill across midnight, timestamp moves and deleting the only meal', () => {
    const d = diary();
    const late = meal(1300, '23:00');
    const after = meal(2700, '01:30');
    expect(d.change(log(700), { op: 'add', date: yesterday, meal: late }, { op: 'add', date: today, meal: after })).toBe(-400);
    expect(d.change({ op: 'edit', date: yesterday, previousDate: yesterday, meal: { ...late, values: { calories: 1600 } } })).toBe(-100);
    expect(d.change({ op: 'edit', previousDate: today, date: yesterday, meal: { ...after, time: '23:59' } })).toBe(2600);
    expect(d.ledger.lifetime).toEqual({ days: 1, meals: 3, calories: 5000, protein: 30 });
    expect(d.change({ op: 'delete', date: yesterday, id: after.id })).toBe(-100);
    expect(() => d.change({ op: 'delete', date: yesterday, id: after.id })).toThrow();
    expect(d.ledger.lifetime.meals).toBe(2);
  });

  it('closes once on rollover without rewriting yesterday', () => {
    const d = diary();
    d.change(log(2100, today));
    const tomorrow = emptyDay(offset(today, 1), d.ledger.settings);
    expect(running(d.ledger, tomorrow)).toBe(-300);
    expect(running(d.ledger, tomorrow)).toBe(-300);
  });

  it('applies corrections to the current period and undoes a reset including intervening edits', () => {
    const d = diary();
    expect(d.change(log(1300), log(300, today))).toBe(-1100);
    expect(d.change({ op: 'balance', action: 'reset' })).toBe(0);
    expect(d.change(log(420), log(300, today))).toBe(0);
    expect(d.ledger.lifetime.calories).toBe(2320);
    expect(d.change({ op: 'balance', action: 'undo' })).toBe(-680);
    expect(d.change({ op: 'balance', action: 'set', amount: -300 })).toBe(-300);
    expect(d.change({ op: 'balance', action: 'adjust', amount: 400 })).toBe(100);
    expect(d.change(log(900))).toBe(100);
    expect(d.ledger.events).toHaveLength(4);
  });

  it('uses the full burn for balance and discounts only non-workout Apple energy for the target', () => {
    const d = diary();
    const energy = { resting: 1900, active: 600, workout: 200, source: 'health' as const };
    expect(d.change(log(1800), { op: 'day', date: yesterday, energy })).toBe(-700);
    const day = d.days.get(yesterday)!;
    expect(credit(day)).toBe(560);
    expect(credit({ ...day, energy: { ...energy, active: 110 } })).toBe(200);
    expect(expenditure(day)).toBe(2500);
    expect(credit({ ...day, energy: null })).toBe(0);
    expect(expenditure({ ...day, energy: null }, '12:00')).toBe(1200);
    expect(d.change({ op: 'day', date: yesterday, energy: { total: 2000, source: 'manual' } })).toBe(-200);
  });

  it('keeps historical baselines, null days and unknown nutrients distinct', () => {
    const d = diary();
    d.change(log(1600));
    expect(d.change({ op: 'settings', settings: { ...d.ledger.settings, resting: 2200 } })).toBe(-800);
    expect(daily(d.days.get(today)!)).toBeNull();
    expect(totals(d.days.get(yesterday)!)).toEqual({ calories: 1600, protein: 15 });
    expect(d.change({ op: 'day', date: yesterday, status: 'complete' })).toBe(-800);
  });

  it('resolves dates at Eastern midnight and through daylight saving changes', () => {
    expect(eastern(new Date('2026-07-20T03:59Z'))).toEqual({ today: '2026-07-19', time: '23:59' });
    expect(eastern(new Date('2026-12-28T05:00Z'))).toEqual({ today: '2026-12-28', time: '00:00' });
    expect(offset('2025-03-09', 1)).toBe('2025-03-10');
  });
});

describe('agent contract', () => {
  const payload = { requestId: crypto.randomUUID(), version: 0, changes: [log(2100)] };
  it('accepts explicit zero values, meal times, receipt IDs and nutrients', () => {
    expect(validate(payload, today)).toEqual(payload);
    expect(validate({ ...payload, changes: [log(0)] }, today).changes).toHaveLength(1);
  });
  it.each([true, false])('accepts cheatDay=%s as a standalone day change', cheatDay => {
    const changes = [{ op: 'day', date: today, cheatDay }];
    expect(validate({ ...payload, changes }, today).changes).toEqual(changes);
  });
  it.each([
    [], [log(-1)], [log(100, '2025-02-30')], [log(100, '2026-01-01')],
    [{ op: 'add', date: today, meal: meal(30, '25:01') }],
    [{ op: 'add', date: today, meal: { ...meal(10), values: { calories: 5, invalid: 0 } } }],
    [{ op: 'day', date: today, energy: { total: 123, active: 1, source: 'manual' } }],
    [{ op: 'day', date: today }], [{ op: 'day', date: today, cheatDay: 'true' }],
    [{ op: 'day', date: today, cheatDay: null }], [{ op: 'day', date: today, cheatDay: 0 }],
    [{ op: 'balance', action: 'set' }], [{ op: 'balance', action: 'reset', amount: 44 }],
  ].map(changes => ({ changes })))('rejects invalid input %#', ({ changes }) => {
    expect(() => validate({ ...payload, changes }, today)).toThrow();
  });
});
