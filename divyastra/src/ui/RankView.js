import { RANKS } from '../core/MetaProgression.js';
import { RANK_REWARDS } from '../config/economy.js';
import { iconGold, iconGem } from './icons.js';
import { paintIcon } from './gameIcons.js';

const TROPHY_IMG = '<img src="./lobby/icon_trophy.png" class="rank-trophy-ico" alt="" />';

export class RankView {
  constructor(container, metaProgression, onClaim) {
    this.container = container;
    this.meta = metaProgression;
    this.onClaim = onClaim;
  }

  render() {
    if (!this.container || !this.meta) return;
    const trophies = this.meta.data.trophies || 0;
    const currentRank = this.meta.getRank();
    const curIdx = RANKS.findIndex((r) => r.id === currentRank.id);
    const nextRank = curIdx >= 0 && curIdx < RANKS.length - 1 ? RANKS[curIdx + 1] : null;
    const claimed = Array.isArray(this.meta.data.claimedRanks) ? this.meta.data.claimedRanks : [];

    const pct = nextRank
      ? Math.min(100, Math.max(0, Math.round((trophies / nextRank.minTrophies) * 100)))
      : 100;
    const barText = nextRank ? `${trophies} / ${nextRank.minTrophies} to ${nextRank.title}` : 'MAX RANK';

    const headerHtml = `
      <div class="gm-card rank-header-card">
        <div class="rank-header-top">
          <div class="rank-header-current">
            ${TROPHY_IMG}
            <span class="rank-header-title" style="color:${currentRank.color}">${currentRank.title}</span>
          </div>
          <div class="rank-header-count">${TROPHY_IMG} <span>${trophies}</span></div>
        </div>
        <div class="gm-bar rank-header-bar">
          <div class="gm-bar-track"><div class="gm-bar-fill" style="width:${pct}%"></div></div>
          <span class="gm-bar-text">${barText}</span>
        </div>
      </div>
    `;

    const ladderHtml = RANKS.map((rank) => {
      const reached = trophies >= rank.minTrophies;
      const isCurrent = rank.id === currentRank.id;
      const isClaimed = claimed.includes(rank.id);
      const reward = RANK_REWARDS[rank.id];
      const statusIcon = reached ? paintIcon('badgeCheck', 15) : paintIcon('lock', 14);

      let rewardHtml = `<div class="rank-reward-none">Starting Rank</div>`;
      if (reward) {
        const rewardVal = `${iconGold(13)} ${reward.gold}${reward.gems ? ` + ${iconGem(13)} ${reward.gems}` : ''}`;
        if (!reached) {
          rewardHtml = `
            <div class="rank-reward-line rank-reward-locked">${rewardVal}</div>
            <div class="rank-status-tag rank-tag-locked">${paintIcon('lock', 12)} Locked</div>
          `;
        } else if (!isClaimed) {
          rewardHtml = `
            <div class="rank-reward-line">${rewardVal}</div>
            <button type="button" class="gm-btn gm-btn--green gm-pulse rank-claim-btn" data-rank-id="${rank.id}">Claim</button>
          `;
        } else {
          rewardHtml = `
            <div class="rank-reward-line rank-reward-claimed">${rewardVal}</div>
            <div class="rank-status-tag rank-tag-claimed">${paintIcon('badgeCheck', 13)} Claimed</div>
          `;
        }
      }

      return `
        <div class="gm-card rank-step-card${isCurrent ? ' is-current' : ''}${reached ? ' is-reached' : ' is-locked'}" style="--rank-color:${rank.color}">
          <span class="rank-step-badge">${statusIcon}</span>
          <div class="rank-step-title" style="color:${rank.color}">${rank.title}</div>
          <div class="rank-step-req">${TROPHY_IMG} ${rank.minTrophies}</div>
          <div class="rank-step-reward">${rewardHtml}</div>
        </div>
      `;
    }).join('');

    const earnHtml = `
      <div class="gm-card rank-earn-box">
        <span class="rank-earn-label">How to earn trophies:</span>
        <div class="rank-earn-pills">
          <span class="rank-earn-pill is-pos">Win +30</span>
          <span class="rank-earn-pill is-pos">Top 3 +15</span>
          <span class="rank-earn-pill is-pos">Top 6 +5</span>
          <span class="rank-earn-pill is-neg">Otherwise -10</span>
        </div>
      </div>
    `;

    this.container.innerHTML = `${headerHtml}<div class="rank-ladder">${ladderHtml}</div>${earnHtml}`;

    this.container.querySelectorAll('.rank-claim-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.meta.claimRankReward(btn.dataset.rankId);
        if (res) this.onClaim?.(res);
      });
    });
  }
}
