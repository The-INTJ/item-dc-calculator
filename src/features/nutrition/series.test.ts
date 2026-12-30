import { describe, expect, it } from 'vitest';
import { checkIn } from './checkIn';
import { emptyDay, emptyLedger } from './energy';
import { applyChanges, running } from './ledger';
import { mean, movingAverage, runningPoints, series } from './series';
import type { Change, Day, Snapshot } from './types';

const today = '2026-06-19';
function sample(): Snapshot {
  const ledger = emptyLedger();
  const changes: Change[] = [
    { op: 'settings', settings: { ...ledger.settings, resting: 1800, active: 400, goals: { calories: 2100 } } },
    ...[17, 18, 19].map((n): Change => ({
      op: 'add', date: '2026-06-' + n,
      meal: { id: crypto.randomUUID(), source: 'reported', name: 'Test', time: '09:20',
        values: n === 18 ? { calories: 2000 } : { calories: 1300, protein: 101 } },
    })),
    { op: 'day', date: '2026-06-17', status: 'partial' },
    { op: 'day', date: today, energy: { active: 700, workout: 400, source: 'health' } },
  ];
  const result = applyChanges(ledger, [], changes, today, today + 'T16:00:00Z');
  const days = result.days.sort((a, b) => a.date.localeCompare(b.date));
  return { ...result.ledger, today, time: '12:00', days, running: running(result.ledger, days[2]) };
}

describe('agent check-in and trends', () => {
  it('exposes marked current and previous days without changing the closed series', () => {
    const data = sample();
    const before = checkIn(data);
    data.days[1].cheatDay = data.days[2].cheatDay = true;
    const after = checkIn(data);
    expect(after.current.cheatDay).toBe(true);
    expect(after.recent.map(day => day.cheatDay)).toEqual([false, true]);
    expect(after.week).toEqual(before.week);
    expect(after.running).toBe(before.running);
    expect(series(data.days, 'balance', data)).toEqual([{ date: '2026-06-18', value: -200 }]);
  });

  it('keeps today out of closed totals but displays the net food target and live estimate', () => {
    const data = sample();
    const result = checkIn(data);
    expect(result.running).toBe(-200);
    expect(result.week).toEqual({ from: '2026-06-15', closedDays: 1, balance: -200 });
    expect(result.current).toMatchObject({
      foodTarget: 2770, activityCredit: 670, netCalories: 630, balanceSoFar: -300, expenditureSoFar: 1600,
    });
    expect(result.lifetime).toMatchObject({ days: 3, meals: 3, calories: 4600 });
    expect(runningPoints(data)).toEqual([{ date: '2026-06-18', value: -200 }]);
  });

  it('skips unknown intake and missing dates in averages', () => {
    const data = sample();
    const days: Day[] = [emptyDay('2026-06-01', data.settings), ...data.days];
    expect(mean(series(days, 'protein', data))).toBe(101);
    expect(series(days, 'protein', data)).toHaveLength(2);
    expect(series(days, 'balance', data)).toHaveLength(1);
    expect(series(days, 'net', data).at(-1)?.value).toBe(630);
    expect(mean([])).toBeNull();
    expect(movingAverage([
      { date: '2026-06-01', value: 2 }, { date: '2026-06-07', value: 4 }, { date: '2026-06-08', value: 8 },
    ]).map(p => p.value)).toEqual([2, 3, 6]);
  });
});
