/* PlayLearn V4.6 · 家庭联机对战客户端引擎（扫码组队 / 多人抢答 / 合作打Boss / SSE 实时同步） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    root.FamilyOnlineClient = factory(root.PlayLearnProfile).FamilyOnlineClient;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-family-online-v1';

  class FamilyOnlineClient {
    constructor(opts) {
      const o = opts || {};
      this.storage = o.storage !== undefined ? o.storage : (typeof localStorage !== 'undefined' ? localStorage : null);
      this.fetchImpl = o.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
      this.serverUrl = String(o.serverUrl || '').trim().replace(/\/+$/, '');
      this.roomCode = '';
      this.playerId = '';
      this.room = null;
      this.eventSource = null;
      this.onUpdate = typeof o.onUpdate === 'function' ? o.onUpdate : () => {};
      this.record = this.loadRecord();
    }

    getStorageKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    loadRecord() {
      const fallback = { matches: 0, wins: 0, coopClears: 0 };
      if (!this.storage || typeof this.storage.getItem !== 'function') return fallback;
      try {
        const raw = JSON.parse(this.storage.getItem(this.getStorageKey()) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            matches: Math.max(0, Number(raw.matches) || 0),
            wins: Math.max(0, Number(raw.wins) || 0),
            coopClears: Math.max(0, Number(raw.coopClears) || 0)
          };
        }
      } catch (_) {}
      return fallback;
    }

    saveRecord() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getStorageKey(), JSON.stringify(this.record));
        return true;
      } catch (_) {
        return false;
      }
    }

    setServerUrl(url) {
      this.serverUrl = String(url || '').trim().replace(/\/+$/, '');
    }

    buildJoinUrl(pageOriginAndPath) {
      const base = pageOriginAndPath || (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'http://127.0.0.1:8790/games/family-online/');
      const u = new URL(base);
      if (this.serverUrl) u.searchParams.set('server', this.serverUrl);
      if (this.roomCode) u.searchParams.set('room', this.roomCode);
      return u.toString();
    }

    async checkServer() {
      if (!this.serverUrl) return { ok: false, error: '请先填写家庭联机服务地址（如 http://127.0.0.1:8790）' };
      try {
        const resp = await this.fetchImpl(`${this.serverUrl}/api/health`);
        const json = await resp.json();
        return { ok: resp.ok && Boolean(json.ok), info: json };
      } catch (err) {
        return { ok: false, error: `联机服务不可达：${err && err.message ? err.message : String(err)}` };
      }
    }

    async createRoom({ playerName, avatar = '🧢', mode = 'buzzer', subject = 'all', role = 'child' } = {}) {
      if (!this.serverUrl) return { ok: false, error: '请先填写家庭联机服务地址' };
      try {
        const resp = await this.fetchImpl(`${this.serverUrl}/api/rooms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerName, avatar, mode, subject, role })
        });
        const json = await resp.json();
        if (!resp.ok || !json.ok) return { ok: false, error: json.error || `HTTP ${resp.status}` };
        this.roomCode = json.roomCode;
        this.playerId = json.playerId;
        this.room = json.room;
        this.connectEvents();
        this.onUpdate(this.room);
        return { ok: true, roomCode: this.roomCode, playerId: this.playerId, room: this.room };
      } catch (err) {
        return { ok: false, error: `创建房间失败：${err && err.message ? err.message : String(err)}` };
      }
    }

    async joinRoom({ roomCode, playerName, avatar = '🐼', role = 'parent' } = {}) {
      if (!this.serverUrl) return { ok: false, error: '请先填写家庭联机服务地址' };
      const code = String(roomCode || '').trim().toUpperCase();
      if (!code) return { ok: false, error: '请输入 6 位房间码或扫描二维码' };
      try {
        const resp = await this.fetchImpl(`${this.serverUrl}/api/rooms/${encodeURIComponent(code)}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerName, avatar, role })
        });
        const json = await resp.json();
        if (!resp.ok || !json.ok) return { ok: false, error: json.error || `HTTP ${resp.status}` };
        this.roomCode = json.roomCode;
        this.playerId = json.playerId;
        this.room = json.room;
        this.connectEvents();
        this.onUpdate(this.room);
        return { ok: true, roomCode: this.roomCode, playerId: this.playerId, room: this.room };
      } catch (err) {
        return { ok: false, error: `加入房间失败：${err && err.message ? err.message : String(err)}` };
      }
    }

    async startMatch(rounds = 5) {
      if (!this.roomCode) return { ok: false, error: '尚未加入房间' };
      const resp = await this.fetchImpl(`${this.serverUrl}/api/rooms/${encodeURIComponent(this.roomCode)}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rounds })
      });
      const json = await resp.json();
      if (resp.ok && json.ok) {
        this.room = json.room;
        this.onUpdate(this.room);
      }
      return json;
    }

    async submitAnswer(optionIndex) {
      if (!this.roomCode || !this.playerId) return { ok: false, error: '尚未加入房间' };
      const resp = await this.fetchImpl(`${this.serverUrl}/api/rooms/${encodeURIComponent(this.roomCode)}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerId, optionIndex })
      });
      const json = await resp.json();
      if (resp.ok && json.ok) {
        this.room = json.room;
        if (this.room.status === 'finished') this.recordFinish(this.room);
        this.onUpdate(this.room);
      }
      return json;
    }

    async nextRound() {
      if (!this.roomCode) return { ok: false, error: '尚未加入房间' };
      const resp = await this.fetchImpl(`${this.serverUrl}/api/rooms/${encodeURIComponent(this.roomCode)}/next`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const json = await resp.json();
      if (resp.ok && json.ok) {
        this.room = json.room;
        if (this.room.status === 'finished') this.recordFinish(this.room);
        this.onUpdate(this.room);
      }
      return json;
    }

    async refreshState() {
      if (!this.roomCode || !this.serverUrl) return null;
      const resp = await this.fetchImpl(`${this.serverUrl}/api/rooms/${encodeURIComponent(this.roomCode)}/state`);
      const json = await resp.json();
      if (resp.ok && json.ok) {
        this.room = json.room;
        this.onUpdate(this.room);
        return this.room;
      }
      return null;
    }

    async fetchFamilyQuests() {
      if (!this.serverUrl) return { ok: false, error: '未配置服务地址' };
      const qs = this.roomCode ? `?room=${encodeURIComponent(this.roomCode)}` : '';
      const resp = await this.fetchImpl(`${this.serverUrl}/api/family/quests${qs}`);
      return resp.json();
    }

    async contributeFamilyQuest(questId, memberName, delta = 1) {
      if (!this.serverUrl) return { ok: false, error: '未配置服务地址' };
      const resp = await this.fetchImpl(`${this.serverUrl}/api/family/quests/contribute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: this.roomCode, questId, memberName, delta })
      });
      return resp.json();
    }

    async claimFamilyQuest(questId) {
      if (!this.serverUrl) return { ok: false, error: '未配置服务地址' };
      const resp = await this.fetchImpl(`${this.serverUrl}/api/family/quests/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: this.roomCode, questId })
      });
      const json = await resp.json();
      if (resp.ok && json.ok && json.rewardCoins) {
        Profile.grantIslandCoins(this.storage, json.rewardCoins, `lan-fquest:${this.roomCode}:${questId}`);
      }
      return json;
    }

    recordFinish(room) {
      if (this._recordedRoomTs === room.updatedAt) return;
      this._recordedRoomTs = room.updatedAt;
      this.record.matches += 1;
      if (room.mode === 'coop' && room.bossHp <= 0) this.record.coopClears += 1;
      const sorted = (room.players || []).slice().sort((a, b) => b.score - a.score);
      if (sorted[0] && sorted[0].id === this.playerId) this.record.wins += 1;
      this.saveRecord();
    }

    connectEvents() {
      this.disconnect();
      if (typeof EventSource !== 'function' || !this.serverUrl || !this.roomCode) return;
      try {
        const es = new EventSource(`${this.serverUrl}/api/rooms/${encodeURIComponent(this.roomCode)}/events`);
        es.addEventListener('room_update', ev => {
          try {
            this.room = JSON.parse(ev.data);
            if (this.room.status === 'finished') this.recordFinish(this.room);
            this.onUpdate(this.room);
          } catch (_) {}
        });
        this.eventSource = es;
      } catch (_) {}
    }

    disconnect() {
      if (this.eventSource) {
        try { this.eventSource.close(); } catch (_) {}
        this.eventSource = null;
      }
    }
  }

  return { SAVE_KEY, FamilyOnlineClient };
});
