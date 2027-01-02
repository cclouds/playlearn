/* PlayLearn V11.1 · 数学塔防深度升级引擎（30 关 / 英雄技能树 / 随机地图与地形加成 / 6 大敌人机制 / 动态难度 / 教材关卡与首领 / 真实局内快照） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    const Curriculum = require('../../shared/curriculum.js');
    module.exports = factory(Profile, Questions, Curriculum);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions, root.PlayLearnCurriculum);
    root.MathTDEngine = api.MathTDEngine;
    root.MathTDData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Curriculum) {
  const SAVE_KEY = 'playlearn-math-td-save-v1';
  const GRID_COLS = 9;
  const GRID_ROWS = 6;

  // 经典 S 形防御路线坐标（col, row）
  const PATH_CELLS = [
    [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1],
    [7, 2], [7, 3],
    [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3],
    [1, 4], [1, 5],
    [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5]
  ];

  // 随机地图路线模板 + 程序化地形加成格（高地射程+20% / 金矿击杀+25%金币 / 冰泉额外减速）
  const MAP_PRESETS = [
    {
      id: 'classic',
      name: '经典算术长城',
      path: PATH_CELLS,
      terrain: { '4,2': 'highland', '3,4': 'mine', '5,4': 'frost' }
    },
    {
      id: 'zigzag',
      name: '折光峡谷',
      path: [
        [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4],
        [3, 4], [4, 4], [4, 3], [4, 2], [4, 1],
        [5, 1], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [7, 5], [8, 5]
      ],
      terrain: { '3,2': 'highland', '5,3': 'highland', '1,2': 'mine', '7,3': 'frost' }
    },
    {
      id: 'spiral',
      name: '星环回廊',
      path: [
        [0, 2], [1, 2], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0],
        [7, 1], [7, 2], [7, 3], [7, 4],
        [6, 4], [5, 4], [4, 4], [3, 4], [3, 3], [3, 2], [4, 2], [5, 2], [5, 3], [6, 3]
      ],
      terrain: { '4,1': 'highland', '2,3': 'mine', '6,2': 'frost', '5,5': 'mine' }
    },
    {
      id: 'twinbend',
      name: '双湾湿地',
      path: [
        [0, 4], [1, 4], [2, 4], [2, 3], [2, 2], [1, 2], [1, 1],
        [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5],
        [5, 5], [6, 5], [6, 4], [6, 3], [6, 2], [7, 2], [8, 2]
      ],
      terrain: { '3,3': 'highland', '5,3': 'frost', '7,4': 'mine', '3,0': 'highland' }
    }
  ];

  const TERRAIN_INFO = {
    highland: { id: 'highland', name: '高地', icon: '⛰️', color: '#b7e49c', desc: '射程 +20%' },
    mine: { id: 'mine', name: '金矿', icon: '💎', color: '#f3e59a', desc: '周边击杀金币 +25%' },
    frost: { id: 'frost', name: '冰泉', icon: '💧', color: '#a8e4f7', desc: '冰霜减速增强' }
  };

  function generateMap(seed) {
    if (!seed || seed === 'classic') {
      const p = MAP_PRESETS[0];
      return {
        seed: 'classic',
        name: p.name,
        path: p.path.map(c => c.slice()),
        terrain: Object.assign({}, p.terrain)
      };
    }
    const preset = MAP_PRESETS.find(m => m.id === seed);
    if (preset) {
      return {
        seed: preset.id,
        name: preset.name,
        path: preset.path.map(c => c.slice()),
        terrain: Object.assign({}, preset.terrain)
      };
    }
    // 确定性种子伪随机选择并微调地形加成格
    let h = 2166136261;
    const str = String(seed);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const pickRng = () => {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      return h / 4294967296;
    };
    const base = MAP_PRESETS[1 + Math.floor(pickRng() * (MAP_PRESETS.length - 1))];
    const pathSet = new Set(base.path.map(([c, r]) => `${c},${r}`));
    const terrain = {};
    const types = ['highland', 'mine', 'frost'];
    const freeCells = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!pathSet.has(`${c},${r}`)) freeCells.push(`${c},${r}`);
      }
    }
    for (let i = 0; i < 4 && freeCells.length > 0; i++) {
      const idx = Math.floor(pickRng() * freeCells.length);
      const cell = freeCells.splice(idx, 1)[0];
      terrain[cell] = types[i % types.length];
    }
    return {
      seed: str,
      name: `${base.name}·随机#${str.slice(-4)}`,
      path: base.path.map(c => c.slice()),
      terrain
    };
  }

  const TOWER_TYPES = {
    arrow: { id: 'arrow', name: '加减箭塔', icon: '🏹', cost: 40, damage: 18, range: 2.1, cooldown: 0.7, color: '#2b7de9', desc: '射速快、造价亲民' },
    laser: { id: 'laser', name: '几何光塔', icon: '📐', cost: 60, damage: 28, range: 2.8, cooldown: 1.0, color: '#8a4ec7', desc: '射程远、显隐身、打偶数+12' },
    frost: { id: 'frost', name: '分数冰塔', icon: '❄️', cost: 55, damage: 15, range: 2.2, cooldown: 0.9, slow: 0.55, color: '#0ea5e9', desc: '减速敌人、显隐身、配合雷塔翻倍' },
    tesla: { id: 'tesla', name: '乘除雷塔', icon: '⚡', cost: 75, damage: 42, range: 2.3, cooldown: 1.25, color: '#f59e0b', desc: '高爆发重炮、破护盾与冰冻双倍' }
  };

  // 英雄技能树：3 分支 × 3 阶 = 9 个可升级节点，实际影响战斗数值
  const HERO_SKILL_TREE = [
    { id: 'blade-1', branch: 'blade', branchName: '⚔️ 算术剑圣', tier: 1, name: '锋锐算式', maxLevel: 3, cost: 1, desc: '全塔基础伤害 +8%/级' },
    { id: 'blade-2', branch: 'blade', branchName: '⚔️ 算术剑圣', tier: 2, name: '破盾斩击', maxLevel: 3, cost: 1, requires: 'blade-1', desc: '对护盾敌人伤害 +25%/级' },
    { id: 'blade-3', branch: 'blade', branchName: '⚔️ 算术剑圣', tier: 3, name: '星辰暴击', maxLevel: 2, cost: 2, requires: 'blade-2', desc: '防御塔 15%/级 概率触发 1.8× 暴击' },
    { id: 'frost-1', branch: 'frost', branchName: '❄️ 冰霜学者', tier: 1, name: '深寒延时', maxLevel: 3, cost: 1, desc: '冰冻减速时长 +0.6秒/级' },
    { id: 'frost-2', branch: 'frost', branchName: '❄️ 冰霜学者', tier: 2, name: '霜冻易伤', maxLevel: 3, cost: 1, requires: 'frost-1', desc: '被减速敌人承受伤害 +12%/级' },
    { id: 'frost-3', branch: 'frost', branchName: '❄️ 冰霜学者', tier: 3, name: '极光压制', maxLevel: 2, cost: 2, requires: 'frost-2', desc: '符文大招额外冻结全场 2秒/级' },
    { id: 'econ-1', branch: 'econ', branchName: '⚡ 雷霆工程师', tier: 1, name: '精算施工', maxLevel: 3, cost: 1, desc: '建塔与升级费用 -6%/级' },
    { id: 'econ-2', branch: 'econ', branchName: '⚡ 雷霆工程师', tier: 2, name: '千里瞄准', maxLevel: 3, cost: 1, requires: 'econ-1', desc: '全塔射程 +6%/级' },
    { id: 'econ-3', branch: 'econ', branchName: '⚡ 雷霆工程师', tier: 3, name: '连锁电弧', maxLevel: 2, cost: 2, requires: 'econ-2', desc: '雷塔攻击弹射 1/2 名邻近敌人' }
  ];

  // 6 大敌人机制
  const ENEMY_ARCHETYPES = {
    normal: { id: 'normal', name: '算术小怪', emoji: '👹', hpMult: 1.0, speedMult: 1.0, shield: 0, desc: '常规敌军' },
    swift: { id: 'swift', name: '疾风突袭者', emoji: '💨', hpMult: 0.72, speedMult: 1.48, shield: 0, desc: '高速推进，需冰塔减速' },
    shielded: { id: 'shielded', name: '护盾铁卫', emoji: '🛡️', hpMult: 1.05, speedMult: 0.85, shield: 45, desc: '自带护盾，雷塔/符文克制' },
    splitter: { id: 'splitter', name: '分裂史莱姆', emoji: '🟢', hpMult: 1.1, speedMult: 0.92, shield: 0, splits: true, desc: '击败时分裂为 2 只小史莱姆' },
    regen: { id: 'regen', name: '再生木偶', emoji: '🌿', hpMult: 1.18, speedMult: 0.9, shield: 0, regenPerSec: 8, desc: '每秒持续回复生命，需集火' },
    stealth: { id: 'stealth', name: '幽影潜行者', emoji: '👻', hpMult: 0.85, speedMult: 1.18, shield: 0, stealth: true, desc: '仅几何光塔/冰塔可显形侦测' }
  };

  const MATH_MODES = {
    addsub: { id: 'addsub', name: '加减赚金币', icon: '🪙', desc: '答对加减题立刻获得 +45 金币', rewardLabel: '+45 金币' },
    muldiv: { id: 'muldiv', name: '乘除充能', icon: '🔋', desc: '答对乘除题为防线充能 +45%，满 80% 火力加速', rewardLabel: '+45% 能量' },
    fraction: { id: 'fraction', name: '分数倍率', icon: '🍕', desc: '答对分数题提升全塔伤害倍率（最高 ×2.5）', rewardLabel: '+0.5x 伤害倍率' },
    geometry: { id: 'geometry', name: '几何射程', icon: '📐', desc: '答对几何题拓展全塔射程（最高 +50%）', rewardLabel: '+15% 射程' },
    word: { id: 'word', name: '应用题技能', icon: '☄️', desc: '答对应用题释放全屏星辰冲击波并减速', rewardLabel: '释放全屏技能' },
    mixed: { id: 'mixed', name: '综合计算挑战', icon: '👑', desc: '答对多步综合计算，破除 Boss 护盾并双倍奖励', rewardLabel: '破盾 +60币 +0.5x' }
  };

  // 构建 30 关完整波次表（第 1~6 波保留经典数值与兼容，第 7~30 波逐章引入多机制敌人与章节首领）
  const WAVES = (() => {
    const base6 = [
      { wave: 1, chapter: 1, count: 6, hp: 55, speed: 1.1, reward: 12, boss: false, mix: ['normal'], label: '第 1 关 · 加减先遣队' },
      { wave: 2, chapter: 1, count: 8, hp: 78, speed: 1.2, reward: 14, boss: false, mix: ['normal', 'swift'], label: '第 2 关 · 乘除疾风军' },
      { wave: 3, chapter: 1, count: 6, hp: 100, speed: 1.15, reward: 18, boss: true, bossName: '算术石魔 Boss', bossHp: 420, mix: ['normal', 'shielded'], label: '第 3 关 · 算术石魔降临' },
      { wave: 4, chapter: 1, count: 10, hp: 125, speed: 1.3, reward: 16, boss: false, mix: ['normal', 'splitter'], label: '第 4 关 · 分数分裂团' },
      { wave: 5, chapter: 1, count: 12, hp: 155, speed: 1.35, reward: 18, boss: false, mix: ['shielded', 'regen'], label: '第 5 关 · 几何铁骑队' },
      { wave: 6, chapter: 2, count: 8, hp: 180, speed: 1.25, reward: 22, boss: true, bossName: '混沌数王 Boss', bossHp: 850, mix: ['swift', 'shielded', 'splitter'], label: '第 6 关 · 混沌数王决战' }
    ];
    const themes = [
      '', '加减营地', '乘除要塞', '分数冰原', '几何迷城', '测量高塔', '星穹终章'
    ];
    const bossNames = {
      10: '乘除雷霆领主',
      15: '霜冻分数巨兽',
      20: '几何棱镜泰坦',
      25: '万数测量守护者',
      30: '星穹终极数皇'
    };
    const poolByChapter = [
      ['normal'],
      ['normal', 'swift', 'shielded'],
      ['swift', 'shielded', 'splitter'],
      ['shielded', 'splitter', 'regen'],
      ['splitter', 'regen', 'stealth'],
      ['swift', 'shielded', 'regen', 'stealth'],
      ['swift', 'shielded', 'splitter', 'regen', 'stealth']
    ];
    const out = base6.slice();
    for (let w = 7; w <= 30; w++) {
      const chap = Math.min(6, Math.ceil(w / 5));
      const isBoss = w % 5 === 0;
      const hp = Math.round(160 + (w - 5) * 38 + Math.pow(w - 5, 1.35) * 4);
      const count = isBoss ? 8 + Math.floor(w / 6) : 9 + Math.floor(w / 3);
      const speed = Number((1.2 + Math.min(0.55, (w - 6) * 0.02)).toFixed(2));
      out.push({
        wave: w,
        chapter: chap,
        count,
        hp,
        speed,
        reward: 16 + Math.floor(w * 0.8),
        boss: isBoss,
        bossName: bossNames[w] || `第 ${w} 关首领 Boss`,
        bossHp: isBoss ? Math.round(hp * 5.2) : 0,
        mix: poolByChapter[chap] || poolByChapter[6],
        label: `第 ${w} 关 · ${themes[chap]}${isBoss ? '（首领战）' : ''}`
      });
    }
    return out;
  })();

  function shuffleOptions(correctStr, distractors, rng) {
    const uniq = [String(correctStr)];
    for (const d of distractors) {
      const s = String(d);
      if (s && !uniq.includes(s)) uniq.push(s);
      if (uniq.length === 4) break;
    }
    let pad = 1;
    while (uniq.length < 4) {
      const cand = String((Number(correctStr) || 10) + pad * 3);
      if (!uniq.includes(cand)) uniq.push(cand);
      pad += 1;
    }
    const items = uniq.map((text, i) => ({ text, isCorrect: i === 0 }));
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return {
      options: items.map(x => x.text),
      answer: items.findIndex(x => x.isCorrect)
    };
  }

  function generateMathQuestion(mode, rng, opts) {
    const r = rng || Math.random;
    const o = opts || {};
    // V11.3: 仅在明确启用教材模式且传入 boundCourse 时优先从该绑定章节抽题
    if (o.storage && Curriculum && o.useCurriculum !== false && (o.course || o.strictCurriculum)) {
      const currQ = Curriculum.pickCurriculumQuestion(o.storage, 'math', {
        course: o.course || undefined,
        rng: r,
        level: o.level,
        recentIds: o.recentIds
      });
      if (currQ) return Object.assign({}, currQ, { mode });
    }
    const lvl = Number.isInteger(o.level) ? o.level : 1;
    const randInt = (min, max) => min + Math.floor(r() * (max - min + 1));
    const uid = `mtd-${mode}-${Date.now()}-${randInt(100, 9999)}`;

    if (mode === 'addsub') {
      const isAdd = r() > 0.45;
      const hi = lvl === 0 ? 45 : (lvl === 1 ? 86 : 420);
      const a = randInt(lvl === 2 ? 120 : 18, hi);
      const b = randInt(12, isAdd ? Math.round(hi * 0.8) : a - 4);
      const ans = isAdd ? a + b : a - b;
      const { options, answer } = shuffleOptions(ans, [ans + 10, Math.max(0, ans - 10), ans + 2], r);
      return {
        id: uid, subject: 'math', tag: lvl === 2 ? '万以内加减' : '加减运算', mode, level: lvl,
        prompt: `快速口算赚金币：${a} ${isAdd ? '+' : '-'} ${b} = ?`,
        options, answer,
        explain: `${a} ${isAdd ? '+' : '-'} ${b} = ${ans}。`
      };
    }

    if (mode === 'muldiv') {
      const isMul = r() > 0.45;
      if (isMul) {
        const a = randInt(lvl === 0 ? 3 : 4, lvl === 2 ? 28 : 15);
        const b = randInt(3, 9);
        const ans = a * b;
        const { options, answer } = shuffleOptions(ans, [ans + b, Math.max(1, ans - b), ans + a], r);
        return {
          id: uid, subject: 'math', tag: '乘除充能', mode, level: lvl,
          prompt: `乘除充能挑战：${a} × ${b} = ?`,
          options, answer,
          explain: `${a} × ${b} = ${ans}。`
        };
      }
      const b = randInt(3, 9);
      const ans = randInt(4, lvl === 2 ? 24 : 14);
      const a = b * ans;
      const { options, answer } = shuffleOptions(ans, [ans + 1, Math.max(1, ans - 1), ans + 2], r);
      return {
        id: uid, subject: 'math', tag: '乘除充能', mode, level: lvl,
        prompt: `乘除充能挑战：${a} ÷ ${b} = ?`,
        options, answer,
        explain: `${a} ÷ ${b} = ${ans}（因为 ${b} × ${ans} = ${a}）。`
      };
    }

    if (mode === 'fraction') {
      const bank = [
        { p: '把一个披萨平均分成 8 块，吃了 3 块，还剩几分之几？', a: '5/8', d: ['3/8', '5/6', '1/2'], e: '1 - 3/8 = 5/8。' },
        { p: '下面哪个分数与 1/2 相等？', a: '4/8', d: ['3/8', '2/5', '3/4'], e: '分子分母同时乘 4，1/2 = 4/8。' },
        { p: '计算分数加法：2/7 + 3/7 = ?', a: '5/7', d: ['5/14', '6/7', '1/7'], e: '同分母分数相加，分母不变分子相加：2+3=5，得 5/7。' },
        { p: '比较大小：3/4 和 5/8 哪个更大？', a: '3/4 更大', d: ['5/8 更大', '一样大', '无法比较'], e: '通分得 3/4 = 6/8 > 5/8。' },
        { p: '一盒 24 颗糖果的 1/3 是多少颗？', a: '8 颗', d: ['6 颗', '12 颗', '9 颗'], e: '24 ÷ 3 = 8 颗。' },
        { p: '计算分数减法：7/9 - 2/9 = ?', a: '5/9', d: ['5/18', '4/9', '9/9'], e: '7 - 2 = 5，结果为 5/9。' }
      ];
      const pick = bank[Math.floor(r() * bank.length)];
      const { options, answer } = shuffleOptions(pick.a, pick.d, r);
      return { id: uid, subject: 'math', tag: '分数', mode, level: lvl, prompt: `分数倍率激活：${pick.p}`, options, answer, explain: pick.e };
    }

    if (mode === 'geometry') {
      const kind = randInt(0, 2);
      if (kind === 0) {
        const w = randInt(5, 14);
        const h = randInt(3, 9);
        const peri = 2 * (w + h);
        const { options, answer } = shuffleOptions(`${peri} 厘米`, [`${w * h} 厘米`, `${w + h} 厘米`, `${peri + 4} 厘米`], r);
        return {
          id: uid, subject: 'math', tag: '几何周长', mode, level: lvl,
          prompt: `几何射程拓展：一个长方形长 ${w} 厘米、宽 ${h} 厘米，它的周长是多少？`,
          options, answer,
          explain: `长方形周长 = (长 + 宽) × 2 = (${w} + ${h}) × 2 = ${peri} 厘米。`
        };
      }
      if (kind === 1) {
        const side = randInt(4, 12);
        const area = side * side;
        const { options, answer } = shuffleOptions(`${area} 平方厘米`, [`${side * 4} 平方厘米`, `${area + side} 平方厘米`, `${side * 2} 平方厘米`], r);
        return {
          id: uid, subject: 'math', tag: '几何面积', mode, level: lvl,
          prompt: `几何射程拓展：边长为 ${side} 厘米的正方形，面积是多少？`,
          options, answer,
          explain: `正方形面积 = 边长 × 边长 = ${side} × ${side} = ${area} 平方厘米。`
        };
      }
      const a1 = randInt(35, 75);
      const a2 = randInt(35, 70);
      const a3 = 180 - a1 - a2;
      const { options, answer } = shuffleOptions(`${a3}°`, [`${a3 + 10}°`, `${Math.max(10, a3 - 10)}°`, `${180 - a1}°`], r);
      return {
        id: uid, subject: 'math', tag: '几何角度', mode, level: lvl,
        prompt: `几何射程拓展：一个三角形的两个内角分别是 ${a1}° 和 ${a2}°，第三个角是多少度？`,
        options, answer,
        explain: `三角形内角和为 180°，180° - ${a1}° - ${a2}° = ${a3}°。`
      };
    }

    if (mode === 'word') {
      const unit = randInt(6, 15);
      const boxes = randInt(3, 8);
      const extra = randInt(4, 18);
      const total = unit * boxes + extra;
      const { options, answer } = shuffleOptions(`${total} 个`, [`${unit * boxes} 个`, `${total - extra + 2} 个`, `${unit + boxes + extra} 个`], r);
      return {
        id: uid, subject: 'math', tag: '应用题', mode, level: lvl,
        prompt: `应用题大招：防御堡垒每箱装 ${unit} 枚能量晶石，运来了 ${boxes} 箱，仓库里原本还有 ${extra} 枚，现在一共有多少枚？`,
        options, answer,
        explain: `先算运来的：${unit} × ${boxes} = ${unit * boxes}，再加上原有的 ${extra}，共 ${total} 个。`
      };
    }

    const a = randInt(12, 40);
    const b = randInt(3, 9);
    const c = randInt(4, 9);
    const ans = a + b * c;
    const wrongOrder = (a + b) * c;
    const { options, answer } = shuffleOptions(ans, [wrongOrder, ans + b, Math.max(1, ans - c)], r);
    return {
      id: uid, subject: 'math', tag: '综合计算', mode: 'mixed', level: lvl,
      prompt: `综合计算破盾挑战（注意先乘除后加减）：${a} + ${b} × ${c} = ?`,
      options, answer,
      explain: `先算乘法 ${b} × ${c} = ${b * c}，再算加法 ${a} + ${b * c} = ${ans}。`
    };
  }

  class MathTDEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.curriculumLaunch = o.curriculumLaunch && o.curriculumLaunch.active ? o.curriculumLaunch : null;
      this.curriculumMode = Boolean(this.curriculumLaunch || o.curriculumMode);
      this.curriculumBoss = Boolean(this.curriculumLaunch ? this.curriculumLaunch.isBoss : o.curriculumBoss);
      this.curriculumStage = Number(this.curriculumLaunch ? this.curriculumLaunch.stageIndex : o.curriculumStage) || 1;
      if (this.curriculumMode && !this.curriculumLaunch && Curriculum && this.storage) {
        const active = Curriculum.getActiveCurriculum(this.storage, 'math');
        if (active) {
          const qs = `?curriculum=1&chapter=${encodeURIComponent(active.chapterId)}&ck=${encodeURIComponent(active.chapterKey)}${this.curriculumBoss ? '&boss=1' : `&stage=${this.curriculumStage}`}`;
          const resolved = Curriculum.resolveCurriculumLaunch(this.storage, qs, 'math-td');
          if (resolved.active) this.curriculumLaunch = resolved;
        }
      }
      this.record = this.loadRecord();
      this.seq = 0;
      this.resetRun(o.mapSeed || 'classic');
    }

    getStorageKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    loadRecord() {
      const fallback = {
        bestWave: 0,
        totalCleared: 0,
        bestScore: 0,
        totalSolved: 0,
        skillPoints: 2,
        heroSkills: {}
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const raw = JSON.parse(this.storage.getItem(this.getStorageKey()) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            bestWave: Math.max(0, Number(raw.bestWave) || 0),
            totalCleared: Math.max(0, Number(raw.totalCleared) || 0),
            bestScore: Math.max(0, Number(raw.bestScore) || 0),
            totalSolved: Math.max(0, Number(raw.totalSolved) || 0),
            skillPoints: Math.max(0, Number(raw.skillPoints ?? 2) || 0),
            heroSkills: raw.heroSkills && typeof raw.heroSkills === 'object' ? Object.assign({}, raw.heroSkills) : {}
          };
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

    getSkillLevel(skillId) {
      return Math.max(0, Number(this.record.heroSkills?.[skillId]) || 0);
    }

    upgradeHeroSkill(skillId) {
      const node = HERO_SKILL_TREE.find(n => n.id === skillId);
      if (!node) return { ok: false, reason: '未知英雄技能' };
      const cur = this.getSkillLevel(skillId);
      if (cur >= node.maxLevel) return { ok: false, reason: `${node.name}已达满级` };
      if (node.requires && this.getSkillLevel(node.requires) < 1) {
        const reqNode = HERO_SKILL_TREE.find(n => n.id === node.requires);
        return { ok: false, reason: `请先解锁前置技能「${reqNode ? reqNode.name : node.requires}」` };
      }
      if ((this.record.skillPoints || 0) < node.cost) {
        return { ok: false, reason: `星辰技能点不足（需要 ${node.cost} 点，每通 1 关或答对 3 题获得 1 点）` };
      }
      this.record.skillPoints -= node.cost;
      this.record.heroSkills[skillId] = cur + 1;
      this.saveRecord();
      this.pushLog(`🌟 升级英雄技能「${node.name}」Lv.${cur + 1}！`);
      return { ok: true, level: cur + 1, skillPoints: this.record.skillPoints };
    }

    getHeroBonuses() {
      return {
        damageMult: 1 + this.getSkillLevel('blade-1') * 0.08,
        shieldDmgMult: 1 + this.getSkillLevel('blade-2') * 0.25,
        critChance: this.getSkillLevel('blade-3') * 0.15,
        slowBonusSec: this.getSkillLevel('frost-1') * 0.6,
        slowVulnMult: 1 + this.getSkillLevel('frost-2') * 0.12,
        runeFreezeSec: this.getSkillLevel('frost-3') * 2.0,
        costDiscount: 1 - this.getSkillLevel('econ-1') * 0.06,
        rangeMult: 1 + this.getSkillLevel('econ-2') * 0.06,
        chainTargets: this.getSkillLevel('econ-3')
      };
    }

    getDifficultyScale() {
      const ad = Profile && this.storage && typeof Profile.getAdaptiveDifficulty === 'function'
        ? Profile.getAdaptiveDifficulty(this.storage, 'math')
        : null;
      return ad?.challengeScale || { enemyHpScale: 1, enemySpeedScale: 1, rewardMultiplier: 1 };
    }

    resetRun(mapSeed) {
      const map = generateMap(mapSeed || 'classic');
      this.pathCells = map.path;
      this.pathSet = new Set(map.path.map(([c, r]) => `${c},${r}`));
      const activeCurr = this.curriculumLaunch && this.curriculumLaunch.active ? this.curriculumLaunch : null;
      this.state = {
        status: 'ready', // ready | playing | paused | victory | defeat
        runId: 'mtd-' + Date.now() + '-' + Math.floor(this.rng() * 10000),
        settled: false,
        pausedBeforeQuiz: false,
        mapSeed: map.seed,
        mapName: map.name,
        terrain: map.terrain,
        curriculumUnit: activeCurr ? activeCurr.chapter.unit : null,
        curriculumChapterKey: activeCurr ? activeCurr.chapterKey : null,
        curriculumBossName: activeCurr && activeCurr.isBoss ? activeCurr.boss.name : null,
        curriculumStats: activeCurr ? {
          chapterKey: activeCurr.chapterKey,
          stageKey: activeCurr.stageKey,
          ownerProfileId: activeCurr.ownerProfileId,
          firstAttemptTotal: 0,
          firstAttemptCorrect: 0,
          answeredIds: [],
          livesLost: 0,
          settled: false,
          lastSettlement: null
        } : null,
        gold: 110,
        lives: 12,
        score: 0,
        wave: 0,
        offers: [],
        perks: [],
        bursts: 0,
        heroReady: true,
        maxWaves: WAVES.length,
        energy: 20,
        damageMultiplier: 1.0,
        rangeMultiplier: 1.0,
        towers: [],
        enemies: [],
        spawnQueue: [],
        spawnTimer: 0,
        selectedTowerType: 'arrow',
        activeQuiz: null,
        shots: [],
        recentHits: [],
        log: [
          activeCurr
            ? `📘 教材闯关已激活：${activeCurr.chapter.unit}（所有暂停答题遵循所选教材范围！）`
            : `欢迎来到数学塔防 30 关版！当前地图【${map.name}】，点草地建塔、点右侧数学按钮暂停答题！`
        ]
      };
      return this.state;
    }

    switchMap(seed) {
      const nextSeed = seed === 'random'
        ? `rand-${Date.now().toString(36).slice(-4)}-${Math.floor(this.rng() * 999)}`
        : seed;
      return this.resetRun(nextSeed);
    }

    isPathCell(col, row) {
      return this.pathSet.has(`${col},${row}`);
    }

    getTerrainAt(col, row) {
      return this.state?.terrain?.[`${col},${row}`] || null;
    }

    getTowerAt(col, row) {
      return this.state.towers.find(t => t.col === col && t.row === row) || null;
    }

    placeTower(col, row, typeId) {
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) {
        return { ok: false, reason: '超出地图边界' };
      }
      if (this.isPathCell(col, row)) {
        return { ok: false, reason: '怪物行进道路上不能建塔，请点绿色草地！' };
      }
      if (this.getTowerAt(col, row)) {
        return { ok: false, reason: '这里已经有防御塔啦，可以点击它升级！' };
      }
      const def = TOWER_TYPES[typeId || this.state.selectedTowerType];
      if (!def) return { ok: false, reason: '防御塔类型无效' };
      const bonus = this.getHeroBonuses();
      const cost = Math.max(15, Math.round(def.cost * bonus.costDiscount));
      if (this.state.gold < cost) {
        return { ok: false, reason: `金币不足（需要 ${cost}，当前 ${this.state.gold}），快点「加减赚金币」暂停答题吧！` };
      }
      this.state.gold -= cost;
      const terrain = this.getTerrainAt(col, row);
      const tower = {
        id: `t-${++this.seq}`,
        typeId: def.id,
        name: def.name,
        icon: def.icon,
        col,
        row,
        terrain,
        level: 1,
        damage: def.damage,
        range: Number((def.range * (terrain === 'highland' ? 1.2 : 1)).toFixed(2)),
        cooldown: def.cooldown,
        slow: def.slow ? (terrain === 'frost' ? def.slow * 1.15 : def.slow) : 0,
        cdLeft: 0
      };
      this.state.towers.push(tower);
      this.pushLog(`建造了 ${def.icon} ${def.name}（-${cost} 金币${terrain ? ` · ${TERRAIN_INFO[terrain].name}加成` : ''}）`);
      return { ok: true, tower };
    }

    upgradeTower(towerId) {
      const t = this.state.towers.find(x => x.id === towerId);
      if (!t) return { ok: false, reason: '找不到该防御塔' };
      if (t.level >= 3) return { ok: false, reason: '该防御塔已升至满级 Lv.3！' };
      const bonus = this.getHeroBonuses();
      const cost = Math.max(15, Math.round(35 * t.level * bonus.costDiscount));
      if (this.state.gold < cost) return { ok: false, reason: `升级需要 ${cost} 金币` };
      this.state.gold -= cost;
      t.level += 1;
      t.damage = Math.round(t.damage * 1.45);
      t.range = Number((t.range + 0.35).toFixed(2));
      this.pushLog(`${t.icon} ${t.name} 升至 Lv.${t.level}（攻击 ${t.damage}）`);
      return { ok: true, tower: t };
    }

    sellTower(towerId) {
      const idx = this.state.towers.findIndex(x => x.id === towerId);
      if (idx < 0) return { ok: false, reason: '找不到该防御塔' };
      const t = this.state.towers[idx];
      const base = TOWER_TYPES[t.typeId].cost;
      const refund = Math.round((base + (t.level - 1) * 35) * 0.7);
      this.state.towers.splice(idx, 1);
      this.state.gold += refund;
      this.pushLog(`拆除了 ${t.name}，回收 ${refund} 金币`);
      return { ok: true, refund };
    }

    increaseDamage() {
      const s = this.state;
      const cap = 2.5 + s.perks.filter(k => k === 'power').length * 0.25;
      s.damageMultiplier = Math.min(cap, s.damageMultiplier + 0.5);
    }

    choosePerk(key) {
      const s = this.state;
      if (s.status !== 'ready' || !s.offers.includes(key)) return false;
      s.offers = [];
      s.perks.push(key);
      if (key === 'gold') s.gold += 65;
      if (key === 'range') s.rangeMultiplier = +(s.rangeMultiplier + 0.15).toFixed(2);
      if (key === 'power') s.damageMultiplier += 0.25;
      if (key === 'life') s.lives += 3;
      return true;
    }

    castRune(n) {
      const s = this.state;
      if (!s.heroReady || s.status !== 'playing' || ![2, 3, 5].includes(n)) return false;
      const targets = s.enemies.filter(e => e.hp % n === 0);
      if (!targets.length) return false;
      s.heroReady = false;
      const freeze = this.getHeroBonuses().runeFreezeSec;
      for (const e of targets) {
        e.hp = Math.floor(e.hp / 2);
        e.shield = 0;
        e.revealed = true;
        if (freeze > 0) e.slowTimer = Math.max(e.slowTimer || 0, freeze);
      }
      this.cleanupDeadEnemies();
      return true;
    }

    startNextWave() {
      if (this.state.status === 'victory' || this.state.status === 'defeat') {
        return { ok: false, reason: '本局已结束，请重新开局！' };
      }
      if (this.state.enemies.length > 0 || this.state.spawnQueue.length > 0) {
        return { ok: false, reason: '当前波次尚未清完！' };
      }
      if (this.state.wave >= WAVES.length) {
        return { ok: false, reason: '已全部通关 30 关！' };
      }
      const def = WAVES[this.state.wave];
      const scale = this.getDifficultyScale();
      this.state.wave += 1;
      this.state.offers = [];
      this.state.heroReady = true;
      this.state.status = 'playing';
      const mix = Array.isArray(def.mix) && def.mix.length ? def.mix : ['normal'];
      const queue = [];
      for (let i = 0; i < def.count; i++) {
        const archId = mix[i % mix.length];
        const arch = ENEMY_ARCHETYPES[archId] || ENEMY_ARCHETYPES.normal;
        const hp = Math.max(10, Math.round(def.hp * arch.hpMult * scale.enemyHpScale));
        queue.push({
          isBoss: false,
          archetype: arch.id,
          name: arch.name,
          emoji: arch.id === 'normal' ? (def.wave % 2 === 0 ? '👾' : '👹') : arch.emoji,
          maxHp: hp,
          hp,
          speed: Number((def.speed * arch.speedMult * scale.enemySpeedScale).toFixed(2)),
          reward: def.reward,
          shield: arch.shield ? Math.round(arch.shield * (1 + def.wave * 0.08)) : 0,
          maxShield: arch.shield ? Math.round(arch.shield * (1 + def.wave * 0.08)) : 0,
          splits: Boolean(arch.splits),
          regenPerSec: arch.regenPerSec || 0,
          stealth: Boolean(arch.stealth),
          revealed: !arch.stealth
        });
      }
      const spawnBoss = def.boss || (this.curriculumBoss && this.state.wave === 1);
      if (spawnBoss) {
        const bossHp = Math.round((def.bossHp || 360) * scale.enemyHpScale);
        const bossName = this.state.curriculumBossName || def.bossName || '章节首领 Boss';
        queue.push({
          isBoss: true,
          archetype: 'boss',
          name: bossName,
          emoji: '🦖',
          maxHp: bossHp,
          hp: bossHp,
          speed: Number((0.78 * scale.enemySpeedScale).toFixed(2)),
          reward: 90 + def.wave * 5,
          shield: 120 + def.wave * 10,
          maxShield: 120 + def.wave * 10,
          splits: false,
          regenPerSec: def.wave >= 15 ? 10 : 0,
          stealth: false,
          revealed: true
        });
      }
      this.state.spawnQueue = queue;
      this.state.spawnTimer = 0.2;
      this.pushLog(`🚨 ${def.label} 来袭！`);
      return { ok: true, wave: this.state.wave, def };
    }

    togglePause() {
      if (this.state.status === 'playing') {
        this.state.status = 'paused';
        return { ok: true, status: 'paused' };
      }
      if (this.state.status === 'paused' && !this.state.activeQuiz) {
        this.state.status = 'playing';
        return { ok: true, status: 'playing' };
      }
      return { ok: false, status: this.state.status };
    }

    openMathQuiz(mode) {
      if (!MATH_MODES[mode]) return { ok: false, reason: '不支持的数学挑战模式' };
      const wasPlaying = this.state.status === 'playing';
      this.state.pausedBeforeQuiz = wasPlaying;
      if (wasPlaying) this.state.status = 'paused';
      const ad = Profile && this.storage ? Profile.getAdaptiveDifficulty(this.storage, 'math') : null;
      const boundCourse = this.curriculumLaunch && this.curriculumLaunch.active ? this.curriculumLaunch.course : null;
      const q = generateMathQuestion(mode, this.rng, {
        storage: this.storage,
        level: ad ? ad.level : 1,
        course: boundCourse,
        useCurriculum: Boolean(boundCourse),
        recentIds: this.state.curriculumStats ? this.state.curriculumStats.answeredIds : []
      });
      this.seq += 1;
      this.state.activeQuiz = {
        mode,
        modeInfo: MATH_MODES[mode],
        question: q,
        openedAt: Date.now(),
        rewardId: `math-td:${Date.now()}:${this.seq}:${q.id}`,
        resolved: false
      };
      return { ok: true, quiz: this.state.activeQuiz };
    }

    submitMathQuiz(optionIndex, now) {
      const aq = this.state.activeQuiz;
      if (!aq || aq.resolved) return { ok: false, reason: '当前没有进行中的题目' };
      aq.resolved = true;
      const q = aq.question;
      const correct = optionIndex === q.answer;
      const responseMs = Math.max(300, Date.now() - (aq.openedAt || Date.now()));
      Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect: correct,
        isFirstAttempt: true,
        responseMs,
        rewardId: aq.rewardId,
        game: 'math-td',
        now
      });

      // V11.3: 记录本次章节范围内的真实首答统计（绝不伪造或跳过作答）
      if (this.curriculumLaunch && this.curriculumLaunch.active && this.state.curriculumStats && q.fromCurriculum) {
        const cs = this.state.curriculumStats;
        const qid = String(q.id || q.prompt);
        if (!cs.answeredIds.includes(qid)) {
          cs.answeredIds.push(qid);
          cs.firstAttemptTotal += 1;
          if (correct) cs.firstAttemptCorrect += 1;
        }
      }

      let effectText = '';
      if (correct) {
        this.record.totalSolved += 1;
        if (this.record.totalSolved % 3 === 0) {
          this.record.skillPoints = (this.record.skillPoints || 0) + 1;
        }
        const scale = this.getDifficultyScale();
        this.state.score += Math.round(40 * (scale.rewardMultiplier || 1));
        if (aq.mode === 'addsub') {
          this.state.gold += 45;
          effectText = '加减答对！获得 +45 金币！';
        } else if (aq.mode === 'muldiv') {
          this.state.energy = Math.min(100, this.state.energy + 45);
          effectText = `乘除充能成功！防线能量 ${this.state.energy}%（≥80% 全塔射速 ×1.4）！`;
        } else if (aq.mode === 'fraction') {
          this.increaseDamage();
          effectText = `分数倍率激活！全塔伤害倍率提升至 ×${this.state.damageMultiplier}！`;
        } else if (aq.mode === 'geometry') {
          this.state.rangeMultiplier = Number(Math.min(1.5 + this.state.perks.filter(x => x === 'range').length * 0.15, this.state.rangeMultiplier + 0.15).toFixed(2));
          effectText = `几何射程拓展！全塔射程提升至 ×${this.state.rangeMultiplier}！`;
        } else if (aq.mode === 'word') {
          let hit = 0;
          for (const e of this.state.enemies) {
            e.hp = Math.max(0, e.hp - 110);
            e.slowTimer = Math.max(e.slowTimer || 0, 3.5);
            e.revealed = true;
            hit += 1;
          }
          this.cleanupDeadEnemies();
          effectText = hit > 0
            ? `应用题绝招发动！全屏星辰冲击波命中 ${hit} 个敌人（各 -110 HP 并减速）！`
            : '应用题答对！能量蓄满并获得 +35 金币！';
          if (hit === 0) this.state.gold += 35;
        } else if (aq.mode === 'mixed') {
          this.state.gold += 60;
          this.increaseDamage();
          let brokeBoss = false;
          for (const e of this.state.enemies) {
            if (e.shield > 0) {
              e.shield = 0;
              e.hp = Math.max(0, e.hp - 120);
              brokeBoss = true;
            }
          }
          this.cleanupDeadEnemies();
          effectText = brokeBoss
            ? '综合计算破盾成功！击碎护盾并重创 -120 HP，奖励 +60 金币 & 伤害倍率 +0.5x！'
            : '综合计算挑战成功！奖励 +60 金币 & 伤害倍率 +0.5x！';
        }
        this.pushLog(`✅ ${effectText}`);
        this.saveRecord();
      } else {
        effectText = `答错啦：${q.explain}`;
        this.pushLog(`❌ ${effectText}`);
      }

      this.state.activeQuiz = null;
      if (this.state.pausedBeforeQuiz && this.state.status === 'paused') {
        this.state.status = 'playing';
      }
      this.state.pausedBeforeQuiz = false;

      return { ok: true, correct, effectText, explain: q.explain };
    }

    cleanupDeadEnemies() {
      const alive = [];
      const spawned = [];
      const hasMineTower = this.state.towers.some(t => t.terrain === 'mine');
      for (const e of this.state.enemies) {
        if (e.hp <= 0) {
          const goldGain = Math.round(e.reward * (hasMineTower ? 1.25 : 1));
          this.state.gold += goldGain;
          this.state.score += e.isBoss ? 300 : 30;
          if (e.isBoss) this.pushLog(`🏆 击败了 ${e.name}！奖励 +${goldGain} 金币！`);
          if (e.splits && !e.isSplitChild) {
            for (let k = 0; k < 2; k++) {
              const childHp = Math.max(18, Math.round(e.maxHp * 0.35));
              spawned.push({
                id: `e-${++this.seq}`,
                isBoss: false,
                isSplitChild: true,
                archetype: 'normal',
                name: '迷你史莱姆',
                emoji: '🫧',
                maxHp: childHp,
                hp: childHp,
                speed: Number((e.speed * 1.18).toFixed(2)),
                reward: Math.max(4, Math.round(e.reward * 0.4)),
                shield: 0,
                maxShield: 0,
                splits: false,
                regenPerSec: 0,
                stealth: false,
                revealed: true,
                pathIndex: e.pathIndex,
                progress: Math.max(0, e.progress - k * 0.25),
                x: e.x,
                y: e.y,
                slowTimer: 0
              });
            }
            this.pushLog('🟢 分裂史莱姆分裂成了 2 只迷你史莱姆！');
          }
        } else {
          alive.push(e);
        }
      }
      this.state.enemies = alive.concat(spawned);
    }

    tick(dt) {
      if (this.state.status !== 'playing') return;
      const stepDt = Math.min(0.25, Math.max(0.01, Number(dt) || 0.05));
      this.state.shots = [];
      this.state.recentHits = [];
      const hero = this.getHeroBonuses();

      // 1. 刷怪
      if (this.state.spawnQueue.length > 0) {
        this.state.spawnTimer -= stepDt;
        if (this.state.spawnTimer <= 0) {
          const next = this.state.spawnQueue.shift();
          this.state.enemies.push({
            id: `e-${++this.seq}`,
            ...next,
            pathIndex: 0,
            progress: 0,
            x: this.pathCells[0][0],
            y: this.pathCells[0][1],
            slowTimer: 0
          });
          this.state.spawnTimer = next.isBoss ? 1.4 : 0.85;
        }
      }

      // 2. 怪物沿路径移动与再生机制
      const survivors = [];
      for (const e of this.state.enemies) {
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - stepDt);
        if (e.regenPerSec > 0 && e.hp > 0 && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + e.regenPerSec * stepDt);
        }
        const speedMult = e.slowTimer > 0 ? 0.55 : 1;
        e.progress += e.speed * speedMult * stepDt;
        while (e.progress >= 1 && e.pathIndex < this.pathCells.length - 1) {
          e.progress -= 1;
          e.pathIndex += 1;
        }
        if (e.pathIndex >= this.pathCells.length - 1) {
          const loss = e.isBoss ? 4 : 1;
          this.state.lives = Math.max(0, this.state.lives - loss);
          if (this.state.curriculumStats) this.state.curriculumStats.livesLost += loss;
          this.pushLog(`⚠️ ${e.name} 突破了终点！剩余生命 ${this.state.lives}`);
        } else {
          const [cx, cy] = this.pathCells[e.pathIndex];
          const [nx, ny] = this.pathCells[e.pathIndex + 1];
          e.x = cx + (nx - cx) * e.progress;
          e.y = cy + (ny - cy) * e.progress;
          survivors.push(e);
        }
      }
      this.state.enemies = survivors;

      if (this.state.lives <= 0) {
        this.state.status = 'defeat';
        this.record.bestWave = Math.max(this.record.bestWave, this.state.wave);
        this.record.bestScore = Math.max(this.record.bestScore, this.state.score);
        this.saveRecord();
        this.pushLog('💔 防线失守，调整炮塔与技能树搭配再来一局吧！');
        return;
      }

      // 3. 防御塔开火（含英雄技能树、隐身侦测、冰雷连击、暴击、连锁电弧）
      const overdrive = this.state.energy >= 80 ? 1.4 : 1.0;
      if (this.state.energy >= 80) {
        this.state.energy = Math.max(0, this.state.energy - stepDt * 4.5);
      }

      for (const t of this.state.towers) {
        t.cdLeft = Math.max(0, t.cdLeft - stepDt * overdrive);
        if (t.cdLeft > 0) continue;
        const effRange = t.range * this.state.rangeMultiplier * hero.rangeMult;
        let target = null;
        let bestProg = -1;
        const canDetectStealth = t.typeId === 'laser' || t.typeId === 'frost';
        for (const e of this.state.enemies) {
          if (e.stealth && !e.revealed && !canDetectStealth) continue;
          const dist = Math.hypot(e.x - t.col, e.y - t.row);
          if (dist <= effRange && (e.pathIndex + e.progress) > bestProg) {
            bestProg = e.pathIndex + e.progress;
            target = e;
          }
        }
        if (target) {
          if (canDetectStealth && target.stealth) target.revealed = true;
          let dmg = Math.round(t.damage * this.state.damageMultiplier * hero.damageMult);
          if (target.slowTimer > 0) dmg = Math.round(dmg * hero.slowVulnMult);
          let isCrit = false;
          if (hero.critChance > 0 && this.rng() < hero.critChance) {
            dmg = Math.round(dmg * 1.8);
            isCrit = true;
          }
          if (t.typeId === 'tesla' && target.slowTimer > 0) {
            dmg *= 2;
            this.state.bursts++;
            target.slowTimer = 0;
          }
          if (t.typeId === 'laser' && Math.round(target.hp) % 2 === 0) dmg += 12;
          if (target.shield > 0) {
            const shieldDmg = Math.round(dmg * hero.shieldDmgMult * (t.typeId === 'tesla' ? 2 : 1));
            const absorb = Math.min(target.shield, shieldDmg);
            target.shield -= absorb;
            dmg = Math.max(0, dmg - absorb);
          }
          target.hp -= dmg;
          if (t.slow) target.slowTimer = Math.max(target.slowTimer || 0, 2.2 + hero.slowBonusSec);
          t.cdLeft = t.cooldown;
          this.state.shots.push({ fromX: t.col, fromY: t.row, toX: target.x, toY: target.y, color: TOWER_TYPES[t.typeId].color, crit: isCrit });
          this.state.recentHits.push({ x: target.x, y: target.y, dmg, crit: isCrit });

          // 雷霆工程师连锁电弧
          if (t.typeId === 'tesla' && hero.chainTargets > 0) {
            let chained = 0;
            for (const other of this.state.enemies) {
              if (other === target || other.hp <= 0) continue;
              if (Math.hypot(other.x - target.x, other.y - target.y) <= 1.8) {
                other.hp -= Math.round(dmg * 0.55);
                this.state.shots.push({ fromX: target.x, fromY: target.y, toX: other.x, toY: other.y, color: '#f59e0b' });
                chained += 1;
                if (chained >= hero.chainTargets) break;
              }
            }
          }
        }
      }

      this.cleanupDeadEnemies();

      // 4. 波次结算
      if (this.state.enemies.length === 0 && this.state.spawnQueue.length === 0) {
        this.record.bestWave = Math.max(this.record.bestWave, this.state.wave);
        this.record.bestScore = Math.max(this.record.bestScore, this.state.score);
        this.record.skillPoints = (this.record.skillPoints || 0) + 1;

        // V11.3 教材模式关卡/首领真实结算：必须完成对应章节首次答题且未漏怪，绝不写死正确率
        if (this.curriculumLaunch && this.curriculumLaunch.active && this.state.curriculumStats && !this.state.curriculumStats.settled && Curriculum) {
          const cs = this.state.curriculumStats;
          const runnerSession = typeof globalThis !== 'undefined' && globalThis.PlayLearnCurriculumRunner?.getActiveSession?.();
          const useRunner = runnerSession && runnerSession.ctx?.chapterKey === cs.chapterKey && runnerSession.ctx?.stageKey === cs.stageKey;
          const totalAnswered = useRunner ? runnerSession.firstAttemptTotal : cs.firstAttemptTotal;
          const totalCorrect = useRunner ? runnerSession.firstAttemptCorrect : cs.firstAttemptCorrect;
          const settleRes = Curriculum.recordCurriculumStageResult(this.storage, {
            course: this.curriculumLaunch.course,
            chapterKey: cs.chapterKey,
            stageKey: cs.stageKey,
            stage: this.curriculumLaunch.stageIndex,
            isBoss: this.curriculumLaunch.isBoss,
            gameId: 'math-td',
            expectedProfileId: cs.ownerProfileId,
            firstAttemptTotal: totalAnswered,
            firstAttemptCorrect: totalCorrect,
            leaked: cs.livesLost > 0,
            passed: cs.livesLost === 0
          });
          cs.lastSettlement = settleRes;
          if (settleRes.ok && settleRes.passed) {
            cs.settled = true;
            if (useRunner) {
              runnerSession.settled = true;
              runnerSession.settlement = settleRes;
              if (typeof runnerSession._render === 'function') runnerSession._render();
            }
            this.pushLog(`📘 教材关卡已通关！实测首答 ${settleRes.firstAttemptCorrect}/${settleRes.firstAttemptTotal}（${settleRes.accuracy}%），奖励 +${settleRes.rewardCoins}币 +${settleRes.rewardXp}XP！`);
          } else {
            if (useRunner) {
              runnerSession.lastFeedback = `⚠️ 本波尚未通过教材关：${settleRes.reason || '请答对足够数量的章节题且避免漏怪'}`;
              if (typeof runnerSession._render === 'function') runnerSession._render();
            }
            this.pushLog(`📘 教材关尚未通关：${settleRes.reason || '请答对足够数量的章节题且避免漏怪'}`);
          }
        }

        if (this.state.wave >= WAVES.length) {
          this.state.status = 'victory';
          if (!this.state.settled) {
            this.state.settled = true;
            this.record.totalCleared += 1;
            Profile.grantIslandCoins(this.storage, 120, `math-td-win30:${this.state.runId}`);
          }
          this.pushLog('🎉 全部 30 关通关成功！你是真正的星穹数学塔防总司令！');
        } else {
          this.state.status = 'ready';
          this.state.gold += 30;
          const choices = ['gold', 'range', 'power', 'life'];
          choices.splice(Math.floor(this.rng() * choices.length), 1);
          this.state.offers = choices;
          this.pushLog(`✅ 第 ${this.state.wave} 关防守成功！+30 金币、+1 英雄技能点！`);
        }
        this.saveRecord();
      }
    }

    pushLog(msg) {
      this.state.log.unshift(msg);
      if (this.state.log.length > 10) this.state.log.pop();
    }

    exportSnapshot() {
      const s = this.state;
      if (s.status === 'victory' || s.status === 'defeat') return null;
      if (s.wave === 0 && s.towers.length === 0 && s.score === 0) return null;
      return {
        version: 2,
        runId: s.runId || ('mtd-' + Date.now()),
        status: s.status === 'playing' ? 'paused' : s.status,
        mapSeed: s.mapSeed || 'classic',
        gold: s.gold,
        lives: s.lives,
        score: s.score,
        wave: s.wave,
        offers: (s.offers || []).slice(),
        perks: (s.perks || []).slice(),
        bursts: s.bursts,
        heroReady: Boolean(s.heroReady),
        energy: s.energy,
        damageMultiplier: s.damageMultiplier,
        rangeMultiplier: s.rangeMultiplier,
        towers: (s.towers || []).map(t => Object.assign({}, t)),
        enemies: (s.enemies || []).map(e => Object.assign({}, e)),
        spawnQueue: (s.spawnQueue || []).map(e => Object.assign({}, e)),
        spawnTimer: s.spawnTimer,
        selectedTowerType: s.selectedTowerType,
        curriculumChapterKey: s.curriculumChapterKey || null,
        curriculumStats: s.curriculumStats ? JSON.parse(JSON.stringify(s.curriculumStats)) : null,
        log: (s.log || []).slice(0, 6),
        settled: Boolean(s.settled)
      };
    }

    restoreSnapshot(snap) {
      if (!snap || typeof snap !== 'object' || !Array.isArray(snap.towers)) {
        return { ok: false, error: '无效数学塔防快照' };
      }
      this.resetRun(snap.mapSeed || 'classic');
      this.state.runId = String(snap.runId || this.state.runId);
      // 仅当当前启动章节与快照章节完全一致时才恢复教材进度统计，切换教材后绝不串章
      if (snap.curriculumStats && this.state.curriculumChapterKey && snap.curriculumChapterKey === this.state.curriculumChapterKey) {
        this.state.curriculumStats = JSON.parse(JSON.stringify(snap.curriculumStats));
      }
      this.state.status = ['ready', 'paused'].includes(snap.status) ? snap.status : 'paused';
      this.state.gold = Math.max(0, Number(snap.gold) || 0);
      this.state.lives = Math.max(1, Number(snap.lives) || 12);
      this.state.score = Math.max(0, Number(snap.score) || 0);
      this.state.wave = Math.max(0, Math.min(WAVES.length, Number(snap.wave) || 0));
      this.state.offers = Array.isArray(snap.offers) ? snap.offers.slice(0, 3) : [];
      this.state.perks = Array.isArray(snap.perks) ? snap.perks.slice(0, 18) : [];
      this.state.bursts = Math.max(0, Number(snap.bursts) || 0);
      this.state.heroReady = Boolean(snap.heroReady);
      this.state.energy = Math.max(0, Math.min(100, Number(snap.energy) || 0));
      this.state.damageMultiplier = Math.max(1, Number(snap.damageMultiplier) || 1);
      this.state.rangeMultiplier = Math.max(1, Number(snap.rangeMultiplier) || 1);
      this.state.towers = snap.towers.slice(0, 40).map(t => Object.assign({}, t));
      this.state.enemies = Array.isArray(snap.enemies) ? snap.enemies.slice(0, 40).map(e => Object.assign({}, e)) : [];
      this.state.spawnQueue = Array.isArray(snap.spawnQueue) ? snap.spawnQueue.slice(0, 40).map(e => Object.assign({}, e)) : [];
      this.state.spawnTimer = Math.max(0, Number(snap.spawnTimer) || 0);
      this.state.selectedTowerType = TOWER_TYPES[snap.selectedTowerType] ? snap.selectedTowerType : 'arrow';
      this.state.log = Array.isArray(snap.log) ? snap.log.slice(0, 6) : [];
      this.state.settled = Boolean(snap.settled);
      this.pushLog('⏯️ 已恢复上次塔防阵型与波次进度！');
      return { ok: true, state: this.state };
    }
  }

  return {
    SAVE_KEY,
    GRID_COLS,
    GRID_ROWS,
    PATH_CELLS,
    MAP_PRESETS,
    TERRAIN_INFO,
    HERO_SKILL_TREE,
    ENEMY_ARCHETYPES,
    TOWER_TYPES,
    MATH_MODES,
    WAVES,
    generateMap,
    generateMathQuestion,
    MathTDEngine
  };
});
