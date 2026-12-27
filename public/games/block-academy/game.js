/* 方块学园 · 2.5D 三年级亲子守城版 — 核心引擎 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Questions = require('../../shared/questions.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Questions, require('./adventure.js'), require('./village.js'), Profile);
  } else {
    root.BlockAcademyGame = factory(root.PlayLearnQuestions, root.BlockExpedition, root.BlockVillage, root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Questions, { Expedition }, Home, Profile) {
  const SAVE_KEY = 'playlearn-block-save-v1';
  const GRID_W = 15;
  const GRID_H = 11;
  const CORE_X = 7;
  const CORE_Y = 5;

  const SUBJECT_INFO = {
    chinese: {
      id: 'chinese',
      name: '语文',
      zone: '诗词森林',
      icon: '🌲',
      color: '#2e8b57',
      dropLabel: '🪵原木 ×3'
    },
    math: {
      id: 'math',
      name: '数学',
      zone: '算术矿洞',
      icon: '💎',
      color: '#2b95d6',
      dropLabel: '🪨石头 ×2 + 💎钻石 ×1'
    },
    english: {
      id: 'english',
      name: '英语',
      zone: '单词海湾',
      icon: '📘',
      color: '#1e78c8',
      dropLabel: '📘附魔书 ×1 + 🪵原木 ×2'
    },
    science: {
      id: 'science',
      name: '科学',
      zone: '红石遗迹',
      icon: '⚡',
      color: '#d63e3e',
      dropLabel: '🔴红石 ×2 + 🪨石头 ×2'
    }
  };

  const BUILD_ITEMS = {
    wood_wall: {
      id: 'wood_wall',
      name: '木栅墙',
      icon: '🪵',
      hp: 3,
      cost: { wood: 2 },
      desc: '挡住夜晚怪物，消耗 2 原木'
    },
    stone_wall: {
      id: 'stone_wall',
      name: '石砖墙',
      icon: '🪨',
      hp: 6,
      cost: { stone: 2 },
      desc: '坚固城墙，消耗 2 石头'
    },
    diamond_wall: {
      id: 'diamond_wall',
      name: '钻石壁垒',
      icon: '💎',
      hp: 10,
      cost: { diamond: 1, stone: 2 },
      desc: '超硬堡垒，消耗 1 钻石 + 2 石头'
    },
    turret: {
      id: 'turret',
      tower: true,
      name: '红石箭塔',
      icon: '🏹',
      hp: 4,
      cost: { redstone: 2, wood: 2 },
      desc: '夜晚自动射箭击退附近怪物'
    }
  };

  const chapters = [
    ['青草平原', '巨型石怪', '🗿', '#5ca953', '#539e4b'],
    ['幽暗森林', '蛛网女王', '🕷️', '#317568', '#29695f'],
    ['冰雪山谷', '寒冰巨兽', '🦣', '#98c9dc', '#86b9d4'],
    ['熔岩地心', '熔岩领主', '🌋', '#a65842', '#954734'],
    ['天空浮岛', '风暴巨龙', '🐉', '#9087cb', '#827ac2']
  ];
  const traits = ['粉碎城墙', '翻越障碍', '隔拍冻结最近的塔', '灼烧周围建筑', '远距吐息'];
  const jobs = {
    warrior: ['战士 · 近战重击', 2, 3],
    ranger: ['游侠 · 远射对空', 6, 0],
    builder: ['建筑师 · 修复近邻', 3, 0],
    mage: ['法师 · 范围攻击', 4, 0]
  };
  const drops = {
    chinese: { wood: 3 },
    math: { stone: 2, diamond: 1 },
    english: { book: 1, wood: 2 },
    science: { redstone: 2, stone: 2 }
  };
  const powers = {
    double: '上次采矿翻倍',
    discount: '下次建造减半',
    chest: '宝箱 +2钻 +2红石 +1书',
    burst: '全屏冲击 −5',
    boost: '全塔增伤 +2 本夜',
    heal: '核心回血 +5',
    breakShield: '破盾并重击 −10'
  };
  const events = {
    calm: '晴空 · 视野正常',
    fog: '浓雾 · 全塔射程 −1',
    supply: '补给日 · 额外采矿 2 次',
    rush: '兽潮 · 增援两名敌人（上限 10）',
    breeze: '顺风 · 全塔射程 +1'
  };
  const perks = {
    harvest: ['丰收', '每天额外采矿 2 次'],
    salvage: ['拆迁队', '拆除返还一半基础材料（向下取整）'],
    workshop: ['工匠', '新建筑耐久 +4'],
    scout: ['瞭望台', '所有塔射程 +1'],
    medics: ['医疗队', '黎明核心恢复 1'],
    hunt: ['猎空', '所有塔主攻可对空'],
    sharp: ['磨刀石', '两人普攻伤害 +1'],
    spark: ['电弧', '雷电塔额外弹射两名敌人'],
    siege: ['攻坚', '对有盾目标每击 +2'],
    flame: ['爆燃', '火焰塔溅射范围 +1'],
    guard: ['守护', '每夜抵消首次核心受伤'],
    mining: ['寻宝', '每天首次采矿多得 1 钻']
  };
  const skills = {
    warrior: ['旋风斩', '周围 3 格穿甲伤害 9'],
    ranger: ['箭雨', '全场穿甲伤害 3'],
    mage: ['暴风雪', '全场冻结一拍并造成 1 点伤害'],
    builder: ['抢修', '全建筑恢复 4，核心恢复 3']
  };
  const upgrades = {
    level: ['加固升至 II', '耐久 +4，塔伤害 +1', { wood: 5, stone: 8 }],
    sniper: ['重弩 III', '射程 +2，主攻穿甲且伤害 +2', { diamond: 3, stone: 14, book: 1 }],
    volley: ['连射 III', '额外攻击另一目标，造成同等基础伤害', { redstone: 8, wood: 12, stone: 8 }],
    fort: ['堡垒 III', '耐久 +15', { stone: 12, wood: 6 }],
    spikes: ['荆棘 III', '耐久 +5，反击近战敌人 4 点', { redstone: 4, stone: 8 }]
  };
  const newReport = (day) => ({ day, damage: {}, loss: {}, kills: 0, repairs: 0 });
  const enemies = {
    zombie: ['尸群', '🧟', 4],
    skeleton: ['远射骷髅', '💀', 5],
    bomb: ['爆破怪', '💣', 6],
    spider: ['翻墙蛛', '🕷️', 6],
    armor: ['重甲兵', '🛡️', 9],
    air: ['飞翼兽', '🦇', 7]
  };
  const gates = [
    [7, 0],
    [0, 5],
    [14, 5],
    [7, 10],
    [0, 3],
    [14, 7],
    [5, 0],
    [9, 10],
    [0, 7],
    [14, 3]
  ];
  const core = { x: CORE_X, y: CORE_Y };
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  function building(id, name, icon, chapter, cost, desc, tower = false) {
    BUILD_ITEMS[id] = { id, name, icon, chapter, cost, desc, tower, hp: 6 };
  }
  building(
    'farm',
    '农场',
    '🌾',
    1,
    { wood: 4, stone: 2 },
    '黎明核心恢复 2，开放第 2 块田，升至 II 开第 3 块'
  );
  building('fire', '火焰塔', '🔥', 2, { stone: 3, redstone: 3 }, '轰炸相邻地面目标', true);
  building('factory', '工厂', '⚙️', 2, { stone: 4, book: 1 }, '黎明产出 2 木、2 石和 2 红石，矿工额外 +1');
  building('ice', '冰霜塔', '❄️', 3, { diamond: 2, redstone: 3 }, '冻结地面目标一拍，再行动一拍', true);
  building('repair', '维修站', '🔧', 3, { wood: 4, book: 2 }, '黎明全体建筑恢复 3');
  building('lab', '研究所', '🔬', 4, { diamond: 3, book: 3 }, '全塔射程 +1，解锁连锁雷塔');
  building('bolt', '雷电塔', '⚡', 4, { diamond: 3, redstone: 4 }, '需研究所，穿甲对空，连锁三敌', true);
  building('nest', '孵化屋', '🥚', 5, { diamond: 4, book: 3 }, '召唤幼龙，每拍自动穿甲对空');

  const RESOURCE_NODES = [
    // 左上 · 语文森林
    { x: 1, y: 1, subject: 'chinese', kind: 'tree' },
    { x: 2, y: 1, subject: 'chinese', kind: 'tree' },
    { x: 1, y: 2, subject: 'chinese', kind: 'tree' },
    { x: 3, y: 2, subject: 'chinese', kind: 'tree' },
    // 右上 · 数学矿洞
    { x: 13, y: 1, subject: 'math', kind: 'diamond_ore' },
    { x: 12, y: 1, subject: 'math', kind: 'diamond_ore' },
    { x: 13, y: 2, subject: 'math', kind: 'diamond_ore' },
    { x: 11, y: 2, subject: 'math', kind: 'diamond_ore' },
    // 左下 · 英语海湾
    { x: 1, y: 9, subject: 'english', kind: 'chest' },
    { x: 2, y: 9, subject: 'english', kind: 'chest' },
    { x: 1, y: 8, subject: 'english', kind: 'chest' },
    { x: 3, y: 8, subject: 'english', kind: 'chest' },
    // 右下 · 科学遗迹
    { x: 13, y: 9, subject: 'science', kind: 'redstone_ore' },
    { x: 12, y: 9, subject: 'science', kind: 'redstone_ore' },
    { x: 13, y: 8, subject: 'science', kind: 'redstone_ore' },
    { x: 11, y: 8, subject: 'science', kind: 'redstone_ore' }
  ];

  function createEmptyGrid() {
    const grid = [];
    for (let y = 0; y < GRID_H; y++) {
      const row = [];
      for (let x = 0; x < GRID_W; x++) {
        let biome = 'plains';
        if (x <= 4 && y <= 3) biome = 'forest';
        else if (x >= 10 && y <= 3) biome = 'mine';
        else if (x <= 4 && y >= 7) biome = 'bay';
        else if (x >= 10 && y >= 7) biome = 'ruins';
        row.push({ x, y, biome, block: null });
      }
      grid.push(row);
    }
    // 放置中央基地核心
    grid[CORE_Y][CORE_X].block = { type: 'core', hp: 10, maxHp: 10 };
    // 赠送初始 2 块新手木墙帮助理解建造
    grid[CORE_Y - 1][CORE_X].block = { type: 'wood_wall', hp: 3, maxHp: 3 };
    grid[CORE_Y + 1][CORE_X].block = { type: 'wood_wall', hp: 3, maxHp: 3 };
    return grid;
  }

  function populateResources(grid) {
    RESOURCE_NODES.forEach((n) => {
      const cell = grid[n.y][n.x];
      if (!cell.block) {
        cell.block = {
          type: 'resource',
          subject: n.subject,
          kind: n.kind,
          hp: 1
        };
      }
    });
  }

  function createInitialState(opts) {
    const options = opts || {};
    const grid = createEmptyGrid();
    populateResources(grid);

    return {
      version: 2,
      village: Home.create(),
      used: [],
      lastMine: null,
      day: 1,
      phase: 'day',
      dayActionsLeft: 6, // 白天可行动 6 次后自动提示入夜（也可随时手动入夜）
      coreHp: 10,
      maxCoreHp: 10,
      swordLevel: 1, // Lv.1 木剑 -> Lv.2 铁剑 -> Lv.3 附魔钻石剑
      selectedTool: 'pickaxe',
      activePointerPlayer: 0, // 触控/点击地图时由哪位玩家执行
      players: [
        {
          id: 0,
          name: options.childName || '小队长',
          job: 'warrior',
          role: 'child',
          x: CORE_X - 1,
          y: CORE_Y,
          color: '#3b82f6',
          shirt: '#38bdf8'
        },
        {
          id: 1,
          name: options.parentName || '家长',
          job: 'ranger',
          role: 'parent',
          x: CORE_X + 1,
          y: CORE_Y,
          color: '#16a34a',
          shirt: '#4ade80'
        }
      ],
      inventory: {
        wood: 4,
        stone: 2,
        diamond: 0,
        redstone: 2,
        book: 0
      },
      streak: 0,
      score: 0,
      defeatedMobs: 0,
      mobs: [],
      grid,
      quiz: null, // 当前正在进行的答题交互
      wrongPool: [],
      recentQuestionIds: [],
      stats: {
        chinese: { correct: 0, total: 0 },
        math: { correct: 0, total: 0 },
        english: { correct: 0, total: 0 },
        science: { correct: 0, total: 0 }
      },
      logs: ['欢迎来到方块学园！点击四角采矿，选箭塔再点空地。入夜前记得回防！']
    };
  }

  class BlockAcademyEngine {
    constructor(opts) {
      const options = opts || {};
      this.rng = options.rng || (() => Math.random());
      this.storage =
        options.storage !== undefined
          ? options.storage
          : typeof localStorage !== 'undefined'
            ? localStorage
            : null;
      this.state = createInitialState(options);
      this.expedition = new Expedition(this);
      this.village = new Home.Village(this);
      this.planDay();
      this.nextMobId = 1;
    }

    addLog(msg) {
      this.state.logs.unshift(msg);
      if (this.state.logs.length > 25) this.state.logs.length = 25;
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') {
        return { ok: false, error: '当前环境不支持本地存储' };
      }
      try {
        this.storage.setItem(this.getSaveKey(), JSON.stringify(this.state));
        this.lastSaveError = null;
        return { ok: true };
      } catch (err) {
        this.lastSaveError = `保存方块学园进度失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    loadSaved() {
      if (!this.storage) return false;
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.grid) || !Array.isArray(parsed.players)) return false;
        if (parsed.version === 1) {
          parsed.version = 2;
          parsed.day = Math.min(25, parsed.day);
          parsed.used = [];
          parsed.quiz = null;
          parsed.players.forEach((p, i) => {
            p.job = i ? 'ranger' : 'warrior';
            p.name = i ? '家长' : '小队长';
          });
          parsed.mobs.forEach((m) => Object.assign(m, { type: 'zombie', name: '尸群', emoji: '🧟' }));
        }
        parsed.village ??= Home.create();
        this.state = parsed;
        this.expedition.restoreCollection();
        if (!parsed.plan) {
          this.planDay(true);
          parsed.partialStats = true;
          if (parsed.phase === 'night') parsed.report = newReport(parsed.day);
        }
        this.nextMobId = parsed.mobs.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
        return true;
      } catch (_) {
        return false;
      }
    }

    restart(opts) {
      const options = opts || {};
      const keepWrong = options.keepWrong !== false;
      const collection = this.expedition.collection;
      const savedWrong = keepWrong && this.state ? this.state.wrongPool.slice() : [];
      this.state = createInitialState({
        childName: options.childName || (this.state.players[0] && this.state.players[0].name),
        parentName: options.parentName || (this.state.players[1] && this.state.players[1].name)
      });
      this.planDay();
      this.state.collection = collection;
      this.state.wrongPool = savedWrong;
      this.nextMobId = 1;
      this.save();
      return this.state;
    }

    selectTool(toolId) {
      this.state.selectedTool = toolId;
      this.save();
    }

    setActivePointerPlayer(idx) {
      if (idx === 0 || idx === 1) {
        this.state.activePointerPlayer = idx;
        this.save();
      }
    }

    inBounds(x, y) {
      return x >= 0 && x < GRID_W && y >= 0 && y < GRID_H;
    }

    canWalk(x, y) {
      if (!this.inBounds(x, y)) return false;
      const cell = this.state.grid[y][x];
      if (!cell.block) return true;
      // 玩家可以从自己盖的墙/基地旁边绕行，不可穿墙
      return false;
    }

    get chapter() {
      return Math.ceil(this.state.day / 5);
    }

    setJob(i, job) {
      if (this.state.phase !== 'day' || !jobs[job]) return;
      this.state.players[i].job = job;
      this.save();
    }

    movePlayer(i, dx, dy) {
      const p = this.state.players[i];
      return this.interactAt(p.x + dx, p.y + dy, i, true).ok;
    }

    interactAt(x, y, i = this.state.activePointerPlayer, walking = false) {
      const s = this.state,
        p = s.players[i];
      if (!this.inBounds(x, y) || s.quiz || !['day', 'night'].includes(s.phase)) return { ok: false };
      const cell = s.grid[y][x],
        b = cell.block;
      const mob = s.mobs.find((m) => m.x === x && m.y === y);
      if (mob) {
        p.focus = mob.id;
        this.movePlayerNear(p, x, y);
        this.addLog(p.name + ' 集火 ' + mob.name);
      } else if (s.phase === 'day' && b?.type === 'resource') {
        if (!s.dayActionsLeft) return { ok: false, reason: '今日矿镐已用完，还可以建造和移动' };
        if (!s.lastMine && s.perks.includes('mining')) this.gain({ diamond: 1 });
        s.lastMine = b.subject;
        this.gain(drops[b.subject]);
        s.dayActionsLeft--;
        cell.block = null;
        p.x = x;
        p.y = y;
        this.addLog(p.name + ' 采到 ' + SUBJECT_INFO[b.subject].dropLabel);
        this.save();
        return { ok: true, action: 'mine' };
      } else if (!walking && s.phase === 'day' && s.selectedTool === 'remove' && BUILD_ITEMS[b?.type]) {
        cell.block = null;
        if (s.perks.includes('salvage'))
          for (const [k, n] of Object.entries(BUILD_ITEMS[b.type].cost)) s.inventory[k] += Math.floor(n / 2);
        this.addLog('拆除' + BUILD_ITEMS[b.type].name);
      } else if (b) return { ok: false, reason: '请选择空地' };
      else if (!walking && s.phase === 'day' && BUILD_ITEMS[s.selectedTool]) {
        return this.placeBlock(x, y, s.selectedTool);
      } else {
        p.x = x;
        p.y = y;
      }
      this.save();
      return { ok: true };
    }

    gain(items) {
      for (const [key, n] of Object.entries(items)) this.state.inventory[key] += n;
    }

    movePlayerNear(p, tx, ty) {
      if (Math.abs(p.x - tx) + Math.abs(p.y - ty) === 1 && this.canWalk(p.x, p.y)) return;
      const dirs = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0]
      ];
      for (const [dx, dy] of dirs) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (this.canWalk(nx, ny)) {
          p.x = nx;
          p.y = ny;
          return;
        }
      }
    }

    hasCost(cost) {
      return Object.entries(cost).every(([k, v]) => (this.state.inventory[k] || 0) >= v);
    }

    spendCost(cost) {
      Object.entries(cost).forEach(([k, v]) => {
        this.state.inventory[k] = (this.state.inventory[k] || 0) - v;
      });
    }

    buildings() {
      return this.state.grid.flat().filter((c) => BUILD_ITEMS[c.block?.type]);
    }

    cost(item) {
      if (!this.state.discount) return item.cost;
      return Object.fromEntries(Object.entries(item.cost).map(([k, n]) => [k, Math.ceil(n / 2)]));
    }

    placeBlock(x, y, id) {
      const item = BUILD_ITEMS[id],
        s = this.state;
      if (!item || s.phase !== 'day' || !this.canWalk(x, y) || item.chapter > this.chapter)
        return { ok: false };
      if (RESOURCE_NODES.some((n) => n.x === x && n.y === y))
        return { ok: false, reason: '矿点明早再生，请换块空地' };
      if (s.players.some((p) => p.x === x && p.y === y)) return { ok: false, reason: '先让队友移开' };
      const buildings = this.buildings();
      if (id === 'bolt' && !buildings.some((c) => c.block.type === 'lab'))
        return { ok: false, reason: '先建研究所' };
      if (item.tower && buildings.filter((c) => BUILD_ITEMS[c.block.type].tower).length >= 2 + this.chapter)
        return { ok: false, reason: '塔位已满，可拆旧塔或挑战下一章' };
      if (!item.tower && !id.endsWith('_wall') && buildings.some((c) => c.block.type === id))
        return { ok: false, reason: '辅助建筑每种限一座' };
      const cost = this.cost(item);
      if (!this.hasCost(cost)) return { ok: false, reason: '材料不足，去四角采矿吧' };
      this.spendCost(cost);
      s.discount = false;
      const hp = item.hp + (s.perks.includes('workshop') ? 4 : 0);
      s.grid[y][x].block = { type: id, hp, maxHp: hp };
      this.addLog('建成 ' + item.name + ' · ' + item.desc);
      this.save();
      return { ok: true, action: 'build', buildId: id };
    }

    craftSwordUpgrade() {
      if (this.state.phase !== 'day') return { ok: false, reason: '白天才能合成' };
      if (this.state.swordLevel >= 3) {
        return { ok: false, reason: '已经是最高级的附魔钻石剑啦！' };
      }
      const cost = this.state.swordLevel === 1 ? { stone: 3, wood: 2 } : { diamond: 2, book: 1 };
      if (!this.hasCost(cost)) {
        return { ok: false, reason: '材料不足，继续挖矿收集吧！' };
      }
      this.spendCost(cost);
      this.state.swordLevel += 1;
      const swordName = this.state.swordLevel === 2 ? '锋利铁剑' : '附魔钻石剑';
      this.addLog(
        `⚒️ 工作台合成成功！全队装备升级为「${swordName}」（基础攻击力 ${this.state.swordLevel}）！`
      );
      this.save();
      return { ok: true, swordLevel: this.state.swordLevel };
    }

    drawQuestion(subject) {
      const customQuestions = Profile && this.storage ? Profile.getCustomQuestions(this.storage) : [];
      const sharedWrong = Profile && this.storage
        ? (Profile.getDueWrongPool ? Profile.getDueWrongPool(this.storage, subject) : Profile.getWrongPool(this.storage, subject))
        : [];
      const wrongQueue = this.state.wrongPool.slice();
      const seenWrong = new Set(wrongQueue.map((w) => w.id));
      for (const item of sharedWrong) {
        if (!seenWrong.has(item.id)) {
          seenWrong.add(item.id);
          wrongQueue.push(item);
        }
      }
      const enabledPacks = Profile && this.storage ? Profile.getEnabledPacks(this.storage) : undefined;
      const adaptiveLevel = Profile && this.storage && typeof Profile.getAdaptiveDifficulty === 'function'
        ? Profile.getAdaptiveDifficulty(this.storage, subject).level
        : undefined;
      const q = Questions.pickQuestion(subject, {
        rng: this.rng,
        storage: this.storage,
        enabledPacks,
        customQuestions,
        wrongQueue,
        level: adaptiveLevel,
        recentIds: this.state.recentQuestionIds
      });
      this.state.recentQuestionIds.push(q.id);
      if (this.state.recentQuestionIds.length > 40) this.state.recentQuestionIds.shift();
      return q;
    }

    availablePowers() {
      const s = this.state;
      if (s.used.length >= 2) return [];
      const list = [];
      if (s.phase === 'day') {
        if (s.lastMine) list.push('double');
        list.push('discount', 'chest');
      } else if (s.phase === 'night') {
        list.push('burst');
        if (this.buildings().some((c) => BUILD_ITEMS[c.block.type].tower)) list.push('boost');
        if (s.coreHp < s.maxCoreHp) list.push('heal');
        if (s.mobs.some((m) => m.shield)) list.push('breakShield');
      }
      return list.filter((k) => !s.used.includes(k));
    }

    startBonus(kind, subject) {
      const s = this.state;
      if (s.quiz || !this.availablePowers().includes(kind)) return;
      if (kind === 'double') subject = s.lastMine;
      if (!SUBJECT_INFO[subject]) return;
      s.quiz = { kind, subject, title: powers[kind], question: this.drawQuestion(subject) };
      this.save();
    }

    submitQuizAnswer(index, opts) {
      const s = this.state;
      if (!s.quiz) return null;
      const { kind, question: q } = s.quiz;
      s.quiz = null;
      s.used.push(kind);
      const correct = index === q.answer,
        stat = s.stats[q.subject];
      stat.total++;
      this.updateWrongPool(q, correct);
      if (Profile && this.storage) {
        const payload = { question: q, isCorrect: correct, game: 'block-academy' };
        if (opts && Number.isFinite(Number(opts.responseMs)) && Number(opts.responseMs) > 0) {
          payload.responseMs = Number(opts.responseMs);
        }
        Profile.recordAnswer(this.storage, payload);
      }
      if (correct) {
        stat.correct++;
        s.streak++;
        s.score += 30;
        switch (kind) {
          case 'double':
            this.gain(drops[s.lastMine]);
            break;
          case 'discount':
            s.discount = true;
            break;
          case 'chest':
            this.gain({ diamond: 2, redstone: 2, book: 1 });
            break;
          case 'heal':
            s.coreHp = Math.min(s.maxCoreHp, s.coreHp + 5);
            break;
          case 'boost':
            s.boost = true;
            break;
          case 'burst':
            s.mobs.forEach((m) => this.hit(m, 5, true));
            break;
          case 'breakShield': {
            const boss = s.mobs.find((m) => m.shield);
            this.hit(boss, boss.shield + 10, true, '知识加成', false);
            break;
          }
        }
      } else s.streak = 0;
      const msg = correct ? powers[kind] : '答案是 ' + q.options[q.answer];
      this.addLog(msg + (correct ? '' : ' · ' + q.explain));
      if (s.phase === 'night') this.settle();
      this.save();
      return { correct, msg, explain: q.explain };
    }

    cancelQuiz() {
      this.state.quiz = null;
      this.save();
    }

    updateWrongPool(q, isCorrect) {
      const idx = this.state.wrongPool.findIndex((w) => w.id === q.id);
      const nowMs = Date.now();
      const srsDays = (Profile && Array.isArray(Profile.SRS_INTERVAL_DAYS))
        ? Profile.SRS_INTERVAL_DAYS
        : [1, 3, 7, 14, 30];
      const dayMs = 24 * 60 * 60 * 1000;
      if (isCorrect) {
        if (idx >= 0) {
          const item = this.state.wrongPool[idx];
          if ((Number(item.nextReviewAt) || 0) <= nowMs) {
            const nextStage = Math.max(0, Number(item.reviewStage) || Number(item.rightStreak) || 0) + 1;
            item.reviewStage = nextStage;
            item.rightStreak = (item.rightStreak || 0) + 1;
            if (nextStage > srsDays.length) {
              this.state.wrongPool.splice(idx, 1);
            } else {
              item.nextReviewAt = nowMs + srsDays[nextStage - 1] * dayMs;
            }
          }
        }
      } else {
        if (idx >= 0) {
          const item = this.state.wrongPool[idx];
          const prevStage = Math.max(0, Number(item.reviewStage) || Number(item.rightStreak) || 0);
          item.wrongCount += 1;
          item.rightStreak = 0;
          item.reviewStage = Math.max(0, prevStage - 1);
          item.nextReviewAt = nowMs;
        } else {
          this.state.wrongPool.push({
            id: q.id,
            subject: q.subject,
            tag: q.tag,
            prompt: q.prompt,
            options: q.options.slice(),
            answer: q.answer,
            explain: q.explain,
            speakText: q.speakText,
            wrongCount: 1,
            rightStreak: 0,
            reviewStage: 0,
            nextReviewAt: nowMs
          });
        }
      }
    }

    planDay(legacy = false) {
      const s = this.state;
      s.totalDamage ??= {};
      s.totalLoss ??= {};
      s.perks ??= [];
      s.offers ??= [];
      const roll = (n) => Math.floor(this.rng() * n);
      const event = legacy || s.day === 1 ? 'calm' : Object.keys(events)[roll(5)];
      s.plan = { event, offset: legacy ? 0 : roll(gates.length), turn: legacy ? 0 : roll(3) };
      if (!legacy)
        s.dayActionsLeft = 6 + (event === 'supply' ? 2 : 0) + (s.perks.includes('harvest') ? 2 : 0);
      if (!legacy && s.day > 1 && (s.day - 1) % 3 === 0) {
        const pool = Object.keys(perks).filter((k) => !s.perks.includes(k));
        for (let i = 0; i < 3; i++) s.offers.push(pool.splice(roll(pool.length), 1)[0]);
      }
    }

    choosePerk(id) {
      const s = this.state;
      if (s.phase !== 'day' || !s.offers.includes(id) || s.quiz) return false;
      s.perks.push(id);
      s.offers = [];
      if (id === 'harvest') s.dayActionsLeft += 2;
      this.addLog('获得强化 · ' + perks[id][0]);
      this.save();
      return true;
    }

    upgradeOptions(block) {
      if (!BUILD_ITEMS[block?.type] || block.branch) return [];
      if (!block.level) return ['level'];
      return BUILD_ITEMS[block.type].tower ? ['sniper', 'volley'] : ['fort', 'spikes'];
    }

    upgrade(x, y, id) {
      const s = this.state,
        b = s.grid[y]?.[x]?.block;
      if (s.phase !== 'day' || s.quiz || !this.upgradeOptions(b).includes(id)) return false;
      const [name, , cost] = upgrades[id];
      if (!this.hasCost(cost)) return false;
      this.spendCost(cost);
      b.level = id === 'level' ? 2 : 3;
      if (b.level === 3) b.branch = id;
      b.maxHp += id === 'level' ? 4 : id === 'fort' ? 15 : id === 'spikes' ? 5 : 0;
      b.hp = b.maxHp;
      this.addLog(BUILD_ITEMS[b.type].name + ' · ' + name);
      this.save();
      return true;
    }

    range(block) {
      const s = this.state;
      return (
        4 +
        Number(this.buildings().some((c) => c.block.type === 'lab')) +
        Number(s.perks.includes('scout')) +
        (block.branch === 'sniper' ? 2 : 0) +
        (s.plan.event === 'fog' ? -1 : s.plan.event === 'breeze' ? 1 : 0)
      );
    }

    nextCell(m) {
      const dx = CORE_X - m.x,
        dy = CORE_Y - m.y;
      const horizontal =
        dx &&
        (!dy || this.state.plan.turn === 1 || (this.state.plan.turn === 0 && Math.abs(dx) > Math.abs(dy)));
      return { x: m.x + (horizontal ? Math.sign(dx) : 0), y: m.y + (horizontal ? 0 : Math.sign(dy)) };
    }

    wave() {
      const day = this.state.day,
        level = this.chapter;
      const roster = Object.keys(enemies).slice(0, Math.min(6, 1 + Math.floor(day / 2)));
      const count = Math.min(
        10,
        3 + level + Math.floor(day / 4) + (this.state.plan.event === 'rush' ? 2 : 0)
      );
      return gates.slice(0, count).map((_, i) => {
        const [x, y] = gates[(i + this.state.plan.offset) % gates.length];
        const boss = i === 0 && day % 5 === 0;
        const type = boss ? 'boss' : roster[(day + i) % roster.length];
        const [, title, icon] = chapters[level - 1];
        const [name, emoji, hp] = boss ? [title, icon, 20 + level * 12] : enemies[type];
        const maxHp = hp + level - 1 + Math.floor(day / 5);
        return { type, x, y, name, emoji, hp: maxHp, maxHp, shield: boss ? level * 4 : 0 };
      });
    }

    togglePause() {
      if (this.state.phase !== 'night') return;
      this.state.paused = !this.state.paused;
      this.save();
    }

    startNight() {
      const s = this.state;
      if (s.phase !== 'day' || s.quiz) return;
      if (s.offers.length || s.adventure?.open) return;
      const restore =
        this.expedition.equipped('mail') +
        3 * this.expedition.equipped('plate') +
        (this.expedition.companion('turtle') ? (this.expedition.evolved('turtle') ? 4 : 2) : 0);
      if (restore) s.coreHp = Math.min(s.maxCoreHp, s.coreHp + restore);
      s.report = newReport(s.day);
      s.cast = [];
      s.phase = 'night';
      s.paused = false;
      s.mobs = this.wave().map((m) => ({ ...m, id: this.nextMobId++ }));
      s.tick = 0;
      s.discount = false;
      this.addLog('夜幕降临 · 点怪物让当前队员靠近集火');
      this.save();
    }

    castSkill(i) {
      const s = this.state,
        p = s.players[i];
      if (!p || s.phase !== 'night' || s.quiz || s.paused || s.cast?.includes(i)) return false;
      const name = skills[p.job][0];
      const targets = s.mobs.filter((m) => p.job !== 'warrior' || dist(m, p) <= 3);
      if (!targets.length) return false;
      if (p.job === 'builder') {
        const before = s.coreHp;
        s.coreHp = Math.min(s.maxCoreHp, s.coreHp + 3);
        let restored = s.coreHp - before;
        for (const { block: b } of this.buildings()) {
          const repair = Math.min(4, b.maxHp - b.hp);
          restored += repair;
          b.hp += repair;
        }
        if (!restored) return false;
        s.report.repairs += restored;
      } else
        for (const m of targets) {
          if (p.job === 'mage') m.frozen = true;
          this.hit(m, p.job === 'warrior' ? 9 : p.job === 'ranger' ? 3 : 1, true, p.name + ' · ' + name);
        }
      (s.cast ??= []).push(i);
      this.addLog(p.name + ' 发动 ' + name);
      this.settle();
      this.save();
      return true;
    }

    hurtCore(m, n) {
      const s = this.state,
        r = s.report;
      if (s.perks.includes('guard') && !r.blocked) {
        r.blocked = true;
        return;
      }
      if (!s.coreHp) return;
      const actual = Math.min(n, s.coreHp);
      s.coreHp -= actual;
      r.loss[m.name] = (r.loss[m.name] || 0) + actual;
      s.totalLoss[m.name] = (s.totalLoss[m.name] || 0) + actual;
      if (!s.coreHp) r.fatal = m.name;
    }

    hit(m, n, pierce = false, source = '知识加成', siege = true) {
      if (m.hp <= 0) return;
      const before = m.hp + (m.shield || 0);
      if (siege && m.shield && this.state.perks.includes('siege')) n += 2;
      const absorbed = Math.min(m.shield || 0, n);
      m.shield = (m.shield || 0) - absorbed;
      if (n > absorbed) m.hp -= Math.max(1, n - absorbed - (m.type === 'armor' && !pierce ? 2 : 0));
      const dealt = before - Math.max(0, m.hp) - m.shield;
      for (const damage of [this.state.report.damage, this.state.totalDamage])
        damage[source] = (damage[source] || 0) + dealt;
    }

    stepMobs() {
      const s = this.state,
        turretShots = [];
      if (s.phase !== 'night' || s.quiz || s.paused) return { turretShots };
      s.tick = (s.tick || 0) + 1;
      const buildings = this.buildings();

      const targets = (source, range, air) =>
        s.mobs
          .filter((m) => m.hp > 0 && (air || m.type !== 'air') && dist(source, m) <= range)
          .sort(
            (a, b) =>
              Number(b.id === source.focus) - Number(a.id === source.focus) ||
              dist(a, core) - dist(b, core) ||
              a.hp - b.hp
          );
      const fire = (source, m, n, pierce) => {
        turretShots.push({ fromX: source.x, fromY: source.y, toX: m.x, toY: m.y });
        this.hit(m, n, pierce, source.name || BUILD_ITEMS[source.block.type].name);
      };
      for (const p of s.players) {
        const [, range, bonus] = jobs[p.job];
        if (p.job === 'builder') {
          const damaged = buildings.find((c) => dist(c, p) <= 2 && c.block.hp < c.block.maxHp);
          if (damaged) damaged.block.hp++;
        }
        const buddy = p.pet;
        const evolved = this.expedition.evolved(buddy);
        const dragon = buddy === 'dragon';
        let attack = 0;
        if (buddy === 'wolf') attack = evolved ? 2 : 1;
        if (buddy === 'fox' && s.tick % (evolved ? 2 : 3) === 0) attack = evolved ? 3 : 2;
        if (dragon && s.tick % 2 === 0) attack = evolved ? 5 : 3;
        if (attack) {
          const [target] = targets(p, dragon ? 6 : buddy === 'wolf' ? 2 : 4, dragon);
          if (target) {
            const group = buddy === 'fox' ? targets(target, 1, false) : [target];
            const source = { ...p, name: this.expedition.petInfo(buddy)[1] };
            for (const enemy of group) fire(source, enemy, attack, dragon || (buddy === 'wolf' && evolved));
          }
        }
        const weapon = p.gear?.['武器'];
        const reach = weapon === 'lance' ? 2 : Number(weapon === 'spear' || weapon === 'halberd');
        const power = weapon === 'saber' ? 2 : Number(weapon === 'blade' || weapon === 'halberd');
        const [m] = targets(p, range + reach, p.job === 'ranger' || weapon === 'lance');
        if (!m) continue;
        fire(
          p,
          m,
          s.swordLevel + bonus + power + Number(s.perks.includes('sharp')) + (m.type === 'air' ? 2 : 0),
          p.job === 'warrior' || weapon === 'halberd'
        );
        if (p.job === 'mage') {
          for (const other of targets(m, 1, false)) if (other !== m) fire(p, other, s.swordLevel);
        }
      }
      const frost = s.mobs.find((m) => m.type === 'boss' && m.hp > 0 && this.chapter === 3);
      const frozenTower =
        frost &&
        s.tick % 2 === 0 &&
        buildings
          .filter((c) => BUILD_ITEMS[c.block.type].tower)
          .sort((a, b) => dist(a, frost) - dist(b, frost))[0];
      for (const c of buildings) {
        if (c === frozenTower) continue;
        const id = c.block.type;
        if (id === 'nest') {
          const [m] = targets(c, 24, true);
          if (m) fire(c, m, 4, true);
        }
        if (!BUILD_ITEMS[id].tower) continue;
        const candidates = targets(
          c,
          this.range(c.block),
          id === 'turret' || id === 'bolt' || s.perks.includes('hunt')
        );
        const m = candidates[0];
        if (!m) continue;
        const damage = (id === 'turret' ? 2 : 3) + (s.boost ? 2 : 0) + Number(!!c.block.level);
        const sniper = c.block.branch === 'sniper';
        fire(c, m, damage + (sniper ? 2 : 0), sniper || id === 'bolt');
        if (c.block.branch === 'volley' && candidates[1]) fire(c, candidates[1], damage, id === 'bolt');
        if (id === 'ice' && !m.thawed) m.frozen = true;
        if (id === 'fire') {
          for (const other of targets(m, 2 + Number(s.perks.includes('flame')), false))
            if (other !== m) fire(c, other, damage);
        }
        if (id === 'bolt')
          for (const other of candidates
            .slice(1)
            .filter((m) => m.hp > 0)
            .slice(0, s.perks.includes('spark') ? 4 : 2))
            fire(c, other, 2 + (s.boost ? 2 : 0), true);
      }
      for (const m of s.mobs) {
        if (!s.coreHp) break;
        if (m.hp <= 0) continue;
        if (m.frozen) {
          m.frozen = false;
          m.thawed = true;
          continue;
        }
        m.thawed = false;
        const boss = m.type === 'boss';
        if (boss && !m.enraged && m.hp <= m.maxHp / 2) {
          m.enraged = true;
          this.addLog(m.name + ' 狂暴！攻击提升至 3');
        }
        const { x, y } = this.nextCell(m);
        const cell = s.grid[y][x];
        if (boss && this.chapter === 4) {
          for (const c of buildings) {
            if (c.block && dist(c, m) <= 1 && --c.block.hp <= 0) c.block = null;
          }
        }
        const close = dist(m, core) <= 1;
        if (m.type === 'bomb' && (close || BUILD_ITEMS[cell.block?.type])) {
          for (const c of buildings) {
            if (c.block && dist(c, m) <= 2 && (c.block.hp -= 4) <= 0) c.block = null;
          }
          if (dist(m, core) <= 2) this.hurtCore(m, 3);
          m.hp = 0;
        } else if (
          close ||
          (boss && this.chapter === 5 && dist(m, core) <= 2) ||
          (m.type === 'skeleton' && dist(m, core) <= 3)
        ) {
          this.hurtCore(m, m.enraged ? 3 : boss ? 2 : 1);
        } else if (
          BUILD_ITEMS[cell.block?.type] &&
          !(boss && this.chapter === 2) &&
          !['air', 'spider'].includes(m.type)
        ) {
          if (cell.block.branch === 'spikes') this.hit(m, 4, true, '荆棘反击');
          if ((cell.block.hp -= boss ? (this.chapter === 1 ? 10 : 4) : 2) <= 0) cell.block = null;
        } else {
          m.x = x;
          m.y = y;
        }
      }
      this.settle();
      this.save();
      return { turretShots };
    }

    settle() {
      const s = this.state;
      const kills = s.mobs.filter((m) => m.hp <= 0).length;
      s.report.kills += kills;
      s.defeatedMobs += kills;
      s.score += kills * 10;
      s.mobs = s.mobs.filter((m) => m.hp > 0);
      if (s.coreHp <= 0) {
        s.coreHp = 0;
        s.phase = 'gameover';
        return;
      }
      if (s.mobs.length) return;
      if (s.day === 25) {
        s.phase = 'victory';
        return;
      }
      s.paused = false;
      s.day++;
      s.phase = 'day';
      this.planDay();
      this.expedition.dawn();
      this.village.dawn();
      if (s.perks.includes('medics')) s.coreHp = Math.min(s.maxCoreHp, s.coreHp + 1);
      s.used = [];
      s.boost = false;
      s.lastMine = null;
      s.selectedTool = 'pickaxe';
      const buildings = this.buildings();
      for (const c of buildings) {
        switch (c.block.type) {
          case 'factory':
            this.gain({ wood: 2, stone: 2, redstone: 2 });
            break;
          case 'farm':
            s.coreHp = Math.min(s.maxCoreHp, s.coreHp + 2);
            break;
          case 'repair':
            for (const { block } of buildings) block.hp = Math.min(block.maxHp, block.hp + 3);
            break;
        }
      }
      populateResources(s.grid);
      for (const p of s.players) {
        delete p.focus;
        if (!this.canWalk(p.x, p.y)) this.movePlayerNear(p, p.x, p.y);
      }
      this.addLog('第 ' + s.day + ' 天 · ' + chapters[this.chapter - 1][0] + '，矿点已再生');
    }
  }

  return {
    events,
    skills,
    upgrades,
    perks,
    chapters,
    jobs,
    powers,
    traits,
    SAVE_KEY,
    GRID_W,
    GRID_H,
    CORE_X,
    CORE_Y,
    SUBJECT_INFO,
    BUILD_ITEMS,
    createInitialState,
    BlockAcademyEngine
  };
});
