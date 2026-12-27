const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
    'games/open-world/index.html'
  ];
  for (const rel of pages) {
    const html = fs.readFileSync(path.join(publicDir, rel), 'utf8');
    assert.ok(html.includes('viewport-fit=cover'), `${rel} missing viewport-fit=cover`);
    assert.ok(html.includes('apple-touch-icon.png'), `${rel} missing apple-touch-icon.png`);
    assert.ok(html.includes('apple-mobile-web-app-title'), `${rel} missing apple-mobile-web-app-title`);
    assert.ok(html.includes('touch-pwa.css'), `${rel} missing touch-pwa.css`);
  }
});
