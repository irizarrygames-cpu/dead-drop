// Plays every mission: node tools/mission-test.js
const fs = require('fs'), path = require('path'), tsrc = fs.readFileSync(path.join(__dirname, 'zombie-test.js'), 'utf8');
const head = tsrc.slice(0, tsrc.indexOf('const sig =')).replace('eval(src);', 'eval(src.replace("window.DD = {", "window.DD = { keyDown: c => { keys[c] = true; taps[c] = true; }, keyUp: c => { keys[c] = false; }, misHit, misFail, set LVSEED2(v) { LVSEED = v; }, "));');
const reachSrc = tsrc.slice(tsrc.indexOf('function reach('), tsrc.indexOf('const node ='));
(0, eval)('var require0;'); global.require0 = require;
eval(head.replace(/\bconst (D) = window\.DD, T = D\.T,/, 'var D = window.DD, T = D.T,').replace(/require\('path'\)\.join\(__dirname, '\.\.'/, "require('path').join(__dirname, '..'") + '\n' + reachSrc + '\n' + body());
function body() { return `
D.CONFIG.missions = true; D.CONFIG.easyPaths = true; D.CONFIG.randomMaps = false;
const M = () => D.G.mis, names = new Set(D.MISSIONS.map(m => m.name));
ok(D.MISSIONS.length >= 1000 && names.size === D.MISSIONS.length, D.MISSIONS.length + ' missions, every one with its own name');
ok(new Set(D.MISSIONS.map(m => m.j + ':' + m.w + ':' + m.s)).size === D.MISSIONS.length, 'no two missions have the same job + twist + size');
const maps = D.MAPS.map((m, i) => i).filter(i => D.MAPS[i].gen !== 2);
let errs = [], done = 0, unpaid = 0, unreach = 0, checked = 0, noMis = 0, tLoad = 0, tMax = 0, draws = 0, skippedBonus = 0;
function teleport(p, x, y) { p.x = x - p.w / 2; p.y = y - p.h - 0.01; p.vx = p.vy = 0; p.rope = p.hook = p.hang = null; p.hp = 100; p.inv = 5; p.downed = p.dead = false; D.G.deadT = 0; }
let k = 0;
for (const m of D.MISSIONS) {
  let tries = 0; D.startRun(1); D.G.stage = 1 + m.s * 3;
  for (; tries < 40; tries++) {
    const mi = maps[(k++ * 7) % maps.length], J = D.MIS_JOBS[m.j]; D.CONFIG.missions = false; D.loadLevel(D.MAPS[mi].gen, false, (k * 7919) >>> 0, mi); D.CONFIG.missions = true;
    if (D.LV.acid || D.LV.chase || D.LV.waves || D.LV.nestN) { if (J.act || J.id === 'bounty') continue; }
    const t0 = performance.now(); D.misSetup(m.id); const dt = performance.now() - t0; tLoad += dt; tMax = Math.max(tMax, dt); if (M()) break;
  }
  if (!M()) { noMis++; errs.push(m.name + ': could not be set up'); continue; }
  const mis = M(), p = D.G.players[0], c0 = D.G.coins, b0 = mis.bonus; D.G.card = 0;
  try {
    if (mis.items.length) { const seen = reach(D.LV.start[0], D.LV.start[1] - 1); for (const it of mis.items) { checked++; if (!seen[it.ty * D.LV.w + it.tx]) { unreach++; if (unreach < 6) errs.push(m.name + ' unreachable on ' + D.LV.sub); } } }
    if (!b0 && !D.misLocked()) errs.push(m.name + ': exit not locked');
    const keep = D.G.zs.slice();
    for (let f = 0; f < 60 * 40 && mis.state === 'on'; f++) {
      let inp = {};
      if (mis.items.length) {
        if (mis.job !== 'bounty') D.G.zs = [];
        const next = mis.items.find(o => !o.done); if (next) { if (mis.job === 'targets') { D.G.bullets.push({ x: next.x - 60, y: next.y - next.h - 12, vx: 1500, vy: 0, dmg: 1, kb: 0, life: 0.5, owner: p }); teleport(p, next.x, next.y); } else teleport(p, next.x, next.y); }
      } else {
        p.inv = 5; p.hp = 100; if (f % 6 === 0) { const z = D.G.zs.find(q => !q.dead && !D.ZTYPES[q.type].static && (mis.job !== 'bounty' || (mis.ids || []).includes(q.nid))); if (z) { p.onGround = false; z.revived = true; D.hurtZombie(z, 1e6, 1, 0, p); } }
      }
      D.tick(1 / 60, [In(inp)]); if (D.screen !== 'play') break; if (f % 40 === 0) { D.render(); draws++; }
    }
    if (mis.state === 'go') { D.misClear2 && 0; done++; D.render(); }
    else if (mis.state === 'done') { done++; if (!(D.G.coins >= c0 + mis.pay)) unpaid++; }
    else errs.push(m.name + ': ended as ' + mis.state + ' ' + mis.c + '/' + mis.n + ' on ' + D.LV.sub + ' screen ' + D.screen);
    if (!b0 && D.screen === 'play') { D.tick(1 / 60, [In({})]); if (D.misLocked()) errs.push(m.name + ': exit still locked'); }
  } catch (e) { errs.push(m.name + ': ' + e.stack.split('\\n').slice(0, 2).join(' ')); }
}
ok(done === D.MISSIONS.length, 'every mission can be finished (' + done + ' / ' + D.MISSIONS.length + ')');
ok(!unpaid, 'every finished mission pays its coins (' + unpaid + ' did not)');
ok(unreach === 0, 'every goal is somewhere you can get to (' + checked + ' checked, ' + unreach + ' not)');
ok(!errs.length, 'no errors ' + errs.slice(0, 12).join(' | '));
console.log('mission setup: average ' + (tLoad / D.MISSIONS.length).toFixed(1) + ' ms, slowest ' + tMax.toFixed(0) + ' ms, ' + draws + ' pictures drawn');
ok(D.MIS_JOBS.every(j => D.MIS_HOW[j.id]), 'every mission tells you what to do at the top of the screen');
// failing
{ D.startRun(1); let i = D.MISSIONS.find(m => D.MIS_JOBS[m.j].id === 'race').id; D.loadLevel(0, false, 77); D.misSetup(i); const mis = M(); mis.t = mis.time + 1; D.tick(1 / 60, [In({})]); ok(mis.state === 'fail' && !D.misLocked() && D.G.need >= 0, 'running out of time fails the mission and the normal goal takes over (squash ' + D.G.need + ')');
  for (const z of D.G.zs.slice()) { z.revived = true; D.hurtZombie(z, 1e6, 1, 0, D.G.players[0]); } for (let q = 0; q < 30; q++) D.tick(1 / 60, [In({})]); ok(!D.G.exitLock, 'after a failed mission the exit can still be opened'); }
{ D.startRun(1); D.loadLevel(0, false, 78); const i = D.MISSIONS.find(m => D.MIS_JOBS[m.j].id === 'heist').id; D.misSetup(i); const mis = M(); mis.state = 'go'; D.misHit(D.G.players[0]); D.misHit(D.G.players[0]); ok(Math.abs(mis.cut - 0.8) < 0.01, 'getting hit during the getaway drops some cash'); }
{ D.startRun(1); D.loadLevel(0, false, 79); const i = D.MISSIONS.find(m => D.MIS_JOBS[m.j].id === 'untouch').id; D.misSetup(i); for (let q = 0; q < 8; q++) D.misHit(D.G.players[0]); ok(M().state === 'fail', 'the no-hits mission fails if you get hit too much'); }
// online: same seed = same mission, and progress is shared
{ D.Net.online = true; D.Net.me = 'A'; D.Net.members = { A: { at: 1 }, B: { at: 2 } }; D.Net.playing = true; const sent = []; const oS = D.Net.send; D.Net.send = (e, p) => sent.push([e, p]); let same = 0, n = 0, bad = 0;
  for (let s = 1; s <= 60; s++) { D.Net.me = 'A'; D.loadLevel(0, false, s * 991); const a = JSON.stringify([M() && M().id, M() && M().items]); D.Net.me = 'B'; D.loadLevel(0, false, s * 991); const b = JSON.stringify([M() && M().id, M() && M().items]); n++; if (a === b) same++; if (M() && !D.MIS_JOBS.find(j => j.id === M().job).net) bad++; }
  ok(same === n && !bad, 'online, friends always get the same mission in the same places (' + same + ' / ' + n + ')');
  D.Net.me = 'A'; D.loadLevel(0, false, 5); D.misSetup(D.MISSIONS.find(m => D.MIS_JOBS[m.j].id === 'scavenge').id); const mis = M(); D.misNet({ st: D.G.stage, m: mis.id, a: 'i', i: 1 }, false); ok(mis.items[1].done && mis.c === 1, 'what a friend collects counts for you'); D.misNet({ st: D.G.stage, m: mis.id, a: 'done' }, false); ok(mis.state === 'on', 'only the host can say the mission is done'); D.misNet({ st: D.G.stage, m: mis.id, a: 'i', i: 9999 }, false); D.misNet({ st: 99, m: mis.id, a: 'done' }, true); ok(mis.state === 'on', 'junk messages are ignored'); D.misNet({ st: D.G.stage, m: mis.id, a: 'done' }, true); ok(mis.state === 'done', 'the host finishes it for everyone');
  D.Net.send = oS; D.Net.online = false; D.Net.playing = false; D.Net.members = {}; }
// never repeats, never in the wrong place
{ D.MisSeen.set = new Set(); const ids = new Set(); let rep = 0; D.startRun(1); for (let s = 0; s < 60; s++) { D.G.stage = 1 + s; D.loadLevel(s % 2, false, s * 31 + 5); if (M()) { if (ids.has(M().id)) rep++; ids.add(M().id); D.MisSeen.add(M().id); } } ok(!rep && ids.size > 40, 'missions do not repeat (' + ids.size + ' in a row, ' + rep + ' repeats)');
  D.startTutorial(); ok(!M(), 'no mission in the tutorial'); D.startRun(1); D.loadLevel(2, false, 3); ok(!M(), 'no mission in a boss fight'); }
// smoothness
{ let t = 0, real = 0, worst = 0, last = 0; for (let i = 0; i < 2000; i++) { const raw = 1 / 60 + (i % 2 ? 0.0035 : -0.0035); real += raw; const d = D.smoothDt(raw); t += d; if (i > 200) worst = Math.max(worst, Math.abs(d - last)); last = d; } ok(worst < 0.002 && Math.abs(t - real) < 0.02, 'uneven screen timing is evened out (' + (worst * 1000).toFixed(2) + ' ms wobble instead of 7.00) without drifting');
  D.CONFIG.missions = false; D.startRun(1); D.screen = 'play'; D.keyDown('KeyD'); D.keyUp('KeyD'); const r1 = D.readInput(0), r2 = D.readInput(0); ok(r1.x === 1 && r2.x === 0, 'a tap shorter than one frame still counts, once');
  const dist = fps => { D.startRun(1); custom(120, 20, flat); D.loadLevel(0, false, 1); D.G.zs = []; const p = D.G.players[0]; for (let i = 0; i < fps; i++) D.tick(1 / fps, [In({ x: 1 })]); return p.x; }; const a = dist(30), b = dist(60), c = dist(144); ok(Math.max(a, b, c) - Math.min(a, b, c) < 12, 'you run the same distance at 30, 60 and 144 frames a second (' + [a, b, c].map(v => v.toFixed(0)).join(', ') + ')'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
`; }
