import { describe, expect, it } from 'vitest';
import { mixology, mixologyTemplate } from './mixology';
import { buildContestConfigFromTemplate, createContestConfigDraft, buildContestConfigFromDraft } from './contestConfigDraft';
import { ContestConfigSchema } from '../schemas/config';
import { normalizeContestKind } from '../presentation/displaySurface';
import { withAwardProgress } from './awardProgress';
import { partyFinal } from '../presentation/partyAwards';
import type { Contest, Matchup } from '../../contexts/contest/contestTypes';

describe('Mixology template', () => {
  it('adds missing labels and refreshes only stock hints without mutating stored data', () => {
    const old = {
      id: 'mixology', topic: 'Mixology', entryLabel: 'Drink', entryLabelPlural: 'Drinks',
      attributes: [
        { id: 'xFactor', label: 'xFactor', description: 'Originality and innovation', min: 0, max: 10 },
        { id: 'taste', label: 'Balance', description: 'Is the finish clean?', min: 1, max: 5 },
        { id: 'custom', label: 'Pairing', min: 0, max: 4 },
      ],
    };
    const upgraded = mixologyTemplate(old);
    expect(upgraded.contestantLabel).toBe('Mixologist');
    expect(upgraded.contestantLabelPlural).toBe('Mixologists');
    expect(upgraded.attributes).toEqual([mixology.attributes[3], ...old.attributes.slice(1)]);
    expect(old.attributes[0].label).toBe('xFactor');
    const custom = { ...old, id: 'custom' };
    expect(mixologyTemplate(custom)).toBe(custom);
  });

  it('keeps the theme through label overrides, API validation and later edits', () => {
    const config = buildContestConfigFromTemplate(mixology, {
      entryLabel: 'Pour', entryLabelPlural: 'Pours', contestantLabel: 'Host', contestantLabelPlural: 'Hosts',
    });
    const draft = createContestConfigDraft(ContestConfigSchema.parse(config));
    draft.topic = 'Friday night';
    const updated = buildContestConfigFromDraft(draft);
    expect(normalizeContestKind(updated)).toBe('mixology');
    expect(updated.attributes.map(({ id }) => id)).toEqual(['aroma', 'taste', 'presentation', 'xFactor', 'overall']);
  });

  it('waits for all table scores and resets the host reveal on reopen', () => {
    const contest: Contest = {
      id: 'bar', name: 'Bar', slug: 'bar', config: mixology, scoringMode: 'simultaneous',
      judgingPhase: 'closed', awardStep: 5, promptedAdvance: true, voters: [],
      contestants: [{ id: 'a', displayName: 'Lee' }],
    };
    const card: Matchup = {
      id: 'm', roundId: 'table', contestId: 'bar', slotIndex: 0, phase: 'scored',
      entries: [{ id: 'e', name: 'Cooler', contestantId: 'a', matchupId: 'm' }],
    };
    expect(partyFinal(contest, [])).toBeNull();
    expect(partyFinal(contest, [{ ...card, phase: 'shake' }])).toBeNull();
    expect(partyFinal(contest, [card])?.entries).toEqual(card.entries);
    expect(withAwardProgress(contest, { judgingPhase: 'open' }).awardStep).toBe(0);
    expect(partyFinal({ ...contest, config: { ...mixology, theme: undefined } }, [card])).toBeNull();
  });
});
