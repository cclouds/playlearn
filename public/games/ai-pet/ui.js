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
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#dbeafe');
    bg.addColorStop(0.65, '#fef9c3');
    bg.addColorStop(1, '#dcfce7');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 草地平台
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 32, 160, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const reduced = UI && UI.isReducedMotion && UI.isReducedMotion();
    const bob = reduced ? 0 : Math.sin(t * 3.2) * 5 - Math.max(0, happyBurst) * 14;
    const cx = w / 2;
    const cy = h / 2 + 12 + bob;

    // 高阶成长形态光环
    if (formInfo.aura > 0) {
      ctx.save();
      ctx.strokeStyle = formInfo.aura >= 3 ? '#f59e0b' : (formInfo.aura === 2 ? '#7c3aed' : '#38bdf8');
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 62 + formInfo.aura * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 原创萌宠轮廓（耳朵 + 身体 + 脸颊 + 表情 + 配饰）
    ctx.fillStyle = pet.color;
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 3.5;

    // 耳朵/角
    if (pet.species === 'star-fox') {
      ctx.beginPath(); ctx.moveTo(cx - 42, cy - 16); ctx.lineTo(cx - 52, cy - 66); ctx.lineTo(cx - 12, cy - 40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 42, cy - 16); ctx.lineTo(cx + 52, cy - 66); ctx.lineTo(cx + 12, cy - 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (pet.species === 'cloud-dragon') {
      ctx.fillStyle = '#ffce53';
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 38); ctx.lineTo(cx - 40, cy - 72); ctx.lineTo(cx - 12, cy - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 28, cy - 38); ctx.lineTo(cx + 40, cy - 72); ctx.lineTo(cx + 12, cy - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pet.color;
    } else {
      ctx.beginPath(); ctx.arc(cx - 34, cy - 38, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 34, cy - 38, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 头部与身体
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 浅色肚皮/脸部高光
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛
    const blink = !reduced && (Math.sin(t * 1.4) > 0.96);
    ctx.fillStyle = '#202b4c';
    if (blink) {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 22, cy - 6); ctx.lineTo(cx - 10, cy - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 10, cy - 6); ctx.lineTo(cx + 22, cy - 6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(cx - 16, cy - 6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 16, cy - 6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx - 18, cy - 8, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 14, cy - 8, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // 微笑嘴巴
    ctx.strokeStyle = '#202b4c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 10, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 配饰徽标
    const accIcons = { 'star-scarf': '✨', 'scholar-hat': '🎓', 'explorer-goggles': '🥽', 'rainbow-bow': '🎀' };
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(accIcons[pet.accessory] || '✨', cx, cy - 52);

    // 形态徽章
    ctx.font = '900 13px sans-serif';
    ctx.fillStyle = '#202b4c';
    ctx.fillText(`${formInfo.badge} ${formInfo.title} · Lv.${pet.level}`, cx, 24);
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
