// Reads Steam on this PC: installed games, download progress, owned games, the running game.
// Also talks to the public Steam store for prices, search and game art.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const CDN = 'https://shared.cloudflare.steamstatic.com/store_item_assets/';
const NOT_GAMES = /redistributable|steamworks|proton|steam linux runtime|steamvr|soundtrack|dedicated server|sdk$|obs studio|wallpaper engine|\beditor\b/i;

/* ---------- Valve KeyValues (.vdf / .acf) text parser ---------- */
function parseVdf(text) {
  const root = {}; const stack = [root]; let key = null;
  const re = /"((?:[^"\\]|\\.)*)"|([{}])/g; let m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[2] === '{') { const o = {}; top[key] = o; stack.push(o); key = null; }
    else if (m[2] === '}') { if (stack.length > 1) stack.pop(); key = null; }
    else { const s = m[1].replace(/\\\\/g, '\\').replace(/\\"/g, '"'); if (key === null) key = s; else { top[key] = s; key = null; } }
  }
  return root;
}
const ci = (obj, name) => { if (!obj) return undefined; const k = Object.keys(obj).find(x => x.toLowerCase() === name.toLowerCase()); return k === undefined ? undefined : obj[k]; };
const readVdf = f => { try { return parseVdf(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };

function regQuery(key, value) {
  return new Promise(res => execFile('reg', ['query', key, '/v', value], { windowsHide: true }, (err, out) => {
    if (err) return res(null);
    const m = out.match(new RegExp(value + '\\s+REG_\\w+\\s+(.*)', 'i'));
    res(m ? m[1].trim() : null);
  }));
}

let steamPath = null;
async function findSteam() {
  const p = await regQuery('HKCU\\Software\\Valve\\Steam', 'SteamPath');
  const candidates = [p, 'C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam'].filter(Boolean).map(x => path.normalize(x));
  steamPath = candidates.find(c => fs.existsSync(path.join(c, 'steamapps'))) || null;
  return steamPath;
}

function libraries() {
  if (!steamPath) return [];
  const v = readVdf(path.join(steamPath, 'steamapps', 'libraryfolders.vdf'));
  const lf = v && ci(v, 'libraryfolders');
  const out = new Map();
  const add = p => { const n = path.normalize(p).replace(/[\\/]+$/, ''); const k = n.toLowerCase(); if (!out.has(k) && fs.existsSync(n)) out.set(k, n); };
  add(steamPath);
  if (lf) for (const k of Object.keys(lf)) { const e = lf[k]; const p = typeof e === 'object' ? ci(e, 'path') : e; if (p) add(p); }
  return [...out.values()];
}

// The Steam account that last signed in on this PC
function currentAccountId() {
  const v = readVdf(path.join(steamPath, 'config', 'loginusers.vdf'));
  const users = v && ci(v, 'users'); if (!users) return null;
  const ids = Object.keys(users);
  const recent = ids.find(id => ci(users[id], 'MostRecent') === '1') || ids[0];
  if (!recent) return null;
  return (BigInt(recent) - 76561197960265728n).toString();
}

let ownedCache = { at: 0, ids: [], lastPlayed: {} };
function ownedApps() {
  if (Date.now() - ownedCache.at < 30000) return ownedCache;
  const acc = currentAccountId();
  const ids = [], lastPlayed = {};
  if (acc) {
    const v = readVdf(path.join(steamPath, 'userdata', acc, 'config', 'localconfig.vdf'));
    let node = v && ci(v, 'UserLocalConfigStore');
    for (const k of ['Software', 'Valve', 'Steam', 'apps']) node = node && ci(node, k);
    if (node) for (const id of Object.keys(node)) {
      if (!/^\d+$/.test(id)) continue;
      ids.push(+id);
      const lp = ci(node[id], 'LastPlayed'); if (lp) lastPlayed[id] = +lp;
    }
  }
  ownedCache = { at: Date.now(), ids, lastPlayed };
  return ownedCache;
}

function scanInstalled() {
  const games = [];
  const drives = {};
  for (const lib of libraries()) {
    const dir = path.join(lib, 'steamapps');
    let files = [];
    try { files = fs.readdirSync(dir).filter(f => /^appmanifest_\d+\.acf$/.test(f)); } catch (e) { continue; }
    try { const s = fs.statfsSync(lib); drives[lib.slice(0, 2).toUpperCase()] = { free: s.bavail * s.bsize, total: s.blocks * s.bsize }; } catch (e) {}
    for (const f of files) {
      const v = readVdf(path.join(dir, f)); const st = v && ci(v, 'AppState'); if (!st) continue;
      const id = +ci(st, 'appid'); const name = ci(st, 'name') || ('App ' + id);
      if (!id || NOT_GAMES.test(name) || id === 228980) continue;
      const flags = +(ci(st, 'StateFlags') || 0);
      const toDl = +(ci(st, 'BytesToDownload') || 0), dl = +(ci(st, 'BytesDownloaded') || 0);
      const toStage = +(ci(st, 'BytesToStage') || 0), staged = +(ci(st, 'BytesStaged') || 0);
      const full = (flags & 4) !== 0;                     // Steam "fully installed" flag
      const total = toDl || toStage, done = toDl ? dl : staged;
      const pending = total > 0 && done < total;          // still bytes left to download
      const state = pending ? (full ? 'updating' : 'downloading') : (full ? 'installed' : 'downloading');
      const progress = total ? Math.min(100, Math.floor(done / total * 100)) : (full ? 100 : 0);
      games.push({
        id, name, state, progress, flags,
        size: +(ci(st, 'SizeOnDisk') || 0), toDownload: total, downloaded: done,
        lastPlayed: +(ci(st, 'LastPlayed') || 0), lastUpdated: +(ci(st, 'LastUpdated') || 0),
        drive: lib.slice(0, 2).toUpperCase()
      });
    }
  }
  return { games, drives };
}

async function status() {
  if (!steamPath) await findSteam();
  if (!steamPath) return { found: false, installed: [], owned: [], running: 0, drives: {} };
  const { games, drives } = scanInstalled();
  const own = ownedApps();
  for (const g of games) if (!g.lastPlayed && own.lastPlayed[g.id]) g.lastPlayed = own.lastPlayed[g.id];
  const running = parseInt(await regQuery('HKCU\\Software\\Valve\\Steam', 'RunningAppID') || '0', 16) || 0;
  return { found: true, installed: games, owned: own.ids, lastPlayed: own.lastPlayed, running, drives };
}

/* ---------- Steam store (public) ---------- */
const cache = new Map();
async function cached(key, ms, fn) {
  const c = cache.get(key); if (c && Date.now() - c.at < ms) return c.v;
  const v = await fn(); cache.set(key, { at: Date.now(), v }); return v;
}
async function getJson(url) {
  const r = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function prices(ids) {
  ids = [...new Set(ids.map(Number).filter(Boolean))];
  const out = {}, need = [];
  for (const id of ids) { const c = cache.get('price:' + id); if (c && Date.now() - c.at < 3600e3) out[id] = c.v; else need.push(id); }
  for (let i = 0; i < need.length; i += 50) {
    const chunk = need.slice(i, i + 50);
    try {
      const j = await getJson(`https://store.steampowered.com/api/appdetails?appids=${chunk.join(',')}&filters=price_overview`);
      for (const id of chunk) {
        const d = j[id]; const p = d && d.success && d.data && d.data.price_overview;
        const v = p ? { final: p.final_formatted, initial: p.initial_formatted, discount: p.discount_percent } : null;
        cache.set('price:' + id, { at: Date.now(), v }); out[id] = v;
      }
    } catch (e) { /* offline: no prices */ }
  }
  return out;
}

async function assets(ids) {
  ids = [...new Set(ids.map(Number).filter(Boolean))];
  const out = {}, need = [];
  for (const id of ids) { const c = cache.get('art:' + id); if (c) out[id] = c.v; else need.push(id); }
  for (let i = 0; i < need.length; i += 40) {
    const chunk = need.slice(i, i + 40);
    const input = { ids: chunk.map(appid => ({ appid })), context: { language: 'english', country_code: 'US' }, data_request: { include_assets: true } };
    try {
      const j = await getJson('https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input)));
      for (const it of (j.response && j.response.store_items) || []) {
        const a = it.assets; if (!a) continue;
        const u = f => f ? CDN + a.asset_url_format.replace('${FILENAME}', f) : '';
        const v = { cap: u(a.library_capsule), hero: u(a.library_hero), header: u(a.header), wide: u(a.main_capsule) };
        cache.set('art:' + it.appid, { at: Date.now(), v }); out[it.appid] = v;
      }
    } catch (e) {}
  }
  return out;
}

async function details(id) {
  id = Number(id); if (!id) return null;
  return cached('details:' + id, 3600e3, async () => {
    try {
      const j = await getJson(`https://store.steampowered.com/api/appdetails?appids=${id}&l=en`);
      const d = j[id]; if (!d || !d.success) return null;
      const g = d.data;
      const art = (await assets([id]))[id] || {};
      if (g.type && g.type !== 'game') return null;
      const m = (g.movies || []).find(x => x.highlight) || (g.movies || [])[0];
      return {
        id, name: g.name, free: !!g.is_free, desc: (g.short_description || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'"),
        genres: (g.genres || []).map(x => x.description).slice(0, 3), dev: (g.developers || [])[0] || '',
        date: (g.release_date || {}).date || '', soon: !!(g.release_date || {}).coming_soon,
        header: art.header || g.header_image || '', cap: art.cap || '', hero: art.hero || '', wide: art.wide || '',
        trailer: (m && m.hls_h264) || '',
        about: (g.about_the_game || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|h\d|li)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim().slice(0, 900)
      };
    } catch (e) { return null; }
  });
}

async function search(term) {
  term = String(term || '').slice(0, 60).trim(); if (!term) return [];
  return cached('search:' + term.toLowerCase(), 600e3, async () => {
    try {
      const j = await getJson(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=en`);
      return (j.items || []).filter(i => i.type === 'app').slice(0, 20).map(i => ({ id: i.id, name: i.name }));
    } catch (e) { return []; }
  });
}

module.exports = { status, prices, assets, details, search, findSteam, get path() { return steamPath; } };
