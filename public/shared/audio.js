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
    },
    reward(ctx) {
      playTone(ctx, 587.33, 0, 0.09, 'triangle', 0.14);
      playTone(ctx, 739.99, 0.08, 0.09, 'triangle', 0.14);
      playTone(ctx, 880.0, 0.16, 0.11, 'triangle', 0.15);
      playTone(ctx, 1174.66, 0.25, 0.24, 'triangle', 0.16);
    },
    levelup(ctx) {
      playTone(ctx, 523.25, 0, 0.08, 'triangle', 0.14);
      playTone(ctx, 659.25, 0.07, 0.08, 'triangle', 0.14);
      playTone(ctx, 783.99, 0.14, 0.08, 'triangle', 0.14);
      playTone(ctx, 1046.5, 0.22, 0.12, 'triangle', 0.15);
      playTone(ctx, 1318.51, 0.34, 0.26, 'sine', 0.14);
    },
    boost(ctx) {
      playTone(ctx, 320, 0, 0.22, 'sawtooth', 0.07, 920);
      playTone(ctx, 520, 0.04, 0.2, 'triangle', 0.1, 1180);
    },
    drift(ctx) {
      playTone(ctx, 210, 0, 0.12, 'sawtooth', 0.05, 165);
    },
    place(ctx) {
      playTone(ctx, 380, 0, 0.055, 'triangle', 0.12, 460);
    },
    break(ctx) {
      playTone(ctx, 260, 0, 0.07, 'square', 0.07, 140);
    },
    step(ctx) {
      playTone(ctx, 480, 0, 0.045, 'sine', 0.08, 520);
    },
    cash(ctx) {
      playTone(ctx, 987.77, 0, 0.07, 'triangle', 0.13);
      playTone(ctx, 1318.51, 0.07, 0.18, 'triangle', 0.15);
    },
    hit(ctx) {
      playTone(ctx, 190, 0, 0.08, 'sawtooth', 0.1, 85);
      playTone(ctx, 120, 0.03, 0.07, 'square', 0.07, 60);
    },
    skill(ctx) {
      playTone(ctx, 440, 0, 0.09, 'triangle', 0.12, 880);
      playTone(ctx, 660, 0.06, 0.16, 'sine', 0.13, 1320);
    },
    heal(ctx) {
      playTone(ctx, 523.25, 0, 0.1, 'sine', 0.11, 659.25);
      playTone(ctx, 783.99, 0.09, 0.18, 'sine', 0.13, 1046.5);
    },
    launch(ctx) {
      playTone(ctx, 130, 0, 0.25, 'sawtooth', 0.08, 360);
      playTone(ctx, 220, 0.12, 0.28, 'triangle', 0.1, 620);
    },
    land(ctx) {
      playTone(ctx, 280, 0, 0.11, 'sine', 0.12, 140);
      playTone(ctx, 523.25, 0.1, 0.16, 'triangle', 0.12, 659.25);
    },
    splash(ctx) {
      playTone(ctx, 460, 0, 0.09, 'sine', 0.1, 210);
      playTone(ctx, 640, 0.05, 0.12, 'triangle', 0.08, 320);
    },
    bubble(ctx) {
      playTone(ctx, 360, 0, 0.08, 'sine', 0.1, 760);
    },
    whistle(ctx) {
      playTone(ctx, 1560, 0, 0.12, 'sine', 0.1, 1680);
      playTone(ctx, 1640, 0.14, 0.16, 'sine', 0.1, 1500);
    },
    kick(ctx) {
      playTone(ctx, 220, 0, 0.07, 'triangle', 0.14, 95);
    },
    goal(ctx) {
      playTone(ctx, 523.25, 0, 0.09, 'triangle', 0.14);
      playTone(ctx, 659.25, 0.08, 0.09, 'triangle', 0.14);
      playTone(ctx, 1046.5, 0.16, 0.26, 'triangle', 0.16);
    },
    craft(ctx) {
      playTone(ctx, 480, 0, 0.08, 'triangle', 0.11, 720);
      playTone(ctx, 720, 0.07, 0.11, 'sine', 0.12, 1080);
      playTone(ctx, 960, 0.15, 0.16, 'triangle', 0.12, 1240);
    },
    boss(ctx) {
      playTone(ctx, 160, 0, 0.18, 'sawtooth', 0.1, 110);
      playTone(ctx, 130, 0.16, 0.24, 'square', 0.09, 85);
    },
    chest(ctx) {
      playTone(ctx, 587.33, 0, 0.08, 'triangle', 0.13);
      playTone(ctx, 880, 0.08, 0.1, 'triangle', 0.14);
      playTone(ctx, 1174.66, 0.16, 0.22, 'sine', 0.15);
    },
    warp(ctx) {
      playTone(ctx, 330, 0, 0.14, 'sine', 0.11, 990);
      playTone(ctx, 495, 0.08, 0.18, 'triangle', 0.1, 1320);
    },
    chime(ctx) {
      playTone(ctx, 880, 0, 0.14, 'sine', 0.1, 1174.66);
    }
  };

  function playNote(freq, duration, waveType, volume, customStorage) {
    if (isMuted(customStorage)) return false;
    const f = Number(freq);
    if (!Number.isFinite(f) || f <= 20 || f > 12000) return false;
    const ctx = getAudioContext();
    if (!ctx) return false;
    try {
      playTone(ctx, f, 0, Math.max(0.05, Math.min(2.5, Number(duration) || 0.35)), waveType || 'triangle', volume || 0.16);
      return true;
    } catch (_) {
      return false;
    }
  }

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
    playNote,
    bindToggleButton
  };
});
