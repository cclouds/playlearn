/* PlayLearn V5.7 · 音乐启蒙学院引擎（纯 Web Audio 合成单音 / 虚拟钢琴 / 节奏训练 / 听音辨音 / 自由创作回放保存） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Profile = require('../../shared/profile.js');
    module.exports = factory(Profile);
  } else {
    const api = factory(root.PlayLearnProfile);
    root.MusicAcademyEngine = api.MusicAcademyEngine;
    root.MusicAcademyData = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Profile) {
  const SAVE_KEY = 'playlearn-music-academy-v1';

  // 12 平均律标准频率（纯数学计算，零外部音频与受保护音乐）
  const PIANO_KEYS = [
    { note: 'C4', solfege: '1 Do', freq: 261.63, black: false, key: 'a' },
    { note: 'C#4', solfege: '#1', freq: 277.18, black: true, key: 'w' },
    { note: 'D4', solfege: '2 Re', freq: 293.66, black: false, key: 's' },
    { note: 'D#4', solfege: '#2', freq: 311.13, black: true, key: 'e' },
    { note: 'E4', solfege: '3 Mi', freq: 329.63, black: false, key: 'd' },
    { note: 'F4', solfege: '4 Fa', freq: 349.23, black: false, key: 'f' },
    { note: 'F#4', solfege: '#4', freq: 369.99, black: true, key: 't' },
    { note: 'G4', solfege: '5 Sol', freq: 392.00, black: false, key: 'g' },
    { note: 'G#4', solfege: '#5', freq: 415.30, black: true, key: 'y' },
    { note: 'A4', solfege: '6 La', freq: 440.00, black: false, key: 'h' },
    { note: 'A#4', solfege: '#6', freq: 466.16, black: true, key: 'u' },
    { note: 'B4', solfege: '7 Si', freq: 493.88, black: false, key: 'j' },
    { note: 'C5', solfege: '1̇ Do', freq: 523.25, black: false, key: 'k' },
    { note: 'C#5', solfege: '#1̇', freq: 554.37, black: true, key: 'o' },
    { note: 'D5', solfege: '2̇ Re', freq: 587.33, black: false, key: 'l' },
    { note: 'E5', solfege: '3̇ Mi', freq: 659.25, black: false, key: ';' }
  ];

  const WHITE_SCALE = PIANO_KEYS.filter(k => !k.black).slice(0, 8); // C4..C5

  const RHYTHM_PATTERNS = [
    { id: 'rhy-steady', name: '四分音符稳拍练习', bpm: 92, beats: [1, 1, 1, 1], desc: '跟着节拍灯，在 1-2-3-4 每一拍稳稳敲击！' },
    { id: 'rhy-rest', name: '休止符停顿练习', bpm: 96, beats: [1, 1, 0, 1], desc: '第 3 拍是休止符（安静不敲），第 1、2、4 拍敲击！' },
    { id: 'rhy-march', name: '强弱交替节拍练习', bpm: 100, beats: [1, 0, 1, 0, 1, 1, 1, 0], desc: '8 步基础律动，只在亮起拍点敲击！' },
    { id: 'rhy-sync', name: '趣味切分入门练习', bpm: 96, beats: [1, 0, 1, 1, 0, 1, 1, 0], desc: '感受轻快的前后切分节奏！' }
  ];

  function createEmptySave() {
    return {
      version: 1,
      earCorrect: 0,
      earTotal: 0,
      rhythmCleared: {},
      compositions: []
    };
  }

  class MusicAcademyEngine {
    constructor(storage, options) {
      this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      this.rng = (options && options.rng) || Math.random;
      this.saveData = this.load();
      this.currentEarQuiz = null;
    }

    getScopedKey() {
      return Profile.getScopedStorageKey(this.storage, SAVE_KEY);
    }

    load() {
      if (!this.storage || typeof this.storage.getItem !== 'function') return createEmptySave();
      try {
        const raw = JSON.parse(this.storage.getItem(this.getScopedKey()) || 'null');
        if (!raw || typeof raw !== 'object') return createEmptySave();
        return {
          version: 1,
          earCorrect: Number(raw.earCorrect) || 0,
          earTotal: Number(raw.earTotal) || 0,
          rhythmCleared: raw.rhythmCleared && typeof raw.rhythmCleared === 'object' ? Object.assign({}, raw.rhythmCleared) : {},
          compositions: Array.isArray(raw.compositions) ? raw.compositions.slice(0, 16) : []
        };
      } catch (_) {
        return createEmptySave();
      }
    }

    save() {
      if (!this.storage || typeof this.storage.setItem !== 'function') return false;
      try {
        this.storage.setItem(this.getScopedKey(), JSON.stringify(this.saveData));
        return true;
      } catch (_) {
        return false;
      }
    }

    drawEarQuiz(mode) {
      const m = mode === 'direction' ? 'direction' : 'note';
      if (m === 'direction') {
        const i1 = Math.floor(this.rng() * WHITE_SCALE.length);
        const i2 = Math.floor(this.rng() * WHITE_SCALE.length);
        const n1 = WHITE_SCALE[i1];
        const n2 = WHITE_SCALE[i2];
        const answer = i2 > i1 ? 0 : (i2 < i1 ? 1 : 2);
        this.currentEarQuiz = {
          mode: 'direction',
          notes: [n1, n2],
          prompt: '仔细听先后弹响的两个音，第二个音比第一个音高还是低？',
          options: ['变高了 ↗', '变低了 ↘', '一样高 ➡'],
          answer
        };
      } else {
        const idx = Math.floor(this.rng() * WHITE_SCALE.length);
        const target = WHITE_SCALE[idx];
        const choices = new Set([idx]);
        let guard = 0;
        while (choices.size < 4 && guard < 24) {
          guard += 1;
          choices.add(Math.floor(this.rng() * WHITE_SCALE.length));
        }
        for (let i = 0; i < WHITE_SCALE.length && choices.size < 4; i++) {
          choices.add((idx + i + 1) % WHITE_SCALE.length);
        }
        const sorted = Array.from(choices).sort((a, b) => a - b);
        this.currentEarQuiz = {
          mode: 'note',
          notes: [target],
          prompt: '点击「🔊 播放示例音」，听出这是哪个基础音符？',
          options: sorted.map(i => `${WHITE_SCALE[i].note} (${WHITE_SCALE[i].solfege})`),
          answer: sorted.indexOf(idx),
          targetNote: target
        };
      }
      return this.currentEarQuiz;
    }

    answerEarQuiz(choiceIdx) {
      const q = this.currentEarQuiz;
      if (!q) return { ok: false, error: '当前没有听音题' };
      const correct = Number(choiceIdx) === q.answer;
      this.saveData.earTotal += 1;
      if (correct) this.saveData.earCorrect += 1;
      this.save();

      Profile.recordAnswer(this.storage, {
        game: 'music-academy',
        question: {
          id: `music-ear-${Date.now()}`,
          subject: 'science',
          tag: '听音辨音',
          prompt: q.prompt,
          options: q.options,
          answer: q.answer
        },
        isCorrect: correct,
        isFirstAttempt: true
      });
      if (correct) Profile.grantIslandCoins(this.storage, 5);
      const ansText = q.options[q.answer];
      this.currentEarQuiz = null;
      return { ok: true, correct, correctText: ansText, earCorrect: this.saveData.earCorrect };
    }

    completeRhythmExercise(patternId, accuracyPct) {
      const pat = RHYTHM_PATTERNS.find(p => p.id === patternId);
      if (!pat) return { ok: false, error: '未知节奏练习' };
      const acc = Math.max(0, Math.min(100, Math.round(Number(accuracyPct) || 0)));
      const passed = acc >= 60;
      let reward = null;
      if (passed) {
        const prev = this.saveData.rhythmCleared[patternId];
        this.saveData.rhythmCleared[patternId] = {
          bestAcc: Math.max(prev ? (prev.bestAcc || 0) : 0, acc),
          clearedAt: Date.now()
        };
        this.save();
        reward = Profile.grantRewardOnce(this.storage, `music-rhythm:${patternId}`, {
          coins: 15,
          xp: 25,
          stars: 1
        });
      }
      return { ok: true, passed, accuracy: acc, reward };
    }

    saveComposition({ id, title, bpm, wave, notes }) {
      const cleanTitle = String(title || '').trim().slice(0, 20) || `我的原创旋律 #${this.saveData.compositions.length + 1}`;
      const cleanNotes = Array.isArray(notes) ? notes.filter(n => n && typeof n.freq === 'number').slice(0, 64) : [];
      if (cleanNotes.length === 0) return { ok: false, error: '请先弹奏或点亮至少 1 个音符再保存！' };
      const comp = {
        id: id || ('song-' + Date.now() + '-' + Math.floor(this.rng() * 1000)),
        title: cleanTitle,
        bpm: Math.max(60, Math.min(180, Math.round(Number(bpm) || 100))),
        wave: ['triangle', 'sine', 'square'].includes(wave) ? wave : 'triangle',
        notes: cleanNotes,
        updatedAt: Date.now()
      };
      const idx = this.saveData.compositions.findIndex(c => c.id === comp.id);
      if (idx >= 0) this.saveData.compositions[idx] = comp;
      else this.saveData.compositions.unshift(comp);
      if (this.saveData.compositions.length > 16) this.saveData.compositions.pop();
      this.save();

      const reward = Profile.grantRewardOnce(this.storage, `music-song:${comp.id}`, {
        coins: 18,
        xp: 30,
        stars: 1
      });
      return { ok: true, composition: comp, reward };
    }

    deleteComposition(songId) {
      const before = this.saveData.compositions.length;
      this.saveData.compositions = this.saveData.compositions.filter(c => c.id !== songId);
      this.save();
      return this.saveData.compositions.length < before;
    }
  }

  return {
    SAVE_KEY,
    PIANO_KEYS,
    WHITE_SCALE,
    RHYTHM_PATTERNS,
    MusicAcademyEngine
  };
});
