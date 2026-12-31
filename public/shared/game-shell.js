/* PlayLearn V7.4 & V7.7 · 全站 37 款玩法统一沉浸式全屏、按需抽屉、统一暂停菜单与结算界面 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnShell = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  let shellMounted = false;
  let immersiveFallback = false;
  let pauseOpen = false;
  let customRestartFn = null;
  let customPauseCb = null;

  function ico(name, size) {
    if (typeof window !== 'undefined' && window.PlayLearnIcons && typeof window.PlayLearnIcons.icon === 'function') {
      return window.PlayLearnIcons.icon(name, { size: size || 15 });
    }
    return '';
  }

  function detectGameId() {
    if (typeof window === 'undefined' || !window.location) return null;
    const m = window.location.pathname.match(/\/games\/([^/]+)\//);
    return m ? m[1] : null;
  }

  function getGameTitle(gameId) {
    const guides = typeof window !== 'undefined' && window.PlayLearnPolish && window.PlayLearnPolish.GAME_GUIDES;
    if (guides && gameId && guides[gameId]) return guides[gameId].title;
    if (typeof document !== 'undefined' && document.title) {
      return document.title.split('·')[0].trim();
    }
    return '学习玩法';
  }

  function getReturnTarget() {
    if (typeof window === 'undefined') return { href: '../../', label: '返回大厅' };
    try {
      const sp = new URLSearchParams(window.location.search);
      const from = sp.get('from');
      if (from === 'world3d') return { href: '../open-world-3d/?returned=1', label: '返回 3D 世界' };
      if (from === 'city') return { href: '../dream-city/?returned=1', label: '返回梦想城市' };
      if (from === 'world' || from === 'adventure') return { href: '../adventure-world/', label: '返回大世界' };
    } catch (_) {}
    return { href: '../../', label: '返回大厅' };
  }

  function isFullscreenActive() {
    if (typeof document === 'undefined') return false;
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement || immersiveFallback);
  }

  function syncFullscreenUI() {
    if (typeof document === 'undefined') return;
    const active = isFullscreenActive();
    document.body.setAttribute('data-pl-immersive', active ? '1' : '0');
    const bar = document.getElementById('pl-shell-bar');
    if (bar) {
      if (active) {
        bar.classList.add('is-floating');
        if (bar.parentElement !== document.body) document.body.appendChild(bar);
      } else {
        const anchor = document.querySelector('header .pl-topbar-right, header .nav-links, header nav, header');
        if (anchor && bar.parentElement !== anchor) {
          bar.classList.remove('is-floating');
          anchor.appendChild(bar);
        }
      }
    }
    const fsBtn = document.getElementById('pl-shell-fs-btn');
    if (fsBtn) {
      fsBtn.innerHTML = `${ico(active ? 'exitFullscreen' : 'fullscreen', 15)}<span class="pl-shell-lbl">${active ? '退出全屏' : '全屏'}</span>`;
      fsBtn.setAttribute('aria-pressed', String(active));
      fsBtn.title = active ? '退出沉浸全屏 (Esc)' : '进入沉浸全屏 (F)';
    }
    window.dispatchEvent(new CustomEvent('playlearn:immersive-change', { detail: { active } }));
  }

  async function toggleFullscreen(forceState) {
    if (typeof document === 'undefined') return false;
    const want = typeof forceState === 'boolean' ? forceState : !isFullscreenActive();
    if (want) {
      const rootEl = document.documentElement;
      const req = rootEl && (rootEl.requestFullscreen || rootEl.webkitRequestFullscreen);
      if (typeof req === 'function') {
        try {
          await req.call(rootEl);
          immersiveFallback = true;
          syncFullscreenUI();
          return true;
        } catch (_) {
          // 浏览器拒绝或不支持 Fullscreen API，平滑降级到沉浸视口全屏
        }
      }
      immersiveFallback = true;
      syncFullscreenUI();
      if (window.PlayLearnUI) {
        window.PlayLearnUI.showToast('已进入沉浸全屏模式，可随时点击右上角退出', { iconName: 'fullscreen', duration: 2000 });
      }
      return true;
    } else {
      immersiveFallback = false;
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if ((document.fullscreenElement || document.webkitFullscreenElement) && typeof exitFn === 'function') {
        try { await exitFn.call(document); } catch (_) {}
      }
      syncFullscreenUI();
      return false;
    }
  }

  function setupCollapsibleDrawer() {
    if (typeof document === 'undefined') return false;
    const aside = document.querySelector('main aside');
    if (!aside) return false;
    aside.classList.add('pl-collapsible-side');
    document.body.setAttribute('data-pl-has-drawer', '1');

    if (!aside.querySelector('.pl-drawer-close-row')) {
      const row = document.createElement('div');
      row.className = 'pl-drawer-close-row';
      row.innerHTML = `<strong>地图 / 任务 / 装备面板</strong><button type="button" class="pl-shell-btn" id="pl-drawer-close-btn">${ico('close', 14)}<span>收起</span></button>`;
      aside.insertBefore(row, aside.firstChild);
      row.querySelector('#pl-drawer-close-btn').addEventListener('click', () => setDrawerOpen(false));
    }

    if (!document.getElementById('pl-drawer-backdrop')) {
      const bd = document.createElement('div');
      bd.id = 'pl-drawer-backdrop';
      bd.className = 'pl-drawer-backdrop';
      bd.addEventListener('click', () => setDrawerOpen(false));
      document.body.appendChild(bd);
    }
    return true;
  }

  function setDrawerOpen(open) {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('pl-drawer-open', Boolean(open));
    const btn = document.getElementById('pl-shell-drawer-btn');
    if (btn) btn.setAttribute('aria-expanded', String(Boolean(open)));
  }

  function triggerGameRestart() {
    closePauseMenu();
    if (typeof customRestartFn === 'function') {
      customRestartFn();
      return;
    }
    const candidates = [
      '#btn-new-run', '#btn-restart', '#restart-btn', '#new-game-btn', '#reset-btn',
      '[data-action="restart"]', '[data-restart]'
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el && !el.disabled) {
        el.click();
        return;
      }
    }
    window.location.reload();
  }

  function closePauseMenu() {
    pauseOpen = false;
    const el = document.getElementById('pl-pause-overlay');
    if (el) el.remove();
    if (typeof customPauseCb === 'function') customPauseCb(false);
    window.dispatchEvent(new CustomEvent('playlearn:pause-change', { detail: { paused: false } }));
  }

  function openPauseMenu() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('pl-pause-overlay')) {
      closePauseMenu();
      return;
    }
    pauseOpen = true;
    if (typeof customPauseCb === 'function') customPauseCb(true);
    window.dispatchEvent(new CustomEvent('playlearn:pause-change', { detail: { paused: true } }));

    const gameId = detectGameId();
    const title = getGameTitle(gameId);
    const ret = getReturnTarget();
    const st = typeof localStorage !== 'undefined' ? localStorage : null;
    const diff = window.PlayLearnProfile && typeof window.PlayLearnProfile.getAdaptiveDifficulty === 'function'
      ? window.PlayLearnProfile.getAdaptiveDifficulty(st, 'math')
      : null;
    const audioMuted = window.PlayLearnAudio && typeof window.PlayLearnAudio.isMuted === 'function'
      ? window.PlayLearnAudio.isMuted() : false;
    const reduced = window.PlayLearnUI && typeof window.PlayLearnUI.isReducedMotion === 'function'
      ? window.PlayLearnUI.isReducedMotion() : false;

    const overlay = document.createElement('div');
    overlay.id = 'pl-pause-overlay';
    overlay.className = 'pl-modal-backdrop';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `${title} 暂停菜单`);

    overlay.innerHTML = `
      <div class="pl-modal-card">
        <div class="pl-modal-head">
          <h2 class="pl-modal-title">${title} · 菜单</h2>
          <button type="button" class="pl-shell-btn" id="pl-pause-close-x" aria-label="关闭菜单">${ico('close', 15)}</button>
        </div>
        <div class="pl-modal-meta">
          <span class="pl-pill pl-pill-purple">难度：${diff ? diff.label : '常规'}</span>
          <span class="pl-pill pl-pill-mint">存档保护已开启</span>
        </div>
        <div class="pl-menu-actions">
          <button type="button" class="pl-btn pl-btn-primary" id="pl-pause-resume">${ico('play', 16)}<span>继续游玩</span></button>
          <div class="pl-menu-row">
            <button type="button" class="pl-btn" id="pl-pause-restart">${ico('restart', 15)}<span>重新开始</span></button>
            <button type="button" class="pl-btn" id="pl-pause-guide">${ico('help', 15)}<span>玩法引导</span></button>
          </div>
          <div class="pl-menu-row">
            <button type="button" class="pl-btn" id="pl-pause-audio">${ico(audioMuted ? 'audioOff' : 'audioOn', 15)}<span>${audioMuted ? '音效关' : '音效开'}</span></button>
            <button type="button" class="pl-btn" id="pl-pause-motion">${ico('motion', 15)}<span>${reduced ? '减弱动效' : '动效开'}</span></button>
          </div>
          <a class="pl-btn pl-btn-ghost" id="pl-pause-home" href="${ret.href}">${ico('home', 15)}<span>${ret.label}</span></a>
        </div>
      </div>
    `;

    overlay.addEventListener('click', e => { if (e.target === overlay) closePauseMenu(); });
    document.body.appendChild(overlay);

    overlay.querySelector('#pl-pause-close-x').addEventListener('click', closePauseMenu);
    overlay.querySelector('#pl-pause-resume').addEventListener('click', closePauseMenu);
    overlay.querySelector('#pl-pause-restart').addEventListener('click', triggerGameRestart);
    overlay.querySelector('#pl-pause-guide').addEventListener('click', () => {
      closePauseMenu();
      if (window.PlayLearnPolish && typeof window.PlayLearnPolish.showOnboardingModal === 'function' && gameId) {
        window.PlayLearnPolish.showOnboardingModal(gameId, st);
      }
    });
    const audioBtn = overlay.querySelector('#pl-pause-audio');
    audioBtn.addEventListener('click', () => {
      if (window.PlayLearnAudio && typeof window.PlayLearnAudio.toggleMute === 'function') {
        const muted = window.PlayLearnAudio.toggleMute();
        audioBtn.innerHTML = `${ico(muted ? 'audioOff' : 'audioOn', 15)}<span>${muted ? '音效关' : '音效开'}</span>`;
      }
    });
    const motionBtn = overlay.querySelector('#pl-pause-motion');
    motionBtn.addEventListener('click', () => {
      if (window.PlayLearnUI && typeof window.PlayLearnUI.toggleReducedMotion === 'function') {
        const r = window.PlayLearnUI.toggleReducedMotion();
        motionBtn.innerHTML = `${ico('motion', 15)}<span>${r ? '减弱动效' : '动效开'}</span>`;
      }
    });
  }

  /**
   * V7.7 统一结算界面（可供任意玩法在通关、胜利或回合结算时调用）
   */
  function showResult(opts) {
    if (typeof document === 'undefined') return;
    const o = opts || {};
    const existing = document.getElementById('pl-result-overlay');
    if (existing) existing.remove();
    const ret = getReturnTarget();
    const stars = Math.max(0, Math.min(3, Number(o.stars ?? 3)));
    const stats = Array.isArray(o.stats) ? o.stats : [];

    const overlay = document.createElement('div');
    overlay.id = 'pl-result-overlay';
    overlay.className = 'pl-modal-backdrop';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', o.title || '本局结算');

    const starHtml = [1, 2, 3].map(i => `<span class="${i <= stars ? '' : 'is-off'}">★</span>`).join('');
    const statsHtml = stats.length > 0
      ? `<div class="pl-result-stats">${stats.map(s => `<div class="pl-result-stat"><small>${s.label}</small><strong>${s.value}</strong></div>`).join('')}</div>`
      : '';

    overlay.innerHTML = `
      <div class="pl-modal-card" style="text-align:center">
        <div class="pl-result-stars" aria-label="获得 ${stars} 颗星">${starHtml}</div>
        <h2 class="pl-modal-title" style="text-align:center">${o.title || '挑战完成！'}</h2>
        ${o.subtitle ? `<p style="margin:0;font-size:14px;color:#5a6887;font-weight:700">${o.subtitle}</p>` : ''}
        ${statsHtml}
        <div class="pl-menu-actions">
          ${o.continueLabel !== false ? `<button type="button" class="pl-btn pl-btn-primary" id="pl-res-continue">${ico('play', 16)}<span>${o.continueLabel || '继续挑战'}</span></button>` : ''}
          <div class="pl-menu-row">
            <button type="button" class="pl-btn pl-btn-mint" id="pl-res-replay">${ico('restart', 15)}<span>再来一局</span></button>
            <a class="pl-btn" id="pl-res-home" href="${o.homeHref || ret.href}">${ico('home', 15)}<span>${ret.label}</span></a>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    const contBtn = overlay.querySelector('#pl-res-continue');
    if (contBtn) {
      contBtn.addEventListener('click', () => {
        overlay.remove();
        if (typeof o.onContinue === 'function') o.onContinue();
      });
    }
    overlay.querySelector('#pl-res-replay').addEventListener('click', () => {
      overlay.remove();
      if (typeof o.onReplay === 'function') o.onReplay();
      else triggerGameRestart();
    });

    if (stars >= 2 && window.PlayLearnUI && typeof window.PlayLearnUI.burstConfetti === 'function') {
      window.PlayLearnUI.burstConfetti(22);
    }
    if (window.PlayLearnAudio) {
      window.PlayLearnAudio.play(stars >= 2 ? 'victory' : 'chime');
    }
  }

  function mountShell() {
    if (shellMounted || typeof document === 'undefined') return;
    const gameId = detectGameId();
    if (!gameId) return; // 仅在 37 款游戏子页挂载，大厅有自己的主机外壳
    shellMounted = true;
    document.body.setAttribute('data-pl-shell-mounted', '1');
    if (document.querySelector('canvas')) {
      document.body.setAttribute('data-pl-has-stage', '1');
    }

    const hasDrawer = setupCollapsibleDrawer();
    const st = typeof localStorage !== 'undefined' ? localStorage : null;
    const doneGuide = window.PlayLearnProfile && typeof window.PlayLearnProfile.isOnboardingDone === 'function'
      ? window.PlayLearnProfile.isOnboardingDone(st, gameId) : true;

    const bar = document.createElement('div');
    bar.id = 'pl-shell-bar';
    bar.className = 'pl-shell-bar';
    bar.setAttribute('aria-label', '游戏快捷控制');

    if (hasDrawer) {
      const drBtn = document.createElement('button');
      drBtn.type = 'button';
      drBtn.id = 'pl-shell-drawer-btn';
      drBtn.className = 'pl-shell-btn';
      drBtn.setAttribute('aria-expanded', 'false');
      drBtn.innerHTML = `${ico('map', 15)}<span class="pl-shell-lbl">面板</span>`;
      drBtn.title = '展开地图、任务或背包面板';
      drBtn.addEventListener('click', () => {
        const next = !document.body.classList.contains('pl-drawer-open');
        setDrawerOpen(next);
        if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      });
      bar.appendChild(drBtn);
    }

    const fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.id = 'pl-shell-fs-btn';
    fsBtn.className = 'pl-shell-btn';
    fsBtn.setAttribute('aria-pressed', 'false');
    fsBtn.innerHTML = `${ico('fullscreen', 15)}<span class="pl-shell-lbl">全屏</span>`;
    fsBtn.title = '切换沉浸全屏 (F)';
    fsBtn.addEventListener('click', () => {
      toggleFullscreen();
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
    });
    bar.appendChild(fsBtn);

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.id = 'pl-shell-menu-btn';
    menuBtn.className = 'pl-shell-btn' + (doneGuide ? ' is-primary' : ' is-pulse');
    menuBtn.innerHTML = `${ico('pause', 14)}<span class="pl-shell-lbl">菜单</span>`;
    menuBtn.title = '暂停、重玩、引导与返回大厅 (Esc)';
    menuBtn.addEventListener('click', () => {
      if (window.PlayLearnAudio) window.PlayLearnAudio.play('click');
      openPauseMenu();
    });
    bar.appendChild(menuBtn);

    const anchor = document.querySelector('header .pl-topbar-right, header .nav-links, header nav, header');
    if (anchor) {
      anchor.appendChild(bar);
    } else {
      bar.classList.add('is-floating');
      document.body.appendChild(bar);
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) immersiveFallback = false;
      syncFullscreenUI();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      if (!document.webkitFullscreenElement) immersiveFallback = false;
      syncFullscreenUI();
    });

    window.addEventListener('keydown', e => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (document.body.classList.contains('pl-drawer-open')) {
          setDrawerOpen(false);
        } else if (document.getElementById('pl-pause-overlay')) {
          closePauseMenu();
        } else if (isFullscreenActive()) {
          toggleFullscreen(false);
        } else if (!document.querySelector('dialog[open]')) {
          openPauseMenu();
        }
      } else if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!document.querySelector('dialog[open]')) {
          toggleFullscreen();
        }
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountShell);
    } else {
      mountShell();
    }
  }

  return {
    mountShell,
    toggleFullscreen,
    isFullscreenActive,
    setDrawerOpen,
    openPauseMenu,
    closePauseMenu,
    showResult,
    setHandlers(opts) {
      if (opts && typeof opts.onRestart === 'function') customRestartFn = opts.onRestart;
      if (opts && typeof opts.onPauseChange === 'function') customPauseCb = opts.onPauseChange;
    }
  };
});
