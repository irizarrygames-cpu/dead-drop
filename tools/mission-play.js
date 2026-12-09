// A pretend player (runs + jumps, no grapple, auto-aim, clumsy) plays EVERY mission at the earliest stage it can appear.
// Usage: node tools/mission-play.js [part] [parts]   -> prints one RESULT line per mission (job, twist, size, stage, outcome, time used / allowed)
const fs = require('fs'), path = require('path'), tsrc = fs.readFileSync(path.join(__dirname, 'zombie-test.js'), 'utf8');
const PART = +process.argv[2] || 0, PARTS = +process.argv[3] || 1;
eval(tsrc.slice(0, tsrc.indexOf('const sig =')).replace('const D = window.DD, T = D.T,', 'var D = window.DD, T = D.T,') + `
D.CONFIG.missions = true; D.CONFIG.easyPaths = true; D.CONFIG.calmer = true; D.CONFIG.randomMaps = true; D.CONFIG.weekend2x = false;
const EASY = ['rescue', 'scavenge', 'heist', 'climb', 'gold', 'targets'], MID = ['blackout', 'bounty', 'zone', 'courier', 'bomb', 'combo'], KIND = ['classic', 'swift', 'spring', 'hooks', 'vamp', 'gold', 'moon'];
function firstStage(m) { const j = D.MIS_JOBS[m.j].id, w = D.MIS_TWISTS[m.w].id; for (let st = 1; st < 40; st++) { if (st % 5 === 0) continue; const okJ = st >= 9 || EASY.includes(j) || (st >= 5 && MID.includes(j)), okW = st >= 9 || (KIND.includes(w) && (st >= 3 || ['classic', 'swift', 'spring'].includes(w))), base = Math.min(4, Math.floor((st - 1) / 4)), okS = st <= 3 ? m.s === 0 : m.s <= base + 1; if (okJ && okW && okS) return st; } return 30; }
function navFor() { const em = D.easyMap(), nav = { rev: Array.from({ length: em.n }, () => []), cost: new Float64Array(em.n), next: new Int32Array(em.n), kind: new Uint8Array(em.n), goal: -1, at: -9 }, got = em.from([em.start]);
  for (let a = 0; a < em.n; a++) if (got[a]) { const x = a % em.w, y = (a / em.w) | 0, air = !em.sp(x, y + 1); em.next(x, y, (bx, by) => { const dx = Math.abs(bx - x), dy = y - by, k = dx > 8 || dy > 8 ? 7 : air ? 6 : dy > 0 ? (dx > 2 ? 3 : 2) : dx >= 2 ? 3 : dy === 0 ? 1 : 4; nav.rev[by * em.w + bx].push([a, k, (k === 1 || k === 6 ? 1 : 2.5 + dx * 0.4 + Math.abs(dy) * 0.5)]); }); }
  return nav; }
const maps = D.MAPS.map((m, i) => i).filter(i => D.MAPS[i].gen !== 2);
const ONLY = process.argv[4] ? process.argv[4].split(',') : null;
D.MISSIONS.forEach((m, mi) => { if (mi % PARTS !== PART) return; if (ONLY && !ONLY.includes(D.MIS_JOBS[m.j].id)) return; const st = firstStage(m), J = D.MIS_JOBS[m.j];
  let out = { id: m.id, name: m.name, job: J.id, tw: D.MIS_TWISTS[m.w].id, s: m.s, st, res: 'nosetup', t: 0, lim: 0, n: 0, c: 0, died: 0 };
  try {
    let M = null; for (let tr = 0; tr < 30 && !M; tr++) { const mid = maps[(mi * 13 + tr * 7) % maps.length]; D.startRun(1); D.G.stage = st; D.CONFIG.missions = false; D.loadLevel(D.MAPS[mid].gen, false, (mi * 7919 + tr * 31) >>> 0, mid); D.CONFIG.missions = true;
      if ((D.LV.acid || D.LV.chase || D.LV.waves || D.LV.nestN) && (J.act || J.id === 'bounty')) continue; D.misSetup(m.id); M = D.G.mis; out.map = D.LV.sub; }
    if (!M) { console.log('RESULT ' + JSON.stringify(out)); return; }
    const L = D.LV, G = D.G, p = G.players[0]; D.pwPick = null; D.pwPending = false; D.screen = 'play'; G.card = 0; out.n = M.n; out.lim = M.time;
    for (const g of G.gates) { g.open = true; for (let y = g.y1; y <= g.y2; y++) L.grid[y][g.x] = 0; } for (const d of G.doors) { d.open = true; for (let y = d.y1; y <= d.y2; y++) L.grid[y][d.x] = 0; } D.rebuildNav();
    G.botNav = new Map([['base', navFor()]]); p.bot2 = { t: 0 }; let f = 0, wild = 0, best = 1e9, bestF = 0, wr = {}, lives = 0;
    for (; f < 60 * 240 && M.state === 'on'; f++) {
      let tx = null, ty = null; const it = M.J.ord ? M.items.find(o => !o.done) : M.items.filter(o => !o.done).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (it) { tx = it.x; ty = it.y; } else { let z = null; for (const q of G.zs) if (!q.dead && !D.ZTYPES[q.type].static && (M.job !== 'bounty' || (M.ids || []).includes(q.nid)) && (!z || Math.abs(q.x - p.x) < Math.abs(z.x - p.x))) z = q; if (z) { tx = z.x + z.w / 2; ty = z.y + z.h; } }
      if (tx === null) { tx = p.x; ty = p.y + p.h; }
      const target = { x: tx - 13, y: ty - 54, w: 26, h: 54, onGround: true }, r = In({}); p.bot = p.bot2; p.bot2.t += 1 / 60; D.botFollow(p, r, target, 1 / 60); p.bot = null; r.rope = false;
      if (it && Math.abs(p.x + p.w / 2 - tx) < 22 && Math.abs(p.y + p.h - ty) < 50) r.x = 0;
      const dn = D.bodyNode2(p), dc = p.bot2.flow && dn >= 0 ? p.bot2.flow.cost[dn] : 1e9; if (dc < best - 0.5) { best = dc; bestF = f; } if (f - bestF > 240 && wild <= 0) { wild = 40 + (f % 60); wr = { x: f % 2 ? 1 : -1 }; best = 1e9; bestF = f; p.bot2.avoid = null; p.bot2.move = null; }
      if (wild > 0) { wild--; r.x = wr.x; r.jump = wild % 50 > 18; if (!wild && p.bot2.flow) { p.bot2.flow.goal = -1; p.bot2.flow.at = -9; } } else if (p.zone === 'water') r.jump = p.y > target.y + 4;
      const near = G.zs.find(z => !z.dead && !D.ZTYPES[z.type].static && Math.abs(z.x - p.x) < 380 && Math.abs(z.y - p.y) < 180); r.shoot = !!near; r.aimMode = 'auto';
      if (M.job === 'air' && near && Math.abs(near.x - p.x) < 260) r.jump = (f % 50) < 24;
      if (M.job === 'targets' && it) { r.aimMode = 'mouse'; r.aimX = it.x; r.aimY = it.y - it.h - 12; r.shoot = Math.abs(it.x - p.x) < 600; }
      if (M.ghost) { const gx = M.ghost.x - p.x; if (Math.abs(gx) < 300 && Math.abs(M.ghost.y - p.y) < 250 && !near) { r.aimMode = 'mouse'; r.aimX = M.ghost.x; r.aimY = M.ghost.y; r.shoot = true; } }
      if (p.hp < 45 && p.bandages > 0 && f % 30 === 0) r.heal = true;
      D.tick(1 / 60, [r]);
      if (D.screen !== 'play' || p.dead || G.deadT > 0) { if (D.screen === 'over' || p.dead || G.deadT > 0) { out.died++; break; } if (D.screen === 'clear') break; D.screen = 'play'; }
    }
    out.t = Math.round(f / 60); out.c = M.c; out.n2 = M.n; out.res = out.died ? 'died' : M.state === 'on' ? 'timeout' : M.state; out.hp = p.hp;
  } catch (e) { out.res = 'error'; out.err = e.stack.split('\\n').slice(0, 2).join(' '); }
  console.log('RESULT ' + JSON.stringify(out));
});
process.exit(0);
`);
