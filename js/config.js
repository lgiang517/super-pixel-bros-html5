/* config.js — 全局常量：分辨率 / 物理 / 瓦片 / 调色板 */
'use strict';
window.G = {};

G.VW = 512;                 // 内部分辨率宽
G.VH = 288;                 // 内部分辨率高
G.TILE = 16;                // 瓦片尺寸
G.ROWS = 18;                // 地图固定 18 行（正好一屏高，无纵向卷动）
G.FPS = 60;

/* 物理（单位：像素/帧） */
G.GRAV    = 0.36;           // 重力
G.MAXFALL = 7.2;            // 最大下落速度
G.WALK    = 1.62;           // 步行极速
G.RUN     = 2.55;           // 按住加速键极速
G.ACCEL   = 0.11;           // 地面加速度
G.AIR_ACCEL = 0.17;         // 空中操控加速度（要明显灵敏）
G.FRICTION= 0.90;           // 地面摩擦
G.AIR_FRICTION = 0.995;     // 空中几乎不损失动量
G.SKA     = 0.24;           // 转身刹车减速度
G.JUMPV   = 7.45;           // 起跳速度（长按跳更高，松手截断）
G.MIN_JUMP_V = 4.1;         // 松手截断到的最小跳（轻点跳也有约 1.5 格高）
G.COYOTE  = 6;              // 土狼时间（帧）
G.BUFFER  = 7;              // 跳跃预输入（帧）
G.ENEMY_GRAV = 0.30;
G.SHELL_SPEED = 3.4;
G.FIRE_SPEED = 4.4;

/* 计分 */
G.PT = {
  COIN: 100, ITEM: 1000, STOMP_BASE: 100, FIREKILL: 200,
  BOSS: 5000, FLAG_MIN: 100, FLAG_MAX: 5000, TIME_UNIT: 10
};
G.LIVES_START = 3;
G.COINS_FOR_1UP = 100;
G.TIME_PER_LEVEL = 300;     // 游戏时间单位
G.TIME_TICK = 24;           // 每 24 帧 = 1 时间单位（约 0.4 秒）

/* 瓦片字符 → 语义 */
G.T = {
  EMPTY:'.', GROUND:'#', STONE:'o', BRICK:'B', QCOIN:'?', QITEM:'M',
  QFLOWER:'F', QSTAR:'S', BRICK_1UP:'U', BRICK_COIN:'$', COIN:'C',
  PIPE_TL:'(', PIPE_TR:')', PIPE_L:'[', PIPE_R:']',
  PLAT:'-', SPIKE:'^', LAVA:'~', LAVAB:'L',
  POLE:'|', POLE_TOP:'Q', CASTLE:'D',
  SPAWN_G:'g', SPAWN_K:'k', SPAWN_V:'v', SPAWN_F:'f', SPAWN_Z:'Z',
  MOVH:'W', MOVV:'V'
};

/* 瓦片类型分类（解析后内部使用） */
G.TSOLID = new Set(['#','o','B','?','M','F','S','U','$','(',')','[',']','X']);
G.TSEMI  = new Set(['-']);
G.THURT  = new Set(['^','~','L']);   // 尖刺与岩浆直接致死

/* 主题配色（背景/地面/砖块主色） */
G.THEMES = {
  overworld: {
    sky1:'#63a5ff', sky2:'#9cc8ff', ground:'#c86428', groundTop:'#3fae4a',
    groundTop2:'#7ede6a', brick:'#b85c20', stone:'#a8a8b0', dirt:'#8a4418',
    hill:'#3f8f3f', hill2:'#57b257', cloud:'#ffffff', accent:'#ffd800',
    dark:false
  },
  underground: {
    sky1:'#0a0e22', sky2:'#141c3a', ground:'#2a6d3f', groundTop:'#3f9e5a',
    groundTop2:'#63c47c', brick:'#2f7d4a', stone:'#5a6a8a', dirt:'#1e4a2e',
    hill:'#101a3a', hill2:'#182652', cloud:'#233466', accent:'#7cf2ff',
    dark:true
  },
  snow: {
    sky1:'#7c9fd8', sky2:'#cfe0f5', ground:'#5a6b8c', groundTop:'#eef4fb',
    groundTop2:'#ffffff', brick:'#8ca2c8', stone:'#a8b4cc', dirt:'#42527a',
    hill:'#d8e6f5', hill2:'#ffffff', cloud:'#ffffff', accent:'#7cf2ff',
    dark:false
  },
  volcano: {
    sky1:'#2a1014', sky2:'#642820', ground:'#7a4030', groundTop:'#c86a30',
    groundTop2:'#ffb060', brick:'#a04828', stone:'#6a5a58', dirt:'#502818',
    hill:'#38181c', hill2:'#4c2020', cloud:'#5a3028', accent:'#ff9a3c',
    dark:true
  },
  castle: {
    sky1:'#1a1220', sky2:'#3a1c28', ground:'#5c5c68', groundTop:'#787888',
    groundTop2:'#9494a4', brick:'#7c4038', stone:'#6a6a76', dirt:'#3c3c48',
    hill:'#241820', hill2:'#34202c', cloud:'#51303c', accent:'#ff9a3c',
    dark:true
  }
};

/* 关卡顺序（对应 levels.js 索引） */
G.LEVEL_LIST = [
  { id:'1-1', theme:'overworld',  name:'绿色草原' },
  { id:'1-2', theme:'overworld',  name:'草原山丘' },
  { id:'1-3', theme:'overworld',  name:'蘑菇森林' },
  { id:'1-4', theme:'overworld',  name:'湖畔小径' },
  { id:'2-1', theme:'underground',name:'地下洞穴' },
  { id:'2-2', theme:'underground',name:'地下深井' },
  { id:'2-3', theme:'underground',name:'幽暗矿坑' },
  { id:'2-4', theme:'underground',name:'水晶地窟' },
  { id:'3-1', theme:'snow',       name:'雪花雪原' },
  { id:'3-2', theme:'snow',       name:'冰川峭壁' },
  { id:'3-3', theme:'snow',       name:'暴风雪峰' },
  { id:'3-4', theme:'snow',       name:'冰封捷径' },
  { id:'4-1', theme:'castle',     name:'城堡外围' },
  { id:'4-2', theme:'castle',     name:'城堡回廊' },
  { id:'4-3', theme:'castle',     name:'高塔哨所' },
  { id:'4-4', theme:'castle',     name:'城堡桥楼' },
  { id:'5-1', theme:'volcano',    name:'熔岩山脚' },
  { id:'5-2', theme:'volcano',    name:'火山通道' },
  { id:'5-3', theme:'volcano',    name:'灰烬高桥' },
  { id:'5-4', theme:'volcano',    name:'魔王要塞' }
];

G.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
G.lerp  = function (a, b, t) { return a + (b - a) * t; };
G.aabb  = function (a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
};
