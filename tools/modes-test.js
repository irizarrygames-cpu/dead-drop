// Headless test for the game modes (Boss Rush, Daily Run, Survival, Base Defense), "what got me", share and the rewards. Usage: node tools/modes-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.requestAnimationFrame = () => {};
let seed = 5; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>')[1].split('</script>')[0]);
const D = window.DD, T = D.T; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
D.CONFIG.randomMaps = true; D.CONFIG.missions = true; const In = () => D.idleInput();
D.Diff.cur = 1;      // the difficulty picked on the screen (tests skip the screen)
const tick = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(); D.pwPick = null; D.pwPending = false; D.tick(1 / 60, [In()]); } };
const god = () => { const p = D.G.players[0]; p.inv = 9; p.hp = 1e9; };
const draw = what => { try { D.render(); ok(true, what + ' draws'); } catch (e) { ok(false, what + ' draws: ' + e.stack); } };
const click = r => { D.mouse.x = r[0] + 5; D.mouse.y = r[1] + 5; D.onClick(); };
store.dd_tut = '1';
D.screen = 'title'; draw('title'); D.onKey('KeyG'); ok(D.screen === 'modes', 'G opens game modes'); draw('modes screen');
// ---- boss rush
D.onKey('Digit1'); ok(D.screen === 'rushpick', 'boss rush asks for guns'); draw('gun pick'); D.onKey('Digit1'); D.onKey('Digit3'); D.onKey('Enter'); ok(D.screen === 'rushpick', 'needs 3 guns'); D.onKey('Digit7'); D.onKey('Enter');
{ let G = D.G; ok(D.screen === 'play' && G.mode === 'rush' && G.diff === 1 && G.players[0].guns.length === 4 && G.boss && D.LV.noExit, 'boss rush starts: pistol + 3 guns, a boss, no exit');
  ok(!G.mis && !D.LV.gm.length && G.players[0].shields === 3, 'no missions or traps; 3 shields');
  const names = [], hps = [];
  for (let n = 1; n <= 27; n++) {
    G = D.G; names.push(G.boss.v.name); hps.push(G.boss.max); tick(60, god); draw('rush fight ' + n);
    G.boss.hp = 0; G.boss.state = 'dead'; G.bossDeadT = 0.1; tick(20, god);
    if (n === 1) { ok(D.screen === 'rushreward' && G.md.score === 1, 'beating a boss gives a reward screen'); draw('reward screen'); }
    if (D.screen !== 'rushreward') { ok(false, 'no reward screen at boss ' + n); break; }
    G.clearT = 1; D.rushPickReward(n % 3); if (D.screen !== 'play') { ok(false, 'reward did not continue at ' + n); break; }
  }
  ok(new Set(names.slice(0, 24)).size === 24, 'the first 24 bosses are all different'); ok(names[24] === D.FINAL_BOSS.name, 'boss 25 is OMEGA (' + names[24] + ')'); ok(hps[20] > hps[0] * 1.5, 'later bosses are tougher ' + hps[0] + ' -> ' + hps[20]);
  ok(D.G.md.pws.length > 0 && Object.keys(D.G.players[0].pw).length > 0, 'picked power-ups stay on');
  const p = D.G.players[0]; p.inv = 0; p.hp = 1; p.shield = 0; D.hurtPlayer(p, 500, 1, true, { k: 'boss' }); ok(p.dead, 'you can die'); tick(200); ok(D.screen === 'over', 'game over screen'); draw('rush game over'); ok(D.ModeScores.get('rush').score === 27, 'best score saved (27 bosses)'); ok(/27 bosses/.test(D.shareText()), 'share text: ' + D.shareText());
  D.G.endT = 1; D.onKey('Enter'); ok(D.screen === 'play' && D.G.mode === 'rush' && D.G.md.n === 1 && D.G.players[0].guns.length === 4, 'play again keeps your guns'); }
// ---- daily run
{ D.toTitle(); D.beginMode('daily'); let G = D.G; const snap = () => D.LV.grid.map(r => r.join('')).join('') + '|' + D.G.zs.map(z => z.type + Math.round(z.x) + ',' + Math.round(z.y)).join(';') + '|' + D.G.players[0].guns.map(g => g.id).join() + '|' + D.G.furn.map(f => f.loot.join('+')).join();
  const a = snap(); ok(G.mode === 'daily' && G.players[0].guns.length === 4 && !D.LV.boss && !D.LV.waves && !D.LV.nestN, 'daily run starts on a run-to-the-exit map');
  seed = 999; store.dd_fail = JSON.stringify({ s: 5, n: 9 }); D.beginMode('daily'); ok(snap() === a, 'daily map, zombies, cabinets and guns are the same every try'); delete store.dd_fail;
  tick(90, god); draw('daily run'); G = D.G; const coins = D.Bank.coins; G.left = 0; G.need = 0; G.exitLock = false; const p = G.players[0];
  if (D.LV.exitY === undefined) p.x = D.LV.exitX + 10; else { p.x = D.LV.exitX + D.T / 2 - p.w / 2; p.y = D.LV.exitY - p.h; }
  D.finishDaily(); ok(D.screen === 'modeover' && G.md.ms > 0, 'finishing shows your time'); draw('daily finished'); ok(D.Bank.coins >= coins + 100, '+100 coins the first finish'); const c2 = D.Bank.coins; D.beginMode('daily'); D.G.md.t = 999; D.finishDaily(); ok(D.Bank.coins === c2, 'no second daily bonus'); ok(D.ModeScores.get('daily').ms < 900000, 'keeps your best time'); }
// ---- survival
{ D.toTitle(); D.beginMode('survival'); let G = D.G; ok(G.mode === 'survival' && G.md.brk > 0 && !G.zs.length, 'survival starts with a short break'); draw('survival break');
  tick(60 * 6, god); ok(G.md.wave === 1 && G.md.queue.length + D.modeAlive() === 12, 'wave 1 has 12 zombies on Medium'); tick(60 * 8, god); ok(D.modeAlive() > 0 && G.zs.every(z => z.awake), 'they come for you'); draw('wave 1');
  const kill = () => { for (const z of D.G.zs) if (!z.dead) { z.revived = true; D.killZombie(z, null); } if (D.G.boss && D.G.boss.state !== 'dead') { D.G.boss.hp = 0; D.G.boss.state = 'dead'; D.G.bossDeadT = 0.1; } };
  let stuck = null;
  for (let w = 1; w <= 21; w++) {
    let guard = 0; while (!(D.G.md.brk > 0) && guard++ < 3000) tick(5, () => { god(); kill(); });
    if (!(D.G.md.brk > 0)) { stuck = w; break; }
    if (w === 1) { ok(G.md.brk > 10, 'break after a wave'); D.openShop(); }
    D.G.md.brk = 0.01; tick(2, god); if (D.G.md.wave === 10) ok(!!D.G.boss, 'wave 10 has a boss');
  }
  ok(!stuck && D.G.md.wave >= 21, 'waves 1-21 can all be cleared' + (stuck ? ' (stuck at ' + stuck + ')' : ''));
  const p = D.G.players[0]; for (let i = 0; i < 20; i++) { p.inv = 0; p.hp = 1; p.shield = 0; p.petRev = 0; D.hurtPlayer(p, 500, 1, false, { k: 'z', t: 'brute', a: 'slam' }); } tick(200); ok(D.screen === 'over', 'survival game over'); draw('survival game over'); ok(D.causeInfo(p.cause)[0] === 'BRUTE (slam)', 'what got me: ' + D.causeInfo(p.cause)); ok(D.ModeScores.get('survival').score === D.G.md.wave, 'best wave saved'); }
// ---- base defense
{ D.toTitle(); D.beginMode('defense'); let G = D.G; ok(G.mode === 'defense' && G.md.spots.length === 8 && G.coins === 220, 'base defense starts with 8 spots and 220 coins'); draw('defense build');
  const p = G.players[0], at = i => { p.x = G.md.spots[i].x - p.w / 2; p.y = 15 * D.T - p.h; };
  at(3); ok(D.buildItem('turret') && G.coins === 120 && G.turrets.length === 1, 'build a turret'); at(4); ok(D.buildItem('wall') && G.md.spots[4].kind === 'wall', 'build a barricade'); at(2); ok(D.buildItem('spikes') && G.coins === 20, 'build spikes'); ok(!D.buildItem('turret'), 'no money, no turret'); ok(!D.buildItem('repair'), 'nothing to repair'); draw('defense built');
  D.startWave(); ok(G.md.wave === 1 && G.md.queue.length === 12, 'wave 1 has 12 zombies on Medium'); p.x = 100; p.y = 200; let hurtHouse = false;
  G.turrets.length = 0; for (const s of G.md.spots) s.kind = null;
  tick(60 * 60, () => { god(); p.x = 40; p.y = 60; if (G.md.house < 1000) hurtHouse = true; }); ok(hurtHouse, 'undefended zombies reach and damage the house (' + Math.round(G.md.house) + ')'); draw('defense fight');
  G.md.house = 5; if (D.screen === 'play' && !G.zs.length) D.startWave(); tick(60 * 90, god); ok(D.screen === 'over' && G.md.lost, 'the house breaking ends the game'); draw('defense lost'); ok(D.causeInfo({ k: 'house' })[0].length > 0, 'house cause');
  D.beginMode('defense'); G = D.G; const q = G.players[0]; q.inv = 0; q.hp = 1; q.shield = 0; D.hurtPlayer(q, 500, 1, true, { k: 'spikes' }); ok(!q.dead && G.md.ko > 0 && q.hp > 1 && G.deadT === 0, 'dying only knocks you out'); tick(400); ok(G.md.ko <= 0, 'back after 5 seconds');
  let stuck = null; const sizes = []; for (let w = 1; w <= 25; w++) { if (D.G.md.brk > 0) D.startWave(); sizes.push(D.G.md.queue.length); let guard = 0; while (D.screen === 'play' && !(D.G.md.brk > 0) && guard++ < 6000) tick(5, () => { god(); D.G.md.house = 1000; for (const z of D.G.zs) if (!z.dead) { z.revived = true; D.killZombie(z, null); } }); if (guard >= 6000) { stuck = w; break; } }
  ok(!stuck && D.screen === 'play' && D.G.md.won && D.G.md.wave === 25, 'base defense is endless: 25 waves and still going' + (stuck ? ' (stuck at ' + stuck + ')' : '')); ok(sizes[24] > sizes[14] && sizes[14] > sizes[0], 'waves keep getting bigger ' + sizes[0] + ' ' + sizes[14] + ' ' + sizes[24]); }
// ---- difficulty on every mode
{ const size = d => { D.toTitle(); D.beginMode('survival', null, d); D.startWave(); return D.G.md.queue.length; }; const a = [size(0), size(1), size(2)]; ok(a[0] === 8 && a[1] > a[0] && a[2] > a[1], 'survival waves grow with the difficulty ' + a.join(' '));
  const boss = d => { D.toTitle(); D.beginMode('rush', ['smg', 'rifle', 'shotgun'], d); return D.G.boss.max; }; const b = [boss(0), boss(1), boss(2)]; ok(b[0] < b[1] && b[1] < b[2], 'bosses are tougher on harder levels ' + b.join(' '));
  D.toTitle(); D.Diff.testAsk = true; D.CONFIG.askDifficulty = true;
  for (const [key, id] of [['Digit2', 'daily'], ['Digit3', 'survival'], ['Digit4', 'defense']]) { D.screen = 'modes'; D.onKey(key); ok(D.screen === 'diff', id + ' asks Easy / Medium / Hard'); draw('difficulty screen'); D.onKey('Digit3'); ok(D.screen === 'play' && D.G.mode === id && D.G.diff === 2, id + ' starts on Hard'); D.toTitle(); }
  D.screen = 'rushpick'; D.RUSH_PICK.length = 0; D.rushToggle('smg'); D.rushToggle('rifle'); D.rushToggle('raygun'); D.onKey('Enter'); ok(D.screen === 'diff', 'boss rush asks too'); D.onKey('Escape'); ok(D.screen === 'modes', 'back returns to the modes'); D.screen = 'rushpick'; D.onKey('Enter'); D.onKey('Digit1'); ok(D.G.mode === 'rush' && D.G.diff === 0, 'boss rush on Easy');
  D.Diff.testAsk = false; D.Diff.cur = 1;
  const hit = g => D.GUNS[g.id].power * D.gunDmgMul(g); const guns = D.G.players[0].guns.filter(g => g.id !== 'pistol'); ok(guns.every(g => Math.abs(hit(g) - D.MODE_GUN_POWER) < 0.5), 'every Boss Rush gun is equally strong ' + guns.map(g => Math.round(hit(g))).join()); }
// ---- gun prices
{ const G2 = D.GUNS, ids = Object.keys(G2).filter(i => i !== 'pistol'); ok(ids.every(i => G2[i].power >= G2.pistol.power * 1.25), 'every gun you buy is at least 25% better than the free pistol (weakest ' + Math.min(...ids.map(i => G2[i].power)) + ')');
  ok(!ids.some(a => ids.some(b => G2[a].price > G2[b].price && G2[a].power < G2[b].power)), 'a gun that costs more is never weaker'); ok(Math.max(...ids.map(i => G2[i].power)) <= 510, 'the best guns are capped'); }
// ---- 3 x 5,000 rewards
{ const cat = D.dailyCatalog(), ex = cat.filter(c => c.extra); ok(ex.length === 5000, '5,000 new daily challenges (' + ex.length + ', ' + cat.length + ' in all)'); ok(new Set(ex.map(c => c.text)).size === 5000 && new Set(cat.map(c => c.text)).size === cat.length, 'all different, also from the old ones'); ok(ex.every(c => c.pay >= 60 && c.pay <= 440 && c.n > 0 && !/#/.test(c.text)), 'all have a sensible goal and reward');
  for (const kind of ['day', 'week']) { const all = []; for (let i = 0; i < 5000; i++) all.push(D.giftOf(kind, i)); ok(new Set(all.map(g => g.name)).size === 5000 && all.every(g => g.coins > 0 && g.xp > 0 && !/undefined/.test(g.name)), '5,000 different ' + kind + ' gifts'); }
  const Y = D.Daily; D.toTitle(); Y.check(); const pick = ex.find(c => c.parts && !c.mode && c.parts[0][0] === 'x:jumps'); ok(!!pick, 'a two-goal challenge exists'); Y.list = [pick, ex[0], ex[1]]; Y.prog = [0, 0, 0]; Y.paid = [false, false, false]; Y.sub = [[0, 0], [0, 0], [0, 0]];
  const before = D.Bank.coins, other = pick.parts[1][0].slice(2); Y.bump('jumps', 9999); ok(!Y.paid[0], 'one half is not enough'); Y.bump(other, 99999); ok(Y.paid[0] && D.Bank.coins >= before + pick.pay, 'both halves pay out: ' + pick.text);
  const G0 = D.Gifts, b0 = D.Bank.coins; delete store.dd_gifts; ok(G0.can('day') && G0.can('week'), 'a new player has both gifts'); D.screen = 'reward'; draw('gift screen'); D.giftClaim('day'); D.giftClaim('week'); ok(D.Bank.coins > b0 && !G0.can('day') && !G0.can('week'), 'claimed once'); const b1 = D.Bank.coins; D.giftClaim('day'); ok(D.Bank.coins === b1, 'not twice'); draw('gift screen claimed');
  const names = new Set(); let t = Date.now(); const real = D.Gifts.dayNo; for (let d = 1; d <= 30; d++) { const base = real.call(G0); G0.dayNo = () => base + d; names.add(G0.today('day').name); G0.dayNo = real; } ok(names.size === 30, 'a different gift every day');
  G0.dayNo = () => real.call(G0) + 1; ok(G0.can('day'), 'next day: claimable again'); G0.dayNo = () => real.call(G0) - 5; ok(!G0.can('day'), 'clock set back: nothing'); G0.dayNo = real;
  D.screen = 'daily'; draw('daily challenges'); }
// ---- scores show up, harder hits, the locker draws
{ delete store.dd_modes; D.screen = 'modes'; D.beginMode('survival', null, 1); ok(D.ModeScores.played('survival') === 1, 'starting a mode counts as played'); tick(60 * 6, god); D.toTitle(); ok(D.ModeScores.text('survival', 1) === 'Best: wave 1', 'quitting keeps your survival wave: ' + D.ModeScores.best('survival')); D.beginMode('rush', ['smg', 'rifle', 'shotgun'], 1); D.toTitle(); ok(D.ModeScores.played('rush') === 1 && !D.ModeScores.best('rush'), 'played with no score still says played'); D.openModes(); draw('modes with played');
  D.beginMode('defense', null, 1); D.startWave(); for (let g = 0; g < 3000 && !(D.G.md.brk > 0); g++) tick(5, () => { god(); for (const z of D.G.zs) if (!z.dead) { z.revived = true; D.killZombie(z, null); } }); ok(D.ModeScores.get('defense').score === 1, 'base defense score is saved'); D.screen = 'moderanks'; D.MRANKS.mode = 'defense'; D.MRANKS.rows = [{ username: 'abc', score: 7, ms: 1000 }]; D.MRANKS.msg = ''; draw('defense board');
  const bite = (src) => { D.toTitle(); D.beginMode('survival', null, 0); D.G.stage = 20; const p = D.G.players[0]; p.inv = 0; p.shield = 0; p.shields = 0; p.hp = 100; D.hurtPlayer(p, 20, 1, false, src); return 100 - p.hp; }; const z = bite({ k: 'z', t: 'walker' }), b = bite({ k: 'boss' }); ok(z >= 17 && b > z * 1.2, 'zombies hit harder (' + z + ' from a 20 bite), bosses harder still (' + b + ')');
  D.toTitle(); D.screen = 'skins'; for (const tab of ['skins', 'emotes', 'classes', 'pets', 'crates', 'awards']) { D.LOCK.tab = tab; for (let pg = 0; pg < 11; pg++) { D.LOCK.page = pg; try { D.render(); } catch (e) { ok(false, 'locker ' + tab + ' ' + e.stack); break; } } } D.Bank.coins = 1e7; D.LOCK.tab = 'classes'; D.LOCK.page = 0; D.Bank.clsOwned = D.CLASSES.slice(0, 4).map(c => c.id); D.Bank.cls = D.CLASSES[0].id; draw('class cards');
  for (let i = 0; i < 20; i++) { const res = D.Bank.openCrate(i); D.crateStart2([res]); for (let f = 0; f < 420; f++) { try { D.render(); } catch (e) { ok(false, 'crate ' + i + ' ' + e.stack); f = 1e9; } } D.crateTap(); D.crateTap(); } ok(true, 'all 20 crates open and draw'); D.toTitle(); }
// ---- menu, intro, weekly, sounds, boss moment
{ D.toTitle(); D.screen = 'title'; draw('new title'); const rects = D.titleExtras().map(b => b.r).concat([D.PLAY_BTN, D.careerBtn(), D.MODES_BTN, D.ACCT_BTN || [0, 0, 0, 0], D.modeChip(0), D.modeChip(1), D.modeChip(2)]); let hit = 0; for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], b = rects[j]; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) hit++; } ok(!hit, 'no two main menu buttons overlap');
  click(D.careerBtn()); ok(D.screen === 'careermenu' || D.G.career, 'CAREER works'); D.toTitle(); D.screen = 'title'; click(D.MODES_BTN); ok(D.screen === 'modes', 'GAME MODES works'); D.toTitle(); D.screen = 'title';
  for (const b of D.titleExtras()) { D.screen = 'title'; click(b.r); ok(D.screen !== 'title' || b.id === 'party' || b.id === 'friends' || b.id === 'settings' || b.id === 'install', 'menu button ' + b.id + ' opens something'); D.toTitle(); }
  for (const b of D.moreItems()) { if (b.id === 'bug') continue; D.toTitle(); D.screen = 'more'; click(b.r); ok(D.screen !== 'more', 'MORE > ' + b.id + ' opens something'); }
  D.toTitle(); D.screen = 'more'; draw('more menu'); D.onKey('Escape'); ok(D.screen === 'title', 'Esc leaves MORE');
  delete store.dd_intro; store.dd_gifts = ''; D.openIntro(); for (let i = 0; i < 3; i++) { draw('intro page ' + i); D.onKey('Enter'); } ok(store.dd_intro === '1' && (D.screen === 'title' || D.screen === 'reward'), 'the guide closes and is remembered');
  D.openModes(); click(D.WEEKLY_BTN); ok(D.screen === 'play' && D.G.mode === 'weekly' && D.G.stage === 15 && D.G.players[0].guns.length === 4, 'the weekly challenge starts'); const snap = () => D.LV.grid.map(r => r.join('')).join('') + D.G.players[0].guns.map(g => g.id).join(); const a = snap(); seed = 4242; D.beginMode('weekly', null, 1); ok(snap() === a, 'same map and guns for everyone this week'); ok(new Date(D.weekKey()).getUTCDay() === 1, 'the week starts on Monday (' + D.weekKey() + ')'); tick(60, god); draw('weekly run');
  const coins = D.Bank.coins; D.G.md.t = 60; D.finishDaily(); ok(D.screen === 'modeover' && D.Bank.coins >= coins + 500 && D.ModeScores.text('weekly', 1) === 'This week: 1:00.0', 'finishing pays 500 and saves your time'); draw('weekly finished'); ok(/week/.test(D.shareText()), D.shareText()); D.openModes(); draw('modes with weekly'); D.screen = 'moderanks'; D.MRANKS.mode = 'weekly'; D.MRANKS.rows = [{ username: 'abc', score: 0, ms: 61000 }]; draw('weekly board');
  D.toTitle(); D.beginMode('rush', ['smg', 'rifle', 'shotgun'], 1); tick(200, god); D.G.boss.state = 'walk'; D.G.boss.hp = 1; D.hurtBoss(D.G.boss, 999, D.G.players[0]); ok(D.G.boss.state === 'dead' && D.G.hitStop > 0.1, 'a boss dies with a big freeze'); draw('boss down'); tick(400, god); ok(D.screen === 'rushreward', 'and the game carries on'); D.toTitle(); }
// ---- story, challenges, bug report
{ delete store.dd_story; delete store.dd_career; D.toTitle(); D.Diff.cur = 1; D.startCareer(false); ok(D.screen === 'story' && D.G.story === 1, 'a new career opens with the story'); draw('story'); D.G.endT = 1; D.onKey('Enter'); ok(D.screen === 'play', 'GO closes it');
  for (const st of [100, 250, 500, 750]) { const sb = D.storyBoss(st); ok(!!sb && sb.name === D.STORY_BOSS[st][1], 'stage ' + st + ' has ' + (sb && sb.name)); D.G.stage = st - 1; D.screen = 'clear'; D.nextLevel(); ok(D.screen === 'story' && D.G.story === st && D.G.boss && D.G.boss.v.name === D.STORY_BOSS[st][1], 'story + boss at stage ' + st); draw('story ' + st); tick(5, god); D.G.endT = 1; D.closeStory(); tick(60, god); draw('boss ' + st); }
  D.G.stage = 99; D.screen = 'clear'; D.nextLevel(); ok(D.screen === 'play', 'each story only shows once');
  D.toTitle(); D.beginMode('rush', ['smg', 'rifle', 'raygun'], 2); D.G.md.score = 7; const url = D.challengeLink(), code = url.split('?c=')[1], c = D.readChallenge(code); ok(c && c.m === 'rush' && c.d === 2 && c.v === 7 && c.g.join() === 'smg,rifle,raygun', 'a challenge link keeps mode, difficulty, score and guns');
  for (const bad of ['', 'zzz', D.b64u('{"m":"hack","d":1,"v":5}'), D.b64u('{"m":"rush","d":9,"v":5}'), D.b64u('{"m":"daily","d":1,"v":5}'), D.b64u('[1,2]'), 'x'.repeat(900)]) ok(D.readChallenge(bad) === null, 'a broken link is ignored');
  ok(D.readChallenge(D.b64u('{"m":"rush","d":1,"v":5,"n":"<img src=x>","g":["nuke"]}')).n === 'imgsrcx', 'names from links are cleaned');
  D.toTitle(); D.openChallenge(c); ok(D.screen === 'challenge', 'the link opens the challenge screen'); draw('challenge'); D.onKey('Enter'); ok(D.screen === 'play' && D.G.mode === 'rush' && D.G.diff === 2 && D.G.challenge, 'PLAY starts the same mode'); D.G.md.score = 8; ok(D.challengeVerdict() === 'You beat A friend!', D.challengeVerdict()); D.G.md.score = 2; ok(/To beat/.test(D.challengeVerdict()), D.challengeVerdict());
  D.toTitle(); D.beginMode('daily', null, 1); const snap = D.LV.grid.map(r => r.join('')).join(''); D.G.md.ms = 50000; D.G.md.won = true; const dc = D.readChallenge(D.challengeLink().split('?c=')[1]); D.toTitle(); D.openChallenge(dc); D.playChallenge(); ok(D.LV.grid.map(r => r.join('')).join('') === snap, 'a daily challenge gives the same map');
  D.toTitle(); D.startRun(1); D.G.stage = 6; const rc = D.readChallenge(D.challengeLink().split('?c=')[1]); ok(rc.m === 'run' && rc.v === 6, 'normal runs can be challenges too'); D.toTitle(); D.openChallenge(rc); D.playChallenge(); ok(D.screen === 'play' && !D.G.mode && D.G.challenge, 'and played'); const p = D.G.players[0]; p.inv = 0; p.hp = 1; p.shield = 0; D.hurtPlayer(p, 500, 1, true, { k: 'spikes' }); tick(200); D.G.endT = 1; draw('over with challenge');
  D.toTitle(); D.screen = 'more'; ok(D.moreItems().some(b => b.id === 'bug'), 'REPORT A BUG is in MORE'); }
// ---- normal game untouched
{ D.toTitle(); ok(!D.G.mode, 'back to the menu clears the mode'); D.startRun(1); ok(!D.G.mode && D.LV.title === 'STAGE 1' && !D.LV.noExit, 'a normal run is normal'); const p = D.G.players[0]; D.screen = 'play'; p.inv = 0; p.hp = 1; p.shield = 0; p.petRev = 0; p.petGuard = 0; p.cp = null; D.hurtPlayer(p, 90, 1, true, { k: 'spikes' }); tick(200); ok(D.screen === 'over', 'normal game over'); draw('normal game over'); ok(D.causeInfo(p.cause)[0] === 'spikes', 'what got me: spikes'); ok(/stage 1/.test(D.shareText()), 'share: ' + D.shareText());
  let shared = null; global.navigator.share && 0; }
for (const l of D.LANGS.map(l => l[0])) { D.setLang(l); try { D.screen = 'modes'; D.render(); D.screen = 'rushpick'; D.render(); D.beginMode('defense'); D.render(); } catch (e) { ok(false, l + ' ' + e.message); } } D.setLang('en'); ok(true, 'mode screens draw in all languages');
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
