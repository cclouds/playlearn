/* PlayLearn V5.2 · 原创知识赛车引擎（单人/AI/双人分屏 / 漂移过弯 / 口算连对冲刺 / 英语道具对抗 / 错题修车 / 学科解锁赛道 / 金币改装） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    const Curriculum = require('../../shared/curriculum.js');
    module.exports = factory(Profile, Questions, Curriculum);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions, root.PlayLearnCurriculum);
    root.KnowledgeRacingEngine = api.KnowledgeRacingEngine;
    root.KnowledgeRacingData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Curriculum) {
  const SAVE_KEY = 'playlearn-knowledge-racing-v1';

  const TRACKS = [
    {
      id: 'forest',
      name: '🌲 森林绿道',
      theme: 'forest',
      skyTop: '#bceeff',
      skyBottom: '#eefce8',
      ground: '#6ccf7b',
      road: '#45506e',
      kerbA: '#ffce53',
      kerbB: '#ffffff',
      length: 1200,
      curveFreq: 0.012,
      curveAmp: 0.7,
      unlockLabel: '默认开放',
      isUnlocked() { return true; }
    },
    {
      id: 'desert',
      name: '🏜️ 沙漠峡谷',
      theme: 'desert',
      skyTop: '#ffd99c',
      skyBottom: '#fff2cf',
      ground: '#eab86c',
      road: '#5c4d42',
      kerbA: '#e85d3f',
      kerbB: '#fff6d8',
      length: 1450,
      curveFreq: 0.015,
      curveAmp: 0.9,
      unlockLabel: '数学累计答对 3 题 或 完赛 1 场解锁',
      isUnlocked(profile, save) {
        return ((profile.stats?.math?.correct) || 0) >= 3 || (save.racesFinished || 0) >= 1;
      }
    },
    {
      id: 'snow',
      name: '🏔️ 雪山冰道',
      theme: 'snow',
      skyTop: '#a8dcff',
      skyBottom: '#eef9ff',
      ground: '#d8f0ff',
      road: '#4e6380',
      kerbA: '#66c7ff',
      kerbB: '#ffffff',
      length: 1650,
      curveFreq: 0.018,
      curveAmp: 1.05,
      unlockLabel: '英语累计答对 3 题 或 完赛 2 场解锁',
      isUnlocked(profile, save) {
        return ((profile.stats?.english?.correct) || 0) >= 3 || (save.racesFinished || 0) >= 2;
      }
    },
    {
      id: 'space',
      name: '🚀 太空星环',
      theme: 'space',
      skyTop: '#161b3a',
      skyBottom: '#2d2568',
      ground: '#212650',
      road: '#3b4278',
      kerbA: '#7fe4cd',
      kerbB: '#ffce53',
      length: 1900,
      curveFreq: 0.02,
      curveAmp: 1.2,
      unlockLabel: '科学/语文累计答对 4 题 或 夺冠 2 次解锁',
      isUnlocked(profile, save) {
        const sciCh = ((profile.stats?.science?.correct) || 0) + ((profile.stats?.chinese?.correct) || 0);
        return sciCh >= 4 || (save.wins || 0) >= 2;
      }
    }
  ];

  const UPGRADES = [
    { id: 'engine', name: '极速引擎', icon: '⚙️', maxLevel: 5, baseCost: 15, desc: '提升最高直线速度 (+12/级)' },
    { id: 'tires', name: '漂移轮胎', icon: '🛞', maxLevel: 5, baseCost: 12, desc: '漂移充能更快、过弯不减速' },
    { id: 'nitro', name: '氮气涡轮', icon: '🔥', maxLevel: 5, baseCost: 18, desc: '口算加速与连对冲刺时间更长' }
  ];

  const PAINTS = [
    { id: 'coral', name: '烈焰珊瑚红', color: '#e85d3f', cost: 0 },
    { id: 'mint', name: '疾风薄荷绿', color: '#1fb58f', cost: 20 },
    { id: 'purple', name: '极光星辰紫', color: '#6651ce', cost: 30 },
    { id: 'gold', name: '冠军流光金', color: '#f2b705', cost: 45 }
  ];

  const TRACK_PHYSICS = {
    forest: { grip: 1.0, accel: 3.8, drag: 0.08, label: '柏油抓地' },
    desert: { grip: 0.88, accel: 3.4, drag: 0.12, label: '沙地抗滑' },
    snow: { grip: 0.68, accel: 3.2, drag: 0.06, label: '冰面漂移' },
    space: { grip: 0.82, accel: 4.1, drag: 0.04, label: '低重力极速' }
  };

  const ENGLISH_ITEMS = [
    { id: 'rocket', name: '英语火箭推进', icon: '🚀', desc: '瞬间前冲 +140m 并大幅加速！' },
    { id: 'bubble', name: '减速泡泡干扰', icon: '🫧', desc: '让前方对手减速 3 秒！' },
    { id: 'shield', name: '知识护盾', icon: '🛡️', desc: '恢复耐久并抵挡一次路障或道具攻击！' },
    { id: 'emp', name: '电磁脉冲', icon: '⚡', desc: '震停领先对手 2.5 秒并夺取加速！' },
    { id: 'magnet', name: '磁力冲刺', icon: '🧲', desc: '吸附前方气流滑流加速 +90m！' },
    { id: 'banana', name: '香蕉油渍', icon: '🍌', desc: '在身后丢下油渍路障阻挡追兵！' }
  ];

  const FALLBACK_ENGLISH_WORDS = [
    { prompt: '「速度 / 快速的」对应的英语单词是？', options: ['fast', 'slow', 'heavy', 'cold'], answer: 0, tag: '赛车词汇' },
    { prompt: '「星星 / 星球」对应的英语单词是？', options: ['star', 'stone', 'river', 'tree'], answer: 0, tag: '自然词汇' },
    { prompt: '「森林」对应的英语单词是？', options: ['forest', 'desert', 'ocean', 'bridge'], answer: 0, tag: '地理词汇' },
    { prompt: '「胜利 / 赢」对应的英语单词是？', options: ['win', 'wait', 'walk', 'wash'], answer: 0, tag: '动作词汇' },
    { prompt: '「雪山 / 雪」对应的英语单词是？', options: ['snow', 'sand', 'wind', 'fire'], answer: 0, tag: '天气词汇' },
    { prompt: '「梦想」对应的英语单词是？', options: ['dream', 'drum', 'desk', 'door'], answer: 0, tag: '核心词汇' }
  ];

  function createEmptySave() {
    return {
      version: 2,
      racesFinished: 0,
      wins: 0,
      bestTimes: {},
      ghostTrails: {},
      upgrades: { engine: 1, tires: 1, nitro: 1 },
      ownedPaints: ['coral'],
      equippedPaint: 'coral',
      totalRepairs: 0,
      totalItemsUsed: 0,
      shortcutsTaken: 0,
      maxStreak: 0
    };
  }

  function createRacer(id, name, color, isAI, stats) {
    return {
      id,
      name,
      color,
      isAI,
      pos: 0,
      lane: 0, // -1 .. 1
      latVel: 0,
      speed: 0,
      maxSpeed: stats.maxSpeed,
      driftRate: stats.driftRate,
      nitroMult: stats.nitroMult,
      durability: 100,
      driftCharge: 0,
      drifting: false,
      boostTimer: 0,
      slowTimer: 0,
      shield: false,
      heldItem: null,
      streak: 0,
      shortcuts: 0,
      finished: false,
      finishTime: null,
      steerInput: 0,
      driftInput: false
    };
  }

  class KnowledgeRacingEngine {
    constructor(storage, options) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (options && options.rng) || Math.random;
      this.curriculumLaunch = options && options.curriculumLaunch && options.curriculumLaunch.active
        ? options.curriculumLaunch
        : null;
      this.saveData = this.load();
      this.race = null;
      this.currentMathQuiz = null;
      this.currentItemQuiz = null;
      this.currentRepairQuiz = null;
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        const base = createEmptySave();
        return {
          version: 2,
          racesFinished: Number(raw.racesFinished) || 0,
          wins: Number(raw.wins) || 0,
          bestTimes: raw.bestTimes && typeof raw.bestTimes === 'object' ? Object.assign({}, raw.bestTimes) : {},
          ghostTrails: raw.ghostTrails && typeof raw.ghostTrails === 'object' ? JSON.parse(JSON.stringify(raw.ghostTrails)) : {},
          upgrades: Object.assign(base.upgrades, raw.upgrades || {}),
          ownedPaints: Array.isArray(raw.ownedPaints) && raw.ownedPaints.length > 0 ? Array.from(new Set(['coral'].concat(raw.ownedPaints))) : ['coral'],
          equippedPaint: typeof raw.equippedPaint === 'string' ? raw.equippedPaint : 'coral',
          totalRepairs: Number(raw.totalRepairs) || 0,
          totalItemsUsed: Number(raw.totalItemsUsed) || 0,
          shortcutsTaken: Number(raw.shortcutsTaken) || 0,
          maxStreak: Number(raw.maxStreak) || 0
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.saveData));
        return true;
      } catch (_) {
        return false;
      }
    }

    getTrackStatuses() {
      const profile = Profile.loadProfile(this.storage);
      return TRACKS.map(t => ({
        ...t,
        unlocked: t.isUnlocked(profile, this.saveData),
        bestTime: this.saveData.bestTimes[t.id] || null
      }));
    }

    getPlayerStats() {
      const u = this.saveData.upgrades;
      return {
        maxSpeed: 120 + (u.engine - 1) * 14,
        driftRate: 36 + (u.tires - 1) * 9,
        nitroMult: 1 + (u.nitro - 1) * 0.16
      };
    }

    getUpgradeCost(upgradeId) {
      const def = UPGRADES.find(u => u.id === upgradeId);
      if (!def) return null;
      const lvl = this.saveData.upgrades[upgradeId] || 1;
      if (lvl >= def.maxLevel) return null;
      return def.baseCost * lvl;
    }

    buyUpgrade(upgradeId) {
      const def = UPGRADES.find(u => u.id === upgradeId);
      if (!def) return { ok: false, error: '未知改装部件' };
      const lvl = this.saveData.upgrades[upgradeId] || 1;
      if (lvl >= def.maxLevel) return { ok: false, error: `${def.name}已达满级` };
      const cost = def.baseCost * lvl;
      const spend = Profile.spendIslandCoins(this.storage, cost);
      if (!spend.ok) return { ok: false, error: spend.error || '学习金币不足', coins: spend.coins };
      this.saveData.upgrades[upgradeId] = lvl + 1;
      this.save();
      return { ok: true, level: lvl + 1, spent: cost, coins: spend.coins };
    }

    selectOrBuyPaint(paintId) {
      const paint = PAINTS.find(p => p.id === paintId);
      if (!paint) return { ok: false, error: '未知涂装' };
      if (!this.saveData.ownedPaints.includes(paintId)) {
        const spend = Profile.spendIslandCoins(this.storage, paint.cost);
        if (!spend.ok) return { ok: false, error: spend.error || '学习金币不足' };
        this.saveData.ownedPaints.push(paintId);
      }
      this.saveData.equippedPaint = paintId;
      this.save();
      return { ok: true, paint };
    }

    startCup() {
      this.cup = { round: 0, points: { p1:0, ai1:0, ai2:0, ai3:0 } };
      return this.nextRound();
    }

    nextRound() {
      if (!this.cup || this.cup.round >= TRACKS.length || (this.cup.round && !this.race.finished)) return;
      return this.startRace('ai', TRACKS[this.cup.round++].id, true);
    }

    startRace(mode, trackId, cupRound = false) {
      if (!cupRound) this.cup = null;
      const tracks = this.getTrackStatuses();
      const track = tracks.find(t => t.id === trackId && (cupRound || t.unlocked)) || tracks[0];
      const paint = PAINTS.find(p => p.id === this.saveData.equippedPaint) || PAINTS[0];
      const pStats = this.getPlayerStats();

      const adScale = Profile && this.storage && typeof Profile.getAdaptiveDifficulty === 'function'
        ? (Profile.getAdaptiveDifficulty(this.storage, 'math')?.challengeScale?.aiSpeedScale || 1)
        : 1;
      const racers = [createRacer('p1', '小队长(P1)', paint.color, false, pStats)];
      if (mode === 'split') {
        racers.push(createRacer('p2', '伙伴(P2)', '#1e78c8', false, { maxSpeed: pStats.maxSpeed, driftRate: pStats.driftRate, nitroMult: pStats.nitroMult }));
      } else if (mode === 'ai') {
        racers.push(createRacer('ai1', '疾风小狐', '#f59e0b', true, { maxSpeed: Math.round(122 * adScale), driftRate: 34, nitroMult: 1 }));
        racers.push(createRacer('ai2', '沙丘豹豹', '#16766b', true, { maxSpeed: Math.round(114 * adScale), driftRate: 30, nitroMult: 1 }));
        racers.push(createRacer('ai3', '星辰机械猫', '#8a4ec7', true, { maxSpeed: Math.round(128 * adScale), driftRate: 38, nitroMult: 1 }));
      }

      // 沿赛道分布路障、道具箱、赛道隐藏捷径与跳板
      const hazards = [];
      for (let d = 190; d < track.length - 120; d += 210) {
        hazards.push({
          pos: d,
          lane: (Math.floor(this.rng() * 3) - 1) * 0.58,
          hitBy: {}
        });
      }

      const itemBoxes = [];
      for (let d = 260; d < track.length - 180; d += 320) {
        itemBoxes.push({
          pos: d,
          lane: (Math.floor(this.rng() * 3) - 1) * 0.5,
          takenBy: {}
        });
      }

      const shortcuts = [
        { pos: Math.round(track.length * 0.34), lane: -0.78, jump: 110, label: '左侧捷径隧道', usedBy: {} },
        { pos: Math.round(track.length * 0.68), lane: 0.78, jump: 110, label: '右侧飞跃捷径', usedBy: {} }
      ];

      const gates = [];
      for (let pos = 480; pos < track.length - 80; pos += 560) {
        const a = 2 + Math.floor(this.rng() * 8), b = 1 + Math.floor(this.rng() * 9);
        const left = this.rng() < 0.5;
        gates.push({ pos, sum: a + b, text: `${a} + ${b}`, left: left ? a + b : a + b + 1, right: left ? a + b - 1 : a + b });
      }
      const savedGhost = this.saveData.ghostTrails?.[track.id] || null;
      const activeCurr = this.curriculumLaunch && this.curriculumLaunch.active ? this.curriculumLaunch : null;
      this.race = {
        runId: 'race-' + Date.now() + '-' + Math.floor(this.rng() * 10000),
        settled: false,
        curriculumStats: activeCurr ? {
          chapterKey: activeCurr.chapterKey,
          stageKey: activeCurr.stageKey,
          ownerProfileId: activeCurr.ownerProfileId,
          firstAttemptTotal: 0,
          firstAttemptCorrect: 0,
          answeredIds: [],
          settlement: null
        } : null,
        physics: TRACK_PHYSICS[track.theme] || TRACK_PHYSICS.forest,
        curveScale: 0.85 + this.rng() * 0.3,
        gates,
        itemBoxes,
        shortcuts,
        ghostTrail: savedGhost,
        ghostRecording: [],
        lastGhostSampleAt: 0,
        ghostState: savedGhost ? { pos: 0, lane: 0, deltaSec: 0 } : null,
        mode: mode || 'ai',
        track,
        racers,
        hazards,
        elapsed: 0,
        finished: false,
        winnerId: null,
        log: `🚦 比赛开始！【${track.name}】全长 ${track.length}m · ${(TRACK_PHYSICS[track.theme] || TRACK_PHYSICS.forest).label}${mode === 'ghost' ? (savedGhost ? ' · 幽灵影子已就位' : ' · 首跑将录下你的幽灵影子') : ''}`
      };
      this.drawMathQuiz();
      return this.race;
    }

    getTrackCurveAt(pos) {
      if (!this.race) return 0;
      return Math.sin(pos * this.race.track.curveFreq * this.race.curveScale) * this.race.track.curveAmp;
    }

    step(dt) {
      if (!this.race || this.race.finished) return this.race;
      const safeDt = Math.min(0.1, Math.max(0.01, Number(dt) || 0.033));
      this.race.elapsed += safeDt;

      for (const r of this.race.racers) {
        if (r.finished) continue;

        const curve = this.getTrackCurveAt(r.pos);
        if (r.isAI) {
          // 智能 AI 沿弯道中心行驶并轻微躲避路障
          let targetLane = -curve * 0.25;
          const nearHaz = this.race.hazards.find(h => h.pos > r.pos && h.pos - r.pos < 95);
          if (nearHaz && Math.abs(nearHaz.lane - targetLane) < 0.35) {
            targetLane = nearHaz.lane > 0 ? -0.55 : 0.55;
          }
          r.steerInput = Math.max(-1, Math.min(1, (targetLane - r.lane) * 2.4));
          r.driftInput = Math.abs(curve) > 0.55;
        }

        // 车辆物理：抓地力 + 侧滑惯性 + 弯道离心力 + 路面阻力
        const phys = this.race.physics || TRACK_PHYSICS.forest;
        r.steering = (r.steering || 0) + (r.steerInput - (r.steering || 0)) * Math.min(1, safeDt * 11 * phys.grip);
        const desiredLat = r.steering * (1.85 + (r.drifting ? 0.35 : 0)) - curve * (0.34 / Math.max(0.6, phys.grip));
        r.latVel = (r.latVel || 0) + (desiredLat - (r.latVel || 0)) * Math.min(1, safeDt * 9 * phys.grip);
        r.lane += r.latVel * safeDt;
        r.lane = Math.max(-1.15, Math.min(1.15, r.lane));
        const offRoad = Math.abs(r.lane) > 0.92;

        // 漂移充能与释放 Mini-Turbo
        if (r.driftInput && Math.abs(r.steerInput) > 0.1) {
          r.drifting = true;
          r.driftCharge = Math.min(100, r.driftCharge + r.driftRate * safeDt);
        } else {
          if (r.drifting && r.driftCharge >= 35) {
            r.boostTimer = Math.max(r.boostTimer, (1.4 + (r.driftCharge >= 80 ? 0.7 : 0)) * r.nitroMult);
          }
          r.drifting = false;
          r.driftCharge = Math.max(0, r.driftCharge - 55 * safeDt);
        }

        if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - safeDt);
        if (r.slowTimer > 0) r.slowTimer = Math.max(0, r.slowTimer - safeDt);

        const healthFactor = r.durability <= 20 ? 0.58 : (r.durability <= 50 ? 0.82 : 1.0);
        let targetSpeed = r.maxSpeed * healthFactor * (1 - phys.drag * 0.25);
        if (offRoad) targetSpeed *= 0.65;
        if (r.boostTimer > 0) targetSpeed *= 1.48;
        if (r.slowTimer > 0) targetSpeed *= 0.62;

        r.speed += (targetSpeed - r.speed) * Math.min(1, safeDt * phys.accel);
        const before = r.pos;
        r.pos += r.speed * safeDt;

        // 道具箱拾取与 AI 道具对抗
        for (const box of this.race.itemBoxes || []) {
          if (!box.takenBy[r.id] && Math.abs(r.pos - box.pos) < 18 && Math.abs(r.lane - box.lane) < 0.34) {
            box.takenBy[r.id] = true;
            const picked = ENGLISH_ITEMS[Math.floor(this.rng() * ENGLISH_ITEMS.length)];
            r.heldItem = picked;
            if (!r.isAI) {
              this.race.log = `🎁 ${r.name} 拾取道具【${picked.icon} ${picked.name}】！点击右侧按钮释放！`;
            } else if (this.rng() < 0.65) {
              this.useHeldItem(r.id);
            }
          }
        }

        // 隐藏赛道捷径入口（漂移充能 >= 30 或带护盾切入外侧捷径）
        for (const sc of this.race.shortcuts || []) {
          if (!sc.usedBy[r.id] && !r.isAI && before < sc.pos && r.pos >= sc.pos && Math.abs(r.lane - sc.lane) < 0.42) {
            if (r.driftCharge >= 30 || r.shield || r.boostTimer > 0) {
              sc.usedBy[r.id] = true;
              r.pos = Math.min(this.race.track.length - 5, r.pos + sc.jump);
              r.boostTimer = Math.max(r.boostTimer, 1.8);
              r.shortcuts = (r.shortcuts || 0) + 1;
              this.saveData.shortcutsTaken = (this.saveData.shortcutsTaken || 0) + 1;
              this.race.log = `🌀 ${r.name} 成功切入【${sc.label}】！直跃 +${sc.jump}m！`;
            }
          }
        }

        const gate = this.race.gates.find(g => before < g.pos && r.pos >= g.pos);
        if (gate && !r.isAI && Math.abs(r.lane) > 0.12) {
          const hit = (r.lane < 0 ? gate.left : gate.right) === gate.sum;
          if (hit) {
            r.boostTimer = 1.8;
            r.shield = true;
            r.gates = (r.gates || 0) + 1;
          } else r.slowTimer = 0.6;
          this.race.log = r.name + (hit ? ' 穿过捷径！加速并获得护盾' : ' 绕路减速，正确答案 ' + gate.sum);
        }

        // 路障碰撞检测
        for (const h of this.race.hazards) {
          if (!h.hitBy[r.id] && Math.abs(r.pos - h.pos) < 16 && Math.abs(r.lane - h.lane) < 0.3) {
            h.hitBy[r.id] = true;
            if (r.shield) {
              r.shield = false;
              if (!r.isAI) this.race.log = `🛡️ ${r.name} 的知识护盾完美挡住了路障！`;
            } else {
              r.durability = Math.max(10, r.durability - 24);
              r.speed *= 0.52;
              if (!r.isAI) this.race.log = `💥 ${r.name} 撞到路障，耐久降至 ${r.durability}%！点击「错题修车」恢复！`;
            }
          }
        }

        if (r.pos >= this.race.track.length) {
          r.pos = this.race.track.length;
          r.finished = true;
          r.finishTime = Number(this.race.elapsed.toFixed(2));
          if (!this.race.winnerId) this.race.winnerId = r.id;
        }
      }

      // 幽灵轨迹采样与实时插值对比
      const p1 = this.race.racers[0];
      if (p1 && this.race.elapsed - (this.race.lastGhostSampleAt || 0) >= 0.4) {
        this.race.lastGhostSampleAt = this.race.elapsed;
        this.race.ghostRecording.push({
          t: Number(this.race.elapsed.toFixed(2)),
          pos: Math.round(p1.pos),
          lane: Number(p1.lane.toFixed(2))
        });
      }
      if (this.race.ghostTrail && this.race.ghostTrail.length > 0 && p1) {
        const samples = this.race.ghostTrail;
        let gSample = samples[samples.length - 1];
        for (let i = 0; i < samples.length; i++) {
          if (samples[i].t >= this.race.elapsed) {
            gSample = samples[i];
            break;
          }
        }
        this.race.ghostState = {
          pos: gSample.pos,
          lane: gSample.lane,
          deltaMeters: Math.round(p1.pos - gSample.pos)
        };
      }

      const humans = this.race.racers.filter(r => !r.isAI);
      if (humans.every(h => h.finished)) {
        this.finishRace();
      }
      return this.race;
    }

    useHeldItem(racerId) {
      if (!this.race || this.race.finished) return { ok: false, error: '当前不在比赛中' };
      const racer = this.race.racers.find(r => r.id === (racerId || 'p1'));
      if (!racer || !racer.heldItem) return { ok: false, error: '道具槽为空' };
      const item = racer.heldItem;
      racer.heldItem = null;
      if (!racer.isAI) {
        this.saveData.totalItemsUsed += 1;
        this.save();
      }
      if (item.id === 'rocket') {
        racer.pos = Math.min(this.race.track.length - 5, racer.pos + 120);
        racer.boostTimer = Math.max(racer.boostTimer, 2.4 * racer.nitroMult);
      } else if (item.id === 'magnet') {
        racer.pos = Math.min(this.race.track.length - 5, racer.pos + 90);
        racer.boostTimer = Math.max(racer.boostTimer, 1.8 * racer.nitroMult);
      } else if (item.id === 'shield') {
        racer.shield = true;
        racer.durability = Math.min(100, racer.durability + 25);
      } else if (item.id === 'banana') {
        this.race.hazards.push({
          pos: Math.max(20, racer.pos - 22),
          lane: racer.lane,
          hitBy: { [racer.id]: true }
        });
      } else {
        // bubble / emp 攻击其他车手（对方有护盾可格挡）
        for (const other of this.race.racers) {
          if (other.id === racer.id) continue;
          if (other.shield) {
            other.shield = false;
            if (!other.isAI) this.race.log = `🛡️ ${other.name} 用护盾挡下了 ${racer.name} 的${item.name}！`;
          } else {
            other.slowTimer = Math.max(other.slowTimer, item.id === 'emp' ? 2.5 : 3.0);
          }
        }
        if (item.id === 'emp') racer.boostTimer = Math.max(racer.boostTimer, 1.2);
      }
      this.race.log = `${item.icon} ${racer.name} 释放【${item.name}】！`;
      return { ok: true, item };
    }

    finishRace() {
      if (!this.race || this.race.finished) return null;
      this.race.finished = true;
      const sorted = this.race.racers.slice().sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        return b.pos - a.pos;
      });
      const p1Rank = sorted.findIndex(r => r.id === 'p1') + 1;
      const p1 = this.race.racers[0];
      const won = p1Rank === 1;
      const trackId = this.race.track.id;

      this.saveData.racesFinished += 1;
      if (won) this.saveData.wins += 1;
      let beatGhost = false;
      const prevBest = this.saveData.bestTimes[trackId];
      if (p1.finishTime && (!prevBest || p1.finishTime < prevBest)) {
        beatGhost = Boolean(prevBest);
        this.saveData.bestTimes[trackId] = p1.finishTime;
        if (Array.isArray(this.race.ghostRecording) && this.race.ghostRecording.length > 0) {
          this.saveData.ghostTrails[trackId] = this.race.ghostRecording.slice(0, 120);
        }
      }
      this.save();

      const runId = this.race.runId || ('race-' + Date.now());
      const coinsEarned = won ? 25 : 12;
      if (!this.race.settled) {
        this.race.settled = true;
        Profile.grantIslandCoins(this.storage, coinsEarned, `racing-finish:${runId}`);
      }
      const firstClear = Profile.grantRewardOnce(this.storage, `racing-clear:${trackId}`, {
        coins: 20,
        xp: 35,
        stars: 1
      });
      // V11.3: 仅当本次比赛是以教材关卡模式（?curriculum=1）启动时，才按本次真实首答成绩结算；普通比赛绝不计入教材通关
      let curriculumSettlement = null;
      if (this.curriculumLaunch && this.curriculumLaunch.active && this.race.curriculumStats && Curriculum) {
        const cs = this.race.curriculumStats;
        const runnerSession = typeof globalThis !== 'undefined' && globalThis.PlayLearnCurriculumRunner?.getActiveSession?.();
        const useRunner = runnerSession && runnerSession.ctx?.chapterKey === cs.chapterKey && runnerSession.ctx?.stageKey === cs.stageKey;
        const totalAns = useRunner ? runnerSession.firstAttemptTotal : cs.firstAttemptTotal;
        const totalCorr = useRunner ? runnerSession.firstAttemptCorrect : cs.firstAttemptCorrect;
        curriculumSettlement = Curriculum.recordCurriculumStageResult(this.storage, {
          course: this.curriculumLaunch.course,
          chapterKey: cs.chapterKey,
          stageKey: cs.stageKey,
          stage: this.curriculumLaunch.stageIndex,
          isBoss: this.curriculumLaunch.isBoss,
          gameId: 'knowledge-racing',
          expectedProfileId: cs.ownerProfileId,
          firstAttemptTotal: totalAns,
          firstAttemptCorrect: totalCorr,
          passed: true
        });
        cs.settlement = curriculumSettlement;
        if (runnerSession && curriculumSettlement.ok && curriculumSettlement.passed) {
          runnerSession.settled = true;
          runnerSession.settlement = curriculumSettlement;
          if (typeof runnerSession._render === 'function') runnerSession._render();
        }
      }

      this.race.result = {
        p1Rank,
        won,
        beatGhost,
        curriculumSettlement,
        shortcuts: p1.shortcuts || 0,
        finishTime: p1.finishTime || Number(this.race.elapsed.toFixed(2)),
        coinsEarned: coinsEarned + (firstClear.addedCoins || 0),
        firstClearBonus: !firstClear.duplicate,
        standings: sorted.map((r, i) => ({ rank: i + 1, id: r.id, name: r.name, pos: Math.round(r.pos), finishTime: r.finishTime }))
      };
      if (this.cup) {
        sorted.forEach((r,i) => { this.cup.points[r.id] += [5,3,2,1][i]; });
        this.cup.table = sorted.map(r => ({name:r.name, points:this.cup.points[r.id]}))
          .sort((a,b) => b.points-a.points);
        this.cup.done = this.cup.round === TRACKS.length;
      }
      return this.race.result;
    }

    drawMathQuiz() {
      const ad = Profile && this.storage ? Profile.getAdaptiveDifficulty(this.storage, 'math') : null;
      if (this.curriculumLaunch && this.curriculumLaunch.active && Curriculum && this.storage) {
        const currQ = Curriculum.pickCurriculumQuestion(this.storage, this.curriculumLaunch.course.subject, {
          course: this.curriculumLaunch.course,
          rng: this.rng,
          level: ad ? ad.level : 1,
          recentIds: this.race?.curriculumStats?.answeredIds || [],
          allowAnySubject: true
        });
        if (currQ) {
          this.currentMathQuiz = currQ;
          this.mathQuizOpenedAt = Date.now();
          return currQ;
        }
      }
      const enabledPacks = Profile.getEnabledPacks(this.storage);
      const gradeMatch = enabledPacks.join(',').match(/grade([1-6])/);
      const grade = gradeMatch ? Number(gradeMatch[1]) : 3;
      const q = Questions && typeof Questions.generateDynamicMath === 'function'
        ? Questions.generateDynamicMath(this.rng, ad ? ad.level : 1, grade)
        : { id: 'race-m-1', subject: 'math', tag: '极速口算', prompt: '7 × 8 = ?', options: ['54', '56', '64', '48'], answer: 1, explain: '七八五十六' };
      this.currentMathQuiz = q;
      this.mathQuizOpenedAt = Date.now();
      return q;
    }

    exportSnapshot() {
      if (!this.race || this.race.finished) return null;
      const p1 = this.race.racers[0];
      if (!p1 || p1.pos < 10) return null;
      return {
        version: 1,
        runId: this.race.runId,
        mode: this.race.mode,
        trackId: this.race.track.id,
        elapsed: Number(this.race.elapsed.toFixed(2)),
        curveScale: this.race.curveScale,
        settled: Boolean(this.race.settled),
        curriculumStats: this.race.curriculumStats ? JSON.parse(JSON.stringify(this.race.curriculumStats)) : null,
        cup: this.cup ? JSON.parse(JSON.stringify(this.cup)) : null,
        racers: this.race.racers.map(r => Object.assign({}, r)),
        log: this.race.log
      };
    }

    restoreSnapshot(snap) {
      if (!snap || typeof snap !== 'object' || !snap.trackId || !Array.isArray(snap.racers)) {
        return { ok: false, error: '无效赛车局内快照' };
      }
      this.startRace(snap.mode || 'ai', snap.trackId, Boolean(snap.cup));
      this.cup = snap.cup ? JSON.parse(JSON.stringify(snap.cup)) : null;
      this.race.runId = String(snap.runId || this.race.runId);
      this.race.elapsed = Math.max(0, Number(snap.elapsed) || 0);
      this.race.curveScale = Number(snap.curveScale) || 1;
      this.race.settled = Boolean(snap.settled);
      if (snap.curriculumStats && this.curriculumLaunch?.active && snap.curriculumStats.chapterKey === this.curriculumLaunch.chapterKey) {
        this.race.curriculumStats = JSON.parse(JSON.stringify(snap.curriculumStats));
      }
      this.race.racers = snap.racers.map(r => Object.assign({}, r));
      this.race.log = '⏯️ 已恢复上次赛车赛道位置与冲刺状态！';
      return { ok: true, race: this.race };
    }

    answerMathBoost(choiceIdx, racerId) {
      const q = this.currentMathQuiz;
      if (!q) return { ok: false, error: '题目尚未就绪' };
      const correct = Number(choiceIdx) === q.answer;
      const racer = (this.race && this.race.racers.find(r => r.id === (racerId || 'p1'))) || null;

      Profile.recordAnswer(this.storage, {
        game: 'knowledge-racing',
        question: Object.assign({ subject: 'math' }, q),
        isCorrect: correct,
        isFirstAttempt: true,
        responseMs: Math.max(300, Date.now() - (this.mathQuizOpenedAt || Date.now()))
      });

      if (this.curriculumLaunch && this.curriculumLaunch.active && this.race?.curriculumStats && q.fromCurriculum) {
        const cs = this.race.curriculumStats;
        const qid = String(q.id || q.prompt);
        if (!cs.answeredIds.includes(qid)) {
          cs.answeredIds.push(qid);
          cs.firstAttemptTotal += 1;
          if (correct) cs.firstAttemptCorrect += 1;
        }
      }

      let streakSprint = false;
      if (correct && racer) {
        racer.streak += 1;
        if (racer.streak > this.saveData.maxStreak) {
          this.saveData.maxStreak = racer.streak;
          this.save();
        }
        streakSprint = racer.streak >= 3;
        racer.boostTimer = Math.max(racer.boostTimer, (streakSprint ? 3.2 : 1.9) * racer.nitroMult);
        racer.pos = Math.min(this.race.track.length - 5, racer.pos + (streakSprint ? 65 : 28));
        this.race.log = streakSprint
          ? `🔥 ${racer.name} ${racer.streak} 连对触发【超级连对冲刺】！极速狂飙！`
          : `⚡ ${racer.name} 口算加速成功！（${racer.streak} 连对）`;
      } else if (racer) {
        racer.streak = 0;
        racer.speed *= 0.85;
        this.race.log = `💡 答错小减速，正确答案：${q.options[q.answer]}（已记入错题本）`;
      }

      this.drawMathQuiz();
      return {
        ok: true,
        correct,
        streak: racer ? racer.streak : 0,
        streakSprint,
        correctText: q.options[q.answer],
        nextQuestion: this.currentMathQuiz
      };
    }

    drawEnglishItemQuiz() {
      const enabledPacks = Profile.getEnabledPacks(this.storage);
      let q = null;
      if (Questions && typeof Questions.pickQuestion === 'function') {
        q = Questions.pickQuestion('english', { enabledPacks, rng: this.rng });
      }
      if (!q) {
        const fb = FALLBACK_ENGLISH_WORDS[Math.floor(this.rng() * FALLBACK_ENGLISH_WORDS.length)];
        q = Object.assign({ id: 'race-eng-' + Math.floor(this.rng() * 10000), subject: 'english', explain: '记牢赛车英语道具词！' }, fb);
      }
      const item = ENGLISH_ITEMS[Math.floor(this.rng() * ENGLISH_ITEMS.length)];
      this.currentItemQuiz = { question: q, item };
      return this.currentItemQuiz;
    }

    answerEnglishItem(choiceIdx, racerId) {
      if (!this.currentItemQuiz) return { ok: false, error: '当前没有英语道具题' };
      const { question: q, item } = this.currentItemQuiz;
      const correct = Number(choiceIdx) === q.answer;

      Profile.recordAnswer(this.storage, {
        game: 'knowledge-racing',
        question: Object.assign({ subject: 'english' }, q),
        isCorrect: correct,
        isFirstAttempt: true
      });

      const racer = (this.race && this.race.racers.find(r => r.id === (racerId || 'p1'))) || null;
      if (correct && racer) {
        this.saveData.totalItemsUsed += 1;
        this.save();
        if (item.id === 'rocket') {
          racer.pos = Math.min(this.race.track.length - 5, racer.pos + 120);
          racer.boostTimer = Math.max(racer.boostTimer, 2.5 * racer.nitroMult);
        } else if (item.id === 'shield') {
          racer.shield = true;
          racer.durability = Math.min(100, racer.durability + 25);
        } else if (item.id === 'bubble') {
          for (const other of this.race.racers) {
            if (other.id !== racer.id) other.slowTimer = Math.max(other.slowTimer, 3.0);
          }
        }
        this.race.log = `${item.icon} ${racer.name} 英语道具【${item.name}】发动成功！`;
      } else if (this.race) {
        this.race.log = `❌ 英语道具未触发，正确答案：${q.options[q.answer]}`;
      }

      this.currentItemQuiz = null;
      return { ok: true, correct, item, correctText: q.options[q.answer] };
    }

    drawRepairQuiz() {
      const wrongPool = Profile.getWrongPool(this.storage);
      let q = null;
      let fromWrongPool = false;
      if (wrongPool.length > 0) {
        q = wrongPool[0];
        fromWrongPool = true;
      } else {
        const enabledPacks = Profile.getEnabledPacks(this.storage);
        q = Questions && typeof Questions.pickQuestion === 'function'
          ? Questions.pickQuestion('math', { enabledPacks, rng: this.rng })
          : this.drawMathQuiz();
      }
      this.currentRepairQuiz = { question: q, fromWrongPool };
      return this.currentRepairQuiz;
    }

    answerRepairQuiz(choiceIdx, racerId) {
      if (!this.currentRepairQuiz) return { ok: false, error: '当前没有修车题' };
      const { question: q, fromWrongPool } = this.currentRepairQuiz;
      const correct = Number(choiceIdx) === q.answer;

      Profile.recordAnswer(this.storage, {
        game: 'knowledge-racing',
        question: Object.assign({ subject: q.subject || 'math' }, q),
        isCorrect: correct,
        isFirstAttempt: true
      });

      const racer = (this.race && this.race.racers.find(r => r.id === (racerId || 'p1'))) || null;
      if (correct && racer) {
        racer.durability = Math.min(100, racer.durability + 50);
        racer.boostTimer = Math.max(racer.boostTimer, 1.5);
        this.saveData.totalRepairs += 1;
        this.save();
        if (this.race) {
          this.race.log = `🔧 ${racer.name} 错题修车成功！耐久恢复至 ${racer.durability}% 并获得出站加速！`;
        }
      }
      this.currentRepairQuiz = null;
      return {
        ok: true,
        correct,
        fromWrongPool,
        durability: racer ? racer.durability : 100,
        correctText: q.options[q.answer]
      };
    }
  }

  return {
    SAVE_KEY,
    TRACKS,
    TRACK_PHYSICS,
    UPGRADES,
    PAINTS,
    ENGLISH_ITEMS,
    KnowledgeRacingEngine
  };
});
