import type { Key, sources } from './content';

export type Values = Partial<Record<Key, number>>;
export type Source = typeof sources[number];
export interface Meal {
  id: string;
  name: string;
  time: string;
  values: Values & { calories: number };
  source: Source;
  provenance?: Partial<Record<Key, Source>>;
  note?: string;
}

export interface Settings {
  bulk: boolean;
  resting: number;
  active: number;
  weeklyGoal: number;
  goals: Values;
}

export interface Energy {
  resting?: number;
  active?: number;
  total?: number;
  workout?: number;
  source: 'manual' | 'health' | 'estimate';
  note?: string;
}

export interface Day {
  date: string;
  meals: Meal[];
  baseline: { resting: number; active: number };
  energy: Energy | null;
  status: 'auto' | 'partial' | 'complete';
  weightLb?: number | null;
}

export type Balance = { value: number; since: string | null };
export type Event = {
  action: 'reset' | 'set' | 'adjust' | 'undo';
  at: string;
  before: Balance;
  after: Balance;
};

export interface Ledger {
  version: number;
  settings: Settings;
  balance: Balance;
  lifetime: { calories: number; protein: number; meals: number; days: number };
  events: Event[];
  undo?: Balance | null;
}

export interface Snapshot extends Ledger {
  today: string;
  time: string;
  days: Day[];
  nextFrom?: string;
  running: number;
}

export type Change =
  | { op: 'add'; date: string; meal: Meal }
  | { op: 'edit'; date: string; previousDate: string; meal: Meal }
  | { op: 'delete'; date: string; id: string }
  | { op: 'day'; date: string; status?: Day['status']; energy?: Energy | null; weightLb?: number | null }
  | { op: 'settings'; settings: Settings }
  | { op: 'balance'; action: Event['action']; amount?: number };

export type Mutation = { requestId: string; version: number; changes: Change[] };
