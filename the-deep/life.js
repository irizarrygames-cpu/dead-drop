'use strict';
/* The Deep: the living things and the small stuff. The shark, fish, jellyfish, bats, coral, kelp, the camp gear
   and the waterfall. */
(function (root) {
root.DeepLife = function (K) {
const { SKY, G, ball, tube, tri, corner, part: plain_, inked, upload, draw, M, size, move, rx, ry, rz, norm, cross, sub, probe, sdf, cast, noise, hash, clamp, mix, smooth } = K;
const W = [1, 1, 1], BLACK = [0.04, 0.03, 0.07], WHITE = [0.97, 0.98, 1];
let seed = 41; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/* a smooth curve through a list of rows of numbers, the first number being the position along it */
function curve(rows, z) {
  let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
  const p = j => rows[clamp(i + j, 0, rows.length - 1)], a = p(-1), b = p(0), c = p(1), d = p(2), k = clamp((z - b[0]) / (c[0] - b[0]), 0, 1);
  return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * k + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * k * k + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * k * k * k));
}
/* a skin over a row of ovals: rows of [z, half width, half height, middle height] */
function loft(o, rows, along, round, colour, glow) {
  const z0 = rows[0][0], z1 = rows[rows.length - 1][0];
  const pt = (a, b) => { const z = mix(z0, z1, a / along), r = curve(rows, z), q = b / round * 6.2832, c = Math.cos(q), s = Math.sin(q), r2 = curve(rows, Math.min(z1, z + 0.03)), r1 = curve(rows, Math.max(z0, z - 0.03));
    const slope = ((r2[1] + r2[2]) - (r1[1] + r1[2])) / 0.12;
    return { p: [c * r[1], r[3] + s * r[2], z], n: norm([c / Math.max(r[1], 0.03), s / Math.max(r[2], 0.03), -slope / Math.max(r[1] + r[2], 0.06) * 2]), q: s, c, z }; };
  for (let i = 0; i < along; i++) for (let j = 0; j < round; j++) { const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); for (const v of [a, b, c, a, c, d]) corner(o, v.p, v.n, colour(v), W, glow || 0); }
}
/* a fin: an outline of points, thick at the root and thin at the edge */
function fin(o, pts, thick, colour, glow) {
  const n = pts.length, mid = [0, 1, 2].map(c => pts.reduce((s, p) => s + p[c], 0) / n), face = norm(cross(sub(pts[1], pts[0]), sub(pts[n - 1], pts[0])));
  const smoothed = []; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const t = k / 4, a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; smoothed.push(b.map((_, m) => mix(b[m], 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t), 0.55))); }
  for (const s of [1, -1]) { const top = mid.map((v, c) => v + face[c] * thick * s); for (let i = 0; i < smoothed.length; i++) { const a = smoothed[i], b = smoothed[(i + 1) % smoothed.length], nn = face.map(v => v * s); for (const [p, k] of [[top, 1], [a, 0.86], [b, 0.86]]) corner(o, p, nn, colour.map(v => v * k), W, glow || 0); } }
}

/* ---------- the shark ---------- */
const BACK = [0.25, 0.36, 0.5], BACK2 = [0.16, 0.24, 0.37], BELLY = [0.92, 0.94, 0.97], GUM = [0.55, 0.1, 0.16], INSIDE = [0.24, 0.03, 0.07];
const HULL = [[-2.15, 0.015, 0.012, 0.02], [-1.98, 0.15, 0.1, 0.05], [-1.65, 0.31, 0.22, 0.08], [-1.15, 0.45, 0.4, 0.04], [-0.45, 0.54, 0.57, 0], [0.25, 0.49, 0.54, 0], [0.9, 0.31, 0.36, 0.02], [1.45, 0.15, 0.18, 0.05], [1.95, 0.075, 0.095, 0.07]];
const skin = v => {
  const edge = -0.16 + Math.sin(v.z * 4.2) * 0.07 + (noise(v.z * 6, v.q * 6, v.c * 3) - 0.5) * 0.18, belly = smooth((edge - v.q) / 0.09 + 0.5), stripe = smooth((v.q - 0.55) / 0.4), mott = 0.9 + noise(v.p[0] * 7, v.p[1] * 7, v.p[2] * 7) * 0.22;
  const col = [0, 1, 2].map(i => mix(mix(BACK[i], BACK2[i], stripe) * mott, BELLY[i], belly));
  return col;
};
const onSkin = (z, q, out) => { const r = curve(HULL, z); return [Math.cos(q) * (r[1] + (out || 0)), r[3] + Math.sin(q) * (r[2] + (out || 0)), z]; };
const tooth = (o, at, down, s) => { const a = [at[0] - s * 0.45, at[1], at[2]], b = [at[0] + s * 0.45, at[1], at[2]], c = [at[0], at[1], at[2] - s * 0.45], tip = [at[0], at[1] + down * s * 1.9, at[2] - s * 0.1]; for (const [p, q] of [[a, c], [c, b], [b, a]]) { tri(o, p, q, tip, WHITE, [1.35, 1.35, 1.35]); tri(o, q, p, tip, WHITE, [1.35, 1.35, 1.35]); } };
const part = plain_;
const SHARK = inked(0.028)(o => {
  loft(o, HULL, 96, 48, v => (v.z < -1.12 && v.z > -1.92 && v.q < -0.55 ? INSIDE : skin(v)));
  /* gums and two rows of upper teeth round the mouth */
  for (const [row, s, inset] of [[0, 0.06, 0.006], [1, 0.04, -0.04]]) for (let i = 0; i <= 15; i++) {
    const t = i / 15 * 2 - 1, z = -1.93 + Math.abs(t) * Math.abs(t) * 0.72 + row * 0.07, r = curve(HULL, z), at = [t * (r[1] * 0.83 + inset), r[3] - r[2] * 0.72, z];
    tooth(o, at, -1, s * 1.35 * (1 - Math.abs(t) * 0.35)); ball(o, [at[0], at[1] + 0.012, at[2] + 0.012], [0.026, 0.012, 0.022], GUM, W, 0, 8, 6);
  }
  /* angry eyes with a heavy brow, nostrils, gill slits and a couple of old scars */
  for (const x of [-1, 1]) {
    const z = -1.52, r = curve(HULL, z), e = [x * r[1] * 0.93, r[3] + r[2] * 0.36, z];
    ball(o, e, [0.085, 0.09, 0.095], [1, 0.95, 0.8], W, 0.25, 20, 14); ball(o, [e[0] + x * 0.062, e[1], e[2] - 0.028], [0.038, 0.062, 0.042], BLACK, W, 0, 14, 10); ball(o, [e[0] + x * 0.095, e[1] + 0.025, e[2] - 0.045], [0.012, 0.014, 0.012], WHITE, W, 1, 8, 6);
    tube(o, [e[0] + x * 0.015, e[1] + 0.055, e[2] - 0.15], [e[0] + x * 0.05, e[1] + 0.135, e[2] + 0.08], 0.038, 0.055, BACK2, W, 0, 10);
    ball(o, onSkin(-1.93, x > 0 ? 0.35 : 2.79, 0.004), [0.022, 0.018, 0.035], BLACK, W, 0, 8, 6);
    for (let k = 0; k < 5; k++) { let prev = null; for (let i = 0; i <= 8; i++) { const a = -0.55 + i / 8 * 0.95, q = x > 0 ? a : Math.PI - a, p = onSkin(-0.98 + k * 0.12 + Math.sin(i / 8 * Math.PI) * 0.05, q, 0.004); if (prev) tube(o, prev, p, 0.011, 0.011, [0.09, 0.13, 0.22], W, 0, 5); prev = p; } }
  }
  for (const [z, q, l] of [[-0.25, 0.75, 0.4], [-0.15, 0.62, 0.32], [0.45, 2.5, 0.3]]) { let prev = null; for (let i = 0; i <= 6; i++) { const p = onSkin(z + i / 6 * l, q - i / 6 * 0.22, 0.004); if (prev) tube(o, prev, p, 0.008, 0.008, [0.72, 0.62, 0.68], W, 0, 5); prev = p; } }
  /* fins */
  fin(o, [[0, 0.46, -0.55], [0, 0.86, -0.22], [0, 1.3, 0.3], [0, 0.86, 0.22], [0, 0.6, 0.3], [0, 0.45, 0.45]], 0.055, BACK);
  for (const x of [-1, 1]) {
    fin(o, [[x * 0.38, -0.2, -0.72], [x * 0.95, -0.42, -0.34], [x * 1.45, -0.66, 0.3], [x * 0.88, -0.42, 0.06], [x * 0.4, -0.27, -0.08]], 0.035, BACK);
    fin(o, [[x * 0.22, -0.34, 0.55], [x * 0.55, -0.53, 0.92], [x * 0.2, -0.28, 0.92]], 0.02, BACK);
  }
  fin(o, [[0, 0.3, 1.0], [0, 0.55, 1.34], [0, 0.26, 1.36]], 0.018, BACK); fin(o, [[0, -0.22, 1.05], [0, -0.46, 1.42], [0, -0.17, 1.4]], 0.018, BACK);
  fin(o, [[0, 0.11, 1.78], [0, 0.62, 2.18], [0, 1.18, 2.78], [0, 0.56, 2.42], [0, 0.08, 2.2]], 0.04, BACK);
  fin(o, [[0, 0.02, 1.78], [0, 0.04, 2.2], [0, -0.36, 2.34], [0, -0.66, 2.46], [0, -0.3, 2.04]], 0.03, BACK);
});
/* the lower jaw, hinged at the back of the mouth: built round the hinge */
const HINGE = [0, -0.13, -1.12];
const JAW = inked(0.022)(o => {
  loft(o, [[-0.74, 0.02, 0.02, -0.03], [-0.62, 0.17, 0.07, -0.07], [-0.36, 0.29, 0.11, -0.12], [0.0, 0.34, 0.13, -0.12], [0.16, 0.2, 0.07, -0.1]], 34, 36, v => (v.q > 0.25 ? (v.q > 0.8 ? [0.8, 0.25, 0.3] : INSIDE) : BELLY));
  for (const [row, s] of [[0, 0.05], [1, 0.034]]) for (let i = 0; i <= 13; i++) { const t = i / 13 * 2 - 1, z = -0.69 + t * t * 0.55 + row * 0.07, at = [t * (0.27 - row * 0.05), -0.045 - Math.abs(t) * 0.02, z]; tooth(o, at, 1, s * 1.35 * (1 - Math.abs(t) * 0.3)); ball(o, [at[0], at[1] - 0.012, at[2] + 0.012], [0.022, 0.012, 0.02], GUM, W, 0, 8, 6); }
});
const shark = { open: 0.12, roll: 0, last: 0, phase: 0 };
function drawShark(dt, set, t) {
  const s = G.shark, hunting = s.mode === 'hunt', near = Math.hypot(s.x - G.p.x, s.y - G.p.y - 0.6, s.z - G.p.z);
  const open = hunting ? 0.35 + clamp(1 - (near - 1.5) / 4, 0, 1) * 0.5 + Math.sin(t * 9) * 0.06 : s.mode === 'leave' ? 0.3 + Math.sin(t * 14) * 0.2 : 0.1 + Math.max(0, Math.sin(t * 0.7)) * 0.08;
  shark.open += (open - shark.open) * (1 - Math.exp(-8 * dt));
  let turn = Math.atan2(Math.sin(s.heading - shark.last), Math.cos(s.heading - shark.last)) / Math.max(dt, 0.001); shark.last = s.heading;
  shark.roll += (clamp(turn * 0.22, -0.45, 0.45) - shark.roll) * (1 - Math.exp(-4 * dt));
  shark.phase += dt * (hunting ? 9.5 : 4.2);
  const fish = M(move(s.x, s.y, s.z), ry(s.heading + Math.sin(shark.phase) * 0.05), rz(shark.roll), size(1.18, 1.18, 1.18));
  set(hunting ? 0.42 : 0.3, shark.phase, 1); draw(SHARK, fish);
  set(0, 0, 1); draw(JAW, M(fish, move(HINGE[0], HINGE[1], HINGE[2]), rx(-shark.open)));
  set(0, 0, 0);
}

/* ---------- little fish in schools ---------- */
const smallFish = (body, stripe) => inked(0.007)(o => {
  loft(o, [[-0.17, 0.004, 0.006, 0], [-0.12, 0.028, 0.045, 0], [-0.03, 0.042, 0.075, 0], [0.07, 0.028, 0.048, 0], [0.13, 0.008, 0.017, 0]], 22, 18, v => (Math.abs(v.z + 0.055) < 0.014 || Math.abs(v.z - 0.035) < 0.014 ? stripe : v.q < -0.5 ? body.map(c => mix(c, 1, 0.55)) : body), 0.22);
  fin(o, [[0, 0.008, 0.12], [0, 0.075, 0.215], [0, 0, 0.175], [0, -0.075, 0.215], [0, -0.008, 0.12]], 0.006, stripe, 0.25);
  fin(o, [[0, 0.065, -0.06], [0, 0.125, 0.015], [0, 0.055, 0.05]], 0.004, body, 0.25);
  for (const x of [-1, 1]) { ball(o, [x * 0.028, 0.018, -0.115], [0.014, 0.016, 0.014], WHITE, W, 0.6, 10, 8); ball(o, [x * 0.04, 0.018, -0.12], [0.006, 0.009, 0.008], BLACK, W, 0, 8, 6); }
});
const KINDS = [smallFish([1, 0.55, 0.12], [1, 0.97, 0.9]), smallFish([0.2, 0.72, 1], [0.05, 0.12, 0.45]), smallFish([1, 0.86, 0.15], [0.16, 0.14, 0.22]), smallFish([0.95, 0.36, 0.66], [0.45, 0.1, 0.5])];
const HOMES = [[46, -3, 6, 4], [57, -4, -5, 3.5], [9, -2.6, 2, 3.5], [17, -4.5, -9, 4], [6, -2.2, -8, 2.6], [21, -5.5, 4, 3], [13, -3.2, 10, 3.2]];
const fish = [];
HOMES.forEach((h, k) => { for (let i = 0; i < 16; i++) fish.push({ h, kind: k % KINDS.length, a: rnd() * 6.28, r: 0.3 + rnd() * 0.7, y: rnd() - 0.5, w: (0.35 + rnd() * 0.25) * (k % 2 ? -1 : 1), s: 0.8 + rnd() * 0.6, p: [h[0], h[1], h[2]], look: 0 }); });
function drawFish(dt, set, t) {
  for (const f of fish) {
    const a = f.a + t * f.w * 0.9, R = f.h[3] * f.r;
    const want = [f.h[0] + Math.cos(a) * R + Math.sin(t * 0.2 + f.h[2]) * 1.2, Math.min(-0.5, f.h[1] + f.y * 1.3 + Math.sin(t * 1.3 + f.a) * 0.15), f.h[2] + Math.sin(a) * R];
    /* they scatter from you and from the shark */
    for (const [x, y, z, far] of [[G.p.x, G.p.y + 0.7, G.p.z, 2.4], [G.shark.x, G.shark.y, G.shark.z, 3.4]]) { const dx = want[0] - x, dy = want[1] - y, dz = want[2] - z, d = Math.hypot(dx, dy, dz); if (d < far) { const push = (far - d) / (d || 1); want[0] += dx * push; want[1] = Math.min(-0.45, want[1] + dy * push); want[2] += dz * push; } }
    const k = 1 - Math.exp(-3 * dt), old = f.p.slice(); for (let i = 0; i < 3; i++) f.p[i] += (want[i] - f.p[i]) * k;
    const mx = f.p[0] - old[0], mz = f.p[2] - old[2]; if (Math.hypot(mx, mz) > 1e-4) { const look = Math.atan2(-mx, -mz); f.look += Math.atan2(Math.sin(look - f.look), Math.cos(look - f.look)) * (1 - Math.exp(-9 * dt)); }
    if (Math.hypot(f.p[0] - G.p.x, f.p[2] - G.p.z) > 26) continue;
    set(0.045, t * 14 + f.a * 3, 0); draw(KINDS[f.kind], M(move(f.p[0], f.p[1], f.p[2]), ry(f.look), size(f.s)));
  }
  set(0, 0, 0);
}

/* ---------- jellyfish and bats ---------- */
const JELLY = col => part(o => {
  loft(o, [[-0.2, 0.004, 0.004, 0], [-0.17, 0.11, 0.11, 0], [-0.07, 0.19, 0.19, 0], [0.04, 0.21, 0.21, 0], [0.06, 0.17, 0.17, 0]], 14, 24, v => col.map(c => c * (v.z > 0.03 ? 1.15 : 0.95)), 0.72);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; let prev = [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.05]; for (let k = 1; k <= 7; k++) { const q = [Math.cos(a) * (0.16 - k * 0.012) + Math.sin(k * 1.3 + i) * 0.03, Math.sin(a) * (0.16 - k * 0.012) + Math.cos(k * 1.1 + i) * 0.03, 0.05 + k * 0.095]; tube(o, prev, q, 0.008, 0.006, col, W, 0.6, 5); prev = q; } }
});
const jellyMesh = [JELLY([0.55, 0.9, 1]), JELLY([1, 0.6, 0.9])];
const jellies = [[10, -5, -3], [13, -6.5, 6], [19, -3.5, -11], [8, -4, 9], [24, -5.5, -1], [16, -7, 1.5], [6.5, -3.6, -13]].map((p, i) => ({ p, i }));
const WING = part(o => { fin(o, [[0.02, 0, -0.04], [0.14, 0.03, -0.09], [0.34, 0.02, -0.02], [0.27, 0, 0.04], [0.17, 0, 0.02], [0.12, 0, 0.09], [0.02, 0, 0.05]], 0.006, [0.28, 0.18, 0.36]); });
const BATB = inked(0.008)(o => { ball(o, [0, 0, 0], [0.045, 0.05, 0.075], [0.24, 0.15, 0.3], W, 0, 14, 10); ball(o, [0, 0.025, -0.07], [0.038, 0.036, 0.036], [0.27, 0.17, 0.33], W, 0, 12, 10); for (const x of [-1, 1]) { tri(o, [x * 0.012, 0.05, -0.075], [x * 0.04, 0.05, -0.07], [x * 0.038, 0.105, -0.07], [0.2, 0.12, 0.26]); tri(o, [x * 0.04, 0.05, -0.07], [x * 0.012, 0.05, -0.075], [x * 0.038, 0.105, -0.07], [0.2, 0.12, 0.26]); ball(o, [x * 0.016, 0.033, -0.102], [0.008, 0.008, 0.006], [1, 0.85, 0.3], W, 1, 8, 6); } });
function drawFlyers(set, t) {
  for (const j of jellies) {
    const beat = Math.sin(t * 2.1 + j.i * 1.7), y = j.p[1] + Math.sin(t * 0.35 + j.i) * 0.9 + Math.max(0, beat) * 0.08;
    draw(jellyMesh[j.i % 2], M(move(j.p[0] + Math.sin(t * 0.17 + j.i * 2) * 1.2, Math.min(-0.6, y), j.p[2]), rx(-Math.PI / 2), size(1 - beat * 0.09, 1 - beat * 0.09, 1 + beat * 0.13)));
  }
  for (let i = 0; i < 14; i++) {
    const a = t * (0.35 + (i % 4) * 0.07) + i * 2.4, R = 5 + (i % 5) * 1.6, x = -6 + Math.cos(a) * R, z = -1 + Math.sin(a) * R * 0.75, y = 12.5 + (i % 3) * 0.9 + Math.sin(t * 1.3 + i) * 0.5, flap = Math.sin(t * 13 + i * 2) * 0.75;
    const body = M(move(x, y, z), ry(Math.atan2(Math.sin(a), -Math.cos(a))), size(1.3));
    draw(BATB, body); draw(WING, M(body, rz(flap))); draw(WING, M(body, rz(Math.PI - flap), size(1, -1, 1)));
  }
}

/* ---------- everything that stays put ---------- */
function buildStuff(out, lit, onFloor) {
  const deep = (x, z) => { const y = onFloor(x, z, -1.5); return y !== null && y < -3 ? y : null; };
  /* coral in clumps: branching, round and fan shaped */
  const CORAL = [[1, 0.42, 0.45], [1, 0.62, 0.15], [0.72, 0.4, 0.95], [0.2, 0.85, 0.75], [1, 0.85, 0.3]];
  for (let n = 0; n < 230; n++) {
    const x = 3 + rnd() * 60, z = -20 + rnd() * 38, y = deep(x, z); if (y === null) continue;
    const col = CORAL[n % CORAL.length], L = [0.85, 1.05, 1.2], kind = n % 4;
    if (kind === 0) { const grow = (p, dir, len, r, d) => { const q = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len]; tube(out, p, q, r, r * 0.78, col, L, 0.12, 8); if (d > 0) for (let b = 0; b < 2; b++) grow(q, norm([dir[0] + (rnd() - 0.5) * 1.5, dir[1] + 0.3, dir[2] + (rnd() - 0.5) * 1.5]), len * 0.74, r * 0.72, d - 1); else ball(out, q, [r * 1.4, r * 1.4, r * 1.4], [1, 0.95, 0.85], W, 0.4, 8, 6); }; grow([x, y - 0.1, z], [0, 1, 0], 0.3 + rnd() * 0.3, 0.085, 2); }
    else if (kind === 1) { const r = 0.25 + rnd() * 0.4; ball(out, [x, y + r * 0.3, z], [r, r * 0.75, r], col.map(c => c * 0.85), L, 0.1, 26, 18, 0.16); for (let k = 0; k < 26; k++) { const a = k * 2.4, e = rnd() * 1.3; ball(out, [x + Math.cos(a) * Math.cos(e) * r, y + r * 0.3 + Math.sin(e) * r * 0.75, z + Math.sin(a) * Math.cos(e) * r], [r * 0.09, r * 0.09, r * 0.09], col.map(c => Math.min(1, c * 1.25)), W, 0.2, 7, 5); } }
    else if (kind === 2) for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 1.9, yaw = n, h = 0.55 + rnd() * 0.25, tip = [x + Math.sin(a) * h * Math.cos(yaw), y + Math.cos(a) * h, z + Math.sin(a) * h * Math.sin(yaw)]; tube(out, [x, y - 0.05, z], tip, 0.04, 0.018, col, L, 0.15, 6); for (let j = 1; j < 4; j++) { const m = j / 4, p = [mix(x, tip[0], m), mix(y, tip[1], m), mix(z, tip[2], m)]; tube(out, p, [p[0] + Math.cos(yaw) * 0.11, p[1] + 0.1, p[2] + Math.sin(yaw) * 0.11], 0.016, 0.01, col, L, 0.15, 5); } }
    else for (let k = 0; k < 8; k++) { const px = x + (rnd() - 0.5) * 0.6, pz = z + (rnd() - 0.5) * 0.6, h = 0.2 + rnd() * 0.6; tube(out, [px, y - 0.1, pz], [px, y + h, pz], 0.07, 0.085, col, L, 0.12, 12); ball(out, [px, y + h + 0.02, pz], [0.058, 0.02, 0.058], [0.14, 0.05, 0.16], W, 0, 10, 6); }
  }
  /* starfish and shells */
  for (let n = 0; n < 34; n++) { const x = 0 + rnd() * 26, z = -16 + rnd() * 32, y = onFloor(x, z, -0.2); if (y === null || y > -0.5) continue; const col = CORAL[n % 3], a0 = rnd() * 6; for (let k = 0; k < 5; k++) { const a = a0 + k * 1.2566; tube(out, [x, y + 0.05, z], [x + Math.cos(a) * 0.24, y + 0.03, z + Math.sin(a) * 0.24], 0.055, 0.018, col, [0.9, 1, 1.1], 0.15, 8); ball(out, [x + Math.cos(a) * 0.1, y + 0.1, z + Math.sin(a) * 0.1], [0.018, 0.012, 0.018], [1, 0.9, 0.7], W, 0.3, 6, 4); } }
  /* the ribs of a boat that went down near the chest */
  { const bx = 19.5, bz = -8, y = deep(bx, bz); if (y !== null) { const wood = [0.4, 0.26, 0.17], L = [0.85, 1, 1.2]; tube(out, [bx - 2.4, y + 0.15, bz], [bx + 2.4, y + 0.25, bz + 0.5], 0.14, 0.12, wood, L, 0, 10); for (let i = 0; i < 7; i++) { const x = bx - 2 + i * 0.66, z = bz + i * 0.07; for (const s of [-1, 1]) { let prev = [x, y + 0.2, z]; for (let k = 1; k <= 6; k++) { const a = k / 6 * (i === 2 || i === 5 ? 0.9 : 1.45), q = [x + Math.sin(i + k) * 0.03, y + 0.2 + (1 - Math.cos(a)) * 1.05, z + s * Math.sin(a) * 1.05]; tube(out, prev, q, 0.085 - k * 0.008, 0.08 - k * 0.008, wood, L, 0, 8); prev = q; } } } tube(out, [bx + 0.4, y + 0.2, bz], [bx + 2.2, y + 2.3, bz - 0.9], 0.11, 0.07, wood, L, 0, 10); } }
  /* camp gear: crates, a barrel, bed rolls, a lantern and a pickaxe */
  { const gy = x => onFloor(x[0], x[1], 8), L = p => lit([p[0], (gy(p) || 1) + 1, p[1]]);
    const box = (c, h, col, l) => { const p = i => [c[0] + (i & 1 ? h : -h), c[1] + (i & 2 ? h : -h), c[2] + (i & 4 ? h : -h)]; for (const f of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) { tri(out, p(f[0]), p(f[1]), p(f[2]), col, l); tri(out, p(f[0]), p(f[2]), p(f[3]), col, l); } for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) tube(out, p(a), p(b), h * 0.1, h * 0.1, [0.42, 0.26, 0.12], l, 0, 6); };
    { const at = [-16.4, 4.4], y = gy(at); if (y !== null) { box([at[0], y + 0.34, at[1]], 0.36, [0.72, 0.5, 0.24], L(at)); box([at[0] + 0.1, y + 0.95, at[1] + 0.08], 0.24, [0.78, 0.56, 0.28], L(at)); } }
    { const at = [-17.2, 5.6], y = gy(at); if (y !== null) { tube(out, [at[0], y + 0.1, at[1]], [at[0], y + 0.8, at[1]], 0.33, 0.33, [0.56, 0.34, 0.16], L(at), 0, 20); for (const h of [0.18, 0.72]) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; tube(out, [at[0] + Math.cos(a) * 0.35, y + h, at[1] + Math.sin(a) * 0.35], [at[0] + Math.cos(b) * 0.35, y + h, at[1] + Math.sin(b) * 0.35], 0.025, 0.025, [0.35, 0.37, 0.45], L(at), 0, 6); } } }
    for (const [at, col] of [[[-15.4, 5.6], [0.2, 0.6, 0.7]], [[-15.3, 6.3], [0.85, 0.3, 0.4]]]) { const y0 = gy([at[0] - 0.5, at[1]]), y1 = gy([at[0] + 0.5, at[1]]); if (y0 === null || y1 === null) continue; const on = x => [at[0] + x, mix(y0, y1, x + 0.5) + 0.17, at[1]]; tube(out, on(-0.5), on(0.5), 0.21, 0.21, col, L(at), 0, 18); for (const x of [-0.25, 0.25]) tube(out, on(x - 0.02), on(x + 0.02), 0.222, 0.222, [0.95, 0.85, 0.6], L(at), 0, 18); }
    { const at = [-14.9, 4.9], y = gy(at); if (y !== null) { tube(out, [at[0], y, at[1]], [at[0], y + 1.25, at[1]], 0.05, 0.04, [0.45, 0.3, 0.15], L(at), 0, 8); tube(out, [at[0], y + 1.22, at[1]], [at[0] + 0.3, y + 1.3, at[1]], 0.025, 0.02, [0.3, 0.3, 0.36], L(at), 0, 6); ball(out, [at[0] + 0.3, y + 1.1, at[1]], [0.09, 0.12, 0.09], [1, 0.82, 0.4], W, 1, 16, 12); for (const h of [0.98, 1.22]) tube(out, [at[0] + 0.3, y + h, at[1]], [at[0] + 0.3, y + h + 0.035, at[1]], 0.1, 0.07, [0.3, 0.32, 0.4], L(at), 0, 14); } }
    { const at = [-12.2, 6.1], y = gy(at); if (y !== null) { tube(out, [at[0], y + 0.05, at[1]], [at[0] + 0.55, y + 0.75, at[1] + 0.1], 0.04, 0.035, [0.6, 0.4, 0.2], L(at), 0, 8); tube(out, [at[0] + 0.3, y + 0.92, at[1] + 0.1], [at[0] + 0.55, y + 0.76, at[1] + 0.1], 0.02, 0.06, [0.6, 0.64, 0.74], L(at), 0, 8); tube(out, [at[0] + 0.55, y + 0.76, at[1] + 0.1], [at[0] + 0.76, y + 0.5, at[1] + 0.1], 0.06, 0.015, [0.6, 0.64, 0.74], L(at), 0, 8); } } }
  /* old bones, and roots hanging from the roof */
  for (let n = 0; n < 16; n++) { const x = -26 + rnd() * 24, z = -15 + rnd() * 30, y = onFloor(x, z, 6); if (y === null || y < 0.4) continue; const a = rnd() * 6.28, l = lit([x, y + 0.5, z], 0.9), col = [0.93, 0.9, 0.78], e = [x + Math.cos(a) * 0.42, y + 0.05, z + Math.sin(a) * 0.42]; tube(out, [x, y + 0.05, z], e, 0.03, 0.03, col, l, 0, 8); for (const p of [[x, y + 0.05, z], e]) for (const s of [-1, 1]) ball(out, [p[0] - Math.sin(a) * 0.035 * s, p[1], p[2] + Math.cos(a) * 0.035 * s], [0.042, 0.042, 0.042], col, l, 0, 9, 7); }
}
/* tall kelp, ferns and anemones: the same swaying shape as the grass. each corner: x, height above the ground, z */
function buildGreens(out, lit, onFloor) {
  const leaf = (base, h0, x, z, a, len, w, rise, col, L) => { const dx = Math.cos(a), dz = Math.sin(a); const at = (k, s) => { const wide = Math.sin(Math.min(1, k * 0.92 + 0.08) * Math.PI) * w; return [x + dx * len * k - dz * wide * s, h0 + rise * Math.sin(k * 2.4) * 0.9, z + dz * len * k + dx * wide * s, k]; };
    for (let i = 0; i < 6; i++) { const A = at(i / 6, -1), B = at(i / 6, 1), C = at((i + 1) / 6, 1), D = at((i + 1) / 6, -1); for (const q of [A, B, C, A, C, D]) { const t = 0.72 + q[3] * 0.62; out.push(q[0], q[1], q[2], 0, 1, 0, col[0] * t, col[1] * t, col[2] * t, L[0], L[1], L[2], base); } } };
  /* vines: each one starts inside the rock of the roof, so none of them floats */
  for (let n = 0; n < 250; n++) {
    const lip = n < 70, a = rnd() * 6.2832, x = lip ? SKY.x + Math.cos(a) * (SKY.r + 0.4 + rnd() * 1.8) : -64 + rnd() * 128, z = lip ? SKY.z + Math.sin(a) * (SKY.r + 0.4 + rnd() * 1.8) : -49 + rnd() * 68, t = cast(x, 9, z, 0, 1, 0, 20); if (t < 0) continue;
    const roof = 9 + t + 0.25, len = lip ? 2 + rnd() * 6 : 0.8 + rnd() * 3, L = lip ? [1.1, 1.02, 0.78] : lit([x, roof - 1.5, z], 0.9), col = n % 3 ? [0.26, 0.5, 0.14] : [0.4, 0.62, 0.16];
    let k = 0; for (let h = 0; h < len; h += 0.16, k++) { const sx = Math.sin(h * 2.1 + n) * 0.09, sz = Math.cos(h * 1.6 + n) * 0.09; leaf(roof, -h, x + sx, z + sz, n, 0.035, 0.028, -0.19, col, L); if (k % 2) leaf(roof, -h, x + sx, z + sz, k * 2.4 + n, 0.24, 0.07, -0.08, col, L); }
  }
  for (let n = 0; n < 150; n++) {          /* kelp */
    const x = 2 + rnd() * 62, z = -22 + rnd() * 42, y = onFloor(x, z, -1.2); if (y === null || y > -3) continue;
    const top = Math.min(1.5 + rnd() * 4.5, -y - 0.8), L = lit([x, y + 1, z], 1), col = n % 4 ? [0.3, 0.55, 0.14] : [0.66, 0.5, 0.12];
    for (let h = 0; h < top; h += 0.2) { const sx = Math.sin(h * 1.7 + n) * 0.1, sz = Math.cos(h * 1.3 + n) * 0.1; leaf(y, h, x + sx, z + sz, n + h * 9, 0.34, 0.07, 0.14, col, L); leaf(y, h, x + sx, z + sz, n, 0.05, 0.02, 0.22, col, L); }
  }
  for (let n = 0; n < 520; n++) {          /* ferns on the damp side of the dry ground */
    const x = -64 + rnd() * 70, z = -49 + rnd() * 68, y = onFloor(x, z, 12); if (y === null || y < 0.5 || probe(x, y + 0.05, z).ny < 0.75) continue;
    if (noise(x * 0.3, y * 0.3, z * 0.3) < 0.52) continue;
    const L = lit([x, y + 0.4, z], 0.95), col = n % 3 ? [0.2, 0.55, 0.22] : [0.5, 0.66, 0.16], s = 0.4 + rnd() * 0.55;
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + n; leaf(y, 0, x, z, a, s, s * 0.13, s * 0.62, col, L); }
  }
  for (let n = 0; n < 60; n++) {          /* anemones */
    const x = 3 + rnd() * 23, z = -15 + rnd() * 30, y = onFloor(x, z, -1.5); if (y === null || y > -3) continue;
    const col = n % 2 ? [1, 0.4, 0.66] : [0.45, 0.9, 0.55], L = [1, 1.15, 1.25];
    for (let k = 0; k < 16; k++) { const a = k * 2.4; leaf(y, 0, x + Math.cos(a) * 0.06, z + Math.sin(a) * 0.06, a, 0.2 + rnd() * 0.14, 0.022, 0.36, col, L); }
  }
}

/* ---------- the waterfall coming out of the roof ---------- */
function buildFall(onRoof) {
  const x = 8.5, z = -10.5, top = (onRoof(x, z, 6) || 17) + 0.6, out = [], N = 40, S = 14;
  const pt = (i, j, r) => { const k = i / N, a = j / S * 6.2832, wide = r * (0.6 + k * 0.7); return [x + Math.cos(a) * wide + Math.sin(k * 9) * 0.06, mix(top, K.sea(), k), z + Math.sin(a) * wide, j / S * 3 + r * 7, k]; };
  for (const r of [0.55, 0.3]) for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) for (const q of [pt(i, j, r), pt(i, j + 1, r), pt(i + 1, j + 1, r), pt(i, j, r), pt(i + 1, j + 1, r), pt(i + 1, j, r)]) out.push(...q);
  return { out, x, z };
}
/* fireflies, butterflies and the dust turning in the sunbeam */
const SPECK = part(o => ball(o, [0, 0, 0], [1, 1, 1], [1, 0.94, 0.66], W, 1, 7, 5));
const FLAP = col => part(o => { fin(o, [[0.01, 0, -0.02], [0.08, 0, -0.1], [0.15, 0, -0.06], [0.09, 0, -0.005], [0.12, 0, 0.06], [0.06, 0, 0.085], [0.01, 0, 0.02]], 0.004, col, 0.35); ball(o, [0.085, 0, -0.055], [0.022, 0.007, 0.022], WHITE, W, 0.6, 8, 6); });
const flaps = [FLAP([1, 0.55, 0.1]), FLAP([0.3, 0.75, 1]), FLAP([1, 0.4, 0.7])];
const THORAX = part(o => { tube(o, [0, 0, -0.045], [0, 0, 0.055], 0.012, 0.008, BLACK, W, 0, 8); for (const x of [-1, 1]) tube(o, [0, 0.006, -0.05], [x * 0.03, 0.035, -0.095], 0.003, 0.003, BLACK, W, 0, 5); });
function drawAir(t) {
  for (let i = 0; i < 90; i++) {          /* dust, slowly falling and turning in the light */
    const a = i * 2.4 + t * 0.08 * (i % 2 ? 1 : -1), R = SKY.r * (0.2 + (i % 11) / 11), y = 17 - ((t * (0.12 + (i % 5) * 0.04) + i * 1.7) % 16);
    draw(SPECK, M(move(SKY.x + Math.cos(a) * R, y, SKY.z + Math.sin(a) * R), size(0.011 + (i % 3) * 0.004)));
  }
  for (let i = 0; i < 46; i++) {          /* fireflies */
    const x = -25 + (i * 7.31) % 24, z = -15 + (i * 11.7) % 30, blink = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9);
    draw(SPECK, M(move(x + Math.sin(t * 0.5 + i) * 1.1, 2.3 + Math.sin(t * 0.8 + i * 2) * 0.8, z + Math.cos(t * 0.4 + i * 3) * 1.1), size(0.012 + blink * 0.022)));
  }
  for (let i = 0; i < 9; i++) {          /* butterflies */
    const home = [[-13, 2.6, 2], [-19, 2.8, -10], [-9, 2.4, 9], [-22, 8.6, -4], [-6, 2.3, -5], [-16, 2.7, 11], [-10, 2.5, -8], [-27, 13.3, 7], [28, 4.5, -2]][i];
    const q = tt => [home[0] + Math.sin(tt * 0.7 + i) * 2 + Math.sin(tt * 1.9 + i) * 0.4, home[1] + Math.sin(tt * 2.3 + i * 2) * 0.45, home[2] + Math.cos(tt * 0.53 + i * 2) * 2];
    const p = q(t), n = q(t + 0.1), flap = Math.sin(t * 17 + i) * 1.05 + 0.2, body = M(move(p[0], p[1], p[2]), ry(Math.atan2(-(n[0] - p[0]), -(n[2] - p[2]))), size(1.25));
    draw(THORAX, body); draw(flaps[i % 3], M(body, rz(flap))); draw(flaps[i % 3], M(body, rz(Math.PI - flap), size(1, -1, 1)));
  }
}
return { KINDS, jellyMesh, BATB, WING, SPECK, flaps, THORAX, drawAir, buildStuff, buildGreens, buildFall, drawShark, drawFish, drawFlyers };
};
})(this);
