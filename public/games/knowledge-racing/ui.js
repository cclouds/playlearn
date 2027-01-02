/* PlayLearn V5.2 · 知识赛车 Canvas 渲染（支持单人/AI/双人分屏视角、漂移火花与主题风光） */
(function () {
  const Engine = window.KnowledgeRacingEngine;
  const Data = window.KnowledgeRacingData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const storage = window.localStorage;

  if (!Engine || !Data) return;
  if (UI && UI.trackCurrentGame) UI.trackCurrentGame('knowledge-racing', '知识赛车', 'games/knowledge-racing/');

  const currLaunch = window.PlayLearnCurriculum
    ? window.PlayLearnCurriculum.resolveCurriculumLaunch(storage, window.location.search, 'knowledge-racing')
    : { active: false };
  const game = new Engine(storage, { curriculumLaunch: currLaunch.active ? currLaunch : null });
  let selectedMode = 'ai';
  let selectedTrackId = 'forest';
  let rafId = null;
  let lastTs = 0;
  let actionKind = null;
  let pausedForAction = false;

  const keysHeld = new Set();
  const touchHeld = new Set();

  const lobbyView = document.getElementById('lobby-view');
  const raceView = document.getElementById('race-view');
  const canvas = document.getElementById('race-canvas');
  const ctx = canvas.getContext('2d');
  const actionDialog = document.getElementById('action-dialog');
  const finishDialog = document.getElementById('finish-dialog');

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function refreshTopHud() {
    const profile = Profile.loadProfile(storage);
    document.getElementById('hud-coins').textContent = `🪙 ${(profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-stats').textContent = `完赛 ${game.saveData.racesFinished} · 冠军 ${game.saveData.wins}`;
  }

  function renderLobby() {
    refreshTopHud();
    const tracks = game.getTrackStatuses();
    if (!tracks.some(t => t.id === selectedTrackId && t.unlocked)) {
      selectedTrackId = tracks[0].id;
    }

    document.getElementById('track-grid').innerHTML = tracks.map(t => `
      <button type="button" class="track-card${t.id === selectedTrackId ? ' is-selected' : ''}${t.unlocked ? '' : ' is-locked'}"
        data-track="${t.id}" ${t.unlocked ? '' : 'disabled'}>
        <strong>${escapeHtml(t.name)} ${t.unlocked ? '✅' : '🔒'}</strong>
        <small style="color:var(--pl-muted)">全长 ${t.length}m · ${t.bestTime ? `最快 ${t.bestTime}s` : '尚无纪录'}</small>
        <small style="color:${t.unlocked ? '#16766b' : '#c04c2b'};font-weight:800">${escapeHtml(t.unlockLabel)}</small>
      </button>
    `).join('');

    document.getElementById('upgrade-list').innerHTML = Data.UPGRADES.map(u => {
      const lvl = game.saveData.upgrades[u.id] || 1;
      const cost = game.getUpgradeCost(u.id);
      return `<div class="upgrade-row">
        <div>
          <strong>${u.icon} ${u.name} Lv.${lvl}/${u.maxLevel}</strong>
          <small>${u.desc}</small>
        </div>
        ${cost !== null
          ? `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-buy-up="${u.id}">升级 🪙${cost}</button>`
          : '<span class="pl-pill pl-pill-mint">已满级</span>'}
      </div>`;
    }).join('');

    document.getElementById('paint-row').innerHTML = Data.PAINTS.map(p => {
      const owned = game.saveData.ownedPaints.includes(p.id);
      const active = game.saveData.equippedPaint === p.id;
      return `<button type="button" class="paint-btn${active ? ' is-active' : ''}" data-paint="${p.id}">
        <span class="paint-swatch" style="background:${p.color}"></span>
        ${escapeHtml(p.name)} ${active ? '✓' : (owned ? '' : `🪙${p.cost}`)}
      </button>`;
    }).join('');
  }

  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('is-active-mode', b === btn));
      if (Audio) Audio.play('click');
    });
  });

  document.getElementById('track-grid').addEventListener('click', e => {
    const card = e.target.closest('[data-track]');
    if (!card || card.disabled) return;
    selectedTrackId = card.dataset.track;
    if (Audio) Audio.play('click');
    renderLobby();
  });

  document.getElementById('upgrade-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-buy-up]');
    if (!btn) return;
    const res = game.buyUpgrade(btn.dataset.buyUp);
    if (res.ok) {
      if (Audio) Audio.play('levelup');
      if (UI) UI.showToast(`改装成功！升级至 Lv.${res.level}`, { type: 'reward', icon: '🔧' });
      renderLobby();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  document.getElementById('paint-row').addEventListener('click', e => {
    const btn = e.target.closest('[data-paint]');
    if (!btn) return;
    const res = game.selectOrBuyPaint(btn.dataset.paint);
    if (res.ok) {
      if (Audio) Audio.play('click');
      if (UI) UI.showToast(`已装备涂装「${res.paint.name}」`, { icon: '🎨' });
      renderLobby();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });

  function renderMathQuiz() {
    const q = game.currentMathQuiz;
    if (!q) return;
    document.getElementById('math-prompt').textContent = q.prompt;
    document.getElementById('math-opts').innerHTML = q.options.map((o, i) =>
      `<button type="button" class="opt-choice" data-math-idx="${i}">${escapeHtml(o)}</button>`
    ).join('');
  }

  function renderViewport(x0, y0, vw, vh, focusRacer) {
    const race = game.race;
    const t = race.track;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, vw, vh);
    ctx.clip();

    const horizonY = y0 + vh * 0.42;
    const sky = ctx.createLinearGradient(x0, y0, x0, horizonY);
    sky.addColorStop(0, t.skyTop);
    sky.addColorStop(1, t.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(x0, y0, vw, horizonY - y0);

    // Space stars or sun
    if (t.theme === 'space') {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 24; i++) {
        const sx = x0 + ((i * 79 + focusRacer.pos * 0.2) % vw);
        const sy = y0 + ((i * 37) % Math.max(20, horizonY - y0 - 12));
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else {
      ctx.fillStyle = '#ffce53';
      ctx.beginPath();
      ctx.arc(x0 + vw * 0.82, y0 + vh * 0.16, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground
    ctx.fillStyle = t.ground;
    ctx.fillRect(x0, horizonY, vw, y0 + vh - horizonY);

    // Pseudo-3D road strips
    const strips = 26;
    const roadBottomH = y0 + vh - horizonY;
    for (let i = 0; i < strips; i++) {
      const f0 = i / strips;
      const f1 = (i + 1) / strips;
      const sy0 = horizonY + Math.pow(f0, 1.55) * roadBottomH;
      const sy1 = horizonY + Math.pow(f1, 1.55) * roadBottomH;
      const worldAhead = (1 - f0) * 140;
      const curveShift = game.getTrackCurveAt(focusRacer.pos + worldAhead) * (1 - f0) * vw * 0.26;
      const cx = x0 + vw * 0.5 + curveShift - focusRacer.lane * f0 * vw * 0.18;
      const halfW0 = vw * (0.06 + f0 * 0.36);
      const halfW1 = vw * (0.06 + f1 * 0.36);

      const stripeIdx = Math.floor((focusRacer.pos + worldAhead) / 26);
      // Kerbs
      ctx.fillStyle = stripeIdx % 2 === 0 ? t.kerbA : t.kerbB;
      ctx.beginPath();
      ctx.moveTo(cx - halfW0 * 1.12, sy0);
      ctx.lineTo(cx + halfW0 * 1.12, sy0);
      ctx.lineTo(cx + halfW1 * 1.12, sy1);
      ctx.lineTo(cx - halfW1 * 1.12, sy1);
      ctx.closePath();
      ctx.fill();

      // Asphalt
      ctx.fillStyle = t.road;
      ctx.beginPath();
      ctx.moveTo(cx - halfW0, sy0);
      ctx.lineTo(cx + halfW0, sy0);
      ctx.lineTo(cx + halfW1, sy1);
      ctx.lineTo(cx - halfW1, sy1);
      ctx.closePath();
      ctx.fill();

      // Center dash
      if (stripeIdx % 2 === 0) {
        ctx.fillStyle = '#ffce53';
        ctx.fillRect(cx - 2, sy0, 4, Math.max(2, sy1 - sy0));
      }

      // Scenery along road
      if (stripeIdx % 3 === 0 && i % 4 === 0) {
        const scSize = 8 + f0 * 24;
        const leftX = cx - halfW0 * 1.38;
        const rightX = cx + halfW0 * 1.38;
        ctx.fillStyle = t.theme === 'desert' ? '#d49a4c' : (t.theme === 'snow' ? '#ffffff' : (t.theme === 'space' ? '#a5d8ff' : '#2c9956'));
        ctx.beginPath();
        ctx.moveTo(leftX, sy0 - scSize);
        ctx.lineTo(leftX - scSize * 0.45, sy0);
        ctx.lineTo(leftX + scSize * 0.45, sy0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(rightX, sy0 - scSize);
        ctx.lineTo(rightX - scSize * 0.45, sy0);
        ctx.lineTo(rightX + scSize * 0.45, sy0);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw hazards ahead
    for (const h of race.hazards) {
      const rel = h.pos - focusRacer.pos;
      if (rel > 4 && rel < 135) {
        const f = 1 - rel / 135;
        const sy = horizonY + Math.pow(f, 1.55) * roadBottomH;
        const curveShift = game.getTrackCurveAt(h.pos) * (1 - f) * vw * 0.26;
        const halfW = vw * (0.06 + f * 0.36);
        const cx = x0 + vw * 0.5 + curveShift - focusRacer.lane * f * vw * 0.18 + h.lane * halfW * 0.85;
        const sz = 8 + f * 22;
        ctx.fillStyle = '#e85d3f';
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, sy - sz);
        ctx.lineTo(cx - sz * 0.65, sy);
        ctx.lineTo(cx + sz * 0.65, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Draw item boxes & shortcuts ahead
    for (const box of race.itemBoxes || []) {
      const rel = box.pos - focusRacer.pos;
      if (!box.takenBy[focusRacer.id] && rel > 4 && rel < 135) {
        const f = 1 - rel / 135;
        const sy = horizonY + Math.pow(f, 1.55) * roadBottomH;
        const curveShift = game.getTrackCurveAt(box.pos) * (1 - f) * vw * 0.26;
        const halfW = vw * (0.06 + f * 0.36);
        const cx = x0 + vw * 0.5 + curveShift - focusRacer.lane * f * vw * 0.18 + box.lane * halfW * 0.82;
        const sz = 10 + f * 20;
        ctx.fillStyle = '#ffce53';
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - sz / 2, sy - sz, sz, sz);
        ctx.strokeRect(cx - sz / 2, sy - sz, sz, sz);
      }
    }
    for (const sc of race.shortcuts || []) {
      const rel = sc.pos - focusRacer.pos;
      if (!sc.usedBy[focusRacer.id] && rel > 4 && rel < 135) {
        const f = 1 - rel / 135;
        const sy = horizonY + Math.pow(f, 1.55) * roadBottomH;
        const curveShift = game.getTrackCurveAt(sc.pos) * (1 - f) * vw * 0.26;
        const halfW = vw * (0.06 + f * 0.36);
        const cx = x0 + vw * 0.5 + curveShift - focusRacer.lane * f * vw * 0.18 + sc.lane * halfW * 0.92;
        const sz = 12 + f * 22;
        ctx.fillStyle = 'rgba(127,228,205,0.85)';
        ctx.beginPath();
        ctx.arc(cx, sy - sz * 0.6, sz * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Ghost car in ghost / solo mode
    if (race.ghostState && focusRacer.id === 'p1') {
      const rel = race.ghostState.pos - focusRacer.pos;
      if (rel > -10 && rel < 135) {
        const f = Math.max(0.05, Math.min(0.95, 1 - rel / 135));
        const sy = horizonY + Math.pow(f, 1.55) * roadBottomH;
        const curveShift = game.getTrackCurveAt(race.ghostState.pos) * (1 - f) * vw * 0.26;
        const halfW = vw * (0.06 + f * 0.36);
        const cx = x0 + vw * 0.5 + curveShift - focusRacer.lane * f * vw * 0.18 + race.ghostState.lane * halfW * 0.82;
        const cw = 18 + f * 38;
        const ch = 12 + f * 22;
        ctx.save();
        ctx.globalAlpha = 0.48;
        ctx.fillStyle = '#a5f3fc';
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - cw / 2, sy - ch, cw, ch, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw other racers ahead
    for (const other of race.racers) {
      if (other.id === focusRacer.id) continue;
      const rel = other.pos - focusRacer.pos;
      if (rel > -10 && rel < 135) {
        const f = Math.max(0.05, Math.min(0.95, 1 - rel / 135));
        const sy = horizonY + Math.pow(f, 1.55) * roadBottomH;
        const curveShift = game.getTrackCurveAt(other.pos) * (1 - f) * vw * 0.26;
        const halfW = vw * (0.06 + f * 0.36);
        const cx = x0 + vw * 0.5 + curveShift - focusRacer.lane * f * vw * 0.18 + other.lane * halfW * 0.82;
        const cw = 18 + f * 38;
        const ch = 12 + f * 22;
        ctx.fillStyle = other.color;
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - cw / 2, sy - ch, cw, ch, 6);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Focus car at bottom
    const carX = x0 + vw * 0.5 + focusRacer.lane * vw * 0.24;
    const carY = y0 + vh - 56;
    ctx.save();
    ctx.translate(carX, carY);
    if (focusRacer.drifting) ctx.rotate(focusRacer.steerInput * 0.22);

    // Boost flame or drift sparks
    if (focusRacer.boostTimer > 0) {
      ctx.fillStyle = '#ffce53';
      ctx.beginPath();
      ctx.moveTo(-12, 22);
      ctx.lineTo(0, 42);
      ctx.lineTo(12, 22);
      ctx.closePath();
      ctx.fill();
    } else if (focusRacer.drifting) {
      ctx.fillStyle = '#7fe4cd';
      ctx.beginPath();
      ctx.arc(-20, 20, 5, 0, Math.PI * 2);
      ctx.arc(20, 20, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Car chassis
    ctx.fillStyle = focusRacer.color;
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-28, -12, 56, 34, 12);
    ctx.fill();
    ctx.stroke();
    // Windshield
    ctx.fillStyle = '#d9f6ff';
    ctx.beginPath();
    ctx.roundRect(-16, -20, 32, 14, 6);
    ctx.fill();
    ctx.stroke();
    // Shield ring
    if (focusRacer.shield) {
      ctx.strokeStyle = '#7fe4cd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, 38, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Progress bar inside viewport
    const pct = Math.min(1, focusRacer.pos / t.length);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(x0 + 12, y0 + 10, vw - 24, 16);
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0 + 12, y0 + 10, vw - 24, 16);
    ctx.fillStyle = focusRacer.color;
    ctx.fillRect(x0 + 14, y0 + 12, (vw - 28) * pct, 12);
    ctx.fillStyle = '#202b4c';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(`${focusRacer.name} · ${Math.round(pct * 100)}% · 漂移槽 ${Math.round(focusRacer.driftCharge)}%`, x0 + 18, y0 + 22);

    ctx.restore();
  }

  function renderRaceCanvas() {
    if (!game.race) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (game.race.mode === 'split' && game.race.racers.length >= 2) {
      renderViewport(0, 0, canvas.width / 2 - 2, canvas.height, game.race.racers[0]);
      renderViewport(canvas.width / 2 + 2, 0, canvas.width / 2 - 2, canvas.height, game.race.racers[1]);
      ctx.fillStyle = '#202b4c';
      ctx.fillRect(canvas.width / 2 - 2, 0, 4, canvas.height);
    } else {
      renderViewport(0, 0, canvas.width, canvas.height, game.race.racers[0]);
    }

    const p1 = game.race.racers[0];
    const pilots = game.race.racers.filter(r => !r.isAI);
    pilots.forEach((r,i) => {
      const gate = game.race.gates.find(g => g.pos > r.pos);
      if (!gate) return;
      const w = canvas.width / pilots.length;
      const x = w * (i + 0.5);
      ctx.save();
      ctx.fillStyle = '#132445ed';
      ctx.fillRect(x - 178, 54, 356, 44);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 21px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`← ${gate.left}    ${gate.text} = ?   ${gate.right} →    ${Math.ceil(gate.pos-r.pos)}m`, x, 83);
      ctx.fillStyle = '#55e6bc';
      ctx.fillRect(x + r.lane * 130 - 9, 93, 18, 5);
      ctx.restore();
    });
    document.getElementById('race-speed-pill').textContent = `速度 ${Math.round(p1.speed * 1.4)} km/h`;
    document.getElementById('race-dur-pill').textContent = `耐久 ${Math.round(p1.durability)}%`;
    const ghostNote = game.race.ghostState
      ? ` · 👻${game.race.ghostState.deltaMeters >= 0 ? '领先' : '落后'}${Math.abs(game.race.ghostState.deltaMeters)}m`
      : '';
    document.getElementById('race-streak-pill').textContent = `🔥 ${p1.streak} 连对${ghostNote}`;
    document.getElementById('race-log').textContent = game.race.log;
    const useBtn = document.getElementById('btn-use-item');
    if (useBtn) {
      if (p1.heldItem) {
        useBtn.disabled = false;
        useBtn.textContent = `🎒 释放：${p1.heldItem.icon} ${p1.heldItem.name}`;
      } else {
        useBtn.disabled = true;
        useBtn.textContent = '🎒 释放赛道道具（空）';
      }
    }
  }

  function applyInputs() {
    if (!game.race) return;
    const p1 = game.race.racers[0];
    if (p1 && !p1.isAI) {
      const left = keysHeld.has('KeyA') || touchHeld.has('p1-left') || (game.race.mode !== 'split' && keysHeld.has('ArrowLeft'));
      const right = keysHeld.has('KeyD') || touchHeld.has('p1-right') || (game.race.mode !== 'split' && keysHeld.has('ArrowRight'));
      const drift = keysHeld.has('KeyS') || keysHeld.has('ShiftLeft') || touchHeld.has('p1-drift') || (game.race.mode !== 'split' && keysHeld.has('ArrowDown'));
      p1.steerInput = (right ? 1 : 0) - (left ? 1 : 0);
      p1.driftInput = drift;
    }
    if (game.race.mode === 'split' && game.race.racers[1]) {
      const p2 = game.race.racers[1];
      const left2 = keysHeld.has('ArrowLeft') || touchHeld.has('p2-left');
      const right2 = keysHeld.has('ArrowRight') || touchHeld.has('p2-right');
      const drift2 = keysHeld.has('ArrowDown') || touchHeld.has('p2-drift');
      p2.steerInput = (right2 ? 1 : 0) - (left2 ? 1 : 0);
      p2.driftInput = drift2;
    }
  }

  function loop(ts) {
    if (!game.race) return;
    const dt = lastTs ? (ts - lastTs) / 1000 : 0.033;
    lastTs = ts;
    if (!pausedForAction && !document.getElementById('pl-pause-overlay') && !game.race.finished) {
      applyInputs();
      game.step(dt);
    }
    renderRaceCanvas();
    if (game.race.finished && game.race.result && !finishDialog.open) {
      showFinishModal();
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  function showFinishModal() {
    const res = game.race.result;
    if (Audio) Audio.play('victory');
    if (UI) UI.celebrateReward(res.won ? '🏆 知识赛车夺冠！' : `🏁 第 ${res.p1Rank} 名完赛！`, `+${res.coinsEarned} 学习金币`);
    document.getElementById('finish-title').textContent = res.won ? '🏆 冠军冲线！' : `🏁 完赛 · 第 ${res.p1Rank} 名`;
    document.getElementById('finish-summary').textContent =
      `用时 ${res.finishTime} 秒 · 捷径 ${res.shortcuts || 0} 次 · 获得 🪙+${res.coinsEarned} 金币${res.beatGhost ? ' · 👻 刷新幽灵纪录！' : ''}${res.firstClearBonus ? '（含首通赛道大礼！）' : ''}`;
    window.PlayLearnShell?.clearCheckpoint?.();
    document.getElementById('finish-standings').innerHTML = res.standings.map(s =>
      `<div class="standing-row"><span>#${s.rank} ${escapeHtml(s.name)}</span><span>${s.finishTime ? s.finishTime + 's' : s.pos + 'm'}</span></div>`
    ).join('');
    refreshTopHud();
    window.PlayWorld?.earn('knowledge-racing', game.cup?.done ? 4 : res.won ? 2 : 1);
    const cup = game.cup;
    document.getElementById('race-again-btn').textContent = cup && !cup.done ? '下一站 →' : '再跑一局';
    if (cup) document.getElementById('finish-summary').textContent +=
      ` · ${cup.done ? '总排名' : '第 '+cup.round+' 站'} · ` + cup.table.map(t => t.name+' '+t.points+'分').join(' / ');
    finishDialog.showModal();
  }

  function launchRace(cupAction) {
    if (rafId) cancelAnimationFrame(rafId);
    if (cupAction === 'cup') game.startCup();
    else if (cupAction === 'next') game.nextRound();
    else game.startRace(selectedMode, selectedTrackId);
    for (const r of game.race.racers) if (!r.isAI) r.driftRate *= 1 + ((window.PlayWorld?.level() || 1)-1)*0.02;
    lobbyView.hidden = true;
    raceView.hidden = false;
    document.getElementById('p2-controls').hidden = game.race.mode !== 'split';
    document.getElementById('race-track-pill').textContent = game.race.track.name;
    renderMathQuiz();
    lastTs = 0;
    pausedForAction = false;
    if (Audio) Audio.play('boost');
    rafId = requestAnimationFrame(loop);
  }

  document.getElementById('start-race-btn').insertAdjacentHTML('afterend',
    '<button class="pl-btn" id="cup">🏆 四站锦标赛</button><p>按算式驶向左或右车道，穿过捷径获得护盾与加速。居中可跳过。锦标赛每站按名次获得 5、3、2、1 分。</p>');
  document.getElementById('cup').onclick = () => launchRace('cup');
  actionDialog.addEventListener('close', () => { pausedForAction = false; });
  document.getElementById('start-race-btn').addEventListener('click', launchRace);
  document.getElementById('exit-race-btn').addEventListener('click', () => {
    if (rafId) cancelAnimationFrame(rafId);
    game.race = null;
    raceView.hidden = true;
    lobbyView.hidden = false;
    renderLobby();
  });

  document.getElementById('race-again-btn').addEventListener('click', () => {
    finishDialog.close();
    launchRace(game.cup ? (game.cup.done ? 'cup' : 'next') : null);
  });
  document.getElementById('back-garage-btn').addEventListener('click', () => {
    finishDialog.close();
    game.race = null;
    raceView.hidden = true;
    lobbyView.hidden = false;
    renderLobby();
  });

  document.getElementById('math-opts').addEventListener('click', e => {
    const btn = e.target.closest('[data-math-idx]');
    if (!btn || !game.race || game.race.finished) return;
    const curQ = game.currentMathQuiz;
    const res = game.answerMathBoost(Number(btn.dataset.mathIdx), 'p1');
    const runner = window.PlayLearnCurriculumRunner?.getActiveSession?.();
    if (runner && curQ?.fromCurriculum) {
      runner.recordQuestionAttempt(curQ, res.correct, { recordToProfile: false });
      if (typeof runner._render === 'function') runner._render();
    }
    if (res.correct) {
      if (Audio) Audio.play(res.streakSprint ? 'boost' : 'correct');
      if (res.streakSprint && UI) UI.showToast(`🔥 ${res.streak} 连对超级冲刺！`, { type: 'reward', icon: '⚡' });
    } else if (Audio) {
      Audio.play('wrong');
    }
    renderMathQuiz();
  });

  function openActionQuiz(kind) {
    if (!game.race || game.race.finished) return;
    actionKind = kind;
    pausedForAction = true;
    if (kind === 'item') {
      const payload = game.drawEnglishItemQuiz();
      document.getElementById('action-dlg-title').textContent = `${payload.item.icon} 英语道具：${payload.item.name}`;
      document.getElementById('action-dlg-desc').textContent = payload.item.desc;
      document.getElementById('action-dlg-prompt').textContent = payload.question.prompt;
      document.getElementById('action-dlg-opts').innerHTML = payload.question.options.map((o, i) =>
        `<button type="button" class="opt-choice" data-act-idx="${i}">${escapeHtml(o)}</button>`
      ).join('');
    } else {
      const payload = game.drawRepairQuiz();
      document.getElementById('action-dlg-title').textContent = '🔧 错题修车站';
      document.getElementById('action-dlg-desc').textContent = payload.fromWrongPool
        ? '来自你的共享错题本！答对立即修复 +50% 耐久并推进间隔复习！'
        : '错题本已清空！答对这道热身题同样为你修复 +50% 耐久！';
      document.getElementById('action-dlg-prompt').textContent = payload.question.prompt;
      document.getElementById('action-dlg-opts').innerHTML = payload.question.options.map((o, i) =>
        `<button type="button" class="opt-choice" data-act-idx="${i}">${escapeHtml(o)}</button>`
      ).join('');
    }
    actionDialog.showModal();
  }

  document.getElementById('btn-eng-item').addEventListener('click', () => openActionQuiz('item'));
  document.getElementById('btn-repair').addEventListener('click', () => openActionQuiz('repair'));
  document.getElementById('close-action-dlg').addEventListener('click', () => {
    actionDialog.close();
    pausedForAction = false;
  });

  document.getElementById('action-dlg-opts').addEventListener('click', e => {
    const btn = e.target.closest('[data-act-idx]');
    if (!btn) return;
    const idx = Number(btn.dataset.actIdx);
    const res = actionKind === 'item'
      ? game.answerEnglishItem(idx, 'p1')
      : game.answerRepairQuiz(idx, 'p1');
    actionDialog.close();
    pausedForAction = false;
    if (res.correct) {
      if (Audio) Audio.play('boost');
      if (UI) UI.showToast(actionKind === 'item' ? `${res.item.icon} 英语道具发动成功！` : `🔧 修车成功，耐久 ${res.durability}%！`, { type: 'reward' });
    } else {
      if (Audio) Audio.play('wrong');
      if (UI) UI.showToast(`正确答案：${res.correctText}`, { type: 'error' });
    }
    renderRaceCanvas();
  });

  window.addEventListener('keydown', e => { keysHeld.add(e.code); });
  window.addEventListener('keyup', e => { keysHeld.delete(e.code); });
  window.addEventListener('blur', () => { keysHeld.clear(); touchHeld.clear(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      keysHeld.clear();
      touchHeld.clear();
      pausedForAction = true;
    } else if (!actionDialog.open && !finishDialog.open) {
      pausedForAction = false;
      lastTs = 0;
    }
  });
  document.querySelectorAll('[data-hold]').forEach(btn => {
    const id = btn.dataset.hold;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      touchHeld.add(id);
    });
    const release = () => touchHeld.delete(id);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  });

  document.getElementById('btn-use-item')?.addEventListener('click', () => {
    const res = game.useHeldItem('p1');
    if (res.ok) {
      Audio?.play?.('boost');
      UI?.triggerHitFeedback?.({ target: canvas, text: `${res.item.icon} ${res.item.name}!`, color: '#f59e0b' });
      window.PlayLearnShell?.saveCheckpoint?.('item');
    }
  });

  window.PlayLearnShell?.setHandlers?.({
    getCheckpoint() {
      if (!game.race || game.race.finished) return { clear: true };
      const snap = game.exportSnapshot();
      if (!snap) return null;
      const p1 = game.race.racers[0];
      return {
        active: true,
        runId: game.race.runId,
        href: 'games/knowledge-racing/?resume=1',
        summary: `${game.race.track.name} · ${Math.round((p1.pos / game.race.track.length) * 100)}% · 耐久 ${Math.round(p1.durability)}%`,
        snapshot: snap
      };
    },
    onPauseChange(open) {
      pausedForAction = Boolean(open);
    }
  });

  const savedRaceCp = Profile && typeof Profile.getCheckpoint === 'function'
    ? Profile.getCheckpoint(storage, 'knowledge-racing')
    : null;
  const canRestoreRaceCp = savedRaceCp && savedRaceCp.kind === 'snapshot' && savedRaceCp.snapshot
    && new URLSearchParams(location.search).get('resume') === '1'
    && (currLaunch.active
      ? savedRaceCp.snapshot.curriculumStats?.chapterKey === currLaunch.chapterKey
      : !savedRaceCp.snapshot.curriculumStats);
  if (canRestoreRaceCp) {
    if (game.restoreSnapshot(savedRaceCp.snapshot).ok) {
      lobbyView.hidden = true;
      raceView.hidden = false;
      document.getElementById('p2-controls').hidden = game.race.mode !== 'split';
      document.getElementById('race-track-pill').textContent = game.race.track.name;
      renderMathQuiz();
      UI?.showToast?.('⏯️ 已恢复上次赛车赛道位置与状态', { duration: 2200 });
      rafId = requestAnimationFrame(loop);
    }
  }

  renderLobby();
})();
