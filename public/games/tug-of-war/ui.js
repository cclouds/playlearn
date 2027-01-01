/* PlayLearn V3.3 · 亲子知识拔河界面（双人独立触控面板 + 180° 面对面旋转） */
(function () {
  const EngineCtor = window.TugOfWarEngine;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;

  const engine = new EngineCtor({ storage });
  const $ = id => document.getElementById(id);

  let p1Grade = engine.state.p1.grade;
  let p2Grade = engine.state.p2.grade;
  let subjectFilter = 'all';
  let layout = 'face-to-face';
  let timerHandle = null;

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderProfileChip() {
    const chip = $('profile-chip');
    if (chip && Profile) {
      const { activeProfile } = Profile.listProfiles(storage);
      chip.textContent = `${activeProfile.avatar} ${activeProfile.name}`;
    }
  }

  function renderSetup() {
    stopTimer();
    $('setup-view').hidden = false;
    $('arena-view').hidden = true;
    $('over-view').hidden = true;

    $('record-summary').textContent =
      `历史战绩：蓝方胜 ${engine.record.p1Wins} 场 · 红方胜 ${engine.record.p2Wins} 场 · 平局 ${engine.record.draws} 场`;

    document.querySelectorAll('[data-p1-grade]').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.p1Grade) === p1Grade);
    });
    document.querySelectorAll('[data-p2-grade]').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.p2Grade) === p2Grade);
    });
    document.querySelectorAll('[data-subject]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.subject === subjectFilter);
    });
    document.querySelectorAll('[data-layout]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.layout === layout);
    });
  }

  // 独立渲染单侧面板：P1 答题绝不重建 P2 DOM，保证双人多指触控零干扰！
  function renderSidePanel(side) {
    const player = side === 'p2' ? engine.state.p2 : engine.state.p1;
    const q = player.question;
    const prefix = side === 'p2' ? 'p2' : 'p1';
    const subjLabel = q && Profile ? (Profile.SUBJECT_LABELS[q.subject] || q.subject) : '';

    $(`${prefix}-title`).textContent = `${side === 'p1' ? '🔵 蓝方' : '🔴 红方'} · ${player.gradeLabel}题库`;
    $(`${prefix}-stats`).textContent = `✅ ${player.correct} · 🔥 连击 ${player.streak}`;
    $(`${prefix}-subject`).textContent = q ? `${subjLabel} · ${q.tag || '综合'}` : '';
    $(`${prefix}-prompt`).textContent = q ? q.prompt : '准备出题…';
    const fb = $(`${prefix}-feedback`);
    fb.textContent = player.lastFeedback ? player.lastFeedback.text : (side === 'p1' ? '键盘 1-4 / 直接点击作答' : '键盘 7-0 / 直接点击作答');

    const keys = side === 'p1' ? ['1', '2', '3', '4'] : ['7', '8', '9', '0'];
    const grid = $(`${prefix}-options`);
    if (q) {
      grid.innerHTML = q.options.map((opt, idx) =>
        `<button type="button" class="opt-btn" data-side="${side}" data-opt="${idx}">${keys[idx]}. ${escapeHtml(opt)}</button>`
      ).join('');
    }
  }

  function renderRope() {
    const pos = engine.state.ropePos; // -100..+100
    const pct = Math.max(8, Math.min(92, 50 + (pos / engine.state.winThreshold) * 42));
    $('rope-knot').style.left = `${pct}%`;
    $('rope-timer').textContent = `⏱️ ${Math.ceil(engine.state.timeLeft)}s`;
    const statusText = pos < 0
      ? `🔵 蓝方领先 ${Math.abs(pos)}%`
      : (pos > 0 ? `🔴 红方领先 ${pos}%` : '⚖️ 势均力敌');
    $('rope-lead').textContent = statusText;
  }

  function renderOver() {
    stopTimer();
    $('setup-view').hidden = true;
    $('arena-view').hidden = true;
    $('over-view').hidden = false;

    const w = engine.state.winner;
    const headline = w === 'p1'
      ? `🏆 蓝方（${engine.state.p1.gradeLabel}）赢得拔河胜利！`
      : (w === 'p2' ? `🏆 红方（${engine.state.p2.gradeLabel}）赢得拔河胜利！` : '🤝 势均力敌，双方平手！');
    $('over-title').textContent = headline;
    $('over-detail').textContent =
      `🔵 蓝方（${engine.state.p1.gradeLabel}）：答对 ${engine.state.p1.correct} 题（最高 ${engine.state.p1.maxStreak} 连击）  ｜  ` +
      `🔴 红方（${engine.state.p2.gradeLabel}）：答对 ${engine.state.p2.correct} 题（最高 ${engine.state.p2.maxStreak} 连击）`;
  }

  function startTimer() {
    stopTimer();
    let lastTs = Date.now();
    timerHandle = setInterval(() => {
      const now = Date.now();
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      if (engine.state.status !== 'playing') return;
      const res = engine.tick(dt);
      if (res && res.ended) {
        if (Audio) Audio.play('victory');
        renderOver();
      } else {
        renderRope();
      }
    }, 250);
  }

  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  // 每侧独立防重触发时间戳，防止同一按钮 pointerdown + click 触发两次，同时允许 P1 与 P2 同一毫秒并发触发！
  const lastTapBySide = { p1: 0, p2: 0 };

  function handleSideAnswer(side, optIdx) {
    if (engine.state.status !== 'playing') return;
    const now = Date.now();
    if (now - lastTapBySide[side] < 90) return;
    lastTapBySide[side] = now;

    const res = engine.submitAnswer(side, optIdx);
    if (!res || !res.ok) return;
    if (Audio) Audio.play(res.correct ? 'correct' : 'wrong');

    renderRope();
    if (res.ended) {
      if (Audio) Audio.play('victory');
      renderOver();
      return;
    }
    // 仅刷新当前作答方的面板，完全不触碰另一方的 DOM！
    renderSidePanel(side);
  }

  function bindSideTouch(containerId, side) {
    const el = $(containerId);
    if (!el) return;
    el.addEventListener('pointerdown', e => {
      const btn = e.target.closest('[data-opt]');
      if (!btn || btn.dataset.side !== side) return;
      e.preventDefault();
      handleSideAnswer(side, Number(btn.dataset.opt));
    });
    // 兼容键盘焦点回车或辅助技术 click
    el.addEventListener('click', e => {
      const btn = e.target.closest('[data-opt]');
      if (!btn || btn.dataset.side !== side) return;
      handleSideAnswer(side, Number(btn.dataset.opt));
    });
  }

  bindSideTouch('p1-options', 'p1');
  bindSideTouch('p2-options', 'p2');

  // 键盘双人快捷键（蓝方 1-4 / QWAS，红方 7-0 / UIJK）
  window.addEventListener('keydown', e => {
    if (engine.state.status !== 'playing') return;
    const k = e.key.toLowerCase();
    const p1Map = { '1': 0, '2': 1, '3': 2, '4': 3, q: 0, w: 1, a: 2, s: 3 };
    const p2Map = { '7': 0, '8': 1, '9': 2, '0': 3, u: 0, i: 1, j: 2, k: 3 };
    if (k in p1Map) {
      e.preventDefault();
      handleSideAnswer('p1', p1Map[k]);
    } else if (k in p2Map) {
      e.preventDefault();
      handleSideAnswer('p2', p2Map[k]);
    } else if (k === 'p' || k === 'escape') {
      engine.togglePause();
      $('btn-pause').textContent = engine.state.status === 'paused' ? '▶ 继续' : '⏸ 暂停';
    }
  });

  // 设置面板按钮
  document.querySelectorAll('[data-p1-grade]').forEach(btn => {
    btn.addEventListener('click', () => {
      p1Grade = Number(btn.dataset.p1Grade);
      renderSetup();
    });
  });
  document.querySelectorAll('[data-p2-grade]').forEach(btn => {
    btn.addEventListener('click', () => {
      p2Grade = Number(btn.dataset.p2Grade);
      renderSetup();
    });
  });
  document.querySelectorAll('[data-subject]').forEach(btn => {
    btn.addEventListener('click', () => {
      subjectFilter = btn.dataset.subject;
      renderSetup();
    });
  });
  document.querySelectorAll('[data-layout]').forEach(btn => {
    btn.addEventListener('click', () => {
      layout = btn.dataset.layout;
      renderSetup();
    });
  });

  $('btn-start-match').addEventListener('click', () => {
    engine.startMatch({
      p1Grade,
      p2Grade,
      subjectFilter,
      layout,
      duration: 90
    });
    if (Audio) Audio.play('click');
    $('setup-view').hidden = true;
    $('over-view').hidden = true;
    const arena = $('arena-view');
    arena.hidden = false;
    arena.classList.toggle('is-side-by-side', layout === 'side-by-side');
    $('btn-pause').textContent = '⏸ 暂停';
    renderSidePanel('p1');
    renderSidePanel('p2');
    renderRope();
    startTimer();
  });

  $('btn-pause').addEventListener('click', () => {
    engine.togglePause();
    $('btn-pause').textContent = engine.state.status === 'paused' ? '▶ 继续' : '⏸ 暂停';
  });
  $('btn-flip-layout').addEventListener('click', () => {
    layout = layout === 'face-to-face' ? 'side-by-side' : 'face-to-face';
    $('arena-view').classList.toggle('is-side-by-side', layout === 'side-by-side');
  });
  $('btn-quit').addEventListener('click', () => {
    engine.state.status = 'idle';
    renderSetup();
  });
  $('btn-rematch').addEventListener('click', () => $('btn-start-match').click());
  $('btn-back-setup').addEventListener('click', () => renderSetup());

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.state.status === 'playing') {
      engine.togglePause();
      $('btn-pause').textContent = '▶ 继续';
    }
  });

  if (Audio) Audio.bindToggleButton($('btn-audio'));
  try {
    const sp = new URLSearchParams(window.location.search);
    const reqLayout = sp.get('layout');
    if (reqLayout === 'face-to-face' || reqLayout === 'side-by-side') layout = reqLayout;
    const reqSubj = sp.get('subject');
    if (['all', 'chinese', 'math', 'english', 'science'].includes(reqSubj)) subjectFilter = reqSubj;
  } catch (_) {}
  renderProfileChip();
  renderSetup();
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('autostart') === '1') $('btn-start-match').click();
  } catch (_) {}
})();
