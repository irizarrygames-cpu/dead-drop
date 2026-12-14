// The 25 new gadgets and their 25 map types: every one does what it says, in real levels. Usage: node tools/marvel-test.js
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
D.CONFIG.randomMaps = true; D.CONFIG.gimmicks = true; D.CONFIG.easyPaths = true; D.CONFIG.missions = false; store.dd_tut = '1';
const tick = (n, f) => { for (let i = 0; i < n; i++) { const In = D.idleInput(); if (f) f(In, i); D.pwPick = null; D.pwPending = false; D.tick(1 / 60, [In]); } };
const draw = () => D.render();
ok(D.MV_KINDS.length === 25 && D.MARVEL_MAPS.length === 25 && new Set(D.MARVEL_MAPS.map(m => m[2])).size === 25, '25 gadgets, 25 map types, each with its own');
ok(new Set(D.MAPS.map(m => m.gen)).size === 121 && D.MAPS.length === 1541, 'maps: ' + D.MAPS.length + ', types: ' + new Set(D.MAPS.map(m => m.gen)).size);
ok(new Set(D.MAPS.map(m => m.name)).size === D.MAPS.length, 'every map name is its own');
// every new map type builds at several stages, has its gadget, draws and plays
let bad = [];
D.MARVEL_MAPS.forEach((m, i) => {
  const gen = 96 + i, ids = D.MAPS.map((q, k) => k).filter(k => D.MAPS[k].gen === gen);
  for (let k = 0; k < ids.length; k++) { D.toTitle(); D.startRun(1); D.G.stage = [1, 7, 23, 88][k % 4]; D.loadLevel(gen, false, 1000 + k * 97, ids[k]); const n = D.LV.gm.filter(g => g.k === m[2]).length; if (n < 2) bad.push(m[1] + ' only ' + n + ' gadgets on ' + D.MAPS[ids[k]].name); if (k === 0) { try { for (let f = 0; f < 240; f++) { const p = D.G.players[0]; p.inv = 9; p.hp = 1e9; const g = D.LV.gm.filter(q => q.k === m[2])[f < 120 ? 0 : 1] || D.LV.gm[0]; if (f % 120 === 0) { p.x = g.x - p.w / 2; p.y = g.y - p.h - 1; p.vx = p.vy = 0; } tick(1, In => { In.jump = f % 40 < 20; In.jumpP = f % 40 === 0; In.x = f % 90 < 45 ? 1 : -1; In.shoot = true; In.aimMode = 'mouse'; In.aimX = g.x; In.aimY = g.y - 90; }); if (f % 30 === 0) draw(); } } catch (e) { bad.push(m[1] + ': ' + e.stack.split('\n').slice(0, 3).join(' ')); } } }
});
ok(!bad.length, 'every new map type builds with its gadget, plays and draws' + (bad.length ? ' -> ' + bad.slice(0, 6).join(' | ') : ''));
// each gadget does its own thing
function arena(kind) {      // a flat room with one gadget in the middle
  D.toTitle(); D.startRun(1); D.loadLevel(0, false, 5, D.MAPS.findIndex(m => m.gen === 96));
  const L = D.LV; for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) L.grid[y][x] = y >= 14 ? 1 : 0; D.G.zs = []; D.G.items = []; L.marvel = null;
  L.gm = [{ k: kind, tx: 20, ty: 13, x: 20.5 * T, y: 14 * T, hh: 7 * T, ph: 0, sp: 1, dir: 1 }]; const p = D.G.players[0]; p.x = 12 * T; p.y = 14 * T - p.h - 1; p.vx = p.vy = 0; D.G.coins = 0; tick(2); return { g: L.gm[0], p, L };
}
const stand = (p, x) => { p.x = x - p.w / 2; p.y = 14 * T - p.h - 1; p.vx = p.vy = 0; p.onGround = true; };
const zed = (x, hp) => { const z = D.spawnZ('walker', Math.floor(x / T), 14, 1); z.x = x - z.w / 2; z.hp = z.max = hp || 1000; z.awake = true; D.G.zs.push(z); return z; };
const shoot = (x, y) => { D.G.bullets.push({ x, y, vx: 0, vy: 0, dmg: 1, kb: 0, life: 0.5, max: 0.5, owner: D.G.players[0], pierce: 0, boom: 0, g: 0, hitSet: [] }); };
const safe = p => { p.inv = 9; p.hp = 1e9; };
{ const { g, p } = arena('flip'); stand(p, g.x); tick(90, () => safe(p)); ok(p.y < 14 * T - 4 * T && p.mvFlip > 0, 'flip: you fall up to the ceiling'); tick(1, In => { In.jumpP = In.jump = true; safe(p); }); tick(60, () => safe(p)); ok(p.y > 14 * T - 2.5 * T, 'flip: jump drops you back'); }
{ const { g, p } = arena('paint'); for (let i = 0; i < 5; i++) { stand(p, g.x + (i - 2) * T); tick(3, () => safe(p)); } ok(g.won && D.G.coins > 0, 'paint: paint all 5 tiles for a prize'); }
{ const { g, p } = arena('balloon'); const b = D.MV.balloon.at(g, D.G.lvT, 0); p.x = b.x - p.w / 2; p.y = b.y - p.h - 2; p.vy = 10; const y0 = p.y; tick(40, () => safe(p)); ok(p.y < y0 - 10, 'balloon: rides up (' + Math.round(y0 - p.y) + ' px)'); }
{ const { g, p } = arena('toaster'); let top = p.y; for (let i = 0; i < 200; i++) { if (p.onGround) stand(p, g.x); tick(1, () => safe(p)); top = Math.min(top, p.y); if (top < 14 * T - 5 * T) break; } ok(top < 14 * T - 5 * T, 'toaster: launches you high'); }
{ const { g, p } = arena('magnet'); const z = zed(g.x + 3 * T); const x0 = z.x; let lift = 14 * T; tick(120, () => { safe(p); lift = Math.min(lift, z.y + z.h); }); ok(z.x < x0 - 20 || z.hp < z.max, 'magnet: drags zombies in'); }
{ const { g, p } = arena('shadow'); const plats = D.MV.shadow.plats(g, D.G.lvT); g.ph = 0; let seen = new Set(); for (let t = 0; t < 8; t += 0.2) seen.add(D.MV.shadow.plats(g, t).map(q => Math.round(q[0])).join()); ok(seen.size > 3, 'shadow: floors come and go with the light'); }
{ const { g, p } = arena('bumper'); const [bx, by] = D.MV.bumper.list(g)[0]; p.x = bx - p.w / 2 - 8; p.y = by - p.h / 2; tick(1, () => safe(p)); ok(Math.abs(p.vx) > 100 || p.vy < -300, 'bumper: flings you'); const z = zed(D.MV.bumper.list(g)[0][0]); z.y = D.MV.bumper.list(g)[0][1] - z.h / 2; tick(2, () => safe(p)); ok(z.hp < z.max, 'bumper: hurts zombies'); }
{ const { g, p } = arena('mirror'); stand(p, g.x); tick(5, () => safe(p)); ok(g.on > D.G.lvT, 'mirror: wakes your copy'); const z = zed(g.x); stand(p, g.x - 4 * T); tick(30, () => safe(p)); ok(z.hp < z.max, 'mirror: the copy fights'); }
{ const { g, p } = arena('freeze'); stand(p, g.x); const z = zed(g.x + 3 * T); tick(40, () => safe(p)); const x0 = z.x; tick(40, () => safe(p)); ok(Math.abs(z.x - x0) < 2, 'freeze: zombies stop when you stand still'); tick(60, In => { safe(p); In.x = -1; }); ok(Math.abs(z.x - x0) > 10, 'freeze: and move when you move'); }
{ const { g, p } = arena('bubble'); let up = false; for (let i = 0; i < 300 && !up; i++) { if (!p.mvBub) { const b = D.MV.bubble.at(g, D.G.lvT, 0); if (b.u < 0.3) { p.x = b.x - p.w / 2; p.y = b.y - p.h / 2; } } tick(1, () => safe(p)); if (p.mvBub && p.y < 14 * T - 4 * T) up = true; } ok(up, 'bubble: floats you up'); }
{ const { g, p } = arena('domino'); const z = zed(g.x + 0.5 * T, 1000); shoot(g.x - 2.5 * T, g.y - 30); D.MV.domino.w(g, 0.016, D.G.lvT); ok(g.go !== undefined, 'domino: a shot starts the row'); for (let i = 0; i < 150; i++) tick(1, () => { safe(p); z.x = g.x + 0.5 * T - z.w / 2; }); ok(z.hp < z.max, 'domino: they crush'); }
{ const { g, p } = arena('elevator'); g.ph = 0; D.G.lvT = 0; stand(p, g.x); let high = p.y; for (let i = 0; i < 60 * 9; i++) { tick(1, () => safe(p)); high = Math.min(high, p.y); } ok(g.got && high < 14 * T - 4 * T, 'elevator: rides to the top for the crate (' + Math.round(14 * T - high) + ' px)'); }
{ const { g } = arena('beat'); const s = new Set(); for (let t = 0; t < 3; t += 0.55) s.add(D.MV.beat.plats(g, t + 0.01).map(q => q[0]).join()); ok(s.size >= 3, 'beat: blocks change on the beat'); }
{ const { g, p } = arena('glue'); p.x = g.x - p.w / 2; p.y = 14 * T - p.h - 40; p.onGround = false; const y0 = p.y; tick(30, In => { safe(p); In.jump = true; }); ok(p.y < y0 - 60, 'glue: you climb it'); }
{ const { g, p } = arena('cannonride'); stand(p, g.x); tick(30, () => safe(p)); ok(p.mvGun === g, 'circus cannon: you sit in it'); tick(1, In => { safe(p); In.jumpP = In.jump = true; }); tick(20, In => { safe(p); In.jump = true; }); ok(!p.mvGun && (Math.abs(p.x + p.w / 2 - g.x) > 60 || p.y < 14 * T - 4 * T), 'circus cannon: fires you'); }
{ const { g, p } = arena('dirt'); for (let i = 0; i < 8; i++) { shoot(g.x, g.y - 20); D.MV.dirt.w(g, 0.016, D.G.lvT); } ok(g.hp === 0 && D.G.coins > 0, 'dig site: shooting digs up a prize'); }
{ const { g, p } = arena('alarm'); stand(p, D.MV.alarm.bx(g, D.G.lvT)); tick(1, () => safe(p)); ok(g.rang !== undefined && D.G.zs.length >= 1, 'laser museum: the alarm calls guards'); const b = arena('alarm'); stand(b.p, b.g.x - 3 * T); tick(1, () => safe(b.p)); b.g.side = -1; stand(b.p, b.g.x + 4 * T); D.MV.alarm.bx = D.MV.alarm.bx; const keep = D.MV.alarm.bx; D.MV.alarm.bx = () => -999; tick(1, () => safe(b.p)); D.MV.alarm.bx = keep; ok(b.g.paid, 'laser museum: sneaking past pays'); }
{ const { g, p } = arena('snowball'); const z = zed(g.x + 4 * T); stand(p, g.x - 20); tick(80, () => safe(p)); ok(z.hp < z.max, 'snowball: rolls and flattens'); }
{ const { g, p } = arena('switchbox'); const z = zed(g.x); for (let i = 0; i < 3; i++) { const [x, y] = D.MV.switchbox.sw(g, i); shoot(x, y); D.MV.switchbox.w(g, 0.016, D.G.lvT); } ok(g.zap > D.G.lvT, 'power: three switches'); tick(30, () => safe(p)); ok(z.hp < z.max, 'power: zaps zombies'); }
{ const { g, p } = arena('squeeze'); const z = zed(g.x + 2.5 * T); tick(360, () => { safe(p); if (!D.MV.squeeze.gap(g, D.G.lvT).closing) z.x = g.x + 2.5 * T; }); ok(z.hp < z.max, 'closing walls crush zombies'); }
{ const { g, p } = arena('raft'); D.G.lvT = 0; const [x, y] = D.MV.raft.pos(g, 0); p.x = x - p.w / 2; p.y = y - p.h - 1; p.vy = 5; const x0 = p.x; tick(90, () => safe(p)); ok(Math.abs(p.x - x0) > 60 && p.y < 14 * T - p.h - 10 && g.got, 'raft: carries you (' + Math.round(p.x - x0) + ' px) and has a shield'); }
{ const { g, p } = arena('honey'); const z = zed(g.x + 6 * T); shoot(g.x, D.G.lvT && g.y - 4 * T); D.MV.honey.w(g, 0.016, D.G.lvT); ok(g.bees > D.G.lvT, 'honey: shooting the hive frees the bees'); tick(150, () => safe(p)); ok(z.hp < z.max, 'honey: bees sting zombies'); }
{ const { g, p } = arena('clonetank'); stand(p, g.x - 4 * T); tick(3, () => safe(p)); for (let i = 0; i < 10; i++) { shoot(g.x, g.y - 40); D.MV.clonetank.w(g, 0.016, D.G.lvT); } ok(g.done === 'broke' && D.G.coins > 0, 'clone tank: break it for a prize'); const b = arena('clonetank'); stand(b.p, b.g.x - 4 * T); tick(60 * 11, () => safe(b.p)); ok(b.g.done === 'out' && D.G.zs.some(z => z.type === 'brute'), 'clone tank: too slow and a brute climbs out'); }
{ const { g, p } = arena('drop'); const z = zed(g.x, 1000); shoot(g.x, D.MV.drop.top(g) + 10); D.MV.drop.w(g, 0.016, D.G.lvT); ok(g.cut !== undefined, 'crate: the rope is shot'); for (let i = 0; i < 60; i++) tick(1, () => { safe(p); if (!g.thud) z.x = g.x - z.w / 2; }); ok(z.hp < z.max && D.MV.drop.plats(g, D.G.lvT).length === 1, 'crate: crushes and becomes a step'); }
{ const { g, p } = arena('giant'); g.ph = 0; stand(p, g.x); D.G.lvT = 3.9; const z = zed(g.x + 3 * T); let high = p.y; for (let i = 0; i < 90; i++) { tick(1, In => { safe(p); if (D.G.lvT >= 4.02) { In.jump = true; In.jumpP = i < 12; } }); high = Math.min(high, p.y); } ok(high < 14 * T - 5 * T && z.hp < z.max, 'sleeping giant: the snore throws you and zombies'); }
// the level creator knows them all
{ D.toTitle(); const tool = D.ED_TOOLS.find(t => t.id === 'g'); ok(D.MV_KINDS.every(k => tool.opts.includes(k)), 'creator: GADGET has all 25');
  const data = D.newLevelData(); D.MV_KINDS.forEach((k, i) => data.ents.push(['g', 4 + i % (data.w - 8), 14, k])); const clean = D.cleanLevelData(data); ok(clean && clean.ents.filter(e => e[0] === 'g').length === 25, 'creator: a saved level keeps them');
  D.playCustom(clean, 'test'); ok(D.LV.gm.length === 25, 'creator: and they all work in the level'); tick(120, () => { const p = D.G.players[0]; safe(p); }); let e = ''; try { draw(); D.screen = 'create'; draw(); } catch (x) { e = x.message; } ok(!e, 'creator: draws ' + e); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
