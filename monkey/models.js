'use strict';
/* chunky flat-shaded models: the monkey, the goat, loot, tools and the mountain. front is -z */
const FUR = [0.075, 0.068, 0.085], SKIN2 = [0.66, 0.4, 0.2], SKIND = [0.46, 0.26, 0.13], JACKET = [0.1, 0.095, 0.12], PANTSY = [1, 0.76, 0.06], GOLD = [1, 0.72, 0.1], GOLDL = [1, 0.9, 0.35],
  WHITEC = [0.96, 0.95, 0.9], INKC = [0.04, 0.03, 0.05], LEAFG = [0.2, 0.62, 0.22], LEAFD = [0.1, 0.42, 0.2], BARK = [0.55, 0.3, 0.14], DIRT = [0.5, 0.33, 0.2];

/* a flat triangle that faces away from the point `mid` */
function face(m, a, b, c, mid, col, mat) {
  let n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
  const out = [(a[0] + b[0] + c[0]) / 3 - mid[0], (a[1] + b[1] + c[1]) / 3 - mid[1], (a[2] + b[2] + c[2]) / 3 - mid[2]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = [-n[0], -n[1], -n[2]];
  m.tri({ p: a, n, c: col, m: mat }, { p: b, n, c: col, m: mat }, { p: c, n, c: col, m: mat });
}
/* a faceted egg. few sides on purpose */
function blob(m, x, y, z, rx, ry, rz, col, mat, seg, rows, jag) {
  seg = seg || 8; rows = rows || 5; mat = mat || MAT.plain;
  const at = (i, j) => { const v = i / rows * Math.PI, u = (j % seg) / seg * Math.PI * 2 + 0.2, k = jag && i > 0 && i < rows ? 1 + Math.sin(i * 12.9 + (j % seg) * 7.7 + x * 3 + z) * jag : 1; return [x + Math.sin(v) * Math.cos(u) * rx * k, y - Math.cos(v) * ry * k, z + Math.sin(v) * Math.sin(u) * rz * k]; };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { if (i > 0) face(m, at(i, j), at(i, j + 1), at(i + 1, j + 1), [x, y, z], col, mat); if (i < rows - 1 || i === 0) face(m, at(i, j), at(i + 1, j + 1), at(i + 1, j), [x, y, z], col, mat); }
}
/* a tapered faceted limb from a to b */
function seg3(m, a, b, r0, r1, col, mat, sides) {
  sides = sides || 6; mat = mat || MAT.plain;
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const at = (p, r, i) => { const t = i / sides * Math.PI * 2; return [0, 1, 2].map(k => p[k] + (u[k] * Math.cos(t) + w[k] * Math.sin(t)) * r); };
  for (let i = 0; i < sides; i++) { face(m, at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), mid, col, mat); face(m, at(a, r0, i), at(b, r1, i + 1), at(b, r1, i), mid, col, mat); face(m, a, at(a, r0, i), at(a, r0, i + 1), mid, col, mat); face(m, b, at(b, r1, i), at(b, r1, i + 1), mid, col, mat); }
}
const block = (m, x, y, z, w, h, d, c, mat, bev) => m.box([x - w / 2, y - h / 2, z - d / 2], [x + w / 2, y + h / 2, z + d / 2], c, mat === undefined ? MAT.plain : mat, bev === undefined ? Math.min(w, h, d) * 0.18 : bev);

/* ---------- the monkey, in jointed pieces ---------- */
const MONKEY = {
  torso: part(m => {
    blob(m, 0, 0.34, 0.02, 0.42, 0.34, 0.29, JACKET, MAT.plain, 8, 5);      /* big shoulders */
    blob(m, 0, 0.14, 0.01, 0.27, 0.22, 0.22, FUR, MAT.plain, 8, 4);
    blob(m, 0, 0.25, -0.17, 0.2, 0.27, 0.14, SKIN2, MAT.plain, 7, 4);        /* bare chest and belly */
    for (const s of [-1, 1]) { seg3(m, [s * 0.14, 0.56, -0.2], [s * 0.17, 0.08, -0.25], 0.055, 0.035, JACKET, MAT.cloth, 4); blob(m, s * 0.34, 0.5, 0.02, 0.17, 0.14, 0.17, JACKET, MAT.plain, 7, 4); }
  }),
  hips: part(m => { blob(m, 0, 0, 0.02, 0.26, 0.19, 0.22, PANTSY, MAT.cloth, 8, 4); block(m, 0, 0.1, 0.01, 0.44, 0.07, 0.34, INKC); block(m, 0, 0.1, -0.175, 0.12, 0.09, 0.03, GOLD, MAT.iron); }),
  head: part(m => {
    blob(m, 0, 0.14, 0.03, 0.27, 0.27, 0.25, FUR, MAT.plain, 8, 6);
    blob(m, 0, 0.27, 0.05, 0.17, 0.16, 0.17, FUR, MAT.plain, 7, 4);          /* the peak of the skull */
    for (const s of [-1, 1]) { blob(m, s * 0.09, 0.17, -0.16, 0.115, 0.11, 0.085, SKIN2, MAT.plain, 7, 4); blob(m, s * 0.285, 0.14, 0.02, 0.06, 0.1, 0.085, SKIN2, MAT.plain, 7, 4); blob(m, s * 0.3, 0.14, 0.0, 0.03, 0.055, 0.045, SKIND, MAT.plain, 6, 3); blob(m, s * 0.085, 0.175, -0.242, 0.034, 0.04, 0.012, WHITEC, MAT.plain, 6, 3); blob(m, s * 0.082, 0.17, -0.256, 0.018, 0.024, 0.008, INKC, MAT.plain, 6, 3); }
    blob(m, 0, 0.0, -0.19, 0.175, 0.12, 0.13, SKIN2, MAT.plain, 8, 4);        /* muzzle */
    for (const s of [-1, 1]) blob(m, s * 0.038, 0.035, -0.312, 0.02, 0.016, 0.01, INKC, MAT.plain, 6, 3);
    seg3(m, [-0.1, -0.045, -0.29], [0, -0.062, -0.315], 0.012, 0.014, INKC, MAT.plain, 4); seg3(m, [0, -0.062, -0.315], [0.11, -0.03, -0.285], 0.014, 0.01, INKC, MAT.plain, 4);      /* a smug grin */
    seg3(m, [-0.21, 0.255, -0.17], [0, 0.245, -0.235], 0.035, 0.045, FUR, MAT.plain, 5); seg3(m, [0, 0.245, -0.235], [0.21, 0.255, -0.17], 0.045, 0.035, FUR, MAT.plain, 5);
  }),
  shades: part(m => {      /* chunky shutter shades */
    for (const s of [-1, 1]) { block(m, s * 0.105, 0.215, -0.268, 0.17, 0.028, 0.02, GOLDL, MAT.glow); block(m, s * 0.105, 0.135, -0.268, 0.15, 0.022, 0.02, GOLDL, MAT.glow); for (let i = 0; i < 3; i++) block(m, s * 0.105, 0.195 - i * 0.022, -0.27, 0.15, 0.01, 0.014, GOLDL, MAT.glow); for (const x of [-0.078, 0.078]) block(m, s * 0.105 + x, 0.175, -0.268, 0.02, 0.1, 0.02, GOLDL, MAT.glow); block(m, s * 0.222, 0.21, -0.15, 0.015, 0.025, 0.25, GOLD, MAT.iron); }
    block(m, 0, 0.215, -0.268, 0.05, 0.025, 0.02, GOLDL, MAT.glow);
  }),
  chain: part(m => {      /* hangs from the neck */
    for (let i = 0; i <= 14; i++) { const t = i / 14, a = (t - 0.5) * 2; const x = a * 0.25, y = 0.52 - (1 - a * a) * 0.33, z = -0.2 - (1 - a * a) * 0.135; block(m, x, y, z, i % 2 ? 0.075 : 0.045, i % 2 ? 0.045 : 0.075, 0.035, i % 3 ? GOLD : GOLDL, MAT.iron, 0.012); }
    blob(m, 0, 0.14, -0.35, 0.075, 0.075, 0.03, GOLDL, MAT.iron, 8, 3);
  }),
  upper: part(m => { seg3(m, [0, 0, 0], [0, -0.34, 0], 0.15, 0.115, JACKET, MAT.plain, 7); blob(m, 0, -0.34, 0, 0.12, 0.11, 0.12, JACKET, MAT.plain, 7, 4); }),
  fore: part(m => {
    seg3(m, [0, 0, 0], [0, -0.3, 0], 0.115, 0.135, FUR, MAT.plain, 7);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; block(m, Math.cos(a) * 0.132, -0.26 + (i % 2) * 0.018, Math.sin(a) * 0.132, 0.06, 0.05, 0.06, i % 2 ? GOLD : GOLDL, MAT.iron, 0.012); }
    blob(m, 0, -0.4, -0.01, 0.15, 0.12, 0.15, SKIN2, MAT.plain, 8, 4);        /* a great big fist */
    for (let i = -1; i <= 2; i++) blob(m, (i - 0.5) * 0.072, -0.455, -0.095, 0.04, 0.055, 0.07, SKIND, MAT.plain, 6, 3);
  }),
  thigh: part(m => seg3(m, [0, 0.03, 0], [0, -0.25, 0], 0.14, 0.1, PANTSY, MAT.cloth, 7)),
  shin: part(m => {
    seg3(m, [0, 0, 0], [0, -0.21, 0], 0.1, 0.085, PANTSY, MAT.cloth, 7); seg3(m, [0, -0.19, 0], [0, -0.25, 0], 0.095, 0.095, FUR, MAT.plain, 7);
    blob(m, 0, -0.27, -0.07, 0.12, 0.075, 0.17, SKIN2, MAT.plain, 8, 4);
    for (let i = -1; i <= 1; i++) blob(m, i * 0.065, -0.29, -0.22, 0.036, 0.034, 0.05, SKIND, MAT.plain, 6, 3);
  })
};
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
  else if (kind === 'hang') { P.lean = 0.05; P.arm = [[2.9, 0.2], [1.0, 0.8]]; P.elbow = [0.1, 0.7]; P.leg = [0.3 + Math.sin(t * 3) * 0.2, 0.1 - Math.sin(t * 3) * 0.2]; P.knee = [-0.8, -0.6]; }
  return P;
}
/* stretch: how tall and thin (1 = normal). pushes [mesh, matrix] pairs */
function drawMonkey(out, x, y, z, yaw, P, stretch, tint) {
  const wide = 1 / Math.sqrt(stretch);
  let root = M4.chain(M4.trans(x, y, z), M4.ry(yaw), M4.scale(wide, stretch, wide), M4.trans(0, P.y, 0));
  if (P.spin) root = M4.chain(root, M4.rx(P.spin));
  const add = (mesh, m) => out.push([mesh, m, tint]);
  const chest = M4.chain(root, M4.rx(P.lean));
  add(MONKEY.hips, M4.chain(root, M4.rx(P.lean * 0.5)));
  add(MONKEY.torso, chest);
  const head = M4.chain(chest, M4.trans(0, 0.55, -0.13), M4.ry(P.headY), M4.rx(P.head), M4.scale(1.06, 1.06, 1.06));
  add(MONKEY.head, head); add(MONKEY.shades, head);
  add(MONKEY.chain, M4.chain(chest, M4.trans(0, 0.52, -0.2), M4.rx(P.chain * 0.45), M4.trans(0, -0.52, 0.2)));
  [-1, 1].forEach((s, i) => {
    const sh = M4.chain(chest, M4.trans(s * 0.42, 0.44, -0.02), M4.rz(s * P.arm[i][1]), M4.rx(P.arm[i][0]));
    add(MONKEY.upper, sh); add(MONKEY.fore, M4.chain(sh, M4.trans(0, -0.34, 0), M4.rx(P.elbow[i])));
    const hip = M4.chain(root, M4.trans(s * 0.17, -0.02, 0.04), M4.rz(s * 0.08), M4.rx(P.leg[i]));
    add(MONKEY.thigh, hip); add(MONKEY.shin, M4.chain(hip, M4.trans(0, -0.25, 0), M4.rx(P.knee[i])));
  });
  return chest;
}

/* ---------- the goat ---------- */
const GOATW = [0.93, 0.9, 0.82];
const GOAT = {
  body: part(m => {
    blob(m, 0, 0.55, 0.05, 0.25, 0.25, 0.4, GOATW, MAT.plain, 8, 5, 0.06);
    seg3(m, [0, 0.65, -0.25], [0, 0.86, -0.44], 0.13, 0.1, GOATW, MAT.plain, 7);
    blob(m, 0, 0.92, -0.49, 0.14, 0.13, 0.17, GOATW, MAT.plain, 7, 4); blob(m, 0, 0.86, -0.64, 0.085, 0.075, 0.1, [0.85, 0.66, 0.6], MAT.plain, 7, 4);
    for (const s of [-1, 1]) { seg3(m, [s * 0.07, 1.02, -0.47], [s * 0.15, 1.17, -0.36], 0.042, 0.01, [0.6, 0.5, 0.36], MAT.plain, 5); seg3(m, [s * 0.12, 0.97, -0.45], [s * 0.27, 0.9, -0.42], 0.045, 0.02, GOATW, MAT.plain, 4); blob(m, s * 0.095, 0.96, -0.6, 0.035, 0.038, 0.016, GOLDL, MAT.glow, 6, 3); block(m, s * 0.095, 0.96, -0.618, 0.04, 0.012, 0.006, INKC); }
    seg3(m, [0, 0.8, -0.58], [0, 0.68, -0.56], 0.035, 0.008, GOATW, MAT.plain, 4); seg3(m, [0, 0.66, 0.42], [0, 0.82, 0.52], 0.05, 0.02, GOATW, MAT.plain, 5);
    for (let i = 0; i < 9; i++) block(m, -0.1 + i * 0.025, 0.72 - Math.sin(i / 8 * Math.PI) * 0.1, -0.34, 0.03, 0.035, 0.035, i % 2 ? GOLD : GOLDL, MAT.iron, 0.008);
  }),
  bags: part(m => { for (const s of [-1, 1]) { block(m, s * 0.28, 0.54, 0.1, 0.13, 0.27, 0.34, [0.55, 0.3, 0.16], MAT.cloth, 0.05); block(m, s * 0.35, 0.6, 0.1, 0.02, 0.09, 0.3, [0.4, 0.2, 0.1], MAT.cloth); block(m, s * 0.365, 0.56, 0.1, 0.02, 0.05, 0.06, GOLD, MAT.iron); } block(m, 0, 0.8, 0.1, 0.55, 0.06, 0.1, [0.4, 0.2, 0.1], MAT.cloth); }),
  leg: part(m => { seg3(m, [0, 0, 0], [0, -0.36, 0], 0.075, 0.045, GOATW, MAT.plain, 6); block(m, 0, -0.38, -0.01, 0.09, 0.08, 0.11, INKC); })
};
function drawGoat(out, g, t, speed) {
  const root = M4.chain(M4.trans(g.pos[0], g.pos[1], g.pos[2]), M4.ry(g.yaw));
  const bob = speed > 0.5 ? Math.abs(Math.sin(t * 11)) * 0.06 : Math.sin(t * 2) * 0.008;
  const body = M4.chain(root, M4.trans(0, bob, 0), M4.rx(g.hop ? Math.cos(g.hop.t * Math.PI) * 0.45 : g.taut ? 0.25 : 0));
  out.push([GOAT.body, body], [GOAT.bags, body]);
  [[-1, -0.24], [1, -0.24], [-1, 0.3], [1, 0.3]].forEach(([s, z], i) => { const swing = g.hop ? (z < 0 ? 0.9 : -0.9) : speed > 0.5 ? Math.sin(t * 11 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.7 : g.taut ? 0.5 : 0; out.push([GOAT.leg, M4.chain(root, M4.trans(s * 0.15, 0.4 + bob, z), M4.rx(swing))]); });
}

/* ---------- loot and tools ---------- */
const LOOTMESH = {
  banana: part(m => { let last = [-0.22, 0.12, 0]; for (let i = 1; i <= 5; i++) { const t = i / 5, q = [-0.22 + t * 0.44, 0.12 - Math.sin(t * Math.PI) * 0.1 + t * 0.06, 0]; seg3(m, last, q, 0.03 + Math.sin((t - 0.2) * Math.PI) * 0.05, 0.03 + Math.sin(t * Math.PI) * 0.05, GOLDL, MAT.iron, 6); last = q; } block(m, 0.235, 0.19, 0, 0.04, 0.06, 0.04, BARK); }),
  idol: part(m => { block(m, 0, 0.05, 0, 0.34, 0.1, 0.3, [0.4, 0.42, 0.45], MAT.stone); blob(m, 0, 0.24, 0, 0.15, 0.15, 0.13, GOLD, MAT.iron, 7, 4); blob(m, 0, 0.46, 0, 0.13, 0.12, 0.12, GOLD, MAT.iron, 7, 4); for (const s of [-1, 1]) { blob(m, s * 0.14, 0.47, 0, 0.04, 0.06, 0.04, GOLD, MAT.iron, 6, 3); blob(m, s * 0.045, 0.47, -0.11, 0.022, 0.022, 0.012, [0.3, 1, 0.8], MAT.glow, 6, 3); seg3(m, [s * 0.12, 0.3, 0], [s * 0.19, 0.12, -0.08], 0.04, 0.035, GOLD, MAT.iron, 5); } }),
  gem: part(m => { const top = [0, 0.56, 0], bot = [0, 0.04, 0]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = (i + 1) / 6 * Math.PI * 2, p = [Math.cos(a) * 0.21, 0.34, Math.sin(a) * 0.21], q = [Math.cos(b) * 0.21, 0.34, Math.sin(b) * 0.21]; face(m, p, q, top, [0, 0.3, 0], i % 2 ? [0.3, 0.95, 1] : [0.55, 0.8, 1], MAT.glow); face(m, p, q, bot, [0, 0.3, 0], i % 2 ? [0.12, 0.55, 0.9] : [0.2, 0.75, 1], MAT.glow); } }),
  relic: part(m => { block(m, 0, 0.3, 0, 0.46, 0.58, 0.14, [0.52, 0.55, 0.5], MAT.stone, 0.05); block(m, 0, 0.6, 0, 0.34, 0.1, 0.14, [0.52, 0.55, 0.5], MAT.stone, 0.04); for (const [y, w] of [[0.44, 0.24], [0.3, 0.12], [0.18, 0.28]]) block(m, 0, y, -0.075, w, 0.05, 0.02, [0.4, 1, 0.6], MAT.glow); blob(m, 0, 0.33, -0.08, 0.06, 0.06, 0.02, GOLDL, MAT.glow, 7, 3); }),
  crown: part(m => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2, p = [Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3], q = [Math.cos(b) * 0.3, 0.06, Math.sin(b) * 0.3]; seg3(m, [p[0], 0.1, p[2]], [q[0], 0.1, q[2]], 0.07, 0.07, GOLD, MAT.iron, 5); if (i % 2 === 0) { seg3(m, [p[0], 0.1, p[2]], [p[0] * 1.15, 0.42, p[2] * 1.15], 0.07, 0.01, GOLDL, MAT.iron, 5); blob(m, p[0] * 1.17, 0.46, p[2] * 1.17, 0.045, 0.045, 0.045, [0.3, 0.9, 1], MAT.glow, 6, 3); } else blob(m, p[0] * 1.2, 0.11, p[2] * 1.2, 0.04, 0.05, 0.04, [1, 0.2, 0.3], MAT.glow, 6, 3); } })
};
const PROPS = {
  pack: part(m => { block(m, 0, 0, 0, 0.5, 0.42, 0.22, [0.62, 0.34, 0.16], MAT.cloth, 0.08); block(m, 0, 0.17, 0.02, 0.54, 0.12, 0.26, [0.45, 0.24, 0.12], MAT.cloth, 0.05); block(m, 0, 0.1, 0.16, 0.1, 0.08, 0.03, GOLD, MAT.iron); }),
  shroom: part(m => { seg3(m, [0, 0, 0], [0, 0.32, 0], 0.22, 0.16, [0.95, 0.9, 0.78], MAT.plain, 8); blob(m, 0, 0.4, 0, 0.75, 0.24, 0.75, [0.95, 0.18, 0.2], MAT.plain, 10, 4); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.18 + (i % 3) * 0.17; blob(m, Math.cos(a) * r, 0.6 - r * 0.14, Math.sin(a) * r, 0.09, 0.035, 0.09, WHITEC, MAT.plain, 7, 3); } }),
  pillow: part(m => { blob(m, 0, 0.16, 0, 0.9, 0.2, 0.7, [0.93, 0.95, 1], MAT.cloth, 9, 4); blob(m, 0, 0.3, 0, 0.5, 0.07, 0.38, [1, 0.78, 0.86], MAT.cloth, 9, 3); for (const x of [-0.82, 0.82]) for (const z of [-0.6, 0.6]) blob(m, x, 0.1, z, 0.09, 0.07, 0.09, [0.93, 0.95, 1], MAT.cloth, 6, 3); }),
  leaf: part(m => { const mid = [0, 0.2, 0]; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2, p = [Math.cos(a) * 1.25, -0.06 + Math.abs(Math.sin(a)) * 0.04, Math.sin(a) * 0.8], q = [Math.cos(b) * 1.25, -0.06 + Math.abs(Math.sin(b)) * 0.04, Math.sin(b) * 0.8]; flat(m, mid, p, q, i % 2 ? LEAFG : [0.32, 0.75, 0.24], MAT.leaf); } seg3(m, [0, 0.2, 0.8], [0, 0.2, -0.85], 0.035, 0.015, [0.55, 0.75, 0.3], MAT.plain, 4); seg3(m, [0, 0.17, 0], [0.32, -0.3, 0], 0.025, 0.025, BARK, MAT.wood, 4); seg3(m, [0, 0.17, 0], [-0.32, -0.3, 0], 0.025, 0.025, BARK, MAT.wood, 4); }),
  boot: part(m => { seg3(m, [0, 0, 0], [0, -0.07, 0], 0.13, 0.13, [0.9, 0.2, 0.2], MAT.plain, 8); for (let i = 0; i < 4; i++) seg3(m, [-0.1 + (i % 2) * 0.2, -0.09 - i * 0.035, 0], [0.1 - (i % 2) * 0.2, -0.12 - i * 0.035, 0], 0.016, 0.016, [0.75, 0.8, 0.85], MAT.iron, 4); }),
  claw: part(m => { for (let i = -1; i <= 1; i++) seg3(m, [i * 0.07, -0.45, -0.14], [i * 0.09, -0.56, -0.26], 0.025, 0.004, [0.85, 0.9, 1], MAT.iron, 4); }),
  balloon: part(m => { blob(m, 0, 1.25, 0, 0.42, 0.5, 0.42, [1, 0.3, 0.45], MAT.plain, 10, 6); blob(m, -0.14, 1.45, -0.28, 0.08, 0.12, 0.05, [1, 0.75, 0.8], MAT.glow, 6, 3); seg3(m, [0, 0.76, 0], [0, 0.68, 0], 0.07, 0.02, [1, 0.3, 0.45], MAT.plain, 6); seg3(m, [0, 0.68, 0], [0, 0, 0], 0.008, 0.008, WHITEC, MAT.cloth, 3); }),
  umbrella: part(m => { const top = [0, 0.42, 0]; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2; flat(m, top, [Math.cos(a) * 0.95, 0.06, Math.sin(a) * 0.95], [Math.cos(b) * 0.95, 0.06, Math.sin(b) * 0.95], i % 2 ? GOLD : [0.95, 0.2, 0.3], MAT.cloth); } seg3(m, [0, 0.42, 0], [0, -0.55, 0], 0.025, 0.025, BARK, MAT.wood, 5); }),
  spark: part(m => block(m, 0, 0, 0, 0.12, 0.12, 0.12, [1, 0.85, 0.3], MAT.glow, 0.03)),
  dust: part(m => blob(m, 0, 0, 0, 0.14, 0.12, 0.14, [0.85, 0.78, 0.62], MAT.plain, 6, 3)),
  crystal: part(m => { for (const [x, z, h, lx] of [[0, 0, 1.0, 0], [-0.3, 0.1, 0.65, -0.2], [0.28, -0.08, 0.75, 0.22], [0.05, 0.3, 0.45, 0.05]]) { seg3(m, [x, 0, z], [x + lx * 0.6, h * 0.75, z], 0.16, 0.14, [0.3, 0.9, 1], MAT.glow, 5); seg3(m, [x + lx * 0.6, h * 0.75, z], [x + lx, h, z], 0.14, 0.005, [0.65, 0.97, 1], MAT.glow, 5); } blob(m, 0, 0.04, 0, 0.55, 0.14, 0.5, [0.35, 0.34, 0.38], MAT.rock, 7, 3, 0.15); }),
  flame: part(m => { seg3(m, [0, 0.05, 0], [0, 0.5, 0], 0.22, 0.005, [1, 0.55, 0.1], MAT.glow, 6); seg3(m, [0.05, 0.05, -0.02], [-0.03, 0.34, 0], 0.13, 0.005, [1, 0.88, 0.25], MAT.glow, 5); }),
  rung: part(m => block(m, 0, 0, 0, 1, 1, 1, [0.62, 0.42, 0.22], MAT.wood, 0.08))
};

/* ---------- the mountain ---------- */
function mountainMesh(L) {
  const M = new Mesher(), R = rng(97);
  const LOOKS = { mud: [[0.36, 0.62, 0.2], MAT.grass], grass: [[0.3, 0.66, 0.22], MAT.grass], root: [[0.66, 0.44, 0.22], MAT.wood], cliff: [[0.82, 0.48, 0.24], MAT.rock], log: [[0.6, 0.34, 0.15], MAT.wood], ledge: [[0.9, 0.62, 0.3], MAT.plank], ruin: [[0.62, 0.68, 0.56], MAT.stone], snow: [[0.95, 0.97, 1.02], MAT.snow], edge: [[0.55, 0.34, 0.24], MAT.rock], trunk: [BARK, MAT.wood], branch: [[0.62, 0.4, 0.2], MAT.plank] };
  for (const b of L.boxes) {
    const look = LOOKS[b.kind]; if (!look) continue;
    const lo = [b.min[0], Math.max(b.min[1], -12), b.min[2]], [x1, y1, z1] = b.max, x0 = b.min[0], z0 = b.min[2], w = x1 - x0, d = z1 - z0;
    M.box(lo, b.max, look[0], look[1], b.kind === 'log' ? 0.6 : b.kind === 'snow' ? 0.35 : 0.14);
    if (b.kind === 'cliff' || b.kind === 'ruin') M.box([x0 - 0.06, y1 - 0.2, z0 - 0.06], [x1 + 0.06, y1 + 0.02, z1 + 0.06], [0.3, 0.66, 0.22], MAT.grass, 0.08);
    if (b.kind === 'cliff' || b.kind === 'edge') for (let i = 0; i < Math.min(46, (w + d) * 1.4); i++) {      /* lumps of rock along the foot and face */
      const side = R() < (w > d ? 0.8 : 0.2), px = side ? x0 + R() * w : (x0 + x1) / 2 < 0 ? x1 : x0, pz = side ? (z1 < 0 && R() < 0.8 ? z1 : z0) : z0 + R() * d, py = Math.max(lo[1], 0) + R() * Math.max(0.5, y1 - Math.max(lo[1], 0) - 0.8), r = 0.12 + R() * 0.16;
      blob(M, px, py, pz, r * 1.4, r, r, [look[0][0] * (0.75 + R() * 0.3), look[0][1] * (0.75 + R() * 0.3), look[0][2] * 0.9], MAT.rock, 6, 3, 0.2);
    }
    if (b.kind === 'log') for (let i = 0; i < 26; i++) blob(M, x0 + R() * w, y1 + 0.02, z0 + R() * d, 0.24, 0.1, 0.2, LEAFD, MAT.leaf, 6, 3);
    if (b.kind === 'branch') for (let i = 0; i < 15; i++) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = i * 2.4, r = 0.4 + (i % 4) * 0.5; blob(M, cx + Math.cos(a) * r, y1 + 0.7 + (i % 3) * 0.55 + 1.1, cz + Math.sin(a) * r, 1.05, 0.7, 1.05, i % 2 ? LEAFG : LEAFD, MAT.leaf, 6, 4, 0.18); }
    if (b.kind === 'branch') seg3(M, [(x0 + x1) / 2, y1 - 0.2, (z0 + z1) / 2], [(x0 + x1) / 2, y1 + 1.9, (z0 + z1) / 2], 0.34, 0.2, BARK, MAT.wood, 6);
    /* grass tufts and flowers on anything green or muddy */
    if (b.kind === 'mud' || b.kind === 'grass') for (let i = 0; i < Math.min(230, w * d * 0.35); i++) {
      const x = x0 + 0.3 + R() * (w - 0.6), z = z0 + 0.3 + R() * (d - 0.6); if (L.boxes.some(q => q !== b && x > q.min[0] - 0.2 && x < q.max[0] + 0.2 && z > q.min[2] - 0.2 && z < q.max[2] + 0.2 && q.max[1] > y1 + 0.05 && q.min[1] < y1 + 1)) continue;
      const h = 0.2 + R() * 0.35, c = [0.2 + R() * 0.2, 0.62 + R() * 0.2, 0.16];
      for (let k = 0; k < 3; k++) { const a = R() * 6.28, dx = Math.cos(a) * 0.09, dz = Math.sin(a) * 0.09; flat(M, [x - dz * 0.5, y1, z + dx * 0.5], [x + dz * 0.5, y1, z - dx * 0.5], [x + dx * 1.5, y1 + h, z + dz * 1.5], c, MAT.tuft); }
      if (i % 13 === 0) blob(M, x, y1 + h * 0.8, z, 0.08, 0.08, 0.08, [[1, 0.85, 0.2], [1, 0.4, 0.6], [1, 1, 1]][i % 3], MAT.plain, 6, 3);
    }
  }
  /* the mud slide: a smooth chute with wooden lips */
  for (const r of L.ramps) {
    const N = 16; let last = null;
    for (let i = 0; i <= N; i++) {
      const z = r.z0 + (r.z1 - r.z0) * i / N, y = Core.rampY(r, z);
      if (last) { const [pz, py] = last, a = [r.x0, py, pz], b = [r.x1, py, pz], c = [r.x1, y, z], d = [r.x0, y, z], col = i % 2 ? [0.55, 0.32, 0.16] : [0.62, 0.38, 0.19];
        face(M, a, b, c, [(r.x0 + r.x1) / 2, -40, z], col, MAT.mud); face(M, a, c, d, [(r.x0 + r.x1) / 2, -40, z], col, MAT.mud);
        for (const x of [r.x0, r.x1]) { face(M, [x, py, pz], [x, y, z], [x, -6, z], [(r.x0 + r.x1) / 2, y - 3, z], DIRT, MAT.rock); face(M, [x, py, pz], [x, -6, z], [x, -6, pz], [(r.x0 + r.x1) / 2, y - 3, z], DIRT, MAT.rock); seg3(M, [x, py + 0.12, pz], [x, y + 0.12, z], 0.17, 0.17, BARK, MAT.wood, 6); } }
      last = [z, y];
    }
  }
  /* the treehouse at base camp */
  for (const [x, z] of [[-10.5, 17], [-7.5, 17], [-10.5, 20], [-7.5, 20]]) seg3(M, [x, 0, z], [x, 3.4, z], 0.22, 0.18, BARK, MAT.wood, 7);
  block(M, -9, 3.5, 18.5, 4.4, 0.25, 4.4, [0.7, 0.48, 0.24], MAT.plank); block(M, -9, 4.6, 19.3, 3.4, 2, 2.6, [0.85, 0.6, 0.3], MAT.plank); block(M, -9, 4.4, 17.98, 1, 1.6, 0.08, INKC);
  seg3(M, [-9, 5.6, 19.3], [-9, 7.4, 19.3], 2.9, 0.05, [0.95, 0.72, 0.2], MAT.cloth, 7);
  for (let i = 0; i < 8; i++) block(M, -7.1, 0.35 + i * 0.42, 16.6 + i * 0.02, 0.8, 0.09, 0.12, [0.7, 0.48, 0.24], MAT.wood);
  for (const x of [-7.5, -6.7]) seg3(M, [x, 0, 16.6], [x, 3.6, 16.75], 0.06, 0.06, BARK, MAT.wood, 5);
  for (let i = 0; i < 7; i++) flat(M, [-11 + i * 0.6, 3.35, 16.3], [-10.55 + i * 0.6, 3.35, 16.3], [-10.78 + i * 0.6, 2.85, 16.3], [[1, 0.25, 0.3], [1, 0.8, 0.1], [0.2, 0.55, 1]][i % 3], MAT.cloth);
  block(M, 0, 0.03, 14, 5, 0.06, 5, [0.86, 0.68, 0.4], MAT.sand, 0.02);
  /* campfire stones and logs */
  for (const f of L.fires) { const [x, y, z] = f.pos; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; blob(M, x + Math.cos(a) * 0.55, y + 0.08, z + Math.sin(a) * 0.55, 0.16, 0.12, 0.16, [0.55, 0.56, 0.6], MAT.rock, 6, 3, 0.2); } for (let i = 0; i < 3; i++) { const a = i * 2.1; seg3(M, [x + Math.cos(a) * 0.42, y + 0.06, z + Math.sin(a) * 0.42], [x - Math.cos(a) * 0.3, y + 0.24, z - Math.sin(a) * 0.3], 0.09, 0.08, BARK, MAT.wood, 6); } }
  /* the rope arches the vines hang from */
  for (const v of L.vines) { const [x, y, z] = v.top; seg3(M, [x - 5.2, y + 0.3, z], [x + 5.2, y + 0.3, z], 0.3, 0.3, BARK, MAT.wood, 7); for (let i = 0; i < 9; i++) blob(M, x - 4.4 + i * 1.1, y + 0.5, z + (i % 2 - 0.5) * 0.5, 0.75, 0.42, 0.75, i % 2 ? LEAFG : LEAFD, MAT.leaf, 6, 3, 0.2); }
  for (const x of [-18, 18]) for (const z of [-45, -53]) seg3(M, [x, 3, z], [x * 0.55, 23.6, z], 0.55, 0.32, BARK, MAT.wood, 7);
  /* jungle beyond the walls, and far green peaks */
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, z = 30 - (i * 1.47 % 135), x = s * (23 + R() * 13), h = 4 + R() * 12; seg3(M, [x, -8, z], [x, h, z], 0.55, 0.3, BARK, MAT.wood, 5); for (let k = 0; k < 3; k++) blob(M, x + (R() - 0.5) * 2, h + k * 1.3, z + (R() - 0.5) * 2, 2.6 - k * 0.6, 1.5, 2.6 - k * 0.6, k % 2 ? LEAFG : LEAFD, MAT.leaf, 6, 3, 0.2); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = 135 + (i % 3) * 22, h = 22 + (i * 7 % 29), x = Math.cos(a) * r, z = -40 + Math.sin(a) * r; seg3(M, [x, -30, z], [x, h, z], 34, 3, [0.14, 0.42 + (i % 3) * 0.06, 0.36], MAT.rock, 7); }
  /* the sleeping giant's head, resting beyond the summit */
  blob(M, 0, 23, -128, 20, 17, 16, [0.5, 0.62, 0.38], MAT.rock, 14, 9, 0.05);
  blob(M, 0, 21, -112, 3.6, 3.2, 3.8, [0.62, 0.52, 0.34], MAT.rock, 9, 5, 0.06);      /* nose */
  for (const s of [-1, 1]) { seg3(M, [s * 4, 27.5, -112.6], [s * 11, 26.8, -114], 0.55, 0.3, INKC, MAT.plain, 5); seg3(M, [s * 3.6, 30.6, -112.6], [s * 12, 32, -115], 1.3, 0.8, LEAFD, MAT.leaf, 6); blob(M, s * 20, 23, -128, 3, 5, 3, [0.5, 0.62, 0.38], MAT.rock, 8, 5, 0.1); }
  seg3(M, [-6, 15, -113], [6, 15, -113], 0.9, 0.9, [0.3, 0.14, 0.14], MAT.plain, 6);
  for (let i = 0; i < 60; i++) { const a = i * 2.4, r = (i % 9) / 9 * 15; blob(M, Math.cos(a) * r, 40 + Math.sin(i) * 1.2 - r * r * 0.02, -128 + Math.sin(a) * r * 0.7, 3, 2, 3, i % 2 ? LEAFG : LEAFD, MAT.leaf, 6, 3, 0.2); }
  return M;
}
