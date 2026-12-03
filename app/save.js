'use strict';
// Keeps everything GameSphere saves (every localStorage key that starts with "gs1.": users, Game District
// accounts and avatars, obby progress, library, settings) safe when the app or the device is switched off.
//  - Desktop app: on every change a full copy is written to a save file by the main process (synchronous,
//    flushed to disk), and on start the newest copy wins.
//  - Web / phone: a copy goes to IndexedDB, the browser is asked to keep this site's storage for good, and
//    if the browser ever drops localStorage the copy is put back.
const GSave = (() => {
  const P = 'gs1.', STAMP = 'gs1.~saved';
  const ls = window.localStorage, proto = Storage.prototype;
  const rawSet = proto.setItem, rawRemove = proto.removeItem, rawClear = proto.clear;
  const desk = window.gs && window.gs.save;
  let timer = null, writing = false;

  function snap() {
    const data = {};
    for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && k.startsWith(P) && k !== STAMP) data[k] = ls.getItem(k); }
    return data;
  }
  function apply(data, replace) {
    let n = 0;
    if (replace) for (const k of Object.keys(snap())) if (!(k in data)) { rawRemove.call(ls, k); n++; }
    for (const k in data) if (k.startsWith(P) && typeof data[k] === 'string' && ls.getItem(k) !== data[k]) { rawSet.call(ls, k, data[k]); n++; }
    return n;
  }
  const stampOf = () => +(ls.getItem(STAMP) || 0);

  /* ---------- IndexedDB (web) ---------- */
  function idb() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no idb'));
      const r = indexedDB.open('gamesphere-save', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function idbGet() { const db = await idb(); return new Promise(res => { const q = db.transaction('kv').objectStore('kv').get('save'); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }
  async function idbPut(v) { const db = await idb(); return new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, 'save'); tx.oncomplete = () => res(true); tx.onerror = () => res(false); }); }

  /* ---------- writing ---------- */
  function flush() {
    clearTimeout(timer); timer = null;
    if (writing) return; writing = true;
    try {
      const t = Date.now(); rawSet.call(ls, STAMP, String(t));
      const body = JSON.stringify({ app: 'GameSphere', v: 1, t, data: snap() });
      if (desk) desk.write(body); else idbPut(body).catch(() => {});
    } catch (e) { /* storage full or blocked: nothing else to do */ }
    writing = false;
  }
  const later = () => { if (!timer) timer = setTimeout(flush, 120); };
  proto.setItem = function (k, v) { rawSet.call(this, k, v); if (this === ls && String(k).startsWith(P) && k !== STAMP) later(); };
  proto.removeItem = function (k) { rawRemove.call(this, k); if (this === ls && String(k).startsWith(P) && k !== STAMP) later(); };
  proto.clear = function () { rawClear.call(this); if (this === ls) later(); };
  addEventListener('pagehide', () => { if (timer) flush(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) flush(); });
  addEventListener('beforeunload', () => { if (timer) flush(); });

  /* ---------- reading back on start ---------- */
  function parse(t) { try { const o = JSON.parse(t); return o && o.data && typeof o.data === 'object' ? o : null; } catch (e) { return null; } }
  if (desk) {
    // synchronous, so the rest of the app starts with the restored data
    const o = parse(desk.load() || '');
    if (o && (o.t > stampOf() || !ls.getItem('gs1.users'))) { apply(o.data, true); rawSet.call(ls, STAMP, String(o.t)); }
    else if (!o && Object.keys(snap()).length) flush();
  } else {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist().catch(() => {}); }); } catch (e) {}
    idbGet().then(t => {
      const o = t && parse(t);
      if (o && o.t > stampOf() && apply(o.data, !ls.getItem('gs1.users'))) { rawSet.call(ls, STAMP, String(o.t)); location.reload(); }
      else if (!o || o.t < stampOf()) flush();
    }).catch(() => {});
  }

  /* ---------- manual backup file (Settings) ---------- */
  function exportFile() {
    flush();
    const body = JSON.stringify({ app: 'GameSphere', v: 1, t: Date.now(), data: snap() });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    a.download = `GameSphere-save-${new Date().toISOString().slice(0, 10)}.gssave`; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function importFile() {
    return new Promise((res, rej) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.gssave,.json,application/json';
      inp.onchange = () => {
        const f = inp.files && inp.files[0]; if (!f) return res(false);
        f.text().then(t => { const o = parse(t); if (!o || o.app !== 'GameSphere') return rej(new Error("That isn't a GameSphere save file.")); apply(o.data, true); flush(); res(true); }, rej);
      };
      inp.click();
    });
  }
  return { flush, exportFile, importFile, snapshot: snap };
})();
