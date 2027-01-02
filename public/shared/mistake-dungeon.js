/* PlayLearn V11.4 · 错题变关卡引擎（同类变式 / 间隔复习 / 掌握度验证 / 首次成绩真实入档） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('./profile.js');
    const Questions = require('./questions.js');
    const Curriculum = require('./curriculum.js');
    module.exports = factory(Profile, Questions, Curriculum);
  } else {
    root.PlayLearnMistakeDungeon = factory(
      root.PlayLearnProfile,
      root.PlayLearnQuestions,
      root.PlayLearnCurriculum
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Curriculum) {
  function shuffleWithCorrect(correct, distractors, rng) {
    const r = rng || Math.random;
    const uniq = [String(correct)];
    for (const d of distractors) {
      const s = String(d);
      if (s && !uniq.includes(s)) uniq.push(s);
      if (uniq.length === 4) break;
    }
    let pad = 1;
    while (uniq.length < 4) {
      const cand = `${correct} (${pad})`;
      if (!uniq.includes(cand)) uniq.push(cand);
      pad += 1;
    }
    const tagged = uniq.map((text, idx) => ({ text, ok: idx === 0 }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return {
      options: tagged.map(x => x.text),
      answer: tagged.findIndex(x => x.ok)
    };
  }

  // 为任意错题生成真实「同类变式」题（绝不照搬原题干，同学科同知识点）
  function generateVariantQuestion(wrongItem, opts) {
    const o = opts || {};
    const rng = o.rng || Math.random;
    const seedIndex = Math.max(1, Number(o.variantIndex) || 1);
    const excludePrompts = new Set(Array.isArray(o.excludePrompts) ? o.excludePrompts : []);
    if (wrongItem && wrongItem.prompt) excludePrompts.add(wrongItem.prompt);

    const subject = wrongItem?.subject || 'math';
    const tag = wrongItem?.tag || '综合';
    const level = Number.isInteger(o.level) ? o.level : 1;

    // 1. 优先尝试教材知识点参数化生成器（数学精确生成同类新数值）
    if (subject === 'math' && Curriculum && typeof Curriculum.generateTagQuestions === 'function') {
      const gen = Curriculum.generateTagQuestions(tag, level, rng, 6);
      const picked = gen.find(q => !excludePrompts.has(q.prompt));
      if (picked) {
        return {
          ...picked,
          id: `var-${wrongItem.id}-${seedIndex}-${Math.floor(rng() * 10000)}`,
          tag,
          isVariant: true,
          sourceWrongId: wrongItem.id
        };
      }
    }

    // 2. 从现有全部年级包 + 内置题库抽取同学科同知识点不同题
    if (Questions && typeof Questions.listPacks === 'function') {
      const packIds = Questions.listPacks().map(p => p.id);
      const pool = Questions.getActivePool(subject, packIds)
        .filter(q => q.id !== wrongItem.id && !excludePrompts.has(q.prompt));
      const sameTag = pool.filter(q => q.tag === tag);
      const candidates = sameTag.length > 0 ? sameTag : (subject === 'math' ? [] : pool);
      if (candidates.length > 0) {
        const picked = candidates[Math.floor(rng() * candidates.length)];
        const shuffled = Questions.shuffleOptions(picked, rng);
        return {
          ...shuffled,
          id: `var-${wrongItem.id}-${seedIndex}-${picked.id}`,
          tag,
          isVariant: true,
          sourceWrongId: wrongItem.id
        };
      }
    }

    // 3. 数学兜底：解析原题算式或按常见知识点构造真实新数值变式
    if (subject === 'math') {
      const randInt = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
      const exprMatch = String(wrongItem.prompt || '').match(/(\d+)\s*([+\-−×x*÷/])\s*(\d+)/);
      let a = randInt(12, 58);
      let b = randInt(3, 19);
      let op = '+';
      if (exprMatch) {
        const rawOp = exprMatch[2];
        const oa = Number(exprMatch[1]);
        const ob = Number(exprMatch[3]);
        const deltaA = randInt(2, Math.max(4, Math.round(oa * 0.35))) * (rng() < 0.5 ? 1 : -1);
        const deltaB = randInt(1, Math.max(3, Math.round(ob * 0.35))) * (rng() < 0.5 ? 1 : -1);
        a = Math.max(6, oa + deltaA);
        b = Math.max(2, ob + deltaB);
        if (rawOp === '+' || rawOp === '-' || rawOp === '−') op = rawOp === '+' ? '+' : '−';
        else if (rawOp === '×' || rawOp === 'x' || rawOp === '*') op = '×';
        else op = '÷';
      } else if (/面积/.test(tag)) {
        const side = randInt(5, 13);
        const ans = side * side;
        const { options, answer } = shuffleWithCorrect(`${ans} 平方厘米`, [`${side * 4} 平方厘米`, `${ans + side} 平方厘米`, `${side * 2} 平方厘米`], rng);
        return {
          id: `var-${wrongItem.id}-${seedIndex}-area-${side}`,
          subject: 'math',
          tag,
          isVariant: true,
          sourceWrongId: wrongItem.id,
          prompt: `同类变式（面积）：正方形手工卡纸边长 ${side} 厘米，面积是多少平方厘米？`,
          options,
          answer,
          hints: ['正方形面积 = 边长 × 边长。'],
          explain: `${side} × ${side} = ${ans} 平方厘米。`
        };
      } else if (/小数/.test(tag)) {
        const x = randInt(5, 35) / 10;
        const y = randInt(6, 28) / 10;
        const ans = Math.round((x + y) * 10) / 10;
        const { options, answer } = shuffleWithCorrect(`${ans} 元`, [`${Math.round((ans + 0.5) * 10) / 10} 元`, `${Math.round(Math.max(0.2, ans - 0.5) * 10) / 10} 元`, `${Math.round((ans + 1) * 10) / 10} 元`], rng);
        return {
          id: `var-${wrongItem.id}-${seedIndex}-dec-${x}-${y}`,
          subject: 'math',
          tag,
          isVariant: true,
          sourceWrongId: wrongItem.id,
          prompt: `同类变式（小数）：橡皮 ${x} 元，尺子 ${y} 元，一共需要多少元？`,
          options,
          answer,
          hints: ['小数点对齐，先算角再算元。'],
          explain: `${x} + ${y} = ${ans} 元。`
        };
      }

      if (op === '÷') {
        const qAns = randInt(4, 15);
        b = Math.max(2, Math.min(9, b));
        a = qAns * b;
      } else if (op === '−' && b >= a) {
        a = a + b + 3;
      }
      const ans = op === '+' ? a + b : (op === '−' ? a - b : (op === '×' ? a * b : a / b));
      const { options, answer } = shuffleWithCorrect(String(ans), [String(ans + 2), String(Math.max(0, ans - 2)), String(ans + 10)], rng);
      return {
        id: `var-${wrongItem.id}-${seedIndex}-${a}-${b}`,
        subject: 'math',
        tag,
        isVariant: true,
        sourceWrongId: wrongItem.id,
        prompt: `同类变式（${tag}）：${a} ${op} ${b} = ?`,
        options,
        answer,
        hints: ['先看清运算符号，再仔细核对进退位或口诀。'],
        explain: `${a} ${op} ${b} = ${ans}。`
      };
    }

    // 4. 非数学最终兜底：重排原题选项 + 知识点反思检验
    const correctText = wrongItem.options?.[wrongItem.answer] || '正确选项';
    const others = (wrongItem.options || []).filter((_, idx) => idx !== wrongItem.answer);
    const { options, answer } = shuffleWithCorrect(correctText, others, rng);
    return {
      id: `var-${wrongItem.id}-${seedIndex}-check`,
      subject,
      tag,
      isVariant: true,
      sourceWrongId: wrongItem.id,
      prompt: `同类巩固（${tag}）：结合要点再辨析——${wrongItem.prompt}`,
      options,
      answer,
      hints: wrongItem.hints || [`回忆「${tag}」的核心规律。`],
      explain: wrongItem.explain || `正确答案是 ${correctText}。`
    };
  }

  function buildMistakeLevel(storage, opts) {
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date();
    const rng = o.rng || Math.random;
    const dueList = Profile.getDueWrongPool(storage, o.subject || null, now);
    const allWrong = Profile.getWrongPool(storage, o.subject || null, now);
    let target = null;
    if (o.wrongId) {
      target = allWrong.find(w => w.id === o.wrongId) || null;
    }
    if (!target) {
      target = dueList[0] || allWrong[0] || null;
    }
    if (!target) {
      return { ok: false, empty: true, reason: '当前没有错题，太棒了！去新关卡探索吧！' };
    }

    const level = Profile.getAdaptiveDifficulty(storage, target.subject, now).level ?? 1;
    const usedPrompts = [target.prompt];
    const v1 = generateVariantQuestion(target, { rng, variantIndex: 1, level, excludePrompts: usedPrompts });
    usedPrompts.push(v1.prompt);
    const v2 = generateVariantQuestion(target, { rng, variantIndex: 2, level, excludePrompts: usedPrompts });
    usedPrompts.push(v2.prompt);
    const bossQ = generateVariantQuestion(target, { rng, variantIndex: 3, level: Math.min(2, level + 1), excludePrompts: usedPrompts });

    const originalShuffled = Questions && typeof Questions.shuffleOptions === 'function'
      ? Questions.shuffleOptions(target, rng)
      : Object.assign({}, target);
    const isDue = (Number(target.nextReviewAt) || 0) <= now.getTime();

    return {
      ok: true,
      session: {
        id: `md-${Date.now()}-${Math.floor(rng() * 10000)}`,
        wrongItem: target,
        isDue,
        srsBefore: Profile.formatSrsStatus(target, now),
        currentStageIndex: 0,
        completed: false,
        masteryVerified: false,
        srsResult: null,
        reward: null,
        stages: [
          {
            key: 'review',
            title: '第 1 关 · 原题拆解复查',
            badge: '原题复查',
            allowHint: true,
            question: originalShuffled,
            attempts: 0,
            hintUsed: false,
            firstTryCorrect: null,
            solved: false
          },
          {
            key: 'variant-1',
            title: '第 2 关 · 同类变式实战 A',
            badge: '同类变式',
            allowHint: true,
            question: v1,
            attempts: 0,
            hintUsed: false,
            firstTryCorrect: null,
            solved: false
          },
          {
            key: 'variant-2',
            title: '第 3 关 · 同类变式实战 B',
            badge: '同类变式',
            allowHint: true,
            question: v2,
            attempts: 0,
            hintUsed: false,
            firstTryCorrect: null,
            solved: false
          },
          {
            key: 'mastery-boss',
            title: '首领关 · 独立掌握度验证',
            badge: '掌握度验证（无提示首答）',
            allowHint: false,
            question: bossQ,
            attempts: 0,
            hintUsed: false,
            firstTryCorrect: null,
            solved: false
          }
        ]
      }
    };
  }

  function submitMistakeStageAnswer(storage, session, optionIndex, opts) {
    if (!session || session.completed) {
      return { ok: false, error: '当前错题关卡已结束' };
    }
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date();
    const stage = session.stages[session.currentStageIndex];
    if (!stage) return { ok: false, error: '关卡阶段无效' };

    const isFirstAttempt = stage.attempts === 0;
    const usedHint = Boolean(o.usedHint || stage.hintUsed);
    if (usedHint) stage.hintUsed = true;
    stage.attempts += 1;
    const correct = Number(optionIndex) === stage.question.answer;

    if (isFirstAttempt) {
      stage.firstTryCorrect = correct;
    }

    // 真实首次成绩入档：第 1 关原题先不提前推进 SRS，放到首领验证关后按掌握度统一结算 SRS
    if (stage.key !== 'review') {
      Profile.recordAnswer(storage, {
        game: 'mistake-dungeon',
        question: stage.question,
        isCorrect: correct,
        isFirstAttempt,
        usedHint,
        responseMs: o.responseMs,
        rewardId: `md:${session.id}:${stage.key}`,
        now
      });
    } else if (!correct && isFirstAttempt) {
      // 原题复查若再次首答失误，真实记入错题回归与首答统计
      Profile.recordAnswer(storage, {
        game: 'mistake-dungeon',
        question: session.wrongItem,
        isCorrect: false,
        isFirstAttempt: true,
        usedHint,
        responseMs: o.responseMs,
        now
      });
    }

    if (!correct) {
      return {
        ok: true,
        correct: false,
        isFirstAttempt,
        explain: stage.question.explain,
        stage,
        session
      };
    }

    stage.solved = true;
    if (session.currentStageIndex + 1 < session.stages.length) {
      session.currentStageIndex += 1;
      return {
        ok: true,
        correct: true,
        isFirstAttempt,
        advanced: true,
        explain: stage.question.explain,
        stage,
        session
      };
    }

    // 全部 4 关通关：检验掌握度（首领验证关独立首答正确且变式至少 1 题首答正确）
    session.completed = true;
    const bossStage = session.stages[3];
    const variantFirstCorrect = [session.stages[1], session.stages[2]].filter(s => s.firstTryCorrect).length;
    const masteryVerified = Boolean(bossStage.firstTryCorrect && !bossStage.hintUsed && variantFirstCorrect >= 1);
    session.masteryVerified = masteryVerified;

    // 按真实掌握度与 SRS 到期状态结算原错题：未到期不跳级；验证通过则推进 SRS 阶段；未通过则不推进
    const profRes = Profile.recordAnswer(storage, {
      game: 'mistake-dungeon',
      question: session.wrongItem,
      isCorrect: masteryVerified,
      isFirstAttempt: true,
      usedHint: !masteryVerified,
      responseMs: o.responseMs,
      rewardId: `md-verify:${session.id}:${session.wrongItem.id}`,
      now
    });
    session.srsResult = profRes?._srsEvent || null;
    session.reward = Profile.grantRewardOnce(storage, `md-clear:${session.id}`, {
      coins: masteryVerified ? 30 : 12,
      xp: masteryVerified ? 45 : 18,
      stars: masteryVerified ? 1 : 0
    }, now);

    return {
      ok: true,
      correct: true,
      isFirstAttempt,
      completed: true,
      masteryVerified,
      srsResult: session.srsResult,
      reward: session.reward,
      explain: stage.question.explain,
      stage,
      session
    };
  }

  return {
    generateVariantQuestion,
    buildMistakeLevel,
    submitMistakeStageAnswer
  };
});
