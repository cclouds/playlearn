/* PlayLearn V6.1 · 原创 3D 地牢大冒险透视 3D 渲染器与交互控制器 */
(function () {
  const Engine = window.Dungeon3DEngine;
  const Data = window.Dungeon3DData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  const canvas = document.getElementById('dungeon-canvas');
  const ctx = canvas.getContext('2d');
  const miniCanvas = document.getElementById('minimap-canvas');
  const mctx = miniCanvas.getContext('2d');
  const fx = Polish ? new Polish.CanvasFX() : null;

  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const keys = new Set();
  let joystick = null;
  if (Polish && Polish.VirtualJoystick) {
    joystick = new Polish.VirtualJoystick(document.getElementById('dungeon-joystick'));
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // 真实 3D 跟随透视投影（高视角 3D 空间：X 横向、Y 高度、Z 纵深）
  function project3D(wx, wy, wz, cam, w, h) {
    const dx = wx - cam.x;
    const dy = wy - cam.y;
    const dz = wz - cam.z;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const ry = dy * cp - dz * sp;
    const rz = dy * sp + dz * cp;
    if (rz < 0.35) return null;
    const fov = 560;
    return {
      sx: w * 0.5 + (dx * fov) / rz,
      sy: h * 0.54 - (ry * fov) / rz,
      depth: rz,
      scale: fov / rz
    };
  }

  function drawQuad(pts, fill, stroke) {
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

  function draw3DBox(gx, gz, hY, topCol, frontCol, sideCol, cam, w, h) {
    const p = (x, y, z) => project3D(x, y, z, cam, w, h);
    const b00 = p(gx, 0, gz), b10 = p(gx + 1, 0, gz), b11 = p(gx + 1, 0, gz + 1), b01 = p(gx, 0, gz + 1);
    const t00 = p(gx, hY, gz), t10 = p(gx + 1, hY, gz), t11 = p(gx + 1, hY, gz + 1), t01 = p(gx, hY, gz + 1);
    if (!b00 || !t11) return;
    // Front face (facing camera +Z)
    drawQuad([b01, b11, t11, t01], frontCol, 'rgba(15,23,42,0.45)');
    // Side faces based on camera X relative to box center
    if (cam.x < gx + 0.5) drawQuad([b00, b01, t01, t00], sideCol, 'rgba(15,23,42,0.4)');
    else drawQuad([b11, b10, t10, t11], sideCol, 'rgba(15,23,42,0.4)');
    // Top roof
    drawQuad([t00, t10, t11, t01], topCol, 'rgba(15,23,42,0.35)');
  }

  function render3DScene(timeSec) {
    const st = game.getState();
    const { hero, floorState, partner, projectiles } = st;
    const w = canvas.width, h = canvas.height;

    // 氛围地牢背景与火把光影渐变
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, floorState.isBossFloor ? '#2a1228' : '#13192e');
    bg.addColorStop(1, '#1e2742');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cam = {
      x: hero.x,
      y: 5.4,
      z: hero.y + 5.6,
      pitch: 0.72
    };

    // 1. 绘制可见地砖（带火把距离衰减着色）
    const minGX = Math.max(0, Math.floor(hero.x - 6));
    const maxGX = Math.min(Data.GRID_W - 1, Math.ceil(hero.x + 6));
    const minGZ = Math.max(0, Math.floor(hero.y - 6));
    const maxGZ = Math.min(Data.GRID_H - 1, Math.ceil(hero.y + 5));

    const drawList = [];

    for (let gz = minGZ; gz <= maxGZ; gz++) {
      for (let gx = minGX; gx <= maxGX; gx++) {
        const tile = floorState.grid[gz][gx];
        const dist = Math.hypot(gx + 0.5 - hero.x, gz + 0.5 - hero.y);
        const light = Math.max(0.28, 1 - dist / 8.5);
        if (tile !== Data.TILE.WALL && tile !== Data.TILE.CRACKED) {
          const p0 = project3D(gx, 0, gz, cam, w, h);
          const p1 = project3D(gx + 1, 0, gz, cam, w, h);
          const p2 = project3D(gx + 1, 0, gz + 1, cam, w, h);
          const p3 = project3D(gx, 0, gz + 1, cam, w, h);
          const isSecret = tile === Data.TILE.SECRET_FLOOR;
          const isStairs = tile === Data.TILE.STAIRS;
          const baseColor = isStairs
            ? `rgba(46, 204, 113, ${0.4 + light * 0.5})`
            : (isSecret
                ? `rgba(167, 139, 250, ${0.35 + light * 0.5})`
                : ((gx + gz) % 2 === 0
                    ? `rgba(71, 85, 105, ${light})`
                    : `rgba(56, 68, 88, ${light})`));
          drawQuad([p0, p1, p2, p3], baseColor, 'rgba(15,23,42,0.28)');
        }
        if (tile === Data.TILE.WALL || tile === Data.TILE.CRACKED) {
          drawList.push({ depth: gz + 0.5, kind: 'wall', gx, gz, cracked: tile === Data.TILE.CRACKED, light });
        }
      }
    }

    // 2. 收集 3D 实体（宝箱、怪物、英雄、精灵伙伴）按深度排序渲染
    for (const c of floorState.chests) {
      if (c.isSecret && !floorState.secretUnlocked) continue;
      drawList.push({ depth: c.y + 0.5, kind: 'chest', chest: c });
    }
    for (const m of floorState.monsters) {
      if (!m.alive) continue;
      drawList.push({ depth: m.y, kind: 'monster', monster: m });
    }
    drawList.push({ depth: hero.y, kind: 'hero', hero });
    if (partner) {
      const px = hero.x - 0.65 + Math.cos(timeSec * 2.2) * 0.14;
      const pz = hero.y - 0.35 + Math.sin(timeSec * 2.2) * 0.14;
      drawList.push({ depth: pz, kind: 'partner', partner, x: px, z: pz });
    }

    drawList.sort((a, b) => a.depth - b.depth);

    for (const item of drawList) {
      if (item.kind === 'wall') {
        const l = item.light;
        const top = item.cracked ? '#7c3aed' : `rgb(${Math.round(78 * l)},${Math.round(88 * l)},${Math.round(115 * l)})`;
        const front = item.cracked ? '#5b21b6' : `rgb(${Math.round(52 * l)},${Math.round(62 * l)},${Math.round(86 * l)})`;
        const side = item.cracked ? '#4c1d95' : `rgb(${Math.round(38 * l)},${Math.round(46 * l)},${Math.round(66 * l)})`;
        draw3DBox(item.gx, item.gz, 1.05, top, front, side, cam, w, h);
      } else if (item.kind === 'chest') {
        const c = item.chest;
        const hY = c.opened ? 0.25 : 0.55;
        draw3DBox(c.x + 0.2, c.y + 0.2, hY, c.opened ? '#64748b' : '#ffce53', c.isSecret ? '#9333ea' : '#b45309', '#78350f', cam, w, h);
      } else if (item.kind === 'hero') {
        const bob = Math.sin(timeSec * 6) * 0.06;
        const baseP = project3D(hero.x, 0, hero.y, cam, w, h);
        const bodyP = project3D(hero.x, 0.72 + bob, hero.y, cam, w, h);
        if (baseP && bodyP) {
          // 地面柔光阴影与英雄光环
          ctx.fillStyle = 'rgba(255, 206, 83, 0.34)';
          ctx.beginPath();
          ctx.ellipse(baseP.sx, baseP.sy, baseP.scale * 0.38, baseP.scale * 0.16, 0, 0, Math.PI * 2);
          ctx.fill();
          const r = Math.max(12, bodyP.scale * 0.32);
          ctx.fillStyle = st.heroClassInfo.color;
          ctx.beginPath();
          ctx.arc(bodyP.sx, bodyP.sy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = hero.shield > 0 ? '#38bdf8' : '#fff';
          ctx.stroke();
          ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(st.heroClassInfo.icon, bodyP.sx, bodyP.sy + 1);
        }
      } else if (item.kind === 'partner') {
        const bob = 0.85 + Math.sin(timeSec * 4.5) * 0.15;
        const pp = project3D(item.x, bob, item.z, cam, w, h);
        if (pp) {
          const r = Math.max(10, pp.scale * 0.22);
          ctx.fillStyle = 'rgba(127, 228, 205, 0.9)';
          ctx.beginPath();
          ctx.arc(pp.sx, pp.sy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#202b4c';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = `${Math.round(r * 1.15)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.partner.emoji, pp.sx, pp.sy + 1);
        }
      } else if (item.kind === 'monster') {
        const m = item.monster;
        const bob = Math.sin(timeSec * 4 + m.x) * 0.08;
        const mp = project3D(m.x, (m.isBoss ? 1.1 : 0.65) + bob, m.y, cam, w, h);
        const bp = project3D(m.x, 0, m.y, cam, w, h);
        if (mp && bp) {
          const r = Math.max(12, mp.scale * (m.isBoss ? 0.55 : 0.29));
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(bp.sx, bp.sy, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = m.slowTimer > 0 ? '#38bdf8' : m.color;
          ctx.beginPath();
          ctx.arc(mp.sx, mp.sy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = m.isBoss ? 3.5 : 2;
          ctx.stroke();
          ctx.font = `${Math.round(r * 1.1)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(m.icon, mp.sx, mp.sy + 1);

          // 3D 头顶血条
          const bw = r * 2.1;
          const bx = mp.sx - bw / 2;
          const by = mp.sy - r - 12;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx, by, bw, 6);
          ctx.fillStyle = m.isBoss ? '#f59e0b' : '#ef4444';
          ctx.fillRect(bx + 1, by + 1, (bw - 2) * Math.max(0, m.hp / m.maxHp), 4);
        }
      }
    }

    // 3. 弹道光束与粒子
    for (const pr of projectiles) {
      const a = project3D(pr.x, 0.7, pr.y, cam, w, h);
      const b = project3D(pr.tx, 0.7, pr.ty, cam, w, h);
      if (a && b) {
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    if (fx) fx.draw(ctx);
  }

  function renderMinimap() {
    const st = game.getState();
    const { floorState, hero } = st;
    const w = miniCanvas.width, h = miniCanvas.height;
    const cw = w / Data.GRID_W, ch = h / Data.GRID_H;
    mctx.fillStyle = '#0f172a';
    mctx.fillRect(0, 0, w, h);

    for (let y = 0; y < Data.GRID_H; y++) {
      for (let x = 0; x < Data.GRID_W; x++) {
        const t = floorState.grid[y][x];
        if (t === Data.TILE.FLOOR) mctx.fillStyle = '#334155';
        else if (t === Data.TILE.STAIRS) mctx.fillStyle = '#22c55e';
        else if (t === Data.TILE.CRACKED) mctx.fillStyle = '#9333ea';
        else if (t === Data.TILE.SECRET_FLOOR) mctx.fillStyle = floorState.secretUnlocked ? '#a78bfa' : '#0f172a';
        else continue;
        mctx.fillRect(x * cw + 1, y * ch + 1, cw - 2, ch - 2);
      }
    }

    for (const c of floorState.chests) {
      if (c.opened || (c.isSecret && !floorState.secretUnlocked)) continue;
      mctx.fillStyle = '#ffce53';
      mctx.fillRect(c.x * cw + 3, c.y * ch + 3, cw - 6, ch - 6);
    }

    for (const m of floorState.monsters) {
      if (!m.alive) continue;
      mctx.fillStyle = m.isBoss ? '#f97316' : '#ef4444';
      mctx.beginPath();
      mctx.arc(m.x * cw, m.y * ch, m.isBoss ? 6 : 4, 0, Math.PI * 2);
      mctx.fill();
    }

    mctx.fillStyle = '#fde047';
    mctx.beginPath();
    mctx.arc(hero.x * cw, hero.y * ch, 5, 0, Math.PI * 2);
    mctx.fill();
  }

  function renderUI() {
    const st = game.getState();
    const { hero, heroClassInfo, floorState, partner, saveData } = st;
    const profile = Profile ? Profile.loadProfile(storage) : null;

    document.getElementById('hud-floor').textContent = `第 ${floorState.floor} 层 · 最高 ${saveData.bestFloor}F`;
    document.getElementById('hud-coins').textContent = `🪙 ${(profile && profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-hp-label').textContent = `❤️ ${hero.hp}/${hero.maxHp} · 🛡️ 护盾 ${hero.shield}`;
    document.getElementById('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100))}%`;
    document.getElementById('hud-shield-bar').style.width = `${Math.max(0, Math.min(100, (hero.shield / 80) * 100))}%`;
    document.getElementById('hud-sprite-label').textContent = partner
      ? `🐾 助战：${partner.emoji} ${partner.name} Lv.${partner.level} (+${partner.assistDamage}伤)`
      : '🐾 助战精灵：去「精灵捕捉」设跟随伙伴';

    const openedCount = floorState.chests.filter(c => c.opened).length;
    document.getElementById('hud-room-info').textContent = `宝箱 ${openedCount}/${floorState.chests.length} · 隐藏房 ${floorState.secretUnlocked ? '已发现' : '裂缝未开'}`;
    document.getElementById('combat-log').textContent = st.lastEvent;

    const skillBtn = document.getElementById('btn-skill');
    skillBtn.textContent = hero.skillCd > 0 ? `⚡ ${hero.skillCd.toFixed(1)}s` : `⚡ ${heroClassInfo.skillName}`;
    skillBtn.disabled = hero.skillCd > 0 || !hero.alive;

    const stairsDist = Math.hypot(hero.x - (floorState.stairs.x + 0.5), hero.y - (floorState.stairs.y + 0.5));
    const nextBtn = document.getElementById('btn-next-floor');
    nextBtn.hidden = !(st.canDescend && (stairsDist < 2.2 || floorState.monsters.every(m => !m.alive)));

    document.getElementById('class-picker').innerHTML = Object.values(Data.HERO_CLASSES).map(c => `
      <button type="button" class="class-btn${c.id === hero.classId ? ' is-active' : ''}" data-class="${c.id}">
        ${c.icon} ${c.name}
      </button>
    `).join('');

    document.getElementById('hero-summary').innerHTML = `
      <span class="pl-pill">⚔️ 攻击 ${hero.atk}</span>
      <span class="pl-pill">🛡️ 防御 ${hero.def}</span>
      <span class="pl-pill">👹 击败 ${saveData.monstersDefeated}</span>
      <span class="pl-pill pl-pill-gold">👑 Boss ${saveData.bossesDefeated}</span>
    `;

    const slotNames = { weapon: '武器', armor: '防具', trinket: '饰品' };
    document.getElementById('equipped-slots').innerHTML = ['weapon', 'armor', 'trinket'].map(slot => {
      const it = saveData.equipped[slot];
      if (!it) return `<div class="gear-card"><span>${slotNames[slot]}：空</span><small>开宝箱获取</small></div>`;
      return `<div class="gear-card rarity-${it.rarity}">
        <span>${slotNames[slot]}：${esc(it.name)}</span>
        <small>攻+${it.atk} 防+${it.def} 血+${it.hp}</small>
      </div>`;
    }).join('');

    document.getElementById('bag-list').innerHTML = saveData.inventory.length === 0
      ? '<p style="font-size:12px;color:#64748b;margin:4px 0">击败怪物或开启宝箱掉落普通/精良/史诗/传说装备！</p>'
      : saveData.inventory.slice().reverse().map(it => `
        <div class="gear-card rarity-${it.rarity}">
          <div>
            <div>${esc(it.name)}</div>
            <small>攻+${it.atk} 防+${it.def} 血+${it.hp}</small>
          </div>
          <button type="button" class="pl-btn pl-btn-sm" data-equip="${esc(it.id)}">装备</button>
        </div>
      `).join('');

    renderMinimap();
  }

  // 答题弹层
  const quizDialog = document.getElementById('quiz-dialog');
  function openQuiz(kind) {
    const qObj = game.drawQuiz(kind);
    const q = qObj.question;
    document.getElementById('quiz-title').textContent = kind === 'math' ? '🧮 数学答题强攻 (3.2x 暴击)' : '💚 英语答题回血 (+40% 生命)';
    document.getElementById('quiz-desc').textContent = kind === 'math'
      ? '答对即刻向最近敌人释放奥术暴击！答错也计入成长档案。'
      : '答对即可吟唱治愈圣歌，回复生命并叠加护盾！';
    document.getElementById('quiz-prompt').textContent = q.prompt;
    const fb = document.getElementById('quiz-feedback');
    fb.hidden = true;
    document.getElementById('quiz-options').innerHTML = q.options.map((opt, idx) => `
      <button type="button" class="quiz-opt" data-qopt="${idx}">${esc(opt)}</button>
    `).join('');
    quizDialog.showModal();
  }

  document.getElementById('quiz-options').addEventListener('click', e => {
    const btn = e.target.closest('[data-qopt]');
    if (!btn) return;
    const res = game.answerQuiz(Number(btn.dataset.qopt));
    const fb = document.getElementById('quiz-feedback');
    fb.hidden = false;
    if (res.isCorrect) {
      if (Audio) Audio.play(res.kind === 'math' ? 'skill' : 'heal');
      if (fx) fx.burst(canvas.width * 0.5, canvas.height * 0.45, res.kind === 'math' ? '#ffce53' : '#7fe4cd', 18);
      fb.style.color = '#16766b';
      fb.textContent = res.kind === 'math' ? `💥 强攻成功！造成 ${res.damage} 点暴击伤害！` : `💚 治愈成功！恢复 ${res.heal} 生命与 20 护盾！`;
      setTimeout(() => { if (quizDialog.open) quizDialog.close(); }, 650);
    } else {
      if (Audio) Audio.play('wrong');
      fb.style.color = '#dc2626';
      fb.textContent = `正确答案：${res.correctText}。${res.explain || ''}`;
      setTimeout(() => { if (quizDialog.open) quizDialog.close(); }, 1200);
    }
    renderUI();
  });

  document.getElementById('btn-close-quiz').addEventListener('click', () => {
    game.activeQuiz = null;
    quizDialog.close();
  });

  document.getElementById('class-picker').addEventListener('click', e => {
    const btn = e.target.closest('[data-class]');
    if (!btn) return;
    game.selectClass(btn.dataset.class);
    if (Audio) Audio.play('click');
    renderUI();
  });

  document.getElementById('bag-list').addEventListener('click', e => {
    const btn = e.target.closest('[data-equip]');
    if (!btn) return;
    game.equipItem(btn.dataset.equip);
    if (Audio) Audio.play('chest');
    renderUI();
  });

  document.getElementById('btn-skill').addEventListener('click', () => {
    const res = game.useActiveSkill();
    if (res.ok) {
      if (Audio) Audio.play('skill');
      if (fx) fx.burst(canvas.width * 0.5, canvas.height * 0.52, '#c4b5fd', 20);
      renderUI();
    }
  });
  document.getElementById('btn-math-atk').addEventListener('click', () => openQuiz('math'));
  document.getElementById('btn-eng-heal').addEventListener('click', () => openQuiz('english'));
  document.getElementById('btn-interact').addEventListener('click', () => {
    const res = game.interactNearby();
    if (res.ok) {
      if (Audio) Audio.play(res.type === 'stairs' ? 'warp' : 'chest');
      if (UI) UI.showToast(game.lastEvent, { type: 'reward' });
    } else if (UI) {
      UI.showToast(res.error, { icon: '🔍' });
    }
    renderUI();
  });
  document.getElementById('btn-next-floor').addEventListener('click', () => {
    const res = game.descendNextFloor();
    if (res.ok) {
      if (Audio) Audio.play('warp');
      if (UI) UI.showToast(game.lastEvent, { type: 'reward' });
      renderUI();
    } else if (UI) {
      UI.showToast(res.error, { type: 'error' });
    }
  });
  document.getElementById('btn-new-run').addEventListener('click', () => {
    game.startNewRun(game.hero.classId, 1);
    if (Audio) Audio.play('click');
    renderUI();
  });

  window.addEventListener('keydown', e => {
    if (quizDialog.open) return;
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); document.getElementById('btn-skill').click(); }
    if (e.code === 'KeyE') { document.getElementById('btn-interact').click(); }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  let uiAccum = 0;
  let elapsed = 0;
  const loop = Polish.createSmartLoop({
    maxFps: 60,
    onUpdate(dt) {
      if (quizDialog.open) return true;
      elapsed += dt;
      let dx = 0, dy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      if (joystick) {
        const jv = joystick.getVector();
        if (jv.active) { dx += jv.dx; dy += jv.dy; }
      }
      const { events } = game.tick(dt, { dx, dy });
      if (fx) fx.update(dt);
      for (const ev of events) {
        if (ev.type === 'hero-attack') {
          if (Audio) Audio.play('hit');
          if (fx) fx.floatText(canvas.width * 0.5, canvas.height * 0.4, `-${ev.damage}`, '#ffce53');
        } else if (ev.type === 'sprite-assist') {
          if (Audio) Audio.play('chime');
          if (fx) fx.floatText(canvas.width * 0.44, canvas.height * 0.36, `${ev.partner.emoji}-${ev.damage}`, '#7fe4cd');
        } else if (ev.type === 'hero-hit') {
          if (Audio) Audio.play('wrong');
        }
      }
      uiAccum += dt;
      if (uiAccum >= 0.25 || events.length > 0) {
        uiAccum = 0;
        renderUI();
      }
      return true;
    },
    onRender() {
      render3DScene(elapsed);
    }
  });

  renderUI();
  loop.start();
})();
