/* PlayLearn V6.6 · 亲子运动会引擎
 * - 足球射门（方向/力度物理轨迹 + 门将扑救）
 * - 篮球投篮（抛物线重力物理 + 篮筐篮板判定）
 * - 乒乓球对战（2D 球桌速度递增 + 球拍位置旋转角度 + 2P/AI）
 * - 知识接力赛（4x100m 双人独立题库互不干扰冲刺）
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    const Questions = require('../../shared/questions.js');
    module.exports = factory(Profile, Questions);
  } else {
    const api = factory(root.PlayLearnProfile, root.PlayLearnQuestions);
    root.SportsMeetEngine = api.SportsMeetEngine;
    root.SportsMeetData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile, Questions) {
  const SAVE_KEY = 'playlearn-sports-meet-v1';

  class SportsMeetEngine {
    constructor(storage, opts) {
      this.storage = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (opts && opts.rng) || Math.random;
      this.mode = '2p'; // '2p' | 'ai'
      this.saveData = this.loadSave();
      this.soccer = null;
      this.basketball = null;
      this.pingpong = null;
      this.relay = null;
      this.resetSoccer();
      this.resetBasketball();
      this.resetPingPong();
      this.resetRelay();
    }

    getSaveKey() {
      return Profile && typeof Profile.getScopedStorageKey === 'function'
        ? Profile.getScopedStorageKey(this.storage, SAVE_KEY)
        : SAVE_KEY;
    }

    loadSave() {
      const fallback = {
        matchesPlayed: 0,
        medals: [],
        soccerBest: 0,
        basketballBest: 0,
        pingPongBest: 0,
        relayBest: 0
      };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const parsed = JSON.parse(this.storage.getItem(this.getSaveKey()));
        return parsed && typeof parsed === 'object' ? Object.assign(fallback, parsed) : fallback;
      } catch (_) {
        return fallback;
      }
    }

    persist() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      try { this.storage.setItem(this.getSaveKey(), JSON.stringify(this.saveData)); } catch (_) {}
    }

    awardMedal(sportId) {
      this.saveData.matchesPlayed += 1;
      if (!this.saveData.medals.includes(sportId)) {
        this.saveData.medals.push(sportId);
        if (Profile && this.storage) {
          Profile.grantIslandCoins(this.storage, 25, `sports:medal:${sportId}`);
        }
      }
      this.persist();
    }

    // 1. 足球点球大战
    resetSoccer() {
      this.soccer = {
        p1Score: 0,
        p2Score: 0,
        round: 1,
        maxRounds: 5,
        phase: 'aim', // aim | flight | done
        aimX: 420,
        aimDir: 1,
        keeperX: 420,
        ball: { x: 420, y: 350, vx: 0, vy: 0, r: 14 },
        lastResult: 'P1 按空格或点击射门！P2 移动门将扑救！'
      };
      return this.soccer;
    }

    moveSoccerAim(delta) {
      if (this.soccer.phase !== 'aim') return;
      this.soccer.aimX = Math.max(250, Math.min(590, this.soccer.aimX + delta));
    }

    moveKeeper(delta) {
      this.soccer.keeperX = Math.max(255, Math.min(585, this.soccer.keeperX + delta));
    }

    kickSoccer(targetX) {
      const s = this.soccer;
      if (s.phase !== 'aim') return { ok: false };
      if (Number.isFinite(targetX)) s.aimX = Math.max(250, Math.min(590, targetX));
      s.phase = 'flight';
      s.ball = {
        x: 420,
        y: 350,
        vx: (s.aimX - 420) * 1.9,
        vy: -430,
        r: 14
      };
      return { ok: true };
    }

    stepSoccer(dt) {
      const s = this.soccer;
      if (s.phase === 'aim') {
        s.aimX += s.aimDir * 150 * dt;
        if (s.aimX >= 585) { s.aimX = 585; s.aimDir = -1; }
        if (s.aimX <= 255) { s.aimX = 255; s.aimDir = 1; }
        return null;
      }
      if (s.phase !== 'flight') return null;

      if (this.mode === 'ai') {
        const diff = s.ball.x - s.keeperX;
        s.keeperX += Math.sign(diff) * Math.min(Math.abs(diff), 175 * dt);
      }
      s.ball.x += s.ball.vx * dt;
      s.ball.y += s.ball.vy * dt;
      s.ball.r = Math.max(9, 14 - (350 - s.ball.y) * 0.02);

      if (s.ball.y <= 118) {
        const saved = Math.abs(s.ball.x - s.keeperX) <= 46;
        if (saved) {
          s.p2Score += 1;
          s.lastResult = '🧤 门将飞身扑救成功！防守方 +1 分！';
        } else {
          s.p1Score += 1;
          s.lastResult = '⚽ 球进啦！精彩死角破门！射门方 +1 分！';
        }
        if (s.p1Score > this.saveData.soccerBest) this.saveData.soccerBest = s.p1Score;
        if (s.round >= s.maxRounds) {
          s.phase = 'done';
          s.lastResult += ` 比赛结束 (${s.p1Score}:${s.p2Score})！`;
          this.awardMedal('soccer');
        } else {
          s.round += 1;
          s.phase = 'aim';
          s.ball = { x: 420, y: 350, vx: 0, vy: 0, r: 14 };
        }
        return saved ? 'saved' : 'goal';
      }
      return null;
    }

    // 2. 篮球抛物线投篮赛
    resetBasketball() {
      this.basketball = {
        p1Score: 0,
        p2Score: 0,
        p1Power: 50,
        p2Power: 50,
        p1Dir: 1,
        p2Dir: -1,
        shotsLeft: 10,
        balls: [],
        hoop: { x: 420, y: 145, r: 30 },
        lastResult: '抓住绿色最佳力度区按下投篮键！双人同时向中心篮筐投射！'
      };
      return this.basketball;
    }

    shootBasketball(player = 'p1', powerOverride) {
      const b = this.basketball;
      if (b.shotsLeft <= 0) return { ok: false };
      const isP1 = player === 'p1';
      const power = Number.isFinite(powerOverride) ? powerOverride : (isP1 ? b.p1Power : b.p2Power);
      b.shotsLeft -= 1;
      const startX = isP1 ? 110 : 730;
      const startY = 330;
      // 精准抛物线求解：power = 62 时 ratio = 1.0，T = 1.05s 下降弧精准空心入筐 (420, 145)
      const ratio = 0.72 + (power / 62) * 0.28;
      const vx = (isP1 ? 1 : -1) * 295 * ratio;
      const vy = -533 * ratio;
      b.balls.push({ player, x: startX, y: startY, vx, vy, scored: false, alive: true });
      return { ok: true, power };
    }

    stepBasketball(dt) {
      const b = this.basketball;
      b.p1Power += b.p1Dir * 68 * dt;
      if (b.p1Power >= 100) { b.p1Power = 100; b.p1Dir = -1; }
      if (b.p1Power <= 10) { b.p1Power = 10; b.p1Dir = 1; }

      b.p2Power += b.p2Dir * 68 * dt;
      if (b.p2Power >= 100) { b.p2Power = 100; b.p2Dir = -1; }
      if (b.p2Power <= 10) { b.p2Power = 10; b.p2Dir = 1; }

      let event = null;
      for (const ball of b.balls) {
        if (!ball.alive) continue;
        ball.vy += 680 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (!ball.scored && ball.vy > 0 && Math.hypot(ball.x - b.hoop.x, ball.y - b.hoop.y) <= b.hoop.r) {
          ball.scored = true;
          if (ball.player === 'p1') b.p1Score += 2;
          else b.p2Score += 2;
          b.lastResult = `🏀 ${ball.player === 'p1' ? '蓝方 P1' : '橙方 P2'} 空心入网 +2 分！`;
          event = 'score';
          if (b.p1Score > this.saveData.basketballBest) this.saveData.basketballBest = b.p1Score;
        }
        if (ball.y > 410) ball.alive = false;
      }
      b.balls = b.balls.filter(x => x.alive);

      if (b.shotsLeft <= 0 && b.balls.length === 0 && !b.settled) {
        b.settled = true;
        b.lastResult = `🏆 投篮赛结束！比分 ${b.p1Score} : ${b.p2Score}！`;
        this.awardMedal('basketball');
      }
      return event;
    }

    // 3. 乒乓球双人/AI 对战
    resetPingPong() {
      this.pingpong = {
        p1Score: 0,
        p2Score: 0,
        winScore: 7,
        p1Y: 210,
        p2Y: 210,
        paddleH: 82,
        ball: { x: 420, y: 210, vx: 290, vy: 110, r: 10 },
        winner: null,
        lastResult: 'P1 (W/S 或左侧触控) vs P2 (↑/↓ 或右侧触控)，先得 7 分获胜！'
      };
      return this.pingpong;
    }

    movePaddle(player, yOrDelta, isAbsolute = false) {
      const p = this.pingpong;
      const half = p.paddleH / 2;
      const cur = player === 'p1' ? p.p1Y : p.p2Y;
      const next = Math.max(half + 16, Math.min(404 - half, isAbsolute ? yOrDelta : cur + yOrDelta));
      if (player === 'p1') p.p1Y = next;
      else p.p2Y = next;
    }

    stepPingPong(dt) {
      const p = this.pingpong;
      if (p.winner) return null;

      if (this.mode === 'ai') {
        const diff = p.ball.y - p.p2Y;
        p.p2Y += Math.sign(diff) * Math.min(Math.abs(diff), 255 * dt);
      }

      p.ball.x += p.ball.vx * dt;
      p.ball.y += p.ball.vy * dt;

      if (p.ball.y <= 24 || p.ball.y >= 396) {
        p.ball.vy = -p.ball.vy;
        p.ball.y = Math.max(24, Math.min(396, p.ball.y));
      }

      // P1 左拍碰撞
      if (p.ball.vx < 0 && p.ball.x <= 66 && p.ball.x >= 44 && Math.abs(p.ball.y - p.p1Y) <= p.paddleH / 2 + 8) {
        const offset = (p.ball.y - p.p1Y) / (p.paddleH / 2);
        p.ball.vx = Math.min(540, Math.abs(p.ball.vx) * 1.06);
        p.ball.vy = offset * 280;
        return 'hit';
      }
      // P2 右拍碰撞
      if (p.ball.vx > 0 && p.ball.x >= 774 && p.ball.x <= 796 && Math.abs(p.ball.y - p.p2Y) <= p.paddleH / 2 + 8) {
        const offset = (p.ball.y - p.p2Y) / (p.paddleH / 2);
        p.ball.vx = -Math.min(540, Math.abs(p.ball.vx) * 1.06);
        p.ball.vy = offset * 280;
        return 'hit';
      }

      // 得分判定
      if (p.ball.x < 12) {
        p.p2Score += 1;
        this._servePingPong(-1);
        return 'point';
      }
      if (p.ball.x > 828) {
        p.p1Score += 1;
        if (p.p1Score > this.saveData.pingPongBest) this.saveData.pingPongBest = p.p1Score;
        this._servePingPong(1);
        return 'point';
      }
      return null;
    }

    _servePingPong(dir) {
      const p = this.pingpong;
      if (p.p1Score >= p.winScore || p.p2Score >= p.winScore) {
        p.winner = p.p1Score >= p.winScore ? 'p1' : 'p2';
        p.lastResult = `🏆 ${p.winner === 'p1' ? '蓝方 P1' : '橙方 P2'} 赢得乒乓球冠军 (${p.p1Score}:${p.p2Score})！`;
        this.awardMedal('pingpong');
      } else {
        p.ball = { x: 420, y: 210, vx: dir * 290, vy: (this.rng() - 0.5) * 180, r: 10 };
      }
    }

    // 4. 知识接力赛（双人独立年级题库互不干扰）
    _drawRelayQuestion(packId) {
      if (Questions && typeof Questions.pickQuestion === 'function') {
        const subjects = ['math', 'chinese', 'english', 'science'];
        const subj = subjects[Math.floor(this.rng() * subjects.length)];
        const q = Questions.pickQuestion(subj, { enabledPacks: [packId || 'grade3-core'], rng: this.rng });
        if (q) return q;
      }
      const a = 5 + Math.floor(this.rng() * 15);
      const b = 3 + Math.floor(this.rng() * 12);
      return {
        id: `relay-${Date.now()}-${a}-${b}`,
        subject: 'math',
        tag: '接力速算',
        prompt: `${a} + ${b} = ?`,
        options: [String(a + b), String(a + b + 2), String(a + b - 1), String(a + b + 4)],
        answer: 0
      };
    }

    resetRelay(p1Pack = 'grade3-core', p2Pack = 'grade5-advance') {
      this.relay = {
        p1: { dist: 0, packId: p1Pack, streak: 0, question: this._drawRelayQuestion(p1Pack) },
        p2: { dist: 0, packId: p2Pack, streak: 0, question: this._drawRelayQuestion(p2Pack) },
        targetDist: 400,
        winner: null
      };
      return this.relay;
    }

    answerRelay(player, optIndex) {
      const r = this.relay;
      if (!r || r.winner) return { ok: false };
      const side = player === 'p2' ? r.p2 : r.p1;
      const q = side.question;
      const isCorrect = Number(optIndex) === Number(q.answer);
      if (player === 'p1' && Profile && this.storage) {
        Profile.recordAnswer(this.storage, { question: q, isCorrect, game: 'sports-meet' });
      }
      if (isCorrect) {
        side.streak += 1;
        side.dist = Math.min(r.targetDist, side.dist + 50 + Math.min(30, side.streak * 10));
      } else {
        side.streak = 0;
      }
      if (side.dist >= r.targetDist) {
        r.winner = player;
        if (player === 'p1') this.saveData.relayBest += 1;
        this.awardMedal('relay');
      } else {
        side.question = this._drawRelayQuestion(side.packId);
      }
      return { ok: true, isCorrect, dist: side.dist, winner: r.winner };
    }
  }

  return { SAVE_KEY, SportsMeetEngine };
});
