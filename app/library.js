'use strict';
// GameSphere 1 - "your library": games only show on Home once you add them to your GameSphere Library.
// Keys: 'steam:<appid>', 'other:<key>' (Roblox, Minecraft, Google Play...), 'gd' (Game District).

const Lib = (() => {
  const listeners = new Set();
  const list = () => (user && Array.isArray(user.library)) ? user.library : [];
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  return {
    keys: list,
    has: k => list().includes(k),
    add(k, quiet) {
      if (!user || list().includes(k)) return false;
      user.library = [k, ...list()]; updateUser(user); emit();
      if (!quiet) toast('Added to your library', 'It now shows on your home screen.', 'library', 3500);
      return true;
    },
    remove(k) { if (!user) return; user.library = list().filter(x => x !== k); updateUser(user); emit(); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); }
  };
})();

// Steam / PC games found on this PC that you haven't added yet
function foundOnPc() {
  const out = [];
  for (const g of Games.installed()) if (!Lib.has('steam:' + g.id)) out.push({ kind: 'steam', key: 'steam:' + g.id, g });
  for (const g of Games.ownedList()) if (!Lib.has('steam:' + g.id)) out.push({ kind: 'steam', key: 'steam:' + g.id, g });
  for (const o of Others.games()) if (!Lib.has('other:' + o.key)) out.push({ kind: 'other', key: 'other:' + o.key, o });
  return out;
}
// what's in your library, in home-screen order
function libraryItems() {
  const installed = Games.installed().filter(g => Lib.has('steam:' + g.id));
  const owned = Games.ownedList().filter(g => Lib.has('steam:' + g.id));
  const others = Others.games().filter(o => Lib.has('other:' + o.key));
  return { steam: [...installed, ...owned], others, district: Lib.has('gd') };
}

/* ---------------- Game District: comes with GameSphere, but is downloaded from the Sphere Store ---------------- */
const District = (() => {
  const SIZE = 284e6;  // bytes
  const KEY = 'gs1.district';
  let st = { state: 'none', got: 0 };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const listeners = new Set();
  let timer = null, speed = 0;
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) {} });
  function tick() {
    // download speed wobbles a little, like a real download
    speed = Math.max(6e6, Math.min(40e6, (speed || 18e6) + (Math.random() - 0.45) * 6e6));
    st.got = Math.min(SIZE, st.got + speed / 4);
    if (st.got >= SIZE) {
      clearInterval(timer); timer = null; st.state = 'installing'; save(); emit();
      setTimeout(() => { st.state = 'installed'; save(); emit(); toast('Game District is ready', 'Find it on your home screen and in your library.', 'check', 6000); Sound.success(); }, 2500);
    } else { save(); emit(); }
  }
  function download() {
    if (st.state === 'installed' || timer) return;
    st.state = 'downloading'; save(); emit();
    timer = setInterval(tick, 250);
  }
  if (st.state === 'downloading') setTimeout(download, 1500);   // carry on after a restart
  if (st.state === 'installing') { st.state = 'installed'; save(); }
  return {
    SIZE,
    get state() { return st.state; },
    get progress() { return Math.floor(st.got / SIZE * 100); },
    get got() { return st.got; },
    get speed() { return st.state === 'downloading' ? speed : 0; },
    download,
    cancel() { clearInterval(timer); timer = null; st = { state: 'none', got: 0 }; save(); emit(); },
    remove() { st = { state: 'none', got: 0 }; save(); emit(); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); }
  };
})();
