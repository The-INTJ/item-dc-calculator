import type { Contest, ContestConfigItem } from '@/contest/contexts/contest/contestTypes';

export const gingerbreadBirthday: ContestConfigItem = {
  id: 'builtin-gingerbread-birthday',
  theme: 'gingerbread',
  topic: 'Gingerbread Birthday',
  entryLabel: 'Build',
  entryLabelPlural: 'Builds',
  contestantLabel: 'Baker',
  contestantLabelPlural: 'Bakers',
  attributes: [
    { id: 'construction', label: 'Cookie Construction', description: 'Look at how well the build stands.', min: 0, max: 10 },
    { id: 'icing', label: 'Icing Artistry', description: 'Follow the piping, snowy edges, and tiny finishing touches.', min: 0, max: 10 },
    { id: 'candy', label: 'Candy Creativity', description: 'Spot the most inventive use of sweets and unexpected materials.', min: 0, max: 10 },
    { id: 'story', label: 'Story & Theme', description: 'How clear is the concept, and how fully did they commit to it?', min: 0, max: 10 },
  ],
};

/** Refresh the stock rubric while the party is still in setup, before anyone can vote. */
export function gingerbreadSetupConfig(contest: Contest) {
  const config = contest.config;
  if (config?.theme !== 'gingerbread' || contest.rounds?.length ||
      (contest.judgingPhase && contest.judgingPhase !== 'setup')) return config;
  const oldStory = config.attributes.find((item) => item.id === 'birthday' && item.label === 'Birthday Spirit');
  if (!oldStory || config.attributes.some((item) => item.id === 'story')) return config;
  const [construction, , , story] = gingerbreadBirthday.attributes;
  return {
    ...config,
    ...(config.entryLabel === 'House' && config.entryLabelPlural === 'Houses' && { entryLabel: 'Build', entryLabelPlural: 'Builds' }),
    attributes: config.attributes.map((item) => {
      if (item === oldStory) return { ...item, id: story.id, label: story.label, description: story.description };
      if (item.id === 'construction' && item.description === 'Look at the walls, roofline, and how well the house stands.') {
        return { ...item, description: construction.description };
      }
      return item;
    }),
  };
}
