// Finds non-Steam games and apps on this PC (Roblox, Minecraft, Xbox/Microsoft Store games,
// Google Play Games, Epic Games, streaming apps, PS Remote Play...) and launches them.
const fs = require('fs');
const path = require('path');
const { execFile, spawn } = require('child_process');
const electron = () => { try { const e = require('electron'); return typeof e === 'object' ? e : {}; } catch (err) { return {}; } };

const PS_SCRIPT = `
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'SilentlyContinue'
$apps = @(Get-StartApps | ForEach-Object { @{ n = $_.Name; id = $_.AppID } })
$sh = New-Object -ComObject WScript.Shell
$play = @()
$dir = Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Google Play Games'
if (Test-Path $dir) { Get-ChildItem $dir -Filter *.lnk | ForEach-Object { $l = $sh.CreateShortcut($_.FullName); $play += @{ n = $_.BaseName; lnk = $_.FullName; icon = ($l.IconLocation -split ',')[0] } } }
@{ apps = $apps; play = $play } | ConvertTo-Json -Depth 4 -Compress
`;

let launchMap = new Map();   // key -> how to launch (only things we found ourselves can be launched)
let last = { at: 0, data: null };
const iconCache = new Map();

function runPs() {
  return new Promise(res => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', PS_SCRIPT],
    { windowsHide: true, maxBuffer: 8 * 1024 * 1024, timeout: 30000 }, (err, out) => {
      try { res(JSON.parse(String(out).trim())); } catch (e) { res({ apps: [], play: [] }); }
    }));
}
const arr = v => Array.isArray(v) ? v : v ? [v] : [];

function iconData(file) {
  if (!file) return '';
  if (iconCache.has(file)) return iconCache.get(file);
  let url = '';
  const { nativeImage } = electron();
  try { if (nativeImage && fs.existsSync(file)) { let img = nativeImage.createFromPath(file); if (!img.isEmpty()) { const s = img.getSize(); if (s.width > 256) img = img.resize({ width: 256 }); url = img.toDataURL(); } } } catch (e) {}
  iconCache.set(file, url);
  return url;
}

function epicGames() {
  const dir = 'C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests';
  const out = [];
  try {
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.item'))) {
      try {
        const m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        if (!m.DisplayName || !m.AppName || (m.AppCategories || []).includes('plugins')) continue;
        out.push({ name: m.DisplayName, app: m.AppName, size: m.InstallSize || 0 });
      } catch (e) {}
    }
  } catch (e) {}
  return out;
}

async function scan(force) {
  if (!force && last.data && Date.now() - last.at < 60000) return last.data;
  const ps = await runPs();
  const map = new Map();
  const apps = arr(ps.apps).filter(a => a && a.n && a.id).map(a => { const key = 'app:' + a.id; map.set(key, { type: 'app', id: a.id }); return { key, name: a.n, id: a.id }; });
  const play = arr(ps.play).filter(p => p && p.lnk).map(p => { const key = 'play:' + p.n; map.set(key, { type: 'lnk', path: p.lnk }); return { key, name: p.n, icon: iconData(p.icon) }; });
  const epic = epicGames().map(e => { const key = 'epic:' + e.app; map.set(key, { type: 'url', url: `com.epicgames.launcher://apps/${encodeURIComponent(e.app)}?action=launch&silent=true` }); return { key, name: e.name, size: e.size }; });
  launchMap = map;
  last = { at: Date.now(), data: { apps, play, epic } };
  return last.data;
}

async function launch(key) {
  const spec = launchMap.get(String(key));
  if (!spec) return false;
  const { shell } = electron();
  if (!shell) return false;
  if (spec.type === 'app') spawn('explorer.exe', ['shell:AppsFolder\\' + spec.id], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  else if (spec.type === 'lnk') { const err = await shell.openPath(spec.path); if (err) return false; }
  else if (spec.type === 'url') await shell.openExternal(spec.url);
  return true;
}

module.exports = { scan, launch };
