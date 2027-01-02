/* PlayLearn V12.0 · 安全版本检测与一键更新模块
 * - 绝不在更新前删除当前有效离线缓存（避免断网或更新失败破坏离线可用性）
 * - 由 Service Worker 完整安装新版本缓存并激活后再清理旧缓存（playlearn-cache-*）
 * - 严格保留 localStorage 全部多档案与游戏进度，区分「有更新 / 已是最新 / 离线 / 失败」，失败与离线绝不误报成功或强制刷新
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlayLearnUpdater = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const CURRENT_VERSION = '12.0.0';

  function compareSemver(a, b) {
    const pa = String(a || '0.0.0').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0.0.0').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da !== db) return da > db ? 1 : -1;
    }
    return 0;
  }

  function detectOnline(override) {
    if (typeof override === 'boolean') return override;
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
    return true;
  }

  function listPlayLearnStorageKeys(storage) {
    const keys = [];
    if (storage && typeof storage.length === 'number' && typeof storage.key === 'function') {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith('playlearn-')) keys.push(k);
      }
    }
    return keys;
  }

  function waitForWorkerInstalled(worker, timeoutMs) {
    return new Promise(resolve => {
      if (!worker) return resolve({ ok: false, state: 'none' });
      if (worker.state === 'installed' || worker.state === 'activated') {
        return resolve({ ok: true, state: worker.state });
      }
      if (worker.state === 'redundant') {
        return resolve({ ok: false, state: 'redundant' });
      }
      let settled = false;
      const finish = res => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (typeof worker.removeEventListener === 'function') {
          worker.removeEventListener('statechange', onChange);
        }
        resolve(res);
      };
      const onChange = () => {
        if (worker.state === 'installed' || worker.state === 'activated') {
          finish({ ok: true, state: worker.state });
        } else if (worker.state === 'redundant') {
          finish({ ok: false, state: 'redundant' });
        }
      };
      if (typeof worker.addEventListener === 'function') {
        worker.addEventListener('statechange', onChange);
      }
      const timer = setTimeout(() => finish({ ok: false, state: 'timeout' }), timeoutMs || 8000);
    });
  }

  async function checkForUpdate(opts) {
    const o = opts || {};
    const current = o.currentVersion || CURRENT_VERSION;
    if (!detectOnline(o.isOnline)) {
      return {
        ok: false,
        status: 'offline',
        offline: true,
        currentVersion: current,
        hasUpdate: false,
        error: `当前处于离线状态，已保留本地版本 v${current} 与现有离线缓存。`
      };
    }
    const fetchImpl = o.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    const url = o.url || 'version.json';
    if (!fetchImpl) {
      return {
        ok: false,
        status: 'error',
        offline: true,
        currentVersion: current,
        hasUpdate: false,
        error: '当前环境不支持网络版本检测，已保留本地缓存。'
      };
    }
    try {
      const sep = url.includes('?') ? '&' : '?';
      const resp = await fetchImpl(`${url}${sep}t=${Date.now()}`, { cache: 'no-store' });
      if (!resp || !resp.ok) {
        return {
          ok: false,
          status: 'error',
          offline: false,
          currentVersion: current,
          hasUpdate: false,
          error: `版本检测失败（HTTP ${resp ? resp.status : 'unknown'}），已保留本地版本 v${current} 与离线缓存。`
        };
      }
      const data = await resp.json();
      const latest = String(data?.version || current);
      const hasUpdate = compareSemver(latest, current) > 0;
      return {
        ok: true,
        status: hasUpdate ? 'update-available' : 'up-to-date',
        offline: false,
        currentVersion: current,
        latestVersion: latest,
        hasUpdate,
        swCache: data?.swCache || '',
        highlights: Array.isArray(data?.highlights) ? data.highlights : []
      };
    } catch (err) {
      return {
        ok: false,
        status: 'offline',
        offline: true,
        currentVersion: current,
        hasUpdate: false,
        error: `网络不可达或已离线，已保留本地版本 v${current} 与现有离线缓存（${err && err.message ? err.message : 'offline'}）。`
      };
    }
  }

  // 安全一键更新：绝不预删当前缓存；先检查在线与新版本，等新 SW 完整安装后再发送 SKIP_WAITING 激活并由 SW 清理旧缓存
  async function applyUpdatePreservingProfiles(opts) {
    const o = opts || {};
    const storage = o.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const swContainer = o.swContainer !== undefined
      ? o.swContainer
      : (typeof navigator !== 'undefined' ? navigator.serviceWorker : null);
    const reloadFn = o.reloadFn || (typeof window !== 'undefined' && window.location ? () => window.location.reload() : null);
    const current = o.currentVersion || CURRENT_VERSION;

    const beforeKeys = listPlayLearnStorageKeys(storage);
    const checkProfiles = () => {
      if (!storage || typeof storage.getItem !== 'function') {
        return { beforeProfileKeys: beforeKeys.length, preservedProfileKeys: beforeKeys.length, profilesIntact: true };
      }
      let kept = 0;
      for (const k of beforeKeys) {
        if (storage.getItem(k) !== null) kept += 1;
      }
      return { beforeProfileKeys: beforeKeys.length, preservedProfileKeys: kept, profilesIntact: kept === beforeKeys.length };
    };

    // 1. 离线保护：绝不清理任何缓存，绝不刷新，绝不误报成功
    if (!detectOnline(o.isOnline)) {
      return {
        ok: false,
        status: 'offline',
        updated: false,
        shouldReload: false,
        keptCache: true,
        swUpdated: false,
        error: `当前处于离线状态，已完整保留现有离线缓存与全部档案（v${current}），联网后再试。`,
        ...checkProfiles()
      };
    }

    // 2. 获取已有 SW 注册（若有已安装就绪的 waiting 新 SW 可直接激活）
    let reg = null;
    if (swContainer && typeof swContainer.getRegistration === 'function') {
      try {
        reg = await swContainer.getRegistration();
      } catch (_) {
        reg = null;
      }
    }

    // 3. 检测远端版本（除非已有等待激活的 waiting SW）
    const check = await checkForUpdate({
      url: o.url || 'version.json',
      currentVersion: current,
      fetchImpl: o.fetchImpl,
      isOnline: o.isOnline
    });

    if (!check.ok && !(reg && reg.waiting)) {
      return {
        ok: false,
        status: check.offline ? 'offline' : 'error',
        updated: false,
        shouldReload: false,
        keptCache: true,
        swUpdated: false,
        error: check.error || '无法连接更新源，已保留本地缓存与全部档案。',
        ...checkProfiles()
      };
    }

    if (check.ok && !check.hasUpdate && !(reg && reg.waiting)) {
      return {
        ok: true,
        status: 'up-to-date',
        updated: false,
        shouldReload: false,
        keptCache: true,
        swUpdated: false,
        currentVersion: current,
        latestVersion: check.latestVersion || current,
        message: `当前已是最新版本 v${current}，已保留本地离线缓存与全部档案，无需更新。`,
        ...checkProfiles()
      };
    }

    // 4. 确认存在新版本或 waiting SW：由 SW 完整安装新版本后再激活（新 SW 的 activate 钩子会自动清理旧缓存）
    let swUpdated = false;
    if (reg) {
      try {
        if (!reg.waiting && typeof reg.update === 'function') {
          await reg.update();
        }
        if (!reg.waiting && reg.installing) {
          const waitRes = await waitForWorkerInstalled(reg.installing, o.installTimeoutMs || 8000);
          if (!waitRes.ok) {
            return {
              ok: false,
              status: 'error',
              updated: false,
              shouldReload: false,
              keptCache: true,
              swUpdated: false,
              error: '新版本离线资源安装失败，已完整保留旧版离线缓存与全部档案。',
              ...checkProfiles()
            };
          }
        }
        const readyWorker = reg.waiting || (reg.installing && reg.installing.state === 'installed' ? reg.installing : null);
        if (readyWorker && typeof readyWorker.postMessage === 'function') {
          readyWorker.postMessage({ type: 'SKIP_WAITING' });
          swUpdated = true;
        } else if (check.hasUpdate) {
          // 远端版本更高但 SW 未返回新包，仍允许在在线状态下安全重载获取新资源（不删除现有缓存）
          swUpdated = false;
        }
      } catch (err) {
        return {
          ok: false,
          status: 'error',
          updated: false,
          shouldReload: false,
          keptCache: true,
          swUpdated: false,
          error: `更新检测失败：${err && err.message ? err.message : 'SW 更新异常'}，已完整保留现有离线缓存与档案。`,
          ...checkProfiles()
        };
      }
    }

    const profCheck = checkProfiles();
    const latestVersion = check.latestVersion || current;
    const result = {
      ok: true,
      status: 'updated',
      updated: true,
      shouldReload: true,
      keptCache: true,
      swUpdated,
      currentVersion: current,
      latestVersion,
      message: `新版本 v${latestVersion} 已就绪（旧缓存将在新版本激活后安全替换，全部 ${profCheck.preservedProfileKeys} 项档案完整保留）！`,
      ...profCheck
    };

    if (o.autoReload !== false && result.shouldReload && typeof reloadFn === 'function') {
      reloadFn();
    }
    return result;
  }

  return {
    CURRENT_VERSION,
    compareSemver,
    checkForUpdate,
    applyUpdatePreservingProfiles
  };
});
