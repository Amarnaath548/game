const EXTRA_SFX = {
  playUiClick: 'ui_click',
  playUiBack: 'ui_back',
  playUiOpen: 'ui_open',
  playBuySuccess: 'buy_success',
  playPickCard: 'pick_card',
  playChestOpen: 'chest_open',
  playCrystalBreak: 'crystal_break',
  playShieldBlock: 'shield_block',
  playMushtiSwing: 'mushti_swing',
  playMushtiHit: 'mushti_hit',
  playAstraCast: 'astra_cast',
  playMultiKill: 'multi_kill',
  playZoneWarning: 'zone_warning',
  playVictory: 'victory',
  playDefeat: 'defeat'
};

export function attachSoundExtras(SoundManagerClass) {
  const proto = SoundManagerClass.prototype;
  for (const [method, key] of Object.entries(EXTRA_SFX)) {
    proto[method] = function () {
      if (key === 'victory' || key === 'defeat') this.duckMusic?.(0.4, 1.5);
      if (!this.muted) this.playAudioBuffer(key);
    };
  }

  proto.playStormTick = function () {
    if (this.muted) return;
    const now = performance.now();
    if (this._lastStormTick && now - this._lastStormTick < 1000) return;
    this._lastStormTick = now;
    this.playAudioBuffer('storm_tick');
  };
}
