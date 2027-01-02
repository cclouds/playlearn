/* PlayLearn V4.6 · 家庭联机对战实时界面交互 */
(function () {
  const Profile = window.PlayLearnProfile;
  const Audio = window.PlayLearnAudio;
  const QR = window.PlayLearnQR;
  const params = new URLSearchParams(window.location.search);

  // 默认自动识别同源服务或 URL 参数中的 server
  const defaultServer = params.get('server') || (window.location.port === '8790' ? window.location.origin : '');
  const hubInput = document.getElementById('hub-url');
  hubInput.value = defaultServer;

  const client = new window.FamilyOnlineClient({
    serverUrl: defaultServer,
    onUpdate: room => renderRoom(room)
  });

  if (Profile && typeof Profile.listProfiles === 'function') {
    const active = Profile.listProfiles(window.localStorage).activeProfile;
    if (active && active.name) document.getElementById('host-name').value = active.name;
  }
  if (params.get('room')) {
    document.getElementById('join-code').value = params.get('room').toUpperCase();
  }

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function setStatus(msg, isErr) {
    const el = document.getElementById('hub-status');
    el.hidden = false;
    el.textContent = msg;
    el.className = 'status-msg' + (isErr ? ' is-err' : '');
  }

  function renderRoom(room) {
    const stage = document.getElementById('room-stage');
    if (!room) { stage.hidden = true; return; }
    stage.hidden = false;
    const isHost = room.hostId === client.playerId;
    const joinUrl = client.buildJoinUrl();
    const qrSvg = QR ? QR.renderSvg(joinUrl, 168) : '';

    let bodyHtml = '';
    if (room.status === 'lobby') {
      bodyHtml = `
        <div class="qr-panel">
          <div>${qrSvg}</div>
          <div style="flex:1;min-width:220px">
            <div style="font-size:12px;font-weight:800;color:#5a6585">手机 / iPad 扫码或输入房间码组队</div>
            <div class="room-code">${esc(room.code)}</div>
            <div style="font-size:12px;color:#5a6585;word-break:break-all;margin:4px 0">${esc(joinUrl)}</div>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
              ${isHost ? `<button type="button" class="pill-btn gold" id="btn-start-match">🚀 开始${room.mode === 'coop' ? '全家合作打 Boss' : '多人抢答比赛'}</button>` : '<span class="status-msg" style="margin:0">⏳ 等待房主开始比赛…</span>'}
              <button type="button" class="pill-btn" id="btn-refresh-room">🔄 刷新房间</button>
            </div>
          </div>
        </div>
      `;
    } else if (room.status === 'playing' && room.currentRound) {
      const cr = room.currentRound;
      const alreadyAnswered = (cr.answeredPlayers || []).includes(client.playerId);
      const isCoopBoss = room.mode === 'coop' || room.mode === 'parent-dungeon';
      const bossBar = isCoopBoss
        ? `<div style="margin:8px 0">
             <strong>🐉 ${room.mode === 'parent-dungeon' ? `亲子副本首领（第 ${room.bossPhase || 1} 阶段）` : '知识大 Boss'} HP：${room.bossHp} / ${room.bossMaxHp}${room.bossShield ? ` · 🔰 首领护盾 ${room.bossShield}` : ''} · 🛡️ 团队护盾：${room.teamShield}${room.comboStrikes ? ` · ⚡ 合击 ×${room.comboStrikes}` : ''}</strong>
             <div class="hp-bar"><div class="hp-fill" style="width:${Math.round((room.bossHp / Math.max(1, room.bossMaxHp)) * 100)}%"></div></div>
           </div>`
        : '';
      bodyHtml = `
        ${bossBar}
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <strong>第 ${cr.index + 1} / ${cr.total} 题 · ${room.mode === 'parent-dungeon' ? '🐉 亲子双角色副本' : (room.mode === 'coop' ? '🛡️ 合作闯关' : '⚡ 极速抢答')}</strong>
          ${isHost && (cr.explain || cr.solvedBy) ? `<button type="button" class="pill-btn gold" id="btn-next-round">下一题 →</button>` : ''}
        </div>
        <h3 style="margin:10px 0">${esc(cr.question.prompt)}</h3>
        <div class="opts">
          ${cr.question.options.map((opt, idx) =>
            `<button type="button" class="opt-btn" data-ans="${idx}" ${alreadyAnswered ? 'disabled' : ''}>${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`
          ).join('')}
        </div>
        ${cr.explain ? `<div class="status-msg">✅ 正确答案：${esc(cr.correctOption)}（${esc(cr.explain)}）</div>` : ''}
      `;
    } else if (room.status === 'finished') {
      const sorted = room.players.slice().sort((a, b) => b.score - a.score);
      bodyHtml = `
        <h2>🏆 家庭联机赛果揭晓！</h2>
        ${room.mode === 'coop' ? `<p style="font-weight:800;color:#16766b">${room.bossHp <= 0 ? '🎉 全家齐心击败了知识 Boss！' : '💪 Boss 仅剩一点血量，下次一定能拿下！'}</p>` : ''}
        <ol style="font-weight:800;font-size:16px">
          ${sorted.map(p => `<li>${p.avatar} ${esc(p.name)} — ${p.score} 分（答对 ${p.correct} 题）</li>`).join('')}
        </ol>
        ${isHost ? `<button type="button" class="pill-btn gold" id="btn-start-match">🔁 再来一局</button>` : ''}
      `;
    }

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <strong>📡 房间 ${esc(room.code)}（${room.players.length} 人在线）</strong>
        <span style="font-size:12px;font-weight:800;color:#16766b">● 实时网络同步中</span>
      </div>
      ${bodyHtml}
      <div class="players-grid">
        ${room.players.map(p => `
          <div class="player-card${p.id === client.playerId ? ' is-me' : ''}">
            <div style="font-size:28px">${p.avatar}</div>
            <strong>${esc(p.name)}${p.isHost ? ' 👑' : ''}</strong>
            <div style="font-size:13px;font-weight:800;color:#6651ce">${p.score} 分 · ✅ ${p.correct}</div>
          </div>
        `).join('')}
      </div>
      <div style="margin-top:10px;font-size:12px;color:#5a6585">
        ${(room.log || []).map(l => `<div>• ${esc(l)}</div>`).join('')}
      </div>
    `;

    const startBtn = document.getElementById('btn-start-match');
    if (startBtn) startBtn.addEventListener('click', () => client.startMatch(5));
    const refreshBtn = document.getElementById('btn-refresh-room');
    if (refreshBtn) refreshBtn.addEventListener('click', () => client.refreshState());
    const nextBtn = document.getElementById('btn-next-round');
    if (nextBtn) nextBtn.addEventListener('click', () => client.nextRound());
    stage.querySelectorAll('[data-ans]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await client.submitAnswer(Number(btn.dataset.ans));
        if (Audio && res.ok) Audio.play(res.correct ? 'correct' : 'wrong');
        refreshFamilyQuests();
      });
    });
    refreshFamilyQuests();
  }

  async function refreshFamilyQuests() {
    const host = document.getElementById('family-quests-stage');
    if (!host || !client.serverUrl) return;
    try {
      const res = await client.fetchFamilyQuests();
      if (!res || !res.ok || !Array.isArray(res.quests)) return;
      host.hidden = false;
      host.innerHTML = `
        <strong>🤝 局域网家庭共同任务（全家联机实时共享进度）</strong>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:8px">
          ${res.quests.map(q => `
            <div class="player-card" style="text-align:left">
              <strong>${q.icon} ${esc(q.title)}</strong>
              <div style="font-size:12px;color:#5a6585;margin:4px 0">进度 ${q.current}/${q.target} · 奖励 +${q.rewardCoins} 金币</div>
              <button type="button" class="pill-btn gold" data-claim-fq="${q.id}" ${q.current >= q.target && !q.claimed ? '' : 'disabled'}>
                ${q.claimed ? '✅ 全家已领奖' : (q.current >= q.target ? '🎁 领取全家奖励' : '协力推进中…')}
              </button>
            </div>
          `).join('')}
        </div>
      `;
      host.querySelectorAll('[data-claim-fq]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const r = await client.claimFamilyQuest(btn.dataset.claimFq);
          if (r.ok) {
            Audio?.play?.('victory');
            setStatus(`🎉 家庭共同任务奖励已发放：+${r.rewardCoins} 学习金币！`, false);
          } else {
            setStatus(r.error || '领取失败', true);
          }
          refreshFamilyQuests();
        });
      });
    } catch (_) {}
  }

  document.getElementById('btn-test-hub').addEventListener('click', async () => {
    client.setServerUrl(hubInput.value);
    const res = await client.checkServer();
    setStatus(res.ok ? `✅ 已连接至 ${client.serverUrl}（${res.info.service} v${res.info.version}）` : res.error, !res.ok);
  });

  document.getElementById('btn-create-room').addEventListener('click', async () => {
    client.setServerUrl(hubInput.value);
    const res = await client.createRoom({
      playerName: document.getElementById('host-name').value,
      mode: document.getElementById('host-mode').value,
      role: document.getElementById('host-role')?.value || 'child',
      subject: document.getElementById('host-subject').value
    });
    if (!res.ok) setStatus(res.error, true);
    else setStatus(`🎉 房间 ${res.roomCode} 已创建！用手机或 iPad 扫码即可加入。`, false);
  });

  document.getElementById('btn-join-room').addEventListener('click', async () => {
    client.setServerUrl(hubInput.value);
    const res = await client.joinRoom({
      roomCode: document.getElementById('join-code').value,
      playerName: document.getElementById('join-name').value,
      role: document.getElementById('join-role')?.value || 'parent'
    });
    if (!res.ok) setStatus(res.error, true);
    else setStatus(`✅ 已加入房间 ${res.roomCode}！`, false);
  });

  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });
})();
