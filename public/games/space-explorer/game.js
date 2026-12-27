/* PlayLearn V6.2 · 太空探索计划物理与天文引擎
 * - 自由组合火箭（重量/推力/燃料/推重比 TWR/齐奥尔科夫斯基 Δv 实时计算与发射飞行模拟）
 * - 月球低重力（g=1.62 m/s²）惯性减速软着陆模拟
 * - 火星基地能源/水/氧气/食物与沙尘暴周期管理
 * - 木星及四大伽利略卫星探测 + 太阳系天文挑战 + 星际距离与时间比例尺
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.SpaceExplorerEngine = api.SpaceExplorerEngine;
    root.SpaceExplorerData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-space-explorer-v1';
  const G0 = 9.81;
  const MOON_G = 1.62;
  const AU_KM = 149597870;
  const LIGHT_SPEED_KMS = 299792.458;

  const ROCKET_PARTS = {
    capsule: [
      { id: 'probe', name: '🛰️ 深空探测舱', dryMass: 4, drag: 0.22, desc: '超轻量化科学载荷，易入轨' },
      { id: 'crew', name: '👨‍🚀 载人指令舱', dryMass: 9, drag: 0.28, desc: '配备生命维持系统，适合登月' },
      { id: 'lander', name: '🌕 登月母舰舱', dryMass: 13, drag: 0.32, desc: '重型科考载荷，需更强推力' }
    ],
    tank: [
      { id: 'light', name: '⛽ 轻型液氧罐', dryMass: 5, fuelMass: 36, desc: '轻便灵活，适合亚轨道试飞' },
      { id: 'heavy', name: '🛢️ 重型推进罐', dryMass: 9, fuelMass: 72, desc: '均衡载油量，可轻松入轨' },
      { id: 'super', name: '🔋 超重双联罐', dryMass: 15, fuelMass: 128, desc: '超大燃料储备，适合深空任务' }
    ],
    engine: [
      { id: 'spark', name: '🔥 轻型液甲引擎', dryMass: 4, thrust: 980, isp: 310, burnRate: 1.8, desc: '省油高效，适合轻型火箭' },
      { id: 'raptor', name: '⚡ 猛禽主力引擎', dryMass: 8, thrust: 1950, isp: 345, burnRate: 3.1, desc: '高推力高比冲，全能主力' },
      { id: 'titan', name: '💥 泰坦重型引擎', dryMass: 13, thrust: 3200, isp: 330, burnRate: 4.8, desc: '澎湃推力，托举超重型载荷' }
    ],
    booster: [
      { id: 'none', name: '无助推器', dryMass: 0, fuelMass: 0, thrust: 0, burnRate: 0, desc: '简洁单级构型' },
      { id: 'dual', name: '🚀 双联固推助推', dryMass: 5, fuelMass: 24, thrust: 900, burnRate: 1.4, desc: '大幅提升起飞推重比' },
      { id: 'quad', name: '🚀🚀 四联重型助推', dryMass: 10, fuelMass: 48, thrust: 1800, burnRate: 2.6, desc: '重型深空发射利器' }
    ]
  };

  const JUPITER_MOONS = [
    {
      id: 'io',
      name: '木卫一 · 艾奥 (Io)',
      icon: '🌋',
      radiusKm: 1821,
      orbitKm: 421700,
      fact: '太阳系火山活动最剧烈的天体，受木星强大潮汐力加热，表面有超过 400 座活火山！',
      quiz: {
        id: 'space-io',
        subject: 'science',
        tag: '木星卫星',
        prompt: '木卫一（Io）是太阳系中哪一种地质现象最剧烈的天体？',
        options: ['活火山喷发', '冰川滑雪', '台风暴雨', '森林火灾'],
        answer: 0,
        explain: '木星强大的潮汐引力持续揉捏木卫一内部，使其成为太阳系火山最活跃的卫星。'
      }
    },
    {
      id: 'europa',
      name: '木卫二 · 欧罗巴 (Europa)',
      icon: '🧊',
      radiusKm: 1560,
      orbitKm: 670900,
      fact: '厚厚的水冰外壳下方隐藏着一片比地球所有海洋加起来还深的液态咸水海洋！',
      quiz: {
        id: 'space-europa',
        subject: 'science',
        tag: '木星卫星',
        prompt: '科学家对木卫二（Europa）最感兴趣的原因是它冰壳下可能存在什么？',
        options: ['全球性液态海洋', '黄金矿山', '热带雨林', '高楼大厦'],
        answer: 0,
        explain: '木卫二的冰下液态海洋具备液态水、热量与矿物质，是寻找地外生命迹象的重点目标。'
      }
    },
    {
      id: 'ganymede',
      name: '木卫三 · 盖尼米德 (Ganymede)',
      icon: '🧲',
      radiusKm: 2634,
      orbitKm: 1070400,
      fact: '太阳系体积最大的卫星，比水星还要大，也是已知唯一拥有自身磁场的卫星！',
      quiz: {
        id: 'space-ganymede',
        subject: 'science',
        tag: '木星卫星',
        prompt: '木卫三是太阳系最大的卫星，它还有哪项独特的性质？',
        options: ['拥有自身磁场', '距离太阳最近', '表面全是熔岩', '没有引力'],
        answer: 0,
        explain: '木卫三半径约 2634 千米，比水星更大，且拥有自身生成的磁层。'
      }
    },
    {
      id: 'callisto',
      name: '木卫四 · 卡里斯托 (Callisto)',
      icon: '🌑',
      radiusKm: 2410,
      orbitKm: 1882700,
      fact: '太阳系中陨石坑最古老密集的卫星之一，辐射环境较温和，适合作为未来木星系前哨站。',
      quiz: {
        id: 'space-callisto',
        subject: 'science',
        tag: '木星卫星',
        prompt: '为什么木卫四被科学家视作未来木星系前哨站的候选地？',
        options: ['远离木星强辐射带且表面古老稳定', '它离地球只有 100 公里', '表面温度像夏天', '大气富含氧气'],
        answer: 0,
        explain: '木卫四轨道最靠外，远离木星强辐射带，且表面地质古老稳定。'
      }
    }
  ];

  const ASTRO_QUIZZES = [
    {
      id: 'astro-1',
      subject: 'science',
      tag: '太阳系天文',
      prompt: '光从太阳照射到地球大约需要多长时间？（日地距离约 1 天文单位 AU）',
      options: ['约 8 分 20 秒', '约 1 秒', '约 24 小时', '约 1 年'],
      answer: 0,
      explain: '日地平均距离约 1.5 亿千米，光速每秒约 30 万千米，约需 500 秒（8 分 20 秒）。'
    },
    {
      id: 'astro-2',
      subject: 'science',
      tag: '月球物理',
      prompt: '月球表面的重力加速度大约是地球的几分之几？',
      options: ['约 1/6（1.62 m/s²）', '与地球完全相同', '是地球的 2 倍', '月球完全没有重力'],
      answer: 0,
      explain: '月球重力约为地球的 1/6，因此宇航员可以轻盈跳跃，登月舱减速也更省燃料。'
    },
    {
      id: 'astro-3',
      subject: 'science',
      tag: '火星探索',
      prompt: '火星呈橘红色的主要原因是什么？',
      options: ['地表富含氧化铁（铁锈色尘土）', '火星表面全是岩浆', '火星上长满红色植物', '大气中全是红烟'],
      answer: 0,
      explain: '火星岩石和尘埃中含有大量氧化铁，在阳光下呈现出独特的橘红色。'
    },
    {
      id: 'astro-4',
      subject: 'science',
      tag: '太阳系行星',
      prompt: '太阳系中体积和质量最大的行星是哪一颗？',
      options: ['木星', '土星', '地球', '海王星'],
      answer: 0,
      explain: '木星是气态巨行星，质量约为太阳系其余七大行星总和的 2.5 倍。'
    },
    {
      id: 'astro-5',
      subject: 'science',
      tag: '火箭原理',
      prompt: '火箭在没有空气的太空中也能加速前进，依据的是什么物理原理？',
      options: ['牛顿第三定律（反作用力推进）', '机翼产生空气浮力', '太阳能风帆吹动', '车轮摩擦力'],
      answer: 0,
      explain: '火箭向后高速喷射燃气，获得向前的反作用推力，不需要空气作为介质。'
    }
  ];

  const SOLAR_TARGETS = [
    { id: 'moon', name: '🌕 月球', distanceKm: 384400 },
    { id: 'mars', name: '🔴 火星（近距）', distanceKm: 78000000 },
    { id: 'sun', name: '☀️ 太阳 (1 AU)', distanceKm: AU_KM },
    { id: 'jupiter', name: '🪐 木星', distanceKm: 628730000 },
    { id: 'saturn', name: '💍 土星', distanceKm: 1275000000 },
    { id: 'uranus', name: '🧊 天王星', distanceKm: 2723950000 },
    { id: 'neptune', name: '🌊 海王星', distanceKm: 4351400000 }
  ];

  const VEHICLES = {
    light: { label: '光速', speedKmH: LIGHT_SPEED_KMS * 3600 },
    probe: { label: '高速探测器', speedKmH: 50000 },
    jet: { label: '民航客机', speedKmH: 900 },
    rail: { label: '高铁', speedKmH: 300 }
  };

  function computeRocketSpecs(config) {
    const cap = ROCKET_PARTS.capsule.find(p => p.id === config.capsule) || ROCKET_PARTS.capsule[0];
    const tank = ROCKET_PARTS.tank.find(p => p.id === config.tank) || ROCKET_PARTS.tank[1];
    const eng = ROCKET_PARTS.engine.find(p => p.id === config.engine) || ROCKET_PARTS.engine[1];
    const bst = ROCKET_PARTS.booster.find(p => p.id === config.booster) || ROCKET_PARTS.booster[0];

    const dryMass = cap.dryMass + tank.dryMass + eng.dryMass + bst.dryMass; // tons
    const fuelMass = tank.fuelMass + bst.fuelMass; // tons
    const totalMass = dryMass + fuelMass;
    const thrust = eng.thrust + bst.thrust; // kN
    const weightKn = totalMass * G0;
    const twr = Number((thrust / weightKn).toFixed(2));
    const burnRate = eng.burnRate + bst.burnRate; // tons/s
    const deltaV = Math.round(eng.isp * G0 * Math.log(totalMass / dryMass)); // m/s
    const canLiftOff = twr > 1.05;

    return {
      cap, tank, eng, bst,
      dryMass, fuelMass, totalMass,
      thrust, twr, burnRate, deltaV,
      dragCoeff: cap.drag,
      canLiftOff
    };
  }

  function computeDistanceScale(vehicleId) {
    const v = VEHICLES[vehicleId] || VEHICLES.probe;
    return SOLAR_TARGETS.map(t => {
      const au = Number((t.distanceKm / AU_KM).toFixed(3));
      const hours = t.distanceKm / v.speedKmH;
      let timeLabel;
      if (hours < 1 / 60) timeLabel = `${(hours * 3600).toFixed(1)} 秒`;
      else if (hours < 2) timeLabel = `${(hours * 60).toFixed(1)} 分钟`;
      else if (hours < 48) timeLabel = `${hours.toFixed(1)} 小时`;
      else if (hours < 24 * 365) timeLabel = `${(hours / 24).toFixed(1)} 天`;
      else timeLabel = `${(hours / (24 * 365)).toFixed(2)} 年`;
      const logPct = Math.min(100, Math.max(6, Math.round((Math.log10(t.distanceKm) - 5.2) / 4.6 * 100)));
      return {
        ...t,
        au,
        hours,
        timeLabel,
        barPct: logPct
      };
    });
  }

  class SpaceExplorerEngine {
    constructor(storage, opts) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (opts && opts.rng) || Math.random;
      this.saveData = this.loadSave();
      this.rocketConfig = { capsule: 'crew', tank: 'heavy', engine: 'raptor', booster: 'dual' };
      this.launchState = null;
      this.lunarState = null;
      this.marsState = this.createInitialMarsBase();
      this.astroIndex = 0;
      this.resetLaunch();
      this.resetLunar();
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = {
        launches: 0,
        maxAltitudeKm: 0,
        lunarLandings: 0,
        marsSols: 1,
        exploredMoons: [],
        astroSolved: [],
        badges: [],
        rockets: []
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const parsed = JSON.parse(this.storage.getItem(this.getSaveKey()));
        return parsed && typeof parsed === 'object' ? Object.assign(fallback, parsed) : fallback;
      } catch (_) {
        return fallback;
      }
    }

    persist() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try {
        this.storage.setItem(this.getSaveKey(), JSON.stringify(this.saveData));
      } catch (_) {}
    }

    awardBadge(badgeId, rewardCoins = 20) {
      if (!this.saveData.badges.includes(badgeId)) {
        this.saveData.badges.push(badgeId);
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, rewardCoins, `space:badge:${badgeId}`);
        }
        this.persist();
        return true;
      }
      return false;
    }

    setRocketPart(slot, partId) {
      if (!ROCKET_PARTS[slot] || !ROCKET_PARTS[slot].some(p => p.id === partId)) {
        return { ok: false, error: '无效部件' };
      }
      this.rocketConfig[slot] = partId;
      this.resetLaunch();
      return { ok: true, specs: this.getRocketSpecs() };
    }

    getRocketSpecs() {
      return computeRocketSpecs(this.rocketConfig);
    }

    resetLaunch() {
      const specs = this.getRocketSpecs();
      this.launchState = {
        phase: 'ready', // ready | flying | orbit | coast_end | failed
        altitudeKm: 0,
        velocityMs: 0,
        fuel: specs.fuelMass,
        maxFuel: specs.fuelMass,
        timeSec: 0,
        maxAltKm: 0,
        message: specs.canLiftOff
          ? `推重比 ${specs.twr} (>1.05)，预计 Δv ${specs.deltaV} m/s，随时可以发射！`
          : `⚠️ 推重比 ${specs.twr} 不足 1.05，火箭过重无法离地！请更换更强引擎或减轻舱段。`
      };
      return this.launchState;
    }

    startLaunch(rocketName) {
      const specs = this.getRocketSpecs();
      this.resetLaunch();
      if (!specs.canLiftOff) {
        this.launchState.phase = 'failed';
        this.launchState.message = `❌ 推重比仅 ${specs.twr}，无法克服地球重力离地！`;
        return { ok: false, state: this.launchState };
      }
      this.launchState.phase = 'flying';
      this.launchState.message = '🔥 主引擎点火！火箭冲破发射架！';
      this.saveData.launches += 1;
      const name = String(rocketName || '星航探索号').trim().slice(0, 16) || '星航探索号';
      this.saveData.rockets.push({ name, config: { ...this.rocketConfig }, deltaV: specs.deltaV, at: Date.now() });
      if (this.saveData.rockets.length > 8) this.saveData.rockets.shift();
      this.persist();
      return { ok: true, state: this.launchState };
    }

    stepLaunch(dt) {
      const st = this.launchState;
      if (!st || st.phase !== 'flying') return st;
      const specs = this.getRocketSpecs();
      const stepDt = Math.min(0.25, Math.max(0.01, Number(dt) || 0.05));
      st.timeSec += stepDt;

      const curMass = specs.dryMass + Math.max(0, st.fuel);
      const gravity = G0 * Math.pow(6371 / (6371 + Math.max(0, st.altitudeKm)), 2);
      const airDensity = st.altitudeKm < 75 ? Math.exp(-st.altitudeKm / 8.5) : 0;
      const dragAcc = (0.00045 * specs.dragCoeff * airDensity * st.velocityMs * Math.abs(st.velocityMs)) / Math.max(1, curMass);

      let thrustAcc = 0;
      if (st.fuel > 0) {
        const burned = Math.min(st.fuel, specs.burnRate * stepDt);
        st.fuel -= burned;
        thrustAcc = specs.thrust / curMass;
      }

      // 物理加速缩放，让 15~25 秒内呈现完整升空到近地轨道（200km）的清晰过程
      const simAccel = (thrustAcc - gravity - dragAcc) * 5.2;
      st.velocityMs += simAccel * stepDt;
      st.altitudeKm = Math.max(0, st.altitudeKm + (st.velocityMs * stepDt) / 1000 * 6.5);
      st.maxAltKm = Math.max(st.maxAltKm, st.altitudeKm);

      if (st.maxAltKm > this.saveData.maxAltitudeKm) {
        this.saveData.maxAltitudeKm = Math.round(st.maxAltKm);
        this.persist();
      }

      if (st.altitudeKm >= 200) {
        st.phase = 'orbit';
        st.message = `🛰️ 成功进入 ${Math.round(st.altitudeKm)} km 近地轨道！最高速度 ${Math.round(st.velocityMs)} m/s！`;
        this.awardBadge('orbit-achieved', 25);
      } else if (st.fuel <= 0 && st.velocityMs <= 0) {
        st.phase = 'coast_end';
        st.message = `🪂 燃料耗尽，本次最高抵达 ${st.maxAltKm.toFixed(1)} km（目标 200 km 入轨）。增加燃料或升级引擎再试！`;
      }
      return st;
    }

    // 2. 月球减速软着陆物理模拟
    resetLunar() {
      this.lunarState = {
        phase: 'ready', // ready | descending | landed | crashed
        x: 380,
        y: 48,
        vx: 14,
        vy: 6,
        fuel: 100,
        padX: 380,
        padWidth: 110,
        groundY: 360,
        thrusting: false,
        message: '准备降落！利用月球低重力（1.62 m/s²）与点喷推力平稳着陆在黄色着陆台。'
      };
      return this.lunarState;
    }

    startLunar() {
      this.resetLunar();
      this.lunarState.phase = 'descending';
      this.lunarState.vx = (this.rng() > 0.5 ? 1 : -1) * (10 + Math.round(this.rng() * 8));
      this.lunarState.message = '🌕 已脱离绕月轨道，请适时点火减速！';
      return this.lunarState;
    }

    stepLunar(dt, controls) {
      const st = this.lunarState;
      if (!st || st.phase !== 'descending') return st;
      const stepDt = Math.min(0.1, Math.max(0.01, Number(dt) || 0.03));
      const ctrl = controls || {};
      st.thrusting = false;

      // 月球重力（向 +y 向下加速，显示比例 × 9 保持真实惯性手感）
      const gScale = 9.0;
      let ax = 0;
      let ay = MOON_G * gScale;

      if (st.fuel > 0) {
        if (ctrl.thrust) {
          ay -= 3.8 * gScale;
          st.fuel = Math.max(0, st.fuel - 16 * stepDt);
          st.thrusting = true;
        }
        if (ctrl.left) {
          ax -= 18;
          st.fuel = Math.max(0, st.fuel - 6 * stepDt);
        }
        if (ctrl.right) {
          ax += 18;
          st.fuel = Math.max(0, st.fuel - 6 * stepDt);
        }
      }

      st.vx += ax * stepDt;
      st.vy += ay * stepDt;
      st.x = Math.max(24, Math.min(736, st.x + st.vx * stepDt));
      st.y += st.vy * stepDt;

      if (st.y >= st.groundY) {
        st.y = st.groundY;
        const speedY = Math.abs(st.vy) / 5.5;
        const speedX = Math.abs(st.vx) / 5.5;
        const onPad = Math.abs(st.x - st.padX) <= st.padWidth / 2;
        if (onPad && speedY <= 4.0 && speedX <= 3.0) {
          st.phase = 'landed';
          st.message = `🏆 完美软着陆！垂直速度 ${speedY.toFixed(1)} m/s，剩余燃料 ${Math.round(st.fuel)}%！`;
          this.saveData.lunarLandings += 1;
          this.awardBadge('lunar-lander', 30);
          this.persist();
        } else {
          st.phase = 'crashed';
          st.message = !onPad
            ? '💥 偏离黄色着陆区！注意左右姿控修正水平惯性。'
            : `💥 着陆速度过快（垂直 ${speedY.toFixed(1)} m/s，需 ≤ 4.0）！早一点点火减速。`;
        }
      }
      return st;
    }

    // 3. 火星基地能源与资源管理
    createInitialMarsBase() {
      return {
        sol: 1,
        energy: 60,
        water: 50,
        oxygen: 60,
        food: 50,
        materials: 45,
        dustStorm: false,
        modules: { solar: 2, rtg: 1, extractor: 1, greenhouse: 1, battery: 1 },
        alive: true,
        logs: ['Sol 1：星火火星前哨站启用！平衡电力、水、氧气与食物，抵御火星沙尘暴。']
      };
    }

    resetMarsBase() {
      this.marsState = this.createInitialMarsBase();
      return this.marsState;
    }

    upgradeMarsModule(modId) {
      const m = this.marsState;
      const costs = { solar: 15, rtg: 28, extractor: 18, greenhouse: 20, battery: 16 };
      const cost = costs[modId];
      if (!cost || !m.alive) return { ok: false, error: '无法扩建设施' };
      if (m.materials < cost) return { ok: false, error: `建材不足（需要 ${cost}，当前 ${m.materials}）` };
      m.materials -= cost;
      m.modules[modId] = (m.modules[modId] || 0) + 1;
      m.logs.unshift(`Sol ${m.sol}：扩建 ${modId} 至 Lv.${m.modules[modId]}（消耗建材 ${cost}）。`);
      return { ok: true, state: m };
    }

    advanceMarsSol() {
      const m = this.marsState;
      if (!m.alive) return { ok: false, state: m };
      m.sol += 1;
      // 每 3 个火星日可能遭遇火星沙尘暴（光伏发电下降 60%）
      m.dustStorm = m.sol % 3 === 0 || this.rng() < 0.25;
      const solarFactor = m.dustStorm ? 0.4 : 1.0;
      const energyProd = Math.round(m.modules.solar * 12 * solarFactor + m.modules.rtg * 14);
      const energyUse = m.modules.extractor * 6 + m.modules.greenhouse * 5 + 8;
      const maxEnergy = 60 + m.modules.battery * 30;
      m.energy = Math.max(0, Math.min(maxEnergy, m.energy + energyProd - energyUse));

      const powered = m.energy > 0;
      const waterDelta = (powered ? m.modules.extractor * 10 : 0) - (5 + m.modules.greenhouse * 3);
      const oxygenDelta = (powered ? m.modules.greenhouse * 9 : 0) - 7;
      const foodDelta = (powered ? m.modules.greenhouse * 8 : 0) - 6;

      m.water = Math.max(0, Math.min(120, m.water + waterDelta));
      m.oxygen = Math.max(0, Math.min(120, m.oxygen + oxygenDelta));
      m.food = Math.max(0, Math.min(120, m.food + foodDelta));
      m.materials += 14;

      if (m.oxygen <= 0 || m.water <= 0 || m.food <= 0) {
        m.alive = false;
        m.logs.unshift(`⚠️ Sol ${m.sol}：生命维持资源耗尽，基地进入休眠，请重建并提前扩建水冰开采与温室！`);
      } else {
        m.logs.unshift(
          `Sol ${m.sol}（${m.dustStorm ? '🌪️ 沙尘暴' : '☀️ 晴朗'}）：发电 +${energyProd} / 耗电 -${energyUse}，氧气 ${m.oxygen}，水 ${m.water}，食物 ${m.food}。`
        );
        if (m.sol > this.saveData.marsSols) {
          this.saveData.marsSols = m.sol;
          if (m.sol >= 5) this.awardBadge('mars-pioneer', 30);
          this.persist();
        }
      }
      m.logs = m.logs.slice(0, 12);
      return { ok: true, state: m };
    }

    // 4. 木星卫星探测 & 太阳系天文知识挑战
    answerMoonQuiz(moonId, optIndex) {
      const moon = JUPITER_MOONS.find(x => x.id === moonId);
      if (!moon) return { ok: false, error: '未知卫星' };
      const isCorrect = Number(optIndex) === moon.quiz.answer;
      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: moon.quiz, isCorrect, game: 'space-explorer' });
      }
      if (isCorrect && !this.saveData.exploredMoons.includes(moon.id)) {
        this.saveData.exploredMoons.push(moon.id);
        if (this.saveData.exploredMoons.length >= JUPITER_MOONS.length) {
          this.awardBadge('jupiter-explorer', 30);
        }
        this.persist();
      }
      return { ok: true, isCorrect, explain: moon.quiz.explain, exploredCount: this.saveData.exploredMoons.length };
    }

    getCurrentAstroQuiz() {
      return ASTRO_QUIZZES[this.astroIndex % ASTRO_QUIZZES.length];
    }

    answerAstroQuiz(optIndex) {
      const q = this.getCurrentAstroQuiz();
      const isCorrect = Number(optIndex) === q.answer;
      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: q, isCorrect, game: 'space-explorer' });
      }
      if (isCorrect && !this.saveData.astroSolved.includes(q.id)) {
        this.saveData.astroSolved.push(q.id);
        if (this.saveData.astroSolved.length >= 3) this.awardBadge('solar-scholar', 25);
        this.persist();
      }
      this.astroIndex = (this.astroIndex + 1) % ASTRO_QUIZZES.length;
      return { ok: true, isCorrect, explain: q.explain, solvedCount: this.saveData.astroSolved.length };
    }
  }

  return {
    SAVE_KEY,
    G0,
    MOON_G,
    ROCKET_PARTS,
    JUPITER_MOONS,
    ASTRO_QUIZZES,
    SOLAR_TARGETS,
    VEHICLES,
    computeRocketSpecs,
    computeDistanceScale,
    SpaceExplorerEngine
  };
});
