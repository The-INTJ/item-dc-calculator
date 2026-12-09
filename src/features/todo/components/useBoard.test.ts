import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { fetchJson } from '@/contest/lib/api/fetchWithAuth';
import { useBoard } from './useBoard';

vi.mock('@/contest/lib/api/fetchWithAuth', () => ({ fetchJson: vi.fn() }));
const fetchBoard = vi.mocked(fetchJson);
const board = { date: '2026-12-09', timeZone: 'America/New_York', today: [], everythingElse: [], completed: [] };

afterEach(() => {
  cleanup();
  fetchBoard.mockReset();
  vi.useRealTimers();
});

it('accepts a slow response across focus, visibility and polling refreshes', async () => {
  vi.useFakeTimers();
  const pending = Promise.withResolvers<typeof board>();
  fetchBoard.mockReturnValueOnce(pending.promise);
  const { result } = renderHook(useBoard);
  act(() => {
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(31_000);
  });
  expect(fetchBoard).toHaveBeenCalledTimes(1);
  await act(async () => pending.resolve(board));
  expect(result.current.board).toEqual(board);
});

it('shows a stalled request and recovers when connectivity returns', async () => {
  vi.useFakeTimers();
  const pending = Promise.withResolvers<typeof board>();
  fetchBoard.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(board);
  const { result } = renderHook(useBoard);
  act(() => vi.advanceTimersByTime(45_000));
  expect(result.current.error).toContain('Check your connection');
  expect(fetchBoard.mock.calls[0][1]?.signal?.aborted).toBe(true);
  await act(async () => { window.dispatchEvent(new Event('online')); });
  await act(async () => pending.reject(new Error('late failure')));
  expect(result.current.board).toEqual(board);
  expect(result.current.error).toBe('');
});

it('ignores an older read when a write refreshes the board', async () => {
  const pending = Promise.withResolvers<typeof board>();
  fetchBoard.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(board);
  const { result } = renderHook(useBoard);
  await act(() => result.current.act(async () => {}));
  await act(async () => pending.resolve({ ...board, date: '2026-12-08' }));
  expect(result.current.board).toEqual(board);
});
