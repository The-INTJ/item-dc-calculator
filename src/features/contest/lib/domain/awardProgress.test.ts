import { describe, expect, it } from 'vitest';
import type { Contest } from '../../contexts/contest/contestTypes';
import { gingerbreadBirthday } from './gingerbreadBirthday';
import { withAwardProgress } from './awardProgress';

const table: Contest = {
  id: 'party', name: 'Party', slug: 'party',
  contestants: ['a', 'b', 'c', 'd'].map(id => ({ id, displayName: id })), voters: [],
  config: gingerbreadBirthday, scoringMode: 'simultaneous', judgingPhase: 'closed',
  promptedAdvance: true, awardStep: 6,
};

describe('host-controlled award progress', () => {
  it('resets on a change of mode or judging phase and preserves progress on unrelated edits', () => {
    expect(withAwardProgress(table, { promptedAdvance: false })).toEqual({ promptedAdvance: false, awardStep: 0 });
    expect(withAwardProgress(table, { judgingPhase: 'open' })).toEqual({ judgingPhase: 'open', awardStep: 0 });
    expect(withAwardProgress({ ...table, judgingPhase: 'open' }, { judgingPhase: 'closed' }).awardStep).toBe(0);
    expect(withAwardProgress(table, { name: 'New title' })).toEqual({ name: 'New title' });
    expect(withAwardProgress(table, { judgingPhase: 'closed' })).toEqual({ judgingPhase: 'closed' });
  });

  it('admits one step or a restart, with no skip on a duplicate request', () => {
    expect(withAwardProgress(table, { awardStep: 7 })).toEqual({ awardStep: 7 });
    expect(withAwardProgress(table, { awardStep: 6 })).toEqual({ awardStep: 6 });
    expect(withAwardProgress(table, { awardStep: 0 })).toEqual({ awardStep: 0 });
    for (const step of [5, 8]) expect(() => withAwardProgress(table, { awardStep: step })).toThrow();
    expect(withAwardProgress({ ...table, awardStep: 14 }, { awardStep: 15 })).toEqual({ awardStep: 15 });
    expect(() => withAwardProgress({ ...table, awardStep: 15 }, { awardStep: 16 })).toThrow();
  });

  it('rejects an advance before judging closes, without prompts, or outside the bakery', () => {
    for (const overrides of [{ judgingPhase: 'open' }, { promptedAdvance: false }, { config: undefined }] as const) {
      expect(() => withAwardProgress({ ...table, ...overrides }, { awardStep: 7 })).toThrow();
    }
  });
});
