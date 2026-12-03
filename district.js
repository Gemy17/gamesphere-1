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
const gdState = { page: 'home', q: '' };

Screens.district = (el) => {
  gdState.page = 'home';
  el.innerHTML = `<div class="gd">
    <div class="gd-splash"><div class="gd-splash-in"><img class="gd-splash-logo" src="assets/district/logo.png" alt=""><img class="gd-splash-word" src="assets/district/wordmark.png" alt=""></div><div class="gd-load"><i></i></div></div>
    <aside class="gd-side">
      ${[['home', 'Home'], ['charts', 'Charts'], ['avatar', 'Avatar'], ['chat', 'Chat'], ['more', 'More']].map(([k, l]) => `<div class="gd-nav focusable" data-p="${k}">${k === 'avatar' ? avatarHtml(user.avatar, 'tiny') : gi(k)}<span>${l}</span></div>`).join('')}
      <div class="gd-side-logo"><img src="assets/district/logo.png" alt=""></div>
    </aside>
    <header class="gd-top">
      <img class="gd-top-word" src="assets/district/wordmark-dark.png" alt="Game District">
      <div class="gd-search focusable" data-p="search">${gi('search')}<span>Search</span></div>
      <div class="gd-right">
        <div class="gd-user focusable" data-p="avatar">${avatarHtml(user.avatar, 'tiny')}<span>${esc(user.name)}</span></div>
        <div class="gd-ic focusable" data-act="settings" title="Settings">${gi('gear')}</div>
        <div class="gd-ic focusable" data-act="bell" title="Notifications">${gi('bell')}</div>
      </div>
    </header>
    <main class="gd-main scroller"></main>
  </div>
  <div class="hints gd-hints"><span>${G.x} Select</span><span>${G.o} Back</span><span>${W('HOME')} GameSphere</span></div>`;
  const main = $('.gd-main', el);
  // the splash only plays the first time you open Game District
  if (gdState.warm) $('.gd', el).classList.add('ready', 'warm');
  else { Sound.start(); setTimeout(() => { $('.gd', el).classList.add('ready'); }, 1900); }
  gdState.warm = true;

  const soon = what => toast(what, 'Coming soon to Game District.', 'info', 2600);
  const friends = () => (user.friends || []).map(id => DB.users().find(u => u.id === id)).filter(Boolean);
  const skel = n => Array.from({ length: n }, () => '<div class="gd-card skel"><div class="gd-thumb"></div><div class="gd-l1"></div><div class="gd-l2"></div></div>').join('');
  const section = (title, body, arrow = true) => `<section class="gd-sec"><h2>${esc(title)}${arrow ? gi('chev') : ''}</h2>${body}</section>`;
  const emptyRow = (n, text) => `<div class="gd-row">${skel(n)}<div class="gd-row-msg">${esc(text)}</div></div>`;

  const PAGES = {
    home() {
      const fr = friends();
      return `<section class="gd-sec"><h2 class="focusable gd-h" data-p="friends">Friends (${fr.length})${gi('chev')}</h2>
          <div class="gd-friends">
            <div class="gd-friend focusable" data-go-friends><div class="gd-fav add">${gi('addfriend')}</div><span>Add Friends</span></div>
            ${fr.map(f => `<div class="gd-friend focusable" data-friend="${f.id}">${avatarHtml(f.avatar)}<span>${esc(f.name)}</span></div>`).join('')}
            ${fr.length ? '' : '<div class="gd-friends-msg">Add friends on GameSphere and they\'ll show up here, ready to play together.</div>'}
          </div></section>
        ${section('Recommended For You', `<div class="gd-empty focusable" data-act="create">
            <img src="assets/district/logo.png" alt=""><div><h3>No experiences yet</h3>
            <p>Game District just opened its doors. The first experiences are being built right now and will show up here as soon as they're ready.</p>
            <span class="gd-pill">0 experiences</span></div></div>`, false)}
        ${section('Continue', emptyRow(6, 'Experiences you play will show up here.'))}
        ${section('Recommended For You', emptyRow(6, 'Nothing here yet'))}`;
    },
    charts() {
      return `<h1 class="gd-title">Charts</h1>
        <div class="gd-chips"><div class="gd-chip focusable" data-act="chip">${IS_TOUCH ? 'Mobile' : 'Computer'} ▾</div><div class="gd-chip focusable" data-act="chip">Australia ▾</div></div>
        ${['Top Trending', 'Up-and-Coming', 'Top Playing Now', 'Fun with Friends', 'Top Revisited'].map(t => section(t, emptyRow(7, 'No experiences yet'))).join('')}`;
    },
    avatar() {
      const since = user.created ? new Date(user.created).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '';
      return `<h1 class="gd-title">Avatar</h1>
        <div class="gd-profile">
          <div class="gd-stage">${avatarHtml(user.avatar, 'huge')}</div>
          <div class="gd-pinfo"><h2>${esc(user.name)}</h2><div class="gd-handle">@${esc(user.name.toLowerCase().replace(/[^a-z0-9]+/g, ''))}</div>
            <div class="gd-stats"><div><b>${friends().length}</b><span>Friends</span></div><div><b>0</b><span>Experiences</span></div><div><b>0</b><span>Creations</span></div></div>
            ${since ? `<div class="gd-dim">GameSphere player since ${esc(since)}</div>` : ''}
            <div class="gd-note">${gi('avatar')}<div><b>Avatar editor coming soon</b><span>For now you play Game District as your GameSphere user.</span></div></div>
          </div></div>`;
    },
    chat() {
      const fr = friends();
      return `<h1 class="gd-title">Chat</h1>
        <div class="gd-chat"><div class="gd-chat-list">${fr.length ? fr.map(f => `<div class="gd-chat-item focusable" data-act="chat">${avatarHtml(f.avatar, 'tiny')}<span>${esc(f.name)}</span></div>`).join('') : '<div class="gd-dim pad">No friends to chat with yet.</div>'}</div>
          <div class="gd-chat-empty">${gi('chat')}<h3>Chat is coming soon</h3><p>Soon you'll be able to message your GameSphere friends right here.</p></div></div>`;
    },
    friends() {
      const fr = friends(), req = (user.requests || []).length;
      return `<h1 class="gd-title">Friends</h1>
        <div class="gd-list">${fr.length ? fr.map(f => `<div class="gd-li">${avatarHtml(f.avatar, 'small')}<div><b>${esc(f.name)}</b><span>Offline</span></div></div>`).join('') : '<div class="gd-dim pad">You don\'t have any friends on GameSphere yet.</div>'}</div>
        <div class="gd-btn primary focusable" data-go-friends>${gi('addfriend')} ${req ? `Friend requests (${req})` : 'Add friends on GameSphere'}</div>`;
    },
    more() {
      const tiles = [['bag', 'Marketplace'], ['profile', 'Profile', 'avatar'], ['friends', 'Friends', 'friends'], ['communities', 'Communities'], ['inventory', 'Inventory'],
        ['messages', 'Messages', 'chat'], ['code', 'Create'], ['pen', 'Newsroom'], ['learn', 'Learn'], ['gift', 'Gift Cards'],
        ['cart', 'Official Store'], ['gear', 'Settings', '@settings'], ['info', 'About', '@about'], ['shield', 'Help & Safety'], ['signin', 'Quick Sign-in']];
      return `<h1 class="gd-title">More</h1><div class="gd-more">${tiles.map(([i, l, to]) => `<div class="gd-mtile focusable" ${to ? `data-to="${to}"` : `data-soon="${l}"`}>${gi(i)}<span>${l}</span>${l === 'Friends' && (user.requests || []).length ? `<i class="gd-dot">${user.requests.length}</i>` : ''}</div>`).join('')}</div>
        <div class="gd-more-btns"><div class="gd-btn wide focusable" data-act="switch">Switch User</div><div class="gd-btn wide focusable" data-act="exit">Exit to GameSphere</div></div>
        <div class="gd-foot">Game District by Aura · Version 0.1 (preview)</div>`;
    },
    search() {
      return `<h1 class="gd-title">Search</h1><div class="gd-searchpage"><div><div class="gd-sbox">${gi('search')}<span class="gq"></span></div>${keyboardHtml()}</div>
        <div class="gd-sres"></div></div>`;
    }
  };
  const drawSearch = () => {
    const q = gdState.q;
    $('.gq', main).innerHTML = q ? esc(q) + '<span class="caret"></span>' : '<span class="ph">Search experiences and people</span>';
    $('.gd-sres', main).innerHTML = q ? `<h3>No results for "${esc(q)}"</h3><p>There are no experiences in Game District yet.</p>` : '<h3>Find experiences</h3><p>Search will find games here once the first ones are out.</p>';
  };
  const show = (p, keepFocus) => {
    gdState.page = p;
    $$('.gd-nav', el).forEach(n => n.classList.toggle('on', n.dataset.p === (p === 'friends' ? 'more' : p === 'search' ? 'home' : p)));
    main.innerHTML = `<div class="gd-page">${PAGES[p]()}</div>`;
    main.scrollTop = 0;
    // wiring
    $$('[data-p]', main).forEach(x => x.addEventListener('click', () => { Sound.open(); show(x.dataset.p); }));
    $$('[data-go-friends]', main).forEach(x => x.addEventListener('click', () => { Sound.open(); go('friends', { from: { name: 'district' } }); }));
    $$('[data-friend]', main).forEach(x => x.addEventListener('click', () => { Sound.open(); show('friends'); }));
    $$('[data-soon]', main).forEach(x => x.addEventListener('click', () => soon(x.dataset.soon)));
    $$('[data-to]', main).forEach(x => x.addEventListener('click', () => { const t = x.dataset.to; Sound.open(); if (t === '@settings') go('settings'); else if (t === '@about') dialog('Game District', 'Game District by Aura, version 0.1 (preview). Our own world of games, only on GameSphere. Experiences and building your own games are coming soon.', [['OK', () => closeOverlay()]]); else show(t); }));
    $$('[data-act]', main).forEach(x => x.addEventListener('click', () => doAct(x.dataset.act)));
    if (p === 'search') { bindKeyboard(main, ch => { if (gdState.q.length < 30) { gdState.q += ch.toLowerCase(); drawSearch(); } }, () => { gdState.q = gdState.q.slice(0, -1); drawSearch(); }, () => { gdState.q = ''; drawSearch(); }, () => show('home')); drawSearch(); }
    if (!keepFocus) { focused = null; setFocus($('.focusable', main) || $(`.gd-nav[data-p="${p}"]`, el), true); }
  };
  const exit = () => { Sound.back(); go('home'); };
  const doAct = a => {
    if (a === 'exit') exit();
    else if (a === 'switch') logout();
    else if (a === 'settings') { Sound.open(); go('settings'); }
    else if (a === 'bell') toast('No notifications', "You're all caught up.", 'info', 2500);
    else if (a === 'create') soon('Create');
    else if (a === 'chat') soon('Chat');
    else if (a === 'chip') soon('Filters');
  };
  $$('.gd-nav, .gd-search, .gd-user', el).forEach(n => n.addEventListener('click', () => { Sound.open(); show(n.dataset.p); }));
  $$('.gd-top [data-act]', el).forEach(n => n.addEventListener('click', () => doAct(n.dataset.act)));
  show('home', true);
  return {
    initialFocus: () => $('.gd-nav[data-p="home"]', el),
    back() { if (gdState.page !== 'home') show('home'); else exit(); },
    onKey(e) {
      if (gdState.page !== 'search') return false;
      if (e.key === 'Backspace') { if (!gdState.q) return false; gdState.q = gdState.q.slice(0, -1); drawSearch(); return true; }
      if (e.key.length === 1 && /[\w .\-']/.test(e.key) && !e.ctrlKey) { if (gdState.q.length < 30) { gdState.q += e.key.toLowerCase(); drawSearch(); } return true; }
      return false;
    }
  };
};
