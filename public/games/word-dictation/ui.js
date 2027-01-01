/* PlayLearn V3.1 · 单词听写训练界面交互（虚拟键盘 + 实体键盘 + 重听 + 无语音降级） */
(function () {
  const EngineCtor = window.WordDictationEngine;
  const Profile = window.PlayLearnProfile;
  const QuizUI = window.PlayLearnQuizUI;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;

  const engine = new EngineCtor({ storage });
  const $ = id => document.getElementById(id);

  let selectedMode = 'grade';
  let selectedRange = engine.state.gradeRange || 'g34';
  let selectedSize = 10;
  let silentMode = typeof window.speechSynthesis === 'undefined';
  let speechAvailable = typeof window.speechSynthesis !== 'undefined';

  const KB_ROWS = [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ];

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function speakWord(word, rate) {
    if (!word) return false;
    if (silentMode || !speechAvailable) return false;
    const ok = QuizUI && typeof QuizUI.speak === 'function' ? QuizUI.speak(word, rate || 0.92) : false;
    if (!ok) {
      silentMode = true;
      updateSilentToggle();
      renderPlaying();
    }
    return ok;
  }

  function updateSilentToggle() {
    const btn = $('btn-silent-mode');
    if (!btn) return;
    btn.textContent = silentMode ? '🔇 无语音模式（已开启）' : '🔊 语音朗读（正常）';
    btn.classList.toggle('is-active', silentMode);
  }

  function renderProfileChip() {
    const chip = $('profile-chip');
    if (chip && Profile) {
      const { activeProfile } = Profile.listProfiles(storage);
      chip.textContent = `${activeProfile.avatar} ${activeProfile.name}`;
    }
  }

  function renderSetup() {
    $('setup-view').hidden = false;
    $('play-view').hidden = true;
    $('summary-view').hidden = true;

    const wrongInfo = engine.getWrongWordEntries();
    $('stat-mastered').textContent = String(engine.record.totalMastered || 0);
    $('stat-best-streak').textContent = String(engine.record.bestStreak || 0);
    $('stat-wrong-due').textContent = `${wrongInfo.due.length} / ${wrongInfo.all.length}`;

    const wrongModeBtn = $('mode-wrong-btn');
    if (wrongModeBtn) {
      wrongModeBtn.textContent = `🧠 错词复习专场（${wrongInfo.due.length} 待复 / ${wrongInfo.all.length} 总）`;
    }

    document.querySelectorAll('[data-mode]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.mode === selectedMode);
    });
    document.querySelectorAll('[data-range]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.range === selectedRange);
    });
    document.querySelectorAll('[data-size]').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.size) === selectedSize);
    });
    $('range-group').hidden = selectedMode === 'wrong';
    $('setup-error').textContent = '';
  }

  function buildVirtualKeyboard() {
    const el = $('virtual-keyboard');
    if (!el) return;
    el.innerHTML = KB_ROWS.map((row, idx) => {
      const keys = row.map(ch =>
        `<button type="button" class="vkb-key" data-vkey="${ch}">${ch.toUpperCase()}</button>`
      ).join('');
      if (idx === 2) {
        return `<div class="vkb-row">${keys}<button type="button" class="vkb-key is-wide" data-vkey="BACK">⌫ 退格</button></div>`;
      }
      return `<div class="vkb-row">${keys}</div>`;
    }).join('') + `
      <div class="vkb-row">
        <button type="button" class="vkb-key is-wide" data-vkey="CLEAR">清空</button>
        <button type="button" class="vkb-key is-wide" data-vkey="HINT">💡 提示</button>
        <button type="button" class="vkb-key is-submit" data-vkey="SUBMIT">✅ 提交拼写</button>
      </div>
    `;
  }

  function renderPlaying() {
    const cur = engine.state.current;
    if (!cur) return renderSummary();

    $('setup-view').hidden = true;
    $('play-view').hidden = false;
    $('summary-view').hidden = true;

    const total = engine.state.queue.length;
    const idx = engine.state.index;
    $('hud-progress').textContent = `第 ${idx + 1} / ${total} 词`;
    $('hud-streak').textContent = `🔥 连对 ${engine.state.streak}`;
    $('hud-mode').textContent = cur.fromWrongPool ? '🧠 智能错词复习' : `📚 ${cur.grade}年级 · ${cur.theme}`;
    $('progress-fill').style.width = `${Math.round(((idx + (cur.status === 'correct' ? 1 : 0)) / Math.max(1, total)) * 100)}%`;

    const meaningEl = $('word-meaning');
    if (silentMode || cur.hintLevel >= 1 || cur.status !== 'typing') {
      meaningEl.textContent = `中文释义：${cur.zh}（${cur.word.length} 个字母）`;
    } else {
      meaningEl.textContent = `🎧 听英文发音拼写（提示：${cur.zh} · ${cur.word.length} 字母）`;
    }

    const silentBanner = $('silent-fallback-banner');
    if (silentMode) {
      const mask = window.WordDictationEngine ? null : '';
      const chars = Array.from(cur.word);
      const preview = chars.map((c, i) => (i === 0 || (cur.hintLevel >= 1 && i === chars.length - 1) ? c : '_')).join(' ');
      silentBanner.hidden = false;
      silentBanner.textContent = `🔇 无语音降级模式：请根据中文「${cur.zh}」与字母轮廓「${preview}」（共 ${cur.word.length} 字母 · ${cur.theme}）独立拼写。`;
    } else if (cur.hintLevel > 0) {
      const chars = Array.from(cur.word);
      const preview = chars.map((c, i) => (i === 0 || (cur.hintLevel >= 2 && i === chars.length - 1) ? c : '_')).join(' ');
      silentBanner.hidden = false;
      silentBanner.textContent = `💡 拼写提示：${preview}（${cur.theme}）`;
    } else {
      silentBanner.hidden = true;
    }

    const slotsEl = $('letter-slots');
    const slotCount = Math.max(cur.word.length, cur.typed.length);
    let slotsHtml = '';
    for (let i = 0; i < slotCount; i++) {
      const ch = cur.typed[i] || '';
      let cls = 'letter-slot';
      if (cur.status === 'correct') cls += ' is-correct';
      else if (cur.status === 'wrong' && cur.diff && cur.diff[i]) {
        cls += cur.diff[i].match ? ' is-correct' : ' is-wrong';
      } else if (ch) cls += ' is-filled';
      slotsHtml += `<span class="${cls}">${escapeHtml(ch || '_')}</span>`;
    }
    slotsEl.innerHTML = slotsHtml;

    const fb = $('feedback-box');
    const nextBtn = $('btn-next-word');
    const skipBtn = $('btn-skip-word');
    if (cur.status === 'correct') {
      fb.hidden = false;
      fb.className = 'feedback-box is-ok';
      fb.textContent = `✅ 拼写正确！${cur.word} = ${cur.zh}${cur.srsMessage ? ' · ' + cur.srsMessage : ''}`;
      nextBtn.hidden = false;
      skipBtn.hidden = true;
    } else if (cur.status === 'wrong') {
      fb.hidden = false;
      fb.className = 'feedback-box is-err';
      fb.textContent = `💡 正确拼写是「${cur.word}」（${cur.zh}），再亲自拼一遍加深记忆，或点跳过进入下一词！`;
      nextBtn.hidden = true;
      skipBtn.hidden = false;
    } else {
      fb.hidden = true;
      nextBtn.hidden = true;
      skipBtn.hidden = true;
    }
  }

  function renderSummary() {
    $('setup-view').hidden = true;
    $('play-view').hidden = true;
    $('summary-view').hidden = false;

    const total = engine.state.results.length;
    const ok = engine.state.correctFirstTry;
    const rate = total > 0 ? Math.round((ok / total) * 100) : 0;
    $('sum-headline').textContent = `🎉 听写完成！首次拼对 ${ok} / ${total} 词（正确率 ${rate}%）`;
    $('sum-streak').textContent = `最高连对 ${engine.state.bestStreakThisRun} 词 · 累计听写掌握 ${engine.record.totalMastered} 词`;
    $('summary-list').innerHTML = engine.state.results.map(r => `
      <div class="summary-item ${r.correctFirstTry ? 'is-ok' : 'is-miss'}">
        <span><b>${escapeHtml(r.word)}</b> · ${escapeHtml(r.zh)}</span>
        <span>${r.correctFirstTry ? (r.usedHint ? '💡 提示拼对' : '✅ 独立拼对') : '📝 已入错词本'}</span>
      </div>
    `).join('');
  }

  function handleSubmit() {
    const res = engine.submit();
    if (!res) return;
    if (!res.ok) {
      const fb = $('feedback-box');
      fb.hidden = false;
      fb.className = 'feedback-box is-err';
      fb.textContent = res.reason;
      return;
    }
    if (Audio) Audio.play(res.correct ? 'correct' : 'wrong');
    window.PlayLearnShell?.saveCheckpoint?.('submit');
    renderPlaying();
  }

  function handleNext() {
    const next = engine.nextWord();
    if (next) {
      window.PlayLearnShell?.saveCheckpoint?.('next');
      renderPlaying();
      speakWord(next.word, 0.92);
    } else {
      window.PlayLearnShell?.clearCheckpoint?.();
      if (Audio) Audio.play('victory');
      renderSummary();
    }
  }

  // 事件绑定
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.mode;
      renderSetup();
    });
  });
  document.querySelectorAll('[data-range]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedRange = btn.dataset.range;
      renderSetup();
    });
  });
  document.querySelectorAll('[data-size]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedSize = Number(btn.dataset.size) || 10;
      renderSetup();
    });
  });

  $('btn-start-dictation').addEventListener('click', () => {
    const res = engine.startSession({
      mode: selectedMode,
      gradeRange: selectedRange,
      roundSize: selectedSize
    });
    if (!res.ok) {
      $('setup-error').textContent = res.reason;
      return;
    }
    if (Audio) Audio.play('click');
    window.PlayLearnShell?.saveCheckpoint?.('start');
    renderPlaying();
    if (engine.state.current) speakWord(engine.state.current.word, 0.92);
  });

  $('btn-speak-normal').addEventListener('click', () => {
    if (engine.state.current) {
      if (silentMode) {
        silentMode = false;
        updateSilentToggle();
      }
      speakWord(engine.state.current.word, 0.92);
      renderPlaying();
    }
  });
  $('btn-speak-slow').addEventListener('click', () => {
    if (engine.state.current) {
      if (silentMode) {
        silentMode = false;
        updateSilentToggle();
      }
      speakWord(engine.state.current.word, 0.65);
      renderPlaying();
    }
  });
  $('btn-hint').addEventListener('click', () => {
    engine.useHint();
    renderPlaying();
  });
  $('btn-silent-mode').addEventListener('click', () => {
    silentMode = !silentMode;
    updateSilentToggle();
    if (engine.state.phase === 'playing') renderPlaying();
  });
  $('btn-next-word').addEventListener('click', handleNext);
  $('btn-skip-word').addEventListener('click', handleNext);
  $('btn-quit-session').addEventListener('click', () => {
    engine.state.phase = 'idle';
    window.PlayLearnShell?.clearCheckpoint?.();
    renderSetup();
  });
  $('btn-again').addEventListener('click', () => {
    window.PlayLearnShell?.clearCheckpoint?.();
    renderSetup();
  });
  $('btn-review-wrong-now').addEventListener('click', () => {
    selectedMode = 'wrong';
    const res = engine.startSession({ mode: 'wrong', roundSize: 10 });
    if (!res.ok) {
      renderSetup();
      $('setup-error').textContent = res.reason;
      return;
    }
    renderPlaying();
    if (engine.state.current) speakWord(engine.state.current.word, 0.92);
  });

  buildVirtualKeyboard();
  $('virtual-keyboard').addEventListener('click', e => {
    const btn = e.target.closest('[data-vkey]');
    if (!btn || engine.state.phase !== 'playing') return;
    const key = btn.dataset.vkey;
    if (key === 'BACK') engine.backspace();
    else if (key === 'CLEAR') engine.clearInput();
    else if (key === 'HINT') engine.useHint();
    else if (key === 'SUBMIT') {
      handleSubmit();
      return;
    } else {
      engine.inputLetter(key);
    }
    renderPlaying();
  });

  // 实体键盘支持
  window.addEventListener('keydown', e => {
    if (engine.state.phase !== 'playing') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      engine.inputLetter(e.key);
      renderPlaying();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      engine.backspace();
      renderPlaying();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (engine.state.current && engine.state.current.status === 'correct') {
        handleNext();
      } else {
        handleSubmit();
      }
    } else if (e.key === ' ') {
      e.preventDefault();
      if (engine.state.current) speakWord(engine.state.current.word, 0.92);
    }
  });

  window.PlayLearnShell?.setHandlers({
    getCheckpoint() {
      const s = engine.state;
      if (s.phase === 'summary') return { clear: true };
      const snap = engine.exportSnapshot();
      if (!snap) return null;
      return {
        active: true,
        runId: s.runId,
        href: 'games/word-dictation/?resume=1',
        summary: `第 ${s.index + 1}/${s.queue.length} 词 · 首对 ${s.correctFirstTry} · 连对 ${s.streak}`,
        snapshot: snap
      };
    }
  });

  if (Audio) Audio.bindToggleButton($('btn-audio'));

  // URL 参数支持 ?mode=wrong 或断点自动恢复
  const params = new URLSearchParams(window.location.search);
  const savedCp = Profile && typeof Profile.getCheckpoint === 'function'
    ? Profile.getCheckpoint(storage, 'word-dictation')
    : null;
  if (params.get('mode') === 'wrong') selectedMode = 'wrong';

  renderProfileChip();
  updateSilentToggle();
  if (params.get('mode') !== 'wrong' && savedCp && savedCp.kind === 'snapshot' && savedCp.snapshot && engine.restoreSnapshot(savedCp.snapshot).ok) {
    renderPlaying();
    window.PlayLearnUI?.showToast?.('⏯️ 已恢复上次单词听写进度', { duration: 2200 });
  } else {
    renderSetup();
  }
})();
