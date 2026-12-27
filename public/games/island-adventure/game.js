/* 精灵岛冒险 · 三年级全科亲子版 — 核心规则引擎 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Data = require('./data.js');
    const Questions = require('../../shared/questions.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Data, Questions, Profile);
  } else {
    root.IslandAdventureGame = factory(root.IslandAdventureData, root.PlayLearnQuestions, root.PlayLearnProfile);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Data, Questions, Profile) {
  const SAVE_KEY = 'playlearn-island-save-v1';
  const CUSTOM_Q_KEY = 'island-adventure-custom-questions-v1';
  const MAX_ROUNDS = 12;
  const EVO_LEVEL = 3;

  function repairSavedMath(q) {
    const match = q?.id.match(/^ma-dyn-add-(\d+)-(\d+)$/);
    if (!match) return;
    const a = Number(match[1]);
    const b = Number(match[2]);
    if (a < b) {
      q.id = `ma-dyn-add-${b}-${a}`;
      q.prompt = `算一算：${b} - ${a} = ?`;
      q.explain = `${b} - ${a} = ${b - a}，可以用加法验算。`;
      q.options = [b - a, b - a + 1, b - a + 10, b - a + 100].map(String);
      q.answer = 0;
    } else if (a - b === 1) {
      q.options = q.options.map((value, i) => i !== q.answer && value === '1' ? '2' : value);
    }
  }

  function createPlayer(id, name, role, color, avatar) {
    return {
      id,
      name,
      role, // 'child' | 'parent'
      color,
      avatar,
      pos: 0,
      coins: 120,
      balls: 5,
      superBalls: 1,
      hints: 2,
      streak: 0,
      bestStreak: 0,
      correctCount: 0,
      wrongCount: 0,
      activeMonsterId: id === 0 ? 'ma-01' : 'ch-01', // 初始伙伴
      monsters: id === 0
        ? [{ id: 'ma-01', level: 1, exp: 0, evolved: false }]
        : [{ id: 'ch-01', level: 1, exp: 0, evolved: false }]
    };
  }

  function createInitialState(opts) {
    const options = opts || {};
    const mode = options.mode === 'solo' ? 'solo' : 'coop';
    const childName = (options.childName || '小训练家').trim() || '小训练家';
    const parentName = (options.parentName || '家长搭档').trim() || '家长搭档';
    const players = mode === 'coop'
      ? [
          createPlayer(0, childName, 'child', '#e85d3f', '🧢'),
          createPlayer(1, parentName, 'parent', '#2374ab', '🎒')
        ]
      : [
          createPlayer(0, childName, 'child', '#e85d3f', '🧢')
        ];

    return {
      version: 1,
      mode,
      players,
      round: 1,
      maxRounds: MAX_ROUNDS,
      currentPlayerIndex: 0,
      phase: 'roll', // 'roll' | 'encounter' | 'shop' | 'end' | 'gameover'
      lastRoll: 1,
      badges: [], // ['chinese', 'math', 'english', 'science']
      discoveredIds: mode === 'coop' ? ['ma-01', 'ch-01'] : ['ma-01'],
      stats: {
        chinese: { correct: 0, total: 0 },
        math: { correct: 0, total: 0 },
        english: { correct: 0, total: 0 },
        science: { correct: 0, total: 0 }
      },
      wrongPool: [], // [{ ...question, wrongCount, rightStreak }]
      learning: { child: {}, parent: {} },
      recentQuestionIds: [],
      encounter: null,
      lastFeedback: null,
      logs: [
        mode === 'coop'
          ? `欢迎来到精灵岛！${childName} 与 ${parentName} 组队出发，一起收服四科精灵、赢取 4 枚学堂徽章！`
          : `欢迎来到精灵岛！${childName} 独自踏上三年级全科冒险！`
      ],
      freePlay: false
    };
  }

  class GameEngine {
    constructor(opts) {
      const options = opts || {};
      this.rng = options.rng || (() => Math.random());
      this.storage = options.storage !== undefined
        ? options.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.customQuestions = this.loadCustomQuestions();
      this.state = createInitialState(options);
    }

    getCurrentPlayer() {
      return this.state.players[this.state.currentPlayerIndex];
    }

    addLog(text) {
      this.state.logs.unshift(text);
      if (this.state.logs.length > 30) {
        this.state.logs.length = 30;
      }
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
        this.lastSaveError = `保存精灵岛进度失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    loadSaved() {
      if (!this.storage) return false;
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.players) || parsed.players.length === 0) return false;
        parsed.learning ??= { child: {}, parent: {} };
        for (const item of parsed.wrongPool) {
          item.role ??= 'child';
          repairSavedMath(item);
        }
        const encounter = parsed.encounter;
        if (encounter && !encounter.resolved) {
          const previous = encounter.question.id;
          repairSavedMath(encounter.question);
          if (previous !== encounter.question.id) {
            encounter.eliminatedOptions = [];
            parsed.lastFeedback = null;
          }
        }
        this.state = parsed;
        return true;
      } catch (_) {
        return false;
      }
    }

    clearSave() {
      if (!this.storage) return;
      try {
        this.storage.removeItem(this.getSaveKey());
      } catch (_) {}
    }

    loadCustomQuestions() {
      if (!this.storage) return [];
      if (Profile) {
        return Profile.getCustomQuestions(this.storage);
      }
      try {
        const raw = this.storage.getItem(CUSTOM_Q_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    addCustomQuestion(q) {
      const item = {
        id: 'custom-' + Date.now() + '-' + Math.floor(this.rng() * 1000),
        subject: Data.SUBJECTS[q.subject] ? q.subject : 'math',
        tag: (q.tag || '家长出题').trim(),
        prompt: String(q.prompt || '').trim(),
        options: (q.options || []).map(s => String(s).trim()).filter(Boolean),
        answer: 0,
        explain: String(q.explain || '家长自定义巩固题，答对真棒！').trim(),
        speakText: q.speakText ? String(q.speakText).trim() : undefined
      };
      if (!item.prompt || item.options.length < 2) {
        return { ok: false, error: '题目和至少两个选项不能为空' };
      }
      if (new Set(item.options).size !== item.options.length) {
        return { ok: false, error: '正确答案和干扰项不能重复' };
      }
      if (Profile && this.storage) {
        const res = Profile.addCustomQuestion(this.storage, item, this.rng);
        if (!res.ok) return res;
        this.customQuestions = Profile.getCustomQuestions(this.storage);
        return { ok: true, question: res.question };
      }
      this.customQuestions.push(item);
      if (this.storage) {
        try {
          this.storage.setItem(CUSTOM_Q_KEY, JSON.stringify(this.customQuestions));
        } catch (_) {}
      }
      return { ok: true, question: item };
    }

    removeCustomQuestion(id) {
      if (Profile && this.storage) {
        Profile.removeCustomQuestion(this.storage, id);
        this.customQuestions = Profile.getCustomQuestions(this.storage);
        return;
      }
      this.customQuestions = this.customQuestions.filter(q => q.id !== id);
      if (this.storage) {
        try {
          this.storage.setItem(CUSTOM_Q_KEY, JSON.stringify(this.customQuestions));
        } catch (_) {}
      }
    }

    restart(opts) {
      const options = opts || {};
      const prevMode = this.state ? this.state.mode : 'coop';
      const prevChild = this.state && this.state.players[0] ? this.state.players[0].name : '小训练家';
      const prevParent = this.state && this.state.players[1] ? this.state.players[1].name : '家长搭档';
      const keepWrong = options.keepWrong !== false;
      const savedWrong = keepWrong && this.state ? this.state.wrongPool.slice() : [];

      const learning = this.state.learning;
      this.state = createInitialState({
        mode: options.mode || prevMode,
        childName: options.childName || prevChild,
        parentName: options.parentName || prevParent
      });
      this.state.wrongPool = savedWrong;
      if (keepWrong) this.state.learning = learning;
      this.save();
      return this.state;
    }

    setActiveMonster(playerIndex, monsterId) {
      const p = this.state.players[playerIndex];
      if (!p) return false;
      if (!p.monsters.some(m => m.id === monsterId)) return false;
      p.activeMonsterId = monsterId;
      this.save();
      return true;
    }

    grantExpToActive(player, amount) {
      let entry = player.monsters.find(m => m.id === player.activeMonsterId);
      if (!entry && player.monsters.length > 0) {
        entry = player.monsters[0];
        player.activeMonsterId = entry.id;
      }
      if (!entry) return { leveledUp: false, evolved: false };

      entry.exp += amount;
      let leveledUp = false;
      let evolved = false;
      while (entry.exp >= 2) {
        entry.exp -= 2;
        entry.level += 1;
        leveledUp = true;
        if (entry.level >= EVO_LEVEL && !entry.evolved) {
          entry.evolved = true;
          evolved = true;
        }
      }
      return { leveledUp, evolved, entry, spec: Data.getMonsterById(entry.id) };
    }

    awardMonster(player, monsterId) {
      const spec = Data.getMonsterById(monsterId);
      if (!this.state.discoveredIds.includes(monsterId)) {
        this.state.discoveredIds.push(monsterId);
      }
      const existing = player.monsters.find(m => m.id === monsterId);
      if (existing) {
        existing.exp += 2;
        let evolved = false;
        while (existing.exp >= 2) {
          existing.exp -= 2;
          existing.level += 1;
          if (existing.level >= EVO_LEVEL && !existing.evolved) {
            existing.evolved = true;
            evolved = true;
          }
        }
        return { isNew: false, evolved, entry: existing, spec };
      }
      const entry = { id: monsterId, level: 1, exp: 0, evolved: false };
      player.monsters.push(entry);
      return { isNew: true, evolved: false, entry, spec };
    }

    rollDice() {
      if (this.state.phase !== 'roll') return null;
      const p = this.getCurrentPlayer();
      const steps = 1 + Math.floor(this.rng() * 6);
      this.state.lastRoll = steps;
      this.state.lastFeedback = null;

      const oldPos = p.pos;
      const newPos = (oldPos + steps) % Data.BOARD_TILES.length;
      const passedStart = oldPos + steps >= Data.BOARD_TILES.length;
      p.pos = newPos;

      if (passedStart && newPos !== 0) {
        p.coins += 100;
        p.balls += 1;
        this.addLog(`${p.name} 掷出 ${steps} 点，经过精灵学院领到 +100 金币、+1 星晶！`);
      }

      const tile = Data.BOARD_TILES[newPos];
      this.resolveTile(tile, steps);
      this.save();
      return { steps, tile };
    }

    resolveTile(tile, steps) {
      const p = this.getCurrentPlayer();
      if (tile.type === 'start') {
        p.coins += 100;
        p.balls += 1;
        this.addLog(`${p.name} 掷出 ${steps} 点回到精灵学院，获得 +100 金币与 +1 星晶！`);
        this.state.phase = 'end';
        return;
      }

      if (tile.type === 'center') {
        p.hints += 1;
        p.balls += 1;
        this.addLog(`${p.name} 来到岛屿驿站休息，获得 +1 提示卡和 +1 星晶！`);
        this.state.phase = 'end';
        return;
      }

      if (tile.type === 'shop') {
        this.addLog(`${p.name} 走进了精灵商店，可以挑选冒险道具。`);
        this.state.phase = 'shop';
        return;
      }

      if (tile.type === 'event') {
        const ev = Data.EVENTS[Math.floor(this.rng() * Data.EVENTS.length)];
        this.applyEvent(ev, steps);
        return;
      }

      if (tile.type === 'wild') {
        const monster = Data.getMonsterById(tile.monsterId);
        this.startEncounter({
          kind: 'wild',
          subject: tile.subject,
          monsterId: monster.id,
          title: `野生 ${monster.name} 出现了！`,
          hp: monster.hp,
          maxHp: monster.hp,
          rewardCoins: monster.reward
        });
        this.addLog(`${p.name} 掷出 ${steps} 点来到「${tile.name}」，遇见了 ${monster.name}！`);
        return;
      }

      if (tile.type === 'gym') {
        const subj = Data.SUBJECTS[tile.subject];
        const alreadyHas = this.state.badges.includes(tile.subject);
        this.startEncounter({
          kind: 'gym',
          subject: tile.subject,
          monsterId: Data.MONSTERS.find(m => m.subject === tile.subject && m.rarity === 'epic').id,
          title: alreadyHas ? `${tile.name} 切磋赛` : `挑战 ${tile.name}（争夺${subj.badgeName}）`,
          hp: 2,
          maxHp: 2,
          rewardCoins: 150
        });
        this.addLog(`${p.name} 掷出 ${steps} 点来到「${tile.name}」，开启学堂挑战！`);
      }
    }

    applyEvent(ev, steps) {
      const p = this.getCurrentPlayer();
      const eff = ev.effect || {};
      if (eff.quizBonus) {
        const subjects = ['chinese', 'math', 'english', 'science'];
        const subj = subjects[Math.floor(this.rng() * subjects.length)];
        this.startEncounter({
          kind: 'rocket',
          subject: subj,
          monsterId: null,
          title: ev.title,
          subtitle: ev.desc,
          hp: 1,
          maxHp: 1,
          rewardCoins: eff.quizBonus
        });
        this.addLog(`${p.name} 掷出 ${steps} 点触发奇遇：${ev.title}`);
        return;
      }

      if (eff.coins) p.coins += eff.coins;
      if (eff.balls) p.balls += eff.balls;
      if (eff.hints) p.hints += eff.hints;
      if (eff.allCoins) {
        this.state.players.forEach(pl => { pl.coins += eff.allCoins; });
      }
      if (eff.exp) {
        const res = this.grantExpToActive(p, eff.exp);
        if (res.evolved) {
          this.addLog(`✨ 进化时刻！${p.name} 的 ${res.spec.name} 进化成「${res.spec.evoName}」了！`);
        }
      }
      if (eff.move) {
        p.pos = (p.pos + eff.move) % Data.BOARD_TILES.length;
      }
      this.state.lastFeedback = { type: 'event', title: ev.title, desc: ev.desc };
      this.addLog(`${p.name} 触发奇遇「${ev.title}」：${ev.desc}`);
      this.state.phase = 'end';
    }

    startEncounter(cfg) {
      const p = this.getCurrentPlayer();
      const activeSpec = Data.getMonsterById(p.activeMonsterId);
      const question = this.drawQuestion(cfg.subject, p.role);

      this.state.encounter = {
        kind: cfg.kind, // 'wild' | 'gym' | 'rocket'
        subject: cfg.subject,
        monsterId: cfg.monsterId,
        title: cfg.title,
        subtitle: cfg.subtitle || '',
        hp: cfg.hp,
        maxHp: cfg.maxHp,
        shield: 3,
        maxShield: 3,
        rewardCoins: cfg.rewardCoins,
        question,
        eliminatedOptions: [],
        usedFreeHint: false,
        usedShieldSkill: false,
        usedSuperBall: false,
        childAssist: false, // 家长回合可开启“请小训练家帮答”，奖励双倍经验
        activeSkillMatch: activeSpec.subject === cfg.subject,
        resolved: false,
        outcome: null
      };
      this.state.phase = 'encounter';
    }

    answerRole() {
      return this.state.encounter?.childAssist ? 'child' : this.getCurrentPlayer().role;
    }

    progress(subject, role = this.answerRole()) {
      const profile = this.state.learning[role];
      return profile[subject] ??= { level: 1, run: 0, correct: 0, total: 0 };
    }

    drawQuestion(subject, role = this.answerRole()) {
      if (this.storage) this.customQuestions = this.loadCustomQuestions();
      const profile = this.state.learning[role];
      const items = this.state.wrongPool.filter(w => w.role === role && w.subject === subject);
      const now = Date.now();
      const due = items.find(w => !w.tomorrow || now >= w.tomorrow ||
        (!w.rightStreak && profile.count >= w.after));
      let q;
      if (due) {
        q = Questions.shuffleOptions({ ...due, isWrongReview: true }, this.rng);
      } else {
        const blocked = new Set(items.map(w => w.id));
        const enabledPacks = Profile && this.storage ? Profile.getEnabledPacks(this.storage) : undefined;
        const bank = Questions.getActivePool ? Questions.getActivePool(subject, enabledPacks) : Questions.BUILTIN_QUESTIONS[subject];
        // 全科题库都在等待复习时，练习原题不提前计入掌握。
        const practiceOnly = bank.every(item => blocked.has(item.id));
        if (practiceOnly) blocked.clear();
        const localWrongIds = new Set(this.state.wrongPool.map(w => w.id));
        const crossGameWrong = Profile && this.storage
          ? (Profile.getDueWrongPool ? Profile.getDueWrongPool(this.storage, subject) : Profile.getWrongPool(this.storage, subject))
            .filter(w => !localWrongIds.has(w.id) && !blocked.has(w.id))
          : [];
        q = Questions.pickQuestion(subject, {
          rng: this.rng, storage: this.storage, enabledPacks, customQuestions: this.customQuestions,
          wrongQueue: crossGameWrong,
          recentIds: this.state.recentQuestionIds, blocked,
          level: this.progress(subject, role).level
        });
        if (practiceOnly && items.some(item => item.id === q.id)) q.practiceOnly = true;
      }
      this.state.recentQuestionIds.push(q.id);
      if (this.state.recentQuestionIds.length > 40) this.state.recentQuestionIds.shift();
      return q;
    }

    toggleChildAssist() {
      const enc = this.state.encounter;
      const p = this.getCurrentPlayer();
      if (!enc || enc.resolved || this.state.mode !== 'coop' || p.role !== 'parent') return false;
      if (enc.misses || enc.eliminatedOptions.length) return enc.childAssist;
      enc.childAssist = !enc.childAssist;
      const previous = enc.question;
      enc.question = enc.otherQuestion || this.drawQuestion(enc.subject);
      enc.otherQuestion = previous;
      this.state.lastFeedback = null;
      this.save();
      return enc.childAssist;
    }

    useHint() {
      const enc = this.state.encounter;
      const p = this.getCurrentPlayer();
      if (!enc || enc.resolved || enc.misses || enc.question.options.length < 3 || enc.eliminatedOptions.length > 0) return { ok: false };
      const activeSpec = Data.getMonsterById(p.activeMonsterId);
      const hasFreeRareHint = activeSpec.rarity === 'rare' && activeSpec.subject === enc.subject && !enc.usedFreeHint;

      if (!hasFreeRareHint && p.hints <= 0) {
        return { ok: false, reason: '提示卡不足' };
      }
      if (hasFreeRareHint) {
        enc.usedFreeHint = true;
      } else {
        p.hints -= 1;
      }

      const wrongIndices = enc.question.options
        .map((_, idx) => idx)
        .filter(idx => enc.question.options[idx] !== enc.question.options[enc.question.answer]);
      // 最多排除 2 个错误选项
      const toHide = wrongIndices.slice(0, Math.min(2, wrongIndices.length - 1));
      enc.eliminatedOptions = toHide;
      this.save();
      return { ok: true, eliminatedOptions: toHide, free: hasFreeRareHint };
    }

    useSuperBall() {
      const enc = this.state.encounter;
      const p = this.getCurrentPlayer();
      if (!enc || enc.resolved || enc.kind !== 'wild' || p.superBalls <= 0 || enc.usedSuperBall) {
        return { ok: false };
      }
      p.superBalls -= 1;
      enc.usedSuperBall = true;
      enc.hp = 1; // 答对这一题即可直接收服
      this.addLog(`${p.name} 准备了彩虹星晶！答对本题就能直接收服！`);
      this.save();
      return { ok: true };
    }

    submitAnswer(optionIndex, opts) {
      const enc = this.state.encounter;
      if (!enc || enc.resolved) return null;
      const p = this.getCurrentPlayer();
      const q = enc.question;
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= q.options.length ||
          enc.eliminatedOptions.includes(optionIndex) || enc.tried?.includes(optionIndex)) return null;
      const isCorrect = q.options[optionIndex] === q.options[q.answer];
      const activeSpec = Data.getMonsterById(p.activeMonsterId);
      const learner = this.state.players[enc.childAssist ? 0 : this.state.currentPlayerIndex];
      const independent = !enc.misses && !enc.eliminatedOptions.length;
      if (!enc.misses) {
        const profile = this.state.learning[learner.role];
        profile.count = (profile.count || 0) + 1;
        const progress = this.progress(q.subject);
        const stat = this.state.stats[q.subject];
        stat.total++;
        progress.total++;
        if (isCorrect && independent) {
          stat.correct++;
          progress.correct++;
          learner.correctCount++;
          learner.streak++;
          learner.bestStreak = Math.max(learner.bestStreak, learner.streak);
          progress.run = Math.max(0, progress.run) + 1;
          if (progress.run >= 3) {
            progress.level = Math.min(2, progress.level + 1);
            progress.run = 0;
          }
        } else {
          learner.streak = 0;
          progress.run = isCorrect ? 0 : Math.min(0, progress.run) - 1;
          if (!isCorrect) learner.wrongCount++;
          if (progress.run <= -2) {
            progress.level = Math.max(0, progress.level - 1);
            progress.run = 0;
          }
        }
        if (!q.practiceOnly) {
          this.recordWrongPoolProgress(q, isCorrect, independent);
          if (Profile && this.storage) {
            const payload = {
              question: q,
              isCorrect: Boolean(isCorrect && independent),
              isFirstAttempt: !enc.misses,
              usedHint: enc.eliminatedOptions.length > 0,
              assisted: Boolean(enc.childAssist),
              game: 'island-adventure'
            };
            // 仅记录孩子首次独立作答耗时；重试、使用提示、家长协作与家长回合绝不计入速度
            if (learner.role === 'child' && independent && !enc.childAssist && opts && Number.isFinite(Number(opts.responseMs)) && Number(opts.responseMs) > 0) {
              payload.responseMs = Number(opts.responseMs);
            }
            Profile.recordAnswer(this.storage, payload);
          }
        }
      }

      if (isCorrect) {
        // 伤害计算（赤金算凰数学暴击 +1）
        let dmg = 1;
        if (activeSpec.id === 'ma-04' && q.subject === 'math') {
          dmg = 2;
        }
        enc.hp = Math.max(0, enc.hp - dmg);

        // 精灵技能额外小奖励
        let bonusCoins = 0;
        if (activeSpec.rarity === 'common' && activeSpec.subject === q.subject) {
          bonusCoins += 15;
          p.coins += 15;
        }
        if (activeSpec.id === 'sc-04' && q.subject === 'science') {
          p.balls += 1;
        }

        if (enc.hp === 0) {
          return this.finishEncounterVictory(p, enc, q, bonusCoins);
        }

        // 还需要继续答下一题打倒敌方
        const nextQ = this.drawQuestion(enc.subject);
        const explain = q.explain;
        enc.question = nextQ;
        enc.otherQuestion = null;
        enc.misses = 0;
        enc.tried = [];
        enc.eliminatedOptions = [];
        this.state.lastFeedback = {
          type: 'hit',
          title: `答对啦！造成 ${dmg} 点知识攻击！${bonusCoins ? `（伙伴技能 +${bonusCoins} 金币）` : ''}`,
          desc: explain
        };
        this.save();
        return { correct: true, finished: false, explain };
      }

      enc.misses = (enc.misses || 0) + 1;
      enc.tried ??= [];
      enc.tried.push(optionIndex);
      const hasShieldSkill = (activeSpec.id === 'ch-04' || activeSpec.id === 'en-04') && !enc.usedShieldSkill;
      if (hasShieldSkill) {
        enc.usedShieldSkill = true;
      } else {
        enc.shield = Math.max(0, enc.shield - 1);
      }

      if (enc.shield === 0 || enc.misses >= 3) {
        enc.resolved = true;
        enc.outcome = 'escaped';
        this.state.lastFeedback = {
          type: 'escape',
          title: '一起看看这道题的解法',
          desc: `答案是「${q.options[q.answer]}」。${q.explain} 已放入个人错题本。`
        };
        this.addLog(`${p.name} 的挑战差一点成功，已收录到个人错题本。`);
        this.state.phase = 'end';
        this.save();
        return { correct: false, finished: true, outcome: 'escaped', explain: q.explain };
      }

      const builtIn = Questions.BUILTIN_QUESTIONS[q.subject].find(item => item.id === q.id);
      const hints = q.hints || builtIn?.hints || ['读一遍题目，找出它问的是什么。', '把剩下的选项分别放回题目里试一试。'];
      this.state.lastFeedback = {
        type: 'miss',
        title: hasShieldSkill ? '伙伴护盾生效，再想想' : '第 ' + enc.misses + ' 步提示 · 再试一次',
        desc: hints[enc.misses - 1]
      };
      this.save();
      return { correct: false, finished: false, explain: q.explain };
    }

    finishEncounterVictory(p, enc, lastQ, bonusCoins) {
      enc.resolved = true;
      enc.outcome = 'victory';
      const totalCoins = enc.rewardCoins + (this.state.players[enc.childAssist ? 0 : p.id].streak >= 3 ? 20 : 0);
      p.coins += totalCoins;

      const expGain = enc.childAssist ? 2 : 1;
      let extraMsg = '';

      if (enc.kind === 'wild') {
        if (!enc.usedSuperBall && p.balls > 0) {
          p.balls -= 1;
        }
        const award = this.awardMonster(p, enc.monsterId);
        if (award.isNew) {
          extraMsg = `成功收服新伙伴「${award.spec.name}」！`;
        } else if (award.evolved) {
          extraMsg = `「${award.spec.name}」满级进化成「${award.spec.evoName}」！`;
        } else {
          extraMsg = `「${award.spec.name}」升至 Lv.${award.entry.level}！`;
        }
      } else if (enc.kind === 'gym') {
        const subj = Data.SUBJECTS[enc.subject];
        if (!this.state.badges.includes(enc.subject)) {
          this.state.badges.push(enc.subject);
          extraMsg = `赢得「${subj.badgeName}」！（已集齐 ${this.state.badges.length}/4）`;
        } else {
          extraMsg = `再次战胜${subj.name}学堂，获得切磋奖励！`;
        }
      } else if (enc.kind === 'rocket') {
        extraMsg = '成功击退调皮团，守住了精灵岛！';
      }

      const expRes = this.grantExpToActive(p, expGain);
      if (expRes.evolved) {
        extraMsg += ` ✨ 出战伙伴 ${expRes.spec.name} 进化为「${expRes.spec.evoName}」！`;
      }
      if (enc.childAssist && this.state.players[0] && p.id !== 0) {
        // 亲子帮答时，小训练家的出战精灵也一起涨经验！
        this.grantExpToActive(this.state.players[0], 1);
        extraMsg += ` 亲子协作加成：${this.state.players[0].name} 的伙伴也获得经验！`;
      }

      this.state.lastFeedback = {
        type: 'victory',
        title: `挑战胜利！+${totalCoins + bonusCoins} 金币`,
        desc: `${extraMsg}（解析：${lastQ.explain}）`
      };
      this.addLog(`${p.name} 挑战成功：${extraMsg}`);

      // 检查是否集齐 4 枚学堂徽章通关
      if (!this.state.freePlay && this.state.badges.length >= 4) {
        this.state.phase = 'gameover';
        this.addLog('🏆 恭喜集齐语文、数学、英语、科学 4 枚学堂徽章，成为精灵岛探险家！');
      } else {
        this.state.phase = 'end';
      }
      this.save();
      return { correct: true, finished: true, outcome: 'victory', summary: extraMsg };
    }

    recordWrongPoolProgress(q, isCorrect, independent = true) {
      const role = this.answerRole();
      const pool = this.state.wrongPool;
      const idx = pool.findIndex(item => item.id === q.id && item.role === role);
      if (isCorrect && independent && (idx < 0 || !q.isWrongReview)) return;
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const srsDays = (Profile && Array.isArray(Profile.SRS_INTERVAL_DAYS))
        ? Profile.SRS_INTERVAL_DAYS
        : [1, 3, 7, 14, 30];
      const item = idx < 0
        ? { ...q, role, wrongCount: 0, rightStreak: 0, reviewStage: 0 }
        : pool.splice(idx, 1)[0];
      const curStage = Number.isInteger(item.reviewStage) ? item.reviewStage : (Number(item.rightStreak) || 0);
      if (!isCorrect) {
        item.wrongCount++;
        item.rightStreak = 0;
        item.reviewStage = Math.max(0, curStage - 1);
        item.intervalDays = 0;
        const tomorrow = new Date();
        tomorrow.setHours(24, 0, 0, 0);
        item.tomorrow = tomorrow.getTime();
        item.after = (this.state.learning[role].count || 0) + 3;
      } else if (independent) {
        const isDue = !item.tomorrow || now >= item.tomorrow ||
          (curStage === 0 && (this.state.learning[role].count || 0) >= (item.after || 0));
        if (isDue) {
          const nextStage = curStage + 1;
          item.reviewStage = nextStage;
          item.rightStreak = nextStage;
          if (nextStage > srsDays.length) return;
          const days = srsDays[nextStage - 1];
          item.intervalDays = days;
          item.tomorrow = now + days * dayMs;
          item.after = (this.state.learning[role].count || 0) + 3;
        }
      }
      pool.push(item);
    }

    buyShopItem(itemId) {
      if (this.state.phase !== 'shop') return { ok: false, reason: '不在商店中' };
      const item = Data.SHOP_ITEMS.find(i => i.id === itemId);
      const p = this.getCurrentPlayer();
      if (!item) return { ok: false, reason: '商品不存在' };
      if (p.coins < item.price) return { ok: false, reason: '金币不够哦，再多答几道题吧！' };

      p.coins -= item.price;
      let msg = `购买了「${item.name}」！`;
      if (item.id === 'ball') p.balls += 2;
      if (item.id === 'hint') p.hints += 2;
      if (item.id === 'superball') p.superBalls += 1;
      if (item.id === 'candy') {
        const res = this.grantExpToActive(p, 2);
        if (res.evolved) {
          msg = `吃下进化糖，${res.spec.name} 进化成「${res.spec.evoName}」了！`;
        } else {
          msg = `吃下进化糖，出战伙伴升至 Lv.${res.entry.level}！`;
        }
      }
      this.addLog(`${p.name} 在商店${msg}`);
      this.state.lastFeedback = { type: 'shop', title: msg, desc: `剩余金币：${p.coins}` };
      this.save();
      return { ok: true, msg };
    }

    leaveShop() {
      if (this.state.phase !== 'shop') return;
      this.state.phase = 'end';
      this.save();
    }

    endTurn() {
      if (this.state.phase !== 'end') return;
      this.state.encounter = null;
      this.state.lastFeedback = null;

      const nextIndex = this.state.currentPlayerIndex + 1;
      if (nextIndex >= this.state.players.length) {
        this.state.currentPlayerIndex = 0;
        this.state.round += 1;
        if (!this.state.freePlay && this.state.round > this.state.maxRounds) {
          this.state.round = this.state.maxRounds;
          this.state.phase = 'gameover';
          this.addLog('🎉 12 轮冒险完成！一起来看看我们的学习与收服成绩单吧！');
          this.save();
          return;
        }
      } else {
        this.state.currentPlayerIndex = nextIndex;
      }
      this.state.phase = 'roll';
      this.save();
    }

    continueFreePlay() {
      this.state.freePlay = true;
      this.state.phase = 'roll';
      this.addLog('继续自由探索模式！可以收集全部 16 只精灵并全部进化！');
      this.save();
    }
  }

  return {
    SAVE_KEY,
    CUSTOM_Q_KEY,
    MAX_ROUNDS,
    EVO_LEVEL,
    createInitialState,
    GameEngine
  };
});
