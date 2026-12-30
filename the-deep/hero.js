'use strict';
/* The Deep: the explorer you play, and your buddy. One detailed body with real joints: every state says where
   the hips, hands and feet should be, and the limbs reach for them. */
(function (root) {
root.DeepHero = function (K, moves) {
const { probe, ball, tube, tri, corner, part, draw, M, size, move, rx, ry, rz, norm, cross, sub, clamp, mix, smooth, hash } = K;
const W = [1, 1, 1], dim = (c, k) => c.map(v => v * k);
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

/* the shape of the body, so that clothes can lie flat on it: a point on it at height y and angle q (front is -1.57) */
const BODYK = [[-0.14, 0.05, 0.06], [-0.11, 0.15, 0.12], [-0.06, 0.205, 0.152], [0.02, 0.212, 0.163], [0.085, 0.198, 0.156], [0.16, 0.201, 0.16], [0.28, 0.238, 0.182], [0.37, 0.262, 0.185], [0.44, 0.25, 0.174], [0.49, 0.205, 0.15], [0.53, 0.13, 0.112], [0.56, 0.08, 0.08], [0.63, 0.072, 0.072]];
function surf(y, q, off) {
  let i = 0; while (i < BODYK.length - 2 && y > BODYK[i + 1][0]) i++;
  const a = BODYK[i], b = BODYK[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), w = mix(a[1], b[1], t), d = mix(a[2], b[2], t);
  return [Math.cos(q) * (w + off), y, Math.sin(q) * (d + off)];
}
/* a flat strap along a path of [height, angle] points: width wide, standing off proud of the cloth */
function ribbon(o, way, width, off, col) {
  const pts = []; for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < 6; k++) pts.push([mix(way[i][0], way[i + 1][0], k / 6), mix(way[i][1], way[i + 1][1], k / 6)]); pts.push(way[way.length - 1]);
  const rows = pts.map((p, i) => {
    const c = surf(p[0], p[1], off + 0.004), a = surf(...pts[Math.max(0, i - 1)], off), b = surf(...pts[Math.min(pts.length - 1, i + 1)], off), n = norm(sub(surf(p[0], p[1], 0.05), surf(p[0], p[1], 0))), along = norm(sub(b, a)), side = norm(cross(n, along));
    const nn = Math.hypot(...n) > 0.5 ? n : [0, 1, 0];
    return { n: nn, v: [-1, -0.72, 0.72, 1].map((s, j) => { const lift = j === 0 || j === 3 ? -off - 0.002 : 0; return [c[0] + side[0] * s * width / 2 + nn[0] * lift, c[1] + side[1] * s * width / 2 + nn[1] * lift, c[2] + side[2] * s * width / 2 + nn[2] * lift]; }) };
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 3; j++) { const A = rows[i], B = rows[i + 1], k = j === 1 ? 1 : 0.7; for (const [r, s] of [[A, j], [A, j + 1], [B, j + 1], [A, j], [B, j + 1], [B, j]]) corner(o, r.v[s], r.n, col.map(v => v * k), W, 0); }
}
/* a rounded flap or pocket lying on the body, centred at height y, angle q */
function patch(o, y, q, width, height, off, col) {
  const e = surf(y, q, 0), r = Math.max(0.06, Math.hypot(e[0], e[2])), N = 8, M_ = 8;
  const at_ = (u, v) => { const round = 1 - Math.pow(Math.max(0, Math.hypot(Math.pow(Math.abs(u), 4), Math.pow(Math.abs(v), 4))), 1), lift = off * Math.min(1, 0.25 + Math.max(0, round) * 3); const squash = Math.sqrt(1 - 0.18 * u * u * v * v); return surf(y + v * height / 2 * squash, q + u * squash * width / 2 / r, lift); };
  for (let i = 0; i < N; i++) for (let j = 0; j < M_; j++) { const u = i / N * 2 - 1, v = j / M_ * 2 - 1, A = at_(u, v), B = at_(u + 2 / N, v), C = at_(u + 2 / N, v + 2 / M_), D = at_(u, v + 2 / M_); let n = norm(cross(sub(C, A), sub(D, B))); const out = [A[0], 0, A[2]]; if (n[0] * out[0] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]]; const edge = Math.abs(u + 1 / N) > 0.75 || Math.abs(v + 1 / M_) > 0.75 ? 0.82 : 1; for (const p of [A, B, C, A, C, D]) corner(o, p, n, col.map(x => x * edge), W, 0); }
}
/* one of each crew colour: [jacket, jacket shade, trousers, helmet, pack] */
const COLOURS = [
  [[1, 0.72, 0.1], [0.85, 0.54, 0.06], [0.1, 0.52, 0.6], [0.95, 0.27, 0.2], [0.88, 0.3, 0.22]],
  [[0.24, 0.68, 0.95], [0.12, 0.48, 0.78], [0.4, 0.28, 0.55], [1, 0.82, 0.2], [0.2, 0.62, 0.36]],
  [[0.4, 0.8, 0.28], [0.26, 0.6, 0.18], [0.34, 0.26, 0.2], [1, 0.95, 0.9], [0.16, 0.45, 0.62]],
  [[1, 0.46, 0.62], [0.82, 0.28, 0.45], [0.2, 0.22, 0.42], [0.3, 0.85, 0.8], [0.95, 0.75, 0.2]],
  [[0.64, 0.46, 0.95], [0.46, 0.3, 0.75], [0.16, 0.36, 0.32], [1, 0.56, 0.16], [0.9, 0.9, 0.96]]
];
const sets = COLOURS.map(([JACKET, SHADE, TROUSERS, HELM, PACK]) => {
  return {
    /* the belt, pockets, zip, collar, scarf and straps: all flat on the body, and bent with it */
    worn: (() => {
      const o = [], BELT = [0.24, 0.17, 0.22], SCARF = [0.93, 0.25, 0.3], F = -1.5708;
      /* belt, buckle, pouches, chalk bag, carabiner */
      ribbon(o, Array.from({ length: 33 }, (_, i) => [0.085, i / 32 * 6.2832]), 0.058, 0.012, BELT);
      patch(o, 0.085, F, 0.095, 0.07, 0.03, BRASS); patch(o, 0.085, F, 0.045, 0.028, 0.04, BELT);
      for (const x of [-1, 1]) { patch(o, 0.04, F + x * 0.92, 0.085, 0.105, 0.045, LEATHER); patch(o, 0.083, F + x * 0.92, 0.098, 0.04, 0.056, dim(LEATHER, 1.3)); patch(o, 0.07, F + x * 0.92, 0.02, 0.02, 0.066, BRASS); }
      patch(o, -0.02, 1.5708 - 0.45, 0.11, 0.12, 0.055, [0.94, 0.92, 0.84]); patch(o, 0.035, 1.5708 - 0.45, 0.12, 0.028, 0.064, PACK);
      loop(o, [0.165, -0.005, -0.185], 0.03, 0.012, 0.0085, METAL, 18, 0.045);
      /* zip and pockets */
      ribbon(o, [[0.11, F], [0.2, F], [0.3, F], [0.4, F], [0.5, F]], 0.022, 0.005, DARK);
      for (let i = 0; i < 18; i++) patch(o, 0.12 + i * 0.0215, F + (i % 2 ? 0.022 : -0.022), 0.008, 0.009, 0.008, METAL);
      patch(o, 0.485, F, 0.022, 0.05, 0.016, BRASS);
      for (const x of [-1, 1]) { patch(o, 0.205, F + x * 0.56, 0.12, 0.105, 0.016, dim(JACKET, 0.93)); patch(o, 0.262, F + x * 0.56, 0.135, 0.038, 0.026, SHADE); patch(o, 0.257, F + x * 0.56, 0.026, 0.026, 0.034, BRASS); ribbon(o, [[0.11, F + x * 1.35], [0.2, F + x * 1.33], [0.3, F + x * 1.3], [0.37, F + x * 1.3]], 0.012, 0.004, SHADE); }
      ribbon(o, Array.from({ length: 33 }, (_, i) => [0.115, i / 32 * 6.2832]), 0.028, 0.006, SHADE);
      /* shoulder straps: up the back, over the top and down the front, then a strap across the chest */
      for (const x of [-1, 1]) { const front = F + x * 0.6, back = 1.5708 - x * 0.6; ribbon(o, [[0.13, F + x * 1.15], [0.22, F + x * 0.82], [0.32, front], [0.42, front], [0.49, front + x * 0.05], [0.522, front + x * 0.45], [0.53, F + x * 1.57], [0.515, back - x * 0.3], [0.45, back], [0.32, back]], 0.052, 0.013, DARK); patch(o, 0.34, front, 0.052, 0.05, 0.026, METAL); }
      ribbon(o, [[0.385, F - 0.55], [0.385, F - 0.2], [0.385, F], [0.385, F + 0.2], [0.385, F + 0.55]], 0.024, 0.02, DARK); patch(o, 0.385, F, 0.06, 0.042, 0.034, PACK);
      /* collar and neckerchief */
      for (const x of [-1, 1]) { ribbon(o, [[0.55, F + x * 0.1], [0.52, F + x * 0.55], [0.49, F + x * 0.95]], 0.045, 0.02, SHADE); }
      ribbon(o, Array.from({ length: 33 }, (_, i) => [0.552 + Math.sin(i / 32 * 6.2832) * 0.008, i / 32 * 6.2832]), 0.05, 0.018, SCARF);
      patch(o, 0.515, F + 0.04, 0.06, 0.05, 0.036, SCARF);
      for (const x of [-1, 1]) { const top = surf(0.5, F, 0.034), a = surf(0.405, F + x * 0.36, 0.032), b = surf(0.425, F + x * 0.04, 0.034); tri(o, top, a, b, dim(SCARF, 0.92)); tri(o, top, b, a, dim(SCARF, 0.92)); }
      const list = []; for (let i = 0; i < o.length; i += 13) list.push(o.slice(i, i + 13)); return list;
    })(),
    pack: part(o => {
      const rbox = (x, y, z, c, hf, r) => { const qx = Math.abs(x - c[0]) - hf[0] + r, qy = Math.abs(y - c[1]) - hf[1] + r, qz = Math.abs(z - c[2]) - hf[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
      const melt = (a, b, k) => { const u = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, u) - k * u * (1 - u); };
      const bits = (x, y, z) => ({
        body: rbox(x, y, z, [0, 0.235, 0.292], [0.19, 0.215, 0.108], 0.085),
        lid: rbox(x, y, z, [0, 0.415, 0.305], [0.198, 0.062, 0.128], 0.058),
        front: rbox(x, y, z, [0, 0.17, 0.405], [0.125, 0.088, 0.042], 0.038),
        side: rbox(Math.abs(x), y, z, [0.198, 0.165, 0.292], [0.042, 0.088, 0.074], 0.036)
      });
      const field = (x, y, z) => { const b = bits(x, y, z); return melt(melt(melt(b.body, b.lid, 0.016), b.front, 0.012), b.side, 0.012); };
      K.sculpt(o, field, (x, y, z) => {
        const b = bits(x, y, z), least = Math.min(b.body, b.lid, b.front, b.side);
        let col = y < 0.075 ? LEATHER : least === b.lid ? dim(PACK, 1.2) : least === b.front ? dim(PACK, 0.86) : least === b.side ? dim(PACK, 0.78) : PACK;
        if (Math.abs(b.lid - b.body) < 0.007) col = dim(PACK, 0.55);          /* shadow under the flap */
        return col;
      }, [-0.26, 0.0, 0.16], [0.26, 0.5, 0.47], 0.015);
      const flat = (c, hf, col, r) => K.sculpt(o, (x, y, z) => rbox(x, y, z, c, hf, r), () => col, [c[0] - hf[0] - 0.01, c[1] - hf[1] - 0.01, c[2] - hf[2] - 0.01], [c[0] + hf[0] + 0.01, c[1] + hf[1] + 0.01, c[2] + hf[2] + 0.01], Math.min(hf[0], hf[1], hf[2]) * 0.55);
      for (const x of [-1, 1]) { path(o, [[x * 0.082, 0.478, 0.3], [x * 0.085, 0.474, 0.38], [x * 0.086, 0.43, 0.432], [x * 0.086, 0.35, 0.44]], 0.017, LEATHER, 8); flat([x * 0.086, 0.37, 0.448], [0.032, 0.028, 0.012], BRASS, 0.01); flat([x * 0.086, 0.37, 0.458], [0.015, 0.012, 0.006], DARK, 0.004); }
      path(o, [[-0.098, 0.226, 0.443], [0, 0.232, 0.452], [0.098, 0.226, 0.443]], 0.008, DARK, 6); flat([0.07, 0.216, 0.455], [0.01, 0.018, 0.006], BRASS, 0.004);
      /* a water bottle in one side pocket, a little pickaxe in the other */
      K.sculpt(o, (x, y, z) => melt(Math.max(Math.hypot(x + 0.232, z - 0.29) - 0.046, Math.abs(y - 0.2) - 0.075) - 0.008, Math.max(Math.hypot(x + 0.232, z - 0.29) - 0.018, Math.abs(y - 0.295) - 0.022), 0.02), (x, y) => (y > 0.295 ? DARK : y > 0.215 && y < 0.245 ? [0.95, 0.95, 1] : [0.28, 0.76, 0.88]), [-0.3, 0.11, 0.22], [-0.16, 0.33, 0.36], 0.01);
      tube(o, [0.235, 0.05, 0.285], [0.235, 0.43, 0.305], 0.017, 0.02, [0.74, 0.52, 0.27], null, 0, 12);
      path(o, [[0.235, 0.385, 0.2], [0.235, 0.425, 0.25], [0.235, 0.436, 0.305], [0.235, 0.425, 0.36], [0.235, 0.39, 0.405]], 0.014, METAL, 8); ball(o, [0.235, 0.433, 0.305], [0.03, 0.03, 0.036], dim(METAL, 0.75), null, 0, 14, 10);
      /* the bedroll, strapped on top, with its rolled ends */
      const roll = (x, y, z) => Math.max(Math.hypot(y - 0.555, z - 0.285) - 0.078, Math.abs(x) - 0.205) - 0.006;
      K.sculpt(o, roll, (x, y, z) => { if (Math.abs(Math.abs(x) - 0.105) < 0.02) return LEATHER; if (Math.abs(x) > 0.198) { const r = Math.hypot(y - 0.555, z - 0.285), a = Math.atan2(y - 0.555, z - 0.285); return ((r * 62 - a / 6.2832 + 10) % 1) < 0.45 ? [0.95, 0.86, 0.62] : [0.2, 0.55, 0.5]; } return [0.24, 0.64, 0.57]; }, [-0.22, 0.46, 0.19], [0.22, 0.65, 0.38], 0.011);
      for (const x of [-0.105, 0.105]) flat([x, 0.555, 0.366], [0.026, 0.022, 0.008], BRASS, 0.006);
      /* a coil of rope */
      for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832 + k; pts.push([Math.cos(a) * (0.092 - k * 0.0045), 0.2 + Math.sin(a) * (0.108 - k * 0.0045), 0.452 + k * 0.0085 + Math.sin(a * 2) * 0.005]); } path(o, pts, 0.0125, dim(ROPE, 0.84 + (k % 3) * 0.09), 7); }
      flat([0, 0.312, 0.468], [0.02, 0.034, 0.018], LEATHER, 0.012);
    }),
    look: [JACKET, SHADE, TROUSERS],
    head: part(o => {
      /* the skull and jaw as one shape, wide cheeks and a little chin */
      lathe(o, [[0.015, 0.03, 0.035, -0.075], [0.04, 0.14, 0.14, -0.04], [0.1, 0.235, 0.225, -0.022], [0.18, 0.285, 0.265, -0.012], [0.28, 0.295, 0.28, 0], [0.38, 0.275, 0.265, 0.004], [0.46, 0.22, 0.215, 0.008], [0.52, 0.1, 0.1, 0.01]], 48, v => (v.y > 0.14 && v.y < 0.23 && v.s < -0.55 && Math.abs(v.c) > 0.42 && Math.abs(v.c) < 0.78 ? [mix(SKIN[0], BLUSH[0], 0.6), mix(SKIN[1], BLUSH[1], 0.6), mix(SKIN[2], BLUSH[2], 0.6)] : SKIN));
      tube(o, [0, 0.265, -0.275], [0, 0.205, -0.315], 0.022, 0.04, SKIN, null, 0, 12); ball(o, [0, 0.198, -0.318], [0.058, 0.048, 0.05], SKIN2, null, 0, 20, 14); for (const x of [-1, 1]) ball(o, [x * 0.038, 0.19, -0.3], [0.028, 0.024, 0.026], SKIN2, null, 0, 10, 8);
      for (const x of [-1, 1]) { ball(o, [x * 0.29, 0.25, 0.01], [0.035, 0.088, 0.066], SKIN, null, 0, 18, 14); ball(o, [x * 0.318, 0.247, 0.006], [0.012, 0.055, 0.038], SKIN2, null, 0, 12, 10); ball(o, [x * 0.305, 0.215, -0.02], [0.02, 0.022, 0.018], SKIN, null, 0, 8, 6); }
      /* freckles */
      for (const x of [-1, 1]) for (const [dx, dy] of [[0, 0], [0.028, 0.012], [0.014, -0.018]]) ball(o, [x * (0.125 + dx), 0.205 + dy, -0.262 + dx * 0.5], [0.006, 0.006, 0.004], [0.72, 0.42, 0.28], null, 0, 6, 4);
      /* hair: one thick mop under the helmet, with a fringe, side bits and a shaggy back */
      const locks = [];
      for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; locks.push([t * 0.36, 0.455, -0.2 - (0.25 - t * t) * 0.24, t * 0.43 + 0.03, 0.39 + Math.abs(Math.sin(i * 2.3)) * 0.02, -0.235 - (0.25 - t * t) * 0.19, 0.036, 0.01]); }
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) locks.push([x * 0.25, 0.43 - i * 0.025, -0.06 + i * 0.07, x * 0.29, 0.31 - i * 0.02, -0.065 + i * 0.1, 0.042, 0.011]);
      for (let i = 0; i < 9; i++) { const a = 0.45 + i / 8 * 2.25; locks.push([Math.cos(a) * 0.235, 0.4, Math.sin(a) * 0.23, Math.cos(a) * 0.29, 0.21 - hash(i, 3, 5) * 0.045, Math.sin(a) * 0.29, 0.074, 0.032]); }
      const cap = (px, py, pz, c) => { const x = px - c[0], y = py - c[1], z = pz - c[2], bx = c[3] - c[0], by = c[4] - c[1], bz = c[5] - c[2], t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(x - bx * t, y - by * t, z - bz * t) - mix(c[6], c[7], t); };
      const melt = (a, b, k) => { const u = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, u) - k * u * (1 - u); };
      K.sculpt(o, (x, y, z) => { let d = 1; for (const c of locks) d = melt(d, cap(x, y, z, c), 0.032); return d; }, (x, y, z) => { const s = Math.sin(Math.atan2(z, x) * 26 + y * 40); return s > 0.8 ? HAIR2 : HAIR; }, [-0.38, 0.14, -0.33], [0.38, 0.5, 0.38], 0.014);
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
function trunk(hips, twist, look, worn, top) {
  const N = 40, [JACKET, SHADE, TROUSERS] = look, rings = (top ? TRUNK.filter(r => r[0] <= top).concat([[top + 0.04, 0.228, 0.158], [top + 0.075, 0.19, 0.132], [top + 0.1, 0.13, 0.095], [top + 0.115, 0.06, 0.05], [top + 0.12, 0.002, 0.002]]) : TRUNK).map(([y, w, d], i, all) => {
    const turn = twist * smooth((y - 0.03) / 0.36), ct = Math.cos(turn), st = Math.sin(turn), a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], slope = (b[1] + b[2] - a[1] - a[2]) / 2 / Math.max(0.01, b[0] - a[0]);
    return Array.from({ length: N + 1 }, (_, j) => {
      const q = j / N * 6.2832, c = Math.cos(q), s = Math.sin(q), x = c * w, z = s * d, nn = norm([c / Math.max(0.03, w), -slope / Math.max(0.06, (w + d) / 2), s / Math.max(0.03, d)]);
      const px = x * ct + z * st, pz = -x * st + z * ct, nx = nn[0] * ct + nn[2] * st, nz = -nn[0] * st + nn[2] * ct;
      const col = y > 0.562 ? SKIN : y < 0.07 ? (y < -0.05 ? TROUSERS.map(v => v * 0.85) : TROUSERS) : y < 0.11 || (y > 0.4 && c * c > 0.45) || y > 0.525 ? SHADE : JACKET;
      const over = top && y > top ? Math.min(1, (y - top) / 0.11) : 0;          /* the rounded tops of the shoulders face up */
      return { p: at(hips, px, y, pz), n: norm(dir(hips, nx * (1 - over), mix(nn[1], 1, over), nz * (1 - over))), c: col };
    });
  });
  const out = [], put = v => out.push(v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2], v.c[0], v.c[1], v.c[2], 1, 1, 1, 0);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const A = rings[i][j], B = rings[i][j + 1], C = rings[i + 1][j + 1], D = rings[i + 1][j]; put(A); put(B); put(C); put(A); put(C); put(D); }
  for (let n_ = 0; n_ < worn.length; n_++) { const v = worn[n_]; if (top && v[1] > top - 0.01) continue; const turn = twist * smooth((v[1] - 0.03) / 0.36), ct = Math.cos(turn), st = Math.sin(turn), p = at(hips, v[0] * ct + v[2] * st, v[1], -v[0] * st + v[2] * ct), n = norm(dir(hips, v[3] * ct + v[5] * st, v[4], -v[3] * st + v[5] * ct)); out.push(p[0], p[1], p[2], n[0], n[1], n[2], v[6], v[7], v[8], 1, 1, 1, v[12]); }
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
  } else if (s.mode === 'crawl') {          /* hurt: dragging yourself along on your hands and knees */
    q.hipY = 0.36 + Math.sin(t * 2.6) * 0.012; q.lean = -1.3; q.head = 1.05; q.roll = sn * 0.14 * k; q.mouth = 'grit'; q.wide = 0.3;
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, g = sn * d * k; H[i] = { p: [d * 0.27, 0.46 + g * 0.2, -0.34 + Math.max(0, c * d) * 0.1 * k], f: [-d * 0.12, 1, 0], b: [0, 0, 1], curl: 0.2, pole: [d, -0.4, 0.6] }; F[i].p = [d * 0.19, 0.09, 0.5 - g * 0.16]; F[i].toe = [d * 0.2, -0.5, 1]; F[i].pole = [d * 0.2, -1, -0.5]; }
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
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.13, 0.36 + d * 0.11 + sn * d * 0.11, -0.165], f: [-d * 0.37, 0, -0.93], b: [d * 0.95, 0, 0.3], curl: 1, pole: [d, -0.6, 0.2] }; F[i].p = [d * 0.05, 0.34 - d * 0.07 - sn * d * 0.14, -0.3]; F[i].pole = [d * 0.8, 0.3, -1]; }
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
      const g = s.hold.grip;
      H[1] = { p: [mix(0.27, 0.42, ch), mix(g === 'hang' ? 0.14 : 0.08, 0.55, ch), mix(-0.36, 0.18, ch)], f: [0, ch, -1 + ch], b: g === 'hang' ? [0, 1, 0] : [1, -0.25, 0], curl: g === 'cup' ? 0.45 : 1, pole: [1, -0.6, 0.4] };
      if (eat) { H[1].p = [0.09, 0.42 + Math.sin(t * 17) * 0.025, -0.33]; H[1].f = [-0.7, 0.4, -0.45]; q.mouth = Math.sin(t * 17) > 0 ? 'open' : 'smile'; }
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
  trunk(hips, twist, set.look, set.worn);
  draw(set.pack, M(chest, move(0, who.bounce + bob, 0), rz(who.bounce * 0.6), size(1, 1, 1)));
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
    J.wrists.push(moves.arm(shoulder, wrist, pole, fingers, back, d, curl, scale, set.look, s.mode === 'rope' ? moves.gripGlove(0.05 / scale) : i === 1 && q.holdHand && s.hold.grip ? moves.gripGlove(s.hold.wrap / scale) : null));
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
  const fw = norm(dir(chest, ...hands[1].f)), bk0 = norm(dir(chest, ...hands[1].b)), along = fw[0] * bk0[0] + fw[1] * bk0[1] + fw[2] * bk0[2];
  return { w: J.wrists[1], f: fw, b: norm([bk0[0] - fw[0] * along, bk0[1] - fw[1] * along, bk0[2] - fw[2] * along]), s: scale };
}
/* your own chest and belt, seen when you look down */
function drawChest(who, x, y, z, face) {
  const set = sets[who.colour], hips = M(move(x, y, z), ry(face), rx(-0.04), size(0.95, 0.95, 0.95));
  trunk(hips, 0, set.look, set.worn, 0.4);
  draw(ownTop, hips); draw(shoulders[who.colour], hips);
}
/* round shoulders in your own colour, for the sleeves to grow out of */
const shoulders = COLOURS.map(([JACKET]) => part(o => { for (const x of [-1, 1]) ball(o, [x * 0.178, 0.352, 0], [0.108, 0.098, 0.112], JACKET, null, 0, 28, 20); }));
/* what is on your shoulders: pack straps, the zip and your neckerchief */
const ownTop = part(o => {
  const DARK_ = [0.19, 0.16, 0.25], SCARF = [0.93, 0.25, 0.3];
  for (const x of [-1, 1]) { path(o, [[x * 0.135, 0.25, -0.196], [x * 0.125, 0.38, -0.19], [x * 0.115, 0.47, -0.14], [x * 0.11, 0.515, -0.06], [x * 0.11, 0.522, 0.03], [x * 0.115, 0.48, 0.13], [x * 0.125, 0.4, 0.18]], 0.022, DARK_, 8); block(o, [x * 0.128, 0.34, -0.2], [0.022, 0.026, 0.008], METAL); }
  path(o, [[0, 0.1, -0.163], [0, 0.28, -0.19], [0, 0.42, -0.182], [0, 0.49, -0.12], [0, 0.525, -0.07]], 0.009, DARK_, 6);
  loop(o, [0, 0.522, 0], 0.075, 0.07, 0.026, SCARF, 28); ball(o, [0.012, 0.515, -0.085], [0.032, 0.026, 0.028], SCARF, null, 0, 12, 10);
  tri(o, [0.012, 0.51, -0.1], [-0.045, 0.46, -0.17], [0.01, 0.47, -0.172], SCARF); tri(o, [0.012, 0.51, -0.1], [0.01, 0.47, -0.172], [-0.045, 0.46, -0.17], SCARF);
});
return { person, drawPerson, drawChest };
};
})(this);
