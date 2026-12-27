/* PlayLearn V6.1 · 原创 3D 地牢大冒险引擎
 * - 战士 / 法师 / 弓箭手三职业 + 主动技能与自动攻击
 * - 随机可通关地牢生成器（BFS 连通校验 + 宝箱 + 裂缝隐藏房间 + 每 5 层 Boss）
 * - 数学答题强攻 + 英语答题回血（直连统一学习档案、动态难度与答题速度）
 * - 四品质（普通/精良/史诗/传说）掉落装备系统 + 已有精灵图鉴伙伴跟随助战
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    const Sprites = require('../../shared/sprites-60.js');
    let Words = null;
    try { Words = require('../word-duel/words.js'); } catch (_) {}
    module.exports = factory(Profile, Questions, Sprites, Words);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions, root.PlayLearnSprites60, root.WordDuelWords);
    root.Dungeon3DEngine = api.Dungeon3DEngine;
    root.Dungeon3DData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Sprites, Words) {
  const SAVE_KEY = 'playlearn-dungeon-3d-v1';
  const GRID_W = 13;
  const GRID_H = 13;

  const TILE = {
    WALL: 0,
    FLOOR: 1,
    CRACKED: 2,
    SECRET_FLOOR: 3,
    STAIRS: 4
  };

  const HERO_CLASSES = {
    warrior: {
      id: 'warrior',
      name: '烈焰战士',
      icon: '🛡️',
      color: '#ef4444',
      maxHp: 150,
      atk: 20,
      def: 8,
      speed: 4.1,
      range: 1.9,
      attackCd: 0.72,
      skillName: '旋风护盾斩',
      skillDesc: '对周围敌人造成 2.2 倍范围伤害并获得 35 点护盾',
      skillCd: 6.5
    },
    mage: {
      id: 'mage',
      name: '星辰法师',
      icon: '🔮',
      color: '#7c3aed',
      maxHp: 112,
      atk: 26,
      def: 4,
      speed: 3.9,
      range: 4.6,
      attackCd: 0.85,
      skillName: '霜星新星',
      skillDesc: '释放冰霜星环，对大范围敌人造成 2.4 倍伤害并减速',
      skillCd: 7.0
    },
    archer: {
      id: 'archer',
      name: '疾风弓箭手',
      icon: '🏹',
      color: '#10b981',
      maxHp: 122,
      atk: 22,
      def: 5,
      speed: 4.7,
      range: 4.2,
      attackCd: 0.58,
      skillName: '穿云齐射',
      skillDesc: '射出三连穿透羽箭，暴击率翻倍并小幅后撤',
      skillCd: 5.5
    }
  };

  const RARITIES = [
    { id: 'common', label: '普通', color: '#64748b', mult: 1.0, weight: 52 },
    { id: 'rare', label: '精良', color: '#2563eb', mult: 1.45, weight: 30 },
    { id: 'epic', label: '史诗', color: '#7c3aed', mult: 2.0, weight: 14 },
    { id: 'legendary', label: '传说', color: '#d97706', mult: 2.75, weight: 4 }
  ];

  const GEAR_TEMPLATES = [
    { slot: 'weapon', names: ['橡木战刃', '星辉法杖', '风羽长弓', '秘银长剑', '炽阳权杖', '穿云猎弓'], baseAtk: 6, baseDef: 0, baseHp: 0 },
    { slot: 'armor', names: ['铁鳞护甲', '星纹法袍', '游侠皮甲', '守护战铠', '月光斗篷'], baseAtk: 0, baseDef: 4, baseHp: 18 },
    { slot: 'trinket', names: ['萤火护符', '智慧徽章', '疾风指环', '勇者吊坠', '星辰罗盘'], baseAtk: 3, baseDef: 2, baseHp: 12 }
  ];

  const BOSS_ROSTER = [
    { name: '熔岩巨像王', icon: '🗿', color: '#ea580c', hpMult: 5.2, atkMult: 1.65 },
    { name: '晶鳞冰霜龙', icon: '🐉', color: '#0284c7', hpMult: 6.2, atkMult: 1.85 },
    { name: '星蚀暗影领主', icon: '👑', color: '#6d28d9', hpMult: 7.4, atkMult: 2.0 }
  ];

  const MONSTER_ROSTER = [
    { name: '地牢史莱姆', icon: '🟢', color: '#22c55e', hp: 42, atk: 9, speed: 1.5 },
    { name: '晶石甲虫', icon: '🪲', color: '#3b82f6', hp: 56, atk: 12, speed: 1.75 },
    { name: '幽影小蝙蝠', icon: '🦇', color: '#8b5cf6', hp: 38, atk: 11, speed: 2.2 },
    { name: '发条石像兵', icon: '🤖', color: '#f59e0b', hp: 74, atk: 15, speed: 1.35 }
  ];

  function createRng(seed) {
    let s = (Number(seed) || Date.now()) >>> 0;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function isWalkable(grid, x, y, allowSecret = false) {
    if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return false;
    const t = grid[y][x];
    return t === TILE.FLOOR || t === TILE.STAIRS || (allowSecret && t === TILE.SECRET_FLOOR);
  }

  function verifyConnectivity(grid, start, targets) {
    const visited = new Set();
    const q = [[start.x, start.y]];
    visited.add(`${start.x},${start.y}`);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length > 0) {
      const [cx, cy] = q.shift();
      for (const [dx, dy] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        const key = `${nx},${ny}`;
        if (!visited.has(key) && isWalkable(grid, nx, ny, false)) {
          visited.add(key);
          q.push([nx, ny]);
        }
      }
    }
    return targets.every(t => visited.has(`${t.x},${t.y}`));
  }

  function generateFloor(floor, rng) {
    const rand = rng || Math.random;
    const isBossFloor = floor % 5 === 0;
    const grid = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(TILE.WALL));

    const carveRect = (x0, y0, w, h, tile = TILE.FLOOR) => {
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          if (x > 0 && y > 0 && x < GRID_W - 1 && y < GRID_H - 1) grid[y][x] = tile;
        }
      }
    };

    const carveCorridor = (x1, y1, x2, y2) => {
      let cx = x1, cy = y1;
      while (cx !== x2) {
        grid[cy][cx] = TILE.FLOOR;
        cx += cx < x2 ? 1 : -1;
      }
      while (cy !== y2) {
        grid[cy][cx] = TILE.FLOOR;
        cy += cy < y2 ? 1 : -1;
      }
      grid[cy][cx] = TILE.FLOOR;
    };

    let spawn = { x: 2, y: 2 };
    let stairs = { x: 10, y: 10 };
    const roomCenters = [];

    if (isBossFloor) {
      // 宽敞的 Boss 大殿
      carveRect(2, 2, 9, 9, TILE.FLOOR);
      spawn = { x: 3, y: 6 };
      stairs = { x: 9, y: 6 };
      roomCenters.push({ x: 6, y: 6 });
    } else {
      const rooms = [
        { x: 1, y: 1, w: 3, h: 3 },
        { x: 5 + Math.floor(rand() * 2), y: 1, w: 3, h: 3 },
        { x: 1, y: 5 + Math.floor(rand() * 2), w: 3, h: 3 },
        { x: 5, y: 5, w: 3, h: 3 },
        { x: 9, y: 8 + Math.floor(rand() * 2), w: 3, h: 3 }
      ];
      for (const r of rooms) {
        carveRect(r.x, r.y, r.w, r.h, TILE.FLOOR);
        roomCenters.push({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) });
      }
      for (let i = 0; i < roomCenters.length - 1; i++) {
        carveCorridor(roomCenters[i].x, roomCenters[i].y, roomCenters[i + 1].x, roomCenters[i + 1].y);
      }
      // 额外环路走廊增加探索感
      carveCorridor(roomCenters[1].x, roomCenters[1].y, roomCenters[4].x, roomCenters[4].y);
      spawn = roomCenters[0];
      stairs = roomCenters[roomCenters.length - 1];
    }

    // 在地图右上角开辟一间裂缝隐藏房间
    const secretRoom = { x: 10, y: 2 };
    const crackedWall = { x: 9, y: 2 };
    grid[secretRoom.y][secretRoom.x] = TILE.SECRET_FLOOR;
    grid[secretRoom.y][secretRoom.x + 1] = TILE.SECRET_FLOOR;
    grid[crackedWall.y][crackedWall.x] = TILE.CRACKED;
    carveCorridor(roomCenters[1] ? roomCenters[1].x : 6, roomCenters[1] ? roomCenters[1].y : 3, 8, 2);
    grid[2][8] = TILE.FLOOR;

    grid[stairs.y][stairs.x] = TILE.STAIRS;

    // 放置 2 个普通宝箱 + 1 个隐藏房秘宝
    const chests = [
      { id: `chest-${floor}-1`, x: (roomCenters[1] || { x: 6, y: 3 }).x, y: (roomCenters[1] || { x: 6, y: 3 }).y, opened: false, isSecret: false },
      { id: `chest-${floor}-2`, x: (roomCenters[2] || { x: 3, y: 9 }).x, y: (roomCenters[2] || { x: 3, y: 9 }).y, opened: false, isSecret: false },
      { id: `chest-${floor}-secret`, x: secretRoom.x + 1, y: secretRoom.y, opened: false, isSecret: true }
    ];

    // 放置怪物或每 5 层 Boss
    const monsters = [];
    const scale = 1 + (floor - 1) * 0.22;
    if (isBossFloor) {
      const bDef = BOSS_ROSTER[Math.floor((floor / 5 - 1)) % BOSS_ROSTER.length];
      monsters.push({
        id: `boss-${floor}`,
        name: `${bDef.name} (第${floor}层Boss)`,
        icon: bDef.icon,
        color: bDef.color,
        isBoss: true,
        x: 6.5,
        y: 6.5,
        hp: Math.round(52 * scale * bDef.hpMult),
        maxHp: Math.round(52 * scale * bDef.hpMult),
        atk: Math.round(11 * scale * bDef.atkMult),
        speed: 1.55,
        slowTimer: 0,
        atkCd: 1.1,
        aoeTimer: 4.5,
        alive: true
      });
    } else {
      const floorTiles = [];
      for (let y = 1; y < GRID_H - 1; y++) {
        for (let x = 1; x < GRID_W - 1; x++) {
          if (grid[y][x] === TILE.FLOOR && Math.hypot(x - spawn.x, y - spawn.y) >= 3) {
            floorTiles.push({ x, y });
          }
        }
      }
      const count = Math.min(6, 3 + Math.floor(floor * 0.6));
      for (let i = 0; i < count && floorTiles.length > 0; i++) {
        const pickIdx = Math.floor(rand() * floorTiles.length);
        const pos = floorTiles.splice(pickIdx, 1)[0];
        const mDef = MONSTER_ROSTER[(floor + i) % MONSTER_ROSTER.length];
        monsters.push({
          id: `mob-${floor}-${i}`,
          name: mDef.name,
          icon: mDef.icon,
          color: mDef.color,
          isBoss: false,
          x: pos.x + 0.5,
          y: pos.y + 0.5,
          hp: Math.round(mDef.hp * scale),
          maxHp: Math.round(mDef.hp * scale),
          atk: Math.round(mDef.atk * scale),
          speed: mDef.speed,
          slowTimer: 0,
          atkCd: 0.9,
          alive: true
        });
      }
    }

    const normalChests = chests.filter(c => !c.isSecret);
    const solvable = verifyConnectivity(grid, spawn, [stairs, ...normalChests, { x: 8, y: 2 }]);

    return {
      floor,
      isBossFloor,
      grid,
      spawn: { x: spawn.x + 0.5, y: spawn.y + 0.5 },
      stairs,
      crackedWall,
      secretUnlocked: false,
      chests,
      monsters,
      solvable
    };
  }

  function rollRarity(floor, minRarityIdx, rng) {
    const rand = rng || Math.random;
    const bonus = Math.min(18, floor * 1.4);
    const weights = [
      Math.max(15, RARITIES[0].weight - bonus),
      RARITIES[1].weight + bonus * 0.4,
      RARITIES[2].weight + bonus * 0.4,
      RARITIES[3].weight + bonus * 0.2
    ];
    const startIdx = Math.max(0, Math.min(3, Number(minRarityIdx) || 0));
    let total = 0;
    for (let i = startIdx; i < weights.length; i++) total += weights[i];
    let r = rand() * total;
    for (let i = startIdx; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return RARITIES[i];
    }
    return RARITIES[startIdx];
  }

  function generateGearItem(floor, minRarityIdx, rng) {
    const rand = rng || Math.random;
    const rarity = rollRarity(floor, minRarityIdx, rand);
    const tpl = GEAR_TEMPLATES[Math.floor(rand() * GEAR_TEMPLATES.length)];
    const name = tpl.names[Math.floor(rand() * tpl.names.length)];
    const scale = (1 + (floor - 1) * 0.16) * rarity.mult;
    return {
      id: `gear-${Date.now()}-${Math.floor(rand() * 100000)}`,
      slot: tpl.slot,
      rarity: rarity.id,
      rarityLabel: rarity.label,
      rarityColor: rarity.color,
      name: `${rarity.label}·${name}`,
      atk: Math.round(tpl.baseAtk * scale),
      def: Math.round(tpl.baseDef * scale),
      hp: Math.round(tpl.baseHp * scale),
      floor
    };
  }

  class Dungeon3DEngine {
    constructor(storage, opts) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (opts && opts.rng) || Math.random;
      this.saveData = this.loadSave();
      this.floorState = null;
      this.hero = null;
      this.projectiles = [];
      this.spriteAssistCd = 2.6;
      this.lastEvent = '欢迎踏入 3D 地牢大冒险！';
      this.activeQuiz = null;
      this.startNewRun(this.saveData.heroClass || 'warrior', 1);
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = {
        heroClass: 'warrior',
        bestFloor: 1,
        bossesDefeated: 0,
        monstersDefeated: 0,
        chestsOpened: 0,
        secretRoomsFound: 0,
        equipped: { weapon: null, armor: null, trinket: null },
        inventory: []
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const parsed = JSON.parse(this.storage.getItem(this.getSaveKey()));
        if (!parsed || typeof parsed !== 'object') return fallback;
        return Object.assign(fallback, parsed, {
          equipped: Object.assign({ weapon: null, armor: null, trinket: null }, parsed.equipped || {}),
          inventory: Array.isArray(parsed.inventory) ? parsed.inventory.slice(-24) : []
        });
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

    getActiveSpriteCompanion() {
      if (!Profile || !Sprites || !this.storage) return null;
      const profile = Profile.loadProfile(this.storage);
      const codex = profile.spriteCodex;
      if (!codex || !codex.activePartnerId || !codex.owned || !codex.owned[codex.activePartnerId]) {
        return null;
      }
      const owned = codex.owned[codex.activePartnerId];
      const def = Sprites.getSpriteById(owned.id);
      if (!def) return null;
      const stageInfo = Sprites.getStageDisplay(def, owned.stage);
      return {
        id: def.id,
        name: stageInfo.name,
        emoji: stageInfo.emoji,
        level: owned.level,
        skillLevel: owned.skillLevel,
        skillName: def.skillName,
        assistDamage: 10 + owned.level * 3 + owned.skillLevel * 4
      };
    }

    computeHeroStats(classId) {
      const base = HERO_CLASSES[classId] || HERO_CLASSES.warrior;
      const eq = this.saveData.equipped || {};
      let bonusAtk = 0, bonusDef = 0, bonusHp = 0;
      for (const slot of ['weapon', 'armor', 'trinket']) {
        if (eq[slot]) {
          bonusAtk += Number(eq[slot].atk) || 0;
          bonusDef += Number(eq[slot].def) || 0;
          bonusHp += Number(eq[slot].hp) || 0;
        }
      }
      return {
        ...base,
        maxHp: base.maxHp + bonusHp,
        atk: base.atk + bonusAtk,
        def: base.def + bonusDef
      };
    }

    selectClass(classId) {
      if (!HERO_CLASSES[classId]) return { ok: false, error: '未知职业' };
      this.saveData.heroClass = classId;
      this.persist();
      this.startNewRun(classId, 1);
      return { ok: true, heroClass: classId };
    }

    startNewRun(classId, startFloor = 1) {
      const cls = HERO_CLASSES[classId] ? classId : (this.saveData.heroClass || 'warrior');
      this.saveData.heroClass = cls;
      const stats = this.computeHeroStats(cls);
      this.floorState = generateFloor(startFloor, this.rng);
      this.hero = {
        classId: cls,
        x: this.floorState.spawn.x,
        y: this.floorState.spawn.y,
        facing: 0,
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        shield: 0,
        atk: stats.atk,
        def: stats.def,
        speed: stats.speed,
        range: stats.range,
        attackCd: 0,
        skillCd: 0,
        alive: true
      };
      this.projectiles = [];
      this.lastEvent = `进入第 ${startFloor} 层地牢${this.floorState.isBossFloor ? ' · ⚠️ Boss 大殿！' : ''}`;
      this.persist();
      return this.getState();
    }

    equipItem(itemId) {
      const idx = this.saveData.inventory.findIndex(i => i.id === itemId);
      if (idx < 0) return { ok: false, error: '背包中未找到该装备' };
      const item = this.saveData.inventory.splice(idx, 1)[0];
      const prev = this.saveData.equipped[item.slot];
      if (prev) this.saveData.inventory.push(prev);
      this.saveData.equipped[item.slot] = item;
      const stats = this.computeHeroStats(this.hero.classId);
      const hpRatio = this.hero.maxHp > 0 ? this.hero.hp / this.hero.maxHp : 1;
      this.hero.maxHp = stats.maxHp;
      this.hero.hp = Math.min(stats.maxHp, Math.max(1, Math.round(stats.maxHp * hpRatio)));
      this.hero.atk = stats.atk;
      this.hero.def = stats.def;
      this.lastEvent = `已装备【${item.name}】！攻击 ${this.hero.atk} · 防御 ${this.hero.def}`;
      this.persist();
      return { ok: true, equipped: item };
    }

    canMoveTo(nx, ny) {
      const r = 0.28;
      const pts = [[nx - r, ny - r], [nx + r, ny - r], [nx - r, ny + r], [nx + r, ny + r]];
      for (const [px, py] of pts) {
        const gx = Math.floor(px), gy = Math.floor(py);
        if (!isWalkable(this.floorState.grid, gx, gy, this.floorState.secretUnlocked)) return false;
      }
      return true;
    }

    moveHero(dx, dy, dt) {
      if (!this.hero || !this.hero.alive) return;
      const mag = Math.hypot(dx, dy);
      if (mag < 0.05) return;
      const ndx = dx / Math.max(1, mag);
      const ndy = dy / Math.max(1, mag);
      this.hero.facing = Math.atan2(ndy, ndx);
      const step = this.hero.speed * dt;
      const nx = this.hero.x + ndx * step;
      const ny = this.hero.y + ndy * step;
      if (this.canMoveTo(nx, this.hero.y)) this.hero.x = nx;
      if (this.canMoveTo(this.hero.x, ny)) this.hero.y = ny;
    }

    findNearestMonster(maxRange) {
      let best = null;
      let bestDist = maxRange || Infinity;
      for (const m of this.floorState.monsters) {
        if (!m.alive) continue;
        const d = Math.hypot(m.x - this.hero.x, m.y - this.hero.y);
        if (d < bestDist) {
          bestDist = d;
          best = m;
        }
      }
      return best ? { monster: best, dist: bestDist } : null;
    }

    damageMonster(m, rawDamage, sourceLabel) {
      if (!m || !m.alive) return { killed: false, damage: 0 };
      const dmg = Math.max(1, Math.round(rawDamage));
      m.hp = Math.max(0, m.hp - dmg);
      if (m.hp <= 0) {
        m.alive = false;
        this.saveData.monstersDefeated += 1;
        let dropped = null;
        if (m.isBoss) {
          this.saveData.bossesDefeated += 1;
          dropped = generateGearItem(this.floorState.floor, 2, this.rng);
          if (Profile && this.storage) {
            Profile.grantIslandCoins(this.storage, 45, `dungeon3d:boss:${this.floorState.floor}`);
          }
          this.lastEvent = `🏆 击败 ${m.name}！掉落【${dropped.name}】并奖励金币！`;
        } else if (this.rng() < 0.45) {
          dropped = generateGearItem(this.floorState.floor, 0, this.rng);
          this.lastEvent = `⚔️ ${sourceLabel}击败 ${m.name}，掉落【${dropped.name}】！`;
        } else {
          this.lastEvent = `⚔️ ${sourceLabel}击败了 ${m.name}！`;
        }
        if (dropped) {
          this.saveData.inventory.push(dropped);
          if (this.saveData.inventory.length > 24) this.saveData.inventory.shift();
        }
        this.persist();
        return { killed: true, damage: dmg, dropped };
      }
      return { killed: false, damage: dmg };
    }

    useActiveSkill() {
      if (!this.hero.alive) return { ok: false, error: '英雄已倒下' };
      if (this.hero.skillCd > 0) return { ok: false, error: `技能冷却中 (${this.hero.skillCd.toFixed(1)}s)` };
      const cls = HERO_CLASSES[this.hero.classId];
      this.hero.skillCd = cls.skillCd;
      let hits = 0;
      const radius = this.hero.classId === 'warrior' ? 3.2 : 5.2;
      const mult = this.hero.classId === 'mage' ? 2.4 : (this.hero.classId === 'warrior' ? 2.2 : 2.0);
      if (this.hero.classId === 'warrior') {
        this.hero.shield = Math.min(80, this.hero.shield + 35);
      }
      for (const m of this.floorState.monsters) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - this.hero.x, m.y - this.hero.y) <= radius) {
          this.damageMonster(m, this.hero.atk * mult, cls.skillName);
          if (this.hero.classId === 'mage') m.slowTimer = 3.0;
          hits += 1;
        }
      }
      this.lastEvent = `⚡ 释放【${cls.skillName}】！命中 ${hits} 个敌人！`;
      return { ok: true, skillName: cls.skillName, hits };
    }

    interactNearby() {
      // 1. 检查裂缝隐藏墙
      const cw = this.floorState.crackedWall;
      if (!this.floorState.secretUnlocked && Math.hypot(this.hero.x - (cw.x + 0.5), this.hero.y - (cw.y + 0.5)) <= 1.8) {
        this.floorState.secretUnlocked = true;
        this.floorState.grid[cw.y][cw.x] = TILE.FLOOR;
        this.saveData.secretRoomsFound += 1;
        this.persist();
        this.lastEvent = '🟣 击碎裂缝石壁！发现了隐藏秘宝房间！';
        return { ok: true, type: 'secret-room' };
      }

      // 2. 检查附近未开启宝箱
      for (const c of this.floorState.chests) {
        if (c.opened) continue;
        if (c.isSecret && !this.floorState.secretUnlocked) continue;
        if (Math.hypot(this.hero.x - (c.x + 0.5), this.hero.y - (c.y + 0.5)) <= 1.7) {
          c.opened = true;
          this.saveData.chestsOpened += 1;
          const loot = generateGearItem(this.floorState.floor, c.isSecret ? 2 : 1, this.rng);
          this.saveData.inventory.push(loot);
          if (this.saveData.inventory.length > 24) this.saveData.inventory.shift();
          if (Profile && this.storage) {
            Profile.grantIslandCoins(this.storage, c.isSecret ? 20 : 10, `dungeon3d:chest:${c.id}`);
          }
          this.persist();
          this.lastEvent = `🧰 开启${c.isSecret ? '秘宝' : ''}宝箱，获得【${loot.name}】！`;
          return { ok: true, type: 'chest', loot };
        }
      }

      // 3. 检查下楼传送门（Boss 层需先击败 Boss）
      const st = this.floorState.stairs;
      if (Math.hypot(this.hero.x - (st.x + 0.5), this.hero.y - (st.y + 0.5)) <= 1.6) {
        return this.descendNextFloor();
      }

      return { ok: false, error: '附近没有可探索的裂缝、宝箱或传送阶梯' };
    }

    canDescend() {
      if (this.floorState.isBossFloor) {
        return this.floorState.monsters.every(m => !m.alive);
      }
      return true;
    }

    descendNextFloor() {
      if (!this.canDescend()) {
        return { ok: false, error: '请先击败本层守关 Boss 再前往下一层！' };
      }
      const nextFloor = this.floorState.floor + 1;
      if (nextFloor > this.saveData.bestFloor) {
        this.saveData.bestFloor = nextFloor;
      }
      if (Profile && this.storage) {
        Profile.grantIslandCoins(this.storage, 15, `dungeon3d:floor:${nextFloor}`);
      }
      this.floorState = generateFloor(nextFloor, this.rng);
      this.hero.x = this.floorState.spawn.x;
      this.hero.y = this.floorState.spawn.y;
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + Math.round(this.hero.maxHp * 0.25));
      this.projectiles = [];
      this.lastEvent = `🚪 进入第 ${nextFloor} 层！${this.floorState.isBossFloor ? '⚠️ 前方检测到强大 Boss！' : '恢复 25% 生命值。'}`;
      this.persist();
      return { ok: true, type: 'stairs', floor: nextFloor };
    }

    drawQuiz(kind) {
      const isMath = kind === 'math';
      const subject = isMath ? 'math' : 'english';
      let question = null;
      if (Questions && typeof Questions.pickQuestion === 'function') {
        const packs = Profile && this.storage ? Profile.getEnabledPacks(this.storage) : ['grade3-core'];
        const custom = Profile && this.storage ? Profile.getCustomQuestions(this.storage) : [];
        question = Questions.pickQuestion(subject, { enabledPacks: packs, customQuestions: custom, storage: this.storage, rng: this.rng });
      }
      if (!question && !isMath && Words && Array.isArray(Words.WORDS) && Words.WORDS.length >= 4) {
        const target = Words.WORDS[Math.floor(this.rng() * Words.WORDS.length)];
        const opts = [target.zh];
        while (opts.length < 4) {
          const cand = Words.WORDS[Math.floor(this.rng() * Words.WORDS.length)].zh;
          if (!opts.includes(cand)) opts.push(cand);
        }
        opts.sort(() => this.rng() - 0.5);
        question = {
          id: `d3d-en-${target.en}`,
          subject: 'english',
          tag: '词汇治愈',
          prompt: `英文单词 "${target.en}" 的中文意思是？`,
          options: opts,
          answer: opts.indexOf(target.zh),
          explain: `${target.en} = ${target.zh}`
        };
      }
      if (!question) {
        const a = 6 + Math.floor(this.rng() * 14);
        const b = 3 + Math.floor(this.rng() * 9);
        const ans = a * b;
        question = isMath
          ? { id: `d3d-m-${a}-${b}`, subject: 'math', tag: '地牢速算', prompt: `${a} × ${b} = ?`, options: [String(ans), String(ans + 4), String(ans - 3), String(ans + 8)], answer: 0, explain: `${a} × ${b} = ${ans}` }
          : { id: 'd3d-e-fallback', subject: 'english', tag: '基础词汇', prompt: '"shield" 的中文意思是？', options: ['盾牌', '火焰', '钥匙', '药水'], answer: 0, explain: 'shield 表示盾牌' };
      }
      this.activeQuiz = { kind, question, startedAt: Date.now() };
      return this.activeQuiz;
    }

    answerQuiz(optionIndex) {
      if (!this.activeQuiz) return { ok: false, error: '当前没有进行中的答题' };
      const { kind, question, startedAt } = this.activeQuiz;
      const isCorrect = Number(optionIndex) === Number(question.answer);
      const responseMs = Math.max(400, Date.now() - startedAt);
      this.activeQuiz = null;

      if (Profile && this.storage) {
        Profile.recordAnswer(this.storage, {
          question,
          isCorrect,
          game: 'dungeon-3d',
          responseMs
        });
      }

      if (kind === 'math') {
        if (isCorrect) {
          const target = this.findNearestMonster(99);
          let hitDmg = Math.round(this.hero.atk * 3.2);
          if (target) {
            this.damageMonster(target.monster, hitDmg, '🧮数学奥术强攻');
          }
          this.lastEvent = `🧮 数学答题命中！释放 3.2 倍暴击重击（${hitDmg} 伤害）！`;
          return { ok: true, kind, isCorrect: true, damage: hitDmg, explain: question.explain || '' };
        }
        this.lastEvent = `🧮 数学施法偏离，正确答案：${question.options[question.answer]}`;
        return { ok: true, kind, isCorrect: false, correctText: question.options[question.answer], explain: question.explain || '' };
      }

      // 英语答题回血
      if (isCorrect) {
        const healAmt = Math.round(this.hero.maxHp * 0.4);
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + healAmt);
        this.hero.shield = Math.min(80, this.hero.shield + 20);
        this.lastEvent = `💚 英语吟唱成功！恢复 ${healAmt} 生命并获得 20 护盾！`;
        return { ok: true, kind, isCorrect: true, heal: healAmt, explain: question.explain || '' };
      }
      this.lastEvent = `💚 英语吟唱中断，正确答案：${question.options[question.answer]}`;
      return { ok: true, kind, isCorrect: false, correctText: question.options[question.answer], explain: question.explain || '' };
    }

    tick(dt, moveVec) {
      if (!this.hero || !this.hero.alive) return { events: [] };
      const stepDt = Math.min(0.08, Math.max(0.001, Number(dt) || 0.016));
      const events = [];

      if (moveVec) this.moveHero(moveVec.dx || 0, moveVec.dy || 0, stepDt);
      this.hero.attackCd = Math.max(0, this.hero.attackCd - stepDt);
      this.hero.skillCd = Math.max(0, this.hero.skillCd - stepDt);

      // 自动攻击范围内最近怪物
      const cls = HERO_CLASSES[this.hero.classId];
      if (this.hero.attackCd <= 0) {
        const found = this.findNearestMonster(this.hero.range);
        if (found) {
          this.hero.attackCd = cls.attackCd;
          const crit = this.hero.classId === 'archer' && this.rng() < 0.25 ? 1.5 : 1;
          const res = this.damageMonster(found.monster, this.hero.atk * crit, cls.name);
          this.projectiles.push({
            x: this.hero.x, y: this.hero.y,
            tx: found.monster.x, ty: found.monster.y,
            color: cls.color, life: 0.2
          });
          events.push({ type: 'hero-attack', target: found.monster, damage: res.damage, killed: res.killed });
        }
      }

      // 已有精灵伙伴跟随助战
      const partner = this.getActiveSpriteCompanion();
      if (partner) {
        this.spriteAssistCd -= stepDt;
        if (this.spriteAssistCd <= 0) {
          const found = this.findNearestMonster(6.0);
          if (found) {
            this.spriteAssistCd = 2.6;
            const res = this.damageMonster(found.monster, partner.assistDamage, `伙伴${partner.name}`);
            this.projectiles.push({
              x: this.hero.x - 0.5, y: this.hero.y - 0.3,
              tx: found.monster.x, ty: found.monster.y,
              color: '#7fe4cd', life: 0.25
            });
            events.push({ type: 'sprite-assist', partner, damage: res.damage, killed: res.killed });
          }
        }
      }

      // 怪物追击与攻击
      for (const m of this.floorState.monsters) {
        if (!m.alive) continue;
        m.slowTimer = Math.max(0, m.slowTimer - stepDt);
        m.atkCd = Math.max(0, m.atkCd - stepDt);
        const dist = Math.hypot(this.hero.x - m.x, this.hero.y - m.y);
        if (dist < 6.5 && dist > 0.85) {
          const spd = m.speed * (m.slowTimer > 0 ? 0.45 : 1) * stepDt;
          const mx = m.x + ((this.hero.x - m.x) / dist) * spd;
          const my = m.y + ((this.hero.y - m.y) / dist) * spd;
          if (isWalkable(this.floorState.grid, Math.floor(mx), Math.floor(m.y), false)) m.x = mx;
          if (isWalkable(this.floorState.grid, Math.floor(m.x), Math.floor(my), false)) m.y = my;
        }
        if (dist <= 1.05 && m.atkCd <= 0) {
          m.atkCd = m.isBoss ? 1.25 : 1.15;
          let incoming = Math.max(2, m.atk - Math.floor(this.hero.def * 0.6));
          if (this.hero.shield > 0) {
            const absorbed = Math.min(this.hero.shield, incoming);
            this.hero.shield -= absorbed;
            incoming -= absorbed;
          }
          this.hero.hp = Math.max(0, this.hero.hp - incoming);
          events.push({ type: 'hero-hit', damage: incoming, from: m.name });
          if (this.hero.hp <= 0) {
            this.hero.alive = false;
            this.lastEvent = `💀 在第 ${this.floorState.floor} 层被 ${m.name} 击败，点击「重新开局」整装再战！`;
            events.push({ type: 'hero-defeated' });
            break;
          }
        }
      }

      // 更新弹道特效
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        this.projectiles[i].life -= stepDt;
        if (this.projectiles[i].life <= 0) this.projectiles.splice(i, 1);
      }

      return { events };
    }

    getState() {
      return {
        hero: this.hero,
        heroClassInfo: HERO_CLASSES[this.hero.classId],
        floorState: this.floorState,
        partner: this.getActiveSpriteCompanion(),
        saveData: this.saveData,
        projectiles: this.projectiles,
        canDescend: this.canDescend(),
        lastEvent: this.lastEvent
      };
    }
  }

  return {
    SAVE_KEY,
    GRID_W,
    GRID_H,
    TILE,
    HERO_CLASSES,
    RARITIES,
    generateFloor,
    verifyConnectivity,
    generateGearItem,
    Dungeon3DEngine
  };
});
