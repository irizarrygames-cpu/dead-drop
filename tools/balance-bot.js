// Balance bot: plays garden.html headlessly in Node with a simple AI and prints run stats.
// Usage: node tools/balance-bot.js <seed>   (run several seeds and compare; dev tool only)
global.setInterval = () => 0; // the game's music timer would keep Node running
const noop = new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ classList: { toggle(){}, add(){}, remove(){}, contains(){ return false; } }, style: {}, getContext: () => noop, addEventListener(){}, appendChild(){}, querySelectorAll: () => [], width: 960, height: 540, value: '' }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el, querySelectorAll: () => [], addEventListener(){}, body: el() };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
global.localStorage = { getItem: () => null, setItem(){}, removeItem(){} };
global.requestAnimationFrame = () => {};
const SEED = +process.argv[2] || 1; let s = SEED; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'garden.html'), 'utf8').split('<script>').pop().split('</script>')[0] + `
user = { key: 'g', name: 'T', look: DEFAULT_LOOK, best: null, guest: true }; GP.start(); G = GP.G;
function steer() {
  const p = G.p; let gx = 0, gy = 0, goal = null;
  const ready = G.plots.find(pl => pl.state === 'ready');
  const empty = fullestPacket() && G.plots.find(pl => pl.state === 'empty');
  if (G.flowers.length) goal = G.flowers[0];
  else if (ready) goal = ready; else if (G.plots.find(pl => pl.state === 'growing' && pl.chew)) goal = G.plots.find(pl => pl.state === 'growing' && pl.chew); else if (empty) goal = empty;
  else {
    let best = null, bd = 450;
    for (const it of G.items) { const d = Math.hypot(it.x - p.x, it.y - p.y); if (d < bd) { bd = d; best = it; } }
    if (best) goal = best;
    else if (Math.hypot(HOME.x - p.x, HOME.y - p.y) > 600) goal = HOME;
  }
  if (goal) { const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 6) { gx += dx / d; gy += dy / d; } }
  for (const e of G.en) { if (e.hidden) continue; const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, R = e.boss ? 200 : 58;
    if (d < R) { const w = (R - d) / R * (e.boss ? 3 : 1.6); gx += dx / d * w; gy += dy / d * w; } }
  for (const sh of G.shots) { const dx = p.x - sh.x, dy = p.y - sh.y, d = Math.hypot(dx, dy) || 1; if (d < 90) { gx += dx / d * 1.5; gy += dy / d * 1.5; } }
  for (const k of ['KeyW','KeyA','KeyS','KeyD']) keys[k] = false;
  if (gx > 0.25) keys.KeyD = true; if (gx < -0.25) keys.KeyA = true; if (gy > 0.25) keys.KeyS = true; if (gy < -0.25) keys.KeyW = true;
}
const bossT = {}, log = []; let bossOn = null;
const DT = 1 / 30;
for (let i = 0; i < 700 * 30 && (GP.mode === 'play'); i++) {
  if (i % 3 === 0) steer();
  tick(DT);
  const b = G.en.find(e => e.boss);
  if (b && !bossOn) bossOn = { k: b.type, t: G.t };
  if (!b && bossOn) { bossT[bossOn.k] = Math.round(G.t - bossOn.t); bossOn = null; }
  if (i % (60 * 30) === 0) log.push(Math.round(G.t) + 's:hp' + Math.round(G.p.hp) + '/en' + G.en.length + '/' + G.tools.map(t => t.id[0] + t.lv).join(''));
}
console.log(JSON.stringify({ seed: SEED, end: GP.mode === 'play' ? 'timeout' : G.won ? 'WIN' : 'died', t: Math.round(G.t), kills: G.kills, harv: G.harvests, lost: G.lost,
  tools: G.tools.map(t => t.id + t.lv).join(' '), perks: Object.values(G.perks).reduce((a, b) => a + b, 0), bossT, bossLeft: bossOn ? bossOn.k : '', log: log.join(' ') }));`);
