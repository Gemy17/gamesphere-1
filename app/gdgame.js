'use strict';
// Game District engine, part 2: playing a place. Character controller (walk, jump, climb, ride platforms), camera
// (orbit, zoom, first person, shift lock, collision), animations and emotes, touch / controller / keyboard input,
// Game District behaviours (kill bricks, checkpoints, spinners ...), Lua scripts and their on-screen GUI.

GDE.Game = (() => {
  const T = window.THREE, D2R = Math.PI / 180;
  const { World, luau, hex2rgb, rgb2hex, isa, propsOf, eventsOf, CREATABLE, CLS } = GDE;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEYMAP = { Space: 'Space', Enter: 'Return', Tab: 'Tab', Backspace: 'Backspace', Escape: 'Escape', ShiftLeft: 'LeftShift', ShiftRight: 'RightShift', ControlLeft: 'LeftControl', ControlRight: 'RightControl', AltLeft: 'LeftAlt', AltRight: 'RightAlt', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
  const DIGITS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const keyName = code => KEYMAP[code] || (/^Key[A-Z]$/.test(code) ? code.slice(3) : /^Digit\d$/.test(code) ? DIGITS[+code[5]] : /^F\d+$/.test(code) ? code : 'Unknown');
  const R = 1.0, H = 5.3, STEP = 1.25;
  const EMOTES = [['wave', 'Wave', '👋'], ['dance', 'Dance', '💃'], ['dance2', 'Groove', '🕺'], ['cheer', 'Cheer', '🙌'], ['point', 'Point', '👉'], ['laugh', 'Laugh', '😂'], ['sit', 'Sit', '🪑'], ['flex', 'Flex', '💪']];

  /* ---------------- sounds (made on the fly, no files) ---------------- */
  let actx = null;
  function sfx(kind, vol = 0.5) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime, g = actx.createGain(); g.connect(actx.destination);
      const tone = (f0, f1, dur, type = 'sine', v = vol, at = 0) => {
        const o = actx.createOscillator(), gg = actx.createGain(); o.type = type; o.connect(gg); gg.connect(g);
        o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + dur);
        gg.gain.setValueAtTime(0.0001, t + at); gg.gain.exponentialRampToValueAtTime(v * 0.35, t + at + 0.015); gg.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
        o.start(t + at); o.stop(t + at + dur + 0.02);
      };
      if (kind === 'jump') tone(320, 560, 0.14, 'triangle', vol * 0.6);
      else if (kind === 'land') tone(140, 80, 0.08, 'sine', vol * 0.5);
      else if (kind === 'oof') { tone(420, 140, 0.32, 'square', vol * 0.45); tone(300, 90, 0.36, 'sawtooth', vol * 0.25); }
      else if (kind === 'coin') { tone(988, 988, 0.08, 'square', vol * 0.35); tone(1319, 1319, 0.22, 'square', vol * 0.35, 0.07); }
      else if (kind === 'check') { tone(660, 660, 0.12, 'triangle', vol); tone(880, 880, 0.12, 'triangle', vol, 0.1); tone(1320, 1320, 0.25, 'triangle', vol, 0.2); }
      else if (kind === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.3, 'triangle', vol, i * 0.11));
      else if (kind === 'bounce') tone(200, 900, 0.22, 'sine', vol);
      else if (kind === 'click') tone(700, 500, 0.05, 'triangle', vol * 0.5);
      else if (kind === 'badge') { tone(784, 784, 0.15, 'triangle', vol); tone(1175, 1175, 0.3, 'triangle', vol, 0.12); }
    } catch (e) { /* no audio */ }
  }

  class Game {
    constructor(host, place, opts = {}) {
      this.host = host; this.opts = opts; this.ev = opts.onEvent || (() => {}); this.out = opts.onOutput || (() => {});
      this.listen = new Map(); this.time = 0; this.paused = false; this.dead = false;
      host.classList.add('gde-host');
      host.innerHTML = `<canvas class="gde-cv"></canvas><div class="gde-bb"></div><div class="gde-gui"></div>
        <div class="gde-hud"><div class="gde-lb"></div><div class="gde-hp"><i></i></div></div>
        <div class="gde-btns"><div class="gde-b gde-menu" title="Menu">☰</div><div class="gde-b gde-emo" title="Emotes (B)">☺</div></div>
        <div class="gde-emotes"></div><div class="gde-toasts"></div><div class="gde-console"><div class="gde-con-h">Output <span>F9 to close</span></div><div class="gde-con-b"></div></div>
        <div class="gde-stick"><i></i></div><div class="gde-jump"><svg viewBox="0 0 24 24"><path d="M12 5l-7 8h4.5v6h5v-6H19z"/></svg></div><div class="gde-fade"></div>`;
      const $ = s => host.querySelector(s);
      this.cv = $('.gde-cv'); this.guiEl = $('.gde-gui'); this.bbEl = $('.gde-bb');
      /* renderer */
      const r = this.r = new T.WebGLRenderer({ canvas: this.cv, antialias: true });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, opts.touch ? 1.5 : 2));
      r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      this.cam = new T.PerspectiveCamera(70, 1, 0.1, 3000);
      /* world */
      this.w = new World({ onEvent: (k, i, a, b) => this.onWorld(k, i, a, b) });
      this.w.load(place || { tree: { c: 'DataModel', n: 'Game' } });
      if (!this.w.svc.Workspace.kids.some(k => k.isA('BasePart'))) this.addBaseplate();
      this.scene = this.w.scene;
      this.svc = this.w.svc;
      // remember where moving parts start
      this.w.parts.forEach(p => { p.home = p.p.Position.slice(); p.homeO = p.p.Orientation.slice(); });
      this.camInst = this.w.make('Camera', 'Camera'); this.camInst.runtime = true; this.w.setParent(this.camInst, this.svc.Workspace); this.svc.Workspace.p.CurrentCamera = this.camInst;
      /* player */
      const pl = this.player = this.w.make('Player', opts.username || 'Player'); pl.runtime = true;
      pl.p.UserId = opts.userId || 1; pl.p.DisplayName = opts.username || 'Player'; pl.p.AccountAge = 30;
      ['PlayerGui', 'Backpack', 'PlayerScripts'].forEach(c => { const x = this.w.make(c, c); x.runtime = true; x.parent = pl; pl.kids.push(x); });
      this.playerGui = pl.find('PlayerGui');
      this.w.setParent(pl, this.svc.Players); this.svc.Players.p.LocalPlayer = pl;
      this.svc.UserInputService.p.TouchEnabled = !!opts.touch;
      this.P = { x: 0, y: 5, z: 0, vx: 0, vy: 0, vz: 0, face: 0, ground: false, gpart: null, coyote: 0, jbuf: 0, airT: 0, climbing: false, stage: opts.stage || 0, alive: false, landT: 0, emote: '', emoteT: 0, phase: 0, visY: 0 };
      this.C = { yaw: 0, pitch: 0.3, dist: 16, want: 16, lock: false, tx: 0, ty: 0, tz: 0 };
      this.keys = {}; this.touchMove = { x: 0, y: 0 };
      this.tagged = new Map(); this.badges = new Set(opts.badges || []);
      this.setupInput(); this.setupHud();
      /* lua */
      try { this.setupLua(); } catch (e) { this.print('error', 'Scripting failed to start: ' + (e && e.message || e)); this.lua = null; }
      this.spawn(true);
      this.runScripts();
      // the player "joins" once the scripts have connected their events
      this.deferred = [() => { this.fire(this.svc.Players, 'PlayerAdded', 'i', pl.id); }];
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.cv); this.resize();
      this.last = performance.now();
      this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
    }
    addBaseplate() {
      const b = this.w.make('Part', 'Baseplate'); Object.assign(b.p, { Size: [512, 16, 512], Position: [0, -8, 0], Anchored: true, Color: '#5b5f69', Locked: true });
      this.w.setParent(b, this.svc.Workspace);
    }

    /* ======================================================== world events → Lua / GUI ======================================================== */
    onWorld(kind, i, a, b) {
      if (kind === 'event') {
        if (a === 'ChildAdded' || a === 'ChildRemoved') { if (this.isGui(i) || (b && this.isGui(b))) this.guiDirty = true; if (i.name === 'leaderstats' || (i.parent && i.parent.name === 'leaderstats') || i === this.player) this.lbDirty = true; }
        const L = this.listen.get(i.id); if (!L || !L.has(a)) return;
        if (b && b.id) this.fire(i, a, 'i', b.id); else this.fire(i, a, '');
        return;
      }
      if (kind === 'changed') {
        if (this.isGui(i)) this.guiDirty = true;
        if (i.parent && i.parent.name === 'leaderstats') this.lbDirty = true;
        if (i.cls === 'Humanoid' && i === this.hum) this.onHumanoid(a);
        if (a === 'Parent' && i.isA('BaseScript') && !i.ran) this.maybeRun(i);
        if (a === 'Parent' && i.isA('BasePart') && !i.home) { i.home = i.p.Position.slice(); i.homeO = i.p.Orientation.slice(); }
        const L = this.listen.get(i.id); if (L && L.has('Changed')) this.fire(i, 'Changed', 'pc', a);
        return;
      }
      if (kind === 'destroyed') { if (this.OUT) try { this.OUT.forget(i.id); } catch (e) {} this.listen.delete(i.id); if (this.isGui(i)) this.guiDirty = true; }
    }
    isGui(i) { for (let x = i; x; x = x.parent) if (x === this.playerGui || x.cls === 'BillboardGui') return true; return false; }
    fire(i, ev, tag, a, b, c) {
      if (!this.OUT) return;
      const id = typeof i === 'number' ? i : i.id;
      try { this.OUT.fire(id, ev, tag || '', a, b, c); } catch (e) { this.print('error', String(e && e.message || e)); }
    }
    print(kind, text) {
      text = String(text);
      this.out(kind, text, this.time);
      const b = this.host.querySelector('.gde-con-b');
      if (b) { const d = document.createElement('div'); d.className = 'k-' + kind; d.textContent = text; b.appendChild(d); while (b.children.length > 300) b.firstChild.remove(); b.scrollTop = b.scrollHeight; }
      if (kind === 'error' && this.opts.studio !== true) console.warn('[Game District script]', text);
    }

    /* ======================================================== Lua ======================================================== */
    setupLua() {
      if (!window.fengari || !window.GDE_LUA) { this.print('warn', 'Scripts are not available on this device.'); return; }
      const { lua, lauxlib, lualib, interop, to_luastring } = fengari;
      const L = this.L = lauxlib.luaL_newstate();
      lualib.luaL_openlibs(L);
      lauxlib.luaL_requiref(L, to_luastring('js'), interop.luaopen_js, 1); lua.lua_pop(L, 1);
      const out = {};
      window.__GDE_IN = this.bridge(); window.__GDE_OUT = out;
      if (lauxlib.luaL_loadstring(L, to_luastring(GDE_LUA)) !== lua.LUA_OK || lua.lua_pcall(L, 0, 0, 0) !== lua.LUA_OK) throw new Error(lua.lua_tojsstring(L, -1));
      this.OUT = out;
    }
    runScripts() {
      if (!this.OUT) return;
      const ok = s => s.isA('BaseScript') && !s.p.Disabled && s.p.Enabled !== false;
      const run = (root, cls) => root.descendants().forEach(s => { if (s.cls === cls && ok(s)) this.runScript(s); });
      run(this.svc.Workspace, 'Script'); run(this.svc.ServerScriptService, 'Script');
      const sps = this.svc.StarterPlayer.find('StarterPlayerScripts'), ps = this.player.find('PlayerScripts');
      if (sps) sps.kids.forEach(k => { const c = this.w.clone(k); c.parent = ps; ps.kids.push(c); });
      run(ps, 'LocalScript');
      run(this.svc.ReplicatedFirst, 'LocalScript');
      this.started = true;
    }
    runScript(s) {
      if (!this.OUT || s.ran) return;
      s.ran = true;
      try { this.OUT.run(s.id, luau(s.p.Source || '')); } catch (e) { this.print('error', s.fullName() + ': ' + (e && e.message || e)); }
    }
    maybeRun(s) {
      if (!this.started || s.p.Disabled || s.p.Enabled === false) return;
      const anc = a => s.isDescendantOf(a);
      if (s.cls === 'Script' && (anc(this.svc.Workspace) || anc(this.svc.ServerScriptService))) this.runScript(s);
      if (s.cls === 'LocalScript' && (anc(this.player) || (this.char && anc(this.char)))) this.runScript(s);
    }
    bridge() {
      const w = this.w, g = this, I = id => w.get(id);
      const SET = {
        num: (i, k, a) => { w.set(i, k, +a); }, int: (i, k, a) => { w.set(i, k, Math.trunc(+a)); }, str: (i, k, a) => { w.set(i, k, String(a)); }, bool: (i, k, a) => { w.set(i, k, !!a); },
        v3: (i, k, a, b, c) => { w.set(i, k, [+a, +b, +c]); }, v2: (i, k, a, b) => { w.set(i, k, [+a, +b]); }, c3: (i, k, a, b, c) => { w.set(i, k, rgb2hex(a, b, c)); },
        udim: (i, k, a, b) => { w.set(i, k, [+a, +b]); }, udim2: (i, k, a, b, c, d) => { w.set(i, k, [+a, +b, +c, +d]); },
        cf: (i, k, a, b, c, d, e, f) => { w.set(i, 'CFrame', [+a, +b, +c, +d, +e, +f]); }
      };
      let ray = [0, 0, 0, 0, 0, 0, 0];
      return {
        cls(id) { const i = I(id); return i ? i.cls : 'Instance'; },
        isa(id, c) { const i = I(id); return !!i && (i.isA(c) || (c === 'PVInstance' && (i.isA('BasePart') || i.isA('Model')))); },
        alive(id) { const i = I(id); return !!i && i.alive; },
        ptype(id, k) {
          const i = I(id); if (!i) return undefined;
          if (k === 'ClassName') return undefined;
          const t = propsOf(i.cls)[k]; return t;
        },
        hasev(id, k) { const i = I(id); return !!i && eventsOf(i.cls).has(k); },
        get(id, k) {
          const i = I(id); if (!i) return undefined;
          if (k === 'Name') return i.name;
          if (k === 'ClassName') return i.cls;
          const t = propsOf(i.cls)[k], v = i.p[k];
          if (t === 'inst') return v && v.alive ? v.id : -1;
          if (k === 'IsPlaying') return !!i.playing;
          if (t && t.startsWith('enum:')) return v || '';
          return v;
        },
        comp(id, k, n) {
          const i = I(id); if (!i) return 0;
          const t = propsOf(i.cls)[k];
          if (t === 'c3') return hex2rgb(i.p[k])[n];
          if (t === 'cf') { if (i.cls === 'Camera') return (i.p.CFrame || [0, 0, 0, 0, 0, 0])[n]; return n < 3 ? i.p.Position[n] : i.p.Orientation[n - 3]; }
          const v = i.p[k]; return Array.isArray(v) ? (+v[n] || 0) : 0;
        },
        set(id, k, a, b, c, d, e, f) {
          const i = I(id); if (!i) return 'Instance was destroyed';
          if (k === 'Name') { w.set(i, 'Name', String(a)); return; }
          if (k === 'ClassName') return 'ClassName is read only';
          const t = propsOf(i.cls)[k]; if (!t) return k + ' is not a valid member of ' + i.cls;
          // characters: moving the root part moves the player
          if (i.ghost && (k === 'Position' || k === 'CFrame')) { g.teleport(+a, +b - (i.name === 'Head' ? 4.66 : 3), +c, k === 'CFrame' ? +e : null); return; }
          if (i.ghost && (k === 'Velocity' || k === 'AssemblyLinearVelocity')) { g.P.vx = +a; g.P.vy = +b; g.P.vz = +c; if (+b > 0) g.P.ground = false; return; }
          if (i.cls === 'Camera' && k === 'CFrame') { i.p.CFrame = [+a, +b, +c, +d, +e, +f]; return; }
          if (t === 'inst') { const o = a >= 0 ? I(a) : null; w.set(i, k, o); return; }
          if (t === 'bc') { SET.c3(i, 'Color', a, b, c); return; }
          if (t.startsWith('enum:')) { w.set(i, k, String(a)); return; }
          if (i.cls === 'Sound' && k === 'Playing') { if (a) g.playSound(i); else i.playing = false; }
          (SET[t] || SET.str)(i, k, a, b, c, d, e, f);
        },
        find(id, name, rec) { const i = I(id); if (!i) return -1; const f = rec ? i.descendants().find(k => k.name === name) : i.find(name); return f ? f.id : -1; },
        findc(id, c, isA, rec) { const i = I(id); if (!i) return -1; const list = rec ? i.descendants() : i.kids; const f = list.find(k => isA ? k.isA(c) : k.cls === c); return f ? f.id : -1; },
        nkids(id) { const i = I(id); return i ? i.kids.length : 0; },
        kid(id, n) { const i = I(id); return i && i.kids[n] ? i.kids[n].id : -1; },
        parent(id) { const i = I(id); return i && i.parent ? i.parent.id : -1; },
        setparent(id, pid) { const i = I(id); if (!i) return 'Instance was destroyed'; const p = pid >= 0 ? I(pid) : null; if (pid >= 0 && !p) return 'Parent was destroyed'; return w.setParent(i, p) || undefined; },
        new(c) { if (!CREATABLE.has(c)) return -1; const i = w.make(c); if (i.isA('BasePart') && c !== 'SpawnLocation') i.p.Anchored = false; return i.id; },
        destroy(id) { const i = I(id); if (i && i !== g.player && !(i.ghost && i.name === 'HumanoidRootPart')) w.destroy(i); },
        clone(id) { const i = I(id); if (!i || i.p.Archivable === false) return -1; const c = w.clone(i); return c.id; },
        fullname(id) { const i = I(id); return i ? i.fullName() : '?'; },
        service(n) { if (n === 'DataModel') return w.root.id; const s = w.svc[n]; return s ? s.id : -1; },
        listen(id, ev) { let s = g.listen.get(id); if (!s) g.listen.set(id, s = new Set()); s.add(ev); const i = I(id); if (i && ev === 'Touched') i.touchListen = true; if (i && (ev === 'MouseButton1Click' || ev === 'Activated' || ev === 'MouseButton1Down')) g.guiDirty = true; },
        print(kind, text) { g.print(kind, text); },
        keydown(n) { return !!Object.keys(g.keys).find(c => g.keys[c] && keyName(c) === n); },
        localplayer() { return g.player.id; },
        playerof(cid) { return g.char && g.char.id === cid ? g.player.id : -1; },
        studio() { return !!g.opts.studio; },
        luasrc(id) { const i = I(id); return i ? luau(i.p.Source || '') : ''; },
        attrtype(id, k) { const i = I(id); if (!i || !(k in i.attrs)) return 'nil'; const v = i.attrs[k]; return v && v.t ? v.t : 'v'; },
        attr(id, k) { const i = I(id); return i ? i.attrs[k] : undefined; },
        attrc(id, k, n) { const i = I(id); return i && i.attrs[k] && i.attrs[k].v ? i.attrs[k].v[n] : 0; },
        setattr(id, k, t, a, b, c) { const i = I(id); if (!i) return; if (t === 'nil') delete i.attrs[k]; else if (t === 'c3' || t === 'v3') i.attrs[k] = { t, v: [a, b, c] }; else i.attrs[k] = a; w.emit(i, 'AttributeChanged', k); const L = g.listen.get(id); if (L && L.has('Changed')) g.fire(i, 'Changed', 'pc', '@' + k); },
        attrcount(id) { const i = I(id); return i ? Object.keys(i.attrs).length : 0; },
        attrname(id, n) { const i = I(id); return i ? Object.keys(i.attrs)[n] : ''; },
        dsget(store, key) { return g.opts.datastore ? g.opts.datastore.get(store + '|' + key) : (g.mem || {})[store + '|' + key]; },
        dsset(store, key, val) { if (g.opts.datastore) g.opts.datastore.set(store + '|' + key, val); else (g.mem = g.mem || {})[store + '|' + key] = val; },
        raycast(ox, oy, oz, dx, dy, dz, ignore) {
          const ig = new Set(String(ignore || '').split(',').filter(Boolean).map(Number));
          const skip = i => { for (let x = i; x; x = x.parent) if (ig.has(x.id)) return true; return false; };
          const len = Math.hypot(dx, dy, dz); const h = w.raycast([ox, oy, oz], [dx, dy, dz], len, i => i.p.CanQuery !== false && !skip(i));
          if (!h) return -1; ray = [h.point[0], h.point[1], h.point[2], h.normal[0], h.normal[1], h.normal[2], h.t]; return h.inst.id;
        },
        rayr(n) { return ray[n]; },
        call(id, m, a, b, c, d, e, f) { return g.call(I(id), m, a, b, c, d, e, f); }
      };
    }
    call(i, m, a, b, c, d, e, f) {
      if (!i) return undefined;
      const w = this.w;
      switch (m) {
        case 'MoveTo': if (i === this.char) this.teleport(a, b, c); else this.pivot(i, [a, b, c], null); return;
        case 'PivotTo': if (i === this.char) this.teleport(a, b - 3, c, e); else this.pivot(i, [a, b, c], [d, e, f]); return;
        case 'Pivot': { const pv = this.pivotOf(i); return pv[a]; }
        case 'Extents': { const bb = this.bounds(i); return bb ? bb[1][a] - bb[0][a] : 0; }
        case 'ApplyImpulse': if (i.ghost) { this.P.vx += a; this.P.vy += b; this.P.vz += c; this.P.ground = false; } else { i.p.Velocity = [i.p.Velocity[0] + a, i.p.Velocity[1] + b, i.p.Velocity[2] + c]; } return;
        case 'Touching': { const list = this.touchingNow ? [...this.touchingNow].filter(p => p === i) : []; return a < 0 ? (list.length ? this.charParts.length : 0) : (this.charParts[a] || {}).id; }
        case 'TakeDamage': if (i === this.hum) w.set(i, 'Health', Math.max(0, i.p.Health - Math.max(0, a))); return;
        case 'ChangeState': if (i === this.hum && a === 'Jumping' && this.P.ground) this.jump(); if (i === this.hum && a === 'Dead') w.set(i, 'Health', 0); return;
        case 'GetState': return !this.P.alive ? 'Dead' : this.P.climbing ? 'Climbing' : this.P.ground ? 'Running' : this.P.vy > 0 ? 'Jumping' : 'Freefall';
        case 'Emote': this.emote(String(a || '').replace(/.*[/:]/, '')); return;
        case 'Move': this.scriptMove = [a, b, c]; return;
        case 'LoadCharacter': this.spawn(); return;
        case 'Kick': this.ev('kick', String(a || 'You were kicked from this experience.')); this.pause(true); return;
        case 'Play': this.playSound(i); return;
        case 'Stop': i.playing = false; if (i.audio) { i.audio.pause(); } return;
        case 'Emit': return;
        case 'AwardBadge': if (!this.badges.has(a)) { this.badges.add(a); this.toast('Badge Awarded', `${esc(this.player.name)} won a badge in ${esc(this.opts.placeName || 'this experience')}!`, 'badge'); sfx('badge'); this.ev('badge', a); } return true;
        case 'HasBadge': return this.badges.has(a);
        case 'Prompt': this.toast('Purchases are off', "Game District doesn't sell anything yet. Everything here is free.", 'info'); return;
        case 'Chat': this.toast(i.name, esc(a), 'chat'); return;
        case 'AddTag': (i.tags = i.tags || new Set()).add(a); return;
        case 'RemoveTag': if (i.tags) i.tags.delete(a); return;
        case 'HasTag': return !!(i.tags && i.tags.has(a));
        case 'Tags': return i.tags ? [...i.tags].join('\n') : '';
        case 'TaggedCount': return this.taggedList(a).length;
        case 'Tagged': return (this.taggedList(a)[b] || {}).id;
      }
      return undefined;
    }
    taggedList(tag) { const out = []; this.w.root.descendants().forEach(i => { if (i.tags && i.tags.has(tag)) out.push(i); }); return out; }
    playSound(i) {
      i.playing = true;
      const id = String(i.p.SoundId || '');
      const m = /^gd:\/\/(\w+)/.exec(id);
      if (m) { sfx(m[1], Math.min(1, +i.p.Volume || 0.5)); setTimeout(() => { i.playing = false; this.fire(i, 'Ended', ''); }, 400); return; }
      if (/^data:audio\//.test(id)) { try { i.audio = i.audio || new Audio(id); i.audio.volume = Math.min(1, +i.p.Volume || 0.5); i.audio.loop = !!i.p.Looped; i.audio.currentTime = 0; i.audio.play().catch(() => {}); i.audio.onended = () => { i.playing = false; this.fire(i, 'Ended', ''); }; } catch (e) {} return; }
      sfx('click', 0.2);
    }

    /* ======================================================== models: pivots ======================================================== */
    bounds(i) {
      const parts = i.isA('BasePart') ? [i] : i.descendants().filter(k => k.isA('BasePart'));
      if (!parts.length) return null;
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      parts.forEach(p => { const o = this.w.obb(p); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], o.min[a]); mx[a] = Math.max(mx[a], o.max[a]); } });
      return [mn, mx];
    }
    pivotOf(i) {
      if (i === this.char) return [this.P.x, this.P.y + 3, this.P.z, 0, this.P.face / D2R + 180, 0];
      const pp = i.isA('BasePart') ? i : (i.p.PrimaryPart && i.p.PrimaryPart.alive ? i.p.PrimaryPart : null);
      if (pp) return [...pp.p.Position, ...pp.p.Orientation];
      const b = this.bounds(i); if (!b) return [0, 0, 0, 0, 0, 0];
      return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, (b[0][2] + b[1][2]) / 2, 0, 0, 0];
    }
    pivot(i, pos, ori) {
      const cur = this.pivotOf(i), w = this.w;
      if (i.isA('BasePart') && !i.isA('Model')) { w.set(i, 'CFrame', [...pos, ...(ori || i.p.Orientation)]); return; }
      const from = new T.Matrix4().compose(new T.Vector3(...cur.slice(0, 3)), new T.Quaternion().setFromEuler(new T.Euler(cur[3] * D2R, cur[4] * D2R, cur[5] * D2R, 'YXZ')), new T.Vector3(1, 1, 1));
      const o = ori || cur.slice(3);
      const to = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(o[0] * D2R, o[1] * D2R, o[2] * D2R, 'YXZ')), new T.Vector3(1, 1, 1));
      const delta = to.multiply(from.invert());
      i.descendants().filter(k => k.isA('BasePart')).forEach(p => {
        const m = new T.Matrix4().compose(new T.Vector3(...p.p.Position), new T.Quaternion().setFromEuler(new T.Euler(p.p.Orientation[0] * D2R, p.p.Orientation[1] * D2R, p.p.Orientation[2] * D2R, 'YXZ')), new T.Vector3(1, 1, 1));
        m.premultiply(delta);
        const P = new T.Vector3(), Q = new T.Quaternion(); m.decompose(P, Q, new T.Vector3()); const E = new T.Euler().setFromQuaternion(Q, 'YXZ');
        w.set(p, 'CFrame', [P.x, P.y, P.z, E.x / D2R, E.y / D2R, E.z / D2R]);
        if (p.home) { p.home = [P.x, P.y, P.z]; }
      });
    }

    /* ======================================================== character ======================================================== */
    spawnPoint() {
      const parts = [...this.w.parts];
      const stage = this.P.stage;
      let s = stage > 0 && parts.find(p => p.p.Checkpoint === stage);
      if (!s) { const rl = this.player.p.RespawnLocation; if (rl && rl.alive && rl.mesh) s = rl; }
      if (!s) { const sp = parts.filter(p => p.cls === 'SpawnLocation' && p.p.Enabled !== false); s = sp[Math.floor(Math.random() * sp.length)]; }
      if (!s) s = parts.find(p => p.p.Checkpoint === 1);
      if (!s) return [0, 40, 0, 0];
      const o = this.w.obb(s);
      return [s.p.Position[0], o.max[1] + 0.05, s.p.Position[2], (s.p.Orientation[1] || 0) * D2R];
    }
    spawn(first) {
      const w = this.w, P = this.P;
      if (this.char) { this.fire(this.player, 'CharacterRemoving', 'i', this.char.id); w.destroy(this.char); }
      if (this.av) { this.scene.remove(this.av); this.av = null; }
      this.clearPieces();
      // the model scripts see
      const ch = this.char = w.make('Model', this.player.name); ch.runtime = true;
      const mk = (n, size) => { const p = w.make('Part', n); p.ghost = true; Object.assign(p.p, { Size: size, Anchored: true, CanCollide: false, Transparency: n === 'HumanoidRootPart' ? 1 : 0, Color: '#f3c39f' }); p.parent = ch; ch.kids.push(p); return p; };
      this.charParts = [mk('HumanoidRootPart', [2, 2, 1]), mk('Head', [2, 1, 1]), mk('Torso', [2, 2, 1]), mk('Left Arm', [1, 2, 1]), mk('Right Arm', [1, 2, 1]), mk('Left Leg', [1, 2, 1]), mk('Right Leg', [1, 2, 1])];
      ch.p.PrimaryPart = this.charParts[0];
      const hum = this.hum = w.make('Humanoid', 'Humanoid'); hum.parent = ch; ch.kids.push(hum);
      const sp = this.svc.StarterPlayer.p; hum.p.WalkSpeed = sp.CharacterWalkSpeed || 16; hum.p.JumpPower = sp.CharacterJumpPower || 50; hum.p.DisplayName = this.player.p.DisplayName;
      const [x, y, z, yaw] = this.spawnPoint();
      Object.assign(P, { x, y, z, vx: 0, vy: 0, vz: 0, face: yaw + Math.PI, ground: false, gpart: null, alive: true, climbing: false, airT: 0, emote: '', visY: 0 });
      if (first) { this.C.yaw = yaw; this.C.pitch = 0.32; }
      this.syncChar();
      w.setParent(ch, this.svc.Workspace);
      this.player.p.Character = ch;
      // visible avatar
      const av = this.av = GDA.build(this.opts.avatar); av.userData.shadow.visible = false;
      av.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      this.scene.add(av);
      // copy StarterGui (ResetOnSpawn) and StarterCharacterScripts
      this.playerGui.kids.slice().forEach(k => { if (k.cls === 'ScreenGui' && k.p.ResetOnSpawn !== false) w.destroy(k); });
      this.svc.StarterGui.kids.forEach(k => { if (first || !(k.cls === 'ScreenGui' && k.p.ResetOnSpawn === false)) { const c = w.clone(k); w.setParent(c, this.playerGui); } });
      const scs = this.svc.StarterPlayer.find('StarterCharacterScripts');
      if (scs) scs.kids.forEach(k => { const c = w.clone(k); w.setParent(c, ch); });
      if (this.started) { this.playerGui.descendants().concat(ch.descendants()).forEach(s => { if (s.cls === 'LocalScript' || s.cls === 'Script') this.maybeRun(s); }); }
      else this.after = () => { this.playerGui.descendants().concat(ch.descendants()).forEach(s => { if (s.cls === 'LocalScript' || s.cls === 'Script') this.maybeRun(s); }); };
      this.guiDirty = true; this.lbDirty = true;
      this.fire(this.player, 'CharacterAdded', 'i', ch.id);
      this.ev('spawn', { stage: P.stage });
      this.lastHealth = hum.p.Health;
    }
    teleport(x, y, z, yawDeg) {
      const P = this.P; Object.assign(P, { x, y, z, vx: 0, vy: 0, vz: 0, ground: false, gpart: null });
      if (yawDeg != null) P.face = yawDeg * D2R + Math.PI;
      this.C.tx = x; this.C.ty = y + 4.5; this.C.tz = z;
    }
    syncChar() {
      if (!this.charParts) return;
      const P = this.P, yaw = P.face, s = Math.sin(yaw), c = Math.cos(yaw), od = yaw / D2R - 180;
      const put = (p, dx, dy, dz) => { p.p.Position = [P.x + c * dx + s * dz, P.y + dy, P.z - s * dx + c * dz]; p.p.Orientation = [0, od, 0]; p.p.Velocity = [P.vx, P.vy, P.vz]; p.obb = null; };
      const [hrp, head, torso, la, ra, ll, rl] = this.charParts;
      put(hrp, 0, 3, 0); put(head, 0, 4.66, 0); put(torso, 0, 3, 0); put(la, -1.5, 3, 0); put(ra, 1.5, 3, 0); put(ll, -0.5, 1, 0); put(rl, 0.5, 1, 0);
      if (this.hum) this.hum.p.MoveDirection = [this.moveDir ? this.moveDir[0] : 0, 0, this.moveDir ? this.moveDir[1] : 0];
    }
    onHumanoid(k) {
      const h = this.hum;
      if (k === 'Health') {
        h.p.Health = Math.max(0, Math.min(h.p.MaxHealth, +h.p.Health));
        if (this.lastHealth !== h.p.Health) { this.lastHealth = h.p.Health; this.fire(h, 'HealthChanged', 'n', h.p.Health); }
        if (h.p.Health <= 0 && this.P.alive) this.die();
      }
      if (k === 'Jump' || (k === 'Sit' && h.p.Sit)) this.emote(h.p.Sit ? 'sit' : '');
    }
    die(reason) {
      const P = this.P; if (!P.alive) return;
      P.alive = false; sfx('oof', 0.6);
      if (this.hum && this.hum.p.Health > 0) { this.hum.p.Health = 0; this.fire(this.hum, 'HealthChanged', 'n', 0); }
      if (this.hum) this.fire(this.hum, 'Died', '');
      this.breakApart();
      this.ev('die', { reason });
      const t = Math.max(1, Math.min(6, +this.svc.Players.p.RespawnTime || 3)) * 0.7;
      clearTimeout(this.respawnT);
      this.respawnT = setTimeout(() => { if (!this.dead && this.svc.Players.p.CharacterAutoLoads !== false) this.spawn(); }, t * 1000);
    }
    breakApart() {
      const av = this.av; if (!av) return;
      av.updateMatrixWorld(true);
      const u = av.userData;
      this.pieces = [u.head, u.torso, u.armL, u.armR, u.legL, u.legR].filter(Boolean).map((g, n) => {
        const m = g.matrixWorld.clone(); const piece = g.clone(true); piece.matrixAutoUpdate = true;
        const P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(); m.decompose(P, Q, S); piece.position.copy(P); piece.quaternion.copy(Q);
        this.scene.add(piece);
        const a = Math.random() * Math.PI * 2;
        return { o: piece, v: new T.Vector3(Math.cos(a) * 8 + this.P.vx * 0.5, 14 + Math.random() * 10, Math.sin(a) * 8 + this.P.vz * 0.5), w: new T.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), rest: false };
      });
      this.scene.remove(av); this.av = null;
    }
    clearPieces() { (this.pieces || []).forEach(p => this.scene.remove(p.o)); this.pieces = null; }
    jump() { const P = this.P, h = this.hum ? this.hum.p : { JumpPower: 50 }; const g = +this.svc.Workspace.p.Gravity || 196.2; P.vy = h.UseJumpPower === false ? Math.sqrt(2 * g * (+h.JumpHeight || 7.2)) : (+h.JumpPower || 0); P.ground = false; P.gpart = null; P.coyote = 0; P.jbuf = 0; P.climbing = false; sfx('jump', 0.35); if (this.hum) this.fire(this.hum, 'Jumping', 'b', true); }
    emote(name) { const P = this.P; if (!name) { P.emote = ''; return; } P.emote = name; P.emoteT = 0; this.hideEmotes(); }

    /* ======================================================== input ======================================================== */
    setupInput() {
      const h = this.host, C = this.C, cv = this.cv, $ = s => h.querySelector(s);
      this.kd = e => {
        if (this.paused || (e.target && e.target.matches && e.target.matches('input, textarea, [contenteditable]'))) return;
        if (!this.keys[e.code]) this.uis('InputBegan', keyName(e.code), 'Keyboard');
        this.keys[e.code] = true;
        if (e.code === 'Space') { this.P.jbuf = 0.14; this.uis('JumpRequest'); }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { if (!e.repeat) this.setLock(!C.lock); }
        if (e.code === 'KeyI') C.want = Math.max(0.5, C.want / 1.25);
        if (e.code === 'KeyO') C.want = Math.min(60, C.want * 1.25 + 0.5);
        if (e.code === 'KeyB' && !e.repeat) this.toggleEmotes();
        if (e.code === 'F9') { $('.gde-console').classList.toggle('on'); e.preventDefault(); }
        if (/^Digit[1-8]$/.test(e.code) && this.emotesOpen) this.emote(EMOTES[+e.code[5] - 1][0]);
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && this.P.emote && this.P.emote !== 'sit') this.P.emote = '';
        if (e.code === 'Space' && this.P.emote === 'sit') this.P.emote = '';
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      };
      this.ku = e => { if (this.keys[e.code]) this.uis('InputEnded', keyName(e.code), 'Keyboard'); this.keys[e.code] = false; };
      this.blur = () => { this.keys = {}; };
      addEventListener('keydown', this.kd); addEventListener('keyup', this.ku); addEventListener('blur', this.blur);
      // mouse / touch
      const stick = $('.gde-stick'), knob = stick.querySelector('i');
      let joy = null, look = null; const touches = new Map();
      cv.addEventListener('contextmenu', e => e.preventDefault());
      cv.addEventListener('pointerdown', e => {
        if (this.paused) return;
        if (actx && actx.state === 'suspended') actx.resume();
        this.uis('InputBegan', 'Unknown', e.pointerType === 'touch' ? 'Touch' : e.button === 2 ? 'MouseButton2' : 'MouseButton1');
        if (document.pointerLockElement === cv) return;
        cv.setPointerCapture(e.pointerId);
        const r = cv.getBoundingClientRect();
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (e.pointerType !== 'mouse' && e.clientX - r.left < r.width * 0.42 && e.clientY - r.top > r.height * 0.3 && !joy) {
          joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
          const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
          stick.style.left = (e.clientX - r.left) / z + 'px'; stick.style.top = (e.clientY - r.top) / z + 'px'; stick.classList.add('on');
        } else look = { id: e.pointerId, x: e.clientX, y: e.clientY };
        this.hideEmotes();
      });
      cv.addEventListener('pointermove', e => {
        if (document.pointerLockElement === cv) { C.yaw -= e.movementX * 0.0045; C.pitch = Math.max(-1.35, Math.min(1.35, C.pitch + e.movementY * 0.0035)); return; }
        const tp = touches.get(e.pointerId); if (tp) { tp.px = tp.x; tp.py = tp.y; tp.x = e.clientX; tp.y = e.clientY; }
        if (touches.size === 2 && !joy) { // pinch to zoom
          const [a, b] = [...touches.values()]; if (a.px != null && b.px != null) { const d0 = Math.hypot(a.px - b.px, a.py - b.py), d1 = Math.hypot(a.x - b.x, a.y - b.y); C.want = Math.max(0.5, Math.min(60, C.want * d0 / Math.max(1, d1))); }
          return;
        }
        if (joy && e.pointerId === joy.id) {
          const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, max = 56 * z;
          let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const l = Math.hypot(dx, dy);
          if (l > max) { dx *= max / l; dy *= max / l; }
          knob.style.transform = `translate(${dx / z}px, ${dy / z}px)`; this.touchMove.x = dx / max; this.touchMove.y = dy / max;
        } else if (look && e.pointerId === look.id) {
          const sc = e.pointerType === 'mouse' ? 1 : 1.3;
          C.yaw -= (e.clientX - look.x) * 0.0062 * sc; C.pitch = Math.max(-1.35, Math.min(1.35, C.pitch + (e.clientY - look.y) * 0.0048 * sc));
          look.x = e.clientX; look.y = e.clientY;
        }
      });
      const end = e => {
        touches.delete(e.pointerId);
        if (joy && e.pointerId === joy.id) { joy = null; this.touchMove.x = this.touchMove.y = 0; knob.style.transform = ''; stick.classList.remove('on'); }
        if (look && e.pointerId === look.id) look = null;
        this.uis('InputEnded', 'Unknown', e.pointerType === 'touch' ? 'Touch' : 'MouseButton1');
      };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      cv.addEventListener('wheel', e => { C.want = Math.max(0.5, Math.min(60, C.want * (e.deltaY > 0 ? 1.15 : 1 / 1.15))); e.preventDefault(); }, { passive: false });
      const jb = $('.gde-jump');
      jb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.P.jbuf = 0.14; this.touchJump = true; jb.classList.add('down'); if (this.P.emote) this.P.emote = ''; });
      const jup = () => { this.touchJump = false; jb.classList.remove('down'); };
      jb.addEventListener('pointerup', jup); jb.addEventListener('pointercancel', jup); jb.addEventListener('pointerleave', jup);
      $('.gde-menu').addEventListener('click', () => this.ev('menu'));
      $('.gde-emo').addEventListener('click', () => this.toggleEmotes());
      $('.gde-emotes').innerHTML = EMOTES.map(([k, l, i], n) => `<div class="gde-emote" data-e="${k}"><span>${i}</span><b>${l}</b><em>${n + 1}</em></div>`).join('');
      h.querySelectorAll('.gde-emote').forEach(x => x.addEventListener('click', () => this.emote(x.dataset.e)));
      this.padPrev = [];
    }
    uis(ev, key, type) {
      const u = this.svc.UserInputService, L = this.listen.get(u.id);
      if (!L || !L.has(ev)) return;
      if (ev === 'JumpRequest') this.fire(u, ev, ''); else this.fire(u, ev, 'in', key, type, false);
    }
    setLock(on) {
      const C = this.C; C.lock = on;
      try { if (on && !this.opts.touch) this.cv.requestPointerLock(); else if (document.pointerLockElement === this.cv) document.exitPointerLock(); } catch (e) {}
      this.host.classList.toggle('gde-locked', on);
    }
    toggleEmotes() { this.emotesOpen = !this.emotesOpen; this.host.querySelector('.gde-emotes').classList.toggle('on', this.emotesOpen); }
    hideEmotes() { if (this.emotesOpen) this.toggleEmotes(); }
    pollPad(dt) {
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      const gp = this.opts.getPad ? this.opts.getPad() : pads[0];
      if (!gp) return [0, 0];
      const dz = v => Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
      const btn = n => !!(gp.buttons[n] && (gp.buttons[n].pressed || gp.buttons[n].value > 0.5));
      const pressed = n => btn(n) && !this.padPrev[n];
      const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz((gp.mapping === 'standard' ? gp.axes[3] : gp.axes[5] != null ? gp.axes[5] : gp.axes[3]) || 0);
      const C = this.C;
      C.yaw -= rx * dt * 3.4; C.pitch = Math.max(-1.35, Math.min(1.35, C.pitch + ry * dt * 2.2));
      if (pressed(0)) { this.P.jbuf = 0.14; if (this.P.emote) this.P.emote = ''; }
      this.padJump = btn(0);
      if (btn(6)) C.want = Math.min(60, C.want * (1 + dt * 1.5));
      if (btn(7)) C.want = Math.max(0.5, C.want / (1 + dt * 1.5));
      if (pressed(9) || pressed(8)) this.ev('menu');
      if (pressed(3)) this.toggleEmotes();
      if (pressed(11)) this.setLock(!C.lock);
      if (this.emotesOpen) { [12, 15, 13, 14].forEach((b, n) => { if (pressed(b)) this.emote(EMOTES[n][0]); }); }
      this.padPrev = gp.buttons.map(b => !!(b && (b.pressed || b.value > 0.5)));
      if (lx || ly) this.lastInput = 'pad';
      return [lx, ly];
    }

    /* ======================================================== HUD and GUI ======================================================== */
    setupHud() {
      const h = this.host;
      h.classList.toggle('gde-touch', !!this.opts.touch);
      if (this.opts.hideMenu) h.querySelector('.gde-menu').style.display = 'none';
    }
    toast(title, body, kind = 'info', ms = 4200) {
      const box = this.host.querySelector('.gde-toasts'), d = document.createElement('div');
      d.className = 'gde-toast k-' + kind; d.innerHTML = `<i></i><div><b>${esc(title)}</b><span>${body}</span></div>`;
      box.appendChild(d); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, ms);
    }
    drawLeaderboard() {
      this.lbDirty = false;
      const ls = this.player.find('leaderstats'), el = this.host.querySelector('.gde-lb');
      if (!ls || !ls.kids.length) { el.innerHTML = ''; el.classList.remove('on'); return; }
      const stats = ls.kids.filter(k => k.isA('ValueBase')).slice(0, 4);
      const fmt = v => typeof v === 'number' ? (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e4 ? (v / 1e3).toFixed(1) + 'K' : String(Math.round(v * 100) / 100)) : esc(v);
      el.innerHTML = `<div class="gde-lb-r h"><span>People</span>${stats.map(s => `<span>${esc(s.name)}</span>`).join('')}</div><div class="gde-lb-r"><span>${esc(this.player.name)}</span>${stats.map(s => `<span>${fmt(s.p.Value)}</span>`).join('')}</div>`;
      el.classList.add('on');
    }
    drawGui() {
      this.guiDirty = false;
      const root = this.guiEl; root.innerHTML = '';
      const W = root.clientWidth || 800, Hh = root.clientHeight || 600;
      const font = f => ({ Arcade: '"Courier New", monospace', Code: 'Consolas, monospace', Cartoon: '"Comic Sans MS", cursive', LuckiestGuy: '"Arial Black", Impact, sans-serif', FredokaOne: '"Arial Rounded MT Bold", "Segoe UI", sans-serif', Bangers: 'Impact, sans-serif', GothamBlack: '"Segoe UI Black", "Segoe UI", sans-serif' }[f] || '"Segoe UI", system-ui, sans-serif');
      const weight = f => /Bold|Black|Fredoka|Luckiest|Bangers/.test(f || '') ? 800 : 500;
      const draw = (inst, parentEl, pw, ph) => {
        inst.kids.slice().sort((a, b) => (a.p.ZIndex || 0) - (b.p.ZIndex || 0)).forEach(k => {
          if (!k.isA('GuiObject') || !k.p.Visible) return;
          const p = k.p, d = document.createElement(k.cls === 'TextBox' ? 'input' : 'div');
          const w = p.Size[0] * pw + p.Size[1], hh = p.Size[2] * ph + p.Size[3];
          const x = p.Position[0] * pw + p.Position[1] - (p.AnchorPoint[0] || 0) * w, y = p.Position[2] * ph + p.Position[3] - (p.AnchorPoint[1] || 0) * hh;
          Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, hh) + 'px', boxSizing: 'border-box', overflow: p.ClipsDescendants ? 'hidden' : 'visible', transform: p.Rotation ? `rotate(${p.Rotation}deg)` : '' });
          if (p.BackgroundTransparency < 1) d.style.background = p.BackgroundColor3, d.style.opacity = '', d.style.backgroundColor = hexA(p.BackgroundColor3, 1 - p.BackgroundTransparency);
          if (p.BorderSizePixel > 0 && p.BackgroundTransparency < 1) d.style.border = `${p.BorderSizePixel}px solid ${p.BorderColor3}`;
          const corner = k.kids.find(c => c.cls === 'UICorner'); if (corner) d.style.borderRadius = (corner.p.CornerRadius[0] * Math.min(w, hh) + corner.p.CornerRadius[1]) + 'px';
          const stroke = k.kids.find(c => c.cls === 'UIStroke'); if (stroke) d.style.boxShadow = `inset 0 0 0 ${stroke.p.Thickness}px ${hexA(stroke.p.Color, 1 - (stroke.p.Transparency || 0))}`;
          const pad = k.kids.find(c => c.cls === 'UIPadding'); if (pad) d.style.padding = `${pad.p.PaddingTop[1]}px ${pad.p.PaddingRight[1]}px ${pad.p.PaddingBottom[1]}px ${pad.p.PaddingLeft[1]}px`;
          if ('Text' in p && k.cls !== 'TextBox') {
            const ts = p.TextScaled ? Math.max(8, Math.min(hh * 0.8, w / Math.max(1, String(p.Text).length) * 1.7)) : p.TextSize;
            Object.assign(d.style, { display: 'flex', alignItems: { Top: 'flex-start', Center: 'center', Bottom: 'flex-end' }[p.TextYAlignment] || 'center', justifyContent: { Left: 'flex-start', Center: 'center', Right: 'flex-end' }[p.TextXAlignment] || 'center', textAlign: (p.TextXAlignment || 'Center').toLowerCase(), color: hexA(p.TextColor3, 1 - (p.TextTransparency || 0)), fontSize: ts + 'px', fontFamily: font(p.Font), fontWeight: weight(p.Font), whiteSpace: p.TextWrapped || p.TextScaled ? 'normal' : 'pre', lineHeight: 1.1 });
            if (p.TextStrokeTransparency < 1) d.style.webkitTextStroke = `${Math.max(1, ts / 14)}px ${hexA(p.TextStrokeColor3, 1 - p.TextStrokeTransparency)}`, d.style.paintOrder = 'stroke fill';
            const span = document.createElement('span'); span.textContent = p.Text; d.appendChild(span);
          }
          if (k.cls === 'TextBox') { d.value = p.Text; d.placeholder = p.PlaceholderText || ''; Object.assign(d.style, { color: p.TextColor3, fontSize: p.TextSize + 'px', fontFamily: font(p.Font), textAlign: 'center', outline: 'none' }); d.addEventListener('change', () => { this.w.set(k, 'Text', d.value); this.fire(k, 'FocusLost', 'b', true); }); }
          if (p.Image) { const src = /^(data:image|https:)/.test(p.Image) ? p.Image : p.Image === 'gd://logo' ? 'assets/district/logo.png' : ''; if (src) { d.style.backgroundImage = `url("${src}")`; d.style.backgroundSize = 'contain'; d.style.backgroundRepeat = 'no-repeat'; d.style.backgroundPosition = 'center'; } }
          if (k.cls === 'TextButton' || k.cls === 'ImageButton') {
            d.style.cursor = 'pointer'; d.style.pointerEvents = 'auto'; d.classList.add('gde-gbtn');
            d.addEventListener('pointerdown', e => { e.stopPropagation(); this.fire(k, 'MouseButton1Down', ''); });
            d.addEventListener('click', e => { e.stopPropagation(); sfx('click', 0.25); this.fire(k, 'MouseButton1Click', ''); this.fire(k, 'Activated', ''); });
          } else if (k.cls === 'TextBox') d.style.pointerEvents = 'auto';
          parentEl.appendChild(d);
          const list = k.kids.find(c => c.cls === 'UIListLayout');
          if (list) {
            const box = document.createElement('div'); Object.assign(box.style, { position: 'absolute', inset: 0, display: 'flex', flexDirection: list.p.FillDirection === 'Horizontal' ? 'row' : 'column', gap: list.p.Padding[1] + 'px' }); d.appendChild(box);
            const kids = k.kids.filter(c => c.isA('GuiObject') && c.p.Visible).sort((a, b) => list.p.SortOrder === 'Name' ? a.name.localeCompare(b.name) : (a.p.LayoutOrder || 0) - (b.p.LayoutOrder || 0));
            kids.forEach(c => { const tmp = { kids: [c] }; const holder = document.createElement('div'); holder.style.position = 'relative'; const cw = c.p.Size[0] * w + c.p.Size[1], chh = c.p.Size[2] * hh + c.p.Size[3]; holder.style.width = cw + 'px'; holder.style.height = chh + 'px'; holder.style.flex = 'none'; box.appendChild(holder); const saved = c.p.Position; c.p.Position = [0, 0, 0, 0]; draw(tmp, holder, w, hh); c.p.Position = saved; });
          } else draw(k, d, w, hh);
        });
      };
      this.playerGui.kids.filter(k => k.cls === 'ScreenGui' && k.p.Enabled !== false).sort((a, b) => (a.p.DisplayOrder || 0) - (b.p.DisplayOrder || 0)).forEach(sg => {
        const layer = document.createElement('div'); layer.className = 'gde-sg'; root.appendChild(layer);
        const inset = sg.p.IgnoreGuiInset ? 0 : 36; layer.style.top = inset + 'px';
        draw(sg, layer, W, Hh - inset);
      });
      // billboards
      this.billboards = this.w.root.descendants().filter(k => k.cls === 'BillboardGui' && k.p.Enabled !== false && (k.isDescendantOf(this.svc.Workspace) || k.isDescendantOf(this.playerGui)));
      this.bbEl.innerHTML = '';
      this.billboards.forEach(bb => {
        const d = document.createElement('div'); d.className = 'gde-bbi'; const w = bb.p.Size[1] || 200, hh = bb.p.Size[3] || 50; d.style.width = w + 'px'; d.style.height = hh + 'px'; bb.el = d; this.bbEl.appendChild(d); draw(bb, d, w, hh);
      });
    }
    placeBillboards() {
      if (!this.billboards || !this.billboards.length) return;
      const v = new T.Vector3(), W = this.bbEl.clientWidth, Hh = this.bbEl.clientHeight;
      this.billboards.forEach(bb => {
        const ad = bb.p.Adornee && bb.p.Adornee.alive ? bb.p.Adornee : bb.parent;
        if (!bb.el || !ad || !ad.isA || !(ad.isA('BasePart') || ad === this.char)) { if (bb.el) bb.el.style.display = 'none'; return; }
        const pos = ad.p.Position || [0, 0, 0]; v.set(pos[0] + bb.p.StudsOffset[0], pos[1] + bb.p.StudsOffset[1], pos[2] + bb.p.StudsOffset[2]);
        const dist = v.distanceTo(this.cam.position); v.project(this.cam);
        if (v.z > 1 || dist > (bb.p.MaxDistance || 120)) { bb.el.style.display = 'none'; return; }
        bb.el.style.display = ''; bb.el.style.transform = `translate(${(v.x + 1) / 2 * W}px, ${(1 - v.y) / 2 * Hh}px) translate(-50%, -50%)`;
      });
    }

    /* ======================================================== physics ======================================================== */
    nearSolids(x, y, z, rad) {
      const out = [];
      this.w.solids.forEach(i => {
        if (i.ghost || i.vanished) return;
        const o = this.w.obb(i);
        if (x + rad < o.min[0] || x - rad > o.max[0] || z + rad < o.min[2] || z - rad > o.max[2] || y + H + 2 < o.min[1] || y - 3 > o.max[1]) return;
        out.push(i);
      });
      return out;
    }
    // push the capsule out of walls / ceilings. bottom: lowest point of the capsule above the feet
    capsule(near, bottom, top, rad, onHit) {
      const P = this.P, w = this.w;
      for (let it = 0; it < 3; it++) {
        let moved = false;
        for (const i of near) {
          const o = w.obb(i);
          const A = w.toLocal(o, P.x, P.y + bottom + rad, P.z), B = w.toLocal(o, P.x, P.y + top - rad, P.z);
          const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], abl = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2] || 1;
          let t = 0.5;
          for (let k = 0; k < 3; k++) { const s = [A[0] + ab[0] * t, A[1] + ab[1] * t, A[2] + ab[2] * t], c = w.closest(o, s); t = Math.max(0, Math.min(1, ((c[0] - A[0]) * ab[0] + (c[1] - A[1]) * ab[1] + (c[2] - A[2]) * ab[2]) / abl)); }
          const s = [A[0] + ab[0] * t, A[1] + ab[1] * t, A[2] + ab[2] * t], c = w.closest(o, s);
          let d = [s[0] - c[0], s[1] - c[1], s[2] - c[2]], dl = Math.hypot(d[0], d[1], d[2]), depth;
          if (dl < 1e-5) {
            // centre inside the solid: push out along the shortest box axis
            const h = o.h, pen = [h[0] - Math.abs(s[0]), h[1] - Math.abs(s[1]), h[2] - Math.abs(s[2])]; let ax = pen[0] < pen[2] ? 0 : 2; if (pen[1] < pen[ax]) ax = 1;
            d = [0, 0, 0]; d[ax] = Math.sign(s[ax]) || 1; depth = pen[ax] + rad; dl = 1;
          } else { if (dl >= rad) continue; depth = rad - dl; d = [d[0] / dl, d[1] / dl, d[2] / dl]; }
          const n = w.toWorldDir(o, d[0], d[1], d[2]);
          if (onHit && onHit(i, n) === false) continue;
          // walls push sideways only, so standing never slides down slopes
          if (n[1] > -0.5) { const hl = Math.hypot(n[0], n[2]); if (hl < 1e-3) continue; P.x += n[0] / hl * depth; P.z += n[2] / hl * depth; const vn = P.vx * n[0] / hl + P.vz * n[2] / hl; if (vn < 0) { P.vx -= vn * n[0] / hl; P.vz -= vn * n[2] / hl; } }
          else { P.y += n[1] * depth; if (P.vy > 0) P.vy = 0; }
          moved = true;
        }
        if (!moved) break;
      }
    }
    groundProbe(near, maxDown) {
      const P = this.P, w = this.w; let best = null;
      const offs = [[0, 0], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
      for (const [ox, oz] of offs) {
        const o = [P.x + ox, P.y + STEP + 0.05, P.z + oz];
        const h = w.raycast(o, [0, -1, 0], STEP + 0.05 + maxDown, null, near);
        if (h && h.normal[1] > 0.5 && (!best || h.point[1] > best.point[1])) best = h;
      }
      return best;
    }
    physics(dt, ix, iz) {
      const P = this.P, C = this.C, hum = this.hum ? this.hum.p : {}, g = +this.svc.Workspace.p.Gravity || 196.2;
      // ride whatever we stand on
      if (P.gpart && P.ground && P.gprev) {
        const i = P.gpart, cur = this.partMatrix(i);
        if (!cur.equals(P.gprev)) {
          const delta = cur.clone().multiply(P.gprev.clone().invert());
          const v = new T.Vector3(P.x, P.y, P.z).applyMatrix4(delta); P.x = v.x; P.y = v.y; P.z = v.z;
          const fwd = new T.Vector3(Math.sin(P.face), 0, Math.cos(P.face)).transformDirection(delta); P.face = Math.atan2(fwd.x, fwd.z);
          if (!C.lock) { const cf = new T.Vector3(Math.sin(C.yaw), 0, Math.cos(C.yaw)).transformDirection(delta); C.yaw = Math.atan2(cf.x, cf.z); }
        }
      }
      // wanted movement, relative to the camera
      let mag = Math.min(1, Math.hypot(ix, iz)), wx = 0, wz = 0;
      const speed = P.emote === 'sit' ? 0 : (+hum.WalkSpeed || 0);
      if (mag > 0.02) {
        const a = Math.atan2(-ix, iz), dir = C.yaw + Math.PI + a;
        wx = Math.sin(dir) * speed * mag; wz = Math.cos(dir) * speed * mag;
        if (!C.lock && hum.AutoRotate !== false) { let df = dir - P.face; df = Math.atan2(Math.sin(df), Math.cos(df)); P.turn = df; P.face += df * Math.min(1, dt * 15); }
        if (P.emote && P.emote !== 'sit') P.emote = '';
      } else P.turn = 0;
      if (C.lock) P.face = C.yaw + Math.PI;
      if (this.scriptMove) { wx += this.scriptMove[0] * speed; wz += this.scriptMove[2] * speed; }
      this.moveDir = mag > 0.02 ? [wx / Math.max(1, speed), wz / Math.max(1, speed)] : [0, 0];
      // conveyor belts
      let cx = 0, cz = 0;
      if (P.ground && P.gpart && P.gpart.p.ConveyorSpeed) { const o = this.w.obb(P.gpart), f = this.w.toWorldDir(o, 0, 0, -1); cx = f[0] * P.gpart.p.ConveyorSpeed; cz = f[2] * P.gpart.p.ConveyorSpeed; }
      const k = 1 - Math.exp(-dt * (P.ground ? 22 : 9));
      P.vx += (wx + cx - P.vx) * k; P.vz += (wz + cz - P.vz) * k;
      // jumping: buffer + coyote time; holding jump keeps hopping
      P.jbuf = Math.max(0, P.jbuf - dt); P.coyote = P.ground ? 0.1 : Math.max(0, P.coyote - dt);
      const holding = this.keys.Space || this.touchJump || this.padJump;
      if ((P.jbuf > 0 || (holding && P.ground)) && (P.ground || P.coyote > 0 || P.climbing) && P.emote !== 'sit' && P.alive) {
        if (P.climbing) { P.climbing = false; P.vy = (+hum.JumpPower || 50) * 0.7; P.vx -= P.climbN[0] * 18; P.vz -= P.climbN[2] * 18; P.jbuf = 0; sfx('jump', 0.3); }
        else this.jump();
      }
      // climbing ladders / trusses
      if (P.climbing) {
        const up = Math.max(-1, Math.min(1, iz !== 0 || ix !== 0 ? mag : 0)) * (+hum.WalkSpeed || 16) * 0.75;
        P.vy = up; P.vx = P.vz = 0;
        P.x += -P.climbN[0] * 0.5 * dt; P.z += -P.climbN[2] * 0.5 * dt;
      } else {
        P.vy -= g * dt; if (P.vy < -220) P.vy = -220;
      }
      // horizontal move + walls
      P.x += P.vx * dt; P.z += P.vz * dt;
      let near = this.nearSolids(P.x, P.y, P.z, 4 + Math.hypot(P.vx, P.vz) * dt);
      let climbHit = null;
      this.capsule(near, STEP, H, R, (i, n) => { if ((i.cls === 'TrussPart' || i.p.Climbable) && Math.abs(n[1]) < 0.5) climbHit = [i, n]; });
      // vertical
      const wasGround = P.ground, vy0 = P.vy;
      P.y += P.vy * dt;
      near = this.nearSolids(P.x, P.y, P.z, 3);
      const snap = wasGround && P.vy <= 0 ? 1.4 : 0;
      const gh = P.vy <= 0 ? this.groundProbe(near, Math.max(0.05, -P.vy * dt) + snap) : null;
      if (gh && P.y <= gh.point[1] + 0.01 + snap) {
        const stepUp = gh.point[1] - P.y;
        if (stepUp > 0.05) P.visY -= stepUp;
        P.y = gh.point[1];
        if (!wasGround && vy0 < -40) { P.landT = Math.min(0.22, -vy0 / 500); sfx('land', 0.25); }
        P.vy = 0; P.ground = true; P.gpart = gh.inst; P.gnormal = gh.normal; P.airT = 0;
      } else { P.ground = false; P.gpart = null; P.airT += dt; }
      // ceilings
      this.capsule(near, STEP, H, R * 0.92);
      // ladders
      const into = climbHit && mag > 0.1 && (wx * climbHit[1][0] + wz * climbHit[1][2]) < -0.3 * Math.max(1, speed * mag);
      if (climbHit && mag > 0.1 && (!P.ground || into)) { if (P.ground) { P.ground = false; P.gpart = null; P.vy = 0; } P.climbing = true; P.climbN = climbHit[1]; P.face = Math.atan2(-climbHit[1][0], -climbHit[1][2]); }
      else if (climbHit && P.climbing) P.climbN = climbHit[1];
      else if (!climbHit || P.ground) { if (P.climbing && !P.ground && !climbHit && P.vy > 0) { P.vy = Math.max(P.vy, 24); P.vx = -P.climbN[0] * 12; P.vz = -P.climbN[2] * 12; } P.climbing = false; }
      // bounce pads
      if (P.ground && P.gpart && P.gpart.p.BouncePower > 0) { P.vy = P.gpart.p.BouncePower; P.ground = false; P.gpart = null; sfx('bounce', 0.4); }
      P.gprev = P.ground && P.gpart ? this.partMatrix(P.gpart) : null;
      // fell out of the world
      if (P.y < (+this.svc.Workspace.p.FallenPartsDestroyHeight || -500)) this.die('fell');
    }
    partMatrix(i) { const p = i.p; return new T.Matrix4().compose(new T.Vector3(p.Position[0], p.Position[1], p.Position[2]), new T.Quaternion().setFromEuler(new T.Euler(p.Orientation[0] * D2R, p.Orientation[1] * D2R, p.Orientation[2] * D2R, 'YXZ')), new T.Vector3(1, 1, 1)); }
    // which parts is the character touching right now
    touching() {
      const P = this.P, w = this.w, set = new Set();
      w.parts.forEach(i => {
        if (i.ghost || i.vanished || i.p.CanTouch === false) return;
        if (!(i.touchListen || i.p.KillBrick || i.p.Checkpoint || i.p.WinPad || i.p.Collectible || i.p.Disappearing)) return;
        const o = w.obb(i);
        if (P.x + R + 0.3 < o.min[0] || P.x - R - 0.3 > o.max[0] || P.z + R + 0.3 < o.min[2] || P.z - R - 0.3 > o.max[2] || P.y + H < o.min[1] || P.y - 0.3 > o.max[1]) return;
        const A = w.toLocal(o, P.x, P.y + R, P.z), B = w.toLocal(o, P.x, P.y + H - R, P.z);
        let best = Infinity;
        for (let t = 0; t <= 1; t += 0.25) { const s = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], c = w.closest(o, s); best = Math.min(best, Math.hypot(s[0] - c[0], s[1] - c[1], s[2] - c[2])); }
        if (best < R + 0.15) set.add(i);
      });
      if (P.gpart && !P.gpart.ghost) set.add(P.gpart);
      return set;
    }
    behaviours(dt) {
      const t = this.time, w = this.w;
      w.parts.forEach(i => {
        const p = i.p;
        if (!p.Anchored || i.ghost) return;
        const sp = p.SpinSpeed, mo = p.MoveOffset;
        if (sp && (sp[0] || sp[1] || sp[2])) { p.Orientation = [p.Orientation[0] + sp[0] * dt, p.Orientation[1] + sp[1] * dt, p.Orientation[2] + sp[2] * dt]; w.retransform(i); }
        if (mo && (mo[0] || mo[1] || mo[2]) && i.home) {
          const per = Math.max(0.2, +p.MoveTime || 2), s = (1 - Math.cos(Math.PI * t / per)) / 2;
          p.Position = [i.home[0] + mo[0] * s, i.home[1] + mo[1] * s, i.home[2] + mo[2] * s]; w.retransform(i);
        }
        if (i.vanishT != null) {
          i.vanishT += dt;
          if (!i.vanished && i.vanishT > 0.55) { i.vanished = true; i.savedT = p.Transparency; i.body.material = GDE.partMaterial(Object.assign({}, p, { Transparency: 0.85 })); }
          if (i.vanished && i.vanishT > 3.2) { i.vanished = false; i.vanishT = null; w.restyle(i); }
          else if (!i.vanished && i.body) i.body.position.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.12);
          if (i.vanished && i.body) i.body.position.set(0, 0, 0);
        }
      });
    }
    dynamics(dt) {
      const w = this.w, g = +this.svc.Workspace.p.Gravity || 196.2, P = this.P;
      // welds first
      w.root.descendants().forEach(k => {
        if ((k.cls !== 'WeldConstraint' && k.cls !== 'Weld') || !k.p.Enabled) return;
        const a = k.p.Part0, b = k.p.Part1; if (!a || !b || !a.alive || !b.alive) return;
        let lead = a, follow = b; if (b.p.Anchored && !a.p.Anchored) { lead = b; follow = a; }
        if (follow.p.Anchored) return;
        if (!k.off || k.offFor !== follow) { k.off = this.partMatrix(lead).invert().multiply(this.partMatrix(follow)); k.offFor = follow; }
        const m = this.partMatrix(lead).multiply(k.off), Pv = new T.Vector3(), Q = new T.Quaternion(); m.decompose(Pv, Q, new T.Vector3());
        const E = new T.Euler().setFromQuaternion(Q, 'YXZ'); follow.p.Position = [Pv.x, Pv.y, Pv.z]; follow.p.Orientation = [E.x / D2R, E.y / D2R, E.z / D2R]; follow.welded = true; w.retransform(follow);
      });
      let n = 0;
      w.parts.forEach(i => {
        const p = i.p; if (p.Anchored || i.ghost || i.welded || ++n > 250) return;
        const v = p.Velocity; v[1] -= g * dt; if (v[1] < -220) v[1] = -220;
        const o = w.obb(i), half = [(o.max[0] - o.min[0]) / 2, (o.max[1] - o.min[1]) / 2, (o.max[2] - o.min[2]) / 2];
        const pos = p.Position.slice();
        const hits = (x, y, z) => { for (const s of w.solids) { if (s === i || s.ghost || !s.p.Anchored && s !== i && !s.welded && false) continue; if (s === i) continue; const b = w.obb(s); if (x + half[0] > b.min[0] && x - half[0] < b.max[0] && y + half[1] > b.min[1] && y - half[1] < b.max[1] && z + half[2] > b.min[2] && z - half[2] < b.max[2]) return b; } return null; };
        for (let a = 0; a < 3; a++) {
          const np = pos.slice(); np[a] += v[a] * dt;
          const b = p.CanCollide ? hits(np[0], np[1], np[2]) : null;
          if (b) { if (a === 1 && v[1] < 0) { pos[1] = b.max[1] + half[1] + 0.001; v[1] = Math.abs(v[1]) > 30 ? -v[1] * 0.2 : 0; v[0] *= 0.85; v[2] *= 0.85; } else v[a] = -v[a] * 0.3; }
          else pos[a] = np[a];
        }
        // the player can shove loose parts
        if (P.alive && Math.abs(pos[0] - P.x) < half[0] + R && Math.abs(pos[2] - P.z) < half[2] + R && pos[1] + half[1] > P.y && pos[1] - half[1] < P.y + H) {
          v[0] += (P.vx * 1.1 - v[0]) * 0.3; v[2] += (P.vz * 1.1 - v[2]) * 0.3;
        }
        p.Position = pos; w.retransform(i);
        if (pos[1] < (+this.svc.Workspace.p.FallenPartsDestroyHeight || -500)) w.destroy(i);
      });
      w.parts.forEach(i => { i.welded = false; });
    }

    /* ======================================================== animation ======================================================== */
    animate(dt) {
      const av = this.av, P = this.P; if (!av) return;
      const u = av.userData, J = u.J || (u.J = { aL: [0, 0, 0], aR: [0, 0, 0], lL: [0, 0, 0], lR: [0, 0, 0], h: [0, 0, 0], tilt: [0, 0, 0], bob: 0, sq: 1 });
      const sp = Math.hypot(P.vx, P.vz), t = this.time, aL = [0, 0, 0], aR = [0, 0, 0], lL = [0, 0, 0], lR = [0, 0, 0], h = [0, 0, 0], tilt = [0, 0, 0]; let bob = 0;
      const amp = Math.min(1.15, sp / 16) * (sp > 20 ? 1.1 : 0.85);
      P.phase += dt * Math.max(4, sp * 0.55) * (P.ground ? 1 : 0.4);
      if (!P.alive) return;
      if (P.climbing) {
        const c = Math.sin(t * 9) * (Math.abs(P.vy) > 1 ? 0.55 : 0.1);
        aL[0] = -2.55 + c; aR[0] = -2.55 - c; lL[0] = -0.5 - c * 0.7; lR[0] = -0.5 + c * 0.7;
      } else if (!P.ground && (P.vy > 2 || P.airT < 0.18)) {
        aL[0] = -2.85; aR[0] = -2.85; aL[2] = 0.15; aR[2] = -0.15; lL[0] = -0.45; lR[0] = 0.25; tilt[0] = 0.05;
      } else if (!P.ground) {
        const f = Math.sin(t * 13) * 0.18;
        aL[0] = -2.3 + f; aR[0] = -2.3 - f; aL[2] = 0.75; aR[2] = -0.75; lL[0] = -0.25 + f; lR[0] = 0.2 - f; tilt[0] = -0.04;
      } else if (sp > 1) {
        const s = Math.sin(P.phase);
        lL[0] = -s * amp; lR[0] = s * amp; aL[0] = s * amp * 0.95; aR[0] = -s * amp * 0.95; aL[2] = 0.05; aR[2] = -0.05;
        bob = Math.abs(Math.cos(P.phase)) * 0.16 * Math.min(1, amp); tilt[0] = 0.06 * amp; tilt[2] = -(P.turn || 0) * 0.25;
        h[1] = -(P.turn || 0) * 0.3;
      } else {
        // idle, or an emote
        const e = P.emote; P.emoteT += dt; const et = P.emoteT;
        const br = Math.sin(t * 2.1);
        aL[2] = 0.07 + br * 0.03; aR[2] = -0.07 - br * 0.03; aL[0] = br * 0.04; aR[0] = -br * 0.04; h[1] = Math.sin(t * 0.6) * 0.12; h[0] = Math.sin(t * 0.9) * 0.03; bob = br * 0.03;
        if (e === 'wave') { aR[0] = -0.2; aR[2] = -2.65 + Math.sin(et * 11) * 0.35; h[2] = -0.08; }
        else if (e === 'dance') { const q = Math.sin(et * 7); aL[0] = -1.4 + q * 1.2; aR[0] = -1.4 - q * 1.2; aL[2] = 0.6; aR[2] = -0.6; lL[0] = q * 0.35; lR[0] = -q * 0.35; tilt[2] = q * 0.14; bob = Math.abs(Math.sin(et * 7)) * 0.35; h[2] = -q * 0.18; }
        else if (e === 'dance2') { const q = Math.sin(et * 9); aL[2] = 1.2 + q * 0.6; aR[2] = -1.2 + q * 0.6; aL[0] = -0.4; aR[0] = -0.4; tilt[1] = Math.sin(et * 4.5) * 0.6; lL[2] = Math.max(0, q) * 0.4; lR[2] = Math.min(0, q) * 0.4; bob = Math.abs(q) * 0.25; }
        else if (e === 'cheer') { const q = Math.abs(Math.sin(et * 6)); aL[0] = -2.9; aR[0] = -2.9; aL[2] = 0.35 + q * 0.2; aR[2] = -0.35 - q * 0.2; bob = q * 0.7; h[0] = -0.2; }
        else if (e === 'point') { aR[0] = -1.6; aR[1] = 0.2; h[1] = -0.1; }
        else if (e === 'laugh') { const q = Math.sin(et * 22); tilt[0] = -0.12 + q * 0.03; h[0] = -0.35 + q * 0.06; aL[0] = -0.5; aR[0] = -0.5; aL[2] = -0.4; aR[2] = 0.4; bob = q * 0.05; }
        else if (e === 'sit') { lL[0] = -1.5; lR[0] = -1.5; aL[0] = -0.4; aR[0] = -0.4; bob = -1.05; }
        else if (e === 'flex') { const q = Math.sin(et * 5) * 0.1; aL[2] = 1.55; aR[2] = -1.55; aL[0] = -0.1; aR[0] = -0.1; aL[1] = -1.4 + q; aR[1] = 1.4 - q; tilt[0] = -0.04; h[1] = Math.sin(et * 1.5) * 0.3; }
      }
      // landing squash
      if (P.landT > 0) { P.landT = Math.max(0, P.landT - dt); }
      const sq = 1 - P.landT * 0.9;
      const k = 1 - Math.exp(-dt * 16), lerp3 = (a, b) => { for (let n = 0; n < 3; n++) a[n] += (b[n] - a[n]) * k; };
      lerp3(J.aL, aL); lerp3(J.aR, aR); lerp3(J.lL, lL); lerp3(J.lR, lR); lerp3(J.h, h); lerp3(J.tilt, tilt); J.bob += (bob - J.bob) * k; J.sq += (sq - J.sq) * Math.min(1, dt * 24);
      u.armL.rotation.set(J.aL[0], J.aL[1], J.aL[2]); u.armR.rotation.set(J.aR[0], J.aR[1], J.aR[2]);
      u.legL.rotation.set(J.lL[0], J.lL[1], J.lL[2]); u.legR.rotation.set(J.lR[0], J.lR[1], J.lR[2]);
      u.head.rotation.set(J.h[0], J.h[1], J.h[2]);
      P.visY += (0 - P.visY) * Math.min(1, dt * 14);
      av.position.set(P.x, P.y + J.bob + P.visY, P.z);
      av.rotation.set(J.tilt[0], P.face + J.tilt[1], J.tilt[2], 'YXZ');
      av.scale.set(1 + (1 - J.sq) * 0.5, J.sq, 1 + (1 - J.sq) * 0.5);
    }
    animatePieces(dt) {
      if (!this.pieces) return;
      const g = 80;
      this.pieces.forEach(p => {
        if (p.rest) return;
        p.v.y -= g * dt; p.o.position.addScaledVector(p.v, dt);
        p.o.rotation.x += p.w.x * dt; p.o.rotation.y += p.w.y * dt; p.o.rotation.z += p.w.z * dt;
        const hit = this.w.raycast([p.o.position.x, p.o.position.y + 2, p.o.position.z], [0, -1, 0], 2.3);
        if (hit && p.v.y < 0) { p.o.position.y = hit.point[1] + 0.3; p.v.y *= -0.3; p.v.x *= 0.6; p.v.z *= 0.6; p.w.multiplyScalar(0.6); if (Math.abs(p.v.y) < 2) p.rest = true; }
      });
    }

    /* ======================================================== camera ======================================================== */
    camera(dt) {
      const C = this.C, P = this.P, ci = this.camInst;
      if (ci && ci.p.CameraType === 'Scriptable' && ci.p.CFrame) {
        const c = ci.p.CFrame; this.cam.position.set(c[0], c[1], c[2]); this.cam.rotation.set(c[3] * D2R, c[4] * D2R, c[5] * D2R, 'YXZ'); this.cam.fov = ci.p.FieldOfView || 70; this.cam.updateProjectionMatrix();
        return;
      }
      C.dist += (C.want - C.dist) * Math.min(1, dt * 12);
      const tx = P.x, ty = P.y + 4.5 + (P.alive ? P.visY * 0.5 : 0), tz = P.z;
      const k = 1 - Math.exp(-dt * 20); C.tx += (tx - C.tx) * k; C.ty += (ty - C.ty) * Math.min(1, k * 1.2); C.tz += (tz - C.tz) * k;
      if (Math.hypot(C.tx - tx, C.ty - ty, C.tz - tz) > 30) { C.tx = tx; C.ty = ty; C.tz = tz; }
      const first = C.dist < 1.2;
      const shoulder = C.lock && !first ? 1.75 : 0;
      const rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw);
      const ox = C.tx + rx * shoulder, oy = C.ty, oz = C.tz + rz * shoulder;
      const dx = Math.sin(C.yaw) * Math.cos(C.pitch), dy = Math.sin(C.pitch), dz = Math.cos(C.yaw) * Math.cos(C.pitch);
      let d = first ? 0 : C.dist;
      if (!first) {
        const hit = this.w.raycast([ox, oy, oz], [dx, dy, dz], d + 0.6, i => !i.ghost && i.p.CanCollide && i.p.Transparency < 0.5);
        if (hit) d = Math.max(0.6, hit.t - 0.6);
      }
      if (first) { this.cam.position.set(tx, P.y + 4.8, tz); this.cam.lookAt(tx - dx, P.y + 4.8 - dy, tz - dz); if (P.alive) P.face = C.yaw + Math.PI; }
      else { this.cam.position.set(ox + dx * d, oy + dy * d, oz + dz * d); this.cam.lookAt(ox, oy, oz); }
      if (this.av) this.av.visible = !first;
      const fov = ci ? (ci.p.FieldOfView || 70) : 70; if (this.cam.fov !== fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
      if (ci) { const e = new T.Euler().setFromQuaternion(this.cam.quaternion, 'YXZ'); ci.p.CFrame = [this.cam.position.x, this.cam.position.y, this.cam.position.z, e.x / D2R, e.y / D2R, e.z / D2R]; }
    }

    /* ======================================================== main loop ======================================================== */
    loop(now) {
      if (this.dead) return;
      this.raf = requestAnimationFrame(this.loop);
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000)); this.last = now;
      if (this.paused) { this.render(); return; }
      this.step(dt);
      this.render();
    }
    step(dt) {
      this.time += dt;
      const P = this.P;
      if (this.deferred && this.deferred.length) { const d = this.deferred; this.deferred = []; d.forEach(f => f()); if (this.after) { const a = this.after; this.after = null; a(); } }
      // input
      let ix = 0, iz = 0; const k = this.keys;
      if (k.KeyW || k.ArrowUp) iz += 1; if (k.KeyS || k.ArrowDown) iz -= 1; if (k.KeyA || k.ArrowLeft) ix -= 1; if (k.KeyD || k.ArrowRight) ix += 1;
      const [px, py] = this.pollPad(dt); ix += px; iz -= py;
      ix += this.touchMove.x; iz -= this.touchMove.y;
      this.behaviours(dt);
      if (P.alive) {
        const n = Math.max(1, Math.ceil(dt / (1 / 120))), sdt = dt / n;
        for (let s = 0; s < n; s++) this.physics(sdt, ix, iz);
        this.syncChar();
        // touches: kill bricks, checkpoints, win pads, scripts' Touched
        const now = this.touching(), prev = this.touchingNow || new Set();
        now.forEach(i => {
          if (!prev.has(i)) {
            if (i.touchListen) this.fire(i, 'Touched', 'i', (i === P.gpart ? this.charParts[5] : this.charParts[2]).id);
            if (i.p.Checkpoint > 0 && i.p.Checkpoint > P.stage) { P.stage = i.p.Checkpoint; sfx('check', 0.45); this.flash(i); this.ev('checkpoint', { stage: P.stage }); }
            if (i.p.WinPad && !this.won) { this.won = true; sfx('win', 0.55); this.ev('win', {}); }
            if (i.p.Collectible && !i.collected) { i.collected = true; sfx('coin', 0.4); this.w.set(i, 'Transparency', 1); i.p.CanTouch = false; this.w.solids.delete(i); this.ev('collect', { name: i.name }); }
          }
          if (i.p.KillBrick && P.alive) this.die('kill');
          if (i.p.Disappearing && i.vanishT == null && P.gpart === i) i.vanishT = 0;
        });
        prev.forEach(i => { if (!now.has(i) && i.touchListen && i.alive) this.fire(i, 'TouchEnded', 'i', this.charParts[2].id); });
        this.touchingNow = now;
        if (P.y > -400 && !P.ground && P.airT > 0.05 && this.hum && P.airT < 0.06) this.fire(this.hum, 'FreeFalling', 'b', true);
      }
      this.dynamics(dt);
      this.animate(dt); this.animatePieces(dt);
      if (this.OUT) { try { this.OUT.step(dt, this.time); } catch (e) { this.print('error', String(e && e.message || e)); } }
      if (this.guiDirty) this.drawGui();
      if (this.lbDirty) this.drawLeaderboard();
      this.hud();
      this.camera(dt);
      this.w.followSun(P.x, P.y, P.z);
    }
    hud() {
      const h = this.hum, el = this.host.querySelector('.gde-hp');
      if (!h) return;
      const f = Math.max(0, Math.min(1, h.p.Health / Math.max(1, h.p.MaxHealth)));
      el.classList.toggle('on', f < 1);
      el.firstChild.style.width = f * 100 + '%'; el.firstChild.style.background = f > 0.5 ? '#22c55e' : f > 0.25 ? '#f59e0b' : '#ef4444';
      this.host.classList.toggle('gde-dead', !this.P.alive);
    }
    flash(i) {
      if (!i.body) return;
      const m = i.body.material, glow = m.clone(); if (glow.emissive) { glow.emissive = new T.Color('#ffffff'); glow.emissiveIntensity = 0.6; }
      i.body.material = glow; setTimeout(() => { if (i.body) i.body.material = m; }, 260);
    }
    render() { this.placeBillboards(); this.r.render(this.scene, this.cam); }
    resize() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.guiDirty = true; }
    pause(on) { this.paused = on; this.keys = {}; this.touchMove.x = this.touchMove.y = 0; if (on) this.setLock(false); this.last = performance.now(); }
    respawn() { this.spawn(); }
    setStage(n) { this.P.stage = n; }
    setHumanoid(k, v) { if (this.hum) this.w.set(this.hum, k, v); }
    destroy() {
      this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.respawnT);
      removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); removeEventListener('blur', this.blur);
      try { if (document.pointerLockElement === this.cv) document.exitPointerLock(); } catch (e) {}
      this.ro.disconnect();
      this.w.root.descendants().forEach(i => { if (i.audio) i.audio.pause(); });
      this.w.dispose(); this.r.dispose(); try { this.r.forceContextLoss(); } catch (e) {}
      this.OUT = null; this.L = null;
    }
  }
  function hexA(hex, a) { const [r, g, b] = hex2rgb(hex || '#000000'); return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${Math.max(0, Math.min(1, a))})`; }
  Game.EMOTES = EMOTES;
  Game.sfx = sfx;
  return Game;
})();
