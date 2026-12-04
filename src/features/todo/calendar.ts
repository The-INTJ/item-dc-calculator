import { addDays, daysBetween, isoDateIn } from '@/lib/dates/calendarDays';
import type { Todo } from './types';

export const TIME_ZONE = 'America/New_York';
const DAY = 86_400_000;
export const localDay = (ms: number) => isoDateIn(new Date(ms), TIME_ZONE);

// In New York the offset at 00:00 UTC still applies at local midnight,
// including the two Sundays when clocks change later in the morning.
export function midnight(date: string) {
  const utc = Date.parse(date + 'T00:00:00Z');
  const hour = Number(new Intl.DateTimeFormat('en-US', {
    hour: '2-digit', hourCycle: 'h23', timeZone: TIME_ZONE,
  }).format(utc));
  return utc + (24 - hour) * 3_600_000;
}

export function deadline(priority: Todo['priority'], from: number) {
  if (priority === 'none') return null;
  if (priority === 'high') return from + DAY;
  const date = localDay(from);
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  return midnight(addDays(date, 7 - ((weekday + 6) % 7)));
}

export function nextOccurrence(anchor: string, today: string, repeat: 'daily' | 'weekly') {
  const step = repeat === 'weekly' ? 7 : 1;
  const elapsed = Math.max(0, daysBetween(anchor, today));
  return addDays(anchor, (Math.floor(elapsed / step) + 1) * step);
}
