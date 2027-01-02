/* PlayLearn V12.0 · 每日 15 分钟学习冒险引擎
 * 四段闭环：3 分钟到期复习 → 5 分钟教材闯关 → 5 分钟自由挑战 → 2 分钟精灵/家园奖励 + 学习总结与护眼自然结束
 * 全部答题真实入档，跨刷新恢复当日进度，幂等发奖，严格多档案隔离
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('./profile.js');
    const Questions = require('./questions.js');
    const Curriculum = require('./curriculum.js');
    const MistakeDungeon = require('./mistake-dungeon.js');
    const Sprites = require('./sprites-60.js');
    module.exports = factory(Profile, Questions, Curriculum, MistakeDungeon, Sprites);
  } else {
    root.PlayLearnDailyAdventure = factory(
      root.PlayLearnProfile,
      root.PlayLearnQuestions,
      root.PlayLearnCurriculum,
      root.PlayLearnMistakeDungeon,
      root.PlayLearnSprites60
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions, Curriculum, MistakeDungeon, Sprites) {
  const PHASES = [
    { id: 'review', index: 0, minutes: 3, target: 3, icon: '🧹', title: '建议 3 分钟 · 到期复习', desc: '先用同类变式巩固到期错题，打牢记忆地基' },
    { id: 'curriculum', index: 1, minutes: 5, target: 4, icon: '📘', title: '建议 5 分钟 · 教材闯关', desc: '紧跟所选教材章节与知识点，真实统计首答并推进进度' },
    { id: 'challenge', index: 2, minutes: 5, target: 4, icon: '⚡', title: '建议 5 分钟 · 自由挑战', desc: '按动态难度精选跨学科趣味题或进入 5 款主打游戏' },
    { id: 'reward', index: 3, minutes: 2, target: 1, icon: '🏡', title: '建议 2 分钟 · 精灵与家园奖励', desc: '喂养精灵伙伴、领取家园金币，生成今日总结并护眼休息' }
  ];

  function dateKey(now) {
    const d = now instanceof Date ? now : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function createEmptyDay(today) {
    return {
      date: today,
      phaseIndex: 0,
      phases: {
        review: { answered: 0, correct: 0, target: 3, done: false },
        curriculum: { answered: 0, correct: 0, target: 4, done: false },
        challenge: { answered: 0, correct: 0, target: 4, done: false },
        reward: { claimed: false, spriteExp: 0, homeCoins: 0, done: false }
      },
      completed: false,
      completedAt: 0,
      totalSeconds: 0,
      summary: null
    };
  }

  function getTodayAdventure(storage, now) {
    const today = dateKey(now);
    const profile = Profile.loadProfile(storage, now);
    const saved = profile.dailyAdventure;
    if (saved && saved.date === today && saved.phases) {
      return saved;
    }
    return createEmptyDay(today);
  }

  function saveTodayAdventure(storage, state, now) {
    const profile = Profile.loadProfile(storage, now);
    profile.dailyAdventure = state;
    return Profile.saveProfile(storage, profile);
  }

  function drawPhaseQuestion(storage, phaseId, opts) {
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date();
    const rng = o.rng || Math.random;
    const recentIds = Array.isArray(o.recentIds) ? o.recentIds : [];

    if (phaseId === 'review') {
      const due = Profile.getDueWrongPool(storage, null, now);
      const wrong = due.length > 0 ? due : Profile.getWrongPool(storage, null, now);
      if (wrong.length > 0) {
        const base = wrong.find(w => !recentIds.includes(w.id)) || wrong[0];
        if (MistakeDungeon && typeof MistakeDungeon.generateVariantQuestion === 'function' && rng() < 0.65) {
          return MistakeDungeon.generateVariantQuestion(base, { rng, variantIndex: recentIds.length + 1 });
        }
        return Questions.shuffleOptions(base, rng);
      }
      return Questions.pickQuestion('math', { rng, storage, recentIds, now });
    }

    if (phaseId === 'curriculum') {
      const profile = Profile.loadProfile(storage, now);
      const course = profile.study?.course;
      const hasSelectedCourse = Boolean(course && course.subject && Array.isArray(course.tags) && course.tags.length > 0);
      const effectiveCourse = hasSelectedCourse
        ? course
        : { pack: 'grade3-core', subject: 'math', book: '人教版', term: '上册', unit: '三年级上册体验范围', tags: ['时间换算', '万以内加减', '测量'] };
      const subj = effectiveCourse.subject || 'math';
      if (Curriculum) {
        const pool = Curriculum.getCourseQuestionPool(
          effectiveCourse,
          { level: Profile.getAdaptiveDifficulty(storage, subj, now).level, rng }
        );
        const fresh = pool.filter(q => !recentIds.includes(q.id));
        const list = fresh.length ? fresh : pool;
        if (list.length > 0) {
          const picked = Questions.shuffleOptions(list[Math.floor(rng() * list.length)], rng);
          return Object.assign(picked, {
            fromCurriculum: hasSelectedCourse,
            curriculumUnit: effectiveCourse.unit || ''
          });
        }
      }
      return Questions.pickQuestion(subj, { rng, storage, recentIds, now });
    }

    // challenge: 按动态难度与薄弱/均衡学科抽题
    const subjects = ['math', 'chinese', 'english', 'science'];
    const subj = o.subject && subjects.includes(o.subject)
      ? o.subject
      : subjects[Math.floor(rng() * subjects.length)];
    return Questions.pickQuestion(subj, {
      rng,
      storage,
      enabledPacks: Profile.getEnabledPacks(storage, now),
      customQuestions: Profile.getCustomQuestions(storage, null, now),
      recentIds,
      now
    });
  }

  function recordPhaseAnswer(storage, phaseId, question, optionIndex, opts) {
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date();
    const state = getTodayAdventure(storage, now);
    const pState = state.phases[phaseId];
    if (!pState || phaseId === 'reward') {
      return { ok: false, error: '当前阶段不支持答题' };
    }
    const correct = Number(optionIndex) === question.answer;
    const isFirstAttempt = o.isFirstAttempt !== false;

    Profile.recordAnswer(storage, {
      game: 'daily-adventure',
      question,
      isCorrect: correct,
      isFirstAttempt,
      usedHint: Boolean(o.usedHint),
      responseMs: o.responseMs,
      rewardId: `da:${state.date}:${phaseId}:${pState.answered}:${question.id}`,
      now
    });

    if (isFirstAttempt) {
      pState.answered += 1;
      if (correct) pState.correct += 1;
      if (Number.isFinite(Number(o.responseMs))) {
        state.totalSeconds += Math.max(2, Math.round(Number(o.responseMs) / 1000));
      }
      if (pState.answered >= pState.target) {
        pState.done = true;
        if (state.phaseIndex < 3 && PHASES[state.phaseIndex]?.id === phaseId) {
          state.phaseIndex += 1;
        }
        // V12.0 联动 V11.3：若家长已启用教材进度且在每日冒险中完成了真实教材闯关首答，同步记录该章节第 1 关进度
        if (phaseId === 'curriculum' && Curriculum) {
          const activeCurr = Curriculum.getActiveCurriculum(storage);
          if (activeCurr) {
            const camp = Curriculum.buildChapterCampaign(storage, activeCurr);
            const nextStage = camp.stages.find(s => !s.isBoss && !s.cleared);
            if (nextStage && pState.answered >= nextStage.targetCorrect) {
              Curriculum.recordCurriculumStageResult(storage, {
                course: activeCurr,
                chapterKey: activeCurr.chapterKey,
                stageKey: nextStage.stageKey,
                stage: nextStage.index,
                isBoss: false,
                gameId: 'daily-adventure',
                expectedProfileId: Profile.getActiveProfileId(storage),
                firstAttemptTotal: pState.answered,
                firstAttemptCorrect: pState.correct,
                passed: true,
                now
              });
            }
          }
        }
      }
      saveTodayAdventure(storage, state, now);
    }

    return {
      ok: true,
      correct,
      explain: question.explain,
      phaseDone: pState.done,
      state
    };
  }

  function completeRewardAndWrapUp(storage, opts) {
    const o = opts || {};
    const now = o.now instanceof Date ? o.now : new Date();
    const state = getTodayAdventure(storage, now);
    const today = state.date;

    const totalAnswered = (state.phases.review?.answered || 0) +
      (state.phases.curriculum?.answered || 0) +
      (state.phases.challenge?.answered || 0);
    const totalCorrect = (state.phases.review?.correct || 0) +
      (state.phases.curriculum?.correct || 0) +
      (state.phases.challenge?.correct || 0);
    const firstTryRate = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 100;

    let rewardGranted = false;
    let partnerName = '星芽伙伴';
    const profile = Profile.loadProfile(storage, now);

    if (!state.phases.reward.claimed) {
      // 精灵成长联动
      const codex = profile.spriteCodex || Profile.createEmptySpriteCodex();
      const pid = codex.activePartnerId || Object.keys(codex.owned || {})[0] || null;
      if (pid && codex.owned[pid]) {
        codex.owned[pid].exp = (codex.owned[pid].exp || 0) + 35;
        codex.owned[pid].bond = Math.min(100, (codex.owned[pid].bond || 10) + 8);
        if (codex.owned[pid].exp >= codex.owned[pid].level * 50) {
          codex.owned[pid].level = Math.min(20, codex.owned[pid].level + 1);
        }
        const def = Sprites && typeof Sprites.getSpriteById === 'function' ? Sprites.getSpriteById(pid) : null;
        if (def) partnerName = Sprites.getStageDisplay(def, codex.owned[pid].stage).name;
      }
      profile.spriteCodex = codex;

      // 赛季积分联动
      profile.weeklyChallenge = profile.weeklyChallenge || Profile.createEmptyWeeklyChallenge();
      profile.weeklyChallenge.seasonPoints = (profile.weeklyChallenge.seasonPoints || 0) + 40;

      Profile.saveProfile(storage, profile);
      const grant = Profile.grantRewardOnce(storage, `daily-adventure-15m:${today}`, {
        coins: 45,
        xp: 60,
        stars: 2
      }, now);
      rewardGranted = Boolean(grant && grant.ok && !grant.duplicate);

      state.phases.reward = {
        claimed: true,
        spriteExp: 35,
        homeCoins: 45,
        partnerName,
        done: true
      };
    } else {
      partnerName = state.phases.reward.partnerName || partnerName;
    }

    state.phaseIndex = 4;
    state.completed = true;
    state.completedAt = now.getTime();
    state.summary = {
      date: today,
      totalAnswered,
      totalCorrect,
      firstTryRate,
      partnerName,
      homeCoins: 45,
      spriteExp: 35,
      restMessage: '今天的 15 分钟星海学习冒险圆满完成啦！请让眼睛眺望远方休息 5 分钟，明天继续精彩旅程！'
    };
    saveTodayAdventure(storage, state, now);

    return { ok: true, rewardGranted, state, summary: state.summary };
  }

  function getWorldLinkageSnapshot(storage, now) {
    const profile = Profile.loadProfile(storage, now);
    const adventure = getTodayAdventure(storage, now);
    const growth = Profile.getGrowthProfile(storage, now);
    const dueWrong = Profile.getDueWrongPool(storage, null, now).length;
    const campaign = Curriculum ? Curriculum.buildChapterCampaign(storage) : null;
    const marks = profile.study?.world?.marks || {};
    const worldStars = Object.values(marks).reduce((s, v) => s + (Number(v) || 0), 0);
    const homeLevels = Object.values(profile.islandHome?.buildings || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    const spritesOwned = Object.keys(profile.spriteCodex?.owned || {}).length;
    const seasonPoints = profile.weeklyChallenge?.seasonPoints || 0;

    const activeCourse = profile.study?.course;
    const hasSelectedCourse = Boolean(activeCourse && activeCourse.subject && Array.isArray(activeCourse.tags) && activeCourse.tags.length > 0);
    return {
      adventure,
      phases: PHASES,
      suggestedTotalMinutes: 15,
      hasSelectedCourse,
      activeCourseSummary: hasSelectedCourse
        ? `${activeCourse.book || '玩学原创'} · ${activeCourse.unit || ''}（${activeCourse.tags.slice(0, 3).join(' / ')}）`
        : '默认体验范围（三年级上册：时间换算 / 万以内加减 / 测量，可在教材进度自定义）',
      growth,
      dueWrong,
      campaign,
      worldStars,
      homeLevels,
      coins: profile.islandHome?.coins || 0,
      spritesOwned,
      seasonPoints,
      activePartnerId: profile.spriteCodex?.activePartnerId || null
    };
  }

  return {
    PHASES,
    getTodayAdventure,
    drawPhaseQuestion,
    recordPhaseAnswer,
    completeRewardAndWrapUp,
    getWorldLinkageSnapshot
  };
});
