// Game District Builder - desktop shell (Electron). Opens the editor and handles files, publishing and the
// shared Game District folder (%APPDATA%/Game District) that GameSphere reads published experiences from.
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let win;
const gdDir = () => path.join(app.getPath('appData'), 'Game District');
const expDir = () => path.join(gdDir(), 'experiences');

function createWindow() {
  win = new BrowserWindow({
    width: 1500, height: 920, minWidth: 1000, minHeight: 640,
    backgroundColor: '#14121f', title: 'Game District Builder', autoHideMenuBar: true,
    icon: path.join(__dirname, 'app', 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.removeMenu();
  win.maximize();
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  // unsaved changes: the page blocks unloading, we ask
  win.webContents.on('will-prevent-unload', e => {
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Close without saving', 'Cancel'], defaultId: 1, cancelId: 1, title: 'Game District Builder', message: 'You have unsaved changes.', detail: 'Close anyway? Your changes since the last save will be lost.' });
    if (r === 0) e.preventDefault();
  });
  // links open in the real browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

const FILTERS = { place: [{ name: 'Game District place', extensions: ['gdplace'] }], gdx: [{ name: 'Game District experience', extensions: ['gdx'] }] };

ipcMain.handle('file:open', async (_e, kinds) => {
  const filters = kinds === 'import'
    ? [{ name: 'Things to import', extensions: ['obj', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'lua', 'luau', 'txt', 'rbxmx', 'rbxlx', 'gdplace', 'gdx'] }]
    : [{ name: 'Game District places', extensions: ['gdplace', 'gdx', 'json', 'rbxlx', 'rbxmx'] }];
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters });
  if (r.canceled || !r.filePaths[0]) return null;
  return readFile(r.filePaths[0]);
});
ipcMain.handle('file:read', (_e, p) => readFile(p));
function readFile(p) {
  const st = fs.statSync(p); if (st.size > 60e6) throw new Error('That file is too big (over 60 MB).');
  const ext = path.extname(p).toLowerCase().slice(1);
  const bin = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext);
  const data = fs.readFileSync(p);
  return { path: p, name: path.basename(p), ext, text: bin ? null : data.toString('utf8'), dataUrl: bin ? `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${data.toString('base64')}` : null };
}
ipcMain.handle('file:save', async (_e, { path: p, text, kind, suggested }) => {
  if (!p) {
    const r = await dialog.showSaveDialog(win, { defaultPath: suggested || 'My Experience.gdplace', filters: FILTERS[kind || 'place'] });
    if (r.canceled || !r.filePath) return null;
    p = r.filePath;
  }
  const tmp = p + '.tmp';
  fs.writeFileSync(tmp, text); fs.renameSync(tmp, p);
  return { path: p, name: path.basename(p) };
});

// publishing to Game District: one JSON file per experience in the shared folder
ipcMain.handle('gd:publish', (_e, json) => {
  const x = JSON.parse(json);
  if (!x || x.format !== 'gdplace' || !x.tree) throw new Error('Nothing to publish.');
  const id = String(x.id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || ('exp-' + Date.now());
  x.id = id; x.updated = Date.now();
  fs.mkdirSync(expDir(), { recursive: true });
  const f = path.join(expDir(), id + '.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify(x)); fs.renameSync(f + '.tmp', f);
  return { id, path: f };
});
ipcMain.handle('gd:unpublish', (_e, id) => { const f = path.join(expDir(), String(id).replace(/[^a-z0-9-]/gi, '') + '.json'); if (fs.existsSync(f)) fs.unlinkSync(f); return true; });
ipcMain.handle('gd:published', () => {
  try { return fs.readdirSync(expDir()).filter(n => n.endsWith('.json')).map(n => { try { const x = JSON.parse(fs.readFileSync(path.join(expDir(), n), 'utf8')); return { id: x.id, name: x.name, updated: x.updated }; } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; }
});
ipcMain.handle('gd:profile', () => { try { return JSON.parse(fs.readFileSync(path.join(gdDir(), 'profile.json'), 'utf8')); } catch (e) { return null; } });
ipcMain.handle('gd:folder', () => { fs.mkdirSync(expDir(), { recursive: true }); return shell.openPath(gdDir()); });
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.on('app:title', (_e, t) => { if (win) win.setTitle(String(t || 'Game District Builder')); });
