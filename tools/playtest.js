// A pretend phone player plays the first stages many times: runs + jumps (no grapple), auto-aim, shoots what it can see, does the mission.
// Usage: node tools/playtest.js [runs per stage] [last stage]   -> how often it dies, how much HP it loses, how long a level takes
const fs = require('fs'), path = require('path'), tsrc = fs.readFileSync(path.join(__dirname, 'zombie-test.js'), 'utf8');
const RUNS = +process.argv[2] || 30, LAST = +process.argv[3] || 5;
eval(tsrc.slice(0, tsrc.indexOf('const sig =')).replace('const D = window.DD, T = D.T,', 'var D = window.DD, T = D.T,') + `
D.CONFIG.islands = true; D.CONFIG.missions = true; D.CONFIG.easyPaths = true; D.CONFIG.calmer = true; D.CONFIG.randomMaps = true; if (process.argv[4]) { D.Bank.clsOwned = D.CLASSES.map(c => c.id); D.Bank.cls = D.CLASSES.find(c => c.name === process.argv[4]).id; } D.touchUI = true; const HK = 5;
function navFor() { const em = D.easyMap(), nav = { rev: Array.from({ length: em.n }, () => []), cost: new Float64Array(em.n), next: new Int32Array(em.n), kind: new Uint8Array(em.n), goal: -1, at: -9 }, got = em.from([em.start]);
  for (let a = 0; a < em.n; a++) if (got[a]) { const x = a % em.w, y = (a / em.w) | 0, air = !em.sp(x, y + 1); em.next(x, y, (bx, by) => { const dx = Math.abs(bx - x), dy = y - by, k = dx > 8 || dy > 8 ? 7 : air ? 6 : dy > 0 ? (dx > 2 ? 3 : 2) : dx >= 2 ? 3 : dy === 0 ? 1 : 4; nav.rev[by * em.w + bx].push([a, k, (k === 1 || k === 6 ? 1 : 2.5 + dx * 0.4 + Math.abs(dy) * 0.5)]); }); }
  return nav; }
const res = {}; for (let st = 1; st <= LAST; st++) res[st] = { runs: 0, died: 0, hpLost: 0, time: 0, zombies: 0, perScreen: 0, misDone: 0, misFail: 0, jobs: {} };
for (let st = 1; st <= LAST; st++) for (let run = 0; run < RUNS; run++) {
  D.startRun(1); D.G.stage = st; D.MapBag.reset && D.MapBag.reset(); const mid = D.pickMap(st); D.loadLevel(D.MAPS[mid].gen, false, (run * 7919 + st * 31) >>> 0, mid); D.pwPick = null; D.pwPending = false; D.screen = 'play'; D.G.card = 0;
  const L = D.LV, G = D.G, p = G.players[0], R = res[st]; if (L.boss) { continue; } R.runs++;
  const nz = G.zs.filter(z => !D.ZTYPES[z.type].static).length; R.zombies += nz; R.perScreen += nz / (L.w * T / 960);
  if (G.mis) R.jobs[G.mis.job] = (R.jobs[G.mis.job] || 0) + 1;
  for (const g of G.gates) { g.open = true; for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 0; } for (const d of G.doors) { d.open = true; for (let y = d.y1; y <= d.y2; y++) L.grid[y][d.x] = 0; } D.rebuildNav && D.rebuildNav();
  G.botNav = new Map([['base', navFor()]]); p.bot2 = { t: 0 }; let hp0 = p.hp, lost = 0, f = 0, wild = 0, best = 1e9, bestF = 0, wr = {};
  for (; f < 60 * 200; f++) {
    const M = G.mis; let tx = null, ty = null;
    if (M && M.state === 'on') { const it = M.J.ord ? M.items.find(o => !o.done) : M.items.filter(o => !o.done).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; if (it) { tx = it.x; ty = it.y; } else if (M.job === 'bounty' && M.ids) { const z = G.zs.find(q => !q.dead && M.ids.includes(q.nid)); if (z) { tx = z.x; ty = z.y + z.h; } } }
    if (tx === null) { if (L.exitY !== undefined) { tx = L.exitX + T / 2; ty = L.exitY; } else { tx = L.exitX + 3 * T; ty = null; } }
    let target; if (ty === null) { const em = D.easyMap(); let bestS = null; const col = Math.min(L.w - 2, Math.floor(tx / T)); for (let y = 1; y < L.h - 1 && !bestS; y++) for (let dx = 0; dx < 6 && !bestS; dx++) if (em.stand(col + dx, y)) bestS = [col + dx, y]; target = bestS ? { x: bestS[0] * T + 7, y: (bestS[1] + 1) * T - 54, w: 26, h: 54, onGround: true } : { x: tx, y: p.y, w: 26, h: 54, onGround: true }; }
    else target = { x: tx - 13, y: ty - 54, w: 26, h: 54, onGround: true };
    const r = In({}); p.bot = p.bot2; p.bot2.t += 1 / 60; D.botFollow(p, r, target, 1 / 60); p.bot = null; r.rope = false;
    if (Math.abs(p.x - tx) < 30 && M && M.state === 'on') { r.x = 0; }
    const dn = D.bodyNode2(p), dc = p.bot2.flow && dn >= 0 ? p.bot2.flow.cost[dn] : 1e9; if (dc < best - 0.5) { best = dc; bestF = f; } if (f - bestF > 240 && wild <= 0) { wild = 40 + (f % 60); wr = { x: f % 2 ? 1 : -1, j: true }; best = 1e9; bestF = f; p.bot2.avoid = null; p.bot2.move = null; }
    if (wild > 0) { wild--; r.x = wr.x; r.jump = wild % 50 > 18; if (!wild && p.bot2.flow) { p.bot2.flow.goal = -1; p.bot2.flow.at = -9; } } else if (p.zone === 'water') { r.jump = p.y > target.y + 4; }
    const sh = D.shoulder ? D.shoulder(p) : { x: p.x + 13, y: p.y + 20 }; r.shoot = G.zs.some(z => !z.dead && Math.abs(z.x - p.x) < 430 && Math.abs(z.y - p.y) < 200) || (M && M.job === 'targets'); r.aimMode = 'auto';
    if (p.hp < hp0) { lost += hp0 - p.hp; const k = (p.cause && p.cause.k) || '?'; (R.by || (R.by = {}))[k] = (R.by[k] || 0) + hp0 - p.hp; } hp0 = p.hp;
    if (p.hp < 45 && p.bandages > 0 && f % 30 === 0) r.heal = true;
    D.tick(1 / 60, [r]); if (D.screen !== 'play') break;
  }
  if (D.screen === 'clear' || D.screen === 'lvdone') R.time += f / 60; else if (D.screen === 'over' || p.dead || D.G.deadT > 0) R.died++; else R.time += 200;
  R.hpLost += lost + (p.hp < hp0 ? hp0 - p.hp : 0); if (G.mis) { if (G.mis.state === 'done' || G.mis.state === 'go') R.misDone++; else if (G.mis.state === 'fail') R.misFail++; }
}
for (let st = 1; st <= LAST; st++) { const R = res[st], n = R.runs || 1; console.log('stage ' + st + ': died ' + Math.round(100 * R.died / n) + '%, HP lost ' + Math.round(R.hpLost / n) + ', ' + (R.zombies / n).toFixed(0) + ' zombies (' + (R.perScreen / n).toFixed(1) + ' per screen), level time ' + Math.round(R.time / Math.max(1, n - R.died)) + ' s, missions done ' + R.misDone + ' failed ' + R.misFail + ' of ' + n); }
console.log('damage from: ' + JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.by])))); process.exit(0);
`);
