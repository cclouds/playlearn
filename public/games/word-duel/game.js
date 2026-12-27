/* PlayLearn · 《单词大战》独立双轨对射引擎（1000 HP + 连对武器升级 + 人机/双人同屏） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Words = require('./words.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Words, Profile);
  } else {
    root.WordDuelEngine = factory(root.WordDuelWords, root.PlayLearnProfile).WordDuelEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Words, Profile) {
  const SAVE_KEY = 'playlearn-word-duel-v2-save';
  const MAX_HP = 1000;

  const WEAPONS = [
    { level: 1, name: '脉冲手枪', icon: '🔫', damage: 50, needStreak: 0 },
    { level: 2, name: '疾风步枪', icon: '⚡', damage: 75, needStreak: 3 },
    { level: 3, name: '磁轨狙击', icon: '🎯', damage: 105, needStreak: 6 },
    { level: 4, name: '星辰火箭炮', icon: '🚀', damage: 140, needStreak: 10 }
  ];

  const AI_TIERS = [
    { id: 1, name: '新兵橙方', title: '第 1 关 · 新手靶场', intervalMs: 3800, accuracy: 0.72 },
    { id: 2, name: '突击橙方', title: '第 2 关 · 丛林哨所', intervalMs: 3200, accuracy: 0.78 },
    { id: 3, name: '狙击橙方', title: '第 3 关 · 沙漠基地', intervalMs: 2700, accuracy: 0.84 },
    { id: 4, name: '重装橙方', title: '第 4 关 · 霓虹要塞', intervalMs: 2300, accuracy: 0.88 },
    { id: 5, name: '词王战神', title: '第 5 关 · 终极对决', intervalMs: 1950, accuracy: 0.92 }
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

  function getWeaponForStreak(streak) {
    let chosen = WEAPONS[0];
    for (const w of WEAPONS) {
      if (streak >= w.needStreak) chosen = w;
    }
    return chosen;
  }

  function createFighter(side, name, avatar) {
    return {
      side,
      name,
      avatar,
      hp: MAX_HP,
      maxHp: MAX_HP,
      streak: 0,
      maxStreak: 0,
      score: 0,
      correct: 0,
      wrong: 0,
      weapon: WEAPONS[0],
      question: null,
      recentWords: []
    };
  }

  class WordDuelEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.state = {
        mode: 'solo',          // 'solo' | 'pk'
        gradeRange: 'all',     // 'g12' | 'g34' | 'g56' | 'all'
        direction: 'en2zh',    // 'en2zh' | 'zh2en' | 'mix'
        handicapForKid: false, // 可选：蓝方 1.2x 伤害
        stage: 1,
        bestStageCleared: 0,
        status: 'idle',        // 'idle' | 'playing' | 'over'
        winner: null,          // 'p1' | 'p2'
        rival: AI_TIERS[0],
        p1: createFighter('p1', '蓝方', '🛡️'),
        p2: createFighter('p2', '橙方', '🔥'),
        wrongWords: []         // 本局答错单词记录
      };
      this.loadProgress();
    }

    loadProgress() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return;
      try {
        const raw = this.storage.getItem(SAVE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && Number.isInteger(parsed.bestStageCleared)) {
          this.state.bestStageCleared = Math.max(0, Math.min(AI_TIERS.length, parsed.bestStageCleared));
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

    startBattle(opts) {
      const o = opts || {};
      const mode = o.mode === 'pk' ? 'pk' : 'solo';
      const stage = Math.max(1, Math.min(AI_TIERS.length, Number(o.stage) || 1));
      const rival = AI_TIERS[stage - 1];

      this.state.mode = mode;
      this.state.gradeRange = o.gradeRange || this.state.gradeRange || 'all';
      this.state.direction = o.direction || 'en2zh';
      this.state.handicapForKid = Boolean(o.handicapForKid);
      this.state.stage = stage;
      this.state.rival = rival;
      this.state.status = 'playing';
      this.state.winner = null;
      this.state.wrongWords = [];

      this.state.p1 = createFighter('p1', o.p1Name || '蓝方', o.p1Avatar || '🛡️');
      this.state.p2 = createFighter(
        'p2',
        mode === 'pk' ? (o.p2Name || '橙方') : rival.name,
        mode === 'pk' ? (o.p2Avatar || '🔥') : '🤖'
      );

      // 蓝方和橙方各自独立抽取第一题，互不重复
      this.drawQuestionFor('p1');
      this.drawQuestionFor('p2');
      return this.state;
    }

    drawQuestionFor(side) {
      const fighter = side === 'p2' ? this.state.p2 : this.state.p1;
      const other = side === 'p2' ? this.state.p1 : this.state.p2;
      const pool = Words.getWordsForRange(this.state.gradeRange);
      const avoid = new Set(fighter.recentWords);
      if (other.question) avoid.add(other.question.word);

      const fresh = pool.filter(w => !avoid.has(w.word));
      const candidates = fresh.length > 0 ? fresh : pool;
      const target = candidates[randInt(0, candidates.length - 1, this.rng)];

      fighter.recentWords.push(target.word);
      if (fighter.recentWords.length > 200) fighter.recentWords.shift();

      let qType = this.state.direction;
      if (qType === 'mix') qType = this.rng() < 0.65 ? 'en2zh' : 'zh2en';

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

      fighter.question = {
        id: `wd-${target.word}-${qType}`,
        subject: 'english',
        tag: `单词·${target.theme}`,
        qType,
        word: target.word,
        zh: target.zh,
        theme: target.theme,
        grade: target.grade,
        speakText: target.word,
        headline: qType === 'zh2en' ? target.zh : target.word,
        subline: qType === 'zh2en'
          ? `选出对应的英文单词 · ${target.theme}`
          : `${target.tier === 4 ? '中考核心' : `${target.grade}年级+`} · ${target.theme}`,
        options: shuffled.map(p => p.text),
        answer,
        explain: `${target.word} = ${target.zh}（${target.theme}）`
      };
      return fighter.question;
    }

    syncToProfile(q, isCorrect) {
      if (!Profile || !this.storage || !q) return;
      try {
        Profile.recordAnswer(this.storage, {
          question: {
            id: q.id,
            subject: 'english',
            tag: q.tag,
            prompt: q.qType === 'zh2en'
              ? `「${q.zh}」对应的英文单词是？`
              : `单词 "${q.word}" 的中文意思是什么？`,
            options: q.options,
            answer: q.answer,
            explain: q.explain
          },
          isCorrect,
          gameId: 'word-duel'
        });
      } catch (_) {}
    }

    submitAnswer(side, optionIndex) {
      if (this.state.status !== 'playing') return { ok: false, reason: 'not-playing' };
      const attacker = side === 'p2' ? this.state.p2 : this.state.p1;
      const defender = side === 'p2' ? this.state.p1 : this.state.p2;
      const q = attacker.question;
      if (!q) return { ok: false, reason: 'no-question' };

      const isCorrect = optionIndex === q.answer;
      const prevWeaponLevel = attacker.weapon.level;
      let damage = 0;
      let upgradedWeapon = null;

      if (side === 'p1') this.syncToProfile(q, isCorrect);

      if (isCorrect) {
        attacker.correct += 1;
        attacker.score += 1;
        attacker.streak += 1;
        if (attacker.streak > attacker.maxStreak) attacker.maxStreak = attacker.streak;
        attacker.weapon = getWeaponForStreak(attacker.streak);
        if (attacker.weapon.level > prevWeaponLevel) {
          upgradedWeapon = attacker.weapon;
        }
        damage = attacker.weapon.damage;
        if (this.state.handicapForKid && side === 'p1') {
          damage = Math.round(damage * 1.2);
        }
        defender.hp = Math.max(0, defender.hp - damage);
      } else {
        attacker.wrong += 1;
        attacker.streak = 0;
        attacker.weapon = WEAPONS[0];
        if (!this.state.wrongWords.some(w => w.word === q.word)) {
          this.state.wrongWords.push({ word: q.word, zh: q.zh, theme: q.theme });
        }
      }

      const event = {
        side,
        isCorrect,
        damage,
        weapon: attacker.weapon,
        upgradedWeapon,
        chosenIndex: optionIndex,
        correctIndex: q.answer,
        word: q.word,
        zh: q.zh
      };

      if (defender.hp <= 0) {
        this.state.status = 'over';
        this.state.winner = side;
        if (this.state.mode === 'solo' && side === 'p1' && this.state.stage > this.state.bestStageCleared) {
          this.state.bestStageCleared = this.state.stage;
          this.saveProgress();
        }
      } else if (isCorrect) {
        // 仅刷新答题方自己的下一题，绝不打断另一方！
        this.drawQuestionFor(side);
      }

      return { ok: true, event, status: this.state.status };
    }

    // 单人模式：AI 橙方按自己的节奏答题射击
    stepAiTurn() {
      if (this.state.mode !== 'solo' || this.state.status !== 'playing') {
        return { ok: false };
      }
      const q = this.state.p2.question;
      if (!q) return { ok: false };
      const hits = this.rng() < this.state.rival.accuracy;
      const chosen = hits ? q.answer : (q.answer + 1) % q.options.length;
      return this.submitAnswer('p2', chosen);
    }
  }

  return {
    SAVE_KEY,
    MAX_HP,
    WEAPONS,
    AI_TIERS,
    WordDuelEngine
  };
});
