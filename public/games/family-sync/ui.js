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

  window.addEventListener('playlearn:sync-applied', () => {
    render();
  });

  render();
})();
