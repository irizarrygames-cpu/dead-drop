'use strict';
/* The Deep: the guide. He knows the way and never stops walking it, so keep up with him. Hold E beside him and he
   waits. He leaves glowing marks that fade. Lose him completely and, after a while, he turns up just ahead of you.
   No drawing here, so it can be tested in Node. */
(function (root) {
const Route = typeof module !== 'undefined' && module.exports ? require('./route.js') : root.DeepRoute;
const SPEED = [2.5, 6, 2.1, 3.4, 1.0];          /* walk, drop, swim, vine, climb: no faster than you can do it */
const LOST = 55, PATIENCE = 14, REACH = 4;

function create(way) {
  const s = way.start, a = s.ahead || [1, 0], gx = s.x + a[0] * 2.5, gz = s.z + a[1] * 2.5;
  return { way, world: Route.world(way), x: gx, y: way.TOP, z: gz, face: 0, kind: 0, stride: 0, vy: 0, speed: 0,
    path: [Object.assign({ kind: 0 }, { x: gx, y: way.TOP, z: gz })], n: 0, t: 0, mark: 0, job: null, trail: [], walked: 0,
    started: false, wait: false, lost: 0, done: false, age: 0 };
}
/* work out more of the way, a few thousandths of a second at a time */
function plan(g, ms) {
  if (g.path.length - g.n > 60 || g.mark >= g.way.marks.length) return;
  const t0 = Date.now();
  do {
    if (!g.job) { if (g.mark >= g.way.marks.length) return; g.world.memo.clear(); g.job = Route.search(g.world, g.path[g.path.length - 1], g.way.marks[g.mark]); }
    const r = g.job.next();
    if (r.done) { g.job = null; g.mark++; if (r.value) for (let i = 1; i < r.value.length; i++) g.path.push(Object.assign(r.value[i], { m: g.mark - 1 }));
      /* no way found: skip a sightseeing spot; for one that matters, carry on to it anyway so he is never stuck for good */
      else { const m = g.way.marks[g.mark - 1]; if (!m.tour) g.path.push({ x: m.x, y: m.y, z: m.z, kind: 0, m: g.mark - 1 }); } if (g.path.length - g.n > 60) return; }
  } while (Date.now() - t0 < ms);
}
/* carry on from where he was: at this spot, heading for that place on the way down */
function resume(g, at) {
  g.mark = Math.min(at.mark, g.way.marks.length - 1); g.x = at.x; g.y = at.y; g.z = at.z; g.n = 0; g.t = 0; g.job = null; g.trail.length = 0; g.started = false; g.age = 0; g.from = null;
  g.path = [{ x: at.x, y: at.y, z: at.z, kind: 0, m: g.mark }];
}
const away = (g, p) => Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z);
/* players: [{x, y, z, hold}], the first one is you */
function update(g, players, dt, ms) {
  plan(g, ms === undefined ? 3 : ms);
  g.age += dt;
  for (let i = g.trail.length - 1; i >= 0; i--) if ((g.trail[i].t += dt) > 45) g.trail.splice(i, 1);
  const near = players.reduce((a, p) => Math.min(a, away(g, p)), 1e9);
  g.wait = players.some(p => p.hold && away(g, p) < REACH);
  if (!g.started) { const s = g.from || (g.from = { x: players[0].x, z: players[0].z }); if (g.age > 7 || players.some(p => Math.hypot(p.x - s.x, p.z - s.z) > 2.5)) g.started = true; }
  g.done = g.mark >= g.way.marks.length && g.n >= g.path.length - 1;

  /* nobody has seen him for a while: he doubles back (or hurries ahead) to the way just in front of you */
  g.lost = near > LOST ? g.lost + dt : 0;
  if (g.lost > PATIENCE) {
    const me = players[0]; let best = -1, d = 30;
    for (let i = 0; i < g.path.length; i++) { const q = g.path[i], k = Math.hypot(q.x - me.x, q.y - me.y, q.z - me.z); if (k < d) { d = k; best = i; } }
    if (best >= 0) { g.n = Math.min(g.path.length - 1, best + 10); g.t = 0; const q = g.path[g.n]; g.x = q.x; g.y = q.y; g.z = q.z; g.trail.length = 0; }
    g.lost = 0;
  }

  const ox = g.x, oy = g.y, oz = g.z;
  if (g.started && !g.wait) {
    let left = dt;
    while (left > 1e-4 && g.n < g.path.length - 1) {
      const a = g.path[g.n], b = g.path[g.n + 1], len = Math.max(0.3, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)), need = (1 - g.t) * len / SPEED[b.kind];
      g.kind = b.kind;
      if (left >= need) { left -= need; g.n++; g.t = 0; } else { g.t += left * SPEED[b.kind] / len; left = 0; }
    }
    const a = g.path[g.n], b = g.path[Math.min(g.path.length - 1, g.n + 1)], k = g.t, drop = b.kind === Route.DROP;
    /* a hop down is an arc, not a ramp */
    const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, y = a.y + (b.y - a.y) * (drop ? k * k : k) + (drop ? Math.sin(k * Math.PI) * 0.7 : 0);
    const e = Math.min(1, dt * 12);          /* round the corners off the path's little zigzags */
    g.x += (x - g.x) * e; g.y += (y - g.y) * e; g.z += (z - g.z) * e;
  }
  const mx = g.x - ox, mz = g.z - oz, moved = Math.hypot(mx, g.y - oy, mz);
  g.speed = dt > 0 ? Math.hypot(mx, mz) / dt : 0; g.vy = dt > 0 ? (g.y - oy) / dt : 0; g.stride += moved * 2.4 + (g.kind === Route.SWIM ? dt * 3 : 0);
  let want = null;
  if (g.wait || !g.started || g.done) { const p = players.reduce((a, q) => (away(g, q) < away(g, a) ? q : a), players[0]); want = Math.atan2(-(p.x - g.x), -(p.z - g.z)); }          /* looks round at you */
  else if (Math.hypot(mx, mz) > 0.004) want = Math.atan2(-mx, -mz);
  if (want !== null) g.face += Math.atan2(Math.sin(want - g.face), Math.cos(want - g.face)) * Math.min(1, dt * 10);
  g.walked += moved; if (g.walked > 2.2) { g.walked = 0; g.trail.push({ x: g.x, y: g.y, z: g.z, t: 0 }); }
}

const Guide = { create, update, plan, resume, REACH, LOST, PATIENCE };
if (typeof module !== 'undefined' && module.exports) module.exports = Guide; else root.DeepGuide = Guide;
})(this);
