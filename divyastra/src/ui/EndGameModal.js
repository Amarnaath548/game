import { iconSparkle, iconBook, iconUnlock } from './icons.js';
import { paintIcon } from './gameIcons.js';
import { formatEndlessTime } from '../config/endless.js';
import { loadAndTrimHero, getHeroSrc } from './HeroImageTrim.js';

const HERO_IMG = { tapasvi: 'hero_tapasvi.webp', jala: 'hero_jala.webp', prithvi: 'hero_prithvi.webp', agni: 'hero_agni.png' };

export function showEndGameModal(ctx) {
  const {
    meta, endModal, endTitle, endSubtitle, rewardTrophy, rewardGold,
    modalPlayAgainBtn, modalLobbyBtn, campaignManager, onLockMouse,
    isVictory, place, player, finishedQuests = [], spellbookSummary = null,
    devCheated = false, campRes = null, endlessRes = null
  } = ctx;

  const heroId = player?.hero?.id || 'tapasvi';
  const heroName = player?.hero?.name || 'Archmage';
  const heroFile = HERO_IMG[heroId] || HERO_IMG.tapasvi;
  const kills = player?.kills || 0;
  const isEndless = Boolean(endlessRes);
  const results = (devCheated || isEndless)
    ? { trophyChange: 0, newTrophies: meta.data.trophies, goldEarned: 0, newGold: meta.data.gold, heroXp: null, rankUp: null }
    : meta.applyMatchResults(place, kills, heroId);

  endModal.style.display = 'flex';
  const isDefeat = isEndless ? !endlessRes.isNewBest : campRes ? !campRes.completed : !isVictory;

  if (isEndless) {
    endTitle.innerHTML = endlessRes.isNewBest
      ? `<span class="title-win">NEW RECORD!</span>`
      : `<span class="title-loss">RUN OVER</span>`;
    endSubtitle.textContent = `${heroName} survived ${formatEndlessTime(endlessRes.survivalTime)} (Tier ${endlessRes.tier}).`;
  } else if (campRes) {
    endTitle.innerHTML = campRes.completed
      ? `<span class="title-win">VICTORY</span>`
      : `<span class="title-loss">DEFEAT</span>`;
    endSubtitle.textContent = campRes.completed
      ? (campRes.won ? 'Sanctum Champion! All rivals fallen.' : `Mission complete! Achieved rank #${place}.`)
      : `${heroName} defeated at rank #${place}. Required: top ${campRes.completeRank}.`;
  } else {
    endTitle.innerHTML = isVictory
      ? `<span class="title-win">VICTORY</span>`
      : `<span class="title-loss">DEFEAT</span>`;
    endSubtitle.textContent = isVictory
      ? `Glory to ${heroName}! Sanctum Champion.`
      : `${heroName} defeated at rank #${place} of 12.`;
  }

  const cardEl = endModal.querySelector('.end-modal-card');
  const rewardsBox = cardEl?.querySelector('.match-rewards-box');
  let bodyRow = document.getElementById('end-body-row');
  if (!bodyRow && cardEl && rewardsBox) {
    bodyRow = document.createElement('div');
    bodyRow.id = 'end-body-row';
    bodyRow.className = 'end-body-row';
    bodyRow.innerHTML = `<div class="end-portrait-wrap"><img id="end-hero-portrait" class="end-hero-portrait" alt="" /></div><div class="end-right-col"><div id="end-camp-stars" class="end-camp-stars"></div><div id="match-hero-stats"></div></div>`;
    cardEl.insertBefore(bodyRow, rewardsBox);
  }

  const portraitEl = document.getElementById('end-hero-portrait');
  if (portraitEl) {
    portraitEl.src = getHeroSrc(heroId, heroFile);
    portraitEl.alt = heroName;
    portraitEl.classList.toggle('defeat', isDefeat);
    loadAndTrimHero(heroId, heroFile).then((url) => {
      if (portraitEl.isConnected && portraitEl.src !== url) portraitEl.src = url;
    });
  }

  const starsBox = document.getElementById('end-camp-stars');
  if (starsBox) {
    if (campRes) {
      const earned = campRes.starsEarned || 0;
      starsBox.style.display = 'flex';
      starsBox.innerHTML = [1, 2, 3].map((i) =>
        `<span class="end-star${i <= earned ? ' earned' : ''}">${paintIcon(i <= earned ? 'starGold' : 'starEmpty', 26)}</span>`
      ).join('');
    } else {
      starsBox.style.display = 'none';
      starsBox.innerHTML = '';
    }
  }

  const statsEl = document.getElementById('match-hero-stats');
  const questHtml = finishedQuests?.length ? `<div class="quest-done-pill pill-olive">${iconSparkle(12)} Quest completed!</div>` : '';
  const newSpellHtml = spellbookSummary?.newSpells?.length
    ? `<div class="quest-done-pill">${iconBook(12)} New astra unlocked! (${spellbookSummary.newSpells.join(', ')})</div>` : '';
  const starHtml = spellbookSummary?.starsEarned
    ? `<div class="quest-done-pill pill-saffron">${paintIcon('starGold', 12)} Siddhi earned! (+${spellbookSummary.starsEarned})</div>` : '';
  const unlockedHtml = campRes?.unlockedNext
    ? `<div class="quest-done-pill pill-olive">${iconUnlock(12)} Next level unlocked!</div>` : '';
  const devHtml = devCheated
    ? `<div class="quest-done-pill pill-sindoor">DEV MATCH - no rewards</div>` : '';
  const endlessPill = isEndless && endlessRes.isNewBest
    ? `<div class="quest-done-pill pill-gold">${paintIcon('crown', 12)} Personal Best!</div>` : '';
  const rankUpHtml = results.rankUp
    ? `<div class="quest-done-pill pill-gold" style="border-color:${results.rankUp.color};color:${results.rankUp.color};">${paintIcon('crown', 12)} Rank up! ${results.rankUp.title}</div>` : '';

  if (statsEl) {
    if (isEndless) {
      statsEl.innerHTML = `${devHtml}${endlessPill}<div class="stat-pill">Score: <b>${endlessRes.score.toLocaleString()}</b></div><div class="stat-pill">Time: <b>${formatEndlessTime(endlessRes.survivalTime)}</b></div><div class="stat-pill" title="Victories">${paintIcon('skull', 13)} <b>${kills}</b> Victories</div><div class="stat-pill">Tier: <b>${endlessRes.tier}</b></div>${newSpellHtml}${starHtml}`;
    } else {
      statsEl.innerHTML = `${devHtml}<div class="stat-pill">${paintIcon('crown', 13)} <b>#${place}</b></div><div class="stat-pill" title="Victories">${paintIcon('skull', 13)} <b>${kills}</b> Victories</div>${rankUpHtml}${unlockedHtml}${questHtml}${newSpellHtml}${starHtml}`;
    }
  }

  if (isEndless) {
    rewardTrophy.innerHTML = `<img src="./lobby/icon_gem.png" class="counter-currency-img" alt="Score" /> Score Mode`;
    rewardGold.innerHTML = `<img src="./lobby/icon_trophy.png" class="counter-currency-img" alt="Best" /> ${endlessRes.bestScore.toLocaleString()} pts`;
  } else {
    const tSign = results.trophyChange >= 0 ? `+${results.trophyChange}` : `${results.trophyChange}`;
    rewardTrophy.innerHTML = `<img src="./lobby/icon_trophy.png" class="counter-currency-img" alt="Trophies" /> ${tSign} (${results.newTrophies})`;
    rewardGold.innerHTML = `<img src="./lobby/icon_gold.png" class="counter-currency-img" alt="Gold" /> +${results.goldEarned} (${results.newGold})`;
  }

  let xpRow = document.getElementById('end-hero-xp-row');
  if (!xpRow && cardEl && rewardsBox) {
    xpRow = document.createElement('div');
    xpRow.id = 'end-hero-xp-row';
    xpRow.className = 'end-hero-xp-row';
    rewardsBox.insertAdjacentElement('afterend', xpRow);
  }
  if (xpRow) {
    const hx = results.heroXp;
    if (hx && hx.gained > 0 && meta.getHeroProgress) {
      const prog = meta.getHeroProgress(heroId);
      const pct = prog.isMax ? 100 : Math.min(100, Math.round((prog.xpIntoLevel / Math.max(1, prog.xpForNext)) * 100));
      const lvlUpHtml = prog.ready
        ? `<span class="end-lvlup-ribbon gm-ribbon gm-ribbon--sm">READY TO LEVEL UP</span>`
        : '';
      xpRow.style.display = 'flex';
      xpRow.innerHTML = `<span class="end-xp-label">${heroName} +${hx.gained} XP</span><div class="gm-bar end-xp-bar"><div class="gm-bar-track"><div class="gm-bar-fill" style="width:${pct}%"></div></div><span class="gm-bar-text">${prog.isMax ? 'MAX' : `Lv ${prog.level}`}</span></div>${lvlUpHtml}`;
    } else {
      xpRow.style.display = 'none';
      xpRow.innerHTML = '';
    }
  }

  modalPlayAgainBtn.textContent = 'Retry';
  modalLobbyBtn.textContent = 'Menu';

  let nextBtn = document.getElementById('modal-next-level-btn');
  if (!nextBtn) {
    nextBtn = document.createElement('button');
    nextBtn.id = 'modal-next-level-btn';
    nextBtn.className = 'modal-btn gm-btn gm-btn--green';
    modalPlayAgainBtn.parentElement.insertBefore(nextBtn, modalPlayAgainBtn);
  }

  const canNext = !isEndless && campRes?.completed && campRes?.nextLevelId && (campaignManager ? campaignManager.isUnlocked(campRes.nextLevelId) : false);
  if (canNext) {
    nextBtn.style.display = 'inline-block';
    nextBtn.textContent = 'Next Level';
    nextBtn.onclick = () => {
      endModal.style.display = 'none';
      campaignManager.startLevel(campRes.nextLevelId);
      onLockMouse?.();
    };
  } else {
    nextBtn.style.display = 'none';
  }
}
