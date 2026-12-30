'use strict';
/* The Deep: finding the actual way down through today's rock, using only things a player can do: walk, hop up a metre,
   drop (no further than hurts, unless into water), swim any way under water, slide down a vine, climb a face.
   The guide walks what this finds, and the tests use it to prove every cave can be finished.
   It works a little at a time so the game never stops to think. */
(function (root) {
const C = 0.8, H = 0.5;
/* kinds of step */
const WALK = 0, DROP = 1, SWIM = 2, VINE = 3, CLIMB = 4;

function world(way) {
  const air = (x, y, z) => way.sdf(x, y, z) > 0.25;
  const under = (x, y, z) => way.water(x, y, z) > y + 1.0 && way.sdf(x, y + 0.45, z) > 0.25 && way.sdf(x, y + 1.05, z) > 0.25;
  /* a place to be: air at your feet and head, with rock just below or water there */
  const stand = (x, y, z) => { if (way.deadly && way.deadly(x, y + 0.1, z)) return false; if (under(x, y, z)) return true; if (!air(x, y + 0.45, z) || !air(x, y + 1.25, z)) return false; if (way.sdf(x, y - 0.45, z) < 0.2) return true; const L = way.water(x, y, z); return L > -999 && Math.abs(y + 1.18 - L) < 0.6; };
  return { way, air, under, stand, memo: new Map() };
}
/* every step you could take from a spot: [i, j, k, kind] */
function steps(W, i, j, k) {
  const { way, air, under, stand } = W, x = i * C, y = j * H, z = k * C, out = [];
  for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const nx = (i + di) * C, nz = (k + dk) * C;
    let top = null; for (let dj = 2; dj >= 0; dj--) if (air(nx, y + dj * H + 0.5, nz) && air((x + nx) / 2, y + dj * H + 0.9, (z + nz) / 2)) { top = j + dj; break; }
    if (top === null) continue;
    for (let nj = top; nj > j - 60; nj--) { if (stand(nx, nj * H, nz)) { if (nj > j - 15 || way.water(nx, nj * H, nz) > nj * H + 0.9) out.push([i + di, nj, k + dk, nj < j - 3 ? DROP : under(nx, nj * H, nz) ? SWIM : WALK]); break; } if (way.sdf(nx, nj * H + 0.4, nz) <= 0.1) break; }
  }
  if (way.water(x, y, z) > y + 0.8) for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (under((i + di) * C, (j + dj) * H, (k + dk) * C)) out.push([i + di, j + dj, k + dk, SWIM]);
  for (const q of way.ropes) {
    if (Math.hypot(x - q.x, z - q.z) > 4 || y > q.y + 0.5 || y < q.y - q.len - 1.5) continue; if ([0.25, 0.5, 0.75, 1].some(t => way.sdf(x + (q.x - x) * t, y + 1, z + (q.z - z) * t) < 0)) continue;
    const qi = Math.round(q.x / C), qk = Math.round(q.z / C); for (let nj = Math.round((q.y - q.len) / H) + 1; nj > (q.y - q.len - 7.5) / H; nj--) if (stand(qi * C, nj * H, qk * C)) { out.push([qi, nj, qk, VINE]); break; }
  }
  for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let up = 3; up <= 12; up++) {
    if (up === 3 && way.sdf((i + di) * C, y + 0.9, (k + dk) * C) > 0.1) break;          /* no face there, nothing to climb */
    if (!air(x, y + up * H + 0.6, z)) break;
    if (stand((i + di) * C, (j + up) * H, (k + dk) * C)) out.push([i + di, j + up, k + dk, CLIMB]);
  }
  return out;
}
/* the nearest place to be to a spot */
function snap(W, p) {
  const i0 = Math.round(p.x / C), j0 = Math.round(p.y / H), k0 = Math.round(p.z / C);
  for (let ring = 0; ring <= 5; ring++) for (let di = -ring; di <= ring; di++) for (let dk = -ring; dk <= ring; dk++) {
    if (Math.max(Math.abs(di), Math.abs(dk)) !== ring) continue;
    for (let dj = 3; dj >= -9; dj--) if (W.stand((i0 + di) * C, (j0 + dj) * H, (k0 + dk) * C)) return [i0 + di, j0 + dj, k0 + dk];
  }
  return null;
}
/* the way from one spot to (near) another. Yields every so often; finally returns [{x,y,z,kind}] or null */
function* search(W, from, to, limit) {
  const start = snap(W, from); if (!start) return null;
  const near = to.near || 2.6, key = (i, j, k) => i + ',' + j + ',' + k;
  const heap = [], push = node => { heap.push(node); let n = heap.length - 1; while (n > 0) { const m = (n - 1) >> 1; if (heap[m].f <= node.f) break; heap[n] = heap[m]; n = m; } heap[n] = node; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let n = 0; for (;;) { let m = n * 2 + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1].f < heap[m].f) m++; if (heap[m].f >= last.f) break; heap[n] = heap[m]; n = m; } heap[n] = last; } return top; };
  const far = (i, j, k) => Math.hypot(i * C - to.x, j * H - to.y, k * C - to.z);
  const best = new Map([[key(...start), 0]]); push({ i: start[0], j: start[1], k: start[2], g: 0, f: far(...start) * 1.6, kind: WALK, back: null });
  let count = 0;
  while (heap.length && count < (limit || 60000)) {
    const a = pop(); if (a.g > best.get(key(a.i, a.j, a.k))) continue;
    count++;
    if (far(a.i, a.j, a.k) < near) { const path = []; for (let n = a; n; n = n.back) path.push({ x: n.i * C, y: n.j * H, z: n.k * C, kind: n.kind }); return path.reverse(); }
    const id = key(a.i, a.j, a.k); let list = W.memo.get(id); if (!list) W.memo.set(id, list = steps(W, a.i, a.j, a.k));
    for (const [i, j, k, kind] of list) {
      const d = Math.hypot((i - a.i) * C, (j - a.j) * H, (k - a.k) * C), g = a.g + d * (kind === CLIMB ? 2.5 : kind === SWIM ? 1.15 : kind === DROP ? 1.3 : 1), q = key(i, j, k);
      if (best.has(q) && best.get(q) <= g) continue;
      best.set(q, g); push({ i, j, k, g, f: g + far(i, j, k) * 1.6, kind, back: a });
    }
    if (count % 60 === 0) yield;
  }
  return null;
}

const Route = { world, search, snap, WALK, DROP, SWIM, VINE, CLIMB };
if (typeof module !== 'undefined' && module.exports) module.exports = Route; else root.DeepRoute = Route;
})(this);
