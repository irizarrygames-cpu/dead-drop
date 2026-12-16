// Test for patient.html (Patient Zero): the chat filter, the tower, roles, tags, meetings and votes, full games with computer players, every screen draws.
// Usage: node tools/patient-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const mkEl = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, focus() {}, blur() {}, value: '', getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: mkEl, createElement: mkEl };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540; global.devicePixelRatio = 1;
const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = '' + v; } };
global.requestAnimationFrame = () => {};
let seed = 3; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'patient.html'), 'utf8').split('<script>').pop().split('</script>')[0];
eval(src);
const P = window.PZ; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// ---------- the chat filter
const BAD = ['fuck', 'FUCK', 'fuuuuck', 'f u c k', 'f.u.c.k', 'f*ck', 'fck', 'sh1t', 'shit', 'sh!t', 'shiit', 'b1tch', 'bitch', 'b!tch', 'biatch', 'btch', 'a$$', 'ass', 'asshole', 'a$$hole', 'dumbass', 'jackass', 'biobs', 'BIOBS', 'boobs', 'b00bs', 'boobz', 'bobs!', 'boobies', 'tits', 'titties', 'd1ck', 'dick', 'dikc', 'dickhead', 'cock', 'c0ck', 'pussy', 'pussi', 'cunt', 'c u n t', 'nigga', 'n1gger', 'whore', 'wh0re', 'slut', 'sl*t', 'porn', 'p0rn', 'sex', 'sexy', 's3x', 'penis', 'p3nis', 'vagina', 'vag1na', 'dildo', 'damn', 'dammit', 'hell', 'crap', 'piss', 'pissed', 'retard', 'rape', 'nudes', 'kys', 'motherfucker', 'fucking', 'shitty', 'bullshit', 'bastard', 'b4stard', 'masturbate', 'wank', 'wanker', 'twat', 'jizz', 'horny'];
const GOOD = ['hello', 'help me', 'class', 'pass', 'glass', 'grass', 'assist', 'assume', 'boom', 'book', 'bomb', 'boot', 'kick', 'pick', 'sick', 'climb', 'ledge', 'tag', 'tagged', 'infected', 'vote', 'ninja', 'rook', 'moss', 'camo', 'toxic', 'astro', 'blaze', 'frost', 'punk', 'candy', 'royal', 'goldie', 'shadow', 'vee', 'summit', 'acid', 'skip', 'sus', 'I saw VEE tag someone!', 'go up the tower', 'nice one', 'lol', 'watch the acid', 'stick together', 'who was alone?', 'I think NINJA is sus', 'witch', 'pitch', 'shell', 'title', 'bass', 'cant', 'hall', 'hill', 'hold', 'full', 'bell', 'tell', 'well', 'good game', 'I was behind everyone', 'where is everybody', 'the bridge broke', 'run!', 'see you at the top', 'cool', 'thanks', 'ok', 'brb', 'gg', 'hi', 'yes', 'no', 'maybe', 'I agree', 'not me', 'wait for me', 'jump', 'ledge broke', 'who is it', 'check the cards', 'skip vote', 'fuel', 'duck', 'bobby', 'peacock'];
const missed = BAD.filter(w => !P.cleanText(w).flagged), wrong = GOOD.filter(w => P.cleanText(w).flagged);
ok(!missed.length, 'bad words and sneaky spellings are starred out (' + BAD.length + ' tried) ' + (missed.length ? 'MISSED: ' + missed.join(', ') : ''));
ok(!wrong.length, 'normal words are left alone (' + GOOD.length + ' tried) ' + (wrong.length ? 'WRONGLY BLOCKED: ' + wrong.join(', ') : ''));
{ const r = P.cleanText('you are a BIOBS and I like cake'); ok(r.flagged && !/biobs/i.test(r.text) && /cake/.test(r.text) && /\*\*\*\*\*/.test(r.text), 'only the bad word is starred, the rest stays: "' + r.text + '"'); }
{ const r = P.cleanText('this is so f u c k i n g funny'); ok(r.flagged && !/f u c k/i.test(r.text), 'spaced out letters are caught: "' + r.text + '"'); }
{ const r = P.cleanText('hello team, lets climb'); ok(!r.flagged && r.text === 'hello team, lets climb', 'a clean message is unchanged'); }
{ const names = P.SKINS.map(s => s.name); ok(names.every(n => !P.cleanText(n).flagged), 'all 14 player names pass the filter'); }
{ const lines = ['I saw VEE tag ROOK! Vote VEE!', 'NINJA just tagged MOSS! I watched it happen.', "It's CAMO! I saw the tag!", 'I was just climbing.', 'Not me. I saw nothing.', 'Why is everyone looking at me?', 'I think MOSS was alone a lot.', 'Why was TOXIC near the broken ledge?', 'I was climbing, I saw nothing.', 'Anyone see who did it?', "Let's not vote randomly.", 'Who was alone?', 'I was behind everyone.', 'Hmm, VEE?', 'Okay, I will keep an eye out.', 'I agree, that does sound sus.', 'VEE, what do you say?', 'haha', 'keep climbing!', 'watch the acid', 'stick together', 'nice one', 'Who was alone?', 'I saw nothing', 'Skip is fine']; ok(lines.every(l => !P.cleanText(l).flagged), 'every line the computer players say passes the filter'); }
{ const junk = []; for (let i = 0; i < 3000; i++) { let s = ''; const n = 1 + Math.floor(Math.random() * 30); for (let k = 0; k < n; k++) s += String.fromCharCode(32 + Math.floor(Math.random() * 95)); junk.push(s); } let err = ''; try { for (const j of junk) P.cleanText(j); } catch (e) { err = e.message; } ok(!err, '3,000 random messages never crash the filter ' + err); }
{ let err = ''; try { P.cleanText(''); P.cleanText('   '); P.cleanText('a'.repeat(5000)); P.cleanText('\u0000￿😀'); P.cleanText(null); P.cleanText(undefined); } catch (e) { err = e.message; } ok(!err, 'empty, huge and strange text is fine ' + err); }

// ---------- the tower
{
  let bad = []; for (let s = 1; s <= 60; s++) {
    const L = P.genTower(s * 7919); if (L.length !== P.N_LEDGES + 2) bad.push(s + ' ledge count');
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; const gap = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w)); if (b.y >= a.y) bad.push(s + ' not going up'); if (a.y - b.y > 120) bad.push(s + ' too far up'); if (gap > 130 && !b.summit) bad.push(s + ' gap ' + gap + ' at ' + i); if (b.x < 36 || b.x + b.w > 924) bad.push(s + ' outside the walls at ' + i); }
  }
  ok(!bad.length, '60 random towers: 36 ledges each, every ledge close enough to reach ' + bad.slice(0, 4).join(' | '));
}

// ---------- a game with computer players only (the human is played by the computer too)
function runGame(n, seedv, opts) {
  opts = opts || {}; seed = seedv; P.set('botHuman', true); P.startGame(Math.floor(Math.random() * 14), n); const G = () => P.S.G; let t = 0, steps = 0, meetings = 0, nan = false, stuckEnd = false;
  for (steps = 0; steps < 60 * 900; steps++) {
    P.tick(1 / 30); t += 1 / 30; const S = P.S;
    if (S.state === 'meeting') { meetings++; }
    for (const p of G().ps) if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite)) nan = true;
    if (S.state === 'end') break;
  }
  const g = G(); return { ended: P.S.state === 'end', t: g.t, winner: g.over && g.over.winner, tags: g.tags, meetings: g.meetings, sabs: g.sabs, nan, alive: g.ps.filter(p => p.alive).length, infected: g.ps.filter(p => p.infected && p.alive).length, summit: g.ps.filter(p => p.summit).length, why: g.over && g.over.why, ejected: g.ps.filter(p => p.dead === 'ejected').length, acid: g.ps.filter(p => p.dead === 'acid').length };
}
{
  const res = []; for (let k = 0; k < 30; k++) res.push(runGame(5 + (k % 4), 100 + k * 13));
  ok(res.every(r => r.ended), 'all 30 games with computer players end (' + res.filter(r => !r.ended).length + ' did not)');
  ok(res.every(r => !r.nan), 'nobody ever gets a bad position (NaN)');
  const sw = res.filter(r => r.winner === 'survivors').length, iw = res.filter(r => r.winner === 'infected').length;
  ok(sw >= 4 && iw >= 4, 'both sides win sometimes (survivors ' + sw + ', infected ' + iw + ')');
  ok(res.some(r => r.tags > 0) && res.reduce((a, r) => a + r.meetings, 0) > 5, 'tags and meetings happen (tags ' + res.reduce((a, r) => a + r.tags, 0) + ', meetings ' + res.reduce((a, r) => a + r.meetings, 0) + ', breaks ' + res.reduce((a, r) => a + r.sabs, 0) + ')');
  const avg = res.reduce((a, r) => a + r.t, 0) / res.length; ok(avg > 40 && avg < 700, 'a game lasts a sensible time (about ' + Math.round(avg) + ' s on average)');
  ok(res.some(r => r.summit >= 2 && r.winner === 'survivors'), 'the computer players can climb to the summit');
  console.log('   ' + res.slice(0, 8).map(r => r.winner + ' ' + Math.round(r.t) + 's t' + r.tags + ' m' + r.meetings + ' e' + r.ejected + ' a' + r.acid).join(' | '));
}
P.set('botHuman', false);

// ---------- roles, tags, meetings, votes (step by step)
{
  seed = 77; P.startGame(1, 6); let S = P.S; const G = S.G; ok(G.ps.length === 6 && G.ps.filter(p => p.infected).length === 1 && G.human.name === P.SKINS[1].name, 'six players, exactly one infected');
  P.startGame(1, 8); ok(P.S.G.ps.filter(p => p.infected).length === 2, 'eight players, two infected'); P.startGame(1, 5); ok(P.S.G.ps.filter(p => p.infected).length === 1, 'five players, one infected');
  P.set('botHuman', true); P.startGame(0, 6); for (let i = 0; i < 400; i++) P.tick(1 / 30); const g = P.S.G; const inf = g.ps.find(p => p.infected), surv = g.ps.find(p => !p.infected && p !== inf);
  inf.tagCd = 0; surv.x = inf.x + 20; surv.y = inf.y; surv.alive = true; const before = g.ps.filter(p => p.infected).length; const v = P.tagTarget(inf); ok(v !== null, 'a survivor standing next to the infected can be tagged'); const did = P.doTag(inf, v); ok(did && v.infected && g.ps.filter(p => p.infected).length === before + 1, 'a tag infects the survivor'); ok(inf.tagCd > 20, 'a tag has a long cooldown'); ok(!P.doTag(inf, v), 'cannot tag again straight away');
  const far = g.ps.find(p => !p.infected && p.alive); if (far) { far.x = 100; far.y = inf.y - 200; ok(P.tagTarget(inf) === null || P.tagTarget(inf) !== far, 'someone far away cannot be tagged'); }
}
{
  P.set('botHuman', true); seed = 55; P.startGame(0, 6); for (let i = 0; i < 300; i++) P.tick(1 / 30); const g = P.S.G; g.meetCd = 0; const caller = g.ps.find(p => !p.isHuman && p.alive); caller.calls = 1;
  ok(P.callMeeting(caller, 'button') && P.S.state === 'meeting', 'someone can call a meeting'); ok(!P.canCall(caller), 'a second meeting straight away is not allowed'); ok(caller.calls === 0, 'each player gets one call');
  let phases = new Set(), steps = 0; while (P.S.state === 'meeting' && steps++ < 60 * 80) { P.tick(1 / 30); phases.add(g.meeting && g.meeting.phase); if (g.meeting && g.meeting.phase === 'discuss' && steps === 10) P.sendChat('I think NINJA is sus'); }
  ok(P.S.state !== 'meeting', 'a meeting always finishes by itself (' + [...phases].join(',') + ')'); ok(phases.has('discuss') && phases.has('vote') && phases.has('reveal') && phases.has('eject'), 'discuss, vote, reveal and result all happen');
  ok(g.chatLog.some(c => c.meeting), 'the computer players talk in the meeting'); ok(g.meetCd > 10, 'meetings have a cooldown afterwards');
}
{
  P.set('botHuman', false); seed = 91; P.startGame(0, 6); const g = P.S.G; for (let i = 0; i < 200; i++) P.tick(1 / 30); g.meetCd = 0; g.human.calls = 1; ok(P.callMeeting(g.human, 'button'), 'you can call a meeting'); const M = g.meeting;
  for (let i = 0; i < 30 * (22 + 1); i++) { P.tick(1 / 30); if (M.phase === 'vote') break; } ok(M.phase === 'vote', 'after the chat comes the vote'); const tgt = g.ps.find(p => p !== g.human && p.alive); P.castVote(g.human, tgt.i); ok(M.votes[0] === tgt.i, 'your vote counts'); P.castVote(g.human, 'skip'); ok(M.votes[0] === tgt.i, 'you cannot vote twice');
  for (let i = 0; i < 30 * 40 && P.S.state === 'meeting'; i++) P.tick(1 / 30); ok(P.S.state === 'play' || P.S.state === 'end', 'the game goes on after the result');
  // flag something bad in the meeting chat
  P.startGame(0, 6); const g2 = P.S.G; g2.meetCd = 0; g2.human.calls = 1; P.callMeeting(g2.human, 'button'); P.sendChat('you biobs'); const last = g2.chatLog[g2.chatLog.length - 1]; ok(last.flagged && !/biobs/i.test(last.text), 'a bad word in the chat is starred: "' + last.text + '"');
}
{
  // everyone voting out the only infected player is a win; voting out an innocent hurts the survivors
  P.set('botHuman', true); seed = 31; P.startGame(0, 6); for (let i = 0; i < 200; i++) P.tick(1 / 30); const g = P.S.G; g.meetCd = 0; const c = g.ps.find(p => !p.isHuman); c.calls = 1; P.callMeeting(c, 'button'); const M = g.meeting; const inf = g.ps.find(p => p.infected);
  for (let i = 0; i < 30 * 40 && M.phase !== 'vote'; i++) P.tick(1 / 30); for (const p of g.ps) if (p.alive) P.castVote(p, p === inf ? 'skip' : inf.i); for (let i = 0; i < 30 * 12 && P.S.state === 'meeting'; i++) P.tick(1 / 30);
  ok(!inf.alive && inf.dead === 'ejected' && P.S.state === 'end' && g.over.winner === 'survivors', 'voting out every infected player ends the game: survivors win');
  P.startGame(0, 6); const g3 = P.S.G; for (let i = 0; i < 200; i++) P.tick(1 / 30); g3.meetCd = 0; const c3 = g3.ps.find(p => !p.isHuman); c3.calls = 1; P.callMeeting(c3, 'button'); const M3 = g3.meeting; const innocent = g3.ps.find(p => !p.infected && p !== c3 && !p.isHuman);
  for (let i = 0; i < 30 * 40 && M3.phase !== 'vote'; i++) P.tick(1 / 30); for (const p of g3.ps) if (p.alive) P.castVote(p, p === innocent ? 'skip' : innocent.i); for (let i = 0; i < 30 * 12 && P.S.state === 'meeting'; i++) P.tick(1 / 30);
  ok(!innocent.alive && g3.ps.filter(p => p.infected && p.alive).length === 1 && P.S.state === 'play', 'voting out an innocent leaves the infection alive and the climb goes on');
  P.startGame(0, 6); const g4 = P.S.G; for (let i = 0; i < 200; i++) P.tick(1 / 30); g4.meetCd = 0; const c4 = g4.ps.find(p => !p.isHuman); c4.calls = 1; P.callMeeting(c4, 'button'); const M4 = g4.meeting; for (let i = 0; i < 30 * 40 && M4.phase !== 'vote'; i++) P.tick(1 / 30); for (const p of g4.ps) if (p.alive) P.castVote(p, 'skip'); for (let i = 0; i < 30 * 12 && P.S.state === 'meeting'; i++) P.tick(1 / 30);
  ok(g4.ps.every(p => p.alive) && P.S.state === 'play', 'everybody skipping means nobody is voted out');
}
{
  // the infected win by numbers, the acid kills stragglers
  P.set('botHuman', true); seed = 12; P.startGame(0, 5); const g = P.S.G; for (let i = 0; i < 60; i++) P.tick(1 / 30); const sv = g.ps.filter(p => !p.infected); for (const s of sv.slice(0, sv.length - 1)) { s.infected = true; } P.checkWin(); ok(g.over && g.over.winner === 'infected', 'when only one survivor is left, the infection wins');
  P.startGame(0, 6); const g2 = P.S.G; for (let i = 0; i < 200; i++) P.tick(1 / 30); const v = g2.ps.find(p => !p.isHuman); g2.acidY = v.y - 5; P.tick(1 / 30); ok(!v.alive && v.dead === 'acid', 'the rising acid eliminates a player');
  P.startGame(0, 6); const g3 = P.S.G; ok(g3.ledges.every(l => l.broken === 0), 'fresh tower, nothing broken'); const inf = g3.ps.find(p => p.infected); for (let i = 0; i < 400; i++) P.tick(1 / 30); inf.sabCd = 0; const L = g3.ledges[1]; inf.x = L.x + 30; inf.y = L.y - inf.h; P.doSabotage(inf); for (let i = 0; i < 40; i++) P.tick(1 / 30); ok(g3.ledges.some(l => l.broken > 0), 'the infected can break a ledge');
}

// ---------- every screen draws
{
  const errs = []; const draw = n => { try { P.render(); } catch (e) { errs.push(n + ': ' + e.message); } };
  P.set('state', 'title'); draw('title'); P.set('state', 'lobby'); draw('lobby');
  for (const touch of [false, true]) { P.set('touch', touch); for (const n of [5, 6, 8]) { seed = 400 + n; P.set('botHuman', false); P.startGame(n % 14, n); draw('role'); for (let i = 0; i < 200; i++) { P.tick(1 / 30); if (i % 30 === 0) draw('play'); } const g = P.S.G; g.meetCd = 0; g.human.calls = 1; P.callMeeting(g.ps[1], 'button'); for (let i = 0; i < 30 * 70 && P.S.state === 'meeting'; i++) { P.tick(1 / 30); if (i % 10 === 0) draw('meeting ' + (g.meeting ? g.meeting.phase : '')); if (g.meeting && g.meeting.phase === 'vote' && i % 90 === 0) P.castVote(g.human, g.ps[2].i); } P.set('paused', true); draw('paused'); P.set('paused', false); P.set('state', 'end'); g.over = { winner: 'survivors', why: 'test', you: true }; draw('end'); } }
  P.set('touch', false); ok(!errs.length, 'title, lobby, role card, climb, meeting (every phase), pause and end screens all draw ' + errs.slice(0, 3).join(' | '));
  P.set('state', 'lobby'); P.render(); ok(P.hitsCount() >= 8, 'the lobby has its buttons (' + P.hitsCount() + ')');
}
{ // closets hide whoever is inside
  P.set('botHuman', false); P.startGame(0, 6); for (let i = 0; i < 140; i++) P.tick(1 / 30); const g = P.S.G;
  ok(g.closets.length >= 7 && g.closets.every(c => g.ledges[c.lid] && g.ledges[c.lid].closet === c), 'every storey has closets (' + g.closets.length + ')');
  const c = g.closets[0], L = g.ledges[c.lid], a = g.ps[1], b = g.ps[2], out = g.ps[3];
  for (const p of [a, b, out]) { p.vx = 0; p.vy = 0; p.rest = 99; p.dir = 1; }
  a.x = c.x + 20; a.y = L.y - 44; b.x = c.x + 40; b.y = L.y - 44; out.x = c.x - 60; out.y = L.y - 44; a.dir = 1; out.dir = 1; P.tick(1 / 60);
  ok(a.room === c && b.room === c && !out.room, 'players inside a closet are known to be inside');
  ok(P.sees(a, b.x + 13, b.y + 20) && !P.sees(out, a.x + 13, a.y + 20) && !P.sees(a, out.x + 13, out.y + 20), 'nobody outside a closet can see in (or the other way)');
  P.render(); ok(true, 'closets draw');
}

{ const W2 = require('./chat-words.js'), cl = w => P.cleanText(w).flagged, missed = W2.BAD2.filter(w => !cl(w)), wrong = W2.GOOD2.filter(w => cl(w)); ok(!missed.length, 'creepy phrases, links, numbers, look-alike letters and more bad words are starred (' + W2.BAD2.length + ') MISSED: ' + missed.join(' | ')); ok(!wrong.length, 'more normal words and game talk pass (' + W2.GOOD2.length + ') BLOCKED: ' + wrong.join(' | ')); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
