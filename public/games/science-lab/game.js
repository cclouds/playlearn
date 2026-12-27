/* PlayLearn V4.7 · 科学实验室引擎（电路搭建 / 光学实验 / 物理模拟 / 天文探索） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.ScienceLabEngine = api.ScienceLabEngine;
    root.ScienceLabData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-science-lab-v1';

  const PLANETS = [
    { id: 'mercury', name: '水星', icon: '🪨', orbitAu: 0.39, periodDays: 88, radius: 7, color: '#9ca3af', fact: '距离太阳最近的行星，昼夜温差极大。' },
    { id: 'venus', name: '金星', icon: '🌕', orbitAu: 0.72, periodDays: 225, radius: 10, color: '#fbbf24', fact: '表面被浓厚二氧化碳云层包裹，是夜空中最亮的行星。' },
    { id: 'earth', name: '地球', icon: '🌍', orbitAu: 1.0, periodDays: 365, radius: 11, color: '#3b82f6', fact: '拥有液态水与适宜大气层的蓝色家园，绕太阳一圈约 365 天。' },
    { id: 'mars', name: '火星', icon: '🔴', orbitAu: 1.52, periodDays: 687, radius: 9, color: '#ef4444', fact: '表面富含氧化铁呈红褐色，有太阳系最高的奥林匹斯山。' },
    { id: 'jupiter', name: '木星', icon: '🟠', orbitAu: 5.2, periodDays: 4333, radius: 18, color: '#f59e0b', fact: '太阳系体积和质量最大的气态巨行星，拥有标志性大红斑。' },
    { id: 'saturn', name: '土星', icon: '🪐', orbitAu: 9.58, periodDays: 10759, radius: 16, color: '#eab308', fact: '拥有绚丽壮观的冰晶行星环，密度比水还小。' },
    { id: 'uranus', name: '天王星', icon: '🔵', orbitAu: 19.2, periodDays: 30687, radius: 13, color: '#38bdf8', fact: '像“躺着”绕太阳公转的冰巨星。' },
    { id: 'neptune', name: '海王星', icon: '💙', orbitAu: 30.1, periodDays: 60190, radius: 13, color: '#2563eb', fact: '太阳系最外侧的大行星，风暴风速极高。' }
  ];

  const BUOYANCY_OBJECTS = [
    { id: 'wood', name: '干燥木块', density: 0.6, icon: '🪵' },
    { id: 'ice', name: '冰块', density: 0.92, icon: '🧊' },
    { id: 'plastic', name: '水球/等密球', density: 1.0, icon: '🫧' },
    { id: 'stone', name: '鹅卵石', density: 2.5, icon: '🪨' },
    { id: 'iron', name: '实心铁块', density: 7.8, icon: '🔩' }
  ];

  // 1. 电路仿真（欧姆定律 + 串并联 + 短路保护）
  function simulateCircuit({ voltage = 3, switchClosed = true, bulbCount = 1, topology = 'series', extraResistor = 0 } = {}) {
    const V = Math.max(0, Number(voltage) || 0);
    const bulbs = Math.max(0, Math.min(2, Math.floor(Number(bulbCount) || 0)));
    const Rextra = Math.max(0, Number(extraResistor) || 0);
    const Rbulb = 6; // 每个小灯泡额定电阻 6Ω

    if (!switchClosed || V === 0) {
      return {
        isClosed: false,
        shortCircuit: false,
        totalResistance: Infinity,
        totalCurrent: 0,
        bulbCurrent: 0,
        brightness: 0,
        statusText: !switchClosed ? '开关处于断开状态，电路断路，灯泡不亮。' : '电源电压为 0V，无电流。'
      };
    }
    if (bulbs === 0 && Rextra === 0) {
      return {
        isClosed: true,
        shortCircuit: true,
        totalResistance: 0,
        totalCurrent: Infinity,
        bulbCurrent: 0,
        brightness: 0,
        statusText: '⚠️ 警告：发生电源短路！请接入小灯泡或定值电阻，切勿直接将导线连在电池正负极！'
      };
    }

    let bulbGroupR = 0;
    if (bulbs === 1) bulbGroupR = Rbulb;
    else if (bulbs === 2) bulbGroupR = topology === 'parallel' ? Rbulb / 2 : Rbulb * 2;

    const totalResistance = Number((bulbGroupR + Rextra).toFixed(2));
    const totalCurrent = Number((V / totalResistance).toFixed(2));
    const bulbCurrent = bulbs === 0 ? 0 : (topology === 'parallel' && bulbs === 2 ? Number((totalCurrent / 2).toFixed(2)) : totalCurrent);
    const brightness = Math.min(100, Math.round((bulbCurrent / 0.75) * 100));
    const statusText = bulbs === 0
      ? `闭合回路已接通，电阻 ${totalResistance}Ω，电流 ${totalCurrent}A。`
      : `电路导通！${bulbs === 2 ? (topology === 'parallel' ? '并联' : '串联') : '单灯'}总电阻 ${totalResistance}Ω，总电流 ${totalCurrent}A，单灯亮度 ${brightness}%。`;

    return { isClosed: true, shortCircuit: false, totalResistance, totalCurrent, bulbCurrent, brightness, statusText };
  }

  // 2. 光学仿真（平面镜反射 / 凸透镜成像 / 三棱镜色散）
  function simulateOptics({ mode = 'mirror', incidentAngle = 35, focalLength = 10, objectDistance = 25 } = {}) {
    if (mode === 'mirror') {
      const inc = Math.max(5, Math.min(80, Number(incidentAngle) || 35));
      return {
        mode: 'mirror',
        incidentAngle: inc,
        reflectedAngle: inc,
        summary: `光的反射定律：入射角 ${inc}° = 反射角 ${inc}°（法线居中对称）。`
      };
    }
    if (mode === 'prism') {
      const spectrum = [
        { name: '红', color: '#ef4444', bend: 18 },
        { name: '橙', color: '#f97316', bend: 21 },
        { name: '黄', color: '#eab308', bend: 24 },
        { name: '绿', color: '#22c55e', bend: 27 },
        { name: '青', color: '#06b6d4', bend: 30 },
        { name: '蓝', color: '#3b82f6', bend: 33 },
        { name: '紫', color: '#8b5cf6', bend: 36 }
      ];
      return {
        mode: 'prism',
        spectrum,
        summary: '光的色散实验：太阳白光穿过玻璃三棱镜后折射角度不同，分解为红橙黄绿青蓝紫七色光（紫光偏折最大）。'
      };
    }
    // 凸透镜薄透镜成像公式 1/f = 1/u + 1/v
    const f = Math.max(4, Math.min(20, Number(focalLength) || 10));
    const u = Math.max(2, Math.min(50, Number(objectDistance) || 25));
    if (Math.abs(u - f) < 0.01) {
      return {
        mode: 'lens', focalLength: f, objectDistance: u, imageDistance: Infinity, magnification: Infinity,
        imageType: '不成像（平行光）',
        summary: `物距 u = 焦距 f = ${f}cm：光线经凸透镜折射后变为平行光，不成像。`
      };
    }
    const v = Number(((u * f) / (u - f)).toFixed(2));
    const mag = Number(Math.abs(v / u).toFixed(2));
    let imageType;
    if (u > 2 * f) imageType = '倒立、缩小的实像（照相机原理）';
    else if (Math.abs(u - 2 * f) < 0.01) imageType = '倒立、等大的实像';
    else if (u > f) imageType = '倒立、放大的实像（投影仪原理）';
    else imageType = '正立、放大的虚像（放大镜原理）';
    return {
      mode: 'lens',
      focalLength: f,
      objectDistance: u,
      imageDistance: v,
      magnification: mag,
      imageType,
      summary: `物距 u=${u}cm，焦距 f=${f}cm → 像距 v=${v}cm，放大率 ${mag}×：${imageType}。`
    };
  }

  // 3. 物理模拟（杠杆平衡定律 + 浮力沉浮）
  function simulatePhysics({ leftMass = 4, leftArm = 3, rightMass = 6, rightArm = 2, objectId = 'wood', liquidDensity = 1.0 } = {}) {
    const tLeft = Number((leftMass * leftArm).toFixed(2));
    const tRight = Number((rightMass * rightArm).toFixed(2));
    const balanced = Math.abs(tLeft - tRight) < 0.01;
    const tiltDeg = balanced ? 0 : Math.max(-18, Math.min(18, (tRight - tLeft) * 1.4));
    const leverSummary = balanced
      ? `✅ 杠杆平衡！左侧力矩 ${leftMass}×${leftArm}=${tLeft} = 右侧力矩 ${rightMass}×${rightArm}=${tRight}。`
      : `杠杆向${tLeft > tRight ? '左' : '右'}倾斜（左侧 ${tLeft} vs 右侧 ${tRight}），调整砝码或力臂试试平衡吧！`;

    const obj = BUOYANCY_OBJECTS.find(o => o.id === objectId) || BUOYANCY_OBJECTS[0];
    const liq = Math.max(0.5, Number(liquidDensity) || 1.0);
    let buoyancyState = '悬浮';
    if (obj.density < liq - 0.01) buoyancyState = '漂浮';
    else if (obj.density > liq + 0.01) buoyancyState = '下沉';
    const buoyancySummary = `${obj.icon} ${obj.name}（密度 ${obj.density} g/cm³）放入密度 ${liq} g/cm³ 的液体中 → 【${buoyancyState}】！`;

    return {
      lever: { leftMass, leftArm, rightMass, rightArm, tLeft, tRight, balanced, tiltDeg, summary: leverSummary },
      buoyancy: { object: obj, liquidDensity: liq, state: buoyancyState, summary: buoyancySummary }
    };
  }

  // 4. 天文探索（月相变化 + 八大行星）
  function simulateAstronomy({ moonAngle = 180, planetId = 'earth' } = {}) {
    const angle = ((Number(moonAngle) || 0) % 360 + 360) % 360;
    let phaseName = '新月（朔）';
    let phaseEmoji = '🌑';
    if (angle >= 22.5 && angle < 67.5) { phaseName = '蛾眉月'; phaseEmoji = '🌒'; }
    else if (angle >= 67.5 && angle < 112.5) { phaseName = '上弦月'; phaseEmoji = '🌓'; }
    else if (angle >= 112.5 && angle < 157.5) { phaseName = '盈凸月'; phaseEmoji = '🌔'; }
    else if (angle >= 157.5 && angle < 202.5) { phaseName = '满月（望）'; phaseEmoji = '🌕'; }
    else if (angle >= 202.5 && angle < 247.5) { phaseName = '亏凸月'; phaseEmoji = '🌖'; }
    else if (angle >= 247.5 && angle < 292.5) { phaseName = '下弦月'; phaseEmoji = '🌗'; }
    else if (angle >= 292.5 && angle < 337.5) { phaseName = '残月'; phaseEmoji = '🌘'; }
    const illuminationPct = Math.round(((1 - Math.cos((angle * Math.PI) / 180)) / 2) * 100);
    const planet = PLANETS.find(p => p.id === planetId) || PLANETS[2];
    return {
      moonAngle: angle,
      phaseName,
      phaseEmoji,
      illuminationPct,
      planet,
      summary: `当前月相：${phaseEmoji} ${phaseName}（受光比例约 ${illuminationPct}%）。焦点行星：${planet.icon} ${planet.name}（公转周期约 ${planet.periodDays} 天）——${planet.fact}`
    };
  }

  const EXPERIMENTS = [
    { id: 'exp-circuit-parallel', lab: 'circuit', name: '点亮并联双灯回路', badge: '⚡ 电路工程师', desc: '闭合开关并搭建 2 盏并联小灯泡回路（无短路）' },
    { id: 'exp-optics-prism', lab: 'optics', name: '发现白光七彩光谱', badge: '🌈 光学探索家', desc: '完成三棱镜色散或凸透镜放大镜虚像实验' },
    { id: 'exp-physics-lever', lab: 'physics', name: '实现不等臂杠杆平衡', badge: '⚖️ 力学小达人', desc: '让左右力臂不同但力矩完全相等（如 4×3 = 6×2）' },
    { id: 'exp-astro-fullmoon', lab: 'astronomy', name: '观测满月与星系探索', badge: '🪐 天文观测员', desc: '将日地月夹角调至满月位置并观测太阳系行星' }
  ];

  class ScienceLabEngine {
    constructor(opts) {
      const o = opts || {};
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.record = this.loadRecord();
    }

    getStorageKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    loadRecord() {
      const fallback = { completedCount: 0, completedIds: [] };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const raw = JSON.parse(this.storage.getItem(this.getStorageKey()) || 'null');
        if (raw && typeof raw === 'object') {
          const ids = Array.isArray(raw.completedIds) ? Array.from(new Set(raw.completedIds)) : [];
          return { completedCount: ids.length, completedIds: ids };
        }
      } catch (_) {}
      return fallback;
    }

    saveRecord() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getStorageKey(), JSON.stringify(this.record));
        return true;
      } catch (_) {
        return false;
      }
    }

    getState(now) {
      const profile = Profile.loadProfile(this.storage, now);
      const sl = profile.scienceLab || Profile.createEmptyScienceLab();
      const experiments = EXPERIMENTS.map(e => ({
        ...e,
        completed: Boolean(sl.completedExperiments && sl.completedExperiments[e.id])
      }));
      return {
        experiments,
        completedCount: experiments.filter(e => e.completed).length,
        badges: sl.badges || []
      };
    }

    verifyAndRecordExperiment(expId, params, now) {
      const exp = EXPERIMENTS.find(e => e.id === expId);
      if (!exp) return { ok: false, reason: '实验任务不存在' };
      let passed = false;
      let detail = '';

      if (expId === 'exp-circuit-parallel') {
        const sim = simulateCircuit(params);
        passed = sim.isClosed && !sim.shortCircuit && Number(params.bulbCount) === 2 && params.topology === 'parallel' && sim.brightness > 0;
        detail = passed ? `并联双灯点亮成功！${sim.statusText}` : '请闭合开关、放入 2 盏灯泡并选择「并联」连接方式！';
      } else if (expId === 'exp-optics-prism') {
        const sim = simulateOptics(params);
        passed = sim.mode === 'prism' || (sim.mode === 'lens' && sim.imageDistance < 0);
        detail = passed ? `光学现象验证成功！${sim.summary}` : '请切换至三棱镜色散，或把凸透镜物距调至小于焦距观察放大镜虚像！';
      } else if (expId === 'exp-physics-lever') {
        const sim = simulatePhysics(params);
        passed = sim.lever.balanced && Number(params.leftArm) !== Number(params.rightArm);
        detail = passed ? `不等臂杠杆平衡验证成功！${sim.lever.summary}` : '请让左右力臂长度不同，同时满足 左砝码×左力臂 = 右砝码×右力臂！';
      } else if (expId === 'exp-astro-fullmoon') {
        const sim = simulateAstronomy(params);
        passed = sim.phaseName.includes('满月');
        detail = passed ? `满月天文观测记录成功！${sim.summary}` : '请将月球公转角度调整到 180° 附近观测满月（望）！';
      }

      if (!passed) return { ok: false, passed: false, detail };

      const profile = Profile.loadProfile(this.storage, now);
      profile.scienceLab = profile.scienceLab || Profile.createEmptyScienceLab();
      const firstTime = !profile.scienceLab.completedExperiments[expId];
      profile.scienceLab.completedExperiments[expId] = {
        completedAt: (now instanceof Date ? now : new Date()).getTime(),
        detail
      };
      if (!profile.scienceLab.badges.includes(exp.badge)) {
        profile.scienceLab.badges.push(exp.badge);
      }
      Profile.saveProfile(this.storage, profile);

      if (!this.record.completedIds.includes(expId)) {
        this.record.completedIds.push(expId);
        this.record.completedCount = this.record.completedIds.length;
        this.saveRecord();
      }

      if (firstTime) {
        Profile.recordAnswer(this.storage, {
          question: {
            id: `scilab-${expId}`,
            subject: 'science',
            tag: `实验·${exp.lab}`,
            prompt: `科学实验任务：${exp.name}`,
            options: ['完成实验验证', '未完成'],
            answer: 0,
            explain: detail
          },
          isCorrect: true,
          isFirstAttempt: true,
          rewardId: `scilab-first:${expId}`,
          game: 'science-lab',
          now
        });
      }

      return { ok: true, passed: true, firstTime, badge: exp.badge, detail };
    }
  }

  return {
    SAVE_KEY,
    PLANETS,
    BUOYANCY_OBJECTS,
    EXPERIMENTS,
    simulateCircuit,
    simulateOptics,
    simulatePhysics,
    simulateAstronomy,
    ScienceLabEngine
  };
});
