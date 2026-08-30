/* entities.js — 世界模拟：瓦片碰撞 / 玩家 / 敌人 / 道具 / Boss / 粒子 */
'use strict';

/* ---------- 瓦片工具 ---------- */
function tileChar(map, tx, ty) {
  if (tx < 0 || tx >= map.w) return '#';       // 关卡边界视为墙
  if (ty < 0 || ty >= map.h) return '.';
  return map.tiles[ty][tx];
}
function isSolid(map, tx, ty) { return G.TSOLID.has(tileChar(map, tx, ty)); }
function isHurt(map, tx, ty) { return G.THURT.has(tileChar(map, tx, ty)); }

/* ---------- 实体基类 ---------- */
function Ent(x, y, w, h) {
  this.x = x; this.y = y; this.w = w; this.h = h;
  this.vx = 0; this.vy = 0;
  this.dead = false; this.remove = false;
  this.dir = -1;              // 朝向 -1 左 / 1 右
  this.onGround = false;
}
/* 水平移动+瓦片碰撞，返回碰撞方向 0 无 / -1 左 / 1 右 */
Ent.prototype.moveX = function (world) {
  const map = world.map;
  this.x += this.vx;
  const top = Math.floor(this.y / 16), bot = Math.floor((this.y + this.h - 1) / 16);
  if (this.vx > 0) {
    const tx = Math.floor((this.x + this.w) / 16);
    for (let ty = top; ty <= bot; ty++) {
      if (isSolid(map, tx, ty)) { this.x = tx * 16 - this.w - 0.01; this.vx = 0; return 1; }
    }
  } else if (this.vx < 0) {
    const tx = Math.floor(this.x / 16);
    for (let ty = top; ty <= bot; ty++) {
      if (isSolid(map, tx, ty)) { this.x = (tx + 1) * 16 + 0.01; this.vx = 0; return -1; }
    }
  }
  return 0;
};
/* 垂直移动+瓦片碰撞（含半实平台） */
Ent.prototype.moveY = function (world, allowSemi) {
  const map = world.map;
  const prevBottom = this.y + this.h;
  this.y += this.vy;
  const left = Math.floor(this.x / 16), right = Math.floor((this.x + this.w - 1) / 16);
  this.onGround = false;
  if (this.vy > 0) {
    const ty = Math.floor((this.y + this.h) / 16);
    for (let tx = left; tx <= right; tx++) {
      const ch = tileChar(map, tx, ty);
      const solid = G.TSOLID.has(ch);
      const semi = allowSemi && ch === '-' && prevBottom <= ty * 16 + 0.6;
      if (solid || semi) {
        this.y = ty * 16 - this.h;
        this.vy = 0;
        this.onGround = true;
        return 1;
      }
    }
  } else if (this.vy < 0) {
    const ty = Math.floor(this.y / 16);
    for (let tx = left; tx <= right; tx++) {
      if (isSolid(map, tx, ty)) {
        this.y = (ty + 1) * 16 + 0.01;
        this.vy = 0;
        return -1;   // 顶头，返回碰撞到的瓦片行
      }
    }
  }
  return 0;
};
/* 移动平台承载检测（仅下落时从上方落上） */
Ent.prototype.platformLand = function (platforms) {
  if (this.vy < 0) return null;
  const prevBottom = this.y + this.h - this.vy;
  for (const p of platforms) {
    if (this.x + this.w <= p.x || this.x >= p.x + p.w) continue;
    if (prevBottom <= p.prevY + 2 && this.y + this.h >= p.y && this.y + this.h <= p.y + p.h + 6) {
      this.y = p.y - this.h;
      this.vy = 0;
      this.onGround = true;
      this.ride = p;
      return p;
    }
  }
  return null;
};

/* ================================================================
   玩家
================================================================ */
function Player(x, y) {
  Ent.call(this, x, y, 10, 14);
  this.size = 0;              // 0 小 1 大
  this.fire = false;
  this.starT = 0;             // 无敌星剩余帧
  this.invulnT = 0;           // 受击无敌
  this.transformT = 0;        // 变身冻结
  this.crouch = false;
  this.combo = 0;             // 连踩计数
  this.animT = 0;
  this.skid = false;
  this.jumpHeld = false;
  this.coyote = 0;
  this.buffer = 0;
  this.state = 'normal';      // normal / dying / flag / clear-walk
  this.stateT = 0;
}
Player.prototype = Object.create(Ent.prototype);

Player.prototype.hurt = function (world) {
  if (this.invulnT > 0 || this.starT > 0 || this.transformT > 0 || this.state !== 'normal') return;
  if (this.size === 1) {
    this.size = 0; this.fire = false;
    this.h = 14; this.y += 11;
    this.invulnT = 100;
    this.transformT = 30;
    G.Audio.sfx('hurt');
  } else {
    world.killPlayer();
  }
};
Player.prototype.grow = function (world) {
  if (this.size === 0) { this.size = 1; this.h = 24; this.y -= 10; this.transformT = 30; }
  G.Audio.sfx('powerup');
};
Player.prototype.upgrade = function (world) {
  if (this.size === 0) { this.size = 1; this.h = 24; this.y -= 10; }
  this.fire = true;
  this.transformT = 30;
  G.Audio.sfx('powerup');
};

Player.prototype.update = function (world) {
  const inp = G.Input.down;

  if (this.state === 'dying') {
    this.stateT++;
    if (this.stateT > 24) { this.vy += G.GRAV * 0.8; this.y += this.vy; }
    return;
  }
  if (this.state === 'flag') { this.flagUpdate(world); return; }
  if (this.state === 'clear-walk') {
    this.stateT++;
    this.vx = 1.2;
    this.x += this.vx;
    this.vy += G.GRAV; this.moveY(world, true);
    this.animT += 1.6;
    return;
  }
  if (this.transformT > 0) { this.transformT--; return; }  // 变身冻结

  /* 计时器 */
  if (this.starT > 0) this.starT--;
  if (this.invulnT > 0) this.invulnT--;
  if (this.buffer > 0) this.buffer--;
  if (this.coyote > 0) this.coyote--;

  /* 蹲下（大形态） */
  this.crouch = this.size === 1 && inp.down && this.onGround;

  /* 水平（地面/空中分开调手感：空中操控灵敏、松键不掉速） */
  const wantDir = (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
  const maxSpd = inp.run ? G.RUN : G.WALK;
  this.skid = false;
  if (wantDir !== 0 && !this.crouch) {
    if (wantDir * this.vx < 0) {           // 反向刹车
      this.skid = true;
      this.vx += wantDir * G.SKA;
    } else if (Math.abs(this.vx) > maxSpd) {
      /* 高于当前档位（如松开加速键）：不再加速，平滑降档 */
      this.vx = wantDir * Math.max(maxSpd, Math.abs(this.vx) - 0.08);
    } else {
      const accel = this.onGround ? G.ACCEL : G.AIR_ACCEL;
      this.vx += wantDir * accel;
      if (Math.abs(this.vx) > maxSpd) this.vx = wantDir * maxSpd;
    }
    this.dir = wantDir;
  } else {
    this.vx *= this.onGround ? G.FRICTION : G.AIR_FRICTION;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;
  }

  /* 跳跃（土狼时间 + 预输入） */
  if (G.Input.pressed.jump) this.buffer = G.BUFFER;
  if (this.buffer > 0 && (this.onGround || this.coyote > 0)) {
    this.vy = -G.JUMPV;
    this.buffer = 0; this.coyote = 0;
    this.onGround = false;
    this.jumpHeld = true;
    G.Audio.sfx('jump');
  }
  if (!inp.jump && this.vy < -G.MIN_JUMP_V && this.jumpHeld) {  // 松手截断（保底最小跳）
    this.vy = -G.MIN_JUMP_V;
    this.jumpHeld = false;
  }
  if (this.vy >= 0) this.jumpHeld = false;

  /* 重力 */
  this.vy += G.GRAV;
  if (this.vy > G.MAXFALL) this.vy = G.MAXFALL;

  /* 火球 */
  if (this.fire && G.Input.pressed.fire && world.fireballs.length < 2 && !this.crouch) {
    const fb = new Fireball(this.x + (this.dir > 0 ? this.w : -8), this.y + 6, this.dir);
    world.fireballs.push(fb);
    G.Audio.sfx('fireball');
  }

  /* 移动 */
  this.ride = null;
  this.moveX(world);
  const hit = this.moveY(world, true);
  if (hit === -1) world.bumpBlockAbove(this);       // 顶砖
  if (this.onGround) { this.coyote = G.COYOTE; this.combo = 0; }
  this.platformLand(world.platforms);
  if (this.ride) {
    this.x += this.ride.x - this.ride.prevX;
    this.y += this.ride.y - this.ride.prevY;
  }

  /* 动画计时 */
  this.animT += Math.abs(this.vx) * 0.55 + 0.02;

  /* 危险瓦片（尖刺/岩浆） */
  if (this.touchHurt(world)) { world.killPlayer(true); return; }
  /* 掉出地图 */
  if (this.y > G.VH + 40) world.killPlayer(true);
};
Player.prototype.touchHurt = function (world) {
  const map = world.map;
  const x0 = Math.floor((this.x + 2) / 16), x1 = Math.floor((this.x + this.w - 2) / 16);
  const y0 = Math.floor((this.y + 2) / 16), y1 = Math.floor((this.y + this.h - 1) / 16);
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      if (isHurt(map, tx, ty)) return true;
  return false;
};

/* 旗杆序列：滑杆 → 走向城堡 */
Player.prototype.startFlag = function (world) {
  this.state = 'flag';
  this.stateT = 0;
  this.vx = 0; this.vy = 0;
  this.x = world.map.flagX * 16 + 3;
  G.Audio.sfx('flag');
  G.Audio.stopSong();
};
Player.prototype.flagUpdate = function (world) {
  this.stateT++;
  const groundY = 15 * 16 - this.h;
  if (this.y < groundY) {
    this.y += 2.2;
    world.flagY = Math.min(world.flagY + 2.2, 15 * 16 - 34);
  } else if (this.stateT > 30) {
    this.state = 'clear-walk';
    this.stateT = 0;
    this.dir = 1;
    this.x += 10;
  }
};

/* ================================================================
   敌人
================================================================ */
function Goomba(x, y) {
  Ent.call(this, x, y, 12, 12);
  this.vx = -0.55;
  this.type = 'goomba';
  this.animT = 0;
  this.flatT = 0;
}
Goomba.prototype = Object.create(Ent.prototype);
Goomba.prototype.update = function (world) {
  if (this.flatT > 0) { this.flatT--; if (this.flatT === 0) this.remove = true; return; }
  this.vy += G.ENEMY_GRAV;
  if (this.vy > 6) this.vy = 6;
  this.animT += 0.06;
  const pre = Math.sign(this.vx) || -1;
  if (this.moveX(world) !== 0) this.vx = -pre * 0.55;
  this.moveY(world, false);
  if (this.y > G.VH + 40) this.remove = true;
  if (this.x < -32 || this.x > world.map.w * 16 + 32) this.remove = true;
};
Goomba.prototype.draw = function (ctx, cam) {
  const img = this.flatT > 0 ? G.Sprites.SPR.goombaFlat.r : G.Sprites.SPR.goomba[Math.floor(this.animT) % 2][this.vx > 0 ? 'r' : 'l'];
  ctx.drawImage(img, Math.round(this.x - 1 - cam.x), Math.round(this.y));
};
Goomba.prototype.stomp = function (world, player) {
  this.flatT = 30;
  this.vx = 0;
  world.comboKill(this, this.x + this.w / 2, this.y);
};

function Koopa(x, y) {
  Ent.call(this, x, y, 10, 14);
  this.vx = -0.5;
  this.type = 'koopa';
  this.animT = 0;
  this.mode = 'walk';       // walk / shell / slide
  this.wakeT = 0;
}
Koopa.prototype = Object.create(Ent.prototype);
Koopa.prototype.update = function (world) {
  this.animT += 0.08;
  this.vy += G.ENEMY_GRAV;
  if (this.vy > 6) this.vy = 6;
  if (this.mode === 'walk') {
    /* 红龟在平台边缘会折返 */
    const aheadX = this.vx > 0 ? this.x + this.w + 1 : this.x - 1;
    const footTy = Math.floor((this.y + this.h + 2) / 16);
    const aheadTx = Math.floor(aheadX / 16);
    const grounded = tileChar(world.map, Math.floor((this.x + this.w / 2) / 16), Math.floor((this.y + this.h + 1) / 16));
    if (grounded !== '.' && !isSolid(world.map, aheadTx, footTy) &&
        tileChar(world.map, aheadTx, footTy) !== '-') {
      this.vx = -this.vx;
    }
    const pre = Math.sign(this.vx) || -1;
    if (this.moveX(world) !== 0) this.vx = -pre * 0.5;
    this.dir = this.vx > 0 ? 1 : -1;
  } else if (this.mode === 'slide') {
    if (this.moveX(world) !== 0) { this.vx = -this.vx; G.Audio.sfx('bump'); }
  } else { // shell 静止
    this.vx = 0;
    this.wakeT--;
    if (this.wakeT <= 0) { this.mode = 'walk'; this.vx = -0.5; this.h = 14; this.y -= 6; }
  }
  this.moveY(world, false);
  if (this.y > G.VH + 40) this.remove = true;
  if (this.x < -32 || this.x > world.map.w * 16 + 32) this.remove = true;
};
Koopa.prototype.draw = function (ctx, cam) {
  const spr = G.Sprites.SPR;
  if (this.mode === 'walk') {
    const img = spr.koopa[Math.floor(this.animT) % 2][this.dir > 0 ? 'r' : 'l'];
    ctx.drawImage(img, Math.round(this.x - 1 - cam.x), Math.round(this.y));
  } else {
    ctx.drawImage(spr.shell.r, Math.round(this.x - 1 - cam.x), Math.round(this.y));
  }
};
Koopa.prototype.stomp = function (world, player) {
  if (this.mode === 'walk') {
    this.mode = 'shell';
    this.h = 8; this.y += 6;
    this.wakeT = 300;
    world.comboKill(this, this.x + this.w / 2, this.y);
  } else if (this.mode === 'slide') {
    this.mode = 'shell'; this.vx = 0; this.wakeT = 300;
    world.addScore(100, this.x, this.y);
  } else {
    /* 静止壳被踩 → 踢出 */
    this.mode = 'slide';
    this.vx = 3.4 * (player.x + player.w / 2 < this.x + this.w / 2 ? 1 : -1);
    G.Audio.sfx('kick');
  }
};

function Bat(x, y) {
  Ent.call(this, x, y, 12, 9);
  this.type = 'bat';
  this.vx = -0.7;
  this.baseY = y;
  this.animT = 0;
  this.t = Math.random() * 6;
}
Bat.prototype = Object.create(Ent.prototype);
Bat.prototype.update = function (world) {
  this.t += 0.045;
  this.animT += 0.12;
  this.y = this.baseY + Math.sin(this.t) * 22;
  this.x += this.vx;
  const tx = this.vx > 0 ? Math.floor((this.x + this.w + 1) / 16) : Math.floor((this.x - 1) / 16);
  if (isSolid(world.map, tx, Math.floor((this.y + this.h / 2) / 16))) this.vx = -this.vx;
  this.dir = this.vx > 0 ? 1 : -1;
  if (this.x < -32 || this.x > world.map.w * 16 + 32) this.remove = true;
};
Bat.prototype.draw = function (ctx, cam) {
  const img = G.Sprites.SPR.bat[Math.floor(this.animT) % 2][this.dir > 0 ? 'r' : 'l'];
  ctx.drawImage(img, Math.round(this.x - cam.x), Math.round(this.y));
};
Bat.prototype.stomp = function (world, player) {
  this.dead = true; this.remove = true;
  world.comboKill(this, this.x + this.w / 2, this.y);
};

/* 喷火口（城堡） */
function Spout(x, y) {
  Ent.call(this, x, y, 16, 10);
  this.type = 'spout';
  this.t = Math.random() * 120;
  this.glow = 0;
}
Spout.prototype = Object.create(Ent.prototype);
Spout.prototype.update = function (world) {
  this.t++;
  if (this.t > 170) {
    this.glow = 1;
    if (this.t > 200) {
      world.eballs.push(new EBall(this.x + 2, this.y - 10));
      G.Audio.sfx('fireSpit');
      this.t = 0; this.glow = 0;
    }
  }
};
Spout.prototype.draw = function (ctx, cam) {
  const x = Math.round(this.x - cam.x), y = Math.round(this.y);
  ctx.fillStyle = '#484858'; ctx.fillRect(x, y + 4, 16, 6);
  ctx.fillStyle = '#5c5c6c'; ctx.fillRect(x + 3, y + 2, 10, 4);
  ctx.fillStyle = '#1a1020'; ctx.fillRect(x + 5, y, 6, 4);
  if (this.glow) {
    ctx.fillStyle = '#ff9a3c';
    ctx.fillRect(x + 5, y - 2, 6, 4);
  }
};

/* 敌方火弹 */
function EBall(x, y) {
  Ent.call(this, x, y, 8, 8);
  this.type = 'eball';
  this.vy = -3.1;
}
EBall.prototype = Object.create(Ent.prototype);
EBall.prototype.update = function (world) {
  this.vy += 0.055;
  this.y += this.vy;
  if (this.vy > 0 && this.y > 15 * 16) this.remove = true;   // 落回地面消失
  if (this.y < -20 || this.y > G.VH + 20) this.remove = true;
};
EBall.prototype.draw = function (ctx, cam) {
  ctx.save();
  ctx.translate(Math.round(this.x + 4 - cam.x), Math.round(this.y + 4));
  ctx.rotate(this.y * 0.1);
  ctx.drawImage(G.Sprites.SPR.eball, -8, -6, 16, 12);
  ctx.restore();
};

/* Boss */
function Boss(x, y) {
  Ent.call(this, x, y, 40, 34);
  this.type = 'boss';
  this.hp = 8;
  this.vx = -0.4;
  this.flashT = 0;
  this.jumpT = 140;
  this.spitT = 80;
  this.animT = 0;
  this.active = false;
  this.dying = false;
  this.dieT = 0;
}
Boss.prototype = Object.create(Ent.prototype);
Boss.prototype.update = function (world) {
  if (this.dying) {
    this.dieT++;
    if (this.dieT > 20) { this.vy += 0.3; this.y += this.vy; this.x += this.vx; }
    if (this.y > G.VH + 60) this.remove = true;
    return;
  }
  if (!this.active) return;
  this.animT += 0.07;
  if (this.flashT > 0) this.flashT--;
  this.vy += 0.3;
  if (this.vy > 6) this.vy = 6;

  const player = world.player;
  /* 追踪玩家 */
  const dx = (player.x + player.w / 2) - (this.x + this.w / 2);
  this.vx = G.clamp(dx * 0.012, -0.85, 0.85);
  if (Math.abs(this.vx) < 0.15) this.vx = this.vx >= 0 ? 0.15 : -0.15;
  this.dir = this.vx > 0 ? 1 : -1;

  this.moveX(world);
  this.moveY(world, false);

  /* 跳跃 */
  this.jumpT--;
  if (this.jumpT <= 0 && this.onGround) {
    this.vy = -6.8;
    this.jumpT = 150 + Math.random() * 60;
  }
  /* 喷火 */
  this.spitT--;
  if (this.spitT <= 0) {
    const n = this.hp <= 4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const b = new BossFire(this.x + (this.dir > 0 ? this.w : -10), this.y + 10, this.dir, i);
      world.eballs.push(b);
    }
    G.Audio.sfx('fireSpit');
    this.spitT = 100 + Math.random() * 50;
  }
};
Boss.prototype.damage = function (world, fromStomp) {
  if (this.flashT > 0 && !fromStomp) return;
  this.hp--;
  world.addScore(500, this.x, this.y);
  G.Audio.sfx('bossHit');
  if (this.hp <= 0) {
    this.dying = true;
    this.vy = -4;
    this.vx = 0.5;
    world.addScore(G.PT.BOSS, this.x, this.y);
    world.onBossDefeated();
  } else {
    this.flashT = fromStomp ? 40 : 30;
  }
};
Boss.prototype.draw = function (ctx, cam) {
  if (this.flashT > 0 && Math.floor(this.flashT / 4) % 2 === 0) return;
  const img = G.Sprites.SPR.boss[Math.floor(this.animT) % 2][this.dir > 0 ? 'r' : 'l'];
  ctx.drawImage(img, Math.round(this.x - 4 - cam.x), Math.round(this.y - 2), 48, 36);
};

/* Boss 火弹（追踪玩家方向） */
function BossFire(x, y, dir, idx) {
  Ent.call(this, x, y, 10, 8);
  this.type = 'eball';
  this.vx = dir * (2.1 + idx * 0.5);
  this.vy = -0.6;
}
BossFire.prototype = Object.create(Ent.prototype);
BossFire.prototype.update = function (world) {
  this.x += this.vx;
  this.y += this.vy;
  if (this.x < -20 || this.x > world.map.w * 16 + 20 || this.y > G.VH + 20) this.remove = true;
};
BossFire.prototype.draw = EBall.prototype.draw;

/* ================================================================
   道具
================================================================ */
function itemPhysics(e, world) {
  e.vy += G.ENEMY_GRAV;
  if (e.vy > 6) e.vy = 6;
  if (e.moveX(world) !== 0) e.vx = -e.vx;
  e.moveY(world, false);
  if (e.y > G.VH + 40) e.remove = true;
}
function Mushroom(x, y, kind) {   // kind: 'mushroom' | '1up'
  Ent.call(this, x, y, 14, 10);
  this.kind = kind;
  this.vx = 0.7;
  this.emerge = 16;          // 从砖块里长出的剩余像素
  this.type = 'item';
}
Mushroom.prototype = Object.create(Ent.prototype);
Mushroom.prototype.update = function (world) {
  if (this.emerge > 0) { this.emerge -= 0.5; this.y -= 0.5; return; }
  itemPhysics(this, world);
};
Mushroom.prototype.draw = function (ctx, cam) {
  const spr = this.kind === '1up' ? G.Sprites.SPR.oneup : G.Sprites.SPR.mushroom;
  ctx.drawImage(spr.r, Math.round(this.x - 1 - cam.x), Math.round(this.y - 3));
};
function Flower(x, y) {
  Ent.call(this, x, y, 12, 10);
  this.emerge = 16;
  this.type = 'item';
  this.animT = 0;
}
Flower.prototype = Object.create(Ent.prototype);
Flower.prototype.update = function (world) {
  this.animT += 0.1;
  if (this.emerge > 0) { this.emerge -= 0.5; this.y -= 0.5; return; }
};
Flower.prototype.draw = function (ctx, cam) {
  ctx.drawImage(G.Sprites.SPR.flower.r, Math.round(this.x - cam.x), Math.round(this.y - 3));
};
function Star(x, y) {
  Ent.call(this, x, y, 12, 10);
  this.emerge = 16;
  this.vx = 1.1;
  this.type = 'item';
}
Star.prototype = Object.create(Ent.prototype);
Star.prototype.update = function (world) {
  if (this.emerge > 0) { this.emerge -= 0.5; this.y -= 0.5; return; }
  this.vy += 0.18;
  if (this.vy > 5) this.vy = 5;
  if (this.moveX(world) !== 0) this.vx = -this.vx;
  this.moveY(world, false);
  if (this.onGround) this.vy = -4.6;
  if (this.y > G.VH + 40) this.remove = true;
};
Star.prototype.draw = function (ctx, cam) {
  ctx.drawImage(G.Sprites.SPR.star, Math.round(this.x - cam.x), Math.round(this.y - 3));
};

/* 从砖块弹出的金币 */
function CoinPop(x, y) {
  Ent.call(this, x, y, 10, 10);
  this.vy = -5.2;
  this.animT = 0;
  this.type = 'coinpop';
}
CoinPop.prototype = Object.create(Ent.prototype);
CoinPop.prototype.update = function (world) {
  this.vy += 0.3;
  this.y += this.vy;
  this.animT += 0.3;
  if (this.vy > 3.5) this.remove = true;
};
CoinPop.prototype.draw = function (ctx, cam) {
  const f = Math.floor(this.animT) % 4;
  ctx.drawImage(G.Sprites.SPR.coin[f], Math.round(this.x - cam.x), Math.round(this.y));
};

/* 玩家火球 */
function Fireball(x, y, dir) {
  Ent.call(this, x, y, 6, 6);
  this.vx = dir * G.FIRE_SPEED;
  this.vy = 1;
  this.animT = 0;
  this.type = 'fireball';
}
Fireball.prototype = Object.create(Ent.prototype);
Fireball.prototype.update = function (world) {
  this.animT += 0.4;
  this.vy += 0.28;
  if (this.vy > 5) this.vy = 5;
  this.x += this.vx;
  const side = this.moveX(world);
  if (side !== 0) { this.remove = true; world.puff(this.x, this.y); return; }
  this.moveY(world, false);
  if (this.onGround) this.vy = -3.2;
  if (this.x < world.cam.x - 20 || this.x > world.cam.x + G.VW + 20 || this.y > G.VH + 20) this.remove = true;
};
Fireball.prototype.draw = function (ctx, cam) {
  const f = Math.floor(this.animT) % 2;
  ctx.drawImage(G.Sprites.SPR.fireball[f], Math.round(this.x - 1 - cam.x), Math.round(this.y - 1));
};

/* 移动平台 */
function MovPlat(x, y, vertical) {
  Ent.call(this, x, y, 48, 8);
  this.type = 'movplat';
  this.vertical = !!vertical;
  this.prevX = x; this.prevY = y;
  this.t = Math.random() * 2;
}
MovPlat.prototype = Object.create(Ent.prototype);
MovPlat.prototype.update = function (world) {
  this.prevX = this.x; this.prevY = this.y;
  this.t += 0.016;
  if (this.vertical) this.y = this.baseY() + Math.sin(this.t) * 56;
  else this.x = this.baseX() + Math.sin(this.t) * 46;
};
MovPlat.prototype.baseX = function () { return this._bx || (this._bx = this.x); };
MovPlat.prototype.baseY = function () { return this._by || (this._by = this.y); };
MovPlat.prototype.draw = function (ctx, cam) {
  const x = Math.round(this.x - cam.x), y = Math.round(this.y);
  ctx.fillStyle = '#b8742c'; ctx.fillRect(x, y, 48, 8);
  ctx.fillStyle = '#ffd0a0'; ctx.fillRect(x, y, 48, 2);
  ctx.fillStyle = '#7a4410'; ctx.fillRect(x, y + 6, 48, 2);
  ctx.fillStyle = '#7a4410'; ctx.fillRect(x + 12, y + 2, 1, 4); ctx.fillRect(x + 34, y + 2, 1, 4);
  /* 链条/轨道提示 */
  if (this.vertical) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + 23, 0, 2, y);
  }
};

/* 粒子 & 飘分 */
function Particle(x, y, vx, vy, color, life, size) {
  this.x = x; this.y = y; this.vx = vx; this.vy = vy;
  this.color = color; this.life = life; this.maxLife = life;
  this.size = size || 2;
  this.gravity = 0.2;
}
Particle.prototype.update = function () {
  this.vy += this.gravity;
  this.x += this.vx; this.y += this.vy;
  this.life--;
  if (this.life <= 0) this.remove = true;
};
Particle.prototype.draw = function (ctx, cam) {
  ctx.globalAlpha = Math.min(1, this.life / (this.maxLife * 0.5));
  ctx.fillStyle = this.color;
  ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y), this.size, this.size);
  ctx.globalAlpha = 1;
};
function Popup(x, y, text) {
  this.x = x; this.y = y; this.text = text; this.life = 45;
}
Popup.prototype.update = function () { this.y -= 0.7; this.life--; if (this.life <= 0) this.remove = true; };
Popup.prototype.draw = function (ctx, cam) {
  G.Sprites.drawText(ctx, this.text, Math.round(this.x - cam.x), Math.round(this.y), '#ffffff', 1, 'rgba(0,0,0,0.5)');
};

/* ================================================================
   世界
================================================================ */
function World(map, game) {
  this.map = map;
  this.game = game;                    // {score,coins,lives,addScore,addCoin,...}
  this.cam = { x: 0 };
  this.player = new Player(map.playerStart.x, map.playerStart.y);
  this.enemies = [];
  this.items = [];
  this.fireballs = [];
  this.eballs = [];
  this.platforms = [];
  this.particles = [];
  this.popups = [];
  this.coins = [];                     // 场景金币实体
  this.bumps = {};                     // "i,j" -> 剩余帧（顶砖弹跳动画）
  this.time = map.def.time;
  this.timeT = 0;
  this.timeWarned = false;
  this.flagY = 6 * 16 + 4;             // 旗帜绘制位置
  this.flagDone = false;
  this.boss = null;
  this.bossFight = false;
  this.arenaCam = 0;
  this.over = false;                   // 清版或死亡流程结束
  this.clearT = 0;

  const S = map.spawns;
  for (const s of S) {
    const x = s.x * 16, y = s.y * 16;
    switch (s.type) {
      case 'goomba': this.enemies.push(new Goomba(x + 2, y + 4)); break;
      case 'koopa': this.enemies.push(new Koopa(x + 3, y + 2)); break;
      case 'bat': this.enemies.push(new Bat(x + 2, y + 4)); break;
      case 'spout': this.enemies.push(new Spout(x, y + 6)); break;
      case 'boss':
        this.boss = new Boss(x - 12, y + 16 - 34);
        this.enemies.push(this.boss);
        break;
      case 'movH': this.platforms.push(new MovPlat(x, y + 4, false)); break;
      case 'movV': this.platforms.push(new MovPlat(x, y + 4, true)); break;
    }
  }
  /* 场景金币 → 实体 */
  for (let j = 0; j < map.h; j++) {
    for (let i = 0; i < map.w; i++) {
      if (map.tiles[j][i] === 'C') {
        this.coins.push({ x: i * 16 + 3, y: j * 16 + 3, w: 10, h: 10, got: false, t: (i + j) * 0.3 });
        map.tiles[j][i] = '.';
      }
    }
  }
}

/* 顶砖（玩家头顶碰撞） */
World.prototype.bumpBlockAbove = function (player) {
  const map = this.map;
  const ty = Math.floor((player.y - 2) / 16);
  const cx = Math.floor((player.x + player.w / 2) / 16);
  const candidates = [cx];
  const l = Math.floor(player.x / 16), r = Math.floor((player.x + player.w - 1) / 16);
  if (l !== cx) candidates.push(l);
  if (r !== cx) candidates.push(r);
  for (const tx of candidates) {
    const ch = tileChar(map, tx, ty);
    if (!G.TSOLID.has(ch)) continue;
    this.hitBlock(tx, ty, ch, player);
    return;
  }
};
World.prototype.hitBlock = function (tx, ty, ch, player) {
  const map = this.map;
  const bx = tx * 16, by = ty * 16;
  switch (ch) {
    case '?':
      this.popCoin(bx, by);
      map.tiles[ty][tx] = 'X';
      this.bumps[tx + ',' + ty] = 12;
      break;
    case 'M':
      this.items.push(player.size === 0 ? new Mushroom(bx + 1, by - 8, 'mushroom') : new Flower(bx + 2, by - 8));
      map.tiles[ty][tx] = 'X';
      this.bumps[tx + ',' + ty] = 12;
      G.Audio.sfx('powerAppear');
      break;
    case 'F':
      this.items.push(new Flower(bx + 2, by - 8));
      map.tiles[ty][tx] = 'X';
      this.bumps[tx + ',' + ty] = 12;
      G.Audio.sfx('powerAppear');
      break;
    case 'S':
      this.items.push(new Star(bx + 2, by - 8));
      map.tiles[ty][tx] = 'X';
      this.bumps[tx + ',' + ty] = 12;
      G.Audio.sfx('powerAppear');
      break;
    case 'U':
      this.items.push(new Mushroom(bx + 1, by - 8, '1up'));
      map.tiles[ty][tx] = 'X';
      this.bumps[tx + ',' + ty] = 12;
      G.Audio.sfx('powerAppear');
      break;
    case '$':
      this.popCoin(bx, by);
      map.tiles[ty][tx] = 'X';
      this.bumps[tx + ',' + ty] = 12;
      break;
    case 'B':
      if (player.size === 1) {
        map.tiles[ty][tx] = '.';
        this.addScore(50, bx, by);
        G.Audio.sfx('brick');
        for (let k = 0; k < 4; k++) {
          this.particles.push(new Particle(bx + 4 + (k % 2) * 8, by + 4 + Math.floor(k / 2) * 8,
            (k % 2 ? 1 : -1) * (0.8 + Math.random()), -2.5 - Math.random() * 1.5, '#b85c20', 50, 3));
        }
        /* 碎砖震死上方敌人 */
        for (const e of this.enemies) {
          if (!e.dead && e.type !== 'boss' && e.y + e.h >= by - 4 && e.y + e.h <= by + 4 &&
              e.x + e.w > bx && e.x < bx + 16) {
            e.remove = true;
            this.comboKill(e, e.x, e.y);
          }
        }
      } else {
        this.bumps[tx + ',' + ty] = 12;
        G.Audio.sfx('bump');
      }
      break;
    default:
      G.Audio.sfx('bump');
  }
};
World.prototype.popCoin = function (bx, by) {
  this.coinsPop = this.coinsPop || [];
  const cp = new CoinPop(bx + 3, by - 10);
  this.particles.push(cp);   // 复用粒子列表（有 update/draw）
  this.addScore(G.PT.COIN, bx, by - 8);
  this.game.addCoin();
  G.Audio.sfx('coin');
};

World.prototype.addScore = function (n, x, y) {
  this.game.addScore(n);
  if (x !== undefined) this.popups.push(new Popup(x, y, '' + n));
};
/* 踩敌连击计分 */
World.prototype.comboKill = function (ent, x, y) {
  const p = this.player;
  const table = [100, 200, 400, 800, 1000];
  const idx = Math.min(p.combo, table.length - 1);
  p.combo++;
  if (p.combo > table.length) {
    this.game.addLife();
    this.popups.push(new Popup(x, y - 8, '1UP'));
    G.Audio.sfx('oneup');
  } else {
    this.addScore(table[idx], x, y - 8);
  }
  G.Audio.sfx('stomp');
  this.puff(x, y + 8);
};
World.prototype.puff = function (x, y) {
  for (let k = 0; k < 5; k++)
    this.particles.push(new Particle(x, y, (Math.random() - 0.5) * 1.6, -Math.random() * 1.5, '#ffffff', 18, 2));
};

World.prototype.killPlayer = function (instant) {
  const p = this.player;
  if (p.state === 'dying' || this.over) return;
  p.state = 'dying';
  p.stateT = 0;
  p.vy = -7;
  p.vx = 0;
  this.over = true;
  G.Audio.stopSong();
  G.Audio.setSong('die');
  G.Audio.sfx('die');
};

World.prototype.onBossDefeated = function () {
  this.bossFight = false;
  this.bossVictory = true;
  this.bossVictoryT = 0;
  this.game.onBossDown();
  for (let k = 0; k < 14; k++)
    this.particles.push(new Particle(this.boss.x + 20, this.boss.y + 16,
      (Math.random() - 0.5) * 4, -Math.random() * 4, k % 2 ? '#ffd800' : '#ff9a3c', 60, 3));
};

/* ---------- 主更新 ---------- */
World.prototype.update = function () {
  const map = this.map, p = this.player;

  if (p.state !== 'dying' && p.state !== 'flag' && p.state !== 'clear-walk') {
    /* 时间（过关演出期间暂停倒计时） */
    this.timeT++;
    if (this.timeT >= G.TIME_TICK) {
      this.timeT = 0;
      this.time--;
      if (this.time === 100 && !this.timeWarned) { this.timeWarned = true; G.Audio.sfx('timeWarn'); }
      if (this.time <= 0) { this.time = 0; this.killPlayer(true); }
    }
  }

  /* 实体激活（靠近镜头才出现；Boss 只由开战判定激活） */
  for (const e of this.enemies) {
    if (!e.active && !e.remove && e.type !== 'boss' && e.x < this.cam.x + G.VW + 32) e.active = true;
  }
  /* Boss 开战判定 */
  if (this.boss && !this.bossFight && !this.boss.dying && !this.boss.remove) {
    if (p.x > this.boss.x - 190) {
      this.boss.active = true;
      this.bossFight = true;
      this.arenaCam = G.clamp(this.boss.x - G.VW / 2, 0, map.w * 16 - G.VW);
      G.Audio.setSong('boss');
      this.game.onBossStart();
    }
  }

  p.update(this);
  /* Boss 竞技场隐形墙 */
  if (this.bossFight && p.state === 'normal') {
    if (p.x < this.arenaCam + 6) { p.x = this.arenaCam + 6; p.vx = Math.max(0, p.vx); }
    if (p.x + p.w > this.arenaCam + G.VW - 6) { p.x = this.arenaCam + G.VW - 6 - p.w; p.vx = Math.min(0, p.vx); }
  }

  /* 敌人 */
  for (const e of this.enemies) {
    if (e.remove || !e.active) continue;
    e.update(this);
  }
  /* 平台 */
  for (const pl of this.platforms) pl.update(this);
  /* 道具 */
  for (const it of this.items) it.update(this);
  /* 火球 */
  for (const f of this.fireballs) f.update(this);
  for (const b of this.eballs) b.update(this);

  /* 碰撞交互 */
  if (p.state === 'normal' && p.transformT === 0) {
    this.playerEnemies();
    this.playerItems();
    this.playerCoins();
    this.playerHazards();
  }
  this.fireballsEnemies();

  /* 粒子 */
  for (const pt of this.particles) pt.update();
  for (const pp of this.popups) pp.update();

  /* 清理 */
  this.enemies = this.enemies.filter(function (e) { return !e.remove; });
  this.items = this.items.filter(function (e) { return !e.remove; });
  this.fireballs = this.fireballs.filter(function (e) { return !e.remove; });
  this.eballs = this.eballs.filter(function (e) { return !e.remove; });
  this.particles = this.particles.filter(function (e) { return !e.remove; });
  this.popups = this.popups.filter(function (e) { return !e.remove; });
  this.coins = this.coins.filter(function (c) { return !c.got; });

  /* 顶砖动画计时 */
  for (const k in this.bumps) {
    this.bumps[k]--;
    if (this.bumps[k] <= 0) delete this.bumps[k];
  }

  /* 旗杆判定 */
  if (p.state === 'normal' && !this.flagDone && map.flagX > 0) {
    const poleX = map.flagX * 16 + 6;
    if (p.x + p.w > poleX && p.x < poleX + 8 && p.y + p.h > 6 * 16) {
      this.flagDone = true;
      p.startFlag(this);
      this.game.onFlag();
    }
  }
  /* Boss 关：击败 Boss 即清版 */
  if (this.boss && this.boss.dying && this.boss.remove && !this.flagDone) {
    this.flagDone = true;
    this.game.onFlag();
  }
  if (this.bossVictory) this.bossVictoryT++;

  /* 相机 */
  let target = p.x - G.VW * 0.42;
  if (this.bossFight) target = this.arenaCam;
  this.cam.x = G.clamp(G.lerp(this.cam.x, target, 0.12), 0, Math.max(0, map.w * 16 - G.VW));
};

/* 玩家 vs 敌人 */
World.prototype.playerEnemies = function () {
  const p = this.player;
  for (const e of this.enemies) {
    if (e.remove || e.dead || (e.flatT > 0)) continue;
    if (e.type === 'spout' || e.type === 'movplat') continue;
    if (e.type === 'boss' && e.dying) continue;
    if (!G.aabb(p, e)) continue;

    if (p.starT > 0 && e.type !== 'boss') {       // 无敌星撞杀
      e.remove = true;
      this.addScore(200, e.x, e.y);
      this.puff(e.x + 4, e.y + 4);
      G.Audio.sfx('kick');
      continue;
    }

    const falling = p.vy > 0.5;
    const above = p.y + p.h - p.vy <= e.y + 4;
    if (falling && above) {
      /* 踩踏 */
      if (e.type === 'boss') {
        if (!e.dying && e.flashT <= 0) { e.damage(this, true); p.vy = -6.5; }
        else p.vy = -5;
      } else {
        e.stomp(this, p);
        p.vy = G.Input.down.jump ? -6.8 : -4.4;
      }
    } else {
      /* 侧面接触 */
      if (e.type === 'koopa' && e.mode === 'shell') {
        e.mode = 'slide';
        e.vx = 3.4 * (p.x + p.w / 2 < e.x + e.w / 2 ? 1 : -1);
        e.wakeT = 0;
        this.addScore(400, e.x, e.y);
        G.Audio.sfx('kick');
      } else if (e.type === 'boss') {
        p.hurt(this);
      } else {
        p.hurt(this);
      }
    }
  }
};
/* 火球 vs 敌人 */
World.prototype.fireballsEnemies = function () {
  for (const f of this.fireballs) {
    if (f.remove) continue;
    for (const e of this.enemies) {
      if (e.remove || e.dead || e.flatT > 0 || e.type === 'spout' || e.type === 'movplat') continue;
      if (e.type === 'boss') {
        if (!e.dying && G.aabb(f, e)) { e.damage(this, false); f.remove = true; break; }
        continue;
      }
      if (e.type === 'koopa' && e.mode !== 'walk') continue;  // 火球打不碎壳
      if (G.aabb(f, e)) {
        e.remove = true;
        this.addScore(G.PT.FIREKILL, e.x, e.y);
        this.puff(e.x + 4, e.y + 4);
        G.Audio.sfx('kick');
        f.remove = true;
        break;
      }
    }
  }
  /* 滑动壳撞敌人 */
  for (const e of this.enemies) {
    if (e.remove || e.type !== 'koopa' || e.mode !== 'slide') continue;
    for (const o of this.enemies) {
      if (o === e || o.remove || o.dead || o.type === 'boss' || o.type === 'spout' || o.type === 'movplat') continue;
      if (o.type === 'koopa' && o.mode !== 'walk') continue;
      if (G.aabb(e, o)) {
        o.remove = true;
        this.addScore(200, o.x, o.y);
        this.puff(o.x + 4, o.y + 4);
        G.Audio.sfx('kick');
      }
    }
  }
};
/* 玩家 vs 道具 */
World.prototype.playerItems = function () {
  const p = this.player;
  for (const it of this.items) {
    if (it.remove || !G.aabb(p, it)) continue;
    it.remove = true;
    if (it instanceof Mushroom) {
      if (it.kind === '1up') {
        this.game.addLife();
        this.popups.push(new Popup(it.x, it.y - 6, '1UP'));
        G.Audio.sfx('oneup');
      } else {
        this.addScore(G.PT.ITEM, it.x, it.y - 6);
        p.grow(this);
      }
    } else if (it instanceof Flower) {
      this.addScore(G.PT.ITEM, it.x, it.y - 6);
      p.upgrade(this);
    } else if (it instanceof Star) {
      this.addScore(G.PT.ITEM, it.x, it.y - 6);
      p.starT = 600;
      G.Audio.setSong('star');
    }
  }
};
/* 玩家 vs 场景金币 */
World.prototype.playerCoins = function () {
  const p = this.player;
  for (const c of this.coins) {
    if (c.got) continue;
    if (p.x < c.x + c.w && p.x + p.w > c.x && p.y < c.y + c.h && p.y + p.h > c.y) {
      c.got = true;
      this.addScore(G.PT.COIN, c.x - 2, c.y - 6);
      this.game.addCoin();
      G.Audio.sfx('coin');
      this.puff(c.x + 5, c.y + 5);
    }
  }
};
/* 玩家 vs 敌方火弹 */
World.prototype.playerHazards = function () {
  const p = this.player;
  for (const b of this.eballs) {
    if (!b.remove && G.aabb(p, b)) { p.hurt(this); break; }
  }
};

G.World = World;
