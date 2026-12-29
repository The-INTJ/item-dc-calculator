import type { Day, Meal } from '../types';

export type Panel =
  | { kind: 'meal'; date: string; meal?: Meal }
  | { kind: 'day'; day: Day }
  | { kind: 'balance' }
  | { kind: 'settings'; selected: string };

export type Open = (panel: Panel) => void;
