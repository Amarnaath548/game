export function bindTouchControls(input) {
  const leftZone = document.getElementById('left-zone');
  const rightZone = document.getElementById('right-zone');
  const leftBase = document.getElementById('left-base');
  const leftKnob = document.getElementById('left-knob');
  const rightBase = document.getElementById('right-base');
  const rightKnob = document.getElementById('right-knob');
  const dashBtn = document.getElementById('dash-btn');
  const maxRadius = 45;
  if (window.matchMedia?.('(pointer: coarse)')?.matches) {
    document.body.classList.add('using-touch');
  }

  let leftId = null;
  let leftOrigin = { x: 0, y: 0 };

  leftZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    input.usingTouch = true;
    document.body.classList.add('using-touch');
    const touch = e.changedTouches[0];
    leftId = touch.identifier;
    leftOrigin = { x: touch.clientX, y: touch.clientY };
    leftBase.style.display = 'block';
    leftBase.style.left = `${leftOrigin.x}px`;
    leftBase.style.top = `${leftOrigin.y}px`;
    leftKnob.style.transform = 'translate(0px, 0px)';
  }, { passive: false });

  leftZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      if (touch.identifier === leftId) {
        const dx = touch.clientX - leftOrigin.x;
        const dy = touch.clientY - leftOrigin.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const clamped = Math.min(dist, maxRadius);
        leftKnob.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;
        if (dist > 6) {
          input.rawMove.x = (dx / dist) * (clamped / maxRadius);
          input.rawMove.z = (dy / dist) * (clamped / maxRadius);
        } else {
          input.rawMove.x = 0;
          input.rawMove.z = 0;
        }
      }
    }
  }, { passive: false });

  const endLeft = (e) => {
    for (const touch of e.changedTouches) {
      if (touch.identifier === leftId) {
        leftId = null;
        input.rawMove.x = 0;
        input.rawMove.z = 0;
        leftBase.style.display = 'none';
      }
    }
  };
  leftZone.addEventListener('touchend', endLeft);
  leftZone.addEventListener('touchcancel', endLeft);

  let rightId = null;
  let rightOrigin = { x: 0, y: 0 };
  let rightLast = { x: 0, y: 0 };
  let rightLastTime = 0;
  let castStartTime = 0;
  let castMaxMove = 0;

  rightZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    input.usingTouch = true;
    document.body.classList.add('using-touch');
    const h = window.innerHeight || 1;
    for (const touch of e.changedTouches) {
      if (input.chase && touch.clientY < h * 0.5) {
        if (touch.clientY > h * 0.18) input.look.startTouch(touch);
        continue;
      }
      if (rightId === null) {
        rightId = touch.identifier;
        rightOrigin = { x: touch.clientX, y: touch.clientY };
        rightLast = { x: touch.clientX, y: touch.clientY };
        rightLastTime = performance.now();
        castStartTime = rightLastTime;
        castMaxMove = 0;
        rightBase.style.display = 'block';
        rightBase.style.left = `${rightOrigin.x}px`;
        rightBase.style.top = `${rightOrigin.y}px`;
        rightKnob.style.transform = 'translate(0px, 0px)';
        input.isAiming = true;
      }
    }
  }, { passive: false });

  rightZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      if (touch.identifier === rightId) {
        const dx = touch.clientX - rightOrigin.x;
        const dy = touch.clientY - rightOrigin.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const clamped = Math.min(dist, maxRadius);
        if (dist > castMaxMove) castMaxMove = dist;
        if (input.chase) {
          // Third person: dragging while firing also turns the camera
          const now = performance.now();
          const dtMs = Math.max(now - rightLastTime, 1);
          rightLastTime = now;
          input.look.addDelta(touch.clientX - rightLast.x, touch.clientY - rightLast.y, true, dtMs);
          rightLast = { x: touch.clientX, y: touch.clientY };
        }
        rightKnob.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;
        if (dist > 10 && !input.chase) {
          input.rawAim.x = dx / dist;
          input.rawAim.z = dy / dist;
          input.rawAimActive = true;
          input.dragRatio = clamped / maxRadius;
        }
      } else if (input.chase) {
        input.look.moveTouch(touch);
      }
    }
  }, { passive: false });

  const endRight = (e) => {
    for (const touch of e.changedTouches) {
      if (touch.identifier === rightId) {
        const quickTap = input.chase && (performance.now() - castStartTime < 200) && (castMaxMove < 12);
        rightId = null;
        input.isAiming = false;
        input.rawAimActive = false;
        if (quickTap) {
          input.aimDir.x = Math.sin(input.camYaw);
          input.aimDir.z = -Math.cos(input.camYaw);
        }
        input.fireReleased = true;
        rightBase.style.display = 'none';
      } else {
        input.look.endTouch(touch);
      }
    }
  };
  rightZone.addEventListener('touchend', endRight);
  rightZone.addEventListener('touchcancel', endRight);

  window.addEventListener('contextmenu', (e) => e.preventDefault());

  let lastTap = 0;
  window.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTap < 300) e.preventDefault();
    lastTap = now;
  }, { passive: false });

  dashBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    input.dashRequested = true;
  });
  dashBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    input.dashRequested = true;
  }, { passive: false });
}
