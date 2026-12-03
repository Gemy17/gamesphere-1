// GameSphere 1 - desktop shell (Electron). Opens the console UI full screen and handles auto-updates.
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) { /* not installed in dev */ }

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win;
let updateState = { state: 'idle' };

function send(state) {
  updateState = state;
  if (win && !win.isDestroyed()) win.webContents.send('update', state);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1600,
    height: 900,
    fullscreen: true,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    title: 'GameSphere 1',
    icon: path.join(__dirname, 'app', 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); }
    if (input.key === 'F12') { win.webContents.toggleDevTools(); event.preventDefault(); }
  });
}

function setupUpdater() {
  if (!app.isPackaged || !autoUpdater) { send({ state: 'dev' }); return; }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => send({ state: 'checking' }));
  autoUpdater.on('update-available', info => send({ state: 'downloading', version: info.version, percent: 0 }));
  autoUpdater.on('download-progress', p => send({ state: 'downloading', version: updateState.version, percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', info => send({ state: 'ready', version: info.version }));
  autoUpdater.on('update-not-available', () => send({ state: 'latest' }));
  autoUpdater.on('error', err => send({ state: 'error', message: String((err && err.message) || err).slice(0, 200) }));
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(check, 4000);
  setInterval(check, 30 * 60 * 1000);
}

/* ---------- save file: everything the app keeps (users, Game District accounts, settings, library) ---------- */
// localStorage alone can lose the last few changes if the PC is switched off at the wrong moment, so the
// renderer also writes a full copy to a file here, synchronously, every time something changes.
const fs = require('fs');
const saveFile = () => path.join(app.getPath('userData'), 'gamesphere-save.json');
ipcMain.on('save:load', e => {
  let out = '';
  for (const f of [saveFile(), saveFile() + '.bak']) { try { const t = fs.readFileSync(f, 'utf8'); JSON.parse(t); out = t; break; } catch (err) { /* try the next one */ } }
  e.returnValue = out;
});
ipcMain.on('save:write', (e, json) => {
  try {
    if (typeof json !== 'string' || json.length > 80e6) throw new Error('bad save');
    const f = saveFile(), tmp = f + '.tmp';
    const fd = fs.openSync(tmp, 'w'); fs.writeSync(fd, json); fs.fsyncSync(fd); fs.closeSync(fd);
    try { if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak'); } catch (err) { /* keep going */ }
    fs.renameSync(tmp, f);
    e.returnValue = true;
  } catch (err) { e.returnValue = false; }
});

/* ---------- Game District: shared folder with Game District Builder ---------- */
// Builder publishes experiences to %APPDATA%/Game District/experiences/*.json; GameSphere lists and plays them.
// GameSphere writes profile.json (username + avatar of the signed-in Game District account, never the password).
const gdDir = () => path.join(app.getPath('appData'), 'Game District');
ipcMain.on('gd:profile', (_e, p) => {
  try {
    fs.mkdirSync(gdDir(), { recursive: true });
    const safe = p && typeof p === 'object' ? { username: String(p.username || '').slice(0, 20), avatar: p.avatar || null, updated: Date.now() } : null;
    const f = path.join(gdDir(), 'profile.json');
    if (safe) fs.writeFileSync(f, JSON.stringify(safe)); else if (fs.existsSync(f)) fs.unlinkSync(f);
  } catch (err) { /* ignore */ }
});
ipcMain.handle('gd:list', () => {
  const dir = path.join(gdDir(), 'experiences'), out = [];
  try {
    for (const n of fs.readdirSync(dir)) {
      if (!/\.json$/i.test(n)) continue;
      try {
        const st = fs.statSync(path.join(dir, n)); if (st.size > 40e6) continue;
        const x = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'));
        if (x && x.format === 'gdplace' && x.tree) out.push(Object.assign(x, { id: x.id || n.replace(/\.json$/i, ''), updated: x.updated || st.mtimeMs }));
      } catch (err) { /* skip broken file */ }
    }
  } catch (err) { /* no folder yet */ }
  return out.sort((a, b) => (b.updated || 0) - (a.updated || 0));
});
ipcMain.handle('gd:open', () => { try { fs.mkdirSync(path.join(gdDir(), 'experiences'), { recursive: true }); } catch (err) {} return shell.openPath(gdDir()); });

/* ---------- Steam ---------- */
const steam = require('./steam');
const { shell } = require('electron');
let lastSteam = '', lastRunning = 0;
async function pollSteam() {
  try {
    const s = await steam.status();
    // bring GameSphere back to the front when a game closes
    if (lastRunning && !s.running && win && !win.isDestroyed()) { win.show(); win.focus(); }
    lastRunning = s.running;
    const json = JSON.stringify(s);
    if (json !== lastSteam && win && !win.isDestroyed()) { lastSteam = json; win.webContents.send('steam', s); }
    const busy = s.installed.some(g => g.state === 'downloading' || (g.state === 'updating' && g.progress > 0)) || s.running;
    setTimeout(pollSteam, busy ? 2000 : 4000);
  } catch (e) { setTimeout(pollSteam, 5000); }
}
ipcMain.handle('steam:status', async () => { const s = await steam.status(); lastSteam = JSON.stringify(s); return s; });
ipcMain.handle('steam:prices', (_e, ids) => steam.prices(Array.isArray(ids) ? ids.slice(0, 300) : []));
ipcMain.handle('steam:assets', (_e, ids) => steam.assets(Array.isArray(ids) ? ids.slice(0, 300) : []));
ipcMain.handle('steam:details', (_e, id) => steam.details(id));
ipcMain.handle('steam:search', (_e, term) => steam.search(term));
ipcMain.handle('steam:open', async (_e, kind, id) => {
  id = parseInt(id, 10);
  const routes = { store: `steam://store/${id}`, install: `steam://install/${id}`, run: `steam://rungameid/${id}`, library: `steam://nav/games/details/${id}`, uninstall: `steam://uninstall/${id}`, downloads: 'steam://open/downloads', getsteam: '' };
  if (!(kind in routes) || (kind !== 'downloads' && kind !== 'getsteam' && !(id > 0))) return false;
  if (kind === 'getsteam' || !steam.path) {
    await shell.openExternal(kind === 'getsteam' || !id ? 'https://store.steampowered.com/about/' : `https://store.steampowered.com/app/${id}/`);
    return true;
  }
  await shell.openExternal(routes[kind]);
  return true;
});

/* ---------- other games & apps (Roblox, Minecraft, Xbox, Google Play Games, Epic, streaming) ---------- */
const apps = require('./apps');
ipcMain.handle('apps:scan', (_e, force) => apps.scan(!!force));
ipcMain.handle('apps:launch', (_e, key) => apps.launch(key));
// Microsoft Store product page (store ids are 12 letters/numbers)
ipcMain.handle('ms:open', async (_e, id) => {
  id = String(id || '').toUpperCase();
  if (!/^[0-9A-Z]{12}$/.test(id)) return false;
  try { await shell.openExternal(`ms-windows-store://pdp/?productid=${id}`); } catch (e) { await shell.openExternal(`https://apps.microsoft.com/detail/${id}`); }
  return true;
});

// websites GameSphere may open: shown in an in-app window (no DRM needed) or the default browser
const WEB = {
  youtube: { url: 'https://www.youtube.com/tv', inApp: true, ua: 'Mozilla/5.0 (Linux; Android 9; SHIELD Android TV Build/PPR1.180610.011) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 cobalt/22.lts.3 Starboard/13' },
  twitch: { url: 'https://www.twitch.tv', inApp: true },
  netflix: { url: 'https://www.netflix.com' }, disney: { url: 'https://www.disneyplus.com' }, spotify: { url: 'https://open.spotify.com' },
  prime: { url: 'https://www.primevideo.com' }, appletv: { url: 'https://tv.apple.com' }, crunchyroll: { url: 'https://www.crunchyroll.com' },
  stan: { url: 'https://www.stan.com.au' }, binge: { url: 'https://binge.com.au' }, paramount: { url: 'https://www.paramountplus.com' },
  kayo: { url: 'https://kayosports.com.au' }, applemusic: { url: 'https://music.apple.com' }, soundcloud: { url: 'https://soundcloud.com' },
  remoteplay: { url: 'https://remoteplay.dl.playstation.net/remoteplay/lang/en/index.html' }, googleplay: { url: 'https://play.google.com/googleplaygames' },
  roblox: { url: 'https://www.roblox.com/download' }, minecraft: { url: 'https://www.minecraft.net/download' }, xbox: { url: 'https://www.xbox.com/apps/xbox-app-for-pc' },
  epic: { url: 'https://store.epicgames.com/download' }, discord: { url: 'https://discord.com/download' }
};
let mediaWin = null;
function closeMedia() { if (mediaWin && !mediaWin.isDestroyed()) mediaWin.close(); mediaWin = null; if (win && !win.isDestroyed()) { win.show(); win.focus(); win.webContents.send('media:closed'); } }
ipcMain.handle('web:open', async (_e, id) => {
  const w = WEB[id]; if (!w) return false;
  if (!w.inApp) { await shell.openExternal(w.url); return 'browser'; }
  if (mediaWin && !mediaWin.isDestroyed()) mediaWin.close();
  mediaWin = new BrowserWindow({ fullscreen: true, backgroundColor: '#000', autoHideMenuBar: true, title: 'GameSphere 1', icon: path.join(__dirname, 'app', 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'media-preload.js'), contextIsolation: true, sandbox: false } });
  mediaWin.removeMenu();
  if (w.ua) mediaWin.webContents.setUserAgent(w.ua);
  mediaWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mediaWin.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.key === 'Home' || input.key === 'F1' || (input.key === 'Escape' && input.shift))) { event.preventDefault(); closeMedia(); }
  });
  mediaWin.on('closed', () => { mediaWin = null; if (win && !win.isDestroyed()) { win.show(); win.focus(); win.webContents.send('media:closed'); } });
  mediaWin.loadURL(w.url);
  return 'app';
});
ipcMain.on('media:close', closeMedia);
ipcMain.on('media:key', (_e, key) => {
  if (!mediaWin || mediaWin.isDestroyed()) return;
  const keyCode = String(key);
  mediaWin.webContents.sendInputEvent({ type: 'keyDown', keyCode });
  mediaWin.webContents.sendInputEvent({ type: 'keyUp', keyCode });
});
ipcMain.on('app:zoom', (_e, f) => { const z = Math.min(2, Math.max(0.8, Number(f) || 1)); if (win && !win.isDestroyed()) win.webContents.setZoomFactor(z); });

ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('update:get', () => updateState);
ipcMain.handle('update:check', async () => {
  if (!app.isPackaged || !autoUpdater) { send({ state: 'dev' }); return; }
  try { await autoUpdater.checkForUpdates(); } catch (e) { send({ state: 'error', message: String(e.message || e).slice(0, 200) }); }
});
ipcMain.on('update:install', () => { if (autoUpdater) autoUpdater.quitAndInstall(); });
ipcMain.on('app:quit', () => app.quit());

app.whenReady().then(() => {
  createWindow();
  setupUpdater();
  setTimeout(pollSteam, 1500);
});
app.on('window-all-closed', () => app.quit());
