// Headless test for the "cool levels" things (traps, moving platforms, ropes, secrets, stars, checkpoints). Usage: node tools/gm-test.js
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
D.CONFIG.randomMaps = false;
const gms = () => D.LV.gm || [];
D.CONFIG.randomMaps = true; const In = o => Object.assign(D.idleInput(), o || {});
const load = (m, stage, sd, diff) => { D.startRun(1); D.G.diff = diff; D.G.stage = stage; D.loadLevel(D.MAPS[m].gen, false, sd, m); D.screen = 'play'; };
// ---------- career + difficulty ----------
ok(D.CAREER_END === 1000, 'the career ending is at stage 1000');
{ D.startCareer(false); const G = D.G; ok(G.career && G.diff === 1, 'career is always Medium'); G.stage = 1000; const arena = D.MAPS.findIndex(m => m.gen === 2); D.loadLevel(2, false, 99, arena); ok(G.boss && G.boss.v.final, 'OMEGA waits at stage 1000 in career'); G.stage = 250; D.loadLevel(2, false, 99, arena); ok(G.boss && !G.boss.v.final, 'stage 250 is a normal boss fight now');
  const at = s => { D.startRun(1); D.G.stage = s; return D.DSTAGE(); }; ok(at(250) === 250 && Math.abs(at(1000) - 362.5) < 1e-9, 'difficulty still grows normally to 250 and gently after'); }
{ ok(D.DIFFS.length === 3 && D.DIFFS[0].dmg === 1 && D.DIFFS[0].cnt === 1 && D.DIFFS[0].hp === 1, 'EASY is exactly how the game was');
  const feel = d => d.dmg * d.cnt * d.hp; ok(Math.abs(feel(D.DIFFS[1]) - 3) < 0.1 && Math.abs(feel(D.DIFFS[2]) - 7) < 0.1, 'MEDIUM is about 3x and HARD about 7x (' + feel(D.DIFFS[1]).toFixed(2) + ', ' + feel(D.DIFFS[2]).toFixed(2) + ')');
  const bite = d => { D.startRun(1); D.G.diff = d; D.G.stage = 30; D.screen = 'play'; D.LV.ease = 1; const p = D.G.players[0]; p.inv = 0; p.shield = 0; p.shields = 0; p.petGuard = 0; p.petRev = 0; p.pw = {}; p.cls = null; p.hp = 100; D.hurtPlayer(p, 24, 1); return 100 - p.hp; };
  const b0 = bite(0), b1 = bite(1), b2 = bite(2); ok(b1 >= b0 * 1.6 && b1 <= b0 * 2 && b2 >= b0 * 2.5 && b2 <= b0 * 3.1, 'a bite: easy ' + b0 + ', medium ' + b1 + ', hard ' + b2);
  const zs = d => { D.startRun(1); D.G.diff = d; return D.zScale(); }; ok(Math.abs(zs(1) / zs(0) - 1.15) < 1e-9 && Math.abs(zs(2) / zs(0) - 1.25) < 1e-9, 'zombie health: x1.15 / x1.25');
  let c = [0, 0, 0], min = 99, n = 0; for (let m = 0; m < D.MAPS.length; m += 9) { if (D.MAPS[m].gen === 2) continue; n++; for (let d = 0; d < 3; d++) { load(m, 12, 4000 + m, d); const k = D.LV.ents.filter(e => e.k === 'z' && !D.ZTYPES[e.type].static).length; c[d] += k; min = Math.min(min, k); } }
  ok(c[1] > c[0] * 1.25 && c[2] > c[0] * 1.6 && min >= 5, 'zombies per level: easy ' + (c[0] / n).toFixed(1) + ', medium ' + (c[1] / n).toFixed(1) + ', hard ' + (c[2] / n).toFixed(1) + ' (never under 5)');
  let same = 0, tot = 0; for (let m = 0; m < D.MAPS.length; m += 17) { if (D.MAPS[m].gen === 2) continue; tot++; D.Net.online = true; load(m, 12, 77 + m, 2); const a = JSON.stringify(D.LV.ents.filter(e => e.k === 'z')); load(m, 12, 77 + m, 2); if (JSON.stringify(D.LV.ents.filter(e => e.k === 'z')) === a) same++; D.Net.online = false; } ok(same === tot, 'online friends get the same zombies on Hard (' + same + '/' + tot + ')');
  D.startTutorial(); ok(D.dm() === D.DIFFS[0], 'the tutorial is always Easy'); D.toTitle();
  const coin = d => { D.startRun(1); D.G.diff = d; return D.dm().coin; }; ok(coin(0) === 1 && coin(1) === 1.25 && coin(2) === 1.6, 'coin bonus 25% / 60%'); }
// ---------- the choice at the start ----------
{ D.Diff.testAsk = true; D.screen = 'title'; D.startRun(1); ok(D.screen === 'diff', 'starting a run asks for the difficulty'); D.render();
  for (const lg of D.LANGS.map(l => l[0])) { D.setLang(lg); try { D.screen = 'diff'; D.render(); } catch (e) { ok(false, 'the choice screen draws in ' + lg + ' ' + e.message); } } D.setLang('en');
  D.screen = 'diff'; D.diffKey('ArrowRight'); D.diffKey('Digit3'); ok(D.screen === 'play' && D.G.diff === 2 && D.Diff.cur === 2, 'key 3 starts a Hard run');
  D.screen = 'title'; D.startRun(1); const r = D.DIFF_CARD(0); D.diffClick(r[0] + 20, r[1] + 20); ok(D.screen === 'play' && D.G.diff === 0, 'tapping the first card starts Easy');
  D.screen = 'title'; D.startRun(1); D.diffKey('Escape'); ok(D.screen === 'title', 'back goes to the menu'); D.Diff.testAsk = false;
  // online: the leader's choice reaches everyone
  const N = D.Net; ok(N.validLevel({ stage: 1, idx: 0, seed: 5, d: 2 }) && !N.validLevel({ stage: 1, idx: 0, seed: 5, d: 9 }) && !N.validLevel({ stage: 1, idx: 0, seed: 5, d: 'x' }), 'a level message carries a difficulty and junk is refused');
  D.startRun(1); N.online = true; N.playing = false; N.code = 'ABCDE'; N.enterLevel({ stage: 1, idx: 0, seed: 9, d: 2 }); ok(D.G.diff === 2, 'a friend plays the leader\'s difficulty'); N.enterLevel({ stage: 2, idx: 0, seed: 9 }); ok(D.G.diff === 1, 'an old game without one plays Medium'); N.online = false; N.playing = false; D.toTitle(); }
// ---------- 10 guns, pick up when full ----------
{ D.startRun(1); const G = D.G; D.screen = 'play'; const p = G.players[0]; p.inv = 99; const pick = id => { const it = { type: 'gun', gun: id, x: p.x, y: p.y + 10, w: 24, h: 20, t: 1 }; G.items.push(it); return it; };
  ok(D.MAX_GUNS === 10, 'room for 10 guns');
  const royal = 'royal_minigun'; D.giveGun(p, royal); ok(p.guns[p.gi].id === royal, 'you hold the Royal Minigun');
  const it1 = pick('rusty_pistol'); ok(D.pickup(it1, p) === true && p.guns.length === 3 && p.guns[p.gi].id === royal, 'walking over a worse gun with space: it goes in the bag and you keep your Royal Minigun');
  p.gi = p.guns.findIndex(g => g.id === royal); for (const id of D.GUN_LIST.filter(i => i !== royal && i !== 'rusty_pistol').slice(0, 7)) D.giveGun(p, id, undefined, { keepHeld: true }); ok(p.guns.length === 10 && p.guns[p.gi].id === royal, 'the bag fills up to 10 without changing your gun');
  const worse = D.GUN_LIST.find(i => !p.guns.some(g => g.id === i)), it2 = pick(worse); G.items.length = 0; G.items.push(it2); it2.x = p.x; it2.y = p.y + 10; const before = JSON.stringify(p.guns);
  ok(D.pickup(it2, p) === false && !it2.gone && JSON.stringify(p.guns) === before && D.floorGunNear(p) === it2, 'bag full: nothing swaps, the gun stays on the floor and asks to be picked up');
  D.render(); p.guns[p.gi].lv = 3; const held = p.guns[p.gi];
  D.tick(1 / 60, [In({ useP: true, use: true })]); ok(p.guns[p.gi].id === worse && it2.gone && G.items.some(i => i.type === 'gun' && i.gun === royal && i.keep && i.keep.lv === 3), 'USE swaps it, and your Royal Minigun drops on the floor with its level');
  const dropped = G.items.find(i => i.type === 'gun' && i.gun === royal); ok(!!D.floorGunNear(p) && D.pickup(dropped, p) === false, 'it waits on the floor and is not grabbed back automatically');
  D.tick(1 / 60, [In({})]); D.tick(1 / 60, [In({ useP: true, use: true })]); ok(p.guns[p.gi].id === royal && p.guns[p.gi].lv === 3, 'you can take it back, still level 3');
  const bot = G.players[0]; const bp = Object.assign({}, bot, { bot: true, guns: bot.guns.map(g => Object.assign({}, g)), gi: 1 }); const it3 = pick('golden_raygun'); D.pickup(it3, bp); ok(bp.guns.length === 10 && bp.guns.some(g => g.id === 'golden_raygun'), 'bot teammates still pick guns up by themselves');
  const owned = p.guns[2].id, a0 = p.guns[2].res; const it4 = pick(owned); D.pickup(it4, p); ok(p.guns.filter(g => g.id === owned).length === 1 && (p.guns[2].res > a0 || p.guns[2].res === Infinity), 'a gun you own just gives ammo');
  let err = ''; try { for (const touch of [false, true]) { D.touchUI = touch; D.render(); } } catch (e) { err = e.message; } D.touchUI = false; ok(!err, 'the PICK UP prompt and the 10-slot hotbar draw ' + err);
  D.Career.save(); const sv = D.Career.load(); ok(!sv || sv.guns.length <= 10, 'a career save keeps up to 10 guns'); }
// ---------- the big level builder bar ----------
{ D.Drafts.list = []; D.openMyLevels(); D.myLevelsClick(D.MYL_NEW[0] + 5, D.MYL_NEW[1] + 5); const E = D.EDS; ok(D.screen === 'create', 'the builder opens');
  let err = ''; try { D.render(); E.pal = true; for (let n = 0; n < D.ED_PAL_TABS.length; n++) { E.palTab = n; E.palPage = 0; D.render(); } } catch (e) { err = e.message; } ok(!err, 'the bar and the palette draw on every tab ' + err); E.pal = false;
  const small = []; const orig = D.ED_PAL; ok(D.ED_PAL_TABS.length === 5 && D.ED_PAL_TABS.every((_, n) => { E.palTab = n; return D.edPalItems().length > 0; }), 'all 5 tabs have things in them');
  E.palTab = 4; const gad = D.edPalItems(); ok(gad.length === D.GM_KINDS.length && gad.every(g => g.id === 'g'), 'GADGETS lists every gadget (' + gad.length + ')');
  D.editorClick(D.ED_TOP.all[0] + 5, D.ED_TOP.all[1] + 5); ok(E.pal, 'ALL TOOLS opens the palette'); E.palTab = 4; E.palPage = 0; const r3 = D.ED_PAL.tile(3); D.editorClick(r3[0] + 5, r3[1] + 5); ok(!E.pal && D.ED_TOOLS[E.tool].id === 'g' && E.opt.g === 3, 'tapping a gadget chooses it');
  D.editorClick(D.ED_TOP.quick(2)[0] + 5, D.ED_TOP.quick(2)[1] + 5); ok(D.ED_TOOLS[E.tool].id === 'erase', 'a quick button picks ERASE'); D.editorClick(D.ED_TOP.chip[0] + 5, D.ED_TOP.chip[1] + 5); ok(E.pal, 'the big tool chip opens the palette');
  E.pal = true; D.onKey('Escape'); ok(!E.pal, 'Esc closes the palette');
  E.pal = true; D.mouse.l = true; const cell = [(10 - E.cam) * D.ED.T + 5, D.ED.top + 12 * D.ED.T + 5]; D.mouse.x = cell[0]; D.mouse.y = cell[1]; const t0 = E.d.data.tiles; D.edChoose('block'); D.drawEditor(); ok(E.d.data.tiles === t0, 'nothing is painted while the palette is open'); E.pal = false; D.mouse.l = false;
  for (const lg of D.LANGS.map(l => l[0])) { D.setLang(lg); try { E.pal = true; E.palTab = 2; D.render(); E.pal = false; D.render(); } catch (e) { err = lg + ' ' + e.message; } } D.setLang('en'); ok(!err, 'the builder draws in all 12 languages ' + err); D.toTitle(); }
// ---------- dead zombies come back after 30 seconds ----------
{ let m = D.MAPS.findIndex(x => x.gen === 0); load(m, 3, 7, 1); const G = D.G, p = G.players[0]; D.LV.gm = [];
  const base = G.zs.filter(z => z.resp).length; ok(base > 0 && D.RESPAWN_SEC === 30, 'level zombies are marked to come back (' + base + ')');
  const z = G.zs.find(z => z.resp); const home = z.resp; p.x = 40; p.y = 40; p.hp = 1e9; p.inv = 1e9; z.hp = 1; D.hurtZombie(z, 999, p); if (!z.dead) D.killZombie(z, p); G.zs = G.zs.filter(q => !q.dead);
  ok(G.resq.length === 1, 'a dead zombie is queued to return'); const n0 = G.zs.filter(q => q.resp).length;
  D.respawnStep(29); ok(G.zs.filter(q => q.resp).length === n0, 'not back after 29 seconds'); p.x = home.tx * D.T + 5000; p.y = 40; D.respawnStep(1.2);
  const back = G.zs.filter(q => q.resp && q.resp.tx === home.tx && q.resp.fy === home.fy).length; ok(G.zs.filter(q => q.resp).length === n0 + 1 && back >= 1 && !G.resq.length, 'it is back after 30 seconds');
  const z2 = G.zs.find(q => q.resp); D.killZombie(z2, p); G.zs = G.zs.filter(q => !q.dead); p.x = z2.resp.tx * D.T; p.y = z2.resp.fy * D.T - 40; const k = G.zs.length; D.respawnStep(30); ok(G.zs.length === k && G.resq.length === 1, 'it waits while you stand next to its spot');
  const q = G.zs.find(z => z.resp); const mn = D.spawnZombie('walker', 3, 10, 1); mn.minion = true; mn.resp = home; D.killZombie(mn, p); ok(G.resq.length === 1, 'summoned minions never come back'); }
// ---------- the stage 999 -> 1000 simulation (keep this LAST: it switches saving off) ----------
{ const coins0 = D.Bank.coins, rec0 = JSON.stringify(D.Rec.s); D.simStart(999); const G = D.G, p = G.players[0]; D.screen = 'play'; D.pwPick = null; D.pwPending = false;
  ok(G.sim && G.career && G.stage === 999 && G.diff === 1 && p.up.hp === 5 && p.guns.length >= 5, 'the simulation starts at stage 999 on Medium with an end-game loadout');
  for (let i = 0; i < 120; i++) { p.inv = 5; D.tick(1 / 60, [D.idleInput()]); } D.render();
  D.nextLevel(); ok(G.stage === 1000 && G.boss && G.boss.v.final && G.boss.max > 60000, 'clearing 999 leads to stage 1000 and OMEGA (' + Math.round(G.boss.max / 1000) + 'k HP)');
  D.screen = 'play'; G.card = 0; G.cine = 0; G.boss.state = 'walk'; for (let i = 0; i < 300; i++) { p.inv = 5; p.hp = 200; D.tick(1 / 60, [D.idleInput()]); } D.render();
  D.hurtBoss(G.boss, 1e9, p); for (let i = 0; i < 400 && D.screen !== 'careerwin'; i++) D.tick(1 / 60, [D.idleInput()]); D.render();
  ok(D.screen === 'careerwin', 'beating OMEGA shows CAREER COMPLETE');
  ok(D.Bank.coins === coins0 && JSON.stringify(D.Rec.s) === rec0, 'nothing was paid or counted: coins and stats are untouched'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
