import { contribution, emptyDay } from './energy';
import { changeGoal, planAt, savePlan } from './plans';
import type { Balance, Change, Day, Ledger, Meal } from './types';

export class Conflict extends Error {}

export function affectedDates(changes: Change[], today: string) {
  const dates = new Set([today]);
  for (const change of changes) {
    if ('date' in change) dates.add(change.date);
    if (change.op === 'edit') dates.add(change.previousDate);
  }
  return [...dates];
}

function remove(day: Day, id: string) {
  const index = day.meals.findIndex(m => m.id === id);
  if (index === -1) throw new Conflict('Meal no longer exists. Refresh to see the latest diary.');
  day.meals.splice(index, 1);
}

function add(day: Day, meal: Meal) {
  if (day.meals.some(m => m.id === meal.id)) throw new Conflict('This meal is already logged.');
  if (day.meals.length >= 100) throw new Conflict('This day already has 100 entries.');
  day.meals.push(meal);
  day.meals.sort((a, b) => a.time.localeCompare(b.time));
}

function editDay(days: Map<string, Day>, change: Extract<Change, { date: string }>) {
  const day = days.get(change.date)!;
  switch (change.op) {
    case 'add': return add(day, change.meal);
    case 'edit':
      remove(days.get(change.previousDate)!, change.meal.id);
      return add(day, change.meal);
    case 'delete': return remove(day, change.id);
    case 'day':
      if (change.energy !== undefined) day.energy = change.energy;
      if (change.status !== undefined) day.status = change.status;
      if (change.cheatDay !== undefined) day.cheatDay = change.cheatDay;
      if (change.weightLb !== undefined) day.weightLb = change.weightLb;
  }
}

// The stored balance includes today's full-day projection. Removing just today's
// contribution gives a stable closed balance without a cron job or history scan.
function closed(balance: Balance, today: Day): Balance {
  return { ...balance, value: balance.value - contribution(today, balance.since) };
}

export function running(ledger: Ledger, today: Day) {
  return closed(ledger.balance, today).value;
}

function changeBalance(ledger: Ledger, change: Extract<Change, { op: 'balance' }>, today: Day, at: string) {
  const before = closed(ledger.balance, today);
  const { action, amount = 0 } = change;
  if (action === 'undo') {
    if (!ledger.undo) throw new Conflict('No balance change to undo.');
    ledger.balance = ledger.undo;
    ledger.undo = null;
  } else {
    ledger.undo = { ...ledger.balance };
    if (action === 'adjust') ledger.balance.value += amount;
    else ledger.balance = {
      value: (action === 'reset' ? 0 : amount) + contribution(today, today.date),
      since: today.date,
    };
  }
  const after = closed(ledger.balance, today);
  ledger.events = [{ action, at, before, after }, ...ledger.events].slice(0, 50);
}

function account(ledger: Ledger, day: Day, sign: number) {
  const { lifetime, balance, undo } = ledger;
  for (const meal of day.meals) {
    lifetime.calories += sign * meal.values.calories;
    lifetime.protein += sign * (meal.values.protein ?? 0);
  }
  lifetime.meals += sign * day.meals.length;
  if (day.meals.length) lifetime.days += sign;
  balance.value += sign * contribution(day, balance.since);
  if (undo) undo.value += sign * contribution(day, undo.since);
}

export function applyChanges(original: Ledger, existing: Day[], changes: Change[], today: string, at: string) {
  const ledger = structuredClone(original);
  const settings = changes.filter(c => c.op === 'settings').at(-1)?.settings;
  if (settings) savePlan(ledger, settings, today);
  for (const change of changes) {
    if (change.op === 'goal') changeGoal(ledger, change.from, change.goal);
  }
  const days = new Map(affectedDates(changes, today).map(date => [date, emptyDay(date, planAt(ledger, date))]));
  for (const day of existing) {
    if (!days.has(day.date)) continue;
    account(ledger, day, -1);
    days.set(day.date, structuredClone(day));
  }
  const current = days.get(today)!;
  if (settings) current.baseline = { resting: settings.resting, active: settings.active };
  for (const change of changes) {
    if ('date' in change) editDay(days, change);
  }
  for (const day of days.values()) account(ledger, day, 1);
  for (const change of changes) {
    if (change.op === 'balance') changeBalance(ledger, change, current, at);
  }
  ledger.version++;
  return { ledger, days: [...days.values()] };
}
