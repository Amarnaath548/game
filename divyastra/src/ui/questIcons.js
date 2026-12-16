import {
  iconSwords,
  iconDamageBurst,
  iconHourglass,
  iconWand,
  iconAstra
} from './icons.js';
import { paintIcon } from './gameIcons.js';

const QUEST_ICONS = {
  kills: (s) => paintIcon('skull', s),
  win: (s) => paintIcon('crown', s),
  top3: (s) => paintIcon('medal', s),
  damage: (s) => iconDamageBurst(s),
  gems: (s) => paintIcon('gemBlue', s),
  survive: (s) => iconHourglass(s),
  casts: (s) => iconWand(s),
  level: (s) => paintIcon('starGold', s),
  reachT3: (s) => iconAstra(s)
};

export const getQuestIcon = (questType, size = 34) => {
  const render = QUEST_ICONS[questType];
  return render ? render(size) : iconSwords(size);
};
