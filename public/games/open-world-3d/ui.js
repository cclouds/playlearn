/* PlayLearn V7.5 · 3D 开放学习世界增强透视 3D 渲染引擎
 * 升级：定向光照坡面着色、远景大气雾效、多层立体地标建筑、3D 树木/路灯/水波生态、
 * 关节动画 3D 角色与 NPC、原创矢量精灵伴飞、弹簧阻尼平滑相机与 HiDPI 自适应
 */
(function () {
  const Engine = window.OpenWorld3DEngine;
  const Data = window.OpenWorld3DData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const SpriteArt = window.PlayLearnSpriteArt;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const game = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const canvas = document.getElementById('world3d-canvas');
  const ctx = canvas.getContext('2d');
  const keys = new Set();
  let firstPerson = false;
  let camPitch = 0.28;
  let animT = 0;
  let walkCycle = 0;
  let isMoving = false;
  let paused = false;

  // 平滑阻尼相机状态
  const smoothCam = {
    x: game.player.x,
    y: game.player.y + 5.6,
    z: game.player.z + 12.2,
    yaw: game.player.yaw,
    pitch: camPitch
  };

  if (window.PlayLearnShell && typeof window.PlayLearnShell.setHandlers === 'function') {
    window.PlayLearnShell.setHandlers({
      onPauseChange: p => { paused = Boolean(p); }
    });
  }

  let joystick = null;
  if (Polish && Polish.VirtualJoystick) {
    joystick = new Polish.VirtualJoystick(document.getElementById('w3d-joystick'), { maxRadius: 34 });
  }
  if (Polish && Polish.bindPointerDrag) {
    Polish.bindPointerDrag(canvas, {
      onMove({ dx, dy }) {
        game.player.yaw += dx * 0.0065;
        camPitch = Math.max(0.08, Math.min(0.62, camPitch + dy * 0.0038));
      }
    });
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // 生成固定生态 3D 装饰物（松树、阔叶树、岩石、夜晚路灯）避免遮挡地标
  const WORLD_PROPS = [];
  (function seedProps() {
    for (let i = 0; i < 46; i++) {
      const ang = i * 2.39996;
      const dist = 13 + (i % 7) * 6.8 + (i * 1.1) % 5;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (Math.hypot(x, z) < 11) continue;
      if (x > 10 && z > 18) continue; // 海湾水面不种树
      const nearLm = Data.LANDMARKS && Data.LANDMARKS.some(lm => Math.hypot(lm.x - x, lm.z - z) < 7.2);
      if (nearLm) continue;
      const kind = i % 5 === 0 ? 'lamp' : (i % 3 === 0 ? 'rock' : (i % 2 === 0 ? 'pine' : 'oak'));
      WORLD_PROPS.push({ x, z, kind, scale: 0.85 + (i % 4) * 0.14 });
    }
  })();

  const weatherDrops = Array.from({ length: 70 }, (_, i) => ({
    x: (i * 53) % 960,
    y: (i * 37) % 540,
    spd: 145 + (i % 5) * 42
  }));

  function lerp(a, b, t) { return a + (b - a) * t; }

  function shadeHex(hex, factor) {
    const h = String(hex || '#6651ce').replace('#', '');
    if (h.length !== 6) return hex;
    const r = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(0, 2), 16) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(2, 4), 16) * factor)));
    const b = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(4, 6), 16) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function blendColor(rgbStr, fogRgb, fogAmt) {
    const m = rgbStr.match(/\d+/g);
    if (!m || m.length < 3) return rgbStr;
    const r = Math.round(lerp(Number(m[0]), fogRgb[0], fogAmt));
    const g = Math.round(lerp(Number(m[1]), fogRgb[1], fogAmt));
    const b = Math.round(lerp(Number(m[2]), fogRgb[2], fogAmt));
    return `rgb(${r},${g},${b})`;
  }

  function hexToRgbTuple(hex) {
    const h = String(hex || '#bae6fd').replace('#', '');
    if (h.length !== 6) return [186, 230, 253];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function updateSmoothCamera(dt) {
    const p = game.player;
    const dist = firstPerson ? 0.22 : 12.2;
    const height = firstPerson ? 1.85 : 5.7;
    const bob = (!firstPerson && isMoving && !(UI && UI.isReducedMotion())) ? Math.sin(walkCycle * 2) * 0.1 : 0;
    const targetX = p.x - Math.sin(p.yaw) * dist;
    const targetZ = p.z + Math.cos(p.yaw) * dist;
    const groundAtCam = Data.terrainHeight(targetX, targetZ);
    const targetY = Math.max(groundAtCam + 1.6, p.y + height + bob);
    const alpha = Math.min(1, dt * 10);
    smoothCam.x = lerp(smoothCam.x, targetX, alpha);
    smoothCam.y = lerp(smoothCam.y, targetY, alpha);
    smoothCam.z = lerp(smoothCam.z, targetZ, alpha);
    smoothCam.yaw = lerp(smoothCam.yaw, p.yaw, Math.min(1, dt * 14));
    smoothCam.pitch = lerp(smoothCam.pitch, firstPerson ? camPitch * 0.42 : camPitch, alpha);
  }

  function project(wx, wy, wz, cam, w, h) {
    const dx = wx - cam.x;
    const dy = wy - cam.y;
    const dz = wz - cam.z;
    const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
    const rx = dx * cy - dz * sy;
    const rz0 = dx * sy + dz * cy;
    const forward = -rz0;
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const py = dy * cp + forward * sp;
    const pz = forward * cp - dy * sp;
    if (pz < 0.65) return null;
    const fov = Math.min(w, h) * 1.08;
    return {
      sx: w * 0.5 + (rx * fov) / pz,
      sy: h * 0.54 - (py * fov) / pz,
      depth: pz,
      scale: fov / pz
    };
  }

  function drawPoly(pts, fill, stroke, lw) {
    if (pts.some(p => !p)) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1;
      ctx.stroke();
    }
  }

  function getActiveSpritePartner() {
    if (!Profile) return null;
    const prof = Profile.loadProfile(storage);
    const codex = prof && prof.spriteCodex;
    if (!codex || !codex.activePartnerId || !codex.owned || !codex.owned[codex.activePartnerId]) return null;
    return codex.owned[codex.activePartnerId];
  }

  function drawArticulatedHero(cam, w, h, reduced) {
    const p = game.player;
    const groundY = Data.terrainHeight(p.x, p.z);
    const shadowP = project(p.x, groundY + 0.04, p.z, cam, w, h);
    const jumpH = Math.max(0, p.y - groundY);
    const swing = (isMoving && !reduced) ? Math.sin(walkCycle) * 0.34 : 0;
    const bob = (isMoving && !reduced) ? Math.abs(Math.sin(walkCycle)) * 0.12 : Math.sin(animT * 2.6) * 0.04;
    const footP = project(p.x, p.y + 0.15, p.z, cam, w, h);
    const bodyP = project(p.x, p.y + 1.05 + bob, p.z, cam, w, h);
    const headP = project(p.x, p.y + 1.85 + bob, p.z, cam, w, h);
    if (!bodyP || !headP) return;
    const s = bodyP.scale;

    // 接触投影（跳起时投影柔和缩小）
    if (shadowP) {
      const shScale = Math.max(0.45, 1 - jumpH * 0.18);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(shadowP.sx, shadowP.sy, Math.max(8, shadowP.scale * 0.56 * shScale), Math.max(3, shadowP.scale * 0.22 * shScale), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const rBody = Math.max(9, Math.min(34, s * 0.42));
    const rHead = Math.max(8, Math.min(28, headP.scale * 0.34));

    // 双腿摆动
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = Math.max(3, rBody * 0.3);
    ctx.lineCap = 'round';
    const legBaseY = footP ? footP.sy : bodyP.sy + rBody * 1.15;
    ctx.beginPath();
    ctx.moveTo(bodyP.sx - rBody * 0.3, bodyP.sy + rBody * 0.45);
    ctx.lineTo(bodyP.sx - rBody * 0.35 - swing * rBody * 0.5, legBaseY);
    ctx.moveTo(bodyP.sx + rBody * 0.3, bodyP.sy + rBody * 0.45);
    ctx.lineTo(bodyP.sx + rBody * 0.35 + swing * rBody * 0.5, legBaseY);
    ctx.stroke();

    // 探险背包
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(bodyP.sx - rBody * 0.72, bodyP.sy - rBody * 0.42, rBody * 1.44, rBody * 0.96, rBody * 0.3);
    ctx.fill();

    // 立体躯干（活力珊瑚橙探险夹克 + 白色衣领）
    const jacketGrad = ctx.createLinearGradient(bodyP.sx - rBody, bodyP.sy - rBody, bodyP.sx + rBody, bodyP.sy + rBody);
    jacketGrad.addColorStop(0, '#ff8569');
    jacketGrad.addColorStop(1, '#e04f32');
    ctx.fillStyle = jacketGrad;
    ctx.beginPath();
    ctx.roundRect(bodyP.sx - rBody * 0.58, bodyP.sy - rBody * 0.55, rBody * 1.16, rBody * 1.18, rBody * 0.42);
    ctx.fill();

    // 摆动手臂
    ctx.strokeStyle = '#ff6b4a';
    ctx.lineWidth = Math.max(2.5, rBody * 0.26);
    ctx.beginPath();
    ctx.moveTo(bodyP.sx - rBody * 0.55, bodyP.sy - rBody * 0.25);
    ctx.lineTo(bodyP.sx - rBody * 0.85, bodyP.sy + rBody * 0.35 + swing * rBody * 0.45);
    ctx.moveTo(bodyP.sx + rBody * 0.55, bodyP.sy - rBody * 0.25);
    ctx.lineTo(bodyP.sx + rBody * 0.85, bodyP.sy + rBody * 0.35 - swing * rBody * 0.45);
    ctx.stroke();

    // 头部与探险鸭舌帽
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(headP.sx, headP.sy, rHead, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b50e6';
    ctx.beginPath();
    ctx.arc(headP.sx, headP.sy - rHead * 0.14, rHead * 1.05, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // 帽檐高光
    ctx.fillStyle = '#ffbe2e';
    ctx.beginPath();
    ctx.roundRect(headP.sx - rHead * 0.9, headP.sy - rHead * 0.26, rHead * 1.8, rHead * 0.24, rHead * 0.12);
    ctx.fill();
  }

  function drawArticulatedNpc(npc, cam, w, h, timeSec) {
    const nh = Data.terrainHeight(npc.x, npc.z);
    const sh = project(npc.x, nh + 0.04, npc.z, cam, w, h);
    const bob = Math.sin(timeSec * 2.5 + npc.x) * 0.06;
    const bp = project(npc.x, nh + 0.95 + bob, npc.z, cam, w, h);
    const hp = project(npc.x, nh + 1.7 + bob, npc.z, cam, w, h);
    if (!bp || !hp) return;
    const r = Math.max(7, Math.min(26, bp.scale * 0.38));

    if (sh) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sh.sx, sh.sy, r * 1.15, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 彩色袍子
    const robeCols = ['#5b50e6', '#1fc79a', '#f59e0b', '#38a8ff', '#ec4899'];
    const col = robeCols[Math.abs(Math.round(npc.x + npc.z)) % robeCols.length];
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(bp.sx - r * 0.65, bp.sy + r * 0.95);
    ctx.lineTo(bp.sx - r * 0.42, bp.sy - r * 0.45);
    ctx.lineTo(bp.sx + r * 0.42, bp.sy - r * 0.45);
    ctx.lineTo(bp.sx + r * 0.65, bp.sy + r * 0.95);
    ctx.closePath();
    ctx.fill();

    // 头部与表情
    const hr = Math.max(6, Math.min(22, hp.scale * 0.31));
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(hp.sx, hp.sy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2747';
    ctx.beginPath();
    ctx.arc(hp.sx - hr * 0.3, hp.sy, hr * 0.14, 0, Math.PI * 2);
    ctx.arc(hp.sx + hr * 0.3, hp.sy, hr * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // 悬浮对话光标
    const beaconY = hp.sy - hr * 1.75 + Math.sin(timeSec * 3.8 + npc.z) * 3;
    ctx.fillStyle = '#ffbe2e';
    ctx.beginPath();
    ctx.arc(hp.sx, beaconY, Math.max(4, hr * 0.36), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(19, 27, 53, 0.72)';
    ctx.font = '800 11px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (bp.depth < 24) {
      ctx.fillText(npc.name, hp.sx, beaconY - Math.max(8, hr * 0.6));
    }
  }

  function drawProp3D(prop, cam, w, h, isNight, isSnow) {
    const bh = Data.terrainHeight(prop.x, prop.z);
    const baseP = project(prop.x, bh, prop.z, cam, w, h);
    if (!baseP || baseP.depth > 58) return;
    const sc = baseP.scale * prop.scale;

    if (prop.kind === 'pine' || prop.kind === 'oak') {
      const topP = project(prop.x, bh + 3.4 * prop.scale, prop.z, cam, w, h);
      const midP = project(prop.x, bh + 1.4 * prop.scale, prop.z, cam, w, h);
      if (!topP || !midP) return;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(baseP.sx, baseP.sy, Math.max(4, sc * 0.9), Math.max(2, sc * 0.32), 0, 0, Math.PI * 2);
      ctx.fill();
      // 树干
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = Math.max(2, sc * 0.26);
      ctx.beginPath(); ctx.moveTo(baseP.sx, baseP.sy); ctx.lineTo(midP.sx, midP.sy); ctx.stroke();
      if (prop.kind === 'pine') {
        const c1 = isSnow ? '#cbd5e1' : '#15803d';
        const c2 = isSnow ? '#f1f5f9' : '#22c55e';
        const rad = Math.max(5, sc * 1.05);
        ctx.fillStyle = c1;
        ctx.beginPath(); ctx.moveTo(topP.sx, topP.sy + rad * 0.35); ctx.lineTo(midP.sx - rad, midP.sy + rad * 0.2); ctx.lineTo(midP.sx + rad, midP.sy + rad * 0.2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c2;
        ctx.beginPath(); ctx.moveTo(topP.sx, topP.sy); ctx.lineTo(midP.sx - rad * 0.78, (topP.sy + midP.sy) * 0.55); ctx.lineTo(midP.sx + rad * 0.78, (topP.sy + midP.sy) * 0.55); ctx.closePath(); ctx.fill();
      } else {
        const rad = Math.max(6, sc * 0.92);
        ctx.fillStyle = isSnow ? '#e2e8f0' : '#16a34a';
        ctx.beginPath(); ctx.arc(midP.sx, midP.sy - rad * 0.4, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isSnow ? '#f8fafc' : '#4ade80';
        ctx.beginPath(); ctx.arc(midP.sx - rad * 0.25, midP.sy - rad * 0.65, rad * 0.65, 0, Math.PI * 2); ctx.fill();
      }
    } else if (prop.kind === 'rock') {
      const r = Math.max(4, sc * 0.55);
      ctx.fillStyle = isSnow ? '#cbd5e1' : '#64748b';
      ctx.beginPath(); ctx.ellipse(baseP.sx, baseP.sy - r * 0.3, r, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isSnow ? '#f8fafc' : '#94a3b8';
      ctx.beginPath(); ctx.ellipse(baseP.sx - r * 0.22, baseP.sy - r * 0.48, r * 0.52, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    } else if (prop.kind === 'lamp') {
      const topP = project(prop.x, bh + 2.8, prop.z, cam, w, h);
      if (!topP) return;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(2, sc * 0.14);
      ctx.beginPath(); ctx.moveTo(baseP.sx, baseP.sy); ctx.lineTo(topP.sx, topP.sy); ctx.stroke();
      const lr = Math.max(3, sc * 0.24);
      if (isNight) {
        const g = ctx.createRadialGradient(topP.sx, topP.sy, 1, topP.sx, topP.sy, lr * 4.5);
        g.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(topP.sx, topP.sy, lr * 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isNight ? '#fef08a' : '#e2e8f0';
      ctx.beginPath(); ctx.arc(topP.sx, topP.sy, lr, 0, Math.PI * 2); ctx.fill();
    }
  }

  function render3DWorld() {
    const rect = canvas.getBoundingClientRect();
    const logicalW = Math.max(320, Math.round(rect.width || 880));
    const logicalH = Math.max(240, Math.round(rect.height || 480));
    const setup = Polish && Polish.setupHiDpiCanvas ? Polish.setupHiDpiCanvas(canvas, logicalW, logicalH) : null;
    const w = setup ? setup.width : canvas.width;
    const h = setup ? setup.height : canvas.height;

    const world = game.evaluateWorld();
    const tp = world.timePhase;
    const weather = world.weather.id;
    const isNight = tp.id === 'night';
    const isSnow = weather === 'snow';
    const fogRgb = hexToRgbTuple(tp.skyBot);
    const cam = smoothCam;
    const reduced = UI && UI.isReducedMotion && UI.isReducedMotion();

    // 1. 立体昼夜天空穹顶 + 体积云 + 日月光晕 + 星空 + 流光极光
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    sky.addColorStop(0, tp.skyTop);
    sky.addColorStop(1, tp.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (isNight || tp.id === 'dawn' || weather === 'aurora') {
      for (let i = 0; i < 48; i++) {
        const tw = reduced ? 0.8 : 0.45 + 0.55 * Math.sin(animT * 2.2 + i * 1.7);
        ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc((i * 83 + 17) % w, (i * 31 + 9) % Math.round(h * 0.44), (i % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (weather === 'aurora') {
      const ag = ctx.createLinearGradient(0, 18, w, 175);
      ag.addColorStop(0, 'rgba(52, 211, 153, 0.42)');
      ag.addColorStop(0.5, 'rgba(129, 140, 248, 0.46)');
      ag.addColorStop(1, 'rgba(244, 114, 182, 0.36)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(0, 102);
      for (let x = 0; x <= w; x += 36) {
        ctx.lineTo(x, 62 + Math.sin(x * 0.014 + animT * 1.3) * 26);
      }
      ctx.lineTo(w, 168);
      ctx.lineTo(0, 168);
      ctx.closePath();
      ctx.fill();
    }

    // 太阳 / 月亮体积光晕
    const sunX = w * 0.78 - Math.sin(cam.yaw) * 145;
    const sunY = tp.id === 'noon' ? 58 : (isNight ? 68 : 94);
    const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, isNight ? 62 : 90);
    halo.addColorStop(0, isNight ? 'rgba(226,232,240,0.95)' : 'rgba(255,251,235,0.98)');
    halo.addColorStop(0.35, isNight ? 'rgba(148,163,184,0.3)' : 'rgba(255,206,83,0.45)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sunX, sunY, isNight ? 62 : 90, 0, Math.PI * 2); ctx.fill();

    // 柔和飘动云层
    if (!isNight) {
      ctx.fillStyle = tp.id === 'dusk' ? 'rgba(254, 215, 170, 0.52)' : 'rgba(255, 255, 255, 0.65)';
      for (let c = 0; c < 4; c++) {
        const cx = ((c * 260 + (reduced ? 0 : animT * 8) - cam.yaw * 110) % (w + 180) + (w + 180)) % (w + 180) - 90;
        const cy = 44 + (c % 2) * 34;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 46, 15, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 26, cy - 6, 30, 14, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 24, cy - 2, 26, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. 定向光照 + 大气雾效 3D 地形网格
    const tiles = [];
    const step = 5;
    const minX = Math.floor((game.player.x - 45) / step) * step;
    const maxX = Math.ceil((game.player.x + 45) / step) * step;
    const minZ = Math.floor((game.player.z - 45) / step) * step;
    const maxZ = Math.ceil((game.player.z + 45) / step) * step;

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
        const distCenter = Math.hypot(x + step * 0.5, z + step * 0.5);
        const isPlaza = distCenter < 10.5;
        const isBay = x > 10 && z > 18;
        // 简单坡度光照系数
        const slope = (y10 - y00) * 0.14 + (y01 - y00) * 0.1;
        const lightFactor = Math.max(0.76, Math.min(1.18, (isNight ? 0.68 : 1.0) + slope));

        let baseHex;
        if (isBay) {
          const wave = Math.sin(animT * 2.4 + x * 0.35 + z * 0.25) > 0.35;
          baseHex = wave ? '#0ea5e9' : '#0284c7';
        } else if (isSnow) {
          baseHex = (x + z) % 10 === 0 ? '#e2e8f0' : '#f1f5f9';
        } else if (isPlaza) {
          baseHex = distCenter < 5 ? '#fef3c7' : '#fde68a';
        } else {
          baseHex = (x + z) % 10 === 0 ? '#4ade80' : '#22c55e';
        }

        const fogAmt = Math.max(0, Math.min(0.68, (depth - 22) / 48));
        const col = blendColor(shadeHex(baseHex, lightFactor), fogRgb, fogAmt);
        tiles.push({ depth, pts: [p00, p10, p11, p01], col });
      }
    }
    tiles.sort((a, b) => b.depth - a.depth);
    for (const t of tiles) {
      drawPoly(t.pts, t.col, 'rgba(255,255,255,0.06)', 0.6);
    }

    // 3. 收集 3D 地标建筑、树木路灯、NPC、主角与伴飞精灵按深度排序绘制
    const objects = [];
    for (const lm of world.landmarks) {
      const baseH = Data.terrainHeight(lm.x, lm.z);
      const cp = project(lm.x, baseH + 2, lm.z, cam, w, h);
      if (cp) objects.push({ depth: cp.depth, kind: 'landmark', lm, baseH });
    }
    for (const prop of WORLD_PROPS) {
      const ph = Data.terrainHeight(prop.x, prop.z);
      const pp = project(prop.x, ph + 1, prop.z, cam, w, h);
      if (pp && pp.depth < 54) objects.push({ depth: pp.depth, kind: 'prop', prop });
    }
    for (const n of Data.NPCS) {
      const nh = Data.terrainHeight(n.x, n.z);
      const np = project(n.x, nh + 1.2, n.z, cam, w, h);
      if (np) objects.push({ depth: np.depth, kind: 'npc', npc: n });
    }
    const activeSprite = getActiveSpritePartner();
    if (!firstPerson) {
      const hp = project(game.player.x, game.player.y + 1.0, game.player.z, cam, w, h);
      if (hp) objects.push({ depth: hp.depth, kind: 'hero' });
      if (activeSprite) {
        const sx = game.player.x + Math.cos(animT * 1.9) * 1.5;
        const sz = game.player.z + Math.sin(animT * 1.9) * 1.5;
        const sp = project(sx, game.player.y + 1.9, sz, cam, w, h);
        if (sp) objects.push({ depth: sp.depth, kind: 'sprite', sp, sprite: activeSprite });
      }
    }

    objects.sort((a, b) => b.depth - a.depth);

    for (const obj of objects) {
      if (obj.kind === 'prop') {
        drawProp3D(obj.prop, cam, w, h, isNight, isSnow);
      } else if (obj.kind === 'landmark') {
        const lm = obj.lm;
        const bH = obj.baseH;
        const bHeight = 4.6 + lm.tier * 2.1;
        const rad = 2.9;
        const fogAmt = Math.max(0, Math.min(0.42, (obj.depth - 28) / 55));
        const b0 = project(lm.x - rad, bH, lm.z - rad, cam, w, h);
        const b1 = project(lm.x + rad, bH, lm.z - rad, cam, w, h);
        const b2 = project(lm.x + rad, bH, lm.z + rad, cam, w, h);
        const b3 = project(lm.x - rad, bH, lm.z + rad, cam, w, h);
        const t0 = project(lm.x - rad, bH + bHeight, lm.z - rad, cam, w, h);
        const t1 = project(lm.x + rad, bH + bHeight, lm.z - rad, cam, w, h);
        const t2 = project(lm.x + rad, bH + bHeight, lm.z + rad, cam, w, h);
        const t3 = project(lm.x - rad, bH + bHeight, lm.z + rad, cam, w, h);
        const apex = project(lm.x, bH + bHeight + 2.8, lm.z, cam, w, h);
        if (b0 && b1 && b2 && b3 && t0 && t1 && t2 && t3) {
          const litFront = blendColor(shadeHex(lm.color, 1.06), fogRgb, fogAmt);
          const litRight = blendColor(shadeHex(lm.color, 0.82), fogRgb, fogAmt);
          const litLeft = blendColor(shadeHex(lm.color, 0.92), fogRgb, fogAmt);
          const litRoof = blendColor(shadeHex(lm.roof, 1.04), fogRgb, fogAmt);
          const litRoofDark = blendColor(shadeHex(lm.roof, 0.82), fogRgb, fogAmt);

          drawPoly([b3, b2, t2, t3], litFront, 'rgba(15,23,42,0.18)', 1);
          drawPoly([b1, b2, t2, t1], litRight, 'rgba(15,23,42,0.18)', 1);
          drawPoly([b0, b3, t3, t0], litLeft, 'rgba(15,23,42,0.18)', 1);
          drawPoly([t0, t1, t2, t3], litRoof, 'rgba(15,23,42,0.15)', 1);

          // 发光拱门与窗户
          const doorL = project(lm.x - 0.85, bH, lm.z + rad + 0.04, cam, w, h);
          const doorR = project(lm.x + 0.85, bH, lm.z + rad + 0.04, cam, w, h);
          const doorTL = project(lm.x - 0.85, bH + 2.3, lm.z + rad + 0.04, cam, w, h);
          const doorTR = project(lm.x + 0.85, bH + 2.3, lm.z + rad + 0.04, cam, w, h);
          if (doorL && doorR && doorTL && doorTR) {
            drawPoly([doorL, doorR, doorTR, doorTL], isNight ? '#fef08a' : '#38bdf8', 'rgba(15,23,42,0.28)', 1);
          }

          if (apex) {
            drawPoly([t3, t2, apex], litRoof, 'rgba(15,23,42,0.18)', 1);
            drawPoly([t2, t1, apex], litRoofDark, 'rgba(15,23,42,0.18)', 1);
            // 成长悬浮光晶（随建筑等级发光）
            const crysY = apex.sy - 10 - (reduced ? 0 : Math.sin(animT * 3 + lm.x) * 3);
            ctx.fillStyle = lm.tier >= 2 ? '#ffbe2e' : '#7fe4cd';
            ctx.beginPath();
            ctx.moveTo(apex.sx, crysY - 8); ctx.lineTo(apex.sx + 6, crysY);
            ctx.lineTo(apex.sx, crysY + 8); ctx.lineTo(apex.sx - 6, crysY);
            ctx.closePath(); ctx.fill();

            // 精致地标悬浮牌（仅中近距清晰展示，避免远景文字挤成一团）
            if (obj.depth < 38) {
              const label = `${lm.name} Lv.${lm.tier}`;
              ctx.font = '800 12px "PingFang SC", system-ui, sans-serif';
              const tw = ctx.measureText(label).width + 16;
              ctx.fillStyle = isNight ? 'rgba(19,27,53,0.82)' : 'rgba(255,255,255,0.9)';
              ctx.beginPath(); ctx.roundRect(apex.sx - tw / 2, crysY - 32, tw, 22, 11); ctx.fill();
              ctx.fillStyle = isNight ? '#fef08a' : '#1d2747';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, apex.sx, crysY - 21);
            }
          }
        }
      } else if (obj.kind === 'npc') {
        drawArticulatedNpc(obj.npc, cam, w, h, animT);
      } else if (obj.kind === 'hero') {
        drawArticulatedHero(cam, w, h, reduced);
      } else if (obj.kind === 'sprite') {
        const rad = Math.max(10, Math.min(24, obj.sp.scale * 0.34));
        if (SpriteArt && typeof SpriteArt.drawSpriteOnCanvas === 'function') {
          SpriteArt.drawSpriteOnCanvas(ctx, obj.sp.sx, obj.sp.sy, rad, obj.sprite.id, obj.sprite.stage, animT);
        }
      }
    }

    // 4. 夜晚柔和环境压暗与雨雪天气粒子
    if (isNight) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(0, 0, w, h);
    }
    if (!reduced && (weather === 'rain' || weather === 'snow')) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.fillStyle = '#ffffff';
      for (const d of weatherDrops) {
        const dx = (d.x / 960) * w;
        const dy = (d.y / 540) * h;
        if (weather === 'rain') {
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx - 5, dy + 14); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(dx, dy, 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // 左上角轻盈玻璃罗盘胶囊
    ctx.fillStyle = 'rgba(19, 27, 53, 0.64)';
    ctx.beginPath(); ctx.roundRect(12, 12, 188, 28, 14); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`坐标 (${Math.round(game.player.x)}, ${Math.round(game.player.z)}) · 高 ${game.player.y.toFixed(1)}m`, 22, 26);
  }

  function renderSideUI() {
    const world = game.evaluateWorld();
    const near = game.findNearestLandmark();
    const curLm = world.landmarks.find(l => l.id === near.landmark.id) || world.landmarks[0];
    const prof = Profile ? Profile.loadProfile(storage) : null;

    document.getElementById('hud-coins').textContent = `金币 ${(prof && prof.islandHome && prof.islandHome.coins) || 0}`;
    document.getElementById('hud-world-level').textContent = `探索 ${world.discoveredCount}/${world.landmarks.length} · Lv.${world.worldLevel}`;
    document.getElementById('hud-env-status').textContent = `${world.timePhase.label} · ${world.weather.label}`;
    document.getElementById('btn-cam-mode').textContent = firstPerson ? '第一人称' : '第三人称';

    document.getElementById('landmark-strip').innerHTML = world.landmarks.map(lm => `
      <button type="button" class="lm-btn${lm.discovered ? ' is-discovered' : ''}${lm.id === curLm.id ? ' is-active' : ''}" data-tp="${lm.id}">
        ${esc(lm.name)} Lv.${lm.tier}
      </button>
    `).join('');

    document.getElementById('nearby-landmark-card').innerHTML = `
      <h2 class="side-h2">${esc(curLm.name)} · 建筑 Lv.${curLm.tier}</h2>
      <p style="margin:0 0 6px;font-size:12px;color:var(--pl-muted);font-weight:700">${esc(curLm.desc)}</p>
      <div class="pl-pill pl-pill-mint">真实成长值：${curLm.realPoints} 分</div>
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
        <div>${q.completed ? '已完成' : (q.isActive ? '进行中' : '可接取')} · ${esc(q.title)}</div>
        <small style="color:var(--pl-muted)">${esc(q.desc)}</small>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <small style="color:var(--pl-mint-ink)">奖励 ${q.rewardCoins} 金币 · ${q.rewardXp} XP</small>
          ${q.completed
            ? '<span class="pl-pill pl-pill-mint">已结算</span>'
            : `<button type="button" class="pl-btn pl-btn-sm pl-btn-primary" data-quest="${q.id}">出发历练 →</button>`}
        </div>
      </div>
    `).join('');
  }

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
      dlg.textContent = `${res.npc.name}：「${res.npc.greeting}」`;
      if (window.PlayLearnShell && window.innerWidth <= 960) {
        window.PlayLearnShell.setDrawerOpen(true);
      }
    } else {
      dlg.textContent = res.error;
      if (UI) UI.showToast(res.error);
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
    if (paused) return;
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
      if (paused) return false;
      animT += dt;
      let fwd = 0, right = 0, rot = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;
      if (keys.has('KeyQ')) rot -= 1.8;
      if (joystick) {
        const jv = joystick.getVector();
        if (jv.active) { fwd -= jv.dy; right += jv.dx; }
      }
      isMoving = Math.abs(fwd) > 0.05 || Math.abs(right) > 0.05;
      if (isMoving) walkCycle += dt * 10;

      const { newlyDiscovered } = game.stepPhysics(dt, fwd, right, rot);
      updateSmoothCamera(dt);
      if (newlyDiscovered.length > 0) {
        if (Audio) Audio.play('victory');
        if (UI) UI.showToast(`发现 3D 新地标：${newlyDiscovered[0].name}！`, { type: 'reward' });
        renderSideUI();
      }
      for (const d of weatherDrops) {
        d.y = (d.y + d.spd * dt) % 540;
        d.x = (d.x - 24 * dt + 960) % 960;
      }
      sideTick += dt;
      if (sideTick >= 0.65) {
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
