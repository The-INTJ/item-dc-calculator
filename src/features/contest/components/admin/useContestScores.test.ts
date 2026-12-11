import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Entry, Matchup, ScoreEntry } from '../../contexts/contest/contestTypes';
import { contestApi } from '../../lib/api/contestApi';
import { useContestScores } from './useContestScores';

vi.mock('../../lib/api/contestApi', () => ({ contestApi: { getScoresForEntry: vi.fn() } }));
afterEach(() => vi.resetAllMocks());

function entry(id: string, votes?: number): Entry {
  return { id, name: id, matchupId: 'game', contestantId: id, voteCount: votes, sumScore: votes };
}

function matchup(...entries: Entry[]): Matchup[] {
  return [{ id: 'game', contestId: 'party', roundId: 'round', slotIndex: 0, phase: 'shake', entries }];
}

function score(entryId: string, userId: string): ScoreEntry {
  return { id: userId, userId, entryId, matchupId: 'game', breakdown: { icing: 1 } };
}

it('only rereads changed entries, and still loads historical entries without aggregates', async () => {
  const read = vi.mocked(contestApi.getScoresForEntry);
  read.mockImplementation(async (_, id) => ({ success: true, data: [score(id, 'guest')] }));
  const { result, rerender } = renderHook((games) => useContestScores('party', games), {
    initialProps: matchup(entry('a', 1), entry('b', 0)),
  });
  await waitFor(() => expect(result.current).toHaveLength(1));
  rerender(matchup(entry('a', 1), entry('b', 1), entry('legacy')));
  await waitFor(() => expect(result.current).toHaveLength(3));
  expect(read.mock.calls.map(([, id]) => id)).toEqual(['a', 'b', 'legacy']);
  rerender(matchup(entry('b', 0)));
  await waitFor(() => expect(result.current).toEqual([]));
});

it('retains the latest participation when an older request finishes late', async () => {
  let finishFirst!: (value: { success: true; data: ScoreEntry[] }) => void;
  const read = vi.mocked(contestApi.getScoresForEntry);
  read.mockReturnValueOnce(new Promise((done) => { finishFirst = done; }));
  const latest = [score('a', 'one'), score('a', 'two')];
  read.mockResolvedValueOnce({ success: true, data: latest });
  const { result, rerender } = renderHook((games) => useContestScores('party', games), {
    initialProps: matchup(entry('a', 1)),
  });
  rerender(matchup(entry('a', 2)));
  await waitFor(() => expect(result.current).toEqual(latest));
  await act(async () => finishFirst({ success: true, data: [latest[0]] }));
  expect(result.current).toEqual(latest);
});
