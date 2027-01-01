/* PlayLearn V3.1 · 单词听写训练引擎（复用单词大战 3100+ 词库 + V3.4 智能错词复习 + 档案持久化） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Words = require('../word-duel/words.js');
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Words, Profile);
  } else {
    root.WordDictationEngine = factory(root.WordDuelWords, root.PlayLearnProfile).WordDictationEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Words, Profile) {
  const SAVE_KEY = 'playlearn-dictation-save-v1';

  function shuffle(arr, rng) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const r = typeof rng === 'function' ? rng() : Math.random();
      const j = Math.floor(r * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function inferRangeFromProfile(storage) {
    if (!Profile || !storage) return 'g34';
    const packs = Profile.getEnabledPacks(storage) || [];
    if (packs.includes('grade1-starter') || packs.includes('grade2-bridge')) return 'g12';
    if (packs.includes('grade5-advance') || packs.includes('grade6-sprint')) return 'g56';
    return 'g34';
  }

  function extractEnglishWordFromWrongItem(item, allWordsMap) {
    if (!item || typeof item !== 'object') return null;
    const candidates = [
      item.spellAnswer,
      item.word,
      item.speakText
    ];
    if (typeof item.id === 'string') {
      const mWd = item.id.match(/^(?:wd|dict|en-dyn-spell|en-dyn-listen)-([a-zA-Z]+)/);
      if (mWd) candidates.push(mWd[1]);
    }
    for (const raw of candidates) {
      const cleaned = String(raw || '').trim();
      if (/^[a-zA-Z]{2,20}$/.test(cleaned)) {
        const lower = cleaned.toLowerCase();
        const found = allWordsMap.get(lower);
        return {
          word: found ? found.word : cleaned,
          zh: item.zh || (found ? found.zh : (item.explain || '英语核心词').slice(0, 18)),
          theme: found ? found.theme : (item.tag || '错词复习'),
          grade: found ? found.grade : 3,
          wrongItemId: item.id,
          reviewStage: Number(item.reviewStage) || 0,
          fromWrongPool: true
        };
      }
    }
    return null;
  }

  function buildLetterDiff(typed, target) {
    const t = String(typed || '').trim().toLowerCase();
    const expected = String(target || '').trim().toLowerCase();
    const len = Math.max(t.length, expected.length);
    const cells = [];
    for (let i = 0; i < len; i++) {
      const got = t[i] || '';
      const want = expected[i] || '';
      cells.push({
        index: i,
        got,
        want,
        match: Boolean(got && want && got === want)
      });
    }
    return cells;
  }

  function buildSilentMask(word, level) {
    const clean = String(word || '').trim();
    if (!clean) return '';
    if (clean.length <= 2) return `${clean[0]}${'_'.repeat(clean.length - 1)}`;
    const chars = Array.from(clean);
    return chars.map((ch, idx) => {
      if (idx === 0) return ch;
      if (level >= 2 && idx === chars.length - 1) return ch;
      return '_';
    }).join(' ');
  }

  function buildDistractors(word, pool, rng) {
    const lower = word.toLowerCase();
    const set = new Set([lower]);
    const list = [];
    const candidates = [
      word.length >= 3 ? word[0] + word[2] + word[1] + word.slice(3) : word + 's',
      word.endsWith('e') ? word.slice(0, -1) + 'a' : word + 'e',
      word.endsWith('s') ? word.slice(0, -1) : word + 's'
    ];
    for (const c of candidates) {
      const norm = c.toLowerCase();
      if (c && !set.has(norm)) {
        set.add(norm);
        list.push(c);
      }
    }
    const shuffled = shuffle(pool || [], rng);
    for (const entry of shuffled) {
      if (list.length >= 3) break;
      const w = entry.word;
      if (w && !set.has(w.toLowerCase())) {
        set.add(w.toLowerCase());
        list.push(w);
      }
    }
    return list.slice(0, 3);
  }

  class WordDictationEngine {
    constructor(opts) {
      const o = opts || {};
      this.rng = o.rng || Math.random;
      this.storage = o.storage !== undefined
        ? o.storage
        : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.allWords = Words && typeof Words.getWordsForRange === 'function'
        ? Words.getWordsForRange('all')
        : [];
      this.allWordsMap = new Map(this.allWords.map(w => [w.word.toLowerCase(), w]));
      this.record = this.loadRecord();
      this.state = {
        phase: 'idle', // 'idle' | 'playing' | 'summary'
        mode: 'grade', // 'grade' | 'wrong'
        gradeRange: inferRangeFromProfile(this.storage),
        roundSize: 10,
        queue: [],
        index: 0,
        current: null,
        results: [],
        streak: 0,
        bestStreakThisRun: 0,
        correctFirstTry: 0,
        wrongCount: 0,
        recentWords: []
      };
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadRecord() {
      const empty = { totalMastered: 0, totalSessions: 0, bestStreak: 0, lastRange: null };
      if (!this.storage || typeof this.storage.getItem !== 'function') return empty;
      try {
        const raw = this.storage.getItem(this.getSaveKey());
        if (!raw) return empty;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return empty;
        return {
          totalMastered: Math.max(0, Number(parsed.totalMastered) || 0),
          totalSessions: Math.max(0, Number(parsed.totalSessions) || 0),
          bestStreak: Math.max(0, Number(parsed.bestStreak) || 0),
          lastRange: typeof parsed.lastRange === 'string' ? parsed.lastRange : null
        };
      } catch (_) {
        return empty;
      }
    }

    saveRecord() {
      if (!this.storage || typeof this.storage.setItem !== 'function') {
        return { ok: false, error: '当前环境不支持本地存储' };
      }
      try {
        this.storage.setItem(this.getSaveKey(), JSON.stringify(this.record));
        this.lastSaveError = null;
        return { ok: true };
      } catch (err) {
        this.lastSaveError = `保存听写进度失败：${err && err.message ? err.message : '存储空间不足'}`;
        return { ok: false, error: this.lastSaveError };
      }
    }

    getWrongWordEntries(now) {
      if (!Profile || !this.storage) return { due: [], all: [] };
      const dueRaw = typeof Profile.getDueWrongPool === 'function'
        ? Profile.getDueWrongPool(this.storage, 'english', now)
        : Profile.getWrongPool(this.storage, 'english', now);
      const allRaw = Profile.getWrongPool(this.storage, 'english', now);
      const mapList = list => {
        const out = [];
        const seen = new Set();
        for (const item of list) {
          const entry = extractEnglishWordFromWrongItem(item, this.allWordsMap);
          if (entry && !seen.has(entry.word.toLowerCase())) {
            seen.add(entry.word.toLowerCase());
            out.push(entry);
          }
        }
        return out;
      };
      return { due: mapList(dueRaw), all: mapList(allRaw) };
    }

    startSession(opts) {
      const o = opts || {};
      const mode = o.mode === 'wrong' ? 'wrong' : 'grade';
      const gradeRange = o.gradeRange || this.state.gradeRange || inferRangeFromProfile(this.storage);
      const roundSize = Math.max(3, Math.min(30, Number(o.roundSize) || 10));
      const now = o.now instanceof Date ? o.now : new Date();

      let selected = [];
      if (mode === 'wrong') {
        const { due, all } = this.getWrongWordEntries(now);
        const source = due.length > 0 ? due : all;
        if (source.length === 0) {
          return { ok: false, reason: '目前没有待复习的英语错词，先去按年级听写或玩《单词大战》吧！' };
        }
        selected = source.slice(0, roundSize);
      } else {
        const pool = Words.getWordsForRange(gradeRange).filter(w => /^[a-zA-Z]+$/.test(w.word));
        const { due } = this.getWrongWordEntries(now);
        const queue = [];
        const used = new Set();
        // 优先混入最多 3 个到期错词，贯通 V3.4 智能间隔复习
        for (const w of due.slice(0, Math.min(3, Math.floor(roundSize / 3)))) {
          const lower = w.word.toLowerCase();
          if (!used.has(lower)) {
            used.add(lower);
            queue.push(w);
          }
        }
        // 按 V3.4 动态难度微调词长范围（基础偏短词，挑战偏长词）
        const adaptive = Profile && this.storage && typeof Profile.getAdaptiveDifficulty === 'function'
          ? Profile.getAdaptiveDifficulty(this.storage, 'english', now)
          : { level: 1 };
        const avoidRecent = new Set(this.state.recentWords);
        let candidates = pool.filter(w => !used.has(w.word.toLowerCase()) && !avoidRecent.has(w.word.toLowerCase()));
        if (candidates.length < roundSize) {
          candidates = pool.filter(w => !used.has(w.word.toLowerCase()));
        }
        const preferred = candidates.filter(w => {
          if (adaptive.level === 0) return w.word.length <= 5;
          if (adaptive.level === 2) return w.word.length >= 6;
          return true;
        });
        const ordered = shuffle(preferred.length >= roundSize ? preferred : candidates, this.rng);
        for (const w of ordered) {
          if (queue.length >= roundSize) break;
          const lower = w.word.toLowerCase();
          if (used.has(lower)) continue;
          used.add(lower);
          queue.push({
            word: w.word,
            zh: w.zh,
            theme: w.theme,
            grade: w.grade,
            wrongItemId: null,
            fromWrongPool: false
          });
        }
        selected = queue;
      }

      if (selected.length === 0) {
        return { ok: false, reason: '当前词库为空，无法开始听写。' };
      }

      this.state.phase = 'playing';
      this.state.runId = 'wd-' + Date.now() + '-' + Math.floor(this.rng() * 10000);
      this.state.settled = false;
      this.state.mode = mode;
      this.state.gradeRange = gradeRange;
      this.state.roundSize = selected.length;
      this.state.queue = selected;
      this.state.index = 0;
      this.state.results = [];
      this.state.streak = 0;
      this.state.bestStreakThisRun = 0;
      this.state.correctFirstTry = 0;
      this.state.wrongCount = 0;
      this.record.lastRange = gradeRange;
      this.saveRecord();
      this.loadCurrentWord();
      return { ok: true, state: this.state };
    }

    loadCurrentWord() {
      const entry = this.state.queue[this.state.index];
      if (!entry) {
        this.finishSession();
        return null;
      }
      this.state.recentWords.push(entry.word.toLowerCase());
      if (this.state.recentWords.length > 120) this.state.recentWords.shift();

      this.state.current = {
        ...entry,
        typed: '',
        hintLevel: 0,
        usedHint: false,
        attempts: 0,
        status: 'typing', // 'typing' | 'correct' | 'wrong'
        diff: null,
        srsMessage: ''
      };
      return this.state.current;
    }

    inputLetter(ch) {
      const cur = this.state.current;
      if (this.state.phase !== 'playing' || !cur || cur.status === 'correct') return false;
      const cleaned = String(ch || '').trim();
      if (!/^[a-zA-Z]$/.test(cleaned)) return false;
      if (cur.status === 'wrong') {
        cur.typed = '';
        cur.status = 'typing';
        cur.diff = null;
      }
      if (cur.typed.length >= cur.word.length + 2) return false;
      cur.typed += cleaned.toLowerCase();
      return true;
    }

    backspace() {
      const cur = this.state.current;
      if (this.state.phase !== 'playing' || !cur || cur.status === 'correct') return false;
      if (cur.status === 'wrong') {
        cur.status = 'typing';
        cur.diff = null;
      }
      if (!cur.typed.length) return false;
      cur.typed = cur.typed.slice(0, -1);
      return true;
    }

    clearInput() {
      const cur = this.state.current;
      if (this.state.phase !== 'playing' || !cur || cur.status === 'correct') return false;
      cur.typed = '';
      if (cur.status === 'wrong') {
        cur.status = 'typing';
        cur.diff = null;
      }
      return true;
    }

    useHint() {
      const cur = this.state.current;
      if (this.state.phase !== 'playing' || !cur || cur.status === 'correct') return null;
      cur.hintLevel = Math.min(2, (cur.hintLevel || 0) + 1);
      cur.usedHint = true;
      return {
        hintLevel: cur.hintLevel,
        mask: buildSilentMask(cur.word, cur.hintLevel),
        zh: cur.zh,
        theme: cur.theme
      };
    }

    submit(nowOverride) {
      const cur = this.state.current;
      if (this.state.phase !== 'playing' || !cur || cur.status === 'correct') return null;
      const typed = String(cur.typed || '').trim();
      if (!typed) return { ok: false, reason: '请先拼出单词再提交哦！' };

      const now = nowOverride instanceof Date ? nowOverride : new Date();
      cur.attempts += 1;
      const isFirstAttempt = cur.attempts === 1;
      const isCorrect = typed.toLowerCase() === cur.word.toLowerCase();
      cur.diff = buildLetterDiff(typed, cur.word);

      const qId = cur.wrongItemId || `dict-${cur.word.toLowerCase()}`;
      const distractors = buildDistractors(cur.word, this.allWords, this.rng);
      const profileQuestion = {
        id: qId,
        subject: 'english',
        tag: `听写·${cur.theme || '词汇'}`,
        word: cur.word,
        zh: cur.zh,
        speakText: cur.word,
        spellAnswer: cur.word,
        prompt: `🎧 听写「${cur.zh}」的英文拼写`,
        options: [cur.word].concat(distractors),
        answer: 0,
        explain: `${cur.word} = ${cur.zh}（${cur.theme || '核心词'}）`
      };

      let profileRes = null;
      if (Profile && this.storage && !cur.recordedAnswer) {
        cur.recordedAnswer = isCorrect || isFirstAttempt;
        profileRes = Profile.recordAnswer(this.storage, {
          question: profileQuestion,
          isCorrect,
          isFirstAttempt,
          usedHint: cur.usedHint,
          game: 'word-dictation',
          now
        });
      }

      if (isCorrect) {
        cur.status = 'correct';
        if (isFirstAttempt) {
          this.state.correctFirstTry += 1;
          this.state.streak += 1;
          if (this.state.streak > this.state.bestStreakThisRun) {
            this.state.bestStreakThisRun = this.state.streak;
          }
          if (this.state.streak > this.record.bestStreak) {
            this.record.bestStreak = this.state.streak;
          }
          this.record.totalMastered += 1;
          this.saveRecord();
        }
        const srs = profileRes && profileRes._srsEvent;
        if (srs && srs.type === 'advanced') {
          cur.srsMessage = `🧠 智能复习进阶：${srs.intervalDays} 天后再次复查`;
        } else if (srs && srs.type === 'mastered') {
          cur.srsMessage = '🏆 错词已全部通过 30 天间隔记忆，成功毕业！';
        } else if (srs && srs.type === 'early-practice') {
          cur.srsMessage = '📌 提前巩固成功（未到复习日，记忆阶梯保持稳固）';
        }
        this.state.results.push({
          word: cur.word,
          zh: cur.zh,
          correctFirstTry: isFirstAttempt,
          usedHint: cur.usedHint
        });
        return {
          ok: true,
          correct: true,
          isFirstAttempt,
          word: cur.word,
          zh: cur.zh,
          diff: cur.diff,
          earnedCoins: profileRes ? (profileRes._earnedCoins || 0) : 0,
          srsMessage: cur.srsMessage
        };
      }

      cur.status = 'wrong';
      if (isFirstAttempt) {
        this.state.wrongCount += 1;
        this.state.streak = 0;
      }
      return {
        ok: true,
        correct: false,
        isFirstAttempt,
        word: cur.word,
        zh: cur.zh,
        diff: cur.diff
      };
    }

    nextWord() {
      if (this.state.phase !== 'playing') return null;
      const cur = this.state.current;
      // 若孩子选择跳过错词，记录本词未首对
      if (cur && cur.status !== 'correct') {
        this.state.results.push({
          word: cur.word,
          zh: cur.zh,
          correctFirstTry: false,
          usedHint: cur.usedHint
        });
      }
      this.state.index += 1;
      if (this.state.index >= this.state.queue.length) {
        this.finishSession();
        return null;
      }
      return this.loadCurrentWord();
    }

    finishSession() {
      if (this.state.settled) return this.state;
      this.state.settled = true;
      this.state.phase = 'summary';
      this.state.current = null;
      this.record.totalSessions += 1;
      this.saveRecord();
      return this.state;
    }

    exportSnapshot() {
      const s = this.state;
      if (s.phase !== 'playing' || !s.current || !Array.isArray(s.queue) || s.queue.length === 0) return null;
      return {
        version: 1,
        runId: s.runId || ('wd-' + Date.now()),
        mode: s.mode,
        gradeRange: s.gradeRange,
        roundSize: s.roundSize,
        queue: s.queue.slice(0, 30),
        index: s.index,
        current: Object.assign({}, s.current),
        results: (s.results || []).slice(0, 30),
        streak: s.streak,
        bestStreakThisRun: s.bestStreakThisRun,
        correctFirstTry: s.correctFirstTry,
        wrongCount: s.wrongCount
      };
    }

    restoreSnapshot(snap) {
      if (!snap || typeof snap !== 'object' || !Array.isArray(snap.queue) || !snap.current) {
        return { ok: false, error: '无效听写快照' };
      }
      this.state.phase = 'playing';
      this.state.runId = String(snap.runId || ('wd-' + Date.now()));
      this.state.settled = false;
      this.state.mode = snap.mode === 'wrong' ? 'wrong' : 'grade';
      this.state.gradeRange = String(snap.gradeRange || this.state.gradeRange || 'g34');
      this.state.roundSize = Math.max(1, Number(snap.roundSize) || snap.queue.length);
      this.state.queue = snap.queue.slice(0, 30);
      this.state.index = Math.max(0, Math.min(this.state.queue.length - 1, Number(snap.index) || 0));
      this.state.current = Object.assign({
        typed: '', hintLevel: 0, usedHint: false, attempts: 0, status: 'typing', diff: null, srsMessage: ''
      }, snap.current);
      this.state.results = Array.isArray(snap.results) ? snap.results.slice(0, 30) : [];
      this.state.streak = Math.max(0, Number(snap.streak) || 0);
      this.state.bestStreakThisRun = Math.max(0, Number(snap.bestStreakThisRun) || 0);
      this.state.correctFirstTry = Math.max(0, Number(snap.correctFirstTry) || 0);
      this.state.wrongCount = Math.max(0, Number(snap.wrongCount) || 0);
      return { ok: true, state: this.state };
    }

    static get SAVE_KEY() {
      return SAVE_KEY;
    }
  }

  return {
    WordDictationEngine,
    SAVE_KEY,
    buildLetterDiff,
    buildSilentMask,
    extractEnglishWordFromWrongItem
  };
});
