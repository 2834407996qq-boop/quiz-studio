(function () {
  'use strict';

  const DATA = window.QUIZ_DATA;
  const appEl = document.getElementById('app');
  if (!DATA || !appEl) {
    if (appEl) appEl.innerHTML = '<p style="padding:24px">题库加载失败，请检查 questions.js 是否存在。</p>';
    return;
  }

  const QUESTIONS = DATA.questions;
  const QMAP = new Map(QUESTIONS.map((q) => [q.id, q]));
  const TYPE_ORDER = DATA.types.map((t) => t.key);
  const STORAGE_KEY = 'netquiz.v1';
  const APP_VERSION = '1.26';
  const LETTERS = ['A', 'B', 'C', 'D'];

  const DEVICE_ORDER = ['phone', 'pad', 'desktop'];
  const DEVICE_META = {
    phone: {
      label: '手机',
      desc: '单列布局 · 底部弹出面板',
      color: 'blue',
      icon: 'phone'
    },
    pad: {
      label: 'Pad',
      desc: '双栏首页 · 居中弹窗 · 加宽答题区',
      color: 'teal',
      icon: 'tablet'
    },
    desktop: {
      label: '电脑',
      desc: '横幅总览 · 双列卡片 · 宽屏答题',
      color: 'indigo',
      icon: 'monitor'
    }
  };

  const META = {
    all: { name: '综合练习', short: '综合', color: 'indigo', icon: 'layers' },
    choice: { color: 'blue', icon: 'listCheck' },
    tf: { color: 'green', icon: 'checkCircle' },
    calc: { color: 'purple', icon: 'layers' },
    essay: { color: 'teal', icon: 'book' },
    short: { color: 'orange', icon: 'textLines' },
    completion: { color: 'purple', icon: 'braces' },
    coding: { color: 'teal', icon: 'code' },
    wrong: { name: '错题本', short: '错题', color: 'red', icon: 'book' }
  };

  const ICONS = {
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.3 4.3L19 7"/>',
    shuffle:
      '<path d="M3.5 7h3c4.7 0 6.3 10 11 10h3"/><path d="M3.5 17h3c1.3 0 2.3-.5 3.2-1.3"/><path d="M13.8 8.3C14.7 7.5 15.7 7 17 7h3"/><path d="M17.5 4l3 3-3 3"/><path d="M17.5 14l3 3-3 3"/>',
    grid:
      '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    moon: '<path d="M20.2 14.2A8.6 8.6 0 019.8 3.8 8.6 8.6 0 1020.2 14.2z"/>',
    sun:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    listCheck:
      '<path d="M9 7h11M9 12h11M9 17h7"/><path d="M3.5 7l1.4 1.4 2.6-2.7"/><path d="M3.5 12l1.4 1.4 2.6-2.7"/><circle cx="5" cy="17" r="1.1" fill="currentColor" stroke="none"/>',
    checkCircle:
      '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.4l2.7 2.7 5.4-5.7"/>',
    textLines: '<path d="M4.5 7h15M4.5 12h15M4.5 17h9"/>',
    braces:
      '<path d="M9 4.5c-2 0-3.2 1-3.2 3v2c0 1.4-.8 2.2-2.1 2.5 1.3.3 2.1 1.1 2.1 2.5v2c0 2 1.2 3 3.2 3"/><path d="M15 4.5c2 0 3.2 1 3.2 3v2c0 1.4.8 2.2 2.1 2.5-1.3.3-2.1 1.1-2.1 2.5v2c0 2-1.2 3-3.2 3"/>',
    code:
      '<path d="M8.5 7.5L3.5 12l5 4.5M15.5 7.5l5 4.5-5 4.5M13.8 4.5l-3.6 15"/>',
    layers:
      '<path d="M12 3.5l8.5 4.5L12 12.5 3.5 8 12 3.5z"/><path d="M4.5 12.2L12 16.2l7.5-4"/><path d="M4.5 16.3L12 20.3l7.5-4"/>',
    book:
      '<path d="M4.5 5.5A2.5 2.5 0 017 3h12.5v14.5H7a2.5 2.5 0 00-2.5 2.5v-14.5z"/><path d="M4.5 20A2.5 2.5 0 017 17.5h12.5V21H7a2.5 2.5 0 01-2.5-1z"/><path d="M9 7.5h6M9 11h4"/>',
    undo:
      '<path d="M4 4v6h6"/><path d="M4.8 15a8.2 8.2 0 101.9-8.4L4 10"/>',
    play:
      '<path d="M8.2 5.6v12.8a.8.8 0 001.2.7l10.2-6.4a.8.8 0 000-1.4L9.4 4.9a.8.8 0 00-1.2.7z"/>',
    eye:
      '<path d="M2.8 12S6.4 5.8 12 5.8 21.2 12 21.2 12 17.6 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="3"/>',
    info:
      '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r="1" fill="currentColor" stroke="none"/>',
    eraser:
      '<path d="M4.8 14.6l8.7-8.7a1.8 1.8 0 012.5 0l2.1 2.1a1.8 1.8 0 010 2.5l-8.2 8.2H7.3l-2.5-2.5a1.1 1.1 0 010-1.7z"/><path d="M10.2 9.2l4.6 4.6M9.5 18.7H20"/>',
    layout:
      '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M10 10v10"/>',
    phone:
      '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.3h3"/>',
    tablet:
      '<rect x="4.5" y="2.5" width="15" height="19" rx="2.4"/><path d="M10.7 18.4h2.6"/>',
    monitor:
      '<rect x="3" y="4.5" width="18" height="12" rx="2.2"/><path d="M8 20h8M12 16.5V20"/>',
    expand:
      '<path d="M14.5 4.5h5v5M19.5 4.5l-5.6 5.6M9.5 19.5h-5v-5M4.5 19.5l5.6-5.6"/>',
    compress:
      '<path d="M19.5 9.5h-5v-5M14.5 9.5l5.6-5.6M4.5 14.5h5v5M9.5 14.5l-5.6 5.6"/>'
  };

  function icon(name, extraClass) {
    const cls = 'icon' + (extraClass ? ' ' + extraClass : '');
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Storage & preferences                                             */
  /* ------------------------------------------------------------------ */

  function readStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      return {};
    }
  }

  const initialStore = readStore() || {};
  const persisted = {
    stats:
      initialStore.stats && typeof initialStore.stats === 'object'
        ? initialStore.stats
        : {},
    settings: Object.assign({ shuffle: false }, initialStore.settings || {}),
    session:
      initialStore.session && typeof initialStore.session === 'object'
        ? initialStore.session
        : null
  };

  function saveStore() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch (err) {
      /* The app still works in memory if storage is unavailable. */
    }
  }

  const darkQuery =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');

  function currentTheme() {
    const t = persisted.settings.theme;
    if (t === 'dark' || t === 'light') return t;
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function applyTheme() {
    const theme = currentTheme();
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#08090E' : '#F2F4FA');
  }

  function creditHTML() {
    return `<button class="site-credit" type="button" data-action="open-easter-egg" aria-haspopup="dialog" aria-label="quiz-studio 版本 ${APP_VERSION}，点击打开烟花彩蛋" title="点一下有惊喜"><span class="credit-brand"><b>quiz</b> studio</span><span class="credit-dot" aria-hidden="true">·</span><span class="credit-version">v${APP_VERSION}</span></button>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Fullscreen                                                         */
  /* ------------------------------------------------------------------ */

  function parentFullscreenHost() {
    try {
      if (window.parent && window.parent !== window && typeof window.parent.qzToggleFullscreen === 'function') {
        return window.parent;
      }
    } catch (err) {}
    return null;
  }

  function fullscreenElement() {
    const host = parentFullscreenHost();
    if (host) return host.qzIsFullscreen() ? document.documentElement : null;
    return (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement ||
      null
    );
  }

  function fullscreenSupported() {
    const host = parentFullscreenHost();
    if (host) return !!host.qzFullscreenSupported();
    const root = document.documentElement;
    const canRequest =
      typeof root.requestFullscreen === 'function' ||
      typeof root.webkitRequestFullscreen === 'function' ||
      typeof root.msRequestFullscreen === 'function';
    const canExit =
      typeof document.exitFullscreen === 'function' ||
      typeof document.webkitExitFullscreen === 'function' ||
      typeof document.msExitFullscreen === 'function';
    if (!canRequest || !canExit) return false;
    if (document.fullscreenEnabled === false) return false;
    if (document.webkitFullscreenEnabled === false) return false;
    return true;
  }

  function toggleFullscreen() {
    const host = parentFullscreenHost();
    if (host) {
      host.qzToggleFullscreen();
      return;
    }
    const root = document.documentElement;
    try {
      if (fullscreenElement()) {
        try { localStorage.setItem('qz.wantFullscreen', '0'); } catch (e) {}
        const exit =
          document.exitFullscreen ||
          document.webkitExitFullscreen ||
          document.msExitFullscreen;
        if (!exit) return;
        const result = exit.call(document);
        if (result && typeof result.catch === 'function') result.catch(() => {});
      } else {
        try { localStorage.setItem('qz.wantFullscreen', '1'); } catch (e) {}
        const request =
          root.requestFullscreen ||
          root.webkitRequestFullscreen ||
          root.msRequestFullscreen;
        if (!request) {
          showToast('当前浏览器不支持网页全屏');
          return;
        }
        const result = request.call(root);
        if (result && typeof result.catch === 'function') {
          result.catch(() => {
            showToast('浏览器或预览窗口阻止了全屏，可在独立浏览器中重试');
          });
        }
      }
    } catch (err) {
      showToast('无法切换全屏，请检查浏览器权限');
    }
  }

  /* 全屏状态变化时原地刷新按钮图标与提示，不重绘整个页面 */
  function updateFullscreenButtons() {
    const on = !!fullscreenElement();
    const label = on ? '退出全屏' : '进入全屏';
    document.querySelectorAll('[data-action="toggle-fullscreen"]').forEach((el) => {
      el.setAttribute('aria-label', label);
      el.setAttribute('title', label);
      const svg = el.querySelector('.icon');
      if (svg) {
        const holder = document.createElement('span');
        holder.innerHTML = icon(on ? 'compress' : 'expand');
        if (holder.firstElementChild) svg.replaceWith(holder.firstElementChild);
      }
      const span = el.querySelector('span');
      if (span) span.textContent = on ? '退出全屏' : '全屏';
    });
  }
  window.__qzSyncFullscreen = updateFullscreenButtons;
  document.addEventListener(
    'pointerdown',
    () => {
      const host = parentFullscreenHost();
      if (host && typeof host.qzMaybeRestoreFullscreen === 'function') {
        host.qzMaybeRestoreFullscreen();
        return;
      }
      try {
        if (localStorage.getItem('qz.wantFullscreen') === '1' && !fullscreenElement() && fullscreenSupported()) {
          const root = document.documentElement;
          const req = root.requestFullscreen || root.webkitRequestFullscreen || root.msRequestFullscreen;
          if (req) {
            const res = req.call(root);
            if (res && typeof res.catch === 'function') res.catch(() => {});
          }
        }
      } catch (err) {}
    },
    { capture: true, passive: true, once: true }
  );

  function fullscreenEntryHTML() {
    if (!fullscreenSupported()) return '';
    const on = !!fullscreenElement();
    const label = on ? '退出全屏' : '进入全屏';
    return `<button class="fullscreen-entry" type="button" data-action="toggle-fullscreen" aria-label="${label}" title="${label}">${icon(on ? 'compress' : 'expand')}<span>${on ? '退出全屏' : '全屏'}</span></button>`;
  }

  function fullscreenNavButtonHTML() {
    if (!fullscreenSupported()) return '';
    const on = !!fullscreenElement();
    const label = on ? '退出全屏' : '进入全屏';
    return `<button class="icon-button ghost" type="button" data-action="toggle-fullscreen" aria-label="${label}" title="${label}">${icon(on ? 'compress' : 'expand')}</button>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Easter egg · 点击底部署名，弹出全屏悬浮烟花                        */
  /* ------------------------------------------------------------------ */
  let egg = null;
  const EGG_HUES = [205, 222, 262, 286, 318, 338, 355, 28, 44, 168, 188];

  function pickEggHue(exclude) {
    for (let i = 0; i < 8; i += 1) {
      const hue = EGG_HUES[Math.floor(Math.random() * EGG_HUES.length)];
      if (hue !== exclude) return hue;
    }
    return 210;
  }

  function spawnEggBurst(state, x, y, opts) {
    const options = opts || {};
    const w = state.w;
    const h = state.h;
    if (!w || !h || state.particles.length > 1200) return;
    const base = Math.min(w, h);
    const avg = (w + h) / 2;
    const hue = typeof options.hue === 'number' ? options.hue : pickEggHue();
    const twoTone = Math.random() < 0.45;
    const second = twoTone ? pickEggHue(hue) : hue;
    const big = !!options.big;
    const ring = Math.random() < 0.32;
    const willow = !ring && Math.random() < 0.24;
    const count = Math.round((ring ? 70 : 62) + Math.random() * 26 + (big ? 16 : 0));
    const maxSpeed = avg * (big ? 0.0072 : 0.0062) * (0.9 + Math.random() * 0.28);
    const gravity = base * (willow ? 0.000085 : 0.000052);
    const drag = willow ? 0.968 : 0.953;
    const lifeSpan = willow ? 1750 : 1150;

    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = ring
        ? maxSpeed * (0.84 + Math.random() * 0.16)
        : maxSpeed * (0.16 + Math.pow(Math.random(), 0.55) * 0.84);
      const useSecond = twoTone && i % 2 === 0;
      const life = lifeSpan * (0.62 + Math.random() * 0.62);
      state.particles.push({
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 0.5,
        vy: Math.sin(angle) * speed + (Math.random() - 0.5) * 0.5,
        life,
        max: life,
        size: 1.1 + Math.random() * 1.5,
        hue: (useSecond ? second : hue) + Math.round((Math.random() - 0.5) * 14),
        light: 56 + Math.random() * 16,
        gravity: gravity * (willow ? 1 : 0.55 + Math.random() * 0.5),
        drag,
        twinkle: Math.random() < 0.24,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function spawnEggRocket(state, delay, opts) {
    const w = state.w;
    const h = state.h;
    if (!w || !h) return;
    const options = opts || {};
    const g = h * 0.000095;
    const targetY =
      options.targetY != null ? options.targetY : h * (0.15 + Math.random() * 0.3);
    const startY = h + 8;
    const dist = Math.max(h * 0.18, startY - targetY);
    const x = w * (0.12 + Math.random() * 0.76);
    state.rockets.push({
      x,
      y: startY,
      px: x,
      py: startY,
      vx: (Math.random() - 0.5) * w * 0.0011,
      vy: -Math.sqrt(2 * g * dist),
      g,
      hue: typeof options.hue === 'number' ? options.hue : pickEggHue(),
      big: !!options.big,
      delay: delay || 0,
      life: 0
    });
  }

  function resizeEggCanvas(state) {
    const w = Math.max(1, window.innerWidth || 1);
    const h = Math.max(1, window.innerHeight || 1);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (state.w === w && state.h === h && state.dpr === dpr) return;
    state.w = w;
    state.h = h;
    state.dpr = dpr;
    state.canvas.width = Math.round(w * dpr);
    state.canvas.height = Math.round(h * dpr);
    state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function eggFrame(now) {
    const state = egg;
    if (!state || !state.open) return;
    resizeEggCanvas(state);
    const dt = Math.min(46, Math.max(10, now - (state.lastT || now - 16.67)));
    state.lastT = now;
    const k = dt / 16.667;
    const ctx = state.ctx;
    const w = state.w;
    const h = state.h;

    /* 自动放烟花：间隔随机，偶尔双发 */
    if (now >= state.nextLaunch) {
      spawnEggRocket(state, 0, { big: Math.random() < 0.25 });
      if (Math.random() < 0.34) spawnEggRocket(state, 150 + Math.random() * 180, {});
      state.nextLaunch = now + (state.reduce ? 1500 : 520 + Math.random() * 620);
    }

    /* 先擦淡上一帧，留下柔和拖尾 */
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, ' + Math.min(0.4, 0.19 * k).toFixed(3) + ')';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    /* 升空的烟花弹 */
    const rockets = state.rockets;
    state.rockets = [];
    for (let i = 0; i < rockets.length; i += 1) {
      const r = rockets[i];
      if (r.delay > 0) {
        r.delay -= dt;
        state.rockets.push(r);
        continue;
      }
      r.px = r.x;
      r.py = r.y;
      r.vy += r.g * k;
      r.x += r.vx * k;
      r.y += r.vy * k;
      r.life += dt;
      if (r.vy >= 0 || r.y <= h * 0.05 || r.life > 3600) {
        spawnEggBurst(state, r.x, r.y, { hue: r.hue, big: r.big });
        continue;
      }
      state.rockets.push(r);
      ctx.strokeStyle = 'hsla(' + r.hue + ', 100%, 66%, 0.26)';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.strokeStyle = 'hsla(' + r.hue + ', 100%, 86%, 0.96)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r.px, r.py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }

    /* 爆炸粒子：外层柔光 + 内层亮芯 */
    const particles = state.particles;
    state.particles = [];
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.px = p.x;
      p.py = p.y;
      const dragK = Math.pow(p.drag, k);
      p.vx *= dragK;
      p.vy = p.vy * dragK + p.gravity * k;
      p.x += p.vx * k;
      p.y += p.vy * k;
      p.life -= dt;
      if (p.life <= 0) continue;
      state.particles.push(p);

      const fade = Math.min(1, p.life / 380);
      const t = p.life / p.max;
      let alpha = fade;
      if (p.twinkle) alpha *= 0.68 + 0.32 * Math.sin(p.phase + p.life * 0.032);
      const lw = Math.max(0.7, p.size * (0.35 + t * 0.85));
      const light = p.light.toFixed(0);
      const hot = Math.min(92, p.light + 14).toFixed(0);
      ctx.strokeStyle =
        'hsla(' + p.hue + ', 100%, ' + light + '%, ' + (alpha * 0.3).toFixed(3) + ')';
      ctx.lineWidth = lw * 2.7;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.strokeStyle =
        'hsla(' + p.hue + ', 100%, ' + hot + '%, ' + (alpha * 0.94).toFixed(3) + ')';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    state.raf = window.requestAnimationFrame(eggFrame);
  }

  function buildEasterEgg() {
    const root = document.createElement('div');
    root.className = 'egg-screen';
    root.id = 'egg-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '烟花彩蛋');
    root.innerHTML = `
      <canvas class="egg-canvas" aria-hidden="true"></canvas>
      <div class="egg-top">
        <span class="egg-brand"><b>quiz</b> studio <i>·</i> 彩蛋</span>
        <button class="egg-close" type="button" aria-label="关闭彩蛋" title="关闭">${icon('close')}</button>
      </div>
      <p class="egg-hint" aria-hidden="true">点击任意位置，放一朵烟花</p>`;
    document.body.appendChild(root);

    const canvas = root.querySelector('.egg-canvas');
    const closeBtn = root.querySelector('.egg-close');
    egg = {
      root,
      canvas,
      ctx: canvas.getContext('2d'),
      closeBtn,
      open: false,
      raf: 0,
      w: 0,
      h: 0,
      dpr: 1,
      particles: [],
      rockets: [],
      lastT: 0,
      nextLaunch: 0,
      reduce: false,
      returnFocus: null
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!egg || !egg.open) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spawnEggBurst(egg, x, y, { hue: pickEggHue(), big: true });
      if (egg.rockets.length < 8) {
        spawnEggRocket(egg, 140 + Math.random() * 120, {
          targetY: Math.max(egg.h * 0.12, y - egg.h * 0.06)
        });
      }
    });
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeEasterEgg();
    });
  }

  function openEasterEgg() {
    if (!egg) buildEasterEgg();
    if (!egg || egg.open) return;
    const state = egg;
    state.returnFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    state.particles.length = 0;
    state.rockets.length = 0;
    state.open = true;
    state.root.hidden = false;
    document.body.classList.add('has-egg');
    syncAppInert(true);
    resizeEggCanvas(state);
    state.ctx.save();
    state.ctx.setTransform(1, 0, 0, 1, 0, 0);
    state.ctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
    state.ctx.restore();
    state.reduce = !!(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    state.lastT = 0;
    state.nextLaunch = performance.now() + 140;
    spawnEggRocket(state, 0, { big: true, targetY: state.h * 0.26 });
    spawnEggRocket(state, 260, { targetY: state.h * 0.36 });
    spawnEggRocket(state, 560, { big: true, targetY: state.h * 0.2 });
    state.raf = window.requestAnimationFrame(eggFrame);
    if (state.closeBtn) {
      try {
        state.closeBtn.focus({ preventScroll: true });
      } catch (err) {
        state.closeBtn.focus();
      }
    }
  }

  function closeEasterEgg() {
    if (!egg || !egg.open) return;
    const state = egg;
    state.open = false;
    if (state.raf) window.cancelAnimationFrame(state.raf);
    state.raf = 0;
    state.root.hidden = true;
    state.particles.length = 0;
    state.rockets.length = 0;
    document.body.classList.remove('has-egg');
    syncAppInert(!!state.overlay);
    const back = state.returnFocus;
    state.returnFocus = null;
    if (back && back.isConnected && typeof back.focus === 'function') {
      try {
        back.focus({ preventScroll: true });
      } catch (err) {
        back.focus();
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Liquid Glass · SVG 边缘折射（feImage + feDisplacementMap）         */
  /* ------------------------------------------------------------------ */
  /*
     可调光学参数（对应 styles.css 顶部 --lg-* 变量与 index.html 滤镜）
     · displacementCard / displacementPill：基准置换 scale（px）
     · edgeRangeCard / edgeRangePill：边缘折射带宽度（占宽 / 高的比例）
     · hoverBoost：hover 时置换 scale 的放大倍率
     · flowSpeed / flowAmplitude：边缘折射缓慢起伏的速度与幅度
     · mapSize / mapFps：feImage 置换贴图分辨率与刷新帧率
     · blur / border / highlight 等材质参数在 styles.css 的 --lg-* 中调整
  */
  const LG_CONFIG = {
    displacementCard: 18,
    displacementPill: 9,
    edgeRangeCard: 0.17,
    edgeRangePill: 0.22,
    hoverBoost: 1.55,
    flowSpeed: 0.00042,
    flowAmplitude: 0.24,
    mapSize: 160,
    mapFps: 12
  };

  /* 需要接入边缘折射的玻璃表面：shape 决定方形 / 胶囊边缘贴图 */
  const LG_TARGETS = [
    { sel: '.hero-card', shape: 'card-strong', hover: true },
    { sel: '.inset-group', shape: 'card', hover: false },
    { sel: '.wrong-card', shape: 'card', hover: true },
    { sel: '.question-card', shape: 'card', hover: true },
    { sel: '.result-stats', shape: 'card', hover: true },
    { sel: '.skipped-card', shape: 'card', hover: false },
    { sel: '.review-list', shape: 'card', hover: false },
    { sel: '.empty-card', shape: 'card', hover: true },
    { sel: '.footer-inner', shape: 'pill-strong', hover: true },
    { sel: '.memory-reset', shape: 'pill', hover: true },
    { sel: '.device-entry', shape: 'pill', hover: true },
    { sel: '.fullscreen-entry', shape: 'pill', hover: true }
  ];

  const lgState = {
    ready: false,
    phase: 0.6,
    lastT: 0,
    lastMapT: 0,
    active: null,
    reduce: false,
    ctx: null,
    canvas: null,
    refs: null
  };

  /* backdrop-filter: url(#id) 仅桌面 Chromium 系稳定支持；
     移动端与平板端（含 Android 狐猴/Chrome、iPadOS）上 12fps 刷新 feImage
     叠加 backdrop-filter: url() 易导致合成层频闪，统一走纯 CSS 玻璃降级。 */
  function detectSvgBackdrop() {
    const ua = navigator.userAgent || '';
    const isWebKitOnly =
      /CriOS|FxiOS|EdgiOS/i.test(ua) ||
      (/Safari/i.test(ua) && !/Chrome|Chromium|Edg\/|OPR\//i.test(ua));
    const isFirefox = /Firefox|FxiOS/i.test(ua);
    const isMobileOrTablet =
      /Android|iPhone|iPad|iPod|Mobile|Tablet|PlayBook|Silk|HarmonyOS|OpenHarmony|Lemur/i.test(ua) ||
      (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (isWebKitOnly || isFirefox || isMobileOrTablet) return false;
    return (
      CSS.supports('backdrop-filter', 'url(#lgCardFilter) blur(1px)') ||
      CSS.supports('-webkit-backdrop-filter', 'url(#lgCardFilter) blur(1px)')
    );
  }

  const smoothStep = (t) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * (3 - 2 * x);
  };

  /* Canvas 生成“仅边缘”的置换贴图：
     中心一律 128（0.5）→ offset 恒为 0，背景中心不被扭曲；
     只有边缘带内写位移向量，并叠加沿切线缓慢流动的正弦波。 */
  function renderEdgeMap(kind, phase, range) {
    const S = LG_CONFIG.mapSize;
    const ctx = lgState.ctx;
    const img = ctx.createImageData(S, S);
    const data = img.data;
    const gain = 1 - LG_CONFIG.flowAmplitude;
    const amp = LG_CONFIG.flowAmplitude;
    const TAU = Math.PI * 2;

    for (let y = 0; y < S; y += 1) {
      const v = (y + 0.5) / S;
      for (let x = 0; x < S; x += 1) {
        const u = (x + 0.5) / S;
        let wx = 0;
        let wy = 0;

        if (kind === 'pill') {
          const nx = (u - 0.5) * 2;
          const ny = (v - 0.5) * 2;
          const r = Math.hypot(nx, ny);
          if (r > 1 - range && r > 0.0001) {
            const w = smoothStep((r - (1 - range)) / range);
            const flow = gain + amp * Math.sin(Math.atan2(ny, nx) * 2 + phase);
            wx = (nx / r) * w * flow;
            wy = (ny / r) * w * flow;
          }
        } else {
          const dl = 1 - u / range;
          const dr = 1 - (1 - u) / range;
          const dt = 1 - v / range;
          const db = 1 - (1 - v) / range;
          if (dl > 0) {
            wx = -smoothStep(dl) * (gain + amp * Math.sin(v * TAU * 1.15 + phase));
          } else if (dr > 0) {
            wx = smoothStep(dr) * (gain + amp * Math.sin(v * TAU * 1.15 + phase + 1.7));
          }
          if (dt > 0) {
            wy = -smoothStep(dt) * (gain + amp * Math.sin(u * TAU * 1.15 - phase * 0.9 + 0.8));
          } else if (db > 0) {
            wy = smoothStep(db) * (gain + amp * Math.sin(u * TAU * 1.15 - phase * 0.9 + 2.6));
          }
        }

        const i = (y * S + x) * 4;
        data[i] = 128 + Math.max(-1, Math.min(1, wx)) * 127;
        data[i + 1] = 128 + Math.max(-1, Math.min(1, wy)) * 127;
        data[i + 2] = 128;
        data[i + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return lgState.canvas.toDataURL('image/png');
  }

  function resetLgHover(el) {
    if (!el) return;
    el.classList.remove('is-lg-hover');
    el.style.removeProperty('--lg-hover');
  }

  function setLgActive(el) {
    const cur = lgState.active;
    if (cur && cur.el === el) {
      cur.leaving = false;
      return;
    }
    if (cur) resetLgHover(cur.el);
    if (!el || !el.isConnected) {
      lgState.active = null;
      return;
    }
    el.style.setProperty('--lg-hover', '0');
    el.classList.add('is-lg-hover');
    lgState.active = {
      el,
      shape: el.dataset.lgRefract.indexOf('pill') === 0 ? 'pill' : 'card',
      hover: 0,
      leaving: false
    };
  }

  function onLgPointerOver(e) {
    if (e.pointerType === 'touch') return;
    const el = e.target instanceof Element ? e.target.closest('[data-lg-refract]') : null;
    if (!el || el.dataset.lgHover === 'off') return;
    setLgActive(el);
  }

  function onLgPointerOut(e) {
    const active = lgState.active;
    if (!active) return;
    const from = e.target instanceof Element ? e.target.closest('[data-lg-refract]') : null;
    const to =
      e.relatedTarget instanceof Element ? e.relatedTarget.closest('[data-lg-refract]') : null;
    if (from === active.el && to !== active.el) active.leaving = true;
  }

  function lgTick(now) {
    if (!lgState.ready) return;
    const dt = Math.min(50, Math.max(0, now - (lgState.lastT || now)));
    lgState.lastT = now;
    const refs = lgState.refs;

    if (!lgState.reduce) lgState.phase += dt * LG_CONFIG.flowSpeed;

    /* hover 状态：--lg-hover 同时驱动高光亮度，scale 平滑插值到 hoverBoost 倍 */
    const active = lgState.active;
    if (active) {
      if (!active.el.isConnected) {
        lgState.active = null;
      } else {
        const ease = 1 - Math.exp(-dt / 150);
        const target = active.leaving ? 0 : 1;
        active.hover += (target - active.hover) * ease;
        active.el.style.setProperty('--lg-hover', active.hover.toFixed(3));
        const base =
          active.shape === 'pill' ? LG_CONFIG.displacementPill : LG_CONFIG.displacementCard;
        const hoverDisp = active.shape === 'pill' ? refs.pillHoverDisp : refs.cardHoverDisp;
        const scale = base * (1 + active.hover * (LG_CONFIG.hoverBoost - 1));
        if (hoverDisp) hoverDisp.setAttribute('scale', scale.toFixed(2));
        if (active.leaving && active.hover < 0.012) {
          if (hoverDisp) hoverDisp.setAttribute('scale', String(base));
          resetLgHover(active.el);
          lgState.active = null;
        }
      }
    }

    /* 以 12fps 刷新置换贴图：缓慢流动，无需 60fps 重绘；非桌面作答页暂停刷新 */
    const pauseMap =
      document.body &&
      document.body.dataset.screen === 'practice' &&
      document.documentElement.dataset.device !== 'desktop';
    if (!lgState.reduce && !pauseMap && now - lgState.lastMapT >= 1000 / LG_CONFIG.mapFps) {
      lgState.lastMapT = now;
      const cardURL = renderEdgeMap('card', lgState.phase, LG_CONFIG.edgeRangeCard);
      const pillURL = renderEdgeMap('pill', lgState.phase, LG_CONFIG.edgeRangePill);
      refs.cardMap.setAttribute('href', cardURL);
      refs.cardHoverMap.setAttribute('href', cardURL);
      refs.pillMap.setAttribute('href', pillURL);
      refs.pillHoverMap.setAttribute('href', pillURL);
    }

    window.requestAnimationFrame(lgTick);
  }

  function initLiquidGlass() {
    if (lgState.ready || !detectSvgBackdrop()) return;
    const id = (name) => document.getElementById(name);
    const refs = {
      cardMap: id('lgCardMap'),
      cardHoverMap: id('lgCardHoverMap'),
      cardHoverDisp: id('lgCardHoverDisp'),
      pillMap: id('lgPillMap'),
      pillHoverMap: id('lgPillHoverMap'),
      pillHoverDisp: id('lgPillHoverDisp'),
      cardDisp: id('lgCardDisp'),
      pillDisp: id('lgPillDisp')
    };
    if (!refs.cardMap || !refs.cardHoverMap || !refs.pillMap || !refs.pillHoverMap) return;
    if (!refs.cardDisp || !refs.cardHoverDisp || !refs.pillDisp || !refs.pillHoverDisp) return;

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = LG_CONFIG.mapSize;
    lgState.canvas = canvas;
    lgState.ctx = canvas.getContext('2d', { willReadFrequently: true });
    lgState.refs = refs;
    lgState.reduce = !!(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    /* 第一帧贴图就绪后再开启折射层，避免出现空白帧 */
    const firstCard = renderEdgeMap('card', lgState.phase, LG_CONFIG.edgeRangeCard);
    const firstPill = renderEdgeMap('pill', lgState.phase, LG_CONFIG.edgeRangePill);
    refs.cardMap.setAttribute('href', firstCard);
    refs.cardHoverMap.setAttribute('href', firstCard);
    refs.pillMap.setAttribute('href', firstPill);
    refs.pillHoverMap.setAttribute('href', firstPill);
    refs.cardDisp.setAttribute('scale', String(LG_CONFIG.displacementCard));
    refs.cardHoverDisp.setAttribute('scale', String(LG_CONFIG.displacementCard));
    refs.pillDisp.setAttribute('scale', String(LG_CONFIG.displacementPill));
    refs.pillHoverDisp.setAttribute('scale', String(LG_CONFIG.displacementPill));

    document.documentElement.classList.add('has-svg-backdrop');
    document.addEventListener('pointerover', onLgPointerOver, { passive: true });
    document.addEventListener('pointerout', onLgPointerOut, { passive: true });
    lgState.ready = true;
    lgState.lastT = 0;
    lgState.lastMapT = 0;
    window.requestAnimationFrame(lgTick);
  }

  /* 每次渲染后为玻璃表面挂上折射层；不支持 SVG 背景滤镜时什么都不做 */
  function hydrateLiquidGlass(scope) {
    if (!lgState.ready || !scope) return;
    if (lgState.active && !lgState.active.el.isConnected) lgState.active = null;
    LG_TARGETS.forEach((target) => {
      scope.querySelectorAll(target.sel).forEach((el) => {
        if (el.dataset.lgRefract) return;
        el.dataset.lgRefract = target.shape;
        if (!target.hover) el.dataset.lgHover = 'off';
        const layer = document.createElement('span');
        layer.className = 'lg-refract';
        layer.setAttribute('aria-hidden', 'true');
        el.appendChild(layer);
      });
    });
  }

  /* 设备识别：手机 / Pad / 电脑，三套排版由 html[data-device] 驱动。 */
  function detectDevice() {
    const ua = navigator.userAgent || '';
    const width = window.innerWidth || document.documentElement.clientWidth || 1024;
    const touchPoints = navigator.maxTouchPoints || 0;
    const iPadOS = /Macintosh/i.test(ua) && touchPoints > 1;
    const isTablet =
      /iPad/i.test(ua) ||
      iPadOS ||
      (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
      /Tablet|PlayBook|Silk/i.test(ua);
    const isPhone =
      /iPhone|iPod|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua) ||
      (/Android/i.test(ua) && /Mobile/i.test(ua));
    if (isTablet) return width >= 600 ? 'pad' : 'phone';
    if (isPhone) return 'phone';
    if (width >= 1100) return 'desktop';
    if (width >= 640) return 'pad';
    return 'phone';
  }

  function normalizeDevice(value) {
    return value === 'phone' || value === 'pad' || value === 'desktop' ? value : null;
  }

  function currentChosenDevice() {
    return (
      normalizeDevice(persisted.settings.device) ||
      normalizeDevice(document.documentElement.dataset.device) ||
      detectDevice()
    );
  }

  function applyDevice() {
    const saved = normalizeDevice(persisted.settings.device);
    const device = saved || detectDevice();
    if (document.documentElement.dataset.device !== device) {
      document.documentElement.dataset.device = device;
    }
    return device;
  }

  /* ------------------------------------------------------------------ */
  /*  State                                                             */
  /* ------------------------------------------------------------------ */

  const state = {
    screen: 'home',
    overlay: null,
    setup: { type: 'all', onlyWrong: false },
    answerFilter: 'all',
    session: null
  };

  let lastFocused = null;

  function typeInfo(key) {
    if (key === 'all') {
      return {
        key: 'all',
        name: META.all.name,
        short: META.all.short,
        color: META.all.color,
        icon: META.all.icon
      };
    }
    if (key === 'wrong') {
      return {
        key: 'wrong',
        name: META.wrong.name,
        short: META.wrong.short,
        color: META.wrong.color,
        icon: META.wrong.icon
      };
    }
    const base = DATA.types.find((t) => t.key === key) || { key, name: key, short: '' };
    const meta = META[key] || {};
    return {
      key,
      name: base.name,
      short: base.short,
      color: meta.color || 'blue',
      icon: meta.icon || 'code'
    };
  }

  function computeStats(typeKey) {
    const list =
      typeKey === 'all' ? QUESTIONS : QUESTIONS.filter((q) => q.type === typeKey);
    let practiced = 0;
    let correct = 0;
    let wrong = 0;
    for (const q of list) {
      const s = persisted.stats[q.id];
      if (!s) continue;
      practiced += 1;
      if (s.status === 'correct') correct += 1;
      else if (s.status === 'wrong') wrong += 1;
    }
    return {
      total: list.length,
      practiced,
      correct,
      wrong,
      accuracy: practiced ? Math.round((correct / practiced) * 100) : null
    };
  }

  function getWrongList() {
    return QUESTIONS.filter((q) => {
      const s = persisted.stats[q.id];
      return s && s.status === 'wrong';
    }).sort((a, b) => {
      const ta = persisted.stats[a.id] ? persisted.stats[a.id].updatedAt || 0 : 0;
      const tb = persisted.stats[b.id] ? persisted.stats[b.id].updatedAt || 0 : 0;
      return tb - ta;
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Small helpers                                                     */
  /* ------------------------------------------------------------------ */

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case '&':
          return '&amp;';
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '"':
          return '&quot;';
        default:
          return '&#39;';
      }
    });
  }

  function fmtInline(text) {
    return escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function fmtBlock(text) {
    return String(text)
      .split('\n')
      .map((line) => fmtInline(line))
      .join('<br>');
  }

  function stripInline(text) {
    return String(text).replace(/`/g, '');
  }

  function oneLine(text) {
    return String(text).replace(/\s+/g, ' ').trim();
  }

  function plainText(value) {
    return String(value || '')
      .replace(/<img[^>]*>/gi, '［图］')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function questionSnippet(q) {
    return q.title || plainText(q.stem || '');
  }

  function focusWithoutScroll(el) {
    if (!el || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch (err) {
      el.focus();
    }
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function formatDuration(ms) {
    const sec = Math.max(1, Math.round(ms / 1000));
    if (sec < 60) return `${sec} 秒`;
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    if (m < 60) return s ? `${m} 分 ${s} 秒` : `${m} 分钟`;
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return mm ? `${h} 小时 ${mm} 分` : `${h} 小时`;
  }

  let ringGradientSeq = 0;

  function ringSVG(size, stroke, percent, tone) {
    const clamped = Math.max(0, Math.min(100, percent || 0));
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - clamped / 100);
    const half = size / 2;
    const stops =
      tone === 'green'
        ? ['#9BF2B8', '#34C759', '#0FA36B']
        : ['#7DD3FC', '#0A84FF', '#5856D6'];
    let defs = '';
    let valueCircle = '';
    if (clamped > 0) {
      ringGradientSeq += 1;
      const gradId = `ring-grad-${ringGradientSeq}`;
      defs = `<defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${stops[0]}"/><stop offset="52%" stop-color="${stops[1]}"/><stop offset="100%" stop-color="${stops[2]}"/></linearGradient></defs>`;
      valueCircle = `<circle class="ring-value" cx="${half}" cy="${half}" r="${r}" stroke="url(#${gradId})" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>`;
    }
    return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="--c:${c.toFixed(2)};--off:${off.toFixed(2)}">
      ${defs}
      <circle class="ring-track" cx="${half}" cy="${half}" r="${r}" stroke-width="${stroke}"/>
      ${valueCircle}
    </svg>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Session helpers                                                   */
  /* ------------------------------------------------------------------ */

  function currentQ() {
    const s = state.session;
    if (!s) return null;
    return QMAP.get(s.ids[s.index]) || null;
  }

  function getDraft(qid) {
    const s = state.session;
    if (!s) return { text: '', revealed: false, inputs: [] };
    if (!s.drafts[qid]) {
      s.drafts[qid] = { text: '', revealed: false, inputs: [] };
    }
    return s.drafts[qid];
  }

  function countAnswered(s) {
    let n = 0;
    for (const id of s.ids) if (s.answers[id]) n += 1;
    return n;
  }

  function countWrong(s) {
    let n = 0;
    for (const id of s.ids) {
      const a = s.answers[id];
      if (a && !a.correct) n += 1;
    }
    return n;
  }

  function sessionSummary(s) {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const wrongItems = [];
    const skipped = [];
    s.ids.forEach((id, idx) => {
      const a = s.answers[id];
      if (!a) {
        unanswered += 1;
        skipped.push({ idx, id });
      } else if (a.correct) {
        correct += 1;
      } else {
        wrong += 1;
        wrongItems.push({ idx, id, answer: a });
      }
    });
    const total = s.ids.length;
    return {
      total,
      correct,
      wrong,
      unanswered,
      answered: correct + wrong,
      wrongItems,
      skipped,
      pct: total ? Math.round((correct / total) * 100) : 0
    };
  }

  function recordAttempt(q, correct, note) {
    const prev = persisted.stats[q.id];
    const prevStatus = prev ? prev.status : null;
    persisted.stats[q.id] = {
      status: correct ? 'correct' : 'wrong',
      attempts: (prev && prev.attempts ? prev.attempts : 0) + 1,
      correctCount: (prev && prev.correctCount ? prev.correctCount : 0) + (correct ? 1 : 0),
      wrongCount: (prev && prev.wrongCount ? prev.wrongCount : 0) + (correct ? 0 : 1),
      updatedAt: Date.now(),
      lastNote: correct ? '' : note || ''
    };
    saveStore();
    return { prevStatus, clearedWrong: !!correct && prevStatus === 'wrong' };
  }

  function beginSession(ids, opts) {
    if (!ids || !ids.length) return;
    const o = opts || {};
    const session = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ids: ids.slice(),
      index: Math.min(Math.max(0, o.index || 0), ids.length - 1),
      title: o.title || '练习',
      baseTitle: o.baseTitle || o.title || '练习',
      kind: o.kind || 'type',
      typeKey: o.typeKey || 'all',
      answers: {},
      drafts: {},
      shuffle: !!o.shuffle,
      onlyWrong: !!o.onlyWrong,
      startedAt: Date.now(),
      finishedAt: null,
      returnToResult: false
    };
    exitPaused = false;
    state.session = session;
    state.screen = 'practice';
    state.overlay = null;
    state.answerFilter = 'all';
    lastFocused = null;
    renderOverlay();
    renderApp({ animate: true, scrollTop: true });
  }

  function beginSetupSession() {
    const setup = state.setup;
    const info = typeInfo(setup.type);
    const shuffle = !!persisted.settings.shuffle;
    const wrongIds = new Set(getWrongList().map((q) => q.id));
    let base =
      setup.type === 'all' ? QUESTIONS.slice() : QUESTIONS.filter((q) => q.type === setup.type);
    if (setup.onlyWrong) base = base.filter((q) => wrongIds.has(q.id));
    if (!base.length) {
      showToast('没有可练习的题目');
      return;
    }
    let ids = base.map((q) => q.id);
    if (shuffle) ids = shuffleArray(ids);
    const title = setup.onlyWrong ? `错题 · ${info.name}` : info.name;
    beginSession(ids, {
      title,
      baseTitle: info.name,
      kind: setup.type === 'all' ? 'all' : 'type',
      typeKey: setup.type,
      shuffle,
      onlyWrong: setup.onlyWrong
    });
  }

  function startLocator(id) {
    const list = getWrongList();
    const ids = list.map((q) => q.id);
    const index = ids.indexOf(id);
    if (index < 0) return;
    beginSession(ids, {
      title: '错题定位',
      baseTitle: '错题定位',
      kind: 'locator',
      typeKey: 'all',
      shuffle: false,
      onlyWrong: true,
      index
    });
  }

  function redoRound() {
    const old = state.session;
    if (!old) return;
    let title = `重做 · ${old.baseTitle}`;
    if (old.baseTitle === '错题重做') title = '重做 · 错题';
    beginSession(old.ids, {
      title,
      baseTitle: old.baseTitle,
      kind: old.kind,
      typeKey: old.typeKey,
      shuffle: false,
      onlyWrong: old.onlyWrong
    });
  }

  function redoWrong() {
    const old = state.session;
    if (!old) return;
    const sum = sessionSummary(old);
    const ids = sum.wrongItems.map((it) => it.id);
    if (!ids.length) return;
    beginSession(ids, {
      title: '错题重做',
      baseTitle: '错题重做',
      kind: old.typeKey === 'all' ? 'all' : 'type',
      typeKey: old.typeKey,
      shuffle: false,
      onlyWrong: true
    });
  }

  function reviewFromResult(id) {
    const s = state.session;
    if (!s) return;
    const idx = s.ids.indexOf(id);
    if (idx < 0) return;
    s.index = idx;
    s.returnToResult = true;
    state.screen = 'practice';
    state.overlay = null;
    lastFocused = null;
    renderOverlay();
    renderApp({ animate: true, scrollTop: true });
  }

  function resumeSkipped() {
    const s = state.session;
    if (!s) return;
    const sum = sessionSummary(s);
    if (!sum.skipped.length) return;
    s.index = sum.skipped[0].idx;
    s.returnToResult = true;
    state.screen = 'practice';
    state.overlay = null;
    lastFocused = null;
    renderOverlay();
    renderApp({ animate: true, scrollTop: true });
  }

  /* ------------------------------------------------------------------ */
  /*  Answering                                                         */
  /* ------------------------------------------------------------------ */

  function answerChoice(idx) {
    const q = currentQ();
    const s = state.session;
    if (!q || !s || s.answers[q.id]) return;
    const correct = idx === q.answer;
    const note = correct
      ? ''
      : `你的选择 ${LETTERS[idx]}，正确答案 ${LETTERS[q.answer]}`;
    const res = recordAttempt(q, correct, note);
    s.answers[q.id] = { picked: idx, correct, note, clearedWrong: res.clearedWrong };
    renderApp();
  }

  function answerTF(val) {
    const q = currentQ();
    const s = state.session;
    if (!q || !s || s.answers[q.id]) return;
    const correct = val === q.answer;
    const note = correct
      ? ''
      : `你的判断 ${val ? '正确' : '错误'}，正确答案 ${q.answer ? '正确' : '错误'}`;
    const res = recordAttempt(q, correct, note);
    s.answers[q.id] = { picked: val, correct, note, clearedWrong: res.clearedWrong };
    renderApp();
  }

  function revealReference() {
    const q = currentQ();
    const s = state.session;
    if (!q || !s) return;
    const draft = getDraft(q.id);
    const ta = appEl.querySelector('.response-input');
    if (ta) draft.text = ta.value;
    draft.revealed = true;
    renderApp();
  }

  function assessSelf(correct) {
    const q = currentQ();
    const s = state.session;
    if (!q || !s) return;
    if (q.type !== 'essay' && q.type !== 'calc' && q.type !== 'short' && q.type !== 'coding') return;
    const draft = getDraft(q.id);
    const ta = appEl.querySelector('.response-input');
    if (ta) draft.text = ta.value;
    draft.revealed = true;
    const note = correct ? '' : '自评未掌握';
    const res = recordAttempt(q, correct, note);
    s.answers[q.id] = {
      correct,
      self: true,
      note,
      text: draft.text,
      clearedWrong: res.clearedWrong
    };
    renderApp();
  }

  function normalizeBlank(value) {
    return String(value)
      .trim()
      .replace(/\s+/g, '')
      .replace(/％/g, '%')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/；/g, ';')
      .replace(/，/g, ',')
      .replace(/[;,.。]+$/, '');
  }

  function gradeCompletion(q, inputs) {
    const values = inputs.map(normalizeBlank);
    const flags = q.accept.map((list, i) =>
      list.some((candidate) => normalizeBlank(candidate) === values[i])
    );
    const groups = q.swapGroups || [];
    for (const group of groups) {
      const got = group.map((i) => values[i]).sort();
      const expected = group.map((i) => normalizeBlank(q.reference[i])).sort();
      const same =
        got.length === expected.length &&
        got.every((value, index) => value === expected[index]);
      if (!same) group.forEach((i) => (flags[i] = false));
    }
    const correctCount = flags.filter(Boolean).length;
    return { flags, correctCount, correct: correctCount === flags.length };
  }

  function checkBlanks() {
    const q = currentQ();
    const s = state.session;
    if (!q || !s || q.type !== 'completion' || s.answers[q.id]) return;
    const nodes = Array.from(appEl.querySelectorAll('.blank-input'));
    if (!nodes.length) return;
    const inputs = nodes.map((node) => node.value);
    const emptyIndex = inputs.findIndex((value) => !value.trim());
    if (emptyIndex !== -1) {
      focusWithoutScroll(nodes[emptyIndex]);
      showToast('还有空白没有填写');
      return;
    }
    const draft = getDraft(q.id);
    draft.inputs = inputs.slice();
    const result = gradeCompletion(q, inputs);
    const note = result.correct
      ? ''
      : `答对 ${result.correctCount} / ${q.reference.length} 空`;
    const res = recordAttempt(q, result.correct, note);
    s.answers[q.id] = {
      inputs,
      flags: result.flags,
      correctCount: result.correctCount,
      correct: result.correct,
      note,
      clearedWrong: res.clearedWrong
    };
    renderApp();
  }

  function retryCurrent() {
    const q = currentQ();
    const s = state.session;
    if (!q || !s) return;
    delete s.answers[q.id];
    delete s.drafts[q.id];
    renderApp({ scrollTop: true });
  }

  function nextQuestion() {
    const s = state.session;
    if (!s) return;
    if (s.index < s.ids.length - 1) {
      s.index += 1;
      renderApp({ animate: true, scrollTop: true });
    } else {
      finishSession();
    }
  }

  function prevQuestion() {
    const s = state.session;
    if (!s || s.index <= 0) return;
    s.index -= 1;
    renderApp({ animate: true, scrollTop: true });
  }

  function finishSession() {
    const s = state.session;
    if (!s) return;
    clearSavedSession();
    state.overlay = null;
    state.answerFilter = 'all';
    lastFocused = null;
    if (s.returnToResult) {
      s.returnToResult = false;
      state.screen = 'result';
      renderOverlay();
      renderApp({ scrollTop: true });
      return;
    }
    if (!s.finishedAt) s.finishedAt = Date.now();
    state.screen = 'result';
    renderOverlay();
    renderApp({ scrollTop: true });
  }

  function hasSessionProgress(s) {
    if (Object.keys(s.answers).length) return true;
    if (s.index > 0) return true;
    return Object.keys(s.drafts).some((qid) => {
      const d = s.drafts[qid];
      return (
        (d.text && d.text.trim()) ||
        d.revealed ||
        (Array.isArray(d.inputs) && d.inputs.some((v) => v && String(v).trim()))
      );
    });
  }

  /* 保存/恢复“上次未做完的练习”：完整快照写入 persisted.session，随云端同步。 */
  function normalizeSavedSession(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const ids = (Array.isArray(raw.ids) ? raw.ids : []).filter(
      (id) => typeof id === 'string' && QMAP.has(id)
    );
    if (!ids.length) return null;
    const answersSrc = raw.answers && typeof raw.answers === 'object' ? raw.answers : {};
    const answers = {};
    ids.forEach((id) => {
      if (answersSrc[id] && typeof answersSrc[id] === 'object') answers[id] = answersSrc[id];
    });
    const draftsSrc = raw.drafts && typeof raw.drafts === 'object' ? raw.drafts : {};
    const drafts = {};
    ids.forEach((id) => {
      const d = draftsSrc[id];
      if (d && typeof d === 'object') {
        drafts[id] = {
          text: typeof d.text === 'string' ? d.text : '',
          revealed: !!d.revealed,
          inputs: Array.isArray(d.inputs) ? d.inputs.slice() : []
        };
      }
    });
    let index = parseInt(raw.index, 10);
    if (!Number.isFinite(index)) index = 0;
    index = Math.max(0, Math.min(ids.length - 1, index));
    const session = {
      id: typeof raw.id === 'string' && raw.id ? raw.id : `${Date.now()}-resume`,
      ids,
      index,
      title: typeof raw.title === 'string' && raw.title ? raw.title : '练习',
      baseTitle:
        typeof raw.baseTitle === 'string' && raw.baseTitle
          ? raw.baseTitle
          : typeof raw.title === 'string' && raw.title
          ? raw.title
          : '练习',
      kind: typeof raw.kind === 'string' ? raw.kind : 'type',
      typeKey: typeof raw.typeKey === 'string' ? raw.typeKey : 'all',
      answers,
      drafts,
      shuffle: !!raw.shuffle,
      onlyWrong: !!raw.onlyWrong,
      startedAt:
        typeof raw.startedAt === 'number' && isFinite(raw.startedAt)
          ? raw.startedAt
          : Date.now(),
      finishedAt: null,
      returnToResult: false,
      paused: !!raw.paused
    };
    return hasSessionProgress(session) ? session : null;
  }

  let draftPersistTimer = null;
  /* 主动退出（返回 → 退出练习 → 回首页）：保留进度卡片，但下次进入不自动跳回答题；
     意外离开（关页 / 刷新 / 被请下线 / 断网）不会置位，下次进入自动回到原题。 */
  let exitPaused = false;

  function persistSavedSession() {
    const s = state.session;
    const snapshot =
      s && !s.returnToResult ? normalizeSavedSession(JSON.parse(JSON.stringify(s))) : null;
    if (snapshot) snapshot.paused = exitPaused;
    if (JSON.stringify(snapshot) === JSON.stringify(persisted.session)) return;
    persisted.session = snapshot;
    saveStore();
  }

  function clearSavedSession() {
    if (persisted.session == null) return;
    persisted.session = null;
    saveStore();
  }

  function scheduleDraftPersist() {
    clearTimeout(draftPersistTimer);
    draftPersistTimer = setTimeout(() => {
      if (state.screen === 'practice' && state.session && !state.session.returnToResult) {
        persistSavedSession();
      }
    }, 350);
  }

  /* 关页 / 切后台 / 跳转登录前，立即把输入框里的草稿与当前进度落盘，避免丢最后一步 */
  window.addEventListener('pagehide', () => {
    if (state.screen !== 'practice' || !state.session || state.session.returnToResult) return;
    const q = currentQ();
    if (q && !state.session.answers[q.id]) {
      const draft = getDraft(q.id);
      const ta = appEl.querySelector('.response-input');
      if (ta) draft.text = ta.value;
      const blanks = appEl.querySelectorAll('.blank-input');
      if (blanks.length) {
        if (!Array.isArray(draft.inputs)) draft.inputs = [];
        blanks.forEach((node) => {
          const i = parseInt(node.dataset.blank, 10);
          if (Number.isFinite(i)) draft.inputs[i] = node.value;
        });
      }
    }
    persistSavedSession();
  });

  function resumeSavedSession() {
    const saved = normalizeSavedSession(persisted.session);
    if (!saved) {
      persisted.session = null;
      saveStore();
      renderApp({ scrollTop: true });
      showToast('没有可继续的练习');
      return;
    }
    exitPaused = false;
    state.session = saved;
    state.screen = 'practice';
    state.overlay = null;
    state.answerFilter = 'all';
    lastFocused = null;
    renderOverlay();
    renderApp({ animate: true, scrollTop: true });
  }

  function goHome() {
    if (state.screen === 'practice' && state.session && !state.session.returnToResult) {
      exitPaused = true;
      persistSavedSession();
    }
    state.screen = 'home';
    state.session = null;
    state.overlay = null;
    state.answerFilter = 'all';
    lastFocused = null;
    renderOverlay();
    renderApp({ scrollTop: true });
  }

  function handlePracticeBack() {
    const s = state.session;
    if (!s) return;
    if (s.returnToResult) {
      s.returnToResult = false;
      state.screen = 'result';
      state.overlay = null;
      lastFocused = null;
      renderOverlay();
      renderApp({ scrollTop: true });
      return;
    }
    if (!hasSessionProgress(s)) {
      goHome();
      return;
    }
    openOverlay({ type: 'exit' });
  }

  /* ------------------------------------------------------------------ */
  /*  Home                                                              */
  /* ------------------------------------------------------------------ */

  function renderHome() {
    const st = computeStats('all');
    const acc = st.accuracy;
    const accText = acc === null ? '—' : `${acc}%`;
    const accPct = acc === null ? 0 : acc;
    const theme = currentTheme();
    const deviceLabel = DEVICE_META[currentChosenDevice()].label;
    const titleHtml = escapeHtml(DATA.meta.title).replace(
      '网络',
      '<span class="title-gradient">网络</span>'
    );

    const rows = TYPE_ORDER.map((key) => {
      const info = typeInfo(key);
      const ts = computeStats(key);
      const sub = ts.practiced ? `已练 ${ts.practiced} / ${ts.total}` : `${ts.total} 题`;
      const badge = ts.wrong ? `<span class="count-badge">错 ${ts.wrong}</span>` : '';
      return `<button class="practice-row" type="button" data-action="open-setup" data-type="${key}">
        <span class="type-icon tint-${info.color}">${icon(info.icon)}</span>
        <span class="row-main">
          <span class="row-title">${escapeHtml(info.name)}</span>
          <span class="row-sub">${sub}</span>
        </span>
        <span class="row-meta">${badge}<span class="chevron">${icon('chevronRight')}</span></span>
      </button>`;
    }).join('');

    const wrongSub = st.wrong
      ? `${st.wrong} 题待巩固 · 点击定位回看`
      : '暂无错题，继续保持';
    const wrongBadge = st.wrong ? `<span class="count-badge">${st.wrong}</span>` : '';

    const savedSession = normalizeSavedSession(persisted.session);
    let resumeCard = '';
    if (savedSession) {
      const rs = sessionSummary(savedSession);
      const totalSaved = savedSession.ids.length;
      const posSaved = Math.min(totalSaved, Math.max(1, savedSession.index + 1));
      const subParts = [`第 ${posSaved} / ${totalSaved} 题`, `已答 ${rs.answered} 题`];
      if (rs.wrong) subParts.push(`错 ${rs.wrong}`);
      resumeCard = `<button class="resume-card" type="button" data-action="resume-session">
        <span class="resume-icon">${icon('play')}</span>
        <span class="resume-main">
          <span class="resume-title">接着上次做</span>
          <span class="resume-sub">${escapeHtml(savedSession.title)} · ${subParts.join(' · ')}</span>
        </span>
        <span class="resume-cta">继续 ${icon('arrowRight')}</span>
      </button>`;
    }

    return `<main class="shell home-screen">
      <header class="home-header">
        <div>
          <p class="home-eyebrow">期末复习</p>
          <h1 class="home-title">${titleHtml}</h1>
          <p class="home-sub">${escapeHtml(DATA.meta.subtitle)} · ${QUESTIONS.length} 题</p>
        </div>
        <div class="home-header-actions">
          <button class="icon-button" type="button" data-action="toggle-theme" aria-label="切换为${theme === 'dark' ? '浅色' : '深色'}外观" title="切换外观">${icon(theme === 'dark' ? 'sun' : 'moon')}</button>
        </div>
      </header>
      ${resumeCard}

      <div class="home-layout">
        <section class="hero-card" aria-label="整体进度">
          <div class="hero-main">
            <div class="ring-wrap hero-ring ${acc === 100 ? 'is-full' : ''}">
              ${ringSVG(92, 9, accPct, acc === 100 ? 'green' : 'blue')}
              <div class="ring-center"><strong>${accText}</strong><span>正确率</span></div>
            </div>
            <div class="hero-copy">
              <span class="hero-kicker">${icon('layers')} 全部题型</span>
              <h2 class="hero-title">综合练习</h2>
              <p class="hero-sub"><span class="nowrap">已练 <b>${st.practiced}</b> / ${st.total} 题</span><span class="hero-dot" aria-hidden="true">·</span><span class="nowrap">错题 <b class="${st.wrong ? 'text-red' : ''}">${st.wrong}</b></span></p>
            </div>
          </div>
          <button class="primary-button hero-cta" type="button" data-action="open-setup" data-type="all">开始综合练习 ${icon('arrowRight')}</button>
        </section>

        <div class="home-practice">
          <div class="section-head">
            <h2 class="section-title">专项练习</h2>
            <span class="section-note">按题型单独练</span>
          </div>
          <section class="inset-group" aria-label="专项练习题型">
            ${rows}
          </section>
        </div>

        <div class="home-side">
          <button class="wrong-card" type="button" data-action="open-wrongbook">
            <span class="type-icon tint-red">${icon('book')}</span>
            <span class="row-main">
              <span class="row-title">错题本</span>
              <span class="row-sub">${wrongSub}</span>
            </span>
            <span class="row-meta">${wrongBadge}<span class="chevron">${icon('chevronRight')}</span></span>
          </button>

          <button class="memory-reset" type="button" data-action="open-reset">${icon('eraser')}<span>重置记忆</span></button>
        </div>
      </div>

      <footer class="home-footer">
        <div class="home-tools">
          <button class="device-entry" type="button" data-action="open-device" aria-label="切换界面模式，当前为${deviceLabel}">${icon('layout')}<span>界面模式</span><b>${deviceLabel}</b>${icon('chevronRight')}</button>
          ${fullscreenEntryHTML()}
        </div>
        <p class="footer-note">练习进度、错题与偏好仅保存在当前浏览器</p>
        <div class="credit-wrap home-credit">${creditHTML()}</div>
      </footer>
    </main>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Practice                                                          */
  /* ------------------------------------------------------------------ */

  function isStudyMode() {
    return !!persisted.settings.studyMode;
  }

  function renderChoiceBody(q, a) {
    const study = isStudyMode();
    const answered = !!a;
    const showAns = answered || study;
    const options = q.options
      .map((opt, i) => {
        let cls = 'option';
        let mark = '<span class="option-mark is-empty"></span>';
        if (showAns) {
          if (i === q.answer) {
            cls += ' is-correct';
            mark = `<span class="option-mark">${icon('check')}</span>`;
          } else if (answered && i === a.picked) {
            cls += ' is-wrong';
            mark = `<span class="option-mark">${icon('close')}</span>`;
          } else {
            cls += ' is-dim';
          }
        }
        return `<button class="${cls}" type="button" role="radio" aria-checked="${answered ? i === a.picked : study && i === q.answer}" data-action="choose" data-index="${i}" ${showAns ? 'disabled' : ''}>
          <span class="option-letter">${LETTERS[i]}</span>
          <span class="option-text">${opt}</span>
          ${mark}
        </button>`;
      })
      .join('');
    return `<h2 class="q-stem" id="question-stem">${q.stem}</h2>
      <div class="options" role="radiogroup" aria-labelledby="question-stem">${options}</div>`;
  }

  function renderTFBody(q, a) {
    const study = isStudyMode();
    const answered = !!a;
    const showAns = answered || study;
    const buttons = [true, false]
      .map((val) => {
        const picked = answered && a.picked === val;
        let cls = 'tf-option';
        if (showAns) {
          if (val === q.answer) cls += ' is-correct';
          else if (picked) cls += ' is-wrong';
          else cls += ' is-dim';
        }
        return `<button class="${cls}" type="button" data-action="tf" data-value="${val}" aria-pressed="${answered ? picked : study && val === q.answer}" ${showAns ? 'disabled' : ''}>
          <span class="tf-icon">${icon(val ? 'check' : 'close')}</span>
          <span class="tf-label">${val ? '正确' : '错误'}</span>
        </button>`;
      })
      .join('');
    return `<h2 class="q-stem" id="question-stem">${q.stem}</h2>
      <div class="tf-grid" role="group" aria-labelledby="question-stem">${buttons}</div>`;
  }

  function renderSelfBody(q, a) {
    const study = isStudyMode();
    const draft = getDraft(q.id);
    const isCode = q.type === 'coding';
    const locked = !!a || !!draft.revealed || study;
    const revealed = !!draft.revealed || !!a || study;
    const text = draft.text || '';
    const selfValue = a ? a.correct : null;
    const count = Array.from(text).length;
    const placeholder = isCode
      ? '在这里写出完整程序…'
      : '先写下你的答案，再查看参考答案自评。';

    let extra = '';
    if (!revealed) {
      extra = `<button class="soft-button" type="button" data-action="reveal">${icon('eye')} 查看参考答案</button>`;
    } else {
      const reference = isCode
        ? `<pre class="code-ref"><code>${escapeHtml(q.answer)}</code></pre>`
        : `<p class="reference-text">${fmtBlock(q.answer)}</p>`;
      extra = `<div class="reference-card">
          <div class="reference-head">
            <span class="reference-title">${icon('checkCircle')} 参考答案</span>
            <span class="ref-tag">${study ? '背题模式' : '对照自评'}</span>
          </div>
          ${q.guide ? `<details open class="study-guide" style="margin:12px 0 16px"><summary style="cursor:pointer;font-weight:600;padding:8px 0">分步讲解</summary><p class="reference-text" style="overflow-wrap:anywhere;line-height:1.8">${fmtBlock(q.guide)}</p></details><strong>答题要点</strong>` : ''}
          ${reference}${q.id === 'netbigshort4' ? '<svg viewBox="0 0 400 176" style="width:100%;max-width:600px" role="img" aria-label="拥塞窗口随轮次变化曲线"><path d="M30 10V150H390" stroke="currentColor" fill="none"/><polyline points="30,147 44,144 58,138 72,126 86,102 100,54 114,51 128,48 142,45 156,42 170,39 184,36 198,33 212,30 226,27 240,24 254,78 268,87 282,84 296,81 310,78 324,147 338,144 352,138 366,126 380,114" fill="none" stroke="#2784ed" stroke-width="2.5"/><g fill="currentColor" font-size="12"><text x="36" y="12">cwnd (MSS)</text><text x="6" y="26">42</text><text x="6" y="58">32</text><text x="6" y="117">12</text><text x="25" y="166">1</text><text x="95" y="166">6</text><text x="235" y="166">16</text><text x="263" y="166">18</text><text x="305" y="166">21</text><text x="375" y="166">26</text></g></svg>' : ''}
        </div>
        ${study ? '' : `<div class="self-assess">
          <p class="self-assess-q">对照参考答案，你的作答是否准确？</p>
          <div class="assess-buttons">
            <button class="assess-btn wrong ${selfValue === false ? 'active' : ''}" type="button" data-action="self" data-correct="0" aria-pressed="${selfValue === false}">${icon('close')} 还没答对</button>
            <button class="assess-btn correct ${selfValue === true ? 'active' : ''}" type="button" data-action="self" data-correct="1" aria-pressed="${selfValue === true}">${icon('check')} 答对了</button>
          </div>
        </div>`}`;
    }

    return `<h2 class="q-stem" id="question-stem">${fmtBlock(q.stem || q.title)}</h2>
      <div class="self-card">
        ${study && !text ? '' : `<div class="self-label-row">
          <label class="self-label" for="response-input">${isCode ? '你的代码' : '你的答案'}</label>
          <span class="self-count" id="char-count">${count} 字</span>
        </div>
        <textarea id="response-input" class="response-input ${isCode ? 'code' : ''}" placeholder="${placeholder}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${locked ? 'readonly' : ''}>${escapeHtml(text)}</textarea>
        ${isCode ? `<p class="field-hint">${icon('info')} 参考答案仅供自评，不运行代码。</p>` : ''}`}
        ${extra}
      </div>`;
  }

  function renderCompletionBody(q, a) {
    const study = isStudyMode();
    const checked = !!a;
    const showAns = checked || study;
    const draft = getDraft(q.id);
    const inputs = checked
      ? a.inputs
      : study
      ? q.reference
      : Array.isArray(draft.inputs) && draft.inputs.length
      ? draft.inputs
      : [];

    const lines = q.code
      .map((line, lineIndex) => {
        const parts = line.split(/\{\{(\d+)\}\}/g);
        let html = '';
        for (let i = 0; i < parts.length; i += 1) {
          if (i % 2 === 0) {
            html += escapeHtml(parts[i]);
          } else {
            const n = parseInt(parts[i], 10);
            const idx = n - 1;
            const val = inputs[idx] || '';
            const accept = q.accept[idx] || [''];
            const maxLen = accept.reduce((m, item) => Math.max(m, item.length), 2);
            const width = Math.min(Math.max(maxLen + 2, 3.8), 12);
            let cls = 'blank-input';
            let aria = `第 ${n} 空`;
            if (checked) {
              const ok = !!(a.flags && a.flags[idx]);
              cls += ok ? ' is-correct' : ' is-wrong';
              aria += ok ? '，回答正确' : '，回答错误';
            } else if (study) {
              cls += ' is-correct';
              aria += '，参考答案';
            }
            html += `<input class="${cls}" type="text" data-blank="${idx}" value="${escapeHtml(val)}" style="--w:${width}" aria-label="${aria}" placeholder="?" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${showAns ? 'readonly tabindex="-1"' : ''}>`;
          }
        }
        return `<div class="code-line"><span class="line-no" aria-hidden="true">${lineIndex + 1}</span><span class="line-code">${html || ' '}</span></div>`;
      })
      .join('');

    let extra = '';
    if (!showAns) {
      extra = `<button class="primary-button wide check-btn" type="button" data-action="check-blanks">${icon('checkCircle')} 检查答案</button>`;
    } else {
      const chips = q.reference
        .map((ans, i) => {
          const ok = checked ? !!(a.flags && a.flags[i]) : true;
          return `<span class="blank-answer ${ok ? 'ok' : 'miss'}"><em>(${i + 1})</em><code>${escapeHtml(ans)}</code></span>`;
        })
        .join('');
      extra = `${checked ? renderFeedback(q, a) : ''}
        <div class="reference-card">
          <div class="reference-head">
            <span class="reference-title">${icon('checkCircle')} 参考答案</span>
            <span class="ref-tag">共 ${q.reference.length} 空</span>
          </div>
          <div class="blank-answers">${chips}</div>
          ${q.referenceNote ? `<p class="reference-note">${fmtInline(q.referenceNote)}</p>` : ''}
        </div>`;
    }

    return `<h2 class="q-stem" id="question-stem">${fmtInline(q.title)}</h2>
      <p class="q-prompt">${fmtInline(q.prompt || '补全代码中的空白。')}</p>
      <div class="code-window" role="group" aria-labelledby="question-stem">
        <div class="code-top">
          <span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="code-lang">Python</span>
          <span class="code-hint">${checked ? '已批改' : study ? '背题模式 · 已填入参考答案' : '点击空白处填写'}</span>
        </div>
        <div class="code-body">${lines}</div>
      </div>
      ${extra}`;
  }

  function renderQuestionBody(q, a) {
    if (q.type === 'choice') return renderChoiceBody(q, a);
    if (q.type === 'tf') return renderTFBody(q, a);
    if (q.type === 'essay' || q.type === 'calc' || q.type === 'short' || q.type === 'coding') return renderSelfBody(q, a);
    if (q.type === 'completion') return renderCompletionBody(q, a);
    return '';
  }

  function renderFeedback(q, a) {
    if (!a) {
      if (isStudyMode() && (q.type === 'choice' || q.type === 'tf')) {
        const ansText = q.type === 'choice' ? LETTERS[q.answer] : q.answer ? '正确' : '错误';
        return `<div class="feedback study" role="status">
          <span class="feedback-icon">${icon('eye')}</span>
          <span class="feedback-copy"><strong>正确答案：${ansText}</strong><span>背题模式 · 直接查看答案，不计入错题与统计</span></span>
        </div>`;
      }
      return '';
    }
    let title = '';
    let sub = '';
    if (q.type === 'completion') {
      if (a.correct) {
        title = '全部正确';
        sub = [`答对 ${a.correctCount} / ${q.reference.length} 空`, a.clearedWrong ? '已从错题本移出' : '']
          .filter(Boolean)
          .join(' · ');
      } else {
        title = `答错 ${q.reference.length - a.correctCount} 空`;
        sub = `答对 ${a.correctCount} / ${q.reference.length} 空 · 已记入错题本`;
      }
    } else if (q.type === 'essay' || q.type === 'calc' || q.type === 'short' || q.type === 'coding') {
      if (a.correct) {
        title = '自评：答对了';
        sub = a.clearedWrong ? '已从错题本移出' : '已掌握，继续保持';
      } else {
        title = '自评：还没答对';
        sub = '已记入错题本，之后可以回看';
      }
    } else {
      const ansText = q.type === 'choice' ? LETTERS[q.answer] : q.answer ? '正确' : '错误';
      if (a.correct) {
        title = '回答正确';
        sub = a.clearedWrong ? '已从错题本移出' : '';
      } else {
        title = '回答错误';
        sub = `正确答案：${ansText} · 已记入错题本`;
      }
    }
    return `<div class="feedback ${a.correct ? 'ok' : 'bad'}" role="status">
      <span class="feedback-icon">${icon(a.correct ? 'check' : 'close')}</span>
      <span class="feedback-copy"><strong>${title}</strong>${sub ? `<span>${sub}</span>` : ''}</span>
    </div>`;
  }

  function renderAnalysis(q, a) {
    if ((!a && !isStudyMode()) || !q.analysis) return '';
    return `<div class="analysis-card" role="note">
      <div class="analysis-head">${icon('info')}<span>答案解析</span></div>
      <div class="analysis-body">${q.analysis}</div>
    </div>`;
  }


  function renderPracticeAside(s, sum, idx, info, showTypeChip) {
    const total = sum.total;
    const progressPct = total ? (sum.answered / total) * 100 : 0;
    const accuracy = sum.answered ? Math.round((sum.correct / sum.answered) * 100) : null;
    const ringTone = sum.wrong === 0 && sum.answered > 0 ? 'green' : 'blue';
    const dots = s.ids
      .map((id, i) => {
        const ans = s.answers[id];
        let cls = 'aside-dot';
        if (ans) cls += ans.correct ? ' is-right' : ' is-wrong';
        if (i === idx) cls += ' is-current';
        const stateText = ans ? (ans.correct ? '已答对' : '已答错') : '未作答';
        return `<button class="${cls}" type="button" data-action="jump-q" data-index="${i}" aria-label="第 ${i + 1} 题，${stateText}${i === idx ? '，当前题' : ''}"${i === idx ? ' aria-current="true"' : ''}>${i + 1}</button>`;
      })
      .join('');
    return `<aside class="practice-aside" aria-label="本轮练习概览">
      <section class="aside-card aside-overview">
        <div class="aside-head">
          <span class="aside-kicker">本轮练习</span>
          <span class="aside-mode">${sum.answered} 已答 · ${sum.unanswered} 未答</span>
        </div>
        <div class="aside-ring-row">
          <div class="ring-wrap aside-ring" style="width:74px;height:74px">
            ${ringSVG(74, 8, progressPct, ringTone)}
            <div class="ring-center"><strong>${sum.answered}/${total}</strong><span>已答</span></div>
          </div>
          <div class="aside-copy">
            <span class="aside-progress-title">第 ${idx + 1} 题 <span>/ ${total}</span></span>
            <span class="aside-progress-sub">${showTypeChip ? escapeHtml(info.name) + ' · ' : ''}${escapeHtml(s.title)}</span>
            <span class="aside-progress-sub">正确率 ${accuracy === null ? '—' : accuracy + '%'}</span>
          </div>
        </div>
        <div class="aside-stats">
          <div class="aside-stat is-right"><strong>${sum.correct}</strong><span>答对</span></div>
          <div class="aside-stat is-wrong"><strong>${sum.wrong}</strong><span>答错</span></div>
          <div class="aside-stat"><strong>${sum.unanswered}</strong><span>未答</span></div>
        </div>
      </section>
      <section class="aside-card aside-nav">
        <div class="aside-head">
          <span class="aside-kicker">题号导航</span>
          <span class="aside-mode">点击跳转</span>
        </div>
        <div class="aside-grid" role="group" aria-label="题号导航">${dots}</div>
        <div class="aside-legend">
          <span><i class="legend-swatch is-right"></i>答对</span>
          <span><i class="legend-swatch is-wrong"></i>答错</span>
          <span><i class="legend-swatch is-current"></i>当前</span>
        </div>
      </section>
    </aside>`;
  }

  function renderPractice(animate) {
    const s = state.session;
    const q = currentQ();
    if (!s || !q) return '';
    const info = typeInfo(q.type);
    const idx = s.index;
    const total = s.ids.length;
    const last = idx === total - 1;
    const a = s.answers[q.id];
    const answered = countAnswered(s);
    const wrong = countWrong(s);
    const sum = sessionSummary(s);
    const progress = ((idx + 1) / total) * 100;
    const showTypeChip = s.typeKey === 'all';

    const study = isStudyMode();
    const tags = [];
    if (study) {
      tags.push(`<span class="type-chip tint-purple">${icon('eye')}背题</span>`);
    }
    if (showTypeChip) {
      tags.push(
        `<span class="type-chip tint-${info.color}">${icon(info.icon)}${escapeHtml(info.name)}</span>`
      );
    }
    if (s.shuffle) {
      tags.push(`<span class="type-chip neutral">${icon('shuffle')}乱序</span>`);
    }
    if (s.onlyWrong && !showTypeChip) {
      tags.push(`<span class="type-chip danger">${icon('undo')}错题</span>`);
    }

    const backIcon = s.returnToResult ? 'chevronLeft' : 'close';
    const nextLabel = last ? (s.returnToResult ? '返回结果' : '查看结果') : '下一题';
    const asideHtml =
      currentChosenDevice() !== 'phone' ? renderPracticeAside(s, sum, idx, info, showTypeChip) : '';

    return `<div class="practice-screen">
      <header class="practice-header">
        <div class="practice-chrome">
          <div class="practice-nav">
            <button class="icon-button ghost" type="button" data-action="practice-back" aria-label="${s.returnToResult ? '返回结果' : '退出练习'}">${icon(backIcon)}</button>
            <div class="practice-title" title="${escapeHtml(s.title)}">${escapeHtml(s.title)}</div>
            <div class="practice-nav-actions">
              <button class="study-toggle ${study ? 'is-on' : ''}" type="button" data-action="toggle-study-mode" aria-pressed="${study}" title="${study ? '当前为背题模式，点击切回刷题' : '切换为背题模式（直接显示答案）'}">${icon('eye')}<span>背题</span></button>
              ${fullscreenNavButtonHTML()}
              <button class="icon-button ghost" type="button" data-action="open-answers" aria-label="打开答题卡">${icon('grid')}</button>
            </div>
          </div>
          <div class="practice-progress">
            <div class="progress-track" role="progressbar" aria-label="练习进度" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${idx + 1}">
              <span class="progress-value" style="width:${progress.toFixed(2)}%"></span>
            </div>
            <div class="progress-meta">
              <span>第 ${idx + 1} / ${total} 题</span>
              <span>已答 ${answered}${wrong ? ` · <span class="meta-wrong">错 ${wrong}</span>` : ''}</span>
            </div>
          </div>
        </div>
      </header>

      <main class="practice-main">
        <article class="question-card type-${q.type} ${animate ? 'question-enter' : ''}" data-qid="${q.id}" tabindex="-1">
          <div class="q-meta">
            <div class="q-tags">${tags.join('')}</div>
            <span class="q-source">${q.localNo ? '第 ' + q.localNo + ' 题' : '题库第 ' + q.number + ' 题'}</span>
          </div>
          ${renderQuestionBody(q, a)}
          ${q.type === 'completion' ? '' : renderFeedback(q, a)}
          ${renderAnalysis(q, a)}
        </article>
        ${asideHtml}
        <div class="credit-wrap practice-credit">${creditHTML()}</div>
      </main>

      <footer class="practice-footer">
        <div class="footer-inner">
          ${a && !study ? `<button class="text-button" type="button" data-action="retry-current">重做本题</button>` : ''}
          <div class="footer-actions">
            <button class="secondary-button" type="button" data-action="prev" ${idx === 0 ? 'disabled' : ''}>上一题</button>
            <button class="primary-button" type="button" data-action="next">${nextLabel}</button>
          </div>
        </div>
      </footer>
    </div>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Result                                                            */
  /* ------------------------------------------------------------------ */

  function renderResult() {
    const s = state.session;
    if (!s) return '';
    const sum = sessionSummary(s);
    const full = sum.total > 0 && sum.correct === sum.total;
    let title = '练习完成';
    if (full) title = '全部答对';
    else if (sum.answered === 0) title = '本轮未作答';
    const elapsed = formatDuration((s.finishedAt || Date.now()) - s.startedAt);
    const hasSelf = s.ids.some((id) => {
      const q = QMAP.get(id);
      return q && (q.type === 'essay' || q.type === 'calc' || q.type === 'short' || q.type === 'coding');
    });

    const skippedCard =
      sum.unanswered > 0
        ? `<div class="skipped-card">
            <div class="skipped-copy">
              <strong>还有 ${sum.unanswered} 题未作答</strong>
              <span>可以回到未完成的题目继续作答。</span>
            </div>
            <button class="pill-button" type="button" data-action="resume-skipped">继续作答</button>
          </div>`
        : '';

    const actions =
      sum.wrong > 0
        ? `<button class="primary-button" type="button" data-action="redo-wrong">${icon('undo')} 重做错题（${sum.wrong}）</button>
           <div class="result-actions-row">
             <button class="secondary-button" type="button" data-action="redo-round">重做本轮</button>
             <button class="secondary-button" type="button" data-action="go-home">返回首页</button>
           </div>`
        : `<button class="primary-button" type="button" data-action="redo-round">${icon('undo')} 重做本轮</button>
           <button class="secondary-button" type="button" data-action="go-home">返回首页</button>`;

    const reviewItems = sum.wrongItems
      .map((it) => {
        const q = QMAP.get(it.id);
        if (!q) return '';
        const info = typeInfo(q.type);
        return `<button class="review-item" type="button" data-action="review-wrong" data-id="${q.id}">
          <span class="review-no">${it.idx + 1}</span>
          <span class="review-main">
            <span class="review-meta">${escapeHtml(info.name)} · ${q.localNo ? '第 ' + q.localNo + ' 题' : '题库第 ' + q.number + ' 题'}</span>
            <span class="review-stem">${fmtInline(questionSnippet(q))}</span>
            <span class="review-note">${escapeHtml(it.answer.note || '本题答错')}</span>
          </span>
          <span class="chevron">${icon('chevronRight')}</span>
        </button>`;
      })
      .join('');

    const reviewSection = sum.wrong
      ? `<section class="review-section" aria-labelledby="review-title">
          <div class="review-head">
            <h2 class="review-title" id="review-title">错题定位</h2>
            <span class="review-count">点击回看并重做</span>
          </div>
          <div class="review-list">${reviewItems}</div>
        </section>`
      : '';

    return `<main class="shell result-screen">
      <div class="result-top">
        <section class="result-hero">
          <div class="ring-wrap result-ring ${full ? 'is-full' : ''}">
            ${ringSVG(168, 14, sum.pct, full ? 'green' : 'blue')}
            <div class="ring-center"><strong>${sum.pct}%</strong><span>正确率</span></div>
          </div>
          <h1 class="result-title">${title}</h1>
          <p class="result-sub">${escapeHtml(s.title)} · 用时 ${elapsed}</p>
        </section>

        <div class="result-panel">
          <section class="result-stats" aria-label="本轮成绩">
            <div class="result-stat ok"><strong>${sum.correct}</strong><span>答对</span></div>
            <div class="result-stat bad"><strong>${sum.wrong}</strong><span>答错</span></div>
            <div class="result-stat skip"><strong>${sum.unanswered}</strong><span>未答</span></div>
          </section>
          ${hasSelf ? '<p class="result-footnote">简答题与编程题按自评结果统计</p>' : ''}
          ${skippedCard}

          <div class="result-actions">${actions}</div>
        </div>
      </div>
      ${reviewSection}
      <div class="credit-wrap result-credit">${creditHTML()}</div>
    </main>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Wrong book                                                        */
  /* ------------------------------------------------------------------ */

  function renderWrongbook() {
    const list = getWrongList();
    let content = '';
    if (list.length) {
      const rows = list
        .map((q) => {
          const info = typeInfo(q.type);
          const stat = persisted.stats[q.id] || {};
          const note = stat.lastNote || '上次作答错误';
          return `<button class="wrong-item" type="button" data-action="wrong-item" data-id="${q.id}">
            <span class="type-icon tint-${info.color}">${icon(info.icon)}</span>
            <span class="wrong-main">
              <span class="wrong-meta">${escapeHtml(info.name)} · 第 ${q.localNo || q.number} 题</span>
              <span class="wrong-stem">${fmtInline(questionSnippet(q))}</span>
              <span class="wrong-note">上次：${escapeHtml(note)}</span>
            </span>
            <span class="chevron">${icon('chevronRight')}</span>
          </button>`;
        })
        .join('');
      content = `<div class="wrong-list">${rows}</div>`;
    } else {
      content = `<div class="empty-card">
        <span class="empty-icon">${icon('check')}</span>
        <h2>暂无错题</h2>
        <p>练习中答错的题目会自动出现在这里，<br>答对后自动移出。</p>
        <button class="primary-button fit" type="button" data-action="go-home">去练习</button>
      </div>`;
    }

    return `<main class="shell wrongbook-screen">
      <nav class="subnav" aria-label="页面导航">
        <button class="nav-back" type="button" data-action="go-home">${icon('chevronLeft')}<span>首页</span></button>
        ${list.length ? '<button class="nav-action danger" type="button" data-action="open-clear-wrong">清空</button>' : ''}
      </nav>
      <header class="page-head">
        <h1 class="page-title">错题本</h1>
        <p class="page-sub">${list.length ? `${list.length} 道待巩固 · 答对后自动移出，点击可定位重做` : '答错的题目会自动收录在这里'}</p>
      </header>
      ${content}
      <div class="credit-wrap wrongbook-credit">${creditHTML()}</div>
    </main>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Overlays                                                          */
  /* ------------------------------------------------------------------ */

  function syncAppInert(hidden) {
    if (hidden) {
      appEl.inert = true;
      appEl.setAttribute('aria-hidden', 'true');
    } else {
      appEl.inert = false;
      appEl.removeAttribute('aria-hidden');
    }
  }

  function patchSetupOverlayInPlace() {
    const sheet = document.querySelector('#overlay-root .sheet-setup');
    if (!sheet || !state.overlay || state.overlay.type !== 'setup') return false;
    const stats = computeStats(state.setup.type);
    const shuffle = !!persisted.settings.shuffle;
    const study = isStudyMode();
    const onlyWrong = !!state.setup.onlyWrong;
    const count = onlyWrong ? stats.wrong : stats.total;
    const summary = `<b>${count}</b> 题 · ${study ? '背题' : '刷题'} · ${shuffle ? '乱序' : '顺序'}${
      onlyWrong ? ' · 仅错题' : ''
    }`;

    sheet.querySelectorAll('[data-action="set-shuffle"]').forEach((btn) => {
      const on = (btn.dataset.value === '1') === shuffle;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const shuffleRow = sheet.querySelector('[data-action="set-shuffle"]')?.closest('.setting-row');
    const shuffleSub = shuffleRow?.querySelector('.setting-sub');
    if (shuffleSub) {
      shuffleSub.textContent = shuffle ? '题目顺序将随机打乱' : '按题库原有顺序出题';
    }

    sheet.querySelectorAll('[data-action="set-study-mode"]').forEach((btn) => {
      const on = (btn.dataset.value === '1') === study;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const studyRow = sheet.querySelector('[data-action="set-study-mode"]')?.closest('.setting-row');
    const studySub = studyRow?.querySelector('.setting-sub');
    if (studySub) {
      studySub.textContent = study ? '直接显示答案与解析，不计入错题' : '作答后公布答案并计入统计';
    }

    const wrongSwitch = sheet.querySelector('[data-action="toggle-only-wrong"]');
    if (wrongSwitch) {
      wrongSwitch.classList.toggle('is-on', onlyWrong);
      wrongSwitch.setAttribute('aria-checked', String(onlyWrong));
    }

    const summaryEl = sheet.querySelector('.sheet-summary span:last-child');
    if (summaryEl) summaryEl.innerHTML = summary;

    const startBtn = sheet.querySelector('[data-action="start-session"]');
    if (startBtn) {
      startBtn.textContent = study ? '开始背题' : '开始练习';
      startBtn.disabled = count === 0;
    }
    return true;
  }

  function patchAnswersOverlayInPlace() {
    const sheet = document.querySelector('#overlay-root .sheet-answers');
    const s = state.session;
    if (!sheet || !s || !state.overlay || state.overlay.type !== 'answers') return false;
    const filter = state.answerFilter;
    sheet.querySelectorAll('[data-action="set-answer-filter"]').forEach((btn) => {
      const on = btn.dataset.filter === filter;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const tip = sheet.querySelector('.answer-tip');
    if (tip) tip.textContent = filter === 'wrong' ? '点击题号定位' : '点击题号跳转';

    const scroll = sheet.querySelector('.answer-scroll');
    if (scroll) {
      const items = s.ids.map((id, index) => ({ id, index, answer: s.answers[id] }));
      const shown = filter === 'wrong' ? items.filter((it) => it.answer && !it.answer.correct) : items;
      if (shown.length) {
        const grid = shown
          .map((it) => {
            let cls = 'answer-cell';
            let stateText = '未作答';
            if (it.answer) {
              cls += it.answer.correct ? ' is-correct' : ' is-wrong';
              stateText = it.answer.correct ? '已答对' : '已答错';
            }
            if (it.index === s.index) cls += ' is-current';
            return `<button class="${cls}" type="button" data-action="jump" data-index="${it.index}" aria-label="第 ${it.index + 1} 题，${stateText}">${it.index + 1}</button>`;
          })
          .join('');
        scroll.innerHTML = `<div class="answer-grid">${grid}</div>`;
      } else {
        scroll.innerHTML = `<div class="answer-empty">${icon('checkCircle')}<strong>本轮没有错题</strong><span>继续保持</span></div>`;
      }
    }
    return true;
  }

  function renderOverlay(focusSelector) {
    const root = document.getElementById('overlay-root');
    if (!root) return;

    if (!state.overlay) {
      root.innerHTML = '';
      syncAppInert(false);
      document.body.classList.remove('has-overlay');
      return;
    }

    const overlay = state.overlay;
    let html = '';

    if (overlay.type === 'device') {
      const current = currentChosenDevice();
      const recommended = overlay.recommended || detectDevice();
      const options = DEVICE_ORDER.map((value) => {
        const meta = DEVICE_META[value];
        const selected = current === value;
        const isRecommended = recommended === value;
        return `<button class="device-option ${selected ? 'is-selected' : ''}" type="button" data-action="choose-device" data-device="${value}" aria-pressed="${selected}">
          <span class="type-icon lg tint-${meta.color}">${icon(meta.icon)}</span>
          <span class="device-copy">
            <span class="device-name">${meta.label}${isRecommended ? '<em class="device-recommend">本机推荐</em>' : ''}</span>
            <span class="device-desc">${meta.desc}</span>
          </span>
          <span class="device-check">${selected ? icon('check') : icon('chevronRight')}</span>
        </button>`;
      }).join('');

      html = `<div class="backdrop" data-backdrop="1">
        <section class="sheet sheet-device" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1" data-autofocus>
          <div class="sheet-grabber" aria-hidden="true"></div>
          <header class="sheet-head">
            <span class="type-icon lg tint-indigo">${icon('layout')}</span>
            <div class="sheet-head-copy">
              <h2 class="sheet-title" id="sheet-title">${overlay.forced ? '选择界面模式' : '切换界面模式'}</h2>
              <p class="sheet-sub">${overlay.forced ? '首次使用，请先选择你想要的界面排版。' : '选择后立即切换排版，不会影响练习进度。'}</p>
            </div>
            ${overlay.forced ? '' : `<button class="sheet-close" type="button" data-action="close-overlay" aria-label="关闭">${icon('close')}</button>`}
          </header>
          <div class="device-options" role="group" aria-label="界面模式">${options}</div>
          <p class="device-hint">${overlay.forced ? '选择后会自动记住，之后可在首页「界面模式」随时切换。' : '练习进度、错题本与统计在三套界面之间通用。'}</p>
        </section>
      </div>`;
    } else if (overlay.type === 'setup') {
      const info = typeInfo(state.setup.type);
      const stats = computeStats(state.setup.type);
      const shuffle = !!persisted.settings.shuffle;
      const study = isStudyMode();
      const count = state.setup.onlyWrong ? stats.wrong : stats.total;
      const summary = `<b>${count}</b> 题 · ${study ? '背题' : '刷题'} · ${shuffle ? '乱序' : '顺序'}${
        state.setup.onlyWrong ? ' · 仅错题' : ''
      }`;
      const sub = `共 ${stats.total} 题 · 已练 ${stats.practiced} 题${
        stats.wrong ? ` · 错题 ${stats.wrong} 题` : ''
      }`;
      const onlyWrongRow =
        stats.wrong > 0
          ? `<div class="setting-row">
              <div>
                <div class="setting-title">只练错题</div>
                <div class="setting-sub">${state.setup.type === 'all' ? '全部题型' : escapeHtml(info.name)}中待巩固的 ${stats.wrong} 道题</div>
              </div>
              <button class="switch ${state.setup.onlyWrong ? 'is-on' : ''}" type="button" role="switch" aria-checked="${state.setup.onlyWrong}" aria-label="只练错题" data-action="toggle-only-wrong"><span></span></button>
            </div>`
          : '';

      html = `<div class="backdrop" data-backdrop="1">
        <section class="sheet sheet-setup" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1" data-autofocus>
          <div class="sheet-grabber" aria-hidden="true"></div>
          <header class="sheet-head">
            <span class="type-icon lg tint-${info.color}">${icon(info.icon)}</span>
            <div class="sheet-head-copy">
              <h2 class="sheet-title" id="sheet-title">${escapeHtml(info.name)}</h2>
              <p class="sheet-sub">${sub}</p>
            </div>
            <button class="sheet-close" type="button" data-action="close-overlay" aria-label="关闭">${icon('close')}</button>
          </header>
          <div class="setup-list">
            <div class="setting-row">
              <div>
                <div class="setting-title">出题顺序</div>
                <div class="setting-sub">${shuffle ? '题目顺序将随机打乱' : '按题库原有顺序出题'}</div>
              </div>
              <div class="segmented" role="group" aria-label="出题顺序">
                <button class="${!shuffle ? 'active' : ''}" type="button" data-action="set-shuffle" data-value="0" aria-pressed="${!shuffle}">顺序</button>
                <button class="${shuffle ? 'active' : ''}" type="button" data-action="set-shuffle" data-value="1" aria-pressed="${shuffle}">乱序</button>
              </div>
            </div>
            <div class="setting-row">
              <div>
                <div class="setting-title">练习模式</div>
                <div class="setting-sub">${study ? '直接显示答案与解析，不计入错题' : '作答后公布答案并计入统计'}</div>
              </div>
              <div class="segmented" role="group" aria-label="练习模式">
                <button class="${!study ? 'active' : ''}" type="button" data-action="set-study-mode" data-value="0" aria-pressed="${!study}">刷题</button>
                <button class="${study ? 'active' : ''}" type="button" data-action="set-study-mode" data-value="1" aria-pressed="${study}">背题</button>
              </div>
            </div>
            ${onlyWrongRow}
          </div>
          <div class="sheet-summary">
            <span>本次练习</span>
            <span>${summary}</span>
          </div>
          <button class="primary-button sheet-primary" type="button" data-action="start-session" ${count === 0 ? 'disabled' : ''}>${study ? '开始背题' : '开始练习'}</button>
        </section>
      </div>`;
    } else if (overlay.type === 'answers') {
      const s = state.session;
      if (s) {
        const sum = sessionSummary(s);
        const filter = state.answerFilter;
        const items = s.ids.map((id, index) => ({
          id,
          index,
          answer: s.answers[id]
        }));
        const shown =
          filter === 'wrong'
            ? items.filter((it) => it.answer && !it.answer.correct)
            : items;
        const grid = shown
          .map((it) => {
            let cls = 'answer-cell';
            let stateText = '未作答';
            if (it.answer) {
              cls += it.answer.correct ? ' is-correct' : ' is-wrong';
              stateText = it.answer.correct ? '已答对' : '已答错';
            }
            if (it.index === s.index) cls += ' is-current';
            return `<button class="${cls}" type="button" data-action="jump" data-index="${it.index}" aria-label="第 ${it.index + 1} 题，${stateText}">${it.index + 1}</button>`;
          })
          .join('');
        const subtitle = `已答 ${sum.answered} / ${sum.total} · 正确 ${sum.correct}${
          sum.wrong ? ` · 错误 ${sum.wrong}` : ''
        }${sum.unanswered ? ` · 未答 ${sum.unanswered}` : ''}`;

        html = `<div class="backdrop" data-backdrop="1">
          <section class="sheet sheet-answers" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1" data-autofocus>
            <div class="sheet-grabber" aria-hidden="true"></div>
            <header class="sheet-head compact">
              <div class="sheet-head-copy">
                <h2 class="sheet-title" id="sheet-title">答题卡</h2>
                <p class="sheet-sub">${subtitle}</p>
              </div>
              <button class="sheet-close" type="button" data-action="close-overlay" aria-label="关闭">${icon('close')}</button>
            </header>
            <div class="answer-controls">
              ${
                sum.wrong > 0
                  ? `<div class="segmented small" role="group" aria-label="筛选题目">
                      <button class="${filter === 'all' ? 'active' : ''}" type="button" data-action="set-answer-filter" data-filter="all" aria-pressed="${filter === 'all'}">全部 ${sum.total}</button>
                      <button class="${filter === 'wrong' ? 'active' : ''}" type="button" data-action="set-answer-filter" data-filter="wrong" aria-pressed="${filter === 'wrong'}">只看错题 ${sum.wrong}</button>
                    </div>
                    <span class="answer-tip">${filter === 'wrong' ? '点击题号定位' : '点击题号跳转'}</span>`
                  : `<span class="answer-tip">点击题号快速跳转</span>`
              }
            </div>
            <div class="answer-scroll">
              ${
                shown.length
                  ? `<div class="answer-grid">${grid}</div>`
                  : `<div class="answer-empty">${icon('checkCircle')}<strong>本轮没有错题</strong><span>继续保持</span></div>`
              }
            </div>
            <div class="legend">
              <span><i class="legend-dot correct"></i>答对</span>
              <span><i class="legend-dot wrong"></i>答错</span>
              <span><i class="legend-dot empty"></i>未答</span>
              <span><i class="legend-dot current"></i>当前</span>
            </div>
          </section>
        </div>`;
      }
    } else if (overlay.type === 'exit') {
      html = `<div class="backdrop" data-backdrop="1">
        <section class="sheet sheet-confirm" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <div class="sheet-grabber" aria-hidden="true"></div>
          <h2 class="confirm-title" id="sheet-title">退出本次练习？</h2>
          <p class="confirm-text">已作答的题目会保留学习记录，本轮未完成的进度不会保存。</p>
          <div class="btn-stack">
            <button class="primary-button" type="button" data-action="close-overlay" data-autofocus>继续练习</button>
            <button class="destructive-button" type="button" data-action="confirm-exit">退出练习</button>
          </div>
        </section>
      </div>`;
    } else if (overlay.type === 'reset') {
      html = `<div class="backdrop" data-backdrop="1">
        <section class="sheet sheet-confirm" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <div class="sheet-grabber" aria-hidden="true"></div>
          <h2 class="confirm-title" id="sheet-title">重置全部记忆？</h2>
          <p class="confirm-text">将清空已练进度、错题本和正确率，并恢复默认的出题顺序与外观主题；界面模式会保留。此操作不可撤销。</p>
          <div class="btn-stack">
            <button class="primary-button" type="button" data-action="close-overlay" data-autofocus>取消</button>
            <button class="destructive-button" type="button" data-action="confirm-reset">重置记忆</button>
          </div>
        </section>
      </div>`;
    } else if (overlay.type === 'clearWrong') {
      const count = getWrongList().length;
      html = `<div class="backdrop" data-backdrop="1">
        <section class="sheet sheet-confirm" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <div class="sheet-grabber" aria-hidden="true"></div>
          <h2 class="confirm-title" id="sheet-title">清空错题本？</h2>
          <p class="confirm-text">将移除错题本中的 ${count} 道题及其作答记录，此操作不可撤销。</p>
          <div class="btn-stack">
            <button class="primary-button" type="button" data-action="close-overlay" data-autofocus>取消</button>
            <button class="destructive-button" type="button" data-action="confirm-clear-wrong">清空错题本</button>
          </div>
        </section>
      </div>`;
    }

    root.innerHTML = html;
    syncAppInert(true);
    document.body.classList.add('has-overlay');

    const target =
      (typeof focusSelector === 'string' && root.querySelector(focusSelector)) ||
      root.querySelector('[data-autofocus]') ||
      root.querySelector('.sheet');
    focusWithoutScroll(target);
  }

  function openOverlay(overlay) {
    if (!state.overlay) lastFocused = document.activeElement;
    state.overlay = overlay;
    renderOverlay();
  }

  function closeOverlay() {
    if (!state.overlay) return;
    if (state.overlay.type === 'device' && state.overlay.forced) return;
    state.overlay = null;
    renderOverlay();
    if (lastFocused && document.contains(lastFocused)) {
      focusWithoutScroll(lastFocused);
    }
    lastFocused = null;
  }

  /* ------------------------------------------------------------------ */
  /*  Toast                                                             */
  /* ------------------------------------------------------------------ */

  let toastToken = 0;

  function showToast(message) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    toastToken += 1;
    const token = toastToken;
    root.innerHTML = `<div class="toast">${escapeHtml(message)}</div>`;
    const node = root.firstElementChild;
    window.setTimeout(() => {
      if (token !== toastToken || !node) return;
      node.classList.add('is-leaving');
      window.setTimeout(() => {
        if (token !== toastToken) return;
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 230);
    }, 1800);
  }

  /* ------------------------------------------------------------------ */
  /*  Textarea helpers                                                  */
  /* ------------------------------------------------------------------ */

  function autoGrow(el) {
    if (!el) return;
    const max = el.classList.contains('code') ? 560 : 420;
    el.style.height = 'auto';
    const next = Math.min(el.scrollHeight + 2, max);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
  }

  function autoGrowAll() {
    appEl.querySelectorAll('.response-input').forEach((el) => autoGrow(el));
  }

  /* ------------------------------------------------------------------ */
  /*  Render app                                                        */
  /* ------------------------------------------------------------------ */

  function updateTitle() {
    if (state.screen === 'practice' && state.session) {
      document.title = `第 ${state.session.index + 1} 题 · ${state.session.title} · 计算机网络题库`;
    } else if (state.screen === 'result') {
      document.title = '练习结果 · 计算机网络题库';
    } else if (state.screen === 'wrongbook') {
      document.title = '错题本 · 计算机网络题库';
    } else {
      document.title = `${DATA.meta.title} · 期末题库`;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  学习状态上报（只发给服务器，供悬浮窗「在线」列表展示）              */
  /*  展示内容：学科 · 题型版块 · 第几题 / 共几题 · 已答几题              */
  /* ------------------------------------------------------------------ */

  const ACTIVITY_SUBJECT = 'net';
  let activityTimer = null;
  let activitySig = '';

  function buildActivity() {
    const gateEl = document.getElementById('qz-subject-gate');
    const gateOpen = !!(gateEl && document.documentElement.classList.contains('qz-gate-open'));
    if (gateOpen) return { subject: 'gate', view: 'gate' };
    const s = state.session;
    const view =
      state.screen === 'practice' && s
        ? 'practice'
        : state.screen === 'result' && s
        ? 'result'
        : state.screen === 'wrongbook'
        ? 'wrongbook'
        : 'home';
    const act = { subject: ACTIVITY_SUBJECT, view };
    if (view === 'practice' && s) {
      act.section = s.title || '';
      act.index = s.index + 1;
      act.total = s.ids.length;
      act.answered = countAnswered(s);
    }
    return act;
  }

  function reportActivity() {}

  /* 科目选择页开关（index.html 内联脚本派发）后立即重新上报 */
  document.addEventListener('qz-view-change', () => {
    activitySig = '';
    reportActivity(true);
  });

  /* ------------------------------------------------------------------ */
  /*  Practice in-place patch                                            */
  /* ------------------------------------------------------------------ */

  /* 作答时把新内容同步进现有玻璃容器，保留 .question-card / .footer-inner
     本体与 .lg-refract 折射层，只替换内部节点。避免整页 innerHTML 重建
     导致 backdrop-filter 层被销毁重算、背景在 Pad 上频闪或滚动跳动。 */

  function swapChildrenKeepRefract(oldRoot, newRoot) {
    const keep = oldRoot.querySelector(':scope > .lg-refract');
    const frag = document.createDocumentFragment();
    Array.prototype.forEach.call(newRoot.childNodes, (node) => {
      frag.appendChild(document.importNode(node, true));
    });
    oldRoot.replaceChildren(frag);
    if (keep) oldRoot.insertBefore(keep, oldRoot.firstChild);
  }

  /* 选择题与判断题作答只更新按钮状态与新增的反馈节点，避免平板浏览器重建
     整批选项节点触发合成层重绘与闪烁。 */
  function patchChoiceCardInPlace(oldCard, newCard) {
    if (oldCard.dataset.qid !== newCard.dataset.qid) return false;
    const isChoice =
      oldCard.classList.contains('type-choice') && newCard.classList.contains('type-choice');
    const isTF = oldCard.classList.contains('type-tf') && newCard.classList.contains('type-tf');
    if (!isChoice && !isTF) return false;

    const listSel = isChoice ? '.options' : '.tf-grid';
    const oldOptions = oldCard.querySelector(listSel);
    const newOptions = newCard.querySelector(listSel);
    if (!oldOptions || !newOptions) return false;
    const oldButtons = Array.from(oldOptions.children);
    const newButtons = Array.from(newOptions.children);
    if (oldButtons.length !== newButtons.length) return false;

    for (let i = 0; i < oldButtons.length; i += 1) {
      const oldButton = oldButtons[i];
      const newButton = newButtons[i];
      if (oldButton.tagName !== newButton.tagName) return false;
      oldButton.className = newButton.className;
      oldButton.disabled = newButton.disabled;
      if (isChoice) {
        oldButton.setAttribute(
          'aria-checked',
          newButton.getAttribute('aria-checked') || 'false'
        );
        const oldMark = oldButton.querySelector('.option-mark');
        const newMark = newButton.querySelector('.option-mark');
        if (oldMark && newMark) {
          oldMark.className = newMark.className;
          if (oldMark.innerHTML !== newMark.innerHTML) oldMark.innerHTML = newMark.innerHTML;
        }
      } else {
        oldButton.setAttribute(
          'aria-pressed',
          newButton.getAttribute('aria-pressed') || 'false'
        );
      }
    }

    Array.from(oldCard.children).forEach((node) => {
      if (node.classList.contains('feedback') || node.classList.contains('analysis-card')) {
        oldCard.removeChild(node);
      }
    });
    Array.from(newCard.children).forEach((node) => {
      if (
        node.classList.contains('feedback') ||
        node.classList.contains('analysis-card')
      ) {
        oldCard.appendChild(document.importNode(node, true));
      }
    });
    return true;
  }

  function patchAsideInPlace(oldAside, newAside) {
    const oldOverview = oldAside.querySelector('.aside-overview');
    const newOverview = newAside.querySelector('.aside-overview');
    const oldNav = oldAside.querySelector('.aside-nav');
    const newNav = newAside.querySelector('.aside-nav');
    if (!oldOverview || !newOverview || !oldNav || !newNav) return false;

    const oldDots = oldNav.querySelectorAll('.aside-dot');
    const newDots = newNav.querySelectorAll('.aside-dot');
    if (oldDots.length !== newDots.length) return false;

    const syncHtml = (sel) => {
      const a = oldOverview.querySelector(sel);
      const b = newOverview.querySelector(sel);
      if (a && b && a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML;
    };
    syncHtml('.aside-mode');
    syncHtml('.ring-center');
    syncHtml('.aside-copy');
    syncHtml('.aside-stats');

    const oldRing = oldOverview.querySelector('.ring-progress');
    const newRing = newOverview.querySelector('.ring-progress');
    if (oldRing && newRing) {
      oldRing.setAttribute('stroke', newRing.getAttribute('stroke') || '');
      oldRing.setAttribute('stroke-dashoffset', newRing.getAttribute('stroke-dashoffset') || '0');
    }

    for (let i = 0; i < oldDots.length; i += 1) {
      const a = oldDots[i];
      const b = newDots[i];
      if (a.className !== b.className) a.className = b.className;
      const lbl = b.getAttribute('aria-label') || '';
      if (a.getAttribute('aria-label') !== lbl) a.setAttribute('aria-label', lbl);
      if (b.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    return true;
  }

  function patchPracticeInPlace(html) {
    const cur = appEl.querySelector('.practice-screen');
    if (!cur) return false;
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    const next = tpl.content.querySelector('.practice-screen');
    if (!next) return false;
    if (!!cur.querySelector('.practice-aside') !== !!next.querySelector('.practice-aside')) {
      return false;
    }

    const oldHeader = cur.querySelector('.practice-header');
    const newHeader = next.querySelector('.practice-header');
    if (oldHeader && newHeader) {
      /* 保留顶部玻璃岛本体，只换导航与进度内容 */
      const oldChrome = oldHeader.querySelector('.practice-chrome');
      const newChrome = newHeader.querySelector('.practice-chrome');
      if (oldChrome && newChrome) oldChrome.innerHTML = newChrome.innerHTML;
      else oldHeader.innerHTML = newHeader.innerHTML;
    }

    const oldCard = cur.querySelector('.question-card');
    const newCard = next.querySelector('.question-card');
    if (oldCard && newCard) {
      /* 首题入场动画的 fill 状态保持不动，避免作答瞬间撤销 transform 合成层 */
      const keepEnter =
        oldCard.classList.contains('question-enter') &&
        !newCard.classList.contains('question-enter');
      oldCard.className = newCard.className;
      if (keepEnter) oldCard.classList.add('question-enter');
      if (newCard.dataset.qid) oldCard.dataset.qid = newCard.dataset.qid;
      if (!patchChoiceCardInPlace(oldCard, newCard)) {
        swapChildrenKeepRefract(oldCard, newCard);
      }
    }

    const oldFooter = cur.querySelector('.footer-inner');
    const newFooter = next.querySelector('.footer-inner');
    if (oldFooter && newFooter) {
      oldFooter.className = newFooter.className;
      swapChildrenKeepRefract(oldFooter, newFooter);
    }

    const oldAside = cur.querySelector('.practice-aside');
    const newAside = next.querySelector('.practice-aside');
    if (oldAside && newAside && !patchAsideInPlace(oldAside, newAside)) {
      const frag = document.createDocumentFragment();
      Array.prototype.forEach.call(newAside.childNodes, (node) => {
        frag.appendChild(document.importNode(node, true));
      });
      oldAside.replaceChildren(frag);
    }
    return true;
  }

  function renderApp(opts) {
    const options = opts || {};
    const scrollY = window.scrollY;
    let html = '';

    if (state.screen === 'home') html = renderHome();
    else if (state.screen === 'practice' && state.session) html = renderPractice(!!options.animate);
    else if (state.screen === 'result' && state.session) html = renderResult();
    else if (state.screen === 'wrongbook') html = renderWrongbook();
    else html = renderHome();

    const softPractice =
      state.screen === 'practice' &&
      !!state.session &&
      !options.animate &&
      document.body.dataset.screen === 'practice' &&
      patchPracticeInPlace(html);
    if (!softPractice) appEl.innerHTML = html;
    hydrateLiquidGlass(appEl);
    document.body.dataset.screen = state.screen;
    if (state.screen === 'practice' && state.session && !state.session.returnToResult) {
      persistSavedSession();
    }
    updateTitle();
    reportActivity();
    syncAppInert(!!state.overlay);

    window.requestAnimationFrame(() => {
      if (!softPractice) {
        if (options.scrollTop) window.scrollTo(0, 0);
        else window.scrollTo(0, scrollY);
      }

      if (state.screen === 'practice' && state.session) {
        autoGrowAll();
        if (!softPractice) {
          const card = appEl.querySelector('.question-card');
          if (card && !state.overlay) focusWithoutScroll(card);
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Actions                                                           */
  /* ------------------------------------------------------------------ */

  function chooseDevice(value) {
    if (!DEVICE_ORDER.includes(value)) return;
    const wasForced = !!(
      state.overlay &&
      state.overlay.type === 'device' &&
      state.overlay.forced
    );
    persisted.settings.device = value;
    saveStore();
    state.overlay = null;
    lastFocused = null;
    applyDevice();
    renderOverlay();
    renderApp();
    showToast(
      wasForced
        ? `已进入${DEVICE_META[value].label}排版`
        : `已切换为${DEVICE_META[value].label}排版`
    );
  }

  function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    persisted.settings.theme = next;
    saveStore();
    applyTheme();
    renderApp();
  }

  function handleAction(action, el) {
    switch (action) {
      case 'go-subjects':
        try {
          if (window.parent && window.parent !== window && typeof window.parent.qzOpenSubjectGate === 'function') {
            window.parent.qzOpenSubjectGate();
            break;
          }
        } catch (err) {}
        window.location.href =
          './index.html';
        break;

      case 'toggle-theme':
        toggleTheme();
        break;

      case 'open-easter-egg':
        openEasterEgg();
        break;

      case 'toggle-fullscreen':
        toggleFullscreen();
        break;

      case 'close-overlay':
        closeOverlay();
        break;

      case 'open-device':
        openOverlay({
          type: 'device',
          forced: false,
          recommended: detectDevice()
        });
        break;

      case 'choose-device':
        chooseDevice(el.dataset.device);
        break;

      case 'open-setup': {
        const type = el.dataset.type || 'all';
        state.setup = { type, onlyWrong: false };
        openOverlay({ type: 'setup' });
        break;
      }

      case 'set-shuffle': {
        persisted.settings.shuffle = el.dataset.value === '1';
        saveStore();
        if (!patchSetupOverlayInPlace()) {
          renderOverlay(
            `[data-action="set-shuffle"][data-value="${persisted.settings.shuffle ? '1' : '0'}"]`
          );
        }
        break;
      }

      case 'set-study-mode': {
        persisted.settings.studyMode = el.dataset.value === '1';
        saveStore();
        if (!patchSetupOverlayInPlace()) {
          renderOverlay(
            `[data-action="set-study-mode"][data-value="${persisted.settings.studyMode ? '1' : '0'}"]`
          );
        }
        break;
      }

      case 'toggle-study-mode': {
        persisted.settings.studyMode = !persisted.settings.studyMode;
        saveStore();
        renderApp();
        showToast(persisted.settings.studyMode ? '已开启背题模式（直接显示答案）' : '已切回刷题模式');
        break;
      }

      case 'toggle-only-wrong':
        state.setup.onlyWrong = !state.setup.onlyWrong;
        if (!patchSetupOverlayInPlace()) {
          renderOverlay('[data-action="toggle-only-wrong"]');
        }
        break;

      case 'start-session':
        beginSetupSession();
        break;

      case 'open-wrongbook':
        state.screen = 'wrongbook';
        state.session = null;
        state.overlay = null;
        lastFocused = null;
        renderOverlay();
        renderApp({ scrollTop: true });
        break;

      case 'go-home':
        goHome();
        break;

      case 'resume-session':
        resumeSavedSession();
        break;

      case 'open-reset':
        openOverlay({ type: 'reset' });
        break;

      case 'confirm-reset': {
        const keepDevice = normalizeDevice(persisted.settings.device);
        persisted.stats = {};
        persisted.settings = { shuffle: false };
        persisted.session = null;
        if (keepDevice) persisted.settings.device = keepDevice;
        saveStore();
        state.setup = { type: 'all', onlyWrong: false };
        state.answerFilter = 'all';
        state.session = null;
        state.overlay = null;
        lastFocused = null;
        applyDevice();
        applyTheme();
        renderOverlay();
        renderApp({ scrollTop: true });
        showToast('全部记忆已重置');
        break;
      }

      case 'open-clear-wrong':
        openOverlay({ type: 'clearWrong' });
        break;

      case 'confirm-clear-wrong':
        getWrongList().forEach((q) => delete persisted.stats[q.id]);
        saveStore();
        state.overlay = null;
        lastFocused = null;
        renderOverlay();
        renderApp();
        showToast('错题本已清空');
        break;

      case 'practice-back':
        handlePracticeBack();
        break;

      case 'confirm-exit':
        goHome();
        break;

      case 'open-answers':
        if (state.session) {
          state.answerFilter = 'all';
          openOverlay({ type: 'answers' });
        }
        break;

      case 'set-answer-filter':
        state.answerFilter = el.dataset.filter === 'wrong' ? 'wrong' : 'all';
        if (!patchAnswersOverlayInPlace()) {
          renderOverlay(
            `[data-action="set-answer-filter"][data-filter="${state.answerFilter}"]`
          );
        }
        break;

      case 'jump': {
        const s = state.session;
        if (!s) break;
        const idx = parseInt(el.dataset.index, 10);
        if (!Number.isFinite(idx) || idx < 0 || idx >= s.ids.length) break;
        s.index = idx;
        state.overlay = null;
        lastFocused = null;
        renderOverlay();
        renderApp({ animate: true, scrollTop: true });
        break;
      }

      case 'choose':
        answerChoice(parseInt(el.dataset.index, 10));
        break;

      case 'tf':
        answerTF(el.dataset.value === 'true');
        break;

      case 'reveal':
        revealReference();
        break;

      case 'self':
        assessSelf(el.dataset.correct === '1');
        break;

      case 'check-blanks':
        checkBlanks();
        break;

      case 'retry-current':
        retryCurrent();
        break;

      case 'jump-q': {
        const s = state.session;
        const ni = parseInt(el.dataset.index, 10);
        if (s && !Number.isNaN(ni) && ni >= 0 && ni < s.ids.length) {
          if (ni === s.index) {
            focusWithoutScroll(appEl.querySelector('.question-card'));
            break;
          }
          s.index = ni;
          renderApp({ animate: true, scrollTop: true });
        }
        break;
      }

      case 'prev':
        prevQuestion();
        break;

      case 'next':
        nextQuestion();
        break;

      case 'redo-round':
        redoRound();
        break;

      case 'redo-wrong':
        redoWrong();
        break;

      case 'review-wrong':
        reviewFromResult(el.dataset.id);
        break;

      case 'resume-skipped':
        resumeSkipped();
        break;

      case 'wrong-item':
        startLocator(el.dataset.id);
        break;

      default:
        break;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Events                                                            */
  /* ------------------------------------------------------------------ */

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const backdrop = target.closest('[data-backdrop]');
    if (backdrop && target === backdrop) {
      closeOverlay();
      return;
    }

    const el = target.closest('[data-action]');
    if (!el) return;
    handleAction(el.dataset.action, el);
  });

  document.addEventListener('input', (e) => {
    const target = e.target;
    if (!(target instanceof Element) || !state.session) return;
    const q = currentQ();
    if (!q) return;

    if (target.classList.contains('response-input')) {
      if (state.session.answers[q.id]) return;
      const draft = getDraft(q.id);
      draft.text = target.value;
      const counter = document.getElementById('char-count');
      if (counter) counter.textContent = `${Array.from(target.value).length} 字`;
      autoGrow(target);
      scheduleDraftPersist();
    } else if (target.classList.contains('blank-input')) {
      if (state.session.answers[q.id]) return;
      const draft = getDraft(q.id);
      const idx = parseInt(target.dataset.blank, 10);
      if (!Array.isArray(draft.inputs)) draft.inputs = [];
      draft.inputs[idx] = target.value;
      scheduleDraftPersist();
    }
  });

  function trapFocus(e) {
    const root = document.getElementById('overlay-root');
    if (!root) return;
    const focusable = Array.from(
      root.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((node) => node.offsetParent !== null || node === document.activeElement);
    if (!focusable.length) {
      e.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (!focusable.includes(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
      return;
    }
    if (e.shiftKey) {
      if (active === first) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', (e) => {
    /* 彩蛋打开时：Esc 关闭、Tab 锁在关闭按钮上，屏蔽答题快捷键 */
    if (egg && egg.open) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeEasterEgg();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        if (egg.closeBtn) egg.closeBtn.focus();
      }
      return;
    }

    if (e.key === 'Tab' && state.overlay) {
      trapFocus(e);
      return;
    }

    if (e.key === 'Escape') {
      if (state.overlay) {
        e.preventDefault();
        closeOverlay();
        return;
      }
      if (state.screen === 'wrongbook') {
        e.preventDefault();
        goHome();
        return;
      }
      if (state.screen === 'practice') {
        e.preventDefault();
        handlePracticeBack();
        return;
      }
      return;
    }

    if (state.overlay || state.screen !== 'practice' || !state.session) return;
    const target = e.target;
    const q = currentQ();
    if (!q) return;
    const s = state.session;
    const a = s.answers[q.id];

    if (target instanceof Element && target.classList.contains('blank-input')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!a) checkBlanks();
      }
      return;
    }

    if (
      target instanceof Element &&
      (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
    ) {
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (q.type === 'choice' && !a && !isStudyMode()) {
      const key = e.key.toLowerCase();
      let idx = -1;
      if (key.length === 1) {
        if (key >= '1' && key <= '4') idx = parseInt(key, 10) - 1;
        else if (key >= 'a' && key <= 'd') idx = key.charCodeAt(0) - 97;
      }
      if (idx >= 0 && idx < q.options.length) {
        e.preventDefault();
        answerChoice(idx);
        return;
      }
    }

    if (q.type === 'tf' && !a && !isStudyMode()) {
      if (e.key === '1') {
        e.preventDefault();
        answerTF(true);
        return;
      }
      if (e.key === '2') {
        e.preventDefault();
        answerTF(false);
        return;
      }
    }

    if (e.key === 'ArrowLeft') {
      if (s.index > 0) {
        e.preventDefault();
        prevQuestion();
      }
      return;
    }

    if (e.key === 'ArrowRight') {
      if (a) {
        e.preventDefault();
        nextQuestion();
      }
      return;
    }

    if (e.key === 'Enter') {
      if (target instanceof Element && target.closest('button')) return;
      if (a) {
        e.preventDefault();
        nextQuestion();
      }
    }
  });

  /* ------------------------------------------------------------------ */
  /*  Boot                                                              */
  /* ------------------------------------------------------------------ */

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      applyDevice();
    }, 100);
  });
  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => {
      applyDevice();
    }, 180);
  });
  ['fullscreenchange', 'webkitfullscreenchange', 'MSFullscreenChange'].forEach((evt) => {
    document.addEventListener(evt, updateFullscreenButtons);
  });

  // 首次进入（尚未选择过界面模式）时强制弹窗选择，不可跳过。
  initLiquidGlass();
  applyDevice();
  if (!normalizeDevice(persisted.settings.device)) {
    state.overlay = {
      type: 'device',
      forced: true,
      recommended: detectDevice()
    };
  }
  applyTheme();
  // 再次进入页面时自动接续上次未做完的练习（关页重开 / 刷新 / 被请下线 / 云端恢复后直接回到原题）；
  // 若上次是主动点「退出练习」回首页的，则不自动跳题，停在首页显示「接着上次做」卡片由用户决定。
  const resumeOnEnter = normalizeSavedSession(persisted.session);
  if (resumeOnEnter && !resumeOnEnter.paused) {
    state.session = resumeOnEnter;
    state.screen = 'practice';
    lastFocused = null;
  } else if (resumeOnEnter && resumeOnEnter.paused) {
    exitPaused = true;
  }
  renderOverlay();
  renderApp({ scrollTop: true });
})();
