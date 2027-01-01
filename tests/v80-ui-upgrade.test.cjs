const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.join(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const Icons = require('../public/shared/icons.js');
const Sprites = require('../public/shared/sprites-60.js');
const SpriteArt = require('../public/shared/sprite-art.js');
const Shell = require('../public/shared/game-shell.js');

test('V7.1 & V8.0: Zero third-party runtime dependencies & complete vector icon set', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '11.0.0');
  assert.equal(pkg.dependencies, undefined, 'must remain zero third-party runtime dependencies');

  const names = Icons.listNames();
  assert.ok(names.length >= 30, 'should provide 30+ original vector icons');
  for (const name of ['home', 'games', 'companion', 'me', 'play', 'search', 'parent', 'fullscreen', 'pause']) {
    const svg = Icons.icon(name, { size: 18 });
    assert.ok(svg.includes('<svg') && svg.includes('viewBox="0 0 24 24"'), `icon ${name} must render valid SVG`);
  }
});

test('V7.2 & V7.8: Console Hall provides 4-tab navigation, search, all 37 game entries, and Parent Space SVG visualization containers', () => {
  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  for (const tab of ['home', 'games', 'companion', 'me']) {
    assert.ok(html.includes(`data-view="${tab}"`), `missing console view ${tab}`);
    assert.ok(html.includes(`data-console-tab="${tab}"`), `missing console nav button ${tab}`);
  }
  assert.ok(html.includes('id="game-search-input"'), 'missing games library search input');
  assert.ok(html.includes('id="continue-last-link"'), 'missing hero continue adventure CTA');
  assert.ok(html.includes('id="today-recommendations"'), 'missing today recommendations container');
  assert.ok(html.includes('id="quick-shelf"'), 'missing recent/favorites quick shelf');
  assert.ok(html.includes('id="parent-subject-rings"'), 'missing V7.8 parent 4-subject SVG visualization container');
  assert.ok(html.includes('id="lock-dialog"'), 'parent lock dialog must be preserved');

  const gameLinks = [...html.matchAll(/data-launch-game="([^"]+)"/g)].map(m => m[1]);
  const uniqueGames = new Set(gameLinks);
  assert.equal(uniqueGames.size, 37, 'all 37 games must be present in hall');
});

test('V7.3: All 37 games have unique, hand-crafted 640x360 original SVG covers (no duplicate templates)', () => {
  const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  const gridStart = html.indexOf('id="games-grid"');
  const gridEnd = html.indexOf('id="view-companion"');
  const gridHtml = html.slice(gridStart, gridEnd);
  const covers = [...gridHtml.matchAll(/<img src="([^"]+\.svg)"/g)].map(m => m[1]);
  assert.equal(covers.length, 37, 'all 37 game cards must reference an SVG cover');
  assert.equal(new Set(covers).size, 37, 'each of the 37 games must have its own distinct cover file');

  const hashes = new Set();
  for (const cov of covers) {
    const svg = fs.readFileSync(path.join(publicDir, cov), 'utf8');
    assert.ok(svg.includes('viewBox="0 0 640 360"'), `${cov} must be 640x360 HD 16:9 SVG`);
    assert.ok(svg.length > 900, `${cov} must contain rich scene details (>900 bytes)`);
    assert.ok(!hashes.has(svg), `${cov} must not duplicate another cover`);
    hashes.add(svg);
  }
});

test('V7.4, V7.7 & V8.0: Unified immersive shell, design system, icons, and SW v11.0 precache cover all 37 games', () => {
  const gamesDir = path.join(publicDir, 'games');
  const slugs = fs.readdirSync(gamesDir).filter(d => fs.statSync(path.join(gamesDir, d)).isDirectory()).sort();
  assert.equal(slugs.length, 37);

  for (const slug of slugs) {
    const html = fs.readFileSync(path.join(gamesDir, slug, 'index.html'), 'utf8');
    for (const dep of ['design-system.css', 'game-shell.css', 'icons.js', 'game-shell.js']) {
      assert.ok(html.includes(dep), `${slug}/index.html missing ${dep}`);
    }
  }

  const sw = fs.readFileSync(path.join(publicDir, 'sw.js'), 'utf8');
  assert.ok(sw.includes("v11.0"), 'sw.js should bump cache name to v11.0');
  for (const asset of ['./shared/icons.js', './shared/sprite-art.js', './shared/game-shell.css', './shared/game-shell.js']) {
    assert.ok(sw.includes(asset), `sw.js PRECACHE_ASSETS missing ${asset}`);
  }
  assert.equal(typeof Shell.showResult, 'function');
  assert.equal(typeof Shell.toggleFullscreen, 'function');
});

test('V7.6: Original vector sprite art generates distinct animated SVG for all 60 sprites across 3 evolution stages', () => {
  assert.equal(Sprites.SPRITES.length, 60);
  const stage1Set = new Set();
  for (const sp of Sprites.SPRITES) {
    const s1 = SpriteArt.renderSpriteSvg(sp.id, { stage: 1, size: 80 });
    const s3 = SpriteArt.renderSpriteSvg(sp.id, { stage: 3, size: 80 });
    assert.ok(s1.includes('<svg') && s1.includes('stage-1'), `sprite ${sp.id} stage 1 SVG invalid`);
    assert.ok(s3.includes('stage-3') && s3.length > s1.length, `sprite ${sp.id} stage 3 must visually grow wings/crown/halo`);
    stage1Set.add(s1);
  }
  assert.equal(stage1Set.size, 60, 'each of the 60 sprites should produce distinct SVG markup');
});
