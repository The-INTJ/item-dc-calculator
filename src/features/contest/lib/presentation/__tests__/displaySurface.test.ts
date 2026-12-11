import { describe, expect, it } from 'vitest';
import { getContestDisplaySurface, normalizeContestKind } from '../displaySurface';
import { gingerbreadBirthday } from '../../domain/gingerbreadBirthday';
import { buildContestConfigFromDraft, buildContestConfigFromTemplate, createContestConfigDraft } from '../../domain/contestConfigDraft';
import { ContestConfigSchema } from '../../schemas/config';

describe('displaySurface', () => {
  it('keeps the selected birthday theme through setup, API validation and host edits', () => {
    const labels = { entryLabel: '', entryLabelPlural: '', contestantLabel: '', contestantLabelPlural: '' };
    const config = ContestConfigSchema.parse(buildContestConfigFromTemplate(gingerbreadBirthday, labels));
    const draft = createContestConfigDraft(config);
    draft.topic = 'A very merry birthday';
    draft.entryLabel = 'Creation';
    const updated = buildContestConfigFromDraft(draft);

    expect(normalizeContestKind(updated)).toBe('gingerbread');
    expect(updated.attributes).toEqual(gingerbreadBirthday.attributes);
    expect(new Set(updated.attributes.map((category) => category.id)).size).toBe(4);
    expect(getContestDisplaySurface('gingerbread').contestantIcon).toBe('cottage');
    expect(normalizeContestKind({ topic: 'Gingerbread Cocktails', attributes: [] })).toBe('mixology');
  });
  it('normalizes mixology-like configs to the mixology display kind', () => {
    expect(
      normalizeContestKind({
        topic: 'Friday Night Cocktails',
        entryLabel: 'Pour',
        attributes: [],
      }),
    ).toBe('mixology');

    expect(
      normalizeContestKind({
        topic: 'Anything',
        entryLabel: 'Drink',
        contestantLabel: 'Maker',
        attributes: [],
      }),
    ).toBe('mixology');
  });

  it('falls back to generic display kind for unknown contest topics', () => {
    expect(
      normalizeContestKind({
        topic: 'Cosplay',
        entryLabel: 'Costume',
        attributes: [],
      }),
    ).toBe('generic');
  });

  it('returns mixology-specific labels and symbols from the registry', () => {
    const surface = getContestDisplaySurface('mixology');

    expect(surface.nowPanelLabel).toBe('Now Shaking');
    expect(surface.centerIcon).toBe('local_bar');
    expect(surface.rainIcons).toContain('liquor');
  });
});
