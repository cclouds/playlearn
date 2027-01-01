/* PlayLearn V10.4 · iPad 亲子游戏中心（双人分屏 / 面对面 180° / 多点触控 / 亲子协作 Boss） */
(function () {
  const Questions = window.PlayLearnQuestions;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;
  const $ = id => document.getElementById(id);

  let mode = 'split'; // split | face | multitouch | coop
  let activePointers = new Map();
  let syncHeld = { p1: false, p2: false };
  let syncCooldown = 0;

  const state = {
    started: false,
    bossHp: 100,
    bossMaxHp: 100,
    teamCombo: 0,
    bestCombo: 0,
    settled: false,
    p1: { score: 0, streak: 0, question: null, mtTarget: 0, mtChoices: [] },
    p2: { score: 0, streak: 0, question: null, mtTarget: 0, mtChoices: [] }
  };

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function pickQuestionFor(packId) {
    const subjSel = $('fc-subject').value;
    const subjects = subjSel === 'all' ? ['math', 'chinese', 'english', 'science'] : [subjSel];
    const subj = subjects[Math.floor(Math.random() * subjects.length)];
    const pool = Questions && typeof Questions.getActivePool === 'function'
      ? Questions.getActivePool(subj, [packId])
      : [];
    if (pool.length === 0) {
      const a = 5 + Math.floor(Math.random() * 15);
      const b = 3 + Math.floor(Math.random() * 12);
      const ans = a + b;
      return { id: 'fc-fb-' + Date.now(), subject: 'math', tag: '心算', prompt: `${a} + ${b} = ?`, options: [String(ans), String(ans + 1), String(ans - 1), String(ans + 2)], answer: 0 };
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function buildMultitouchRound(gradePack) {
    const scale = gradePack === 'grade1-starter' ? 12 : (gradePack === 'grade2-bridge' ? 20 : 40);
    const a = 2 + Math.floor(Math.random() * scale);
    const b = 2 + Math.floor(Math.random() * Math.max(8, Math.floor(scale / 2)));
    const target = a + b;
    const set = new Set([target]);
    while (set.size < 6) {
      const delta = (Math.floor(Math.random() * 9) - 4) || 3;
      const cand = Math.max(2, target + delta);
      set.add(cand);
    }
    const choices = Array.from(set).sort(() => Math.random() - 0.5);
    return { prompt: `多点抢拍：${a} + ${b} = ?（找到对应数字泡泡！）`, target, choices };
  }

  function refreshHeader() {
    if (!Profile) return;
    const { activeProfile } = Profile.listProfiles(storage);
    const prof = Profile.loadProfile(storage);
    const st = prof.familyCoopStats || { matches: 0, coopWins: 0, bestCombo: 0 };
    $('fc-profile-pill').textContent = `${activeProfile.avatar} ${activeProfile.name}`;
    $('fc-stats-pill').textContent = `场次 ${st.matches} · 协作胜 ${st.coopWins}`;
  }

  function updateHud() {
    const modeNames = {
      split: '🖥️ 双人分屏对决 · 双方独立出题互不干扰',
      face: '🔄 iPad 面对面 180° · 家长端已翻转，平放桌面即可开玩',
      multitouch: '✋ 多点触控同屏抢拍 · 支持双人多指同时点击互不阻塞',
      coop: '🤝 亲子协作讨伐 · 共同答题并同步触发合体大招击败 Boss！'
    };
    $('fc-hud-title').textContent = modeNames[mode] || modeNames.split;
    $('fc-p1-score').textContent = `🔵 孩子 ${state.p1.score} 分`;
    $('fc-p2-score').textContent = `🟠 家长 ${state.p2.score} 分`;
    $('fc-mid-status').textContent = mode === 'coop'
      ? `团队连击 ${state.teamCombo} · 活跃触点 ${activePointers.size}`
      : `活跃触点 ${activePointers.size} · 先得 8 分获胜`;

    const bossBar = $('fc-boss-bar');
    bossBar.hidden = mode !== 'coop';
    if (mode === 'coop') {
      const pct = Math.max(0, Math.round((state.bossHp / state.bossMaxHp) * 100));
      $('fc-boss-hp-text').textContent = `HP ${state.bossHp} / ${state.bossMaxHp}`;
      $('fc-boss-hp-fill').style.width = `${pct}%`;
    }
  }

  function renderSide(side) {
    const pl = state[side];
    const packId = $(`fc-${side}-grade`).value;
    const gradeLabel = $(`fc-${side}-grade`).selectedOptions[0]?.textContent || '三年级';
    $(`fc-${side}-meta`).textContent = `${gradeLabel} · 连击 ${pl.streak}`;
    $(`fc-${side}-mt-pad`).hidden = mode !== 'coop';

    const promptEl = $(`fc-${side}-prompt`);
    const optsEl = $(`fc-${side}-options`);

    if (!state.started) {
      promptEl.textContent = '点击上方「开始新对局」立即开玩！';
      optsEl.innerHTML = '';
      return;
    }

    if (mode === 'multitouch') {
      promptEl.textContent = pl.mtPrompt;
      optsEl.innerHTML = pl.mtChoices.map(num =>
        `<button type="button" class="fc-opt-btn is-target" data-mt-side="${side}" data-mt-val="${num}">${num}</button>`
      ).join('');
      return;
    }

    const q = pl.question;
    promptEl.textContent = q ? q.prompt : '准备出题…';
    optsEl.innerHTML = q
      ? q.options.map((opt, idx) =>
        `<button type="button" class="fc-opt-btn" data-ans-side="${side}" data-ans-idx="${idx}">${esc(opt)}</button>`
      ).join('')
      : '';
  }

  function nextQuestion(side) {
    const packId = $(`fc-${side}-grade`).value;
    if (mode === 'multitouch') {
      const r = buildMultitouchRound(packId);
      state[side].mtPrompt = r.prompt;
      state[side].mtTarget = r.target;
      state[side].mtChoices = r.choices;
    } else {
      state[side].question = pickQuestionFor(packId);
    }
    renderSide(side);
  }

  function startMatch() {
    state.started = true;
    state.settled = false;
    state.bossHp = 100;
    state.teamCombo = 0;
    state.bestCombo = 0;
    state.p1.score = 0;
    state.p1.streak = 0;
    state.p2.score = 0;
    state.p2.streak = 0;
    $('fc-p1-fb').textContent = '对局开始！抢答或协作吧！';
    $('fc-p2-fb').textContent = '对局开始！抢答或协作吧！';
    nextQuestion('p1');
    nextQuestion('p2');
    updateHud();
    if (Audio) Audio.play('click');
  }

  function finishSession(headline, coopWin) {
    if (state.settled) return;
    state.settled = true;
    $('fc-p1-fb').textContent = headline;
    $('fc-p2-fb').textContent = headline;
    if (Profile && typeof Profile.recordFamilyCenterSession === 'function') {
      Profile.recordFamilyCenterSession(storage, { coopWin: Boolean(coopWin), combo: state.bestCombo });
    }
    if (Audio) Audio.play('victory');
    refreshHeader();
    updateHud();
  }

  function handleAnswer(side, isCorrect, questionObj) {
    if (!state.started || state.settled) return;
    const pl = state[side];
    if (side === 'p1' && questionObj && Profile) {
      Profile.recordAnswer(storage, { game: 'family-center', question: questionObj, isCorrect });
    }
    if (isCorrect) {
      pl.score += 1;
      pl.streak += 1;
      state.teamCombo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.teamCombo);
      if (Audio) Audio.play('reward');

      if (mode === 'coop') {
        const dmg = 12 + Math.min(10, state.teamCombo * 2);
        state.bossHp = Math.max(0, state.bossHp - dmg);
        $(`fc-${side}-fb`).textContent = `✅ 命中！对 Boss 造成 ${dmg} 点伤害！`;
        if (state.bossHp <= 0) {
          finishSession('🏆 亲子齐心击败智慧守卫！已奖励金币与成长星星！', true);
          return;
        }
      } else {
        $(`fc-${side}-fb`).textContent = `✅ 答对了！连击 ×${pl.streak}`;
        if (pl.score >= 8) {
          finishSession(side === 'p1' ? '🏆 孩子 (P1) 率先拿到 8 分夺冠！' : '🏆 家长/伙伴 (P2) 率先拿到 8 分夺冠！', false);
          return;
        }
      }
    } else {
      pl.streak = 0;
      state.teamCombo = 0;
      if (Audio) Audio.play('wrong');
      $(`fc-${side}-fb`).textContent = '❌ 再试下一题，加油！';
    }
    nextQuestion(side);
    updateHud();
  }

  function triggerCoopSyncBurst() {
    if (!state.started || state.settled || mode !== 'coop') return;
    const now = Date.now();
    if (now < syncCooldown) return;
    syncCooldown = now + 800;
    state.bossHp = Math.max(0, state.bossHp - 25);
    state.teamCombo += 2;
    state.bestCombo = Math.max(state.bestCombo, state.teamCombo);
    $('fc-p1-fb').textContent = '⚡ 双人合体大招触发！重创 Boss -25 HP！';
    $('fc-p2-fb').textContent = '⚡ 双人合体大招触发！重创 Boss -25 HP！';
    if (Audio) Audio.play('victory');
    if (state.bossHp <= 0) {
      finishSession('🏆 合体大招终结 Boss！亲子协作大胜利！', true);
      return;
    }
    updateHud();
  }

  function setMode(nextMode) {
    mode = ['split', 'face', 'multitouch', 'coop'].includes(nextMode) ? nextMode : 'split';
    document.querySelectorAll('[data-fc-mode]').forEach(btn => {
      const on = btn.dataset.fcMode === mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const arena = $('fc-arena');
    arena.classList.toggle('is-face', mode === 'face');
    arena.classList.toggle('is-split', mode !== 'face');
    startMatch();
  }

  // 多点触控并发指针追踪（按 pointerId 严格隔离，双方同时触碰互不阻塞）
  const arenaEl = $('fc-arena');
  arenaEl.addEventListener('pointerdown', e => {
    activePointers.set(e.pointerId, e.target);
    const syncBtn = e.target.closest('[data-sync-pad]');
    if (syncBtn) {
      const side = syncBtn.dataset.syncPad;
      syncHeld[side] = true;
      syncBtn.classList.add('is-held');
      if (syncHeld.p1 && syncHeld.p2) triggerCoopSyncBurst();
    }
    updateHud();
  });
  const releasePointer = e => {
    activePointers.delete(e.pointerId);
    const syncBtn = e.target.closest && e.target.closest('[data-sync-pad]');
    if (syncBtn) {
      const side = syncBtn.dataset.syncPad;
      syncHeld[side] = false;
      syncBtn.classList.remove('is-held');
    }
    updateHud();
  };
  arenaEl.addEventListener('pointerup', releasePointer);
  arenaEl.addEventListener('pointercancel', releasePointer);

  // 点击交互（同时兼容鼠标与触屏点击）
  arenaEl.addEventListener('click', e => {
    const ansBtn = e.target.closest('[data-ans-side]');
    if (ansBtn) {
      const side = ansBtn.dataset.ansSide;
      const idx = Number(ansBtn.dataset.ansIdx);
      const q = state[side].question;
      if (!q) return;
      handleAnswer(side, idx === q.answer, q);
      return;
    }
    const mtBtn = e.target.closest('[data-mt-side]');
    if (mtBtn) {
      const side = mtBtn.dataset.mtSide;
      const val = Number(mtBtn.dataset.mtVal);
      handleAnswer(side, val === state[side].mtTarget, null);
      return;
    }
    const syncBtn = e.target.closest('[data-sync-pad]');
    if (syncBtn && mode === 'coop') {
      const side = syncBtn.dataset.syncPad;
      syncHeld[side] = true;
      syncBtn.classList.add('is-held');
      if (syncHeld.p1 && syncHeld.p2) {
        triggerCoopSyncBurst();
        setTimeout(() => {
          syncHeld.p1 = syncHeld.p2 = false;
          $('fc-p1-sync-btn').classList.remove('is-held');
          $('fc-p2-sync-btn').classList.remove('is-held');
        }, 350);
      }
    }
  });

  $('fc-mode-tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-fc-mode]');
    if (btn) setMode(btn.dataset.fcMode);
  });

  $('fc-start-btn').addEventListener('click', startMatch);
  $('fc-btn-fs').addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  });

  // 键盘快捷键：P1 使用 1-4，P2 使用 7-0
  window.addEventListener('keydown', e => {
    if (!state.started || state.settled) return;
    const p1Idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (p1Idx >= 0) {
      const btn = $('fc-p1-options').querySelectorAll('button')[p1Idx];
      if (btn) btn.click();
    }
    const p2Idx = ['7', '8', '9', '0'].indexOf(e.key);
    if (p2Idx >= 0) {
      const btn = $('fc-p2-options').querySelectorAll('button')[p2Idx];
      if (btn) btn.click();
    }
  });

  // 支持 URL 指定初始模式 (?mode=face|split|multitouch|coop)
  const sp = new URLSearchParams(window.location.search);
  const reqMode = sp.get('mode');
  refreshHeader();
  setMode(reqMode || 'split');
})();
