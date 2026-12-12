// Bug hunt part 3: random player "sessions" that mix everything (runs, deaths, shop, crates, locker, career, tutorial, creator, pause, levels)
// and check that nothing ever breaks. Usage: node tools/bughunt3.js [sessions]
const fs = require('fs'), path = require('path'), tsrc = fs.readFileSync(path.join(__dirname, 'zombie-test.js'), 'utf8'), N = +process.argv[2] || 120;
eval(tsrc.slice(0, tsrc.indexOf('const sig =')).replace('const D = window.DD, T = D.T,', 'var D = window.DD, T = D.T,') + `
D.CONFIG.missions = true; D.CONFIG.easyPaths = true; D.CONFIG.calmer = true; D.CONFIG.randomMaps = true; D.CONFIG.weekend2x = false;
const B = D.Bank, errs = [], seen = {}; let steps = 0;
const SCREENS = new Set(['book', 'season', 'title', 'lang', 'skins', 'daily', 'ranks', 'levels', 'mylevels', 'create', 'qpick', 'lobby', 'reward', 'careerwin', 'careermenu', 'clear', 'over', 'lvdone', 'tutdone', 'victory', 'controls', 'play', 'pwPick', 'story']);
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const playFor = s => { for (let f = 0; f < s * 60 && D.screen === 'play'; f++) { if (D.pwPick && f % 20 === 0) D.pwChoose(R(0, 2)); D.tick(1 / 60, [In({ x: Math.sin(f / 30 + s) > -0.4 ? 1 : -1, jump: f % 29 < 5, shoot: f % 40 < 25, rope: f % 110 === 7, sprint: f % 200 < 100, down: f % 170 === 3, heal: f % 400 === 1, throw: f % 350 === 9, ab1: f % 500 === 2, ab3: f % 450 === 4, use: f % 90 < 10, swapTo: f % 250 === 5 ? R(1, 4) : 0 })]); if (f % 45 === 0) D.render(); } };
const ACTIONS = {
  newRun: () => { D.startRun(R(1, 3)); D.screen = 'play'; }, play: () => { if (D.screen === 'play') playFor(R(1, 8)); },
  die: () => { if (D.screen === 'play') { const p = D.G.players[0]; p.inv = 0; D.hurtPlayer(p, 9999, 0, true); for (let f = 0; f < 120; f++) D.tick(1 / 60, [In({})]); } },
  retry: () => { if (D.screen === 'over') D.retryLevel(); }, next: () => { if (D.screen === 'clear') D.nextLevel(); },
  winLevel: () => { if (D.screen === 'play' && !D.LV.boss) { D.G.exitLock = false; D.G.need = D.G.left = 0; if (D.G.mis) D.G.mis.state = 'done'; const p = D.G.players[0]; p.x = D.LV.exitX + 40; if (D.LV.exitY !== undefined) { p.x = D.LV.exitX; p.y = D.LV.exitY - p.h; } for (let f = 0; f < 30; f++) D.tick(1 / 60, [In({})]); } },
  shop: () => { if (D.screen === 'play' || D.screen === 'clear') { D.openShop(); D.G.coins += R(0, 3000); for (let k = 0; k < R(1, 6); k++) { const items = D.shopPageItems ? D.shopPageItems() : []; if (items.length) try { D.shopTab = pick(['gear', 'guns', 'throw', 'skills', 'up']); const it2 = D.shopPageItems(); if (it2.length) D.buyItem(pick(it2)); } catch (e) { errs.push('buy: ' + e.message); } D.render(); } D.closeShop ? D.closeShop() : (D.shopOpen = false); } },
  crate: () => { B.coins = Math.min(1e8, B.coins + R(0, 30000)); const r = B.openCrate(R(0, 19)); if (r) { D.screen = 'skins'; D.crateStart([r]); for (let f = 0; f < 200; f++) D.render(); D.crateTap(); D.crateTap(); } },
  book: () => { D.openBook(); for (let k = 0; k < 6; k++) { D.bookClick(R(0, 960), R(0, 540)); if (D.screen !== 'book') break; D.render(); D.bookKey(pick(['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Tab'])); D.render(); } D.screen = 'title'; },
  season: () => { D.Rec.se.xp = Math.min(D.SEASON_XP, D.Rec.se.xp + R(0, 4000)); D.openSeason(); for (let k = 0; k < 6; k++) { D.seasonClick(R(0, 960), R(0, 540)); D.render(); if (D.screen !== 'season') break; } for (let i = 0; i < 2000 && D.CR2; i++) { D.render(); if (i % 30 === 0) D.crateTap(); } D.screen = 'title'; },
  prestige: () => { if (Math.random() < 0.3) { D.Rec.pr.ready = true; D.Prestige.go(); } else { D.openCareer(); D.render(); } },
  locker: () => { D.screen = 'skins'; D.LOCK.tab = pick(D.LOCK_TABS); D.LOCK.page = R(0, 20); D.render(); for (let k = 0; k < 4; k++) { D.skinsClick(R(0, 960), R(0, 540)); D.render(); } if (D.CR2) { D.crateTap(); D.crateTap(); } },
  equip: () => { if (B.clsOwned.length) B.cls = Math.random() < 0.3 ? null : pick(B.clsOwned); if (B.petOwned.length) B.pet = Math.random() < 0.3 ? null : pick(B.petOwned); B.skin = pick(B.owned); },
  career: () => { D.startCareer(Math.random() < 0.5); if (D.screen === 'story') D.render(); D.screen = 'play'; }, careerJump: () => { if (D.G.career) { D.G.stage = R(1, 160); D.nextLevel(); } },
  tutorial: () => { D.startTutorial(); D.screen = 'play'; playFor(3); },
  creator: () => { D.toTitle(); if (D.openCreator) D.openCreator(); else D.screen = 'mylevels'; D.render(); D.onClick(); D.render(); },
  pause: () => { if (D.screen === 'play') { D.paused = true; D.render(); D.paused = false; } }, title: () => D.toTitle(),
  menus: () => { D.screen = pick(['daily', 'ranks', 'controls', 'careermenu', 'qpick', 'levels', 'mylevels']); D.render(); D.mouse.x = R(0, 960); D.mouse.y = R(0, 540); D.onClick(); D.render(); },
  keys: () => { D.onKey(pick(['Escape', 'Enter', 'KeyP', 'KeyB', 'KeyN', 'KeyH', 'KeyM', 'KeyI', 'KeyO', 'Digit1', 'Digit5', 'KeyT', 'KeyC', 'Space'])); D.render(); },
  bigStage: () => { D.startRun(1); D.G.stage = R(20, 400); D.nextLevel(); D.screen = 'play'; playFor(2); },
};
const names = Object.keys(ACTIONS), W8 = { play: 6, newRun: 2, die: 2, retry: 2, next: 2, winLevel: 2, shop: 2, crate: 2, locker: 2 };
const bag = []; for (const n of names) for (let k = 0; k < (W8[n] || 1); k++) bag.push(n);
for (let s = 0; s < N; s++) { let trail = []; D.toTitle(); for (let k = 0; k < 18; k++) { const a = pick(bag); trail.push(a); seen[a] = (seen[a] || 0) + 1; steps++;
  try { ACTIONS[a](); } catch (e) { errs.push(trail.join('>') + ': ' + e.stack.split('\\n').slice(0, 2).join(' ')); break; }
  const p = D.G && D.G.players && D.G.players[0], bad = !SCREENS.has(D.screen) ? 'screen ' + D.screen : !(B.coins >= 0 && B.coins <= 1e8) ? 'bank ' + B.coins : !(D.G.coins >= 0 && Number.isFinite(D.G.coins)) ? 'run coins ' + D.G.coins : p && !Number.isFinite(p.x + p.y + p.hp) ? 'player NaN' : D.G.zs.some(z => !Number.isFinite(z.x + z.y)) ? 'zombie NaN' : !(D.G.best >= 0) ? 'best ' + D.G.best : null;
  if (bad) { errs.push(trail.join('>') + ': ' + bad); break; } } }
console.log('actions used:', JSON.stringify(seen));
ok(!errs.length, N + ' random player sessions (' + steps + ' actions mixing runs, deaths, shop, crates, locker, career, tutorial, creator, menus, keys, huge stages): nothing breaks ' + errs.slice(0, 5).join(' || '));
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
`);
