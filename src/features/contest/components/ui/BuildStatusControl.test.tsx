import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Contest, Entry, Matchup } from '../../contexts/contest/contestTypes';
import { gingerbreadBirthday } from '../../lib/domain/gingerbreadBirthday';
import { MatchupEntryNameForm } from './MatchupEntryNameForm';

const save = vi.fn();
vi.mock('../../contexts/contest/ContestContext', () => ({
  useContestStore: () => ({ setMatchupEntryName: save }),
}));

const contest: Contest = {
  id: 'party', slug: 'party', name: 'Party', contestants: [], voters: [],
  scoringMode: 'simultaneous', config: gingerbreadBirthday,
};
const entry: Entry = { matchupId: 'card', contestantId: 'baker', id: 'build', name: '' };
const matchup: Matchup = {
  id: 'card', contestId: 'party', roundId: 'table', slotIndex: 0, phase: 'shake', entries: [entry],
};

afterEach(() => {
  cleanup();
  save.mockReset();
});

describe('Build status control', () => {
  it('keeps the previous status on error and never submits or clears an unsaved name', async () => {
    save.mockResolvedValueOnce(null).mockResolvedValueOnce(matchup);
    const view = render(<MatchupEntryNameForm contest={contest} matchup={matchup} entry={entry} />);
    const name = screen.getByLabelText<HTMLInputElement>('Build name');
    fireEvent.change(name, { target: { value: 'Sugar Rocket' } });
    const done = screen.getByRole('button', { name: 'Done' });
    fireEvent.click(done);
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'In progress', pressed: true })).toBeTruthy();
    fireEvent.click(done);
    await waitFor(() => expect(done.getAttribute('aria-disabled')).toBe('false'));
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith('party', 'card', 'build', { buildStatus: 'done' });
    expect(screen.queryByRole('alert')).toBeNull();
    view.rerender(<MatchupEntryNameForm contest={contest} matchup={matchup} entry={{ ...entry, buildStatus: 'done' }} />);
    expect(done.getAttribute('aria-pressed')).toBe('true');
    expect(name.value).toBe('Sugar Rocket');
  });

  it('keeps controls out of other themes and closed rounds', () => {
    const other = { ...contest, config: undefined };
    const view = render(<MatchupEntryNameForm contest={other} matchup={matchup} entry={entry} />);
    expect(screen.queryByRole('group', { name: 'Build status' })).toBeNull();
    const closed: Contest = { ...contest, scoringMode: 'bracketed',
      rounds: [{ id: 'table', name: 'Final', adminOverride: 'closed' }] };
    view.rerender(<MatchupEntryNameForm contest={closed} matchup={matchup} entry={entry} />);
    expect(screen.queryByRole('group', { name: 'Build status' })).toBeNull();
  });
});
