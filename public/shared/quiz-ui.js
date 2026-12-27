/* PlayLearn · 共享题型交互组件（口算数字键盘 + 古诗字块拼图 + 英语听音拼词 + 语音朗读） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnQuizUI = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function speak(text, rate) {
    if (!text || typeof speechSynthesis === 'undefined') return false;
    try {
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = typeof rate === 'number' ? rate : 0.95;
      speechSynthesis.speak(utter);
      return true;
    } catch (_) {
      return false;
    }
  }

  function resolveNumericOptionIndex(question, rawInput) {
    const cleaned = String(rawInput || '').trim();
    const expected = String(question.numericAnswer || question.options[question.answer] || '').trim();
    if (cleaned === expected) return question.answer;
    return (question.answer + 1) % question.options.length;
  }

  function resolveTileOptionIndex(question, assembledText) {
    const cleaned = String(assembledText || '').replace(/\s+/g, '').trim();
    const expected = String(question.tileAnswer || question.options[question.answer] || '').replace(/\s+/g, '').trim();
    if (cleaned === expected) return question.answer;
    return (question.answer + 1) % question.options.length;
  }

  function resolveSpellOptionIndex(question, typedWord) {
    const cleaned = String(typedWord || '').trim().toLowerCase();
    const expected = String(question.spellAnswer || question.options[question.answer] || '').trim().toLowerCase();
    if (cleaned === expected) return question.answer;
    return (question.answer + 1) % question.options.length;
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('pl-quiz-ui-style')) return;
    const style = document.createElement('style');
    style.id = 'pl-quiz-ui-style';
    style.textContent = `
      .pl-numpad,.pl-tilepad,.pl-spellpad{display:grid;gap:10px;margin:6px 0}
      .pl-numpad-display{padding:10px 14px;border:2px solid #202b4c;border-radius:14px;background:#fff;font-size:24px;font-weight:900;text-align:center;min-height:50px;letter-spacing:2px;color:#202b4c}
      .pl-numpad-display.is-empty{color:#9aa3b2;font-size:15px;font-weight:700;letter-spacing:0;line-height:28px}
      .pl-numpad-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
      .pl-numpad-key{padding:10px 0;font-size:18px;font-weight:800;border:2px solid #202b4c;border-radius:12px;background:#faf7ed;color:#202b4c;cursor:pointer}
      .pl-numpad-key:hover{background:#fff0be}
      .pl-numpad-key.is-submit,.pl-action-submit{background:#7fe4cd}
      .pl-numpad-key.is-submit:disabled,.pl-action-submit:disabled{opacity:.45;cursor:not-allowed}
      .pl-numpad-switch{justify-self:end;font-size:12px;padding:3px 10px;border-radius:999px;border:1.5px dashed #8a94a6;background:transparent;color:#51607a;cursor:pointer}
      .pl-slots{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:10px 12px;border:2px solid #202b4c;border-radius:14px;background:#fff;min-height:54px;align-items:center}
      .pl-slot{min-width:34px;height:36px;padding:0 6px;border-radius:10px;border:2px dashed #cfc7b0;display:inline-flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;color:#202b4c;background:#faf8f2}
      .pl-slot.is-filled{border-style:solid;border-color:#6651ce;background:#ede7ff;cursor:pointer}
      .pl-bank{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
      .pl-tile-btn{min-width:44px;height:44px;padding:0 10px;border:2px solid #202b4c;border-radius:12px;background:#faf7ed;color:#202b4c;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 3px #202b4c}
      .pl-tile-btn:hover:not(:disabled){background:#fff0be}
      .pl-tile-btn:disabled{opacity:.32;box-shadow:none;cursor:default}
      .pl-pad-actions{display:grid;grid-template-columns:auto auto 1fr;gap:8px}
      .pl-pad-btn{padding:8px 12px;border:2px solid #202b4c;border-radius:12px;background:#fff;color:#202b4c;font-size:14px;font-weight:800;cursor:pointer}
      .pl-audio-bar{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}
      .pl-audio-btn{padding:6px 12px;font-size:13px;font-weight:700;border:2px solid #202b4c;border-radius:999px;background:#e8f4ff;color:#154a8a;cursor:pointer}
      .pl-audio-btn:hover{background:#cfe8ff}
    `;
    document.head.appendChild(style);
  }

  function renderNumericPad(container, question, onSubmitIndex, onFallbackChoice) {
    if (!container || !question) return;
    injectStylesOnce();
    let value = '';

    container.innerHTML = `
      <div class="pl-numpad">
        <div class="pl-numpad-display is-empty" data-display>点击下方数字键输入答案</div>
        <div class="pl-numpad-grid">
          ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✅ 确认']
            .map(key => `<button type="button" class="pl-numpad-key${key.startsWith('✅') ? ' is-submit' : ''}" data-key="${key}">${key}</button>`)
            .join('')}
        </div>
        ${typeof onFallbackChoice === 'function' ? '<button type="button" class="pl-numpad-switch" data-switch>切换为选择题</button>' : ''}
      </div>
    `;

    const displayEl = container.querySelector('[data-display]');
    const submitBtn = container.querySelector('.is-submit');
    submitBtn.disabled = true;

    function syncDisplay() {
      if (!value) {
        displayEl.textContent = '点击下方数字键输入答案';
        displayEl.classList.add('is-empty');
        submitBtn.disabled = true;
      } else {
        displayEl.textContent = value;
        displayEl.classList.remove('is-empty');
        submitBtn.disabled = false;
      }
    }

    container.querySelectorAll('.pl-numpad-key').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        if (key === '⌫') {
          value = value.slice(0, -1);
          syncDisplay();
        } else if (key.startsWith('✅')) {
          if (!value) return;
          onSubmitIndex(resolveNumericOptionIndex(question, value));
        } else if (value.length < 6) {
          value += key;
          syncDisplay();
        }
      });
    });

    const switchBtn = container.querySelector('[data-switch]');
    if (switchBtn && typeof onFallbackChoice === 'function') {
      switchBtn.addEventListener('click', () => onFallbackChoice());
    }
  }

  function renderTileOrderPad(container, question, onSubmitIndex, onFallbackChoice) {
    if (!container || !question) return;
    injectStylesOnce();
    const targetChars = Array.from(String(question.tileAnswer || question.options[question.answer] || ''));
    const tiles = Array.isArray(question.tiles) && question.tiles.length >= targetChars.length
      ? question.tiles
      : targetChars;
    const pickedIndices = [];

    container.innerHTML = `
      <div class="pl-tilepad">
        <div class="pl-slots" data-slots></div>
        <div class="pl-bank" data-bank></div>
        <div class="pl-pad-actions">
          <button type="button" class="pl-pad-btn" data-back>⌫ 退格</button>
          <button type="button" class="pl-pad-btn" data-clear>清空</button>
          <button type="button" class="pl-pad-btn pl-action-submit" data-submit disabled>✅ 确认拼句</button>
        </div>
        ${typeof onFallbackChoice === 'function' ? '<button type="button" class="pl-numpad-switch" data-switch>切换为选择题</button>' : ''}
      </div>
    `;

    const slotsEl = container.querySelector('[data-slots]');
    const bankEl = container.querySelector('[data-bank]');
    const submitBtn = container.querySelector('[data-submit]');

    function render() {
      slotsEl.innerHTML = '';
      for (let i = 0; i < targetChars.length; i++) {
        const slot = document.createElement('span');
        const tileIdx = pickedIndices[i];
        slot.className = 'pl-slot' + (tileIdx !== undefined ? ' is-filled' : '');
        slot.textContent = tileIdx !== undefined ? tiles[tileIdx] : '';
        if (tileIdx !== undefined) {
          slot.title = '点击退回该字块';
          slot.addEventListener('click', () => {
            pickedIndices.splice(i, 1);
            render();
          });
        }
        slotsEl.appendChild(slot);
      }

      bankEl.innerHTML = '';
      tiles.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pl-tile-btn';
        btn.textContent = ch;
        btn.disabled = pickedIndices.includes(idx) || pickedIndices.length >= targetChars.length;
        btn.addEventListener('click', () => {
          if (pickedIndices.length >= targetChars.length) return;
          pickedIndices.push(idx);
          render();
        });
        bankEl.appendChild(btn);
      });

      submitBtn.disabled = pickedIndices.length < targetChars.length;
    }

    container.querySelector('[data-back]').addEventListener('click', () => {
      pickedIndices.pop();
      render();
    });
    container.querySelector('[data-clear]').addEventListener('click', () => {
      pickedIndices.length = 0;
      render();
    });
    submitBtn.addEventListener('click', () => {
      const assembled = pickedIndices.map(idx => tiles[idx]).join('');
      onSubmitIndex(resolveTileOptionIndex(question, assembled));
    });

    const switchBtn = container.querySelector('[data-switch]');
    if (switchBtn && typeof onFallbackChoice === 'function') {
      switchBtn.addEventListener('click', () => onFallbackChoice());
    }
    render();
  }

  function renderSpellPad(container, question, onSubmitIndex, onFallbackChoice) {
    if (!container || !question) return;
    injectStylesOnce();
    const targetWord = String(question.spellAnswer || question.options[question.answer] || '').trim().toLowerCase();
    const letters = Array.isArray(question.letterBank) && question.letterBank.length >= targetWord.length
      ? question.letterBank
      : Array.from(targetWord);
    const pickedIndices = [];

    container.innerHTML = `
      <div class="pl-spellpad">
        <div class="pl-slots" data-slots></div>
        <div class="pl-bank" data-bank></div>
        <div class="pl-pad-actions">
          <button type="button" class="pl-pad-btn" data-back>⌫ 退格</button>
          <button type="button" class="pl-pad-btn" data-clear>清空</button>
          <button type="button" class="pl-pad-btn pl-action-submit" data-submit disabled>✅ 确认拼写</button>
        </div>
        ${typeof onFallbackChoice === 'function' ? '<button type="button" class="pl-numpad-switch" data-switch>切换为选择题</button>' : ''}
      </div>
    `;

    const slotsEl = container.querySelector('[data-slots]');
    const bankEl = container.querySelector('[data-bank]');
    const submitBtn = container.querySelector('[data-submit]');

    function render() {
      slotsEl.innerHTML = '';
      for (let i = 0; i < targetWord.length; i++) {
        const slot = document.createElement('span');
        const idx = pickedIndices[i];
        slot.className = 'pl-slot' + (idx !== undefined ? ' is-filled' : '');
        slot.textContent = idx !== undefined ? letters[idx] : '_';
        if (idx !== undefined) {
          slot.title = '点击退回该字母';
          slot.addEventListener('click', () => {
            pickedIndices.splice(i, 1);
            render();
          });
        }
        slotsEl.appendChild(slot);
      }

      bankEl.innerHTML = '';
      letters.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pl-tile-btn';
        btn.dataset.letter = ch.toLowerCase();
        btn.textContent = ch;
        btn.disabled = pickedIndices.includes(idx) || pickedIndices.length >= targetWord.length;
        btn.addEventListener('click', () => {
          if (pickedIndices.length >= targetWord.length) return;
          pickedIndices.push(idx);
          render();
        });
        bankEl.appendChild(btn);
      });

      submitBtn.disabled = pickedIndices.length < targetWord.length;
    }

    container.querySelector('[data-back]').addEventListener('click', () => {
      pickedIndices.pop();
      render();
    });
    container.querySelector('[data-clear]').addEventListener('click', () => {
      pickedIndices.length = 0;
      render();
    });
    submitBtn.addEventListener('click', () => {
      const typed = pickedIndices.map(idx => letters[idx]).join('');
      onSubmitIndex(resolveSpellOptionIndex(question, typed));
    });

    const switchBtn = container.querySelector('[data-switch]');
    if (switchBtn && typeof onFallbackChoice === 'function') {
      switchBtn.addEventListener('click', () => onFallbackChoice());
    }
    render();
  }

  function createQuestionTimer(opts) {
    const o = opts || {};
    const nowFn = typeof o.now === 'function' ? o.now : () => Date.now();
    const trackVis = o.trackVisibility !== false && typeof document !== 'undefined' && typeof document.addEventListener === 'function';
    let startedAt = nowFn();
    let pausedAt = trackVis && document.hidden ? startedAt : null;
    let pausedMs = 0;
    let consumed = false;

    function pause() {
      if (consumed || pausedAt !== null) return;
      pausedAt = nowFn();
    }

    function resume() {
      if (consumed || pausedAt === null) return;
      pausedMs += Math.max(0, nowFn() - pausedAt);
      pausedAt = null;
    }

    function onVisChange() {
      if (document.hidden) pause();
      else resume();
    }

    if (trackVis) {
      document.addEventListener('visibilitychange', onVisChange);
    }

    function dispose() {
      if (trackVis) {
        document.removeEventListener('visibilitychange', onVisChange);
      }
    }

    function getElapsedMs() {
      const now = nowFn();
      const extraPaused = pausedAt !== null ? Math.max(0, now - pausedAt) : 0;
      return Math.max(200, Math.round(now - startedAt - pausedMs - extraPaused));
    }

    function consumeFirstAttemptMs() {
      if (consumed) return null;
      const ms = getElapsedMs();
      consumed = true;
      dispose();
      return ms;
    }

    return {
      pause,
      resume,
      getElapsedMs,
      consumeFirstAttemptMs,
      dispose,
      isConsumed: () => consumed
    };
  }

  function renderInteractiveInput(container, question, onSubmitIndex, onFallbackChoice) {
    if (!container || !question) return false;
    if (question.inputMode === 'numeric') {
      renderNumericPad(container, question, onSubmitIndex, onFallbackChoice);
      return true;
    }
    if (question.inputMode === 'tile-order') {
      renderTileOrderPad(container, question, onSubmitIndex, onFallbackChoice);
      return true;
    }
    if (question.inputMode === 'spell') {
      renderSpellPad(container, question, onSubmitIndex, onFallbackChoice);
      return true;
    }
    return false;
  }

  return {
    speak,
    createQuestionTimer,
    resolveNumericOptionIndex,
    resolveTileOptionIndex,
    resolveSpellOptionIndex,
    renderNumericPad,
    renderTileOrderPad,
    renderSpellPad,
    renderInteractiveInput
  };
});
