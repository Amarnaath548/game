import { iconGold } from './icons.js';
import { paintIcon } from './gameIcons.js';
import { getQuestIcon } from './questIcons.js';

export class QuestView {
  constructor(container, tabBadgeEl, questManager, metaProgression, onClaim) {
    this.container = container;
    this.tabBadgeEl = tabBadgeEl;
    this.questManager = questManager;
    this.meta = metaProgression;
    this.onClaim = onClaim;
  }

  render() {
    if (this.tabBadgeEl) {
      this.tabBadgeEl.classList.toggle('visible', this.questManager.hasClaimable());
    }
    if (!this.container) return;

    this.container.innerHTML = '';
    const quests = this.questManager.getQuests();

    quests.forEach((q) => {
      const isComplete = q.progress >= q.target;
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));

      const card = document.createElement('div');
      card.className = `quest-card gm-card ${q.claimed ? 'claimed' : isComplete ? 'claimable' : ''}`;

      const btnHtml = q.claimed
        ? `<button class="quest-btn gm-btn gm-btn--stone quest-btn-claimed" disabled>CLAIMED</button>`
        : isComplete
          ? `<button class="quest-btn gm-btn gm-btn--green quest-btn-claim gm-pulse">CLAIM</button>`
          : '';

      if (q.claimed || isComplete) card.style.position = 'relative';
      const cornerBadge = q.claimed
        ? `<span style="position:absolute;top:6px;right:6px;z-index:3;pointer-events:none;">${paintIcon('badgeCheck', 18)}</span>`
        : isComplete
          ? `<span style="position:absolute;top:6px;right:6px;z-index:3;pointer-events:none;">${paintIcon('badgeNew', 16)}</span>`
          : '';

      card.innerHTML = `
        ${cornerBadge}
        <div class="gm-medallion quest-medallion">${getQuestIcon(q.type, 34)}</div>
        <div class="quest-info">
          <div class="quest-title">${q.text}</div>
          <div class="quest-bar-wrap gm-bar">
            <div class="gm-bar-track"><div class="gm-bar-fill" style="width: ${pct}%"></div></div>
            <span class="gm-bar-text quest-bar-text">${q.progress} / ${q.target}</span>
          </div>
        </div>
        <div class="quest-reward-badge" style="margin-left:auto;">+${q.goldReward} ${iconGold(14)}</div>
        ${btnHtml}
      `;

      if (isComplete && !q.claimed) {
        card.querySelector('.quest-btn-claim').addEventListener('click', () => {
          this.questManager.claim(q.id, this.meta);
          this.render();
          if (this.onClaim) this.onClaim();
        });
      }

      this.container.appendChild(card);
    });
  }
}
