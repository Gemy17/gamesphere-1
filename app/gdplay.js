'use strict';
// Game District Test World: walk, run and jump with your avatar. Keyboard + mouse, controller, or touch.

Screens.gdplay = (el) => {
  const acct = GDAcc.current();
  if (!acct || !GDA.View) {
    setTimeout(() => { toast('Test World needs 3D graphics', "This device can't show 3D right now.", 'info'); go('district'); }, 0);
    return {};
  }
  const T = THREE;
  el.innerHTML = `<canvas class="gp-cv"></canvas>
    <div class="gp-hud">
      <div class="gp-mbtn" data-menu title="Menu">☰</div>
      <img class="gp-logo" src="assets/district/logo.png" alt="">
      <div class="gp-name"><b>Test World</b><span>${esc(acct.username)}</span></div>
      <div class="gp-coins"><i></i><b>0</b>/<span>0</span></div>
    </div>
    <div class="gp-help"></div>
    <div class="gp-stick"><i></i></div>
    <div class="gp-jump" title="Jump"><svg viewBox="0 0 24 24"><path d="M12 5l-7 8h4.5v6h5v-6H19z"/></svg></div>`;
  const cv = $('.gp-cv', el);

  /* ---------- renderer / scene ---------- */
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, IS_TOUCH ? 1.5 : 2));
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
  { const g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5aa9ff'); gr.addColorStop(0.55, '#a9d6ff'); gr.addColorStop(1, '#eaf4ff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); }
  const skyTex = new T.CanvasTexture(sky); skyTex.colorSpace = T.SRGBColorSpace; scene.background = skyTex;
  scene.fog = new T.Fog('#d9ecff', 140, 320);
  scene.add(new T.HemisphereLight(0xdff1ff, 0x5d7a4a, 1.4));
  const sun = new T.DirectionalLight(0xffffff, 2.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 }); sun.shadow.bias = -0.0006;
  scene.add(sun, sun.target);
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 600);

  // ground: a big grassy baseplate with a faint grid
  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  { const g = gc.getContext('2d'); g.fillStyle = '#6fbf5c'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); }
  const gt = new T.CanvasTexture(gc); gt.colorSpace = T.SRGBColorSpace; gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(100, 100); gt.anisotropy = 8;
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ map: gt, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // solid blocks the player can stand on: [x, z, width, depth, top height, colour, bottom]
  const boxes = [];
  const block = (x, z, w, d, top, color, bottom = 0) => {
    const h = top - bottom, m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color, roughness: 0.55 }));
    m.position.set(x, bottom + h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
    boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: bottom, y1: top });
    return m;
  };
  // spawn pad with the Game District logo
  block(0, 0, 14, 14, 0.6, '#6d28d9');
  const logo = new T.Mesh(new T.PlaneGeometry(7, 5.8), new T.MeshStandardMaterial({ map: new T.TextureLoader().load('assets/district/logo.png', t => { t.colorSpace = T.SRGBColorSpace; }), transparent: true, roughness: 0.5 }));
  logo.rotation.x = -Math.PI / 2; logo.position.y = 0.62; scene.add(logo);
  // jumping course
  const course = [[22, 0, 8, 8, 2, '#ef4444'], [32, 2, 6, 6, 4, '#f97316'], [40, -6, 5, 5, 6, '#f59e0b'], [45, -15, 5, 5, 8, '#22c55e'], [45, -25, 6, 6, 10, '#14b8a6'], [44, -38, 12, 12, 12, '#3b82f6']];
  course.forEach(c => block(...c));
  // staircase up to a lookout deck
  for (let i = 0; i < 10; i++) block(-18 - i * 2.2, 10, 2.2, 6, i + 1, i % 2 ? '#e5e7eb' : '#cbd5e1');
  block(-46, 10, 12, 14, 10, '#a855f7');
  // a few big blocks and a bridge
  block(-30, -26, 12, 12, 5, '#f472b6'); block(-14, -30, 8, 8, 3, '#facc15'); block(10, -34, 10, 6, 7, '#60a5fa');
  block(-22, -28, 4, 2.4, 5, '#94a3b8', 4.2);
  // trees around the edge (trunks are solid)
  const trunkG = new T.CylinderGeometry(0.7, 0.9, 6, 10), leafG = new T.SphereGeometry(4, 16, 12);
  [[-70, 40], [-60, -60], [60, 50], [75, -10], [20, 70], [-30, 75], [80, -70], [-85, 0], [0, -80], [40, 30]].forEach(([x, z], i) => {
    const t = new T.Mesh(trunkG, new T.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.9 })); t.position.set(x, 3, z); t.castShadow = true; scene.add(t);
    const l = new T.Mesh(leafG, new T.MeshStandardMaterial({ color: i % 2 ? '#2f9e44' : '#37b24d', roughness: 0.85 })); l.position.set(x, 8.5, z); l.scale.y = 0.85; l.castShadow = true; scene.add(l);
    boxes.push({ x0: x - 0.9, x1: x + 0.9, z0: z - 0.9, z1: z + 0.9, y0: 0, y1: 6 });
  });
  // coins to collect
  const coinG = new T.CylinderGeometry(1, 1, 0.25, 28), coinM = new T.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.6, roughness: 0.3, emissive: '#7a4b00', emissiveIntensity: 0.25 });
  const coins = [[22, 0, 4], [32, 2, 6], [45, -15, 10], [44, -38, 14.5], [-46, 10, 12.5], [-30, -26, 7], [10, -34, 9], [-22, -28, 7], [0, 24, 2], [-14, -30, 5]].map(([x, z, y]) => {
    const c = new T.Mesh(coinG, coinM); c.rotation.x = Math.PI / 2; c.position.set(x, y, z); c.castShadow = true; scene.add(c); return c;
  });
  let got = 0;
  $('.gp-coins span', el).textContent = coins.length;

  // the player
  const av = GDA.build(acct.avatar); av.userData.shadow.visible = false;
  av.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(av);
  const P = { x: 0, y: 0.6, z: 6, vx: 0, vy: 0, vz: 0, face: Math.PI, ground: true, R: 0.95, H: 5.3 };
  const C = { yaw: Math.PI, pitch: 0.32, dist: 18 };
  el.gpState = { P, C };

  /* ---------- input ---------- */
  const keys = {};
  let paused = false, last = performance.now(), t = 0, dead = false, jumpQ = false;
  const kd = e => { if (e.target && e.target.matches && e.target.matches('input')) return; keys[e.code] = true; if (e.code === 'Space') jumpQ = true; };
  const ku = e => { keys[e.code] = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  // mouse / touch camera drag and touch joystick
  const stick = $('.gp-stick', el), knob = $('i', stick);
  let joy = null, look = null;
  const touchMove = { x: 0, y: 0 };
  cv.addEventListener('pointerdown', e => {
    if (paused) return;
    cv.setPointerCapture(e.pointerId);
    if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && !joy) {
      joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on');
    } else look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  cv.addEventListener('pointermove', e => {
    if (joy && e.pointerId === joy.id) {
      let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, max = 60 * z, l = Math.hypot(dx, dy);
      if (l > max) { dx *= max / l; dy *= max / l; }
      knob.style.transform = `translate(${dx / z}px, ${dy / z}px)`; touchMove.x = dx / max; touchMove.y = dy / max;
    } else if (look && e.pointerId === look.id) {
      C.yaw -= (e.clientX - look.x) * 0.006; C.pitch = Math.max(0.05, Math.min(1.25, C.pitch + (e.clientY - look.y) * 0.005));
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  const end = e => {
    if (joy && e.pointerId === joy.id) { joy = null; touchMove.x = touchMove.y = 0; knob.style.transform = ''; stick.classList.remove('on'); }
    if (look && e.pointerId === look.id) look = null;
  };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { C.dist = Math.max(8, Math.min(34, C.dist + e.deltaY * 0.02)); e.preventDefault(); }, { passive: false });
  $('.gp-jump', el).addEventListener('pointerdown', e => { e.stopPropagation(); jumpQ = true; });
  $('[data-menu]', el).addEventListener('click', () => menu());

  const help = $('.gp-help', el);
  const setHelp = () => {
    if (IS_TOUCH && lastPointer !== 'mouse' && !padName) { help.innerHTML = ''; el.classList.add('touchy'); return; }
    el.classList.remove('touchy');
    help.innerHTML = padName
      ? `<span><b>L</b> Move</span><span><b>R</b> Camera</span><span>${G.x} Jump</span><span><b>L2/R2</b> Zoom</span><span>${W('OPTIONS')} Menu</span>`
      : '<span><b>WASD</b> Move</span><span><b>Shift</b> Run</span><span><b>Space</b> Jump</span><span><b>Drag</b> Camera</span><span><b>Esc</b> Menu</span>';
  };
  setHelp();

  function menu() {
    if (paused) return;
    paused = true; Sound.open();
    const ov = openOverlay('dialog', `<div class="dialog gp-menu"><img src="assets/district/logo.png" alt=""><h2>Test World</h2><p>${got} of ${coins.length} coins found</p>
      <div class="actions col">${['Resume', 'Reset character', 'Controls', 'Leave'].map((b, i) => `<div class="btn ${i ? '' : 'primary'} focusable" data-b="${i}">${b}</div>`).join('')}</div></div>`);
    const shut = () => { paused = false; last = performance.now(); };
    const obs = new MutationObserver(() => { if (!overlay) { obs.disconnect(); shut(); } }); obs.observe($('#overlay'), { childList: true });
    $$('[data-b]', ov).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.b;
      if (i === 0) closeOverlay();
      if (i === 1) { closeOverlay(); respawn(); }
      if (i === 2) { closeOverlay(true); controlsHelp(); }
      if (i === 3) { closeOverlay(true); go('district', { page: 'home' }); }
    }));
  }
  function respawn() { Object.assign(P, { x: 0, y: 0.6, z: 6, vx: 0, vy: 0, vz: 0, face: Math.PI }); C.yaw = Math.PI; }

  /* ---------- physics ---------- */
  const hit = (x, y, z) => boxes.find(b => x + P.R > b.x0 && x - P.R < b.x1 && z + P.R > b.z0 && z - P.R < b.z1 && y + P.H > b.y0 && y < b.y1);
  function stepAxis(axis, d) {
    if (!d) return;
    const nx = axis === 'x' ? P.x + d : P.x, nz = axis === 'z' ? P.z + d : P.z;
    const b = hit(nx, P.y, nz);
    if (!b) { P.x = nx; P.z = nz; return; }
    // small ledges (stairs): step up onto them
    if (b.y1 - P.y <= 1.15 && !hit(nx, b.y1 + 0.01, nz)) { P.x = nx; P.z = nz; P.y = b.y1; return; }
    if (axis === 'x') P.vx = 0; else P.vz = 0;
  }
  function physics(dt) {
    // input → wanted direction (relative to the camera)
    let ix = 0, iz = 0, run = !!(keys.ShiftLeft || keys.ShiftRight);
    if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    const gp = connectedPads()[0];
    if (gp) {
      const dz = v => Math.abs(v) < 0.16 ? 0 : v;
      const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz((gp.mapping === 'standard' ? gp.axes[3] : gp.axes[5] != null ? gp.axes[5] : gp.axes[3]) || 0);
      if (lx || ly) { ix += lx; iz -= ly; if (Math.hypot(lx, ly) > 0.92) run = true; }
      C.yaw -= rx * dt * 3.2; C.pitch = Math.max(0.05, Math.min(1.25, C.pitch + ry * dt * 2));
    }
    if (touchMove.x || touchMove.y) { ix += touchMove.x; iz -= touchMove.y; if (Math.hypot(touchMove.x, touchMove.y) > 0.9) run = true; }
    let mag = Math.min(1, Math.hypot(ix, iz));
    const speed = (run ? 26 : 16) * mag;
    let wx = 0, wz = 0;
    if (mag > 0.01) {
      const a = Math.atan2(-ix, iz); // 0 = away from the camera, + = screen left
      const dir = C.yaw + Math.PI + a;
      wx = Math.sin(dir) * speed; wz = Math.cos(dir) * speed;
      // turn the character to face where it walks
      let df = dir - P.face; df = Math.atan2(Math.sin(df), Math.cos(df)); P.face += df * Math.min(1, dt * 14);
    }
    const acc = P.ground ? 14 : 5;
    P.vx += (wx - P.vx) * Math.min(1, dt * acc); P.vz += (wz - P.vz) * Math.min(1, dt * acc);
    if (jumpQ && P.ground) { P.vy = 27; P.ground = false; Sound.move(); }
    jumpQ = false;
    P.vy -= 80 * dt;
    stepAxis('x', P.vx * dt); stepAxis('z', P.vz * dt);
    // vertical
    const ny = P.y + P.vy * dt, b = hit(P.x, ny, P.z);
    P.ground = false;
    if (b) { if (P.vy <= 0) { P.y = b.y1; P.ground = true; } else P.y = b.y0 - P.H; P.vy = 0; }
    else if (ny <= 0) { P.y = 0; P.vy = 0; P.ground = true; }
    else P.y = ny;
    if (!P.ground && P.vy <= 0 && !hit(P.x, P.y - 0.05, P.z) && P.y < 0.02) P.ground = true;
    P.x = Math.max(-190, Math.min(190, P.x)); P.z = Math.max(-190, Math.min(190, P.z));
    return Math.hypot(P.vx, P.vz);
  }

  /* ---------- loop ---------- */
  const resize = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(cv); resize();
  const coinEl = $('.gp-coins b', el);
  const frame = now => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) {
      t += dt;
      const sp = physics(dt);
      av.position.set(P.x, P.y, P.z); av.rotation.y = P.face;
      GDA.pose(av, t, Math.min(1, sp / 16), !P.ground);
      coins.forEach(c => {
        if (!c.visible) return;
        c.rotation.z += dt * 2.4;
        if (Math.hypot(c.position.x - P.x, c.position.z - P.z) < 2.4 && c.position.y > P.y - 1 && c.position.y < P.y + P.H + 1) {
          c.visible = false; got++; coinEl.textContent = got; Sound.select();
          if (got === coins.length) { Sound.success(); toast('You found every coin!', 'Nice moves. More to do in Game District soon.', 'check', 5000); }
        }
      });
    }
    // camera follows behind the player
    const tx = P.x, ty = P.y + 4.2, tz = P.z;
    cam.position.set(tx + Math.sin(C.yaw) * Math.cos(C.pitch) * C.dist, ty + Math.sin(C.pitch) * C.dist, tz + Math.cos(C.yaw) * Math.cos(C.pitch) * C.dist);
    if (cam.position.y < 0.6) cam.position.y = 0.6;
    cam.lookAt(tx, ty, tz);
    sun.position.set(P.x + 30, P.y + 60, P.z + 20); sun.target.position.set(P.x, P.y, P.z);
    r.render(scene, cam);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const padTimer = setInterval(setHelp, 1500);

  return {
    initialFocus: () => null,
    // the controller's buttons arrive here as actions: X jumps, Options/Circle open the menu, everything else is for the game
    handle(a) {
      if (paused) return false;
      if (a === 'confirm') { jumpQ = true; return true; }
      if (a === 'options' || a === 'back') { menu(); return true; }
      if (a === 'l2') { C.dist = Math.min(34, C.dist + 3); return true; }
      if (a === 'r2') { C.dist = Math.max(8, C.dist - 3); return true; }
      return a !== 'home';
    },
    onKey(e) {
      if (e.key === 'Escape') { menu(); return true; }
      return !['Home', 'F1'].includes(e.key);
    },
    back() { menu(); },
    cleanup() {
      dead = true; clearInterval(padTimer); ro.disconnect();
      removeEventListener('keydown', kd); removeEventListener('keyup', ku);
      r.dispose(); try { r.forceContextLoss(); } catch (e) {}
    }
  };
};
