// Bug hunt part 2: broken saves, accounts + leaderboard (fake server), limits, full online rooms + junk messages, huge stages, every screen.
// Usage: node tools/bughunt2.js [part: all|saves|account|limits|online|stages|screens]
const fs = require('fs'), path = require('path'), vm = require('vm'), PART = process.argv[2] || 'all';
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>')[1].split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
function boot(store, extra) {      // a fresh copy of the game, with this device storage
  const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
  const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540, querySelectorAll: () => [], querySelector: () => el(), appendChild() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
  let seed = 7; const M = Object.create(Math); M.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const ctx = { console, Math: M, Date, JSON, Promise, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, performance, TextEncoder, TextDecoder, crypto: globalThis.crypto, URL, Uint8Array, Float32Array, Float64Array, Int32Array, Uint32Array, Uint16Array, Map, Set, WeakMap, Proxy, Symbol, Array, Object, String, Number, Boolean, RegExp, Error, isFinite, parseInt, parseFloat, Infinity, NaN, BigInt,
    document: { getElementById: el, createElement: el, body: el(), head: el(), addEventListener() {}, fonts: { load: () => Promise.resolve() } }, addEventListener() {}, innerWidth: 960, innerHeight: 540, localStorage: ls, requestAnimationFrame() {}, navigator: { userAgent: 'node', getGamepads: () => [] }, location: { protocol: 'http:', search: '', hostname: 'localhost' },
    fetch: (extra && extra.fetch) || (() => Promise.reject(new Error('offline'))), matchMedia: () => ({ matches: false, addEventListener() {} }) };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(SRC, ctx, { timeout: 60000 }); ctx.DD.CONFIG.askDifficulty = false; ctx.DD.Diff.cur = 0; return ctx.DD;
}
const In = o => Object.assign({ x: 0, jump: false, down: false, sprint: false, shoot: false, rope: false, use: false, heal: false, reload: false, swap: false, special: false, swapTo: 0, wheel: 0, aimMode: 'auto', aim: 0, aimX: 0, aimY: 0 }, o || {});
const play = (D, frames, rnd) => { const p = D.G.players[0]; for (let f = 0; f < frames; f++) { D.tick(1 / 60, [In({ x: Math.sin(f / 40) > -0.3 ? 1 : -1, jump: f % 31 < 6, shoot: f % 50 < 30, rope: f % 140 === 3, throw: f % 300 === 5, ab1: f % 400 === 9 })]); if (f % 60 === 0) D.render(); if (p.hp < 30) p.hp = 80; } };
(async () => {
// ---------- 1. broken / strange saves on the device never stop the game ----------
if (PART === 'all' || PART === 'saves') {
  const keys = ['dd_bank', 'dd_best', 'dd_career_won', 'dd_daily', 'dd_drafts', 'dd_keys', 'dd_lang', 'dd_mis', 'dd_mute', 'dd_pub', 'dd_session', 'dd_streak', 'dd_su', 'dd_tut', 'dd_vol', 'dd_career', 'dd_ach', 'dd_pw'];
  const junk = ['', 'null', '{', '[]', '123', '-1e309', '"text"', 'NaN', '{"coins":"lots","owned":5,"skin":{},"chatOwned":[1e9,-1,"x"],"chatSlots":"a","clsOwned":{"a":1},"cls":"zz","petOwned":[null],"pet":7}', '{"coins":1e300,"owned":["rook","n1","r49","<b>"],"stage":1e12,"guns":[{"id":"nope"},null,7],"up":{"hp":1e9},"bandages":-5}', '[[[[[[[[[[[[[[[[[[[[1]]]]]]]]]]]]]]]]]]]]', 'x'.repeat(200000)];
  let bad = [], n = 0;
  for (const k of keys) for (const j of junk) { n++; try { const D = boot({ [k]: j, dd_lang: k === 'dd_lang' ? j : 'en' }); D.render(); D.startRun(1); D.pwPick = null; D.screen = 'play'; play(D, 120); D.render();
      const B = D.Bank; if (!(B.coins >= 0 && B.coins <= 1e8 && Number.isFinite(B.coins))) bad.push(k + ': coins ' + B.coins); if (!Number.isFinite(D.G.best) || typeof D.G.best !== 'number') bad.push(k + ': best ' + D.G.best);
      if (k === 'dd_career') { D.startCareer(true); D.screen = 'play'; play(D, 60); if (!(D.G.stage >= 1 && D.G.stage < 10000)) bad.push('career stage ' + D.G.stage); }
      D.screen = 'skins'; for (const t of D.LOCK_TABS) { D.LOCK.tab = t; D.render(); } D.screen = 'daily'; D.render(); D.screen = 'mylevels'; D.render();
    } catch (e) { bad.push(k + ' = ' + j.slice(0, 30) + ': ' + e.message); } }
  ok(!bad.length, n + ' broken saves (' + keys.length + ' save slots x ' + junk.length + ' kinds of junk): the game still starts, plays and draws every menu ' + bad.slice(0, 6).join(' | '));
}
// ---------- 2. accounts + leaderboard against a fake server that misbehaves ----------
if (PART === 'all' || PART === 'account') {
  let mode = 'ok', rows = []; const prof = { id: 'u1', username: 'Tester', best_stage: 3, total_kills: 10, runs: 2, wallet: 50, skins: '', skin: 'rook' };
  const reply = (status, data) => Promise.resolve({ ok: status < 300, status, text: () => Promise.resolve(typeof data === 'string' ? data : JSON.stringify(data)) });
  const fetch = (url, o) => { const u = new URL(url), body = o && o.body ? JSON.parse(o.body) : {};
    if (mode === 'down') return Promise.reject(new TypeError('Failed to fetch')); if (mode === 'hang') return new Promise(() => {}); if (mode === '500') return reply(500, '<html>Internal error</html>');
    if (u.pathname === '/auth/v1/token') return reply(200, { access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'u1', email: 'tester@x' } });
    if (u.pathname === '/rest/v1/profiles') return reply(200, o && o.method === 'PATCH' ? [] : [Object.assign({}, prof)]);
    if (u.pathname === '/rest/v1/rpc/leaderboard') return reply(200, rows); if (u.pathname === '/rest/v1/rpc/list_friends') return reply(200, mode === 'junkfriends' ? [null, 5, { username: '<img src=x onerror=alert(1)>', status: 'accepted' }, { status: 'weird' }] : []);
    return reply(200, []); };
  const D = boot({ dd_lang: 'en' }, { fetch }); D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; const A = D.Account; let bad = [];
  const tryLB = async (r, label) => { rows = r; D.RANKS.busy = false; try { await D.openRanks(); D.screen = 'ranks'; D.render(); D.render(); } catch (e) { bad.push(label + ': ' + e.message); } };
  await tryLB([], 'empty'); await tryLB([{}], 'blank row'); await tryLB([{ username: null, best_stage: null, total_kills: null }], 'nulls'); await tryLB(Array.from({ length: 1000 }, (_, i) => ({ username: 'p' + i, best_stage: 1000 - i, total_kills: i })), '1000 rows');
  await tryLB([{ username: 'x'.repeat(5000), best_stage: 1e300, total_kills: -5 }, { username: '<script>', best_stage: 'NaN', total_kills: {} }], 'junk'); await tryLB('not a list', 'string'); await tryLB({ error: 1 }, 'object');
  mode = '500'; await tryLB([], '500'); mode = 'down'; await tryLB([], 'offline'); const msgOff = D.RANKS.msg;
  mode = 'hang'; D.RANKS.busy = false; const p = D.openRanks(); await new Promise(r => setTimeout(r, 50)); const busyHang = D.RANKS.busy; mode = 'ok';
  ok(!bad.length, 'the leaderboard copes with empty, broken, huge (1000 players) and junk data, server errors and no internet ' + bad.join(' | '));
  ok(/internet|load/i.test(msgOff), 'no internet: the leaderboard says so ("' + msgOff + '")');
  { await new Promise(r => setTimeout(r, 13000)); ok(!D.RANKS.busy, 'a server that never answers does not freeze the leaderboard forever (gives up after a few seconds)'); }
  D.RANKS.rows = Array.from({ length: 50 }, (_, i) => ({ username: 'p' + i, best_stage: 50 - i, total_kills: i })); D.RANKS.page = 0; D.screen = 'ranks'; D.render(); ok(typeof D.ranksPages === 'function' && D.ranksPages() >= 3, 'all 50 leaderboard players can be seen (pages), not just the top 14');
  // profile coming back broken from the server
  for (const [k, v] of [['best_stage', '999'], ['best_stage', -5], ['best_stage', 1e15], ['best_stage', null], ['wallet', 'lots'], ['wallet', 1e300], ['skins', 'v2:zz:qq:!!'], ['skins', 12], ['username', null]]) {
    const keep = prof[k]; prof[k] = v; try { D.G.best = 2; await A.signIn('Tester', 'secret1'); D.screen = 'title'; D.render(); if (typeof D.G.best !== 'number' || !Number.isFinite(D.G.best) || D.G.best > 1e6) bad.push('profile ' + k + '=' + v + ' -> best ' + D.G.best); if (!(D.Bank.coins >= 0 && D.Bank.coins <= 1e8)) bad.push('profile ' + k + '=' + v + ' -> coins ' + D.Bank.coins); } catch (e) { bad.push('profile ' + k + '=' + v + ': ' + e.message); } prof[k] = keep; }
  ok(!bad.length, 'a broken profile from the server (stage as text, huge or negative numbers, junk skins) never breaks your best stage or coins ' + bad.join(' | '));
  mode = 'junkfriends'; let ef = ''; try { await A.loadFriends(); D.openFriends && D.openFriends(); D.render(); } catch (e) { ef = e.message; } ok(!ef, 'junk in the friends list is handled ' + ef); mode = 'ok';
  bad = []; for (const n of ['ab', 'a'.repeat(17), 'bad name', '<b>x</b>', 'émile', 'name;drop', '']) { let e = ''; try { await A.signUp(n, 'secret1', true); } catch (x) { e = x.message; } if (!/Name|wait/.test(e)) bad.push('accepted bad name ' + n); }
  ok(!bad.length, 'bad account names are refused before anything is sent ' + bad.join(' | '));
}
// ---------- 3. limits ----------
if (PART === 'all' || PART === 'limits') {
  const D = boot({ dd_lang: 'en' }), B = D.Bank; let bad = [];
  B.coins = 0; B.add(1e12); if (!(B.coins <= 1e8)) bad.push('bank goes over the limit: ' + B.coins); B.add(-50); B.add(NaN); B.add('7'); if (!Number.isFinite(B.coins)) bad.push('bank NaN');
  B.owned = D.SKINS.map(k => k.id); B.chatOwned = D.CHAT.map((c, i) => i); B.clsOwned = D.CLASSES.map(c => c.id); B.petOwned = D.PETS.map(q => q.id); const pk = B.pack(); if (pk.length > 400) bad.push('account string too long ' + pk.length);
  const B2 = JSON.stringify([B.owned.length, B.chatOwned.length]); B.owned = ['rook']; B.chatOwned = []; B.clsOwned = []; B.petOwned = []; B.merge(0, pk, 'rook'); if (B.owned.length !== D.SKINS.length || B.clsOwned.length !== D.CLASSES.length || B.petOwned.length !== D.PETS.length) bad.push('owning everything does not survive a save ' + B.owned.length);
  B.coins = D.CRATES[0].price; if (!B.openCrate(0)) bad.push('cannot open a crate with exactly enough'); if (B.openCrate(0)) bad.push('opened a crate without coins'); if (B.coins < 0) bad.push('coins below 0');
  D.startRun(1); D.pwPick = null; D.screen = 'play'; const p = D.G.players[0];
  for (let i = 0; i < 3000; i++) D.dropCoins(p.x + 200, p.y, 5); if (D.G.items.length > 700) bad.push('items pile up: ' + D.G.items.length);
  for (let i = 0; i < 600; i++) D.spawnZombie('walker', 10 + (i % 40), 14, 1); { const t0 = Date.now(); play(D, 120); const ms = (Date.now() - t0) / 120; if (ms > 40) bad.push('600 zombies: ' + ms.toFixed(1) + ' ms a frame'); }
  for (const g of D.GUN_LIST.slice(0, 20)) D.giveGun(p, g); if (p.guns.length > D.MAX_GUNS) bad.push('more than ' + D.MAX_GUNS + ' guns');
  D.giveGun(p, 'minigun'); p.gi = p.guns.findIndex(g => g.id === 'minigun'); p.guns[p.gi].res = 1e6; for (let f = 0; f < 60 * 30; f++) { D.tick(1 / 60, [In({ shoot: true })]); p.hp = 100; } if (D.G.bullets.length > 600) bad.push('bullets pile up ' + D.G.bullets.length);
  for (let i = 0; i < 50; i++) { p.turretInv = 99; D.tryPlaceTurret(p); } if (D.G.turrets.length > 12) bad.push('turrets ' + D.G.turrets.length);
  ok(!bad.length, 'limits: coin bank cap, owning everything still saves, crates, 15,000 coins on the floor, 600 zombies, 20 guns, 30 s of minigun, 50 turrets ' + bad.join(' | '));
}
// ---------- 4. online: full rooms + junk messages ----------
if (PART === 'all' || PART === 'online') {
  const D = boot({ dd_lang: 'en' }), N = D.Net; let bad = [];
  D.startRun(1); D.pwPick = null; D.screen = 'play'; N.online = true; N.playing = true; N.me = 'me'; N.code = 'ABCDE'; const sent = []; N.send = (e, p) => sent.push(e); N.rt = { broadcast() {}, close() {}, track() {} };
  N.members = { me: { name: 'Me', at: 1 } }; for (let i = 0; i < 12; i++) N.members['f' + i] = { name: 'F' + i, at: 2 + i, cap: 10 };
  N.cap = 10; sent.length = 0; N.onMsg('hello', { id: 'f11' }); const fullSent = sent.includes('full'); ok(fullSent && D.ROOM_MAX === 10, 'a room holds 10 players; the 11th+ is told it is full');
  N.members = { me: { name: 'Me', at: 1 } }; for (let i = 0; i < 9; i++) N.members['f' + i] = { name: 'F' + i, at: 2 + i, cap: 10 };
  const junk = () => { const r = Math.random(); return r < 0.1 ? null : r < 0.2 ? 'x'.repeat(Math.floor(Math.random() * 3000)) : r < 0.3 ? NaN : r < 0.4 ? -1e309 : r < 0.5 ? [junk(), junk()] : r < 0.6 ? { a: junk() } : r < 0.7 ? Math.floor(Math.random() * 2e9) - 1e9 : r < 0.8 ? true : r < 0.9 ? Math.random() * 1000 : undefined; };
  const evs = ['chat', 'cleared', 'dmg', 'door', 'full', 'gate', 'hello', 'hits', 'horde', 'level', 'lever', 'links', 'meta', 'mis', 'pass', 'pos', 'relay', 'relayout', 'revived', 'roster', 'rtc', 'snap', 'teamover'];
  const fields = ['to', 'i', 'h', 'd', 'dir', 'st', 'lv', 'x', 'y', 'vx', 'vy', 'g', 'hp', 'mh', 'e', 'pt', 'z', 'b', 'k', 'kg', 'pl', 'ids', 'n', 'r', 'fwd', 'payload', 'meta', 'stage', 'idx', 'seed', 'map', 'a', 'm', 'p', 'rv', 'rvp', 'f', 'sl', 'scr'];
  let n = 0; for (let round = 0; round < 300; round++) for (const ev of evs) { const p = { id: Math.random() < 0.85 ? 'f' + Math.floor(Math.random() * 9) : junk() }; for (const f of fields) if (Math.random() < 0.4) p[f] = junk(); if (ev === 'pos') { p.st = D.G.stage; p.lv = D.G.level; } if (ev === 'snap') { p.st = D.G.stage; p.lv = D.G.level; p.z = Array.from({ length: 5 }, () => [junk(), junk(), junk(), junk(), junk(), junk(), junk(), junk(), junk(), junk(), junk()]); }
    n++; try { N.onMsg(ev, p); if (round % 20 === 0) { D.tick(1 / 60, [In({})]); D.render(); } } catch (e) { bad.push(ev + ': ' + e.message); if (bad.length > 8) break; } }
  const pl = D.G.players[0]; if (!Number.isFinite(pl.x + pl.y + pl.hp)) bad.push('player broke: ' + pl.x + ',' + pl.y + ' hp ' + pl.hp);
  for (const id in D.G.remotes) { const r = D.G.remotes[id]; if (!Number.isFinite(r.x + r.y)) bad.push('friend position broke'); } for (const z of D.G.zs) if (!Number.isFinite(z.x + z.y)) { bad.push('zombie position broke'); break; }
  if (D.screen !== 'play' && D.screen !== 'clear' && D.screen !== 'over') bad.push('screen became ' + D.screen);
  ok(!bad.length, n + ' junk online messages (every type, random sizes and types) from friends and strangers: nothing crashes or breaks ' + [...new Set(bad)].slice(0, 6).join(' | '));
}
// ---------- 5. very high stages ----------
if (PART === 'all' || PART === 'stages') {
  const D = boot({ dd_lang: 'en' }); let bad = [], worst = 0; D.CONFIG.randomMaps = true;
  for (const st of [1, 5, 10, 25, 50, 100, 150, 151, 250, 500, 1000, 2500, 5000, 9999]) { try { D.startRun(1); D.G.stage = st; D.nextLevel(); D.pwPick = null; D.screen = 'play'; const t0 = Date.now(); play(D, 600); const ms = (Date.now() - t0) / 600; worst = Math.max(worst, ms);
      const p = D.G.players[0]; if (!Number.isFinite(p.x + p.y + p.hp)) bad.push(st + ': player NaN'); if (D.G.zs.some(z => !Number.isFinite(z.hp) || !Number.isFinite(z.x))) bad.push(st + ': zombie NaN'); if (D.G.boss && !Number.isFinite(D.G.boss.hp)) bad.push(st + ': boss NaN'); }
    catch (e) { bad.push(st + ': ' + e.stack.split('\n').slice(0, 2).join(' ')); } }
  ok(!bad.length, 'stages 1 to 9,999 load and play 10 s each without breaking (slowest ' + worst.toFixed(1) + ' ms a frame) ' + bad.slice(0, 5).join(' | '));
}
// ---------- 6. every screen, every language, mouse + touch ----------
if (PART === 'all' || PART === 'screens') {
  const D = boot({ dd_lang: 'en' }); let bad = [];
  const screens = ['title', 'lang', 'skins', 'daily', 'ranks', 'levels', 'mylevels', 'create', 'qpick', 'lobby', 'reward', 'careerwin', 'careermenu', 'clear', 'over', 'lvdone', 'tutdone', 'victory', 'controls', 'play'];
  for (const lang of D.LANGS.map(l => l.id || l[0] || l)) { D.setLang(lang); for (const touch of [false, true]) for (const sc of screens) { try { D.touchUI = touch; D.toTitle(); if (sc === 'play') D.startRun(1); else D.screen = sc; D.render(); for (let k = 0; k < 6; k++) { D.mouse.x = (k * 173) % 960; D.mouse.y = (k * 97) % 540; D.onClick(); D.render(); } } catch (e) { bad.push(lang + '/' + sc + (touch ? '/touch' : '') + ': ' + e.message); } } }
  D.setLang('en'); ok(!bad.length, 'all 20 screens x 12 languages x mouse + touch draw and take taps ' + bad.slice(0, 5).join(' | '));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
