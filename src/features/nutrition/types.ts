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

export type Mode = 'cut' | 'maintain' | 'bulk';
export type Targets = { cut: number; bulk: number };

export interface Settings {
  /** Legacy clients supply bulk without a mode. */
  bulk?: boolean;
  mode?: Mode;
  maintenanceBand?: number;
  targets?: Targets;
  resting: number;
  active: number;
  weeklyGoal: number;
  goals: Values;
}

export interface CalorieGoal {
  mode: Mode;
  maintenanceBand: number;
  targets: Targets;
}

export interface Plan extends CalorieGoal {
  from: string;
  weeklyGoal: number;
  resting: number;
  active: number;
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
  cheatDay?: boolean;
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
  plans?: Plan[];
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
  | ({ op: 'day'; date: string } & Partial<Pick<Day, 'status' | 'cheatDay' | 'energy' | 'weightLb'>>)
  | { op: 'settings'; settings: Settings }
  | { op: 'goal'; from: string; goal: CalorieGoal }
  | { op: 'balance'; action: Event['action']; amount?: number };

export type Mutation = { requestId: string; version: number; changes: Change[] };
