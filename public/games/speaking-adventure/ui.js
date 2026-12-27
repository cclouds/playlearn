/* PlayLearn V4.2 · AI 英语口语冒险界面交互 */
(function () {
  const Audio = window.PlayLearnAudio;
  const Data = window.SpeakingAdventureData;
  const engine = new window.SpeakingAdventureEngine();
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const speechCap = Data && typeof Data.detectSpeechRecognitionCapability === 'function'
    ? Data.detectSpeechRecognitionCapability(SpeechRecognition)
    : { supported: Boolean(SpeechRecognition), supportsProcessLocally: false, hasAvailableCheck: false };
  let lastEval = null;
  let lastAiReply = '';
  let lastSpeechNotice = '';
  let lastInputMode = 'text-practice';
  let lastConfidence = null;
  let recognizing = false;

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function speakEnglish(text, rate) {
    if (typeof window === 'undefined' || !window.speechSynthesis) return false;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = rate || 0.92;
      window.speechSynthesis.speak(u);
      return true;
    } catch (_) {
      return false;
    }
  }

  function render() {
    const st = engine.getState();
    document.getElementById('parent-cloud-speech-consent').checked = st.parentCloudSpeechConsent;
    document.getElementById('parent-voice-consent').checked = st.parentVoiceUploadConsent;
    const capEl = document.getElementById('speech-cap-status');
    if (capEl) {
      if (!speechCap.supported) {
        capEl.textContent = '📢 当前浏览器无内置语音识别接口：已自动启用离线示范朗读跟读 + 键盘句型练习。';
      } else if (speechCap.supportsProcessLocally) {
        capEl.textContent = '🛡️ 检测到本浏览器支持端侧强制本地语音识别属性（processLocally=true），点击语音按钮时将默认强制本地处理；若本机语言包未就绪，未经家长单独授权不会回退联网识别。';
      } else if (st.parentCloudSpeechConsent) {
        capEl.textContent = '🌐 本浏览器不支持强制本地识别，已获得家长单独授权，可使用浏览器联网语音识别。';
      } else {
        capEl.textContent = '🔒 本浏览器不支持强制本地识别（processLocally=true），已阻止可能联网的识别；请用离线跟读+键盘，或由家长单独勾选上方「浏览器联网语音识别」授权。';
      }
    }
    document.getElementById('speaking-stats').textContent =
      `已获 ⭐ ${st.totalStars} 颗星 · 完成 ${st.totalSessions} 次情景冒险 · ${st.aiConfigured ? '🤖 AI 情景教练就绪' : '🛡️ 本地离线模式可用'}`;

    const grid = document.getElementById('scene-grid');
    const curSceneId = st.activeScene ? st.activeScene.scene.id : '';
    grid.innerHTML = st.scenes.map(s => `
      <button type="button" class="scene-btn${s.id === curSceneId ? ' is-active' : ''}" data-scene="${s.id}">
        <div style="font-size:30px">${s.icon}</div>
        <strong>${esc(s.name)}</strong>
        <div style="font-size:11px;color:#556280">${esc(s.city)}</div>
        <div style="font-size:12px;margin-top:4px">${s.stars > 0 ? '⭐'.repeat(s.stars) : '待探索'}</div>
      </button>
    `).join('');
    grid.querySelectorAll('[data-scene]').forEach(btn => {
      btn.addEventListener('click', () => {
        lastEval = null;
        lastAiReply = '';
        engine.startScene(btn.dataset.scene);
        render();
      });
    });

    renderStage(st);
    renderWordDrill();
  }

  function renderStage(st) {
    const stage = document.getElementById('scene-stage');
    const act = st.activeScene;
    if (!act) {
      stage.innerHTML = '<p style="color:#556280;font-weight:700">👆 请先选择上方任意环球旅行情景（餐厅 / 超市 / 机场 / 校园 / 医院）开启英语口语冒险！</p>';
      return;
    }
    if (act.finished) {
      const avg = Math.round(act.scores.reduce((a, b) => a + b, 0) / Math.max(1, act.scores.length));
      stage.innerHTML = `
        <h2>🎉 完成「${esc(act.scene.name)} · ${esc(act.scene.city)}」情景闯关！</h2>
        <p style="font-weight:800">本场平均表达参考分：${avg} 分</p>
        ${lastEval ? `<div class="honesty-tag">${esc(lastEval.honestyNotice)}</div>` : ''}
        ${lastAiReply ? `<div class="result-box">${esc(lastAiReply)}</div>` : ''}
        <div style="margin-top:12px">
          <button type="button" class="pill-btn gold" id="btn-scene-replay">🔁 再演练一次</button>
        </div>
      `;
      document.getElementById('btn-scene-replay').addEventListener('click', () => {
        lastEval = null;
        lastAiReply = '';
        engine.startScene(act.scene.id);
        render();
      });
      return;
    }

    const turn = act.scene.turns[act.turnIndex];
    const canStartSpeech = speechCap.supported && (speechCap.supportsProcessLocally || st.parentCloudSpeechConsent);
    const micLabel = recognizing
      ? '🎙️ 聆听中…'
      : (!speechCap.supported
          ? '🎤 浏览器无语音识别（用离线跟读+键盘）'
          : (speechCap.supportsProcessLocally
              ? '🎤 端侧本地语音识别（processLocally）'
              : (st.parentCloudSpeechConsent ? '🌐 浏览器联网语音识别（已授权）' : '🔒 需家长单独授权联网识别')));

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong>${act.scene.icon} ${esc(act.scene.name)}（${esc(act.scene.city)}）· 第 ${act.turnIndex + 1}/${act.scene.turns.length} 轮</strong>
        <div style="display:flex;gap:6px">
          <button type="button" class="pill-btn" id="btn-play-npc">🔊 听 NPC 提问</button>
          <button type="button" class="pill-btn" id="btn-play-target">🗣️ 听示范句（慢速）</button>
        </div>
      </div>
      <div class="npc-box">
        <div style="font-size:36px">${act.scene.npcEmoji}</div>
        <div>
          <strong>${esc(act.scene.npcName)}：${esc(turn.npc)}</strong>
          <div style="font-size:13px;color:#556280">${esc(turn.zh)}</div>
          <div style="font-size:13px;color:#16766b;font-weight:800;margin-top:4px">💡 参考表达：${esc(turn.hint)}</div>
        </div>
      </div>
      <div class="input-row">
        <input id="spoken-input" type="text" placeholder="听上方离线示范朗读跟读，或直接输入英文句型练习…">
        <button type="button" class="pill-btn gold" id="btn-mic-start" ${canStartSpeech ? '' : 'data-blocked="1"'}>${micLabel}</button>
        <button type="button" class="pill-btn primary" id="btn-submit-turn">✅ 提交本轮</button>
      </div>
      <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button type="button" class="pill-btn" id="btn-ai-feedback">🤖 获取 AI / 本地情景辅导</button>
        <small style="color:#556280">提示：键盘输入自动标注为「文字练习模式」，绝不冒充发音评分。</small>
      </div>
      ${lastSpeechNotice ? `<div class="honesty-tag" style="display:block;margin-top:8px">${esc(lastSpeechNotice)}</div>` : ''}
      ${lastEval ? `
        <div class="result-box">
          <div>得分参考：${lastEval.score} 分（${'⭐'.repeat(lastEval.stars) || '继续加油'}） · ${esc(lastEval.tips.join(' '))}</div>
          <div class="honesty-tag">${esc(lastEval.honestyNotice)}</div>
        </div>
      ` : ''}
      ${lastAiReply ? `<div class="result-box" style="background:#eef5ff;border-color:#8cb8eb">${esc(lastAiReply)}</div>` : ''}
    `;

    document.getElementById('btn-play-npc').addEventListener('click', () => speakEnglish(turn.npc, 0.92));
    document.getElementById('btn-play-target').addEventListener('click', () => speakEnglish(turn.target, 0.8));

    const inputEl = document.getElementById('spoken-input');
    inputEl.addEventListener('input', () => {
      lastInputMode = 'text-practice';
      lastConfidence = null;
    });

    const micBtn = document.getElementById('btn-mic-start');
    if (micBtn) {
      micBtn.addEventListener('click', async () => {
        if (recognizing) return;
        const prep = await engine.prepareSpeechRecognition({ SpeechRecognitionCtor: SpeechRecognition, lang: 'en-US' });
        if (!prep.ok) {
          lastSpeechNotice = prep.error;
          render();
          return;
        }
        lastSpeechNotice = prep.mode === 'local-on-device'
          ? '🛡️ 已启动端侧本地语音识别（processLocally=true）。'
          : '🌐 已启动经家长单独授权的浏览器联网语音识别。';
        const rec = prep.recognition;
        recognizing = true;
        micBtn.textContent = '🎙️ 聆听中…';
        rec.onresult = ev => {
          const alt = ev.results && ev.results[0] && ev.results[0][0];
          if (alt) {
            inputEl.value = alt.transcript || '';
            lastInputMode = prep.inputMode;
            lastConfidence = typeof alt.confidence === 'number' ? alt.confidence : null;
          }
        };
        rec.onend = () => {
          recognizing = false;
          render();
        };
        rec.onerror = () => {
          recognizing = false;
          render();
        };
        rec.start();
      });
    }

    document.getElementById('btn-submit-turn').addEventListener('click', () => {
      const text = inputEl.value.trim();
      if (!text) return;
      const res = engine.submitSceneTurn({
        spoken: text,
        inputMode: lastInputMode,
        confidence: lastConfidence
      });
      if (res.ok) {
        if (Audio) Audio.play(res.evaluation.passed ? 'correct' : 'wrong');
        lastEval = res.evaluation;
        lastInputMode = 'text-practice';
        lastConfidence = null;
        render();
      }
    });

    document.getElementById('btn-ai-feedback').addEventListener('click', async () => {
      const text = inputEl.value.trim() || turn.target;
      lastAiReply = '正在生成情景辅导…';
      render();
      const res = await engine.requestAiCoachFeedback({
        spoken: text,
        target: turn.target,
        sceneName: act.scene.name,
        isVoiceDerived: lastInputMode === 'local-speech-recognition' || lastInputMode === 'cloud-speech-recognition'
      });
      lastAiReply = res.ok ? res.reply : res.error;
      render();
    });
  }

  function renderWordDrill() {
    const w = engine.activeWord || engine.pickReadAloudWord();
    document.getElementById('word-drill-box').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:12px;border:2px solid #d7e2f2;border-radius:14px;background:#fafcff">
        <div>
          <strong style="font-size:24px">${esc(w.word)}</strong>
          <span style="margin-left:8px;color:#556280;font-weight:800">${esc(w.zh)}（${esc(w.theme)}）</span>
          <div style="font-size:13px;color:#16766b">例句跟读：${esc(w.sentence)}</div>
        </div>
        <button type="button" class="pill-btn" id="btn-speak-sent">🔊 慢速朗读例句</button>
      </div>
    `;
    document.getElementById('btn-speak-sent').addEventListener('click', () => speakEnglish(w.sentence, 0.8));
  }

  document.getElementById('parent-cloud-speech-consent').addEventListener('change', ev => {
    engine.setParentCloudSpeechConsent(ev.target.checked);
    lastSpeechNotice = '';
    render();
  });
  document.getElementById('parent-voice-consent').addEventListener('change', ev => {
    engine.setParentVoiceConsent(ev.target.checked);
    render();
  });
  document.getElementById('btn-next-word').addEventListener('click', () => {
    engine.pickReadAloudWord();
    renderWordDrill();
  });
  document.getElementById('btn-speak-word').addEventListener('click', () => {
    if (engine.activeWord) speakEnglish(engine.activeWord.word, 0.88);
  });
  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  engine.startScene('restaurant');
  engine.pickReadAloudWord();
  render();
})();
