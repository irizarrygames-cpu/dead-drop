// Online friends must build the SAME level: a PC and a phone with different saved games. If they differ, zombies float or walk through walls on a friend's screen.
// Usage: node tools/samemap-test.js [maps]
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
function boot(uid, w, h, saved) {
  const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
  const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
  const store = Object.assign({}, saved), ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: w || 960, innerHeight: h || 540,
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
const A = boot('aa', 1920, 1000, {}), B = boot('bb', 844, 390, { dd_best: '40', dd_fail: JSON.stringify({ k: 'x', n: 3, last: [] }), dd_pw: '[1,2,3]', dd_mis: '[1,2,3]', dd_bank: JSON.stringify({ coins: 5000 }), dd_diff: '2' });
B.touchUI = true;
const N = +process.argv[2] || 1541; let bad = 0, checked = 0; const names = [];
const step = Math.max(1, Math.floor(A.MAPS.length / N));
for (let m = 0; m < A.MAPS.length; m += step) {
  const snap = D => { D.G = D.newGame(1); D.G.online = 'ROOM1'; D.G.stage = 1 + m % 37; D.G.diff = 1; D.loadLevel(A.MAPS[m].gen, false, 1000003 + m * 77, m); return D.LV.w + 'x' + D.LV.h + ':' + D.LV.grid.map(r => Array.from(r).join('')).join('|'); };
  checked++; if (snap(A) !== snap(B)) { bad++; if (names.length < 12) names.push(m + ' ' + (A.MAPS[m].name || A.MAPS[m].gen)); }
}
ok(!bad, checked + ' maps are identical on a PC and a phone' + (bad ? ' (' + bad + ' differ: ' + names.join(', ') + ')' : ''));
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
