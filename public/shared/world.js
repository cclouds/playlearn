/* 五座地标按档案记录最高进度，重复通关不会重复发放。 */
(() => {
  const P = window.PlayLearnProfile;
  const storage = localStorage;
  const owner = P.getActiveProfileId(storage);
  const places = [
    ['math-td', '🏰', '守护堡', '守住全部六波', 6],
    ['knowledge-racing', '🏎️', '风驰谷', '完成四站锦标赛', 4],
    ['little-shop', '🏪', '商业街', '完成六次收款', 6],
    ['sprite-dex', '🐲', '精灵林', '点亮四座守卫塔', 5],
    ['voxel-sandbox', '🧱', '造物岛', '领取三项建造奖励', 3],
  ];

  function stats(p) {
    const marks = p.study?.world?.marks || {};
    const scores = places.map(([id, , , , max]) => Math.min(max, Math.max(0, Number(marks[id]) || 0)));
    const total = scores.reduce((a, b) => a + b, 0);
    return { scores, total, level: 1 + Math.floor(total / 3) };
  }
  function update(change) {
    const p = P.loadProfile(storage);
    p.study ??= {};
    const world = (p.study.world ??= {});
    world.marks ??= {};
    if (!change(world, p)) return;
    world.updated = Date.now();
    const saved = P.saveProfile(storage, p);
    if (!saved.ok) {
      window.PlayLearnUI?.showToast(saved.error);
      return;
    }
    render();
  }
  function earn(id, value) {
    if (owner !== P.getActiveProfileId(storage)) return;
    update((w, p) => {
      if ((w.marks[id] || 0) >= value) return false;
      const gain = (value - (w.marks[id] || 0)) * 5;
      p.islandHome.coins += gain;
      p.islandHome.totalCoinsEarned += gain;
      w.marks[id] = value;
      return true;
    });
  }
  function render() {
    const el = document.getElementById('world-map');
    if (!el) return;
    const p = P.loadProfile(storage);
    const { scores, total, level } = stats(p);
    const heroes = window.AdventureWorldData.HERO_CLASSES;
    const hero = heroes.find((h) => h.id === p.adventureWorld.heroClass) || heroes[0];
    const homes = Object.values(p.islandHome?.buildings || {}).reduce((n, v) => n + Number(v), 0);
    el.innerHTML = `<div class="world-title"><h2>星海群岛</h2>
      <button class="pl-btn" title="切换角色">${hero.icon} ${hero.name} · Lv.${level} ⇄</button>
      <strong>⭐ ${total}/24</strong></div>
      <div class="world-places">${places
        .map(
          ([id, icon, name, goal, max], i) =>
            `<a href="games/${id}/" data-launch-game="${id}" data-launch-name="${name}">
         <span>${icon}</span><b>${name} ${scores[i] === max ? '🏅' : ''}</b><small>${goal}</small>
         <progress max="${max}" value="${scores[i]}"></progress>${scores[i]}/${max}</a>`
        )
        .join('')}</div>
      <div class="world-title"><a href="games/my-island/">🏡 我的家园 · 建筑总等级 ${homes} →</a>
      <a href="games/adventure-world/">装备与远征 →</a></div>
      <small>每星获得 5 家园金币，每 3 星升一级，每级为塔防增加 5 初始金币、赛车增加 2% 漂移充能。完成地标收集勋章。</small>`;
    el.querySelector('button').onclick = () =>
      update((w, profile) => {
        profile.adventureWorld.heroClass = heroes[(heroes.indexOf(hero) + 1) % heroes.length].id;
        return true;
      });
  }
  window.PlayWorld = { earn, render, level: () => stats(P.loadProfile(storage)).level };
  window.addEventListener('pageshow', render);
})();
