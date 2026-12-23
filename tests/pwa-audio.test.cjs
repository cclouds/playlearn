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
  assert.equal(Audio.play('victory', storage), false);
  assert.ok(Audio.PRESETS.includes('correct') && Audio.PRESETS.includes('dice'));
});
