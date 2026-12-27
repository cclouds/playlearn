/* PlayLearn V4.7 · 科学实验室 Canvas 仿真交互 */
(function () {
  const Data = window.ScienceLabData;
  const Audio = window.PlayLearnAudio;
  const engine = new window.ScienceLabEngine();
  const canvas = document.getElementById('lab-canvas');
  const ctx = canvas.getContext('2d');
  let activeLab = 'circuit';

  const params = {
    circuit: { voltage: 4.5, switchClosed: true, bulbCount: 2, topology: 'parallel', extraResistor: 0 },
    optics: { mode: 'prism', incidentAngle: 35, focalLength: 10, objectDistance: 18 },
    physics: { leftMass: 4, leftArm: 3, rightMass: 6, rightArm: 2, objectId: 'wood', liquidDensity: 1.0 },
    astronomy: { moonAngle: 180, planetId: 'earth' }
  };

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function showFeedback(text, isWarn) {
    const fb = document.getElementById('lab-feedback');
    fb.hidden = false;
    fb.textContent = text;
    fb.className = 'readout' + (isWarn ? ' is-warn' : '');
  }

  function renderBadges() {
    const st = engine.getState();
    document.getElementById('lab-badges').innerHTML = st.experiments.map(e =>
      `<span class="chip" style="opacity:${e.completed ? 1 : 0.45}">${e.completed ? '✅' : '⬜'} ${esc(e.badge)}</span>`
    ).join('');
  }

  function drawCircuit(sim) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const p = params.circuit;

    // 导线矩形回路
    ctx.strokeStyle = sim.shortCircuit ? '#ef4444' : (sim.isClosed ? '#38bdf8' : '#64748b');
    ctx.lineWidth = 5;
    ctx.strokeRect(100, 70, 400, 180);

    // 电池
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(68, 125, 64, 70);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🔋 ${p.voltage}V`, 100, 165);

    // 开关
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(250, 52, 100, 36);
    ctx.strokeStyle = p.switchClosed ? '#22c55e' : '#f87171';
    ctx.beginPath();
    ctx.moveTo(260, 70);
    ctx.lineTo(340, p.switchClosed ? 70 : 42);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(p.switchClosed ? '开关：闭合' : '开关：断开', 300, 100);

    // 灯泡（串联或并联）
    const glow = sim.brightness / 100;
    const drawBulb = (x, y, label) => {
      if (glow > 0) {
        ctx.beginPath();
        ctx.arc(x, y, 36, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 224, 71, ${0.18 + glow * 0.5})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fillStyle = glow > 0 ? '#fde047' : '#475569';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(label, x, y + 5);
    };

    if (p.bulbCount === 1) {
      drawBulb(300, 250, '💡1');
    } else if (p.bulbCount === 2 && p.topology === 'series') {
      drawBulb(230, 250, '💡1');
      drawBulb(370, 250, '💡2');
    } else if (p.bulbCount === 2 && p.topology === 'parallel') {
      ctx.strokeStyle = sim.isClosed ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 4;
      ctx.strokeRect(220, 200, 160, 90);
      drawBulb(300, 200, '💡1');
      drawBulb(300, 290, '💡2');
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`电流 I = ${sim.shortCircuit ? '短路过大!' : sim.totalCurrent + ' A'}  |  亮度 ${sim.brightness}%`, 300, 26);
  }

  function drawOptics(sim) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (sim.mode === 'mirror') {
      // 平面镜 + 法线 + 入射/反射光线
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(80, 240, 440, 12);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(300, 40);
      ctx.lineTo(300, 240);
      ctx.stroke();
      ctx.setLineDash([]);
      const rad = (sim.incidentAngle * Math.PI) / 180;
      const len = 180;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(300 - Math.sin(rad) * len, 240 - Math.cos(rad) * len);
      ctx.lineTo(300, 240);
      ctx.lineTo(300 + Math.sin(rad) * len, 240 - Math.cos(rad) * len);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`入射角 ${sim.incidentAngle}° = 反射角 ${sim.reflectedAngle}°`, 300, 30);
    } else if (sim.mode === 'prism') {
      // 三棱镜色散
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(70, 180);
      ctx.lineTo(260, 150);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.35)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(300, 70);
      ctx.lineTo(220, 240);
      ctx.lineTo(380, 240);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      sim.spectrum.forEach((band, i) => {
        ctx.strokeStyle = band.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(335, 145 + i * 3);
        ctx.lineTo(540, 110 + i * 24);
        ctx.stroke();
      });
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('白光 → 玻璃三棱镜 → 七彩光谱', 300, 30);
    } else {
      // 凸透镜光路
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(40, 170);
      ctx.lineTo(560, 170);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56,189,248,0.4)';
      ctx.beginPath();
      ctx.ellipse(300, 170, 12, 95, 0, 0, Math.PI * 2);
      ctx.fill();
      const scale = 6;
      const ox = Math.max(60, 300 - sim.objectDistance * scale);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ox, 170);
      ctx.lineTo(ox, 115);
      ctx.stroke();
      if (Number.isFinite(sim.imageDistance)) {
        const ix = Math.max(60, Math.min(540, 300 + sim.imageDistance * scale));
        const ih = Math.min(85, 55 * sim.magnification);
        ctx.strokeStyle = sim.imageDistance > 0 ? '#4ade80' : '#f472b6';
        ctx.beginPath();
        ctx.moveTo(ix, 170);
        ctx.lineTo(ix, sim.imageDistance > 0 ? 170 + ih : 170 - ih);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sim.imageType, 300, 30);
    }
  }

  function drawPhysics(sim) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 左侧：杠杆平衡仪
    ctx.save();
    ctx.translate(200, 170);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, 65);
    ctx.lineTo(22, 65);
    ctx.closePath();
    ctx.fill();
    ctx.rotate((sim.lever.tiltDeg * Math.PI) / 180);
    ctx.fillStyle = sim.lever.balanced ? '#22c55e' : '#eab308';
    ctx.fillRect(-150, -6, 300, 12);
    const lx = -sim.lever.leftArm * 26;
    const rx = sim.lever.rightArm * 26;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(lx - 18, -36, 36, 30);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(rx - 18, -36, 36, 30);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${sim.lever.leftMass}kg`, lx, -17);
    ctx.fillText(`${sim.lever.rightMass}kg`, rx, -17);
    ctx.restore();

    // 右侧：浮力水槽
    ctx.fillStyle = 'rgba(56,189,248,0.35)';
    ctx.fillRect(420, 110, 140, 150);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(420, 80, 140, 180);
    const objY = sim.buoyancy.state === '漂浮' ? 112 : (sim.buoyancy.state === '悬浮' ? 170 : 234);
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sim.buoyancy.object.icon, 490, objY);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`浮力：${sim.buoyancy.state}`, 490, 290);
    ctx.fillText(sim.lever.balanced ? '⚖️ 杠杆平衡' : '⚖️ 杠杆倾斜', 200, 290);
  }

  function drawAstronomy(sim) {
    ctx.fillStyle = '#070b1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 太阳
    ctx.beginPath();
    ctx.arc(110, 160, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☀️ 太阳', 110, 214);

    // 地球与月球公转轨道
    const ex = 360, ey = 160;
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, 84, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ex, ey, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('🌍 地球', ex, ey + 38);

    const rad = ((sim.moonAngle + 180) * Math.PI) / 180;
    const mx = ex + Math.cos(rad) * 84;
    const my = ey + Math.sin(rad) * 84;
    ctx.beginPath();
    ctx.arc(mx, my, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();

    // 月相大预览
    ctx.font = '48px sans-serif';
    ctx.fillText(sim.phaseEmoji, 530, 145);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(sim.phaseName, 530, 185);
    ctx.fillText(`受光 ${sim.illuminationPct}%`, 530, 208);
  }

  function renderLab() {
    renderBadges();
    const ctrl = document.getElementById('lab-controls');
    if (activeLab === 'circuit') {
      const p = params.circuit;
      const sim = Data.simulateCircuit(p);
      drawCircuit(sim);
      ctrl.innerHTML = `
        <strong>⚡ 电路搭建控制台</strong>
        <div class="ctrl-row"><span>电源电压：${p.voltage}V</span><input id="c-volt" type="range" min="1.5" max="6" step="1.5" value="${p.voltage}"></div>
        <div class="ctrl-row"><span>电路开关</span><button type="button" class="pill-btn" id="c-sw">${p.switchClosed ? '🟢 已闭合' : '🔴 已断开'}</button></div>
        <div class="ctrl-row"><span>灯泡数量</span><select id="c-bulbs"><option value="0" ${p.bulbCount===0?'selected':''}>0 盏（测试短路）</option><option value="1" ${p.bulbCount===1?'selected':''}>1 盏</option><option value="2" ${p.bulbCount===2?'selected':''}>2 盏</option></select></div>
        <div class="ctrl-row"><span>连接方式</span><select id="c-topo"><option value="series" ${p.topology==='series'?'selected':''}>串联</option><option value="parallel" ${p.topology==='parallel'?'selected':''}>并联</option></select></div>
        <div class="ctrl-row"><span>定值电阻：${p.extraResistor}Ω</span><input id="c-res" type="range" min="0" max="12" step="3" value="${p.extraResistor}"></div>
        <div class="readout${sim.shortCircuit ? ' is-warn' : ''}">${esc(sim.statusText)}</div>
        <button type="button" class="pill-btn gold" id="btn-verify-exp">✅ 验证任务：点亮并联双灯回路</button>
      `;
      document.getElementById('c-volt').addEventListener('input', e => { p.voltage = Number(e.target.value); renderLab(); });
      document.getElementById('c-sw').addEventListener('click', () => { p.switchClosed = !p.switchClosed; renderLab(); });
      document.getElementById('c-bulbs').addEventListener('change', e => { p.bulbCount = Number(e.target.value); renderLab(); });
      document.getElementById('c-topo').addEventListener('change', e => { p.topology = e.target.value; renderLab(); });
      document.getElementById('c-res').addEventListener('input', e => { p.extraResistor = Number(e.target.value); renderLab(); });
      document.getElementById('btn-verify-exp').addEventListener('click', () => verify('exp-circuit-parallel', p));
    } else if (activeLab === 'optics') {
      const p = params.optics;
      const sim = Data.simulateOptics(p);
      drawOptics(sim);
      ctrl.innerHTML = `
        <strong>🌈 光学实验控制台</strong>
        <div class="ctrl-row"><span>实验器材</span><select id="o-mode"><option value="mirror" ${p.mode==='mirror'?'selected':''}>平面镜反射</option><option value="lens" ${p.mode==='lens'?'selected':''}>凸透镜成像</option><option value="prism" ${p.mode==='prism'?'selected':''}>三棱镜色散</option></select></div>
        ${p.mode === 'mirror' ? `<div class="ctrl-row"><span>入射角：${p.incidentAngle}°</span><input id="o-inc" type="range" min="10" max="75" value="${p.incidentAngle}"></div>` : ''}
        ${p.mode === 'lens' ? `<div class="ctrl-row"><span>焦距 f：${p.focalLength}cm</span><input id="o-f" type="range" min="6" max="16" value="${p.focalLength}"></div><div class="ctrl-row"><span>物距 u：${p.objectDistance}cm</span><input id="o-u" type="range" min="4" max="36" value="${p.objectDistance}"></div>` : ''}
        <div class="readout">${esc(sim.summary)}</div>
        <button type="button" class="pill-btn gold" id="btn-verify-exp">✅ 验证任务：发现七彩光谱 / 放大镜虚像</button>
      `;
      document.getElementById('o-mode').addEventListener('change', e => { p.mode = e.target.value; renderLab(); });
      const inc = document.getElementById('o-inc');
      if (inc) inc.addEventListener('input', e => { p.incidentAngle = Number(e.target.value); renderLab(); });
      const f = document.getElementById('o-f');
      if (f) f.addEventListener('input', e => { p.focalLength = Number(e.target.value); renderLab(); });
      const u = document.getElementById('o-u');
      if (u) u.addEventListener('input', e => { p.objectDistance = Number(e.target.value); renderLab(); });
      document.getElementById('btn-verify-exp').addEventListener('click', () => verify('exp-optics-prism', p));
    } else if (activeLab === 'physics') {
      const p = params.physics;
      const sim = Data.simulatePhysics(p);
      drawPhysics(sim);
      ctrl.innerHTML = `
        <strong>⚖️ 杠杆与浮力模拟</strong>
        <div class="ctrl-row"><span>左砝码 ${p.leftMass}kg × 左力臂 ${p.leftArm}格</span><input id="p-lm" type="range" min="1" max="8" value="${p.leftMass}"><input id="p-la" type="range" min="1" max="5" value="${p.leftArm}"></div>
        <div class="ctrl-row"><span>右砝码 ${p.rightMass}kg × 右力臂 ${p.rightArm}格</span><input id="p-rm" type="range" min="1" max="8" value="${p.rightMass}"><input id="p-ra" type="range" min="1" max="5" value="${p.rightArm}"></div>
        <div class="ctrl-row"><span>沉浮物体</span><select id="p-obj">${Data.BUOYANCY_OBJECTS.map(o => `<option value="${o.id}" ${p.objectId===o.id?'selected':''}>${o.icon} ${esc(o.name)} (${o.density})</option>`).join('')}</select></div>
        <div class="readout">${esc(sim.lever.summary)}<br>${esc(sim.buoyancy.summary)}</div>
        <button type="button" class="pill-btn gold" id="btn-verify-exp">✅ 验证任务：不等臂杠杆平衡</button>
      `;
      document.getElementById('p-lm').addEventListener('input', e => { p.leftMass = Number(e.target.value); renderLab(); });
      document.getElementById('p-la').addEventListener('input', e => { p.leftArm = Number(e.target.value); renderLab(); });
      document.getElementById('p-rm').addEventListener('input', e => { p.rightMass = Number(e.target.value); renderLab(); });
      document.getElementById('p-ra').addEventListener('input', e => { p.rightArm = Number(e.target.value); renderLab(); });
      document.getElementById('p-obj').addEventListener('change', e => { p.objectId = e.target.value; renderLab(); });
      document.getElementById('btn-verify-exp').addEventListener('click', () => verify('exp-physics-lever', p));
    } else {
      const p = params.astronomy;
      const sim = Data.simulateAstronomy(p);
      drawAstronomy(sim);
      ctrl.innerHTML = `
        <strong>🪐 天文月相与太阳系探索</strong>
        <div class="ctrl-row"><span>月球公转角：${p.moonAngle}°</span><input id="a-ang" type="range" min="0" max="355" step="5" value="${p.moonAngle}"></div>
        <div class="ctrl-row"><span>观测行星</span><select id="a-pl">${Data.PLANETS.map(pl => `<option value="${pl.id}" ${p.planetId===pl.id?'selected':''}>${pl.icon} ${esc(pl.name)}</option>`).join('')}</select></div>
        <div class="readout">${esc(sim.summary)}</div>
        <button type="button" class="pill-btn gold" id="btn-verify-exp">✅ 验证任务：观测满月（望）</button>
      `;
      document.getElementById('a-ang').addEventListener('input', e => { p.moonAngle = Number(e.target.value); renderLab(); });
      document.getElementById('a-pl').addEventListener('change', e => { p.planetId = e.target.value; renderLab(); });
      document.getElementById('btn-verify-exp').addEventListener('click', () => verify('exp-astro-fullmoon', p));
    }
  }

  function verify(expId, p) {
    const res = engine.verifyAndRecordExperiment(expId, p);
    if (res.ok) {
      if (Audio) Audio.play('victory');
      showFeedback(`🎉 实验徽章【${res.badge}】已点亮！${res.detail}`, false);
    } else {
      if (Audio) Audio.play('wrong');
      showFeedback(res.detail || res.reason, true);
    }
    renderBadges();
  }

  document.querySelectorAll('[data-lab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeLab = btn.dataset.lab;
      document.querySelectorAll('[data-lab]').forEach(b => b.classList.toggle('is-active', b.dataset.lab === activeLab));
      renderLab();
    });
  });
  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  renderLab();
})();
