/* PlayLearn · 《单词大战》核心引擎（人机 5 关闯关 + iPad 亲子双人同屏 PK） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Words = require('./words.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Words, Profile);
  } else {
    root.WordDuelEngine = factory(root.WordDuelWords, root.PlayLearnProfile).WordDuelEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Words, Profile) {
  const SAVE_KEY = 'playlearn-word-duel-save-v1';

  const AI_RIVALS = [
    { id: 1, name: '迷糊史莱姆', avatar: '🟢', hp: 80, attack: 12, intervalMs: 6500, title: '第 1 关 · 森林热身' },
    { id: 2, name: '机灵狐狸学者', avatar: '🦊', hp: 100, attack: 14, intervalMs: 5600, title: '第 2 关 · 词林试炼' },
    { id: 3, name: '闪电鹦鹉骑士', avatar: '🦜', hp: 110, attack: 16, intervalMs: 4900, title: '第 3 关 · 听音对决' },
    { id: 4, name: '冰霜猫头鹰法师', avatar: '🦉', hp: 125, attack: 18, intervalMs: 4400, title: '第 4 关 · 拼词风暴' },
    { id: 5, name: '词王星辰巨龙', avatar: '🐉', hp: 150, attack: 20, intervalMs: 3900, title: '第 5 关 · 终极词王' }
  ];

  function randInt(min, max, rng) {
    const r = typeof rng === 'function' ? rng() : Math.random();
    return min + Math.floor(r * (max - min + 1));
  }

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const r = typeof rng === 'function' ? rng() : Math.random();
      const j = Math.floor(r * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  class WordDuelEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.state = this.createInitialState();
      this.loadProgress();
    }

    createInitialState() {
      return {
        mode: 'solo',         // 'solo' | 'pk'
        gradeRange: 'all',    // 'g12' | 'g34' | 'g56' | 'all'
        handicapForKid: true, // PK 模式：家长让步（小队长享 1.2x 伤害加成）
        stage: 1,
        bestStageCleared: 0,
        status: 'idle',       // 'idle' | 'playing' | 'stage-clear' | 'victory' | 'defeat' | 'pk-over'
        round: 0,
        maxPkRounds: 12,
        p1: { name: '小队长', avatar: '🧢', hp: 100, maxHp: 100, energy: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0 },
        p2: { name: '家长', avatar: '👑', hp: 100, maxHp: 100, energy: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0 },
        rival: AI_RIVALS[0],
        currentQuestion: null,
        recentWords: [],
        lastEvent: null,
        winner: null
      };
    }

    loadProgress() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return;
      try {
        const raw = this.storage.getItem(SAVE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && Number.isInteger(parsed.bestStageCleared)) {
          this.state.bestStageCleared = Math.max(0, Math.min(AI_RIVALS.length, parsed.bestStageCleared));
        }
      } catch (_) {}
    }

    saveProgress() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try {
        this.storage.setItem(SAVE_KEY, JSON.stringify({
          bestStageCleared: this.state.bestStageCleared
        }));
      } catch (_) {}
    }

    startSolo(opts) {
      const o = opts || {};
      const stage = Math.max(1, Math.min(AI_RIVALS.length, Number(o.stage) || 1));
      const rival = AI_RIVALS[stage - 1];
      this.state.mode = 'solo';
      this.state.gradeRange = o.gradeRange || this.state.gradeRange || 'all';
      this.state.stage = stage;
      this.state.rival = rival;
      this.state.status = 'playing';
      this.state.round = 0;
      this.state.winner = null;
      this.state.lastEvent = null;
      this.state.p1 = {
        name: o.p1Name || '小队长', avatar: o.p1Avatar || '🧢',
        hp: 100, maxHp: 100, energy: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0
      };
      this.state.p2 = {
        name: rival.name, avatar: rival.avatar,
        hp: rival.hp, maxHp: rival.hp, energy: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0
      };
      this.drawQuestion();
      return this.state;
    }

    startPk(opts) {
      const o = opts || {};
      this.state.mode = 'pk';
      this.state.gradeRange = o.gradeRange || this.state.gradeRange || 'all';
      this.state.handicapForKid = o.handicapForKid !== undefined ? Boolean(o.handicapForKid) : true;
      this.state.status = 'playing';
      this.state.round = 0;
      this.state.maxPkRounds = Number(o.maxRounds) || 12;
      this.state.winner = null;
      this.state.lastEvent = null;
      this.state.p1 = {
        name: o.p1Name || '小队长', avatar: o.p1Avatar || '🧢',
        hp: 100, maxHp: 100, energy: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0
      };
      this.state.p2 = {
        name: o.p2Name || '家长', avatar: o.p2Avatar || '👑',
        hp: 100, maxHp: 100, energy: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0
      };
      this.drawQuestion();
      return this.state;
    }

    drawQuestion() {
      const pool = Words.getWordsForRange(this.state.gradeRange);
      const recentSet = new Set(this.state.recentWords);
      const fresh = pool.filter(w => !recentSet.has(w.word));
      const candidates = fresh.length > 0 ? fresh : pool;
      const target = candidates[randInt(0, candidates.length - 1, this.rng)];

      this.state.recentWords.push(target.word);
      if (this.state.recentWords.length > 32) this.state.recentWords.shift();

      // 题型轮换：en2zh（看词选意）、zh2en（看意选词）、listen（听音选词）
      const roll = this.rng();
      const qType = roll < 0.42 ? 'en2zh' : (roll < 0.78 ? 'zh2en' : 'listen');

      // 挑 3 个不重复干扰词（有界步进，兼容确定性 rng）
      const distractors = [];
      const used = new Set([target.word]);
      const startIdx = randInt(0, pool.length - 1, this.rng);
      for (let step = 0; step < pool.length && distractors.length < 3; step++) {
        const cand = pool[(startIdx + step) % pool.length];
        if (!used.has(cand.word) && cand.zh !== target.zh) {
          used.add(cand.word);
          distractors.push(cand);
        }
      }

      const rawOptions = qType === 'zh2en'
        ? [target.word].concat(distractors.map(d => d.word))
        : [target.zh].concat(distractors.map(d => d.zh));

      const pairs = rawOptions.map((text, idx) => ({ text, ok: idx === 0 }));
      const shuffled = shuffle(pairs, this.rng);
      const answer = shuffled.findIndex(p => p.ok);

      let prompt = '';
      if (qType === 'en2zh') prompt = `选出 “${target.word}” 的中文意思`;
      else if (qType === 'zh2en') prompt = `选出「${target.zh}」对应的英文单词`;
      else prompt = '🎧 听英文发音，抢先选出正确的中文意思！';

      this.state.round += 1;
      const q = {
        id: `wd-${target.word}-${qType}`,
        subject: 'english',
        tag: `单词·${target.theme}`,
        qType,
        word: target.word,
        zh: target.zh,
        theme: target.theme,
        speakText: target.word,
        prompt,
        options: shuffled.map(p => p.text),
        answer,
        explain: `${target.word} = ${target.zh}（${target.theme}）`
      };
      this.state.currentQuestion = q;
      return q;
    }

    syncToProfile(q, isCorrect) {
      if (!Profile || !this.storage || !q) return;
      try {
        Profile.recordAnswer(this.storage, {
          question: {
            id: q.id,
            subject: 'english',
            tag: q.tag,
            prompt: q.qType === 'listen' ? `单词 "${q.word}" 的中文意思是什么？` : q.prompt,
            options: q.options,
            answer: q.answer,
            explain: q.explain
          },
          isCorrect,
          gameId: 'word-duel'
        });
      } catch (_) {}
    }

    // 玩家答题：actor = 'p1' | 'p2'
    submitAnswer(actor, optionIndex) {
      if (this.state.status !== 'playing' || !this.state.currentQuestion) {
        return { ok: false, reason: 'not-playing' };
      }
      const q = this.state.currentQuestion;
      const attacker = actor === 'p2' ? this.state.p2 : this.state.p1;
      const defender = actor === 'p2' ? this.state.p1 : this.state.p2;
      const isCorrect = optionIndex === q.answer;

      // 仅记录小队长（p1）答题到统一学习档案
      if (actor === 'p1') this.syncToProfile(q, isCorrect);

      let damage = 0;
      let isCrit = false;
      let isUltimate = false;

      if (isCorrect) {
        attacker.correct += 1;
        attacker.combo += 1;
        if (attacker.combo > attacker.maxCombo) attacker.maxCombo = attacker.combo;
        attacker.energy = Math.min(100, attacker.energy + 25);

        let baseDmg = 18;
        if (attacker.combo >= 3) {
          baseDmg += 6;
          isCrit = true;
        }
        if (attacker.energy >= 100) {
          baseDmg = Math.round(baseDmg * 1.6);
          attacker.energy = 0;
          isUltimate = true;
        }
        if (this.state.mode === 'pk' && this.state.handicapForKid && actor === 'p1') {
          baseDmg = Math.round(baseDmg * 1.2);
        }
        damage = baseDmg;
        defender.hp = Math.max(0, defender.hp - damage);
      } else {
        attacker.wrong += 1;
        attacker.combo = 0;
        // 答错自伤（惩罚乱点抢答）
        damage = this.state.mode === 'pk' && this.state.handicapForKid && actor === 'p2' ? 12 : 8;
        attacker.hp = Math.max(0, attacker.hp - damage);
      }

      const event = {
        actor,
        isCorrect,
        damage,
        isCrit,
        isUltimate,
        correctText: q.options[q.answer],
        word: q.word,
        zh: q.zh
      };
      this.state.lastEvent = event;

      // 检查胜负
      const over = this.checkBattleEnd();
      if (!over) {
        // 正确后立刻出下一题；PK 模式下答错不换题让另一方仍有机会抢答，单人模式答错换下一题
        if (isCorrect || this.state.mode === 'solo') {
          this.drawQuestion();
        }
      }
      return { ok: true, event, status: this.state.status };
    }

    // 人机模式：对手每隔几秒主动出招（若玩家犹豫太久）
    triggerAiAttack() {
      if (this.state.mode !== 'solo' || this.state.status !== 'playing') {
        return { ok: false };
      }
      const dmg = this.state.rival.attack;
      this.state.p1.hp = Math.max(0, this.state.p1.hp - dmg);
      this.state.p1.combo = 0;
      const event = {
        actor: 'ai',
        isCorrect: true,
        damage: dmg,
        isCrit: false,
        isUltimate: false,
        word: this.state.currentQuestion ? this.state.currentQuestion.word : ''
      };
      this.state.lastEvent = event;
      this.checkBattleEnd();
      return { ok: true, event, status: this.state.status };
    }

    checkBattleEnd() {
      if (this.state.mode === 'solo') {
        if (this.state.p2.hp <= 0) {
          if (this.state.stage > this.state.bestStageCleared) {
            this.state.bestStageCleared = this.state.stage;
            this.saveProgress();
          }
          this.state.winner = 'p1';
          this.state.status = this.state.stage >= AI_RIVALS.length ? 'victory' : 'stage-clear';
          return true;
        }
        if (this.state.p1.hp <= 0) {
          this.state.winner = 'p2';
          this.state.status = 'defeat';
          return true;
        }
        return false;
      }

      // PK 模式：血量归零或达到最大回合数
      if (this.state.p1.hp <= 0 || this.state.p2.hp <= 0 || this.state.round >= this.state.maxPkRounds) {
        this.state.status = 'pk-over';
        if (this.state.p1.hp > this.state.p2.hp) this.state.winner = 'p1';
        else if (this.state.p2.hp > this.state.p1.hp) this.state.winner = 'p2';
        else this.state.winner = 'draw';
        return true;
      }
      return false;
    }
  }

  return {
    SAVE_KEY,
    AI_RIVALS,
    WordDuelEngine
  };
});
