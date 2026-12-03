'use strict';
// GameSphere for iPhone & iPad. Inside the native app (Capacitor) this finds App Store games installed on the device
// (iOS only lets an app check games it lists in advance, by the link each game registers) and opens them or their App Store page.

const IOS_APP = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const IS_IOS = IOS_APP || /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const IosGames = (() => {
  const L = IOS_APP && window.Capacitor.Plugins && window.Capacitor.Plugins.AppLauncher;
  let installed = new Set();
  const listeners = new Set();
  async function scan() {
    if (!L) return;
    const s = new Set();
    for (const g of IOS_CATALOG) {
      try { const r = await L.canOpenUrl({ url: g.scheme + '://' }); if (r && r.value) s.add(g.id); } catch (e) {}
    }
    const changed = [...s].join() !== [...installed].join();
    installed = s;
    if (changed) listeners.forEach(f => f());
  }
  if (L) { scan(); document.addEventListener('visibilitychange', () => { if (!document.hidden) scan(); }); }
  const storeUrl = g => (L ? 'itms-apps' : 'https') + `://apps.apple.com/app/id${g.id}`;
  const entry = g => ({ key: 'ios:' + g.id, name: g.name, source: 'App Store', icon: g.icon, installed: installed.has(g.id), launch: 'ios:' + g.id, desc: g.desc, dev: g.dev, genres: [g.genre], isOther: true, ios: g, free: g.free });
  return {
    get native() { return !!L; },
    all: () => IOS_CATALOG.map(entry),
    installedGames: () => IOS_CATALOG.filter(g => installed.has(g.id)).map(entry),
    get: key => { const g = IOS_CATALOG.find(x => 'ios:' + x.id === key); return g ? entry(g) : null; },
    async open(key) {
      const g = IOS_CATALOG.find(x => 'ios:' + x.id === key);
      if (!g || !L) return false;
      try { await L.openUrl({ url: g.scheme + '://' }); return true; } catch (e) { return false; }
    },
    store(key) {
      const g = IOS_CATALOG.find(x => 'ios:' + x.id === key); if (!g) return;
      if (L) L.openUrl({ url: storeUrl(g) }).catch(() => window.open(`https://apps.apple.com/app/id${g.id}`, '_blank'));
      else window.open(storeUrl(g), '_blank');
    },
    scan,
    onChange(f) { listeners.add(f); return () => listeners.delete(f); }
  };
})();
