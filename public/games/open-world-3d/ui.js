/* PlayLearn V7.0 · 3D 开放学习世界实时 3D 透视渲染引擎（地形/建筑/昼夜/动态天气/NPC/跟随伙伴） */
(function () {
  const Engine = window.OpenWorld3DEngine;
  const Data = window.OpenWorld3DData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const canvas = document.getElementById('world3d-canvas');
  const ctx = canvas.getContext('2d');
  const keys = new Set();
  let firstPerson = false;
  let camPitch = 0.24;
  let animT = 0;

  let joystick = null;
  if (Polish && Polish.VirtualJoystick) {
    joystick = new Polish.VirtualJoystick(document.getElementById('w3d-joystick'));
  }
  if (Polish && Polish.bindPointerDrag) {
    Polish.bindPointerDrag(canvas, {
      onMove({ dx, dy }) {
        game.player.yaw += dx * 0.007;
        camPitch = Math.max(0.05, Math.min(0.65, camPitch + dy * 0.004));
      }
    });
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // 生成天气粒子池
  const weatherDrops = Array.from({ length: 65 }, (_, i) => ({
    x: (i * 53) % 880,
    y: (i * 37) % 480,
    spd: 140 + (i % 5) * 45
  }));

  // 真实 3D 相机投影（Yaw + Pitch + FOV 透视）
  function makeCamera() {
    const p = game.player;
    const dist = firstPerson ? 0.2 : 11.5;
    const height = firstPerson ? 1.8 : 5.4;
    return {
      x: p.x - Math.sin(p.yaw) * dist,
      y: p.y + height,
      z: p.z + Math.cos(p.yaw) * dist,
      yaw: p.yaw,
      pitch: firstPerson ? camPitch * 0.45 : camPitch
    };
  }

  function project(wx, wy, wz, cam, w, h) {
    const dx = wx - cam.x;
    const dy = wy - cam.y;
    const dz = wz - cam.z;
    const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
    const rx = dx * cy - dz * sy;
    const rz0 = dx * sy + dz * cy;
    // 相机朝向 -Z
    const forward = -rz0;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const py = dy * cp - forward * sp;
    const pz = dy * sp + forward * cp;
    if (pz < 0.6) return null;
    const fov = 560;
    return {
      sx: w * 0.5 + (rx * fov) / pz,
      sy: h * 0.52 - (py * fov) / pz,
      depth: pz,
      scale: fov / pz
    };
  }

  function drawPoly(pts, fill, stroke) {
    if (pts.some(p => !p)) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function render3DWorld() {
    const w = canvas.width, h = canvas.height;
    const world = game.evaluateWorld();
    const tp = world.timePhase;
    const weather = world.weather.id;
    const cam = makeCamera();

    // 1. 昼夜天空穹顶 + 日月 + 星空 + 极光
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, tp.skyTop);
    sky.addColorStop(1, tp.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (tp.id === 'night' || tp.id === 'dawn' || weather === 'aurora') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 42; i++) {
        ctx.fillRect((i * 79) % w, (i * 29) % Math.round(h * 0.42), 2, 2);
      }
    }
    if (weather === 'aurora') {
      const ag = ctx.createLinearGradient(0, 20, w, 160);
      ag.addColorStop(0, 'rgba(52, 211, 153, 0.38)');
      ag.addColorStop(0.5, 'rgba(129, 140, 248, 0.42)');
      ag.addColorStop(1, 'rgba(244, 114, 182, 0.35)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 95);
      for (let x = 0; x <= w; x += 40) {
        ctx.lineTo(x, 65 + Math.sin(x * 0.015 + animT * 1.4) * 28);
      }
      ctx.lineTo(w, 165);
      ctx.lineTo(0, 165);
      ctx.closePath();
      ctx.fill();
    }

    // 太阳 / 月亮
    const sunX = w * 0.78 - Math.sin(cam.yaw) * 140;
    const sunY = tp.id === 'noon' ? 56 : (tp.id === 'night' ? 68 : 96);
    ctx.fillStyle = tp.id === 'night' ? '#e2e8f0' : '#ffce53';
    ctx.beginPath();
    ctx.arc(sunX, sunY, tp.id === 'night' ? 20 : 26, 0, Math.PI * 2);
    ctx.fill();

    // 2. 3D 地形网格渲染（按深度近远排序，含草地/星辰广场/海湾水面）
    const tiles = [];
    const step = 6;
    const minX = Math.floor((game.player.x - 42) / step) * step;
    const maxX = Math.ceil((game.player.x + 42) / step) * step;
    const minZ = Math.floor((game.player.z - 42) / step) * step;
    const maxZ = Math.ceil((game.player.z + 42) / step) * step;

    for (let z = minZ; z < maxZ; z += step) {
      for (let x = minX; x < maxX; x += step) {
        const y00 = Data.terrainHeight(x, z);
        const y10 = Data.terrainHeight(x + step, z);
        const y11 = Data.terrainHeight(x + step, z + step);
        const y01 = Data.terrainHeight(x, z + step);
        const p00 = project(x, y00, z, cam, w, h);
        const p10 = project(x + step, y10, z, cam, w, h);
        const p11 = project(x + step, y11, z + step, cam, w, h);
        const p01 = project(x, y01, z + step, cam, w, h);
        if (!p00 || !p10 || !p11 || !p01) continue;
        const depth = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;
        const isPlaza = Math.hypot(x + 3, z + 3) < 10;
        const isBay = x > 10 && z > 18;
        const isSnow = weather === 'snow';
        let col = isSnow
          ? ((x + z) % 12 === 0 ? '#e2e8f0' : '#cbd5e1')
          : (isBay
              ? '#0284c7'
              : (isPlaza ? '#fde68a' : ((x + z) % 12 === 0 ? '#4ade80' : '#22c55e')));
        tiles.push({ depth, pts: [p00, p10, p11, p01], col });
      }
    }
    tiles.sort((a, b) => b.depth - a.depth);
    for (const t of tiles) {
      drawPoly(t.pts, t.col, 'rgba(15,23,42,0.12)');
    }

    // 3. 收集 3D 地标建筑、NPC 与玩家按深度由远及近绘制
    const objects = [];
    for (const lm of world.landmarks) {
      const baseH = Data.terrainHeight(lm.x, lm.z);
      const cp = project(lm.x, baseH + 2, lm.z, cam, w, h);
      if (cp) objects.push({ depth: cp.depth, kind: 'landmark', lm, baseH });
    }
    for (const n of Data.NPCS) {
      const nh = Data.terrainHeight(n.x, n.z);
      const np = project(n.x, nh + 1.2, n.z, cam, w, h);
      if (np) objects.push({ depth: np.depth, kind: 'npc', npc: n, p: np });
    }
    if (!firstPerson) {
      const hp = project(game.player.x, game.player.y + 1.1, game.player.z, cam, w, h);
      if (hp) objects.push({ depth: hp.depth, kind: 'hero', p: hp });
    }

    objects.sort((a, b) => b.depth - a.depth);

    for (const obj of objects) {
      if (obj.kind === 'landmark') {
        const lm = obj.lm;
        const bH = obj.baseH;
        const bHeight = 4.2 + lm.tier * 2.2; // 真实游玩记录驱动 3D 建筑物理拔节生长！
        const rad = 2.8;
        const b0 = project(lm.x - rad, bH, lm.z - rad, cam, w, h);
        const b1 = project(lm.x + rad, bH, lm.z - rad, cam, w, h);
        const b2 = project(lm.x + rad, bH, lm.z + rad, cam, w, h);
        const b3 = project(lm.x - rad, bH, lm.z + rad, cam, w, h);
        const t0 = project(lm.x - rad, bH + bHeight, lm.z - rad, cam, w, h);
        const t1 = project(lm.x + rad, bH + bHeight, lm.z - rad, cam, w, h);
        const t2 = project(lm.x + rad, bH + bHeight, lm.z + rad, cam, w, h);
        const t3 = project(lm.x - rad, bH + bHeight, lm.z + rad, cam, w, h);
        const apex = project(lm.x, bH + bHeight + 2.2, lm.z, cam, w, h);
        if (b0 && b1 && b2 && b3 && t0 && t1 && t2 && t3) {
          drawPoly([b3, b2, t2, t3], lm.color, '#202b4c');
          drawPoly([b1, b2, t2, t1], lm.color, '#202b4c');
          drawPoly([b0, b3, t3, t0], lm.color, '#202b4c');
          drawPoly([t0, t1, t2, t3], lm.roof, '#202b4c');
          if (apex) {
            drawPoly([t3, t2, apex], lm.roof, '#202b4c');
            drawPoly([t2, t1, apex], lm.roof, '#202b4c');
            // 夜晚发光窗户与漂浮地标铭牌
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = tp.id === 'night' ? '#fef08a' : '#202b4c';
            ctx.fillText(`${lm.icon} ${lm.name} Lv.${lm.tier}`, apex.sx, apex.sy - 10);
          }
        }
      } else if (obj.kind === 'npc') {
        const r = Math.max(9, Math.min(24, obj.p.scale * 0.42));
        ctx.fillStyle = '#fffdf6';
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(obj.p.sx, obj.p.sy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(obj.npc.icon, obj.p.sx, obj.p.sy + 1);
      } else if (obj.kind === 'hero') {
        const r = Math.max(12, Math.min(28, obj.p.scale * 0.48));
        ctx.fillStyle = '#ffce53';
        ctx.strokeStyle = '#202b4c';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(obj.p.sx, obj.p.sy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧭', obj.p.sx, obj.p.sy + 1);
      }
    }

    // 4. 夜晚柔和环境压暗 + 雨雪天气粒子层（遵守减弱动画）
    if (tp.id === 'night') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0, 0, w, h);
    }
    const reduced = UI && UI.isReducedMotion && UI.isReducedMotion();
    if (!reduced && (weather === 'rain' || weather === 'snow')) {
      ctx.strokeStyle = weather === 'rain' ? 'rgba(186, 230, 253, 0.72)' : '#ffffff';
      ctx.fillStyle = '#ffffff';
      for (const d of weatherDrops) {
        if (weather === 'rain') {
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 5, d.y + 14);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 右上角罗盘坐标
    ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
    ctx.fillRect(12, 12, 220, 28);
    ctx.fillStyle = '#fff';
    ctx.font = '800 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🧭 (${Math.round(game.player.x)}, ${Math.round(game.player.z)}) 高度 ${game.player.y.toFixed(1)}m`, 22, 26);
  }

  function renderSideUI() {
    const world = game.evaluateWorld();
    const near = game.findNearestLandmark();
    const curLm = world.landmarks.find(l => l.id === near.landmark.id) || world.landmarks[0];
    const prof = Profile ? Profile.loadProfile(storage) : null;

    document.getElementById('hud-coins').textContent = `🪙 ${(prof && prof.islandHome && prof.islandHome.coins) || 0}`;
    document.getElementById('hud-world-level').textContent = `探索度 ${world.discoveredCount}/${world.landmarks.length} · 世界 Lv.${world.worldLevel}`;
    document.getElementById('hud-env-status').textContent = `${world.timePhase.label} · ${world.weather.label}`;
    document.getElementById('btn-cam-mode').textContent = firstPerson ? '🎥 视角:第一人称' : '🎥 视角:第三人称';

    document.getElementById('landmark-strip').innerHTML = world.landmarks.map(lm => `
      <button type="button" class="lm-btn${lm.discovered ? ' is-discovered' : ''}${lm.id === curLm.id ? ' is-active' : ''}" data-tp="${lm.id}">
        ${lm.icon} ${esc(lm.name)} (Lv.${lm.tier})
      </button>
    `).join('');

    document.getElementById('nearby-landmark-card').innerHTML = `
      <h2 class="side-h2">${curLm.icon} ${esc(curLm.name)} · 建筑 Lv.${curLm.tier}</h2>
      <p style="margin:0 0 6px;font-size:12px;color:#51607a;font-weight:700">${esc(curLm.desc)}</p>
      <div class="pl-pill pl-pill-mint">📈 真实成长值：${curLm.realPoints} 分（游玩任意传送门即可增长）</div>
      <div class="portal-grid">
        ${curLm.portals.map(p => {
          const sep = p.href.includes('?') ? '&' : '?';
          const url = p.id === 'open-world-3d' ? './' : `${p.href}${sep}from=world3d&zone=${encodeURIComponent(curLm.id)}`;
          return `<a class="portal-link" href="${esc(url)}"><span>${esc(p.label)}</span><span>进入 →</span></a>`;
        }).join('')}
      </div>
    `;

    document.getElementById('quest-list').innerHTML = world.quests.map(q => `
      <div class="quest-card${q.completed ? ' is-done' : ''}">
        <div>${q.completed ? '✅' : (q.isActive ? '🔥 进行中' : '📌')} ${esc(q.title)}</div>
        <small style="color:#51607a">${esc(q.desc)}</small>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <small style="color:#16766b">奖励 🪙${q.rewardCoins} · ⭐${q.rewardXp}XP</small>
          ${q.completed
            ? '<span class="pl-pill pl-pill-mint">已结算</span>'
            : `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-quest="${q.id}">出发历练 →</button>`}
        </div>
      </div>
    `).join('');
  }

  // 检查是否从其他玩法返回结算
  const params = new URLSearchParams(window.location.search);
  if (params.get('returned') === '1') {
    const res = game.settleReturnedExpedition(params.get('quest') || undefined);
    const banner = document.getElementById('return-banner');
    if (res && res.message) {
      banner.hidden = false;
      banner.textContent = res.message;
      if (res.completed && Audio) Audio.play('victory');
      if (res.completed && UI) UI.celebrateReward('跨游戏冒险结算成功！', res.quest.title);
    }
  }

  document.getElementById('btn-time-cycle').addEventListener('click', () => { game.cycleTimePhase(); if (Audio) Audio.play('click'); renderSideUI(); });
  document.getElementById('btn-weather-cycle').addEventListener('click', () => { game.cycleWeather(); if (Audio) Audio.play('chime'); renderSideUI(); });
  document.getElementById('btn-cam-mode').addEventListener('click', () => { firstPerson = !firstPerson; if (Audio) Audio.play('click'); renderSideUI(); });
  document.getElementById('btn-jump').addEventListener('click', () => { if (game.jump() && Audio) Audio.play('step'); });
  document.getElementById('btn-rot-left').addEventListener('click', () => { game.player.yaw -= 0.45; });
  document.getElementById('btn-rot-right').addEventListener('click', () => { game.player.yaw += 0.45; });

  document.getElementById('btn-talk').addEventListener('click', () => {
    const res = game.talkToNearestNpc();
    const dlg = document.getElementById('npc-dialogue-box');
    dlg.hidden = false;
    if (res.ok) {
      if (Audio) Audio.play('chime');
      dlg.textContent = `${res.npc.icon} ${res.npc.name}：「${res.npc.greeting}」`;
    } else {
      dlg.textContent = res.error;
    }
  });

  document.getElementById('landmark-strip').addEventListener('click', e => {
    const btn = e.target.closest('[data-tp]');
    if (!btn) return;
    game.teleportToLandmark(btn.dataset.tp);
    if (Audio) Audio.play('warp');
    renderSideUI();
  });

  document.getElementById('quest-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-quest]');
    if (!btn) return;
    const res = game.startCrossGameQuest(btn.dataset.quest);
    if (res.ok && res.launchHref) {
      window.location.href = res.launchHref;
    }
  });

  window.addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); game.jump(); }
    if (e.code === 'KeyE') document.getElementById('btn-talk').click();
    if (e.code === 'KeyV') { firstPerson = !firstPerson; renderSideUI(); }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  let sideTick = 0;
  const loop = Polish.createSmartLoop({
    maxFps: 60,
    onUpdate(dt) {
      animT += dt;
      let fwd = 0, right = 0, rot = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;
      if (keys.has('KeyQ')) rot -= 1.8;
      if (keys.has('KeyE')) rot += 0;
      if (joystick) {
        const jv = joystick.getVector();
        if (jv.active) { fwd -= jv.dy; right += jv.dx; }
      }
      const { newlyDiscovered } = game.stepPhysics(dt, fwd, right, rot);
      if (newlyDiscovered.length > 0) {
        if (Audio) Audio.play('victory');
        if (UI) UI.showToast(`🧭 发现 3D 新地标：${newlyDiscovered[0].icon} ${newlyDiscovered[0].name}！`, { type: 'reward' });
        renderSideUI();
      }
      for (const d of weatherDrops) {
        d.y = (d.y + d.spd * dt) % 480;
        d.x = (d.x - 24 * dt + 880) % 880;
      }
      sideTick += dt;
      if (sideTick >= 0.6) {
        sideTick = 0;
        renderSideUI();
      }
      return true;
    },
    onRender() {
      render3DWorld();
    }
  });

  renderSideUI();
  loop.start();
})();
