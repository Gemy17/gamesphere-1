'use strict';
// GameSphere 1 - real games through Steam: Sphere Store, game pages, Library, launching.

/* ---------------- data layer ---------------- */
const Games = (() => {
  const api = window.gs && window.gs.steam;
  const byId = new Map(CATALOG.map(g => [g.id, g]));
  const extra = new Map();   // details for games not in the catalog
  const artFor = new Map();  // fetched art for installed non-catalog games
  const prices = {};
  const inst = new Map();
  let owned = new Set(), st = { found: !api ? null : false, installed: [], owned: [], running: 0, drives: {} };
  const listeners = new Set();

  function apply(s) {
    if (!s) return;
    st = s; inst.clear();
    for (const g of s.installed || []) inst.set(g.id, g);
    owned = new Set(s.owned || []);
    const needArt = [...inst.keys()].filter(id => !byId.has(id) && !artFor.has(id));
    if (needArt.length && api) api.assets(needArt).then(a => { for (const id in a) artFor.set(+id, a[id]); emit(); });
    emit();
  }
  let emitT = null;
  function emit() { clearTimeout(emitT); emitT = setTimeout(() => listeners.forEach(f => { try { f(st); } catch (e) { console.error(e); } }), 30); }
  if (api) { api.status().then(apply); api.onChange(apply); }

  const plain = (id, f) => `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/${f}`;
  function info(id) {
    id = +id;
    const base = byId.get(id) || extra.get(id);
    const i = inst.get(id);
    const g = base ? Object.assign({}, base) : { id, name: i ? i.name : 'Game ' + id, genres: [], desc: '', dev: '', date: '' };
    const a = artFor.get(id) || {};
    g.cap = g.cap || a.cap || plain(id, 'library_600x900.jpg');
    g.hero = g.hero || a.hero || plain(id, 'library_hero.jpg');
    g.header = g.header || a.header || plain(id, 'header.jpg');
    // newer games keep art in hashed folders and the plain logo link returns a blank placeholder
    g.logo = /\/apps\/\d+\/library_600x900\.jpg/.test(g.cap) ? plain(id, 'logo.png') : '';
    return g;
  }
  async function ensure(id) {
    id = +id;
    if (byId.has(id) || (extra.has(id) && !extra.get(id).partial) || !api) return info(id);
    const d = await api.details(id);
    if (d) extra.set(id, d);
    return info(id);
  }
  function state(id) {
    id = +id;
    if (st.running && st.running === id) return 'playing';
    const i = inst.get(id);
    if (i) return i.state === 'downloading' ? 'downloading' : 'installed';
    if (owned.has(id)) return 'owned';
    const g = byId.get(id) || extra.get(id) || {};
    if (g.soon) return 'soon';
    if (g.free) return 'free';
    return 'buy';
  }
  async function loadPrices(ids) {
    if (!api) return;
    const need = ids.filter(id => !(id in prices));
    if (!need.length) return;
    need.forEach(id => { prices[id] = undefined; });
    const p = await api.prices(need);
    Object.assign(prices, p); emit();
  }
  // owned games that aren't installed: catalog ones right away, others looked up in the background
  let ownedLookup = false;
  function ownedList() {
    const ids = [...owned].filter(id => !inst.has(id));
    if (api && !ownedLookup) {
      ownedLookup = true;
      (async () => {
        for (const id of ids.filter(id => !byId.has(id)).slice(0, 60)) {
          const d = await api.details(id);
          if (d) { extra.set(id, d); emit(); }
        }
      })();
    }
    return ids.filter(id => byId.has(id) || extra.has(id)).map(info).sort((a, b) => a.name.localeCompare(b.name));
  }
  return {
    get status() { return st; },
    get hasSteamApi() { return !!api; },
    info, ensure, state, loadPrices, ownedList,
    price: id => prices[id],
    inst: id => inst.get(+id),
    installed() {
      return [...inst.values()].map(i => Object.assign(info(i.id), { local: i }))
        .sort((a, b) => (b.local.lastPlayed || b.local.lastUpdated) - (a.local.lastPlayed || a.local.lastUpdated));
    },
    downloads() { return [...inst.values()].filter(i => i.state === 'downloading' || (i.state === 'updating' && i.progress > 0)).map(i => Object.assign(info(i.id), { local: i })); },
    catalog: () => CATALOG,
    async search(q) {
      q = q.trim().toLowerCase(); if (!q) return [];
      const norm = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '');
      const local = CATALOG.filter(g => norm(g.name).includes(norm(q))).map(g => g.id);
      let remote = [];
      if (api) { remote = (await api.search(q)).map(r => { if (!byId.has(r.id) && !extra.has(r.id)) extra.set(r.id, { id: r.id, name: r.name, genres: [], desc: '', partial: true }); return r.id; }); }
      return [...new Set([...local, ...remote])].slice(0, 30).map(info);
    },
    open(kind, id) {
      if (api) return api.open(kind, id);
      window.open(kind === 'getsteam' ? 'https://store.steampowered.com/about/' : `https://store.steampowered.com/app/${id}/`, '_blank');
    },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); }
  };
})();

// broken images fall back to the next picture, then to the game's name
document.addEventListener('error', e => {
  const img = e.target;
  if (!img || img.tagName !== 'IMG') return;
  if (img.dataset.fb) { const fb = img.dataset.fb; delete img.dataset.fb; img.src = fb; }
  else img.classList.add('broken');
}, true);

// when a game's logo image loads, hide the plain-text title next to it
document.addEventListener('load', e => {
  const img = e.target;
  if (img && img.tagName === 'IMG' && /\b(h-logo|gp-logo|llogo|flogo)\b/.test(img.className) && img.parentElement) img.parentElement.classList.add('has-logo');
}, true);

const gb = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB';
const artImg = (src, fb, cls = '') => !src ? '' : `<img class="${cls}" src="${esc(src)}" ${fb ? `data-fb="${esc(fb)}"` : ''} alt="" loading="lazy" draggable="false">`;

function badgeHtml(id) {
  const s = Games.state(id), i = Games.inst(id), p = Games.price(id);
  if (s === 'playing') return '<span class="badge play">● Playing</span>';
  if (s === 'installed') return `<span class="badge ok">${ic('check')} Installed</span>`;
  if (s === 'downloading') return `<span class="badge dl">${ic('download')} ${i ? i.progress : 0}%</span>`;
  if (s === 'owned') return '<span class="badge own">In your library</span>';
  if (s === 'soon') return '<span class="badge">Coming soon</span>';
  if (s === 'free') return '<span class="badge free">Free</span>';
  if (p) return p.discount ? `<span class="badge sale">-${p.discount}%</span> <span class="badge">${esc(p.final)}</span>` : `<span class="badge">${esc(p.final)}</span>`;
  return '';
}
function gameTile(g, key = '') {
  return `<div class="gtile focusable" data-game="${g.id}" data-key="${esc(key || 'g' + g.id)}">
    <div class="gart"><span class="gname">${esc(g.name)}</span>${artImg(g.cap, g.header)}</div>
    <div class="gtitle">${esc(g.name)}</div><div class="gbadge">${badgeHtml(g.id)}</div></div>`;
}
function bindGameTiles(root, from) {
  $$('[data-game]', root).forEach(t => {
    if (t._bound) return; t._bound = true;
    t.addEventListener('click', () => { Sound.open(); go('game', { id: +t.dataset.game, from }); });
  });
}
// main button for a game: Play / Download / Buy
function gamePrimary(id) {
  const s = Games.state(id), p = Games.price(id), g = Games.info(id);
  if (s === 'playing') return ['● Playing now', () => {}];
  if (s === 'installed') return ['▶  Play', () => go('launch', id)];
  if (s === 'downloading') return ['View download', () => Games.open('downloads', id)];
  if (s === 'owned' || s === 'free') return ['⬇  Download', () => { Lib.add('steam:' + id, true); Games.open('install', id); toast('Steam is opening', 'Choose where to install and press Install. Progress shows here.', 'download', 7000); }];
  if (s === 'soon') return ['Wishlist on Steam', () => Games.open('store', id)];
  return [`Buy on Steam${p ? ' · ' + p.final : ''}`, () => { Games.open('store', id); toast('Opening Steam', `Finish buying ${g.name} in Steam, then come back and press Download.`, 'store', 7000); }];
}
// "Console storage" card, like the PS5 home widget
function storageWidget(id) {
  const st = Games.status, games = Games.installed();
  const used = games.reduce((a, g) => a + (g.local.size || 0), 0);
  const one = id && Games.inst(id);
  const drives = Object.entries(st.drives || {});
  const d = one ? drives.find(([k]) => k === one.drive) || drives[0] : drives[0];
  if (!d) return `<div class="wcard"><div class="wt">${ic('library')} Console Storage</div><div class="dim">Steam not found on this PC</div></div>`;
  const [k, v] = d, pct = Math.round((1 - v.free / v.total) * 100);
  return `<div class="wcard"><div class="wt">${ic('library')} Console Storage</div>
    <div class="srow2"><span>Free space (${esc(k)})</span><b>${gb(v.free)}</b></div>
    <div class="sbar"><i style="width:${pct}%"></i></div>
    <div class="srow2 dim"><span>${one ? 'This game' : 'Games and apps'}</span><span>${gb(one ? one.size : used)}</span></div></div>`;
}
function refreshBadges(root) { $$('[data-game]', root).forEach(t => { const b = $('.gbadge', t); if (b) b.innerHTML = badgeHtml(+t.dataset.game); }); }
function focusKey(root, key) { const el = key && $(`[data-key="${CSS.escape(key)}"]`, root); return el || null; }

/* ---------------- Sphere Store ---------------- */
const storeState = { tab: 0, key: null, q: '' };
const FEATURED = [4080220, 2807960, 1285190, 3606480, 3472040, 1903340];

function storeRows() {
  const all = CATALOG.filter(g => !g.soon);
  const t = d => Date.parse(d) || 0;
  const genre = (...names) => all.filter(g => g.genres.some(x => names.includes(x)));
  const rows = [
    ['Popular right now', [...all].sort((a, b) => b.recs - a.recs).slice(0, 20)],
    ['New releases', [...all].sort((a, b) => t(b.date) - t(a.date)).slice(0, 20)],
    ['Free to play', all.filter(g => g.free)],
    ['Top rated', all.filter(g => g.score).sort((a, b) => b.score - a.score).slice(0, 20)],
    ['Sports & Racing', genre('Sports', 'Racing')],
    ['Action', genre('Action').slice(0, 24)],
    ['Adventure', genre('Adventure').slice(0, 24)],
    ['RPG', genre('RPG')],
    ['Strategy & Simulation', genre('Strategy', 'Simulation').slice(0, 24)],
    ['Indie favourites', genre('Indie').slice(0, 24)],
    ['Coming soon', CATALOG.filter(g => g.soon)]
  ];
  return rows.filter(r => r[1].length >= 3);
}

Screens.store = (el) => {
  const tabs = ['Discover', 'Browse All', IS_IOS ? 'App Store' : 'Microsoft Store', 'Search'];
  el.innerHTML = `<div class="page store">
    <div class="page-head"><div class="pi" style="--tg:linear-gradient(135deg,#3b82ff,#0b2a8a)">${ic('store')}</div><h1>Sphere Store</h1>
      <div class="right">${Games.status.found === false ? '<span class="warn">Steam not found on this PC</span>' : '<span class="via">Powered by Steam</span>'}${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div></div>
    <div class="subtabs">${tabs.map((t, i) => `<div class="subtab focusable" data-st="${i}" data-key="tab${i}">${t}</div>`).join('')}</div>
    <div class="scroller store-body"></div></div>
    <div class="hints"><span>${W('L1')}${W('R1')} Switch tabs</span><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
  const body = $('.store-body', el);
  setHeroBg(['#1d4fd8', '#06123a']);
  let featIdx = 0, featTimer = null, searchLater = null;
  const renderFeature = () => {
    const f = $('.feature', body); if (!f) return;
    const g = Games.info(FEATURED[featIdx % FEATURED.length]);
    f.dataset.game = g.id;
    f.innerHTML = `${artImg(g.hero, g.header, 'fbg')}<div class="fshade"></div>
      <div class="fcontent"><div class="kicker">Featured</div>
      <div class="ftitle">${artImg(g.logo, '', 'flogo')}<span>${esc(g.name)}</span></div>
      <p>${esc(g.desc.slice(0, 160))}${g.desc.length > 160 ? '…' : ''}</p><div class="gbadge">${badgeHtml(g.id)}</div></div>
      <div class="fdots">${FEATURED.map((_, i) => `<i class="${i === featIdx % FEATURED.length ? 'on' : ''}"></i>`).join('')}</div>`;
  };
  const render = () => {
    clearInterval(featTimer); searchLater = null;
    $$('.subtab', el).forEach(s => s.classList.toggle('on', +s.dataset.st === storeState.tab));
    if (storeState.tab === 0) {
      const rowsHtml = storeRows().map(([title, list], ri) => `<div class="srow-wrap"><div class="srow-title">${esc(title)}</div>
          <div class="hrow">${list.map(g => gameTile(Games.info(g.id), `r${ri}-${g.id}`)).join('')}</div></div>`);
      rowsHtml.unshift(`<div class="gd-banner focusable" data-gd data-key="gdbanner">
          <div class="gd-grid"></div><img class="gd-b-logo" src="assets/district/logo.png" alt="">
          <div class="gd-b-text"><div class="kicker">Only on GameSphere</div><img class="gd-b-word" src="assets/district/wordmark.png" alt="Game District">
          <p>Aura's own world of games. Play, hang out with friends and soon build your own. Free with GameSphere.</p><div class="gdbadge">${gdBadge()}</div></div></div>`);
      rowsHtml.splice(2, 0, IS_IOS ? `<div class="srow-wrap"><div class="srow-title">iPhone &amp; iPad games <span class="dim">· Roblox, Minecraft, Brawl Stars and more</span></div>
          <div class="hrow">${IosGames.all().map(o => otherTile(o, 'i-' + o.key)).join('')}</div></div>` : `<div class="srow-wrap"><div class="srow-title">On the Microsoft Store <span class="dim">· Roblox, Minecraft, Forza and more</span></div>
          <div class="hrow">${MS_CATALOG.map(m => otherTile(Others.msEntry(m), 'm-' + m.ms)).join('')}</div></div>`);
      body.innerHTML = `<div class="feature focusable" data-key="feature"></div>` + rowsHtml.join('');
      renderFeature();
      $('.feature', body).addEventListener('click', e => { Sound.open(); go('game', { id: +e.currentTarget.dataset.game, from: { name: 'store' } }); });
      featTimer = setInterval(() => { if (focused && focused.classList.contains('feature')) return; featIdx++; renderFeature(); }, 8000);
      Games.loadPrices(CATALOG.map(g => g.id));
    } else if (storeState.tab === 1) {
      const all = [...CATALOG].sort((a, b) => a.name.localeCompare(b.name));
      body.innerHTML = `<div class="count-pill">${all.length + 1} games</div><div class="ggrid">${gdTile('agd')}${all.map(g => gameTile(Games.info(g.id), 'a' + g.id)).join('')}</div>`;
    } else if (storeState.tab === 2 && IS_IOS) {
      body.innerHTML = `<div class="count-pill">${IOS_CATALOG.length} games · Get them on the App Store${IosGames.native ? ', play them from here' : ''}</div>
        <div class="ggrid">${IosGames.all().map(o => otherTile(o, 'ios-' + o.key)).join('')}</div>`;
    } else if (storeState.tab === 2) {
      body.innerHTML = `<div class="count-pill">${MS_CATALOG.length} games · Get them on the Microsoft Store, play them here</div>
        <div class="ggrid">${MS_CATALOG.map(m => otherTile(Others.msEntry(m), 'ms-' + m.ms)).join('')}</div>`;
    } else {
      body.innerHTML = `<div class="search-layout"><div><div class="search-box">${ic('search')}<span class="q"></span></div>${keyboardHtml()}</div>
        <div><div class="sres-title"></div><div class="ggrid small sres"></div></div></div>`;
      const draw = async () => {
        $('.q', body).innerHTML = storeState.q ? esc(storeState.q) + '<span class="caret"></span>' : '<span class="ph">Search for any Steam game…</span><span class="caret"></span>';
        const q = storeState.q; const title = $('.sres-title', body);
        if (!q) { title.textContent = 'Type to search the store, e.g. "FC 27"'; $('.sres', body).innerHTML = ''; return; }
        title.textContent = 'Searching…';
        const res = await Games.search(q);
        if (q !== storeState.q || !body.isConnected) return;
        const gd = 'game district'.includes(q) || q.includes('district');
        const n = res.length + (gd ? 1 : 0);
        title.textContent = n ? `${n} result${n > 1 ? 's' : ''} for "${q}"` : `No games found for "${q}"`;
        $('.sres', body).innerHTML = (gd ? gdTile('sgd') : '') + res.map(g => gameTile(g, 's' + g.id)).join('');
        bindGameTiles(body, { name: 'store' }); bindGdTiles(body, { name: 'store' });
        Games.loadPrices(res.map(g => g.id));
      };
      let t = null; const later = () => { clearTimeout(t); t = setTimeout(draw, 350); $('.q', body).innerHTML = (storeState.q ? esc(storeState.q) : '') + '<span class="caret"></span>'; };
      searchLater = later;
      bindKeyboard(body, ch => { if (storeState.q.length < 40) { storeState.q += ch.toLowerCase(); later(); } }, () => { storeState.q = storeState.q.slice(0, -1); later(); }, () => { storeState.q = ''; later(); }, draw);
      draw();
    }
    bindGameTiles(body, { name: 'store' });
    bindOtherTiles(body, { name: 'store' });
    bindGdTiles(body, { name: 'store' });
  };
  $$('.subtab', el).forEach(s => {
    s.addEventListener('click', () => { if (storeState.tab !== +s.dataset.st) { storeState.tab = +s.dataset.st; render(); } });
    s.addEventListener('navfocus', () => { if (storeState.tab !== +s.dataset.st) { storeState.tab = +s.dataset.st; render(); } });
  });
  el.addEventListener('navfocus', e => { if (e.target.dataset.key && !e.target.classList.contains('subtab')) storeState.key = e.target.dataset.key; }, true);
  render();
  const off = Games.onChange(() => { if (!el.isConnected) return off(); refreshBadges(el); });
  const offD = District.onChange(() => { if (el.isConnected) refreshGd(el); }), offL = Lib.onChange(() => { if (el.isConnected) refreshGd(el); });
  const offO = Others.onChange(() => {
    if (!el.isConnected) return offO();
    $$('[data-ogame]', el).forEach(t => { const o = Others.get(t.dataset.ogame), b = $('.obadge', t); if (o && b) b.innerHTML = o.installed ? `<span class="badge ok">${ic('check')} Installed</span>` : o.ios ? '<span class="badge free">App Store</span>' : o.free ? '<span class="badge free">Free</span>' : '<span class="badge">Microsoft Store</span>'; });
  });
  return {
    cleanup() { clearInterval(featTimer); off(); offO(); offD(); offL(); },
    initialFocus: () => focusKey(el, storeState.key) || $(`[data-st="${storeState.tab}"]`, el),
    back: () => { storeState.key = null; go('home'); },
    handle(a) {
      if (a === 'l1' || a === 'r1') {
        const n = Math.max(0, Math.min(3, storeState.tab + (a === 'r1' ? 1 : -1)));
        if (n !== storeState.tab) { storeState.tab = n; Sound.tab(); render(); setFocus($(`[data-st="${n}"]`, el), true); }
        return true;
      }
      return false;
    },
    // typing on a real keyboard in Store > Search
    onKey(e) {
      if (storeState.tab !== 3 || !searchLater) return false;
      if (e.key === 'Backspace') { if (!storeState.q) return false; storeState.q = storeState.q.slice(0, -1); searchLater(); return true; }
      if (e.key.length === 1 && /[\w .\-':&]/.test(e.key) && !e.ctrlKey && storeState.q.length < 40) { storeState.q += e.key.toLowerCase(); searchLater(); return true; }
      return false;
    }
  };
};

// The Search button / △ opens the store's search tab
Screens.search = el => { storeState.tab = 3; storeState.key = null; return Screens.store(el); };

/* ---------------- game page ---------------- */
Screens.game = (el, arg) => {
  const id = +arg.id, from = arg.from || { name: 'store' };
  let g = Games.info(id);
  setHeroBg(['#1d2a55', '#03050d'], g.hero, g.header);
  el.innerHTML = `<div class="tv-host"></div><div class="gpage">
    <div class="gp-top">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div>
    <div class="gp-main">
      <div class="gp-title">${artImg(g.logo, '', 'gp-logo')}<h1>${esc(g.name)}</h1></div>
      <div class="gp-meta"></div>
      <div class="gp-status"></div>
      <div class="gp-actions"></div>
      <p class="gp-desc"></p>
      <div class="gp-about scroller"><div class="focusable gp-about-in" data-key="about"><div class="wt">${ic('info')} About this game</div><div class="gp-about-text"></div></div></div>
    </div></div>
    <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span><span class="tv-hint" style="display:none">${G.s} Trailer sound</span></div>`;
  let tvUrl = '';
  const fill = () => {
    g = Games.info(id);
    const meta = [g.genres && g.genres.join(' · '), g.dev, g.date].filter(Boolean);
    $('.gp-meta', el).innerHTML = meta.map(m => `<span>${esc(m)}</span>`).join('');
    $('.gp-desc', el).textContent = g.desc || '';
    $('h1', el).textContent = g.name;
    const about = (g.about || '').trim();
    $('.gp-about', el).style.display = about && about !== (g.desc || '').trim() ? '' : 'none';
    $('.gp-about-text', el).textContent = about;
    if (g.trailer && g.trailer !== tvUrl) { tvUrl = g.trailer; Trailer.play($('.tv-host', el), tvUrl, 1800); $('.tv-hint', el).style.display = ''; }
  };
  const actions = () => {
    const s = Games.state(id), i = Games.inst(id), p = Games.price(id);
    let status = '', btns = [];
    if (s === 'playing') { status = '<span class="badge play">● Playing now</span>'; btns = [['steam', 'Show in Steam']]; }
    else if (s === 'installed') {
      status = `<span class="badge ok">${ic('check')} Installed</span> <span class="dim">${i ? gb(i.size) + ' on ' + i.drive : ''}</span>` + (i && i.state === 'updating' ? ' <span class="dim">· Steam has an update waiting</span>' : '');
      btns = [['play', '▶  Play'], ['steam', 'Show in Steam']];
    } else if (s === 'downloading') {
      const got = i ? gb(i.downloaded) + ' of ' + gb(i.toDownload) : '';
      status = `<div class="dlbar"><div style="width:${i ? i.progress : 0}%"></div></div><span class="dim">Downloading through Steam · ${i ? i.progress : 0}% · ${got}</span>`;
      btns = [['downloads', 'View downloads in Steam']];
    } else if (s === 'owned') { status = '<span class="badge own">In your Steam library</span> <span class="dim">Not installed</span>'; btns = [['install', '⬇  Download'], ['steam', 'Show in Steam']]; }
    else if (s === 'free') { status = '<span class="badge free">Free to play</span>'; btns = [['install', '⬇  Download for free'], ['store', 'View on Steam']]; }
    else if (s === 'soon') { status = '<span class="badge">Coming soon</span>'; btns = [['store', 'Wishlist on Steam']]; }
    else {
      status = p ? (p.discount ? `<span class="badge sale">-${p.discount}%</span> <s class="dim">${esc(p.initial)}</s> <span class="price">${esc(p.final)}</span>` : `<span class="price">${esc(p.final)}</span>`) : '<span class="dim">Price shown on Steam</span>';
      btns = [['buy', `Buy on Steam${p ? ' · ' + p.final : ''}`]];
      status += '<div class="dim small">You finish buying in Steam. Once it\'s yours, come back and press Download.</div>';
    }
    if (Games.status.found === false && s !== 'soon') { status = '<span class="warn">Steam isn\'t installed on this PC.</span>'; btns = [['getsteam', 'Get Steam (free)'], ['store', 'View on Steam']]; }
    // games already on this PC / in your Steam account only show on Home after you add them
    if (!Lib.has('steam:' + id) && ['installed', 'owned', 'downloading', 'playing'].includes(s)) {
      btns = [['addlib', '＋  Add to GameSphere Library'], ...btns.map(b => b)];
      status += '<div class="dim small">Add it to your GameSphere Library to see it on your home screen.</div>';
    }
    if (IS_WEB) { status = `${p ? `<span class="price">${esc(p.final)}</span> ` : ''}<span class="dim">Steam games download and play on GameSphere for PC.</span>`; btns = [['store', 'View on Steam']]; }
    const keep = focused && focused.dataset.a;
    $('.gp-status', el).innerHTML = status;
    $('.gp-actions', el).innerHTML = btns.map((b, n) => `<div class="btn ${n ? '' : 'primary'} focusable" data-a="${b[0]}">${esc(b[1])}</div>`).join('');
    $$('[data-a]', el).forEach(b => b.addEventListener('click', () => act2(b.dataset.a)));
    if (el.isConnected || !focused) { const f = (keep && $(`[data-a="${keep}"]`, el)) || $('[data-a]', el); if (f && (!focused || !document.contains(focused) || focused.closest('.gp-actions'))) { focused = null; setFocus(f, true); } }
  };
  const act2 = a => {
    if (a === 'install' || a === 'buy') Lib.add('steam:' + id, true);   // getting a game through GameSphere adds it to your library
    if (a === 'addlib') { Sound.success(); Lib.add('steam:' + id); actions(); }
    else if (a === 'play') go('launch', id);
    else if (a === 'install') { Games.open('install', id); toast('Steam is opening', 'Choose where to install and press Install. The download progress shows here.', 'download', 7000); }
    else if (a === 'buy') { Games.open('store', id); toast('Opening Steam', `Finish buying ${g.name} in Steam, then come back and press Download.`, 'store', 7000); }
    else if (a === 'store') Games.open('store', id);
    else if (a === 'steam') Games.open('library', id);
    else if (a === 'downloads') Games.open('downloads', id);
    else if (a === 'getsteam') Games.open('getsteam', 0);
  };
  fill(); actions();
  Games.loadPrices([id]);
  Games.ensure(id).then(() => { if (el.isConnected) { fill(); const ng = Games.info(id); setHeroBg(['#1d2a55', '#03050d'], ng.hero, ng.header); } });
  const off = Games.onChange(() => { if (!el.isConnected) return off(); actions(); });
  return {
    cleanup() { off(); },
    initialFocus: () => $('[data-a]', el),
    back: () => go(from.name, from.arg),
    handle(a) { if (a === 'square' && Trailer.active) { Trailer.toggleSound(); return true; } return false; }
  };
};

/* ---------------- Library ---------------- */
const libState = { tab: 0, key: null };
Screens.library = (el) => {
  el.innerHTML = `<div class="page">
    <div class="page-head"><div class="pi" style="--tg:linear-gradient(135deg,#8390a6,#252c3b)">${ic('library')}</div><h1>Game Library</h1>
      <div class="right">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div></div>
    <div class="subtabs"></div><div class="scroller lib-body"></div></div>
    <div class="hints"><span>${W('L1')}${W('R1')} Switch tabs</span><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
  // 0: games you added, 1: downloads, 2: games on this PC that you haven't added yet
  const lists = () => {
    const L = libraryItems();
    const mine = [...(L.district ? [{ type: 'gd', key: 'gd' }] : []), ...L.steam.map(g => ({ type: 'steam', key: 'steam:' + g.id, g })), ...L.others.map(o => ({ type: 'other', key: 'other:' + o.key, o }))];
    const dls = [...(District.state === 'downloading' || District.state === 'installing' ? [{ type: 'gd', key: 'gd' }] : []), ...Games.downloads().map(g => ({ type: 'steam', key: 'steam:' + g.id, g }))];
    const found = foundOnPc().map(f => f.kind === 'steam' ? { type: 'steam', key: f.key, g: f.g } : { type: 'other', key: f.key, o: f.o });
    return [['Your Library', mine], ['Downloads', dls], [IOS_APP ? 'Found on this device' : 'Found on this PC', found]];
  };
  const tileFor = (it, k) => it.type === 'gd' ? gdTile(k) : it.type === 'steam' ? gameTile(it.g, k) : otherTile(it.o, k);
  const render = (keepFocus) => {
    const L = lists();
    $('.subtabs', el).innerHTML = L.map((l, i) => `<div class="subtab focusable ${i === libState.tab ? 'on' : ''}" data-st="${i}" data-key="lt${i}">${l[0]} (${l[1].length})</div>`).join('');
    $$('.subtab', el).forEach(s => {
      s.addEventListener('click', () => { libState.tab = +s.dataset.st; render(); });
      s.addEventListener('navfocus', () => { if (libState.tab !== +s.dataset.st) { libState.tab = +s.dataset.st; render(true); } });
    });
    const body = $('.lib-body', el);
    const list = L[libState.tab][1];
    if (!list.length) {
      const msg = [['Your library is empty', IS_WEB ? 'Get Game District and more from the Sphere Store.' : 'Add games you have on this PC from "Found on this PC", or get new ones from the Sphere Store.'],
        ['Nothing downloading', 'Downloads from the Sphere Store and Steam show their progress here.'],
        IOS_APP ? ['Nothing new found', 'Games like Roblox, Minecraft and Brawl Stars show up here once they are installed on this device. Get them from the App Store tab in the Sphere Store.'] : [IS_WEB ? 'PC games play on GameSphere for PC' : 'Nothing new found', IS_WEB ? 'Steam, Roblox, Minecraft and other PC games show up in GameSphere on your computer.' : 'Every game on this PC is already in your library.']][libState.tab];
      body.innerHTML = `<div class="empty"><div class="big">${ic('library')}</div><div class="count-pill">0 games</div><h2>${msg[0]}</h2><p>${msg[1]}</p><div class="btn primary focusable" data-gostore>Go to Sphere Store</div></div>`;
      $('[data-gostore]', body).addEventListener('click', () => { Sound.open(); go('store'); });
    } else if (libState.tab === 2) {
      body.innerHTML = `<div class="found-head"><div class="count-pill">${list.length} games on this ${IOS_APP ? 'device' : 'PC'} aren't in your GameSphere Library yet. Select one to add it.</div><div class="btn primary focusable" data-addall>${ic('plus')} Add all ${list.length}</div></div>
        <div class="ggrid">${list.map(it => tileFor(it, 'f-' + it.key).replace(/data-(game|ogame)="[^"]*"/, `data-add="${esc(it.key)}"`).replace(/<div class="(gbadge|obadge)">[\s\S]*?<\/div><\/div>$/, '<div class="gbadge"><span class="badge add">＋ Add to Library</span></div></div>')).join('')}</div>`;
      $$('[data-add]', body).forEach(t => t.addEventListener('click', () => { Sound.success(); Lib.add(t.dataset.add); }));
      $('[data-addall]', body).addEventListener('click', () => { Sound.success(); const n = list.length; list.forEach(it => Lib.add(it.key, true)); toast(`Added ${n} games`, 'They now show on your home screen.', 'library'); libState.tab = 0; libState.key = null; render(); });
    } else {
      body.innerHTML = `<div class="ggrid">${list.map(it => {
        let t = tileFor(it, `l${libState.tab}-${it.key}`);
        if (libState.tab === 1 && it.type === 'steam' && it.g.local) t = t.replace('<div class="gbadge">', `<div class="dlbar small"><div style="width:${it.g.local.progress}%"></div></div><div class="gbadge">`);
        return t;
      }).join('')}</div>`;
      bindGameTiles(body, { name: 'library' }); bindOtherTiles(body, { name: 'library' }); bindGdTiles(body, { name: 'library' });
    }
    if (!keepFocus) { const f = focusKey(el, libState.key) || $(`[data-st="${libState.tab}"]`, el); if (f) { focused = null; setFocus(f, true); } }
    else { const s = $(`[data-st="${libState.tab}"]`, el); focused = null; setFocus(s, true); }
  };
  el.addEventListener('navfocus', e => { if (e.target.dataset.key && !e.target.classList.contains('subtab')) libState.key = e.target.dataset.key; }, true);
  render();
  let last = '';
  const changed = () => {
    if (!el.isConnected) return;
    const sig = lists().map(l => l[1].map(it => it.key + ':' + (it.type === 'steam' ? Games.state(it.g.id) : '')).join(',')).join('|') + District.state;
    if (sig !== last) { const k = focused && focused.dataset.key; last = sig; libState.key = k; render(); } else { refreshBadges(el); refreshGd(el); }
  };
  const off = Games.onChange(changed), offO = Others.onChange(changed), offL = Lib.onChange(changed), offD = District.onChange(changed);
  return {
    cleanup() { off(); offO(); offL(); offD(); },
    initialFocus: () => focusKey(el, libState.key) || $(`[data-st="${libState.tab}"]`, el),
    back: () => { libState.key = null; go('home'); },
    handle(a) {
      if (a === 'l1' || a === 'r1') { const n = Math.max(0, Math.min(2, libState.tab + (a === 'r1' ? 1 : -1))); if (n !== libState.tab) { libState.tab = n; Sound.tab(); libState.key = null; render(); } return true; }
      return false;
    }
  };
};

/* ---------------- launching a game ---------------- */
Screens.launch = (el, id) => {
  const g = Games.info(id);
  el.innerHTML = `<div class="launch">${artImg(g.hero, g.header, 'lbg')}<div class="lshade"></div>
    <div class="lcontent">${artImg(g.logo, '', 'llogo')}<h1>${esc(g.name)}</h1>
    <div class="lstate"><div class="spinner"></div><span>Starting…</span></div>
    <div class="lnote dim">Opening through Steam. When you quit the game you'll come right back here.</div>
    <div class="lbtns"></div></div></div>
    <div class="hints"><span>${G.o} Back to Home</span></div>`;
  Sound.stopMusic();
  Sound.start();
  Games.open('run', id);
  let started = false;
  const setState = (html) => { $('.lstate', el).innerHTML = html; };
  const timer = setTimeout(() => {
    if (started || !el.isConnected) return;
    setState(`<span class="warn">The game didn't start.</span>`);
    $('.lnote', el).textContent = 'Make sure Steam is open and you are signed in, then try again.';
    $('.lbtns', el).innerHTML = `<div class="btn primary focusable" data-retry>Try again</div><div class="btn focusable" data-home>Back to Home</div>`;
    $('[data-retry]', el).addEventListener('click', () => go('launch', id));
    $('[data-home]', el).addEventListener('click', () => go('home'));
    setFocus($('[data-retry]', el), true);
  }, 90000);
  const off = Games.onChange(s => {
    if (!el.isConnected) { clearTimeout(timer); return off(); }
    if (s.running === id && !started) { started = true; setState(`<span class="badge play">● Now playing</span>`); }
    else if (started && s.running !== id) { clearTimeout(timer); off(); toast('Welcome back', `Thanks for playing ${g.name}`, 'home'); go('home'); }
  });
  return { back: () => { clearTimeout(timer); off(); go('home'); } };
};
