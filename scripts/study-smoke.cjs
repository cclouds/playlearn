const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../public');
const server = require('node:http').createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(
    root,
    url.replace(/^\/playlearn\//, '') + (url.endsWith('/') ? 'index.html' : '')
  );
  if (!file.startsWith(root + '/') || !fs.existsSync(file) || !fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.setHeader(
    'Content-Type',
    {
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.svg': 'image/svg+xml',
      '.html': 'text/html; charset=utf-8',
      '.webmanifest': 'application/manifest+json',
    }[path.extname(file)] || 'application/octet-stream'
  );
  fs.createReadStream(file).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p = await context.newPage(),
      base = 'http://127.0.0.1:' + server.address().port + '/playlearn/';
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    const click = (name) => p.getByText(name, { exact: true }).first().click();
    const nav = async (key) => {
      await p.click('nav a[href="#' + key + '"]');
      await p.waitForSelector('nav a.active[href="#' + key + '"]');
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), key);
    };
    // 首次进入考试中心，模拟浏览器仍在使用没有 coursePool 的旧题库。
    const exam = await browser.newPage({ serviceWorkers: 'block' });
    exam.on('pageerror', (e) => errors.push(e.message));
    await exam.route('**/shared/questions.js', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace('    coursePool,', '');
      await route.fulfill({ response, body });
    });
    await exam.goto(base + 'study/#exam');
    assert.equal(await exam.evaluate(() => typeof PlayLearnQuestions.coursePool), 'undefined');
    const generate = exam.getByRole('button', { name: '生成试卷' });
    await generate.click();
    assert.match(await exam.locator('main p').innerText(), /^5 题/);
    await exam.getByText('开始考试').click();
    await exam.waitForSelector('.choices button');
    await exam.route('**/study/core.js', (route) => route.abort());
    await exam.reload();
    await generate.click();
    assert.match(await exam.getByRole('alert').innerText(), /联网刷新/);
    await exam.close();

    await p.goto(base);
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await p.click('#world-map button');
    await p.reload();
    assert.match(await p.innerText('#world-map'), /智星小法师/);
    await p.click('[data-console-tab="games"]:visible:not(#btn-goto-all-games)');
    assert.equal(await p.locator('#games-grid .game-card-wrap:visible').count(), 5);
    await p.fill('#game-search-input', '拔河');
    await p.waitForSelector('#games-grid [data-game-id="tug-of-war"]');
    await p.goto(base + '?view=home');
    await p.click('#btn-goto-all-games');
    assert.equal(await p.locator('#games-grid .game-card-wrap:visible').count(), 37);
    await p.goto(base + 'games/math-td/');
    await p.click('#btn-wave');
    await p.waitForFunction(() => document.querySelector('[data-rune="5"]').textContent.includes('1只'));
    await p.click('[data-rune="5"]');
    assert.ok(await p.isDisabled('[data-rune="5"]'));
    await p.goto(base + 'games/little-shop/');
    await p.click('[data-buy="branch"]');
    await p.reload();
    assert.match(await p.innerText('main'), /2 家店/);
    await p.click('#goto-cashier-btn');
    const order = await p.innerText('#customer-stage');
    const paid = Number(order.match(/付款：¥([\d.]+)/)[1]);
    const due = Array.from(order.matchAll(/× (\d+)\s*单价 ¥([\d.]+)/g)).reduce(
      (sum, m) => sum + Number(m[1]) * Number(m[2]),
      0
    );
    assert.ok(due > 0);
    let change = paid - due;
    for (const n of [50, 20, 10, 5, 1, 0.5]) {
      while (change >= n) {
        await p.click('[data-denom="' + n + '"]');
        change -= n;
      }
    }
    await p.click('#btn-checkout');
    assert.match(await p.innerText('#cashier-fb'), /分毫不差/);
    await p.goto(base + 'games/knowledge-racing/');
    await p.click('#cup');
    await p.waitForSelector('#race-canvas');
    await p.goto(base + 'games/sprite-dex/');
    for (const i of [7, 2, 1, 0]) await p.click('[data-step="' + i + '"]');
    for (const act of ['hit', 'guard', 'burst', 'hit', 'guard', 'burst']) {
      if (!(await p.locator('[data-move]').count())) break;
      await p.click('[data-move="' + act + '"]');
    }
    await p.goto(base);
    assert.match(await p.innerText('#world-map'), /3\/24/);
    await p.evaluate(() => {
      const P = PlayLearnProfile;
      const id = P.getActiveProfileId(localStorage);
      P.createProfile(localStorage, { name: '小云' });
      sessionStorage.setItem('first', id);
    });
    await p.reload();
    assert.match(await p.innerText('#world-map'), /0\/24/);
    await p.evaluate(() => PlayLearnProfile.switchProfile(localStorage, sessionStorage.getItem('first')));
    await p.reload();
    assert.match(await p.innerText('#world-map'), /3\/24/);

    await p.click('a[href="study/"]');
    await p.waitForSelector('main h1');
    await nav('course');
    await p.waitForSelector('select[aria-label="选择游戏"]');

    await p.fill('#unit', '时间练习');
    await click('全选 / 清空');
    await p.check('#topics input[value="时间换算"]');
    await p.check('#sync');
    await click('保存并使用');
    await p.waitForSelector('nav a.active[href="#graph"]');
    await p.reload();
    assert.match(await p.innerText('main'), /时间练习/);
    assert.equal(
      await p.evaluate(() => PlayLearnQuestions.pickQuestion('math', { storage: localStorage }).tag),
      '时间换算'
    );
    await click('练这一点 →');
    await p.locator('.choices button').first().click();
    await p.waitForSelector('.choices .yes');
    await nav('teacher');
    await click('分步学');
    for (const v of ['42', '4', '25', '252']) {
      await p.locator('main input').last().fill(v);
      await click('检查');
    }
    await click('举一反三');
    await nav('exam');
    await p.evaluate(
      () => (window.print = () => (window.paperCount = document.querySelectorAll('.sheet article').length))
    );
    await click('生成试卷');
    await click('打印空白卷');
    assert.equal(await p.evaluate(() => window.paperCount), 5);
    await click('开始考试');
    for (let i = 0; i < 5 && (await p.locator('.choices button').count()); i++)
      await p.locator('.choices button').first().click();
    await p.waitForSelector('main h1:text(" / ")');
    await nav('ink');
    const r = await p.locator('canvas').boundingBox();
    await p.mouse.move(r.x + 100, r.y + 20);
    await p.mouse.down();
    await p.mouse.move(r.x + 100, r.y + 120, { steps: 8 });
    await p.mouse.up();
    await click('识别一位');
    assert.equal(await p.inputValue('#digits'), '1');
    await click('保存当前笔迹');
    await p.waitForSelector('button:text("查看第")');
    await p.reload();
    await click('查看第 1 页');
    await click('关闭');
    await nav('family');
    await p.fill('#taskTitle', '整理书架');
    await click('添加');
    await click('提交完成');
    await click('家长确认发星');
    await p.reload();
    assert.match(await p.innerText('main'), /10 颗星星/);
    await p.selectOption('#taskType', { label: '奖励' });
    await p.fill('#taskTitle', '野餐');
    await click('添加');
    await click('家长确认兑换');
    assert.match(await p.innerText('main'), /★ 0 颗星星/);
    await nav('create');
    await click('新建关卡');
    await click('保存并试玩');
    await click('作品架');
    await p.reload();
    await click('试玩');
    await click('↓');
    await click('执行');
    await p.waitForSelector('main :text("1 步")');
    await nav('today');
    await p.screenshot({ path: '/tmp/playlearn-study-smoke.png', fullPage: true });
    console.log('Study offline:', await p.innerText('main'));
    await click('进入游戏 →');
    await p.click('#btn-start');
    assert.match(await p.innerText('#q-prompt'), /分钟|小时|秒/);
    await p.click('#pl-shell-menu-btn');
    await p.waitForSelector('#pl-pause-overlay');
    await p.click('#pl-pause-resume');
    await p.goto(base + 'study/');
    await context.setOffline(false);
    await p.route('https://mock.invalid/**', async (route) =>
      route.fulfill({ json: { choices: [{ message: { content: '模拟老师：先找出已知条件。' } }] } })
    );
    await p.evaluate(() =>
      PlayLearnAI.saveConfig(localStorage, {
        provider: 'custom',
        model: 'mock',
        baseUrl: 'https://mock.invalid',
        apiKey: 'test',
      })
    );
    await click('家长同意并生成时间建议');
    await p.waitForSelector('.reply:text("模拟老师")');
    await nav('teacher');
    await p.locator('main section').last().locator('button').first().click();
    p.once('dialog', (dialog) => dialog.accept());
    await click('同意并请 AI 引导');
    await p.waitForSelector('.reply:text("模拟老师")');
    await p.evaluate(() => PlayLearnAI.clearConfig(localStorage));
    await nav('course');
    await p.waitForSelector('select[aria-label="选择游戏"]');
    p.once('dialog', (dialog) => dialog.accept());
    await click('清理所选游戏');
    await p.waitForSelector('p:text("已缓存 0 /")');
    await click('下载游戏文件');
    await p.waitForSelector('#notice:text("已缓存")');
    await context.setOffline(true);
    const pages = fs
      .readdirSync(path.join(root, 'games'))
      .filter((g) => fs.existsSync(path.join(root, 'games', g, 'index.html')));
    const metrics = [];
    await p.addInitScript(() => {
      window.longTasks = [];
      new PerformanceObserver((list) => {
        for (const task of list.getEntries()) window.longTasks.push(task.duration);
      }).observe({ type: 'longtask', buffered: true });
    });
    for (const game of pages) {
      const resp = await p.goto(base + 'games/' + game + '/');
      assert.equal(resp.status(), 200, game);
      await p.waitForSelector('#pl-shell-menu-btn', { state: 'attached' });
      metrics.push(
        await p.evaluate(async (game) => {
          const frames = [];
          for (let i = 0; i < 6; i++)
            frames.push(await new Promise((resolve) => requestAnimationFrame(resolve)));
          const nav = performance.getEntriesByType('navigation')[0];
          return {
            game,
            loadMs: Math.round(nav.loadEventEnd),
            firstPaintMs: Math.round(
              performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1
            ),
            frameMs: Math.round((frames.at(-1) - frames[0]) / 5),
            heapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576),
            resources: performance.getEntriesByType('resource').length,
            longestTaskMs: Math.max(0, ...window.longTasks),
          };
        }, game)
      );
      if (game === 'mental-arena') {
        await p.click('#speed-start-btn');
        await p.click('#pl-shell-menu-btn');
        const before = await p.innerText('#speed-timer');
        await p.waitForTimeout(1200);
        assert.equal(await p.innerText('#speed-timer'), before);
        await p.click('#pl-pause-resume');
        await p.waitForFunction(
          (value) => document.querySelector('#speed-timer').innerText !== value,
          before
        );
      }
      assert(await p.locator('body').isVisible());
    }
    assert.deepEqual(errors, []);
    console.table(metrics.sort((a, b) => b.loadMs - a.loadMs));
    console.log('Game pages opened:', pages.length);
  } finally {
    await browser?.close();
    server.close();
  }
});
