// Test: zombies leap and grab, wait in packs, chase you when you skip them, and more come from behind.
// Usage: node tools/fierce-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
global.localStorage = { getItem: () => null, setItem() {} };
global.requestAnimationFrame = () => {};
let seed = 11; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
eval(src);
const D = window.DD, T = D.T; D.CONFIG.islands = false; let fails = 0;
D.CONFIG.missions = false; D.CONFIG.gimmicks = false; D.CONFIG.randomMaps = false; D.CONFIG.gentleFirst = false;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const In = o => Object.assign({ x: 0, jump: false, down: false, sprint: false, shoot: false, rope: false, use: false, heal: false, reload: false, swap: false, special: false, swapTo: 0, wheel: 0, aimMode: 'auto', aim: 0, aimX: 0, aimY: 0 }, o || {});
const run = (n, f) => { for (let i = 0; i < n; i++) { D.tick(1 / 60, [In(f ? f(i) : {})]); if (i % 20 === 0) D.render(); } };
const F = (L, x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) L.grid[y][x] = v; };
const ORIG = D.LEVELS[0];
function flat(build) { D.LEVELS[0] = () => { const L = D.newLevel(120, 18, { theme: 'hotel', title: 'TEST', sub: 'TEST', dark: 0 }); L.start = [5, 14]; F(L, 0, 14, L.w - 1, L.h - 1, 5); L.exitX = 118 * T; if (build) build(L); return L; }; }
const start = () => { D.startRun(1); D.G.players[0].inv = 0; };

// 1. jumping over a zombie: it leaps and pulls you down
function hop(fierce) {
  D.CONFIG.fierce = fierce; let caught = 0, tries = 0;
  flat(); start();
  for (let k = 0; k < 12; k++) {
    D.loadLevel(0); const G = D.G, p = G.players[0]; G.zs.length = 0; p.x = 20 * T; p.hp = 100; p.inv = 0;
    const z = D.spawnZombie('walker', 25, 14, 1); z.awake = true; z.hp = z.max = 9999; z.spitCd = 9;
    let jumped = -1; run(150, i => { const gap = z.x - p.x; if (jumped < 0 && gap < 110 && p.onGround) jumped = i; return { x: 1, sprint: true, jump: jumped >= 0 && i < jumped + 30 }; });
    tries++; if (p.hp < 100) caught++;
  }
  return caught / tries;
}
const plain = hop(false), mean = hop(true);
ok(mean > plain && mean >= 0.5, 'jumping over a zombie usually gets you hurt now (' + Math.round(plain * 100) + '% -> ' + Math.round(mean * 100) + '%)');

// 2. standing on the ground is not affected: no leaping at a player who is not jumping
D.CONFIG.fierce = true; flat(); start();
{ const G = D.G, p = G.players[0]; G.zs.length = 0; p.x = 20 * T; const z = D.spawnZombie('walker', 24, 14, 1); z.awake = true; let high = 0; run(90, () => { p.inv = 5; high = Math.max(high, 14 * T - (z.y + z.h)); return {}; }); ok(high < 8, 'zombies do not hop at you while you stand still (' + high.toFixed(1) + ' px)'); }

// 3. packs
flat(L => { for (const x of [30, 50, 70, 90]) L.ents.push({ k: 'z', type: 'walker', tx: x, fy: 14 }); });
const at3 = () => { D.startRun(1); D.G.stage = 3; D.loadLevel(0); };
D.CONFIG.fierce = false; at3(); const lone = D.G.zs.length;
D.CONFIG.fierce = true; at3(); const packed = D.G.zs.length;
ok(packed >= lone + 3, 'one group waits for you (' + lone + ' zombies -> ' + packed + ')');
{ const xs = D.G.zs.map(z => z.x / T).sort((a, b) => a - b); let best = 0; for (const a of xs) best = Math.max(best, xs.filter(b => b >= a && b - a <= 7).length); ok(best >= 4, 'a group is at least 4 close together (' + best + ')'); }
ok(D.G.zs.every(z => Math.abs(z.x / T - 5) > 8), 'no group next to the start');
ok(D.G.need === Math.ceil(D.G.zs.length * 0.5), 'the exit goal counts the group (' + D.G.need + ' of ' + D.G.zs.length + ')');
D.CONFIG.gentleFirst = true; D.startRun(1); ok(D.G.zs.length === lone, "a brand-new player's first level stays simple"); D.CONFIG.gentleFirst = false;

// 4. run past one: it chases
flat(); start();
{ const G = D.G, p = G.players[0]; G.zs.length = 0; p.x = 40 * T; const z = D.spawnZombie('walker', 30, 14, 1), was = z.x; run(180, () => { p.inv = 5; return {}; });
  ok(z.hunt === true && z.awake, 'a zombie you passed starts hunting you'); ok(z.x - was > 3 * T, 'and it catches up (' + Math.round((z.x - was) / T) + ' tiles in 3 s)');
  const a = D.spawnZombie('walker', 70, 14, 1); run(30, () => { p.inv = 5; return {}; }); ok(!a.hunt, 'a zombie still ahead of you does not count as passed'); }

// 5. more come from behind, only off screen, and only so many
flat(); start();
{ const G = D.G, p = G.players[0]; G.zs.length = 0; G.need = 0; p.x = 75 * T; let near = 0, ahead = 0; const seen = new Set();
  run(60 * 100, () => { p.inv = 5; p.x = 75 * T; p.vx = 0; G.prog = 0.6; for (const z of G.zs) if (!seen.has(z)) { seen.add(z); if (Math.abs(z.x - p.x) < 500) near++; if (z.x > p.x) ahead++; } if (seen.size % 2 === 0) G.zs.length = 0; return {}; });
  ok(seen.size >= 2 && seen.size <= 9, 'zombies come up from behind (' + seen.size + ')'); ok(near === 0, 'they never appear next to you'); ok(ahead === 0, 'and from behind, not ahead'); }

// 6. every real map still loads, no zombie inside a wall
D.LEVELS[0] = ORIG; D.CONFIG.randomMaps = true;
{ let bad = 0, added = 0, n = 0; start();
  for (let m = 0; m < D.MAPS.length; m += 3) { D.G.stage = 2 + (m % 20); try { D.loadLevel(D.MAPS[m].gen, false, 1234 + m, m); run(120, () => ({ x: 1 })); n++; added += D.G.chaseSaid ? 1 : 0; if (D.G.zs.some(z => { if (z.climbing || z.type === 'flyer') return false; const cx = Math.floor((z.x + z.w / 2) / T), cy = Math.floor((z.y + z.h / 2) / T); return D.solid(cx, cy) && !D.LV.crumbs; })) bad++; } catch (e) { bad++; console.log('map ' + m, e.message); } }
  ok(bad <= 2, n + ' maps played with fierce zombies (' + bad + ' with a zombie stuck in a block)'); }
// 7. one exciting moment per level, and stars at the end
D.CONFIG.randomMaps = false; D.CONFIG.moments = true;
for (const kind of [0, 1, 2]) {
  flat(); start(); const G = D.G, p = G.players[0]; G.zs.length = 0; G.need = 0; D.loadLevel(0, false, kind << 3); const g = D.G; g.zs.length = 0; g.need = 0;
  g.players[0].x = 75 * T; run(5, () => { g.players[0].inv = 5; g.prog = 0.6; return {}; });
  ok(g.moment && g.moment.kind === ['chase', 'dark', 'brute'][kind], 'moment ' + kind + ': ' + (g.moment && g.moment.kind));
  ok(kind === 0 ? g.zs.length >= 4 : kind === 2 ? g.zs.some(z => z.type === 'brute' && z.hunt) : g.zs.length === 0, 'the right thing happens ' + kind + ' ' + g.zs.map(z => z.type + (z.hunt ? '*' : '') + Math.round(z.x / T)));
  ok(g.zs.every(z => z.x < 75 * T - 300), 'they come from behind, not on top of you');
  const was = g.moment; run(700, () => { g.players[0].inv = 5; return {}; }); ok(g.moment === was, 'only once per level');
}
flat(L => { L.exitX = 20 * T; }); D.startRun(1); run(600, () => { D.G.players[0].inv = 5; return { x: 1 }; });
ok(D.G.stars && D.G.stars.got.join() === 'true,true,true', 'three stars for a fast clean win (' + (D.G.stars && D.G.stars.got) + ')');
D.startRun(1); D.G.lvlHits = 2; D.G.lvT = 999; run(600, () => { D.G.players[0].inv = 5; return { x: 1 }; });
ok(D.G.stars && D.G.stars.got.join() === 'true,false,false', 'one star for a slow win with hits (' + (D.G.stars && D.G.stars.got) + ')');
// 8. no farming: comeback zombies pay nothing, replays do not bank the same coins twice
D.CONFIG.randomMaps = false; D.CONFIG.moments = false; flat(); start();
{ const G = D.G, p = G.players[0]; G.zs.length = 0; const coins = () => G.items.filter(i => i.type === 'coin').length; const kill = z => { G.items.length = 0; D.hurtZombie(z, 1e6, 1, 0, p); return coins(); };
  ok(kill(D.spawnZombie('walker', 30, 14, 1)) > 0, 'a normal zombie drops coins'); const z = D.spawnZombie('walker', 30, 14, 1); z.again = true; ok(kill(z) === 0, 'a zombie that came back drops none');
  let paid = 0; for (let i = 0; i < 120; i++) paid += kill(D.spawnZombie('walker', 30, 14, 1)) > 0 ? 1 : 0; ok(paid < 40, 'endless helpers stop paying (' + paid + ' more paid)');
  ok(G.combo.n > 3, 'kills in a row build a combo'); const before = G.coins; run(200, () => { p.inv = 5; return {}; }); ok(G.combo.n === 0 && G.coins > before, 'the combo pays a bonus when it ends'); }
{ D.Bank.coins = 0; D.startRun(1); const stage = D.G.stage; const grab = v => { const q = D.G.players[0]; D.G.items.push({ type: 'coin', val: v, x: q.x, y: q.y + 10, w: 16, h: 16, vx: 0, vy: 0, t: 1, bob: 0 }); run(2, () => { q.inv = 5; return {}; }); };
  D.G.zs.length = 0; grab(50); const first = D.Bank.coins; D.loadLevel(0, true); D.G.zs.length = 0; grab(30); const replay = D.Bank.coins; grab(40); const more = D.Bank.coins;
  ok(first >= 50 && replay === first && more > first && more <= first + 25, 'a replay only banks what is above your earlier try (' + first + ', ' + replay + ', ' + more + ')'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
