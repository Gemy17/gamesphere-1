'use strict';
// Game District player screen: runs a place in the Game District engine (GDE.Game).
// kind 'obby' = the Game District Obby (stages, timer, coins, coils), 'test' = Test World,
// 'exp' = an experience published from Game District Builder.

Screens.gdplay = (el, arg = {}) => {
  const acct = GDAcc.current();
  if (!acct || typeof GDE === 'undefined' || !GDE.Game || !GDA.View) {
    setTimeout(() => { toast('This game needs 3D graphics', "This device can't show 3D right now.", 'info'); go('district'); }, 0);
    return {};
  }
  const kind = arg.kind || 'test';
  const place = kind === 'obby' ? GDObby.course() : kind === 'exp' ? arg.place : GDObby.testWorld();
  const title = kind === 'obby' ? 'Game District Obby' : kind === 'exp' ? (arg.name || 'Experience') : 'Test World';
  const N = GDObby.STAGES;
  // saved progress lives on the Game District account
  const O = acct.obby = Object.assign({ stage: 0, time: 0, best: 0, wins: 0, coins: 0, deaths: 0, owned: [], equip: [] }, acct.obby || {});
  if (O.stage >= N) { O.stage = 0; O.time = 0; O.deaths = 0; }
  acct.ds = acct.ds || {};
  const dsKey = kind === 'exp' ? 'exp:' + (arg.id || title) : kind;
  const ds = acct.ds[dsKey] = acct.ds[dsKey] || {};
  const save = () => { const fresh = GDAcc.all().find(a => a.id === acct.id); if (fresh) { fresh.obby = O; fresh.ds = acct.ds; fresh.badges = acct.badges; GDAcc.update(fresh); } };
  const uid = [...String(acct.id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 900000000 + 100000;

  const ITEMS = [
    { id: 'speed', name: 'Speed Coil', icon: '⚡', cost: 40, apply: g => g.setHumanoid('WalkSpeed', 24), undo: g => g.setHumanoid('WalkSpeed', 16) },
    { id: 'grav', name: 'Gravity Coil', icon: '🌀', cost: 80, apply: g => g.setHumanoid('JumpPower', 62), undo: g => g.setHumanoid('JumpPower', 50) }
  ];
  const SKIP = 15;

  el.innerHTML = `<div class="gp-game"></div>
    ${kind === 'obby' ? `<div class="ob-top">
      <div class="ob-bar"><div class="ob-fill"></div>${GDObby.ZONES.map((z, i) => `<i class="ob-zone" style="left:${(i * 5 / N) * 100}%;width:${(5 / N) * 100}%;background:${z.a}"></i>`).join('')}<div class="ob-me"><img alt=""></div></div>
      <div class="ob-info"><span class="ob-stage">Stage 0</span><span class="ob-zname"></span><span class="ob-time">0:00.0</span></div>
    </div>
    <div class="ob-coins"><i></i><b>0</b></div>
    <div class="ob-hot">${ITEMS.map((it, n) => `<div class="ob-slot" data-it="${it.id}"><em>${n + 1}</em><span>${it.icon}</span><b>${it.name}</b><small></small></div>`).join('')}<div class="ob-slot ob-skip" data-skip><em>3</em><span>⏭</span><b>Skip stage</b><small>${SKIP} coins</small></div></div>`
    : `<div class="gp-chip"><img src="assets/district/logo.png" alt=""><b>${esc(title)}</b>${kind === 'test' ? '<span class="gp-tc"><i></i><b>0</b>/<span>10</span></span>' : ''}</div>`}`;
  const host = $('.gp-game', el);

  let won = false, menuOpen = false, runStart = 0, lastTick = performance.now(), dead = false, testCoins = 0;
  let g = null;
  g = new GDE.Game(host, place, {
    avatar: acct.avatar, username: acct.username, userId: uid,
    touch: IS_TOUCH && lastPointer !== 'mouse',
    stage: kind === 'obby' ? Math.min(O.stage, N - 1) : 0,
    badges: acct.badges || [],
    placeName: title,
    getPad: () => connectedPads()[0],
    datastore: { get: k => ds[k], set: (k, v) => { ds[k] = v; save(); } },
    onEvent: (k, d) => onEvent(k, d),
    onOutput: () => {}
  });
  el.gpGame = g;

  /* ---------- obby HUD ---------- */
  let stageVal = null, coinVal = null;
  if (kind === 'obby') {
    // the leaderboard (top right) shows Stage and Coins like a classic obby
    const ls = g.w.make('Folder', 'leaderstats'); ls.runtime = true;
    stageVal = g.w.make('IntValue', 'Stage'); stageVal.p.Value = O.stage;
    coinVal = g.w.make('IntValue', 'Coins'); coinVal.p.Value = O.coins;
    g.w.setParent(stageVal, ls); g.w.setParent(coinVal, ls); g.w.setParent(ls, g.player);
    GDA.snap(acct.avatar, 'head', 96).then(u => { const im = $('.ob-me img', el); if (u && im) im.src = u; });
    $$('.ob-slot[data-it]', el).forEach(s => s.addEventListener('click', () => useItem(s.dataset.it)));
    $('[data-skip]', el).addEventListener('click', () => skip());
    applyItems(); drawHud();
  }
  function drawHud() {
    if (kind !== 'obby') return;
    const st = g.P.stage, z = GDObby.zoneOf(Math.max(1, st + 1));
    $('.ob-fill', el).style.width = (st / N) * 100 + '%';
    $('.ob-me', el).style.left = (st / N) * 100 + '%';
    $('.ob-stage', el).textContent = st >= N ? 'Finished!' : `Stage ${st} / ${N}`;
    $('.ob-zname', el).textContent = z.name; $('.ob-zname', el).style.color = z.a;
    $('.ob-coins b', el).textContent = O.coins;
    ITEMS.forEach(it => {
      const s = $(`.ob-slot[data-it="${it.id}"]`, el), own = O.owned.includes(it.id), on = O.equip.includes(it.id);
      s.classList.toggle('own', own); s.classList.toggle('on', on);
      $('small', s).textContent = own ? (on ? 'Equipped' : 'Tap to equip') : `${it.cost} coins`;
    });
    if (stageVal && stageVal.p.Value !== st) g.w.set(stageVal, 'Value', st);
    if (coinVal && coinVal.p.Value !== O.coins) g.w.set(coinVal, 'Value', O.coins);
  }
  const fmt = s => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1)}`; };
  const tick = now => {
    if (dead) return;
    const dt = Math.min(0.25, (now - lastTick) / 1000); lastTick = now;
    if (kind === 'obby' && !g.paused && !won && !menuOpen) { O.time += dt; const t = $('.ob-time', el); if (t) t.textContent = fmt(O.time); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const autosave = setInterval(save, 10000);

  function applyItems() { ITEMS.forEach(it => (O.equip.includes(it.id) ? it.apply : it.undo)(g)); }
  function useItem(idn) {
    const it = ITEMS.find(x => x.id === idn); if (!it) return;
    if (!O.owned.includes(it.id)) {
      if (O.coins < it.cost) { g.toast('Not enough coins', `${it.name} costs ${it.cost} coins. Grab the gold coins on the stages!`, 'info'); return; }
      O.coins -= it.cost; O.owned.push(it.id); O.equip.push(it.id); GDE.Game.sfx('badge');
      g.toast(`${it.name} unlocked`, it.id === 'speed' ? 'You run faster now. Press 1 to take it off.' : 'You jump higher now. Press 2 to take it off.', 'badge');
    } else if (O.equip.includes(it.id)) O.equip = O.equip.filter(x => x !== it.id);
    else O.equip.push(it.id);
    GDE.Game.sfx('click'); applyItems(); drawHud(); save();
  }
  function skip() {
    if (g.P.stage >= N - 1) { g.toast("Can't skip the last stage", 'Finish this one yourself!', 'info'); return; }
    if (O.coins < SKIP) { g.toast('Not enough coins', `Skipping a stage costs ${SKIP} coins.`, 'info'); return; }
    O.coins -= SKIP; g.setStage(g.P.stage + 1); O.stage = g.P.stage; g.respawn(); drawHud(); save();
    GDE.Game.sfx('check');
  }

  function onEvent(k, d) {
    if (!g) return; // events fired while the game is still starting up
    if (k === 'menu') return menu();
    if (k === 'kick') { setTimeout(() => { toast('You left the experience', String(d || ''), 'info'); go('district', { page: 'home' }); }, 50); return; }
    if (k === 'badge') { acct.badges = [...new Set([...(acct.badges || []), d])]; save(); return; }
    if (kind === 'test' && k === 'collect') { testCoins++; const b = $('.gp-tc b', el); if (b) b.textContent = testCoins; if (testCoins === 10) g.toast('You found every coin!', 'Now try the Game District Obby.', 'badge'); return; }
    if (kind !== 'obby') return;
    if (k === 'spawn') { applyItems(); drawHud(); }
    if (k === 'checkpoint') {
      O.stage = d.stage; drawHud(); save();
      if (d.stage % 5 === 0 && d.stage < N) g.toast(`${GDObby.zoneOf(d.stage + 1).name}`, `Zone ${d.stage / 5 + 1} of 6`, 'badge');
    }
    if (k === 'collect') { O.coins++; drawHud(); }
    if (k === 'die') { O.deaths++; }
    if (k === 'win') win();
  }
  function win() {
    if (won) return; won = true;
    O.stage = N; drawHud();
    const best = !O.best || O.time < O.best; if (best) O.best = O.time;
    O.wins++; O.coins += 50; const time = O.time, deaths = O.deaths;
    acct.badges = [...new Set([...(acct.badges || []), 'obby-win'])];
    save();
    setTimeout(() => {
      g.pause(true); menuOpen = true; Sound.success && Sound.success();
      const ov = openOverlay('dialog', `<div class="dialog gp-menu ob-win"><div class="ob-trophy">🏆</div><h2>You beat the Obby!</h2>
        <div class="ob-stats"><div><b>${fmt(time)}</b><span>Time</span></div><div><b>${fmt(O.best)}</b><span>${best ? 'New best!' : 'Best'}</span></div><div><b>${deaths}</b><span>Oofs</span></div><div><b>+50</b><span>Coins</span></div></div>
        <div class="actions col"><div class="btn primary focusable" data-b="again">Play again</div><div class="btn focusable" data-b="stay">Look around</div><div class="btn focusable" data-b="leave">Leave</div></div></div>`);
      watchClose();
      $$('[data-b]', ov).forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.b;
        if (a === 'again') { O.stage = 0; O.time = 0; O.deaths = 0; won = false; g.won = false; g.setStage(0); closeOverlay(); g.respawn(); drawHud(); save(); }
        if (a === 'stay') closeOverlay();
        if (a === 'leave') { O.stage = 0; O.time = 0; O.deaths = 0; save(); closeOverlay(true); go('district', { page: 'home' }); }
      }));
    }, 900);
  }
  function watchClose() {
    const obs = new MutationObserver(() => { if (!overlay) { obs.disconnect(); menuOpen = false; g.pause(false); lastTick = performance.now(); } });
    obs.observe($('#overlay'), { childList: true });
  }
  function menu() {
    if (menuOpen) return;
    menuOpen = true; g.pause(true); Sound.open();
    const sub = kind === 'obby' ? `Stage ${g.P.stage} of ${N} · ${fmt(O.time)} · ${O.coins} coins` : kind === 'test' ? `${testCoins} of 10 coins found` : esc(acct.username);
    const btns = [['resume', 'Resume'], ['reset', 'Reset character']];
    if (kind === 'obby') btns.push(['skip', `Skip stage (${SKIP} coins)`], ['restart', 'Start over from stage 1']);
    btns.push(['controls', 'Controls'], ['leave', 'Leave']);
    const ov = openOverlay('dialog', `<div class="dialog gp-menu"><img src="assets/district/logo.png" alt=""><h2>${esc(title)}</h2><p>${sub}</p>
      <div class="actions col">${btns.map(([k, l], i) => `<div class="btn ${i ? '' : 'primary'} focusable" data-b="${k}">${l}</div>`).join('')}</div></div>`);
    watchClose();
    $$('[data-b]', ov).forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.b;
      if (a === 'resume') closeOverlay();
      if (a === 'reset') { closeOverlay(); g.die('reset'); }
      if (a === 'skip') { closeOverlay(); skip(); }
      if (a === 'restart') { closeOverlay(); O.stage = 0; O.time = 0; O.deaths = 0; won = false; g.won = false; g.setStage(0); g.respawn(); drawHud(); save(); }
      if (a === 'controls') { closeOverlay(true); controlsHelp(); }
      if (a === 'leave') { closeOverlay(true); go('district', { page: 'home' }); }
    }));
  }
  // hotbar keys (when the emote wheel is closed)
  const hk = e => {
    if (menuOpen || kind !== 'obby' || g.emotesOpen || (e.target && e.target.matches && e.target.matches('input, textarea'))) return;
    if (e.code === 'Digit1') useItem('speed'); if (e.code === 'Digit2') useItem('grav'); if (e.code === 'Digit3') skip();
  };
  addEventListener('keydown', hk);

  return {
    initialFocus: () => null,
    // the game reads the controller itself; GameSphere only keeps the Home button
    handle(a) { if (menuOpen) return false; if (a === 'back') { menu(); return true; } return a !== 'home'; },
    onKey(e) { if (e.key === 'Escape') { menu(); return true; } return !['Home', 'F1'].includes(e.key); },
    back() { menu(); },
    cleanup() {
      dead = true; clearInterval(autosave); removeEventListener('keydown', hk);
      if (kind === 'obby' && !won) O.stage = Math.max(O.stage, g.P.stage);
      save(); g.destroy();
    }
  };
};
