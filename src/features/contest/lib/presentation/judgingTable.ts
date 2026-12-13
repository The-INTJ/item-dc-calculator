import type { Contest, Matchup } from '../../contexts/contest/contestTypes';
import { unnamedTableEntry } from '../domain/entryLabels';
import { buildCredit, teamFor } from '../domain/buildTeams';

export interface JudgingTableRow {
  contestantId: string;
  rosterIndex: number;
  creator: string;
  title: string;
  description?: string;
  card?: Matchup;
  votes: number;
  teamSize: number;
  average: number | null;
  rank: number | null;
}

export function buildJudgingTable(contest: Contest, cards: Matchup[]) {
  const byContestant = new Map(cards.map((card) => [card.entries[0]?.contestantId, card]));
  const judges = [...new Set(contest.voters.map(voter => voter.id))];
  const teams = judges.map(id => teamFor(contest, id)?.id);
  const rows = contest.contestants.map((person, rosterIndex): JudgingTableRow => {
    const card = byContestant.get(person.id);
    const entry = card?.entries[0];
    const votes = entry?.voteCount ?? 0;
    return {
      contestantId: person.id, rosterIndex, creator: buildCredit(contest, person), card,
      teamSize: teams.filter(id => id === person.id).length,
      title: entry?.name.trim() || unnamedTableEntry(person.displayName, contest.config),
      description: entry?.description, votes, average: votes ? (entry?.sumScore ?? 0) / votes : null, rank: null,
    };
  });
  // The contest and its scorecards arrive on separate realtime listeners.
  const final = contest.judgingPhase === 'closed' && rows.every((row) => row.card?.phase === 'scored');
  // A stable count sort preserves signup order for ties. Never use points as a tiebreak here.
  if (contest.config?.theme && contest.judgingPhase === 'open') {
    rows.sort((a, b) => b.votes - a.votes);
  }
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

/** Bakers are also judges. A voter who enters later keeps their existing voter ID. */
export function judgingProgress(contest: Contest, rows: JudgingTableRow[]) {
  const voters = new Set(contest.voters.map((voter) => voter.id));
  // Vote counts can arrive ahead of the participant stream.
  const judges = Math.max(voters.size, ...rows.map((row) => row.votes));
  const done = rows.filter((row) => row.card?.entries[0].buildStatus === 'done').length;
  const expected = rows.reduce((sum, row) => sum + Math.max(judges - row.teamSize, row.votes), 0);
  return { judges, expected, done };
}

export function formatAverage(average: number) {
  return average.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}
