/* PlayLearn · 离线缓存 Service Worker（网络优先 + 作用域内预缓存导航离线回退） */
const CACHE_PREFIX = 'playlearn-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v12.0`;
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './version.json',
  './hall.css',
  './hall.js', './shared/world.js',
  './study/', './study/index.html', './study/app.js', './study/core.js', './study/style.css', './study/ink.js', './study/workshop.js',
  './centers/family/', './centers/family/index.html', './centers/family/style.css', './centers/family/app.js',
  './centers/workbench/', './centers/workbench/index.html', './centers/workbench/style.css', './centers/workbench/engine.js', './centers/workbench/app.js',
  './icon.svg',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './castle.svg',
  './island.svg',
  './autochess.svg',
  './meteor.svg',
  './word-duel.svg',
  './word-dictation.svg',
  './my-island.svg',
  './tug-of-war.svg',
  './adventure-world.svg',
  './open-world.svg',
  './sprite-dex.svg',
  './math-td.svg',
  './poetry-jianghu.svg',
  './weekly-challenge.svg',
  './speaking-adventure.svg',
  './ai-coach.svg',
  './science-lab.svg',
  './family-online.svg',
  './family-sync.svg',
  './voxel-sandbox.svg',
  './knowledge-racing.svg',
  './coding-park.svg',
  './china-geo.svg',
  './mental-arena.svg',
  './ai-storybook.svg',
  './music-academy.svg',
  './little-shop.svg',
  './dream-city.svg',
  './dungeon-3d.svg',
  './space-explorer.svg',
  './ai-pet.svg',
  './ai-diagnosis.svg',
  './civilization-history.svg',
  './alchemy-lab.svg',
  './sports-meet.svg',
  './ocean-world.svg',
  './open-world-3d.svg',
  './manifest.webmanifest',
  './shared/touch-pwa.css',
  './shared/polish-runtime.css',
  './shared/design-system.css',
  './shared/game-shell.css',
  './shared/icons.js',
  './shared/device-mode.js',
  './shared/perf.js',
  './shared/controls.js',
  './shared/recommender.js',
  './shared/sprite-art.js',
  './shared/game-shell.js',
  './shared/ui-effects.js',
  './shared/polish-runtime.js',
  './shared/questions.js',
  './shared/profile.js',
  './shared/curriculum.js',
  './shared/curriculum-runner.js',
  './shared/mistake-dungeon.js',
  './shared/daily-adventure.js',
  './shared/updater.js',
  './shared/ai-engine.js',
  './shared/backup.js',
  './shared/audio.js',
  './shared/quiz-ui.js',
  './shared/world-bridge.js',
  './shared/sprites-60.js',
  './shared/sprite-companion.js',
  './shared/qrcode-svg.js',
  './shared/sync-client.js',
  './shared/packs/grade1-starter.js',
  './shared/packs/grade2-bridge.js',
  './shared/packs/grade4-preview.js',
  './shared/packs/grade5-advance.js',
  './shared/packs/grade6-sprint.js',
  './shared/packs/poetry-idiom.js',
  './shared/packs/math-thinking.js',
  './games/block-academy/',
  './games/block-academy/index.html',
  './games/block-academy/style.css',
  './games/block-academy/adventure.js',
  './games/block-academy/expedition-ui.js',
  './games/block-academy/village.js',
  './games/block-academy/village-ui.js',
  './games/block-academy/game.js',
  './games/block-academy/ui.js',
  './games/island-adventure/',
  './games/island-adventure/index.html',
  './games/island-adventure/style.css',
  './games/island-adventure/data.js',
  './games/island-adventure/game.js',
  './games/island-adventure/ui.js',
  './games/spirit-autochess/',
  './games/spirit-autochess/index.html',
  './games/spirit-autochess/style.css',
  './games/spirit-autochess/data.js',
  './games/spirit-autochess/game.js',
  './games/spirit-autochess/ui.js',
  './games/meteor-quiz/',
  './games/meteor-quiz/index.html',
  './games/meteor-quiz/style.css',
  './games/meteor-quiz/game.js',
  './games/meteor-quiz/ui.js',
  './games/word-duel/',
  './games/word-duel/index.html',
  './games/word-duel/style.css',
  './games/word-duel/words.js',
  './games/word-duel/game.js',
  './games/word-duel/ui.js',
  './games/word-dictation/',
  './games/word-dictation/index.html',
  './games/word-dictation/style.css',
  './games/word-dictation/game.js',
  './games/word-dictation/ui.js',
  './games/my-island/',
  './games/my-island/index.html',
  './games/my-island/style.css',
  './games/my-island/game.js',
  './games/my-island/ui.js',
  './games/tug-of-war/',
  './games/tug-of-war/index.html',
  './games/tug-of-war/style.css',
  './games/tug-of-war/game.js',
  './games/tug-of-war/ui.js',
  './games/adventure-world/',
  './games/adventure-world/index.html',
  './games/adventure-world/style.css',
  './games/adventure-world/game.js',
  './games/adventure-world/ui.js',
  './games/sprite-dex/',
  './games/sprite-dex/index.html',
  './games/sprite-dex/style.css',
  './games/sprite-dex/game.js',
  './games/sprite-dex/ui.js',
  './games/math-td/',
  './games/math-td/index.html',
  './games/math-td/style.css',
  './games/math-td/game.js',
  './games/math-td/ui.js',
  './games/poetry-jianghu/',
  './games/poetry-jianghu/index.html',
  './games/poetry-jianghu/style.css',
  './games/poetry-jianghu/game.js',
  './games/poetry-jianghu/ui.js',
  './games/weekly-challenge/',
  './games/weekly-challenge/index.html',
  './games/weekly-challenge/style.css',
  './games/weekly-challenge/game.js',
  './games/weekly-challenge/ui.js',
  './games/speaking-adventure/',
  './games/speaking-adventure/index.html',
  './games/speaking-adventure/style.css',
  './games/speaking-adventure/game.js',
  './games/speaking-adventure/ui.js',
  './games/ai-coach/',
  './games/ai-coach/index.html',
  './games/ai-coach/style.css',
  './games/ai-coach/game.js',
  './games/ai-coach/ui.js',
  './games/science-lab/',
  './games/science-lab/index.html',
  './games/science-lab/style.css',
  './games/science-lab/game.js',
  './games/science-lab/ui.js',
  './games/family-online/',
  './games/family-online/index.html',
  './games/family-online/style.css',
  './games/family-online/game.js',
  './games/family-online/ui.js',
  './games/family-sync/',
  './games/family-sync/index.html',
  './games/family-sync/style.css',
  './games/family-sync/ui.js',
  './games/open-world/',
  './games/open-world/index.html',
  './games/open-world/style.css',
  './games/open-world/game.js',
  './games/open-world/ui.js',
  './games/voxel-sandbox/',
  './games/voxel-sandbox/index.html',
  './games/voxel-sandbox/style.css',
  './games/voxel-sandbox/game.js',
  './games/voxel-sandbox/ui.js',
  './games/knowledge-racing/',
  './games/knowledge-racing/index.html',
  './games/knowledge-racing/style.css',
  './games/knowledge-racing/game.js',
  './games/knowledge-racing/ui.js',
  './games/coding-park/',
  './games/coding-park/index.html',
  './games/coding-park/style.css',
  './games/coding-park/game.js',
  './games/coding-park/ui.js',
  './games/china-geo/',
  './games/china-geo/index.html',
  './games/china-geo/style.css',
  './games/china-geo/game.js',
  './games/china-geo/ui.js',
  './games/mental-arena/',
  './games/mental-arena/index.html',
  './games/mental-arena/style.css',
  './games/mental-arena/game.js',
  './games/mental-arena/ui.js',
  './games/ai-storybook/',
  './games/ai-storybook/index.html',
  './games/ai-storybook/style.css',
  './games/ai-storybook/game.js',
  './games/ai-storybook/ui.js',
  './games/music-academy/',
  './games/music-academy/index.html',
  './games/music-academy/style.css',
  './games/music-academy/game.js',
  './games/music-academy/ui.js',
  './games/little-shop/',
  './games/little-shop/index.html',
  './games/little-shop/style.css',
  './games/little-shop/game.js',
  './games/little-shop/ui.js',
  './games/dream-city/',
  './games/dream-city/index.html',
  './games/dream-city/style.css',
  './games/dream-city/game.js',
  './games/dream-city/ui.js',
  './games/dungeon-3d/',
  './games/dungeon-3d/index.html',
  './games/dungeon-3d/style.css',
  './games/dungeon-3d/game.js',
  './games/dungeon-3d/ui.js',
  './games/space-explorer/',
  './games/space-explorer/index.html',
  './games/space-explorer/style.css',
  './games/space-explorer/game.js',
  './games/space-explorer/ui.js',
  './games/ai-pet/',
  './games/ai-pet/index.html',
  './games/ai-pet/style.css',
  './games/ai-pet/game.js',
  './games/ai-pet/ui.js',
  './games/ai-diagnosis/',
  './games/ai-diagnosis/index.html',
  './games/ai-diagnosis/style.css',
  './games/ai-diagnosis/game.js',
  './games/ai-diagnosis/ui.js',
  './games/civilization-history/',
  './games/civilization-history/index.html',
  './games/civilization-history/style.css',
  './games/civilization-history/game.js',
  './games/civilization-history/ui.js',
  './games/alchemy-lab/',
  './games/alchemy-lab/index.html',
  './games/alchemy-lab/style.css',
  './games/alchemy-lab/game.js',
  './games/alchemy-lab/ui.js',
  './games/sports-meet/',
  './games/sports-meet/index.html',
  './games/sports-meet/style.css',
  './games/sports-meet/game.js',
  './games/sports-meet/ui.js',
  './games/ocean-world/',
  './games/ocean-world/index.html',
  './games/ocean-world/style.css',
  './games/ocean-world/game.js',
  './games/ocean-world/ui.js',
  './games/open-world-3d/',
  './games/open-world-3d/index.html',
  './games/open-world-3d/style.css',
  './games/open-world-3d/game.js',
  './games/open-world-3d/ui.js'
];

function getScopeUrl() {
  const base = (self.registration && self.registration.scope) || (self.location && self.location.href) || 'http://localhost/';
  return new URL('./', base);
}

let cachedNavScopeHref = null;
let cachedNavSet = null;

function getPrecachedNavSet(scopeUrl) {
  if (cachedNavSet && cachedNavScopeHref === scopeUrl.href) return cachedNavSet;
  const set = new Set();
  for (const asset of PRECACHE_ASSETS) {
    if (asset === './' || asset.endsWith('/') || asset.endsWith('.html')) {
      const resolved = new URL(asset, scopeUrl);
      set.add(resolved.origin + resolved.pathname);
    }
  }
  cachedNavScopeHref = scopeUrl.href;
  cachedNavSet = set;
  return set;
}

function resolvePrecachedNavUrl(url, scopeUrl) {
  if (url.origin !== scopeUrl.origin) return null;
  if (!url.pathname.startsWith(scopeUrl.pathname)) return null;
  const relPath = url.pathname.slice(scopeUrl.pathname.length);
  if (relPath.startsWith('api/')) return null;
  const cleanUrl = url.origin + url.pathname;
  return getPrecachedNavSet(scopeUrl).has(cleanUrl) ? cleanUrl : null;
}

self.addEventListener('install', event => {
  const assets = PRECACHE_ASSETS.map(path =>
    path.endsWith('.js') || path === './' || path === './index.html'
      ? new Request(new URL(path, getScopeUrl()), { cache: 'no-cache' }) : path
  );
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(assets)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const scopeUrl = getScopeUrl();
  const url = new URL(event.request.url);
  if (url.origin !== scopeUrl.origin) return;
  if (!url.pathname.startsWith(scopeUrl.pathname)) return;
  const relPath = url.pathname.slice(scopeUrl.pathname.length);
  if (relPath.startsWith('api/')) return;

  const isNavigation = event.request.mode === 'navigate';
  const precachedNavUrl = isNavigation ? resolvePrecachedNavUrl(url, scopeUrl) : null;

  event.respondWith(
    fetch(event.request, relPath.endsWith('.js') || relPath === '' || relPath === 'index.html' ? { cache: 'no-cache' } : undefined)
      .then(response => {
        if (response && response.ok && response.type === 'basic') {
          const clone = response.clone();
          const cacheKey = precachedNavUrl || (!url.search ? event.request : null);
          if (cacheKey) {
            caches.open(CACHE_NAME).then(cache => cache.put(cacheKey, clone)).catch(() => {});
          }
        }
        return response;
      })
      .catch(() =>
        caches.open(CACHE_NAME).then(cache =>
          cache.match(event.request).then(exact => {
            if (exact) return exact;
            if (!precachedNavUrl) return undefined;
            return cache.match(precachedNavUrl).then(navHit => {
              if (navHit) return navHit;
              if (precachedNavUrl.endsWith('/')) {
                return cache.match(precachedNavUrl + 'index.html');
              }
              return undefined;
            });
          })
        )
      )
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data === 'study-assets' && event.ports[0]) {
    event.ports[0].postMessage({
      name: CACHE_NAME,
      base: getScopeUrl().href,
      assets: PRECACHE_ASSETS.filter(path => path.startsWith('./games/'))
    });
  }
});
