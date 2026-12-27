const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const { BlockAcademyEngine } = require('../public/games/block-academy/game.js');
const { GameEngine: IslandEngine } = require('../public/games/island-adventure/game.js');
const { SpiritAutochessEngine } = require('../public/games/spirit-autochess/game.js');
const { MeteorQuizEngine } = require('../public/games/meteor-quiz/game.js');
const { WordDuelEngine } = require('../public/games/word-duel/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V3.0: personalized daily tasks adapt to due wrong questions and award XP & stars idempotently', () => {
  const storage = createMemoryStorage();
  const day = new Date('2026-12-27T09:00:00.000Z');
  Profile.setDailyGoal(storage, 10, day);

  // 先产生 1 道到期错题
  const wrongQ = {
    id: 'm3-wrong-1', subject: 'math', tag: '周长',
    prompt: '正方形边长 5 厘米，周长是多少？', options: ['20厘米', '25厘米', '10厘米', '15厘米'], answer: 0
  };
  Profile.recordAnswer(storage, { question: wrongQ, isCorrect: false, game: 'meteor-quiz', now: day });

  // 生成今日个性化任务：任务 1 应自动指向到期错题复习，任务 2 独立有效答题 5 题，任务 3 单词大战热身
  const plan0 = Profile.getDailyTasks(storage, day);
  assert.equal(plan0.tasks.length, 3);
  assert.equal(plan0.tasks[0].kind, 'wrong-review');
  assert.equal(plan0.tasks[0].href, 'games/meteor-quiz/?mode=wrong');
  assert.equal(plan0.tasks[1].kind, 'effective-answers');
  assert.equal(plan0.tasks[2].kind, 'word-duel');

  // 完成任务 1（独立答对到期错题）
  Profile.recordAnswer(storage, { question: wrongQ, isCorrect: true, game: 'meteor-quiz', now: day });
  const plan1 = Profile.getDailyTasks(storage, day);
  assert.equal(plan1.tasks[0].done, true);

  // 在单词大战完成 5 词（同时推进任务 2 和任务 3）
  for (let i = 0; i < 5; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `wd-t-${i}`, subject: 'english', tag: '单词·动物', prompt: `word ${i}`, options: ['A', 'B'], answer: 0 },
      isCorrect: true, game: 'word-duel', now: day
    });
  }

  const planDone = Profile.getDailyTasks(storage, day);
  assert.equal(planDone.completedCount, 3);
  assert.equal(planDone.allCompleted, true);
  assert.equal(planDone.bonusClaimed, true);

  // 重复读取今日任务不会重复发放奖励（幂等）
  const growthAfter = Profile.getGrowthProfile(storage, day);
  assert.ok(growthAfter.xp >= 150, `expected >= 150 XP with mission bonuses, got ${growthAfter.xp}`);
  assert.ok(growthAfter.level >= 2);
  assert.ok(growthAfter.stars >= 5);
  const planAgain = Profile.getDailyTasks(storage, day);
  const growthAgain = Profile.getGrowthProfile(storage, day);
  assert.equal(growthAgain.xp, growthAfter.xp);
  assert.equal(growthAgain.stars, growthAfter.stars);
  assert.equal(planAgain.completedCount, 3);
});

test('V3.0: cross-game growth tracks all 5 real games, unlocks five-game badge, isolates profiles, and survives backup', () => {
  const storage = createMemoryStorage();
  const now = new Date('2026-12-27T12:00:00.000Z');

  // 依次走真实游戏引擎入口在 5 款游戏中各完成至少 1 次答题
  const block = new BlockAcademyEngine({ rng: () => 0.1, storage });
  block.startBonus('chest', 'math');
  block.submitQuizAnswer(block.state.quiz.question.answer);

  const island = new IslandEngine({ rng: () => 0, storage });
  island.rollDice();
  island.submitAnswer(island.state.encounter.question.answer);

  const chess = new SpiritAutochessEngine({ rng: () => 0.2, storage });
  const cq = chess.startQuiz('gold', 'science');
  chess.submitQuizAnswer(cq.quiz.question.answer);

  const meteor = new MeteorQuizEngine({ rng: () => 0.2, storage });
  meteor.startRun({ duration: 60, subjectFilter: 'chinese' });
  meteor.submitAnswer(meteor.state.meteor.question.answer);

  const wd = new WordDuelEngine({ rng: () => 0.2, storage });
  wd.startBattle({ mode: 'solo', stage: 1, gradeRange: 'g12' });
  for (let i = 0; i < 10 && wd.state.status === 'playing'; i++) {
    wd.submitAnswer('p1', wd.state.p1.question.answer);
  }

  const growth = Profile.getGrowthProfile(storage, now);
  assert.equal(growth.playedGameCount, 5);
  assert.equal(growth.totalGameCount, 5);
  assert.ok(growth.xp > 100);
  assert.ok(growth.level >= 2);

  const badges = Object.fromEntries(Profile.getAchievements(storage, now).map(b => [b.id, b]));
  assert.equal(badges['five-game-explorer'].unlocked, true);
  assert.equal(badges['word-duelist'].unlocked, true);

  // 新建二宝档案：成长等级与任务完全独立，不会串档
  const p2 = Profile.createProfile(storage, { name: '二宝', avatar: '🐼', gradePackId: 'grade1-starter' });
  assert.equal(p2.ok, true);
  const g2 = Profile.getGrowthProfile(storage, now);
  assert.equal(g2.xp, 0);
  assert.equal(g2.level, 1);
  assert.equal(g2.playedGameCount, 0);

  // 完整备份与重开恢复保留双档案成长体系
  const exported = Backup.exportBackup(storage, now);
  const reopened = createMemoryStorage();
  Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(Profile.getGrowthProfile(reopened, now).xp, 0);
  Profile.switchProfile(reopened, 'default');
  assert.equal(Profile.getGrowthProfile(reopened, now).xp, growth.xp);
  assert.equal(Profile.getGrowthProfile(reopened, now).playedGameCount, 5);
});
