/* ui.js — HUD 与全部界面：标题 / 选关 / 过场 / 暂停 / 结算 / 排行 */
'use strict';
G.UI = (function () {

  const CN_FONT = '"Microsoft YaHei", "PingFang SC", sans-serif';

  /* 中文文本（带阴影） */
  function text(ctx, str, x, y, size, color, align, shadow) {
    ctx.font = 'bold ' + size + 'px ' + CN_FONT;
    ctx.textBaseline = 'top';
    ctx.textAlign = align || 'left';
    if (shadow !== false) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillText(str, x + 1, y + 2);
    }
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  }
  /* 居中像素文字 */
  function ptextC(ctx, str, cx, y, color, scale, shadow) {
    const w = G.Sprites.textWidth(str, scale || 1);
    G.Sprites.drawText(ctx, str, Math.round(cx - w / 2), y, color, scale || 1, shadow);
  }
  function textC(ctx, str, cx, y, size, color) {
    text(ctx, str, cx, y, size, color, 'center');
  }

  /* ---------- 菜单组件 ---------- */
  function Menu(items, x, y, opts) {
    this.items = items;
    this.x = x; this.y = y;
    this.lineH = (opts && opts.lineH) || 17;
    this.center = opts && opts.center;
    this.size = (opts && opts.size) || 13;
    this.sel = opts && opts.sel || 0;
    this.rects = [];
    this.locked = (opts && opts.locked) || null;   // function(i) -> bool
  }
  Menu.prototype.update = function () {
    const P = G.Input.pressed;
    const n = this.items.length;
    if (P.up) { this.sel = (this.sel + n - 1) % n; G.Audio.sfx('select'); }
    if (P.down) { this.sel = (this.sel + 1) % n; G.Audio.sfx('select'); }
    if (P.left && this.horizontal) { this.sel = (this.sel + n - 1) % n; G.Audio.sfx('select'); }
    if (P.right && this.horizontal) { this.sel = (this.sel + 1) % n; G.Audio.sfx('select'); }
    if (P.confirm) { G.Audio.sfx('confirm'); return this.sel; }
    return -1;
  };
  Menu.prototype.draw = function (ctx) {
    this.rects = [];
    for (let i = 0; i < this.items.length; i++) {
      const y = this.y + i * this.lineH;
      const locked = this.locked && this.locked(i);
      const str = this.items[i];
      const color = locked ? '#777777' : '#ffffff';
      let x = this.x;
      if (this.center) {
        ctx.font = 'bold ' + this.size + 'px ' + CN_FONT;
        x = this.x - ctx.measureText(str).width / 2;
      }
      if (i === this.sel && !locked) {
        const blink = Math.floor(Date.now() / 200) % 2 === 0;
        if (blink) G.Sprites.drawText(ctx, '>', x - 14, y + 3, '#ffd800', 1);
      }
      text(ctx, str, x, y, this.size, color);
      ctx.font = 'bold ' + this.size + 'px ' + CN_FONT;
      const w = Math.max(80, ctx.measureText(str).width);
      this.rects.push({ x: x - 14, y: y - 2, w: w + 28, h: this.lineH, idx: i });
    }
  };

  /* 画布点击 → 菜单选择（触屏） */
  let hotMenus = [];
  function handleClick(x, y) {
    for (const m of hotMenus) {
      for (const r of m.rects) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          if (m.locked && m.locked(r.idx)) return null;
          if (m.sel === r.idx) { G.Audio.sfx('confirm'); return { menu: m, sel: r.idx }; }
          m.sel = r.idx;
          G.Audio.sfx('select');
          return null;
        }
      }
    }
    return null;
  }
  function registerMenu(m) { hotMenus.push(m); }
  function clearHot() { hotMenus = []; }

  /* ---------- HUD ---------- */
  function drawHUD(ctx, game, world) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 0, G.VW, 24);
    G.Sprites.drawText(ctx, 'SCORE', 8, 4, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    G.Sprites.drawText(ctx, pad(game.score, 6), 8, 13, '#ffd800', 1, 'rgba(0,0,0,0.6)');
    /* 金币 */
    ctx.drawImage(G.Sprites.SPR.coin[Math.floor(Date.now() / 150) % 4], 100, 5);
    G.Sprites.drawText(ctx, 'x' + pad(game.coins, 2), 113, 8, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    /* 世界 */
    G.Sprites.drawText(ctx, 'WORLD', 185, 4, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    G.Sprites.drawText(ctx, game.levelId(), 190, 13, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    /* 时间 */
    const hurry = world && world.time <= 100;
    G.Sprites.drawText(ctx, 'TIME', 268, 4, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    G.Sprites.drawText(ctx, pad(Math.max(0, world ? world.time : 0), 3), 270, 13,
      hurry ? (Math.floor(Date.now() / 150) % 2 ? '#ff4040' : '#ffffff') : '#ffffff', 1, 'rgba(0,0,0,0.6)');
    /* 生命 */
    G.Sprites.drawText(ctx, 'LIVES', 336, 4, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    ctx.drawImage(G.Sprites.SPR.player.small[0].idle.r, 336, 10, 9, 12);
    G.Sprites.drawText(ctx, 'x' + game.lives, 348, 13, '#ffffff', 1, 'rgba(0,0,0,0.6)');
    /* 状态图标 */
    if (world && world.player.fire) {
      ctx.drawImage(G.Sprites.SPR.flower.r, 400, 6, 12, 10);
    }
    if (world && world.player.starT > 0) {
      G.Sprites.drawText(ctx, 'STAR', 418, 8, '#ffd800', 1, 'rgba(0,0,0,0.6)');
    }
    if (world && world.boss && world.bossFight && !world.boss.dying) {
      /* Boss 血条 */
      const w = 60;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(G.VW - w - 10, 6, w, 8);
      ctx.fillStyle = '#ff4040';
      ctx.fillRect(G.VW - w - 8, 8, (w - 4) * world.boss.hp / 8, 4);
    }
  }
  function pad(n, len) {
    let s = '' + Math.max(0, n | 0);
    while (s.length < len) s = '0' + s;
    return s;
  }

  /* ---------- 标题画面 ---------- */
  function drawTitle(ctx, frame, menu, hasSave) {
    /* 动态天空 */
    const g = ctx.createLinearGradient(0, 0, 0, G.VH);
    g.addColorStop(0, '#63a5ff'); g.addColorStop(1, '#b8dcff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, G.VW, G.VH);
    /* 云 */
    for (let i = 0; i < 5; i++) {
      const x = (i * 130 + frame * 0.3) % (G.VW + 80) - 40;
      cloudShape(ctx, x, 36 + (i % 3) * 24, 1 + (i % 2) * 0.3);
    }
    /* 远山 */
    ctx.fillStyle = '#3f8f3f';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(60 + i * 160, 256, 60, Math.PI, 0);
      ctx.fill();
    }
    /* 地面 */
    const T = G.Render.titleTiles || (G.Render.titleTiles = G.Sprites.buildTiles(G.THEMES.overworld));
    for (let i = 0; i < G.VW / 16; i++) {
      ctx.drawImage(T.groundTop, i * 16, 256);
      ctx.drawImage(T.groundFill, i * 16, 272);
    }
    /* 跑动的小人 & 敌人 */
    const SPR = G.Sprites.SPR;
    const run = SPR.player.small[0][Math.floor(frame / 8) % 2 ? 'walk1' : 'walk2'].r;
    ctx.drawImage(run, 90 + Math.sin(frame * 0.02) * 6, 240);
    const go = SPR.goomba[Math.floor(frame / 10) % 2].r;
    ctx.drawImage(go, 340 + Math.cos(frame * 0.015) * 10, 244);
    /* 金币点缀 */
    for (let i = 0; i < 3; i++) {
      ctx.drawImage(SPR.coin[Math.floor(frame / 9 + i) % 4], 160 + i * 60, 180 + Math.sin(frame * 0.05 + i) * 6);
    }
    /* LOGO */
    const ly = 46 + Math.sin(frame * 0.04) * 3;
    ctx.font = 'bold 44px ' + CN_FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#7a2800';
    ctx.fillText('超级玛莉', G.VW / 2 + 3, ly + 3);
    ctx.fillStyle = '#e13018';
    ctx.fillText('超级玛莉', G.VW / 2, ly);
    ctx.textAlign = 'left';
    ptextC(ctx, 'SUPER PIXEL BROS.', G.VW / 2, ly + 52, '#ffffff', 2, 'rgba(0,0,0,0.5)');
    textC(ctx, '原创像素致敬经典', G.VW / 2, ly + 72, 11, '#fffb');
    /* 菜单 */
    menu.draw(ctx);
    textC(ctx, '方向键/WASD 选择 · Z/回车 确认 · M 静音', G.VW / 2, G.VH - 16, 10, 'rgba(255,255,255,0.85)');
    if (hasSave) textC(ctx, '已检测到存档进度', G.VW / 2, G.VH - 34, 10, '#aef7b0');
  }
  function cloudShape(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(x, y, 8 * s, 0, Math.PI * 2);
    ctx.arc(x + 10 * s, y - 4 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, y, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 8 * s, y, 38 * s, 8 * s);
  }

  /* ---------- 选关 ---------- */
  let selectRects = [];
  function hitSelectCard(x, y) {
    for (const r of selectRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.idx;
    }
    return -1;
  }
  function drawSelect(ctx, game, sel) {
    ctx.fillStyle = '#101828';
    ctx.fillRect(0, 0, G.VW, G.VH);
    /* 星空 */
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 97) % G.VW, sy = (i * 61) % 100;
      ctx.fillRect(sx, sy, 1, 1);
    }
    ptextC(ctx, 'SELECT WORLD', G.VW / 2, 14, '#ffd800', 2, 'rgba(0,0,0,0.6)');
    textC(ctx, '选择关卡', G.VW / 2, 36, 12, '#ffffff');
    const cards = G.LEVEL_LIST;
    const cw = 140, chh = 74, gx = 16, gy = 62, gapX = 14, gapY = 14;
    selectRects = [];
    for (let i = 0; i < cards.length; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const x = gx + col * (cw + gapX), y = gy + row * (chh + gapY);
      selectRects.push({ x: x, y: y, w: cw, h: chh, idx: i });
      const unlocked = i < G.Save.unlocked;
      const best = G.Save.bestOf(cards[i].id);
      const isSel = i === sel;
      /* 卡片 */
      ctx.fillStyle = unlocked ? (isSel ? '#2c58c8' : '#1c2c58') : '#181c28';
      ctx.fillRect(x, y, cw, chh);
      ctx.strokeStyle = isSel ? '#ffd800' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = isSel ? 2 : 1;
      ctx.strokeRect(x + 1, y + 1, cw - 2, chh - 2);
      if (unlocked) {
        text(ctx, 'WORLD ' + cards[i].id, x + 10, y + 8, 12, '#ffffff');
        text(ctx, cards[i].name, x + 10, y + 26, 12, '#aef7ff');
        if (best) {
          G.Sprites.drawText(ctx, 'HI ' + pad(best.score, 6), x + 10, y + 50, '#ffd800', 1);
          text(ctx, '金币 ' + (best.coins || 0), x + 10, y + 58, 10, '#9f9');
        } else {
          text(ctx, '未挑战', x + 10, y + 52, 11, '#999');
        }
      } else {
        text(ctx, 'WORLD ' + cards[i].id, x + 10, y + 8, 12, '#666');
        ctx.font = '22px ' + CN_FONT;
        text(ctx, '🔒', x + 56, y + 26, 20, '#666', 'left', false);
        text(ctx, '通关解锁', x + 40, y + 52, 11, '#666');
      }
      if (isSel) {
        const blink = Math.floor(Date.now() / 250) % 2 === 0;
        if (blink) G.Sprites.drawText(ctx, '>', x - 12, y + 30, '#ffd800', 1);
      }
    }
    textC(ctx, '方向键 选择 · Z/回车 进入 · Esc 返回', G.VW / 2, G.VH - 20, 10, 'rgba(255,255,255,0.8)');
  }

  /* ---------- 关卡过场 ---------- */
  function drawIntro(ctx, game, idx) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, G.VW, G.VH);
    const lv = G.LEVEL_LIST[idx];
    ptextC(ctx, 'WORLD ' + lv.id, G.VW / 2, 96, '#ffffff', 2);
    textC(ctx, lv.name, G.VW / 2, 122, 14, '#ffd800');
    ctx.drawImage(G.Sprites.SPR.player.small[0].idle.r, G.VW / 2 - 26, 156);
    G.Sprites.drawText(ctx, 'x ' + game.lives, G.VW / 2 - 4, 160, '#ffffff', 2);
  }

  /* ---------- 暂停 ---------- */
  function drawPause(ctx, menu) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, G.VW, G.VH);
    ptextC(ctx, 'PAUSED', G.VW / 2, 70, '#ffffff', 3, 'rgba(0,0,0,0.6)');
    textC(ctx, '游戏暂停', G.VW / 2, 100, 14, '#ffd800');
    menu.draw(ctx);
  }

  /* ---------- 通关结算 ---------- */
  function drawClear(ctx, game, tally) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(0, 0, G.VW, G.VH);
    ptextC(ctx, 'COURSE CLEAR!', G.VW / 2, 60, '#ffd800', 3, 'rgba(0,0,0,0.6)');
    textC(ctx, '关卡完成！', G.VW / 2, 96, 16, '#ffffff');
    const y0 = 132;
    G.Sprites.drawText(ctx, 'SCORE', 170, y0, '#ffffff', 1);
    G.Sprites.drawText(ctx, pad(game.score, 6), 300, y0, '#ffd800', 1);
    G.Sprites.drawText(ctx, 'COINS', 170, y0 + 16, '#ffffff', 1);
    G.Sprites.drawText(ctx, 'x' + pad(game.coins, 2), 300, y0 + 16, '#ffd800', 1);
    G.Sprites.drawText(ctx, 'TIME BONUS', 170, y0 + 32, '#ffffff', 1);
    G.Sprites.drawText(ctx, tally.done ? '' + tally.bonus : pad(tally.shown, 3) + ' x 10', 300, y0 + 32, '#7cf2ff', 1);
    if (tally.done) {
      const blink = Math.floor(Date.now() / 300) % 2 === 0;
      if (blink) textC(ctx, game.nextIsFinal ? '按 Z / 回车 见证结局' : '按 Z / 回车 进入下一关', G.VW / 2, 220, 12, '#ffffff');
    }
  }

  /* ---------- Game Over ---------- */
  function drawGameOver(ctx, game) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, G.VW, G.VH);
    ptextC(ctx, 'GAME OVER', G.VW / 2, 90, '#ff4040', 3, 'rgba(255,255,255,0.15)');
    G.Sprites.drawText(ctx, 'SCORE ' + pad(game.score, 6), G.VW / 2 - 44, 140, '#ffffff', 2);
    textC(ctx, '返回标题中…', G.VW / 2, 180, 12, '#999');
  }

  /* ---------- 最终通关 ---------- */
  function drawFinal(ctx, frame, game, stats) {
    ctx.fillStyle = '#0a0a20';
    ctx.fillRect(0, 0, G.VW, G.VH);
    /* 烟花 */
    for (const fw of stats.fireworks) {
      for (const pt of fw.pts) {
        ctx.globalAlpha = Math.max(0, fw.life / 60);
        ctx.fillStyle = fw.color;
        ctx.fillRect(pt.x, pt.y, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    ptextC(ctx, 'THANK YOU!', G.VW / 2, 34, '#ffd800', 3, 'rgba(0,0,0,0.6)');
    textC(ctx, '恭喜通关！魔王已被击败，和平重现！', G.VW / 2, 64, 14, '#ffffff');
    textC(ctx, '总分 ' + game.score + '    金币 ' + game.coins, G.VW / 2, 92, 13, '#aef7ff');
    /* 排行榜 */
    ptextC(ctx, 'TOP 5', G.VW / 2, 120, '#ff9a3c', 2);
    const rank = G.Save.rank;
    for (let i = 0; i < 5; i++) {
      const y = 142 + i * 15;
      const r = rank[i];
      const medal = ['1ST', '2ND', '3RD', '4TH', '5TH'][i];
      G.Sprites.drawText(ctx, medal, 176, y, i < 3 ? '#ffd800' : '#999', 1);
      if (r) {
        G.Sprites.drawText(ctx, pad(r.score, 6), 220, y, '#ffffff', 1);
        G.Sprites.drawText(ctx, 'C' + pad(r.coins, 2), 300, y, '#7cf2ff', 1);
        text(ctx, r.date, 330, y - 2, 10, '#999');
      } else {
        G.Sprites.drawText(ctx, '------', 220, y, '#555', 1);
      }
    }
    const blink = Math.floor(frame / 30) % 2 === 0;
    if (blink) textC(ctx, '按 Z / 回车 返回标题', G.VW / 2, G.VH - 22, 12, '#ffffff');
  }

  /* ---------- 操作说明 ---------- */
  function drawHelp(ctx) {
    ctx.fillStyle = 'rgba(10,14,34,0.96)';
    ctx.fillRect(0, 0, G.VW, G.VH);
    ptextC(ctx, 'HOW TO PLAY', G.VW / 2, 14, '#ffd800', 2);
    textC(ctx, '操作说明', G.VW / 2, 36, 13, '#ffffff');
    const lines = [
      ['← → / A D', '移动'],
      ['Z / 空格 / K', '跳跃（长按跳得更高）'],
      ['X / J / L', '发射火球（需火花形态）'],
      ['↓ / S', '下蹲（大形态）'],
      ['Shift', '加速跑'],
      ['Esc / P', '暂停'],
      ['M', '静音开关'],
      ['触屏 · 十字键 + A/B', '移动 跳跃 / 火球'],
      ['踩头', '击败敌人（连续踩得分更高）'],
      ['?砖块', '顶出金币与道具'],
      ['吃蘑菇变大 · 吃火花放火球 · 吃星星无敌']
    ];
    for (let i = 0; i < lines.length; i++) {
      const y = 60 + i * 19;
      text(ctx, lines[i][0], 92, y, 12, '#7cf2ff');
      text(ctx, lines[i][1], 240, y, 12, '#ffffff');
    }
    const blink = Math.floor(Date.now() / 300) % 2 === 0;
    if (blink) textC(ctx, '按任意键返回', G.VW / 2, G.VH - 22, 12, '#ffd800');
  }

  return {
    Menu: Menu,
    drawHUD: drawHUD,
    drawTitle: drawTitle,
    drawSelect: drawSelect,
    drawIntro: drawIntro,
    drawPause: drawPause,
    drawClear: drawClear,
    drawGameOver: drawGameOver,
    drawFinal: drawFinal,
    drawHelp: drawHelp,
    handleClick: handleClick,
    hitSelectCard: hitSelectCard,
    registerMenu: registerMenu,
    clearHot: clearHot,
    text: text,
    textC: textC,
    ptextC: ptextC
  };
})();
