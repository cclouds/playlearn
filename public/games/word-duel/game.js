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

  const TRAINING_STAGES = [
    { stage: 1, qType: 'en2zh', label: '阶段 1/4 · 认读' },
    { stage: 2, qType: 'listen', label: '阶段 2/4 · 听辨' },
    { stage: 3, qType: 'zh2en', label: '阶段 3/4 · 回译' },
    { stage: 4, qType: 'spell', label: '阶段 4/4 · 拼写' }
  ];

  function getTrainingStageForStreak(streak) {
    if (streak >= 9) return TRAINING_STAGES[3];
    if (streak >= 6) return TRAINING_STAGES[2];
    if (streak >= 3) return TRAINING_STAGES[1];
    return TRAINING_STAGES[0];
  }

  function buildSpellHint(word) {
    const clean = String(word || '').trim();
    if (clean.length <= 2) return `${clean[0] || ''}${'_'.repeat(Math.max(0, clean.length - 1))} (${clean.length}字母)`;
    return `${clean[0]} ${'_ '.repeat(clean.length - 2).trim()} ${clean[clean.length - 1]} (${clean.length}字母)`;
  }

  function buildSpellDistractors(word, rng) {
    const w = String(word || '').trim();
    const candidates = [];
    const vowels = ['a', 'e', 'i', 'o', 'u'];
    // 1. 相邻字母换位
    if (w.length >= 3) {
      const pos = Math.min(w.length - 2, Math.max(1, Math.floor(w.length / 2) - 1));
      if (w[pos] !== w[pos + 1]) {
        candidates.push(w.slice(0, pos) + w[pos + 1] + w[pos] + w.slice(pos + 2));
      }
    }
    // 2. 元音替换
    for (let i = 0; i < w.length; i++) {
      const ch = w[i].toLowerCase();
      const vIdx = vowels.indexOf(ch);
      if (vIdx >= 0) {
        const alt = vowels[(vIdx + 1 + randInt(0, 3, rng)) % vowels.length];
        candidates.push(w.slice(0, i) + alt + w.slice(i + 1));
        break;
      }
    }
    // 3. 结尾微调 / 双写 / 缺字母
    if (w.length >= 4) {
      candidates.push(w.slice(0, w.length - 2) + w[w.length - 1]);
    }
    candidates.push(w.endsWith('e') ? w.slice(0, -1) + 'a' : w + 'e');
    candidates.push(w.endsWith('s') ? w.slice(0, -1) : w + 's');
    if (w.length >= 3) {
      candidates.push(w.slice(0, 2) + w[1] + w.slice(2));
    }

    const lower = w.toLowerCase();
    const unique = [];
    const seen = new Set([lower]);
    for (const c of candidates) {
      const norm = c.toLowerCase();
      if (c && !seen.has(norm)) {
        seen.add(norm);
        unique.push(c);
        if (unique.length >= 3) break;
      }
    }
    return unique;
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
      this.now = typeof o.now === 'function' ? o.now : () => Date.now();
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

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadProgress() {
      this.state.bestStageCleared = 0;
      if (!this.storage || typeof this.storage.getItem !== 'function') return;
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && Number.isInteger(parsed.bestStageCleared)) {
          this.state.bestStageCleared = Math.max(0, Math.min(AI_TIERS.length, parsed.bestStageCleared));
        }
      } catch (_) {}
    }

    saveProgress() {
      if (!this.storage || typeof this.storage.setItem !== 'function') {
        return { ok: false, error: '当前环境不支持本地存储' };
      }
      try {
        this.storage.setItem(this.getSaveKey(), JSON.stringify({
          bestStageCleared: this.state.bestStageCleared
        }));
        this.lastSaveError = null;
        return { ok: true };
      } catch (err) {
        this.lastSaveError = `保存单词大战进度失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    abortBattle() {
      this.state.status = 'idle';
      this.state.winner = null;
      this.state.p1.question = null;
      this.state.p2.question = null;
      return this.state;
    }

    pause() {
      if (this.state.status !== 'playing') return { ok: false, reason: 'not-playing' };
      this.state.status = 'paused';
      if (this.state.p1.question && this.state.p1.question.pausedAt === null) {
        this.state.p1.question.pausedAt = this.now();
      }
      return { ok: true, status: this.state.status };
    }

    resume() {
      if (this.state.status !== 'paused') return { ok: false, reason: 'not-paused' };
      this.state.status = 'playing';
      if (this.state.p1.question && this.state.p1.question.pausedAt !== null) {
        this.state.p1.question.pausedMs += Math.max(0, this.now() - this.state.p1.question.pausedAt);
        this.state.p1.question.pausedAt = null;
      }
      return { ok: true, status: this.state.status };
    }

    togglePause() {
      if (this.state.status === 'playing') return this.pause();
      if (this.state.status === 'paused') return this.resume();
      return { ok: false, reason: 'cannot-pause' };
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
      let target = null;

      // 蓝方优先 25% 概率从间隔复习已到期的英语错词中抽题巩固
      if (side === 'p1' && Profile && this.storage && typeof Profile.getDueWrongPool === 'function' && this.rng() < 0.25) {
        const dueWrong = Profile.getDueWrongPool(this.storage, 'english');
        for (const item of dueWrong) {
          const itemWord = item.word || (item.id && item.id.startsWith('wd-') ? item.id.split('-')[1] : '');
          if (!itemWord) continue;
          const m = pool.find(w => w.word.toLowerCase() === itemWord.toLowerCase() && !avoid.has(w.word));
          if (m) {
            target = m;
            break;
          }
        }
      }
      // 蓝方动态难度真实影响选词档位（0=基础偏低阶短词 / 1=常规 / 2=挑战偏高阶词）
      let adaptiveLevel = 1;
      if (side === 'p1' && Profile && this.storage && typeof Profile.getAdaptiveDifficulty === 'function') {
        const ad = Profile.getAdaptiveDifficulty(this.storage, 'english');
        if (ad && Number.isInteger(ad.level)) adaptiveLevel = ad.level;
      }

      if (!target) {
        let leveled = candidates;
        if (side === 'p1' && adaptiveLevel === 0) {
          const easier = candidates.filter(w => (w.tier || 1) <= 1 || String(w.word || '').length <= 5);
          if (easier.length > 0) leveled = easier;
        } else if (side === 'p1' && adaptiveLevel === 2) {
          const harder = candidates.filter(w => (w.tier || 1) >= 3 || String(w.word || '').length >= 7);
          if (harder.length > 0) leveled = harder;
        }
        target = leveled[randInt(0, leveled.length - 1, this.rng)];
      }

      fighter.recentWords.push(target.word);
      if (fighter.recentWords.length > 200) fighter.recentWords.shift();

      let qType = this.state.direction;
      let stageInfo = null;
      if (qType === 'ladder') {
        stageInfo = getTrainingStageForStreak(fighter.streak);
        qType = stageInfo.qType;
      } else if (qType === 'mix') {
        const roll = this.rng();
        if (side === 'p1' && adaptiveLevel === 2) {
          qType = roll < 0.25 ? 'en2zh' : (roll < 0.58 ? 'zh2en' : (roll < 0.78 ? 'listen' : 'spell'));
        } else if (side === 'p1' && adaptiveLevel === 0) {
          qType = roll < 0.65 ? 'en2zh' : (roll < 0.85 ? 'listen' : 'zh2en');
        } else {
          qType = roll < 0.45 ? 'en2zh' : (roll < 0.72 ? 'zh2en' : (roll < 0.88 ? 'listen' : 'spell'));
        }
      } else if (!['en2zh', 'zh2en', 'listen', 'spell'].includes(qType)) {
        qType = 'en2zh';
      }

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

      let rawOptions;
      if (qType === 'spell') {
        const spellDists = buildSpellDistractors(target.word, this.rng);
        while (spellDists.length < 3 && distractors.length > 0) {
          const fallback = distractors.shift().word;
          if (!spellDists.includes(fallback) && fallback !== target.word) spellDists.push(fallback);
        }
        rawOptions = [target.word].concat(spellDists.slice(0, 3));
      } else if (qType === 'zh2en') {
        rawOptions = [target.word].concat(distractors.map(d => d.word));
      } else {
        rawOptions = [target.zh].concat(distractors.map(d => d.zh));
      }

      const pairs = rawOptions.map((text, idx) => ({ text, ok: idx === 0 }));
      const shuffled = shuffle(pairs, this.rng);
      const answer = shuffled.findIndex(p => p.ok);

      const tierLabel = target.tier === 4 ? '中考核心' : `${target.grade}年级+`;
      let headline = target.word;
      let subline = `${tierLabel} · ${target.theme}`;
      if (qType === 'zh2en') {
        headline = target.zh;
        subline = `选出对应的英文单词 · ${target.theme}`;
      } else if (qType === 'listen') {
        headline = '🎧 听音选义';
        subline = `点击 🔊 听发音选中文 · ${target.theme}`;
      } else if (qType === 'spell') {
        headline = target.zh;
        subline = `✍️ 拼写辨析：${buildSpellHint(target.word)}`;
      }

      const shownAt = this.now();
      fighter.question = {
        id: `wd-${target.word}-${qType}`,
        subject: 'english',
        tag: `单词·${target.theme}`,
        qType,
        adaptiveLevel,
        stageIndex: stageInfo ? stageInfo.stage : (qType === 'en2zh' ? 1 : qType === 'listen' ? 2 : qType === 'zh2en' ? 3 : 4),
        stageLabel: stageInfo
          ? stageInfo.label
          : (qType === 'listen' ? '听音辨词' : qType === 'spell' ? '拼写辨析' : qType === 'zh2en' ? '中译英' : '英译中'),
        word: target.word,
        zh: target.zh,
        theme: target.theme,
        grade: target.grade,
        speakText: target.word,
        autoSpeak: qType === 'listen',
        headline,
        subline,
        options: shuffled.map(p => p.text),
        answer,
        attempts: 0,
        shownAt,
        pausedMs: 0,
        pausedAt: this.state.status === 'paused' ? shownAt : null,
        explain: `${target.word} = ${target.zh}（${target.theme}）`
      };
      return fighter.question;
    }

    syncToProfile(q, isCorrect, isFirstAttempt, responseMs) {
      if (!Profile || !this.storage || !q) return;
      try {
        const payload = {
          question: {
            id: q.id,
            subject: 'english',
            tag: q.tag,
            word: q.word,
            zh: q.zh,
            speakText: q.word,
            spellAnswer: q.word,
            prompt: q.qType === 'zh2en'
              ? `「${q.zh}」对应的英文单词是？`
              : `单词 "${q.word}" 的中文意思是什么？`,
            options: q.options,
            answer: q.answer,
            explain: q.explain
          },
          isCorrect,
          isFirstAttempt,
          game: 'word-duel'
        };
        if (isFirstAttempt && Number.isFinite(Number(responseMs)) && Number(responseMs) > 0) {
          payload.responseMs = Math.max(200, Math.min(120000, Math.round(Number(responseMs))));
        }
        Profile.recordAnswer(this.storage, payload);
      } catch (_) {}
    }

    submitAnswer(side, optionIndex) {
      if (this.state.status !== 'playing') return { ok: false, reason: 'not-playing' };
      const attacker = side === 'p2' ? this.state.p2 : this.state.p1;
      const defender = side === 'p2' ? this.state.p1 : this.state.p2;
      const q = attacker.question;
      if (!q) return { ok: false, reason: 'no-question' };

      q.attempts = (q.attempts || 0) + 1;
      const isFirstAttempt = q.attempts === 1;
      const isCorrect = optionIndex === q.answer;
      const prevWeaponLevel = attacker.weapon.level;
      let damage = 0;
      let upgradedWeapon = null;

      if (side === 'p1') {
        const responseMs = isFirstAttempt
          ? Math.max(200, Math.round(this.now() - (q.shownAt || this.now()) - (q.pausedMs || 0)))
          : null;
        this.syncToProfile(q, isCorrect, isFirstAttempt, responseMs);
      }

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
    TRAINING_STAGES,
    WordDuelEngine
  };
});
