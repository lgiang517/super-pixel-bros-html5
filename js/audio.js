/* audio.js — Web Audio 程序合成：8-bit 音效 + 原创芯片 BGM（无音频文件） */
'use strict';
G.Audio = (function () {
  let ctx = null, master = null, sfxGain = null, musGain = null;
  let muted = false;
  let songName = null, schedTimer = null, stepIdx = 0, nextTime = 0;
  let noiseBuf = null;

  /* ---------- 基础 ---------- */
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    musGain = ctx.createGain(); musGain.gain.value = 0.42; musGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function unlock() {
    if (ensure() && songName && !schedTimer) startScheduler();
  }
  function setMute(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 1;
  }
  const NOTE_FREQ = (function () {
    const names = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
    const cache = {};
    return function (n) {
      if (cache[n]) return cache[n];
      const m = /^([A-G]#?)(\d)$/.exec(n);
      if (!m) return 440;
      const semis = names[m[1]] + (parseInt(m[2], 10) + 1) * 12;
      const f = 440 * Math.pow(2, (semis - 69) / 12);
      cache[n] = f;
      return f;
    };
  })();

  /* 单音：type 波形，freq 频率，when 开始时间，dur 秒，vol 音量 */
  function tone(type, freq, when, dur, vol, dest, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, when);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(when); o.stop(when + dur + 0.02);
  }
  function noise(when, dur, vol, hp) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    let node = s;
    if (hp) {
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
      s.connect(f); node = f;
    }
    node.connect(g); g.connect(sfxGain);
    s.start(when); s.stop(when + dur + 0.02);
  }

  /* ---------- 音效 ---------- */
  const SFX = {
    jump:    function () { tone('square', 240, ctx.currentTime, 0.16, 0.22, null, 640); },
    coin:    function () { const t = ctx.currentTime; tone('square', 988, t, 0.07, 0.2); tone('square', 1319, t + 0.07, 0.24, 0.2); },
    stomp:   function () { tone('square', 340, ctx.currentTime, 0.1, 0.25, null, 90); noise(ctx.currentTime, 0.08, 0.12, 800); },
    kick:    function () { tone('square', 480, ctx.currentTime, 0.09, 0.22, null, 140); },
    bump:    function () { tone('triangle', 130, ctx.currentTime, 0.09, 0.3, null, 90); },
    brick:   function () { noise(ctx.currentTime, 0.2, 0.3, 400); tone('square', 200, ctx.currentTime, 0.1, 0.15, null, 60); },
    powerAppear: function () { const t = ctx.currentTime; for (let i = 0; i < 4; i++) tone('square', 300 + i * 180, t + i * 0.045, 0.06, 0.16); },
    powerup: function () { const t = ctx.currentTime; [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone('square', f, t + i * 0.055, 0.07, 0.18); }); },
    oneup:   function () { const t = ctx.currentTime; [660, 784, 1047, 880, 988, 1319].forEach(function (f, i) { tone('square', f, t + i * 0.07, 0.09, 0.18); }); },
    fireball:function () { tone('square', 900, ctx.currentTime, 0.08, 0.16, null, 240); },
    fireSpit:function () { tone('sawtooth', 200, ctx.currentTime, 0.2, 0.12, null, 520); },
    die:     function () { const t = ctx.currentTime; [['E5',0],['C5',.12],['G4',.24],['E4',.36],['G4',.5],['C4',.66]].forEach(function (n) { tone('square', NOTE_FREQ(n[0]), t + n[1], 0.14, 0.2); }); },
    flag:    function () { const t = ctx.currentTime; [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tone('square', f, t + i * 0.08, 0.1, 0.18); }); },
    bossHit: function () { tone('square', 160, ctx.currentTime, 0.15, 0.3, null, 60); noise(ctx.currentTime, 0.1, 0.2, 300); },
    bossDie: function () { const t = ctx.currentTime; for (let i = 0; i < 8; i++) { tone('square', 400 - i * 40, t + i * 0.09, 0.1, 0.2); noise(t + i * 0.09, 0.08, 0.15, 200); } },
    hurt:    function () { tone('square', 400, ctx.currentTime, 0.2, 0.2, null, 120); },
    pause:   function () { const t = ctx.currentTime; tone('square', 880, t, 0.06, 0.15); tone('square', 660, t + 0.08, 0.06, 0.15); },
    select:  function () { tone('square', 720, ctx.currentTime, 0.05, 0.15); },
    confirm: function () { const t = ctx.currentTime; tone('square', 660, t, 0.06, 0.16); tone('square', 990, t + 0.06, 0.1, 0.16); },
    timeWarn:function () { const t = ctx.currentTime; tone('square', 990, t, 0.08, 0.2); tone('square', 990, t + 0.14, 0.08, 0.2); tone('square', 990, t + 0.28, 0.08, 0.2); },
    appear:  function () { tone('square', 200, ctx.currentTime, 0.25, 0.15, null, 800); }
  };
  function sfx(name) {
    if (!ensure()) return;
    if (SFX[name]) SFX[name]();
  }

  /* ---------- BGM（原创旋律） ----------
     曲谱格式：[音名或0(休止), 步数]，1 步 = 16 分音符 */
  function flat(track) {
    const ev = []; let s = 0;
    for (const [n, len] of track) { if (n) ev.push({ s: s, n: n, len: len }); s += len; }
    ev.total = s;
    return ev;
  }
  function buildSong(def) {
    return {
      bpm: def.bpm, loop: def.loop !== false,
      tracks: def.tracks.map(function (t) {
        return { wave: t.wave, vol: t.vol, ev: flat(t.notes) };
      }),
      steps: def.tracks.reduce(function (m, t) { return Math.max(m, flat(t.notes).total); }, 0)
    };
  }
  const SONGS = {};
  function song(bpm, tracks, loop) { return buildSong({ bpm: bpm, tracks: tracks, loop: loop }); }
  const q = 4; // 四分音符 = 4 步
  /* 草原主题：明快大调 */
  SONGS.overworld = song(152, [
    { wave: 'square', vol: 0.13, notes: [
      ['G4',q],['C5',q],['E5',q],['G5',q], ['A5',q],['G5',q],['E5',q],['C5',q],
      ['F5',q],['A5',q],['G5',q],['E5',q], ['D5',q],['E5',q],['C5',8],
      ['E5',q],['G5',q],['C6',q],['G5',q], ['A5',2],[0,2],['A5',2],['G5',2],[0,2],['G5',2],['E5',2],
      ['F5',q],['A5',q],['D5',q],['F5',q], ['E5',q],['D5',q],['C5',8]] },
    { wave: 'triangle', vol: 0.26, notes: [
      ['C3',q],['G3',q],['C3',q],['G3',q], ['A2',q],['E3',q],['A2',q],['E3',q],
      ['F2',q],['C3',q],['F2',q],['C3',q], ['G2',q],['D3',q],['G2',q],['D3',q],
      ['C3',q],['G3',q],['C3',q],['G3',q], ['A2',q],['E3',q],['A2',q],['E3',q],
      ['F2',q],['C3',q],['F2',q],['C3',q], ['C3',q],['G2',q],['C3',8]] },
    { wave: 'square', vol: 0.045, notes: (function () {
      const r = []; for (let i = 0; i < 32; i++) { r.push(['C7', 1]); r.push([0, 3]); } return r; })() }
  ]);
  /* 地下主题：稀疏小调 */
  SONGS.underground = song(112, [
    { wave: 'square', vol: 0.11, notes: [
      ['A4',2],[0,2],['C5',2],[0,2],['E5',2],[0,2],[0,4],
      ['D5',2],['C5',2],['B4',2],[0,2],[0,8],
      ['A4',2],[0,2],['C5',2],[0,2],['B4',2],[0,2],['G4',2],[0,2],
      ['E4',4],[0,12]] },
    { wave: 'triangle', vol: 0.24, notes: [
      ['A2',8],[0,8],['F2',8],[0,8],['E2',8],[0,8],['G2',8],[0,8]] }
  ]);
  /* 城堡主题：紧张低音 */
  SONGS.castle = song(140, [
    { wave: 'square', vol: 0.09, notes: [
      ['B4',2],[0,6],['C5',2],[0,6],['B4',2],[0,6],['G4',2],[0,6],
      ['A4',2],[0,6],['B4',2],[0,6],['D5',2],[0,6],['B4',2],[0,6]] },
    { wave: 'triangle', vol: 0.24, notes: (function () {
      const b = ['E2','E2','E3','E2','F2','F2','F3','F2','E2','E2','E3','E2','D2','D2','D3','D2'];
      const r = []; for (let v = 0; v < 4; v++) b.forEach(function (n) { r.push([n, 2]); }); return r; })() }
  ]);
  /* Boss 战：急促 */
  SONGS.boss = song(172, [
    { wave: 'square', vol: 0.12, notes: (function () {
      const r = [];
      for (let v = 0; v < 2; v++) {
        r.push(['A4',1],[0,1],['A4',1],[0,1],['C5',2],[0,2],['A4',1],[0,1],['A4',1],[0,1],['E5',2],[0,2],
               ['F5',1],[0,1],['F5',1],[0,1],['E5',2],[0,2],['D5',1],[0,1],['C5',1],[0,1],['B4',2],[0,2]);
      }
      return r; })() },
    { wave: 'triangle', vol: 0.24, notes: (function () {
      const b = ['A2','A2','A3','A2','A2','A2','G2','G2','F2','F2','F3','F2','F2','F2','E2','E2'];
      const r = []; for (let v = 0; v < 4; v++) b.forEach(function (n) { r.push([n, 2]); }); return r; })() }
  ]);
  /* 无敌星：快速循环 */
  SONGS.star = song(200, [
    { wave: 'square', vol: 0.12, notes: (function () {
      const m = [['C5',1],['E5',1],['G5',1],['E5',1],['D5',1],['F5',1],['A5',1],['F5',1]];
      const r = []; for (let v = 0; v < 4; v++) m.forEach(function (n) { r.push(n); }); return r; })() },
    { wave: 'triangle', vol: 0.22, notes: (function () {
      const r = []; for (let v = 0; v < 8; v++) r.push(['C3', 2], ['G3', 2]); return r; })() }
  ]);
  /* 通关小调（不循环） */
  SONGS.win = song(140, [
    { wave: 'square', vol: 0.14, notes: [['C5',2],['D5',2],['E5',2],['G5',4],['E5',2],['G5',8]] },
    { wave: 'triangle', vol: 0.24, notes: [['C3',4],['G3',4],['C3',4],['G3',4],['C3',4],[0,4]] }
  ], false);
  /* 死亡音效曲（不循环） */
  SONGS.die = song(120, [
    { wave: 'square', vol: 0.15, notes: [['E5',2],['C5',2],['G4',2],['E4',2],['G4',2],['C4',8]] },
    { wave: 'triangle', vol: 0.2, notes: [[0,10],['C3',4],['C2',4]] }
  ], false);

  /* ---------- 调度器 ---------- */
  function startScheduler() {
    stopScheduler();
    const s = SONGS[songName];
    if (!s) return;
    stepIdx = 0; nextTime = ctx.currentTime + 0.06;
    schedTimer = setInterval(function () {
      if (!ctx) return;
      const stepDur = 60 / s.bpm / 4;
      while (nextTime < ctx.currentTime + 0.14) {
        for (const t of s.tracks) {
          const tl = t.ev.total;
          const local = stepIdx % tl;
          for (const e of t.ev) {
            if (e.s === local) {
              const when = nextTime + (stepIdx - local) * 0; // 对齐
              tone(t.wave, NOTE_FREQ(e.n), when, e.len * stepDur * 0.92, t.vol, musGain);
              break;
            }
          }
        }
        stepIdx++;
        nextTime += stepDur;
        if (!s.loop && stepIdx * stepDur > 0 && stepIdx >= Math.max.apply(null, s.tracks.map(function (t) { return t.ev.total; }))) {
          setTimeout(function () { stopScheduler(); }, 300);
          break;
        }
      }
    }, 30);
  }
  function stopScheduler() {
    if (schedTimer) { clearInterval(schedTimer); schedTimer = null; }
  }
  function setSong(name) {
    if (songName === name) return;
    songName = name;
    if (ensure() && !muted) startScheduler();
    else if (ctx) startScheduler();
  }
  function stopSong() { songName = null; stopScheduler(); }

  return {
    unlock: unlock, sfx: sfx, setSong: setSong, stopSong: stopSong,
    setMute: setMute, ensure: ensure,
    get muted() { return muted; }
  };
})();
