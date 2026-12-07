// Dev tool: run in several browser tabs of the same site to test rooms WITHOUT Supabase.
// Each tab pretends to be signed in, and "Supabase Realtime" is replaced by a BroadcastChannel between the tabs
// (presence_state when you join, presence_diff for joins/leaves, broadcast for messages).
// In each tab:  (0, eval)(await (await fetch('tools/p2p-harness.js')).text());  await __h.go('ROOM1', true /* first tab creates */)
(() => {
  const D = window.DD, id = 'tab' + Math.random().toString(36).slice(2, 8);
  class BCRT {
    constructor() { this.h = {}; }
    on(e, f) { this.h[e] = f; }
    async connect() { window.__h.connects = (window.__h.connects || 0) + 1; }
    async join(name) { this.name = name; this.members = {}; this.bc = new BroadcastChannel('dd-test-' + name); this.bc.onmessage = ev => this.recv(ev.data); this.bc.postMessage({ t: 'hello', key: id }); }
    track(meta) { this.meta = meta; this.members[id] = meta; this.bc.postMessage({ t: 'track', key: id, meta }); this.state(); }
    state() { const s = {}; for (const k in this.members) s[k] = { metas: [this.members[k]] }; this.h.presence_state && this.h.presence_state(s); }
    recv(m) {
      if (m.t === 'hello') { if (this.meta) this.bc.postMessage({ t: 'track', key: id, meta: this.meta }); }
      else if (m.t === 'track') { const isNew = !this.members[m.key]; this.members[m.key] = m.meta; if (isNew) { this.h.presence_diff && this.h.presence_diff({ joins: { [m.key]: { metas: [m.meta] } } }); if (this.meta && m.key !== id) this.bc.postMessage({ t: 'track', key: id, meta: this.meta }); } }
      else if (m.t === 'bye') { const meta = this.members[m.key]; delete this.members[m.key]; if (meta) this.h.presence_diff && this.h.presence_diff({ leaves: { [m.key]: { metas: [meta] } } }); }
      else if (m.t === 'bc' && m.from !== id) { window.__h.viaSupabase = (window.__h.viaSupabase || 0) + 1; this.h.broadcast && this.h.broadcast({ event: m.ev, payload: m.p }); }
    }
    broadcast(ev, p) { if (ev !== 'rtc') window.__h.sentFallback = (window.__h.sentFallback || 0) + 1; this.bc.postMessage({ t: 'bc', ev, p, from: id }); return '1'; }
    close() { try { this.bc.postMessage({ t: 'bye', key: id }); this.bc.close(); } catch (e) {} }
  }
  D.Account.user = { id }; D.Account.profile = { username: id }; D.Account.session = { access_token: 'x' };
  D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; D.CONFIG.online = true; D.Net.makeRT = () => new BCRT();
  window.__h = {
    id,
    async go(code, create) { await D.Net.open(code, create, 10); return id; },
    status() { const N = D.Net; return { me: id, host: N.order()[0] === id, onSupabase: !!N.rt, members: Object.keys(N.members).sort(), direct: D.P2P.count(), fallbackSends: window.__h.sentFallback || 0, viaSupabase: window.__h.viaSupabase || 0, got: (window.__h.got || []).slice(-12) }; },
    send(ev, p) { D.Net.send(ev, p || {}); },
    leave() { D.Net.leave(); },
  };
  const old = D.Net.onMsg.bind(D.Net); D.Net.onMsg = (ev, p) => { (window.__h.got = window.__h.got || []).push(ev); return old(ev, p); };
  return id;
})();
