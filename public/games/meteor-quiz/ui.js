/* 知识流星雨 · 界面渲染与 3 分钟倒计时循环 */
(function () {
  const { MeteorQuizEngine } = window.MeteorQuizGame;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const QuizUI = window.PlayLearnQuizUI;

  const engine = new MeteorQuizEngine();
  const $ = id => document.getElementById(id);

  const SUBJECT_LABELS = {
    chinese: '语文',
    math: '数学',
    english: '英语',
    science: '科学'
  };

  let loopTimer = null;
  let renderedMeteorUid = null;

  function playSfx(kind) {
    if (Audio) Audio.play(kind);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function flashLaser() {
    const beam = $('laser-beam');
    const burst = $('burst-fx');
    const orb = $('meteor-orb');
    beam.hidden = false;
    if (burst && orb) {
      burst.style.top = orb.style.top || '30%';
      burst.hidden = false;
      burst.style.animation = 'none';
      void burst.offsetWidth;
      burst.style.animation = '';
    }
    setTimeout(() => {
      beam.hidden = true;
      if (burst) burst.hidden = true;
    }, 280);
  }

  function stopLoop() {
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
  }

  function startLoop() {
    stopLoop();
    loopTimer = setInterval(() => {
      if (engine.state.phase !== 'playing') {
        stopLoop();
        return;
      }
      if (engine.state.paused) return;
      const res = engine.tick(0.25);
      if (res && res.impact) {
        playSfx('wrong');
      }
      if (res && res.ended) {
        stopLoop();
        window.PlayLearnShell?.clearCheckpoint?.();
        playSfx(res.reason === 'time' ? 'victory' : 'wrong');
        if (window.PlayLearnShell && typeof window.PlayLearnShell.showResult === 'function') {
          const s = engine.state;
          const stars = s.cleared >= 10 ? 3 : (s.cleared >= 5 ? 2 : 1);
          window.PlayLearnShell.showResult({
            title: res.reason === 'time' ? '拦截胜利！' : '防线告急',
            subtitle: `共击碎 ${s.cleared} 颗流星，最高 ${s.maxCombo || s.combo} 连击`,
            stars,
            stats: [
              { label: '总分', value: s.score },
              { label: '击碎流星', value: s.cleared },
              { label: '最高连击', value: s.maxCombo || s.combo }
            ],
            continueLabel: '查看战绩',
            onReplay: () => {
              const btn = document.getElementById('btn-start') || document.getElementById('btn-again');
              if (btn) btn.click();
            }
          });
        }
      }
      renderFrame();
    }, 250);
  }

  function renderHud() {
    const s = engine.state;
    $('pill-time').textContent = `⏱️ ${formatTime(s.timeLeft)}`;
    $('pill-shields').textContent = s.shields > 0 ? '🛡️'.repeat(s.shields) : '💔';
    $('pill-score').textContent = `⭐ ${s.score}`;
    const pauseBtn = $('btn-pause');
    if (pauseBtn) {
      pauseBtn.hidden = s.phase !== 'playing';
      pauseBtn.textContent = s.paused ? '▶ 继续' : '⏸ 暂停';
    }
    const pauseOverlay = $('pause-overlay');
    if (pauseOverlay) {
      pauseOverlay.hidden = !(s.phase === 'playing' && s.paused);
      if (!pauseOverlay.hidden) {
        const meta = $('pause-meta');
        if (meta) meta.textContent = `当前得分 ${s.score} · ${s.combo} 连击 · 剩余时间 ${formatTime(s.timeLeft)}`;
      }
    }
  }

  function renderReady() {
    $('rec-high').textContent = String(engine.record.highScore);
    $('rec-combo').textContent = String(engine.record.bestCombo);
    $('rec-total').textContent = String(engine.record.totalCleared);
    $('cfg-duration').value = String(engine.record.preferredDuration);
    $('cfg-subject').value = engine.record.preferredSubject;
  }

  function renderQuestionIfNeeded() {
    const m = engine.state.meteor;
    if (!m || m.uid === renderedMeteorUid) return;
    renderedMeteorUid = m.uid;

    const q = m.question;
    $('meteor-tag').textContent = `${SUBJECT_LABELS[q.subject] || q.subject} · ${q.tag || '挑战'}`;
    $('q-subject-tag').textContent = `${SUBJECT_LABELS[q.subject] || q.subject} · ${q.tag || '综合'}`;
    $('q-prompt').textContent = q.prompt;

    const speakBtn = $('q-speak');
    const isAudioTask = q.inputMode === 'audio-choice' || q.inputMode === 'spell';
    const canSpeak = q.speakText && (isAudioTask || q.prompt.includes(q.speakText));
    if (canSpeak && QuizUI) {
      speakBtn.hidden = false;
      let slowNext = false;
      speakBtn.onclick = () => {
        QuizUI.speak(q.speakText, slowNext ? 0.7 : 0.95);
        if (isAudioTask) slowNext = !slowNext;
      };
      if (isAudioTask) QuizUI.speak(q.speakText, 0.92);
    } else {
      speakBtn.hidden = true;
    }

    const optsEl = $('q-options');
    const handleAnswer = (optIdx) => {
      const res = engine.submitAnswer(optIdx);
      if (!res) return;
      if (res.correct) {
        flashLaser();
        playSfx(res.pulseGained ? 'victory' : 'correct');
      } else {
        playSfx('wrong');
      }
      if (res.ended) {
        stopLoop();
        window.PlayLearnShell?.clearCheckpoint?.();
      } else {
        window.PlayLearnShell?.saveCheckpoint?.('answer');
      }
      renderFrame();
    };

    const renderChoices = () => {
      optsEl.innerHTML = '';
      const letters = ['A', 'B', 'C', 'D'];
      q.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'q-opt';
        btn.textContent = `${letters[idx] || idx + 1}. ${opt}`;
        btn.addEventListener('click', () => handleAnswer(idx));
        optsEl.appendChild(btn);
      });
    };

    if (!(QuizUI && QuizUI.renderInteractiveInput(optsEl, q, handleAnswer, renderChoices))) {
      renderChoices();
    }
  }

  function renderPlay() {
    const s = engine.state;
    const mult = engine.getMultiplier();
    $('combo-badge').textContent = `🔥 ${s.combo} 连击 · ${mult}x`;
    const sky = $('sky-stage');
    if (sky) {
      sky.classList.toggle('is-hot', s.combo >= 3 && s.combo < 6);
      sky.classList.toggle('is-fire', s.combo >= 6);
    }
    const pulseBtn = $('btn-pulse');
    pulseBtn.textContent = `🌈 彩虹脉冲 (${s.pulses})`;
    pulseBtn.disabled = s.pulses <= 0;
    $('q-progress-text').textContent = `已击碎 ${s.cleared} 颗流星`;

    if (s.meteor) {
      const orb = $('meteor-orb');
      const topPct = Math.min(72, Math.round(s.meteor.progress * 0.72));
      orb.style.top = `${topPct}%`;
      orb.classList.toggle('is-danger', s.meteor.progress >= 65);
    }

    const fb = $('feedback-bar');
    if (s.lastFeedback) {
      fb.hidden = false;
      fb.className = 'feedback-bar' +
        (s.lastFeedback.type === 'wrong' || s.lastFeedback.type === 'miss' ? ' is-wrong' :
          s.lastFeedback.type === 'pulse' ? ' is-pulse' : '');
      fb.textContent = s.lastFeedback.text;
    } else {
      fb.hidden = true;
    }

    renderQuestionIfNeeded();
  }

  function renderEnd() {
    const s = engine.state;
    const total = s.cleared + s.missed;
    const acc = total > 0 ? Math.round((s.cleared / total) * 100) : 0;
    $('end-title').textContent = s.endReason === 'wrong-cleared'
      ? '🏆 错题本已全部清零！'
      : s.isNewRecord
        ? '🏆 刷新历史最高分！'
        : (s.endReason === 'time' ? '🎉 时间到，挑战完成！' : '🛡️ 护盾耗尽，下次更强！');
    $('end-sub').textContent = s.endReason === 'wrong-cleared'
      ? '太厉害了！所有待复习错题都已经连续答对并清出。'
      : s.endReason === 'time'
        ? '在规定时间内成功守住了星空！'
        : '答错的题目已自动收入跨游戏共享错题本。';
    $('end-score').textContent = String(s.score);
    $('end-cleared').textContent = String(s.cleared);
    $('end-combo').textContent = String(s.bestCombo);
    $('end-acc').textContent = `${acc}%`;

    if (Profile) {
      const summary = Profile.getSummary(window.localStorage);
      const growth = typeof Profile.getGrowthProfile === 'function' ? Profile.getGrowthProfile(window.localStorage) : null;
      const plan = typeof Profile.getDailyTasks === 'function' ? Profile.getDailyTasks(window.localStorage) : null;
      const extra = growth ? ` · ${growth.icon} Lv.${growth.level} ${growth.title} (${growth.xp} XP)` : '';
      const taskNote = plan ? ` · 今日任务 ${plan.completedCount}/${plan.totalCount}` : '';
      $('end-daily').textContent = `今日学习目标：${summary.dailyTotal} / ${summary.dailyGoal} 题${summary.goalReached ? ' 🎉 已达标' : ''}${taskNote}${extra}`;
    }
  }

  function renderFrame() {
    const phase = engine.state.phase;
    renderHud();
    $('screen-ready').hidden = phase !== 'ready';
    $('screen-play').hidden = phase !== 'playing';
    $('screen-end').hidden = phase !== 'ended';

    if (phase === 'ready') renderReady();
    else if (phase === 'playing') renderPlay();
    else if (phase === 'ended') renderEnd();
  }

  function launchRun(opts) {
    renderedMeteorUid = null;
    const errEl = $('ready-error');
    if (errEl) errEl.hidden = true;
    const res = engine.startRun(opts);
    if (res && res.ok === false) {
      if (errEl) {
        errEl.textContent = res.reason;
        errEl.hidden = false;
      }
      renderFrame();
      return false;
    }
    playSfx('click');
    window.PlayLearnShell?.saveCheckpoint?.('start');
    renderFrame();
    startLoop();
    return true;
  }

  $('btn-start').addEventListener('click', () => {
    launchRun({
      duration: Number($('cfg-duration').value),
      subjectFilter: $('cfg-subject').value
    });
  });

  $('btn-pulse').addEventListener('click', () => {
    const res = engine.useRainbowPulse();
    if (!res.ok) return;
    flashLaser();
    playSfx('victory');
    window.PlayLearnShell?.saveCheckpoint?.('pulse');
    renderFrame();
  });

  $('btn-retry').addEventListener('click', () => {
    launchRun();
  });

  $('btn-config').addEventListener('click', () => {
    stopLoop();
    engine.state.paused = false;
    engine.state.phase = 'ready';
    window.PlayLearnShell?.clearCheckpoint?.();
    renderFrame();
  });

  const pauseBtn = $('btn-pause');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      engine.togglePause();
      if (engine.state.paused) window.PlayLearnShell?.saveCheckpoint?.('pause');
      renderFrame();
    });
  }
  const resumeBtn = $('btn-resume');
  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
      engine.resume();
      renderFrame();
    });
  }
  const pauseQuitBtn = $('btn-pause-quit');
  if (pauseQuitBtn) {
    pauseQuitBtn.addEventListener('click', () => {
      stopLoop();
      engine.state.paused = false;
      engine.state.phase = 'ready';
      window.PlayLearnShell?.clearCheckpoint?.();
      renderFrame();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.state.phase === 'playing' && !engine.state.paused) {
      engine.pause();
      renderFrame();
    }
  });

  // 实体键盘快捷键：数字键 1-4 / A-D 选答案，口算模式直接敲 0-9 / Backspace / Enter，空格键放脉冲，P/Esc 暂停恢复
  let pausedByMenu = false;
  window.PlayLearnShell?.setHandlers({
    getCheckpoint() {
      const s = engine.state;
      if (s.phase === 'ended') return { clear: true };
      const snap = engine.exportSnapshot();
      if (!snap) return null;
      return {
        active: true,
        runId: s.runId,
        href: 'games/meteor-quiz/?resume=1',
        summary: `得分 ${s.score} · 击碎 ${s.cleared} 颗 · 剩余 ${formatTime(s.timeLeft)}`,
        snapshot: snap
      };
    },
    onPauseChange(open) {
      if (open) {
        pausedByMenu = engine.state.phase === 'playing' && !engine.state.paused;
        if (pausedByMenu) { engine.pause(); renderFrame(); }
      } else if (pausedByMenu) {
        pausedByMenu = false;
        engine.resume(); renderFrame();
      }
    }
  });

  window.addEventListener('keydown', e => {
    if (pausedByMenu || document.getElementById('pl-pause-overlay')) return;
    if (engine.state.phase !== 'playing') return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    const lowerKey = String(e.key || '').toLowerCase();
    if (lowerKey === 'escape' || (lowerKey === 'p' && !document.querySelector('#q-options .pl-spellpad'))) {
      e.preventDefault();
      engine.togglePause();
      renderFrame();
      return;
    }
    if (engine.state.paused) return;

    if (e.code === 'Space') {
      const pulseBtn = $('btn-pulse');
      if (pulseBtn && !pulseBtn.disabled) {
        e.preventDefault();
        pulseBtn.click();
      }
      return;
    }

    const numpad = document.querySelector('#q-options .pl-numpad');
    if (numpad) {
      if (/^[0-9]$/.test(e.key)) {
        const keyBtn = numpad.querySelector(`.pl-numpad-key[data-key="${e.key}"]`);
        if (keyBtn) { e.preventDefault(); keyBtn.click(); }
      } else if (e.key === 'Backspace') {
        const backBtn = numpad.querySelector('.pl-numpad-key[data-key="⌫"]');
        if (backBtn) { e.preventDefault(); backBtn.click(); }
      } else if (e.key === 'Enter') {
        const subBtn = numpad.querySelector('.pl-numpad-key.is-submit');
        if (subBtn && !subBtn.disabled) { e.preventDefault(); subBtn.click(); }
      }
      return;
    }

    const spellpad = document.querySelector('#q-options .pl-spellpad');
    if (spellpad) {
      if (/^[a-z]$/i.test(e.key)) {
        const letterBtn = spellpad.querySelector(`.pl-tile-btn[data-letter="${e.key.toLowerCase()}"]:not(:disabled)`);
        if (letterBtn) { e.preventDefault(); letterBtn.click(); }
      } else if (e.key === 'Backspace') {
        const backBtn = spellpad.querySelector('[data-back]');
        if (backBtn) { e.preventDefault(); backBtn.click(); }
      } else if (e.key === 'Enter') {
        const subBtn = spellpad.querySelector('[data-submit]');
        if (subBtn && !subBtn.disabled) { e.preventDefault(); subBtn.click(); }
      }
      return;
    }

    const tilepad = document.querySelector('#q-options .pl-tilepad');
    if (tilepad) {
      if (e.key === 'Backspace') {
        const backBtn = tilepad.querySelector('[data-back]');
        if (backBtn) { e.preventDefault(); backBtn.click(); }
      } else if (e.key === 'Enter') {
        const subBtn = tilepad.querySelector('[data-submit]');
        if (subBtn && !subBtn.disabled) { e.preventDefault(); subBtn.click(); }
      }
      return;
    }

    const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
    const idx = map[String(e.key || '').toLowerCase()];
    if (idx !== undefined) {
      const opts = document.querySelectorAll('#q-options .q-opt');
      if (opts[idx]) {
        e.preventDefault();
        opts[idx].click();
      }
    }
  });

  if (Audio) {
    Audio.bindToggleButton($('btn-audio'));
  }

  // 支持从大厅错题本或薄弱点推荐直达开局（?mode=wrong / ?subject=math）
  const params = new URLSearchParams(window.location.search);
  const urlMode = params.get('mode');
  const urlSubject = params.get('subject');
  const savedCp = Profile && typeof Profile.getCheckpoint === 'function'
    ? Profile.getCheckpoint(window.localStorage, 'meteor-quiz')
    : null;
  if (urlMode === 'wrong') {
    engine.setPreferences({ subjectFilter: 'wrong' });
    if (!launchRun({ subjectFilter: 'wrong' })) {
      renderFrame();
    }
  } else if (urlSubject && ['all', 'chinese', 'math', 'english', 'science'].includes(urlSubject)) {
    engine.setPreferences({ subjectFilter: urlSubject });
    renderFrame();
  } else if (savedCp && savedCp.kind === 'snapshot' && savedCp.snapshot && engine.restoreSnapshot(savedCp.snapshot).ok) {
    renderedMeteorUid = null;
    renderFrame();
    startLoop();
  } else {
    renderFrame();
  }
})();
