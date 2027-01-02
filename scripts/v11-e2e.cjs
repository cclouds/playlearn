/* PlayLearn V10.1–V11.0 三端真实浏览器交互、真实局内断点续玩、跨设备同局接力、按需加载与运行中画质切换 E2E 验收 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const root = path.resolve(__dirname, '../public');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  const rel = url.replace(/^\/playlearn\//, '') + (url.endsWith('/') ? 'index.html' : '');
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + '/') || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return res.writeHead(404).end('Not found');
  }
  const mime = {
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.html': 'text/html; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png'
  }[path.extname(file)] || 'application/octet-stream';
  res.setHeader('Content-Type', mime);
  fs.createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
    const base = `http://127.0.0.1:${server.address().port}/playlearn/`;

    // ================= 1. 手机端 (390x844, touch) =================
    const phoneCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block'
    });
    const phone = await phoneCtx.newPage();
    phone.setDefaultTimeout(7000);
    phone.on('pageerror', e => errors.push('phone: ' + e.message));

    await phone.goto(base);
    assert.equal(await phone.getAttribute('html', 'data-pl-device'), 'phone');
    assert.equal(await phone.getAttribute('html', 'data-pl-orientation'), 'portrait');

    // 验证 V10.8 大厅按需加载：初始未加载 ai-engine.js，打开家长空间后才按需加载
    assert.equal(await phone.evaluate(() => typeof window.PlayLearnAI), 'undefined', 'ai-engine.js should be lazy loaded');
    await phone.click('#open-parent-btn');
    await phone.waitForFunction(() => typeof window.PlayLearnAI !== 'undefined');
    assert.ok(await phone.evaluate(() => window.PlayLearnPerf.getLoadedModules().includes('shared/ai-engine.js')));
    await phone.click('#close-parent-btn');

    // 手动切换至 iPad -> 刷新持久化 -> 恢复自动回 phone
    await phone.click('[data-set-device="ipad"]');
    assert.equal(await phone.getAttribute('html', 'data-pl-device'), 'ipad');
    await phone.reload();
    assert.equal(await phone.getAttribute('html', 'data-pl-device'), 'ipad');
    await phone.click('#btn-device-auto');
    assert.equal(await phone.getAttribute('html', 'data-pl-device'), 'phone');

    // 手机轻游戏中心：每日 5 题轻挑战 + 单手模式切换 + 重开持久化
    await phone.click('#btn-onehand-toggle');
    assert.equal(await phone.getAttribute('html', 'data-pl-onehand'), 'right');
    await phone.click('#btn-start-phone-daily');
    for (let i = 0; i < 5; i++) {
      await phone.locator('[data-daily-opt]').first().click();
    }
    assert.match(await phone.innerText('#phone-daily-status'), /已完成/);
    await phone.reload();
    assert.equal(await phone.getAttribute('html', 'data-pl-onehand'), 'right');
    assert.match(await phone.innerText('#phone-daily-status'), /已完成/);

    // 真实局内断点续玩 1：单词听写训练 -> 开局拼对第 1 词进入第 2 词 -> 重开直接恢复第 2 词
    await phone.goto(base + 'games/word-dictation/');
    await phone.click('#btn-start-dictation');
    await phone.waitForSelector('#hud-progress');
    assert.match(await phone.innerText('#hud-progress'), /第 1 \/ 10 词/);
    await phone.click('#btn-skip-word').catch(() => {}); // skip hidden initially, spell using keyboard/vkb or submit wrong then skip
    // 直接通过虚拟键盘输入错字母并提交，再跳过进入第 2 词，验证真实进度推进与断点保存
    await phone.click('[data-vkey="z"]');
    await phone.click('[data-vkey="SUBMIT"]');
    await phone.waitForSelector('#btn-skip-word:not([hidden])');
    await phone.click('#btn-skip-word');
    assert.match(await phone.innerText('#hud-progress'), /第 2 \/ 10 词/);
    await phone.reload();
    await phone.waitForSelector('#hud-progress');
    assert.match(await phone.innerText('#hud-progress'), /第 2 \/ 10 词/, 'word-dictation must restore exact word index 2/10 after reload');

    // 真实局内断点续玩 2：知识流星雨 -> 真实开局用脉冲+答题拿分并暂停 -> 返回大厅点「继续该局」恢复同一局分数与进度
    await phone.goto(base + 'games/meteor-quiz/');
    await phone.selectOption('#cfg-subject', 'math');
    await phone.click('#btn-start');
    await phone.waitForSelector('#q-prompt');
    await phone.click('#btn-pulse'); // +50 分，击碎 1 颗流星
    await phone.waitForTimeout(400);
    await phone.click('#btn-pause');
    const scoreBeforeLeave = await phone.innerText('#pill-score');
    const clearedBeforeLeave = await phone.innerText('#q-progress-text');
    assert.equal(scoreBeforeLeave, '⭐ 50');
    assert.equal(clearedBeforeLeave, '已击碎 1 颗流星');

    // 验证未接入局内快照的游戏不会误称「对局断点」
    await phone.goto(base + 'games/poetry-jianghu/');
    await phone.waitForSelector('#pl-shell-menu-btn');

    await phone.goto(base);
    const cpHtml = await phone.innerText('#checkpoint-list');
    assert.match(cpHtml, /知识流星雨.*对局断点/);
    assert.match(cpHtml, /得分 50/);
    assert.match(cpHtml, /语文诗词江湖.*最近打开/);

    // 点击大厅「继续该局」真正恢复流星雨同一局
    await phone.locator('[data-cp-game="meteor-quiz"] a').click();
    await phone.waitForSelector('#pause-overlay:not([hidden])');
    assert.equal(await phone.innerText('#pill-score'), '⭐ 50', 'must restore exact score 50');
    assert.equal(await phone.innerText('#q-progress-text'), '已击碎 1 颗流星', 'must restore exact cleared count');
    assert.match(await phone.innerText('#pause-meta'), /当前得分 50/);

    // 跨档案旧标签页后台防污染检查：新建同上下文标签页切换档案为「小云」，旧标签页触发 saveCheckpoint 不得污染「小云」
    const secondTab = await phoneCtx.newPage();
    await secondTab.goto(base);
    const phoneOrigId = await secondTab.evaluate(() => {
      const id = PlayLearnProfile.getActiveProfileId(localStorage);
      PlayLearnProfile.createProfile(localStorage, { name: '小云', avatar: '🎀' });
      return id;
    });
    await phone.evaluate(() => window.PlayLearnShell?.saveCheckpoint?.('bg-stale'));
    const cloudCp = await secondTab.evaluate(() => PlayLearnProfile.getCheckpoint(localStorage, 'meteor-quiz'));
    assert.equal(cloudCp, null, 'stale tab after profile switch must NOT contaminate new profile');
    // 切回原档案以便后续接力导出
    await secondTab.evaluate((id) => PlayLearnProfile.switchProfile(localStorage, id), phoneOrigId);
    await secondTab.close();
    console.log('✔ Phone E2E passed (lazy ai-engine, real dictation & meteor-quiz resume, stale-tab isolation)');

    // ================= 2. iPad 端 (820x1180, touch) =================
    const ipadCtx = await browser.newContext({
      viewport: { width: 820, height: 1180 },
      hasTouch: true,
      serviceWorkers: 'block'
    });
    const ipad = await ipadCtx.newPage();
    ipad.setDefaultTimeout(7000);
    ipad.on('pageerror', e => errors.push('ipad: ' + e.message));

    await ipad.goto(base);
    assert.equal(await ipad.getAttribute('html', 'data-pl-device'), 'ipad');

    // 大厅 8 维筛选
    await ipad.click('[data-center-action="games"]');
    for (const fid of ['phone', 'ipad', 'desktop', 'parent-child', 'quick5', 'deep', 'offline']) {
      await ipad.click(`[data-dev-filter="${fid}"]`);
      const visCount = await ipad.locator('#games-grid .game-card-wrap:visible').count();
      assert.ok(visCount > 0 && visCount <= 37);
    }

    // V10.4 iPad 亲子游戏中心（面对面 180° / 多点触控 / 协作 Boss 持久化）
    await ipad.goto(base + 'centers/family/');
    await ipad.click('[data-fc-mode="face"]');
    const rot = await ipad.evaluate(() => getComputedStyle(document.getElementById('fc-panel-p2')).transform);
    assert.ok(rot && rot !== 'none');
    await ipad.click('[data-fc-mode="multitouch"]');
    await ipad.locator('[data-mt-side="p1"]').first().click();
    await ipad.locator('[data-mt-side="p2"]').first().click();
    await ipad.click('[data-fc-mode="coop"]');
    for (let i = 0; i < 4; i++) {
      await ipad.click('#fc-p1-sync-btn');
      await ipad.click('#fc-p2-sync-btn');
      if (i < 3) await ipad.waitForTimeout(850);
    }
    assert.match(await ipad.innerText('#fc-stats-pill'), /协作胜 1/);
    await ipad.reload();
    assert.match(await ipad.innerText('#fc-stats-pill'), /协作胜 1/);

    // V10.7 手写学习中心 + V10.8 按需加载验证（打开 study/ 时未加载 ink.js/workshop.js，进入 #ink 时才加载）
    await ipad.goto(base + 'study/');
    assert.equal(await ipad.evaluate(() => typeof window.inkPage), 'undefined', 'ink.js must be loaded on demand');
    await ipad.click('nav a[href="#ink"]');
    await ipad.waitForSelector('#ink-palm-reject');
    assert.ok(await ipad.evaluate(() => window.PlayLearnPerf.getLoadedModules().includes('ink.js')));
    await ipad.check('#ink-palm-reject');
    const box = await ipad.locator('canvas').boundingBox();
    await ipad.evaluate(({ x, y }) => {
      const c = document.querySelector('canvas');
      c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 10, pointerType: 'touch', clientX: x + 40, clientY: y + 40, pressure: 0.4, bubbles: true }));
    }, box);
    assert.match(await ipad.innerText('#ink-pen-badge'), /拦截手掌触控/);
    await ipad.evaluate(({ x, y }) => {
      const c = document.querySelector('canvas');
      c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, pointerType: 'pen', clientX: x + 80, clientY: y + 40, pressure: 0.78, tiltX: 18, tiltY: -12, bubbles: true }));
      c.dispatchEvent(new PointerEvent('pointermove', { pointerId: 11, pointerType: 'pen', clientX: x + 80, clientY: y + 120, pressure: 0.82, tiltX: 18, tiltY: -12, bubbles: true }));
      c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, pointerType: 'pen', clientX: x + 80, clientY: y + 120, bubbles: true }));
    }, box);
    assert.match(await ipad.innerText('#ink-pen-badge'), /Apple Pencil/);
    await ipad.selectOption('#mode', { label: '汉字描红' });
    assert.match(await ipad.innerText('#sample'), /笔顺/);
    await ipad.selectOption('#mode', { label: '英文书写' });
    assert.match(await ipad.innerText('#sample'), /四线三格/);
    console.log('✔ iPad E2E passed (8 filters, 4-mode family center, lazy ink.js + Apple Pencil)');

    // ================= 3. 电脑端 (1366x860, mouse/keyboard) =================
    const deskCtx = await browser.newContext({
      viewport: { width: 1366, height: 860 },
      hasTouch: false,
      serviceWorkers: 'block'
    });
    const desk = await deskCtx.newPage();
    desk.setDefaultTimeout(7000);
    desk.on('pageerror', e => errors.push('desktop: ' + e.message));

    await desk.goto(base);
    assert.equal(await desk.getAttribute('html', 'data-pl-device'), 'desktop');

    // V10.8 运行中动态切换画质真正影响已创建的 createSmartLoop 帧率上限
    const fpsTransition = await desk.evaluate(() => {
      PlayLearnPerf.setQuality(localStorage, 'high');
      const loop = PlayLearnPolish.createSmartLoop({ maxFps: 60, onUpdate: () => true, onRender: () => {} });
      loop.start();
      const before = loop.getStats().effectiveFps;
      PlayLearnPerf.setQuality(localStorage, 'low');
      const after = loop.getStats().effectiveFps;
      loop.stop();
      return { before, after };
    });
    assert.deepEqual(fpsTransition, { before: 60, after: 30 }, 'switching quality must dynamically update running loop FPS');

    // 真实局内断点续玩 3：数学塔防建塔+开波+暂停 -> 重开恢复完全一致的塔数、金币与波次
    await desk.goto(base + 'games/math-td/');
    const tdCanvas = await desk.locator('#td-canvas').boundingBox();
    await desk.mouse.click(tdCanvas.x + 30, tdCanvas.y + 30); // 在 (0,0) 草地建造加减箭塔 (-40 金币)
    await desk.click('#btn-wave');
    await desk.waitForTimeout(300);
    await desk.click('#btn-pause');
    const tdHudBefore = await desk.innerText('#td-hud');
    assert.match(tdHudBefore, /(?:波次|关卡) 1\/(?:6|30)/);
    assert.match(tdHudBefore, /金币 70/);
    await desk.reload();
    await desk.waitForSelector('#td-hud');
    const tdHudAfter = await desk.innerText('#td-hud');
    assert.match(tdHudAfter, /(?:波次|关卡) 1\/(?:6|30)/, 'math-td must restore wave 1 after reload');
    assert.match(tdHudAfter, /金币 70/, 'math-td must restore exact gold after placing tower');
    assert.match(await desk.innerText('#btn-pause'), /继续/, 'math-td should restore safely paused');

    // V10.6 电脑创造工作台：编辑地图 -> 保存试玩 -> 积木执行 -> 重开持久化
    await desk.goto(base + 'centers/workbench/');
    await desk.fill('#wb-map-name', '桌面探险新图');
    await desk.click('#wb-save-play-btn');
    await desk.waitForSelector('#wb-play-grid .wb-cell');
    await desk.click('[data-add-block="right"]');
    await desk.click('#wb-run-program');
    assert.match(await desk.innerText('#wb-play-hud'), /步数 [1-9]/);

    // ================= 4. V10.9 跨浏览器跨设备同局接力 + 跨档案隔离 =================
    // 手机端导出包含「知识流星雨 50分/1颗」真实局内断点及第二档案「小云」的接力包
    await phone.goto(base + 'games/family-sync/');
    await phone.click('#btn-relay-export');
    const phoneRelayJson = await phone.inputValue('#relay-json-box');
    assert.ok(phoneRelayJson.includes('PlayLearnRelay'));
    assert.ok(phoneRelayJson.includes('meteor-quiz'));

    // 电脑端导入手机接力包 -> 冲突检测 -> 智能合并 -> 点击「接力恢复该局」直接恢复手机上那局 50 分的流星雨！
    await desk.goto(base + 'games/family-sync/');
    await desk.fill('#relay-json-box', phoneRelayJson);
    await desk.click('#btn-relay-inspect');
    await desk.waitForSelector('#conflict-panel:not([hidden])');
    await desk.click('#btn-conflict-apply-merge');
    await desk.waitForSelector('#relay-resume-banner:not([hidden])');
    assert.match(await desk.innerText('#relay-resume-link'), /接力恢复该局：知识流星雨/);

    await desk.click('#relay-resume-link');
    await desk.waitForSelector('#pause-overlay:not([hidden])');
    assert.equal(await desk.innerText('#pill-score'), '⭐ 50', 'relayed browser must restore exact score 50 from phone match');
    assert.equal(await desk.innerText('#q-progress-text'), '已击碎 1 颗流星', 'relayed browser must restore exact cleared count from phone match');

    // 验证合并后电脑原有「桌面探险新图」与「数学塔防」断点均完整保留，且「小云」档案完全隔离
    await desk.goto(base + 'centers/workbench/');
    await desk.click('[data-wb-tab="works"]');
    assert.match(await desk.innerText('#wb-works-list'), /桌面探险新图/, 'smart-merge must preserve desktop workbench map');
    await desk.evaluate(() => {
      const list = PlayLearnProfile.listProfiles(localStorage).profiles;
      const cloud = list.find(p => p.name === '小云');
      if (!cloud) throw new Error('missing relayed profile 小云');
      PlayLearnProfile.switchProfile(localStorage, cloud.id);
    });
    await desk.reload();
    await desk.click('[data-wb-tab="works"]');
    assert.doesNotMatch(await desk.innerText('#wb-works-list'), /桌面探险新图/, 'Profile 小云 must NOT see default profile workbench map');
    assert.equal(await desk.evaluate(() => PlayLearnProfile.getCheckpoint(localStorage, 'meteor-quiz')), null, 'Profile 小云 must NOT see default profile meteor-quiz checkpoint');
    console.log('✔ Desktop + Live Perf Loop + Math-TD Resume + Same-Match Cross-Browser Relay + Cross-Profile Isolation E2E passed');

    assert.deepEqual(errors, [], 'Unexpected browser page errors: ' + errors.join('; '));
    console.log('ALL V10.1–V11.0 ENHANCED 3-DEVICE BROWSER E2E CHECKS PASSED!');
  } finally {
    await browser?.close();
    server.close();
  }
});
