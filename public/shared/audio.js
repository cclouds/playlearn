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
    },
    win(ctx) {
      PRESETS.victory(ctx);
    }
  };

  let unlocked = false;
  function unlock() {
    const ctx = getAudioContext();
    if (ctx) {
      try {
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().catch(() => {});
        }
        // iOS Safari 首次触屏播放 1 采样静音缓冲区以彻底解锁 Web Audio
        if (!unlocked && typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
          const buf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.start(0);
          unlocked = true;
        }
      } catch (_) {}
    }
    if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.getVoices === 'function') {
      try {
        window.speechSynthesis.getVoices();
      } catch (_) {}
    }
    return unlocked;
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    const onFirstGesture = function () {
      unlock();
      document.removeEventListener('touchstart', onFirstGesture, true);
      document.removeEventListener('pointerdown', onFirstGesture, true);
      document.removeEventListener('keydown', onFirstGesture, true);
    };
    document.addEventListener('touchstart', onFirstGesture, true);
    document.addEventListener('pointerdown', onFirstGesture, true);
    document.addEventListener('keydown', onFirstGesture, true);
  }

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
    unlock,
    play,
    bindToggleButton
  };
});
