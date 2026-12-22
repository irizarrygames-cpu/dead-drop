'use strict';
/* every model, built in code. front is -z. uses ball, stick2, xform from the engine and ART materials */
const FUR = [0.085, 0.072, 0.09], FURL = [0.16, 0.13, 0.15], SKIN2 = [0.62, 0.36, 0.18], SKINL = [0.76, 0.5, 0.27], SKIND = [0.36, 0.19, 0.1], GOLD = [1, 0.68, 0.08], GOLDL = [1, 0.86, 0.3], WHITEC = [0.95, 0.94, 0.9], INKC = [0.03, 0.022, 0.035], LEAFG = [0.13, 0.42, 0.12], LEAFD = [0.05, 0.24, 0.13], LEAFL = [0.3, 0.56, 0.14], BARK = [0.34, 0.19, 0.11], DIRT = [0.34, 0.22, 0.14];

/* each friend wears different colours */
let JACKET = [0.075, 0.07, 0.095], PANTSY = [0.98, 0.7, 0.05], PANTSD = [0.7, 0.44, 0.03];
const KITCOLS = [[JACKET, PANTSY, PANTSD], [[0.72, 0.09, 0.08], [0.9, 0.88, 0.82], [0.6, 0.58, 0.55]], [[0.07, 0.2, 0.72], [1, 0.42, 0.04], [0.68, 0.25, 0.02]], [[0.4, 0.1, 0.62], [0.2, 0.76, 0.22], [0.1, 0.48, 0.13]]];
const orb = (m, x, y, z, rx, ry, rz, col, mat, seg) => ball(m, x, y, z, rx, ry, rz, col, mat === undefined ? ART.plain : mat, seg || 14);
const rod2 = (m, a, b, r0, r1, col, mat, seg) => { if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > 0.004) stick2(m, a, b, r0, r1, col, mat === undefined ? ART.plain : mat, seg || 9); };
const block = (m, x, y, z, w, h, d, c, mat, bev) => m.box([x - w / 2, y - h / 2, z - d / 2], [x + w / 2, y + h / 2, z + d / 2], c, mat === undefined ? ART.plain : mat, bev === undefined ? Math.min(w, h, d) * 0.22 : bev);
/* a flat shaded triangle, the normal turned away from `mid` */
function face(m, a, b, c, mid, col, mat) {
  let n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
  const out = [(a[0] + b[0] + c[0]) / 3 - mid[0], (a[1] + b[1] + c[1]) / 3 - mid[1], (a[2] + b[2] + c[2]) / 3 - mid[2]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]];
  m.tri({ p: a, n, c: col, m: mat }, { p: b, n, c: col, m: mat }, { p: c, n, c: col, m: mat });
}
/* a leaf, petal or tuft: two triangles with a fold down the middle */
function leaf(m, base, dir, len, wide, col, mat) {
  const d = norm(dir), side = norm(cross(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (t, s, h) => [0, 1, 2].map(k => base[k] + d[k] * len * t + side[k] * wide * s + up[k] * h);
  const tip = at(1, 0, -len * 0.12), l = at(0.45, 1, 0), r = at(0.45, -1, 0), mid = at(0.5, 0, wide * 0.35), dark = col.map(v => v * 0.72);
  const n = up[1] < 0 ? up.map(v => -v) : up, q = (p, c) => ({ p, n, c, m: mat === undefined ? ART.leaf : mat });
  m.tri(q(base, dark), q(l, col), q(mid, col)); m.tri(q(base, dark), q(mid, col), q(r, dark)); m.tri(q(l, col), q(tip, col), q(mid, col)); m.tri(q(mid, col), q(tip, col), q(r, dark));
}
/* shaggy fur poking out of a rounded shape */
function tufts(m, c, rx, ry, rz, n, len, col, seed, keep) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const u = R() * 6.283, v = Math.acos(2 * R() - 1), nm = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
    if (keep && !keep(nm)) continue;
    const p = [c[0] + nm[0] * rx * 0.93, c[1] + nm[1] * ry * 0.93, c[2] + nm[2] * rz * 0.93];
    const d = [nm[0] * 0.55, nm[1] * 0.3 - 0.85, nm[2] * 0.55 + 0.25];
    leaf(m, p, d, len * (0.6 + R() * 0.8), len * 0.24, col, ART.hair);
  }
}
/* a ring of links: the chain */
function link(m, at, along, r, thick, col, twist) {
  const t = norm(along), a = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(t, a), s = twist ? b : a, N = 7;
  let last = null;
  for (let i = 0; i <= N; i++) { const q = i / N * 6.283, p = [0, 1, 2].map(k => at[k] + t[k] * Math.cos(q) * r * 1.35 + s[k] * Math.sin(q) * r); if (last) rod2(m, last, p, thick, thick, col, ART.gold, 5); last = p; }
}
function chainAlong(m, pts, r, thick) {
  let n = 0, carry = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d); for (; carry < len; carry += r * 1.75) { const t = carry / len; link(m, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], d, r, thick, n % 2 ? GOLD : GOLDL, n % 2 === 1); n++; } carry -= len; }
}

/* ---------- the monkey, in jointed pieces ---------- */
const makeMonkey = () => ({
  torso: part(m => {
    orb(m, 0, 0.36, 0.035, 0.4, 0.33, 0.285, JACKET, ART.cloth, 18);                 /* the back and shoulders of the jacket */
    orb(m, 0, 0.16, 0.01, 0.275, 0.24, 0.225, JACKET, ART.cloth, 16);
    for (const s of [-1, 1]) orb(m, s * 0.31, 0.47, 0.015, 0.19, 0.17, 0.19, JACKET, ART.cloth, 14);
    orb(m, 0, 0.28, -0.14, 0.205, 0.3, 0.17, SKIN2, ART.skin, 16);                    /* chest and belly */
    for (const s of [-1, 1]) { orb(m, s * 0.085, 0.42, -0.255, 0.095, 0.078, 0.055, SKINL, ART.skin, 10); rod2(m, [s * 0.13, 0.58, -0.2], [s * 0.19, 0.3, -0.265], 0.038, 0.03, JACKET, ART.cloth); rod2(m, [s * 0.19, 0.3, -0.265], [s * 0.17, 0.05, -0.215], 0.03, 0.028, JACKET, ART.cloth); rod2(m, [s * 0.12, 0.57, -0.235], [s * 0.175, 0.3, -0.3], 0.008, 0.008, GOLD, ART.gold, 5); rod2(m, [s * 0.175, 0.3, -0.3], [s * 0.155, 0.07, -0.245], 0.008, 0.008, GOLD, ART.gold, 5); }
    for (let i = 0; i < 3; i++) rod2(m, [-0.07, 0.25 - i * 0.075, -0.3], [0.07, 0.25 - i * 0.075, -0.3], 0.007, 0.007, SKIND, ART.skin, 5);
    /* what you see from behind: collar, racing stripes and a gold banana */
    for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 2.6, b = ((i + 1) / 8 - 0.5) * 2.6; if (i < 8) rod2(m, [Math.sin(a) * 0.2, 0.66 - Math.abs(a) * 0.03, Math.cos(a) * 0.14 + 0.02], [Math.sin(b) * 0.2, 0.66 - Math.abs(b) * 0.03, Math.cos(b) * 0.14 + 0.02], 0.045, 0.045, JACKET, ART.cloth); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 5, u = (i + 1) / 5, p = q => [s * (0.42 - q * 0.2), 0.5 - q * 0.34, 0.02 + Math.sin(q * 2.6 + 0.5) * 0.245]; rod2(m, p(t), p(u), 0.018, 0.018, GOLD, ART.gold, 6); }
    for (let i = 0; i < 9; i++) { const t = i / 8, p = [-0.12 + t * 0.24, 0.36 - Math.sin(t * Math.PI) * 0.085 + t * 0.035, 0.315]; orb(m, p[0], p[1], p[2], 0.028 + Math.sin(t * Math.PI) * 0.014, 0.026 + Math.sin(t * Math.PI) * 0.014, 0.02, i % 3 ? GOLD : GOLDL, ART.gold, 8); }
    orb(m, 0.13, 0.41, 0.3, 0.018, 0.022, 0.016, BARK, ART.plain, 6);
    for (const s of [-1, 1]) tufts(m, [s * 0.2, 0.55, 0], 0.16, 0.12, 0.18, 14, 0.1, FUR, 40 + s, n => n[1] > 0.2);
  }),
  hips: part(m => {
    orb(m, 0, 0, 0.02, 0.26, 0.19, 0.225, PANTSY, ART.cloth, 16);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283; rod2(m, [Math.cos(a) * 0.245, 0.095, 0.02 + Math.sin(a) * 0.212], [Math.cos(b) * 0.245, 0.095, 0.02 + Math.sin(b) * 0.212], 0.034, 0.034, INKC, ART.cloth, 6); }
    block(m, 0, 0.095, -0.228, 0.13, 0.1, 0.035, GOLDL, ART.gold); block(m, 0, 0.095, -0.248, 0.07, 0.048, 0.014, INKC);
    for (const s of [-1, 1]) { rod2(m, [s * 0.09, 0.04, 0.228], [s * 0.19, -0.05, 0.2], 0.009, 0.009, PANTSD, ART.cloth, 5); rod2(m, [s * 0.09, 0.04, 0.228], [s * 0.1, -0.08, 0.215], 0.009, 0.009, PANTSD, ART.cloth, 5); }
    rod2(m, [0, 0.07, 0.245], [0, -0.16, 0.16], 0.01, 0.01, PANTSD, ART.cloth, 5);
    chainAlong(m, [[0.19, 0.08, -0.13], [0.27, -0.07, -0.05], [0.25, -0.02, 0.1], [0.18, 0.08, 0.16]], 0.022, 0.0075);
  }),
  head: part(m => {
    orb(m, 0, 0.15, 0.035, 0.265, 0.265, 0.25, FUR, ART.fur, 20);
    orb(m, 0, 0.29, 0.06, 0.175, 0.15, 0.175, FUR, ART.fur, 14);                      /* the peak of the skull */
    for (const s of [-1, 1]) {
      orb(m, s * 0.088, 0.175, -0.155, 0.118, 0.115, 0.092, SKIN2, ART.skin, 14);      /* heart shaped face */
      orb(m, s * 0.283, 0.15, 0.02, 0.055, 0.112, 0.092, SKIN2, ART.skin, 12); orb(m, s * 0.313, 0.148, 0.008, 0.035, 0.068, 0.056, SKIND, ART.skin, 10); orb(m, s * 0.325, 0.135, -0.022, 0.018, 0.028, 0.022, SKIN2, ART.skin, 8);
      orb(m, s * 0.085, 0.178, -0.238, 0.042, 0.046, 0.016, WHITEC, ART.plain, 12); orb(m, s * 0.08, 0.172, -0.253, 0.022, 0.028, 0.01, [0.16, 0.08, 0.02], ART.plain, 10); orb(m, s * 0.072, 0.183, -0.263, 0.007, 0.008, 0.004, WHITEC, ART.glow, 6);
      rod2(m, [s * 0.035, 0.228, -0.245], [s * 0.105, 0.245, -0.235], 0.026, 0.028, FUR, ART.fur); rod2(m, [s * 0.105, 0.245, -0.235], [s * 0.195, 0.218, -0.165], 0.028, 0.016, FUR, ART.fur);
      rod2(m, [s * 0.038, 0.14, -0.232], [s * 0.125, 0.133, -0.228], 0.01, 0.008, SKIND, ART.skin, 5);
      tufts(m, [s * 0.19, 0.09, -0.01], 0.09, 0.12, 0.12, 22, 0.115, FURL, 7 + s, n => n[0] * s > -0.1);
    }
    orb(m, 0, 0.135, -0.205, 0.042, 0.07, 0.055, SKIN2, ART.skin, 10);                /* nose ridge */
    orb(m, 0, 0.012, -0.175, 0.182, 0.125, 0.14, SKINL, ART.skin, 18);                /* muzzle */
    orb(m, 0, 0.058, -0.29, 0.066, 0.038, 0.03, SKIN2, ART.skin, 10);
    for (const s of [-1, 1]) { orb(m, s * 0.032, 0.05, -0.318, 0.019, 0.015, 0.008, INKC, ART.plain, 8); }
    const lip = [[-0.115, -0.022, -0.278], [-0.06, -0.044, -0.305], [0.01, -0.05, -0.315], [0.075, -0.038, -0.302], [0.125, -0.006, -0.272]];
    for (let i = 0; i < lip.length - 1; i++) rod2(m, lip[i], lip[i + 1], 0.0095, 0.0095, INKC, ART.plain, 5);
    orb(m, 0, -0.068, -0.2, 0.11, 0.045, 0.085, SKIN2, ART.skin, 12);                 /* chin */
    tufts(m, [0, 0.36, 0.05], 0.11, 0.08, 0.12, 30, 0.1, FURL, 3, n => n[1] > 0);
    tufts(m, [0, 0.15, 0.04], 0.26, 0.26, 0.245, 60, 0.095, FUR, 11, n => n[2] > 0.15);
  }),
  shades: part(m => {      /* chunky gold shutter shades */
    for (const s of [-1, 1]) {
      const top = [[s * 0.022, 0.243, -0.287], [s * 0.11, 0.252, -0.29], [s * 0.196, 0.242, -0.262]], bot = [[s * 0.022, 0.135, -0.287], [s * 0.098, 0.12, -0.291], [s * 0.182, 0.138, -0.265]];
      for (let i = 0; i < 2; i++) { rod2(m, top[i], top[i + 1], 0.017, 0.017, GOLDL, ART.gold); rod2(m, bot[i], bot[i + 1], 0.012, 0.012, GOLDL, ART.gold); }
      rod2(m, top[0], bot[0], 0.013, 0.013, GOLDL, ART.gold); rod2(m, top[2], bot[2], 0.015, 0.015, GOLDL, ART.gold);
      for (let i = 1; i <= 3; i++) { const t = i / 4; rod2(m, [s * 0.022, 0.243 - 0.108 * t, -0.29], [s * 0.19, 0.242 - 0.104 * t, -0.272], 0.0075, 0.0075, GOLD, ART.gold, 5); }
      orb(m, s * 0.105, 0.188, -0.272, 0.082, 0.052, 0.006, [1, 0.72, 0.1], ART.glow, 10);
      rod2(m, top[2], [s * 0.285, 0.222, -0.09], 0.014, 0.012, GOLD, ART.gold); rod2(m, [s * 0.285, 0.222, -0.09], [s * 0.31, 0.2, 0.06], 0.012, 0.01, GOLD, ART.gold);
    }
    rod2(m, [-0.022, 0.235, -0.29], [0.022, 0.235, -0.29], 0.013, 0.013, GOLDL, ART.gold);
  }),
  chain: part(m => {      /* two ropes of gold and a big medallion */
    const neck = (w, drop, z) => { const pts = []; for (let i = 0; i <= 10; i++) { const a = (i / 10 - 0.5) * 2; pts.push([a * w, 0.6 - (1 - a * a) * drop, -0.17 - (1 - a * a) * z]); } return pts; };
    chainAlong(m, neck(0.23, 0.25, 0.155), 0.031, 0.012); chainAlong(m, neck(0.17, 0.13, 0.13), 0.023, 0.008);
    orb(m, 0, 0.27, -0.345, 0.085, 0.085, 0.026, GOLD, ART.gold, 16); orb(m, 0, 0.27, -0.365, 0.062, 0.062, 0.016, GOLDL, ART.gold, 16);
    for (let i = 0; i < 7; i++) { const t = i / 6; orb(m, -0.038 + t * 0.076, 0.275 - Math.sin(t * Math.PI) * 0.028 + t * 0.012, -0.383, 0.011, 0.011, 0.007, [0.55, 0.3, 0.02], ART.gold, 6); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; orb(m, Math.cos(a) * 0.078, 0.27 + Math.sin(a) * 0.078, -0.366, 0.012, 0.012, 0.012, WHITEC, ART.glow, 6); }
  }),
  upper: part(m => {
    orb(m, 0, -0.02, 0, 0.158, 0.16, 0.158, JACKET, ART.cloth, 14); rod2(m, [0, 0, 0], [0, -0.34, 0], 0.148, 0.115, JACKET, ART.cloth, 12); orb(m, 0, -0.34, 0, 0.118, 0.11, 0.118, JACKET, ART.cloth, 12);
    for (const s of [-1, 1]) { rod2(m, [s * 0.15, -0.02, 0], [s * 0.118, -0.33, 0], 0.014, 0.012, GOLD, ART.gold, 5); }
  }),
  fore: part(m => {
    rod2(m, [0, 0, 0], [0, -0.12, 0], 0.12, 0.128, JACKET, ART.cloth, 12); rod2(m, [0, -0.1, 0], [0, -0.135, 0], 0.138, 0.138, INKC, ART.cloth, 12);
    rod2(m, [0, -0.12, 0], [0, -0.33, 0], 0.112, 0.127, FUR, ART.fur, 12);
    tufts(m, [0, -0.21, 0.02], 0.12, 0.12, 0.12, 40, 0.11, FUR, 23, n => n[2] > -0.4);
    for (let j = 0; j < 2; j++) { const ring = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.283; ring.push([Math.cos(a) * 0.137, -0.285 - j * 0.045, Math.sin(a) * 0.137]); } chainAlong(m, ring, 0.024, 0.01); }
    orb(m, 0, -0.395, -0.005, 0.135, 0.108, 0.13, SKIN2, ART.skin, 14);               /* a great big knuckled fist */
    for (let i = 0; i < 4; i++) { const x = -0.093 + i * 0.062; rod2(m, [x, -0.4, -0.08], [x * 1.05, -0.458, -0.155], 0.038, 0.034, SKIN2, ART.skin); orb(m, x * 1.05, -0.458, -0.155, 0.036, 0.036, 0.036, SKIN2, ART.skin, 8); rod2(m, [x * 1.05, -0.458, -0.155], [x, -0.505, -0.11], 0.031, 0.026, SKIND, ART.skin); }
    rod2(m, [0.11, -0.39, -0.01], [0.13, -0.47, -0.085], 0.046, 0.032, SKIN2, ART.skin);
    orb(m, 0, -0.34, 0.03, 0.115, 0.08, 0.11, FUR, ART.fur, 10);
  }),
  thigh: part(m => { rod2(m, [0, 0.03, 0], [0, -0.25, 0], 0.142, 0.103, PANTSY, ART.cloth, 12); orb(m, 0, -0.25, 0, 0.103, 0.095, 0.103, PANTSY, ART.cloth, 10); for (const s of [-1, 1]) rod2(m, [s * 0.14, 0.0, 0], [s * 0.104, -0.25, 0], 0.014, 0.012, INKC, ART.cloth, 5); }),
  shin: part(m => {
    rod2(m, [0, 0, 0], [0, -0.185, 0], 0.102, 0.088, PANTSY, ART.cloth, 12); rod2(m, [0, -0.17, 0], [0, -0.215, 0], 0.103, 0.103, PANTSD, ART.cloth, 12); rod2(m, [0, -0.2, 0], [0, -0.265, 0], 0.075, 0.075, FUR, ART.fur);
    orb(m, 0, -0.272, -0.065, 0.11, 0.068, 0.165, SKIN2, ART.skin, 12);
    for (let i = -1.5; i <= 1.5; i++) { orb(m, i * 0.052, -0.29, -0.215, 0.03, 0.033, 0.052, SKIND, ART.skin, 8); }
    orb(m, -0.105, -0.29, -0.11, 0.035, 0.035, 0.06, SKIND, ART.skin, 8);
    tufts(m, [0, -0.22, 0], 0.09, 0.05, 0.09, 16, 0.07, FUR, 31);
  })
});
const KITS = KITCOLS.map(k => { [JACKET, PANTSY, PANTSD] = k; return makeMonkey(); });
const MONKEY = KITS[0];
const HIP_Y = 0.56;
/* what every joint is doing. t runs on, k is how strongly */
function monkeyPose(kind, t, k) {
  const P = { y: HIP_Y, lean: -0.38, spin: 0, head: 0.3, headY: 0, arm: [[0.62, 0.2], [0.62, 0.2]], elbow: [0.12, 0.12], leg: [0.5, 0.5], knee: [-0.75, -0.75], chain: 0 };
  if (kind === 'idle') { P.y += Math.sin(t * 2.2) * 0.012; P.lean += Math.sin(t * 2.2) * 0.02; P.headY = Math.sin(t * 0.6) * 0.25; }
  else if (kind === 'walk') { const s = Math.sin(t), c = Math.cos(t); P.lean = -0.7; P.head = 0.62; P.y = 0.53 + Math.abs(c) * 0.035; P.arm = [[0.85 + s * 0.55, 0.16], [0.85 - s * 0.55, 0.16]]; P.elbow = [0.1 + Math.max(0, c) * 0.55, 0.1 + Math.max(0, -c) * 0.55]; P.leg = [0.45 - s * 0.55, 0.45 + s * 0.55]; P.knee = [-0.7 - Math.max(0, -c) * 0.7, -0.7 - Math.max(0, c) * 0.7]; P.chain = s * 0.2; }
  else if (kind === 'sprint') { const s = Math.sin(t), c = Math.cos(t); P.lean = -1.08 + c * 0.2; P.head = 0.95 - c * 0.15; P.y = 0.52 + Math.max(0, s) * 0.2; P.arm = [[1.15 + s * 1.05, 0.14], [1.15 + Math.sin(t - 0.35) * 1.05, 0.14]]; P.elbow = [0.15 + Math.max(0, c) * 0.9, 0.15 + Math.max(0, Math.cos(t - 0.35)) * 0.9]; P.leg = [0.5 - s * 1.0, 0.5 - Math.sin(t - 0.3) * 1.0]; P.knee = [-0.6 - Math.max(0, -c) * 1.2, -0.6 - Math.max(0, -c) * 1.2]; P.chain = -0.5 - s * 0.45; }
  else if (kind === 'jump') { P.lean = -0.45; P.head = 0.35; P.arm = [[2.5, 0.5], [2.5, 0.5]]; P.elbow = [0.5, 0.5]; P.leg = [1.25, 0.5]; P.knee = [-1.7, -1.1]; P.chain = 0.45; }
  else if (kind === 'fall') { P.lean = -0.55; P.arm = [[1.7 + Math.sin(t * 14) * 0.25, 1.15], [1.7 - Math.sin(t * 14) * 0.25, 1.15]]; P.elbow = [0.35, 0.35]; P.leg = [0.7 + Math.sin(t * 11) * 0.2, 0.7 - Math.sin(t * 11) * 0.2]; P.knee = [-1, -1]; P.chain = -0.8; }
  else if (kind === 'roll') { P.y = 0.42; P.lean = -1.3; P.head = -0.5; P.spin = -t; P.arm = [[1.5, 0.25], [1.5, 0.25]]; P.elbow = [1.9, 1.9]; P.leg = [2.1, 2.1]; P.knee = [-2.4, -2.4]; P.chain = 0.2; }
  else if (kind === 'climb') { P.lean = -0.18; P.head = 0.5; for (const i of [0, 1]) { const g = 0.5 + 0.5 * Math.sin(t + i * Math.PI); P.arm[i] = [1.8 + g * 1.1, 0.35]; P.elbow[i] = 1.2 - g; P.leg[i] = 0.7 + (1 - g) * 0.8; P.knee[i] = -1.1 - (1 - g) * 0.8; } }
  else if (kind === 'swing') { P.lean = 0.12 + k * 0.5; P.head = 0.1; P.arm = [[3.0, 0.12], [3.0, 0.12]]; P.elbow = [0.08, 0.08]; P.leg = [0.6 - k, 0.45 - k]; P.knee = [-0.8, -0.95]; }
  else if (kind === 'glide') { P.lean = -0.85 + Math.sin(t * 3) * 0.04; P.head = 0.85; P.arm = [[3.2, 0.35], [3.2, 0.35]]; P.elbow = [0.2, 0.2]; P.leg = [-0.3, -0.55]; P.knee = [-0.4, -0.7]; }
  else if (kind === 'mantle') { const g = Math.sin(Math.min(1, k) * Math.PI); P.lean = -0.4 - g * 0.6; P.arm = [[2.7 - k * 2.2, 0.3], [2.7 - k * 2.2, 0.3]]; P.elbow = [g * 1.4, g * 1.4]; P.leg = [0.4 + g * 1.3, 0.3 + g * 0.6]; P.knee = [-0.6 - g * 1.4, -0.6 - g]; }
  else if (kind === 'brace') { P.y = 0.45; P.lean = -0.95; P.head = 0.85; P.arm = [[1.35, 0.55], [1.35, 0.55]]; P.elbow = [0.1, 0.1]; P.leg = [1.3, 1.3]; P.knee = [-1.8, -1.8]; }
  else if (kind === 'hang') { P.lean = 0.05; P.arm = [[2.9, 0.2], [1.0, 0.8]]; P.elbow = [0.1, 0.7]; P.leg = [0.3 + Math.sin(t * 3) * 0.2, 0.1 - Math.sin(t * 3) * 0.2]; P.knee = [-0.8, -0.6]; }
  return P;
}
/* stretch: how tall and thin (1 = normal). pushes [mesh, matrix] pairs */
function drawMonkey(out, x, y, z, yaw, P, stretch, kit) {
  const K = KITS[kit || 0];
  const wide = 1 / Math.sqrt(stretch);
  let root = M4.chain(M4.trans(x, y, z), M4.ry(yaw), M4.scale(wide, stretch, wide), M4.trans(0, P.y, 0));
  if (P.spin) root = M4.chain(root, M4.rx(P.spin));
  const add = (mesh, m) => out.push([mesh, m]);
  const chest = M4.chain(root, M4.rx(P.lean));
  add(K.hips, M4.chain(root, M4.rx(P.lean * 0.5)));
  add(K.torso, chest);
  const head = M4.chain(chest, M4.trans(0, 0.57, -0.13), M4.ry(P.headY), M4.rx(P.head), M4.scale(1.1, 1.1, 1.1));
  add(K.head, head); add(K.shades, head);
  add(K.chain, M4.chain(chest, M4.trans(0, 0.52, -0.2), M4.rx(P.chain * 0.45), M4.trans(0, -0.52, 0.2)));
  [-1, 1].forEach((s, i) => {
    const sh = M4.chain(chest, M4.trans(s * 0.43, 0.44, -0.02), M4.rz(s * P.arm[i][1]), M4.rx(P.arm[i][0]));
    add(K.upper, sh); add(K.fore, M4.chain(sh, M4.trans(0, -0.34, 0), M4.rx(P.elbow[i])));
    const hip = M4.chain(root, M4.trans(s * 0.17, -0.02, 0.04), M4.rz(s * 0.08), M4.rx(P.leg[i]));
    add(K.thigh, hip); add(K.shin, M4.chain(hip, M4.trans(0, -0.25, 0), M4.rx(P.knee[i])));
  });
  return chest;
}

/* ---------- the goat ---------- */
const GOATW = [0.82, 0.78, 0.68], GOATD = [0.56, 0.5, 0.42];
const GOAT = {
  body: part(m => {
    orb(m, 0, 0.55, 0.06, 0.245, 0.245, 0.39, GOATW, ART.fur, 16); orb(m, 0, 0.58, -0.17, 0.21, 0.23, 0.22, GOATW, ART.fur, 14);
    tufts(m, [0, 0.55, 0.06], 0.25, 0.25, 0.4, 150, 0.13, GOATW, 51, n => n[1] < 0.75);
    rod2(m, [0, 0.66, -0.26], [0, 0.88, -0.45], 0.135, 0.095, GOATW, ART.fur, 12);
    orb(m, 0, 0.93, -0.5, 0.135, 0.13, 0.165, GOATW, ART.fur, 14); rod2(m, [0, 0.91, -0.56], [0, 0.85, -0.67], 0.098, 0.07, GOATW, ART.fur, 12); orb(m, 0, 0.845, -0.685, 0.072, 0.062, 0.05, [0.72, 0.48, 0.42], ART.skin, 10);
    for (const s of [-1, 1]) {
      let last = [s * 0.065, 1.03, -0.48]; for (let i = 1; i <= 6; i++) { const t = i / 6, p = [s * (0.065 + t * 0.13), 1.03 + Math.sin(t * 2.2) * 0.17, -0.48 + t * t * 0.24]; rod2(m, last, p, 0.044 * (1.05 - t * 0.75), 0.044 * (1 - t * 0.75), [0.45, 0.34, 0.22], ART.bark, 8); last = p; }
      rod2(m, [s * 0.11, 0.97, -0.45], [s * 0.27, 0.9, -0.4], 0.05, 0.022, GOATD, ART.fur, 8);
      orb(m, s * 0.102, 0.96, -0.6, 0.034, 0.034, 0.02, [1, 0.75, 0.15], ART.glow, 10); block(m, s * 0.102, 0.96, -0.622, 0.044, 0.012, 0.006, INKC);
      orb(m, s * 0.03, 0.855, -0.725, 0.012, 0.01, 0.006, INKC, ART.plain, 6);
    }
    tufts(m, [0, 0.8, -0.6], 0.04, 0.03, 0.05, 30, 0.13, GOATD, 61, n => n[1] < 0.1);
    rod2(m, [0, 0.66, 0.42], [0, 0.84, 0.52], 0.055, 0.02, GOATW, ART.fur, 8);
    const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283; ring.push([Math.cos(a) * 0.13, 0.76 + Math.sin(a) * 0.05, -0.32 + Math.sin(a) * 0.1]); }
    chainAlong(m, ring, 0.022, 0.008); orb(m, 0, 0.66, -0.43, 0.055, 0.055, 0.02, GOLDL, ART.gold, 10);
  }),
  bags: part(m => {
    for (const s of [-1, 1]) { block(m, s * 0.285, 0.54, 0.1, 0.13, 0.27, 0.34, [0.46, 0.24, 0.11], ART.cloth, 0.06); block(m, s * 0.352, 0.63, 0.1, 0.035, 0.11, 0.33, [0.3, 0.14, 0.07], ART.cloth); block(m, s * 0.378, 0.59, 0.1, 0.02, 0.05, 0.065, GOLD, ART.gold); rod2(m, [s * 0.25, 0.7, 0.1], [0, 0.82, 0.1], 0.025, 0.025, [0.3, 0.14, 0.07], ART.cloth, 6); }
    orb(m, 0, 0.82, 0.12, 0.2, 0.07, 0.18, [0.14, 0.42, 0.44], ART.cloth, 10); rod2(m, [-0.24, 0.85, 0.3], [0.24, 0.85, 0.3], 0.065, 0.065, [0.62, 0.2, 0.16], ART.cloth, 10);
  }),
  leg: part(m => { orb(m, 0, 0, 0, 0.09, 0.11, 0.09, GOATW, ART.fur, 10); rod2(m, [0, 0, 0], [0, -0.18, 0.015], 0.076, 0.052, GOATW, ART.fur, 10); rod2(m, [0, -0.18, 0.015], [0, -0.34, -0.005], 0.048, 0.038, GOATD, ART.fur, 10); rod2(m, [0, -0.33, -0.01], [0, -0.41, -0.02], 0.048, 0.062, [0.12, 0.09, 0.08], ART.bark, 8); })
};
function drawGoat(out, g, t, speed) {
  const root = M4.chain(M4.trans(g.pos[0], g.pos[1], g.pos[2]), M4.ry(g.yaw));
  const bob = speed > 0.5 ? Math.abs(Math.sin(t * 11)) * 0.06 : Math.sin(t * 2) * 0.008;
  const body = M4.chain(root, M4.trans(0, bob, 0), M4.rx(g.hop ? Math.cos(g.hop.t * Math.PI) * 0.45 : g.taut ? 0.25 : 0));
  out.push([GOAT.body, body], [GOAT.bags, body]);
  [[-1, -0.22], [1, -0.22], [-1, 0.3], [1, 0.3]].forEach(([s, z], i) => { const swing = g.hop ? (z < 0 ? 0.9 : -0.9) : speed > 0.5 ? Math.sin(t * 11 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.7 : g.taut ? 0.5 : 0; out.push([GOAT.leg, M4.chain(root, M4.trans(s * 0.145, 0.42 + bob, z), M4.rx(swing))]); });
}

/* ---------- loot and tools ---------- */
const gemShape = (m, x, y, z, r, h, c1, c2) => { const top = [x, y + h, z], bot = [x, y - h, z]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, p = [x + Math.cos(a) * r, y, z + Math.sin(a) * r], q = [x + Math.cos(b) * r, y, z + Math.sin(b) * r]; face(m, p, q, top, [x, y, z], i % 2 ? c1 : c2, ART.glow); face(m, p, q, bot, [x, y, z], (i % 2 ? c2 : c1).map(v => v * 0.6), ART.glow); } };
const LOOTMESH = {
  banana: part(m => { let last = [-0.22, 0.12, 0]; for (let i = 1; i <= 10; i++) { const t = i / 10, q = [-0.22 + t * 0.44, 0.12 - Math.sin(t * Math.PI) * 0.11 + t * 0.07, 0]; rod2(m, last, q, 0.022 + Math.sin((t - 0.1) * Math.PI) * 0.055, 0.022 + Math.sin(t * Math.PI) * 0.055, GOLDL, ART.gold, 10); last = q; } rod2(m, [0.22, 0.19, 0], [0.26, 0.25, 0], 0.022, 0.015, BARK, ART.bark); }),
  idol: part(m => { block(m, 0, 0.04, 0, 0.36, 0.08, 0.32, [0.45, 0.46, 0.5], ART.ruin); block(m, 0, 0.1, 0, 0.29, 0.05, 0.25, GOLD, ART.gold); orb(m, 0, 0.24, 0, 0.14, 0.14, 0.12, GOLD, ART.gold); orb(m, 0, 0.46, 0, 0.13, 0.12, 0.12, GOLD, ART.gold); orb(m, 0, 0.43, -0.09, 0.075, 0.055, 0.05, GOLDL, ART.gold); for (const s of [-1, 1]) { orb(m, s * 0.14, 0.47, 0, 0.035, 0.065, 0.05, GOLD, ART.gold, 8); gemShape(m, s * 0.045, 0.49, -0.115, 0.02, 0.022, [0.2, 1, 0.7], [0.5, 1, 0.85]); rod2(m, [s * 0.12, 0.32, 0], [s * 0.19, 0.2, -0.04], 0.045, 0.036, GOLD, ART.gold); rod2(m, [s * 0.19, 0.2, -0.04], [s * 0.05, 0.16, -0.14], 0.034, 0.028, GOLD, ART.gold); } gemShape(m, 0, 0.25, -0.125, 0.035, 0.045, [1, 0.2, 0.35], [1, 0.5, 0.6]); }),
  gem: part(m => { gemShape(m, 0, 0.32, 0, 0.2, 0.27, [0.3, 0.9, 1], [0.6, 0.85, 1]); for (const [x, z] of [[-0.2, 0.05], [0.18, -0.08]]) gemShape(m, x, 0.16, z, 0.07, 0.12, [0.25, 0.7, 1], [0.5, 0.95, 1]); orb(m, 0, 0.05, 0, 0.26, 0.07, 0.2, [0.4, 0.38, 0.42], ART.rock, 10); }),
  relic: part(m => { block(m, 0, 0.3, 0, 0.46, 0.58, 0.14, [0.48, 0.52, 0.46], ART.ruin, 0.04); orb(m, 0, 0.6, 0, 0.19, 0.11, 0.07, [0.48, 0.52, 0.46], ART.ruin); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; orb(m, Math.cos(a) * 0.13, 0.35 + Math.sin(a) * 0.13, -0.075, 0.018, 0.018, 0.012, [0.3, 1, 0.55], ART.glow, 6); } gemShape(m, 0, 0.35, -0.09, 0.055, 0.075, [1, 0.8, 0.2], [1, 0.95, 0.5]); for (const [y, w] of [[0.14, 0.3], [0.08, 0.18], [0.54, 0.22]]) block(m, 0, y, -0.072, w, 0.026, 0.012, [0.3, 1, 0.55], ART.glow); for (let i = 0; i < 9; i++) leaf(m, [-0.23 + i * 0.012, 0.55 - i * 0.045, -0.07], [-0.6, -0.3, -0.5], 0.09, 0.035, LEAFG); }),
  crown: part(m => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, b = (i + 1) / 20 * 6.283, p = [Math.cos(a) * 0.29, 0.07, Math.sin(a) * 0.29], q = [Math.cos(b) * 0.29, 0.07, Math.sin(b) * 0.29]; rod2(m, p, q, 0.052, 0.052, GOLD, ART.gold); rod2(m, [p[0], 0.19, p[2]], [q[0], 0.19, q[2]], 0.026, 0.026, GOLDL, ART.gold); rod2(m, p, [p[0], 0.19, p[2]], 0.02, 0.02, GOLD, ART.gold, 6); if (i % 4 === 0) { rod2(m, [p[0], 0.19, p[2]], [p[0] * 1.17, 0.46, p[2] * 1.17], 0.06, 0.012, GOLDL, ART.gold); orb(m, p[0] * 1.19, 0.5, p[2] * 1.19, 0.045, 0.045, 0.045, WHITEC, ART.glow, 10); gemShape(m, p[0] * 1.14, 0.14, p[2] * 1.14, 0.042, 0.052, [1, 0.15, 0.3], [1, 0.45, 0.55]); } else if (i % 4 === 2) { rod2(m, [p[0], 0.19, p[2]], [p[0] * 1.08, 0.31, p[2] * 1.08], 0.035, 0.008, GOLD, ART.gold, 6); gemShape(m, p[0] * 1.16, 0.13, p[2] * 1.16, 0.03, 0.036, [0.2, 0.8, 1], [0.6, 0.95, 1]); } } })
};
const PROPS = {
  pack: part(m => { orb(m, 0, -0.02, 0, 0.27, 0.23, 0.14, [0.5, 0.26, 0.11], ART.cloth, 14); block(m, 0, 0.15, 0.03, 0.46, 0.11, 0.25, [0.34, 0.16, 0.08], ART.cloth, 0.05); block(m, 0, -0.08, 0.13, 0.24, 0.14, 0.05, [0.38, 0.19, 0.09], ART.cloth, 0.02); block(m, 0, 0.09, 0.165, 0.08, 0.08, 0.025, GOLD, ART.gold); for (const s of [-1, 1]) { rod2(m, [s * 0.17, 0.17, 0.02], [s * 0.19, 0.13, -0.24], 0.028, 0.028, [0.26, 0.12, 0.06], ART.cloth, 6); } rod2(m, [-0.3, -0.2, 0.05], [0.3, -0.2, 0.05], 0.055, 0.055, [0.2, 0.45, 0.4], ART.cloth, 10); }),
  shroom: part(m => { rod2(m, [0, 0, 0], [0, 0.32, 0], 0.22, 0.15, [0.9, 0.84, 0.7], ART.skin, 14); orb(m, 0, 0.4, 0, 0.75, 0.24, 0.75, [0.82, 0.12, 0.14], ART.skin, 20); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; leaf(m, [0, 0.33, 0], [Math.cos(a), 0, Math.sin(a)], 0.68, 0.06, [0.95, 0.86, 0.72], ART.plain); } for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.16 + (i % 3) * 0.19; orb(m, Math.cos(a) * r, 0.625 - r * r * 0.28, Math.sin(a) * r, 0.085, 0.035, 0.085, WHITEC, ART.skin, 10); } }),
  pillow: part(m => { orb(m, 0, 0.17, 0, 0.9, 0.2, 0.7, [0.86, 0.9, 1], ART.cloth, 20); orb(m, 0, 0.31, 0, 0.5, 0.07, 0.38, [1, 0.72, 0.82], ART.cloth, 16); for (const x of [-0.82, 0.82]) for (const z of [-0.6, 0.6]) { orb(m, x, 0.1, z, 0.08, 0.06, 0.08, GOLD, ART.gold, 8); for (let i = 0; i < 4; i++) leaf(m, [x, 0.1, z], [x + (i - 2) * 0.2, -0.3, z], 0.17, 0.035, GOLD, ART.cloth); } }),
  leaf: part(m => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; leaf(m, [0, 0.2, 0], [Math.cos(a) * 1.6, -0.2, Math.sin(a)], 0.9 + Math.abs(Math.cos(a)) * 0.55, 0.22, i % 2 ? LEAFL : LEAFG); } rod2(m, [0, 0.2, 0.9], [0, 0.2, -0.95], 0.035, 0.012, [0.42, 0.6, 0.2], ART.bark, 6); rod2(m, [0, 0.17, 0], [0.32, -0.3, 0], 0.025, 0.025, BARK, ART.bark, 6); rod2(m, [0, 0.17, 0], [-0.32, -0.3, 0], 0.025, 0.025, BARK, ART.bark, 6); }),
  boot: part(m => { rod2(m, [0, 0.01, 0], [0, -0.07, 0], 0.135, 0.135, [0.8, 0.14, 0.14], ART.cloth, 14); rod2(m, [0, 0.02, 0], [0, 0.04, 0], 0.145, 0.145, GOLD, ART.gold, 14); let last = null; for (let i = 0; i <= 36; i++) { const a = i / 36 * 6.283 * 3, p = [Math.cos(a) * 0.1, -0.08 - i * 0.0045, Math.sin(a) * 0.1]; if (last) rod2(m, last, p, 0.016, 0.016, [0.72, 0.78, 0.86], ART.gold, 5); last = p; } }),
  claw: part(m => { for (let i = -1; i <= 1; i++) { rod2(m, [i * 0.07, -0.46, -0.15], [i * 0.09, -0.54, -0.25], 0.028, 0.016, [0.78, 0.84, 0.95], ART.gold, 6); rod2(m, [i * 0.09, -0.54, -0.25], [i * 0.095, -0.63, -0.25], 0.016, 0.002, [0.9, 0.95, 1], ART.gold, 6); } rod2(m, [-0.13, -0.43, -0.12], [0.13, -0.43, -0.12], 0.035, 0.035, [0.3, 0.3, 0.36], ART.gold, 8); }),
  balloon: part(m => { orb(m, 0, 1.25, 0, 0.42, 0.5, 0.42, [0.95, 0.2, 0.36], ART.skin, 22); orb(m, -0.14, 1.45, -0.33, 0.075, 0.11, 0.05, [1, 0.8, 0.86], ART.glow, 8); rod2(m, [0, 0.77, 0], [0, 0.69, 0], 0.075, 0.025, [0.8, 0.14, 0.3], ART.skin, 8); rod2(m, [0, 0.69, 0], [0.04, 0.35, 0], 0.008, 0.008, WHITEC, ART.cloth, 5); rod2(m, [0.04, 0.35, 0], [0, 0, 0], 0.008, 0.008, WHITEC, ART.cloth, 5); }),
  umbrella: part(m => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = (i + 1) / 10 * 6.283, h = (a + b) / 2, p = [Math.cos(a) * 0.95, 0.06, Math.sin(a) * 0.95], q = [Math.cos(b) * 0.95, 0.06, Math.sin(b) * 0.95], col = i % 2 ? GOLD : [0.86, 0.14, 0.24], mp = [Math.cos(h) * 0.6, 0.34, Math.sin(h) * 0.6]; face(m, [0, 0.45, 0], mp, p, [0, -2, 0], col, ART.cloth); face(m, [0, 0.45, 0], q, mp, [0, -2, 0], col, ART.cloth); face(m, p, mp, q, [0, -2, 0], col.map(v => v * 0.8), ART.cloth); rod2(m, [0, 0.45, 0], p, 0.012, 0.012, BARK, ART.bark, 5); } rod2(m, [0, 0.52, 0], [0, -0.55, 0], 0.025, 0.025, BARK, ART.bark, 8); }),
  spark: part(m => gemShape(m, 0, 0, 0, 0.055, 0.1, [1, 0.82, 0.3], [1, 0.95, 0.6])),
  dust: part(m => orb(m, 0, 0, 0, 0.13, 0.11, 0.13, [0.66, 0.6, 0.45], ART.plain, 8)),
  fly: part(m => orb(m, 0, 0, 0, 0.028, 0.028, 0.028, [0.85, 1, 0.35], ART.glow, 6)),
  crystal: part(m => { for (const [x, z, h, lx] of [[0, 0, 1.0, 0], [-0.3, 0.1, 0.65, -0.2], [0.28, -0.08, 0.75, 0.22], [0.05, 0.3, 0.45, 0.05], [-0.15, -0.25, 0.4, -0.1]]) { const t = [x + lx, h, z], mid = [x + lx * 0.7, h * 0.7, z]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, p = [x + Math.cos(a) * 0.13, 0, z + Math.sin(a) * 0.13], q = [x + Math.cos(b) * 0.13, 0, z + Math.sin(b) * 0.13], P = [mid[0] + Math.cos(a) * 0.14, mid[1], mid[2] + Math.sin(a) * 0.14], Q = [mid[0] + Math.cos(b) * 0.14, mid[1], mid[2] + Math.sin(b) * 0.14], c = i % 2 ? [0.2, 0.75, 0.95] : [0.5, 0.95, 1]; face(m, p, q, Q, [x + lx * 0.3, h * 0.35, z], c, ART.glow); face(m, p, Q, P, [x + lx * 0.3, h * 0.35, z], c, ART.glow); face(m, P, Q, t, [x + lx * 0.6, h * 0.6, z], c.map(v => v * 1.15), ART.glow); } } orb(m, 0, 0.02, 0, 0.55, 0.16, 0.5, [0.34, 0.32, 0.4], ART.rock, 12); }),
  flame: part(m => { for (const [x, z, h, r, c] of [[0, 0, 0.62, 0.2, [1, 0.42, 0.06]], [0.1, -0.04, 0.42, 0.12, [1, 0.6, 0.1]], [-0.09, 0.06, 0.36, 0.11, [1, 0.6, 0.1]], [0, -0.03, 0.34, 0.1, [1, 0.9, 0.35]]]) { orb(m, x, 0.14, z, r, r * 0.9, r, c, ART.glow, 10); rod2(m, [x, 0.18, z], [x * 1.5, h, z], r * 0.85, 0.004, c, ART.glow, 8); } }),
  rung: part(m => block(m, 0, 0, 0, 1, 1, 1, [0.5, 0.32, 0.17], ART.plank, 0.08))
};

/* ---------- the mountain ---------- */
/* a rock face that is not flat: each side of the box is a bumpy sheet. the collision stays the box */
function rough(M, lo, hi, col, mat, cell, amp, topToo) {
  const bump = (p, k) => Math.sin(p[0] * 2.3 + p[1] * 1.7 + k) * 0.45 + Math.sin(p[2] * 1.9 - p[1] * 2.9 + k * 3) * 0.35 + Math.sin((p[0] + p[2]) * 5.1 + p[1] * 4.3) * 0.2;
  const inside = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const sheet = (axis, side) => {
    if (axis === 1 && (!side || !topToo)) return;
    const u = axis === 0 ? 2 : 0, v = axis === 1 ? 2 : 1, nu = Math.max(1, Math.round((hi[u] - lo[u]) / cell)), nv = Math.max(1, Math.round((hi[v] - lo[v]) / cell));
    const pt = (i, j) => { const p = [0, 0, 0]; p[axis] = side ? hi[axis] : lo[axis]; p[u] = lo[u] + (hi[u] - lo[u]) * i / nu; p[v] = lo[v] + (hi[v] - lo[v]) * j / nv; const edge = i === 0 || i === nu || (axis !== 1 && j === nv); if (!edge) { p[axis] += bump(p, axis * 2) * amp * (side ? 1 : -1); if (i > 0 && i < nu) p[u] += bump(p, 5) * amp * 0.8; if (j > 0 && j < nv) p[v] += bump(p, 9) * amp * 0.6; } return p; };
    const grid = []; for (let i = 0; i <= nu; i++) { grid.push([]); for (let j = 0; j <= nv; j++) grid[i].push(pt(i, j)); }
    const mid = inside.slice(); mid[axis] = side ? hi[axis] - 6 : lo[axis] + 6;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1], m2 = [0, 1, 2].map(k => k === axis ? mid[k] : (a[k] + c[k]) / 2); const shade = 0.86 + ((i * 7 + j * 13) % 5) * 0.065, cc = col.map(x => x * shade); if ((i + j) % 2) { face(M, a, b, c, m2, cc, mat); face(M, a, c, d, m2, cc, mat); } else { face(M, a, b, d, m2, cc, mat); face(M, b, c, d, m2, cc, mat); } }
  };
  for (const axis of [0, 1, 2]) for (const side of [0, 1]) sheet(axis, side);
}
/* a lumpy boulder, mossy on top */
function boulder(M, x, y, z, rx, ry, rz, col, R) {
  const seg = 9, rows = 6, grid = [];
  for (let i = 0; i <= rows; i++) { grid.push([]); const v = i / rows * Math.PI; for (let j = 0; j < seg; j++) { const u = j / seg * 6.283 + i * 0.31, k = i === 0 || i === rows ? 1 : 0.78 + R() * 0.42; grid[i].push([x + Math.sin(v) * Math.cos(u) * rx * k, y - Math.cos(v) * ry * k, z + Math.sin(v) * Math.sin(u) * rz * k]); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = grid[i][j], b = grid[i][(j + 1) % seg], c = grid[i + 1][(j + 1) % seg], d = grid[i + 1][j]; face(M, a, b, c, [x, y, z], col, ART.rock); face(M, a, c, d, [x, y, z], col, ART.rock); }
}
/* phones get thinner greenery: the same jungle with fewer blades */
const DETAIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 0.4 : 1;
function clump(F, x, y, z, n, h, R, tone) {
  n = Math.max(2, Math.round(n * DETAIL));
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, r = R() * 0.22, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, hh = h * (0.55 + R() * 0.75), lean = 0.15 + R() * 0.55, lx = Math.cos(a) * lean * hh, lz = Math.sin(a) * lean * hh, w = 0.028 + R() * 0.022, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
    const g = 0.8 + R() * 0.45, low = [tone[0] * 0.55, tone[1] * 0.55, tone[2] * 0.55], tip = [tone[0] * g * 1.35, tone[1] * g * 1.3, tone[2] * g], n3 = [-lx / hh * 0.5, 0.85, -lz / hh * 0.5];
    const q = (p, c, sway) => ({ p, n: n3, c, m: ART.blade + sway });
    const m1 = [bx + lx * 0.35, y + hh * 0.62, bz + lz * 0.35], top = [bx + lx, y + hh, bz + lz];
    F.tri(q([bx - sx, y, bz - sz], low, 0), q([bx + sx, y, bz + sz], low, 0), q([m1[0] + sx * 0.7, m1[1], m1[2] + sz * 0.7], tone, 0.2));
    F.tri(q([bx - sx, y, bz - sz], low, 0), q([m1[0] + sx * 0.7, m1[1], m1[2] + sz * 0.7], tone, 0.2), q([m1[0] - sx * 0.7, m1[1], m1[2] - sz * 0.7], tone, 0.2));
    F.tri(q([m1[0] - sx * 0.7, m1[1], m1[2] - sz * 0.7], tone, 0.2), q([m1[0] + sx * 0.7, m1[1], m1[2] + sz * 0.7], tone, 0.2), q(top, tip, 0.45));
  }
}
function fern(F, x, y, z, size, R) {
  const n = 6 + (R() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + R() * 0.5; let p = [x, y + 0.05, z];
    for (let k = 1; k <= 5; k++) { const t = k / 5, q = [x + Math.cos(a) * size * t, y + Math.sin(t * 2.3) * size * 0.6, z + Math.sin(a) * size * t], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], side = [-Math.sin(a), 0, Math.cos(a)];
      for (const s of [-1, 1]) leaf(F, q, [side[0] * s + d[0] * 2, d[1] - 0.1, side[2] * s + d[2] * 2], size * 0.3 * (1.15 - t * 0.6), size * 0.07, k % 2 ? LEAFG : LEAFL);
      p = q; }
  }
}
/* a ball of leaves */
function crown(F, x, y, z, rx, ry, n, R, col) {
  if (DETAIL < 1) { n = Math.round(n * 0.45); rx *= 1.04; }
  for (let i = 0; i < n; i++) {
    const u = R() * 6.283, v = Math.acos(2 * R() - 1), k = 0.55 + R() * 0.5, nm = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], p = [x + nm[0] * rx * k, y + nm[1] * ry * k, z + nm[2] * rx * k];
    const shade = 0.62 + (nm[1] + 1) * 0.34, c = (col || (i % 5 === 0 ? LEAFL : i % 2 ? LEAFG : LEAFD)).map(q => q * shade);
    leaf(F, p, [nm[0] + R() - 0.5, nm[1] * 0.4 - 0.35, nm[2] + R() - 0.5], rx * (0.26 + R() * 0.18), rx * 0.12, c);
  }
}
function hangVine(F, x, y, z, len, R) {
  let p = [x, y, z];
  for (let i = 1; i <= Math.ceil(len / 0.3); i++) { const q = [x + Math.sin(i * 1.3 + x) * 0.07, y - i * 0.3, z + Math.cos(i * 1.1) * 0.05]; rod2(F, p, q, 0.022, 0.022, [0.14, 0.3, 0.1], ART.leaf, 4); for (let k = 0; k < 2; k++) leaf(F, q, [R() - 0.5, -0.5, R() - 0.5], 0.14 + R() * 0.1, 0.06, R() < 0.5 ? LEAFG : LEAFD); p = q; }
}
function trunk(M, x, y, z, h, r, R) {
  let p = [x, y - 0.3, z];
  for (let i = 1; i <= 5; i++) { const t = i / 5, q = [x + Math.sin(i * 1.9 + x) * r * 0.16, y + h * t, z + Math.cos(i * 1.4 + z) * r * 0.16]; rod2(M, p, q, r * (1.18 - t * 0.3), r * (1.12 - t * 0.3), BARK, ART.bark, 12); p = q; }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + R(), l = r * (2 + R()); rod2(M, [x + Math.cos(a) * r * 0.6, y + r * 1.3, z + Math.sin(a) * r * 0.6], [x + Math.cos(a) * l, y - 0.05, z + Math.sin(a) * l], r * 0.42, r * 0.12, BARK, ART.bark, 7); }
}

/* returns two meshes' worth: the solid ground, and the soft greenery drawn without shadows or ink lines */
function mountainMesh(L) {
  const M = new Mesher(), F = new Mesher(), R = rng(97), r = (a, b) => a + R() * (b - a);
  const LOOKS = { mud: [[0.125, 0.25, 0.11], ART.ground], grass: [[0.125, 0.265, 0.12], ART.ground], root: [[0.42, 0.27, 0.15], ART.plank], cliff: [[0.46, 0.33, 0.27], ART.rock], log: [BARK, ART.bark], ledge: [[0.55, 0.38, 0.2], ART.plank], ruin: [[0.44, 0.5, 0.42], ART.ruin], snow: [[0.74, 0.86, 0.95], ART.snow], edge: [[0.34, 0.27, 0.27], ART.rock], trunk: [BARK, ART.bark], branch: [[0.5, 0.33, 0.18], ART.plank] };
  const covered = (x, z, y, self) => L.boxes.some(q => q !== self && x > q.min[0] - 0.15 && x < q.max[0] + 0.15 && z > q.min[2] - 0.15 && z < q.max[2] + 0.15 && q.max[1] > y + 0.05 && q.min[1] < y + 0.8);
  const nearFire = (x, z) => L.fires.some(f => Math.hypot(x - f.pos[0], z - f.pos[2]) < 1.2);
  const green = (x, z, y) => y < 0.1 && ((Math.abs(x) < 1.6 && z > -0.5) || Math.hypot(x, z - 14) < 2.8);      /* the trail is bare */
  for (const b of L.boxes) {
    const look = LOOKS[b.kind]; if (!look) continue;
    const [x0, , z0] = b.min, [x1, y1, z1] = b.max, y0 = Math.max(b.min[1], -12), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (b.kind === 'cliff' || b.kind === 'edge') { rough(M, [x0, y0, z0], [x1, y1, z1], look[0], look[1], b.kind === 'edge' ? 2.2 : 0.92, b.kind === 'edge' ? 0.5 : 0.22, false); M.box([x0 + 0.2, y0, z0 + 0.2], [x1 - 0.2, y1 - 0.02, z1 - 0.2], look[0].map(v => v * 0.7), ART.rock, 0.05); }
    else if (b.kind === 'mud' || b.kind === 'grass') { M.box([x0, y0, z0], [x1, y1 - 0.02, z1], DIRT, ART.rock, 0.12); M.box([x0 - 0.02, y1 - 0.22, z0 - 0.02], [x1 + 0.02, y1, z1 + 0.02], look[0], look[1], 0.07); }
    else if (b.kind === 'ruin') { M.box([x0, y0, z0], [x1, y1, z1], look[0], look[1], 0.09); M.box([x0 - 0.09, y1 - 0.16, z0 - 0.09], [x1 + 0.09, y1 + 0.015, z1 + 0.09], look[0].map(v => v * 1.15), ART.ruin, 0.05); }
    else if (b.kind === 'log') { const ly = (b.min[1] + y1) / 2, rr = (y1 - b.min[1]) / 2, zr = d / 2; const from = M.v.length; rod2(M, [x0, 0, 0], [x1, 0, 0], 1, 1, BARK, ART.bark, 18); xform(M, from, M4.chain(M4.trans(0, ly, cz), M4.scale(1, rr, zr * 1.25))); for (const x of [x0, x1]) for (let k = 3; k >= 1; k--) orb(M, x + (x < 0 ? 0.02 : -0.02) * k, ly, cz, 0.06, rr * k / 3.4, zr * k / 2.8, k % 2 ? [0.62, 0.45, 0.24] : [0.36, 0.22, 0.12], ART.bark, 16); for (let i = 0; i < 70; i++) clump(F, r(x0 + 0.5, x1 - 0.5), y1 - 0.12, cz + r(-0.3, 0.3), 3, 0.22, R, [0.16, 0.42, 0.12]); for (let i = 0; i < 16; i++) hangVine(F, r(x0 + 0.5, x1 - 0.5), ly - rr * 0.35, cz + zr * (R() < 0.5 ? 1.1 : -1.1), r(0.15, 0.55), R); }
    else if (b.kind === 'trunk') { /* drawn with the tree */ }
    else if (b.kind === 'branch') { M.box([x0 + 0.1, b.min[1], z0 + 0.1], [x1 - 0.1, y1, z1 - 0.1], look[0], look[1], 0.12); for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod2(M, [cx, b.min[1] - 1.1, cz], [cx + ax * w * 0.42, b.min[1] + 0.05, cz + az * d * 0.42], 0.16, 0.09, BARK, ART.bark, 8); }
    else { M.box([x0, y0, z0], [x1, y1, z1], look[0], look[1], 0.1); if (b.kind === 'root') for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.62) rod2(M, [x, y1 - 0.11, z1 - 0.04], [x, y1 - 0.11, z1 + 0.09], 0.13, 0.13, [0.55, 0.38, 0.2], ART.bark, 9); }
    /* turf, hanging green and boulders along the edges of cliffs and ledges */
    if (b.kind === 'cliff' || b.kind === 'ruin' || b.kind === 'edge') {
      if (b.kind !== 'ruin') M.box([x0 - 0.06, y1 - 0.14, z0 - 0.06], [x1 + 0.06, y1 + 0.02, z1 + 0.06], [0.12, 0.26, 0.11], ART.ground, 0.06);
      for (let t = 0.3; t < w - 0.2; t += 0.5) for (const [z, s] of [[z0, -1], [z1, 1]]) if (!covered(x0 + t, z + s * 0.3, y1 - 0.4, b)) { if (b.kind !== 'ruin' || R() < 0.35) clump(F, x0 + t, y1, z - s * 0.12, 6, 0.34, R, [0.15, 0.4, 0.11]); if (R() < 0.22) hangVine(F, x0 + t, y1 - 0.05, z + s * 0.24, r(0.5, 2.2), R); }
      for (let t = 0.3; t < d - 0.2; t += 0.5) for (const [x, s] of [[x0, -1], [x1, 1]]) if (Math.abs(x) < 18.5 && !covered(x + s * 0.3, z0 + t, y1 - 0.4, b)) { if (b.kind !== 'ruin' || R() < 0.35) clump(F, x - s * 0.12, y1, z0 + t, 6, 0.34, R, [0.15, 0.4, 0.11]); if (R() < 0.22) hangVine(F, x + s * 0.24, y1 - 0.05, z0 + t, r(0.5, 2.2), R); }
    }
    /* thick grass, ferns, flowers and stones on the ground */
    if (b.kind === 'mud' || b.kind === 'grass') {
      for (let i = 0; i < w * d * 1.35 * DETAIL; i++) { const x = r(x0 + 0.15, x1 - 0.15), z = r(z0 + 0.15, z1 - 0.15); if (covered(x, z, y1, b) || nearFire(x, z) || green(x, z, y1)) continue; const n = Math.sin(x * 0.55) * Math.cos(z * 0.47) + Math.sin((x + z) * 0.23); if (n < -0.35 && R() < 0.85) continue; clump(F, x, y1, z, n > 0.6 ? 9 : 5, n > 0.6 ? 0.5 : 0.28, R, n > 0.5 ? [0.09, 0.27, 0.13] : [0.14, 0.34, 0.1]); }
      for (let i = 0; i < w * d * 0.055; i++) { const side = R() < 0.6, x = side ? (R() < 0.5 ? x0 + r(0.4, 2) : x1 - r(0.4, 2)) : r(x0 + 0.5, x1 - 0.5), z = r(z0 + 0.4, z1 - 0.4); if (covered(x, z, y1, b) || nearFire(x, z) || Math.abs(x) < 3.2) continue; const roll = R(); if (roll < 0.55) fern(F, x, y1, z, r(0.45, 0.95), R); else if (roll < 0.78) boulder(M, x, y1 + 0.05, z, r(0.2, 0.55), r(0.15, 0.4), r(0.2, 0.55), [0.4, 0.38, 0.4], R); else if (roll < 0.9) crown(F, x, y1 + 0.3, z, 0.62, 0.46, 110, R); else { for (let k = 0; k < 5; k++) { const fx2 = x + r(-0.4, 0.4), fz = z + r(-0.4, 0.4), h = r(0.15, 0.34), col = [[1, 0.78, 0.2], [0.95, 0.35, 0.55], [0.55, 0.75, 1]][i % 3]; rod2(F, [fx2, y1, fz], [fx2, y1 + h, fz], 0.008, 0.008, LEAFG, ART.leaf, 4); for (let p = 0; p < 5; p++) { const a = p / 5 * 6.283; leaf(F, [fx2, y1 + h, fz], [Math.cos(a), 0.35, Math.sin(a)], 0.075, 0.032, col); } orb(F, fx2, y1 + h + 0.02, fz, 0.022, 0.022, 0.022, GOLDL, ART.glow, 6); } } }
      for (let i = 0; i < w * d * 0.14; i++) { const x = r(x0 + 0.2, x1 - 0.2), z = r(z0 + 0.2, z1 - 0.2); if (!covered(x, z, y1, b)) boulder(M, x, y1 + 0.01, z, r(0.04, 0.12), r(0.025, 0.07), r(0.04, 0.12), [0.42, 0.37, 0.34], R); }
    }
  }
  /* the trail through camp */
  for (let z = -0.3; z < 17; z += 0.42) for (let i = 0; i < 5; i++) { const x = r(-1.5, 1.5), zz = z + r(-0.2, 0.2); boulder(M, x, -0.015, zz, r(0.22, 0.5), r(0.035, 0.05), r(0.2, 0.42), [0.42, 0.3, 0.19], R); }
  /* the trees you can stand in */
  for (const [x, y, z, h] of L.trees) { trunk(M, x, y, z, h, 0.46, R); for (let i = 0; i < 6; i++) { const a = i * 1.05 + x, rr = i ? 1.7 : 0; crown(F, x + Math.cos(a) * rr, y + h + 2.3 + (i % 3) * 0.55, z + Math.sin(a) * rr, 1.7, 1.15, 190, R); } rod2(M, [x, y + h, z], [x, y + h + 2, z], 0.3, 0.14, BARK, ART.bark, 9); for (let i = 0; i < 7; i++) hangVine(F, x + r(-1.7, 1.7), y + h - 0.02, z + r(-1.7, 1.7), r(0.4, 1.8), R); }
  /* the mud slide: a wet chute with log edges */
  for (const ra of L.ramps) {
    const N = 20; let last = null;
    for (let i = 0; i <= N; i++) {
      const z = ra.z0 + (ra.z1 - ra.z0) * i / N, y = Core.rampY(ra, z);
      if (last) { const [pz, py] = last, mid = [(ra.x0 + ra.x1) / 2, -40, z], col = i % 3 ? [0.34, 0.2, 0.11] : [0.4, 0.25, 0.14];
        face(M, [ra.x0, py, pz], [ra.x1, py, pz], [ra.x1, y, z], mid, col, ART.mud); face(M, [ra.x0, py, pz], [ra.x1, y, z], [ra.x0, y, z], mid, col, ART.mud);
        for (const x of [ra.x0, ra.x1]) { const inner = [(ra.x0 + ra.x1) / 2, y - 3, z]; face(M, [x, py, pz], [x, y, z], [x, -8, z], inner, DIRT, ART.rock); face(M, [x, py, pz], [x, -8, z], [x, -8, pz], inner, DIRT, ART.rock); rod2(M, [x, py + 0.12, pz], [x, y + 0.12, z], 0.19, 0.19, BARK, ART.bark, 9); if (i % 2) clump(F, x + (x === ra.x0 ? -0.3 : 0.3), y - 0.05, z, 9, 0.5, R, [0.15, 0.4, 0.11]); } }
      last = [z, y];
    }
  }
  /* the treehouse at base camp */
  for (const [x, z] of [[-10.5, 17], [-7.5, 17], [-10.5, 20], [-7.5, 20]]) trunk(M, x, 0, z, 3.4, 0.2, R);
  block(M, -9, 3.5, 18.5, 4.4, 0.25, 4.4, [0.5, 0.33, 0.17], ART.plank);
  for (let x = -10.55; x <= -7.4; x += 0.45) rod2(M, [x, 3.6, 19.3 - 1.3], [x, 5.6, 19.3 - 1.3], 0.21, 0.21, [0.46, 0.29, 0.14], ART.bark, 9);
  block(M, -9, 4.6, 19.35, 3.4, 2, 2.4, [0.5, 0.33, 0.17], ART.plank); block(M, -9, 4.3, 17.74, 0.9, 1.4, 0.06, INKC); block(M, -8.05, 4.8, 17.74, 0.55, 0.55, 0.06, [1, 0.72, 0.3], ART.glow);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; for (let k = 0; k < 12; k++) leaf(F, [-9 + Math.cos(a) * 0.25, 7.3 - k * 0.14, 19.3 + Math.sin(a) * 0.25], [Math.cos(a), -0.6, Math.sin(a)], 0.6 + k * 0.17, 0.2, k % 2 ? [0.6, 0.46, 0.16] : [0.46, 0.36, 0.12]); }
  for (let i = 0; i < 8; i++) rod2(M, [-7.5, 0.35 + i * 0.42, 16.6 + i * 0.02], [-6.7, 0.35 + i * 0.42, 16.6 + i * 0.02], 0.05, 0.05, [0.55, 0.38, 0.2], ART.bark, 6);
  for (const x of [-7.5, -6.7]) rod2(M, [x, 0, 16.6], [x, 3.6, 16.75], 0.07, 0.07, BARK, ART.bark, 7);
  for (let i = 0; i < 7; i++) { rod2(M, [-11 + i * 0.6, 3.36, 16.25], [-10.4 + i * 0.6, 3.36, 16.25], 0.012, 0.012, BARK, ART.bark, 4); face(M, [-11 + i * 0.6, 3.35, 16.25], [-10.55 + i * 0.6, 3.35, 16.25], [-10.78 + i * 0.6, 2.85, 16.25], [-10.78, 3, 30], [[0.9, 0.2, 0.24], [1, 0.72, 0.08], [0.18, 0.5, 0.9]][i % 3], ART.cloth); }
  /* crates, a barrel of bananas and a sign */
  for (const [x, z, s] of [[7.5, 18.5, 0.9], [8.4, 19.2, 0.7], [7.7, 19.6, 0.6]]) { block(M, x, s / 2, z, s, s, s, [0.5, 0.33, 0.17], ART.plank, 0.05); for (const y of [0.06, s - 0.06]) block(M, x, y, z, s + 0.05, 0.08, s + 0.05, [0.26, 0.17, 0.1], ART.bark); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; rod2(M, [-7 + Math.cos(a) * 0.42, 0, 12.6 + Math.sin(a) * 0.42], [-7 + Math.cos(a) * 0.46, 0.78, 12.6 + Math.sin(a) * 0.46], 0.11, 0.11, [0.44, 0.28, 0.14], ART.plank, 7); }
  for (let i = 0; i < 26; i++) { const x = -7 + r(-0.3, 0.3), z = 12.6 + r(-0.3, 0.3), y = 0.74 + r(0, 0.12); rod2(M, [x, y, z], [x + r(-0.18, 0.18), y + 0.08, z + r(-0.18, 0.18)], 0.055, 0.02, GOLDL, ART.skin, 7); }
  rod2(M, [2.8, 0, 5], [2.8, 1.3, 5], 0.08, 0.07, BARK, ART.bark, 7); block(M, 2.8, 1.35, 4.95, 1.2, 0.5, 0.09, [0.55, 0.38, 0.2], ART.plank); block(M, 2.75, 1.35, 4.89, 0.55, 0.09, 0.03, GOLDL); face(M, [3.0, 1.49, 4.89], [3.22, 1.35, 4.89], [3.0, 1.21, 4.89], [3, 1.35, 8], GOLDL, ART.plain);
  /* campfire stones and logs */
  for (const f of L.fires) { const [x, y, z] = f.pos; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; boulder(M, x + Math.cos(a) * 0.58, y + 0.07, z + Math.sin(a) * 0.58, 0.17, 0.13, 0.17, [0.48, 0.46, 0.5], R); } for (let i = 0; i < 5; i++) { const a = i * 1.26; rod2(M, [x + Math.cos(a) * 0.45, y + 0.05, z + Math.sin(a) * 0.45], [x - Math.cos(a) * 0.08, y + 0.34, z - Math.sin(a) * 0.08], 0.075, 0.06, [0.2, 0.12, 0.08], ART.bark, 8); } }
  /* the great beams the vines hang from */
  for (const v of L.vines) { const [x, y, z] = v.top; rod2(M, [x - 5.4, y + 0.3, z], [x, y + 0.45, z], 0.3, 0.36, BARK, ART.bark, 10); rod2(M, [x, y + 0.45, z], [x + 5.4, y + 0.3, z], 0.36, 0.3, BARK, ART.bark, 10); for (let i = 0; i < 7; i++) crown(F, x - 4.5 + i * 1.5, y + 0.9, z + (i % 2 - 0.5) * 0.7, 1.05, 0.65, 90, R); for (let i = 0; i < 12; i++) { const dx = r(-5, 5); if (Math.abs(dx) > 1.2) hangVine(F, x + dx, y + 0.1, z + r(-0.3, 0.3), r(0.6, 2.6), R); } }
  for (const x of [-18, 18]) for (const z of [-45, -53]) { rod2(M, [x, 3, z], [x * 0.55, 23.6, z], 0.6, 0.34, BARK, ART.bark, 12); for (let i = 0; i < 6; i++) hangVine(F, x * (1 - i * 0.07), 5 + i * 3.1, z, r(0.8, 2), R); }
  /* the jungle wall on both sides: giant trunks and heavy crowns, lost in the mist */
  for (let i = 0; i < 96; i++) { const s = i % 2 ? 1 : -1, z = 32 - (i * 1.47 % 140), x = s * r(21.5, 36), h = r(7, 19); trunk(M, x, -9, z, h + 9, r(0.5, 1.15), R); for (let k = 0; k < 3; k++) crown(F, x + r(-2, 2), h - 1 + k * 2, z + r(-2, 2), r(2.6, 3.8), r(1.7, 2.4), 95, R); if (i % 3 === 0) crown(F, s * 20.6, r(1.5, 4), z, 2.2, 1.5, 130, R); }
  for (let i = 0; i < 44; i++) { const x = -20 + i * 0.93, z = 29.5 + (i % 3) * 1.4; trunk(M, x, 0, z, r(5, 9), r(0.3, 0.6), R); crown(F, x, r(5, 9), z, 2.4, 1.8, 90, R); if (i % 2) crown(F, x, 2.2, z - 1.2, 1.5, 1.2, 80, R); }
  /* the sleeping giant's head, resting beyond the summit */
  const giant = [0.3, 0.38, 0.3];
  boulder(M, 0, 23, -128, 20, 17, 16, giant, R); boulder(M, 0, 21, -112, 3.6, 3.2, 3.8, [0.4, 0.36, 0.28], R);
  for (const s of [-1, 1]) { rod2(M, [s * 4, 27.5, -112.4], [s * 11, 26.6, -113.6], 0.55, 0.3, INKC, ART.plain, 8); rod2(M, [s * 3.4, 30.4, -112.2], [s * 12, 32, -115], 1.3, 0.8, [0.16, 0.3, 0.12], ART.leaf, 9); boulder(M, s * 20, 23, -128, 3, 5, 3, giant, R); for (let i = 0; i < 9; i++) crown(F, s * (3.6 + i), 30.8 + i * 0.18, -112, 1.4, 0.9, 40, R); }
  rod2(M, [-6, 15, -113.2], [6, 15, -113.2], 0.9, 0.9, [0.22, 0.1, 0.1], ART.skin, 9);
  for (let i = 0; i < 80; i++) { const a = i * 2.4, rr = (i % 9) / 9 * 15; crown(F, Math.cos(a) * rr, 40 + Math.sin(i) * 1.2 - rr * rr * 0.02, -128 + Math.sin(a) * rr * 0.7, 3.4, 2.2, 36, R); }
  return { solid: M, soft: F };
}
