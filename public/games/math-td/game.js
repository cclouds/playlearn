/* PlayLearn V4.3 · 数学塔防引擎（自由建塔 / 波次与Boss / 暂停答题 / 6大数学机制 / 离线可玩） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.MathTDEngine = api.MathTDEngine;
    root.MathTDData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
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
  const PATH_SET = new Set(PATH_CELLS.map(([c, r]) => `${c},${r}`));

  const TOWER_TYPES = {
    arrow: { id: 'arrow', name: '加减箭塔', icon: '🏹', cost: 40, damage: 18, range: 2.1, cooldown: 0.7, color: '#2b7de9', desc: '射速快、造价亲民' },
    laser: { id: 'laser', name: '几何光塔', icon: '📐', cost: 60, damage: 28, range: 2.8, cooldown: 1.0, color: '#8a4ec7', desc: '射程远，受几何加成最强' },
    frost: { id: 'frost', name: '分数冰塔', icon: '❄️', cost: 55, damage: 15, range: 2.2, cooldown: 0.9, slow: 0.55, color: '#0ea5e9', desc: '减速敌人并造成范围冰霜' },
    tesla: { id: 'tesla', name: '乘除雷塔', icon: '⚡', cost: 75, damage: 42, range: 2.3, cooldown: 1.25, color: '#f59e0b', desc: '高爆发重炮，专破 Boss 护盾' }
  };

  const MATH_MODES = {
    addsub: { id: 'addsub', name: '加减赚金币', icon: '🪙', desc: '答对加减题立刻获得 +45 金币', rewardLabel: '+45 金币' },
    muldiv: { id: 'muldiv', name: '乘除充能', icon: '🔋', desc: '答对乘除题为防线充能 +45%，满 80% 火力加速', rewardLabel: '+45% 能量' },
    fraction: { id: 'fraction', name: '分数倍率', icon: '🍕', desc: '答对分数题提升全塔伤害倍率（最高 ×2.5）', rewardLabel: '+0.5x 伤害倍率' },
    geometry: { id: 'geometry', name: '几何射程', icon: '📐', desc: '答对几何题拓展全塔射程（最高 +50%）', rewardLabel: '+15% 射程' },
    word: { id: 'word', name: '应用题技能', icon: '☄️', desc: '答对应用题释放全屏星辰冲击波并减速', rewardLabel: '释放全屏技能' },
    mixed: { id: 'mixed', name: '综合计算挑战', icon: '👑', desc: '答对多步综合计算，破除 Boss 护盾并双倍奖励', rewardLabel: '破盾 +60币 +0.5x' }
  };

  const WAVES = [
    { wave: 1, count: 6, hp: 55, speed: 1.1, reward: 12, boss: false, label: '第 1 波 · 加减先遣队' },
    { wave: 2, count: 8, hp: 78, speed: 1.2, reward: 14, boss: false, label: '第 2 波 · 乘除疾风军' },
    { wave: 3, count: 6, hp: 100, speed: 1.15, reward: 18, boss: true, bossName: '算术石魔 Boss', bossHp: 420, label: '第 3 波 · 算术石魔降临' },
    { wave: 4, count: 10, hp: 125, speed: 1.3, reward: 16, boss: false, label: '第 4 波 · 分数迷雾团' },
    { wave: 5, count: 12, hp: 155, speed: 1.35, reward: 18, boss: false, label: '第 5 波 · 几何铁骑队' },
    { wave: 6, count: 8, hp: 180, speed: 1.25, reward: 22, boss: true, bossName: '混沌数王 Boss', bossHp: 850, label: '第 6 波 · 最终 Boss 决战' }
  ];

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

  function generateMathQuestion(mode, rng) {
    const r = rng || Math.random;
    const randInt = (min, max) => min + Math.floor(r() * (max - min + 1));
    const uid = `mtd-${mode}-${Date.now()}-${randInt(100, 9999)}`;

    if (mode === 'addsub') {
      const isAdd = r() > 0.45;
      const a = randInt(18, 86);
      const b = randInt(12, isAdd ? 65 : a - 4);
      const ans = isAdd ? a + b : a - b;
      const { options, answer } = shuffleOptions(ans, [ans + 10, Math.max(0, ans - 10), ans + 2], r);
      return {
        id: uid, subject: 'math', tag: '加减运算', mode,
        prompt: `快速口算赚金币：${a} ${isAdd ? '+' : '-'} ${b} = ?`,
        options, answer,
        explain: `${a} ${isAdd ? '+' : '-'} ${b} = ${ans}。`
      };
    }

    if (mode === 'muldiv') {
      const isMul = r() > 0.45;
      if (isMul) {
        const a = randInt(4, 15);
        const b = randInt(3, 9);
        const ans = a * b;
        const { options, answer } = shuffleOptions(ans, [ans + b, Math.max(1, ans - b), ans + a], r);
        return {
          id: uid, subject: 'math', tag: '乘除充能', mode,
          prompt: `乘除充能挑战：${a} × ${b} = ?`,
          options, answer,
          explain: `${a} × ${b} = ${ans}。`
        };
      }
      const b = randInt(3, 9);
      const ans = randInt(4, 14);
      const a = b * ans;
      const { options, answer } = shuffleOptions(ans, [ans + 1, Math.max(1, ans - 1), ans + 2], r);
      return {
        id: uid, subject: 'math', tag: '乘除充能', mode,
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
      return { id: uid, subject: 'math', tag: '分数', mode, prompt: `分数倍率激活：${pick.p}`, options, answer, explain: pick.e };
    }

    if (mode === 'geometry') {
      const kind = randInt(0, 2);
      if (kind === 0) {
        const w = randInt(5, 14);
        const h = randInt(3, 9);
        const peri = 2 * (w + h);
        const { options, answer } = shuffleOptions(`${peri} 厘米`, [`${w * h} 厘米`, `${w + h} 厘米`, `${peri + 4} 厘米`], r);
        return {
          id: uid, subject: 'math', tag: '几何周长', mode,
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
          id: uid, subject: 'math', tag: '几何面积', mode,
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
        id: uid, subject: 'math', tag: '几何角度', mode,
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
        id: uid, subject: 'math', tag: '应用题', mode,
        prompt: `应用题大招：防御堡垒每箱装 ${unit} 枚能量晶石，运来了 ${boxes} 箱，仓库里原本还有 ${extra} 枚，现在一共有多少枚？`,
        options, answer,
        explain: `先算运来的：${unit} × ${boxes} = ${unit * boxes}，再加上原有的 ${extra}，共 ${total} 个。`
      };
    }

    // mixed: 综合计算挑战（含运算顺序）
    const a = randInt(12, 40);
    const b = randInt(3, 9);
    const c = randInt(4, 9);
    const ans = a + b * c;
    const wrongOrder = (a + b) * c;
    const { options, answer } = shuffleOptions(ans, [wrongOrder, ans + b, Math.max(1, ans - c)], r);
    return {
      id: uid, subject: 'math', tag: '综合计算', mode: 'mixed',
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
      this.record = this.loadRecord();
      this.seq = 0;
      this.resetRun();
    }

    getStorageKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    loadRecord() {
      const fallback = { bestWave: 0, totalCleared: 0, bestScore: 0, totalSolved: 0 };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const raw = JSON.parse(this.storage.getItem(this.getStorageKey()) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            bestWave: Math.max(0, Number(raw.bestWave) || 0),
            totalCleared: Math.max(0, Number(raw.totalCleared) || 0),
            bestScore: Math.max(0, Number(raw.bestScore) || 0),
            totalSolved: Math.max(0, Number(raw.totalSolved) || 0)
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

    resetRun() {
      this.state = {
        status: 'ready', // ready | playing | paused | victory | defeat
        runId: 'mtd-' + Date.now() + '-' + Math.floor(this.rng() * 10000),
        settled: false,
        pausedBeforeQuiz: false,
        gold: 110,
        lives: 12,
        score: 0,
        wave: 0, offers: [], perks: [], bursts: 0, heroReady: true,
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
        log: ['欢迎来到数学塔防！点草地自由建塔，点下方 6 大数学按钮暂停答题拿强力增益！']
      };
      return this.state;
    }

    isPathCell(col, row) {
      return PATH_SET.has(`${col},${row}`);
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
      if (this.state.gold < def.cost) {
        return { ok: false, reason: `金币不足（需要 ${def.cost}，当前 ${this.state.gold}），快点「加减赚金币」暂停答题吧！` };
      }
      this.state.gold -= def.cost;
      const tower = {
        id: `t-${++this.seq}`,
        typeId: def.id,
        name: def.name,
        icon: def.icon,
        col,
        row,
        level: 1,
        damage: def.damage,
        range: def.range,
        cooldown: def.cooldown,
        slow: def.slow || 0,
        cdLeft: 0
      };
      this.state.towers.push(tower);
      this.pushLog(`建造了 ${def.icon} ${def.name}（-${def.cost} 金币）`);
      return { ok: true, tower };
    }

    upgradeTower(towerId) {
      const t = this.state.towers.find(x => x.id === towerId);
      if (!t) return { ok: false, reason: '找不到该防御塔' };
      if (t.level >= 3) return { ok: false, reason: '该防御塔已升至满级 Lv.3！' };
      const cost = 35 * t.level;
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
      if (!s.heroReady || s.status !== 'playing' || ![2,3,5].includes(n)) return false;
      const targets = s.enemies.filter(e => e.hp % n === 0);
      if (!targets.length) return false;
      s.heroReady = false;
      for (const e of targets) {
        e.hp = Math.floor(e.hp / 2);
        e.shield = 0;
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
        return { ok: false, reason: '已全部通关！' };
      }
      const def = WAVES[this.state.wave];
      this.state.wave += 1;
      this.state.offers = [];
      this.state.heroReady = true;
      this.state.status = 'playing';
      const queue = [];
      for (let i = 0; i < def.count; i++) {
        queue.push({
          isBoss: false,
          name: `算术小怪`,
          emoji: def.wave % 2 === 0 ? '👾' : '👹',
          maxHp: def.hp,
          hp: def.hp,
          speed: def.speed,
          reward: def.reward,
          shield: 0
        });
      }
      if (def.boss) {
        queue.push({
          isBoss: true,
          name: def.bossName,
          emoji: '🦖',
          maxHp: def.bossHp,
          hp: def.bossHp,
          speed: 0.78,
          reward: 90,
          shield: 120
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
      const q = generateMathQuestion(mode, this.rng);
      this.seq += 1;
      this.state.activeQuiz = {
        mode,
        modeInfo: MATH_MODES[mode],
        question: q,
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
      Profile.recordAnswer(this.storage, {
        question: q,
        isCorrect: correct,
        isFirstAttempt: true,
        rewardId: aq.rewardId,
        game: 'math-td',
        now
      });

      let effectText = '';
      if (correct) {
        this.record.totalSolved += 1;
        this.state.score += 40;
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
          this.state.rangeMultiplier = Number(Math.min(1.5 + this.state.perks.filter(x=>x==="range").length * 0.15, this.state.rangeMultiplier + 0.15).toFixed(2));
          effectText = `几何射程拓展！全塔射程提升至 ×${this.state.rangeMultiplier}！`;
        } else if (aq.mode === 'word') {
          let hit = 0;
          for (const e of this.state.enemies) {
            e.hp = Math.max(0, e.hp - 110);
            e.slowTimer = Math.max(e.slowTimer || 0, 3.5);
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
            if (e.isBoss && e.shield > 0) {
              e.shield = 0;
              e.hp = Math.max(0, e.hp - 120);
              brokeBoss = true;
            }
          }
          this.cleanupDeadEnemies();
          effectText = brokeBoss
            ? '综合计算破盾成功！击碎 Boss 护盾并重创 -120 HP，奖励 +60 金币 & 伤害倍率 +0.5x！'
            : '综合计算挑战成功！奖励 +60 金币 & 伤害倍率 +0.5x！';
        }
        this.pushLog(`✅ ${effectText}`);
        this.saveRecord();
      } else {
        effectText = `答错啦：${q.explain}`;
        this.pushLog(`❌ ${effectText}`);
      }

      // 答题后恢复游戏运行状态
      this.state.activeQuiz = null;
      if (this.state.pausedBeforeQuiz && this.state.status === 'paused') {
        this.state.status = 'playing';
      }
      this.state.pausedBeforeQuiz = false;

      return { ok: true, correct, effectText, explain: q.explain };
    }

    cleanupDeadEnemies() {
      const alive = [];
      for (const e of this.state.enemies) {
        if (e.hp <= 0) {
          this.state.gold += e.reward;
          this.state.score += e.isBoss ? 300 : 30;
          if (e.isBoss) this.pushLog(`🏆 击败了 ${e.name}！奖励 +${e.reward} 金币！`);
        } else {
          alive.push(e);
        }
      }
      this.state.enemies = alive;
    }

    tick(dt) {
      if (this.state.status !== 'playing') return;
      const stepDt = Math.min(0.25, Math.max(0.01, Number(dt) || 0.05));
      this.state.shots = [];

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
            x: PATH_CELLS[0][0],
            y: PATH_CELLS[0][1],
            slowTimer: 0
          });
          this.state.spawnTimer = next.isBoss ? 1.4 : 0.85;
        }
      }

      // 2. 怪物沿路径移动
      const survivors = [];
      for (const e of this.state.enemies) {
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - stepDt);
        const speedMult = e.slowTimer > 0 ? 0.55 : 1;
        e.progress += e.speed * speedMult * stepDt;
        while (e.progress >= 1 && e.pathIndex < PATH_CELLS.length - 1) {
          e.progress -= 1;
          e.pathIndex += 1;
        }
        if (e.pathIndex >= PATH_CELLS.length - 1) {
          this.state.lives = Math.max(0, this.state.lives - (e.isBoss ? 4 : 1));
          this.pushLog(`⚠️ ${e.name} 突破了终点！剩余生命 ${this.state.lives}`);
        } else {
          const [cx, cy] = PATH_CELLS[e.pathIndex];
          const [nx, ny] = PATH_CELLS[e.pathIndex + 1];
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
        this.pushLog('💔 防线失守，调整炮塔搭配再来一局吧！');
        return;
      }

      // 3. 防御塔开火（受乘除能量、分数倍率、几何射程加成）
      const overdrive = this.state.energy >= 80 ? 1.4 : 1.0;
      if (this.state.energy >= 80) {
        this.state.energy = Math.max(0, this.state.energy - stepDt * 4.5);
      }

      for (const t of this.state.towers) {
        t.cdLeft = Math.max(0, t.cdLeft - stepDt * overdrive);
        if (t.cdLeft > 0) continue;
        const effRange = t.range * this.state.rangeMultiplier;
        let target = null;
        let bestProg = -1;
        for (const e of this.state.enemies) {
          const dist = Math.hypot(e.x - t.col, e.y - t.row);
          if (dist <= effRange && (e.pathIndex + e.progress) > bestProg) {
            bestProg = e.pathIndex + e.progress;
            target = e;
          }
        }
        if (target) {
          let dmg = Math.round(t.damage * this.state.damageMultiplier);
          if (t.typeId === 'tesla' && target.slowTimer > 0) {
            dmg *= 2;
            this.state.bursts++;
            target.slowTimer = 0;
          }
          if (t.typeId === 'laser' && target.hp % 2 === 0) dmg += 12;
          if (target.isBoss && target.shield > 0 && t.typeId === 'tesla') dmg *= 2;
          if (target.shield > 0) {
            const absorb = Math.min(target.shield, dmg);
            target.shield -= absorb;
            dmg -= absorb;
          }
          target.hp -= dmg;
          if (t.slow) target.slowTimer = Math.max(target.slowTimer || 0, 2.2);
          t.cdLeft = t.cooldown;
          this.state.shots.push({ fromX: t.col, fromY: t.row, toX: target.x, toY: target.y, color: TOWER_TYPES[t.typeId].color });
        }
      }

      this.cleanupDeadEnemies();

      // 4. 波次结算
      if (this.state.enemies.length === 0 && this.state.spawnQueue.length === 0) {
        this.record.bestWave = Math.max(this.record.bestWave, this.state.wave);
        this.record.bestScore = Math.max(this.record.bestScore, this.state.score);
        if (this.state.wave >= WAVES.length) {
          this.state.status = 'victory';
          if (!this.state.settled) {
            this.state.settled = true;
            this.record.totalCleared += 1;
            Profile.grantIslandCoins(this.storage, 50, `math-td-win:${this.state.runId}`);
          }
          this.pushLog('🎉 全部 6 波通关成功！你是真正的数学塔防总司令！');
        } else {
          this.state.status = 'ready';
          this.state.gold += 30;
          const choices = ['gold','range','power','life'];
          choices.splice(Math.floor(this.rng() * choices.length), 1);
          this.state.offers = choices;
          this.pushLog(`✅ 第 ${this.state.wave} 波防守成功！奖励 +30 金币，准备迎接下一波！`);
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
        version: 1,
        runId: s.runId || ('mtd-' + Date.now()),
        status: s.status === 'playing' ? 'paused' : s.status,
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
        log: (s.log || []).slice(0, 6),
        settled: Boolean(s.settled)
      };
    }

    restoreSnapshot(snap) {
      if (!snap || typeof snap !== 'object' || !Array.isArray(snap.towers)) {
        return { ok: false, error: '无效数学塔防快照' };
      }
      this.resetRun();
      this.state.runId = String(snap.runId || this.state.runId);
      this.state.status = ['ready', 'paused'].includes(snap.status) ? snap.status : 'paused';
      this.state.gold = Math.max(0, Number(snap.gold) || 0);
      this.state.lives = Math.max(1, Number(snap.lives) || 12);
      this.state.score = Math.max(0, Number(snap.score) || 0);
      this.state.wave = Math.max(0, Math.min(WAVES.length, Number(snap.wave) || 0));
      this.state.offers = Array.isArray(snap.offers) ? snap.offers.slice(0, 3) : [];
      this.state.perks = Array.isArray(snap.perks) ? snap.perks.slice(0, 12) : [];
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
    TOWER_TYPES,
    MATH_MODES,
    WAVES,
    generateMathQuestion,
    MathTDEngine
  };
});
