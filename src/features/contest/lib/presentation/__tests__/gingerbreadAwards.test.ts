import { describe, expect, it } from 'vitest';
import type { Contest, Entry } from '../../../contexts/contest/contestTypes';
import { gingerbreadBirthday } from '../../domain/gingerbreadBirthday';
import { normalizeContest } from '../../domain/normalizeContest';
import { applyVoteChange } from '../../firebase/scoreHelpers';
import { buildGingerbreadAwards, gingerbreadFinal } from '../gingerbreadAwards';

const contest: Contest = {
  id: 'party', slug: 'party', name: 'Party', scoringMode: 'simultaneous', judgingPhase: 'closed',
  config: gingerbreadBirthday, voters: [], contestants: ['a', 'b', 'c', 'd'].map((id) => ({ id, displayName: id })),
};
const ten = { construction: 10, icing: 10, candy: 10, story: 10 };
const zero = { construction: 0, icing: 0, candy: 0, story: 0 };

function entry(id: string): Entry {
  return { id, name: id, matchupId: id, contestantId: id, voteCount: 0, sumScore: 0 };
}

describe('gingerbread awards', () => {
  it('updates category winners on an edit with the same overall score, and removes a deleted ballot', () => {
    const a = entry('a');
    const b = entry('b');
    const old = { ...ten, story: 0 };
    const next = { ...ten, construction: 0 };
    const awards = () => buildGingerbreadAwards(contest, { entries: [a, b], finalistIds: [] });
    applyVoteChange(a, undefined, old);
    applyVoteChange(b, undefined, { construction: 8, icing: 8, candy: 8, story: 8 });
    expect(awards().categories.map((item) => item.winner.id)).toEqual(['a', 'a', 'a', 'b']);
    applyVoteChange(a, old, next);
    expect(a).toMatchObject({ sumScore: 7.5, voteCount: 1, categoryTotals: next });
    expect(awards().categories.map((item) => item.winner.id)).toEqual(['b', 'a', 'a', 'a']);
    applyVoteChange(a, next);
    expect(a).toMatchObject({ sumScore: 0, voteCount: 0, categoryTotals: zero });
    expect(awards().podium.map((build) => build.id)).toEqual(['b']);
  });

  it('compares averages, breaks ties consistently and never fills the podium with unscored builds', () => {
    const entries = contest.contestants.map(({ id }) => entry(id));
    const awards = () => buildGingerbreadAwards(contest, { entries, finalistIds: [] });
    expect(awards()).toEqual({ categories: [], podium: [] });
    for (const build of entries) applyVoteChange(build, undefined, ten);
    applyVoteChange(entries[2], undefined, ten);
    applyVoteChange(entries[3], undefined, zero);
    const result = awards();
    expect(result.podium).toHaveLength(3);
    expect(result.podium[0].id).toBe('c');
    expect(result.categories.map(({ winner }) => winner.id)).toEqual(['c', 'c', 'c', 'c']);
    entries.reverse();
    expect(awards()).toEqual(result);
  });

  it('honors bracket finishes and weights every ballot across rounds for the category prizes', () => {
    const entries = ['a', 'b', 'c', 'd', 'a', 'b'].map((id, i) => ({
      ...entry(id), id: String(i), matchupId: String(i),
    }));
    const roundByMatchup = new Map(entries.map(({ matchupId }, i) => [matchupId, [1, 1, 1, 0, 2, 2][i]]));
    const final = { entries, finalistIds: ['b', 'a'], roundByMatchup };
    applyVoteChange(entries[0], undefined, zero);
    applyVoteChange(entries[1], undefined, zero);
    applyVoteChange(entries[2], undefined, { ...zero, story: 6 });
    applyVoteChange(entries[3], undefined, { ...ten, story: 2 });
    applyVoteChange(entries[4], undefined, ten);
    applyVoteChange(entries[4], undefined, ten);
    applyVoteChange(entries[5], undefined, zero);
    const result = buildGingerbreadAwards(contest, final);
    expect(result.podium.map(({ id }) => id)).toEqual(['b', 'a', 'c']);
    expect(result.categories.map(({ winner }) => winner.id)).toEqual(['d', 'd', 'd', 'a']);
    expect(result.podium[1].overall).toBeCloseTo(20 / 3);
  });

  it('preserves scores already cast under the previous rubric and refreshes a party still in setup', () => {
    const old = { ...gingerbreadBirthday, entryLabel: 'House', entryLabelPlural: 'Houses',
      attributes: [...gingerbreadBirthday.attributes.slice(0, 3), { id: 'birthday', label: 'Birthday Spirit' }] };
    const setup = normalizeContest('party', { ...contest, judgingPhase: 'setup', config: old });
    expect(setup.config?.entryLabel).toBe('Build');
    expect(setup.config?.attributes.at(-1)?.id).toBe('story');
    const closed = normalizeContest('party', { ...contest, config: old });
    expect(closed.config?.attributes.at(-1)?.id).toBe('birthday');
    const legacy: Entry = { ...entry('a'), voteCount: 1, sumScore: 8 };
    applyVoteChange(legacy, undefined, { birthday: 8 });
    expect(legacy.categoryTotals).toBeUndefined();
    const history = new Map([['a', { birthday: 16 }]]);
    const result = buildGingerbreadAwards(closed, { entries: [legacy], finalistIds: [] }, history);
    expect(result.categories[0].winner.categories.birthday).toBe(8);
    expect(gingerbreadFinal(closed, [])).toBeNull();
  });
});
