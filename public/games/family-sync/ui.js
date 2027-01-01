/* PlayLearn V4.9 · 多设备存档同步界面 */
(function () {
  const Sync = window.PlayLearnSync;
  const storage = window.localStorage;
  const params = new URLSearchParams(window.location.search);

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function setStatus(msg, isErr) {
    const el = document.getElementById('sync-status');
    el.hidden = false;
    el.textContent = msg;
    el.className = 'status-msg' + (isErr ? ' is-err' : '');
  }

  function render() {
    const cfg = Sync.loadConfig(storage);
    const defaultUrl = params.get('server') || (window.location.port === '8790' ? window.location.origin : '');
    if (!cfg.serverUrl && defaultUrl) {
      document.getElementById('sync-server-url').value = defaultUrl;
    } else {
      document.getElementById('sync-server-url').value = cfg.serverUrl;
    }
    document.getElementById('sync-device-name').value = cfg.deviceName || '本机设备';
    if (cfg.familyCode) document.getElementById('sync-family-code').value = cfg.familyCode;
    document.getElementById('sync-parent-consent').checked = Boolean(cfg.parentConsent);
    document.getElementById('sync-auto-toggle').checked = Boolean(cfg.autoSync);

    const pending = Sync.hasPendingOfflinePush(storage);
    document.getElementById('sync-meta-row').innerHTML = `
      <span class="chip">家庭码：${cfg.familyCode ? esc(cfg.familyCode) : '未配对'}</span>
      <span class="chip">设备 ID：${esc(cfg.deviceId)}</span>
      <span class="chip">同步版本：v${cfg.lastRevision || 0}</span>
      <span class="chip">${cfg.lastSyncedAt ? '上次同步：' + esc(cfg.lastSyncedAt.slice(0, 19).replace('T', ' ')) : '尚未同步'}</span>
      ${pending ? '<span class="chip" style="background:#fff4d4;border-color:#d49b38">⏳ 有离线待同步变更</span>' : ''}
    `;
  }

  async function doRegister(action) {
    const res = await Sync.registerFamily(storage, {
      serverUrl: document.getElementById('sync-server-url').value,
      action,
      familyCode: document.getElementById('sync-family-code').value,
      passcode: document.getElementById('sync-passcode').value,
      deviceName: document.getElementById('sync-device-name').value
    });
    if (!res.ok) {
      setStatus(res.error, true);
    } else {
      setStatus(action === 'create'
        ? `✅ 家庭空间创建成功！家庭码：${res.config.familyCode}（请用相同家庭码和口令在手机/iPad 加入）`
        : `✅ 已加入家庭空间 ${res.config.familyCode}（当前服务器版本 v${res.revision}）`, false);
    }
    render();
  }

  async function doSync() {
    const strategy = document.getElementById('sync-strategy').value;
    const res = await Sync.syncNow(storage, { strategy });
    if (!res.ok) {
      setStatus(res.error, true);
    } else if (res.conflict) {
      setStatus(`✅ 检测到跨设备同时修改，已按「${strategy}」自动解决冲突并同步至版本 v${res.revision}！`, false);
    } else {
      setStatus(`✅ 多设备同步完成！当前家庭存档版本 v${res.revision}（动作：${res.action}）`, false);
    }
    render();
  }

  document.getElementById('sync-parent-consent').addEventListener('change', ev => {
    Sync.saveConfig(storage, { parentConsent: ev.target.checked });
    render();
  });
  document.getElementById('sync-auto-toggle').addEventListener('change', ev => {
    Sync.saveConfig(storage, { autoSync: ev.target.checked });
    render();
    if (ev.target.checked && Sync.isAutoSyncReady(storage)) {
      setStatus('✅ 已开启全站自动同步：今后在任意游戏答题保存、打开大厅、切回前台或断网重连后都将自动同步。', false);
      doSync();
    } else if (ev.target.checked) {
      setStatus('提示：自动同步已勾选，还需先勾选上方「家长授权」并创建/加入家庭空间后才会开始自动传输。', false);
    }
  });
  document.getElementById('btn-create-family').addEventListener('click', () => doRegister('create'));
  document.getElementById('btn-join-family').addEventListener('click', () => doRegister('join'));
  document.getElementById('btn-sync-now').addEventListener('click', doSync);

  // V10.9 跨设备接力与多档案冲突对比处理
  let generatedRelayText = '';
  let pendingRelay = null;

  function setRelayStatus(msg, isErr) {
    const el = document.getElementById('relay-status');
    if (!el) return;
    el.hidden = false;
    el.textContent = msg;
    el.className = 'status-msg' + (isErr ? ' is-err' : '');
  }

  function renderRelayBanner() {
    const banner = document.getElementById('relay-resume-banner');
    if (!banner || typeof Sync.getLastRelayState !== 'function') return;
    const st = Sync.getLastRelayState(storage);
    if (!st || !st.lastGame || !st.lastGame.id) {
      banner.hidden = true;
      return;
    }
    const Profile = window.PlayLearnProfile;
    const safeRel = Profile && typeof Profile.sanitizeCheckpointHref === 'function'
      ? Profile.sanitizeCheckpointHref(st.lastGame.id, st.lastGame.href)
      : '';
    if (!safeRel) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    const isResumable = Boolean(st.lastGame.resumable);
    document.getElementById('relay-resume-title').textContent =
      `✨ 已接力自「${st.fromDevice || '另一台设备'}」· 档案：${st.activeProfileName || '小队长'}`;
    document.getElementById('relay-resume-sub').textContent =
      `${isResumable ? '可恢复对局断点' : '最近打开'}：${st.lastGame.name || st.lastGame.id}${st.lastGame.summary ? ' · ' + st.lastGame.summary : ''}`;
    const link = document.getElementById('relay-resume-link');
    link.href = `../../${safeRel}`;
    link.textContent = isResumable
      ? `▶ 接力恢复该局：${st.lastGame.name || '继续对局'}`
      : `▶ 返回游戏：${st.lastGame.name || '进入游戏'}`;
  }

  function inspectIncomingRelay(rawText) {
    const parsed = Sync.parseRelayPackage(rawText);
    if (!parsed.ok) {
      setRelayStatus(parsed.error, true);
      return;
    }
    const localSnap = window.PlayLearnBackup.exportBackup(storage);
    const diff = Sync.inspectConflict(localSnap, parsed.snapshot);
    pendingRelay = { parsed, diff };

    const panel = document.getElementById('conflict-panel');
    const summaryEl = document.getElementById('conflict-summary');
    const listEl = document.getElementById('conflict-profiles-list');
    panel.hidden = false;
    summaryEl.textContent = diff.identical
      ? '✅ 本机与接力包内容完全一致，无需覆盖。'
      : (diff.hasConflict
        ? `⚠️ 检测到跨设备进度分叉（来自：${parsed.relayMeta.deviceName || '另一台设备'}，涉及 ${diff.profiles.filter(p => p.diverged).length} 个档案），请选择处理策略：`
        : `📦 已读取来自「${parsed.relayMeta.deviceName || '另一台设备'}」的接力包，共 ${diff.profiles.length} 个档案，无覆盖冲突，可直接合并接力！`);

    listEl.innerHTML = diff.profiles.map(p => `
      <div style="padding:8px 10px;border-radius:12px;background:#fff;border:1px solid #cbd5e1;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <strong>${esc(p.name)}（${esc(p.profileId)}）${p.needsAttention ? ' ⚠️ 有分叉' : (p.diverged ? ' 🔄 有更新' : ' ✓ 一致')}</strong>
          <div style="font-size:12px;color:#475569">
            本机：${p.local.totalAnswered} 题 / ${p.local.coins} 金币 / ${p.local.xp} XP　｜　远端：${p.remote.totalAnswered} 题 / ${p.remote.coins} 金币 / ${p.remote.xp} XP
          </div>
        </div>
        <select data-conflict-profile="${esc(p.profileId)}" aria-label="选择 ${esc(p.name)} 冲突策略" style="padding:5px 8px;border-radius:10px;border:1.5px solid #202b4c;font:700 12px/1.2 inherit">
          <option value="merge" selected>智能合并（保留双端进度）</option>
          <option value="remote">采用远端档案</option>
          <option value="local">保留本机档案</option>
        </select>
      </div>
    `).join('');
    setRelayStatus('已完成多档案差异比对，请在上方确认处理策略。', false);
  }

  function applyPendingRelay(strategy) {
    if (!pendingRelay) {
      setRelayStatus('请先粘贴或导入接力包并检测差异。', true);
      return;
    }
    const profileChoices = {};
    document.querySelectorAll('[data-conflict-profile]').forEach(sel => {
      profileChoices[sel.dataset.conflictProfile] = sel.value;
    });
    const res = Sync.applyRelayResolution(storage, pendingRelay.parsed.snapshot, {
      strategy,
      profileChoices,
      relayMeta: pendingRelay.parsed.relayMeta,
      preserveActiveProfile: false
    });
    if (res.ok) {
      document.getElementById('conflict-panel').hidden = true;
      setRelayStatus(`✅ 已按「${strategy}」完成跨设备接力恢复！所有小玩家档案保持严格隔离。`, false);
      render();
      renderRelayBanner();
    }
  }

  const btnExport = document.getElementById('btn-relay-export');
  const btnCopy = document.getElementById('btn-relay-copy');
  const btnDownload = document.getElementById('btn-relay-download');
  const relayBox = document.getElementById('relay-json-box');
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const pkg = Sync.buildRelayPackage(storage, {
        deviceName: document.getElementById('sync-device-name').value || '本机设备'
      });
      generatedRelayText = JSON.stringify(pkg);
      relayBox.value = generatedRelayText;
      btnCopy.disabled = false;
      btnDownload.disabled = false;
      setRelayStatus(`✅ 已生成接力包（档案：${pkg.relayMeta.activeProfileName}，不含任何 API Key 或录音）。可复制到另一台设备导入！`, false);
    });
  }
  if (btnCopy) {
    btnCopy.addEventListener('click', async () => {
      if (!relayBox.value) return;
      try {
        await navigator.clipboard?.writeText(relayBox.value);
        setRelayStatus('✅ 已复制接力包 JSON 到剪贴板！', false);
      } catch (_) {
        relayBox.select();
        setRelayStatus('请手动复制输入框中的接力包 JSON。', false);
      }
    });
  }
  if (btnDownload) {
    btnDownload.addEventListener('click', () => {
      if (!relayBox.value) return;
      const a = document.createElement('a');
      a.download = `playlearn-relay-${new Date().toISOString().slice(0, 10)}.json`;
      a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(relayBox.value);
      a.click();
    });
  }
  const fileInput = document.getElementById('relay-file-input');
  if (fileInput) {
    fileInput.addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const text = await f.text();
      relayBox.value = text;
      inspectIncomingRelay(text);
      e.target.value = '';
    });
  }
  const btnInspect = document.getElementById('btn-relay-inspect');
  if (btnInspect) {
    btnInspect.addEventListener('click', () => inspectIncomingRelay(relayBox.value));
  }
  document.getElementById('btn-conflict-apply-merge')?.addEventListener('click', () => applyPendingRelay('smart-merge'));
  document.getElementById('btn-conflict-apply-per')?.addEventListener('click', () => applyPendingRelay('per-profile'));
  document.getElementById('btn-conflict-apply-remote')?.addEventListener('click', () => applyPendingRelay('keep-remote'));
  document.getElementById('btn-conflict-apply-local')?.addEventListener('click', () => applyPendingRelay('keep-local'));

  window.addEventListener('playlearn:sync-applied', () => {
    render();
    renderRelayBanner();
  });

  render();
  renderRelayBanner();
})();
