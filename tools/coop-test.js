// Playing the game modes together: two (or three) real copies of the game in one process, talking through a pretend server.
// Usage: node tools/coop-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const HUB = {};      // room name -> [clients]
function makeRT(uid) {
  return () => {
    const rt = { h: {}, key: null, name: null, meta: null,
      on(e, f) { this.h[e] = f; }, async connect() {}, look() {},
      async join(name, key) { this.name = name; this.key = key || uid; (HUB[name] = HUB[name] || []).push(this); setTimeout(() => this.state(), 1); },
      state() { const s = {}; for (const c of HUB[this.name] || []) if (c.meta) s[c.key] = { metas: [c.meta] }; this.h.presence_state && this.h.presence_state(s); },
      track(meta) { this.meta = meta; for (const c of HUB[this.name] || []) c.state(); },
      broadcast(ev, p) { const data = JSON.stringify(p); for (const c of HUB[this.name] || []) if (c !== this) setTimeout(() => c.h.broadcast && c.h.broadcast({ event: ev, payload: JSON.parse(data) }), 1); return '1'; },
      close() { const a = HUB[this.name] || []; const i = a.indexOf(this); if (i >= 0) a.splice(i, 1); for (const c of a) c.state(); },
    };
    return rt;
  };
}
function boot(uid) {
  const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
  const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
  const store = {}, ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: 960, innerHeight: 540,
    document: { getElementById: el, createElement: el }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext('let __s = ' + (uid.charCodeAt(1) * 977 + 5) + '; Math.random = () => { __s = (__s * 1664525 + 1013904223) >>> 0; return __s / 4294967296; };', ctx);
  vm.runInContext('(function(){' + SRC + '\n})();', ctx);
  const D = ctx.DD;
  D.CONFIG.askDifficulty = false; D.CONFIG.doorbell = 'supabase'; D.CONFIG.p2p = false; D.CONFIG.online = true; D.CONFIG.randomMaps = true;
  D.Account.user = { id: uid }; D.Account.profile = { username: 'player_' + uid }; D.Account.session = { access_token: 'x' }; D.Account.submitMode = async (...a) => { D.sent = (D.sent || []).concat([a]); }; D.Account.saveBank = () => {};
  D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; D.Net.makeRT = makeRT(uid); D.uid = uid;
  return D;
}
// run all the games a little, letting messages travel
async function play(games, sec, each) {
  for (let i = 0; i < sec * 10; i++) {
    for (const D of games) { for (let k = 0; k < 6; k++) { if (each) each(D); D.pwPick = null; D.pwPending = false; if (D.screen === 'play') D.tick(1 / 60, [D.idleInput()]); else { D.G.endT += 1 / 60; D.G.clearT += 1 / 60; D.Net.tick(1 / 60); } } }
    await sleep(3);
  }
}
const god = D => { const p = D.G.players[0]; if (p && !p.downed) { p.inv = 9; p.hp = 1e9; } };
const killAll = D => { god(D); if (D.Net.isHost()) for (const z of D.G.zs) if (!z.dead) { z.revived = true; D.killZombie(z, null); } };
async function room(mode, diff, n) {
  for (const k in HUB) delete HUB[k];
  const games = ['aa', 'bb', 'cc'].slice(0, n || 2).map(boot); const [A] = games;
  A.Net.diff = diff; await A.Net.open('ROOM1', true, 4); A.Net.mode = mode; A.enterLobby();
  for (const D of games.slice(1)) { await D.Net.open('ROOM1', false, 4); D.enterLobby(); }
  await sleep(30);
  return games;
}

(async () => {
  // ---- boss rush together
  { const [A, B] = await room('rush', 1);
    ok(A.Net.isHost() && !B.Net.isHost() && A.Net.count() === 2 && B.Net.count() === 2, 'two players in one room, the first one leads');
    ok(B.Net.mode === 'rush', 'the friend sees which mode it is'); try { A.render(); B.render(); ok(true, 'both lobbies draw'); } catch (e) { ok(false, 'lobby ' + e.stack); }
    A.Net.start(); await play([A, B], 1, god);
    ok(A.G.mode === 'rush' && B.G.mode === 'rush' && A.screen === 'play' && B.screen === 'play', 'both are in the boss fight');
    ok(A.G.boss && B.G.boss && A.G.boss.v.name === B.G.boss.v.name && B.Net.isClient(), 'same boss, the leader runs it');
    ok(A.G.boss.max > 1500 * 1.3 && Math.abs(B.G.boss.max - A.G.boss.max) < 2, 'the boss has more health with two players (' + A.G.boss.max + ')');
    ok(Object.keys(A.G.remotes).length === 1 && Object.keys(B.G.remotes).length === 1, 'they see each other');
    A.G.boss.state = 'walk'; A.G.boss.hp = 1; A.hurtBoss(A.G.boss, 999, A.G.players[0]); await play([A, B], 4, god);
    ok(A.screen === 'rushreward' && B.screen === 'rushreward', 'both get to pick a reward');
    B.G.clearT = 1; B.rushPickReward(1); await play([A, B], 1.5, god); ok(A.screen === 'rushreward' && B.screen === 'rushreward', 'it waits for everyone');
    A.G.clearT = 1; A.rushPickReward(0); await play([A, B], 3, god);
    ok(A.screen === 'play' && B.screen === 'play' && A.G.md.n === 2 && B.G.md.n === 2 && A.G.boss.v.name === B.G.boss.v.name, 'both go on to boss 2 together');
    ok(B.G.players[0].guns.some(g => g.lv === 1) && !A.G.players[0].guns.some(g => g.lv === 1), 'each got their own reward');
    ok(A.ModeScores.get(A.ModeScores.key('rush', 1, 2)).score === 1 && !A.ModeScores.get('rush'), 'saved on the 2-player board, not the solo one');
    ok((A.sent || []).some(a => a[0] === 'rush-p2') && (B.sent || []).some(a => a[0] === 'rush-p2'), 'both send it to the rush-p2 board');
    // one goes down, the other keeps fighting; both down = over
    const down = D => { const p = D.G.players[0]; p.inv = 0; p.hp = 1; p.shield = 0; p.shields = 0; D.hurtPlayer(p, 900, 1, true, { k: 'boss' }); };
    down(B); await play([A, B], 1, D => { if (D === A) god(D); }); ok(B.G.players[0].downed && A.screen === 'play' && B.screen === 'play', 'one down: the run goes on');
    down(A); await play([A, B], 4); ok(A.screen === 'over' && B.screen === 'over', 'everyone down: game over for both'); try { A.render(); B.render(); ok(true, 'both game over screens draw'); } catch (e) { ok(false, e.stack); }
    A.G.endT = 1; A.onKey('Enter'); await play([A, B], 2, god); ok(A.screen === 'play' && B.screen === 'play' && A.G.md.n === 1 && B.G.md.n === 1, 'the leader can start again for everyone'); }
  // ---- survival together
  { const [A, B] = await room('survival', 2);
    A.Net.start(); await play([A, B], 2, god); ok(A.G.diff === 2 && B.G.diff === 2, 'the leader picks the difficulty (Hard)');
    await play([A, B], 8, god); ok(A.G.md.wave === 1 && B.G.md.wave === 1, 'the wave starts for both (' + A.G.md.wave + '/' + B.G.md.wave + ')');
    await play([A, B], 4, god); ok(B.G.zs.length > 0 && B.G.zs.every(z => z.proxy), 'the friend sees the zombies the leader runs (' + B.G.zs.length + ')');
    const coinsB = B.G.coins; let guard = 0; while (!(A.G.md.brk > 0) && guard++ < 80) await play([A, B], 1, killAll);
    await play([A, B], 1, god); ok(A.G.md.brk > 0 && B.G.md.brk > 0 && B.G.coins > coinsB, 'wave cleared: both are paid and get the break');
    for (let w = 2; w <= 10; w++) { A.G.md.brk = 0.05; guard = 0; await play([A, B], 0.5, god); if (w === 10) { await play([A, B], 1, god); ok(A.G.boss && B.G.boss, 'wave 10 boss shows for both'); }
      while (!(A.G.md.brk > 0) && guard++ < 120) await play([A, B], 1, D => { killAll(D); if (D.Net.isHost() && D.G.boss && D.G.boss.state !== 'dead' && D.G.boss.state !== 'intro') D.hurtBoss(D.G.boss, 1e7, D.G.players[0]); }); }
    ok(A.G.md.wave === 10 && B.G.md.wave === 10 && B.screen === 'play', 'ten waves together (' + A.G.md.wave + '/' + B.G.md.wave + ')'); }
  // ---- base defense together
  { const [A, B] = await room('defense', 0);
    A.Net.start(); await play([A, B], 2, god); ok(A.G.coins === 220 && B.G.coins === 220, 'each player has their own 220 coins');
    const at = (D, i) => { const p = D.G.players[0]; p.x = D.G.md.spots[i].x - p.w / 2; p.y = 15 * D.T - p.h; };
    at(B, 2); ok(B.buildItem('wall'), 'the friend builds a barricade'); await play([A, B], 1, god); ok(A.G.md.spots[2].kind === 'wall' && B.G.md.spots[2].kind === 'wall' && B.G.coins === 160 && A.G.coins === 220, 'it appears for both and only the builder pays');
    at(A, 4); A.buildItem('turret'); await play([A, B], 1, god); ok(B.G.md.spots[4].kind === 'turret' && B.G.turrets.length === 1 && B.G.turrets[0].visual, 'the friend sees the turret');
    at(B, 4); B.buildItem('spikes'); await play([A, B], 1, god); ok(A.G.md.spots[4].kind === 'turret' && B.G.md.spots[4].kind === 'turret', 'a taken spot can not be built over');
    A.G.md.brk = 0.05; await play([A, B], 12, god); ok(A.G.md.wave === 1 && B.G.md.wave === 1, 'the wave starts');
    A.G.md.house = 321; await play([A, B], 1, D => { god(D); if (D === A) D.G.zs.forEach(z => { z.stun = 9; }); }); ok(Math.abs(B.G.md.house - 321) < 1, 'the house health is shared');
    A.G.md.house = 0; await play([A, B], 4, god); ok(A.screen === 'over' && B.screen === 'over' && B.G.md.lost, 'the house breaking ends it for both'); try { A.render(); B.render(); ok(true, 'defense game over draws'); } catch (e) { ok(false, e.stack); } }
  // ---- daily race with three
  { const [A, B, C] = await room('daily', 1, 3);
    A.Net.start(); await play([A, B, C], 2, god);
    const snap = D => D.LV.grid.map(r => r.join('')).join('') + D.G.players[0].guns.map(g => g.id).join();
    ok([A, B, C].every(D => D.G.mode === 'daily' && D.screen === 'play' && D.Net.race && !D.Net.isClient() && !D.Net.isHost()), 'a race: everyone runs their own world'); ok(snap(A) === snap(B) && snap(B) === snap(C), 'same map and guns');
    ok(Object.keys(A.G.remotes).length === 2 && Object.keys(C.G.remotes).length === 2, 'they see each other'); ok(B.G.zs.length > 0 && !B.G.zs[0].proxy && B.G.md.party === 3, 'own zombies, 3-player board');
    const finish = D => { D.G.left = 0; D.G.need = 0; D.G.exitLock = false; const p = D.G.players[0]; if (D.LV.exitY === undefined) p.x = D.LV.exitX + 10; else { p.x = D.LV.exitX + D.T / 2 - p.w / 2; p.y = D.LV.exitY - p.h; } };
    finish(B); await play([A, B, C], 1, god); ok(B.screen === 'modeover' && A.screen === 'play' && C.screen === 'play', 'one finishes, the others keep racing');
    ok(A.G.md.results && A.G.md.results.bb, 'the others hear the time'); finish(A); await play([A, B, C], 1, god); ok(A.screen === 'modeover', 'the second one finishes'); try { A.render(); B.render(); C.render(); ok(true, 'race screens draw'); } catch (e) { ok(false, e.stack); }
    ok((B.sent || []).some(a => a[0] === 'daily-p3'), 'sent to the daily-p3 board');
    const p = C.G.players[0]; p.inv = 0; p.hp = 1; p.shield = 0; C.hurtPlayer(p, 900, 1, true, { k: 'spikes' }); await play([C], 4); ok(C.screen === 'over', 'dying in a race ends only your own run'); }
  // ---- the leader leaves
  { const [A, B] = await room('survival', 1);
    A.Net.start(); await play([A, B], 9, god); A.Net.leave(); await play([B], 5); ok(B.screen === 'over', 'if the leader leaves, the run ends cleanly'); }
  // ---- normal online game still works
  { for (const k in HUB) delete HUB[k]; const A = boot('aa'), B = boot('bb'); await A.Net.open('ROOM2', true); A.enterLobby(); await B.Net.open('ROOM2', false); B.enterLobby(); await sleep(30); ok(!B.Net.mode, 'a normal party has no mode');
    A.Net.start(); await play([A, B], 3, god); ok(!A.G.mode && !B.G.mode && B.Net.isClient() && B.G.zs.length >= 0 && A.G.stage === 1 && B.screen === 'play', 'the normal online game starts as before'); }
    // ---- CREATE PARTY: make it, join with the code, the leader picks the game in the lobby
  { for (const k in HUB) delete HUB[k]; const [A, B] = ['aa', 'bb'].map(boot);
    const tap = (D, r) => { D.mouse.x = r[0] + r[2] / 2; D.mouse.y = r[1] + r[3] / 2; D.onClick(); };
    A.PARTY.mode = null; A.Diff.cur = 1; await A.makeParty(); await B.joinParty(A.Net.code); await sleep(30);
    ok(A.screen === 'lobby' && B.screen === 'lobby' && A.Net.capNow() === 4 && B.Net.count() === 2, 'CREATE PARTY makes a party of up to 4 and a friend joins with the code');
    A.render(); B.render();
    tap(B, B.LOB_GAME(3)); await sleep(20); ok(!A.Net.mode && !B.Net.mode, 'a friend cannot pick the game');
    for (const [i, id] of [[1, 'rush'], [2, 'daily'], [3, 'survival'], [4, 'defense'], [5, 'weekly'], [0, null]]) { tap(A, A.LOB_GAME(i)); await sleep(20); ok(A.Net.mode === id && B.Net.mode === id, 'the leader picks ' + (id || 'PLAY') + ' and the friend sees it'); A.render(); B.render(); }
    tap(A, A.LOB_DIFF); await sleep(20); ok(A.Net.diff === 2 && B.Net.diff === 2, 'and the difficulty');
    tap(A, A.LOB_GAME(1)); await sleep(20); tap(B, B.LOB_GUNS); ok(B.screen === 'rushpick', 'PICK GUNS opens the gun picker from the party');
    B.RUSH_PICK.length = 0; ['smg', 'rifle', 'sniper'].forEach(g => B.rushToggle(g)); B.render(); B.onKey('Enter'); ok(B.screen === 'lobby' && B.Net.online, 'DONE goes back to the party');
    A.Net.start(); await play([A, B], 1, god);
    ok(A.G.mode === 'rush' && B.G.mode === 'rush' && A.screen === 'play' && B.screen === 'play', 'START puts everyone in the picked game');
    ok(B.G.players[0].guns.some(g => g.id === 'sniper'), 'with the guns they picked');
    A.toTitle(); B.toTitle();
  }
  { for (const k in HUB) delete HUB[k]; const [A, B] = ['aa', 'bb'].map(boot);
    A.PARTY.mode = null; await A.makeParty(); await B.joinParty(A.Net.code); await sleep(30); A.onKey('Enter'); await play([A, B], 1, god);
    ok(!A.G.mode && !B.G.mode && A.screen === 'play' && B.screen === 'play' && A.G.stage === 1 && B.G.stage === 1, 'a party can play the normal stages too');
    A.toTitle(); B.toTitle();
  }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
