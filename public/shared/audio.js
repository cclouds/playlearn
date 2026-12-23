/* PlayLearn · 零依赖 Web Audio 合成音效模块（支持跨游戏静音同步） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnAudio = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MUTE_KEY = 'playlearn-audio-muted-v1';
  let sharedCtx = null;

  function getStorage(customStorage) {
    if (customStorage !== undefined) return customStorage;
    return typeof localStorage !== 'undefined' ? localStorage : null;
  }

  function isMuted(customStorage) {
    const storage = getStorage(customStorage);
    if (!storage || typeof storage.getItem !== 'function') return false;
    try {
      return storage.getItem(MUTE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setMuted(muted, customStorage) {
    const flag = Boolean(muted);
    const storage = getStorage(customStorage);
    if (storage && typeof storage.setItem === 'function') {
      try {
        storage.setItem(MUTE_KEY, flag ? '1' : '0');
      } catch (_) {}
    }
    return flag;
  }

  function toggleMuted(customStorage) {
    const next = !isMuted(customStorage);
    setMuted(next, customStorage);
    if (!next) play('click', customStorage);
    return next;
  }

  function getAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) {
      try {
        sharedCtx = new AudioCtx();
      } catch (_) {
        return null;
      }
    }
    if (sharedCtx.state === 'suspended' && typeof sharedCtx.resume === 'function') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  }

  function playTone(ctx, freq, startOffset, duration, type, volume, endFreq) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const PRESETS = {
    click(ctx) {
      playTone(ctx, 660, 0, 0.06, 'triangle', 0.11, 780);
    },
    dice(ctx) {
      playTone(ctx, 420, 0, 0.045, 'triangle', 0.1, 520);
      playTone(ctx, 560, 0.055, 0.045, 'triangle', 0.1, 680);
      playTone(ctx, 700, 0.11, 0.06, 'triangle', 0.12, 820);
    },
    build(ctx) {
      playTone(ctx, 260, 0, 0.07, 'square', 0.06, 360);
      playTone(ctx, 520, 0.05, 0.09, 'triangle', 0.12, 580);
    },
    correct(ctx) {
      playTone(ctx, 523.25, 0, 0.11, 'triangle', 0.14);
      playTone(ctx, 659.25, 0.09, 0.11, 'triangle', 0.14);
      playTone(ctx, 783.99, 0.18, 0.18, 'triangle', 0.16);
    },
    wrong(ctx) {
      playTone(ctx, 310, 0, 0.14, 'sine', 0.12, 240);
      playTone(ctx, 230, 0.13, 0.18, 'sine', 0.11, 185);
    },
    victory(ctx) {
      playTone(ctx, 523.25, 0, 0.1, 'triangle', 0.14);
      playTone(ctx, 659.25, 0.09, 0.1, 'triangle', 0.14);
      playTone(ctx, 783.99, 0.18, 0.12, 'triangle', 0.15);
      playTone(ctx, 1046.5, 0.29, 0.28, 'triangle', 0.16);
    }
  };

  function play(kind, customStorage) {
    if (isMuted(customStorage)) return false;
    const fn = PRESETS[kind];
    if (!fn) return false;
    const ctx = getAudioContext();
    if (!ctx) return false;
    try {
      fn(ctx);
      return true;
    } catch (_) {
      return false;
    }
  }

  function bindToggleButton(button, customStorage) {
    if (!button) return;
    function sync() {
      const muted = isMuted(customStorage);
      button.textContent = muted ? '🔇 静音' : '🔊 音效';
      button.setAttribute('aria-pressed', String(!muted));
      button.title = muted ? '点击开启游戏音效' : '点击关闭游戏音效';
    }
    sync();
    button.addEventListener('click', function () {
      toggleMuted(customStorage);
      sync();
    });
    return sync;
  }

  return {
    MUTE_KEY,
    PRESETS: Object.keys(PRESETS),
    isMuted,
    setMuted,
    toggleMuted,
    play,
    bindToggleButton
  };
});
