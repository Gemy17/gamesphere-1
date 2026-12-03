'use strict';
// Game District Obby: builds the 30-stage obstacle course (and the small Test World) as engine places.
// Everything is made of plain parts with Game District behaviours, so the Builder can open and edit it too.

const GDObby = (() => {
  const D = Math.PI / 180;
  const STAGES = 30;
  const ZONES = [
    { name: 'Meadow', a: '#4ade80', b: '#bef264', pad: '#16a34a', mat: 'SmoothPlastic' },
    { name: 'Lava Works', a: '#fb923c', b: '#fcd34d', pad: '#ea580c', mat: 'Slate' },
    { name: 'Candy Land', a: '#f472b6', b: '#c4b5fd', pad: '#db2777', mat: 'SmoothPlastic' },
    { name: 'Frost Peak', a: '#7dd3fc', b: '#e0f2fe', pad: '#0284c7', mat: 'Ice' },
    { name: 'Neon City', a: '#a855f7', b: '#22d3ee', pad: '#7c3aed', mat: 'Neon' },
    { name: 'Sky Castle', a: '#fde68a', b: '#f8fafc', pad: '#ca8a04', mat: 'Marble' }
  ];
  // which obstacle each stage uses (index 0 = stage 1)
  const PLAN = [
    'jumps', 'zigzag', 'jumps', 'movers', 'truss',
    'lava', 'conveyor', 'spinners', 'beams', 'walls',
    'bounce', 'vanish', 'pillars', 'jumps', 'spinners',
    'beams', 'movers', 'zigzag', 'conveyor', 'truss',
    'vanish', 'lava', 'balls', 'spinners', 'walls',
    'movers', 'bounce', 'beams', 'pillars', 'finale'
  ];

  // a tiny seeded random so the course is the same every time
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function course() {
    const R = rng(2026);
    const rnd = (a, b) => a + (b - a) * R();
    let id = 100;
    const ws = [];
    const node = (c, n, p, k) => { const o = { c, n, id: id++, p }; if (k) o.k = k; return o; };
    // cursor: centre of the last checkpoint's top; yaw in degrees, forward = (-sin, -cos)
    let X = 0, Y = 0, Z = 0, yaw = 0;
    const at = (f, r, u) => { const s = Math.sin(yaw * D), c = Math.cos(yaw * D); return [X - s * f + c * r, Y + u, Z - c * f - s * r]; };
    const dirR = (amt) => { const s = Math.sin(yaw * D), c = Math.cos(yaw * D); return [c * amt, 0, -s * amt]; };
    let bucket = ws;
    const part = (n, f, r, top, w, h, l, p = {}) => {
      const { cls = 'Part', ...rest } = p;
      const o = node(cls, n, Object.assign({ Anchored: true, Position: at(f, r, top - h / 2), Size: [w, h, l], Orientation: [0, yaw, 0], Material: 'SmoothPlastic' }, rest));
      bucket.push(o); return o;
    };
    const coin = (f, r, u) => bucket.push(node('Part', 'Coin', { Anchored: true, Shape: 'Cylinder', Position: at(f, r, u), Size: [0.35, 2.2, 2.2], Orientation: [0, yaw + 90, 0], Color: '#facc15', Material: 'Neon', CanCollide: false, Collectible: true, SpinSpeed: [0, 160, 0], CastShadow: false }));
    const lavaUnder = (f0, f1, u, w = 26) => part('Lava', (f0 + f1) / 2, 0, u, w, 1, f1 - f0, { Color: '#ff4b1f', Material: 'Neon', KillBrick: true });
    let minY = 0, maxY = 0; const pts = [];

    /* ---------------- obstacles: each starts after the pad edge (f = 6) and returns { end, rise } ---------------- */
    const O = {
      jumps(d, z) {
        let f = 6, u = 0, r = 0; const n = 5 + Math.round(d * 2), s = Math.max(3, 6.5 - d * 3.2);
        for (let i = 0; i < n; i++) {
          const gap = rnd(2.6, 3.4 + d * 2.2), up = d > 0.2 ? rnd(-0.5, 2) : rnd(0, 1);
          f += gap + s / 2; u += up; r = Math.max(-5, Math.min(5, r + rnd(-2.5, 2.5)));
          part('Jump', f, r, u, s, 1.2, s, { Color: i % 2 ? z.a : z.b, Material: z.mat });
          if (i === 2) coin(f, r, u + 3);
          f += s / 2;
        }
        return { end: f + 3.6 + 6, rise: u + 1 };
      },
      zigzag(d, z) {
        let f = 6, u = 0; const n = 6, w = Math.max(3.2, 4.6 - d * 1.4);
        for (let i = 0; i < n; i++) { f += 4.6; u += 2.2; const r = i % 2 ? 3.6 : -3.6; part('Step', f, r, u, w, 1, 4, { Color: i % 2 ? z.a : z.b, Material: z.mat }); if (i === 3) coin(f, r, u + 3); }
        return { end: f + 4 + 6, rise: u + 1.5 };
      },
      movers(d, z) {
        let f = 6; const n = 3 + Math.round(d * 2), amp = 10 + d * 6;
        for (let i = 0; i < n; i++) {
          f += 4.4 + 3.5; const off = dirR(i % 2 ? amp : -amp), c = at(f, 0, -0.6);
          bucket.push(node('Part', 'Mover', { Anchored: true, Position: [c[0] - off[0] / 2, c[1], c[2] - off[2] / 2], Size: [7, 1.2, 7], Orientation: [0, yaw, 0], Color: i % 2 ? z.a : z.b, Material: z.mat, MoveOffset: off, MoveTime: Math.max(1.4, 2.6 - d) }));
          if (i === 1) coin(f, 0, 3.5);
          f += 3.5;
        }
        lavaUnder(6, f + 4, -6, amp + 16);
        return { end: f + 4.4 + 6, rise: 0 };
      },
      truss(d, z) {
        const h = 12 + Math.round(d * 8), f0 = 16;
        part('Walk', 11, 0, 0, 8, 1, 10, { Color: z.b, Material: z.mat });
        part('Truss', f0 + 1, 0, h, 2, h + 1, 2, { cls: 'TrussPart', Color: '#94a3b8' });
        part('Top', f0 + 7, 0, h, 10, 2, 10, { Color: z.a, Material: z.mat });
        coin(f0 + 7, 0, h + 3);
        return { end: f0 + 12 + 3 + 6, rise: h };
      },
      lava(d, z) {
        let f = 6, r = 0; const n = 7 + Math.round(d * 2), s = Math.max(2.6, 4.5 - d * 2);
        for (let i = 0; i < n; i++) { f += rnd(2.4, 3.2 + d * 1.5) + s / 2; r = Math.max(-7, Math.min(7, r + rnd(-3, 3))); part('Stone', f, r, 1, s, 2.5, s, { Color: '#3f3f46', Material: 'Slate' }); if (i === 4) coin(f, r, 4); f += s / 2; }
        lavaUnder(6, f + 4, -0.5, 26);
        return { end: f + 3.5 + 6, rise: 1 };
      },
      conveyor(d, z) {
        let f = 6; const n = 3, sp = 9 + d * 8;
        for (let i = 0; i < n; i++) { f += 3.5; part('Belt', f + 7, 0, 0, 8, 1, 14, { Color: '#334155', Material: 'DiamondPlate', ConveyorSpeed: -sp }); if (i === 1) coin(f + 7, 0, 3); f += 14; }
        lavaUnder(6, f + 3, -3, 20);
        return { end: f + 3.5 + 6, rise: 0 };
      },
      spinners(d, z) {
        const len = 44; part('Path', 6 + len / 2, 0, 0, 12, 1, len, { Color: z.b, Material: z.mat });
        for (let i = 0; i < 3; i++) {
          const f = 14 + i * 13;
          part('Hub', f, 0, 2.2, 1.6, 2.2, 1.6, { Color: '#475569', Material: 'Metal', Shape: 'Cylinder', Orientation: [0, yaw, 90], Size: [2.2, 1.6, 1.6] });
          part('Spinner', f, 0, 1.9, 13, 0.8, 0.8, { Color: '#ef4444', Material: 'Neon', KillBrick: true, SpinSpeed: [0, (i % 2 ? -1 : 1) * (80 + d * 90), 0] });
        }
        coin(6 + len / 2, 4, 3);
        return { end: 6 + len + 6, rise: 0 };
      },
      beams(d, z) {
        let f = 6, r = 0; const w = Math.max(1.7, 2.8 - d * 1.2);
        for (let i = 0; i < 4; i++) { const l = 12; const nr = i % 2 ? 0 : (i % 4 ? -2.5 : 2.5); f += 2.2; part('Beam', f + l / 2, nr, 0, w, 1, l, { Color: i % 2 ? z.a : z.b, Material: z.mat }); if (i === 2) coin(f + l / 2, nr, 3); f += l; r = nr; }
        lavaUnder(6, f + 3, -5, 22);
        return { end: f + 2.6 + 6, rise: 0 };
      },
      walls(d, z) {
        const len = 46; part('Path', 6 + len / 2, 0, 0, 10, 1, len, { Color: z.b, Material: z.mat });
        for (let i = 0; i < 4; i++) {
          const f = 13 + i * 10, off = dirR(i % 2 ? 9 : -9), c = at(f, 0, 3.5);
          bucket.push(node('Part', 'Crusher', { Anchored: true, Position: [c[0] - off[0] / 2, c[1], c[2] - off[2] / 2], Size: [6, 7, 2], Orientation: [0, yaw, 0], Color: '#ef4444', Material: 'Neon', KillBrick: true, MoveOffset: off, MoveTime: Math.max(0.9, 1.6 - d * 0.6) }));
        }
        coin(6 + len - 4, 0, 3);
        return { end: 6 + len + 6, rise: 0 };
      },
      bounce(d, z) {
        part('Bouncer', 11, 0, 0.4, 6, 1, 6, { Color: '#22c55e', Material: 'Neon', BouncePower: 88 });
        part('Ledge', 20, 0, 14, 8, 2, 8, { Color: z.a, Material: z.mat });
        part('Bouncer', 27, 0, 14.4, 6, 1, 6, { Color: '#22c55e', Material: 'Neon', BouncePower: 88 });
        part('Ledge', 36, 0, 26, 8, 2, 8, { Color: z.b, Material: z.mat });
        coin(20, 0, 23); lavaUnder(6, 42, -4, 20);
        return { end: 36 + 4 + 3.5 + 6, rise: 26 };
      },
      vanish(d, z) {
        let f = 6; const n = 7;
        for (let i = 0; i < n; i++) { f += 2 + 2.5; const r = (i % 3 - 1) * 3; part('Vanish', f, r, 0, 5, 1, 5, { Color: i % 2 ? z.a : z.b, Material: 'Glass', Transparency: 0.15, Disappearing: true }); if (i === 4) coin(f, r, 3); f += 2.5; }
        lavaUnder(6, f + 3, -5, 22);
        return { end: f + 2.6 + 6, rise: 0 };
      },
      pillars(d, z) {
        let f = 6, u = 0; const n = 6, dia = Math.max(3, 5 - d * 2);
        for (let i = 0; i < n; i++) { f += rnd(2.6, 3.6) + dia / 2; u += rnd(-0.5, 1.8); const r = rnd(-3, 3); part('Pillar', f, r, u, dia, u + 30, dia, { Shape: 'Cylinder', Orientation: [0, yaw, 90], Size: [u + 30, dia, dia], Color: i % 2 ? z.a : z.b, Material: z.mat }); if (i === 3) coin(f, r, u + 3); f += dia / 2; }
        return { end: f + 3.4 + 6, rise: u + 1 };
      },
      balls(d, z) {
        let f = 6, u = 0; const n = 6;
        for (let i = 0; i < n; i++) { f += 2.6 + 2.5; u += 0.6; const r = (i % 2 ? 2 : -2); part('Ball', f, r, u, 5, 5, 5, { Shape: 'Ball', Color: i % 2 ? z.a : z.b, Material: 'Neon' }); if (i === 2) coin(f, r, u + 3); f += 2.5; }
        lavaUnder(6, f + 3, u - 8, 20);
        return { end: f + 3 + 6, rise: u };
      },
      finale(d, z) {
        let f = 6, u = 0;
        for (let i = 0; i < 6; i++) { f += 3.6 + 2; u += 2.2; part('Stair', f, 0, u, 6, 1.2, 4, { Color: i % 2 ? '#fde68a' : '#f8fafc', Material: 'Marble' }); f += 2; }
        return { end: f + 4 + 6, rise: u + 2 };
      }
    };

    /* ---------------- start area ---------------- */
    ws.push(node('SpawnLocation', 'SpawnLocation', { Position: [0, -0.5, 0], Size: [16, 1, 16], Color: '#7c3aed', Material: 'SmoothPlastic', Orientation: [0, 0, 0] }));
    ws.push(node('Part', 'WelcomeSign', { Anchored: true, Position: [0, 18.5, -8], Size: [16, 5, 1], Color: '#1e1b4b', Material: 'SmoothPlastic', SignText: 'GAME DISTRICT OBBY\n30 stages · go!', SignFace: 'Back' }));
    ws.push(node('Part', 'Post', { Anchored: true, Position: [-8.5, 10.5, -8], Size: [1, 21, 1], Color: '#e5e7eb', Material: 'Metal' }));
    ws.push(node('Part', 'Post', { Anchored: true, Position: [8.5, 10.5, -8], Size: [1, 21, 1], Color: '#e5e7eb', Material: 'Metal' }));
    // move the cursor so stage 1 starts at the far edge of the spawn
    X = 0; Y = 0; Z = -2;
    const stagesFolder = [];
    let turnDir = -1;
    for (let n = 1; n <= STAGES; n++) {
      const z = ZONES[Math.floor((n - 1) / 5)], d = (n - 1) / (STAGES - 1);
      const kids = []; bucket = kids;
      const res = O[PLAN[n - 1]](d, z);
      // the checkpoint pad
      const last = n === STAGES;
      part(last ? 'WinPad' : 'Checkpoint', res.end, 0, res.rise, 12, 1.2, 12, last
        ? { Color: '#facc15', Material: 'Neon', WinPad: true, Checkpoint: n, SignText: 'WIN', SignFace: 'Top' }
        : { Color: z.pad, Material: 'SmoothPlastic', Checkpoint: n, SignText: String(n), SignFace: 'Top' });
      if (last) {
        part('Trophy', res.end, 0, res.rise + 9, 2, 6, 2, { Color: '#facc15', Material: 'Foil', Shape: 'Cylinder', Orientation: [0, yaw, 90], Size: [6, 2.4, 2.4], CanCollide: false, SpinSpeed: [0, 60, 0] });
        part('TrophyCup', res.end, 0, res.rise + 13, 5, 5, 5, { Color: '#facc15', Material: 'Foil', Shape: 'Ball', CanCollide: false });
      }
      stagesFolder.push(node('Folder', 'Stage ' + n, {}, kids));
      bucket = ws;
      // move to the pad
      [X, Y, Z] = at(res.end, 0, res.rise);
      pts.push([X, Y, Z]); minY = Math.min(minY, Y); maxY = Math.max(maxY, Y);
      // snake: turn twice every 6 stages
      if (n % 6 === 5 || n % 6 === 0) { yaw += turnDir * 90; if (n % 6 === 0) turnDir = -turnDir; }
    }
    // a sea of goo far below, and some clouds
    let x0 = -20, x1 = 20, z0 = -20, z1 = 20;
    pts.forEach(([x, , z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = x1 - x0 + 260, sz = z1 - z0 + 260;
    ws.push(node('Part', 'Goo', { Anchored: true, Position: [cx, minY - 45, cz], Size: [sx, 2, sz], Color: '#2e1065', Material: 'Glass', Transparency: 0.2, KillBrick: true, CastShadow: false }));
    const clouds = [];
    const CR = rng(7);
    for (let i = 0; i < 34; i++) {
      const s = 10 + CR() * 26;
      clouds.push(node('Part', 'Cloud', { Anchored: true, Position: [x0 - 100 + CR() * (sx + 40), minY - 20 + CR() * (maxY - minY + 40), z0 - 100 + CR() * (sz + 40)], Size: [s * 1.6, s * 0.45, s], Color: '#ffffff', Material: 'SmoothPlastic', Transparency: 0.25, CanCollide: false, CanTouch: false, CanQuery: false, CastShadow: false }));
    }
    return {
      format: 'gdplace', v: 1, name: 'Game District Obby',
      tree: { c: 'DataModel', n: 'Game', k: [
        { c: 'Workspace', n: 'Workspace', p: { FallenPartsDestroyHeight: minY - 70 }, k: [...ws, node('Folder', 'Stages', {}, stagesFolder), node('Folder', 'Clouds', {}, clouds)] },
        { c: 'Lighting', n: 'Lighting', p: { ClockTime: 14.5, Brightness: 2.2 } }
      ] }
    };
  }

  /* ---------------- Test World: a sandbox to try the avatar and controls ---------------- */
  function testWorld() {
    let id = 100; const ws = [];
    const P = (n, pos, size, color, extra = {}) => { const { cls = 'Part', ...rest } = extra; ws.push({ c: cls, n, id: id++, p: Object.assign({ Anchored: true, Position: pos, Size: size, Color: color, Material: 'SmoothPlastic' }, rest) }); };
    P('Baseplate', [0, -8, 0], [512, 16, 512], '#5aa64b', { Material: 'Grass', Locked: true });
    ws.push({ c: 'SpawnLocation', n: 'SpawnLocation', id: id++, p: { Position: [0, 0.5, 0], Size: [14, 1, 14], Color: '#7c3aed' } });
    [[22, 0, 8, 2, '#ef4444'], [32, 2, 6, 4, '#f97316'], [40, -6, 5, 6, '#f59e0b'], [45, -15, 5, 8, '#22c55e'], [45, -25, 6, 10, '#14b8a6'], [44, -38, 12, 12, '#3b82f6']]
      .forEach(([x, z, s, top, c], i) => P('Block' + (i + 1), [x, top / 2, z], [s, top, s], c));
    for (let i = 0; i < 10; i++) P('Stair', [-18 - i * 2.2, (i + 1) / 2, 10], [2.2, i + 1, 6], i % 2 ? '#e5e7eb' : '#cbd5e1');
    P('Lookout', [-46, 5, 10], [12, 10, 14], '#a855f7');
    P('Truss', [-30, 9, -20], [2, 18, 2], '#94a3b8', { cls: 'TrussPart' });
    P('TrussTop', [-30, 17.5, -26], [10, 1, 10], '#f472b6');
    P('Bouncer', [12, 0.25, 22], [6, 0.5, 6], '#22c55e', { Material: 'Neon', BouncePower: 90 });
    P('Spinner', [-14, 2, 30], [16, 1, 1], '#ef4444', { Material: 'Neon', SpinSpeed: [0, 70, 0] });
    P('Ramp', [24, 3, 30], [8, 6, 14], '#60a5fa', { cls: 'WedgePart', Orientation: [0, 180, 0] });
    P('Ball', [0, 3, 34], [6, 6, 6], '#facc15', { Shape: 'Ball' });
    P('Sign', [0, 5, -12], [16, 8, 1], '#1e1b4b', { SignText: 'TEST WORLD\nrun, jump, climb, bounce', SignFace: 'Back' });
    P('LooseCrate', [8, 4, -8], [3, 3, 3], '#b45309', { Anchored: false, Material: 'WoodPlanks' });
    [[22, 0, 4], [32, 2, 6], [45, -15, 10], [44, -38, 14.5], [-46, 10, 12.5], [-30, -26, 20], [12, 22, 20], [-22, 10, 7], [0, 24, 2], [0, 34, 8]]
      .forEach(([x, z, y]) => ws.push({ c: 'Part', n: 'Coin', id: id++, p: { Anchored: true, Shape: 'Cylinder', Position: [x, y, z], Size: [0.35, 2.2, 2.2], Orientation: [0, 90, 0], Color: '#facc15', Material: 'Neon', CanCollide: false, Collectible: true, SpinSpeed: [0, 160, 0] } }));
    return { format: 'gdplace', v: 1, name: 'Test World', tree: { c: 'DataModel', n: 'Game', k: [{ c: 'Workspace', n: 'Workspace', k: ws }] } };
  }

  let cached = null;
  return { STAGES, ZONES, PLAN, course: () => cached || (cached = course()), testWorld, zoneOf: n => ZONES[Math.max(0, Math.min(5, Math.floor((n - 1) / 5)))] };
})();
