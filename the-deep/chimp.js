'use strict';
/* The Deep: the explorers are the chimps from Banana Bandits (our other game): the same brown fur, tan face and fists,
   black shades, dark trousers, flat facets and black ink round the edges, only drawn crisp instead of pixelated */
(function (root) {
root.DeepChimp = function (K) {
const { part, draw, norm, cross, sub, corner } = K;
const BLACK = [0.015, 0.015, 0.02], WHITE = [0.9, 0.93, 0.95], ONE = [1, 1, 1], INK = [0.035, 0.02, 0.05];
/* fur, skin, trousers. 0 is you, 1 the guide and your buddy */
const COATS = [[[0.34, 0.17, 0.055], [0.77, 0.52, 0.22], [0.11, 0.12, 0.19]], [[0.78, 0.47, 0.04], [0.92, 0.72, 0.42], [0.12, 0.27, 0.2]], [[0.11, 0.1, 0.13], [0.42, 0.38, 0.4], [0.4, 0.1, 0.1]], [[0.82, 0.84, 0.9], [0.86, 0.62, 0.54], [0.12, 0.2, 0.42]], [[0.52, 0.09, 0.045], [0.86, 0.6, 0.38], [0.24, 0.14, 0.34]]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], times = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => Math.hypot(a[0], a[1], a[2]);
/* the same building blocks Banana Bandits is made of */
function Shape() { this.t = []; }
Shape.prototype.tri = function (a, b, c, col, glow, mid) {
  let n = norm(cross(sub(b, a), sub(c, a)));
  if (mid) { const out = sub(times(add(add(a, b), c), 1 / 3), mid); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { n = times(n, -1); const s = b; b = c; c = s; } }
  this.t.push({ p: [a, b, c], n, col, glow: glow || 0 });
};
Shape.prototype.quad = function (a, b, c, d, col, glow, mid) { this.tri(a, b, c, col, glow, mid); this.tri(a, c, d, col, glow, mid); };
Shape.prototype.blob = function (c, r, col, seg, rows) {
  seg = Math.round((seg || 8) * 1.5); rows = Math.round((rows || 5) * 1.5); const g = [];
  for (let i = 0; i <= rows; i++) { g.push([]); const v = i / rows * Math.PI; for (let j = 0; j < seg; j++) { const u = (j + (i % 2) * 0.5) / seg * 6.283; g[i].push([c[0] + Math.sin(v) * Math.cos(u) * r[0], c[1] - Math.cos(v) * r[1], c[2] + Math.sin(v) * Math.sin(u) * r[2]]); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = g[i][j], b = g[i][(j + 1) % seg], d = g[i + 1][j], e = g[i + 1][(j + 1) % seg]; if (i) this.tri(a, b, e, col, 0, c); if (i < rows - 1) this.tri(a, e, d, col, 0, c); else this.tri(a, b, d, col, 0, c); }
};
Shape.prototype.limb = function (a, b, r0, r1, col, sides) {
  sides = Math.round((sides || 7) * 1.6); const d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), t = cross(d, s), mid = times(add(a, b), 0.5);
  const ring = (p, r) => Array.from({ length: sides }, (_, i) => { const q = i / sides * 6.283; return add(p, add(times(s, Math.cos(q) * r), times(t, Math.sin(q) * r))); });
  const rings = [ring(add(a, times(d, -r0 * 0.5)), r0 * 0.55), ring(a, r0), ring(b, r1), ring(add(b, times(d, r1 * 0.5)), r1 * 0.55)];
  for (let n = 0; n < 3; n++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.quad(rings[n][i], rings[n][j], rings[n + 1][j], rings[n + 1][i], col, 0, mid); }
};
Shape.prototype.box = function (c, s, col, glow) {
  const bevel = Math.min(s[0], s[1], s[2]) * 0.28, at = (i, open) => [0, 1, 2].map(n => c[n] + (i >> n & 1 ? 1 : -1) * (s[n] / 2 - (n === open ? 0 : bevel)));
  for (let n = 0; n < 3; n++) { const u = (n + 1) % 3, v = (n + 2) % 3; for (const side of [0, 1]) { const b = side << n; this.quad(at(b, n), at(b | 1 << u, n), at(b | 1 << u | 1 << v, n), at(b | 1 << v, n), col, glow, c); }
    for (const [j, l] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const b = j << u | l << v, e = b | 1 << n; this.quad(at(b, u), at(e, u), at(e, v), at(b, v), col, glow, c); } }
  for (let i = 0; i < 8; i++) this.tri(at(i, 0), at(i, 1), at(i, 2), col, glow, c);
};
/* a piece: the shape itself, and the same shape a little fatter and inside out, which shows only as a black edge */
function piece(build, edge) {
  const s = new Shape(); build(s); const key = p => p.map(v => Math.round(v * 400)).join(), push = new Map();
  for (const t of s.t) for (const p of t.p) { const k = key(p), n = push.get(k) || [0, 0, 0]; push.set(k, add(n, t.n)); }
  return { body: part(o => { for (const t of s.t) for (const p of t.p) corner(o, p, t.n, t.col, ONE, t.glow ? t.glow : -8); }),
    ink: part(o => { for (const t of s.t) { if (t.glow) continue; for (const i of [0, 2, 1]) { const p = t.p[i], n = norm(push.get(key(p))); corner(o, add(p, times(n, edge || 0.017)), times(n, -1), INK, ONE, 1); } } }) };
}
function coat([FUR, TAN, PANT]) {
  const FURD = times(FUR, 0.7), TAND = times(TAN, 0.72), BELT = [0.07, 0.07, 0.12];
  return {
    fur: FUR, tan: TAN, pant: PANT,
    head: piece(s => {
      s.blob([0, 0.17, 0.03], [0.29, 0.3, 0.27], FUR, 8, 6); s.blob([0, 0.39, 0.06], [0.17, 0.14, 0.18], FUR, 7, 4);
      for (const x of [-1, 1]) { s.blob([x * 0.11, 0.27, -0.19], [0.13, 0.085, 0.09], TAN, 7, 4); s.blob([x * 0.31, 0.17, 0.02], [0.075, 0.13, 0.1], TAN, 7, 4); s.blob([x * 0.34, 0.17, -0.005], [0.045, 0.075, 0.06], TAND, 6, 4); }
      s.blob([0, 0.13, -0.19], [0.2, 0.15, 0.1], TAN, 8, 4); s.blob([0, -0.02, -0.22], [0.25, 0.19, 0.2], TAN, 9, 5); s.blob([0, 0.09, -0.38], [0.09, 0.055, 0.05], TAN, 6, 3);
      for (const x of [-1, 1]) { s.box([x * 0.04, 0.085, -0.43], [0.028, 0.025, 0.02], BLACK, 0.001); s.box([x * 0.12, -0.035, -0.395], [0.06, 0.022, 0.02], TAND); }
      s.box([0, -0.06, -0.417], [0.2, 0.022, 0.02], TAND);
      for (const x of [-1, 1]) {          /* the shades */
        s.box([x * 0.13, 0.205, -0.315], [0.205, 0.115, 0.05], BLACK, 0.001); s.box([x * 0.13, 0.2, -0.343], [0.175, 0.085, 0.012], [0.05, 0.06, 0.09], 0.001);
        s.box([x * 0.17 - 0.012, 0.225, -0.352], [0.035, 0.028, 0.006], WHITE, 0.6); s.box([x * 0.135 - 0.012, 0.203, -0.352], [0.018, 0.018, 0.006], [0.5, 0.6, 0.7], 0.5); s.box([x * 0.27, 0.24, -0.17], [0.035, 0.035, 0.3], BLACK, 0.001);
      }
      s.box([0, 0.245, -0.318], [0.07, 0.03, 0.035], BLACK, 0.001); s.box([0, 0.27, -0.31], [0.47, 0.03, 0.05], BLACK, 0.001);
    }),
    torso: piece(s => { s.blob([0, 0.18, 0.04], [0.31, 0.32, 0.25], FUR, 8, 5); s.blob([0, 0.13, -0.17], [0.22, 0.2, 0.11], TAN, 8, 4); }),
    chest: piece(s => { s.blob([0, 0.5, 0.02], [0.52, 0.4, 0.36], FUR, 8, 5); s.blob([0, 0.4, -0.23], [0.33, 0.29, 0.14], TAN, 8, 5); }),
    hips: piece(s => { s.blob([0, 0, 0.02], [0.33, 0.22, 0.26], PANT, 8, 5); s.box([0, 0.13, -0.02], [0.52, 0.07, 0.44], BELT); }),
    upper: piece(s => { s.blob([0, -0.02, 0], [0.2, 0.2, 0.2], FUR, 8, 4); s.limb([0, -0.04, 0], [0, -0.42, 0], 0.17, 0.125, FUR); }),
    fore: piece(s => { s.limb([0, 0, 0], [0, -0.33, 0], 0.125, 0.17, FUR); s.limb([0, -0.28, 0], [0, -0.36, 0], 0.17, 0.155, FURD); }),
    /* a proper gorilla hand: broad palm, four thick fingers in three joints with dark knuckles and nails, a fat thumb */
    hand: piece(s => {
      const PAD = times(TAN, 0.62), NAIL = times(TAN, 0.42);
      s.blob([0, -0.085, -0.005], [0.19, 0.135, 0.135], TAN, 8, 5);
      s.blob([0, -0.01, 0.01], [0.165, 0.07, 0.13], FURD, 8, 3);
      for (let i = 0; i < 4; i++) {
        const x = -0.132 + i * 0.088, long = i === 0 ? 0.86 : i === 3 ? 0.94 : 1, c = i % 2 ? TAN : times(TAN, 0.95);
        const k = [x, -0.15, -0.075], m = [x * 1.04, -0.15 - 0.105 * long, -0.13], n = [x * 1.02, -0.15 - 0.135 * long, -0.035], tip = [x, -0.15 - 0.075 * long, 0.025];
        s.limb(k, m, 0.047, 0.044, c, 6); s.limb(m, n, 0.044, 0.04, c, 6); s.limb(n, tip, 0.04, 0.034, c, 6);
        s.blob([x, -0.145, -0.108], [0.038, 0.034, 0.028], PAD, 6, 3);
        s.box([x * 1.02, -0.15 - 0.108 * long, -0.168], [0.05, 0.05, 0.012], NAIL);
      }
      s.limb([0.15, -0.04, -0.01], [0.225, -0.13, -0.075], 0.068, 0.055, TAN, 6); s.limb([0.225, -0.13, -0.075], [0.175, -0.215, -0.11], 0.055, 0.042, times(TAN, 0.95), 6);
      s.box([0.195, -0.2, -0.145], [0.045, 0.05, 0.012], NAIL);
    }, 0.008),
    thigh: piece(s => s.limb([0, 0.02, 0], [0, -0.22, 0], 0.17, 0.13, PANT)),
    shin: piece(s => s.limb([0, 0, 0], [0, -0.2, 0], 0.13, 0.11, PANT)),
    foot: piece(s => { s.blob([0, -0.07, -0.08], [0.15, 0.09, 0.22], TAN, 8, 4); for (let i = -1; i <= 1; i++) s.box([i * 0.085, -0.1, -0.27], [0.075, 0.09, 0.14], TAN); }, 0.013)
  };
}
const coats = [], get = i => coats[i] || (coats[i] = coat(COATS[i]));
const byColour = col => get(Math.max(0, COATS.findIndex(c => c[0].join() === col.join())));
let filter = null;
function put(p, m) { if (filter) m = filter(p, m); draw(p.body, m); K.culled(() => draw(p.ink, m)); }
const mat = (o, x, y, z) => new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, o[0], o[1], o[2], 1]);
/* a limb piece laid from a to b: the shapes hang down their own -y, `long` is how long they were made */
function bone(p, a, b, long, back, thick) {
  const d = sub(a, b), l = len(d) || 1e-4, u = times(d, 1 / l); let z = sub(back, times(u, back[0] * u[0] + back[1] * u[1] + back[2] * u[2])); z = norm(len(z) < 0.01 ? [u[1], -u[0], 0] : z);
  put(p, mat(a, times(cross(u, z), thick), times(u, l / long), times(z, thick)));
}
/* a fist on the end of an arm: fingers one way, the back of the hand the other, the thumb turned inwards */
function fist(set, wrist, fingers, back, side, k) {
  const y = times(norm(fingers), -1); let z = times(back, -1); z = norm(sub(z, times(y, z[0] * y[0] + z[1] * y[1] + z[2] * y[2])));
  if (!Number.isFinite(z[0]) || len(z) < 0.5) z = [0, 0, 1];
  put(set.hand, mat(wrist, times(cross(y, z), side < 0 ? k : -k), times(y, k), times(z, k)));
}
/* a foot flat on the ground, toes one way */
function foot(set, ankle, toe, up, k) {
  const z = times(norm(toe), -1); let x = cross(up, z); x = len(x) < 0.01 ? [1, 0, 0] : norm(x);
  put(set.foot, mat(ankle, times(x, k), times(cross(z, x), k), times(z, k)));
}
return { filter: f => { filter = f; }, get, byColour, put, bone, fist, foot, colours: COATS.map(c => c[0]) };
};
})(this);
