// Shared SVG Icons (stroke style, 2px line, currentColor, 24px viewBox)
const svg = (inner, size = 18, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

export const iconCrown = (size = 16, cls = '') =>
  svg('<path d="M3 18h18l-2-11-5 5-4-7-4 7-5-5z"/><line x1="3" y1="20" x2="21" y2="20"/>', size, cls);

export const iconPeople = (size = 14, cls = '') =>
  svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', size, cls);

export const iconSkull = (size = 15, cls = '') =>
  svg('<path d="M9 18v3h6v-3"/><path d="M5 12c0-4.4 3.1-8 7-8s7 3.6 7 8c0 3.2-1.8 5.7-4 6.8V18H9v.8C6.8 17.7 5 15.2 5 12z"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>', size, cls);

export const iconSpeaker = (size = 14, cls = '', muted = false) => {
  if (muted) {
    return svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="2" y1="2" x2="22" y2="22"/>', size, cls);
  }
  return svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>', size, cls);
};

export const iconClose = (size = 16, cls = '') =>
  svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', size, cls);

export const iconChevronLeft = (size = 16, cls = '') =>
  svg('<polyline points="15 18 9 12 15 6"/>', size, cls);

export const iconChevronRight = (size = 16, cls = '') =>
  svg('<polyline points="9 18 15 12 9 6"/>', size, cls);

export const iconFist = (size = 18, cls = '') =>
  svg('<path d="M7 11V7a2 2 0 0 1 4 0v4"/><path d="M11 10V5a2 2 0 0 1 4 0v5"/><path d="M15 10V6a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6H9a5 5 0 0 1-5-5v-2a2 2 0 0 1 4 0"/><line x1="4" y1="13" x2="8" y2="13"/>', size, cls);

export const iconSwords = (size = 16, cls = '') =>
  svg('<line x1="14.5" y1="17.5" x2="3" y2="6"/><path d="M3 6l2-3 3 2-2 3"/><line x1="9.5" y1="6.5" x2="21" y2="18"/><path d="M21 18l-2 3-3-2 2-3"/><line x1="19" y1="5" x2="5" y2="19"/><line x1="17" y1="3" x2="21" y2="7"/><line x1="3" y1="17" x2="7" y2="21"/>', size, cls);

export const iconLock = (size = 14, cls = '') =>
  svg('<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', size, cls);

export const iconUnlock = (size = 14, cls = '') =>
  svg('<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>', size, cls);

export const iconCheck = (size = 14, cls = '') =>
  svg('<polyline points="20 6 9 17 4 12"/>', size, cls);

export const iconStar = (size = 14, filled = true, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

export const iconMap = (size = 14, cls = '') =>
  svg('<polygon points="1 6 8 2 16 6 23 2 23 18 16 22 8 18 1 22 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>', size, cls);

export const iconTrophy = (size = 14, cls = '') =>
  svg('<path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2"/><path d="M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M4 3h16v6a8 8 0 0 1-16 0V3z"/><path d="M12 17v4"/><path d="M8 21h8"/>', size, cls);

export const iconSparkle = (size = 16, cls = '') =>
  svg('<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>', size, cls);

export const iconBook = (size = 14, cls = '') =>
  svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', size, cls);

export const iconFlame = (size = 16, cls = '') =>
  svg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 17c1.38 0 2.5-1.12 2.5-2.5 0-1.5-1.5-2.5-1.5-4 0-1.5 1-2.5 1-3.5-1 1-3 3-3 5.5z"/><path d="M12 2c1 3 5 4.5 5 9.5a7 7 0 1 1-14 0c0-4 3.5-7 5.5-9.5z"/>', size, cls);

export const iconDroplet = (size = 16, cls = '') =>
  svg('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>', size, cls);

export const iconRock = (size = 16, cls = '') =>
  svg('<polygon points="3 14 7 5 17 3 21 11 18 20 6 21 3 14"/>', size, cls);

export const iconFullscreen = (size = 14, cls = '') =>
  svg('<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>', size, cls);

export const iconPhoneRotate = (size = 40, cls = '') =>
  svg('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/><path d="M18 9l3 3-3 3"/><path d="M21 12h-6"/>', size, cls);

export const iconDash = (size = 20, cls = '') =>
  svg('<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>', size, cls);

export const iconHeart = (size = 20, cls = '') =>
  svg('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>', size, cls);

export const iconBoot = (size = 20, cls = '') =>
  svg('<path d="M7 3h6v9l4 2a3 3 0 0 1 2 2.8V19H5v-3l2-2V3z"/><line x1="5" y1="21" x2="19" y2="21"/>', size, cls);

export const iconMagnet = (size = 20, cls = '') =>
  svg('<path d="M6 5v8a6 6 0 0 0 12 0V5"/><path d="M10 5v8a2 2 0 0 0 4 0V5"/><line x1="6" y1="5" x2="10" y2="5"/><line x1="14" y1="5" x2="18" y2="5"/><line x1="6" y1="9" x2="10" y2="9"/><line x1="14" y1="9" x2="18" y2="9"/>', size, cls);

export const iconClock = (size = 20, cls = '') =>
  svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>', size, cls);

export const iconShield = (size = 20, cls = '') =>
  svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', size, cls);

export const iconDashArrows = (size = 20, cls = '') =>
  svg('<polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>', size, cls);

export const iconCoin = (size = 20, cls = '') =>
  svg('<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-5 0c0 1.5 2 2 2.5 2.5s2.5 1 2.5 2.5a2.5 2.5 0 0 1-5 0"/><line x1="12" y1="6" x2="12" y2="7.5"/><line x1="12" y1="16.5" x2="12" y2="18"/>', size, cls);

export const iconTop3Medal = (size = 34, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18c-3-2-4.5-6-3-10m13 10c3-2 4.5-6 3-10" stroke="#F6C85A" stroke-width="2"/><path d="M5 12l-1.8-1m1.5 4.2-2-.2M19 12l1.8-1m-1.5 4.2 2-.2M9 19.5c1.9.7 4.1.7 6 0" stroke="#E3A12B" stroke-width="1.8"/><circle cx="12" cy="11.5" r="5.5" fill="#F6C85A" stroke="#1a1226" stroke-width="1.5"/><text x="12" y="14.5" text-anchor="middle" font-size="9" font-weight="900" font-family="sans-serif" fill="#1a1226">3</text></svg>`;

export const iconDamageBurst = (size = 34, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2c1.2 4.2 6.5 6.4 6.5 12.2A6.5 6.5 0 0 1 5.5 14.2c0-2.6 1.7-4.2 2.6-6.2 1.4 1.8 2.4 1.8 2.8 0 .4-2.1.4-3.7 1.1-6Z" fill="#FF6B1A" stroke="#1a1226" stroke-width="1.5"/><path d="M12 10.5c.8 2.2 3.2 3.3 3.2 6a3.2 3.2 0 1 1-6.4 0c0-1.4 1-2.2 1.5-3.3.7 1 1.3 1 1.7-.7Z" fill="#FFD166" stroke="#D9480F" stroke-width=".9"/></svg>`;

export const iconBlueGem = (size = 34, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="none" stroke-linejoin="round" stroke-linecap="round"><polygon points="7 4 17 4 21 9.5 12 21 3 9.5" fill="#2563EB" stroke="#1a1226" stroke-width="1.6"/><polygon points="7 4 17 4 15 9.5 9 9.5" fill="#7DD3FC"/><polygon points="9 9.5 15 9.5 12 21" fill="#38BDF8" opacity=".85"/><line x1="3" y1="9.5" x2="21" y2="9.5" stroke="#BAE6FD" stroke-width="1.1"/></svg>`;

export const iconHourglass = (size = 34, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v2.5c0 2.6-2.2 4.4-5 5.5-2.8-1.1-5-2.9-5-5.5V4Z" fill="#BAE6FD" fill-opacity=".35" stroke="#E2E8F0" stroke-width="1.6"/><path d="M7 20h10v-2.5c0-2.6-2.2-4.4-5-5.5-2.8 1.1-5 2.9-5 5.5V20Z" fill="#FFE070" fill-opacity=".85" stroke="#E2E8F0" stroke-width="1.6"/><path d="M9.2 6.8h5.6L12 10.2Z" fill="#FFE070"/><line x1="5.5" y1="3.5" x2="18.5" y2="3.5" stroke="#F6C85A" stroke-width="2.4"/><line x1="5.5" y1="20.5" x2="18.5" y2="20.5" stroke="#F6C85A" stroke-width="2.4"/></svg>`;

export const iconWand = (size = 34, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="20" x2="15" y2="9" stroke="#C084FC" stroke-width="3"/><line x1="4" y1="20" x2="15" y2="9" stroke="#F5D0FE" stroke-width="1.2"/><path d="M16.5 3l1.1 2.9L20.5 7l-2.9 1.1L16.5 11l-1.1-2.9L12.5 7l2.9-1.1Z" fill="#FFE070" stroke="#1a1226" stroke-width="1.1"/><path d="M9.5 4.5v2M8.5 5.5h2M19.5 13.5v2M18.5 14.5h2" stroke="#7FE3F0" stroke-width="1.6"/></svg>`;

export const iconAstra = (size = 34, cls = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon ${cls}" style="filter:drop-shadow(0 0 4px rgba(255,209,102,.85));" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" stroke="#F6C85A" stroke-width="1.3" stroke-dasharray="3 2.5" opacity=".8"/><polygon points="13.5 2.5 6 13 11.5 13 10.5 21.5 18 11 12.5 11" fill="#FFE070" stroke="#1a1226" stroke-width="1.4"/></svg>`;

export const iconGold = (size = 15, cls = '') =>
  `<img src="./lobby/icon_gold.png" class="currency-coin ${cls}" style="width:${size}px;height:${size}px;vertical-align:middle;object-fit:contain;display:inline-block;" alt="Gold" />`;

export const iconGem = (size = 15, cls = '') =>
  `<img src="./lobby/icon_gem.png" class="currency-gem ${cls}" style="width:${size}px;height:${size}px;vertical-align:middle;object-fit:contain;display:inline-block;" alt="Gems" />`;

export const elementIcon = (elem, size = 14) => {
  if (elem === 'F') return iconFlame(size);
  if (elem === 'W') return iconDroplet(size);
  if (elem === 'E') return iconRock(size);
  return '';
};

export const elementEmblem = (elem, size = 40) => {
  let body = '';
  if (elem === 'E') {
    body = '<path d="M12 2.5L20 9.5L17.2 19.5L12 21.5L6.8 19.5L4 9.5Z" fill="currentColor"/><path d="M12 2.5L16.5 9.8L12 21.5L7.5 9.8Z" fill="#fff" fill-opacity="0.16"/><path d="M12 7L14.5 11.2L12 16.5L9.5 11.2Z" fill="#fff" fill-opacity="0.22"/>';
  } else if (elem === 'F') {
    body = '<path d="M12.4 2c.7 3.8 6.1 5.8 6.1 11.4A6.5 6.5 0 0 1 5.5 13.8c0-2.5 1.4-4.1 2.4-5.7.9 1.6 1.8 1.8 2.2.2.4-1.8.8-3.8 2.3-6.3Z" fill="currentColor"/><path d="M12.1 10.6c.7 1.8 2.8 2.8 2.8 5.2a2.9 2.9 0 0 1-5.8 0c0-1.2.8-2 1.3-2.9.6.8 1.2.8 1.7-2.3Z" fill="#fff" fill-opacity="0.26"/>';
  } else if (elem === 'W') {
    body = '<path d="M12 2.3S5.2 9.4 5.2 14.3a6.8 6.8 0 0 0 13.6 0C18.8 9.4 12 2.3 12 2.3Z" fill="currentColor"/><path d="M9.6 11.6a4.2 4.2 0 0 0-.8 3.1c.2 1.4 1.1 2.6 2.3 3.2-1.9-.1-3.5-1.6-3.7-3.6-.1-1.2.7-2.2 2.2-2.7Z" fill="#fff" fill-opacity="0.32"/>';
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="dv-icon element-emblem-svg" aria-hidden="true">${body}</svg>`;
};

export const elementRuneRing = (size = 54) =>
  `<svg viewBox="0 0 56 56" width="${size}" height="${size}" class="element-pick-rune" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 3.5" opacity="0.45"/><circle cx="28" cy="28" r="22.5" fill="none" stroke="currentColor" stroke-width="0.7" opacity="0.28"/><circle cx="28" cy="2" r="1.4" fill="currentColor" opacity="0.55"/><circle cx="54" cy="28" r="1.4" fill="currentColor" opacity="0.55"/><circle cx="28" cy="54" r="1.4" fill="currentColor" opacity="0.55"/><circle cx="2" cy="28" r="1.4" fill="currentColor" opacity="0.55"/></svg>`;

export const renderStars = (count, max = 5, size = 13) => {
  let res = '';
  for (let i = 1; i <= max; i++) {
    res += iconStar(size, i <= count);
  }
  return res;
};
