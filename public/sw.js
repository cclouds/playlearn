/* PlayLearn · 离线缓存 Service Worker（网络优先 + 离线回退缓存） */
const CACHE_NAME = 'playlearn-cache-v5.0';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './hall.css',
  './hall.js',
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
  './manifest.webmanifest',
  './shared/touch-pwa.css',
  './shared/questions.js',
  './shared/profile.js',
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
  './games/open-world/ui.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
