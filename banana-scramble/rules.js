/* Banana Scramble: 100 chimps race up one giant peak for one banana. Rules and computer chimps, no screen.
   Uses the movement core (Arena). Your own chimp is moved by the core; the computer ones follow the way up. */
(function (root) {
'use strict';
const A = typeof module !== 'undefined' ? require('./core.js') : root.Arena;
const COUNT = 100, LIMIT = 720, G = 34, PUSH = 15, REACH = 4.2;
let KEEN = 0.4, ROCKS = 6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* what you can find. n: how many goes it has */
const ITEMS = { bat: { name: 'BIG CLUB', n: 3 }, coconut: { name: 'COCONUT CANNON', n: 4 }, bomb: { name: 'BOMB', n: 1 }, peel: { name: 'BANANA PEELS', n: 3 }, spring: { name: 'SUPER SPRING', n: 1 }, shield: { name: 'SHIELD', n: 1 }, rope: { name: 'ROPE SHOT', n: 1 }, balloon: { name: 'BALLOON', n: 1 }, juice: { name: 'ZOOM JUICE', n: 1 }, horn: { name: 'AIR HORN', n: 1 }, rocket: { name: 'ROCKET', n: 1 }, glider: { name: 'GLIDER', n: 1 }, medkit: { name: 'MEDKIT', n: 1 } };
const KINDS = Object.keys(ITEMS);
const NAMES = ['Mikey', 'Sofia', 'JJ', 'Ava', 'Leo', 'Coco', 'Biscuit', 'Noodle', 'Pickle', 'Tank', 'Peanut', 'Mango', 'Ziggy', 'Bongo', 'Waffle', 'Nacho', 'Pepper', 'Gizmo', 'Scooter', 'Jelly', 'Rocket', 'Pudding', 'Taco', 'Muffin', 'Bubbles'];

/* how hard: how quick the computer chimps are, and how ready to shove */
const LEVELS = [[0.84, 0.65], [1, 1], [1.13, 1.45]];
function create(L, you, seed, level) {
  const [pace, keen] = LEVELS[level === undefined ? 1 : level] || LEVELS[1];
  const R = A.rng((seed || 1) + 991), M = { L, R, keen, wind: { t: 9, x: 0, z: 0, blow: 0 }, erupting: [], t: -4, chimps: [], rocks: [], items: [], shots: [], peels: [], nextUse: 0, nextRock: 14, events: [], winner: -1, over: false, leader: 0 };
  for (let i = 0; i < COUNT; i++) {
    /* a crowd behind the first ledge */
    const a = i ? (i - 1) / (COUNT - 1) * 6.283 + R() * 0.05 : 0, q = A.wallAt(L.tiers[1], a) + (i ? 14 + R() * 26 : 22), x = Math.cos(a) * q, z = Math.sin(a) * q, pos = [x, A.height(L, x, z), z];
    const p = i ? A.newPlayer(pos) : you; if (!i) { you.pos = pos; you.vel = [0, 0, 0]; }
    p.face = Math.atan2(x, z);
    M.chimps.push({ i, p, name: i ? NAMES[(i - 1) % NAMES.length] + (i > NAMES.length ? ' ' + (1 + Math.floor((i - 1) / NAMES.length)) : '') : 'YOU',
      cool: i ? 6 + R() * 10 : 0, safe: 0, shield: 0, glider: 0, balloon: 0, juice: 0, camps: {}, item: null, used: 0, turn: i % 2 ? 1 : -1, speed: (4 + R() * 2) * pace, climb: (0.8 + R() * 0.45) * pace, at: 0, seg: null, wait: R() * R() * 14,          /* a few tear off at once, most straggle after: no one great pile */
      high: pos[1], from: pos[1] });
  }
  /* what is in the chests */
  for (const q of L.chests) M.items.push({ x: q.x, y: q.y, z: q.z, type: KINDS[R() * KINDS.length | 0], back: 0 });
  return M;
}
const say = (M, k, more) => M.events.push(Object.assign({ k }, more || {}));

/* sent flying: off the ledge and out into the air */
function knock(M, c, dx, dz, power, out, up) {
  if (c.remote) { const q = c.p.pos, d = Math.hypot(q[0], q[2]) || 1, high = q[1] > 3 ? out : 0; c.safe = 6; c.p.hurt = 1; say(M, 'hit', { who: c.i, v: [dx * power + q[0] / d * high, up, dz * power + q[2] / d * high] }); return; }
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
    knock(M, o, d > 0.01 ? x / d : dx, d > 0.01 ? z / d : dz, 4, 6, 9); hits++;          /* over the edge: sometimes a rock below catches them, sometimes not */ say(M, 'bonk', { who: o.i, by: c.i });
  }
  return hits;
}

/* using what you carry, towards d (a unit vector) */
function use(M, c, d) {
  const it = c.item; if (!it || c.used > 0 || c.p.hurt > 0 || M.t < 0 || M.over) return false;
  const p = c.p, q = p.pos, flat = Math.hypot(d[0], d[2]) || 1, dx = d[0] / flat, dz = d[2] / flat;
  c.used = 0.7;
  if (it.type === 'bat') { for (const o of M.chimps) { if (o === c || o.safe > 0) continue; const x = o.p.pos[0] - q[0], z = o.p.pos[2] - q[2], r = Math.hypot(x, z); if (r > 5 || Math.abs(o.p.pos[1] - q[1]) > 3 || (r > 1 && (x * dx + z * dz) / r < 0.1)) continue; knock(M, o, r > 0.01 ? x / r : dx, r > 0.01 ? z / r : dz, 15, 18, 12); say(M, 'bonk', { who: o.i, by: c.i }); } }
  else if (it.type === 'coconut') M.shots.push({ kind: 'coconut', by: c.i, x: q[0] + dx, y: q[1] + 1.2, z: q[2] + dz, vx: d[0] * 34, vy: d[1] * 34 + 2, vz: d[2] * 34, t: 0 });
  else if (it.type === 'bomb') M.shots.push({ kind: 'bomb', by: c.i, x: q[0] + dx, y: q[1] + 1.6, z: q[2] + dz, vx: d[0] * 17, vy: d[1] * 17 + 7, vz: d[2] * 17, t: 0 });
  else if (it.type === 'peel') M.peels.push({ by: c.i, x: q[0] - dx * 1.8, y: q[1], z: q[2] - dz * 1.8, t: 0 });
  else if (it.type === 'spring') { if (!p.grounded) return false; c.seg = null; p.vel = [dx * 6, 26, dz * 6]; p.pos[1] += 0.15; p.grounded = false; p.coyote = 0; c.from = p.pos[1]; if (c.i) p.hurt = 0.05; }
  else if (it.type === 'horn') {          /* HONK: everyone close by jumps out of their skin, whichever way they face */
    say(M, 'horn', { at: q.slice(), by: c.i });
    for (const o of M.chimps) { if (o === c || o.safe > 0) continue; const x = o.p.pos[0] - q[0], z = o.p.pos[2] - q[2], r = Math.hypot(x, z); if (r > 11 || Math.abs(o.p.pos[1] - q[1]) > 7) continue; knock(M, o, r > 0.01 ? x / r : 1, r > 0.01 ? z / r : 0, 4, 4, 7); say(M, 'bonk', { who: o.i, by: c.i }); }
  }
  else if (it.type === 'rope' || it.type === 'rocket') {          /* a line up to three rocks further on, or a rocket up six */
    if (!p.grounded) return false;
    const T = M.L.tiers, k = Math.min(T.length - 1, shelfAt(M, q) + (it.type === 'rocket' ? 3 : 1)); if (T[k].y <= q[1] + 1) return false;
    const a = Math.atan2(q[2], q[0]), r = k === T.length - 1 ? 6 : A.wallAt(T[k], a) - 1.6, w = { x: Math.cos(a) * r, y: T[k].y, z: Math.sin(a) * r }, len = Math.hypot(w.x - q[0], w.y - q[1], w.z - q[2]) || 1;
    if (c.i) c.seg = { kind: 'hop', a: q.slice(), b: [w.x, w.y, w.z], t: 0, dur: len / 20, up: 3 };
    else p.zip = { a: [q[0], q[1] + 1.9, q[2]], b: [w.x, w.y + 3, w.z], t: 0, len, soft: true, arc: it.type === 'rocket' ? 8 : 4, pace: it.type === 'rocket' ? 30 : 24 };          /* sets you down, not off the far side */
    c.from = q[1]; if (it.type === 'rocket') say(M, 'rocket', { by: c.i }); else say(M, 'rope', { from: q.slice(), to: [w.x, w.y, w.z] });
  }
  else if (it.type === 'glider') c.glider = 30;          /* jump off anything and soar */
  else if (it.type === 'medkit') { p.gripMax = 100; p.grip = 100; c.safe = Math.max(c.safe, 3); }
  else if (it.type === 'balloon') c.balloon = 14;          /* you drift down, however far the drop */
  else if (it.type === 'juice') { c.juice = 10; p.grip = 100; p.boost = 1.35; p.boostT = 10; p.climbMul = 1.5; p.climbT = 10; }
  else { c.safe = c.shield = 12; }
  say(M, 'use', { who: c.i, type: it.type });
  if (--it.n <= 0) c.item = null;
  return true;
}
/* who is near enough, and roughly ahead, to be worth aiming at */
function target(M, c, d, range, keen) {
  const q = c.p.pos; let best = null, bd = range;
  for (const o of M.chimps) { if (o === c || o.safe > 0) continue; const x = o.p.pos[0] - q[0], y = o.p.pos[1] - q[1], z = o.p.pos[2] - q[2], r = Math.hypot(x, y, z); if (r < bd && r > 0.5 && (x * d[0] + y * d[1] + z * d[2]) / r > keen) { bd = r; best = [x / r, y / r, z / r]; } }
  return best;
}
function boom(M, s) {
  say(M, 'boom', { at: [s.x, s.y, s.z], by: s.by });
  for (const o of M.chimps) { if (o.safe > 0) continue; const x = o.p.pos[0] - s.x, y = o.p.pos[1] + 1 - s.y, z = o.p.pos[2] - s.z; if (Math.hypot(x, y, z) > 6.5) continue; const r = Math.hypot(x, z) || 1; knock(M, o, x / r, z / r, 13, 17, 13); say(M, 'bonk', { who: o.i, by: s.by }); }
}
function things(M, dt) {
  for (const it of M.items) {
    if (it.back > 0) { it.back -= dt; continue; }
    for (const c of M.chimps) { if (c.item || c.p.hurt > 0) continue; const q = c.p.pos; if (Math.abs(q[0] - it.x) < 1.8 && Math.abs(q[2] - it.z) < 1.8 && Math.abs(q[1] - it.y) < 2) { c.item = { type: it.type, n: ITEMS[it.type].n }; c.used = 0.6 + M.R() * 2; it.back = 25; say(M, 'got', { who: c.i, type: it.type }); break; } }
  }
  for (let i = M.shots.length - 1; i >= 0; i--) {
    const s = M.shots[i]; s.t += dt; s.vy -= (s.kind === 'bomb' ? 24 : 7) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    const d = Math.hypot(s.x, s.z), wall = (!s.soft || s.t > 0.5) && d < M.L.spire.rad(Math.max(0, s.y), Math.atan2(s.z, s.x)), floor = s.y < A.height(M.L, s.x, s.z) || M.L.boxes.some(b => s.x > b.x0 && s.x < b.x1 && s.z > b.z0 && s.z < b.z1 && s.y > b.y0 && s.y < b.y1);
    const hit = M.chimps.find(o => o.i !== s.by && o.safe <= 0 && Math.abs(o.p.pos[0] - s.x) < 1.3 && Math.abs(o.p.pos[2] - s.z) < 1.3 && Math.abs(o.p.pos[1] + 1 - s.y) < 1.5);
    if (s.kind === 'bomb') { if (hit || s.t > 1.5 || wall || floor) { boom(M, s); M.shots.splice(i, 1); } continue; }
    if (hit) { const v = Math.hypot(s.vx, s.vz) || 1; knock(M, hit, s.vx / v, s.vz / v, s.soft ? 5 : 13, s.soft ? 7 : 15, s.soft ? 6 : 9); say(M, 'bonk', { who: hit.i, by: s.by }); }
    if (hit || wall || floor || s.t > 2.5) M.shots.splice(i, 1);
  }
  for (let i = M.peels.length - 1; i >= 0; i--) {
    const e = M.peels[i]; e.t += dt; if (e.t > 40) { M.peels.splice(i, 1); continue; }
    const c = M.chimps.find(o => o.i !== e.by && o.safe <= 0 && o.p.grounded && Math.abs(o.p.pos[0] - e.x) < 1.1 && Math.abs(o.p.pos[2] - e.z) < 1.1 && Math.abs(o.p.pos[1] - e.y) < 0.8);
    if (c) { const a = M.R() * 6.283; knock(M, c, Math.cos(a), Math.sin(a), 8, 10, 8); say(M, 'bonk', { who: c.i, by: e.by, peel: true }); M.peels.splice(i, 1); }
  }
  /* the computer ones use what they have when there is somebody to use it on */
  if (M.t < 8) return;
  for (let k = 0; k < 6; k++) {
    M.nextUse = M.nextUse % (COUNT - 1) + 1; const c = M.chimps[M.nextUse]; if (c.remote || !c.item || c.used > 0 || !c.p.grounded) continue;
    const type = c.item.type, fwd = [-Math.sin(c.p.face), 0, -Math.cos(c.p.face)];
    if (type === 'shield') { if (M.R() < 0.02) use(M, c, fwd); }
    else if (type === 'spring' || type === 'rope' || type === 'rocket' || type === 'juice') { if (M.R() < 0.01) use(M, c, fwd); }
    else if (type === 'horn') { if (M.chimps.some(o => o !== c && o.safe <= 0 && Math.abs(o.p.pos[1] - c.p.pos[1]) < 5 && Math.hypot(o.p.pos[0] - c.p.pos[0], o.p.pos[2] - c.p.pos[2]) < 8) && M.R() < 0.03) use(M, c, fwd); }
    else if (type === 'balloon' || type === 'glider') { if (M.R() < 0.004) use(M, c, fwd); }
    else if (type === 'medkit') { if (M.R() < 0.02) use(M, c, fwd); }
    else if (type === 'peel') { if (M.R() < 0.02) use(M, c, fwd); }
    else { const d = target(M, c, fwd, type === 'bat' ? 4.5 : 20, -1); if (d && M.R() < 0.03) use(M, c, d); }
  }
}
/* which shelf you are on: the highest cliff top at or under your feet, 0 down on the ground */
function shelfAt(M, p) { const T = M.L.tiers; for (let k = T.length - 1; k > 0; k--) if (T[k].y <= p[1] + 0.5) return k; return 0; }
function place(M, c) { c.at = shelfAt(M, c.p.pos); }
const around = (q, a, y) => [Math.cos(a) * q, y, Math.sin(a) * q];

/* straight out of the rock at that bearing, following the curve of the cliff */
function facing(tier, a, q) { const lean = (A.wallAt(tier, a + 0.02) - A.wallAt(tier, a - 0.02)) / (0.04 * q), x = Math.cos(a) + Math.sin(a) * lean, z = Math.sin(a) - Math.cos(a) * lean, m = Math.hypot(x, z) || 1; return [x / m, z / m]; }
/* plan the next stretch: along the shelf to the foot of the next cliff, up it, and over the top */
function plan(M, c) {
  const L = M.L, T = L.tiers, p = c.p.pos, k = c.at = shelfAt(M, p), n = k + 1, have = Math.atan2(p[2], p[0]), r = Math.hypot(p[0], p[2]);
  if (n >= T.length) { const d = Math.hypot(p[0], p[2]); c.seg = { kind: 'hop', a: p.slice(), b: [0, A.TOP, 0], t: 0, dur: Math.max(0.2, d / c.speed), up: 0.8 }; return; }          /* up there: straight for the banana */
  /* every fourth one sticks near you: there is always somebody to shove */
  const mine = M.chimps[0].p.pos, toward = c.i % 4 === 0 && mine[1] > 6 ? Math.atan2(Math.sin(Math.atan2(mine[2], mine[0]) - have), Math.cos(Math.atan2(mine[2], mine[0]) - have)) : 0;
  const a = have + clamp(toward, -0.45, 0.45) + (M.R() - 0.5) * (toward ? 0.12 : 0.5), wall = A.wallAt(T[n], a) + A.R - 0.02, foot = around(wall, a, T[k].y), high = T[n].y - p[1];
  const top = { kind: 'over', a: around(wall, a, T[n].y - 0.6), b: around(Math.max(2, wall - 1.9), a, T[n].y), t: 0, dur: 0.4, land: n };
  const up = { kind: 'climb', a: foot, b: around(wall, a, T[n].y - 0.6), n: facing(T[n], a, wall), top: T[n].y, t: 0, dur: Math.max(0.4, high / c.climb), next: top };
  c.seg = { kind: 'run', from: [have, r, p[1]], to: [a, wall, T[k].y], tier: n, a: p.slice(), b: foot, t: 0, dur: Math.max(0.2, Math.hypot(foot[0] - p[0], foot[2] - p[2]) / c.speed), next: up };
}

/* a computer chimp in the air after a push or a slip: falls like you do, onto whatever is under him */
function tumble(M, c, dt) {
  const p = c.p, v = p.vel, L = M.L;
  p.hurt = Math.max(0, p.hurt - dt); v[1] = Math.max(-48, v[1] - G * dt);
  const was = p.pos[1]; p.pos[0] += v[0] * dt; p.pos[1] += v[1] * dt; p.pos[2] += v[2] * dt; p.airT += dt;
  const k = Math.exp(-0.25 * dt); v[0] *= k; v[2] *= k;
  const lim = A.HALF - 2; p.pos[0] = clamp(p.pos[0], -lim, lim); p.pos[2] = clamp(p.pos[2], -lim, lim);
  { const k = A.tierOf(L, p.pos[1]); if (k) { const d = Math.hypot(p.pos[0], p.pos[2]), min = A.wallAt(L.tiers[k], Math.atan2(p.pos[2], p.pos[0])) + 0.5; if (d < min) { const s = min / (d || 1); p.pos[0] *= s; p.pos[2] *= s; } } }
  if (v[1] > 0) return;
  const f = A.floorAt(L, p.pos[0], p.pos[2], was + 0.05).y;
  if (p.pos[1] <= f) { p.pos[1] = f; v[0] = v[1] = v[2] = 0; p.grounded = true; p.airT = 0; c.at = shelfAt(M, p.pos); c.wait = 0.7 + M.R() * 0.8; fallen(M, c); }
}
function fallen(M, c) { const d = c.from - c.p.pos[1]; if (d > 25) say(M, 'fell', { who: c.i, metres: Math.round(d) }); if (d > 18 && !c.i) c.p.gripMax = Math.max(40, (c.p.gripMax || 100) - Math.min(30, d * 0.16)); c.from = c.p.pos[1]; }

function move(M, c, dt) {
  const p = c.p;
  if (c.remote) { p.hurt = Math.max(0, p.hurt - dt); return; }
  if (M.grab && M.grab.by === c.i) return;
  if (!p.grounded && !c.seg) return tumble(M, c, dt);
  if (M.t < 0) return;
  /* once you are really climbing, the race stays round you: the ones far ahead dawdle, the ones far behind hurry */
  { const me = M.chimps[0]; if (me.high > 12) { const gap = p.pos[1] - me.p.pos[1]; dt *= gap > 28 ? 0.72 : gap > 12 ? 0.9 : gap < -30 ? 3.8 : gap < -14 ? 3 : gap < -4 ? 2.2 : c.i % 4 === 0 && gap < 4 ? 1.6 : 1; } }
  if (!c.seg) { c.wait -= dt; if (c.wait > 0) { p.vel = [0, 0, 0]; return; } plan(M, c); }
  const s = c.seg; s.t += dt; const k = Math.min(1, s.t / s.dur), was = p.pos.slice();
  p.climbing = s.kind === 'climb';
  if (s.kind === 'climb') { p.wall = { n: s.n, top: s.top }; p.face = Math.atan2(s.n[0], s.n[1]); p.pull = (p.pull || 0) + dt * 2.3; p.pos = [s.a[0], s.a[1] + (s.b[1] - s.a[1]) * k, s.a[2]]; p.grounded = false; p.grip = 100; }
  else if (s.kind === 'run') {          /* round the shelf, never cutting through the cliff */
    let da = s.to[0] - s.from[0]; da = Math.atan2(Math.sin(da), Math.cos(da)); const a = s.from[0] + da * k, q = Math.max(A.wallAt(M.L.tiers[s.tier], a) + 0.55, s.from[1] + (s.to[1] - s.from[1]) * k);
    const y = c.at ? M.L.tiers[c.at].y : A.height(M.L, Math.cos(a) * q, Math.sin(a) * q), drop = Math.max(0, s.from[2] - y) * (1 - k);
    p.pos = around(q, a, y + drop + Math.abs(Math.sin(k * s.dur * 5)) * 0.5); p.grounded = true; p.airT = 0;
  } else {
    const arc = s.kind === 'over' ? 0.5 : s.up;
    p.pos = [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k + Math.sin(k * Math.PI) * arc, s.a[2] + (s.b[2] - s.a[2]) * k]; p.grounded = false; p.airT += dt;
  }
  p.vel = [(p.pos[0] - was[0]) / dt, (p.pos[1] - was[1]) / dt, (p.pos[2] - was[2]) / dt];
  if (!p.climbing) { const v = Math.hypot(p.vel[0], p.vel[2]); if (v > 0.5) { p.face = Math.atan2(-p.vel[0], -p.vel[2]); p.stride += v * dt * 1.15; } }
  if (k < 1) return;
  if (s.next) { c.seg = s.next; return; }
  c.seg = null; p.grounded = true; p.climbing = false; p.airT = 0; p.pos[1] = s.b[1];
  c.at = shelfAt(M, p.pos); c.from = p.pos[1];
  c.wait = M.R() < 0.14 ? 0.5 + M.R() * 2.5 : 0.05 + M.R() * 0.3;          /* some stop to get their breath */
  if (s.land !== undefined && s.land > 1 && s.land < M.L.tiers.length - 1 && M.R() < 0.012) { const d = Math.hypot(p.pos[0], p.pos[2]) || 1; p.vel = [p.pos[0] / d * 7, 5, p.pos[2] / d * 7]; p.pos[1] += 0.1; p.grounded = false; p.hurt = 0.6; say(M, 'slip', { who: c.i }); }
}

/* rocks breaking off the peak above somebody: a red mark shows where */
/* what the mountain itself does to you, zone by zone */
function hazards(M, dt) {
  const L = M.L, w = M.wind, Z = A.ZONES, me = M.chimps[0];
  if (M.t <= 0) return;
  /* campfires: a rest gets your breath and your push back, and there is something by the fire for you */
  for (const c of M.chimps) { if (!c.p.grounded || c.p.hurt > 0 || c.p.pos[1] < Z[0] - 12) continue; const q = c.p.pos, at = L.camps.findIndex(o => Math.abs(o.y - q[1]) < 1.5 && Math.abs(o.x - q[0]) < 4 && Math.abs(o.z - q[2]) < 4); if (at < 0 || c.camps[at]) continue; c.camps[at] = 1; c.cool = 0;
    if (!c.i || c.remote) { if (!c.remote) { c.p.gripMax = 100; c.p.grip = 100; } if (!c.item) { const type = KINDS[(at * 5 + 3) % KINDS.length]; c.item = { type, n: ITEMS[type].n }; say(M, 'got', { who: c.i, type }); } say(M, 'camp', { who: c.i }); } }
  /* red cliffs: gusts along the face, with a moment's warning */
  w.t -= dt;
  if (w.t <= 0) { if (w.blow > 0) { w.blow = 0; w.t = 7 + M.R() * 6; } else { w.blow = 1; w.t = 3; const s = M.R() < 0.5 ? -1 : 1; w.side = s; say(M, 'wind'); } }
  if (w.blow > 0 && w.t < 2.2) for (const c of M.chimps) {
    const q = c.p.pos; if (c.remote || q[1] < Z[0] || q[1] > Z[1] || c.shield > 0 || c.p.climbing || c.seg && c.i) continue;
    const d = Math.hypot(q[0], q[2]) || 1, push = (c.p.grounded ? 4.2 : 9) * dt * w.side; q[0] += -q[2] / d * push; q[2] += q[0] / d * push;
    if (c.i && c.p.grounded && c.safe <= 0 && M.R() < dt * 0.02) knock(M, c, -q[2] / d * w.side, q[0] / d * w.side, 8, 6, 5);
  }
  /* black rock: vents that cough fire every few seconds */
  for (const v of L.vents) {
    const phase = (M.t + v.at) % 7, was = v.on; v.warn = phase > 4.6 && phase < 5.8; v.on = phase >= 5.8;
    if (v.on && !was && Math.abs(me.p.pos[1] - v.y) < 25) say(M, 'vent', { at: [v.x, v.y, v.z] });
    if (v.on) for (const c of M.chimps) { const q = c.p.pos; if (c.safe > 0 || Math.abs(q[1] - v.y) > 2.2 || Math.hypot(q[0] - v.x, q[2] - v.z) > 1.5) continue; const d = Math.hypot(q[0], q[2]) || 1; knock(M, c, q[0] / d, q[2] / d, 7, 5, 15); say(M, 'bonk', { who: c.i, by: -2 }); }
  }
  /* frozen tip: your feet slide */
  L.drag = me.p.pos[1] > Z[2] ? 0.34 : 1;
  /* vines and ropes: quicker going */
  for (const c of M.chimps) {
    const p = c.p; if (c.balloon > 0) { c.balloon -= dt; if (!p.grounded && p.vel[1] < -6) p.vel[1] = -6; if (p.grounded && c.balloon < 11) c.balloon = 0; }
    if (c.juice > 0) c.juice -= dt;
  }
  vines(M, dt);
}
/* on a friend's screen the host decides everything except what the mountain does to their own feet */
function mineOnly(M, dt) {
  const L = M.L, me = M.chimps[0], p = me.p, Z = A.ZONES, w = M.wind;
  me.cool = Math.max(0, me.cool - dt); me.used = Math.max(0, me.used - dt);
  if (p.grounded) { place(M, me); fallen(M, me); } else me.from = Math.max(me.from, p.pos[1]);
  me.high = Math.max(me.high, p.pos[1]);
  if (w.blow > 0 && w.t < 2.2 && p.pos[1] > Z[0] && p.pos[1] < Z[1] && me.shield <= 0 && !p.climbing) { const q = p.pos, d = Math.hypot(q[0], q[2]) || 1, push = (p.grounded ? 4.2 : 9) * dt * w.side; q[0] += -q[2] / d * push; q[2] += q[0] / d * push; }
  L.drag = p.pos[1] > Z[2] ? 0.34 : 1;
  if (me.balloon > 0) { me.balloon -= dt; if (!p.grounded && p.vel[1] < -6) p.vel[1] = -6; if (p.grounded && me.balloon < 11) me.balloon = 0; }
  if (me.juice > 0) me.juice -= dt;
  vines(M, dt);
}
/* the glider: once you are falling it opens, and you fly the way you are facing */
function soar(me, dt) {
  if (!(me.glider > 0)) return; const p = me.p; me.glider -= dt; me.gliding = false;
  if (p.grounded || p.climbing || p.hurt > 0 || p.vel[1] > -3) return;
  me.gliding = true; p.vel[1] = Math.max(p.vel[1], -3.2); me.from = Math.min(me.from, p.pos[1] + 10);
  const k = 1 - Math.exp(-3 * dt); p.vel[0] += (-Math.sin(p.face) * 16 - p.vel[0]) * k; p.vel[2] += (-Math.cos(p.face) * 16 - p.vel[2]) * k;
}
function vines(M, dt) {
  const me = M.chimps[0], p = me.p; me.vine = false;
  soar(me, dt);
  if (!p.climbing || !p.wall || !p.wall.spire) return;
  const a = Math.atan2(p.pos[2], p.pos[0]), r = Math.hypot(p.pos[0], p.pos[2]);
  me.vine = M.L.vines.some(v => v.k === p.wall.k && Math.abs(Math.atan2(Math.sin(a - v.a), Math.cos(a - v.a))) * r < 1.4);
  if (me.vine) { p.climbMul = Math.max(me.juice > 0 ? 1.5 : 1, 1.7); p.climbT = 0.15; p.grip = Math.min(p.gripMax || 100, p.grip + 3 * dt); }
}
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

/* one of them jumps on your legs while you climb. Jump (lunge) twice or push to shake them off */
function release(M, kicked) {
  const g = M.grab; if (!g) return; M.grab = null; M.grabCool = 9; const me = M.chimps[0], c = M.chimps[g.by]; me.p.grabbed = false;
  if (c.seg !== null || c.p.hurt <= 0) { const d = Math.hypot(c.p.pos[0], c.p.pos[2]) || 1; c.seg = null; c.safe = 4; c.p.climbing = false; c.p.grounded = false; c.p.hurt = 1; c.p.vel = [c.p.pos[0] / d * 7, kicked ? 4 : 0, c.p.pos[2] / d * 7]; c.from = c.p.pos[1]; }
  say(M, 'letgo', { who: g.by, kicked: !!kicked });
}
function shake(M) { if (M.grab && ++M.grab.kicks >= 2) release(M, true); }
function grabs(M, dt) {
  const me = M.chimps[0], p = me.p; M.grabCool = Math.max(0, (M.grabCool === undefined ? 8 : M.grabCool) - dt);
  if (M.grab) {
    const c = M.chimps[M.grab.by], g = M.grab; g.t += dt;
    if (!p.climbing && !p.mantle || me.shield > 0 || p.hurt > 0 || c.p.hurt > 0 || g.t > 4.5) return release(M, false);
    const n = p.wall ? p.wall.n : [0, 0], k = Math.min(1, g.t / 0.3), want = [p.pos[0] + n[0] * 0.35, p.pos[1] - 1.25, p.pos[2] + n[1] * 0.35];
    c.p.pos = g.from.map((v, i) => v + (want[i] - v) * k); c.p.vel = [0, 0, 0]; c.p.face = p.face; c.p.climbing = true; c.p.grounded = false; c.p.wall = p.wall; c.p.pull = (c.p.pull || 0) + dt * 4; c.seg = null; p.grabbed = true;
    return;
  }
  if (M.t < 15 || M.grabCool > 0 || !p.climbing || me.shield > 0 || me.safe > 0 || p.pos[1] < 8 || M.R() > dt * 1.6) return;
  const c = M.chimps.find(o => o.i && !o.remote && o.p.hurt <= 0 && Math.abs(o.p.pos[1] - p.pos[1]) < 7 && Math.hypot(o.p.pos[0] - p.pos[0], o.p.pos[2] - p.pos[2]) < 8);
  if (!c) return;
  M.grab = { by: c.i, t: 0, kicks: 0, from: c.p.pos.slice() }; c.seg = null; say(M, 'grabbed', { who: c.i });
}
/* somebody up above takes aim with a coconut: you can see it coming, so move */
function throwers(M, dt) {
  M.nextThrow = (M.nextThrow === undefined ? 14 : M.nextThrow) - dt; if (M.nextThrow > 0 || M.t < 0) return;
  M.nextThrow = 3.5 + M.R() * 4;
  const people = M.chimps.filter(c => (!c.i || c.remote) && c.p.pos[1] > 8 && c.safe <= 0 && c.p.hurt <= 0); if (!people.length) return;
  const to = people[M.R() * people.length | 0], q = to.p.pos;
  const by = M.chimps.find(o => o.i && !o.remote && o.p.hurt <= 0 && o.p.pos[1] - q[1] > 3 && o.p.pos[1] - q[1] < 40 && Math.hypot(o.p.pos[0] - q[0], o.p.pos[2] - q[2]) < 34); if (!by) return;
  const d = Math.hypot(q[0], q[2]) || 1, out = Math.max(d + 3, Math.hypot(by.p.pos[0], by.p.pos[2])), ba = Math.atan2(by.p.pos[2], by.p.pos[0]), from = [Math.cos(ba) * out, by.p.pos[1] + 1.4, Math.sin(ba) * out];
  const aim = [q[0] + q[0] / d * 0.3 + (M.R() - 0.5) * 2, q[1] + 1, q[2] + q[2] / d * 0.3 + (M.R() - 0.5) * 2], t = clamp(Math.hypot(aim[0] - from[0], aim[1] - from[1], aim[2] - from[2]) / 22, 0.7, 1.8);
  M.shots.push({ kind: 'coconut', soft: true, by: by.i, x: from[0], y: from[1], z: from[2], vx: (aim[0] - from[0]) / t, vy: (aim[1] - from[1]) / t + 3.5 * t, vz: (aim[2] - from[2]) / t, t: 0 });
  say(M, 'throw', { who: to.i, by: by.i });
}
function win(M, i) { M.winner = i; M.over = true; say(M, 'win', { who: i }); }
/* one step. Your own chimp has already been moved by the movement core */
function step(M, dt) {
  if (M.over) return;
  const before = M.t; M.t += dt; if (before < 0 && M.t >= 0) say(M, 'go');
  const me = M.chimps[0];
  if (me.p.grounded) { place(M, me); fallen(M, me); } else me.from = Math.max(me.from, me.p.pos[1]);
  for (const c of M.chimps) {
    c.cool = Math.max(0, c.cool - dt); c.safe = Math.max(0, c.safe - dt); c.shield = Math.max(0, c.shield - dt); c.used = Math.max(0, c.used - dt);
    if (c.i) move(M, c, dt);
    c.high = Math.max(c.high, c.p.pos[1]);
  }
  /* now and then one shoves whoever is beside him */
  if (M.t > 12) for (let n = 0; n < 1; n++) {
    const c = M.chimps[1 + (M.R() * (COUNT - 1) | 0)]; if (c.remote || c.cool > 0 || c.p.hurt > 0 || !c.p.grounded) continue;
    const q = c.p.pos, o = M.chimps.find(o => o !== c && o.safe <= 0 && Math.abs(o.p.pos[1] - q[1]) < 2 && Math.hypot(o.p.pos[0] - q[0], o.p.pos[2] - q[2]) < REACH - 0.6);
    if (o && M.R() < KEEN * M.keen) { const d = Math.hypot(o.p.pos[0] - q[0], o.p.pos[2] - q[2]) || 1; push(M, c, (o.p.pos[0] - q[0]) / d, (o.p.pos[2] - q[2]) / d); }
  }
  things(M, dt);
  grabs(M, dt);
  throwers(M, dt);
  hazards(M, dt);
  rocks(M, dt);
  let top = 0, most = -1e9; for (const c of M.chimps) { const h = c.p.pos[1]; if (h > most) { most = h; top = c.i; } } M.leader = top;
  /* first hands on the banana */
  for (const c of M.chimps) { const q = c.p.pos; if (q[1] > A.TOP - 0.3 && q[1] < A.TOP + 3 && Math.hypot(q[0], q[2]) < 2.4) return win(M, c.i); }
  if (M.t >= LIMIT) win(M, top);
}

const API = { shake, release, mineOnly, tune: (k, r) => { KEEN = k; ROCKS = r; }, create, step, push, knock, use, target, ITEMS, shelfAt, COUNT, LIMIT, PUSH, REACH };
if (typeof module !== 'undefined') module.exports = API; else root.Scramble = API;
})(typeof window !== 'undefined' ? window : globalThis);
