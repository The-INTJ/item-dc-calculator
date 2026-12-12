import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { gingerbreadBirthday } from '../../lib/domain/gingerbreadBirthday';
import { AdminAwardControls } from './AdminAwardControls';

vi.mock('../../lib/api/contestApi', () => ({ contestApi: {} }));
afterEach(cleanup);

const party: Contest = {
  id: 'party', name: 'Party', slug: 'party', config: gingerbreadBirthday,
  contestants: [{ id: 'a', displayName: 'Alice' }], voters: [],
  scoringMode: 'simultaneous', judgingPhase: 'closed', promptedAdvance: true,
};
const card: Matchup = {
  id: 'card', contestId: 'party', roundId: 'table', slotIndex: 0, phase: 'scored',
  entries: [{ id: 'a', contestantId: 'a', matchupId: 'card', name: 'Teacup', voteCount: 1, sumScore: 8,
    categoryTotals: { construction: 8, icing: 8, candy: 8, story: 8 } }],
};

describe('admin award remote', () => {
  it('waits for the final card and the host, including on a fresh visit with a saved step', () => {
    const save = vi.fn();
    const view = (contest: Contest, matchup = card) =>
      <AdminAwardControls contest={contest} matchups={[matchup]} busy={false} save={save} />;
    const { rerender } = render(view(party, { ...card, phase: 'shake' }));
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    rerender(view(party));
    expect(screen.getByRole('status').textContent).toContain('0 of 11 revealed');
    expect(screen.queryByText(/Teacup|Alice/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(save).toHaveBeenCalledWith({ awardStep: 1 });
    rerender(view({ ...party, awardStep: 9 }));
    expect(screen.getByRole('status').textContent).toContain('Crown the champion');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(save).toHaveBeenLastCalledWith({ awardStep: 10 });
    rerender(view({ ...party, awardStep: 10 }));
    expect(screen.getByRole('status').textContent).toContain('Awards recap');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(save).toHaveBeenLastCalledWith({ awardStep: 11 });
    rerender(view({ ...party, awardStep: 11 }));
    fireEvent.click(screen.getByRole('button', { name: 'Restart awards' }));
    expect(save).toHaveBeenLastCalledWith({ awardStep: 0 });
  });

  it('offers the host switch during bracket setup and leaves automatic playback alone', () => {
    const save = vi.fn();
    const contest: Contest = { ...party, scoringMode: 'bracketed', judgingPhase: undefined, promptedAdvance: false };
    render(<AdminAwardControls contest={contest} matchups={[]} busy={false} save={save} />);
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Prompted advance' }));
    expect(save).toHaveBeenCalledWith({ promptedAdvance: true });
  });

  it('does not offer empty prompts when nobody voted', () => {
    const matchups = [{ ...card, entries: [{ ...card.entries[0], voteCount: 0, sumScore: 0 }] }];
    render(<AdminAwardControls contest={party} matchups={matchups} busy={false} save={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    expect(screen.getByRole('status').textContent).toContain('No scores');
  });

  it('keeps the remote focused and ignores extra clicks during a save', () => {
    const save = vi.fn();
    const remote = (busy: boolean) => <AdminAwardControls contest={party} matchups={[card]} busy={busy} save={save} />;
    const { rerender } = render(remote(false));
    const next = screen.getByRole('button', { name: 'Next' });
    next.focus();
    rerender(remote(true));
    fireEvent.click(next);
    expect(save).not.toHaveBeenCalled();
    rerender(remote(false));
    expect(document.activeElement).toBe(next);
  });
});
