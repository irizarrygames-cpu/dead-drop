'use strict';
/* The Deep: drawing the long way down. It is far too big to build all at once, so blocks of cave are carved as you
   get near them, dressed with whatever grows at that depth, and thrown away again once you are well past. */
(function (root) {
root.DeepView = function (K) {
const { ball, tube, tri, corner, part, upload, free, draw, M, size, move, ry, rz, norm, noise, clamp, gear, rockColour, garden } = K;
const CELL = matchMedia('(pointer: coarse)').matches ? 0.66 : 0.5, N = 24, S = N * CELL;
const W1 = [1, 1, 1];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
let way = null, reach_ = 0;
const BOOST = 14;
let was = null, hurry = 0;          /* just put somewhere else: build what is round you before anything */
const chunks = new Map();
let job = null;          /* the one block being carved, a slice at a time */

function* chunk(ci, cj, ck) {
  const i0 = ci * N - 1, j0 = cj * N - 1, k0 = ck * N - 1, n = N + 2, val = new Float32Array(n * n * n), id = (i, j, k) => i + n * (j + n * k);
  const at = (i, j, k) => way.sdf((i + i0) * CELL, (j + j0) * CELL, (k + k0) * CELL), B = 4;
  let neg = false, pos = false;
  for (let c = 0; c < n; c += B) for (let b = 0; b < n; b += B) for (let e = 0; e < n; e += B) {
    const mid = at(e + 1.5, b + 1.5, c + 1.5), far = Math.abs(mid) > 3.3;
    for (let k = c; k < Math.min(c + B, n); k++) for (let j = b; j < Math.min(b + B, n); j++) for (let i = e; i < Math.min(e + B, n); i++) { const v = far ? mid : at(i, j, k); val[id(i, j, k)] = v; if (v < 0) neg = true; else pos = true; }
    yield;
  }
  const out = [], made = { mesh: null };
  if (!neg || !pos) return made;
  const vert = new Map(), cube = new Float64Array(8), zone = garden.zoneFor([(ci + 0.5) * S, (cj + 0.5) * S, (ck + 0.5) * S]);
  yield;
  const vertex = (i, j, k) => {
    const key = id(i, j, k); let v = vert.get(key); if (v !== undefined) return v;
    for (let c = 0; c < 8; c++) cube[c] = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of EDGES) { if ((cube[a] < 0) === (cube[b] < 0)) continue; const t = cube[a] / (cube[a] - cube[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; m++; }
    if (!m) v = null; else {
      const p = [(i + i0 + x / m) * CELL, (j + j0 + y / m) * CELL, (k + k0 + z / m) * CELL], e = 0.16, f = way.sdf;
      const fx = x / m, fy = y / m, fz = z / m, gx = 1 - fx, gy = 1 - fy, gz = 1 - fz, c = cube;
      const no = norm([(c[1] - c[0]) * gy * gz + (c[3] - c[2]) * fy * gz + (c[5] - c[4]) * gy * fz + (c[7] - c[6]) * fy * fz, (c[2] - c[0]) * gx * gz + (c[3] - c[1]) * fx * gz + (c[6] - c[4]) * gx * fz + (c[7] - c[5]) * fx * fz, (c[4] - c[0]) * gx * gy + (c[5] - c[1]) * fx * gy + (c[6] - c[2]) * gx * fy + (c[7] - c[3]) * fx * fy]);
      let ao = 1; for (const [r, w] of [[0.6, 0.3], [1.6, 0.3], [3.6, 0.2]]) ao -= w * clamp(1 - f(p[0] + no[0] * r, p[1] + no[1] * r, p[2] + no[2] * r) / r, 0, 1);
      v = { p, n: no, c: rockColour(p, no, zone.L, zone.r.sky, zone.r.look), l: garden.light(zone, p, no, clamp(ao, 0.22, 1)) };
    }
    vert.set(key, v); return v;
  };
  const quad = (a, b, c, d, flip) => { if (a && b && c && d) for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) corner(out, v.p, v.n, v.c, v.l, 0); };
  for (let k = 1; k < n - 1; k++) for (let j = 1; j < n - 1; j++) { const made0 = vert.size; for (let i = 1; i < n - 1; i++) {
    const a = val[id(i, j, k)] < 0;
    if (a !== (val[id(i + 1, j, k)] < 0)) quad(vertex(i, j - 1, k - 1), vertex(i, j, k - 1), vertex(i, j, k), vertex(i, j - 1, k), !a);
    if (a !== (val[id(i, j + 1, k)] < 0)) quad(vertex(i - 1, j, k - 1), vertex(i - 1, j, k), vertex(i, j, k), vertex(i, j, k - 1), !a);
    if (a !== (val[id(i, j, k + 1)] < 0)) quad(vertex(i - 1, j - 1, k), vertex(i, j - 1, k), vertex(i, j, k), vertex(i - 1, j, k), !a);
  } if (vert.size !== made0) yield; }
  if (out.length) made.mesh = upload(out);
  return made;
}

/* ---------- the loose slabs, the campfires and the gold ---------- */
const SLAB = part(o => {
  const rbox = (x, y, z) => { const qx = Math.abs(x) - 1 + 0.12, qy = Math.abs(y + 0.5) - 0.5 + 0.12, qz = Math.abs(z) - 1 + 0.12; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.12 + (noise(x * 3, y * 4, z * 3) - 0.5) * 0.12; };
  K.sculpt(o, rbox, (x, y, z) => { const crack = Math.abs(noise(x * 2.4, 3, z * 2.4) - 0.5) < 0.045 || Math.abs(noise(x * 3.1 + 7, y * 3, z * 1.3) - 0.5) < 0.03; const c = y > -0.12 ? [0.82, 0.66, 0.46] : [0.62, 0.46, 0.34]; return crack ? c.map(v => v * 0.45) : c; }, [-1.15, -1.1, -1.15], [1.15, 0.1, 1.15], 0.11);
});
const FIRE = part(o => {
  for (let i = 0; i < 10; i++) ball(o, [Math.cos(i * 0.628) * 0.55, 0.08, Math.sin(i * 0.628) * 0.55], [0.17, 0.13, 0.17], [0.55, 0.5, 0.52], W1, 0, 12, 8, 0.35);
  for (let i = 0; i < 5; i++) tube(o, [Math.cos(i * 1.256) * 0.45, 0.07, Math.sin(i * 1.256) * 0.45], [-Math.cos(i * 1.256) * 0.06, 0.4, -Math.sin(i * 1.256) * 0.06], 0.075, 0.05, [0.45, 0.28, 0.14], W1, 0, 9);
  tube(o, [1.1, -0.1, 0.3], [1.1, 1.9, 0.3], 0.06, 0.045, [0.62, 0.45, 0.24], W1, 0, 9);
  tri(o, [1.1, 1.86, 0.3], [2, 1.55, 0.3], [1.1, 1.24, 0.3], [1, 0.8, 0.14], W1, 0.25); tri(o, [1.1, 1.86, 0.3], [1.1, 1.24, 0.3], [2, 1.55, 0.3], [1, 0.8, 0.14], W1, 0.25);
});
const HOARD = part(o => {
  ball(o, [0, -0.2, 0], [1.9, 0.75, 1.9], [0.98, 0.72, 0.14], W1, 0.3, 40, 20, 0.12);          /* the heap under the loose coins */
  for (let i = 0; i < 260; i++) { const a = i * 2.39996, r = Math.sqrt(i / 260) * 2.6, h = Math.max(0, 0.75 - r * 0.28); ball(o, [Math.cos(a) * r, h * ((i * 7) % 10) / 10 + 0.04, Math.sin(a) * r], [0.13, 0.035, 0.13], [1, 0.76 + (i % 5) * 0.04, 0.16], W1, 0.42, 10, 5); }
  for (let i = 0; i < 16; i++) { const a = i * 1.7, r = 0.3 + (i % 5) * 0.34, cols = [[1, 0.3, 0.4], [0.3, 0.9, 0.6], [0.4, 0.7, 1]]; ball(o, [Math.cos(a) * r, 0.62 - r * 0.2, Math.sin(a) * r], [0.09, 0.12, 0.09], cols[i % 3], W1, 0.9, 8, 6); }
});

/* carve what is near, a little each frame, and let go of what is far behind */
function around(p, ms, yaw) {
  if (!way) return 0;
  /* see as far as the cavern you are in is wide */
  const room = way.roomAt(p.x, p.y, p.z), phone = matchMedia('(pointer: coarse)').matches; if (room) reach_ = phone ? clamp(room.rx * 1.2, 32, 44) : clamp(room.rx * 1.65, 46, 68);
  const R = reach_ || (phone ? 36 : 60), want = [], ci = Math.floor(p.x / S), cj = Math.floor(p.y / S), ck = Math.floor(p.z / S), span = Math.ceil(R / S);
  for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) for (let k = ck - span; k <= ck + span; k++) {
    const d = Math.hypot((i + 0.5) * S - p.x, ((j + 0.5) * S - p.y) * 0.9, (k + 0.5) * S - p.z), key = i + ',' + j + ',' + k;
    if (d < R && !chunks.has(key) && !(job && job.key === key)) { /* what you are looking at is carved first; what is behind you can wait */
      const facing = yaw === undefined ? 0 : -((i + 0.5) * S - p.x) * Math.sin(yaw) - ((k + 0.5) * S - p.z) * Math.cos(yaw); want.push([d, i, j, k, key, d * (1.6 - facing / (d || 1) * 0.6)]); }
  }
  want.sort((a, b) => a[5] - b[5]); let near_ = 1e9; for (const w of want) if (w[0] < near_) near_ = w[0];
  /* carry on with the block in hand, unless it is out of sight now, or there is a hole at your feet and it is far off */
  if (job) { const d = Math.hypot(job.at[0] - p.x, (job.at[1] - p.y) * 0.9, job.at[2] - p.z); if (d > R || (d > 30 && near_ < 14)) job = null; }
  /* a missing block close by is worth a longer frame */
  if (ms && ((job && Math.hypot(job.at[0] - p.x, job.at[1] - p.y, job.at[2] - p.z) < 32) || (near_ < 32))) ms = Math.max(ms, BOOST);
  if (was && Math.hypot(p.x - was[0], p.y - was[1], p.z - was[2]) > 12) hurry = 20; was = [p.x, p.y, p.z];
  if (hurry > 0 && ms) { hurry--; ms = Math.max(ms, 60); }
  const t0 = performance.now(); let done = 0;
  do {
    if (!job) { if (done >= want.length) break; const [, i, j, k, key] = want[done++]; job = { key, at: [(i + 0.5) * S, (j + 0.5) * S, (k + 0.5) * S], gen: chunk(i, j, k) }; }
    const s = job.gen.next();
    if (s.done) { s.value.at = job.at; chunks.set(job.key, s.value); job = null; }
  } while (performance.now() - t0 < ms);
  for (const [key, c] of chunks) if (Math.hypot(c.at[0] - p.x, c.at[1] - p.y, c.at[2] - p.z) > R + 18) { if (c.mesh) free(c.mesh); chunks.delete(key); }
  return want.length - done + (job ? 1 : 0);
}
function leave() { for (const c of chunks.values()) if (c.mesh) free(c.mesh); chunks.clear(); job = null; way = null; was = null; hurry = 0; }
function enter(w) { leave(); way = w; }
/* every block you could see, the still things */
function drawRock(VP, eye, seen) {
  const still = K.ident();
  for (const c of chunks.values()) if (c.mesh && seen({ lo: [c.at[0] - S / 2, c.at[1] - S / 2, c.at[2] - S / 2], hi: [c.at[0] + S / 2, c.at[1] + S / 2, c.at[2] + S / 2] }, VP, eye)) draw(c.mesh, still);
}
const near = (a, p, r) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) < r;
function drawThings(p, t) {
  for (const q of way.crumbs) {
    if (!near(q, p, 40)) continue;
    const gone = q.gone > 0; if (gone && q.gone < 5.6) continue;
    const fall = gone ? 7 - q.gone : 0, shake = !gone && q.t > 0 ? Math.sin(t * 46) * 0.025 * Math.min(1, q.t) : 0;
    draw(SLAB, M(move(q.x + shake, q.y - fall * fall * 7, q.z + shake), ry(-Math.atan2(q.s, q.c)), rz(fall * 0.6), size(q.a, 0.45, q.o)));
  }
  for (const f of way.fires) if (near(f, p, 45)) { draw(FIRE, move(f.x, f.y, f.z)); draw(gear.MESH.flame, M(move(f.x, f.y + 0.55, f.z), size(1.8 + Math.sin(t * 19) * 0.3, 2 + Math.sin(t * 13 + 1) * 0.6, 1.8))); }
  if (near(way.goal, p, 60)) draw(HOARD, move(way.goal.x, way.goal.y, way.goal.z));
}
/* the closest glowing things, for the shader to light the rock with */
function glows(p, t) {
  const all = [];
  if (!way) return all;
  for (const f of way.fires) all.push({ d: Math.hypot(f.x - p[0], f.y - p[1], f.z - p[2]) - 18, p: [f.x, f.y + 1, f.z, 13], c: [1.1 + Math.sin(t * 17) * 0.1, 0.6, 0.24] });
  all.push({ d: Math.hypot(way.goal.x - p[0], way.goal.y - p[1], way.goal.z - p[2]) - 30, p: [way.goal.x, way.goal.y + 2.5, way.goal.z, 22], c: [1.2, 0.9, 0.35] });
  return all.sort((a, b) => a.d - b.d).slice(0, 6);
}
return { enter, leave, around, drawRock, drawThings, glows, get count() { return chunks.size; } };
};
})(this);
