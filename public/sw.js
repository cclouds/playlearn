/* PlayLearn · 离线缓存 Service Worker（网络优先 + 离线回退缓存） */
const CACHE_NAME = 'playlearn-cache-v4.0';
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
  './manifest.webmanifest',
  './shared/touch-pwa.css',
  './shared/questions.js',
  './shared/profile.js',
  './shared/ai-engine.js',
  './shared/backup.js',
  './shared/audio.js',
  './shared/quiz-ui.js',
  './shared/world-bridge.js',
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
  './games/adventure-world/ui.js'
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
