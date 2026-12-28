import type { Day, Ledger, Settings, Values } from './types';
import type { Key } from './content';

export function emptyLedger(): Ledger {
  return {
    version: 0,
    settings: { bulk: false, resting: 1900, active: 500, weeklyGoal: 0, goals: {} },
    balance: { value: 0, since: null },
    lifetime: { calories: 0, protein: 0, meals: 0, days: 0 },
    events: [],
  };
}

export function emptyDay(date: string, { resting, active }: Settings): Day {
  return { date, baseline: { resting, active }, status: 'auto', meals: [], energy: null };
}

export function totals(day: Day) {
  const sum: Values = {};
  for (const { values } of day.meals) {
    for (const [name, value] of Object.entries(values)) {
      const k = name as Key;
      sum[k] = (sum[k] ?? 0) + value;
    }
  }
  return sum;
}

export function expenditure(day: Day, through?: string) {
  const { energy, baseline } = day;
  const fraction = through ? (+through.slice(0, 2) * 60 + +through.slice(-2)) / 1440 : 1;
  // Imported readings already represent energy recorded through the latest sync.
  return Math.round(energy?.total ?? (
    (energy?.resting ?? baseline.resting * fraction) +
    Math.max(energy?.workout ?? 0, energy?.active ?? baseline.active * fraction)
  ));
}

// Only logged activity earns credit toward the net target. A fallback baseline
// estimates expenditure, but isn't evidence that a workout happened.
export function credit(day: Day) {
  const workout = day.energy?.workout ?? 0;
  const extra = Math.max(0, (day.energy?.active ?? 0) - workout);
  return Math.round(workout + (day.energy?.source === 'health' ? 0.9 : 1) * extra);
}

export function daily(day: Day, through?: string) {
  if (day.status === 'partial' || (day.status === 'auto' && !day.meals.length)) return null;
  return day.meals.reduce((n, m) => n + m.values.calories, 0) - expenditure(day, through);
}

export function contribution(day: Day, since: string | null) {
  return since && day.date < since ? 0 : daily(day) ?? 0;
}

export function tone(n: number, bulk: boolean) {
  if (Math.round(n) === 0) return 'maintain';
  return (n > 0) === bulk ? 'good' : 'over';
}

export function label(n: number) {
  if (Math.round(n) === 0) return 'Maintenance';
  return n < 0 ? 'Deficit' : 'Surplus';
}

export function fmt(value: number, digits = 0) {
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}

export function signed(n: number) {
  const whole = Math.round(n);
  return (whole < 0 ? '−' : whole > 0 ? '+' : '') + fmt(Math.abs(whole));
}
