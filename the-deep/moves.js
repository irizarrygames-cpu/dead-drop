'use strict';
/* The Deep: your arms and legs. Every limb has a joint and reaches for a real place: the rock when you climb,
   the floor when you walk, the water when you swim. */
(function (root) {
root.DeepMoves = function (K) {
const { G, ball, tube, part, draw, M, size, move, norm, cross, sub, probe, cast, clamp, mix, smooth, WATER } = K;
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
    const i = ri, d = times(norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)])), way), r = along(radii, far[i] / total), tip = { p: add(at, times(d, r * 0.6)), n: d, c: colour(far[i] / total, d) };
    for (let j = 0; j < SIDES; j++) { put(rings[ri][j]); put(rings[ri][j + 1]); put(tip); }
  }
  K.stream(out);
}
const TROUSER = TEAL;
/* a hiking boot, toe towards -z, ankle at the origin */
const BOOTM = part(o => { ball(o, [0, -0.04, -0.06], [0.105, 0.085, 0.175], BOOT, null, 0, 24, 16); tube(o, [0, 0.07, 0], [0, -0.04, 0], 0.085, 0.092, BOOT, null, 0, 18); ball(o, [0, -0.1, -0.055], [0.118, 0.032, 0.195], SOLE, null, 0, 24, 8); ring(o, 0.07, 0.087, 0.018, [0.66, 0.4, 0.2]); ball(o, [0, -0.055, -0.19], [0.078, 0.055, 0.052], [0.56, 0.32, 0.17], null, 0, 14, 10); for (let i = 0; i < 3; i++) { const z = -0.075 - i * 0.033, y = 0.043 - i * 0.012; tube(o, [-0.042, y, z], [0.042, y, z - 0.012], 0.008, 0.008, LACE, null, 0, 5); } });
/* a glove: wrist at the origin, fingers towards -z, the back of the hand up, thumb on +x. curl 0 open .. 1 gripping */
const glove = curl => part(o => {
  ball(o, [0, 0, -0.06], [0.058, 0.032, 0.062], GLOVE, null, 0, 22, 14);
  for (let i = 0; i < 4; i++) {
    const x = -0.039 + i * 0.026, L = [0.062, 0.076, 0.072, 0.054][i], a = [x, 0.006, -0.1], a1 = curl * 1.35, a2 = curl * 2.9;
    const b = [x * 1.1, a[1] - Math.sin(a1) * L * 0.55, a[2] - Math.cos(a1) * L * 0.55], c = [x * 1.18, b[1] - Math.sin(a2 * 0.8) * L * 0.5, b[2] - Math.cos(a2 * 0.8) * L * 0.5];
    tube(o, a, b, 0.0152, 0.0142, GLOVE, null, 0, 10); tube(o, b, c, 0.0142, 0.013, GLOVE, null, 0, 10); ball(o, [c[0], c[1], c[2]], [0.0133, 0.0133, 0.0133], GLOVE, null, 0, 10, 8); ball(o, [x, 0.028, -0.098], [0.011, 0.006, 0.014], PAD, null, 0, 10, 8);
  }
  const t0 = [0.045, -0.006, -0.038], t1 = [0.085, -0.014 - curl * 0.018, -0.074], t2 = [mix(0.108, 0.062, curl), -0.016 - curl * 0.042, mix(-0.104, -0.112, curl)];
  tube(o, t0, t1, 0.022, 0.018, GLOVE, null, 0, 10); tube(o, t1, t2, 0.018, 0.015, GLOVE, null, 0, 10); ball(o, t2, [0.015, 0.015, 0.015], GLOVE, null, 0, 10, 8);
  ball(o, [0, 0.029, -0.052], [0.035, 0.008, 0.034], CUFF, null, 0, 14, 8); tube(o, [0, 0, 0.03], [0, 0, -0.012], 0.051, 0.048, CUFF, null, 0, 20); tube(o, [0, 0, 0.012], [0, 0, 0.002], 0.055, 0.055, PAD, null, 0, 20);
});
const GLOVES = [glove(0), glove(0.45), glove(1)];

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
function arm(shoulder, wrist, pole, fingers, back, side, curl, scale, look) {
  const [elbow, end] = reach(shoulder, wrist, 0.33, 0.33, pole), s = scale || 1, J = look ? look[0] : JACKET, D = look ? look[1] : SEAM;
  limb(shoulder, elbow, end, SLEEVE, k => (k > 0.955 ? CUFF : k > 0.87 ? TEAL : (k > 0.84 || (k > 0.14 && k < 0.165)) ? D : J));
  draw(GLOVES[curl > 0.7 ? 2 : curl > 0.25 ? 1 : 0], M(frame(end, fingers, back), size(side < 0 ? s : -s, s, s)));
  return end;
}
function leg(hip, ankle, pole, toe, look) {
  const [knee, end] = reach(hip, ankle, 0.4, 0.4, pole), T = look ? look[2] : TROUSER, front = norm(pole), dim = [T[0] * 0.7, T[1] * 0.7, T[2] * 0.7];
  limb(hip, knee, end, LEGR, (k, n) => (k > 0.91 ? dim : k > 0.46 && k < 0.66 && dot(n, front) > 0.55 ? PATCH : T));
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
const SPOT = [{ side: -0.27, y: 1.64, proud: 0.07 }, { side: 0.27, y: 1.47, proud: 0.07 }, { side: -0.34, y: 0.22, proud: 0.14 }, { side: 0.34, y: 0.42, proud: 0.14 }];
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
    if (g.t < 1) { g.t = Math.min(1, g.t + dt / 0.2); const e = smooth(g.t), lift = Math.sin(e * Math.PI) * 0.13; g.cur = add(lerp3(g.from, g.to, e), times(wall.n, lift)); if (g.t >= 1 && i < 2) wall.grabbed = true; }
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
    return rest.map((r, c2) => mix(r, going[c2], gait.k));
  }
  if (G.state === 'air') {
    const fall = clamp(-v.y / 9, 0, 1), rise = clamp(v.y / 7, 0, 1), w = Math.sin(t * 15 + i * 3) * fall;
    return [d * (0.33 + fall * 0.16), -0.3 + rise * 0.14 + fall * 0.08 + w * 0.07, -0.46 + w * 0.05 * d, d * (0.1 + fall * 0.5), 0.45 + rise * 0.4, -0.8, d * 0.2, 0.6, 0.8, 0];
  }
  if (G.state === 'rope') {
    const a = Math.sin(s) * d;
    return [d * 0.075, -0.23 + d * 0.085 + a * 0.08, -0.5 - Math.max(0, a) * 0.05, -d, 0.12, -0.3, 0, 0.1, 1, a > 0.55 ? 0.45 : 1];
  }
  if (G.state === 'down') {          /* sprawled: hands out wide on the floor, then pushing you up */
    const up = smooth(1 - clamp((G.downT || 0) / 0.6, 0, 1));
    return [d * mix(0.5, 0.3, up), mix(-0.34, -0.5, up), mix(-0.5, -0.42, up), d * 0.45, 0.25, -1, 0, 1, 0.3, 0.1];
  }
  /* swimming */
  const under = G.p.y < WATER - 1.75, flat = Math.hypot(v.x, v.z), going = flat > 0.8 || Math.abs(v.y) > 1.2;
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
  if (h.big) return [d * (h.r + 0.047), -0.43 + bob, -0.6, -d * 0.05, 0.1, -1, d, 0.1, 0, 0.1];
  if (i === 0) return base;
  if (h.eating > 0) return [0.085, -0.27 + Math.sin(t * 17) * 0.03, -0.33, -0.55, 0.55, -0.55, 0.3, 0.5, 0.8, 0.65];
  const c = h.charge, shake = c > 0.98 ? Math.sin(t * 45) * 0.008 : 0;
  return [mix(0.21, 0.4, c) + shake, mix(-0.38, -0.14, c) + bob, mix(-0.47, -0.3, c), -0.15, mix(0.3, 0.9, c), mix(-1, -0.1, c), 1, 0.35, 0.1, 0.65];
}
function update(dt, inp, t) {
  direction(dt); climb(dt, inp);
  const h_ = K.hold();
  const k = 1 - Math.exp(-(G.state === 'swim' || G.state === 'walk' ? 14 : 18) * dt);
  hands.forEach((h, i) => { const w = holding(i, t, h_, want(i, t)); for (let c = 0; c < h.length; c++) h[c] += (w[c] - h[c]) * k; });
}
/* camWorld turns "in front of your eyes" into a place in the cave */
const palms = [null, null];
function drawArms(C) {
  const pos = [C[12], C[13], C[14]], R = [C[0], C[1], C[2]], U = [C[4], C[5], C[6]], B = [C[8], C[9], C[10]];
  const dir = v => [R[0] * v[0] + U[0] * v[1] + B[0] * v[2], R[1] * v[0] + U[1] * v[1] + B[1] * v[2], R[2] * v[0] + U[2] * v[1] + B[2] * v[2]], at = v => add(pos, dir(v));
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1;
    if (G.state === 'climb' && wall.on) {
      const g = grips[i], n = wall.n, t = wall.t, open = g.t < 1;
      const shoulder = add(add(at([d * 0.25, -0.3, 0.12]), times(n, 0.05)), [0, -0.05, 0]), wrist = add(g.cur, add(times(n, 0.06), [0, -0.09, 0]));
      arm(shoulder, wrist, add(add(times(t, d), [0, -0.8, 0]), times(n, 0.35)), add([0, 1, 0], times(n, open ? 0.25 : -0.45)), add(n, [0, open ? 0.1 : 0.55, 0]), d, open ? 0 : 0.55, 1.12);
      continue;
    }
    const h = hands[i];
    const lift = G.state === 'swim' ? 0.02 : 0.095;          /* high enough to be on screen */
    const fingers = dir([h[3], h[4], h[5]]), back = dir([h[6], h[7], h[8]]), end = arm(at([d * 0.27, -0.46 + lift, 0.08]), at([h[0], h[1] + lift, h[2] - 0.07]), dir([d, -0.75, 0.1]), fingers, back, d, h[9], 1);
    palms[i] = { wrist: end, fingers: norm(fingers), back: norm(back) };
  }
}
/* your own legs, when you look down or from outside: they step the way you are really going */
function drawLegs() {
  const p = G.p, fx = -Math.sin(G.face), fz = -Math.cos(G.face), fwd = [fx, 0, fz], right = [-fz, 0, fx];
  const sp = Math.hypot(G.v.x, G.v.z), way = sp > 0.3 ? [G.v.x / sp, 0, G.v.z / sp] : fwd;
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, hip = [p.x + right[0] * d * 0.14 - fx * 0.12, p.y + 0.78, p.z + right[2] * d * 0.14 - fz * 0.12];
    const a = gait.phase + (i ? Math.PI : 0), k = G.state === 'walk' ? gait.k : 0, out = Math.sin(a) * (0.3 + gait.run * 0.12) * k * (gait.wS > 0.6 ? 0.7 : 1), lift = Math.max(0, Math.cos(a)) * (0.14 + gait.run * 0.12) * k;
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
return { arm, leg, palms, update, drawArms, drawLegs, climberLimbs, gait, wall, hands, grips, tookHold };
};
})(this);
