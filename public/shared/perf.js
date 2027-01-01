/* PlayLearn V10.8 · 性能优化：低性能设备自动降级、画质设置（高/中/省电/自动）与按需加载 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnPerf = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STORAGE_KEY = 'playlearn-perf-v1';
  const PRESETS = {
    high: {
      level: 'high',
      label: '高画质',
      dprCap: 2,
      maxFps: 60,
      particleScale: 1,
      shadows: true,
      reduceBlur: false
    },
    medium: {
      level: 'medium',
      label: '均衡',
      dprCap: 1.5,
      maxFps: 45,
      particleScale: 0.55,
      shadows: false,
      reduceBlur: false
    },
    low: {
      level: 'low',
      label: '省电流畅',
      dprCap: 1,
      maxFps: 30,
      particleScale: 0,
      shadows: false,
      reduceBlur: true
    }
  };

  const loadedScripts = new Map();
  const loadedUrls = [];
  let runtimeDegraded = false;
  let fpsMonitorStarted = false;

  function detectHardwareTier(env) {
    const e = env || (typeof navigator !== 'undefined' ? navigator : {});
    const cores = Number(e.hardwareConcurrency) || 4;
    const mem = Number(e.deviceMemory) || 4;
    const reduced = typeof e.reducedMotion === 'boolean'
      ? e.reducedMotion
      : (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false);
    const saveData = Boolean(e.saveData || (e.connection && e.connection.saveData));

    if (reduced || saveData || cores <= 2 || mem <= 2 || runtimeDegraded) {
      return {
        tier: 'low',
        reason: runtimeDegraded ? '检测到帧率偏低，已自动降级保流畅' : '低功耗/省流/减弱动效模式'
      };
    }
    if (cores <= 4 || mem <= 4) {
      return {
        tier: 'medium',
        reason: '中等设备性能均衡配置'
      };
    }
    return {
      tier: 'high',
      reason: '高性能设备默认高画质'
    };
  }

  function loadSetting(storage) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st || typeof st.getItem !== 'function') return { quality: 'auto' };
    try {
      const parsed = JSON.parse(st.getItem(STORAGE_KEY) || '{}');
      const q = ['auto', 'high', 'medium', 'low'].includes(parsed.quality) ? parsed.quality : 'auto';
      return { quality: q, updatedAt: parsed.updatedAt || 0 };
    } catch (_) {
      return { quality: 'auto' };
    }
  }

  function setQuality(storage, quality, env) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const valid = ['auto', 'high', 'medium', 'low'].includes(quality) ? quality : 'auto';
    if (st && typeof st.setItem === 'function') {
      try {
        st.setItem(STORAGE_KEY, JSON.stringify({ quality: valid, updatedAt: Date.now() }));
      } catch (_) {}
    }
    const profile = getPerfProfile(st, env);
    applyPerfAttributes(profile);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('playlearn:perf-change', { detail: profile }));
      } catch (_) {}
    }
    return profile;
  }

  function getPerfProfile(storage, env) {
    const setting = loadSetting(storage);
    const hw = detectHardwareTier(env);
    const effective = setting.quality === 'auto' ? hw.tier : setting.quality;
    const preset = PRESETS[effective] || PRESETS.medium;
    return Object.assign({}, preset, {
      setting: setting.quality,
      autoTier: hw.tier,
      reason: setting.quality === 'auto' ? hw.reason : `手动设为${preset.label}`,
      runtimeDegraded
    });
  }

  function applyPerfAttributes(profile) {
    if (typeof document === 'undefined' || !profile) return;
    const els = [document.documentElement, document.body].filter(Boolean);
    for (const el of els) {
      el.setAttribute('data-pl-quality', profile.level);
      el.setAttribute('data-pl-quality-setting', profile.setting);
      el.setAttribute('data-pl-reduce-blur', profile.reduceBlur ? '1' : '0');
    }
  }

  function loadModuleOnce(src) {
    if (!src) return Promise.resolve(false);
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    if (typeof document === 'undefined') return Promise.resolve(false);

    const existing = Array.from(document.querySelectorAll('script[src]')).find(s => s.getAttribute('src') === src);
    if (existing) {
      const p = Promise.resolve(true);
      loadedScripts.set(src, p);
      return p;
    }

    const p = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => {
        if (!loadedUrls.includes(src)) loadedUrls.push(src);
        resolve(true);
      };
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
    loadedScripts.set(src, p);
    return p;
  }

  function getLoadedModules() {
    return loadedUrls.slice();
  }

  function startAdaptiveFpsGuard() {
    if (fpsMonitorStarted || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return;
    fpsMonitorStarted = true;
    let frames = 0;
    let slowWindows = 0;
    let start = 0;

    function probe(ts) {
      if (document.hidden) {
        start = 0;
        frames = 0;
        return;
      }
      if (!start) start = ts;
      frames += 1;
      const elapsed = ts - start;
      if (elapsed >= 1500) {
        const fps = (frames * 1000) / elapsed;
        if (fps < 28) {
          slowWindows += 1;
          if (slowWindows >= 2 && !runtimeDegraded) {
            runtimeDegraded = true;
            const prof = getPerfProfile();
            if (prof.setting === 'auto') applyPerfAttributes(prof);
            return;
          }
        } else {
          slowWindows = 0;
        }
        start = ts;
        frames = 0;
      }
      if (frames < 180) window.requestAnimationFrame(probe);
    }
    setTimeout(() => {
      if (!document.hidden) window.requestAnimationFrame(probe);
    }, 2000);
  }

  if (typeof document !== 'undefined') {
    const apply = () => applyPerfAttributes(getPerfProfile());
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { apply(); startAdaptiveFpsGuard(); });
    } else {
      apply();
      startAdaptiveFpsGuard();
    }
  }

  return {
    STORAGE_KEY,
    PRESETS,
    detectHardwareTier,
    loadSetting,
    setQuality,
    getPerfProfile,
    applyPerfAttributes,
    loadModuleOnce,
    getLoadedModules
  };
});
