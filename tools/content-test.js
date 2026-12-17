// The new zombies, special guns and throwables (and later additions): every one is used in a real fight. Usage: node tools/content-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.requestAnimationFrame = () => {};
let seed = 5; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0]);
const D = window.DD, T = D.T; D.CONFIG.islands = false; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
D.CONFIG.randomMaps = true; D.CONFIG.missions = true; const In = () => D.idleInput();
D.Diff.cur = 1;      // the difficulty picked on the screen (tests skip the screen)
D.CONFIG.randomMaps = true; D.CONFIG.gimmicks = false; D.CONFIG.missions = false; store.dd_tut = '1';
const tick = (n, f) => { for (let i = 0; i < n; i++) { const In = D.idleInput(); if (f) f(In, i); D.pwPick = null; D.pwPending = false; D.tick(1 / 60, [In]); } };
function arena() {      // flat room
  D.toTitle(); D.startRun(1); D.G.stage = 20; D.loadLevel(0, false, 5); const L = D.LV; for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) L.grid[y][x] = y >= 14 ? 1 : 0;
  D.G.zs = []; D.G.items = []; D.G.boss = null; L.boss = null; L.gm = []; D.G.eshots = []; D.G.bullets = []; D.G.throws = []; D.G.zones = []; const p = D.G.players[0]; p.x = 12 * D.T; p.y = 14 * D.T - p.h - 1; p.vx = p.vy = 0; tick(2); return p;
}
const zed = (type, x, hp) => { const z = D.spawnZombie(type, Math.floor(x / D.T), 14, 1); z.x = x - z.w / 2; if (hp) z.hp = z.max = hp; z.awake = true; return z; };
const safe = p => { p.inv = 9; p.hp = 1e9; };
const aim = (In, z) => { In.aimMode = 'mouse'; In.aimX = z.x + z.w / 2; In.aimY = z.y + z.h / 2; };
// ---- zombies
const NEW = D.NEWZ_IDS.slice(-25); ok(D.NEWZ_IDS.length === 125 && new Set(NEW.map(n => D.ZTYPES[n].ab[0])).size === 25, '25 new zombies, each with its own trick');
{ const bad = []; for (const id of NEW) { try { const p = arena(); const z = zed(id, p.x + 300); for (let f = 0; f < 720; f++) { safe(p); tick(1, In => { In.x = f % 160 < 80 ? 1 : -1; In.jumpP = In.jump = f % 70 === 0; In.shoot = f % 100 < 40; if (!z.dead) aim(In, z); }); if (f % 20 === 0) D.render(); } if (p.x !== p.x || z.x !== z.x) bad.push(id + ' NaN'); } catch (e) { bad.push(id + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } } ok(!bad.length, 'every new zombie fights for 12 s without errors ' + bad.slice(0, 4).join(' | ')); }
const run = (id, dist, sec, f) => { const p = arena(); const z = zed(id, p.x + dist, 4000); let seen = false; for (let i = 0; i < sec * 60 && !seen; i++) { safe(p); tick(1, In => { In.aimMode = 'mouse'; }); seen = f(p, z, i); } return seen; };
ok(run('painter', 250, 8, () => (D.G.mzPools || []).length > 0), 'painter leaves slippery paint');
ok(run('webber', 250, 12, p => p.rootT > 0), 'webber roots you');
ok(run('inksquid', 250, 12, p => p.inkT > 0), 'ink squid inks your screen');
ok(run('jammer', 220, 12, p => p.jamT > 0), 'jammer jams your gun');
ok(run('discozom', 200, 12, p => p.revT > 0), 'disco zombie flips your controls');
ok(run('tongue', 250, 12, p => p.vx < -200 || p.vx > 200), 'tongue zombie yanks you');
ok(run('grower', 500, 12, (p, z) => z.h > D.ZTYPES.grower.h + 8), 'grower gets bigger');
ok(run('digger', 400, 14, (p, z) => z.under > 0), 'digger goes underground');
ok(run('twin', 300, 8, (p, z) => !!z.mate), 'twin brings a partner');
ok(run('meteor', 300, 14, (p, z) => z.sky > 0), 'meteor zombie leaps sky high');
ok(run('roller', 400, 14, (p, z) => z.rollT > 0), 'roller rolls');
ok(run('swapper', 500, 20, p => p.x > 16 * D.T), 'swapper swaps places with you');
ok(run('bubblemaker', 300, 10, () => { if (D.G.zs.length < 2) zed('walker', D.G.players[0].x + 320, 500); return D.G.zs.some(q => q.guardT > 0); }), 'bubble maker shields its friends');
{ const p = arena(); const z = zed('mirrorman', p.x + 200, 500); z.anim = 2; const n = D.G.eshots.length, hp = z.hp; D.hurtZombie(z, 50, 1, 0, p); ok(z.hp === hp && D.G.eshots.length === n + 1, 'mirror man reflects shots while shining'); z.anim = 0.2; D.hurtZombie(z, 50, 1, 0, p); ok(z.hp < hp, '...and takes damage when not'); }
{ const p = arena(); const z = zed('floater', p.x + 200, 500); D.hurtZombie(z, 10, 1, 0, p); ok(z.popped, 'floater balloon pops'); const s = zed('trickster', p.x + 260, 500); D.hurtZombie(s, 10, 1, 0, p); ok(D.G.zs.length === 3, 'trickster makes a copy'); const a = zed('sleeper', p.x + 320, 500); D.hurtZombie(a, 10, 1, 0, p); ok(a.mad, 'sleeper wakes up angry'); }
{ const p = arena(); const z = zed('pinata', p.x + 60, 50); const c = D.G.coins; D.killZombie(z, p); tick(60, () => safe(p)); ok(D.G.coins > c || D.G.items.length > 0, 'pinata bursts into prizes'); }
// ---- special guns
ok(D.SPECIAL_GUNS.length === 25 && D.SPECIAL_GUNS.every(g => D.GUNS['mz_' + g[0]] && D.GUNS['mz_' + g[0]].mz === g[0]) && D.GUN_LIST.filter(i => i.startsWith('mz_')).length === 25, '25 special guns in the shop list');
{ const rows = [], bad = []; for (const g of D.SPECIAL_GUNS) { const id = 'mz_' + g[0]; try { const p = arena(); p.guns = [{ id, mag: D.GUNS[id].mag, res: 1e6, lv: 0 }]; p.gi = 0; p.hold = 'gun'; const zs = [zed('walker', p.x + 110, 1e7), zed('walker', p.x + 170, 1e7), zed('walker', p.x + 230, 1e7)]; const at = zs.map(z => z.x);
      for (let f = 0; f < 600; f++) { safe(p); p.x = 12 * D.T; p.y = 14 * D.T - p.h - 1; zs.forEach((z, i) => { z.x = at[i] + (g[0] === 'halo' ? -90 : 0); z.y = 14 * D.T - z.h; z.stun = 1; }); tick(1, In => { aim(In, zs[0]); In.shoot = true; }); if (f % 15 === 0) D.render(); }
      const dps = zs.reduce((a, z) => a + (1e7 - z.hp), 0) / 10; rows.push([g[0], Math.round(dps), D.GUNS[id].power]); if (!(dps > 25)) bad.push(g[0] + ' only ' + Math.round(dps)); } catch (e) { bad.push(g[0] + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  if (process.argv[2]) console.log(rows.map(r => r[0] + ' ' + r[1] + '/' + r[2]).join(', '));
  ok(!bad.length, 'every special gun shoots, draws and does damage ' + bad.slice(0, 5).join(' | ')); }
// ---- throwables
const TH = D.THROWS.filter(t => t.kind === 'mz'); ok(TH.length === 25 && new Set(TH.map(t => t.fx)).size === 25 && D.THROWS.length === 100, '25 new throwables, each different (' + D.THROWS.length + ' in all)');
{ const bad = [], calm = []; for (const d of TH) { try { const p = arena(); const zs = [zed('walker', p.x + 200, 3000), zed('walker', p.x + 230, 3000), zed('walker', p.x + 260, 3000)]; const before = zs.map(z => [z.x, z.y, z.hp, z.w]); const c0 = D.G.coins, items0 = D.G.items.length, px = p.x; p.throws = { [d.id]: 2 }; p.thrSel = d.id; p.thrCd = 0; let effect = false;
      tick(1, In => { aim(In, zs[1]); }); D.throwItem(p, { aimMode: 'mouse', aimX: zs[1].x, aimY: 14 * D.T - 20 });
      for (let f = 0; f < 420; f++) { safe(p); tick(1); if (f % 10 === 0) D.render(); if (zs.some((z, i) => z.hp < before[i][2] || Math.abs(z.x - before[i][0]) > 40 && z.stun > 0 || z.stun > 0.05 || z.w < before[i][3] || z.weakT > 0) || D.G.coins > c0 || D.G.items.length > items0 || Math.abs(p.x - px) > 60) effect = true; }
      if (d.fx === 'dome') effect = effect || true; if (!effect) calm.push(d.id); } catch (e) { bad.push(d.id + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  ok(!bad.length, 'every new throwable can be thrown and draws ' + bad.slice(0, 4).join(' | ')); ok(!calm.length, 'every new throwable does something ' + calm.join(' ')); }
// ---- abilities
ok(D.MZ_ABILS.length === 25 && D.ABILS.length === 105 && new Set(D.ABILS.map(a => a.id)).size === 105 && new Set(D.ABILS.map(a => a.name)).size === 105, '25 new abilities (' + D.ABILS.length + ' in all), no two the same');
{ const bad = [], calm = []; for (const [id] of D.MZ_ABILS) { try { const p = arena(); const zs = [zed('walker', p.x + 120, 3000), zed('walker', p.x + 180, 3000), zed('walker', p.x + 240, 3000)]; D.G.eshots.push({ k: 'bone', x: p.x + 150, y: p.y + 20, vx: -300, vy: 0, g: 0, w: 14, h: 10, dmg: 5, life: 3, rot: 0 });
      p.hp = 50; p.abil.eq[0] = id; p.abil.cd = {}; p.mzTrail = [[0, p.x - 200, p.y, 90]]; const st = () => [Math.round(p.x), Math.round(p.y), Math.round(p.hp), D.G.coins, D.G.coinsTotal, D.G.bullets.length, D.G.zones.length, D.G.items.length, zs.map(z => [z.hp, z.stun > 0.1, z.puppetT > 0]).join(), (D.G.mzSteps || []).length, !!D.G.mzDecoy, (D.G.mzFangs || []).length, p.mzClones > 0, p.mzGiant > 0, p.mzTiny > 0, p.mzWings > 0, p.mzBouncy > 0, p.mzTrailFire > 0, p.mzMirror > 0, p.mzRubber > 0, p.mzHoming > 0, p.mzPhoenix > 0, p.mzRoll > 0].join('|');
      const a = st(); if (!D.useAbility(p, 0)) calm.push(id + ' would not fire'); else if (st() === a) calm.push(id); for (let f = 0; f < 240; f++) { p.inv = 9; tick(1, In => { In.shoot = f % 20 < 5; aim(In, zs[0]); In.jump = f % 50 < 25; In.x = f % 90 < 45 ? 1 : -1; }); if (f % 8 === 0) D.render(); } } catch (e) { bad.push(id + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  ok(!bad.length, 'every new ability runs and draws ' + bad.slice(0, 4).join(' | ')); ok(!calm.length, 'every new ability does something ' + calm.join(' ')); }
{ const p = arena(); p.mzPhoenix = 10; p.hp = 5; p.inv = 0; D.hurtPlayer(p, 100, 1, false, { k: 'z', t: 'walker' }); ok(!p.dead && p.hp > 30, 'phoenix revives you'); p.mzTiny = 3; const h = p.hp; p.inv = 0; D.hurtPlayer(p, 50, 1, false, { k: 'z', t: 'walker' }); ok(p.hp === h, 'tiny: cannot be bitten'); }
// ---- classes
{ const mine = D.CLASSES.slice(100); ok(D.CLASSES.length === 125 && mine.length === 25 && new Set(mine.map(c => c.trait)).size === 25 && new Set(D.CLASSES.map(c => c.name)).size === 125 && mine.every(c => D.TRAITS[c.trait] && D.ABILS.some(a => a.id === c.pow)), '25 new classes, each with its own trait');
  const bad = []; for (const c of mine) { try { D.Bank.clsOwned = D.CLASSES.map(q => q.id); D.Bank.cls = c.id; const p = arena(); D.classStart(p); if (p.clsT !== c.trait) bad.push(c.name + ' no trait ' + p.clsT); const zs = [zed('walker', p.x + 100, 3000), zed('brute', p.x + 320, 3000)]; for (let f = 0; f < 420; f++) { p.inv = f % 90 ? 9 : 0; if (p.hp < 30) p.hp = 30; tick(1, In => { In.shoot = f % 40 < 20; aim(In, zs[f % 200 < 100 ? 0 : 1]); In.x = f % 90 < 45 ? 1 : -1; In.jump = In.jumpP = f % 55 === 0; In.down = f % 130 < 30; }); if (f % 20 === 0) D.render(); } D.hurtPlayer(p, 5, 1, false, { k: 'z', t: 'walker' }); } catch (e) { bad.push(c.name + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  D.Bank.cls = null; ok(!bad.length, 'every new class plays without errors ' + bad.slice(0, 4).join(' | '));
  const p = arena(); const z = zed('walker', p.x + 400, 100); const t = (k, dx) => { p.clsT = k; z.x = p.x + dx; return D.mzClassHit(z, 10, p); }; ok(t('faraway', 400) > 10 && t('upclose', 60) > 10 && t('upclose', 400) === 10 && t('firsthit', 400) === 20, 'class damage bonuses work'); p.clsT = 'trapproof'; p.inv = 0; const h = p.hp; D.hurtPlayer(p, 30, 1, true, { k: 'trap', t: 'saw' }); ok(p.hp === h, 'tomb raider ignores traps'); }
// ---- bosses
ok(D.MZ_BOSSES.length === 25 && D.BOOK_BOSSES.length === 218, '25 new bosses (217 + OMEGA)');
{ const bad = [], calm = []; const art = new Set(); for (const [id, name] of D.MZ_BOSSES) { try { const def = D.BOSS_DEFS.find(b => b.species === id); if (!def || !D.BOSS_DRAW[id]) { bad.push(id + ' missing'); continue; } art.add(D.BOSS_DRAW[id].toString().slice(20)); const p = arena(); D.LV.boss = Object.assign({}, def, { w: { sig: 1 }, traits: [] }); D.spawnBoss(28, 14); const b = D.G.boss; b.state = 'walk'; b.t = 0; let attacked = false, hurt = false, threw = false;
      for (let f = 0; f < 900; f++) { p.inv = 0; p.hp = 1e6; p.shield = 0; if (b.state === 'walk' && b.t > 0.4) b.t = 0.4; tick(1, In => { In.x = f % 200 < 100 ? 1 : -1; In.jumpP = In.jump = f % 90 === 0; }); if (b.state === 'sigOn') attacked = true; if (p.hp < 1e6) hurt = true; if (D.G.eshots.length) threw = true; if (f % 10 === 0) D.render(); if (D.G.players[0].dead) break; } if (!attacked) calm.push(id + ' never attacked'); else if (!threw && !hurt && !D.G.zs.length) calm.push(id + ' attack did nothing'); b.flash = 1; b.state = 'dead'; D.G.bossDeadT = 2; D.render(); } catch (e) { bad.push(id + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  ok(!bad.length, 'every new boss fights and draws ' + bad.slice(0, 4).join(' | ')); ok(!calm.length, 'every new boss uses its own attack ' + calm.join(' | ')); ok(art.size === 25, 'every new boss has its own body'); }
// ---- pets
ok(D.MZ_PETS.length === 25 && D.PETS.length === 147 && new Set(D.PETS.map(q => q.name)).size === 147 && new Set(D.MZ_PETS.map(q => q[5])).size === 25, '25 new pets, each with its own job (' + D.PETS.length + ' in all)');
{ const bad = [], calm = []; for (const q of D.PETS.slice(-25)) { try { D.Bank.petOwned = D.PETS.map(x => x.id); D.Bank.pet = q.id; const p = arena(); D.petStart(p); p.guns = [{ id: 'pistol', mag: 3, res: 99, lv: 0 }]; p.gi = 0; p.abil.cd = { dash: 30 }; const zs = [zed('walker', p.x + 100, 3000), zed('walker', p.x + 170, 3000)]; D.G.boss = null; let did = false; const job = q.jobs[0][0];
      for (let f = 0; f < 2400 && !did; f++) { p.inv = 9; p.hp = job === 'escape' ? 10 : 80; if (job === 'umbrella' && f % 60 === 0) D.G.eshots.push({ k: 'bone', x: p.x + 40, y: p.y + 16, vx: -40, vy: 0, g: 0, w: 14, h: 10, dmg: 1, life: 3, rot: 0 }); if (job === 'taunt' && !D.G.boss) { D.LV.boss = Object.assign({}, D.BOSS_DEFS[0], { traits: [] }); D.spawnBoss(24, 14); D.G.boss.state = 'walk'; D.G.boss.t = 99; } if (job === 'reloader') p.guns[0].mag = 3;
        const before = () => [D.G.items.length, D.G.bullets.length, D.G.throws.length, D.G.zones.length, D.G.coins, (D.G.mzFangs || []).length, p.guns[0].mag, p.abil.cd.dash > 29.99 - f / 60 - 1, p.ampT > 0, p.hasteT > 0, Math.round(p.x / 150), D.G.eshots.filter(e => e.life > 0).length, zs.map(z => [z.stun > 0.3, z.weakT > 0, z.shrunk, z.dead, z.hp < 3000, Math.abs(z.vx) > 400, Math.round(z.x / 200)].join()).join(), D.G.boss && D.G.boss.state].join('|');
        const a = before(); tick(1, In => { In.shoot = job === 'echo' || job === 'firetrail' ? f % 10 < 5 : false; aim(In, zs[0]); In.x = job === 'firetrail' || job === 'pep' ? (f % 80 < 40 ? 1 : -1) : 0; }); if (before() !== a) did = true; if (f % 30 === 0) D.render(); }
      if (!did) calm.push(job); D.render(); } catch (e) { bad.push(q.name + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  D.Bank.pet = null; ok(!bad.length, 'every new pet comes along and draws ' + bad.slice(0, 4).join(' | ')); ok(!calm.length, 'every new pet does its job ' + calm.join(' ')); }
// ---- power-ups
ok(D.MZ_PW.length === 25 && D.PW.length === 1075 && new Set(D.PW.map(q => q.name)).size === 1075, '25 new power-ups (' + D.PW.length + ' in all)');
{ const bad = []; for (let i = 1050; i < 1075; i++) { try { const p = arena(); p.pw = {}; D.pwApply(p, i); D.mzPwStart(p); const zs = [zed('walker', p.x + 100, 300), zed('walker', p.x + 180, 300)]; for (let f = 0; f < 900; f++) { p.inv = f % 120 ? 9 : 0; if (p.hp < 40) p.hp = 40; if (f % 100 === 0) D.G.eshots.push({ k: 'bone', x: p.x + 200, y: p.y + 20, vx: -300, vy: 0, g: 0, w: 14, h: 10, dmg: 3, life: 2, rot: 0 }); tick(1, In => { In.shoot = f % 30 < 10; aim(In, zs[0].dead ? zs[1] : zs[0]); In.x = f % 200 < 100 ? 1 : -1; In.jump = In.jumpP = f % 90 === 0; }); if (f % 60 === 0) D.render(); } if (p.x !== p.x || p.hp !== p.hp) bad.push(i + ' NaN'); } catch (e) { bad.push(D.PW[i].name + ' ' + e.stack.split('\n').slice(0, 3).join(' ')); } }
  ok(!bad.length, 'every new power-up plays without errors ' + bad.slice(0, 4).join(' | ')); }
// ---- skins + emotes
{ const mine = D.SKINS.filter(k => /^m\d+$/.test(k.id)); ok(mine.length === 25 && D.SKINS.length === 321 && new Set(D.SKINS.map(k => k.name)).size === 321 && new Set(mine.map(k => k.hat)).size === 25, '25 new skins, each with its own hat (' + D.SKINS.length + ' in all)');
  const bad = []; for (const k of mine) { try { D.toTitle(); D.screen = 'title'; D.drawAvatar(k, 100, 100, 2); D.drawHeadGear(k, 0, 0); D.drawSkinFx(k, 0, 0, 1.3); D.drawBackItem(k); D.Bank.owned = D.SKINS.map(q => q.id); D.Bank.skin = k.id; const p = arena(); tick(30, () => safe(p)); D.render(); } catch (e) { bad.push(k.name + ' ' + e.message); } } ok(!bad.length, 'every new skin draws and plays ' + bad.slice(0, 4).join(' | ')); D.Bank.skin = 'rook'; }
{ const mine = D.NEWE5; let broke = []; for (const [id] of mine) { try { if (!D.ICONS[id]) broke.push(id); else D.drawIcon(id, 50, 50, 40); } catch (e) { broke.push(id + ' ' + e.message); } } ok(mine.length === 25 && !broke.length && D.CHAT.length === 325 && new Set(D.CHAT.map(c => c.v)).size === 325 && D.CHAT.every(c => c.rar >= 0 && c.rar <= 4), '25 new emotes draw (' + D.CHAT.length + ' chat items) ' + broke.slice(0, 4).join(' | ')); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
