/* PlayLearn · 《单词大战》界面交互与语音朗读 */
(function () {
  const EngineCtor = window.WordDuelEngine;
  const Questions = window.PlayLearnQuestions;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const storage = window.localStorage;

  const AI_RIVALS = [
    { id: 1, name: '迷糊史莱姆', avatar: '🟢', title: '第 1 关' },
    { id: 2, name: '机灵狐狸学者', avatar: '🦊', title: '第 2 关' },
    { id: 3, name: '闪电鹦鹉骑士', avatar: '🦜', title: '第 3 关' },
    { id: 4, name: '冰霜猫头鹰法师', avatar: '🦉', title: '第 4 关' },
    { id: 5, name: '词王星辰巨龙', avatar: '🐉', title: '终极 Boss' }
  ];

  const engine = new EngineCtor({ storage });
  let selectedMode = 'solo';
  let selectedRange = 'all';
  let selectedStage = 1;
  let aiTimer = null;

  // 根据当前启用的年级题库包自动推荐词库范围
  if (Profile && Questions && typeof Questions.inferGradeFromPacks === 'function') {
    const g = Questions.inferGradeFromPacks(Profile.getEnabledPacks(storage));
    if (g <= 2) selectedRange = 'g12';
    else if (g <= 4) selectedRange = 'g34';
    else selectedRange = 'g56';
  }

  const screenSetup = document.getElementById('screen-setup');
  const screenBattle = document.getElementById('screen-battle');
  const screenEnd = document.getElementById('screen-end');
  const btnBackSetup = document.getElementById('btn-back-setup');
  const modeDescEl = document.getElementById('mode-desc');
  const soloStageBox = document.getElementById('solo-stage-box');
  const pkOptionsBox = document.getElementById('pk-options-box');
  const stageGridEl = document.getElementById('stage-grid');

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));

  function speakEnglish(text) {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
    if (Audio && Audio.isMuted(storage)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function clearAiTimer() {
    if (aiTimer) {
      clearInterval(aiTimer);
      aiTimer = null;
    }
  }

  function showScreen(name) {
    screenSetup.hidden = name !== 'setup';
    screenBattle.hidden = name !== 'battle';
    screenEnd.hidden = name !== 'end';
    btnBackSetup.hidden = name === 'setup';
  }

  function renderSetup() {
    document.querySelectorAll('.mode-tab').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.mode === selectedMode);
    });
    document.querySelectorAll('#range-pills .pill').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.range === selectedRange);
    });
    soloStageBox.hidden = selectedMode !== 'solo';
    pkOptionsBox.hidden = selectedMode !== 'pk';
    modeDescEl.textContent = selectedMode === 'solo'
      ? '挑战 5 位单词守护者！连续答对触发暴击，蓄满能量释放 ⚡ 终极雷电！'
      : '亲子双人同屏抢答对决！同一道词题先点对就先手出招，12 题决胜负或 KO 对手！';

    selectedStage = Math.min(AI_RIVALS.length, Math.max(1, selectedStage));
    stageGridEl.innerHTML = AI_RIVALS.map(r => {
      const cleared = r.id <= engine.state.bestStageCleared;
      const cls = ['stage-btn', r.id === selectedStage ? 'is-selected' : '', cleared ? 'is-cleared' : ''].join(' ');
      return `
        <button type="button" class="${cls}" data-stage="${r.id}">
          <span class="s-emo">${r.avatar}</span>
          <strong>${r.name}</strong>
          <small>${cleared ? '✅ 已通关' : r.title}</small>
        </button>
      `;
    }).join('');
  }

  function flashDamage(side, text) {
    const fighterEl = document.getElementById(side === 'p1' ? 'fighter-p1' : 'fighter-p2');
    const floatEl = document.getElementById(side === 'p1' ? 'p1-float' : 'p2-float');
    if (fighterEl) {
      fighterEl.classList.remove('hit-shake');
      void fighterEl.offsetWidth;
      fighterEl.classList.add('hit-shake');
    }
    if (floatEl) {
      floatEl.hidden = false;
      floatEl.textContent = text;
      floatEl.style.animation = 'none';
      void floatEl.offsetWidth;
      floatEl.style.animation = '';
    }
  }

  function renderBattle(autoSpeak) {
    const s = engine.state;
    const q = s.currentQuestion;
    document.getElementById('p1-avatar').textContent = s.p1.avatar;
    document.getElementById('p1-name').textContent = s.p1.name;
    document.getElementById('p1-hp-text').textContent = `${s.p1.hp}`;
    document.getElementById('p1-combo').textContent = s.p1.combo >= 3 ? `🔥 ${s.p1.combo} 连击暴击` : `${s.p1.combo} 连击`;
    document.getElementById('p1-hp-fill').style.width = `${Math.round((s.p1.hp / s.p1.maxHp) * 100)}%`;
    document.getElementById('p1-energy-fill').style.width = `${s.p1.energy}%`;

    document.getElementById('p2-avatar').textContent = s.p2.avatar;
    document.getElementById('p2-name').textContent = s.p2.name;
    document.getElementById('p2-hp-text').textContent = `${s.p2.hp}`;
    document.getElementById('p2-combo').textContent = s.mode === 'pk'
      ? (s.p2.combo >= 3 ? `🔥 ${s.p2.combo} 连击` : `${s.p2.combo} 连击`)
      : s.rival.title;
    document.getElementById('p2-hp-fill').style.width = `${Math.round((s.p2.hp / s.p2.maxHp) * 100)}%`;
    document.getElementById('p2-energy-fill').style.width = `${s.p2.energy}%`;

    document.getElementById('round-badge').textContent = s.mode === 'pk'
      ? `第 ${s.round}/${s.maxPkRounds} 题`
      : `第 ${s.round} 题`;
    const timerBadge = document.getElementById('ai-timer-badge');
    timerBadge.hidden = s.mode !== 'solo';

    if (!q) return;
    document.getElementById('q-theme').textContent = q.tag;
    document.getElementById('q-prompt').textContent = q.prompt;

    const padSolo = document.getElementById('pad-solo');
    const padPk = document.getElementById('pad-pk');
    if (s.mode === 'solo') {
      padSolo.hidden = false;
      padPk.hidden = true;
      padSolo.innerHTML = q.options.map((opt, idx) =>
        `<button type="button" class="duel-opt" data-actor="p1" data-idx="${idx}">${idx + 1}. ${opt}</button>`
      ).join('');
    } else {
      padSolo.hidden = true;
      padPk.hidden = false;
      document.getElementById('pk-p1-label').textContent = s.p1.name;
      document.getElementById('pk-p2-label').textContent = s.p2.name;
      document.getElementById('pk-p1-opts').innerHTML = q.options.map((opt, idx) =>
        `<button type="button" class="duel-opt" data-actor="p1" data-idx="${idx}">${opt}</button>`
      ).join('');
      document.getElementById('pk-p2-opts').innerHTML = q.options.map((opt, idx) =>
        `<button type="button" class="duel-opt" data-actor="p2" data-idx="${idx}">${opt}</button>`
      ).join('');
    }

    if (autoSpeak && (q.qType === 'listen' || q.qType === 'en2zh')) {
      speakEnglish(q.speakText);
    }
  }

  function renderEnd() {
    clearAiTimer();
    const s = engine.state;
    const emojiEl = document.getElementById('end-emoji');
    const titleEl = document.getElementById('end-title');
    const subEl = document.getElementById('end-sub');
    const statsEl = document.getElementById('end-stats');
    const nextBtn = document.getElementById('btn-next-or-rematch');

    if (s.mode === 'solo') {
      if (s.status === 'victory') {
        emojiEl.textContent = '👑';
        titleEl.textContent = '恭喜通关全部 5 关！你是单词大王！';
        subEl.textContent = `你成功击败了终极词王 ${s.rival.name}！`;
        nextBtn.textContent = '⚔️ 从第 1 关再战';
        if (Audio) Audio.play('victory');
      } else if (s.status === 'stage-clear') {
        emojiEl.textContent = '🏆';
        titleEl.textContent = `第 ${s.stage} 关胜利！`;
        subEl.textContent = `成功击败 ${s.rival.name}，下一位守关者正在等你！`;
        nextBtn.textContent = `🚀 挑战第 ${s.stage + 1} 关`;
        if (Audio) Audio.play('victory');
      } else {
        emojiEl.textContent = '💪';
        titleEl.textContent = '惜败！再来一次！';
        subEl.textContent = `${s.rival.name} 这次险胜，答错的词已自动记入错题本！`;
        nextBtn.textContent = `🔄 重战第 ${s.stage} 关`;
        if (Audio) Audio.play('wrong');
      }
      const total = s.p1.correct + s.p1.wrong;
      const acc = total > 0 ? Math.round((s.p1.correct / total) * 100) : 0;
      statsEl.innerHTML = `
        <div class="end-stat"><small>答对词数</small><strong>${s.p1.correct}</strong></div>
        <div class="end-stat"><small>最高连击</small><strong>${s.p1.maxCombo}</strong></div>
        <div class="end-stat"><small>正确率</small><strong>${acc}%</strong></div>
      `;
    } else {
      if (s.winner === 'p1') {
        emojiEl.textContent = '🎉';
        titleEl.textContent = `🔵 ${s.p1.name} 获胜！`;
        subEl.textContent = '反应神速，单词掌握得太扎实啦！';
      } else if (s.winner === 'p2') {
        emojiEl.textContent = '👑';
        titleEl.textContent = `🔴 ${s.p2.name} 获胜！`;
        subEl.textContent = '精彩对决！小朋友要不要立刻发起复仇战？';
      } else {
        emojiEl.textContent = '🤝';
        titleEl.textContent = '旗鼓相当 · 平局！';
        subEl.textContent = '两位单词高手势均力敌！';
      }
      if (Audio) Audio.play('victory');
      nextBtn.textContent = '⚔️ 再来一局亲子 PK';
      statsEl.innerHTML = `
        <div class="end-stat"><small>🔵 ${s.p1.name} 剩余血量</small><strong>${s.p1.hp}</strong></div>
        <div class="end-stat"><small>🔵 ${s.p1.name} 答对</small><strong>${s.p1.correct} 题</strong></div>
        <div class="end-stat"><small>🔴 ${s.p2.name} 剩余血量</small><strong>${s.p2.hp}</strong></div>
        <div class="end-stat"><small>🔴 ${s.p2.name} 答对</small><strong>${s.p2.correct} 题</strong></div>
      `;
    }
    showScreen('end');
  }

  function handleAnswer(actor, idx) {
    const res = engine.submitAnswer(actor, idx);
    if (!res.ok) return;
    const ev = res.event;
    const feedEl = document.getElementById('battle-feed');
    const actorName = actor === 'p2' ? engine.state.p2.name : engine.state.p1.name;

    if (ev.isCorrect) {
      if (Audio) Audio.play(ev.isUltimate ? 'victory' : 'correct');
      const targetSide = actor === 'p2' ? 'p1' : 'p2';
      const label = ev.isUltimate ? `⚡大招 -${ev.damage}` : (ev.isCrit ? `🔥暴击 -${ev.damage}` : `-${ev.damage}`);
      flashDamage(targetSide, label);
      feedEl.textContent = `✅ ${actorName} 抢答成功（${ev.word} = ${ev.zh}），造成 ${ev.damage} 点伤害！`;
    } else {
      if (Audio) Audio.play('wrong');
      flashDamage(actor, `自伤 -${ev.damage}`);
      feedEl.textContent = `❌ ${actorName} 点错了！自身受到 ${ev.damage} 点反伤。`;
    }

    if (res.status !== 'playing') {
      renderBattle(false);
      setTimeout(renderEnd, 380);
    } else {
      renderBattle(ev.isCorrect || engine.state.mode === 'solo');
    }
  }

  function startCurrentMode(stageOverride) {
    clearAiTimer();
    const p1Float = document.getElementById('p1-float');
    const p2Float = document.getElementById('p2-float');
    if (p1Float) p1Float.hidden = true;
    if (p2Float) p2Float.hidden = true;
    const profileMeta = Profile && typeof Profile.listProfiles === 'function'
      ? Profile.listProfiles(storage)
      : null;
    const activeProfile = profileMeta && Array.isArray(profileMeta.profiles)
      ? profileMeta.profiles.find(p => p.id === profileMeta.activeId) || profileMeta.profiles[0]
      : null;
    const p1Name = activeProfile ? activeProfile.name : '小队长';
    const p1Avatar = activeProfile ? activeProfile.avatar : '🧢';

    if (selectedMode === 'solo') {
      const stage = stageOverride || selectedStage;
      selectedStage = stage;
      engine.startSolo({ stage, gradeRange: selectedRange, p1Name, p1Avatar });
      document.getElementById('battle-feed').textContent = `⚔️ ${engine.state.rival.name} 登场！快速答题击败对手！`;
      showScreen('battle');
      renderBattle(true);
      aiTimer = setInterval(() => {
        const aiRes = engine.triggerAiAttack();
        if (!aiRes.ok) return;
        if (Audio) Audio.play('wrong');
        flashDamage('p1', `-${aiRes.event.damage}`);
        document.getElementById('battle-feed').textContent = `💥 ${engine.state.rival.name} 发动反击，造成 ${aiRes.event.damage} 点伤害！`;
        if (aiRes.status !== 'playing') {
          renderBattle(false);
          setTimeout(renderEnd, 350);
        } else {
          renderBattle(false);
        }
      }, engine.state.rival.intervalMs);
    } else {
      const handicap = document.getElementById('pk-handicap').checked;
      engine.startPk({ gradeRange: selectedRange, handicapForKid: handicap, p1Name, p1Avatar, p2Name: '家长' });
      document.getElementById('battle-feed').textContent = '⚔️ 亲子同屏抢答开始！谁先点对就先攻击对方！';
      showScreen('battle');
      renderBattle(true);
    }
  }

  // 事件绑定
  document.querySelectorAll('.mode-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.mode;
      if (Audio) Audio.play('click');
      renderSetup();
    });
  });

  document.getElementById('range-pills').addEventListener('click', e => {
    const btn = e.target.closest('[data-range]');
    if (!btn) return;
    selectedRange = btn.dataset.range;
    if (Audio) Audio.play('click');
    renderSetup();
  });

  stageGridEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-stage]');
    if (!btn) return;
    selectedStage = Number(btn.dataset.stage) || 1;
    if (Audio) Audio.play('click');
    renderSetup();
  });

  document.getElementById('btn-start-duel').addEventListener('click', () => startCurrentMode());
  document.getElementById('btn-speak').addEventListener('click', () => {
    if (engine.state.currentQuestion) speakEnglish(engine.state.currentQuestion.speakText);
  });

  document.getElementById('screen-battle').addEventListener('click', e => {
    const btn = e.target.closest('.duel-opt');
    if (!btn) return;
    handleAnswer(btn.dataset.actor, Number(btn.dataset.idx));
  });

  btnBackSetup.addEventListener('click', () => {
    clearAiTimer();
    renderSetup();
    showScreen('setup');
  });

  document.getElementById('btn-end-setup').addEventListener('click', () => {
    clearAiTimer();
    renderSetup();
    showScreen('setup');
  });

  document.getElementById('btn-next-or-rematch').addEventListener('click', () => {
    if (engine.state.mode === 'solo') {
      if (engine.state.status === 'stage-clear') {
        startCurrentMode(engine.state.stage + 1);
      } else if (engine.state.status === 'victory') {
        startCurrentMode(1);
      } else {
        startCurrentMode(engine.state.stage);
      }
    } else {
      startCurrentMode();
    }
  });

  // 键盘快捷键：蓝方 1-4，红方 7/8/9/0
  window.addEventListener('keydown', e => {
    if (engine.state.status !== 'playing') return;
    const p1Keys = { '1': 0, '2': 1, '3': 2, '4': 3 };
    const p2Keys = { '7': 0, '8': 1, '9': 2, '0': 3 };
    if (e.key in p1Keys) {
      e.preventDefault();
      handleAnswer('p1', p1Keys[e.key]);
    } else if (engine.state.mode === 'pk' && e.key in p2Keys) {
      e.preventDefault();
      handleAnswer('p2', p2Keys[e.key]);
    }
  });

  renderSetup();
  showScreen('setup');
})();
