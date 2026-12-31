/* PlayLearn · 《单词大战》独立双轨对射 UI 控制器 */
(function () {
  const EngineCtor = window.WordDuelEngine;
  const Words = window.WordDuelWords;
  const Questions = window.PlayLearnQuestions;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;

  const RANGE_NAMES = {
    g12: '1–2 年级启蒙',
    g34: '3–4 年级进阶',
    g56: '5–6 年级冲刺',
    junior: '中考核心词库',
    all: '小学 + 中考全词库'
  };

  function getRangeLabel(range) {
    const count = Words ? Words.getWordsForRange(range).length : 0;
    return `${RANGE_NAMES[range] || RANGE_NAMES.all} · ${count} 词`;
  }

  const AI_LABELS = ['第1关·新兵', '第2关·突击', '第3关·狙击', '第4关·重装', '第5关·战神'];

  const engine = new EngineCtor({ storage });
  let selectedRange = 'all';
  let selectedDir = 'en2zh';
  let selectedStage = 1;
  let aiTimer = null;
  const sideLocked = { p1: false, p2: false };
  const pendingTimers = new Set();

  function scheduleTimer(fn, ms) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  }

  function clearPendingTimers() {
    for (const id of pendingTimers) clearTimeout(id);
    pendingTimers.clear();
  }

  // 自动匹配大厅当前年级
  if (Profile && Questions && typeof Questions.inferGradeFromPacks === 'function') {
    const g = Questions.inferGradeFromPacks(Profile.getEnabledPacks(storage));
    if (g <= 2) selectedRange = 'g12';
    else if (g <= 4) selectedRange = 'g34';
    else selectedRange = 'g56';
  }

  const screenHome = document.getElementById('screen-home');
  const screenBattle = document.getElementById('screen-battle');
  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseBtn = document.getElementById('btn-pause-battle');
  const resultDialog = document.getElementById('result-dialog');
  const wrongDialog = document.getElementById('wrong-dialog');

  if (Audio) {
    Audio.bindToggleButton(document.getElementById('btn-audio-home'));
    Audio.bindToggleButton(document.getElementById('btn-audio-battle'));
  }

  function speakEnglish(text) {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
    if (Audio && Audio.isMuted(storage)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function clearAiLoop() {
    if (aiTimer) {
      clearInterval(aiTimer);
      aiTimer = null;
    }
  }

  function getWrongEnglishList() {
    if (!Profile) return engine.state.wrongWords || [];
    const pool = Profile.getWrongPool(storage, 'english');
    return pool.map(w => ({
      word: w.id && w.id.startsWith('wd-') ? w.id.split('-')[1] : '',
      prompt: w.prompt,
      explain: w.explain || (w.options && w.options[w.answer]) || ''
    }));
  }

  function renderHome() {
    document.querySelectorAll('#home-range-grid [data-range]').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.range === selectedRange);
    });
    document.getElementById('home-range-sub').textContent = getRangeLabel(selectedRange);

    document.querySelectorAll('#home-dir-grid [data-dir]').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.dir === selectedDir);
    });

    const stageGrid = document.getElementById('home-stage-grid');
    stageGrid.innerHTML = AI_LABELS.map((label, idx) => {
      const num = idx + 1;
      const cleared = num <= engine.state.bestStageCleared;
      return `<button type="button" class="chip-btn ${num === selectedStage ? 'is-selected' : ''}" data-stage="${num}">${cleared ? '✅ ' : ''}${label}</button>`;
    }).join('');

    const wrongList = getWrongEnglishList();
    document.getElementById('wrong-count-tag').textContent = String(wrongList.length);
  }

  function renderHud() {
    const { p1, p2 } = engine.state;
    document.getElementById('p1-name').textContent = p1.name;
    document.getElementById('p1-weapon').textContent = `${p1.weapon.icon} ${p1.weapon.name}`;
    document.getElementById('p1-hp-val').textContent = `HP ${p1.hp} / ${p1.maxHp}`;
    document.getElementById('p1-hp-bar').style.width = `${Math.round((p1.hp / p1.maxHp) * 100)}%`;
    document.getElementById('p1-sub').textContent = `连对 ${p1.streak}/10 · 得分 ${p1.score}`;

    document.getElementById('p2-name').textContent = p2.name;
    document.getElementById('p2-weapon').textContent = `${p2.weapon.icon} ${p2.weapon.name}`;
    document.getElementById('p2-hp-val').textContent = `HP ${p2.hp} / ${p2.maxHp}`;
    document.getElementById('p2-hp-bar').style.width = `${Math.round((p2.hp / p2.maxHp) * 100)}%`;
    document.getElementById('p2-sub').textContent = `连对 ${p2.streak}/10 · 得分 ${p2.score}`;
  }

  function renderPanel(side) {
    const fighter = side === 'p2' ? engine.state.p2 : engine.state.p1;
    const q = fighter.question;
    if (!q) return;

    const panelEl = document.getElementById(side === 'p2' ? 'panel-p2' : 'panel-p1');
    panelEl.classList.toggle('is-ai-side', side === 'p2' && engine.state.mode === 'solo');
    if (side === 'p2') {
      const tabletop = document.getElementById('chk-tabletop');
      panelEl.classList.toggle('is-tabletop', Boolean(tabletop && tabletop.checked && engine.state.mode === 'pk'));
    }

    const stageEl = document.getElementById(`${side}-stage-tag`);
    if (stageEl) stageEl.textContent = q.stageLabel || '英译中';
    document.getElementById(`${side}-word`).textContent = q.headline;
    document.getElementById(`${side}-word-sub`).textContent = q.subline;

    const keyHints = side === 'p1' ? ['1/Q', '2/W', '3/A', '4/S'] : ['7/U', '8/I', '9/J', '0/K'];
    const showHints = side === 'p1' || engine.state.mode === 'pk';
    const optsEl = document.getElementById(`${side}-opts`);
    optsEl.innerHTML = q.options.map((opt, idx) =>
      `<button type="button" class="opt-btn" data-side="${side}" data-idx="${idx}">${showHints ? `<span class="key-badge">${keyHints[idx]}</span>` : ''}<span>${opt}</span></button>`
    ).join('');

    if (q.autoSpeak && side === 'p1' && engine.state.status === 'playing') {
      speakEnglish(q.speakText);
    }
  }

  function syncPauseUi() {
    const isPaused = engine.state.status === 'paused';
    if (pauseOverlay) pauseOverlay.hidden = !isPaused;
    if (pauseBtn) pauseBtn.textContent = isPaused ? '▶ 继续' : '⏸ 暂停';
  }

  function startAiLoopIfNeeded() {
    clearAiLoop();
    if (engine.state.mode !== 'solo' || engine.state.status !== 'playing') return;
    aiTimer = setInterval(() => {
      if (engine.state.status !== 'playing') return;
      const aiRes = engine.stepAiTurn();
      if (!aiRes.ok) return;
      const ev = aiRes.event;
      const optsEl = document.getElementById('p2-opts');
      const aiBtn = optsEl ? optsEl.querySelector(`[data-idx="${ev.chosenIndex}"]`) : null;
      if (ev.isCorrect) {
        if (aiBtn) aiBtn.classList.add('is-correct');
        if (Audio) Audio.play('click');
        showToast('p2', 'AI 命中！', false);
        fireBulletAnimation('p2', `命中 -${ev.damage}`);
        renderHud();
        if (aiRes.status === 'over') {
          scheduleTimer(showResult, 360);
        } else {
          scheduleTimer(() => {
            if (engine.state.status === 'playing') renderPanel('p2');
          }, 240);
        }
      } else {
        if (aiBtn) aiBtn.classList.add('is-wrong');
        showToast('p2', 'AI 答错了', true);
        renderHud();
        scheduleTimer(() => { if (aiBtn) aiBtn.classList.remove('is-wrong'); }, 350);
      }
    }, engine.state.rival.intervalMs);
  }

  function pauseBattle() {
    if (engine.state.status !== 'playing') return;
    engine.pause();
    clearAiLoop();
    syncPauseUi();
  }

  function resumeBattle() {
    if (engine.state.status !== 'paused') return;
    engine.resume();
    syncPauseUi();
    startAiLoopIfNeeded();
  }

  function fireBulletAnimation(shooterSide, damageText) {
    const lane = document.getElementById('bullet-lane');
    const bolt = document.createElement('div');
    bolt.className = `laser-bolt ${shooterSide === 'p1' ? 'laser-blue' : 'laser-orange'}`;
    lane.appendChild(bolt);
    setTimeout(() => bolt.remove(), 290);

    const flashEl = document.getElementById(shooterSide === 'p1' ? 'flash-p1' : 'flash-p2');
    if (flashEl) {
      flashEl.hidden = false;
      setTimeout(() => { flashEl.hidden = true; }, 140);
    }

    const targetSide = shooterSide === 'p1' ? 'p2' : 'p1';
    const targetSoldier = document.getElementById(targetSide === 'p1' ? 'soldier-p1' : 'soldier-p2');
    const popEl = document.getElementById(targetSide === 'p1' ? 'pop-p1' : 'pop-p2');
    if (targetSoldier) {
      targetSoldier.classList.remove('shake-hit');
      void targetSoldier.offsetWidth;
      targetSoldier.classList.add('shake-hit');
    }
    if (popEl) {
      popEl.hidden = false;
      popEl.textContent = damageText;
      popEl.style.animation = 'none';
      void popEl.offsetWidth;
      popEl.style.animation = '';
    }
  }

  function showToast(side, text, isWrong) {
    const el = document.getElementById(`toast-${side}`);
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.classList.toggle('is-wrong', Boolean(isWrong));
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.hidden = true; }, 520);
  }

  function showResult() {
    clearAiLoop();
    const { p1, p2, winner, mode, stage } = engine.state;
    const p1Win = winner === 'p1';
    document.getElementById('res-emoji').textContent = p1Win ? '🏆' : '🔥';
    document.getElementById('res-title').textContent = p1Win
      ? `🔵 ${p1.name} 获胜！`
      : `🟠 ${p2.name} 获胜！`;
    document.getElementById('res-sub').textContent = mode === 'solo'
      ? (p1Win ? `漂亮！成功击败第 ${stage} 关 ${p2.name}！` : `差一点就赢了！答错的词已收入错词本。`)
      : '精彩的双轨单词对射！要不要立刻再来一局？';

    const growth = Profile && typeof Profile.getGrowthProfile === 'function'
      ? Profile.getGrowthProfile(storage)
      : null;
    const plan = Profile && typeof Profile.getDailyTasks === 'function'
      ? Profile.getDailyTasks(storage)
      : null;
    const growthLine = growth
      ? `<div class="res-stat" style="grid-column:1/-1"><small>🌟 跨游戏成长进度${plan ? ` · 今日专属任务 ${plan.completedCount}/${plan.totalCount}` : ''}</small><strong>${growth.icon} Lv.${growth.level} ${growth.title}（${growth.xp} XP · ⭐ ${growth.stars}）</strong></div>`
      : '';

    document.getElementById('res-stats').innerHTML = `
      <div class="res-stat"><small>🔵 ${p1.name} 得分 / 连对</small><strong>${p1.score} 分 · 最高 ${p1.maxStreak} 连</strong></div>
      <div class="res-stat"><small>🟠 ${p2.name} 得分 / 连对</small><strong>${p2.score} 分 · 最高 ${p2.maxStreak} 连</strong></div>
      <div class="res-stat"><small>🔵 剩余 HP</small><strong>${p1.hp} / ${p1.maxHp}</strong></div>
      <div class="res-stat"><small>🟠 剩余 HP</small><strong>${p2.hp} / ${p2.maxHp}</strong></div>
      ${growthLine}
    `;

    const rematchBtn = document.getElementById('btn-res-rematch');
    if (mode === 'solo' && p1Win && stage < 5) {
      rematchBtn.textContent = `🚀 挑战第 ${stage + 1} 关`;
    } else {
      rematchBtn.textContent = '⚔️ 再来一局';
    }

    if (Audio) Audio.play(p1Win ? 'victory' : 'wrong');
    resultDialog.showModal();
  }

  function handleSideChoice(side, idx) {
    if (engine.state.status !== 'playing' || sideLocked[side]) return;
    if (side === 'p2' && engine.state.mode === 'solo') return;

    const optsEl = document.getElementById(`${side}-opts`);
    const btn = optsEl ? optsEl.querySelector(`[data-idx="${idx}"]`) : null;
    const res = engine.submitAnswer(side, idx);
    if (!res.ok) return;

    const ev = res.event;
    if (ev.isCorrect) {
      if (btn) btn.classList.add('is-correct');
      if (Audio) Audio.play(ev.upgradedWeapon ? 'victory' : 'correct');
      const tip = ev.upgradedWeapon
        ? `🎉 ${side === 'p1' ? '蓝方' : '橙方'}升级武器：${ev.upgradedWeapon.icon} ${ev.upgradedWeapon.name}（-${ev.damage}）！`
        : `${side === 'p1' ? '🔵 蓝方' : '🟠 橙方'}命中（${ev.word} = ${ev.zh}）-${ev.damage}`;
      document.getElementById('center-tip').textContent = tip;
      showToast(side, ev.upgradedWeapon ? `升级 ${ev.upgradedWeapon.name}!` : '答对了！', false);
      fireBulletAnimation(side, `命中 -${ev.damage}`);
      renderHud();

      if (res.status === 'over') {
        scheduleTimer(showResult, 360);
      } else {
        sideLocked[side] = true;
        scheduleTimer(() => {
          sideLocked[side] = false;
          if (engine.state.status === 'playing') renderPanel(side);
        }, 160);
      }
    } else {
      if (btn) btn.classList.add('is-wrong');
      if (Audio) Audio.play('wrong');
      showToast(side, '点错了！连击重置', true);
      renderHud();
      sideLocked[side] = true;
      scheduleTimer(() => {
        sideLocked[side] = false;
        if (btn) btn.classList.remove('is-wrong');
      }, 420);
    }
  }

  function startMatch(mode, stageOverride) {
    clearAiLoop();
    clearPendingTimers();
    sideLocked.p1 = false;
    sideLocked.p2 = false;
    document.getElementById('pop-p1').hidden = true;
    document.getElementById('pop-p2').hidden = true;

    const profileMeta = Profile && typeof Profile.listProfiles === 'function'
      ? Profile.listProfiles(storage)
      : null;
    const activeProfile = profileMeta && Array.isArray(profileMeta.profiles)
      ? profileMeta.profiles.find(p => p.id === profileMeta.activeId) || profileMeta.profiles[0]
      : null;

    const stage = stageOverride || selectedStage;
    selectedStage = stage;
    const handicap = document.getElementById('chk-handicap').checked;

    engine.startBattle({
      mode,
      stage,
      gradeRange: selectedRange,
      direction: selectedDir,
      handicapForKid: handicap,
      p1Name: activeProfile ? `${activeProfile.name}(蓝)` : '蓝方',
      p2Name: mode === 'pk' ? '家长(橙)' : undefined
    });

    screenHome.hidden = true;
    screenBattle.hidden = false;
    syncPauseUi();
    document.getElementById('center-tip').textContent = mode === 'pk'
      ? '双人各自答题开枪！蓝方 1-4 / QWAS，橙方 7-0 / UIJK，平板可双指同时点击！'
      : `迎战 ${engine.state.rival.title}！快答连击升级强力武器击败对手！`;

    renderHud();
    renderPanel('p1');
    renderPanel('p2');
    startAiLoopIfNeeded();
  }

  // 首页事件
  document.getElementById('home-range-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-range]');
    if (!btn) return;
    selectedRange = btn.dataset.range;
    if (Audio) Audio.play('click');
    renderHome();
  });

  document.getElementById('home-dir-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-dir]');
    if (!btn) return;
    selectedDir = btn.dataset.dir;
    if (Audio) Audio.play('click');
    renderHome();
  });

  document.getElementById('home-stage-grid').addEventListener('click', e => {
    const btn = e.target.closest('[data-stage]');
    if (!btn) return;
    selectedStage = Number(btn.dataset.stage) || 1;
    if (Audio) Audio.play('click');
    renderHome();
  });

  document.getElementById('btn-start-solo').addEventListener('click', () => startMatch('solo'));
  document.getElementById('btn-start-pk').addEventListener('click', () => startMatch('pk'));

  function exitToHome() {
    clearAiLoop();
    clearPendingTimers();
    sideLocked.p1 = false;
    sideLocked.p2 = false;
    engine.abortBattle();
    syncPauseUi();
    screenBattle.hidden = true;
    screenHome.hidden = false;
    renderHome();
  }

  document.getElementById('btn-exit-battle').addEventListener('click', exitToHome);
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (engine.state.status === 'playing') pauseBattle();
      else if (engine.state.status === 'paused') resumeBattle();
    });
  }
  const resumeBtn = document.getElementById('btn-resume-battle');
  if (resumeBtn) resumeBtn.addEventListener('click', resumeBattle);
  const pauseHomeBtn = document.getElementById('btn-pause-home');
  if (pauseHomeBtn) pauseHomeBtn.addEventListener('click', exitToHome);

  // 切后台/锁屏自动暂停，避免孩子离开时被 AI 打空血
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.state.status === 'playing') {
      pauseBattle();
    }
  });

  // 对战双轨触控/点击（使用 pointerdown 支持平板双人真正同时多指点选）& 朗读
  let lastPointerChoiceAt = { p1: 0, p2: 0 };
  screenBattle.addEventListener('pointerdown', e => {
    const optBtn = e.target.closest('.opt-btn');
    if (!optBtn) return;
    const side = optBtn.dataset.side;
    lastPointerChoiceAt[side] = Date.now();
    handleSideChoice(side, Number(optBtn.dataset.idx));
  });

  screenBattle.addEventListener('click', e => {
    const speakBtn = e.target.closest('[data-speak]');
    if (speakBtn) {
      const side = speakBtn.dataset.speak;
      const fighter = side === 'p2' ? engine.state.p2 : engine.state.p1;
      if (fighter.question) speakEnglish(fighter.question.speakText);
      return;
    }
    const optBtn = e.target.closest('.opt-btn');
    if (optBtn) {
      const side = optBtn.dataset.side;
      if (Date.now() - (lastPointerChoiceAt[side] || 0) < 350) return;
      handleSideChoice(side, Number(optBtn.dataset.idx));
    }
  });

  // 结算弹窗
  document.getElementById('btn-res-rematch').addEventListener('click', () => {
    resultDialog.close();
    const nextStage = engine.state.mode === 'solo' && engine.state.winner === 'p1' && engine.state.stage < 5
      ? engine.state.stage + 1
      : engine.state.stage;
    startMatch(engine.state.mode, nextStage);
  });

  document.getElementById('btn-res-home').addEventListener('click', () => {
    resultDialog.close();
    clearAiLoop();
    clearPendingTimers();
    engine.abortBattle();
    screenBattle.hidden = true;
    screenHome.hidden = false;
    renderHome();
  });

  // 错词本弹窗
  document.getElementById('btn-open-wrong').addEventListener('click', () => {
    const list = getWrongEnglishList();
    const el = document.getElementById('wrong-list');
    if (list.length === 0) {
      el.innerHTML = '<div class="wrong-item"><span>太棒了！目前还没有英语错词记录。</span></div>';
    } else {
      el.innerHTML = list.map(item => `
        <div class="wrong-item">
          <div>
            <b>${item.word || item.prompt}</b>
            <small>${item.explain}</small>
          </div>
          ${item.word ? `<button type="button" class="speak-mini" data-wrong-speak="${item.word}">🔊</button>` : ''}
        </div>
      `).join('');
    }
    wrongDialog.showModal();
  });

  document.getElementById('wrong-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-wrong-speak]');
    if (btn) speakEnglish(btn.dataset.wrongSpeak);
  });

  document.getElementById('btn-close-wrong').addEventListener('click', () => wrongDialog.close());

  // 电脑键盘支持：蓝方 1-4 / QWAS，橙方 7/8/9/0 / UIJK，P / Escape 暂停恢复
  let pausedByMenu = false;
  window.PlayLearnShell?.setHandlers({
    onPauseChange(open) {
      if (open) {
        pausedByMenu = engine.state.status === 'playing';
        if (pausedByMenu) { pauseBattle(); }
      } else if (pausedByMenu) {
        pausedByMenu = false;
        resumeBattle();
      }
    }
  });

  window.addEventListener('keydown', e => {
    if (pausedByMenu || document.getElementById('pl-pause-overlay')) return;
    if (screenBattle.hidden || resultDialog.open || wrongDialog.open) return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const key = String(e.key || '').toLowerCase();
    if (key === 'escape' || key === 'p') {
      if (engine.state.status === 'playing') {
        e.preventDefault();
        pauseBattle();
      } else if (engine.state.status === 'paused') {
        e.preventDefault();
        resumeBattle();
      }
      return;
    }
    if (engine.state.status !== 'playing') return;
    const p1Keys = { '1': 0, '2': 1, '3': 2, '4': 3, q: 0, w: 1, a: 2, s: 3 };
    const p2Keys = { '7': 0, '8': 1, '9': 2, '0': 3, u: 0, i: 1, j: 2, k: 3 };
    if (key in p1Keys) {
      e.preventDefault();
      handleSideChoice('p1', p1Keys[key]);
    } else if (engine.state.mode === 'pk' && key in p2Keys) {
      e.preventDefault();
      handleSideChoice('p2', p2Keys[key]);
    }
  });

  renderHome();
})();
