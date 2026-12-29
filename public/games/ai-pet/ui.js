/* PlayLearn V6.3 · AI 萌宠伙伴动画舞台与交互 UI */
(function () {
  const Engine = window.AIPetEngine;
  const Data = window.AIPetData;
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const UI = window.PlayLearnUI;
  const Polish = window.PlayLearnPolish;
  const storage = window.localStorage;

  if (!Engine || !Data) return;

  const engine = new Engine(storage);
  if (Audio) Audio.bindToggleButton(document.getElementById('btn-audio'));
  if (UI) UI.bindMotionButton(document.getElementById('btn-motion'));

  const canvas = document.getElementById('pet-canvas');
  const ctx = canvas.getContext('2d');
  let bouncePhase = 0;
  let happyBurst = 0;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function populateSelects() {
    document.getElementById('sel-species').innerHTML = Data.SPECIES.map(s => `<option value="${s.id}">${s.emoji} ${s.name}</option>`).join('');
    document.getElementById('sel-color').innerHTML = Data.COLORS.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    document.getElementById('sel-accessory').innerHTML = Data.ACCESSORIES.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
    document.getElementById('sel-personality').innerHTML = Data.PERSONALITIES.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
  }

  function drawPetCanvas(t) {
    const st = engine.getState();
    const { pet, formInfo } = st;
    const setup = Polish && Polish.setupHiDpiCanvas ? Polish.setupHiDpiCanvas(canvas, 480, 260) : null;
    const w = setup ? setup.width : canvas.width;
    const h = setup ? setup.height : canvas.height;
    ctx.clearRect(0, 0, w, h);

    // 柔和清晨云朵草坪背景
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#c7e9ff');
    bg.addColorStop(0.58, '#fff8e2');
    bg.addColorStop(1, '#cef8df');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const reduced = UI && UI.isReducedMotion && UI.isReducedMotion();
    const drift = reduced ? 0 : Math.sin(t * 0.45) * 14;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath(); ctx.ellipse(94 + drift, 52, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(390 - drift * 0.7, 62, 28, 11, 0, 0, Math.PI * 2); ctx.fill();

    // 立体草地舞台与接触投影
    ctx.fillStyle = '#86efac';
    ctx.beginPath(); ctx.ellipse(w / 2, h - 26, 178, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath(); ctx.ellipse(w / 2, h - 28, 142, 20, 0, 0, Math.PI * 2); ctx.fill();

    const breath = reduced ? 1 : 1 + Math.sin(t * 3.1) * 0.025;
    const bob = reduced ? 0 : Math.sin(t * 3.1) * 5 - Math.max(0, happyBurst) * 18;
    const cx = w / 2;
    const cy = h / 2 + 12 + bob;

    // 地面动态投影
    ctx.fillStyle = 'rgba(21, 128, 61, 0.22)';
    const shadowScale = Math.max(0.65, 1 - Math.max(0, happyBurst) * 0.26);
    ctx.beginPath(); ctx.ellipse(cx, h - 30, 48 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();

    // 成长形态星环与漂浮星芒
    if (formInfo.aura > 0) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(reduced ? 0 : t * 0.4);
      ctx.strokeStyle = formInfo.aura >= 3 ? '#ffbe2e' : (formInfo.aura === 2 ? '#7c5cff' : '#38bdf8');
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, 62 + formInfo.aura * 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 快乐互动粒子环
    if (!reduced && happyBurst > 0.05) {
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6 + t * 2;
        const dist = 54 + (1 - happyBurst) * 34;
        ctx.fillStyle = i % 2 === 0 ? '#ffbe2e' : '#ff6b4a';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 4.5 * happyBurst, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 摆动绒毛尾巴
    const wag = reduced ? 0 : Math.sin(t * 5.2) * 0.22;
    ctx.save();
    ctx.translate(cx + 36, cy + 20);
    ctx.rotate(wag);
    ctx.fillStyle = pet.color;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(42, -8, 36, -34); ctx.quadraticCurveTo(18, -32, 8, -10); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath(); ctx.arc(32, -28, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(breath, 2 - breath);

    // 耳朵/角
    ctx.fillStyle = pet.color;
    if (pet.species === 'star-fox') {
      ctx.beginPath(); ctx.moveTo(-40, -14); ctx.lineTo(-54, -68); ctx.lineTo(-10, -38); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(40, -14); ctx.lineTo(54, -68); ctx.lineTo(10, -38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff4d4';
      ctx.beginPath(); ctx.moveTo(-36, -20); ctx.lineTo(-44, -52); ctx.lineTo(-18, -34); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(36, -20); ctx.lineTo(44, -52); ctx.lineTo(18, -34); ctx.closePath(); ctx.fill();
    } else if (pet.species === 'cloud-dragon') {
      ctx.fillStyle = '#ffbe2e';
      ctx.beginPath(); ctx.moveTo(-26, -36); ctx.lineTo(-40, -70); ctx.lineTo(-10, -44); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(26, -36); ctx.lineTo(40, -70); ctx.lineTo(10, -44); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(-34, -38, 17, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(34, -38, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff4d4';
      ctx.beginPath(); ctx.arc(-34, -38, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(34, -38, 9, 0, Math.PI * 2); ctx.fill();
    }

    // 柔和渐变立体身体
    const bodyGrad = ctx.createRadialGradient(-16, -20, 8, 0, 4, 56);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.28, pet.color);
    bodyGrad.addColorStop(1, pet.color);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath(); ctx.arc(0, 0, 49, 0, Math.PI * 2); ctx.fill();

    // 奶白脸颊与肚皮
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath(); ctx.ellipse(0, 14, 31, 24, 0, 0, Math.PI * 2); ctx.fill();

    // 腮红
    ctx.fillStyle = 'rgba(251, 113, 133, 0.36)';
    ctx.beginPath(); ctx.ellipse(-28, 8, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(28, 8, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();

    // 灵动眨眼与高光
    const blink = !reduced && (Math.sin(t * 1.45) > 0.96);
    ctx.fillStyle = '#1d2747';
    if (blink || happyBurst > 0.4) {
      ctx.strokeStyle = '#1d2747';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-16, -4, 7, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -4, 7, Math.PI, 0); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-16, -6, 6.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -6, 6.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-18.5, -8.5, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(13.5, -8.5, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // 微笑
    ctx.strokeStyle = '#1d2747';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 8, 9, 0.16 * Math.PI, 0.84 * Math.PI); ctx.stroke();

    // 原创矢量配饰（围巾/学士帽/护目镜/蝴蝶结）
    if (pet.accessory === 'scholar-hat') {
      ctx.fillStyle = '#1d2747';
      ctx.beginPath(); ctx.moveTo(-28, -46); ctx.lineTo(0, -60); ctx.lineTo(28, -46); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffbe2e'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(22, -46); ctx.lineTo(26, -30); ctx.stroke();
    } else if (pet.accessory === 'explorer-goggles') {
      ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#1d2747'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-14, -36, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, -36, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (pet.accessory === 'rainbow-bow') {
      ctx.fillStyle = '#ff6b4a';
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(-16, -54); ctx.lineTo(-14, -36); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(16, -54); ctx.lineTo(14, -36); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffbe2e'; ctx.beginPath(); ctx.arc(0, -44, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#5b50e6';
      ctx.beginPath(); ctx.roundRect(-28, 34, 56, 11, 6); ctx.fill();
      ctx.fillStyle = '#ffbe2e'; ctx.beginPath(); ctx.arc(0, 39, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 关联的 60 精灵小伙伴在旁伴飞！
    if (pet.linkedSpriteId && window.PlayLearnSpriteArt && typeof window.PlayLearnSpriteArt.drawSpriteOnCanvas === 'function') {
      window.PlayLearnSpriteArt.drawSpriteOnCanvas(ctx, cx - 110, cy - 16, 22, pet.linkedSpriteId, Math.min(3, Math.max(1, formInfo.form)), t);
    }

    // 顶部柔和成长形态胶囊
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.roundRect(cx - 102, 10, 204, 26, 13); ctx.fill();
    ctx.font = '800 12px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#1d2747';
    ctx.textAlign = 'center';
    ctx.fillText(`${formInfo.title} · Lv.${pet.level}`, cx, 27);
  }

  function renderUI() {
    const st = engine.getState();
    const { pet, formInfo, speciesInfo, personalityInfo, skills, recommendations, linkableCompanions, chatHistory } = st;
    const profile = Profile ? Profile.loadProfile(storage) : null;

    document.getElementById('hud-pet-lv').textContent = `Lv.${pet.level} · ${formInfo.title}`;
    document.getElementById('hud-coins').textContent = `🪙 ${(profile && profile.islandHome && profile.islandHome.coins) || 0}`;
    document.getElementById('pet-display-name').textContent = `${speciesInfo.emoji} ${pet.name}`;
    document.getElementById('pet-form-meta').textContent = `${speciesInfo.name} · ${personalityInfo.name} · 成长形态 ${formInfo.form}/4`;

    document.getElementById('pet-stats-row').innerHTML = `
      <span class="pl-pill pl-pill-gold">⭐ 等级 Lv.${pet.level}</span>
      <span class="pl-pill pl-pill-mint">💖 心情 ${pet.mood}/100</span>
      <span class="pl-pill pl-pill-purple">💬 互动 ${pet.interactionsCount} 次</span>
    `;

    document.getElementById('pet-skills').innerHTML = skills.map(s => `
      <span class="pl-pill${s.unlocked ? ' pl-pill-mint' : ''}" title="${esc(s.desc)}" style="opacity:${s.unlocked ? 1 : 0.5}">
        ${s.icon} ${s.name}${s.unlocked ? '' : ` (Lv.${s.unlockLevel})`}
      </span>
    `).join('');

    document.getElementById('inp-pet-name').value = pet.name;
    document.getElementById('sel-species').value = pet.species;
    document.getElementById('sel-color').value = pet.color;
    document.getElementById('sel-accessory').value = pet.accessory;
    document.getElementById('sel-personality').value = pet.personality;

    const linkSel = document.getElementById('sel-linked-sprite');
    linkSel.innerHTML = linkableCompanions.map(o => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('');
    linkSel.value = pet.linkedSpriteId || '';

    document.getElementById('chk-ai-consent').checked = Boolean(pet.parentAiChatConsent);
    document.getElementById('chk-cloud-speech').checked = Boolean(pet.parentCloudSpeechConsent);

    const logEl = document.getElementById('chat-log');
    const msgs = chatHistory.length > 0
      ? chatHistory
      : [{ role: 'pet', text: `${speciesInfo.emoji} 你好呀！我是 ${pet.name}！${personalityInfo.opener}`, source: 'local-offline' }];
    logEl.innerHTML = msgs.map(m => `
      <div class="msg ${m.role === 'user' ? 'msg-user' : 'msg-pet'}">
        <div>${esc(m.text)}</div>
        <span class="msg-meta">${m.role === 'user' ? '小玩家' : (m.source === 'external-ai' ? '✨ AI 增强回复（已授权）' : '🛡️ 本地离线萌宠回复')}</span>
      </div>
    `).join('');
    logEl.scrollTop = logEl.scrollHeight;

    document.getElementById('rec-list').innerHTML = recommendations.map(r => `
      <div class="rec-card">
        <div>
          <strong>${r.icon} ${esc(r.title)}</strong>
          <small>${esc(r.reason)}</small>
        </div>
        <a class="pl-btn pl-btn-sm pl-btn-primary" href="${esc(r.href)}">${esc(r.actionLabel)}</a>
      </div>
    `).join('');
  }

  document.getElementById('btn-save-pet').addEventListener('click', () => {
    engine.customize({
      name: document.getElementById('inp-pet-name').value,
      species: document.getElementById('sel-species').value,
      color: document.getElementById('sel-color').value,
      accessory: document.getElementById('sel-accessory').value,
      personality: document.getElementById('sel-personality').value,
      linkedSpriteId: document.getElementById('sel-linked-sprite').value || null
    });
    if (Audio) Audio.play('levelup');
    if (UI) UI.showToast('萌宠伙伴外观与性格已保存！', { type: 'reward', icon: '🦊' });
    renderUI();
  });

  document.getElementById('btn-pet-care').addEventListener('click', () => {
    engine.careInteract('feed');
    happyBurst = 1.0;
    if (Audio) Audio.play('heal');
    if (UI) UI.showToast('喂食成功！萌宠心情与成长经验 UP！', { type: 'reward', icon: '🍎' });
    renderUI();
  });

  document.getElementById('btn-pet-cheer').addEventListener('click', () => {
    engine.careInteract('cheer');
    happyBurst = 1.0;
    if (Audio) Audio.play('chime');
    renderUI();
  });

  document.getElementById('chk-ai-consent').addEventListener('change', e => {
    engine.setParentConsents({ aiChatConsent: e.target.checked });
    if (UI) UI.showToast(e.target.checked ? '已开启家长授权外部 AI 对话' : '已切换为纯本地离线对话模式');
  });

  document.getElementById('chk-cloud-speech').addEventListener('change', e => {
    engine.setParentConsents({ cloudSpeechConsent: e.target.checked });
    if (UI) UI.showToast(e.target.checked ? '已允许联网语音识别回退' : '已锁定仅端侧本地语音识别');
  });

  document.getElementById('btn-clear-chat').addEventListener('click', () => {
    engine.clearChatHistory();
    if (Audio) Audio.play('click');
    if (UI) UI.showToast('已彻底清除本机互动聊天记录！', { icon: '🗑️' });
    renderUI();
  });

  async function submitChat(text) {
    const useAi = Boolean(engine.pet.parentAiChatConsent && window.PlayLearnAI && window.PlayLearnAI.isConfigured(storage));
    const res = await engine.sendMessage(text, { useExternalAi: useAi });
    if (res.ok) {
      happyBurst = 0.8;
      if (Audio) Audio.play('chime');
      if (typeof window !== 'undefined' && window.speechSynthesis && !(Audio && Audio.isMuted())) {
        try {
          const u = new SpeechSynthesisUtterance(res.reply.text);
          u.lang = 'zh-CN';
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
        } catch (_) {}
      }
      renderUI();
    }
  }

  document.getElementById('chat-form').addEventListener('submit', e => {
    e.preventDefault();
    const inp = document.getElementById('chat-input');
    const txt = inp.value.trim();
    if (!txt) return;
    inp.value = '';
    submitChat(txt);
  });

  document.getElementById('quick-prompts').addEventListener('click', e => {
    const btn = e.target.closest('[data-quick]');
    if (!btn) return;
    submitChat(btn.dataset.quick);
  });

  document.getElementById('btn-voice').addEventListener('click', () => {
    const SpeechCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    const prep = engine.prepareVoiceRecognition(SpeechCtor, 'zh-CN');
    if (!prep.ok) {
      if (UI) UI.showToast(prep.error, { type: 'error' });
      return;
    }
    const rec = prep.recognition;
    rec.onresult = ev => {
      const spoken = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
      if (spoken) submitChat(spoken);
    };
    rec.onerror = () => {
      if (UI) UI.showToast('未识别到语音，可直接输入文字与萌宠互动！', { icon: '🎙️' });
    };
    try {
      rec.start();
      if (UI) UI.showToast(prep.mode === 'local-speech' ? '🎙️ 正在本机端侧聆听…' : '🎙️ 正在聆听（已家长授权）…');
    } catch (_) {}
  });

  populateSelects();
  renderUI();

  const loop = Polish.createSmartLoop({
    maxFps: 30,
    onUpdate(dt) {
      bouncePhase += dt;
      if (happyBurst > 0) happyBurst = Math.max(0, happyBurst - dt * 2.5);
      return true;
    },
    onRender() {
      drawPetCanvas(bouncePhase);
    }
  });
  loop.start();
})();
