/* render.js — 画面渲染：主题视差背景 / 瓦片 / 实体 / 特效 */
'use strict';
G.Render = (function () {
  let frame = 0;
  let scale = 1;              // 像素放大倍数（由 main.resize 按设备像素计算）

  /* ---------- 背景 ---------- */
  function drawSky(ctx, theme) {
    const g = ctx.createLinearGradient(0, 0, 0, G.VH);
    g.addColorStop(0, theme.sky1);
    g.addColorStop(1, theme.sky2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, G.VW, G.VH);
  }
  function cloud(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(x, y, 8 * s, 0, Math.PI * 2);
    ctx.arc(x + 10 * s, y - 4 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(x + 22 * s, y, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 8 * s, y, 38 * s, 8 * s);
  }
  function hills(ctx, cam, theme) {
    const groundY = 16 * 16;
    /* 远山 */
    let off = cam.x * 0.25;
    ctx.fillStyle = theme.hill;
    for (let i = Math.floor(off / 180) - 1; i < Math.floor((off + G.VW) / 180) + 1; i++) {
      const x = i * 180 - off;
      ctx.beginPath();
      ctx.arc(x, groundY + 10, 55, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 70, groundY + 10, 38, Math.PI, 0);
      ctx.fill();
    }
    /* 近丘 */
    off = cam.x * 0.5;
    ctx.fillStyle = theme.hill2;
    for (let i = Math.floor(off / 150) - 1; i < Math.floor((off + G.VW) / 150) + 1; i++) {
      const x = i * 150 - off;
      ctx.beginPath();
      ctx.arc(x, groundY + 14, 34, Math.PI, 0);
      ctx.fill();
    }
    /* 云 */
    off = cam.x * 0.35;
    for (let i = Math.floor(off / 210) - 1; i < Math.floor((off + G.VW) / 210) + 1; i++) {
      cloud(ctx, i * 210 - off, 38 + (i % 3) * 26, 1 + (i % 2) * 0.4);
    }
  }
  function caveBG(ctx, cam, theme) {
    /* 远处砖纹与发光水晶 */
    const off = cam.x * 0.4;
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let i = Math.floor(off / 48) - 1; i < Math.floor((off + G.VW) / 48) + 1; i++) {
      const x = i * 48 - off;
      for (let y = 0; y < G.VH; y += 16) {
        ctx.strokeRect(x + (y / 16 % 2 ? 24 : 0), y, 24, 16);
      }
    }
    const off2 = cam.x * 0.6;
    for (let i = Math.floor(off2 / 130) - 1; i < Math.floor((off2 + G.VW) / 130) + 1; i++) {
      const x = i * 130 - off2;
      const y = 60 + (i % 4) * 40;
      const glow = 0.5 + Math.sin(frame * 0.05 + i) * 0.3;
      ctx.fillStyle = 'rgba(124,242,255,' + (glow * 0.5).toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(x, y - 7); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 4, y);
      ctx.closePath(); ctx.fill();
    }
  }
  function castleBG(ctx, cam, theme) {
    const off = cam.x * 0.45;
    const groundY = 16 * 16;
    for (let i = Math.floor(off / 200) - 1; i < Math.floor((off + G.VW) / 200) + 1; i++) {
      const x = i * 200 - off;
      const h = 90 + (i % 3) * 34;
      ctx.fillStyle = theme.hill;
      ctx.fillRect(x, groundY - h, 56, h);
      /* 城齿 */
      ctx.fillStyle = theme.hill;
      for (let k = 0; k < 4; k++) ctx.fillRect(x + k * 15, groundY - h - 8, 9, 8);
      /* 亮窗 */
      const flick = Math.sin(frame * 0.03 + i * 2) > -0.3;
      ctx.fillStyle = flick ? 'rgba(255,154,60,0.75)' : 'rgba(255,154,60,0.25)';
      ctx.fillRect(x + 12, groundY - h + 22, 8, 12);
      ctx.fillRect(x + 34, groundY - h + 40, 8, 12);
    }
  }

  /* ---------- 瓦片 ---------- */
  function drawTiles(ctx, world) {
    const map = world.map, T = world.tilesImg;
    const x0 = Math.max(0, Math.floor(world.cam.x / 16) - 1);
    const x1 = Math.min(map.w - 1, Math.ceil((world.cam.x + G.VW) / 16) + 1);
    const qf = Math.floor(frame / 20) % 3;
    const lf = Math.floor(frame / 14) % 2;
    for (let j = 0; j < map.h; j++) {
      for (let i = x0; i <= x1; i++) {
        const ch = map.tiles[j][i];
        if (ch === '.') continue;
        let img = null;
        switch (ch) {
          case '#': img = (j > 0 && map.tiles[j - 1][i] === '.') ? T.groundTop : T.groundFill; break;
          case 'o': img = T.stone; break;
          case 'B': case '$': case 'U': img = T.brick; break;
          case '?': case 'M': case 'F': case 'S': img = T.qblock[qf]; break;
          case 'X': img = T.used; break;
          case '(': img = T.pipeTL; break;
          case ')': img = T.pipeTR; break;
          case '[': img = T.pipeL; break;
          case ']': img = T.pipeR; break;
          case '-': img = T.plat; break;
          case '^': img = T.spike; break;
          case '~': img = T.lava[lf]; break;
          case 'L': img = T.lavaB; break;
          case '|': img = T.pole; break;
          case 'Q': img = T.poleTop; break;
        }
        if (!img) continue;
        let dy = 0;
        const bump = world.bumps[i + ',' + j];
        if (bump) dy = -Math.sin((12 - bump) / 12 * Math.PI) * 5;
        ctx.drawImage(img, i * 16 - Math.round(world.cam.x), j * 16 + Math.round(dy));
      }
    }
  }

  /* ---------- 旗与城堡 ---------- */
  function drawFlagCastle(ctx, world) {
    const map = world.map;
    if (map.castleX > 0) {
      ctx.drawImage(world.castleImg, map.castleX * 16 - 32 - Math.round(world.cam.x), 16 * 16 - 72);
    }
    if (map.flagX > 0) {
      /* 旗帜（滑杆动画） */
      const fx = map.flagX * 16 + 8 - Math.round(world.cam.x);
      const fy = world.flagY;
      ctx.fillStyle = '#3fae4a';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx - 13, fy + 4);
      ctx.lineTo(fx, fy + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fx - 5, fy + 4.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------- 实体 ---------- */
  function drawPlayer(ctx, world) {
    const p = world.player;
    if (p.invulnT > 0 && p.transformT === 0 && Math.floor(p.invulnT / 4) % 2 === 0) return;
    let size = p.size;
    if (p.transformT > 0) size = Math.floor(p.transformT / 4) % 2;   // 变身闪烁
    let pal = 0;
    if (p.starT > 0) pal = Math.floor(frame / 3) % 4;
    else if (p.fire && size === 1) pal = 1;
    const set = G.Sprites.SPR.player[size === 1 ? 'big' : 'small'][pal];
    let key;
    if (p.state === 'dying') key = 'dead';
    else if (p.size === 1 && p.crouch) key = 'crouch';
    else if (!p.onGround && p.state === 'normal') key = 'jump';
    else if (p.skid) key = 'skid';
    else if (Math.abs(p.vx) > 0.25) key = (Math.floor(p.animT) % 2) ? 'walk1' : 'walk2';
    else key = 'idle';
    if (!set[key]) key = 'idle';
    const img = set[key][p.dir > 0 ? 'r' : 'l'];
    const dx = Math.round(p.x - (img.width - p.w) / 2 - world.cam.x);
    const dy = Math.round(p.y + p.h - img.height);
    ctx.drawImage(img, dx, dy);
  }

  function drawEntities(ctx, world) {
    /* 场景金币 */
    for (const c of world.coins) {
      const f = Math.floor(frame / 9 + c.t) % 4;
      ctx.drawImage(G.Sprites.SPR.coin[f], Math.round(c.x - world.cam.x) - 0, Math.round(c.y));
    }
    for (const pl of world.platforms) pl.draw(ctx, world.cam);
    for (const it of world.items) it.draw(ctx, world.cam);
    for (const e of world.enemies) {
      if (e.active !== false && !e.remove) e.draw(ctx, world.cam);
    }
    for (const b of world.eballs) b.draw(ctx, world.cam);
    for (const f of world.fireballs) f.draw(ctx, world.cam);
    drawPlayer(ctx, world);
    for (const pt of world.particles) pt.draw(ctx, world.cam);
    for (const pp of world.popups) pp.draw(ctx, world.cam);
  }

  function draw(ctx, world) {
    frame++;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const theme = world.map.theme;
    drawSky(ctx, theme);
    if (world.map.themeName === 'overworld') hills(ctx, world.cam, theme);
    else if (world.map.themeName === 'underground') caveBG(ctx, world.cam, theme);
    else castleBG(ctx, world.cam, theme);
    drawFlagCastle(ctx, world);
    drawTiles(ctx, world);
    drawEntities(ctx, world);
    if (world.map.themeName === 'snow') drawSnow(ctx);
  }
  /* 雪花（雪山主题前景飘雪） */
  function drawSnow(ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 44; i++) {
      const speed = 0.9 + (i % 4) * 0.45;
      const sway = Math.sin((frame + i * 40) * 0.02) * 14;
      const sx = ((i * 131 + sway) % (G.VW + 8) + (G.VW + 8)) % (G.VW + 8) - 4;
      const sy = ((i * 89 + frame * speed) % (G.VH + 8) + (G.VH + 8)) % (G.VH + 8) - 4;
      const s = i % 5 ? 2 : 3;
      ctx.fillRect(Math.round(sx), Math.round(sy), s, s);
    }
  }

  return {
    draw: draw,
    setScale: function (k) { scale = k; },
    get scale() { return scale; },
    prepare: function (world) {
      world.tilesImg = G.Sprites.buildTiles(world.map.theme);
      world.castleImg = G.Sprites.buildCastle(world.map.theme);
    }
  };
})();
