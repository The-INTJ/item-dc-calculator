import { monday } from './calendar';
import { credit, daily, emptyDay, expenditure, totals } from './energy';
import type { Snapshot } from './types';

export function checkIn(data: Snapshot) {
  const { version, settings, today, time, running, balance, days, lifetime } = data;
  const day = days.find(d => d.date === today) ?? emptyDay(today, settings);
  const food = totals(day);
  const calories = food.calories ?? 0;
  const activityCredit = credit(day);
  const week = days.filter(d => d.date >= monday(today) && d.date < today && daily(d) !== null);
  const target = settings.goals.calories;
  return {
    version, today, time, zone: 'America/New_York', settings,
    running, since: balance.since, through: 'yesterday',
    week: { from: monday(today), closedDays: week.length, balance: week.reduce((n, d) => n + daily(d)!, 0) },
    lifetime,
    current: {
      food, activityCredit, netCalories: food.calories == null ? null : calories - activityCredit,
      foodTarget: target ? target + activityCredit : null,
      expenditureSoFar: expenditure(day, time), balanceSoFar: daily(day, time),
      readings: day.energy, status: day.status, meals: day.meals,
    },
    recent: days.filter(d => d.date < today).map(d => ({
      date: d.date, meals: d.meals.length, calories: totals(d).calories ?? null,
      protein: totals(d).protein ?? null, balance: daily(d), energy: d.energy, status: d.status,
    })),
    logging: [
      'Use reported values before estimates. Estimate calories toward the higher plausible end and other nutrients toward the lower end.',
      'Omit unknown values. Mark estimated sources. Use consumed Eastern dates and times. Skip hypothetical meals.',
      'Workout energy is part of active energy. Never add workouts to active burn twice.',
    ],
  };
}
