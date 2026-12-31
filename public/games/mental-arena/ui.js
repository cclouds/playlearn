/* PlayLearn V5.5 · 口算竞技场 UI（极速心算 / 竖式计算 / 每日挑战 / 亲子 PK） */
(function () {
  const Engine = window.MentalArenaEngine;
  const Data = window.MentalArenaData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const QuizUI = window.PlayLearnQuizUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('mental-arena', '口算竞技场', 'games/mental-arena/');

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function shuffleOpts(answer) {
    const set = new Set([answer]);
    const deltas = [-10, -2, -1, 1, 2, 3, 5, 10];
    while (set.size < 4) {
      const d = deltas[Math.floor(Math.random() * deltas.length)];
      const cand = Math.max(0, answer + d);
      set.add(cand);
    }
    return Array.from(set).sort(() => Math.random() - 0.5);
  }

  function refreshHud() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-best').textContent =
      `极速最高 ${game.saveData.bestSpeedScore} 分 · 竖式 ${game.saveData.verticalSolved} 题`;
  }

  // Tab switch
  document.querySelectorAll('[data-ma-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.maTab;
      document.querySelectorAll('[data-ma-tab]').forEach(b => b.classList.toggle('is-active', b === btn));
      ['speed', 'vertical', 'daily', 'pk'].forEach(t => {
        document.getElementById(`panel-${t}`).hidden = t !== tab;
      });
      if (Audio) Audio.play('click');
    });
  });

  // ========== 1. 极速心算 ==========
  let speedRunning = false;
  let speedTime = 60;
  let speedScore = 0;
  let speedCombo = 0;
  let speedMaxCombo = 0;
  let speedCorrect = 0;
  let speedProb = null;
  let speedQuestionTimer = null;
  let speedTimerId = null;

  const speedInput = document.getElementById('speed-input');
  const speedFb = document.getElementById('speed-fb');

  // Build numpad
  const keys = ['7', '8', '9', '⌫', '4', '5', '6', '清空', '1', '2', '3', '0'];
  document.getElementById('speed-numpad').innerHTML = keys.map(k =>
    `<button type="button" class="num-key" data-nk="${k}">${k}</button>`
  ).join('');

  document.getElementById('speed-numpad').addEventListener('click', e => {
    const btn = e.target.closest('[data-nk]');
    if (!btn) return;
    const k = btn.dataset.nk;
    if (k === '⌫') speedInput.value = speedInput.value.slice(0, -1);
    else if (k === '清空') speedInput.value = '';
    else speedInput.value += k;
    speedInput.focus();
  });

  function nextSpeedProblem() {
    if (speedQuestionTimer) speedQuestionTimer.dispose();
    const grade = Number(document.getElementById('speed-grade').value) || 3;
    speedProb = game.generateAdaptiveProblem(grade);
    speedQuestionTimer = QuizUI && QuizUI.createQuestionTimer ? QuizUI.createQuestionTimer() : null;
    document.getElementById('speed-expr').textContent = `${speedProb.expr} = ?`;
    speedInput.value = '';
    speedInput.focus();
  }

  function endSpeedSession() {
    speedRunning = false;
    if (speedQuestionTimer) { speedQuestionTimer.dispose(); speedQuestionTimer = null; }
    if (speedTimerId) { clearInterval(speedTimerId); speedTimerId = null; }
    const res = game.finishSpeedSession(speedScore, speedMaxCombo, speedCorrect);
    document.getElementById('speed-expr').textContent = `⏱️ 时间到！最终得分 ${speedScore} 分（答对 ${speedCorrect} 题）`;
    speedFb.textContent = `🏆 获得 🪙+${res.coins} 金币！历史最高 ${res.bestSpeedScore} 分`;
    if (UI) UI.celebrateReward('⚡ 极速心算完成！', `得分 ${speedScore} · +${res.coins} 金币`);
    refreshHud();
  }

  document.getElementById('speed-start-btn').addEventListener('click', () => {
    if (speedTimerId) clearInterval(speedTimerId);
    speedRunning = true;
    speedTime = 60;
    speedScore = 0;
    speedCombo = 0;
    speedMaxCombo = 0;
    speedCorrect = 0;
    document.getElementById('speed-timer').textContent = '⏱️ 60s';
    document.getElementById('speed-score').textContent = '🏆 0 分';
    document.getElementById('speed-combo').textContent = '🔥 0 连击';
    speedFb.textContent = '冲刺开始，全力答题！';
    nextSpeedProblem();
    speedTimerId = setInterval(() => {
      if (document.hidden || menuOpen) return;
      speedTime -= 1;
      document.getElementById('speed-timer').textContent = `⏱️ ${speedTime}s`;
      if (speedTime <= 0) endSpeedSession();
    }, 1000);
  });

  function submitSpeedAnswer() {
    if (menuOpen || !speedRunning || !speedProb) return;
    if (!speedInput.value.trim()) return;
    const responseMs = speedQuestionTimer ? speedQuestionTimer.consumeFirstAttemptMs() : null;
    const res = game.recordProblemAnswer(speedProb, speedInput.value, '极速心算', { responseMs });
    if (res.correct) {
      speedCombo += 1;
      speedCorrect += 1;
      if (speedCombo > speedMaxCombo) speedMaxCombo = speedCombo;
      const gain = 10 + Math.min(20, (speedCombo - 1) * 5);
      speedScore += gain;
      if (Audio) Audio.play('correct');
      speedFb.style.color = '#16766b';
      speedFb.textContent = `✅ 正确！+${gain} 分（${speedCombo} 连击）`;
    } else {
      speedCombo = 0;
      if (Audio) Audio.play('wrong');
      speedFb.style.color = '#c0392b';
      speedFb.textContent = `❌ 正确答案是 ${res.expected}（已记入错题本）`;
    }
    document.getElementById('speed-score').textContent = `🏆 ${speedScore} 分`;
    document.getElementById('speed-combo').textContent = `🔥 ${speedCombo} 连击`;
    refreshHud();
    nextSpeedProblem();
  }

  document.getElementById('speed-submit-btn').addEventListener('click', submitSpeedAnswer);
  speedInput.addEventListener('keydown', e => { if (e.key === 'Enter') submitSpeedAnswer(); });

  // ========== 2. 竖式计算 ==========
  let vertOp = 'add';
  let vertProb = null;

  function loadVerticalProblem() {
    vertProb = Data.generateVerticalProblem(vertOp);
    const cols = Math.max(String(vertProb.a).length, String(vertProb.b).length, vertProb.ansDigits.length);
    const padDigits = n => String(n).padStart(cols, ' ').split('');
    const rowA = padDigits(vertProb.a);
    const rowB = padDigits(vertProb.b);

    const board = document.getElementById('vertical-board');
    board.innerHTML = `
      <div class="v-row" aria-label="进位或退位标记">
        <span class="v-cell" style="font-size:12px;color:var(--pl-muted)">进/借</span>
        ${Array.from({ length: cols }, (_, i) => `<input class="v-carry" maxlength="1" aria-label="第${i + 1}位进退位标记" placeholder="·">`).join('')}
      </div>
      <div class="v-row">
        <span class="v-cell"></span>
        ${rowA.map(d => `<span class="v-cell">${d}</span>`).join('')}
      </div>
      <div class="v-row">
        <span class="v-cell" style="color:#6651ce">${vertProb.symbol}</span>
        ${rowB.map(d => `<span class="v-cell">${d}</span>`).join('')}
      </div>
      <div class="v-divider"></div>
      <div class="v-row" id="vert-ans-row">
        <span class="v-cell">=</span>
        ${vertProb.ansDigits.map((_, i) => `<input class="v-ans-input" type="text" inputmode="numeric" maxlength="1" data-vdigit="${i}" aria-label="结果第${i + 1}位">`).join('')}
      </div>
    `;
    document.getElementById('vert-hint').textContent = `💡 竖式口诀：${vertProb.hint}`;
    document.getElementById('vert-fb').textContent = '';
  }

  document.querySelectorAll('[data-vop]').forEach(btn => {
    btn.addEventListener('click', () => {
      vertOp = btn.dataset.vop;
      document.querySelectorAll('[data-vop]').forEach(b => b.classList.toggle('is-selected', b === btn));
      loadVerticalProblem();
    });
  });
  document.getElementById('vert-next-btn').addEventListener('click', loadVerticalProblem);

  document.getElementById('vert-check-btn').addEventListener('click', () => {
    if (!vertProb) return;
    const inputs = Array.from(document.querySelectorAll('[data-vdigit]'));
    const entered = inputs.map(inp => inp.value.trim());
    if (entered.some(v => v === '')) {
      document.getElementById('vert-fb').textContent = '请把每一位数字都填完再核对哦！';
      return;
    }
    const res = game.checkVerticalProblem(vertProb, entered);
    inputs.forEach((inp, idx) => {
      inp.classList.toggle('is-ok', res.digitResults[idx].ok);
      inp.classList.toggle('is-err', !res.digitResults[idx].ok);
    });
    const fb = document.getElementById('vert-fb');
    if (res.ok) {
      if (Audio) Audio.play('victory');
      fb.style.color = '#16766b';
      fb.textContent = `🎉 竖式完全正确！${vertProb.expr} = ${res.expectedAnswer}，奖励 🪙+8 金币！`;
      refreshHud();
    } else {
      if (Audio) Audio.play('wrong');
      fb.style.color = '#c0392b';
      fb.textContent = `红框数位有误，再检查进位/退位哦！（正确答案：${res.expectedAnswer}）`;
    }
  });

  // ========== 3. 每日挑战 ==========
  let dailyState = null;
  let dailyQuestionTimer = null;
  const dailyInput = document.getElementById('daily-input');
  const dailyFb = document.getElementById('daily-fb');

  function renderDailyHeader() {
    const dk = Data.dateKeyOf();
    const rec = game.saveData.dailyCompleted[dk];
    document.getElementById('daily-title').textContent = `📅 每日口算挑战 · ${dk}${rec ? ' ✅ 今日已完成' : ''}`;
  }

  function showDailyQuestion() {
    if (!dailyState) return;
    if (dailyQuestionTimer) dailyQuestionTimer.dispose();
    const q = dailyState.challenge.items[dailyState.idx];
    dailyQuestionTimer = QuizUI && QuizUI.createQuestionTimer ? QuizUI.createQuestionTimer() : null;
    document.getElementById('daily-prog').textContent = `进度 ${dailyState.idx + 1}/10`;
    document.getElementById('daily-correct').textContent = `答对 ${dailyState.correct}`;
    document.getElementById('daily-expr').textContent = `${q.expr} = ?`;
    dailyInput.value = '';
    dailyInput.focus();
  }

  document.getElementById('daily-start-btn').addEventListener('click', () => {
    const grade = Number(document.getElementById('speed-grade').value) || 3;
    dailyState = {
      challenge: Data.generateDailyChallenge(Data.dateKeyOf(), grade),
      idx: 0,
      correct: 0,
      startedAt: Date.now()
    };
    dailyFb.textContent = '';
    showDailyQuestion();
  });

  function submitDailyAnswer() {
    if (!dailyState) return;
    const q = dailyState.challenge.items[dailyState.idx];
    if (!q || !dailyInput.value.trim()) return;
    const responseMs = dailyQuestionTimer ? dailyQuestionTimer.consumeFirstAttemptMs() : null;
    const res = game.recordProblemAnswer(q, dailyInput.value, '每日口算挑战', { responseMs });
    if (res.correct) {
      dailyState.correct += 1;
      if (Audio) Audio.play('correct');
      dailyFb.style.color = '#16766b';
      dailyFb.textContent = '✅ 回答正确！';
    } else {
      if (Audio) Audio.play('wrong');
      dailyFb.style.color = '#c0392b';
      dailyFb.textContent = `💡 正确答案是 ${res.expected}`;
    }
    dailyState.idx += 1;
    if (dailyState.idx >= dailyState.challenge.items.length) {
      const sec = Math.max(1, Math.round((Date.now() - dailyState.startedAt) / 1000));
      const done = game.completeDailyChallenge(dailyState.challenge.dateKey, dailyState.correct, 10, sec);
      document.getElementById('daily-expr').textContent = `🏆 今日挑战完成！答对 ${dailyState.correct}/10 题（用时 ${sec}s）`;
      dailyFb.style.color = '#16766b';
      dailyFb.textContent = done.reward && !done.reward.duplicate
        ? `🎉 首通今日挑战奖励 +${done.reward.addedCoins} 金币 & +${done.reward.addedXp} XP！`
        : '今日奖励已领取过，继续刷新你的最佳成绩吧！';
      if (UI && done.reward && !done.reward.duplicate) {
        UI.celebrateReward('📅 每日口算挑战达成！', `+${done.reward.addedCoins} 金币`);
      }
      dailyState = null;
      renderDailyHeader();
      refreshHud();
      return;
    }
    showDailyQuestion();
  }

  document.getElementById('daily-submit-btn').addEventListener('click', submitDailyAnswer);
  dailyInput.addEventListener('keydown', e => { if (e.key === 'Enter') submitDailyAnswer(); });

  // ========== 4. 亲子双年级 PK ==========
  let pkActive = false;
  let pkChildScore = 0;
  let pkParentScore = 0;
  let pkChildProb = null;
  let pkChildTimer = null;
  let menuOpen = false;
  window.PlayLearnShell?.setHandlers({
    onPauseChange(open) {
      menuOpen = open;
      for (const timer of [speedQuestionTimer, dailyQuestionTimer, pkChildTimer]) {
        if (open) timer?.pause();
        else timer?.resume();
      }
    }
  });
  let pkParentProb = null;

  function drawPkSide(side) {
    const grade = Number(document.getElementById(side === 'c' ? 'pk-c-grade' : 'pk-p-grade').value) || 3;
    const prob = side === 'c' ? game.generateAdaptiveProblem(grade) : Data.generateMentalProblem(grade);
    const opts = shuffleOpts(prob.answer);
    if (side === 'c') {
      if (pkChildTimer) pkChildTimer.dispose();
      pkChildProb = prob;
      pkChildTimer = QuizUI && QuizUI.createQuestionTimer ? QuizUI.createQuestionTimer() : null;
    } else {
      pkParentProb = prob;
    }
    document.getElementById(`pk-${side}-expr`).textContent = `${prob.expr} = ?`;
    document.getElementById(`pk-${side}-opts`).innerHTML = opts.map(val =>
      `<button type="button" class="pk-opt-btn" data-pk-side="${side}" data-pk-val="${val}">${val}</button>`
    ).join('');
  }

  function startPk() {
    pkActive = true;
    pkChildScore = 0;
    pkParentScore = 0;
    document.getElementById('pk-c-score').textContent = '0';
    document.getElementById('pk-p-score').textContent = '0';
    document.getElementById('pk-fb').textContent = 'PK 开始！蓝队和橙队各自独立作答，先到 6 分获胜！';
    drawPkSide('c');
    drawPkSide('p');
  }

  document.getElementById('pk-start-btn').addEventListener('click', startPk);
  document.getElementById('panel-pk').addEventListener('click', e => {
    const btn = e.target.closest('[data-pk-side]');
    if (!btn || !pkActive) return;
    const side = btn.dataset.pkSide;
    const val = Number(btn.dataset.pkVal);
    const prob = side === 'c' ? pkChildProb : pkParentProb;
    if (!prob) return;
    const ok = val === prob.answer;
    if (side === 'c') {
      const responseMs = pkChildTimer ? pkChildTimer.consumeFirstAttemptMs() : null;
      game.recordProblemAnswer(prob, val, '亲子口算PK', { responseMs });
      if (ok) pkChildScore += 1;
      document.getElementById('pk-c-score').textContent = String(pkChildScore);
    } else {
      // 家长对手侧绝不写入孩子学习档案或响应耗时
      if (ok) pkParentScore += 1;
      document.getElementById('pk-p-score').textContent = String(pkParentScore);
    }
    if (Audio) Audio.play(ok ? 'correct' : 'wrong');

    if (pkChildScore >= 6 || pkParentScore >= 6) {
      pkActive = false;
      const winTxt = pkChildScore >= 6 ? '🎉 孩子蓝队获胜！' : '👏 家长橙队获胜！';
      const rec = game.recordPkMatch(pkChildScore, pkParentScore);
      document.getElementById('pk-fb').textContent = `${winTxt} 最终比分 ${pkChildScore} : ${pkParentScore} · 奖励 🪙+${rec.coins} 金币！`;
      if (UI) UI.celebrateReward(winTxt, `比分 ${pkChildScore}:${pkParentScore}`);
      refreshHud();
      return;
    }
    drawPkSide(side);
  });

  refreshHud();
  renderDailyHeader();
  loadVerticalProblem();
  startPk();
})();
