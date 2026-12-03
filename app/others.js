'use strict';
// GameSphere 1 - games and apps from outside Steam (Roblox, Minecraft, Xbox / Microsoft Store,
// Google Play Games, Epic), streaming apps for the Media tab, and game trailers.

/* ---------------- streaming & media services ---------------- */
const MEDIA = [
  { id: 'youtube', name: 'YouTube', color: 'linear-gradient(135deg,#ff2a2a,#a30000)', match: /^youtube$/i, inApp: true, desc: 'Watch videos with the TV-style YouTube made for controllers. Sign in with a code on your phone.' },
  { id: 'netflix', name: 'Netflix', color: 'linear-gradient(135deg,#e50914,#5c0004)', match: /^netflix$/i, desc: 'Movies and TV shows from Netflix.' },
  { id: 'disney', name: 'Disney+', color: 'linear-gradient(135deg,#1a4fd6,#0b1442)', match: /^disney\+$/i, desc: 'Disney, Pixar, Marvel, Star Wars and National Geographic.' },
  { id: 'spotify', name: 'Spotify', color: 'linear-gradient(135deg,#1ed760,#0b5a28)', match: /^spotify/i, desc: 'Music and podcasts. Keep listening while you play.' },
  { id: 'prime', name: 'Prime Video', color: 'linear-gradient(135deg,#1aa3e0,#0b3a5c)', match: /^prime video/i, desc: 'Movies, shows and live sport from Amazon.' },
  { id: 'twitch', name: 'Twitch', color: 'linear-gradient(135deg,#9146ff,#3a1080)', match: /^twitch$/i, inApp: true, desc: 'Watch live gaming streams.' },
  { id: 'appletv', name: 'Apple TV', color: 'linear-gradient(135deg,#6b6b70,#1c1c1f)', match: /^apple tv$/i, desc: 'Apple TV+ originals, movies and shows.' },
  { id: 'applemusic', name: 'Apple Music', color: 'linear-gradient(135deg,#fa4d6c,#8a0f2a)', match: /^apple music$/i, desc: 'Songs, albums and radio from Apple Music.' },
  { id: 'crunchyroll', name: 'Crunchyroll', color: 'linear-gradient(135deg,#ff8a3d,#a33d00)', match: /^crunchyroll$/i, desc: 'Anime, streaming the same day as Japan.' },
  { id: 'stan', name: 'Stan', color: 'linear-gradient(135deg,#1f7bff,#071e4d)', match: /^stan\b/i, desc: 'Australian streaming: Stan originals, movies and shows.' },
  { id: 'binge', name: 'BINGE', color: 'linear-gradient(135deg,#ff3d6e,#5a0a24)', match: /^binge$/i, desc: 'Drama, comedy and reality from BINGE.' },
  { id: 'kayo', name: 'Kayo Sports', color: 'linear-gradient(135deg,#21d07a,#063b22)', match: /^kayo/i, desc: 'Live sport: AFL, NRL, cricket, F1 and more.' },
  { id: 'paramount', name: 'Paramount+', color: 'linear-gradient(135deg,#2f6bff,#0a1a5c)', match: /^paramount\+/i, desc: 'Shows and movies from Paramount+.' },
  { id: 'soundcloud', name: 'SoundCloud', color: 'linear-gradient(135deg,#ff7a1a,#7a2c00)', match: /^soundcloud/i, desc: 'Music from artists all over the world.' }
];
// launchers/apps that sit with the games
const GAME_APPS = [
  { id: 'remoteplay', name: 'PS Remote Play', color: 'linear-gradient(135deg,#2f7bff,#00246b)', match: /^ps remote play$/i, desc: 'Stream and play your PlayStation 5 games on this PC.', icon: 'pad' },
  { id: 'googleplay', name: 'Google Play Games', color: 'linear-gradient(135deg,#34a853,#0b4a8a)', match: /^google play games$/i, desc: 'Play Android games from Google Play on your PC.', icon: 'pad' },
  { id: 'xbox', name: 'Xbox', color: 'linear-gradient(135deg,#29b33a,#0b4d12)', match: /^xbox$/i, desc: 'The Xbox app: PC Game Pass and Microsoft Store games.', icon: 'pad' },
  { id: 'epic', name: 'Epic Games', color: 'linear-gradient(135deg,#4a4a4a,#111)', match: /^epic games launcher$/i, desc: 'Your Epic Games library and free weekly games.', icon: 'store' },
  { id: 'discord', name: 'Discord', color: 'linear-gradient(135deg,#5865f2,#232a8a)', match: /^discord$/i, desc: 'Chat and voice with your friends while you play.', icon: 'users' }
];

// used by the iPhone / iPad (web) version, which has no desktop bridge
const WEB_URLS = { youtube: 'https://www.youtube.com', twitch: 'https://www.twitch.tv', netflix: 'https://www.netflix.com', disney: 'https://www.disneyplus.com', spotify: 'https://open.spotify.com',
  prime: 'https://www.primevideo.com', appletv: 'https://tv.apple.com', applemusic: 'https://music.apple.com', crunchyroll: 'https://www.crunchyroll.com', stan: 'https://www.stan.com.au',
  binge: 'https://binge.com.au', kayo: 'https://kayosports.com.au', paramount: 'https://www.paramountplus.com', soundcloud: 'https://soundcloud.com' };

const Others = (() => {
  const api = window.gs && window.gs.apps;
  let data = { apps: [], play: [], epic: [] };
  const listeners = new Set();
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  async function refresh(force) {
    if (!api) return;
    try { data = await api.scan(force); listeners.forEach(f => f()); } catch (e) {}
  }
  refresh(); setInterval(() => refresh(true), 120000);
  IosGames.onChange(() => listeners.forEach(f => f()));

  function findApp(re) { return data.apps.find(a => re.test(a.name)); }
  // all non-Steam games found on this PC
  function games() {
    const out = [], used = new Set();
    for (const m of MS_CATALOG) {
      let app = m.pfn && data.apps.find(a => a.id.split('!')[0].toLowerCase() === m.pfn.toLowerCase());
      if (!app) {
        const cands = data.apps.filter(a => norm(a.name) === norm(m.name));
        app = cands.find(a => !/gdk/i.test(a.id)) || cands[0];
      }
      if (app && !used.has(app.key)) { used.add(app.key); out.push(entry({ key: 'ms:' + m.ms, ms: m, launch: app.key, source: 'Microsoft Store' })); }
    }
    // Roblox / Minecraft installed outside the Store
    for (const [re, msId] of [[/^roblox$/i, '9NBLGGGZM6WM'], [/^minecraft launcher$/i, '9PGW18NPBZV5'], [/^minecraft for windows$/i, '9NBLGGH2JHXJ']]) {
      const cands = data.apps.filter(a => re.test(a.name)); const app = cands.find(a => !/gdk/i.test(a.id)) || cands[0];
      if (app && !used.has(app.key) && !out.some(o => o.ms && o.ms.ms === msId)) { used.add(app.key); out.push(entry({ key: 'ms:' + msId, ms: MS_CATALOG.find(x => x.ms === msId), launch: app.key, source: 'PC' })); }
    }
    for (const e of data.epic) out.push(entry({ key: e.key, name: e.name, launch: e.key, source: 'Epic Games' }));
    for (const p of data.play) out.push(entry({ key: p.key, name: p.name, icon: p.icon, launch: p.key, source: 'Google Play Games' }));
    if (IosGames.native) out.push(...IosGames.installedGames());
    return out;
  }
  function entry(o) {
    const m = o.ms || {};
    return {
      key: o.key, name: m.name || o.name, source: o.source, launch: o.launch, installed: !!o.launch, msId: m.ms,
      cap: m.cap || o.icon || '', hero: m.hero || '', header: m.header || o.icon || '', icon: o.icon || '',
      desc: m.desc || (o.source === 'Google Play Games' ? 'An Android game from Google Play, installed through Google Play Games.' : ''), dev: m.dev || '', genres: m.genres || [], isOther: true
    };
  }
  function msEntry(m) {
    const g = games().find(x => x.msId === m.ms);
    return g || entry({ key: 'ms:' + m.ms, ms: m, source: 'Microsoft Store' });
  }
  return {
    get ready() { return !!api; },
    games, msEntry, findApp,
    get(key) { if (String(key).startsWith('ios:')) return IosGames.get(key); const g = games().find(x => x.key === key); if (g) return g; const m = MS_CATALOG.find(x => 'ms:' + x.ms === key); return m ? msEntry(m) : null; },
    media: () => MEDIA.map(s => Object.assign({}, s, { app: findApp(s.match) })),
    gameApps: () => GAME_APPS.map(s => Object.assign({}, s, { app: findApp(s.match) })).filter(s => s.app),
    launch: key => String(key).startsWith('ios:') ? IosGames.open(key) : api ? api.launch(key) : Promise.resolve(false),
    openWeb: id => window.gs && window.gs.web ? window.gs.web.open(id) : (window.open(WEB_URLS[id] || 'https://www.' + id + '.com', '_blank'), Promise.resolve('browser')),
    refresh,
    onChange(f) { listeners.add(f); return () => listeners.delete(f); }
  };
})();
if (window.gs && window.gs.web) window.gs.web.onClosed(() => { if (user && screen && !['boot', 'users', 'create', 'launch'].includes(screen.name)) Sound.startMusic(); });

/* ---------------- tiles for non-Steam games ---------------- */
function otherTile(o, key) {
  const art = o.cap && !o.icon ? artImg(o.cap, o.header) : o.icon ? `<img class="oicon" src="${esc(o.icon)}" alt="" draggable="false">` : '';
  const badge = o.installed ? `<span class="badge ok">${ic('check')} Installed</span>` : o.ios ? '<span class="badge free">App Store</span>' : o.free ? '<span class="badge free">Free</span>' : '<span class="badge">Microsoft Store</span>';
  return `<div class="gtile focusable" data-ogame="${esc(o.key)}" data-key="${esc(key)}">
    <div class="gart ${o.icon ? 'iconart' : ''}"><span class="gname">${esc(o.name)}</span>${art}</div>
    <div class="gtitle">${esc(o.name)}</div><div class="obadge">${badge}</div></div>`;
}
function bindOtherTiles(root, from) {
  $$('[data-ogame]', root).forEach(t => {
    if (t._bound) return; t._bound = true;
    t.addEventListener('click', () => { Sound.open(); go('ogame', { key: t.dataset.ogame, from }); });
  });
}

/* ---------------- open a streaming app ---------------- */
async function openMedia(s) {
  Sound.open();
  if (s.app) { Sound.stopMusic(); await Others.launch(s.app.key); toast(`Opening ${s.name}`, 'Press Alt+Tab to come back to GameSphere.', 'video'); return; }
  const where = await Others.openWeb(s.id);
  if (IS_WEB) toast(`Opening ${s.name}`, `${s.name} opens in a new tab. Swipe back or switch apps to return.`, 'video', 5000);
  else if (where === 'app') { Sound.stopMusic(); toast(s.name, 'Press the HOME button on your controller (or Home on the keyboard) to come back.', 'video', 6000); }
  else toast(`Opening ${s.name}`, `${s.name} opens in your web browser. Install the ${s.name} app from the Microsoft Store to open it right here next time.`, 'video', 7000);
}

/* ---------------- trailers (Steam HLS video) ---------------- */
const Trailer = (() => {
  let hls = null, video = null, timer = null, muted = true;
  function stop() {
    clearTimeout(timer); timer = null;
    if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
    if (video) { const v = video; video = null; v.classList.remove('on'); setTimeout(() => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} v.remove(); }, 600); }
  }
  // play a trailer inside `host` after `delay` ms (like the PS5 does after you stop on a game)
  function play(host, url, delay = 2500) {
    stop();
    const useHls = typeof Hls !== 'undefined' && Hls.isSupported();
    const native = !useHls && document.createElement('video').canPlayType('application/vnd.apple.mpegurl');   // iPhone Safari plays HLS itself
    if (!url || !host || (!useHls && !native)) return;
    timer = setTimeout(() => {
      if (!host.isConnected) return;
      const v = document.createElement('video');
      v.className = 'trailer'; v.muted = muted; v.loop = true; v.playsInline = true; v.volume = 0.6;
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      host.appendChild(v); video = v;
      if (useHls) {
        hls = new Hls({ enableWorker: false, capLevelToPlayerSize: true, maxBufferLength: 20 });
        hls.loadSource(url); hls.attachMedia(v);
        hls.on(Hls.Events.MANIFEST_PARSED, () => { v.play().catch(() => {}); });
        hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) stop(); });
      } else { v.src = url; v.play().catch(() => {}); v.addEventListener('error', () => stop()); }
      v.addEventListener('playing', () => { if (video === v) v.classList.add('on'); });
    }, delay);
  }
  function toggleSound() { muted = !muted; if (video) video.muted = muted; if (muted) Sound.startMusic(); else Sound.stopMusic(); toast(muted ? 'Trailer sound off' : 'Trailer sound on', '', 'sound', 1500); }
  return { play, stop, toggleSound, get active() { return !!video; } };
})();
// trailers play behind the current hero background layer
function heroLayerEl() { return $$('#hero-bg .layer')[heroLayer]; }

/* ---------------- page for a non-Steam game ---------------- */
Screens.ogame = (el, arg) => {
  const g = Others.get(arg.key);
  const from = arg.from || { name: 'library' };
  if (!g) { setTimeout(() => go(from.name, from.arg), 0); return {}; }
  if (g.hero) setHeroBg(['#1d2a55', '#03050d'], g.hero, g.header); else setHeroBg(['#2b3a7a', '#05070f']);
  el.innerHTML = `<div class="gpage">
    <div class="gp-top">${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div>
    <div class="gp-main">
      ${g.icon && !g.hero ? `<img class="gp-icon" src="${esc(g.icon)}" alt="">` : ''}
      <div class="gp-title"><h1>${esc(g.name)}</h1></div>
      <div class="gp-meta">${[g.source, ...(g.genres || []), g.dev].filter(Boolean).map(m => `<span>${esc(m)}</span>`).join('')}</div>
      <div class="gp-status">${g.installed ? `<span class="badge ok">${ic('check')} Installed</span>` : g.ios ? `<span class="dim">${IosGames.native ? 'Not on this device yet. Get it free on the App Store and it shows up here.' : 'Get it on the App Store.'}</span>` : g.msId ? '<span class="dim">Available on the Microsoft Store</span>' : ''}</div>
      <div class="gp-actions">${g.installed && !Lib.has('other:' + g.key) ? '<div class="btn primary focusable" data-a="addlib">＋  Add to GameSphere Library</div>' : ''}${g.installed ? `<div class="btn ${Lib.has('other:' + g.key) ? 'primary' : ''} focusable" data-a="play">▶  Play</div>` : ''}${g.ios ? `<div class="btn ${g.installed ? '' : 'primary'} focusable" data-a="appstore">${g.installed ? 'View in App Store' : 'Get on the App Store'}</div>` : ''}${g.msId && !IS_WEB ? `<div class="btn ${g.installed ? '' : 'primary'} focusable" data-a="ms">${g.installed ? 'View in Microsoft Store' : 'Get it on Microsoft Store'}</div>` : ''}</div>
      ${IS_WEB && !g.ios ? '<div class="dim">Microsoft Store games play on GameSphere for PC.</div>' : ''}
      <p class="gp-desc">${esc(g.desc)}</p>
    </div></div>
    <div class="hints"><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
  $$('[data-a]', el).forEach(b => b.addEventListener('click', () => {
    if (b.dataset.a === 'addlib') { Sound.success(); Lib.add('other:' + g.key); go('ogame', arg); }
    else if (b.dataset.a === 'play') { if (g.ios) { Sound.open(); IosGames.open(g.key).then(ok => toast(ok ? `Opening ${g.name}` : `Couldn't open ${g.name}`, ok ? 'Swipe back to GameSphere when you are done.' : 'Check that it is still installed.', 'pad')); } else go('olaunch', g.key); }
    else if (b.dataset.a === 'appstore') { IosGames.store(g.key); toast('Opening the App Store', `Get ${g.name} there. Once it's installed it shows up in your library's Found tab.`, 'store', 6000); }
    else { window.gs && window.gs.msstore ? window.gs.msstore(g.msId) : window.open('https://apps.microsoft.com/detail/' + g.msId, '_blank'); toast('Opening Microsoft Store', `Get ${g.name} there. Once it's installed it shows up here automatically.`, 'store', 6000); }
  }));
  return { initialFocus: () => $('[data-a]', el), back: () => go(from.name, from.arg) };
};

/* ---------------- launching a non-Steam game ---------------- */
Screens.olaunch = (el, key) => {
  const g = Others.get(key) || { name: 'Game' };
  el.innerHTML = `<div class="launch">${g.hero ? artImg(g.hero, g.header, 'lbg') : ''}<div class="lshade"></div>
    <div class="lcontent">${g.icon ? `<img class="gp-icon big" src="${esc(g.icon)}" alt="">` : ''}<h1>${esc(g.name)}</h1>
    <div class="lstate"><div class="spinner"></div><span>Starting…</span></div>
    <div class="lnote dim">When you close ${esc(g.name)} or switch back, you'll come right back here.</div><div class="lbtns"></div></div></div>
    <div class="hints"><span>${G.o} Back to Home</span></div>`;
  Sound.stopMusic(); Sound.start();
  let left = false, done = false;
  const onBlur = () => { left = true; $('.lstate', el).innerHTML = '<span class="badge play">● Now playing</span>'; };
  const onFocus = () => { if (left && !done) { done = true; cleanup(); toast('Welcome back', `Thanks for playing ${g.name}`, 'home'); go('home'); } };
  const cleanup = () => { window.removeEventListener('blur', onBlur); window.removeEventListener('focus', onFocus); clearTimeout(t); };
  window.addEventListener('blur', onBlur); window.addEventListener('focus', onFocus);
  Others.launch(g.launch || key).then(ok => { if (!ok) { $('.lstate', el).innerHTML = `<span class="warn">Couldn't open ${esc(g.name)}.</span>`; } });
  const t = setTimeout(() => { if (!left && el.isConnected) { $('.lstate', el).innerHTML = `<span class="dim">${esc(g.name)} is opening… if nothing happens, check that it's installed.</span>`; $('.lbtns', el).innerHTML = '<div class="btn primary focusable" data-home>Back to Home</div>'; $('[data-home]', el).addEventListener('click', () => { cleanup(); go('home'); }); setFocus($('[data-home]', el), true); } }, 30000);
  return { back: () => { cleanup(); go('home'); }, cleanup };
};
