const test = require('node:test');
const assert = require('node:assert/strict');
const Profile = require('../public/shared/profile.js');
const AIEngine = require('../public/shared/ai-engine.js');
const Backup = require('../public/shared/backup.js');
const Storybook = require('../public/games/ai-storybook/game.js');
const Music = require('../public/games/music-academy/game.js');
const Shop = require('../public/games/little-shop/game.js');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('V5.6: AI Storybook creates bilingual local stories offline, enforces parent AI consent, works with mocked AI endpoint (no real keys/child data), and survives backup', async () => {
  const storage = createMemoryStorage();
  const engine = new Storybook.AIStorybookEngine(storage);

  // 1. Offline local story creation + original SVG illustration
  const localRes = await engine.generateStory({
    heroName: '小云',
    species: 'fox',
    accessory: 'crown',
    themeId: 'space',
    useAi: false
  });
  assert.equal(localRes.ok, true);
  assert.equal(localRes.usedAi, false);
  assert.equal(localRes.book.pages.length, 4);
  const svg = Storybook.renderIllustrationSvg(localRes.book.pages[0], localRes.book.character);
  assert.ok(svg.startsWith('<svg'));

  // Save book + idempotent reward
  const sv1 = engine.saveBook(localRes.book);
  assert.equal(sv1.ok, true);
  assert.equal(sv1.reward.duplicate, false);
  const sv2 = engine.saveBook(localRes.book);
  assert.equal(sv2.reward.duplicate, true);

  // 2. AI mode blocked without parent consent
  const blocked = await engine.generateStory({ heroName: '小云', useAi: true });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.blockedByConsent, true);

  // 3. With parent consent + mocked AI config & mock fetchImpl
  engine.setParentAiConsent(true);
  AIEngine.saveConfig(storage, {
    provider: 'custom',
    baseUrl: 'https://mock.invalid/v1',
    model: 'mock-story-model',
    apiKey: 'mock-test-token-only'
  });
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      choices: [{
        message: {
          content: JSON.stringify({
            title: '小云的星际灯塔',
            pages: [
              { scene: 'space', zh: '小云点亮了银河灯塔。', en: 'Xiaoyun lit the galaxy lighthouse.', vocab: [{ word: 'galaxy', meaning: '银河' }] },
              { scene: 'home', zh: '大家一起欢呼！', en: 'Everyone cheered together!', vocab: [{ word: 'cheer', meaning: '欢呼' }] }
            ]
          })
        }
      }]
    })
  });
  const aiRes = await engine.generateStory({ heroName: '小云', species: 'astronaut', themeId: 'space', useAi: true }, { fetchImpl: mockFetch });
  assert.equal(aiRes.ok, true);
  assert.equal(aiRes.usedAi, true);
  assert.equal(aiRes.book.title, '小云的星际灯塔');
  assert.equal(aiRes.book.pages.length, 2);

  // Backup preserves saved books and never leaks mock AI key
  const snap = Backup.exportBackup(storage);
  assert.equal(snap.data.aiStorybook.books.length, 1);
  assert.ok(!JSON.stringify(snap).includes('mock-test-token-only'));
});

test('V5.7: Music Academy provides pure Web Audio note table, rhythm training, ear training, and composition saving with profile isolation & backup', () => {
  const storage = createMemoryStorage();
  const engine = new Music.MusicAcademyEngine(storage, { rng: () => 0.2 });
  assert.ok(Music.PIANO_KEYS.length >= 16);
  assert.equal(Music.RHYTHM_PATTERNS.length, 4);

  // Rhythm pass + idempotent reward
  const r1 = engine.completeRhythmExercise('rhy-steady', 85);
  assert.equal(r1.passed, true);
  assert.equal(r1.reward.duplicate, false);
  const r2 = engine.completeRhythmExercise('rhy-steady', 100);
  assert.equal(r2.reward.duplicate, true);

  // Ear training
  const eq = engine.drawEarQuiz('note');
  const er = engine.answerEarQuiz(eq.answer);
  assert.equal(er.correct, true);
  assert.equal(er.earCorrect, 1);

  // Composition save & reload
  const compRes = engine.saveComposition({
    title: '彩虹小圆舞曲',
    bpm: 112,
    wave: 'triangle',
    notes: [
      { note: 'C4', freq: 261.63, step: 0 },
      { note: 'E4', freq: 329.63, step: 1 },
      { note: 'G4', freq: 392.00, step: 2 }
    ]
  });
  assert.equal(compRes.ok, true);
  assert.equal(engine.saveData.compositions.length, 1);

  const snap = Backup.exportBackup(storage);
  assert.equal(snap.data.musicAcademy.compositions.length, 1);
  assert.equal(snap.data.musicAcademy.earCorrect, 1);
});

test('V5.8: Little Shop runs wholesale purchasing, pricing, exact cashier change, daily profit ledger settlement, profile sync & backup', () => {
  const storage = createMemoryStorage();
  const engine = new Shop.LittleShopEngine(storage, { rng: () => 0.25 });

  // Buy wholesale stock & adjust selling price
  const buy = engine.buyStock('notebook', 3);
  assert.equal(buy.ok, true);
  assert.equal(engine.saveData.inventory.notebook, 3);
  const priceRes = engine.setPrice('notebook', 7);
  assert.equal(priceRes.ok, true);
  assert.equal(priceRes.margin, 3);

  // Serve customer & check wrong vs exact change
  const custRes = engine.generateCustomer();
  assert.equal(custRes.ok, true);
  const c = custRes.customer;
  const badChg = engine.checkoutCustomer(c.expectedChange + 1);
  assert.equal(badChg.exact, false);
  const goodChg = engine.checkoutCustomer(c.expectedChange);
  assert.equal(goodChg.exact, true);
  assert.equal(engine.saveData.customersServed, 1);

  // Daily profit accounting ledger
  const ledger = engine.getTodayLedger();
  const badSettle = engine.settleDayProfit(ledger.netProfit + 5);
  assert.equal(badSettle.correct, false);
  const okSettle = engine.settleDayProfit(ledger.netProfit);
  assert.equal(okSettle.correct, true);
  assert.equal(okSettle.nextDay, 2);
  assert.equal(okSettle.reward.duplicate, false);

  const prof = Profile.loadProfile(storage);
  assert.ok((prof.stats.math.correct || 0) >= 2);
  const snap = Backup.exportBackup(storage);
  assert.equal(snap.data.littleShop.day, 2);
});
