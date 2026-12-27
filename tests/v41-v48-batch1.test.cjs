const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const Backup = require('../public/shared/backup.js');
const Sprites60 = require('../public/shared/sprites-60.js');
const { SpriteDexEngine } = require('../public/games/sprite-dex/game.js');
const { MathTDEngine, TOWER_TYPES, MATH_MODES } = require('../public/games/math-td/game.js');
const { PoetryJianghuEngine } = require('../public/games/poetry-jianghu/game.js');
const { WeeklyChallengeEngine } = require('../public/games/weekly-challenge/game.js');

function createMemoryStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V4.1: Sprite Codex has 60 unique sprites across 4 rarities/subjects, captures by quiz, evolves by knowledge mastery, trains skills, and runs parent-child battles', () => {
  assert.equal(Sprites60.SPRITES.length, 60);
  const ids = new Set(Sprites60.SPRITES.map(s => s.id));
  assert.equal(ids.size, 60);
  const byRarity = { common: 0, rare: 0, epic: 0, legendary: 0 };
  const bySubject = { chinese: 0, math: 0, english: 0, science: 0 };
  for (const s of Sprites60.SPRITES) {
    byRarity[s.rarity] += 1;
    bySubject[s.subject] += 1;
    assert.equal(s.stages.length, 3);
  }
  assert.deepEqual(bySubject, { chinese: 15, math: 15, english: 15, science: 15 });
  assert.equal(byRarity.legendary, 4);
  assert.ok(byRarity.common > 0 && byRarity.rare > 0 && byRarity.epic > 0);

  // 属性克制校验
  assert.equal(Sprites60.getTypeEffectiveness('chinese', 'english').multiplier, 1.35);
  assert.equal(Sprites60.getTypeEffectiveness('english', 'math').multiplier, 1.35);
  assert.equal(Sprites60.getTypeEffectiveness('math', 'science').multiplier, 1.35);
  assert.equal(Sprites60.getTypeEffectiveness('science', 'chinese').multiplier, 1.35);
  assert.equal(Sprites60.getTypeEffectiveness('english', 'chinese').multiplier, 0.8);

  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T10:00:00.000Z');
  const dex = new SpriteDexEngine({ rng: () => 0.1, storage });

  // 答题捕捉普通语文精灵（1 题收服）
  const enc = dex.startEncounter('chinese', t0, 'sp-ch-01');
  assert.equal(enc.ok, true);
  const cap = dex.submitCaptureAnswer(enc.encounter.question.answer, t0);
  assert.equal(cap.ok, true);
  assert.equal(cap.captured, true);
  assert.equal(cap.isNew, true);

  // 未达知识点掌握度与等级时，不能进化
  const evoFail = dex.evolveSprite('sp-ch-01', t0);
  assert.equal(evoFail.ok, false);

  // 累积语文知识点答对数 + 培养技能升级至 Lv.3
  for (let i = 0; i < 4; i++) {
    Profile.recordAnswer(storage, {
      question: { id: `evo-ch-${i}`, subject: 'chinese', tag: '古诗', prompt: `p${i}`, options: ['A', 'B'], answer: 0 },
      isCorrect: true, game: 'sprite-dex', now: t0
    });
  }
  Profile.grantIslandCoins(storage, 200, 'train-budget', t0);
  assert.equal(dex.trainSkill('sp-ch-01', t0).ok, true);
  assert.equal(dex.trainSkill('sp-ch-01', t0).ok, true);
  assert.equal(dex.trainSkill('sp-ch-01', t0).ok, true);

  // 达标后进化为 2 阶形态
  const evoOk = dex.evolveSprite('sp-ch-01', t0);
  assert.equal(evoOk.ok, true);
  assert.equal(evoOk.stage, 2);
  assert.equal(evoOk.newName, '青竹侠');

  // 设置跟随伙伴 & 亲子对战（家长答题不污染孩子记录）
  assert.equal(dex.setPartner('sp-ch-01', t0).ok, true);
  const bStart = dex.startParentChildBattle({ childSpriteId: 'sp-ch-01', parentSpriteId: 'sp-en-01', now: t0 });
  assert.equal(bStart.ok, true);
  assert.equal(bStart.battle.child.effectiveness.multiplier, 1.35);
  const childTurn = dex.submitBattleAction(bStart.battle.question.answer, false, t0);
  assert.equal(childTurn.ok, true);
  assert.ok(childTurn.damage > 0);
  const childDailyBeforeParent = Profile.getSummary(storage, t0).dailyTotal;
  const parentTurn = dex.submitBattleAction(bStart.battle.question.answer, false, t0);
  assert.equal(parentTurn.ok, true);
  assert.equal(Profile.getSummary(storage, t0).dailyTotal, childDailyBeforeParent);

  // 档案隔离 & 备份恢复
  Profile.createProfile(storage, { name: '二宝', avatar: '🐼', gradePackId: 'grade1-starter' });
  assert.equal(new SpriteDexEngine({ storage }).getState({}, t0).ownedCount, 0);

  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  Profile.switchProfile(reopened, 'default');
  const restoredState = new SpriteDexEngine({ storage: reopened }).getState({}, t0);
  assert.equal(restoredState.ownedCount, 1);
  assert.equal(restoredState.activePartner.displayName, '青竹侠');
});

test('V4.3: Math Tower Defense supports free placement, waves, Boss, pause-to-answer, all 6 math modes, isolation and backup', () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T10:30:00.000Z');
  const td = new MathTDEngine({ rng: () => 0.25, storage });

  // 道路不能建塔，草地可自由建塔
  assert.equal(td.placeTower(0, 1, 'arrow').ok, false);
  const placed = td.placeTower(2, 2, 'arrow');
  assert.equal(placed.ok, true);
  assert.equal(td.state.towers.length, 1);

  // 开第 1 波后测试暂停答题与全部 6 种数学机制
  assert.equal(td.startNextWave().ok, true);
  assert.equal(td.state.status, 'playing');
  td.tick(0.25); // 刷出敌人

  for (const mode of Object.keys(MATH_MODES)) {
    const qOpen = td.openMathQuiz(mode);
    assert.equal(qOpen.ok, true);
    assert.equal(td.state.status, 'paused', `opening ${mode} quiz must pause battlefield`);
    const qRes = td.submitMathQuiz(qOpen.quiz.question.answer, t0);
    assert.equal(qRes.ok, true);
    assert.equal(qRes.correct, true);
    assert.equal(td.state.status, 'playing', 'battlefield must resume after quiz');
  }
  assert.ok(td.state.gold > 150);
  assert.ok(td.state.damageMultiplier > 1.0);
  assert.ok(td.state.rangeMultiplier > 1.0);
  assert.ok(td.record.totalSolved >= 6);

  // 升级塔 + 打完一波推进状态
  assert.equal(td.upgradeTower(placed.tower.id).ok, true);
  for (let i = 0; i < 200 && td.state.status === 'playing'; i++) {
    td.tick(0.15);
  }
  assert.ok(td.record.bestWave >= 1);

  // 档案隔离 & 备份恢复
  Profile.createProfile(storage, { name: '妹妹', avatar: '🎀', gradePackId: 'grade2-bridge' });
  assert.equal(new MathTDEngine({ storage }).record.totalSolved, 0);

  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  const imp = Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imp.restoredMathTd, true);
  Profile.switchProfile(reopened, 'default');
  assert.ok(new MathTDEngine({ storage: reopened }).record.totalSolved >= 6);
});

test('V4.4: Poetry Jianghu runs Feihua, Chain, Idiom, and Poem Completion with profile sync and backup', () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T11:00:00.000Z');
  const pj = new PoetryJianghuEngine({ rng: () => 0.3, storage });

  for (const mode of ['feihua', 'chain', 'idiom', 'complete']) {
    const st = pj.startMode(mode, { keyword: '月' });
    assert.equal(st.ok, true);
    while (pj.getCurrentRound()) {
      const cur = pj.getCurrentRound();
      const res = pj.submitAnswer(cur.answer, t0);
      assert.equal(res.ok, true);
      assert.equal(res.correct, true);
    }
    assert.equal(pj.record.modeClears[mode], 1);
  }
  assert.equal(pj.record.totalSolved, 20);
  assert.ok(Profile.getSummary(storage, t0).dailyTotal >= 20);

  // 飞花令自由输入校验
  pj.startMode('feihua', { keyword: '春' });
  assert.equal(pj.submitFeihuaText('白日依山尽', t0).ok, false);
  assert.equal(pj.submitFeihuaText('春风又绿江南岸', t0).ok, true);

  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  const imp = Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(imp.restoredPoetryJianghu, true);
  assert.ok(new PoetryJianghuEngine({ storage: reopened }).record.totalSolved >= 21);
});

test('V4.8: Weekly Challenge tracks real multi-profile learning progress, family goal, outfits, and idempotent rewards', () => {
  const storage = createMemoryStorage();
  const t0 = new Date('2026-12-27T12:00:00.000Z');
  const wc = new WeeklyChallengeEngine({ rng: () => 0.2, storage });

  const s0 = wc.getState(t0);
  assert.equal(s0.tasks.length, 3);
  assert.equal(wc.claimTaskReward('wk-effective', t0).ok, false);

  // 真实完成 12 题（覆盖当周主题学科 + 2 款游戏）
  const focusSubj = s0.theme.focusSubject;
  for (let i = 0; i < 12; i++) {
    Profile.recordAnswer(storage, {
      question: {
        id: `wk-q-${i}`,
        subject: i < 6 ? focusSubj : 'math',
        tag: '本周测试',
        prompt: `q${i}`,
        options: ['A', 'B'],
        answer: 0
      },
      isCorrect: true,
      game: i < 6 ? 'poetry-jianghu' : 'math-td',
      now: t0
    });
  }

  const s1 = wc.getState(t0);
  assert.equal(s1.tasks[0].done, true);
  assert.equal(s1.tasks[1].done, true);
  assert.equal(s1.tasks[2].done, true);

  // 幂等领奖：第一次成功并解锁限定装扮，第二次拒绝重复领取
  const c1 = wc.claimTaskReward('wk-effective', t0);
  assert.equal(c1.ok, true);
  assert.ok(c1.unlockedOutfit);
  const coinsAfter = Profile.loadProfile(storage, t0).islandHome.coins;
  const cDup = wc.claimTaskReward('wk-effective', t0);
  assert.equal(cDup.ok, false);
  assert.equal(cDup.duplicate, true);
  assert.equal(Profile.loadProfile(storage, t0).islandHome.coins, coinsAfter);

  // 家庭协作目标：家长协力答题补足到 20 点并幂等领奖
  for (let i = 0; i < 4; i++) {
    const pq = wc.startParentCoopQuestion(t0);
    const pr = wc.submitParentCoopAnswer(pq.question.answer, t0);
    assert.equal(pr.ok, true);
    assert.equal(pr.correct, true);
  }
  const famClaim = wc.claimFamilyReward(t0);
  assert.equal(famClaim.ok, true);
  assert.equal(famClaim.unlockedOutfit.id, 'outfit-cosmos-wings');
  assert.equal(wc.claimFamilyReward(t0).duplicate, true);

  // 穿戴装扮 & 备份恢复
  assert.equal(wc.equipOutfit('outfit-cosmos-wings', t0).ok, true);
  const exported = Backup.exportBackup(storage, t0);
  const reopened = createMemoryStorage();
  Backup.importBackup(reopened, JSON.stringify(exported), { mode: 'replace' });
  assert.equal(new WeeklyChallengeEngine({ storage: reopened }).getState(t0).equippedOutfit.id, 'outfit-cosmos-wings');
});
