'use strict';
// GameSphere Friends (like the PS5's Game Base). Players are the users on this GameSphere for now;
// friends on other consoles need the GameSphere Network (an online server), which comes later.

const Friends = {
  // change several users at once, then reload the signed-in user
  edit(fn) {
    const all = DB.users();
    const byId = id => all.find(u => u.id === id);
    fn(byId);
    for (const u of all) { u.friends = [...new Set(u.friends || [])]; u.requests = [...new Set(u.requests || [])]; u.sent = [...new Set(u.sent || [])]; }
    DB.saveUsers(all);
    if (user) Object.assign(user, byId(user.id));
  },
  of: u => (u.friends || []),
  relation(other) {
    if (!user || !other) return 'none';
    if ((user.friends || []).includes(other.id)) return 'friend';
    if ((user.requests || []).includes(other.id)) return 'incoming';
    if ((user.sent || []).includes(other.id)) return 'sent';
    return 'none';
  },
  request(id) { this.edit(get => { const me = get(user.id), them = get(id); if (!them) return; them.requests = [...(them.requests || []), me.id]; me.sent = [...(me.sent || []), id]; }); },
  cancel(id) { this.edit(get => { const me = get(user.id), them = get(id); if (them) them.requests = (them.requests || []).filter(x => x !== me.id); me.sent = (me.sent || []).filter(x => x !== id); }); },
  accept(id) { this.edit(get => { const me = get(user.id), them = get(id); if (!them) return; me.friends = [...(me.friends || []), id]; them.friends = [...(them.friends || []), me.id]; me.requests = (me.requests || []).filter(x => x !== id); them.sent = (them.sent || []).filter(x => x !== me.id); }); },
  decline(id) { this.edit(get => { const me = get(user.id), them = get(id); me.requests = (me.requests || []).filter(x => x !== id); if (them) them.sent = (them.sent || []).filter(x => x !== me.id); }); },
  remove(id) { this.edit(get => { const me = get(user.id), them = get(id); me.friends = (me.friends || []).filter(x => x !== id); if (them) them.friends = (them.friends || []).filter(x => x !== me.id); }); }
};

const friendsState = { tab: 0 };
Screens.friends = (el, arg) => {
  const from = (arg && arg.from) || { name: 'home' };
  setHeroBg(['#1e3a8a', '#040814']);
  el.innerHTML = `<div class="page friends-page">
    <div class="page-head"><div class="pi" style="--tg:linear-gradient(135deg,#22c1a6,#0b4d5c)">${ic('users')}</div><h1>Friends</h1>
      <div class="right"><span class="via">GameSphere Network</span>${avatarHtml(user.avatar, 'small')}<span class="clock"></span></div></div>
    <div class="fr-me">${avatarHtml(user.avatar)}<div><b>${esc(user.name)}</b><span class="online">● Online</span></div></div>
    <div class="subtabs"></div><div class="scroller fr-body"></div></div>
    <div class="hints"><span>${W('L1')}${W('R1')} Switch tabs</span><span>${G.x} Select</span><span>${G.o} Back</span></div>`;
  const others = () => DB.users().filter(u => u.id !== user.id);
  const lists = () => {
    const o = others();
    return [['Friends', o.filter(u => Friends.relation(u) === 'friend')],
      ['Friend Requests', o.filter(u => Friends.relation(u) === 'incoming')],
      ['Find Players', o.filter(u => ['none', 'sent'].includes(Friends.relation(u)))]];
  };
  const status = u => ({ friend: 'Friend · Offline', incoming: 'Wants to be your friend', sent: 'Request sent', none: 'On this GameSphere' })[Friends.relation(u)];
  const render = keep => {
    const L = lists();
    $('.subtabs', el).innerHTML = L.map((l, i) => `<div class="subtab focusable ${i === friendsState.tab ? 'on' : ''}" data-st="${i}">${l[0]}${i < 2 || l[1].length ? ` (${l[1].length})` : ''}</div>`).join('');
    $$('.subtab', el).forEach(s => {
      s.addEventListener('click', () => { friendsState.tab = +s.dataset.st; render(); });
      s.addEventListener('navfocus', () => { if (friendsState.tab !== +s.dataset.st) { friendsState.tab = +s.dataset.st; render(true); } });
    });
    const list = L[friendsState.tab][1], body = $('.fr-body', el);
    if (!list.length) {
      const m = [['No friends yet', 'Find players and send them a friend request. When they accept, they show up here and in Game District.'],
        ['No friend requests', 'When someone sends you a friend request, it shows up here.'],
        ['No other players yet', 'Add another user to this GameSphere to find them here. Friends on other GameSpheres are coming with the GameSphere Network.']][friendsState.tab];
      body.innerHTML = `<div class="empty"><div class="big">${ic('users')}</div><h2>${m[0]}</h2><p>${m[1]}</p>${friendsState.tab === 0 && others().length ? '<div class="btn primary focusable" data-find>Find players</div>' : ''}${friendsState.tab === 2 ? '<div class="btn primary focusable" data-adduser>Add a user</div>' : ''}</div>`;
      const f = $('[data-find]', body); if (f) f.addEventListener('click', () => { friendsState.tab = 2; render(); });
      const a = $('[data-adduser]', body); if (a) a.addEventListener('click', () => { user = null; go('create'); });
    } else {
      body.innerHTML = `<div class="fr-grid">${list.map(u => `<div class="fr-card focusable" data-u="${u.id}">${avatarHtml(u.avatar)}<b>${esc(u.name)}</b><span>${esc(status(u))}</span></div>`).join('')}</div>
        <div class="fr-note">${ic('info')} Friends on other GameSpheres are coming soon with the GameSphere Network.</div>`;
      $$('[data-u]', body).forEach(c => c.addEventListener('click', () => profile(DB.users().find(u => String(u.id) === c.dataset.u))));
    }
    if (keep) { focused = null; setFocus($(`[data-st="${friendsState.tab}"]`, el), true); }
  };
  const done = (msg, sub) => { closeOverlay(true); toast(msg, sub || '', 'users', 3000); render(); };
  const profile = u => {
    if (!u) return;
    const r = Friends.relation(u);
    const btns = {
      friend: [['Remove friend', () => { Friends.remove(u.id); done(`Removed ${u.name}`); }], ['Close', () => closeOverlay()]],
      incoming: [['Accept', () => { Sound.success(); Friends.accept(u.id); done(`You and ${u.name} are now friends`); }], ['Decline', () => { Friends.decline(u.id); done('Request declined'); }], ['Close', () => closeOverlay()]],
      sent: [['Cancel request', () => { Friends.cancel(u.id); done('Request cancelled'); }], ['Close', () => closeOverlay()]],
      none: [['Send friend request', () => { Sound.success(); Friends.request(u.id); done('Friend request sent', `${u.name} will see it next time they sign in.`); }], ['Close', () => closeOverlay()]]
    }[r];
    const ov = openOverlay('dialog', `<div class="dialog fr-dialog">${avatarHtml(u.avatar)}<h2>${esc(u.name)}</h2><p>${esc(status(u))}${u.created ? ' · Joined ' + esc(new Date(u.created).toLocaleDateString()) : ''}</p>
      <div class="actions">${btns.map((b, i) => `<div class="btn ${i ? '' : 'primary'} focusable" data-b="${i}">${esc(b[0])}</div>`).join('')}</div></div>`);
    $$('[data-b]', ov).forEach(b => b.addEventListener('click', () => btns[+b.dataset.b][1]()));
  };
  render();
  return {
    initialFocus: () => $('.fr-card', el) || $(`[data-st="${friendsState.tab}"]`, el),
    back: () => go(from.name, from.arg),
    handle(a) {
      if (a === 'l1' || a === 'r1') { const n = Math.max(0, Math.min(2, friendsState.tab + (a === 'r1' ? 1 : -1))); if (n !== friendsState.tab) { friendsState.tab = n; Sound.tab(); render(true); } return true; }
      return false;
    }
  };
};
