// Is every level possible WITHOUT the grapple? 1) search every map, 2) a bot really plays them (running + jumping only). Usage: node tools/beatable-test.js [seedsPerMap] [play: 0/1]
const fs = require('fs'), path = require('path'), tsrc = fs.readFileSync(path.join(__dirname, 'zombie-test.js'), 'utf8');
const head = tsrc.slice(0, tsrc.indexOf('const sig ='));
const SEEDS = +process.argv[2] || 3, PLAY = process.argv[3] !== '0';
eval(head.replace('const D = window.DD, T = D.T,', 'var D = window.DD, T = D.T,') + `
D.CONFIG.missions = false; D.CONFIG.easyPaths = true; let trapB = 0, trapA = 0; const trapN = {}; let before = 0, after = 0, n = 0, planks = 0, ms = 0, msMax = 0; const badB = {}, badA = {}, stuck = [];
const goalsOk = () => { const m = D.easyMap(), seen = m.from([m.start]); return D.easyGoals(m).every(g => { for (let a = 0; a < m.n; a++) if (seen[a] && m.ok(a % m.w, (a / m.w) | 0) && g.at(a % m.w, (a / m.w) | 0)) return true; return false; }); };
D.MAPS.forEach((mp, i) => { if (mp.gen === 2 || (process.argv[5] && D.MAPS[i].name !== process.argv[5])) return; for (let s = 0; s < SEEDS; s++) {
  const seed = (i * 7919 + s * 104729 + 11) >>> 0; D.startRun(1); D.G.stage = 1 + (i + s) % 30; n++;
  D.CONFIG.easyPaths = false; D.loadLevel(mp.gen, false, seed, i); if (!goalsOk()) { before++; badB[D.MAPS[i].gen] = (badB[D.MAPS[i].gen] || 0) + 1; }
  { const m = D.easyMap(); if (D.easyTraps(D.easyMap(true)).traps.length) { trapB++; } } D.CONFIG.easyPaths = true; const t0 = performance.now(); D.loadLevel(mp.gen, false, seed, i); const t = performance.now() - t0; ms += t; if (t > msMax) { msMax = t; global.slow = D.LV.sub; } planks += D.LV.planks || 0;
  { const tr = D.easyTraps(D.easyMap(true)).traps; if (tr.length) { trapA++; trapN[D.LV.sub + ' g' + mp.gen + ' x' + tr.length + '@' + tr[0] % D.LV.w + ',' + ((tr[0] / D.LV.w) | 0)] = 1; } }
  if (!goalsOk()) { after++; badA[D.LV.sub + ' g' + mp.gen] = (badA[D.LV.sub + ' g' + mp.gen] || 0) + 1; }
  const g1 = JSON.stringify(D.LV.grid); if (s === 0 && i % 20 === 0) { D.loadLevel(mp.gen, false, seed, i); if (JSON.stringify(D.LV.grid) !== g1) stuck.push('not the same twice: ' + D.LV.sub); }
} });
console.log(n + ' layouts: ' + before + ' needed the grapple before; planks per layout ' + (planks / n).toFixed(1) + ', load ' + (ms / n).toFixed(0) + ' ms average, ' + msMax.toFixed(0) + ' max (' + global.slow + ')'); console.log('  before, by map type:', JSON.stringify(badB));
ok(!after, 'every layout can be finished with normal jumps, no grapple (' + after + ' cannot) ' + JSON.stringify(badA)); ok(!stuck.length, 'the same seed always gives the same planks ' + stuck.join());
ok(!trapA, 'no pit you cannot jump out of (' + trapB + ' layouts had one before, ' + trapA + ' now) ' + Object.keys(trapN).slice(0, 30).join(' | '));
if (PLAY) {
  let won = 0, tot = 0, died = 0; const lost = {}, times = [];
  D.MAPS.forEach((mp, i) => { if (mp.gen === 2 || (process.argv[5] && D.MAPS[i].name !== process.argv[5])) return; D.startRun(1); D.G.stage = 3; D.loadLevel(mp.gen, false, (i * 7919 + (+process.argv[4] || 11)) >>> 0, i); const L = D.LV, G = D.G, p = G.players[0]; tot++;
    G.zs = []; for (const g of G.gates) { g.open = true; for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 0; } for (const d of G.doors) { d.open = true; for (let y = d.y1; y <= d.y2; y++) L.grid[y][d.x] = 0; }
    p.bot2 = { t: 0 }; for (let y = 1; y < L.h - 1; y++) for (let x = 1; x < L.w - 1; x++) { const em0 = D.easyMap2 || 0, g = L.grid, so = v => v === 1 || v === 5; if (g[y][x] === 0 && so(g[y - 1][x]) && so(g[y + 1][x])) g[y - 1][x] = 0; }      /* slide vents: the bot cannot crouch, so open them up (tutorial + zombie-test cover sliding) */
    const em = D.easyMap(), nav = { rev: Array.from({ length: em.n }, () => []), cost: new Float64Array(em.n), next: new Int32Array(em.n), kind: new Uint8Array(em.n), goal: -1, at: -9 }, got = em.from([em.start]);
    for (let a = 0; a < em.n; a++) if (got[a]) { const x = a % em.w, y = (a / em.w) | 0, air = !em.sp(x, y + 1); em.next(x, y, (bx, by) => { const dx = Math.abs(bx - x), dy = y - by, k = dx > 8 || dy > 8 ? 7 : air ? 6 : dy > 0 ? (dx > 2 ? 3 : 2) : dx >= 2 ? 3 : dy === 0 ? 1 : 4; nav.rev[by * em.w + bx].push([a, k, (k === 1 || k === 6 ? 1 : 2.5 + dx * 0.4 + Math.abs(dy) * 0.5) + (em.tl(x, y) > 0 && em.tl(x, y) !== 2 ? 3 : 0)]); }); } const pm = D.easyMap(true); const got2 = pm.from([pm.start]); for (let a = 0; a < pm.n; a++) if (got2[a]) { const x = a % pm.w, y = (a / pm.w) | 0; if (pm.sp(x, y + 1)) pm.next(x, y, (bx, by) => { const dx = Math.abs(bx - x), dy = y - by; if (dx > 8 || Math.abs(dy) > 8) return; nav.rev[by * pm.w + bx].push([a, dy > 0 ? 2 : dx >= 2 ? 3 : dy === 0 ? 1 : 4, 12 + dx + Math.abs(dy)]); }); else pm.next(x, y, (bx, by) => nav.rev[by * pm.w + bx].push([a, 6, 6])); } G.botNav = new Map([['base', nav]]);
    let best = 1e9, bestF = 0, wild = 0, wr = {};
    const tgt = L.exitY !== undefined ? { x: L.exitX + T / 2 - 13, y: L.exitY - 54, w: 26, h: 54, onGround: true } : null; let far = null;
    if (!tgt) { const m = D.easyMap(), seen = m.from([m.start]); for (let a = 0; a < m.n; a++) { const x = a % m.w, y = (a / m.w) | 0; if (seen[a] && m.stand(x, y) && x * T > L.exitX && (!far || x < far[0])) far = [x, y]; } if (!far) { lost[L.sub + ' (no spot)'] = 1; return; } }
    const target = tgt || { x: far[0] * T + 7, y: (far[1] + 1) * T - 54, w: 26, h: 54, onGround: true };
    let f = 0, res = '', lastX = 0; for (; f < 60 * 240; f++) {
      p.bot2.t += 1 / 60; p.hp = 100; p.inv = L.acid || L.chase ? 0 : 1; if (L.acid || L.chase) { p.inv = 0; } D.G.hitStop = 0; const r = In({}); p.bot = p.bot2; D.botFollow(p, r, target, 1 / 60); p.bot = null; r.rope = false;
      const dn = D.bodyNode2(p), dc = p.bot2.flow && dn >= 0 ? p.bot2.flow.cost[dn] : 1e9; if (dc < best - 0.5) { best = dc; bestF = f; } if (f - bestF > 240 && wild <= 0) { wild = 30 + Math.floor(Math.random() * 70); wr = { x: Math.random() < 0.5 ? -1 : 1, sprint: Math.random() < 0.5, j: Math.random() < 0.8, down: Math.random() < 0.15 }; best = 1e9; bestF = f; p.bot2.avoid = null; p.bot2.fails = null; p.bot2.move = null; }
      if (wild > 0) { wild--; r.x = wr.x; r.sprint = wr.sprint; r.jump = wr.j && wild % 50 > 18; r.down = wr.down; if (!wild) { p.bot2.move = null; if (p.bot2.flow) { p.bot2.flow.goal = -1; p.bot2.flow.at = -9; } } } else if (p.zone === 'water') { const dxw = target.x - p.x; r.down = false; r.jump = Math.abs(dxw) < 90 ? p.y > target.y + 4 : f % 300 < 220; if (!r.x || Math.abs(dxw) > 60) r.x = Math.sign(dxw); }
      D.tick(1 / 60, [r]);
      const ay = D.acidY(), cx = D.chaseX(); if (ay !== null && p.y + p.h > ay + 8) { res = 'acid'; break; } if (cx !== null && p.x < cx) { res = 'caught'; break; }
      if (D.screen === 'clear') { res = 'won'; break; } if (D.screen !== 'play') { res = D.screen; break; }
    }
    if (res === 'won') { won++; times.push(f / 60); } else { const k = L.sub + ' g' + mp.gen + ' ' + (res || 'stuck at ' + Math.round(p.x / T) + ',' + Math.round(p.y / T) + ' of ' + L.w + 'x' + L.h); lost[k] = 1; if (res === 'acid' || res === 'caught') died++; }
  });
  times.sort((a, b) => a - b); console.log('bot (running + jumping only) finished ' + won + ' / ' + tot + ' maps, typical time ' + Math.round(times[times.length >> 1]) + ' s'); const bt = {}; for (const k of Object.keys(lost)) { const t = k.match(/g\d+/); bt[t] = (bt[t] || 0) + 1; } console.log(JSON.stringify(bt)); console.log(Object.keys(lost).join(' | '));
  ok(!died, 'the acid / horde / boulder never caught it'); ok(won === tot, 'it really finished every map');
}
function HOOK() { return HK; }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
`.replace('HK;', (() => { const z = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').match(/BHOOK = (\d+)/); return (z ? z[1] : 'null') + ';'; })()));
