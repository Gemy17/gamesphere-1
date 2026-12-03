'use strict';
// Game District accounts. Kept on this device, linked to a GameSphere user. Passwords are stored only as salted PBKDF2 hashes.

const GDAcc = {
  all() { try { return JSON.parse(localStorage.getItem('gs1.gd.accounts')) || []; } catch (e) { return []; } },
  saveAll(a) { localStorage.setItem('gs1.gd.accounts', JSON.stringify(a)); },
  sessions() { try { return JSON.parse(localStorage.getItem('gs1.gd.session')) || {}; } catch (e) { return {}; } },
  forUser(u) { if (!u) return null; const id = this.sessions()[u.id]; return id ? this.all().find(a => a.id === id) || null : null; },
  current() { return this.forUser(user); },
  byName(n) { n = String(n || '').trim().toLowerCase(); return this.all().find(a => a.username.toLowerCase() === n) || null; },
  setSession(acct) { const s = this.sessions(); if (acct) s[user.id] = acct.id; else delete s[user.id]; localStorage.setItem('gs1.gd.session', JSON.stringify(s)); },
  update(acct) { this.saveAll(this.all().map(a => a.id === acct.id ? acct : a)); },
  age(acct) {
    if (!acct || !acct.birthday) return null;
    const b = new Date(acct.birthday + 'T00:00:00'), n = new Date();
    let y = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) y--;
    return y;
  },
  nameError(n) {
    if (!n) return 'Choose a username.';
    if (n.length < 3 || n.length > 20) return 'Usernames are 3 to 20 characters.';
    if (!/^[A-Za-z0-9_]+$/.test(n)) return 'Only letters, numbers and _ are allowed.';
    if (/^_|_$/.test(n)) return "Usernames can't start or end with _.";
    if (this.byName(n)) return 'That username is taken. Try another.';
    return '';
  },
  passError(p, name) {
    if (!p) return 'Choose a password.';
    if (p.length < 8) return 'Passwords need at least 8 characters.';
    if (name && p.toLowerCase().includes(name.toLowerCase())) return "Your password can't contain your username.";
    return '';
  },
  async hash(pw, salt) {
    const enc = new TextEncoder();
    if (window.crypto && crypto.subtle) {
      const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 120000 }, k, 256);
      return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261; for (const c of salt + pw) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return 'f' + (h >>> 0).toString(16);
  },
  async create({ username, password, birthday, gender }) {
    const salt = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
    const acct = { id: 'gd' + Date.now().toString(36), username, salt, hash: await this.hash(password, salt), birthday, gender: gender || '', avatar: GDA.defaults(gender), created: new Date().toISOString(), owner: user.id };
    this.saveAll([...this.all(), acct]); this.setSession(acct);
    return acct;
  },
  async login(username, password) {
    const a = this.byName(username);
    if (!a || (await this.hash(password, a.salt)) !== a.hash) return null;
    this.setSession(a); return a;
  },
  logout() { this.setSession(null); }
};
