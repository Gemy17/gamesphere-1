// Copies the shared Game District engine from GameSphere (../app) into the Builder (app/engine),
// so both apps always run games exactly the same way.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'app'), dst = path.join(__dirname, 'app', 'engine');
const files = ['vendor/three.min.js', 'vendor/fengari-web.js', 'vendor/fengari.LICENSE.txt', 'vendor/OBJLoader.js', 'vendor/TransformControls.js',
  'avatar-items.js', 'avatar3d.js', 'gdlua.js', 'gdengine.js', 'gdgame.js', 'gdobby.js', 'gdengine.css', 'assets/district/logo.png'];
for (const f of files) {
  const to = path.join(dst, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(src, f), to);
}
// app icon
const icon = path.join(__dirname, '..', 'build', 'icon.png');
fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'app', 'assets'), { recursive: true });
if (!fs.existsSync(path.join(__dirname, 'build', 'icon.png'))) fs.copyFileSync(icon, path.join(__dirname, 'build', 'icon.png'));
if (!fs.existsSync(path.join(__dirname, 'app', 'assets', 'icon.png'))) fs.copyFileSync(icon, path.join(__dirname, 'app', 'assets', 'icon.png'));
console.log('Engine synced:', files.length, 'files');
