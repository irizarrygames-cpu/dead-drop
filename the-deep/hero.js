'use strict';
/* The Deep: the explorer you play, and your buddy. One detailed body with real joints: every state says where
   the hips, hands and feet should be, and the limbs reach for them. */
(function (root) {
root.DeepHero = function (K, moves) {
const { probe, ball, tube, tri, corner, part, draw, M, size, move, rx, ry, rz, norm, cross, sub, clamp, mix, smooth, hash } = K;
const W = [1, 1, 1];
const SKIN = [0.93, 0.62, 0.43], SKIN2 = [0.85, 0.5, 0.35], BLUSH = [1, 0.5, 0.47], HAIR = [0.45, 0.22, 0.1], HAIR2 = [0.6, 0.32, 0.13], DARK = [0.19, 0.16, 0.25], METAL = [0.66, 0.7, 0.8], BRASS = [1, 0.82, 0.32], LEATHER = [0.5, 0.29, 0.14], ROPE = [0.9, 0.72, 0.42], LIP = [0.55, 0.14, 0.16], TOOTH = [1, 1, 0.97], IRIS = [0.24, 0.5, 0.42], BLACK = [0.05, 0.04, 0.08];

/* a smooth skin over ovals stacked upwards: rows of [y, half width, half depth, centre z] */
function lathe(o, rows, round, colour) {
  const get = (i, q) => { const r = rows[i], a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], c = Math.cos(q), s = Math.sin(q), slope = ((b[1] + b[2]) - (a[1] + a[2])) / 2 / Math.max(0.01, Math.abs(b[0] - a[0])); return { p: [c * r[1], r[0], r[3] + s * r[2]], n: norm([c / Math.max(0.02, r[1]), -slope / Math.max(0.05, (r[1] + r[2]) / 2), s / Math.max(0.02, r[2])]), c, s, y: r[0] }; };
  const fine = []; for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < 4; k++) { const p = j => rows[clamp(i + j, 0, rows.length - 1)], a = p(-1), b = p(0), c = p(1), d = p(2), t = k / 4; fine.push(b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); } fine.push(rows[rows.length - 1]); rows = fine;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < round; j++) { const q0 = j / round * 6.2832, q1 = (j + 1) / round * 6.2832, A = get(i, q0), B = get(i, q1), C = get(i + 1, q1), D = get(i + 1, q0); for (const v of [A, B, C, A, C, D]) corner(o, v.p, v.n, colour(v), W, 0); }
}
const path = (o, pts, r, col, seg) => { for (let i = 1; i < pts.length; i++) tube(o, pts[i - 1], pts[i], r, r, col, null, 0, seg || 7); };
const loop = (o, at, rx_, rz_, r, col, n, tilt) => { const pts = []; for (let i = 0; i <= (n || 24); i++) { const a = i / (n || 24) * 6.2832; pts.push([at[0] + Math.cos(a) * rx_, at[1] + Math.sin(a) * (tilt || 0), at[2] + Math.sin(a) * rz_]); } path(o, pts, r, col); };
const block = (o, c, h, col, round) => { ball(o, c, [h[0] * 1.12, h[1] * 1.12, h[2] * 1.12], col, null, 0, 16, 12); if (!round) { const p = i => [c[0] + (i & 1 ? h[0] : -h[0]) * 0.86, c[1] + (i & 2 ? h[1] : -h[1]) * 0.86, c[2] + (i & 4 ? h[2] : -h[2]) * 0.86]; for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) tube(o, p(a), p(b), Math.min(h[0], h[1], h[2]) * 0.32, Math.min(h[0], h[1], h[2]) * 0.32, col, null, 0, 8); } };

/* one of each crew colour: [jacket, jacket shade, trousers, helmet, pack] */
const COLOURS = [
  [[1, 0.72, 0.1], [0.85, 0.54, 0.06], [0.1, 0.52, 0.6], [0.95, 0.27, 0.2], [0.88, 0.3, 0.22]],
  [[0.24, 0.68, 0.95], [0.12, 0.48, 0.78], [0.4, 0.28, 0.55], [1, 0.82, 0.2], [0.2, 0.62, 0.36]],
  [[0.4, 0.8, 0.28], [0.26, 0.6, 0.18], [0.34, 0.26, 0.2], [1, 0.95, 0.9], [0.16, 0.45, 0.62]],
  [[1, 0.46, 0.62], [0.82, 0.28, 0.45], [0.2, 0.22, 0.42], [0.3, 0.85, 0.8], [0.95, 0.75, 0.2]],
  [[0.64, 0.46, 0.95], [0.46, 0.3, 0.75], [0.16, 0.36, 0.32], [1, 0.56, 0.16], [0.9, 0.9, 0.96]]
];
const sets = COLOURS.map(([JACKET, SHADE, TROUSERS, HELM, PACK]) => {
  const dim = (c, k) => c.map(v => v * k);
  return {
    hips: part(o => {
      loop(o, [0, 0.085, 0], 0.212, 0.172, 0.032, DARK, 32);
      block(o, [0, 0.085, -0.19], [0.045, 0.034, 0.014], BRASS); block(o, [0, 0.085, -0.202], [0.022, 0.015, 0.006], DARK);
      for (const x of [-1, 1]) { block(o, [x * 0.205, 0.03, -0.06], [0.045, 0.062, 0.05], LEATHER, true); block(o, [x * 0.232, 0.066, -0.066], [0.032, 0.017, 0.048], dim(LEATHER, 1.25), true); ball(o, [x * 0.25, 0.055, -0.09], [0.012, 0.012, 0.012], BRASS, null, 0, 8, 6); }
      /* a carabiner and a chalk bag */
      loop(o, [0.16, 0.0, -0.17], 0.032, 0.008, 0.009, METAL, 16, 0.048);
      ball(o, [-0.06, -0.005, 0.2], [0.065, 0.078, 0.055], [0.92, 0.9, 0.82], null, 0, 16, 12); loop(o, [-0.06, 0.055, 0.2], 0.05, 0.042, 0.012, PACK, 16);
    }),
    torso: part(o => {
      /* zipper, pockets with flaps and buttons, hem and side seams */
      path(o, [[0, 0.08, -0.162], [0, 0.16, -0.168], [0, 0.28, -0.196], [0, 0.38, -0.196], [0, 0.48, -0.162]], 0.009, DARK);
      for (let i = 0; i < 16; i++) { const y = 0.1 + i * 0.024, z = y < 0.28 ? mix(-0.175, -0.205, (y - 0.1) / 0.18) : -0.205; ball(o, [i % 2 ? 0.008 : -0.008, y, z], [0.006, 0.006, 0.004], METAL, null, 0, 6, 4); }
      block(o, [0.004, 0.47, -0.178], [0.012, 0.026, 0.006], BRASS);
      for (const x of [-1, 1]) { block(o, [x * 0.112, 0.2, -0.168], [0.062, 0.05, 0.014], dim(JACKET, 0.95)); block(o, [x * 0.112, 0.252, -0.18], [0.068, 0.018, 0.016], SHADE); ball(o, [x * 0.112, 0.247, -0.2], [0.012, 0.012, 0.008], DARK, null, 0, 8, 6); path(o, [[x * 0.19, 0.09, -0.06], [x * 0.2, 0.2, -0.05], [x * 0.235, 0.34, -0.02]], 0.006, SHADE, 5); }
      loop(o, [0, 0.085, 0], 0.203, 0.162, 0.016, SHADE, 36);
      /* collar and scarf */
      for (const x of [-1, 1]) { const a = [x * 0.02, 0.5, -0.135], b = [x * 0.13, 0.545, -0.075], c = [x * 0.115, 0.46, -0.16]; tri(o, a, b, c, SHADE); tri(o, a, c, b, SHADE); path(o, [a, c, b], 0.008, SHADE, 5); }
      loop(o, [0, 0.535, 0.004], 0.092, 0.092, 0.034, [0.9, 0.24, 0.3], 24); ball(o, [0.015, 0.505, -0.11], [0.034, 0.03, 0.028], [0.9, 0.24, 0.3], null, 0, 10, 8);
      for (const x of [-0.035, 0.055]) { tri(o, [0.01, 0.5, -0.135], [x - 0.028, 0.41, -0.185], [x + 0.022, 0.42, -0.19], [0.82, 0.2, 0.28]); tri(o, [0.01, 0.5, -0.135], [x + 0.022, 0.42, -0.19], [x - 0.028, 0.41, -0.185], [0.82, 0.2, 0.28]); }
      /* shoulder straps and a chest strap */
      for (const x of [-1, 1]) { path(o, [[x * 0.135, 0.3, 0.2], [x * 0.15, 0.49, 0.1], [x * 0.16, 0.515, -0.03], [x * 0.155, 0.44, -0.155], [x * 0.16, 0.32, -0.19], [x * 0.175, 0.18, -0.165], [x * 0.19, 0.12, -0.08], [x * 0.17, 0.13, 0.12]], 0.024, DARK); block(o, [x * 0.158, 0.34, -0.205], [0.022, 0.028, 0.008], METAL); }
      path(o, [[-0.155, 0.385, -0.2], [0, 0.385, -0.215], [0.155, 0.385, -0.2]], 0.012, DARK); block(o, [0, 0.385, -0.227], [0.026, 0.018, 0.008], PACK);
    }),
    pack: part(o => {
      lathe(o, [[0.02, 0.1, 0.06, 0.24], [0.06, 0.18, 0.11, 0.27], [0.2, 0.21, 0.13, 0.29], [0.34, 0.2, 0.125, 0.285], [0.45, 0.16, 0.1, 0.265], [0.49, 0.08, 0.05, 0.25]], 36, v => (v.y < 0.09 ? LEATHER : PACK));
      block(o, [0, 0.43, 0.32], [0.155, 0.045, 0.085], dim(PACK, 1.18), true); loop(o, [0, 0.4, 0.29], 0.185, 0.118, 0.008, DARK, 32);
      block(o, [0, 0.17, 0.42], [0.11, 0.08, 0.028], dim(PACK, 0.9)); path(o, [[-0.1, 0.23, 0.45], [0.1, 0.23, 0.45]], 0.007, DARK);
      for (const x of [-1, 1]) { path(o, [[x * 0.075, 0.46, 0.36], [x * 0.08, 0.39, 0.425], [x * 0.08, 0.27, 0.43]], 0.014, LEATHER); block(o, [x * 0.08, 0.36, 0.44], [0.019, 0.016, 0.008], BRASS); }
      /* a water bottle on one side, a little pickaxe on the other */
      tube(o, [-0.23, 0.08, 0.28], [-0.23, 0.25, 0.28], 0.045, 0.045, [0.3, 0.75, 0.85], null, 0, 18); tube(o, [-0.23, 0.29, 0.28], [-0.23, 0.32, 0.28], 0.018, 0.018, DARK, null, 0, 10); loop(o, [-0.23, 0.11, 0.28], 0.052, 0.052, 0.01, DARK, 16);
      tube(o, [0.235, 0.04, 0.27], [0.235, 0.42, 0.3], 0.017, 0.019, [0.72, 0.5, 0.26], null, 0, 10); tube(o, [0.235, 0.42, 0.3], [0.235, 0.43, 0.2], 0.028, 0.008, METAL, null, 0, 10); tube(o, [0.235, 0.42, 0.3], [0.235, 0.4, 0.4], 0.028, 0.012, METAL, null, 0, 10);
      /* bedroll on top */
      tube(o, [-0.19, 0.545, 0.27], [0.19, 0.545, 0.27], 0.072, 0.072, [0.22, 0.6, 0.55], null, 0, 22);
      for (const x of [-0.1, 0.1]) tube(o, [x - 0.012, 0.545, 0.27], [x + 0.012, 0.545, 0.27], 0.078, 0.078, LEATHER, null, 0, 22);
      for (const x of [-0.262, 0.262]) { const pts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * 12.56, r = 0.066 * (1 - i / 34); pts.push([x, 0.545 + Math.sin(a) * r, 0.27 + Math.cos(a) * r]); } path(o, pts, 0.006, [0.95, 0.85, 0.6], 4); }
      /* a coil of rope */
      for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.2832; pts.push([Math.cos(a) * (0.092 - k * 0.006), 0.2 + Math.sin(a) * (0.11 - k * 0.006) + k * 0.004, 0.455 + k * 0.011 + Math.sin(a * 2) * 0.008]); } path(o, pts, 0.014, k % 2 ? ROPE : dim(ROPE, 0.85), 6); }
      tube(o, [-0.012, 0.31, 0.47], [0.012, 0.31, 0.47], 0.026, 0.026, LEATHER, null, 0, 10);
    }),
    look: [JACKET, SHADE, TROUSERS],
    head: part(o => {
      /* the skull and jaw as one shape, wide cheeks and a little chin */
      lathe(o, [[0.015, 0.03, 0.035, -0.075], [0.04, 0.14, 0.14, -0.04], [0.1, 0.235, 0.225, -0.022], [0.18, 0.285, 0.265, -0.012], [0.28, 0.295, 0.28, 0], [0.38, 0.275, 0.265, 0.004], [0.46, 0.22, 0.215, 0.008], [0.52, 0.1, 0.1, 0.01]], 48, v => (v.y > 0.14 && v.y < 0.23 && v.s < -0.55 && Math.abs(v.c) > 0.42 && Math.abs(v.c) < 0.78 ? [mix(SKIN[0], BLUSH[0], 0.6), mix(SKIN[1], BLUSH[1], 0.6), mix(SKIN[2], BLUSH[2], 0.6)] : SKIN));
      tube(o, [0, 0.265, -0.275], [0, 0.205, -0.315], 0.022, 0.04, SKIN, null, 0, 12); ball(o, [0, 0.198, -0.318], [0.058, 0.048, 0.05], SKIN2, null, 0, 20, 14); for (const x of [-1, 1]) ball(o, [x * 0.038, 0.19, -0.3], [0.028, 0.024, 0.026], SKIN2, null, 0, 10, 8);
      for (const x of [-1, 1]) { ball(o, [x * 0.29, 0.25, 0.01], [0.035, 0.088, 0.066], SKIN, null, 0, 18, 14); ball(o, [x * 0.318, 0.247, 0.006], [0.012, 0.055, 0.038], SKIN2, null, 0, 12, 10); ball(o, [x * 0.305, 0.215, -0.02], [0.02, 0.022, 0.018], SKIN, null, 0, 8, 6); }
      /* freckles */
      for (const x of [-1, 1]) for (const [dx, dy] of [[0, 0], [0.028, 0.012], [0.014, -0.018]]) ball(o, [x * (0.125 + dx), 0.205 + dy, -0.262 + dx * 0.5], [0.006, 0.006, 0.004], [0.72, 0.42, 0.28], null, 0, 6, 4);
      /* hair: a fringe under the helmet, side tufts and a thatch at the back */
      for (let i = 0; i < 11; i++) { const t = i / 10 - 0.5, a = [t * 0.4, 0.45, -0.205 - (0.25 - t * t) * 0.24], b = [t * 0.46 + 0.028, 0.385 + Math.abs(Math.sin(i * 2.3)) * 0.022, -0.235 - (0.25 - t * t) * 0.19]; tube(o, a, b, 0.034, 0.006, i % 3 ? HAIR : HAIR2, null, 0, 8); }
      for (const x of [-1, 1]) for (let i = 0; i < 4; i++) tube(o, [x * 0.265, 0.42 - i * 0.02, -0.08 + i * 0.05], [x * 0.3, 0.31 - i * 0.015, -0.085 + i * 0.075], 0.035, 0.006, i % 2 ? HAIR : HAIR2, null, 0, 8);
      for (let i = 0; i < 26; i++) { const a = 0.35 + (i % 13) / 12 * 2.45, row = i < 13 ? 0 : 1, y = 0.36 - row * 0.1, r = 0.27 - row * 0.012; tube(o, [Math.cos(a) * r, y + 0.07, Math.sin(a) * r], [Math.cos(a) * (r + 0.035), y - 0.045 - hash(i, 3, 5) * 0.03, Math.sin(a) * (r + 0.035)], 0.045, 0.008, i % 3 ? HAIR : HAIR2, null, 0, 8); }
    }),
    helmet: part(o => {
      lathe(o, [[0.415, 0.33, 0.325, 0.012], [0.45, 0.325, 0.32, 0.012], [0.53, 0.29, 0.29, 0.015], [0.62, 0.21, 0.215, 0.02], [0.68, 0.1, 0.105, 0.022], [0.695, 0.01, 0.01, 0.022]], 48, v => (Math.abs(v.c) < 0.16 ? [1, 0.93, 0.85] : HELM));
      loop(o, [0, 0.428, 0.012], 0.342, 0.34, 0.024, dim(HELM, 0.82), 48); loop(o, [0, 0.475, 0.012], 0.325, 0.322, 0.012, DARK, 48);
      for (const x of [-1, 1]) { for (let i = 0; i < 3; i++) path(o, [[x * 0.2, 0.6 - i * 0.012, -0.08 + i * 0.09], [x * 0.25, 0.555 - i * 0.012, -0.075 + i * 0.095]], 0.013, DARK, 6); ball(o, [x * 0.315, 0.455, -0.07], [0.022, 0.026, 0.026], METAL, null, 0, 10, 8); path(o, [[x * 0.305, 0.42, -0.05], [x * 0.295, 0.27, -0.075], [x * 0.235, 0.09, -0.12], [x * 0.1, 0.025, -0.175], [0, 0.012, -0.185]], 0.012, DARK, 6); }
      /* the lamp */
      block(o, [0, 0.51, -0.3], [0.075, 0.055, 0.035], DARK); tube(o, [0, 0.51, -0.32], [0, 0.51, -0.37], 0.062, 0.068, METAL, null, 0, 24); ball(o, [0, 0.51, -0.385], [0.052, 0.052, 0.02], [1, 0.96, 0.72], null, 1, 24, 14); for (let i = 0; i < 6; i++) ball(o, [Math.cos(i * 1.05) * 0.066, 0.51 + Math.sin(i * 1.05) * 0.066, -0.372], [0.008, 0.008, 0.006], DARK, null, 0, 6, 4);
    }),
  };
});
/* [height, half width, half depth] from the seat of the trousers up to the chin */
const TRUNK = (() => { const k = [[-0.14, 0.05, 0.06], [-0.11, 0.15, 0.12], [-0.06, 0.205, 0.152], [0.02, 0.212, 0.163], [0.085, 0.198, 0.156], [0.16, 0.201, 0.16], [0.28, 0.238, 0.182], [0.37, 0.262, 0.185], [0.44, 0.25, 0.174], [0.49, 0.205, 0.15], [0.53, 0.13, 0.112], [0.56, 0.08, 0.08], [0.63, 0.072, 0.072]], out = [];
  for (let i = 0; i < k.length - 1; i++) for (let j = 0; j < 3; j++) { const p = n => k[clamp(i + n, 0, k.length - 1)], a = p(-1), b = p(0), c = p(1), d = p(2), t = j / 3; out.push(b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); }
  out.push(k[k.length - 1]); return out; })();
/* one skin from hips to neck: the twist of the shoulders is shared out up the body instead of happening at a seam */
function trunk(hips, twist, look) {
  const N = 40, [JACKET, SHADE, TROUSERS] = look, rings = TRUNK.map(([y, w, d], i) => {
    const turn = twist * smooth((y - 0.03) / 0.36), ct = Math.cos(turn), st = Math.sin(turn), a = TRUNK[Math.max(0, i - 1)], b = TRUNK[Math.min(TRUNK.length - 1, i + 1)], slope = (b[1] + b[2] - a[1] - a[2]) / 2 / Math.max(0.01, b[0] - a[0]);
    return Array.from({ length: N + 1 }, (_, j) => {
      const q = j / N * 6.2832, c = Math.cos(q), s = Math.sin(q), x = c * w, z = s * d, nn = norm([c / Math.max(0.03, w), -slope / Math.max(0.06, (w + d) / 2), s / Math.max(0.03, d)]);
      const px = x * ct + z * st, pz = -x * st + z * ct, nx = nn[0] * ct + nn[2] * st, nz = -nn[0] * st + nn[2] * ct;
      const col = y > 0.562 ? SKIN : y < 0.07 ? (y < -0.05 ? TROUSERS.map(v => v * 0.85) : TROUSERS) : y < 0.11 || (y > 0.4 && c * c > 0.45) || y > 0.525 ? SHADE : JACKET;
      return { p: at(hips, px, y, pz), n: norm(dir(hips, nx, nn[1], nz)), c: col };
    });
  });
  const out = [], put = v => out.push(v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2], v.c[0], v.c[1], v.c[2], 1, 1, 1, 0);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const A = rings[i][j], B = rings[i][j + 1], C = rings[i + 1][j + 1], D = rings[i + 1][j]; put(A); put(B); put(C); put(A); put(C); put(D); }
  K.stream(out);
}
/* the face moves: eyes, lids, brows and mouths are separate pieces */
const eye = part(o => ball(o, [0, 0, 0], [0.074, 0.086, 0.045], W, [1.2, 1.2, 1.2], 0.3, 24, 18));
const pupil = part(o => { ball(o, [0, 0, 0], [0.041, 0.051, 0.016], IRIS, null, 0.15, 18, 14); ball(o, [0, 0, -0.01], [0.026, 0.033, 0.012], BLACK, null, 0, 14, 10); ball(o, [-0.014, 0.019, -0.022], [0.012, 0.014, 0.006], W, null, 1, 8, 6); ball(o, [0.011, -0.014, -0.022], [0.006, 0.007, 0.004], W, null, 1, 6, 4); });
const lid = part(o => { ball(o, [0, 0, 0], [0.081, 0.093, 0.052], SKIN, null, 0, 22, 16); path(o, [[-0.076, -0.04, -0.03], [-0.04, -0.072, -0.05], [0, -0.084, -0.054], [0.04, -0.072, -0.05], [0.076, -0.04, -0.03]], 0.007, [0.3, 0.14, 0.1], 5); });
const brow = part(o => { tube(o, [-0.062, -0.004, 0.006], [0, 0.012, -0.006], 0.017, 0.022, HAIR, null, 0, 8); tube(o, [0, 0.012, -0.006], [0.062, 0.002, 0.006], 0.022, 0.012, HAIR, null, 0, 8); });
const MOUTHS = {
  smile: part(o => { const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 - 0.5; pts.push([a * 0.17, a * a * 0.2, a * a * 0.1]); } path(o, pts, 0.013, LIP); for (const x of [-0.016, 0.016]) block(o, [x, -0.012, -0.003], [0.012, 0.015, 0.005], TOOTH); }),
  open: part(o => { ball(o, [0, 0, 0.012], [0.064, 0.08, 0.03], [0.3, 0.04, 0.08], null, 0, 20, 14); ball(o, [0, -0.033, -0.006], [0.04, 0.03, 0.022], [1, 0.42, 0.46], null, 0, 14, 10); block(o, [0, 0.054, -0.008], [0.038, 0.013, 0.008], TOOTH, true); }),
  grit: part(o => { ball(o, [0, 0, 0.01], [0.082, 0.038, 0.024], [0.3, 0.04, 0.08], null, 0, 18, 12); for (let i = -2; i <= 2; i++) for (const y of [-0.013, 0.013]) block(o, [i * 0.026, y, -0.01], [0.012, 0.012, 0.006], TOOTH); path(o, [[-0.082, 0, -0.006], [-0.05, 0.036, -0.016], [0.05, 0.036, -0.016], [0.082, 0, -0.006], [0.05, -0.036, -0.016], [-0.05, -0.036, -0.016], [-0.082, 0, -0.006]], 0.01, LIP, 6); })
};

const at = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const dir = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
/* everything about one person's body that carries over from frame to frame */
const person = colour => ({ push: [0, 0, 0], colour, blink: 2, look: [0, 0], lookV: [0, 0], bounce: 0, bounceV: 0, lastY: 0, vy: 0, pose: null });

/* where the hips, hands and feet go. All in the body's own space: x right, y up, -z forward.
   hands are measured from the chest, feet from the ground */
function targets(s) {
  const t = s.t, a = s.phase, c = Math.cos(a), sn = Math.sin(a), k = s.k, run = s.run;
  const q = { hipY: 0.74, lean: -0.03, roll: 0, twist: 0, lay: 0, lift: 0, head: 0, turn: 0, mouth: 'smile', wide: 0,
    hands: [-1, 1].map(d => ({ p: [d * 0.37, -0.02, -0.02], f: [0, -1, -0.15], b: [d, 0, 0], curl: 0.35, pole: [d * 0.6, -0.1, 1] })),
    feet: [-1, 1].map(d => ({ p: [d * 0.14, 0.11, 0], toe: [d * 0.16, 0, -1], pole: [d * 0.2, 0, -1] })) };
  const H = q.hands, F = q.feet;
  if (s.mode === 'walk' || s.mode === 'crouch') {
    const low = s.mode === 'crouch', sp = Math.hypot(s.f, s.s) || 1, mx = s.s / sp, mz = -s.f / sp, back = s.f < -0.5 && Math.abs(s.s) < -s.f, side = Math.abs(s.s) > Math.abs(s.f);
    q.hipY = (low ? 0.5 : 0.74) + Math.abs(c) * (0.035 + run * 0.035) * k + Math.sin(t * 2.1) * 0.006 * (1 - k);
    q.lean = low ? -0.42 : back ? 0.1 * k : side ? -0.05 : -(0.07 + run * 0.28) * k - 0.02;
    q.roll = side ? -Math.sign(s.s) * 0.09 * k : c * 0.04 * k; q.twist = side ? -Math.sign(s.s) * 0.16 * k : sn * 0.17 * k; q.head = -q.lean * 0.7;
    q.turn = k < 0.1 && !s.me ? 0 : k < 0.1 ? Math.sin(t * 0.43) * 0.5 * smooth(Math.sin(t * 0.21) + 0.3) : -q.twist * 0.6;
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, ph = a + (i ? Math.PI : 0), step = Math.sin(ph) * (0.27 + run * 0.17) * k * (side ? 0.7 : 1), up = Math.max(0, Math.cos(ph)) * (0.14 + run * 0.18) * k;
      F[i].p = [d * (0.14 + (side ? 0.06 * k : 0)) + mx * step, 0.11 + up, mz * step];
      const sw = -Math.sin(ph);
      if (side) H[i].p = [d * (0.5 + (Math.sign(s.s) === d ? 0.08 : -0.02)) * (0.75 + 0.25 * k), 0.08 + sw * 0.05 * k, -0.08];
      else if (back) H[i].p = [d * 0.46, 0.1 + sw * 0.08 * k, -0.2 + sw * 0.1 * k];
      else H[i].p = [d * (0.37 - run * 0.05), -0.02 + run * 0.14 + Math.abs(sw) * 0.04 * k - (low ? 0.02 : 0), -0.02 + sw * (0.24 + run * 0.14) * (d < 0 ? -1 : 1) * d * k];
      if (!side && !back) { H[i].p[2] = -0.04 - sw * (0.22 + run * 0.16) * k; H[i].curl = 0.35 + run * 0.5; H[i].pole = [d * 0.5, -0.3, 1]; }
    }
    if (run > 0.5) q.mouth = 'open';
  } else if (s.mode === 'slide') {
    q.hipY = 0.3; q.lean = 0.75; q.head = -0.6; q.mouth = 'open'; q.wide = 0.4;
    F[0].p = [-0.14, 0.16, -0.66]; F[1].p = [0.2, 0.12, -0.35]; F[0].pole = [-0.2, 1, -0.4]; F[1].pole = [0.4, 1, -0.3];
    H[0] = { p: [-0.5, -0.18, 0.34], f: [-0.3, -1, 0.3], b: [0, 0, 1], curl: 0, pole: [-1, 0, 0.6] }; H[1] = { p: [0.5, 0.22, -0.28], f: [0.2, 0.3, -1], b: [0, 1, 0], curl: 0, pole: [1, -0.5, 0.3] };
  } else if (s.mode === 'air') {
    const up = clamp(s.vy / 6, -1, 1);
    q.mouth = up < -0.5 ? 'open' : 'smile'; q.wide = up < -0.5 ? 1 : 0;
    if (up > 0) { q.lean = -0.14; H[0].p = [-0.34, 0.42 * up, -0.28]; H[1].p = [0.42, 0.14 * up, -0.02]; H[0].f = [0, 1, -0.3]; F[0].p = [-0.15, 0.4, -0.2]; F[1].p = [0.15, 0.17, 0.18]; }
    else { const w = Math.sin(t * 16) * clamp(-s.vy / 9, 0, 1); for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.62, 0.22 + w * d * 0.17, -0.05 + Math.cos(t * 16) * 0.12 * d], f: [d, 0.4, 0], b: [0, 1, 0], curl: 0, pole: [d * 0.3, -0.2, 1] }; F[i].p = [d * 0.22, 0.22 + w * d * 0.1, w * d * 0.22]; } q.head = -0.15; }
  } else if (s.mode === 'down') {
    /* flat on your back, then up on your hands and feet */
    const rise = smooth(1 - clamp(s.downT / 0.6, 0, 1));
    q.lay = (1 - rise) * 1.45; q.hipY = mix(0.2, 0.74, rise); q.lean = -0.5 * Math.sin(rise * Math.PI); q.mouth = rise < 0.5 ? 'open' : 'grit'; q.wide = 1 - rise;
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * mix(0.62, 0.37, rise), mix(0.18, -0.02, rise), 0.04], f: [d, 0, 0], b: [0, 0, 1], curl: 0.1, pole: [d, 0, 1] }; F[i].p = [d * mix(0.3, 0.14, rise), 0.11 + (1 - rise) * 0.04, mix(-0.3, 0, rise)]; }
  } else if (s.mode === 'climb') {
    q.hipY = 0.66; q.lean = -0.1; q.twist = s.sway * 0.22; q.roll = s.sway * 0.1; q.head = 0.42; q.turn = -s.sway * 0.2; q.mouth = 'grit'; q.wide = s.stamina < 0.25 ? 1 : 0;
  } else if (s.mode === 'rope') {
    q.lean = 0.06; q.head = 0.3; q.mouth = 'grit';
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.05, 0.36 + d * 0.11 + sn * d * 0.11, -0.3], f: [-d, 0, -0.3], b: [0, 0, 1], curl: 1, pole: [d, -0.6, 0.2] }; F[i].p = [d * 0.05, 0.34 - d * 0.07 - sn * d * 0.14, -0.3]; F[i].pole = [d * 0.8, 0.3, -1]; }
  } else if (s.mode === 'swim') {
    const flat = Math.hypot(s.f, s.s), going = flat > 0.8 || Math.abs(s.vy) > 1.2;
    if (!going) { q.lean = -0.14; q.lift = 0.05; for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, b = a * 1.3 + i * 3.14; H[i] = { p: [d * (0.55 + Math.cos(b) * 0.14), -0.03 + Math.sin(b * 2) * 0.03, -0.14 + Math.sin(b) * 0.17], f: [d * 0.5, 0, -1], b: [0, 1, 0], curl: 0.1, pole: [d * 0.4, -1, 0.4] }; F[i].p = [d * 0.22 + Math.sin(b) * 0.1, 0.24 + Math.cos(b) * 0.13, Math.sin(b * 1.0) * 0.2]; F[i].toe = [0, -0.7, -1]; } }
    else {
      const crawl = !s.under && flat > 3.3, u = ((a * 0.72) / 6.2832 % 1 + 1) % 1;
      q.lean = -1.38; q.lay = 0; q.head = 1.05; q.lift = 0.35; q.mouth = s.under ? 'grit' : 'open';
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        if (crawl) { const th = a * 0.55 + i * Math.PI; H[i] = { p: [d * (0.3 + Math.max(0, -Math.sin(th)) * 0.2), 0.05 + Math.cos(th) * 0.55, -0.1 - Math.sin(th) * 0.33], f: [0, Math.cos(th), -Math.sin(th) - 0.2], b: [0, 0, 1], curl: 0.1, pole: [d, 0, 0.8] }; q.roll = Math.sin(a * 0.55) * 0.3; q.turn = Math.max(0, Math.sin(a * 0.55)) * 0.7; }
        else { const reach = u < 0.3 ? 1 - smooth(u / 0.3) : smooth((u - 0.55) / 0.45), wide = u < 0.55 ? Math.sin(clamp(u / 0.55, 0, 1) * Math.PI) : 0; H[i] = { p: [d * (0.08 + wide * 0.55), mix(0.1, 0.62, reach), -0.2 - (1 - reach) * 0.06], f: [d * wide, 1, -0.2], b: [-d * wide, 0, 1], curl: 0.1, pole: [d, 0, -0.3] }; }
        const kick = crawl ? Math.sin(a * 2.1 + i * Math.PI) * 0.17 : 0, frog = !crawl && u > 0.45 && u < 0.85 ? Math.sin((u - 0.45) / 0.4 * Math.PI) : 0;
        F[i].p = [d * (0.13 + frog * 0.22), 0.11 + frog * 0.34, kick + frog * 0.18]; F[i].toe = [d * frog, -1, -0.25]; F[i].pole = [d * (0.2 + frog), 0, -1];
      }
    }
  }
  if (s.wave) { H[1] = { p: [0.56, 0.56 + Math.sin(t * 9) * 0.04, -0.06], f: [Math.sin(t * 9) * 0.5, 1, 0], b: [0, 0, 1], curl: 0, pole: [1, -0.6, 0.3] }; q.turn = 0; }
  if (s.cheer) { for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * (0.4 + Math.sin(t * 13) * 0.08 * d), 0.72, -0.05], f: [0, 1, 0], b: [0, 0, 1], curl: 0, pole: [d, -0.3, 0.3] }; } q.mouth = 'open'; }
  /* carrying: one hand for a small thing, both arms for a big one */
  if (s.hold) {
    q.holdAt = null;
    if (s.hold.over) { for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.56, OVER - 0.265, -0.02], f: [-d * 0.6, 0.05, -1], b: [0, -1, 0], curl: 0.2, pole: [d, -0.35, 0.15] }; } q.holdAt = [0, OVER, -0.02]; if (s.mode !== 'swim') q.mouth = 'grit'; }
    else if (s.hold.big) { const w = s.hold.r; for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * (w + 0.05), 0.1, -(w + 0.11)], f: [-d * 0.1, 0.05, -1], b: [d, 0, 0], curl: 0.1, pole: [d, -0.5, 0.4] }; } q.holdAt = [0, 0.12, -(w + 0.22)]; q.lean += 0.12; q.mouth = 'grit'; }
    else {
      const ch = s.hold.charge, eat = s.hold.eating;
      H[1] = { p: [mix(0.26, 0.42, ch), mix(0.1, 0.55, ch), mix(-0.36, 0.18, ch)], f: [0, ch, -1 + ch], b: [1, 0, 0], curl: 0.65, pole: [1, -0.6, 0.4] };
      if (eat) { H[1].p = [0.06, 0.44 + Math.sin(t * 17) * 0.025, -0.34]; H[1].f = [-0.5, 0.6, -0.3]; q.mouth = Math.sin(t * 17) > 0 ? 'open' : 'smile'; }
      q.holdHand = 1;
    }
  }
  return q;
}

/* how high above the chest a carried friend lies */
const OVER = 1.58;
/* s: where they are and what they are doing. Returns where a held thing should be drawn */
function drawPerson(who, s, dt) {
  const set = sets[who.colour], q = targets(s);
  /* ease everything, so no pose ever snaps */
  const want = [q.hipY, q.lean, q.roll, q.twist, q.lay, q.lift, q.head, q.turn];
  for (const h of q.hands) want.push(...h.p, ...norm(h.f), ...norm(h.b), ...h.pole, h.curl);
  for (const f of q.feet) want.push(...f.p, ...norm(f.toe), ...f.pole);
  if (!who.pose) who.pose = want.slice();
  const quick = s.mode === 'walk' || s.mode === 'crouch' ? 20 : 13, e = 1 - Math.exp(-quick * dt);
  for (let i = 0; i < want.length; i++) who.pose[i] += (want[i] - who.pose[i]) * e;
  let n = 0; const take = c => who.pose.slice(n, n += c), [hipY, lean, roll, twist, lay, lift, head, turn] = take(8);
  const hands = q.hands.map(() => ({ p: take(3), f: take(3), b: take(3), pole: take(3), curl: take(1)[0] })), feet = q.feet.map(() => ({ p: take(3), toe: take(3), pole: take(3) }));
  /* the backpack and hair lag behind when you drop or land */
  const vy = dt > 0 ? (s.y - who.lastY) / dt : 0; who.lastY = s.y;
  const acc = clamp(vy - who.vy, -6, 6); who.vy = vy; who.bounceV += (-acc * 0.12 - who.bounce * 90 - who.bounceV * 9) * dt; who.bounce = clamp(who.bounce + who.bounceV * dt, -0.07, 0.07);
  const bob = s.mode === 'walk' ? -Math.abs(Math.sin(s.phase)) * 0.018 * s.k : 0;

  const lying = clamp(-lean / 1.38, 0, 1);
  const shove = s.base || s.grips ? [0, 0, 0] : who.push;
  const base = s.base || M(move(s.x + shove[0], s.y + shove[1] + Math.sin(clamp(lay, 0, 1.5708)) * 0.42 + lift + (s.mode === 'swim' ? lying * 0.45 : 0), s.z), ry(s.face), rx(lay), move(0, s.mode === 'down' ? lay * 0.12 : 0, s.mode === 'rope' ? 0.3 : 0));
  const hips = M(base, move(0, hipY, s.mode === 'swim' ? lying * 0.3 : 0), rx(lean), rz(roll));
  const chest = M(hips, ry(twist), move(0, -0.02, 0));
  trunk(hips, twist, set.look);
  draw(set.hips, hips); draw(set.torso, chest); draw(set.pack, M(chest, move(0, who.bounce + bob, 0), rz(who.bounce * 0.6), size(1, 1, 1)));
  /* head */
  const hm = M(chest, move(0, 0.55, -0.01), ry(clamp(turn - twist * 0.5, -0.9, 0.9)), rx(head), rz(Math.sin(s.t * 1.7) * 0.015 + who.bounce * 0.5));
  draw(set.head, hm); draw(set.helmet, M(hm, move(0, who.bounce * 0.22, 0)));
  who.blink -= dt; if (who.blink < -0.13) who.blink = 1.4 + Math.random() * 3.6;
  const push = [Math.sin(s.face - (who.lastFace === undefined ? s.face : who.lastFace)) * 7, -vy * 0.035]; who.lastFace = s.face;
  for (let i = 0; i < 2; i++) { who.lookV[i] += ((push[i] - who.look[i]) * 55 - who.lookV[i] * 7) * dt; who.look[i] = clamp(who.look[i] + who.lookV[i] * dt, -1, 1); }
  const shut = who.blink < 0 ? 1 : s.tired ? 0.45 : 0, wide = q.wide;
  for (const x of [-1, 1]) {
    const e_ = M(hm, move(x * 0.108, 0.305, -0.256), size(1 + wide * 0.18));
    draw(eye, e_);
    draw(pupil, M(e_, move(who.look[0] * 0.022 - x * 0.006 * (1 - wide), who.look[1] * 0.025, -0.043), size(1 - wide * 0.35)));
    if (shut > 0) draw(lid, M(e_, move(0, 0.086 * (1 - shut), -0.012), size(1, shut, 1)));
    draw(brow, M(hm, move(x * 0.112, 0.408 + wide * 0.02 + (q.mouth === 'grit' ? -0.016 : 0), -0.29), rz(x * (q.mouth === 'grit' ? 0.3 : wide ? -0.3 : -0.04)), ry(x * -0.25)));
  }
  draw(MOUTHS[q.mouth], M(hm, move(0, q.mouth === 'open' ? 0.108 : 0.118, q.mouth === 'open' ? -0.268 : -0.277)));
  /* where everything ended up, so it can be checked for going inside things */
  const J = who.j = { head: at(hm, 0, 0.3, 0), chest: at(chest, 0, 0.3, 0), hips: at(hips, 0, 0, 0), pack: at(chest, 0, 0.25, 0.36 + who.bounce), wrists: [], ankles: [] };
  /* arms and legs */
  const scale = 1.42;
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, shoulder = at(chest, d * 0.205, 0.41, 0), h = hands[i];
    let wrist = at(chest, h.p[0], h.p[1] + 0.02, h.p[2]), fingers = dir(chest, h.f[0], h.f[1], h.f[2]), back = dir(chest, h.b[0], h.b[1], h.b[2]), curl = h.curl, pole = dir(chest, h.pole[0], h.pole[1], h.pole[2]);
    if (s.grips) { const g = s.grips[i], nn = s.normal, tt = [nn[2], 0, -nn[0]]; wrist = [g.cur[0] + nn[0] * 0.05, g.cur[1] - 0.07, g.cur[2] + nn[2] * 0.05]; fingers = [-nn[0] * 0.4, 1, -nn[2] * 0.4]; back = nn; curl = g.t < 1 ? 0 : 0.65; pole = [tt[0] * d + nn[0] * 0.5, -0.6, tt[2] * d + nn[2] * 0.5]; }
    J.wrists.push(moves.arm(shoulder, wrist, pole, fingers, back, d, curl, scale, set.look));
  }
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, hip = at(hips, d * 0.105, -0.035, 0), f = feet[i];
    let ankle = at(base, f.p[0], f.p[1], f.p[2]), toe = dir(base, f.toe[0], f.toe[1], f.toe[2]), pole = dir(base, f.pole[0], f.pole[1], f.pole[2]);
    if (s.mode === 'swim') { ankle = at(hips, f.p[0], f.p[1] - 0.74, f.p[2]); toe = dir(hips, f.toe[0], f.toe[1], f.toe[2]); pole = dir(hips, f.pole[0], f.pole[1], f.pole[2]); }
    if (s.grips) { const g = s.grips[2 + i], nn = s.normal, tt = [nn[2], 0, -nn[0]]; ankle = [g.cur[0] + nn[0] * 0.1, g.cur[1] + 0.02, g.cur[2] + nn[2] * 0.1]; toe = [-nn[0], 0, -nn[2]]; pole = [tt[0] * d * 1.4 + nn[0] * 0.5, 0.35, tt[2] * d * 1.4 + nn[2] * 0.5]; }
    if (!s.base && !s.grips && s.mode !== 'swim') for (let n = 0; n < 2; n++) { const q = probe(ankle[0], ankle[1], ankle[2]); if (q.d >= 0.115) break; const k = 0.115 - q.d; ankle = [ankle[0] + q.nx * k, ankle[1] + q.ny * k, ankle[2] + q.nz * k]; }
    J.ankles.push(ankle); moves.leg(hip, ankle, pole, toe, set.look);
  }
  /* anything now inside rock shoves the whole body clear, a little at a time */
  if (!s.base && !s.grips) {
    const want = [0, 0, 0];
    for (const [p, r] of [[J.head, 0.31], [J.pack, 0.17], [J.chest, 0.2], [J.hips, 0.18]]) { const q = probe(p[0], p[1], p[2]); if (q.d < r) { const k = r - q.d, n = [q.nx, q.ny, q.nz]; for (let c = 0; c < 3; c++) { const v = who.push[c] + n[c] * k; if (Math.abs(v) > Math.abs(want[c])) want[c] = v; } } else for (let c = 0; c < 3; c++) if (q.d < r + 0.06 && Math.abs(who.push[c]) > Math.abs(want[c])) want[c] = who.push[c]; }
    const e2 = 1 - Math.exp(-18 * dt); for (let c = 0; c < 3; c++) who.push[c] = clamp(who.push[c] + (want[c] - who.push[c]) * e2, -0.6, 0.6);
  }
  if (q.holdAt) return at(chest, q.holdAt[0], q.holdAt[1], q.holdAt[2]);
  if (!q.holdHand) return null;
  const w = J.wrists[1], f = norm(dir(chest, ...hands[1].f)), b = norm(dir(chest, ...hands[1].b)), out = (s.hold.r || 0.15) + 0.045;
  return [w[0] + f[0] * 0.13 - b[0] * out, w[1] + f[1] * 0.13 - b[1] * out, w[2] + f[2] * 0.13 - b[2] * out];
}
return { person, drawPerson };
};
})(this);
