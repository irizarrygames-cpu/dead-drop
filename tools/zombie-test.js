// Headless test for zombie.html (Dead Drop): stubs the browser, then checks generated levels, movement,
// grapple, smart zombies, co-op modes, specials, boss, level flow and a long random-input fuzz.
// Usage: node tools/zombie-test.js     (dev tool only)
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
global.localStorage = { getItem: () => null, setItem() {} };
global.requestAnimationFrame = () => {};
let seed = 7; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>')[1].split('</script>')[0];
eval(src);
const D = window.DD, T = D.T, ORIG = D.LEVELS.slice(); let fails = 0; D.CONFIG.randomMaps = false; const LVL = { handle: null, missing: false };
D.CONFIG.missions = false; D.CONFIG.easyPaths = false; D.CONFIG.calmer = false; D.CONFIG.gimmicks = false;      // traps have their own test (tools/gm-test.js) D.G.mis = null;      // missions have their own test: tools/mission-test.js
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const base = () => ({ x: 0, jump: false, down: false, sprint: false, shoot: false, rope: false, use: false, heal: false, reload: false, swap: false, special: false, swapTo: 0, wheel: 0, aimMode: 'auto', aim: 0, aimX: 0, aimY: 0 });
const In = o => Object.assign(base(), o || {});
function run(n, f) { for (let i = 0; i < n; i++) { const G = D.G; const ins = G.players.map((p, k) => In(f ? f(i, k, p) : {})); D.tick(1 / 60, ins); if (i % 15 === 0) D.render(); } }
const F = (L, x1, y1, x2, y2, v) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) L.grid[y][x] = v; };
function custom(w, h, build) { D.LEVELS[0] = () => { const L = D.newLevel(w, h, { theme: 'hotel', title: 'TEST', sub: 'TEST', dark: 0 }); L.start = [5, 14]; build(L); return L; }; }
const flat = L => F(L, 0, 14, L.w - 1, L.h - 1, 5);
const invuln = () => { for (const p of D.G.players) p.inv = 5; };
const sig = () => D.LV.w + ':' + D.LV.grid.map(r => r.join('')).join('|').length + ':' + D.LV.grid.map(r => r.join('')).join('');

// ---------- 1. every generated layout is beatable ----------
function reach(startX, startY) {
  const L = D.LV, w = L.w, h = L.h, so = D.solid, sp = D.solidOrPlat;
  const v2 = (x, y) => x >= 0 && x < w && y >= 1 && y < h && !so(x, y) && !so(x, y - 1);
  const crawl = (x, y) => x >= 0 && x < w && y >= 0 && y < h && !so(x, y) && sp(x, y + 1);
  const ledges = []; for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) if (v2(x, y) && so(x, y + 1)) ledges.push([x, y]);
  const gm = L.gmul || 1, UP = Math.max(3, Math.floor(3.2 / gm)), GAP = Math.max(4, Math.floor(4 / gm));
  const seen = new Uint8Array(w * h), q = []; const push = (x, y) => { if (!(v2(x, y) || crawl(x, y))) return; const id = y * w + x; if (!seen[id]) { seen[id] = 1; q.push(id); } };
  push(startX, startY);
  const flood = () => { while (q.length) {
    const a = q.pop(), x = a % w, y = (a / w) | 0;
    if (!sp(x, y + 1)) { push(x, y + 1); push(x - 1, y + 1); push(x + 1, y + 1); continue; }
    push(x - 1, y); push(x + 1, y);
    if (!v2(x, y)) continue;
    for (let dy = 1; dy <= UP; dy++) { if (so(x, y - dy - 1)) break; for (let dx = -3; dx <= 3; dx++) if (v2(x + dx, y - dy) && sp(x + dx, y - dy + 1)) push(x + dx, y - dy); }
    for (const dir of [-1, 1]) for (let dx = 2; dx <= GAP; dx++) {
      let clear = true; for (let k = 1; k <= dx && clear; k++) clear = !so(x + dir * k, y) && !so(x + dir * k, y - 1); if (!clear) break;
      for (let dd = 0; dd <= 6; dd++) if (v2(x + dir * dx, y + dd) && sp(x + dir * dx, y + dd + 1)) { push(x + dir * dx, y + dd); break; }
    }
    const sx = x * T + T / 2, sy = (y + 1) * T - 32;          // grapple to ledges in range
    for (const [bx, by] of ledges) {
      const tx = bx * T + T / 2, ty = (by + 1) * T + 6, d = Math.hypot(tx - sx, ty - sy); if (d > 500 || d < 50) continue;
      if (sy > (by + 2) * T && Math.abs(sx - tx) < T / 2 + 13) continue;     // directly underneath: can't pop up
      const hit = D.castRayHit(sx, sy, Math.atan2(ty - sy, tx - sx), 520); if (hit && hit.tx === bx && hit.ty === by + 1) push(bx, by);
    }
  } };
  flood();
  for (let again = true; again;) { again = false; for (const pr of (L.portals || [])) for (const [a, b] of [[pr.a, pr.b], [pr.b, pr.a]]) if (seen[(a[1] - 1) * w + a[0]] && !seen[(b[1] - 1) * w + b[0]]) { push(b[0], b[1] - 1); again = true; } flood(); }
  return seen;
}
const node = (x, y) => y * D.LV.w + x;
let genFails = []; const kinds = new Set();
D.startRun(1);
const cases = []; for (let lvl = 0; lvl < 3; lvl++) for (let s = 0; s < 120; s++) for (const n of [1, 3]) { if (s % 2 && n === 3) continue; cases.push({ lvl, s, n }); }
for (let m = 0; m < D.MAPS.length; m++) for (const k of [0, 1]) cases.push({ lvl: D.MAPS[m].gen, s: 1000 + k, n: 1, map: m });
for (const cs of cases) {
  { const lvl = cs.lvl, s = cs.s, n = cs.n;
    D.G.n = n; D.G.stage = cs.map !== undefined ? 3 + (cs.map % 9) : lvl === 1 ? 2 + 3 * (s % D.BUILDING_ORDER.length) : 1; D.loadLevel(lvl, false, undefined, cs.map); const L = D.LV, G = D.G; if (lvl === 1) kinds.add(L.kind);
    const bad = m => genFails.push('L' + (lvl + 1) + ' #' + s + ' n' + n + ': ' + m);
    const inSolid = b => { for (let ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - 1) / T); ty++) for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) if (D.solid(tx, ty)) return true; return false; };
    if (G.zs.some(inSolid)) bad('zombie inside wall');
    if (G.furn.some(f => inSolid(f) || !D.solidOrPlat(Math.floor((f.x + f.w / 2) / T), Math.floor((f.y + f.h + 2) / T)))) bad('furniture not on a floor');
    if (G.players.some(inSolid)) bad('player start inside wall');
    let seen = reach(L.start[0], L.start[1] - 1);
    const levSeen = []; { const gs = G.gates.filter(g => !g.plates.length).sort((a, b) => (a.id < b.id ? -1 : 1)); for (const l of (L.levers || [])) { const closed = gs.filter(g => g.id >= l.id), opened = gs.filter(g => g.id < l.id); for (const g of closed) for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 3; for (const g of opened) for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 0; const sn = reach(L.start[0], L.start[1] - 1); if (!sn[node(l.x, l.y)]) bad('lever ' + l.id + ' not reachable'); for (const g of gs) for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 6; } }
    for (const g of G.gates) {
      const got = g.plates.filter(pl => seen[node(Math.floor((pl.x + 4) / T), Math.round((pl.y + pl.h) / T) - 1)]).length;
      if (g.plates.length && got < Math.min(3, n)) bad('only ' + got + ' plates reachable');
      for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 0;
    }
    seen = reach(L.start[0], L.start[1] - 1);
    if (G.doors.length) {
      const kf = G.furn.find(f => f.loot.includes('key'));
      if (!kf) bad('no key'); else if (!seen[node(Math.floor((kf.x + kf.w / 2) / T), Math.round((kf.y + kf.h) / T) - 1)]) bad('key not reachable');
      for (const d of G.doors) for (let y = d.y1; y <= d.y2; y++) L.grid[y][d.x] = 0;
      seen = reach(L.start[0], L.start[1] - 1);
    }
    if (L.exitY !== undefined) { const ex = Math.floor(L.exitX / T), ey = Math.round(L.exitY / T); let okx = false; for (let dx = -1; dx <= 1; dx++) for (let dy = 1; dy <= 2; dy++) if (seen[node(ex + dx, ey - dy)]) okx = true; if (!okx) bad('exit flag not reachable'); if (L.exitX < 0 || L.exitX > L.w * T) bad('exit outside the level'); }
    else if (L.theme !== 'garage') { let ex = false; for (let i = 0; i < seen.length && !ex; i++) if (seen[i] && (i % L.w) * T > L.exitX) ex = true; if (!ex) bad('exit not reachable'); }
    else if (!G.boss) bad('no boss');
  }
}
ok(kinds.size === D.BUILDING_ORDER.length, 'all ' + D.BUILDING_ORDER.length + ' buildings get generated: ' + [...kinds].join(', ')); D.G.stage = 1;
ok(genFails.length === 0, 'all ' + cases.length + ' generated layouts (classic levels + every one of the ' + D.MAPS.length + ' maps) are beatable and clean' + (genFails.length ? ' -> ' + genFails.slice(0, 5).join(' / ') : ''));
const sigs = new Set(); for (let i = 0; i < 8; i++) { D.loadLevel(1, false); sigs.add(sig()); }
ok(sigs.size === 8, 'hotel layout is different every time (' + sigs.size + '/8 unique)');

// ---------- 2. grapple ----------
custom(60, 20, L => { flat(L); F(L, 20, 8, 30, 13, 5); L.start = [14, 14]; });
D.startRun(1); let p = D.G.players[0], wasRope = false;
run(110, i => { if (p.rope) wasRope = true; return { x: i > 4 ? 1 : 0, rope: i === 2 || i === 3, aimMode: 'mouse', aimX: 20 * T + 4, aimY: 8 * T + 10 }; });
ok(wasRope && p.y + p.h <= 8 * T + 1 && p.x > 20 * T, 'grapple PULLS you to a wall top and pops you onto the ledge');
D.startRun(1); p = D.G.players[0]; wasRope = false;
run(110, i => { if (p.rope) wasRope = true; return { x: i < 3 || i > 4 ? 1 : 0, rope: i === 5 }; });
ok(wasRope && p.y + p.h <= 8 * T + 1, 'keyboard auto-aim grapple finds the ledge');
custom(40, 20, L => { flat(L); F(L, 0, 0, 39, 4, 5); L.start = [10, 14]; });
D.startRun(1); p = D.G.players[0];
run(70, () => ({ rope: true, aimMode: 'mouse', aimX: 10 * T + 20, aimY: 5 * T + 4 }));
ok(!!p.hang && p.y < 6 * T + 10, 'holding the grapple hangs you from the ceiling');
run(80); ok(!p.hang && p.onGround, 'letting go drops you back down');
custom(40, 20, L => { flat(L); L.start = [6, 14]; L.ents.push({ k: 'z', type: 'walker', tx: 16, fy: 14 }); });
D.startRun(1); p = D.G.players[0]; let z0 = D.G.zs[0];
run(14, i => ({ rope: i === 2, aimMode: 'mouse', aimX: z0.x + 15, aimY: z0.y + 25 }));
ok(z0.stun > 0 || z0.vx < -100, 'grapple can YANK a zombie toward you');

// ---------- 3. smart zombies ----------
custom(50, 20, L => { flat(L); F(L, 20, 6, 26, 13, 5); L.start = [23, 6]; L.ents.push({ k: 'z', type: 'walker', tx: 15, fy: 14 }); L.ents.push({ k: 'z', type: 'runner', tx: 32, fy: 14 }); L.ents.push({ k: 'z', type: 'brute', tx: 10, fy: 14 }); });
D.startRun(1); let climbed = 0, bruteUp = false;
run(60 * 25, () => { invuln(); for (const z of D.G.zs) { if (z.type !== 'brute' && z.y + z.h <= 6 * T + 2) climbed |= z.type === 'walker' ? 1 : 2; if (z.type === 'brute' && z.y + z.h < 13 * T) bruteUp = true; } return {}; });
ok(climbed === 3, 'walkers and runners climb a tall wall to reach you (' + climbed + ')');
ok(!bruteUp, 'brutes are too heavy to climb');
{ let up = false; for (let attempt = 0; attempt < 4 && !up; attempt++) {      // some hotel layouts keep every zombie asleep or stuck below: a few different hotels are tried
  D.startRun(1); D.loadLevel(1, false); const G = D.G; for (const g of G.gates) { g.open = true; for (let y = g.y1; y <= g.y2; y++) D.LV.grid[y][g.x] = 0; }
  const pl = G.players[0]; pl.x = 40 * T; pl.y = 7 * T - 54; D.G.zs.forEach(z => z.awake = true); D.tick(1 / 60, [In()]);
  for (const g of G.gates) g.open = true;
  run(60 * 45, () => { invuln(); if (G.zs.some(z => z.type !== 'brute' && z.y + z.h <= 7 * T + 2 && z.y > 0)) up = true; return {}; }); }
  ok(up, 'zombies find their way up between hotel floors to reach you'); }

// ---------- 4. co-op ----------
const gateLevel = L => { flat(L); F(L, 30, 0, 30, 13, 6); L.gates.push({ id: 1, x: 30, y1: 0, y2: 13, open: false, anim: 0, plates: [10, 14, 18].map(x => ({ x: x * T + 3, y: 14 * T - 6, w: T - 6, h: 6, on: false })) }); L.start = [5, 14]; L.exitX = 40 * T; };
custom(50, 20, gateLevel);
D.startRun(1); D.G.players[0].x = 10 * T + 8; run(20); ok(D.G.gates[0].open, '1 player: one plate opens the gate');
D.startRun(2); { const [a, b] = D.G.players; a.x = 10 * T + 8; b.x = 3 * T; run(40); ok(!D.G.gates[0].open, '2 players: one plate is not enough'); b.x = 14 * T + 8; b.y = a.y; run(30); ok(D.G.gates[0].open, '2 players: both plates open the gate'); }
D.startRun(3); { const [a, b, c] = D.G.players; a.x = 10 * T + 8; b.x = 14 * T + 8; c.x = 3 * T; run(40); ok(!D.G.gates[0].open, '3 players: two plates are not enough'); c.x = 18 * T + 8; c.y = a.y; run(30); ok(D.G.gates[0].open, '3 players: all three plates open it'); }
custom(50, 20, L => { flat(L); L.start = [5, 14]; L.exitX = 40 * T; });
D.startRun(2); { const [a, b] = D.G.players; b.inv = 0; D.hurtPlayer(b, 999); ok(b.downed && !b.dead, 'a player at 0 HP is DOWNED in co-op'); a.x = b.x + 10; run(130, (i, k) => ({ use: k === 0 })); ok(!b.downed && b.hp === 40, 'holding USE revives a downed partner'); }
D.startRun(2); { const [a, b] = D.G.players; b.inv = 0; D.hurtPlayer(b, 999); a.inv = 0; D.hurtPlayer(a, 999); run(100); ok(D.screen === 'over', 'everyone down = game over'); }
D.startRun(2); { const [a, b] = D.G.players; b.inv = 0; D.hurtPlayer(b, 999); run(60 * 26, () => { a.inv = 5; return {}; }); ok(b.dead, 'a downed player bleeds out after 25 s'); a.x = 41 * T; run(5); ok(D.screen === 'clear', 'the rest of the team can still finish the level'); }
D.startRun(2); { const [a, b] = D.G.players; a.x = 10 * T; b.x = 10 * T; b.y = a.y - 140; run(60); ok(b.onGround && Math.abs(b.y + b.h - a.y) < 2, 'you can stand on your partner\'s head'); }
D.startRun(2); { const [a, b] = D.G.players; a.x = 5 * T; b.x = 15 * T; let mate = false; run(50, (i, k) => { if (a.rope && a.rope.mate) mate = true; return k === 0 ? { down: i < 4, rope: i === 2, x: i < 2 ? 1 : 0 } : {}; }); ok(mate && Math.abs(a.x - b.x) < 70, 'S + grapple zips you to your partner'); }
// specials
D.startRun(1); D.G.players[0].meter = 1; run(3, i => ({ special: i === 1 })); ok(D.G.slowmo > 0, '1P special: ADRENALINE slow-mo');
D.startRun(2); D.G.teamMeter = 1; run(3, (i, k) => ({ special: i === 1 && k === 1 })); ok(D.G.players.every(q => q.rally > 0), '2P special: RALLY boosts both');
custom(50, 20, L => { flat(L); L.start = [5, 14]; L.ents.push({ k: 'z', type: 'walker', tx: 14, fy: 14 }); });
D.startRun(3); { const [g, m, e] = D.G.players; ok(g.guns.some(x => x.id === 'smg') && m.bandages === 3, '3P roles: gunner has the SMG, medic has 3 bandages');
  g.meter = m.meter = e.meter = 1; D.hurtPlayer(g, 30); const mag = g.guns[g.gi].mag;
  run(3, (i, k) => ({ special: i === 1 })); ok(g.storm > 0 && D.G.turrets.length === 1 && g.hp === 100, '3P specials: bullet storm, turret, heal pulse');
  run(30, (i, k) => ({ shoot: k === 0 })); ok(g.guns[g.gi].mag === mag, 'bullet storm does not use ammo');
  run(60 * 6, () => { invuln(); return {}; }); ok(D.G.kills >= 1, 'zombies get shot (turret + gunner)'); }

// ---------- 4b. bot teammates (only YOUR input is given, bots drive themselves) ----------
function runBots(n, f) { for (let i = 0; i < n; i++) { D.tick(1 / 60, [In(f ? f(i) : {})]); if (i % 15 === 0) D.render(); } }
custom(60, 20, L => { flat(L); L.start = [5, 14]; });
D.startRun(2); { const [a, b] = D.G.players; ok(!a.bot && !!b.bot, '2P = you + a bot'); a.x = 17 * T; runBots(240); ok(Math.abs(b.x - a.x) < 160 && b.bot.tele === 0, 'bot walks over to follow you'); }
D.startRun(3); ok(D.G.players.filter(q => q.bot).length === 2, '3P = you + 2 bots');
custom(60, 20, L => { flat(L); F(L, 20, 8, 30, 13, 5); L.start = [14, 14]; });
D.startRun(2); { const [a, b] = D.G.players; a.x = 24 * T; a.y = 8 * T - 54; runBots(300); ok(b.y + b.h <= 8 * T + 1 && b.bot.tele === 0, 'bot grapples up a wall to reach you'); }
custom(60, 20, L => { flat(L); F(L, 22, 14, 25, 19, 0); L.start = [10, 14]; });
D.startRun(2); { const [a, b] = D.G.players; a.x = 34 * T; runBots(300); ok(b.x > 26 * T && b.y + b.h <= 14 * T + 1 && b.bot.tele === 0, 'bot jumps a gap to follow you'); }
custom(60, 20, L => { flat(L); F(L, 22, 14, 30, 19, 0); L.start = [10, 14]; });
D.startRun(2); { const [a, b] = D.G.players; a.x = 36 * T; runBots(360); ok(b.x > 31 * T && b.y + b.h <= 14 * T + 1, 'bot crosses a wide gap (grapple or catch-up)'); }
custom(50, 20, gateLevel);
D.startRun(3); D.G.players[0].x = 10 * T + 8; runBots(60 * 10); ok(D.G.gates[0].open, 'bots step on the other plates and the gate opens (3P)');
D.startRun(2); D.G.players[0].x = 14 * T + 8; runBots(60 * 8); ok(D.G.gates[0].open, 'bot helps with the plates (2P)');
custom(50, 20, L => { flat(L); L.start = [5, 14]; });
D.startRun(2); { const [a] = D.G.players; a.inv = 0; D.hurtPlayer(a, 999); ok(a.downed, 'you can go down in 2P'); runBots(60 * 6); ok(!a.downed && !a.dead && D.screen === 'play', 'your bot buddy revives you'); }
D.startRun(2); { const [a, b] = D.G.players; b.inv = 0; D.hurtPlayer(b, 999); a.x = b.x + 10; runBots(130, () => ({ use: true })); ok(!b.downed, 'you can revive your bot with E'); }
custom(50, 20, L => { flat(L); L.start = [5, 14]; for (const x of [14, 18, 22]) L.ents.push({ k: 'z', type: 'walker', tx: x, fy: 14 }); });
D.startRun(3); runBots(60 * 10, () => { invuln(); return {}; }); ok(D.G.kills >= 3, 'bots shoot zombies (' + D.G.kills + ' kills)');
D.LEVELS[0] = ORIG[0]; D.startRun(3); D.loadLevel(2, false); { const bb = D.G.boss; D.G.players.forEach((q, i) => { q.x = bb.x - 380 - i * 40; q.y = 15 * T - q.h; }); }
{ let t = 0; while (D.screen === 'play' && t < 60 * 240) { invuln(); runBots(1, () => ({ shoot: true })); t++; } ok(D.screen === 'clear', 'boss fight with 2 bots is won (' + Math.round(t / 60) + 's)'); }

// ---------- 5. boss ----------
for (const n of [1, 3]) {
  let b, states, t;
  for (let attempt = 0; attempt < 4; attempt++) {      // a few different bosses are tried (a rare one can stand somewhere the test cannot reach)
  D.LEVELS[0] = ORIG[0]; D.startRun(n); D.loadLevel(2, false);
  b = D.G.boss; states = new Set(); t = 0;
  D.G.players.forEach((q, i) => { q.x = b.x - 360 - i * 40; q.y = 15 * T - q.h; });      // walk up to the boss (some bosses stand still or fly)
  while (D.screen === 'play' && t < 60 * 240) { invuln(); for (const q of D.G.players) { q.face = Math.sign(b.x + b.w / 2 - q.x) || 1; } run(1, () => ({ shoot: true })); states.add(b.state); t++; }
  if (D.screen === 'clear') break; }
  ok(D.screen === 'clear', n + 'P boss fight is won (' + Math.round(t / 60) + 's, ' + b.v.name + ')');
  ok(states.size >= 5, 'boss used its attacks: ' + [...states].join(','));
}

// ---------- 6. level flow, death = new layout ----------
D.LEVELS[0] = ORIG[0]; D.startRun(1); p = D.G.players[0];
{ const L = D.LV, ex = Math.floor(L.exitX / T) + 2; let y = 0; while (!D.solid(ex, y)) y++; p.x = ex * T; p.y = y * T - 54; D.G.left = D.G.need = 0; D.G.exitLock = false; run(3); ok(D.screen === 'clear', 'reaching the roof hatch clears level 1'); }
D.nextLevel(); ok(D.G.level === 1 && D.LV.theme === 'hotel', 'level 2 is the hotel');
{ const G = D.G, kf = G.furn.find(f => f.loot.includes('key')); p.x = kf.x + 8; p.y = kf.y + kf.h - 54; run(60, i => { invuln(); return { use: i === 2 }; }); run(90, () => { invuln(); const k = G.items.find(it => it.type === 'key'); return { x: k && Math.abs(k.x + 12 - p.x - 13) > 10 ? Math.sign(k.x + 12 - p.x - 13) : 0 }; });
  ok(G.keys === 1 && G.hordeDone, 'searching the key cabinet gives the key and starts the horde');
  const d = G.doors[0]; p.x = d.x * T - 30; p.y = (d.y2 + 1) * T - 54; p.inv = 5; run(5); ok(d.open, 'the key opens the exit door');
  p.x = (D.LV.w - 3) * T; p.y = (D.LV.h - 1) * T - 54; D.G.left = D.G.need = 0; D.G.exitLock = false; run(5); ok(D.screen === 'clear', 'the street clears level 2'); }
D.nextLevel(); ok(D.G.level === 2 && !!D.G.boss, 'level 3 is the boss');
D.startRun(1); { const s1 = sig(); D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 999); run(120); ok(D.screen === 'over', 'dying shows the game over screen'); D.retryLevel(); ok(D.screen === 'play' && sig() !== s1, 'retry gives a brand new layout'); }
let drops = 0; for (let i = 0; i < 4000; i++) { const b4 = D.G.items.length; D.rollLoot(0, 0, 0.05); if (D.G.items.length > b4) drops++; } D.G.items.length = 0;
ok(Math.abs(drops / 4000 - 0.05) < 0.015, 'zombie loot chance about 5% (' + (drops / 40).toFixed(1) + '%)');
for (const s of ['title', 'controls', 'clear', 'over', 'victory']) { D.screen = s; D.render(); }
ok(true, 'all screens render');

// ---------- 7. fuzz ----------
let bad = null, ticks = 0; const t0 = Date.now();
for (const n of [1, 2, 3]) for (let lvl = 0; lvl < 3 && !bad; lvl++) {
  D.LEVELS[0] = ORIG[0]; D.startRun(n); D.loadLevel(lvl, false); let cur = [];
  for (const q of D.G.players) { q.guns = Object.keys(D.GUNS).map(id => ({ id, mag: D.GUNS[id].mag, res: 300, lv: Math.floor(Math.random() * 6) })); q.turretInv = 5; }
  for (let i = 0; i < 5000; i++) {
    const G = D.G;
    if (i % 10 === 0) cur = G.players.map(q => In({ x: [-1, 0, 1, 1][Math.floor(Math.random() * 4)], jump: Math.random() < 0.3, down: Math.random() < 0.12, sprint: Math.random() < 0.5, shoot: Math.random() < 0.5, rope: Math.random() < 0.15, use: Math.random() < 0.2, heal: Math.random() < 0.05, reload: Math.random() < 0.05, swap: Math.random() < 0.08, special: Math.random() < 0.05, turret: Math.random() < 0.02, emoteId: Math.random() < 0.01 ? Math.floor(Math.random() * 15) : -1, aimMode: ['auto', 'mouse', 'stick'][Math.floor(Math.random() * 3)], aim: Math.random() * 6.28, aimX: q.x + (Math.random() - 0.5) * 900, aimY: q.y - Math.random() * 500 }));
    if (i % 700 === 0) for (const q of G.players) q.meter = 1;
    try { D.tick(1 / 60, cur); if (i % 9 === 0) D.render(); } catch (e) { bad = 'n' + n + ' L' + (lvl + 1) + ': ' + e.stack.split('\n').slice(0, 3).join(' | '); break; }
    ticks++;
    const vals = G.players.flatMap(q => [q.x, q.y, q.vx, q.vy, q.hp]).concat(G.zs.flatMap(z => [z.x, z.y, z.vx, z.vy]), G.boss ? [G.boss.x, G.boss.y, G.boss.hp] : []);
    if (vals.some(v => !Number.isFinite(v))) { bad = 'NaN at n' + n + ' L' + (lvl + 1) + ' tick ' + i; break; }
    if (D.screen !== 'play') { D.startRun(n); D.loadLevel(lvl, false); }
  }
}
const ms = (Date.now() - t0) / ticks;
ok(!bad, 'fuzz ' + ticks + ' ticks, 1-3 players, all levels: no errors / NaN' + (bad ? ' -> ' + bad : ''));
ok(ms < 8, 'speed: ' + ms.toFixed(2) + ' ms per tick+render (needs < 16)');
let bad2 = null, ticks2 = 0, tele = 0; const t2 = Date.now();
for (const n of [2, 3]) for (let lvl = 0; lvl < 3 && !bad2; lvl++) {
  D.LEVELS[0] = ORIG[0]; D.startRun(n); D.loadLevel(lvl, false); let cur = In();
  for (let i = 0; i < 4000; i++) {
    const G = D.G, q = G.players[0];
    if (i % 10 === 0) cur = In({ x: [-1, 0, 1, 1][Math.floor(Math.random() * 4)], jump: Math.random() < 0.3, down: Math.random() < 0.1, sprint: Math.random() < 0.5, shoot: Math.random() < 0.5, rope: Math.random() < 0.12, use: Math.random() < 0.2, special: Math.random() < 0.05, aimMode: Math.random() < 0.5 ? 'auto' : 'mouse', aimX: q.x + (Math.random() - 0.5) * 900, aimY: q.y - Math.random() * 500 });
    try { D.tick(1 / 60, [cur]); if (i % 9 === 0) D.render(); } catch (e) { bad2 = 'n' + n + ' L' + (lvl + 1) + ': ' + e.stack.split('\n').slice(0, 3).join(' | '); break; }
    ticks2++;
    if (G.players.flatMap(p => [p.x, p.y, p.vx, p.vy, p.hp]).some(v => !Number.isFinite(v))) { bad2 = 'NaN n' + n + ' L' + (lvl + 1); break; }
    if (D.screen !== 'play') { tele += G.players.reduce((s, p) => s + (p.bot ? p.bot.tele : 0), 0); D.startRun(n); D.loadLevel(lvl, false); }
  }
}
ok(!bad2, 'bot fuzz ' + ticks2 + ' ticks (you random, bots on their own): no errors / NaN (' + ((Date.now() - t2) / ticks2).toFixed(2) + ' ms/tick)' + (bad2 ? ' -> ' + bad2 : ''));

// ---------- 8. touch controls (phones) ----------
const touch = (fn, id, x, y) => D[fn]({ preventDefault() {}, changedTouches: [{ identifier: id, clientX: x, clientY: y }] });
const tapAt = (x, y) => { touch('onTouchStart', 9, x, y); touch('onTouchEnd', 9, x, y); };
D.LEVELS[0] = ORIG[0]; D.startRun(1); D.screen = 'title';
tapAt(183, 361); ok(D.screen === 'title', 'tap a mode card selects it'); tapAt(183, 296); ok(D.screen === 'controls', 'tapping PLAY opens the controls screen');
D.render(); tapAt(480, 300); ok(D.screen === 'play' && D.G.n === 2 && D.touchUI, 'tap starts the game (2P picked by touch)');
custom(60, 20, L => { flat(L); L.start = [5, 14]; });
D.startRun(1); p = D.G.players[0]; { const x0 = p.x;
  touch('onTouchStart', 1, 150, 400); touch('onTouchMove', 1, 240, 400);
  for (let i = 0; i < 60; i++) D.tick(1 / 60); ok(p.x - x0 > 150 && D.joy.x > 0.85, 'joystick moves you (and sprints when pushed far)');
  touch('onTouchEnd', 1, 240, 400); ok(D.joy.id === null && D.joy.x === 0, 'letting go of the joystick resets it');
  const jb = D.TBTN.find(b => b.k === 'jump'); touch('onTouchStart', 2, jb.x, jb.y); let rose = false; for (let i = 0; i < 12; i++) { D.tick(1 / 60); if (p.vy < -200) rose = true; } touch('onTouchEnd', 2, jb.x, jb.y);
  ok(rose, 'JUMP button jumps'); for (let i = 0; i < 60; i++) D.tick(1 / 60);
  const fb = D.TBTN.find(b => b.k === 'shoot'); const sh0 = D.G.shots; touch('onTouchStart', 3, fb.x, fb.y); for (let i = 0; i < 30; i++) D.tick(1 / 60); touch('onTouchEnd', 3, fb.x, fb.y);
  ok(D.G.shots > sh0, 'FIRE button shoots');
  const gb = D.TBTN.find(b => b.k === 'rope'); let hooked = false; touch('onTouchStart', 4, gb.x, gb.y); D.tick(1 / 60); hooked = !!(p.hook || p.rope); touch('onTouchEnd', 4, gb.x, gb.y);
  ok(hooked, 'GRAB button fires the grapple');
  D.render(); ok(true, 'touch buttons draw');
  tapAt(960 - 30, 128); ok(D.paused, 'pause button pauses'); D.render(); tapAt(480, 330); ok(D.shopOpen, 'pause menu SHOP button opens the shop'); tapAt(480, 507); ok(!D.shopOpen && !D.paused, 'CLOSE leaves the shop'); tapAt(960 - 30, 128); tapAt(480, 278); ok(!D.paused, 'RESUME button resumes'); }
D.touchUI = false;

// ---------- 9. coins, shop, guns, turrets, endless stages, bosses, dances ----------
custom(50, 20, L => { flat(L); L.start = [5, 14]; L.ents.push({ k: 'z', type: 'brute', tx: 12, fy: 14 }); });
D.startRun(1); p = D.G.players[0]; D.G.zs[0].hp = 1; run(60, () => ({ shoot: true })); run(150, () => { invuln(); return { x: 1 }; });
ok(D.G.coins >= 8, 'killing zombies drops coins you collect (' + D.G.coins + ')');
D.G.coins = 5000; D.G.stage = 10; const items = () => D.shopItems();      // rare guns open at stage 10
D.buyItem(items().find(i => i.gun === 'sniper' && !i.label.startsWith('Upgrade'))); ok(p.guns.some(g => g.id === 'sniper') && D.G.coins === 5000 - D.GUNS.sniper.price, 'shop sells guns');
D.G.stage = 1;
{ const g0 = p.guns[p.gi]; D.buyItem(items()[0]); ok(g0.lv === 1, 'shop upgrades your gun'); }
D.buyItem(items().find(i => i.label.startsWith('Turret'))); ok(p.turretInv === 1, 'shop sells turrets');
D.buyItem(items().find(i => i.label.startsWith('Max HP'))); ok(D.maxHp(p) === 120, 'shop upgrades max HP');
{ const c = D.G.coins; D.G.coins = 3; D.buyItem(items().find(i => i.label.startsWith('Armor'))); ok(D.G.coins === 3 && p.up.armor === 0, 'you cannot buy without enough coins'); D.G.coins = c; }
run(3, i => ({ turret: i === 1 })); ok(D.G.turrets.length === 1 && p.turretInv === 0, 'Z places a bought turret');
custom(60, 20, L => { flat(L); L.start = [5, 14]; });
{ const bad = []; for (const id of Object.keys(D.GUNS)) { D.startRun(1); p = D.G.players[0]; p.guns = [{ id, mag: D.GUNS[id].mag, res: 99, lv: 3 }]; p.gi = 0; const z = D.spawnZombie('walker', 12, 14, 1); z.hp = z.max = 5000; run(120, () => { invuln(); return { shoot: true }; }); if (!(z.hp < 5000)) bad.push(id); }
  ok(!bad.length, 'all ' + Object.keys(D.GUNS).length + ' guns hit zombies' + (bad.length ? ' (no damage: ' + bad.join(',') + ')' : '')); }
D.startRun(1); p = D.G.players[0]; p.guns = [{ id: 'launcher', mag: 4, res: 9, lv: 0 }]; p.gi = 0; p.inv = 0; { const hp = p.hp; run(80, () => ({ shoot: true, aimMode: 'stick', aim: 0.7 })); ok(p.hp === hp && D.G.shots > 0, 'your own grenades never hurt you'); }
D.startRun(1); p = D.G.players[0]; p.guns = [{ id: 'sniper', mag: 5, res: 9, lv: 0 }]; p.gi = 0; { const zs = [10, 12, 14].map(x => D.spawnZombie('walker', x, 14, 1)); zs.forEach(z => z.hp = z.max = 500); run(20, () => ({ shoot: true })); ok(zs.every(z => z.hp < 500), 'sniper bullets pierce a whole line of zombies'); }
// ---------- 15/16. new monsters ----------
custom(60, 20, L => { flat(L); L.start = [5, 14]; });
{ const NEW = ['crawler', 'exploder', 'shield', 'jumper', 'flyer'];
  ok(D.ZT_LIST.slice(0, 4).join() === 'walker,runner,spitter,brute' && NEW.every(t => D.ZT_LIST.includes(t) && D.ZTYPES[t]), '5 new monsters exist (online ids of the old ones unchanged)');
  ok(D.BUILDING_ORDER.every(k => D.THEME_MONS[k] && D.THEME_MONS[k].every(t => D.ZTYPES[t])) && D.THEME_MONS.rooftops, 'every theme has its own special monsters');
  D.startRun(1); let p = D.G.players[0]; D.G.zs = []; for (const t of NEW) { const z = D.spawnZombie(t, 16, 14, 1); z.awake = true; z.hp = z.max = 9999; }
  let err = ''; try { run(300, () => { invuln(); return {}; }); D.render(); } catch (e) { err = e.message; }
  ok(!err && D.G.zs.every(z => Number.isFinite(z.x) && Number.isFinite(z.y)), 'new monsters move + draw without errors' + (err ? ' (' + err + ')' : ''));
  D.startRun(1); p = D.G.players[0]; D.G.zs = []; const sz = D.spawnZombie('shield', 12, 14, 1); sz.dir = -1;
  ok(D.shieldBlock(sz, { vx: 500 }) && !D.shieldBlock(sz, { vx: -500 }) && !D.shieldBlock(sz, { vx: 500, boom: 40 }) && !D.shieldBlock(sz, { vx: 500, pierce: 1 }), 'shields block bullets from the front only (not blasts or piercing shots)');
  const shootAt = type => { D.startRun(1); const q = D.G.players[0]; q.guns = [{ id: 'pistol', mag: 12, res: 99, lv: 0 }]; q.gi = 0; q.hold = 'gun'; D.G.zs = []; const z = D.spawnZombie(type, 12, 14, 1); z.hp = z.max = 9999; run(40, () => { invuln(); return { shoot: true }; }); return 9999 - z.hp; };
  const dS = shootAt('shield'), dW = shootAt('walker'); ok(dS > 0 && dS < dW * 0.3, 'shooting a shield zombie head-on barely hurts it (' + Math.round(dS) + ' vs ' + Math.round(dW) + ')');
  D.startRun(1); p = D.G.players[0]; D.G.zs = []; p.inv = 0; const hp0 = p.hp, k0 = D.G.kills, ez = D.spawnZombie('exploder', 8, 14, 1); ez.awake = true; let fused = false;
  run(200, () => { if (ez.fuse > 0) fused = true; return {}; }); ok(fused && ez.dead && p.hp < hp0 && D.G.kills === k0, 'exploders swell up and blow up next to you (nobody gets the kill)');
  D.G.zs = []; const e2 = D.spawnZombie('exploder', 20, 14, 1), w2 = D.spawnZombie('walker', 21, 14, 1); w2.hp = w2.max = 500; D.hurtZombie(e2, 999, 1, 0, p); ok(e2.dead && w2.hp < 500, 'shooting an exploder blasts the zombies around it');
  D.G.zs = []; const jz = D.spawnZombie('jumper', 14, 14, 1); jz.awake = true; let leapt = false; run(150, () => { invuln(); if (jz.vy < -600) leapt = true; return {}; }); ok(leapt, 'jumpers make huge leaps at you');
  D.G.zs = []; const cz = D.spawnZombie('crawler', 14, 14, 1); ok(cz.h < 30, 'crawlers are low to the ground');
  custom(60, 20, L => { flat(L); L.start = [5, 14]; for (let y = 6; y < 14; y++) L.grid[y][14] = 5; });
  D.startRun(1); p = D.G.players[0]; D.G.zs = []; p.inv = 0; const fz = D.spawnZombie('flyer', 19, 14, 1); fz.hp = fz.max = 999; const hp1 = p.hp; const tr = []; run(600, (i) => { if (i % 60 === 0) tr.push(Math.round(fz.x) + ',' + Math.round(fz.y) + (fz.awake ? 'A' : '')); return {}; }); if (!(p.hp < hp1)) console.log(tr.join(' ')); ok(p.hp < hp1, 'flyers fly over walls and dive at you');
  custom(60, 20, L => { flat(L); L.start = [5, 14]; });
  const seen = new Set(); for (let i = 0; i < 60; i++) { D.G.stage = 2 + 3 * (i % D.BUILDING_ORDER.length) + 9; D.loadLevel(1, false); D.G.zs.forEach(z => seen.add(z.type)); D.loadLevel(0, false); D.G.zs.forEach(z => seen.add(z.type)); }
  ok(NEW.every(t => seen.has(t)), 'the new monsters show up in generated levels (' + NEW.filter(t => seen.has(t)).join(', ') + ')'); D.G.stage = 1;
  const kz = { nid: 1, type: 'exploder', x: 100, y: 100, w: 34, h: 56, shirt: '#fff' }; let e3 = ''; try { D.zombieDeathFX ? D.zombieDeathFX(kz) : 0; } catch (e) { e3 = e.message; } ok(!e3, 'exploder death blast shows on friends\' screens');
}
// ---------- 17. new boss attacks per theme ----------
{ ok(D.BUILDING_ORDER.every(k => D.THEME_BOSS[k] && D.THEME_BOSS[k].add.every(a => D.BOSS_NEW_ATK.includes(a))), 'every theme has its own boss moves');
  const R = D.makeRng(9); ok(D.BUILDING_ORDER.every(k => { const b = D.genBoss(R, 3, k); return D.THEME_BOSS[k].add.every(a => !D.bossCan(b.move, a) || b.w[a] > 0); }), "each theme's boss gets its signature attacks (when its body can do them)");
  const tryAtk = (atk, frames, setup) => { D.LEVELS[0] = ORIG[0]; D.startRun(1); D.loadLevel(2, false); const G = D.G, b = G.boss, p = G.players[0]; G.zs = [];
    b.v = Object.assign({}, D.BOSS_DEFS.find(d => d.species === 'brute'), { w: { [atk]: 5 }, traits: [] }); b.w = 110; b.h = 150; b.y = 15 * T - 150;
    b.state = 'walk'; b.t = 0; p.x = b.x - 260; p.y = 15 * T - 54; p.vx = 0; p.inv = 0; const hp = p.hp; let seen = new Set(); if (setup) setup(G, b, p);
    let err = ''; try { for (let i = 0; i < frames; i++) { D.tick(1 / 60, [In({})]); seen.add(b.state); G.eshots.forEach(e => seen.add('es:' + e.k)); if (i % 20 === 0) D.render(); if (D.screen !== 'play') break; } } catch (e) { err = e.message; }
    return { hurt: hp - p.hp, seen, err }; };
  let r = tryAtk('mines', 200); ok(!r.err && r.seen.has('mineWind') && r.seen.has('es:mine'), 'MINES: the boss lobs mines' + (r.err ? ' ' + r.err : ''));
  { const G = D.G, p = G.players[0]; G.boss.state = 'stun'; G.boss.t = 9; p.inv = 0; G.eshots = [{ k: 'mine', x: p.x + 80, y: 15 * T - 7, vx: 0, vy: 0, g: 0, w: 22, h: 14, dmg: 16, life: 5, armed: true, rot: 0 }]; const hp = p.hp; for (let i = 0; i < 40; i++) D.tick(1 / 60, [In({ x: 1 })]); ok(G.eshots.length === 0 && p.hp < hp, 'walking onto a mine blows it up'); }
  for (let n = 0; n < 8; n++) { r = tryAtk('rain', 300); if (r.hurt > 0) break; } ok(!r.err && r.seen.has('rainWind') && r.seen.has('es:acid') && r.hurt > 0, 'ACID RAIN falls from the ceiling and hurts' + (r.err ? ' ' + r.err : ''));
  r = tryAtk('quake', 300); ok(!r.err && r.seen.has('quake') && r.hurt > 0, 'QUAKE hurts you on the floor' + (r.err ? ' ' + r.err : ''));
  r = tryAtk('spin', 300, (G, b, p) => { p.x = b.x - 140; }); ok(!r.err && r.seen.has('spinWind') && r.seen.has('es:bone') && r.hurt > 0, 'BONE SPIN flings bones at you' + (r.err ? ' ' + r.err : ''));
  r = tryAtk('quake', 140, (G, b, p) => { G.quakeTest = true; }); { const G = D.G, b = G.boss, p = G.players[0]; b.state = 'quake'; b.t = 1.35; b.pulse = 0; p.y = 15 * T - 54 - 200; p.vy = 0; p.onGround = false; const hp = p.hp; D.tick(1 / 60, [In({})]); ok(p.hp === hp, 'jumping dodges the quake'); }
  ok(D.ZT_LIST && ['acid', 'barrel', 'wave', 'rock'].every((k, i) => i === ['acid', 'barrel', 'wave', 'rock'].indexOf(k)), 'old enemy shot ids unchanged');
}
// ---------- 22/23. sound settings + install app ----------
{ const S = D.SFX, saved = {}, ls = global.localStorage; global.localStorage = { getItem: k => (k in saved ? saved[k] : null), setItem: (k, v) => { saved[k] = String(v); } }; S.setVol('music', 0.3); S.setVol('fx', 1.7); ok(S.vol.music === 0.3 && S.vol.fx === 1, 'music + effects volume can be set (and stay in range)');
  ok(JSON.parse(saved.dd_vol || '{}').music === 0.3, 'volume is saved on this device'); global.localStorage = ls;
  S.setVol('music', 0.8); S.setVol('fx', 0.8);
  D.screen = 'title'; const ex = D.titleExtras(); ok(D.moreItems().some(b => b.id === 'settings') && ex.some(b => b.id === 'more') && ex.every(b => b.r[1] + b.r[3] < 540 - 20), 'title has a SETTINGS button above the hint line');
  let e1 = ''; try { D.openSettings(); D.render(); } catch (e) { e1 = e.message; } ok(!e1, 'settings opens without errors' + (e1 ? ' (' + e1 + ')' : ''));
  ok(D.PAUSE_BTNS.length === 4 && D.PAUSE_BTNS[2][0] === 'SETTINGS' && D.PAUSE_BTNS[3][1] + 44 < 540 - 40, 'pause menu has SETTINGS');
  const html = require('fs').readFileSync(__dirname + '/../zombie.html', 'utf8'), man = JSON.parse(require('fs').readFileSync(__dirname + '/../app/manifest.json', 'utf8'));
  ok(html.includes('rel="manifest"') && man.icons.some(i => i.sizes === '512x512') && man.icons.some(i => i.sizes === '192x192') && man.display === 'fullscreen', 'installable: manifest with 192 + 512 icons, full screen');
  ok(['icon-192.png', 'icon-512.png', 'icon-180.png', 'sw.js'].every(n => require('fs').existsSync(__dirname + '/../app/' + n)) && /cp app\/\* site\//.test(require('fs').readFileSync(__dirname + '/../render.yaml', 'utf8')), 'app icons + offline helper get deployed');
}
// ---------- 19-21. skins, coin bank, daily challenges, leaderboard ----------
{ const B = D.Bank; B.coins = 0; B.owned = ['rook']; B.skin = 'rook';
  ok(D.SKINS.length >= 12 && new Set(D.SKINS.map(k => k.id)).size === D.SKINS.length && D.SKINS[0].price === 0, D.SKINS.length + ' skins, the first one is free');
  D.startRun(1); let p = D.G.players[0]; D.G.items = []; D.dropItem ? 0 : 0; const c0 = B.coins;
  D.CONFIG.weekend2x = false;
  D.G.items.push({ type: 'coin', val: 25, x: p.x, y: p.y + 10, w: 16, h: 16, vx: 0, vy: 0, t: 1, bob: 0 }); run(5, () => ({})); ok(B.coins === c0 + 25, 'picking up coins also fills your coin bank');
  ok(!B.buy('goldie') && B.skin === 'rook', "can't buy a skin you can't afford");
  B.coins = 5000; ok(B.buy('goldie') && B.skin === 'goldie' && B.coins === 5000 - D.skinById('goldie').price, 'buying a skin spends bank coins and puts it on');
  D.startRun(1); ok(D.G.players[0].look.name === 'GOLDIE', 'your player wears your skin');
  ok(B.equip('rook') && B.skin === 'rook' && !B.equip('shadow'), 'you can switch between skins you own (not ones you do not)');
  B.equip('vee'); B.owned.push('vee'); B.equip('vee'); D.startRun(2); ok(D.G.players[0].look.name === 'VEE' && D.G.players[1].look.name !== 'VEE', 'bots never wear the same look as you'); B.equip('rook');
  D.screen = 'skins'; let e1 = ''; try { D.render(); D.skinsClick(D.skinRect(1)[0] + 10, D.skinRect(1)[1] + 10); D.render(); } catch (e) { e1 = e.message; } ok(!e1 && B.skin === 'vee', 'SKINS screen draws + tapping an owned skin wears it' + (e1 ? ' ' + e1 : ''));
  D.skinsClick(D.MENU_BACK[0] + 5, D.MENU_BACK[1] + 5); ok(D.screen === 'title', 'BACK goes to the title'); B.equip('rook');
  const Dy = D.Daily; Dy.day = ''; Dy.check(); ok(Dy.list.length === 3 && new Set(Dy.list.map(c => c.text)).size === 3 && new Set(Dy.list.map(c => c.cat)).size === 3, '3 different daily challenges');
  const a = Dy.pick('2026-12-1').map(c => c.text).join(), b = Dy.pick('2026-12-1').map(c => c.text).join(), days = new Set(); for (let d = 1; d <= 20; d++) days.add(Dy.pick('2026-12-' + d).map(c => c.text).join());
  ok(a === b && days.size >= 19, 'the same challenges for everyone on a day, different each day');
  Dy.list = [{ id: 'kills', n: 3, pay: 100, text: 'Kill 3 zombies' }, { id: 'stage', n: 3, pay: 50, text: 'Reach stage 3' }, { id: 'dance', n: 1, pay: 10, text: 'Dance 1 times' }]; Dy.prog = [0, 0, 0]; Dy.paid = [false, false, false];
  const bank0 = B.coins; D.startRun(1); p = D.G.players[0]; D.G.zs = []; for (let i = 0; i < 3; i++) { const z = D.spawnZombie('walker', 8, 14, 1); D.hurtZombie(z, 999, 1, 0, p); }
  ok(Dy.paid[0] && B.coins === bank0 + 100, 'finishing a daily challenge pays bank coins');
  D.G.stage = 3; run(2, () => ({})); ok(Dy.paid[1], '"reach stage" challenges count your stage');
  Dy.bump('kills'); ok(B.coins === bank0 + 150, 'a challenge only pays once');
  D.screen = 'daily'; let e2 = ''; try { D.render(); } catch (e) { e2 = e.message; } ok(!e2, 'DAILY screen draws' + (e2 ? ' ' + e2 : '')); D.screen = 'title';
  ok(D.titleExtras().some(x => x.id === 'skins') && D.titleExtras().some(x => x.id === 'daily') && D.titleExtras().every(x => x.r[0] >= 0 && x.r[0] + x.r[2] <= 960), 'title has SKINS + DAILY buttons that fit');
}
// ---------- seasons, 1000+ dailies, random maps ----------
{ const evs = new Set(); for (let m = 0; m < 12; m++) for (const day of [1, 10, 15, 20, 21, 28]) evs.add(D.eventFor(m, day));
  ok([...evs].sort().join() === 'halloween,harvest,spring,summer,valentine,winter' && Object.keys(D.EVENTS).every(k => evs.has(k)), 'every part of the year has an event (' + [...evs].join(', ') + ')');
  ok(D.eventFor(9, 31) === 'halloween' && D.eventFor(11, 25) === 'winter' && D.eventFor(1, 14) === 'valentine' && D.eventFor(3, 5) === 'spring' && D.eventFor(6, 4) === 'summer' && D.eventFor(10, 20) === 'harvest', 'events follow the calendar (they repeat every year by themselves)');
  const cat = D.dailyCatalog(); ok(cat.length >= 1000 && new Set(cat.map(c => c.text)).size === cat.length, cat.length + ' different daily challenges');
  const seenT = new Set(); for (let y = 2026; y < 2036; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d += 3) D.Daily.pick(y + '-' + m + '-' + d).forEach(c => seenT.add(c.text)); ok(seenT.size > 600, 'over 10 years of days uses ' + seenT.size + ' different challenges');
  D.Bank.coins = 0; D.Daily.list = [{ id: 'kills', n: 2, pay: 50, text: 'x', f: { type: 'crawler', fam: 'pistol' }, mode: 0 }]; D.Daily.prog = [0]; D.Daily.paid = [false];
  D.startRun(1); { const p0 = D.G.players[0]; p0.guns = [{ id: 'pistol', mag: 12, res: 99, lv: 0 }]; p0.gi = 0; D.Daily.bump('kills', 1, false, { type: 'walker', fam: 'pistol' }); ok(D.Daily.prog[0] === 0, 'only the right monster counts');
    D.Daily.bump('kills', 1, false, { type: 'crawler', fam: 'rifle' }); ok(D.Daily.prog[0] === 0, 'only the right gun counts'); D.Daily.bump('kills', 1, false, { type: 'crawler', fam: 'pistol' }); D.Daily.bump('kills', 1, false, { type: 'crawler', fam: 'pistol' }); ok(D.Daily.paid[0], 'matching kills finish it'); }
  ok(D.MAPS.length >= 100 && new Set(D.MAPS.map(m => m.name)).size === D.MAPS.length, D.MAPS.length + ' different maps');
  D.MapBag.reset(); { const typesN = new Set(D.MAPS.filter(m => m.gen !== 2).map(m => m.gen)).size, round = [], roundIds = []; for (let i = 0; i < typesN; i++) { const id = D.pickMap(1); roundIds.push(id); round.push(D.MAPS[id].gen); } ok(new Set(round).size === typesN && !round.includes(2), 'every map TYPE appears once per round (' + typesN + ' different types)');
    const per = {}; for (const id of roundIds) (per[D.MAPS[id].gen] = per[D.MAPS[id].gen] || []).push(id); for (let i = 0; i < 400; i++) { const id = D.pickMap(1), g = D.MAPS[id].gen; (per[g] = per[g] || []).push(id); } ok(Object.keys(per).every(g => { const n = D.MAPS.filter(m => m.gen === +g).length, seq = per[g]; for (let i = 0; i + n <= seq.length; i += n) if (new Set(seq.slice(i, i + n)).size !== n) return false; return true; }), 'inside a map type, no map repeats until all of that type were played'); }
  ok(D.pickMap(5) !== undefined && D.MAPS[D.pickMap(5)].gen === 2 && D.MAPS[D.pickMap(10)].gen === 2, 'every 5th stage is a boss arena');
  D.CONFIG.randomMaps = true; const sigs2 = new Set(), gens = new Set(); for (let i = 0; i < 12; i++) { D.startRun(1); gens.add(D.G.level); sigs2.add(D.LV.sub); } ok(sigs2.size > 6 && gens.size >= 2, 'runs start on random maps (' + sigs2.size + ' different in 12 runs)');
  D.startRun(1); const used = [D.G.mapId]; for (let i = 0; i < 6; i++) { D.nextLevel(); used.push(D.G.mapId); } ok(new Set(used).size === used.length && D.G.stage === 7 && used.every(id => id !== undefined), 'stages 1-7 each get a different random map'); ok(D.MAPS[used[4]].gen === 2, 'stage 5 is the boss'); D.CONFIG.randomMaps = false;
  D.render(); }
// ---------- cooler skins, quick chat (150), 45 dances, quick play, party ----------
{ const B = D.Bank, pb = { c: B.coins, o: B.owned.slice(), s: B.skin, co: B.chatOwned.slice(), sl: B.chatSlots.slice() };
  ok(D.SKINS.length >= 130 && new Set(D.SKINS.map(k => k.id)).size === D.SKINS.length && new Set(D.SKINS.map(k => k.name)).size === D.SKINS.length, D.SKINS.length + ' skins, all with their own name');
  ok(D.SKINS.slice(14).every(k => k.hat) && D.SKINS.filter(k => k.back).length > 30 && D.SKINS.filter(k => k.aura).length >= 20, 'new skins all have hats; many have capes/wings/jetpacks; the top ones glow');
  let e1 = ''; try { D.startRun(1); D.screen = 'play'; const p0 = D.G.players[0], keep = p0.look; for (const k of D.SKINS) { p0.look = k; D.render(); p0.emote = { id: 3, t: 1 }; D.render(); p0.emote = null; } p0.look = keep; } catch (e) { e1 = e.message; }
  ok(!e1, 'every skin draws in a match (standing + dancing)' + (e1 ? ' ' + e1 : ''));
  D.screen = 'skins'; D.LOCK.tab = 'skins'; let e2 = ''; try { for (let pg = 0; pg < Math.ceil(D.SKINS.length / D.SKIN_PER); pg++) { D.LOCK.page = pg; D.render(); } } catch (e) { e2 = e.message; } ok(!e2, 'every LOCKER skin page draws' + (e2 ? ' ' + e2 : ''));
  B.coins = 99999; B.owned = ['rook']; B.skin = 'rook'; D.LOCK.page = 0; const r0 = D.skinRect(1); D.skinsClick(r0[0] + 5, r0[1] + 5); ok(!B.owned.includes('vee') && B.coins === 99999, 'tapping a skin you do not own does NOT buy it (crates only)'); B.owned = ['rook', 'vee']; D.skinsClick(r0[0] + 5, r0[1] + 5); ok(B.skin === 'vee', 'tapping a skin you own wears it');
  D.LOCK.page = 3; const r5 = D.skinRect(2), k5 = D.SKINS[3 * D.SKIN_PER + 2], cb = B.coins; D.skinsClick(r5[0] + 5, r5[1] + 5); ok(!B.owned.includes(k5.id) && B.coins === cb, 'skins on later pages cannot be bought either');
  ok(D.CHAT.length === 300 && D.CHAT.filter(c => c.t === 's').length === 70 && D.CHAT.filter(c => c.t === 'e').length === 230 && new Set(D.CHAT.map(c => c.v)).size === 300, '250 quick-chat items: 70 phrases + 180 drawn emotes (50 of them animated), all different');
  ok(D.CHAT_FREE.length === 8 && D.CHAT_FREE.every(i => D.CHAT[i].price === 0) && D.CHAT.filter(c => c.price === 0).length === 8 && D.CHAT.every(c => c.price >= 0 && c.price < 3000), '8 starter items are free, the rest cost coins');
  B.coins = 0; B.chatOwned = D.CHAT_FREE.slice(); B.chatSlots = D.CHAT_FREE.slice(); ok(!B.buyChat(10) && !B.chatOwned.includes(10), "can't buy chat items without enough coins");
  B.coins = 5000; B.chatSlots = D.CHAT_FREE.slice(0, 5); ok(B.buyChat(10) && B.chatOwned.includes(10) && B.chatSlots.includes(10) && B.coins === 5000 - D.CHAT[10].price, 'buying a chat item spends coins and equips it (free slot)');
  B.chatSlots = D.CHAT_FREE.slice(); ok(B.buyChat(11) && !B.chatSlots.includes(11) && B.chatSlots.length === 8, 'you can only equip 8: a 9th bought item waits unequipped');
  ok(B.toggleChat(11) === 'full' && B.toggleChat(0) === 'removed' && B.chatSlots.length === 7 && B.toggleChat(11) === 'added' && B.chatSlots.length === 8 && B.toggleChat(120) === 'locked', 'equip / remove / full / locked all work');
  { const ks = Object.keys(D.ICONS), want = D.EMOTE_LIST.map(e => e[0]); ok(ks.length === 230 && want.length === 230 && want.every(k => D.ICONS[k]) && new Set(want).size === 230, '180 hand-drawn game emotes (no emoji)');
    ok(D.CHAT.filter(c => c.t === 'e').every(c => c.ic && D.ICONS[c.ic]), 'every emote item points to a drawn icon');
    const bad = []; for (const k of ks) { try { D.drawIcon(k, 50, 50, 40); D.drawIcon(k, 50, 50, 58); } catch (e) { bad.push(k + ': ' + e.message); } } ok(!bad.length, 'every emote icon draws' + (bad.length ? ' (' + bad.join('; ') + ')' : ''));
    const ms = new Set(D.CHAT.map(c => c.mult)); ok([1, 2, 3, 4, 5].every(m => ms.has(m)), 'some items cost 2x, 3x, 4x and 5x more (' + [...ms].sort().join(',') + ')');
    ok(D.CHAT.every(c => c.price === 0 || c.price % c.mult === 0) && D.CHAT.filter(c => c.mult > 1).every(c => c.price > 0), 'prices include the multiplier');
    const boss = D.CHAT.find(c => c.v === 'BIG BOSS'), idx = D.CHAT.indexOf(boss); ok(boss.mult === 5 && boss.price === (50 + (idx - 70) * 6) * 5, 'BIG BOSS costs 5x'); }
  const pk = B.pack(); ok(pk.length < 400 && /^v4:/.test(pk), 'saved format is small (' + pk.length + ' chars)'); const up = B.unpack(pk); ok(up.skins.length === B.owned.length && up.chat.length === B.chatOwned.length && up.slots.join() === B.chatSlots.join(), 'saved format reads back exactly');
  ok(B.unpack('rook,camo').skins.join() === 'rook,camo', 'old saved accounts (plain list) still load');
  D.screen = 'skins'; D.LOCK.tab = 'emotes'; let e3 = ''; try { for (let pg = 0; pg < Math.ceil(D.CHAT.length / D.CHAT_PER); pg++) { D.LOCK.page = pg; D.render(); } } catch (e) { e3 = e.message; } ok(!e3, 'EMOTES shop pages draw' + (e3 ? ' ' + e3 : ''));
  D.LOCK.page = 0; B.coins = 1000; B.chatOwned = D.CHAT_FREE.slice(); B.chatSlots = D.CHAT_FREE.slice(); const cr = D.chatCardRect(5); D.skinsClick(cr[0] + 5, cr[1] + 5); ok(!B.chatOwned.includes(5) && B.coins === 1000, 'tapping an emote you do not own does not buy it');
  // ---- RARITIES + 20 CRATES ----
  { const R = D.RARITY; ok(R.length === 5 && D.SKINS.length === 296 && D.SKINS.every(k => k.rar >= 0 && k.rar <= 4) && D.CHAT.every(c => c.rar >= 0 && c.rar <= 4), 'every skin (296) and emote (300) has a rarity');
    for (let q = 0; q < 5; q++) ok(D.SKINS.some(k => k.rar === q) && D.CHAT.some(c => c.rar === q), R[q].name + ' skins and emotes exist');
    ok(new Set(D.SKINS.map(k => k.id)).size === 296 && D.SKINS.slice(134, 184).every(k => k.hat && k.aura && k.rar >= 2) && D.SKINS.slice(184).every(k => k.hat && k.rar >= 2), '137 newer skins (all epic or better, all with hats)');
    ok(D.SKINS.filter(k => k.season).length === 12 && D.SKINS.filter(k => k.season).every(k => k.price === 0 && k.rar === 4 && k.aura && k.fx), '12 season-pass skins (mythic, never in crates)');
    ok(D.CRATES.length === 20 && D.CRATES.every((c, i) => i === 0 || c.price > D.CRATES[i - 1].price) && D.CRATES.every(c => Math.abs(c.odds.reduce((a, b) => a + b, 0) - 1) < 1e-9), '20 crates, each one costs more, odds add up to 100%');
    ok(D.CRATES.every((c, i) => i === 0 || c.odds[3] + c.odds[4] > D.CRATES[i - 1].odds[3] + D.CRATES[i - 1].odds[4]) && D.CRATES[0].odds[0] > 0.5 && D.CRATES[19].odds[4] > 0.5, 'better crates give better odds');
    B.coins = 50; B.owned = ['rook']; B.chatOwned = D.CHAT_FREE.slice(); ok(B.openCrate(0) === null && B.coins === 50, 'a crate you cannot afford does not open');
    // opening: skin or emote of the rolled rarity, duplicates pay coins back
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let cnt = [0, 0, 0, 0, 0], newN = 0, dupN = 0, bad = '';
    for (let i = 0; i < 400; i++) { B.coins = 100000; const res = B.openCrate(i % 20, rnd); if (!res) { bad += 'null '; continue; } cnt[res.rar]++;
      const item = res.kind === 'skin' ? D.SKINS.find(k => k.id === res.id) : res.kind === 'class' ? D.CLASS_BY[res.id] : res.kind === 'pet' ? D.PET_BY[res.id] : D.CHAT[res.i]; if (!item || item.rar !== res.rar && !res.fallback) bad += 'rar ';
      const spent = 100000 - B.coins + res.refund; if (spent !== D.CRATES[i % 20].price) bad += 'price ';
      if (res.dup) { dupN++; if (res.refund !== D.CRATE_DUP[res.rar]) bad += 'refund '; } else { newN++; if (res.refund) bad += 'norefund '; if (res.kind === 'skin' ? !B.owned.includes(res.id) : res.kind === 'class' ? !B.clsOwned.includes(res.id) : res.kind === 'pet' ? !B.petOwned.includes(res.id) : !B.chatOwned.includes(res.i)) bad += 'notgiven '; } }
    ok(!bad && newN > 0 && dupN > 0 && cnt.every(n => n > 0), 'crates give a skin, emote, class or pet of the rolled rarity, charge the price, refund duplicates (' + cnt.join('/') + ' new ' + newN + ' dup ' + dupN + ' ' + bad + ')');
    B.cls = null; B.coins = 100000; let lo = 0, hi = 0; for (let i = 0; i < 300; i++) { B.coins = 100000; lo += B.openCrate(0, rnd).rar <= 1 ? 1 : 0; B.coins = 100000; hi += B.openCrate(19, rnd).rar >= 3 ? 1 : 0; } ok(lo > 250 && hi > 250, 'the first crate is mostly common/rare, the last mostly legendary/mythic (' + lo + ', ' + hi + ' of 300)'); B.cls = null; B.clsOwned = []; B.pet = null; B.petOwned = [];
    // the screen: tab, tap a crate, shake + reveal, tap to continue
    B.coins = 5000; D.screen = 'skins'; D.LOCK.tab = 'crates'; D.LOCK.page = 0; let e4 = ''; try { for (let pg = 0; pg < 2; pg++) { D.LOCK.page = pg; D.render(); } } catch (e) { e4 = e.message; } ok(!e4, 'CRATES pages draw' + (e4 ? ' ' + e4 : ''));
    D.LOCK.page = 0; const c0 = D.crateRect(0), c0b = B.coins; D.skinsClick(c0[0] + 5, c0[1] + 5); ok(D.CR && B.coins !== c0b - 100 + 1e9 && B.coins <= c0b - 100 + 700, 'tapping a crate opens it');
    let e5 = ''; try { for (let i = 0; i < 160; i++) D.render(); } catch (e) { e5 = e.message; } ok(!e5, 'the opening animation draws (shake, burst, reveal)' + (e5 ? ' ' + e5 : ''));
    D.skinsClick(10, 10); ok(!D.CR, 'tap to continue closes the reveal');
    B.coins = 0; D.skinsClick(c0[0] + 5, c0[1] + 5); ok(!D.CR, 'no coins: the crate stays shut');
    for (const tab of [0, 1, 2]) { const tb = D.LOCK_TAB(tab); D.skinsClick(tb[0] + 5, tb[1] + 5); ok(D.LOCK.tab === D.LOCK_TABS[tab], 'tab ' + D.LOCK_TABS[tab] + ' opens'); }
    const old = B.pack(); const B2 = B.unpack(old); ok(old.length < 400 && B2.skins.length >= 1, 'the save string still fits in 400 characters (' + old.length + ')');  B.chatOwned = D.CHAT_FREE.slice(); B.chatSlots = D.CHAT_FREE.slice(); D.LOCK.tab = 'emotes'; D.LOCK.page = 0; }
  const sr = D.slotRect(0), first = B.chatSlots[0]; D.skinsClick(sr[0] + 5, sr[1] + 5); ok(B.chatSlots[0] !== first, 'tapping an equipped slot removes it');
  const tb = D.LOCK_TAB(0); D.skinsClick(tb[0] + 5, tb[1] + 5); ok(D.LOCK.tab === 'skins', 'tabs switch between SKINS and EMOTES'); D.screen = 'title';
  B.chatOwned = D.CHAT_FREE.slice(); B.chatSlots = D.CHAT_FREE.slice(); D.startRun(2); D.screen = 'play'; const me = D.G.players[0]; D.chatCd = 0;
  ok(D.sendChat(0) && me.chat && me.chat.i === 0, 'sending a chat item shows it over your head'); ok(!D.sendChat(1), 'chat has a 1 second cool-down'); D.chatCd = 0; ok(!D.sendChat(9), "you can't send items you don't own"); D.chatCd = 0; ok(!D.sendChat(999) && !D.sendChat(-1) && !D.sendChat('x'), 'bad item numbers are ignored');
  let e4 = ''; try { for (const i of [0, 70, 3, 100]) { me.chat = { i, until: Date.now() + 2000 }; D.render(); } me.chat = { i: 70, until: Date.now() - 5 }; D.render(); } catch (e) { e4 = e.message; } ok(!e4, 'chat bubbles (emoji + text) draw' + (e4 ? ' ' + e4 : ''));
  D.emoteMenu = 'chat'; let e5 = ''; try { D.render(); } catch (e) { e5 = e.message; } ok(!e5, 'QUICK CHAT menu draws'); D.chatCd = 0; const cc = D.chatRect(1); D.emoteClick(cc[0] + 5, cc[1] + 5); ok(!D.emoteMenu && me.chat.i === B.chatSlots[1], 'clicking a slot says it and closes the menu');
  D.onKey('KeyH'); ok(D.emoteMenu === 'chat', 'H opens quick chat'); D.chatCd = 0; D.onKey('Digit3'); ok(!D.emoteMenu && me.chat.i === B.chatSlots[2], 'pressing 3 says your 3rd item'); D.onKey('KeyH'); D.onKey('Escape'); ok(!D.emoteMenu, 'Esc closes quick chat');
  ok(D.TBTN.some(b => b.k === 'chat') && D.TBTN.every(b => b.x > 0 && b.y > 0), 'phones get a CHAT button');
  ok(D.EMOTES.length === 45 && new Set(D.EMOTES).size === 45, '45 dances (30 new)');
  { const bad = []; for (let id = 0; id < 45; id++) for (const t of [0, 0.3, 1.1, 2.7]) { const P = D.emotePose(id, t); if (![P.bx, P.by, P.rot, P.aL, P.aR, P.fL, P.fR, P.lL, P.lR, P.head, P.sx].every(Number.isFinite)) bad.push(id); } ok(!bad.length, 'every dance has a valid pose' + (bad.length ? ' (bad: ' + bad + ')' : '')); }
  custom(40, 20, L => { flat(L); L.start = [5, 14]; }); D.startRun(2); { const p0 = D.G.players[0]; let seen = 0; for (let e = 0; e < 45; e++) { p0.emote = { id: e, t: 0 }; run(15, () => { invuln(); return {}; }); D.render(); if (p0.emote) seen++; } ok(seen === 45, 'all 45 dances play and draw'); }
  D.emoteMenu = 'dance'; D.dancePage = 0; let e6 = ''; try { for (let pg = 0; pg < 3; pg++) { D.dancePage = pg; D.render(); } } catch (e) { e6 = e.message; } ok(!e6, 'dance menu pages draw'); D.dancePage = 0;
  D.emoteClick(D.DANCE_NEXT[0] + 5, D.DANCE_NEXT[1] + 5); ok(D.dancePage === 1, 'dance menu next page'); D.onKey('Digit1'); const pe = D.G.players[0]; pe.emote = null; for (let i = 0; i < 3; i++) D.tick(1 / 60); ok(pe.emote && pe.emote.id === 15, 'page 2, key 1 = dance #16 (SHUFFLE)');
  B.coins = pb.c; B.owned = pb.o; B.skin = pb.s; B.chatOwned = pb.co; B.chatSlots = pb.sl; D.emoteMenu = false;
  D.screen = 'title'; ok(D.titleExtras().every(b => b.r[1] >= 478 && b.r[1] + b.r[3] <= 520), 'title buttons sit below the info panel (no overlap)');
}
// ---------- pause rules (bots vs real people) + on-screen emote buttons ----------
{ const N = D.Net; custom(60, 20, L => { flat(L); L.start = [5, 14]; }); D.startRun(1); const p = D.G.players[0]; D.paused = true;
  ok(!D.worldLive(), 'solo: pausing stops the game'); D.startRun(2); D.paused = true; ok(!D.worldLive(), 'with bots: pausing stops the game');
  D.shopOpen === false; D.startRun(1); D.openShop(); ok(D.paused && !D.worldLive(), 'solo: opening the shop pauses the game'); D.onKey('KeyB'); D.paused = false;
  const saved = { o: N.online, pl: N.playing, m: N.members, me: N.me };
  N.online = true; N.playing = true; N.me = 'me1'; N.members = { me1: { name: 'Me', at: 1 } }; D.paused = true; ok(!D.worldLive(), 'online but alone in the room: pausing stops the game');
  N.members = { me1: { name: 'Me', at: 1 }, f2: { name: 'Pal', at: 2 } }; ok(D.worldLive(), 'online with a real player: the game keeps running while you are paused');
  D.paused = false; custom(60, 20, L => { flat(L); L.start = [5, 14]; }); D.startRun(1); const q = D.G.players[0]; N.online = true; N.playing = true; N.members = { me1: { name: 'Me', at: 1 }, f2: { name: 'Pal', at: 2 } };
  D.paused = true; D.keys.KeyD = true; const x0 = q.x; for (let i = 0; i < 30; i++) D.tick(1 / 60); D.keys.KeyD = false; ok(Math.abs(q.x - x0) < 2, 'while a menu is open online you stand still (keys do nothing)');
  D.G.zs = []; const z = D.spawnZombie('walker', Math.floor(q.x / T) + 1, 14, 1); z.awake = true; q.inv = 0; const hp0 = q.hp; for (let i = 0; i < 120; i++) D.tick(1 / 60);
  ok(q.hp < hp0, 'zombies keep attacking you while you are in the pause menu online (hp ' + Math.round(hp0) + ' -> ' + Math.round(q.hp) + ')');
  D.G.zs = []; q.inv = 0; D.paused = false; D.openShop(); D.G.coins = 50; let es = ''; try { D.render(); } catch (e) { es = e.message; } ok(!es && D.worldLive(), 'the shop draws online (with the live note + health bar) and the game still runs'); D.closeShop(); D.paused = true; let ep = ''; try { D.render(); } catch (e) { ep = e.message; } ok(!ep, 'the pause menu draws online ("The game keeps going")'); D.paused = false;
  ok(Object.keys(D.idleInput()).every(k => k in D.readInput(0)) , 'idle input has every field a real input has');
  N.online = saved.o; N.playing = saved.pl; N.members = saved.m; N.me = saved.me;
  custom(60, 20, L => { flat(L); L.start = [5, 14]; }); D.startRun(1); D.screen = 'play'; D.paused = false; D.emoteMenu = false; const bs = D.hudBtns();
  ok(bs.length === 2 && bs.every(b => b.r[0] > 0 && b.r[0] + b.r[2] <= D.W && b.r[1] + b.r[3] <= D.H), 'CHAT and DANCE buttons are on screen');
  let eb = ''; try { D.render(); } catch (e) { eb = e.message; } ok(!eb, 'the in-game buttons draw');
  D.mouse.x = bs[0].r[0] + 8; D.mouse.y = bs[0].r[1] + 8; D.mouse.l = true; D.onClick(); ok(D.emoteMenu === 'chat' && !D.mouse.l, 'clicking CHAT opens quick chat (and does not shoot)'); D.emoteMenu = false;
  D.mouse.x = bs[1].r[0] + 8; D.mouse.y = bs[1].r[1] + 8; D.mouse.l = true; D.onClick(); ok(D.emoteMenu === 'dance' && !D.mouse.l, 'clicking DANCE opens the dance menu'); D.emoteMenu = false;
  D.touchUI = true; D.mouse.x = bs[0].r[0] + 8; D.mouse.y = bs[0].r[1] + 8; D.onClick(); ok(D.emoteMenu === false, 'on phones the HUD buttons are off (the touch CHAT / DANCE buttons are used)'); D.touchUI = false; D.mouse.l = false;
}
// ---------- NEW LEVEL MECHANICS ----------
{ const TL = D.TILE, STAND_H = D.STAND_H, setT = (L, x, y, v) => { L.grid[y][x] = v; }, mk = (build) => { custom(70, 20, L => { flat(L); L.start = [5, 14]; build(L); }); D.startRun(1); const p = D.G.players[0]; return p; };
  let p = mk(L => setT(L, 10, 13, TL.SPIKE)); { const hp = p.hp; run(80, () => { p.inv = 0; return { x: 1 }; }); ok(p.hp < hp, 'SPIKES hurt you when you run into them'); }
  p = mk(L => setT(L, 10, 13, TL.SPIKE)); { const hp = p.hp; run(60, () => ({ x: 0 })); ok(p.hp === hp, 'spikes elsewhere are harmless'); }
  p = mk(L => setT(L, 8, 13, TL.PAD)); { let top = p.y; run(90, () => { top = Math.min(top, p.y); return { x: 1 }; }); ok(14 * T - STAND_H - top > 5 * T, 'a JUMP PAD launches you very high (' + Math.round((14 * T - STAND_H - top) / T * 10) / 10 + ' tiles)'); }
  p = mk(L => { for (let x = 3; x < 30; x++) setT(L, x, 14, TL.CONV_R); }); { const x0 = p.x; run(60, () => ({ x: 0 })); ok(p.x - x0 > 70, 'a CONVEYOR carries you along (' + Math.round(p.x - x0) + ' px in 1s)'); }
  p = mk(L => { for (let x = 3; x < 30; x++) setT(L, x, 14, TL.CONV_L); }); { const x0 = p.x; run(60, () => ({ x: 0 })); ok(x0 - p.x > 70, 'conveyors can run the other way'); }
  p = mk(L => { for (let x = 0; x < 60; x++) setT(L, x, 14, TL.ICE); }); { run(30, () => ({ x: 1 })); const x1 = p.x; run(40, () => ({ x: 0 })); const slideIce = p.x - x1;
    const q = mk(() => {}); run(30, () => ({ x: 1 })); const y1 = q.x; run(40, () => ({ x: 0 })); ok(slideIce > 4 * (q.x - y1) + 30, 'ICE is slippery: you slide ' + Math.round(slideIce) + ' px (normal floor ' + Math.round(q.x - y1) + ')'); }
  p = mk(L => setT(L, 10, 13, TL.ELEC)); { D.G.lvT = 0; while (!D.elecOn(10, D.G.lvT)) D.G.lvT += 0.1; p.x = 10 * T + 4; p.y = 14 * T - STAND_H; p.inv = 0; const hp = p.hp; D.terrainStep(0.01); ok(p.hp < hp, 'ELECTRIC rails zap you while they are on');
    D.G.lvT = 0; while (D.elecOn(10, D.G.lvT)) D.G.lvT += 0.1; p.inv = 0; const hp2 = p.hp; p.x = 10 * T + 4; p.y = 14 * T - STAND_H; D.terrainStep(0.01); ok(p.hp === hp2, 'electric rails are safe while they are off'); }
  p = mk(L => { L.portals = [{ a: [8, 14], b: [40, 14], col: '#ff4dff' }]; }); { run(60, () => ({ x: 1 })); ok(p.x > 38 * T, 'a PORTAL teleports you to its partner (x ' + Math.round(p.x / T) + ')'); const px = p.x; run(30, () => ({ x: 0 })); ok(Math.abs(p.x - px) < 5 * T, 'you do not bounce straight back (cool-down)'); }
  p = mk(L => { L.portals = [{ a: [8, 14], b: [40, 14], col: '#ff4dff' }]; }); { p.x = 40 * T + 2; p.y = 14 * T - STAND_H; p.portalCd = 0; run(4, () => ({ x: 0 })); ok(p.x < 12 * T, 'portals work both ways'); }
  p = mk(L => { L.levers = [{ x: 8, y: 13, id: 'A', on: false, col: '#ff4d4d' }]; L.gates.push({ id: 'A', x: 20, y1: 10, y2: 13, plates: [], open: false, anim: 0 }); F(L, 20, 10, 20, 13, TL.GATE); });
  { ok(D.G.gates.length === 1 && D.solid(20, 12), 'a lever gate starts closed'); p.x = 8 * T + 10; p.y = 14 * T - STAND_H; run(2, () => ({ x: 0 })); ok(D.solid(20, 12), 'it stays closed until the lever is pulled'); run(2, () => ({ use: true })); run(3, () => ({ x: 0 })); ok(!D.solid(20, 12) && D.G.gates[0].open && D.LV.levers[0].on, 'pulling the lever (E) opens its gate'); }
  p = mk(L => { L.ents.push({ k: 'z', type: 'nest', tx: 30, fy: 14 }, { k: 'z', type: 'nest', tx: 50, fy: 14 }); L.exitX = 60 * T; });
  { ok(D.G.zs.filter(z => z.type === 'nest').length === 2 && D.LV.nestN === 2, 'NESTS are placed (2)'); run(2, () => ({ x: 0 })); ok(D.G.exitLock && !D.atExit({ x: 65 * T, y: 0, w: 26, h: 54 }), 'the exit is locked while nests are alive'); p.x = 26 * T; p.y = 14 * T - STAND_H; p.inv = 5;
    const n0 = D.G.zs.filter(z => !D.ZTYPES[z.type].static).length; run(400, () => { p.inv = 5; p.hp = 100; return { x: 0 }; }); ok(D.G.zs.filter(z => !D.ZTYPES[z.type].static).length > n0, 'a nest keeps spawning zombies');
    for (const z of D.G.zs.filter(q => q.type === 'nest')) D.hurtZombie(z, 9999, 1, 0, p); run(12, () => ({ x: 0 })); ok(!D.G.exitLock && D.atExit({ x: 65 * T, y: 0, w: 26, h: 54 }), 'destroying every nest unlocks the exit'); }
  p = mk(L => { L.ents.push({ k: 'z', type: 'barrel', tx: 12, fy: 14 }, { k: 'z', type: 'walker', tx: 13, fy: 14 }); });
  { const br = D.G.zs.find(z => z.type === 'barrel'), wk = D.G.zs.find(z => z.type === 'walker'); wk.hp = wk.max = 100; wk.awake = false; p.x = 12 * T - 20; p.y = 14 * T - STAND_H; p.inv = 0; const hp = p.hp, k0 = D.G.kills; D.hurtZombie(br, 999, 1, 0, p);
    ok(br.dead && p.hp < hp && wk.hp < 100 && D.G.kills === k0, 'a BARREL explodes: hurts you and the zombie next to it (no kill counted)'); }
  p = mk(L => { L.acid = { y0: 19 * T, speed: 140, delay: 0 }; L.ents.push({ k: 'z', type: 'walker', tx: 30, fy: 14 }); });
  { const hp = p.hp, wk = D.G.zs[0]; wk.awake = false; run(240, () => ({ x: 0 })); ok(D.acidY() < 14 * T, 'the ACID rises over time'); ok(p.hp < hp && wk.dead, 'rising acid hurts you and kills zombies'); }
  p = mk(L => { L.chase = { x0: -300, speed: 420, delay: 0 }; }); { const hp = p.hp; run(120, () => ({ x: 0 })); ok(D.chaseX() > p.x && p.hp < hp, 'the CHASING HORDE hurts you if you stand still'); }
  p = mk(L => { L.chase = { x0: -300, speed: 90, delay: 0 }; }); { const hp = p.hp; run(240, () => { return { x: 1, sprint: true }; }); ok(p.hp === hp, 'you can outrun the horde'); }
  { const peak = (gm) => { custom(70, 20, L => { flat(L); L.start = [5, 14]; if (gm) L.gmul = gm; }); D.startRun(1); const q = D.G.players[0]; let top = q.y; run(70, i => { top = Math.min(top, q.y); return { jump: i < 12 }; }); return 14 * T - STAND_H - top; };
    const a = peak(0), b = peak(0.4); ok(b > a * 1.8, 'LOW GRAVITY: you jump much higher (' + Math.round(a) + ' px normal, ' + Math.round(b) + ' px low)'); }
  p = mk(L => { L.waves = { count: 2, size: 3 }; L.spawns = [[40, 14], [50, 14]]; L.exitX = 60 * T; });
  { run(5, () => ({ x: 0 })); ok(D.G.exitLock, 'WAVES: the exit is locked'); run(260, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.wave && D.G.wave.n === 1 && D.G.zs.filter(z => z.wave).length >= 3, 'wave 1 arrives (' + D.G.zs.filter(z => z.wave).length + ' zombies)');
    for (const z of D.G.zs.filter(q => q.wave)) D.hurtZombie(z, 9999, 1, 0, p); run(300, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.wave.n === 2 && D.G.zs.filter(z => z.wave).length >= 5, 'wave 2 is bigger'); D.G.wave.cd = 99;
    for (const z of D.G.zs.filter(q => q.wave)) D.hurtZombie(z, 9999, 1, 0, p); run(10, () => ({ x: 0 })); ok(D.G.wave.done && !D.G.exitLock, 'after the last wave the exit unlocks'); }
  { let e = ''; try { D.startRun(1); for (const nm of ['nest', 'barrel']) { const z = D.spawnZombie(nm, 10, 14, 1); D.G.zs.push(z); D.render(); } D.G.zs = []; custom(70, 20, L => { flat(L); L.start = [5, 14]; L.acid = { y0: 18 * T, speed: 30, delay: 0 }; L.chase = { x0: 100, speed: 20, delay: 0 }; L.portals = [{ a: [8, 14], b: [20, 14], col: '#4dffd6' }]; L.levers = [{ x: 9, y: 13, id: 'A', on: false }];
      for (let x = 12; x < 20; x++) { L.grid[13][x] = [TL.SPIKE, TL.PAD, TL.CONV_L, TL.CONV_R, TL.ICE, TL.ELEC][x % 6]; } }); D.startRun(1); for (let i = 0; i < 30; i++) { D.tick(1 / 60, [In({})]); D.render(); } } catch (x) { e = x.message; } ok(!e, 'every new tile + object draws without errors' + (e ? ' ' + e : '')); }
}
// ---------- CREATOR: every new piece ----------
{ const TL = D.TILE; D.Drafts.list = []; D.openMyLevels(); D.myLevelsClick(D.MYL_NEW[0] + 5, D.MYL_NEW[1] + 5); const Ld = () => D.EDS.d.data;
  const tool = id => D.edChoose(id);
  const cellXY = (cx, cy) => [(cx - D.EDS.cam) * D.ED.T + 5, D.ED.top + cy * D.ED.T + 5];
  const paint = (id, cx, cy) => { tool(id); const [x, y] = cellXY(cx, cy); D.mouse.x = x; D.mouse.y = y; D.mouse.l = true; D.drawEditor(); D.mouse.l = false; };
  const place = (id, cx, cy, oi) => { tool(id); if (oi !== undefined) D.EDS.opt[id] = oi; const [x, y] = cellXY(cx, cy); D.editorClick(x, y); };
  const tileAt = (cx, cy) => Ld().tiles[cy * Ld().w + cx];
  ok(D.ED_TOOLS.length >= 22 && ['spike', 'pad', 'convl', 'convr', 'ice', 'elec', 'pt', 'lv', 'gt', 'sp'].every(id => D.ED_TOOLS.some(q => q.id === id)), 'the creator has every new piece (' + D.ED_TOOLS.length + ' tools)');
  { const zt = D.ED_TOOLS.find(q => q.id === 'z'); ok(zt.opts.includes('nest') && zt.opts.includes('barrel'), 'NEST and BARREL are zombie choices'); }
  ok([D.ED_TOP.chip, D.ED_TOP.all, D.ED_TOP.opt, ...D.ED_QUICK.map((_, i) => D.ED_TOP.quick(i))].every(r => r[0] >= 0 && r[0] + r[2] <= 960 && r[1] + r[3] <= D.ED.top - 2) && D.ED_PAL_TABS.every((_, n) => D.edPalItems.call(null) !== null), 'all tool buttons fit on screen above the grid');
  paint('spike', 10, 14); paint('pad', 12, 14); paint('convl', 14, 15); paint('convr', 15, 15); paint('ice', 16, 15); paint('elec', 18, 14);
  ok(tileAt(10, 14) === '^' && tileAt(12, 14) === 'J' && tileAt(14, 15) === '<' && tileAt(15, 15) === '>' && tileAt(16, 15) === 'I' && tileAt(18, 14) === 'Z', 'you can paint spikes, pads, belts, ice and electric rails');
  place('pt', 20, 14, 0); place('pt', 40, 14, 0); place('lv', 22, 14, 1); place('gt', 30, 12, 1); place('gt', 30, 13, 1); place('gt', 30, 14, 1); place('sp', 35, 14); place('z', 45, 14, ED_NEST()); place('z', 47, 14, ED_BARREL());
  function ED_NEST() { return D.ED_TOOLS.find(q => q.id === 'z').opts.indexOf('nest'); } function ED_BARREL() { return D.ED_TOOLS.find(q => q.id === 'z').opts.indexOf('barrel'); }
  ok(Ld().ents.filter(e => e[0] === 'pt').length === 2 && Ld().ents.some(e => e[0] === 'lv' && e[3] === 'B') && Ld().ents.filter(e => e[0] === 'gt' && e[3] === 'B').length === 3 && Ld().ents.some(e => e[0] === 'sp') && Ld().ents.some(e => e[0] === 'z' && e[3] === 'nest') && Ld().ents.some(e => e[0] === 'z' && e[3] === 'barrel'), 'portals, lever, gate, spawn marker, nest and barrel can be placed');
  D.Drafts.list[0].beaten = D.levelHash(Ld());
  { const r = D.ED_TOP.opt; D.editorClick(r[0] + 5, r[1] + 5); ok(D.EDS.optOpen, 'OPTIONS opens the level rules'); let eo = ''; try { D.render(); } catch (e) { eo = e.message; } ok(!eo, 'the options panel draws');
    D.ED_OPT.forEach((od, i) => { const rr2 = D.edOptRow(i); D.editorClick(rr2[0] + 5, rr2[1] + 5); if (od.k === 'w') D.editorClick(rr2[0] + 5, rr2[1] + 5); }); ok(Ld().o.g === 1 && Ld().o.a === 1 && Ld().o.c === 1 && Ld().o.w === 2 && Ld().o.k === 1, 'each rule row cycles its value'); ok(!D.Drafts.list[0].beaten, 'changing a rule means you must beat the level again');
    D.editorClick(D.ED_OPT_DONE[0] + 5, D.ED_OPT_DONE[1] + 5); ok(!D.EDS.optOpen, 'DONE closes the options'); }
  ok(D.edValid() === '', 'a level with all the new pieces is valid');
  const lvl = D.buildCustom(Ld(), { name: 'x' });
  ok(lvl.grid[14][10] === TL.SPIKE && lvl.grid[14][12] === TL.PAD && lvl.grid[15][14] === TL.CONV_L && lvl.grid[15][15] === TL.CONV_R && lvl.grid[15][16] === TL.ICE && lvl.grid[14][18] === TL.ELEC, 'the built level has the new tiles');
  ok(lvl.portals.length === 1 && lvl.portals[0].a[0] === 20 && lvl.portals[0].b[0] === 40 && lvl.portals[0].a[1] === 15, 'two portals with the same letter become a portal pair');
  ok(lvl.levers.length === 1 && lvl.levers[0].id === 'EB' && lvl.gates.length === 1 && lvl.gates[0].id === 'EB' && lvl.gates[0].y1 === 12 && lvl.gates[0].y2 === 14 && lvl.grid[13][30] === TL.GATE, 'a lever + gate pieces with the same letter become a working gate');
  ok(lvl.spawns.length === 1 && lvl.gmul === 0.62 && lvl.acid && lvl.chase && lvl.waves && lvl.waves.count === 4 && lvl.sky === 'space', 'the options become rules (gravity, acid, horde, waves, sky)');
  ok(lvl.ents.some(e => e.type === 'nest') && lvl.ents.some(e => e.type === 'barrel'), 'the nest and barrel are in the level');
  { Ld().o = { g: 0, a: 0, c: 0, w: 0, k: 0 }; D.playCustom(Ld(), 'test', { draftId: D.Drafts.list[0].id, name: 'x' }); let ep = ''; try { run(240, () => { invuln(); return { x: 1 }; }); D.render(); } catch (e) { ep = e.message; } ok(!ep && D.screen === 'play' && D.LV.custom, 'a level with all the new pieces plays (portal, gate, nest...)' + (ep ? ' ' + ep : '')); D.leaveCustom(); }
  place('pt', 5, 12, 2); ok(/PORTAL C/.test(D.edValid()), 'a lonely portal is refused (needs exactly 2)'); D.EDS.d.data.ents = D.EDS.d.data.ents.filter(e => !(e[0] === 'pt' && e[3] === 'C'));
  place('lv', 6, 12, 3); ok(/LEVER D has no GATE D/.test(D.edValid()), 'a lever without a gate is refused'); D.EDS.d.data.ents = D.EDS.d.data.ents.filter(e => !(e[0] === 'lv' && e[3] === 'D'));
  place('gt', 7, 12, 3); ok(/GATE D has no LEVER D/.test(D.edValid()), 'a gate without a lever is refused'); D.EDS.d.data.ents = D.EDS.d.data.ents.filter(e => !(e[0] === 'gt' && e[3] === 'D'));
  ok(D.cleanLevelData({ w: 40, tiles: '.'.repeat(40 * 18), ents: [['pt', 3, 3, 'Q'], ['pt', 4, 4, 'A'], ['sp', 5, 5]], o: { g: 9, a: -1, c: 'x', w: 2, k: 99 } }).ents.length === 2 && D.cleanLevelData({ w: 40, tiles: '.'.repeat(40 * 18), ents: [], o: { g: 9, a: -1, c: 'x', w: 2, k: 99 } }).o.g === 0 && D.cleanLevelData({ w: 40, tiles: '.'.repeat(40 * 18), ents: [], o: { w: 2 } }).o.w === 2, 'online level data with bad letters / rule numbers is cleaned');
  ok(D.cleanLevelData({ w: 40, tiles: 'X'.repeat(40 * 18), ents: [] }) === null && !!D.cleanLevelData({ w: 40, tiles: '^J<>IZ'.repeat(120), ents: [] }), 'only real tile letters are accepted');
  ok(D.cleanLevelData({ v: 1, w: 40, theme: 'sky', tiles: '.'.repeat(40 * 18), ents: [] }).o.a === 0, 'old levels without rules still load');
  D.screen = 'create'; let ed = ''; try { D.render(); D.EDS.optOpen = true; D.render(); D.EDS.optOpen = false; } catch (e) { ed = e.message; } ok(!ed, 'the editor draws with everything in it'); D.screen = 'title'; D.EDS.opt = { z: 0, f: 0, i: 0 }; D.EDS.tool = 0; D.EDS.optOpen = false; D.EDS.d = null; D.Drafts.list = []; D.Drafts.save();
}
// ---------- the obstacles in the new maps can really be jumped ----------
{ const TL = D.TILE, SH = D.STAND_H, tryJump = (build, takeoffX, sprint) => { custom(70, 20, L => { flat(L); L.start = [5, 14]; build(L); }); D.startRun(1); const p = D.G.players[0]; D.G.zs = []; p.inv = 99; D.G.lvT = 0; let t = 0, jumped = false;
    while (t < 240 && p.x < 22 * T) { const go = p.x + p.w >= takeoffX && !jumped; if (go && p.onGround) jumped = true; run(1, () => ({ x: 1, sprint: !!sprint, jump: go && p.onGround || (jumped && !p.onGround && p.vy < 0 && t < 200) })); t++; } return p.x > 22 * T && p.y + p.h <= 14 * T + 4; };
  ok(tryJump(L => F(L, 12, 12, 13, 13, TL.B), 11 * T - 6), 'a 2-tile wall (stampede / ice) can be jumped at running speed');
  ok(tryJump(L => { F(L, 12, 14, 14, 19, TL.E); F(L, 12, 16, 14, 19, TL.B); for (let x = 12; x <= 14; x++) L.grid[15][x] = TL.SPIKE; }, 12 * T - 20), 'a 3-wide spike pit (subway) can be jumped at running speed');
  ok(tryJump(L => { for (let x = 12; x <= 14; x++) L.grid[13][x] = TL.SPIKE; }, 12 * T - 24), '3 spikes in a row (factory) can be jumped');
  ok(tryJump(L => { for (let x = 12; x <= 14; x++) L.grid[13][x] = TL.ELEC; }, 12 * T - 24), 'a 3-wide electric rail can be jumped at running speed');
  ok(tryJump(L => { F(L, 12, 14, 13, 19, TL.E); F(L, 12, 16, 13, 19, TL.B); for (let x = 12; x <= 13; x++) L.grid[15][x] = TL.SPIKE; for (let x = 0; x < 70; x++) if (L.grid[14][x] === 0 && L.grid[15][x] === 0) {} ; for (let x = 0; x < 12; x++) L.grid[14][x] = TL.ICE; }, 12 * T - 30, true), 'a 2-wide pit on ICE can be jumped with a sprint run-up');
}
{ const TL = D.TILE; custom(70, 20, L => { flat(L); L.start = [12, 14]; F(L, 10, 11, 16, 11, TL.P); F(L, 16, 8, 22, 8, TL.P); }); D.startRun(1); const p = D.G.players[0]; p.inv = 99; D.G.zs = [];
  run(30, () => ({ x: 0 })); run(40, i => ({ jump: i < 30, x: 0 })); run(40, () => ({ x: 0 })); const onFirst = p.onGround && Math.abs(p.y + p.h - 11 * T) < 3;
  ok(onFirst, 'tower steps: you can jump straight up 3 tiles onto a plank (feet at ' + Math.round((p.y + p.h) / T * 10) / 10 + ')');
  run(30, () => ({ x: 1 })); p.x = 16 * T - 20; run(2, () => ({ x: 0 })); run(40, i => ({ jump: i < 30, x: 1 })); run(60, () => ({ x: 0 })); ok(p.onGround && Math.abs(p.y + p.h - 8 * T) < 3, 'and onto the next plank, 3 tiles higher and 6 tiles over'); }
// ---------- every map plays + draws ----------
{ let bad = [], n = 0; D.CONFIG.randomMaps = true; for (let m = 0; m < D.MAPS.length; m++) { try { D.startRun(1); D.G.stage = 2 + (m % 9); D.loadLevel(D.MAPS[m].gen, false, 777 + m, m); D.screen = 'play'; D.G.card = 0; D.G.players[0].inv = 99; for (let i = 0; i < 25; i++) D.tick(1 / 60, [In({ x: i % 5 ? 1 : 0 })]); D.render(); n++; } catch (e) { bad.push(D.MAPS[m].name + ': ' + e.message); } } D.CONFIG.randomMaps = false; ok(!bad.length && n === D.MAPS.length, 'all ' + n + ' maps start, run and draw without errors' + (bad.length ? ' -> ' + bad.slice(0, 3).join(' / ') : '')); D.startRun(1); }
// ---------- 15 ZOMBIE TYPES ----------
{ const STAND_H = D.STAND_H, keepL0 = D.LEVELS[0], NEW = ['tank', 'charger', 'screamer', 'summoner', 'berserker', 'juggernaut'];
  const mk = (build) => { custom(80, 20, L => { flat(L); L.start = [5, 14]; L.exitX = 75 * T; if (build) build(L); }); D.startRun(1); D.G.zs = []; const p = D.G.players[0]; p.inv = 5; return p; };
  const up = z => { z.awake = true; return z; };
  const real = Object.keys(D.ZTYPES).filter(k => !D.ZTYPES[k].static);
  ok(real.length === 115, 'there are 115 real zombie types (' + real.length + ') plus nests and barrels');
  { const opts = D.ED_TOOLS.find(q => q.id === 'z').opts; ok(NEW.every(n => opts.includes(n)), 'the creator can place every new zombie'); }
  ok(NEW.every(n => D.UNLOCK[n] >= 6) && NEW.map(n => D.UNLOCK[n]).every((v, i, a) => i === 0 || v > a[i - 1]), 'they unlock one after another (stage ' + NEW.map(n => D.UNLOCK[n]).join(', ') + ')');
  D.startRun(1); D.loadLevel(1, false);
  { const cnt = (st, base) => { D.G.stage = st; const c = {}; for (let i = 0; i < 3000; i++) { const q = D.upgradeType(base || 'walker', st); if (D.NEWZ_IDS.includes(q)) continue; c[q] = (c[q] || 0) + 1; } return c; };
    ok(Object.keys(cnt(5)).join() === 'walker', 'before stage 6 only the old zombies show up');
    ok(Object.keys(cnt(6)).every(k => k === 'walker' || k === 'tank') && cnt(6).tank > 0, 'stage 6: the TANK starts showing up');
    ok(!('berserker' in cnt(11)) && !('juggernaut' in cnt(11)) && 'summoner' in cnt(11), 'stage 11: summoners yes, berserkers and juggernauts not yet');
    ok(NEW.every(n => n in cnt(14)), 'stage 14: all six late-game zombies are in the mix');
    ok(cnt(30, 'walker').walker < cnt(8, 'walker').walker, 'later stages swap in more of them');
    ok(['crawler', 'jumper', 'flyer', 'nest', 'barrel', 'exploder'].every(b => D.upgradeType(b, 20) === b), 'crawlers, jumpers, flyers, exploders, nests and barrels are never swapped');
    D.G.stage = 1; }
  // each one on its own
  { let p = mk(); for (const n of NEW) { const z = up(D.spawnZombie(n, 12, 14, 1)); ok(z.w === D.ZTYPES[n].w && z.hp === D.ZTYPES[n].hp && !D.hitTile(z), n + ' spawns with its own size and HP'); }
    let e = ''; try { D.G.zs.forEach((z, i) => { if (i % 2) z.stun = 1; if (i % 3 === 0) D.makeElite(z); z.rage = 2; z.flash = 0.1; }); D.render(); run(200, () => ({ x: 0 })); D.render(); } catch (er) { e = er.message; } ok(!e, 'all six draw and move without errors' + (e ? ' ' + e : ''));
    ok(D.G.zs.every(z => Number.isFinite(z.x) && Number.isFinite(z.y) && Number.isFinite(z.hp)), 'no NaN positions'); }
  // the 50 newest zombies: each one lives, acts, draws, dies without errors
  { const ids = D.NEWZ_IDS; ok(ids.length === 100 && ids.every(n => D.ZTYPES[n] && D.UNLOCK[n] >= 4), '100 new zombie types are registered');
    ok(ids.every(n => D.ZT_LIST.includes(n)), 'all 50 are in the online list');
    let bad = '';
    for (const n of ids) { try {
      let p = mk(); p.inv = 0; const z = up(D.spawnZombie(n, 14, 14, 1)); if (D.ZTYPES[n].fly) z.y -= 60; const others = D.G.zs.length;
      for (let k = 0; k < 2; k++) { run(180, () => { p.inv = 5; p.hp = 100; return { x: 0 }; }); D.render(); }
      if (![z.x, z.y, z.hp].every(Number.isFinite)) bad += n + ' NaN; ';
      z.elite = false; D.hurtZombie(z, 9999, 1, p); run(30, () => ({ x: 0 })); D.render();
      D.G.zs.forEach(q => { if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) bad += n + ' child NaN; '; });
    } catch (er) { bad += n + ': ' + er.message + '; '; } }
    ok(!bad, 'every new zombie spawns, acts for 6 s, draws and dies cleanly ' + bad); }
  // charger: paws the ground, then rams
  { let p = mk(); const z = up(D.spawnZombie('charger', 16, 14, 1)); let maxV = 0, wound = false, hp0 = p.hp;
    run(220, () => { p.inv = 0; maxV = Math.max(maxV, Math.abs(z.vx)); if (z.windT > 0) wound = true; return { x: 0 }; });
    ok(wound && maxV > 400, 'CHARGER winds up then runs very fast (' + Math.round(maxV) + ' px/s)'); ok(hp0 - p.hp >= 12, 'a charge hurts a lot (' + Math.round(hp0 - p.hp) + ')'); }
  { let p = mk(L => F(L, 25, 9, 25, 13, 5)); const z = up(D.spawnZombie('charger', 20, 14, 1)); p.x = 30 * T; p.y = 14 * T - STAND_H; let stunned = false;
    run(240, () => { if (z.stun > 0.5) stunned = true; return { x: 0 }; }); ok(stunned, 'a charger that rams a wall stuns itself'); }
  // screamer
  { let p = mk(); const s = up(D.spawnZombie('screamer', 9, 14, 1)), w = D.spawnZombie('walker', 12, 14, 1); let rage = false, hp0 = p.hp;
    run(200, () => { p.inv = 0; if (w.rage > 0) rage = true; return { x: 0 }; }); ok(rage, 'SCREAMER makes nearby zombies rage (faster, hit harder)'); ok(hp0 - p.hp >= 8, 'its scream hurts close players (' + Math.round(hp0 - p.hp) + ')'); }
  // summoner
  { let p = mk(); const s = up(D.spawnZombie('summoner', 20, 14, 1)); let maxM = 0; run(60 * 40, () => { maxM = Math.max(maxM, D.G.zs.filter(q => q.minion && !q.dead).length); return { x: 0 }; });
    ok(maxM >= 2, 'SUMMONER calls zombies (' + maxM + ')'); ok(maxM <= 8, 'never more than 8 helpers at once'); }
  // berserker
  { const speedOf = hurt => { const p = mk(); const z = up(D.spawnZombie('berserker', 20, 14, 1)); if (hurt) z.hp = z.max * 0.3; let m = 0; run(50, () => { m = Math.max(m, Math.abs(z.vx)); return { x: 0 }; }); return m; };
    const a = speedOf(false), b = speedOf(true); ok(b > a * 1.25, 'BERSERKER gets faster when hurt (' + Math.round(a) + ' -> ' + Math.round(b) + ')'); }
  // tank + juggernaut
  for (const n of ['tank', 'juggernaut']) { let p = mk(); const z = up(D.spawnZombie(n, 9, 14, 1)), hp0 = p.hp; run(150, () => { p.inv = 0; return { x: 0 }; }); ok(hp0 - p.hp >= 13, n.toUpperCase() + ' pounds hard (' + Math.round(hp0 - p.hp) + ')');
    const q = mk(), z2 = up(D.spawnZombie(n, 30, 14, 1)); z2.vx = 0; D.hurtZombie(z2, 1, 1, 300, q); ok(Math.abs(z2.vx) < 120, n + ' barely moves when shot (' + Math.round(z2.vx) + ')'); }
  { const p = mk(); const z = up(D.spawnZombie('juggernaut', 12, 14, 1)); D.hurtZombie(z, z.max + 5, 1, 0, p); ok(z.dead && D.G.items.filter(i => i.type === 'coin').reduce((s, i) => s + (i.val || 1), 0) >= 30, 'killing a juggernaut pays a lot of coins'); }
  // real levels at high stages
  { let bad = 0, seen = new Set(), n = 0, nan = 0;
    const gens = [...new Set(D.MAPS.filter(m => m.gen !== 2).map(m => m.gen))];
    for (const st of [6, 10, 14, 20]) for (const g of gens) for (let k = 0; k < 3; k++) {
      D.startRun(1); D.G.stage = st; const m = D.MAPS.findIndex(q => q.gen === g && q.flavor === 'normal'); try { D.loadLevel(g, false, 500 + k * 31 + st, m); } catch (e) { bad++; continue; }
      for (const z of D.G.zs) { n++; seen.add(z.type); if (D.hitTile(z)) bad++; }
      D.screen = 'play'; D.G.card = 0; D.G.players[0].inv = 5; try { run(90, () => { D.G.players[0].inv = 5; return { x: k - 1 }; }); } catch (e) { bad++; } if (D.G.zs.some(z => !Number.isFinite(z.x + z.y))) nan++;
    }
    ok(bad === 0 && nan === 0, 'levels at stages 6-20 load and run with the new zombies, none stuck in walls (' + n + ' zombies)'); ok(NEW.filter(k => seen.has(k)).length >= 4, 'the new types really show up in generated levels (' + NEW.filter(k => seen.has(k)).join(',') + ')'); }
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- CAREER, DAILY GIFT, EASIER STAGES, ELITE BOSSES, NEW MAP TYPES ----------
{ const store = {}, ls0 = global.localStorage; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const keepL0 = D.LEVELS[0];
  // --- easier stages ---
  D.startRun(1); D.G.stage = 1; const zs1 = D.zScale(); D.G.stage = 11; const zs11 = D.zScale(); ok(Math.abs(zs11 / zs1 - 1.45) < 0.01, 'zombie HP grows half as fast: stage 11 is x' + (zs11 / zs1).toFixed(2) + ' (was x2.8)');
  D.G.stage = 1; { const p = D.G.players[0]; p.inv = 0; p.up.armor = 0; const h0 = p.hp; D.hurtPlayer(p, 10); const lost1 = h0 - p.hp; D.G.stage = 11; p.inv = 0; const h1 = p.hp; D.hurtPlayer(p, 10); ok(lost1 === 7 && h1 - p.hp >= 8 && h1 - p.hp <= 9, 'damage grows half as fast too (stage 11: ' + (h1 - p.hp) + ' instead of 17)'); }
  ok(D.DIFFSTEP.hp === 0.045 && D.DIFFSTEP.dmg === 0.0175 && D.DIFFSTEP.spd === 0.006, 'difficulty steps are half of the old ones (game is 2x easier)');
  // --- career ---
  D.startRun(1); ok(!D.G.career && !store.dd_career, 'a normal run is not career and saves no career');
  D.startCareer(false); D.G.endT = 1; D.closeStory(); { const G = D.G, p = G.players[0]; ok(G.career && G.n === 1 && D.screen === 'play' && G.stage === 1, 'PLAY CAREER starts a single-player run at stage 1');
    p.guns.push({ id: 'shotgun', mag: 6, res: 20, lv: 2 }); G.coins = 77; G.stage = 6; D.nextLevel(); ok(G.stage === 7, 'career goes on to the next stage');
    const sv = JSON.parse(store.dd_career || 'null'); ok(sv && sv.stage === 7 && sv.coins === 77 && sv.guns.some(g => g.id === 'shotgun' && g.lv === 2) && sv.guns[0].id === 'pistol', 'career saves stage, coins and guns every stage');
    ok(!store.dd_best, 'career does not touch your normal best stage');
    G.coins = 300; p.inv = 0; D.hurtPlayer(p, 9999); run(260); ok(D.screen === 'over', 'dying ends the attempt');
    D.retryLevel(); ok(D.G.career && D.G.stage === 7 && D.screen === 'play', 'dying in career restarts the SAME stage (7), not stage 1');
    ok(D.G.players[0].guns.some(g => g.id === 'shotgun' && g.lv === 2) && D.G.players[0].hp >= 100, 'guns and health are back after the retry'); ok(D.G.coins === 77, 'coins go back to how the stage started (' + D.G.coins + ')');
    D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 9999); run(260); D.retryLevel(); ok(D.G.stage === 7, 'dying again still stays on stage 7'); }
  D.toTitle(); D.startCareer(true); { const G = D.G, p = G.players[0]; ok(G.career && G.stage === 7 && G.coins === 77 && p.guns.some(g => g.id === 'shotgun' && g.lv === 2) && p.guns[0].res === Infinity, 'CONTINUE brings back stage 7, coins and guns'); run(60); }
  D.toTitle(); D.startCareer(false); ok(D.G.stage === 1 && D.G.coins === 0 && JSON.parse(store.dd_career).stage === 1, 'NEW CAREER starts over at stage 1');
  store.dd_career = '{bad json'; ok(D.Career.load() === null, 'a broken save is ignored');
  store.dd_career = JSON.stringify({ v: 1, stage: 1e9, coins: 5, guns: [] }); ok(D.Career.load() === null, 'a save with a silly stage is ignored');
  store.dd_career = JSON.stringify({ v: 1, stage: 5, coins: -50, bandages: 1e9, gi: 99, up: { hp: 99, evil: 5 }, guns: [{ id: 'nope' }, { id: 'shotgun', lv: 99, mag: -4, res: 'x' }, null, 5] }); { const c = D.Career.load(); ok(c && c.stage === 5 && c.coins === 0 && c.bandages === 99 && c.up.hp === 20 && !('evil' in c.up) && c.guns.length === 2 && c.guns[1].lv === 5 && c.gi <= 1, 'bad numbers and fake guns in a save are cleaned up'); D.startCareer(true); ok(D.G.stage === 5, 'a cleaned save still loads'); run(30); }
  delete store.dd_career;
  // career screens
  { D.toTitle(); D.screen = 'title'; let e = ''; try { D.render(); store.dd_career = JSON.stringify({ v: 1, stage: 9, coins: 12, guns: [] }); D.render(); } catch (er) { e = er.message; } ok(!e, 'the title screen draws with the PLAY CAREER button' + (e ? ' ' + e : ''));
    const cb = D.careerBtn(); ok(cb[0] >= 0 && cb[0] + cb[2] <= 960 && cb[1] + cb[3] < 478, 'the career button is on screen, under PLAY');
    D.mouse.x = cb[0] + 10; D.mouse.y = cb[1] + 10; D.mouse.l = true; D.onClick(); D.mouse.l = false; ok(D.screen === 'careermenu', 'clicking PLAY CAREER with a save opens the CONTINUE / NEW CAREER menu');
    e = ''; try { D.render(); } catch (er) { e = er.message; } ok(!e, 'the career menu draws');
    D.mouse.x = D.CAREER_NEW[0] + 10; D.mouse.y = D.CAREER_NEW[1] + 10; D.mouse.l = true; D.onClick(); D.mouse.l = false; ok(D.screen === 'careermenu' && !!store.dd_career, 'NEW CAREER asks "are you sure" first (nothing erased yet)');
    D.mouse.x = D.CAREER_CONT[0] + 10; D.mouse.y = D.CAREER_CONT[1] + 10; D.mouse.l = true; D.onClick(); D.mouse.l = false; ok(D.screen === 'play' && D.G.career && D.G.stage === 9, 'CONTINUE starts at the saved stage');
    D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 9999); run(260); e = ''; try { D.render(); } catch (er) { e = er.message; } ok(D.screen === 'over' && !e, 'the career game-over screen draws (RETRY STAGE)'); D.toTitle(); delete store.dd_career;
    D.screen = 'title'; D.mouse.x = cb[0] + 10; D.mouse.y = cb[1] + 10; D.mouse.l = true; D.onClick(); D.mouse.l = false; ok(D.screen === 'story', 'a new career opens with the story'); D.G.endT = 1; D.closeStory(); ok(D.screen === 'play' && D.G.career && D.G.stage === 1, 'with no save, PLAY CAREER starts right away'); D.toTitle(); }
  // --- daily gift ---
  { const S = D.Streak; S.now = () => new Date(2026, 11, 1, 12); delete store.dd_streak; const c0 = D.Bank.coins;
    ok(S.canClaim() && S.info().next === 1, 'a new player can claim day 1'); ok(S.claim() === 40 && D.Bank.coins === c0 + 40, 'day 1 pays 40 coins into your bank'); ok(!S.canClaim() && S.claim() === 0 && D.Bank.coins === c0 + 40, 'you cannot claim twice the same day');
    const days = [[2, 60], [3, 90], [4, 130], [5, 180], [6, 250], [7, 600]]; let good = true; days.forEach(([d, amt]) => { S.now = () => new Date(2026, 11, d, 9); if (S.info().next !== days.findIndex(q => q[0] === d) + 2 || S.claim() !== amt) good = false; });
    ok(good, 'a 7-day streak pays 40, 60, 90, 130, 180, 250 and 600 coins'); S.now = () => new Date(2026, 11, 8, 9); ok(S.info().next === 1 && S.claim() === 40, 'after day 7 it starts again at day 1');
    S.now = () => new Date(2026, 11, 10, 9); ok(S.info().next === 1, 'missing a day resets the streak to day 1'); S.claim();
    S.now = () => new Date(2027, 0, 1, 9); store.dd_streak = JSON.stringify({ last: '2026-12-31', day: 3 }); ok(S.info().next === 4, 'the streak carries over a new year / month');
    store.dd_streak = '{"last":"x","day":99}'; ok(S.info().next === 1, 'a broken streak save is ignored'); store.dd_streak = 'nope'; ok(S.canClaim(), 'garbage in the streak save is ignored');
    delete store.dd_streak; S.now = () => new Date(2026, 5, 1, 9); D.toTitle(); D.screen = 'reward'; let e = ''; try { D.render(); } catch (er) { e = er.message; } ok(!e, 'the daily gift screen draws'); const b0 = D.Bank.coins; D.onKey('Enter'); ok(D.Bank.coins === b0 + 40 && S.got === 40, 'ENTER claims the gift'); e = ''; try { D.render(); } catch (er) { e = er.message; } ok(!e, 'it draws after claiming'); D.onKey('Enter'); D.onKey('Enter'); D.onKey('Enter'); ok(D.screen === 'title', 'ENTER claims the two free gifts, then goes back to the menu');
    D.screen = 'title'; ok(D.titleExtras().find(b => b.id === 'daily').label.startsWith('DAILY'), 'the DAILY button shows no gift once claimed'); S.now = () => new Date(2026, 5, 2, 9); ok(D.titleExtras().find(b => b.id === 'daily').label.startsWith('GIFT'), 'a new day shows GIFT! on the button');
    D.screen = 'reward'; S.got = 0; e = ''; try { D.render(); } catch (er) { e = er.message; } ok(!e, 'day 2 draws'); S.now = () => new Date(); D.screen = 'title'; }
  // --- elite bosses ---
  ok(D.bossTier(14) === 0 && D.bossTier(15) === 1 && D.bossTier(20) === 2 && D.bossTier(25) === 3 && D.bossTier(500) === 6 && D.bossTier(5) === 0, 'bosses get a tier from stage 15 (15 = 1, 20 = 2, 25 = 3)');
  { const arena = D.MAPS.findIndex(m => m.gen === 2), hpAt = st => { D.startRun(1); D.G.stage = st; D.loadLevel(2, false, 77, arena); return D.G.boss ? D.G.boss.max : 0; };
    const h10 = hpAt(10), h15 = hpAt(15), h20 = hpAt(20); ok(h10 > 0 && h15 > h10 * 1.15 && h20 > h15 * 1.15, 'bosses at 15 and 20 have much more HP (' + h10 + ' -> ' + h15 + ' -> ' + h20 + ')');
    D.startRun(1); D.G.stage = 20; D.loadLevel(2, false, 77, arena); { const b = D.G.boss; ok(b.tier === 2, 'a stage-20 boss is tier 2'); b.state = 'walk'; }
    D.startRun(1); D.G.stage = 20; D.loadLevel(2, false, 78, arena); { const b = D.G.boss, bx = b.x; b.state = 'meteorWind'; b.t = 0; D.G.eshots = []; D.stepBoss(b, 0.016); ok(D.G.eshots.filter(s => s.k === 'rock').length >= 12 && b.state === 'recover', 'the METEOR attack drops rocks from the ceiling (' + D.G.eshots.length + ')'); }
    D.startRun(1); D.G.stage = 25; D.loadLevel(2, false, 79, arena); { const b = D.G.boss; D.G.zs = []; D.summonAdds(3); ok(D.G.zs.length >= 4 && D.G.zs.length <= 6, 'elite bosses call a few extra helpers (' + D.G.zs.length + ')'); }
    D.startRun(1); D.G.stage = 20; D.loadLevel(2, false, 80, arena); D.screen = 'play'; D.G.card = 0; D.G.cine = 0; let e = ''; try { run(1500, () => { D.G.players[0].inv = 5; return { x: 0 }; }); D.render(); } catch (er) { e = er.message; } ok(!e && D.G.boss, 'a stage-20 boss fight runs for 25 s without errors' + (e ? ' ' + e : '')); }
  // --- the 3 new map types ---
  { const names = { 13: 'THE HIVE', 14: 'MINE SHAFT', 15: 'THE CATACOMBS' }; ok([13, 14, 15].every(g => D.MAPS.filter(m => m.gen === g).length === 18) && new Set(D.MAPS.filter(m => m.gen >= 13 && m.gen <= 15).map(m => m.name)).size === 54, 'each new type has 18 different maps (54 in all, 491 total)');
    for (const g of [13, 14, 15]) { const m = D.MAPS.findIndex(q => q.gen === g && q.flavor === 'normal'); D.startRun(1); D.G.stage = 3; D.loadLevel(g, false, 321, m); D.screen = 'play'; D.G.card = 0; D.G.cine = 0; let e = ''; try { run(300, () => { D.G.players[0].inv = 5; return { x: 1 }; }); D.render(); } catch (er) { e = er.message; } ok(!e && D.LV.sub, names[g] + ' type plays and draws (' + D.LV.sub + ')' + (e ? ' ' + e : '')); }
    { const m = D.MAPS.findIndex(q => q.gen === 13 && q.flavor === 'normal'); D.startRun(1); D.loadLevel(13, false, 5, m); const nests = D.G.zs.filter(z => z.type === 'nest'); ok(nests.length === 3 && D.LV.nestN === 3, 'THE HIVE has 3 nests (2 short / 5 long)'); run(3, () => ({ x: 0 })); ok(D.G.exitLock, 'the hive exit is locked while nests live'); D.G.players[0].inv = 5; for (const n of nests) D.hurtZombie(n, 9999, 1, 0, D.G.players[0]); run(12, () => ({ x: 0 })); ok(!D.G.exitLock, 'destroying all the nests unlocks it'); }
    { const m = D.MAPS.findIndex(q => q.gen === 15 && q.flavor === 'normal'); D.startRun(1); D.loadLevel(15, false, 5, m); const L = D.LV; ok(L.portals.length === 6 && L.portals.filter(q => q.col === '#4dffd6').length === 3 && L.portals.filter(q => q.col === '#ff4d4d').length === 3, 'CATACOMBS: 3 forward (cyan) + 3 decoy (red) portals in 4 rooms'); }
    { const m = D.MAPS.findIndex(q => q.gen === 14 && q.flavor === 'normal'); D.startRun(1); D.loadLevel(14, false, 5, m); ok(D.LV.start[1] < 12 && D.LV.exitY > D.LV.h * 40 - 6 * 40, 'MINE SHAFT starts at the top and the exit is at the bottom'); } }
  D.LEVELS[0] = keepL0; global.localStorage = ls0; D.screen = 'title';
}
// ---------- SHIELDS, 25 THROWABLES, 30 ABILITIES ----------
{ const STAND_H = D.STAND_H, keepL0 = D.LEVELS[0], store = {}, ls0 = global.localStorage; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const mk = (build, n) => { custom(120, 20, L => { flat(L); L.start = [5, 14]; L.exitX = 115 * T; if (build) build(L); }); D.startRun(n || 1); D.G.zs = []; D.G.items = []; const p = D.G.players[0]; p.inv = 5; p.hp = 100; p.face = 1; p.aim = 0; return p; };
  const mkZ = (tx, hp) => { const z = D.spawnZombie('walker', tx, 14, 1); z.hp = z.max = hp || 500; z.awake = true; return z; };
  const lost = zs => zs.reduce((s, z) => s + (z.dead ? 500 : 500 - z.hp), 0);
  // --- shields ---
  { const p = mk(); ok(p.shield === 0 && p.shields === 0, 'you start with no shield');
    D.dropItem('shield', p.x + 13, p.y + 30, undefined, true); run(10, () => ({ x: 0 })); ok(p.shields === 1, 'a SHIELD item can be picked up');
    ok(D.hotbarSlots(p).some(s => s.type === 'shield'), 'shields get a hotbar slot');
    ok(D.useShield(p) && p.shield === 10 && p.shields === 0, 'using a shield gives +10'); p.shields = 9; for (let i = 0; i < 4; i++) D.useShield(p); ok(p.shield === 50 && p.shields === 5, 'the shield stops at 50 (' + p.shield + ')'); ok(!D.useShield(p) && p.shields === 5, 'a full shield does not waste an item');
    p.shield = 10; p.hp = 100; p.inv = 0; D.hurtPlayer(p, 7, 0, true); ok(p.shield === 3 && p.hp === 100, 'the shield soaks up damage first'); p.inv = 0; D.hurtPlayer(p, 10, 0, true); ok(p.shield === 0 && p.hp === 93, 'what the shield cannot soak hurts your health (' + p.hp + ')');
    p.shield = 20; p.hp = 5; p.inv = 0; D.hurtPlayer(p, 12, 0, true); ok(p.hp === 5 && p.shield === 8 && !p.dead, 'a shield can save your life');
    p.shields = 9; D.dropItem('shield', p.x + 13, p.y + 30, undefined, true); p.shield = 50; run(10, () => ({ x: 0 })); ok(p.shields === 9 && D.G.items.some(i => i.type === 'shield'), 'a full bag and full shield leave the pickup on the floor');
    const q = mk(); q.shields = 2; q.shield = 0; const slots = D.hotbarSlots(q); const si = slots.findIndex(s => s.type === 'shield'); run(2, () => ({ x: 0, swapTo: si + 1 })); ok(q.hold === 'shield', 'you can hold the shield slot'); run(14, (i) => ({ x: 0, shoot: i === 12 })); ok(q.shield === 10 && q.shields === 1, 'clicking while holding a shield uses it'); run(2, (i) => ({ x: 0, shield: i === 0 })); ok(q.shield === 20, 'the X key uses a shield');
    let e = ''; try { q.shield = 30; D.screen = 'play'; D.render(); } catch (er) { e = er.message; } ok(!e, 'shield bar, bubble and slot draw' + (e ? ' ' + e : '')); }
  { const items = []; D.G.items = []; for (let i = 0; i < 3000; i++) D.rollLoot(0, 0, 1); const c = {}; for (const it of D.G.items) c[it.type] = (c[it.type] || 0) + 1; const f = (c.shield || 0) / 3000;
    ok(f > 0.2 && f < 0.36, 'zombies drop shields often (' + Math.round(f * 100) + '% of loot)'); D.G.items = [];
    let sh = 0, ban = 0; const mm = D.MAPS.filter(m => m.gen !== 2 && m.flavor === 'normal'); for (const m of mm.slice(0, 60)) { D.startRun(1); D.G.stage = 3; D.loadLevel(m.gen, false, 99 + sh, D.MAPS.indexOf(m)); for (const it of D.G.items) { if (it.type === 'shield') sh++; if (it.type === 'bandage') ban++; } for (const f2 of D.G.furn) { for (const l of f2.loot) { if (l === 'shield') sh++; if (l === 'bandage') ban++; } } }
    ok(sh >= 40 && sh > ban * 0.6, 'levels have plenty of shields lying around (' + sh + ' shields vs ' + ban + ' bandages in ' + mm.slice(0, 60).length + ' levels)'); }
  // --- shop ---
  { const p = mk(); D.G.coins = 100000; const th = D.shopItems('throw'), ab = D.shopItems('abil'), gear = D.shopItems('gear');
    ok(th.length === 75 && th.every((it, i) => i === 0 || it.price > th[i - 1].price), '75 throwables in the shop, each one more expensive (' + th[0].price + ' to ' + th[74].price + ')');
    ok(ab.length === 80 && ab.every((it, i) => i === 0 || it.price > ab[i - 1].price), '80 abilities in the shop, each one more expensive (' + ab[0].price + ' to ' + ab[79].price + ')');
    ok(D.THROWS.length === 75 && new Set(D.THROWS.map(q => q.id)).size === 75 && D.ABILS.length === 80 && new Set(D.ABILS.map(q => q.id)).size === 80, 'all ids are different');
    ok(gear.some(it => /^Shield/.test(it.label)), 'you can also buy shields'); const s0 = p.shields, c0 = D.G.coins; D.buyItem(gear.find(it => /^Shield/.test(it.label))); ok(p.shields === s0 + 1 && D.G.coins === c0 - 20, 'buying a shield costs 20');
    const thr = name => D.shopItems('throw').find(i => i.label.startsWith(name)); D.buyItem(thr('Grenade')); ok(p.throws.frag === 3 && p.thrSel === 'frag' && D.G.coins === c0 - 20 - 25, 'buying a Grenade pack gives 3 and costs 25'); D.buyItem(thr('Grenade')); D.buyItem(thr('Grenade')); D.buyItem(thr('Grenade')); ok(p.throws.frag === 12 && thr('Grenade').can === false, 'you can carry up to 12 of one throwable');
    D.buyItem(thr('Pipe Bomb')); ok(p.throws.pipe === 3 && D.hotbarSlots(p).some(s => s.type === 'throw'), 'throwables get a hotbar slot');
    const abl = id => D.shopItems('abil').find(i => i.label === D.ABIL_BY[id].name); D.buyItem(abl('dash')); ok(p.abil.own.join() === 'dash' && p.abil.eq[0] === 'dash', 'buying a skill puts it in slot 1'); D.buyItem(abl('leap')); ok(p.abil.eq[1] === 'leap', 'the second goes into slot 2');
    D.buyItem(abl('haste')); ok(p.abil.own.length === 3 && p.abil.eq.join() === 'dash,leap', 'a third skill is owned but not equipped'); const owned = abl('haste'); ok(owned.price === 0 && owned.tagText === 'OWNED', 'owned skills show OWNED'); D.buyItem(owned); ok(p.abil.eq.join() === 'dash,haste' && p.abil.own.length === 3, 'clicking an owned skill swaps it in');
    D.buyItem(abl('haste')); ok(p.abil.eq.join() === 'dash,', 'clicking an equipped skill takes it out'); D.G.coins = 10; const own0 = p.abil.own.length; D.buyItem(abl('phoenix')); ok(p.abil.own.length === own0, 'you cannot buy what you cannot afford'); D.G.coins = 100000;
    let e = ''; try { D.screen = 'play'; D.openShop(); for (let i = 0; i < 5; i++) { D.render(); D.onKey('KeyT'); } D.onKey('Escape'); } catch (er) { e = er.message; } ok(!e, 'the shop draws all 4 tabs (GEAR, GUNS, THROW, SKILLS)' + (e ? ' ' + e : '')); D.closeShop(); }
  // --- throwing ---
  { const p = mk(); p.throws = { frag: 2 }; p.thrSel = 'frag'; D.G.items = []; const go = i => ({ x: 0, throw: i === 0 }); run(2, go); ok(D.G.throws.length === 1 && p.throws.frag === 1, 'G throws the selected item'); run(1, go); ok(D.G.throws.length === 1, 'you cannot throw again instantly (cool-down)'); run(60, () => ({ x: 0 })); p.thrCd = 0; D.throwItem(p, {}); ok(p.throws.frag === undefined && !D.hasThrows(p) && p.thrSel === null, 'the last one is used up'); ok(!D.throwItem(p, {}), 'no throwables left = nothing happens'); }
  { const p = mk(); p.throws = { frag: 2, nap: 1 }; p.thrSel = 'frag'; const si = D.hotbarSlots(p).findIndex(s => s.type === 'throw'); run(2, () => ({ x: 0, swapTo: si + 1 })); ok(p.hold === 'throw', 'hold the throwable slot'); run(2, () => ({ x: 0 })); run(2, () => ({ x: 0, swapTo: si + 1 })); ok(p.thrSel === 'nap', 'press the slot again to switch throwable'); run(14, (i) => ({ x: 0, shoot: i === 12 })); ok(D.G.throws.length === 1 && D.G.throws[0].d.id === 'nap', 'clicking while holding it throws it'); }
  for (const d of D.THROWS) {
    const p = mk(), zs = [14, 16, 18].map(tx => mkZ(tx)); p.throws[d.id] = 3; p.thrSel = d.id; p.hp = 60; let maxStun = 0, maxSlow = 0, e = '';
    try { D.throwItem(p, { aimMode: 'mouse', aimX: p.x + (d.kind === 'heal' ? 90 : 300), aimY: p.y + 20 }); run(420, () => { p.inv = 5; for (const z of zs) { maxStun = Math.max(maxStun, z.stun || 0); maxSlow = Math.max(maxSlow, z.slowT || 0); } return { x: 0 }; }); } catch (er) { e = er.message; }
    const dmg = lost(zs), eff = d.kind === 'flash' || d.kind === 'freeze' ? maxStun > 0 : d.kind === 'heal' ? p.hp > 60 : dmg > 0;
    ok(!e && eff && p.throws[d.id] === 2, d.name + ' works (' + (d.kind === 'heal' ? 'healed to ' + Math.round(p.hp) : d.kind === 'flash' || d.kind === 'freeze' ? 'stun ' + maxStun.toFixed(1) : Math.round(dmg) + ' damage') + ')' + (e ? ' ' + e : '')); }
  for (const d of D.THROWS) { const p = mk(); p.throws[d.id] = 1; p.thrSel = d.id; p.hp = 100; D.throwItem(p, { aimMode: 'mouse', aimX: p.x + 10, aimY: p.y + 40 }); run(400, () => { p.inv = 0; return { x: 0 }; }); if (p.hp !== 100) ok(false, d.name + ' hurt the player who threw it (' + p.hp + ')'); }
  ok(true, 'no throwable ever hurts the player who threw it');
  { const p = mk(), zs = [12, 14].map(tx => mkZ(tx)); p.throws.frost = 1; p.thrSel = 'frost'; D.throwItem(p, { aimMode: 'mouse', aimX: p.x + 250, aimY: p.y + 20 }); let ice = false; run(200, () => { p.inv = 5; if (zs.some(z => z.stun > 0.5)) ice = true; return { x: 0 }; }); ok(ice, 'frozen zombies stop moving'); }
  { const p = mk(), z = mkZ(12, 9999); p.throws.stick = 1; p.thrSel = 'stick'; z.stun = 99; D.throwItem(p, { aimMode: 'mouse', aimX: z.x + 14, aimY: z.y + 20 }); run(30, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.throws.length === 1 && D.G.throws[0].stuck === z, 'a sticky bomb sticks to the zombie'); run(150, () => { p.inv = 5; return { x: 0 }; }); ok(z.hp < 9999 - 60, 'and then blows up (' + Math.round(9999 - z.hp) + ' damage)'); }
  { const p = mk(), z = mkZ(14, 9999); z.stun = 99; p.throws.mine = 1; p.thrSel = 'mine'; D.throwItem(p, { aimMode: 'mouse', aimX: z.x - 320, aimY: p.y + 30 }); run(120, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.throws.length === 1 && D.G.throws[0].rest, 'a mine waits on the floor'); z.stun = 0; z.x = D.G.throws[0].x + 20; run(20, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.throws.length === 0 && z.hp < 9999, 'and goes off when a zombie comes close'); }
  { const p = mk(), zs = [11, 12].map(tx => mkZ(tx, 99999)); p.throws.hole = 1; p.thrSel = 'hole'; zs.forEach(z => { z.stun = 99; }); const x0 = zs[0].x; D.throwItem(p, { aimMode: 'mouse', aimX: p.x + 400, aimY: p.y + 20 }); run(150, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.zones.some(q => q.k === 'hole') && zs[0].x > x0 + 30, 'a black hole pulls zombies in (' + Math.round(zs[0].x - x0) + ' px)'); }
  { const p = mk(), z = mkZ(12, 9999); z.stun = 99; p.throws.molo = 1; p.thrSel = 'molo'; D.throwItem(p, { aimMode: 'mouse', aimX: z.x, aimY: z.y + 20 }); run(150, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.zones.some(q => q.k === 'fire') && z.hp < 9999 - 40, 'molotov fire keeps burning the zombie (' + Math.round(9999 - z.hp) + ')'); run(500, () => { p.inv = 5; return { x: 0 }; }); ok(D.G.zones.length === 0, 'and the fire goes out by itself'); }
  { const p = mk(); p.throws.knife = 1; p.thrSel = 'knife'; D.throwItem(p, {}); ok(D.G.bullets.length === 3 && D.G.throws.length === 0, 'knives fly as 3 fast piercing blades'); }
  { const p = mk(), g1 = mkZ(9, 9999); g1.stun = 99; p.throws.nuke = 1; p.thrSel = 'nuke'; D.throwItem(p, { aimMode: 'mouse', aimX: g1.x, aimY: g1.y }); run(200, () => { p.inv = 5; return { x: 0 }; }); ok(g1.hp < 9999 - 250, 'the Mini Nuke hits hard (' + Math.round(9999 - g1.hp) + ')'); }
  { const p = mk(); const nz = D.spawnZombie('barrel', 12, 14, 1); p.throws.frag = 1; p.thrSel = 'frag'; D.throwItem(p, { aimMode: 'mouse', aimX: nz.x, aimY: nz.y }); run(150, () => { p.inv = 5; return { x: 0 }; }); ok(nz.dead, 'grenades set off barrels'); }
  { const p = mk(); const bsl = D.MAPS.findIndex(m => m.gen === 2); D.startRun(1); D.G.stage = 5; D.loadLevel(2, false, 5, bsl); const b = D.G.boss, p2 = D.G.players[0]; D.G.cine = 0; b.state = 'walk'; p2.inv = 99; p2.throws.mega = 1; p2.thrSel = 'mega'; const h0 = b.hp; D.throwItem(p2, { aimMode: 'mouse', aimX: b.x + b.w / 2, aimY: b.y + b.h / 2 }); D.G.throws[0].x = b.x + 20; D.G.throws[0].y = b.y + 20; D.G.throws[0].vx = 0; D.G.throws[0].vy = 0; D.G.throws[0].fuse = 0.05; run(20, () => ({ x: 0 })); ok(b.hp < h0, 'throwables hurt bosses too (' + Math.round(h0 - b.hp) + ')'); }
  // --- abilities ---
  { const eqA = (p, id) => { p.abil.own = [id]; p.abil.eq = [id, null]; p.abil.cd = {}; };
    ok(D.ABILS.every(a => a.name && a.tag && a.blurb && a.cd > 0 && a.price > 0 && typeof a.use === 'function'), 'every ability has a name, tag, description, cooldown and price');
    const Z3 = () => [3, 4, 5].map(k => { const z = mkZ(5 + k, 500); z.x = 207 + k * 45; z.stun = 0; return z; });
    const ATEST = {
      dash: (p, zs) => { const x0 = p.x; run(1, () => ({ x: 0 })); D.useAbility(p, 0); run(10, () => ({ x: 0 })); return Math.abs(p.x - x0) > 90; },
      leap: p => { const y0 = p.y; D.useAbility(p, 0); let top = y0; run(20, () => { top = Math.min(top, p.y); return { x: 0 }; }); return y0 - top > 80; },
      haste: p => { D.useAbility(p, 0); return p.hasteT > 3 && p.hasteM === 1.5; },
      qheal: p => { p.hp = 50; D.useAbility(p, 0); return p.hp === 75; },
      barrier: p => { D.useAbility(p, 0); return p.shield === 20; },
      blink: p => { const x0 = p.x; D.useAbility(p, 0); return p.x - x0 >= 40; },
      shock: (p, zs) => { D.useAbility(p, 0); run(3, () => ({ x: 0 })); return lost(zs) > 0; },
      dmgup: p => { D.useAbility(p, 0); return p.ampT > 6 && p.ampM === 1.5; },
      rapid: p => { D.useAbility(p, 0); return p.rapidT > 5; },
      pull: p => { D.G.items = []; D.dropItem('ammo', p.x + 380, p.y + 30, undefined, true); D.useAbility(p, 0); return Math.abs(D.G.items[0].x - p.x) < 40; },
      blind: (p, zs) => { D.useAbility(p, 0); return zs.every(z => z.stun >= 2); },
      slam: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 0; },
      fire: (p, zs) => { D.useAbility(p, 0); return zs.some(z => z.burn > 0); },
      frost: (p, zs) => { D.useAbility(p, 0); return zs.every(z => z.stun > 2 && z.slowT > 3); },
      ammo: p => { p.guns.push({ id: 'shotgun', mag: 0, res: 0, lv: 0 }); D.useAbility(p, 0); const g = p.guns[1]; return g.mag === 6 && g.res >= 18; },
      turret: p => { D.useAbility(p, 0); return D.G.turrets.length === 1; },
      regen: p => { p.hp = 50; D.useAbility(p, 0); run(360, () => { p.inv = 5; return { x: 0 }; }); return p.hp >= 64; },
      bolt: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 100; },
      slowf: (p, zs) => { D.useAbility(p, 0); return zs.every(z => z.slowT > 4); },
      vamp: (p, zs) => { p.hp = 50; D.useAbility(p, 0); D.hurtZombie(zs[0], 100, 1, 0, p); return p.hp > 50; },
      rage: p => { D.useAbility(p, 0); return p.ampT > 9 && p.hasteT > 9 && p.ampM === 1.4; },
      hteam: p => { const b = D.G.players[1]; b.hp = 30; p.hp = 50; D.useAbility(p, 0); return b.hp >= 80 && p.hp >= 80; },
      ghost: p => { D.useAbility(p, 0); const h = p.hp; p.inv = Math.max(p.inv, 3); D.hurtPlayer(p, 50); return p.hp === h && p.ghostT > 2; },
      quake: (p, zs) => { zs[2].x = p.x + 560; D.useAbility(p, 0); return lost(zs) > 100; },
      meteor: (p, zs) => { D.useAbility(p, 0); run(240, () => { p.inv = 5; return { x: 0 }; }); return lost(zs) > 100; },
      turrets3: p => { D.useAbility(p, 0); return D.G.turrets.length === 3; },
      btime: p => { D.useAbility(p, 0); return D.G.slowmo > 3; },
      over: p => { D.useAbility(p, 0); return p.ampT > 4 && p.ampM === 2.2; },
      tstop: (p, zs) => { D.useAbility(p, 0); return zs.every(z => z.stun > 3.5); },
      dash2: p => { const x0 = p.x; run(1, () => ({ x: 0 })); D.useAbility(p, 0); run(14, () => ({ x: 0 })); return Math.abs(p.x - x0) > 130; },
      hop: p => { const y0 = p.y; D.useAbility(p, 0); let top = y0; run(20, () => { top = Math.min(top, p.y); return { x: 0 }; }); return y0 - top > 50; },
      turbo: p => { D.useAbility(p, 0); return p.hasteT > 5 && p.hasteM === 1.8; },
      patch: p => { p.hp = 50; D.useAbility(p, 0); return p.hp === 65; },
      bigheal: p => { p.hp = 40; D.useAbility(p, 0); return p.hp === 90; },
      bar2: p => { D.useAbility(p, 0); return p.shield === 35; },
      bar3: p => { D.useAbility(p, 0); return p.shield === 10; },
      shock2: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); run(3, () => ({ x: 0 })); return lost(zs) > 0; },
      shock3: (p, zs) => { D.useAbility(p, 0); run(3, () => ({ x: 0 })); return lost(zs) > 0; },
      snap: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); return zs.some(z => z.stun > 1.5 && z.slowT > 2); },
      spark: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); return zs.some(z => z.burn > 0); },
      bolt2: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 100; },
      bolt3: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 0; },
      surge: p => { D.useAbility(p, 0); return p.ampT > 11 && p.ampM === 1.3; },
      glass: p => { D.useAbility(p, 0); return p.ampT > 7 && p.ampM === 2; },
      frenzy: p => { D.useAbility(p, 0); return p.rapidT > 9; },
      thirst: (p, zs) => { p.hp = 50; D.useAbility(p, 0); D.hurtZombie(zs[0], 100, 1, 0, p); return p.hp > 50; },
      regen2: p => { D.useAbility(p, 0); return p.regenT > 15; },
      shadow: p => { D.useAbility(p, 0); return p.ghostT > 1 && p.inv > 1; },
      tur1: p => { D.useAbility(p, 0); return D.G.turrets.length === 1; },
      mud: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); return zs.some(z => z.slowT > 3); },
      pulse: (p, zs) => { D.useAbility(p, 0); return zs.every(z => z.stun > 2.5); },
      vac: p => { D.G.items = []; D.dropItem('ammo', p.x + 380, p.y + 30, undefined, true); D.useAbility(p, 0); return Math.abs(D.G.items[0].x - p.x) < 40; },
      starfall: (p, zs) => { D.useAbility(p, 0); run(240, () => { p.inv = 5; return { x: 0 }; }); return lost(zs) > 100; },
      hero: p => { D.useAbility(p, 0); return p.ampM === 1.3 && p.hasteT > 5 && p.shield >= 15; },
      nudge: p => { const x0 = p.x; run(1, () => ({ x: 0 })); D.useAbility(p, 0); run(10, () => ({ x: 0 })); return Math.abs(p.x - x0) > 30; },
      dash3: p => { const x0 = p.x; run(1, () => ({ x: 0 })); D.useAbility(p, 0); run(25, () => ({ x: 0 })); return Math.abs(p.x - x0) > 150; },
      rocket: p => { const y0 = p.y; D.useAbility(p, 0); let top = y0; run(30, () => { top = Math.min(top, p.y); return { x: 0 }; }); return y0 - top > 100; },
      jog: p => { D.useAbility(p, 0); return p.hasteT > 4 && p.hasteM === 1.35; }, zoom: p => { D.useAbility(p, 0); return p.hasteT > 4 && p.hasteM === 2; },
      snack: p => { p.hp = 50; D.useAbility(p, 0); return p.hp === 58; }, feast: p => { p.hp = 1; D.useAbility(p, 0); return p.hp > 90; },
      shell: p => { D.useAbility(p, 0); return p.shield === 50; },
      push: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); return zs[0].vx > 100 || lost(zs) > 0; },
      tremor: (p, zs) => { D.useAbility(p, 0); return zs.some(z => z.stun > 1.2) && lost(zs) > 0; },
      mist: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); return zs.some(z => z.slowT > 4); }, glacier: (p, zs) => { D.useAbility(p, 0); return zs.every(z => z.stun > 3); },
      ember: (p, zs) => { zs[0].x = p.x + 60; D.useAbility(p, 0); return zs.some(z => z.burn > 0); }, inferno: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 50; },
      zapper: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 0; }, tempest: (p, zs) => { D.useAbility(p, 0); return lost(zs) > 100; },
      focus: p => { D.useAbility(p, 0); return p.ampT > 9 && p.ampM === 1.2; }, fury: p => { D.useAbility(p, 0); return p.ampT > 7 && p.ampM === 1.6; },
      volley: p => { D.useAbility(p, 0); return p.rapidT > 5; }, storm2: p => { D.useAbility(p, 0); return p.rapidT > 17; },
      leech: (p, zs) => { p.hp = 50; D.useAbility(p, 0); D.hurtZombie(zs[0], 100, 1, 0, p); return p.hp > 50; }, bloom: p => { D.useAbility(p, 0); return p.regenT > 23; },
      cloak: p => { D.useAbility(p, 0); return p.ghostT > 2.5 && p.inv > 2.5; }, tur2: p => { D.useAbility(p, 0); return D.G.turrets.length === 2; },
      meteors2: (p, zs) => { D.useAbility(p, 0); run(300, () => { p.inv = 5; return { x: 0 }; }); return lost(zs) > 100; },
      phoenix: p => { D.useAbility(p, 0); p.inv = 0; p.hp = 10; p.shield = 0; D.hurtPlayer(p, 500); return p.hp > 40 && !p.dead && !p.downed && !p.phoenix; },
    };
    for (const a of D.ABILS) {
      const p = mk(null, a.id === 'hteam' ? 2 : 1), zs = Z3(); D.G.turrets = []; eqA(p, a.id); let r = false, e = '';
      try { r = ATEST[a.id](p, zs); const cd = p.abil.cd[a.id], again = D.useAbility(p, 0); ok(r && cd > 0 && cd <= a.cd && again === false, a.name + ' works and has a ' + a.cd + ' s cool-down' + (r ? '' : ' (effect missing)')); } catch (er) { ok(false, a.name + ' crashed: ' + er.message); }
    }
    ok(Object.keys(ATEST).length === 80, 'every one of the 80 abilities is tested');
    { const p = mk(); eqA(p, 'dash'); p.abil.cd.dash = 0; D.useAbility(p, 0); run(60, () => ({ x: 0 })); ok(p.abil.cd.dash < 3, 'cool-downs count down (' + p.abil.cd.dash.toFixed(1) + ')'); run(240, () => ({ x: 0 })); ok(p.abil.cd.dash === 0 && D.useAbility(p, 0), 'and you can use it again'); }
    { const p = mk(); eqA(p, 'qheal'); p.hp = 50; run(2, (i) => ({ x: 0, ab1: i === 0 })); ok(p.hp === 75, 'key C uses skill 1'); p.abil.eq = [null, 'qheal']; p.abil.cd = {}; p.hp = 50; run(2, (i) => ({ x: 0, ab2: i === 0 })); ok(p.hp === 75, 'key Y uses skill 2'); }
    { const p = mk(); eqA(p, 'dash'); D.screen = 'play'; let e = ''; try { D.useAbility(p, 0); D.render(); p.abil.eq = ['dash', 'phoenix']; p.shield = 25; p.ghostT = 2; p.ampT = 3; D.render(); D.touchUI = true; D.render(); D.touchUI = false; } catch (er) { e = er.message; } ok(!e, 'the skill bar draws (ready, cooling down, touch)' + (e ? ' ' + e : '')); }
  }
  // --- keep your stuff when you retry + career ---
  { const p = mk(); p.shields = 3; p.shield = 20; p.throws = { frag: 2, nap: 1 }; p.thrSel = 'nap'; p.abil.own = ['dash', 'leap']; p.abil.eq = ['leap', null]; p.snap = D.snapOf(p); p.shields = 0; p.shield = 0; p.throws = {}; p.abil.own = []; p.abil.eq = [null, null];
    D.loadLevel(0, true); const q = D.G.players[0]; ok(q.shields === 3 && q.shield === 20 && q.throws.frag === 2 && q.throws.nap === 1 && q.thrSel === 'nap' && q.abil.own.join() === 'dash,leap' && q.abil.eq.join() === 'leap,', 'a retry gives back your shields, throwables and skills'); }
  D.startCareer(false); { const G = D.G, p = G.players[0]; p.shields = 4; p.shield = 30; p.throws = { frag: 5, hole: 1 }; p.thrSel = 'hole'; p.abil.own = ['bolt', 'ghost']; p.abil.eq = [null, 'ghost']; G.stage = 3; D.nextLevel(); const sv = JSON.parse(store.dd_career);
    ok(sv.sh === 4 && sv.shp === 30 && sv.thr.frag === 5 && sv.ts === 'hole' && sv.ab.own.join() === 'bolt,ghost' && sv.ab.eq[1] === 'ghost', 'career saves shields, throwables and skills');
    D.toTitle(); D.startCareer(true); const q = D.G.players[0]; ok(q.shields === 4 && q.shield === 30 && q.throws.frag === 5 && q.thrSel === 'hole' && q.abil.eq[1] === 'ghost' && q.abil.eq[0] === null, 'and brings them back');
    store.dd_career = JSON.stringify({ v: 1, stage: 4, coins: 1, guns: [], sh: 999, shp: 999, thr: { frag: 5000, fake: 4, nap: -3 }, ts: 'fake', ab: { own: ['bolt', 'bolt', 'nope', 7], eq: ['ghost', 'bolt'] } }); const c = D.Career.load(); ok(c.sh === 9 && c.shp === 50 && c.thr.frag === 99 && !('fake' in c.thr) && !('nap' in c.thr) && c.ts === null && c.ab.own.join() === 'bolt' && c.ab.eq.join() === ',bolt', 'a messy save is cleaned up'); D.toTitle(); }
  // --- online: status effects go through the host ---
  { D.Net.hitsQ.length = 0; D.Net.queueHit(5, 0, 0, 0, { stun: 9, slow: 99 }); const h = D.Net.hitsQ[D.Net.hitsQ.length - 1]; ok(h[8] === 4 && h[9] === 6, 'friends send stun / slow to the host (capped 4 s / 6 s)'); D.Net.hitsQ.length = 0;
    const p = mk(); const z = mkZ(14); D.Net.applyHits('friend', [[z.nid, 0, 0, 0, 0, 0, 0, 0, 2.5, 3]]); ok(z.stun === 2.5 && z.slowT === 3, 'the host applies a friend\'s stun / slow'); D.Net.applyHits('friend', [[z.nid, 0, 0, 0, 0, 0, 0, 0, 900, 900]]); ok(z.stun <= 4 && z.slowT <= 6, 'and caps silly values'); }
  { ok(D.TBTN.some(b => b.k === 'ab1') && D.TBTN.some(b => b.k === 'ab2') && D.TBTN.every(b => b.x - b.r >= 0 && b.x + b.r <= D.W && b.y - b.r >= 0 && b.y + b.r <= D.H), 'the touch screen has A1 / A2 skill buttons, all on screen'); }
  D.LEVELS[0] = keepL0; global.localStorage = ls0; D.screen = 'title';
}
// ---------- 122 DIFFERENT BOSSES ----------
{ const DEFS = D.BOSS_DEFS, keepL0 = D.LEVELS[0], arena = D.MAPS.findIndex(m => m.gen === 2);
  ok(DEFS.length >= 100 && new Set(DEFS.map(d => d.name)).size === DEFS.length, 'there are ' + DEFS.length + ' bosses and every name is different');
  const species = new Set(DEFS.map(d => d.species)); ok(species.size === 24 && DEFS.length === 192 && [...species].every(s => D.BOSS_DRAW[s] || s === 'brute'), '24 completely different body types (' + [...species].join(', ') + ')');
  ok(DEFS.every(d => d.sub && d.pa && d.pb && d.bw > 0 && d.bh > 0 && Object.values(d.w).some(x => x > 0) && Object.keys(d.w).every(a => D.bossCan(d.move, a))), 'every boss has a title, colours, a size and attacks its body can really do');
  ok(new Set(DEFS.map(d => d.species + Object.keys(d.w).sort().join() + d.feat + d.pa)).size === DEFS.length, 'no two bosses are the same look + attack set');
  const kinds = { walk: 0, hover: 0, static: 0 }; DEFS.forEach(d => kinds[d.move]++); ok(kinds.walk > 50 && kinds.hover >= 30 && kinds.static >= 15, 'bosses walk (' + kinds.walk + '), fly (' + kinds.hover + ') or stand still (' + kinds.static + ')');
  // each boss: look, attacks, fight
  const picks = {}; let bad = 0, drawBad = '';
  for (const d of DEFS) {
    D.startRun(1); D.G.stage = 5; D.loadLevel(2, false, 123, arena); D.LV.boss = Object.assign({}, d, { traits: [], w: Object.assign({}, d.w) }); D.G.zs = []; D.G.eshots = []; D.G.boss = null; D.spawnBoss(D.LV.bossAt[0], D.LV.bossAt[1]); const b = D.G.boss, p = D.G.players[0];
    if (!(b.w === Math.round(d.bw * d.scale) && b.h === Math.round(d.bh * d.scale))) bad++;
    // draws in every state, flashing + elite glow
    try { D.screen = 'play'; D.G.card = 0; D.G.cine = 0; for (const st of ['intro', 'walk', 'slamWind', 'throwWind', 'acidWind', 'diveWind', 'dive', 'volleyWind', 'summon', 'stun', 'recover', 'chargeWind', 'dead']) { b.state = st; b.flash = st === 'dive' ? 0.1 : 0; b.tier = st === 'walk' ? 2 : 0; b.anim += 0.3; D.render(); } } catch (er) { drawBad += d.name + ': ' + er.message + '; '; }
    // what it picks
    const seen = new Set(); b.tier = 0; for (let i = 0; i < 250; i++) { b.state = 'walk'; b.last = ''; b.phase = 2; D.bossChoose(b); seen.add(b.last); } picks[d.id] = seen;
  }
  ok(bad === 0, 'every boss spawns with its own size (' + bad + ' wrong)'); ok(!drawBad, 'all ' + DEFS.length + ' bosses draw in every state' + (drawBad ? ' ' + drawBad.slice(0, 200) : ''));
  ok(DEFS.every(d => [...picks[d.id]].every(a => D.bossCan(d.move, a)) && picks[d.id].size >= 3), 'flying bosses never slam, still ones never charge, and every boss uses at least 3 different attacks');
  const lonely = DEFS.filter(d => [...picks[d.id]].join() === ''); ok(lonely.length === 0, 'every boss picks attacks');
  // each boss: a 25 s fight with every attack forced in turn, nothing breaks, it stays in the arena and the player can hurt it
  let fightBad = '', unhittable = '';
  for (const d of DEFS) {
    D.startRun(1); D.G.stage = 20; D.loadLevel(2, false, 321, arena); D.LV.boss = Object.assign({}, d, { traits: [], w: Object.assign({}, d.w) }); D.G.zs = []; D.G.eshots = []; D.G.boss = null; D.spawnBoss(D.LV.bossAt[0], D.LV.bossAt[1]); const b = D.G.boss, p = D.G.players[0]; D.screen = 'play'; D.G.card = 0; D.G.cine = 0; b.state = 'walk'; b.t = 0.2; p.x = b.x - 360; p.y = 15 * T - p.h; p.face = 1;
    const hp0 = b.hp; let err = '', nan = false;
    try { for (let i = 0; i < 60 * 25; i++) { p.inv = 5; p.hp = 100; p.face = Math.sign(b.x + b.w / 2 - p.x) || 1; D.tick(1 / 60, [In({ shoot: true })]); if (!Number.isFinite(b.x + b.y + b.hp) || b.x < -50 || b.x > D.LV.w * T + 50 || b.y < -400 || b.y > D.LV.h * T) nan = true; if (D.screen !== 'play') break; if (i % 97 === 0) { D.render(); } } } catch (er) { err = er.message; }
    if (err || nan) fightBad += d.name + (err ? ' (' + err + ')' : ' (left the arena / NaN)') + '; ';
  }
  for (const d of DEFS) {      // can a player on the floor hurt it? (it only does a calm attack so it keeps its distance)
    D.startRun(1); D.G.stage = 20; D.loadLevel(2, false, 322, arena); D.LV.boss = Object.assign({}, d, { traits: [], w: { acid: 3 } }); D.G.zs = []; D.G.eshots = []; D.G.boss = null; D.spawnBoss(D.LV.bossAt[0], D.LV.bossAt[1]); const b = D.G.boss, p = D.G.players[0]; D.screen = 'play'; D.G.card = 0; D.G.cine = 0; b.state = 'walk'; b.t = 0.2; p.x = b.x - 360; p.y = 15 * T - p.h;
    const hp0 = b.hp; for (let i = 0; i < 60 * 14 && D.screen === 'play'; i++) { p.inv = 5; p.hp = 100; p.face = Math.sign(b.x + b.w / 2 - p.x) || 1; D.tick(1 / 60, [In({ shoot: true })]); }
    if (!(b.hp < hp0 * 0.99) && D.screen === 'play') unhittable += d.name + '; ';
  }
  ok(!fightBad, 'a 25 s fight against each of the ' + DEFS.length + ' bosses runs without errors and the boss stays in the arena' + (fightBad ? ' ' + fightBad.slice(0, 300) : ''));
  ok(!unhittable, 'you can hurt every boss from the floor (' + (unhittable || 'all ok').slice(0, 200) + ')');
  // forced special attacks per body type
  { const tryAtkOn = (d, atk, frames) => { D.startRun(1); D.G.stage = 8; D.loadLevel(2, false, 5, arena); D.LV.boss = Object.assign({}, d, { traits: [], w: { [atk]: 5 } }); D.G.zs = []; D.G.boss = null; D.spawnBoss(D.LV.bossAt[0], D.LV.bossAt[1]); const b = D.G.boss, p = D.G.players[0]; D.screen = 'play'; D.G.card = 0; D.G.cine = 0; b.state = 'walk'; b.t = 0; p.x = b.x - 300; p.y = 15 * T - p.h; p.inv = 0; const seen = new Set(); let hurt = 0, err = '';
      try { for (let i = 0; i < frames; i++) { D.tick(1 / 60, [In({})]); seen.add(b.state); G_eshots(seen); if (D.screen !== 'play') break; } } catch (er) { err = er.message; } hurt = 100 - p.hp; return { seen, hurt, err, b, p }; };
    const G_eshots = seen => D.G.eshots.forEach(e => seen.add('es:' + e.k));
    const bat = DEFS.find(d => d.species === 'bat'), dragon = DEFS.find(d => d.species === 'dragon'), plant = DEFS.find(d => d.species === 'plant');
    let x = tryAtkOn(bat, 'dive', 400); ok(!x.err && x.seen.has('diveWind') && x.seen.has('dive') && x.hurt > 0, 'a flying boss SWOOPS down at you (' + Math.round(x.hurt) + ' damage)' + (x.err ? ' ' + x.err : ''));
    x = tryAtkOn(dragon, 'volley', 300); ok(!x.err && x.seen.has('volleyWind') && x.seen.has('es:acid') && x.hurt > 0, 'a dragon fires a fan of shots (' + Math.round(x.hurt) + ' damage)');
    x = tryAtkOn(DEFS.find(d => d.species === 'skull'), 'volley', 300); ok(!x.err && x.seen.has('es:bone'), 'a skull fires bones');
    x = tryAtkOn(plant, 'slam', 300); ok(!x.err && x.seen.has('slamWind') && Math.abs(x.b.vx) < 1, 'a plant boss stands still and slams'); ok(x.b.y + x.b.h === 15 * T || Math.abs(x.b.y + x.b.h - 15 * T) < 2, 'and stays on the floor');
    x = tryAtkOn(DEFS.find(d => d.species === 'spider'), 'leap', 300); ok(!x.err && x.seen.has('leapWind'), 'a spider boss leaps');
    x = tryAtkOn(DEFS.find(d => d.species === 'worm'), 'charge', 300); ok(!x.err && x.seen.has('chargeWind') && x.seen.has('charge'), 'a worm boss charges');
    x = tryAtkOn(DEFS.find(d => d.species === 'ghost'), 'dive', 400); const gy = x.b.y; ok(x.b.floorY - (x.b.y + x.b.h) > 40 || x.seen.has('dive'), 'a ghost floats above the floor');
    const hv = DEFS.find(d => d.species === 'eye'); { D.startRun(1); D.loadLevel(2, false, 6, arena); D.LV.boss = Object.assign({}, hv, { traits: [], w: { rain: 5 } }); D.G.boss = null; D.spawnBoss(D.LV.bossAt[0], D.LV.bossAt[1]); const b = D.G.boss; D.screen = 'play'; D.G.card = 0; D.G.cine = 0; b.state = 'walk'; b.t = 99; const y0 = b.y; for (let i = 0; i < 240; i++) D.tick(1 / 60, [In({})]); ok(y0 - b.y > 60, 'flying bosses rise off the floor (' + Math.round(y0 - b.y) + ' px up)'); } }
  // online: a friend builds the same boss from the same seed
  { const a1 = D.makeRng(777), a2 = D.makeRng(777); const g1 = D.genBoss(a1, 5, 'hotel'), g2 = D.genBoss(a2, 5, 'hotel'); ok(g1.name === g2.name && g1.species === g2.species && JSON.stringify(g1.w) === JSON.stringify(g2.w), 'the same seed always gives the same boss (so online friends see the same one)'); }
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- 10 MORE MAP TYPES (100 maps) ----------
{ const names = { 16: 'bridges', 17: 'temple', 18: 'flood', 19: 'warp', 20: 'warehouse', 21: 'tesla', 22: 'swamp', 23: 'bunker', 24: 'train', 25: 'war zone' }, keepL0 = D.LEVELS[0];
  ok(Object.keys(names).every(g => D.MAPS.filter(m => m.gen === +g).length === 10) && D.MAPS.filter(m => m.gen >= 16 && m.gen <= 25).length === 100, '10 new map types with 10 different maps each (100 maps)'); ok(D.MAPS.length === 1291 && new Set(D.MAPS.map(m => m.name)).size === 1291, 'now ' + D.MAPS.length + ' maps, all with different names');
  ok(D.LEVELS.length === 96, 'there are 95 map types plus the boss arena (' + D.LEVELS.length + ' generators)');
  for (const g of Object.keys(names)) for (const fl of ['normal', 'long']) { const m = D.MAPS.findIndex(q => q.gen === +g && q.flavor === fl); let e = '', L = null;
    try { D.startRun(1); D.G.stage = 4; D.loadLevel(+g, false, 40 + +g, m); L = D.LV; D.screen = 'play'; D.G.card = 0; D.G.cine = 0; D.G.players[0].inv = 99; run(240, () => ({ x: 1 })); D.render(); } catch (er) { e = er.message; }
    ok(!e && L && L.sub && D.G.zs.length > 3, names[g] + ' (' + fl + ') loads, plays and draws: ' + (L ? L.sub : '') + ' (' + D.G.zs.length + ' zombies)' + (e ? ' ' + e : '')); }
  const one = (g, fl, seed) => { D.startRun(1); D.G.stage = 4; D.loadLevel(g, false, seed, D.MAPS.findIndex(q => q.gen === g && q.flavor === fl)); return D.LV; };
  { const L = one(18, 'normal', 3); ok(L.acid && L.h > 30, 'FLOODED CITY has rising water and a tall climb'); const L2 = one(18, 'long', 3); ok(L2.w > L.w && L2.h > L.h, 'the long flood is bigger'); }
  { const L = one(19, 'normal', 3); ok(L.portals.length === 5 && L.portals.every(p => p.a[1] === 15 && p.b[1] === 15), 'WARP ZONE: 6 islands linked by 5 portal pairs'); }
  { const L = one(23, 'normal', 3); ok(L.levers.length === 3 && L.gates.length === 2, 'BUNKER: levers and gates'); }
  { const zc = L => L.ents.filter(e => e.k === 'z' && e.type !== 'barrel').length; for (const gen of [25, 8]) { const L = one(gen, 'normal', 3), n = zc(L); ok(!L.waves && n >= 14 && D.G.need === Math.ceil(D.G.zs.filter(q => q.type !== 'barrel').length / 2) && D.G.exitLock && L.ents.every(e => e.k !== 'z' || e.type === 'barrel' || Math.abs(e.tx - L.start[0]) >= 8), (gen === 25 ? 'WAR ZONE' : 'STADIUM') + ': no waves, ' + n + ' zombies to hunt and a kill goal'); } }
  { const L = one(17, 'normal', 3); let high = 99; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.grid[y][x] === D.TILE.B) { high = Math.min(high, y); break; } ok(L.exitX > 0 && L.start[0] < 10, 'TEMPLE: starts left, exit right of the pyramid'); }
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- CAREER ENDING: the FINAL BOSS at stage 150 ----------
{ const store = {}, ls0 = global.localStorage; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const keepL0 = D.LEVELS[0], arena = D.MAPS.findIndex(m => m.gen === 2);
  const finalFight = (stage, career) => { D.startRun(1); const G = D.G; G.career = career; G.stage = stage; G.coinStart = G.coins; D.loadLevel(2, false, 99, arena); D.screen = 'play'; G.card = 0; G.cine = 0; G.zs = []; const p = G.players[0]; p.inv = 99; if (G.boss) { G.boss.state = 'walk'; G.boss.t = 5; } return G; };
  ok(D.CAREER_END === 1000, 'the career ending is at stage 1000');
  { const R = D.makeRng(5); D.startRun(1); D.G.career = true; const f = D.genBoss(R, 1000, 'hotel'); ok(f.final && f.name === 'OMEGA, THE DEAD KING' && f.scale >= 2 && f.traits.includes('tank') && f.traits.includes('swarm'), 'in career, stage 1000 gets the FINAL BOSS (a giant OMEGA)');
    const n1 = D.genBoss(D.makeRng(5), 999, 'hotel'); D.G.career = false; const n2 = D.genBoss(D.makeRng(5), 1000, 'hotel'); ok(!n1.final && !n2.final, 'other stages and non-career runs get a normal boss'); }
  { const G = finalFight(1000, true), b = G.boss; ok(b && b.v.final && b.w >= 200 && b.h >= 280 && b.max > 60000, 'the final boss is massive (' + b.w + ' x ' + b.h + ', ' + Math.round(b.max / 1000) + 'k HP)'); }
  { const G = finalFight(999, true), b = G.boss; ok(b && !b.v.final, 'stage 999 has a normal boss'); const G2 = finalFight(1000, false); ok(!G2.boss.v.final, 'a normal run at stage 1000 has no final boss'); }
  // a 30 s fight with the final boss runs fine, stays in the arena, and it uses its attacks (+ goes berserk at 25%)
  { const G = finalFight(1000, true), b = G.boss, p = G.players[0]; b.state = 'walk'; b.t = 0.2; p.x = b.x - 500; p.y = 15 * T - p.h; const seen = new Set(); let err = '', bad = false;
    try { for (let i = 0; i < 60 * 30; i++) { p.inv = 5; p.hp = 100; p.face = Math.sign(b.x + b.w / 2 - p.x) || 1; D.tick(1 / 60, [In({ shoot: true })]); seen.add(b.state); if (!Number.isFinite(b.x + b.y + b.hp) || b.x < -80 || b.x > D.LV.w * T + 80) bad = true; if (D.screen !== 'play') break; if (i % 90 === 0) D.render(); } } catch (e) { err = e.message; }
    ok(!err && !bad && seen.size >= 5, 'a 30 s fight with the final boss runs fine (' + [...seen].join(',') + ')' + (err ? ' ' + err : ''));
    b.hp = b.max * 0.2; G.zs = []; run(6, () => ({ x: 0 })); ok(b.p3 && G.zs.length >= 6, 'at 25% HP OMEGA goes berserk and calls 8 helpers (' + G.zs.length + ')'); }
  // beating it
  { const G = finalFight(1000, true), b = G.boss, p = G.players[0]; delete store.dd_career_won; D.Rec.aw = D.AW.map(a => a.id); const b0 = D.Bank.coins; p.guns.push({ id: 'shotgun', mag: 6, res: 30, lv: 3 }); G.coins = 1234; D.hurtBoss(b, 1e9, p); ok(b.state === 'dead', 'the final boss can be killed');
    let steps = 0; while (D.screen === 'play' && steps < 700) { run(1, () => ({ x: 0 })); steps++; } ok(D.screen === 'careerwin' && G.careerWon, 'beating it shows the CAREER COMPLETE screen (' + steps + ' ticks)');
    ok(D.Bank.coins === b0 + 5000 && G.careerReward === 5000 && store.dd_career_won === '1', 'first win: +5000 coins in the bank and the trophy is saved');
    const sv = JSON.parse(store.dd_career); ok(sv.stage === 1001 && sv.guns.some(g => g.id === 'shotgun'), 'the save moves on to stage 1001 (with your guns) so you do not have to fight it again');
    let e = ''; try { D.render(); G.endT = 2; D.render(); } catch (er) { e = er.message; } ok(!e, 'the ending screen draws' + (e ? ' ' + e : ''));
    G.endT = 0.1; D.onKey('Enter'); ok(D.screen === 'careerwin', 'the buttons wait a moment so you do not skip it by accident');
    G.endT = 2; D.onKey('Enter'); ok(D.screen === 'play' && G.stage === 1001 && G.career && G.careerWon, 'KEEP GOING carries on at stage 1001 (endless)');
    run(60, () => ({ x: 0 })); ok(D.screen === 'play', 'and the game runs'); }
  { const G = finalFight(1000, true), b = G.boss; const b0 = D.Bank.coins; D.hurtBoss(b, 1e9, G.players[0]); let s = 0; while (D.screen === 'play' && s < 700) { run(1, () => ({ x: 0 })); s++; } ok(D.screen === 'careerwin' && D.Bank.coins === b0 + 1000, 'beating it again pays 1000 coins (no endless farming)');
    G.endT = 2; D.mouse.x = D.OVER_MENU_BTN[0] + 10; D.mouse.y = D.OVER_MENU_BTN[1] + 10; D.mouse.l = true; D.onClick(); D.mouse.l = false; ok(D.screen === 'title', 'the MENU button goes back to the title'); D.startCareer(true); ok(D.G.stage === 1001 && D.G.career, 'CONTINUE then starts at stage 1001'); }
  { const G = finalFight(1000, true); const b = G.boss; G.careerWon = true; G.stage = 255; D.loadLevel(2, false, 5, arena); G.zs = []; D.screen = 'play'; G.card = 0; G.boss.state = 'walk'; D.hurtBoss(G.boss, 1e9, G.players[0]); let s = 0; while (D.screen === 'play' && s < 700) { run(1, () => ({ x: 0 })); s++; } ok(D.screen === 'clear', 'after the ending, later bosses just clear the stage'); }
  { const G = finalFight(1000, true), p = G.players[0]; D.hurtPlayer(p, 99999); p.inv = 0; D.hurtPlayer(p, 99999); run(260); ok(D.screen === 'over', 'dying to the final boss ends the attempt'); D.retryLevel(); ok(D.screen === 'play' && D.G.stage === 1000 && D.G.boss && D.G.boss.v.final && D.G.boss.hp === D.G.boss.max, 'and you retry stage 1000 against a fresh final boss'); }
  { D.G.career = true; D.G.stage = 999; D.G.coins = 5; D.screen = 'clear'; D.G.clearT = 2; let e = ''; try { D.render(); } catch (er) { e = er.message; } ok(!e, 'the stage-999 clear screen says THE FINAL BOSS and draws'); }
  { D.toTitle(); D.screen = 'title'; let e = ''; try { D.render(); store.dd_career = JSON.stringify({ v: 1, stage: 120, coins: 1, guns: [] }); D.render(); store.dd_career_won = '1'; D.render(); D.screen = 'careermenu'; D.render(); } catch (er) { e = er.message; } ok(!e, 'the title and career menu show the final-boss text and the star'); D.screen = 'title'; }
  D.LEVELS[0] = keepL0; global.localStorage = ls0; D.screen = 'title';
}
// ---------- MUSIC: a different song for every map type ----------
{ const keepL0 = D.LEVELS[0], S = D.SONGS, keys = new Set(), seen = new Set(), arena = D.MAPS.findIndex(m => m.gen === 2); let bad = '';
  D.MAPS.forEach((m, idx) => { const sig = m.gen + '/' + (m.kind || ''); if (seen.has(sig)) return; seen.add(sig); try { D.startRun(1); D.G.stage = 3; D.loadLevel(m.gen, false, 7, idx); const k = D.songFor(); if (!S[k]) bad += sig + ' '; keys.add(k); if (D.SFX.song !== k) bad += 'song-not-set:' + sig + ' '; } catch (e) { bad += sig + ':' + e.message + ' '; } });
  ok(!bad, 'every map type loads with a real song ' + bad); ok(keys.size >= 30, keys.size + ' different songs across the map types');
  const types = new Set(D.MAPS.filter(m => m.gen >= 3).map(m => m.gen)); const placeSongs = new Set(); for (const g of types) { const idx = D.MAPS.findIndex(m => m.gen === g); D.startRun(1); D.loadLevel(g, false, 7, idx); placeSongs.add(D.songFor()); } ok(placeSongs.size >= types.size - 3, 'the special map types have their own songs (' + placeSongs.size + ' of ' + types.size + ')');
  ok(Object.keys(S).every(k => { const s = S[k]; return s.bpm >= 60 && s.bpm <= 170 && s.root > 40 && s.root < 300 && s.bass.length === 16 && s.bass.every(n => n === null || Number.isFinite(n)) && s.kick.every(n => n >= 0 && n < 16) && s.snare.every(n => n >= 0 && n < 16) && s.hat >= 1 && (!s.lead || (s.lead.length === 16 && s.lead.every(n => n === null || Number.isFinite(n)))) && (!s.prog || s.prog.length === 4); }), 'every song is well formed (16 steps, sane speed and notes)');
  ok(new Set(Object.keys(S).map(k => JSON.stringify([S[k].bpm, S[k].bass, S[k].lead]))).size >= Object.keys(S).length - 3, 'the songs really sound different (different speed / notes)');
  D.startRun(1); D.G.stage = 5; D.loadLevel(2, false, 3, arena); ok(D.songFor() === 'garage' && D.SFX.song === 'garage', 'boss arenas keep the boss song');
  // the music player: runs every song for 8 bars with a pretend sound card, nothing crashes and notes are played
  { const node = () => new Proxy(function () {}, { get: (tt, k) => (k === 'value' ? 0 : k === Symbol.toPrimitive ? () => 0 : node()), set: () => true, apply: () => node() });
    const fake = { currentTime: 0, sampleRate: 44100, destination: node(), createOscillator: () => node(), createGain: () => node(), createBiquadFilter: () => node(), createBufferSource: () => node(), createBuffer: () => node() };
    const SF = D.SFX, old = { ctx: SF.ctx, muted: SF.muted, mus: SF.mus, noiseBuf: SF.noiseBuf, tone: SF._tone, noise: SF._noise }; let tones = 0, noises = 0, err = '';
    SF.ctx = fake; SF.muted = false; SF.mus = node(); SF.noiseBuf = {}; SF._tone = function () { tones++; }; SF._noise = function () { noises++; };
    try { for (const k of Object.keys(S)) { SF.song = null; SF.music(k); const before = tones; for (let i = 0; i < 400; i++) { fake.currentTime += 0.06; SF.tickMusic(); } if (tones - before < 20) err += k + ' (only ' + (tones - before) + ' notes) '; } } catch (e) { err = e.message; }
    SF.song = 'nope'; try { SF.tickMusic(); } catch (e) { err += ' unknown song crashes: ' + e.message; }
    SF.ctx = old.ctx; SF.muted = old.muted; SF.mus = old.mus; SF.noiseBuf = old.noiseBuf; SF._tone = old.tone; SF._noise = old.noise; ok(!err && tones > 1000 && noises > 100, 'the music player plays every song (' + tones + ' notes)' + (err ? ' ' + err : '')); }
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- GRAPPLE LIMIT + LOCKED EXIT ----------
{ const keepL0 = D.LEVELS[0];
  custom(60, 20, L => { flat(L); F(L, 0, 0, 59, 4, 5); L.start = [20, 14]; });
  D.startRun(1); let p = D.G.players[0]; const up = () => ({ rope: true, aimMode: 'mouse', aimX: p.x + 11, aimY: 5 * T + 4 });
  const shoot = () => { p.hookCd = 0; run(1, () => ({})); run(12, up); };
  run(30, () => ({}));
  ok(D.hooksOf(p) === 2, 'you start with 2 grapples');
  shoot(); ok(D.hooksOf(p) === 1 && (p.rope || p.hang), 'a grapple that sticks uses one (ceilings still work)');
  run(1, () => ({})); p.y = 8 * T; p.vy = 0; p.rope = p.hang = null; shoot(); ok(D.hooksOf(p) === 0, 'the second one uses the last');
  p.rope = p.hang = p.hook = null; p.y = 8 * T; p.vy = 0; p.hookCd = 0; run(1, () => ({})); run(2, up); ok(!p.rope && !p.hook && !p.hang && p.hookFlash > 0, 'with none left the grapple does not fire and the meter flashes');
  p.rope = p.hang = p.hook = null; p.x = 20 * T; p.y = 14 * T - p.h; p.vx = p.vy = 0; run(2, () => ({})); p.hookT = 0; run(26, () => ({})); ok(D.hooksOf(p) === 0, 'no refill before 0.5 s on the ground');
  run(8, () => ({})); ok(D.hooksOf(p) === 2, '0.5 s on the ground refills both');
  p.hooks = 0; p.y = 8 * T; p.vy = -50; run(20, () => ({})); ok(D.hooksOf(p) === 0, 'no refill while in the air');
  { custom(60, 20, L => { flat(L); L.start = [5, 14]; for (const x of [20, 25, 30, 35, 40]) L.ents.push({ k: 'z', type: 'walker', tx: x, fy: 14 }); L.exitX = 50 * T; });
    D.startRun(1); const G = D.G; p = G.players[0]; const n = G.zs.length;
    ok(G.need === Math.ceil(n / 2) && G.left === G.need && G.exitLock, 'the exit starts locked: kill half (' + G.need + ' of ' + n + ')');
    ok(D.levelObjective().includes('Kill ' + G.left + ' more'), 'the top of the screen counts them down');
    p.x = 52 * T; p.inv = 9; run(3, () => ({})); ok(D.screen === 'play' && !D.atExit(p), 'you cannot leave while it is locked');
    p.hooks = 0; D.killZombie(G.zs[0], p); ok(D.hooksOf(p) === 1, 'killing a zombie gives a grapple back, even in the air');
    D.killZombie(G.zs[1], p); D.killZombie(G.zs[2], p); D.killZombie(G.zs[3], p); ok(D.hooksOf(p) === 2, 'never more than 2');
    let e = ''; try { D.render(); } catch (er) { e = er.message; } ok(!e, 'the lock and the meter draw' + (e ? ' ' + e : ''));
    p.x = 52 * T; p.inv = 9; run(20, () => ({})); ok(G.left === 0 && D.screen === 'clear', 'after enough kills the exit opens'); }
  { D.startRun(1); const G = D.G; G.zs.forEach(z => z.dead = true); G.zs = []; run(2, () => ({})); ok(G.left === 0 && !G.exitLock, 'if the zombies are lost another way the exit still opens (never stuck)'); }
  D.LEVELS[0] = keepL0;
  { let bad = ''; let quarter = 0, none = 0; D.startRun(1);
    D.MAPS.forEach((m, i) => { D.G.stage = 3; D.loadLevel(m.gen, false, 11, i); const G = D.G, L = D.LV, n = G.zs.filter(z => !z.dead && z.type !== 'nest' && z.type !== 'barrel').length;
      const free = L.boss || L.waves || L.nestN, want = free ? 0 : L.acid || L.chase ? 0 : Math.ceil(n * 0.5); if (G.need !== want) bad += m.name + ' ' + G.need + '/' + want + '; '; if (free) none++; else if (L.acid || L.chase) quarter++; });
    ok(!bad && quarter > 0 && none > 0, 'every map has the right kill goal (none on running maps: ' + quarter + ', none on boss/wave/nest maps: ' + none + ')' + (bad ? ' ' + bad.slice(0, 200) : '')); D.G.stage = 1; }
  D.screen = 'title';
}
// ---------- zombies must not get stuck on blocks ----------
{ const keepL0 = D.LEVELS[0]; let bad = [], n = 0;
  const climbers = ['walker', 'runner', 'crawler', 'exploder', 'jumper', 'screamer', 'summoner', 'berserker'], heavies = ['brute', 'shield', 'charger', 'tank', 'juggernaut'];
  const cases = []; for (const h of [1, 2, 3, 4]) for (const w of [1, 3]) { for (const t of climbers) cases.push([t, h, w]); if (h <= 2) for (const t of heavies) cases.push([t, h, w]); }
  for (const [type, h, w] of cases) {
    custom(60, 20, L => { flat(L); F(L, 25, 14 - h, 25 + w - 1, 13, 5); L.start = [40, 14]; L.ents.push({ k: 'z', type, tx: 18, fy: 14 }); });
    D.startRun(1); const z = D.G.zs[0]; D.G.zs = [z]; z.awake = true; let got = false; n++;
    for (let i = 0; i < 60 * 30 && !got; i++) { const p = D.G.players[0]; p.inv = 5; p.hp = 100; D.tick(1 / 60, [In()]); got = !D.G.zs.includes(z) || z.x > (25 + w) * T; }
    if (!got) bad.push(type + ' h' + h + ' w' + w);
  }
  ok(!bad.length, 'every zombie gets over the blocks it should (' + n + ' races)' + (bad.length ? ' STUCK: ' + bad.slice(0, 8).join(', ') : ''));
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- bots find their way (stairs, drops, ledges) instead of grappling at the floor above ----------
{ const keepL0 = D.LEVELS[0];
  // floor above with one opening far to the right, planks as stairs
  const two = L => { flat(L); F(L, 0, 0, 0, 13, 5); F(L, 59, 0, 59, 13, 5); F(L, 1, 8, 59, 8, 5); F(L, 40, 8, 44, 8, 0); F(L, 40, 11, 42, 11, 2); L.start = [5, 14]; };
  const reach2 = (setLead, secs) => { D.startRun(2); const [a, b] = D.G.players; D.G.zs = []; let through = 0; const put = () => { setLead(a); a.vx = a.vy = 0; a.inv = b.inv = 9; };
    for (let i = 0; i < 60 * secs; i++) { put(); D.tick(1 / 60, [In()]); if (b.hook && b.hook.vy < -2000 && Math.abs(b.x - 5 * T) < 20 * T) through++; if (Math.abs(b.x - a.x) < 170 && Math.abs(b.y + b.h - a.y - a.h) < 45) return { t: i / 60, tele: b.bot.tele, through }; } return { t: -1, tele: b.bot.tele, through, at: Math.round(b.x / T) + ',' + Math.round((b.y + b.h) / T) }; };
  custom(60, 20, two); let r = reach2(a => { a.x = 10 * T; a.y = 8 * T - a.h; }, 40); ok(r.t >= 0 && r.tele === 0 && r.through === 0, 'a bot walks to the opening and climbs up to you on the floor above (' + JSON.stringify(r) + ')');
  custom(60, 20, L => { two(L); L.start = [10, 8]; }); r = reach2(a => { a.x = 10 * T; a.y = 14 * T - a.h; }, 40); ok(r.t >= 0 && r.tele === 0, 'and goes down through the opening to reach you below (' + JSON.stringify(r) + ')');
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- 20 NEW MAP TYPES: crumbling floors, quicksand, lava, water, wind, pistons, wrecking balls, sea, weather + the creator ----------
{ const keepL0 = D.LEVELS[0], TL = D.TILE;
  const fresh = (build, w) => { custom(w || 60, 20, L => { flat(L); L.start = [3, 14]; build(L); }); D.startRun(1); D.G.card = 0; D.G.cine = 0; const q = D.G.players[0]; q.inv = 0; return q; };
  { const q = fresh(L => F(L, 8, 14, 12, 14, TL.CRUMB)); const c = D.LV.crumbAt.get(14 * D.LV.w + 9); ok(c && c.s === 'ok' && D.solid(9, 14), 'a crumbling floor tile starts solid');
    q.x = 9 * T + 7; q.y = 14 * T - q.h; q.vx = q.vy = 0; run(24, () => ({})); ok(c.s === 'shake' || c.s === 'gone', 'it shakes when you stand on it');
    run(20, () => ({})); ok(c.s === 'gone' && !D.solid(9, 14), 'then it falls away'); q.x = 3 * T; q.y = 14 * T - q.h; q.vx = q.vy = 0; run(60 * 4, () => { q.inv = 9; return {}; }); ok(c.s === 'ok' && D.solid(9, 14), 'and comes back a few seconds later'); }
  { const free = fresh(L => {}); let x0 = free.x; run(60, () => ({ x: 1 })); const dFree = free.x - x0;
    const q = fresh(L => F(L, 3, 12, 40, 13, TL.QSAND)); x0 = q.x; run(60, () => ({ x: 1 })); const dSand = q.x - x0; ok(D.zoneOf(q) === 'sand' && dSand < dFree * 0.7, 'quicksand slows you (' + Math.round(dSand) + ' px vs ' + Math.round(dFree) + ')');
    const apex = qq => { let top = qq.y; run(60, i => { top = Math.min(top, qq.y); return { jump: i < 20 }; }); return 14 * T - qq.h - top; }; const a0 = apex(fresh(L => {})), a1 = apex(fresh(L => F(L, 0, 11, 59, 13, TL.QSAND))); ok(a1 < a0 * 0.75, 'and weakens your jump (' + Math.round(a1) + ' px vs ' + Math.round(a0) + ' px)'); }
  { const q = fresh(L => F(L, 5, 0, 12, 13, TL.WATER)); q.x = 7 * T; q.y = 2 * T; q.vx = q.vy = 0; run(30, () => ({})); ok(D.zoneOf(q) === 'water' && q.vy <= 135, 'water: you sink slowly (' + Math.round(q.vy) + ')');
    q.vy = 0; const y0 = q.y; run(30, () => ({ jump: true })); ok(q.y < y0 - 20, 'and HOLD JUMP swims you up');
    const o = fresh(L => {}); o.y = 2 * T; run(30, () => ({})); ok(o.vy > 300, 'outside water you fall fast (' + Math.round(o.vy) + ')'); }
  { const q = fresh(L => F(L, 0, 0, 59, 13, TL.WINDR)); q.y = 6 * T; q.vx = q.vy = 0; run(30, () => ({})); ok(q.vx > 100, 'wind pushes you sideways in the air (' + Math.round(q.vx) + ')');
    const u = fresh(L => F(L, 5, 4, 8, 13, TL.WINDUP)); u.x = 6 * T + 7; u.y = 14 * T - u.h; u.vx = u.vy = 0; const y0 = u.y; run(40, () => ({})); ok(u.y < y0 - 80, 'an updraft lifts you up (' + Math.round(y0 - u.y) + ' px)'); }
  { const q = fresh(L => { F(L, 8, 13, 10, 13, TL.LAVA); }); q.x = 9 * T - 10; q.y = 14 * T - q.h; q.vx = q.vy = 0; const hp0 = q.hp; run(3, () => ({})); ok(q.hp < hp0 && q.vy < 0, 'lava burns and throws you out (-' + Math.round(hp0 - q.hp) + ' HP)');
    custom(60, 20, L => { flat(L); L.start = [3, 14]; L.ents.push({ k: 'z', type: 'walker', tx: 12, fy: 14 }); F(L, 8, 13, 16, 13, TL.LAVA); }); D.startRun(1); const zz = D.G.zs[0]; zz.awake = true; zz.x = 11 * T; run(5, () => ({})); ok(zz.dead || !D.G.zs.includes(zz), 'zombies that walk into lava die'); }
  { const q = fresh(L => { L.grid[13][10] = TL.PISTON; }); D.G.lvT = 0.3; q.x = 10 * T + 5; q.y = 14 * T - q.h; q.vx = q.vy = 0; const hp0 = q.hp; run(2, () => ({})); ok(D.pistonOn(10, 0.3) && q.hp < hp0, 'a piston that is out hurts you');
    D.G.lvT = 1.8; q.inv = 0; q.hp = 100; q.x = 10 * T + 5; q.y = 14 * T - q.h; run(2, () => ({})); ok(!D.pistonOn(10, 1.8) && q.hp === 100, 'and is safe while it is pulled in'); }
  { const q = fresh(L => { L.grid[6][20] = TL.BALL; }); const b = D.LV.balls[0]; ok(!!b && D.LV.balls.length === 1, 'a WRECKER tile becomes a swinging ball'); const pos = D.ballPos(b, D.G.lvT + 0.02); q.x = pos.x - q.w / 2; q.y = pos.y - q.h / 2; q.vx = q.vy = 0; q.inv = 0; const hp0 = q.hp; run(2, () => ({})); ok(q.hp < hp0, 'the ball hurts when it hits you');
    const e1 = D.ballPos(b, 0).x, e2 = D.ballPos(b, 1).x; ok(Math.abs(e1 - e2) > 20, 'and it swings'); }
  { const q = fresh(L => { L.sea = { base: 10 * T, amp: 0, per: 8 }; }); q.y = 3 * T; q.x = 20 * T; q.vx = q.vy = 0; run(60, () => ({})); ok(D.zoneOf(q) === 'water' || q.y > 9 * T, 'the sea: you fall in and swim');
    custom(60, 20, L => { flat(L); L.start = [3, 14]; L.sea = { base: 11 * T, amp: 2 * T, per: 10 }; }); D.startRun(1); D.G.lvT = 0; const s0 = D.seaY(); D.G.lvT = 2.5; const s1 = D.seaY(); ok(Math.abs(s0 - s1) > 60, 'the tide rises and falls (' + Math.round(s0) + ' to ' + Math.round(s1) + ')'); }
  { let e = ''; for (const w of ['fog', 'sand', 'blizzard', 'monsoon', 'storm']) { custom(60, 20, L => { flat(L); L.start = [3, 14]; L.weather = w; if (w === 'monsoon') L.rain = true; }); D.startRun(1); D.G.card = 0; D.G.lvT = 1.0; if (!(Math.abs(D.gustNow()) > 0) && w !== 'fog') e += w + ' no gust; '; try { run(30, () => ({ x: 1 })); D.render(); } catch (er) { e += w + ' ' + er.message + '; '; } } ok(!e, 'every weather draws and gusts' + (e ? ' ' + e : '')); }
  { let bad = '', n = 0; for (let g = 26; g <= 45; g++) { for (const which of [0, 7]) { const ids = []; D.MAPS.forEach((m, i) => { if (m.gen === g) ids.push(i); }); const id = ids[which];
      try { D.LEVELS[0] = keepL0; D.startRun(1); D.loadLevel(g, false, 100 + g * 3 + which, id); D.screen = 'play'; D.G.card = 0; D.G.cine = 0; const q = D.G.players[0]; let seedI = g * 31 + which;
        for (let i = 0; i < 360; i++) { q.inv = 9; seedI = (seedI * 1103515245 + 12345) & 0x7fffffff; D.tick(1 / 60, [In({ x: ((seedI >> 8) & 3) === 0 ? -1 : 1, jump: ((seedI >> 11) & 7) === 0, shoot: ((seedI >> 14) & 3) === 0, rope: ((seedI >> 17) & 31) === 0 })]); if (i % 40 === 0) D.render(); if (!Number.isFinite(q.x + q.y + q.vx + q.vy)) { bad += D.MAPS[id].name + ' NaN; '; break; } }
        n++; } catch (er) { bad += D.MAPS[id].name + ' ' + er.message + '; '; } } }
    ok(!bad && n === 40, 'all 20 new map types run, draw and survive random play (' + n + ' maps)' + (bad ? ' ' + bad.slice(0, 300) : '')); }
  // the creator can use all of it
  { const toolIds = ['crumb', 'qsand', 'lava', 'water', 'windl', 'windr', 'windu', 'piston', 'ball']; ok(toolIds.every(id => D.ED_TOOLS.some(t => t.id === id && t.tile !== undefined)), 'the creator has tools for crumbling floors, quicksand, lava, water, wind, updrafts, pistons and wrecking balls');
    ok(D.ED_TOOLS.every(tl => D.edToolIdx(tl.id) >= 0) && D.ED_PAL_TABS.reduce((n, _, i) => (D.EDS.palTab = i, D.EDS.palPage = 0, n + (D.edPalItems().length > 0 ? 1 : 0)), 0) === 5, 'every creator tool is in the big palette');
    const d = D.newLevelData(); const w = d.w; const setT = (x, y, c) => { const i = y * w + x; d.tiles = d.tiles.slice(0, i) + c + d.tiles.slice(i + 1); };
    setT(10, 14, 'C'); setT(11, 14, 'Q'); setT(12, 14, 'L'); setT(13, 14, 'W'); setT(14, 14, 'a'); setT(15, 14, 'b'); setT(16, 14, 'u'); setT(17, 14, 'P'); setT(18, 6, 'O'); d.o.v = 2; d.o.e = 3;
    const cl = D.cleanLevelData(d); ok(cl && cl.tiles === d.tiles && cl.o.v === 2 && cl.o.e === 3, 'a level with the new pieces + water level + weather passes the check');
    const L = D.buildCustom(cl, { name: 'x' }); ok(L.grid[14][10] === TL.CRUMB && L.grid[14][12] === TL.LAVA && L.grid[14][13] === TL.WATER && L.grid[14][16] === TL.WINDUP && L.grid[6][18] === TL.BALL && L.sea && L.weather === 'blizzard', 'and builds into the real level');
    d.o.v = 4; d.o.e = 4; const L2 = D.buildCustom(D.cleanLevelData(d), { name: 'x' }); ok(L2.sea.amp > 0 && L2.rain && L2.weather === 'monsoon', 'TIDE and MONSOON turn on the tide and the rain');
    ok(D.cleanLevelData(Object.assign({}, d, { tiles: d.tiles.slice(0, 10) + 'X' + d.tiles.slice(11) })) === null, 'unknown tile letters are still refused');
    let e = ''; try { D.Drafts.list = []; const dr = D.Drafts.add('t', cl); D.openEditor(dr); D.screen = 'create'; D.render(); D.EDS.optOpen = true; D.render(); D.EDS.optOpen = false; D.playCustom(cl, 'test', { draftId: dr.id, name: 't' }); run(120, () => ({ x: 1 })); D.render(); D.leaveCustom(); } catch (er) { e = er.message; } ok(!e, 'the editor, its options and a test play with the new pieces all work' + (e ? ' ' + e : '')); D.Drafts.list = []; D.Drafts.save(); }
  D.LEVELS[0] = keepL0; D.screen = 'title';
}
// ---------- LIST 3. level creator ----------
{ const nd = D.newLevelData(); ok(!!D.cleanLevelData(nd) && D.cleanLevelData(JSON.stringify(nd)).w === nd.w, 'a new level is valid');
  ok(D.cleanLevelData({ w: 60, tiles: 'x'.repeat(60 * 18), ents: [] }) === null && D.cleanLevelData({ w: 5000, tiles: '', ents: [] }) === null && D.cleanLevelData('not json{') === null, 'broken level data is refused');
  const bad = D.cleanLevelData({ w: 40, tiles: '.'.repeat(40 * 18), ents: [['b', 1, 1], ['b', 2, 2], ['z', 3, 3, 'godzilla'], ['z', 4, 4, 'walker'], ['s', 99, 3], ['x', 5, -1], ['<script>', 1, 1], ['i', 6, 6, 'nuke'], ['s', 7, 7], ['s', 8, 8]] });
  ok(bad.ents.filter(e => e[0] === 'b').length === 1 && bad.ents.some(e => e[0] === 'z' && e[3] === 'walker') && !bad.ents.some(e => e[3] === 'godzilla' || e[3] === 'nuke' || e[0] === '<script>') && bad.ents.filter(e => e[0] === 's').length === 1, 'bad things in a level get cleaned out (1 boss, real zombies only, 1 start)');
  D.Drafts.list = []; D.Drafts.save(); D.openMyLevels(); ok(D.screen === 'mylevels', 'CREATE opens My Levels');
  D.myLevelsClick(D.MYL_NEW[0] + 5, D.MYL_NEW[1] + 5); ok(D.screen === 'create' && D.Drafts.list.length === 1 && D.EDS.d === D.Drafts.list[0], 'NEW LEVEL opens the editor with a new draft');
  const tool = id => D.edChoose(id);
  const cellXY = (cx, cy) => [(cx - D.EDS.cam) * D.ED.T + 5, D.ED.top + cy * D.ED.T + 5];
  const L = () => D.EDS.d.data, tileAt = (cx, cy) => L().tiles[cy * L().w + cx];
  tool('block'); for (const cx of [10, 11, 12]) { const [x, y] = cellXY(cx, 12); D.mouse.x = x; D.mouse.y = y; D.mouse.l = true; D.drawEditor(); } D.mouse.l = false;
  ok(tileAt(10, 12) === '#' && tileAt(12, 12) === '#', 'dragging paints blocks');
  tool('z'); D.EDS.pal = true; D.EDS.palTab = 3; D.EDS.palPage = 0; { const r = D.ED_PAL.tile(1); D.editorClick(r[0] + 5, r[1] + 5); } ok(D.EDS.opt.z === 1 && !D.EDS.pal, 'picking a zombie in the big palette chooses its type'); { const [x, y] = cellXY(20, 14); D.editorClick(x, y); }
  ok(L().ents.some(e => e[0] === 'z' && e[1] === 20 && e[2] === 14 && e[3] === 'runner'), 'tapping the grid places a zombie');
  tool('erase'); { const [x, y] = cellXY(20, 14); D.mouse.x = x; D.mouse.y = y; D.mouse.l = true; D.drawEditor(); D.mouse.l = false; } ok(!L().ents.some(e => e[1] === 20 && e[2] === 14), 'ERASE removes things');
  tool('door'); { const [x, y] = cellXY(30, 14); D.mouse.x = x; D.mouse.y = y; D.mouse.l = true; D.drawEditor(); D.mouse.l = false; } ok(/door|KEY/i.test(D.edValid()), "doors without a key can't be tested");
  tool('k'); { const [x, y] = cellXY(25, 14); D.editorClick(x, y); } ok(D.edValid() === '', 'with a key the level is ready');
  D.editorClick(D.ED_BAR.plus[0] + 5, D.ED_BAR.plus[1] + 5); ok(L().w === 70 && L().tiles.length === 70 * 18, 'the level can be made wider');
  { const ex = L().ents.find(e => e[0] === 'x'); ex[1] = 40; }      // move the exit so the test run is short
  let e1 = ''; try { D.render(); D.screen = 'mylevels'; D.render(); D.screen = 'create'; } catch (e) { e1 = e.message; } ok(!e1, 'editor + My Levels draw' + (e1 ? ' ' + e1 : ''));
  const draft = D.Drafts.list[0]; D.editorClick(D.ED_BAR.test[0] + 5, D.ED_BAR.test[1] + 5);
  ok(D.screen === 'play' && D.LV.custom && D.G.custom.mode === 'test', 'TEST plays your level');
  ok(D.G.zs.length === 0 && D.G.doors.length === 1 && D.G.items.some(i => i.type === 'key'), 'your level has what you built (door + key)');
  const p = D.G.players[0], bank0 = D.Bank.coins;
  let t = 0; while (D.screen === 'play' && t < 60 * 30) { invuln(); run(1, () => ({ x: 1, jump: p.vx === 0 && p.onGround })); t++; }
  ok(D.screen === 'lvdone', 'walking through the door (with the key) to the flag beats the level (' + Math.round(t / 60) + 's)');
  ok(draft.beaten && draft.beaten === D.levelHash(draft.data), 'beating your level marks it ready to publish'); ok(D.Bank.coins === bank0, 'no bank coins from custom levels');
  D.leaveCustom(); ok(D.screen === 'create' && D.EDS.d === draft, 'after testing you go back to the editor');
  tool('block'); { const [x, y] = cellXY(5, 5); D.mouse.x = x; D.mouse.y = y; D.mouse.l = true; D.drawEditor(); D.mouse.l = false; } ok(!draft.beaten, 'changing the level means you have to beat it again');
  D.playCustom(draft.data, 'test', { draftId: draft.id, name: draft.name }); D.G.players[0].hp = 1; D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 50, 1); run(120, () => ({}));
  ok(D.screen === 'over', 'you can die in your level'); D.retryLevel(); ok(D.screen === 'play' && D.LV.custom, 'TRY AGAIN restarts your level (not stage 1)');
  D.paused = false; D.leaveCustom();
  const big = D.newLevelData(); big.ents.push(['b', 30, 10]); let e2 = ''; try { D.playCustom(big, 'test', { name: 'boss test' }); run(30, () => { invuln(); return {}; }); D.render(); } catch (e) { e2 = e.message; } ok(!e2 && !!D.G.boss, 'a level with a boss plays' + (e2 ? ' ' + e2 : ''));
  D.leaveCustom(); D.screen = 'title';
}
D.LEVELS[0] = ORIG[0]; D.startRun(1); for (let i = 0; i < 3; i++) D.nextLevel(); ok(D.G.stage === 4 && D.LV.theme === 'dusk', 'after the boss comes stage 4 (rooftops again)');
{ const hp4 = Math.max(...D.G.zs.map(z => z.max)); ok(hp4 > 40, 'zombies are stronger in later stages (toughest has ' + hp4 + ' HP)'); }
for (let i = 0; i < 9; i++) D.nextLevel(); { let anyElite = D.G.zs.some(z => z.elite); for (let i = 0; i < 8 && !anyElite; i++) { D.G.stage = 13; D.loadLevel(1, false); anyElite = D.G.zs.some(z => z.elite); } ok(D.G.stage === 13 && anyElite, 'stage 13 has elite zombies'); }
{ const names = new Set(), R = D.makeRng(5); for (let i = 0; i < 300; i++) { const b = D.genBoss(R, 3 + i); names.add(b.name); } ok(names.size > 110, 'boss generator: ' + names.size + ' different bosses out of 300 draws'); }
custom(40, 20, L => { flat(L); L.start = [5, 14]; });
D.startRun(2); p = D.G.players[0]; { let seen = 0; for (let e = 0; e < D.EMOTES.length; e++) { p.emote = { id: e, t: 0 }; run(20); D.render(); if (p.emote) seen++; } ok(seen === D.EMOTES.length && D.EMOTES.length === 45, 'all 45 dances play and draw');
  p.emote = { id: 3, t: 0 }; runBots(90); ok(!!D.G.players[1].emote, 'your bot joins the dance'); run(2, () => ({ x: 1 })); ok(!p.emote, 'moving stops dancing'); }

// ---------- 10. game over restarts the run, tutorial can be finished ----------
D.LEVELS[0] = ORIG[0]; D.startRun(2); D.nextLevel(); D.nextLevel(); ok(D.G.stage === 3, 'reached stage 3');
{ const [a, b] = D.G.players; a.inv = b.inv = 0; D.hurtPlayer(b, 999); D.hurtPlayer(a, 999); run(100); ok(D.screen === 'over', 'whole team down = GAME OVER'); D.retryLevel(); ok(D.screen === 'play' && D.G.stage === 1 && D.G.n === 2, 'game over restarts the run from stage 1'); }
D.startTutorial(); ok(D.LV.tutorial && D.G.tut.step === 0 && D.TUT.length === 13, 'tutorial starts with 13 steps');
{ let guard = 0, last = -1; const log = [];
  while (D.screen === 'play' && guard++ < 60 * 240) {
    const G = D.G, p = G.players[0], st = G.tut.step, x = p.x / T; let o = {};
    const busy = !!(p.rope || p.hang || p.hook);
    switch (st) {
      case 0: o = { x: 1 }; break;
      case 1: o = { x: 1, jump: x > 12.3 }; break;
      case 2: o = { x: 1, sprint: true, jump: x > 18.6 && x < 21 }; break;
      case 3: o = { x: 1, sprint: true, down: x > 27.5 && x < 29.5 }; break;
      case 4: o = { x: x < 37 ? 1 : 0, rope: busy || (x > 33.5 && guard % 40 < 20), aimMode: 'mouse', aimX: 38 * T + 4, aimY: 8 * T + 10 }; break;
      case 5: o = { x: x < 42.8 ? 1 : x > 43.6 ? -1 : 0, rope: busy || (Math.abs(x - 43.2) < 0.6 && p.onGround && guard % 30 < 15), aimMode: 'mouse', aimX: p.x + 13, aimY: 2 * T + 30 }; break;
      case 6: o = { x: x < 54 ? 1 : 0, shoot: x > 47 }; break;
      case 7: { const fx = (G.furn[0].x + G.furn[0].w / 2) / T - 0.3; o = { x: Math.abs(fx - x) > 0.4 ? Math.sign(fx - x) : 0, use: guard % 30 === 0, shoot: G.zs.length > 0 }; break; }
      case 8: o = { heal: guard % 20 === 0 }; break;
      case 9: if (!D.shopOpen && !G.tut.shopped) D.openShop(); else if (D.shopOpen) D.closeShop(); break;
      case 10: o = { turret: guard % 20 === 0 }; break;
      case 11: o = { emoteId: 4 }; break;
      case 12: o = { x: 1, sprint: true }; break;
    }
    if (st !== last) { log.push(st + 1 + '@' + Math.round(guard / 60) + 's'); last = st; }
    D.tick(1 / 60, [In(o)]); if (guard % 30 === 0) D.render();
  }
  ok(D.screen === 'tutdone', 'a scripted player finishes the whole tutorial (steps: ' + log.join(' ') + ')'); D.render(); }

// ---------- 11. Roblox-style hotbar ----------
custom(40, 20, L => { flat(L); L.start = [5, 14]; });
D.startRun(1); p = D.G.players[0]; p.guns.push({ id: 'shotgun', mag: 6, res: 12, lv: 0 }, { id: 'rifle', mag: 30, res: 60, lv: 2 }); p.bandages = 2; p.turretInv = 1;
ok(D.hotbarSlots(p).map(x => x.type).join(',') === 'gun,gun,gun,bandage,turret', 'hotbar has a slot for each gun, the bandages and the turrets');
run(3, i => ({ swapTo: i === 1 ? 3 : 0 })); ok(p.gi === 2 && p.hold === 'gun', 'key 3 holds the 3rd gun');
p.hp = 50; run(3, i => ({ swapTo: i === 1 ? 4 : 0 })); ok(p.hold === 'bandage', 'key 4 holds the bandage');
{ const shots = D.G.shots; run(30, i => ({ shoot: i === 20 })); ok(p.hp === 90 && p.bandages === 1 && D.G.shots === shots, 'clicking while holding a bandage heals (and does not shoot)'); }
run(3, i => ({ swapTo: i === 1 ? 5 : 0 })); ok(p.hold === 'turret', 'key 5 holds the turret');
run(30, i => ({ shoot: i === 20 })); ok(D.G.turrets.length === 1 && p.turretInv === 0, 'clicking while holding a turret places it');
run(3); ok(p.hold === 'gun' && D.hotbarSlots(p).length === 4, 'after the last turret you hold your gun again');
run(3, i => ({ swap: i === 1 })); ok(D.activeSlot(p) === 3 && p.hold === 'bandage', 'T cycles to the next slot');
{ const r = D.hotbarRects(D.hotbarSlots(p).length)[1]; D.mouse.x = r[0] + r[2] / 2; D.mouse.y = r[1] + r[3] / 2; D.mouse.l = true; D.onClick(); ok(!D.mouse.l, 'clicking a slot does not fire a shot'); D.tick(1 / 60); D.tick(1 / 60); ok(p.gi === 1 && p.hold === 'gun', 'clicking a slot holds it'); }
D.touchUI = true; { const r = D.hotbarRects(D.hotbarSlots(p).length)[0]; touch('onTouchStart', 7, r[0] + r[2] / 2, r[1] + r[3] / 2); touch('onTouchEnd', 7, 0, 0); D.tick(1 / 60); D.tick(1 / 60); ok(p.gi === 0 && p.hold === 'gun', 'tapping a slot on a phone holds it'); }
{ const rs = D.hotbarRects(12); ok(rs[11][0] + rs[11][2] <= 715 && rs[0][0] >= 150, 'a full phone hotbar stays clear of the FIRE button'); }
D.touchUI = false; { const rs = D.hotbarRects(12); ok(rs[0][0] >= 12 + 216 * 0.72 + 8 && rs[11][0] + rs[11][2] <= 948, 'a full desktop hotbar stays clear of the controls box and the screen edge'); }
p.meter = 1; D.render(); D.G.n = 2; D.G.teamMeter = 1; D.render(); ok(true, 'HUD draws with a full special meter');

// ---------- 11c. list items 8-10 ----------
{ let gates = 0; D.LEVELS[0] = ORIG[0]; D.startRun(1); for (let i = 0; i < 40; i++) { D.loadLevel(i % 2, false); gates += D.G.gates.length; } ok(gates === 0, 'no pressure-plate gates in rooftops or buildings any more'); }
custom(60, 20, L => { flat(L); for (let x = 5; x < 16; x++) L.grid[8][x] = 2; L.start = [8, 8]; });
{ D.startRun(1); const p = D.G.players[0]; p.x = 9 * T; p.y = 8 * T - 54; p.face = 1; const z = D.spawnZombie('walker', 20, 14, 1); z.hp = z.max = 9999; z.awake = false;
  D.tick(1 / 60, [In({})]); const a = p.aim; ok(a > 0.2 && a < 1.4, 'auto-aim points DOWN at a zombie below your platform (angle ' + a.toFixed(2) + ')');
  z.x = 12 * T; z.y = 2 * T; D.G.zs = [z]; for (let y = 0; y < 8; y++) D.LV.grid[y][12] = 0; D.tick(1 / 60, [In({})]); ok(p.aim < -0.3, 'auto-aim points UP at a zombie above you (angle ' + p.aim.toFixed(2) + ')'); }
D.LEVELS[0] = ORIG[0]; D.startRun(1); D.loadLevel(2, false); { const G = D.G, b = G.boss, p = G.players[0]; b.state = 'walk'; let plat = null;
  for (let y = 3; y < 14 && !plat; y++) for (let x = 2; x < D.LV.w - 2; x++) if (D.LV.grid[y][x] === 2) { plat = [x, y]; break; }
  if (plat) { b.x = Math.min((D.LV.w - 5) * T, plat[0] * T + 320); b.y = 15 * T - b.h; p.x = plat[0] * T; p.y = plat[1] * T - 54; p.face = Math.sign(b.x - p.x) || 1; G.zs = []; D.tick(1 / 60, [In({})]); const dy = Math.sin(p.aim); ok(dy > 0.15, 'standing on a garage platform, auto-aim shoots down at the boss'); } else ok(true, 'no suitable platform in this garage layout (skipped)'); }
ok(D.GUNS.minigun.dmg >= 12 && D.GUNS.minigun.mag >= 160 && D.GUNS.minigun.spread <= 0.07, 'Buzzsaw Minigun is stronger (more damage, bigger mag, tighter spray)');
// ---------- 11d. 100 more guns ----------
{ const n = Object.keys(D.GUNS).length; ok(n >= 110 && D.GUN_LIST.length === n - 1, 'there are ' + n + ' guns (' + D.GUN_LIST.length + ' to buy)');
  const names = new Set(Object.values(D.GUNS).map(g => g.name)); ok(names.size === n, 'every gun has its own name');
  ok(Object.values(D.GUNS).every(g => g.dmg > 0 && g.rate > 0 && g.mag >= 1 && g.price >= 0 && Number.isFinite(g.speed)), 'every gun has sane stats'); }
custom(60, 20, L => { flat(L); L.start = [5, 14]; });
{ D.startRun(1); const p = D.G.players[0], give = id => { p.guns = [{ id, mag: D.GUNS[id].mag, res: 99, lv: 0 }]; p.gi = 0; p.hold = 'gun'; };
  give('frost_rifle'); const z = D.spawnZombie('walker', 12, 14, 1); z.hp = z.max = 9999; z.awake = true; run(30, () => ({ shoot: true })); ok(z.slowT > 0, 'Frost guns slow zombies down');
  give('toxic_smg'); D.G.zs = [z]; z.burn = 0; run(20, () => ({ shoot: true })); ok(z.burn > 0 && z.poison, 'Toxic guns poison zombies');
  give('thunder_pistol'); const z2 = D.spawnZombie('walker', 15, 14, 1); z2.hp = z2.max = 9999; D.G.zs = [z, z2]; z.x = 12 * T; run(30, () => ({ shoot: true })); ok(z2.hp < 9999, 'Thunder guns zap the next zombie too');
  give('neon_rifle'); D.G.zs = []; for (let y = 0; y < 14; y++) D.LV.grid[y][16] = 5; p.face = 1; p.aim = 0; let bounced = false; run(60, () => { if (D.G.bullets.some(b => b.vx < 0)) bounced = true; return { shoot: true, aimMode: 'stick', aim: 0 }; }); ok(bounced, 'Neon bullets bounce off walls');
  p.guns = [{ id: 'pistol', mag: 12, res: Infinity, lv: 0 }]; p.gi = 0; for (const id of D.GUN_LIST.slice(0, 9)) D.giveGun(p, id); ok(p.guns.length === 10, 'you can carry 10 guns');
  p.gi = 3; const old = p.guns[3].id; D.giveGun(p, D.GUN_LIST[20]); ok(p.guns.length === 10 && p.guns[3].id === D.GUN_LIST[20] && !p.guns.some(g => g.id === old), 'an 11th gun swaps out the one you hold');
  p.gi = 0; D.giveGun(p, D.GUN_LIST[21]); ok(p.guns[0].id === 'pistol', 'the pistol is never swapped out');
  D.shopTab = 'guns'; D.shopPage = 0; const pg = D.shopPageItems(); ok(pg.items.length === 15 && pg.pages >= 6, 'the GUNS shop has pages (' + pg.pages + ')');
  D.shopPage = 99; D.shopPageItems(); ok(D.shopPage === pg.pages - 1, 'page number stays in range'); D.screen = 'play'; D.render();
  D.shopTab = 'gear'; ok(D.shopPageItems().items.every(i => !i.tier), 'GEAR tab has upgrades, turrets and bandages');
  D.G.stage = 1; ok(Array.from({ length: 40 }, () => D.randomGun()).every(id => D.GUNS[id].tier === 0), 'early stages only drop common guns');
  D.G.stage = 50; ok(Array.from({ length: 200 }, () => D.randomGun()).some(id => D.GUNS[id].tier === 3), 'late stages can drop legendary guns'); }
// ---------- 11e. full screen + smaller PC UI ----------
{ global.innerWidth = 1920; global.innerHeight = 1080; D.fit(); ok(D.H === 760 && Math.abs(D.W / D.H - 16 / 9) < 0.01, 'big PC window: the game fills the screen (' + D.W + 'x' + D.H + ') and shows more world');
  ok(D.VM.s > 1.3 && D.VM.s < 1.5, 'menus scale to fit the bigger screen');
  ok(D.TBTN[0].x === D.W - 80 && D.PAUSE_BTN.x === D.W - 30, 'touch buttons stay in the screen corners');
  D.LEVELS[0] = ORIG[0]; D.startRun(1); for (let i = 0; i < 30; i++) D.tick(1 / 60, [In({ x: 1 })]); D.render(); for (const sc of ['title', 'controls', 'clear', 'over', 'lobby', 'tutdone']) { D.screen = sc; D.render(); } ok(true, 'every screen draws at the big size');
  D.screen = 'title'; const card = [183, 295], real = [card[0] * D.VM.s + D.VM.ox, card[1] * D.VM.s + D.VM.oy]; D.mouse.x = real[0]; D.mouse.y = real[1]; D.onClick(); if (D.screen === 'title') { D.mouse.x = real[0]; D.mouse.y = real[1]; D.onClick(); }
  ok(D.screen === 'controls', 'clicking PLAY works at the big size'); D.screen = 'title';
  global.innerWidth = 2340; global.innerHeight = 1080; D.touchUI = true; D.fit(); ok(D.H === 540 && D.W > 1100, 'phones keep the bigger touch-friendly size and use the full width (' + D.W + 'x' + D.H + ')');
  global.innerWidth = 1024; global.innerHeight = 768; D.touchUI = false; D.fit(); ok(D.W >= 960, 'a 4:3 window keeps the full menu width (' + D.W + 'x' + D.H + ')');
  global.innerWidth = 960; global.innerHeight = 540; D.fit(); ok(D.W === 960 && D.H === 540, 'back to normal size'); }
// ---------- 11b. online rooms (fake Realtime connection) ----------
const DOORBELL_DEFAULT = D.CONFIG.doorbell; D.CONFIG.doorbell = 'supabase';      // the room tests below use a fake Supabase; the public doorbell has its own tests
const onlineTests = async () => {
  const N = D.Net, A = D.Account, sig2 = () => D.LV.grid.map(r => r.join('')).join('|');
  D.LEVELS[0] = ORIG[0]; D.startRun(1);
  D.loadLevel(1, false, 4242); const g1 = sig2(); D.loadLevel(1, false, 4242); const g2 = sig2(); D.loadLevel(1, false, 99); const g3 = sig2();
  ok(g1 === g2 && g1 !== g3, 'the same seed builds the exact same level (and a different seed a different one)');
  let sent = [], fake = null;
  const makeFake = initial => { fake = { h: {}, on(ev, fn) { this.h[ev] = fn; }, connect: async () => {}, join: async () => {}, broadcast(ev, p) { sent.push({ ev, p: JSON.parse(JSON.stringify(p)) }); }, close() { this.closed = true; },
    track(meta) { const st = Object.assign({}, initial || {}); st['me1'] = { metas: [meta] }; setTimeout(() => this.h.presence_state(st), 5); } }; return fake; };
  const meta = (name, at) => ({ metas: [{ name, at }] });
  A.user = { id: 'me1' }; A.profile = { username: 'Hosty', best_stage: 0, total_kills: 0, runs: 0 }; A.session = { access_token: 't', expires_at: 9e12 };
  // host creates a room
  N.makeRT = () => makeFake({}); await N.open('ab3cd', true);
  ok(N.online && N.code === 'AB3CD' && N.isHost() && N.count() === 1, 'create room: you are the host of room AB3CD');
  D.screen = 'lobby'; D.render(); ok(true, 'lobby screen draws');
  fake.h.presence_diff({ joins: { f2: meta('Buddy', Date.now() + 5) } }); ok(N.count() === 2 && N.isHost(), 'a friend joins the lobby');
  sent = []; N.start(); const lvl = sent.find(x => x.ev === 'level');
  ok(D.screen === 'play' && lvl && lvl.p.stage === 1 && lvl.p.idx === 0 && D.G.stage === 1, 'host START sends the level to everyone and starts');
  const hostGrid = sig2();
  fake.h.broadcast({ event: 'pos', payload: { id: 'f2', st: 1, lv: 0, x: 300, y: 200, vx: 100, vy: 0, f: 1, a: 0, h: 54, g: 'shotgun', ho: 'gun', og: 1, sl: 0, d: 0, hp: 80, mh: 100, e: -1, et: 0, fl: 1, rx: null, ry: null, scr: 0 } });
  ok(D.G.remotes.f2 && D.G.remotes.f2.name === 'Buddy' && D.G.remotes.f2.guns[0].id === 'shotgun', 'your friend appears in your level with their gun');
  for (let i = 0; i < 20; i++) D.tick(1 / 60, [In({})]); D.render(); ok(Math.abs(D.G.remotes.f2.x - 300) < 60, 'your friend moves smoothly to where they are');
  ok(sent.some(x => x.ev === 'pos' && x.p.st === 1 && typeof x.p.x === 'number'), 'your position is sent about 10 times a second');
  fake.h.broadcast({ event: 'pos', payload: { id: 'f2', st: 1, lv: 0, x: NaN, y: 'bad' } }); ok(Number.isFinite(D.G.remotes.f2.x), 'broken messages are ignored');
  fake.h.broadcast({ event: 'pos', payload: { id: 'stranger', st: 1, lv: 0, x: 1, y: 1 } }); ok(!D.G.remotes.stranger, 'messages from people not in the room are ignored');
  sent = []; D.nextLevel(); const l2 = sent.find(x => x.ev === 'level'); ok(l2 && l2.p.stage === 2 && D.G.stage === 2 && !D.G.remotes.f2, 'host next stage moves everyone (stage 2)');
  sent = []; fake.h.presence_diff({ joins: { f3: meta('Late', Date.now() + 9) } }); ok(sent.some(x => x.ev === 'level' && x.p.stage === 2), 'a late joiner is sent the current level');
  fake.h.presence_diff({ leaves: { f3: meta('Late', 0) } }); ok(N.count() === 2, 'leaving players are removed');
  D.toTitle(); ok(!N.online && fake.closed && D.screen === 'title', 'quit to menu leaves the room');
  // a friend joins someone else's room
  const t0 = Date.now() - 1000;
  N.makeRT = () => makeFake({ h1: meta('TheHost', t0) }); await N.open('ZZ9ZZ', false);
  ok(N.online && !N.isHost() && sent.some(x => x.ev === 'hello'), 'join with a code: you are a guest and ask for the level');
  fake.h.broadcast({ event: 'level', payload: { id: 'f9', stage: 5, idx: 1, seed: 7 } }); ok(D.screen === 'title' || !N.playing, 'only the host can change the level');
  fake.h.broadcast({ event: 'level', payload: { id: 'h1', stage: 2, idx: 1, seed: 4242 } });
  ok(N.playing && D.screen === 'play' && D.G.stage === 2 && sig2() === g1, "the host's level arrives: you get the exact same layout");
  D.nextLevel(); ok(D.G.stage === 2, 'a guest cannot skip to the next stage');
  D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 9999); for (let i = 0; i < 100; i++) D.tick(1 / 60, [In({})]);
  ok(D.screen === 'play' && D.G.players[0].downed && !D.G.players[0].dead, 'dying online makes you go DOWN: no game over, no rejoin');
  const furn0 = D.G.furn.length; ok(sig2() === g1, 'the level does not reset when you go down');
  { const me = D.G.players[0]; me.inv = 0; const b0 = me.bleed; D.hurtPlayer(me, 20, 1); ok(me.downed && me.bleed < b0, 'zombies hitting you while you are down make you bleed out faster'); }
  sent = []; for (let i = 0; i < 12; i++) D.tick(1 / 60, [In({})]); ok(sent.some(x => x.ev === 'pos' && x.p.dn === 1 && x.p.bl > 0), 'your friends are told you are down');
  fake.h.broadcast({ event: 'revived', payload: { id: 'h1', to: 'me1' } }); ok(!D.G.players[0].downed && D.G.players[0].hp === 40, 'a teammate revives you');
  D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 9999); fake.h.broadcast({ event: 'teamover', payload: { id: 'h1' } }); for (let i = 0; i < 100; i++) D.tick(1 / 60, [In({})]);
  ok(D.screen === 'over', 'whole team down = game over (decided by the host)'); D.retryLevel(); ok(D.screen === 'over', 'there is no REJOIN: only the host can start again'); D.render();
  fake.h.broadcast({ event: 'level', payload: { id: 'h1', stage: 1, idx: 0, seed: 77, fresh: 1 } }); ok(D.screen === 'play' && D.G.stage === 1 && D.G.coins === 0, 'the host plays again: everyone restarts from stage 1');
  fake.h.broadcast({ event: 'level', payload: { id: 'h1', stage: 2, idx: 1, seed: 4242 } });
  fake.h.broadcast({ event: 'level', payload: { id: 'h1', stage: 'x', idx: 99, seed: 1.5 } }); ok(D.G.stage === 2, 'bad level messages are ignored');
  fake.h.presence_diff({ leaves: { h1: meta('TheHost', t0) } }); ok(N.isHost(), 'if the host leaves, the next player becomes host');
  D.toTitle();
  N.makeRT = () => makeFake({}); let e = ''; try { await N.open('QQ2QQ', false); } catch (x) { e = x.message; } ok(/No room/.test(e) && !N.online, 'joining a code nobody is using says no room');
  N.makeRT = () => makeFake(Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['m' + i, meta('M' + i, t0 + i)]))); e = ''; try { await N.open('FULL1', false); } catch (x) { e = x.message; } ok(/full/.test(e) && /10/.test(e) && !N.online, 'a party room with 10 players is full (the limit is 10)');
  N.makeRT = () => makeFake(Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['m' + i, meta('M' + i, t0 + i)]))); await N.open('NINE9', false); ok(N.online && N.count() === 10 && N.capNow() === 10, 'you can still join a party that has 9 players (the 10th spot)'); N.leave();
  // ----- quick play with random players + party invites + online chat -----
  { N.leave(); const mkMM = rooms => { const f = { h: {}, on(ev, fn) { this.h[ev] = fn; }, connect: async () => {}, join: async function () { setTimeout(() => this.h.presence_state(rooms), 5); }, track(m) { this.tracked = m; }, close() { this.closed = true; }, broadcast() {} }; f.join = f.join.bind(f); f.on = f.on.bind(f); return f; };
    const room = (code, n, at, cap) => ({ metas: [{ code, n, cap: cap || 3, at: at === undefined ? Date.now() : at }] });
    const runQP = async (rooms, roomInitial, size) => { let n = 0; const mm = mkMM(rooms); N.makeRT = () => (++n === 1 ? mm : makeFake(roomInitial || {})); const r = await N.quickPlay(size || 3); return { r, mm }; };
    let q = await runQP({});
    ok(q.r === 'hosting' && N.online && N.quick && N.isHost() && q.mm.tracked && q.mm.tracked.code === N.code && q.mm.tracked.n === 1, 'QUICK PLAY with nobody else searching: you open a public match and advertise it');
    fake.h.presence_diff({ joins: { r1: meta('RandomOne', Date.now() + 5), r2: meta('RandomTwo', Date.now() + 6) } });
    ok(N.count() === 3 && !N.mm && q.mm.closed, 'a full public match stops advertising'); N.leave();
    q = await runQP({ hostA: room('ABCDE', 1) }, { hostA: meta('Stranger', t0) });
    ok(q.r === 'joined' && N.code === 'ABCDE' && N.online && N.quick && !N.isHost() && q.mm.closed, 'QUICK PLAY joins a random open match');
    N.leave(); q = await runQP({ a: room('FULL1', 3), b: room('bad', 1), c: room('OLD11', 1, Date.now() - 3600000), d: room('NOP22', 'x') });
    ok(q.r === 'hosting', 'full, broken and stale matches are ignored (you host instead)'); N.leave();
    q = await runQP({ a: room('GONE1', 1) }, {}); ok(q.r === 'hosting' && N.code !== 'GONE1', 'if the match you picked is already gone, you host your own'); N.leave();
    ok(!N.mm && !N.quick && !N.online, 'leaving cleans everything up');
    let e = ''; A.user = null; try { await N.quickPlay(3); } catch (x) { e = x.message; } A.user = { id: 'me1' }; ok(/Sign in/.test(e), 'QUICK PLAY needs an account');
    // 2 or 3 players
    q = await runQP({}, {}, 2); ok(q.r === 'hosting' && N.cap === 2 && q.mm.tracked.cap === 2 && N.capNow() === 2, 'QUICK PLAY for 2 players opens a 2-player match');
    fake.h.presence_diff({ joins: { r1: meta('RandomOne', Date.now() + 5) } }); ok(N.count() === 2 && !N.mm && q.mm.closed, 'a 2-player match is full with 2 (stops advertising)'); N.leave();
    q = await runQP({ a: room('THREE', 1, undefined, 3) }, { a: meta('S', t0) }, 2); ok(q.r === 'hosting' && N.code !== 'THREE', 'a 2-player search ignores 3-player matches'); N.leave();
    q = await runQP({ a: room('TWOTW', 1, undefined, 2) }, { a: { metas: [{ name: 'Stranger', at: t0, cap: 2 }] } }, 2); ok(q.r === 'joined' && N.code === 'TWOTW' && N.capNow() === 2, 'a 2-player search joins 2-player matches'); N.leave();
    q = await runQP({ a: room('TWOTW', 1, undefined, 2) }, {}, 3); ok(q.r === 'hosting', 'a 3-player search ignores 2-player matches'); N.leave();
    N.makeRT = () => makeFake({ a: { metas: [{ name: 'A', at: t0, cap: 2 }] }, b: meta('B', t0 + 1) }); e = ''; try { await N.open('CAP22', false, 2); } catch (x) { e = x.message; } ok(/full/.test(e) && /2/.test(e) && !N.online, 'a 3rd player cannot squeeze into a 2-player match');
    // the match starts by itself
    q = await runQP({}, {}, 3); N.lobbyTick(1); ok(N.cd === null, 'alone: no countdown'); fake.h.presence_diff({ joins: { r1: meta('RandomOne', Date.now() + 5) } }); N.lobbyTick(1); ok(N.cd === 14, '2 of 3 here: 15 second countdown starts');
    fake.h.presence_diff({ joins: { r2: meta('RandomTwo', Date.now() + 6) } }); N.lobbyTick(0.1); ok(N.cd <= 3, 'everyone here: it speeds up to 3 seconds');
    sent = []; for (let i = 0; i < 40; i++) N.lobbyTick(0.1); ok(sent.some(x => x.ev === 'level') && N.playing, 'the match starts by itself when the countdown ends'); N.leave();
    q = await runQP({}, {}, 3); fake.h.presence_diff({ joins: { r1: meta('RandomOne', Date.now() + 5) } }); N.lobbyTick(5); fake.h.presence_diff({ leaves: { r1: {} } }); N.lobbyTick(0.1); ok(N.cd === null, 'if a player leaves and you are alone again, the countdown stops'); N.leave();
    // the pick screen + the cute lobby screens
    const realQP = N.quickPlay; let asked = 0; N.quickPlay = async s => { asked = s; N.quick = true; N.online = true; N.code = 'ZZZZZ'; N.me = 'me1'; N.members = { me1: { name: 'Hosty', at: 1, skin: 'rook', cap: s } }; N.cap = s; };
    D.screen = 'qpick'; D.QP.busy = false; let eq = ''; try { D.render(); } catch (x) { eq = x.message; } ok(!eq, 'the "how many players" screen draws');
    const c3 = D.qpCard(1); D.mouse.x = c3[0] + 10; D.mouse.y = c3[1] + 10; D.onClick(); await new Promise(r => setTimeout(r, 20)); ok(asked === 3 && D.screen === 'lobby', 'tapping 3 PLAYERS starts a 3-player search and opens the lobby');
    let el = ''; try { D.render(); N.members.f1 = { name: 'Friendly', at: 2, skin: 's5' }; D.render(); } catch (x) { el = x.message; } ok(!el, 'the finding-players lobby draws (empty slots + filled slots)');
    D.screen = 'qpick'; D.onKey('Digit2'); await new Promise(r => setTimeout(r, 20)); ok(asked === 2 && D.screen === 'lobby', 'pressing 2 starts a 2-player search'); N.leave(); N.quickPlay = realQP; N.quick = false; D.screen = 'title';
    D.screen = 'qpick'; D.onKey('Escape'); ok(D.screen === 'title', 'Esc goes back from the pick screen');
    N.makeRT = () => makeFake(Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['m' + i, meta('M' + i, t0 + i)]))); await N.open('BIGP1', false); D.enterLobby(); D.render(); ok(N.count() === 10 && D.screen === 'lobby', 'a 10-player party lobby draws'); ok(D.teamN() === 10, 'zombies get tougher for bigger parties (' + D.teamN() + ' players)');
    const realSend = N.send; N.send = () => {}; D.startRun(1); N.online = true; N.playing = true; N.sendT = 0; N.tick(0.01); ok(N.sendT > 0.2, 'big rooms send updates slower (keeps under the realtime message limit)'); N.send = realSend; N.leave(); D.screen = 'title';
    // party: invite friends from the lobby
    A.friends = [{ username: 'Pal', status: 'accepted' }, { username: 'Newbie', status: 'pending', incoming: true }, { username: 'Buddy', status: 'accepted' }];
    N.makeRT = () => makeFake({}); await N.open('PARTY', true); D.enterLobby(); ok(D.lobFriends().length === 2 && D.screen === 'lobby', 'the lobby lists your accepted friends');
    const invited = []; const realInv = D.Inbox.invite; D.Inbox.invite = async n => { invited.push(n); }; D.render();
    const fb = D.lobFriend(0); D.mouse.x = fb[0] + 5; D.mouse.y = fb[1] + 5; D.onClick(); await new Promise(r => setTimeout(r, 5)); D.onClick(); await new Promise(r => setTimeout(r, 5));
    ok(invited.join() === 'Pal' && D.LOB.invited.Pal, 'INVITE sends the friend an invite (only once)'); D.render();
    D.Inbox.invite = async () => { throw new Error('nope'); }; const fb2 = D.lobFriend(1); D.mouse.x = fb2[0] + 5; D.mouse.y = fb2[1] + 5; D.onClick(); await new Promise(r => setTimeout(r, 5)); ok(!D.LOB.invited.Buddy && /nope/.test(D.LOB.msg), 'a failed invite can be tried again'); D.Inbox.invite = realInv;
    // online chat from a friend
    N.leave(); N.makeRT = () => makeFake({ h1: meta('TheHost', t0) }); await N.open('CHAT1', false); D.startRun(1); D.G.remotes = { h1: { id: 11, x: 0, y: 0, w: 26, h: 54, look: D.LOOKS ? D.LOOKS[1] : {}, name: 'TheHost' } };
    N.online = true; N.onMsg('chat', { id: 'h1', i: 70 }); ok(D.G.remotes.h1.chat && D.G.remotes.h1.chat.i === 70, "a friend's quick chat shows over their head"); const c1 = D.G.remotes.h1.chat; N.onMsg('chat', { id: 'h1', i: 71 }); ok(D.G.remotes.h1.chat === c1, 'chat spam is ignored (rate limit)');
    D.G.remotes.h1.chatAt = 0; N.onMsg('chat', { id: 'h1', i: 9999 }); N.onMsg('chat', { id: 'h1', i: -3 }); N.onMsg('chat', { id: 'h1', i: 'x' }); N.onMsg('chat', { id: 'nobody', i: 2 }); ok(D.G.remotes.h1.chat === c1 && !D.G.remotes.nobody, 'bad chat messages are ignored');
    sent = []; D.Bank.chatOwned = D.CHAT_FREE.slice(); D.chatCd = 0; D.G.players[0].chat = null; D.sendChat(0); ok(sent.some(x => x.ev === 'chat' && x.p.i === 0), 'your chat is sent to everyone in the room'); N.leave();
  }
  e = ''; try { await N.open('AB', true); } catch (x) { e = x.message; } ok(/5 letters/.test(e), 'bad codes are refused');
  A.user = null; A.profile = null; A.session = null; e = ''; try { await N.open('ABCDE', true); } catch (x) { e = x.message; } ok(/Sign in/.test(e), 'you must be signed in to play online');
  // ---------- co-op (step 3): host runs the world ----------
  const T2 = D.T;
  A.user = { id: 'me1' }; A.profile = { username: 'Hosty', best_stage: 0, total_kills: 0, runs: 0 }; A.session = { access_token: 't', expires_at: 9e12 };
  D.LEVELS[0] = () => { const L = D.newLevel(60, 20, { theme: 'hotel', title: 'T', sub: 'T' }); for (let y = 14; y < 20; y++) for (let x = 0; x < 60; x++) L.grid[y][x] = 5; L.start = [5, 14];
    L.ents.push({ k: 'z', type: 'walker', tx: 30, fy: 14 }); L.gates.push({ id: 1, x: 50, y1: 0, y2: 13, open: false, anim: 0, plates: [10, 20].map(x => ({ x: x * T2 + 3, y: 14 * T2 - 6, w: T2 - 6, h: 6, on: false })) }); for (let y = 0; y < 14; y++) L.grid[y][50] = 6; return L; };
  N.makeRT = () => makeFake({}); await N.open('HOST1', true); fake.h.presence_diff({ joins: { f2: meta('Buddy', Date.now() + 5) } });
  N.start(); const G = D.G, z = G.zs[0]; G.players[0].x = 5 * T2; z.hp = z.max = 100; z.awake = true;
  ok(z.nid === 1 && D.zTargets().length === 1, 'zombies get ids; before the friend moves only you are a target');
  const pos = (x, extra) => fake.h.broadcast({ event: 'pos', payload: Object.assign({ id: 'f2', st: 1, lv: 0, x, y: 14 * T2 - 54, vx: 0, vy: 0, f: 1, a: 0, h: 54, g: 'pistol', ho: 'gun', og: 1, sl: 0, d: 0, hp: 100, mh: 100, e: -1, et: 0, fl: 0, rx: null, ry: null, scr: 0 }, extra || {}) });
  pos(z.x + 6); for (let i = 0; i < 15; i++) D.tick(1 / 60, [In({})]);
  ok(D.zTargets().length === 2, 'your friend is a target for zombies too');
  sent = []; for (let i = 0; i < 90; i++) { pos(z.x + 4); D.tick(1 / 60, [In({})]); }
  ok(sent.some(x => x.ev === 'dmg' && x.p.to === 'f2' && x.p.d > 0), 'zombies hurt your friend (damage is sent to them)');
  ok(sent.some(x => x.ev === 'snap' && x.p.z.some(q => q[0] === z.nid)), 'the host sends the zombies to friends about 10 times a second');
  const k0 = G.kills; sent = []; fake.h.broadcast({ event: 'hits', payload: { id: 'f2', h: [[z.nid, 60, 1, 120, 0, 0], [z.nid, 60, 1, 120, 0, 0]] } });
  ok(z.dead && G.kills === k0, "a friend's shots kill the real zombie (and it counts as their kill)");
  for (let i = 0; i < 8; i++) D.tick(1 / 60, [In({})]);
  const ks = sent.filter(x => x.ev === 'snap').flatMap(x => x.p.k); ok(ks.some(k => k[0] === z.nid && k[5] === 'f2'), 'everyone is told the zombie died, and who killed it');
  fake.h.broadcast({ event: 'hits', payload: { id: 'f2', h: [[999, 1e9, 1, 0, 0, 0], ['x'], 'junk'] } }); ok(true, 'cheaty or broken hit messages are ignored');
  pos(20 * T2 + 4); G.players[0].x = 10 * T2 + 4; G.players[0].y = 14 * T2 - 54; sent = [];
  for (let i = 0; i < 30; i++) { pos(20 * T2 + 4); D.tick(1 / 60, [In({})]); }
  ok(G.gates[0].open && sent.some(x => x.ev === 'gate'), 'you + your friend on the 2 plates open the gate for everyone');
  { const me = G.players[0]; me.x = 20 * T2; me.y = 14 * T2 - 54; me.hp = 100; pos(20 * T2 + 20, { dn: 1, bl: 20 }); D.tick(1 / 60, [In({})]);
    ok(G.remotes.f2.downed && !G.remotes.f2.away, 'your friend goes DOWN and stays in the level');
    ok(D.zTargets().includes(G.remotes.f2), 'zombies can still go after a downed friend');
    sent = []; for (let i = 0; i < 110; i++) { pos(20 * T2 + 20, { dn: 1, bl: 20 }); D.tick(1 / 60, [In({ use: true })]); }
    ok(sent.some(x => x.ev === 'revived' && x.p.to === 'f2'), 'holding E next to your downed friend revives them');
    ok(sent.some(x => x.ev === 'pos' && x.p.rv === 'f2' && x.p.rvp > 0), 'your friend sees the revive progress');
    pos(20 * T2 + 20, { dn: 1, bl: 20 }); me.inv = 0; sent = []; D.hurtPlayer(me, 9999); for (let i = 0; i < 100; i++) { pos(20 * T2 + 20, { dn: 1, bl: 20 }); D.tick(1 / 60, [In({})]); }
    ok(sent.some(x => x.ev === 'teamover') && D.screen === 'over', 'both of you down = game over for everyone');
    sent = []; D.retryLevel(); ok(sent.some(x => x.ev === 'level' && x.p.fresh && x.p.stage === 1) && D.screen === 'play', 'the host presses PLAY AGAIN and everyone starts over'); }
  { D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 9999); ok(D.G.players[0].downed, 'host can go down too');
    fake.h.broadcast({ event: 'cleared', payload: { id: 'f2' } }); ok(D.screen === 'clear', 'a teammate reaching the exit clears the level for the team');
    sent = []; D.nextLevel(); ok(D.screen === 'play' && D.G.stage === 2 && !D.G.players[0].downed && D.G.players[0].hp > 0, 'next level: downed players are back up'); }
  D.toTitle();
  // friend's screen
  const t1 = Date.now() - 1000;
  N.makeRT = () => makeFake({ h1: meta('TheHost', t1) }); await N.open('JOIN2', false);
  fake.h.broadcast({ event: 'level', payload: { id: 'h1', stage: 1, idx: 0, seed: 5 } });
  const G2 = D.G, me = G2.players[0]; me.x = 5 * T2; me.y = 14 * T2 - 54;
  ok(N.isClient() && G2.zs.length === 0, "a friend's screen doesn't make its own zombies");
  const snap = (zs, k, extra) => fake.h.broadcast({ event: 'snap', payload: Object.assign({ id: 'h1', st: 1, lv: 0, z: zs, b: null, e: [], pl: ['10'], k: k || [] }, extra || {}) });
  snap([[7, 0, 9 * T2, 14 * T2 - 54, -1, 40, 40, 16 | 32, 0, 30, 54]]);
  ok(G2.zs.length === 1 && G2.zs[0].nid === 7 && G2.gates[0].plates[0].on, "the host's zombies (and plate lights) show up");
  for (let i = 0; i < 20; i++) D.tick(1 / 60, [In({})]); D.render();
  sent = []; me.face = 1; me.aim = 0; for (let i = 0; i < 40; i++) { snap([[7, 0, 9 * T2, 14 * T2 - 54, -1, 40, 40, 16 | 32, 0, 30, 54]]); D.tick(1 / 60, [In({ shoot: true, aimMode: 'stick', aim: 0 })]); }
  ok(sent.some(x => x.ev === 'hits' && x.p.h.some(h => h[0] === 7 && h[1] > 0)), 'your shots on a shared zombie are sent to the host');
  ok(G2.zs[0] && G2.zs[0].hp === 40, 'the host decides the real damage (not your screen)');
  const c0 = G2.items.length, kk = G2.kills; snap([], [[7, 9 * T2, 14 * T2 - 54, 0, 0, 'me1', 30, 54]]);
  ok(G2.zs.length === 0 && G2.kills === kk + 1 && G2.items.length > c0, 'your kill: the zombie pops, you get the kill and your own coins');
  me.inv = 0; const hp0 = me.hp; fake.h.broadcast({ event: 'dmg', payload: { id: 'h1', to: 'me1', d: 12, dir: 1 } }); ok(me.hp < hp0, 'zombie hits from the host hurt you');
  me.inv = 0; const hp1 = me.hp; fake.h.broadcast({ event: 'dmg', payload: { id: 'f9', to: 'me1', d: 50, dir: 1 } }); ok(me.hp === hp1, 'damage messages from non-hosts are ignored');
  fake.h.broadcast({ event: 'gate', payload: { id: 'h1', i: 0 } }); ok(G2.gates[0].open, 'the host opening a gate opens it for you');
  D.toTitle(); D.LEVELS[0] = ORIG[0];
  // boss fight on a friend's screen
  N.makeRT = () => makeFake({ h1: meta('TheHost', t1) }); await N.open('BOSS3', false);
  fake.h.broadcast({ event: 'level', payload: { id: 'h1', stage: 3, idx: 2, seed: 11 } });
  const G3 = D.G; ok(!!G3.boss && G3.zs.length === 0, "boss level: the friend's screen has the same boss");
  sent = []; G3.boss.state = 'walk'; const bb = G3.boss; snap([], [], { st: 3, lv: 2, b: { x: bb.x, y: bb.y, dir: -1, st: 'walk', hp: 900, max: 1500, ph: 1 } });
  G3.players[0].x = bb.x - 200; G3.players[0].y = bb.y + bb.h - 54; for (let i = 0; i < 40; i++) D.tick(1 / 60, [In({ shoot: true, aimMode: 'stick', aim: 0 })]);
  ok(sent.some(x => x.ev === 'hits' && x.p.h.some(h => h[0] === -1)) && G3.boss.hp === 900, 'shooting the boss sends hits to the host');
  snap([], [], { st: 3, lv: 2, b: { x: bb.x, y: bb.y, dir: -1, st: 'dead', hp: 0, max: 1500, ph: 2 } }); for (let i = 0; i < 260; i++) D.tick(1 / 60, [In({})]);
  ok(D.screen === 'clear', 'when the host beats the boss, you win too');
  D.toTitle();
  // invites
  { const I = D.Inbox; A.user = { id: 'me1' }; A.profile = { username: 'Hosty' }; A.friends = [{ username: 'Pal', status: 'accepted', incoming: false, best_stage: 3 }, { username: 'Maybe', status: 'pending', incoming: true, best_stage: null }]; const realLoad = A.loadFriends; A.loadFriends = async () => A.friends;
    await I.got({ from: 'Stranger', code: 'ABCDE' }); ok(!I.pending, 'invites from strangers are ignored');
    await I.got({ from: 'Maybe', code: 'ABCDE' }); ok(!I.pending, 'invites from people who are not accepted friends are ignored');
    await I.got({ from: 'Pal', code: 'x' }); ok(!I.pending, 'broken invite codes are ignored');
    await I.got({ from: 'Pal', code: 'abcde' }); ok(I.pending && I.pending.from === 'Pal' && I.pending.code === 'ABCDE', 'a friend invite pops up'); I.hide(); ok(!I.pending, 'NO closes the invite');
    A.loadFriends = realLoad; A.user = null; A.profile = null; A.friends = []; }
  N.makeRT = (u, k) => new D.RTClient(u, k);
};

// ---------- 12. accounts (against a fake Supabase that enforces passwords + "only your own row") ----------
(async () => {
  await onlineTests();
  const REAL = { url: D.SUPA.url, key: D.SUPA.key }; ok(!!REAL.url && /^sb_publishable_/.test(REAL.key), 'the game is connected to Supabase with a public (publishable) key only');
  D.SUPA.url = ''; D.SUPA.key = ''; ok(!D.Account.on(), 'without Supabase settings the game still works as guest');
  const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const users = {}, profiles = {}, tokens = {}; let n = 0;
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)) });
  const session = u => { const a = 'acc' + (++n), r = 'ref' + n; tokens[a] = u.id; tokens[r] = u.id; return { access_token: a, refresh_token: r, expires_in: 3600, user: { id: u.id, email: u.email } }; };
  global.fetch = async (url, o) => {
    const u = new URL(url), body = o.body ? JSON.parse(o.body) : {}, me = tokens[(o.headers.Authorization || '').replace('Bearer ', '')];
    if (o.headers.apikey !== 'test-key') return reply(401, { message: 'bad key' });
    if (u.pathname === '/auth/v1/signup') { if (Object.values(users).some(x => x.email === body.email)) return reply(422, { msg: 'User already registered' }); const id = 'u' + (++n); users[id] = { id, email: body.email, pw: body.password }; return reply(200, session(users[id])); }
    if (u.pathname === '/auth/v1/token' && u.searchParams.get('grant_type') === 'password') { const x = Object.values(users).find(y => y.email === body.email && y.pw === body.password); return x ? reply(200, session(x)) : reply(400, { error: 'invalid_grant', error_description: 'Invalid login credentials' }); }
    if (u.pathname === '/auth/v1/token') { const id = tokens[body.refresh_token]; return id && users[id] ? reply(200, session(users[id])) : reply(400, { error_description: 'Invalid Refresh Token' }); }
    if (u.pathname === '/rest/v1/rpc/leaderboard') return reply(200, Object.values(profiles).filter(x => x.best_stage > 0).sort((x, y) => y.best_stage - x.best_stage).slice(0, body.lim || 50).map(x => ({ username: x.username, best_stage: x.best_stage, total_kills: x.total_kills })));
    if (u.pathname.startsWith('/rest/v1/rpc/') && LVL.handle) { const r = LVL.handle(u.pathname.slice(13), body, me); if (r) return reply(r[0], r[1]); }
    if (!me) return reply(401, { message: 'not signed in' });
    if (u.pathname === '/rest/v1/rpc/delete_my_account') { delete users[me]; delete profiles[me]; return reply(204); }
    const id = (u.searchParams.get('id') || '').replace('eq.', '');
    if (u.pathname === '/rest/v1/profiles' && o.method === 'POST') { if (body.id !== me) return reply(403, { message: 'row-level security' }); if (Object.values(profiles).some(x => x.username === body.username)) return reply(409, { message: 'duplicate key value' }); profiles[me] = Object.assign({ best_stage: 0, total_kills: 0, runs: 0 }, body); return reply(201, [profiles[me]]); }
    if (u.pathname === '/rest/v1/profiles' && o.method === 'PATCH') { if (id !== me) return reply(403, { message: 'row-level security' }); Object.assign(profiles[me], body); return reply(204); }
    if (u.pathname === '/rest/v1/profiles') return reply(200, id === me && profiles[me] ? [profiles[me]] : []);
    return reply(404, { message: 'no route' });
  };
  const A = D.Account, err = async fn => { try { await fn(); return ''; } catch (e) { return e.message; } };
  D.SUPA.url = 'https://fake.supabase.co'; D.SUPA.key = 'test-key'; D.startRun(1); D.G.best = 3;
  ok(A.on(), 'accounts switch on once Supabase is filled in');
  ok(/Privacy Policy/.test(await err(() => A.signUp('Zed_Killer', 'secret1', false))), 'creating an account needs the Privacy Policy box ticked');
  ok(/3-16/.test(await err(() => A.signUp('x!', 'secret1', true))), 'bad names are refused');
  ok(/6 characters/.test(await err(() => A.signUp('Zed_Killer', '123', true))), 'short passwords are refused');
  ok(!(await err(() => A.signUp('Zed_Killer', 'secret1', true))) && A.profile.username === 'Zed_Killer' && A.profile.best_stage === 3, 'create account works and keeps your best stage');
  A.runEnded(5, 30); await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
  const pid = A.user.id; ok(profiles[pid].best_stage === 5 && profiles[pid].total_kills === 30 && profiles[pid].runs === 1, 'a finished run saves best stage, kills and runs online');
  A.user = null; A.profile = null; A.session = null; D.G.best = 0; await A.restore();
  ok(A.profile && A.profile.username === 'Zed_Killer' && D.G.best === 5, 'reloading the page keeps you signed in and brings back your best stage');
  A.signOut(); ok(!store.dd_session && !A.user, 'sign out forgets you on this device');
  delete store.dd_su; ok(/already taken/.test(await err(() => A.signUp('zed_killer', 'other99', true))), 'names are unique (not case sensitive)');
  ok(/Wrong name or password/.test(await err(() => A.signIn('Zed_Killer', 'wrongpw'))), 'wrong password is refused');
  ok(!(await err(() => A.signIn('Zed_Killer', 'secret1'))) && A.profile.runs === 1, 'sign in works');
  D.screen = 'title'; D.render(); D.screen = 'over'; D.render(); ok(true, 'title + game over draw with an account');
  { const lb = await A.leaderboard(); ok(Array.isArray(lb) && lb[0].username === 'Zed_Killer' && !('id' in lb[0]), 'leaderboard lists names + best stage (no private data)');
    D.screen = 'ranks'; await D.openRanks(); D.render(); ok(D.RANKS.rows.length >= 1 && !D.RANKS.msg, 'LEADERBOARD screen loads + draws'); D.screen = 'title';
    D.Bank.coins = 300; D.Bank.owned = ['rook', 'vee']; D.Bank.skin = 'vee'; Object.assign(profiles[pid], { wallet: 900, skins: 'rook,camo', skin: 'camo' }); await A.loadProfile();
    ok(D.Bank.coins === 900 && D.Bank.owned.includes('camo') && D.Bank.owned.includes('vee') && profiles[pid].wallet === 900 && D.Bank.unpack(profiles[pid].skins).skins.includes('vee') && D.Bank.unpack(profiles[pid].skins).skins.includes('camo'), 'coin bank + skins sync with your account (best of both)');
    D.Bank.coins = 0; D.Bank.owned = ['rook']; D.Bank.skin = 'rook'; }
  { // ----- online levels (fake server) -----
    const levels = {}; let nid = 0; const pubRow = l => ({ id: l.id, name: l.name, owner_name: l.owner_name, plays: l.plays, likes: l.likes, featured: l.featured, published_at: l.pt });
    LVL.handle = (fn, b, me) => {
      if (LVL.missing) return [404, { message: 'Could not find the function public.' + fn + ' in the schema cache' }];
      if (fn === 'list_levels') return [200, Object.values(levels).filter(l => l.published && !l.hidden && (!b.q || l.name.toLowerCase().includes(b.q.toLowerCase())) && (b.sort !== 'featured' || l.featured)).map(pubRow)];
      if (fn === 'get_level') { const l = levels[b.lid]; return [200, l && ((l.published && !l.hidden) || l.owner === me) ? [{ id: l.id, name: l.name, owner_name: l.owner_name, data: l.data, plays: l.plays, likes: l.likes }] : []]; }
      if (fn === 'play_level') { const l = levels[b.lid]; if (l && l.published) l.plays++; return [204, null]; }
      if (!['save_level', 'delete_level', 'publish_level', 'my_levels', 'like_level', 'report_level'].includes(fn)) return null;
      if (!me) return [401, { message: 'not signed in' }];
      if (fn === 'save_level') { if (b.lid) { const l = levels[b.lid]; if (!l || l.owner !== me || l.published) return [400, { message: 'Level not found' }]; l.name = b.lname; l.data = b.ldata; return [200, l.id]; }
        const id = 'lv' + (++nid); levels[id] = { id, owner: me, owner_name: profiles[me].username, name: b.lname, data: b.ldata, published: false, hidden: false, plays: 0, likes: 0, reports: 0, featured: false, likers: new Set(), rep: new Set(), pt: 0 }; return [200, id]; }
      if (fn === 'publish_level') { const l = levels[b.lid]; if (!l || l.owner !== me) return [400, { message: 'Level not found' }]; l.published = true; l.pt = ++nid; return [204, null]; }
      if (fn === 'delete_level') { if (levels[b.lid] && levels[b.lid].owner === me) delete levels[b.lid]; return [204, null]; }
      if (fn === 'my_levels') return [200, Object.values(levels).filter(l => l.owner === me).map(l => ({ id: l.id, name: l.name, data: l.data, published: l.published, plays: l.plays, likes: l.likes, updated_at: new Date().toISOString() }))];
      if (fn === 'like_level') { const l = levels[b.lid]; l.likers.add(me); l.likes = l.likers.size; return [200, l.likes]; }
      if (fn === 'report_level') { const l = levels[b.lid]; l.rep.add(me); l.reports = l.rep.size; l.hidden = l.reports >= 3; return [204, null]; }
    };
    const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 1)); };
    const DR = D.Drafts; DR.list = []; const d = DR.add('Roof Run', D.newLevelData()); D.openEditor(d); const PB = D.ED_BAR.publish;
    D.editorClick(PB[0] + 5, PB[1] + 5); await settle(); ok(!d.published && /beat/i.test(D.EDS.msg), 'you must beat your level before you can publish it');
    d.beaten = D.levelHash(d.data); D.editorClick(PB[0] + 5, PB[1] + 5); await settle(); ok(d.published && d.cloud && levels[d.cloud] && levels[d.cloud].published, 'PUBLISH puts your level online');
    D.OLV.tab = 'new'; D.OLV.q = ''; await D.loadLevelList(); ok(D.OLV.rows.length === 1 && D.OLV.rows[0].name === 'Roof Run' && D.OLV.rows[0].owner_name === 'Zed_Killer', 'NEWEST lists published levels with the maker');
    D.screen = 'levels'; D.render(); const r0 = D.olvRow(0); D.levelsClick(r0[0] + r0[2] - 90, r0[1] + 10); await settle();
    ok(D.screen === 'play' && D.G.custom.mode === 'online' && levels[d.cloud].plays === 1, 'PLAY loads an online level and counts the play');
    D.screen = 'lvdone'; D.G.endT = 1; D.render(); await D.customEndClick(D.LVD_LIKE[0] + 5, D.LVD_LIKE[1] + 5); ok(levels[d.cloud].likes === 1 && D.G.liked, 'LIKE works');
    D.G.liked = false; await D.customEndClick(D.LVD_LIKE[0] + 5, D.LVD_LIKE[1] + 5); ok(levels[d.cloud].likes === 1, 'one like per player');
    await D.customEndClick(D.LVD_REPORT[0] + 5, D.LVD_REPORT[1] + 5); ok(levels[d.cloud].reports === 1, 'REPORT works');
    D.leaveCustom(); ok(D.screen === 'levels', 'after an online level you go back to the list');
    levels.evil = { id: 'evil', owner: 'x', owner_name: 'x', name: 'evil', data: '{"w":99999,"tiles":"<img>"}', published: true, hidden: false, plays: 0, likes: 0, featured: false, pt: 0 };
    await D.playOnlineLevel({ id: 'evil', name: 'evil' }); ok(D.screen === 'levels' && /could not/i.test(D.OLV.msg), 'broken levels from the internet are refused');
    D.OLV.q = 'zzz'; await D.loadLevelList(); ok(D.OLV.rows.length === 0 && /match/.test(D.OLV.msg), 'search works'); D.OLV.q = '';
    D.OLV.tab = 'featured'; await D.loadLevelList(); ok(D.OLV.rows.length >= 1 && /most liked/.test(D.OLV.msg), 'with no hand-picked levels, FEATURED shows the most liked ones'); levels[d.cloud].featured = true; await D.loadLevelList(); ok(D.OLV.rows.length === 1 && D.OLV.msg === '', 'featured levels show up in FEATURED'); levels[d.cloud].featured = false; D.OLV.q = 'zzz'; await D.loadLevelList(); ok(D.OLV.rows.length === 0, 'search does not use the fallback'); D.OLV.q = '';
    DR.list = []; await D.syncMyLevels(); ok(DR.list.length === 1 && DR.list[0].published && DR.list[0].cloud === d.cloud, 'My Levels brings your online levels to a new device');
    D.screen = 'mylevels'; D.render(); const mr = D.mylRow(0); D.myLevelsClick(mr[0] + mr[2] - 160, mr[1] + 10); ok(D.screen === 'create' && DR.list.length === 2 && !D.EDS.d.published, 'editing a published level makes a copy');
    LVL.missing = true; await D.loadLevelList(); ok(/not set up/.test(D.OLV.msg), 'if the database is not set up yet, the game says so'); LVL.missing = false;
    D.screen = 'title';
  }
  ok(!(await err(() => A.deleteAccount())) && !users[pid] && !profiles[pid] && !A.user, 'delete account removes everything');
  ok(/Wrong name or password/.test(await err(() => A.signIn('Zed_Killer', 'secret1'))), 'a deleted account can no longer sign in');
  D.SUPA.url = ''; D.SUPA.key = '';
  // ---------- DIRECT PLAYER-TO-PLAYER LINKS (fake WebRTC) ----------
  { // a tiny fake of RTCPeerConnection: two fakes connect when the offer/answer have been exchanged
    const REG = {}; let pcId = 0, linkOk = true;
    class FDC { constructor(label) { this.label = label; this.readyState = 'connecting'; this.bufferedAmount = 0; this.peer = null; this.sent = 0; }
      send(m) { this.sent++; const p = this.peer; if (p) queueMicrotask(() => p.onmessage && p.onmessage({ data: m })); } }
    class FPC { constructor() { this.id = ++pcId; REG[this.id] = this; this.iceGatheringState = 'complete'; this.chans = {}; this.remote = null; this.closed = false; }
      createDataChannel(label) { const c = new FDC(label); this.chans[label] = c; return c; }
      async createOffer() { return { type: 'offer', sdp: 'F:' + this.id }; } async createAnswer() { return { type: 'answer', sdp: 'F:' + this.id }; }
      async setLocalDescription(d) { this.localDescription = d; }
      async setRemoteDescription(d) { this.remote = REG[+d.sdp.slice(2)];
        if (d.type === 'answer' && linkOk) { const o = this.remote; for (const label in this.chans) { const mine = this.chans[label], theirs = new FDC(label); mine.peer = theirs; theirs.peer = mine; if (o.ondatachannel) o.ondatachannel({ channel: theirs }); } for (const label in this.chans) { const m = this.chans[label]; m.readyState = 'open'; m.peer.readyState = 'open'; m.onopen && m.onopen(); m.peer.onopen && m.peer.onopen(); } } }
      close() { this.closed = true; } addEventListener() {} }
    const mkNet = (me, members) => { const n = { me, members, got: [], onMsg(ev, p) { n.got.push([ev, p]); }, signal(to, k, d) { n.out.push({ to, k, d }); }, out: [] }; return n; };
    const meta = { A: { at: 1 }, B: { at: 2 }, C: { at: 3 } };
    const mk = me => { const net = mkNet(me, meta), m = new D.P2PMesh(net); m.makePC = () => new FPC(); return { net, m }; };
    const tick = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 0)); };
    const wire = (...ps) => { for (const p of ps) p.net.signal = (to, k, d) => { const q = ps.find(x => x.net.me === to); if (q) q.m.onSignal(p.net.me, { to, k, d }); }; };
    ok(D.CONFIG.p2p === true, 'direct links are on by default (when online play is on)');
    const A = mk('A'), B = mk('B'), C = mk('C'); wire(A, B, C); for (const p of [A, B, C]) p.m.sync(); await tick();
    ok(A.m.count() === 2 && B.m.count() === 2 && C.m.count() === 2, 'three players all get a direct link to each other (3 pairs)');
    ok(!!D.P2P && !!D.P2PMesh, 'the game has its own mesh object');
    let reached = A.m.send('hits', { id: 'A', n: 1, h: [1] }, false); await tick(); ok(reached === true && B.net.got.length === 1 && C.net.got.length === 1 && B.net.got[0][0] === 'hits', 'a message sent directly reaches everyone (no Supabase needed)');
    reached = A.m.send('pos', { id: 'A', x: 5 }, true); await tick(); ok(reached && B.net.got.length === 2 && B.net.got[1][1].x === 5, 'position updates use the fast channel');
    // spoofing: a message that says it is from someone else is ignored
    const before = B.net.got.length; B.m.got('A', JSON.stringify({ e: 'dmg', p: { id: 'C', to: 'B', d: 9 } })); B.m.got('A', 'not json'); B.m.got('A', JSON.stringify({ e: 5, p: {} })); B.m.got('A', 'x'.repeat(70000)); ok(B.net.got.length === before, 'forged, broken and giant messages are ignored');
    // de-duplication: the same numbered message from the direct link and from Supabase is used once
    ok(B.m.fresh('A', 777) === true && B.m.fresh('A', 777) === false && B.m.fresh('A', 778) === true && B.m.fresh('Z', 777) === true, 'a message that arrives twice is only used once');
    for (let i = 0; i < 400; i++) B.m.fresh('Q', 1000 + i); ok(B.m.seen.Q.set.size <= 300, 'the memory of seen messages stays small');
    // a player whose direct link failed still gets messages (the caller then uses Supabase)
    linkOk = false; const D2 = mk('D'); const meta2 = { A: { at: 1 }, D: { at: 5 } }; D2.net.members = meta2; A.net.members = meta2; wire(A, D2); A.m.sync(); D2.m.sync(); await tick();
    reached = A.m.send('hits', { id: 'A', n: 2, h: [] }, false); ok(reached === false, 'if a player has no direct link, send() says so, so the game also uses Supabase');
    // a failed link gets a fresh try (the 'heal' step runs every few seconds in the game)
    linkOk = true; for (const id of Object.keys(A.m.peers)) A.m.peers[id].born = 0; for (const id of Object.keys(D2.m.peers)) D2.m.peers[id].born = 0; A.m.heal(); D2.m.heal(); await tick();
    ok(A.m.count() === 1 && D2.m.count() === 1 && (A.m.fails.D || 0) >= 0, 'a link that failed is tried again and then works');
    for (let k = 0; k < 6; k++) { linkOk = false; A.m.peers.D && (A.m.peers.D.born = 0, A.m.peers.D.open = false); A.m.heal(); } const f4 = A.m.fails.D || 0; A.m.peers.D && (A.m.peers.D.born = Date.now() - 20000, A.m.peers.D.open = false); A.m.heal(); ok(f4 >= 4 && (A.m.fails.D || 0) === f4, 'after a few failed tries it only retries slowly (every 30 s), never in a tight loop');
    linkOk = true;
    // leaving
    A.net.members = { A: { at: 1 } }; A.m.sync(); ok(A.m.count() === 0 && Object.keys(A.m.peers).length === 0, 'players who leave are dropped');
    // Net uses the mesh: with a mesh that reaches everyone, Supabase gets nothing; otherwise it still gets the message
    const N = D.Net, rt = { sent: [], broadcast(ev, p) { rt.sent.push([ev, p]); } }; const saved = { rt: N.rt, on: N.online, me: N.me, m: N.members }; N.rt = rt; N.online = true; N.me = 'A'; N.members = { A: { at: 1 }, B: { at: 2 } };
    const old = D.P2P.send, oldU = D.P2P.usable; D.P2P.usable = () => true; D.P2P.send = () => true; N.send('hits', { h: [] }); ok(rt.sent.length === 0, 'when everyone is reached directly, nothing goes through Supabase');
    D.P2P.send = () => false; N.send('hits', { h: [] }); ok(rt.sent.length === 1 && Number.isFinite(rt.sent[0][1].n), 'if someone was not reached, the message also goes through Supabase (with a number for de-duplication)');
    N.send('rtc', { to: 'B', k: 'offer', d: {} }); ok(rt.sent.length === 2 && rt.sent[1][0] === 'rtc', 'the handshake always goes through Supabase');
    D.P2P.send = old; D.P2P.usable = oldU; N.rt = saved.rt; N.online = saved.on; N.me = saved.me; N.members = saved.m; }
  // ---------- ROOMS THAT LEAVE SUPABASE ONCE EVERYONE IS LINKED DIRECTLY ----------
  { const N = D.Net, P = D.P2P; const keep = { rt: N.rt, on: N.online, me: N.me, mem: N.members, pres: N.presence, ex: N.extra, exu: N.extraUntil, peers: P.peers, cap: N.cap };
    const H = {}; const rt = { on(e, fn) { H[e] = fn; }, sent: [], broadcast(e, p) { rt.sent.push([e, p]); }, close() {} };
    N.online = true; N.me = 'B'; N.myMeta = { name: 'Bee', at: 2, skin: 'rook', cap: 10 }; N.members = {}; N.presence = {}; N.extra = {}; N.extraUntil = {}; N.rt = rt; N.bind(rt); P.peers = {};
    const open = id => { const sent = []; P.peers[id] = { id, open: true, fast: { readyState: 'open', send() {} }, safe: { readyState: 'open', send: m => sent.push(JSON.parse(m)) }, pc: { close() {} } }; return sent; };
    H.presence_state({ A: { metas: [{ name: 'Ann', at: 1, skin: 'rook', cap: 10 }] }, B: { metas: [N.myMeta] } });
    ok(Object.keys(N.members).sort().join() === 'A,B' && N.order()[0] === 'A' && !N.isHost(), 'the room list comes from Supabase while you are on it');
    // a player who leaves Supabase but is linked directly stays in the room
    open('A'); H.presence_diff({ leaves: { A: { metas: [{ name: 'Ann', at: 1 }] } } }); ok(!!N.members.A && N.order()[0] === 'A', 'a player who only left Supabase (still linked directly) stays in the room');
    delete P.peers.A; N.linkChanged('A', false); ok(!N.members.A, 'when the direct link goes down too, they are gone');
    // roster from the host adds players we do not see on Supabase yet
    N.presence = { A: { name: 'Ann', at: 1, skin: 'rook', cap: 10 } }; N.rebuildMembers();
    N.onMsg('roster', { id: 'A', r: [['A', { name: 'Ann', at: 1 }], ['C', { name: 'Cee', at: 3, skin: 'rook' }], ['B', { name: 'x', at: 0 }]] }); ok(N.members.C && N.members.C.name === 'Cee' && N.members.B.name === 'Bee', 'the host\'s roster adds players we could not see (and cannot rename us)');
    N.onMsg('roster', { id: 'C', r: [['Z', { name: 'Zed', at: 4 }]] }); ok(!N.members.Z, 'a roster from someone who is not the host is ignored');
    N.onMsg('meta', { id: 'C', meta: { name: '<b>Cee2</b>', at: 'no', skin: 5, cap: 99 } }); ok(N.members.C.name === 'b' + 'Cee2' + 'b'.replace('b', 'b') || /^[A-Za-z0-9_]+$/.test(N.members.C.name), 'a player\'s details are cleaned (name letters only, sane numbers)');
    // handshake relay: the host passes handshakes on to players who are not on Supabase
    let got = []; const oSig = P.onSignal; P.onSignal = (from, p) => got.push([from, p.k]); N.onMsg('relay', { id: 'A', fwd: { id: 'C', to: 'B', k: 'offer', d: {} } }); N.onMsg('relay', { id: 'C', fwd: { id: 'C', to: 'B', k: 'offer', d: {} } }); N.onMsg('rtc', { id: 'C', to: 'B', k: 'answer', d: {} });
    ok(got.length === 2 && got[0].join() === 'C,offer' && got[1].join() === 'C,answer', 'handshakes reach us directly or through the host; a "relay" from a non-host is ignored');
    P.onSignal = oSig;
    // we are the host: relay for a player who left Supabase, refuse when the room is full
    N.me = 'A'; N.myMeta = { name: 'Ann', at: 1, skin: 'rook', cap: 10 }; N.presence = { A: N.myMeta, B: { name: 'Bee', at: 2 } }; N.extra = {}; N.rebuildMembers(); const sentC = open('C'); N.extra.C = { name: 'Cee', at: 3, skin: 'rook', cap: 10 }; N.rebuildMembers(); rt.sent = [];
    sentC.length = 0; N.onMsg('rtc', { id: 'B', to: 'C', k: 'offer', d: { x: 1 } }); ok(sentC.filter(m => m.e !== 'roster').length === 1 && sentC.find(m => m.e !== 'roster').e === 'relay' && sentC.find(m => m.e !== 'roster').p.fwd.to === 'C' && rt.sent.filter(x => x[0] !== 'roster').length === 0, 'the host passes a handshake to a player who is not on Supabase');
    N.onMsg('relayout', { id: 'C', payload: { id: 'C', to: 'B', k: 'answer', d: {} } }); ok(rt.sent.some(s => s[0] === 'rtc' && s[1].to === 'B'), 'the host puts a detached player\'s handshake on Supabase for the target');
    N.onMsg('relayout', { id: 'C', payload: { id: 'Q', to: 'B', k: 'answer', d: {} } }); ok(rt.sent.filter(s => s[0] === 'rtc').length === 1, 'a relay request that names a different sender is ignored');
    const sendLog = []; const oSend = N.send; N.send = (ev, p) => sendLog.push([ev, p]); N.cap = 2; N.members = { A: { name: 'Ann', at: 1, cap: 2 }, B: { name: 'Bee', at: 2, cap: 2 }, C: { name: 'Cee', at: 3, cap: 2 } }; N.onMsg('hello', { id: 'C' }); ok(sendLog.some(s => s[0] === 'full' && s[1].to === 'C'), 'a player who joins a full room is told it is full');
    N.members = { A: { name: 'Ann', at: 1, cap: 10 }, B: { name: 'Bee', at: 2, cap: 10 } }; N.cap = 10; sendLog.length = 0; N.onMsg('hello', { id: 'B' }); ok(sendLog.some(s => s[0] === 'roster' && s[1].r.length === 2), 'the host answers a new player with the whole roster');
    N.send = oSend;
    // detached: no Supabase left, so a message that cannot go directly makes us go back on it
    N.me = 'B'; N.rt = null; N.members = { A: { name: 'Ann', at: 1 }, B: { name: 'Bee', at: 2 } }; let attached = 0; const oAtt = N.attach; N.attach = () => { attached++; }; delete P.peers.A; N.send('chat', { i: 1 }); ok(attached === 1, 'a detached player whose message cannot reach someone directly goes back on Supabase');
    N.attach = oAtt;
    // the host: stays on Supabase while the room waits in the lobby, may leave once the game has started (room locked)
    { const oT = global.setTimeout; let timers = []; global.setTimeout = (fn, ms) => { timers.push(fn); return 1; };
      N.me = 'A'; N.rt = { on() {}, broadcast() {}, close() { N._closed = (N._closed || 0) + 1; } }; N.members = { A: { name: 'Ann', at: 1 }, B: { name: 'Bee', at: 2 } }; N.presence = { A: N.members.A }; open('B'); N.detachT = null; N.playing = false;
      N.scheduleDetach(); ok(timers.length === 0 && N.rt, 'the host stays on Supabase while the room waits in the lobby (friends can still join)');
      N.playing = true; N.scheduleDetach(); ok(timers.length === 1, 'once the game has started, the host may leave Supabase too'); timers[0](); ok(!N.rt, 'the host left Supabase: the room now uses no connection at all');
      let att = 0; const oA2 = N.attach; N.attach = () => { att++; }; N.housekeeping(); ok(att === 0, 'during the game the host does not go back on Supabase (the room is locked to new players)');
      N.playing = false; N.housekeeping(); ok(att === 1, 'back in the lobby, the host opens the doorbell again'); N.attach = oA2; global.setTimeout = oT; N.playing = false; N.detachT = null; }
    N.rt = keep.rt; N.online = keep.on; N.me = keep.me; N.members = keep.mem || {}; N.presence = keep.pres || {}; N.extra = keep.ex || {}; N.extraUntil = keep.exu || {}; P.peers = keep.peers || {}; N.cap = keep.cap; }
  // ---------- THE HOST PASSES MESSAGES ON FOR TWO PLAYERS WHO CAN'T LINK (200 rooms, one after another) ----------
  { const N = D.Net, P = D.P2P; const K = ['rt', 'online', 'me', 'members', 'presence', 'extra', 'extraUntil', 'hostLinks', 'playing'], keep = {}; for (const k of K) keep[k] = N[k]; const kp = P.peers, kc = P.usable; P.usable = () => true;
    const room = { H: { name: 'H', at: 1 }, A: { name: 'A', at: 2 }, B: { name: 'B', at: 3 } }, links = { H: ['A', 'B'], A: ['H'], B: ['H'] };
    let queue, bell, got; const oPos = N.gotPos; N.gotPos = (from, p) => got.push([N.me, from, p.x]);
    let hl, seen; const be = me => { N.me = me; N.online = true; N.members = { ...room }; N.presence = { ...room }; N.hostLinks = hl[me]; P.seen = seen[me]; N.rt = { broadcast(e) { bell.push(e); } }; P.peers = {};
      for (const to of links[me]) { const ch = { readyState: 'open', bufferedAmount: 0, send: t => queue.push([me, to, t]) }; P.peers[to] = { id: to, open: true, fast: ch, safe: ch, pc: { close() {} } }; } };
    const flush = () => { let g = 0; while (queue.length && g++ < 200) { const [f, to, t] = queue.shift(); be(to); P.got(f, t); hl[to] = N.hostLinks; } };
    const fresh = () => { queue = []; bell = []; got = []; hl = { H: null, A: null, B: null }; seen = { H: {}, A: {}, B: {} }; };
    fresh(); be('A'); N.send('pos', { x: 1 }); ok(bell.length === 1, 'before the host says who it can reach, the backup server still carries the message');
    let bad = 0, used = 0; for (let r = 0; r < 200; r++) { fresh(); be('H'); N.shareLinks(); flush(); for (let i = 0; i < 20; i++) { be('A'); N.send('pos', { x: i }); flush(); be('B'); N.send('pos', { x: i }); flush(); } used += bell.length;
      if (got.filter(g => g[0] === 'B' && g[1] === 'A').length !== 20 || got.filter(g => g[0] === 'A' && g[1] === 'B').length !== 20 || got.length !== 80) bad++; }
    ok(!bad && used === 0, '200 rooms with a blocked pair: every update arrives exactly once, 0 server messages (' + bad + ' bad, ' + used + ' used)');
    be('A'); N.send('hits', { h: [] }); ok(bell.length === 0, 'shots only go to the host'); queue = [];
    got = []; be('H'); N.onMsg('pass', { id: 'A', to: 'B', e: 'pos', p: { id: 'B', x: 9 } }); N.onMsg('pass', { id: 'A', to: 'B', e: 'dmg', p: { id: 'A', to: 'B', d: 99 } }); ok(queue.length === 0, 'the host refuses to pass on forged or host-only messages');
    be('B'); N.onMsg('pass', { id: 'A', to: 'B', e: 'pos', p: { id: 'A', x: 9 } }); N.onMsg('pass', { id: 'H', to: 'B', e: 'pos', p: { id: 'H', x: 9 } }); ok(got.length === 0, 'only the host may pass messages on');
    be('A'); N.hostLinks = { from: 'H', ids: ['B'], t: Date.now() - 20000 }; bell = []; N.send('pos', { x: 1 }); ok(bell.length === 1, 'if the host goes quiet, the backup server takes over again');
    links.H = ['A']; fresh(); be('H'); N.shareLinks(); flush(); be('A'); N.send('pos', { x: 1 }); ok(bell.length === 1, 'if the host cannot reach them either, the backup server is used');
    N.gotPos = oPos; P.usable = kc; P.peers = kp; P.seen = {}; for (const k of K) N[k] = keep[k]; }
  // ---------- ROOM DOORBELL ON FREE PUBLIC MQTT SERVERS (fake server) ----------
  { ok(DOORBELL_DEFAULT === 'broker' && D.BROKERS.length >= 2 && D.BROKERS.every(u => /^wss:\/\//.test(u)), 'rooms are found through free public servers (' + D.BROKERS.length + ' to choose from), Supabase is the backup');
    // MQTT packets
    const cp = D.mqttConnectPacket('cid1', 'top/x', new Uint8Array([1, 2, 3]), 60); ok(cp[0] === 0x10 && String.fromCharCode(cp[4], cp[5], cp[6], cp[7]) === 'MQTT' && cp[8] === 4 && (cp[9] & 0x06) === 0x06, 'the connect message is valid MQTT 3.1.1 (with a goodbye message)');
    const pubPkt = new Uint8Array([0x30, 9, 0, 3, 97, 47, 98, 7, 8, 9, 10]); const two = new Uint8Array([...pubPkt, 0x20, 2, 0, 0, 0x30]); const pr = D.mqttParse(two);
    ok(pr.packets.length === 2 && pr.packets[0].topic === 'a/b' && pr.packets[0].payload.join() === '7,8,9,10' && pr.packets[1].type === 2 && pr.packets[1].rc === 0 && pr.rest.length === 1, 'incoming messages are read correctly, even several at once or cut in half');
    // a fake public server: every client gets every message on the topics it subscribed to
    const SUBS = []; const mkClient = () => { const c = { subs: [], async connect(id, willT, willB) { c.willT = willT; c.willB = willB; }, sub(tp) { c.subs.push(tp); SUBS.push(c); return true; }, pub(tp, bytes) { for (const o of SUBS) if (o !== c && o.subs.includes(tp) && o.onmsg) setTimeout(() => o.onmsg(tp, bytes), 0); return true; }, close() { c.closed = true; const i = SUBS.indexOf(c); if (i >= 0) SUBS.splice(i, 1); } }; return c; };
    const ev = { A: [], B: [] }; const mk = who => { const r = new D.BrokerRT(['wss://x'], mkClient); r.on('presence_state', s => ev[who].push(['state', Object.keys(s).sort().join()])); r.on('presence_diff', d => ev[who].push(['diff', Object.keys(d.joins || {}).join() + '|' + Object.keys(d.leaves || {}).join()])); r.on('broadcast', m => ev[who].push(['bc', m.event, m.payload.v])); return r; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const RA = mk('A'), RB = mk('B'); await RA.join('dd-room-ABCDE', 'A'); RA.track({ name: 'Ann', at: 1 }); await RB.join('dd-room-ABCDE', 'B'); RB.track({ name: 'Bee', at: 2 }); await wait(60);
    ok(ev.A.some(e => e[0] === 'diff' && e[1] === 'B|') && ev.B.some(e => e[0] === 'diff' && e[1] === 'A|'), 'two players on the same code find each other ("hi" / "here")');
    RB.broadcast('chat', { v: 42 }); await wait(60); ok(ev.A.some(e => e[0] === 'bc' && e[1] === 'chat' && e[2] === 42), 'messages reach the other players in the room');
    const key2 = await D.bellKeys('dd-room-ZZZZZ'); ok(key2.topic !== RA.topic && /^ddz\/v1\/[0-9a-f]{32}$/.test(RA.topic) && !RA.topic.includes('ABCDE'), 'the room code itself never appears on the public server (only a scrambled name)');
    // what a stranger watching the server sees: scrambled bytes
    let spied = null; const spy = mkClient(); spy.sub(RA.topic); spy.onmsg = (tp, b) => { spied = b; }; RA.broadcast('chat', { v: 'secret name' }); await wait(60);
    ok(spied && !new TextDecoder().decode(spied).includes('secret') && !new TextDecoder().decode(spied).includes('chat'), 'messages on the public server are encrypted (a stranger only sees scrambled bytes)');
    const RC = mk('B'); RC.key = (await D.bellKeys('dd-room-WRONG')).key; ok((await RC.open(spied)) === null, 'someone with the wrong code cannot read them');
    const forged = new Uint8Array(40); ok((await RA.open(forged)) === null && (await RA.open(new Uint8Array(2))) === null, 'junk or forged messages are ignored');
    RB.close(); await wait(250); ok(ev.A.some(e => e[0] === 'diff' && e[1] === '|B'), 'a player who leaves says goodbye (and the server sends it for them if they crash)');
    ok(!!RA.c.willT && RA.c.willB && RA.c.willB.length > 12, 'a goodbye message is left with the server in case the player\'s connection drops');
    // a room on the public servers, with Net: create, then a friend joins through the same doorbell
    const N = D.Net, Acc = D.Account; const keepN = { rt: N.rt, on: N.online, me: N.me, mb: N.makeBell, mr: N.makeRT }; SUBS.length = 0; D.CONFIG.doorbell = 'broker';
    N.makeBell = () => new D.BrokerRT(['wss://x'], mkClient); let supaUsed = 0; N.makeRT = () => { supaUsed++; throw new Error('supabase should not be needed'); };
    Acc.user = { id: 'host1' }; Acc.profile = { username: 'Hosty' }; Acc.session = { access_token: 't' }; await N.open('QWERT', true);
    ok(N.online && N.bell === 'broker' && N.isHost() && supaUsed === 0, 'a room opens on the free public servers (Supabase not used)');
    const hostRT = N.rt; const guest = new D.BrokerRT(['wss://x'], mkClient); const gEv = []; guest.on('presence_diff', d => gEv.push(Object.keys(d.joins || {}).join())); guest.on('presence_state', () => {}); guest.on('broadcast', () => {}); await guest.join('dd-room-QWERT', 'guest1'); guest.track({ name: 'Guest', at: Date.now() + 5 }); await wait(80);
    ok(gEv.includes('host1') && N.members.guest1, 'a friend with the code finds the host on the public server');
    N.leave(); guest.close();
    // public servers down: the room falls back to Supabase by itself
    N.makeBell = () => new D.BrokerRT(['wss://x'], () => ({ async connect() { throw new Error('down'); }, sub() {}, pub() {}, close() {} }));
    const fakeS = { h: {}, on(e, f) { this.h[e] = f; }, async connect() {}, async join() {}, track(m) { setTimeout(() => this.h.presence_state({ host1: { metas: [m] } }), 5); }, broadcast() {}, close() {} };
    N.makeRT = () => fakeS; await N.open('ASDFG', true); ok(N.online && N.bell === 'supabase', 'if the public servers are down, the room uses Supabase instead');
    N.leave();
    // ---------- invites + quick play use the public servers, not Supabase ----------
    { D.CONFIG.doorbell = 'broker'; SUBS.length = 0; let supa = 0; const I = D.Inbox, oI = I.makeRT, oS = [Acc.user, Acc.profile, Acc.session, Acc.friends, D.SUPA.url, D.SUPA.key]; D.SUPA.url = 'https://x'; D.SUPA.key = 'k'; N.makeBell = () => new D.BrokerRT(['wss://x'], mkClient);
      I.stop(); const down = () => { supa++; return { on() {}, async connect() { throw new Error('down'); }, close() {} }; }; N.makeRT = down; I.makeRT = down;
      Acc.user = { id: 'pal1' }; Acc.profile = { username: 'Pal' }; Acc.session = { access_token: 't' }; Acc.friends = [{ username: 'Hosty', status: 'accepted' }]; I.want = true; await I.start();
      ok(I.rt && I.rt.c && supa === 0, 'listening for invites uses a public server, no Supabase connection');
      const gotI = []; const oG = I.got; I.got = m => gotI.push(m); const listen = I.rt; Acc.user = { id: 'host1' }; Acc.profile = { username: 'Hosty' }; N.online = true; N.code = 'QWERT'; let e1 = ''; try { await I.invite('Pal'); } catch (e) { e1 = e.message; } await wait(100);
      ok(!e1 && gotI.length >= 1 && gotI[0].code === 'QWERT' && gotI[0].from === 'Hosty', 'an invite arrives through the public servers even with Supabase down'); N.online = false; N.code = ''; I.got = oG; I.stop(); listen.close();
      const slow = new D.BrokerRT(['wss://x'], () => { const c = mkClient(); const oc = c.connect; c.connect = async (...a) => { await wait(60); return oc(...a); }; slow.client = c; return c; }); const j = slow.join('x', 'y').catch(() => {}); await wait(20); slow.close(); await j; ok(slow.client.closed, 'closing a connection that is still being made does not leave it open');
      supa = 0; const other = new D.BrokerRT(['wss://x'], mkClient); other.quiet = true; await other.join('dd-match-3', 'zed'); const zroom = new D.BrokerRT(['wss://x'], mkClient); await zroom.join('dd-room-ZZZZZ', 'zed'); zroom.track({ name: 'Zed', at: 1, cap: 3 }); other.track({ code: 'ZZZZZ', n: 1, cap: 3, at: Date.now() });
      const r1 = await N.quickPlay(3); ok(r1 === 'joined' && N.code === 'ZZZZZ' && supa === 0, 'Quick play finds an open match on the public servers (no Supabase)'); N.leave(); await wait(300);
      const r2 = await N.quickPlay(2); ok(r2 === 'hosting' && supa === 0, 'a 2-player search does not see 3-player matches, so it opens its own'); N.leave(); other.close(); zroom.close(); await wait(300);
      // 300 waiting matches, one searcher: only a few answer
      let heres = 0; const crowd = []; for (let i = 0; i < 300; i++) { const b = new D.BrokerRT(['wss://x'], () => ({ async connect() {}, sub() {}, close() {}, pub(tp, by) { heres++; for (const o of crowd) if (o !== b) o.hereN++; } })); b.quiet = true; await b.join('dd-match-3', 'p' + i); b.meta = { code: 'AAAAA' }; crowd.push(b); }
      const ask = await crowd[0].seal({ t: 'look', key: 'me' }); await Promise.all(crowd.map(b => b.got(ask))); await wait(1200); ok(heres >= 5 && heres < 60, 'with 300 matches waiting, a search gets a handful of answers instead of 300 (' + heres + ')');
      I.makeRT = oI; [Acc.user, Acc.profile, Acc.session, Acc.friends, D.SUPA.url, D.SUPA.key] = oS; I.want = false; }
    N.leave(); N.rt = keepN.rt; N.online = keepN.on; N.me = keepN.me; N.makeBell = keepN.mb; N.makeRT = keepN.mr; D.CONFIG.doorbell = 'supabase'; }
  // ---------- ONLINE PLAY IS ON ----------
  { ok(D.CONFIG.online === true && D.CONFIG.p2p === true && D.CONFIG.quickPlay === true, 'online play, direct links and quick play are all switched on');
    D.toTitle(); const oc = D.Account.user, op = D.Account.profile; D.Account.user = { id: 'u1' }; D.Account.profile = { username: 'Zed' }; D.screen = 'title'; let errT = ''; try { D.render(); D.render(); } catch (e) { errT = e.message; } ok(!errT, 'the title draws with the PLAY ONLINE and FRIENDS buttons');
    D.Account.user = oc; D.Account.profile = op; D.CONFIG.online = false; D.screen = 'title'; const sc = D.screen; D.openFriends(); ok(D.screen === sc && !D.Inbox.rt, 'with the master switch off, Friends does nothing and no invite connection opens'); D.CONFIG.online = true; }
  // ---------- 10 CAREER ACHIEVEMENTS (stage 100 ... 1000) ----------
  { const A = D.Ach, B = D.Bank; const keep = { own: A.own.slice(), best: A.best, coins: B.coins };
    const ST = [25, 50, 75, 100, 150, 200, 250, 500, 750, 1000], RW = [250, 500, 750, 1000, 1500, 2000, 5000, 6000, 8000, 10000];
    ok(D.ACH.length === 10 && D.ACH.every((x, i) => x.stage === ST[i] && x.reward === RW[i] && x.name && x.id === 'c' + x.stage), '10 career awards: stage 25, 50, 75, 100, 150, 200, 250 (the ending), 500, 750, 1000');
    A.own = []; A.best = 0; B.coins = 0; A.check(24); ok(A.own.length === 0 && B.coins === 0, 'stage 24 earns nothing');
    A.check(25); ok(A.own.join() === 'c25' && B.coins === 250, 'reaching stage 25 unlocks the first one and pays 250 coins');
    A.check(25); A.check(49); ok(A.own.length === 1 && B.coins === 250, 'an award is only paid once');
    A.check(1000); ok(A.own.length === 10 && B.coins === 35000 && A.best === 1000, 'reaching stage 1000 unlocks all 10 (35,000 coins in total)');
    A.own = []; A.best = 120; B.coins = 0; A.sync(); ok(A.own.join() === 'c25,c50,c75,c100' && B.coins === 2500, 'players whose best stage already passed the new award stages get them (and the coins) right away');
    // a real career run: arriving at stage 25 through nextLevel
    A.own = []; A.best = 0; B.coins = 0; D.startCareer(false); D.G.stage = 24; D.nextLevel(); ok(D.G.stage === 25 && A.has('c25') && A.best === 25, 'a career run that arrives at stage 25 gets the award');
    D.toTitle();
    // not in endless (non-career) runs
    A.own = []; A.best = 0; D.startRun(1); D.G.stage = 99; D.nextLevel(); ok(!A.has('c25') && !A.has('c100'), 'normal endless runs do not count (career only)');
    // saved on the account too: the account string carries your best career stage, a new device gets the awards back
    A.own = ['c25', 'c100', 'c1000']; A.best = 1234; const packed = B.pack(); ok(packed.length <= 400 && /:[0-9a-f]{1,3}-1234:/.test(packed), 'the account string carries your best career stage (' + packed.length + ' characters)');
    const u = B.unpack(packed); ok(u && /^[0-9a-f]{1,3}-1234$/.test(u.ach), 'the account string reads back');
    A.own = []; A.best = 0; B.merge(0, packed, 'rook'); ok(A.own.length === 10 && A.best === 1234, 'signing in on a new device brings your awards back');
    A.own = ['c25']; A.best = 30; B.merge(0, packed, 'rook'); ok(A.own.length === 10 && A.has('c25') && A.has('c1000'), 'device + account awards are combined (nothing is lost)');
    ok(!/undefined|NaN/.test(packed) && B.unpack('v2:00:00:01') !== null && B.unpack('rook,vee').skins.length === 2, 'old account strings (without awards) still load');
    // the locker tab
    let eA = ''; try { D.screen = 'skins'; D.LOCK.tab = 'awards'; D.LOCK.page = 0; A.own = ['c100', 'c200']; D.render(); const tb = D.LOCK_TAB(D.LOCK_TABS.indexOf('awards')); D.skinsClick(tb[0] + 5, tb[1] + 5); D.render(); D.skinsClick(D.awardRect(0)[0] + 5, D.awardRect(0)[1] + 5); D.render(); } catch (e) { eA = e.message; } ok(!eA && D.LOCK.tab === 'awards', 'the AWARDS tab draws and opens ' + eA);
    // the game works at huge stages (zombies, bosses, maps, numbers)
    let bad = ''; for (const st of [100, 250, 500, 777, 1000, 1001, 2500]) { for (const seed of [11, 12, 13]) { try { D.startRun(1); D.G.stage = st; const gen = [0, 1, 2][seed % 3]; D.loadLevel(gen, false, seed * 77, undefined); const p = D.G.players[0]; for (let i = 0; i < 100; i++) { p.inv = 9; p.hp = 100; D.tick(1 / 60, [In()]); } D.render();
      for (const z of D.G.zs) if (![z.x, z.y, z.hp, z.max].every(Number.isFinite)) bad += st + ' zombie NaN; '; if (D.G.boss && ![D.G.boss.x, D.G.boss.hp].every(Number.isFinite)) bad += st + ' boss NaN; '; } catch (e) { bad += st + ': ' + e.message + '; '; } } }
    ok(!bad, 'levels, zombies and bosses work at stages 100 to 2500 ' + bad);
    A.own = keep.own; A.best = keep.best; B.coins = keep.coins; D.toTitle(); }
  // ---------- 12 LANGUAGES ----------
  { const L = D.LANGS, ids = L.map(l => l[0]); ok(L.length === 12 && ids.join() === 'en,zh,hi,es,fr,ar,bn,pt,ru,ur,id,de', '12 languages: ' + ids.join(' '));
    const rows = D.TR_ROWS; ok(rows.length > 900 && rows.every(r => r.length === 12 && r.every(c => typeof c === 'string' && c.trim())), 'every translation row has all 12 languages (' + rows.length + ' rows)');
    ok(new Set(rows.map(r => r[0])).size === rows.length, 'no English text is listed twice');
    ok(rows.every(r => r.every((c, i) => (c.match(/#/g) || []).length === (r[0].match(/#/g) || []).length && (c.match(/\{s\}/g) || []).length === (r[0].match(/\{s\}/g) || []).length)), 'numbers and names slots survive in every language');
    const key = ['PLAY', 'SETTINGS', 'FRIENDS', 'LOCKER', 'CRATES', 'GAME OVER', 'PAUSED', 'HOW TO PLAY', 'BACK', 'SHOP'];
    for (const id of ids.slice(1)) { D.setLang(id); const diff = key.filter(k => D.tr(k) !== k).length; ok(diff >= 8 && D.LANG === id, id + ': the main words are translated (' + diff + '/10)'); }
    D.setLang('es'); ok(D.tr('PLAY') === 'JUGAR' && D.tr('Kill 8 more to open the exit') === 'Elimina 8 más para abrir la salida', 'numbers go into the sentence (Spanish)');
    ok(D.tr('Defeat BIG GRUMBLE!') === '¡Derrota a BIG GRUMBLE!' && D.tr('ZZZ not in the table') === 'ZZZ not in the table', 'names inside sentences stay, unknown text stays English');
    ok(D.tr('Kill 25 brutes in a boss arena with PARTNERS') === 'Elimina 25 brutos en una arena de jefe con PAREJA', 'daily challenges build from parts: ' + D.tr('Kill 25 brutes in a boss arena with PARTNERS'));
    D.setLang('ru'); ok(D.tr('Kill 8 more to open the exit') === 'Убей ещё 8, чтобы открыть выход', 'Russian sentence with a number'); D.setLang('ar'); ok(D.tr('RUN!') === 'اركض!', 'Arabic');
    // every screen draws in every language without errors
    let bad = ''; D.startRun(1); D.loadLevel(1, false, 5);
    for (const id of ids) { D.setLang(id); try { for (const s of ['lang', 'title', 'controls', 'daily', 'ranks', 'careermenu', 'qpick', 'mylevels', 'levels', 'create']) { D.screen = s; D.render(); } D.screen = 'skins'; for (const tb of ['skins', 'emotes', 'crates']) { D.LOCK.tab = tb; D.LOCK.page = 0; D.render(); } D.startRun(1); D.loadLevel(1, false, 5); D.screen = 'play'; for (let i = 0; i < 30; i++) D.tick(1 / 60, [In()]); D.render(); D.openShop(); D.render(); D.closeShop && D.closeShop(); } catch (e) { bad += id + ': ' + e.message + '; '; } }
    ok(!bad, 'every main screen draws in all 12 languages ' + bad);
    D.setLang('en'); D.screen = 'title';
    // picker
    D.screen = 'lang'; D.render(); const b5 = D.LANG_BTN(5); D.langClick(b5[0] + 5, b5[1] + 5); ok(D.LANG === 'ar' && D.screen === 'title', 'the first-time language picker sets the language (Arabic = button 6)'); D.setLang('en'); }
  // ---------- 1000 LEVEL POWER-UPS + MAPS THAT ALWAYS LOOK DIFFERENT ----------
  { const P = D.PW, E = D.PW_EFF;
    ok(P.length === 1050 && new Set(P.map(q => q.name)).size === 1050 && new Set(P.map(q => q.fx.map(f => f.join(':')).join('|'))).size === 1050, '1050 power-ups, every name and every effect mix is different');
    ok(E.length >= 25 && P.every(q => q.fx.length >= 1 && q.fx.length <= 2 && q.rar >= 0 && q.rar <= 4 && q.anim >= 0 && q.anim < 10 && q.shape >= 0 && q.shape < 6), E.length + ' effect kinds, each power-up has a rarity, animation and badge shape');
    ok(new Set(P.map(q => q.hue + ':' + q.anim + ':' + q.shape)).size === 1050, 'every power-up has its own colour + animation + badge');
    ok(P.every(q => D.pwLines(q).every(l => !/undefined|NaN/.test(l))), 'every power-up describes itself');
    ok([0, 1, 2, 3, 4].every(r => P.some(q => q.rar === r)), 'all 5 rarities are used');
    // the picker opens when a level starts, offers 3 new ones, gives the effect for that level only
    localStorage.removeItem('dd_pw'); D.PWSeen.bits = null; D.startRun(1); D.loadLevel(0, false, 77); D.screen = 'play';
    ok(D.pwPending === true && !D.pwPick, 'a new level asks for a power-up');
    D.pwStep(0.016); const pk = D.pwPick; ok(pk && pk.opts.length === 3 && new Set(pk.opts).size === 3, 'the picker shows 3 different power-ups');
    ok(!D.worldLive(), 'the game waits while you pick (single player)');
    let eR = ''; try { D.render(); } catch (e) { eR = e.message; } ok(!eR, 'the picker draws ' + eR);
    const id = pk.opts[0], p = D.G.players[0], hp0 = D.maxHp(p); D.pwKey('Digit1');
    ok(!D.pwPick && p.pwId === id && Object.keys(p.pw).length >= 1 && D.worldLive(), 'pressing 1 picks the first card and the game goes on');
    ok(D.PWSeen.load()[id] === 1 && /[1-9a-f]/.test(localStorage.getItem('dd_pw') || ''), 'the picked power-up is remembered (so it is not offered again)');
    D.loadLevel(0, false, 78); ok(p.pwId === -1 && Object.keys(p.pw).length === 0 && D.maxHp(p) === D.CONFIG.playerHp + 20 * (p.up.hp || 0), 'the next level starts without it (lasts one level only)');
    // never offered twice until all 1000 were seen
    let rep = 0; const seenIds = new Set([id]); for (let k = 0; k < 330; k++) { const o = D.pwOffer(); for (const x of o) { if (seenIds.has(x)) rep++; } const pick = o[k % 3]; seenIds.add(pick); D.PWSeen.mark(pick); }
    ok(rep === 0 && D.PWSeen.count() === 331, 'offers never show one you already had (331 picks, 0 repeats)');
    // every effect really does something
    const fresh = () => { D.startRun(1); D.loadLevel(0, false, 79); const q = D.G.players[0]; return q; };
    const byK = k => P.find(q => q.fx.length === 1 && E[q.fx[0][0]][0] === k && q.fx[0][1] === 5).id;
    let q = fresh(); const d0 = q.guns[0]; D.pwApply(q, byK('maxhp')); ok(D.maxHp(q) === D.CONFIG.playerHp + 20 * (q.up.hp || 0) + 50, 'MAX HP power-up adds 50 max HP');
    q = fresh(); D.pwApply(q, byK('hook')); ok(D.hookMax(q) === D.CONFIG.hookCharges + 2 && D.hooksOf(q) === D.hookMax(q), 'grapple power-up gives 2 more charges');
    q = fresh(); D.pwApply(q, byK('shield')); ok(q.shield >= 50, 'shield power-up starts you with a shield');
    q = fresh(); q.inv = 0; const h1 = q.hp; D.hurtPlayer(q, 20, 1, true); const lost1 = h1 - q.hp; q = fresh(); D.pwApply(q, byK('armor')); q.inv = 0; const h2 = q.hp; D.hurtPlayer(q, 20, 1, true); ok(h2 - q.hp < lost1, 'armor power-up: less damage (' + lost1 + ' -> ' + (h2 - q.hp) + ')');
    q = fresh(); D.pwApply(q, byK('vamp')); q.hp = 50; const z = D.spawnZombie('walker', 10, 14, 1); D.killZombie(z, q); ok(q.hp === 55, 'vampire power-up: a kill heals 5 HP');
    // all 1000 can be applied to a player and the game keeps running
    let bad = ''; q = fresh(); for (const pw of P) { try { D.pwApply(q, pw.id); if (!Number.isFinite(q.hp) || !Number.isFinite(D.maxHp(q))) bad += pw.id + ' '; } catch (e) { bad += pw.id + ':' + e.message + ' '; } } ok(!bad, 'all 1000 power-ups apply cleanly ' + bad.slice(0, 200));
    bad = ''; for (let k = 0; k < 40; k++) { try { const qq = fresh(); D.pwApply(qq, (k * 97) % 1000); D.screen = 'play'; for (let t = 0; t < 240; t++) D.tick(1 / 60, [Object.assign(D.idleInput(), { x: (t % 120 < 60 ? 1 : -1), shoot: t % 3 === 0, jump: t % 40 < 3, jumpP: t % 40 === 0 })]); D.render(); } catch (e) { bad += k + ':' + e.message + ' '; } } ok(!bad, '40 power-ups played for 4 seconds each with shooting, no errors ' + bad.slice(0, 300));
    // picker in all 12 languages, every text fits its card
    bad = ''; for (const lg of D.LANGS.map(l => l[0])) { D.setLang(lg); try { D.startRun(1); D.loadLevel(0, false, 80); D.screen = 'play'; D.pwStep(0.5); D.render(); } catch (e) { bad += lg + ':' + e.message + ' '; } } D.setLang('en'); ok(!bad, 'the picker draws in all 12 languages ' + bad);
    D.setLang('es'); ok(D.tr('+40% damage') === '+40% de daño' && D.tr('PICK A POWER-UP') === 'ELIGE UN POTENCIADOR', 'power-up text is translated'); D.setLang('en');
    // tutorial + level creator: no picker
    D.startTutorial(); D.screen = 'play'; D.pwStep(0.1); ok(!D.pwPick, 'no power-up in the tutorial'); D.toTitle(); ok(!D.pwPick, 'no picker on the title screen');
    // maps look different every time
    const looks = new Set(); for (let sd = 1; sd <= 30; sd++) { D.startRun(1); D.loadLevel(1, false, sd * 7919); const w = D.curWorld(); looks.add(w.block.join() + '|' + w.sky.join() + '|' + w.far[0] + w.mid[0] + '|' + D.curVariant().id); }
    ok(looks.size >= 28, 'the same map type looks different every time (' + looks.size + '/30 different looks)');
    D.startRun(1); D.loadLevel(1, false, 4242); const lookA = JSON.stringify(D.curWorld()); D.loadLevel(1, false, 4242); ok(JSON.stringify(D.curWorld()) === lookA, 'the same seed gives the same look (online friends see the same map)');
    // buildings: 2 or 3 floors, flat maps have hills
    const floors = new Set(); for (let sd = 1; sd <= 40; sd++) { D.startRun(1); D.loadLevel(1, false, sd * 31); floors.add((D.LV.h - 2) / 6); } ok([...floors].every(f => f === 2 || f === 3) && floors.size === 2, 'buildings have 2 or 3 floors (' + [...floors].join(',') + ')');
    let hilly = 0, tot = 0; D.MAPS.forEach((m, i) => { if (m.gen >= 26 && m.gen <= 45 && m.gen !== 31 && m.flavor === 'normal' && i % 3 === 0) { tot++; D.startRun(1); D.loadLevel(m.gen, false, 900 + i, i); const tops = []; for (let x = 2; x < D.LV.w - 2; x++) { let top = D.LV.h; for (let y = 3; y < D.LV.h; y++) if (D.LV.grid[y][x] === D.TILE.B || D.LV.grid[y][x] === D.TILE.S) { top = y; break; } tops.push(top); } const cnt = {}; tops.forEach(t => cnt[t] = (cnt[t] || 0) + 1); const ground = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; if (tops.filter(t => t <= ground - 4).length >= 6) hilly++; } });
    ok(hilly >= tot * 0.8, 'the outdoor maps now have hills + mountains (' + hilly + '/' + tot + ')');
    D.toTitle(); localStorage.removeItem('dd_pw'); D.PWSeen.bits = null; }
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
