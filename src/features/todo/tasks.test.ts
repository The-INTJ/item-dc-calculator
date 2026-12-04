import { describe, expect, it } from 'vitest';
import { createInput } from './schema';
import { boardFor, checkIn, createTask, editTask, followingTask } from './tasks';
import { midnight } from './calendar';

const tue = Date.parse('2026-12-02T01:00:00Z'); // Tuesday evening in New York
const task = (fields: Record<string, unknown> = {}, id = 'task') =>
  createTask(createInput.parse({ title: 'Kitchen', ...fields }), id, tue);

describe('To Do calendar and check-ins', () => {
  it('moves an unfinished task to everything else while retaining its evening deadline', () => {
    const item = task({ plan: 'today', priority: 'high' });
    const wed = Date.parse('2026-12-02T05:00:00Z');
    expect(boardFor([item], [], wed - 1).today).toEqual([item]);
    const board = boardFor([item], [], wed);
    expect(board.today).toEqual([]);
    expect(board.everythingElse).toEqual([item]);
    expect(checkIn(board, wed).priorities).toEqual([item]);
    expect(item.dueAt).toBe(tue + 86_400_000);
    expect(editTask(item, { notes: 'later', priority: 'high' }, wed).dueAt).toBe(item.dueAt);
  });
  it('surfaces a specific future date only when it arrives', () => {
    const item = task({ plan: '2026-12-03' });
    expect(checkIn(boardFor([item], [], tue), tue).priorities).toEqual([]);
    const thu = midnight('2026-12-03');
    expect(boardFor([item], [], thu).today).toEqual([item]);
    expect(boardFor([item], [], midnight('2026-12-04')).everythingElse).toEqual([item]);
  });
  it('expires medium at the following Monday midnight across the DST change', () => {
    const item = editTask(task(), { priority: 'medium' }, Date.parse('2026-03-07T18:00:00Z'));
    expect(new Date(item.dueAt!).toISOString()).toBe('2026-03-09T04:00:00.000Z');
    expect(midnight('2026-11-01')).toBe(Date.parse('2026-11-01T04:00:00Z'));
  });
  it('skips missed occurrences while retaining the weekday and note', () => {
    const item = task({ plan: '2026-12-03', repeat: 'weekly', notes: 'counters' });
    const next = followingTask(item, 'next', midnight('2026-12-12'));
    expect(next).toMatchObject({ id: 'next', plannedFor: '2026-12-17', notes: 'counters', completedAt: null });
    expect(followingTask(task(), 'next', tue)).toBeNull();
  });
  it('reschedules the weekly anchor when an agent changes the planned date', () => {
    const item = editTask(task({ repeat: 'weekly' }), { plan: '2026-12-03' }, tue);
    expect(followingTask(item, 'next', midnight('2026-12-03'))?.plannedFor).toBe('2026-12-10');
  });
  it('sorts tagged work by deadline and includes planned untagged work and completions', () => {
    const medium = task({ priority: 'medium' }, 'medium');
    const high = task({ priority: 'high' }, 'high');
    const today = task({ plan: 'today' }, 'today');
    const done = { ...task(), completedAt: tue };
    expect(checkIn(boardFor([today, medium, high, task()], [done], tue), tue))
      .toMatchObject({ priorities: [high, medium, today], completed: [done] });
  });
  it('suggests available backlog items when no work is planned', () => {
    const backlog = task();
    const future = task({ plan: '2026-12-10' });
    expect(checkIn(boardFor([backlog, future], [], tue), tue)).toMatchObject({ priorities: [], suggestions: [backlog] });
  });
  it('rejects malformed dates and non-web links', () => {
    for (const input of [{ plan: '2026-02-31' }, { links: ['javascript:alert(1)'] }, { title: '  ' }]) {
      expect(() => task(input)).toThrow();
    }
  });
});
