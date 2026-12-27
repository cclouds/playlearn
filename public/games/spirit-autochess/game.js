/* 精灵自走棋 · 核心规则与自动战斗引擎（零外部依赖） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Data = require('./data.js');
    const Questions = require('../../shared/questions.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Data, Questions, Profile);
  } else {
    root.SpiritAutochessGame = factory(
      root.SpiritAutochessData,
      root.PlayLearnQuestions,
      root.PlayLearnProfile
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Data, Questions, Profile) {
  const SAVE_KEY = 'playlearn-autochess-save-v1';
  const MAX_QUIZ_PER_ROUND = 2;

  function createUnitInstance(unitId, star, uid, items) {
    return {
      uid,
      unitId,
      star: star || 1,
      items: Array.isArray(items) ? items.slice(0, 2) : []
    };
  }

  function shuffleWeathers(rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const list = Data.WEATHERS.map(w => w.id);
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function createInitialState(rng) {
    const state = {
      version: 2,
      round: 1,
      maxRounds: Data.WAVES.length,
      phase: 'prep', // 'prep' | 'battle' | 'victory' | 'gameover'
      gold: 10,
      lives: 5,
      maxLives: 5,
      level: 3, // 可上阵人口数 3..6
      xp: 0,
      nextUid: 10,
      weatherOrder: shuffleWeathers(rng),
      bag: ['power_glove', 'vital_orb'], // 开局送 2 件基础装备，可直接体验穿戴或二合一合成
      board: [
        { uid: 'u1', unitId: 'ch-sprout', star: 1, row: 2, col: 1, items: [] },
        { uid: 'u2', unitId: 'ma-fox', star: 1, row: 3, col: 3, items: [] }
      ],
      bench: [],
      shop: [],
      quizUsedThisRound: 0,
      quiz: null,
      blessingActive: false,
      recentQuestionIds: [],
      battle: null,
      lastResult: null,
      logs: ['欢迎来到精灵自走棋！购买 3 只同名精灵自动进化，背包可合成装备，凑双元素可发动合体技！']
    };
    state.shop = rollShopOffers(state.level, rng);
    return state;
  }

  function rollShopOffers(level, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const pool = Data.UNITS.filter(u => {
      if (level <= 3) return u.cost <= 2;
      return true;
    });
    const offers = [];
    for (let i = 0; i < 4; i++) {
      const picked = pool[Math.floor(rand() * pool.length)];
      offers.push({ unitId: picked.id, sold: false });
    }
    return offers;
  }

  function computeTraitsForUnits(units) {
    const uniqueByUnitId = new Map();
    for (const u of units) {
      if (!uniqueByUnitId.has(u.unitId)) {
        uniqueByUnitId.set(u.unitId, Data.getUnitById(u.unitId));
      }
    }
    const counts = {};
    for (const spec of uniqueByUnitId.values()) {
      counts[spec.element] = (counts[spec.element] || 0) + 1;
      counts[spec.role] = (counts[spec.role] || 0) + 1;
    }

    const active = [];
    const aggregate = {
      hpPct: 0,
      regen: 0,
      crit: 0,
      startMana: 0,
      bonusMana: 0,
      atkPct: 0,
      dmgReduce: 0,
      carryAtkPct: 0
    };

    for (const trait of Object.values(Data.TRAITS)) {
      const count = counts[trait.id] || 0;
      if (count === 0) continue;
      let matchedTier = null;
      for (const tier of trait.tiers) {
        if (count >= tier.count) matchedTier = tier;
      }
      active.push({
        id: trait.id,
        name: trait.name,
        icon: trait.icon,
        count,
        nextCount: trait.tiers[0].count,
        activeTier: matchedTier
      });
      if (matchedTier) {
        for (const [k, v] of Object.entries(matchedTier.bonus)) {
          aggregate[k] = (aggregate[k] || 0) + v;
        }
      }
    }

    active.sort((a, b) => (b.activeTier ? 1 : 0) - (a.activeTier ? 1 : 0) || b.count - a.count);
    return { list: active, aggregate };
  }

  class SpiritAutochessEngine {
    constructor(opts) {
      const options = opts || {};
      this.rng = options.rng || (() => Math.random());
      this.storage = options.storage !== undefined
        ? options.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.state = createInitialState(this.rng);
    }

    addLog(text) {
      this.state.logs.unshift(text);
      if (this.state.logs.length > 24) this.state.logs.length = 24;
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
        // 存档不持久化进行中的战斗帧，刷新回到当前关备战
        const snapshot = {
          ...this.state,
          phase: this.state.phase === 'battle' ? 'prep' : this.state.phase,
          battle: null,
          quiz: null
        };
        this.storage.setItem(this.getSaveKey(), JSON.stringify(snapshot));
        this.lastSaveError = null;
        return { ok: true };
      } catch (err) {
        this.lastSaveError = `保存精灵自走棋进度失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    loadSaved() {
      if (!this.storage) return false;
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.board) || !Array.isArray(parsed.shop)) return false;
        if (!Array.isArray(parsed.weatherOrder) || parsed.weatherOrder.length === 0) {
          parsed.weatherOrder = shuffleWeathers(this.rng);
        }
        if (!Array.isArray(parsed.bag)) parsed.bag = [];
        for (const u of parsed.board) { if (!Array.isArray(u.items)) u.items = []; }
        for (const u of parsed.bench || []) { if (!Array.isArray(u.items)) u.items = []; }
        this.state = parsed;
        if (this.state.phase === 'battle') {
          this.state.phase = 'prep';
          this.state.battle = null;
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    restart() {
      this.state = createInitialState(this.rng);
      this.save();
      return this.state;
    }

    nextUid() {
      this.state.nextUid = (this.state.nextUid || 10) + 1;
      return 'u' + this.state.nextUid;
    }

    getActiveTraits() {
      return computeTraitsForUnits(this.state.board);
    }

    getCurrentWeather() {
      const order = Array.isArray(this.state.weatherOrder) && this.state.weatherOrder.length
        ? this.state.weatherOrder
        : Data.WEATHERS.map(w => w.id);
      const id = order[(this.state.round - 1) % order.length];
      return Data.getWeatherById(id);
    }

    getReadyCombos(units = this.state.board) {
      const elemSet = new Set(units.map(u => Data.getUnitById(u.unitId).element));
      return Data.COMBO_SKILLS.map(combo => ({
        ...combo,
        ready: combo.elements.every(el => elemSet.has(el))
      }));
    }

    // ===== 装备穿戴与合成 =====
    getCraftableRecipes() {
      const counts = {};
      for (const id of this.state.bag || []) {
        counts[id] = (counts[id] || 0) + 1;
      }
      return Data.SPECIAL_RECIPES.map(recipe => {
        const [a, b] = recipe.recipe;
        const canCraft = a === b ? (counts[a] || 0) >= 2 : (counts[a] || 0) >= 1 && (counts[b] || 0) >= 1;
        return { ...recipe, canCraft };
      });
    }

    craftItem(specialItemId) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段合成装备' };
      const spec = Data.getItemById(specialItemId);
      if (!spec || spec.tier !== 'special' || !Array.isArray(spec.recipe)) {
        return { ok: false, reason: '无效的装备配方' };
      }
      const [a, b] = spec.recipe;
      const idxA = this.state.bag.indexOf(a);
      if (idxA < 0) return { ok: false, reason: '缺少合成材料' };
      const idxB = this.state.bag.findIndex((id, idx) => id === b && idx !== idxA);
      if (idxB < 0) return { ok: false, reason: '缺少合成材料' };

      // 先删大下标避免位移
      const hi = Math.max(idxA, idxB);
      const lo = Math.min(idxA, idxB);
      this.state.bag.splice(hi, 1);
      this.state.bag.splice(lo, 1);
      this.state.bag.push(spec.id);
      this.addLog(`⚒️ 合成成功！获得特殊装备「${spec.icon} ${spec.name}」（${spec.desc}）！`);
      this.save();
      return { ok: true, item: spec };
    }

    equipItem(bagIndex, where, indexOrPos) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段穿戴装备' };
      const itemId = this.state.bag[bagIndex];
      const spec = Data.getItemById(itemId);
      if (!spec) return { ok: false, reason: '背包该位置没有装备' };

      const target = where === 'bench'
        ? this.state.bench[indexOrPos]
        : this.state.board.find(u => u.row === indexOrPos.row && u.col === indexOrPos.col);
      if (!target) return { ok: false, reason: '未找到目标精灵' };
      target.items = Array.isArray(target.items) ? target.items : [];
      if (target.items.length >= 2) return { ok: false, reason: '每只精灵最多穿戴 2 件装备' };
      if (spec.tier === 'special' && target.items.includes(spec.id)) {
        return { ok: false, reason: '同一只精灵不能重复穿戴同名特殊装备' };
      }

      this.state.bag.splice(bagIndex, 1);
      target.items.push(spec.id);
      this.addLog(`🎒 ${Data.getDisplayName(target.unitId, target.star)} 装备了「${spec.icon} ${spec.name}」！`);
      this.save();
      return { ok: true, item: spec };
    }

    unequipItem(where, indexOrPos, itemSlotIndex) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段卸下装备' };
      const target = where === 'bench'
        ? this.state.bench[indexOrPos]
        : this.state.board.find(u => u.row === indexOrPos.row && u.col === indexOrPos.col);
      if (!target || !Array.isArray(target.items) || !target.items[itemSlotIndex]) {
        return { ok: false, reason: '该装备栏为空' };
      }
      const [removed] = target.items.splice(itemSlotIndex, 1);
      this.state.bag.push(removed);
      this.save();
      return { ok: true, itemId: removed };
    }

    grantRandomBaseItem() {
      const id = Data.BASE_ITEM_IDS[Math.floor(this.rng() * Data.BASE_ITEM_IDS.length)];
      this.state.bag.push(id);
      return Data.getItemById(id);
    }

    // 检查并执行三合一自动进化（支持 1★→2★→3★ 连环合成）
    checkAutoCombine() {
      let evolvedList = [];
      let combined = true;
      while (combined) {
        combined = false;
        const all = [
          ...this.state.board.map(u => ({ where: 'board', unit: u })),
          ...this.state.bench.map(u => ({ where: 'bench', unit: u }))
        ];
        const groups = new Map();
        for (const entry of all) {
          if (entry.unit.star >= 3) continue;
          const key = `${entry.unit.unitId}::${entry.unit.star}`;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(entry);
        }

        for (const entries of groups.values()) {
          if (entries.length >= 3) {
            // 优先保留棋盘上的那只作为进化主位
            entries.sort((a, b) => (a.where === 'board' ? 0 : 1) - (b.where === 'board' ? 0 : 1));
            const primary = entries[0].unit;
            const toRemove = new Set([entries[1].unit.uid, entries[2].unit.uid]);
            // 合并 3 只精灵身上的装备，最多保留 2 件且不重复同名特殊装，多余退回背包
            const combinedItems = [];
            const overflow = [];
            for (const ent of entries.slice(0, 3)) {
              for (const itemId of ent.unit.items || []) {
                const spec = Data.getItemById(itemId);
                const dupSpecial = spec && spec.tier === 'special' && combinedItems.includes(itemId);
                if (combinedItems.length < 2 && !dupSpecial) {
                  combinedItems.push(itemId);
                } else {
                  overflow.push(itemId);
                }
              }
            }
            primary.items = combinedItems;
            if (overflow.length > 0) this.state.bag.push(...overflow);
            primary.star += 1;
            this.state.board = this.state.board.filter(u => !toRemove.has(u.uid));
            this.state.bench = this.state.bench.filter(u => !toRemove.has(u.uid));
            const evoName = Data.getDisplayName(primary.unitId, primary.star);
            this.addLog(`✨ 三合一进化！「${evoName}」升至 ${primary.star}★！`);
            evolvedList.push({ unitId: primary.unitId, star: primary.star, name: evoName });
            combined = true;
            break;
          }
        }
      }
      return evolvedList;
    }

    buyFromShop(slotIndex) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段购买' };
      const offer = this.state.shop[slotIndex];
      if (!offer || offer.sold) return { ok: false, reason: '该商品已售出' };
      const spec = Data.getUnitById(offer.unitId);
      if (this.state.gold < spec.cost) return { ok: false, reason: '金币不足，可以答题赚金币！' };

      // 即使备战席满，只要场上+备战席已有 2 只同名 1★ 也可直接触发合成
      const sameStar1 = [...this.state.board, ...this.state.bench]
        .filter(u => u.unitId === spec.id && u.star === 1).length;
      if (this.state.bench.length >= Data.BENCH_SIZE && sameStar1 < 2) {
        return { ok: false, reason: '备战席已满，请先上阵或出售多余精灵' };
      }

      this.state.gold -= spec.cost;
      offer.sold = true;
      const unit = createUnitInstance(spec.id, 1, this.nextUid());
      this.state.bench.push(unit);
      const evolved = this.checkAutoCombine();
      this.save();
      return { ok: true, unit, evolved };
    }

    rerollShop(free = false) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段刷新' };
      if (!free && this.state.gold < 2) return { ok: false, reason: '刷新商店需要 2 金币' };
      if (!free) this.state.gold -= 2;
      this.state.shop = rollShopOffers(this.state.level, this.rng);
      this.save();
      return { ok: true };
    }

    buyXp(freeAmount = 0) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段升级' };
      if (this.state.level >= Data.MAX_LEVEL) return { ok: false, reason: '人口已达上限（6 人口）' };
      if (freeAmount <= 0) {
        if (this.state.gold < 4) return { ok: false, reason: '购买经验需要 4 金币' };
        this.state.gold -= 4;
        this.state.xp += 2;
      } else {
        this.state.xp += freeAmount;
      }
      let leveledUp = false;
      while (this.state.level < Data.MAX_LEVEL && this.state.xp >= Data.XP_PER_LEVEL[this.state.level]) {
        this.state.xp -= Data.XP_PER_LEVEL[this.state.level];
        this.state.level += 1;
        leveledUp = true;
        this.addLog(`⬆️ 队伍升级！现在可上阵 ${this.state.level} 只精灵！`);
      }
      this.save();
      return { ok: true, leveledUp, level: this.state.level };
    }

    deployFromBench(benchIndex, row, col) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段布阵' };
      if (row < 2 || row >= Data.BOARD_ROWS || col < 0 || col >= Data.BOARD_COLS) {
        return { ok: false, reason: '只能部署在下方己方阵地' };
      }
      const unit = this.state.bench[benchIndex];
      if (!unit) return { ok: false, reason: '备战席该位置没有精灵' };

      const occupantIdx = this.state.board.findIndex(u => u.row === row && u.col === col);
      if (occupantIdx >= 0) {
        // 交换位置
        const occupant = this.state.board[occupantIdx];
        this.state.bench[benchIndex] = createUnitInstance(occupant.unitId, occupant.star, occupant.uid, occupant.items);
        this.state.board[occupantIdx] = { ...unit, row, col };
      } else {
        if (this.state.board.length >= this.state.level) {
          return { ok: false, reason: `当前最多上阵 ${this.state.level} 只精灵，请先升人口或换位` };
        }
        this.state.bench.splice(benchIndex, 1);
        this.state.board.push({ ...unit, row, col });
      }
      this.save();
      return { ok: true };
    }

    moveOnBoard(fromRow, fromCol, toRow, toCol) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段布阵' };
      if (toRow < 2 || toRow >= Data.BOARD_ROWS || toCol < 0 || toCol >= Data.BOARD_COLS) {
        return { ok: false, reason: '只能移动到下方己方阵地' };
      }
      const fromUnit = this.state.board.find(u => u.row === fromRow && u.col === fromCol);
      if (!fromUnit) return { ok: false, reason: '原位置没有精灵' };
      const toUnit = this.state.board.find(u => u.row === toRow && u.col === toCol);
      if (toUnit) {
        toUnit.row = fromRow;
        toUnit.col = fromCol;
      }
      fromUnit.row = toRow;
      fromUnit.col = toCol;
      this.save();
      return { ok: true };
    }

    recallToBench(row, col) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段下阵' };
      const idx = this.state.board.findIndex(u => u.row === row && u.col === col);
      if (idx < 0) return { ok: false, reason: '该格没有己方精灵' };
      if (this.state.bench.length >= Data.BENCH_SIZE) return { ok: false, reason: '备战席已满' };
      const [unit] = this.state.board.splice(idx, 1);
      this.state.bench.push(createUnitInstance(unit.unitId, unit.star, unit.uid, unit.items));
      this.save();
      return { ok: true };
    }

    sellUnit(where, indexOrPos) {
      if (this.state.phase !== 'prep') return { ok: false, reason: '只能在备战阶段出售' };
      let removed = null;
      if (where === 'bench') {
        if (indexOrPos < 0 || indexOrPos >= this.state.bench.length) return { ok: false, reason: '无效位置' };
        [removed] = this.state.bench.splice(indexOrPos, 1);
      } else {
        const idx = this.state.board.findIndex(u => u.row === indexOrPos.row && u.col === indexOrPos.col);
        if (idx < 0) return { ok: false, reason: '该格没有精灵' };
        [removed] = this.state.board.splice(idx, 1);
      }
      // 出售时自动退回身上装备到背包
      if (Array.isArray(removed.items) && removed.items.length > 0) {
        this.state.bag.push(...removed.items);
      }
      const spec = Data.getUnitById(removed.unitId);
      const refund = removed.star === 1 ? spec.cost : removed.star === 2 ? spec.cost * 3 - 1 : spec.cost * 7;
      this.state.gold += Math.max(1, refund);
      this.addLog(`💰 出售了 ${Data.getDisplayName(removed.unitId, removed.star)}，获得 +${Math.max(1, refund)} 金币。`);
      this.save();
      return { ok: true, refund: Math.max(1, refund) };
    }

    // ===== 知识补给答题 =====
    canStartQuiz() {
      return this.state.phase === 'prep' && !this.state.quiz && this.state.quizUsedThisRound < MAX_QUIZ_PER_ROUND;
    }

    startQuiz(rewardKind, subject) {
      if (!this.canStartQuiz()) return { ok: false, reason: '本回合知识补给次数已用完' };
      const reward = Data.QUIZ_REWARDS[rewardKind] || Data.QUIZ_REWARDS.gold;
      const subjects = ['chinese', 'math', 'english', 'science'];
      const chosenSubject = subjects.includes(subject)
        ? subject
        : subjects[Math.floor(this.rng() * subjects.length)];

      const enabledPacks = Profile && this.storage ? Profile.getEnabledPacks(this.storage) : undefined;
      const customQuestions = Profile && this.storage ? Profile.getCustomQuestions(this.storage) : [];
      const wrongQueue = Profile && this.storage
        ? (Profile.getDueWrongPool ? Profile.getDueWrongPool(this.storage, chosenSubject) : Profile.getWrongPool(this.storage, chosenSubject))
        : [];

      const adaptiveLevel = Profile && this.storage && typeof Profile.getAdaptiveDifficulty === 'function'
        ? Profile.getAdaptiveDifficulty(this.storage, chosenSubject).level
        : undefined;
      const q = Questions.pickQuestion(chosenSubject, {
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

      this.state.quiz = {
        rewardKind: reward.id,
        rewardName: reward.name,
        subject: chosenSubject,
        question: q
      };
      return { ok: true, quiz: this.state.quiz };
    }

    cancelQuiz() {
      this.state.quiz = null;
    }

    submitQuizAnswer(optionIndex, opts) {
      if (!this.state.quiz) return null;
      const { rewardKind, question: q } = this.state.quiz;
      this.state.quiz = null;
      this.state.quizUsedThisRound += 1;

      const correct = optionIndex === q.answer;
      if (Profile && this.storage) {
        const payload = {
          question: q,
          isCorrect: correct,
          game: 'spirit-autochess'
        };
        if (opts && Number.isFinite(Number(opts.responseMs)) && Number(opts.responseMs) > 0) {
          payload.responseMs = Number(opts.responseMs);
        }
        Profile.recordAnswer(this.storage, payload);
      }

      let rewardText = '';
      if (correct) {
        if (rewardKind === 'gold') {
          this.state.gold += 5;
          rewardText = '答对啦！获得 +5 金币 🪙';
        } else if (rewardKind === 'reroll') {
          this.state.shop = rollShopOffers(this.state.level, this.rng);
          this.buyXp(2);
          rewardText = '答对啦！已免费刷新商店并获得 +2 经验 🔄';
        } else {
          this.state.blessingActive = true;
          const drop = this.grantRandomBaseItem();
          rewardText = `答对啦！激活战前祝福并获得装备「${drop.icon} ${drop.name}」✨`;
        }
        this.addLog(`✅ ${rewardText}`);
      } else {
        rewardText = `正确答案是「${q.options[q.answer]}」`;
        this.addLog(`💡 ${rewardText} · 已加入共享错题本`);
      }

      this.save();
      return { correct, rewardText, explain: q.explain, answerText: q.options[q.answer] };
    }

    // ===== 自动战斗 =====
    buildFighter(unit, team, traitAgg, blessing, weatherId) {
      const spec = Data.getUnitById(unit.unitId);
      const base = Data.getScaledStats(unit.unitId, unit.star);

      // 汇总穿戴装备加成
      const eq = { hp: 0, atk: 0, shield: 0, startMana: 0, bonusMana: 0, crit: 0, dmgReduce: 0, lifesteal: 0, reflect: 0, skillPct: 0, regen: 0 };
      for (const itemId of unit.items || []) {
        const item = Data.getItemById(itemId);
        if (!item || !item.bonus) continue;
        for (const [k, v] of Object.entries(item.bonus)) {
          eq[k] = (eq[k] || 0) + v;
        }
      }

      const sunnyBoost = weatherId === 'sunny' && spec.element === 'science' ? 0.15 : 0;
      const stormMana = weatherId === 'storm' && spec.element === 'math' ? 20 : 0;
      const rainMana = weatherId === 'rain' && spec.element === 'english' ? 8 : 0;
      const dewRegen = weatherId === 'dew' && spec.element === 'chinese' ? 5 : 0;
      const sandReduce = weatherId === 'sand' && spec.role === 'tank' ? 0.1 : 0;

      const hpMult = 1 + (traitAgg.hpPct || 0);
      const atkMult = 1 + (traitAgg.atkPct || 0) +
        (spec.role === 'carry' ? (traitAgg.carryAtkPct || 0) : 0) +
        sunnyBoost +
        (blessing ? 0.2 : 0);

      const maxHp = Math.round(base.maxHp * hpMult) + eq.hp;
      return {
        uid: unit.uid,
        team, // 'ally' | 'enemy'
        unitId: unit.unitId,
        name: Data.getDisplayName(unit.unitId, unit.star),
        icon: spec.icon,
        element: spec.element,
        role: spec.role,
        star: unit.star,
        items: (unit.items || []).slice(),
        row: unit.row,
        col: unit.col,
        maxHp,
        hp: maxHp,
        shield: (blessing ? 20 : 0) + eq.shield,
        atk: Math.round(base.atk * atkMult) + eq.atk,
        range: base.range,
        mana: Math.min(base.maxMana, (traitAgg.startMana || 0) + stormMana + eq.startMana),
        maxMana: base.maxMana,
        bonusMana: (traitAgg.bonusMana || 0) + rainMana + eq.bonusMana,
        crit: (traitAgg.crit || 0) + eq.crit,
        dmgReduce: Math.min(0.6, (traitAgg.dmgReduce || 0) + sandReduce + eq.dmgReduce),
        lifesteal: eq.lifesteal,
        reflect: eq.reflect,
        skillPct: eq.skillPct,
        regen: (traitAgg.regen || 0) + dewRegen + eq.regen,
        alive: true
      };
    }

    startBattle() {
      if (this.state.phase !== 'prep') return { ok: false, reason: '当前不在备战阶段' };
      if (this.state.board.length === 0) return { ok: false, reason: '请至少放 1 只精灵到棋盘上！' };

      const wave = Data.WAVES[Math.min(this.state.round - 1, Data.WAVES.length - 1)];
      const weather = this.getCurrentWeather();
      const allyTraits = this.getActiveTraits();
      const enemyRaw = wave.enemies.map((e, i) => ({
        uid: `e-${this.state.round}-${i}`,
        unitId: e.unitId,
        star: e.star,
        row: e.row,
        col: e.col,
        items: []
      }));
      const enemyTraits = computeTraitsForUnits(enemyRaw);

      const fighters = [
        ...this.state.board.map(u => this.buildFighter(u, 'ally', allyTraits.aggregate, this.state.blessingActive, weather.id)),
        ...enemyRaw.map(u => this.buildFighter(u, 'enemy', enemyTraits.aggregate, false, weather.id))
      ];

      this.state.phase = 'battle';
      this.state.quiz = null;
      this.state.lastResult = null;
      this.state.battlePaused = false;
      this.state.battle = {
        tick: 0,
        waveTitle: wave.title,
        weather,
        triggeredCombos: [],
        allyAgg: allyTraits.aggregate,
        enemyAgg: enemyTraits.aggregate,
        fighters,
        events: []
      };
      this.addLog(`⚔️ 第 ${this.state.round} 关「${wave.title}」开战（天气：${weather.icon} ${weather.name}）！`);
      return { ok: true, battle: this.state.battle };
    }

    triggerReadyCombos(b, events) {
      const livingAllies = b.fighters.filter(f => f.alive && f.team === 'ally');
      const livingEnemies = b.fighters.filter(f => f.alive && f.team === 'enemy');
      if (livingAllies.length < 2 || livingEnemies.length === 0) return;

      const elemSet = new Set(livingAllies.map(f => f.element));
      for (const combo of Data.COMBO_SKILLS) {
        if (b.triggeredCombos.includes(combo.id)) continue;
        if (b.tick < combo.triggerTick) continue;
        if (!combo.elements.every(el => elemSet.has(el))) continue;

        b.triggeredCombos.push(combo.id);
        this.addLog(`💥 发动合体技「${combo.icon} ${combo.name}」！`);

        if (combo.id === 'combo-dew-tide') {
          for (const a of livingAllies) {
            a.shield += 45;
            a.mana = Math.min(a.maxMana, a.mana + 20);
            events.push({ type: 'combo', actorUid: a.uid, targetUid: a.uid, text: `${combo.icon} +45盾/+20蓝` });
          }
        } else if (combo.id === 'combo-storm-tide') {
          const targets = livingEnemies.slice(0, 3);
          for (const t of targets) {
            const dmg = this.applyFlatDamage(t, 52);
            t.mana = Math.max(0, t.mana - 15);
            events.push({ type: 'combo', actorUid: livingAllies[0].uid, targetUid: t.uid, text: `${combo.icon} ${combo.name} -${dmg}` });
          }
        } else if (combo.id === 'combo-flame-forest') {
          for (const t of livingEnemies) {
            const dmg = this.applyFlatDamage(t, 38);
            events.push({ type: 'combo', actorUid: livingAllies[0].uid, targetUid: t.uid, text: `${combo.icon} -${dmg}` });
          }
          for (const a of livingAllies) {
            const heal = Math.round(a.maxHp * 0.15);
            a.hp = Math.min(a.maxHp, a.hp + heal);
            events.push({ type: 'heal', actorUid: a.uid, targetUid: a.uid, text: `+${heal}` });
          }
        } else if (combo.id === 'combo-thunder-core') {
          const boss = livingEnemies.slice().sort((x, y) => y.hp - x.hp)[0];
          if (boss) {
            const dmg = this.applyFlatDamage(boss, 95);
            events.push({ type: 'combo', actorUid: livingAllies[0].uid, targetUid: boss.uid, text: `${combo.icon} ${combo.name} -${dmg}` });
          }
        }
      }
    }

    applyFlatDamage(target, rawDmg) {
      const dmg = Math.max(6, Math.round(rawDmg * (1 - (target.dmgReduce || 0))));
      let remain = dmg;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, remain);
        target.shield -= absorbed;
        remain -= absorbed;
      }
      target.hp = Math.max(0, target.hp - remain);
      if (target.hp === 0) target.alive = false;
      return dmg;
    }

    pauseBattle() {
      if (this.state.phase !== 'battle' || this.state.battlePaused) return { ok: false };
      this.state.battlePaused = true;
      return { ok: true, paused: true };
    }

    resumeBattle() {
      if (this.state.phase !== 'battle' || !this.state.battlePaused) return { ok: false };
      this.state.battlePaused = false;
      return { ok: true, paused: false };
    }

    toggleBattlePause() {
      return this.state.battlePaused ? this.resumeBattle() : this.pauseBattle();
    }

    stepBattle() {
      if (this.state.phase !== 'battle' || !this.state.battle || this.state.battlePaused) return null;
      const b = this.state.battle;
      b.tick += 1;
      const events = [];

      // 触发双人合体技
      this.triggerReadyCombos(b, events);

      const living = b.fighters.filter(f => f.alive);
      // 羁绊/天气/装备每拍回血
      for (const f of living) {
        if (f.regen > 0 && f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + f.regen);
        }
      }

      for (const actor of living) {
        if (!actor.alive) continue;
        const enemies = b.fighters.filter(f => f.alive && f.team !== actor.team);
        const allies = b.fighters.filter(f => f.alive && f.team === actor.team);
        if (enemies.length === 0) break;

        // 找最近敌人
        enemies.sort((a, c) =>
          (Math.abs(a.row - actor.row) + Math.abs(a.col - actor.col)) -
          (Math.abs(c.row - actor.row) + Math.abs(c.col - actor.col))
        );
        const target = enemies[0];
        const dist = Math.abs(target.row - actor.row) + Math.abs(target.col - actor.col);

        // 满蓝释放技能
        if (actor.mana >= actor.maxMana) {
          actor.mana = 0;
          const spec = Data.getUnitById(actor.unitId);
          const sk = spec.skill;
          const skillAmp = 1 + (actor.skillPct || 0);
          if (sk.kind === 'shield') {
            const val = Math.round(sk.value * (actor.star >= 3 ? 2.2 : actor.star === 2 ? 1.5 : 1) * skillAmp);
            actor.shield += val;
            events.push({ type: 'skill', actorUid: actor.uid, targetUid: actor.uid, text: `${sk.name} +${val}盾` });
          } else if (sk.kind === 'heal') {
            const val = Math.round(sk.value * (actor.star >= 3 ? 2.2 : actor.star === 2 ? 1.5 : 1) * skillAmp);
            const wounded = allies.slice().sort((x, y) => (x.hp / x.maxHp) - (y.hp / y.maxHp)).slice(0, 2);
            for (const w of wounded) {
              w.hp = Math.min(w.maxHp, w.hp + val);
              events.push({ type: 'heal', actorUid: actor.uid, targetUid: w.uid, text: `+${val}` });
            }
          } else if (sk.kind === 'aoe') {
            const targets = enemies.slice(0, 3);
            for (const t of targets) {
              const dmg = this.applyDamage(actor, t, actor.atk * sk.mult * skillAmp, false);
              events.push({ type: 'skill', actorUid: actor.uid, targetUid: t.uid, text: `${sk.name} -${dmg}` });
            }
          } else {
            const dmg = this.applyDamage(actor, target, actor.atk * (sk.mult || 2) * skillAmp, false);
            events.push({ type: 'skill', actorUid: actor.uid, targetUid: target.uid, text: `${sk.name} -${dmg}` });
          }
          continue;
        }

        // 在射程内普攻
        if (dist <= actor.range) {
          const dmg = this.applyDamage(actor, target, actor.atk, true);
          actor.mana = Math.min(actor.maxMana, actor.mana + 20 + (actor.bonusMana || 0));
          events.push({ type: 'attack', actorUid: actor.uid, targetUid: target.uid, text: `-${dmg}` });
        } else {
          // 向目标移动 1 格（避免撞到已有单位）
          const occupied = new Set(b.fighters.filter(f => f.alive).map(f => `${f.row},${f.col}`));
          const dr = Math.sign(target.row - actor.row);
          const dc = Math.sign(target.col - actor.col);
          const candidates = [];
          if (Math.abs(target.row - actor.row) >= Math.abs(target.col - actor.col)) {
            if (dr) candidates.push([actor.row + dr, actor.col]);
            if (dc) candidates.push([actor.row, actor.col + dc]);
          } else {
            if (dc) candidates.push([actor.row, actor.col + dc]);
            if (dr) candidates.push([actor.row + dr, actor.col]);
          }
          for (const [nr, nc] of candidates) {
            if (nr >= 0 && nr < Data.BOARD_ROWS && nc >= 0 && nc < Data.BOARD_COLS && !occupied.has(`${nr},${nc}`)) {
              actor.row = nr;
              actor.col = nc;
              break;
            }
          }
        }
      }

      b.events = events;
      const alliesLeft = b.fighters.filter(f => f.alive && f.team === 'ally').length;
      const enemiesLeft = b.fighters.filter(f => f.alive && f.team === 'enemy').length;

      if (enemiesLeft === 0 || alliesLeft === 0 || b.tick >= 60) {
        const won = enemiesLeft === 0 && alliesLeft > 0;
        return this.finishBattle(won);
      }
      return { finished: false, events, tick: b.tick };
    }

    applyDamage(actor, target, rawDamage, isBasicAttack) {
      let dmg = rawDamage;
      // 属性克制 +20%
      if (Data.ELEMENTS[actor.element]?.beats === target.element) {
        dmg *= 1.2;
      }
      // 暴击（雷鸣羁绊 + 暴击之眼）
      if (actor.crit > 0 && this.rng() < actor.crit) {
        dmg *= 1.6;
      }
      // 减伤（铁壁羁绊 + 沙暴 + 甲壳/圣盾）
      if (target.dmgReduce > 0) {
        dmg *= (1 - target.dmgReduce);
      }
      const finalDmg = Math.max(4, Math.round(dmg));
      let remain = finalDmg;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, remain);
        target.shield -= absorbed;
        remain -= absorbed;
      }
      target.hp = Math.max(0, target.hp - remain);
      target.mana = Math.min(target.maxMana, target.mana + 8);
      if (target.hp === 0) target.alive = false;

      // 普攻吸血与反伤
      if (isBasicAttack && actor.alive) {
        if (actor.lifesteal > 0 && actor.hp < actor.maxHp) {
          actor.hp = Math.min(actor.maxHp, actor.hp + Math.max(2, Math.round(finalDmg * actor.lifesteal)));
        }
        if (target.reflect > 0) {
          const refDmg = Math.max(2, Math.round(finalDmg * target.reflect));
          actor.hp = Math.max(1, actor.hp - refDmg);
        }
      }
      return finalDmg;
    }

    finishBattle(won) {
      const wave = Data.WAVES[Math.min(this.state.round - 1, Data.WAVES.length - 1)];
      this.state.blessingActive = false;
      this.state.quizUsedThisRound = 0;

      if (won) {
        const interest = Math.min(3, Math.floor(this.state.gold / 10));
        const earned = wave.reward + interest;
        this.state.gold += earned;
        const drop1 = this.grantRandomBaseItem();
        const drop2 = wave.boss ? this.grantRandomBaseItem() : null;
        const dropText = drop2 ? `${drop1.icon}${drop1.name}、${drop2.icon}${drop2.name}` : `${drop1.icon}${drop1.name}`;
        if (this.state.round >= this.state.maxRounds) {
          this.state.phase = 'victory';
          this.state.lastResult = {
            won: true,
            title: '🏆 恭喜通关星庭 10 关！',
            desc: '你们的精灵战队配合默契，获得了最终冠军！'
          };
          this.addLog('🏆 恭喜击败星庭领主，通关精灵自走棋！');
        } else {
          this.state.round += 1;
          this.state.phase = 'prep';
          this.state.shop = rollShopOffers(this.state.level, this.rng);
          this.state.lastResult = {
            won: true,
            title: `🎉 胜利！+${earned} 金币 · 掉落装备 ${dropText}`,
            desc: `已进入第 ${this.state.round} 关备战，商店已自动刷新。`
          };
          this.addLog(`🎉 击败「${wave.title}」，+${earned} 金币，掉落 ${dropText}！`);
        }
      } else {
        this.state.lives = Math.max(0, this.state.lives - 1);
        this.state.gold += 5;
        if (this.state.lives === 0) {
          this.state.phase = 'gameover';
          this.state.lastResult = {
            won: false,
            title: '💫 本局挑战结束',
            desc: `最终到达第 ${this.state.round} 关，整理思路再来一局吧！`
          };
          this.addLog(`💫 生命归零，止步第 ${this.state.round} 关。`);
        } else {
          this.state.phase = 'prep';
          this.state.shop = rollShopOffers(this.state.level, this.rng);
          this.state.lastResult = {
            won: false,
            title: `🛡️ 本关失利（剩余 ❤️ ${this.state.lives}），发放补助 +5 金币`,
            desc: '可以调整站位、凑羁绊或答题赢祝福后再挑战本关！'
          };
          this.addLog(`🛡️ 第 ${this.state.round} 关惜败，剩余生命 ${this.state.lives}，补助 +5 金币。`);
        }
      }

      this.state.battle = null;
      this.save();
      return { finished: true, won, result: this.state.lastResult };
    }
  }

  return {
    SAVE_KEY,
    MAX_QUIZ_PER_ROUND,
    SpiritAutochessEngine,
    computeTraitsForUnits
  };
});
