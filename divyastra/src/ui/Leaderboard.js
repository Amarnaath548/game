import { iconCrown, iconPeople } from './icons.js';

export class Leaderboard {
  constructor(containerEl = null) {
    this.container = containerEl || document.getElementById('leaderboard');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'leaderboard';
      const hud = document.getElementById('hud') || document.body;
      hud.appendChild(this.container);
    }
    this.container.innerHTML = `
      <div class="leaderboard-header dv-panel">
        <span class="leaderboard-title">${iconCrown(14)} <span class="lb-title-desktop">LEADERS</span><span class="lb-mobile-pill">Rank <span id="lb-rank-val">1</span> &middot;</span></span>
        <span class="leaderboard-alive"><span class="lb-alive-icon">${iconPeople(13)}</span> <span id="alive-count">12</span><span class="lb-alive-suffix"> alive</span></span>
      </div>
      <div class="leaderboard-cols"><span>RIVAL</span><span>WINS</span></div>
      <div id="leaderboard-rows" class="leaderboard-rows"></div>
    `;
    this.rowsContainer = this.container.querySelector('#leaderboard-rows');
    this.aliveCountEl = this.container.querySelector('#alive-count');
    this.rankValEl = this.container.querySelector('#lb-rank-val');
    this.timer = 0;
    this.rowEls = [];
  }

  update(actors, player, dt = 0.5) {
    this.timer += dt;
    if (this.timer < 0.5) return;
    this.timer = 0;

    const alive = (actors || []).filter((a) => !a.isDead);
    if (this.aliveCountEl) this.aliveCountEl.textContent = alive.length;

    const sorted = [...alive].sort((a, b) => {
      const kA = a.kills || 0, kB = b.kills || 0;
      if (kB !== kA) return kB - kA;
      return (b.level || 1) - (a.level || 1);
    });

    const playerIdx = sorted.findIndex((a) => a === player || a.isPlayer);
    if (this.rankValEl) {
      this.rankValEl.textContent = playerIdx >= 0 ? `${playerIdx + 1}` : '-';
    }
    const top5 = sorted.slice(0, 5).map((actor, i) => ({
      actor,
      rank: i + 1,
      isPlayer: actor === player || actor.isPlayer
    }));

    if (player && playerIdx >= 5 && !player.isDead) {
      top5.push({ actor: player, rank: playerIdx + 1, isPlayer: true });
    }

    while (this.rowEls.length < top5.length) {
      const row = document.createElement('div');
      row.className = 'leaderboard-row';
      row.innerHTML = `<span class="lb-name-col"><span class="lb-rank"></span><span class="lb-name"></span></span><span class="lb-score" title="Wins"></span>`;
      this.rowsContainer.appendChild(row);
      this.rowEls.push(row);
    }

    for (let i = 0; i < this.rowEls.length; i++) {
      const row = this.rowEls[i];
      if (i < top5.length) {
        const item = top5[i];
        row.style.display = 'flex';
        row.className = `leaderboard-row ${item.isPlayer ? 'lb-player' : ''}`;
        const rankEl = row.querySelector('.lb-rank');
        const nameEl = row.querySelector('.lb-name');
        const scoreEl = row.querySelector('.lb-score');
        const dName = item.actor.displayName || item.actor.name || (item.isPlayer ? 'Player' : 'Bot');
        if (rankEl) rankEl.textContent = `${item.rank}.`;
        if (nameEl) nameEl.textContent = dName;
        if (scoreEl) scoreEl.textContent = `${item.actor.kills || 0}`;
      } else {
        row.style.display = 'none';
      }
    }
  }

  reset() {
    this.timer = 0;
    if (this.rankValEl) this.rankValEl.textContent = '1';
    if (this.rowEls) {
      this.rowEls.forEach((r) => { r.style.display = 'none'; });
    }
  }
}
