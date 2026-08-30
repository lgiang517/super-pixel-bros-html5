/* save.js — localStorage 存档：解锁进度 / 每关最高分 / 排行榜 / 音效开关 */
'use strict';
G.Save = (function () {
  const KEY = 'mario_save_v1';
  let data = null;

  function def() {
    return {
      unlocked: 1,          // 已解锁到第几关（1 起）
      best: {},             // best['1-1'] = { score, coins, time }
      rank: [],             // 排行榜：[{score, coins, date}]
      sound: true
    };
  }
  function load() {
    if (data) return data;
    try {
      const raw = localStorage.getItem(KEY);
      data = raw ? Object.assign(def(), JSON.parse(raw)) : def();
    } catch (e) { data = def(); }
    /* 迁移：旧版 6/8 关存档 → 新版 20 关（老玩家直接解锁全部） */
    if (data.unlocked >= 6 && data.unlocked < 20) data.unlocked = 20;
    return data;
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  return {
    load: load,
    /* 解锁第 idx 关（1 起） */
    unlockLevel: function (idx) {
      const d = load();
      if (idx > d.unlocked) { d.unlocked = idx; persist(); }
    },
    get unlocked() { return load().unlocked; },
    /* 记录某关成绩（取更优） */
    recordLevel: function (levelId, score, coins, time) {
      const d = load();
      const b = d.best[levelId];
      if (!b || score > b.score) {
        d.best[levelId] = { score: score, coins: coins, time: time };
        persist();
      }
    },
    bestOf: function (levelId) { return load().best[levelId] || null; },
    /* 排行榜取前 5 */
    addRank: function (score, coins) {
      if (score <= 0) return;
      const d = load();
      d.rank.push({ score: score, coins: coins, date: new Date().toLocaleDateString() });
      d.rank.sort(function (a, b) { return b.score - a.score; });
      d.rank = d.rank.slice(0, 5);
      persist();
    },
    get rank() { return load().rank; },
    setSound: function (on) { load().sound = on; persist(); G.Audio.setMute(!on); },
    get sound() { return load().sound; }
  };
})();
