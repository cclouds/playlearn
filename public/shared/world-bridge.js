/* PlayLearn V4.0 + V6.0 · 冒险大世界 / 梦想城市游戏内返回桥接条 */
(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const Profile = window.PlayLearnProfile;
  const storage = window.localStorage;
  if (!Profile || !storage) return;

  const params = new URLSearchParams(window.location.search);
  const fromMode = params.get('from') || '';
  const worldNodeId = params.get('worldNode') || '';
  const cityDistrict = params.get('district') || '';
  const world3dZone = params.get('zone') || '';
  const world3dQuest = params.get('quest') || '';

  const isWorld3d = fromMode === 'world3d' || Boolean(world3dZone);
  const isCity = !isWorld3d && (fromMode === 'city' || Boolean(cityDistrict));
  const isWorld = !isWorld3d && !isCity && (fromMode === 'world' || Boolean(worldNodeId));
  if (!isWorld3d && !isWorld && !isCity) return;

  function readExpeditionState() {
    const profile = Profile.loadProfile(storage);
    const aw = profile.adventureWorld || {};
    const exp = aw.activeExpedition;
    if (!exp || (worldNodeId && exp.nodeId !== worldNodeId)) {
      return {
        nodeTitle: worldNodeId || '冒险关卡',
        regionName: '冒险大世界',
        done: false,
        current: 0,
        target: 1
      };
    }
    const gs = profile.gameStats && profile.gameStats[exp.gameId]
      ? profile.gameStats[exp.gameId]
      : { correct: 0 };
    const totalCorrect = Number(gs.correct) || 0;
    const delta = Math.max(0, totalCorrect - (Number(exp.startCorrect) || 0));
    const targetDelta = Number(exp.expeditionDelta) || 1;
    const targetTotal = Number(exp.targetCorrect) || 1;
    const done = delta >= targetDelta || totalCorrect >= targetTotal;
    return {
      nodeTitle: exp.nodeTitle || exp.nodeId,
      regionName: exp.regionName || '冒险大世界',
      done,
      current: Math.min(targetDelta, delta),
      target: targetDelta
    };
  }

  function mountBanner() {
    if (document.getElementById('pl-world-bridge')) return;
    const style = document.createElement('style');
    style.textContent = `
      .pl-world-bridge{
        position:sticky;top:0;z-index:999;
        display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
        padding:8px 14px;
        background:linear-gradient(90deg,#3d2b8a,#16766b);
        color:#fff;font:800 13px/1.3 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;
        border-bottom:2px solid #202b4c;
      }
      .pl-world-bridge.is-city{background:linear-gradient(90deg,#2557a7,#16766b)}
      .pl-world-bridge.is-world3d{background:linear-gradient(90deg,#1d4ed8,#6d28d9)}
      .pl-world-bridge.is-done{background:linear-gradient(90deg,#16766b,#2eb872)}
      .pl-world-bridge-back{
        padding:5px 12px;border-radius:999px;border:2px solid #202b4c;
        background:#ffce53;color:#202b4c;text-decoration:none;font-weight:900;font-size:12px;
      }
    `;
    document.head.appendChild(style);

    const bar = document.createElement('div');
    bar.id = 'pl-world-bridge';
    bar.className = 'pl-world-bridge' + (isWorld3d ? ' is-world3d' : (isCity ? ' is-city' : ''));

    if (isWorld3d) {
      const zoneLabel = world3dZone || '星辰广场';
      const returnUrl = `../open-world-3d/?returned=1&zone=${encodeURIComponent(world3dZone)}&quest=${encodeURIComponent(world3dQuest)}`;
      bar.innerHTML = `
        <span id="pl-world-bridge-text">🌐 来自《3D 开放学习世界》· 正在完成「${zoneLabel}」跨游戏历练，返回即可结算奖励！</span>
        <a class="pl-world-bridge-back" id="pl-world-bridge-back" href="${returnUrl}">🌐 返回 3D 开放世界结算 →</a>
      `;
      document.body.prepend(bar);
      return;
    }

    if (isCity) {
      const districtLabel = cityDistrict || '梦想城区';
      bar.innerHTML = `
        <span id="pl-world-bridge-text">🏙️ 来自《我的梦想城市》· 正在为「${districtLabel}」积累真实学习与游戏成果！</span>
        <a class="pl-world-bridge-back" id="pl-world-bridge-back" href="../dream-city/?returned=1&district=${encodeURIComponent(cityDistrict)}">🏙️ 返回梦想城市查看建设成长 →</a>
      `;
      document.body.prepend(bar);
      return;
    }

    bar.innerHTML = `
      <span id="pl-world-bridge-text">🌍 冒险任务加载中…</span>
      <a class="pl-world-bridge-back" id="pl-world-bridge-back" href="../adventure-world/?returned=1&node=${encodeURIComponent(worldNodeId)}">🗺️ 返回冒险大世界</a>
    `;
    document.body.prepend(bar);

    function refresh() {
      const st = readExpeditionState();
      const textEl = document.getElementById('pl-world-bridge-text');
      const backEl = document.getElementById('pl-world-bridge-back');
      bar.classList.toggle('is-done', st.done);
      if (textEl) {
        textEl.textContent = st.done
          ? `✅ 冒险目标达成！【${st.regionName} · ${st.nodeTitle}】返回地图即可领取星级与装备奖励！`
          : `🌍 冒险出征中：【${st.regionName} · ${st.nodeTitle}】本轮答对进度 ${st.current}/${st.target}`;
      }
      if (backEl) {
        backEl.textContent = st.done ? '🏆 返回大世界领奖 →' : '🗺️ 返回冒险大世界';
      }
    }

    const origRecord = Profile.recordAnswer;
    if (typeof origRecord === 'function') {
      Profile.recordAnswer = function () {
        const res = origRecord.apply(this, arguments);
        try { refresh(); } catch (_) {}
        return res;
      };
    }

    refresh();
    setInterval(refresh, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBanner);
  } else {
    mountBanner();
  }
})();
