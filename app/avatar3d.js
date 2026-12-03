'use strict';
// Game District avatars: our own blocky 3D characters, built with three.js (vendor/three.min.js).
// Proportions follow the classic block-character layout: legs 1x2x1, torso 2x2x1, arms 1x2x1, round head on top.

const GDA = (() => {
  const T = window.THREE;
  const ok = !!T && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();

  /* ---------------- catalogue ---------------- */
  const SKINS = ['#ffe0cb', '#f3c39f', '#e2a679', '#c68456', '#9c6139', '#6e4127', '#45281a', '#f6cf45'];
  const CLOTH = ['#f8fafc', '#94a3b8', '#1f2937', '#0b0f19', '#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#0ea5e9', '#2563eb', '#7c3aed', '#ec4899', '#92400e'];
  const HAIRC = ['#17110d', '#3b2416', '#6b3a1e', '#8a4b1c', '#b7692b', '#e3b35a', '#f4e2a8', '#d4d4d8', '#e11d48', '#7c3aed', '#2563eb', '#10b981'];
  const BODIES = [
    { id: 'slim', name: 'Slim', arm: 0.78, leg: 0.88, torso: 0.9 },
    { id: 'classic', name: 'Classic', arm: 1, leg: 1, torso: 1 },
    { id: 'strong', name: 'Strong', arm: 1.32, leg: 1.1, torso: 1.16 }
  ];
  const SHIRTS = [
    { id: 'tee', name: 'T-Shirt', sleeve: 'short' }, { id: 'hoodie', name: 'Hoodie', sleeve: 'long' }, { id: 'jacket', name: 'Jacket', sleeve: 'long' },
    { id: 'stripes', name: 'Stripes', sleeve: 'long' }, { id: 'jersey', name: 'Jersey', sleeve: 'short' }, { id: 'tank', name: 'Tank Top', sleeve: 'none' }
  ];
  const PANTS = [{ id: 'jeans', name: 'Jeans' }, { id: 'cargo', name: 'Cargo' }, { id: 'shorts', name: 'Shorts' }, { id: 'skirt', name: 'Skirt' }];
  const HAIRS = [
    { id: 'swoop', name: 'Swoop' }, { id: 'spiky', name: 'Spiky' }, { id: 'buzz', name: 'Buzz Cut' }, { id: 'long', name: 'Long' },
    { id: 'ponytail', name: 'Ponytail' }, { id: 'bun', name: 'Bun' }, { id: 'cap', name: 'Cap' }, { id: 'none', name: 'Bald' }
  ];
  const FACES = [{ id: 'smile', name: 'Smile' }, { id: 'grin', name: 'Grin' }, { id: 'cool', name: 'Cool' }, { id: 'wink', name: 'Wink' }, { id: 'shy', name: 'Shy' }, { id: 'fierce', name: 'Fierce' }];

  function defaults(gender) {
    const a = { body: 'classic', skin: '#f3c39f', face: 'smile', shirt: 'jacket', shirtColor: '#1f2937', accent: '#2563eb', pants: 'jeans', pantsColor: '#334155', shoes: '#f8fafc', hair: 'swoop', hairColor: '#8a4b1c' };
    if (gender === 'female') Object.assign(a, { hair: 'ponytail', hairColor: '#3b2416', shirt: 'hoodie', shirtColor: '#7c3aed', accent: '#f8fafc', pantsColor: '#1f2937' });
    else if (gender !== 'male') Object.assign(a, { hair: 'buzz', hairColor: '#17110d', shirt: 'tee', shirtColor: '#0ea5e9', accent: '#f8fafc' });
    return a;
  }
  const norm = c => Object.assign(defaults('male'), c || {});
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function random() {
    return {
      body: pick(BODIES).id, skin: pick(SKINS), face: pick(FACES).id, shirt: pick(SHIRTS).id, shirtColor: pick(CLOTH), accent: pick(CLOTH),
      pants: pick(PANTS).id, pantsColor: pick(CLOTH), shoes: pick(['#f8fafc', '#0b0f19', '#ef4444', '#2563eb', '#92400e']), hair: pick(HAIRS).id, hairColor: pick(HAIRC)
    };
  }

  if (!ok) return { ok, SKINS, CLOTH, HAIRC, BODIES, SHIRTS, PANTS, HAIRS, FACES, defaults, norm, random, View: null, img: () => '', hydrate() {}, snap: () => Promise.resolve('') };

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
  function faceMat(face, skin) {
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
    const root = new T.Group(), skin = mat(a.skin), shirt = mat(a.shirtColor), sleeve = mat(a.shirtColor), pants = mat(a.pantsColor), shoes = mat(a.shoes, 0.5);
    const tw = 2 * B.torso, td = 1 * Math.min(1.12, B.torso), aw = 1 * B.arm, lw = (tw / 2) * 0.98 * Math.min(1, B.leg), ld = 1 * Math.min(1.1, B.leg);
    // torso
    const torso = new T.Group(); torso.position.y = 3; root.add(torso);
    torso.add(mesh(rbox(tw, 2, td, 0.14), shirt));
    const deco = new T.Mesh(cached(`plane${tw}`, () => new T.PlaneGeometry(tw - 0.06, 1.98)), shirtMat(a)); deco.position.z = td / 2 + 0.004; torso.add(deco);
    if (a.pants !== 'skirt') torso.add(mesh(rbox(tw + 0.02, 0.2, td + 0.02, 0.06), mat(shade(a.pantsColor, -0.35)), 0, -0.92, 0));
    if (a.shirt === 'hoodie') { const hood = mesh(cached('hood', () => new T.TorusGeometry(0.5, 0.17, 10, 24, Math.PI * 1.25)), mat(shade(a.shirtColor, -0.18)), 0, 1.08, -0.05); hood.rotation.set(Math.PI / 2, 0, Math.PI * 0.125 + Math.PI); torso.add(hood); }
    // head
    const head = new T.Group(); head.position.y = 4.66; root.add(head);
    root.add(mesh(cached('neck', () => new T.CylinderGeometry(0.3, 0.32, 0.2, 20)), skin, 0, 4.05, 0));
    head.add(new T.Mesh(headGeo(), skin));
    const face = new T.Mesh(cached('face', () => new T.CylinderGeometry(HEAD_R + 0.004, HEAD_R + 0.004, 0.8, 32, 1, true, -1.1, 2.2)), faceMat(a.face, a.skin)); face.position.y = -0.02; head.add(face);
    head.add(hair(a));
    // arms (pivot at the shoulder)
    const arm = side => {
      const p = new T.Group(); p.position.set(side * (tw / 2 + aw / 2 + 0.02), 3.95, 0);
      const up = S.sleeve === 'none' ? skin : sleeve, low = S.sleeve === 'long' ? sleeve : skin;
      p.add(mesh(rbox(aw, 0.97, 1, 0.13), up, 0, -0.475, 0));
      p.add(mesh(rbox(aw * 0.99, 0.74, 0.99, 0.13), low, 0, -1.31, 0));
      p.add(mesh(rbox(aw * 0.94, 0.34, 0.94, 0.12), skin, 0, -1.8, 0));
      root.add(p); return p;
    };
    const armL = arm(-1), armR = arm(1);
    // legs (pivot at the hip)
    const leg = side => {
      const p = new T.Group(); p.position.set(side * tw / 4, 2.02, 0);
      const low = a.pants === 'jeans' || a.pants === 'cargo' ? pants : skin, up = a.pants === 'skirt' ? skin : pants;
      p.add(mesh(rbox(lw, 1.08, ld, 0.13), up, 0, -0.54, 0));
      p.add(mesh(rbox(lw * 0.99, 0.66, ld * 0.99, 0.12), low, 0, -1.38, 0));
      p.add(mesh(rbox(lw * 1.03, 0.32, ld * 1.12, 0.12), shoes, 0, -1.84, 0.06));
      if (a.pants === 'cargo') p.add(mesh(rbox(0.12, 0.42, 0.46, 0.05), mat(shade(a.pantsColor, -0.2)), side * (lw / 2 + 0.05), -0.75, 0));
      root.add(p); return p;
    };
    const legL = leg(-1), legR = leg(1);
    if (a.pants === 'skirt') {
      const sk = mesh(cached('skirt' + tw, () => new T.CylinderGeometry(tw * 0.52, tw * 0.64, 0.95, 32)), pants, 0, 1.72, 0); sk.scale.z = 0.62 * td; root.add(sk);
    }
    // soft shadow
    const sh = new T.Mesh(cached('shadow', () => new T.PlaneGeometry(4, 4)), shadowMat()); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; sh.renderOrder = -1; root.add(sh);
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

  return { ok, SKINS, CLOTH, HAIRC, BODIES, SHIRTS, PANTS, HAIRS, FACES, defaults, norm, random, build, pose, stage, View, snap, img, hydrate };
})();
