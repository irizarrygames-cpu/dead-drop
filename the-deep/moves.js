'use strict';
/* The Deep: your arms and legs. Every limb has a joint and reaches for a real place: the rock when you climb,
   the floor when you walk, the water when you swim. */
(function (root) {
root.DeepMoves = function (K) {
const { G, ball, tube, part, draw, M, size, move, norm, cross, sub, probe, cast, clamp, mix, smooth } = K;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], times = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], len = a => Math.hypot(a[0], a[1], a[2]);

/* ---------- the pieces ---------- */
const JACKET = [1, 0.72, 0.1], SEAM = [0.82, 0.52, 0.06], TEAL = [0.1, 0.55, 0.6], TEAL2 = [0.06, 0.4, 0.47], GLOVE = [0.92, 0.3, 0.2], PAD = [0.72, 0.21, 0.16], CUFF = [1, 0.88, 0.55], BOOT = [0.46, 0.25, 0.13], SOLE = [0.16, 0.12, 0.14], LACE = [1, 0.9, 0.7], PATCH = [0.95, 0.5, 0.2];
const ring = (o, y, r, t, col) => { const n = 18; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; tube(o, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r], t, t, col, null, 0, 6); } };
/* ---------- a whole arm or leg is ONE bending tube, so there are no joints to poke through each other ---------- */
const ONE = [1, 1, 1];
function along(rows, k) { let i = 0; while (i < rows.length - 2 && k > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1], u = smooth((k - a[0]) / (b[0] - a[0])); return mix(a[1], b[1], u); }
function limb(a, joint, b, radii, colour) {
  const l1 = len(sub(joint, a)) || 1e-3, l2 = len(sub(b, joint)) || 1e-3, round = Math.min(l1, l2) * 0.42;
  const c0 = lerp3(joint, a, round / l1), c1 = lerp3(joint, b, round / l2), path = [];
  /* straight, then a smooth curve through the elbow or knee, then straight again */
  for (let i = 0; i < 7; i++) path.push(lerp3(a, c0, i / 7));
  for (let i = 0; i <= 10; i++) { const t = i / 10; path.push(lerp3(lerp3(c0, joint, t), lerp3(joint, c1, t), t)); }
  for (let i = 1; i <= 8; i++) path.push(lerp3(c1, b, i / 8));
  const far = [0]; for (let i = 1; i < path.length; i++) far.push(far[i - 1] + len(sub(path[i], path[i - 1])));
  const total = far[far.length - 1] || 1, SIDES = 16, rings = [];
  let side = null;
  path.forEach((p, i) => {
    const d = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    if (!side) side = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    side = norm(sub(side, times(d, dot(side, d))));          /* carried along the limb, so it never twists */
    const up = cross(d, side), k = far[i] / total, r = along(radii, k);
    rings.push(Array.from({ length: SIDES + 1 }, (_, j) => { const q = j / SIDES * 6.2832, n = [side[0] * Math.cos(q) + up[0] * Math.sin(q), side[1] * Math.cos(q) + up[1] * Math.sin(q), side[2] * Math.cos(q) + up[2] * Math.sin(q)]; return { p: [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n, c: colour(k, n) }; }));
  });
  const out = [], put = v => out.push(v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2], v.c[0], v.c[1], v.c[2], ONE[0], ONE[1], ONE[2], 0);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < SIDES; j++) { const A = rings[i][j], B = rings[i][j + 1], C = rings[i + 1][j + 1], D = rings[i + 1][j]; put(A); put(B); put(C); put(A); put(C); put(D); }
  /* rounded off at both ends */
  for (const [at, ri, way] of [[path[0], 0, -1], [path[path.length - 1], rings.length - 1, 1]]) {
    const i = ri, d = times(norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])), way), r = along(radii, far[i] / total);
    /* a real dome, ring by ring, so an arm seen end on is round and not a flat plate */
    let last = rings[ri];
    for (let s = 1; s <= 4; s++) {
      const e = s / 4 * 1.5708, ce = Math.cos(e), se = Math.sin(e), next = rings[ri].map(v => ({ p: add(add(at, times(v.n, r * ce)), times(d, r * 0.85 * se)), n: norm(add(times(v.n, ce), times(d, se))), c: v.c }));
      for (let j = 0; j < SIDES; j++) { put(last[j]); put(last[j + 1]); put(next[j + 1]); put(last[j]); put(next[j + 1]); put(next[j]); }
      last = next;
    }
  }
  K.stream(out);
}
const TROUSER = TEAL;
/* a fat cartoon hiking boot in one piece, toe towards -z, ankle at the origin */
const BOOTM = part(o => {
  const rbox = (x, y, z, c, h, r) => { const qx = Math.abs(x - c[0]) - h[0] + r, qy = Math.abs(y - c[1]) - h[1] + r, qz = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r; };
  const melt_ = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
  const field = (x, y, z) => {
    const ankle = Math.max(Math.hypot(x, z * 1.05) - 0.088, Math.abs(y - 0.01) - 0.072);
    let d = melt_(ankle, rbox(x, y, z, [0, -0.048, -0.055], [0.1, 0.055, 0.15], 0.05), 0.05);
    d = melt_(d, Math.hypot(x / 1.1, (y + 0.043) * 1.35, z + 0.165) - 0.072, 0.04);          /* round toe */
    d = melt_(d, Math.hypot(x, y - 0.082, z) - 0.02 > 0.2 ? 1 : Math.hypot(Math.hypot(x, z) - 0.082, y - 0.08) - 0.02, 0.012);          /* padded collar */
    return Math.min(d, rbox(x, y, z, [0, -0.105, -0.062], [0.112, 0.024, 0.198], 0.022));          /* thick sole */
  };
  K.sculpt(o, field, (x, y, z, n) => (y < -0.086 ? (y < -0.112 ? [0.1, 0.08, 0.1] : [0.2, 0.15, 0.17]) : y > 0.062 ? [0.72, 0.45, 0.22] : z < -0.165 ? [0.36, 0.19, 0.1] : [0.52, 0.29, 0.14]), [-0.13, -0.14, -0.28], [0.13, 0.12, 0.11], 0.012);
  for (let i = 0; i < 3; i++) { const z = -0.07 - i * 0.036, y = 0.045 - i * 0.016; tube(o, [-0.04, y - 0.006, z], [0.04, y + 0.004, z - 0.02], 0.0085, 0.0085, LACE, null, 0, 6); tube(o, [0.04, y - 0.006, z], [-0.04, y + 0.004, z - 0.02], 0.0085, 0.0085, LACE, null, 0, 6); for (const s of [-1, 1]) ball(o, [s * 0.047, y - 0.008, z - 0.008], [0.011, 0.011, 0.011], [0.8, 0.84, 0.95], null, 0, 8, 6); }
});
/* ---------- gloves: each one is sculpted as a single skin, so there is no ball with sticks on it ----------
   wrist at the origin, fingers towards -z, the back of the hand up, thumb on +x. The palm, knuckles, fingers and
   thumb are melted together and then the surface of the whole lot is built in one go */
function capsule(px, py, pz, c) {
  const x = px - c[0], y = py - c[1], z = pz - c[2], bx = c[3] - c[0], by = c[4] - c[1], bz = c[5] - c[2], t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1);
  return Math.hypot(x - bx * t, y - by * t, z - bz * t) - mix(c[6], c[7], t);
}
const melt = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const chain = (pts, radii) => pts.slice(1).map((p, i) => [...pts[i], ...p, radii[i], radii[i + 1]]);
/* fingers: four lists of joints, thumb: one more */
function sculpt(fingers, thumb) {
  const F = fingers.map(pts => { const n = pts.length - 1, radii = pts.map((_, i) => { const k = i / n; return mix(0.0142, 0.0108, k) + Math.max(0, 1 - Math.abs(k - 0.42) * 7) * 0.0012 + Math.max(0, 1 - Math.abs(k - 0.74) * 9) * 0.0008; }); return chain(pts, radii); });
  const T = chain(thumb, thumb.map((_, i) => { const k = i / (thumb.length - 1); return k < 0.3 ? mix(0.026, 0.0175, k / 0.3) : mix(0.0175, 0.012, (k - 0.3) / 0.7); }));
  const knuckles = fingers.map(p => [p[0][0], 0.005, p[0][2] + 0.006]);
  const palm = (x, y, z) => {
    /* a flat pad, wider at the knuckles than at the wrist, with rounded edges */
    const w = 0.041 + clamp((-z - 0.01) / 0.08, 0, 1) * 0.013, r = 0.015, qx = Math.abs(x) - w + r, qy = Math.abs(y + 0.001) - 0.0185 + r * 0.9, qz = Math.abs(z + 0.046) - 0.043 + r;
    let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    d = melt(d, capsule(x, y, z, [0, -0.001, 0.02, 0, -0.001, -0.02, 0.034, 0.038]), 0.016);
    d = melt(d, capsule(x, y, z, [0.026, -0.008, -0.012, 0.045, -0.012, -0.05, 0.022, 0.018]), 0.014);          /* the fleshy base of the thumb */
    for (const k of knuckles) d = melt(d, Math.hypot(x - k[0], y - k[1], z - k[2]) - 0.0152, 0.009);
    return d;
  };
  const one = (list, x, y, z) => { let d = 1; for (const c of list) d = Math.min(d, capsule(x, y, z, c)); return d; };
  const parts = (x, y, z) => ({ p: palm(x, y, z), f: F.map(f => one(f, x, y, z)), t: one(T, x, y, z) });
  const field = (x, y, z) => { const P = parts(x, y, z); let d = Math.min(...P.f); d = melt(P.p, d, 0.011); return melt(d, P.t, 0.012); };
  /* surface nets over a box round the hand */
  const all = fingers.concat([thumb]).flat(), lo = [-0.07, -0.045, -0.11], hi = [0.075, 0.04, 0.045];
  for (const p of all) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c] - 0.03); hi[c] = Math.max(hi[c], p[c] + 0.03); }
  const C = 0.0046, N = lo.map((v, c) => Math.ceil((hi[c] - v) / C) + 1), val = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) val[id(i, j, k)] = field(lo[0] + i * C, lo[1] + j * C, lo[2] + k * C);
  const vert = new Map(), EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cube = new Float64Array(8);
  const LEATHER = [0.8, 0.47, 0.25];
  const colour = (x, y, z, n) => {
    const P = parts(x, y, z), blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
    /* a leather palm and finger pads underneath, a padded patch over each knuckle, shade down between the fingers */
    let col = blend(GLOVE, LEATHER, smooth((-n[1] - 0.25) / 0.45));
    for (const k of knuckles) col = blend(col, PAD, smooth((0.015 - Math.hypot((x - k[0]) * 1.2, z - k[2] - 0.002)) / 0.006) * smooth((n[1] - 0.2) / 0.4));
    const near = P.f.slice().sort((a, b) => a - b), shade = 1 - 0.3 * smooth((0.006 - near[1]) / 0.006) * smooth((0.004 - near[0]) / 0.004);
    return [col[0] * shade, col[1] * shade, col[2] * shade];
  };
  const vertex = (i, j, k) => {
    const key = id(i, j, k); let v = vert.get(key); if (v !== undefined) return v;
    for (let c = 0; c < 8; c++) cube[c] = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of EDGES) { if ((cube[a] < 0) === (cube[b] < 0)) continue; const t = cube[a] / (cube[a] - cube[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; n++; }
    if (!n) v = null; else {
      const p = [lo[0] + (i + x / n) * C, lo[1] + (j + y / n) * C, lo[2] + (k + z / n) * C], e = 0.0022;
      const no = norm([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]);
      v = { p, n: no, c: colour(p[0], p[1], p[2], no) };
    }
    vert.set(key, v); return v;
  };
  return part(o => {
    const quad = (a, b, c, d, flip) => { if (a && b && c && d) for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) K.corner(o, v.p, v.n, v.c, [1, 1, 1], 0); };
    for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
      const a = val[id(i, j, k)] < 0;
      if (a !== (val[id(i + 1, j, k)] < 0)) quad(vertex(i, j - 1, k - 1), vertex(i, j, k - 1), vertex(i, j, k), vertex(i, j - 1, k), !a);
      if (a !== (val[id(i, j + 1, k)] < 0)) quad(vertex(i - 1, j, k - 1), vertex(i - 1, j, k), vertex(i, j, k), vertex(i, j, k - 1), !a);
      if (a !== (val[id(i, j, k + 1)] < 0)) quad(vertex(i - 1, j - 1, k), vertex(i, j - 1, k), vertex(i, j, k), vertex(i - 1, j, k), !a);
    }
    /* the cuff, with its strap and buckle */
    tube(o, [0, -0.001, 0.046], [0, -0.001, 0.012], 0.046, 0.043, CUFF, null, 0, 24); tube(o, [0, -0.001, 0.03], [0, -0.001, 0.02], 0.0485, 0.0485, PAD, null, 0, 24); ball(o, [0, 0.047, 0.025], [0.014, 0.006, 0.011], [0.85, 0.88, 0.96], null, 0, 12, 8);
  });
}
/* a free hand: curl 0 open .. 1 a fist */
function glove(curl) {
  const fingers = [0, 1, 2, 3].map(i => {
    const x = -0.0405 + i * 0.027, L = [0.082, 0.096, 0.091, 0.07][i], splay = (i - 1.5) * 0.11 * (1 - curl), pts = [[x * 0.92, 0.002, -0.06], [x, 0.004, -0.088]];
    let a = curl * 0.25, at = pts[1];
    for (const [share, bend] of [[0.44, 0.9], [0.32, 1.25], [0.24, 0.95]]) { a += curl * bend; const l = L * share; at = [at[0] + Math.sin(splay) * l * Math.cos(a), at[1] - Math.sin(a) * l, at[2] - Math.cos(a) * l * Math.cos(splay)]; pts.push(at); }
    return pts;
  });
  return sculpt(fingers, [[0.028, -0.006, -0.018], [0.058, -0.012 - curl * 0.012, -0.05], [mix(0.078, 0.05, curl), -0.016 - curl * 0.026, mix(-0.072, -0.082, curl)], [mix(0.094, 0.028, curl), -0.016 - curl * 0.034, mix(-0.092, -0.096, curl)]]);
}
const GLOVES = [glove(0), glove(0.45), glove(1)];
/* a hand closed round something R thick: the palm lies against it, four fingers hug round the far side and the thumb
   comes over from the other. The middle of the thing is at y -(0.032+R), z -0.085 */
const grips_ = new Map();
function gripGlove(R) {
  const key = R.toFixed(3); let mesh = grips_.get(key); if (mesh) return mesh;
  const cy = -0.032 - R, cz = -0.085, reach_ = R + 0.013;
  const fingers = [0, 1, 2, 3].map(i => {
    const x = -0.0405 + i * 0.027, L = clamp(reach_ * [2.6, 2.85, 2.75, 2.3][i], 0.08, 0.21), turn = Math.min(4.3, L / reach_), pts = [[x * 0.92, 0.002, -0.06], [x, 0.001, -0.086]];
    for (let k = 1; k <= 6; k++) { const a = k / 6 * turn; pts.push([x * 1.03, cy + Math.cos(a) * reach_, cz - 0.006 - Math.sin(a) * reach_]); }
    return pts;
  });
  const far = R + 0.016, sweep = Math.min(2.3, 0.14 / far + 0.55), thumb = [[0.028, -0.006, -0.018], [0.05, -0.012, -0.04]];
  for (let k = 1; k <= 5; k++) { const u = k / 5, a = mix(0.35, sweep, u); thumb.push([mix(0.056, 0.042, u), cy + Math.cos(a) * far, cz + Math.sin(a) * far]); }
  mesh = sculpt(fingers, thumb); grips_.set(key, mesh); return mesh;
}

/* ---------- joints ---------- */
/* two bones from a root to a target; the joint bends towards pole. Returns [joint, end] */
function reach(a, to, l1, l2, pole) {
  let d = sub(to, a), dist = len(d) || 1e-4; const dir = times(d, 1 / dist), stretch = clamp(dist / ((l1 + l2) * 0.985), 1, 1.45), x = l1 * stretch, y = l2 * stretch, far = clamp(dist, Math.abs(x - y) + 0.01, x + y - 0.002);
  const along = (x * x - y * y + far * far) / (2 * far), off = Math.sqrt(Math.max(0, x * x - along * along)), side = norm(sub(pole, times(dir, dot(pole, dir))));
  return [add(add(a, times(dir, along)), times(side, off)), add(a, times(dir, far))];
}
/* stretch a unit long mesh (hanging down its own -y) from a to b */
function bone(a, b, back) {
  const y = sub(a, b), u = norm(y); let z = sub(back, times(u, dot(back, u))); if (len(z) < 0.01) z = [u[1], -u[0], 0]; z = norm(z); const x = cross(u, z);
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, a[0], a[1], a[2], 1]);
}
/* a frame at p with its -z along fwd and its +y towards up */
function frame(p, fwd, up) {
  const z = norm(times(fwd, -1)); let y = sub(up, times(z, dot(up, z))); if (len(y) < 0.01) y = [0, 0, 1]; y = norm(y); const x = cross(y, z);
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]);
}
const SLEEVE = [[0, 0.098], [0.12, 0.08], [0.45, 0.062], [0.55, 0.068], [0.86, 0.052], [0.9, 0.061], [0.96, 0.052], [1, 0.043]], LEGR = [[0, 0.128], [0.2, 0.118], [0.48, 0.09], [0.6, 0.096], [0.9, 0.074], [0.95, 0.088], [1, 0.078]];
/* look = [jacket, jacket shade, trousers] so the sleeves and legs match the body they grow out of */
function arm(shoulder, wrist, pole, fingers, back, side, curl, scale, look, shaped) {
  const [elbow, end] = reach(shoulder, wrist, 0.33, 0.33, pole), s = scale || 1, J = look ? look[0] : JACKET, D = look ? look[1] : SEAM;
  limb(shoulder, elbow, end, SLEEVE, k => (k > 0.955 ? CUFF : k > 0.87 ? TEAL : (k > 0.84 || (k > 0.14 && k < 0.165)) ? D : J));
  draw(shaped || GLOVES[curl > 0.7 ? 2 : curl > 0.25 ? 1 : 0], M(frame(end, fingers, back), size(side < 0 ? s : -s, s, s)));
  return end;
}
function leg(hip, ankle, pole, toe, look) {
  const [knee, end] = reach(hip, ankle, 0.4, 0.4, pole), T = look ? look[2] : TROUSER, front = norm(pole), dim = [T[0] * 0.7, T[1] * 0.7, T[2] * 0.7];
  limb(hip, knee, end, LEGR, (k, n) => (k > 0.91 ? dim : k > 0.47 && k < 0.63 && dot(n, front) > 0.62 ? [T[0] * 0.78, T[1] * 0.78, T[2] * 0.82] : T));
  draw(BOOTM, frame(end, toe, [0, 1, 0]));
}

/* ---------- which way you are going, compared with which way you face ---------- */
const gait = { f: 0, s: 0, speed: 0, wF: 0, wB: 0, wS: 0, k: 0, run: 0, sg: 1, phase: 0 };
function direction(dt) {
  const fx = -Math.sin(G.face), fz = -Math.cos(G.face), f = G.v.x * fx + G.v.z * fz, s = G.v.x * -fz + G.v.z * fx, speed = Math.hypot(G.v.x, G.v.z), ease = 1 - Math.exp(-10 * dt);
  gait.f += (f - gait.f) * ease; gait.s += (s - gait.s) * ease; gait.speed += (speed - gait.speed) * ease;
  const F = Math.max(0, gait.f), B = Math.max(0, -gait.f), S = Math.abs(gait.s), all = F + B + S || 1;
  gait.wF = F / all; gait.wB = B / all; gait.wS = S / all; gait.k = clamp(gait.speed / 3.4, 0, 1); gait.run = clamp((gait.speed - 4.3) / 2, 0, 1); gait.sg = gait.s < 0 ? -1 : 1;
  gait.phase += (gait.wB > 0.5 ? -1 : 1) * (G.stride - (gait.last === undefined ? G.stride : gait.last)); gait.last = G.stride;
}

/* ---------- climbing: each hand and foot takes hold of a real spot on the rock and stays there ---------- */
const grips = [0, 1, 2, 3].map(() => ({ cur: [0, 0, 0], from: [0, 0, 0], to: [0, 0, 0], t: 1 }));
const wall = { on: false, n: [0, 0, 1], t: [1, 0, 0], travel: 0, step: 0, last: [0, 0, 0], sway: 0, tug: 0, grabbed: false };
const SPOT = [{ side: -0.27, y: 1.64, proud: 0.012 }, { side: 0.27, y: 1.47, proud: 0.012 }, { side: -0.34, y: 0.22, proud: 0.14 }, { side: 0.34, y: 0.42, proud: 0.14 }];
function holdAt(side, y, proud) {
  const p = G.p, n = wall.n, t = wall.t, from = [p.x + t[0] * side + n[0] * 0.55, p.y + y, p.z + t[2] * side + n[2] * 0.55];
  const d = cast(from[0], from[1], from[2], -n[0], 0, -n[2], 1.5);
  const far = d < 0 ? 0.55 + 0.36 : d;
  return [from[0] - n[0] * (far - proud), from[1], from[2] - n[2] * (far - proud)];
}
function climb(dt, inp) {
  if (G.state !== 'climb') { wall.on = false; wall.sway *= Math.exp(-8 * dt); wall.tug = 0; return; }
  const p = G.p, fx = -Math.sin(G.face), fz = -Math.cos(G.face), s = probe(p.x + fx * 0.45, p.y + 0.9, p.z + fz * 0.45);
  let n = [s.nx, 0, s.nz]; n = len(n) > 0.2 ? norm(n) : [-fx, 0, -fz];
  wall.n = wall.on ? norm(lerp3(wall.n, n, 1 - Math.exp(-8 * dt))) : n; wall.t = [wall.n[2], 0, -wall.n[0]];
  const here = [p.x, p.y, p.z];
  if (!wall.on) { wall.on = true; wall.travel = 0; wall.step = 0; wall.last = here; grips.forEach((g, i) => { g.cur = holdAt(SPOT[i].side, SPOT[i].y, SPOT[i].proud); g.from = g.cur.slice(); g.to = g.cur.slice(); g.t = 1; }); wall.grabbed = true; }
  const went = sub(here, wall.last); wall.travel += len(went); wall.last = here;
  const up = clamp(inp.mz || 0, -1, 1), side = clamp(inp.mx || 0, -1, 1);
  const move_ = i => { const g = grips[i], q = SPOT[i]; g.from = g.cur.slice(); g.to = holdAt(q.side + side * 0.2, q.y + up * (i < 2 ? 0.24 : 0.16), q.proud); g.t = 0; };
  if (wall.travel > 0.34) {          /* one hand and the opposite foot let go and reach on */
    wall.travel = 0; const h = wall.step++ % 2; move_(h); move_(3 - h); wall.tug = 1;
  }
  grips.forEach((g, i) => {
    const q = SPOT[i];
    if (g.t >= 1 && (Math.abs(g.cur[1] - (p.y + q.y)) > 0.55 || Math.hypot(g.cur[0] - p.x, g.cur[2] - p.z) > 1.05)) move_(i);
    if (g.t < 1) { g.t = Math.min(1, g.t + dt / 0.34); const e = smooth(g.t), lift = Math.sin(e * Math.PI) * 0.13; g.cur = add(lerp3(g.from, g.to, e), times(wall.n, lift)); if (g.t >= 1 && i < 2) wall.grabbed = true; }
  });
  const moving = grips[0].t < 1 ? 1 : grips[1].t < 1 ? -1 : 0;
  wall.sway += (moving * 0.9 - wall.sway) * (1 - Math.exp(-7 * dt)); wall.tug = Math.max(0, wall.tug - dt * 4);
}

/* ---------- where your hands want to be, in front of your eyes: x right, y up, forward is -z ---------- */
/* a loop through a few positions, smooth all the way round */
function loop(keys, u) {
  const n = keys.length, x = ((u % 1) + 1) % 1 * n, i = Math.floor(x), k = x - i, p = j => keys[(i + j + n) % n];
  return p(0).map((_, c) => { const a = p(-1)[c], b = p(0)[c], d = p(1)[c], e = p(2)[c]; return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k); });
}
/* each entry: wrist xyz, fingers xyz, back of the hand xyz, curl */
const hands = [-1, 1].map(d => [d * 0.3, -0.42, -0.38, -d * 0.18, 0.1, -1, d * 0.5, 0.85, 0.1, 0.2]);
function want(i, t) {
  const d = i ? 1 : -1, v = G.v, s = G.stride, breathe = Math.sin(t * 2.1 + i * 0.4) * 0.008;
  const rest = [d * 0.29, -0.4 + breathe, -0.36, -d * 0.2, 0.15, -1, d * 0.6, 0.8, 0.1, 0.25];
  const mixAll = (list) => rest.map((r, c) => list.reduce((sum, [w, p]) => sum + p[c] * w, 0));
  if (G.state === 'walk') {
    const a = Math.sin(gait.phase), c = Math.cos(gait.phase), swing = a * d, run = gait.run;
    const fwd = [d * (0.3 - run * 0.07 - Math.max(0, swing) * 0.05 * run), -0.42 + run * 0.1 + Math.abs(c) * 0.025 + swing * (0.03 + run * 0.13), -0.37 - swing * (0.11 + run * 0.1), -d * 0.2, 0.15 + swing * 0.3 + run * 0.5, -1, d * 0.8, 0.55, 0.15, 0.3 + run * 0.7];
    /* backing up: hands come up and out, open, feeling behind you */
    const back = [d * (0.37 + c * d * 0.025), -0.31 + swing * 0.045, -0.43 + swing * 0.05, -d * 0.1, 0.75, -0.65, d * 0.15, 0.3, 1, 0];
    /* sideways: the hand on that side reaches out for balance, the other comes across your middle */
    const lead = d === gait.sg, side = lead ? [d * (0.4 + a * 0.07), -0.3 + c * 0.03, -0.44, d * 0.55, 0.15, -0.8, d * 0.1, 1, 0.1, 0] : [d * (0.19 - a * 0.08), -0.39 - c * 0.03, -0.37, -d * 0.6, 0.15, -0.8, d * 0.3, 0.9, 0.2, 0.45];
    const going = mixAll([[gait.wF, fwd], [gait.wB, back], [gait.wS, side]]);
    /* looking down, your arms are by your sides where you expect them, not held out in front */
    const down = smooth((-K.looking() - 0.35) / 0.55), side_ = [d * 0.37, -0.62, -0.17, -d * 0.05, -0.75, -0.65, d, 0, 0.25, 0.35], out = rest.map((r, c2) => mix(r, going[c2], gait.k));
    return out.map((v, c2) => mix(v, side_[c2] + (c2 === 2 ? swing * 0.16 * gait.k : 0), down));
  }
  if (G.state === 'air') {
    const fall = clamp(-v.y / 9, 0, 1), rise = clamp(v.y / 7, 0, 1), w = Math.sin(t * 15 + i * 3) * fall;
    return [d * (0.33 + fall * 0.16), -0.3 + rise * 0.14 + fall * 0.08 + w * 0.07, -0.46 + w * 0.05 * d, d * (0.1 + fall * 0.5), 0.45 + rise * 0.4, -0.8, d * 0.2, 0.6, 0.8, 0];
  }
  if (G.state === 'rope') {
    const a = Math.sin(s) * d;
    return [d * 0.114, -0.23 + d * 0.085 + a * 0.08, -0.374 - Math.max(0, a) * 0.015, -d * 0.45, 0, -0.89, d * 0.93, 0, 0.37, 1];
  }
  if (G.hurt && G.state === 'walk') {          /* crawling: one hand reaches while the other drags */
    const q = G.stride * 1.3 + (i ? Math.PI : 0), go = Math.min(1, Math.hypot(v.x, v.z));
    return [d * 0.27, -0.47 + Math.max(0, Math.cos(q)) * 0.07 * go, -0.5 - Math.sin(q) * 0.17 * go, d * 0.14, 0.12, -1, 0, 1, 0.2, 0.2];
  }
  if (G.state === 'down') {          /* sprawled: hands out wide on the floor, then pushing you up */
    const up = smooth(1 - clamp((G.downT || 0) / 0.6, 0, 1));
    return [d * mix(0.5, 0.3, up), mix(-0.34, -0.5, up), mix(-0.5, -0.42, up), d * 0.45, 0.25, -1, 0, 1, 0.3, 0.1];
  }
  /* swimming */
  const under = G.p.y < K.sea() - 1.75, flat = Math.hypot(v.x, v.z), going = flat > 0.8 || Math.abs(v.y) > 1.2;
  if (!going) {          /* treading water: the hands scull little circles, palms down */
    const a = s * 1.3 + i * 0.2;
    return [d * (0.34 + Math.cos(a) * 0.12), -0.34 + Math.sin(a * 2) * 0.025 + breathe, -0.45 + Math.sin(a) * 0.09 * d * d, d * (0.25 - Math.sin(a) * 0.4), 0, -1, d * Math.cos(a) * 0.5, 1, 0, 0.1];
  }
  if (under || flat < 3.4) {          /* breaststroke: reach together, sweep out wide, gather under your chin, shoot forward */
    const u = (s * 0.72) / 6.2832;
    const k = loop([[d * 0.055, -0.17, -0.68, -d * 0.02, 0.05, -1, d * 0.2, 1, 0, 0], [d * 0.34, -0.23, -0.6, d * 0.45, -0.1, -0.9, -d * 0.5, 0.85, 0, 0.15], [d * 0.55, -0.35, -0.34, d * 0.9, -0.25, -0.35, -d * 0.2, 0.8, 0.6, 0.2], [d * 0.24, -0.4, -0.3, -d * 0.3, 0.2, -0.95, d * 0.7, 0.6, 0.2, 0.3], [d * 0.07, -0.27, -0.42, -d * 0.1, 0.1, -1, d * 0.5, 0.9, 0, 0.1]], u);
    return k;
  }
  /* front crawl: one arm spears in while the other pulls under you and comes back over the top */
  return loop([[d * 0.17, -0.13, -0.72, 0, -0.15, -1, d * 0.2, 1, 0, 0], [d * 0.14, -0.33, -0.62, 0, -0.75, -0.7, 0, 0.6, -0.8, 0.15], [d * 0.2, -0.55, -0.3, 0, -1, 0, 0, 0, -1, 0.15], [d * 0.38, -0.46, -0.08, d * 0.1, -0.8, 0.6, d * 0.5, 0.2, -0.8, 0.3], [d * 0.55, -0.1, -0.26, -d * 0.2, -0.5, -0.8, d * 0.7, 0.7, 0, 0.45], [d * 0.36, 0.03, -0.55, -d * 0.1, -0.3, -1, d * 0.3, 1, 0, 0.2]], (s * 0.55) / 6.2832 + i * 0.5);
}

/* full hands: one for a small thing, both for a big one, both up high for your buddy */
function holding(i, t, h, base) {
  if (!h || G.state === 'climb' || G.state === 'rope') return base;
  const d = i ? 1 : -1, bob = G.state === 'walk' ? Math.abs(Math.cos(gait.phase)) * 0.02 * gait.k : 0;
  if (h.over) return [d * 0.37, 0.085 + bob, -0.66, -d * 0.45, 0.05, -1, 0, -1, 0, 0.2];          /* palms up under them */
  if (h.big) return [d * (h.r + 0.047), -0.54 + bob, -0.72, -d * 0.05, 0.1, -1, d, 0.1, 0, 0.1];
  if (i === 0) return base;
  const c = h.charge, shake = c > 0.98 ? Math.sin(t * 45) * 0.008 : 0;
  /* wrist, fingers, back of the hand, curl: palm up under round things, a fist round sticks, fingers hooked over handles */
  const pose = h.grip === 'hang' ? [0.2, -0.25, -0.56, -0.35, -0.02, -0.95, 0.15, 1, 0.05, 1] : [0.2, -0.34, -0.56, -0.62, 0.16, -0.76, 0.76, -0.06, 0.64, 0.5];
  if (h.eating > 0) return [0.1, -0.27 + Math.sin(t * 17) * 0.03, -0.3, -0.75, 0.3, -0.55, 0.45, -0.7, 0.5, 0.45];
  pose[0] += c * 0.19 + shake; pose[1] += c * 0.23 + bob; pose[2] += c * 0.17; pose[4] += c * 0.5; pose[5] += c * 0.7;
  return pose;
}
/* a quick movement on top of whatever the hands are doing: up and back again */
function flourish(i, base) {
  const a = K.action(), long = { pick: 0.3, throw: 0.42, drop: 0.3, stow: 0.42, strike: 0.5, hammer: 0.6, toss: 0.5, open: 0.6 }[a.name];
  if (!long || a.t >= long || G.state === 'climb' || G.state === 'rope') return base;
  const u = a.t / long, w = Math.sin(u * Math.PI), d = i ? 1 : -1, q = base.slice();
  const to = (x, y, z, k) => { q[0] += x * k; q[1] += y * k; q[2] += z * k; };
  if (a.name === 'open') { to(-d * 0.1, 0.12, -0.2, w); q[9] = u > 0.3 ? 1 : 0; return q; }
  if (i === 0) { if (a.name === 'strike') { to(0.3, 0.1, -0.1, w); q[9] = 1; } return q; }
  if (a.name === 'pick') { const k = 1 - smooth(u); to(-0.12, -0.02, -0.3, k); q[5] -= k * 0.3; }
  else if (a.name === 'throw') { to(-0.2, 0.2 - u * 0.45, -0.34, Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.75)); q[3] -= w * 0.2; q[4] -= u * w * 1.1; q[9] = u < 0.6 ? 0 : q[9]; }
  else if (a.name === 'drop') { to(-0.04, -0.1, -0.1, w); q[9] = 0; }
  else if (a.name === 'stow') { to(0.2, 0.2, 0.36, w); q[4] += w * 1.2; q[5] += w * 1.4; }
  else if (a.name === 'strike') { to(-0.2, 0.02, -0.05, w); to(0, 0.05, 0, Math.sin(u * 25) * w); }
  else if (a.name === 'hammer') { const hit = Math.abs(Math.sin(u * Math.PI * 3)); to(-0.14, 0.14, -0.2 - hit * 0.14, w); q[9] = 1; }
  else if (a.name === 'toss') { to(-0.14, 0.1 + u * 0.4, -0.3, w); q[4] += w * 1.3; q[9] = u > 0.4 ? 0 : 1; }
  return q;
}
function update(dt, inp, t) {
  direction(dt); climb(dt, inp);
  const h_ = K.hold();
  const k = 1 - Math.exp(-(G.state === 'swim' || G.state === 'walk' ? 14 : 18) * dt);
  hands.forEach((h, i) => { const w = flourish(i, holding(i, t, h_, want(i, t))); for (let c = 0; c < h.length; c++) h[c] += (w[c] - h[c]) * k; });
}
/* camWorld turns "in front of your eyes" into a place in the cave */
const palms = [null, null];
/* looking down, your arms grow out of the chest you can see, not out of thin air */
function shoulderAt(usual, d) {
  const k = smooth((-K.looking() - 0.3) / 0.45); if (k <= 0) return usual;
  const F = [-Math.sin(G.face), 0, -Math.cos(G.face)], Rt = [-F[2], 0, F[0]], B = K.ownBody();
  return lerp3(usual, [G.p.x + Rt[0] * d * 0.17 - F[0] * B.back, G.p.y + B.low + 0.33, G.p.z + Rt[2] * d * 0.17 - F[2] * B.back], k);
}
function drawArms(C) {
  const pos = [C[12], C[13], C[14]], R = [C[0], C[1], C[2]], U = [C[4], C[5], C[6]], B = [C[8], C[9], C[10]];
  const dir = v => [R[0] * v[0] + U[0] * v[1] + B[0] * v[2], R[1] * v[0] + U[1] * v[1] + B[1] * v[2], R[2] * v[0] + U[2] * v[1] + B[2] * v[2]], at = v => add(pos, dir(v));
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1;
    if (G.state === 'rope') {
      const F = [-Math.sin(G.face), 0, -Math.cos(G.face)], Rt = [-F[2], 0, F[0]], r = G.rope, a = Math.sin(G.stride) * d;
      /* one hand well above the other, taking turns */
      const up = (i ? 0.36 : 0.08) + a * 0.07, on = K.ropePoint(G, Math.max(0.2, r.len - up));
      const fingers = norm(add(times(Rt, -d * 0.45), times(F, 0.89))), back = norm(add(times(Rt, d * 0.93), times(F, -0.37))), thick = G.ropes[r.at].vine ? 0.055 : 0.045;
      const wrist = add(add([on.x, on.y, on.z], times(fingers, -0.085)), times(back, 0.032 + thick));
      const B = K.ownBody(), shoulder = [G.p.x + Rt[0] * d * 0.17 - F[0] * B.back, G.p.y + B.low + 0.33, G.p.z + Rt[2] * d * 0.17 - F[2] * B.back];
      arm(shoulder, wrist, add(times(Rt, d), [0, -0.7, 0]), fingers, back, d, 1, 1, null, gripGlove(thick));
      continue;
    }
    if (G.state === 'climb' && wall.on) {
      const g = grips[i], n = wall.n, t = wall.t, open = g.t < 1;
      const shoulder = shoulderAt(add(add(at([d * 0.25, -0.3, 0.12]), times(n, 0.05)), [0, -0.05, 0]), d), wrist = add(g.cur, add(times(n, 0.035), [0, -0.09, 0]));
      arm(shoulder, wrist, add(add(times(t, d), [0, -0.8, 0]), times(n, 0.35)), add([0, 1, 0], times(n, open ? 0.25 : -0.45)), add(n, [0, open ? 0.1 : 0.55, 0]), d, open ? 0 : 0.55, 1.12);
      continue;
    }
    const h = hands[i];
    const lift = G.state === 'swim' ? 0.02 : 0.095;          /* high enough to be on screen */
    const fingers = dir([h[3], h[4], h[5]]), back = dir([h[6], h[7], h[8]]), bent = norm(back), held = i === 1 ? K.hold() : null, end = arm(shoulderAt(at([d * 0.27, -0.46 + lift, 0.08]), d), at([h[0], h[1] + lift, h[2] - 0.07]), dir([d, -0.75, 0.1]), fingers, back, d, h[9], 1, null, held && held.grip ? gripGlove(held.wrap * held.mine) : null);
    const fw = norm(fingers), bk = norm(sub(bent, times(fw, dot(bent, fw))));
    palms[i] = { wrist: end, fingers: fw, back: bk };
  }
}
/* your own legs, when you look down or from outside: they step the way you are really going */
function drawLegs() {
  const p = G.p, fx = -Math.sin(G.face), fz = -Math.cos(G.face), fwd = [fx, 0, fz], right = [-fz, 0, fx];
  const sp = Math.hypot(G.v.x, G.v.z), way = sp > 0.3 ? [G.v.x / sp, 0, G.v.z / sp] : fwd;
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, hip = [p.x + right[0] * d * 0.14 - fx * 0.12, p.y + 0.78, p.z + right[2] * d * 0.14 - fz * 0.12];
    const a = gait.phase + (i ? Math.PI : 0), k = G.state === 'walk' ? gait.k : 0, out = Math.sin(a) * (0.3 + gait.run * 0.12) * k * (gait.wS > 0.6 ? 0.7 : 1), lift = Math.max(0, Math.cos(a)) * (0.14 + gait.run * 0.12) * k;
    if (G.slide > 0 && G.state === 'walk') {          /* sliding: sat back, both legs out ahead of you, one knee up */
      leg([p.x + right[0] * d * 0.24 - fx * 0.2, p.y + 0.1, p.z + right[2] * d * 0.24 - fz * 0.2], [p.x + fx * (i ? 1.05 : 1.3) + right[0] * d * 0.3, p.y + 0.06, p.z + fz * (i ? 1.05 : 1.3) + right[2] * d * 0.3], add(fwd, [0, 0.9, 0]), add([0, 0.45, 0], times(right, d * 0.6))); continue;
    }
    if (G.state === 'rope') {          /* wrapped round the rope */
      const on = K.ropePoint(G, Math.min(G.ropes[G.rope.at].len + 0.6, G.rope.len + 0.62 + d * 0.1 + Math.sin(G.stride) * d * 0.1));
      leg([p.x + right[0] * d * 0.13 - fx * 0.3, p.y + 0.72, p.z + right[2] * d * 0.13 - fz * 0.3], [on.x + right[0] * d * 0.09 - fx * 0.05, on.y, on.z + right[2] * d * 0.09 - fz * 0.05], add(times(fwd, 0.5), times(right, d)), add(fwd, times(right, -d * 0.7))); continue;
    }
    if (G.state === 'climb' && wall.on) { const g = grips[2 + i]; leg([p.x + right[0] * d * 0.14, p.y + 0.7, p.z + right[2] * d * 0.14], add(g.cur, times(wall.n, 0.1)), add(add(times(right, d * 1.4), [0, 0.35, 0]), times(wall.n, 0.45)), times(wall.n, -1)); continue; }
    if (G.state === 'swim') {          /* kicking out behind you */
      const kick = Math.sin(G.stride * 2.1 + i * Math.PI) * 0.18;
      leg(hip, [p.x + right[0] * d * 0.17 - fx * 0.55, p.y + 0.3 + kick, p.z + right[2] * d * 0.17 - fz * 0.55], add(fwd, [0, 0.5, 0]), add(times(fwd, -0.4), [0, -1, 0])); continue;
    }
    let ankle = [p.x + right[0] * d * (0.17 + gait.wS * 0.06 * k) + way[0] * out, p.y + 0.12 + lift, p.z + right[2] * d * (0.17 + gait.wS * 0.06 * k) + way[2] * out];
    if (G.state === 'air') ankle = [ankle[0] + fx * (i ? 0.18 : -0.12), p.y + (i ? 0.34 : 0.18), ankle[2] + fz * (i ? 0.18 : -0.12)];
    leg(hip, ankle, add(fwd, times(right, d * 0.15)), add(fwd, times(right, d * 0.18)));
  }
}
/* the whole climber seen from outside: knees out, belly in, swapping hand and foot */
function climberLimbs(chest, hips) {
  const point = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  const n = wall.n, t = wall.t;
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, g = grips[i], f = grips[2 + i];
    arm(point(chest, d * 0.33, 0.35, 0), add(g.cur, add(times(n, 0.05), [0, -0.07, 0])), add(add(times(t, d), [0, -0.6, 0]), times(n, 0.5)), add([0, 1, 0], times(n, -0.4)), n, d, g.t < 1 ? 0 : 0.6, 1.5);
    leg(point(hips, d * 0.16, -0.05, 0), add(f.cur, times(n, 0.1)), add(add(times(t, d * 1.4), [0, 0.35, 0]), times(n, 0.45)), add(times(n, -1), times(t, d * 0.8)));
  }
}
function tookHold() { const g = wall.grabbed; wall.grabbed = false; return g; }
return { gripGlove, arm, leg, palms, update, drawArms, drawLegs, climberLimbs, gait, wall, hands, grips, tookHold };
};
})(this);
