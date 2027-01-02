/* PlayLearn V4.8 · 每周冒险挑战交互 */
(function () {
  const Audio = window.PlayLearnAudio;
  const engine = new window.WeeklyChallengeEngine();

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function showMsg(text, isErr) {
    const fb = document.getElementById('wc-feedback');
    fb.hidden = false;
    fb.textContent = text;
    fb.className = 'feedback' + (isErr ? ' is-err' : '');
  }

  function render() {
    const st = engine.getState();
    document.getElementById('theme-hero').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <small style="font-weight:800">周期：${esc(st.weekKey)}（${esc(st.startDate)} ~ ${esc(st.endDate)}）</small>
          <h2 style="margin:4px 0 0">${st.theme.icon} ${esc(st.theme.title)}</h2>
          <p>${esc(st.theme.banner)}</p>
        </div>
        <div class="chip" style="color:#202b4c">当前穿戴：${st.equippedOutfit ? `${st.equippedOutfit.icon} ${esc(st.equippedOutfit.name)}` : '默认探险服'}</div>
      </div>
    `;

    const tasksEl = document.getElementById('wc-tasks');
    tasksEl.innerHTML = st.tasks.map(t => `
      <article class="task-card">
        <strong>${t.icon} ${esc(t.title)}</strong>
        <small style="color:#5a6585">${esc(t.desc)}</small>
        <div class="bar"><div class="bar-fill" style="width:${Math.round((t.current / t.target) * 100)}%"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800">
          <span>进度 ${t.current}/${t.target}</span>
          <span>奖励 +${t.rewardCoins}币 +${t.rewardXp}XP${t.rewardOutfitId ? ' +限定装扮' : ''}</span>
        </div>
        <div style="display:flex;gap:8px;margin-top:auto">
          <a class="pill-btn" href="${t.href}">前往挑战</a>
          <button type="button" class="pill-btn gold" data-claim-task="${t.id}" ${t.done && !t.claimed ? '' : 'disabled'}>
            ${t.claimed ? '✅ 已领取' : (t.done ? '🎁 领取奖励' : '未达成')}
          </button>
        </div>
      </article>
    `).join('');

    tasksEl.querySelectorAll('[data-claim-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.claimTaskReward(btn.dataset.claimTask);
        if (res.ok) {
          if (Audio) Audio.play('victory');
          showMsg(`🎉 领取成功！获得 +${res.coins} 金币、+${res.xp} XP${res.unlockedOutfit ? `，并解锁限定装扮【${res.unlockedOutfit.name}】！` : '！'}`);
        } else {
          showMsg(res.reason, true);
        }
        render();
      });
    });

    const fg = st.familyGoal;
    document.getElementById('family-goal-box').innerHTML = `
      <div class="bar"><div class="bar-fill" style="width:${Math.round((fg.current / fg.target) * 100)}%"></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px">
        <strong>家庭协作总进度：${fg.current} / ${fg.target} 点（奖励 +${fg.rewardCoins}币 +${fg.rewardXp}XP + 星辰探索光翼）</strong>
        <button type="button" class="pill-btn gold" id="btn-claim-family" ${fg.done && !fg.claimed ? '' : 'disabled'}>
          ${fg.claimed ? '✅ 已领全家大奖' : (fg.done ? '🎁 领取全家大奖' : '继续协力')}
        </button>
      </div>
      <div class="members-row">
        ${fg.members.map(m => `<span class="chip">${m.avatar} ${esc(m.name)}：贡献 ${m.points} 点</span>`).join('')}
      </div>
    `;
    const famBtn = document.getElementById('btn-claim-family');
    if (famBtn) famBtn.addEventListener('click', () => {
      const res = engine.claimFamilyReward();
      if (res.ok) {
        if (Audio) Audio.play('victory');
        showMsg(`🎉 全家协力大奖已发放！+${res.coins} 金币、+${res.xp} XP，解锁限定装扮【星辰探索光翼】！`);
      } else {
        showMsg(res.reason, true);
      }
      render();
    });

    const outfitsEl = document.getElementById('wc-outfits');
    outfitsEl.innerHTML = st.outfits.map(o => `
      <article class="outfit-card${o.unlocked ? '' : ' is-locked'}${o.equipped ? ' is-equipped' : ''}">
        <div style="font-size:38px">${o.icon}</div>
        <strong>${esc(o.name)}</strong>
        <div style="font-size:12px;color:#5a6585;margin:4px 0">${esc(o.desc)}</div>
        <button type="button" class="pill-btn${o.equipped ? ' gold' : ''}" data-equip="${o.id}" ${o.unlocked ? '' : 'disabled'}>
          ${o.equipped ? '✨ 已穿戴' : (o.unlocked ? '穿戴装扮' : '🔒 待解锁')}
        </button>
      </article>
    `).join('');
    outfitsEl.querySelectorAll('[data-equip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.equipOutfit(btn.dataset.equip);
        if (res.ok) showMsg('已更新当前穿戴的限定装扮！');
        else showMsg(res.reason, true);
        render();
      });
    });

    // V11.5 赛季段位、家园限定装饰与成长勋章面板
    let seasonSection = document.getElementById('wc-season-section');
    if (!seasonSection) {
      seasonSection = document.createElement('section');
      seasonSection.id = 'wc-season-section';
      seasonSection.className = 'card';
      seasonSection.style.marginTop = '12px';
      document.querySelector('main')?.appendChild(seasonSection);
    }
    const nextHint = st.nextSeasonRank
      ? `距离「${st.nextSeasonRank.icon} ${st.nextSeasonRank.name}」还差 ${Math.max(0, st.nextSeasonRank.minPoints - st.seasonPoints)} 分`
      : '已登顶最高赛季传说段位！';
    seasonSection.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <strong>🏆 赛季通行证 · ${esc(st.seasonId)} · ${st.seasonRank.icon} ${esc(st.seasonRank.name)}（${st.seasonPoints} 分）</strong>
        <small style="color:#5a6585">${esc(nextHint)}</small>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:10px 0">
        ${st.seasonMilestones.map(m => `
          <div class="task-card">
            <strong>${m.icon} ${esc(m.name)}</strong>
            <small style="color:#5a6585">${esc(m.desc)}</small>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
              <small>需 ${m.needPoints} 分 · +${m.coins}币</small>
              <button type="button" class="pill-btn gold" data-claim-decor="${m.id}" ${m.unlocked && !m.claimed ? '' : 'disabled'}>
                ${m.claimed ? '✅ 已放入家园' : (m.unlocked ? '🎁 领取装饰' : '🔒 未达标')}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
      <strong style="display:block;margin:10px 0 6px">🎖️ 赛季与成长勋章墙</strong>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px">
        ${st.medals.map(md => `
          <div class="task-card" style="opacity:${md.done ? 1 : 0.72}">
            <strong>${md.icon} ${esc(md.name)} ${md.done ? '✅' : ''}</strong>
            <small style="color:#5a6585">${esc(md.desc)}（${esc(md.progress)}）</small>
          </div>
        `).join('')}
      </div>
    `;
    seasonSection.querySelectorAll('[data-claim-decor]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.claimSeasonMilestone(btn.dataset.claimDecor);
        if (res.ok) {
          Audio?.play?.('victory');
          showMsg(`🎉 已解锁赛季限定装饰【${res.decor.name}】并放入我的家园！+${res.coins} 金币！`);
        } else {
          showMsg(res.reason, true);
        }
        render();
      });
    });
  }

  document.getElementById('btn-parent-coop').addEventListener('click', () => {
    const qObj = engine.startParentCoopQuestion();
    const box = document.getElementById('parent-coop-box');
    box.hidden = false;
    box.innerHTML = `
      <div style="padding:12px;border:2px dashed #6651ce;border-radius:14px;background:#faf8ff">
        <strong>👪 家长协力题（答对为全家 +2 协力点，不计入孩子个人错题）</strong>
        <p style="font-weight:800;margin:8px 0">${esc(qObj.question.prompt)}</p>
        <div class="opts">
          ${qObj.question.options.map((opt, idx) => `<button type="button" class="opt-btn" data-pcoop="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`).join('')}
        </div>
      </div>
    `;
    box.querySelectorAll('[data-pcoop]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = engine.submitParentCoopAnswer(Number(btn.dataset.pcoop));
        if (res.ok) {
          if (Audio) Audio.play(res.correct ? 'correct' : 'wrong');
          showMsg(res.correct ? `家长助力成功！家庭协作进度 +2 点！(${res.explain})` : `差一点点：${res.explain}`, !res.correct);
          box.hidden = true;
          render();
        }
      });
    });
  });

  document.getElementById('btn-audio').addEventListener('click', () => {
    if (Audio) Audio.toggleMuted();
    document.getElementById('btn-audio').textContent = Audio && Audio.isMuted() ? '🔇 静音' : '🔊 音效';
  });

  render();
})();
