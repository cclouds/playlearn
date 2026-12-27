/* PlayLearn V5.5 · 口算竞技场引擎（极速心算 / 竖式计算 / 每日挑战 / 亲子双年级 PK） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.MentalArenaEngine = api.MentalArenaEngine;
    root.MentalArenaData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-mental-arena-v1';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dateKeyOf(now) {
    const d = now instanceof Date ? now : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function hashDateSeed(dateKey) {
    let h = 2166136261;
    for (let i = 0; i < dateKey.length; i++) {
      h ^= dateKey.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  // 按小学 1-6 年级 + 动态难度（0=基础 / 1=常规 / 2=挑战）生成心算题
  function generateMentalProblem(grade, rng, difficultyLevel) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const baseGrade = Math.max(1, Math.min(6, Math.floor(Number(grade) || 3)));
    const safeLevel = difficultyLevel === 0 || difficultyLevel === 2 ? difficultyLevel : 1;
    // 动态难度真实作用于生成算式复杂度（0 降阶稳基础，2 升阶进挑战）
    const g = difficultyLevel === undefined
      ? baseGrade
      : Math.max(1, Math.min(6, baseGrade + (safeLevel - 1)));
    let a, b, op, answer, expr, tag;

    if (g === 1) {
      op = r() < 0.55 ? '+' : '-';
      if (op === '+') {
        a = randInt(r, 2, 14); b = randInt(r, 1, 20 - a); answer = a + b; tag = '20以内加法';
      } else {
        a = randInt(r, 5, 20); b = randInt(r, 1, a); answer = a - b; tag = '20以内减法';
      }
      expr = `${a} ${op} ${b}`;
    } else if (g === 2) {
      const pick = r();
      if (pick < 0.4) {
        a = randInt(r, 12, 65); b = randInt(r, 8, 34); answer = a + b; op = '+'; tag = '百以内加法';
      } else if (pick < 0.75) {
        a = randInt(r, 30, 98); b = randInt(r, 9, a - 5); answer = a - b; op = '-'; tag = '百以内减法';
      } else {
        a = randInt(r, 2, 9); b = randInt(r, 2, 9); answer = a * b; op = '×'; tag = '表内乘法';
      }
      expr = `${a} ${op} ${b}`;
    } else if (g === 3) {
      const pick = r();
      if (pick < 0.35) {
        a = randInt(r, 12, 35); b = randInt(r, 2, 9); answer = a * b; op = '×'; tag = '两位数乘一位数';
      } else if (pick < 0.65) {
        b = randInt(r, 2, 9); answer = randInt(r, 3, 18); a = b * answer; op = '÷'; tag = '表内与整除除法';
      } else {
        a = randInt(r, 120, 480); b = randInt(r, 40, 290);
        if (r() < 0.5) { answer = a + b; op = '+'; tag = '三位数加法'; }
        else { if (a < b) [a, b] = [b, a]; answer = a - b; op = '-'; tag = '三位数减法'; }
      }
      expr = `${a} ${op} ${b}`;
    } else if (g === 4) {
      const pick = r();
      if (pick < 0.45) {
        a = randInt(r, 12, 38); b = randInt(r, 11, 25); answer = a * b; op = '×'; tag = '两位数乘法';
      } else if (pick < 0.75) {
        b = randInt(r, 4, 15); answer = randInt(r, 6, 24); a = b * answer; op = '÷'; tag = '整数除法';
      } else {
        const c = randInt(r, 2, 9);
        a = randInt(r, 15, 60); b = randInt(r, 3, 9);
        answer = a + b * c; tag = '四则混合运算';
        expr = `${a} + ${b} × ${c}`;
      }
      if (!expr) expr = `${a} ${op} ${b}`;
    } else {
      // 5-6 年级：巧算、混合运算、整百乘除
      const pick = r();
      if (pick < 0.35) {
        a = randInt(r, 15, 64); b = randInt(r, 12, 35); answer = a * b; expr = `${a} × ${b}`; tag = '高年级乘法';
      } else if (pick < 0.7) {
        const k = randInt(r, 3, 12);
        const m1 = randInt(r, 12, 45);
        const m2 = 100 - m1;
        answer = k * 100;
        expr = `${k} × ${m1} + ${k} × ${m2}`;
        tag = '乘法分配律巧算';
      } else {
        b = randInt(r, 6, 18); answer = randInt(r, 12, 42); a = b * answer;
        expr = `${a} ÷ ${b}`;
        tag = '高年级除法';
      }
    }

    return {
      id: `ma-g${g}-${Math.floor(r() * 1e6)}`,
      grade: g,
      difficultyLevel: safeLevel,
      expr,
      answer,
      tag,
      options: [String(answer), String(answer + 1), String(Math.max(0, answer - 1)), String(answer + 10)]
    };
  }

  // 生成竖式计算题（加 / 减 / 乘），返回逐位信息用于竖式交互
  function generateVerticalProblem(opType, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const op = ['add', 'sub', 'mul'].includes(opType) ? opType : 'add';
    let a, b, answer, symbol, hint;

    if (op === 'add') {
      a = randInt(r, 128, 689);
      b = randInt(r, 136, 498);
      answer = a + b;
      symbol = '+';
      hint = '从个位加起，满十向前一位进 1！';
    } else if (op === 'sub') {
      a = randInt(r, 405, 962);
      b = randInt(r, 128, a - 35);
      answer = a - b;
      symbol = '−';
      hint = '从个位减起，不够减向前一位借 1 当 10！';
    } else {
      a = randInt(r, 24, 96);
      b = randInt(r, 3, 9);
      answer = a * b;
      symbol = '×';
      hint = '用一位数从个位起依次去乘两位数的每一位，注意进位！';
    }

    const ansDigits = String(answer).split('').map(Number);
    return {
      id: `vert-${op}-${a}-${b}`,
      op,
      symbol,
      a,
      b,
      answer,
      ansDigits,
      hint,
      expr: `${a} ${symbol} ${b}`
    };
  }

  function generateDailyChallenge(dateKey, grade) {
    const dk = dateKey || dateKeyOf();
    const rng = mulberry32(hashDateSeed(dk + ':g' + (grade || 3)));
    const items = [];
    for (let i = 0; i < 10; i++) {
      items.push(generateMentalProblem(grade || 3, rng));
    }
    return { dateKey: dk, grade: grade || 3, items };
  }

  function createEmptySave() {
    return {
      version: 1,
      bestSpeedScore: 0,
      bestCombo: 0,
      verticalSolved: 0,
      dailyCompleted: {},
      pkMatches: 0,
      pkChildWins: 0
    };
  }

  class MentalArenaEngine {
    constructor(storage, options) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (options && options.rng) || Math.random;
      this.saveData = this.load();
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        return {
          version: 1,
          bestSpeedScore: Number(raw.bestSpeedScore) || 0,
          bestCombo: Number(raw.bestCombo) || 0,
          verticalSolved: Number(raw.verticalSolved) || 0,
          dailyCompleted: raw.dailyCompleted && typeof raw.dailyCompleted === 'object' ? Object.assign({}, raw.dailyCompleted) : {},
          pkMatches: Number(raw.pkMatches) || 0,
          pkChildWins: Number(raw.pkChildWins) || 0
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.saveData));
        return true;
      } catch (_) {
        return false;
      }
    }

    generateAdaptiveProblem(grade) {
      const ad = Profile && typeof Profile.getAdaptiveDifficulty === 'function'
        ? Profile.getAdaptiveDifficulty(this.storage, 'math')
        : { level: 1 };
      return generateMentalProblem(grade, this.rng, ad.level);
    }

    recordProblemAnswer(problem, userAnswer, modeLabel, opts) {
      const o = opts || {};
      const num = Number(String(userAnswer).trim());
      const correct = Number.isFinite(num) && num === problem.answer;
      const isFirstAttempt = o.isFirstAttempt !== false;
      const payload = {
        game: 'mental-arena',
        question: {
          id: problem.id,
          subject: 'math',
          tag: problem.tag || modeLabel || '口算竞技',
          prompt: `${problem.expr} = ?`,
          options: problem.options || [String(problem.answer), String(problem.answer + 1)],
          answer: 0,
          explain: `${problem.expr} = ${problem.answer}`
        },
        isCorrect: correct,
        isFirstAttempt
      };
      if (isFirstAttempt && Number.isFinite(Number(o.responseMs)) && Number(o.responseMs) > 0) {
        payload.responseMs = Number(o.responseMs);
      }
      Profile.recordAnswer(this.storage, payload);
      return { correct, expected: problem.answer };
    }

    finishSpeedSession(score, maxCombo, correctCount) {
      if (score > this.saveData.bestSpeedScore) this.saveData.bestSpeedScore = score;
      if (maxCombo > this.saveData.bestCombo) this.saveData.bestCombo = maxCombo;
      this.save();
      const coins = Math.min(30, Math.max(5, correctCount * 2));
      Profile.grantIslandCoins(this.storage, coins);
      return { coins, bestSpeedScore: this.saveData.bestSpeedScore };
    }

    checkVerticalProblem(problem, enteredDigits) {
      const expected = problem.ansDigits;
      const digitResults = expected.map((exp, i) => ({
        index: i,
        expected: exp,
        actual: Number(enteredDigits[i]),
        ok: Number(enteredDigits[i]) === exp
      }));
      const allOk = digitResults.every(d => d.ok);
      const isFirstAttempt = !problem._checked;
      problem._checked = true;
      // 竖式计算属于慢思考逐位练习，不计速度，仅按首次正确率记录
      this.recordProblemAnswer(problem, allOk ? problem.answer : -999999, '竖式计算', { isFirstAttempt });
      if (allOk) {
        this.saveData.verticalSolved += 1;
        this.save();
        Profile.grantIslandCoins(this.storage, 8);
      }
      return { ok: allOk, digitResults, expectedAnswer: problem.answer };
    }

    completeDailyChallenge(dateKey, correctCount, totalCount, elapsedSec) {
      const dk = dateKey || dateKeyOf();
      const prev = this.saveData.dailyCompleted[dk];
      this.saveData.dailyCompleted[dk] = {
        correct: Math.max(prev ? prev.correct : 0, correctCount),
        total: totalCount,
        bestSec: prev ? Math.min(prev.bestSec, elapsedSec) : elapsedSec,
        completedAt: Date.now()
      };
      this.save();
      const reward = Profile.grantRewardOnce(this.storage, `mental-daily:${dk}`, {
        coins: 25,
        xp: 40,
        stars: 1
      });
      return { ok: true, dateKey: dk, reward };
    }

    recordPkMatch(childScore, parentScore) {
      this.saveData.pkMatches += 1;
      if (childScore >= parentScore) this.saveData.pkChildWins += 1;
      this.save();
      const coins = childScore >= parentScore ? 20 : 12;
      Profile.grantIslandCoins(this.storage, coins);
      return { coins, pkMatches: this.saveData.pkMatches, pkChildWins: this.saveData.pkChildWins };
    }
  }

  return {
    SAVE_KEY,
    dateKeyOf,
    generateMentalProblem,
    generateVerticalProblem,
    generateDailyChallenge,
    MentalArenaEngine
  };
});
