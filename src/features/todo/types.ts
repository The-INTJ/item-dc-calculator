import type { CreateInput } from './schema';

export interface Todo extends Pick<CreateInput, 'title' | 'notes' | 'links' | 'priority' | 'repeat'> {
  id: string;
  plannedFor: string | null;
  repeatFrom: string;
  dueAt: number | null;
  createdAt: number;
  completedAt: number | null;
  nextId: string | null;
  version: number;
  attachment: { name: string; size: number; type: string } | null;
}
export interface Board {
  date: string;
  timeZone: string;
  today: Todo[];
  everythingElse: Todo[];
  completed: Todo[];
}
