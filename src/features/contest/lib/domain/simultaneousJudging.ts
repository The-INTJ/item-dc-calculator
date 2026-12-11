import type { Contest, JudgingPhase, Matchup, MatchupPhase } from '../../contexts/contest/contestTypes';

const cardPhases: Record<JudgingPhase, MatchupPhase> = { setup: 'set', open: 'shake', closed: 'scored' };
export const judgingLabels: Record<JudgingPhase, string> = {
  setup: 'Getting ready', open: 'Judging open', closed: 'Final results',
};

export function canChooseScoringMode(contest: Contest) {
  return !contest.contestants.length && !contest.rounds?.length && (contest.judgingPhase ?? 'setup') === 'setup';
}

export function contestFormatLabel(contest: Contest) {
  if (contest.scoringMode === 'simultaneous') return 'Simultaneous judging';
  const count = contest.rounds?.length ?? 0;
  return `${count} ${count === 1 ? 'round' : 'rounds'}`;
}

type CardWrite = { kind: 'add'; card: Matchup } | { kind: 'remove'; id: string }
  | { kind: 'phase'; id: string; phase: MatchupPhase };

/** The roster and its one-entry scorecards change in the same contest transaction. */
export function planScorecardWrites(contest: Contest, updates: Partial<Contest>): CardWrite[] {
  const mode = updates.scoringMode ?? contest.scoringMode ?? 'bracketed';
  if (mode !== (contest.scoringMode ?? 'bracketed') && !canChooseScoringMode(contest)) {
    throw new Error('Choose the scoring mode before adding contestants or rounds.');
  }
  if (mode === 'bracketed') {
    if (updates.judgingPhase) throw new Error('Only simultaneous contests have a shared judging phase.');
    return [];
  }
  if (updates.rounds?.length) throw new Error('Simultaneous contests use one judging table.');
  const previous = contest.judgingPhase ?? 'setup';
  const next = updates.judgingPhase ?? previous;
  const roster = updates.contestants ?? contest.contestants;
  if (previous !== 'setup' && (next === 'setup' || updates.config)) {
    throw new Error('Scoring setup is locked once judging begins.');
  }
  if (previous === 'setup' && next === 'closed') throw new Error('Open judging before revealing results.');
  if (next === 'open' && !roster.length) throw new Error('Add an entry before opening judging.');
  if (!updates.contestants && previous === next) return [];

  const writes: CardWrite[] = [];
  const existingIds = new Set(contest.contestants.map((person) => person.id));
  const nextIds = new Set(roster.map((person) => person.id));
  for (const id of existingIds) {
    if (nextIds.has(id)) continue;
    if (previous !== 'setup') throw new Error('Entries can only be removed before judging opens.');
    writes.push({ kind: 'remove', id: `table-${id}` });
  }
  for (const [slotIndex, person] of roster.entries()) {
    const id = `table-${person.id}`;
    const phase = cardPhases[next];
    if (!existingIds.has(person.id)) {
      if (next === 'closed') throw new Error('Registration is closed.');
      const entry = { id: `entry-${person.id}`, contestantId: person.id, matchupId: id, name: '', sumScore: 0, voteCount: 0 };
      writes.push({ kind: 'add', card: { id, contestId: contest.id, roundId: 'table', slotIndex, phase, entries: [entry] } });
    } else if (previous !== next) {
      writes.push({ kind: 'phase', id, phase });
    }
  }
  return writes;
}
