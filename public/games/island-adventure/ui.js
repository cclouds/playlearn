/* 精灵岛冒险 · 三年级全科亲子版 — UI 渲染与交互 */
(function () {
  const Data = window.IslandAdventureData;
  const { GameEngine } = window.IslandAdventureGame;

  const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

  const engine = new GameEngine();
  engine.loadSaved();
  window.studyGame = engine;

  const $ = id => document.getElementById(id);

  function speakEnglish(text) {
    if (!text || typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildBoardOnce() {
    const board = $('board');
    // 保留 board-center，渲染 24 个棋盘格
    Data.BOARD_TILES.forEach((tile, idx) => {
      const [row, col] = Data.TILE_POSITIONS[idx];
      const el = document.createElement('div');
      el.className = `tile type-${tile.type}` + (tile.subject ? ` subject-${tile.subject}` : '');
      el.dataset.tileIndex = String(idx);
      el.style.gridRow = String(row);
      el.style.gridColumn = String(col);

      const subLabel = tile.type === 'wild'
        ? Data.SUBJECTS[tile.subject].element
        : tile.type === 'gym'
          ? '学堂'
          : tile.type === 'start'
            ? '起点'
            : tile.type === 'shop'
              ? '商店'
              : tile.type === 'center'
                ? '补给'
                : '奇遇';

      el.innerHTML = `
        <div class="tile-band"></div>
        <div class="tile-icon" aria-hidden="true">${tile.icon}</div>
        <div class="tile-name">${escapeHtml(tile.name)}</div>
        <div class="tile-sub">${escapeHtml(subLabel)}</div>
        <div class="tile-tokens" data-tokens="${idx}"></div>
      `;
      board.appendChild(el);
    });
  }

  function renderBoard() {
    const st = engine.state;
    const current = engine.getCurrentPlayer();

    document.querySelectorAll('#board .tile').forEach(el => {
      const idx = Number(el.dataset.tileIndex);
      el.classList.toggle('active-tile', idx === current.pos);
      const tokenBox = el.querySelector('.tile-tokens');
      tokenBox.innerHTML = '';
      st.players.forEach(p => {
        if (p.pos === idx) {
          const tok = document.createElement('span');
          tok.className = 'token';
          tok.style.background = p.color;
          tok.title = p.name;
          tok.textContent = p.avatar;
          tokenBox.appendChild(tok);
        }
      });
    });

    // 学堂徽章墙
    const badgesRow = $('badges-row');
    badgesRow.innerHTML = Object.values(Data.SUBJECTS).map(s => {
      const earned = st.badges.includes(s.id);
      return `<span class="badge-chip ${earned ? 'earned' : ''}">${s.icon} ${s.badgeName}${earned ? ' ✓' : ''}</span>`;
    }).join('');

    $('dice-box').textContent = DICE_FACES[(st.lastRoll || 1) - 1] || '⚀';

    const tile = Data.BOARD_TILES[current.pos];
    $('center-title').textContent = `${current.avatar} ${current.name} · ${tile.name}`;
    if (st.phase === 'roll') {
      $('center-status').textContent = `轮到 ${current.name} 掷骰子！收集四科精灵、赢取全部学堂徽章。`;
    } else if (st.phase === 'encounter' && st.encounter) {
      $('center-status').textContent = st.encounter.title;
    } else if (st.phase === 'shop') {
      $('center-status').textContent = '欢迎光临精灵商店！可以买道具或直接离开。';
    } else if (st.phase === 'gameover') {
      $('center-status').textContent = '🎉 冒险达成！查看成绩单或继续自由收集图鉴！';
    } else {
      $('center-status').textContent = `${current.name} 完成了本回合行动，点击切换下一位！`;
    }
  }

  function renderHeader() {
    const st = engine.state;
    $('mode-pill').textContent = st.mode === 'coop' ? '● 亲子双人同屏' : '● 单人闯关模式';
    $('dex-badge').textContent = `${st.discoveredIds.length}/${Data.MONSTERS.length}`;
    $('wrong-badge').textContent = String(st.wrongPool.length);
    $('round-num').textContent = String(st.round).padStart(2, '0');
    $('round-total').textContent = st.freePlay ? ' 自由探索' : ` / ${st.maxRounds} 轮`;
  }

  function renderPlayers() {
    const st = engine.state;
    const current = engine.getCurrentPlayer();
    $('turn-indicator').textContent = `轮到 ${current.name}`;

    $('players-list').innerHTML = st.players.map((p, idx) => {
      const activeEntry = p.monsters.find(m => m.id === p.activeMonsterId) || p.monsters[0];
      const spec = activeEntry ? Data.getMonsterById(activeEntry.id) : null;
      const monName = spec ? (activeEntry.evolved ? spec.evoName : spec.name) : '无';
      const monEmoji = spec ? (activeEntry.evolved ? spec.evoEmoji : spec.emoji) : '';
      return `
        <div class="player-card ${idx === st.currentPlayerIndex ? 'active' : ''}" data-player-id="${p.id}">
          <div class="player-top">
            <div class="player-name">
              <span class="player-avatar" style="background:${p.color}">${p.avatar}</span>
              <span>${escapeHtml(p.name)}</span>
            </div>
            <span class="tag ${spec ? spec.subject : 'math'}">${monEmoji} ${escapeHtml(monName)} Lv.${activeEntry ? activeEntry.level : 1}</span>
          </div>
          <div class="player-stats">
            <span>🪙 <b>${p.coins}</b></span>
            <span>🔴 星晶 <b>${p.balls}</b></span>
            <span>🟣 彩虹星晶 <b>${p.superBalls}</b></span>
            <span>💡 提示 <b>${p.hints}</b></span>
            <span>🔥 连对 <b>${p.streak}</b></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderFeedbackHtml() {
    const fb = engine.state.lastFeedback;
    if (!fb) return '';
    return `
      <div class="feedback-card ${fb.type}">
        <strong>${escapeHtml(fb.title)}</strong>
        <div>${escapeHtml(fb.desc)}</div>
      </div>
    `;
  }

  function renderActionPanel() {
    const st = engine.state;
    const p = engine.getCurrentPlayer();
    const body = $('action-body');

    if (st.phase === 'roll') {
      $('action-title').textContent = `轮到 ${p.name}`;
      $('phase-tag').textContent = '掷骰阶段';
      body.innerHTML = `
        ${renderFeedbackHtml()}
        <p class="action-desc">
          ${p.role === 'parent'
            ? '家长回合！掷骰前进，遇到题目还可以邀请小训练家一起讨论或帮答拿双倍经验。'
            : '小训练家回合！掷骰子出发，遇见四科精灵并用知识收服它们吧！'}
        </p>
        <button id="btn-roll" class="primary full-btn" type="button">🎲 掷骰子，出发！</button>
      `;
      $('btn-roll').addEventListener('click', () => {
        const dice = $('dice-box');
        dice.classList.remove('rolling');
        void dice.offsetWidth;
        dice.classList.add('rolling');
        if (window.PlayLearnAudio) window.PlayLearnAudio.play('dice');
        engine.rollDice();
        renderAll();
      });
      return;
    }

    if (st.phase === 'encounter' && st.encounter) {
      const enc = st.encounter;
      const subj = Data.SUBJECTS[enc.subject];
      const spec = enc.monsterId ? Data.getMonsterById(enc.monsterId) : null;
      const q = enc.question;
      const hpHearts = '❤️'.repeat(enc.hp) + '🤍'.repeat(Math.max(0, enc.maxHp - enc.hp));
      const shields = '🛡️'.repeat(enc.shield) + '▫️'.repeat(Math.max(0, enc.maxShield - enc.shield));

      $('action-title').textContent = `${subj.icon} ${subj.name}知识对战`;
      $('phase-tag').textContent = enc.kind === 'gym' ? '学堂挑战' : enc.kind === 'rocket' ? '调皮团奇遇' : '野生收服';

      const activeSpec = Data.getMonsterById(p.activeMonsterId);
      const hasFreeRareHint = activeSpec.rarity === 'rare' && activeSpec.subject === enc.subject && !enc.usedFreeHint;
      const canHint = q.options.length > 2 && !enc.misses && enc.eliminatedOptions.length === 0 && (hasFreeRareHint || p.hints > 0);
      const canSuper = enc.kind === 'wild' && p.superBalls > 0 && !enc.usedSuperBall && enc.hp > 1;

      const isAudioTask = q.inputMode === 'audio-choice' || q.inputMode === 'spell';
      const canSpeak = q.speakText && (isAudioTask || q.prompt.toLowerCase().includes(q.speakText.toLowerCase()));
      const assistHtml = (st.mode === 'coop' && p.role === 'parent')
        ? `
          <div class="assist-bar">
            <span>🤝 <b>亲子帮答</b>：让 ${escapeHtml(st.players[0].name)} 帮答本场（双方伙伴都涨经验！）</span>
            <button id="btn-assist" ${enc.misses || enc.eliminatedOptions.length ? 'disabled' : ''} class="quiet" type="button">${enc.childAssist ? '✓ 已开启帮答' : '开启帮答'}</button>
          </div>
        `
        : '';

      const optionsHtml = q.options.map((opt, idx) => {
        const eliminated = enc.eliminatedOptions.includes(idx);
        const tried = enc.tried?.includes(idx);
        return `
          <button class="option-btn ${eliminated ? 'eliminated' : tried ? 'tried' : ''}" data-opt="${idx}" type="button" ${eliminated || tried ? 'disabled' : ''}>
            <span class="option-letter">${OPTION_LETTERS[idx]}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `;
      }).join('');

      body.innerHTML = `
        <div class="battle-banner" style="background:${subj.bg};border-color:${subj.border}">
          <div class="battle-enemy">
            <span class="enemy-emoji">${spec ? spec.emoji : '🎈'}</span>
            <div>
              <div class="enemy-title">${escapeHtml(enc.title)}</div>
              <div class="enemy-bars">敌方体力 ${hpHearts} · 我方护盾 ${shields}</div>
            </div>
          </div>
          <span class="tag ${subj.id}">${subj.icon} ${subj.name}</span>
        </div>
        ${assistHtml}
        ${renderFeedbackHtml()}
        <div class="question-box">
          <div class="question-meta">
            <span class="tag ${subj.id}">${escapeHtml(q.tag || subj.name)}</span>
            <span>${engine.answerRole() === 'child' ? '孩子' : '家长'} · ${['基础', '常规', '挑战'][q.level ?? 1]}</span>
            ${q.isWrongReview ? '<span class="wrong-review-pill">间隔复习</span>' : ''}
          </div>
          <p class="question-prompt">${escapeHtml(q.prompt)}</p>
          ${canSpeak ? `<button id="btn-speak" class="speak-btn" type="button">🔊 听题干发音</button>` : ''}
        </div>
        ${enc.eliminatedOptions.length && !enc.misses && q.hints ? `<p class="step-clue">💡 ${escapeHtml(q.hints[0])}</p>` : ''}
        <div class="options-grid">${optionsHtml}</div>
        <div class="tool-row">
          <button id="btn-hint" class="quiet" type="button" ${canHint ? '' : 'disabled'}>
            💡 ${hasFreeRareHint ? '伙伴免费提示' : `用提示卡 (剩 ${p.hints})`}
          </button>
          ${enc.kind === 'wild'
            ? `<button id="btn-superball" class="quiet" type="button" ${canSuper ? '' : 'disabled'}>
                🟣 ${enc.usedSuperBall ? '彩虹星晶已就绪' : `彩虹星晶 (剩 ${p.superBalls})`}
              </button>`
            : ''}
        </div>
      `;

      if (!enc._timer && !enc.misses && window.PlayLearnQuizUI && window.PlayLearnQuizUI.createQuestionTimer) {
        enc._timer = window.PlayLearnQuizUI.createQuestionTimer();
      }
      if ($('btn-assist')) {
        $('btn-assist').addEventListener('click', () => {
          engine.toggleChildAssist();
          renderAll();
        });
      }
      if ($('btn-speak')) {
        let slowNext = false;
        $('btn-speak').addEventListener('click', () => {
          if (window.PlayLearnQuizUI) window.PlayLearnQuizUI.speak(q.speakText, slowNext ? 0.7 : 0.95);
          else speakEnglish(q.speakText);
          if (isAudioTask) slowNext = !slowNext;
        });
      }

      const handleIslandAnswer = (optIdx) => {
        const responseMs = enc._timer && !enc.misses && !enc.eliminatedOptions.length && !enc.childAssist && engine.answerRole() === 'child'
          ? enc._timer.consumeFirstAttemptMs()
          : null;
        const res = engine.submitAnswer(optIdx, { responseMs });
        if (window.PlayLearnAudio && res) {
          if (res.correct) {
            window.PlayLearnAudio.play(res.finished ? 'victory' : 'correct');
          } else {
            window.PlayLearnAudio.play('wrong');
          }
        }
        renderAll();
      };

      const bindChoiceButtons = () => {
        body.querySelectorAll('.option-btn').forEach(btn => {
          btn.addEventListener('click', () => handleIslandAnswer(Number(btn.dataset.opt)));
        });
      };

      const optionsGrid = body.querySelector('.options-grid');
      if (!enc.misses && enc.eliminatedOptions.length === 0 && window.PlayLearnQuizUI && optionsGrid &&
        window.PlayLearnQuizUI.renderInteractiveInput(optionsGrid, q, handleIslandAnswer, () => {
          optionsGrid.innerHTML = optionsHtml;
          bindChoiceButtons();
        })) {
        // 已渲染互动题型（数字键盘 / 古诗拼图 / 英文拼词）
      } else {
        bindChoiceButtons();
      }
      if ($('btn-hint')) {
        $('btn-hint').addEventListener('click', () => {
          engine.useHint();
          renderAll();
        });
      }
      if ($('btn-superball')) {
        $('btn-superball').addEventListener('click', () => {
          engine.useSuperBall();
          renderAll();
        });
      }
      return;
    }

    if (st.phase === 'shop') {
      $('action-title').textContent = '🛍️ 精灵商店';
      $('phase-tag').textContent = `可用 ${p.coins} 金币`;
      const itemsHtml = Data.SHOP_ITEMS.map(item => `
        <button class="shop-item" data-item="${item.id}" type="button" ${p.coins < item.price ? 'disabled' : ''}>
          <strong>${item.icon} ${escapeHtml(item.name)}</strong>
          <small>${escapeHtml(item.desc)}</small>
          <span class="shop-price">🪙 ${item.price} 金币</span>
        </button>
      `).join('');

      body.innerHTML = `
        ${renderFeedbackHtml()}
        <div class="shop-grid">${itemsHtml}</div>
        <button id="btn-leave-shop" class="primary full-btn" type="button">买好了，离开商店 →</button>
      `;
      body.querySelectorAll('.shop-item').forEach(btn => {
        btn.addEventListener('click', () => {
          engine.buyShopItem(btn.dataset.item);
          renderAll();
        });
      });
      $('btn-leave-shop').addEventListener('click', () => {
        engine.leaveShop();
        renderAll();
      });
      return;
    }

    if (st.phase === 'gameover') {
      $('action-title').textContent = '🏆 精灵岛冒险成绩单';
      $('phase-tag').textContent = '光荣达成';
      const totalRight = Object.values(st.stats).reduce((a, s) => a + s.correct, 0);
      const totalQ = Object.values(st.stats).reduce((a, s) => a + s.total, 0);
      const rate = totalQ > 0 ? Math.round((totalRight / totalQ) * 100) : 100;
      body.innerHTML = `
        <div class="feedback-card victory">
          <strong>太棒了！本局首次独立答对 ${totalRight}/${totalQ} 题（正确率 ${rate}%）</strong>
          <div>已集齐 ${st.badges.length}/4 枚学堂徽章，点亮 ${st.discoveredIds.length}/${Data.MONSTERS.length} 只精灵图鉴！</div>
        </div>
        <div class="tool-row">
          <button id="btn-freeplay" class="primary" type="button">继续自由探索</button>
          <button id="btn-newgame-over" class="quiet" type="button">开启新一局</button>
        </div>
      `;
      $('btn-freeplay').addEventListener('click', () => {
        engine.continueFreePlay();
        renderAll();
      });
      $('btn-newgame-over').addEventListener('click', () => {
        $('dialog-restart').showModal();
      });
      return;
    }

    // end phase
    $('action-title').textContent = `${p.name} 回合结算`;
    $('phase-tag').textContent = '回合结束';
    const nextIdx = (st.currentPlayerIndex + 1) % st.players.length;
    const nextPlayer = st.players[nextIdx];
    body.innerHTML = `
      ${renderFeedbackHtml()}
      <button id="btn-end-turn" class="primary full-btn" type="button">
        ${st.mode === 'coop' ? `轮到 ${escapeHtml(nextPlayer.name)} 行动 →` : '进入下一轮 →'}
      </button>
    `;
    $('btn-end-turn').addEventListener('click', () => {
      engine.endTurn();
      renderAll();
    });
  }

  function renderTeam() {
    const p = engine.getCurrentPlayer();
    $('team-title').textContent = `${p.avatar} ${p.name} 的精灵伙伴（点击切换出战）`;
    $('team-count').textContent = `${p.monsters.length} 只`;

    $('team-grid').innerHTML = p.monsters.map(entry => {
      const spec = Data.getMonsterById(entry.id);
      const subj = Data.SUBJECTS[spec.subject];
      const displayName = entry.evolved ? spec.evoName : spec.name;
      const displayEmoji = entry.evolved ? spec.evoEmoji : spec.emoji;
      const isActive = entry.id === p.activeMonsterId;
      return `
        <button class="monster-card ${isActive ? 'active' : ''}" data-mon-id="${entry.id}" type="button">
          <div class="monster-head">
            <span class="monster-emoji">${displayEmoji}</span>
            <span class="tag ${subj.id}">${subj.icon} Lv.${entry.level}${entry.evolved ? ' 进化' : ''}</span>
          </div>
          <div class="monster-name">${escapeHtml(displayName)} ${isActive ? '★出战中' : ''}</div>
          <div class="monster-meta">技能：${escapeHtml(spec.skill)}（${escapeHtml(spec.skillDesc)}）</div>
        </button>
      `;
    }).join('');

    $('team-grid').querySelectorAll('.monster-card').forEach(btn => {
      btn.addEventListener('click', () => {
        engine.setActiveMonster(engine.state.currentPlayerIndex, btn.dataset.monId);
        renderAll();
      });
    });
  }

  function renderLogs() {
    $('log-list').innerHTML = engine.state.logs
      .map(line => `<div class="log-item">${escapeHtml(line)}</div>`)
      .join('');
  }

  function renderDexModal() {
    const discovered = new Set(engine.state.discoveredIds);
    $('dex-grid').innerHTML = Data.MONSTERS.map(m => {
      const subj = Data.SUBJECTS[m.subject];
      const unlocked = discovered.has(m.id);
      return `
        <div class="dex-card ${unlocked ? '' : 'locked'}">
          <div class="monster-head">
            <span class="monster-emoji">${unlocked ? m.emoji : '❓'}</span>
            <span class="tag ${subj.id}">${subj.icon} ${subj.name}</span>
          </div>
          <div class="monster-name">${unlocked ? escapeHtml(m.name) : '未发现精灵'}</div>
          <div class="monster-meta">${unlocked ? `进化：${m.evoEmoji} ${escapeHtml(m.evoName)}` : '在对应学科格子探索发现'}</div>
          <div class="monster-meta">${unlocked ? escapeHtml(m.dex) : ''}</div>
        </div>
      `;
    }).join('');
  }

  function renderParentModal() {
    const st = engine.state;
    $('stats-grid').innerHTML = Object.values(Data.SUBJECTS).map(s => {
      const stat = engine.progress(s.id, 'child');
      const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) + '%' : '--';
      return `
        <div class="stat-box" style="background:${s.bg};border-color:${s.border}">
          <span>${s.icon} ${s.name}</span>
          <b>${pct}</b>
          <small>${stat.correct} / ${stat.total} 题 · ${['基础', '常规', '挑战'][stat.level]}</small>
        </div>
      `;
    }).join('');

    const wrongList = $('wrong-list');
    if (st.wrongPool.length === 0) {
      wrongList.innerHTML = '<div class="hint-text">还没有待复习的题目。</div>';
    } else {
      wrongList.innerHTML = st.wrongPool.map(w => {
        const s = Data.SUBJECTS[w.subject];
        const stage = Number.isInteger(w.reviewStage) ? w.reviewStage : (w.rightStreak || 0);
        const left = Math.max(0, (w.after || 0) - (st.learning[w.role].count || 0));
        let schedule = '到期可复习';
        if (w.tomorrow && Date.now() < w.tomorrow) {
          if (stage > 0) {
            const remainDays = Math.max(1, Math.ceil((w.tomorrow - Date.now()) / (24 * 60 * 60 * 1000)));
            schedule = `${remainDays} 天后间隔复查`;
          } else if (left) {
            schedule = '再做 ' + left + ' 题或明天复习';
          }
        }
        return `
          <div class="wrong-item">
            <b>${w.role === 'child' ? '孩子' : '家长'} · ${s.icon} [${escapeHtml(w.tag || s.name)}]</b> ${escapeHtml(w.prompt)}
            <div>${schedule} · 记忆阶段 ${stage}/5（1/3/7/14/30天） · 答错 ${w.wrongCount} 次</div>
            <details><summary>查看答案和解析</summary>${escapeHtml(w.options[w.answer])} · ${escapeHtml(w.explain)}</details>
          </div>
        `;
      }).join('');
    }

    const customList = $('custom-q-list');
    if (engine.customQuestions.length === 0) {
      customList.innerHTML = '<div class="hint-text">还没有家长自定义题目，可以在上方添加本周听写或错题。</div>';
    } else {
      customList.innerHTML = engine.customQuestions.map(q => {
        const s = Data.SUBJECTS[q.subject];
        return `
          <div class="custom-q-item">
            <div><b>${s.icon}</b> ${escapeHtml(q.prompt)}（答：${escapeHtml(q.options[0])}）</div>
            <button class="quiet" data-del-cq="${q.id}" type="button">删除</button>
          </div>
        `;
      }).join('');
      customList.querySelectorAll('[data-del-cq]').forEach(btn => {
        btn.addEventListener('click', () => {
          engine.removeCustomQuestion(btn.dataset.delCq);
          renderParentModal();
        });
      });
    }
  }

  function renderAll() {
    renderHeader();
    renderBoard();
    renderPlayers();
    renderActionPanel();
    renderTeam();
    renderLogs();
  }

  function bindGlobalEvents() {
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => {
        const dlg = $(btn.dataset.close);
        if (dlg && dlg.open) dlg.close();
      });
    });

    $('btn-dex').addEventListener('click', () => {
      renderDexModal();
      $('dialog-dex').showModal();
    });

    $('btn-parent').addEventListener('click', () => {
      $('cq-msg').textContent = '';
      renderParentModal();
      $('dialog-parent').showModal();
    });

    $('btn-setup').addEventListener('click', () => {
      $('setup-mode').value = engine.state.mode;
      $('setup-child').value = engine.state.players[0] ? engine.state.players[0].name : '小训练家';
      $('setup-parent').value = engine.state.players[1] ? engine.state.players[1].name : '家长搭档';
      $('setup-parent-wrap').style.display = engine.state.mode === 'coop' ? '' : 'none';
      $('dialog-setup').showModal();
    });

    $('setup-mode').addEventListener('change', e => {
      $('setup-parent-wrap').style.display = e.target.value === 'coop' ? '' : 'none';
    });

    $('setup-form').addEventListener('submit', e => {
      e.preventDefault();
      engine.restart({
        mode: $('setup-mode').value,
        childName: $('setup-child').value,
        parentName: $('setup-parent').value,
        keepWrong: true
      });
      $('dialog-setup').close();
      renderAll();
    });

    $('btn-restart').addEventListener('click', () => {
      $('dialog-restart').showModal();
    });
    $('restart-cancel').addEventListener('click', () => {
      $('dialog-restart').close();
    });
    $('restart-confirm').addEventListener('click', () => {
      engine.restart({ keepWrong: true });
      $('dialog-restart').close();
      renderAll();
    });

    $('custom-q-form').addEventListener('submit', e => {
      e.preventDefault();
      const options = [$('cq-ans').value, $('cq-w1').value, $('cq-w2').value, $('cq-w3').value]
        .map(s => s.trim())
        .filter(Boolean);
      const res = engine.addCustomQuestion({
        subject: $('cq-subject').value,
        tag: $('cq-tag').value,
        prompt: $('cq-prompt').value,
        options,
        explain: $('cq-explain').value
      });
      if (res.ok) {
        $('cq-msg').textContent = '✓ 已加入游戏题库！';
        $('cq-prompt').value = '';
        $('cq-ans').value = '';
        $('cq-w1').value = '';
        $('cq-w2').value = '';
        $('cq-w3').value = '';
        $('cq-explain').value = '';
        renderParentModal();
      } else {
        $('cq-msg').textContent = res.error;
      }
    });
  }

  if (window.PlayLearnAudio) {
    window.PlayLearnAudio.bindToggleButton($('btn-audio'));
  }

  buildBoardOnce();
  bindGlobalEvents();
  renderAll();
})();
