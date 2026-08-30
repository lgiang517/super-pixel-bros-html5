/* levels.js — 6 关卡字符地图（每字符 = 1 个 16×16 瓦片，18 行固定高）
   图例：# 地面 o 石块 B 砖块 ? 金币?块 M 蘑菇?块 F 火花?块 S 星星?块
         U 1UP砖 $ 金币砖 C 金币 () 管道顶 [] 管道身 - 平台 ^ 尖刺
         ~ 岩浆面 L 岩浆体 | 旗杆 Q 杆顶 D 城堡
         g 板栗仔 k 龟壳怪 v 蝙蝠 f 喷火口 Z Boss W 横向移动台 V 纵向移动台 */
'use strict';

(function () {
  /* 生成一个关卡块：def = {行号: 字符串}，未给的行默认空白，16/17 行默认地面 */
  function mk(w, def) {
    def = def || {};
    const rows = [];
    for (let j = 0; j < 18; j++) {
      let s = def[j] || '';
      if (s.length > w) s = s.substring(0, w);
      while (s.length < w) s += ' ';
      rows.push(s);
    }
    if (def[16] === undefined) rows[16] = new Array(w + 1).join('#');
    if (def[17] === undefined) rows[17] = new Array(w + 1).join('#');
    return rows;
  }
  const W = 16;
  function join(blocks) {
    const rows = [];
    for (let j = 0; j < 18; j++) rows.push(blocks.map(function (b) { return b[j]; }).join(''));
    return rows;
  }
  const CEIL = { 0: '################', 1: '################' };              // 地下天花板
  const SCEIL = { 0: 'oooooooooooooooo', 1: 'oooooooooooooooo' };          // 城堡天花板
  function withCeil(def) { const d = Object.assign({}, CEIL, def || {}); return d; }
  function withSCeil(def) { const d = Object.assign({}, SCEIL, def || {}); return d; }

  /* 旗杆块：stairs 参数 = 台阶高度数组（左→右，从第 2 列起），poleCol 旗杆列 */
  function flagBlock(ceiled, stairsH, poleCol) {
    const def = {};
    const n = stairsH.length;
    for (let k = 0; k < n; k++) {
      const col = 2 + k, top = 16 - stairsH[k];
      for (let j = top; j <= 15; j++) def[j] = setCol(def[j] || '', col, 'o');
    }
    const qRow = 16 - stairsH[n - 1] - 2;   // 杆顶在台阶顶上方 2 格
    def[qRow] = setCol(def[qRow] || '', poleCol, 'Q');
    for (let j = qRow + 1; j <= 14; j++) def[j] = setCol(def[j] || '', poleCol, '|');
    def[15] = setCol(def[15] || '', poleCol, 'o');
    return mk(W, ceiled ? withCeil(def) : def);
  }
  function setCol(s, col, ch) {
    const a = s.split('');
    while (a.length < col) a.push(' ');
    a[col] = ch;
    return a.join('');
  }

  /* ============ 1-1 绿色草原 ============ */
  const L11 = join([
    mk(W),                                                        // 起步平地
    mk(W, { 12: '  ?M?           ', 15: '        g       ' }),    // 首个?块+敌人
    mk(W, { 14: '   ()           ', 15: '   []   g       ' }),    // 矮水管
    mk(W, { 10: ' CCC            ', 12: ' BBB            ',
             14: '      ()        ', 15: '      []   g    ' }),   // 砖排+矮水管
    mk(W, { 10: '       CCC      ', 12: '       BBB      ',
             13: '  ()            ', 14: '  []            ', 15: '  []        g   ' }), // 高水管+砖排
    mk(W, { 12: '    B$BS        ', 15: '        g       ',
             16: '  ##############', 17: '  ##############' }),   // 小沟+砖排(金币/星星)
    mk(W, { 9:  '   CCCC         ', 10: '   k            ',
             11: '   ----         ',
             16: '   #############', 17: '   #############' }),   // 沟+空中平台(龟)
    mk(W, { 12: '     o  o       ', 13: '    oo  oo      ',
             14: '   ooo  ooo     ', 15: '  oooo  oooo    ',
             16: '######  ########', 17: '######  ########' }),  // 双阶跳台+沟
    mk(W, { 15: '      k         ', 13: '     CCCC       ' }),    // 平地+龟
    mk(W, { 12: ' BUB M          ', 15: '  g   g         ' }),    // 砖排(1UP)
    mk(W, { 10: '   CCC          ', 14: '  ()            ', 15: '  []   g        ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7, 8], 11),               // 终点台阶+旗杆
    mk(W, { 15: '   D            ' })                             // 城堡
  ]);

  /* ============ 1-2 草原山丘 ============ */
  const L12 = join([
    mk(W, { 15: '            g   ' }),
    mk(W, { 10: '   CCC          ',
             16: '  ##############', 17: '  ##############' }),   // 沟+空中金币
    mk(W, { 8:  '        CCC     ', 9:  '        ---     ',
             11: '     ---        ', 13: '  ---           ',
             15: '  g          g  ' }),                        // 云台爬升
    mk(W, { 8:  '     CCCC       ', 10: '     k          ',
             11: '    ------      ',
             16: '######   #######', 17: '######   #######' }),  // 高台龟+沟
    mk(W, { 12: '    W           ',
             16: '####        ####', 17: '####        ####' }),  // 移动平台过宽沟
    mk(W, { 12: ' B$BMB          ', 15: '  g  g          ' }),
    mk(W, { 12: '   o  o         ', 13: '   o  o         ',
             14: '  oo  oo        ', 15: ' ooo  ooo       ',
             16: '####  ##########', 17: '####  ##########' }),  // 上坡-沟-下坡
    mk(W, { 13: '  CCCCCC        ', 14: '  ()            ', 15: '  []      k     ' }),
    mk(W, { 10: '  CCCC          ', 12: '   ----         ',
             16: '###    ###   ###', 17: '###    ###   ###' }),  // 双沟岛
    mk(W, { 15: '  g    g    g   ' }),
    mk(W, { 12: '  BSB           ', 13: '       k        ',
             14: '       ooo      ', 15: '       ooo      ' }), // 石丘+龟+星星
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7], 10),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 2-1 地下洞穴 ============ */
  const L21 = join([
    mk(W, withCeil({ 2: '  CCCCCC        ' })),
    mk(W, withCeil({ 2: ' CCCCCC         ', 12: ' BBBBB          ',
                     13: '     v          ' })),
    mk(W, withCeil({ 11: '  CCCCCCCCCCCCC ', 12: '  BBBBBBBBBBBBB ',
                     14: ' o              ', 15: ' o       g      ' })), // 砖架上层
    mk(W, withCeil({ 11: ' CCCCCC         ', 12: ' BBBBBB         ',
                     13: '       v        ', 15: '          g     ' })),
    mk(W, withCeil({ 13: '       CCC      ', 15: '  ^^  oo  ^^    ' })),  // 尖刺地
    mk(W, withCeil({ 10: 'BBBBBBBBBBBBBBBB', 12: '  C    C    C   ',
                     15: '   oo    oo   g ' })),                     // 砖廊
    mk(W, withCeil({ 12: ' BUBMB          ', 13: '      v         ' })),
    mk(W, withCeil({ 10: '   CCC          ', 15: '     g          ',
                     16: '######   #######', 17: '######   #######' })), // 沟
    mk(W, withCeil({ 13: '      CCC       ', 14: '  ()            ',
                     15: '  []     ^^     ' })),
    mk(W, withCeil({ 12: '     o       v  ', 13: '    oo          ',
                     14: '   ooo          ', 15: '  oooo          ' })), // 石阶

    mk(W, withCeil({ 12: ' B$B$B          ', 15: '   g            ' })),
    flagBlock(true, [1, 2, 3, 4, 5, 6], 9),
    mk(W, withCeil({ 15: '   D            ' }))
  ]);

  /* ============ 2-2 地下深井 ============ */
  const L22 = join([
    mk(W, withCeil({ 13: '  CCCC          ' })),
    mk(W, withCeil({ 13: '     oo         ',
                     15: '    ~~~         ',
                     16: '####LLL#########', 17: '####LLL#########' })), // 岩浆沟
    mk(W, withCeil({ 7:  '             CCC', 8:  '             ---',
                     10: '         ---    ', 12: '     ---        ',
                     14: '  ---           ' })),                   // 向上攀爬
    mk(W, withCeil({ 9:  '  CCCCCCCCC     ', 12: '   ---   ---    ',
                     15: '   ~~~~~~~      ',
                     16: '###LLLLLLL######', 17: '###LLLLLLL######' })), // 高空过岩浆
    mk(W, withCeil({ 5:  '    CCCCCCCCC   ', 6:  '    ---------   ',
                     12: '   V            ' })),                   // 纵向移动台+高台宝币
    mk(W, withCeil({ 13: '  CCCC          ', 15: '   g      ^^^   ' })),
    mk(W, withCeil({ 12: '     W          ',
                     15: '   ~~~~~~       ',
                     16: '###LLLLLL#######', 17: '###LLLLLL#######' })), // 移动台过岩浆
    mk(W, withCeil({ 11: '     o          ', 12: '    oo          ',
                     13: '   ooo          ', 14: '  oooo          ',
                     15: ' ooooo     g    ' })),
    flagBlock(true, [1, 2, 3, 4, 5, 6], 9),
    mk(W, withCeil({ 15: '   D            ' }))
  ]);

  /* ============ 3-1 雪花雪原 ============ */
  const L31 = join([
    mk(W),                                                         // 起步平地
    mk(W, { 12: '  ?M?           ', 15: '        g       ' }),
    mk(W, { 10: '   CCC          ',
             16: '  ##############', 17: '  ##############' }),   // 沟+空中金币
    mk(W, { 12: ' BBB$B          ', 14: '    ()          ',
             15: '    []      g   ' }),                          // 砖排+矮水管
    mk(W, { 9:  '   CCCC         ', 11: '   ----         ',
             16: '   #############', 17: '   #############' }),   // 沟+空中平台
    mk(W, { 12: '    W           ',
             16: '####      ######', 17: '####      ######' }),   // 移动平台过宽沟
    mk(W, { 12: '     o  o       ', 13: '    oo  oo      ',
             14: '   ooo  ooo     ', 15: '  oooo  oooo    ',
             16: '######  ########', 17: '######  ########' }),  // 双阶跳台+沟
    mk(W, { 13: '   CCCC         ', 15: '  g    g        ' }),
    mk(W, { 12: ' B$BUB          ', 13: '      v         ' }),    // 砖排奖励+蝙蝠
    mk(W, { 13: '       k        ',
             14: '       ooo      ', 15: '       ooo      ' }),  // 石丘+龟
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7], 10),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 3-2 冰川峭壁 ============ */
  const L32 = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 10: '   CCC          ', 15: '      g         ',
             16: '   #############', 17: '   #############' }),   // 沟+金币
    mk(W, { 5:  '    CCCCCCCCC   ', 6:  '    ---------   ',
             12: '   V            ' }),                        // 纵向移动台+高台宝币
    mk(W, { 9:  '  CCCCCCCCC     ', 12: '   ---   ---    ',
             16: '###       ######', 17: '###       ######' }),   // 高空平台过宽沟
    mk(W, { 11: '   v     v      ', 15: '      ^^^^      ' }),    // 蝙蝠+尖刺带
    mk(W, { 12: '     W          ',
             16: '####      ######', 17: '####      ######' }),   // 移动平台过宽沟
    mk(W, { 13: '       k        ',
             14: '      ooo       ', 15: '      ooo       ' }),  // 石丘+龟
    mk(W, { 12: ' B$BSB          ', 13: '        v       ' }),   // 星星砖+蝙蝠
    mk(W, { 15: '  g    g    g   ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 4-1 城堡外围 ============ */
  const L41 = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 14: '  CCCC          ', 15: '    f           ' }),          // 喷火口
    mk(W, { 12: '     W          ',
             15: '    ~~~~~       ',
             16: '####LLLLL#######', 17: '####LLLLL#######' }),          // 岩浆+移动台
    mk(W, { 15: '  ^^   k    ^   ' }),                                  // 尖刺+龟
    mk(W, { 11: '   CC      CC   ', 13: '   oo  CC  oo   ',
             12: '   oo      oo   ', 14: '   oo      oo   ',
             15: '   oo  f  oo    ' }),        // 石塔+喷火口
    mk(W, { 12: ' BSB            ', 15: '   g  g         ' }),
    mk(W, { 12: '     W          ',
             15: '   ~~~~  ~~~~   ',
             16: '###LLLL##LLLL###', 17: '###LLLL##LLLL###' }),          // 双岩浆岛
    mk(W, { 14: '   CCCCCC       ', 15: '  f     f       ' }),
    mk(W, { 10: '   C  C  C  C   ', 12: '  -- -- -- --   ',
             16: '##^^^^^^^^^^^^##', 17: '##^^^^^^^^^^^^##' }),          // 尖刺坑平台跳
    mk(W, { 13: '    CCCC        ', 15: '  k    g        ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7], 10),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 4-2 魔王城堡（Boss 关） ============ */
  const L42 = join([
    mk(W, withSCeil({ 13: '  CCCC          ' })),
    mk(W, withSCeil({ 13: '   v     v      ', 15: '      ^^        ' })),
    mk(W, withSCeil({ 12: '     W          ',
                       15: '    ~~~~        ',
                       16: '####LLLL########', 17: '####LLLL########' })),
    mk(W, withSCeil({ 13: '  CCCCCC        ', 15: '   f    f       ' })),
    mk(W, withSCeil({ 10: '   CCC          ', 12: ' BBBBB   v  v   ' })),
    mk(W, withSCeil({ 13: '  CCCC          ' })),                        // 决战前厅
    mk(W, withSCeil({ 15: '        Z       ' })),                        // Boss 竞技场
    mk(W, withSCeil({ 15: '      k         ' })),                        // 竞技场
    mk(W, withSCeil({ 15: '   g           ' })),                         // 竞技场
    mk(W, withSCeil({ 15: '   D            ' }))                         // 胜利(城堡)
  ]);

  /* ============ 1-3 蘑菇森林 ============ */
  const L13 = join([
    mk(W),
    mk(W, { 12: '  ?M?           ', 15: '      g   g     ' }),
    mk(W, { 14: '  ()            ', 15: '  []    g       ' }),
    mk(W, { 10: '  CCCCC         ', 12: ' B$BUB          ', 15: '   g            ' }),
    mk(W, { 10: '  CCC           ', 16: '  ##############', 17: '  ##############' }),
    mk(W, { 13: '   ()           ', 14: '   []           ', 15: '   []      k    ' }),
    mk(W, { 9:  '    CCCC        ', 11: '    ----        ',
            16: '     ###########', 17: '     ###########' }),
    mk(W, { 12: '  F   S         ', 15: '  g   g         ' }),
    mk(W, { 12: '     o  o       ', 13: '    oo  oo      ',
            14: '   ooo  ooo     ', 15: '  oooo  oooo    ',
            16: '######  ########', 17: '######  ########' }),
    mk(W, { 10: '    CCC         ', 14: '   ()           ', 15: '   []           ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7], 10),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 1-4 湖畔小径 ============ */
  const L14 = join([
    mk(W, { 13: '   CCCC         ' }),
    mk(W, { 10: '  CCC           ',
            16: '   #############', 17: '   #############' }),
    mk(W, { 16: '###  ##  ##  ###', 17: '###  ##  ##  ###',
            15: '     g    g     ', 12: '  C  C  C  C    ' }),
    mk(W, { 12: ' BBBM           ', 15: '   g    k       ' }),
    mk(W, { 9:  '   CCCC         ', 11: '   ----         ',
            16: '   #############', 17: '   #############' }),
    mk(W, { 16: '####    ########', 17: '####    ########',
            10: '  CCCC          ' }),
    mk(W, { 14: '  ()            ', 15: '  []     k      ' }),
    mk(W, { 12: '  ?   F         ', 15: '   g     g      ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 2-3 幽暗矿坑 ============ */
  const L23 = join([
    mk(W, withCeil({ 2: '  CCCCCC        ' })),
    mk(W, withCeil({ 11: ' CCCCC          ', 12: ' BBBBB          ', 13: '     v          ' })),
    mk(W, withCeil({ 13: '       CCC      ', 15: '  ^^  oo  ^^    ' })),
    mk(W, withCeil({ 10: 'BBBBBBBBBBBBBBBB', 15: '   oo    oo   g ' })),
    mk(W, withCeil({ 12: ' BUB            ', 13: '      v         ' })),
    mk(W, withCeil({ 10: '   CCC          ',
            16: '######  #########', 17: '######  #########' })),
    mk(W, withCeil({ 12: '     o          ', 13: '    oo          ',
            14: '   ooo          ', 15: '  oooo     ^^   ' })),
    mk(W, withCeil({ 12: ' B$B$B          ', 13: '     CCCCC      ' })),
    mk(W, withCeil({ 13: '    CCCC        ', 15: '  g     g       ' })),
    flagBlock(true, [1, 2, 3, 4, 5, 6], 9),
    mk(W, withCeil({ 15: '   D            ' }))
  ]);

  /* ============ 2-4 水晶地窟 ============ */
  const L24 = join([
    mk(W, withCeil({ 13: '  CCCC    CCC   ' })),
    mk(W, withCeil({ 13: '     oo         ',
            15: '    ~~~         ',
            16: '####LLL#########', 17: '####LLL#########' })),
    mk(W, withCeil({ 14: '  ---           ', 12: '     ---        ',
            10: '         ---    ', 8:  '             ---' })),
    mk(W, withCeil({ 5:  '    CCCCCCCCC   ', 6:  '    ---------   ',
            12: '   V            ' })),
    mk(W, withCeil({ 13: '  CCCC          ', 15: '  g        ^^^  ' })),
    mk(W, withCeil({ 12: '     W          ',
            15: '   ~~~~~~       ',
            16: '###LLLLLL#######', 17: '###LLLLLL#######' })),
    mk(W, withCeil({ 11: '   v            ', 12: ' B$BUB          ' })),
    mk(W, withCeil({ 15: '  ^^   oo   ^^  ' })),
    flagBlock(true, [1, 2, 3, 4, 5, 6], 9),
    mk(W, withCeil({ 15: '   D            ' }))
  ]);

  /* ============ 3-3 暴风雪峰 ============ */
  const L33 = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 10: '  CCC           ',
            16: '   #############', 17: '   #############' }),
    mk(W, { 12: '     o  o       ', 13: '    oo  oo      ',
            14: '   ooo  ooo     ', 15: '  oooo  oooo    ',
            16: '######  ########', 17: '######  ########' }),
    mk(W, { 11: '   v     v      ', 15: '     ^^   ^^    ' }),
    mk(W, { 12: '    W           ',
            16: '####      ######', 17: '####      ######' }),
    mk(W, { 16: '###   ###   ####', 17: '###   ###   ####',
            13: '   CCC   CCC    ' }),
    mk(W, { 12: ' B$BUB          ', 15: '   g    g       ' }),
    mk(W, { 13: '        k       ',
            14: '       ooo      ', 15: '       ooo      ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7], 10),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 3-4 冰封捷径 ============ */
  const L34 = join([
    mk(W, { 12: '  ?   M   F     ', 15: '      g         ' }),
    mk(W, { 10: '  CCC    CCC    ', 16: '  #########  ###', 17: '  #########  ###' }),
    mk(W, { 13: '   CCCCCCCCC    ' }),
    mk(W, { 13: '      k         ',
            14: '      ooo       ', 15: '      ooo       ' }),
    mk(W, { 12: ' U   B$B        ', 15: '   g            ' }),
    mk(W, { 10: '  CCCC  CCCC    ', 16: '   ####   ######', 17: '   ####   ######' }),
    flagBlock(false, [1, 2, 3, 4, 5], 8),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 4-2 城堡回廊 ============ */
  const L4B = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 12: '  BBBBB         ', 15: '    f           ' }),
    mk(W, { 13: '   v      v     ', 15: '      ^^^^      ' }),
    mk(W, { 12: '     W          ',
            15: '    ~~~~        ',
            16: '####LLLL########', 17: '####LLLL########' }),
    mk(W, { 13: '  CCCCCC        ', 15: '   f     f      ' }),
    mk(W, { 11: '   CC      CC   ', 12: '   oo      oo   ',
            13: '   oo  f   oo   ', 14: '   oo      oo   ',
            15: '   oo      oo   ' }),
    mk(W, { 12: ' B$BSB          ', 13: '      v         ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 4-3 高塔哨所 ============ */
  const L4C = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 5:  '    CCCCCCCC    ', 6:  '    --------    ',
            12: '   V            ' }),
    mk(W, { 11: '   v    v       ', 15: '    ^^^^  ^^    ' }),
    mk(W, { 12: '     W          ',
            15: '   ~~~~~~       ',
            16: '###LLLLLL#######', 17: '###LLLLLL#######' }),
    mk(W, { 12: '            k   ', 13: '      o         ',
            14: '     oo      o  ', 15: '    ooo     oo  ' }),
    mk(W, { 12: '  F   ?         ', 15: '   g     g      ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 4-4 城堡桥楼 ============ */
  const L4D = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 13: '  oo oo oooo oo ',
            15: '  ~~~~~~~~~~~~  ',
            16: '##LLLLLLLLLLLL##', 17: '##LLLLLLLLLLLL##' }),
    mk(W, { 11: '   v       v    ', 13: 'oooo ooo oooo   ',
            15: '  ~~~~~~~~~~~~  ',
            16: '##LLLLLLLLLLLL##', 17: '##LLLLLLLLLLLL##' }),
    mk(W, { 15: '  ^^   k    ^^  ' }),
    mk(W, { 12: ' B$BBB          ', 13: '     v          ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 5-1 熔岩山脚 ============ */
  const L5A = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 15: '    ~~~         ',
            16: '####LLL#########', 17: '####LLL#########' }),
    mk(W, { 14: '   ()           ', 15: '   []   g   g   ' }),
    mk(W, { 12: '     W          ',
            15: '   ~~~~~~       ',
            16: '###LLLLLL#######', 17: '###LLLLLL#######' }),
    mk(W, { 15: '    f     ^^    ' }),
    mk(W, { 12: ' B$BMB          ', 15: '  g   g         ' }),
    mk(W, { 13: '   v            ', 10: '      CCC       ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 5-2 火山通道 ============ */
  const L5B = join([
    mk(W, { 13: '  CCCCCC        ' }),
    mk(W, { 15: '  ^^    f       ' }),
    mk(W, { 16: '###LL##LL##LL###', 17: '###LL##LL##LL###',
            12: '   CC  CC  CC   ' }),
    mk(W, { 11: '   v      v     ', 13: '  CCCC          ' }),
    mk(W, { 12: ' BBBBB          ', 15: '  g   g   g     ' }),
    mk(W, { 12: '     W          ',
            15: '   ~~~~~~~~     ',
            16: '##LLLLLLLL######', 17: '##LLLLLLLL######' }),
    mk(W, { 12: '  S   U         ', 15: '     ^^         ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6, 7], 10),
    mk(W, { 15: '   D            ' })
  ]);

  /* ============ 5-3 灰烬高桥 ============ */
  const L5C = join([
    mk(W, { 13: '  CCCC          ' }),
    mk(W, { 11: '   C   C   C    ', 13: 'ooo  oooo  oooo ',
            15: '  ~~~~~~~~~~~~  ',
            16: '##LLLLLLLLLLLL##', 17: '##LLLLLLLLLLLL##' }),
    mk(W, { 12: '     W          ', 15: '    f           ',
            16: '####LLLL########', 17: '####LLLL########' }),
    mk(W, { 13: '   v            ', 15: '  ^^   ^^       ' }),
    mk(W, { 11: '  C    C    C   ', 13: 'oooo  oooooo  oo',
            15: '  ~~~~~~~~~~~~  ',
            16: '##LLLLLLLLLLLL##', 17: '##LLLLLLLLLLLL##' }),
    mk(W, { 12: ' B$B$B          ', 15: '    g    g      ' }),
    flagBlock(false, [1, 2, 3, 4, 5, 6], 9),
    mk(W, { 15: '   D            ' })
  ]);

  /* ================= 解析 ================= */
  function parse(rows) {
    const h = rows.length;
    const w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    const tiles = [], spawns = [];
    let flagX = 0, castleX = w - 6, playerStart = { x: 32, y: 0 };
    for (let j = 0; j < h; j++) {
      const row = rows[j];
      tiles.push(new Array(w));
      for (let i = 0; i < w; i++) {
        const ch = i < row.length ? row[i] : ' ';
        switch (ch) {
          case 'g': spawns.push({ type: 'goomba', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'k': spawns.push({ type: 'koopa', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'v': spawns.push({ type: 'bat', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'f': spawns.push({ type: 'spout', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'Z': spawns.push({ type: 'boss', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'W': spawns.push({ type: 'movH', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'V': spawns.push({ type: 'movV', x: i, y: j }); tiles[j][i] = '.'; break;
          case 'Q': tiles[j][i] = '.'; flagX = i; break;
          case 'D': tiles[j][i] = '.'; castleX = i; break;
          default: tiles[j][i] = (ch === ' ') ? '.' : ch;
        }
      }
    }
    playerStart.y = 16 * 16 - 30;
    return { w: w, h: h, tiles: tiles, spawns: spawns, flagX: flagX, castleX: castleX, playerStart: playerStart };
  }

  G.LEVELS = [
    { id: '1-1', theme: 'overworld', name: '绿色草原', time: 300, rows: L11 },
    { id: '1-2', theme: 'overworld', name: '草原山丘', time: 300, rows: L12 },
    { id: '1-3', theme: 'overworld', name: '蘑菇森林', time: 300, rows: L13 },
    { id: '1-4', theme: 'overworld', name: '湖畔小径', time: 300, rows: L14 },
    { id: '2-1', theme: 'underground', name: '地下洞穴', time: 300, rows: L21 },
    { id: '2-2', theme: 'underground', name: '地下深井', time: 300, rows: L22 },
    { id: '2-3', theme: 'underground', name: '幽暗矿坑', time: 300, rows: L23 },
    { id: '2-4', theme: 'underground', name: '水晶地窟', time: 300, rows: L24 },
    { id: '3-1', theme: 'snow', name: '雪花雪原', time: 300, rows: L31 },
    { id: '3-2', theme: 'snow', name: '冰川峭壁', time: 300, rows: L32 },
    { id: '3-3', theme: 'snow', name: '暴风雪峰', time: 300, rows: L33 },
    { id: '3-4', theme: 'snow', name: '冰封捷径', time: 280, rows: L34 },
    { id: '4-1', theme: 'castle', name: '城堡外围', time: 300, rows: L41 },
    { id: '4-2', theme: 'castle', name: '城堡回廊', time: 300, rows: L4B },
    { id: '4-3', theme: 'castle', name: '高塔哨所', time: 300, rows: L4C },
    { id: '4-4', theme: 'castle', name: '城堡桥楼', time: 300, rows: L4D },
    { id: '5-1', theme: 'volcano', name: '熔岩山脚', time: 300, rows: L5A },
    { id: '5-2', theme: 'volcano', name: '火山通道', time: 300, rows: L5B },
    { id: '5-3', theme: 'volcano', name: '灰烬高桥', time: 300, rows: L5C },
    { id: '5-4', theme: 'volcano', name: '魔王要塞', time: 320, rows: L42 }
  ];
  G.parseLevel = function (idx) {
    const def = G.LEVELS[idx];
    const map = parse(def.rows);
    map.def = def;
    map.theme = G.THEMES[def.theme];
    map.themeName = def.theme;
    return map;
  };
})();
