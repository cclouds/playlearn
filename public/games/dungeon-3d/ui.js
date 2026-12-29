/* PlayLearn V7.5 · 3D 地牢大冒险增强光影与立体角色渲染引擎
 * 升级：动态火把暖光与火星粒子、石砖浮雕立体墙壁、紫光符文隐藏缝、
 * 战士/法师/弓箭手三职业立体 3D 模型、多形态立体怪物与魔王、原创矢量精灵伴战、平滑跟随相机
 */
(function () {
  const Engine = window.Dungeon3DEngine;
  const Data = window.Dungeon3DData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const SpriteArt = window.PlayLearnSpriteArt;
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
  let paused = false;
  let attackFlash = 0;
  let shakeMag = 0;
  let walkCycle = 0;
  let isMoving = false;
  let shownDefeatModal = false;

  const smoothCam = { x: game.hero.x, z: game.hero.y + 5.6 };

  if (window.PlayLearnShell && typeof window.PlayLearnShell.setHandlers === 'function') {
    window.PlayLearnShell.setHandlers({
      onPauseChange: p => { paused = Boolean(p); },
      onRestart: () => {
        shownDefeatModal = false;
        game.startNewRun(game.hero.classId, 1);
        renderUI();
      }
    });
  }

  if (Polish && Polish.VirtualJoystick) {
    joystick = new Polish.VirtualJoystick(document.getElementById('dungeon-joystick'), { maxRadius: 34 });
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function project3D(wx, wy, wz, cam, w, h) {
    const dx = wx - cam.x;
    const dy = wy - cam.y;
    const forward = cam.z - wz; // 相机位于 +Z 朝向 -Z 俯视地牢
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const ry = dy * cp + forward * sp;
    const rz = forward * cp - dy * sp;
    if (rz < 0.35) return null;
    const fov = Math.min(w, h) * 1.05;
    return {
      sx: w * 0.5 + (dx * fov) / rz,
      sy: h * 0.52 - (ry * fov) / rz,
      depth: rz,
      scale: fov / rz
    };
  }

  function drawQuad(pts, fill, stroke, lw) {
    if (pts.some(p => !p)) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.1;
      ctx.stroke();
    }
  }

  function draw3DWallBox(gx, gz, hY, topCol, frontCol, sideCol, cracked, cam, w, h, timeSec) {
    const p = (x, y, z) => project3D(x, y, z, cam, w, h);
    const b00 = p(gx, 0, gz), b10 = p(gx + 1, 0, gz), b11 = p(gx + 1, 0, gz + 1), b01 = p(gx, 0, gz + 1);
    const t00 = p(gx, hY, gz), t10 = p(gx + 1, hY, gz), t11 = p(gx + 1, hY, gz + 1), t01 = p(gx, hY, gz + 1);
    if (!b00 || !t11) return;
    drawQuad([b01, b11, t11, t01], frontCol, 'rgba(10,14,28,0.45)', 1.2);
    // 砖缝细节横线
    const mid0 = p(gx, hY * 0.52, gz + 1);
    const mid1 = p(gx + 1, hY * 0.52, gz + 1);
    if (mid0 && mid1) {
      ctx.strokeStyle = cracked ? 'rgba(216,180,254,0.85)' : 'rgba(15,23,42,0.35)';
      ctx.lineWidth = cracked ? 2.2 : 1;
      ctx.beginPath(); ctx.moveTo(mid0.sx, mid0.sy); ctx.lineTo(mid1.sx, mid1.sy); ctx.stroke();
    }
    if (cam.x < gx + 0.5) drawQuad([b00, b01, t01, t00], sideCol, 'rgba(10,14,28,0.42)', 1);
    else drawQuad([b11, b10, t10, t11], sideCol, 'rgba(10,14,28,0.42)', 1);
    drawQuad([t00, t10, t11, t01], topCol, 'rgba(255,255,255,0.08)', 1);

    // 紫光符文隐藏墙闪烁裂缝
    if (cracked && b01 && t11) {
      const cx = (b01.sx + t11.sx) * 0.5;
      const cy = (b01.sy + t11.sy) * 0.5;
      ctx.strokeStyle = `rgba(233, 213, 255, ${(0.65 + 0.35 * Math.sin(timeSec * 5)).toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 12); ctx.lineTo(cx + 3, cy - 2); ctx.lineTo(cx - 5, cy + 10);
      ctx.stroke();
    }
  }

  function draw3DChest(c, cam, w, h, timeSec) {
    const p = (x, y, z) => project3D(x, y, z, cam, w, h);
    const gx = c.x + 0.18, gz = c.y + 0.18, sz = 0.64;
    const hY = c.opened ? 0.28 : 0.58;
    const b00 = p(gx, 0, gz), b10 = p(gx + sz, 0, gz), b11 = p(gx + sz, 0, gz + sz), b01 = p(gx, 0, gz + sz);
    const t00 = p(gx, hY, gz), t10 = p(gx + sz, hY, gz), t11 = p(gx + sz, hY, gz + sz), t01 = p(gx, hY, gz + sz);
    if (!b00 || !t11) return;
    const topC = c.opened ? '#64748b' : (c.isSecret ? '#c084fc' : '#ffbe2e');
    const frontC = c.opened ? '#475569' : (c.isSecret ? '#7c3aed' : '#b45309');
    const sideC = c.opened ? '#334155' : (c.isSecret ? '#5b21b6' : '#78350f');
    drawQuad([b01, b11, t11, t01], frontC, '#1e1b4b', 1.2);
    if (cam.x < gx + sz * 0.5) drawQuad([b00, b01, t01, t00], sideC, '#1e1b4b', 1);
    else drawQuad([b11, b10, t10, t11], sideC, '#1e1b4b', 1);
    drawQuad([t00, t10, t11, t01], topC, '#fef08a', 1.3);
    if (!c.opened) {
      const mid = p(gx + sz * 0.5, hY + 0.22, gz + sz * 0.5);
      if (mid) {
        const g = ctx.createRadialGradient(mid.sx, mid.sy, 2, mid.sx, mid.sy, 24);
        g.addColorStop(0, `rgba(255,224,102,${(0.55 + 0.25 * Math.sin(timeSec * 4)).toFixed(2)})`);
        g.addColorStop(1, 'rgba(255,224,102,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(mid.sx, mid.sy, 24, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawHeroModel3D(hero, info, cam, w, h, timeSec, reduced) {
    const bob = reduced ? 0 : (isMoving ? Math.abs(Math.sin(walkCycle)) * 0.1 : Math.sin(timeSec * 3.4) * 0.04);
    const baseP = project3D(hero.x, 0.02, hero.y, cam, w, h);
    const bodyP = project3D(hero.x, 0.58 + bob, hero.y, cam, w, h);
    const headP = project3D(hero.x, 1.05 + bob, hero.y, cam, w, h);
    if (!baseP || !bodyP || !headP) return;
    const r = Math.max(11, Math.min(34, bodyP.scale * 0.29));

    // 温暖火把地面光环
    const aura = ctx.createRadialGradient(baseP.sx, baseP.sy, 2, baseP.sx, baseP.sy, r * 2.6);
    aura.addColorStop(0, 'rgba(255, 206, 83, 0.42)');
    aura.addColorStop(1, 'rgba(255, 206, 83, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.ellipse(baseP.sx, baseP.sy, r * 2.4, r * 1.05, 0, 0, Math.PI * 2); ctx.fill();

    // 披风
    ctx.fillStyle = hero.classId === 'mage' ? '#5b50e6' : (hero.classId === 'archer' ? '#0f766e' : '#b91c1c');
    ctx.beginPath();
    ctx.moveTo(bodyP.sx - r * 0.65, bodyP.sy - r * 0.2);
    ctx.lineTo(bodyP.sx + r * 0.65, bodyP.sy - r * 0.2);
    ctx.lineTo(bodyP.sx + r * 0.85, baseP.sy - r * 0.1);
    ctx.lineTo(bodyP.sx - r * 0.85, baseP.sy - r * 0.1);
    ctx.closePath(); ctx.fill();

    // 护甲身体
    ctx.fillStyle = info.color || '#38bdf8';
    ctx.beginPath(); ctx.roundRect(bodyP.sx - r * 0.58, bodyP.sy - r * 0.45, r * 1.16, r * 1.12, r * 0.36); ctx.fill();

    // 头部与职业头饰
    const hr = r * 0.72;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(headP.sx, headP.sy, hr, 0, Math.PI * 2); ctx.fill();
    if (hero.classId === 'mage') {
      ctx.fillStyle = '#5b50e6';
      ctx.beginPath(); ctx.moveTo(headP.sx - hr * 1.25, headP.sy - hr * 0.2); ctx.lineTo(headP.sx, headP.sy - hr * 2.1); ctx.lineTo(headP.sx + hr * 1.25, headP.sy - hr * 0.2); ctx.closePath(); ctx.fill();
      // 法杖水晶
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bodyP.sx + r * 0.82, baseP.sy - 4); ctx.lineTo(bodyP.sx + r * 0.92, headP.sy - hr * 0.9); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(bodyP.sx + r * 0.92, headP.sy - hr * 1.05, r * 0.32, 0, Math.PI * 2); ctx.fill();
    } else if (hero.classId === 'archer') {
      ctx.fillStyle = '#1fc79a';
      ctx.beginPath(); ctx.arc(headP.sx, headP.sy - hr * 0.12, hr * 1.08, Math.PI, 0); ctx.closePath(); ctx.fill();
      // 长弓
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bodyP.sx + r * 0.75, bodyP.sy, r * 0.75, -1.1, 1.1); ctx.stroke();
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(headP.sx, headP.sy - hr * 0.15, hr * 1.08, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffbe2e';
      ctx.fillRect(headP.sx - hr * 0.16, headP.sy - hr * 1.4, hr * 0.32, hr * 0.65);
      // 光剑与盾牌
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(3, r * 0.24); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bodyP.sx + r * 0.62, bodyP.sy + r * 0.1); ctx.lineTo(bodyP.sx + r * 1.35, bodyP.sy - r * 0.85); ctx.stroke();
      ctx.fillStyle = '#ffbe2e'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(bodyP.sx - r * 1.05, bodyP.sy - r * 0.25, r * 0.56, r * 0.86, r * 0.2); ctx.fill(); ctx.stroke();
    }

    // 护盾球体光效
    if (hero.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bodyP.sx, bodyP.sy - r * 0.2, r * 1.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (attackFlash > 0) {
      ctx.strokeStyle = `rgba(255, 224, 102, ${attackFlash.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bodyP.sx, bodyP.sy - r * 0.1, r * 1.85, -1.2, 0.9); ctx.stroke();
    }
  }

  function drawMonsterModel3D(m, cam, w, h, timeSec, reduced) {
    const bob = reduced ? 0 : Math.sin(timeSec * 4.2 + m.x * 2) * 0.08;
    const bp = project3D(m.x, 0.02, m.y, cam, w, h);
    const mp = project3D(m.x, (m.isBoss ? 0.95 : 0.58) + bob, m.y, cam, w, h);
    if (!bp || !mp) return;
    const r = Math.max(12, Math.min(54, mp.scale * (m.isBoss ? 0.54 : 0.29)));

    // 投影与魔王威胁光环
    ctx.fillStyle = m.isBoss ? 'rgba(239, 68, 68, 0.34)' : 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(bp.sx, bp.sy, r * 1.05, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();

    // 立体渐变躯体
    const mainCol = m.slowTimer > 0 ? '#38bdf8' : (m.color || '#ef4444');
    const grad = ctx.createRadialGradient(mp.sx - r * 0.3, mp.sy - r * 0.3, r * 0.15, mp.sx, mp.sy, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, mainCol);
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (m.isBoss) {
      ctx.arc(mp.sx, mp.sy, r, 0, Math.PI * 2);
    } else {
      ctx.ellipse(mp.sx, mp.sy + r * 0.12, r, r * 0.86, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    // 角 / 魔王王冠
    ctx.fillStyle = m.isBoss ? '#ffbe2e' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(mp.sx - r * 0.72, mp.sy - r * 0.42); ctx.lineTo(mp.sx - r * 1.05, mp.sy - r * 1.25); ctx.lineTo(mp.sx - r * 0.25, mp.sy - r * 0.8); ctx.closePath();
    ctx.moveTo(mp.sx + r * 0.72, mp.sy - r * 0.42); ctx.lineTo(mp.sx + r * 1.05, mp.sy - r * 1.25); ctx.lineTo(mp.sx + r * 0.25, mp.sy - r * 0.8); ctx.closePath();
    ctx.fill();

    // 发光威严双眼
    ctx.fillStyle = m.isBoss ? '#fef08a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(mp.sx - r * 0.32, mp.sy - r * 0.08, r * 0.18, 0, Math.PI * 2);
    ctx.arc(mp.sx + r * 0.32, mp.sy - r * 0.08, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(mp.sx - r * 0.3, mp.sy - r * 0.08, r * 0.08, 0, Math.PI * 2);
    ctx.arc(mp.sx + r * 0.3, mp.sy - r * 0.08, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // 圆角立体血条
    const bw = Math.max(38, r * 2.2);
    const bx = mp.sx - bw / 2;
    const by = mp.sy - r - 15;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, 7, 4); ctx.fill();
    ctx.fillStyle = m.isBoss ? '#ffbe2e' : '#ff6b4a';
    ctx.beginPath(); ctx.roundRect(bx + 1, by + 1, Math.max(2, (bw - 2) * Math.max(0, m.hp / m.maxHp)), 5, 3); ctx.fill();
  }

  function render3DScene(timeSec) {
    const st = game.getState();
    const { hero, floorState, partner, projectiles } = st;
    const rect = canvas.getBoundingClientRect();
    const logicalW = Math.max(320, Math.round(rect.width || 840));
    const logicalH = Math.max(240, Math.round(rect.height || 480));
    const setup = Polish && Polish.setupHiDpiCanvas ? Polish.setupHiDpiCanvas(canvas, logicalW, logicalH) : null;
    const w = setup ? setup.width : canvas.width;
    const h = setup ? setup.height : canvas.height;
    const reduced = UI && UI.isReducedMotion && UI.isReducedMotion();

    // 深邃氛围地牢背景
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, floorState.isBossFloor ? '#27102a' : '#0f162a');
    bg.addColorStop(1, '#1d2642');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const sxOff = (!reduced && shakeMag > 0.01) ? (Math.random() - 0.5) * shakeMag * 8 : 0;
    const syOff = (!reduced && shakeMag > 0.01) ? (Math.random() - 0.5) * shakeMag * 6 : 0;
    const flicker = reduced ? 1 : 0.94 + Math.sin(timeSec * 11) * 0.06;

    const cam = {
      x: smoothCam.x + sxOff * 0.02,
      y: 5.4 + syOff * 0.02,
      z: smoothCam.z,
      pitch: 0.68
    };

    const minGX = Math.max(0, Math.floor(hero.x - 6));
    const maxGX = Math.min(Data.GRID_W - 1, Math.ceil(hero.x + 6));
    const minGZ = Math.max(0, Math.floor(hero.y - 6));
    const maxGZ = Math.min(Data.GRID_H - 1, Math.ceil(hero.y + 5));
    const drawList = [];

    for (let gz = minGZ; gz <= maxGZ; gz++) {
      for (let gx = minGX; gx <= maxGX; gx++) {
        const tile = floorState.grid[gz][gx];
        const dist = Math.hypot(gx + 0.5 - hero.x, gz + 0.5 - hero.y);
        const light = Math.max(0.24, (1 - dist / 8.2) * flicker);
        if (tile !== Data.TILE.WALL && tile !== Data.TILE.CRACKED) {
          const p0 = project3D(gx, 0, gz, cam, w, h);
          const p1 = project3D(gx + 1, 0, gz, cam, w, h);
          const p2 = project3D(gx + 1, 0, gz + 1, cam, w, h);
          const p3 = project3D(gx, 0, gz + 1, cam, w, h);
          const isSecret = tile === Data.TILE.SECRET_FLOOR;
          const isStairs = tile === Data.TILE.STAIRS;
          // 暖色火把近光混合石板冷灰
          const warmR = Math.round(78 * light + 36 * Math.max(0, light - 0.5));
          const warmG = Math.round(86 * light + 20 * Math.max(0, light - 0.5));
          const warmB = Math.round(112 * light);
          const alt = (gx + gz) % 2 === 0 ? 1.0 : 0.86;
          const baseColor = isStairs
            ? `rgba(31, 199, 154, ${(0.45 + light * 0.5).toFixed(2)})`
            : (isSecret
                ? `rgba(168, 85, 247, ${(0.38 + light * 0.5).toFixed(2)})`
                : `rgb(${Math.round(warmR * alt)},${Math.round(warmG * alt)},${Math.round(warmB * alt)})`);
          drawQuad([p0, p1, p2, p3], baseColor, 'rgba(15,23,42,0.32)', 1);

          // 传送阶梯符文魔法阵
          if (isStairs) {
            const sp = project3D(gx + 0.5, 0.04, gz + 0.5, cam, w, h);
            if (sp) {
              ctx.strokeStyle = '#a7f3d0';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(sp.sx, sp.sy, sp.scale * 0.38, sp.scale * 0.16, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
        if (tile === Data.TILE.WALL || tile === Data.TILE.CRACKED) {
          drawList.push({ depth: gz + 0.5, kind: 'wall', gx, gz, cracked: tile === Data.TILE.CRACKED, light });
        }
      }
    }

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
      const px = hero.x - 0.68 + Math.cos(timeSec * 2.4) * 0.14;
      const pz = hero.y - 0.35 + Math.sin(timeSec * 2.4) * 0.14;
      drawList.push({ depth: pz, kind: 'partner', partner, x: px, z: pz });
    }

    drawList.sort((a, b) => a.depth - b.depth);

    for (const item of drawList) {
      if (item.kind === 'wall') {
        const l = item.light;
        const top = item.cracked ? '#8b5cf6' : `rgb(${Math.round(88 * l)},${Math.round(98 * l)},${Math.round(128 * l)})`;
        const front = item.cracked ? '#6d28d9' : `rgb(${Math.round(58 * l)},${Math.round(68 * l)},${Math.round(96 * l)})`;
        const side = item.cracked ? '#4c1d95' : `rgb(${Math.round(42 * l)},${Math.round(50 * l)},${Math.round(74 * l)})`;
        draw3DWallBox(item.gx, item.gz, 1.08, top, front, side, item.cracked, cam, w, h, timeSec);
      } else if (item.kind === 'chest') {
        draw3DChest(item.chest, cam, w, h, timeSec);
      } else if (item.kind === 'hero') {
        drawHeroModel3D(hero, st.heroClassInfo, cam, w, h, timeSec, reduced);
      } else if (item.kind === 'partner') {
        const bob = 0.88 + (reduced ? 0 : Math.sin(timeSec * 4.5) * 0.14);
        const pp = project3D(item.x, bob, item.z, cam, w, h);
        if (pp) {
          const r = Math.max(10, Math.min(24, pp.scale * 0.24));
          if (SpriteArt && typeof SpriteArt.drawSpriteOnCanvas === 'function') {
            SpriteArt.drawSpriteOnCanvas(ctx, pp.sx, pp.sy, r, item.partner.id, item.partner.stage || 1, timeSec);
          }
        }
      } else if (item.kind === 'monster') {
        drawMonsterModel3D(item.monster, cam, w, h, timeSec, reduced);
      }
    }

    // 能量光束弹道（双层柔光）
    for (const pr of projectiles) {
      const a = project3D(pr.x, 0.72, pr.y, cam, w, h);
      const b = project3D(pr.tx, 0.72, pr.ty, cam, w, h);
      if (a && b) {
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.45;
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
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
        else if (t === Data.TILE.STAIRS) mctx.fillStyle = '#1fc79a';
        else if (t === Data.TILE.CRACKED) mctx.fillStyle = '#9333ea';
        else if (t === Data.TILE.SECRET_FLOOR) mctx.fillStyle = floorState.secretUnlocked ? '#a78bfa' : '#0f172a';
        else continue;
        mctx.fillRect(x * cw + 1, y * ch + 1, cw - 2, ch - 2);
      }
    }
    for (const c of floorState.chests) {
      if (c.opened || (c.isSecret && !floorState.secretUnlocked)) continue;
      mctx.fillStyle = '#ffbe2e';
      mctx.fillRect(c.x * cw + 3, c.y * ch + 3, cw - 6, ch - 6);
    }
    for (const m of floorState.monsters) {
      if (!m.alive) continue;
      mctx.fillStyle = m.isBoss ? '#f97316' : '#ef4444';
      mctx.beginPath(); mctx.arc(m.x * cw, m.y * ch, m.isBoss ? 6 : 4, 0, Math.PI * 2); mctx.fill();
    }
    mctx.fillStyle = '#fde047';
    mctx.beginPath(); mctx.arc(hero.x * cw, hero.y * ch, 5, 0, Math.PI * 2); mctx.fill();
  }

  function renderUI() {
    const st = game.getState();
    const { hero, heroClassInfo, floorState, partner, saveData } = st;
    const profile = Profile ? Profile.loadProfile(storage) : null;

    document.getElementById('hud-floor').textContent = `第 ${floorState.floor} 层 · 最高 ${saveData.bestFloor}F`;
    document.getElementById('hud-coins').textContent = `金币 ${(profile && profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('hud-hp-label').textContent = `生命 ${hero.hp}/${hero.maxHp} · 护盾 ${hero.shield}`;
    document.getElementById('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100))}%`;
    document.getElementById('hud-shield-bar').style.width = `${Math.max(0, Math.min(100, (hero.shield / 80) * 100))}%`;
    document.getElementById('hud-sprite-label').textContent = partner
      ? `助战：${partner.name} Lv.${partner.level} (+${partner.assistDamage}伤)`
      : '助战精灵：去精灵图鉴设置跟随伙伴';

    const openedCount = floorState.chests.filter(c => c.opened).length;
    document.getElementById('hud-room-info').textContent = `宝箱 ${openedCount}/${floorState.chests.length} · 隐藏房 ${floorState.secretUnlocked ? '已开' : '未发现'}`;
    document.getElementById('combat-log').textContent = st.lastEvent;

    const skillBtn = document.getElementById('btn-skill');
    skillBtn.textContent = hero.skillCd > 0 ? `冷却 ${hero.skillCd.toFixed(1)}s` : heroClassInfo.skillName;
    skillBtn.disabled = hero.skillCd > 0 || !hero.alive;

    const stairsDist = Math.hypot(hero.x - (floorState.stairs.x + 0.5), hero.y - (floorState.stairs.y + 0.5));
    const nextBtn = document.getElementById('btn-next-floor');
    nextBtn.hidden = !(st.canDescend && (stairsDist < 2.2 || floorState.monsters.every(m => !m.alive)));

    document.getElementById('class-picker').innerHTML = Object.values(Data.HERO_CLASSES).map(c => `
      <button type="button" class="class-btn${c.id === hero.classId ? ' is-active' : ''}" data-class="${c.id}">
        ${esc(c.name)}
      </button>
    `).join('');

    document.getElementById('hero-summary').innerHTML = `
      <span class="pl-pill">攻击 ${hero.atk}</span>
      <span class="pl-pill">防御 ${hero.def}</span>
      <span class="pl-pill">击败 ${saveData.monstersDefeated}</span>
      <span class="pl-pill pl-pill-gold">Boss ${saveData.bossesDefeated}</span>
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
      ? '<p style="font-size:12px;color:var(--pl-muted);margin:4px 0">击败怪物或开启宝箱掉落四品质装备！</p>'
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

    if (!hero.alive && !shownDefeatModal && window.PlayLearnShell && typeof window.PlayLearnShell.showResult === 'function') {
      shownDefeatModal = true;
      window.PlayLearnShell.showResult({
        title: `止步第 ${floorState.floor} 层`,
        subtitle: '调整装备或切换职业，再次挑战地牢深处吧！',
        stars: floorState.floor >= 5 ? 3 : (floorState.floor >= 3 ? 2 : 1),
        stats: [
          { label: '到达层数', value: `${floorState.floor}F` },
          { label: '最高纪录', value: `${saveData.bestFloor}F` },
          { label: '击败怪物', value: saveData.monstersDefeated }
        ],
        continueLabel: false,
        onReplay: () => {
          shownDefeatModal = false;
          game.startNewRun(game.hero.classId, 1);
          renderUI();
        }
      });
    }
  }

  const quizDialog = document.getElementById('quiz-dialog');
  function openQuiz(kind) {
    const qObj = game.drawQuiz(kind);
    const q = qObj.question;
    document.getElementById('quiz-title').textContent = kind === 'math' ? '数学答题强攻 (3.2x 暴击)' : '英语答题回血 (+40% 生命)';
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
      attackFlash = 1.0;
      shakeMag = res.kind === 'math' ? 1.0 : 0;
      if (fx) fx.burst(canvas.clientWidth * 0.5, canvas.clientHeight * 0.45, res.kind === 'math' ? '#ffbe2e' : '#1fc79a', 18);
      fb.style.color = '#0f6853';
      fb.textContent = res.kind === 'math' ? `强攻成功！造成 ${res.damage} 点暴击伤害！` : `治愈成功！恢复 ${res.heal} 生命与 20 护盾！`;
      setTimeout(() => { if (quizDialog.open) quizDialog.close(); }, 650);
    } else {
      if (Audio) Audio.play('wrong');
      fb.style.color = '#cc4425';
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
    shownDefeatModal = false;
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
      attackFlash = 1.0;
      shakeMag = 0.7;
      if (Audio) Audio.play('skill');
      if (fx) fx.burst(canvas.clientWidth * 0.5, canvas.clientHeight * 0.52, '#c4b5fd', 20);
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
      UI.showToast(res.error);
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
    shownDefeatModal = false;
    game.startNewRun(game.hero.classId, 1);
    if (Audio) Audio.play('click');
    renderUI();
  });

  window.addEventListener('keydown', e => {
    if (quizDialog.open || paused) return;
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
      if (quizDialog.open || paused) return false;
      elapsed += dt;
      attackFlash = Math.max(0, attackFlash - dt * 3.2);
      shakeMag = Math.max(0, shakeMag - dt * 4.5);

      let dx = 0, dy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      if (joystick) {
        const jv = joystick.getVector();
        if (jv.active) { dx += jv.dx; dy += jv.dy; }
      }
      isMoving = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05;
      if (isMoving) walkCycle += dt * 11;

      const { events } = game.tick(dt, { dx, dy });
      smoothCam.x += (game.hero.x - smoothCam.x) * Math.min(1, dt * 9);
      smoothCam.z += (game.hero.y + 5.6 - smoothCam.z) * Math.min(1, dt * 9);

      if (fx) fx.update(dt);
      for (const ev of events) {
        if (ev.type === 'hero-attack') {
          attackFlash = 0.85;
          if (Audio) Audio.play('hit');
          if (fx) fx.floatText(canvas.clientWidth * 0.5, canvas.clientHeight * 0.4, `-${ev.damage}`, '#ffbe2e');
        } else if (ev.type === 'sprite-assist') {
          if (Audio) Audio.play('chime');
          if (fx) fx.floatText(canvas.clientWidth * 0.44, canvas.clientHeight * 0.36, `-${ev.damage}`, '#7fe4cd');
        } else if (ev.type === 'hero-hit') {
          shakeMag = 0.6;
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
