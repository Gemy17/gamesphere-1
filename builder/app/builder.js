'use strict';
// Game District Builder: a 3D editor for Game District experiences. Build with parts, models and Lua scripts
// (Roblox-style API), import models, pictures, scripts and Roblox XML files, play-test, then publish to Game District.
const GDB = (() => {
  const T = THREE, D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const desk = window.gdb || null;
  GDE.setAssetBase('engine/');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const r3 = v => Math.round(v * 1000) / 1000;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('gdb.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('gdb.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem('gdb.' + k); } catch (e) {} }
  };
  const quatOf = o => new T.Quaternion().setFromEuler(new T.Euler(o[0] * D2R, o[1] * D2R, o[2] * D2R, 'YXZ'));
  const app = $('#app');
  let profile = null;

  /* ============================================================== shell ============================================================== */
  app.innerHTML = `
  <div id="start" class="st"></div>
  <div id="ed" class="ed" hidden>
    <div class="tb">
      <div class="tb-brand"><img src="engine/assets/district/logo.png" alt=""><b>Builder</b></div>
      <div class="tb-g"><button class="tb-m" data-menu="file">File</button><button class="tb-m" data-menu="edit">Edit</button><button class="tb-m" data-menu="view">View</button></div>
      <div class="tb-g tools">
        <button class="tb-b" data-tool="select" title="Select (1)"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z"/></svg><span>Select</span></button>
        <button class="tb-b" data-tool="translate" title="Move (2)"><svg viewBox="0 0 24 24"><path d="M12 2l3 4h-2v5h5V9l4 3-4 3v-2h-5v5h2l-3 4-3-4h2v-5H6v2l-4-3 4-3v2h5V6H9z"/></svg><span>Move</span></button>
        <button class="tb-b" data-tool="scale" title="Scale (3)"><svg viewBox="0 0 24 24"><path d="M3 3h8v2H6.4l4.3 4.3-1.4 1.4L5 6.4V11H3zm18 18h-8v-2h4.6l-4.3-4.3 1.4-1.4 4.3 4.3V13h2z"/></svg><span>Scale</span></button>
        <button class="tb-b" data-tool="rotate" title="Rotate (4)"><svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 0 1 7.7 6H22l-3.5 4-3.5-4h2.6A6 6 0 1 0 18 15.3l1.7 1.1A8 8 0 1 1 12 4z"/></svg><span>Rotate</span></button>
        <div class="tb-snap"><label><input type="checkbox" id="snapOn" checked> Snap</label><select id="snapMove" title="Move snap (studs)"><option>0.25</option><option>0.5</option><option selected>1</option><option>2</option><option>4</option></select><select id="snapRot" title="Rotate snap (degrees)"><option>5</option><option selected>15</option><option>45</option><option>90</option></select><button class="tb-s" id="spaceBtn" title="World / local axes (Ctrl+L)">World</button></div>
      </div>
      <div class="tb-g">
        <button class="tb-b" data-ins="Block" title="Insert a part"><svg viewBox="0 0 24 24"><path d="M12 2l9 5v10l-9 5-9-5V7zm0 2.3L5.3 8 12 11.7 18.7 8zM5 9.7v6.1l6 3.4v-6.2zm14 0l-6 3.3v6.2l6-3.4z"/></svg><span>Part</span></button>
        <button class="tb-mini" data-menu="parts" title="More shapes">▾</button>
        <button class="tb-b" data-ins="Script" title="Insert a script"><svg viewBox="0 0 24 24"><path d="M8.6 7L4 12l4.6 5 1.4-1.4L6.8 12 10 8.4zm6.8 0L14 8.4l3.2 3.6-3.2 3.6 1.4 1.4L20 12z"/></svg><span>Script</span></button>
        <button class="tb-b" data-act="insertObject" title="Insert any object (Ctrl+I)"><svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg><span>Object</span></button>
        <button class="tb-b" data-act="import" title="Import models, pictures, scripts and Roblox files"><svg viewBox="0 0 24 24"><path d="M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM4 18h16v2H4z"/></svg><span>Import</span></button>
      </div>
      <div class="tb-g">
        <label class="tb-color" title="Colour"><input type="color" id="colorIn" value="#a3a2a5"><span>Color</span></label>
        <select id="matIn" title="Material"></select>
        <button class="tb-b" data-act="anchor" title="Anchor (keep still)"><svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 1 1 5.8V9h3v2h-3v8.9A7 7 0 0 0 19 13h-2l3-4 3 4h-2a9 9 0 0 1-18 0H1l3-4 3 4H5a7 7 0 0 0 6 6.9V11H8V9h3V7.8A3 3 0 0 1 12 2zm0 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg><span>Anchor</span></button>
        <button class="tb-b" data-act="group" title="Group (Ctrl+G)"><svg viewBox="0 0 24 24"><path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h8v8h-8zm2 2v4h4v-4z"/></svg><span>Group</span></button>
      </div>
      <div class="tb-sp"></div>
      <div class="tb-g">
        <button class="tb-play" data-act="play" title="Play test (F5)"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg><span>Play</span></button>
        <button class="tb-b" data-act="save" title="Save (Ctrl+S)"><svg viewBox="0 0 24 24"><path d="M5 3h11l4 4v14H4V3zm1 2v14h12V7.8L15.2 5H15v4H7V5zm3 0v2h4V5zm3 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg><span>Save</span></button>
        <button class="tb-pub" data-act="publish" title="Publish to Game District"><svg viewBox="0 0 24 24"><path d="M12 3l5 5h-3v6h-4V8H7zM5 16h2v3h10v-3h2v5H5z"/></svg><span>Publish</span></button>
      </div>
    </div>
    <div class="main">
      <aside class="side left">
        <div class="ph">Toolbox</div>
        <input class="tbx-q" placeholder="Search the toolbox">
        <div class="tbx-cats"></div>
        <div class="tbx"></div>
        <div class="tbx-tip">Click to add where you're looking, or drag into the world.</div>
      </aside>
      <div class="center">
        <div class="tabs"><div class="tab on" data-tab="place"><i>◎</i><span class="tab-n">Place</span></div></div>
        <div class="stage">
          <div class="vp"><canvas class="vp-cv" tabindex="0"></canvas><div class="vp-help">Right-drag to look · WASD + Q/E to fly · Scroll to zoom · F to focus</div><div class="vp-drop">Drop to import</div></div>
          <div class="code" hidden><div class="code-gut"></div><div class="code-w"><pre class="code-hl"></pre><textarea class="code-ta" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div><div class="code-st"></div></div>
          <div class="playhost" hidden></div>
        </div>
        <div class="out"><div class="out-h"><b>Output</b><span class="out-n"></span><button data-act="clearOut">Clear</button><button data-act="toggleOut" class="out-t">▾</button></div><div class="out-b"></div></div>
      </div>
      <aside class="side right">
        <div class="ex"><div class="ph">Explorer<input class="ex-q" placeholder="Filter"></div><div class="ex-t" tabindex="0"></div></div>
        <div class="split"></div>
        <div class="pr"><div class="ph">Properties<span class="pr-c"></span></div><div class="pr-b"></div></div>
      </aside>
    </div>
    <div class="sb"><span class="sb-file"></span><span class="sb-sel"></span><span class="sb-sp"></span><span class="sb-parts"></span><span class="sb-user"></span></div>
  </div>
  <div class="toasts"></div>`;

  const ed = $('#ed'), cv = $('.vp-cv'), vpEl = $('.vp'), outB = $('.out-b'), exT = $('.ex-t'), prB = $('.pr-b');

  /* ============================================================== small UI helpers ============================================================== */
  function toast(title, body = '', kind = 'info') {
    const d = document.createElement('div'); d.className = 'toast k-' + kind; d.innerHTML = `<b>${esc(title)}</b>${body ? `<span>${esc(body)}</span>` : ''}`;
    $('.toasts').appendChild(d); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }, 3600);
  }
  function log(kind, text) {
    const d = document.createElement('div'), t = new Date();
    d.className = 'k-' + kind; d.innerHTML = `<i>${t.toTimeString().slice(0, 8)}</i>${esc(text)}`;
    outB.appendChild(d); while (outB.children.length > 500) outB.firstChild.remove(); outB.scrollTop = outB.scrollHeight;
    if (kind === 'error') { const n = $('.out-n'); n.textContent = '●'; }
  }
  let menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
  function menu(x, y, items) {
    closeMenu();
    const m = menuEl = document.createElement('div'); m.className = 'menu';
    m.innerHTML = items.map((it, n) => it === '-' ? '<hr>' : `<div class="mi${it.disabled ? ' off' : ''}" data-n="${n}">${it.check != null ? `<i>${it.check ? '✓' : ''}</i>` : '<i></i>'}<span>${esc(it.label)}</span><kbd>${esc(it.key || '')}</kbd></div>`).join('');
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 4)) + 'px'; m.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 4)) + 'px';
    m.addEventListener('pointerdown', e => e.stopPropagation());
    m.addEventListener('click', e => { const el = e.target.closest('.mi'); if (!el || el.classList.contains('off')) return; const it = items[+el.dataset.n]; closeMenu(); it.act && it.act(); });
  }
  addEventListener('pointerdown', closeMenu); addEventListener('blur', closeMenu);
  function dialog({ title, body, buttons = [], wide, onOpen }) {
    const bg = document.createElement('div'); bg.className = 'dlg-bg';
    bg.innerHTML = `<div class="dlg${wide ? ' wide' : ''}"><div class="dlg-h">${esc(title)}<button class="dlg-x" title="Close">✕</button></div><div class="dlg-b">${body}</div><div class="dlg-f">${buttons.map((b, n) => `<button class="${b.primary ? 'pri' : ''}${b.danger ? ' dan' : ''}" data-n="${n}">${esc(b.label)}</button>`).join('')}</div></div>`;
    document.body.appendChild(bg);
    const close = () => { bg.remove(); document.removeEventListener('keydown', key, true); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);
    $('.dlg-x', bg).onclick = close;
    bg.addEventListener('pointerdown', e => { if (e.target === bg) close(); });
    $$('.dlg-f button', bg).forEach(b => b.onclick = async () => { const bt = buttons[+b.dataset.n]; if (bt.act) { const keep = await bt.act(bg); if (keep === true) return; } close(); });
    if (onOpen) onOpen(bg, close);
    const f = $('input,textarea,select', bg); if (f) setTimeout(() => f.focus(), 30);
    return close;
  }
  const ask = (title, text, buttons) => new Promise(res => { let done = false; const c = dialog({ title, body: `<p>${esc(text)}</p>`, buttons: buttons.map(b => Object.assign({}, b, { act: () => { done = true; res(b.value); } })) }); const iv = setInterval(() => { if (!document.body.contains($('.dlg-bg'))) { clearInterval(iv); if (!done) res(null); } }, 200); return c; });
  const prompt1 = (title, label, value = '') => new Promise(res => {
    let v = null;
    dialog({ title, body: `<label class="fld"><span>${esc(label)}</span><input class="p1" value="${esc(value)}"></label>`, buttons: [{ label: 'Cancel' }, { label: 'OK', primary: true, act: bg => { v = $('.p1', bg).value; } }],
      onOpen: (bg, close) => { const i = $('.p1', bg); i.select(); i.onkeydown = e => { if (e.key === 'Enter') { v = i.value; close(); } }; const mo = new MutationObserver(() => { if (!document.body.contains(bg)) { mo.disconnect(); res(v); } }); mo.observe(document.body, { childList: true }); } });
  });
  function pickFile(accept, asData) {
    return new Promise(res => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept;
      inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return res(null); readFileObj(f, asData).then(res, () => res(null)); };
      inp.click();
    });
  }
  function readFileObj(f, asData) {
    return new Promise((res, rej) => {
      const ext = (f.name.split('.').pop() || '').toLowerCase(), bin = asData || /^(png|jpe?g|webp|gif)$/.test(ext);
      if (f.size > 60e6) return rej(new Error('That file is too big (over 60 MB).'));
      const r = new FileReader(); r.onerror = () => rej(r.error);
      r.onload = () => res({ name: f.name, ext, text: bin ? null : r.result, dataUrl: bin ? r.result : null });
      if (bin) r.readAsDataURL(f); else r.readAsText(f);
    });
  }
  function download(name, text, type = 'application/json') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function shrinkImage(dataUrl, max = 512) {
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const alpha = /^data:image\/(png|gif|webp)/.test(dataUrl);
        res(c.toDataURL(alpha ? 'image/png' : 'image/jpeg', 0.86));
      };
      img.onerror = () => res(null); img.src = dataUrl;
    });
  }

  /* ============================================================== state ============================================================== */
  const S = { path: null, key: null, file: '', meta: {}, dirty: false, tool: 'translate', space: 'world', snap: true, snapMove: 1, snapRot: 15, grid: true };
  let w = null, sel = [], playing = null;
  let exDirty = true, prDirty = true, olDirty = true;
  const expanded = new Set();

  /* ============================================================== viewport ============================================================== */
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const cam = new T.PerspectiveCamera(70, 1, 0.1, 5000);
  const C = { yaw: Math.PI, pitch: -0.35, keys: {}, look: false, hover: false };
  cam.position.set(0, 18, -36);
  const grid = new T.GridHelper(1024, 256, 0x7c8499, 0x4b5263); grid.material.transparent = true; grid.material.opacity = 0.28; grid.material.depthWrite = false; grid.position.y = 0.03;
  const pivot = new T.Object3D(); pivot.rotation.order = 'YXZ';
  const selG = new T.Group();
  const olMat = new T.LineBasicMaterial({ color: 0x38bdf8, depthTest: false, transparent: true, opacity: 0.95 });
  const olMat2 = new T.LineBasicMaterial({ color: 0x7dd3fc, depthTest: false, transparent: true, opacity: 0.45 });
  const TC = new window.TransformControls(cam, cv); TC.setSize(0.95);

  function resize() { const r = vpEl.getBoundingClientRect(); if (!r.width || !r.height) return; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(vpEl);
  const fwd = () => new T.Vector3(0, 0, -1).applyEuler(cam.rotation);

  function setWorld(place) {
    if (w) { try { w.dispose(); } catch (e) {} }
    TC.detach();
    w = new GDE.World({ onEvent: onWorld });
    w.load(place || { tree: { c: 'DataModel', n: 'Game' } });
    w.scene.add(grid, pivot, selG, TC);
    grid.visible = S.grid;
    sel = sel.map(i => w.get(i.id)).filter(i => i && i.alive);
    exDirty = prDirty = olDirty = true;
  }
  function onWorld(kind, i, a) {
    if (kind === 'event') { if (a === 'ChildAdded' || a === 'ChildRemoved') exDirty = true; return; }
    if (kind === 'changed') {
      if (a === 'Name' || a === 'Parent') exDirty = true;
      if (sel.length && sel.some(s => s === i || i.isDescendantOf(s))) { prDirty = true; if (a === 'Position' || a === 'Size' || a === 'Orientation' || a === 'Parent') olDirty = true; }
      if (a === 'Color' && i.isA('BasePart')) exDirty = true;
      return;
    }
    if (kind === 'destroyed') { if (sel.includes(i)) { sel = sel.filter(s => s !== i); prDirty = olDirty = true; } closeScript(i.id, true); }
  }

  // outlines of the selection
  function drawOutline() {
    olDirty = false;
    selG.children.slice().forEach(o => { o.geometry.dispose(); selG.remove(o); });
    let n = 0;
    sel.forEach(s => {
      const parts = s.isA('BasePart') ? [s] : s.descendants().filter(d => d.isA('BasePart'));
      parts.forEach(p => {
        if (n++ > 600) return;
        const sz = p.p.Size, g = new T.EdgesGeometry(new T.BoxGeometry(sz[0] + 0.06, sz[1] + 0.06, sz[2] + 0.06));
        const l = new T.LineSegments(g, s === p ? olMat : olMat2); l.renderOrder = 999;
        l.position.set(...p.p.Position); l.quaternion.copy(quatOf(p.p.Orientation)); selG.add(l);
      });
    });
    syncPivot();
  }
  function movable() {
    const out = new Set();
    sel.forEach(s => { if (s.isA('BasePart')) out.add(s); else if (w.inWorkspace(s)) s.descendants().forEach(d => { if (d.isA('BasePart')) out.add(d); }); });
    return [...out];
  }
  function boundsOf(parts) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    parts.forEach(p => { const o = w.obb(p); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], o.min[k]); mx[k] = Math.max(mx[k], o.max[k]); } });
    return { mn, mx, c: mn.map((v, k) => (v + mx[k]) / 2), size: mn.map((v, k) => mx[k] - v) };
  }
  let drag = null;
  function syncPivot() {
    if (drag) return;
    const parts = movable();
    if (!parts.length || S.tool === 'select' || playing) { TC.detach(); return; }
    if (parts.length === 1 && sel.length === 1 && sel[0].isA('BasePart')) { pivot.position.set(...parts[0].p.Position); pivot.quaternion.copy(quatOf(parts[0].p.Orientation)); }
    else { const b = boundsOf(parts); pivot.position.set(...b.c); pivot.quaternion.identity(); }
    pivot.scale.set(1, 1, 1);
    TC.setMode(S.tool); TC.setSpace(S.space === 'local' ? 'local' : 'world');
    TC.setRotationSnap(S.snap ? S.snapRot * D2R : null);
    TC.setTranslationSnap(null); TC.setScaleSnap(null);
    if (TC.object !== pivot) TC.attach(pivot);
  }
  TC.addEventListener('mouseDown', () => {
    const parts = movable();
    drag = { p0: pivot.position.clone(), q0: pivot.quaternion.clone(), items: parts.map(i => ({ i, pos: i.p.Position.slice(), size: i.p.Size.slice(), q: quatOf(i.p.Orientation) })) };
  });
  TC.addEventListener('objectChange', () => {
    if (!drag) return;
    const mode = TC.getMode();
    if (mode === 'translate') {
      const d = pivot.position.clone().sub(drag.p0);
      if (S.snap) { const s = S.snapMove; d.set(Math.round(d.x / s) * s, Math.round(d.y / s) * s, Math.round(d.z / s) * s); pivot.position.copy(drag.p0).add(d); }
      drag.items.forEach(o => w.set(o.i, 'Position', [r3(o.pos[0] + d.x), r3(o.pos[1] + d.y), r3(o.pos[2] + d.z)]));
    } else if (mode === 'rotate') {
      const dq = pivot.quaternion.clone().multiply(drag.q0.clone().invert());
      drag.items.forEach(o => {
        const v = new T.Vector3(...o.pos).sub(drag.p0).applyQuaternion(dq).add(drag.p0);
        const e = new T.Euler().setFromQuaternion(dq.clone().multiply(o.q), 'YXZ');
        w.set(o.i, 'Position', [r3(v.x), r3(v.y), r3(v.z)]);
        w.set(o.i, 'Orientation', [e.x, e.y, e.z].map(a => Math.round(a * R2D * 100) / 100 || 0));
      });
    } else if (mode === 'scale') {
      const s = [Math.abs(pivot.scale.x), Math.abs(pivot.scale.y), Math.abs(pivot.scale.z)];
      const single = sel.length === 1 && sel[0].isA('BasePart');
      drag.items.forEach(o => {
        const size = o.size.map((v, k) => { if (Math.abs(s[k] - 1) < 1e-6) return v; let n = v * s[k]; if (S.snap) n = Math.max(S.snapMove, Math.round(n / S.snapMove) * S.snapMove); return r3(Math.max(0.05, n)); });
        w.set(o.i, 'Size', size);
        if (!single) { const v = new T.Vector3(...o.pos).sub(drag.p0).multiply(new T.Vector3(...s)).add(drag.p0); w.set(o.i, 'Position', [r3(v.x), r3(v.y), r3(v.z)]); }
      });
    }
    olDirty = true; prDirty = true;
  });
  TC.addEventListener('mouseUp', () => { if (!drag) return; drag = null; pivot.scale.set(1, 1, 1); olDirty = true; commit(); });

  // picking
  const ray = new T.Raycaster();
  function pickAt(x, y, all) {
    const r = cv.getBoundingClientRect();
    cam.rotation.set(C.pitch, C.yaw, 0, 'YXZ'); cam.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), cam);
    const meshes = []; w.parts.forEach(p => { if (p.mesh && (all || !p.p.Locked)) meshes.push(p.mesh); });
    const hits = ray.intersectObjects(meshes, true);
    for (const h of hits) { let o = h.object; if (!o.visible && !(h.object.parent && h.object.parent.userData.inst && h.object.parent.userData.inst.p.Transparency >= 1)) continue; while (o && !o.userData.inst) o = o.parent; if (o) return { inst: o.userData.inst, point: h.point }; }
    return null;
  }
  // a point to put new things: what you're looking at, or the ground in front of you
  function dropPoint(x, y) {
    const r = cv.getBoundingClientRect();
    if (x == null) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    const h = pickAt(x, y, true);
    if (h && h.point.distanceTo(cam.position) < 400) return h.point;
    const d = ray.ray.direction;
    if (d.y < -0.05) { const t = -cam.position.y / d.y; if (t > 0 && t < 400) return cam.position.clone().addScaledVector(d, t); }
    return cam.position.clone().addScaledVector(fwd(), 30);
  }
  function topModel(i) {
    let best = i;
    for (let x = i.parent; x && x !== w.svc.Workspace; x = x.parent) if (x.cls === 'Model') best = x;
    return best;
  }
  let down = null;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    cv.focus();
    down = { x: e.clientX, y: e.clientY, b: e.button, gizmo: e.button === 0 && TC.object && TC.axis != null, moved: false };
    if (e.button === 2 || e.button === 1) { C.look = e.button === 2; C.pan = e.button === 1; cv.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  cv.addEventListener('pointermove', e => {
    if (!down) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) down.moved = true;
    if (C.look) { C.yaw -= e.movementX * 0.0045; C.pitch = Math.max(-1.55, Math.min(1.55, C.pitch - e.movementY * 0.0045)); }
    if (C.pan) { const right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); cam.position.addScaledVector(right, -e.movementX * 0.08).addScaledVector(up, e.movementY * 0.08); }
  });
  cv.addEventListener('pointerup', e => {
    const d = down; down = null; C.look = C.pan = false;
    if (!d || playing) return;
    if (d.b === 0 && !d.moved && !d.gizmo && !drag) {
      const h = pickAt(e.clientX, e.clientY);
      const target = h ? (e.altKey ? h.inst : topModel(h.inst)) : null;
      if (e.ctrlKey || e.shiftKey) { if (target) select(sel.includes(target) ? sel.filter(s => s !== target) : sel.concat(target)); }
      else select(target ? [target] : []);
    }
    if (d.b === 2 && !d.moved) {
      const h = pickAt(e.clientX, e.clientY);
      if (h) { const t = e.altKey ? h.inst : topModel(h.inst); if (!sel.includes(t)) select([t]); }
      menu(e.clientX, e.clientY, contextItems());
    }
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const step = (e.shiftKey ? 1.5 : 6) * Math.sign(-e.deltaY); cam.position.addScaledVector(fwd(), step); }, { passive: false });
  vpEl.addEventListener('pointerenter', () => C.hover = true); vpEl.addEventListener('pointerleave', () => C.hover = false);

  function focusSel() {
    const parts = sel.length ? movable() : [];
    if (!parts.length) return;
    const b = boundsOf(parts), r = Math.max(4, Math.hypot(...b.size) * 0.75);
    const c = new T.Vector3(...b.c);
    cam.position.copy(c).addScaledVector(fwd(), -r * 1.6);
  }

  // edit loop
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (ed.hidden || playing || !w) return;
    // fly
    const k = C.keys, active = C.look || C.hover || document.activeElement === cv;
    if (active && !anyCtrl) {
      const sp = (k.ShiftLeft || k.ShiftRight ? 12 : 48) * dt, f = fwd(), right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
      if (k.KeyW) cam.position.addScaledVector(f, sp); if (k.KeyS) cam.position.addScaledVector(f, -sp);
      if (k.KeyD) cam.position.addScaledVector(right, sp); if (k.KeyA) cam.position.addScaledVector(right, -sp);
      if (k.KeyE) cam.position.y += sp; if (k.KeyQ) cam.position.y -= sp;
    }
    cam.rotation.set(C.pitch, C.yaw, 0, 'YXZ');
    if (exDirty) drawExplorer();
    if (prDirty) drawProps();
    if (olDirty) drawOutline();
    const f = fwd(); w.followSun(cam.position.x + f.x * 40, Math.max(0, cam.position.y + f.y * 40), cam.position.z + f.z * 40);
    R.render(w.scene, cam);
  }
  let anyCtrl = false;
  requestAnimationFrame(frame);

  /* ============================================================== history ============================================================== */
  const H = { stack: [], i: -1 };
  function snapshot() { return JSON.stringify(w.toPlace()); }
  function resetHistory() { H.stack = [snapshot()]; H.i = 0; }
  function commit() {
    const s = snapshot(); if (H.stack[H.i] === s) return;
    H.stack = H.stack.slice(0, H.i + 1); H.stack.push(s); if (H.stack.length > 80) H.stack.shift(); H.i = H.stack.length - 1;
    setDirty(true);
  }
  function restore(json) { const ids = sel.map(i => i.id); setWorld(JSON.parse(json)); sel = ids.map(id => w.get(id)).filter(Boolean); refreshScripts(); setDirty(true); }
  function undo() { if (H.i <= 0) return toast('Nothing to undo'); H.i--; restore(H.stack[H.i]); }
  function redo() { if (H.i >= H.stack.length - 1) return toast('Nothing to redo'); H.i++; restore(H.stack[H.i]); }
  function setDirty(v) { S.dirty = v; updateTitle(); if (v) autosave(); }
  let autoT = 0;
  function autosave() { clearTimeout(autoT); autoT = setTimeout(() => { if (!w) return; LS.set('autosave', { t: Date.now(), file: S.file, path: S.path, place: currentPlace() }); }, 1500); }
  function updateTitle() {
    const n = S.file || S.meta.name || 'Untitled';
    $('.sb-file').textContent = n + (S.dirty ? ' • unsaved' : '');
    document.title = n + (S.dirty ? ' •' : '') + ' – Game District Builder';
    if (desk) desk.setTitle(document.title);
  }
  addEventListener('beforeunload', e => { if (S.dirty && !ed.hidden) { e.preventDefault(); e.returnValue = ''; } });

  /* ============================================================== selection & edits ============================================================== */
  function select(list) {
    sel = [...new Set(list.filter(Boolean))];
    sel.forEach(s => { for (let x = s.parent; x; x = x.parent) expanded.add(x.id); });
    exDirty = prDirty = olDirty = true; scrollSel = true;
    $('.sb-sel').textContent = sel.length ? (sel.length === 1 ? sel[0].cls + ' “' + sel[0].name + '”' : sel.length + ' selected') : '';
    if (sel.length === 1) { $('#colorIn').value = sel[0].isA('BasePart') ? sel[0].p.Color : $('#colorIn').value; if (sel[0].isA('BasePart')) $('#matIn').value = sel[0].p.Material; }
  }
  let scrollSel = false;
  const isService = i => !!(GDE.CLS[i.cls] && GDE.CLS[i.cls].service) || i.cls === 'DataModel';
  const editable = () => sel.filter(i => !isService(i) && i.cls !== 'StarterPlayerScripts' && i.cls !== 'StarterCharacterScripts');
  function insertNode(node, parent) {
    const i = w.make(node.c, node.n); if (!i) return null;
    const types = GDE.propsOf(i.cls);
    if (node.p) for (const k in node.p) { const v = node.p[k]; if (types[k] === 'inst' || (typeof v === 'string' && v[0] === '@' && types[k] === 'inst')) continue; i.p[k] = clone(v); }
    if (i.isA('BaseScript') && i.p.Disabled) i.p.Enabled = false;
    if (node.a) i.attrs = clone(node.a);
    (node.k || []).forEach(k => { const c = insertNode(k, null); if (c) { c.parent = i; i.kids.push(c); } });
    if (parent) w.setParent(i, parent);
    return i;
  }
  function partsIn(i) { return i.isA('BasePart') ? [i].concat(i.descendants().filter(d => d.isA('BasePart'))) : i.descendants().filter(d => d.isA('BasePart')); }
  function placeAt(i, pt) {
    const parts = partsIn(i); if (!parts.length) return;
    const b = boundsOf(parts), off = [Math.round(pt.x - b.c[0]), Math.round(pt.y - b.mn[1] * 1) , Math.round(pt.z - b.c[2])];
    // the bottom sits on what you were looking at (snapped), so things stack neatly
    const bottom = S.snap ? Math.round(pt.y / S.snapMove) * S.snapMove : pt.y;
    off[1] = r3(bottom - b.mn[1]);
    parts.forEach(p => w.set(p, 'Position', [r3(p.p.Position[0] + off[0]), r3(p.p.Position[1] + off[1]), r3(p.p.Position[2] + off[2])]));
  }
  function targetParent(fallback) {
    const s = sel[0];
    if (s && !s.isA('BasePart') && !s.isA('BaseScript') && !s.isA('ValueBase')) return s;
    if (s && s.parent && s.parent !== w.root) return s.parent;
    return fallback || w.svc.Workspace;
  }
  function insertPart(kind, at) {
    let node;
    if (kind === 'Wedge') node = { c: 'WedgePart', n: 'Wedge', p: { Size: [4, 2, 4] } };
    else if (kind === 'Truss') node = { c: 'TrussPart', n: 'Truss', p: { Size: [2, 10, 2] } };
    else if (kind === 'Spawn') node = { c: 'SpawnLocation', n: 'SpawnLocation', p: {} };
    else if (kind === 'Ball') node = { c: 'Part', n: 'Ball', p: { Shape: 'Ball', Size: [4, 4, 4] } };
    else if (kind === 'Cylinder') node = { c: 'Part', n: 'Cylinder', p: { Shape: 'Cylinder', Size: [2, 4, 4] } };
    else node = { c: 'Part', n: 'Part', p: { Size: [4, 1, 2] } };
    node.p.Anchored = true;
    if (node.c !== 'SpawnLocation' && node.c !== 'TrussPart') node.p.Color = $('#colorIn').value;
    let par = targetParent(); if (!w.inWorkspace(par)) par = w.svc.Workspace;
    const pt = at || dropPoint();
    const i = insertNode(node, par); placeAt(i, pt); select([i]); commit();
    return i;
  }
  function insertScript(cls = 'Script') {
    const s = sel[0];
    let par = s && !isService(s) ? s : (cls === 'LocalScript' ? w.svc.StarterPlayer.find('StarterPlayerScripts') : cls === 'ModuleScript' ? w.svc.ReplicatedStorage : w.svc.ServerScriptService);
    if (s && (s.cls === 'ServerScriptService' || s.cls === 'ReplicatedStorage' || s.cls === 'StarterGui' || s.cls === 'Workspace' || s.cls === 'ServerStorage' || s.cls === 'ReplicatedFirst' || s.cls === 'StarterPack')) par = s;
    const src = cls === 'ModuleScript' ? 'local module = {}\n\nreturn module\n' : 'print("Hello world!")\n';
    const i = insertNode({ c: cls, n: cls, p: { Source: src } }, par); select([i]); commit(); openScript(i);
  }
  function insertToolbox(n, at) {
    const it = GDB_T.TOOLBOX[n]; if (!it) return;
    const node = it.make(), pt = at || dropPoint();
    let par;
    if (it.where === 'StarterPlayerScripts') par = w.svc.StarterPlayer.find('StarterPlayerScripts');
    else if (it.where) par = w.svc[it.where];
    else par = w.svc.Workspace;
    const i = insertNode(node, par);
    if (!i) return;
    if (!it.where) placeAt(i, pt);
    select([i]); commit();
    log('info', `Added ${it.name}` + (it.where ? ` to ${it.where}` : ''));
    const scr = [i].concat(i.descendants()).find(x => x.isA('BaseScript') || x.cls === 'ModuleScript');
    if (scr) openScript(scr);
  }
  function del() {
    const list = editable(); if (!list.length) return;
    list.forEach(i => w.destroy(i)); select([]); commit();
  }
  function duplicate() {
    const list = editable(); if (!list.length) return;
    const out = list.map(i => { const c = w.clone(i); w.setParent(c, i.parent); return c; });
    // Roblox-style: copies go on top so they don't overlap
    out.forEach(c => { const parts = partsIn(c); if (!parts.length) return; const b = boundsOf(parts); parts.forEach(p => w.set(p, 'Position', [p.p.Position[0], r3(p.p.Position[1] + b.size[1]), p.p.Position[2]])); });
    select(out); commit();
  }
  let clip = null;
  function copy() { const list = editable(); if (!list.length) return; clip = list.map(i => w.serialize(i)); toast('Copied', list.length + ' item' + (list.length > 1 ? 's' : '')); }
  function cut() { copy(); del(); }
  function paste(into) {
    if (!clip) return;
    const par = into && sel[0] && !sel[0].isA('BaseScript') ? sel[0] : targetParent();
    const out = clip.map(n => insertNode(clone(n), par)).filter(Boolean);
    if (!into) { const pt = dropPoint(); out.forEach(i => { if (w.inWorkspace(i)) placeAt(i, pt); }); }
    select(out); commit();
  }
  function group() {
    const list = editable(); if (!list.length) return;
    const par = list[0].parent, m = w.make('Model', 'Model');
    w.setParent(m, par); list.forEach(i => w.setParent(i, m)); select([m]); commit();
  }
  function ungroup() {
    const out = [];
    editable().filter(i => i.cls === 'Model' || i.cls === 'Folder').forEach(m => { const par = m.parent; m.kids.slice().forEach(k => { w.setParent(k, par); out.push(k); }); w.destroy(m); });
    if (out.length) { select(out); commit(); }
  }
  function setProp(list, k, v) { list.forEach(i => { if (k in i.p || k === 'Name' || GDE.propsOf(i.cls)[k]) w.set(i, k, clone(v)); }); exDirty = true; olDirty = true; commit(); }
  function anchorToggle() { const parts = movable(); if (!parts.length) return; const v = !parts.every(p => p.p.Anchored); parts.forEach(p => w.set(p, 'Anchored', v)); commit(); toast(v ? 'Anchored' : 'Unanchored', parts.length + ' part' + (parts.length > 1 ? 's' : '')); }
  function rotate90(axis) { const parts = movable(); if (!parts.length) return; const s = S.tool; drag = null; const c = boundsOf(parts).c, q = new T.Quaternion().setFromAxisAngle(axis, Math.PI / 2);
    parts.forEach(p => { const v = new T.Vector3(...p.p.Position).sub(new T.Vector3(...c)).applyQuaternion(q).add(new T.Vector3(...c)); const e = new T.Euler().setFromQuaternion(q.clone().multiply(quatOf(p.p.Orientation)), 'YXZ'); w.set(p, 'Position', [r3(v.x), r3(v.y), r3(v.z)]); w.set(p, 'Orientation', [e.x, e.y, e.z].map(a => Math.round(a * R2D * 100) / 100 || 0)); });
    olDirty = true; commit(); S.tool = s; }

  /* ============================================================== explorer ============================================================== */
  const ICON = { Workspace: ['◎', '#38bdf8'], Players: ['☺', '#f472b6'], Lighting: ['☀', '#facc15'], ReplicatedFirst: ['⇥', '#a78bfa'], ReplicatedStorage: ['▤', '#a78bfa'], ServerScriptService: ['{}', '#34d399'], ServerStorage: ['▤', '#34d399'], StarterGui: ['▣', '#60a5fa'], StarterPack: ['⚒', '#f59e0b'], StarterPlayer: ['☺', '#f472b6'], StarterPlayerScripts: ['▸', '#60a5fa'], StarterCharacterScripts: ['▸', '#f472b6'], Teams: ['⚑', '#fb7185'], SoundService: ['♪', '#22d3ee'], Chat: ['✉', '#94a3b8'], TextChatService: ['✉', '#94a3b8'],
    Model: ['◆', '#c084fc'], Folder: ['▰', '#fbbf24'], Script: ['S', '#34d399'], LocalScript: ['L', '#60a5fa'], ModuleScript: ['M', '#a78bfa'], SpawnLocation: ['⊕', '#e2e8f0'], Humanoid: ['☺', '#f472b6'], Sound: ['♪', '#22d3ee'], Tool: ['⚒', '#f59e0b'], Team: ['⚑', '#fb7185'], Configuration: ['⚙', '#94a3b8'], Attachment: ['+', '#4ade80'], WeldConstraint: ['⌁', '#94a3b8'], Weld: ['⌁', '#94a3b8'], Fire: ['♨', '#f97316'], Smoke: ['☁', '#cbd5e1'], Sparkles: ['✧', '#a78bfa'], ParticleEmitter: ['✺', '#f0abfc'], RemoteEvent: ['⇆', '#facc15'], RemoteFunction: ['⇆', '#fb923c'], BindableEvent: ['⇄', '#facc15'], BindableFunction: ['⇄', '#fb923c'], Animation: ['▶', '#f472b6'] };
  function icon(i) {
    let v = ICON[i.cls];
    if (!v) { if (i.isA('BasePart')) v = [i.cls === 'TrussPart' ? '#' : i.cls === 'WedgePart' ? '◢' : i.cls === 'MeshPart' ? '⬢' : i.p.Shape === 'Ball' ? '●' : '■', i.p.Color || '#a3a2a5']; else if (i.isA('ValueBase')) v = ['=', '#fbbf24']; else if (i.isA('Light')) v = ['✦', '#fde047']; else if (i.isA('GuiObject') || i.isA('LayerCollector')) v = ['▭', '#60a5fa']; else if (i.isA('Decal')) v = ['▨', '#f9a8d4']; else v = ['•', '#94a3b8']; }
    return `<i class="ic" style="color:${esc(v[1])}">${v[0]}</i>`;
  }
  const visibleKids = i => i.kids.filter(k => !k.runtime);
  function drawExplorer() {
    exDirty = false;
    if (!w) return;
    const q = $('.ex-q').value.trim().toLowerCase(), rows = [], sset = new Set(sel);
    if (q) {
      w.root.descendants().filter(i => !i.runtime && i.name.toLowerCase().includes(q)).slice(0, 400).forEach(i => rows.push(`<div class="ex-r${sset.has(i) ? ' on' : ''}" data-id="${i.id}" draggable="true" style="padding-left:8px"><b class="tw"></b>${icon(i)}<span class="nm">${esc(i.name)}</span><em>${esc(i.parent ? i.parent.name : '')}</em></div>`));
    } else {
      const walk = (i, d) => {
        const kids = visibleKids(i), open = expanded.has(i.id);
        rows.push(`<div class="ex-r${sset.has(i) ? ' on' : ''}${isService(i) ? ' svc' : ''}" data-id="${i.id}" draggable="${!isService(i)}" style="padding-left:${d * 14 + 4}px"><b class="tw">${kids.length ? (open ? '▾' : '▸') : ''}</b>${icon(i)}<span class="nm">${esc(i.name)}</span></div>`);
        if (open && rows.length < 3000) kids.forEach(k => walk(k, d + 1));
      };
      visibleKids(w.root).forEach(s => walk(s, 0));
    }
    const st = exT.scrollTop; exT.innerHTML = rows.join(''); exT.scrollTop = st;
    if (scrollSel && sel[0]) { const r = $(`.ex-r[data-id="${sel[0].id}"]`, exT); if (r) r.scrollIntoView({ block: 'nearest' }); }
    scrollSel = false;
    $('.sb-parts').textContent = w.parts.size + ' parts';
  }
  $('.ex-q').addEventListener('input', () => exDirty = true);
  exT.addEventListener('click', e => {
    const r = e.target.closest('.ex-r'); if (!r) return;
    const i = w.get(+r.dataset.id); if (!i) return;
    if (e.target.classList.contains('tw')) { expanded.has(i.id) ? expanded.delete(i.id) : expanded.add(i.id); exDirty = true; return; }
    if (e.ctrlKey) select(sel.includes(i) ? sel.filter(s => s !== i) : sel.concat(i));
    else if (e.shiftKey && sel.length) { const rows = $$('.ex-r', exT).map(x => +x.dataset.id), a = rows.indexOf(sel[sel.length - 1].id), b = rows.indexOf(i.id); const [lo, hi] = a < b ? [a, b] : [b, a]; select(rows.slice(lo, hi + 1).map(id => w.get(id))); }
    else select([i]);
  });
  exT.addEventListener('dblclick', e => {
    const r = e.target.closest('.ex-r'); if (!r || e.target.classList.contains('tw')) return;
    const i = w.get(+r.dataset.id); if (!i) return;
    if (i.isA('BaseScript') || i.cls === 'ModuleScript') openScript(i);
    else if (!isService(i)) rename(i);
  });
  exT.addEventListener('contextmenu', e => {
    e.preventDefault();
    const r = e.target.closest('.ex-r'); const i = r && w.get(+r.dataset.id);
    if (i && !sel.includes(i)) select([i]);
    menu(e.clientX, e.clientY, contextItems());
  });
  let dragIds = null;
  exT.addEventListener('dragstart', e => { const r = e.target.closest('.ex-r'); if (!r) return; const i = w.get(+r.dataset.id); dragIds = (sel.includes(i) ? editable() : [i]).map(x => x.id); e.dataTransfer.setData('text/plain', 'gdb'); e.dataTransfer.effectAllowed = 'move'; });
  exT.addEventListener('dragover', e => { if (!dragIds) return; const r = e.target.closest('.ex-r'); $$('.ex-r.dt', exT).forEach(x => x.classList.remove('dt')); if (r) { r.classList.add('dt'); e.preventDefault(); } });
  exT.addEventListener('dragleave', e => { const r = e.target.closest('.ex-r'); if (r) r.classList.remove('dt'); });
  exT.addEventListener('drop', e => {
    e.preventDefault(); const r = e.target.closest('.ex-r'); $$('.ex-r.dt', exT).forEach(x => x.classList.remove('dt'));
    if (!r || !dragIds) return; const to = w.get(+r.dataset.id); let moved = 0;
    dragIds.map(id => w.get(id)).filter(Boolean).forEach(i => { const err = w.setParent(i, to); if (err) log('warn', err); else moved++; });
    dragIds = null; if (moved) { expanded.add(to.id); commit(); }
  });
  exT.addEventListener('dragend', () => { dragIds = null; });
  exT.addEventListener('keydown', e => {
    if (!sel.length) return;
    if (e.key === 'F2') { e.preventDefault(); rename(sel[0]); }
    if (e.key === 'ArrowRight') { expanded.add(sel[0].id); exDirty = true; }
    if (e.key === 'ArrowLeft') { if (expanded.has(sel[0].id)) expanded.delete(sel[0].id); else if (sel[0].parent && sel[0].parent !== w.root) select([sel[0].parent]); exDirty = true; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const rows = $$('.ex-r', exT).map(x => +x.dataset.id), n = rows.indexOf(sel[0].id) + (e.key === 'ArrowDown' ? 1 : -1); if (rows[n]) select([w.get(rows[n])]); }
    if (e.key === 'Enter' && (sel[0].isA('BaseScript') || sel[0].cls === 'ModuleScript')) openScript(sel[0]);
  });
  async function rename(i) {
    const r = $(`.ex-r[data-id="${i.id}"] .nm`, exT);
    if (!r) { const v = await prompt1('Rename', 'Name', i.name); if (v != null && v.trim()) { w.set(i, 'Name', v.trim()); commit(); } return; }
    const inp = document.createElement('input'); inp.className = 'ex-ren'; inp.value = i.name; r.replaceWith(inp); inp.select(); inp.focus();
    let done = false;
    const fin = ok => { if (done) return; done = true; if (ok && inp.value.trim() && inp.value !== i.name) { w.set(i, 'Name', inp.value.trim()); commit(); } exDirty = true; prDirty = true; };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); };
    inp.onblur = () => fin(true);
  }
  function contextItems() {
    const s = sel[0], ed1 = editable().length > 0, scr = s && (s.isA('BaseScript') || s.cls === 'ModuleScript');
    return [
      { label: 'Insert Object…', key: 'Ctrl+I', act: () => insertObject() },
      { label: 'Insert Part', act: () => insertPart('Block') },
      { label: 'Insert Script', act: () => insertScript('Script') },
      { label: 'Insert LocalScript', act: () => insertScript('LocalScript') },
      '-',
      { label: 'Open Script', disabled: !scr, act: () => openScript(s) },
      { label: 'Rename', key: 'F2', disabled: !ed1, act: () => rename(s) },
      { label: 'Cut', key: 'Ctrl+X', disabled: !ed1, act: cut },
      { label: 'Copy', key: 'Ctrl+C', disabled: !ed1, act: copy },
      { label: 'Paste', key: 'Ctrl+V', disabled: !clip, act: () => paste(false) },
      { label: 'Paste Into', key: 'Ctrl+Shift+V', disabled: !clip || !s, act: () => paste(true) },
      { label: 'Duplicate', key: 'Ctrl+D', disabled: !ed1, act: duplicate },
      { label: 'Delete', key: 'Del', disabled: !ed1, act: del },
      '-',
      { label: 'Group as a Model', key: 'Ctrl+G', disabled: !ed1, act: group },
      { label: 'Ungroup', key: 'Ctrl+U', disabled: !sel.some(i => i.cls === 'Model' || i.cls === 'Folder'), act: ungroup },
      { label: 'Zoom to', key: 'F', disabled: !movable().length, act: focusSel },
      '-',
      { label: 'Save to file…', disabled: !ed1, act: exportSelection }
    ];
  }
  function exportSelection() {
    const list = editable(); if (!list.length) return;
    const place = { format: 'gdplace', v: 1, name: list[0].name, tree: { c: 'DataModel', n: 'Game', k: [{ c: 'Workspace', n: 'Workspace', k: list.map(i => w.serialize(i)) }] } };
    const text = JSON.stringify(place);
    if (desk) desk.save({ text, kind: 'place', suggested: list[0].name + '.gdplace' }).then(r => r && toast('Saved', r.name));
    else download(list[0].name + '.gdplace', text);
  }

  // Insert Object picker
  function insertObject() {
    const list = [...GDE.CREATABLE].filter(c => c !== 'StarterPlayerScripts' && c !== 'StarterCharacterScripts').sort();
    dialog({ title: 'Insert Object', wide: false,
      body: `<input class="io-q" placeholder="Search, e.g. PointLight"><div class="io-l">${list.map(c => `<div class="io-i" data-c="${c}">${icon({ cls: c, isA: b => GDE.isa(c, b), p: GDE.defaults(c) })}<span>${c}</span></div>`).join('')}</div>`,
      buttons: [{ label: 'Close' }],
      onOpen: (bg, close) => {
        const q = $('.io-q', bg);
        q.oninput = () => { const v = q.value.toLowerCase(); $$('.io-i', bg).forEach(x => x.hidden = !x.dataset.c.toLowerCase().includes(v)); };
        q.onkeydown = e => { if (e.key === 'Enter') { const f = $$('.io-i', bg).find(x => !x.hidden); if (f) f.click(); } };
        $('.io-l', bg).onclick = e => { const it = e.target.closest('.io-i'); if (!it) return; close(); insertClass(it.dataset.c); };
      } });
  }
  function insertClass(c) {
    if (GDE.isa(c, 'BasePart')) { const pt = dropPoint(), i = w.make(c, c); i.p.Anchored = true; let par = targetParent(); if (!w.inWorkspace(par)) par = w.svc.Workspace; w.setParent(i, par); placeAt(i, pt); select([i]); commit(); return; }
    if (c === 'Script' || c === 'LocalScript' || c === 'ModuleScript') return insertScript(c);
    const s = sel[0];
    let par = s && !s.isA('BaseScript') ? s : (GDE.isa(c, 'LayerCollector') ? w.svc.StarterGui : GDE.isa(c, 'GuiObject') ? w.svc.StarterGui : w.svc.Workspace);
    if (c === 'Team') par = w.svc.Teams;
    const i = w.make(c, c); w.setParent(i, par); select([i]); commit();
  }

  /* ============================================================== properties ============================================================== */
  const ENUM = { Material: GDE.MATS, PartType: ['Block', 'Ball', 'Cylinder', 'Wedge'], NormalId: ['Front', 'Back', 'Top', 'Bottom', 'Left', 'Right'],
    Font: ['SourceSans', 'SourceSansBold', 'Gotham', 'GothamBold', 'GothamBlack', 'Arial', 'ArialBold', 'Cartoon', 'Arcade', 'Code', 'FredokaOne', 'Highway', 'SciFi', 'Bangers', 'LuckiestGuy', 'Fantasy', 'Antique'],
    TextXAlignment: ['Left', 'Center', 'Right'], TextYAlignment: ['Top', 'Center', 'Bottom'], FillDirection: ['Horizontal', 'Vertical'], SortOrder: ['LayoutOrder', 'Name'], CameraType: ['Custom', 'Scriptable', 'Fixed', 'Follow', 'Track', 'Watch', 'Attach', 'Orbital'] };
  const CATS = [
    ['Data', ['Name', 'Archivable', 'Source', 'Value', 'PrimaryPart', 'Disabled', 'Enabled', 'Locked', 'Part0', 'Part1', 'Adornee']],
    ['Transform', ['Position', 'Orientation', 'Size']],
    ['Appearance', ['Color', 'Material', 'Transparency', 'Reflectance', 'CastShadow', 'Shape', 'Texture', 'Face', 'Color3', 'StudsPerTileU', 'StudsPerTileV', 'MeshData', 'TextureID', 'BackgroundColor3', 'BackgroundTransparency', 'BorderSizePixel', 'BorderColor3', 'Visible', 'ZIndex', 'Image', 'ImageColor3', 'ImageTransparency']],
    ['Text', ['Text', 'TextColor3', 'TextSize', 'TextScaled', 'Font', 'TextTransparency', 'TextStrokeTransparency', 'TextStrokeColor3', 'TextXAlignment', 'TextYAlignment', 'TextWrapped', 'RichText', 'PlaceholderText', 'ClearTextOnFocus']],
    ['Behavior', ['Anchored', 'CanCollide', 'CanTouch', 'CanQuery', 'Massless', 'Velocity']],
    ['Game District', ['KillBrick', 'Checkpoint', 'WinPad', 'SpinSpeed', 'MoveOffset', 'MoveTime', 'BouncePower', 'ConveyorSpeed', 'Disappearing', 'Collectible', 'Climbable', 'SignText', 'SignFace']]
  ];
  const HIDE = new Set(['AssemblyLinearVelocity', 'Rotation', 'CFrame', 'BrickColor', 'MeshSize', 'IsPlaying', 'TimePosition', 'MoveDirection', 'LocalPlayer', 'CurrentCamera', 'Character', 'JobId', 'PlaceId', 'GameId', 'CreatorId']);
  const TIPS = { KillBrick: 'Touching it knocks the player out', Checkpoint: 'Stage number: touching it saves your progress', WinPad: 'Touching it wins the game', SpinSpeed: 'Degrees per second around X, Y, Z', MoveOffset: 'Moves back and forth by this many studs', MoveTime: 'Seconds for one trip', BouncePower: 'Launches players up', ConveyorSpeed: 'Pushes players along its front', Disappearing: 'Fades away after being stepped on', Collectible: 'A coin: collected on touch', Climbable: 'Players can climb it like a ladder', SignText: 'Text drawn on one face', Anchored: "Stays in place and isn't moved by physics", Locked: "Can't be clicked in the 3D view" };
  let prFocus = false;
  function fmtNum(v) { return String(Math.round((+v || 0) * 1000) / 1000); }
  function field(k, t, v, mixed) {
    const id = 'f-' + k;
    if (t === 'bool') return `<input type="checkbox" data-k="${k}" data-t="bool" ${v ? 'checked' : ''} ${mixed ? 'class="mixed"' : ''}>`;
    if (t === 'num' || t === 'int') return `<input data-k="${k}" data-t="${t}" value="${mixed ? '' : fmtNum(v)}" placeholder="${mixed ? '—' : ''}">`;
    if (t === 'c3') return `<span class="c3"><input type="color" data-k="${k}" data-t="c3" value="${esc(v || '#000000')}"><input data-k="${k}" data-t="c3t" value="${esc(v || '')}"></span>`;
    if (t === 'v3' || t === 'v2' || t === 'udim' || t === 'udim2') { const a = Array.isArray(v) ? v : []; const n = { v3: 3, v2: 2, udim: 2, udim2: 4 }[t]; return `<span class="vec n${n}">${Array.from({ length: n }, (_, j) => `<input data-k="${k}" data-t="${t}" data-j="${j}" value="${mixed ? '' : fmtNum(a[j])}" title="${t === 'udim2' ? ['X scale', 'X offset', 'Y scale', 'Y offset'][j] : t === 'udim' ? ['Scale', 'Offset'][j] : 'XYZ'[j]}">`).join('')}</span>`; }
    if (t.startsWith('enum:')) { const list = ENUM[t.slice(5)] || []; return `<select data-k="${k}" data-t="enum">${(list.includes(v) || !v ? list : [v].concat(list)).map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`; }
    if (t === 'inst') {
      const cands = (k === 'PrimaryPart' && sel[0] ? sel[0].descendants().filter(d => d.isA('BasePart')) : w.svc.Workspace.descendants().filter(d => d.isA('BasePart') || d.cls === 'Model')).slice(0, 400);
      return `<select data-k="${k}" data-t="inst"><option value="">(none)</option>${cands.map(c => `<option value="${c.id}" ${v && v.id === c.id ? 'selected' : ''}>${esc(c.fullName().replace(/^Workspace\./, ''))}</option>`).join('')}</select>`;
    }
    if (k === 'Source') return `<button class="pr-btn" data-do="script">Edit script</button>`;
    if (k === 'MeshData') return `<span class="pr-row2"><em>${v ? Math.round(v.length / 1024) + ' KB mesh' : 'No mesh'}</em><button class="pr-btn" data-do="mesh">Import .obj…</button></span>`;
    if (k === 'Texture' || k === 'Image' || k === 'TextureID') return `<span class="pr-row2">${v && /^data:image/.test(v) ? `<img src="${v}" alt="">` : `<input data-k="${k}" data-t="str" value="${esc(v || '')}" placeholder="Choose a picture">`}<button class="pr-btn" data-do="image" data-k="${k}">Choose…</button>${v ? `<button class="pr-btn" data-do="clear" data-k="${k}">✕</button>` : ''}</span>`;
    if (k === 'SignText' || k === 'Text') return `<textarea data-k="${k}" data-t="str" rows="1">${esc(v || '')}</textarea>`;
    return `<input data-k="${k}" data-t="str" value="${esc(v == null ? '' : v)}">`;
  }
  function drawProps() {
    if (prFocus) return;
    prDirty = false;
    const list = sel;
    $('.pr-c').textContent = list.length === 1 ? list[0].cls : list.length > 1 ? list.length + ' selected' : '';
    if (!list.length) { prB.innerHTML = '<div class="pr-empty">Select something to see its properties.</div>'; return; }
    const first = list[0], types = GDE.propsOf(first.cls);
    const same = Object.keys(types).filter(k => !HIDE.has(k) && list.every(i => GDE.propsOf(i.cls)[k] === types[k]));
    const used = new Set(); let html = '';
    const row = k => {
      used.add(k);
      const t = types[k], v = first.p[k], mixed = list.length > 1 && list.some(i => JSON.stringify(i.p[k]) !== JSON.stringify(v));
      return `<div class="pr-r" title="${esc(TIPS[k] || '')}"><label>${esc(k)}</label><div class="pr-v">${field(k, t, v, mixed)}</div></div>`;
    };
    const nameRow = `<div class="pr-r"><label>Name</label><div class="pr-v"><input data-k="Name" data-t="str" value="${esc(list.length > 1 && list.some(i => i.name !== first.name) ? '' : first.name)}" ${isService(first) ? 'disabled' : ''}></div></div><div class="pr-r"><label>ClassName</label><div class="pr-v"><em>${esc(first.cls)}</em></div></div>`;
    CATS.forEach(([cat, keys]) => {
      const ks = keys.filter(k => same.includes(k) && k !== 'Name');
      if (!ks.length && cat !== 'Data') return;
      if (cat === 'Data' && first.isA('BaseScript')) ks.splice(ks.indexOf('Disabled'), ks.includes('Disabled') ? 1 : 0);
      html += `<div class="pr-cat">${cat}</div>` + (cat === 'Data' ? nameRow : '') + ks.map(row).join('');
    });
    const rest = same.filter(k => !used.has(k) && k !== 'Name' && !(first.isA('BaseScript') && k === 'Disabled'));
    if (rest.length) html += `<div class="pr-cat">Properties</div>` + rest.map(row).join('');
    if (list.length === 1 && !isService(first)) {
      const at = first.attrs;
      html += `<div class="pr-cat">Attributes</div>` + Object.keys(at).map(k => { const v = at[k], t = v && v.t ? v.t : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? 'num' : 'str';
        return `<div class="pr-r"><label>${esc(k)}</label><div class="pr-v">${t === 'bool' ? `<input type="checkbox" data-a="${esc(k)}" data-t="bool" ${v ? 'checked' : ''}>` : `<input data-a="${esc(k)}" data-t="${t === 'num' ? 'num' : t === 'str' ? 'str' : 'raw'}" value="${esc(t === 'c3' || t === 'v3' ? (v.v || []).join(', ') : v)}" ${t === 'c3' || t === 'v3' ? 'disabled' : ''}>`}<button class="pr-x" data-do="delattr" data-a="${esc(k)}" title="Remove">✕</button></div></div>`; }).join('') +
        `<div class="pr-r"><label></label><div class="pr-v"><button class="pr-btn" data-do="addattr">+ Add attribute</button></div></div>`;
    }
    prB.innerHTML = html;
    $$('textarea', prB).forEach(t => { t.style.height = 'auto'; t.style.height = Math.min(120, t.scrollHeight) + 'px'; });
  }
  prB.addEventListener('focusin', () => { prFocus = true; });
  prB.addEventListener('focusout', () => { prFocus = false; setTimeout(() => { if (prDirty && !prB.contains(document.activeElement)) drawProps(); }, 0); });
  function readField(el) {
    const k = el.dataset.k, t = el.dataset.t, i = sel[0];
    if (t === 'bool') return el.checked;
    if (t === 'num') { const v = parseFloat(el.value); return isNaN(v) ? null : v; }
    if (t === 'int') { const v = parseInt(el.value, 10); return isNaN(v) ? null : v; }
    if (t === 'c3') return el.value;
    if (t === 'c3t') { let v = el.value.trim(); const m = /^(\d+)\s*,\s*(\d+)\s*,\s*(\d+)$/.exec(v); if (m) v = GDE.rgb2hex(m[1] / 255, m[2] / 255, m[3] / 255); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null; }
    if (t === 'v3' || t === 'v2' || t === 'udim' || t === 'udim2') { const n = parseFloat(el.value); if (isNaN(n)) return null; const a = (i.p[k] || []).slice(); a[+el.dataset.j] = n; return a; }
    if (t === 'enum') return el.value;
    if (t === 'inst') return el.value ? w.get(+el.value) : null;
    return el.value;
  }
  prB.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.a) { const i = sel[0]; if (!i) return; const t = el.dataset.t; i.attrs[el.dataset.a] = t === 'bool' ? el.checked : t === 'num' ? (parseFloat(el.value) || 0) : el.value; commit(); return; }
    const k = el.dataset.k; if (!k) return;
    const v = readField(el); if (v === null && el.dataset.t !== 'inst') { prDirty = true; return; }
    if (k === 'Name') { if (!String(v).trim()) return; sel.filter(i => !isService(i)).forEach(i => w.set(i, 'Name', String(v).trim())); exDirty = true; commit(); return; }
    if (el.dataset.t === 'v3' || el.dataset.t === 'v2' || el.dataset.t === 'udim' || el.dataset.t === 'udim2') { const j = +el.dataset.j, n = v[j]; sel.forEach(i => { if (!i.p[k]) return; const a = i.p[k].slice(); a[j] = n; if (k === 'Size') a[j] = Math.max(0.05, a[j]); w.set(i, k, a); }); olDirty = true; exDirty = true; commit(); return; }
    setProp(sel, k, v);
    if (k === 'Color' || k === 'Material') { if (k === 'Color') $('#colorIn').value = v; else $('#matIn').value = v; }
  });
  prB.addEventListener('input', e => { if (e.target.dataset.t === 'c3' && e.target.type === 'color') { sel.forEach(i => { if (GDE.propsOf(i.cls)[e.target.dataset.k]) w.set(i, e.target.dataset.k, e.target.value); }); } });
  prB.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA' && !e.shiftKey) { e.preventDefault(); e.target.blur(); } e.stopPropagation(); });
  prB.addEventListener('click', async e => {
    const b = e.target.closest('[data-do]'); if (!b) return; const i = sel[0]; if (!i) return;
    const d = b.dataset.do;
    if (d === 'script') openScript(i);
    if (d === 'mesh') { const f = await (desk ? desk.open('import') : pickFile('.obj')); if (f && f.text && /\.obj$/i.test(f.name)) { const m = objInfo(f.text); if (!m) return toast("Couldn't read that model"); sel.forEach(s => { if (s.cls === 'MeshPart') { w.set(s, 'MeshData', f.text); w.set(s, 'MeshSize', m.size); } }); commit(); } }
    if (d === 'image') { const f = await pickFile('image/*', true); if (!f || !f.dataUrl) return; const u = await shrinkImage(f.dataUrl); if (u) setProp(sel, b.dataset.k, u); }
    if (d === 'clear') setProp(sel, b.dataset.k, '');
    if (d === 'delattr') { delete i.attrs[b.dataset.a]; prDirty = true; commit(); }
    if (d === 'addattr') {
      dialog({ title: 'Add attribute', body: `<label class="fld"><span>Name</span><input class="an" placeholder="e.g. Damage"></label><label class="fld"><span>Type</span><select class="at"><option value="num">Number</option><option value="str">Text</option><option value="bool">True / false</option></select></label>`,
        buttons: [{ label: 'Cancel' }, { label: 'Add', primary: true, act: bg => { const n = $('.an', bg).value.trim().replace(/[^A-Za-z0-9_]/g, ''); if (!n) return true; const t = $('.at', bg).value; i.attrs[n] = t === 'num' ? 0 : t === 'bool' ? false : ''; prDirty = true; commit(); } }] });
    }
  });

  /* ============================================================== script editor ============================================================== */
  const codeEl = $('.code'), ta = $('.code-ta'), hl = $('.code-hl'), gut = $('.code-gut'), codeSt = $('.code-st');
  let openTabs = [], curTab = 'place';
  const KW = new Set('and break do else elseif end false for function goto if in local nil not or repeat return then true until while continue'.split(' '));
  const GLOBALS = new Set('game workspace script Instance Vector3 Vector2 CFrame Color3 BrickColor UDim UDim2 TweenInfo Enum Ray NumberRange NumberSequence ColorSequence task wait spawn delay tick time print warn error assert pcall xpcall typeof type tostring tonumber pairs ipairs next select unpack table string math os require setmetatable getmetatable rawget rawset coroutine utf8 bit32 debug shared _G'.split(' '));
  function highlight(src) {
    let out = '', i = 0, m;
    const re = /(--\[(=*)\[[\s\S]*?(?:\]\2\]|$)|--[^\n]*)|(\[(=*)\[[\s\S]*?(?:\]\4\]|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b0x[0-9a-fA-F_]+\b|\b\d[\d_]*\.?\d*(?:e[+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([^\sA-Za-z0-9_])/g;
    while ((m = re.exec(src))) {
      const t = m[0];
      if (m[1]) out += `<span class="t-c">${esc(t)}</span>`;
      else if (m[3] || m[5]) out += `<span class="t-s">${esc(t)}</span>`;
      else if (m[6]) out += `<span class="t-n">${esc(t)}</span>`;
      else if (m[7]) {
        const nx = src.slice(re.lastIndex).match(/^\s*([(\x22'{])/);
        if (KW.has(t)) out += `<span class="t-k${t === 'true' || t === 'false' || t === 'nil' ? ' t-b' : ''}">${t}</span>`;
        else if (GLOBALS.has(t)) out += `<span class="t-g">${t}</span>`;
        else if (nx && src[m.index - 1] !== '.' || (nx && src[m.index - 1] === ':')) out += `<span class="t-f">${t}</span>`;
        else if (src[m.index - 1] === '.' || src[m.index - 1] === ':') out += `<span class="t-p">${t}</span>`;
        else out += esc(t);
      }
      else out += esc(t);
      i = re.lastIndex;
    }
    return out + '\n';
  }
  let fL = null;
  function syntaxError(src) {
    try {
      const F = window.fengari; if (!F) return null;
      if (!fL) fL = F.lauxlib.luaL_newstate();
      const code = GDE.luau(src);
      const r = F.lauxlib.luaL_loadstring(fL, F.to_luastring(code));
      if (r === 0) { F.lua.lua_pop(fL, 1); return null; }
      const msg = F.lua.lua_tojsstring(fL, -1); F.lua.lua_pop(fL, 1);
      return String(msg).replace(/^\[string ".*?"\]:/, 'Line ');
    } catch (e) { return null; }
  }
  function drawCode() {
    const v = ta.value; hl.innerHTML = highlight(v);
    const n = v.split('\n').length; if (gut.childElementCount !== n) gut.innerHTML = Array.from({ length: n }, (_, j) => `<div>${j + 1}</div>`).join('');
    syncScroll();
  }
  function syncScroll() { hl.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`; gut.style.transform = `translateY(${-ta.scrollTop}px)`; }
  let chkT = 0, comT = 0;
  function checkLater() { clearTimeout(chkT); chkT = setTimeout(() => { const e = syntaxError(ta.value); codeSt.className = 'code-st' + (e ? ' bad' : ''); codeSt.textContent = e ? '⚠ ' + e : '✓ No problems found'; }, 400); }
  ta.addEventListener('input', () => {
    const i = w.get(curTab); if (!i) return;
    i.p.Source = ta.value; drawCode(); checkLater(); setDirty(true);
    clearTimeout(comT); comT = setTimeout(commit, 900);
  });
  ta.addEventListener('scroll', syncScroll);
  ta.addEventListener('keydown', e => {
    const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
    const put = (text, a, b, cs, ce) => { ta.setRangeText(text, a, b, 'end'); if (cs != null) ta.setSelectionRange(cs, ce); ta.dispatchEvent(new Event('input')); };
    if (e.key === 'Tab') {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      if (s === en && !e.shiftKey) return put('\t', s, en);
      const le = v.indexOf('\n', en - (en > s && v[en - 1] === '\n' ? 1 : 0)); const end = le < 0 ? v.length : le;
      const lines = v.slice(ls, end).split('\n').map(l => e.shiftKey ? l.replace(/^(\t| {1,4})/, '') : '\t' + l).join('\n');
      put(lines, ls, end, ls, ls + lines.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', s - 1) + 1, line = v.slice(ls, s), ind = /^\s*/.exec(line)[0];
      const opens = /(\bthen|\bdo|\belse|\brepeat|\bfunction\b.*\)|[{(])\s*(--.*)?$/.test(line) && !/\bend\b\s*\)?\s*$/.test(line);
      const nextL = v.slice(en, (v.indexOf('\n', en) + 1 || v.length + 1) - 1);
      if (opens && !nextL.trim() && /(\bthen|\bdo|\bfunction\b.*\))\s*$/.test(line) && !/^\s*(elseif|else)\b/.test(line)) {
        // close the block for you, like Studio does
        const closer = /\bfunction\b.*\)\s*$/.test(line) && /\(\s*function\b/.test(line) ? 'end)' : 'end';
        put('\n' + ind + '\t' + '\n' + ind + closer, s, en); ta.setSelectionRange(s + ind.length + 2, s + ind.length + 2);
      } else put('\n' + ind + (opens ? '\t' : ''), s, en);
    } else if (e.key === '/' && e.ctrlKey) {
      e.preventDefault();
      const ls = v.lastIndexOf('\n', s - 1) + 1, le = v.indexOf('\n', en), end = le < 0 ? v.length : le, block = v.slice(ls, end).split('\n');
      const all = block.every(l => /^\s*--/.test(l) || !l.trim());
      const nb = block.map(l => all ? l.replace(/^(\s*)-- ?/, '$1') : (l.trim() ? l.replace(/^(\s*)/, '$1-- ') : l)).join('\n');
      put(nb, ls, end, ls, ls + nb.length);
    } else if (/^[)\]}'"]$/.test(e.key) && s === en && v[s] === e.key && !e.ctrlKey) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); }
    else if (/^[(\[{"']$/.test(e.key) && !e.ctrlKey && !e.altKey) {
      const pair = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }[e.key];
      if (s !== en) { e.preventDefault(); put(e.key + v.slice(s, en) + pair, s, en, s + 1, en + 1); }
      else if (!/\w/.test(v[s] || '') && !(e.key === "'" && /\w/.test(v[s - 1] || ''))) { e.preventDefault(); put(e.key + pair, s, en, s + 1, s + 1); }
    } else if (e.key === 'Backspace' && s === en && s > 0 && { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }[v[s - 1]] === v[s]) { e.preventDefault(); put('', s - 1, s + 1); }
  });
  function drawTabs() {
    $('.tabs').innerHTML = `<div class="tab${curTab === 'place' ? ' on' : ''}" data-tab="place"><i>◎</i><span class="tab-n">${esc(S.meta.name || 'Place')}</span></div>` +
      openTabs.map(id => { const i = w.get(id); return i ? `<div class="tab${curTab === id ? ' on' : ''}" data-tab="${id}">${icon(i)}<span class="tab-n">${esc(i.name)}</span><b class="tab-x" title="Close">✕</b></div>` : ''; }).join('');
  }
  $('.tabs').addEventListener('click', e => {
    const t = e.target.closest('.tab'); if (!t) return;
    const id = t.dataset.tab === 'place' ? 'place' : +t.dataset.tab;
    if (e.target.classList.contains('tab-x')) { closeScript(id); return; }
    showTab(id);
  });
  $('.tabs').addEventListener('auxclick', e => { const t = e.target.closest('.tab'); if (t && e.button === 1 && t.dataset.tab !== 'place') closeScript(+t.dataset.tab); });
  function openScript(i) {
    if (!i || !('Source' in i.p)) return;
    if (!openTabs.includes(i.id)) openTabs.push(i.id);
    showTab(i.id);
  }
  function showTab(id) {
    if (playing) return;
    curTab = id;
    const code = id !== 'place';
    vpEl.hidden = code; codeEl.hidden = !code;
    if (code) { const i = w.get(id); if (!i) return showTab('place'); ta.value = i.p.Source || ''; ta.scrollTop = 0; drawCode(); checkLater(); setTimeout(() => ta.focus(), 0); }
    else { setTimeout(resize, 0); }
    drawTabs();
  }
  function closeScript(id, quiet) {
    const n = openTabs.indexOf(id); if (n < 0) return;
    openTabs.splice(n, 1);
    if (curTab === id) showTab(openTabs[Math.min(n, openTabs.length - 1)] || 'place'); else if (!quiet || true) drawTabs();
  }
  function refreshScripts() { openTabs = openTabs.filter(id => w.get(id)); if (curTab !== 'place' && !w.get(curTab)) curTab = 'place'; showTab(curTab); }

  /* ============================================================== toolbox ============================================================== */
  let tbxCat = 'Obby';
  function drawToolbox() {
    const cats = [...new Set(GDB_T.TOOLBOX.map(t => t.cat))].concat('Shapes');
    $('.tbx-cats').innerHTML = cats.map(c => `<button class="${c === tbxCat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('');
    const q = $('.tbx-q').value.trim().toLowerCase();
    let html = '';
    if (!q && tbxCat === 'Shapes') html = [['Block', '■'], ['Ball', '●'], ['Cylinder', '▮'], ['Wedge', '◢'], ['Truss', '#'], ['Spawn', '⊕']].map(([k, g]) => `<div class="tbx-i" data-shape="${k}" draggable="true"><div class="tbx-a" style="--c:#a3a2a5">${g}</div><span>${k === 'Block' ? 'Part' : k}</span></div>`).join('');
    else html = GDB_T.TOOLBOX.map((t, n) => (q ? t.name.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q) : t.cat === tbxCat) ? `<div class="tbx-i" data-n="${n}" draggable="true"><div class="tbx-a" style="--c:${t.col}">${t.cat === 'Scripts' ? '{ }' : ''}</div><span>${esc(t.name)}</span></div>` : '').join('');
    $('.tbx').innerHTML = html || '<div class="pr-empty">Nothing found.</div>';
  }
  $('.tbx-cats').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; tbxCat = b.dataset.c; $('.tbx-q').value = ''; drawToolbox(); });
  $('.tbx-q').addEventListener('input', drawToolbox);
  $('.tbx').addEventListener('click', e => { const it = e.target.closest('.tbx-i'); if (!it || playing) return; if (it.dataset.shape) insertPart(it.dataset.shape); else insertToolbox(+it.dataset.n); });
  $('.tbx').addEventListener('dragstart', e => { const it = e.target.closest('.tbx-i'); if (!it) return; e.dataTransfer.setData('application/x-gdb', it.dataset.shape ? 's:' + it.dataset.shape : 'n:' + it.dataset.n); e.dataTransfer.effectAllowed = 'copy'; });

  // dropping toolbox items and files on the 3D view
  vpEl.addEventListener('dragover', e => { e.preventDefault(); vpEl.classList.toggle('drop', [...e.dataTransfer.types].includes('Files')); });
  vpEl.addEventListener('dragleave', () => vpEl.classList.remove('drop'));
  vpEl.addEventListener('drop', e => {
    e.preventDefault(); vpEl.classList.remove('drop'); if (playing) return;
    const d = e.dataTransfer.getData('application/x-gdb'), pt = dropPoint(e.clientX, e.clientY);
    if (d) { if (d.startsWith('s:')) insertPart(d.slice(2), pt); else insertToolbox(+d.slice(2), pt); return; }
    [...e.dataTransfer.files].forEach(f => readFileObj(f).then(x => importFile(x, pt), err => toast("Couldn't import", err.message, 'error')));
  });
  document.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', e => {
    if (e.defaultPrevented) return; e.preventDefault();
    const fs = [...e.dataTransfer.files]; if (!fs.length) return;
    if (ed.hidden) { readFileObj(fs[0]).then(x => openFileData(x), err => toast("Couldn't open", err.message, 'error')); return; }
    fs.forEach(f => readFileObj(f).then(x => importFile(x), err => toast("Couldn't import", err.message, 'error')));
  });

  /* ============================================================== import ============================================================== */
  function objInfo(text) {
    try {
      const g = new window.OBJLoader().parse(text), box = new T.Box3().setFromObject(g);
      if (box.isEmpty()) return null; const s = new T.Vector3(); box.getSize(s);
      return { size: [s.x, s.y, s.z].map(v => r3(Math.max(0.05, v))) };
    } catch (e) { return null; }
  }
  async function importFile(f, at) {
    if (!f || !w) return;
    at = at || dropPoint();
    const ext = f.ext || (f.name.split('.').pop() || '').toLowerCase(), base = f.name.replace(/\.[^.]+$/, '');
    try {
      if (ext === 'obj') {
        if (f.text.length > 12e6) throw new Error('That model is too detailed (over 12 MB). Try a simpler one.');
        const m = objInfo(f.text); if (!m) throw new Error("Couldn't find any shapes in that model.");
        let size = m.size; const big = Math.max(...size); if (big > 200 || big < 0.3) { const k = 10 / big; size = size.map(v => r3(v * k)); }
        const i = insertNode({ c: 'MeshPart', n: base, p: { MeshData: f.text, MeshSize: m.size, Size: size, Anchored: true, Color: '#c7c9d1' } }, w.svc.Workspace);
        placeAt(i, at || dropPoint()); select([i]); commit(); log('info', `Imported model “${base}” (${Math.round(f.text.length / 1024)} KB)`);
      } else if (/^(png|jpe?g|webp|gif)$/.test(ext)) {
        const url = await shrinkImage(f.dataUrl); if (!url) throw new Error("Couldn't read that picture.");
        const s = sel[0];
        if (s && s.isA('BasePart')) { insertNode({ c: 'Decal', n: base, p: { Texture: url, Face: 'Front' } }, s); log('info', `Put the picture “${base}” on ${s.name} (Front face; change Face in Properties)`); select([s]); }
        else if (s && (s.cls === 'ScreenGui' || s.isA('GuiObject'))) { const i = insertNode({ c: 'ImageLabel', n: base, p: { Image: url, Size: [0, 200, 0, 200], BackgroundTransparency: 1 } }, s); select([i]); }
        else {
          const img = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = url; });
          const ar = img ? img.width / img.height : 1, h = 8, wd = r3(Math.min(24, h * ar));
          const i = insertNode({ c: 'Part', n: base, p: { Size: [wd, r3(wd / ar), 0.4], Anchored: true, Color: '#ffffff' }, k: [{ c: 'Decal', n: 'Picture', p: { Texture: url, Face: 'Front' } }, { c: 'Decal', n: 'PictureBack', p: { Texture: url, Face: 'Back' } }] }, w.svc.Workspace);
          placeAt(i, at || dropPoint()); select([i]);
        }
        commit();
      } else if (/^(lua|luau|txt)$/.test(ext)) {
        // Rojo-style names: x.server.lua -> Script, x.client.lua -> LocalScript, anything else in a "module" style -> ModuleScript if it returns a table
        let cls = 'Script', name = base;
        if (/\.client$/i.test(base)) { cls = 'LocalScript'; name = base.replace(/\.client$/i, ''); }
        else if (/\.server$/i.test(base)) name = base.replace(/\.server$/i, '');
        else if (/^\s*return\s+\w+\s*$/m.test(f.text.split('\n').filter(l => l.trim()).slice(-1)[0] || '')) cls = 'ModuleScript';
        else if (/LocalPlayer|UserInputService|PlayerGui/.test(f.text)) cls = 'LocalScript';
        const s = sel[0];
        const par = s && !isService(s) && !s.isA('BaseScript') ? s : cls === 'LocalScript' ? w.svc.StarterPlayer.find('StarterPlayerScripts') : cls === 'ModuleScript' ? w.svc.ReplicatedStorage : w.svc.ServerScriptService;
        const i = insertNode({ c: cls, n: name, p: { Source: f.text } }, par); select([i]); commit(); openScript(i);
        log('info', `Imported ${cls} “${name}” into ${par.name}`);
      } else if (ext === 'rbxmx' || ext === 'rbxlx' || ext === 'rbxm' || ext === 'rbxl') {
        if (!f.text || ext === 'rbxm' || ext === 'rbxl' && /^<roblox!/.test(f.text)) throw new Error('Binary Roblox files can\'t be read. In Roblox Studio use File > Save to File As and pick the XML type (.rbxlx / .rbxmx).');
        const { nodes, stats } = RBX.convert(f.text);
        const svcNodes = nodes.filter(n => GDE.CLS[n.c] && GDE.CLS[n.c].service);
        const out = [];
        svcNodes.forEach(n => { const svc = w.svc[n.c]; if (!svc) return; if (n.p && n.c === 'Lighting') for (const k in n.p) w.set(svc, k, n.p[k]); (n.k || []).forEach(k => { const i = insertNode(k, n.c === 'StarterPlayer' ? svc : svc); if (i) out.push(i); }); });
        const loose = nodes.filter(n => !svcNodes.includes(n));
        let wrap = null;
        if (loose.length) {
          const s = sel[0], par = s && !isService(s) && !s.isA('BasePart') && !s.isA('BaseScript') ? s : w.svc.Workspace;
          loose.forEach(n => { const tgt = (n.c === 'Script' && par === w.svc.Workspace) ? w.svc.ServerScriptService : par; const i = insertNode(n, tgt); if (i) out.push(i); });
          const inWs = out.filter(i => w.inWorkspace(i)); if (inWs.length && !svcNodes.length) { wrap = inWs.length === 1 ? inWs[0] : null; if (!wrap) { const m = w.make('Model', base); w.setParent(m, par); inWs.forEach(i => w.setParent(i, m)); wrap = m; } if (par === w.svc.Workspace) placeAt(wrap, at || dropPoint()); }
        }
        select(wrap ? [wrap] : out.slice(0, 50)); commit();
        log('info', `Imported from Roblox: ${stats.parts} parts, ${stats.scripts} scripts.` + (stats.skipped ? ` ${stats.skipped} things Game District doesn't have were left out.` : '') + (stats.other ? ` ${stats.other} unions became plain blocks.` : ''));
        if (stats.scripts) log('info', 'Roblox scripts run here too. Most common things work (Touched, Players, TweenService, DataStores, GUIs). If one shows an error, open Output to see why.');
      } else if (ext === 'gdplace' || ext === 'gdx' || ext === 'json') {
        const x = JSON.parse(f.text); if (!x || x.format !== 'gdplace' || !x.tree) throw new Error("That isn't a Game District place.");
        const out = [];
        (x.tree.k || []).forEach(n => { const svc = w.svc[n.c]; if (!svc) return; const kids = (n.k || []).filter(k => k.c !== 'StarterPlayerScripts' && k.c !== 'StarterCharacterScripts');
          if (n.c === 'Workspace') { if (!kids.length) return; const m = insertNode({ c: 'Model', n: x.name || base, k: kids }, svc); out.push(m); placeAt(m, at || dropPoint()); }
          else kids.forEach(k => { const i = insertNode(k, svc); if (i) out.push(i); }); });
        select(out.slice(0, 1)); commit(); log('info', `Imported “${x.name || base}”`);
      } else throw new Error(`Game District Builder can't import .${ext} files yet.`);
    } catch (e) { toast("Couldn't import " + f.name, e.message || String(e), 'error'); log('error', `Import of ${f.name} failed: ${e.message || e}`); }
  }
  async function doImport() { const f = desk ? await desk.open('import').catch(e => { toast("Couldn't open that file", e.message, 'error'); return null; }) : await pickFile('.obj,.png,.jpg,.jpeg,.webp,.gif,.lua,.luau,.txt,.rbxmx,.rbxlx,.gdplace,.gdx'); if (f) importFile(f); }

  /* ============================================================== files ============================================================== */
  function currentPlace() {
    const f = fwd();
    return w.toPlace(Object.assign({}, S.meta, { editor: { cam: [cam.position.x, cam.position.y, cam.position.z, C.yaw, C.pitch].map(r3) } }));
  }
  function addRecent(r) {
    const list = LS.get('recent', []).filter(x => !(r.path ? x.path === r.path : x.key === r.key));
    list.unshift(Object.assign({ t: Date.now() }, r)); LS.set('recent', list.slice(0, 12));
  }
  function openPlace(place, info = {}) {
    if (!place || place.format !== 'gdplace' || !place.tree) throw new Error("That isn't a Game District place.");
    S.meta = { id: place.id || null, name: place.name || info.name || 'My Experience', desc: place.desc || '', genre: place.genre || '', thumb: place.thumb || '', creator: place.creator || '' };
    S.path = info.path || null; S.key = info.key || null; S.file = info.file || '';
    openTabs = []; curTab = 'place'; sel = []; expanded.clear();
    setWorld(place);
    expanded.add(w.svc.Workspace.id);
    const c = place.editor && place.editor.cam;
    if (c && c.length === 5) { cam.position.set(c[0], c[1], c[2]); C.yaw = c[3]; C.pitch = c[4]; }
    else { cam.position.set(0, 22, -42); C.yaw = Math.PI; C.pitch = -0.38; const sp = w.svc.Workspace.descendants().find(i => i.cls === 'SpawnLocation'); if (sp) cam.position.set(sp.p.Position[0], sp.p.Position[1] + 22, sp.p.Position[2] - 42); }
    $('#start').hidden = true; ed.hidden = false;
    resetHistory(); S.dirty = !!info.dirty; updateTitle(); drawTabs(); showTab('place'); resize();
    log('info', `Opened ${S.file || S.meta.name}`);
  }
  function openFileData(f, info = {}) {
    try {
      const ext = (f.ext || f.name.split('.').pop() || '').toLowerCase(), base = f.name.replace(/\.[^.]+$/, '');
      if (ext === 'rbxlx' || ext === 'rbxmx') {
        const { nodes, stats } = RBX.convert(f.text);
        const isPlace = nodes.some(n => n.c === 'Workspace');
        const tree = isPlace ? { c: 'DataModel', n: 'Game', k: nodes } : { c: 'DataModel', n: 'Game', k: [{ c: 'Workspace', n: 'Workspace', k: [{ c: 'Part', n: 'Baseplate', p: { Size: [512, 16, 512], Position: [0, -8, 0], Anchored: true, Color: '#5b5f69', Locked: true } }, { c: 'Model', n: base, k: nodes }] }] };
        if (isPlace && !nodes.find(n => n.c === 'Workspace').k) nodes.find(n => n.c === 'Workspace').k = [];
        openPlace({ format: 'gdplace', v: 1, name: base, tree }, { file: base, dirty: true });
        log('info', `Converted from Roblox: ${stats.parts} parts, ${stats.scripts} scripts` + (stats.skipped ? `, ${stats.skipped} unsupported things left out` : '') + '. Save it as a .gdplace to keep it.');
        return;
      }
      if (ext === 'obj' || /^(png|jpe?g|webp|gif|lua|luau|txt)$/.test(ext)) { openPlace(GDB_T.TEMPLATES[0].make(), { file: 'Untitled' }); importFile(f); return; }
      const x = JSON.parse(f.text);
      openPlace(x, { path: ext === 'gdplace' && info.path ? info.path : null, file: base, key: info.key });
      if (info.path && ext === 'gdplace') addRecent({ path: info.path, name: base });
    } catch (e) { toast("Couldn't open " + f.name, e.message || String(e), 'error'); }
  }
  async function confirmLeave() {
    if (!S.dirty || ed.hidden) return true;
    const r = await ask('Save changes?', `Do you want to save “${S.file || S.meta.name || 'Untitled'}” first?`, [{ label: 'Cancel', value: 'cancel' }, { label: "Don't save", value: 'no', danger: true }, { label: 'Save', value: 'save', primary: true }]);
    if (r === 'save') return await save();
    return r === 'no';
  }
  async function openDialog() {
    if (!(await confirmLeave())) return;
    if (desk) { const f = await desk.open('place').catch(e => { toast("Couldn't open that file", e.message, 'error'); return null; }); if (f) openFileData(f, { path: f.path }); }
    else { const f = await pickFile('.gdplace,.gdx,.json,.rbxlx,.rbxmx'); if (f) openFileData(f); }
  }
  async function save(as) {
    if (!w) return false;
    const place = currentPlace(), text = JSON.stringify(place);
    if (desk) {
      const r = await desk.save({ path: as ? null : S.path, text, kind: 'place', suggested: (S.file || S.meta.name || 'My Experience').replace(/[\\/:*?"<>|]/g, '') + '.gdplace' }).catch(e => { toast("Couldn't save", e.message, 'error'); return null; });
      if (!r) return false;
      S.path = r.path; S.file = r.name.replace(/\.gdplace$/i, ''); addRecent({ path: r.path, name: S.file });
    } else {
      S.key = S.key || ('p' + Date.now().toString(36));
      if (!LS.set('proj.' + S.key, place)) { toast('Not enough room in the browser', 'Use File > Download instead.', 'error'); return false; }
      if (!S.file) S.file = S.meta.name || 'Untitled';
      addRecent({ key: S.key, name: S.file });
      if (as) download(S.file + '.gdplace', text);
    }
    LS.del('autosave');
    S.dirty = false; updateTitle(); toast('Saved', S.file); return true;
  }
  async function newFrom(tid) {
    if (!(await confirmLeave())) return;
    const t = GDB_T.TEMPLATES.find(x => x.id === tid) || GDB_T.TEMPLATES[0];
    const p = t.make(); p.name = t.id === 'obby' ? 'My Obby' : t.name === 'Empty' ? 'My Experience' : 'My ' + t.name;
    delete p.id;
    openPlace(p, { file: '' });
  }
  async function goStart() { if (!(await confirmLeave())) return; if (playing) stopPlay(); S.dirty = false; ed.hidden = true; drawStart(); $('#start').hidden = false; document.title = 'Game District Builder'; if (desk) desk.setTitle('Game District Builder'); }

  /* ============================================================== play test ============================================================== */
  function play() {
    if (playing || !w) return;
    if (curTab !== 'place') showTab('place');
    closeMenu(); TC.detach();
    const host = $('.playhost'); host.hidden = false; vpEl.hidden = true;
    const place = w.toPlace(S.meta);
    log('info', '▶ Play test started. Press Shift+F5 or Stop to go back to building.');
    $('.out-n').textContent = '';
    try {
      playing = new GDE.Game(host, place, { studio: true, avatar: profile && profile.avatar, username: (profile && profile.username) || 'Builder', userId: 1, placeName: S.meta.name,
        onOutput: (k, t) => log(k === 'print' ? 'print' : k, t),
        onEvent: k => { if (k === 'menu') stopPlay(); if (k === 'win') log('info', '🏆 You reached a win pad!'); if (k === 'checkpoint') log('info', 'Checkpoint reached'); } });
    } catch (e) { log('error', 'Play test failed: ' + (e.message || e)); stopPlay(); return; }
    ed.classList.add('playing');
    const b = $('[data-act="play"]'); b.classList.add('stop'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg><span>Stop</span>'; b.title = 'Stop (Shift+F5)';
  }
  function stopPlay() {
    if (playing) { try { playing.destroy(); } catch (e) {} playing = null; log('info', '■ Play test stopped.'); }
    const host = $('.playhost'); host.hidden = true; host.innerHTML = ''; host.className = 'playhost';
    vpEl.hidden = curTab !== 'place';
    ed.classList.remove('playing');
    const b = $('[data-act="play"]'); b.classList.remove('stop'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg><span>Play</span>'; b.title = 'Play test (F5)';
    olDirty = true; resize();
  }

  /* ============================================================== publish ============================================================== */
  function snapThumb() {
    if (!w) return '';
    const W = 640, Hh = 360, old = R.getPixelRatio(), ow = cv.width, oh = cv.height;
    selG.visible = false; grid.visible = false; TC.visible = false;
    const c2 = cam.clone(); c2.aspect = W / Hh; c2.updateProjectionMatrix();
    R.setPixelRatio(1); R.setSize(W, Hh, false); R.render(w.scene, c2);
    const url = cv.toDataURL('image/jpeg', 0.82);
    R.setPixelRatio(old); selG.visible = true; grid.visible = S.grid; TC.visible = true; resize();
    return url;
  }
  function publishDlg() {
    if (!w || playing) return;
    const m = S.meta; let thumb = m.thumb || snapThumb();
    const genres = ['Obby', 'Adventure', 'Roleplay', 'Simulator', 'Building', 'Fighting', 'Racing', 'Horror', 'Puzzle', 'Hangout', 'Other'];
    dialog({ title: 'Publish to Game District', wide: true,
      body: `<div class="pub"><div class="pub-l"><div class="pub-th"><img src="${thumb}" alt=""></div><div class="pub-tb"><button data-th="snap">Use the current view</button><button data-th="pick">Choose a picture…</button></div></div>
        <div class="pub-r"><label class="fld"><span>Name</span><input class="pn" maxlength="50" value="${esc(m.name || '')}"></label>
        <label class="fld"><span>Description</span><textarea class="pd" rows="4" maxlength="1000" placeholder="What's your experience about?">${esc(m.desc || '')}</textarea></label>
        <label class="fld"><span>Genre</span><select class="pg">${genres.map(g => `<option ${g === m.genre ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <p class="pub-n">${desk ? `It will show up in GameSphere under <b>Game District → Recommended</b> on this PC${profile ? ` with <b>${esc(profile.username)}</b> as the creator` : ''}. Publish again any time to update it.` : `You'll get a <b>.gdx</b> file. In GameSphere open <b>Game District → Make your own → Import</b> to add it.`}</p>
        <p class="pub-n pub-w"></p></div></div>`,
      buttons: [{ label: 'Cancel' }].concat(desk ? [{ label: 'Export .gdx', act: bg => { gather(bg); exportGdx(); } }] : []).concat([{ label: desk ? 'Publish' : 'Download .gdx', primary: true, act: async bg => { if (!gather(bg)) return true; return await doPublish(); } }]),
      onOpen: bg => {
        bg.addEventListener('click', async e => {
          const b = e.target.closest('[data-th]'); if (!b) return;
          if (b.dataset.th === 'snap') thumb = snapThumb();
          else { const f = await pickFile('image/*', true); if (!f || !f.dataUrl) return; thumb = await shrinkImage(f.dataUrl, 640) || thumb; }
          $('.pub-th img', bg).src = thumb;
        });
        const n = w.svc.Workspace.descendants().filter(i => i.isA('BasePart')).length;
        const warn = []; if (!w.svc.Workspace.descendants().some(i => i.cls === 'SpawnLocation')) warn.push('There is no SpawnLocation, so players start in the middle of the map.');
        if (n === 0) warn.push('There are no parts yet. A baseplate will be added for players to stand on.');
        $('.pub-w', bg).textContent = warn.join(' ');
      } });
    function gather(bg) {
      const name = $('.pn', bg).value.trim(); if (!name) { $('.pn', bg).focus(); return false; }
      S.meta.name = name; S.meta.desc = $('.pd', bg).value.trim(); S.meta.genre = $('.pg', bg).value; S.meta.thumb = thumb;
      S.meta.creator = (profile && profile.username) || S.meta.creator || 'Builder';
      return true;
    }
  }
  function placeForPublish() {
    if (!S.meta.id) S.meta.id = 'exp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const p = currentPlace(); delete p.editor; p.updated = Date.now(); return p;
  }
  function exportGdx() { const p = placeForPublish(), text = JSON.stringify(p), name = (S.meta.name || 'experience').replace(/[\\/:*?"<>|]/g, '') + '.gdx'; if (desk) desk.save({ text, kind: 'gdx', suggested: name }).then(r => r && toast('Exported', r.name)); else download(name, text); setDirty(true); }
  async function doPublish() {
    const p = placeForPublish(), text = JSON.stringify(p);
    if (text.length > 39e6) { toast('Too big to publish', 'Try removing big imported models or pictures.', 'error'); return true; }
    if (!desk) { download((S.meta.name || 'experience').replace(/[\\/:*?"<>|]/g, '') + '.gdx', text); toast('Downloaded', 'Import it in GameSphere → Game District → Make your own.'); setDirty(true); return; }
    try { await desk.publish(text); } catch (e) { toast("Couldn't publish", e.message || String(e), 'error'); return true; }
    setDirty(true); drawTabs();
    log('info', `Published “${S.meta.name}” to Game District.`);
    dialog({ title: 'Published!', body: `<div class="pub-ok"><img src="${p.thumb}" alt=""><p><b>${esc(S.meta.name)}</b> is now in Game District. Open GameSphere and look under <b>Game District → Recommended</b>. If GameSphere is already open, go back to the Game District home to refresh it.</p></div>`, buttons: [{ label: 'Open the folder', act: () => desk.openFolder() }, { label: 'Done', primary: true }] });
    await save().catch(() => {});
  }

  /* ============================================================== toolbar / menus / keys ============================================================== */
  $('#matIn').innerHTML = GDE.MATS.map(m => `<option>${m}</option>`).join('');
  $('#matIn').addEventListener('change', e => { const parts = movable(); if (parts.length) setProp(parts, 'Material', e.target.value); });
  $('#colorIn').addEventListener('input', e => { movable().forEach(p => w.set(p, 'Color', e.target.value)); });
  $('#colorIn').addEventListener('change', () => { if (movable().length) { exDirty = true; commit(); } });
  $('#snapOn').addEventListener('change', e => { S.snap = e.target.checked; syncPivot(); });
  $('#snapMove').addEventListener('change', e => { S.snapMove = +e.target.value; });
  $('#snapRot').addEventListener('change', e => { S.snapRot = +e.target.value; syncPivot(); });
  $('#spaceBtn').addEventListener('click', toggleSpace);
  function toggleSpace() { S.space = S.space === 'world' ? 'local' : 'world'; $('#spaceBtn').textContent = S.space === 'world' ? 'World' : 'Local'; syncPivot(); }
  function setTool(t) { S.tool = t; $$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); syncPivot(); }
  setTool('translate');
  $('.tb').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) return setTool(b.dataset.tool);
    if (b.dataset.ins) return b.dataset.ins === 'Script' ? insertScript('Script') : insertPart(b.dataset.ins);
    if (b.dataset.menu) { const r = b.getBoundingClientRect(); e.stopPropagation(); return menu(r.left, r.bottom + 2, MENUS[b.dataset.menu]()); }
    const a = b.dataset.act; if (a && ACT[a]) ACT[a]();
  });
  $('.tb').addEventListener('pointerdown', e => { if (e.target.closest('[data-menu]')) e.stopPropagation(); });
  $('.out-h').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'clearOut') { outB.innerHTML = ''; $('.out-n').textContent = ''; } else if (b.dataset.act === 'toggleOut') { $('.out').classList.toggle('min'); setTimeout(resize, 0); } });
  const ACT = {
    play: () => playing ? stopPlay() : play(), save: () => save(), publish: publishDlg, import: doImport, insertObject, anchor: anchorToggle, group
  };
  const MENUS = {
    file: () => [
      { label: 'New…', key: 'Ctrl+N', act: goStart },
      { label: 'Open…', key: 'Ctrl+O', act: openDialog },
      '-',
      { label: 'Save', key: 'Ctrl+S', act: () => save() },
      { label: desk ? 'Save As…' : 'Download .gdplace', key: 'Ctrl+Shift+S', act: () => save(true) },
      '-',
      { label: 'Import…', key: 'Ctrl+Shift+I', act: doImport },
      { label: 'Publish to Game District…', act: publishDlg },
      { label: 'Export .gdx…', act: () => { if (!S.meta.creator) S.meta.creator = (profile && profile.username) || 'Builder'; if (!S.meta.thumb) S.meta.thumb = snapThumb(); exportGdx(); } },
      '-',
      { label: 'Back to start page', act: goStart }
    ],
    edit: () => [
      { label: 'Undo', key: 'Ctrl+Z', disabled: H.i <= 0, act: undo },
      { label: 'Redo', key: 'Ctrl+Y', disabled: H.i >= H.stack.length - 1, act: redo },
      '-', ...contextItems().filter(x => x === '-' || !/^Insert|Open Script|Zoom|Save to/.test(x.label)),
      '-',
      { label: 'Rotate 90° (turn)', key: 'Ctrl+R', act: () => rotate90(new T.Vector3(0, 1, 0)) },
      { label: 'Rotate 90° (tilt)', key: 'Ctrl+T', act: () => rotate90(new T.Vector3(1, 0, 0)) },
      { label: 'Select all in Workspace', key: 'Ctrl+A', act: () => select(visibleKids(w.svc.Workspace).filter(i => !i.p.Locked)) }
    ],
    view: () => [
      { label: 'Grid', check: S.grid, act: () => { S.grid = !S.grid; grid.visible = S.grid; } },
      { label: 'Output', check: !$('.out').classList.contains('min'), act: () => { $('.out').classList.toggle('min'); setTimeout(resize, 0); } },
      { label: 'Local axes', key: 'Ctrl+L', check: S.space === 'local', act: toggleSpace },
      '-',
      { label: 'Time of day: morning', act: () => setProp([w.svc.Lighting], 'ClockTime', 8) },
      { label: 'Time of day: noon', act: () => setProp([w.svc.Lighting], 'ClockTime', 14) },
      { label: 'Time of day: sunset', act: () => setProp([w.svc.Lighting], 'ClockTime', 17.8) },
      { label: 'Time of day: night', act: () => setProp([w.svc.Lighting], 'ClockTime', 0) },
      '-',
      { label: 'Keyboard shortcuts', act: shortcuts }
    ],
    parts: () => [['Block', 'Part'], ['Ball', 'Sphere'], ['Cylinder', 'Cylinder'], ['Wedge', 'Wedge'], ['Truss', 'Truss'], ['Spawn', 'SpawnLocation']].map(([k, l]) => ({ label: l, act: () => insertPart(k) }))
  };
  function shortcuts() {
    const rows = [['Right mouse + drag', 'Look around'], ['W A S D', 'Fly'], ['Q / E', 'Down / up'], ['Shift', 'Move slowly'], ['Scroll', 'Zoom'], ['Middle mouse + drag', 'Pan'], ['F', 'Focus on selection'], ['Click / Alt+click', 'Select a model / the part inside it'], ['Ctrl+click', 'Add to selection'],
      ['1 2 3 4', 'Select, Move, Scale, Rotate'], ['Ctrl+D', 'Duplicate'], ['Ctrl+G / Ctrl+U', 'Group / ungroup'], ['Ctrl+R / Ctrl+T', 'Turn / tilt 90°'], ['Delete', 'Delete'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Ctrl+S', 'Save'], ['F5 / Shift+F5', 'Play / stop'], ['Ctrl+/', 'Comment lines (script editor)']];
    dialog({ title: 'Keyboard shortcuts', body: `<table class="keys">${rows.map(r => `<tr><td><kbd>${esc(r[0])}</kbd></td><td>${esc(r[1])}</td></tr>`).join('')}</table>`, buttons: [{ label: 'Close', primary: true }] });
  }
  const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };
  addEventListener('keydown', e => {
    anyCtrl = e.ctrlKey || e.metaKey || e.altKey;
    if (ed.hidden || $('.dlg-bg')) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    if (k === 'F5') { e.preventDefault(); if (e.shiftKey || playing) stopPlay(); else play(); return; }
    if (playing) { if (k === 'Escape' && !document.pointerLockElement) stopPlay(); return; }
    if (ctrl && k.toLowerCase() === 's') { e.preventDefault(); save(e.shiftKey); return; }
    if (ctrl && k.toLowerCase() === 'o') { e.preventDefault(); openDialog(); return; }
    if (ctrl && k.toLowerCase() === 'n') { e.preventDefault(); goStart(); return; }
    if (typing()) return;
    if (!e.repeat || /^Key[WASDQE]$/.test(e.code)) C.keys[e.code] = true;
    if (ctrl) {
      const l = k.toLowerCase();
      const map = { z: e.shiftKey ? redo : undo, y: redo, d: duplicate, g: group, u: ungroup, c: copy, x: cut, v: () => paste(e.shiftKey), a: () => select(visibleKids(w.svc.Workspace).filter(i => !i.p.Locked)), i: e.shiftKey ? doImport : insertObject, r: () => rotate90(new T.Vector3(0, 1, 0)), t: () => rotate90(new T.Vector3(1, 0, 0)), l: toggleSpace, '1': () => setTool('select'), '2': () => setTool('translate'), '3': () => setTool('scale'), '4': () => setTool('rotate') };
      if (map[l]) { e.preventDefault(); map[l](); }
      return;
    }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); del(); }
    else if (k === 'f' || k === 'F') focusSel();
    else if (k === '1') setTool('select'); else if (k === '2') setTool('translate'); else if (k === '3') setTool('scale'); else if (k === '4') setTool('rotate');
    else if (k === 'Escape') select([]);
    else if (k === 'F2' && sel[0]) rename(sel[0]);
  });
  addEventListener('keyup', e => { C.keys[e.code] = false; anyCtrl = e.ctrlKey || e.metaKey || e.altKey; });
  addEventListener('blur', () => { C.keys = {}; anyCtrl = false; });

  // resizable side panels
  $('.split').addEventListener('pointerdown', e => {
    const ex = $('.ex'), side = $('.side.right'), top = side.getBoundingClientRect().top, h = side.getBoundingClientRect().height;
    const mv = ev => { ex.style.flex = `0 0 ${Math.max(120, Math.min(h - 160, ev.clientY - top))}px`; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });

  /* ============================================================== start page ============================================================== */
  const tplArt = t => `<div class="tpl-a" style="background:linear-gradient(135deg,${t.art[0]},${t.art[1]})"><svg viewBox="0 0 120 70"><path d="M10 52l50-18 50 18-50 14z" fill="rgba(255,255,255,.22)"/>${t.id === 'obby' || t.id === 'starter-obby' ? '<rect x="28" y="30" width="14" height="6" rx="1" fill="#fff8"/><rect x="52" y="22" width="14" height="6" rx="1" fill="#fffa"/><rect x="76" y="14" width="14" height="6" rx="1" fill="#fff"/>' : t.id === 'grass' ? '<circle cx="40" cy="34" r="9" fill="#ffffff66"/><rect x="38" y="40" width="4" height="10" fill="#ffffff55"/><circle cx="82" cy="30" r="11" fill="#ffffff77"/><rect x="80" y="38" width="4" height="12" fill="#ffffff55"/>' : t.id === 'empty' ? '<circle cx="60" cy="30" r="4" fill="#ffffff55"/>' : '<rect x="50" y="38" width="20" height="6" rx="1" fill="#ffffffaa"/>'}</svg></div>`;
  async function drawStart() {
    const st = $('#start');
    const recent = LS.get('recent', []);
    const auto = LS.get('autosave', null);
    let pubs = [];
    if (desk) pubs = await desk.published().catch(() => []);
    st.innerHTML = `<div class="st-in">
      <header class="st-h"><img src="engine/assets/district/logo.png" alt=""><div><h1>Game District Builder</h1><p>Build anything, script it with Lua, and publish it to Game District.</p></div>
        <div class="st-u">${profile ? `<span class="av">${esc((profile.username || '?')[0].toUpperCase())}</span><div><b>${esc(profile.username)}</b><em>Signed in from GameSphere</em></div>` : `<div><b>Not linked</b><em>${desk ? 'Open Game District in GameSphere once to link your account.' : 'Web version: publish by exporting a .gdx file.'}</em></div>`}</div></header>
      ${auto && auto.place ? `<div class="st-rec"><div><b>Pick up where you left off?</b><span>${esc(auto.file || (auto.place && auto.place.name) || 'Untitled')} wasn't saved (${new Date(auto.t).toLocaleString()}).</span></div><button data-st="recover" class="pri">Recover</button><button data-st="discard">Discard</button></div>` : ''}
      <h2>Start something new</h2>
      <div class="st-tpls">${GDB_T.TEMPLATES.map(t => `<button class="tpl" data-tpl="${t.id}">${tplArt(t)}<b>${esc(t.name)}</b><span>${esc(t.desc)}</span></button>`).join('')}</div>
      <div class="st-cols">
        <section><h2>Recent <button data-st="open" class="lnk">Open a file…</button></h2>
          <div class="st-list">${recent.length ? recent.map((r, n) => `<div class="st-li" data-rec="${n}"><i>◎</i><div><b>${esc(r.name)}</b><span>${esc(r.path || 'Saved in this browser')}</span></div><em>${new Date(r.t).toLocaleDateString()}</em><button class="st-x" data-recx="${n}" title="Remove from list">✕</button></div>`).join('') : '<p class="st-e">Nothing yet. Pick a template above, or open a .gdplace or Roblox .rbxlx file.</p>'}</div></section>
        <section><h2>Published${desk ? ' <button data-st="folder" class="lnk">Show folder</button>' : ''}</h2>
          <div class="st-list">${!desk ? '<p class="st-e">In the web version, publishing gives you a .gdx file to import in GameSphere.</p>' : pubs.length ? pubs.sort((a, b) => (b.updated || 0) - (a.updated || 0)).map(p => `<div class="st-li"><i>▶</i><div><b>${esc(p.name || p.id)}</b><span>Updated ${p.updated ? new Date(p.updated).toLocaleString() : ''}</span></div><button class="st-x" data-unpub="${esc(p.id)}" title="Remove from Game District">✕</button></div>`).join('') : '<p class="st-e">Nothing published yet. Build something and press Publish.</p>'}</div></section>
      </div>
      <footer class="st-f">Tip: you can drop a .gdplace, .rbxlx or .rbxmx file anywhere on this window to open it.</footer>
    </div>`;
  }
  $('#start').addEventListener('click', async e => {
    const t = e.target.closest('[data-tpl]'); if (t) return newFrom(t.dataset.tpl);
    const x = e.target.closest('[data-recx]'); if (x) { const l = LS.get('recent', []); l.splice(+x.dataset.recx, 1); LS.set('recent', l); return drawStart(); }
    const up = e.target.closest('[data-unpub]');
    if (up) { const ok = await ask('Remove from Game District?', 'It will disappear from Game District on this PC. Your .gdplace file is kept.', [{ label: 'Cancel', value: false }, { label: 'Remove', value: true, danger: true }]); if (ok) { await desk.unpublish(up.dataset.unpub); drawStart(); } return; }
    const r = e.target.closest('[data-rec]');
    if (r) {
      const it = LS.get('recent', [])[+r.dataset.rec]; if (!it) return;
      if (it.path && desk) { try { const f = await desk.read(it.path); openFileData(f, { path: it.path }); } catch (er) { toast("Couldn't open it", 'The file may have been moved or deleted.', 'error'); } }
      else if (it.key) { const p = LS.get('proj.' + it.key, null); if (p) openPlace(p, { key: it.key, file: it.name }); else toast("Couldn't find it", 'It may have been cleared from this browser.', 'error'); }
      return;
    }
    const s = e.target.closest('[data-st]'); if (!s) return;
    if (s.dataset.st === 'open') openDialog();
    if (s.dataset.st === 'folder') desk.openFolder();
    if (s.dataset.st === 'recover') { const a = LS.get('autosave', null); if (a && a.place) openPlace(a.place, { path: a.path, file: a.file, dirty: true }); }
    if (s.dataset.st === 'discard') { LS.del('autosave'); drawStart(); }
  });

  /* ============================================================== boot ============================================================== */
  drawToolbox();
  (async () => {
    if (desk) { try { profile = await desk.profile(); } catch (e) { profile = null; } }
    $('.sb-user').textContent = profile ? '● ' + profile.username : '';
    if (desk) desk.version().then(v => { $('.sb-sp').textContent = 'Game District Builder ' + v; }).catch(() => {});
    else $('.sb-sp').textContent = 'Game District Builder (web)';
    drawStart();
  })();

  return { get world() { return w; }, get sel() { return sel; }, select, openPlace, newFrom, importFile, play, stopPlay, save, insertPart, insertToolbox, commit, undo, redo, H, S, cam, C, publishDlg, snapThumb, openScript, drawStart };
})();
