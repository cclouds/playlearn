/* PlayLearn V6.7 · 海底大世界潜艇探险与水族馆渲染交互 */
(function () {
  const Engine = window.OceanWorldEngine;
  const Data = window.OceanWorldData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const diveCanvas = document.getElementById('dive-canvas');
  const dctx = diveCanvas.getContext('2d');
  const aqCanvas = document.getElementById('aquarium-canvas');
  const actx = aqCanvas.getContext('2d');
  let activeTab = 'dive';
  let sonarPulse = 0;
  let animT = 0;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function refreshHud() {
    const prof = Profile ? Profile.loadProfile(storage) : null;
    document.getElementById('hud-coins').textContent = `🪙 ${(prof && prof.islandHome && prof.islandHome.coins) || 0}`;
    document.getElementById('hud-dex').textContent = `📖 图鉴 ${game.saveData.discovered.length}/${Data.CREATURES.length}`;
  }

  function drawDiveCanvas() {
    const w = diveCanvas.width, h = diveCanvas.height;
    const zone = Data.getZoneForDepth(game.depthM);
    const grad = dctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, zone.colorTop);
    grad.addColorStop(1, zone.colorBot);
    dctx.fillStyle = grad;
    dctx.fillRect(0, 0, w, h);

    // 阳光层光线束或深海生物微光
    if (zone.id === 'sunlight') {
      dctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 4; i++) {
        dctx.beginPath();
        dctx.moveTo(100 + i * 180, 0);
        dctx.lineTo(180 + i * 180, 0);
        dctx.lineTo(120 + i * 180, h);
        dctx.lineTo(40 + i * 180, h);
        dctx.closePath();
        dctx.fill();
      }
    } else {
      dctx.fillStyle = 'rgba(127, 228, 205, 0.55)';
      for (let i = 0; i < 18; i++) {
        const bx = (i * 97 + animT * 18) % w;
        const by = (i * 61) % h;
        dctx.beginPath(); dctx.arc(bx, by, 2.2, 0, Math.PI * 2); dctx.fill();
      }
    }

    // 本层海洋生物游动剪影
    const zoneCreatures = Data.CREATURES.filter(c => c.zone === zone.id);
    zoneCreatures.forEach((c, idx) => {
      const cx = ((idx * 190 + animT * (28 + idx * 7)) % (w + 60)) - 30;
      const cy = 85 + idx * 72 + Math.sin(animT * 2 + idx) * 10;
      dctx.font = '32px sans-serif';
      dctx.fillText(c.icon, cx, cy);
    });

    // 潜艇探照灯光束
    const sx = w * 0.45, sy = h * 0.5 + Math.sin(animT * 2.4) * 6;
    const beam = dctx.createRadialGradient(sx + 60, sy, 10, sx + 160, sy, 190);
    beam.addColorStop(0, 'rgba(255, 245, 180, 0.42)');
    beam.addColorStop(1, 'rgba(255, 245, 180, 0)');
    dctx.fillStyle = beam;
    dctx.beginPath();
    dctx.moveTo(sx + 38, sy - 6);
    dctx.lineTo(sx + 250, sy - 82);
    dctx.lineTo(sx + 250, sy + 82);
    dctx.lineTo(sx + 38, sy + 6);
    dctx.closePath();
    dctx.fill();

    // 声呐扩散环
    if (sonarPulse > 0) {
      const r = (1 - sonarPulse) * 240;
      dctx.strokeStyle = `rgba(127, 228, 205, ${sonarPulse})`;
      dctx.lineWidth = 3;
      dctx.beginPath(); dctx.arc(sx, sy, r, 0, Math.PI * 2); dctx.stroke();
    }

    // 原创黄色科考潜艇
    dctx.fillStyle = '#ffce53';
    dctx.strokeStyle = '#202b4c';
    dctx.lineWidth = 3;
    dctx.beginPath(); dctx.ellipse(sx, sy, 48, 24, 0, 0, Math.PI * 2); dctx.fill(); dctx.stroke();
    dctx.fillStyle = '#f59e0b';
    dctx.fillRect(sx - 14, sy - 38, 28, 16); dctx.strokeRect(sx - 14, sy - 38, 28, 16);
    dctx.fillStyle = '#bae6fd';
    dctx.beginPath(); dctx.arc(sx + 14, sy, 10, 0, Math.PI * 2); dctx.fill(); dctx.stroke();
    dctx.beginPath(); dctx.arc(sx - 14, sy, 8, 0, Math.PI * 2); dctx.fill(); dctx.stroke();
  }

  function drawAquariumCanvas() {
    const w = aqCanvas.width, h = aqCanvas.height;
    const g = actx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(1, '#0369a1');
    actx.fillStyle = g;
    actx.fillRect(0, 0, w, h);

    // 沙床与珊瑚
    actx.fillStyle = '#fde68a';
    actx.fillRect(0, h - 42, w, 42);
    actx.font = '34px sans-serif';
    actx.fillText('🪸', 70, h - 22);
    actx.fillText('🌿', 210, h - 20);
    actx.fillText('🪸', 540, h - 22);
    actx.fillText('🪨', 650, h - 18);

    // 气泡
    actx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 10; i++) {
      const bx = 90 + i * 68;
      const by = h - ((animT * 35 + i * 42) % (h - 30));
      actx.beginPath(); actx.arc(bx, by, 4, 0, Math.PI * 2); actx.fill();
    }

    // 馆内自由游动的已发现海洋生物
    const list = game.saveData.aquarium.map(id => Data.CREATURES.find(c => c.id === id)).filter(Boolean);
    list.forEach((c, idx) => {
      const cx = ((idx * 130 + animT * (30 + (idx % 3) * 12)) % (w - 60)) + 30;
      const cy = 60 + (idx % 4) * 58 + Math.sin(animT * 2.2 + idx) * 12;
      actx.font = '34px sans-serif';
      actx.fillText(c.icon, cx, cy);
    });
    if (list.length === 0) {
      actx.fillStyle = '#fff';
      actx.font = '900 16px sans-serif';
      actx.textAlign = 'center';
      actx.fillText('先去「深海潜艇探险」声呐扫描海洋生物，它们就会游进你的水族馆！', w / 2, h / 2);
      actx.textAlign = 'start';
    }
  }

  function renderAll() {
    refreshHud();
    const zone = Data.getZoneForDepth(game.depthM);
    const atm = (1 + game.depthM / 10).toFixed(1);
    document.getElementById('dive-zone-title').textContent = `${zone.name} (${zone.minM}–${zone.maxM}m)`;
    document.getElementById('dive-telemetry').innerHTML = `
      <span class="pl-pill pl-pill-gold">📏 深度 ${game.depthM} m</span>
      <span class="pl-pill">🧭 水压 ${atm} atm</span>
      <span class="pl-pill pl-pill-mint">🏅 最深纪录 ${game.saveData.maxDepthM} m</span>
    `;
    document.getElementById('dive-log').innerHTML = game.logs.map(l => `<div class="oc-card">${esc(l)}</div>`).join('');

    document.getElementById('codex-grid').innerHTML = Data.CREATURES.map(c => {
      const found = game.saveData.discovered.includes(c.id);
      const z = Data.DEPTH_ZONES.find(x => x.id === c.zone);
      return `<div class="oc-card${found ? ' is-found' : ''}">
        <div>${found ? `${c.icon} ${esc(c.name)}` : '❓ 未发现海洋生物'}</div>
        <small style="color:#0369a1">栖息带：${z ? z.name : c.zone}</small>
        <small style="color:#51607a">${found ? esc(c.fact) : '驾驶潜艇下潜至对应深度层并用声呐扫描即可解锁！'}</small>
      </div>`;
    }).join('');

    document.getElementById('aq-stats').innerHTML = `
      <span class="pl-pill pl-pill-mint">💧 水质 ${game.saveData.waterQuality}%</span>
      <span class="pl-pill">🫧 溶氧 ${game.saveData.oxygen}%</span>
      <span class="pl-pill pl-pill-gold">💖 活力 ${game.saveData.happiness}%</span>
      <span class="pl-pill">🐟 展示 ${game.saveData.aquarium.length}/8</span>
    `;
    document.getElementById('aq-manage-list').innerHTML = game.saveData.discovered.length === 0
      ? '<div class="oc-card">尚无已发现海洋生物，快去深海探险吧！</div>'
      : game.saveData.discovered.map(id => {
          const c = Data.CREATURES.find(x => x.id === id);
          if (!c) return '';
          const inTank = game.saveData.aquarium.includes(id);
          return `<div class="oc-card${inTank ? ' is-found' : ''}" style="display:flex;justify-content:space-between;align-items:center">
            <span>${c.icon} ${esc(c.name)}</span>
            <button type="button" class="pl-btn pl-btn-sm" data-aq-toggle="${id}">${inTank ? '移出展示' : '放入展缸'}</button>
          </div>`;
        }).join('');

    document.getElementById('eco-list').innerHTML = Data.CONSERVATION_MISSIONS.map(m => {
      const done = game.saveData.conservationCleared.includes(m.id);
      return `<div class="oc-card${done ? ' is-done' : ''}">
        <div>${esc(m.name)} ${done ? '✅ 已完成' : ''}</div>
        <small style="color:#51607a">${esc(m.desc)}</small>
        <div style="margin-top:4px">${esc(m.quiz.prompt)}</div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">
          ${m.quiz.options.map((o, i) => `<button type="button" class="pl-btn pl-btn-sm" data-eco="${m.id}" data-eopt="${i}">${esc(o)}</button>`).join('')}
        </div>
      </div>`;
    }).join('');
  }

  document.getElementById('ocean-tabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    activeTab = btn.dataset.tab;
    document.querySelectorAll('#ocean-tabs .pl-tab').forEach(b => b.classList.toggle('is-active', b === btn));
    ['dive', 'codex', 'aquarium', 'eco'].forEach(t => { document.getElementById(`panel-${t}`).hidden = t !== activeTab; });
    if (Audio) Audio.play('click');
    renderAll();
  });

  document.getElementById('btn-dive-up').addEventListener('click', () => { game.changeDepth(-350); if (Audio) Audio.play('bubble'); renderAll(); });
  document.getElementById('btn-dive-down').addEventListener('click', () => { game.changeDepth(450); if (Audio) Audio.play('bubble'); renderAll(); });
  document.getElementById('btn-sonar').addEventListener('click', () => {
    const res = game.sonarScan();
    sonarPulse = 1;
    if (Audio) Audio.play(res.isNew ? 'victory' : 'chime');
    if (res.isNew && UI) UI.celebrateReward(`发现新生物：${res.creature.icon} ${res.creature.name}`, '已收录海洋图鉴');
    renderAll();
  });

  document.getElementById('btn-aq-feed').addEventListener('click', () => { game.careAquarium('feed'); if (Audio) Audio.play('splash'); renderAll(); });
  document.getElementById('btn-aq-clean').addEventListener('click', () => { game.careAquarium('clean'); if (Audio) Audio.play('bubble'); renderAll(); });
  document.getElementById('aq-manage-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-aq-toggle]');
    if (!btn) return;
    const res = game.toggleAquariumCreature(btn.dataset.aqToggle);
    if (!res.ok && UI) UI.showToast(res.error, { type: 'error' });
    renderAll();
  });

  document.getElementById('eco-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-eco]');
    if (!btn) return;
    const res = game.completeConservation(btn.dataset.eco, Number(btn.dataset.eopt));
    if (Audio) Audio.play(res.isCorrect ? 'correct' : 'wrong');
    if (UI) UI.showToast(res.isCorrect ? `🌊 守护成功！${res.explain}` : `💡 ${res.explain}`, { type: res.isCorrect ? 'reward' : 'error' });
    renderAll();
  });

  const loop = Polish.createSmartLoop({
    maxFps: 30,
    onUpdate(dt) {
      animT += dt;
      if (sonarPulse > 0) sonarPulse = Math.max(0, sonarPulse - dt * 1.4);
      return activeTab === 'dive' || activeTab === 'aquarium';
    },
    onRender() {
      if (activeTab === 'dive') drawDiveCanvas();
      if (activeTab === 'aquarium') drawAquariumCanvas();
    }
  });

  renderAll();
  loop.start();
})();
