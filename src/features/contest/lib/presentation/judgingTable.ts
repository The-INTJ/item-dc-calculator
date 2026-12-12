import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { unnamedTableEntry } from '../domain/entryLabels';

export interface JudgingTableRow {
  contestantId: string;
  creator: string;
  title: string;
  description?: string;
  card?: Matchup;
  votes: number;
  average: number | null;
  rank: number | null;
}

export function buildJudgingTable(contest: Contest, cards: Matchup[]) {
  const byContestant = new Map(cards.map((card) => [card.entries[0]?.contestantId, card]));
  const rows = contest.contestants.map((person): JudgingTableRow => {
    const card = byContestant.get(person.id);
    const entry = card?.entries[0];
    const votes = entry?.voteCount ?? 0;
    return {
      contestantId: person.id, creator: person.displayName, card,
      title: entry?.name.trim() || unnamedTableEntry(person.displayName, contest.config),
      description: entry?.description, votes, average: votes ? (entry?.sumScore ?? 0) / votes : null, rank: null,
    };
  });
  // The contest and its scorecards arrive on separate realtime listeners.
  const final = contest.judgingPhase === 'closed' && rows.every((row) => row.card?.phase === 'scored');
  if (final) {
    rows.sort((a, b) => (b.average ?? -Infinity) - (a.average ?? -Infinity));
    let previous: JudgingTableRow | undefined;
    rows.forEach((row, index) => {
      if (row.average === null) return;
      row.rank = previous?.average != null && Math.abs(previous.average - row.average) < 1e-9 ? previous.rank : index + 1;
      previous = row;
    });
  }
  return { rows, final, ballots: rows.reduce((sum, row) => sum + row.votes, 0) };
}

export function formatAverage(average: number) {
  return average.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}
