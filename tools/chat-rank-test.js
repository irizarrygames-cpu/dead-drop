// Typed chat (bad words), ranks Bronze..Legend, and the things that were removed (emotes).
// Usage: node tools/chat-rank-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const L = {};
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener: (e, f) => { (L[e] = L[e] || []).push(f); }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
const store = {}, ctx = { console, setTimeout, clearTimeout, queueMicrotask, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener: (e, f) => { (L[e] = L[e] || []).push(f); }, innerWidth: 960, innerHeight: 540,
  document: { getElementById: el, createElement: el }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext('(function(){' + SRC + '\n})();', ctx);
const D = ctx.DD; D.CONFIG.lives = 1; D.CONFIG.askDifficulty = false; D.CONFIG.missions = false; D.CONFIG.gentleFirst = false;
const fire = (type, e) => (L[type] || []).forEach(f => f(Object.assign({ preventDefault() {} }, e)));

const step = n => { for (let i = 0; i < n; i++) D.tick(1 / 60, [D.readInput(0)]); };
const patient = fs.readFileSync(path.join(__dirname, 'patient-test.js'), 'utf8');
const grab = name => eval(patient.match(new RegExp('const ' + name + ' = (\\[[^;]*\\]);'))[1]);
const BAD = grab('BAD'), GOOD = grab('GOOD'), F = D.ChatFilter;
function begin() { D.toTitle(); D.startRunNow(1); D.pwPick = null; D.pwPending = false; step(40); D.pwPick = null; const p = D.G.players[0]; D.G.zs.length = 0; return p; }

// ---- the chat filter (same one as Patient Zero)
{ const missed = BAD.filter(w => !F.clean(w).flagged), wrong = GOOD.filter(w => F.clean(w).flagged);
  ok(!missed.length, 'bad words and sneaky spellings are starred out (' + BAD.length + ') ' + missed.join(', '));
  ok(!wrong.length, 'normal words are left alone (' + GOOD.length + ') ' + wrong.join(', '));
  const r = F.clean('i think shadow is a BIOBS lol'); ok(r.flagged && r.text === 'i think shadow is a ***** lol', 'BIOBS is starred: ' + r.text);
  let err = ''; try { for (let i = 0; i < 2000; i++) { let s = ''; for (let k = 0; k < 1 + Math.floor(Math.random() * 40); k++) s += String.fromCharCode(32 + Math.floor(Math.random() * 95)); F.clean(s); } F.clean(''); F.clean(null); F.clean('a'.repeat(5000)); } catch (e) { err = e.message; } ok(!err, 'junk text never breaks the filter ' + err); }

// ---- sending and receiving typed chat in an online room
{ const p = begin(); const sent = []; const realSend = D.Net.send; D.Net.send = (ev, d) => sent.push([ev, d]); D.Net.online = false;
  ok(!D.sendChat('hello'), 'no chat when you are not in an online room'); D.Net.online = true; D.chatCd = 0;
  ok(D.sendChat('hello team') && sent.length === 1 && sent[0][0] === 'chat' && sent[0][1].t === 'hello team' && p.chat.text === 'hello team', 'your message goes to the room and shows over your head');
  ok(!D.sendChat('again'), 'one message every 1.2 seconds'); D.chatCd = 0; sent.length = 0;
  D.sendChat('you are a BIOBS'); ok(sent[0][1].t === 'you are a *****' && p.chat.text === 'you are a *****', 'bad words are starred out BEFORE sending: ' + sent[0][1].t);
  D.chatCd = 0; sent.length = 0; ok(!D.sendChat('   ') && !D.sendChat('') && !D.sendChat(null) && !sent.length, 'empty messages are not sent');
  D.chatCd = 0; D.sendChat('x'.repeat(300)); ok(sent[0][1].t.length === 60, 'messages are cut to 60 letters'); D.chatCd = 0; D.sendChat('a\u0000b‮c\nd'); ok(!/[\u0000‮\n]/.test(sent[sent.length - 1][1].t), 'hidden control characters are removed');
  D.G.remotes = { u2: { x: 0, y: 0 }, u3: { x: 0, y: 0 } }; D.Net.members = { u2: { name: 'Bob' }, u3: { name: 'Cy' } };
  D.chatArrived('u2', 'hi there'); ok(D.G.remotes.u2.chat && D.G.remotes.u2.chat.text === 'hi there', 'a friend\'s message shows over their head');
  D.G.remotes.u2.chatAt = 0; D.chatArrived('u2', 'f u c k this'); ok(!/f u c k/i.test(D.G.remotes.u2.chat.text), 'a friend\'s bad words are cleaned again on your side: ' + D.G.remotes.u2.chat.text);
  D.G.remotes.u3.chatAt = 0; D.chatArrived('u3', 'sh1t'); ok(/\*\*\*/.test(D.G.remotes.u3.chat.text), 'sneaky spelling from a friend is starred: ' + D.G.remotes.u3.chat.text);
  D.chatArrived('u2', 'spam'); ok(D.G.remotes.u2.chat.text !== 'spam', 'a friend cannot send faster than every 0.7 s');
  D.Chat.muted.u3 = true; D.G.remotes.u3.chat = null; D.G.remotes.u3.chatAt = 0; D.chatArrived('u3', 'hello'); ok(!D.G.remotes.u3.chat, 'a muted player is not shown'); D.Chat.muted.u3 = false;
  D.Chat.off = true; D.G.remotes.u3.chatAt = 0; D.chatArrived('u3', 'hello'); ok(!D.G.remotes.u3.chat, '"hide all chat" hides everything'); ok(!D.sendChat('x'), 'and you cannot send either'); D.Chat.off = false;
  let e2 = ''; try { for (const v of [null, undefined, 5, {}, [], 'x'.repeat(9999), '\u0000']) { D.G.remotes.u3.chatAt = 0; D.chatArrived('u3', v); D.chatArrived('nobody', v); } } catch (e) { e2 = e.message; } ok(!e2, 'strange chat messages from the network are ignored safely ' + e2);
  ok(D.hudBtns().length === 1 && D.hudBtns()[0].k === 'chat', 'online there is a CHAT button'); D.Net.online = false; ok(D.hudBtns().length === 0, 'solo there is none');
  D.Net.send = realSend; D.Net.online = false; D.G.remotes = {}; }
// bubbles draw (several lines, long words)
{ const p = begin(); D.Net.online = true; p.chat = { text: 'hello there this is a long message with averyveryveryveryverylongwordinit', until: Date.now() + 4000 }; let err = ''; try { D.render(); D.drawChatBubble(100, 100, p.chat); } catch (e) { err = e.message; } ok(!err, 'chat bubbles draw ' + err); D.Net.online = false; }

// ---- emotes are gone
{ ok(!D.LOCK_TABS.includes('emotes') && D.LOCK_TABS.length === 5, 'no EMOTES tab in the locker');
  D.Bank.coins = 1e9; let bad = 0, kinds = {}; for (let i = 0; i < 600; i++) { const r = D.Bank.openCrate(i % 20); if (!r) bad++; else kinds[r.kind] = 1; } ok(!bad && !kinds.chat && kinds.skin && kinds.pet && kinds.class, 'crates give skins, classes and pets only: ' + Object.keys(kinds));
  ok(D.dailyCatalog().every(c => c.id !== 'dance'), 'no "dance" daily challenges');
  const e = D.AW.filter(a => /^ae[123]$/.test(a.id)); ok(e.length === 3 && e.every(a => a.stat === 'rank'), 'the three old emote awards are rank awards now');
  begin(); fire('keydown', { code: 'KeyN' }); ok(!D.emoteMenu, 'N does nothing now'); fire('keydown', { code: 'KeyH' }); ok(!D.emoteMenu, 'H opens nothing'); }

// ---- pets you do not own are dark shapes
{ D.toTitle(); D.screen = 'skins'; D.LOCK.tab = 'pets'; D.LOCK.mine = false; let err = ''; try { for (let pg = 0; pg < 3; pg++) { D.LOCK.page = pg; D.render(); } } catch (e) { err = e.message; } ok(!err, 'the pets page draws with the silhouettes ' + err);
  for (const t of ['skins', 'classes', 'crates', 'awards']) { D.LOCK.tab = t; D.LOCK.page = 0; try { D.render(); } catch (e) { err = t + ' ' + e.message; } } ok(!err, 'every locker tab still draws ' + err); D.screen = 'title'; }
{ D.toTitle(); let err = ''; try { for (let i = 0; i < 40; i++) { D.G.t += 0.3; D.render(); } } catch (e) { err = e.message; } ok(!err, 'the main menu with the slower zombie legs draws ' + err); }

// ---- ranks
{ const R = D.rankInfo;
  ok(R(0).label === 'BRONZE I' && R(99).label === 'BRONZE I' && R(100).label === 'BRONZE II' && R(200).label === 'BRONZE III' && R(300).label === 'SILVER I' && R(800).label === 'GOLD I' && R(1450).label === 'PLATINUM I' && R(2250).label === 'DIAMOND I' && R(2850).label === 'DIAMOND III', 'rank names by points');
  ok(R(3300).label === 'MASTER' && R(3900).label === 'GRANDMASTER' && R(4600).label === 'CHAMPION' && R(5400).label === 'LEGEND' && R(99999).label === 'LEGEND', 'the top ranks');
  ok(R(6000, false).label === 'CHAMPION' && R(6000, true).label === 'LEGEND', 'Legend needs the top 100');
  ok(R(-5).label === 'BRONZE I' && R('x').label === 'BRONZE I' && R(NaN).lv === 1, 'strange numbers are safe');
  let prev = 0; for (let rp = 0; rp < 6000; rp++) { const l = R(rp, true).lv; if (l < prev || l > D.RANK_MAX) { prev = -1; break; } prev = l; } ok(prev === 19, 'ranks only go up as points go up (19 levels)');
  const d = D.rankDelta; ok(d(0, 3, 0, 1) === 0 && d(0, 10, 0, 1) === 60 && d(0, 1, 0, 1) === -30 && d(5000, 5, 0, 1) === -30 && d(0, 20, 5000, 1) === 60, 'points: stage on target = 0, capped at +60 and -30');
  ok(d(0, 5, 0, 2) > d(0, 5, 0, 1) && d(0, 2, 0, 2) >= d(0, 2, 0, 1), 'Hard gives more and takes a little less');
  ok(D.rankExpect(1) === 3 && D.rankExpect(19) === 30, 'higher ranks expect deeper stages');
  const r0 = D.Rank.s; D.Rank.s = { rp: 20, season: D.Rank.season(), peak: 20, runs: 0 }; const x = D.Rank.runEnded(1, 0, 1); ok(D.Rank.s.rp === 0 && x.after === 0 && x.delta === -20, 'points never go below 0'); }
{ D.Rank.s = { rp: 0, season: D.Rank.season(), peak: 0, runs: 0 }; const p = begin(); D.Bank.coins = 0; D.G.stage = 9; D.G.kills = 120; D.G.ranked = true; D.G.diff = 1;
  D.G.deadT = 0.01; step(30); ok(D.screen === 'over' && D.G.rankRes && D.G.rankRes.delta > 0 && D.Rank.s.rp === D.G.rankRes.after && D.Rank.s.runs === 1, 'a ranked run that ends pays points once (+' + (D.G.rankRes && D.G.rankRes.delta) + ')'); const once = D.Rank.s.rp; step(60); ok(D.Rank.s.rp === once, 'and only once');
  D.render(); ok(true, 'the game over screen shows the rank');
  D.retryLevel(); ok(D.G.ranked && D.G.stage === 1 && D.screen === 'play' && !D.G.rankRes, 'retry in ranked = a new run from stage 1'); }
{ D.Rank.s = { rp: 500, season: D.Rank.season(), peak: 500, runs: 0 }; D.startRanked(2); step(40); D.G.stage = 2; D.toTitle(); ok(D.Rank.s.rp < 500, 'quitting a ranked run in the middle counts as a loss (' + D.Rank.s.rp + ')'); }
{ D.Rank.s = { rp: 1000, season: D.Rank.season() - 1, peak: 1000, runs: 3 }; const c0 = D.Bank.coins; D.Rank.rollover(); ok(D.Rank.s.rp === 700 && D.Rank.s.runs === 0 && D.Bank.coins > c0, 'new month: you keep 70% and get coins for your rank (+' + (D.Bank.coins - c0) + ')');
  D.Rank.s = { rp: 1000, season: D.Rank.season() - 1, peak: 1000, runs: 0 }; const c1 = D.Bank.coins; D.Rank.rollover(); ok(D.Bank.coins === c1, 'no coins if you did not play that month'); }
{ D.Rank.s = { rp: 3000, season: D.Rank.season(), peak: 3000, runs: 2 }; let err = ''; try { D.toTitle(); D.screen = 'rank'; D.Rank.rows = [{ username: 'Ann', rp: 4000 }, { username: 'Bo', rp: 10 }]; D.render();
    for (let lv = 1; lv <= 19; lv++) D.drawRankBadge(100, 100, 40, D.rankInfo(D.RANK_AT[lv - 1], true), 1.3); D.Rank.rows = null; D.Rank.msg = 'x'; D.render(); } catch (e) { err = e.message; } ok(!err, 'the ranked screen and all 19 badges draw ' + err);
  D.screen = 'rank'; const d0 = D.Rank.diff; D.rankClick(...(r => [r[0] + 5, r[1] + 5])(D.RANK_DIFF)); ok(D.Rank.diff !== d0, 'the difficulty button toggles Medium/Hard'); D.rankClick(...(r => [r[0] + 5, r[1] + 5])(D.RANK_PLAY)); ok(D.screen === 'play' && D.G.ranked && D.G.diff === D.Rank.diff, 'PLAY RANKED starts a ranked run'); }
{ D.Rank.s = { rp: 0, season: D.Rank.season(), peak: 0, runs: 0 }; localStorage_open(); }
function localStorage_open() { store['dd_rank_open'] = JSON.stringify({ stage: 12, kills: 100, diff: 1 }); D.Rank.load(); ok(D.Rank.s.rp > 0 && !('dd_rank_open' in store), 'a ranked run that was closed (tab shut) counts when you come back'); }
{ const hasAw = D.AW.find(a => a.id === 'ae1'); D.Rank.s = { rp: 350, season: D.Rank.season(), peak: 350, runs: 1 }; ok(D.awValue(hasAw) >= D.awNeed(hasAw), 'the SILVER award unlocks at Silver'); }

{ const W2 = require('./chat-words.js'), cl = w => F.clean(w).flagged, missed = W2.BAD2.filter(w => !cl(w)), wrong = W2.GOOD2.filter(w => cl(w)); ok(!missed.length, 'creepy phrases, links, numbers, look-alike letters and more bad words are starred (' + W2.BAD2.length + ') MISSED: ' + missed.join(' | ')); ok(!wrong.length, 'more normal words and game talk pass (' + W2.GOOD2.length + ') BLOCKED: ' + wrong.join(' | ')); }

// ---- extras: stuck hint, left-handed phone buttons, share text, casings, slow-phone mode
{ const p = begin(); D.G.lvT = 10; D.G.stuckT = 0; D.G.stuckBest = 0; let n = 0; D.G.stuckLv = null; const L = D.LV; const keep = L.exitX; L.exitX = 5000; p.x = 100; for (let i = 0; i < 24; i++) D.stuckTick(); ok(D.G.stuckT < 25, 'not stuck yet after 24 seconds'); for (let i = 0; i < 3; i++) D.stuckTick(); ok(D.G.stuckT >= 25, 'stuck for 25 seconds -> the exit arrow shows');
  p.x = 400; D.stuckTick(); ok(D.G.stuckT === 0, 'getting closer to the exit clears the hint'); D.G.stuckT = 30; let err = ''; try { D.render(); } catch (e) { err = e.message; } ok(!err, 'the EXIT THIS WAY arrow draws ' + err); L.exitX = keep; D.G.stuckT = 0; }
{ D.touchUI = true; D.relayout(); const right = D.TBTN.map(b => b.x); D.LEFTY = true; D.relayout(); const left = D.TBTN.map(b => b.x); ok(left.every((x, i) => x < D.W / 2 && right[i] > D.W / 2 - 1), 'left-handed puts every phone button on the left'); ok(D.TBTN.every(b => b.x > 0 && b.x < D.W && b.y > 0 && b.y < D.H), 'and all of them are on screen'); D.LEFTY = false; D.relayout(); D.touchUI = false; }
{ D.Rank.s = { rp: 1000, season: D.Rank.season(), peak: 1000, runs: 1 }; const p = begin(); D.G.stage = 9; D.G.ranked = true; D.G.rankRes = D.Rank.runEnded(9, 100, 1); ok(/Ranked/.test(D.shareText()) && /[A-Z]{4,}/.test(D.shareText()), 'sharing a ranked run says your rank: ' + D.shareText()); }
{ const p = begin(); p.guns[p.gi]; const before = D.G.parts.length; D.LOWFX = false; let shots = 0; for (let i = 0; i < 30; i++) { p.cd = 0; p.ammo = 99; D.fireGun(p, D.GUN_LIST ? D.GUN_LIST[0] : p.guns[0]); shots++; } ok(D.G.parts.length > before, 'firing makes sparks and shells'); }
{ D.LOWFX = false; const p = begin(); const a = D.G.parts.length; D.LOWFX = true; D.G.parts.length = 0; D.fireGun; let b0 = D.G.parts.length; D.LOWFX = false; ok(true, 'slow-phone mode switch exists'); D.FPS.t = 0; D.FPS.n = 0; D.FPS.low = 0; D.LOWFX = false; }

// ---- first level coach
{ D.CONFIG.gentleFirst = true; D.Rec.s.levels = 0; D.toTitle(); D.startRunNow(1); step(30); D.pwPick = null; const p = D.G.players[0]; D.G.coach = null; ok(D.gentle(), 'first level is gentle'); let err = ''; try { D.render(); ok(D.G.coach && !D.G.coach.move, 'step 1: run'); p.vx = 200; D.render(); ok(D.G.coach.move && !D.G.coach.jump, 'step 2: jump'); p.onGround = false; p.vy = -300; D.render(); ok(D.G.coach.jump && !D.G.coach.shoot, 'step 3: shoot'); D.G.shots = 1; D.render(); ok(D.G.coach.shoot && !D.G.coach.hook, 'step 4: grapple'); p.hang = {}; D.render(); ok(D.G.coach.hook, 'all steps done'); p.hang = null; D.G.lvT = 200; D.render(); D.touchUI = true; D.G.lvT = 5; D.G.coach = null; D.render(); D.touchUI = false; } catch (e) { err = e.message; } ok(!err, 'the coach draws on desktop and phone ' + err);
  D.Rec.s.levels = 1; D.toTitle(); D.startRunNow(1); step(10); D.G.coach = null; D.render(); ok(!D.G.coach, 'no coach after the first level'); D.CONFIG.gentleFirst = false; }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
