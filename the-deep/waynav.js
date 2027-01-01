'use strict';
/* The Deep: the way down, for the yellow arrows. It keeps track of how far along the cave you have got (on the same
   marks every daily cave is tested with) and works out a walkable path from where you are to a little further on.
   No drawing here, so it can be tested in Node. */
(function (root) {
const Route = typeof module !== 'undefined' && module.exports ? require('./route.js') : root.DeepRoute;

function create(way) {
  /* the sightseeing spots are left out; the tops of cliffs stay, as that is where the climb is */
  const marks = way.marks.filter(m => !(m.tour && m.near === 4));
  return { way, world: Route.world(way), marks, at: -1, path: null, n: 0, job: null, goal: -1, age: 0, room: -1 };
}
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const close = (p, m) => flat(p, m) < 5 && Math.abs(p.y - m.y) < 3.5;
/* p: where you are. able: standing, swimming or climbing (a path can only start from one of those). ms: time to spend.
   Returns { x, y, z, kind, path, n } : the point to head for, and what you have to do to get there */
function update(g, p, able, dt, ms) {
  const M = g.marks, last = M.length - 1, r = g.way.roomAt(p.x, p.y, p.z);
  if (r && r.i !== g.room) {          /* a new cavern (or you started part way down): pick up the marks there */
    g.room = r.i;
    if (!M[g.at] || M[g.at].room !== r.i) {
      let best = -1, d = 1e9; M.forEach((m, i) => { if (m.room !== r.i) return; const k = Math.hypot(m.x - p.x, (m.y - p.y) * 2, m.z - p.z); if (k < d) { d = k; best = i; } });
      if (best >= 0) { g.at = best - 1; g.path = null; g.job = null; }
    }
  }
  /* reached one further on? (never backwards, so wandering off does not turn the arrows round) */
  for (let i = Math.min(last, g.at + 12); i > g.at; i--) if (M[i].room <= (r ? r.i : M[i].room) && close(p, M[i])) { g.at = i; break; }
  const goal = Math.min(last, g.at + 1);          /* (the first one you have not been to yet) */
  g.age += dt;
  let off = 1e9;
  if (g.path) { for (let i = Math.max(0, g.n - 4); i < Math.min(g.path.length, g.n + 14); i++) { const q = g.path[i], d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d < off) { off = d; g.n = i; } } }
  if (able && !g.job && (goal !== g.goal || !g.path || (off > 5 && g.age > 1) || g.age > 6)) { g.goal = goal; g.age = 0; g.world.memo.clear(); g.job = Route.search(g.world, { x: p.x, y: p.y, z: p.z }, M[goal]); }
  if (g.job) {
    const t0 = Date.now(); let s;
    do { s = g.job.next(); } while (!s.done && Date.now() - t0 < ms);
    if (s.done) { g.job = null; g.path = s.value && s.value.length > 1 ? s.value : null; g.n = 0; if (!g.path) g.age = -2; }
  }
  const path = g.path;
  if (!path) return { x: M[goal].x, y: M[goal].y, z: M[goal].z, kind: 0, path: null, n: 0 };
  /* a few metres further along than you are */
  let i = g.n, far = 0; while (i < path.length - 1 && far < 6) { far += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y, path[i + 1].z - path[i].z); i++; }
  let kind = 0; for (let k = g.n + 1; k <= i; k++) { const q = path[k]; if (q.kind === Route.CLIMB || q.kind === Route.VINE) { kind = q.kind; break; } if (q.kind === Route.SWIM && q.y < g.way.water(q.x, q.y, q.z) - 1.4) { kind = q.kind; break; } if (q.kind === Route.DROP) kind = q.kind; }
  return { x: path[i].x, y: path[i].y, z: path[i].z, kind, path, n: g.n };
}
const api = { create, update };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DeepWay = api;
})(this);
