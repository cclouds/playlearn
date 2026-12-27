/* PlayLearn V4.1 · 精灵伙伴跟随探索挂件（在我的学习小岛 / 精灵岛冒险 / 冒险大世界 / 开放世界中跟随小玩家） */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const Profile = window.PlayLearnProfile;
  const Sprites = window.PlayLearnSprites60;
  const storage = window.localStorage;
  if (!Profile || !Sprites || !storage) return;

  function getActivePartner() {
    const profile = Profile.loadProfile(storage);
    const codex = profile.spriteCodex;
    if (!codex || !codex.activePartnerId || !codex.owned || !codex.owned[codex.activePartnerId]) {
      return null;
    }
    const owned = codex.owned[codex.activePartnerId];
    const def = Sprites.getSpriteById(owned.id);
    if (!def) return null;
    const stageInfo = Sprites.getStageDisplay(def, owned.stage);
    return {
      id: def.id,
      name: stageInfo.name,
      emoji: stageInfo.emoji,
      level: owned.level,
      stage: owned.stage,
      skillName: def.skillName,
      skillLevel: owned.skillLevel,
      subject: def.subject,
      elementIcon: Sprites.ELEMENTS[def.subject].icon,
      rarityLabel: def.rarityLabel
    };
  }

  function mountCompanion() {
    if (document.getElementById('pl-sprite-companion')) return;
    const partner = getActivePartner();
    if (!partner) return;

    const style = document.createElement('style');
    style.textContent = `
      .pl-sprite-companion{
        position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:920;
        display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;
        background:rgba(255,255,255,.95);border:2.5px solid #202b4c;
        box-shadow:0 6px 0 rgba(32,43,76,.16);color:#202b4c;text-decoration:none;
        font:800 12px/1.2 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;
        transition:transform .2s;
      }
      .pl-sprite-companion:hover{transform:translateY(-2px)}
      .pl-sprite-companion-ico{font-size:22px;animation:plCompanionBob 2.2s ease-in-out infinite}
      .pl-sprite-companion small{display:block;font-size:10px;color:#556280;font-weight:700}
      @keyframes plCompanionBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
    `;
    document.head.appendChild(style);

    const a = document.createElement('a');
    a.id = 'pl-sprite-companion';
    a.className = 'pl-sprite-companion';
    a.href = '../sprite-dex/';
    a.title = `跟随伙伴：${partner.name}（点击前往精灵捕捉与进化中心）`;
    a.innerHTML = `
      <span class="pl-sprite-companion-ico">${partner.emoji}</span>
      <span>${partner.elementIcon} ${partner.name} Lv.${partner.level}<small>跟随探索中 · ${partner.skillName} Lv.${partner.skillLevel}</small></span>
    `;
    document.body.appendChild(a);
  }

  window.PlayLearnSpriteCompanion = { getActivePartner, mountCompanion };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCompanion);
  } else {
    mountCompanion();
  }
})();
