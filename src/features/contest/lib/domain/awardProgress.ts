import type { Contest } from '../../contexts/contest/contestTypes';

/** Run inside the contest transaction so two hosts pressing Next cannot skip a reveal. */
export function withAwardProgress(contest: Contest, updates: Partial<Contest>): Partial<Contest> {
  const { awardStep, promptedAdvance, judgingPhase } = updates;
  if (contest.config?.theme !== 'gingerbread') {
    if (promptedAdvance !== undefined || awardStep !== undefined) {
      throw new Error('Prompted awards are available for Gingerbread contests.');
    }
    return updates;
  }

  const changedMode = promptedAdvance !== undefined && promptedAdvance !== !!contest.promptedAdvance;
  const changedPhase = judgingPhase !== undefined && judgingPhase !== contest.judgingPhase;
  if (changedMode || (changedPhase && contest.promptedAdvance)) return { ...updates, awardStep: 0 };

  if (awardStep !== undefined && awardStep > 0) {
    if (!contest.promptedAdvance) throw new Error('Choose prompted advance before starting the awards.');
    if (contest.scoringMode === 'simultaneous' && contest.judgingPhase !== 'closed') {
      throw new Error('Close judging before starting the awards.');
    }
    const current = contest.awardStep ?? 0;
    // At most two cues per prize (announce, reveal) plus the closing recap.
    const maximum = 2 * (contest.config.attributes.length + Math.min(3, contest.contestants.length)) + 1;
    if (awardStep > maximum || (awardStep !== current && awardStep !== current + 1)) {
      throw new Error('The reveal has moved on. Refresh to see the current step.');
    }
  }
  return updates;
}
