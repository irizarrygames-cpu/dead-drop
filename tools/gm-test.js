// Headless test for the "cool levels" things (traps, moving platforms, ropes, secrets, stars, checkpoints). Usage: node tools/gm-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.requestAnimationFrame = () => {};
let seed = 11; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>')[1].split('</script>')[0]);
const D = window.DD, T = D.T; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
D.CONFIG.randomMaps = false;
const gms = () => D.LV.gm || [];
const zN = () => D.LV.ents.filter(e => e.k === 'z' && !D.ZTYPES[e.type].static).length;
const grid = () => D.LV.grid.map(r => r.join(',')).join('|');
const load = (m, stage, sd) => { D.G.stage = stage; D.loadLevel(D.MAPS[m].gen, false, sd, m); D.screen = 'play'; };
const run = (n, inp) => { for (let i = 0; i < n; i++) D.tick(1 / 60, [Object.assign(D.idleInput(), inp ? inp(i) : {})]); };
D.startRun(1); D.screen = 'play';
// ---------- every map ----------
{ let levels = 0, withTraps = 0, withStars = 0, few = [], bad = [], kinds = {}, changed = [], errs = [];
  for (let m = 0; m < D.MAPS.length; m++) { if (D.MAPS[m].gen === 2) continue; const stage = [1, 7, 15][m % 3];
    try { load(m, stage, 1000 + m); } catch (e) { errs.push(m + ' ' + e.message); continue; } levels++;
    const g = gms(); if (g.some(q => D.GM_TRAPS.includes(q.k))) withTraps++; if (g.filter(q => q.k === 'star').length === 3) withStars++;
    for (const q of g) { kinds[q.k] = (kinds[q.k] || 0) + 1; if (![q.x, q.y, q.hh].every(Number.isFinite) || q.x < 0 || q.x > D.LV.w * T) bad.push(m + ':' + q.k); }
    if (!D.LV.boss && zN() < 5) few.push(D.MAPS[m].name + ' ' + zN());
    if (m % 7 === 0) { const a = grid(), z = zN(); D.CONFIG.gimmicks = false; load(m, stage, 1000 + m); if (grid() !== a) changed.push(m); D.CONFIG.gimmicks = true; } }
  ok(!errs.length, levels + ' levels load ' + errs.slice(0, 3));
  ok(withTraps > levels * 0.85, 'almost every level has traps (' + withTraps + '/' + levels + ')');
  ok(withStars > levels * 0.7, 'most levels have 3 stars (' + withStars + '/' + levels + ')');
  ok(!few.length, 'every level has at least 5 zombies ' + few.slice(0, 5));
  ok(!bad.length, 'every thing sits inside the level ' + bad.slice(0, 5));
  ok(!changed.length, 'the things never change the walls or floors, so every level stays possible ' + changed.slice(0, 5));
  const missing = D.GM_KINDS.filter(k => !kinds[k]); ok(!missing.length, 'every kind shows up somewhere ' + JSON.stringify(kinds) + ' missing ' + missing);
}
// ---------- same seed = same things; early stages gentle; losing twice eases ----------
{ const sig = () => JSON.stringify(gms().map(g => [g.k, g.tx, g.ty, +g.ph.toFixed(4)]));
  load(0, 12, 55); const a = sig(); load(0, 12, 55); ok(sig() === a, 'the same seed puts the same things in the same places (online friends)');
  let early = 0, late = 0, eased = 0; const types = new Set(); for (let m = 0; m < 300; m += 6) { if (D.MAPS[m].gen === 2) continue; load(m, 2, m); const e = gms().filter(g => D.GM_TRAPS.includes(g.k)); early += e.length; e.forEach(g => types.add(g.k)); load(m, 15, m); late += gms().filter(g => D.GM_TRAPS.includes(g.k)).length; D.GmFail.lose(15); D.GmFail.lose(15); load(m, 15, m); eased += gms().filter(g => D.GM_TRAPS.includes(g.k)).length; D.GmFail.win(15); }
  ok(early < late * 0.6 && [...types].every(k => ['saw', 'fire', 'jet'].includes(k)), 'early stages: only a few easy traps (' + early + ' vs ' + late + ' later: ' + [...types] + ')');
  ok(eased < late * 0.8, 'after losing a stage twice there are fewer traps (' + eased + ' vs ' + late + ')');
  ok(!D.GmFail.eased(15), 'winning the stage resets it'); }
// ---------- every trap hurts sometimes and is safe sometimes ----------
const flat = () => { load(0, 15, 9); D.LV.gm = []; const L = D.LV, g = L.grid; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) g[y][x] = (y >= L.h - 3 || x === 0 || x === L.w - 1) ? D.TILE.B : D.TILE.E; D.G.zs = []; D.G.items = []; return L.h - 4; };
{ const ty = flat();
  for (const k of D.GM_TRAPS) { const g = D.gmMake(k, 14, ty, { ph: 0.3, sp: 1, dir: 1 }); let hit = 0, safe = 0, cleanSpot = false;
    for (let t = 0; t < 20; t += 1 / 30) { if (D.gmHurts(g, t, g.x - 11, g.y - 54, 22, 54) || D.gmHurts(g, t, g.x - 60, g.y - 54, 22, 54)) hit++; else safe++; }
    ok(hit > 3 && safe > 60, k + ': dangerous now and then, passable the rest of the time (' + hit + '/' + safe + ')'); } }
// ---------- you and the moving things ----------
const put = (x, y) => { const p = D.G.players[0]; Object.assign(p, { x: x - p.w / 2, y: y - p.h - 0.5, vx: 0, vy: 0, inv: 0, onGround: false, drop: 0 }); D.gmReset(p); return p; };
{ const ty = flat(), floor = (ty + 1) * T; D.G.stage = 3;
  const one = (k, o) => { const g = D.gmMake(k, 14, ty, Object.assign({ ph: 0, sp: 1, dir: 1 }, o)); D.LV.gm = [g]; D.G.lvT = 0; return g; };
  let g = one('mover'); { const [lx, top, w] = D.gmPlats(g, 0)[0]; const p = put(lx + w / 2, top - 4); p.vy = 50; run(60); const q = D.gmPlats(g, D.G.lvT)[0]; ok(Math.abs(p.y + p.h - q[1]) < 3 && p.onGround, 'you ride the moving platform up and down'); const y0 = p.y; run(8, () => ({ jump: true, jumpP: true })); ok(p.y < y0 - 20, 'and can jump off it'); }
  g = one('mover', { ax: 3 * T, ay: 0 }); g.cy = floor - 2 * T; { const [lx, top, w] = D.gmPlats(g, 0)[0]; const p = put(lx + w / 2, top - 4); p.vy = 50; run(90); const q = D.gmPlats(g, D.G.lvT)[0]; ok(Math.abs(p.x + p.w / 2 - (q[0] + T)) < T && p.onGround, 'a sideways platform carries you'); }
  g = one('blink'); { const [lx, top] = D.gmPlats(g, 0)[0]; const p = put(lx + 18, top - 4); p.vy = 50; run(30); ok(Math.abs(p.y + p.h - top) < 3, 'you can stand on a blinking block'); run(150); ok(p.y + p.h > top + 20, 'and fall when it blinks away'); }
  g = one('seesaw'); { const p = put(g.x + 1.4 * T, g.cy - 6); p.vy = 50; run(50); ok(p.onGround && g.a > 0.1, 'the seesaw tips under you'); }
  g = one('mushroom'); { const p = put(g.x, floor - 40); p.vy = 100; let top = 1e9; run(50, () => { top = Math.min(top, p.y); return {}; }); ok(top < floor - 6 * T, 'the mushroom bounces you high (' + Math.round((floor - top) / T) + ' tiles)'); }
  g = one('launch'); { const p = put(g.x, floor); p.onGround = true; const x0 = p.x; run(90); ok(p.x > x0 + 5 * T, 'the launch cannon shoots you forward (' + Math.round((p.x - x0) / T) + ' tiles)'); }
  g = one('arrow'); { const p = put(g.x, floor); p.onGround = true; const x0 = p.x; run(30); ok(p.x > x0 + 3 * T, 'the speed arrow zooms you forward'); }
  g = one('rope'); { const [ex, ey] = D.gmRopeEnd(g, 0); const p = put(ex, ey + 30); run(2); ok(p.onRope === g, 'you grab the rope in the air'); run(30); const [a, b] = D.gmRopeEnd(g, D.G.lvT); ok(Math.abs(p.x + p.w / 2 - a) < 12, 'and swing with it'); run(1, () => ({ jumpP: true, jump: true })); run(10, () => ({ jump: true })); ok(!p.onRope && p.y + 12 < b - 10, 'JUMP lets go and throws you up'); }
  g = one('bonk', { prize: 'coins' }); { const p = put(g.x, floor); p.onGround = true; const c0 = D.G.coins; run(1); run(25, i => ({ jump: true, jumpP: i === 0 })); ok(g.used && D.G.coins > c0, 'hitting a bonk block from below gives a prize'); }
  g = one('secret'); { const s = D.gmMake('star', 14, ty, {}); s.sx = g.x; s.sy = floor - 2.1 * T - 20; s.hidden = g; D.LV.gm.push(s); const p = put(g.x, floor); run(3); ok(!s.got, 'a hidden star cannot be taken before the secret is found'); const c0 = D.G.coins; D.G.bullets.push({ x: g.x, y: floor - 3 * T, vx: 1, vy: 0, life: 0.5, dmg: 1, hitSet: [], owner: p }); run(2); ok(g.open && D.G.coins > c0, 'shooting the cracked wall opens the secret'); put(g.x, floor - 2.1 * T - 2); run(2); ok(s.got, 'and then the star is yours'); }
  { D.LV.gm = []; const c0 = D.G.coins; for (let i = 0; i < 3; i++) { const s = D.gmMake('star', 14 + i * 4, ty, {}); s.sx = s.x; s.sy = floor - 30; D.LV.gm.push(s); } for (let i = 0; i < 3; i++) { put((14 + i * 4 + 0.5) * T, floor); run(2); } ok(D.LV.gm.every(s => s.got) && D.G.coins - c0 >= 3 * 6 + 31, 'all 3 stars pay a bonus (+' + (D.G.coins - c0) + ' coins)'); }
  g = one('flag'); { const p = put(g.x, floor); run(2); ok(g.on && p.cp, 'touching the flag saves a checkpoint'); put(g.x + 8 * T, floor); p.cp = { x: g.x - p.w / 2, y: floor - 55 }; p.hp = 1; p.shield = 0; p.petRev = 0; p.petGuard = 0; p.phoenix = false; D.hurtPlayer(p, 500, 1, true); ok(!p.dead && p.hp > 20 && Math.abs(p.x + p.w / 2 - g.x) < 2, 'dying after the flag puts you back at it'); p.inv = 0; p.hp = 1; D.hurtPlayer(p, 500, 1, true); ok(p.dead, 'only once per level'); }
  load(0, 15, 9); flat(); g = one('saw', {}); { const z = D.spawnZombie('walker', 14, ty + 1, 1); const hp = z.hp; D.G.players[0].inv = 99; put((14 + 6.5) * T, floor); D.G.players[0].inv = 99; run(240); ok(z.dead || z.hp < hp, 'zombies get hurt by traps too'); }
  g = one('saw', {}); { const p = put(g.x, floor); p.onGround = true; p.hp = 100; let hurt = false; run(240, () => { if (p.hp < 100) hurt = true; return {}; }); ok(hurt && p.hp > 40 && !p.dead, 'a trap takes a bite of health, never all of it (' + Math.round(p.hp) + ' left after 4 s of standing in it)'); } }
// ---------- level creator ----------
{ const d = D.newLevelData ? D.newLevelData() : null; const base = d || { v: 1, w: 60, theme: 'sky', tiles: '.'.repeat(60 * 15) + '#'.repeat(60 * 2), ents: [['s', 3, 14], ['x', 55, 14]], o: {} };
  const rows = base.tiles.length / base.w; base.ents = base.ents.concat(D.GM_KINDS.map((k, i) => ['g', 8 + i * 2, rows - 3, k]));
  const c = D.cleanLevelData(base); ok(c && c.ents.filter(e => e[0] === 'g').length === D.GM_KINDS.length, 'the level creator keeps every gadget');
  ok(c && !D.cleanLevelData(Object.assign({}, base, { ents: [['g', 5, 5, 'nuke']] })).ents.length, 'a made-up gadget from the internet is thrown away');
  let err = ''; try { D.playCustom(base, 'test', { name: 'g' }); D.screen = 'play'; for (let i = 0; i < 300; i++) { D.tick(1 / 60, [Object.assign(D.idleInput(), { x: 1, jump: i % 40 < 10, jumpP: i % 40 === 0 })]); if (i % 30 === 0) D.render(); } } catch (e) { err = e.stack; }
  ok(!err && gms().length === D.GM_KINDS.length, 'a level with all of them plays ' + err.slice(0, 300)); D.toTitle(); }
// ---------- random play ----------
{ let err = [], n = 0; D.startRun(1); for (let m = 0; m < D.MAPS.length; m += 11) { try { load(m, 1 + m % 30, m * 3); const p = D.G.players[0]; for (const g of gms().slice(0, 12)) { put(g.x, g.y); p.inv = 99; for (let i = 0; i < 40; i++) { p.hp = 100; D.tick(1 / 60, [Object.assign(D.idleInput(), { x: Math.sin(i / 7) > 0 ? 1 : -1, jump: i % 23 < 8, jumpP: i % 23 === 0, shoot: i % 5 === 0 })]); } D.screen = 'play'; D.render(); n++; if (![p.x, p.y].every(Number.isFinite)) throw new Error('NaN at ' + g.k); } } catch (e) { err.push(D.MAPS[m].name + ': ' + e.message); } } ok(!err.length, 'played next to ' + n + ' things on many maps, no errors ' + err.slice(0, 3)); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
