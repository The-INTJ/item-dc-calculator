import { describe, expect, it } from 'vitest';
import type { Contest, Matchup } from '../../../contexts/contest/contestTypes';
import { buildJudgingTable, judgingProgress } from '../judgingTable';
import { gingerbreadBirthday } from '../../domain/gingerbreadBirthday';

const table: Contest = { id: 'test', name: 'test', slug: 'test', scoringMode: 'simultaneous', judgingPhase: 'closed',
  contestants: ['A', 'B', 'C', 'D', 'E'].map((id) => ({ id, displayName: id })), voters: [] };
const cards = [[16, 2], [54, 9], [8, 1], [0, 0], [0, 3]].map(([sumScore, voteCount], i): Matchup => {
  const id = table.contestants[i].id;
  return { id, contestId: 'test', roundId: 'table', slotIndex: i, phase: 'scored',
    entries: [{ id, contestantId: id, matchupId: id, name: id, sumScore, voteCount }] };
});

describe('judging table standings', () => {
  it('orders live sugar ballots by count alone, keeping signup order when counts tie', () => {
    const party = { ...table, config: gingerbreadBirthday, judgingPhase: 'open' as const };
    const equal = cards.map(card => ({
      ...card, entries: [{ ...card.entries[0], voteCount: card.id === 'C' ? 2 : card.entries[0].voteCount }],
    })).reverse();
    const expected = ['B', 'E', 'A', 'C', 'D'];
    const names = () => buildJudgingTable(party, equal).rows.map(row => row.title);
    expect(names()).toEqual(expected);
    equal.forEach(card => { card.entries[0].sumScore = card.id === 'C' ? 20 : 0; });
    expect(names()).toEqual(expected);
    expect(buildJudgingTable({ ...party, judgingPhase: 'setup' }, equal).rows.map(r => r.title))
      .toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(buildJudgingTable(party, equal).rows.every(r => r.rank === null)).toBe(true);
  });

  it('keeps build completion separate from ballots and counts each judge once as the room grows', () => {
    const { rows } = buildJudgingTable({ ...table, judgingPhase: 'open' }, cards);
    const voters = Array.from({ length: 10 }, (_, i) => ({ id: String(i), displayName: 'Guest', role: 'voter' as const }));
    expect(judgingProgress(table, rows)).toEqual({ done: 0, judges: 9, expected: 45 });
    const first = rows[0].card!.entries[0];
    rows[0].card = { ...rows[0].card!, entries: [{ ...first, buildStatus: 'done' }] };
    expect(judgingProgress({ ...table, voters: [...voters, voters[0]] }, rows))
      .toEqual({ done: 1, judges: 10, expected: 50 });
  });
  it('ranks by average despite different numbers of votes, ties fairly and distinguishes zero from no votes', () => {
    const model = buildJudgingTable(table, cards);
    expect(model.final).toBe(true);
    expect(model.ballots).toBe(15);
    expect(model.rows.map(r => [r.title, r.rank, r.average])).toEqual([
      ['A', 1, 8], ['C', 1, 8], ['B', 3, 6], ['E', 4, 0], ['D', null, null],
    ]);
  });
  it('keeps registration order and withholds ranks until both realtime subscriptions reflect closure', () => {
    for (const model of [buildJudgingTable({ ...table, judgingPhase: 'open' }, cards),
      buildJudgingTable(table, cards.slice(1)), buildJudgingTable(table, [{ ...cards[0], phase: 'shake' }, ...cards.slice(1)])]) {
      expect(model.final).toBe(false);
      expect(model.rows.map(r => r.contestantId)).toEqual(['A', 'B', 'C', 'D', 'E']);
      expect(model.rows.every(r => r.rank === null)).toBe(true);
    }
  });
});
