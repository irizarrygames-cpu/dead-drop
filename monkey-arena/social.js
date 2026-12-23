'use strict';
/* friends (the same accounts and friend list as Dead Drop), invites, rooms open to anyone, and muting.
   Invites and open rooms go over the same free noticeboards as the parties, locked with their names. */
window.Social = (() => {
  const call = (name, body) => Menu.Acc.api('/rest/v1/rpc/' + name, { method: 'POST', token: Menu.Acc.session && Menu.Acc.session.access_token, body: body || {} });
  const clean = v => String(v || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
  let list = [], invite = null, inbox = null, inboxFor = '', onChange = () => {};
  /* messages between friends, kept on this device (the last 40 with each). Nothing rude or personal is sent or shown */
  const all = () => { try { const v = JSON.parse(localStorage.getItem('bh_dm')); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const keep = v => { try { localStorage.setItem('bh_dm', JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const thread = name => all()[clean(name).toLowerCase()] || [];
  function note(name, entry) { const v = all(), k = clean(name).toLowerCase(); v[k] = (v[k] || []).concat([entry]).slice(-40); keep(v); }
  const unread = name => thread(name).filter(m => !m.me && !m.read).length;
  const unreadAll = () => Object.values(all()).reduce((n, l) => n + l.filter(m => !m.me && !m.read).length, 0);
  function markRead(name) { const v = all(), k = clean(name).toLowerCase(); (v[k] || []).forEach(m => { m.read = true; }); keep(v); }
  const isFriend = async name => { const has = () => list.some(f => f.name.toLowerCase() === name.toLowerCase() && f.status === 'accepted'); if (!has()) { try { await friends(); } catch (e) { return false; } } return has(); };
  async function received(m) {
    const from = clean(m.from); if (!from || isMuted(from) || !(await isFriend(from))) return;
    const ok = Clean.clean(m.text); if (!ok.ok || typeof m.id !== 'string' || thread(from).some(q => q.id === m.id)) return;
    note(from, { id: m.id.slice(0, 20), me: false, text: ok.text, at: Date.now() }); onChange(from);
    try { const back = await channel('inbox-' + from.toLowerCase(), () => {}); await back.send({ t: 'ack', from: Menu.Acc.name, id: m.id }); setTimeout(() => back.close(), 800); } catch (e) { /* they will see no tick */ }
  }
  /* returns why it could not be sent, or '' */
  async function message(name, raw) {
    const ok = Clean.clean(raw); if (!ok.ok) return ok.why === 'empty' ? ' ' : 'That message cannot be sent';
    if (!(await isFriend(clean(name)))) return 'You can only chat with friends';
    const id = Math.random().toString(36).slice(2, 12);
    try { const line = await channel('inbox-' + clean(name).toLowerCase(), () => {}); await line.send({ t: 'dm', from: Menu.Acc.name, text: ok.text, id }); setTimeout(() => line.close(), 800); } catch (e) { return 'No internet connection'; }
    note(name, { id, me: true, text: ok.text, at: Date.now(), got: false }); return '';
  }
  function delivered(m) { const v = all(), k = clean(m.from).toLowerCase(); const q = (v[k] || []).find(x => x.me && x.id === m.id); if (q) { q.got = true; keep(v); onChange(clean(m.from)); } }

  /* a player needs a name on file before anyone can find them */
  async function profile() {
    const a = Menu.Acc; if (!a.session || !a.session.user) return;
    try { await a.api('/rest/v1/profiles?on_conflict=id', { method: 'POST', token: a.session.access_token, prefer: 'resolution=ignore-duplicates,return=minimal', body: { id: a.session.user.id, username: a.name } }); } catch (e) { /* already there */ }
  }
  async function friends() {
    const rows = await call('list_friends'); list = (Array.isArray(rows) ? rows : []).map(r => ({ name: clean(r.username), status: r.status === 'accepted' ? 'accepted' : 'pending', incoming: !!r.incoming })).filter(r => r.name); return list;
  }
  const add = name => call('send_friend_request', { friend_name: clean(name) });
  const answer = (name, yes) => call('respond_friend_request', { friend_name: clean(name), accept: !!yes });
  const remove = name => call('remove_friend', { friend_name: clean(name) });

  /* ---------- invites ---------- */
  async function listen() {
    const me = Menu.Acc.name; if (!me || inboxFor === me) return; if (inbox) inbox.close(); inboxFor = me;
    try {
      inbox = await channel('inbox-' + me.toLowerCase(), async m => {
        if (m.t === 'dm') return received(m);
        if (m.t === 'ack') return delivered(m);
        if (m.t !== 'invite' || !/^[A-Z0-9]{5}$/.test(m.code)) return; const from = clean(m.from);
        if (!list.some(f => f.name === from)) { try { await friends(); } catch (e) { return; } }
        if (!list.some(f => f.name === from && f.status === 'accepted')) return;          /* only real friends can reach you */
        invite = { from, code: m.code, at: Date.now() }; onChange();
      }, () => { inbox = null; inboxFor = ''; });
    } catch (e) { inboxFor = ''; }
  }
  function deafen() { if (inbox) inbox.close(); inbox = null; inboxFor = ''; invite = null; list = []; }
  async function send(name, code) {
    const line = await channel('inbox-' + clean(name).toLowerCase(), () => {});
    await line.send({ t: 'invite', from: Menu.Acc.name, code }); setTimeout(() => line.close(), 800);
  }

  /* ---------- rooms open to anyone ---------- */
  let shout = null, shoutT = 0, browse = null, rooms = new Map();
  async function open(on) {
    clearInterval(shoutT); if (shout) { shout.close(); shout = null; }
    if (!on) return;
    shout = await channel('public-v1', () => {});
    const tell = () => { if (!Party.on || !Party.host || !Party.random) { open(false); return; } shout && shout.send({ t: 'room', code: Party.code, n: Party.members().length, name: Party.myName() }); };
    shoutT = setInterval(tell, 2500); tell();
  }
  async function look() {
    stopLooking(); rooms = new Map();
    browse = await channel('public-v1', m => {
      if (m.t !== 'room' || !/^[A-Z0-9]{5}$/.test(m.code)) return; const n = Math.max(1, Math.min(5, m.n | 0)), had = rooms.get(m.code);
      rooms.set(m.code, { code: m.code, n, name: clean(m.name) || 'chimp', at: Date.now() }); if (!had || had.n !== n) onChange();
    });
  }
  function stopLooking() { if (browse) browse.close(); browse = null; }
  const openRooms = () => [...rooms.values()].filter(r => Date.now() - r.at < 7000 && r.n < 5).slice(0, 8);

  /* ---------- muting and reporting ---------- */
  const muted = () => { try { const v = JSON.parse(localStorage.getItem('bh_muted')); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const isMuted = name => muted().includes(name);
  function mute(name) { const l = muted(), i = l.indexOf(name); if (i >= 0) l.splice(i, 1); else l.push(name); try { localStorage.setItem('bh_muted', JSON.stringify(l.slice(-60))); } catch (e) { /* storage blocked */ } return i < 0; }
  async function report(name, lines) {
    mute(name) || mute(name);          /* reporting always leaves them muted */
    await call('report_bug', { p_msg: 'Banana Bandits report about ' + clean(name) + ': ' + String(lines || '').slice(0, 600), p_info: 'chat report' });
  }

  return { thread, message, unread, unreadAll, markRead, profile, friends, add, answer, remove, listen, deafen, send, open, look, stopLooking, openRooms, isMuted, mute, report,
    get list() { return list; }, get invite() { return invite && Date.now() - invite.at < 90000 ? invite : null; }, clearInvite() { invite = null; }, set onChange(f) { onChange = f; } };
})();
