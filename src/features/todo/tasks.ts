import { deadline, localDay, midnight, nextOccurrence, TIME_ZONE } from './calendar';
import type { CreateInput, EditInput } from './schema';
import type { Board, Todo } from './types';

function plannedDate(plan: string, today: string) {
  if (plan === 'today') return today;
  return plan === 'backlog' ? null : plan;
}

export function createTask(input: CreateInput, id: string, now: number): Todo {
  const { title, notes, links, priority, repeat } = input;
  const today = localDay(now);
  const plannedFor = plannedDate(input.plan, today);
  return {
    id, title, notes, links, priority, repeat, plannedFor, repeatFrom: plannedFor ?? today,
    dueAt: deadline(priority, now), createdAt: now, completedAt: null, nextId: null, version: 1, attachment: null,
  };
}

export function editTask(task: Todo, input: EditInput, now: number): Todo {
  const { plan, ...changes } = input;
  const today = localDay(now);
  const plannedFor = plan === undefined ? task.plannedFor : plannedDate(plan, today);
  const reanchor = input.repeat !== undefined && input.repeat !== task.repeat || (plan && plan !== 'backlog');
  return {
    ...task, ...changes, plannedFor, version: task.version + 1,
    repeatFrom: reanchor ? plannedFor ?? today : task.repeatFrom,
    dueAt: input.priority && input.priority !== task.priority ? deadline(input.priority, now) : task.dueAt,
  };
}

export function followingTask(task: Todo, id: string, now: number): Todo | null {
  if (task.repeat === 'none') return null;
  const date = nextOccurrence(task.repeatFrom, localDay(now), task.repeat);
  return {
    ...task, id, plannedFor: date, repeatFrom: date, version: 1, createdAt: now,
    completedAt: null, nextId: null, dueAt: deadline(task.priority, midnight(date)),
  };
}

const compare = (a: Todo, b: Todo) =>
  (a.dueAt ?? Number.MAX_SAFE_INTEGER) - (b.dueAt ?? Number.MAX_SAFE_INTEGER)
  || a.createdAt - b.createdAt || a.id.localeCompare(b.id);

export function boardFor(open: Todo[], completed: Todo[], now: number): Board {
  const date = localDay(now);
  const sorted = [...open].sort(compare);
  return {
    date, timeZone: TIME_ZONE,
    today: sorted.filter(task => task.plannedFor === date),
    everythingElse: sorted.filter(task => task.plannedFor !== date),
    completed: [...completed].sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
  };
}

export function checkIn(board: Board, now: number) {
  const available = board.everythingElse.filter(task => !task.plannedFor || task.plannedFor <= board.date
    || (task.dueAt !== null && task.dueAt <= now + (task.priority === 'high' ? 86_400_000 : 0)));
  const tagged = [...board.today, ...available].filter(task => task.priority !== 'none').sort(compare);
  const priorities = [...tagged, ...board.today.filter(task => task.priority === 'none')];
  return {
    date: board.date, timeZone: board.timeZone, priorities,
    suggestions: available.filter(task => task.priority === 'none').slice(0, Math.max(0, 3 - priorities.length)),
    completed: board.completed, backlogCount: board.everythingElse.length,
  };
}
