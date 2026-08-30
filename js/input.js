/* input.js — 键盘 + 触屏统一输入 */
'use strict';
G.Input = (function () {
  const down = {};        // 持续按住状态：left/right/down/jump/fire/run
  const pressed = {};     // 本帧刚按下（边缘触发）：left/right/down/jump/fire/confirm/back/pause
  let anyKeyCb = null;

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowDown: 'down', KeyS: 'down',
    KeyZ: 'jump', Space: 'jump', KeyK: 'jump',
    KeyX: 'fire', KeyJ: 'fire', KeyL: 'fire',
    ShiftLeft: 'run', ShiftRight: 'run'
  };
  const EDGE_KEYS = {
    Enter: 'confirm', NumpadEnter: 'confirm',
    Escape: 'back', KeyP: 'pause'
  };

  function press(name) {
    if (!down[name]) pressed[name] = true;
    down[name] = true;
  }
  function release(name) { down[name] = false; }

  window.addEventListener('keydown', function (e) {
    if (e.repeat) {
      if (KEYMAP[e.code]) e.preventDefault();
      return;
    }
    G.Audio.unlock();
    const k = KEYMAP[e.code];
    if (k) { press(k); e.preventDefault(); }
    const ek = EDGE_KEYS[e.code];
    if (ek) { pressed[ek] = true; e.preventDefault(); }
    if (e.code === 'KeyM') { pressed.mute = true; }
    if (e.code === 'Escape' || e.code === 'KeyP') pressed.pause2 = true;
    if (anyKeyCb) { const cb = anyKeyCb; anyKeyCb = null; cb(); }
  });
  window.addEventListener('keyup', function (e) {
    const k = KEYMAP[e.code];
    if (k) release(k);
  });
  window.addEventListener('blur', function () {
    for (const k in down) down[k] = false;
  });

  /* ---------- 触屏 ---------- */
  function bindTouch() {
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (!isTouch) return;
    document.body.classList.add('touch');
    down.run = true;   // 触屏没有加速键，默认按加速跑处理
    /* 竖屏提示：根据方向维护 body.portrait */
    const applyOrientation = function () {
      document.body.classList.toggle('portrait', window.innerHeight > window.innerWidth);
    };
    applyOrientation();
    window.addEventListener('resize', applyOrientation);
    window.addEventListener('orientationchange', function () { setTimeout(applyOrientation, 120); });
    /* 屏蔽虚拟按键长按弹出的系统菜单 */
    document.addEventListener('contextmenu', function (e) {
      if (e.target && e.target.closest && e.target.closest('.tbtn, #pause-btn')) e.preventDefault();
    });
    document.querySelectorAll('.tbtn').forEach(function (el) {
      const key = el.dataset.key;
      const onStart = function (e) {
        e.preventDefault();
        G.Audio.unlock();
        el.classList.add('pressed');
        press(key);
        if (anyKeyCb) { const cb = anyKeyCb; anyKeyCb = null; cb(); }
      };
      const onEnd = function (e) {
        e.preventDefault();
        el.classList.remove('pressed');
        release(key);
      };
      el.addEventListener('pointerdown', onStart);
      el.addEventListener('pointerup', onEnd);
      el.addEventListener('pointercancel', onEnd);
      el.addEventListener('pointerleave', onEnd);
    });
    const pb = document.getElementById('pause-btn');
    pb.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      pressed.pause2 = true;
    });
  }

  return {
    down: down,
    pressed: pressed,
    bindTouch: bindTouch,
    /* 游戏帧末尾调用：清除边缘触发 */
    endFrame: function () { for (const k in pressed) delete pressed[k]; },
    /* 菜单"任意键继续"钩子 */
    onAnyKey: function (cb) { anyKeyCb = cb; },
    simulate: press   // 供测试/自动演示使用
  };
})();
