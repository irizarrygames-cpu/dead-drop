// Friend-screen smoothness: snapshots arrive late, bunched up or out of order; zombies must keep moving forward, not freeze or jump back.
// Usage: node tools/lag-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const HUB = {};      // room name -> [clients]
function makeRT(uid) {
  return () => {
    const rt = { h: {}, key: null, name: null, meta: null,
      on(e, f) { this.h[e] = f; }, async connect() {}, look() {},
      async join(name, key) { this.name = name; this.key = key || uid; (HUB[name] = HUB[name] || []).push(this); setTimeout(() => this.state(), 1); },
      state() { const s = {}; for (const c of HUB[this.name] || []) if (c.meta) s[c.key] = { metas: [c.meta] }; this.h.presence_state && this.h.presence_state(s); },
      track(meta) { this.meta = meta; for (const c of HUB[this.name] || []) c.state(); },
      broadcast(ev, p) { const data = JSON.stringify(p); for (const c of HUB[this.name] || []) if (c !== this) setTimeout(() => c.h.broadcast && c.h.broadcast({ event: ev, payload: JSON.parse(data) }), 1); return '1'; },
      close() { const a = HUB[this.name] || []; const i = a.indexOf(this); if (i >= 0) a.splice(i, 1); for (const c of a) c.state(); },
    };
    return rt;
  };
}
function boot(uid) {
  const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
  const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
  const store = {}, ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: 960, innerHeight: 540,
    document: { getElementById: el, createElement: el }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext('let __s = ' + (uid.charCodeAt(1) * 977 + 5) + '; Math.random = () => { __s = (__s * 1664525 + 1013904223) >>> 0; return __s / 4294967296; };', ctx);
  vm.runInContext('(function(){' + SRC + '\n})();', ctx);
  const D = ctx.DD;
  D.CONFIG.askDifficulty = false; D.CONFIG.doorbell = 'supabase'; D.CONFIG.p2p = false; D.CONFIG.online = true; D.CONFIG.randomMaps = true;
  D.Account.user = { id: uid }; D.Account.profile = { username: 'player_' + uid }; D.Account.session = { access_token: 'x' }; D.Account.submitMode = async (...a) => { D.sent = (D.sent || []).concat([a]); }; D.Account.saveBank = () => {};
  D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; D.Net.makeRT = makeRT(uid); D.uid = uid;
  return D;
}
// run all the games a little, letting messages travel
async function play(games, sec, each) {
  for (let i = 0; i < sec * 10; i++) {
    for (const D of games) { for (let k = 0; k < 6; k++) { if (each) each(D); D.pwPick = null; D.pwPending = false; if (D.screen === 'play') D.tick(1 / 60, [D.idleInput()]); else { D.G.endT += 1 / 60; D.G.clearT += 1 / 60; D.Net.tick(1 / 60); } } }
    await sleep(3);
  }
}
const god = D => { const p = D.G.players[0]; if (p && !p.downed) { p.inv = 9; p.hp = 1e9; } };
const killAll = D => { god(D); if (D.Net.isHost()) for (const z of D.G.zs) if (!z.dead) { z.revived = true; D.killZombie(z, null); } };
async function room(mode, diff, n) {
  for (const k in HUB) delete HUB[k];
  const games = ['aa', 'bb', 'cc'].slice(0, n || 2).map(boot); const [A] = games;
  A.Net.diff = diff; await A.Net.open('ROOM1', true, 4); A.Net.mode = mode; A.enterLobby();
  for (const D of games.slice(1)) { await D.Net.open('ROOM1', false, 4); D.enterLobby(); }
  await sleep(30);
  return games;
}

(async () => {
  const [A, B] = await room('survival', 1); A.Net.start(); await play([A, B], 1, god);
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const [name, gap, jitter] of [['good wifi', 1 / 15, 0.02], ['slow link', 1 / 7, 0.12], ['very bad link', 1 / 7, 0.3]]) {
    B.G.zs = []; B.Net.off = null; B.Net.lastSq = 0;
    const speed = 90, q = []; let sq = 0, next = 0, x0 = 600;
    for (let t = 0; t < 12; t += gap) q.push({ at: t + 0.05 + rnd() * jitter, m: { sq: ++sq, t, st: B.G.stage, lv: B.G.level, z: [[1, 0, Math.round(x0 + speed * t), 300, 1, 50, 50, 16 | 32, speed, 26, 44, 0]] } });
    q.sort((a, b) => a.at - b.at);
    let last = null, frozen = 0, back = 0, frames = 0, big = 0;
    for (let f = 0; f < 11 * 60; f++) {
      const now = f / 60; while (next < q.length && q[next].at <= now) B.Net.applySnap(q[next++].m);
      B.clientWorld(1 / 60); const z = B.G.zs[0]; if (!z) continue;
      if (now > 2) { if (last !== null) { const d = z.x - last; frames++; if (d < 0.3) frozen++; if (d < -0.5) back++; big = Math.max(big, d); } }
      last = z.x;
    }
    console.log(name, 'frames', frames, 'frozen', frozen, 'backwards', back, 'biggest step', big.toFixed(1));
    ok(frames > 400 && back <= (jitter > 0.2 ? 4 : 0) && frozen < frames * (jitter > 0.2 ? 0.12 : 0.03) && big < 8, name + ': the zombie walks smoothly');
  }
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
