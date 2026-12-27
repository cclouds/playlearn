/* PlayLearn V5.9 · 全站共享交互反馈、奖励动效、减弱动画与最近游玩记录 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnUI = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const REDUCED_MOTION_KEY = 'playlearn-reduced-motion-v1';

  function getStorage(customStorage) {
    if (customStorage !== undefined) return customStorage;
    return typeof localStorage !== 'undefined' ? localStorage : null;
  }

  function prefersSystemReducedMotion() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_) {
      return false;
    }
  }

  function isReducedMotion(customStorage) {
    const storage = getStorage(customStorage);
    if (storage && typeof storage.getItem === 'function') {
      try {
        const raw = storage.getItem(REDUCED_MOTION_KEY);
        if (raw === '1') return true;
        if (raw === '0') return false;
      } catch (_) {}
    }
    return prefersSystemReducedMotion();
  }

  function applyReducedMotionAttr(enabled) {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-reduced-motion', enabled ? '1' : '0');
    }
  }

  function setReducedMotion(enabled, customStorage) {
    const flag = Boolean(enabled);
    const storage = getStorage(customStorage);
    if (storage && typeof storage.setItem === 'function') {
      try {
        storage.setItem(REDUCED_MOTION_KEY, flag ? '1' : '0');
      } catch (_) {}
    }
    applyReducedMotionAttr(flag);
    return flag;
  }

  function toggleReducedMotion(customStorage) {
    return setReducedMotion(!isReducedMotion(customStorage), customStorage);
  }

  function bindMotionButton(button, customStorage) {
    applyReducedMotionAttr(isReducedMotion(customStorage));
    if (!button) return null;
    function sync() {
      const reduced = isReducedMotion(customStorage);
      button.textContent = reduced ? '✨ 减弱动画:开' : '✨ 动效:开';
      button.setAttribute('aria-pressed', String(reduced));
      button.title = reduced ? '当前已开启减弱动画，点击恢复完整动效' : '点击开启减弱动画，减少闪烁与飘动';
    }
    sync();
    button.addEventListener('click', function () {
      toggleReducedMotion(customStorage);
      if (typeof window !== 'undefined' && window.PlayLearnAudio) {
        window.PlayLearnAudio.play('click');
      }
      sync();
    });
    return sync;
  }

  function ensureToastHost() {
    if (typeof document === 'undefined') return null;
    let host = document.getElementById('pl-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'pl-toast-host';
      host.className = 'pl-toast-host';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    return host;
  }

  function showToast(message, options) {
    if (typeof document === 'undefined' || !message) return;
    const opts = options || {};
    const host = ensureToastHost();
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'pl-toast' + (opts.type === 'reward' ? ' is-reward' : opts.type === 'error' ? ' is-error' : '');
    el.innerHTML = `<span class="pl-toast-icon">${opts.icon || (opts.type === 'reward' ? '🎉' : opts.type === 'error' ? '⚠️' : '✨')}</span><span></span>`;
    el.querySelector('span:last-child').textContent = String(message);
    host.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, opts.duration || 2800);
  }

  function burstConfetti(count) {
    if (typeof document === 'undefined' || isReducedMotion()) return;
    const layer = document.createElement('div');
    layer.className = 'pl-confetti-layer';
    const colors = ['#ffce53', '#6651ce', '#7fe4cd', '#e85d3f', '#a5d8ff'];
    const total = Math.min(28, Math.max(8, Number(count) || 18));
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('span');
      dot.className = 'pl-confetti-dot';
      dot.style.left = (20 + Math.random() * 60) + 'vw';
      dot.style.top = (14 + Math.random() * 20) + 'vh';
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 220) + 'px');
      dot.style.setProperty('--dy', Math.round(120 + Math.random() * 180) + 'px');
      layer.appendChild(dot);
    }
    document.body.appendChild(layer);
    setTimeout(() => {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1250);
  }

  function celebrateReward(title, detail) {
    const text = detail ? `${title} · ${detail}` : title;
    showToast(text, { type: 'reward', icon: '🏆', duration: 3200 });
    burstConfetti(20);
    if (typeof window !== 'undefined' && window.PlayLearnAudio) {
      window.PlayLearnAudio.play('reward');
    }
  }

  function trackCurrentGame(gameId, name, href) {
    if (typeof window === 'undefined' || !window.PlayLearnProfile || !window.localStorage) return;
    if (typeof window.PlayLearnProfile.recordLastPlayed === 'function') {
      window.PlayLearnProfile.recordLastPlayed(window.localStorage, {
        id: gameId,
        name,
        href: href || `games/${gameId}/`
      });
    }
  }

  // 页面加载时自动应用减弱动画状态
  if (typeof document !== 'undefined') {
    applyReducedMotionAttr(isReducedMotion());
  }

  return {
    REDUCED_MOTION_KEY,
    isReducedMotion,
    setReducedMotion,
    toggleReducedMotion,
    bindMotionButton,
    showToast,
    burstConfetti,
    celebrateReward,
    trackCurrentGame
  };
});
