/* PlayLearn V6.2 · 太空探索计划交互界面与物理画布渲染 */
(function () {
  const Engine = window.SpaceExplorerEngine;
  const Data = window.SpaceExplorerData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const launchCanvas = document.getElementById('launch-canvas');
  const lctx = launchCanvas.getContext('2d');
  const lunarCanvas = document.getElementById('lunar-canvas');
  const mctx = lunarCanvas.getContext('2d');

  let activeTab = 'rocket';
  let selectedMoonId = 'io';
  const lunarControls = { left: false, right: false, thrust: false };

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function refreshTopHud() {
    const profile = Profile ? Profile.loadProfile(storage) : null;
    document.getElementById('hud-coins').textContent = `🪙 ${(profile && profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-badges').textContent = `🏅 徽章 ${game.saveData.badges.length}/4`;
  }

  // Tab switching
  document.getElementById('space-tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    activeTab = btn.dataset.tab;
    document.querySelectorAll('#space-tabs .pl-tab').forEach(b => b.classList.toggle('is-active', b === btn));
    ['rocket', 'lunar', 'mars', 'solar'].forEach(t => {
      document.getElementById(`panel-${t}`).hidden = t !== activeTab;
    });
    if (Audio) Audio.play('click');
    renderAll();
  });

  // 1. Rocket builder UI
  function renderRocketBuilder() {
    const labels = { capsule: '1. 顶部舱段', tank: '2. 燃料储罐', engine: '3. 主发动机', booster: '4. 侧面助推器' };
    document.getElementById('part-selectors').innerHTML = Object.entries(Data.ROCKET_PARTS).map(([slot, list]) => `
      <div>
        <div class="part-group-title">${labels[slot]}</div>
        <div class="part-row">
          ${list.map(p => `
            <button type="button" class="part-btn${game.rocketConfig[slot] === p.id ? ' is-active' : ''}" data-slot="${slot}" data-part="${p.id}">
              <div>${esc(p.name)}</div>
              <small style="color:#64748b">${esc(p.desc)}</small>
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');

    const sp = game.getRocketSpecs();
    document.getElementById('rocket-physics-box').innerHTML = `
      <div>⚖️ 总质量：<strong>${sp.totalMass} t</strong>（干重 ${sp.dryMass} t + 燃料 ${sp.fuelMass} t）</div>
      <div>🔥 起飞推力：<strong>${sp.thrust} kN</strong> · 推重比 TWR：<strong style="color:${sp.canLiftOff ? '#16766b' : '#dc2626'}">${sp.twr}</strong></div>
      <div>🚀 理论速度增量 Δv：<strong>${sp.deltaV} m/s</strong>（入轨参考 ≥ 6000 m/s）</div>
      <div style="margin-top:4px;color:${sp.canLiftOff ? '#16766b' : '#dc2626'}">${esc(game.launchState.message)}</div>
    `;
  }

  document.getElementById('part-selectors').addEventListener('click', e => {
    const btn = e.target.closest('[data-slot]');
    if (!btn) return;
    game.setRocketPart(btn.dataset.slot, btn.dataset.part);
    if (Audio) Audio.play('click');
    renderRocketBuilder();
  });

  document.getElementById('btn-launch').addEventListener('click', () => {
    const name = document.getElementById('rocket-name-input').value;
    const res = game.startLaunch(name);
    if (Audio) Audio.play(res.ok ? 'launch' : 'wrong');
    renderRocketBuilder();
  });

  document.getElementById('btn-reset-launch').addEventListener('click', () => {
    game.resetLaunch();
    if (Audio) Audio.play('click');
    renderRocketBuilder();
  });

  function drawLaunchCanvas() {
    const w = launchCanvas.width, h = launchCanvas.height;
    const st = game.launchState;
    const altFrac = Math.min(1, st.altitudeKm / 200);

    // 大气层过渡到深空的真实渐变
    const sky = lctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, altFrac > 0.35 ? '#060a19' : '#1e3a8a');
    sky.addColorStop(1, altFrac > 0.65 ? '#0f172a' : '#60a5fa');
    lctx.fillStyle = sky;
    lctx.fillRect(0, 0, w, h);

    // 星空随高度显现
    lctx.fillStyle = `rgba(255,255,255,${0.25 + altFrac * 0.75})`;
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 97) % w);
      const sy = ((i * 53) % (h - 60));
      lctx.fillRect(sx, sy, 2, 2);
    }

    // 地面发射台（随高度下移）
    const groundY = h - 42 + Math.min(120, st.altitudeKm * 2.4);
    if (groundY < h + 40) {
      lctx.fillStyle = '#334155';
      lctx.fillRect(0, groundY, w, h - groundY + 40);
      lctx.fillStyle = '#64748b';
      lctx.fillRect(w * 0.5 - 55, groundY - 12, 110, 12);
    }

    // 绘制组合后的火箭
    const rx = w * 0.5;
    const ry = h - 90 - Math.min(220, altFrac * 220);
    const sp = game.getRocketSpecs();

    // 尾焰
    if (st.phase === 'flying' && st.fuel > 0) {
      const flameH = 26 + Math.random() * 24;
      lctx.fillStyle = '#f97316';
      lctx.beginPath();
      lctx.moveTo(rx - 14, ry + 32);
      lctx.lineTo(rx, ry + 32 + flameH);
      lctx.lineTo(rx + 14, ry + 32);
      lctx.closePath();
      lctx.fill();
      lctx.fillStyle = '#fde047';
      lctx.beginPath();
      lctx.moveTo(rx - 7, ry + 32);
      lctx.lineTo(rx, ry + 32 + flameH * 0.6);
      lctx.lineTo(rx + 7, ry + 32);
      lctx.closePath();
      lctx.fill();
    }

    // 侧面助推器
    if (sp.bst.id !== 'none') {
      lctx.fillStyle = '#e2e8f0';
      lctx.strokeStyle = '#1e293b';
      lctx.lineWidth = 2;
      lctx.fillRect(rx - 28, ry - 4, 10, 34);
      lctx.strokeRect(rx - 28, ry - 4, 10, 34);
      lctx.fillRect(rx + 18, ry - 4, 10, 34);
      lctx.strokeRect(rx + 18, ry - 4, 10, 34);
    }

    // 火箭主体与整流罩
    lctx.fillStyle = '#f8fafc';
    lctx.strokeStyle = '#1e293b';
    lctx.lineWidth = 2.5;
    lctx.fillRect(rx - 15, ry - 26, 30, 58);
    lctx.strokeRect(rx - 15, ry - 26, 30, 58);
    lctx.fillStyle = '#ef4444';
    lctx.beginPath();
    lctx.moveTo(rx - 15, ry - 26);
    lctx.lineTo(rx, ry - 52);
    lctx.lineTo(rx + 15, ry - 26);
    lctx.closePath();
    lctx.fill();
    lctx.stroke();

    // 舷窗
    lctx.fillStyle = '#38bdf8';
    lctx.beginPath();
    lctx.arc(rx, ry - 8, 7, 0, Math.PI * 2);
    lctx.fill();
    lctx.stroke();

    // 高度标尺
    lctx.fillStyle = '#ffffff';
    lctx.font = '800 13px sans-serif';
    lctx.fillText(`高度 ${st.altitudeKm.toFixed(1)} km / 目标 200 km`, 16, 26);
    lctx.fillText(`速度 ${Math.round(st.velocityMs)} m/s · 剩余燃料 ${Math.round(st.fuel)} t`, 16, 46);

    document.getElementById('launch-telemetry').innerHTML = `
      <span class="pl-pill">📡 状态：${st.phase === 'orbit' ? '🛰️ 成功入轨' : (st.phase === 'flying' ? '🔥 爬升中' : '准备就绪')}</span>
      <span class="pl-pill pl-pill-gold">📈 高度 ${st.altitudeKm.toFixed(1)} km</span>
      <span class="pl-pill pl-pill-mint">⚡ 最高纪录 ${game.saveData.maxAltitudeKm} km</span>
    `;
  }

  // 2. Lunar Lander Canvas
  document.getElementById('btn-lunar-start').addEventListener('click', () => {
    game.startLunar();
    if (Audio) Audio.play('launch');
    renderLunarHud();
  });

  document.querySelectorAll('[data-lunar-hold]').forEach(btn => {
    const key = btn.dataset.lunarHold;
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      lunarControls[key] = true;
    });
    const rel = () => { lunarControls[key] = false; };
    btn.addEventListener('pointerup', rel);
    btn.addEventListener('pointercancel', rel);
  });

  window.addEventListener('keydown', e => {
    if (activeTab !== 'lunar') return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') { e.preventDefault(); lunarControls.thrust = true; }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') lunarControls.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') lunarControls.right = true;
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') lunarControls.thrust = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') lunarControls.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') lunarControls.right = false;
  });

  function drawLunarCanvas() {
    const w = lunarCanvas.width, h = lunarCanvas.height;
    const st = game.lunarState;
    mctx.fillStyle = '#070b18';
    mctx.fillRect(0, 0, w, h);

    // 星空与远景地球
    mctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) mctx.fillRect((i * 83) % w, (i * 41) % 280, 2, 2);
    mctx.fillStyle = '#3b82f6';
    mctx.beginPath();
    mctx.arc(90, 72, 24, 0, Math.PI * 2);
    mctx.fill();
    mctx.fillStyle = '#22c55e';
    mctx.beginPath();
    mctx.arc(84, 68, 9, 0, Math.PI * 2);
    mctx.fill();

    // 月球表面与着陆台
    mctx.fillStyle = '#94a3b8';
    mctx.fillRect(0, st.groundY, w, h - st.groundY);
    mctx.fillStyle = '#ffce53';
    mctx.fillRect(st.padX - st.padWidth / 2, st.groundY - 5, st.padWidth, 8);

    // 登月舱
    mctx.save();
    mctx.translate(st.x, st.y - 16);
    if (st.thrusting && st.phase === 'descending') {
      mctx.fillStyle = '#f97316';
      mctx.beginPath();
      mctx.moveTo(-8, 12);
      mctx.lineTo(0, 28 + Math.random() * 10);
      mctx.lineTo(8, 12);
      mctx.closePath();
      mctx.fill();
    }
    mctx.fillStyle = '#f8fafc';
    mctx.strokeStyle = '#1e293b';
    mctx.lineWidth = 2;
    mctx.fillRect(-13, -10, 26, 20);
    mctx.strokeRect(-13, -10, 26, 20);
    // 着陆支腿
    mctx.strokeStyle = '#e2e8f0';
    mctx.beginPath();
    mctx.moveTo(-11, 10); mctx.lineTo(-18, 16);
    mctx.moveTo(11, 10); mctx.lineTo(18, 16);
    mctx.stroke();
    mctx.restore();
  }

  function renderLunarHud() {
    const st = game.lunarState;
    const vyReal = (st.vy / 5.5).toFixed(1);
    const vxReal = (st.vx / 5.5).toFixed(1);
    document.getElementById('lunar-telemetry').innerHTML = `
      <div>📏 距月面高度：<strong>${Math.max(0, Math.round(st.groundY - st.y))} m</strong></div>
      <div>⬇️ 垂直速度 vy：<strong>${vyReal} m/s</strong>（软着陆 ≤ 4.0）</div>
      <div>↔️ 水平速度 vx：<strong>${vxReal} m/s</strong>（软着陆 ≤ 3.0）</div>
      <div>⛽ 剩余燃料：<strong>${Math.round(st.fuel)}%</strong> · 成功登月：<strong>${game.saveData.lunarLandings} 次</strong></div>
      <div style="margin-top:6px;color:#1d4ed8">${esc(st.message)}</div>
    `;
  }

  // 3. Mars Base UI
  function renderMarsBase() {
    const m = game.marsState;
    document.getElementById('mars-sol').textContent = String(m.sol);
    document.getElementById('mars-status').innerHTML = `
      <div class="res-card">⚡ 电力：${m.energy}</div>
      <div class="res-card">💧 水资源：${m.water}</div>
      <div class="res-card">🫧 氧气：${m.oxygen}</div>
      <div class="res-card">🌱 食物：${m.food}</div>
      <div class="res-card">🧱 建材：${m.materials}</div>
    `;
    document.getElementById('mars-weather').textContent = m.dustStorm
      ? '🌪️ 当前天气：火星沙尘暴！太阳能发电效率降至 40%，核能电池与储能站正在兜底供电。'
      : '☀️ 当前天气：晴朗火星日，太阳能阵列满功率运转中！';

    const mods = [
      { id: 'solar', name: '☀️ 太阳能阵列', cost: 15, desc: '晴天 +12 电/级（沙尘暴降为 40%）' },
      { id: 'rtg', name: '☢️ 同位素核电池', cost: 28, desc: '全天候稳定 +14 电/级，无惧沙尘暴' },
      { id: 'extractor', name: '❄️ 水冰开采机', cost: 18, desc: '耗电 6，产水 +10/级' },
      { id: 'greenhouse', name: '🌿 生态温室舱', cost: 20, desc: '耗电 5 耗水 3，产氧 +9、产粮 +8/级' },
      { id: 'battery', name: '🔋 储能电池库', cost: 16, desc: '电力储量上限 +30/级' }
    ];
    document.getElementById('mars-modules').innerHTML = mods.map(it => `
      <div class="mod-card">
        <div>${it.name} · Lv.${m.modules[it.id] || 0}</div>
        <small style="color:#51607a">${it.desc}</small>
        <button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-mars-up="${it.id}" ${m.materials < it.cost || !m.alive ? 'disabled' : ''}>扩建 (建材 ${it.cost})</button>
      </div>
    `).join('');

    document.getElementById('mars-log').innerHTML = m.logs.map(l => `<div class="log-item">${esc(l)}</div>`).join('');
  }

  document.getElementById('mars-modules').addEventListener('click', e => {
    const btn = e.target.closest('[data-mars-up]');
    if (!btn) return;
    const res = game.upgradeMarsModule(btn.dataset.marsUp);
    if (Audio) Audio.play(res.ok ? 'build' : 'wrong');
    renderMarsBase();
  });

  document.getElementById('btn-mars-next').addEventListener('click', () => {
    game.advanceMarsSol();
    if (Audio) Audio.play(game.marsState.alive ? 'click' : 'wrong');
    renderMarsBase();
    refreshTopHud();
  });

  document.getElementById('btn-mars-reset').addEventListener('click', () => {
    game.resetMarsBase();
    if (Audio) Audio.play('click');
    renderMarsBase();
  });

  // 4. Jupiter Moons, Astronomy Quiz & Scale Calculator
  function renderSolarPanel() {
    document.getElementById('jupiter-moons').innerHTML = Data.JUPITER_MOONS.map(m => {
      const done = game.saveData.exploredMoons.includes(m.id);
      return `<button type="button" class="moon-btn${done ? ' is-explored' : ''}" data-moon="${m.id}">
        <div>${m.icon} ${esc(m.name)} ${done ? '✅' : ''}</div>
        <small style="color:#51607a">半径 ${m.radiusKm} km · 轨道 ${Math.round(m.orbitKm / 1000)} 千公里</small>
      </button>`;
    }).join('');

    const curMoon = Data.JUPITER_MOONS.find(m => m.id === selectedMoonId) || Data.JUPITER_MOONS[0];
    document.getElementById('moon-detail').innerHTML = `
      <div><strong>${curMoon.icon} ${esc(curMoon.name)}</strong></div>
      <div style="margin:6px 0">${esc(curMoon.fact)}</div>
      <div style="margin-top:8px"><strong>探测问答：</strong>${esc(curMoon.quiz.prompt)}</div>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:8px">
        ${curMoon.quiz.options.map((o, i) => `<button type="button" class="pl-btn pl-btn-sm" data-mopt="${i}">${esc(o)}</button>`).join('')}
      </div>
    `;

    const aq = game.getCurrentAstroQuiz();
    document.getElementById('astro-quiz-box').innerHTML = `
      <div class="physics-box" style="margin-top:0">
        <div><strong>${esc(aq.tag)}</strong>（已通过 ${game.saveData.astroSolved.length}/${Data.ASTRO_QUIZZES.length}）</div>
        <p style="font-size:15px;margin:8px 0">${esc(aq.prompt)}</p>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">
          ${aq.options.map((o, i) => `<button type="button" class="pl-btn pl-btn-sm" data-aopt="${i}">${esc(o)}</button>`).join('')}
        </div>
      </div>
    `;

    const vehicle = document.getElementById('scale-vehicle').value;
    const rows = Data.computeDistanceScale(vehicle);
    document.getElementById('distance-scale-list').innerHTML = rows.map(r => `
      <div class="scale-row">
        <span>${r.name}</span>
        <div class="scale-bar-bg"><div class="scale-bar-fill" style="width:${r.barPct}%"></div></div>
        <span>${r.au} AU · ⏱️ ${r.timeLabel}</span>
      </div>
    `).join('');
  }

  document.getElementById('jupiter-moons').addEventListener('click', e => {
    const btn = e.target.closest('[data-moon]');
    if (!btn) return;
    selectedMoonId = btn.dataset.moon;
    if (Audio) Audio.play('click');
    renderSolarPanel();
  });

  document.getElementById('moon-detail').addEventListener('click', e => {
    const btn = e.target.closest('[data-mopt]');
    if (!btn) return;
    const res = game.answerMoonQuiz(selectedMoonId, Number(btn.dataset.mopt));
    if (Audio) Audio.play(res.isCorrect ? 'correct' : 'wrong');
    if (UI) UI.showToast(res.isCorrect ? `✅ 探测成功！${res.explain}` : `💡 ${res.explain}`, { type: res.isCorrect ? 'reward' : 'error' });
    renderSolarPanel();
    refreshTopHud();
  });

  document.getElementById('astro-quiz-box').addEventListener('click', e => {
    const btn = e.target.closest('[data-aopt]');
    if (!btn) return;
    const res = game.answerAstroQuiz(Number(btn.dataset.aopt));
    if (Audio) Audio.play(res.isCorrect ? 'correct' : 'wrong');
    if (UI) UI.showToast(res.isCorrect ? `🌟 回答正确！${res.explain}` : `💡 ${res.explain}`, { type: res.isCorrect ? 'reward' : 'error' });
    renderSolarPanel();
    refreshTopHud();
  });

  document.getElementById('scale-vehicle').addEventListener('change', renderSolarPanel);

  function renderAll() {
    refreshTopHud();
    renderRocketBuilder();
    drawLaunchCanvas();
    drawLunarCanvas();
    renderLunarHud();
    renderMarsBase();
    renderSolarPanel();
  }

  let prevLaunchPhase = 'ready';
  let prevLunarPhase = 'ready';
  const loop = Polish.createSmartLoop({
    maxFps: 50,
    onUpdate(dt) {
      let changed = false;
      if (activeTab === 'rocket' && game.launchState.phase === 'flying') {
        game.stepLaunch(dt);
        changed = true;
        if (prevLaunchPhase !== game.launchState.phase) {
          prevLaunchPhase = game.launchState.phase;
          if (game.launchState.phase === 'orbit' && Audio) Audio.play('victory');
          renderRocketBuilder();
          refreshTopHud();
        }
      } else {
        prevLaunchPhase = game.launchState.phase;
      }

      if (activeTab === 'lunar' && game.lunarState.phase === 'descending') {
        game.stepLunar(dt, lunarControls);
        changed = true;
        if (prevLunarPhase !== game.lunarState.phase) {
          prevLunarPhase = game.lunarState.phase;
          if (Audio) Audio.play(game.lunarState.phase === 'landed' ? 'land' : 'wrong');
          refreshTopHud();
        }
      } else {
        prevLunarPhase = game.lunarState.phase;
      }
      return changed;
    },
    onRender() {
      if (activeTab === 'rocket') drawLaunchCanvas();
      if (activeTab === 'lunar') {
        drawLunarCanvas();
        renderLunarHud();
      }
    }
  });

  renderAll();
  loop.start();
})();
