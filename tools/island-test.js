// Island maps: every map is a fresh random chain of islands that can always be finished. Usage: node tools/island-test.js [seeds]
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const L = {};
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener: (e, f) => { (L[e] = L[e] || []).push(f); }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => { t[k] = v; return true; } });
const store = {}, ctx = { console, setTimeout, clearTimeout, queueMicrotask, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener: (e, f) => { (L[e] = L[e] || []).push(f); }, innerWidth: 960, innerHeight: 540, devicePixelRatio: 1,
  document: { getElementById: el, createElement: el, addEventListener() {}, documentElement: el(), head: el(), body: el(), fonts: noop }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, navigator: { language: 'en' }, location: { search: '', hostname: 'x' }, performance };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext('(function(){' + SRC + '\n})();', ctx);
const D = ctx.DD; D.CONFIG.askDifficulty = false;
D.toTitle(); D.startRunNow(1);
const SEEDS = +process.argv[2] || 1, T = 40;
const ids = []; D.MAPS.forEach((m, i) => ids.push(i));
let hard = [], notIsle = [], errs = [], noExit = [], noZ = [], fallT = [], count = 0, widths = new Set(), tops = new Set();
for (let s = 0; s < SEEDS; s++) for (const id of ids) {
  const stage = D.MAPS[id].gen === 2 ? 5 * (1 + (id % 6)) : 1 + ((id + s * 3) % 14);
  try {
    D.G.stage = stage; D.loadLevel(D.MAPS[id].gen, false, 1000 + id * 31 + s * 977, id); const LV = D.LV; count++;
    if (!LV.islands) { notIsle.push(id); continue; }
    if (LV.hard) hard.push(id + ':' + LV.hard);
    if (!LV.boss && !(LV.exitX < LV.w * T && LV.exitY !== undefined)) noExit.push(id);
    if (!LV.boss && D.G.zs.length < 2) noZ.push(id);
    if (!LV.boss) for (const I of LV.islands) { widths.add(I.w); tops.add(I.y); }
  } catch (e) { errs.push(id + ' ' + e.message); }
}
ok(!errs.length, count + ' maps load (all ' + D.MAPS.length + ' map names, ' + SEEDS + ' seed(s)) ' + errs.slice(0, 4).join(' | '));
ok(!notIsle.length, 'every normal level and boss arena is made of islands ' + notIsle.slice(0, 5));
ok(!hard.length, 'every island level can be finished with normal jumps (no grapple needed) ' + hard.slice(0, 8));
ok(!noExit.length && !noZ.length, 'every level has an exit flag and zombies ' + noExit.slice(0, 5) + ' / ' + noZ.slice(0, 5));
ok(widths.size > 10 && tops.size > 12, 'islands come in many sizes (' + widths.size + ') at many heights (' + tops.size + ')');
const snap = (seed) => { D.Net.online = true; D.G.stage = 4; D.loadLevel(0, false, seed, 0); D.Net.online = false; return JSON.stringify([D.LV.grid, D.LV.ents, D.LV.islands, D.LV.sub]); };
ok(snap(5) === snap(5), 'the same seed gives the same islands (online friends see the same map)');
ok(new Set([1, 2, 3, 4, 5, 6].map(snap)).size === 6, 'a different seed gives a completely different map');
// zombies know how to reach you: the path finder reaches nearly every island top from the start island
{ let bad = [], tot = 0; for (let s = 0; s < 40; s++) { D.G.stage = 6; D.loadLevel(0, false, 500 + s, s * 30 % D.MAPS.length); if (D.LV.boss) continue; const nv = D.G.nav.light, w = D.LV.w, start = (D.LV.start[1] - 1) * w + D.LV.start[0], seen = new Set([start]), q = [start];
    while (q.length) { const a = q.pop(); for (const b of nv.fwd[a]) if (!seen.has(b)) { seen.add(b); q.push(b); } }
    for (const I of D.LV.islands) { tot++; let hit = false; for (let x = I.x; x < I.x + I.w && !hit; x++) hit = seen.has((I.y - 1) * w + x); if (!hit) bad.push(s + ':' + I.x + ',' + I.y); } }
  ok(bad.length <= tot * 0.02, 'zombies can walk, climb and jump to the islands (' + (tot - bad.length) + ' / ' + tot + ') ' + bad.slice(0, 5)); }
// falling costs 35 and puts you back on the last island; no checkpoints
{ D.CONFIG.calmer = true; D.toTitle(); D.startRunNow(1); D.G.stage = 6; D.loadLevel(0, false, 77, 0); const p = D.G.players[0]; D.G.zs.length = 0; for (let i = 0; i < 30; i++) D.tick(1 / 60, [D.readInput(0)]);
  p.cls = null; p.pet = null; p.petfx = {}; p.petGuard = 0; p.shield = 0; p.up.armor = 0; p.pw = {}; const sx = p.safe.x, sy = p.safe.y, h0 = p.hp; p.inv = 0; p.x = sx; p.y = D.LV.h * T + 200; D.tick(1 / 60, [D.readInput(0)]);
  ok(h0 - p.hp === 35 && Math.abs(p.x - sx) < 4 && Math.abs(p.y - sy) < 30, 'falling costs 35 health (' + (h0 - p.hp) + ') and puts you back on your island');
  let flags = 0; for (let s = 0; s < 60; s++) { D.G.stage = 12; D.loadLevel(0, false, 900 + s, s); flags += (D.LV.gm || []).filter(g => g.k === 'flag').length; } ok(!flags, 'no checkpoint flags in any level');
  p.hp = 1; p.inv = 0; p.cp = { x: 0, y: 0 }; D.hurtPlayer(p, 50, 0, true); ok(p.dead || p.downed, 'there is no checkpoint revive'); }
{ let err = ''; try { for (let s = 0; s < 12; s++) { D.toTitle(); D.startRunNow(1); D.G.stage = 1 + s; D.loadLevel(0, false, s + 3, (s * 71) % D.MAPS.length); for (let i = 0; i < 120; i++) { D.tick(1 / 60, [D.readInput(0)]); if (i % 30 === 0) D.render(); } } } catch (e) { err = e.message; } ok(!err, 'island levels run and draw ' + err); }
// three hearts when playing alone; groups keep reviving each other
{ const die = () => { const p = D.G.players[0]; p.inv = 0; p.petRev = 0; p.phoenix = false; p.cls = null; p.petfx = {}; p.petGuard = 0; p.shield = 0; D.hurtPlayer(p, 9999, 0, true); for (let i = 0; i < 260 && D.G.deadT > 0; i++) D.tick(1 / 60, [D.readInput(0)]); return p; };
  D.Bank.cls = null; D.Bank.pet = null; D.toTitle(); D.startRunNow(1); D.pwPick = null; D.pwPending = false; for (let i = 0; i < 20; i++) D.tick(1 / 60, [D.readInput(0)]);
  ok(D.hearts() && D.G.lives === 3, 'playing alone starts with 3 hearts'); let p = die(); ok(D.screen === 'play' && D.G.lives === 2 && !p.dead && p.hp === D.maxHp(p), 'first death: one heart gone, back on your feet with full health');
  p = die(); ok(D.screen === 'play' && D.G.lives === 1, 'second death: last heart'); let err = ''; try { D.render(); } catch (e) { err = e.message; } ok(!err, 'the hearts draw ' + err);
  p = die(); ok(D.screen === 'over' && D.G.lives === 0, 'third death: game over');
  D.G.endT = 1; D.onKey('Space'); D.onKey('KeyR'); ok(D.screen === 'over', 'there is no TRY AGAIN any more'); err = ''; try { D.render(); } catch (e) { err = e.message; } ok(!err, 'the game over screen draws ' + err);
  D.onKey('Enter'); ok(D.screen === 'title', 'ENTER goes to the menu');
  D.startRunNow(2); D.pwPick = null; D.pwPending = false; ok(!D.hearts() && !D.soloOver(), 'with a group there are no hearts: you revive each other'); D.toTitle(); }
// boss fights: rocks overhead to grapple, everywhere in the arena
{ let bad = [], n = 0, few = 99; D.MAPS.forEach((m, id) => { if (m.gen !== 2) return; for (let s = 0; s < 3; s++) { D.G.stage = 5; D.loadLevel(2, false, 400 + s * 71 + id, id); const L = D.LV; if (!L.islands) continue; n++;
      const rocks = L.islands.filter(i => i.rock); few = Math.min(few, rocks.length);
      for (let x = 3; x < L.w - 3; x += 3) { const near = rocks.some(r => Math.hypot((r.x + 1.5 - x) * T, (14 - r.y) * T) < 500); if (!near) { bad.push(id + ':' + x); break; } } } });
  ok(n > 0 && few >= 5 && !bad.length, 'every boss arena has rocks to grapple from anywhere on the floor (' + n + ' arenas, at least ' + few + ' rocks) ' + bad.slice(0, 6).join(' ')); }
{ D.G.stage = 5; D.loadLevel(2, false, 99, D.MAPS.findIndex(m => m.gen === 2)); const r = D.LV.islands.find(i => i.rock); ok(D.solid(r.x, r.y) && D.solid(r.x + 2, r.y), 'the rocks are solid, so the grapple catches them'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
