'use strict';
/* friends (the same accounts and friend list as Dead Drop), invites, rooms open to anyone, and muting.
   Invites and open rooms go over the same free noticeboards as the parties, locked with their names. */
window.Social = (() => {
  const call = (name, body) => Menu.Acc.api('/rest/v1/rpc/' + name, { method: 'POST', token: Menu.Acc.session && Menu.Acc.session.access_token, body: body || {} });
  const clean = v => String(v || '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
  let list = [], invite = null, inbox = null, inboxFor = '', onChange = () => {};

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

  return { profile, friends, add, answer, remove, listen, deafen, send, open, look, stopLooking, openRooms, isMuted, mute, report,
    get list() { return list; }, get invite() { return invite && Date.now() - invite.at < 90000 ? invite : null; }, clearInvite() { invite = null; }, set onChange(f) { onChange = f; } };
})();
