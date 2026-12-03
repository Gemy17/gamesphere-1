// Sets up the iOS app's Info.plist for GameSphere: landscape, full screen, no status bar,
// and the list of game links (URL schemes) iOS lets us check, so we can see which games are installed.
// Safe to run more than once.
const fs = require('fs');
const path = require('path');
const plistPath = path.join(__dirname, '..', 'ios', 'App', 'App', 'Info.plist');
const catalog = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'ioscatalog.js'), 'utf8');
const schemes = [...new Set([...catalog.matchAll(/"scheme":\s*"([^"]+)"/g)].map(m => m[1]))];
if (schemes.length > 50) throw new Error('iOS allows at most 50 schemes');

let p = fs.readFileSync(plistPath, 'utf8');
const setKey = (key, xml) => {
  const re = new RegExp(`\\s*<key>${key.replace(/[~]/g, '\\$&')}</key>\\s*(<array>[\\s\\S]*?</array>|<dict>[\\s\\S]*?</dict>|<[^>]+/>|<(string|integer)>[^<]*</\\2>)`);
  p = p.replace(re, '');
  p = p.replace(/\n<\/dict>\s*<\/plist>\s*$/, `\n\t<key>${key}</key>\n\t${xml}\n</dict>\n</plist>\n`);
};
const landscape = '<array>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>\n\t</array>';
setKey('UISupportedInterfaceOrientations', landscape);
setKey('UISupportedInterfaceOrientations~ipad', landscape);
setKey('UIRequiresFullScreen', '<true/>');
setKey('UIStatusBarHidden', '<true/>');
setKey('UIViewControllerBasedStatusBarAppearance', '<false/>');
setKey('ITSAppUsesNonExemptEncryption', '<false/>');
setKey('UIRequiredDeviceCapabilities', '<array>\n\t\t<string>arm64</string>\n\t</array>');
setKey('LSApplicationQueriesSchemes', '<array>\n' + schemes.map(s => `\t\t<string>${s}</string>`).join('\n') + '\n\t</array>');
fs.writeFileSync(plistPath, p);
console.log(`Info.plist patched: landscape, full screen, ${schemes.length} game schemes`);
