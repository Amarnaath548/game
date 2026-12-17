import {
  iconSwords,
  iconDamageBurst,
  iconHourglass,
  iconWand,
  iconAstra,
  iconTrophy
} from './icons.js';
import { paintIcon } from './gameIcons.js';

const trophyIcon = (s) =>
  `<span style="display:contents"><img class="dv-icon dv-icon-paint" src="./lobby/icon_trophy.png" width="${s}" height="${s}" alt="" draggable="false" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';"><span style="display:none;align-items:center;justify-content:center;">${iconTrophy(s)}</span></span>`;

const QUEST_ICONS = {
  kills: (s) => paintIcon('skull', s),
  win: (s) => trophyIcon(s),
  top3: (s) => paintIcon('crown', s),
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
