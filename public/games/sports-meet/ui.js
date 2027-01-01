/* PlayLearn V6.6 · 亲子运动会双人触控+键盘交互渲染器 */
(function () {
  const Engine = window.SportsMeetEngine;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const storage = window.localStorage;

  if (!Engine) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const canvas = document.getElementById('sports-canvas');
  const ctx = canvas.getContext('2d');
  let activeSport = 'soccer';
  const keys = new Set();

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function refreshHud() {
    const prof = Profile ? Profile.loadProfile(storage) : null;
    document.getElementById('hud-coins').textContent = `🪙 ${(prof && prof.islandHome && prof.islandHome.coins) || 0}`;
    document.getElementById('hud-medals').textContent = `🏅 奖牌 ${game.saveData.medals.length}/4`;
    document.getElementById('btn-mode-toggle').textContent = game.mode === '2p' ? '👥 双人同屏' : '🤖 单人 vs AI';
  }

  function renderControlsForSport() {
    const p1 = document.getElementById('p1-btns');
    const p2 = document.getElementById('p2-btns');
    if (activeSport === 'soccer') {
      document.getElementById('sport-title').textContent = '⚽ 足球点球大战（5 轮对决）';
      document.getElementById('sport-hint').textContent = game.soccer.lastResult;
      document.getElementById('score-pill').textContent = `射门 ${game.soccer.p1Score} : ${game.soccer.p2Score} 守门 (第${game.soccer.round}/5轮)`;
      p1.innerHTML = `<button type="button" class="pl-btn pl-btn-primary" id="btn-kick-left">↙ 左角射门</button>
        <button type="button" class="pl-btn pl-btn-primary" id="btn-kick-now">⚽ 立即射门 (空格)</button>
        <button type="button" class="pl-btn pl-btn-primary" id="btn-kick-right">↘ 右角射门</button>`;
      p2.innerHTML = `<button type="button" class="pl-btn" id="btn-kp-left">⬅️ 门将左扑 (←)</button>
        <button type="button" class="pl-btn" id="btn-kp-right">➡️ 门将右扑 (→)</button>`;
      p1.querySelector('#btn-kick-left').addEventListener('click', () => { game.kickSoccer(285); if (Audio) Audio.play('kick'); });
      p1.querySelector('#btn-kick-now').addEventListener('click', () => { game.kickSoccer(); if (Audio) Audio.play('kick'); });
      p1.querySelector('#btn-kick-right').addEventListener('click', () => { game.kickSoccer(555); if (Audio) Audio.play('kick'); });
      p2.querySelector('#btn-kp-left').addEventListener('click', () => game.moveKeeper(-55));
      p2.querySelector('#btn-kp-right').addEventListener('click', () => game.moveKeeper(55));
    } else if (activeSport === 'basketball') {
      document.getElementById('sport-title').textContent = '🏀 篮球抛物线投篮赛';
      document.getElementById('sport-hint').textContent = game.basketball.lastResult;
      document.getElementById('score-pill').textContent = `P1 ${game.basketball.p1Score} : ${game.basketball.p2Score} P2 (余 ${game.basketball.shotsLeft} 球)`;
      p1.innerHTML = `<button type="button" class="pl-btn pl-btn-primary" id="btn-b-p1">🏀 蓝方 P1 投篮 (空格/W)</button>`;
      p2.innerHTML = `<button type="button" class="pl-btn pl-btn-primary" id="btn-b-p2">🏀 橙方 P2 投篮 (回车/↑)</button>`;
      p1.querySelector('#btn-b-p1').addEventListener('click', () => { game.shootBasketball('p1'); if (Audio) Audio.play('kick'); });
      p2.querySelector('#btn-b-p2').addEventListener('click', () => { game.shootBasketball('p2'); if (Audio) Audio.play('kick'); });
    } else if (activeSport === 'pingpong') {
      document.getElementById('sport-title').textContent = '🏓 乒乓球双人对战（7 分制）';
      document.getElementById('sport-hint').textContent = game.pingpong.lastResult;
      document.getElementById('score-pill').textContent = `P1 ${game.pingpong.p1Score} : ${game.pingpong.p2Score} P2`;
      p1.innerHTML = `<button type="button" class="pl-btn" id="pp-p1-up">⬆️ 上移 (W)</button><button type="button" class="pl-btn" id="pp-p1-dn">⬇️ 下移 (S)</button>`;
      p2.innerHTML = `<button type="button" class="pl-btn" id="pp-p2-up">⬆️ 上移 (↑)</button><button type="button" class="pl-btn" id="pp-p2-dn">⬇️ 下移 (↓)</button>`;
      p1.querySelector('#pp-p1-up').addEventListener('click', () => game.movePaddle('p1', -40));
      p1.querySelector('#pp-p1-dn').addEventListener('click', () => game.movePaddle('p1', 40));
      p2.querySelector('#pp-p2-up').addEventListener('click', () => game.movePaddle('p2', -40));
      p2.querySelector('#pp-p2-dn').addEventListener('click', () => game.movePaddle('p2', 40));
    }
  }

  function renderRelay() {
    const r = game.relay;
    const pct1 = Math.round((r.p1.dist / r.targetDist) * 100);
    const pct2 = Math.round((r.p2.dist / r.targetDist) * 100);
    document.getElementById('relay-tracks').innerHTML = `
      <div class="lane">🔵 蓝方 P1（第 ${Math.min(4, Math.floor(r.p1.dist / 100) + 1)} 棒 · ${r.p1.dist}/400m）${r.winner === 'p1' ? '🏆 冠军！' : ''}
        <div class="lane-bar"><div class="lane-fill p1" style="width:${pct1}%"></div></div>
      </div>
      <div class="lane">🟠 橙方 P2（第 ${Math.min(4, Math.floor(r.p2.dist / 100) + 1)} 棒 · ${r.p2.dist}/400m）${r.winner === 'p2' ? '🏆 冠军！' : ''}
        <div class="lane-bar"><div class="lane-fill p2" style="width:${pct2}%"></div></div>
      </div>
    `;

    const drawSide = (sideKey, label, sideObj) => `
      <strong>${label}（连对 ${sideObj.streak}）</strong>
      <div style="font-weight:900;font-size:15px">${esc(sideObj.question.prompt)}</div>
      <div class="relay-opts">
        ${sideObj.question.options.map((o, i) => `<button type="button" class="pl-btn pl-btn-sm" data-rside="${sideKey}" data-ropt="${i}" ${r.winner ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
      </div>
    `;
    document.getElementById('relay-p1-box').innerHTML = drawSide('p1', '🔵 蓝方 P1（独立出题）', r.p1);
    document.getElementById('relay-p2-box').innerHTML = drawSide('p2', '🟠 橙方 P2（独立出题）', r.p2);
  }

  document.getElementById('relay-panel').addEventListener('click', e => {
    const btn = e.target.closest('[data-rside]');
    if (!btn) return;
    const res = game.answerRelay(btn.dataset.rside, Number(btn.dataset.ropt));
    if (Audio) Audio.play(res.winner ? 'victory' : (res.isCorrect ? 'boost' : 'wrong'));
    if (res.winner && UI) UI.celebrateReward(`知识接力冠军：${res.winner === 'p1' ? '蓝方 P1' : '橙方 P2'}！`, '已颁发接力奖牌');
    renderRelay();
    refreshHud();
  });

  function drawArenaCanvas() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (activeSport === 'soccer') {
      const s = game.soccer;
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, w, h);
      // 球门框
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(230, 50, 380, 90);
      // 瞄准标线
      if (s.phase === 'aim') {
        ctx.strokeStyle = '#ffce53';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(420, 350);
        ctx.lineTo(s.aimX, 100);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // 门将
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#202b4c';
      ctx.lineWidth = 3;
      ctx.fillRect(s.keeperX - 36, 98, 72, 24);
      ctx.strokeRect(s.keeperX - 36, 98, 72, 24);
      ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🧤', s.keeperX, 117);
      // 足球
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (activeSport === 'basketball') {
      const b = game.basketball;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 360, w, 60);
      // 中心篮板与篮筐
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#202b4c';
      ctx.lineWidth = 3;
      ctx.fillRect(380, 92, 80, 54);
      ctx.strokeRect(380, 92, 80, 54);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(392, 145); ctx.lineTo(448, 145); ctx.stroke();

      // 蓝方与橙方力度条
      const drawMeter = (x, val, color, label) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x, 120, 22, 180);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(x, 120 + 180 * 0.25, 22, 180 * 0.28);
        const hFill = (val / 100) * 180;
        ctx.fillStyle = color;
        ctx.fillRect(x, 300 - hFill, 22, hFill);
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 120, 22, 180);
        ctx.fillStyle = '#202b4c';
        ctx.font = '800 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x + 11, 112);
      };
      drawMeter(36, b.p1Power, '#3b82f6', 'P1力度');
      drawMeter(782, b.p2Power, '#f97316', 'P2力度');

      // 飞行中的篮球
      for (const ball of b.balls) {
        ctx.fillStyle = ball.player === 'p1' ? '#f97316' : '#ea580c';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (activeSport === 'pingpong') {
      const p = game.pingpong;
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(w / 2, 14); ctx.lineTo(w / 2, h - 14); ctx.stroke();
      ctx.setLineDash([]);

      // 左右球拍
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(46, p.p1Y - p.paddleH / 2, 16, p.paddleH);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(778, p.p2Y - p.paddleH / 2, 16, p.paddleH);

      // 乒乓球
      ctx.fillStyle = '#ffce53';
      ctx.beginPath();
      ctx.arc(p.ball.x, p.ball.y, p.ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#202b4c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // 多指触控直接拖动乒乓球拍（左半屏 P1，右半屏 P2）
  const activeTouches = new Map();
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    if (activeSport === 'pingpong') {
      const side = x < canvas.width / 2 ? 'p1' : 'p2';
      activeTouches.set(e.pointerId, side);
      game.movePaddle(side, y, true);
    } else if (activeSport === 'soccer' && game.soccer.phase === 'aim') {
      game.kickSoccer(x);
      if (Audio) Audio.play('kick');
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (activeSport !== 'pingpong') return;
    const side = activeTouches.get(e.pointerId);
    if (!side) return;
    const rect = canvas.getBoundingClientRect();
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    game.movePaddle(side, y, true);
  });
  canvas.addEventListener('pointerup', e => activeTouches.delete(e.pointerId));
  canvas.addEventListener('pointercancel', e => activeTouches.delete(e.pointerId));

  document.getElementById('sports-tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-sport]');
    if (!btn) return;
    activeSport = btn.dataset.sport;
    document.querySelectorAll('#sports-tabs .pl-tab').forEach(b => b.classList.toggle('is-active', b === btn));
    document.getElementById('arena-panel').hidden = activeSport === 'relay';
    document.getElementById('relay-panel').hidden = activeSport !== 'relay';
    if (Audio) Audio.play('whistle');
    if (activeSport === 'relay') renderRelay();
    else renderControlsForSport();
  });

  document.getElementById('btn-mode-toggle').addEventListener('click', () => {
    game.mode = game.mode === '2p' ? 'ai' : '2p';
    if (Audio) Audio.play('click');
    refreshHud();
  });

  document.getElementById('btn-sport-reset').addEventListener('click', () => {
    if (activeSport === 'soccer') game.resetSoccer();
    else if (activeSport === 'basketball') game.resetBasketball();
    else if (activeSport === 'pingpong') game.resetPingPong();
    if (Audio) Audio.play('whistle');
    renderControlsForSport();
  });

  document.getElementById('btn-relay-reset').addEventListener('click', () => {
    game.resetRelay();
    if (Audio) Audio.play('whistle');
    renderRelay();
  });

  window.addEventListener('keydown', e => {
    keys.add(e.code);
    if (activeSport === 'soccer' && e.code === 'Space') { e.preventDefault(); game.kickSoccer(); if (Audio) Audio.play('kick'); }
    if (activeSport === 'basketball') {
      if (e.code === 'Space' || e.code === 'KeyW') { e.preventDefault(); game.shootBasketball('p1'); if (Audio) Audio.play('kick'); }
      if (e.code === 'Enter' || e.code === 'ArrowUp') { e.preventDefault(); game.shootBasketball('p2'); if (Audio) Audio.play('kick'); }
    }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  let hudTimer = 0;
  const loop = Polish.createSmartLoop({
    maxFps: 60,
    onUpdate(dt) {
      if (activeSport === 'relay') return false;
      if (activeSport === 'soccer') {
        if (keys.has('ArrowLeft')) game.moveKeeper(-280 * dt);
        if (keys.has('ArrowRight')) game.moveKeeper(280 * dt);
        const ev = game.stepSoccer(dt);
        if (ev) {
          if (Audio) Audio.play(ev === 'goal' ? 'goal' : 'hit');
          renderControlsForSport();
          refreshHud();
        }
      } else if (activeSport === 'basketball') {
        const ev = game.stepBasketball(dt);
        if (ev === 'score' && Audio) Audio.play('goal');
      } else if (activeSport === 'pingpong') {
        if (keys.has('KeyW')) game.movePaddle('p1', -320 * dt);
        if (keys.has('KeyS')) game.movePaddle('p1', 320 * dt);
        if (game.mode === '2p') {
          if (keys.has('ArrowUp')) game.movePaddle('p2', -320 * dt);
          if (keys.has('ArrowDown')) game.movePaddle('p2', 320 * dt);
        }
        const ev = game.stepPingPong(dt);
        if (ev === 'hit' && Audio) Audio.play('hit');
        if (ev === 'point') {
          if (Audio) Audio.play('goal');
          renderControlsForSport();
          refreshHud();
        }
      }
      hudTimer += dt;
      if (hudTimer >= 0.3) {
        hudTimer = 0;
        if (activeSport === 'basketball') {
          document.getElementById('score-pill').textContent = `P1 ${game.basketball.p1Score} : ${game.basketball.p2Score} P2 (余 ${game.basketball.shotsLeft} 球)`;
          document.getElementById('sport-hint').textContent = game.basketball.lastResult;
          refreshHud();
        }
      }
      return true;
    },
    onRender() {
      if (activeSport !== 'relay') drawArenaCanvas();
    }
  });

  try {
    const sp = new URLSearchParams(window.location.search);
    const reqMode = sp.get('mode');
    if (reqMode === '2p' || reqMode === 'ai') game.mode = reqMode;
    const reqSport = sp.get('sport');
    if (['soccer', 'basketball', 'pingpong', 'relay'].includes(reqSport)) {
      const tab = document.querySelector(`#sports-tabs [data-sport="${reqSport}"]`);
      if (tab) tab.click();
    }
  } catch (_) {}
  refreshHud();
  renderControlsForSport();
  loop.start();
})();
