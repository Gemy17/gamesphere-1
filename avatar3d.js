'use strict';
// Game District avatars: our own blocky 3D characters, built with three.js (vendor/three.min.js).
// Proportions follow the classic block-character layout: legs 1x2x1, torso 2x2x1, arms 1x2x1, round head on top.

const GDA = (() => {
  const T = window.THREE;
  const ok = !!T && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();

  /* ---------------- catalogue ---------------- */
  // the original items, plus the 250 from avatar-items.js (GDA_ITEMS)
  const X = window.GDA_ITEMS || (typeof GDA_ITEMS !== 'undefined' ? GDA_ITEMS : { SKINS: [], BODIES: [], LEGS: [], FACES: [], HAIRS: [], SHIRTS: [], PANTS: [], ACC: [], SLOTS: [] });
  const SKINS = ['#ffe0cb', '#f3c39f', '#e2a679', '#c68456', '#9c6139', '#6e4127', '#45281a', '#f6cf45', ...X.SKINS];
  const CLOTH = ['#f8fafc', '#94a3b8', '#1f2937', '#0b0f19', '#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#0ea5e9', '#2563eb', '#7c3aed', '#ec4899', '#92400e', '#fda4af', '#a7f3d0', '#fde68a', '#c4b5fd', '#7f1d1d', '#065f46'];
  const HAIRC = ['#17110d', '#3b2416', '#6b3a1e', '#8a4b1c', '#b7692b', '#e3b35a', '#f4e2a8', '#d4d4d8', '#e11d48', '#7c3aed', '#2563eb', '#10b981', '#f472b6', '#f97316', '#ffffff', '#22d3ee'];
  const BODIES = [
    { id: 'slim', name: 'Slim', arm: 0.78, leg: 0.88, torso: 0.9 },
    { id: 'classic', name: 'Classic', arm: 1, leg: 1, torso: 1 },
    { id: 'strong', name: 'Strong', arm: 1.32, leg: 1.1, torso: 1.16 },
    ...X.BODIES
  ];
  const LEGS = X.LEGS.length ? X.LEGS : [{ id: 'standard', name: 'Standard', w: 1, d: 1, lh: 1, low: 1, foot: 1, style: '' }];
  const SHIRTS = [
    { id: 'tee', name: 'T-Shirt', sleeve: 'short' }, { id: 'hoodie', name: 'Hoodie', sleeve: 'long' }, { id: 'jacket', name: 'Jacket', sleeve: 'long' },
    { id: 'stripes', name: 'Stripes', sleeve: 'long' }, { id: 'jersey', name: 'Jersey', sleeve: 'short' }, { id: 'tank', name: 'Tank Top', sleeve: 'none' },
    ...X.SHIRTS
  ];
  const PANTS = [{ id: 'jeans', name: 'Jeans', cover: 'full' }, { id: 'cargo', name: 'Cargo', cover: 'full', pat: 'pocket' }, { id: 'shorts', name: 'Shorts', cover: 'shorts' }, { id: 'skirt', name: 'Skirt', cover: 'skirt' }, ...X.PANTS];
  const HAIRS = [
    { id: 'swoop', name: 'Swoop' }, { id: 'spiky', name: 'Spiky' }, { id: 'buzz', name: 'Buzz Cut' }, { id: 'long', name: 'Long' },
    { id: 'ponytail', name: 'Ponytail' }, { id: 'bun', name: 'Bun' }, { id: 'cap', name: 'Cap' }, { id: 'none', name: 'Bald' },
    ...X.HAIRS
  ];
  const FACES = [{ id: 'smile', name: 'Smile' }, { id: 'grin', name: 'Grin' }, { id: 'cool', name: 'Cool' }, { id: 'wink', name: 'Wink' }, { id: 'shy', name: 'Shy' }, { id: 'fierce', name: 'Fierce' }, ...X.FACES];
  const ACC = X.ACC, SLOTS = X.SLOTS;

  function defaults(gender) {
    const a = { body: 'classic', skin: '#f3c39f', face: 'smile', shirt: 'jacket', shirtColor: '#1f2937', accent: '#2563eb', pants: 'jeans', pantsColor: '#334155', shoes: '#f8fafc', hair: 'swoop', hairColor: '#8a4b1c', legs: 'standard', acc: {} };
    if (gender === 'female') Object.assign(a, { hair: 'ponytail', hairColor: '#3b2416', shirt: 'hoodie', shirtColor: '#7c3aed', accent: '#f8fafc', pantsColor: '#1f2937' });
    else if (gender !== 'male') Object.assign(a, { hair: 'buzz', hairColor: '#17110d', shirt: 'tee', shirtColor: '#0ea5e9', accent: '#f8fafc' });
    return a;
  }
  const norm = c => { const a = Object.assign(defaults('male'), c || {}); a.acc = Object.assign({}, a.acc || {}); return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function random() {
    const acc = {};
    if (ACC.length && Math.random() < 0.6) { const it = pick(ACC); acc[it.slot] = it.id; }
    if (ACC.length && Math.random() < 0.25) { const it = pick(ACC); acc[it.slot] = it.id; }
    return {
      body: Math.random() < 0.7 ? pick(BODIES.slice(0, 3)).id : pick(BODIES).id, skin: pick(SKINS), face: pick(FACES).id, shirt: pick(SHIRTS).id, shirtColor: pick(CLOTH), accent: pick(CLOTH),
      pants: pick(PANTS).id, pantsColor: pick(CLOTH), shoes: pick(['#f8fafc', '#0b0f19', '#ef4444', '#2563eb', '#92400e']), hair: pick(HAIRS).id, hairColor: pick(HAIRC),
      legs: Math.random() < 0.75 ? 'standard' : pick(LEGS).id, acc
    };
  }
  const COUNT = SKINS.length + BODIES.length + LEGS.length + FACES.length + HAIRS.length + SHIRTS.length + PANTS.length + ACC.length;

  if (!ok) return { ok, SKINS, CLOTH, HAIRC, BODIES, LEGS, SHIRTS, PANTS, HAIRS, FACES, ACC, SLOTS, COUNT, defaults, norm, random, View: null, img: () => '', hydrate() {}, snap: () => Promise.resolve('') };

  /* ---------------- helpers ---------------- */
  const shade = (hex, f) => { const c = new T.Color(hex); if (f < 0) c.multiplyScalar(1 + f); else c.lerp(new T.Color('#fff'), f); return '#' + c.getHexString(); };
  const mats = new Map();
  const mat = (color, rough = 0.62) => { const k = color + rough; if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })); return mats.get(k); };
  const geos = new Map();
  const cached = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };

  // box with smoothly rounded edges and corners
  function rbox(w, h, d, r = 0.12) {
    return cached(`rb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r}`, () => {
      r = Math.min(r, w / 2, h / 2, d / 2) * 0.999;
      const k = 3, S = 2 * k + 1, g = new T.BoxGeometry(w, h, d, S, S, S);
      const p = g.attributes.position, nr = g.attributes.normal, hs = [w / 2, h / 2, d / 2], n = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        const c = [p.getX(i), p.getY(i), p.getZ(i)];
        for (let a = 0; a < 3; a++) {
          const j = Math.round((c[a] + hs[a]) / (hs[a] * 2) * S);
          c[a] = j <= k ? -hs[a] + r * (j / k) : hs[a] - r * ((S - j) / k);
        }
        const ic = c.map((v, a) => Math.max(-hs[a] + r, Math.min(hs[a] - r, v)));
        n.set(c[0] - ic[0], c[1] - ic[1], c[2] - ic[2]);
        if (n.lengthSq() > 1e-12) { n.normalize(); p.setXYZ(i, ic[0] + n.x * r, ic[1] + n.y * r, ic[2] + n.z * r); nr.setXYZ(i, n.x, n.y, n.z); }
      }
      return g;
    });
  }
  const HEAD_R = 0.62, HEAD_H = 1.18;
  const headGeo = () => cached('head', () => {
    const rr = 0.24, pts = [new T.Vector2(0, -HEAD_H / 2)];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new T.Vector2(HEAD_R - rr + Math.cos(a) * rr, -HEAD_H / 2 + rr + Math.sin(a) * rr)); }
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(HEAD_R - rr + Math.cos(a) * rr, HEAD_H / 2 - rr + Math.sin(a) * rr)); }
    pts.push(new T.Vector2(0, HEAD_H / 2));
    return new T.LatheGeometry(pts, 48);
  });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };

  /* ---------------- painted details (canvas textures) ---------------- */
  const texs = new Map();
  function canvasTex(key, w, h, draw) {
    if (texs.has(key)) return texs.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const m = new T.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    texs.set(key, m); return m;
  }
  // the newer faces are drawn from parts: eyes (e), mouth (m), extras (x)
  function drawFace(g, W, H, F, skin, hairColor) {
    const ink = '#1d1a22', cx = W / 2, ey = 122, ex = 64, my = 186;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const P = () => g.beginPath(), lw = w => { g.lineWidth = w; g.strokeStyle = ink; };
    const ell = (x, y, rx, ry, rot = 0) => { P(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
    const star = (x, y, r) => { P(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
    const heart = (x, y, s) => { P(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.45); g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); g.closePath(); };
    const shine = (x, y, r = 6) => { g.fillStyle = '#fff'; ell(x, y, r, r); g.fill(); };
    const eye = (kind, x, side) => {
      g.fillStyle = ink;
      if (kind === 'oval' || kind === 'glasses' || (kind === 'patch' && side < 0) || (kind === 'wink' && side < 0)) { ell(x, ey, 17, 27); g.fill(); shine(x + 5, ey - 10); }
      else if (kind === 'arc' || (kind === 'wink' && side > 0)) { lw(11); P(); g.arc(x, ey + 14, 22, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
      else if (kind === 'wide') { g.fillStyle = '#fff'; ell(x, ey, 30, 34); g.fill(); lw(6); g.stroke(); g.fillStyle = ink; ell(x, ey + 4, 11, 13); g.fill(); }
      else if (kind === 'line') { lw(10); P(); g.moveTo(x - 22, ey + 8); g.lineTo(x + 22, ey + 8); g.stroke(); }
      else if (kind === 'half') { ell(x, ey + 6, 19, 19); g.fill(); g.fillStyle = skin; g.fillRect(x - 24, ey - 20, 48, 24); lw(8); P(); g.moveTo(x - 22, ey + 4); g.lineTo(x + 22, ey + 4); g.stroke(); }
      else if (kind === 'star') { g.fillStyle = '#facc15'; star(x, ey, 30); g.fill(); lw(5); g.stroke(); }
      else if (kind === 'heart') { g.fillStyle = '#ef4444'; heart(x, ey + 4, 22); g.fill(); shine(x - 8, ey - 6, 5); }
      else if (kind === 'x') { lw(10); P(); g.moveTo(x - 18, ey - 18); g.lineTo(x + 18, ey + 18); g.moveTo(x + 18, ey - 18); g.lineTo(x - 18, ey + 18); g.stroke(); }
      else if (kind === 'big') { ell(x, ey, 26, 36); g.fill(); shine(x + 8, ey - 14, 9); shine(x - 8, ey + 12, 5); }
      else if (kind === 'dot') { ell(x, ey + 4, 10, 10); g.fill(); }
      else if (kind === 'square') { g.fillStyle = '#22d3ee'; P(); g.roundRect(x - 24, ey - 18, 48, 36, 8); g.fill(); lw(6); g.stroke(); }
      else if (kind === 'patch' && side > 0) { g.fillStyle = '#111'; ell(x, ey, 34, 30); g.fill(); lw(7); P(); g.moveTo(x - 30, ey - 22); g.lineTo(x - 150, ey - 80); g.moveTo(x + 30, ey - 22); g.lineTo(x + 140, ey - 60); g.stroke(); }
      else if (kind === 'alien') { ell(x, ey, 26, 42, side * -0.5); g.fill(); shine(x + side * 6, ey - 16, 7); }
      if (kind === 'glasses') { lw(7); ell(x, ey, 40, 38); g.stroke(); if (side > 0) { P(); g.moveTo(cx - ex + 40, ey); g.lineTo(cx + ex - 40, ey); g.stroke(); } }
    };
    if (F.e === 'visor') {
      const gr = g.createLinearGradient(0, ey - 30, 0, ey + 30); gr.addColorStop(0, '#f472b6'); gr.addColorStop(1, '#7c3aed');
      g.fillStyle = gr; P(); g.roundRect(cx - 150, ey - 30, 300, 60, 30); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; P(); g.roundRect(cx - 120, ey - 20, 90, 12, 6); g.fill();
    } else { eye(F.e, cx - ex, -1); eye(F.e, cx + ex, 1); }
    // mouth
    const m = F.m; g.fillStyle = ink; lw(11);
    if (m === 'smile') { P(); g.arc(cx, my - 32, 58, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
    else if (m === 'small') { lw(9); P(); g.arc(cx, my - 18, 28, Math.PI * 0.25, Math.PI * 0.75); g.stroke(); }
    else if (m === 'open' || m === 'tongue' || m === 'fang') {
      if (m === 'open') { P(); g.moveTo(cx - 56, my - 14); g.quadraticCurveTo(cx, my - 10, cx + 56, my - 14); g.quadraticCurveTo(cx + 50, my + 56, cx, my + 58); g.quadraticCurveTo(cx - 50, my + 56, cx - 56, my - 14); g.fill(); g.fillStyle = '#e2566b'; ell(cx, my + 40, 28, 12); g.fill(); }
      else { P(); g.arc(cx, my - 32, 58, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
      if (m === 'tongue') { g.fillStyle = '#f472b6'; P(); g.roundRect(cx - 18, my + 10, 36, 40, 18); g.fill(); lw(5); g.stroke(); }
      if (m === 'fang') { g.fillStyle = '#fff'; [-1, 1].forEach(s => { P(); g.moveTo(cx + s * 34, my + 12); g.lineTo(cx + s * 22, my + 12); g.lineTo(cx + s * 28, my + 36); g.closePath(); g.fill(); }); }
    }
    else if (m === 'o') { lw(10); ell(cx, my + 8, 20, 26); g.stroke(); }
    else if (m === 'flat') { P(); g.moveTo(cx - 36, my + 6); g.lineTo(cx + 36, my + 6); g.stroke(); }
    else if (m === 'frown') { P(); g.arc(cx, my + 50, 46, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); }
    else if (m === 'smirk') { P(); g.moveTo(cx - 40, my + 6); g.quadraticCurveTo(cx + 10, my + 18, cx + 48, my - 12); g.stroke(); }
    else if (m === 'wave') { lw(9); P(); g.moveTo(cx - 44, my + 6); for (let i = 1; i <= 6; i++) g.lineTo(cx - 44 + i * 14.6, my + (i % 2 ? -6 : 6)); g.stroke(); }
    else if (m === 'cat') { lw(9); P(); g.arc(cx - 16, my, 16, 0, Math.PI); g.arc(cx + 16, my, 16, 0, Math.PI); g.stroke(); }
    else if (m === 'teeth' || m === 'grill') {
      g.fillStyle = m === 'grill' ? '#cbd5e1' : '#fff'; P(); g.roundRect(cx - 46, my - 8, 92, 34, 12); g.fill(); lw(7); g.stroke();
      lw(4); P(); if (m === 'grill') { for (let i = 1; i < 5; i++) { g.moveTo(cx - 46 + i * 18.4, my - 8); g.lineTo(cx - 46 + i * 18.4, my + 26); } } g.moveTo(cx - 46, my + 9); g.lineTo(cx + 46, my + 9); g.stroke();
    }
    else if (m === 'kiss') { g.fillStyle = '#e11d48'; ell(cx - 6, my, 14, 10, -0.3); g.fill(); ell(cx - 6, my + 18, 14, 10, 0.3); g.fill(); }
    // extras
    const x = F.x;
    if (x === 'blush') { g.fillStyle = 'rgba(244,114,142,.5)'; [-1, 1].forEach(s => { ell(cx + s * 128, 172, 38, 20); g.fill(); }); }
    if (x === 'zzz') { g.fillStyle = '#6366f1'; g.font = '700 40px sans-serif'; g.fillText('z', cx + 120, 70); g.font = '700 28px sans-serif'; g.fillText('z', cx + 160, 44); }
    if (x === 'tear') { g.fillStyle = '#38bdf8'; [-1, 1].forEach(s => { P(); g.moveTo(cx + s * ex, ey + 30); g.quadraticCurveTo(cx + s * ex + 14, ey + 56, cx + s * ex, ey + 62); g.quadraticCurveTo(cx + s * ex - 14, ey + 56, cx + s * ex, ey + 30); g.fill(); }); }
    if (x === 'brows') { lw(12); [-1, 1].forEach(s => { P(); g.moveTo(cx + s * 100, ey - 54); g.lineTo(cx + s * 34, ey - 36); g.stroke(); }); }
    if (x === 'whisk') { lw(5); [-1, 1].forEach(s => [-10, 4, 18].forEach(dy => { P(); g.moveTo(cx + s * 90, my - 10 + dy * 0.6); g.lineTo(cx + s * 160, my - 18 + dy); g.stroke(); })); }
    if (x === 'freck') { g.fillStyle = 'rgba(120,63,30,.55)'; [[-130, 160], [-112, 176], [-146, 178], [130, 160], [112, 176], [146, 178]].forEach(([dx, y]) => { ell(cx + dx, y, 5, 5); g.fill(); }); }
    if (x === 'sweat') { g.fillStyle = '#38bdf8'; P(); g.moveTo(cx + 150, 40); g.quadraticCurveTo(cx + 170, 76, cx + 150, 84); g.quadraticCurveTo(cx + 130, 76, cx + 150, 40); g.fill(); }
    if (x === 'stitch') { lw(5); P(); g.moveTo(cx - 150, 70); g.lineTo(cx - 90, 100); for (let i = 0; i < 4; i++) { const px = cx - 145 + i * 16, py = 72 + i * 8; g.moveTo(px - 6, py + 10); g.lineTo(px + 6, py - 10); } g.stroke(); }
    if (x === 'stache' || x === 'beard') {
      g.fillStyle = hairColor || '#3b2416';
      if (x === 'beard') { P(); g.moveTo(cx - 170, 120); g.quadraticCurveTo(cx - 160, 296, cx, 298); g.quadraticCurveTo(cx + 160, 296, cx + 170, 120); g.lineTo(cx + 120, 150); g.quadraticCurveTo(cx, 236, cx - 120, 150); g.closePath(); g.fill(); }
      P(); g.moveTo(cx, my - 22); g.bezierCurveTo(cx - 30, my - 40, cx - 90, my - 20, cx - 92, my + 4); g.bezierCurveTo(cx - 60, my - 4, cx - 20, my - 4, cx, my - 10); g.bezierCurveTo(cx + 20, my - 4, cx + 60, my - 4, cx + 92, my + 4); g.bezierCurveTo(cx + 90, my - 20, cx + 30, my - 40, cx, my - 22); g.fill();
    }
  }
  function faceMat(face, skin, hairColor) {
    const F = FACES.find(f => f.id === face);
    if (F && F.e) return canvasTex(`face:${face}:${skin}:${F.x === 'beard' || F.x === 'stache' ? hairColor : ''}`, 520, 300, (g, W, H) => drawFace(g, W, H, F, skin, hairColor));
    return canvasTex(`face:${face}:${skin}`, 520, 300, (g, W, H) => {
      const ink = '#1d1a22', cx = W / 2, ey = 122, ex = 64;
      g.lineCap = 'round'; g.lineJoin = 'round';
      const eye = (x, y) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, 17, 27, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5, y - 10, 6, 0, Math.PI * 2); g.fill(); };
      const smile = (w = 58, y = 178, lw = 11) => { g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.arc(cx, y - w * 0.55, w, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); };
      if (face === 'cool') {
        g.fillStyle = '#111';
        [-1, 1].forEach(s => { g.beginPath(); g.roundRect(cx + s * ex - 46, ey - 30, 92, 54, 16); g.fill(); });
        g.fillRect(cx - 24, ey - 22, 48, 9);
        g.fillStyle = 'rgba(255,255,255,.55)'; [-1, 1].forEach(s => { g.beginPath(); g.roundRect(cx + s * ex - 32, ey - 22, 26, 9, 4); g.fill(); });
        g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.moveTo(cx - 44, 196); g.quadraticCurveTo(cx + 10, 214, cx + 52, 182); g.stroke();
        return;
      }
      if (face === 'wink') { eye(cx - ex, ey); g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.arc(cx + ex, ey + 10, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else eye(cx - ex, ey), eye(cx + ex, ey);
      if (face === 'smile' || face === 'wink') smile();
      if (face === 'grin') {
        g.fillStyle = ink; g.beginPath(); g.moveTo(cx - 66, 168); g.quadraticCurveTo(cx, 168, cx + 66, 168); g.quadraticCurveTo(cx + 60, 246, cx, 248); g.quadraticCurveTo(cx - 60, 246, cx - 66, 168); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx - 52, 170, 104, 20, 6); g.fill();
        g.fillStyle = '#e2566b'; g.beginPath(); g.ellipse(cx, 232, 30, 12, 0, 0, Math.PI * 2); g.fill();
      }
      if (face === 'shy') {
        g.fillStyle = 'rgba(244, 114, 142, .45)'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * 128, 172, 38, 20, 0, 0, Math.PI * 2); g.fill(); });
        smile(30, 186, 9);
      }
      if (face === 'fierce') {
        g.strokeStyle = ink; g.lineWidth = 12;
        [-1, 1].forEach(s => { g.beginPath(); g.moveTo(cx + s * 104, ey - 56); g.lineTo(cx + s * 32, ey - 36); g.stroke(); });
        g.beginPath(); g.moveTo(cx - 40, 204); g.quadraticCurveTo(cx, 192, cx + 40, 204); g.stroke();
      }
    });
  }
  function shirtMat(a) {
    const key = `shirt:${a.shirt}:${a.shirtColor}:${a.accent}:${a.skin}`;
    return canvasTex(key, 256, 256, (g, W, H) => {
      const dark = shade(a.shirtColor, -0.28);
      g.lineCap = 'round';
      const SP = SHIRTS.find(s => s.id === a.shirt);
      if (SP && SP.pat) { shirtPattern(g, W, H, SP.pat, a, dark); return; }
      if (a.shirt === 'tee') {
        g.fillStyle = dark; g.beginPath(); g.ellipse(W / 2, 0, 46, 30, 0, 0, Math.PI); g.fill();
        g.fillStyle = a.skin; g.beginPath(); g.ellipse(W / 2, 0, 36, 22, 0, 0, Math.PI); g.fill();
        g.fillStyle = a.accent; g.beginPath(); g.moveTo(138, 70); g.lineTo(104, 132); g.lineTo(128, 132); g.lineTo(116, 182); g.lineTo(156, 114); g.lineTo(132, 114); g.lineTo(146, 70); g.closePath(); g.fill();
      } else if (a.shirt === 'hoodie') {
        g.strokeStyle = dark; g.lineWidth = 22; g.beginPath(); g.ellipse(W / 2, -4, 62, 46, 0, 0, Math.PI); g.stroke();
        g.strokeStyle = a.accent; g.lineWidth = 6; g.beginPath(); g.moveTo(112, 40); g.lineTo(108, 104); g.moveTo(144, 40); g.lineTo(148, 104); g.stroke();
        g.fillStyle = dark; g.beginPath(); g.moveTo(62, 256); g.lineTo(80, 168); g.lineTo(176, 168); g.lineTo(194, 256); g.closePath(); g.fill();
      } else if (a.shirt === 'jacket') {
        g.fillStyle = a.accent;
        g.beginPath(); g.moveTo(92, 0); g.lineTo(164, 0); g.lineTo(134, 92); g.lineTo(172, 256); g.lineTo(84, 256); g.lineTo(122, 92); g.closePath(); g.fill();
        g.fillStyle = dark; g.beginPath(); g.moveTo(92, 0); g.lineTo(122, 92); g.lineTo(98, 60); g.lineTo(76, 0); g.fill();
        g.beginPath(); g.moveTo(164, 0); g.lineTo(134, 92); g.lineTo(158, 60); g.lineTo(180, 0); g.fill();
        g.strokeStyle = shade(a.accent, -0.35); g.lineWidth = 5; g.beginPath(); g.arc(W / 2, 140, 22, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(118, 132); g.lineTo(138, 148); g.moveTo(138, 132); g.lineTo(118, 148); g.stroke();
      } else if (a.shirt === 'stripes') {
        g.fillStyle = a.accent; for (let y = 34; y < H; y += 52) g.fillRect(0, y, W, 20);
        g.fillStyle = dark; g.beginPath(); g.ellipse(W / 2, 0, 44, 26, 0, 0, Math.PI); g.fill();
      } else if (a.shirt === 'jersey') {
        g.fillStyle = a.accent; g.beginPath(); g.moveTo(88, 0); g.lineTo(128, 56); g.lineTo(168, 0); g.fill();
        g.fillStyle = a.shirtColor; g.beginPath(); g.moveTo(100, 0); g.lineTo(128, 40); g.lineTo(156, 0); g.fill();
        g.fillStyle = a.accent; g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H);
        g.font = '900 118px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 10; g.strokeStyle = dark; g.strokeText('7', W / 2, 150); g.fillText('7', W / 2, 150);
      } else if (a.shirt === 'tank') {
        g.fillStyle = a.skin; g.beginPath(); g.ellipse(W / 2, 0, 58, 54, 0, 0, Math.PI); g.fill();
        g.strokeStyle = a.accent; g.lineWidth = 8; g.beginPath(); g.ellipse(W / 2, 0, 62, 58, 0, 0, Math.PI); g.stroke();
      }
    });
  }

  /* ---------------- printed patterns for the newer shirts and pants ---------------- */
  const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  function starPath(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); }
  function heartPath(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.45); g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.9); g.closePath(); }
  function camo(g, W, H, base, seed) {
    const r = seeded(seed), cols = [shade(base, -0.35), shade(base, 0.25), shade(base, -0.6)];
    for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 3]; g.beginPath(); g.ellipse(r() * W, r() * H, 12 + r() * 26, 8 + r() * 16, r() * 3, 0, Math.PI * 2); g.fill(); }
  }
  function shirtPattern(g, W, H, pat, a, dark) {
    const ac = a.accent, cx = W / 2, P = () => g.beginPath();
    const collar = () => { g.fillStyle = dark; P(); g.ellipse(cx, 0, 46, 30, 0, 0, Math.PI); g.fill(); g.fillStyle = a.skin; P(); g.ellipse(cx, 0, 36, 22, 0, 0, Math.PI); g.fill(); };
    const text = (t, size, y, fill = ac, stroke = dark) => { g.font = `900 ${size}px "Segoe UI", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = stroke; g.strokeText(t, cx, y); g.fillStyle = fill; g.fillText(t, cx, y); };
    const vee = (depth = 70, col = a.skin) => { g.fillStyle = col; P(); g.moveTo(cx - 40, 0); g.lineTo(cx, depth); g.lineTo(cx + 40, 0); g.fill(); };
    switch (pat) {
      case 'plain': collar(); break;
      case 'vneck': g.fillStyle = dark; P(); g.moveTo(cx - 48, 0); g.lineTo(cx, 82); g.lineTo(cx + 48, 0); g.fill(); vee(66); break;
      case 'polka': g.fillStyle = ac; for (let y = 20; y < H; y += 48) for (let x = (y / 48) % 2 ? 0 : 24; x < W + 24; x += 48) { P(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); } collar(); break;
      case 'check': g.fillStyle = ac; g.globalAlpha = 0.5; for (let y = 0; y < H; y += 32) for (let x = (y / 32) % 2 ? 0 : 32; x < W; x += 64) g.fillRect(x, y, 32, 32); g.globalAlpha = 1; collar(); break;
      case 'plaid': g.globalAlpha = 0.45; g.fillStyle = ac; for (let i = 0; i < W; i += 64) { g.fillRect(i, 0, 22, H); g.fillRect(0, i, W, 22); } g.fillStyle = dark; for (let i = 30; i < W; i += 64) { g.fillRect(i, 0, 6, H); g.fillRect(0, i, W, 6); } g.globalAlpha = 1; g.fillStyle = dark; g.fillRect(cx - 4, 0, 8, H); break;
      case 'camo': camo(g, W, H, a.shirtColor, 7); collar(); break;
      case 'heart': collar(); g.fillStyle = ac; heartPath(g, cx, 140, 52); g.fill(); g.lineWidth = 6; g.strokeStyle = dark; g.stroke(); break;
      case 'star': collar(); g.fillStyle = ac; starPath(g, cx, 140, 70); g.fill(); g.lineWidth = 6; g.strokeStyle = dark; g.stroke(); break;
      case 'flame': collar(); ['#ef4444', '#f97316', '#facc15'].forEach((c, n) => { g.fillStyle = c; P(); g.moveTo(0, H); for (let x = 0; x <= W; x += 32) { const h = 150 - n * 40 + ((x / 32) % 2 ? 40 : 0); g.quadraticCurveTo(x + 16, H - h, x + 32, H - h * 0.4); } g.lineTo(W, H); g.fill(); }); break;
      case 'bolt': collar(); g.fillStyle = ac; P(); g.moveTo(146, 50); g.lineTo(92, 140); g.lineTo(126, 140); g.lineTo(106, 220); g.lineTo(170, 116); g.lineTo(134, 116); g.lineTo(156, 50); g.closePath(); g.fill(); g.strokeStyle = dark; g.lineWidth = 5; g.stroke(); break;
      case 'tie': g.fillStyle = '#f8fafc'; P(); g.moveTo(cx - 44, 0); g.lineTo(cx, 46); g.lineTo(cx + 44, 0); g.fill(); g.fillStyle = ac; P(); g.moveTo(cx - 12, 30); g.lineTo(cx + 12, 30); g.lineTo(cx + 20, 190); g.lineTo(cx, 214); g.lineTo(cx - 20, 190); g.closePath(); g.fill(); g.fillRect(cx - 14, 20, 28, 18); break;
      case 'suit': case 'tux':
        g.fillStyle = '#f8fafc'; P(); g.moveTo(cx - 50, 0); g.lineTo(cx, 150); g.lineTo(cx + 50, 0); g.fill();
        g.fillStyle = pat === 'tux' ? '#0b0f19' : dark; [-1, 1].forEach(s => { P(); g.moveTo(cx + s * 50, 0); g.lineTo(cx + s * 4, 150); g.lineTo(cx + s * 70, 70); g.lineTo(cx + s * 76, 0); g.fill(); });
        if (pat === 'suit') { g.fillStyle = ac; P(); g.moveTo(cx - 10, 26); g.lineTo(cx + 10, 26); g.lineTo(cx + 16, 130); g.lineTo(cx, 146); g.lineTo(cx - 16, 130); g.closePath(); g.fill(); }
        else { g.fillStyle = '#0b0f19'; P(); g.moveTo(cx, 34); g.lineTo(cx - 30, 20); g.lineTo(cx - 30, 50); g.closePath(); g.moveTo(cx, 34); g.lineTo(cx + 30, 20); g.lineTo(cx + 30, 50); g.closePath(); g.fill(); }
        g.fillStyle = '#e5e7eb'; [170, 210].forEach(y => { P(); g.arc(cx, y, 6, 0, Math.PI * 2); g.fill(); }); break;
      case 'zip': g.fillStyle = dark; P(); g.ellipse(cx, 0, 60, 26, 0, 0, Math.PI); g.fill(); g.strokeStyle = ac; g.lineWidth = 6; P(); g.moveTo(cx, 0); g.lineTo(cx, H); g.stroke(); g.fillStyle = '#d1d5db'; g.fillRect(cx - 6, 30, 12, 22); break;
      case 'pocket': collar(); g.fillStyle = ac; P(); g.roundRect(150, 70, 46, 50, 6); g.fill(); g.fillStyle = dark; g.fillRect(150, 70, 46, 10); break;
      case 'raglan': case 'baseball': g.fillStyle = ac; P(); g.moveTo(0, 0); g.lineTo(80, 0); g.lineTo(0, 90); g.fill(); P(); g.moveTo(W, 0); g.lineTo(W - 80, 0); g.lineTo(W, 90); g.fill(); collar(); if (pat === 'baseball') { g.font = 'italic 900 64px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillStyle = ac; g.fillText('Aces', cx, 150); } break;
      case 'split': g.fillStyle = ac; g.fillRect(cx, 0, cx, H); collar(); break;
      case 'gradient': { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, ac); g.fillStyle = gr; g.fillRect(0, 0, W, H); collar(); break; }
      case 'tiedye': ['#ef4444', '#f97316', '#facc15', '#22c55e', '#0ea5e9', '#a855f7'].forEach((c, n) => { g.strokeStyle = c; g.globalAlpha = 0.6; g.lineWidth = 26; P(); g.arc(cx, 140, 20 + n * 30, 0, Math.PI * 2); g.stroke(); }); g.globalAlpha = 1; collar(); break;
      case 'galaxy': case 'moon': {
        const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(0.5, pat === 'moon' ? '#1e3a8a' : '#6d28d9'); gr.addColorStop(1, '#0b0f19'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const r = seeded(3); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { P(); g.arc(r() * W, r() * H, r() * 2.4 + 0.5, 0, Math.PI * 2); g.fill(); }
        if (pat === 'moon') { g.fillStyle = '#fde68a'; P(); g.arc(cx, 130, 48, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1e3a8a'; P(); g.arc(cx + 24, 116, 44, 0, Math.PI * 2); g.fill(); }
        collar(); break;
      }
      case 'paws': g.fillStyle = ac; [[60, 70], [180, 110], [80, 190], [190, 220]].forEach(([x, y]) => { P(); g.ellipse(x, y, 16, 13, 0, 0, Math.PI * 2); g.fill(); [[-16, -18], [-5, -26], [7, -26], [17, -17]].forEach(([dx, dy]) => { P(); g.arc(x + dx, y + dy, 6, 0, Math.PI * 2); g.fill(); }); }); collar(); break;
      case 'argyle': for (let y = -32; y < H + 32; y += 64) for (let x = 0; x <= W; x += 64) { g.fillStyle = ((x + y) / 64) % 2 ? ac : dark; P(); g.moveTo(x, y); g.lineTo(x + 32, y + 32); g.lineTo(x, y + 64); g.lineTo(x - 32, y + 32); g.closePath(); g.fill(); } collar(); break;
      case 'zigzag': case 'chevron': g.strokeStyle = ac; g.lineWidth = pat === 'chevron' ? 22 : 12; for (let y = 40; y < H; y += pat === 'chevron' ? 70 : 46) { P(); for (let x = 0; x <= W; x += 32) g.lineTo(x, y + ((x / 32) % 2 ? -14 : 14) * (pat === 'chevron' ? 0 : 1) + (pat === 'chevron' ? -Math.abs(x - cx) * 0.3 : 0)); g.stroke(); } collar(); break;
      case 'sailor': g.fillStyle = ac; P(); g.moveTo(cx - 90, 0); g.lineTo(cx, 110); g.lineTo(cx + 90, 0); g.fill(); g.fillStyle = a.shirtColor; P(); g.moveTo(cx - 60, 0); g.lineTo(cx, 76); g.lineTo(cx + 60, 0); g.fill(); g.fillStyle = '#ef4444'; P(); g.moveTo(cx, 112); g.lineTo(cx - 28, 96); g.lineTo(cx - 24, 132); g.closePath(); g.moveTo(cx, 112); g.lineTo(cx + 28, 96); g.lineTo(cx + 24, 132); g.closePath(); g.fill(); break;
      case 'overall': g.fillStyle = a.pantsColor; P(); g.roundRect(56, 110, 144, 146, 10); g.fill(); g.fillRect(56, 0, 26, 120); g.fillRect(W - 82, 0, 26, 120); g.fillStyle = '#facc15'; [70, W - 70].forEach(x => { P(); g.arc(x, 118, 8, 0, Math.PI * 2); g.fill(); }); g.fillStyle = shade(a.pantsColor, -0.25); g.fillRect(100, 150, 56, 40); break;
      case 'knit': collar(); g.strokeStyle = dark; g.lineWidth = 4; for (let y = 20; y < H; y += 14) { P(); for (let x = 0; x <= W; x += 14) g.lineTo(x, y + ((x / 14) % 2 ? 5 : 0)); g.stroke(); } g.fillStyle = ac; g.fillRect(0, 110, W, 34); g.fillStyle = '#fff'; for (let x = 12; x < W; x += 32) { starPath(g, x, 127, 11); g.fill(); } break;
      case 'smile': collar(); g.fillStyle = '#facc15'; P(); g.arc(cx, 140, 56, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; [-1, 1].forEach(s => { P(); g.ellipse(cx + s * 20, 124, 7, 12, 0, 0, Math.PI * 2); g.fill(); }); g.strokeStyle = '#111'; g.lineWidth = 7; P(); g.arc(cx, 140, 32, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); break;
      case 'gd': collar(); text('GD', 104, 140); break;
      case 'pulse': collar(); g.strokeStyle = ac; g.lineWidth = 9; P(); g.moveTo(0, 140); g.lineTo(80, 140); g.lineTo(100, 90); g.lineTo(124, 190); g.lineTo(146, 110); g.lineTo(160, 140); g.lineTo(W, 140); g.stroke(); break;
      case 'rainbow': collar(); ['#ef4444', '#f97316', '#facc15', '#22c55e', '#0ea5e9', '#7c3aed'].forEach((c, n) => { g.strokeStyle = c; g.lineWidth = 12; P(); g.arc(cx, 200, 96 - n * 12, Math.PI, 0); g.stroke(); }); break;
      case 'ringer': g.strokeStyle = ac; g.lineWidth = 12; P(); g.ellipse(cx, 0, 48, 32, 0, 0, Math.PI); g.stroke(); g.fillStyle = a.skin; P(); g.ellipse(cx, 0, 40, 25, 0, 0, Math.PI); g.fill(); g.fillStyle = ac; g.fillRect(0, H - 14, W, 14); break;
      case 'num23': g.fillStyle = ac; g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H); g.fillStyle = a.skin; P(); g.ellipse(cx, 0, 58, 54, 0, 0, Math.PI); g.fill(); text('23', 110, 150, ac); break;
      case 'varsity': collar(); text('A', 140, 140, ac, '#f8fafc'); break;
      case 'vstripes': collar(); g.fillStyle = ac; g.fillRect(70, 0, 18, H); g.fillRect(W - 88, 0, 18, H); break;
      case 'racing': collar(); for (let x = 0; x < W; x += 24) for (let r = 0; r < 3; r++) { g.fillStyle = (x / 24 + r) % 2 ? '#f8fafc' : '#0b0f19'; g.fillRect(x, 110 + r * 24, 24, 24); } break;
      case 'leaf': collar(); g.fillStyle = ac; P(); g.moveTo(cx, 60); g.quadraticCurveTo(cx + 80, 120, cx, 220); g.quadraticCurveTo(cx - 80, 120, cx, 60); g.fill(); g.strokeStyle = dark; g.lineWidth = 5; P(); g.moveTo(cx, 70); g.lineTo(cx, 230); g.stroke(); break;
      case 'music': collar(); g.fillStyle = ac; [[90, 150], [170, 120]].forEach(([x, y]) => { P(); g.ellipse(x, y, 18, 13, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(x + 12, y - 80, 7, 80); }); g.fillRect(102, 70, 87, 12); break;
      case 'crown': collar(); g.fillStyle = '#facc15'; P(); g.moveTo(70, 180); g.lineTo(70, 100); g.lineTo(100, 140); g.lineTo(128, 86); g.lineTo(156, 140); g.lineTo(186, 100); g.lineTo(186, 180); g.closePath(); g.fill(); g.strokeStyle = dark; g.lineWidth = 5; g.stroke(); break;
      case 'cloud': collar(); g.fillStyle = '#f8fafc'; [[80, 110], [170, 170]].forEach(([x, y]) => { [[0, 0, 26], [24, -10, 30], [50, 0, 24]].forEach(([dx, dy, r]) => { P(); g.arc(x + dx - 25, y + dy, r, 0, Math.PI * 2); g.fill(); }); }); break;
      case 'sun': g.fillStyle = a.skin; P(); g.ellipse(cx, 0, 58, 54, 0, 0, Math.PI); g.fill(); g.strokeStyle = '#facc15'; g.lineWidth = 8; for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; P(); g.moveTo(cx + Math.cos(an) * 50, 150 + Math.sin(an) * 50); g.lineTo(cx + Math.cos(an) * 74, 150 + Math.sin(an) * 74); g.stroke(); } g.fillStyle = '#facc15'; P(); g.arc(cx, 150, 38, 0, Math.PI * 2); g.fill(); break;
      case 'pixel': collar(); { const px = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], s = 18; px.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') { g.fillStyle = ac; g.fillRect(cx - 63 + x * s, 90 + y * s, s, s); } })); } break;
      default: collar();
    }
  }
  // pants cloth: a tiled texture in the pants colour
  const pmats = new Map();
  function pantsMat(pat, base, ac, skin) {
    if (!pat || pat === 'plain' || pat === 'pocket' || pat === 'cuff') return mat(base);
    const key = [pat, base, ac, skin].join(':'); if (pmats.has(key)) return pmats.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), dark = shade(base, -0.3);
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    const P = () => g.beginPath();
    if (pat === 'camo') camo(g, 128, 128, base, 11);
    else if (pat === 'plaid') { g.globalAlpha = 0.45; g.fillStyle = ac; g.fillRect(0, 20, 128, 18); g.fillRect(20, 0, 18, 128); g.fillRect(0, 84, 128, 18); g.fillRect(84, 0, 18, 128); g.fillStyle = dark; g.fillRect(0, 60, 128, 5); g.fillRect(60, 0, 5, 128); g.globalAlpha = 1; }
    else if (pat === 'stripe') { g.fillStyle = ac; g.fillRect(0, 0, 14, 128); g.fillRect(114, 0, 14, 128); }
    else if (pat === 'polka') { g.fillStyle = ac; [[24, 24], [88, 24], [56, 64], [24, 104], [88, 104]].forEach(([x, y]) => { P(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }); }
    else if (pat === 'star') { g.fillStyle = ac; [[32, 32], [96, 90]].forEach(([x, y]) => { starPath(g, x, y, 20); g.fill(); }); }
    else if (pat === 'galaxy') { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(0.5, '#6d28d9'); gr.addColorStop(1, '#0b0f19'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const r = seeded(5); g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { P(); g.arc(r() * 128, r() * 128, r() * 1.8 + 0.4, 0, Math.PI * 2); g.fill(); } }
    else if (pat === 'check') { g.fillStyle = ac; for (let y = 0; y < 128; y += 32) for (let x = (y / 32) % 2 ? 0 : 32; x < 128; x += 64) g.fillRect(x, y, 32, 32); }
    else if (pat === 'flame') { ['#ef4444', '#f97316', '#facc15'].forEach((col, n) => { g.fillStyle = col; P(); g.moveTo(0, 128); for (let x = 0; x <= 128; x += 32) { const h = 70 - n * 20 + ((x / 32) % 2 ? 20 : 0); g.quadraticCurveTo(x + 16, 128 - h, x + 32, 128 - h * 0.4); } g.lineTo(128, 128); g.fill(); }); }
    else if (pat === 'zigzag') { g.strokeStyle = ac; g.lineWidth = 8; for (let y = 16; y < 128; y += 32) { P(); for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + ((x / 16) % 2 ? -7 : 7)); g.stroke(); } }
    else if (pat === 'flower') { const cols = [ac, '#f8fafc', '#facc15']; [[30, 34], [94, 92], [96, 20]].forEach(([x, y], i) => { g.fillStyle = cols[i % 3]; for (let k = 0; k < 5; k++) { const an = k * Math.PI * 0.4; P(); g.ellipse(x + Math.cos(an) * 10, y + Math.sin(an) * 10, 9, 6, an, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#f97316'; P(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); }); }
    else if (pat === 'denim' || pat === 'ripped') { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let i = -128; i < 128; i += 6) { P(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); } g.strokeStyle = '#d4a017'; g.setLineDash([5, 4]); g.lineWidth = 2; P(); g.moveTo(8, 0); g.lineTo(8, 128); g.moveTo(120, 0); g.lineTo(120, 128); g.stroke(); g.setLineDash([]); if (pat === 'ripped') { g.fillStyle = skin; P(); g.ellipse(64, 70, 26, 9, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#f8fafc'; g.lineWidth = 2; for (let x = 40; x < 90; x += 6) { P(); g.moveTo(x, 62); g.lineTo(x + 2, 78); g.stroke(); } } }
    else if (pat === 'crease' || pat === 'pleat') { g.strokeStyle = dark; g.lineWidth = 3; (pat === 'crease' ? [64] : [16, 48, 80, 112]).forEach(x => { P(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const m = new T.MeshStandardMaterial({ map: t, roughness: 0.7 }); pmats.set(key, m); return m;
  }
  let _metal = new Map();
  const metal = (color, rough = 0.35) => { const k = color + rough; if (!_metal.has(k)) _metal.set(k, new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0.7 })); return _metal.get(k); };
  const glow = color => { const k = 'glow' + color; if (!_metal.has(k)) _metal.set(k, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.4 })); return _metal.get(k); };

  /* ---------------- hair made from parts (the newer hairstyles) ---------------- */
  function hairFromParts(a, parts, grp, m, shell, blob) {
    const ball = cached('ball', () => new T.SphereGeometry(1, 24, 16));
    const caps = (r, len) => cached(`caps${r},${len}`, () => new T.CapsuleGeometry(r, len, 6, 12));
    const add = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = mesh(g, m, x, y, z); o.rotation.set(rx, ry, rz); grp.add(o); return o; };
    parts.forEach(pp => {
      const [k, v] = Array.isArray(pp) ? pp : [pp];
      if (k === 'cap') { const e = v || 0.05; shell(0.2, e, false); shell(-0.36, e * 0.9, true); }
      else if (k === 'buzz') { shell(0.2, 0.022, false); shell(-0.36, 0.02, true); }
      else if (k === 'slick') { shell(0.12, 0.04, false); shell(-0.42, 0.04, true); blob(0.3, 1.6, 0.4, 1.4, 0, 0.5, -0.2, -0.3); }
      else if (k === 'fringe') { blob(0.34, 1.5, 0.62, 1, 0.12, 0.47, 0.4, 0.3, 0, -0.32); blob(0.3, 1.25, 0.55, 0.9, -0.36, 0.44, 0.32, 0.2, 0.4, 0.3); }
      else if (k === 'bangs') { for (let x = -0.42; x <= 0.43; x += 0.21) blob(0.15, 1, 1.15, 0.75, x, 0.37 - Math.abs(x) * 0.12, 0.52 - Math.abs(x) * 0.18); }
      else if (k === 'sidesweep') { blob(0.36, 1.7, 0.55, 1.1, -0.18, 0.5, 0.3, 0.25, 0, 0.45); blob(0.22, 1.3, 0.5, 1, 0.42, 0.42, 0.25, 0, -0.4, -0.3); }
      else if (k === 'quiff') { blob(0.3 * v, 1.3, 0.95, 1.45, 0, 0.6 + 0.06 * v, 0.28, -0.55); }
      else if (k === 'afro') { blob(v, 0.98, 0.8, 0.86, 0, 0.5 + (v - 0.9) * 0.4, -0.3 - (v - 0.9) * 0.5); blob(v * 0.55, 1, 1, 1, -0.6, 0.12, -0.2); blob(v * 0.55, 1, 1, 1, 0.6, 0.12, -0.2); }
      else if (k === 'mohawk') { for (let i = 0; i <= 7; i++) { const an = -0.7 + i * 0.3; blob(0.15, 0.5, 1.6, 1, 0, Math.cos(an) * 0.66 + 0.06, Math.sin(-an) * 0.66 - 0.05, an); } }
      else if (k === 'spikerow' || k === 'spikes') {
        const cone = cached('spike', () => new T.ConeGeometry(0.21, 0.66, 10)), n = k === 'spikes' ? 12 : 6;
        for (let i = 0; i < n; i++) {
          const an = k === 'spikes' ? (i / n) * Math.PI * 2 : -0.6 + i * 0.35, tilt = k === 'spikes' ? 0.75 : 0;
          const dir = k === 'spikes' ? new T.Vector3(Math.sin(an) * Math.sin(tilt), Math.cos(tilt), Math.cos(an) * Math.sin(tilt) - 0.2).normalize() : new T.Vector3(0, Math.cos(an), -Math.sin(an)).normalize();
          const s = new T.Mesh(cone, m); s.scale.setScalar(v); s.position.set(dir.x * 0.6, 0.12 + dir.y * 0.5, dir.z * 0.62); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); grp.add(s);
        }
      }
      else if (k === 'longback') { grp.add(mesh(rbox(1.34, 1.55, 0.36, 0.16), m, 0, -0.38, -0.44)); }
      else if (k === 'sides') { [-1, 1].forEach(s => grp.add(mesh(rbox(0.22, 1.05, 0.62, 0.1), m, s * 0.66, -0.18, -0.08))); }
      else if (k === 'waves') { [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) blob(0.2, 1, 1, 1, s * 0.62, -0.1 - i * 0.36, -0.3 + (i % 2) * 0.08); }); for (let i = 0; i < 3; i++) blob(0.24, 2.4, 1, 0.9, 0, -0.3 - i * 0.4, -0.58); }
      else if (k === 'bob') { grp.add(mesh(rbox(1.46, 0.95, 1.12, 0.32), m, 0, -0.1, -0.12)); }
      else if (k === 'mullet') { grp.add(mesh(rbox(1.0, 1.0, 0.34, 0.15), m, 0, -0.55, -0.5)); }
      else if (k === 'curls' || k === 'messy') {
        const r = seeded(k === 'curls' ? 9 : 21), n = k === 'curls' ? 26 : 14;
        for (let i = 0; i < n; i++) { const yaw = (r() - 0.5) * (k === 'curls' ? 5.2 : 3.4) + Math.PI, pit = 0.15 + r() * 1.1; const x = Math.sin(yaw) * Math.sin(pit) * 0.64, y = Math.cos(pit) * 0.62 + 0.05, z = Math.cos(yaw) * Math.sin(pit) * 0.64; if (z > 0.35 && y < 0.35) continue; blob(k === 'curls' ? 0.17 : 0.2, 1, k === 'messy' ? 0.7 : 1, 1, x, y, z, r(), r(), r()); }
      }
      else if (k === 'tail') {
        const t = v || 'back';
        if (t === 'high') { blob(0.13, 1, 1, 1, 0, 0.6, -0.52); add(caps(0.17, 0.8), 0, 0.1, -0.86, 0.5); }
        else if (t === 'side') { blob(0.13, 1, 1, 1, 0.6, 0.2, -0.3); add(caps(0.17, 0.7), 0.82, -0.3, -0.32, 0, 0, 0.25); }
        else if (t === 'long') { blob(0.13, 1, 1, 1, 0, 0.22, -0.68); add(caps(0.17, 1.4), 0, -0.62, -0.86, 0.18); }
        else { blob(0.11, 1, 1, 1, 0, 0.3, -0.64); add(caps(0.12, 0.4), 0, -0.05, -0.74, 0.3); }
      }
      else if (k === 'pigtails') { [-1, 1].forEach(s => { blob(0.12, 1, 1, 1, s * 0.66, 0.15, -0.15); add(caps(0.16, 0.75), s * 0.86, -0.35, -0.15, 0, 0, s * 0.3); }); }
      else if (k === 'twinbuns') { [-1, 1].forEach(s => blob(0.24, 1, 1, 1, s * 0.42, v || 0.5, -0.1)); }
      else if (k === 'bun') { blob(0.28, 1, 0.92, 1, 0, 0.72, -0.18); }
      else if (k === 'topknot') { blob(0.2, 1, 0.9, 1, 0, 0.84, -0.05); add(cached('band', () => new T.TorusGeometry(0.13, 0.04, 8, 16)), 0, 0.68, -0.04, Math.PI / 2); }
      else if (k === 'undertop') { blob(0.34, 1.7, 0.55, 1.5, 0, 0.55, 0.02); }
      else if (k === 'flattop') { grp.add(mesh(rbox(1.18, 0.42, 1.14, 0.08), m, 0, 0.66, -0.04)); }
      else if (k === 'emo') { blob(0.36, 1.6, 1.05, 0.55, 0.2, 0.24, 0.56, 0, 0, -0.55); }
      else if (k === 'braids' || k === 'backbraid') {
        const sides = k === 'braids' ? [-1, 1] : [0];
        sides.forEach(s => { for (let i = 0; i < 6; i++) blob(0.13, 1, 1.2, 1, s ? s * 0.6 : 0, (s ? -0.1 : 0.1) - i * 0.22, s ? 0.05 : -0.7 - i * 0.02); });
      }
      else if (k === 'locs') {
        for (let i = 0; i < 14; i++) { const an = Math.PI * 0.5 + (i / 13) * Math.PI; const x = Math.sin(an) * 0.62, z = Math.cos(an) * 0.6 - 0.05; add(caps(0.07, 0.6 * v), x, 0.15 - 0.3 * v, z, Math.cos(an) * -0.12, 0, Math.sin(an) * 0.12); }
      }
    });
  }

  /* ---------------- accessories ---------------- */
  function accessory(id, a, P) {
    // P: { head, torso, tw, td } groups to attach to; head coords: top at y 0.59, face toward +z
    const grp = new T.Group(), ac = a.accent;
    const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, s) => { const o = mesh(g, m, x, y, z); o.rotation.set(rx, ry, rz); if (s) o.scale.set(s[0], s[1], s[2]); grp.add(o); return o; };
    const cyl = (r1, r2, h, seg = 24) => cached(`cy${r1},${r2},${h},${seg}`, () => new T.CylinderGeometry(r1, r2, h, seg));
    const sph = cached('ball', () => new T.SphereGeometry(1, 24, 16));
    const tor = (r, t, arc = Math.PI * 2) => cached(`to${r},${t},${arc}`, () => new T.TorusGeometry(r, t, 10, 32, arc));
    const cone = (r, h, seg = 20) => cached(`co${r},${h},${seg}`, () => new T.ConeGeometry(r, h, seg));
    const shape = (key, pts, depth = 0.05) => cached('sh' + key, () => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }); });
    const black = mat('#111827', 0.4), white = mat('#f8fafc', 0.7), gold = metal('#facc15', 0.3);
    let on = 'head';
    switch (id) {
      /* hats */
      case 'tophat': add(cyl(0.48, 0.48, 0.75), black, 0, 0.98, 0); add(cyl(0.74, 0.74, 0.05, 32), black, 0, 0.62, 0); add(cyl(0.49, 0.49, 0.14), mat(ac), 0, 0.7, 0); break;
      case 'cowboy': { const br = add(cyl(1.02, 1.02, 0.05, 32), mat('#92400e'), 0, 0.56, 0); br.scale.z = 0.9; add(cyl(0.44, 0.5, 0.5), mat('#92400e'), 0, 0.82, -0.02); add(cyl(0.505, 0.505, 0.1), mat('#451a03'), 0, 0.64, -0.02); break; }
      case 'beanie': add(cached('beanie', () => new T.SphereGeometry(0.7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mat(ac, 0.9), 0, 0.12, -0.02); add(tor(0.66, 0.1), mat(shade(ac, -0.25), 0.9), 0, 0.16, -0.02, Math.PI / 2); add(sph, mat('#f8fafc', 0.95), 0, 0.86, -0.02, 0, 0, 0, [0.16, 0.16, 0.16]); break;
      case 'crown': add(cached('crown', () => new T.CylinderGeometry(0.5, 0.46, 0.32, 24, 1, true)), gold, 0, 0.7, 0); for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; add(cone(0.09, 0.24, 8), gold, Math.sin(an) * 0.48, 0.97, Math.cos(an) * 0.48); add(sph, glow(['#ef4444', '#22c55e', '#3b82f6'][i % 3]), Math.sin(an) * 0.5, 0.72, Math.cos(an) * 0.5, 0, 0, 0, [0.06, 0.06, 0.06]); } break;
      case 'party': add(cone(0.34, 0.85), mat(ac), 0, 1.02, 0.02, -0.08); add(sph, mat('#facc15'), 0, 1.47, -0.02, 0, 0, 0, [0.1, 0.1, 0.1]); break;
      case 'wizard': add(cyl(0.95, 0.95, 0.05, 32), mat('#4c1d95'), 0, 0.58, 0); add(cone(0.6, 1.5), mat('#4c1d95'), 0, 1.32, -0.1, -0.18); add(sph, glow('#facc15'), 0.25, 1.0, 0.42, 0, 0, 0, [0.07, 0.07, 0.07]); break;
      case 'headphones': add(tor(0.7, 0.06, Math.PI), black, 0, 0.1, 0); [-1, 1].forEach(s => { add(cyl(0.24, 0.24, 0.18), mat(ac), s * 0.68, 0.0, 0, 0, 0, Math.PI / 2); }); break;
      case 'halo': add(tor(0.45, 0.05), glow('#fde68a'), 0, 1.02, 0, Math.PI / 2); break;
      case 'bunny': [-1, 1].forEach(s => { add(cached('ear', () => new T.CapsuleGeometry(0.13, 0.7, 6, 12)), white, s * 0.24, 1.05, -0.05, 0, 0, s * -0.15, [1, 1, 0.55]); add(cached('ear2', () => new T.CapsuleGeometry(0.07, 0.5, 6, 12)), mat('#f9a8d4'), s * 0.24, 1.05, 0.02, 0, 0, s * -0.15, [1, 1, 0.4]); }); break;
      case 'catears': [-1, 1].forEach(s => { add(cone(0.2, 0.36, 4), mat(a.hairColor), s * 0.38, 0.72, 0.02, 0, Math.PI / 4, s * -0.35); }); break;
      case 'horns': [-1, 1].forEach(s => { add(cone(0.11, 0.42, 12), mat('#b91c1c', 0.4), s * 0.36, 0.72, 0.1, 0.2, 0, s * -0.5); }); break;
      case 'viking': add(cached('helm', () => new T.SphereGeometry(0.68, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), metal('#9ca3af'), 0, 0.1, 0); add(tor(0.67, 0.05), gold, 0, 0.14, 0, Math.PI / 2); [-1, 1].forEach(s => add(cone(0.12, 0.6, 12), white, s * 0.8, 0.5, 0, 0, 0, s * -1.0)); break;
      case 'flowers': for (let i = 0; i < 11; i++) { const an = Math.PI + (i / 10 - 0.5) * Math.PI * 1.9; add(sph, mat(['#f472b6', '#facc15', '#f8fafc', '#a78bfa'][i % 4]), Math.sin(an) * 0.62, 0.42, Math.cos(an) * 0.62, 0, 0, 0, [0.12, 0.12, 0.12]); } break;
      case 'chef': add(cyl(0.48, 0.48, 0.45), white, 0, 0.8, 0); add(sph, white, 0, 1.12, 0, 0, 0, 0, [0.62, 0.36, 0.62]); break;
      case 'propeller': add(cached('beanie', () => new T.SphereGeometry(0.7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mat(ac), 0, 0.12, -0.02); add(cyl(0.03, 0.03, 0.25), black, 0, 0.92, 0); { const b = add(rbox(1.1, 0.03, 0.16, 0.02), mat('#ef4444'), 0, 1.05, 0); b.name = 'prop'; } break;
      /* face */
      case 'roundglasses': [-1, 1].forEach(s => add(tor(0.17, 0.025), black, s * 0.23, 0.02, 0.62)); add(rbox(0.12, 0.03, 0.03, 0.01), black, 0, 0.04, 0.63); break;
      case 'shades': add(rbox(0.98, 0.22, 0.06, 0.05), black, 0, 0.03, 0.62); [-1, 1].forEach(s => add(rbox(0.04, 0.05, 0.7, 0.02), black, s * 0.5, 0.06, 0.28)); break;
      case 'starglasses': { const pts = []; for (let i = 0; i < 10; i++) { const an = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.09 : 0.21; pts.push([Math.cos(an) * r, Math.sin(an) * r]); } [-1, 1].forEach(s => add(shape('star', pts, 0.04), mat('#f472b6'), s * 0.24, 0.03, 0.6)); break; }
      case 'monocle': add(tor(0.17, 0.03), gold, 0.23, 0.02, 0.63); add(cyl(0.008, 0.008, 0.6), gold, 0.38, -0.27, 0.6, 0, 0, 0.3); break;
      case 'eyepatch': add(cyl(0.17, 0.17, 0.04), black, 0.23, 0.04, 0.62, Math.PI / 2); add(tor(0.64, 0.02), black, 0, 0.16, 0, Math.PI / 2 - 0.2); break;
      case 'visor': add(cached('visor', () => new T.CylinderGeometry(0.66, 0.66, 0.2, 32, 1, true, -1.0, 2.0)), new T.MeshStandardMaterial({ color: '#22d3ee', emissive: '#0891b2', emissiveIntensity: 0.8, transparent: true, opacity: 0.85, roughness: 0.2, side: T.DoubleSide }), 0, 0.04, 0); break;
      case 'heromask': add(cached('mask', () => new T.CylinderGeometry(HEAD_R + 0.012, HEAD_R + 0.012, 0.3, 32, 1, true, -0.95, 1.9)), canvasTex('mask', 256, 64, (g, W, H) => { g.fillStyle = '#111827'; g.beginPath(); g.roundRect(4, 6, W - 8, H - 12, 24); g.fill(); g.globalCompositeOperation = 'destination-out'; [-1, 1].forEach(s => { g.beginPath(); g.ellipse(W / 2 + s * 46, H / 2, 22, 15, 0, 0, Math.PI * 2); g.fill(); }); }), 0, 0.04, 0); break;
      case 'fakestache': [-1, 1].forEach(s => add(sph, mat('#3b2416', 0.8), s * 0.13, -0.17, 0.6, 0, 0, s * 0.35, [0.16, 0.06, 0.06])); break;
      /* neck */
      case 'scarf': on = 'torso'; add(tor(0.58, 0.16), mat(ac, 0.95), 0, 1.02, 0, Math.PI / 2, 0, 0, [1, (P.td + 0.3) / 1.16, 1]); add(rbox(0.32, 0.9, 0.12, 0.06), mat(ac, 0.95), -0.3, 0.55, P.td / 2 + 0.1); break;
      case 'bowtie': on = 'torso'; [-1, 1].forEach(s => add(cone(0.14, 0.26, 4), mat('#dc2626'), s * 0.13, 0.86, P.td / 2 + 0.06, 0, 0, s * Math.PI / 2)); add(sph, mat('#991b1b'), 0, 0.86, P.td / 2 + 0.07, 0, 0, 0, [0.06, 0.06, 0.05]); break;
      case 'goldchain': on = 'torso'; add(tor(0.42, 0.035), gold, 0, 0.72, P.td / 2 - 0.12, -1.25); add(cyl(0.1, 0.1, 0.04), gold, 0, 0.36, P.td / 2 + 0.04, Math.PI / 2); break;
      case 'medal': on = 'torso'; [-1, 1].forEach(s => add(rbox(0.1, 0.6, 0.02, 0.01), mat('#2563eb'), s * 0.12, 0.62, P.td / 2 + 0.02, 0, 0, s * 0.35)); add(cyl(0.16, 0.16, 0.05), gold, 0, 0.26, P.td / 2 + 0.05, Math.PI / 2); break;
      case 'bandana': on = 'torso'; add(cone(0.5, 0.6, 3), mat('#dc2626', 0.9), 0, 0.68, P.td / 2 + 0.03, Math.PI, 0, 0, [1, 1, 0.12]); break;
      /* back */
      case 'angelwings': on = 'torso'; [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) add(sph, white, s * (0.5 + i * 0.28), 0.5 - i * 0.18, -P.td / 2 - 0.25, 0, s * 0.4, s * (0.6 + i * 0.12), [0.32, 0.12 + i * 0.02, 0.05]); }); break;
      case 'batwings': on = 'torso'; [-1, 1].forEach(s => add(shape('bat', [[0, 0], [1.1, 0.6], [1.5, 0.1], [1.25, -0.2], [1.0, 0], [0.75, -0.35], [0.5, -0.1], [0.25, -0.4]], 0.04), mat('#4c1d95', 0.6), s * 0.3, 0.45, -P.td / 2 - 0.12, 0, s > 0 ? 0 : Math.PI, 0)); break;
      case 'cape': on = 'torso'; { const c = add(rbox(P.tw + 0.2, 3.1, 0.06, 0.03), mat('#dc2626', 0.8), 0, -0.5, -P.td / 2 - 0.12); c.rotation.x = 0.1; } break;
      case 'backpack': on = 'torso'; add(rbox(1.3, 1.5, 0.55, 0.18), mat(ac, 0.8), 0, 0.05, -P.td / 2 - 0.28); add(rbox(0.9, 0.5, 0.2, 0.08), mat(shade(ac, -0.25), 0.8), 0, -0.3, -P.td / 2 - 0.62); break;
      case 'jetpack': on = 'torso'; [-1, 1].forEach(s => { add(cyl(0.26, 0.26, 1.3), metal('#cbd5e1'), s * 0.32, 0.1, -P.td / 2 - 0.3); add(cone(0.22, 0.5, 16), glow('#f97316'), s * 0.32, -0.85, -P.td / 2 - 0.3, Math.PI); }); break;
      case 'guitar': on = 'torso'; { const gg = new T.Group(); gg.position.set(0, 0, -P.td / 2 - 0.16); gg.rotation.z = 0.7; grp.add(gg); const b = mesh(sph, mat('#b45309', 0.4), 0, -0.5, 0); b.scale.set(0.5, 0.6, 0.12); gg.add(b); const b2 = mesh(sph, mat('#b45309', 0.4), 0, -0.05, 0); b2.scale.set(0.38, 0.4, 0.12); gg.add(b2); gg.add(mesh(rbox(0.12, 1.4, 0.06, 0.02), mat('#451a03'), 0, 0.9, 0)); } break;
      case 'sword': on = 'torso'; { const gg = new T.Group(); gg.position.set(0, 0.2, -P.td / 2 - 0.12); gg.rotation.z = -0.6; grp.add(gg); gg.add(mesh(rbox(0.16, 2.2, 0.04, 0.02), metal('#e5e7eb', 0.2), 0, 0, 0)); gg.add(mesh(rbox(0.6, 0.1, 0.1, 0.03), gold, 0, 1.15, 0)); gg.add(mesh(rbox(0.1, 0.45, 0.1, 0.03), mat('#451a03'), 0, 1.42, 0)); } break;
      /* waist */
      case 'belt': on = 'torso'; add(rbox(P.tw + 0.06, 0.18, P.td + 0.06, 0.05), mat('#451a03', 0.6), 0, -0.86, 0); add(rbox(0.22, 0.2, 0.04, 0.02), gold, 0, -0.86, P.td / 2 + 0.04); break;
      case 'fannypack': on = 'torso'; add(rbox(0.8, 0.36, 0.3, 0.12), mat(ac, 0.7), 0.1, -0.72, P.td / 2 + 0.15); add(rbox(P.tw + 0.04, 0.08, P.td + 0.04, 0.03), black, 0, -0.72, 0); break;
      case 'toolbelt': on = 'torso'; add(rbox(P.tw + 0.06, 0.18, P.td + 0.06, 0.05), mat('#92400e', 0.7), 0, -0.86, 0); [-0.6, 0.6].forEach(x => add(rbox(0.36, 0.4, 0.2, 0.06), mat('#b45309', 0.7), x, -0.98, P.td / 2 + 0.1)); add(rbox(0.08, 0.6, 0.08, 0.02), mat('#451a03'), 0.6, -1.0, P.td / 2 + 0.25); add(rbox(0.3, 0.12, 0.12, 0.03), metal('#9ca3af'), 0.6, -0.68, P.td / 2 + 0.25); break;
      /* shoulder */
      case 'parrot': on = 'torso'; { const x = P.tw / 2 - 0.35; add(sph, mat('#16a34a', 0.6), x, 1.35, 0, 0.3, 0, 0, [0.22, 0.32, 0.22]); add(sph, mat('#16a34a', 0.6), x, 1.72, 0.06, 0, 0, 0, [0.16, 0.16, 0.16]); add(cone(0.06, 0.16, 8), mat('#f59e0b'), x, 1.7, 0.24, Math.PI / 2); add(rbox(0.14, 0.4, 0.06, 0.03), mat('#dc2626'), x, 1.05, -0.2, 0.5); [-1, 1].forEach(s => add(sph, black, x + s * 0.08, 1.76, 0.17, 0, 0, 0, [0.03, 0.03, 0.03])); } break;
      case 'slime': on = 'torso'; { const x = P.tw / 2 - 0.4; add(sph, new T.MeshStandardMaterial({ color: '#4ade80', transparent: true, opacity: 0.8, roughness: 0.15 }), x, 1.22, 0, 0, 0, 0, [0.34, 0.24, 0.3]); [-1, 1].forEach(s => add(sph, black, x + s * 0.1, 1.3, 0.27, 0, 0, 0, [0.04, 0.05, 0.03])); } break;
      default: return null;
    }
    (on === 'head' ? P.head : P.torso).add(grp);
    return grp;
  }

  /* ---------------- build a character ---------------- */
  function hair(a) {
    const grp = new T.Group(), m = mat(a.hairColor, 0.82), id = a.hair;
    if (id === 'none') return grp;
    // shells that hug the head: a full one above the hairline and a back one that covers the back of the head
    const shell = (yb, e, back, mm = m) => grp.add(new T.Mesh(cached(`shell${yb},${e},${back}`, () => {
      const rr = 0.24, pts = [new T.Vector2(HEAD_R + e, yb)];
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(HEAD_R - rr + Math.cos(a) * (rr + e), HEAD_H / 2 - rr + Math.sin(a) * (rr + e))); }
      pts.push(new T.Vector2(0, HEAD_H / 2 + e));
      return back ? new T.LatheGeometry(pts, 32, Math.PI * 0.6, Math.PI * 0.8) : new T.LatheGeometry(pts, 48);
    }), mm));
    const cap = (e = 0.05) => { shell(0.2, e, false); shell(-0.36, e * 0.9, true); };
    m.side = T.DoubleSide;
    const blob = (r, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = mesh(cached('ball', () => new T.SphereGeometry(1, 24, 16)), m, x, y, z); o.scale.set(r * sx, r * sy, r * sz); o.rotation.set(rx, ry, rz); grp.add(o); return o; };
    const HS = HAIRS.find(h => h.id === id);
    if (HS && HS.parts) { hairFromParts(a, HS.parts, grp, m, shell, blob); return grp; }
    if (id === 'cap') {
      const hat = mat(a.hairColor, 0.7);
      shell(0.16, 0.07, false, hat); shell(-0.2, 0.05, true, mat(shade(a.hairColor, -0.5), 0.85));
      const brim = mesh(rbox(1.04, 0.07, 0.62, 0.03), hat, 0, 0.2, 0.62); brim.rotation.x = 0.12; grp.add(brim);
      grp.add(mesh(cached('btn', () => new T.SphereGeometry(0.07, 12, 8)), hat, 0, 0.67, 0));
      return grp;
    }
    if (id === 'buzz') { cap(0.022); return grp; }
    cap();
    if (id === 'swoop') {
      blob(0.34, 1.5, 0.62, 1, 0.12, 0.47, 0.4, 0.3, 0, -0.32);
      blob(0.3, 1.25, 0.55, 0.9, -0.36, 0.44, 0.32, 0.2, 0.4, 0.3);
      blob(0.26, 1.2, 0.6, 0.9, 0.44, 0.36, 0.3, 0.1, -0.5, -0.5);
    } else if (id === 'spiky') {
      const cone = cached('spike', () => new T.ConeGeometry(0.21, 0.66, 10));
      [[0, 1], [0.55, 0.85], [-0.55, 0.85], [1.1, 0.6], [-1.1, 0.6], [0.3, 0.5], [-0.3, 0.5], [Math.PI, 0.7], [2.4, 0.7], [-2.4, 0.7]].forEach(([yaw, tilt]) => {
        const s = new T.Mesh(cone, m), dir = new T.Vector3(Math.sin(yaw) * Math.sin(tilt) * 0.6, Math.cos(tilt) * 1.1 + 0.2, Math.cos(yaw) * Math.sin(tilt) * 0.6 - 0.25).normalize();
        s.position.set(dir.x * 0.62, 0.2 + dir.y * 0.42, dir.z * 0.66); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); grp.add(s);
      });
    } else if (id === 'long') {
      grp.add(mesh(rbox(1.34, 1.55, 0.36, 0.16), m, 0, -0.38, -0.44));
      [-1, 1].forEach(s => grp.add(mesh(rbox(0.22, 1.05, 0.62, 0.1), m, s * 0.66, -0.18, -0.08)));
      blob(0.3, 1.6, 0.5, 0.9, -0.1, 0.46, 0.4, 0.3, 0, 0.2);
    } else if (id === 'ponytail') {
      blob(0.13, 1, 1, 1, 0, 0.22, -0.68);
      const tail = mesh(cached('tail', () => new T.CapsuleGeometry(0.17, 0.72, 6, 14)), m, 0, -0.32, -0.8); tail.rotation.x = 0.28; grp.add(tail);
      blob(0.3, 1.5, 0.5, 0.9, 0.18, 0.46, 0.4, 0.3, 0, -0.25);
    } else if (id === 'bun') {
      blob(0.3, 1, 0.92, 1, 0, 0.74, -0.14);
      blob(0.28, 1.6, 0.5, 0.9, 0, 0.46, 0.42, 0.3, 0, 0);
    }
    return grp;
  }

  function build(cfg) {
    const a = norm(cfg), B = BODIES.find(b => b.id === a.body) || BODIES[1], S = SHIRTS.find(s => s.id === a.shirt) || SHIRTS[0];
    const LG = LEGS.find(l => l.id === a.legs) || LEGS[0], PT = PANTS.find(p => p.id === a.pants) || PANTS[0], cover = PT.cover || 'full';
    const lh = (B.lh || 1) * (LG.lh || 1), lift = 2 * (lh - 1), hs = B.hs || 1;
    const root = new T.Group(), skin = mat(a.skin), shirt = mat(a.shirtColor), sleeve = mat(a.shirtColor), pants = pantsMat(PT.pat, a.pantsColor, a.accent, a.skin), shoes = mat(a.shoes, 0.5);
    const tw = 2 * B.torso, td = 1 * Math.min(1.12, B.torso), aw = 1 * B.arm, lw = (tw / 2) * 0.98 * Math.min(1, B.leg) * LG.w, ld = 1 * Math.min(1.1, B.leg) * LG.d;
    const skirtish = cover === 'skirt' || cover === 'longskirt' || cover === 'tutu';
    // torso
    const torso = new T.Group(); torso.position.y = 3 + lift; root.add(torso);
    torso.add(mesh(rbox(tw, 2, td, 0.14), shirt));
    const deco = new T.Mesh(cached(`plane${tw}`, () => new T.PlaneGeometry(tw - 0.06, 1.98)), shirtMat(a)); deco.position.z = td / 2 + 0.004; torso.add(deco);
    if (!skirtish) torso.add(mesh(rbox(tw + 0.02, 0.2, td + 0.02, 0.06), mat(shade(a.pantsColor, -0.35)), 0, -0.92, 0));
    if (a.shirt === 'hoodie') { const hood = mesh(cached('hood', () => new T.TorusGeometry(0.5, 0.17, 10, 24, Math.PI * 1.25)), mat(shade(a.shirtColor, -0.18)), 0, 1.08, -0.05); hood.rotation.set(Math.PI / 2, 0, Math.PI * 0.125 + Math.PI); torso.add(hood); }
    // head
    const head = new T.Group(); head.position.y = 4.07 + lift + 0.59 * hs; head.scale.setScalar(hs); root.add(head);
    root.add(mesh(cached('neck', () => new T.CylinderGeometry(0.3, 0.32, 0.2, 20)), skin, 0, 4.05 + lift, 0));
    head.add(new T.Mesh(headGeo(), skin));
    const face = new T.Mesh(cached('face', () => new T.CylinderGeometry(HEAD_R + 0.004, HEAD_R + 0.004, 0.8, 32, 1, true, -1.1, 2.2)), faceMat(a.face, a.skin, a.hairColor)); face.position.y = -0.02; head.add(face);
    head.add(hair(a));
    // arms (pivot at the shoulder)
    const arm = side => {
      const p = new T.Group(); p.position.set(side * (tw / 2 + aw / 2 + 0.02), 3.95 + lift, 0);
      const up = S.sleeve === 'none' ? skin : sleeve, low = S.sleeve === 'long' ? sleeve : skin;
      p.add(mesh(rbox(aw, 0.97, 1, 0.13), up, 0, -0.475, 0));
      p.add(mesh(rbox(aw * 0.99, 0.74, 0.99, 0.13), low, 0, -1.31, 0));
      p.add(mesh(rbox(aw * 0.94, 0.34, 0.94, 0.12), skin, 0, -1.8, 0));
      root.add(p); return p;
    };
    const armL = arm(-1), armR = arm(1);
    // legs (pivot at the hip)
    const hip = 2.02 + lift, U = 1.08 * lh, Lw = Math.max(0.3, 2 * lh - 0.28 - U);
    const st = LG.style;
    const leg = side => {
      const p = new T.Group(); p.position.set(side * tw / 4, hip, 0);
      root.add(p);
      if (st === 'tail' || st === 'hover') return p;
      let up = skirtish ? skin : pants, low = cover === 'full' ? pants : skin;
      const lowW = lw * LG.low * (cover === 'full' ? (PT.flare || 1) : 1);
      if (st === 'robot') { up = metal('#9ca3af'); low = metal('#6b7280'); }
      if (st === 'stilts') low = mat('#a16207', 0.8);
      p.add(mesh(rbox(lw, U, ld, 0.13), up, 0, -U / 2, 0));
      if (st === 'peg' && side > 0) {
        p.add(mesh(cached('peg' + Lw.toFixed(2), () => new T.CylinderGeometry(0.16, 0.12, Lw + 0.3, 14)), mat('#92400e', 0.8), 0, -U - (Lw + 0.3) / 2, 0));
        return p;
      }
      if (cover === 'capri' && st !== 'robot') {
        p.add(mesh(rbox(lowW * 0.99, Lw * 0.55, ld * 0.99, 0.12), pants, 0, -U - Lw * 0.275, 0));
        p.add(mesh(rbox(lowW * 0.95, Lw * 0.47, ld * 0.95, 0.12), skin, 0, -U - Lw * 0.76, 0));
      } else p.add(mesh(rbox(lowW * 0.99, Lw, ld * 0.99, 0.12), low, 0, -U - Lw / 2, 0));
      if (st === 'robot') p.add(mesh(cached('knee', () => new T.SphereGeometry(0.3, 16, 12)), metal('#475569'), 0, -U, 0.1));
      // shoes
      const foot = LG.foot || 1, sy = -hip + 0.18;
      if (st === 'boots') p.add(mesh(rbox(lw * 1.08, 0.95, ld * 1.12, 0.12), mat(shade(a.shoes, -0.45), 0.45), 0, sy + 0.32, 0.04));
      else p.add(mesh(rbox(lw * 1.03 * Math.max(1, foot * 0.9), 0.32 * (foot > 1.3 ? 1.15 : 1), ld * 1.12 * foot, 0.12), shoes, 0, sy, 0.06 * foot));
      if (st === 'sneakers') p.add(mesh(rbox(lw * 1.08, 0.08, ld * 1.2 * foot, 0.03), mat(a.accent), 0, sy - 0.12, 0.06 * foot));
      if (cover === 'full' && PT.pat === 'cuff') p.add(mesh(rbox(lowW * 1.04, 0.16, ld * 1.04, 0.06), mat(shade(a.pantsColor, -0.3)), 0, -U - Lw + 0.1, 0));
      if (a.pants === 'cargo' || (PT.pat === 'pocket')) p.add(mesh(rbox(0.12, 0.42, 0.46, 0.05), mat(shade(a.pantsColor, -0.2)), side * (lw / 2 + 0.05), -0.75 * lh, 0));
      return p;
    };
    const legL = leg(-1), legR = leg(1);
    if (st === 'tail') {
      const tl = mesh(cached('tail' + lh.toFixed(2), () => new T.CylinderGeometry(tw * 0.42, 0.18, hip - 0.25, 24)), mat(a.pantsColor, 0.35), tw / 4, -(hip - 0.25) / 2 + 0.05, 0); tl.scale.z = 0.62; legL.add(tl);
      const fin = mesh(cached('fin', () => new T.ConeGeometry(0.55, 0.5, 3)), mat(shade(a.pantsColor, 0.2), 0.35), tw / 4, -hip + 0.25, 0.1); fin.rotation.set(Math.PI, 0, 0); fin.scale.z = 0.25; legL.add(fin);
    }
    if (st === 'hover') {
      legL.add(mesh(cached('hcone', () => new T.ConeGeometry(0.7, 1.1, 24)), metal('#94a3b8'), tw / 4, -0.55, 0, ));
      legL.children[0].rotation.x = Math.PI;
      const ring = mesh(cached('hring', () => new T.TorusGeometry(0.42, 0.08, 10, 24)), glow('#22d3ee'), tw / 4, -1.25, 0); ring.rotation.x = Math.PI / 2; legL.add(ring);
    }
    if (skirtish) {
      const len = cover === 'longskirt' ? hip - 0.4 : cover === 'tutu' ? 0.55 : 0.95, wide = cover === 'tutu' ? 0.95 : cover === 'longskirt' ? 0.78 : 0.64;
      const sk = mesh(cached(`skirt${tw}:${len.toFixed(2)}:${wide}`, () => new T.CylinderGeometry(tw * 0.52, tw * wide, len, 32)), cover === 'tutu' ? new T.MeshStandardMaterial({ color: a.pantsColor, transparent: true, opacity: 0.85, roughness: 0.9 }) : pants, 0, hip + 0.18 - len / 2, 0);
      sk.scale.z = 0.62 * td * (cover === 'tutu' ? 1.3 : 1); root.add(sk);
    }
    // accessories (one per slot)
    Object.keys(a.acc || {}).forEach(slot => { const id = a.acc[slot]; if (id && ACC.some(x => x.id === id && x.slot === slot)) accessory(id, a, { head, torso, tw, td }); });
    // soft shadow
    const sh =new T.Mesh(cached('shadow', () => new T.PlaneGeometry(4, 4)), shadowMat()); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; sh.renderOrder = -1; root.add(sh);
    root.userData = { head, torso, armL, armR, legL, legR, shadow: sh };
    return root;
  }
  let _shadow;
  function shadowMat() {
    if (_shadow) return _shadow;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c);
    return (_shadow = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  }

  // animate a character: walk 0..1, air = jumping/falling
  function pose(av, t, walk = 0, air = false) {
    const u = av.userData, sw = Math.sin(t * 10) * 0.95 * walk, idle = Math.sin(t * 2.2) * 0.04 * (1 - walk);
    if (air) {
      u.armL.rotation.set(-2.7, 0, 0.12); u.armR.rotation.set(-2.7, 0, -0.12);
      u.legL.rotation.x = -0.35; u.legR.rotation.x = 0.25;
    } else {
      u.armL.rotation.set(sw, 0, -0.05 - idle); u.armR.rotation.set(-sw, 0, 0.05 + idle);
      u.legL.rotation.x = -sw; u.legR.rotation.x = sw;
    }
    u.head.rotation.y = walk ? 0 : Math.sin(t * 0.7) * 0.08;
  }

  /* ---------------- lights / scene ---------------- */
  function stage(scene) {
    scene.add(new T.HemisphereLight(0xffffff, 0x9a8fb8, 1.5));
    const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(4, 8, 6); scene.add(key);
    const rim = new T.DirectionalLight(0xc4b5fd, 1.1); rim.position.set(-5, 4, -4); scene.add(rim);
  }
  const FRAMES = { full: [2.75, 13, 30], body: [3.0, 11.5, 30], head: [4.78, 5.3, 30], torso: [3.7, 7.2, 30] };

  /* ---------------- live viewer (drag to spin) ---------------- */
  class View {
    constructor(canvas, cfg, opts = {}) {
      this.canvas = canvas; this.opts = opts;
      this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
      this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05;
      this.scene = new T.Scene(); stage(this.scene);
      this.cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
      this.yaw = opts.yaw != null ? opts.yaw : 0.5; this.vel = 0; this.t = 0;
      this.frame = opts.frame || 'full';
      this.set(cfg);
      let down = null;
      canvas.addEventListener('pointerdown', e => { down = e.clientX; this.vel = 0; this.drag = true; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => { if (down == null) return; const d = (e.clientX - down) * 0.012; this.yaw += d; this.vel = d; down = e.clientX; });
      const up = () => { down = null; this.drag = false; };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
      this.resize();
      let last = performance.now();
      const loop = now => {
        if (this.dead) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now; this.t += dt;
        if (!this.drag) { this.yaw += this.vel; this.vel *= 0.92; if (opts.spin && Math.abs(this.vel) < 0.002) this.yaw += dt * 0.25; }
        if (this.av) { this.av.rotation.y = this.yaw; pose(this.av, this.t, 0, false); }
        let [ty, dist, fov] = FRAMES[this.frame];
        if (this.frame === 'full') { const tn = Math.tan(fov * Math.PI / 360); dist = Math.max(3.1 / tn, 3.3 / (tn * this.cam.aspect)) * 1.04; }
        this.cam.fov = fov; this.cam.position.set(0, ty + dist * 0.08, dist); this.cam.lookAt(0, ty, 0); this.cam.updateProjectionMatrix();
        if (canvas.isConnected) this.r.render(this.scene, this.cam);
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }
    set(cfg) { if (this.av) this.scene.remove(this.av); this.av = build(cfg); this.av.rotation.y = this.yaw; this.scene.add(this.av); }
    spin(d) { this.vel = d; }
    resize() { const w = this.canvas.clientWidth || 300, h = this.canvas.clientHeight || 300; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.r.dispose(); try { this.r.forceContextLoss(); } catch (e) {} }
  }

  /* ---------------- still pictures (thumbnails, headshots) ---------------- */
  let snapR, snapScene, snapCam, chain = Promise.resolve();
  const pics = new Map();
  function snap(cfg, frame = 'head', size = 256, yaw = 0.35) {
    const key = JSON.stringify([norm(cfg), frame, size, yaw]);
    if (pics.has(key)) return pics.get(key);
    const p = chain = chain.then(() => new Promise(res => setTimeout(() => {
      try {
        if (!snapR) {
          snapR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
          snapR.toneMapping = T.ACESFilmicToneMapping; snapR.toneMappingExposure = 1.05;
          snapScene = new T.Scene(); stage(snapScene); snapCam = new T.PerspectiveCamera(30, 1, 0.1, 100);
        }
        snapR.setSize(size, size, false);
        const av = build(cfg); av.rotation.y = yaw; pose(av, 0, 0, false); av.userData.head.rotation.y = 0;
        if (frame === 'head') av.userData.shadow.visible = false;
        snapScene.add(av);
        const [ty, dist, fov] = FRAMES[frame];
        snapCam.fov = fov; snapCam.aspect = 1; snapCam.position.set(0, ty + dist * 0.08, dist); snapCam.lookAt(0, ty, 0); snapCam.updateProjectionMatrix();
        snapR.render(snapScene, snapCam);
        const url = snapR.domElement.toDataURL('image/png');
        snapScene.remove(av);
        res(url);
      } catch (e) { res(''); }
    })));
    pics.set(key, p);
    return p;
  }
  // <img> placeholders filled in after rendering: GDA.img(cfg) in HTML, then GDA.hydrate(root)
  const wants = new Map(); let wid = 0;
  function img(cfg, frame = 'head', cls = '') { const id = 'a' + (++wid); wants.set(id, [cfg, frame]); return `<img class="gd-av3 ${cls}" data-av="${id}" alt="" draggable="false">`; }
  function hydrate(root) {
    (root || document).querySelectorAll('img[data-av]').forEach(im => {
      const w = wants.get(im.dataset.av); if (!w) return; wants.delete(im.dataset.av); im.removeAttribute('data-av');
      snap(w[0], w[1], w[1] === 'head' ? 192 : 320).then(u => { if (u) { im.src = u; im.classList.add('ok'); } });
    });
  }

  return { ok, SKINS, CLOTH, HAIRC, BODIES, LEGS, SHIRTS, PANTS, HAIRS, FACES, ACC, SLOTS, COUNT, defaults, norm, random, build, pose, stage, View, snap, img, hydrate };
})();
