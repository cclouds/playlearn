/* PlayLearn V10.3 & V10.5 · 全站统一游戏操控层（触控/键鼠/虚拟摇杆/单手模式/横竖屏旋转适配） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./device-mode.js'));
  } else {
    root.PlayLearnControls = factory(root.PlayLearnDevice);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Device) {
  const ONEHAND_KEY = 'playlearn-onehand-v1';
  const PAD_PREF_KEY = 'playlearn-vpad-v1';
  const JOYSTICK_GAMES = new Set([
    'open-world-3d', 'dungeon-3d', 'open-world', 'knowledge-racing',
    'block-academy', 'ocean-world', 'space-explorer', 'sports-meet',
    'voxel-sandbox'
  ]);

  let padMounted = false;
  let padVisible = false;
  let activeDirections = new Set();
  let currentVector = { dx: 0, dy: 0, mag: 0, active: false };
  let rotationDismissed = false;

  function detectGameId() {
    if (typeof window === 'undefined' || !window.location) return null;
    const m = window.location.pathname.match(/\/games\/([^/]+)\//);
    return m ? m[1] : null;
  }

  function getOneHandMode(storage) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st || typeof st.getItem !== 'function') return 'off';
    const v = st.getItem(ONEHAND_KEY);
    return ['off', 'left', 'right'].includes(v) ? v : 'off';
  }

  function setOneHandMode(storage, mode) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const next = ['off', 'left', 'right'].includes(mode) ? mode : 'off';
    if (st && typeof st.setItem === 'function') {
      try { st.setItem(ONEHAND_KEY, next); } catch (_) {}
    }
    applyOneHandAttributes(next);
    return next;
  }

  function applyOneHandAttributes(mode) {
    if (typeof document === 'undefined') return;
    const m = ['off', 'left', 'right'].includes(mode) ? mode : getOneHandMode();
    if (document.documentElement) document.documentElement.setAttribute('data-pl-onehand', m);
    if (document.body) document.body.setAttribute('data-pl-onehand', m);
  }

  function isJoystickApplicable(gameId) {
    if (!gameId) return false;
    if (JOYSTICK_GAMES.has(gameId)) return true;
    const meta = Device && Device.getGameMeta ? Device.getGameMeta(gameId) : null;
    return Boolean(meta && Array.isArray(meta.controls) && meta.controls.includes('joystick'));
  }

  function dispatchKey(type, key, code) {
    if (typeof window === 'undefined' || typeof KeyboardEvent !== 'function') return;
    try {
      const ev = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
      window.dispatchEvent(ev);
      if (document.activeElement) document.activeElement.dispatchEvent(ev);
    } catch (_) {}
  }

  function syncDirectionKeys(dx, dy) {
    const wanted = new Set();
    if (dy < -0.35) wanted.add('up');
    if (dy > 0.35) wanted.add('down');
    if (dx < -0.35) wanted.add('left');
    if (dx > 0.35) wanted.add('right');

    const keyMap = {
      up: [['ArrowUp', 'ArrowUp'], ['w', 'KeyW']],
      down: [['ArrowDown', 'ArrowDown'], ['s', 'KeyS']],
      left: [['ArrowLeft', 'ArrowLeft'], ['a', 'KeyA']],
      right: [['ArrowRight', 'ArrowRight'], ['d', 'KeyD']]
    };

    for (const dir of activeDirections) {
      if (!wanted.has(dir)) {
        keyMap[dir].forEach(([k, c]) => dispatchKey('keyup', k, c));
      }
    }
    for (const dir of wanted) {
      if (!activeDirections.has(dir)) {
        keyMap[dir].forEach(([k, c]) => dispatchKey('keydown', k, c));
      }
    }
    activeDirections = wanted;
  }

  function emitControlInput(detail) {
    if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
    try {
      window.dispatchEvent(new CustomEvent('playlearn:control-input', { detail }));
    } catch (_) {}
  }

  function triggerAction(action, pressed) {
    const map = {
      primary: [' ', 'Space'],
      secondary: ['Enter', 'Enter']
    };
    const pair = map[action] || map.primary;
    dispatchKey(pressed ? 'keydown' : 'keyup', pair[0], pair[1]);
    emitControlInput({ action, pressed, vector: currentVector });
  }

  function setVirtualPadVisible(visible, persist) {
    padVisible = Boolean(visible);
    if (persist && typeof localStorage !== 'undefined') {
      try { localStorage.setItem(PAD_PREF_KEY, padVisible ? '1' : '0'); } catch (_) {}
    }
    const overlay = document.getElementById('pl-unified-pad');
    if (overlay) {
      overlay.hidden = !padVisible;
      overlay.setAttribute('aria-hidden', String(!padVisible));
    }
    const btn = document.getElementById('pl-shell-pad-btn');
    if (btn) btn.setAttribute('aria-pressed', String(padVisible));
    return padVisible;
  }

  function mountVirtualPad(gameId) {
    if (padMounted || typeof document === 'undefined') return null;
    padMounted = true;

    const overlay = document.createElement('div');
    overlay.id = 'pl-unified-pad';
    overlay.className = 'pl-unified-pad';
    overlay.hidden = true;
    overlay.setAttribute('aria-label', '统一虚拟摇杆与动作键');
    overlay.innerHTML = `
      <div class="pl-vpad-stick" id="pl-vpad-stick" role="application" aria-label="虚拟方向摇杆">
        <div class="pl-vpad-ring"></div>
        <div class="pl-vpad-knob" id="pl-vpad-knob"></div>
      </div>
      <div class="pl-vpad-actions">
        <button type="button" class="pl-vpad-btn is-primary" data-vpad-action="primary" aria-label="主动作（跳跃/冲刺/确认）">⚡</button>
        <button type="button" class="pl-vpad-btn" data-vpad-action="secondary" aria-label="互动键（回车）">✓</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const stick = overlay.querySelector('#pl-vpad-stick');
    const knob = overlay.querySelector('#pl-vpad-knob');
    let stickPointerId = null;
    const maxR = 36;

    function updateStick(clientX, clientY) {
      const rect = stick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const rawX = clientX - cx;
      const rawY = clientY - cy;
      const dist = Math.hypot(rawX, rawY);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(rawY, rawX);
      const px = Math.cos(ang) * clamped;
      const py = Math.sin(ang) * clamped;
      const mag = maxR > 0 ? clamped / maxR : 0;
      const dx = mag < 0.15 ? 0 : px / maxR;
      const dy = mag < 0.15 ? 0 : py / maxR;
      knob.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      currentVector = { dx, dy, mag: mag < 0.15 ? 0 : mag, active: mag >= 0.15 };
      syncDirectionKeys(dx, dy);
      emitControlInput({ type: 'stick', dx, dy, mag: currentVector.mag, active: currentVector.active });
    }

    function resetStick() {
      stickPointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      currentVector = { dx: 0, dy: 0, mag: 0, active: false };
      syncDirectionKeys(0, 0);
      emitControlInput({ type: 'stick', dx: 0, dy: 0, mag: 0, active: false });
    }

    stick.addEventListener('pointerdown', e => {
      if (stickPointerId !== null) return;
      stickPointerId = e.pointerId;
      try { stick.setPointerCapture(e.pointerId); } catch (_) {}
      updateStick(e.clientX, e.clientY);
    });
    stick.addEventListener('pointermove', e => {
      if (e.pointerId !== stickPointerId) return;
      updateStick(e.clientX, e.clientY);
    });
    stick.addEventListener('pointerup', e => {
      if (e.pointerId !== stickPointerId) return;
      resetStick();
    });
    stick.addEventListener('pointercancel', e => {
      if (e.pointerId !== stickPointerId) return;
      resetStick();
    });

    overlay.querySelectorAll('[data-vpad-action]').forEach(btn => {
      const act = btn.dataset.vpadAction;
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        btn.classList.add('is-pressed');
        triggerAction(act, true);
      });
      const up = () => {
        btn.classList.remove('is-pressed');
        triggerAction(act, false);
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('click', e => {
        // 支持键盘/自动化直接 click 触发一次动作
        if (e.detail === 0) {
          triggerAction(act, true);
          setTimeout(() => triggerAction(act, false), 60);
        }
      });
    });

    // 判断是否默认显示虚拟摇杆（触控/手机/iPad 且游戏未自带原生可见摇杆）
    const devState = Device ? Device.getDeviceState() : { mode: 'desktop', capabilities: { hasTouch: false } };
    const savedPref = typeof localStorage !== 'undefined' ? localStorage.getItem(PAD_PREF_KEY) : null;
    const hasNativeStick = Boolean(document.querySelector('.pl-joystick, #joystick, #move-joystick, .joystick-zone'));
    const shouldAutoShow = isJoystickApplicable(gameId) && !hasNativeStick && (devState.mode !== 'desktop' || devState.capabilities?.hasTouch);

    if (savedPref === '1' && isJoystickApplicable(gameId)) {
      setVirtualPadVisible(true, false);
    } else if (savedPref === '0') {
      setVirtualPadVisible(false, false);
    } else if (shouldAutoShow) {
      setVirtualPadVisible(true, false);
    }
    return overlay;
  }

  function syncOrientationAdaptation(gameId) {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const meta = Device && Device.getGameMeta ? Device.getGameMeta(gameId) : null;
    const landscapePreferred = Boolean(meta && meta.landscapePreferred);
    const w = window.innerWidth || 1024;
    const h = window.innerHeight || 768;
    const isPortrait = h > w;

    document.body.setAttribute('data-pl-landscape-preferred', landscapePreferred ? '1' : '0');
    document.body.setAttribute('data-pl-orientation', isPortrait ? 'portrait' : 'landscape');

    let banner = document.getElementById('pl-rotate-banner');
    const needHint = landscapePreferred && isPortrait && w < 640 && !rotationDismissed;
    if (needHint) {
      if (!banner) {
        banner = document.createElement('div');
        banner.id = 'pl-rotate-banner';
        banner.className = 'pl-rotate-banner';
        banner.setAttribute('role', 'status');
        banner.innerHTML = `
          <span>📱 横屏游玩视野更大，可旋转设备或继续竖屏玩</span>
          <button type="button" class="pl-shell-btn" id="pl-rotate-dismiss">继续竖屏</button>
        `;
        document.body.appendChild(banner);
        banner.querySelector('#pl-rotate-dismiss').addEventListener('click', () => {
          rotationDismissed = true;
          banner.remove();
        });
      }
    } else if (banner) {
      banner.remove();
    }
  }

  function bindNumberShortcuts() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (!/^[1-4]$/.test(e.key)) return;
      const idx = Number(e.key) - 1;
      const containers = [
        '.choices', '#quiz-options', '#q-options', '.quiz-options', '.options-grid'
      ];
      for (const sel of containers) {
        const box = document.querySelector(sel);
        if (!box || box.hidden || box.offsetParent === null) continue;
        const btns = Array.from(box.querySelectorAll('button:not([disabled])'));
        if (btns[idx]) {
          btns[idx].click();
          e.preventDefault();
          return;
        }
      }
    });
  }

  function initForGame(gameId) {
    const gid = gameId || detectGameId();
    applyOneHandAttributes(getOneHandMode());
    if (!gid) return;
    mountVirtualPad(gid);
    syncOrientationAdaptation(gid);
    bindNumberShortcuts();
    window.addEventListener('resize', () => syncOrientationAdaptation(gid));
    window.addEventListener('orientationchange', () => setTimeout(() => syncOrientationAdaptation(gid), 80));
    window.addEventListener('playlearn:device-change', () => syncOrientationAdaptation(gid));
  }

  if (typeof document !== 'undefined') {
    applyOneHandAttributes(getOneHandMode());
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => applyOneHandAttributes(getOneHandMode()));
    }
  }

  return {
    ONEHAND_KEY,
    JOYSTICK_GAMES,
    isJoystickApplicable,
    getOneHandMode,
    setOneHandMode,
    applyOneHandAttributes,
    setVirtualPadVisible,
    isVirtualPadVisible: () => padVisible,
    getVector: () => Object.assign({}, currentVector),
    triggerAction,
    syncOrientationAdaptation,
    initForGame
  };
});
