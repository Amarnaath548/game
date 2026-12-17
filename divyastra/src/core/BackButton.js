const EXIT_WINDOW_MS = 2000;

function isVisible(el) {
  return Boolean(el && window.getComputedStyle(el).display !== 'none');
}

function isDesktopPlatform() {
  if (window.Capacitor?.isNativePlatform?.()) return false;
  return !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

/**
 * Handles Android hardware back navigation dispatched via the `divyastra:back` event.
 */
export class BackButton {
  constructor({ ui, matchManager, input, onLockMouse }) {
    this.ui = ui;
    this.matchManager = matchManager;
    this.input = input;
    this.onLockMouse = onLockMouse;
    this.lastBackAt = 0;
    this.confirmEl = null;

    this._onBack = () => this.handleBack();
    window.addEventListener('divyastra:back', this._onBack);
  }

  _ensureConfirmModal() {
    if (this.confirmEl) return this.confirmEl;

    const modal = document.createElement('div');
    modal.id = 'leave-match-modal';
    modal.className = 'gm-backdrop';
    modal.style.cssText = 'display:none; z-index:9999;';
    modal.innerHTML = `
      <div class="gm-frame" style="width:min(320px, 88vw); padding:28px 22px 20px; text-align:center;">
        <div class="gm-ribbon">PAUSED</div>
        <div style="color:#EFE6D2; font-size:16px; font-weight:700; margin:12px 0 20px;">Leave match?</div>
        <div style="display:flex; gap:12px; justify-content:center;">
          <button type="button" id="leave-resume-btn" class="gm-btn gm-btn--gold" style="min-width:110px;">Resume</button>
          <button type="button" id="leave-confirm-btn" class="gm-btn gm-btn--stone" style="min-width:110px;">Leave</button>
        </div>
      </div>
    `;

    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.closeConfirm();
    });
    modal.querySelector('#leave-resume-btn')?.addEventListener('click', () => this.closeConfirm());
    modal.querySelector('#leave-confirm-btn')?.addEventListener('click', () => this.leaveMatch());

    document.body.appendChild(modal);
    this.confirmEl = modal;
    return modal;
  }

  openConfirm() {
    const modal = this._ensureConfirmModal();
    this.input?.releaseMouse?.();
    if (this.matchManager) this.matchManager.isPaused = true;
    modal.style.display = 'flex';
    this.ui?.sound?.playUiOpen?.();
  }

  closeConfirm() {
    if (!this.confirmEl) return;
    this.confirmEl.style.display = 'none';
    if (this.matchManager) this.matchManager.isPaused = false;
    this.ui?.sound?.playUiBack?.();
    this.onLockMouse?.();
  }

  leaveMatch() {
    if (this.confirmEl) this.confirmEl.style.display = 'none';
    if (this.matchManager) this.matchManager.isPaused = false;
    this.ui?.sound?.playUiBack?.();
    this.ui?.returnToLobby?.();
  }

  _closeOpenLobbyOverlay() {
    const { lobbyShell, levelSelectView, endModal, sound } = this.ui || {};

    if (isVisible(lobbyShell?.settingsPopover)) {
      lobbyShell.settingsPopover.style.display = 'none';
      sound?.playUiBack?.();
      return true;
    }
    if (isVisible(lobbyShell?.sheetOverlay)) {
      lobbyShell.closePanel();
      return true;
    }
    if (isVisible(levelSelectView?.overlay)) {
      levelSelectView.hide();
      sound?.playUiBack?.();
      return true;
    }
    if (isVisible(endModal)) {
      sound?.playUiBack?.();
      this.ui.returnToLobby?.();
      return true;
    }
    return false;
  }

  handleBack() {
    if (this._closeOpenLobbyOverlay()) {
      this.lastBackAt = 0;
      return;
    }

    if (this.matchManager?.isStarting) return;

    const inMatch = Boolean(
      this.matchManager?.matchActive || document.body.classList.contains('in-match')
    );
    if (inMatch) {
      this.lastBackAt = 0;
      if (isVisible(this.confirmEl)) this.closeConfirm();
      else this.openConfirm();
      return;
    }

    if (isDesktopPlatform()) return;

    const now = Date.now();
    if (now - this.lastBackAt <= EXIT_WINDOW_MS) {
      this.lastBackAt = 0;
      window.close();
    } else {
      this.lastBackAt = now;
      this.ui?.lobbyShell?.showToast?.('Press back again to exit');
    }
  }
}
