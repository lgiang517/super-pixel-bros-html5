/* sprites.js — 全部美术素材：像素角色/敌人/道具（字符画转画布）+ 程序绘制砖块 + 5×7 像素字体 */
'use strict';
G.Sprites = (function () {

  function cv(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  /* 字符画 → 画布。art: 行字符串数组，pal: {字符:颜色} */
  function px(art, pal) {
    const h = art.length, w = art[0].length;
    const c = cv(w, h), x = c.getContext('2d');
    for (let j = 0; j < h; j++) {
      const row = art[j];
      for (let i = 0; i < row.length; i++) {
        const col = pal[row[i]];
        if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
      }
    }
    return c;
  }
  function flipH(img) {
    const c = cv(img.width, img.height), x = c.getContext('2d');
    x.translate(img.width, 0); x.scale(-1, 1);
    x.drawImage(img, 0, 0);
    return c;
  }
  function both(img) { return { r: img, l: flipH(img) }; }

  /* ================= 玩家（高细节像素小人，14px 宽） ================= */
  const PAL_N = { R: '#e13018', S: '#ffb47b', B: '#5c3000', O: '#2c58c8', Y: '#ffd800', K: '#1a1a1a', W: '#ffffff', H: '#5c3000', s: '#d88a58' };
  const PAL_F = { R: '#ffffff', S: '#ffb47b', B: '#5c3000', O: '#e13018', Y: '#ffd800', K: '#1a1a1a', W: '#ffffff', H: '#5c3000', s: '#d88a58' };
  const PAL_S1 = { R: '#3fae4a', S: '#ffffff', B: '#0a4a1a', O: '#ffd800', Y: '#ff8800', K: '#1a1a1a', W: '#ffffff', H: '#0a4a1a', s: '#c0e8d0' };
  const PAL_S2 = { R: '#ffd800', S: '#ffffff', B: '#a05800', O: '#e13018', Y: '#3fae4a', K: '#1a1a1a', W: '#ffffff', H: '#a05800', s: '#ffe8a0' };
  const STAR_PALS = [PAL_N, PAL_F, PAL_S1, PAL_S2];

  const HEAD = [
    '....RRRRRR....',
    '...RRRRRRRR...',
    '..RRRRRRRRRR..',
    '.RRRRRRRRRRRR.',
    '..BBBSSSSKS...',
    '..BSSSSSSKSS..',
    '..BSSssssSS...',
    '...SBBBBBBS...',
    '....SSSSSS....'
  ];
  const S_IDLE = HEAD.concat([
    '...RRRRRR.....',
    '..RROOOORR....',
    '.WRROYYORRW...',
    '..OOOOOOOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..HHH..HHH....',
    '.HHHH..HHHH...'
  ]);
  const S_WALK1 = HEAD.concat([
    '...RRRRRR.....',
    '..RROOOORR....',
    '..ORROYYORR...',
    '..OOOOOOOO....',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.HHH....HHH...',
    'HHHH....HHHH..'
  ]);
  const S_WALK2 = HEAD.concat([
    '...RRRRRR.....',
    '..RROOOORR....',
    '..ORROYYORR...',
    '..OOOOOOOO....',
    '....OOOO......',
    '....OOOO......',
    '....OOOO......',
    '....HHHH......',
    '...HHHHH......'
  ]);
  const S_JUMP = HEAD.concat([
    '.SS.RRRRRR.SS.',
    '.RRROOOORRR...',
    '.WRROYYORRW...',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '.OOO....OOO...',
    '.HHH....HHH...',
    '.HHH....HHH...',
    '..............'
  ]);
  const S_SKID = HEAD.concat([
    '...RRRRRRSS...',
    '..RROOOORRW...',
    '.WRROYYORR....',
    '..OOOOOOOO....',
    '....OOOO......',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..HHH..HHH....',
    '.HHHH..HHHH...'
  ]);
  const S_DEAD = HEAD.concat([
    '.SS.RRRRRR.SS.',
    '.RRROOOORRR...',
    '..OOOOOOOO....',
    '..OOO..OOO....',
    '..HHH..HHH....',
    '..............',
    '..............',
    '..............',
    '..............'
  ]);

  /* 大形态（14×28） */
  const B_TORSO = [
    '...RRRRRR.....',
    '..RRRRRRRR....',
    '..RROOOORR....',
    '.WRROOOORRW...',
    '.WROOYYOORW...',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '..OOOOOOOO....'
  ];
  const B_IDLE = HEAD.concat(B_TORSO, [
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..HHH..HHH....',
    '..HHH..HHH....',
    '.HHHH..HHHH...',
    '.HHHH..HHHH...'
  ]);
  const B_WALK1 = HEAD.concat(B_TORSO, [
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.HHH....HHH...',
    '.HHH....HHH...',
    'HHHH....HHHH..',
    '..............'
  ]);
  const B_WALK2 = HEAD.concat(B_TORSO, [
    '....OOOO......',
    '....OOOO......',
    '....OOOO......',
    '....OOOO......',
    '....OOOO......',
    '....OOOO......',
    '....HHHH......',
    '....HHHH......',
    '...HHHHH......',
    '..............'
  ]);
  const B_JUMP = HEAD.concat([
    '.SS.RRRRRR.SS.',
    '.RRRROOOORRRR.',
    '.WRROOOORRW...',
    '..OOOYYOOO....',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '..OOOOOOOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '.OOO....OOO...',
    '.OOO....OOO...',
    '.HHH....HHH...',
    '.HHH....HHH...',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............'
  ]);
  const B_CROUCH = HEAD.concat([
    '..OOOOOOOO....',
    '.OOOYYOOO.....',
    '..OOOOOOOO....',
    '..OOO..OOO....',
    '..OOO..OOO....',
    '..HHH..HHH....',
    '.HHHH..HHHH...',
    '..............',
    '..............',
    '..............',
    '..............'
  ]);

  function buildPlayerSet() {
    const arts = { idle: S_IDLE, walk1: S_WALK1, walk2: S_WALK2, jump: S_JUMP, skid: S_SKID, dead: S_DEAD };
    const bigArts = { idle: B_IDLE, walk1: B_WALK1, walk2: B_WALK2, jump: B_JUMP, skid: B_WALK2, crouch: B_CROUCH, dead: S_DEAD };
    const out = { small: [], big: [] };
    for (let p = 0; p < STAR_PALS.length; p++) {
      const pal = STAR_PALS[p];
      out.small[p] = {}; out.big[p] = {};
      for (const k in arts) out.small[p][k] = both(px(arts[k], pal));
      for (const k in bigArts) out.big[p][k] = both(px(bigArts[k], pal));
    }
    return out;
  }

  /* ================= 敌人 ================= */
  const PAL_G = { N: '#a85820', n: '#6b3400', W: '#ffffff', K: '#1a1a1a' };
  const GOOMBA1 = [
    '....NNNNNN....',
    '...NNNNNNNN...',
    '..NNNNNNNNNN..',
    '.NNWWNNNNWWNN.',
    '.NWWKWNNWKWWN.',
    'NNWWKWNNWKWWNN',
    'NNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNN',
    '.NNNNNNNNNNNN.',
    '..nnnnnnnnnn..',
    '.nnnn....nnnn.',
    'nnnnn....nnnnn'
  ];
  const GOOMBA2 = [
    '....NNNNNN....',
    '...NNNNNNNN...',
    '..NNNNNNNNNN..',
    '.NNWWNNNNWWNN.',
    '.NWWKWNNWKWWN.',
    'NNWWKWNNWKWWNN',
    'NNNNNNNNNNNNNN',
    'NNNNNNNNNNNNNN',
    '.NNNNNNNNNNNN.',
    '..nnnnnnnnnn..',
    'nnnn......nnnn',
    'nnn........nnn'
  ];
  const GOOMBA_FLAT = [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '.NNNNNNNNNNNN.',
    'NNNNNNNNNNNNNN',
    'NNWKWNNNNWKWNN',
    '.nnnnnnnnnnnn.',
    'nnnnn....nnnnn',
    'nnnnn....nnnnn'
  ];
  const PAL_K = { G: '#3fae4a', g: '#2a7d34', C: '#ffd800', c: '#c88800', W: '#ffffff', K: '#1a1a1a' };
  const KOOPA1 = [
    '.........CC.',
    '........CCCC',
    '........CKCC',
    '.GGGGG..CCCC',
    'GGGGGGGG.CC.',
    'GgGGGGGGg...',
    'GWGGGGGGg...',
    'GWGGGGGGg...',
    'GgGGGGGGg...',
    '.GGGGGGGg...',
    '..CCCCCC....',
    '..CC..CC....',
    '..CC..CC....',
    '.CCC..CCC...'
  ];
  const KOOPA2 = [
    '.........CC.',
    '........CCCC',
    '........CKCC',
    '.GGGGG..CCCC',
    'GGGGGGGG.CC.',
    'GgGGGGGGg...',
    'GWGGGGGGg...',
    'GWGGGGGGg...',
    'GgGGGGGGg...',
    '.GGGGGGGg...',
    '..CCCCCC....',
    '...CC..CC...',
    '...CC..CC...',
    '..CCC..CCC..'
  ];
  const SHELL = [
    '.GGGGGGGG...',
    'GGGGGGGGGG..',
    'GWGGGGGGGG..',
    'GWGGGGGGGg..',
    'GgGGGGGGGg..',
    '.GGGGGGGGg..',
    '.WWWWWWWWW..',
    '..WWWWWWW...'
  ];
  const SHELL_LEGS = [
    '...cc..cc...',
    '..ccc..ccc..'
  ];
  /* 飞行怪（蝙蝠） */
  const PAL_V = { P: '#8a4ac8', p: '#5c2c8c', W: '#ffffff', K: '#1a1a1a', E: '#ffd800' };
  const BAT1 = [
    'P..........P',
    'PP...PP...PP',
    'PPP.PPPP.PPP',
    '.PPPPPPPPPP.',
    '.PWWPPPPWWP.',
    '..PWKPPKWP..',
    '..PPPPPPPP..',
    '...PPPPPP...',
    '....P..P....'
  ];
  const BAT2 = [
    '............',
    '.....PP.....',
    '....PPPP....',
    '.PPPPPPPPPP.',
    '.PWWPPPPWWP.',
    '..PWKPPKWP..',
    '..PPPPPPPP..',
    '..P.PPPP.P..',
    '.P...PP...P.'
  ];
  /* Boss（24×18 大魔王） */
  const PAL_Z = { G: '#3fae4a', g: '#2a7d34', Y: '#ffd800', W: '#ffffff', K: '#1a1a1a', R: '#e13018' };
  const BOSS1 = [
    '..............WW........',
    '.............WRRW.......',
    '............RRGGGG......',
    '..WW.......GGGGGGG......',
    '..GWW.....GGGGGGGGG.....',
    '..GGWW...GGKGGGGGGGG....',
    '..GGGWW..GGGGGGGGGGG....',
    '..GGGGG..GGGGWWWWWGG....',
    '..GGGGGGGGGGGGWWWWG.....',
    '..GGGGGGGGGGGGGGGG......',
    '..GGYYYYYYYYYYGGG.......',
    '..GYYYYYYYYYYYYG........',
    '..GYYYYYYYYYYYYG........',
    '..GGYYYYYYYYYYGG........',
    '...GGGGGGGGGGGG.........',
    '...YYY...YYY............',
    '...YYY...YYY............',
    '..YYYY...YYYY...........'
  ];
  const BOSS2 = [
    '..............WW........',
    '.............WRRW.......',
    '............RRGGGG......',
    '..WW.......GGGGGGG......',
    '..GWW.....GGGGGGGGG.....',
    '..GGWW...GGKGGGGGGGG....',
    '..GGGWW..GGGGGGGGGGG....',
    '..GGGGG..GGGGWWWWWGG....',
    '..GGGGGGGGGGGGWWWWG.....',
    '..GGGGGGGGGGGGGGGG......',
    '..GGYYYYYYYYYYGGG.......',
    '..GYYYYYYYYYYYYG........',
    '..GYYYYYYYYYYYYG........',
    '..GGYYYYYYYYYYGG........',
    '...GGGGGGGGGGGG.........',
    '..YYY.....YYY...........',
    '..YYY.....YYY...........',
    '.YYYY.....YYYY..........'
  ];

  /* ================= 道具 ================= */
  const MUSH_CAP = [
    '....RRRRRR....',
    '..RRWWRRWWRR..',
    '.RRWWRRRRWWRR.',
    'RRWWRRRRRRWWRR',
    'RRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRR',
    '.SSSSSSSSSSSS.',
    '.SSKSSSSKSSS..',
    '.SSSSSSSSSSSS.',
    '..SSSSSSSSSS..'
  ];
  const PAL_M = { R: '#e13018', W: '#ffffff', S: '#ffcc99', K: '#1a1a1a' };
  const PAL_1UP = { R: '#3fae4a', W: '#ffffff', S: '#ffcc99', K: '#1a1a1a' };
  const PAL_IT = { R: '#ff8800', W: '#ffffff', Y: '#ffd800', G: '#3fae4a', K: '#1a1a1a' };
  const FLOWER = [
    '..RRRRRR....',
    '.RRYYYYRR...',
    '.RRYWWYRR...',
    '.RRYYYYRR...',
    '..RRRRRR....',
    '.....GG.....',
    '..G..GG..G..',
    '..GG.GG.GG..',
    '...GGGGGG...',
    '.....GG.....'
  ];
  const STAR = [
    '.....YY.....',
    '.....YY.....',
    '....YYYY....',
    'YYYKYYYYKYYY',
    '.YYYYYYYYYY.',
    '..YYYYYYYY..',
    '..YYYYYYYY..',
    '.YYYY..YYYY.',
    '.YYY....YYY.',
    'YY........YY'
  ];
  const PAL_ST = { Y: '#ffd800', K: '#1a1a1a' };
  const COIN_A = [
    '...yyyy...',
    '..yYYYYy..',
    '.yYWYYYYy.',
    '.yYWYYYYy.',
    '.yYYYYYYy.',
    '.yYYYYYYy.',
    '.yYYYYYYy.',
    '.yYYYYYYy.',
    '..yYYYYy..',
    '...yyyy...'
  ];
  const COIN_B = [
    '....yy....',
    '...yYYy...',
    '...yYYy...',
    '...yYYy...',
    '...yYYy...',
    '...yYYy...',
    '...yYYy...',
    '...yYYy...',
    '...yYYy...',
    '....yy....'
  ];
  const COIN_C = [
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....',
    '....Y.....'
  ];
  const PAL_CN = { Y: '#ffd800', y: '#c88800', W: '#fff8d0' };
  const FIREBALL_A = [
    '..RRRR..',
    '.RYYYYR.',
    'RYYWWYYR',
    'RYYWWYYR',
    'RYYYYYYR',
    '.RYYYYR.',
    '..RRRR..'
  ];
  const FIREBALL_B = [
    '..RRRR..',
    '.RRYYRR.',
    'RRRWWYRR',
    'RRYWWRRR',
    'RRYYYYRR',
    '.RRYYRR.',
    '..RRRR..'
  ];
  const PAL_FB = { R: '#e13018', Y: '#ff9a3c', W: '#fff8d0' };
  const PAL_FB2 = { R: '#ff9a3c', Y: '#ffd800', W: '#ffffff' };
  /* 敌人火弹 */
  const EBALL = [
    '..OOOO..',
    '.OYYYYO.',
    'OYWWYYO.' ,
    'OYYYYYO.',
    '.OYYOO..',
    '..OOO...'
  ];
  const PAL_EB = { O: '#e13018', Y: '#ffd800', W: '#ffffff' };

  /* ================= 5×7 像素字体 ================= */
  const FONT = {
    '0':'01110 10001 10011 10101 11001 10001 01110','1':'00100 01100 00100 00100 00100 00100 01110',
    '2':'01110 10001 00001 00110 01000 10000 11111','3':'11111 00010 00100 00010 00001 10001 01110',
    '4':'00010 00110 01010 10010 11111 00010 00010','5':'11111 10000 11110 00001 00001 10001 01110',
    '6':'00110 01000 10000 11110 10001 10001 01110','7':'11111 00001 00010 00100 01000 01000 01000',
    '8':'01110 10001 10001 01110 10001 10001 01110','9':'01110 10001 10001 01111 00001 00010 01100',
    'A':'01110 10001 10001 11111 10001 10001 10001','B':'11110 10001 10001 11110 10001 10001 11110',
    'C':'01110 10001 10000 10000 10000 10001 01110','D':'11110 10001 10001 10001 10001 10001 11110',
    'E':'11111 10000 10000 11110 10000 10000 11111','F':'11111 10000 10000 11110 10000 10000 10000',
    'G':'01110 10001 10000 10111 10001 10001 01111','H':'10001 10001 10001 11111 10001 10001 10001',
    'I':'01110 00100 00100 00100 00100 00100 01110','J':'00111 00010 00010 00010 00010 10010 01100',
    'K':'10001 10010 10100 11000 10100 10010 10001','L':'10000 10000 10000 10000 10000 10000 11111',
    'M':'10001 11011 10101 10101 10001 10001 10001','N':'10001 11001 10101 10011 10001 10001 10001',
    'O':'01110 10001 10001 10001 10001 10001 01110','P':'11110 10001 10001 11110 10000 10000 10000',
    'Q':'01110 10001 10001 10001 10101 10010 01101','R':'11110 10001 10001 11110 10100 10010 10001',
    'S':'01111 10000 10000 01110 00001 00001 11110','T':'11111 00100 00100 00100 00100 00100 00100',
    'U':'10001 10001 10001 10001 10001 10001 01110','V':'10001 10001 10001 10001 10001 01010 00100',
    'W':'10001 10001 10001 10101 10101 11011 10001','X':'10001 10001 01010 00100 01010 10001 10001',
    'Y':'10001 10001 01010 00100 00100 00100 00100','Z':'11111 00001 00010 00100 01000 10000 11111',
    '-':'00000 00000 00000 01110 00000 00000 00000','.':'00000 00000 00000 00000 00000 01100 01100',
    '!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00110 00100 00000 00100',
    ':':'00000 01100 01100 00000 01100 01100 00000','/':'00001 00010 00010 00100 01000 01000 10000',
    'x':'00000 10001 01010 00100 01010 10001 00000','+':'00000 00100 00100 11111 00100 00100 00000',
    '>':'10000 01000 00100 00010 00100 01000 10000','<':'00010 00100 01000 10000 01000 00100 00010',
    "'":'00100 00100 00000 00000 00000 00000 00000',',':'00000 00000 00000 00000 01100 00100 01000',
    '(':'00010 00100 01000 01000 01000 00100 00010',')':'01000 00100 00010 00010 00010 00100 01000'
  };
  /* 像素文字（含简单阴影），返回占用宽度 */
  function drawText(ctx, str, x, y, color, scale, shadow) {
    scale = scale || 1;
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const g = FONT[ch];
      if (g && ch !== ' ') {
        const rows = g.split(' ');
        if (shadow) {
          ctx.fillStyle = shadow;
          for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++)
            if (rows[j][i] === '1') ctx.fillRect(cx + i * scale + scale, y + j * scale + scale, scale, scale);
        }
        ctx.fillStyle = color;
        for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++)
          if (rows[j][i] === '1') ctx.fillRect(cx + i * scale, y + j * scale, scale, scale);
      }
      cx += 6 * scale;
    }
    return cx - x;
  }
  function textWidth(str, scale) { return str.length * 6 * (scale || 1); }

  /* ================= 程序绘制瓦片 ================= */
  function buildTiles(theme) {
    const T = {};
    function tile(fn) {
      const c = cv(16, 16), x = c.getContext('2d');
      fn(x);
      return c;
    }
    function speckle(x, color, n, seedX, seedY) {
      x.fillStyle = color;
      let s = seedX || 7;
      for (let i = 0; i < n; i++) {
        s = (s * 31 + 17) % 251;
        const px = s % 14 + 1;
        s = (s * 31 + 17) % 251;
        const py = (s % 12) + (seedY || 4);
        x.fillRect(px, py, 2, 2);
      }
    }
    T.groundTop = tile(function (x) {
      x.fillStyle = theme.dirt; x.fillRect(0, 0, 16, 16);
      x.fillStyle = theme.groundTop; x.fillRect(0, 0, 16, 5);
      x.fillStyle = theme.groundTop2; x.fillRect(0, 0, 16, 1);
      x.fillStyle = theme.groundTop;
      x.fillRect(2, 5, 2, 2); x.fillRect(9, 5, 3, 2); x.fillRect(14, 5, 2, 1);
      speckle(x, 'rgba(0,0,0,0.25)', 5, 11, 7);
    });
    T.groundFill = tile(function (x) {
      x.fillStyle = theme.ground; x.fillRect(0, 0, 16, 16);
      x.fillStyle = theme.dirt; x.fillRect(0, 0, 16, 1);
      speckle(x, 'rgba(0,0,0,0.22)', 6, 5, 2);
      speckle(x, 'rgba(255,255,255,0.08)', 3, 9, 3);
    });
    T.stone = tile(function (x) {
      x.fillStyle = theme.stone; x.fillRect(0, 0, 16, 16);
      x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, 0, 16, 2); x.fillRect(0, 0, 2, 16);
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 14, 16, 2); x.fillRect(14, 0, 2, 16);
      x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(3, 3, 10, 10);
    });
    T.brick = tile(function (x) {
      x.fillStyle = theme.brick; x.fillRect(0, 0, 16, 16);
      x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 0, 16, 1);
      x.fillStyle = 'rgba(0,0,0,0.4)';
      x.fillRect(0, 7, 16, 1); x.fillRect(0, 15, 16, 1);
      x.fillRect(7, 0, 1, 7); x.fillRect(3, 8, 1, 7); x.fillRect(12, 8, 1, 7);
    });
    T.used = tile(function (x) {
      x.fillStyle = '#9c5a24'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#6b3400'; x.fillRect(0, 0, 16, 1); x.fillRect(0, 0, 1, 16);
      x.fillStyle = '#c88848'; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
      x.fillStyle = '#6b3400';
      [[2, 2], [12, 2], [2, 12], [12, 12]].forEach(function (p) { x.fillRect(p[0], p[1], 2, 2); });
    });
    T.qblock = [0, 1, 2].map(function (f) {
      return tile(function (x) {
        const glow = f === 1 ? '#ffd800' : '#ffb437';
        x.fillStyle = glow; x.fillRect(0, 0, 16, 16);
        x.fillStyle = '#a04000'; x.fillRect(0, 0, 16, 1); x.fillRect(0, 0, 1, 16);
        x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
        [[2, 2], [12, 2], [2, 12], [12, 12]].forEach(function (p) { x.fillRect(p[0], p[1], 2, 2); });
        /* ? 字形 */
        x.fillStyle = '#7a3000';
        x.fillRect(5, 4, 6, 2); x.fillRect(9, 6, 2, 2); x.fillRect(7, 8, 2, 2); x.fillRect(7, 11, 2, 2);
        x.fillStyle = '#fff8d0';
        x.fillRect(5, 3, 6, 2); x.fillRect(9, 5, 2, 2); x.fillRect(7, 7, 2, 2); x.fillRect(7, 10, 2, 2);
      });
    });
    function pipePart(top) {
      return tile(function (x) {
        x.fillStyle = '#2a9e3c'; x.fillRect(0, 0, 16, 16);
        x.fillStyle = '#7ede6a'; x.fillRect(3, 0, 3, 16);
        x.fillStyle = '#1a6e28'; x.fillRect(0, 0, 2, 16); x.fillRect(13, 0, 3, 16);
        if (top) {
          x.fillStyle = '#2a9e3c'; x.fillRect(0, 0, 16, 5);
          x.fillStyle = '#7ede6a'; x.fillRect(3, 0, 3, 5);
          x.fillStyle = '#1a6e28'; x.fillRect(0, 0, 2, 5); x.fillRect(13, 0, 3, 5);
          x.fillStyle = '#0e4a16'; x.fillRect(0, 4, 16, 1); x.fillRect(0, 0, 16, 1);
        }
      });
    }
    T.pipeTL = pipePart(true); T.pipeTR = pipePart(true);
    T.pipeL = pipePart(false); T.pipeR = pipePart(false);
    T.pipeTR = tile(function (x) {
      x.fillStyle = '#2a9e3c'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#7ede6a'; x.fillRect(1, 0, 2, 16);
      x.fillStyle = '#1a6e28'; x.fillRect(12, 0, 4, 16);
      x.fillStyle = '#0e4a16'; x.fillRect(0, 4, 16, 1); x.fillRect(0, 0, 16, 1);
      x.fillStyle = '#2a9e3c'; x.fillRect(0, 0, 16, 4);
      x.fillStyle = '#7ede6a'; x.fillRect(1, 0, 2, 4);
      x.fillStyle = '#1a6e28'; x.fillRect(12, 0, 4, 4);
    });
    T.plat = tile(function (x) {
      x.fillStyle = '#b8742c'; x.fillRect(0, 0, 16, 8);
      x.fillStyle = '#ffd0a0'; x.fillRect(0, 0, 16, 2);
      x.fillStyle = '#7a4410'; x.fillRect(0, 6, 16, 2);
      x.fillStyle = '#7a4410'; x.fillRect(4, 2, 1, 4); x.fillRect(11, 2, 1, 4);
    });
    T.spike = tile(function (x) {
      x.fillStyle = '#484858'; x.fillRect(0, 12, 16, 4);
      x.fillStyle = '#b0b0c0';
      x.beginPath(); x.moveTo(0, 12); x.lineTo(4, 3); x.lineTo(8, 12); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(8, 12); x.lineTo(12, 3); x.lineTo(16, 12); x.closePath(); x.fill();
      x.fillStyle = '#f0f0ff';
      x.fillRect(3, 5, 1, 3); x.fillRect(11, 5, 1, 3);
    });
    T.lava = [0, 1].map(function (f) {
      return tile(function (x) {
        x.fillStyle = '#e13018'; x.fillRect(0, 0, 16, 16);
        x.fillStyle = '#ff9a3c';
        for (let i = 0; i < 4; i++) {
          const bx = (i * 4 + f * 2) % 16;
          x.fillRect(bx, 0, 4, 2);
          x.fillRect((bx + 2) % 16, 2, 2, 1);
        }
        x.fillStyle = '#ffd800';
        x.fillRect((2 + f * 4) % 14, 4, 2, 2);
        x.fillStyle = '#9c1800';
        x.fillRect(3, 9, 4, 2); x.fillRect(10, 12, 3, 2);
      });
    });
    T.lavaB = tile(function (x) {
      x.fillStyle = '#c82810'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#9c1800'; x.fillRect(2, 3, 4, 2); x.fillRect(9, 8, 5, 2); x.fillRect(5, 13, 3, 2);
    });
    T.pole = tile(function (x) {
      x.fillStyle = '#cfe8cf'; x.fillRect(7, 0, 2, 16);
      x.fillStyle = '#8fbf8f'; x.fillRect(9, 0, 1, 16);
    });
    T.poleTop = tile(function (x) {
      x.fillStyle = '#cfe8cf'; x.fillRect(7, 6, 2, 10);
      x.fillStyle = '#ffd800';
      x.beginPath(); x.arc(8, 3, 3, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#c88800'; x.fillRect(6, 4, 2, 2);
    });
    return T;
  }

  /* 城堡装饰（在旗杆后） */
  function buildCastle(theme) {
    const c = cv(80, 72), x = c.getContext('2d');
    function brickRect(bx, by, bw, bh, col) {
      x.fillStyle = col; x.fillRect(bx, by, bw, bh);
      x.fillStyle = 'rgba(0,0,0,0.3)';
      for (let yy = by; yy < by + bh; yy += 6) x.fillRect(bx, yy, bw, 1);
      for (let yy = by, k = 0; yy < by + bh; yy += 6, k++)
        for (let xx = bx + (k % 2 ? 4 : 0); xx < bx + bw; xx += 8) x.fillRect(xx, yy, 1, 6);
    }
    brickRect(8, 32, 64, 40, theme.stone);
    brickRect(16, 8, 48, 24, theme.stone);
    x.fillStyle = theme.stone;
    for (let i = 0; i < 5; i++) x.fillRect(8 + i * 14, 26, 8, 6);
    for (let i = 0; i < 3; i++) x.fillRect(16 + i * 18, 2, 8, 6);
    x.fillStyle = '#1a1020';
    x.fillRect(32, 48, 16, 24); x.beginPath(); x.arc(40, 48, 8, Math.PI, 0); x.fill();
    x.fillRect(24, 36, 6, 8); x.fillRect(50, 36, 6, 8);
    x.fillStyle = '#ff9a3c'; x.fillRect(26, 38, 2, 2); x.fillRect(52, 38, 2, 2);
    return c;
  }

  /* ================= 组装 ================= */
  const player = buildPlayerSet();
  const SPR = {
    player: player,
    goomba: [both(px(GOOMBA1, PAL_G)), both(px(GOOMBA2, PAL_G))],
    goombaFlat: both(px(GOOMBA_FLAT, PAL_G)),
    koopa: [both(px(KOOPA1, PAL_K)), both(px(KOOPA2, PAL_K))],
    shell: both(px(SHELL, PAL_K)),
    shellLegs: px(SHELL_LEGS, PAL_K),
    bat: [both(px(BAT1, PAL_V)), both(px(BAT2, PAL_V))],
    boss: [both(px(BOSS1, PAL_Z)), both(px(BOSS2, PAL_Z))],
    mushroom: both(px(MUSH_CAP, PAL_M)),
    oneup: both(px(MUSH_CAP, PAL_1UP)),
    flower: both(px(FLOWER, PAL_IT)),
    star: px(STAR, PAL_ST),
    coin: [px(COIN_A, PAL_CN), px(COIN_B, PAL_CN), px(COIN_C, PAL_CN), px(COIN_B, PAL_CN)],
    fireball: [px(FIREBALL_A, PAL_FB), px(FIREBALL_B, PAL_FB2)],
    eball: px(EBALL, PAL_EB)
  };

  return {
    SPR: SPR,
    buildTiles: buildTiles,
    buildCastle: buildCastle,
    drawText: drawText,
    textWidth: textWidth,
    STAR_PAL_N: 4   // star 闪烁用 palette 数量
  };
})();
