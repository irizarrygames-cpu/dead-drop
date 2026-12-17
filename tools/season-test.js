// 100 years of seasons (none repeat), season prizes survive saving, "how close was I?", and the same level again after dying.
// Usage: node tools/season-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
const store = {}, ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: 960, innerHeight: 540,
  document: { getElementById: el, createElement: el }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext('(function(){' + SRC + '\n})();', ctx);
const D = ctx.DD, S = D.Season; D.CONFIG.askDifficulty = false; D.CONFIG.lives = 1; D.CONFIG.missions = false; D.CONFIG.gentleFirst = false;
const id = k => { const m = 11 + k, y = 2026 + Math.floor(m / 12); return y + '-' + String((m % 12) + 1).padStart(2, '0'); };
// 100 years from December 2026
{ const names = new Set(), skins = new Set(), pets = new Set(), sid = new Set(), looks = new Set(); let bad = 0;
  for (let k = 0; k < 1200; k++) { const d = id(k), th = S.theme(d), k1 = D.skinById(S.skinId(d)), q = D.PET_BY[S.petId(d)]; if (!th || !k1 || !q || S.reward(25, d).id !== k1.id || S.reward(50, d).id !== q.id) { bad++; continue; }
    names.add(th[0]); skins.add(k1.name); pets.add(q.name); sid.add(k1.id); looks.add([k1.jacket, k1.band, k1.hat, k1.face, k1.back, k1.fx].join()); }
  ok(!bad, 'every month for 100 years has its season, skin and pet');
  ok(names.size === 1200, 'no season name repeats (' + names.size + ')'); ok(sid.size === 1200 && skins.size === 1200, 'no season skin repeats (' + skins.size + ')'); ok(looks.size === 1200, 'no two season skins look the same (' + looks.size + ')'); ok(pets.size === 1200, 'no season pet repeats (' + pets.size + ')');
  ok(S.skinId('2026-12') === 'sz11' && S.skinId('2027-01') === 'sz0' && S.skinId('2027-11') === 'sz10' && S.skinId('2027-12') === 'gs0', 'the first year keeps the old prizes, year 2 is all new'); }
// every generated prize draws
{ let e = ''; try { for (let g = 0; g < 1200; g += 7) { D.drawAvatar(D.skinById('gs' + g), 100, 100, 1); D.drawPetBody(D.PET_BY['gp' + g], 0, 0, 1.3, 1, 0); } } catch (x) { e = x.stack; } ok(!e, 'the new skins and pets draw ' + e); }
// prizes are kept, on the device and in the account string
{ const B = D.Bank; B.owned = ['rook', 'gs5', 'gs1188']; B.petOwned = ['gp5', 'gp700']; B.pet = 'gp700'; B.skin = 'gs5'; B.save(false); const str = B.pack(); ok(str.length <= 400, 'the account string still fits (' + str.length + ')');
  B.owned = ['rook']; B.petOwned = []; B.pet = null; B.skin = 'rook'; B.merge(0, str, 'gs5'); ok(B.owned.includes('gs5') && B.owned.includes('gs1188') && B.petOwned.includes('gp700') && B.pet === 'gp700' && B.skin === 'gs5', 'season prizes come back from the account');
  B.owned = D.SKINS.map(k => k.id).concat(['gs1', 'gs2']); B.petOwned = D.PETS.map(q => q.id).concat(Array.from({ length: 300 }, (_, i) => 'gp' + i)); ok(B.pack().length <= 400, 'even with everything owned it fits (' + B.pack().length + ')');
  B.owned = ['rook', 'gs1']; B.petOwned = []; B.pet = null; B.skin = 'rook'; B.merge(0, 'v4:junk:::::::zzz::!!!.@@', 'rook'); ok(true, 'junk from the server does not break it'); }
// the season screen and locker in year 3
{ const now = S.now; S.now = () => new Date(2028, 4, 3); D.toTitle(); D.Rec.se = { id: '', xp: 0, got: [] }; let e = ''; try { D.screen = 'season'; D.render(); D.Rec.se.xp = 1e6; D.render(); S.claim(25); S.claim(50); D.screen = 'skins'; for (const t of ['skins', 'pets']) { D.LOCK.tab = t; for (const mine of [false, true]) { D.LOCK.mine = mine; for (let pg = 0; pg < 3; pg++) { D.LOCK.page = pg; D.render(); } } } D.LOCK.mine = false; } catch (x) { e = x.stack; }
  ok(!e, 'the season screen and locker draw in year 3 ' + e); ok(D.Bank.owned.includes(S.skinId()) && D.Bank.petOwned.includes(S.petId()), 'tier 25 and 50 give that month its own skin and pet: ' + S.theme()[0]); S.now = now; }
// how close was I + same level again
{ delete store.dd_prog; D.toTitle(); D.startRunNow(1); D.pwPick = null; D.pwPending = false; const p = D.G.players[0]; const sig = () => D.LV.grid.map(r => r.join('')).join('');
  ok(D.progShown() && D.G.prog === 0 && D.PROG.d0 > 0, 'the bar starts at 0%'); const L = D.LV, a = sig(), start = p.x;
  { const half = D.PROG.d0 / 2; let best = -1, bd = 1e9; D.PROG.dist.forEach((d, i) => { if (d >= 0 && Math.abs(d - half) < bd) { bd = Math.abs(d - half); best = i; } }); p.x = (best % L.w) * 36 + 5; p.y = Math.floor(best / L.w) * 36 + 18 - p.h / 2; } D.G.need = 0; D.progStep(); const mid = D.G.prog; ok(mid > 0.2 && mid < 0.9, 'halfway across reads about half (' + Math.round(mid * 100) + '%)');
  p.x = start; D.progStep(); ok(D.G.prog === mid, 'walking back does not lower it');
  p.inv = 0; p.shield = 0; D.hurtPlayer(p, 9999); for (let i = 0; i < 200; i++) D.tick(1 / 60, [D.idleInput()]); ok(D.screen === 'over', 'died'); try { D.render(); ok(true, 'the game over screen draws with the percentage'); } catch (e) { ok(false, e.stack); }
  const guns = D.G.players[0].guns.map(g => g.id).join(); D.G.coins += 500; D.retryLevel(); ok(D.G.coins === 0, 'coins go back to how the level started, so retrying cannot farm them'); ok(D.screen === 'play' && sig() === a && D.G.players[0].guns.map(g => g.id).join() === guns && D.G.players[0].hp > 0 && !D.G.players[0].dead, 'TRY AGAIN = the same level, same guns, alive');
  ok(D.G.prog === 0 && D.G.progBest > 0.2, 'your best stays on the bar (' + Math.round(D.G.progBest * 100) + '%)'); try { D.render(); ok(true, 'the bar draws'); } catch (e) { ok(false, e.stack); } }
// ---- difficulty votes on online levels
{ const R = D.rateOf, v = (e, m, h) => ({ easy: e, medium: m, hard: h });
  ok(R(v(4, 4, 4)) === 0 && R(v(0, 0, 0)) === 0 && R(undefined) === 0, 'not rated until one difficulty has 5 votes');
  ok(R(v(5, 0, 0)) === 1 && R(v(3, 7, 0)) === 2 && R(v(0, 0, 10)) === 3, '5 or more matching votes rate the level');
  ok(R(v(8, 5, 6)) === 1 && R(v(5, 6, 9)) === 3 && R(v(5, 0, 5)) === 3, 'the biggest pile wins (a tie goes to the harder one)'); }
(async () => {
  let stored = { id: 'L1', easy: 0, medium: 4, hard: 1, mine: null }, sent = [], broken = false;
  D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; D.Account.user = { id: 'u1' }; D.Account.profile = { username: 'voter' };
  D.Account.refreshIfNeeded = async () => {}; D.Account.api = async (path, o) => { if (broken && /level_votes/.test(path)) throw new Error('Could not find the function public.level_votes'); if (/level_votes/.test(path)) return [stored]; if (/rate_level/.test(path)) { sent.push(o.body.r); return null; } if (/list_levels/.test(path)) return [{ id: 'L1', name: 'My very long level name here', owner_name: 'maker', likes: 2, plays: 9 }]; return null; };
  const wait = () => new Promise(r => setTimeout(r, 30));
  D.toTitle(); D.G.custom = { mode: 'online', meta: { id: 'L1', name: 'Test', owner: 'maker' }, data: {} }; D.screen = 'lvdone'; D.G.endT = 1; D.render(); await wait(); D.render();
  ok(D.G.votes && D.G.votes.medium === 4 && D.G.custom, 'the finish screen loads the votes');
  const b = D.VOTE_BTN(2); ok(D.voteClick(b[0] + 5, b[1] + 5) === true, 'the MEDIUM button can be tapped'); await wait();
  ok(sent[0] === 2 && D.G.votes.mine === 2 && D.rateOf(D.G.votes) === 2, 'the vote is sent; the 5th MEDIUM vote rates it');
  D.voteClick(D.VOTE_BTN(3)[0] + 5, D.VOTE_BTN(3)[1] + 5); await wait(); ok(D.G.votes.mine === 3 && D.G.votes.medium === 4 && D.G.votes.hard === 2, 'changing your vote moves it, it does not add one');
  D.G.custom.meta.owner = 'voter'; ok(D.voteClick(b[0] + 5, b[1] + 5) === false, 'you cannot vote on your own level');
  D.screen = 'levels'; D.loadLevelList(); await wait(); await wait(); try { D.render(); ok(D.OLV.voteOn === true, 'the level list shows difficulty badges'); } catch (e) { ok(false, e.stack); }
  broken = true; D.loadLevelList(); await wait(); await wait(); ok(D.OLV.voteOn === false, 'before the database step, the list simply has no badges');
  D.screen = 'lvdone'; D.G.custom = { mode: 'online', meta: { id: 'L1', name: 'Test', owner: 'maker' }, data: {} }; D.G.voteAsked = false; D.G.votes = null; D.render(); await wait(); ok(D.G.voteOff === true && D.voteClick(b[0] + 5, b[1] + 5) === false, 'and no vote buttons');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
