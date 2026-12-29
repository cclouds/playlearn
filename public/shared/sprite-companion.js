/* PlayLearn V7.6 · 原创矢量精灵伙伴跟随挂件（轻巧悬浮、不遮挡底部操作区） */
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

    if (!document.getElementById('pl-sprite-companion-css')) {
      const style = document.createElement('style');
      style.id = 'pl-sprite-companion-css';
      style.textContent = `
        .pl-sprite-companion{
          position:fixed;right:calc(12px + env(safe-area-inset-right,0px));
          top:calc(58px + env(safe-area-inset-top,0px));z-index:840;
          display:inline-flex;align-items:center;gap:8px;padding:5px 11px 5px 7px;border-radius:999px;
          background:rgba(255,255,255,.92);backdrop-filter:blur(10px);
          border:1.5px solid rgba(29,39,71,.14);
          box-shadow:0 3px 0 rgba(29,39,71,.08),0 8px 20px rgba(29,39,71,.1);
          color:#1d2747;text-decoration:none;
          font:800 12px/1.2 var(--pl-font, "PingFang SC", system-ui, sans-serif);
          transition:transform .16s ease, opacity .16s ease;
        }
        .pl-sprite-companion:hover{transform:translateY(-2px)}
        .pl-sprite-companion-art{width:30px;height:30px;display:grid;place-items:center;flex:none}
        .pl-sprite-companion small{display:block;font-size:10px;color:#5a6887;font-weight:700}
        body[data-pl-immersive="1"] .pl-sprite-companion{opacity:.72;transform:scale(.88);transform-origin:top right}
        @media (max-width:720px){
          .pl-sprite-companion{top:auto;bottom:calc(12px + env(safe-area-inset-bottom,0px));right:50%;transform:translateX(50%);padding:4px 10px 4px 6px}
          .pl-sprite-companion small{display:none}
          body[data-pl-has-stage="1"] .pl-sprite-companion{display:none}
        }
      `;
      document.head.appendChild(style);
    }

    const artHtml = window.PlayLearnSpriteArt && typeof window.PlayLearnSpriteArt.renderSpriteSvg === 'function'
      ? window.PlayLearnSpriteArt.renderSpriteSvg(partner.id, { stage: partner.stage, size: 30, animate: true })
      : `<span>${partner.emoji}</span>`;

    const a = document.createElement('a');
    a.id = 'pl-sprite-companion';
    a.className = 'pl-sprite-companion';
    a.href = '../sprite-dex/';
    a.title = `跟随伙伴：${partner.name}（点击前往精灵捕捉与进化中心）`;
    a.innerHTML = `
      <span class="pl-sprite-companion-art">${artHtml}</span>
      <span>${partner.name} Lv.${partner.level}<small>${partner.skillName} Lv.${partner.skillLevel}</small></span>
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
