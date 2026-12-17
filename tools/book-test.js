// Tests for the BOOK (stats, bosses, zombies, guns, maps), the 50 new awards, PRESTIGE, the free monthly SEASON PASS,
// the career ending at stage 250 and the gentler difficulty after it. Every part runs in a fresh copy of the game.
// Usage: node tools/book-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (c) passes++; else fails++; };
function boot(store, opt) {      // a fresh copy of the game, with this device storage (and optionally a fixed date)
  opt = opt || {};
  const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
  const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540, querySelectorAll: () => [], querySelector: () => el(), appendChild() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
  let seed = opt.seed || 7; const M = Object.create(Math); M.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const RealDate = Date; let DateX = Date;
  if (opt.now) { const fixed = opt.now; DateX = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(fixed.t); } static now() { return fixed.t; } }; }
  const ctx = { console, Math: M, Date: DateX, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, performance, TextEncoder, TextDecoder, crypto: globalThis.crypto, URL, Uint8Array, Float32Array, Float64Array, Int32Array, Uint32Array, Uint16Array, Map, Set, WeakMap, Proxy, Symbol, Array, Object, String, Number, Boolean, RegExp, Error, isFinite, parseInt, parseFloat, Infinity, NaN, BigInt,
    document: { getElementById: el, createElement: el, body: el(), head: el(), addEventListener() {}, fonts: { load: () => Promise.resolve() }, visibilityState: 'visible' }, addEventListener() {}, innerWidth: 960, innerHeight: 540, localStorage: ls, requestAnimationFrame() {}, navigator: { userAgent: 'node', getGamepads: () => [] }, location: { protocol: 'http:', search: opt.search || '', hostname: 'localhost' },
    fetch: () => Promise.reject(new Error('offline')), matchMedia: () => ({ matches: false, addEventListener() {} }) };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(SRC, ctx, { timeout: 60000 }); const D = ctx.DD; D.CONFIG.weekend2x = false; D.CONFIG.lives = 1; D.CONFIG.askDifficulty = false; D.Diff.cur = 0; return D;
}
const In = o => Object.assign({ x: 0, jump: false, down: false, sprint: false, shoot: false, rope: false, use: false, heal: false, reload: false, swap: false, special: false, swapTo: 0, wheel: 0, aimMode: 'auto', aim: 0, aimX: 0, aimY: 0 }, o || {});
const T = 32;
const noErr = f => { try { f(); return ''; } catch (e) { return e.message + ' ' + (e.stack || '').split('\n')[1]; } };
const clickAt = (D, r) => { D.mouse.x = r[0] + r[2] / 2; D.mouse.y = r[1] + r[3] / 2; D.onClick(); };
const finishLevel = D => { const G = D.G, L = D.LV, p = G.players[0]; G.zs = G.zs.filter(z => z.type !== 'nest'); G.exitLock = false; G.need = G.left = 0; if (G.mis) G.mis.state = 'done'; p.x = L.exitX + 40; if (L.exitY !== undefined) { p.x = L.exitX; p.y = L.exitY - p.h; } for (let f = 0; f < 40 && D.screen === 'play'; f++) D.tick(1 / 60, [In()]); };

// ================= 1. WHAT THE BOOK LISTS =================
{ const D = boot({});
  ok(D.BOOK_BOSSES.length === 218 && new Set(D.BOOK_BOSSES.map(b => b.id)).size === 218 && D.BOOK_BOSSES[217].final, 'the book lists all 217 bosses + OMEGA (218, all different)');
  ok(D.BOOK_Z.length === 140 && !D.BOOK_Z.includes('nest') && !D.BOOK_Z.includes('barrel'), 'the book lists all 140 zombie kinds (no nests or barrels)');
  ok(D.BOOK_GUNS.length === 185 && new Set(D.BOOK_GUNS).size === 185 && D.BOOK_GUNS.every(id => D.GUNS[id]), 'the book lists all 185 guns');
  ok(D.BOOK_PLACES.length === 131 && D.BOOK_PLACES.reduce((a, p) => a + p.maps.length, 0) === D.MAPS.length && D.BOOK_PLACES.every(p => p.name && !/undefined/.test(p.name)), 'the book lists 56 kinds of map covering all ' + D.MAPS.length + ' maps');
  ok(D.PLACE_OF.every(i => i >= 0), 'every map belongs to a map kind');
  ok(D.AW.length === 50 && new Set(D.AW.map(a => a.id)).size === 50 && new Set(D.AW.map(a => a.name)).size === 50 && D.AW.every(a => a.reward > 0 && a.what && a.icon), '50 new awards (all with their own name, picture and reward)');
  ok(D.AW.every(a => D.awNeed(a) > 0), 'every award has a goal');
  ok(new Set(D.AW.concat(D.ACH).map(a => a.id)).size === 60, '60 awards in total, no id used twice');
  const sk = D.SKINS.filter(k => k.season), pt = D.PETS.filter(q => q.season);
  ok(sk.length === 12 && pt.length === 12 && new Set(D.SKINS.map(k => k.id)).size === D.SKINS.length && new Set(D.PETS.map(q => q.id)).size === D.PETS.length, '12 season skins + 12 season pets with their own ids');
  ok(pt.every(q => q.jobs.length === 2 && q.jobs.every(j => D.PET_JOBS[j[0]])), 'every season pet has 2 real jobs');
  ok(new Set(D.SKINS.map(k => k.name)).size === D.SKINS.length && new Set(D.PETS.map(q => q.name)).size === D.PETS.length, 'no two skins or pets share a name');
  // crates never give season things
  const B = D.Bank; B.coins = 1e8; let bad = 0; for (let i = 0; i < 6000; i++) { B.coins = 1e8; const r = B.openCrate(i % 20); if (!r) { bad++; continue; } if ((r.kind === 'skin' && D.SKINS.find(k => k.id === r.id).season) || (r.kind === 'pet' && D.PET_BY[r.id].season)) bad++; }
  ok(bad === 0, 'crates never give season-pass skins or pets (6,000 crates)');
}

// ================= 2. STATS ARE COUNTED (and not where they should not be) =================
{ const store = {}, D = boot(store), R = D.Rec;
  D.startRun(1); const G = D.G, p = G.players[0]; G.card = 0; D.pwPick = null; D.pwPending = false;
  ok(R.s.runs === 1, 'starting a run counts a run');
  ok(R.guns.pistol === 1, 'your starting pistol is in the book');
  ok(R.mapsSeen() >= 1 || G.mapId === undefined, 'the map you play is in the book');
  const z = D.spawnZombie('runner', Math.floor(p.x / T) + 3, Math.floor((p.y + p.h) / T)); D.killZombie(z, p);
  ok(R.s.kills === 1 && R.zom.runner === 1, 'a squashed zombie counts (and its kind goes in the book)');
  const bot = { bot: true }; const z2 = D.spawnZombie('walker', Math.floor(p.x / T) + 3, Math.floor((p.y + p.h) / T)); D.killZombie(z2, bot); ok(R.s.kills === 1 && !R.zom.walker, 'zombies squashed by a bot teammate do not count for you');
  const before = { j: R.s.jumps || 0, s: R.s.shots || 0 };
  for (let f = 0; f < 200; f++) { p.inv = 5; D.tick(1 / 60, [In({ jump: f % 30 === 0, shoot: f % 20 < 10 })]); }
  ok((R.s.jumps || 0) > before.j && (R.s.shots || 0) > before.s, 'jumps (' + R.s.jumps + ') and shots (' + R.s.shots + ') are counted');
  ok(R.s.playSec > 3 && R.s.playSec < 4, 'time played is counted (' + R.s.playSec.toFixed(2) + ' s for 200 frames)');
  const h0 = R.s.hooks || 0; p.hookCd = 0; D.fireHook(p, In({ aimMode: 'stick', aim: -1.2 })); ok((R.s.hooks || 0) === h0 + 1, 'grapples are counted');
  D.giveGun(p, 'shotgun'); ok(R.guns.shotgun === 1, 'a new gun goes in the book');
  const lv0 = R.s.levels || 0, nh0 = R.s.nohit || 0; G.lvlHits = 0; finishLevel(D); ok(D.screen === 'clear' && R.s.levels === lv0 + 1 && R.s.nohit === nh0 + 1, 'a cleared level counts (and a no-hit level)');
  D.onLevelClear(); ok(R.s.levels === lv0 + 1, 'a level is never counted twice');
  D.nextLevel(); D.G.card = 0; D.pwPick = null; D.G.players[0].inv = 0; D.hurtPlayer(D.G.players[0], 5); ok(D.G.lvlHits === 1, 'getting hit is noticed'); finishLevel(D); ok(R.s.nohit === nh0 + 1 && R.s.levels === lv0 + 2, 'a level where you got hit is not a no-hit level');
  D.nextLevel(); D.G.card = 0; D.pwPick = null; const d0 = R.s.deaths || 0, P2 = D.G.players[0]; P2.inv = 0; D.hurtPlayer(P2, 99999, 1, true); for (let f = 0; f < 200 && D.screen === 'play'; f++) D.tick(1 / 60, [In()]); ok(D.screen === 'over' && R.s.deaths === d0 + 1, 'a death is counted');
  // boss
  const arena = D.MAPS.findIndex(m => m.gen === 2); D.startRun(1); D.G.stage = 5; D.loadLevel(2, false, 42, arena); D.screen = 'play'; D.G.card = 0; const bid = D.G.boss.v.id; const bk0 = R.s.bossKills || 0; D.G.boss.state = 'walk'; D.hurtBoss(D.G.boss, 1e9, D.G.players[0]);
  ok(R.s.bossKills === bk0 + 1 && R.boss[bid] === 1, 'a beaten boss is counted and goes in the book (' + D.G.boss.v.name + ')');
  for (let f = 0; f < 400 && D.screen === 'play'; f++) D.tick(1 / 60, [In()]); ok(D.screen === 'clear' && R.s.levels >= lv0 + 3, 'beating a boss clears the level (counted)');
  // crates + coins
  const c0 = R.s.crates || 0; D.Bank.coins = 500; D.Bank.openCrate(0); ok(R.s.crates === c0 + 1, 'opening a crate is counted');
  const e0 = R.s.earned || 0; D.Bank.add(123); ok(R.s.earned === e0 + 123, 'coins going into the bank are counted');
  D.Bank.coins = 98765; D.recTick(1.1); ok(R.s.maxBank >= 98765, 'the most coins you ever had in the bank is kept');
  // missions
  D.startRun(1); let tries = 0; while (!D.G.mis && tries++ < 30) D.startRun(1); if (D.G.mis) { const m0 = R.s.missions || 0; D.G.mis.state = 'on'; D.misDone(); ok(R.s.missions === m0 + 1, 'a finished mission is counted'); } else ok(true, '(no mission to test)');
  // custom levels + tutorial do not count
  const k0 = R.s.kills; D.startTutorial(); const tz = D.spawnZombie('walker', 10, 14); D.killZombie(tz, D.G.players[0]); ok(R.s.kills === k0, 'the tutorial does not count');
  // saved and loaded again
  R.save(); const D2 = boot(store); ok(D2.Rec.s.kills === R.s.kills && D2.Rec.zom.runner === 1 && D2.Rec.boss[bid] === 1 && D2.Rec.guns.shotgun === 1 && D2.Rec.s.levels === R.s.levels, 'everything is saved on the device and comes back');
}

// ================= 3. AWARDS =================
{ const D = boot({}), R = D.Rec, A = D.Awards, B = D.Bank;
  const k1 = D.AW.find(a => a.id === 'ak1'); B.coins = 0; R.s.kills = 99; A.check(); ok(!A.has('ak1') && B.coins === 0, 'an award waits until you reach the goal (99 / 100 zombies)');
  R.s.kills = 100; A.check(); ok(A.has('ak1') && B.coins === k1.reward && R.pop.length === 1, 'at 100 zombies ZOMBIE SWATTER unlocks, pays ' + k1.reward + ' coins and pops up');
  A.check(); A.check(); ok(B.coins === k1.reward, 'an award is only paid once');
  B.petOwned = D.PETS.filter(q => !q.season).map(q => q.id); B.clsOwned = D.CLASSES.map(c => c.id); B.owned = D.SKINS.filter(k => !k.season).map(k => k.id); B.chatOwned = D.CHAT.map((c, i) => i);
  D.BOOK_BOSSES.forEach(b => { R.boss[b.id] = 1; }); D.BOOK_Z.forEach(t => { R.zom[t] = 1; }); D.BOOK_GUNS.forEach(id => { R.guns[id] = 1; }); D.BOOK_PLACES.forEach(p => { R.places[p.key] = 1; });
  Object.assign(R.s, { kills: 1e6, bossKills: 1e3, missions: 1e3, nohit: 100, levels: 1e4, crates: 1e4, seasons: 1 }); R.pr.lv = 10; D.Rank.s.rp = 3000; for (let i = 0; i < D.PW.length; i++) D.PWSeen.load()[i] = 1;
  A.check(); ok(D.AW.every(a => A.has(a.id)), 'with everything done, all 50 awards unlock');
  ok(B.coins === D.AW.reduce((s, a) => s + a.reward, 0), 'and pay ' + D.AW.reduce((s, a) => s + a.reward, 0).toLocaleString() + ' coins in total');
  ok(R.pop.length <= 6, 'the pop-up list never grows forever');
  let e = noErr(() => { for (let i = 0; i < 300; i++) D.drawRecPop(); }); ok(!e && R.pop.length < 6, 'the award pop-ups play and go away ' + e);
  e = noErr(() => { D.screen = 'skins'; D.LOCK.tab = 'awards'; for (let pg = 0; pg < 6; pg++) { D.LOCK.page = pg; D.render(); } D.LOCK.page = 0; D.Ach.own = []; D.render(); }); ok(!e, 'the AWARDS tab draws all 6 pages (60 awards) ' + e);
}

// ================= 4. PRESTIGE =================
{ const store = {}, D = boot(store), R = D.Rec, P = D.Prestige;
  ok(!P.can() && R.pr.lv === 0, 'no prestige before you beat the career');
  const arena = D.MAPS.findIndex(m => m.gen === 2); D.startCareer(false); D.G.stage = 1000; D.loadLevel(2, false, 9, arena); D.screen = 'play'; D.G.card = 0; D.G.zs = [];
  ok(D.G.boss && D.G.boss.v.final, 'career stage 1000 is the final boss OMEGA');
  D.G.boss.state = 'walk'; D.hurtBoss(D.G.boss, 1e9, D.G.players[0]); for (let f = 0; f < 600 && D.screen === 'play'; f++) D.tick(1 / 60, [In()]);
  ok(D.screen === 'careerwin' && P.can(), 'beating OMEGA makes PRESTIGE ready');
  let e = noErr(() => { D.G.endT = 2; D.render(); }); ok(!e, 'the ending screen tells you about prestige ' + e);
  D.toTitle(); D.openCareer(); ok(D.screen === 'careermenu', 'the career menu opens');
  e = noErr(() => D.render()); ok(!e, 'the career menu draws the PRESTIGE button ' + e);
  clickAt(D, D.CAREER_PRES); ok(D.screen === 'careermenu' && R.pr.lv === 0, 'the first tap only asks SURE?');
  clickAt(D, D.CAREER_PRES); ok((D.screen === 'play' || D.screen === 'story') && D.G.career && D.G.stage === 1 && R.pr.lv === 1 && !P.can(), 'the second tap prestiges: career starts at stage 1 with a star');
  ok(Math.abs(P.mul() - 1.1) < 1e-9, 'prestige 1 = +10% bank coins');
  const p = D.G.players[0], B = D.Bank, b0 = B.coins; D.G.diff = 0; D.G.items.push({ type: 'coin', val: 10, x: p.x, y: p.y + p.h - 20, w: 24, h: 20, vx: 0, vy: 0, t: 1, bob: 0 }); for (let f = 0; f < 5; f++) D.tick(1 / 60, [In()]);
  ok(B.coins - b0 === 11, 'a 10 coin pickup puts 11 coins in the bank (+10%)');
  e = noErr(() => { D.render(); }); ok(!e, 'the HUD shows the prestige star ' + e);
  R.pr = { lv: 10, ready: true }; ok(!P.can(), 'prestige stops at 10 stars (+100%)');
  R.save(); const D2 = boot(store); ok(D2.Rec.pr.lv === 10, 'prestige is saved');
}

// ================= 5. SEASON PASS =================
{ const now = { t: new Date(2026, 11, 9, 12).getTime() }, store = {}, D = boot(store, { now }), R = D.Rec, S = D.Season, B = D.Bank;
  ok(S.cur() === '2026-12' && S.theme()[0] === 'SNOW KING' && S.daysLeft() === 23, 'December 2026 is the SNOW KING season, 23 days left');
  ok(D.SEASON_XP === 34700 && S.info(0).tier === 0 && S.info(400).tier === 1 && S.info(D.SEASON_XP).tier === 50 && S.info(1e9).tier === 50, '50 tiers, 34,700 XP in total');
  ok(S.reward(25).k === 'skin' && S.reward(25).id === 'sz11' && S.reward(50).k === 'pet' && D.PET_BY[S.reward(50).id].name === 'NORTH STAR DRAGON' && S.reward(5).k === 'crate' && S.reward(1).k === 'coins', 'tier 25 = the season skin, tier 50 = the season pet, every 5th tier = a crate');
  let coins = 0, crates = 0; for (let t = 1; t <= 50; t++) { const r = S.reward(t); if (r.k === 'coins') coins += r.n; if (r.k === 'crate') crates++; } ok(coins > 20000 && crates === 8, 'a full season gives ' + coins.toLocaleString() + ' coins + 8 crates + a skin + a pet');
  // XP from playing
  D.startRun(1); const p = D.G.players[0]; D.G.card = 0; D.pwPick = null; const x0 = R.se.xp; const z = D.spawnZombie('walker', Math.floor(p.x / T) + 3, Math.floor((p.y + p.h) / T)); D.killZombie(z, p); ok(R.se.xp === x0 + 1, 'a zombie gives 1 XP');
  finishLevel(D); ok(R.se.xp === x0 + 26, 'clearing a level gives 25 XP');
  ok(S.claim(1) === null && !R.se.got.includes(1), 'a locked tier cannot be claimed');
  R.se.xp = 400 * 5 + 12 * 10; const inf = S.info(); ok(inf.tier === 5, 'tier 5 reached');
  R.aw = D.AW.map(a => a.id); B.coins = 0; S.claim(1); ok(R.se.got.includes(1) && B.coins === 120, 'claiming tier 1 gives 120 coins');
  S.claim(1); ok(B.coins === 120, 'a tier is only claimed once');
  const res = S.claim(5); ok(res && res.crate === 3 && R.se.got.includes(5), 'tier 5 opens a free BRONZE CRATE');
  // screen + clicks
  D.openSeason(); ok(D.screen === 'season' && D.SEAS.page === 0, 'the SEASON screen opens on the first prize to claim');
  let e = noErr(() => { for (let pg = 0; pg < 5; pg++) { D.SEAS.page = pg; D.render(); } D.SEAS.page = 0; D.render(); }); ok(!e, 'all 5 pages of the season draw ' + e);
  const b1 = B.coins; clickAt(D, D.seasonCard(1)); ok(R.se.got.includes(2) && B.coins > b1, 'tapping tier 2 claims it');
  clickAt(D, D.seasonCard(8)); ok(!R.se.got.includes(9), 'tapping a locked tier does nothing');
  clickAt(D, D.SEASON_ALL); ok([1, 2, 3, 4, 5].every(t => R.se.got.includes(t)), 'CLAIM ALL claims everything you reached');
  for (let i = 0; i < 20 && D.CR2; i++) clickAt(D, [480, 270, 1, 1]); ok(!D.CR2, 'the crate opening can be tapped away');
  clickAt(D, D.LOCK_NEXT); ok(D.SEAS.page === 1, 'the arrows change the page'); D.seasonKey('ArrowLeft'); ok(D.SEAS.page === 0, 'arrow keys work too');
  // tier 25 + 50
  R.se.xp = D.SEASON_XP; ok(S.ready() === 45, 'at the top 45 prizes wait');
  S.claim(25); ok(B.owned.includes('sz11') && B.skin === 'sz11', 'tier 25 gives the SNOW KING skin (and puts it on)');
  S.claim(50); const pet = S.reward(50).id; ok(B.petOwned.includes(pet) && B.pet === pet, 'tier 50 gives the season pet (and brings it along)');
  e = noErr(() => { D.screen = 'skins'; D.LOCK.tab = 'skins'; D.LOCK.page = Math.floor(D.SKINS.length / 14); D.render(); D.LOCK.tab = 'pets'; D.LOCK.page = 7; D.render(); }); ok(!e, 'the locker shows the season skins and pets ' + e);
  // reaching tier 50 counts a season
  R.se.xp = D.SEASON_XP - 10; R.s.seasons = 0; D.G.lvlHits = 0; D.startRun(1); D.G.card = 0; R.se.xp = D.SEASON_XP - 10; finishLevel(D); ok(R.s.seasons === 1, 'finishing all 50 tiers counts a finished season');
  // a new month: leftovers are given, a new season starts
  R.se = { id: '2026-12', xp: 400 + 412 + 424, got: [1] }; B.coins = 0; now.t = new Date(2027, 0, 3, 12).getTime(); S.roll();
  ok(R.se.id === '2027-01' && R.se.xp === 0 && R.se.got.length === 0 && B.coins === 140 + 160, 'a new month starts a new season and gives you what you forgot to claim (' + B.coins + ' coins)');
  ok(S.theme()[0] === 'FROSTBITE' && S.reward(25).id === 'sz0', 'January is the FROSTBITE season');
  R.save(); const D2 = boot(store, { now }); ok(D2.Rec.se.id === '2027-01', 'the season is saved');
  // title button
  D.toTitle(); D.screen = 'title'; e = noErr(() => D.render()); ok(!e, 'the title shows the SEASON button ' + e);
  clickAt(D, D.SEASON_BTN); ok(D.screen === 'season', 'the SEASON button opens the season pass');
  D.seasonKey('Escape'); ok(D.screen === 'title', 'Esc goes back');
}

// ================= 6. THE BOOK SCREEN =================
{ const D = boot({}), R = D.Rec;
  D.screen = 'title'; clickAt(D, D.BOOK_BTN); ok(D.screen === 'book' && D.BK.tab === 'stats', 'the BOOK button opens the book on your stats');
  let e = ''; for (const lang of ['en', 'zh', 'ar', 'hi', 'ru']) { e += noErr(() => { D.setLang(lang); for (const tab of ['stats', 'bosses', 'zombies', 'guns', 'maps']) { D.BK.tab = tab; for (let pg = 0; pg < D.bookPages(); pg++) { D.BK.page = pg; D.render(); } } }); } D.setLang('en');
  ok(!e, 'every book page draws (empty book, 5 languages) ' + e);
  D.BOOK_BOSSES.forEach((b, i) => { if (i % 2) R.boss[b.id] = i; }); D.BOOK_Z.forEach((t, i) => { if (i % 3) R.zom[t] = i * 1000; }); D.BOOK_GUNS.forEach((id, i) => { if (i % 2) R.guns[id] = 1; }); D.BOOK_PLACES.forEach((p, i) => { if (i % 2) { R.places[p.key] = 1; R.maps[p.maps[0]] = 1; } });
  Object.assign(R.s, { kills: 123456789, playSec: 987654, earned: 99999999, maxBank: 1e8, jumps: 1e9 });
  e = noErr(() => { for (const tab of ['stats', 'bosses', 'zombies', 'guns', 'maps']) { D.BK.tab = tab; for (let pg = 0; pg < D.bookPages(); pg++) { D.BK.page = pg; D.render(); } } }); ok(!e, 'every book page draws (half-full book, huge numbers) ' + e);
  { const pg = (tab, per) => { D.BK.tab = tab; return D.bookPages() === Math.ceil(D.bookList().length / per); }; ok(pg('maps', 9), 'maps: 9 big cards a page'); ok(pg('bosses', 10), 'bosses: 10 big cards a page'); ok(pg('zombies', 10), 'zombies: 10 big cards a page'); ok(pg('guns', 12), 'guns: 12 big cards a page'); D.BK.tab = 'guns'; }
  ok(D.fmtN(1234567) === '1,234,567' && D.fmtTime(3725) === '1h 02m' && D.fmtTime(65) === '1m 05s' && D.fmtN(-5) === '0' && D.fmtN(NaN) === '0', 'numbers and times are written nicely');
  D.BK.tab = 'stats'; D.BK.page = 0; clickAt(D, D.BOOK_TAB(1)); ok(D.BK.tab === 'bosses', 'tapping a tab changes it');
  clickAt(D, D.LOCK_NEXT); ok(D.BK.page === 1, 'next page'); clickAt(D, D.LOCK_PREV); clickAt(D, D.LOCK_PREV); ok(D.BK.page === D.bookPages() - 1, 'previous page wraps around');
  D.bookKey('ArrowDown'); ok(D.BK.tab === 'zombies' && D.BK.page === 0, 'arrow down = next tab'); D.bookKey('ArrowRight'); ok(D.BK.page === 1, 'arrow right = next page');
  D.bookKey('Escape'); ok(D.screen === 'title', 'Esc closes the book');
  // dark shapes are made once and reused
  ok(D.silOf('x', 10, 10, () => {}) === D.silOf('x', 10, 10, () => {}), 'the dark shapes of unfound things are drawn once and reused');
}

// ================= 7. ACCOUNT: everything fits in the server's 400 characters and comes back =================
{ const D = boot({}), R = D.Rec, B = D.Bank;
  B.owned = D.SKINS.map(k => k.id); B.chatOwned = D.CHAT.map((c, i) => i); B.chatSlots = B.chatOwned.slice(-8); B.clsOwned = D.CLASSES.map(c => c.id); B.cls = D.CLASSES[49].id; B.petOwned = D.PETS.map(q => q.id); B.pet = D.PETS[71].id; D.Ach.best = 99999; D.Ach.own = D.ACH.map(a => a.id);
  D.BOOK_BOSSES.forEach(b => { R.boss[b.id] = 9; }); D.BOOK_Z.forEach(t => { R.zom[t] = 9; }); D.BOOK_GUNS.forEach(id => { R.guns[id] = 1; }); D.BOOK_PLACES.forEach(p => { R.places[p.key] = 1; }); R.aw = D.AW.map(a => a.id);
  ['kills', 'bossKills', 'levels', 'missions', 'nohit', 'deaths', 'runs', 'crates', 'playSec', 'earned', 'maxBank', 'bestRunCoins', 'seasons'].forEach(k => { R.s[k] = 1e9; }); R.pr = { lv: 10, ready: true }; R.se = { id: '2026-12', xp: 34700, got: Array.from({ length: 50 }, (_, i) => i + 1) };
  const pk = B.pack(); ok(pk.length <= 400, 'with EVERYTHING maxed the account string is ' + pk.length + ' characters (server limit 400)');
  ok(/:x2\./.test(pk), 'and it still carries the book, awards, prestige and season');
  const D2 = boot({}); D2.Bank.merge(0, pk, 'rook'); const R2 = D2.Rec;
  ok(R2.aw.length === 50 && D2.BOOK_BOSSES.every(b => R2.boss[b.id]) && D2.BOOK_Z.every(t => R2.zom[t]) && D2.BOOK_GUNS.every(id => R2.guns[id]) && D2.BOOK_PLACES.every(p => R2.places[p.key]), 'a new device gets the whole book and every award back');
  ok(R2.pr.lv === 10 && R2.s.kills === 1e9 && R2.s.playSec === 1e9, 'and your prestige and stats');
  // a normal player
  const D3 = boot({}), R3 = D3.Rec; R3.s.kills = 5000; R3.boss[D3.BOOK_BOSSES[3].id] = 2; R3.aw = ['ak1']; R3.pr = { lv: 2, ready: false }; R3.se = { id: '2026-12', xp: 999, got: [1, 2] }; const pk3 = D3.Bank.pack();
  const D4 = boot({}), R4 = D4.Rec; R4.s.kills = 7000; R4.s.levels = 3; R4.se = { id: '2026-12', xp: 500, got: [3] }; D4.Bank.merge(0, pk3, 'rook');
  ok(R4.s.kills === 7000 && R4.s.levels === 3 && R4.boss[D4.BOOK_BOSSES[3].id] && R4.aw.includes('ak1') && R4.pr.lv === 2 && R4.se.xp === 999 && [1, 2, 3].every(t => R4.se.got.includes(t)), 'device + account are combined (the best of both, nothing lost)');
  // junk from the server never breaks anything
  const junk = ['x1', 'x1........', 'x1.zzz.ZZ.999999~x~@@.!!!.##.$$.%%.-1,abc,NaN', 'x2.aaa', 'x2.' + '\u7fff'.repeat(60), 'x1.' + 'A'.repeat(300), 'x1....' + '9'.repeat(50), 'x1..zzzzzzzzzzzz', 'x1...999913~zz~__', null, undefined, 42, {}];
  let bad = ''; for (const j of junk) { bad += noErr(() => { D4.Rec.mergeFrom(j); }); }
  ok(!bad && Object.values(R4.s).every(v => Number.isFinite(v) && v >= 0 && v <= 1e9) && R4.pr.lv >= 0 && R4.pr.lv <= 10 && R4.se.xp >= 0 && R4.se.xp <= 34700, 'junk account data never breaks the book ' + bad);
  ok(R4.se.id <= D4.Season.cur(), 'a season from the future is never taken');
  // junk on the device
  for (const v of ['{', 'null', '[]', '"x"', JSON.stringify({ s: { kills: -5, levels: 'abc', x: 1e99 }, boss: { nope: 3, brute0: -1 }, pr: { lv: 99 }, se: { id: 'bad', xp: -9 }, aw: [1, 'nope', 'ak1', 'ak1'], maps: 12345 })]) {
    const st = { dd_rec: v }; let D5, er = noErr(() => { D5 = boot(st); D5.openBook(); D5.render(); D5.openSeason(); D5.render(); }); ok(!er && D5 && Object.values(D5.Rec.s).every(n => Number.isFinite(n) && n >= 0 && n <= 1e9) && D5.Rec.pr.lv <= 10 && new Set(D5.Rec.aw).size === D5.Rec.aw.length && D5.Rec.aw.every(id => D5.AW.some(a => a.id === id)), 'a broken save (' + v.slice(0, 20) + ') loads safely ' + er); }
}

// ================= 8. CAREER ENDING AT 250 + GENTLER DIFFICULTY AFTER IT =================
{ const D = boot({});
  ok(D.CAREER_END === 1000, 'the career ending is at stage 1000');
  const at = s => { D.startRun(1); D.G.stage = s; return D.DSTAGE(); };
  ok(at(1) === 1 && at(100) === 100 && at(250) === 250 && Math.abs(at(1000) - 362.5) < 1e-9, 'difficulty grows normally up to 250, then much slower (stage 1000 plays like ' + at(1000) + ')');
  const zs = s => { at(s); return D.zScale(); }; ok(zs(1000) < 1.5 * zs(250), 'zombies at stage 1000 have less than 1.5x the health of stage 250 (' + zs(250).toFixed(1) + 'x -> ' + zs(1000).toFixed(1) + 'x)');
  const arena = D.MAPS.findIndex(m => m.gen === 2); D.startCareer(false); D.G.stage = 1000; D.loadLevel(2, false, 99, arena); const b = D.G.boss; ok(b.v.final && b.max > 60000 && b.max < 140000, 'OMEGA at stage 1000 has ' + Math.round(b.max / 1000) + 'k HP (a big but fair final fight)');
  let bad = ''; for (const st of [250, 251, 499, 500, 1000, 5000, 9999]) bad += noErr(() => { D.startRun(1); D.G.stage = st; D.loadLevel(st % 3, false, st, undefined); for (let i = 0; i < 60; i++) { D.G.players[0].inv = 5; D.tick(1 / 60, [In()]); } D.render(); if (D.G.zs.some(z => !Number.isFinite(z.hp + z.max))) bad += st + ' NaN'; });
  ok(!bad, 'stages 250 to 9999 load and play ' + bad);
}
console.log(passes + ' passed, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
