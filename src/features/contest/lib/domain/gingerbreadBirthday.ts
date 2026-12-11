import type { ContestConfigItem } from '@/contest/contexts/contest/contestTypes';

export const gingerbreadBirthday: ContestConfigItem = {
  id: 'builtin-gingerbread-birthday',
  theme: 'gingerbread',
  topic: 'Gingerbread Birthday',
  entryLabel: 'House',
  entryLabelPlural: 'Houses',
  contestantLabel: 'Baker',
  contestantLabelPlural: 'Bakers',
  attributes: [
    { id: 'construction', label: 'Cookie Construction', description: 'Look at the walls, roofline, and how well the house stands.', min: 0, max: 10 },
    { id: 'icing', label: 'Icing Artistry', description: 'Follow the piping, snowy edges, and tiny finishing touches.', min: 0, max: 10 },
    { id: 'candy', label: 'Candy Creativity', description: 'Spot the most inventive use of sweets and unexpected materials.', min: 0, max: 10 },
    { id: 'birthday', label: 'Birthday Spirit', description: 'How would it feel to open the door and find a birthday party inside?', min: 0, max: 10 },
  ],
};
