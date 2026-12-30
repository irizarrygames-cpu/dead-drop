'use strict';
/* The Deep: drawing the long way down. It is far too big to build all at once, so blocks of cave are carved as you
   get near them, dressed with whatever grows at that depth, and thrown away again once you are well past. */
(function (root) {
root.DeepView = function (K) {
const { ball, tube, tri, corner, part, upload, free, draw, M, size, move, ry, rz, norm, noise, hash, clamp, mix, smooth, gear } = K;
const CELL = matchMedia('(pointer: coarse)').matches ? 0.62 : 0.46, N = 24, S = N * CELL;
const W1 = [1, 1, 1];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
let way = null;
const chunks = new Map();

/* the colours change as you go down, so you can see how far you have come: [rock, rock band, what grows] */
const ZONES = [
  [[0.93, 0.6, 0.32], [0.82, 0.4, 0.3], [0.36, 0.62, 0.2]],          /* sunny sandstone */
  [[0.76, 0.33, 0.4], [0.55, 0.28, 0.48], [0.24, 0.55, 0.32]],          /* red and plum */
  [[0.25, 0.5, 0.55], [0.18, 0.34, 0.52], [0.2, 0.75, 0.6]],          /* wet teal */
  [[0.4, 0.3, 0.6], [0.24, 0.2, 0.44], [0.75, 0.45, 0.95]],          /* violet dark */
  [[0.34, 0.25, 0.28], [0.62, 0.3, 0.16], [1, 0.62, 0.2]]          /* black rock and embers */
];
const zoneAt = y => { const d = clamp((way.TOP - y) / (way.TOP - way.BOTTOM), 0, 0.999) * (ZONES.length - 1), i = Math.floor(d), k = smooth((d - i - 0.6) / 0.4); return ZONES[i].map((c, n) => c.map((v, j) => mix(v, ZONES[Math.min(ZONES.length - 1, i + 1)][n][j], k))); };
/* daylight from the mouth fades away as you go */
const day = y => 0.52 + 0.48 * smooth((y - (way.TOP - 70)) / 70);
function rockColour(p, n) {
  const Z = zoneAt(p[1]), band = noise(p[0] * 0.08, p[1] * 0.85 + noise(p[0] * 0.2, 0, p[2] * 0.2) * 1.5, p[2] * 0.08);
  let c = Z[0].map((v, i) => mix(v, Z[1][i], smooth((band - 0.4) / 0.2)));
  if (n[1] > 0.7) { const m = noise(p[0] * 0.55, p[1] * 0.55, p[2] * 0.55), g = smooth((m - 0.45) / 0.2); c = c.map((v, i) => mix(Math.min(1, v * 1.22 + 0.06), Z[2][i], g)); }
  return c;
}
function chunk(ci, cj, ck) {
  const i0 = ci * N - 1, j0 = cj * N - 1, k0 = ck * N - 1, n = N + 2, val = new Float32Array(n * n * n), id = (i, j, k) => i + n * (j + n * k);
  const at = (i, j, k) => way.sdf((i + i0) * CELL, (j + j0) * CELL, (k + k0) * CELL), B = 4;
  let neg = false, pos = false;
  for (let c = 0; c < n; c += B) for (let b = 0; b < n; b += B) for (let e = 0; e < n; e += B) {
    const mid = at(e + 1.5, b + 1.5, c + 1.5), far = Math.abs(mid) > 3.3;
    for (let k = c; k < Math.min(c + B, n); k++) for (let j = b; j < Math.min(b + B, n); j++) for (let i = e; i < Math.min(e + B, n); i++) { const v = far ? mid : at(i, j, k); val[id(i, j, k)] = v; if (v < 0) neg = true; else pos = true; }
  }
  const out = [], made = { mesh: null, glows: [] };
  if (!neg || !pos) return made;
  const vert = new Map(), cube = new Float64Array(8), tops = [], roofs = [];
  const vertex = (i, j, k) => {
    const key = id(i, j, k); let v = vert.get(key); if (v !== undefined) return v;
    for (let c = 0; c < 8; c++) cube[c] = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of EDGES) { if ((cube[a] < 0) === (cube[b] < 0)) continue; const t = cube[a] / (cube[a] - cube[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; m++; }
    if (!m) v = null; else {
      const p = [(i + i0 + x / m) * CELL, (j + j0 + y / m) * CELL, (k + k0 + z / m) * CELL], e = 0.16, f = way.sdf;
      const no = norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
      let ao = 1; for (const [r, w] of [[0.6, 0.3], [1.6, 0.3], [3.6, 0.2]]) ao -= w * clamp(1 - f(p[0] + no[0] * r, p[1] + no[1] * r, p[2] + no[2] * r) / r, 0, 1);
      const up = no[1] * 0.5 + 0.5, k_ = clamp(ao, 0.25, 1) * day(p[1]);
      v = { p, n: no, c: rockColour(p, no), l: [(0.62 + up * 0.5) * k_, (0.56 + up * 0.5) * k_, (0.66 + up * 0.44) * k_] };
      /* remember a few flat tops and overhangs to dress */
      const h = hash(Math.round(p[0] * 3), Math.round(p[1] * 3), Math.round(p[2] * 3));
      if (no[1] > 0.86 && h < 0.07) tops.push([v, h / 0.07]); else if (no[1] < -0.75 && h < 0.02) roofs.push([v, h / 0.02]);
    }
    vert.set(key, v); return v;
  };
  const quad = (a, b, c, d, flip) => { if (a && b && c && d) for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) corner(out, v.p, v.n, v.c, v.l, 0); };
  for (let k = 1; k < n - 1; k++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const a = val[id(i, j, k)] < 0;
    if (a !== (val[id(i + 1, j, k)] < 0)) quad(vertex(i, j - 1, k - 1), vertex(i, j, k - 1), vertex(i, j, k), vertex(i, j - 1, k), !a);
    if (a !== (val[id(i, j + 1, k)] < 0)) quad(vertex(i - 1, j, k - 1), vertex(i - 1, j, k), vertex(i, j, k), vertex(i, j, k - 1), !a);
    if (a !== (val[id(i, j, k + 1)] < 0)) quad(vertex(i - 1, j - 1, k), vertex(i, j - 1, k), vertex(i, j, k), vertex(i - 1, j, k), !a);
  }
  /* grass, stones and glowing things on the flats; spikes under the overhangs */
  for (const [v, h] of tops) {
    const [x, y, z] = v.p, Z = zoneAt(y), pick = (h * 977) % 1, L = v.l;
    if (pick < 0.58) { for (let b = 0; b < 6; b++) { const a = b * 1.7 + h * 9, len = 0.2 + ((h * 31 + b * 0.37) % 1) * 0.34, bx = x + Math.cos(a) * 0.12, bz = z + Math.sin(a) * 0.12, tip = [bx + Math.cos(a) * len * 0.35, y + len, bz + Math.sin(a) * len * 0.35], s = [Math.sin(a) * 0.028, 0, -Math.cos(a) * 0.028], col = Z[2].map(c => Math.min(1, c * 1.15)); tri(out, [bx - s[0], y - 0.04, bz - s[2]], [bx + s[0], y - 0.04, bz + s[2]], tip, col, L); tri(out, [bx + s[0], y - 0.04, bz + s[2]], [bx - s[0], y - 0.04, bz - s[2]], tip, col, L); } }
    else if (pick < 0.82) { const r = 0.035 + pick * 0.06; ball(out, [x, y + r * 0.3, z], [r, r * 0.66, r * 1.2], v.c.map(c => c * 0.62), L, 0, 10, 7, 0.4); }
    else if (pick < 0.93) { const col = y > way.TOP - 90 ? [1, 0.6, 0.22] : [0.3, 0.92, 0.82]; for (let m = 0; m < 3; m++) { const a = m * 2.4, d = m ? 0.2 : 0, ht = 0.14 + (m ? 0.05 : 0.18), mx = x + Math.cos(a) * d, mz = z + Math.sin(a) * d; tube(out, [mx, y - 0.04, mz], [mx, y + ht, mz], 0.028, 0.022, [0.95, 0.9, 0.78], L, 0.2, 7); ball(out, [mx, y + ht, mz], [ht * 0.55, ht * 0.3, ht * 0.55], col, W1, 0.72, 14, 8); } made.glows.push({ p: [x, y + 0.6, z, 5], c: col.map(c => c * 0.55) }); }
    else { const col = pick < 0.965 ? [0.45, 0.9, 1] : [0.85, 0.5, 1]; for (let m = 0; m < 4; m++) { const a = m * 1.9, d = m ? 0.22 : 0, len = m ? 0.3 + d : 0.8, bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d; tube(out, [bx, y - 0.1, bz], [bx + Math.cos(a) * d, y + len, bz + Math.sin(a) * d], m ? 0.07 : 0.14, 0.012, col, W1, 0.8, 6); } made.glows.push({ p: [x, y + 0.9, z, 6.5], c: col.map(c => c * 0.6) }); }
  }
  for (const [v, h] of roofs) { const [x, y, z] = v.p, len = 0.4 + h * 1.6; tube(out, [x, y + 0.2, z], [x, y - len, z], 0.12 + h * 0.14, 0.012, v.c.map(c => c * 0.9), v.l, 0, 9); }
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
  for (let i = 0; i < 260; i++) { const a = i * 2.39996, r = Math.sqrt(i / 260) * 2.6, h = Math.max(0, 0.75 - r * 0.28); ball(o, [Math.cos(a) * r, h * ((i * 7) % 10) / 10 + 0.04, Math.sin(a) * r], [0.13, 0.035, 0.13], [1, 0.76 + (i % 5) * 0.04, 0.16], W1, 0.42, 10, 5); }
  for (let i = 0; i < 16; i++) { const a = i * 1.7, r = 0.3 + (i % 5) * 0.34, cols = [[1, 0.3, 0.4], [0.3, 0.9, 0.6], [0.4, 0.7, 1]]; ball(o, [Math.cos(a) * r, 0.62 - r * 0.2, Math.sin(a) * r], [0.09, 0.12, 0.09], cols[i % 3], W1, 0.9, 8, 6); }
});

/* carve what is near, a little each frame, and let go of what is far behind */
function around(p, ms) {
  if (!way) return 0;
  const R = 34, want = [], ci = Math.floor(p.x / S), cj = Math.floor(p.y / S), ck = Math.floor(p.z / S), span = Math.ceil(R / S);
  for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) for (let k = ck - span; k <= ck + span; k++) {
    const d = Math.hypot((i + 0.5) * S - p.x, ((j + 0.5) * S - p.y) * 0.9, (k + 0.5) * S - p.z), key = i + ',' + j + ',' + k;
    if (d < R && !chunks.has(key)) want.push([d, i, j, k, key]);
  }
  want.sort((a, b) => a[0] - b[0]);
  const t0 = performance.now(); let done = 0;
  while (done < want.length && (done === 0 || performance.now() - t0 < ms)) { const [, i, j, k, key] = want[done++]; const c = chunk(i, j, k); c.at = [(i + 0.5) * S, (j + 0.5) * S, (k + 0.5) * S]; chunks.set(key, c); }
  for (const [key, c] of chunks) if (Math.hypot(c.at[0] - p.x, c.at[1] - p.y, c.at[2] - p.z) > R + 18) { if (c.mesh) free(c.mesh); chunks.delete(key); }
  return want.length - done;
}
function leave() { for (const c of chunks.values()) if (c.mesh) free(c.mesh); chunks.clear(); way = null; }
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
  for (const c of chunks.values()) for (const g of c.glows) all.push({ d: Math.hypot(g.p[0] - p[0], g.p[1] - p[1], g.p[2] - p[2]), p: g.p, c: g.c });
  for (const f of way.fires) all.push({ d: Math.hypot(f.x - p[0], f.y - p[1], f.z - p[2]) - 18, p: [f.x, f.y + 1, f.z, 13], c: [1.1 + Math.sin(t * 17) * 0.1, 0.6, 0.24] });
  all.push({ d: Math.hypot(way.goal.x - p[0], way.goal.y - p[1], way.goal.z - p[2]) - 30, p: [way.goal.x, way.goal.y + 2.5, way.goal.z, 22], c: [1.2, 0.9, 0.35] });
  return all.sort((a, b) => a.d - b.d).slice(0, 6);
}
/* what colour the far distance fades to, down here */
const haze = y => { const Z = zoneAt(y), k = day(y); return [Z[1][0] * 0.42 * k, Z[1][1] * 0.42 * k, Z[1][2] * 0.5 * k]; };
return { enter, leave, around, drawRock, drawThings, glows, haze, day: y => (way ? day(y) : 1), get count() { return chunks.size; } };
};
})(this);
