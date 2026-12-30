'use strict';
/* The Deep: the things you can pick up, modelled properly. Each is centred on its middle. */
(function (root) {
root.DeepModels = function (K) {
const { ball, tube, tri, corner, part, norm, cross, sub, hash, noise, clamp, mix, smooth } = K;
const W = [1, 1, 1], WOOD = [0.66, 0.44, 0.21], WOOD2 = [0.4, 0.25, 0.12], IRON = [0.36, 0.38, 0.47], STEEL = [0.72, 0.76, 0.86], GOLD = [1, 0.78, 0.2], GOLD2 = [0.86, 0.6, 0.12], BRASS = [1, 0.82, 0.34], ROPE = [0.91, 0.73, 0.43];
const path = (o, pts, r, col, glow, seg, r1) => { for (let i = 1; i < pts.length; i++) { const a = mix(r, r1 === undefined ? r : r1, (i - 1) / (pts.length - 1)), b = mix(r, r1 === undefined ? r : r1, i / (pts.length - 1)); tube(o, pts[i - 1], pts[i], a, b, col, null, glow || 0, seg || 8); } };
const circle = (c, r, axis, n, from, to) => Array.from({ length: (n || 24) + 1 }, (_, i) => { const a = (from || 0) + i / (n || 24) * ((to === undefined ? 6.2832 : to) - (from || 0)), x = Math.cos(a) * r, y = Math.sin(a) * r; return axis === 'x' ? [c[0], c[1] + y, c[2] + x] : axis === 'z' ? [c[0] + x, c[1] + y, c[2]] : [c[0] + x, c[1], c[2] + y]; });
const vert = (o, v) => corner(o, v.p, v.n, v.c, W, v.g || 0);
const quads = (o, g) => { for (let i = 0; i < g.length - 1; i++) for (let j = 0; j < g[i].length - 1; j++) for (const v of [g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i][j], g[i + 1][j + 1], g[i + 1][j]]) vert(o, v); };
/* a smooth shape turned on a wheel: profile rows [radius, height], colour(k, angle, height) */
function lathe(o, rows, seg, colour, opt) {
  opt = opt || {};
  const fine = []; for (let i = 0; i < rows.length - 1; i++) for (let s = 0; s < 4; s++) { const p = n => rows[clamp(i + n, 0, rows.length - 1)], a = p(-1), b = p(0), c = p(1), d = p(2), t = s / 4; fine.push([0, 1].map(n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); } fine.push(rows[rows.length - 1]);
  quads(o, fine.map(([r, y], i) => { const a = fine[Math.max(0, i - 1)], b = fine[Math.min(fine.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1];
    return Array.from({ length: seg + 1 }, (_, j) => { const q = j / seg * 6.2832, w = opt.lobes ? 1 + Math.cos(q * opt.lobes) * opt.deep : 1, c = Math.cos(q), s = Math.sin(q), n = norm([c * dy, -dr, s * dy]); return { p: [c * r * w + (opt.x || 0), y, s * r * w + (opt.z || 0)], n, c: colour(i / (fine.length - 1), q, y), g: opt.glow }; }); }));
}
/* a chunky stone: a ball with flat faces knocked into it, then roughened, so it has real edges */
function stone(o, r, seed, base, moss, squash) {
  const planes = Array.from({ length: 13 }, (_, i) => ({ n: norm([hash(i, seed, 1) - 0.5, hash(i, seed, 2) - 0.5, hash(i, seed, 3) - 0.5]), d: r * (0.7 + hash(i, seed, 4) * 0.27) }));
  const at = (u, v) => { const d = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)]; let k = r * 1.04; for (const q of planes) { const along = d[0] * q.n[0] + d[1] * q.n[1] + d[2] * q.n[2]; if (along > 0.05) k = Math.min(k, q.d / along); } k *= 1 + (noise(d[0] * 5 + seed, d[1] * 5, d[2] * 5) - 0.5) * 0.09 + (noise(d[0] * 13, d[1] * 13 + seed, d[2] * 13) - 0.5) * 0.035; return [d[0] * k, d[1] * k * (squash || 0.84), d[2] * k]; };
  const M = 46, N = 34;
  quads(o, Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j) => {
    const u = (j % M) / M * 6.2832, v = 0.001 + i / N * (Math.PI - 0.002), p = at(u, v), du = sub(at(u + 0.06, v), at(u - 0.06, v)), dv = sub(at(u, v + 0.05), at(u, v - 0.05)); let n = norm(cross(du, dv)); if (n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0) n = [-n[0], -n[1], -n[2]];
    const speck = 0.88 + noise(p[0] * 22 + seed, p[1] * 22, p[2] * 22) * 0.24, vein = Math.abs(noise(p[0] * 7, p[1] * 7 + seed, p[2] * 7) - 0.5) < 0.035 ? 1.3 : 1;
    let c = base.map(x => x * speck * vein * (0.9 + n[1] * 0.14));
    if (moss && n[1] > 0.45 && noise(p[0] * 9, seed, p[2] * 9) > 0.44) c = [0.34 * speck, 0.6 * speck, 0.2 * speck];
    return { p, n, c };
  })));
}
/* a crystal: six sides and a sharp point, brighter towards the tip */
function shard(o, base, tip, w, col) {
  const axis = norm(sub(tip, base)), s = norm(cross(axis, [0.3, 0.1, 1])), t = cross(axis, s), mid = base.map((v, i) => v + (tip[i] - v) * 0.74);
  const ring = (p, r) => Array.from({ length: 6 }, (_, k) => { const g = k * 1.0472; return p.map((v, i) => v + (s[i] * Math.cos(g) + t[i] * Math.sin(g)) * r); });
  const a = ring(base, w * 0.72), b = ring(mid, w), face = (p, q, r, c, g) => tri(o, p, q, r, c, W, g);
  for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, c = col.map(v => v * (0.6 + (k % 3) * 0.24)), hi = c.map(v => Math.min(1, v * 1.4)); face(a[k], a[j], b[j], c, 0.66); face(a[k], b[j], b[k], c.map(v => v * 1.12), 0.72); face(b[k], b[j], tip, hi, 0.88); face(a[j], a[k], base, c, 0.6); path(o, [b[k], tip], w * 0.035, [1, 1, 1], 0.9, 4); }
}
const leaf = (o, from, along, side, up, col) => { const n = 9, at = (k, w) => from.map((v, i) => v + along[i] * k + side[i] * w * Math.sin(Math.PI * Math.min(1, k)) + up[i] * Math.sin(k * 2.6) * 0.35); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; for (const s of [1, -1]) { const q = [at(a, 0), at(b, 0), at(b, s), at(a, s)], c = col.map(v => v * (s > 0 ? 1 : 0.82)); tri(o, q[0], q[1], q[2], c); tri(o, q[0], q[2], q[3], c); tri(o, q[0], q[2], q[1], c); tri(o, q[0], q[3], q[2], c); } } path(o, [at(0, 0), at(0.35, 0), at(0.7, 0), at(1, 0)], 0.0035, col.map(v => v * 0.6), 0, 5, 0.001); };

const MESH = {
  rock: part(o => { ball(o, [0, 0, 0], [0.16, 0.12, 0.145], [0.63, 0.6, 0.72], W, 0, 30, 20, 0.07); for (const [x, y, z, r] of [[0.06, 0.09, -0.05, 0.035], [-0.07, 0.06, 0.08, 0.026], [-0.03, 0.105, 0.02, 0.018]]) ball(o, [x, y, z], [r, r * 0.6, r], [0.8, 0.78, 0.9], W, 0, 14, 10); }),
  boulder: part(o => { ball(o, [0, 0.01, 0], [0.36, 0.3, 0.35], [0.6, 0.55, 0.68], W, 0, 36, 26, 0.09); ball(o, [0.03, 0.22, -0.02], [0.24, 0.1, 0.23], [0.45, 0.76, 0.28], W, 0, 26, 16, 0.14); for (const [x, y, z, c] of [[-0.09, 0.31, 0.05, [1, 0.85, 0.25]], [0.14, 0.29, 0.06, [1, 0.55, 0.65]], [0.03, 0.32, -0.12, [1, 1, 1]]]) ball(o, [x, y, z], [0.028, 0.022, 0.028], c, W, 0.3, 10, 8); }),
  crystal: part(o => { ball(o, [0, -0.11, 0], [0.12, 0.055, 0.11], [0.45, 0.38, 0.55], W, 0, 20, 14, 0.12); for (const [x, z, h, w, c] of [[0, 0, 0.25, 0.065, [0.45, 0.95, 1]], [0.075, 0.02, 0.15, 0.042, [0.86, 0.56, 1]], [-0.07, 0.03, 0.12, 0.038, [1, 0.6, 0.82]]]) { const b = -0.1, t = b + h; tube(o, [x, b, z], [x * 1.5, t - w * 1.3, z * 1.5], w * 0.85, w, c, W, 0.6, 6); tube(o, [x * 1.5, t - w * 1.3, z * 1.5], [x * 1.7, t, z * 1.7], w, 0.004, c.map(v => Math.min(1, v * 1.25)), W, 0.8, 6); ball(o, [x * 1.3 - w * 0.5, b + h * 0.55, z * 1.3 - w * 0.75], [0.009, 0.03, 0.006], [1, 1, 1], W, 1, 8, 6); } }),
  gold: part(o => { const G1 = [1, 0.8, 0.18], G2 = [0.85, 0.58, 0.08];          /* a fat little golden blob, smiling */
    tube(o, [0, -0.2, 0], [0, -0.165, 0], 0.12, 0.11, [0.55, 0.36, 0.18], null, 0, 22);
    ball(o, [0, -0.07, 0], [0.11, 0.105, 0.1], G1, W, 0.3, 28, 20); ball(o, [0, 0.055, 0], [0.088, 0.092, 0.082], G1, W, 0.3, 28, 20);
    for (const x of [-1, 1]) { ball(o, [x * 0.11, -0.055, -0.01], [0.038, 0.055, 0.036], G1, W, 0.3, 14, 10); ball(o, [x * 0.055, -0.155, -0.045], [0.045, 0.028, 0.055], G1, W, 0.3, 14, 10); ball(o, [x * 0.033, 0.07, -0.075], [0.014, 0.021, 0.009], [0.3, 0.16, 0.04], W, 0, 10, 8); ball(o, [x * 0.058, 0.042, -0.064], [0.017, 0.01, 0.008], [1, 0.55, 0.35], W, 0.3, 8, 6); }
    for (let i = 0; i < 7; i++) { const t = i / 6 * 2 - 1; ball(o, [t * 0.026, 0.036 - (1 - t * t) * 0.011, -0.08], [0.0065, 0.0065, 0.005], [0.3, 0.16, 0.04], W, 0, 6, 5); }
    tube(o, [0, 0.14, 0], [0, 0.185, 0.02], 0.012, 0.008, G2, W, 0.3, 8); ball(o, [0, 0.198, 0.026], [0.024, 0.026, 0.024], [1, 0.97, 0.7], W, 0.95, 12, 10);
    for (const [y, r] of [[-0.12, 0.092]]) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; ball(o, [Math.cos(a) * r, y, Math.sin(a) * r], [0.011, 0.011, 0.011], G2, W, 0.25, 6, 5); } }),
  apple: part(o => { const R = [0.95, 0.16, 0.18]; ball(o, [-0.022, -0.006, 0], [0.098, 0.1, 0.104], R, W, 0.06, 28, 20); ball(o, [0.022, -0.006, 0], [0.098, 0.1, 0.104], R, W, 0.06, 28, 20); ball(o, [-0.055, 0.03, -0.078], [0.022, 0.03, 0.01], [1, 0.8, 0.75], W, 0.6, 10, 8); tube(o, [0, 0.07, 0], [0.018, 0.14, 0.004], 0.012, 0.009, [0.48, 0.3, 0.12], null, 0, 8); ball(o, [0.062, 0.128, 0.01], [0.05, 0.012, 0.03], [0.38, 0.78, 0.2], W, 0.12, 16, 10); }),
  shroom: part(o => { tube(o, [0, -0.11, 0], [0, 0.02, 0], 0.05, 0.038, [0.98, 0.93, 0.82], null, 0.2, 18); ball(o, [0, -0.108, 0], [0.056, 0.02, 0.056], [0.92, 0.85, 0.72], W, 0.15, 16, 8); ball(o, [0, 0.05, 0], [0.13, 0.07, 0.13], [0.25, 0.92, 0.82], W, 0.6, 32, 18); ball(o, [0, 0.022, 0], [0.12, 0.03, 0.12], [0.85, 1, 0.94], W, 0.45, 28, 8); for (let i = 0; i < 8; i++) { const a = i * 2.4, k = 0.25 + (i % 3) * 0.26, s = 0.014 + (i % 3) * 0.006; ball(o, [Math.cos(a) * 0.125 * k, 0.05 + 0.07 * Math.sqrt(1 - k * k), Math.sin(a) * 0.125 * k], [s, s * 0.5, s], [0.96, 1, 0.98], W, 0.85, 10, 8); } }),
  /* lies along x, the lit end towards +x */
  flare: part(o => { const rod = (a, b, r, col, glow) => tube(o, [a, 0, 0], [b, 0, 0], r, r, col, null, glow || 0, 24); rod(-0.11, 0.075, 0.038, [0.95, 0.2, 0.2]); for (const x of [-0.085, -0.04]) rod(x, x + 0.016, 0.041, [1, 0.9, 0.4]); rod(0.075, 0.12, 0.043, [0.24, 0.2, 0.3]); rod(0.12, 0.138, 0.026, [1, 0.62, 0.15], 0.55); ball(o, [-0.11, 0, 0], [0.02, 0.038, 0.038], [0.78, 0.12, 0.14], W, 0, 14, 10); }),
  flame: part(o => { lathe(o, [[0, -0.075], [0.05, -0.045], [0.058, 0], [0.032, 0.055], [0, 0.11]], 18, k => [1, mix(0.62, 0.2, k), mix(0.25, 0.08, k)], { glow: 1, lobes: 4, deep: 0.16 }); lathe(o, [[0, -0.052], [0.028, -0.028], [0.031, 0.004], [0.015, 0.036], [0, 0.062]], 14, () => [1, 0.96, 0.7], { glow: 1 }); }),
  lantern: part(o => { const C = [1, 0.7, 0.16], D_ = [0.3, 0.22, 0.34]; tube(o, [0, -0.12, 0], [0, -0.075, 0], 0.085, 0.078, C, null, 0.1, 24); ball(o, [0, -0.008, 0], [0.078, 0.085, 0.078], [1, 0.95, 0.62], [1.2, 1.2, 1.2], 0.95, 28, 20); tube(o, [0, 0.062, 0], [0, 0.1, 0], 0.082, 0.05, C, null, 0.1, 24); ball(o, [0, 0.105, 0], [0.038, 0.028, 0.038], D_, W, 0, 14, 10); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; tube(o, [Math.cos(a) * 0.072, -0.078, Math.sin(a) * 0.072], [Math.cos(a) * 0.072, 0.066, Math.sin(a) * 0.072], 0.009, 0.009, D_, null, 0, 8); } path(o, circle([0, 0.125, 0], 0.055, 'z', 20, 0, Math.PI), 0.012, D_); tube(o, [-0.022, 0.184, 0], [0.022, 0.184, 0], 0.014, 0.014, C, null, 0.1, 10); }),
  /* lies along x, the point towards +x */
  piton: part(o => { const S_ = [0.76, 0.8, 0.92]; tube(o, [-0.03, -0.02, 0], [0.09, -0.02, 0], 0.027, 0.022, S_, null, 0.08, 14); tube(o, [0.09, -0.02, 0], [0.15, -0.02, 0], 0.022, 0.002, S_, null, 0.12, 14); tube(o, [-0.05, -0.02, 0], [-0.025, -0.02, 0], 0.042, 0.042, [0.45, 0.48, 0.6], null, 0, 18); path(o, circle([-0.095, -0.02, 0], 0.042, 'z', 24), 0.014, [1, 0.6, 0.14], 0.12); }),
  ball: part(o => {
    const cols = [[0.98, 0.26, 0.28], [1, 0.95, 0.9], [0.2, 0.66, 1], [1, 0.8, 0.16], [1, 0.95, 0.9], [0.34, 0.82, 0.32]];
    quads(o, Array.from({ length: 33 }, (_, i) => Array.from({ length: 73 }, (_, j) => { const v = i / 32 * Math.PI, u = j / 72 * 6.2832, d = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], seam = Math.abs((j % 12) - 6) === 6 ? 0.82 : 1; return { p: d.map(x => x * 0.3), n: d, c: (i < 3 || i > 29 ? [1, 0.95, 0.9] : cols[Math.min(5, Math.floor(j / 12))]).map(x => x * seam) }; })));
    path(o, circle([0, 0.287, 0], 0.088, 'y', 30), 0.006, [0.85, 0.82, 0.8]); tube(o, [0, 0.296, 0], [0, 0.318, 0], 0.022, 0.015, [0.9, 0.3, 0.3], null, 0, 12); ball(o, [-0.13, 0.19, -0.19], [0.038, 0.05, 0.02], [1, 1, 1], W, 0.55, 10, 8);
  }),
  coil: part(o => { for (let k = 0; k < 5; k++) path(o, circle([0, -0.055 + k * 0.026, 0], 0.145 - Math.abs(k - 2) * 0.012, 'y', 36), 0.024, ROPE.map(c => c * (0.86 + (k % 2) * 0.14))); for (const a of [0.5, 2.6, 4.7]) { const x = Math.cos(a) * 0.14, z = Math.sin(a) * 0.14; path(o, circle([x, 0, z], 0.062, a % 3 > 1.5 ? 'x' : 'z', 18), 0.014, [0.95, 0.35, 0.28]); } path(o, [[0.14, 0.03, 0], [0.22, 0.07, 0.02], [0.27, 0, 0.04]], 0.024, ROPE); ball(o, [0.275, -0.012, 0.042], [0.036, 0.036, 0.036], [1, 0.6, 0.15], W, 0.1, 14, 10); }),
  bandage: part(o => {          /* a fat roll of gauze with a red cross, lying on its side */
    const CLOTH = [0.97, 0.95, 0.9], RED = [0.92, 0.2, 0.24];
    tube(o, [-0.075, 0, 0], [0.075, 0, 0], 0.085, 0.085, CLOTH, null, 0, 22);
    for (const x of [-0.084, 0.084]) { tube(o, [x * 0.9, 0, 0], [x, 0, 0], 0.052, 0.052, [0.86, 0.83, 0.76], null, 0, 18); tube(o, [x, 0, 0], [x * 1.04, 0, 0], 0.022, 0.022, [0.45, 0.32, 0.24], null, 0, 12); }
    for (const [a, b] of [[[-0.035, 0.086, 0], [0.035, 0.086, 0]], [[0, 0.086, -0.035], [0, 0.086, 0.035]], [[-0.035, 0, 0.086], [0.035, 0, 0.086]], [[0, -0.035, 0.086], [0, 0.035, 0.086]]]) tube(o, a, b, 0.014, 0.014, RED, null, 0.25, 8);
    path(o, [[0.02, -0.084, 0.01], [0.03, -0.09, 0.06], [0.02, -0.084, 0.11]], 0.012, CLOTH, 0, 6);
  }),
  tank: part(o => {          /* a yellow air bottle with its valve and black straps */
    const Y = [1, 0.8, 0.12], K_ = [0.16, 0.14, 0.2], SILVER = [0.78, 0.82, 0.9];
    tube(o, [0, -0.12, 0], [0, 0.13, 0], 0.09, 0.09, Y, null, 0.15, 22); ball(o, [0, 0.13, 0], [0.09, 0.055, 0.09], Y, W, 0.15, 18, 10); ball(o, [0, -0.12, 0], [0.09, 0.04, 0.09], K_, W, 0, 18, 8);
    for (const y of [-0.05, 0.07]) tube(o, [0, y - 0.014, 0], [0, y + 0.014, 0], 0.096, 0.096, K_, null, 0, 22);
    tube(o, [0, 0.17, 0], [0, 0.22, 0], 0.024, 0.024, SILVER, null, 0, 10); tube(o, [-0.05, 0.215, 0], [0.05, 0.215, 0], 0.014, 0.014, K_, null, 0, 8);
    path(o, [[0.02, 0.2, 0], [0.11, 0.2, 0], [0.14, 0.09, 0.02], [0.12, -0.03, 0.05]], 0.014, K_, 0, 8); ball(o, [0.12, -0.04, 0.055], [0.032, 0.032, 0.028], SILVER, W, 0.2, 10, 8);
  }),
  fins: part(o => {          /* a pair of bright flippers lying side by side */
    const C_ = [0.1, 0.85, 0.75], D_ = [0.14, 0.3, 0.36];
    for (const x of [-0.11, 0.11]) {
      ball(o, [x, 0, 0.09], [0.06, 0.04, 0.07], D_, W, 0, 12, 8);
      for (let k = -2; k <= 2; k++) { tri(o, [x + k * 0.012, 0.012, 0.05], [x + (k + 0.5) * 0.04, 0, -0.2], [x + (k - 0.5) * 0.04, 0, -0.2], C_, W, 0.2); tri(o, [x + k * 0.012, -0.004, 0.05], [x + (k - 0.5) * 0.04, -0.008, -0.2], [x + (k + 0.5) * 0.04, -0.008, -0.2], C_, W, 0.2); tube(o, [x + k * 0.012, 0.012, 0.05], [x + k * 0.04, 0.006, -0.19], 0.006, 0.004, D_, null, 0, 6); }
    }
  }),
  crate: part(o => {
    const h = 0.29, slab = (c, hx, hy, hz, col) => { const p = i => [c[0] + (i & 1 ? hx : -hx), c[1] + (i & 2 ? hy : -hy), c[2] + (i & 4 ? hz : -hz)]; for (const f of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) { tri(o, p(f[0]), p(f[1]), p(f[2]), col); tri(o, p(f[0]), p(f[2]), p(f[3]), col); } };
    slab([0, 0, 0], h - 0.02, h - 0.02, h - 0.02, [0.3, 0.18, 0.09]);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { const c = [0, 0, 0], e = [0, 0, 0], u = (ax + 1) % 3, v = (ax + 2) % 3, tone = 0.88 + hash(i + 3, ax, s + 2) * 0.24; c[ax] = s * (h - 0.012); c[u] = i * 0.109; e[ax] = 0.012; e[u] = 0.05; e[v] = h - 0.035; slab(c, e[0], e[1], e[2], WOOD.map(x => x * tone)); for (let g = 0; g < 2; g++) { const a = c.slice(), b = c.slice(); a[ax] = b[ax] = s * (h + 0.0015); a[u] += (g - 0.5) * 0.04; b[u] += (g - 0.5) * 0.028; a[v] = -h * 0.7; b[v] = h * (0.2 + g * 0.4); path(o, [a, b], 0.0025, WOOD.map(x => x * tone * 0.72), 0, 4); } for (const t of [-1, 1]) { const q = c.slice(); q[ax] = s * (h + 0.004); q[v] = t * (h - 0.06); ball(o, q, [0.01, 0.01, 0.01], STEEL, W, 0, 6, 5); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { slab([0, a * (h - 0.012), b * (h - 0.012)], h, 0.024, 0.024, WOOD2); slab([a * (h - 0.012), 0, b * (h - 0.012)], 0.024, h, 0.024, WOOD2); slab([a * (h - 0.012), b * (h - 0.012), 0], 0.024, 0.024, h, WOOD2); }
    for (const s of [-1, 1]) { tube(o, [-h + 0.03, -h + 0.03, s * (h + 0.006)], [h - 0.03, h - 0.03, s * (h + 0.006)], 0.022, 0.022, WOOD2, null, 0, 8); tube(o, [s * (h + 0.006), -h + 0.03, h - 0.03], [s * (h + 0.006), h - 0.03, -h + 0.03], 0.022, 0.022, WOOD2, null, 0, 8); path(o, [[s * (h + 0.012), 0.11, -0.09], [s * (h + 0.05), 0.06, -0.045], [s * (h + 0.055), 0.05, 0.045], [s * (h + 0.012), 0.11, 0.09]], 0.016, ROPE, 0, 8); }
    for (let i = 0; i < 8; i++) { const c = [i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? h : -h]; for (let a = 0; a < 3; a++) { const e = [0.028, 0.028, 0.028]; e[a] = 0.055; const q = c.slice(); q[a] -= Math.sign(q[a]) * 0.04; slab(q, e[0], e[1], e[2], IRON); } ball(o, c, [0.034, 0.034, 0.034], IRON, W, 0, 8, 6); }
  })
};
return { MESH, lathe };
};
})(this);
