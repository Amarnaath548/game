import { STAVES } from '../core/MetaProgression.js';
import { STAFF_COST } from '../config/economy.js';
import { paintIcon } from './gameIcons.js';

const STAFF_ICON_ID_MAP = {
  PYRO_STAFF: 'agni',
  CRYO_STAFF: 'jala',
  ELECTRO_STAFF: 'prithvi',
  VENOM_STAFF: 'naga',
  PIERCE_STAFF: 'vayu',
  BLAST_STAFF: 'surya',
  HOMING_STAFF: 'akasha',
  SHIELD_STAFF: 'kavacha',
  agni: 'agni',
  jala: 'jala',
  prithvi: 'prithvi',
  naga: 'naga',
  vayu: 'vayu',
  surya: 'surya',
  akasha: 'akasha',
  kavacha: 'kavacha'
};

const VALID_STAFF_ICON_IDS = ['agni', 'jala', 'prithvi', 'naga', 'vayu', 'surya', 'akasha', 'kavacha'];

export function getStaffIconSrc(staffId) {
  const mapped = STAFF_ICON_ID_MAP[staffId] || staffId;
  if (VALID_STAFF_ICON_IDS.includes(mapped)) {
    return `./lobby/staff_${mapped}.webp`;
  }
  return './lobby/icon_staves.png';
}

export class StavesView {
  constructor(container, metaProgression, onUpdate) {
    this.container = container;
    this.meta = metaProgression;
    this.onUpdate = onUpdate;
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    const sortedStaves = [...STAVES].sort(
      (a, b) => (STAFF_COST[a.id] ?? a.cost) - (STAFF_COST[b.id] ?? b.cost)
    );

    sortedStaves.forEach((staff) => {
      const cost = STAFF_COST[staff.id] ?? staff.cost;
      const isUnlocked = this.meta.data.unlockedStaves.includes(staff.id);
      const isSelected = this.meta.data.selectedStaffId === staff.id;
      const canAfford = this.meta.data.gold >= cost;
      const accentHex = '#' + staff.colorHex.toString(16).padStart(6, '0');
      const iconSrc = getStaffIconSrc(staff.id);

      const card = document.createElement('div');
      card.className = `staff-card gm-card ${isSelected ? 'selected equipped' : isUnlocked ? 'owned' : 'locked'}`;

      let btnHtml;
      if (isSelected) {
        btnHtml = `<button class="staff-action-btn gm-btn gm-btn--green btn-equipped" disabled>EQUIPPED</button>`;
      } else if (isUnlocked) {
        btnHtml = `<button class="staff-action-btn gm-btn gm-btn--green btn-equip btn-select">EQUIP</button>`;
      } else if (canAfford) {
        btnHtml = `<button class="staff-action-btn gm-btn gm-btn--gold btn-unlock">UNLOCK <img src="./lobby/icon_gold.png" class="btn-coin" alt="Gold" /> ${cost}</button>`;
      } else {
        btnHtml = `<button class="staff-action-btn gm-btn gm-btn--stone btn-unlock btn-unaffordable" disabled>UNLOCK <img src="./lobby/icon_gold.png" class="btn-coin" alt="Gold" /> <span class="price-unaffordable">${cost}</span></button>`;
      }

      const cornerBadge = isSelected
        ? `<span style="position:absolute;top:6px;right:6px;z-index:3;pointer-events:none;">${paintIcon('badgeCheck', 18)}</span>`
        : !isUnlocked
          ? `<span style="position:absolute;top:6px;right:6px;z-index:3;pointer-events:none;">${paintIcon('lock', 18)}</span>`
          : '';

      card.innerHTML = `
        ${cornerBadge}
        <div class="staff-icon-wrap">
          <div class="staff-icon-glow" style="background: radial-gradient(circle, ${accentHex}80 0%, ${accentHex}00 70%);"></div>
          <div class="gm-medallion staff-medallion">
            <img src="${iconSrc}" alt="${staff.name}" class="staff-icon-img" onerror="this.onerror=null;this.src='./lobby/icon_staves.png';" />
          </div>
        </div>
        <div class="staff-name" style="color: ${accentHex};">${staff.name}</div>
        <div class="staff-desc">${staff.perkDesc}</div>
        ${btnHtml}
      `;

      const btn = card.querySelector('.staff-action-btn');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isSelected) return;
        if (isUnlocked) {
          this.meta.selectStaff(staff.id);
          this.onUpdate?.();
        } else if (this.meta.unlockStaff(staff.id)) {
          this.onUpdate?.(true);
        }
      });

      this.container.appendChild(card);
    });
  }
}
