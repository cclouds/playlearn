/* PlayLearn V11.1–V12.0 三端真实浏览器交互、五款深度改造玩法、教材首领、错题变关卡、每日15分钟冒险、家长驾驶舱与局域网多客户端家庭服务 E2E 回归 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createFamilyHubServer } = require('../server/family-hub.cjs');

const publicDir = path.resolve(__dirname, '../public');
const hubServer = createFamilyHubServer({ staticDir: publicDir });

hubServer.listen(0, '127.0.0.1', async () => {
  let browser;
  const errors = [];
  try {
    const port = hubServer.address().port;
    const origin = `http://127.0.0.1:${port}`;
    const base = `${origin}/`;
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM });

    // ================= 1. 手机端 (390x844)：V12.0 每日 15 分钟冒险 + 家长驾驶舱 + 版本更新保档 =================
    const phoneCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block'
    });
    const phone = await phoneCtx.newPage();
    phone.setDefaultTimeout(8000);
    phone.on('pageerror', e => errors.push('phone: ' + e.message));

    await phone.goto(base);
    assert.equal(await phone.getAttribute('html', 'data-pl-device'), 'phone');
    // 种子一道错题，验证错题变关卡与驾驶舱真实数据
    await phone.evaluate(() => {
      const q = PlayLearnQuestions.BUILTIN_QUESTIONS.math[0];
      PlayLearnProfile.recordAnswer(localStorage, { question: q, isCorrect: false, responseMs: 13000, game: 'math-td' });
      PlayLearnProfile.recordAnswer(localStorage, { question: q, isCorrect: false, responseMs: 12000, game: 'math-td' });
    });
    await phone.reload();

    // 每日 15 分钟冒险卡片真实可交互答题并跨刷新保留进度
    await phone.click('#btn-da-start');
    await phone.waitForSelector('[data-da-opt]');
    await phone.locator('[data-da-opt]').first().click();
    await phone.reload();
    assert.match(await phone.innerText('#daily-adventure-card'), /1\/3/, 'daily 15m adventure progress must persist across reload');

    // 打开家长空间，验证 V11.9 家长学习驾驶舱与版本检测保档
    await phone.click('#open-parent-btn');
    await phone.waitForSelector('#parent-cockpit-box');
    const cockpitText = await phone.innerText('#parent-cockpit-box');
    assert.match(cockpitText, /反复错误/);
    assert.match(cockpitText, /遗忘预警/);
    assert.match(cockpitText, /各游戏学习效率/);
    assert.match(cockpitText, /下周学习建议/);
    assert.match(cockpitText, /数学塔防/);

    await phone.click('[data-tab="devices"]');
    await phone.click('#btn-check-update');
    await phone.waitForFunction(() => document.getElementById('updater-status-text')?.textContent.includes('12.0.0'));
    await phone.click('#close-parent-btn');

    // V11.3 教材进度：真实从教材页点入游戏完成关卡 -> 返回 -> 刷新看到通关，并验证普通赛车/塔防漏怪不答题不会冒充通关
    await phone.goto(base + 'study/#course');
    await phone.getByText(/万以内的加减法/).first().click();
    assert.match(await phone.innerText('main'), /万数石像首领/);

    // 负例 1：普通知识赛车（无 ?curriculum=1）完赛不会误记教材通关
    await phone.goto(base + 'games/knowledge-racing/');
    await phone.click('#start-race-btn');
    assert.equal(await phone.locator('#pl-curriculum-runner').count(), 0, 'ordinary racing must not mount curriculum runner');
    // 在真实页面内完成一局普通比赛结算，核对不会误记教材通关
    await phone.evaluate(() => {
      const eng = new window.KnowledgeRacingEngine(localStorage, { rng: () => 0.3 });
      eng.startRace('solo', 'forest');
      for (let i = 0; i < 1500 && !eng.race.finished; i++) eng.step(0.1);
    });
    await phone.goto(base + 'study/#course');
    assert.match(await phone.innerText('main'), /进度 0\/4/, 'ordinary race completion must keep curriculum at 0/4');

    // 负例 2：从教材页点入数学塔防首领关，不答题直接开波漏怪 -> 绝不计通关
    await phone.locator('[data-curr-stage="boss"]').click();
    await phone.waitForSelector('#pl-curriculum-runner');
    await phone.click('#btn-wave');
    await phone.waitForTimeout(300);
    await phone.goto(base + 'study/#course');
    assert.match(await phone.innerText('main'), /进度 0\/4/, 'unanswered TD wave must not clear curriculum boss');

    // 正例：从教材页真实点入第 2 关（小商店 · 万以内加减法），在游戏内完成全部真实首答 -> 返回教材页 -> 刷新后仍看到已通关与真实正确率
    const coinsBeforeCurr = await phone.evaluate(() => PlayLearnProfile.loadProfile(localStorage).islandHome.coins);
    await phone.locator('[data-curr-stage="s2"]').click();
    await phone.waitForSelector('#pl-curriculum-runner');
    assert.match(await phone.innerText('#pl-curriculum-runner'), /万以内的加减法/);
    for (let step = 0; step < 4; step++) {
      await phone.click('#pl-curr-draw-btn');
      await phone.waitForSelector('[data-curr-opt]');
      const ansIdx = await phone.evaluate(() => window.PlayLearnCurriculumRunner.getActiveSession().currentQuestion.answer);
      await phone.click(`[data-curr-opt="${ansIdx}"]`);
    }
    await phone.waitForSelector('#pl-curr-result');
    assert.match(await phone.innerText('#pl-curr-result'), /教材关卡已通关.*100%/);
    const coinsAfterCurr = await phone.evaluate(() => PlayLearnProfile.loadProfile(localStorage).islandHome.coins);
    assert.ok(coinsAfterCurr >= coinsBeforeCurr + 25, 'curriculum stage 2 reward (+25 coins) must be granted');
    await phone.click('#pl-curr-return-link');
    await phone.waitForSelector('[data-curr-stage="s2"]');
    await phone.reload();
    await phone.waitForSelector('[data-curr-stage="s2"]');
    const courseAfterText = await phone.innerText('main');
    assert.match(courseAfterText, /进度 1\/4/, 'curriculum stage completion must persist after return & reload');
    assert.match(courseAfterText, /✅ 已通关 · 最佳 100%/, 'real accuracy must persist on curriculum page');

    // 检查主页 V12.0 每日冒险卡片明确标出建议时长 15 分钟与当前选中教材范围
    await phone.goto(base);
    await phone.waitForSelector('#daily-adventure-card');
    const daText = await phone.innerText('#daily-adventure-card');
    assert.match(daText, /建议时长 15 分钟|建议 15 分钟|建议时长/);
    assert.match(await phone.innerText('#da-curriculum-scope'), /万以内的加减法/);

    // V11.4 错题变关卡（在学习中心真实交互）
    await phone.goto(base + 'study/#today');
    await phone.getByText('⚔️ 开始错题变关卡').click();
    assert.match(await phone.innerText('main'), /原题复查/);
    console.log('✔ Phone E2E passed (V12.0 daily 15m adventure + curriculum scope, V11.9 cockpit, V11.3 real end-to-end curriculum play/return/reload + negative guards, V11.4 mistake dungeon)');

    // ================= 2. iPad 端 (820x1180)：V11.1 精灵探险隐区回合战 + 商业街保质期/竞品/营销/员工 + 赛季与精灵技能树 =================
    const ipadCtx = await browser.newContext({
      viewport: { width: 820, height: 1180 },
      hasTouch: true,
      serviceWorkers: 'block'
    });
    const ipad = await ipadCtx.newPage();
    ipad.setDefaultTimeout(8000);
    ipad.on('pageerror', e => errors.push('ipad: ' + e.message));

    // 精灵探险（open-world）：导航隐藏区 -> 三人小队回合战斗 -> 重开恢复战斗快照
    await ipad.goto(base + 'games/open-world/');
    await ipad.waitForSelector('#ow-team-battle-section');
    await ipad.locator('[data-goto-hidden]').first().click();
    await ipad.waitForSelector('[data-start-tb]');
    await ipad.locator('[data-start-tb]').first().click();
    await ipad.waitForSelector('[data-tb-act="guard"]');
    await ipad.click('[data-tb-act="guard"]');
    assert.match(await ipad.innerText('#ow-team-battle-section'), /第 2 回合/);
    await ipad.reload();
    assert.match(await ipad.innerText('#ow-team-battle-section'), /第 2 回合/, 'open-world turn battle must resume from snapshot');

    // 商业街（little-shop）：竞争情报 + 启动营销 + 培养员工 + 跨刷新保留
    await ipad.goto(base + 'games/little-shop/');
    await ipad.waitForSelector('#biz-strategy-panel');
    assert.match(await ipad.innerText('#biz-strategy-panel'), /阳光便利屋/);
    await ipad.click('[data-campaign="flyer"]');
    await ipad.click('[data-train-role="cashier"]');
    await ipad.reload();
    assert.match(await ipad.innerText('#biz-strategy-panel'), /金牌收银员.*Lv\.1\/3/, 'little-shop employee level must persist');

    // 每周主题赛季 & AI 私人老师离线错因分析
    await ipad.goto(base + 'games/weekly-challenge/');
    await ipad.waitForSelector('#wc-season-section');
    assert.match(await ipad.innerText('#wc-season-section'), /赛季通行证/);
    assert.match(await ipad.innerText('#wc-season-section'), /成长勋章墙/);

    await ipad.goto(base + 'games/ai-coach/');
    await ipad.click('#btn-sample-tutor');
    await ipad.waitForSelector('#tutor-box');
    assert.match(await ipad.innerText('#tutor-box'), /错因智能诊断/);
    console.log('✔ iPad E2E passed (open-world hidden zone & turn battle resume, little-shop strategy/staff, weekly season, offline AI tutor)');

    // ================= 3. 电脑端 (1440x900) + 双客户端局域网家庭服务联调 =================
    const deskCtx1 = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    const deskCtx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    const desk1 = await deskCtx1.newPage();
    const desk2 = await deskCtx2.newPage();
    desk1.setDefaultTimeout(8000);
    desk2.setDefaultTimeout(8000);
    desk1.on('pageerror', e => errors.push('desk1: ' + e.message));
    desk2.on('pageerror', e => errors.push('desk2: ' + e.message));

    // 数学塔防 30 关 + 英雄技能树 + 随机地图
    await desk1.goto(base + 'games/math-td/');
    await desk1.waitForSelector('#td-skill-tree');
    assert.match(await desk1.innerText('#td-hud'), /0\/30/);
    await desk1.click('[data-hero-skill="blade-1"]');
    await desk1.click('[data-map-seed="random"]');
    assert.match(await desk1.innerText('#td-map-label'), /随机#/);

    // 知识赛车幽灵模式 + 道具按钮
    await desk1.goto(base + 'games/knowledge-racing/');
    await desk1.click('[data-mode="ghost"]');
    await desk1.click('#start-race-btn');
    await desk1.waitForSelector('#btn-use-item');

    // 方块沙盒蓝图建造 + 资源采集 + 自动化机关 + 离线分享码
    await desk1.goto(base + 'games/voxel-sandbox/');
    await desk1.waitForSelector('#voxel-v11-panel');
    await desk1.click('[data-gather="tech"]');
    await desk1.click('#btn-export-share');
    const shareCode = await desk1.inputValue('#voxel-share-input');
    assert.ok(shareCode.startsWith('PLVX1-'), 'voxel share code must be generated');
    await desk1.click('#btn-import-share');

    // 局域网多客户端亲子副本联调（Client1 孩子建房 + Client2 家长加入 + 同轮答题触发亲子合击 + 共同任务推进）
    await desk1.goto(`${base}games/family-online/?server=${encodeURIComponent(origin)}`);
    await desk1.selectOption('#host-mode', 'parent-dungeon');
    await desk1.selectOption('#host-role', 'child');
    await desk1.click('#btn-create-room');
    await desk1.waitForSelector('.room-code');
    const roomCode = (await desk1.innerText('.room-code')).trim();
    assert.ok(roomCode.length >= 4);

    await desk2.goto(`${base}games/family-online/?server=${encodeURIComponent(origin)}&room=${roomCode}`);
    await desk2.selectOption('#join-role', 'parent');
    await desk2.click('#btn-join-room');
    await desk2.waitForSelector('#room-stage:not([hidden])');

    await desk1.click('#btn-start-match');
    await desk1.waitForSelector('[data-ans]');
    await desk2.waitForSelector('[data-ans]');
    const correctIdx = hubServer._internal.rooms.get(roomCode).rounds[0].answer;
    await desk2.click(`[data-ans="${correctIdx}"]`);
    await desk1.click(`[data-ans="${correctIdx}"]`);
    await desk1.waitForFunction(() => document.getElementById('room-stage')?.textContent.includes('合击'));
    await desk1.waitForSelector('#family-quests-stage:not([hidden])');
    assert.match(await desk1.innerText('#family-quests-stage'), /进度 2\/6/);

    // 家庭服务器双客户端自动同步与 409 冲突智能合并联调
    const syncResult = await desk1.evaluate(async (srvUrl) => {
      const regA = await PlayLearnSync.registerFamily(localStorage, { serverUrl: srvUrl, action: 'create', passcode: '2027pass', familyCode: 'V12FAM' });
      PlayLearnSync.saveConfig(localStorage, { parentConsent: true, autoSync: true });
      const q = { id: 'sync-m1', subject: 'math', tag: '时间换算', prompt: '1时=?', options: ['60分', '100分'], answer: 0, explain: '60分' };
      PlayLearnProfile.recordAnswer(localStorage, { question: q, isCorrect: true, game: 'math-td' });
      const p1 = await PlayLearnSync.syncNow(localStorage);
      return { regA, p1 };
    }, origin);
    assert.equal(syncResult.regA.ok, true);
    assert.equal(syncResult.p1.ok, true);

    const conflictMerge = await desk2.evaluate(async (srvUrl) => {
      const regB = await PlayLearnSync.registerFamily(localStorage, { serverUrl: srvUrl, action: 'join', passcode: '2027pass', familyCode: 'V12FAM' });
      PlayLearnSync.saveConfig(localStorage, { parentConsent: true, autoSync: true, lastRevision: 0 });
      const q2 = { id: 'sync-s1', subject: 'science', tag: '物态变化', prompt: '水沸点?', options: ['100℃', '50℃'], answer: 0, explain: '100℃' };
      PlayLearnProfile.recordAnswer(localStorage, { question: q2, isCorrect: true, game: 'science-lab' });
      const p2 = await PlayLearnSync.syncNow(localStorage);
      const prof = PlayLearnProfile.loadProfile(localStorage);
      return { regB, p2, mathCorrect: prof.stats.math.correct, sciCorrect: prof.stats.science.correct };
    }, origin);
    assert.equal(conflictMerge.regB.ok, true);
    assert.equal(conflictMerge.p2.ok, true);
    assert.ok(conflictMerge.mathCorrect >= 1 && conflictMerge.sciCorrect >= 1, 'conflict merge must preserve both devices answers');
    console.log('✔ Desktop + 2-Client LAN Family Hub E2E passed (math-td 30w/skills/random-map, racing ghost, voxel share, LAN parent-dungeon + quests + sync conflict merge)');

    // ================= 4. 真实 Service Worker 离线保活 + 离线点击一键更新后游戏仍可打开 E2E =================
    const swCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const swPage = await swCtx.newPage();
    swPage.setDefaultTimeout(10000);
    swPage.on('pageerror', e => errors.push('sw-offline: ' + e.message));

    await swPage.goto(base);
    await swPage.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 10000 });
    const cachesBefore = await swPage.evaluate(() => caches.keys());
    assert.ok(cachesBefore.some(k => k.startsWith('playlearn-cache-')), 'SW precache must exist before offline test');

    // 切换为真实离线状态，在家长空间点击「一键更新」
    await swCtx.setOffline(true);
    await swPage.click('#open-parent-btn');
    await swPage.click('[data-tab="devices"]');
    await swPage.click('#btn-apply-update');
    await swPage.waitForFunction(() => {
      const txt = document.getElementById('updater-status-text')?.textContent || '';
      return txt.includes('离线') || txt.includes('保留');
    });
    const updTxt = await swPage.innerText('#updater-status-text');
    assert.ok(!updTxt.includes('更新完成'), 'offline update must NOT falsely claim success');
    const cachesAfter = await swPage.evaluate(() => caches.keys());
    assert.ok(cachesAfter.some(k => k.startsWith('playlearn-cache-')), 'offline update must preserve active SW cache');

    // 保持离线状态直接打开小商店与数学塔防，验证离线可用性未被破坏
    await swPage.goto(base + 'games/little-shop/');
    await swPage.waitForSelector('#biz-strategy-panel');
    await swPage.goto(base + 'games/math-td/');
    await swPage.waitForSelector('#td-skill-tree');
    await swCtx.close();
    console.log('✔ Offline SW Updater E2E passed (offline click preserves cache, reports honest error, games remain playable offline)');

    assert.deepEqual(errors, [], 'Unexpected browser pageerrors: ' + errors.join('; '));
    console.log('ALL V11.1–V12.0 3-DEVICE & LAN MULTI-CLIENT E2E CHECKS PASSED!');
  } catch (err) {
    console.error('V12 E2E FAILED:', err);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    hubServer.close();
  }
});
