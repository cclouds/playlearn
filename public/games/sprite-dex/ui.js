/* PlayLearn V4.1 · 精灵捕捉与进化界面交互 */
(function () {
  const Sprites = window.PlayLearnSprites60;
  const SpriteArt = window.PlayLearnSpriteArt;
  const Audio = window.PlayLearnAudio;
  const engine = new window.SpriteDexEngine();
  let currentTab = 'capture';
  let captureMsg = '';
  let captureErr = false;
  let battleMsg = '';

  function spriteGraphic(id, stage, size, fallbackEmoji) {
    if (SpriteArt && typeof SpriteArt.renderSpriteSvg === 'function') {
      return SpriteArt.renderSpriteSvg(id, { stage: stage || 1, size: size || 72, animate: true });
    }
    return `<span>${fallbackEmoji || '🐾'}</span>`;
  }

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderAudioBtn() {
    const btn = document.getElementById('btn-audio');
    if (btn && Audio) btn.textContent = Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  }

  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('is-active', b.dataset.tab === tab));
    ['capture', 'codex', 'battle'].forEach(id => {
      const el = document.getElementById('panel-' + id);
      if (el) el.hidden = id !== tab;
    });
    renderAll();
  }

  function renderHeader(st) {
    document.getElementById('codex-tab-count').textContent = `${st.ownedCount}/${st.totalCount}`;
    document.getElementById('dex-stats-row').innerHTML = `
      <span class="stat-chip">📖 图鉴进度 ${st.ownedCount}/${st.totalCount} (${st.completionPct}%)</span>
      <span class="stat-chip">普通 ${st.byRarity.common}/${st.totalByRarity.common}</span>
      <span class="stat-chip">稀有 ${st.byRarity.rare}/${st.totalByRarity.rare}</span>
      <span class="stat-chip">史诗 ${st.byRarity.epic}/${st.totalByRarity.epic}</span>
      <span class="stat-chip">传说 ${st.byRarity.legendary}/${st.totalByRarity.legendary}</span>
      <span class="stat-chip">🪙 金币 ${st.coins}</span>
    `;
    const partnerBox = document.getElementById('partner-summary');
    if (st.activePartner) {
      const p = st.activePartner;
      partnerBox.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px">
          <span style="display:inline-flex;align-items:center">${spriteGraphic(p.id, p.ownedEntry.stage, 64, p.displayEmoji)}</span>
          <div>
            <strong>${esc(p.displayName)}</strong>（${esc(p.elementName)} · Lv.${p.ownedEntry.level} · 战力 ${p.power}）
            <div style="font-size:12px;color:#5a6585">技能：${esc(p.skillName)} Lv.${p.ownedEntry.skillLevel} · 已自动跟随你探索学习小岛、精灵岛与大世界！</div>
          </div>
        </div>
      `;
    } else {
      partnerBox.textContent = '还没有收服精灵，快去下方栖息地答题捕捉第一只伙伴吧！';
    }
  }

  function renderEncounter(st) {
    const area = document.getElementById('encounter-area');
    const enc = st.encounter;
    if (!enc) {
      area.innerHTML = '<p style="color:#5a6585;font-weight:700">👆 点击上方任意栖息地，遇见野生原创精灵并通过答题收服它！</p>';
      return;
    }
    const sp = enc.sprite;
    const rar = Sprites.RARITIES[sp.rarity];
    area.innerHTML = `
      <div class="encounter-box">
        <div class="sprite-stage">
          <span class="rarity-tag" style="color:${rar.color};background:${rar.bg}">${esc(rar.label)} · ${esc(sp.elementName)}</span>
          <div class="sprite-big-emoji" style="margin:6px auto">${spriteGraphic(sp.id, 1, 112, sp.emoji)}</div>
          <strong style="font-size:18px">${esc(sp.name)}</strong>
          <p style="font-size:12px;color:#5a6585;margin:6px 0">${esc(sp.lore)}</p>
          <div class="stat-chip">收服进度：${enc.hitsDone} / ${enc.hitsNeeded} 题</div>
          <div style="font-size:12px;margin-top:6px;color:#16766b;font-weight:800">进化路线：${esc(sp.stages.map(s => s.name).join(' → '))}</div>
        </div>
        <div>
          ${enc.captured
            ? `<h3>🎉 成功收服【${esc(sp.name)}】！</h3>
               <p>${esc(captureMsg)}</p>
               <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                 <button type="button" class="pill-btn primary" id="enc-next-btn">🔍 继续探索该栖息地</button>
                 <button type="button" class="pill-btn gold" id="enc-set-partner-btn">🤝 设为跟随伙伴</button>
                 <button type="button" class="pill-btn" id="enc-goto-codex-btn">📖 查看图鉴与进化</button>
               </div>`
            : `<span class="stat-chip">知识点：${esc(enc.question.tag || sp.masteryTag)}</span>
               <h3 style="margin:10px 0 6px">${esc(enc.question.prompt)}</h3>
               <div class="quiz-options">
                 ${enc.question.options.map((opt, idx) => `<button type="button" class="opt-btn" data-enc-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
               </div>
               ${captureMsg ? `<div class="feedback-box${captureErr ? ' is-err' : ''}">${esc(captureMsg)}</div>` : ''}`
          }
        </div>
      </div>
    `;
    area.querySelectorAll('[data-enc-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitCaptureAnswer(Number(btn.dataset.encOpt));
        if (!res.ok) return;
        captureErr = !res.correct;
        if (res.captured) {
          window.PlayWorld?.earn('sprite-dex',1);
          if (Audio) Audio.play('victory');
          captureMsg = res.isNew
            ? `新精灵加入图鉴！奖励 +${res.bonusCoins} 金币（${res.explain}）`
            : `再次遇见伙伴，获得 +35 经验与羁绊成长！（${res.explain}）`;
        } else if (res.correct) {
          if (Audio) Audio.play('correct');
          captureMsg = `答对啦！收服进度 ${res.hitsDone}/${res.hitsNeeded}，再答对一题即可收服！（${res.explain}）`;
        } else {
          if (Audio) Audio.play('wrong');
          captureMsg = `差一点点！解析：${res.explain}。换一道新题继续挑战吧！`;
        }
        renderAll();
      });
    });
    const nextBtn = document.getElementById('enc-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', () => {
      captureMsg = '';
      engine.startEncounter(sp.subject);
      renderAll();
    });
    const partnerBtn = document.getElementById('enc-set-partner-btn');
    if (partnerBtn) partnerBtn.addEventListener('click', () => {
      engine.setPartner(sp.id);
      captureMsg = `已将「${sp.name}」设为跟随探索伙伴！`;
      renderAll();
    });
    const gotoCodex = document.getElementById('enc-goto-codex-btn');
    if (gotoCodex) gotoCodex.addEventListener('click', () => switchTab('codex'));
  }

  function renderCodex(st) {
    const grid = document.getElementById('codex-grid');
    grid.innerHTML = st.entries.map(e => {
      const rar = Sprites.RARITIES[e.rarity];
      const o = e.ownedEntry;
      const trainCost = o ? 15 * o.skillLevel : 15;
      return `
        <article class="sprite-card${e.owned ? '' : ' is-locked'}${e.isPartner ? ' is-partner' : ''}">
          <div class="sprite-card-head">
            <span class="rarity-tag" style="color:${rar.color};background:${rar.bg}">${esc(rar.label)}</span>
            <small style="font-weight:800">${esc(e.elementName)}</small>
          </div>
          <div class="sprite-card-ico" style="min-height:84px;display:grid;place-items:center">${spriteGraphic(e.id, o ? o.stage : 1, 82, e.displayEmoji)}</div>
          <strong>${e.owned ? esc(e.displayName) : '？？？ · ' + esc(e.name)}</strong>
          <div style="font-size:12px;color:#5a6585">${esc(e.lore)}</div>
          ${o
            ? `<div style="font-size:12px;font-weight:800">Lv.${o.level} · ${o.stage}/3阶 · 战力 ${e.power}</div>
               <div style="font-size:12px;color:#16766b">技能：${esc(e.skillName)} Lv.${o.skillLevel}/5</div>
               <div style="font-size:11px;color:#5a6585">${e.evo.maxed ? '🌟 已达终极形态' : (e.evo.canEvolve ? `✨ 可进化为「${esc(e.evo.nextName)}」！` : esc(e.evo.reason))}</div>
               <div class="sprite-actions">
                 <button type="button" class="mini-btn${e.isPartner ? ' go' : ''}" data-partner="${e.id}">${e.isPartner ? '🤝 跟随中' : '设为跟随'}</button>
                 <button type="button" class="mini-btn" data-train="${e.id}">⚡ 培养(${trainCost}币)</button>
                 <button type="button" class="mini-btn evo" data-evolve="${e.id}" ${e.evo.canEvolve ? '' : 'disabled'}>✨ 进化</button>
               </div>`
            : `<div style="font-size:12px;color:#5a6585">栖息地：${esc(e.habitat)} · 知识点：${esc(e.masteryTag)}</div>
               <div class="sprite-actions">
                 <button type="button" class="mini-btn go" data-hunt="${e.id}" data-subj="${e.subject}">🎯 去捕捉</button>
               </div>`
          }
        </article>
      `;
    }).join('');

    const fb = document.getElementById('codex-feedback');
    function showCodexMsg(msg, isErr) {
      fb.hidden = false;
      fb.textContent = msg;
      fb.className = 'feedback-box' + (isErr ? ' is-err' : '');
    }

    grid.querySelectorAll('[data-partner]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.setPartner(btn.dataset.partner);
        showCodexMsg(res.ok ? '已更换跟随探索伙伴！进入学习小岛、精灵岛或大世界即可看到它陪伴你。' : res.reason, !res.ok);
        renderAll();
      });
    });
    grid.querySelectorAll('[data-train]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.trainSkill(btn.dataset.train);
        if (res.ok && Audio) Audio.play('correct');
        showCodexMsg(res.ok ? `技能培养成功！当前 Lv.${res.ownedEntry.level}，技能 Lv.${res.ownedEntry.skillLevel}，战力 ${res.power}！` : res.reason, !res.ok);
        renderAll();
      });
    });
    grid.querySelectorAll('[data-evolve]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.evolve;
        const prevEntry = st.entries.find(item => item.id === sid);
        const res = engine.evolveSprite(sid);
        if (res.ok) {
          if (Audio) Audio.play('victory');
          if (SpriteArt && typeof SpriteArt.playEvolutionEffect === 'function') {
            SpriteArt.playEvolutionEffect({
              spriteId: sid,
              newStage: (res.ownedEntry && res.ownedEntry.stage) || 2,
              oldName: prevEntry ? prevEntry.displayName : '',
              newName: res.newName,
              subtitle: `战力飙升至 ${res.power}！全新进化形态已同步至全站！`
            });
          }
        }
        showCodexMsg(res.ok ? `进化成功！新形态「${res.newName}」，战力飙升至 ${res.power}！` : res.reason, !res.ok);
        renderAll();
      });
    });
    grid.querySelectorAll('[data-hunt]').forEach(btn => {
      btn.addEventListener('click', () => {
        captureMsg = '';
        engine.startEncounter(btn.dataset.subj, undefined, btn.dataset.hunt);
        switchTab('capture');
      });
    });
  }

  function renderBattle(st) {
    const childSel = document.getElementById('battle-child-select');
    const parentSel = document.getElementById('battle-parent-select');
    const childPool = st.ownedList.length > 0 ? st.ownedList : st.allEntries.slice(0, 4);
    const prevChild = childSel.value;
    childSel.innerHTML = childPool.map(e => `<option value="${e.id}">${e.displayEmoji} ${esc(e.displayName)} (${esc(e.elementName)})</option>`).join('');
    if (prevChild && childPool.some(e => e.id === prevChild)) childSel.value = prevChild;

    const prevParent = parentSel.value;
    parentSel.innerHTML = st.allEntries.map(e => `<option value="${e.id}">${e.emoji} ${esc(e.name)} (${esc(e.elementName)} · ${esc(e.rarityLabel)})</option>`).join('');
    if (prevParent) parentSel.value = prevParent;
    else parentSel.value = 'sp-ma-08';

    const area = document.getElementById('battle-area');
    const b = st.battle;
    if (!b) {
      area.innerHTML = '<p style="color:#5a6585;font-weight:700">选择孩子与家长各自出战的精灵，体验结合属性克制与技能能量的亲子回合对战！</p>';
      return;
    }
    const curActor = b[b.turn];
    const canSkill = curActor && curActor.energy >= 80;
    area.innerHTML = `
      <div class="battle-arena">
        <div class="fighter-card${b.status === 'fighting' && b.turn === 'child' ? ' is-turn' : ''}">
          <strong>🧒 孩子方：${b.child.display.emoji} ${esc(b.child.display.name)}</strong>
          <div style="font-size:12px;color:#5a6585">${esc(b.child.sprite.elementName)} · ${esc(b.child.effectiveness.label)}</div>
          <div class="hp-bar"><div class="hp-fill" style="width:${Math.round((b.child.hp / b.child.maxHp) * 100)}%"></div></div>
          <small>HP ${b.child.hp}/${b.child.maxHp}</small>
          <div class="hp-bar"><div class="hp-fill energy" style="width:${b.child.energy}%"></div></div>
          <small>技能能量 ${b.child.energy}/100（满 80 可放【${esc(b.child.sprite.skillName)}】）</small>
        </div>
        <div class="fighter-card${b.status === 'fighting' && b.turn === 'parent' ? ' is-turn' : ''}">
          <strong>👪 家长方：${b.parent.display.emoji} ${esc(b.parent.display.name)}</strong>
          <div style="font-size:12px;color:#5a6585">${esc(b.parent.sprite.elementName)} · ${esc(b.parent.effectiveness.label)}</div>
          <div class="hp-bar"><div class="hp-fill" style="width:${Math.round((b.parent.hp / b.parent.maxHp) * 100)}%"></div></div>
          <small>HP ${b.parent.hp}/${b.parent.maxHp}</small>
          <div class="hp-bar"><div class="hp-fill energy" style="width:${b.parent.energy}%"></div></div>
          <small>技能能量 ${b.parent.energy}/100（满 80 可放【${esc(b.parent.sprite.skillName)}】）</small>
        </div>
      </div>
      ${b.status === 'ended'
        ? `<div class="feedback-box">🏆 对战结束！${b.winner === 'child' ? '孩子赢得胜利，精灵获得 +35 经验与 +20 金币！' : '家长险胜一筹，孩子再来一局反击吧！'}</div>`
        : `<div>
             <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
               <strong>第 ${b.round} 回合 · 当前行动：${b.turn === 'child' ? '🧒 孩子答题攻击' : '👪 家长答题攻击'}</strong>
               <label style="font-weight:800;font-size:13px"><input type="checkbox" id="battle-use-skill" ${canSkill ? 'checked' : 'disabled'}> ✨ 消耗 80 能量释放绝招（×1.45）</label>
             </div>
             <h3 style="margin:8px 0">${esc(b.question.prompt)}</h3>
             <div class="quiz-options">
               ${b.question.options.map((opt, idx) => `<button type="button" class="opt-btn" data-bat-opt="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
             </div>
             ${battleMsg ? `<div class="feedback-box">${esc(battleMsg)}</div>` : ''}
           </div>`
      }
      <div class="battle-log">${b.log.map(line => `<div>• ${esc(line)}</div>`).join('')}</div>
    `;
    area.querySelectorAll('[data-bat-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const useSkill = Boolean(document.getElementById('battle-use-skill')?.checked);
        const res = engine.submitBattleAction(Number(btn.dataset.batOpt), useSkill);
        if (res.ok) {
          if (Audio) Audio.play(res.winner ? 'victory' : (res.correct ? 'correct' : 'wrong'));
          battleMsg = res.correct ? `命中造成 ${res.damage} 伤害！` : `答错啦：${res.explain}`;
          renderAll();
        }
      });
    });
  }

  let trail = engine.startTrail();
  const map = document.createElement('section');
  document.getElementById('panel-capture').prepend(map);
  let leader = '';
  const symbols = {chinese:'🌿',english:'💧',math:'🔥',science:'⚡'};
  function renderTrail(st) {
    const team = st.ownedList.length ? st.ownedList : [Sprites.SPRITES[0]];
    const foe = trail.foe;
    const corners = [0,4,20,24];
    map.innerHTML = `<div class="trail-layout"><div class="trail-grid">${Array.from({length:25},(_,i)=>{
      const near = Math.abs(i%5-trail.pos%5)+Math.abs(Math.floor(i/5)-Math.floor(trail.pos/5))===1;
      const symbol = i===trail.pos?'🧭':i===12?'⛺':trail.cleared.includes(i)?'⭐':corners.includes(i)?'🏯':Object.values(symbols)[i%4];
      return `<button data-step="${i}" aria-label="地块 ${i} ${symbol}" ${!near||foe?'disabled':''}>${symbol}</button>`;
    }).join('')}</div><div><h3>四境远征 · ${trail.cleared.length}/4</h3>
    <p>❤️ ${trail.hp}　⚡ ${trail.focus}/2</p><p role="status">${trail.message}</p>
    ${foe?`<b>${symbols[foe.subject]} 守卫 ${foe.hp} HP · 下次攻击 ${foe.turn%3===1?45:15}</b>
    <p>出战 <select aria-label="出战精灵">${team.map(x=>`<option value="${x.id}" ${leader===x.id?'selected':''}>${symbols[x.subject]} ${esc(x.displayName||x.name)}</option>`).join('')}</select></p>
    <button class="pill-btn" data-move="hit">进攻</button> <button class="pill-btn" data-move="guard">格挡</button>
    <button class="pill-btn primary" data-move="burst" ${trail.focus<2?'disabled':''}>爆发</button>`:'🏯 守卫塔　⛺ 营地　🧭 你'}
    ${trail.cleared.length===4?'<button class="pill-btn" data-replay>再来一次</button>':''}</div></div>`;
  }
  map.onclick = e => {
    const d = e.target.dataset;
    if (d.step) { captureMsg = ''; engine.walk(Number(d.step)); }
    else if (d.move) {
      leader = map.querySelector('select').value;
      engine.trailAction(leader,d.move);
      if (!trail.foe && trail.cleared.length) window.PlayWorld?.earn('sprite-dex',trail.cleared.length+1);
    } else if ('replay' in d) trail = engine.startTrail();
    else return;
    renderAll();
  };

  // V11.6 精灵技能树、三人属性搭配、进化分支与探索任务面板
  const v116Panel = document.createElement('section');
  v116Panel.className = 'card';
  v116Panel.id = 'sprite-v116-panel';
  v116Panel.style.marginTop = '12px';
  document.getElementById('panel-codex')?.appendChild(v116Panel);

  function renderV116Panel(st) {
    const owned = st.ownedList || [];
    const target = st.activePartner || owned[0] || null;
    const squadHtml = (st.squadEntries || []).map(s => `<span class="chip">${s.displayEmoji} ${esc(s.displayName)}</span>`).join('') || '<span class="chip">点击下方精灵加入 3 人小队</span>';
    const synHtml = (st.squadSynergy || []).map(t => `<span class="chip" style="background:#fef3c7">${esc(t)}</span>`).join('') || '<span class="chip">组满 2~3 只精灵激活属性羁绊</span>';

    v116Panel.innerHTML = `
      <div style="display:grid;gap:12px">
        <div>
          <strong>🤝 三人属性搭配（与开放世界探险同步）</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">${squadHtml} ${synHtml}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${owned.slice(0, 12).map(s => {
              const inTeam = (st.teamIds || []).includes(s.id);
              return `<button type="button" class="pill-btn ${inTeam ? 'primary' : ''}" data-squad-toggle="${s.id}">${s.displayEmoji} ${esc(s.displayName)} ${inTeam ? '✓在队' : '+入队'}</button>`;
            }).join('') || '<small>先去捕捉 1 只精灵即可编队与培养技能树！</small>'}
          </div>
        </div>

        ${target ? `
        <div style="padding:10px;border:1.5px solid #dfd7c4;border-radius:12px;background:#faf7ef">
          <strong>🌳 技能树与进化分支 · ${target.displayEmoji} ${esc(target.displayName)}（Lv.${target.ownedEntry.level} · ${target.ownedEntry.branch ? st.evolutionBranches[target.ownedEntry.branch]?.badge + '分支' : '未选分支'}）</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:8px 0">
            ${st.skillNodes.map(n => {
              const lv = Number(target.ownedEntry.skillNodes?.[n.id]) || 0;
              const cost = n.cost * (lv + 1);
              return `<button type="button" class="pill-btn" data-sp-skill="${target.id}:${n.id}" ${lv >= n.maxLevel ? 'disabled' : ''} title="${esc(n.desc)}">
                ${esc(n.name)} Lv.${lv}/${n.maxLevel} ${lv >= n.maxLevel ? '满级' : `🪙${cost}`}
              </button>`;
            }).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <small style="font-weight:800">🧬 3 阶进化分支：</small>
            ${Object.values(st.evolutionBranches).map(br => `
              <button type="button" class="pill-btn ${target.ownedEntry.branch === br.id ? 'gold' : ''}" data-sp-branch="${target.id}:${br.id}" title="${esc(br.desc)}">
                ${esc(br.name)}${target.ownedEntry.branch === br.id ? ' ✓' : ''}
              </button>
            `).join('')}
          </div>
        </div>` : ''}

        <div>
          <strong>🧭 精灵探索任务（派遣精灵带回金币与进化经验）</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin-top:6px">
            ${st.expeditionMissions.map(m => `
              <div style="padding:8px;border:1.5px solid #dfd7c4;border-radius:10px;background:#fff">
                <strong>${esc(m.name)}</strong>
                <div style="font-size:12px;color:#5a6585;margin:4px 0">${esc(m.desc)}</div>
                <button type="button" class="pill-btn primary" data-dispatch-exp="${m.id}" ${target ? '' : 'disabled'}>派遣 ${target ? esc(target.displayName) : '精灵'} 出发</button>
              </div>
            `).join('')}
          </div>
          ${st.expeditions.length ? `<div style="display:grid;gap:6px;margin-top:8px">
            ${st.expeditions.map(ex => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:13px">
                <span>${esc(ex.mission.name)} · 进度 ${ex.progress}/${ex.mission.needAnswers} 题</span>
                <button type="button" class="pill-btn gold" data-claim-exp="${ex.id}" ${ex.ready ? '' : 'disabled'}>${ex.claimed ? '✅ 已领奖' : (ex.ready ? '🎁 召回领奖' : '探索中…')}</button>
              </div>
            `).join('')}
          </div>` : ''}
        </div>
      </div>
    `;

    v116Panel.querySelectorAll('[data-squad-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.toggleSquadMember(btn.dataset.squadToggle);
        renderAll();
      });
    });
    v116Panel.querySelectorAll('[data-sp-skill]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [sid, nid] = btn.dataset.spSkill.split(':');
        const res = engine.upgradeSpriteSkillNode(sid, nid);
        if (res.ok) Audio?.play?.('levelup');
        else window.PlayLearnUI?.showToast?.(res.reason, { type: 'error' });
        renderAll();
      });
    });
    v116Panel.querySelectorAll('[data-sp-branch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [sid, bid] = btn.dataset.spBranch.split(':');
        const res = engine.chooseEvolutionBranch(sid, bid);
        if (res.ok) {
          Audio?.play?.('victory');
          window.PlayLearnUI?.showToast?.(`已选择进化分支：${res.branch.name}！`, { type: 'reward' });
        } else {
          window.PlayLearnUI?.showToast?.(res.reason, { type: 'error' });
        }
        renderAll();
      });
    });
    v116Panel.querySelectorAll('[data-dispatch-exp]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!target) return;
        const res = engine.dispatchExpedition(target.id, btn.dataset.dispatchExp);
        if (res.ok) window.PlayLearnUI?.showToast?.(`${target.displayName} 已出发探索！`, { type: 'reward' });
        else window.PlayLearnUI?.showToast?.(res.reason, { type: 'error' });
        renderAll();
      });
    });
    v116Panel.querySelectorAll('[data-claim-exp]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.claimExpedition(btn.dataset.claimExp);
        if (res.ok) {
          Audio?.play?.('victory');
          window.PlayLearnUI?.showToast?.(`探索归来！+${res.coins} 金币 · +${res.expGain} 精灵经验${res.subjectBonus ? '（同属性加成×1.5！）' : ''}`, { type: 'reward' });
        } else {
          window.PlayLearnUI?.showToast?.(res.reason, { type: 'error' });
        }
        renderAll();
      });
    });
  }

  function renderAll() {
    const st = engine.getState({
      subject: document.getElementById('filter-subject').value,
      rarity: document.getElementById('filter-rarity').value,
      onlyOwned: document.getElementById('filter-owned').checked
    });
    renderHeader(st);
    if (currentTab === 'capture') { renderTrail(st); renderEncounter(st); }
    if (currentTab === 'codex') { renderCodex(st); renderV116Panel(st); }
    if (currentTab === 'battle') renderBattle(st);
  }

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-habitat]').forEach(btn => {
    btn.addEventListener('click', () => {
      captureMsg = '';
      engine.startEncounter(btn.dataset.habitat);
      if (Audio) Audio.play('click');
      renderAll();
    });
  });
  ['filter-subject', 'filter-rarity', 'filter-owned'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderAll);
  });
  document.getElementById('start-battle-btn').addEventListener('click', () => {
    battleMsg = '';
    engine.startParentChildBattle({
      childSpriteId: document.getElementById('battle-child-select').value,
      parentSpriteId: document.getElementById('battle-parent-select').value
    });
    renderAll();
  });
  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    renderAudioBtn();
  });

  renderAudioBtn();
  renderAll();
})();
