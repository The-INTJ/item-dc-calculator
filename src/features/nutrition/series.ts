import { credit, daily, expenditure, totals } from './energy';
import type { Key } from './content';
import type { Day, Snapshot } from './types';

export type Point = { date: string; value: number };
export type Metric = Key | 'net' | 'burn' | 'balance' | 'weight' | 'cumulative';

export function series(days: Day[], metric: Metric, data: Snapshot): Point[] {
  let running = 0;
  const points: Point[] = [];
  for (const day of days) {
    const { date } = day;
    let value: number | undefined | null;
    switch (metric) {
      case 'net':
        if (day.meals.length) value = (totals(day).calories ?? 0) - credit(day);
        break;
      case 'burn':
        value = expenditure(day, date === data.today ? data.time : undefined);
        break;
      case 'weight': value = day.weightLb; break;
      case 'balance':
      case 'cumulative':
        if (date === data.today) continue;
        value = daily(day);
        if (metric === 'cumulative' && value != null) value = running += value;
        break;
      default: value = totals(day)[metric];
    }
    if (value != null) points.push({ date, value });
  }
  return points;
}

export function runningPoints(data: Snapshot) {
  const days = data.days.filter(d => !data.balance.since || d.date >= data.balance.since);
  const points = series(days, 'balance', data);
  let value = data.running;
  return points.reverse().map(p => {
    const next = { date: p.date, value };
    value -= p.value;
    return next;
  }).reverse();
}

export function movingAverage(points: Point[], days = 7) {
  let start = 0;
  let sum = 0;
  return points.map(({ date, value }, index) => {
    const cutoff = Date.parse(date) - (days - 1) * 86400000;
    while (Date.parse(points[start].date) < cutoff) sum -= points[start++].value;
    sum += value;
    return { date, value: sum / (index - start + 1) };
  });
}

export function mean(points: Point[]) {
  return points.length ? points.reduce((n, p) => n + p.value, 0) / points.length : null;
}
