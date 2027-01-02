/* PlayLearn V7.1–V7.9 · 全站共享交互反馈、转场加载、奖励动效、减弱动画与最近游玩记录（零背景音乐） */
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
      const ico = typeof window !== 'undefined' && window.PlayLearnIcons
        ? window.PlayLearnIcons.icon('motion', { size: 15 })
        : '';
      if (ico) {
        button.innerHTML = `${ico}<span>${reduced ? '减弱动效' : '动效开'}</span>`;
      } else {
        button.textContent = reduced ? '减弱动效' : '动效开';
      }
      button.setAttribute('aria-pressed', String(reduced));
      button.title = reduced ? '已开启减弱动画，点击恢复' : '点击开启减弱动画';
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

  function renderToastIcon(opts) {
    const Icons = typeof window !== 'undefined' ? window.PlayLearnIcons : null;
    if (opts.iconName && Icons) return Icons.icon(opts.iconName, { size: 18 });
    if (opts.icon) return String(opts.icon);
    if (Icons) {
      if (opts.type === 'reward') return Icons.icon('trophy', { size: 18 });
      if (opts.type === 'error') return Icons.icon('shield', { size: 18 });
      return Icons.icon('spark', { size: 18 });
    }
    return opts.type === 'reward' ? '★' : opts.type === 'error' ? '!' : '✦';
  }

  function showToast(message, options) {
    if (typeof document === 'undefined' || !message) return;
    const opts = options || {};
    const host = ensureToastHost();
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'pl-toast' + (opts.type === 'reward' ? ' is-reward' : opts.type === 'error' ? ' is-error' : '');
    const iconSpan = document.createElement('span');
    iconSpan.className = 'pl-toast-icon';
    iconSpan.innerHTML = renderToastIcon(opts);
    const textSpan = document.createElement('span');
    textSpan.textContent = String(message);
    el.appendChild(iconSpan);
    el.appendChild(textSpan);
    host.appendChild(el);
    const dur = opts.duration || 2600;
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 220);
    }, dur);
  }

  function burstConfetti(count) {
    if (typeof document === 'undefined' || isReducedMotion()) return;
    const layer = document.createElement('div');
    layer.className = 'pl-confetti-layer';
    const colors = ['#ffbe2e', '#5b50e6', '#1fc79a', '#ff6b4a', '#3ca7ff', '#f472b6'];
    const total = Math.min(28, Math.max(8, Number(count) || 18));
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('span');
      dot.className = 'pl-confetti-dot';
      dot.style.left = (18 + Math.random() * 64) + 'vw';
      dot.style.top = (12 + Math.random() * 22) + 'vh';
      dot.style.background = colors[i % colors.length];
      dot.style.borderRadius = i % 3 === 0 ? '999px' : '3px';
      dot.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 240) + 'px');
      dot.style.setProperty('--dy', Math.round(130 + Math.random() * 190) + 'px');
      layer.appendChild(dot);
    }
    document.body.appendChild(layer);
    setTimeout(() => {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1250);
  }

  function celebrateReward(title, detail) {
    const text = detail ? `${title} · ${detail}` : title;
    showToast(text, { type: 'reward', iconName: 'trophy', duration: 3000 });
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

  // V7.9 轻盈导航加载条与页面入场动效（自动尊重减弱动画）
  function ensureNavLoader() {
    if (typeof document === 'undefined' || !document.body) return null;
    let bar = document.getElementById('pl-nav-loader');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'pl-nav-loader';
      bar.className = 'pl-nav-loader';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    return bar;
  }

  function showNavLoading() {
    const bar = ensureNavLoader();
    if (!bar) return;
    bar.classList.add('is-active');
    setTimeout(() => bar.classList.remove('is-active'), 1600);
  }

  function initPageTransitions() {
    if (typeof document === 'undefined') return;
    const start = () => {
      if (!isReducedMotion() && document.body) {
        document.body.classList.add('pl-entering');
        setTimeout(() => document.body && document.body.classList.remove('pl-entering'), 360);
      }
      document.addEventListener('click', e => {
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        const href = a.getAttribute('href') || '';
        if (!href || href.startsWith('#') || href.startsWith('javascript:') || a.target === '_blank' || a.hasAttribute('download')) return;
        showNavLoading();
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }

  if (typeof document !== 'undefined') {
    applyReducedMotionAttr(isReducedMotion());
    initPageTransitions();
  }

  function shakeElement(el, intensity) {
    if (typeof document === 'undefined' || !el || isReducedMotion()) return;
    const amp = Math.max(2, Math.min(10, Number(intensity) || 5));
    try {
      el.animate(
        [
          { transform: 'translate3d(0,0,0)' },
          { transform: `translate3d(-${amp}px, ${Math.round(amp * 0.5)}px, 0)` },
          { transform: `translate3d(${amp}px, -${Math.round(amp * 0.5)}px, 0)` },
          { transform: `translate3d(-${Math.round(amp * 0.5)}px, 0, 0)` },
          { transform: 'translate3d(0,0,0)' }
        ],
        { duration: 220, easing: 'ease-out' }
      );
    } catch (_) {}
  }

  function spawnFloatingText(anchorEl, text, options) {
    if (typeof document === 'undefined' || !anchorEl || !text || isReducedMotion()) return;
    const opts = options || {};
    const rect = anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    if (!rect || rect.width === 0) return;
    const node = document.createElement('span');
    node.textContent = String(text);
    node.setAttribute('aria-hidden', 'true');
    node.style.cssText =
      'position:fixed;z-index:9999;pointer-events:none;font-weight:900;font-size:15px;' +
      `color:${opts.color || '#ffbe2e'};text-shadow:0 2px 6px rgba(15,23,42,.55);` +
      `left:${Math.round(rect.left + rect.width * (opts.rx ?? 0.5))}px;` +
      `top:${Math.round(rect.top + rect.height * (opts.ry ?? 0.35))}px;` +
      'transform:translate(-50%,-50%);transition:transform .55s ease-out,opacity .55s ease-out;opacity:1;';
    document.body.appendChild(node);
    requestAnimationFrame(() => {
      node.style.transform = 'translate(-50%,-150%) scale(1.08)';
      node.style.opacity = '0';
    });
    setTimeout(() => { if (node.parentNode) node.parentNode.removeChild(node); }, 600);
  }

  function triggerHitFeedback(opts) {
    const o = opts || {};
    if (o.target && o.shake !== false) shakeElement(o.target, o.intensity || 4);
    if (o.target && o.text) spawnFloatingText(o.target, o.text, { color: o.color, rx: o.rx, ry: o.ry });
    if (typeof window !== 'undefined' && window.PlayLearnAudio && o.sound) {
      window.PlayLearnAudio.play(o.sound);
    }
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
    trackCurrentGame,
    showNavLoading,
    shakeElement,
    spawnFloatingText,
    triggerHitFeedback
  };
});
