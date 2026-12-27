/* Banana Scramble: 100 chimps race up one giant peak for one banana. Rules and computer chimps, no screen.
   Uses the movement core (Arena). Your own chimp is moved by the core; the computer ones follow the way up. */
(function (root) {
'use strict';
const A = typeof module !== 'undefined' ? require('./core.js') : root.Arena;
const COUNT = 100, LIMIT = 720, G = 34, PUSH = 15, REACH = 4;
let KEEN = 0.045, ROCKS = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NAMES = ['Mikey', 'Sofia', 'JJ', 'Ava', 'Leo', 'Coco', 'Biscuit', 'Noodle', 'Pickle', 'Tank', 'Peanut', 'Mango', 'Ziggy', 'Bongo', 'Waffle', 'Nacho', 'Pepper', 'Gizmo', 'Scooter', 'Jelly', 'Rocket', 'Pudding', 'Taco', 'Muffin', 'Bubbles'];

function create(L, you, seed) {
  const R = A.rng((seed || 1) + 991), M = { L, R, t: -4, chimps: [], rocks: [], nextRock: 14, events: [], winner: -1, over: false, leader: 0 };
  for (let i = 0; i < COUNT; i++) {
    /* a crowd behind the first ledge */
    const a = L.start - (i ? 0.08 + R() * 1.1 : 0.14), q = i ? 68 + R() * 30 : 66, x = Math.cos(a) * q, z = Math.sin(a) * q, pos = [x, A.height(L, x, z), z];
    const p = i ? A.newPlayer(pos) : you; if (!i) { you.pos = pos; you.vel = [0, 0, 0]; }
    p.face = Math.atan2(-(L.route[0].x - x), -(L.route[0].z - z));
    M.chimps.push({ i, p, name: i ? NAMES[(i - 1) % NAMES.length] + (i > NAMES.length ? ' ' + (1 + Math.floor((i - 1) / NAMES.length)) : '') : 'YOU',
      cool: i ? 6 + R() * 10 : 0, safe: 0, speed: 7 + R() * 3, climb: 2.05 + R() * 0.95, at: -1, seg: null, wait: R() * 1.6, high: pos[1], from: pos[1] });
  }
  return M;
}
const say = (M, k, more) => M.events.push(Object.assign({ k }, more || {}));

/* sent flying: off the ledge and out into the air */
function knock(M, c, dx, dz, power, out, up) {
  const p = c.p, d = Math.hypot(p.pos[0], p.pos[2]) || 1, ox = p.pos[0] / d, oz = p.pos[2] / d, high = p.pos[1] > 3 ? out : 0;
  const inward = high ? Math.min(0, dx * ox + dz * oz) : 0;          /* high up you are never shoved back into the rock: always out into the air */
  p.vel = [(dx - ox * inward) * power + ox * high, up, (dz - oz * inward) * power + oz * high]; p.pos[1] += 0.15; p.grounded = false; p.coyote = 0; p.hurt = 1; p.climbing = false; p.mantle = null; p.sliding = false; p.roll = 0; p.lock = 0.5; p.noGrab = 1;
  c.safe = 6; c.seg = null; c.from = p.pos[1];
}
/* a push: everyone just in front goes flying. One every fifteen seconds */
function push(M, c, dx, dz) {
  if (c.cool > 0 || c.p.hurt > 0 || M.t < 0 || M.over) return -1;
  c.cool = PUSH; const p = c.p.pos; let hits = 0;
  say(M, 'push', { who: c.i });
  for (const o of M.chimps) {
    if (o === c || o.safe > 0) continue; const q = o.p.pos, x = q[0] - p[0], z = q[2] - p[2], d = Math.hypot(x, z);
    if (d > REACH || Math.abs(q[1] - p[1]) > 2.8 || (d > 1 && (x * dx + z * dz) / d < 0.2)) continue;
    knock(M, o, d > 0.01 ? x / d : dx, d > 0.01 ? z / d : dz, 9, 15, 9); hits++; say(M, 'bonk', { who: o.i, by: c.i });
  }
  return hits;
}

/* which ledge he is standing on, -1 for the ground */
function ledgeAt(M, p) {
  const W = M.L.route;
  for (let k = W.length - 1; k >= 0; k--) { const w = W[k]; if (Math.abs(p[1] - w.y) < 0.5 && Math.abs(p[0] - w.x) < w.half + 0.5 && Math.abs(p[2] - w.z) < w.half + 0.5) return k; }
  return -1;
}
/* where on a ledge one of them puts his feet, so they do not all stand in one spot */
function spot(M, w) { if (w.kind === 'summit') return [0, w.y, 0]; const s = w.half * 0.62; return [w.x + (M.R() * 2 - 1) * s, w.y, w.z + (M.R() * 2 - 1) * s]; }

/* plan the next stretch: a jump, or a run to the foot of a face, the climb, and over the top */
function plan(M, c) {
  const W = M.L.route, p = c.p.pos;
  if (c.at < 0) {          /* on the ground: round the foot of the rock to where the way begins */
    const have = Math.atan2(p[2], p[0]), gap = Math.atan2(Math.sin(M.L.start - 0.12 - have), Math.cos(M.L.start - 0.12 - have)), r = Math.hypot(p[0], p[2]);
    if (Math.abs(gap) > 0.09 || r > 74) { const step = clamp(gap, -0.16, 0.16), a = have + step, q = clamp(r, A.rad(0) + 4, Math.max(A.rad(0) + 6, r - 8)); c.seg = { kind: 'run', a: p.slice(), b: [Math.cos(a) * q, A.height(M.L, Math.cos(a) * q, Math.sin(a) * q), Math.sin(a) * q], t: 0 }; c.seg.dur = Math.max(0.05, Math.hypot(c.seg.b[0] - p[0], c.seg.b[2] - p[2]) / c.speed); return; }
  }
  const w = W[c.at + 1];
  if (!w) { const d = Math.hypot(p[0], p[2]); c.seg = { kind: 'hop', a: p.slice(), b: [0, A.TOP, 0], t: 0, dur: Math.max(0.2, d / c.speed), up: 0.8, land: c.at }; return; }          /* up there: straight for the banana */
  const b = spot(M, w), a = p.slice(), rise = b[1] - a[1];
  if (rise > 2.4) {          /* a face: the foot of it is on the side he comes from */
    const dx = a[0] - w.x, dz = a[2] - w.z, onX = Math.abs(dx) > Math.abs(dz), n = onX ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1], e = w.half + 0.5;
    const foot = [onX ? w.x + n[0] * e : w.x + clamp(dx, -w.half * 0.8, w.half * 0.8), a[1], onX ? w.z + clamp(dz, -w.half * 0.8, w.half * 0.8) : w.z + n[1] * e];
    const over = [foot[0] - n[0] * 1.5, w.y, foot[2] - n[1] * 1.5];
    c.seg = { kind: 'hop', a, b: foot, t: 0, dur: Math.max(0.3, Math.hypot(foot[0] - a[0], foot[2] - a[2]) / c.speed), up: 1.2, next: { kind: 'climb', a: foot, b: [foot[0], w.y - 1.2, foot[2]], n, top: w.y, t: 0, dur: Math.max(0.2, (rise - 1.2) / c.climb), next: { kind: 'over', a: [foot[0], w.y - 1.2, foot[2]], b: over, t: 0, dur: 0.34, land: c.at + 1 } } };
  } else c.seg = { kind: 'hop', a, b, t: 0, dur: Math.max(0.35, Math.hypot(b[0] - a[0], b[2] - a[2]) / c.speed), up: 1.5, land: c.at + 1 };
}

/* a computer chimp in the air after a push or a slip: falls like you do, onto whatever is under him */
function tumble(M, c, dt) {
  const p = c.p, v = p.vel, L = M.L;
  p.hurt = Math.max(0, p.hurt - dt); v[1] = Math.max(-48, v[1] - G * dt);
  const was = p.pos[1]; p.pos[0] += v[0] * dt; p.pos[1] += v[1] * dt; p.pos[2] += v[2] * dt; p.airT += dt;
  const k = Math.exp(-0.25 * dt); v[0] *= k; v[2] *= k;
  const lim = A.HALF - 2; p.pos[0] = clamp(p.pos[0], -lim, lim); p.pos[2] = clamp(p.pos[2], -lim, lim);
  if (p.pos[1] < A.TOP - 0.4) { const d = Math.hypot(p.pos[0], p.pos[2]), min = A.rad(p.pos[1]) + 0.5; if (d < min) { const s = min / (d || 1); p.pos[0] *= s; p.pos[2] *= s; } }
  if (v[1] > 0) return;
  let f = A.height(L, p.pos[0], p.pos[2]), on = -1;
  const W = L.route;
  for (let i = 0; i < W.length; i++) { const w = W[i]; if (w.y > f && w.y <= was + 0.05 && w.y >= p.pos[1] - 0.05 && Math.abs(p.pos[0] - w.x) < w.half + 0.3 && Math.abs(p.pos[2] - w.z) < w.half + 0.3) { f = w.y; on = i; } }
  if (p.pos[1] <= f) { p.pos[1] = f; v[0] = v[1] = v[2] = 0; p.grounded = true; p.airT = 0; c.at = on; c.wait = 0.7 + M.R() * 0.8; fallen(M, c); }
}
function fallen(M, c) { const d = c.from - c.p.pos[1]; if (d > 25) say(M, 'fell', { who: c.i, metres: Math.round(d) }); c.from = c.p.pos[1]; }

function move(M, c, dt) {
  const p = c.p;
  if (!p.grounded && !c.seg) return tumble(M, c, dt);
  if (M.t < 0) return;
  if (!c.seg) { c.wait -= dt; if (c.wait > 0) { p.vel = [0, 0, 0]; return; } plan(M, c); if (!c.seg) return; }
  const s = c.seg; s.t += dt; const k = Math.min(1, s.t / s.dur), was = p.pos.slice();
  p.climbing = s.kind === 'climb';
  if (s.kind === 'climb') { p.wall = { n: s.n, top: s.top }; p.face = Math.atan2(s.n[0], s.n[1]); p.pull = (p.pull || 0) + dt * 2.3; p.pos = [s.a[0], s.a[1] + (s.b[1] - s.a[1]) * k, s.a[2]]; p.grounded = false; p.grip = 100; }
  else {
    const arc = s.kind === 'run' ? 0 : s.kind === 'over' ? 0.5 : s.up, jumping = s.kind === 'hop' && k > 0.2;
    const j = s.kind === 'hop' ? clamp((k - 0.2) / 0.8, 0, 1) : k;          /* a step along the ledge, then spring */
    const y = s.kind === 'run' ? A.height(M.L, s.a[0] + (s.b[0] - s.a[0]) * k, s.a[2] + (s.b[2] - s.a[2]) * k) : s.a[1] + (s.b[1] - s.a[1]) * j + Math.sin(j * Math.PI) * arc;
    p.pos = [s.a[0] + (s.b[0] - s.a[0]) * k, y, s.a[2] + (s.b[2] - s.a[2]) * k];
    p.grounded = !jumping; p.airT = jumping ? p.airT + dt : 0;
  }
  p.vel = [(p.pos[0] - was[0]) / dt, (p.pos[1] - was[1]) / dt, (p.pos[2] - was[2]) / dt];
  if (!p.climbing) { const v = Math.hypot(p.vel[0], p.vel[2]); if (v > 0.5) { p.face = Math.atan2(-p.vel[0], -p.vel[2]); p.stride += v * dt * 1.15; } }
  if (k < 1) return;
  if (s.next) { c.seg = s.next; return; }
  c.seg = null; p.grounded = true; p.climbing = false; p.airT = 0;
  if (s.land !== undefined) {
    c.at = s.land; c.from = p.pos[1];
    c.wait = M.R() < 0.12 ? 0.4 + M.R() * 1.2 : 0.02 + M.R() * 0.2;          /* some stop to size up the next one */
    if (s.land > 3 && s.land < M.L.route.length - 1 && M.R() < 0.0015) { const d = Math.hypot(p.pos[0], p.pos[2]) || 1; p.vel = [p.pos[0] / d * 7, 5, p.pos[2] / d * 7]; p.pos[1] += 0.1; p.grounded = false; p.hurt = 0.6; say(M, 'slip', { who: c.i }); }
  }
}

/* rocks breaking off the peak above somebody: a red mark shows where */
function rocks(M, dt) {
  M.nextRock -= dt;
  if (M.nextRock <= 0 && M.t > 0) {
    M.nextRock = ROCKS * (0.7 + M.R() * 0.6);
    const up = M.chimps.filter(c => c.p.pos[1] > 20 && c.p.grounded);
    if (up.length) { const c = M.R() < 0.2 && M.chimps[0].p.pos[1] > 20 ? M.chimps[0] : up[M.R() * up.length | 0], q = c.p.pos; M.rocks.push({ x: q[0], z: q[2], ground: q[1], y: q[1] + 46, t: 0 }); say(M, 'rock', { at: q.slice() }); }
  }
  for (let i = M.rocks.length - 1; i >= 0; i--) {
    const b = M.rocks[i]; b.t += dt; if (b.t > 1) b.y -= 42 * dt;
    for (const c of M.chimps) if (c.safe <= 0 && Math.abs(c.p.pos[0] - b.x) < 1.9 && Math.abs(c.p.pos[2] - b.z) < 1.9 && Math.abs(c.p.pos[1] + 1 - b.y) < 1.8) { const d = Math.hypot(c.p.pos[0] - b.x, c.p.pos[2] - b.z) || 1; knock(M, c, (c.p.pos[0] - b.x) / d, (c.p.pos[2] - b.z) / d, 7, 11, 6); say(M, 'bonk', { who: c.i, by: -1 }); }
    if (b.y < b.ground - 14) M.rocks.splice(i, 1);
  }
}

function win(M, i) { M.winner = i; M.over = true; say(M, 'win', { who: i }); }
/* one step. Your own chimp has already been moved by the movement core */
function step(M, dt) {
  if (M.over) return;
  const before = M.t; M.t += dt; if (before < 0 && M.t >= 0) say(M, 'go');
  const me = M.chimps[0];
  if (me.p.grounded) { me.at = ledgeAt(M, me.p.pos); fallen(M, me); } else me.from = Math.max(me.from, me.p.pos[1]);
  for (const c of M.chimps) {
    c.cool = Math.max(0, c.cool - dt); c.safe = Math.max(0, c.safe - dt);
    if (c.i) move(M, c, dt);
    c.high = Math.max(c.high, c.p.pos[1]);
  }
  /* now and then one shoves whoever is beside him */
  if (M.t > 12) for (let n = 0; n < 1; n++) {
    const c = M.chimps[1 + (M.R() * (COUNT - 1) | 0)]; if (c.cool > 0 || c.p.hurt > 0 || !c.p.grounded) continue;
    const q = c.p.pos, o = M.chimps.find(o => o !== c && o.safe <= 0 && Math.abs(o.p.pos[1] - q[1]) < 2 && Math.hypot(o.p.pos[0] - q[0], o.p.pos[2] - q[2]) < REACH - 0.6);
    if (o && M.R() < KEEN) { const d = Math.hypot(o.p.pos[0] - q[0], o.p.pos[2] - q[2]) || 1; push(M, c, (o.p.pos[0] - q[0]) / d, (o.p.pos[2] - q[2]) / d); }
  }
  rocks(M, dt);
  let top = 0, most = -1e9; for (const c of M.chimps) { const h = c.p.pos[1]; if (h > most) { most = h; top = c.i; } } M.leader = top;
  /* first hands on the banana */
  for (const c of M.chimps) { const q = c.p.pos; if (q[1] > A.TOP - 0.3 && q[1] < A.TOP + 3 && Math.hypot(q[0], q[2]) < 2.4) return win(M, c.i); }
  if (M.t >= LIMIT) win(M, top);
}

const API = { tune: (k, r) => { KEEN = k; ROCKS = r; }, create, step, push, knock, ledgeAt, COUNT, LIMIT, PUSH, REACH };
if (typeof module !== 'undefined') module.exports = API; else root.Scramble = API;
})(typeof window !== 'undefined' ? window : globalThis);
