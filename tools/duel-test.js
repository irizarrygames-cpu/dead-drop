// Test for duel.html (Drop Duel): 50 fighters, 50 arenas, every gun and power, the computer opponent, full matches, every screen draws.
// Usage: node tools/duel-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const mkEl = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: mkEl, createElement: mkEl };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540; global.devicePixelRatio = 1;
const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = '' + v; } };
global.requestAnimationFrame = () => {};
let seed = 5; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'duel.html'), 'utf8').split('<script>').pop().split('</script>')[0];
eval(src);
const D = window.DUEL; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const sim = (n, dt) => { for (let i = 0; i < n; i++) D.tick(dt || 1 / 60); };
const fresh = (a, b, map) => { D.set('selChar', a); D.set('selMap', map || 0); D.startMatch(); D.set('botVsBot', false); D.S.me; D.startRound(); const S = D.S; S.me.ai = S.me.ai; sim(200); return D.S; };

// ---------- the data
ok(D.CHARS.length === 50 && new Set(D.CHARS.map(c => c.name)).size === 50, '50 fighters with 50 different names');
ok(new Set(D.CHARS.map(c => c.w + ':' + c.s)).size === 50, 'no two fighters have the same gun and power');
ok(new Set(D.CHARS.map(c => c.hat + ':' + c.face + ':' + Math.round(c.hue))).size === 50, 'every fighter looks different');
ok(D.WEAP.length === 10 && D.SPEC.length === 10 && D.CHARS.every(c => c.hp >= 85 && c.hp <= 125 && c.spd > 0.85 && c.pow > 0.85), 'ten guns, ten powers, sane stats');
ok(D.MAPNAMES.length === 50 && new Set(D.MAPNAMES).size === 50, '50 arenas with 50 different names');

// ---------- every arena is playable
{
  let bad = []; for (let i = 0; i < 50; i++) {
    const A = D.getArena(i), inside = (x, y, r) => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3];
    for (const sp of A.spawns) {
      const f = { x: sp[0] - 13, y: sp[1] - 44, w: 26, h: 44 };
      if (A.solids.some(r => f.x < r[0] + r[2] && f.x + f.w > r[0] && f.y < r[1] + r[3] && f.y + f.h > r[1])) bad.push(i + ' spawn inside a wall');
      const under = A.solids.concat(A.ones).some(r => sp[0] >= r[0] && sp[0] <= r[0] + r[2] && Math.abs(r[1] - sp[1]) < 3);
      if (!under) bad.push(i + ' spawn not on a floor');
      for (const h of A.hz) if (f.x < h.x + h.w + 10 && f.x + f.w > h.x - 10 && f.y + f.h > h.y - 4 && f.y < h.y + h.h) bad.push(i + ' spawn on a hazard');
    }
    for (const r of A.solids.concat(A.ones)) if (r[0] < 0 || r[0] + r[2] > 961 || r[1] < 0 || r[1] + r[3] > 601) bad.push(i + ' platform off screen');
    if (A.hz.some(h => h.x < -1 || h.x + h.w > 961)) bad.push(i + ' hazard off screen');
    // can each fighter reach every platform top? (double jump = about 280 px)
    const tops = A.ones.concat(A.solids.filter(r => r[1] < 470 && r[1] > 30)); const base = A.spawns[0][1];
    for (const r of tops) { const rise = base - r[1]; if (rise > 330 && !A.moverRect) bad.push(i + ' platform too high ' + rise); }
  }
  ok(!bad.length, '50 arenas: spawns on floors, nothing off screen, platforms reachable ' + bad.slice(0, 5).join(' | '));
}

// ---------- every gun hurts
{
  const bad = [];
  for (let w = 0; w < 10; w++) {
    const ci = D.CHARS.findIndex(c => c.w === w); D.set('selChar', ci); D.set('selMap', 0); D.startMatch(); D.startRound(); sim(260);
    const S = D.S, me = S.me, op = S.op; op.c = D.CHARS[(ci + 1) % 50]; me.x = 200; op.x = 200 + Math.min(D.WEAP[w].range * 0.5, 220); me.y = op.y = 480 - 44; op.vx = me.vx = 0; me.hp = me.max = 100; op.hp = op.max = 1000; op.inv = 0;
    me.aim = 0; const hp0 = op.hp; let shots = 0;
    for (let i = 0; i < 240; i++) { me.aim = Math.atan2(op.y + 20 - (me.y + 20), (op.x + 13) - (me.x + 13)); if (me.cd <= 0) { D.shoot(me); shots++; } op.vx = 0; me.vx = 0; me.x = 200; op.x = 200 + Math.min(D.WEAP[w].range * 0.5, 220); D.tick(1 / 60); if (D.S.roundOver) break; }
    if (!(op.hp < hp0) || shots < 1) bad.push(D.WEAP[w].n + ' dmg ' + (hp0 - op.hp).toFixed(1) + ' shots ' + shots);
  }
  ok(!bad.length, 'all 10 guns fire and hurt: ' + bad.join(' | '));
}

// ---------- every power works
{
  const bad = [];
  for (let s = 0; s < 10; s++) {
    const ci = D.CHARS.findIndex(c => c.s === s); D.set('selChar', ci); D.set('selMap', 0); D.startMatch(); D.startRound(); sim(260);
    const S = D.S, me = S.me, op = S.op; me.x = 300; op.x = 380; me.y = op.y = 436; me.vx = op.vx = 0; me.hp = 50; me.scd = 0; op.hp = op.max = 500; op.shield = 0; op.inv = 0; me.aim = 0;
    const before = { hp: me.hp, x: me.x, vy: me.vy, ohp: op.hp };
    try { D.useSpecial(me); } catch (e) { bad.push(D.SPEC[s].n + ' crashed ' + e.message); continue; }
    sim(10);
    const eff = [() => Math.abs(me.vx) > 300 || me.x > before.x + 20, () => me.shield > 0, () => me.hp > before.hp, () => Math.abs(me.x - before.x) > 60, () => op.hp < before.ohp, () => D.S.mines.length === 1, () => op.slow > 0 || op.hp < before.ohp, () => me.rage > 0, () => op.hp < before.ohp || me.scd < 3, () => me.vy < -200 || me.y < 430][s];
    if (!eff()) bad.push(D.SPEC[s].n + ' had no effect'); if (me.scd <= 0) bad.push(D.SPEC[s].n + ' has no cooldown');
  }
  ok(!bad.length, 'all 10 powers work: ' + bad.join(' | '));
}
// shield really blocks
{ D.set('selChar', 1); D.startMatch(); D.startRound(); sim(260); const S = D.S; S.me.shield = 1; S.me.inv = 0; const h = S.me.hp; D.hurt(S.me, 30, 0, 0, S.op); ok(S.me.hp === h, 'a shield blocks all damage'); }

// ---------- the computer opponent plays whole matches on every arena
{
  const bad = []; let ends = 0, kos = 0, totalT = 0, aiWins = 0, jumps = 0;
  for (let m = 0; m < 50; m++) {
    D.set('selChar', (m * 7) % 50); D.set('selMap', m); D.set('diff', m % 3); D.set('botVsBot', true); D.startMatch(); let t = 0;
    for (let i = 0; i < 60 * 400 && t < 400; i++) {
      D.tick(1 / 60); t += 1 / 60; const S = D.S;
      for (const f of [S.me, S.op]) { if (![f.x, f.y, f.vx, f.vy, f.hp].every(Number.isFinite)) { bad.push(m + ' NaN'); i = 1e9; break; } if (f.x < -1 || f.x + f.w > 961 || (!f.dead && f.y > 700) || f.y < -300) { bad.push(m + ' out of bounds ' + Math.round(f.x) + ',' + Math.round(f.y)); i = 1e9; break; } }
      if (S.state === 'end') break;
    }
    const S = D.S; if (S.state === 'end') { ends++; totalT += t; if (S.wins[0] > S.wins[1]) aiWins++; } else bad.push(m + ' never ended (' + S.state + ' ' + S.wins + ')');
  }
  ok(!bad.length && ends === 50, 'computer vs computer finished a match on all 50 arenas (' + Math.round(totalT / 50) + ' s each) ' + bad.slice(0, 4).join(' | '));
  ok(aiWins > 8 && aiWins < 42, 'neither side always wins (' + aiWins + '/50 for side 1)');
  D.set('botVsBot', false);
}
// the computer fights back: a standing player gets hurt on every difficulty
{
  const res = [];
  for (let d = 0; d < 3; d++) { let dmg = 0; for (let k = 0; k < 6; k++) { D.set('selChar', k * 8); D.set('selMap', k * 9); D.set('diff', d); D.set('botVsBot', false); D.startMatch(); D.startRound(); sim(230); const S = D.S; const h0 = S.me.hp; for (let i = 0; i < 60 * 8 && !D.S.roundOver; i++) D.tick(1 / 60); dmg += h0 - S.me.hp; } res.push(Math.round(dmg / 6)); }
  ok(res[0] > 3 && res[2] >= res[0], 'the computer attacks, and hard hurts more than easy (damage in 8 s: easy ' + res[0] + ', normal ' + res[1] + ', hard ' + res[2] + ')');
}

// ---------- the human side: keys move, jump and shoot
{
  D.set('selChar', 0); D.set('selMap', 0); D.set('botVsBot', false); D.startMatch(); D.startRound(); sim(230); const S = D.S, me = S.me; const x0 = me.x; D.keys.KeyD = true; sim(30); D.keys.KeyD = false;
  ok(me.x > x0 + 40, 'holding D runs right'); D.pressed.KeyW = true; D.keys.KeyW = true; sim(8); ok(me.y < 430 || me.vy < 0, 'W jumps'); D.keys.KeyW = false; sim(60);
  me.hp = me.max; D.S.op.cd = 999; D.S.op.scd = 999; D.mouse.l = true; D.mouse.used = true; D.mouse.x = 800; D.mouse.y = me.y + 20; const sh = D.S.bullets.length; me.cd = 0; sim(6); ok(D.S.bullets.length > sh || D.S.op.hp < D.S.op.max, 'the mouse button shoots'); D.mouse.l = false; D.mouse.used = false;
  D.pressed.KeyK = true; me.scd = 0; const s0 = me.scd; sim(2); ok(me.scd > 0, 'K uses your power');
}

// ---------- a round ends with a KO, a match is first to two
{
  D.set('selChar', 0); D.set('selMap', 3); D.set('botVsBot', false); D.startMatch(); D.startRound(); sim(230); let S = D.S; S.op.inv = 0; S.op.shield = 0; D.hurt(S.op, 9999, 0, 0, S.me); sim(5); S = D.S; ok(S.roundOver && S.wins[0] === 1, 'a KO ends the round and counts a win');
  sim(60 * 3); S = D.S; ok(S.state === 'fight' && !S.roundOver && S.op.hp === S.op.max, 'the next round starts by itself'); sim(230); S.op.inv = 0; S.op.shield = 0; D.hurt(S.op, 9999, 0, 0, S.me); sim(60 * 3); ok(D.S.state === 'end' && D.S.wins[0] === 2, 'two round wins end the match');
}
// ---------- time up
{ D.set('selChar', 2); D.set('selMap', 5); D.startMatch(); D.startRound(); sim(230); const S = D.S; S.me.hp = 80; S.op.hp = 40; S.op.inv = 9; D.S; for (const f of [S.me, S.op]) f.cd = 999; for (let i = 0; i < 60 * 80 && !D.S.roundOver; i++) { S.me.hp = 80; S.op.hp = 40; S.me.cd = S.op.cd = 999; D.tick(1 / 60); } ok(D.S.roundOver && D.S.wins[0] === 1, 'when time runs out the one with more health wins the round'); }

// ---------- falling into the void costs health but not the round
{ D.set('selChar', 4); D.set('selMap', 6); D.startMatch(); D.startRound(); sim(230); const S = D.S, f = S.me; f.x = 20; f.y = 600; f.vy = 400; f.inv = 0; const hp0 = f.hp; sim(40); ok(f.hp < hp0 && f.y < 500 && !f.dead, 'falling off an island costs health and puts you back'); }

// ---------- every screen draws
{
  const errs = []; const draw = n => { try { D.render(); } catch (e) { errs.push(n + ': ' + e.message); } };
  for (const st of ['title', 'chars', 'maps']) { D.set('state', st); draw(st); }
  for (const t of [false, true]) { D.set('touch', t); for (let m = 0; m < 50; m += 7) { D.set('selChar', m); D.set('selMap', m); D.startMatch(); draw('vs'); D.startRound(); for (let i = 0; i < 280; i++) { D.tick(1 / 60); if (i % 40 === 0) draw('fight ' + m); } D.set('paused', true); draw('paused'); D.set('paused', false); D.set('state', 'end'); draw('end'); } }
  D.set('touch', false); ok(!errs.length, 'title, selection, vs, fight, pause and end screens all draw (' + errs.slice(0, 3).join(' | ') + ')');
  D.set('state', 'chars'); D.render(); const n1 = D.hitsCount(); D.set('state', 'maps'); D.render(); ok(n1 >= 50 && D.hitsCount() >= 50, 'the selection screens have 50 buttons each (' + n1 + ', ' + D.hitsCount() + ')');
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
