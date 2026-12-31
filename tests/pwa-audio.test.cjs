const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Audio = require('../public/shared/audio.js');

const publicDir = path.join(__dirname, '..', 'public');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k)
  };
}

test('PWA manifest is valid JSON and references existing icon', () => {
  const manifestPath = path.join(publicDir, 'manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.name && manifest.short_name && manifest.start_url);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(publicDir, icon.src)), `missing icon: ${icon.src}`);
  }
});

test('Service Worker precache list only references existing public assets', () => {
  const swSource = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');
  const match = swSource.match(/const PRECACHE_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(match, 'PRECACHE_ASSETS array should exist in sw.js');
  const assets = Array.from(match[1].matchAll(/'([^']+)'/g), m => m[1]);
  assert.ok(assets.length >= 20, 'should precache hall, shared scripts, packs and games');

  for (const asset of assets) {
    const rel = asset.replace(/^\.\//, '');
    const target = rel === '' || rel.endsWith('/')
      ? path.join(publicDir, rel, 'index.html')
      : path.join(publicDir, rel);
    assert.ok(fs.existsSync(target), `SW precache target missing: ${asset} -> ${target}`);
  }
});

test('PlayLearnAudio persists mute state and degrades safely without Web Audio', () => {
  const storage = createMemoryStorage();
  assert.equal(Audio.isMuted(storage), false);
  assert.equal(Audio.toggleMuted(storage), true);
  assert.equal(Audio.isMuted(storage), true);
  assert.equal(Audio.play('correct', storage), false);

  assert.equal(Audio.toggleMuted(storage), false);
  assert.equal(Audio.isMuted(storage), false);
  // Node 环境无 window.AudioContext，应安全返回 false 而不抛异常
  assert.equal(Audio.unlock(), false);
  assert.equal(Audio.play('victory', storage), false);
  assert.equal(Audio.play('win', storage), false);
  assert.ok(Audio.PRESETS.includes('correct') && Audio.PRESETS.includes('dice'));
});

test('all HTML pages include iOS/iPadOS PWA metadata, touch icon, and touch-pwa stylesheet', () => {
  assert.ok(fs.existsSync(path.join(publicDir, 'apple-touch-icon.png')));
  assert.ok(fs.existsSync(path.join(publicDir, 'shared', 'touch-pwa.css')));
  const pages = [
    'index.html',
    'games/block-academy/index.html',
    'games/island-adventure/index.html',
    'games/spirit-autochess/index.html',
    'games/meteor-quiz/index.html',
    'games/word-duel/index.html',
    'games/word-dictation/index.html',
    'games/my-island/index.html',
    'games/tug-of-war/index.html',
    'games/adventure-world/index.html',
    'games/sprite-dex/index.html',
    'games/math-td/index.html',
    'games/poetry-jianghu/index.html',
    'games/weekly-challenge/index.html',
    'games/speaking-adventure/index.html',
    'games/ai-coach/index.html',
    'games/science-lab/index.html',
    'games/family-online/index.html',
    'games/family-sync/index.html',
    'games/open-world/index.html',
    'games/voxel-sandbox/index.html',
    'games/knowledge-racing/index.html',
    'games/coding-park/index.html',
    'games/china-geo/index.html',
    'games/mental-arena/index.html',
    'games/ai-storybook/index.html',
    'games/music-academy/index.html',
    'games/little-shop/index.html',
    'games/dream-city/index.html',
    'games/dungeon-3d/index.html',
    'games/space-explorer/index.html',
    'games/ai-pet/index.html',
    'games/ai-diagnosis/index.html',
    'games/civilization-history/index.html',
    'games/alchemy-lab/index.html',
    'games/sports-meet/index.html',
    'games/ocean-world/index.html',
    'games/open-world-3d/index.html'
  ];
  for (const rel of pages) {
    const html = fs.readFileSync(path.join(publicDir, rel), 'utf8');
    assert.ok(html.includes('viewport-fit=cover'), `${rel} missing viewport-fit=cover`);
    assert.ok(html.includes('apple-touch-icon.png'), `${rel} missing apple-touch-icon.png`);
    assert.ok(html.includes('apple-mobile-web-app-title'), `${rel} missing apple-mobile-web-app-title`);
    assert.ok(html.includes('touch-pwa.css'), `${rel} missing touch-pwa.css`);
  }
});

function createMockServiceWorkerHarness(scope = 'http://127.0.0.1:8787/playlearn/') {
  const swSource = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');
  const listeners = new Map();
  const cacheStores = new Map();
  let fetchImpl = async () => { throw new Error('offline'); };

  function makeCacheObj(map) {
    return {
      async addAll(assets) {
        for (const a of assets) {
          const full = a instanceof Request ? a.url : new URL(a, scope).href;
          if (full.endsWith('.js')) assert.equal(a.cache, 'no-cache');
          map.set(full, { ok: true, status: 200, type: 'basic', body: `CACHED:${full}`, clone() { return this; } });
        }
      },
      async put(req, res) {
        const key = typeof req === 'string' ? new URL(req, scope).href : req.url;
        map.set(key, res);
      },
      async match(req) {
        const key = typeof req === 'string' ? new URL(req, scope).href : req.url;
        return map.has(key) ? map.get(key) : undefined;
      }
    };
  }

  const caches = {
    async open(name) {
      if (!cacheStores.has(name)) cacheStores.set(name, new Map());
      return makeCacheObj(cacheStores.get(name));
    },
    async keys() {
      return Array.from(cacheStores.keys());
    },
    async delete(name) {
      return cacheStores.delete(name);
    }
  };

  const selfObj = {
    location: new URL('sw.js', scope),
    registration: { scope },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    }
  };

  const sandbox = {
    self: selfObj,
    caches,
    URL,
    Request,
    fetch: (...args) => fetchImpl(...args)
  };
  vm.runInNewContext(swSource, sandbox);

  async function runLifecycle(name) {
    let waited = Promise.resolve();
    listeners.get(name)({ waitUntil(p) { waited = p; } });
    await waited;
  }

  async function dispatchFetch(req) {
    let responded = false;
    let respPromise = null;
    listeners.get('fetch')({
      request: req,
      respondWith(p) {
        responded = true;
        respPromise = p;
      }
    });
    if (!responded) return { intercepted: false, response: undefined };
    return { intercepted: true, response: await respPromise };
  }

  return {
    cacheStores,
    setFetch(fn) { fetchImpl = fn; },
    runInstall: () => runLifecycle('install'),
    runActivate: () => runLifecycle('activate'),
    dispatchFetch
  };
}

test('Service Worker activate only deletes PlayLearn-prefixed old caches and preserves other same-origin app caches', async () => {
  const sw = createMockServiceWorkerHarness();
  sw.cacheStores.set('playlearn-cache-v4.0', new Map());
  sw.cacheStores.set('playlearn-cache-v5.0', new Map());
  sw.cacheStores.set('playlearn-cache-v6.0', new Map());
  sw.cacheStores.set('playlearn-cache-v7.0', new Map());
  sw.cacheStores.set('other-app-cache-v1', new Map([['http://127.0.0.1:8787/other-app/', { body: 'other' }]]));

  await sw.runInstall();
  await sw.runActivate();

  assert.equal(sw.cacheStores.has('playlearn-cache-v9.0.1'), true);
  assert.equal(sw.cacheStores.has('playlearn-cache-v7.0'), false);
  assert.equal(sw.cacheStores.has('playlearn-cache-v6.0'), false);
  assert.equal(sw.cacheStores.has('playlearn-cache-v5.0'), false);
  assert.equal(sw.cacheStores.has('playlearn-cache-v4.0'), false);
  assert.equal(sw.cacheStores.has('other-app-cache-v1'), true, 'must preserve non-PlayLearn same-origin caches');
});

test('Service Worker keeps online network-first and falls back query-stripped cache ONLY for in-scope precached static navigations when offline', async () => {
  const sw = createMockServiceWorkerHarness('http://127.0.0.1:8787/playlearn/');
  await sw.runInstall();
  await sw.runActivate();

  // 1. Online stays network-first
  sw.setFetch(async req => ({
    ok: true,
    status: 200,
    type: 'basic',
    body: `LIVE:${req.url}`,
    clone() { return this; }
  }));
  const onlineRes = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/playlearn/games/voxel-sandbox/?from=city&district=creator'
  });
  assert.equal(onlineRes.intercepted, true);
  assert.equal(onlineRes.response.body, 'LIVE:http://127.0.0.1:8787/playlearn/games/voxel-sandbox/?from=city&district=creator');

  // 2. Offline: precached navigations with query params fall back to clean precached path
  sw.setFetch(async () => { throw new Error('network offline'); });

  const voxelOffline = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/playlearn/games/voxel-sandbox/?from=city&district=creative'
  });
  assert.equal(voxelOffline.intercepted, true);
  assert.ok(voxelOffline.response && voxelOffline.response.ok);

  const meteorOffline = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/playlearn/games/meteor-quiz/?mode=wrong'
  });
  assert.equal(meteorOffline.intercepted, true);
  assert.equal(meteorOffline.response.body, 'CACHED:http://127.0.0.1:8787/playlearn/games/meteor-quiz/');

  const cityReturnOffline = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/playlearn/games/dream-city/?returned=1&district=creator'
  });
  assert.equal(cityReturnOffline.intercepted, true);
  assert.equal(cityReturnOffline.response.body, 'CACHED:http://127.0.0.1:8787/playlearn/games/dream-city/');

  // 3. Offline: non-navigation query request must NOT match query-stripped cache
  const nonNavQuery = await sw.dispatchFetch({
    method: 'GET',
    mode: 'cors',
    url: 'http://127.0.0.1:8787/playlearn/games/meteor-quiz/?mode=wrong'
  });
  assert.equal(nonNavQuery.intercepted, true);
  assert.equal(nonNavQuery.response, undefined);

  // 4. Offline: API requests & other apps on same origin must NOT be intercepted
  const apiReq = await sw.dispatchFetch({
    method: 'GET',
    mode: 'cors',
    url: 'http://127.0.0.1:8787/playlearn/api/sync/pull?rev=1'
  });
  assert.equal(apiReq.intercepted, false);

  const apiNav = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/playlearn/api/rooms?code=1234'
  });
  assert.equal(apiNav.intercepted, false);

  const otherApp = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/other-app/?foo=bar'
  });
  assert.equal(otherApp.intercepted, false);

  // 5. Offline: un-precached path inside scope must NOT match
  const unknownNav = await sw.dispatchFetch({
    method: 'GET',
    mode: 'navigate',
    url: 'http://127.0.0.1:8787/playlearn/not-precached/?foo=bar'
  });
  assert.equal(unknownNav.intercepted, true);
  assert.equal(unknownNav.response, undefined);
});
