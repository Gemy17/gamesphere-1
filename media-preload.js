// Runs inside the YouTube / Twitch window: lets a controller drive the page and return to GameSphere.
const { ipcRenderer } = require('electron');
const MAP = { 0: 'Enter', 1: 'Escape', 12: 'Up', 13: 'Down', 14: 'Left', 15: 'Right', 3: 'Space' };
let prev = {}, rep = {};
function poll(t) {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  const now = {};
  for (const gp of pads) {
    gp.buttons.forEach((b, i) => { if (b.pressed) now['b' + i] = true; });
    const [x = 0, y = 0] = gp.axes;
    if (y < -0.55) now.b12 = true; if (y > 0.55) now.b13 = true; if (x < -0.55) now.b14 = true; if (x > 0.55) now.b15 = true;
  }
  for (const k in now) {
    const i = +k.slice(1);
    const fresh = !prev[k];
    if (fresh || ([12, 13, 14, 15].includes(i) && t > rep[k])) {
      rep[k] = t + (fresh ? 420 : 130);
      if (i === 16 || i === 8) { if (fresh) ipcRenderer.send('media:close'); }
      else if (MAP[i]) ipcRenderer.send('media:key', MAP[i]);
    }
  }
  prev = now;
  requestAnimationFrame(poll);
}
requestAnimationFrame(poll);
