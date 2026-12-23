/* PlayLearn · 共享题型交互组件（口算数字键盘填空 + 英语听音朗读） */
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
    // 返回一个与正确答案不同的选项下标，让游戏引擎按正常错题流程处理
    return (question.answer + 1) % question.options.length;
  }

  function injectStylesOnce() {
    if (typeof document === 'undefined' || document.getElementById('pl-quiz-ui-style')) return;
    const style = document.createElement('style');
    style.id = 'pl-quiz-ui-style';
    style.textContent = `
      .pl-numpad{display:grid;gap:10px;margin:6px 0}
      .pl-numpad-display{padding:10px 14px;border:2px solid #202b4c;border-radius:14px;background:#fff;font-size:24px;font-weight:900;text-align:center;min-height:50px;letter-spacing:2px;color:#202b4c}
      .pl-numpad-display.is-empty{color:#9aa3b2;font-size:15px;font-weight:700;letter-spacing:0;line-height:28px}
      .pl-numpad-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
      .pl-numpad-key{padding:10px 0;font-size:18px;font-weight:800;border:2px solid #202b4c;border-radius:12px;background:#faf7ed;color:#202b4c;cursor:pointer}
      .pl-numpad-key:hover{background:#fff0be}
      .pl-numpad-key.is-submit{background:#7fe4cd}
      .pl-numpad-key.is-submit:disabled{opacity:.45;cursor:not-allowed}
      .pl-numpad-switch{justify-self:end;font-size:12px;padding:3px 10px;border-radius:999px;border:1.5px dashed #8a94a6;background:transparent;color:#51607a;cursor:pointer}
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

  function renderAudioControls(container, question, autoPlay) {
    if (!container || !question || !question.speakText) return;
    injectStylesOnce();
    const wrap = document.createElement('div');
    wrap.className = 'pl-audio-bar';
    wrap.innerHTML = `
      <button type="button" class="pl-audio-btn" data-rate="0.95">🔊 听发音</button>
      <button type="button" class="pl-audio-btn" data-rate="0.7">🐢 慢速朗读</button>
    `;
    wrap.querySelectorAll('.pl-audio-btn').forEach(btn => {
      btn.addEventListener('click', () => speak(question.speakText, Number(btn.dataset.rate)));
    });
    container.appendChild(wrap);
    if (autoPlay) speak(question.speakText, 0.92);
  }

  return {
    speak,
    resolveNumericOptionIndex,
    renderNumericPad,
    renderAudioControls
  };
});
