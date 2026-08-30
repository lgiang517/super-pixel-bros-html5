/* main.js — 启动、画布缩放、场景状态机、固定步长游戏循环 */
'use strict';
G.App = (function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let state = 'title';      // title/select/intro/play/pause/clear/gameover/final/help
  let stateT = 0;
  let frame = 0;
  let game = null;          // 本次闯关运行数据
  let world = null;
  let levelIdx = 0;
  let selectIdx = 0;
  let titleMenu = null, pauseMenu = null;
  let tally = null;
  let finalStats = null;
  let helpFrom = 'title';

  const THEME_SONG = { overworld: 'overworld', snow: 'overworld', underground: 'underground', castle: 'castle', volcano: 'castle' };

  /* ---------- 运行数据 ---------- */
  function newGame() {
    game = {
      score: 0, coins: 0, lives: G.LIVES_START,
      levelId: function () { return G.LEVEL_LIST[levelIdx].id; },
      addScore: function (n) { this.score += n; },
      addCoin: function () {
        this.coins++;
        if (this.coins >= G.COINS_FOR_1UP) {
          this.coins -= G.COINS_FOR_1UP;
          this.addLife();
        }
      },
      addLife: function () { this.lives++; G.Audio.sfx('oneup'); },
      onBossStart: function () {},
      onBossDown: function () {},
      onFlag: function () {}
    };
  }

  /* ---------- 场景切换 ---------- */
  function setState(s) {
    state = s;
    stateT = 0;
    if (window.DEBUG_TRACE) document.title = 'ST:' + s;
    if (s === 'title') {
      titleMenu = new G.UI.Menu(
        ['开始游戏', '操作说明', '音效：' + (G.Save.sound ? '开' : '关')],
        G.VW / 2, 168, { center: true, lineH: 20, size: 14 });
      G.Audio.setSong('overworld');
    } else if (s === 'select') {
      selectIdx = Math.min(G.Save.unlocked - 1, G.LEVEL_LIST.length - 1);
      G.Audio.setSong('underground');
    } else if (s === 'pause') {
      pauseMenu = new G.UI.Menu(
        ['继续游戏', '重玩本关', '返回选关', '音效：' + (G.Save.sound ? '开' : '关')],
        G.VW / 2, 136, { center: true, lineH: 20, size: 13 });
    } else if (s === 'clear') {
      const bonus = world.time * G.PT.TIME_UNIT;
      tally = { bonus: bonus, shown: 0, applied: 0, done: false, t: 0 };
      G.Audio.stopSong();
      G.Audio.setSong('win');
      G.Save.recordLevel(G.LEVEL_LIST[levelIdx].id, game.score + bonus, game.coins, world.time);
      G.Save.unlockLevel(levelIdx + 2);
    } else if (s === 'gameover') {
      G.Save.addRank(game.score, game.coins);
      G.Audio.stopSong();
    } else if (s === 'final') {
      G.Save.addRank(game.score, game.coins);
      finalStats = { fireworks: [], spawnT: 0 };
      G.Audio.stopSong();
      G.Audio.setSong('win');
    }
  }

  function startLevel() {
    world = new G.World(G.parseLevel(levelIdx), game);
    G.Render.prepare(world);
    G.Audio.stopSong();
    state = 'intro'; stateT = 0;
  }
  function startRun(idx) {
    newGame();
    levelIdx = idx;
    startLevel();
  }

  /* ---------- 输入辅助 ---------- */
  function toggleSound() {
    G.Save.setSound(!G.Save.sound);
    if (state === 'title' && titleMenu) titleMenu.items[2] = '音效：' + (G.Save.sound ? '开' : '关');
    if (state === 'pause' && pauseMenu) pauseMenu.items[3] = '音效：' + (G.Save.sound ? '开' : '关');
  }
  function anyPressed() {
    const P = G.Input.pressed;
    return P.confirm || P.back || P.jump || P.fire || P.left || P.right || P.up || P.down || P.pause;
  }

  /* ---------- 每帧更新 ---------- */
  function update() {
    stateT++;
    const P = G.Input.pressed;

    if (P.mute) toggleSound();

    switch (state) {
      case 'title': {
        const sel = titleMenu.update();
        if (sel === 0) setState('select');
        else if (sel === 1) { helpFrom = 'title'; setState('help'); }
        else if (sel === 2) toggleSound();
        break;
      }
      case 'select': {
        if (P.back) { setState('title'); break; }
        const cols = 4, n = G.LEVEL_LIST.length;
        let moved = false;
        if (P.left && selectIdx % cols > 0) { selectIdx--; moved = true; }
        if (P.right && selectIdx % cols < cols - 1 && selectIdx + 1 < n) { selectIdx++; moved = true; }
        if (P.up && selectIdx - cols >= 0) { selectIdx -= cols; moved = true; }
        if (P.down && selectIdx + cols < n) { selectIdx += cols; moved = true; }
        if (moved) G.Audio.sfx('select');
        if (P.confirm) {
          if (selectIdx < G.Save.unlocked) { G.Audio.sfx('confirm'); startRun(selectIdx); }
          else G.Audio.sfx('bump');
        }
        break;
      }
      case 'help': {
        if (stateT > 10 && (anyPressed() || P.pause2)) setState(helpFrom);
        break;
      }
      case 'intro': {
        if (stateT > 100) {
          state = 'play'; stateT = 0;
        }
        break;
      }
      case 'play': {
        if (P.pause2) { setState('pause'); G.Audio.sfx('pause'); break; }
        world.update();
        /* BGM 管理 */
        if (world.player.state !== 'dying') {
          const want = world.bossFight ? 'boss'
            : (world.player.starT > 0 ? 'star' : THEME_SONG[world.map.themeName]);
          G.Audio.setSong(want);
        }
        /* 死亡结算 */
        if (world.player.state === 'dying' && world.player.stateT > 130) {
          game.lives--;
          if (game.lives <= 0) setState('gameover');
          else startLevel();
          break;
        }
        /* 通关结算（旗杆滑旗 或 Boss 击败） */
        const flagClear = world.player.state === 'clear-walk' && world.player.stateT > 100;
        const bossClear = world.bossVictory && world.bossVictoryT > 150;
        if (world.flagDone && (flagClear || bossClear)) {
          setState('clear');
          break;
        }
        break;
      }
      case 'pause': {
        if (P.pause2 || P.back) { state = 'play'; stateT = 0; break; }
        const sel = pauseMenu.update();
        if (sel === 0) { state = 'play'; stateT = 0; }
        else if (sel === 1) startLevel();
        else if (sel === 2) setState('select');
        else if (sel === 3) toggleSound();
        break;
      }
      case 'clear': {
        tally.t++;
        if (!tally.done) {
          /* 时间奖励逐步计入 */
          if (tally.t % 2 === 0) {
            const step = Math.max(1, Math.floor(tally.bonus / 60));
            const add = Math.min(step, tally.bonus - tally.applied);
            tally.applied += add;
            game.score += add;
            if (tally.applied >= tally.bonus) tally.done = true;
          }
          if (tally.shown < world.time) tally.shown = Math.min(world.time, tally.shown + 2);
        } else if (P.confirm || P.jump) {
          if (levelIdx >= G.LEVEL_LIST.length - 1) setState('final');
          else { levelIdx++; startLevel(); }
        }
        break;
      }
      case 'gameover': {
        if (stateT > 240 || (stateT > 60 && (P.confirm || P.jump))) setState("title");
        break;
      }
      case 'final': {
        updateFireworks();
        if (stateT > 90 && (P.confirm || P.jump)) setState("title");
        break;
      }
    }
  }

  /* ---------- 烟花 ---------- */
  function updateFireworks() {
    const F = finalStats;
    F.spawnT--;
    if (F.spawnT <= 0) {
      F.spawnT = 34;
      const colors = ['#ffd800', '#ff4040', '#7cf2ff', '#7ede6a', '#ff9a3c'];
      const fw = { x: 60 + Math.random() * (G.VW - 120), y: 60 + Math.random() * 100, color: colors[Math.floor(Math.random() * colors.length)], life: 60, pts: [] };
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * Math.PI * 2, sp = 1 + Math.random() * 1.6;
        fw.pts.push({ x: fw.x, y: fw.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
      }
      F.fireworks.push(fw);
      G.Audio.sfx('coin');
    }
    for (const fw of F.fireworks) {
      fw.life--;
      for (const pt of fw.pts) { pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.04; }
    }
    F.fireworks = F.fireworks.filter(function (f) { return f.life > 0; });
  }

  /* ---------- 每帧绘制 ---------- */
  function draw() {
    frame++;
    ctx.setTransform(G.Render.scale, 0, 0, G.Render.scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    G.UI.clearHot();
    switch (state) {
      case 'title':
        G.UI.drawTitle(ctx, frame, titleMenu, G.Save.unlocked > 1);
        G.UI.registerMenu(titleMenu);
        break;
      case 'select':
        G.UI.drawSelect(ctx, game, selectIdx);
        break;
      case 'intro':
        G.UI.drawIntro(ctx, game, levelIdx);
        break;
      case 'play':
        G.Render.draw(ctx, world);
        G.UI.drawHUD(ctx, game, world);
        break;
      case 'pause':
        G.Render.draw(ctx, world);
        G.UI.drawHUD(ctx, game, world);
        G.UI.drawPause(ctx, pauseMenu);
        G.UI.registerMenu(pauseMenu);
        break;
      case 'clear':
        G.Render.draw(ctx, world);
        G.UI.drawHUD(ctx, game, world);
        G.UI.drawClear(ctx, game, tally);
        break;
      case 'gameover':
        G.UI.drawGameOver(ctx, game);
        break;
      case 'final':
        G.UI.drawFinal(ctx, frame, game, finalStats);
        break;
      case 'help':
        G.UI.drawHelp(ctx);
        break;
    }
  }

  /* ---------- 画布点击（触屏/鼠标菜单） ---------- */
  canvas.addEventListener('pointerdown', function (e) {
    G.Audio.unlock();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * G.VW / rect.width;
    const y = (e.clientY - rect.top) * G.VH / rect.height;
    if (state === 'help') { setState(helpFrom); return; }
    if (state === 'select') {
      /* 触屏/鼠标点选关卡卡片 */
      const idx = G.UI.hitSelectCard(x, y);
      if (idx >= 0) {
        if (idx === selectIdx && idx < G.Save.unlocked) { G.Audio.sfx('confirm'); G.Input.pressed.confirm = true; }
        else if (idx < G.Save.unlocked) { selectIdx = idx; G.Audio.sfx('select'); }
        else G.Audio.sfx('bump');
      }
      return;
    }
    if (state === 'clear' && tally && tally.done) { G.Input.pressed.confirm = true; return; }
    if (state === 'final' && stateT > 90) { G.Input.pressed.confirm = true; return; }
    if (state === 'gameover' && stateT > 60) { G.Input.pressed.confirm = true; return; }
    const hit = G.UI.handleClick(x, y);
    if (!hit) return;
    /* 菜单点击已选中项 → 触发确认 */
    G.Input.pressed.confirm = true;
  });

  /* ---------- 缩放（像素完美：后备存储=设备像素整数倍，CSS 与设备像素 1:1，全程最近邻零插值） ---------- */
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const availW = window.innerWidth, availH = window.innerHeight;
    const sDev = Math.min(availW * dpr / G.VW, availH * dpr / G.VH);
    let k = Math.max(1, Math.floor(sDev));
    /* 手机小屏：整数倍浪费太多视野时按 ¼ 步进铺满（轻微不均匀换可用性） */
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (sDev >= 1 && 1 - k / sDev > 0.2 && isTouch) {
      k = Math.max(1, Math.floor(sDev * 4) / 4);
    }
    canvas.width = Math.round(G.VW * k);
    canvas.height = Math.round(G.VH * k);
    canvas.style.width = (canvas.width / dpr) + 'px';
    canvas.style.height = (canvas.height / dpr) + 'px';
    G.Render.setScale(k);
  }
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);

  /* ---------- 主循环（固定 60 步/秒；页面不可见 rAF 停摆时用定时器兜底） ---------- */
  let last = 0, acc = 0, lastHandled = 0;
  function loop(ts) {
    if (!last) last = ts;
    let dt = ts - last;
    last = ts;
    if (dt > 100) dt = 100;
    acc += dt;
    const step = 1000 / 60;
    let n = 0;
    try {
      while (acc >= step && n < 4) {
        update();
        G.Input.endFrame();
        acc -= step;
        n++;
      }
      draw();
    } catch (e) {
      if (!window.__errShown) {
        window.__errShown = true;
        document.title = 'ERR ' + e.message + ' @' + (e.stack || '').split('\n')[1];
        console.error(e);
      }
    }
    lastHandled = ts;
  }
  requestAnimationFrame(function frame(ts) {
    requestAnimationFrame(frame);
    if (ts - lastHandled < 8) return;
    loop(ts);
  });
  setInterval(function () {
    const ts = performance.now();
    if (ts - lastHandled >= 200) loop(ts);
  }, 100);

  /* ---------- 启动 ---------- */
  function boot() {
    G.Save.load();
    G.Audio.setMute(!G.Save.sound);
    G.Input.bindTouch();
    bindMobileHelpers();
    resize();
    setState('title');
    requestAnimationFrame(loop);
  }

  /* ---------- 手机辅助：全屏 / 选择屏蔽 / 轻提示 ---------- */
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.display = 'none'; }, 2800);
  }
  function bindMobileHelpers() {
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    /* 全屏按钮（触屏设备显示于右上角，暂停键旁） */
    const fsBtn = document.getElementById('fs-btn');
    if (fsBtn) {
      fsBtn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        G.Audio.unlock();
        const doc = document, root = doc.documentElement;
        const active = doc.fullscreenElement || doc.webkitFullscreenElement;
        if (!active) {
          const req = root.requestFullscreen || root.webkitRequestFullscreen;
          if (req) {
            try {
              const p = req.call(root);
              if (p && p.catch) p.catch(function () {
                toast('此浏览器不支持网页全屏：建议用系统浏览器打开，或"添加到主屏幕"后全屏游玩');
              });
            } catch (err) {
              toast('此浏览器不支持网页全屏：建议用系统浏览器打开，或"添加到主屏幕"后全屏游玩');
            }
          } else {
            toast('此浏览器不支持网页全屏：建议用系统浏览器打开，或"添加到主屏幕"后全屏游玩');
          }
        } else {
          const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
          if (exit) exit.call(doc);
        }
      });
    }
    document.addEventListener('fullscreenchange', resize);
    document.addEventListener('webkitfullscreenchange', resize);
    if (isTouch) {
      /* 屏蔽文本选择（微信长按搜一搜/翻译的触发源）与 iOS 双指缩放 */
      document.addEventListener('selectstart', function (e) { e.preventDefault(); });
      document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
      document.addEventListener('contextmenu', function (e) {
        if (e.target && e.target.closest && e.target.closest('.tbtn, #pause-btn, #fs-btn')) e.preventDefault();
      });
    }
  }
  window.addEventListener('load', boot);

  return {
    get state() { return state; },
    get world() { return world; },
    get game() { return game; },
    debugStart: function (idx) { startRun(idx); },
    /* 测试用：手动推进 n 帧（每帧一次 update + 一次 draw） */
    debugStep: function (n) {
      for (let i = 0; i < (n || 1); i++) {
        update();
        G.Input.endFrame();
      }
      draw();
    }
  };
})();
