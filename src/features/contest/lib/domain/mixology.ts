import type { ContestConfigItem } from '../../contexts/contest/contestTypes';

export const mixology: ContestConfigItem = {
  id: 'mixology',
  theme: 'mixology',
  topic: 'Mixology',
  entryLabel: 'Drink',
  entryLabelPlural: 'Drinks',
  contestantLabel: 'Mixologist',
  contestantLabelPlural: 'Mixologists',
  attributes: [
    { id: 'aroma', label: 'Aroma', description: 'Take a breath before the first sip. What draws you in?', min: 0, max: 10 },
    { id: 'taste', label: 'Taste', description: 'Do the flavors balance from first sip to finish?', min: 0, max: 10 },
    { id: 'presentation', label: 'Presentation', description: 'Consider the glass, color, ice and garnish.', min: 0, max: 10 },
    { id: 'xFactor', label: 'X Factor', description: 'What surprised you about this recipe?', min: 0, max: 10 },
    { id: 'overall', label: 'Overall', description: 'Would you order another one?', min: 0, max: 10 },
  ],
};

const originalTips: Record<string, string> = {
  aroma: 'How appealing is the scent?',
  taste: 'How well do the flavors work together?',
  presentation: 'Visual appeal and garnish',
  xFactor: 'Originality and innovation',
  overall: 'Overall impression',
};

/** Upgrade the old seed at read time. Never rewrite a host's custom scale or rubric. */
export function mixologyTemplate(item: ContestConfigItem): ContestConfigItem {
  if (item.id !== mixology.id || item.theme) return item;
  return {
    ...mixology,
    ...item,
    theme: 'mixology',
    attributes: item.attributes.map(attr => {
      const stock = mixology.attributes.find(category => category.id === attr.id);
      if (!stock) return attr;
      return {
        ...attr,
        ...(attr.label === 'xFactor' && attr.id === 'xFactor' && { label: stock.label }),
        ...(attr.description === originalTips[attr.id] && { description: stock.description }),
      };
    }),
  };
}
