// Balance report: real damage of every gun family at the same power, and how hard each mode is on each difficulty. Usage: node tools/balance-report.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.requestAnimationFrame = () => {};
let seed = 5; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0]);
const D = window.DD, T = D.T; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
D.CONFIG.randomMaps = true; D.CONFIG.missions = true; const In = () => D.idleInput();
D.Diff.cur = 1;      // the difficulty picked on the screen (tests skip the screen)
const T32 = D.T, floor = 15;
function range(gun, dist, n, gap) {      // damage a second a gun really does to n still zombies, the first one dist pixels away
  D.toTitle(); D.beginMode('rush', [gun], 0); const G = D.G, p = G.players[0]; G.boss = null; D.LV.boss = null; G.mode = 'rush';
  for (let y = 1; y < floor; y++) for (let x = 1; x < D.LV.w - 1; x++) D.LV.grid[y][x] = 0;
  p.guns = p.guns.filter(g => g.id === gun); p.gi = 0; p.hold = 'gun';
  const px = 5 * T32; G.zs = []; const zs = [];
  for (let i = 0; i < n; i++) { const z = D.spawnZ('walker', 10, floor, 1); z.hp = z.max = 1e9; G.zs.push(z); zs.push({ z, x: px + dist + i * gap }); }
  const secs = 40;
  for (let f = 0; f < secs * 60; f++) {
    D.pwPick = null; D.pwPending = false; p.x = px; p.y = floor * T32 - p.h; p.vx = p.vy = 0; p.inv = 9; p.hp = 1e9; p.guns[0].res = 1e6;
    for (const q of zs) { q.z.x = q.x; q.z.y = floor * T32 - q.z.h; q.z.vx = q.z.vy = 0; q.z.stun = 1; }
    const In = D.idleInput(); In.aimMode = 'mouse'; In.aimX = zs[0].x + zs[0].z.w / 2; In.aimY = zs[0].z.y + zs[0].z.h / 2; In.shoot = true; D.tick(1 / 60, [In]);
  }
  return zs.reduce((a, q) => a + (1e9 - q.z.hp), 0) / secs;
}
const FAMS = ['pistol', 'revolver', 'smg', 'rifle', 'shotgun', 'sniper', 'flamer', 'launcher', 'raygun', 'minigun'];
const CASES = [['close 100', 100, 1, 0], ['mid 250', 250, 1, 0], ['far 450', 450, 1, 0], ['crowd', 180, 6, 34]];
if (process.argv[2] !== 'modes') {
  console.log('MODE GUNS (all set to the same power, ' + 'Boss Rush)'); console.log('family      ' + CASES.map(c => c[0].padStart(10)).join('') + '   average');
  for (const id of FAMS.slice(1)) { const v = CASES.map(c => range(id, c[1], c[2], c[3])); console.log(id.padEnd(12) + v.map(x => String(Math.round(x)).padStart(10)).join('') + String(Math.round((v[0] + v[1] + v[2] + v[3]) / 4)).padStart(10)); }
}
