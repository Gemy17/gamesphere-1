'use strict';
// Game District by Aura - our own game platform, only on GameSphere. UI only for now: 0 experiences.

const mb = n => n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : Math.round(n / 1e6) + ' MB';

/* ---------------- store / library tiles ---------------- */
function gdBadge() {
  const s = District.state;
  if (s === 'installed') return `<span class="badge ok">${ic('check')} Installed</span>`;
  if (s === 'downloading') return `<span class="badge dl">${ic('download')} ${District.progress}%</span>`;
  if (s === 'installing') return '<span class="badge dl">Installing…</span>';
  if (Lib.has('gd')) return '<span class="badge own">In your library</span>';
  return '<span class="badge free">Free</span> <span class="badge gdx">Only on GameSphere</span>';
}
function gdTile(key) {
  return `<div class="gtile focusable" data-gd data-key="${esc(key)}">
    <div class="gart gd-art"><img class="gd-art-logo" src="assets/district/logo.png" alt=""><img class="gd-art-word" src="assets/district/wordmark.png" alt=""></div>
    <div class="gtitle">Game District</div><div class="gdbadge">${gdBadge()}</div></div>`;
}
function bindGdTiles(root, from) {
  $$('[data-gd]', root).forEach(t => { if (t._bound) return; t._bound = true; t.addEventListener('click', () => { Sound.open(); go('gdgame', { from }); }); });
}
function refreshGd(root) { $$('[data-gd] .gdbadge', root).forEach(b => { b.innerHTML = gdBadge(); }); }

// main button for Game District: [label, action, status line]
function districtPrimary() {
  const s = District.state;
  if (!Lib.has('gd')) return ['＋  Add to Library', () => { Sound.success(); Lib.add('gd'); }, 'Free · Only on GameSphere'];
  if (s === 'installed') return ['▶  Play', () => go('district'), 'Ready to play'];
  if (s === 'downloading') return [`Downloading… ${District.progress}%`, () => go('gdgame', { from: { name: 'home' } }), `Downloading · ${District.progress}% · ${mb(District.got)} of ${mb(District.SIZE)}`];
  if (s === 'installing') return ['Installing…', () => {}, 'Installing…'];
  return ['⬇  Download', () => { District.download(); toast('Downloading Game District', `${mb(District.SIZE)}. You can keep using GameSphere while it downloads.`, 'download'); }, 'In your library · Not downloaded yet'];
}

/* ---------------- Game District page (store / library) ---------------- */
Screens.gdgame = (el, arg) => {
  const from = (arg && arg.from) || { name: 'store' };
  setHeroBg(['#7c3aed', '#0b0420']);
  el.innerHTML = `<div class="gd-hero-art"><div class="gd-grid"></div><img class="gd-hero-logo" src="assets/district/logo.png" alt=""></div>
    <div class="gpage">
    <div class="gp-top">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div>
    <div class="gp-main">
      <div class="gp-title"><img class="gd-pagelogo" src="assets/district/wordmark.png" alt="Game District"></div>
      <div class="gp-meta"><span>Aura</span><span>Sandbox · Social · Create</span><span class="gdx">Only on GameSphere</span><span>Free</span></div>
      <div class="gp-status"></div>
      <div class="gp-actions"></div>
      <p class="gp-desc">Game District is Aura's own world of games, made for GameSphere. Jump into experiences, hang out with your friends, and soon build your own games and share them with everyone. It's free and comes with your GameSphere — just add it to your library and download it.</p>
      <div class="gd-feats">
        <div><b>${ic('pad')} Play</b><span>Thousands of experiences, coming soon</span></div>
        <div><b>${ic('users')} Friends</b><span>Your GameSphere friends come with you</span></div>
        <div><b>${ic('create')} Create</b><span>Build and share your own games</span></div>
      </div>
    </div></div>
    <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
  const render = () => {
    const s = District.state, inLib = Lib.has('gd');
    let status = '', btns = [];
    if (!inLib) { status = '<span class="badge free">Free</span> <span class="dim">Comes with GameSphere. Add it to your library, then download it.</span>'; btns = [['add', '＋  Add to Library']]; }
    else if (s === 'none') { status = `<span class="badge own">In your library</span> <span class="dim">Not downloaded · ${mb(District.SIZE)}</span>`; btns = [['download', `⬇  Download  ·  ${mb(District.SIZE)}`]]; }
    else if (s === 'downloading') {
      const left = District.speed ? Math.ceil((District.SIZE - District.got) / District.speed) : 0;
      status = `<div class="dlbar"><div style="width:${District.progress}%"></div></div><span class="dim">Downloading · ${District.progress}% · ${mb(District.got)} of ${mb(District.SIZE)} · ${(District.speed / 1e6).toFixed(1)} MB/s${left ? ` · about ${left}s left` : ''}</span>`;
      btns = [['cancel', 'Cancel download']];
    }
    else if (s === 'installing') { status = '<div class="dlbar"><div class="indet"></div></div><span class="dim">Installing…</span>'; }
    else { status = `<span class="badge ok">${ic('check')} Installed</span> <span class="dim">${mb(District.SIZE)}</span>`; btns = [['play', '▶  Play'], ['delete', 'Delete']]; }
    $('.gp-status', el).innerHTML = status;
    const keep = focused && focused.dataset.a;
    const sig = btns.map(b => b[0]).join();
    if ($('.gp-actions', el).dataset.sig !== sig) {
      $('.gp-actions', el).dataset.sig = sig;
      $('.gp-actions', el).innerHTML = btns.map((b, n) => `<div class="btn ${n ? '' : 'primary'} focusable" data-a="${b[0]}">${esc(b[1])}</div>`).join('');
      $$('[data-a]', el).forEach(b => b.addEventListener('click', () => act2(b.dataset.a)));
      const f = (keep && $(`[data-a="${keep}"]`, el)) || $('[data-a]', el);
      if (f && (!focused || !document.contains(focused))) { focused = null; setFocus(f, true); }
    }
  };
  const act2 = a => {
    if (a === 'add') { Sound.success(); Lib.add('gd'); }
    else if (a === 'download') { Sound.open(); District.download(); }
    else if (a === 'cancel') { Sound.back(); District.cancel(); }
    else if (a === 'play') go('district');
    else if (a === 'delete') dialog('Delete Game District?', `This frees up ${mb(District.SIZE)}. It stays in your library so you can download it again any time.`, [['Delete', () => { District.remove(); closeOverlay(); toast('Game District deleted', '', 'info', 2500); }], ['Cancel', () => closeOverlay()]]);
  };
  render();
  const offD = District.onChange(() => { if (el.isConnected) render(); }), offL = Lib.onChange(() => { if (el.isConnected) render(); });
  return { initialFocus: () => $('[data-a]', el), back: () => go(from.name, from.arg), cleanup() { offD(); offL(); } };
};

/* ---------------- Game District itself ---------------- */
const GD_ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  charts: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  avatar: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  more: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="16" cy="12" r=".8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  addfriend: '<circle cx="10" cy="8" r="4"/><path d="M3 21c1-4 4-6 7-6s4 .7 5 2"/><path d="M18 14v6M15 17h6"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  profile: '<circle cx="12" cy="7" r="3.5"/><path d="M6 21v-3a6 6 0 0 1 12 0v3z"/>',
  friends: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c.5-3 3-5 6-5s5.5 2 6 5M14 15c3 0 5.5 2 6 5"/>',
  communities: '<circle cx="12" cy="7" r="2.5"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M7 20c0-3 2-5 5-5s5 2 5 5M1.5 18c.3-2 1.6-3.5 3.5-3.5M22.5 18c-.3-2-1.6-3.5-3.5-3.5"/>',
  inventory: '<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V5a3 3 0 0 1 6 0v2M9 13h6"/>',
  messages: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 10h10M7 13h6"/>',
  code: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 9l-3 3 3 3M15 9l3 3-3 3M13 8l-2 8"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  learn: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  gift: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 13h18M12 9v11M12 9c-2-4-6-4-6-1s6 1 6 1 6 2 6-1-4-3-6 1"/>',
  cart: '<path d="M3 4h3l2 11h11l2-8H7"/><circle cx="9" cy="19" r="1.4"/><circle cx="18" cy="19" r="1.4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9a2 2 0 0 1 4 0v2"/>',
  signin: '<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M3 12h12M11 8l4 4-4 4"/>',
  chev: '<path d="M9 6l6 6-6 6"/>'
};
const gi = n => `<svg class="gi" viewBox="0 0 24 24">${GD_ICONS[n] || ''}</svg>`;
Object.assign(GD_ICONS, {
  male: '<circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6M15 4h5v5"/>',
  female: '<circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V22M8.5 18.5h7"/>',
  play: '<path d="M7 4.5v15l13-7.5z"/>',
  rotl: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 3v5h5"/>',
  rotr: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3v5h-5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
  pad: '<path d="M7 8h10a4 4 0 0 1 4 4l.8 4.2a2.4 2.4 0 0 1-4.3 1.8L15.5 15h-7l-2 3a2.4 2.4 0 0 1-4.3-1.8L3 12a4 4 0 0 1 4-4z"/><path d="M8 10.5v3M6.5 12h3"/>',
  logout: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M21 12H9M17 8l4 4-4 4"/>'
});
const gdState = { page: 'home', q: '', edTab: 'body' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// pick one value from a list (used for birthday and settings); works with controller, mouse and touch
function gdPick(title, items, cur, cb, cols = 4) {
  const ov = openOverlay('pick', `<div class="dialog gd-pick"><h2>${esc(title)}</h2>
    <div class="gd-pick-grid scroller" style="--cols:${cols}">${items.map(([v, l]) => `<div class="gd-opt focusable ${String(v) === String(cur) ? 'on' : ''}" data-v="${esc(v)}">${esc(l)}</div>`).join('')}</div></div>`);
  $$('.gd-opt', ov).forEach(o => o.addEventListener('click', () => { closeOverlay(); cb(o.dataset.v); }));
  const on = $('.gd-opt.on', ov); if (on) { setFocus(on, true); on.scrollIntoView({ block: 'center' }); }
}
// on-screen keyboard for a text field (controller / keyboard users); touch and mouse type straight into the field
function gdKeyboard(inp, label) {
  const ov = openOverlay('kb', `<div class="dialog gd-kbd"><h2>${esc(label)}</h2>
    <input class="gd-kbin" type="${inp.type === 'password' ? 'password' : 'text'}" maxlength="${inp.maxLength > 0 ? inp.maxLength : 40}" spellcheck="false" autocomplete="off">${keyboardHtml()}</div>`);
  const k = $('.gd-kbin', ov); k.value = inp.value;
  setTimeout(() => k.focus(), 60);
  const done = () => { inp.value = k.value; inp.dispatchEvent(new Event('input')); closeOverlay(); };
  const user_ = inp.dataset.f === 'username';
  bindKeyboard(ov, ch => { if (k.value.length < (k.maxLength || 40)) k.value += user_ && ch === '-' ? '_' : ch.toLowerCase(); }, () => { k.value = k.value.slice(0, -1); }, () => { k.value = ''; }, done);
  k.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
}
function bindGdFields(root) {
  $$('.gd-field', root).forEach(f => {
    const inp = $('input', f);
    f.addEventListener('click', e => {
      if (e.target === inp) return;
      if (e.detail === 0) gdKeyboard(inp, f.dataset.label || 'Type'); else inp.focus();
    });
  });
}

/* ---------------- Game District itself ---------------- */
Screens.district = (el, arg) => {
  gdState.page = (arg && arg.page) || 'home';
  el.innerHTML = `<div class="gd">
    <div class="gd-splash"><div class="gd-splash-in"><img class="gd-splash-logo" src="assets/district/logo.png" alt=""><img class="gd-splash-word" src="assets/district/wordmark.png" alt=""></div><div class="gd-load"><i></i></div></div>
    <aside class="gd-side"></aside>
    <header class="gd-top"></header>
    <main class="gd-main scroller"></main>
    <div class="gd-auth-host"></div>
  </div>
  <div class="hints gd-hints"><span>${G.x} Select</span><span>${G.o} Back</span><span>${W('HOME')} GameSphere</span></div>`;
  const gd = $('.gd', el), main = $('.gd-main', el), authHost = $('.gd-auth-host', el);
  if (gdState.warm) gd.classList.add('ready', 'warm');
  else { Sound.start(); setTimeout(() => { gd.classList.add('ready'); }, 1900); }
  gdState.warm = true;

  let acct = GDAcc.current(), view = null, authMode = null;
  const cfg = () => GDA.norm(acct && acct.avatar);
  const soon = what => toast(what, 'Coming soon to Game District.', 'info', 2600);
  const friends = () => (user.friends || []).map(id => DB.users().find(u => u.id === id)).filter(Boolean);
  const faceOf = (u, cls = '') => { const a = GDAcc.forUser(u); return a ? GDA.img(a.avatar, 'head', cls) : avatarHtml(u.avatar); };
  const skel = n => Array.from({ length: n }, () => '<div class="gd-card skel"><div class="gd-thumb"></div><div class="gd-l1"></div><div class="gd-l2"></div></div>').join('');
  const section = (title, body, arrow = true) => `<section class="gd-sec"><h2>${esc(title)}${arrow ? gi('chev') : ''}</h2>${body}</section>`;
  const emptyRow = (n, text) => `<div class="gd-row">${skel(n)}<div class="gd-row-msg">${esc(text)}</div></div>`;
  const ageLabel = a => { const y = GDAcc.age(a); return y == null ? '' : y < 13 ? 'Under 13' : '13+'; };
  const killView = () => { if (view) { view.dispose(); view = null; } };

  /* ---------- sign up / log in ---------- */
  function collage() {
    const looks = Array.from({ length: 22 }, (_, i) => i % 4 === 1 ? null : GDA.random());
    const hues = ['#7c3aed', '#2563eb', '#db2777', '#0891b2', '#ea580c', '#16a34a', '#4f46e5', '#c026d3'];
    return `<div class="gd-collage"><div class="gd-collage-in">${looks.map((c, i) => `<div class="gd-ctile" style="--c1:${hues[i % hues.length]};--c2:${hues[(i * 3 + 2) % hues.length]}">
      ${c ? GDA.img(c, 'body', 'big') : '<img class="gd-ct-logo" src="assets/district/logo.png" alt="">'}<span>${i % 4 === 1 ? 'Game District' : 'Coming soon'}</span></div>`).join('')}</div></div>`;
  }
  function showAuth(mode, prefill) {
    authMode = mode; killView();
    gd.classList.add('authing');
    const mine = GDAcc.all().filter(a => a.owner === user.id);
    const bd = gdState.bd || (gdState.bd = { m: '', d: '', y: '' });
    const field = (f, label, type, ph, extra = '') => `<div class="gd-field focusable" data-label="${esc(label)}"><label>${esc(label)}</label><input data-f="${f}" type="${type}" placeholder="${esc(ph)}" maxlength="${type === 'password' ? 40 : 20}" spellcheck="false" autocomplete="off" ${extra}></div>`;
    const form = mode === 'signup' ? `<h2>Sign up and start playing</h2>
        <div class="gd-flabel">Birthday</div>
        <div class="gd-bday"><div class="gd-sel focusable" data-pick="m">${bd.m !== '' ? MONTHS[bd.m] : 'Month'} ▾</div><div class="gd-sel focusable" data-pick="d">${bd.d || 'Day'} ▾</div><div class="gd-sel focusable" data-pick="y">${bd.y || 'Year'} ▾</div></div>
        ${field('username', 'Username', 'text', "Don't use your real name")}
        ${field('password', 'Password', 'password', 'At least 8 characters')}
        <div class="gd-flabel">Gender <span>(optional)</span></div>
        <div class="gd-gender"><div class="gd-gbtn focusable ${gdState.gender === 'male' ? 'on' : ''}" data-g="male">${gi('male')}<span>Male</span></div><div class="gd-gbtn focusable ${gdState.gender === 'female' ? 'on' : ''}" data-g="female">${gi('female')}<span>Female</span></div></div>
        <div class="gd-err"></div>
        <div class="gd-abtn focusable" data-auth="signup">Sign Up</div>
        <p class="gd-fine">Your Game District account lives on this GameSphere and is linked to ${esc(user.name)}. We'll make your starter avatar from what you pick.</p>
        <div class="gd-switch">Already have an account? <span class="focusable" data-auth="tologin">Log In</span></div>`
      : `<h2>Log in</h2>
        ${mine.length ? `<div class="gd-quick">${mine.map(a => `<div class="gd-qacct focusable" data-quick="${esc(a.username)}">${GDA.img(a.avatar, 'head')}<span>${esc(a.username)}</span></div>`).join('')}</div>` : ''}
        ${field('username', 'Username', 'text', 'Username')}
        ${field('password', 'Password', 'password', 'Password')}
        <div class="gd-err"></div>
        <div class="gd-abtn focusable" data-auth="login">Log In</div>
        <div class="gd-switch">Don't have an account? <span class="focusable" data-auth="tosignup">Sign Up</span></div>`;
    authHost.innerHTML = `<div class="gd-auth">${collage()}<div class="gd-auth-box">
      <img class="gd-auth-word" src="assets/district/wordmark.png" alt="Game District">
      <div class="gd-acard ${mode}">${form}</div>
      <div class="gd-auth-exit focusable" data-auth="exit">← Back to GameSphere</div></div></div>`;
    GDA.hydrate(authHost);
    bindGdFields(authHost);
    const inp = f => $(`input[data-f="${f}"]`, authHost), err = t => { $('.gd-err', authHost).textContent = t; if (t) Sound.back(); };
    if (prefill) inp('username').value = prefill;
    $$('[data-pick]', authHost).forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.pick, y = new Date().getFullYear();
      if (k === 'm') gdPick('Birth month', MONTHS.map((m, i) => [i, m]), bd.m, v => { bd.m = +v; redraw(); }, 3);
      if (k === 'd') gdPick('Birth day', Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]), bd.d, v => { bd.d = +v; redraw(); }, 7);
      if (k === 'y') gdPick('Birth year', Array.from({ length: 100 }, (_, i) => [y - i, y - i]), bd.y, v => { bd.y = +v; redraw(); }, 6);
    }));
    const redraw = () => {
      const lab = { m: bd.m !== '' ? MONTHS[bd.m] : 'Month', d: bd.d || 'Day', y: bd.y || 'Year' };
      $$('[data-pick]', authHost).forEach(b => { b.textContent = lab[b.dataset.pick] + ' ▾'; b.classList.toggle('set', lab[b.dataset.pick] !== { m: 'Month', d: 'Day', y: 'Year' }[b.dataset.pick]); });
    };
    $$('[data-g]', authHost).forEach(b => b.addEventListener('click', () => { gdState.gender = gdState.gender === b.dataset.g ? '' : b.dataset.g; $$('[data-g]', authHost).forEach(x => x.classList.toggle('on', x.dataset.g === gdState.gender)); }));
    $$('[data-quick]', authHost).forEach(b => b.addEventListener('click', () => { inp('username').value = b.dataset.quick; setFocus($$('.gd-field', authHost)[1]); }));
    $$('[data-auth]', authHost).forEach(b => b.addEventListener('click', async () => {
      const a = b.dataset.auth;
      if (a === 'exit') return exit();
      if (a === 'tologin') { Sound.open(); return showAuth('login'); }
      if (a === 'tosignup') { Sound.open(); return showAuth('signup'); }
      const name = inp('username').value.trim(), pass = inp('password').value;
      if (a === 'signup') {
        if (bd.m === '' || !bd.d || !bd.y) return err('Enter your birthday.');
        const date = new Date(bd.y, bd.m, bd.d);
        if (date.getMonth() !== +bd.m) return err("That date doesn't exist. Check your birthday.");
        if (date > new Date()) return err("Your birthday can't be in the future.");
        const e = GDAcc.nameError(name) || GDAcc.passError(pass, name); if (e) return err(e);
        b.classList.add('busy'); b.textContent = 'Creating your account…';
        const iso = `${bd.y}-${String(+bd.m + 1).padStart(2, '0')}-${String(bd.d).padStart(2, '0')}`;
        acct = await GDAcc.create({ username: name, password: pass, birthday: iso, gender: gdState.gender });
        gdState.bd = null; gdState.gender = '';
        Sound.success(); toast(`Welcome to Game District, ${acct.username}!`, 'This is your avatar. Change it any time.', 'users', 5000);
        enter('avatar');
      } else {
        if (!name || !pass) return err('Enter your username and password.');
        b.classList.add('busy'); b.textContent = 'Logging in…';
        const got = await GDAcc.login(name, pass);
        if (!got) { b.classList.remove('busy'); b.textContent = 'Log In'; inp('password').value = ''; return err('Incorrect username or password.'); }
        acct = got; Sound.success(); toast(`Welcome back, ${acct.username}`, 'Signed in to Game District', 'users', 3000);
        enter('home');
      }
    }));
    focused = null; setFocus($('.gd-sel, .gd-qacct, .gd-field', authHost), true);
  }
  function enter(page) {
    authMode = null; gd.classList.remove('authing'); authHost.innerHTML = '';
    chrome(); show(page);
  }

  /* ---------- main layout ---------- */
  function chrome() {
    $('.gd-side', el).innerHTML = `${[['home', 'Home'], ['charts', 'Charts'], ['avatar', 'Avatar'], ['chat', 'Chat'], ['more', 'More']].map(([k, l]) => `<div class="gd-nav focusable" data-p="${k}">${k === 'avatar' ? GDA.img(cfg(), 'head', 'nav') : gi(k)}<span>${l}</span></div>`).join('')}
      <div class="gd-side-logo"><img src="assets/district/logo.png" alt=""></div>`;
    $('.gd-top', el).innerHTML = `<img class="gd-top-word" src="assets/district/wordmark-dark.png" alt="Game District">
      <div class="gd-search focusable" data-p="search">${gi('search')}<span>Search</span></div>
      <div class="gd-right">
        <div class="gd-user focusable" data-p="avatar">${GDA.img(cfg(), 'head', 'chip')}<span>${esc(acct.username)}</span>${ageLabel(acct) ? `<em>${ageLabel(acct)}</em>` : ''}</div>
        <div class="gd-ic focusable" data-act="settings" title="Settings">${gi('gear')}</div>
        <div class="gd-ic focusable" data-act="bell" title="Notifications">${gi('bell')}</div>
      </div>`;
    GDA.hydrate(el);
    $$('.gd-nav, .gd-search, .gd-user', el).forEach(n => n.addEventListener('click', () => { Sound.open(); show(n.dataset.p); }));
    $$('.gd-top [data-act]', el).forEach(n => n.addEventListener('click', () => doAct(n.dataset.act)));
  }

  const TABS = [['body', 'Body'], ['legs', 'Legs'], ['face', 'Face'], ['hair', 'Hair'], ['shirt', 'Shirt'], ['pants', 'Pants'], ['acc', 'Accessories']];
  /* ---------- experiences: the Obby, Test World and games published from Game District Builder ---------- */
  let exps = [];
  const webExps = () => { try { return JSON.parse(localStorage.getItem('gs1.gd.exps')) || []; } catch (e) { return []; } };
  const loadExps = () => {
    const mine = webExps();
    if (window.gs && window.gs.gd) window.gs.gd.experiences().then(list => { exps = list.concat(mine.filter(m => !list.some(l => l.id === m.id))); if (gdState.page === 'home' && main.querySelector('.gd-p-home')) show('home', true); }).catch(() => {});
    exps = mine;
  };
  const obbyStarted = () => !!(acct && acct.obby && (acct.obby.stage > 0 || acct.obby.wins));
  const obbyCard = () => {
    const o = (acct && acct.obby) || {}, st = Math.min(o.stage || 0, GDObby.STAGES);
    const sub = o.wins ? `Beaten ${o.wins}× · best ${Math.floor((o.best || 0) / 60)}:${String(Math.floor((o.best || 0) % 60)).padStart(2, '0')}` : st ? `You're on stage ${st} of ${GDObby.STAGES}` : '30 stages, 6 worlds. Lava, spinners, bounce pads and more.';
    return `<div class="gd-world gd-obby focusable" data-act="obby"><div class="gd-world-art"><div class="gd-ob-blocks">${['#4ade80', '#fb923c', '#f472b6', '#7dd3fc', '#a855f7', '#fde68a'].map((c, i) => `<i style="--c:${c};--i:${i}"></i>`).join('')}</div>${GDA.img(cfg(), 'body', 'world')}<span class="gd-new">NEW</span></div>
      <div class="gd-world-info"><h3>Game District Obby</h3><p>${sub}</p>${st ? `<div class="gd-ob-prog"><i style="width:${st / GDObby.STAGES * 100}%"></i></div>` : ''}<span class="gd-pill">${gi('play')} ${st ? 'Continue' : 'Play'}</span></div></div>`;
  };
  const expCard = x => `<div class="gd-world focusable" data-exp="${esc(x.id)}"><div class="gd-world-art gd-exp-art">${x.thumb && /^data:image\/(png|jpeg|webp);/.test(x.thumb) ? `<img src="${x.thumb}" alt="">` : `<img class="logo" src="assets/district/logo.png" alt="">`}</div><div class="gd-world-info"><h3>${esc(x.name || 'Untitled')}</h3><p>by ${esc(x.creator || 'someone')}${x.description ? ' · ' + esc(String(x.description).slice(0, 80)) : ''}</p><span class="gd-pill">${gi('play')} Play</span></div></div>`;
  const playExp = id => { const x = exps.find(e => String(e.id) === String(id)); if (!x) return; Sound.open(); go('gdplay', { kind: 'exp', place: x, name: x.name, id: x.id }); };
  function importGdx() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.gdx,.gdplace,.json';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      if (f.size > 4e6) { toast('Too big', 'That experience is over 4 MB.', 'info'); return; }
      f.text().then(t => {
        let x; try { x = JSON.parse(t); } catch (e) { x = null; }
        if (!x || x.format !== 'gdplace' || !x.tree) { toast("That isn't a Game District experience", 'Export it from Game District Builder as a .gdx file.', 'info'); return; }
        x.id = x.id || 'web-' + Date.now(); x.updated = Date.now();
        const list = webExps().filter(e => e.id !== x.id); list.unshift(x);
        try { localStorage.setItem('gs1.gd.exps', JSON.stringify(list.slice(0, 20))); } catch (e) { toast('No room left', 'Remove an old experience first.', 'info'); return; }
        loadExps(); show('home'); toast('Experience added', `${x.name || 'Your experience'} is on your home page.`, 'check');
      });
    };
    inp.click();
  }
  function createInfo() {
    const desk = !!(window.gs && window.gs.gd);
    dialog('Game District Builder', `Make your own games with Game District Builder, a separate app: build with parts, write Lua scripts (most Roblox-style scripts work), import models and images, test, then Publish. ${desk ? 'Published games show up here automatically.' : 'On the web, export your game as a .gdx file and add it here.'}`,
      [[desk ? 'Open the Game District folder' : 'Add a .gdx file', () => { closeOverlay(); if (desk) window.gs.gd.openFolder(); else importGdx(); }], desk ? ['Add a .gdx file', () => { closeOverlay(); importGdx(); }] : ['Close', () => closeOverlay()], ...(desk ? [['Close', () => closeOverlay()]] : [])]);
  }
  const PAGES = {
    home() {
      const fr = friends(), y = GDAcc.age(acct);
      return `<div class="gd-hello focusable" data-p="avatar">${GDA.img(cfg(), 'head', 'hello')}<div><h1>${esc(acct.username)}</h1><span>@${esc(acct.username.toLowerCase())}${y != null ? ' · ' + ageLabel(acct) : ''}</span></div></div>
        <section class="gd-sec"><h2 class="focusable gd-h" data-p="friends">Friends (${fr.length})${gi('chev')}</h2>
          <div class="gd-friends">
            <div class="gd-friend focusable" data-go-friends><div class="gd-fav add">${gi('addfriend')}</div><span>Add Friends</span></div>
            ${fr.map(f => `<div class="gd-friend focusable" data-friend="${f.id}"><div class="gd-fav">${faceOf(f)}</div><span>${esc((GDAcc.forUser(f) || {}).username || f.name)}</span></div>`).join('')}
            ${fr.length ? '' : '<div class="gd-friends-msg">Add friends on GameSphere and they\'ll show up here, ready to play together.</div>'}
          </div></section>
        ${section('Recommended For You', `<div class="gd-exps">
            ${obbyCard()}
            <div class="gd-world focusable" data-act="play"><div class="gd-world-art">${GDA.img(cfg(), 'body', 'world')}<div class="gd-world-grid"></div></div><div class="gd-world-info"><h3>Test World</h3><p>Try out your avatar and the controls. Run, jump, climb and bounce.</p><span class="gd-pill">${gi('play')} Play</span></div></div>
            ${exps.map(expCard).join('')}
            <div class="gd-world gd-make focusable" data-act="create"><div class="gd-world-art"><img src="assets/district/logo.png" alt=""><b>Builder</b></div><div class="gd-world-info"><h3>Make your own</h3><p>Build games in Game District Builder and publish them here.</p><span class="gd-pill">${gi('code')} Create</span></div></div>
          </div>`, false)}
        ${section('Continue', obbyStarted() ? `<div class="gd-exps">${obbyCard()}</div>` : emptyRow(6, 'Experiences you play will show up here.'))}`;
    },
    charts() {
      return `<h1 class="gd-title">Charts</h1>
        <div class="gd-chips"><div class="gd-chip focusable" data-act="chip">${IS_TOUCH ? 'Mobile' : 'Computer'} ▾</div><div class="gd-chip focusable" data-act="chip">Australia ▾</div></div>
        ${['Top Trending', 'Up-and-Coming', 'Top Playing Now', 'Fun with Friends', 'Top Revisited'].map(t => section(t, emptyRow(7, 'No experiences yet'))).join('')}`;
    },
    avatar() {
      const since = new Date(acct.created).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      return `<div class="gd-editor">
        <div class="gd-ed-stage"><canvas class="gd-ed-cv"></canvas>
          <div class="gd-ed-who"><b>${esc(acct.username)}</b><span>${ageLabel(acct) ? ageLabel(acct) + ' · ' : ''}Joined ${esc(since)}</span></div>
          <div class="gd-ed-tools"><div class="gd-ib focusable" data-ed="rotl" title="Turn left">${gi('rotl')}</div><div class="gd-ib focusable" data-ed="rotr" title="Turn right">${gi('rotr')}</div><div class="gd-ib focusable" data-ed="random" title="Random look">${gi('dice')}</div><div class="gd-btn primary focusable" data-ed="play">${gi('play')} Try it out</div></div>
        </div>
        <div class="gd-ed-panel">
          <div class="gd-ed-tabs">${TABS.map(([k, l]) => `<div class="gd-ed-tab focusable ${gdState.edTab === k ? 'on' : ''}" data-tab="${k}">${l}</div>`).join('')}</div>
          <div class="gd-ed-body"></div>
        </div></div>`;
    },
    chat() {
      const fr = friends(), kid = (GDAcc.age(acct) || 99) < 13;
      return `<h1 class="gd-title">Chat</h1>
        <div class="gd-chat"><div class="gd-chat-list">${fr.length ? fr.map(f => `<div class="gd-chat-item focusable" data-act="chat"><div class="gd-fav sm">${faceOf(f)}</div><span>${esc(f.name)}</span></div>`).join('') : '<div class="gd-dim pad">No friends to chat with yet.</div>'}</div>
          <div class="gd-chat-empty">${gi('chat')}<h3>${kid ? 'Chat is off for accounts under 13' : 'Chat is coming soon'}</h3><p>${kid ? 'You can still play with your friends.' : "Soon you'll be able to message your GameSphere friends right here."}</p></div></div>`;
    },
    friends() {
      const fr = friends(), req = (user.requests || []).length;
      return `<h1 class="gd-title">Friends</h1>
        <div class="gd-list">${fr.length ? fr.map(f => `<div class="gd-li"><div class="gd-fav sm">${faceOf(f)}</div><div><b>${esc((GDAcc.forUser(f) || {}).username || f.name)}</b><span>${GDAcc.forUser(f) ? 'On Game District' : 'Not on Game District yet'}</span></div></div>`).join('') : '<div class="gd-dim pad">You don\'t have any friends on GameSphere yet.</div>'}</div>
        <div class="gd-btn primary focusable" data-go-friends>${gi('addfriend')} ${req ? `Friend requests (${req})` : 'Add friends on GameSphere'}</div>`;
    },
    more() {
      const tiles = [['bag', 'Marketplace'], ['profile', 'Avatar', 'avatar'], ['friends', 'Friends', 'friends'], ['communities', 'Communities'], ['inventory', 'Inventory'],
        ['messages', 'Messages', 'chat'], ['code', 'Create', '@create'], ['pad', 'Controls', '@controls'], ['learn', 'Learn'], ['gift', 'Gift Cards'],
        ['cart', 'Official Store'], ['gear', 'Settings', '@settings'], ['info', 'About', '@about'], ['shield', 'Help & Safety'], ['play', 'Test World', '@play']];
      return `<h1 class="gd-title">More</h1><div class="gd-more">${tiles.map(([i, l, to]) => `<div class="gd-mtile focusable" ${to ? `data-to="${to}"` : `data-soon="${l}"`}>${gi(i)}<span>${l}</span>${l === 'Friends' && (user.requests || []).length ? `<i class="gd-dot">${user.requests.length}</i>` : ''}</div>`).join('')}</div>
        <div class="gd-more-btns"><div class="gd-btn wide focusable" data-act="logout">${gi('logout')} Log Out of ${esc(acct.username)}</div><div class="gd-btn wide focusable" data-act="switch">Switch GameSphere User</div><div class="gd-btn wide focusable" data-act="exit">Exit to GameSphere</div></div>
        <div class="gd-foot">Game District by Aura · Version 0.3</div>`;
    },
    search() {
      return `<h1 class="gd-title">Search</h1><div class="gd-searchpage"><div><div class="gd-sbox">${gi('search')}<span class="gq"></span></div>${keyboardHtml()}</div>
        <div class="gd-sres"></div></div>`;
    }
  };

  /* ---------- avatar editor ---------- */
  function edBody() {
    const c = cfg(), t = gdState.edTab, body = $('.gd-ed-body', main);
    if (!body) return;
    const items = { body: [GDA.BODIES, 'body', 'body'], legs: [GDA.LEGS || [], 'legs', 'body'], face: [GDA.FACES, 'face', 'head'], hair: [GDA.HAIRS, 'hair', 'head'], shirt: [GDA.SHIRTS, 'shirt', 'torso'], pants: [GDA.PANTS, 'pants', 'body'], acc: [[], 'acc', 'body'] }[t];
    const sw = (title, key, list) => `<div class="gd-ed-sw"><h4>${title}</h4><div class="gd-swatches">${list.map(col => `<div class="gd-swatch focusable ${c[key] === col ? 'on' : ''}" data-key="${key}" data-col="${col}" style="--sw:${col}"></div>`).join('')}</div></div>`;
    const colors = {
      body: sw('Skin tone', 'skin', GDA.SKINS), face: '', hair: sw(c.hair === 'cap' ? 'Cap colour' : 'Hair colour', 'hairColor', GDA.HAIRC),
      shirt: sw('Main colour', 'shirtColor', GDA.CLOTH) + sw(c.shirt === 'jacket' ? 'Shirt underneath' : 'Detail colour', 'accent', GDA.CLOTH),
      pants: sw(/skirt|tutu|kilt|pleated/.test(c.pants) ? 'Skirt colour' : 'Pants colour', 'pantsColor', GDA.CLOTH) + sw('Pattern colour', 'accent', GDA.CLOTH) + sw('Shoes', 'shoes', ['#f8fafc', '#94a3b8', '#0b0f19', '#ef4444', '#2563eb', '#16a34a', '#92400e', '#f59e0b']),
      legs: sw('Pants colour', 'pantsColor', GDA.CLOTH) + sw('Shoes', 'shoes', ['#f8fafc', '#94a3b8', '#0b0f19', '#ef4444', '#2563eb', '#16a34a', '#92400e', '#f59e0b']),
      acc: sw('Accessory colour', 'accent', GDA.CLOTH)
    }[t];
    const tile = (key, val, on, cfgFor, frame, name) => `<div class="gd-item focusable ${on ? 'on' : ''}" data-key="${key}" data-val="${val}">${GDA.img(cfgFor, frame)}<span>${esc(name)}</span></div>`;
    if (t === 'acc') {
      const acc = c.acc || {};
      body.innerHTML = (GDA.SLOTS || []).map(([slot, label]) => {
        const list = (GDA.ACC || []).filter(x => x.slot === slot), frame = slot === 'hat' || slot === 'face' ? 'head' : 'torso';
        return `<div class="gd-ed-sw"><h4>${label}</h4></div><div class="gd-ed-items">${tile('acc', slot + ':', !acc[slot], Object.assign({}, c, { acc: Object.assign({}, acc, { [slot]: '' }) }), frame, 'None')}${list.map(it => tile('acc', slot + ':' + it.id, acc[slot] === it.id, Object.assign({}, c, { acc: Object.assign({}, acc, { [slot]: it.id }) }), frame, it.name)).join('')}</div>`;
      }).join('') + colors;
    } else
    body.innerHTML = `<div class="gd-ed-items">${items[0].map(it => tile(items[1], it.id, c[items[1]] === it.id, Object.assign({}, c, { [items[1]]: it.id }), items[2], it.name)).join('')}</div>${t === 'body' ? '' : ''}${colors}`;
    GDA.hydrate(body);
    $$('[data-val], [data-col]', body).forEach(x => x.addEventListener('click', () => {
      const k = x.dataset.key, v = x.dataset.val || x.dataset.col;
      if (k === 'acc') {
        const [slot, id] = v.split(':'), acc = Object.assign({}, c.acc || {});
        if ((acc[slot] || '') === id) return;
        if (id) acc[slot] = id; else delete acc[slot];
        acct.avatar = Object.assign(cfg(), { acc });
      } else {
        if (c[k] === v) return;
        acct.avatar = Object.assign(cfg(), { [k]: v });
      }
      GDAcc.update(acct); Sound.select();
      if (view) view.set(acct.avatar);
      const sel = x.dataset.val ? `[data-val="${v}"]` : `[data-col="${v}"][data-key="${k}"]`;
      edBody(); refreshFaces();
      const f = $(sel, body); if (f) { focused = null; setFocus(f, true); }
    }));
  }
  function refreshFaces() {
    $$('.gd-nav[data-p="avatar"] img, .gd-user img', el).forEach(im => { im.outerHTML = GDA.img(cfg(), 'head', im.closest('.gd-user') ? 'chip' : 'nav'); });
    GDA.hydrate(el);
  }
  function edSetup() {
    const cv = $('.gd-ed-cv', main);
    if (GDA.View) view = new GDA.View(cv, cfg(), { yaw: 0.45, frame: 'full' });
    $$('[data-tab]', main).forEach(t => t.addEventListener('click', () => edTab(t.dataset.tab)));
    $$('[data-ed]', main).forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.ed;
      if (a === 'rotl' && view) view.spin(-0.09);
      if (a === 'rotr' && view) view.spin(0.09);
      if (a === 'random') { acct.avatar = GDA.random(); GDAcc.update(acct); if (view) view.set(acct.avatar); edBody(); refreshFaces(); Sound.success(); }
      if (a === 'play') doAct('play');
    }));
    edBody();
  }
  function edTab(k) {
    gdState.edTab = k; Sound.move();
    $$('[data-tab]', main).forEach(t => t.classList.toggle('on', t.dataset.tab === k));
    edBody();
  }

  const drawSearch = () => {
    const q = gdState.q;
    $('.gq', main).innerHTML = q ? esc(q) + '<span class="caret"></span>' : '<span class="ph">Search experiences and people</span>';
    const all = [{ id: '@obby', name: 'Game District Obby', creator: 'Game District' }, { id: '@test', name: 'Test World', creator: 'Game District' }, ...exps];
    const hits = q ? all.filter(x => (String(x.name || '') + ' ' + String(x.creator || '')).toLowerCase().includes(q)) : all;
    const res = $('.gd-sres', main);
    res.innerHTML = hits.length ? `<h3>${q ? `Results for "${esc(q)}"` : 'All experiences'}</h3><div class="gd-slist">${hits.map(x => `<div class="gd-li focusable" data-sx="${esc(x.id)}"><img src="assets/district/logo.png" alt=""><div><b>${esc(x.name || 'Untitled')}</b><span>by ${esc(x.creator || 'someone')}</span></div></div>`).join('')}</div>` : `<h3>No results for "${esc(q)}"</h3><p>Try another word.</p>`;
    $$('[data-sx]', res).forEach(x => x.addEventListener('click', () => { const id = x.dataset.sx; if (id === '@obby') doAct('obby'); else if (id === '@test') doAct('play'); else playExp(id); }));
  };
  const show = (p, keepFocus) => {
    killView();
    gdState.page = p;
    $$('.gd-nav', el).forEach(n => n.classList.toggle('on', n.dataset.p === (p === 'friends' ? 'more' : p === 'search' ? 'home' : p)));
    main.innerHTML = `<div class="gd-page gd-p-${p}">${PAGES[p]()}</div>`;
    main.scrollTop = 0;
    GDA.hydrate(main);
    $$('[data-p]', main).forEach(x => x.addEventListener('click', () => { Sound.open(); show(x.dataset.p); }));
    $$('[data-go-friends]', main).forEach(x => x.addEventListener('click', () => { Sound.open(); go('friends', { from: { name: 'district' } }); }));
    $$('[data-friend]', main).forEach(x => x.addEventListener('click', () => { Sound.open(); show('friends'); }));
    $$('[data-soon]', main).forEach(x => x.addEventListener('click', () => soon(x.dataset.soon)));
    $$('[data-to]', main).forEach(x => x.addEventListener('click', () => {
      const t = x.dataset.to; Sound.open();
      if (t === '@settings') go('settings');
      else if (t === '@controls') controlsHelp();
      else if (t === '@play') doAct('play');
      else if (t === '@create') createInfo();
      else if (t === '@about') dialog('Game District', 'Game District by Aura, version 0.3. Our own world of games, only on GameSphere. Play the Game District Obby, or build your own games in Game District Builder.', [['OK', () => closeOverlay()]]);
      else show(t);
    }));
    $$('.gd-page [data-act]', main).forEach(x => x.addEventListener('click', () => doAct(x.dataset.act)));
    $$('[data-exp]', main).forEach(x => x.addEventListener('click', () => playExp(x.dataset.exp)));
    if (p === 'search') { bindKeyboard(main, ch => { if (gdState.q.length < 30) { gdState.q += ch.toLowerCase(); drawSearch(); } }, () => { gdState.q = gdState.q.slice(0, -1); drawSearch(); }, () => { gdState.q = ''; drawSearch(); }, () => show('home')); drawSearch(); }
    if (p === 'avatar') edSetup();
    if (!keepFocus) { focused = null; setFocus((p === 'avatar' && $('.gd-item.on', main)) || $('.focusable', main) || $(`.gd-nav[data-p="${p}"]`, el), true); }
  };
  const exit = () => { Sound.back(); go('home'); };
  const doAct = a => {
    if (a === 'exit') exit();
    else if (a === 'switch') logout();
    else if (a === 'logout') dialog('Log out of Game District?', `You'll need your password to log back in to ${acct.username}.`, [['Log Out', () => { closeOverlay(true); GDAcc.logout(); acct = null; killView(); showAuth('login'); }], ['Cancel', () => closeOverlay()]]);
    else if (a === 'settings') { Sound.open(); go('settings'); }
    else if (a === 'bell') toast('No notifications', "You're all caught up.", 'info', 2500);
    else if (a === 'play') { Sound.open(); go('gdplay', { kind: 'test' }); }
    else if (a === 'obby') { Sound.open(); go('gdplay', { kind: 'obby' }); }
    else if (a === 'create') { Sound.open(); createInfo(); }
    else if (a === 'chat') soon('Chat');
    else if (a === 'chip') soon('Filters');
  };

  loadExps();
  if (acct && window.gs && window.gs.gd) window.gs.gd.profile({ username: acct.username, avatar: acct.avatar });
  if (acct) { chrome(); show(gdState.page, true); }
  else showAuth(GDAcc.all().some(a => a.owner === user.id) ? 'login' : 'signup');

  return {
    initialFocus: () => authMode ? $('.gd-sel, .gd-qacct, .gd-field', authHost) : (gdState.page === 'avatar' && $('.gd-item.on', main)) || $(`.gd-nav[data-p="${gdState.page}"]`, el),
    back() { if (authMode) exit(); else if (gdState.page !== 'home') show('home'); else exit(); },
    handle(a) {
      if (!authMode && gdState.page === 'avatar' && (a === 'l1' || a === 'r1')) { const i = TABS.findIndex(t => t[0] === gdState.edTab); edTab(TABS[(i + (a === 'r1' ? 1 : TABS.length - 1)) % TABS.length][0]); return true; }
      if (!authMode && gdState.page === 'avatar' && (a === 'l2' || a === 'r2') && view) { view.spin(a === 'l2' ? -0.09 : 0.09); return true; }
      return false;
    },
    onKey(e) {
      if (authMode || gdState.page !== 'search') return false;
      if (e.key === 'Backspace') { if (!gdState.q) return false; gdState.q = gdState.q.slice(0, -1); drawSearch(); return true; }
      if (e.key.length === 1 && /[\w .\-']/.test(e.key) && !e.ctrlKey) { if (gdState.q.length < 30) { gdState.q += e.key.toLowerCase(); drawSearch(); } return true; }
      return false;
    },
    cleanup() { killView(); }
  };
};

function controlsHelp() {
  const ov = openOverlay('dialog', `<div class="dialog gd-controls"><h2>Game District controls</h2>
    <div class="gd-ctl-cols">
      <div><h3>Keyboard &amp; mouse</h3><ul><li><b>W A S D</b> / arrows<span>Move</span></li><li><b>Space</b><span>Jump</span></li><li><b>Shift</b><span>Run</span></li><li><b>Drag mouse</b><span>Turn camera</span></li><li><b>Mouse wheel</b><span>Zoom</span></li><li><b>Esc</b><span>Menu</span></li></ul></div>
      <div><h3>Controller</h3><ul><li><b>Left stick</b><span>Move (push all the way to run)</span></li><li><b>Right stick</b><span>Turn camera</span></li><li><b>${G.x}</b><span>Jump</span></li><li><b>L2 / R2</b><span>Zoom out / in</span></li><li><b>${W('OPTIONS')}</b><span>Menu</span></li></ul></div>
      <div><h3>Touch</h3><ul><li><b>Left thumb</b><span>Joystick to move</span></li><li><b>Right side</b><span>Drag to turn camera</span></li><li><b>Jump button</b><span>Jump</span></li><li><b>☰</b><span>Menu</span></li></ul></div>
    </div><div class="actions"><div class="btn primary focusable" data-b="0">Got it</div></div></div>`);
  $('[data-b]', ov).addEventListener('click', () => closeOverlay());
}
