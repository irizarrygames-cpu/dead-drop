'use strict';
/* The Deep: what lives in the chambers on the way down. Each chamber is dressed like the sandbox cave (crystals,
   mushrooms, stalactites, grass, ferns, kelp, coral, lily pads, hanging vines, a lake, puddles, a waterfall, a shaft
   of daylight) and filled with animals. Built a little at a time as you get near, and thrown away when you are past. */
(function (root) {
root.DeepGarden = function (K) {
const { ball, tube, tri, part, upload, uploadPlants, strip, free, draw, M, size, move, rx, ry, rz, norm, cross, sub, probe, sdf, cast, noise, clamp, mix, smooth, rockColour, lightIn, life } = K;
const W = [1, 1, 1], BLACK = [0.04, 0.03, 0.07], PHONE = matchMedia('(pointer: coarse)').matches, FEW = PHONE ? 0.55 : 1;
let way = null; const zones = new Map();
const maker = s => { let n = s % 2147483646 + 1; return () => (n = (n * 16807) % 2147483647) / 2147483647; };

/* the first rock under a spot, or over it */
const floorAt = (x, z, from) => { if (sdf(x, from, z) < 0) return null; const t = cast(x, from, z, 0, -1, 0, 30); return t < 0 ? null : from - t; };
const roofAt = (x, z, from) => { if (sdf(x, from, z) < 0) return null; const t = cast(x, from, z, 0, 1, 0, 30); return t < 0 ? null : from + t; };
/* a random spot inside the chamber: side +1 is the lake half, -1 the land half, 0 anywhere */
const spot = (r, rnd, side, inner) => { const k = inner || 0.82, u = (rnd() * 2 - 1) * r.rx * k; let v = (rnd() * 2 - 1) * r.rz * k; if (side) v = Math.abs(v) * r.side * side; return r.at(u, v); };

/* ---------- the glowing things come first: the rock is lit by them as it is carved ---------- */
function zone(i) {
  let z = zones.get(i); if (z) return z;
  const r = way.rooms[i], rnd = maker(way.seed + i * 7919), cols = [[0.45, 0.95, 1], [0.82, 0.55, 1], [1, 0.55, 0.75]];
  z = { r, i, rnd, L: r.L, glows: [], crystals: [], shrooms: [], puddles: [], done: false, gen: null, solid: null, plants: [], water: null, fall: null, beam: null, shafts: null, critters: null };
  for (let n = 0, got = 0; n < 40 && got < 8; n++) { const [x, zz] = spot(r, rnd, n % 3 === 0 ? 1 : -1, 0.9), y = floorAt(x, zz, r.L + 7); if (y === null) continue; const c = cols[got % 3]; z.crystals.push({ p: [x, y, zz], c }); z.glows.push({ p: [x, y + 1.1, zz], c: c.map(v => v * (y < r.L ? 0.95 : 0.75)), r: y < r.L ? 8 : 6.5 }); got++; }
  for (let n = 0, got = 0; n < 40 && got < 7; n++) { const [x, zz] = spot(r, rnd, -1, 0.9), y = floorAt(x, zz, r.L + 9); if (y === null || y < r.L + 0.3) continue; z.shrooms.push([x, y, zz]); z.glows.push({ p: [x, y + 0.9, zz], c: [0.55, 0.3, 0.12], r: 4.5 }); got++; }
  if (r.pocket) { const q = r.pocket; z.glows.push({ p: [q.x, r.L + 3, q.z], c: [1, 0.7, 0.3], r: 10 }, { p: [q.ax + (q.bx - q.ax) * 0.35, q.y, q.az + (q.bz - q.az) * 0.35], c: [0.3, 1.1, 0.8], r: 8 }); }
  if (r.sump) for (const q of [r.sump.in, r.sump.out]) z.glows.push({ p: [q.x, q.y + 1.4, q.z], c: [0.3, 1.1, 0.8], r: 8 });          /* so you can find the way under */
  z.paths = way.tunnels.filter(t => t.room === i); z.lamps = [];
  { let gone = 0; for (const t of z.paths) { const len = Math.hypot(t.bx - t.ax, t.bz - t.az); for (let d = 0; d < len; d += 1, gone++) { if (gone % 7 !== 3) continue; const k = d / len, side = gone % 14 < 7 ? 1 : -1, x = t.ax + (t.bx - t.ax) * k - (t.bz - t.az) / len * side * t.r * 0.62, zz = t.az + (t.bz - t.az) * k + (t.bx - t.ax) / len * side * t.r * 0.62, y = floorAt(x, zz, t.ay + (t.by - t.ay) * k + 2.4); if (y === null) continue; const c = gone % 3 ? [1, 0.6, 0.22] : [0.35, 0.95, 0.85]; z.lamps.push({ x, y, z: zz, c }); z.glows.push({ p: [x, y + 0.9, zz], c: c.map(v => v * 0.55), r: 5.5 }); } } }
  if (r.pocket) { const q = r.pocket, lx = q.loot.x - q.x, lz = q.loot.z - q.z, n = Math.hypot(lx, lz) || 1; for (const [a, b, c] of [[1, 2.1, [0.35, 0.95, 0.85]], [1.6, -2.1, [1, 0.6, 0.22]], [3.2, 0.9, [0.9, 0.55, 1]]]) { const x = q.x + lx / n * a - lz / n * b, zz = q.z + lz / n * a + lx / n * b, y = floorAt(x, zz, r.L + 3.2); if (y === null) continue; z.lamps.push({ x, y, z: zz, c }); z.glows.push({ p: [x, y + 0.9, zz], c: c.map(v => v * 0.6), r: 6 }); } }          /* a little light round what was left there */
  zones.set(i, z); return z;
}
/* how the light falls in this chamber, for the rock being carved and the things put on it */
const light = (z, p, n, ao) => lightIn(p, n, ao === undefined ? 1 : ao, z.r, z.glows);

/* ---------- dressing a chamber, a bit per frame ---------- */
function* dress(z) {
  const r = z.r, L = r.L, rnd = z.rnd, FEW_ = FEW * clamp(r.rx * r.rz / 570, 0.55, 2), lit = (p, ao) => light(z, p, [0, 1, 0], ao);
  const rocks = [], tufts = [];
  let out = [];
  const flush = () => { if (out.length) rocks.push(upload(out)); out = []; };
  const green = [];
  const flushG = () => { if (green.length) tufts.push(uploadPlants(green)); green.length = 0; };

  for (const q of z.crystals) {
    const [x, y, zz] = q.p;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, d = i ? 0.35 + rnd() * 0.55 : 0, len = i ? 0.5 + rnd() * 1 : 1.9, w = i ? 0.1 + rnd() * 0.1 : 0.27;
      const base = [x + Math.cos(a) * d, y - 0.25, zz + Math.sin(a) * d], tip = [base[0] + Math.cos(a) * d * 0.7, base[1] + len, base[2] + Math.sin(a) * d * 0.7];
      const axis = norm(sub(tip, base)), s = norm(cross(axis, [0.3, 0, 1])), t = cross(axis, s), sh_ = [0, 1, 2].map(c => base[c] + (tip[c] - base[c]) * 0.75);
      const ring = (p, rad) => Array.from({ length: 6 }, (_, k) => { const g = k * 1.0472; return [0, 1, 2].map(c => p[c] + (s[c] * Math.cos(g) + t[c] * Math.sin(g)) * rad); });
      const a0 = ring(base, w), a1 = ring(sh_, w * 1.05);
      for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, col = q.c.map(v => v * (0.72 + (k % 3) * 0.17)); tri(out, a0[k], a0[j], a1[j], col, W, 0.72); tri(out, a0[k], a1[j], a1[k], col, W, 0.72); tri(out, a1[k], a1[j], tip, col.map(v => Math.min(1, v * 1.25)), W, 0.85); }
    }
    yield;
  }
  flush();
  if (r.pocket) { const q = r.pocket, len = Math.hypot(q.bx - q.ax, q.bz - q.az), dx = (q.bx - q.ax) / len, dz = (q.bz - q.az) / len; for (let n = 0; n < 4; n++) for (let k = 0; k < 8; k++) { const t = 0.18 + n * 0.22, a = k / 8 * 6.2832 + n; ball(out, [q.ax + (q.bx - q.ax) * t - dz * Math.cos(a) * (q.r - 0.1), q.y + Math.sin(a) * (q.r - 0.1), q.az + (q.bz - q.az) * t + dx * Math.cos(a) * (q.r - 0.1)], [0.07, 0.07, 0.07], n % 2 ? [1, 0.75, 0.3] : [0.35, 1, 0.75], W, 0.9, 8, 6); } }          /* lights that lead into the side cave */
  if (r.sump) for (const q of [r.sump.in, r.sump.out]) for (let k = 0; k < 14; k++) {          /* a ring of glowing growth round the drowned hole */
    const a = k / 14 * 6.2832, out_ = r.sump.r + 0.15, px = q.x - r.s * Math.cos(a) * out_, pz = q.z + r.c * Math.cos(a) * out_, py = q.y + Math.sin(a) * out_;
    tube(out, [px, py, pz], [px + r.s * Math.cos(a) * 0.12, py - Math.sin(a) * 0.12, pz - r.c * Math.cos(a) * 0.12], 0.02, 0.012, [0.18, 0.6, 0.5], W, 0.4, 6); ball(out, [px + r.s * Math.cos(a) * 0.12, py - Math.sin(a) * 0.12, pz - r.c * Math.cos(a) * 0.12], [0.065, 0.05, 0.065], [0.35, 1, 0.75], W, 0.9, 8, 6);
  }
  /* stalactites */
  for (let i = 0; i < 150 * FEW_; i++) {
    const [x, zz] = spot(r, rnd, 0, 0.95); if (Math.hypot(x - r.sky.x, zz - r.sky.z) < 5) continue;
    const y = roofAt(x, zz, L + 8); if (y === null) continue; const len = 0.5 + rnd() * rnd() * 3.2;
    tube(out, [x, y + 0.3, zz], [x + (rnd() - 0.5) * 0.2, y - len, zz + (rnd() - 0.5) * 0.2], 0.2 + len * 0.12, 0.02, rockColour([x, y - 1, zz], [0, -1, 0], L, r.sky), light(z, [x, y - len * 0.6, zz], [0, -0.3, 0.95], 0.85), 0, 11);
    if (i % 8 === 7) { flush(); yield; }
  }
  /* pebbles and boulders */
  for (let i = 0; i < 190 * FEW_; i++) {
    const [x, zz] = spot(r, rnd, 0, 0.95), y = floorAt(x, zz, L + 5); if (y === null) continue;
    const s = 0.08 + rnd() * rnd() * 0.42; ball(out, [x, y + s * 0.25, zz], [s, s * 0.7, s * (0.8 + rnd() * 0.5)], rockColour([x, y + 0.4, zz], [1, 0, 0], L, r.sky), lit([x, y + 0.6, zz], 0.85), 0, 12, 9, 0.22);
    if (i % 12 === 11) { flush(); yield; }
  }
  flush();
  for (const [x, y, zz] of z.shrooms) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, d = i ? 0.3 + rnd() * 0.6 : 0, h = i ? 0.25 + rnd() * 0.45 : 0.95, px = x + Math.cos(a) * d, pz = zz + Math.sin(a) * d, py = floorAt(px, pz, y + 1.5);
      if (py === null) continue;
      tube(out, [px, py - 0.1, pz], [px + 0.04, py + h, pz], h * 0.13, h * 0.09, [0.95, 0.88, 0.76], lit([px, py + 0.5, pz]), 0.15, 12);
      ball(out, [px + 0.04, py + h, pz], [h * 0.48, h * 0.27, h * 0.48], [1, 0.52, 0.2], W, 0.62, 20, 12);
      for (let k = 0; k < 4; k++) ball(out, [px + Math.cos(k * 1.7) * h * 0.28, py + h + h * 0.2, pz + Math.sin(k * 1.7) * h * 0.28], [h * 0.07, h * 0.05, h * 0.07], [1, 0.93, 0.75], W, 0.8, 8, 6);
    }
    yield;
  }
  /* coral on the lake bed */
  const CORAL = [[1, 0.42, 0.45], [1, 0.62, 0.15], [0.72, 0.4, 0.95], [0.2, 0.85, 0.75], [1, 0.85, 0.3]];
  for (let n = 0; n < 90 * FEW_; n++) {
    const [x, zz] = spot(r, rnd, 1, 0.85), y = floorAt(x, zz, L - 2); if (y === null || y > L - 3) continue;
    const col = CORAL[n % 5], l = [0.85, 1.05, 1.2], kind = n % 3;
    if (kind === 0) { const grow = (p, dir, len, rad, d) => { const q = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len]; tube(out, p, q, rad, rad * 0.78, col, l, 0.14, 7); if (d > 0) for (let b = 0; b < 2; b++) grow(q, norm([dir[0] + (rnd() - 0.5) * 1.5, 1, dir[2] + (rnd() - 0.5) * 1.5]), len * 0.75, rad * 0.75, d - 1); }; grow([x, y - 0.1, zz], [0, 1, 0], 0.45, 0.11, 2); }
    else if (kind === 1) { const s = 0.25 + rnd() * 0.4; ball(out, [x, y + s * 0.3, zz], [s, s * 0.75, s], col.map(c => c * 0.85), l, 0.1, 22, 14, 0.18); }
    else for (let k = 0; k < 8; k++) { const px = x + (rnd() - 0.5) * 0.6, pz = zz + (rnd() - 0.5) * 0.6, h = 0.2 + rnd() * 0.6; tube(out, [px, y - 0.1, pz], [px, y + h, pz], 0.07, 0.085, col, l, 0.12, 9); ball(out, [px, y + h, pz], [0.09, 0.05, 0.09], col.map(c => c * 0.4), l, 0, 8, 6); }
    if (n % 6 === 5) { flush(); yield; }
  }
  /* old bones and a lost explorer's crates, here and there */
  for (let n = 0; n < 6; n++) { const [x, zz] = spot(r, rnd, -1), y = floorAt(x, zz, L + 5); if (y === null || y < L + 0.3) continue; const a = rnd() * 6.28, l = lit([x, y + 0.5, zz], 0.9), col = [0.93, 0.9, 0.78];
    tube(out, [x - Math.cos(a) * 0.3, y + 0.07, zz - Math.sin(a) * 0.3], [x + Math.cos(a) * 0.3, y + 0.07, zz + Math.sin(a) * 0.3], 0.04, 0.04, col, l, 0, 7); for (const k of [-1, 1]) for (const j of [-1, 1]) ball(out, [x + Math.cos(a) * 0.32 * k - Math.sin(a) * 0.045 * j, y + 0.08, zz + Math.sin(a) * 0.32 * k + Math.cos(a) * 0.045 * j], [0.05, 0.05, 0.05], col, l, 0, 8, 6); }
  flush(); yield;

  /* ---------- everything that sways: each corner is x, height above its root, z ---------- */
  const push = (x, h, zz, n, col, t, l, base) => green.push(x, h, zz, n[0], n[1], n[2], col[0] * t, col[1] * t, col[2] * t, l[0], l[1], l[2], base);
  const blade = (x, y, zz, h, w, col, l, a) => {
    const sx = Math.cos(a), sz = Math.sin(a), bend = (0.25 + Math.abs(Math.sin(a * 3)) * 0.35) * h * (Math.sin(a * 7) < 0 ? -1 : 1), n = norm([sz, 1.1, -sx]);
    const pt = (i, side) => { const k = i / 4, wide = w * 1.25 * (1 - k * k) + 0.004, o = bend * k * k; return [x + sx * wide * side - sz * o, h * (k - 0.12 * k * k), zz + sz * wide * side + sx * o, k]; };
    for (let i = 0; i < 4; i++) { const A = pt(i, -1), B = pt(i, 1), C = pt(i + 1, 1), D = pt(i + 1, -1); for (const q of [A, B, C, A, C, D]) push(q[0], q[1], q[2], n, col, 0.62 + q[3] * 0.78, l, y); }
  };
  const leaf = (base, h0, x, zz, a, len, w, rise, col, l) => {
    const dx = Math.cos(a), dz = Math.sin(a), n = norm([-dx * 0.4, 1, -dz * 0.4]);
    const at = (k, s) => { const wide = Math.sin(Math.min(1, k * 0.92 + 0.08) * Math.PI) * w; return [x + dx * len * k - dz * wide * s, h0 + rise * Math.sin(k * 2.2), zz + dz * len * k + dx * wide * s, k]; };
    for (let i = 0; i < 6; i++) { const A = at(i / 6, -1), B = at(i / 6, 1), C = at((i + 1) / 6, 1), D = at((i + 1) / 6, -1); for (const q of [A, B, C, A, C, D]) push(q[0], q[1], q[2], n, col, 0.72 + q[3] * 0.62, l, base); }
  };
  /* grass, flowers and lake weed */
  for (let i = 0; i < 850 * FEW_; i++) {
    const wet = i % 3 === 0, [x, zz] = spot(r, rnd, wet ? 1 : -1, 0.96), y = floorAt(x, zz, wet ? L - 0.6 : L + 6); if (y === null) continue;
    if (probe(x, y + 0.05, zz).ny < 0.7) continue;
    const under = y < L - 1; if (!under && y < L + 0.3) continue;
    const l = light(z, [x, y + 0.3, zz], [0, 1, 0], 0.95), col = under ? (i % 2 ? [0.16, 0.55, 0.38] : [0.55, 0.28, 0.6]) : (i % 5 === 0 ? [0.72, 0.72, 0.24] : [0.36, 0.62, 0.2]);
    for (let k = 0; k < (under ? 4 : 7); k++) blade(x + (rnd() - 0.5) * 0.7, y - 0.05, zz + (rnd() - 0.5) * 0.7, under ? Math.min(0.8 + rnd() * 1.9, L - y - 0.35) : 0.25 + rnd() * 0.5, under ? 0.09 : 0.045, col, l, rnd() * 6.28);
    if (!under && i % 7 === 1) { const fc = [[1, 0.45, 0.6], [1, 0.92, 0.5], [0.6, 0.75, 1]][i % 3]; for (let k = 0; k < 3; k++) { const fx = x + (rnd() - 0.5) * 0.6, fz = zz + (rnd() - 0.5) * 0.6, h = 0.35 + rnd() * 0.25; blade(fx, y - 0.05, fz, h, 0.02, [0.3, 0.55, 0.18], l, rnd() * 6); for (let q = 0; q < 5; q++) { const a = q * 1.2566; for (const [ox, oz] of [[0, 0], [Math.cos(a) * 0.13, Math.sin(a) * 0.13], [Math.cos(a + 1.1) * 0.13, Math.sin(a + 1.1) * 0.13]]) push(fx + ox, h, fz + oz, [0, 1, 0], fc, 1, l, y - 0.05); } } }
    if (i % 25 === 24) { flushG(); yield; }
  }
  /* ferns and big leafy plants */
  for (let n = 0; n < 170 * FEW_; n++) {
    const [x, zz] = spot(r, rnd, -1, 0.97), y = floorAt(x, zz, L + 8); if (y === null || y < L + 0.4 || probe(x, y + 0.05, zz).ny < 0.65) continue;
    const l = lit([x, y + 0.4, zz], 0.95), col = n % 3 ? [0.2, 0.55, 0.22] : [0.5, 0.66, 0.16], s = 0.4 + rnd() * (n % 11 === 0 ? 1.3 : 0.6);
    for (let k = 0; k < 7; k++) leaf(y, 0, x, zz, k * 0.9 + n, s, s * 0.13, s * 0.62, col, l);
    if (n % 8 === 7) { flushG(); yield; }
  }
  /* vines hanging from the roof, growing out of the rock */
  for (let n = 0; n < 110 * FEW_; n++) {
    const lip = n < 26, a = rnd() * 6.2832, q = lip ? [r.sky.x + Math.cos(a) * (2.5 + rnd() * 2.5), r.sky.z + Math.sin(a) * (2.5 + rnd() * 2.5)] : spot(r, rnd, 0, 0.95);
    const top = roofAt(q[0], q[1], L + 9); if (top === null) continue;
    const roof = top + 0.25, len = lip ? 2 + rnd() * 6 : 1 + rnd() * 4, l = lit([q[0], roof - 1.5, q[1]], 0.9), col = n % 3 ? [0.26, 0.5, 0.14] : [0.4, 0.62, 0.16];
    let k = 0; for (let h = 0; h < len; h += 0.16, k++) { const sx = Math.sin(h * 2.1 + n) * 0.09, sz = Math.cos(h * 1.6 + n) * 0.09; leaf(roof, -h, q[0] + sx, q[1] + sz, n, 0.035, 0.028, -0.19, col, l); if (k % 2) leaf(roof, -h, q[0] + sx, q[1] + sz, k * 2.4, 0.2, 0.06, -0.07, col, l); }
    if (n % 5 === 4) { flushG(); yield; }
  }
  /* kelp forest */
  for (let n = 0; n < 70 * FEW_; n++) {
    const [x, zz] = spot(r, rnd, 1, 0.92), y = floorAt(x, zz, L - 1.5); if (y === null || y > L - 3) continue;
    const top = Math.min(1.5 + rnd() * 5, L - y - 0.8), l = lit([x, y + 1, zz], 1), col = n % 4 ? [0.3, 0.55, 0.14] : [0.66, 0.5, 0.12];
    for (let h = 0; h < top; h += 0.22) { const sx = Math.sin(h * 1.7 + n) * 0.1, sz = Math.cos(h * 1.3 + n) * 0.1; leaf(y, h, x + sx, zz + sz, n + h * 9, 0.34, 0.07, 0.14, col, l); leaf(y, h, x + sx, zz + sz, n, 0.05, 0.02, 0.25, col, l); }
    if (n % 4 === 3) { flushG(); yield; }
  }
  /* anemones */
  for (let n = 0; n < 30 * FEW_; n++) { const [x, zz] = spot(r, rnd, 1, 0.8), y = floorAt(x, zz, L - 1.5); if (y === null || y > L - 3) continue; const col = n % 2 ? [1, 0.4, 0.66] : [0.45, 0.9, 0.55]; for (let k = 0; k < 16; k++) leaf(y, 0, x + Math.cos(k * 2.4) * 0.06, zz + Math.sin(k * 2.4) * 0.06, k * 2.4, 0.2 + rnd() * 0.14, 0.022, 0.36, col, [1, 1.15, 1.25]); }
  /* lily pads with flowers, riding the lake, and reeds along the shore */
  for (let n = 0; n < 34 * FEW_; n++) {
    const [x, zz] = spot(r, rnd, 1, 0.8); if (sdf(x, L - 0.5, zz) < 0.6 || sdf(x, L + 0.4, zz) < 0.4) continue;
    const s = 0.28 + rnd() * 0.3, a0 = rnd() * 6.28, col = [0.3, 0.62, 0.2], l = lit([x, L + 0.3, zz], 1);
    for (let k = 0; k < 9; k++) { const a = a0 + k * 0.62, b = a + 0.64; for (const [px, pz] of [[0, 0], [Math.cos(a) * s, Math.sin(a) * s], [Math.cos(b) * s, Math.sin(b) * s]]) push(x + px, 0.075, zz + pz, [0, 1, 0], col, px || pz ? 1.15 : 0.8, l, L); }
    if (n % 4 === 0) for (let k = 0; k < 7; k++) leaf(L, 0.08, x, zz, k * 0.9, 0.17, 0.05, 0.11, [1, 0.62, 0.8], l);
  }
  for (let n = 0, got = 0; n < 500 && got < 40 * FEW_; n++) {
    const [x, zz] = spot(r, rnd, 0, 0.9), y = floorAt(x, zz, L + 3); if (y === null || Math.abs(y - L + 0.15) > 0.55) continue; got++;
    const l = lit([x, L + 0.5, zz], 1);
    for (let k = 0; k < 5; k++) { const px = x + (rnd() - 0.5) * 0.5, pz = zz + (rnd() - 0.5) * 0.5, h = 0.7 + rnd() * 0.9; blade(px, y - 0.05, pz, h, 0.035, [0.45, 0.6, 0.2], l, rnd() * 6); if (k < 2) for (let j = 0; j < 6; j++) { const a = j * 1.047, b = a + 1.047; for (const [ox, oh, oz] of [[Math.cos(a) * 0.045, h * 0.62, Math.sin(a) * 0.045], [Math.cos(b) * 0.045, h * 0.62, Math.sin(b) * 0.045], [Math.cos(b) * 0.045, h * 0.86, Math.sin(b) * 0.045], [Math.cos(a) * 0.045, h * 0.62, Math.sin(a) * 0.045], [Math.cos(b) * 0.045, h * 0.86, Math.sin(b) * 0.045], [Math.cos(a) * 0.045, h * 0.86, Math.sin(a) * 0.045]]) push(px + ox, oh, pz + oz, [Math.cos(a), 0, Math.sin(a)], [0.5, 0.3, 0.16], 1, l, y - 0.05); } }
    if (n % 30 === 29) { flushG(); yield; }
  }
  flushG(); yield;

  /* the passages grow too: lamp mushrooms, pebbles, tufts and hanging vines all the way along */
  for (const q of z.lamps) { for (let i = 0; i < 4; i++) { const a = i * 2.4, d = i ? 0.22 + rnd() * 0.3 : 0, h = i ? 0.14 + rnd() * 0.25 : 0.5, px = q.x + Math.cos(a) * d, pz = q.z + Math.sin(a) * d, py = floorAt(px, pz, q.y + 1); if (py === null) continue; tube(out, [px, py - 0.08, pz], [px, py + h, pz], h * 0.13, h * 0.09, [0.95, 0.9, 0.8], lit([px, py + 0.4, pz]), 0.15, 9); ball(out, [px, py + h, pz], [h * 0.48, h * 0.27, h * 0.48], q.c, W, 0.7, 14, 9); } yield; }
  for (const t of z.paths) {
    const len = Math.hypot(t.bx - t.ax, t.bz - t.az);
    for (let d = 0; d < len; d += 1.1) {
      const k = d / len, off = (rnd() * 2 - 1) * t.r * 0.8, x = t.ax + (t.bx - t.ax) * k - (t.bz - t.az) / len * off, zz = t.az + (t.bz - t.az) * k + (t.bx - t.ax) / len * off, deck = t.ay + (t.by - t.ay) * k, y = floorAt(x, zz, deck + 2);
      if (y === null || y < deck - 3) continue;
      const s = 0.07 + rnd() * rnd() * 0.25; ball(out, [x + 0.3, y + s * 0.2, zz], [s, s * 0.7, s], rockColour([x, y + 0.4, zz], [1, 0, 0], L, r.sky), lit([x, y + 0.6, zz], 0.85), 0, 9, 7, 0.22);
      if (Math.abs(off) > t.r * 0.3) { const l = lit([x, y + 0.3, zz], 0.95), col = rnd() < 0.5 ? [0.36, 0.62, 0.2] : [0.2, 0.55, 0.4]; for (let j = 0; j < 6; j++) blade(x + (rnd() - 0.5) * 0.5, y - 0.05, zz + (rnd() - 0.5) * 0.5, 0.2 + rnd() * 0.45, 0.045, col, l, rnd() * 6.28); }
      const top = roofAt(x, zz, y + 1.5);
      if (top !== null && rnd() < 0.35) { const roof = top + 0.2, long_ = 0.6 + rnd() * 1.6, l = lit([x, roof - 1, zz], 0.9); for (let h = 0; h < long_; h += 0.18) { leaf(roof, -h, x, zz, h * 7, 0.04, 0.028, -0.19, [0.26, 0.5, 0.14], l); leaf(roof, -h, x, zz, h * 13 + d, 0.18, 0.055, -0.07, [0.4, 0.62, 0.16], l); } }
    }
    flush(); flushG(); yield;
  }
  /* ---------- water: the lake, then puddles lying on the land ---------- */
  const wat = [], S = 0.75, R = Math.ceil(Math.max(r.rx, r.rz)) + 1;
  const at = (x, zz) => [x, L, zz, Math.max(0, sdf(x, L - 0.05, zz))], raw = (x, zz) => sdf(x, L - 0.05, zz);
  let row = 0;
  for (let x = r.x - R; x < r.x + R; x += S) {
    for (let zz = r.z - R; zz < r.z + R; zz += S) {
      const dx = x - r.x, dz = zz - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c; if ((u / r.rx) ** 2 + (v / r.rz) ** 2 > 1.05) continue;
      if (raw(x, zz) < -0.5 && raw(x + S, zz) < -0.5 && raw(x + S, zz + S) < -0.5 && raw(x, zz + S) < -0.5) continue;
      const a = at(x, zz), b = at(x + S, zz), c = at(x + S, zz + S), d = at(x, zz + S);
      for (const q of [a, b, c, a, c, d]) wat.push(...q);
    }
    if (++row % 6 === 0) yield;
  }
  for (let n = 0; n < 60 && z.puddles.length < 14; n++) {
    const [x, zz] = spot(r, rnd, -1, 0.85), y = floorAt(x, zz, L + 6); if (y === null || y < L + 0.45 || probe(x, y + 0.05, zz).ny < 0.85) continue;
    const s = 0.6 + rnd() * 1.1, rings = 3, seg = 14, pts = [];
    for (let j = 0; j <= rings; j++) for (let k = 0; k < seg; k++) { const a = k / seg * 6.2832, rad = s * j / rings * (0.75 + 0.35 * noise(Math.cos(a) * 2 + n, 4, Math.sin(a) * 2)), px = x + Math.cos(a) * rad, pz = zz + Math.sin(a) * rad, fy = floorAt(px, pz, y + 0.8); pts.push([px, (fy === null || Math.abs(fy - y) > 0.5 ? y - 0.3 : fy) + 0.05, pz, -1 - j / rings]); }
    for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) { const a = pts[j * seg + k], b = pts[j * seg + (k + 1) % seg], c = pts[(j + 1) * seg + (k + 1) % seg], d = pts[(j + 1) * seg + k]; for (const q of [a, b, c, a, c, d]) wat.push(...q); }
    const roof = roofAt(x, zz, y + 1.5);
    z.puddles.push({ x, y, z: zz, r: s, roof: roof === null ? y + 14 : roof - 0.1, t: rnd() * 4 });
    yield;
  }
  if (wat.length) z.water = strip(wat, [3, 1]);

  /* a waterfall out of the roof into the lake */
  for (let n = 0; n < 40 && !z.fall; n++) {
    const [x, zz] = spot(r, rnd, 1, 0.75); if (sdf(x, L + 0.5, zz) < 1.5 || sdf(x, L - 1, zz) < 0.5) continue;
    const top = roofAt(x, zz, L + 1); if (top === null || top < L + 8) continue;
    const data = []; const N = 30, Sg = 12, pt = (i, j, rad) => { const k = i / N, a = j / Sg * 6.2832, wide = rad * (0.6 + k * 0.7); return [x + Math.cos(a) * wide + Math.sin(k * 9) * 0.06, mix(top + 0.6, L, k), zz + Math.sin(a) * wide, j / Sg * 3 + rad * 7, k]; };
    for (const rad of [0.55, 0.3]) for (let i = 0; i < N; i++) for (let j = 0; j < Sg; j++) for (const q of [pt(i, j, rad), pt(i, j + 1, rad), pt(i + 1, j + 1, rad), pt(i, j, rad), pt(i + 1, j + 1, rad), pt(i + 1, j, rad)]) data.push(...q);
    z.fall = { x, z: zz, mesh: strip(data, [3, 2]) };
  }
  /* daylight coming down a hole you cannot reach, and its shafts under the water */
  { const beam = [], top = roofAt(r.sky.x, r.sky.z, L + 2) || L + 22;
    for (const [spread, strength] of [[0.55, 0.075], [0.85, 0.045]]) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832, p = (q, y, rad) => [r.sky.x + Math.cos(q) * rad, y, r.sky.z + Math.sin(q) * rad]; const t0 = p(a, top + 0.3, 3.6 * spread), t1 = p(b, top + 0.3, 3.6 * spread), b0 = p(a, L + 1, 3.6 * spread * 1.8), b1 = p(b, L + 1, 3.6 * spread * 1.8); for (const [q, v] of [[t0, strength], [b0, 0], [b1, 0], [t0, strength], [b1, 0], [t1, strength]]) beam.push(...q, v); }
    z.beam = strip(beam, [3, 1]);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; tri(out, [r.sky.x, top - 0.05, r.sky.z], [r.sky.x + Math.cos(a) * 2.4, top - 0.1, r.sky.z + Math.sin(a) * 2.4], [r.sky.x + Math.cos(b) * 2.4, top - 0.1, r.sky.z + Math.sin(b) * 2.4], [0.72, 0.88, 1], W, 1); }
    flush();
    const sh = []; for (let n = 0; n < 12; n++) { const [x, zz] = spot(r, rnd, 1, 0.7), w = 0.4 + (n % 3) * 0.3; for (const [dx, dz] of [[w, 0], [0, w]]) { const t0 = [x - dx, L - 0.1, zz - dz, 0.05], t1 = [x + dx, L - 0.1, zz + dz, 0.05], b0 = [x - dx * 2 + 1.6, L - 8.5, zz - dz * 2, 0], b1 = [x + dx * 2 + 1.6, L - 8.5, zz + dz * 2, 0]; for (const q of [t0, t1, b1, t0, b1, b0]) sh.push(...q); } }
    z.shafts = strip(sh, [3, 1]); }
  z.solid = rocks; z.plants = tufts;
  yield;
  z.critters = animals(z);
  z.done = true;
}

/* ---------- animals ---------- */
const eyes = (o, x, y, zz, r) => { for (const s of [-1, 1]) { ball(o, [s * x, y, zz], [r, r, r], [1, 1, 0.92], W, 0.35, 10, 8); ball(o, [s * x * 1.02, y + r * 0.1, zz - r * 0.72], [r * 0.5, r * 0.62, r * 0.4], BLACK, W, 0, 8, 6); } };
const FROG = part(o => { const G_ = [0.34, 0.74, 0.22], B = [0.95, 0.9, 0.55];
  ball(o, [0, 0.11, 0], [0.13, 0.1, 0.17], G_, W, 0, 16, 12); ball(o, [0, 0.085, -0.045], [0.11, 0.07, 0.12], B, W, 0, 12, 10); ball(o, [0, 0.15, -0.14], [0.11, 0.075, 0.1], G_, W, 0, 14, 10); eyes(o, 0.06, 0.225, -0.155, 0.038);
  for (const s of [-1, 1]) { tube(o, [s * 0.09, 0.1, 0.07], [s * 0.21, 0.09, -0.01], 0.05, 0.035, G_, W, 0, 8); tube(o, [s * 0.21, 0.09, -0.01], [s * 0.19, 0.02, 0.14], 0.032, 0.022, G_, W, 0, 7); tube(o, [s * 0.08, 0.1, -0.11], [s * 0.13, 0.02, -0.17], 0.028, 0.018, G_, W, 0, 7);
    for (let k = -1; k < 2; k++) { tube(o, [s * 0.19, 0.02, 0.14], [s * (0.21 + k * 0.035), 0.01, 0.2], 0.012, 0.008, B, W, 0, 5); tube(o, [s * 0.13, 0.02, -0.17], [s * (0.14 + k * 0.03), 0.008, -0.22], 0.01, 0.007, B, W, 0, 5); } } });
const CRAB = part(o => { const C = [0.95, 0.36, 0.2], D = [0.7, 0.22, 0.14];
  ball(o, [0, 0.1, 0], [0.16, 0.085, 0.11], C, W, 0, 18, 12, 0.1); eyes(o, 0.045, 0.21, -0.075, 0.028); for (const s of [-1, 1]) tube(o, [s * 0.045, 0.14, -0.07], [s * 0.045, 0.2, -0.075], 0.012, 0.012, D, W, 0, 6);
  for (const s of [-1, 1]) { tube(o, [s * 0.13, 0.11, -0.05], [s * 0.21, 0.13, -0.13], 0.03, 0.025, D, W, 0, 7); ball(o, [s * 0.22, 0.14, -0.16], [0.055, 0.045, 0.065], C, W, 0, 10, 8); ball(o, [s * 0.19, 0.17, -0.2], [0.022, 0.018, 0.045], C, W, 0, 8, 6); ball(o, [s * 0.25, 0.12, -0.21], [0.02, 0.016, 0.04], C, W, 0, 8, 6); } });
const LEGS = part(o => { const D = [0.7, 0.22, 0.14]; for (const zz of [-0.03, 0.035, 0.095]) { tube(o, [0.12, 0.1, zz], [0.22, 0.13, zz + 0.015], 0.018, 0.015, D, W, 0, 6); tube(o, [0.22, 0.13, zz + 0.015], [0.27, 0.005, zz + 0.03], 0.015, 0.006, D, W, 0, 6); } });
const SNAIL = part(o => { const SK = [0.75, 0.95, 0.85];
  tube(o, [0, 0.03, -0.14], [0, 0.03, 0.12], 0.04, 0.025, SK, W, 0.3, 10); ball(o, [0, 0.11, 0.03], [0.09, 0.1, 0.1], [0.25, 0.85, 0.95], W, 0.55, 18, 14); ball(o, [0.05, 0.115, 0.03], [0.055, 0.065, 0.065], [0.95, 0.55, 1], W, 0.6, 14, 10); ball(o, [0.085, 0.12, 0.03], [0.028, 0.032, 0.032], [1, 0.95, 0.6], W, 0.8, 10, 8);
  for (const s of [-1, 1]) { tube(o, [s * 0.018, 0.05, -0.13], [s * 0.05, 0.13, -0.18], 0.008, 0.006, SK, W, 0.3, 5); ball(o, [s * 0.05, 0.135, -0.18], [0.016, 0.016, 0.016], BLACK, W, 0, 8, 6); } });
const FLY = part(o => { tube(o, [0, 0, -0.04], [0, 0, 0.14], 0.016, 0.006, [0.25, 0.9, 0.85], W, 0.4, 8); ball(o, [0, 0, -0.055], [0.026, 0.024, 0.024], [0.2, 0.55, 0.7], W, 0, 10, 8); eyes(o, 0.018, 0.01, -0.068, 0.012); });
const PANE = part(o => { const c = [0.8, 0.95, 1]; for (const zz of [-0.025, 0.025]) { tri(o, [0.008, 0, zz], [0.14, 0, zz - 0.03], [0.13, 0, zz + 0.015], c, [1.2, 1.2, 1.2], 0.4); tri(o, [0.008, 0, zz], [0.13, 0, zz + 0.015], [0.14, 0, zz - 0.03], c, [1.2, 1.2, 1.2], 0.4); } });

function animals(z) {
  const r = z.r, L = r.L, rnd = z.rnd, a = { fish: [], jellies: [], frogs: [], crabs: [], snails: [], flies: [], bats: [], flutter: [], glow: [] };
  const clear = (x, y, zz, m) => sdf(x, y, zz) > (m || 0.6);
  for (let n = 0, homes = 0; n < 40 && homes < 4; n++) { const [x, zz] = spot(r, rnd, 1, 0.65), y = L - 2 - rnd() * 3; if (!clear(x, y, zz, 2)) continue; homes++; const kind = Math.floor(rnd() * 4); for (let i = 0; i < 14 * FEW; i++) a.fish.push({ h: [x, y, zz, 2.2 + rnd() * 2], kind, a: rnd() * 6.28, r: 0.3 + rnd() * 0.7, y: rnd() - 0.5, w: (0.35 + rnd() * 0.25) * (homes % 2 ? -1 : 1), s: 0.8 + rnd() * 0.6, p: [x, y, zz], look: 0 }); }
  for (let n = 0; n < 30 && a.jellies.length < 6; n++) { const [x, zz] = spot(r, rnd, 1, 0.7), y = L - 3 - rnd() * 3; if (clear(x, y, zz, 1.2)) a.jellies.push({ p: [x, y, zz], i: a.jellies.length }); }
  for (let n = 0; n < 120 && a.frogs.length < 8 * FEW; n++) { const [x, zz] = spot(r, rnd, 0, 0.85), y = floorAt(x, zz, L + 4); if (y !== null && y > L && y < L + 2) a.frogs.push({ x, y, z: zz, fx: x, fy: y, fz: zz, t: rnd() * 4, hop: 1, face: rnd() * 6.28 }); }
  for (let n = 0; n < 120 && a.crabs.length < 9 * FEW; n++) { const [x, zz] = spot(r, rnd, 0, 0.85), y = floorAt(x, zz, L + 3); if (y !== null && y > L - 2.5 && y < L + 1.8) a.crabs.push({ x, y, z: zz, home: [x, zz], face: rnd() * 6.28, t: rnd() * 6, speed: 0 }); }
  for (let n = 0; n < 80 && a.snails.length < 6; n++) { const [x, zz] = spot(r, rnd, -1, 0.9), y = floorAt(x, zz, L + 7); if (y !== null && y > L + 0.4) a.snails.push({ x, y, z: zz, home: [x, zz], face: rnd() * 6.28, t: rnd() * 9 }); }
  for (let n = 0; n < 40 && a.flies.length < 7 * FEW; n++) { const [x, zz] = spot(r, rnd, 1, 0.7); if (clear(x, L + 1.2, zz, 1)) a.flies.push({ x, y: L + 0.9 + rnd(), z: zz, k: rnd() * 9 }); }
  for (let n = 0; n < 60 && a.flutter.length < 10 * FEW; n++) { const [x, zz] = spot(r, rnd, -1, 0.7), y = L + 2.5 + rnd() * 3; if (clear(x, y, zz, 1.5)) a.flutter.push({ x, y, z: zz, i: a.flutter.length }); }
  for (let n = 0; n < 12 * FEW; n++) a.bats.push({ i: n, R: 4 + (n % 5) * 1.7, y: L + 13 + (n % 3) * 1.3 });
  for (let n = 0; n < 50 * FEW; n++) { const [x, zz] = spot(r, rnd, n % 4 === 0 ? 1 : -1, 0.75); a.glow.push([x, L + 1.4 + rnd() * 4, zz]); }
  return a;
}
function drawZone(z, dt, t, set, G) {
  const a = z.critters, L = z.L, r = z.r, p = G.p;
  const close = (x, zz, far) => Math.hypot(x - p.x, zz - p.z) < far;
  for (const f of a.fish) {
    const q = f.a + t * f.w * 0.9, R = f.h[3] * f.r;
    const want = [f.h[0] + Math.cos(q) * R + Math.sin(t * 0.2 + f.h[2]) * 1.2, Math.min(L - 0.5, f.h[1] + f.y * 1.3 + Math.sin(t * 1.3 + f.a) * 0.15), f.h[2] + Math.sin(q) * R];
    for (const [x, y, zz, far] of [[p.x, p.y + 0.7, p.z, 2.4], [G.shark.x, G.shark.y, G.shark.z, 3.4]]) { const dx = want[0] - x, dy = want[1] - y, dz = want[2] - zz, d = Math.hypot(dx, dy, dz); if (d < far) { const push = (far - d) / (d || 1); want[0] += dx * push; want[1] = Math.min(L - 0.5, want[1] + dy * push); want[2] += dz * push; } }
    const k = 1 - Math.exp(-3 * dt), old = f.p.slice(); for (let i = 0; i < 3; i++) f.p[i] += (want[i] - f.p[i]) * k;
    const mx = f.p[0] - old[0], mz = f.p[2] - old[2]; if (Math.hypot(mx, mz) > 1e-4) { const look = Math.atan2(-mx, -mz); f.look += Math.atan2(Math.sin(look - f.look), Math.cos(look - f.look)) * (1 - Math.exp(-9 * dt)); }
    if (!close(f.p[0], f.p[2], 28)) continue;
    set(0.045, t * 14 + f.a * 3, 0); draw(life.KINDS[f.kind], M(move(f.p[0], f.p[1], f.p[2]), ry(f.look), size(f.s)));
  }
  set(0, 0, 0);
  for (const j of a.jellies) { const beat = Math.sin(t * 2.1 + j.i * 1.7), y = j.p[1] + Math.sin(t * 0.35 + j.i) * 0.9 + Math.max(0, beat) * 0.08; if (close(j.p[0], j.p[2], 34)) draw(life.jellyMesh[j.i % 2], M(move(j.p[0] + Math.sin(t * 0.17 + j.i * 2) * 1.2, Math.min(L - 0.6, y), j.p[2]), rx(-Math.PI / 2), size(1 - beat * 0.09, 1 - beat * 0.09, 1 + beat * 0.13))); }
  for (const f of a.frogs) {
    f.t -= dt; const near = Math.hypot(f.x - p.x, f.z - p.z) < 2.2 && Math.abs(f.y - p.y) < 2;
    if ((f.t <= 0 || near) && f.hop >= 1) { f.t = 1.5 + Math.random() * 4; const away = near ? Math.atan2(f.x - p.x, f.z - p.z) : Math.random() * 6.28, d = 0.6 + Math.random() * 0.8, nx = f.x + Math.sin(away) * d, nz = f.z + Math.cos(away) * d, ny = floorAt(nx, nz, f.y + 1.3); if (ny !== null && Math.abs(ny - f.y) < 0.9 && ny > L - 0.2) { Object.assign(f, { fx: f.x, fy: f.y, fz: f.z, x: nx, y: ny, z: nz, hop: 0, face: Math.atan2(-Math.sin(away), -Math.cos(away)) }); } }
    f.hop = Math.min(1, f.hop + dt * 2.6); if (!close(f.x, f.z, 30)) continue;
    const k = f.hop, high = Math.sin(k * Math.PI) * 0.5, breathe = k >= 1 ? Math.sin(t * 6 + f.x) * 0.05 : 0;
    draw(FROG, M(move(mix(f.fx, f.x, k), mix(f.fy, f.y, k) + high, mix(f.fz, f.z, k)), ry(f.face), rx(k < 1 ? (0.5 - k) * 0.9 : 0), size(1.15, 1.15 + breathe, 1.15)));
  }
  for (const c of a.crabs) {
    c.t -= dt; const d = Math.hypot(c.x - p.x, c.z - p.z), scared = d < 2.5 && Math.abs(c.y - p.y) < 2;
    if (c.t <= 0) { c.t = 1 + Math.random() * 3; c.speed = Math.random() < 0.45 ? 0 : (Math.random() < 0.5 ? -0.5 : 0.5); if (Math.hypot(c.x - c.home[0], c.z - c.home[1]) > 2.5) c.face = Math.atan2(c.home[0] - c.x, c.home[1] - c.z) + 1.57; }
    let v = c.speed; if (scared) { c.face = Math.atan2(c.x - p.x, c.z - p.z) + 1.57; v = -2.4; }
    if (v) { const nx = c.x + Math.cos(c.face) * v * dt, nz = c.z - Math.sin(c.face) * v * dt, ny = floorAt(nx, nz, c.y + 0.7); if (ny !== null && Math.abs(ny - c.y) < 0.5) { c.x = nx; c.z = nz; c.y = ny; } else c.speed = -c.speed; }
    if (!close(c.x, c.z, 26)) continue;
    const wig = v ? Math.sin(t * 26) * 0.16 : Math.sin(t * 2 + c.x) * 0.03, body = M(move(c.x, c.y + Math.abs(wig) * 0.08, c.z), ry(c.face), size(1.05));
    draw(CRAB, body); draw(LEGS, M(body, rz(wig))); draw(LEGS, M(body, size(-1, 1, 1), rz(-wig)));
  }
  for (const s of a.snails) {
    s.t += dt * 0.12; const x = s.home[0] + Math.sin(s.t) * 0.7, zz = s.home[1] + Math.cos(s.t) * 0.7; if (!close(x, zz, 24)) continue;
    const y = floorAt(x, zz, s.y + 0.8); if (y === null) continue; const stretch = 1 + Math.sin(t * 2.6 + s.t * 9) * 0.1;
    draw(SNAIL, M(move(x, y, zz), ry(s.t + 1.57 + Math.PI), size(1.2, 1.2, 1.2 * stretch)));
  }
  for (const f of a.flies) {
    const q = tt => [f.x + Math.sin(tt * 0.9 + f.k) * 1.6 + Math.sin(tt * 3.1 + f.k) * 0.3, f.y + Math.sin(tt * 2.2 + f.k * 2) * 0.25, f.z + Math.cos(tt * 0.7 + f.k * 3) * 1.6];
    const at = q(t), n = q(t + 0.1); if (!close(at[0], at[2], 24)) continue;
    const flap = Math.sin(t * 55 + f.k) * 0.55, body = M(move(at[0], at[1], at[2]), ry(Math.atan2(-(n[0] - at[0]), -(n[2] - at[2]))), size(1.3));
    draw(FLY, body); draw(PANE, M(body, rz(flap))); draw(PANE, M(body, size(-1, 1, 1), rz(flap)));
  }
  for (const b of a.flutter) {
    const q = tt => [b.x + Math.sin(tt * 0.7 + b.i) * 2 + Math.sin(tt * 1.9 + b.i) * 0.4, b.y + Math.sin(tt * 2.3 + b.i * 2) * 0.45, b.z + Math.cos(tt * 0.53 + b.i * 2) * 2];
    const at = q(t), n = q(t + 0.1); if (!close(at[0], at[2], 26)) continue;
    const flap = Math.sin(t * 17 + b.i) * 1.05 + 0.2, body = M(move(at[0], at[1], at[2]), ry(Math.atan2(-(n[0] - at[0]), -(n[2] - at[2]))), size(1.25));
    draw(life.THORAX, body); draw(life.flaps[b.i % 3], M(body, rz(flap))); draw(life.flaps[b.i % 3], M(body, rz(Math.PI - flap), size(1, -1, 1)));
  }
  for (const b of a.bats) {
    const q = t * (0.35 + (b.i % 4) * 0.07) + b.i * 2.4, x = r.sky.x + Math.cos(q) * b.R, zz = r.sky.z + Math.sin(q) * b.R * 0.75, y = b.y + Math.sin(t * 1.3 + b.i) * 0.5, flap = Math.sin(t * 13 + b.i * 2) * 0.75;
    if (!close(x, zz, 34)) continue;
    const body = M(move(x, y, zz), ry(Math.atan2(Math.sin(q), -Math.cos(q))), size(1.3)); draw(life.BATB, body); draw(life.WING, M(body, rz(flap))); draw(life.WING, M(body, rz(Math.PI - flap), size(1, -1, 1)));
  }
  a.glow.forEach((g, i) => { if (!close(g[0], g[2], 24)) return; const blink = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9); draw(life.SPECK, M(move(g[0] + Math.sin(t * 0.5 + i) * 1.1, g[1] + Math.sin(t * 0.8 + i * 2) * 0.8, g[2] + Math.cos(t * 0.4 + i * 3) * 1.1), size(0.012 + blink * 0.022))); });
  for (let i = 0; i < 50; i++) { const q = i * 2.4 + t * 0.08 * (i % 2 ? 1 : -1), R = 3.6 * (0.2 + (i % 11) / 11); draw(life.SPECK, M(move(r.sky.x + Math.cos(q) * R, L + 18 - ((t * (0.12 + (i % 5) * 0.04) + i * 1.7) % 16), r.sky.z + Math.sin(q) * R), size(0.011 + (i % 3) * 0.004))); }
}

/* ---------- keeping the right chambers ready ---------- */
function drop(z) { for (const m of z.solid || []) free(m); for (const m of z.plants) free(m); for (const m of [z.water, z.beam, z.shafts, z.fall && z.fall.mesh]) if (m) free(m); }
function leave() { for (const z of zones.values()) drop(z); zones.clear(); way = null; }
function enter(w) { leave(); way = w; }
/* the chamber you are in (or on your way down to) */
function nearest(p) { let best = 0, d = 1e9; for (const r of way.rooms) { const k = Math.hypot(p.x - r.x, p.z - r.z) + Math.abs(p.y - r.L - 4) * 2.5; if (k < d) { d = k; best = r.i; } } return best; }
function around(p, ms) {
  if (!way) return;
  const here = nearest(p), want = [here, here + 1, here - 1].filter(i => i >= 0 && i < way.rooms.length);
  for (const [i, z] of zones) if (Math.abs(i - here) > 1) { drop(z); zones.delete(i); }
  const t0 = performance.now();
  for (const i of want) {
    const z = zone(i); if (z.done) continue;
    if (!z.gen) z.gen = dress(z);
    do { if (z.gen.next().done) break; } while (performance.now() - t0 < ms);
    if (performance.now() - t0 >= ms) break;
  }
}
/* for the rock being carved: which chamber lights it */
const zoneFor = p => zone(nearest({ x: p[0], y: p[1], z: p[2] }));
const ready = () => [...zones.values()].filter(z => z.done);
function glows(p, t) {
  const all = [];
  for (const z of zones.values()) for (const g of z.glows) { const d = Math.hypot(g.p[0] - p[0], g.p[1] - p[1], g.p[2] - p[2]); if (d < 24) all.push({ d, p: [g.p[0], g.p[1], g.p[2], g.r * 1.2], c: g.c.map((v, i) => v * 0.45 * (1 + Math.sin(t * 2.4 + g.p[0] + i) * 0.16)) }); }
  return all;
}
/* standing in a puddle? */
const puddle = p => { for (const z of zones.values()) for (const q of z.puddles) if (Math.abs(p.y - q.y) < 0.4 && Math.hypot(p.x - q.x, p.z - q.z) < q.r * 0.8) return q; return null; };
return { enter, leave, around, zoneFor, light, ready, drawZone, glows, puddle, get zones() { return zones; } };
};
})(this);
