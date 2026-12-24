/* The chimps and the gorilla from Banana Bandits: the very same shapes. */
window.Apes = (() => {
'use strict';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function Shape() { this.v = []; }
Shape.prototype.tri = function (a, b, c, col, k, mid) {
  let n = norm(cross(sub(b, a), sub(c, a)));
  if (mid) { const out = sub(times(add(add(a, b), c), 1 / 3), mid); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = times(n, -1); }
  for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], k || 0);
};
Shape.prototype.blade = function (a, b, tip, col) { for (const [p, w, k] of [[a, 0, 0.8], [b, 0, 0.8], [tip, 1, 1.35]]) this.v.push(p[0], p[1], p[2], 0, w, 0, col[0] * k, col[1] * k, col[2] * k, 6); };
Shape.prototype.quad = function (a, b, c, d, col, k, mid) { this.tri(a, b, c, col, k, mid); this.tri(a, c, d, col, k, mid); };
Shape.prototype.blob = function (c, r, col, k, seg, rows, lump, rand) {
  seg = seg || 8; rows = rows || 5; const g = [];
  for (let i = 0; i <= rows; i++) { g.push([]); const v = i / rows * Math.PI; for (let j = 0; j < seg; j++) { const u = (j + (i % 2) * 0.5) / seg * 6.283, m = lump && i && i < rows ? 1 - lump + rand() * lump * 2 : 1; g[i].push([c[0] + Math.sin(v) * Math.cos(u) * r[0] * m, c[1] - Math.cos(v) * r[1] * m, c[2] + Math.sin(v) * Math.sin(u) * r[2] * m]); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = g[i][j], b = g[i][(j + 1) % seg], d = g[i + 1][j], e = g[i + 1][(j + 1) % seg]; if (i) this.tri(a, b, e, col, k, c); if (i < rows - 1) this.tri(a, e, d, col, k, c); else this.tri(a, b, d, col, k, c); }
  return this;
};
/* a tapered limb from a to b, with rounded-off ends */
Shape.prototype.limb = function (a, b, r0, r1, col, k, sides) {
  sides = sides || 7; const d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), t = cross(d, s), mid = times(add(a, b), 0.5);
  const ring = (p, r) => Array.from({ length: sides }, (_, i) => { const q = i / sides * 6.283; return add(p, add(times(s, Math.cos(q) * r), times(t, Math.sin(q) * r))); });
  const rings = [ring(add(a, times(d, -r0 * 0.5)), r0 * 0.55), ring(a, r0), ring(b, r1), ring(add(b, times(d, r1 * 0.5)), r1 * 0.55)];
  for (let n = 0; n < 3; n++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.quad(rings[n][i], rings[n][j], rings[n + 1][j], rings[n + 1][i], col, k, mid); }
  return this;
};
Shape.prototype.box = function (c, s, col, k) {
  const p = i => [c[0] + (i & 1 ? s[0] : -s[0]) / 2, c[1] + (i & 2 ? s[1] : -s[1]) / 2, c[2] + (i & 4 ? s[2] : -s[2]) / 2];
  for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) this.quad(p(f[0]), p(f[1]), p(f[2]), p(f[3]), col, k, c);
  return this;
};

const part = build => { const s = new Shape(); build(s); return s; };
const FUR = [0.34, 0.17, 0.055], FURD = [0.24, 0.115, 0.04], TAN = [0.77, 0.52, 0.22], TAND = [0.55, 0.34, 0.14], PANT = [0.11, 0.12, 0.19], BLACK = [0.015, 0.015, 0.02], WHITE = [0.9, 0.93, 0.95];
function headShape(s, shades, bare) {
    s.blob([0, 0.17, 0.03], [0.29, 0.3, 0.27], FUR, 0, 8, 6);
    s.blob([0, 0.39, 0.06], [0.17, 0.14, 0.18], FUR, 0, 7, 4);
    for (const x of [-1, 1]) { s.blob([x * 0.11, 0.27, -0.19], [0.13, 0.085, 0.09], TAN, 0, 7, 4); s.blob([x * 0.31, 0.17, 0.02], [0.075, 0.13, 0.1], TAN, 0, 7, 4); s.blob([x * 0.34, 0.17, -0.005], [0.045, 0.075, 0.06], TAND, 0, 6, 4); }
    s.blob([0, 0.13, -0.19], [0.2, 0.15, 0.1], TAN, 0, 8, 4);
    s.blob([0, -0.02, -0.22], [0.25, 0.19, 0.2], TAN, 0, 9, 5);              /* muzzle */
    s.blob([0, 0.09, -0.38], [0.09, 0.055, 0.05], TAN, 0, 6, 3);
    for (const x of [-1, 1]) s.box([x * 0.04, 0.085, -0.43], [0.028, 0.025, 0.02], BLACK, 4);
    s.box([0, -0.06, -0.417], [0.2, 0.022, 0.02], TAND); for (const x of [-1, 1]) s.box([x * 0.12, -0.035, -0.395], [0.06, 0.022, 0.02], TAND);
  if (bare) { for (const x of [-1, 1]) { s.box([x * 0.11, 0.21, -0.29], [0.085, 0.06, 0.02], WHITE, 4); s.box([x * 0.1, 0.205, -0.303], [0.04, 0.045, 0.01], BLACK, 4); } return; }
  if (!shades) {          /* heavy brows and little red eyes */
    for (const x of [-1, 1]) { s.box([x * 0.12, 0.2, -0.3], [0.09, 0.05, 0.03], [0.9, 0.16, 0.05], 4); s.box([x * 0.12, 0.2, -0.318], [0.03, 0.035, 0.008], BLACK, 4); s.limb([x * 0.02, 0.245, -0.31], [x * 0.24, 0.32, -0.26], 0.05, 0.035, FURD); }
    return;
  }
    for (const x of [-1, 1]) {                                               /* sunglasses */
      s.box([x * 0.13, 0.205, -0.315], [0.205, 0.115, 0.05], BLACK, 4); s.box([x * 0.13, 0.2, -0.343], [0.175, 0.085, 0.012], [0.05, 0.06, 0.09], 4);
      s.box([x * 0.17 - 0.012, 0.225, -0.352], [0.035, 0.028, 0.006], WHITE, 4); s.box([x * 0.135 - 0.012, 0.203, -0.352], [0.018, 0.018, 0.006], [0.5, 0.6, 0.7], 4);
      s.box([x * 0.27, 0.24, -0.17], [0.035, 0.035, 0.3], BLACK, 4);
    }
    s.box([0, 0.245, -0.318], [0.07, 0.03, 0.035], BLACK, 4); s.box([0, 0.27, -0.31], [0.47, 0.03, 0.05], BLACK, 4);
}
const MONKEY = {
  torso: part(s => { s.blob([0, 0.18, 0.04], [0.31, 0.32, 0.25], FUR, 0, 8, 5); s.blob([0, 0.13, -0.17], [0.22, 0.2, 0.11], TAN, 0, 8, 4); }),          /* belly */
  chest: part(s => { s.blob([0, 0.5, 0.02], [0.52, 0.4, 0.36], FUR, 0, 8, 5); s.blob([0, 0.4, -0.23], [0.33, 0.29, 0.14], TAN, 0, 8, 5); }),          /* shoulders, back and chest */
  hips: part(s => { s.blob([0, 0, 0.02], [0.33, 0.22, 0.26], PANT, 0, 8, 5); s.box([0, 0.13, -0.02], [0.52, 0.07, 0.44], [0.07, 0.07, 0.12]); }),
  head: part(s => headShape(s, true)),
  angry: part(s => headShape(s, false)),
  bare: part(s => headShape(s, false, true)),
  specs: part(s => { for (const x of [-1, 1]) { s.box([x * 0.13, 0.205, -0.315], [0.205, 0.115, 0.05], BLACK, 4); s.box([x * 0.13, 0.2, -0.343], [0.175, 0.085, 0.012], [0.05, 0.06, 0.09], 4); s.box([x * 0.17 - 0.012, 0.225, -0.352], [0.035, 0.028, 0.006], WHITE, 4); s.box([x * 0.27, 0.24, -0.17], [0.035, 0.035, 0.3], BLACK, 4); } s.box([0, 0.245, -0.318], [0.07, 0.03, 0.035], BLACK, 4); s.box([0, 0.27, -0.31], [0.47, 0.03, 0.05], BLACK, 4); }),
  upper: part(s => { s.blob([0, -0.02, 0], [0.2, 0.2, 0.2], FUR, 0, 8, 4); s.limb([0, -0.04, 0], [0, -0.42, 0], 0.17, 0.125, FUR); }),
  fore: part(s => { s.limb([0, 0, 0], [0, -0.33, 0], 0.125, 0.17, FUR); s.limb([0, -0.28, 0], [0, -0.36, 0], 0.17, 0.155, FURD); }),
  hand: part(s => {          /* the fist, hinged at the wrist */
    s.blob([0, -0.11, -0.02], [0.2, 0.17, 0.19], TAN, 0, 8, 4);
    for (let i = 0; i < 4; i++) s.box([-0.12 + i * 0.08, -0.17, -0.15], [0.066, 0.17, 0.13], i % 2 ? TAN : [0.7, 0.46, 0.19]);
    s.limb([0.16, -0.05, -0.06], [0.17, -0.16, -0.16], 0.055, 0.045, TAN, 0, 5);
  }),
  thigh: part(s => s.limb([0, 0.02, 0], [0, -0.22, 0], 0.17, 0.13, PANT)),
  shin: part(s => s.limb([0, 0, 0], [0, -0.2, 0], 0.13, 0.11, PANT)),
  foot: part(s => { s.blob([0, -0.07, -0.08], [0.15, 0.09, 0.22], TAN, 0, 8, 4); for (let i = -1; i <= 1; i++) s.box([i * 0.085, -0.1, -0.27], [0.075, 0.09, 0.14], TAN); })
};

/* every shape as position, normal, colour: corners that share a spot share a normal, so they look soft and round.
   swap: [[old colour, new colour], ...] */
function list(shape, swap) {
  const v = shape.v, sums = new Map(), key = i => v[i].toFixed(3) + ',' + v[i + 1].toFixed(3) + ',' + v[i + 2].toFixed(3) + ',' + v[i + 6].toFixed(2);
  for (let i = 0; i < v.length; i += 10) { const k = key(i), n = sums.get(k) || [0, 0, 0]; n[0] += v[i + 3]; n[1] += v[i + 4]; n[2] += v[i + 5]; sums.set(k, n); }
  const out = [];
  for (let i = 0; i < v.length; i += 10) {
    let col = [v[i + 6], v[i + 7], v[i + 8]]; for (const [from, to] of swap) if (Math.abs(col[0] - from[0]) + Math.abs(col[1] - from[1]) + Math.abs(col[2] - from[2]) < 0.012) col = to;
    let n = norm(sums.get(key(i))); if (n[0] * v[i + 3] + n[1] * v[i + 4] + n[2] * v[i + 5] < 0.35) n = [v[i + 3], v[i + 4], v[i + 5]];          /* a true edge stays sharp */
    out.push(v[i], v[i + 1], v[i + 2], n[0], n[1], n[2], ...col.map(c => Math.pow(c, 1.9)));
  }
  return out;
}
/* one ape's worth of parts, in its own colours */
function make(fur, skin, pants) {
  const swap = [[FUR, fur], [FURD, fur.map(c => c * 0.72)], [TAN, skin], [TAND, skin.map(c => c * 0.7)], [PANT, pants]], out = {};
  for (const k in MONKEY) out[k] = list(MONKEY[k], swap);
  return out;
}
return { make };
})();
