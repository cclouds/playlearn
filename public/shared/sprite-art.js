/* PlayLearn V7.6 · 60 只原创学科精灵矢量形象、萌宠动画与三阶进化庆典特效
 * 贯通：主机大厅伙伴卡片、精灵图鉴与进化、AI 萌宠、跟随挂件与 3D 开放世界/地牢
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./sprites-60.js'));
  } else {
    root.PlayLearnSpriteArt = factory(root.PlayLearnSprites60);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Sprites) {
  const ELEMENT_PALETTES = {
    chinese: { primary: '#2ec486', secondary: '#a7f3d0', accent: '#107a52', glow: 'rgba(46, 196, 134, 0.34)', cheek: '#fda4af', crest: '#ffbe2e' },
    math:    { primary: '#ff6b4a', secondary: '#fde68a', accent: '#c23a1d', glow: 'rgba(255, 107, 74, 0.34)', cheek: '#fca5a5', crest: '#ffbe2e' },
    english: { primary: '#38a8ff', secondary: '#bae6fd', accent: '#1565b8', glow: 'rgba(56, 168, 255, 0.34)', cheek: '#fbcfe8', crest: '#7fe4cd' },
    science: { primary: '#7c5cff', secondary: '#ddd6fe', accent: '#482db8', glow: 'rgba(124, 92, 255, 0.34)', cheek: '#f9a8d4', crest: '#ffbe2e' }
  };

  function hashNum(str) {
    let h = 2166136261;
    const s = String(str || 'sp-ch-01');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function resolveSpriteSpec(spriteOrId, stageOpt) {
    let def = null;
    if (typeof spriteOrId === 'string') {
      def = Sprites && typeof Sprites.getSpriteById === 'function' ? Sprites.getSpriteById(spriteOrId) : null;
    } else if (spriteOrId && typeof spriteOrId === 'object') {
      def = spriteOrId;
    }
    const id = (def && def.id) || (typeof spriteOrId === 'string' ? spriteOrId : 'sp-ch-01');
    const subject = (def && def.subject) || (id.includes('-ma-') ? 'math' : id.includes('-en-') ? 'english' : id.includes('-sc-') ? 'science' : 'chinese');
    const rarity = (def && def.rarity) || 'common';
    const stage = Math.max(1, Math.min(3, Number(stageOpt) || 1));
    const h = hashNum(id);
    return {
      id,
      name: (def && def.name) || '学科精灵',
      subject,
      rarity,
      stage,
      earStyle: h % 5,        // 0: fox ears, 1: round bear, 2: bunny tall, 3: dragon horns, 4: leaf/fin ears
      bodyStyle: (h >> 3) % 3, // 0: round chibi, 1: pear plush, 2: floating crystal wisp
      eyeStyle: (h >> 5) % 3,  // 0: starry big eyes, 1: cheerful arc, 2: heroic sharp
      markStyle: (h >> 7) % 4, // 0: star, 1: leaf/flame/drop/bolt, 2: diamond, 3: stripes
      palette: ELEMENT_PALETTES[subject] || ELEMENT_PALETTES.chinese
    };
  }

  /**
   * 渲染原创多层矢量 SVG 精灵（随 1/2/3 阶进化成长出翅膀、皇冠、尾巴与光环）
   */
  function renderSpriteSvg(spriteOrId, opts) {
    const o = opts || {};
    const spec = resolveSpriteSpec(spriteOrId, o.stage || 1);
    const size = Number(o.size) || 96;
    const animate = o.animate !== false;
    const p = spec.palette;
    const uid = `sp-${spec.id.replace(/[^a-z0-9]/gi, '')}-s${spec.stage}-${Math.floor(hashNum(spec.id) % 997)}`;

    // 阶位进化增益：2 阶长出披风/双翼或元素尾，3 阶增加圣辉王冠、星环与双翼
    const hasWings = spec.stage >= 2 || spec.rarity === 'legendary';
    const hasCrown = spec.stage >= 3 || (spec.rarity === 'legendary' && spec.stage >= 2);
    const hasHalo = spec.stage >= 2 || spec.rarity === 'epic' || spec.rarity === 'legendary';

    let earsSvg = '';
    if (spec.earStyle === 0) {
      earsSvg = `<polygon points="28,46 18,12 46,34" fill="${p.primary}"/><polygon points="30,42 24,20 42,35" fill="${p.secondary}"/>
                 <polygon points="92,46 102,12 74,34" fill="${p.primary}"/><polygon points="90,42 96,20 78,35" fill="${p.secondary}"/>`;
    } else if (spec.earStyle === 1) {
      earsSvg = `<circle cx="32" cy="30" r="15" fill="${p.primary}"/><circle cx="32" cy="30" r="8" fill="${p.secondary}"/>
                 <circle cx="88" cy="30" r="15" fill="${p.primary}"/><circle cx="88" cy="30" r="8" fill="${p.secondary}"/>`;
    } else if (spec.earStyle === 2) {
      earsSvg = `<ellipse cx="40" cy="24" rx="10" ry="22" transform="rotate(-14 40 24)" fill="${p.primary}"/><ellipse cx="40" cy="25" rx="5" ry="14" transform="rotate(-14 40 25)" fill="${p.secondary}"/>
                 <ellipse cx="80" cy="24" rx="10" ry="22" transform="rotate(14 80 24)" fill="${p.primary}"/><ellipse cx="80" cy="25" rx="5" ry="14" transform="rotate(14 80 25)" fill="${p.secondary}"/>`;
    } else if (spec.earStyle === 3) {
      earsSvg = `<path d="M36 40 Q20 18 32 8 Q40 22 48 34 Z" fill="${p.crest}"/><path d="M84 40 Q100 18 88 8 Q80 22 72 34 Z" fill="${p.crest}"/>`;
    } else {
      earsSvg = `<path d="M30 46 Q8 32 22 18 Q38 26 44 40 Z" fill="${p.accent}"/><path d="M90 46 Q112 32 98 18 Q82 26 76 40 Z" fill="${p.accent}"/>`;
    }

    const wingsSvg = hasWings ? `
      <g class="pl-sp-wings">
        <path d="M24 68 Q2 44 14 34 Q26 44 30 62 Z" fill="${p.secondary}" stroke="${p.accent}" stroke-width="2"/>
        <path d="M96 68 Q118 44 106 34 Q94 44 90 62 Z" fill="${p.secondary}" stroke="${p.accent}" stroke-width="2"/>
        ${spec.stage >= 3 ? `<path d="M26 78 Q4 72 12 58 Q24 64 30 74 Z" fill="${p.crest}"/><path d="M94 78 Q116 72 108 58 Q96 64 90 74 Z" fill="${p.crest}"/>` : ''}
      </g>` : '';

    const haloSvg = hasHalo ? `
      <ellipse class="pl-sp-halo" cx="60" cy="64" rx="50" ry="16" transform="rotate(-10 60 64)" fill="none" stroke="${p.crest}" stroke-width="${spec.stage >= 3 ? 3.5 : 2.5}" stroke-dasharray="8 6" opacity="0.88"/>` : '';

    const crownSvg = hasCrown ? `
      <polygon points="44,24 50,8 60,18 70,8 76,24" fill="${p.crest}" stroke="${p.accent}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="60" cy="18" r="3" fill="#ffffff"/>` : '';

    let bodySvg = '';
    if (spec.bodyStyle === 0) {
      bodySvg = `<circle cx="60" cy="66" r="36" fill="url(#${uid}-g)"/><ellipse cx="60" cy="76" rx="22" ry="18" fill="#ffffff" opacity="0.88"/>`;
    } else if (spec.bodyStyle === 1) {
      bodySvg = `<path d="M60 30 C84 30 98 52 96 76 C94 96 80 104 60 104 C40 104 26 96 24 76 C22 52 36 30 60 30 Z" fill="url(#${uid}-g)"/><ellipse cx="60" cy="80" rx="22" ry="17" fill="#ffffff" opacity="0.86"/>`;
    } else {
      bodySvg = `<path d="M60 28 C82 28 96 48 94 70 C92 92 74 104 60 106 C46 104 28 92 26 70 C24 48 38 28 60 28 Z" fill="url(#${uid}-g)"/><ellipse cx="60" cy="74" rx="24" ry="16" fill="#ffffff" opacity="0.82"/>`;
    }

    let eyesSvg = '';
    if (spec.eyeStyle === 1) {
      eyesSvg = `<path d="M40 64 Q46 56 52 64" fill="none" stroke="#1d2747" stroke-width="3.6" stroke-linecap="round"/>
                 <path d="M68 64 Q74 56 80 64" fill="none" stroke="#1d2747" stroke-width="3.6" stroke-linecap="round"/>`;
    } else {
      eyesSvg = `<g class="pl-sp-eyes">
        <circle cx="46" cy="62" r="6.8" fill="#1d2747"/><circle cx="44" cy="59.5" r="2.5" fill="#ffffff"/><circle cx="48.5" cy="64" r="1.2" fill="#ffffff"/>
        <circle cx="74" cy="62" r="6.8" fill="#1d2747"/><circle cx="72" cy="59.5" r="2.5" fill="#ffffff"/><circle cx="76.5" cy="64" r="1.2" fill="#ffffff"/>
      </g>`;
    }

    const markSvg = spec.subject === 'chinese'
      ? `<path d="M60 36 C68 36 72 44 60 50 C48 44 52 36 60 36 Z" fill="${p.secondary}"/>`
      : spec.subject === 'math'
        ? `<polygon points="60,34 64,43 72,44 65,49 67,56 60,52 53,56 55,49 48,44 56,43" fill="${p.crest}"/>`
        : spec.subject === 'english'
          ? `<path d="M60 35 Q68 45 60 52 Q52 45 60 35 Z" fill="#ffffff"/>`
          : `<polygon points="62,34 54,46 61,46 57,56 67,43 60,43" fill="${p.crest}"/>`;

    const cls = `pl-sprite-svg${animate ? ' is-animated' : ''} stage-${spec.stage} rarity-${spec.rarity}`;
    return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="${spec.name}">
      <defs>
        <radialGradient id="${uid}-g" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stop-color="${p.secondary}"/>
          <stop offset="52%" stop-color="${p.primary}"/>
          <stop offset="100%" stop-color="${p.accent}"/>
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="108" rx="28" ry="7" fill="${p.glow}"/>
      ${haloSvg}
      <g class="pl-sp-float">
        ${wingsSvg}
        ${earsSvg}
        ${bodySvg}
        ${markSvg}
        ${eyesSvg}
        <ellipse cx="36" cy="72" rx="6" ry="3.6" fill="${p.cheek}" opacity="0.72"/>
        <ellipse cx="84" cy="72" rx="6" ry="3.6" fill="${p.cheek}" opacity="0.72"/>
        <path d="M54 73 Q60 79 66 73" fill="none" stroke="#1d2747" stroke-width="3" stroke-linecap="round"/>
        ${crownSvg}
      </g>
    </svg>`;
  }

  /**
   * 在 2D/3D Canvas 中直接绘制原创精灵伙伴（供 3D 开放世界与 3D 地牢调用，彻底替代纯 Emoji 圆点）
   */
  function drawSpriteOnCanvas(ctx, x, y, radius, spriteOrId, stage, timeSec) {
    if (!ctx) return;
    const spec = resolveSpriteSpec(spriteOrId, stage || 1);
    const p = spec.palette;
    const r = Math.max(8, radius || 18);
    const bob = Math.sin((timeSec || 0) * 4.5) * (r * 0.12);
    ctx.save();
    ctx.translate(x, y + bob);

    // 外发光环
    if (spec.stage >= 2 || spec.rarity === 'epic' || spec.rarity === 'legendary') {
      ctx.strokeStyle = p.crest;
      ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.35, r * 0.45, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 进化小翼
    if (spec.stage >= 2) {
      ctx.fillStyle = p.secondary;
      ctx.beginPath();
      ctx.ellipse(-r * 0.95, -r * 0.1, r * 0.42, r * 0.22, -0.5, 0, Math.PI * 2);
      ctx.ellipse(r * 0.95, -r * 0.1, r * 0.42, r * 0.22, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // 耳朵/角
    ctx.fillStyle = p.primary;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.35); ctx.lineTo(-r * 0.92, -r * 1.15); ctx.lineTo(-r * 0.22, -r * 0.72); ctx.closePath();
    ctx.moveTo(r * 0.72, -r * 0.35); ctx.lineTo(r * 0.92, -r * 1.15); ctx.lineTo(r * 0.22, -r * 0.72); ctx.closePath();
    ctx.fill();

    // 渐变主体
    const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.15, 0, 0, r);
    grad.addColorStop(0, p.secondary);
    grad.addColorStop(0.55, p.primary);
    grad.addColorStop(1, p.accent);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 肚皮浅色高光
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.22, r * 0.58, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // 双眼
    ctx.fillStyle = '#1d2747';
    ctx.beginPath();
    ctx.arc(-r * 0.34, -r * 0.08, r * 0.17, 0, Math.PI * 2);
    ctx.arc(r * 0.34, -r * 0.08, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.39, -r * 0.13, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.29, -r * 0.13, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // 3 阶皇冠
    if (spec.stage >= 3) {
      ctx.fillStyle = p.crest;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.9);
      ctx.lineTo(-r * 0.25, -r * 1.35);
      ctx.lineTo(0, -r * 1.05);
      ctx.lineTo(r * 0.25, -r * 1.35);
      ctx.lineTo(r * 0.42, -r * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('pl-sprite-art-css')) return;
    const style = document.createElement('style');
    style.id = 'pl-sprite-art-css';
    style.textContent = `
      .pl-sprite-svg{display:inline-block;overflow:visible;filter:drop-shadow(0 6px 10px rgba(29,39,71,.12))}
      .pl-sprite-svg.is-animated .pl-sp-float{animation:plSpFloat 2.8s ease-in-out infinite;transform-origin:60px 66px}
      .pl-sprite-svg.is-animated .pl-sp-halo{animation:plSpHalo 5s linear infinite;transform-origin:60px 64px}
      .pl-sprite-svg.is-animated .pl-sp-eyes{animation:plSpBlink 4.6s ease-in-out infinite;transform-origin:60px 62px}
      @keyframes plSpFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
      @keyframes plSpHalo{0%{opacity:.55}50%{opacity:1}100%{opacity:.55}}
      @keyframes plSpBlink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(0.12)}}
      .pl-evo-overlay{position:fixed;inset:0;z-index:1500;background:rgba(16,20,44,.72);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px}
      .pl-evo-card{width:min(92vw,400px);background:linear-gradient(180deg,#ffffff,#f5f2ff);border-radius:28px;border:2px solid rgba(91,80,230,.28);box-shadow:0 24px 60px rgba(16,20,44,.38);padding:24px;text-align:center;color:#1d2747;position:relative;overflow:hidden}
      .pl-evo-burst{position:absolute;inset:-40px;background:radial-gradient(circle,rgba(255,190,46,.42),rgba(91,80,230,.14) 50%,transparent 72%);animation:plEvoPulse 1.6s ease-in-out infinite;pointer-events:none}
      @keyframes plEvoPulse{0%,100%{transform:scale(.92);opacity:.7}50%{transform:scale(1.08);opacity:1}}
      .pl-evo-stage-wrap{position:relative;z-index:2;display:grid;justify-items:center;gap:10px}
      .pl-evo-badge{display:inline-flex;padding:4px 12px;border-radius:999px;background:#fff4d4;color:#8a5200;font-size:12px;font-weight:900}
      .pl-evo-title{margin:0;font-size:22px;font-weight:900}
      .pl-evo-sub{margin:0;font-size:14px;color:#5a6887;font-weight:700}
      html[data-reduced-motion="1"] .pl-sprite-svg .pl-sp-float,
      html[data-reduced-motion="1"] .pl-sprite-svg .pl-sp-halo,
      html[data-reduced-motion="1"] .pl-sprite-svg .pl-sp-eyes,
      html[data-reduced-motion="1"] .pl-evo-burst{animation:none!important}
    `;
    document.head.appendChild(style);
  }

  /**
   * 触发原创成长进化庆典动效弹层（尊重减弱动画与全局静音）
   */
  function playEvolutionEffect(opts) {
    if (typeof document === 'undefined') return;
    ensureStyles();
    const o = opts || {};
    const existing = document.getElementById('pl-evo-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'pl-evo-overlay';
    overlay.className = 'pl-evo-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '精灵成长进化');

    const svg = renderSpriteSvg(o.spriteId || o.sprite, { stage: o.newStage || 2, size: 156, animate: true });
    overlay.innerHTML = `
      <div class="pl-evo-card">
        <div class="pl-evo-burst pl-evo-overlay-burst"></div>
        <div class="pl-evo-stage-wrap">
          <span class="pl-evo-badge">进化突破 · 第 ${o.newStage || 2} 阶形态</span>
          <div>${svg}</div>
          <h2 class="pl-evo-title">${o.newName || '新形态解锁'}</h2>
          <p class="pl-evo-sub">${o.subtitle || (o.oldName ? `${o.oldName} 完成了华丽成长！` : '学习积累让伙伴焕发全新光彩！')}</p>
          <button type="button" class="pl-btn pl-btn-primary" id="pl-evo-ok-btn">太棒了，继续冒险</button>
        </div>
      </div>
    `;
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    overlay.querySelector('#pl-evo-ok-btn').addEventListener('click', close);

    if (typeof window !== 'undefined' && window.PlayLearnUI && typeof window.PlayLearnUI.burstConfetti === 'function') {
      window.PlayLearnUI.burstConfetti(24);
    }
    if (typeof window !== 'undefined' && window.PlayLearnAudio) {
      window.PlayLearnAudio.play('victory');
    }
  }

  if (typeof document !== 'undefined') {
    ensureStyles();
  }

  return {
    ELEMENT_PALETTES,
    resolveSpriteSpec,
    renderSpriteSvg,
    drawSpriteOnCanvas,
    playEvolutionEffect
  };
});
