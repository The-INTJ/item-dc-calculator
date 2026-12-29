import { credit, expenditure } from './energy';
import type { CalorieGoal, Day, Ledger, Plan, Settings } from './types';

export const modes = { cut: 'Cut', maintain: 'Maintain', bulk: 'Bulk' };
export const defaultTargets = { cut: 1800, bulk: 2450 };
const firstDate = '1900-01-01';

export function planFrom(settings: Settings, from = firstDate): Plan {
  const { resting, active, weeklyGoal, maintenanceBand = 100 } = settings;
  const mode = settings.mode ?? (settings.bulk ? 'bulk' : 'cut');
  const targets = { ...(settings.targets ?? defaultTargets) };
  if (!settings.targets && mode !== 'maintain' && settings.goals.calories) {
    targets[mode] = settings.goals.calories;
  }
  return { from, mode, maintenanceBand, targets, weeklyGoal, resting, active };
}

export function planAt(ledger: Ledger, date: string) {
  return ledger.plans?.findLast(plan => plan.from <= date) ?? planFrom(ledger.settings);
}

function samePlan(a: Plan, b: Plan) {
  return a.mode === b.mode && a.maintenanceBand === b.maintenanceBand &&
    a.targets.cut === b.targets.cut && a.targets.bulk === b.targets.bulk &&
    a.weeklyGoal === b.weeklyGoal && a.resting === b.resting && a.active === b.active;
}

// Keep the previous profile as the baseline for legacy dates. A switch
// survives days with no meals, deletions and later imports.
function insert(ledger: Ledger, plan: Plan) {
  const plans = ledger.plans ?? [planFrom(ledger.settings)];
  const before = plans.filter(p => p.from < plan.from);
  if (!before.length || !samePlan(before.at(-1)!, plan)) before.push(plan);
  ledger.plans = before.concat(plans.filter(p => p.from > plan.from));

  // Retain the active target and the boolean for existing API clients.
  const { mode, targets, maintenanceBand } = ledger.plans.at(-1)!;
  const goals = { ...ledger.settings.goals };
  if (mode === 'maintain') delete goals.calories;
  else goals.calories = targets[mode];
  ledger.settings = { ...ledger.settings, mode, targets, maintenanceBand, bulk: mode === 'bulk', goals };
}

export function savePlan(ledger: Ledger, settings: Settings, today: string) {
  // A diary initialized with settings and imported meals uses that initial profile.
  ledger.plans ??= [planFrom(ledger.version === 0 ? settings : ledger.settings)];
  ledger.settings = settings;
  insert(ledger, planFrom(settings, today));
}

export function changeGoal(ledger: Ledger, from: string, goal: CalorieGoal) {
  insert(ledger, { ...planAt(ledger, from), ...goal, from });
}

export function netTarget(plan: Plan, day: Day) {
  return plan.mode === 'maintain' ? expenditure(day) - credit(day) : plan.targets[plan.mode];
}

export function weekTarget(plan: Plan) {
  return plan.mode === 'maintain' ? 0 : plan.weeklyGoal * (plan.mode === 'bulk' ? 1 : -1);
}
