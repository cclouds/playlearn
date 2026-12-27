/* PlayLearn V5.7 · 音乐启蒙学院 UI（虚拟钢琴 / 节奏训练 / 听音辨音 / 创作与回放） */
(function () {
  const Engine = window.MusicAcademyEngine;
  const Data = window.MusicAcademyData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('music-academy', '音乐启蒙学院', 'games/music-academy/');

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  let isRecording = false;
  let recordedNotes = [];
  let activeRhythmId = Data.RHYTHM_PATTERNS[0].id;
  let rhythmTimer = null;
  let rhythmStep = -1;
  let rhythmHits = [];
  let earMode = 'note';

  // 8-step x 8-note sequencer matrix (row = WHITE_SCALE reversed C5..C4)
  const SEQ_NOTES = Data.WHITE_SCALE.slice().reverse();
  let seqMatrix = SEQ_NOTES.map(() => Array(8).fill(false));
  // Pre-seed a gentle 4-note ascending Do-Re-Mi-Sol motif so kids can press Play right away
  seqMatrix[7][0] = true;
  seqMatrix[6][2] = true;
  seqMatrix[5][4] = true;
  seqMatrix[3][6] = true;

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function currentWave() {
    return document.getElementById('timbre-select').value || 'triangle';
  }

  function playSynthNote(noteObj, dur, waveOverride) {
    if (!noteObj) return;
    if (Audio && typeof Audio.playNote === 'function') {
      Audio.playNote(noteObj.freq, dur || 0.38, waveOverride || currentWave(), 0.16);
    }
    document.getElementById('now-note-pill').textContent = `当前音符：${noteObj.note} (${noteObj.solfege}) · ${Math.round(noteObj.freq)}Hz`;
  }

  function refreshHud() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-stats').textContent = `辨音 ${game.saveData.earCorrect} · 创作 ${game.saveData.compositions.length} 首`;
  }

  // Tabs
  document.querySelectorAll('[data-m-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.mTab;
      document.querySelectorAll('[data-m-tab]').forEach(b => b.classList.toggle('is-active', b === btn));
      ['piano', 'rhythm', 'ear', 'compose'].forEach(t => {
        document.getElementById(`panel-${t}`).hidden = t !== tab;
      });
      if (Audio) Audio.play('click');
    });
  });

  // ========== 1. 虚拟钢琴 ==========
  const pianoStage = document.getElementById('piano-stage');
  pianoStage.innerHTML = Data.PIANO_KEYS.map(k => `
    <button type="button" class="piano-key${k.black ? ' is-black' : ''}" data-note="${k.note}">
      <span>${k.note}</span>
      <small>${k.solfege}</small>
      <small>[${k.key.toUpperCase()}]</small>
    </button>
  `).join('');

  function triggerPianoKey(noteName) {
    const k = Data.PIANO_KEYS.find(x => x.note === noteName);
    if (!k) return;
    playSynthNote(k, 0.42);
    const el = pianoStage.querySelector(`[data-note="${CSS.escape(noteName)}"]`);
    if (el) {
      el.classList.add('is-pressed');
      setTimeout(() => el.classList.remove('is-pressed'), 160);
    }
    if (isRecording) {
      recordedNotes.push({ note: k.note, freq: k.freq, step: recordedNotes.length });
      document.getElementById('rec-count-pill').textContent = `已录 ${recordedNotes.length} 音符`;
    }
  }

  pianoStage.addEventListener('pointerdown', e => {
    const btn = e.target.closest('[data-note]');
    if (!btn) return;
    e.preventDefault();
    triggerPianoKey(btn.dataset.note);
  });

  window.addEventListener('keydown', e => {
    if (e.repeat || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
    if (e.code === 'Space' && !document.getElementById('panel-rhythm').hidden) {
      e.preventDefault();
      handleRhythmTap();
      return;
    }
    const found = Data.PIANO_KEYS.find(k => k.key === e.key.toLowerCase());
    if (found && !document.getElementById('panel-piano').hidden) {
      triggerPianoKey(found.note);
    }
  });

  document.getElementById('btn-rec-toggle').addEventListener('click', e => {
    isRecording = !isRecording;
    e.currentTarget.textContent = isRecording ? '⏹️ 停止录制' : '⏺️ 开始录制弹奏';
    if (UI) UI.showToast(isRecording ? '开始录制！在钢琴上弹奏你的原创旋律吧' : `录制结束，共记录 ${recordedNotes.length} 个音符`);
  });

  function playNoteSequence(notes, bpm, wave) {
    if (!notes || notes.length === 0) return;
    const stepMs = Math.round((60 / (bpm || 105)) * 500);
    notes.forEach((n, idx) => {
      setTimeout(() => {
        if (Audio && typeof Audio.playNote === 'function') {
          Audio.playNote(n.freq, 0.32, wave || currentWave(), 0.15);
        }
      }, idx * stepMs);
    });
  }

  document.getElementById('btn-rec-play').addEventListener('click', () => {
    if (recordedNotes.length === 0) {
      if (UI) UI.showToast('还没有录制音符，先点「开始录制」弹几个键吧！', { type: 'error' });
      return;
    }
    playNoteSequence(recordedNotes, 105, currentWave());
  });

  document.getElementById('btn-rec-save').addEventListener('click', () => {
    const res = game.saveComposition({
      title: `钢琴即兴曲 #${game.saveData.compositions.length + 1}`,
      bpm: 105,
      wave: currentWave(),
      notes: recordedNotes
    });
    if (res.ok) {
      if (UI && res.reward && !res.reward.duplicate) {
        UI.celebrateReward(`🎹 已保存《${res.composition.title}》`, `+${res.reward.addedCoins} 金币`);
      }
      renderSavedSongs();
      refreshHud();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('btn-rec-clear').addEventListener('click', () => {
    recordedNotes = [];
    document.getElementById('rec-count-pill').textContent = '已录 0 音符';
  });

  // ========== 2. 节奏训练 ==========
  function renderRhythmPicker() {
    const pat = Data.RHYTHM_PATTERNS.find(p => p.id === activeRhythmId) || Data.RHYTHM_PATTERNS[0];
    document.getElementById('rhythm-picker').innerHTML = Data.RHYTHM_PATTERNS.map(p => {
      const done = Boolean(game.saveData.rhythmCleared[p.id]);
      return `<button type="button" class="pl-btn pl-btn-sm${p.id === pat.id ? ' is-selected' : ''}" data-rpat="${p.id}">
        ${done ? '✅ ' : ''}${escapeHtml(p.name)}
      </button>`;
    }).join('');
    document.getElementById('rhythm-desc').textContent = pat.desc;
    document.getElementById('beat-lane').innerHTML = pat.beats.map((b, i) => `
      <div class="beat-dot${b ? ' is-target' : ''}" data-beat-idx="${i}">
        <div>第 ${i + 1} 拍</div>
        <small>${b ? '🥁 敲击' : '🤫 休止'}</small>
      </div>
    `).join('');
  }

  document.getElementById('rhythm-picker').addEventListener('click', e => {
    const btn = e.target.closest('[data-rpat]');
    if (!btn) return;
    activeRhythmId = btn.dataset.rpat;
    if (rhythmTimer) { clearInterval(rhythmTimer); rhythmTimer = null; }
    renderRhythmPicker();
  });

  function handleRhythmTap() {
    if (rhythmStep < 0) {
      if (Audio) Audio.playNote(180, 0.1, 'triangle', 0.15);
      return;
    }
    const pat = Data.RHYTHM_PATTERNS.find(p => p.id === activeRhythmId);
    if (!pat || rhythmStep >= pat.beats.length) return;
    rhythmHits[rhythmStep] = true;
    const dot = document.querySelector(`[data-beat-idx="${rhythmStep}"]`);
    const shouldHit = Boolean(pat.beats[rhythmStep]);
    if (Audio) Audio.playNote(shouldHit ? 520 : 190, 0.1, 'triangle', 0.16);
    if (dot) dot.classList.add(shouldHit ? 'is-hit' : 'is-miss');
  }

  document.getElementById('btn-rhythm-tap').addEventListener('pointerdown', e => {
    e.preventDefault();
    handleRhythmTap();
  });

  document.getElementById('btn-rhythm-start').addEventListener('click', () => {
    const pat = Data.RHYTHM_PATTERNS.find(p => p.id === activeRhythmId);
    if (!pat) return;
    if (rhythmTimer) clearInterval(rhythmTimer);
    renderRhythmPicker();
    rhythmStep = -1;
    rhythmHits = Array(pat.beats.length).fill(false);
    document.getElementById('rhythm-fb').textContent = '节拍开始！跟着紫色高亮框敲击亮起的拍点！';
    const intervalMs = Math.round((60 / pat.bpm) * 1000);

    rhythmTimer = setInterval(() => {
      rhythmStep += 1;
      document.querySelectorAll('.beat-dot').forEach(d => d.classList.remove('is-current'));
      if (rhythmStep >= pat.beats.length) {
        clearInterval(rhythmTimer);
        rhythmTimer = null;
        let correctCount = 0;
        pat.beats.forEach((expected, idx) => {
          if (Boolean(expected) === Boolean(rhythmHits[idx])) correctCount += 1;
        });
        const acc = Math.round((correctCount / pat.beats.length) * 100);
        const res = game.completeRhythmExercise(pat.id, acc);
        const fb = document.getElementById('rhythm-fb');
        fb.textContent = res.passed
          ? `🎉 节奏准确度 ${acc}%！练习通过！`
          : `本次准确度 ${acc}%（达到 60% 即通关），再来练一次吧！`;
        if (res.passed && UI && res.reward && !res.reward.duplicate) {
          UI.celebrateReward(`🥁 节奏通关：${pat.name}`, `+${res.reward.addedCoins} 金币`);
        }
        rhythmStep = -1;
        renderRhythmPicker();
        refreshHud();
        return;
      }
      const dot = document.querySelector(`[data-beat-idx="${rhythmStep}"]`);
      if (dot) dot.classList.add('is-current');
      if (Audio) Audio.playNote(pat.beats[rhythmStep] ? 880 : 440, 0.06, 'sine', 0.08);
    }, intervalMs);
  });

  // ========== 3. 听音辨音 ==========
  function loadEarQuiz() {
    const q = game.drawEarQuiz(earMode);
    document.getElementById('ear-prompt').textContent = q.prompt;
    document.getElementById('ear-fb').textContent = '';
    document.getElementById('ear-opts').innerHTML = q.options.map((opt, idx) =>
      `<button type="button" class="pl-btn" data-ear-opt="${idx}">${escapeHtml(opt)}</button>`
    ).join('');
  }

  function playCurrentEarSample() {
    const q = game.currentEarQuiz;
    if (!q) return;
    q.notes.forEach((n, idx) => {
      setTimeout(() => playSynthNote(n, 0.45, 'triangle'), idx * 520);
    });
  }

  document.querySelectorAll('[data-ear-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      earMode = btn.dataset.earMode;
      document.querySelectorAll('[data-ear-mode]').forEach(b => b.classList.toggle('is-selected', b === btn));
      loadEarQuiz();
    });
  });

  document.getElementById('btn-ear-play').addEventListener('click', playCurrentEarSample);
  document.getElementById('ear-opts').addEventListener('click', e => {
    const btn = e.target.closest('[data-ear-opt]');
    if (!btn) return;
    const res = game.answerEarQuiz(Number(btn.dataset.earOpt));
    const fb = document.getElementById('ear-fb');
    if (res.correct) {
      if (Audio) Audio.play('correct');
      fb.style.color = '#16766b';
      fb.textContent = `🎉 听对了！正是 ${res.correctText}（奖励 🪙+5 金币）`;
    } else {
      if (Audio) Audio.play('wrong');
      fb.style.color = '#c0392b';
      fb.textContent = `正确答案是 ${res.correctText}，多听几遍就会更敏锐！`;
    }
    refreshHud();
    setTimeout(loadEarQuiz, 900);
  });

  // ========== 4. 自由创作与作品集 ==========
  function renderSeqGrid() {
    const grid = document.getElementById('seq-grid');
    grid.innerHTML = SEQ_NOTES.map((n, r) => `
      <div class="seq-row">
        <span class="seq-label">${n.note} ${n.solfege}</span>
        ${Array.from({ length: 8 }, (_, c) =>
          `<button type="button" class="seq-cell${seqMatrix[r][c] ? ' is-on' : ''}" data-sr="${r}" data-sc="${c}" aria-label="${n.note} 第${c + 1}拍"></button>`
        ).join('')}
      </div>
    `).join('');
  }

  document.getElementById('seq-grid').addEventListener('click', e => {
    const cell = e.target.closest('[data-sr]');
    if (!cell) return;
    const r = Number(cell.dataset.sr);
    const c = Number(cell.dataset.sc);
    seqMatrix[r][c] = !seqMatrix[r][c];
    if (seqMatrix[r][c]) playSynthNote(SEQ_NOTES[r], 0.25);
    renderSeqGrid();
  });

  function collectSeqNotes() {
    const list = [];
    for (let c = 0; c < 8; c++) {
      for (let r = 0; r < SEQ_NOTES.length; r++) {
        if (seqMatrix[r][c]) {
          list.push({ note: SEQ_NOTES[r].note, freq: SEQ_NOTES[r].freq, step: c });
        }
      }
    }
    return list;
  }

  document.getElementById('song-bpm').addEventListener('input', e => {
    document.getElementById('song-bpm-val').textContent = e.target.value;
  });

  document.getElementById('btn-seq-play').addEventListener('click', () => {
    const bpm = Number(document.getElementById('song-bpm').value) || 105;
    const stepMs = Math.round((60 / bpm) * 500);
    for (let c = 0; c < 8; c++) {
      setTimeout(() => {
        document.querySelectorAll('.seq-cell.is-playing').forEach(el => el.classList.remove('is-playing'));
        document.querySelectorAll(`[data-sc="${c}"]`).forEach(el => el.classList.add('is-playing'));
        for (let r = 0; r < SEQ_NOTES.length; r++) {
          if (seqMatrix[r][c]) playSynthNote(SEQ_NOTES[r], 0.3);
        }
        if (c === 7) {
          setTimeout(() => document.querySelectorAll('.seq-cell.is-playing').forEach(el => el.classList.remove('is-playing')), stepMs);
        }
      }, c * stepMs);
    }
  });

  document.getElementById('btn-seq-save').addEventListener('click', () => {
    const notes = collectSeqNotes();
    const res = game.saveComposition({
      title: document.getElementById('song-title-input').value,
      bpm: Number(document.getElementById('song-bpm').value) || 105,
      wave: currentWave(),
      notes
    });
    if (res.ok) {
      if (UI && res.reward && !res.reward.duplicate) {
        UI.celebrateReward(`🎼 保存原创乐曲《${res.composition.title}》`, `+${res.reward.addedCoins} 金币`);
      } else if (UI) {
        UI.showToast(`💾 已保存《${res.composition.title}》`);
      }
      renderSavedSongs();
      refreshHud();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('btn-seq-clear').addEventListener('click', () => {
    seqMatrix = SEQ_NOTES.map(() => Array(8).fill(false));
    renderSeqGrid();
  });

  function renderSavedSongs() {
    const listEl = document.getElementById('song-list');
    if (game.saveData.compositions.length === 0) {
      listEl.innerHTML = '<div style="font-size:12px;color:var(--pl-muted);padding:8px">还没有保存作品，点上方「💾 保存作品」留住你的灵感吧！</div>';
      return;
    }
    listEl.innerHTML = game.saveData.compositions.map(s => `
      <div class="song-item">
        <div>
          <strong>🎵 ${escapeHtml(s.title)}</strong>
          <div style="font-size:11px;color:var(--pl-muted)">${s.notes.length} 个音符 · ${s.bpm} BPM</div>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" class="pl-btn pl-btn-sm pl-btn-mint" data-play-song="${escapeHtml(s.id)}">▶️ 回放</button>
          <button type="button" class="pl-btn pl-btn-sm pl-btn-coral" data-del-song="${escapeHtml(s.id)}">删除</button>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('song-list').addEventListener('click', e => {
    const playBtn = e.target.closest('[data-play-song]');
    if (playBtn) {
      const song = game.saveData.compositions.find(s => s.id === playBtn.dataset.playSong);
      if (song) playNoteSequence(song.notes, song.bpm, song.wave);
      return;
    }
    const delBtn = e.target.closest('[data-del-song]');
    if (delBtn) {
      game.deleteComposition(delBtn.dataset.delSong);
      renderSavedSongs();
      refreshHud();
    }
  });

  refreshHud();
  renderRhythmPicker();
  loadEarQuiz();
  renderSeqGrid();
  renderSavedSongs();
})();
