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

/* a shape turned about any axis. rows of [radius, how far along, colour]; corners stay crisp unless it is soft */
function turn(o, from, axis, rows, opt) {
  opt = opt || {};
  const a = norm(axis), s = norm(cross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(a, s), seg = opt.seg || 28;
  const side = i => { const p = rows[i], q = rows[i + 1], dr = q[0] - p[0], dh = q[1] - p[1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; };
  const normal = (i, end) => { if (!opt.soft) return side(i); const k = i + end, m = [0, 0]; for (const j of [k - 1, k]) if (j >= 0 && j < rows.length - 1) { const v = side(j); m[0] += v[0]; m[1] += v[1]; } const l = Math.hypot(m[0], m[1]) || 1; return [m[0] / l, m[1] / l]; };
  const at = (row, n, j, col) => { const q = j / seg * 6.2832, c = Math.cos(q), w = Math.sin(q), r = row[0] * (opt.shape ? opt.shape(q, row[1]) : 1), d = [s[0] * c + t[0] * w, s[1] * c + t[1] * w, s[2] * c + t[2] * w]; return { p: [0, 1, 2].map(k => from[k] + d[k] * r + a[k] * row[1]), n: norm([0, 1, 2].map(k => d[k] * n[0] + a[k] * n[1])), c: typeof col === 'function' ? col(q, row[1]) : col, g: opt.glow }; };
  for (let i = 0; i < rows.length - 1; i++) { const n0 = normal(i, 0), n1 = normal(i, 1), col = rows[i][2], far = opt.soft ? rows[i + 1][2] : col;
    for (let j = 0; j < seg; j++) { const A = at(rows[i], n0, j, col), B = at(rows[i], n0, j + 1, col), C = at(rows[i + 1], n1, j + 1, far), D = at(rows[i + 1], n1, j, far); for (const v of [A, B, C, A, C, D]) vert(o, v); } }
}
/* a rounded-off drum: a flat-ended cylinder with its edges bevelled */
const drum = (o, from, axis, r, len, col, bevel, glow) => { const b = bevel === undefined ? Math.min(r, len) * 0.16 : bevel; turn(o, from, axis, [[0.001, 0, col], [r - b, 0, col], [r, b, col], [r, len - b, col], [r - b, len, col], [0.001, len, col]], { glow }); };
const ring = (o, c, axis, R, r, col, glow) => { const a = norm(axis), s = norm(cross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(a, s), pt = i => [0, 1, 2].map(k => c[k] + (s[k] * Math.cos(i / 24 * 6.2832) + t[k] * Math.sin(i / 24 * 6.2832)) * R); for (let i = 0; i < 24; i++) tube(o, pt(i), pt(i + 1), r, r, col, null, glow || 0, 8); };
/* rope you can see the twist in: three strands wound round a line of points */
function twisted(o, pts, r, col) {
  const fine = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(...sub(pts[i], pts[i - 1])), n = Math.max(1, Math.ceil(l / 0.012)); for (let k = 0; k < n; k++) fine.push({ p: [0, 1, 2].map(c => mix(pts[i - 1][c], pts[i][c], k / n)), d: norm(sub(pts[i], pts[i - 1])) }); }
  fine.push({ p: pts[pts.length - 1], d: fine[fine.length - 1].d });
  for (let st = 0; st < 3; st++) { let prev = null, far = 0; fine.forEach((q, i) => { if (i) far += Math.hypot(...sub(q.p, fine[i - 1].p)); const s = norm(cross(q.d, [0, 1, 0.001])), t = cross(q.d, s), a = far * 95 + st * 2.094, p = [0, 1, 2].map(c => q.p[c] + (s[c] * Math.cos(a) + t[c] * Math.sin(a)) * r * 0.5); if (prev) tube(o, prev, p, r * 0.6, r * 0.6, col.map(v => v * (0.84 + st * 0.12)), null, 0, 6); prev = p; }); }
}
const stone_bits = o => { for (const [x, y, z, r] of [[0.07, 0.095, -0.05, 0.02], [-0.075, 0.08, 0.06, 0.017], [-0.03, 0.115, 0.01, 0.011]]) ball(o, [x, y, z], [r, r * 0.5, r], [0.82, 0.78, 0.92], W, 0, 8, 6); };
const MESH = {
  rock: part(o => { stone(o, 0.158, 7, [0.6, 0.57, 0.68], false, 0.82); stone_bits(o); }),
  boulder: part(o => { stone(o, 0.35, 3, [0.58, 0.53, 0.66], true, 0.86); for (const [x, y, z, c] of [[-0.09, 0.3, 0.05, [1, 0.85, 0.25]], [0.14, 0.27, 0.06, [1, 0.55, 0.65]], [0.03, 0.3, -0.12, [1, 1, 1]]]) { tube(o, [x, y - 0.06, z], [x, y, z], 0.006, 0.005, [0.3, 0.55, 0.2], null, 0, 6); for (let i = 0; i < 6; i++) ball(o, [x + Math.cos(i * 1.047) * 0.022, y, z + Math.sin(i * 1.047) * 0.022], [0.015, 0.007, 0.015], c, W, 0.25, 8, 6); ball(o, [x, y + 0.006, z], [0.012, 0.012, 0.012], [1, 0.7, 0.1], W, 0.3, 8, 6); } }),
  crystal: part(o => { const base = []; stone(base, 0.11, 11, [0.34, 0.28, 0.44], false, 0.55); for (let i = 0; i < base.length; i += 13) base[i + 1] -= 0.095; for (const v of base) o.push(v);
    shard(o, [0, -0.1, 0], [0.012, 0.19, -0.008], 0.052, [0.4, 0.92, 1]);
    for (const [x, z, h, w, c] of [[0.066, 0.012, 0.1, 0.031, [0.82, 0.52, 1]], [-0.062, 0.022, 0.075, 0.029, [1, 0.56, 0.8]], [0.012, -0.066, 0.055, 0.024, [0.55, 0.75, 1]], [-0.028, 0.064, 0.105, 0.027, [0.45, 1, 0.82]], [0.052, 0.06, 0.035, 0.018, [0.4, 0.92, 1]], [-0.066, -0.042, 0.025, 0.017, [0.82, 0.52, 1]]]) shard(o, [x * 0.55, -0.095, z * 0.55], [x * 1.65, h - 0.02, z * 1.65], w, c); }),
  gold: part(o => { const A = [1, 0.79, 0.16], B = [0.82, 0.54, 0.06], C = [1, 0.92, 0.5], RUBY = [0.95, 0.12, 0.3];          /* the golden idol: a crowned little king of the deep */
    turn(o, [0, -0.2, 0], [0, 1, 0], [[0.001, 0, B], [0.125, 0, B], [0.125, 0.022, A], [0.104, 0.03, C], [0.11, 0.05, B], [0.09, 0.06, B], [0.001, 0.06, B]], { glow: 0.16 });
    turn(o, [0, -0.14, 0], [0, 1, 0], [[0.055, 0, A], [0.092, 0.03, A], [0.1, 0.075, A], [0.082, 0.11, C], [0.092, 0.118, C], [0.08, 0.128, A], [0.055, 0.15, A], [0.045, 0.165, A]], { soft: true, glow: 0.22, seg: 32 });
    turn(o, [0, 0.015, 0], [0, 1, 0], [[0.045, 0, A], [0.082, 0.025, A], [0.085, 0.065, A], [0.064, 0.1, A], [0.001, 0.112, A]], { soft: true, glow: 0.22, seg: 32 });
    turn(o, [0, 0.107, 0], [0, 1, 0], [[0.062, 0, B], [0.07, 0.012, B], [0.066, 0.022, C], [0.001, 0.024, C]], { glow: 0.3 });
    for (let i = 0; i < 6; i++) { const a = i * 1.047 - 1.5708, x = Math.cos(a) * 0.058, z = Math.sin(a) * 0.058; turn(o, [x, 0.127, z], [x, 0.3, z], [[0.015, 0, C], [0.006, 0.032, C], [0.001, 0.045, C]], { seg: 8, glow: 0.35 }); ball(o, [x * 1.2, 0.178, z * 1.2], [0.009, 0.009, 0.009], i % 2 ? [0.3, 0.9, 1] : RUBY, W, 0.6, 8, 6); }
    for (const x of [-1, 1]) { ball(o, [x * 0.03, 0.074, -0.079], [0.017, 0.019, 0.01], [0.3, 0.14, 0.02], W, 0, 10, 8); ball(o, [x * 0.028, 0.076, -0.087], [0.009, 0.01, 0.006], RUBY, W, 0.7, 8, 6); path(o, [[x * 0.052, 0.097, -0.07], [x * 0.03, 0.103, -0.082], [x * 0.01, 0.094, -0.085]], 0.006, B, 0.2, 6); ring(o, [x * 0.088, 0.055, 0], [1, 0, 0], 0.022, 0.006, C, 0.3);
      path(o, [[x * 0.085, -0.035, 0], [x * 0.125, -0.07, -0.03], [x * 0.075, -0.085, -0.088], [x * 0.025, -0.07, -0.103]], 0.021, A, 0.22, 10, 0.016); }
    ball(o, [0, 0.052, -0.087], [0.012, 0.016, 0.012], B, W, 0.2, 10, 8); path(o, [[-0.026, 0.037, -0.077], [0, 0.029, -0.085], [0.026, 0.037, -0.077]], 0.0055, [0.4, 0.2, 0.03], 0, 6);
    ring(o, [0, -0.022, 0], [0, 1, 0], 0.087, 0.008, C, 0.3); ball(o, [0, -0.062, -0.102], [0.027, 0.033, 0.014], RUBY, W, 0.65, 8, 5); ring(o, [0, -0.062, -0.098], [0, 0, 1], 0.033, 0.006, C, 0.3);
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832; ball(o, [Math.cos(a) * 0.113, -0.16, Math.sin(a) * 0.113], [0.007, 0.007, 0.007], C, W, 0.3, 6, 5); } }),
  apple: part(o => { const RED = [0.93, 0.12, 0.14], skin = (q, y) => { const warm = clamp(0.5 + Math.sin(q * 2 + 1) * 0.5 - y * 4, 0, 1), streak = noise(q * 11, y * 9, 2), speck = hash(Math.floor(q * 26), Math.floor(y * 90), 4) > 0.93 ? 1 : 0; return [mix(0.86, 1, warm) * (0.9 + streak * 0.2), mix(0.08, 0.66, warm * warm * streak) + speck * 0.4, 0.12 + speck * 0.2]; };
    turn(o, [0, 0, 0], [0, 1, 0], [[0.001, -0.072, skin], [0.022, -0.09, skin], [0.052, -0.103, skin], [0.088, -0.08, skin], [0.11, -0.032, skin], [0.118, 0.016, skin], [0.108, 0.064, skin], [0.078, 0.095, skin], [0.042, 0.102, skin], [0.015, 0.086, skin], [0.001, 0.072, skin]], { soft: true, seg: 40, glow: 0.05, shape: (q, y) => 1 + Math.cos(q * 5) * 0.022 * (y < -0.05 ? 2.2 : 1) });
    path(o, [[0, 0.07, 0], [0.004, 0.11, 0], [0.018, 0.14, 0.004], [0.038, 0.158, 0.008]], 0.01, [0.45, 0.27, 0.1], 0, 8, 0.007); ball(o, [0.04, 0.16, 0.009], [0.009, 0.006, 0.009], [0.75, 0.6, 0.35], W, 0, 8, 6);
    leaf(o, [0.01, 0.105, 0], [0.105, 0.012, 0.02], [0, 0.008, 0.038], [0, 0.04, 0], [0.34, 0.74, 0.18]); for (let i = 0; i < 4; i++) { const a = i * 1.57; ball(o, [Math.cos(a) * 0.012, -0.096, Math.sin(a) * 0.012], [0.006, 0.01, 0.006], [0.35, 0.22, 0.08], W, 0, 6, 5); }
    ball(o, [-0.058, 0.045, -0.088], [0.019, 0.027, 0.008], [1, 0.82, 0.78], W, 0.55, 10, 8); ball(o, [-0.036, 0.078, -0.072], [0.007, 0.008, 0.005], [1, 0.9, 0.86], W, 0.6, 8, 6); }),
  shroom: part(o => { const STEM = [0.98, 0.93, 0.82], CAP = [0.16, 0.86, 0.78], UNDER = [0.86, 1, 0.94], gill = q => (Math.floor(q * 36 / 6.2832 * 2) % 2 ? [0.96, 1, 0.94] : [0.52, 0.82, 0.76]);
    turn(o, [0, -0.115, 0], [0, 1, 0], [[0.001, 0, [0.7, 0.6, 0.45]], [0.05, 0.004, STEM], [0.058, 0.024, STEM], [0.04, 0.06, STEM], [0.034, 0.11, STEM], [0.04, 0.15, STEM]], { soft: true, shape: (q, y) => 1 + Math.sin(q * 9) * 0.035 });
    turn(o, [0, -0.04, 0], [0, 1, 0], [[0.036, 0.022, STEM], [0.062, 0, STEM], [0.058, -0.008, UNDER], [0.034, 0.012, UNDER]], { shape: q => 1 + Math.sin(q * 11) * 0.06 });
    turn(o, [0, 0.022, 0], [0, 1, 0], [[0.038, 0.012, gill], [0.128, 0, gill]], { seg: 72 });
    turn(o, [0, 0.022, 0], [0, 1, 0], [[0.128, 0, UNDER], [0.14, 0.012, UNDER], [0.134, 0.03, CAP], [0.11, 0.072, CAP], [0.07, 0.103, CAP], [0.032, 0.117, [0.1, 0.66, 0.7]], [0.001, 0.12, [0.1, 0.66, 0.7]]], { soft: true, glow: 0.45, seg: 40 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, k = 0.22 + (i % 5) * 0.18, r = k * 0.12, s_ = 0.008 + (i % 3) * 0.006, y = 0.022 + (k < 0.6 ? 0.118 - k * k * 0.1 : 0.103 - (k - 0.55) * 0.14); ball(o, [Math.cos(a) * r, y, Math.sin(a) * r], [s_, s_ * 0.45, s_], [0.97, 1, 0.98], W, 0.85, 10, 8); }
    for (const [x, z, h] of [[0.066, 0.03, 0.035], [-0.058, -0.046, 0.022]]) { tube(o, [x, -0.112, z], [x * 1.1, -0.112 + h, z * 1.1], 0.009, 0.007, STEM, null, 0.15, 8); ball(o, [x * 1.1, -0.11 + h, z * 1.1], [0.024, 0.016, 0.024], CAP, W, 0.6, 12, 8); } }),
  /* lies along x, the lit end towards +x */
  /* lies along x, the lit end towards +x */
  flare: part(o => { const RED = [0.93, 0.18, 0.17], Y = [1, 0.86, 0.3], DARK = [0.22, 0.18, 0.28], PAPER = [0.97, 0.93, 0.82];
    drum(o, [-0.115, 0, 0], [1, 0, 0], 0.037, 0.19, RED);
    for (const x of [-0.1, -0.072, 0.04]) drum(o, [x, 0, 0], [1, 0, 0], 0.0395, 0.013, Y, 0.003);
    turn(o, [-0.048, 0, 0], [1, 0, 0], [[0.0385, 0, PAPER], [0.0385, 0.068, PAPER]]);
    for (let i = 0; i < 6; i++) drum(o, [-0.04 + i * 0.011, 0.0375, -0.006], [0.35, 0, 1], 0.0022, 0.016, i % 2 ? DARK : RED);
    drum(o, [0.072, 0, 0], [1, 0, 0], 0.044, 0.046, DARK, 0.006); for (let i = 0; i < 12; i++) { const a = i * 0.5236; tube(o, [0.076, Math.cos(a) * 0.044, Math.sin(a) * 0.044], [0.114, Math.cos(a) * 0.044, Math.sin(a) * 0.044], 0.004, 0.004, [0.34, 0.3, 0.42], null, 0, 5); }
    drum(o, [0.116, 0, 0], [1, 0, 0], 0.028, 0.012, [0.75, 0.78, 0.86], 0.003); drum(o, [0.126, 0, 0], [1, 0, 0], 0.019, 0.014, [1, 0.6, 0.14], 0.006, 0.6);
    drum(o, [-0.134, 0, 0], [1, 0, 0], 0.041, 0.021, [0.7, 0.1, 0.12], 0.008); ring(o, [-0.15, 0, 0], [0, 0, 1], 0.018, 0.005, PAPER); }),
  flame: part(o => { lathe(o, [[0, -0.075], [0.05, -0.045], [0.058, 0], [0.032, 0.055], [0, 0.11]], 18, k => [1, mix(0.62, 0.2, k), mix(0.25, 0.08, k)], { glow: 1, lobes: 4, deep: 0.16 }); lathe(o, [[0, -0.052], [0.028, -0.028], [0.031, 0.004], [0.015, 0.036], [0, 0.062]], 14, () => [1, 0.96, 0.7], { glow: 1 }); }),
  lantern: part(o => { const C = [1, 0.68, 0.14], C2 = [0.78, 0.46, 0.08], D_ = [0.3, 0.22, 0.34], GLASS = [1, 0.95, 0.62];
    turn(o, [0, -0.128, 0], [0, 1, 0], [[0.001, 0, C2], [0.09, 0, C2], [0.094, 0.012, C], [0.078, 0.02, C], [0.072, 0.036, C2], [0.085, 0.044, C], [0.078, 0.054, C], [0.001, 0.054, D_]]);
    turn(o, [0, -0.074, 0], [0, 1, 0], [[0.052, 0, GLASS], [0.076, 0.03, GLASS], [0.08, 0.066, GLASS], [0.07, 0.11, GLASS], [0.05, 0.136, GLASS]], { soft: true, glow: 0.9 });
    ball(o, [0, -0.01, -0.076], [0.014, 0.034, 0.008], [1, 0.62, 0.12], W, 1, 10, 8);
    turn(o, [0, 0.062, 0], [0, 1, 0], [[0.001, 0, D_], [0.085, 0, C], [0.09, 0.01, C], [0.07, 0.022, C2], [0.05, 0.042, C], [0.03, 0.048, C2], [0.03, 0.06, C2], [0.001, 0.064, C2]]);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, c = Math.cos(a), s_ = Math.sin(a); path(o, [[c * 0.075, -0.078, s_ * 0.075], [c * 0.092, -0.01, s_ * 0.092], [c * 0.072, 0.064, s_ * 0.072]], 0.0075, D_); ball(o, [c * 0.082, 0.071, s_ * 0.082], [0.009, 0.009, 0.009], GLASS, W, 0.2, 8, 6); ball(o, [c * 0.088, -0.114, s_ * 0.088], [0.01, 0.01, 0.01], [0.95, 0.9, 0.7], W, 0.2, 8, 6); }
    ring(o, [0, -0.012, 0], [0, 1, 0], 0.089, 0.0055, D_); for (let i = 0; i < 8; i++) { const a = i * 0.785; ball(o, [Math.cos(a) * 0.061, 0.093, Math.sin(a) * 0.061], [0.008, 0.008, 0.008], D_, W, 0, 6, 5); }
    path(o, circle([0, 0.118, 0], 0.062, 'z', 24, -0.15, Math.PI + 0.15), 0.0085, D_); drum(o, [-0.028, 0.182, 0], [1, 0, 0], 0.016, 0.056, [0.55, 0.32, 0.16], 0.006); }),
  /* lies along x, the point towards +x */
  /* lies along x, the point towards +x */
  piton: part(o => { const S_ = [0.76, 0.8, 0.92], S2 = [0.48, 0.52, 0.66];
    turn(o, [-0.045, -0.02, 0], [1, 0, 0], [[0.001, 0, S2], [0.027, 0, S2], [0.029, 0.03, S_], [0.022, 0.12, S_], [0.014, 0.16, [0.92, 0.95, 1]], [0.001, 0.2, [0.92, 0.95, 1]]], { seg: 8 });
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) turn(o, [0.01 + i * 0.022, -0.02, s * 0.018], [-0.5, 0, s], [[0.008, 0, S2], [0.001, 0.02, S2]], { seg: 4 });
    drum(o, [-0.062, -0.02, 0], [1, 0, 0], 0.043, 0.02, S2); drum(o, [-0.04, -0.02, 0], [1, 0, 0], 0.033, 0.008, [0.95, 0.3, 0.25], 0.002);
    ring(o, [-0.098, -0.02, 0], [0, 0, 1], 0.04, 0.012, [1, 0.62, 0.12], 0.12); tube(o, [-0.13, -0.004, 0], [-0.104, 0.016, 0], 0.008, 0.008, S_, null, 0, 8);
    path(o, [[-0.128, -0.045, 0.01], [-0.15, -0.075, 0.02], [-0.135, -0.1, 0.03]], 0.009, [0.95, 0.3, 0.25]); }),
  ball: part(o => {
    const cols = [[0.98, 0.26, 0.28], [1, 0.95, 0.9], [0.2, 0.66, 1], [1, 0.8, 0.16], [1, 0.95, 0.9], [0.34, 0.82, 0.32]];
    quads(o, Array.from({ length: 33 }, (_, i) => Array.from({ length: 73 }, (_, j) => { const v = i / 32 * Math.PI, u = j / 72 * 6.2832, d = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], seam = Math.abs((j % 12) - 6) === 6 ? 0.82 : 1; return { p: d.map(x => x * 0.3), n: d, c: (i < 3 || i > 29 ? [1, 0.95, 0.9] : cols[Math.min(5, Math.floor(j / 12))]).map(x => x * seam) }; })));
    path(o, circle([0, 0.287, 0], 0.088, 'y', 30), 0.006, [0.85, 0.82, 0.8]); tube(o, [0, 0.296, 0], [0, 0.318, 0], 0.022, 0.015, [0.9, 0.3, 0.3], null, 0, 12); ball(o, [-0.13, 0.19, -0.19], [0.038, 0.05, 0.02], [1, 1, 1], W, 0.55, 10, 8);
  }),
  coil: part(o => { for (let k = 0; k < 5; k++) twisted(o, circle([0, -0.052 + k * 0.026, 0], 0.145 - Math.abs(k - 2) * 0.013 + (k % 2) * 0.004, 'y', 36, k * 1.3, k * 1.3 + 6.2832), 0.019, ROPE);
    for (const a of [0.5, 2.6, 4.7]) { const x = Math.cos(a) * 0.14, z = Math.sin(a) * 0.14; for (const d of [-0.012, 0, 0.012]) ring(o, [x - Math.sin(a) * d, 0, z + Math.cos(a) * d], [-Math.sin(a), 0, Math.cos(a)], 0.064, 0.0075, [0.93, 0.3, 0.24]); }
    twisted(o, [[0.14, 0.04, 0], [0.19, 0.072, 0.012], [0.235, 0.05, 0.028], [0.265, 0.004, 0.04]], 0.019, ROPE);
    drum(o, [0.265, 0.006, 0.04], [0.45, -0.75, 0.2], 0.026, 0.035, [0.72, 0.76, 0.86]); ring(o, [0.297, -0.047, 0.054], [0, 0, 1], 0.026, 0.008, [1, 0.66, 0.14], 0.1); }),
  bandage: part(o => {          /* a roll of gauze, wound so you can see the layers, with a red cross on a band */
    const CLOTH = [0.98, 0.96, 0.91], EDGE = [0.83, 0.8, 0.72], RED = [0.92, 0.18, 0.22];
    drum(o, [-0.07, 0, 0], [1, 0, 0], 0.084, 0.14, CLOTH, 0.012);
    for (const [x, d] of [[-0.071, -1], [0.071, 1]]) { for (let i = 1; i <= 4; i++) ring(o, [x, 0, 0], [1, 0, 0], 0.016 + i * 0.013, 0.0028, EDGE); drum(o, [x - 0.004, 0, 0], [1, 0, 0], 0.018, 0.008, [0.5, 0.36, 0.24], 0.002); }
    for (const x of [-0.048, 0.048]) ring(o, [x, 0, 0], [1, 0, 0], 0.085, 0.0035, EDGE);
    for (const a of [0, 1.5708, -1.5708]) { const c = Math.cos(a), w = Math.sin(a), at_ = [0, c * 0.084, w * 0.084], up = [0, c, w]; drum(o, at_, up, 0.04, 0.004, [1, 1, 1], 0.001); tube(o, [-0.022, c * 0.09, w * 0.09], [0.022, c * 0.09, w * 0.09], 0.009, 0.009, RED, null, 0.25, 8); tube(o, [0, c * 0.09 + w * 0.022, w * 0.09 - c * 0.022], [0, c * 0.09 - w * 0.022, w * 0.09 + c * 0.022], 0.009, 0.009, RED, null, 0.25, 8); }
    for (let i = 0; i < 6; i++) { const z = 0.03 + i * 0.019, y = -0.084 - Math.sin(i * 0.9) * 0.01, q = [[-0.055, y, z], [0.055, y, z], [0.055, -0.084 - Math.sin((i + 1) * 0.9) * 0.01, z + 0.019], [-0.055, -0.084 - Math.sin((i + 1) * 0.9) * 0.01, z + 0.019]]; for (const k of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) tri(o, q[k[0]], q[k[1]], q[k[2]], CLOTH); } }),
  tank: part(o => {          /* an air bottle: valve wheel, pressure dial, strapped round, with its hose and mouthpiece */
    const Y = [1, 0.78, 0.08], Y2 = [0.86, 0.56, 0.04], K_ = [0.16, 0.14, 0.2], SILVER = [0.78, 0.82, 0.9], RED = [0.92, 0.2, 0.22];
    turn(o, [0, -0.135, 0], [0, 1, 0], [[0.001, 0, K_], [0.078, 0, K_], [0.095, 0.012, K_], [0.095, 0.042, Y2], [0.088, 0.048, Y], [0.088, 0.25, Y2], [0.082, 0.275, Y], [0.055, 0.3, Y], [0.028, 0.31, SILVER], [0.028, 0.33, SILVER], [0.001, 0.33, SILVER]]);
    for (const y of [-0.045, 0.072]) { turn(o, [0, y, 0], [0, 1, 0], [[0.089, 0, K_], [0.096, 0.005, K_], [0.096, 0.03, K_], [0.089, 0.035, K_]]); drum(o, [0, y + 0.017, -0.094], [0, 0, -1], 0.018, 0.01, SILVER, 0.003); }
    turn(o, [0, 0.005, 0], [0, 1, 0], [[0.0892, 0, [0.97, 0.95, 0.9]], [0.0892, 0.05, [0.97, 0.95, 0.9]]]); tube(o, [-0.02, 0.03, -0.093], [0.02, 0.03, -0.093], 0.007, 0.007, RED, null, 0.2, 8); tube(o, [0, 0.012, -0.093], [0, 0.048, -0.093], 0.007, 0.007, RED, null, 0.2, 8);
    drum(o, [0, 0.19, 0], [0, 1, 0], 0.018, 0.04, SILVER); ring(o, [0, 0.238, 0], [0, 1, 0], 0.038, 0.009, RED); for (const a of [0, 1.047, 2.094]) tube(o, [-Math.cos(a) * 0.036, 0.238, -Math.sin(a) * 0.036], [Math.cos(a) * 0.036, 0.238, Math.sin(a) * 0.036], 0.005, 0.005, RED, null, 0, 6);
    drum(o, [-0.015, 0.205, 0], [-1, 0, 0], 0.012, 0.04, SILVER, 0.003); drum(o, [-0.072, 0.205, 0.006], [0, 0, -1], 0.028, 0.016, SILVER); drum(o, [-0.072, 0.205, -0.009], [0, 0, -1], 0.022, 0.003, [1, 1, 1], 0.001); tube(o, [-0.072, 0.205, -0.014], [-0.061, 0.217, -0.014], 0.0025, 0.002, RED, null, 0.2, 5);
    path(o, [[0.015, 0.21, 0], [0.09, 0.225, 0], [0.135, 0.15, 0.012], [0.138, 0.04, 0.03], [0.118, -0.02, 0.046]], 0.011, K_, 0, 8); drum(o, [0.118, -0.018, 0.047], [-0.3, -1, 0.1], 0.024, 0.028, SILVER); drum(o, [0.108, -0.05, 0.05], [-0.3, -1, 0.1], 0.016, 0.022, K_); }),
  fins: part(o => {          /* a pair of flippers: ribbed blades with a foot pocket and heel strap */
    const C_ = [0.08, 0.84, 0.74], C2 = [0.04, 0.58, 0.56], D_ = [0.14, 0.26, 0.34], Y = [1, 0.8, 0.16];
    for (const x of [-0.11, 0.11]) {
      const N = 10, row = i => { const t = i / N, w = 0.038 + 0.062 * Math.pow(t, 0.8), z = 0.035 - t * 0.27, y = 0.004 - t * 0.012; return Array.from({ length: 7 }, (_, j) => { const u = j / 3 - 1; return [x + u * w, y + (j % 2 ? -0.004 : 0.006) + (i === N ? -Math.cos(u * 3.14) * 0.002 : 0), z + (i === N ? Math.abs(u) * -0.03 + 0.02 : 0)]; }); };
      for (let i = 0; i < N; i++) { const a = row(i), b = row(i + 1); for (let j = 0; j < 6; j++) { const col = i >= N - 2 ? Y : j % 2 ? C_ : C2; tri(o, a[j], b[j], b[j + 1], col, W, 0.12); tri(o, a[j], b[j + 1], a[j + 1], col, W, 0.12); const l = p => [p[0], p[1] - 0.006, p[2]]; tri(o, l(a[j]), l(b[j + 1]), l(b[j]), C2); tri(o, l(a[j]), l(a[j + 1]), l(b[j + 1]), C2); } }
      for (const u of [-1, 1]) path(o, Array.from({ length: N + 1 }, (_, i) => row(i)[u < 0 ? 0 : 6]), 0.0085, D_, 0, 7, 0.006);
      turn(o, [x, 0.002, 0.11], [0, 0, -1], [[0.043, 0, D_], [0.052, 0.012, D_], [0.055, 0.06, D_], [0.044, 0.105, D_], [0.001, 0.115, D_]], { soft: true, shape: () => 1 });
      ring(o, [x, 0.002, 0.11], [0, 0, 1], 0.043, 0.008, Y); path(o, [[x - 0.046, 0, 0.1], [x - 0.034, 0, 0.148], [x, 0, 0.162], [x + 0.034, 0, 0.148], [x + 0.046, 0, 0.1]], 0.009, D_); drum(o, [x - 0.052, 0, 0.098], [-1, 0, 0], 0.016, 0.01, Y, 0.003); drum(o, [x + 0.052, 0, 0.098], [1, 0, 0], 0.016, 0.01, Y, 0.003);
    } }),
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
