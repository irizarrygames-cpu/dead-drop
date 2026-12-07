// Dev tool: run in two browser tabs of the same site to test direct player-to-player links without Supabase.
// Each tab pretends to be signed in, and "Supabase" is replaced by a BroadcastChannel between the tabs.
// Tab 1:  eval(await (await fetch('tools/p2p-harness.js')).text()); await __h.go('TEST1', true)
// Tab 2:  eval(await (await fetch('tools/p2p-harness.js')).text()); await __h.go('TEST1', false)
(() => {
  const D = window.DD, id = 'tab' + Math.random().toString(36).slice(2, 8);
  class BCRT {
    constructor() { this.h = {}; this.sentCount = 0; }
    on(e, f) { this.h[e] = f; }
    async connect() {}
    async join(name) { this.name = name; this.key = id; this.members = {}; this.bc = new BroadcastChannel('dd-test-' + name); this.bc.onmessage = ev => this.recv(ev.data); this.bc.postMessage({ t: 'hello', key: id }); }
    track(meta) { this.meta = meta; this.members[id] = meta; this.bc.postMessage({ t: 'track', key: id, meta }); this.state(); }
    state() { const s = {}; for (const k in this.members) s[k] = { metas: [this.members[k]] }; this.h.presence_state && this.h.presence_state(s); }
    recv(m) {
      if (m.t === 'hello') { if (this.meta) this.bc.postMessage({ t: 'track', key: id, meta: this.meta }); }
      else if (m.t === 'track') { const isNew = !this.members[m.key]; this.members[m.key] = m.meta; if (isNew && this.meta && m.key !== id) this.bc.postMessage({ t: 'track', key: id, meta: this.meta }); this.state(); }
      else if (m.t === 'bye') { delete this.members[m.key]; this.state(); }
      else if (m.t === 'bc' && m.from !== id) { window.__h.viaSupabase = (window.__h.viaSupabase || 0) + 1; this.h.broadcast && this.h.broadcast({ event: m.ev, payload: m.p }); }
    }
    broadcast(ev, p) { this.sentCount++; if (ev !== 'rtc') window.__h.sentFallback = (window.__h.sentFallback || 0) + 1; this.bc.postMessage({ t: 'bc', ev, p, from: id }); return '1'; }
    close() { try { this.bc.postMessage({ t: 'bye', key: id }); this.bc.close(); } catch (e) {} }
  }
  D.Account.user = { id }; D.Account.profile = { username: id }; D.Account.session = { access_token: 'x' };
  D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; D.CONFIG.online = true; D.Net.makeRT = () => new BCRT();
  window.__h = {
    id,
    async go(code, create) { await D.Net.open(code, create, 10); return id; },
    status() { return { me: id, members: Object.keys(D.Net.members), direct: D.P2P.count(), peers: Object.fromEntries(Object.entries(D.P2P.peers).map(([k, r]) => [k, { open: r.open, fast: r.fast && r.fast.readyState, safe: r.safe && r.safe.readyState }])), fallbackSends: window.__h.sentFallback || 0, viaSupabase: window.__h.viaSupabase || 0, got: window.__h.got || [] }; },
    send(ev, p) { D.Net.send(ev, p || {}); },
  };
  const old = D.Net.onMsg.bind(D.Net); D.Net.onMsg = (ev, p) => { (window.__h.got = window.__h.got || []).push(ev); return old(ev, p); };
  return id;
})();
