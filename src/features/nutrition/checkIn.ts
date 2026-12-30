import { monday } from './calendar';
import { credit, daily, emptyDay, expenditure, totals } from './energy';
import { netTarget, planAt } from './plans';
import type { Snapshot } from './types';

export function checkIn(data: Snapshot) {
  const { version, settings, today, time, running, balance, days, lifetime } = data;
  const day = days.find(d => d.date === today) ?? emptyDay(today, settings);
  const food = totals(day);
  const calories = food.calories ?? 0;
  const activityCredit = credit(day);
  const week = days.filter(d => d.date >= monday(today) && d.date < today && daily(d) !== null);
  const plan = planAt(data, today);
  const target = netTarget(plan, day);
  return {
    version, today, time, zone: 'America/New_York', settings,
    running, since: balance.since, through: 'yesterday',
    week: { from: monday(today), closedDays: week.length, balance: week.reduce((n, d) => n + daily(d)!, 0) },
    lifetime,
    current: {
      food, activityCredit, netCalories: food.calories == null ? null : calories - activityCredit,
      mode: plan.mode, maintenanceBand: plan.maintenanceBand, netTarget: target,
      foodTarget: target + activityCredit, balanceAtFullBurn: daily(day),
      netMinusTarget: food.calories == null ? null : calories - activityCredit - target,
      expenditureSoFar: expenditure(day, time), balanceSoFar: daily(day, time),
      readings: day.energy, status: day.status, cheatDay: !!day.cheatDay, meals: day.meals,
    },
    recent: days.filter(d => d.date < today).map(d => {
      const { calories, protein } = totals(d);
      const past = planAt(data, d.date);
      return {
        date: d.date, meals: d.meals.length, calories: calories ?? null, protein: protein ?? null,
        mode: past.mode, netTarget: netTarget(past, d), netCalories: calories == null ? null : calories - credit(d),
        balance: daily(d), energy: d.energy, status: d.status, cheatDay: !!d.cheatDay,
      };
    }),
    logging: [
      'Use reported values before estimates. Estimate calories toward the higher plausible end and other nutrients toward the lower end.',
      'Omit unknown values. Mark estimated sources. Use consumed Eastern dates and times. Skip hypothetical meals.',
      'Workout energy is part of active energy. Never add workouts to active burn twice.',
      'Compare net to the dated goal separately. A positive netMinusTarget can still be a deficit at full burn.',
    ],
  };
}
