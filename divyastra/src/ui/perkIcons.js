// Filled 36px inline SVG icons and accent glows for level-up perk cards

const PERK_VISUALS = {
  WINDWALKER: {
    color: '#38d9f5',
    glow: 'rgba(56, 217, 245, 0.34)',
    body: '<path d="M5 17.5V11h5.2v3.6l3.4 1.6a2.3 2.3 0 0 1 1.4 2.1V20H4.5v-1.2c0-.7.2-1.1.5-1.3Z" fill="currentColor"/><path d="M10.2 12.2c2.8-1.4 5.7-4.3 9.3-5.2-1.2 1.8-2.6 3.1-4.3 4 1.6-.2 3-.6 4.2-1.2-1.2 1.9-3.1 3.3-5.6 3.8 1.2.2 2.4.1 3.5-.3-1.4 1.6-3.7 2.5-6.1 2.2Z" fill="currentColor"/><path d="M11.6 11.8c2-1 4.1-2.6 6.4-3.7-1.5 1.7-3.6 3-5.9 3.7Z" fill="#fff" fill-opacity="0.32"/>'
  },
  GIANT_ARCANA: {
    color: '#ff9f1c',
    glow: 'rgba(255, 159, 28, 0.38)',
    body: '<path d="M12 1.8 14.3 7.6 20.2 4.6 17.1 10.3 22.4 12.4 16.8 14.6 19.6 20.2 13.8 17.2 12 22.4 10.1 17.2 4.4 20.1 7.2 14.6 1.6 12.4 6.9 10.3 3.8 4.6 9.7 7.6Z" fill="currentColor"/><circle cx="12" cy="12" r="4.2" fill="#fff" fill-opacity="0.35"/><circle cx="12" cy="12" r="2.1" fill="#fff" fill-opacity="0.6"/>'
  },
  VAMPIRIC_SOUL: {
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.38)',
    body: '<path d="M12 20.8c-.4 0-.8-.1-1.1-.4C6.5 16.7 3.2 13.6 3.2 9.4A4.9 4.9 0 0 1 8.1 4.5c1.5 0 2.9.7 3.9 1.9 1-1.2 2.4-1.9 3.9-1.9a4.9 4.9 0 0 1 4.9 4.9c0 4.2-3.3 7.3-7.7 11-.3.3-.7.4-1.1.4Z" fill="currentColor"/><path d="M12 8.8s-2.4 2.7-2.4 4.5a2.4 2.4 0 0 0 4.8 0c0-1.8-2.4-4.5-2.4-4.5Z" fill="#fff" fill-opacity="0.36"/><circle cx="17.8" cy="17.8" r="2.1" fill="currentColor" opacity="0.9"/><path d="M17.8 13.8s-2 2.5-2 3.8a2 2 0 0 0 4 0c0-1.3-2-3.8-2-3.8Z" fill="currentColor"/>'
  },
  TWIN_CAST: {
    color: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.34)',
    body: '<path d="M4.2 17.8 12.6 5.2l1.8 3.2L17.6 6l-1.9 10.6-3.3-2.1-3.1 4.7Z" fill="currentColor"/><path d="M9.6 19.6 17.2 8.4l1.5 2.4 2.2-1.2L19.4 18l-2.6-1.7-2.4 3.5Z" fill="currentColor" opacity="0.72"/><path d="M12.6 5.2 11.4 12l-2.8-1Z" fill="#fff" fill-opacity="0.28"/>'
  },
  SNIPER_VELOCITY: {
    color: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.34)',
    body: '<path d="M3 10.5h9.5V6.6L21.5 12l-9 5.4v-3.9H3Z" fill="currentColor"/><path d="M12.5 6.6 21.5 12H12.5Z" fill="#fff" fill-opacity="0.3"/><rect x="3" y="6.8" width="5.5" height="1.8" rx="0.9" fill="currentColor" opacity="0.7"/><rect x="4.5" y="15.4" width="4" height="1.8" rx="0.9" fill="currentColor" opacity="0.7"/>'
  },
  ARCANE_SHIELD: {
    color: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.36)',
    body: '<path d="M12 2.2 4 5.6v5.8c0 5.1 3.4 9.5 8 10.8 4.6-1.3 8-5.7 8-10.8V5.6Z" fill="currentColor"/><path d="M12 2.2v20c4.6-1.3 8-5.7 8-10.8V5.6Z" fill="#fff" fill-opacity="0.18"/><path d="M12 7.2 15.2 12 12 16.8 8.8 12Z" fill="#fff" fill-opacity="0.36"/>'
  },
  EXECUTIONER: {
    color: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.36)',
    body: '<path d="M12 2.4 15.8 9.2 21.6 12l-5.8 2.8L12 21.6l-3.8-6.8L2.4 12l5.8-2.8Z" fill="currentColor"/><path d="M12 2.4v19.2l3.8-6.8L21.6 12Z" fill="#fff" fill-opacity="0.22"/><path d="M12 8.2 13.8 12 12 15.8 10.2 12Z" fill="#fff" fill-opacity="0.45"/>'
  },
  ENDLESS_POWER: {
    color: '#ffd166',
    glow: 'rgba(255, 209, 102, 0.36)',
    body: '<path d="M13.5 2 5 13h6l-1 9 9-11h-6Z" fill="currentColor"/><path d="M13.5 2 11 13h2Z" fill="#fff" fill-opacity="0.3"/>'
  },
  ENDLESS_VITALITY: {
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.34)',
    body: '<path d="M12 20.6c-.4 0-.8-.1-1.1-.4C6.5 16.5 3.4 13.5 3.4 9.3A4.8 4.8 0 0 1 8.2 4.5c1.5 0 2.8.7 3.8 1.9 1-1.2 2.3-1.9 3.8-1.9a4.8 4.8 0 0 1 4.8 4.8c0 4.2-3.1 7.2-7.5 10.9-.3.3-.7.4-1.1.4Z" fill="currentColor"/><rect x="10.8" y="8.4" width="2.4" height="6.8" rx="0.8" fill="#fff" fill-opacity="0.42"/><rect x="8.6" y="10.6" width="6.8" height="2.4" rx="0.8" fill="#fff" fill-opacity="0.42"/>'
  },
  ENDLESS_HASTE: {
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.34)',
    body: '<path d="M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9Zm1 9.4-3.6 3.2-1.4-1.5 2.9-2.6V6.8h2.1Z" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="#fff" fill-opacity="0.38"/>'
  },
  ENDLESS_SWIFT: null,
  ENDLESS_WISDOM: {
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.36)',
    body: '<path d="M12 2.2 14.6 9.4 21.8 12l-7.2 2.6L12 21.8l-2.6-7.2L2.2 12l7.2-2.6Z" fill="currentColor"/><circle cx="12" cy="12" r="2.8" fill="#fff" fill-opacity="0.4"/>'
  }
};

PERK_VISUALS.ENDLESS_SWIFT = PERK_VISUALS.WINDWALKER;

export function getPerkVisual(perkId) {
  return PERK_VISUALS[perkId] || PERK_VISUALS.GIANT_ARCANA;
}

export function renderPerkIcon(perkId, size = 36) {
  const visual = getPerkVisual(perkId);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="perk-emblem-svg" aria-hidden="true">${visual.body}</svg>`;
}
