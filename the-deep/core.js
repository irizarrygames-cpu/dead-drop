'use strict';
/* The Deep: the cave and how you move in it. No drawing here, so it can be tested in Node.
   The whole cave is one function, sdf(x,y,z): above 0 is air, below 0 is rock. The picture and the bumping into things
   both come from it, so what you see is exactly what you touch. */
(function (root) {
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = smooth(x - ix), fy = smooth(y - iy), fz = smooth(z - iz);
  const a = mix(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), b = mix(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), c = mix(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), d = mix(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx);
  return mix(mix(a, b, fy), mix(c, d, fy), fz);
}
const WATER = 0;
const BOUNDS = { x0: -68, x1: 69, y0: -13, y1: 24, z0: -53, z1: 23 };
/* more rooms off the big cave: [x, y, z, half width, half height, half depth] */
const ROOMS = [
  [-49, 7, 3, 18, 12, 16],          /* the mushroom grotto, west */
  [-9, 7, -37, 21, 12, 14],         /* the crystal gallery, north */
  [50, 3, -2, 17, 13, 17]           /* the sunken hall, east, mostly water */
];
/* round tunnels between them: [x0,y0,z0, x1,y1,z1, radius] */
const TUNNELS = [
  [-18, 4.2, 17, -41, 4.2, 13, 4.7],
  [-14, 4.8, -8, -13, 4.2, -30, 4.8],
  [-45, 4, -8, -26, 4, -36, 4.2],
  [25, 1, 10, 42, 1, 6, 5.2]
];
const SKY = { x: -5, z: 1, r: 3.6 };          /* the hole in the roof the sun comes through */
const ROPE = { x: 6.5, y: 14.6, z: -2.5, len: 13 };

/* the floor: dry and nearly flat on the left, a beach sloping down, then a deep flooded basin */
function floorY(x, z) {
  const dry = 1.15 + (noise(x * 0.16, 7, z * 0.16) - 0.5) * 1.3, deep = -8.6 + (noise(x * 0.11, 3, z * 0.11) - 0.5) * 3.4;
  return mix(dry, deep, smooth((x + 3 + (noise(z * 0.13, 1, 2) - 0.5) * 5) / 11));
}
/* rounded lumps of rock: [x, y, z, rx, ry, rz] */
const LUMPS = [
  [9.5, -3.4, 4.5, 3, 4.7, 3], [15.5, -5, -5.5, 3.4, 6.2, 3.2], [12, -7, -12, 4, 6, 3.5], [21, -6.5, 8, 4.5, 8.3, 4],
  [-12, 1.2, 9, 2.4, 1.9, 2.2], [-9.5, 1, 11.2, 1.4, 1.2, 1.4], [-16, 1.3, -14, 3, 2.6, 2.4], [-3, 0.7, -10, 1.7, 1.4, 1.6],
  [-18, 17, 8, 4, 3.4, 4], [13, 18.5, -6, 4.5, 4, 4.5],
  [-55, 0.5, 10, 3, 2.6, 3], [-44, 0.6, -4, 2, 1.7, 2], [1, 0.8, -42, 2.4, 2.2, 2.2], [-18, 0.6, -44, 3, 2, 2.6], [46, -5, 7, 4, 7, 4], [57, -6, -8, 4.5, 8.5, 4]
];
/* flat topped shelves: [x, y, z, half width, half height, half depth, roundness] */
const SHELVES = [
  [-23, 3.2, -5, 7.5, 3.8, 8.5, 1.4],            /* the first cliff: top at 7 */
  [-28, 6.4, 7, 6, 5.4, 6, 1.3],                 /* the high ledge: top at 11.8 */
  [28, -2, -3, 5.5, 4.6, 7, 1.2],                /* the far bank across the water: top at 2.6 */
  [1.5, 6, -19.5, 4.5, 1.2, 3.4, 0.9],           /* a balcony on the back wall */
  [-58, 3, -3, 4.5, 3.6, 4.5, 1.4],              /* grotto steps: 6.6, then 10 */
  [-62, 6.5, 4, 4, 3.6, 5, 1.3],
  [-6, 2.6, -46, 7, 3, 3.6, 1.2],                /* gallery terraces: 5.6, then 9 */
  [4, 5.5, -43, 4, 3.6, 3.4, 1.1],
  [55, -1, 3, 4, 3.6, 4, 1.3],                   /* islands in the sunken hall */
  [44, -4, -11, 3, 5.4, 3, 1.2],
  [-49.5, 8, 3.5, 3.8, 0.8, 3.8, 0.75],
  [-51, 5.4, -7.5, 2.6, 0.65, 2.6, 0.6]
];
/* round bars of rock: [x0,y0,z0, x1,y1,z1, radius]: the arch under water and two pillars */
const BARS = [
  [17, -10, 0.5, 18, -3.4, 1.4, 1.15], [18, -3.4, 1.4, 20, -3.2, 4.2, 1.05], [20, -3.2, 4.2, 21, -10, 5.4, 1.15],
  [-8, -1, -15, -7.4, 19, -14, 1.5], [24, -9, -14, 22.6, 20, -12.5, 1.9],
  [-49, -1, 3, -49.5, 7.5, 3.5, 1.7], [-52, -1, -7, -51, 5, -7.5, 1.1],          /* giant mushroom stalks to climb */
  [49, -10, -3, 50, 9, -2, 2.2]                                                   /* the tower in the sunken hall */
];
/* the sandbox cave, or the long way down: whichever is in play */
let way = null;
function sdf(x, y, z) {
  if (way) return way.sdf(x, y, z);
  /* the hollow: one big uneven bubble, plus a shaft to the sky */
  const rx = x / 31, ry = (y - 4) / 17, rz = z / 20.5, k = Math.sqrt(rx * rx + ry * ry + rz * rz);
  let air = (k - 1) * 16;
  for (const m of ROOMS) { const ax = (x - m[0]) / m[3], ay = (y - m[1]) / m[4], az = (z - m[2]) / m[5], q = ax * ax + ay * ay + az * az; if (q < 2.6) air = Math.min(air, (Math.sqrt(q) - 1) * Math.min(m[3], m[4], m[5])); }
  for (const t of TUNNELS) { const bx = t[3] - t[0], by = t[4] - t[1], bz = t[5] - t[2], k_ = clamp(((x - t[0]) * bx + (y - t[1]) * by + (z - t[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1); air = Math.min(air, Math.hypot(x - t[0] - bx * k_, y - t[1] - by * k_, z - t[2] - bz * k_) - t[6]); }
  if (y > 12) air = Math.min(air, Math.hypot(x - SKY.x, z - SKY.z) - SKY.r - (y - 12) * 0.07);
  let d = -air;
  d = Math.min(d, y - floorY(x, z));
  for (const l of LUMPS) {
    const ax = (x - l[0]) / l[3], ay = (y - l[1]) / l[4], az = (z - l[2]) / l[5], q = ax * ax + ay * ay + az * az;
    if (q < 4) d = Math.min(d, (Math.sqrt(q) - 1) * Math.min(l[3], l[4], l[5]));
  }
  for (const s of SHELVES) {
    const r = s[6], qx = Math.abs(x - s[0]) - s[3] + r, qy = Math.abs(y - s[1]) - s[4] + r, qz = Math.abs(z - s[2]) - s[5] + r;
    if (qx > 3 || qy > 3 || qz > 3) continue;
    d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r);
  }
  for (const b of BARS) {
    const bx = b[3] - b[0], by = b[4] - b[1], bz = b[5] - b[2], t = clamp(((x - b[0]) * bx + (y - b[1]) * by + (z - b[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    d = Math.min(d, Math.hypot(x - b[0] - bx * t, y - b[1] - by * t, z - b[2] - bz * t) - b[6]);
  }
  /* chunky rock: big soft lumps, and ledges in layers on anything near upright */
  if (d < 1.8 && d > -1.8) d += ((noise(x * 0.55, y * 0.55, z * 0.55) - 0.5) * 0.85 + (noise(x * 1.3, y * 2.4, z * 1.3) - 0.5) * 0.22) * smooth((1.8 - Math.abs(d)) / 0.8);
  return d;
}
/* the way out of the rock at a point, and how far the surface is */
function probe(x, y, z) {
  const e = 0.12, d = sdf(x, y, z);
  const gx = (sdf(x + e, y, z) - sdf(x - e, y, z)) / (2 * e), gy = (sdf(x, y + e, z) - sdf(x, y - e, z)) / (2 * e), gz = (sdf(x, y, z + e) - sdf(x, y, z - e)) / (2 * e), l = Math.hypot(gx, gy, gz) || 1;
  return { d: d / clamp(l, 0.6, 2.2), nx: gx / l, ny: gy / l, nz: gz / l };
}
/* the first rock along a line, or -1 */
function cast(ox, oy, oz, dx, dy, dz, far) {
  for (let t = 0; t < far;) { const d = sdf(ox + dx * t, oy + dy * t, oz + dz * t); if (d < 0.02) return t; t += clamp(d * 0.7, 0.12, 1.2); }          /* never a huge step: far off shelves are not counted in d */
  return -1;
}

/* vines you can grab and swing on: [x, z]. Each hangs from the roof above it down to within reach */
const VINE_SPOTS = [
  [-10, -6], [-7, 8], [-12.5, 10],                              /* round the camp */
  [-13.4, -6], [-13.4, -1], [-19, -3], [-20.5, 5],              /* up and along the cliffs */
  [2, 5], [6.5, 3], [10, -5], [13, 6], [17, -2], [21, 5], [7, -11], [1, -15],   /* over the lake */
  [-46, 9], [-53, 6], [-45, -2], [-57, 2],                      /* mushroom grotto */
  [-2, -40], [-12, -38], [5, -36], [-18, -33],                  /* crystal gallery */
  [43, 4], [49, 6], [55, 9], [46, -8]                           /* sunken hall */
];
let vineList = null;
function vines() {
  if (!vineList) {
    vineList = [];
    for (const [x, z] of VINE_SPOTS) {
      let low = Math.max(floorY(x, z), WATER) + 1.6; while (low < 12 && sdf(x, low, z) < 0.5) low += 0.5;          /* start in open air */
      const t = cast(x, low, z, 0, 1, 0, 24); if (t < 0) continue;
      const y = low + t + 0.1, len = y - (Math.max(floorY(x, z), WATER) + 0.9);
      let clear = len; for (let d = 0.6; d < len; d += 0.3) if (sdf(x, y - d, z) < 0.15) { clear = d - 0.3; }
      if (clear > 2.5) vineList.push({ x, y, z, len: Math.min(23, clear), vine: true });
    }
  }
  return vineList.map(v => Object.assign({}, v));
}

const R = 0.38, TALL = 1.5;
/* camp gear, crystals and the like are not part of the rock, so they are listed here to be solid too */
const SOLIDS = [];
function solid(x, z, r, y0, y1) { SOLIDS.push({ x, z, r, y0, y1 }); }
for (const [x, z, r, h] of [[-16.4, 4.4, 0.5, 1.25], [-17.2, 5.6, 0.38, 0.85], [-16.6, 7.4, 1.3, 1.6], [-13.6, 6.4, 0.55, 0.45], [-14.9, 4.9, 0.1, 1.3]]) { const y = floorY(x, z); solid(x, z, r, y - 0.6, y + h); }
/* push something round (at x, y, z, with its own radius and height) out of them. Returns true if it stood on one */
function unstick(p, v, r, tall) {
  let on = false;
  for (const s of SOLIDS) {
    if (p.y > s.y1 || p.y + tall < s.y0) continue;
    const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), min = s.r + r; if (d >= min) continue;
    if (p.y > s.y1 - 0.3) { p.y = s.y1; if (v.y < 0) v.y = 0; on = true; continue; }          /* near the top: stand on it */
    const k = d > 1e-4 ? (min - d) / d : 0; p.x += d > 1e-4 ? dx * k : min; p.z += dz * k;
  }
  return on;
}
const LIVES = 3;          /* in the caves you may die this many times, friends or no friends */
function create(camp) {
  return { lives: LIVES,
    camp: way ? (camp || way.start) : null, far: 0, won: false,
    p: way ? Object.assign({}, camp || way.start) : { x: -9, y: 2.2, z: 3 }, v: { x: 0, y: 0, z: 0 }, state: 'air', face: -Math.PI / 2, stamina: 1, breath: 1, stride: 0, t: 0,
    jumpWas: false, grabWas: false, noGrab: 0, wall: null, hurt: false, lamps: 3, bleed: 0, lair: null, ropes: way ? way.ropes.map(r => Object.assign({}, r)) : [Object.assign({}, ROPE)].concat(vines()), rope: { at: 0, len: ROPE.len - 1, dx: 0, dy: -1, dz: 0, vx: 0, vz: 0 },
    shark: { x: 14, y: -4.5, z: 0, a: 0, heading: 0, mode: 'circle', timer: 0, anger: 0 }, events: []
  };
}
/* loose slabs: solid from above until a moment after you stand on one, then they drop away */
let standing = null;
function onCrumb(p, v) {
  for (const q of way.crumbs) {
    if (q.gone > 0 || Math.abs(p.y - q.y) > 0.5) continue;
    const rx = p.x - q.x, rz = p.z - q.z, along = rx * q.c + rz * q.s, out = -rx * q.s + rz * q.c;
    if (Math.abs(along) > q.a + 0.2 || out < -q.o - 0.2 || out > q.o + 0.6) continue;
    if (p.y <= q.y + 0.02 && p.y > q.y - 0.45 && v.y <= 0.1) { p.y = q.y; v.y = 0; standing = q; if (!q.t) q.t = 0.001; return true; }
  }
  return false;
}
/* loose rock: it creaks when you walk under it, waits a moment, then comes down. One hit flattens you, two is the end */
function rocks(G, dt) {
  const p = G.p;
  for (const q of way.traps) {
    if (q.gone > 0) { q.gone -= dt; continue; }
    if (q.t === 0) { /* (nothing falls on you while you are at the camp you woke at) */
      if (![G.camp, G.wake].some(c => c && Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) < 3) && Math.abs(p.x - q.x) < 1.2 && Math.abs(p.z - q.z) < 1.2 && p.y < q.y - 1.5 && p.y > q.floor - 2 && G.state !== 'dead') { q.t = 0.001; q.hit = false; q.fall = 0; G.events.push('creak'); } continue; }
    q.t += dt; if (q.t < 0.8) continue;
    q.fall = 12 * (q.t - 0.8) * (q.t - 0.8);
    const tip = q.y - q.fall - 1;
    if (!q.hit && G.state !== 'dead' && Math.hypot(p.x - q.x, p.z - q.z) < 1.05 && tip < p.y + 1.6 && tip > p.y - 0.6) { q.hit = true; G.events.push('crush'); knock(G, 1); }
    if (tip <= q.floor) { q.gone = 14; q.t = 0; q.fall = 0; G.events.push('smash'); }
  }
}
function crumbs(G, dt) {
  for (const q of way.crumbs) {
    if (q.gone > 0) { q.gone -= dt; if (q.gone <= 0) { q.t = 0; G.events.push('mended'); } }
    else if (q.t > 0) { q.t += dt; if (q.t > 1.1) { q.gone = 7; G.events.push('crumble'); } }
  }
}
function collide(G) {
  const p = G.p, v = G.v; let ground = false, wall = null;
  for (let it = 0; it < 3; it++) {
    for (const h of [R, TALL - R]) {
      const s = probe(p.x, p.y + h, p.z); if (s.d >= R) continue;
      const push = R - s.d; p.x += s.nx * push; p.y += s.ny * push; p.z += s.nz * push;
      if (s.ny > 0.55) ground = true; else if (Math.abs(s.ny) < 0.55) wall = s;
      if (s.ny > 0.55) { if (v.y < 0) v.y = 0; continue; }          /* a floor stops the fall but never throws you upwards */
      const into = v.x * s.nx + v.y * s.ny + v.z * s.nz; if (into < 0) { v.x -= s.nx * into; v.y -= s.ny * into; v.z -= s.nz * into; }
    }
  }
  if (way) { if (onCrumb(p, v)) ground = true; }
  else if (unstick(p, v, 0.3, TALL)) ground = true;
  const under = probe(p.x, p.y + R - 0.1, p.z); if (under.d < R && under.ny > 0.55) ground = true;
  return { ground, wall };
}
/* is there something to climb just ahead? */
function wallAhead(G) {
  const fx = -Math.sin(G.face), fz = -Math.cos(G.face), p = G.p;
  for (const h of [1.0, 0.45]) {
    const s = probe(p.x + fx * 0.55, p.y + h, p.z + fz * 0.55);
    if (s.d < 0.35 && s.ny < 0.6 && s.ny > -0.45 && s.nx * fx + s.nz * fz < -0.25) return s;
  }
  return null;
}
/* a lip or a lump no higher than your knee: you just walk up and over it, whatever shape it is */
function stepUp(G, dx, dz, dt) {
  const p = G.p, base = G.base === undefined ? p.y : G.base;
  for (const far of [0.3, 0.55]) for (let h = 0.08; h <= 0.72; h += 0.08) {
    if (p.y + h - base > 0.85) break;          /* (not a staircase up a wall) */
    const x = p.x + dx * far, z = p.z + dz * far;
    if (!clear(x, p.y + h + 0.02, z)) continue;
    const t = cast(x, p.y + h + 0.35, z, 0, -1, 0, h + 0.9); if (t < 0) continue;          /* nothing there to stand on */
    if (p.y + h + 0.35 - t < p.y - 0.2) continue;
    p.y += Math.min(h + 0.02, 7 * dt); p.x += dx * 3 * dt; p.z += dz * 3 * dt; return true;
  }
  return false;
}
/* PULL UP: push towards a ledge you can reach the top of with jump held, and up you go, whatever shape its lip is */
function pullUp(G, dx, dz) {
  const p = G.p;
  if (G.state !== 'climb' && !(probe(p.x + dx * 0.55, p.y + 0.45, p.z + dz * 0.55).d < 0.45 || probe(p.x + dx * 0.55, p.y + 1.05, p.z + dz * 0.55).d < 0.45)) return false;          /* nothing in your way */
  for (const far of G.state === 'air' ? [0.75, 1.05] : [0.75, 1.05, 1.4]) {
    const x = p.x + dx * far, z = p.z + dz * far;
    for (let h = 1.7; h >= 0.35; h -= 0.15) {
      const t = cast(x, p.y + h + 0.3, z, 0, -1, 0, 0.45); if (t < 0) continue;
      const y = p.y + h + 0.3 - t;
      if (y < p.y + 0.3 || y > p.y + (G.state === 'climb' ? 1.3 : G.state === 'air' ? 1.35 : 1.6) || (G.state === 'air' && p.y > G.floorY - 0.5 && y > G.floorY + 2.6) || probe(x, y + 0.05, z).ny < 0.6 || !clear(x, y + 0.06, z) || (way && way.deadly(x, y + 0.3, z))) continue;
      if (probe(p.x, y + TALL - R, p.z).d < R * 0.7) continue;          /* (a roof over your head) */
      G.wriggle = { from: { x: p.x, y: p.y, z: p.z }, to: { x, y: y + 0.08, z }, t: 0, dur: 0.34 + (y - p.y) * 0.2 };          /* (slow enough to see you climb it) */
      G.state = 'air'; G.v.x = G.v.y = G.v.z = 0; G.noGrab = 0.25; G.face = Math.atan2(-dx, -dz); G.events.push('mantle');
      return true;
    }
  }
  return false;
}
/* a wall worth climbing comes up past your chest: anything lower you walk or hop over */
function tallAhead(G) {
  const fx = -Math.sin(G.face), fz = -Math.cos(G.face), p = G.p;
  return [0.45, 0.65].some(far => probe(p.x + fx * far, p.y + 1.55, p.z + fz * far).d < 0.3);
}
function ropePoint(G, len) { const r = G.rope, a = G.ropes[r.at]; return { x: a.x + r.dx * len, y: a.y + r.dy * len, z: a.z + r.dz * len }; }
/* the rope within reach, if any: returns how far down it you would be holding, and remembers which one */
function nearRope(G) {
  const p = G.p, r = G.rope;
  for (let i = G.ropes.length - 1; i >= 0; i--) {
    const a = G.ropes[i], mine = G.state === 'rope' && i === r.at, dx = mine ? r.dx : 0, dy = mine ? r.dy : -1, dz = mine ? r.dz : 0;
    const ax = p.x - a.x, ay = p.y + 1 - a.y, az = p.z - a.z, t = clamp(ax * dx + ay * dy + az * dz, a.hx === undefined && !a.vine ? 2 : 0.5, a.len);
    if (Math.hypot(ax - dx * t, ay - dy * t, az - dz * t) < (a.vine ? 1.6 : 1.25)) { G.near = i; return t; }
  }
  return 0;
}
/* inp: mx (right), mz (forward), yaw, pitch, jump, run, dive, grab */
/* hurt: you can only drag yourself along. A friend's bandage, your own, or a campfire puts you right */
const BLEED = 100;
function hurt(G) { if (G.state === 'dead') return; if (G.hurt) { die(G); return; } G.hurt = true; G.lamps = 0; G.bleed = BLEED; G.stamina = 0; G.events.push('hurt'); }
function heal(G) { const was = G.hurt; if (!was && G.lamps >= 3) return; G.hurt = false; G.lamps = 3; G.bleed = 0; if (was) G.stamina = 0.5; G.events.push('healed'); }
/* the lamp on your head has three lights: a knock costs one or two, and only when the last goes out are you down */
function knock(G, n) { if (G.state === 'dead') return; if (G.hurt) { die(G); return; } G.lamps = Math.max(0, G.lamps - n); G.events.push('knock'); if (!G.lamps) hurt(G); }
/* a bite of something does one light good */
function mend(G) { if (!G.hurt && G.lamps < 3) { G.lamps++; G.events.push('mended1'); } }
/* stuck fast in a crack: you are trying to move, you are not getting anywhere, and there is rock on most sides or
   just over your head. Then you wriggle through to the nearest open spot the way you are trying to go */
const clear = (x, y, z) => probe(x, y + R, z).d >= R * 0.95 && probe(x, y + TALL - R, z).d >= R * 0.95;
function boxedIn(p) {
  let shut = 0; for (let k = 0; k < 8; k++) if (!clear(p.x + Math.sin(k * 0.785) * 0.55, p.y + 0.08, p.z - Math.cos(k * 0.785) * 0.55)) shut++;
  return shut >= 6 || (shut >= 3 && sdf(p.x, p.y + TALL + 0.55, p.z) < 0.2);
}
function wayOut(p, yaw) {
  for (let far = 0.9; far <= 3.4; far += 0.35) for (const turn of [0, 0.5, -0.5, 1.05, -1.05, 1.6, -1.6, 2.4, -2.4, 3.14]) for (const rise of [0, 0.6, -0.6, 1.2, -1.4, -2.4]) {
    const x = p.x - Math.sin(yaw + turn) * far, z = p.z - Math.cos(yaw + turn) * far, y = p.y + rise;
    if (!clear(x, y, z) || boxedIn({ x, y, z }) || (way && way.deadly(x, y, z))) continue;
    /* never through a proper wall: only past a lip or a squeeze */
    let thick = false; for (let k = 0.2; k < 1; k += 0.2) if (sdf(p.x + (x - p.x) * k, p.y + 0.8 + rise * k, p.z + (z - p.z) * k) < -0.45) thick = true;
    if (!thick) return { x, y, z };
  }
  return null;
}
/* true while it is wriggling you out (nothing else moves you then) */
function unstick2(G, inp, dt) {
  const p = G.p, q = G.wriggle;
  if (q) {
    q.t = Math.min(1, q.t + dt / (q.dur || q.slow || 0.45)); const k = q.t * q.t * (3 - 2 * q.t);
    const up = q.dur ? Math.min(1, q.t * 1.7) : k, on = q.dur ? Math.max(0, (q.t - 0.35) / 0.65) : k;          /* (a pull up goes up first, then over the lip) */
    p.x = q.from.x + (q.to.x - q.from.x) * on; p.y = q.from.y + (q.to.y - q.from.y) * up + (q.dur ? 0 : Math.sin(k * Math.PI) * 0.25); p.z = q.from.z + (q.to.z - q.from.z) * on;
    G.v.x = G.v.y = G.v.z = 0; if (q.t >= 1) { G.wriggle = null; G.state = 'air'; }
    return true;
  }
  const trying = (Math.abs(inp.mz || 0) + Math.abs(inp.mx || 0) > 0.3 || inp.jump) && (G.state === 'walk' || G.state === 'air' || G.state === 'swim' || G.state === 'climb');          /* (clinging to the inside of a crack is stuck too) */
  if (!trying || !G.from || Math.hypot(p.x - G.from.x, p.z - G.from.z) > 0.7 || Math.abs(p.y - G.from.y) > 1.3) { G.from = { x: p.x, y: p.y, z: p.z }; G.stuck = 0; G.tries = 0; G.hop = false; return false; }
  G.stuck = (G.stuck || 0) + dt; if (inp.jump && !G.hop) G.tries = (G.tries || 0) + 1; G.hop = !!inp.jump;
  if (G.stuck < 1.3 || G.tries < 2 || !boxedIn(p)) return false;          /* (only once you have tried to jump out of it) */
  const yaw = (inp.yaw || 0) + Math.atan2(-(inp.mx || 0), inp.mz === undefined || (!inp.mz && !inp.mx) ? 1 : inp.mz), to = wayOut(p, yaw);
  G.stuck = 0; if (!to) return false;
  G.wriggle = { from: { x: p.x, y: p.y, z: p.z }, to, t: 0, slow: 0.35 + Math.hypot(to.x - p.x, to.y - p.y, to.z - p.z) * 0.22 }; G.events.push('wriggle');
  return true;
}
function step(G, inp, dt) {
  dt = Math.min(dt, 0.05); G.events.length = 0;
  if (G.mend) { G.mend = false; heal(G); }
  if (G.bite) { G.bite = false; mend(G); }
  if (G.state !== 'dead' && unstick2(G, inp, dt)) return;
  if (G.hurt && G.state !== 'dead') {
    inp = Object.assign({}, inp, { jump: false, grab: false, run: false, crouch: false, dive: false, load: (inp.load || 1) * 0.28 });
    if (G.state === 'climb' || G.state === 'rope') G.state = 'air';
    G.bleed -= dt; if (G.bleed <= 0) die(G);
  }
  const n = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / n, jumpHit = inp.jump && !G.jumpWas, grabHit = inp.grab && !G.grabWas;
  G.jumpWas = !!inp.jump; G.grabWas = !!inp.grab;
  for (let i = 0; i < n; i++) sub(G, inp, h, i === 0 && jumpHit, i === 0 && grabHit);
  if (way) { crumbs(G, dt); rocks(G, dt); descend(G); }
  if (!G.netShark && (!way || G.lair)) shark(G, dt);          /* in a friend's room the host's shark is the real one */
}
/* somewhere you can be left standing: flat floor under you and all round you, with nothing deadly on it */
function standAt(x, y, z) {
  const floor = (px, pz) => { if (sdf(px, y + 1.2, pz) < 0.3) return null; const t = cast(px, y + 1.2, pz, 0, -1, 0, 3); return t < 0 ? null : y + 1.2 - t; };
  if (way && (way.crumbs.some(q => Math.hypot(q.x - x, q.z - z) < 3 && Math.abs(q.y - y) < 4) || way.traps.some(q => Math.hypot(q.x - x, q.z - z) < 2 && (q.y === undefined || q.y > y - 3)))) return null;          /* (not on a floor that breaks, or under loose rock) */
  const h = floor(x, z); if (h === null || probe(x, h + 0.05, z).ny < 0.92 || (way && way.deadly(x, h + 0.3, z))) return null;
  for (const R_ of [0.7, 1.4]) for (let i = 0; i < 8; i++) { const px = x + Math.cos(i * 0.785) * R_, pz = z + Math.sin(i * 0.785) * R_, q = floor(px, pz); if (q !== null && (Math.abs(q - h) > R_ * 0.5 || (way && way.deadly(px, q + 0.3, pz)))) return null; if (q === null && R_ < 1) return null; }
  return h;
}
/* where a campfire wakes you: beside it if that is safe, else on the nearest spot round it that is */
function campSpot(f) {
  if (f.spot) return f.spot;
  for (const R_ of [1.2, 0, 0.7, 1.9, 2.6]) for (let i = 0; i < (R_ ? 8 : 1); i++) { const x = f.x + Math.cos(i * 0.785) * R_, z = f.z + Math.sin(i * 0.785) * R_, h = standAt(x, f.y, z); if (h !== null) return f.spot = { x, y: h + 0.2, z }; }
  return f.spot = { x: f.x, y: f.y + 0.2, z: f.z };
}
/* a campfire you reach is where you wake up next; the gold at the bottom is the end */
function descend(G) {
  const p = G.p;
  if (G.state === 'dead') return;
  const r = way.roomAt(p.x, p.y, p.z); if (r) lair(G, r);
  for (const f of way.fires) if (G.hurt && Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) < 2.6) heal(G);
  for (const f of way.fires) if (f.y < (G.camp ? G.camp.y - 3 : 1e9) && Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) < 3.2) { const q = campSpot(f); G.camp = { x: q.x, y: q.y, z: q.z }; G.events.push('camp'); }
  if (!G.won && Math.hypot(p.x - way.goal.x, p.y - way.goal.y, p.z - way.goal.z) < 3) { G.won = true; G.events.push('won'); }
  if (p.y < way.BOTTOM - 40) die(G);
  else if (way.deadly(p.x, p.y, p.z)) { const q = way.roomAt(p.x, p.y, p.z); G.events.push(q.hazard.kind === 'lava' ? 'burnt' : 'spiked'); die(G); }
}
/* one bite is the end of you */
function die(G) { if (G.state === 'dead') return; if (way) G.lives = Math.max(0, (G.lives === undefined ? LIVES : G.lives) - 1);          /* (the sandbox does not count) */ G.hurt = false; G.state = 'dead'; G.deadT = 3.4; G.stamina = 0; G.v.x *= 0.2; G.v.z *= 0.2; G.v.y = -0.4; G.events.push('chomp'); G.events.push('dead'); }
/* giant bouncy mushrooms: a few on the floor of every cavern (and by the camp in the sandbox). They are not rock, so
   nothing can be blocked by one: you only meet the cap when you come down on it */
const SANDY = [];
function springs(r) {
  if (!way) {
    if (!SANDY.length) for (const [x, z] of [[-4.5, 4.5], [-15, -3]]) { const t = cast(x, 9, z, 0, -1, 0, 30); if (t >= 0) SANDY.push({ x, y: 9 - t, z, hit: -9 }); }
    return SANDY;
  }
  if (r._springs) return r._springs;
  const list = r._springs = [];
  for (let n = 0; n < 90 && list.length < 3; n++) {
    const [x, z] = r.at((hash(r.i, n, 41) - 0.5) * 1.5 * r.rx, (hash(r.i, n, 42) - 0.5) * 1.5 * r.rz), top = r.L + 7, t = sdf(x, top, z) > 0.5 ? cast(x, top, z, 0, -1, 0, 14) : -1;
    if (t < 0) continue; const y = top - t;
    if (y < way.water(x, y + 1, z) + 0.3 || probe(x, y + 0.05, z).ny < 0.85 || [1.2, 2.4, 3.6].some(h => sdf(x, y + h, z) < 0.9) || way.deadly(x, y + 0.3, z) || way.fires.some(f => Math.hypot(f.x - x, f.z - z) < 7 && Math.abs(f.y - y) < 6) || way.crumbs.some(q => Math.hypot(q.x - x, q.z - z) < 5 && Math.abs(q.y - y) < 6) ||
      [3, 5.5, 7].some(R_ => [0, 1, 2, 3, 4, 5, 6, 7].some(i => { const px = x + Math.cos(i * 0.785) * R_, pz = z + Math.sin(i * 0.785) * R_; if (way.deadly(px, y + 0.3, pz) || way.deadly(px, y - 1.5, pz)) return true; return R_ < 4 && sdf(px, y + 0.5, pz) > 0.3 && cast(px, y + 0.5, pz, 0, -1, 0, 5) < 0; })) || list.some(q => Math.hypot(q.x - x, q.z - z) < 8)) continue;
    list.push({ x, y, z, hit: -9 });
  }
  return list;
}
function bounce(G) {
  const p = G.p, v = G.v; if (G.state !== 'air' || v.y > -1) return;
  const r = way && way.roomAt(p.x, p.y, p.z); if (way && !r) return;
  for (const q of springs(r)) if (p.y < q.y + 0.75 && p.y > q.y - 0.1 && Math.hypot(p.x - q.x, p.z - q.z) < 1.05) { q.hit = G.t; G.sprung = q.y; v.y = G.pound ? 17 : 13.5; G.pound = false; p.y = q.y + 0.75; G.brace = -9; G.coyote = 0; G.events.push('boing'); return; }
}
function sub(G, inp, dt, jumpHit, grabHit) {
  const p = G.p, v = G.v; G.t += dt; G.noGrab -= dt;
  const WATER = way ? way.water(p.x, p.y, p.z) : 0;          /* the water level right where you are */
  if (G.state !== 'rope') G.hung = 0;
  const sy = Math.sin(inp.yaw || 0), cy = Math.cos(inp.yaw || 0);
  let wx = -sy * (inp.mz || 0) + cy * (inp.mx || 0), wz = -cy * (inp.mz || 0) - sy * (inp.mx || 0); const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  const moving = wl > 0.1;
  const load = inp.load || 1;
  if (inp.fp && G.state !== 'climb' && G.state !== 'down' && G.state !== 'dead') G.face = inp.yaw;          /* first person: you face where you look */
  const turnTo = a => { if (inp.fp && G.state !== 'climb') return; G.face += Math.atan2(Math.sin(a - G.face), Math.cos(a - G.face)) * (1 - Math.exp(-14 * dt)); };

  /* a friend has you over their head: kick (jump) to get free */
  if (G.state === 'carried') { G.breath = Math.min(1, G.breath + dt); G.stamina = Math.min(1, G.stamina + dt * 0.3); v.x = v.y = v.z = 0; if (jumpHit) { G.state = 'air'; v.y = 6; G.noGrab = 0.3; G.events.push('escape'); } return; }
  if (G.bitten) { G.bitten = null; if (G.state !== 'dead') die(G); }
  if (G.state === 'dead') {          /* you drift down, then wake up back at camp */
    G.deadT -= dt; const k = Math.exp(-3 * dt); v.x *= k; v.z *= k; v.y += (-0.7 - v.y) * (1 - Math.exp(-2 * dt)); p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; collide(G);
    if (G.deadT <= 0 && way && G.lives <= 0) { if (!G.over) { G.over = true; G.events.push('over'); } }          /* no lives left: that was the climb */
    else if (G.deadT <= 0) { const n = create(G.camp); Object.assign(p, n.p); v.x = v.y = v.z = 0; G.state = 'air'; G.stamina = 1; G.breath = 1; G.gasp = false; G.lamps = 3; G.events.push('respawn'); }
    return;
  }

  /* knocked flat by a long fall: you lie there, then pick yourself up */
  if (G.state === 'down') {
    G.downT -= dt; const k = Math.exp(-2.2 * dt); v.x *= k; v.z *= k; v.y = Math.max(-40, v.y - 19 * dt);
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; collide(G);
    if (G.downT <= 0) { G.state = 'walk'; v.y = -1.5; } else if (p.y < WATER - 1.4) G.state = 'swim';
    return;
  }

  /* grab the rope */
  if (grabHit && G.state !== 'rope') {
    const t = nearRope(G);
    if (t) { G.state = 'rope'; G.rope.at = G.near; G.rope.len = t; G.rope.dx = 0; G.rope.dy = -1; G.rope.dz = 0; G.rope.vx = clamp(v.x / t, -1.2, 1.2); G.rope.vz = clamp(v.z / t, -1.2, 1.2); G.events.push('grab'); return; }
  }
  if (G.state === 'rope') {
    const r = G.rope;
    const pull = inp.jump && G.stamina > 0.02;
    r.len = clamp(r.len + ((inp.dive ? 1.8 : 0) - (pull ? 1.2 : 0)) * dt, G.ropes[r.at].hx === undefined && !G.ropes[r.at].vine ? 2.5 : 0.4, G.ropes[r.at].len);
    if (pull) G.stride += dt * 4.5; else if (inp.dive) G.stride -= dt * 5.5;
    /* a pendulum: gravity pulls it straight, your weight thrown about swings it */
    const g = 18 / r.len;
    r.vx += (-r.dx * g + wx * 5.5 / r.len) * dt; r.vz += (-r.dz * g + wz * 5.5 / r.len) * dt;
    const damp = Math.exp(-0.45 * dt); r.vx *= damp; r.vz *= damp;
    r.dx = clamp(r.dx + r.vx * dt, -0.8, 0.8); r.dz = clamp(r.dz + r.vz * dt, -0.8, 0.8); r.dy = -Math.sqrt(Math.max(0.05, 1 - r.dx * r.dx - r.dz * r.dz));
    const q = ropePoint(G, r.len), ox = p.x, oy = p.y, oz = p.z;
    G.hung = (G.hung || 0) + dt; const in_ = Math.min(1, dt * 14 + smooth(G.hung / 0.3) * (G.hung >= 0.3 ? 1 : 0.2));
    p.x += (q.x - p.x) * in_; p.y += (q.y - 1 - p.y) * in_; p.z += (q.z - p.z) * in_; v.x = (p.x - ox) / dt; v.y = (p.y - oy) / dt; v.z = (p.z - oz) / dt; if (G.hung < 0.3) v.x = v.y = v.z = 0;
    const c = collide(G); if (c.wall || c.ground) { r.vx *= -0.3; r.vz *= -0.3; }
    if (moving) turnTo(Math.atan2(-wx, -wz));
    G.stamina = pull ? Math.max(0, G.stamina - dt * 0.14) : Math.min(1, G.stamina + dt * 0.08);
    if (grabHit) { G.state = 'air'; v.x = clamp(v.x, -9, 9); v.z = clamp(v.z, -9, 9); v.y = clamp(v.y, -4, 6) + 4.5; G.noGrab = 0.3; G.events.push('jump'); }
    return;
  }

  if (G.state === 'walk' || G.floorY === undefined) G.floorY = p.y;          /* (the floor you last stood on) */
  if (inp.jump && moving && !G.hurt && G.noGrab <= 0 && (G.state === 'air' && v.y < 4.5 || G.state === 'swim')) { const l = Math.hypot(wx, wz) || 1; if (pullUp(G, wx / l, wz / l)) return; }
  if (G.state === 'climb') {
    const fx = -Math.sin(G.face), fz = -Math.cos(G.face);
    let s = probe(p.x + fx * 0.45, p.y + 0.9, p.z + fz * 0.45);
    /* a bump or a hollow is not the top: it has to be gone for a moment, with nothing a longer arm can reach */
    let gone = s.d > 0.65 || s.ny > 0.72;
    if (gone) { const far = probe(p.x + fx * 0.75, p.y + 0.55, p.z + fz * 0.75); if (far.d < 0.6 && far.ny <= 0.72) { s = far; gone = false; p.x += fx * 1.6 * dt; p.z += fz * 1.6 * dt; } }
    G.lostT = gone ? (G.lostT || 0) + dt : 0;
    const lost = G.lostT > 0.1;
    if (gone && !lost) { v.x = fx * 0.6; v.z = fz * 0.6; v.y = (inp.mz || 0) * 2; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; collide(G); return; }
    const up = inp.mz || 0, side = inp.mx || 0;
    /* LEAP: press jump while going up, and you lunge up the rock for a big grab */
    if (jumpHit && up > 0 && G.stamina > 0.2 && !(G.lunge > 0)) { G.lunge = 0.24; G.stamina -= 0.16; G.events.push('lunge'); jumpHit = false; }
    G.lunge = Math.max(0, (G.lunge || 0) - dt); if (G.lunge > 0 && probe(p.x, p.y + TALL + 0.1, p.z).d > 0.1) p.y += 6.5 * dt;
    if (up > 0 && pullUp(G, fx, fz)) return;
    if (jumpHit) { G.state = 'air'; v.x = s.nx * 4.5; v.z = s.nz * 4.5; v.y = 6; G.noGrab = 0.35; G.face = Math.atan2(-s.nx, -s.nz); G.events.push('jump'); return; }
    if (lost || G.stamina <= 0 || (inp.dive && !inp.mz)) {
      G.state = 'air';
      if (lost && up > 0) { v.y = 6.2; v.x = fx * 3.4; v.z = fz * 3.4; G.noGrab = 0.45; G.events.push('mantle');
        const log = (G.tops || []).filter(q => G.t - q.t < 5 && Math.hypot(p.x - q.x, p.z - q.z) < 1.2 && Math.abs(p.y - q.y) < 0.6); log.push({ x: p.x, y: p.y, z: p.z, t: G.t }); G.tops = log; if (log.length >= 4) { G.noGrab = 0.9; G.tops = []; } }          /* over the top */
      else { v.x = s.nx * 1.5; v.z = s.nz * 1.5; v.y = 0; G.noGrab = 0.5; }
      return;
    }
    /* getting nowhere (a roof or an overhang above you): let go, do not hang there for ever */
    if (up > 0) { if (G.riseY === undefined || p.y > G.riseY + 0.12 || p.y < G.riseY - 0.5) { G.riseY = p.y; G.riseT = 0; } else G.riseT = (G.riseT || 0) + dt; if (G.riseT > 1.6) { G.state = 'air'; G.riseY = undefined; v.x = s.nx * 1.5; v.z = s.nz * 1.5; v.y = 0; G.noGrab = 0.9; return; } } else G.riseY = undefined;
    /* stay a hand's width off the rock, and move along it */
    const off = clamp(s.d - 0.02, -0.4, 0.4); p.x -= s.nx * off * Math.min(1, dt * 16); p.z -= s.nz * off * Math.min(1, dt * 16);
    let ux = -s.nx * s.ny, uy = 1 - s.ny * s.ny, uz = -s.nz * s.ny; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    /* reach up, then heave: it surges with each pull and never stops dead */
    const beat = (G.pull || 0) % 1, heave = 0.75 + (beat < 0.35 ? 0 : Math.sin((beat - 0.35) / 0.65 * Math.PI) * 0.6);
    const rx = -fz, rz = fx, speed = 2.3 * load * heave;
    v.x = (ux * up + rx * side) * speed; v.y = uy * up * speed; v.z = (uz * up + rz * side) * speed;
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    const busy = Math.abs(up) + Math.abs(side) > 0.1; G.stamina -= dt * (busy ? 0.095 : 0.035) * (G.lamps === 2 ? 1.2 : G.lamps === 1 ? 1.4 : 1) / load; if (busy) { G.stride += dt * 5.5; G.pull = (G.pull || 0) + dt * 2.3; }
    { const want = Math.atan2(s.nx, s.nz); G.face += Math.atan2(Math.sin(want - G.face), Math.cos(want - G.face)) * (1 - Math.exp(-9 * dt)); }          /* (turning to the rock gently, not to every lump) */
    const c = collide(G);
    if (c.ground && up < 0) G.state = 'walk';
    return;
  }

  const deep = p.y < WATER - 1.4, floating = G.state === 'swim';
  if (!floating && deep) { G.state = 'swim'; if (v.y < -5) G.events.push('splash'); v.x *= 0.6; v.z *= 0.6; v.y *= 0.45; }
  if (G.state !== 'swim') G.gasp = false;
  if (G.state === 'swim') {
    if (G.breath <= 0) G.gasp = true; else if (G.breath > 0.5) G.gasp = false;
    const dive = inp.dive && !G.gasp;          /* out of air: no diving until you have breathed */
    const fast = !!inp.run && G.stamina > 0.02, speed = (fast ? 4.6 : 2.7) * load * (G.fins ? 1.5 : 1), under = p.y < WATER - 1.75;
    let tx = wx * speed, tz = wz * speed, ty;
    if (G.gasp && under) ty = 3.4;
    else if (dive) ty = -3.1;
    else if (inp.jump) ty = 3.4;
    else if (under && moving) ty = Math.sin(inp.pitch || 0) * speed * (inp.mz || 0);          /* under water you swim where you look */
    else ty = clamp((WATER - 1.18 - p.y) * 3, -1.2, 1.6);          /* bob with your head out */
    const ease = 1 - Math.exp(-4.5 * dt);
    v.x += (tx - v.x) * ease; v.z += (tz - v.z) * ease; v.y += (ty - v.y) * (1 - Math.exp(-6 * dt));
    if (moving) turnTo(Math.atan2(-wx, -wz));
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    const c = collide(G);
    if (!inp.jump && !dive && !c.ground && p.y > WATER - 1.02) { p.y = WATER - 1.02; v.y = Math.min(v.y, 0); }
    G.stride += dt * (moving || inp.dive || inp.jump ? (fast ? 9 : 5.5) : 2.6);
    G.breath = under ? Math.max(0, G.breath - dt / (G.tank ? 80 : 25)) : Math.min(1, G.breath + dt * 0.6);
    G.stamina = fast && moving ? Math.max(0, G.stamina - dt * 0.09) : Math.min(1, G.stamina + dt * 0.1);
    /* out of the water: jump out at the top, grab the rock, or just walk up the beach */
    if (jumpHit && p.y > WATER - 1.45) {
      const w = wallAhead(G);
      if (w && G.noGrab <= 0 && G.stamina > 0.05) { G.state = 'climb'; v.x = v.y = v.z = 0; p.y += 0.25; return; }
      v.y = 6.4; G.state = 'air'; p.y = WATER - 0.95; G.events.push('splash');
    } else if (c.ground && p.y > WATER - 1.3 && !dive) G.state = 'walk';
    else if (p.y > WATER - 0.9) G.state = 'air';
    return;
  }

  /* on foot */
  if (G.state === 'walk') G.coyote = 0.14; else G.coyote = (G.coyote || 0) - dt;
  const grounded = G.state === 'walk', wading = p.y < WATER - 0.25;
  if (jumpHit && !grounded) G.brace = G.t;
  /* GROUND POUND: crouch in mid air and you slam down fists first. It never saves you from a long fall */
  if (grounded || wading) G.pound = false;
  else if (inp.crouch && !G.crouched && !G.pound && v.y < 4 && !G.hurt && cast(p.x, p.y, p.z, 0, -1, 0, 1.1) < 0) { G.pound = true; G.poundY = p.y; G.poundV = Math.min(0, v.y); v.y = Math.min(v.y, -13); v.x *= 0.25; v.z *= 0.25; G.events.push('pound'); }
  if (!grounded && inp.jump && v.y < -5 && G.noGrab <= 0 && !G.hurt && G.stamina > 0.05) { const t = nearRope(G); if (t) { G.state = 'rope'; G.rope.at = G.near; G.rope.len = t; G.rope.dx = 0; G.rope.dy = -1; G.rope.dz = 0; G.rope.vx = G.rope.vz = 0; v.y = 0; G.events.push('grab'); return; } }
  /* crouch, or slide on your bottom if you were running */
  if (inp.crouch && !G.crouched && grounded && Math.hypot(v.x, v.z) > 6.2) { G.slide = 0.3; const l = Math.hypot(v.x, v.z); v.x *= 10.5 / l; v.z *= 10.5 / l; G.events.push('slide'); }
  G.crouched = !!inp.crouch;
  G.slide = grounded && inp.crouch && G.slide > 0 && Math.hypot(v.x, v.z) > 3 ? 0.3 : 0;
  if (G.slide) { const drop = (G.slideY === undefined ? p.y : G.slideY) - p.y, l = Math.hypot(v.x, v.z); if (drop > 0 && drop < 0.2) { const k = Math.min(13, l + drop * 6) / l; if (k > 1) { v.x *= k; v.z *= k; } } }
  G.slideY = p.y;
  const speed = (inp.crouch ? 1.9 : inp.run ? 8.6 : 5.2) * (wading ? 0.6 : 1) * load * (G.lamps === 1 && !G.hurt ? 0.75 : 1);
  const accel = G.slide > 0 ? 1.1 : grounded ? (way && way.slickAt(p.x, p.y, p.z) ? 2.6 : 14) : 4,          /* ice: hard to start, harder to stop */
     ease = 1 - Math.exp(-accel * dt);
  if (moving || grounded) { v.x += (wx * speed - v.x) * ease; v.z += (wz * speed - v.z) * ease; }
  if (moving) turnTo(Math.atan2(-wx, -wz));
  if (grounded) G.stamina = Math.min(1, G.stamina + dt * 0.3);          /* running is free: only climbing, swimming fast and ropes tire you */
  G.breath = Math.min(1, G.breath + dt);
  if (jumpHit && (grounded || (G.coyote > 0 && v.y <= 0))) { G.coyote = 0; v.y = 7.4 * (0.6 + 0.4 * load); G.state = 'air'; G.slide = 0; G.events.push('jump'); }
  else if ((jumpHit || (inp.jump && G.state === 'air' && v.y < 2)) && G.noGrab <= 0 && G.stamina > 0.05) { if (wallAhead(G) && (tallAhead(G) || v.y < -5)) { G.state = 'climb'; G.pull = Math.floor(G.pull || 0) + 0.02; G.lostT = 0; v.x = v.y = v.z = 0; G.events.push('grab'); return; } }          /* (falling past a ledge, you catch whatever there is) */
  v.y = Math.max(way ? -40 : -18, v.y - 19 * dt);
  bounce(G);
  const fallSpeed = v.y, ox = p.x, oz = p.z;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
  const c = collide(G);
  if (way && G.state !== 'walk' && v.y < -40) v.y = -40;
  /* standing still you stay put: a rounded floor no longer creeps you to its edge and over */
  if (grounded && !moving && c.ground && Math.hypot(v.x, v.z) < 0.3 && !(way && way.slickAt(p.x, p.y, p.z))) { p.x = ox; p.z = oz; v.x = v.z = 0; }
  /* JAMMED: pushing into a corner used to shove you to and fro, running on the spot. If you cannot get a hand's width
     away in a fifth of a second you simply stand there, until you push another way or jump */
  if (c.ground) G.base = p.y;
  if (grounded && moving && !inp.crouch && (c.wall || Math.hypot(p.x - ox, p.z - oz) < speed * dt * 0.6)) {          /* walking into something */ const l = Math.hypot(wx, wz) || 1; if (stepUp(G, wx / l, wz / l, dt)) { G.state = 'walk'; v.y = -1.5; G.stride += dt * 9; G.jam = null; return; } }
  if (moving && !inp.jump && v.y <= 0 && (grounded || G.state === 'walk' || G.coyote > 0)) {
    const l = Math.hypot(wx, wz) || 1, ux = wx / l, uz = wz / l; let j = G.jam;
    if (!j || Math.hypot(p.x - j.x, p.z - j.z) > 0.12 || Math.abs(p.y - j.y) > 0.3 || ux * j.ux + uz * j.uz < 0.94 || G.t - j.seen > 0.1) j = G.jam = { x: p.x, y: p.y, z: p.z, ux, uz, t: G.t, seen: G.t };
    j.seen = G.t;
    if (G.t - j.t > 0.2 && (c.ground || c.wall)) { p.x = j.x; p.y = j.y; p.z = j.z; v.x = v.z = 0; v.y = -1.5; G.state = 'walk'; return; }
  }
  if (c.ground && v.y <= 0.5) {
    /* press jump just before you land and your round bottom takes it: you bounce, and it hurts far less */
    const slammed = G.pound; if (G.pound) { G.pound = false; G.events.push('slam'); }
    const natural = slammed ? -Math.sqrt(G.poundV * G.poundV + 38 * Math.max(0, G.poundY - p.y)) : fallSpeed, felt = G.sprung !== undefined && p.y > G.sprung - 2 ? 0 : Math.max(fallSpeed, natural);
    const braced = !grounded && G.t - (G.brace || -9) < 0.3, hit = -felt * (braced ? 0.68 : 1); G.sprung = undefined;
    if (braced && fallSpeed < -9) { G.brace = -9; G.events.push('boing'); }
    if (way && !grounded && hit > 34) { G.events.push('splat'); die(G); return; }          /* nobody gets up from that */
    if (way && !grounded && hit > 26) { knock(G, hit > 30 ? 2 : 1); G.events.push('splat'); G.state = G.hurt ? 'walk' : 'down'; G.downT = 2; v.x *= 0.5; v.z *= 0.5; v.y = -1.5; if (braced && !G.hurt) { G.state = 'air'; v.y = 4.5; } return; }
    if (braced && fallSpeed < -9) { G.state = 'air'; v.y = Math.min(6, -fallSpeed * 0.3); return; }
    if (!grounded && felt < -12.5) { G.state = 'down'; G.downT = 1.6; G.events.push('land'); G.events.push('tumble'); if (felt < -15) v.y = Math.min(5, -felt * 0.22); }          /* (a floppy bounce) */
    else { if (!grounded && fallSpeed < -9) G.events.push('land'); G.state = 'walk';
      if (!grounded && fallSpeed >= -9 && G.t - (G.brace || -9) < 0.12) { G.brace = -9; G.state = 'air'; v.y = 7.4 * (0.6 + 0.4 * load); G.events.push('jump'); return; } }
    v.y = -1.5;
  } else if (G.state === 'walk') {
    /* small dips are walked down, not fallen off */
    const s = probe(p.x, p.y + R - 0.3, p.z);
    if (s.d < R && s.ny > 0.55 && v.y <= 0) { const drop = R - (s.d + 0.3); if (drop < 0) p.y += Math.max(drop, -8 * dt); v.y = -1.5; G.off = 0; }
    else { G.off = (G.off || 0) + dt; if (G.off > 0.1) G.state = 'air'; else v.y = -1.5; }
  }
  if (c.ground) G.off = 0;
  if (G.state === 'walk') G.stride += Math.hypot(p.x - ox, p.z - oz) * 2.6;
}
/* some chambers have a shark in their lake: it moves in when you arrive */
function lair(G, r) {
  if (!r.shark) { G.lair = null; return; }
  if (G.lair && G.lair.i === r.i) return;
  G.lair = { i: r.i, x: r.lake[0], z: r.lake[1], level: r.L };
  Object.assign(G.shark, { x: r.lake[0], y: r.L - 4, z: r.lake[1], a: 0, mode: 'circle', anger: 0, timer: 3 });
}
/* the shark: circles the deep water. Splashing about brings it over; swim gently and it leaves you be */
function shark(G, dt) {
  const s = G.shark, home = G.lair || { x: 14, z: 0, level: 0 };
  /* everyone in the water, you and your friends: it goes for whoever splashes most */
  const all = [{ id: null, x: G.p.x, y: G.p.y, z: G.p.z, in: G.state === 'swim', splash: G.state === 'swim' ? Math.hypot(G.v.x, G.v.z) : 0 }].concat(G.others || []);
  let prey = s.mode === 'hunt' ? all.find(o => o.id === s.prey && o.in) : null;
  if (!prey) prey = all.reduce((a, b) => ((b.in ? b.splash + 1 : 0) > (a.in ? a.splash + 1 : 0) ? b : a));
  s.prey = prey.id;
  const p = prey, inWater = prey.in, splash = inWater ? prey.splash : 0;
  s.anger = clamp(s.anger + (splash > 3.4 ? dt * 0.7 : inWater && splash > 1.2 ? dt * 0.08 : -dt * 0.45), 0, 1);
  s.timer -= dt;
  if (s.mode === 'circle' && inWater && s.anger > 0.75 && s.timer <= 0) { s.mode = 'hunt'; G.events.push('hunt'); }
  if (s.mode === 'hunt' && (!inWater || s.anger < 0.2)) s.mode = 'circle';
  let tx, ty, tz, speed;
  if (s.mode === 'hunt') { tx = p.x; ty = Math.min(p.y + 0.5, home.level - 1.2); tz = p.z; speed = 5.1; }
  else if (s.mode === 'leave') { tx = home.x + 9; ty = home.level - 6; tz = home.z - 6; speed = 5; if (s.timer <= 0) s.mode = 'circle'; }
  else { s.a += dt * 0.27; tx = home.x + Math.cos(s.a) * 8; ty = home.level - 3.4 + Math.sin(s.a * 1.7) * 1.3; tz = home.z + Math.sin(s.a) * 8; speed = 3; }
  const want = Math.atan2(-(tx - s.x), -(tz - s.z)), turn = Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading));
  const agile = s.mode === 'hunt' ? 2.8 : 1.9; s.heading += clamp(turn, -agile * dt, agile * dt);
  const nx = s.x - Math.sin(s.heading) * speed * dt, nz = s.z - Math.cos(s.heading) * speed * dt;
  s.y += clamp(ty - s.y, -2 * dt, 2 * dt);
  const hit = probe(nx, s.y, nz);
  s.x = nx; s.z = nz;
  if (hit.d < 1.1) { s.x += hit.nx * (1.1 - hit.d); s.y += hit.ny * (1.1 - hit.d); s.z += hit.nz * (1.1 - hit.d); }
  s.y = Math.min(s.y, home.level - 0.8);
  s.x = clamp(s.x, home.x - 14, home.x + 14); s.z = clamp(s.z, home.z - 17, home.z + 17);
  if (s.mode === 'hunt' && Math.hypot(s.x - p.x, s.y - (p.y + 0.6), s.z - p.z) < 1.5) {
    s.mode = 'leave'; s.timer = 6; s.anger = 0;
    if (prey.id !== null) { s.mode = 'leave'; G.events.push('bite:' + prey.id); return; }
    die(G);
  }
}

/* switch caves: a built descent, or nothing for the sandbox */
function world(w) { way = w || null; return way; }
const Deep = { standAt, campSpot, springs, knock, mend, boxedIn, wayOut, BLEED, heal, hurt, sea: (x, y, z) => (way ? way.water(x, y, z) : 0), world, get way() { return way; }, vines, SOLIDS, solid, unstick, ROOMS, TUNNELS, sdf, probe, cast, floorY, noise, hash, create, step, ropePoint, nearRope, WATER, BOUNDS, SKY, ROPE, LUMPS, SHELVES, clamp, mix, smooth };
if (typeof module !== 'undefined' && module.exports) module.exports = Deep; else root.Deep = Deep;
})(this);
