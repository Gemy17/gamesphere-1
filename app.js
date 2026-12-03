'use strict';
// GameSphere 1 by Aura - console interface.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- icons ---------------- */
const ICONS = {
  store: '<path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  library: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  pass: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1L12 14.6l-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/>',
  create: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.4-4.4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M2.5 12h3M18.5 12h3M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  power: '<path d="M12 3v9"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6A5 5 0 0 1 21.5 20"/>',
  pad: '<path d="M7 8h10a4 4 0 0 1 4 4l.5 4a2.5 2.5 0 0 1-4.4 1.8L15 15H9l-2.1 2.8A2.5 2.5 0 0 1 2.5 16L3 12a4 4 0 0 1 4-4z"/><path d="M7 10.8v3.2M5.4 12.4h3.2"/><circle cx="16" cy="11.4" r=".7"/><circle cx="18" cy="13.4" r=".7"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

const AVATARS = [
  ['🦊', 'linear-gradient(135deg,#ff9a3c,#9a2f0c)'], ['🐼', 'linear-gradient(135deg,#9aa4b8,#2a3140)'],
  ['🐯', 'linear-gradient(135deg,#ffb347,#b8460b)'], ['🐸', 'linear-gradient(135deg,#6ee7a0,#11643a)'],
  ['🤖', 'linear-gradient(135deg,#7dd3fc,#1e3a8a)'], ['👾', 'linear-gradient(135deg,#c084fc,#4c1d95)'],
  ['🐲', 'linear-gradient(135deg,#4ade80,#065f46)'], ['🦁', 'linear-gradient(135deg,#fcd34d,#92400e)'],
  ['🐧', 'linear-gradient(135deg,#93c5fd,#1e293b)'], ['🦄', 'linear-gradient(135deg,#f9a8d4,#7e22ce)'],
  ['👻', 'linear-gradient(135deg,#e2e8f0,#475569)'], ['🚀', 'linear-gradient(135deg,#60a5fa,#312e81)'],
  ['🐱', 'linear-gradient(135deg,#fde68a,#b45309)'], ['🐶', 'linear-gradient(135deg,#fdba74,#7c2d12)'],
  ['🦉', 'linear-gradient(135deg,#d6b48a,#4a2c12)'], ['🦈', 'linear-gradient(135deg,#67e8f9,#0e4a6b)'],
  ['🐙', 'linear-gradient(135deg,#f472b6,#6b1240)'], ['👽', 'linear-gradient(135deg,#a3e635,#1f4a0b)'],
  ['🐻', 'linear-gradient(135deg,#c2925a,#3b2410)'], ['🐨', 'linear-gradient(135deg,#cbd5e1,#334155)'],
  ['🐵', 'linear-gradient(135deg,#e0a872,#5a2d0c)'], ['🐺', 'linear-gradient(135deg,#94a3b8,#1e293b)'],
  ['😎', 'linear-gradient(135deg,#fde047,#a16207)'], ['🎮', 'linear-gradient(135deg,#818cf8,#1e1b4b)'],
  ['👑', 'linear-gradient(135deg,#fcd34d,#7c4a03)'], ['⚽', 'linear-gradient(135deg,#86efac,#14532d)'],
  ['🔥', 'linear-gradient(135deg,#fb923c,#7f1d1d)'], ['💎', 'linear-gradient(135deg,#7dd3fc,#1e3a8a)'],
  ['🏀', 'linear-gradient(135deg,#fdba74,#9a3412)'], ['🏎️', 'linear-gradient(135deg,#f87171,#450a0a)'],
  // game characters (30+)
  ['🥷', 'linear-gradient(135deg,#475569,#0f172a)'], ['🧑‍🚀', 'linear-gradient(135deg,#38bdf8,#0c1e4a)'], ['💀', 'linear-gradient(135deg,#a1a1aa,#18181b)'],
  ['👹', 'linear-gradient(135deg,#f87171,#4c0519)'], ['👺', 'linear-gradient(135deg,#fb7185,#5b0a1c)'], ['🐉', 'linear-gradient(135deg,#4ade80,#064e3b)'],
  ['🕹️', 'linear-gradient(135deg,#f472b6,#3b0764)'], ['⚔️', 'linear-gradient(135deg,#cbd5e1,#1e293b)'], ['🧌', 'linear-gradient(135deg,#86efac,#1a2e05)'],
  ['🦸', 'linear-gradient(135deg,#ef4444,#1e3a8a)'], ['🦹', 'linear-gradient(135deg,#a855f7,#1a0536)'], ['🧙', 'linear-gradient(135deg,#818cf8,#1e1b4b)'],
  ['🧛', 'linear-gradient(135deg,#dc2626,#1c0505)'], ['🧟', 'linear-gradient(135deg,#84cc16,#1a2e05)'], ['🧝', 'linear-gradient(135deg,#34d399,#064e3b)'],
  ['🧞', 'linear-gradient(135deg,#22d3ee,#164e63)'], ['🦖', 'linear-gradient(135deg,#4ade80,#14532d)'], ['🧚', 'linear-gradient(135deg,#f0abfc,#581c87)'],
  ['💂', 'linear-gradient(135deg,#ef4444,#450a0a)'], ['🕵️', 'linear-gradient(135deg,#a8a29e,#1c1917)'], ['🦕', 'linear-gradient(135deg,#5eead4,#134e4a)'],
  ['🦸‍♀️', 'linear-gradient(135deg,#f43f5e,#312e81)'], ['🤡', 'linear-gradient(135deg,#fde047,#be123c)']
];
// characters first in the picker, then animals and the rest
const AVATAR_ORDER = [30, 39, 40, 41, 42, 43, 44, 45, 47, 48, 49, 51, 31, 38, 33, 34, 32, 52, 35, 46, 50, 36, 37, ...Array.from({ length: 30 }, (_, i) => i)];
const IS_WEB = !window.gs;                       // iPhone / iPad / browser version
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
let tapPrevFocus = null;
// 3D avatar art (Microsoft Fluent Emoji, MIT licence); the emoji is the fallback
const avatarHtml = (i, cls = '') => { const n = AVATARS[i] ? i : 0, a = AVATARS[n]; return `<div class="avatar ${cls}" style="--av:${a[1]}"><img class="av3d" src="assets/avatars/${n}.png" alt="" draggable="false" data-emoji="${a[0]}"></div>`; };
document.addEventListener('error', e => { const t = e.target; if (t && t.dataset && t.dataset.emoji) t.replaceWith(document.createTextNode(t.dataset.emoji)); }, true);
// Button prompts change to match the controller you're using.
const GLYPHS = {
  ps: { confirm: ['✕', 'x'], back: ['○', 'o'], triangle: ['△', 't'], square: ['□', 's'], l1: 'L1', r1: 'R1', options: 'OPTIONS', home: 'HOME', stick: 'L' },
  xbox: { confirm: ['A', 'xa'], back: ['B', 'xb'], triangle: ['Y', 'xy'], square: ['X', 'xx'], l1: 'LB', r1: 'RB', options: 'MENU', home: 'XBOX', stick: 'LS' },
  switch: { confirm: ['B', 'xb'], back: ['A', 'xa'], triangle: ['X', 'xx'], square: ['Y', 'xy'], l1: 'L', r1: 'R', options: '+', home: 'HOME', stick: 'L' }
};
let padStyle = localStorage.getItem('gs1.padstyle') || 'ps';
function glyph(k) {
  const v = (GLYPHS[padStyle] || GLYPHS.ps)[k];
  return Array.isArray(v) ? `<span class="g ${v[1]}" data-gl="${k}">${v[0]}</span>` : `<span class="g wide" data-gl="${k}">${v}</span>`;
}
function setPadStyle(s) {
  if (!GLYPHS[s] || s === padStyle) return;
  padStyle = s; localStorage.setItem('gs1.padstyle', s);
  $$('[data-gl]').forEach(el => { el.outerHTML = glyph(el.dataset.gl); });
}
const G = { get x() { return glyph('confirm'); }, get o() { return glyph('back'); }, get t() { return glyph('triangle'); }, get s() { return glyph('square'); } };
const W = t => glyph({ L: 'stick', L1: 'l1', R1: 'r1', OPTIONS: 'options', HOME: 'home' }[t] || t);

/* ---------------- storage ---------------- */
const DB = {
  users() { try { return JSON.parse(localStorage.getItem('gs1.users')) || []; } catch (e) { return []; } },
  saveUsers(u) { localStorage.setItem('gs1.users', JSON.stringify(u)); },
  settings() { let s = {}; try { s = JSON.parse(localStorage.getItem('gs1.settings')) || {}; } catch (e) {} return Object.assign({ sfx: true, music: true, volume: 80, prompts: 'auto', zoom: 125 }, s); },
  saveSettings(s) { localStorage.setItem('gs1.settings', JSON.stringify(s)); applySettings(s); }
};
function applySettings(s) {
  Sound.configure({ sfx: s.sfx, music: s.music, vol: s.volume / 100 });
  // bigger, TV-style UI (default 125%). The web / iPhone / iPad version scales itself to fit the screen instead.
  if (window.gs && window.gs.setZoom) window.gs.setZoom(s.zoom / 100); else fitZoom();
}
function fitZoom() {
  if (!IS_WEB) return;
  const w = innerWidth, h = innerHeight;
  const z = Math.max(0.4, Math.min(2, Math.min(w / 1280, h / 720)));
  document.documentElement.style.zoom = z;
}
if (IS_WEB) { addEventListener('resize', fitZoom); addEventListener('orientationchange', () => setTimeout(fitZoom, 300)); }
function updateUser(u) { DB.saveUsers(DB.users().map(x => x.id === u.id ? u : x)); }

/* ---------------- state ---------------- */
let user = null, screen = null, overlay = null, focused = null;
let homeState = { tab: 'games', index: 0 };
let lastUserIndex = 0;
let appVersion = '1.0.0';
let updateState = { state: 'idle' };
let pendingUpdatePrompt = false;
let padName = '';

/* ---------------- background canvas ---------------- */
(function particles() {
  const c = $('#bg'), x = c.getContext('2d');
  let w, h, dpr;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr; };
  resize(); addEventListener('resize', resize);
  const P = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, s: Math.random() * 0.00015 + 0.00004, a: Math.random() * 0.55 + 0.15, p: Math.random() * 6.28 }));
  const blobs = [{ x: .2, y: .3, r: .55, c: '40,80,220' }, { x: .8, y: .7, r: .6, c: '20,40,140' }, { x: .6, y: .2, r: .4, c: '90,60,200' }];
  // warm bokeh + light rays for the "Who's using this controller?" screen
  const B = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random() * 0.75, r: Math.random() * 38 + 10, a: Math.random() * 0.22 + 0.06, p: Math.random() * 6.28, s: Math.random() * 0.00004 + 0.00001 }));
  function gold(t) {
    const g0 = x.createLinearGradient(0, 0, 0, h);
    g0.addColorStop(0, '#2a1606'); g0.addColorStop(0.55, '#120904'); g0.addColorStop(1, '#050302');
    x.fillStyle = g0; x.fillRect(0, 0, w, h);
    const sx = w * 0.5, sy = -h * 0.08;
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const ang = Math.PI / 2 + (i - 4) * 0.16 + Math.sin(t / 7000 + i) * 0.04, spread = 0.035 + (i % 3) * 0.015, len = h * 1.3;
      const gr = x.createLinearGradient(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      const al = 0.05 + 0.035 * Math.sin(t / 2500 + i * 1.7);
      gr.addColorStop(0, `rgba(255,214,150,${al + 0.05})`); gr.addColorStop(1, 'rgba(255,190,110,0)');
      x.fillStyle = gr; x.beginPath(); x.moveTo(sx, sy);
      x.lineTo(sx + Math.cos(ang - spread) * len, sy + Math.sin(ang - spread) * len);
      x.lineTo(sx + Math.cos(ang + spread) * len, sy + Math.sin(ang + spread) * len); x.closePath(); x.fill();
    }
    const glow = x.createRadialGradient(sx, h * 0.05, 0, sx, h * 0.05, h * 0.75);
    glow.addColorStop(0, 'rgba(255,200,120,0.28)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    for (const b of B) {
      b.x += b.s * 16; if (b.x > 1.05) b.x = -0.05;
      const bx = b.x * w, by = (b.y + Math.sin(t / 6000 + b.p) * 0.02) * h, r = b.r * dpr;
      const al = b.a * (0.6 + 0.4 * Math.sin(t / 1800 + b.p));
      const rg = x.createRadialGradient(bx, by, 0, bx, by, r);
      rg.addColorStop(0, `rgba(255,205,130,${al})`); rg.addColorStop(0.7, `rgba(255,180,90,${al * 0.6})`); rg.addColorStop(1, 'rgba(255,170,80,0)');
      x.fillStyle = rg; x.beginPath(); x.arc(bx, by, r, 0, 6.283); x.fill();
    }
    x.restore();
    requestAnimationFrame(frame);
  }
  function frame(t) {
    if (document.body.classList.contains('gold')) return gold(t);
    x.fillStyle = '#03050d'; x.fillRect(0, 0, w, h);
    for (const b of blobs) {
      const bx = (b.x + Math.sin(t / 9000 + b.r * 10) * 0.06) * w, by = (b.y + Math.cos(t / 11000 + b.r * 7) * 0.06) * h;
      const g = x.createRadialGradient(bx, by, 0, bx, by, b.r * Math.max(w, h));
      g.addColorStop(0, `rgba(${b.c},0.22)`); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    for (const p of P) {
      p.y -= p.s * 16; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const tw = 0.6 + 0.4 * Math.sin(t / 900 + p.p);
      x.beginPath(); x.arc(p.x * w + Math.sin(t / 4000 + p.p) * 10 * dpr, p.y * h, p.r * dpr, 0, 6.283);
      x.fillStyle = `rgba(170,200,255,${p.a * tw})`; x.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

let heroLayer = 0;
function setHeroBg(colors, img, fb) {
  const layers = $$('#hero-bg .layer');
  const cur = layers[heroLayer];
  if (img && cur.dataset.img === img && cur.classList.contains('show')) return;
  heroLayer = 1 - heroLayer;
  const [c1, c2] = colors;
  const L = layers[heroLayer];
  L.style.background = `radial-gradient(ellipse at 78% 28%, ${c1}aa 0%, transparent 58%), radial-gradient(ellipse at 8% 95%, ${c2}ee 0%, transparent 70%), linear-gradient(180deg, transparent 40%, #02040bcc 100%)`;
  L.dataset.img = img || '';
  L.classList.toggle('has-img', !!img);
  L.innerHTML = img ? `<img src="${esc(img)}" ${fb ? `data-fb="${esc(fb)}"` : ''} alt="">` : '';
  layers[heroLayer].classList.add('show');
  layers[1 - heroLayer].classList.remove('show');
}

/* ---------------- focus / navigation ---------------- */
function navRoot() { return overlay ? $('#overlay') : (screen && screen.el); }
function focusables() { const r = navRoot(); return r ? $$('.focusable', r).filter(e => e.getClientRects().length) : []; }
function setFocus(el, silent) {
  if (!el || el === focused) return;
  if (focused) focused.classList.remove('focused');
  focused = el; el.classList.add('focused');
  if (el.closest('.spanel')) el.scrollIntoView({ block: 'nearest' });
  else if (el.closest('.scroller')) el.scrollIntoView({ block: el.closest('.hrow') ? 'center' : 'nearest', inline: 'nearest', behavior: 'smooth' });
  if (!silent) Sound.move();
  el.dispatchEvent(new CustomEvent('navfocus'));
}
function move(dir) {
  const items = focusables();
  if (!focused || !items.includes(focused)) { if (items[0]) setFocus(items[0]); return; }
  const a = focused.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestScore = Infinity;
  for (const el of items) {
    if (el === focused) continue;
    const b = el.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    let main, cross;
    if (dir === 'right') { if (dx <= 8) continue; main = dx; cross = Math.abs(dy); }
    if (dir === 'left') { if (dx >= -8) continue; main = -dx; cross = Math.abs(dy); }
    if (dir === 'down') { if (dy <= 8) continue; main = dy; cross = Math.abs(dx); }
    if (dir === 'up') { if (dy >= -8) continue; main = -dy; cross = Math.abs(dx); }
    const score = main + cross * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) setFocus(best);
}

/* ---------------- screens / router ---------------- */
function go(name, arg) {
  if (overlay) closeOverlay(true);
  if (typeof Trailer !== 'undefined') Trailer.stop();
  if (screen && screen.cleanup) { try { screen.cleanup(); } catch (e) {} }
  document.body.classList.toggle('gold', name === 'users' || name === 'create');
  const old = screen && screen.el;
  const el = document.createElement('section');
  el.className = 'screen screen-' + name;
  focused = null;
  const def = Screens[name](el, arg) || {};
  screen = Object.assign({ name, el }, def);
  if (old) { old.classList.add('out'); old.classList.remove('in'); setTimeout(() => old.remove(), 500); }
  $('#stage').appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  const first = (def.initialFocus && def.initialFocus()) || $('.focusable', el);
  if (first) setFocus(first, true);
  const inside = user && !['boot', 'users', 'create'].includes(name);
  document.body.classList.toggle('hero-on', inside);
  if (inside && !['launch', 'olaunch', 'district', 'gdplay'].includes(name)) Sound.startMusic(); else Sound.stopMusic();
  document.body.classList.toggle('in-gd', name === 'district' || name === 'gdplay');
  document.body.classList.toggle('in-gdplay', name === 'gdplay');
  document.body.classList.toggle('on-boot', name === 'boot');
  updateClocks(); updatePadIcons();
  if (name === 'users' && whatsNew) {
    const v = whatsNew; whatsNew = null;
    setTimeout(() => toast(`Updated to version ${v}`, WHATS_NEW[v] || 'GameSphere 1 was updated.', 'download', 8000), 600);
  }
  if (name === 'home' && pendingUpdatePrompt) { pendingUpdatePrompt = false; setTimeout(promptUpdate, 900); }
}

function bindClicks(root) {
  $$('[data-go]', root).forEach(e => e.addEventListener('click', () => { Sound.open(); go(e.dataset.go, e.dataset.arg); }));
}

/* on-screen keyboard used by Create User and Search */
function keyboardHtml() {
  const rows = ['1234567890', 'QWERTYUIOP', "ASDFGHJKL'", 'ZXCVBNM.-'];
  let h = '<div class="kb">';
  rows.forEach((r, ri) => {
    for (const ch of r) h += `<div class="key focusable" data-k="${esc(ch)}">${esc(ch)}</div>`;
    if (ri === 3) h += `<div class="key focusable" data-k="DEL">⌫</div>`;
  });
  h += `<div class="key wide4 focusable" data-k="SPACE">Space</div><div class="key wide2 focusable" data-k="CLEAR">Clear</div><div class="key wide4 focusable" data-k="DONE">Done</div></div>`;
  return h;
}
function bindKeyboard(root, onChar, onDel, onClear, onDone) {
  $$('.key', root).forEach(k => k.addEventListener('click', () => {
    const v = k.dataset.k;
    if (v === 'DEL') onDel(); else if (v === 'CLEAR') onClear(); else if (v === 'DONE') onDone(); else onChar(v === 'SPACE' ? ' ' : v);
  }));
}

function topRight() {
  return `<div class="right">
    <div class="icon-btn focusable" data-go="search" title="Search">${ic('search')}</div>
    <div class="icon-btn focusable" data-go="friends" title="Friends">${ic('users')}${(user.requests || []).length ? `<i class="ib-dot">${user.requests.length}</i>` : ''}</div>
    <div class="icon-btn focusable" data-go="settings" title="Settings">${ic('settings')}</div>
    <span class="pad-ico" title="Controller">${ic('pad')}</span>
    <div class="icon-btn avatar-btn focusable" data-act="cc" title="${esc(user.name)}">${avatarHtml(user.avatar)}</div>
    <span class="clock"></span></div>`;
}

const TILES = {
  games: [
    { id: 'store', name: 'Sphere Store', icon: 'store', tg: 'linear-gradient(135deg,#3b82ff,#0b2a8a)', bg: ['#1d4fd8', '#06123a'],
      kicker: 'Aura', title: 'Sphere Store', desc: 'Find new games for your GameSphere 1. The store is empty for now; new games will show up here.', action: 'Open Store',
      cards: [['0', 'Games available'], ['0', 'New releases'], ['0', 'Deals']] },
    { id: 'library', name: 'Game Library', icon: 'library', tg: 'linear-gradient(135deg,#8390a6,#252c3b)', bg: ['#475569', '#0b1220'],
      kicker: 'Your stuff', title: 'Game Library', desc: "Every game you own lives here. You don't have any games yet.", action: 'Open Library',
      cards: [['0', 'Installed'], ['0', 'In your collection'], ['0 h', 'Time played']] },
    { id: 'pass', name: 'Sphere Pass', icon: 'pass', tg: 'linear-gradient(135deg,#f7b733,#a3460a)', bg: ['#b45309', '#1c0b02'],
      kicker: 'Membership', title: 'Sphere Pass', desc: 'One pass, a whole catalog of games. There are no games in Sphere Pass yet.', action: 'View Sphere Pass',
      cards: [['0', 'Pass games'], ['—', 'Membership'], ['0', 'Coming soon']] },
    { id: 'create', name: 'Create', icon: 'create', tg: 'linear-gradient(135deg,#b06bff,#4c1d95)', bg: ['#7e22ce', '#13052b'], soon: true,
      kicker: 'Coming soon', title: 'Create', desc: 'Build your own games right on GameSphere 1. The game builder is on the way.', action: 'Open Create',
      cards: [['0', 'Your creations'], ['0', 'Shared'], ['Soon', 'Game builder']] }
  ],
  media: []   // streaming apps come from MEDIA in others.js
};
const ADD_TILE = { id: 'addgames', name: 'Add your games', icon: 'plus', tg: 'linear-gradient(135deg,#3a4566,#121829)', bg: ['#334155', '#070b14'],
  kicker: 'Library', title: 'Add your games', desc: '', action: 'Choose games', cards: [['＋', 'Add games from this PC'], ['Steam', 'Roblox, Minecraft, Xbox'], ['Play', 'Google Play Games']] };
const ALL_TILES = [...TILES.games, ...TILES.media];

const PAGES = {
  store: { tabs: ['Explore', 'Browse', 'Collections'], big: 'store', h: 'Nothing in the store yet', p: 'No games are available on the Sphere Store right now. When games are added, you will find them here.', pill: '0 games' },
  library: { tabs: ['Installed', 'Your Collection'], big: 'library', h: 'Your library is empty', p: 'Games you get from the Sphere Store or Sphere Pass will appear here.', pill: '0 games', btn: ['Go to Sphere Store', 'store'] },
  pass: { tabs: ['Catalog', 'Coming Soon', 'Membership'], big: 'pass', h: 'No Sphere Pass games yet', p: 'Sphere Pass will give you a whole catalog of games to play. The catalog is empty for now.', pill: '0 games' },
  create: { tabs: ['My Creations', 'Templates'], big: 'create', h: 'The game builder is coming soon', p: "You'll be able to build worlds, add characters and rules, and play your games right here on GameSphere 1.", pill: '0 creations' },
  music: { tabs: ['Apps'], big: 'music', h: 'No music apps yet', p: 'Music apps for GameSphere 1 will show up here.', pill: '0 apps' },
  video: { tabs: ['Apps'], big: 'video', h: 'No video apps yet', p: 'TV and video apps for GameSphere 1 will show up here.', pill: '0 apps' }
};

const Screens = {
  /* ---------- boot ---------- */
  boot(el) {
    el.innerHTML = `<div class="boot-glow"></div><div class="boot-ring"></div>
      <div class="boot-logo"><img src="assets/logo.png" alt=""></div>
      <div class="boot-title"><b>GAME</b>SPHERE 1</div><div class="boot-by">AURA</div>
      <div class="boot-press">${IS_TOUCH ? '<span>Tap anywhere or press</span>' + G.x + '<span>to continue</span>' : '<span>Press</span>' + G.x + '<span>to continue</span>'}</div>`;
    let ready = false, done = false;
    setTimeout(() => { el.classList.add('play'); Sound.boot(); }, 500);
    setTimeout(() => { ready = true; el.classList.add('ready'); }, 5600);
    const proceed = () => {
      if (done) return; done = true;
      Sound.start();
      $('#flash').classList.remove('go'); void $('#flash').offsetWidth; $('#flash').classList.add('go');
      el.classList.add('leave'); document.body.classList.add('bg-on');
      setTimeout(() => go('users'), 1000);
    };
    el.addEventListener('click', () => { Sound.resume(); if (ready) proceed(); });
    return { handle(a) { if (a === 'confirm' && ready) proceed(); else if (!ready) Sound.resume(); return true; } };
  },

  /* ---------- user select ---------- */
  users(el) {
    const users = DB.users();
    // PS5-style "Who's using this controller?"
    const padTag = `<div class="u-pad">${ic('pad')}<b>1</b></div>`;
    el.innerHTML = `<div class="u-top"><div class="top-brand"><img src="assets/logo.png" alt="">GAMESPHERE 1</div><span class="clock"></span></div>
      <div class="u-head"><h1>${users.length ? 'Welcome back to GameSphere' : 'Welcome to GameSphere'}</h1>
        <p>${users.length ? "Who's using this controller?" : 'Add a user to get started.'}</p></div>
      <div class="u-row">
        <div class="u-card focusable" data-add>${padTag}<div class="avatar add">${ic('plus')}</div><div class="name">Add User</div></div>
        ${users.map((u, i) => `<div class="u-card focusable" data-i="${i}">${padTag}${avatarHtml(u.avatar)}<div class="name">${esc(u.name)}</div></div>`).join('')}
      </div>
      <div class="u-power focusable" data-power title="Power">${ic('power')}</div>
      <div class="hints"><span>${G.x} Select</span></div>`;
    $$('[data-i]', el).forEach(c => c.addEventListener('click', () => { lastUserIndex = +c.dataset.i; login(users[+c.dataset.i]); }));
    $('[data-add]', el).addEventListener('click', () => go('create'));
    $('[data-power]', el).addEventListener('click', () => { Sound.open(); powerMenu(); });
    return { initialFocus: () => $(`[data-i="${lastUserIndex}"]`, el) || $('[data-i]', el) || $('[data-add]', el), back() {} };
  },

  /* ---------- create user ---------- */
  create(el) {
    const st = { name: '', avatar: AVATAR_ORDER[Math.floor(Math.random() * 12)] };
    el.innerHTML = `<div class="top-brand"><img src="assets/logo.png" alt="">GAMESPHERE 1</div>
      <div class="create-wrap">
        <div class="create-left"><div class="preview"></div><div class="name-box"></div></div>
        <div class="create-right">
          <h2>Create a user</h2><p>Pick an avatar and type a name. You can use the keyboard or your controller.</p>
          <div class="label">Avatar</div>
          <div class="avatar-pick scroller">${AVATAR_ORDER.map(i => [AVATARS[i], i]).map(([a, i]) =>`<div class="focusable avwrap" data-av="${i}">${avatarHtml(i)}</div>`).join('')}</div>
          <div class="label">Name</div>
          ${keyboardHtml()}
        </div>
      </div>
      <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
    const draw = () => {
      $('.preview', el).innerHTML = avatarHtml(st.avatar);
      $('.name-box', el).innerHTML = st.name ? `${esc(st.name)}<span class="caret"></span>` : `<span class="ph">Your name</span><span class="caret"></span>`;
      $$('[data-av]', el).forEach(w => w.firstElementChild.classList.toggle('chosen', +w.dataset.av === st.avatar));
    };
    // make the avatar wrapper's inner circle show the focus ring
    $$('[data-av]', el).forEach(w => {
      w.addEventListener('navfocus', () => { $$('.avatar-pick .avatar', el).forEach(a => a.classList.remove('focused')); w.firstElementChild.classList.add('focused'); });
      w.addEventListener('click', () => { st.avatar = +w.dataset.av; draw(); });
    });
    el.addEventListener('navfocus', e => { if (!e.target.dataset.av) $$('.avatar-pick .avatar', el).forEach(a => a.classList.remove('focused')); }, true);
    const add = ch => {
      if (st.name.length >= 16) { Sound.error(); return; }
      if (ch === ' ' && (!st.name || st.name.endsWith(' '))) return;
      const upper = !st.name || st.name.endsWith(' ');
      st.name += /[a-z]/i.test(ch) ? (upper ? ch.toUpperCase() : ch.toLowerCase()) : ch;
      draw();
    };
    const del = () => { st.name = st.name.slice(0, -1); draw(); };
    const finish = () => {
      const name = st.name.trim();
      if (!name) { Sound.error(); toast('Name needed', 'Type a name for your user first.', 'users'); return; }
      const u = { id: Date.now(), name, avatar: st.avatar, seenControls: false, created: new Date().toISOString() };
      const all = DB.users(); all.push(u); DB.saveUsers(all);
      lastUserIndex = all.length - 1;
      Sound.success();
      login(u);
    };
    bindKeyboard(el, add, del, () => { st.name = ''; draw(); }, finish);
    draw();
    return {
      initialFocus: () => $('[data-k="Q"]', el),
      back: () => go('users'),
      onKey(e) {
        if (e.key === 'Enter') { finish(); return true; }
        if (e.key === 'Backspace') { if (st.name) { del(); return true; } return false; }
        if (e.key.length === 1 && /[\w .\-']/.test(e.key) && !e.ctrlKey) { add(e.key); Sound.move(); return true; }
        return false;
      }
    };
  },

  /* ---------- controls ---------- */
  controls(el, from) {
    const rows = [
      [['up', 'down', 'left', 'right'], `${W('L')} stick / D-pad`, 'Move around', '<span class="kbd">← ↑ → ↓</span>'],
      [['confirm'], G.x, 'Select', '<span class="kbd">Enter</span>'],
      [['back'], G.o, 'Go back', '<span class="kbd">Esc</span>'],
      [['triangle'], G.t, 'Search', '<span class="kbd">F</span>'],
      [['l1', 'r1'], `${W('L1')} ${W('R1')}`, 'Switch tabs', '<span class="kbd">Q</span> <span class="kbd">E</span>'],
      [['options'], W('OPTIONS'), 'Settings', '<span class="kbd">O</span>'],
      [['home'], W('HOME'), 'Control Center', '<span class="kbd">Home</span> <span class="kbd">F1</span>']
    ];
    el.innerHTML = `<div class="controls-title">Controls</div>
      <div class="controls-sub">Here's how to get around GameSphere 1. Press any button to see it light up.</div>
      <div class="pad-status"><span class="dot"></span><span class="pad-text"></span></div>
      <div class="ctable">
        <div class="head">Controller</div><div class="head">Action</div><div class="head">Keyboard</div>
        ${rows.map((r, i) => `<div data-r="${i}">${r[1]}</div><div data-r="${i}">${r[2]}</div><div data-r="${i}">${r[3]}</div>`).join('')}
      </div>
      <div class="btn primary focusable" data-done>${from ? 'Done' : 'Continue'}</div>
      <div class="hints"><span>${G.x} ${from ? 'Done' : 'Continue'}</span></div>`;
    const refresh = () => {
      $('.dot', el).classList.toggle('on', !!padName);
      $('.pad-text', el).textContent = padName ? `Connected: ${padName}` : 'No controller yet. Plug in a PS5, PS4, Xbox or other controller with USB or Bluetooth, then press a button.';
    };
    refresh();
    const done = () => {
      user.seenControls = true; updateUser(user);
      if (from) go(from); else go('home');
    };
    $('[data-done]', el).addEventListener('click', done);
    return {
      refreshPad: refresh,
      back: done,
      onRaw(a) {
        const i = rows.findIndex(r => r[0].includes(a)); if (i < 0) return;
        $$(`[data-r="${i}"]`, el).forEach(c => { c.classList.add('lit'); clearTimeout(c._t); c._t = setTimeout(() => c.classList.remove('lit'), 350); });
      }
    };
  },

  /* ---------- home ---------- */
  home(el) {
    el.innerHTML = `<div class="tv-host"></div>
      <div class="topbar"><div class="tabs-main"><span data-tab="games">Games</span><span data-tab="media">Media</span></div>${topRight()}</div>
      <div class="tile-strip"><div class="tile-row"></div></div>
      <div class="hero"></div>
      <div class="hints"><span>${W('L1')}${W('R1')} Switch tabs</span><span>${G.x} Select</span><span>${G.t} Search</span><span class="tv-hint">${G.s} Trailer sound</span><span>${W('OPTIONS')} Settings</span></div>`;
    bindClicks(el);
    $('[data-act="cc"]', el).addEventListener('click', openControlCenter);
    $$('[data-tab]', el).forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));
    let current = null;

    // tiles: Store, your installed games (most recently played first), then the other apps
    const items = () => {
      if (homeState.tab === 'media') {
        const m = Others.media();
        return [...m.filter(s => s.app || s.inApp), ...m.filter(s => !s.app && !s.inApp)].map(s => ({ key: 'svc:' + s.id, s }));
      }
      const [store, ...rest] = TILES.games;
      // only games you've added to your GameSphere Library show here
      const lib = libraryItems();
      const games = lib.steam.slice(0, 16).map(g => ({ key: 'game:' + g.id, g }));
      const others = lib.others.map(o => ({ key: 'o:' + o.key, o }));
      const gd = lib.district ? [{ key: 'gd', gd: true }] : [];
      const apps = Others.gameApps().map(s => ({ key: 'svc:' + s.id, s }));
      const found = foundOnPc().length;
      const add = found && !games.length && !others.length ? [{ key: 'app:addgames', t: Object.assign({}, ADD_TILE, { desc: `GameSphere found ${found} game${found > 1 ? 's' : ''} on this PC. Choose the ones you want on your home screen.` }) }] : [];
      return [{ key: 'app:store', t: store }, ...gd, ...games, ...others, ...add, ...apps, ...rest.map(t => ({ key: 'app:' + t.id, t }))];
    };
    const openApp = t => {
      Sound.open();
      if (t.id === 'addgames') { libState.tab = 2; libState.key = null; go('library'); }
      else if (t.id === 'store' || t.id === 'library') go(t.id); else go('page', t.id);
    };
    const tvHost = $('.tv-host', el);
    const showTvHint = on => { const t = $('.tv-hint', el); if (t) t.style.display = on ? '' : 'none'; };

    const renderHero = it => {
      current = it;
      const h = $('.hero', el);
      h.classList.remove('swap'); void h.offsetWidth; h.classList.add('swap');
      Trailer.stop(); showTvHint(false);
      if (it.gd) {
        setHeroBg(['#7c3aed', '#0b0420']);
        const [label, fn, line] = districtPrimary();
        h.innerHTML = `<div class="h-title"><img class="gd-word" src="assets/district/wordmark.png" alt="Game District"></div>
          <div class="h-line gd-line">${esc(line)}</div>
          <div class="actions"><div class="btn primary focusable" data-h="primary">${esc(label)}</div><div class="btn focusable" data-h="info">${ic('info')} Game info</div></div>
          <div class="widgets">
            <div class="wcard"><div class="wt">${ic('info')} About</div><div class="wbig">Build, play, hang out</div><div class="dim">Aura · Only on GameSphere</div></div>
            <div class="wcard"><div class="wt">${ic('users')} Experiences</div><div class="wbig n">0</div><div class="dim">The first ones are on the way</div></div>
          </div>`;
        $('[data-h="primary"]', h).addEventListener('click', () => { Sound.open(); fn(); });
        $('[data-h="info"]', h).addEventListener('click', () => { Sound.open(); go('gdgame', { from: { name: 'home' } }); });
        return;
      }
      if (it.o) {
        const o = it.o;
        if (o.hero) setHeroBg(['#1d2a55', '#03050d'], o.hero, o.header); else setHeroBg(['#2b3a7a', '#05070f']);
        h.innerHTML = `<div class="h-title"><h1>${esc(o.name)}</h1></div>
          <div class="h-line">${esc(o.source)} · Ready to play</div>
          <div class="actions"><div class="btn primary focusable" data-h="primary">▶  Play</div><div class="btn focusable" data-h="info">${ic('info')} Game info</div></div>
          <div class="widgets">
            <div class="wcard"><div class="wt">${ic('info')} About</div><div class="wbig">${esc((o.genres || []).join(' · ') || 'Game')}</div><div class="dim">${esc(o.dev || o.source)}</div></div>
            <div class="wcard wide-desc"><div class="wt">${ic('pad')} ${esc(o.source)}</div><div class="dim">${esc((o.desc || '').slice(0, 170))}${(o.desc || '').length > 170 ? '…' : ''}</div></div>
          </div>`;
        $('[data-h="primary"]', h).addEventListener('click', () => { Sound.open(); go('olaunch', o.key); });
        $('[data-h="info"]', h).addEventListener('click', () => { Sound.open(); go('ogame', { key: o.key, from: { name: 'home' } }); });
        return;
      }
      if (it.s) {
        const s = it.s, media = homeState.tab === 'media';
        setHeroBg(media ? ['#3a1d55', '#06030d'] : ['#1d3a7a', '#03050d']);
        const where = s.app ? `Opens the ${s.name} app on this PC` : s.inApp ? 'Opens right here in GameSphere 1' : 'Opens in your web browser';
        h.innerHTML = `<div class="kicker">${media ? 'Media' : 'App'}</div><h1>${esc(s.name)}</h1><p>${esc(s.desc)}</p>
          <div class="actions"><div class="btn primary focusable" data-h="primary">Open ${esc(s.name)}</div></div>
          <div class="widgets">
            <div class="wcard"><div class="wt">${ic(s.app ? 'check' : s.inApp ? 'home' : 'info')} ${s.app ? 'Installed' : s.inApp ? 'Built in' : 'Web'}</div><div class="wbig">${esc(where)}</div></div>
            <div class="wcard"><div class="wt">${ic('pad')} Controller</div><div class="dim">${s.inApp && !s.app ? `Use your controller. Press ${W('HOME')} to come back.` : 'Alt+Tab or close it to come back to GameSphere.'}</div></div>
          </div>`;
        $('[data-h="primary"]', h).addEventListener('click', () => openMedia(s));
        return;
      }
      if (it.g) {
        const g = Games.info(it.g.id), i = Games.inst(g.id);
        const [label] = gamePrimary(g.id);
        setHeroBg(['#1d2a55', '#03050d'], g.hero, g.header);
        const st = Games.state(g.id);
        const line = st === 'downloading' ? `Downloading · ${i.progress}%` : st === 'playing' ? 'Playing now' : (i && i.lastPlayed ? 'Last played ' + new Date(i.lastPlayed * 1000).toLocaleDateString() : 'Ready to play');
        h.innerHTML = `<div class="h-title">${artImg(g.logo, '', 'h-logo')}<h1>${esc(g.name)}</h1></div>
          <div class="h-line">${esc(line)}</div>
          <div class="actions"><div class="btn primary focusable" data-h="primary">${esc(label)}</div><div class="btn focusable" data-h="info">${ic('info')} Game info</div></div>
          <div class="widgets">
            <div class="wcard"><div class="wt">${ic('info')} About</div><div class="wbig">${esc((g.genres || []).join(' · ') || 'Game')}</div><div class="dim">${esc([g.dev, g.date].filter(Boolean).join(' · '))}</div></div>
            ${storageWidget(g.id)}
            <div class="wcard focusable" data-h="store"><div class="wt">${ic('store')} Sphere Store</div><div class="wbig">Find more games</div><div class="dim">${CATALOG.length} games on the store</div></div>
          </div>`;
        $('[data-h="primary"]', h).addEventListener('click', () => gamePrimary(g.id)[1]());
        $('[data-h="info"]', h).addEventListener('click', () => { Sound.open(); go('game', { id: g.id, from: { name: 'home' } }); });
        $('[data-h="store"]', h).addEventListener('click', () => { Sound.open(); go('store'); });
        // like the PS5: stay on a game for a moment and its trailer starts playing behind the menu
        const startTv = gg => { if (current === it && gg.trailer) { Trailer.play(tvHost, gg.trailer, 2200); showTvHint(true); } };
        if (g.trailer) startTv(g); else Games.ensure(g.id).then(() => startTv(Games.info(g.id)));
        return;
      }
      const tile = it.t;
      setHeroBg(tile.bg);
      let widgets = tile.cards.map(c => `<div class="wcard"><div class="wbig n">${esc(c[0])}</div><div class="dim">${esc(c[1])}</div></div>`).join('');
      let desc = tile.desc;
      if (tile.id === 'store') {
        desc = `${CATALOG.length} games to discover. Buy and download them through Steam, right from your GameSphere.`;
        widgets = FEATURED.slice(0, 3).map(id => { const g = Games.info(id); return `<div class="wcard art focusable" data-game="${g.id}">${artImg(g.wide || g.header, g.header)}<div class="wfoot"><span>${esc(g.name)}</span><span class="gbadge">${badgeHtml(g.id)}</span></div></div>`; }).join('');
        Games.loadPrices(FEATURED);
      } else if (tile.id === 'library') {
        const L = libraryItems(), n = L.steam.length + L.others.length + (L.district ? 1 : 0), found = foundOnPc().length;
        desc = n ? `${n} game${n > 1 ? 's' : ''} in your GameSphere Library.` + (found ? ` ${found} more found on this PC: add them from the Library.` : '') : (found ? `GameSphere found ${found} games on this PC. Add the ones you want to your library.` : 'Your library is empty. Get games from the Sphere Store.');
        widgets = `<div class="wcard"><div class="wt">${ic('library')} In your library</div><div class="wbig n">${n}</div><div class="dim">games</div></div>
          ${storageWidget()}
          <div class="wcard"><div class="wt">${ic('plus')} Found on this PC</div><div class="wbig n">${found}</div><div class="dim">not added yet</div></div>`;
      }
      h.innerHTML = `<div class="kicker">${esc(tile.kicker)}</div><h1>${esc(tile.title)}</h1><p>${esc(desc)}</p>
        <div class="actions"><div class="btn primary focusable" data-h="primary">${esc(tile.action)}</div></div>
        <div class="widgets">${widgets}</div>`;
      $('[data-h="primary"]', h).addEventListener('click', () => openApp(tile));
      bindGameTiles(h, { name: 'home' });
    };

    const renderRow = () => {
      $$('[data-tab]', el).forEach(t => t.classList.toggle('on', t.dataset.tab === homeState.tab));
      const list = items();
      const row = $('.tile-row', el);
      row.innerHTML = list.map(it => {
        if (it.g) {
          const i = it.g.local;
          return `<div class="tile game focusable" data-key="${it.key}">${artImg(it.g.cap, it.g.header)}<span class="tile-label">${esc(it.g.name)}</span>${i && i.state === 'downloading' ? `<span class="tdl"><i style="width:${i.progress}%"></i></span>` : ''}</div>`;
        }
        if (it.gd) return `<div class="tile gd-tile focusable" data-key="gd"><img src="assets/district/logo.png" alt=""><span class="tile-label">Game District</span>${District.state === 'downloading' ? `<span class="tdl"><i style="width:${District.progress}%"></i></span>` : ''}</div>`;
        if (it.o) {
          const o = it.o;
          return o.cap && !o.icon ? `<div class="tile game focusable" data-key="${esc(it.key)}">${artImg(o.cap, o.header)}<span class="tile-label">${esc(o.name)}</span></div>`
            : `<div class="tile icon-tile focusable" data-key="${esc(it.key)}" style="--tg:linear-gradient(135deg,#2c3550,#0d1222)">${o.icon ? `<img class="ticon" src="${esc(o.icon)}" alt="">` : ic('pad')}<span class="tile-label">${esc(o.name)}</span></div>`;
        }
        if (it.s) {
          const s = it.s;
          return `<div class="tile brand focusable" data-key="${esc(it.key)}" style="--tg:${s.color}"><span class="bname">${esc(s.name)}</span><span class="tile-label">${esc(s.name)}</span>${s.app ? '<span class="tdot" title="Installed"></span>' : ''}</div>`;
        }
        const t = it.t;
        return `<div class="tile focusable" data-key="${it.key}" style="--tg:${t.tg}">${ic(t.icon)}<span class="tile-label">${esc(t.name)}</span>${t.soon ? '<span class="soon">SOON</span>' : ''}</div>`;
      }).join('');
      $$('.tile', row).forEach((tEl, idx) => {
        const it = list[idx];
        tEl.addEventListener('navfocus', () => {
          homeState.key = it.key;
          if (IS_TOUCH) { if (lastPointer === 'mouse' || lastPointer === '') tEl.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); }   // swipe the row on touch screens
          else row.style.transform = `translateX(${-Math.max(0, tEl.offsetLeft - (idx ? 54 : 0))}px)`;
          renderHero(it);
        });
        tEl.addEventListener('click', () => {
          if (IS_TOUCH && tapPrevFocus !== tEl) return;   // on a touch screen the first tap selects, the second opens
          if (it.gd) { Sound.open(); go('gdgame', { from: { name: 'home' } }); }
          else if (it.g) { Sound.open(); go('game', { id: it.g.id, from: { name: 'home' } }); }
          else if (it.o) { Sound.open(); go('ogame', { key: it.o.key, from: { name: 'home' } }); }
          else if (it.s) openMedia(it.s);
          else openApp(it.t);
        });
      });
      const target = $(`[data-key="${CSS.escape(homeState.key || '')}"]`, row) || $('.tile', row);
      focused = null;
      setFocus(target, true);
    };
    const switchTab = tab => { if (tab === homeState.tab) return; homeState.tab = tab; homeState.key = null; Sound.tab(); renderRow(); };
    renderRow();

    // new installs / downloads show up on their own
    let sig = '';
    const off = Games.onChange(() => {
      if (!el.isConnected) return off();
      const s = items().map(i => i.key + (i.g && i.g.local ? i.g.local.state + i.g.local.progress : '')).join(',') + '|' + Games.status.running;
      if (s === sig) { refreshBadges(el); return; }
      // only rebuild while a tile is selected, so the row never jumps under the cursor
      if (focused && focused.classList.contains('tile') && !overlay) { sig = s; renderRow(); }
    });
    sig = items().map(i => i.key + (i.g && i.g.local ? i.g.local.state + i.g.local.progress : '')).join(',') + '|' + Games.status.running;
    // Roblox, Minecraft, streaming apps etc. are found a moment after start-up; library / Game District changes too
    const relist = () => {
      if (!el.isConnected) return;
      const s = items().map(i => i.key + (i.g && i.g.local ? i.g.local.state + i.g.local.progress : '')).join(',') + '|' + Games.status.running + '|' + District.state;
      if (s !== sig && focused && focused.classList.contains('tile') && !overlay) { sig = s; renderRow(); }
    };
    const offO = Others.onChange(relist), offL = Lib.onChange(relist);
    const offD = District.onChange(() => {
      if (!el.isConnected) return;
      const bar = $('.tile[data-key="gd"] .tdl i', el); if (bar) bar.style.width = District.progress + '%';
      const line = $('.gd-line', el); if (line) line.textContent = districtPrimary()[2];
      relist();
    });
    const tileNow = () => $(`.tile-row [data-key="${CSS.escape(homeState.key || '')}"]`, el) || $('.tile', el);
    return {
      initialFocus: () => tileNow(),
      back() { setFocus(tileNow(), true); },
      cleanup() { off(); offO(); offL(); offD(); },
      handle(a) {
        if (a === 'square' && Trailer.active) { Trailer.toggleSound(); return true; }
        if (a === 'l1') { switchTab('games'); return true; }
        if (a === 'r1') { switchTab('media'); return true; }
        // like the PS5: up from the content returns to the selected tile, down from a tile goes to its main button
        if (a === 'up' && focused && focused.closest('.hero') && !$$('.hero .focusable', el).some(f => f !== focused && f.getBoundingClientRect().bottom <= focused.getBoundingClientRect().top)) { setFocus(tileNow()); return true; }
        if (a === 'down' && focused && focused.classList.contains('tile')) { const b = $('.hero [data-h="primary"]', el); if (b) { setFocus(b); return true; } }
        return false;
      }
    };
  },

  /* ---------- store / library / pass / create / media pages ---------- */
  page(el, id) {
    const tile = ALL_TILES.find(t => t.id === id) || ALL_TILES[0];
    const pg = PAGES[id];
    setHeroBg(tile.bg);
    el.innerHTML = `<div class="page">
      <div class="page-head"><div class="pi" style="--tg:${tile.tg}">${ic(tile.icon)}</div><h1>${esc(tile.name)}</h1>
        <div class="right">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div></div>
      <div class="subtabs">${pg.tabs.map((t, i) => `<div class="subtab focusable ${i ? '' : 'on'}" data-st="${i}">${esc(t)}</div>`).join('')}</div>
      <div class="empty">
        <div class="ghost-grid">${'<div></div>'.repeat(6)}</div>
        <div class="count-pill">${esc(pg.pill)}</div>
        <h2>${esc(pg.h)}</h2><p>${esc(pg.p)}</p>
        ${pg.btn ? `<div class="btn primary focusable" data-go="page" data-arg="${pg.btn[1]}">${esc(pg.btn[0])}</div>` : ''}
      </div></div>
      <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
    bindClicks(el);
    const switchSub = i => { $$('.subtab', el).forEach(s => s.classList.toggle('on', +s.dataset.st === i)); };
    $$('.subtab', el).forEach(s => {
      s.addEventListener('click', () => switchSub(+s.dataset.st));
      s.addEventListener('navfocus', () => switchSub(+s.dataset.st));
    });
    return {
      back: () => go('home'),
      handle(a) {
        if (a !== 'l1' && a !== 'r1') return false;
        const cur = $$('.subtab', el).findIndex(s => s.classList.contains('on'));
        const n = Math.max(0, Math.min(pg.tabs.length - 1, cur + (a === 'r1' ? 1 : -1)));
        if (n !== cur) { Sound.tab(); switchSub(n); setFocus($(`[data-st="${n}"]`, el), true); }
        return true;
      }
    };
  },

  /* ---------- search ---------- */
  search(el) {
    let q = '';
    el.innerHTML = `<div class="page">
      <div class="page-head"><div class="pi" style="--tg:rgba(255,255,255,.12)">${ic('search')}</div><h1>Search</h1>
        <div class="right">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div></div>
      <div class="search-box">${ic('search')}<span class="q"></span></div>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:60px">
        <div>${keyboardHtml()}</div>
        <div class="results" style="color:var(--dim);font-size:18px;padding-top:10px"></div>
      </div></div>
      <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
    const draw = () => {
      $('.q', el).innerHTML = q ? esc(q) + '<span class="caret" style="display:inline-block;width:2px;height:30px;background:#fff;vertical-align:middle;margin-left:2px"></span>' : '<span style="color:var(--faint)">Search games, apps and users</span>';
      $('.results', el).innerHTML = q
        ? `<div style="font-size:24px;color:#fff;margin-bottom:8px">No results for "${esc(q)}"</div>There are 0 games on GameSphere 1 right now.`
        : 'Start typing to search. There are 0 games on GameSphere 1 right now.';
    };
    const add = ch => { if (q.length < 30) { q += ch.toLowerCase(); draw(); } };
    bindKeyboard(el, add, () => { q = q.slice(0, -1); draw(); }, () => { q = ''; draw(); }, () => go('home'));
    draw();
    return {
      initialFocus: () => $('[data-k="Q"]', el),
      back: () => go('home'),
      onKey(e) {
        if (e.key === 'Backspace') { if (q) { q = q.slice(0, -1); draw(); return true; } return false; }
        if (e.key.length === 1 && /[\w .\-']/.test(e.key) && !e.ctrlKey) { add(e.key); return true; }
        return false;
      }
    };
  },

  /* ---------- settings ---------- */
  settings(el, section) {
    const sections = [
      ['users', 'users', 'Users & Accounts'], ['save', 'download', 'Saved Data'], ['system', 'download', 'System Software'],
      ['controllers', 'pad', 'Controllers'], ['display', 'video', 'Screen & Display'], ['sound', 'sound', 'Sound'], ['about', 'info', 'About GameSphere 1']
    ];
    let cur = section || 'users';
    el.innerHTML = `<div class="page">
      <div class="page-head"><div class="pi" style="--tg:rgba(255,255,255,.12)">${ic('settings')}</div><h1>Settings</h1>
        <div class="right">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div></div>
      <div class="settings"><div class="smenu">${sections.map(s => `<div class="sitem focusable" data-sec="${s[0]}">${ic(s[1])}${s[2]}</div>`).join('')}</div>
      <div class="spanel"></div></div></div>
      <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
    const panel = $('.spanel', el);
    const row = (label, val, attrs = '') => `<div class="srow ${attrs.includes('data-') ? 'focusable' : 'info'}" ${attrs}><span>${label}</span><span class="val">${val || ''}</span></div>`;
    const render = () => {
      $$('.sitem', el).forEach(s => s.classList.toggle('on', s.dataset.sec === cur));
      const s = DB.settings();
      let h = '';
      if (cur === 'users') {
        h = `<h2>Users & Accounts</h2><div class="desc">Signed in as ${esc(user.name)}.</div>
          <div class="srow info">${avatarHtml(user.avatar, 'small')}<span>${esc(user.name)}</span><span class="val">${DB.users().length} user(s) on this GameSphere</span></div>
          ${row('Switch user', '', 'data-a="switch"')}${row('Add another user', '', 'data-a="add"')}${row('Delete this user', '', 'data-a="delete"')}`;
      } else if (cur === 'save') {
        const kb = Math.max(1, Math.round(JSON.stringify(typeof GSave !== 'undefined' ? GSave.snapshot() : {}).length / 1024));
        h = `<h2>Saved Data</h2><div class="desc">Users, Game District accounts, avatars, game progress and your library are saved by themselves every time something changes, so nothing is lost when you switch off. ${window.gs ? 'The desktop app also keeps a save file on this PC.' : 'This browser is asked to keep it for good.'} You can also make a backup file to move everything to another device.</div>
          ${row('Saved now', kb + ' KB')}${row('Back up to a file', '', 'data-a="export"')}${row('Restore from a backup file', '', 'data-a="import"')}`;
      } else if (cur === 'system') {
        const u = updateState;
        const status = { idle: 'Not checked yet', dev: 'Updates work in the installed app', checking: 'Checking for updates…', latest: 'GameSphere 1 is up to date',
          downloading: `Downloading version ${u.version || ''}… ${u.percent || 0}%`, ready: `Version ${u.version} is ready to install`, error: 'Could not check for updates' }[u.state] || '';
        h = `<h2>System Software</h2><div class="desc">GameSphere 1 updates itself automatically when a new version is out.</div>
          ${row('System software version', esc(appVersion))}${row('Update status', esc(status))}
          ${u.state === 'downloading' ? `<div class="progress"><div style="width:${u.percent || 0}%"></div></div>` : ''}
          ${u.state === 'ready' ? row('Restart and install update', '', 'data-a="install"') : row('Check for updates', '', 'data-a="check"')}`;
      } else if (cur === 'controllers') {
        const pads = connectedPads();
        const promptNames = { auto: 'Automatic', ps: 'PlayStation (✕ ○ △ □)', xbox: 'Xbox (A B X Y)', switch: 'Nintendo (B A Y X)' };
        h = `<h2>Controllers</h2><div class="desc">Works with PS5, PS4, Xbox, Switch Pro and most other USB or Bluetooth controllers. Up to 4 at once.</div>
          ${pads.length ? pads.map(gp => row(`Player ${gp.index + 1}`, esc(padLabel(gp)))).join('') : row('No controllers connected', 'Plug one in, then press a button')}
          ${row('Button prompts', promptNames[s.prompts] || 'Automatic', 'data-a="prompts"')}
          ${row('Vibration test', '', 'data-a="rumble"')}
          ${row('View controls', '', 'data-a="controls"')}
          <div class="label" style="margin-top:24px">Button test (press buttons on your controller)</div>
          <div class="padtest">${['up', 'down', 'left', 'right', 'confirm', 'back', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'home', 'l3', 'r3', 'touchpad'].map(b => `<span data-pt="${b}">${b === 'confirm' ? '✕' : b === 'back' ? '○' : b === 'square' ? '□' : b === 'triangle' ? '△' : b.toUpperCase()}</span>`).join('')}</div>`;
      } else if (cur === 'display') {
        h = `<h2>Screen & Display</h2><div class="desc">Make everything on screen bigger or smaller. Press F11 to switch full screen on or off.</div>
          ${row('Screen zoom', s.zoom + '%', 'data-a="zoom"')}`;
      } else if (cur === 'sound') {
        h = `<h2>Sound</h2><div class="desc">Menu sounds and home screen music.</div>
          ${row('Menu sound effects', s.sfx ? 'On' : 'Off', 'data-a="sfx"')}${row('Home screen music', s.music ? 'On' : 'Off', 'data-a="music"')}${row('Volume', s.volume + '%', 'data-a="vol"')}`;
      } else if (cur === 'about') {
        h = `<div style="display:flex;align-items:center;gap:24px;margin-bottom:26px"><img src="assets/logo.png" style="height:70px" alt=""><div><h2>GameSphere 1</h2><div class="desc" style="margin:0">Made by Aura</div></div></div>
          ${row('System software', esc(appVersion))}${row('Steam games installed', String(Games.installed().length))}${row('Other games found', String(Others.games().length))}${row('Users', String(DB.users().length))}${row('Controller', padName ? esc(padName) : 'None')}`;
      }
      panel.innerHTML = h;
      $$('[data-a]', panel).forEach(r => r.addEventListener('click', () => doAction(r.dataset.a)));
    };
    const doAction = a => {
      const s = DB.settings();
      if (a === 'switch') logout();
      else if (a === 'add') { user = null; go('create'); }
      else if (a === 'delete') {
        dialog('Delete user?', `This removes ${user.name} from this GameSphere. This can't be undone.`, [
          ['Delete user', () => { DB.saveUsers(DB.users().filter(u => u.id !== user.id)); lastUserIndex = 0; toast('User deleted', '', 'users'); logout(); }],
          ['Cancel', closeOverlay]
        ]);
      }
      else if (a === 'export') { GSave.exportFile(); toast('Backup made', 'Keep the .gssave file somewhere safe.', 'download'); }
      else if (a === 'import') { GSave.importFile().then(ok => { if (ok) { toast('Backup restored', 'Restarting GameSphere…', 'download'); setTimeout(() => location.reload(), 1200); } }, e => toast('Could not restore', String(e && e.message || e), 'info')); }
      else if (a === 'check') { if (window.gs) window.gs.checkUpdate(); else { updateState = { state: 'dev' }; } refreshKeep(); }
      else if (a === 'install') { if (window.gs) window.gs.installUpdate(); }
      else if (a === 'controls') go('controls', 'settings');
      else if (a === 'prompts') {
        const order = ['auto', 'ps', 'xbox', 'switch'];
        s.prompts = order[(order.indexOf(s.prompts) + 1) % order.length]; DB.saveSettings(s);
        const pads = connectedPads();
        setPadStyle(s.prompts === 'auto' ? (pads[0] ? styleFor(padType(pads[0].id)) : 'ps') : s.prompts);
        refreshKeep();
      }
      else if (a === 'rumble') { const pads = connectedPads(); if (pads.length) pads.forEach(rumble); else toast('No controller', 'Connect a controller to test vibration.', 'pad'); }
      else if (a === 'sfx') { s.sfx = !s.sfx; DB.saveSettings(s); refreshKeep(); }
      else if (a === 'music') { s.music = !s.music; DB.saveSettings(s); if (s.music) Sound.startMusic(); refreshKeep(); }
      else if (a === 'zoom') { const z = [100, 110, 125, 140, 150]; s.zoom = z[(z.indexOf(s.zoom) + 1) % z.length]; DB.saveSettings(s); refreshKeep(); }
      else if (a === 'vol') { s.volume = s.volume >= 100 ? 20 : s.volume + 20; DB.saveSettings(s); refreshKeep(); }
    };
    // re-render the panel but keep focus on the same row
    const refreshKeep = () => {
      const key = focused && focused.dataset.a;
      render();
      if (key) { const r = $(`[data-a="${key}"]`, panel) || $('[data-a]', panel); if (r) { focused = null; setFocus(r, true); } }
    };
    $$('.sitem', el).forEach(si => {
      si.addEventListener('navfocus', () => { if (cur !== si.dataset.sec) { cur = si.dataset.sec; render(); } });
      si.addEventListener('click', () => { const r = $('.focusable', panel); if (r) setFocus(r); });
    });
    render();
    return {
      initialFocus: () => $(`[data-sec="${cur}"]`, el),
      back: () => { if (focused && focused.closest('.spanel')) setFocus($(`[data-sec="${cur}"]`, el), true); else go('home'); },
      refresh: () => { if (cur === 'system' || cur === 'controllers' || cur === 'about') { if (focused && focused.closest('.spanel')) refreshKeep(); else render(); } },
      onRaw(a) { const p = $(`[data-pt="${a}"]`, panel); if (p) { p.classList.add('lit'); clearTimeout(p._t); p._t = setTimeout(() => p.classList.remove('lit'), 300); } }
    };
  }
};

/* ---------------- login / logout ---------------- */
function login(u) {
  user = u;
  Sound.login();
  toast(`Welcome, ${u.name}`, 'Signed in to GameSphere 1', 'users');
  const req = (u.requests || []).length;
  if (req) setTimeout(() => toast(`${req} friend request${req > 1 ? 's' : ''}`, 'Open Friends to see who wants to play.', 'users', 6000), 1200);
  if (!u.seenControls) go('controls'); else go('home');
}
function logout() { user = null; homeState = { tab: 'games', index: 0 }; go('users'); }

/* ---------------- overlay: control center + dialogs ---------------- */
function openOverlay(type, html) {
  const ov = $('#overlay');
  overlay = { type, prev: focused };
  ov.innerHTML = `<div class="shade"></div>${html}`;
  $('.shade', ov).addEventListener('click', () => closeOverlay());
  requestAnimationFrame(() => ov.classList.add('open'));
  if (focused) focused.classList.remove('focused');
  focused = null;
  const f = $('.focusable', ov); if (f) setFocus(f, true);
  return ov;
}
function closeOverlay(silent) {
  if (!overlay) return;
  const ov = $('#overlay'), prev = overlay.prev;
  overlay = null; ov.classList.remove('open');
  setTimeout(() => { if (!overlay) ov.innerHTML = ''; }, 400);
  if (focused) focused.classList.remove('focused');
  focused = null;
  if (!silent && prev && document.contains(prev)) setFocus(prev, true);
  else if (!silent && screen) { const f = $('.focusable', screen.el); if (f) setFocus(f, true); }
}
function openControlCenter() {
  if (!user) return;
  Sound.open();
  const ov = openOverlay('cc', `<div class="cc">
    <div class="cc-top">${avatarHtml(user.avatar, 'small')}<span>${esc(user.name)}</span><span class="clock"></span></div>
    <div class="cc-row">
      <div class="cc-card focusable" data-c="home">${ic('home')}Home</div>
      <div class="cc-card focusable" data-c="friends">${ic('users')}Friends</div>
      <div class="cc-card focusable" data-c="switch">${ic('power')}Switch User</div>
      <div class="cc-card focusable" data-c="settings">${ic('settings')}Settings</div>
      <div class="cc-card focusable" data-c="controls">${ic('pad')}Controls</div>
      <div class="cc-card focusable" data-c="power">${ic('power')}Power</div>
    </div></div>`);
  updateClocks();
  $$('[data-c]', ov).forEach(c => c.addEventListener('click', () => {
    const a = c.dataset.c;
    if (a === 'home') go('home');
    if (a === 'switch') logout();
    if (a === 'friends') go('friends', { from: { name: screen && ['home', 'district'].includes(screen.name) ? screen.name : 'home' } });
    if (a === 'settings') go('settings');
    if (a === 'controls') go('controls', 'home');
    if (a === 'power') powerMenu();
  }));
}
function powerMenu() {
  dialog('Power', 'What do you want to do?', [
    ['Restart GameSphere 1', () => location.reload()],
    ['Exit GameSphere 1', () => { if (window.gs) window.gs.quit(); else window.close(); }],
    ['Cancel', () => closeOverlay()]
  ]);
}
function dialog(title, text, buttons) {
  if (overlay) closeOverlay(true);
  const ov = openOverlay('dialog', `<div class="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p>
    <div class="actions">${buttons.map((b, i) => `<div class="btn ${i ? '' : 'primary'} focusable" data-b="${i}">${esc(b[0])}</div>`).join('')}</div></div>`);
  $$('[data-b]', ov).forEach(b => b.addEventListener('click', () => buttons[+b.dataset.b][1]()));
}

/* ---------------- toasts ---------------- */
function toast(title, text, icon = 'info', ms = 4500) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<div class="ti">${ic(icon)}</div><div><b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}</div>`;
  $('#toasts').appendChild(t);
  Sound.notify();
  setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 450); }, ms);
}

/* ---------------- clock ---------------- */
function updateClocks() {
  const s = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  $$('.clock').forEach(c => { c.textContent = s; });
}
setInterval(updateClocks, 5000);

/* ---------------- input: keyboard, mouse, controller ---------------- */
function act(a) {
  if (screen && screen.onRaw && !overlay) screen.onRaw(a);
  if (!overlay && screen && screen.handle && screen.handle(a)) return;
  if (['up', 'down', 'left', 'right'].includes(a)) { move(a); return; }
  if (a === 'confirm') { if (focused) focused.click(); return; }
  if (a === 'back') {
    if (overlay) { Sound.back(); closeOverlay(); }
    else if (screen && screen.back) { Sound.back(); screen.back(); }
    return;
  }
  if (a === 'home') { if (overlay && overlay.type === 'cc') { Sound.back(); closeOverlay(); } else if (user && !overlay) openControlCenter(); return; }
  if (overlay) return;
  if (a === 'options' && user && screen.name !== 'settings') { Sound.open(); go('settings'); return; }
  if (a === 'triangle' && user && screen.name === 'home') { Sound.open(); go('search'); }
}

const KEYMAP = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'confirm', ' ': 'confirm',
  Escape: 'back', Backspace: 'back', q: 'l1', Q: 'l1', e: 'r1', E: 'r1', Home: 'home', F1: 'home', o: 'options', O: 'options', f: 'triangle', F: 'triangle', m: 'square', M: 'square'
};
document.addEventListener('keydown', e => {
  Sound.resume();
  // typing in a text box: letters are letters, not shortcuts
  const tgt = e.target;
  if (tgt && tgt.matches && tgt.matches('input, textarea')) {
    if (e.key === 'Escape') { e.preventDefault(); tgt.blur(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Tab') { e.preventDefault(); tgt.blur(); act(e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? 'up' : 'down'); }
    return;
  }
  if (!overlay && screen && screen.onKey && screen.onKey(e)) { e.preventDefault(); return; }
  const a = KEYMAP[e.key];
  if (a) { e.preventDefault(); act(a); }
});

// touch screens (iPhone, iPad, touch laptops): first tap selects, tap again to open; on-screen buttons for Back / Home / Search
let lastPointer = 'mouse';
document.addEventListener('pointerdown', e => {
  lastPointer = e.pointerType; tapPrevFocus = focused; Sound.resume();
  if (e.pointerType !== 'mouse') {
    const f = e.target.closest && e.target.closest('.focusable'), root = navRoot();
    if (f && root && root.contains(f) && f.classList.contains('tile')) setFocus(f);
  }
}, true);
if (IS_TOUCH) {
  document.body.classList.add('touch');
  const bar = document.createElement('div');
  bar.id = 'touchbar';
  bar.innerHTML = `<div data-t="back" title="Back">${glyph('back')}</div><div data-t="home" title="Control Center">${ic('home')}</div><div data-t="triangle" title="Search">${glyph('triangle')}</div>`;
  document.body.appendChild(bar);
  bar.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'triangle') { if (user && !overlay) { Sound.open(); go('search'); } } else act(b.dataset.t); });
  const rot = document.createElement('div');
  rot.id = 'rotate'; rot.innerHTML = `<img src="assets/logo.png" alt=""><b>Turn your phone sideways</b><span>GameSphere plays best in landscape.</span>`;
  document.body.appendChild(rot);
}

// mouse: hover focuses, click selects
let mouseMoved = false;
document.addEventListener('mousemove', () => { mouseMoved = true; });
document.addEventListener('mouseover', e => {
  if (!mouseMoved || lastPointer !== 'mouse') return;
  const f = e.target.closest && e.target.closest('.focusable');
  const root = navRoot();
  if (f && root && root.contains(f)) setFocus(f);
});
document.addEventListener('click', e => {
  Sound.resume();
  const f = e.target.closest && e.target.closest('.focusable');
  if (f && !f.dataset.go) Sound.select();
}, true);

// controllers (Gamepad API): PS5, PS4, Xbox, Switch Pro and most other USB/Bluetooth gamepads
const PAD_BUTTONS = { 0: 'confirm', 1: 'back', 2: 'square', 3: 'triangle', 4: 'l1', 5: 'r1', 6: 'l2', 7: 'r2', 8: 'create', 9: 'options', 10: 'l3', 11: 'r3', 12: 'up', 13: 'down', 14: 'left', 15: 'right', 16: 'home', 17: 'touchpad' };
// PlayStation controllers that Windows reports without the standard layout (raw DirectInput order)
const PS_RAW_BUTTONS = { 0: 'square', 1: 'confirm', 2: 'back', 3: 'triangle', 4: 'l1', 5: 'r1', 6: 'l2', 7: 'r2', 8: 'create', 9: 'options', 10: 'l3', 11: 'r3', 12: 'home', 13: 'touchpad' };
const DIRS = ['up', 'down', 'left', 'right'];
const TYPE_NAMES = { ps5: 'DualSense (PS5) controller', ps4: 'DualShock 4 (PS4) controller', ps: 'PlayStation controller', xbox: 'Xbox controller', switch: 'Switch Pro controller', generic: 'Controller' };
let padPrev = {}, padRepeat = {}, padsKnown = {};
function padType(id) {
  if (/045e|xbox|xinput/i.test(id)) return 'xbox';
  if (/0ce6|0df2|dualsense/i.test(id)) return 'ps5';
  if (/05c4|09cc|0ba0|dualshock/i.test(id)) return 'ps4';
  if (/054c|playstation|wireless controller/i.test(id)) return 'ps';
  if (/057e|pro controller|nintendo/i.test(id)) return 'switch';
  return 'generic';
}
const styleFor = type => type === 'xbox' ? 'xbox' : type === 'switch' ? 'switch' : 'ps';
function padLabel(gp) {
  const t = padType(gp.id);
  if (t !== 'generic') return TYPE_NAMES[t];
  return gp.id.replace(/\(.*?\)/g, '').trim().slice(0, 40) || 'Controller';
}
function readPad(gp, now) {
  const t = padType(gp.id);
  const map = gp.mapping === 'standard' || !t.startsWith('ps') ? PAD_BUTTONS : PS_RAW_BUTTONS;
  let any = false;
  gp.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.6) && map[i]) { now[map[i]] = true; any = true; } });
  const [x = 0, y = 0] = gp.axes;
  if (y < -0.55) now.up = true; if (y > 0.55) now.down = true;
  if (x < -0.55) now.left = true; if (x > 0.55) now.right = true;
  // raw PlayStation layout puts the D-pad on a "hat" axis
  if (map === PS_RAW_BUTTONS && gp.axes.length > 9) {
    const hv = gp.axes[9];
    if (hv >= -1.05 && hv <= 1.05) {
      const pos = ((Math.round((hv + 1) / (2 / 7)) % 8) + 8) % 8; // 0 up, 2 right, 4 down, 6 left
      if ([7, 0, 1].includes(pos)) now.up = true; if ([1, 2, 3].includes(pos)) now.right = true;
      if ([3, 4, 5].includes(pos)) now.down = true; if ([5, 6, 7].includes(pos)) now.left = true;
      any = true;
    }
  }
  if (Math.abs(x) > 0.55 || Math.abs(y) > 0.55) any = true;
  return any;
}
function rumble(gp) {
  const v = gp.vibrationActuator;
  if (v && v.playEffect) v.playEffect('dual-rumble', { duration: 200, strongMagnitude: 0.6, weakMagnitude: 0.6 }).catch(() => {});
}
function connectedPads() { return navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; }
function updatePadIcons() { $$('.pad-ico').forEach(p => p.classList.toggle('on', !!padName)); }
function pollPads(t) {
  const pads = connectedPads();
  // connect / disconnect messages, one per controller
  const seen = {};
  let changed = false;
  for (const gp of pads) {
    seen[gp.index] = gp.id;
    if (padsKnown[gp.index] !== gp.id) {
      padsKnown[gp.index] = gp.id; changed = true;
      toast('Controller connected', `${padLabel(gp)} (player ${gp.index + 1})`, 'pad');
      rumble(gp);
      if (DB.settings().prompts === 'auto') setPadStyle(styleFor(padType(gp.id)));
    }
  }
  for (const i in padsKnown) {
    if (!(i in seen)) { const tp = padType(padsKnown[i]); delete padsKnown[i]; changed = true; toast('Controller disconnected', `${TYPE_NAMES[tp]} (player ${+i + 1})`, 'pad'); }
  }
  if (changed) {
    padName = pads.map(padLabel).join(', ');
    updatePadIcons();
    if (screen && screen.refreshPad) screen.refreshPad();
    if (screen && screen.refresh) screen.refresh();
  }
  const now = {};
  for (const gp of pads) {
    if (readPad(gp, now) && DB.settings().prompts === 'auto') setPadStyle(styleFor(padType(gp.id)));
  }
  for (const k in now) {
    if (!padPrev[k]) { Sound.resume(); act(k); padRepeat[k] = t + 420; }
    else if (DIRS.includes(k) && t > padRepeat[k]) { act(k); padRepeat[k] = t + 130; }
  }
  padPrev = now;
  requestAnimationFrame(pollPads);
}
requestAnimationFrame(pollPads);

/* ---------------- updates ---------------- */
function promptUpdate() {
  if (!user || overlay) { pendingUpdatePrompt = true; return; }
  dialog('Update ready', `GameSphere 1 version ${updateState.version} has been downloaded. Restart now to install it, or it will install next time you exit.`, [
    ['Restart and update', () => { if (window.gs) window.gs.installUpdate(); }],
    ['Later', () => closeOverlay()]
  ]);
}
function onUpdate(s) {
  const prev = updateState.state;
  updateState = s || { state: 'idle' };
  if (s.state === 'downloading' && prev !== 'downloading') toast('Update available', `Downloading GameSphere 1 version ${s.version}…`, 'download');
  if (s.state === 'ready' && prev !== 'ready') {
    toast('Update downloaded', `Version ${s.version} is ready to install.`, 'download', 6000);
    if (user && screen && !['boot', 'users', 'create'].includes(screen.name)) setTimeout(promptUpdate, 800); else pendingUpdatePrompt = true;
  }
  if (screen && screen.name === 'settings' && screen.refresh) screen.refresh();
}
let whatsNew = null;
const WHATS_NEW = { '1.4.0': 'Game District accounts: sign up with your birthday, a username and password. Build your own 3D avatar (body, face, hair, shirts, pants) and try it in the Test World with keyboard, controller or touch controls. GameSphere for iPhone and iPad can now find your App Store games.', '1.3.0': 'Game District is here — Aura\'s own game world, only on GameSphere (get it free from the Sphere Store). Plus GameSphere Friends, game-character avatars, and games now only show on Home once you add them to your library.', '1.2.0': 'Roblox, Minecraft, Xbox and Google Play games now show up. Netflix, Disney+, Spotify, YouTube and more are in Media. Game trailers, new 3D avatars and a bigger screen.', '1.1.0': 'Real games! Your Steam games are on the home screen, and the Sphere Store has 122 games to buy, download and play through Steam.', '1.0.1':'Now works with PS4, PS5, Xbox, Switch Pro and most other controllers. Button prompts match your controller.' };
if (window.gs) {
  window.gs.version().then(v => {
    appVersion = v;
    const last = localStorage.getItem('gs1.version');
    if (last && last !== v) whatsNew = v;
    localStorage.setItem('gs1.version', v);
  });
  window.gs.getUpdate().then(onUpdate);
  window.gs.onUpdate(onUpdate);
}

/* ---------------- start ---------------- */
applySettings(DB.settings());
go('boot');
