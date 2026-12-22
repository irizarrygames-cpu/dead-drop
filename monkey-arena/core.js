/* Monkey arena: the random map and how the monkey moves. No DOM, the test runs it in Node. */
(function (root) {
'use strict';
const HALF = 70, CELL = 2, N = HALF * 2 / CELL, WALL = 16, R = 0.5, H = 1.5;
const M = { run: 11, sprint: 17, accel: 85, air: 38, friction: 75, turn: 17, airTurn: 6, jump: 12.5, gravity: 30, fall: 40, coyote: 0.13, buffer: 0.18, climb: 2.4, reach: 1.35, pulls: 2.3, grip: 100, drain: 13, hang: 6, kickCost: 10, mantle: 0.5, kickOut: 11, kickUp: 12, slideBoost: 4, slideMax: 34, slideDrag: 1.5, slideMin: 8, rollT: 0.56, rollV: 18, rollCool: 0.22, slideTurn: 3.2, tick: 1 / 120 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

/* ---------- a new arena every seed ---------- */
function makeMap(seed) {
  const Rn = rng(seed * 2654435761), rand = (a, b) => a + Rn() * (b - a), L = { seed, hills: new Float32Array((N + 1) * (N + 1)), boxes: [], cyls: [], discs: [] };
  const bumps = [];
  for (let i = 0; i < 26; i++) bumps.push({ x: rand(-62, 62), z: rand(-62, 62), r: rand(9, 22), h: Rn() < 0.2 ? rand(-3, -1.5) : rand(2, 8.5) });
  bumps.push({ x: rand(-12, 12), z: rand(-38, -30), r: 26, h: 11 });          /* there is always a great slide hill in front of you */
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL; let y = 0;
    for (const b of bumps) { const d = Math.hypot(x - b.x, z - b.z) / b.r; if (d < 1) { const k = 1 - d * d; y += b.h * k * k; } }
    const calm = clamp((Math.hypot(x, z) - 6) / 10, 0, 1);          /* you start on flat ground */
    L.hills[j * (N + 1) + i] = clamp(y, -4, 13) * calm * clamp((HALF - Math.max(Math.abs(x), Math.abs(z))) / 14, 0.25, 1);
  }
  const spots = [{ x: 0, z: 0, r: 8 }];
  const place = r => { for (let t = 0; t < 40; t++) { const x = rand(-HALF + r + 3, HALF - r - 3), z = rand(-HALF + r + 3, HALF - r - 3); if (spots.every(s => Math.hypot(x - s.x, z - s.z) > s.r + r + 1.5)) { spots.push({ x, z, r }); return { x, z }; } } return null; };
  const low = (x, z, r) => Math.min(height(L, x - r, z - r), height(L, x + r, z - r), height(L, x - r, z + r), height(L, x + r, z + r), height(L, x, z));
  for (let i = 0; i < 12; i++) {          /* rock towers to climb */
    const w = rand(2.5, 6), d = rand(2.5, 6), at = place(Math.hypot(w, d)); if (!at) continue;
    const base = low(at.x, at.z, Math.max(w, d)), top = height(L, at.x, at.z) + rand(4, 13);
    L.boxes.push({ x0: at.x - w, x1: at.x + w, z0: at.z - d, z1: at.z + d, y0: base - 2, y1: top });
  }
  for (let i = 0; i < 34; i++) {          /* trees: climb the trunk, stand on the leaves */
    const at = place(3); if (!at) continue;
    const y = low(at.x, at.z, 1), h = rand(6, 12), r = rand(0.7, 1.1), leaf = rand(2.8, 4);
    L.cyls.push({ x: at.x, z: at.z, r, y0: y - 1, y1: y + h }); L.discs.push({ x: at.x, z: at.z, r: leaf, y: y + h + 0.6 });
  }
  return L;
}
/* the ground under a point (the same two triangles per square that get drawn) */
function height(L, x, z) {
  const fx = clamp((x + HALF) / CELL, 0, N - 1e-4), fz = clamp((z + HALF) / CELL, 0, N - 1e-4), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, at = (a, b) => L.hills[b * (N + 1) + a];
  return u + v < 1 ? at(i, j) + (at(i + 1, j) - at(i, j)) * u + (at(i, j + 1) - at(i, j)) * v : at(i + 1, j + 1) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - u) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - v);
}
const slopeAt = (L, x, z) => [(height(L, x + 0.6, z) - height(L, x - 0.6, z)) / 1.2, (height(L, x, z + 0.6) - height(L, x, z - 0.6)) / 1.2];
/* the highest thing you can stand on at or below y */
function floorAt(L, x, z, y) {
  let f = height(L, x, z), flat = false;
  for (const b of L.boxes) if (x > b.x0 - R * 0.6 && x < b.x1 + R * 0.6 && z > b.z0 - R * 0.6 && z < b.z1 + R * 0.6 && b.y1 <= y + 0.45 && b.y1 > f) { f = b.y1; flat = true; }
  for (const d of L.discs) if (d.y <= y + 0.45 && d.y > f && Math.hypot(x - d.x, z - d.z) < d.r) { f = d.y; flat = true; }
  return { y: f, flat };
}
/* push out of everything solid sideways; remembers the wall touched: normal and how high it goes */
function pushOut(L, p) {
  let wall = null; const [x, y, z] = p, hit = (nx, nz, top) => { if (!wall || top > wall.top) wall = { n: [nx, nz], top }; };
  const lim = HALF - R;
  if (p[0] > lim) { p[0] = lim; hit(-1, 0, WALL); } if (p[0] < -lim) { p[0] = -lim; hit(1, 0, WALL); }
  if (p[2] > lim) { p[2] = lim; hit(0, -1, WALL); } if (p[2] < -lim) { p[2] = -lim; hit(0, 1, WALL); }
  for (const b of L.boxes) {
    if (y >= b.y1 - 0.05 || y + H <= b.y0) continue;
    /* dipping a little into the top you are landing on: that is a landing, not a reason to be thrown off the side */
    if (y >= b.y1 - 0.45 && p[0] > b.x0 && p[0] < b.x1 && p[2] > b.z0 && p[2] < b.z1) continue;
    const dx0 = p[0] - (b.x0 - R), dx1 = (b.x1 + R) - p[0], dz0 = p[2] - (b.z0 - R), dz1 = (b.z1 + R) - p[2];
    if (dx0 <= 0 || dx1 <= 0 || dz0 <= 0 || dz1 <= 0) continue;
    const m = Math.min(dx0, dx1, dz0, dz1);
    if (m === dx0) { p[0] = b.x0 - R; hit(-1, 0, b.y1); } else if (m === dx1) { p[0] = b.x1 + R; hit(1, 0, b.y1); } else if (m === dz0) { p[2] = b.z0 - R; hit(0, -1, b.y1); } else { p[2] = b.z1 + R; hit(0, 1, b.y1); }
  }
  for (const c of L.cyls) {
    if (y >= c.y1 || y + H <= c.y0) continue;
    const dx = p[0] - c.x, dz = p[2] - c.z, d = Math.hypot(dx, dz), min = c.r + R;
    if (d >= min) continue;
    const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; p[0] = c.x + nx * min; p[2] = c.z + nz * min; hit(nx, nz, c.y1 + 0.6);
  }
  return wall;
}

/* ---------- the monkey ---------- */
function createGame(seed) {
  const L = makeMap(seed || 1), y = height(L, 0, 0);
  return { L, t: 0, events: [], p: { pos: [0, y, 0], vel: [0, 0, 0], face: 0, grounded: true, coyote: 0, buffer: 0, sliding: false, boostCool: 0, turn: 0, lock: 0, grip: 100, pull: 0, mantle: null, spent: false, slideSpent: false, roll: 0, rollCool: 0, rollV: 0, rollDir: [0, -1], airRolled: false, rollHeld: false, wall: null, climbing: false, stick: 0, noGrab: 0, flip: 0, stride: 0, airT: 0, jumpHeld: false, slideHeld: false } };
}
/* inp: mx mz (stick, forward is mz), yaw (camera), jump, slide */
function step(G, inp, dt) {
  const p = G.p, L = G.L, v = p.vel; G.t += dt;
  const say = (k, more) => G.events.push(Object.assign({ k }, more));
  const jumpP = !!inp.jump && !p.jumpHeld, slideP = !!inp.slide && !p.slideHeld; p.jumpHeld = !!inp.jump; p.slideHeld = !!inp.slide;
  const sy = Math.sin(inp.yaw || 0), cy = Math.cos(inp.yaw || 0);
  let wx = -sy * (inp.mz || 0) + cy * (inp.mx || 0), wz = -cy * (inp.mz || 0) - sy * (inp.mx || 0); let wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; wl = 1; }
  p.buffer = jumpP ? M.buffer : Math.max(0, p.buffer - dt);
  p.noGrab = Math.max(0, p.noGrab - dt); p.lock = Math.max(0, p.lock - dt); p.boostCool = Math.max(0, p.boostCool - dt); p.turn = 0; p.flip = Math.max(0, p.flip - dt);

  /* hauling yourself over the edge: up on your arms, then a knee over */
  if (p.mantle) {
    const m = p.mantle; m.t = Math.min(1, m.t + dt / m.time);
    const up = clamp(m.t / 0.7, 0, 1), over = clamp((m.t - 0.4) / 0.6, 0, 1), ease = k => k * k * (3 - 2 * k);
    p.pos[1] = m.y0 + (m.top + 0.02 - m.y0) * ease(up); p.pos[0] = m.x0 - m.n[0] * 1.15 * ease(over); p.pos[2] = m.z0 - m.n[1] * 1.15 * ease(over);
    p.pos[1] = Math.max(p.pos[1], height(L, p.pos[0], p.pos[2])); v[0] = v[1] = v[2] = 0; p.airT = 0;          /* (a hillside can be higher than the ledge) */
    if (m.t >= 1) { p.mantle = null; p.grounded = true; p.coyote = M.coyote; }
    return;
  }

  /* dodge roll: a quick tumble where you push, or straight ahead. Once on the ground, or once per jump */
  const rollP = !!inp.roll && !p.rollHeld; p.rollHeld = !!inp.roll;
  p.roll = Math.max(0, p.roll - dt); p.rollCool = Math.max(0, p.rollCool - dt);
  if (rollP && !p.climbing && p.rollCool <= 0 && (p.grounded || !p.airRolled)) {
    p.rollDir = wl > 0.2 ? [wx / wl, wz / wl] : [-Math.sin(p.face), -Math.cos(p.face)];
    p.rollV = clamp(Math.hypot(v[0], v[2]) + 3, M.rollV, M.slideMax); p.roll = M.rollT; p.rollCool = M.rollT + M.rollCool; p.sliding = false; p.slideSpent = false; p.lock = 0;
    p.face = Math.atan2(-p.rollDir[0], -p.rollDir[1]); if (!p.grounded) { p.airRolled = true; v[1] = Math.max(v[1], 4); }
    say('roll');
  }

  /* sliding: hold it, and hills pull you */
  if (p.grounded && inp.slide && p.roll <= 0) {
    const s = Math.hypot(v[0], v[2]), [gx, gz] = slopeAt(L, p.pos[0], p.pos[2]);
    /* a steep drop under you keeps a slide going (or starts one) however slow you are */
    const downhill = !floorAt(L, p.pos[0], p.pos[2], p.pos[1] + 0.1).flat && Math.hypot(gx, gz) > 0.22 && v[0] * gx + v[2] * gz <= 0.01;
    if (!p.sliding) {
      if (downhill || (!p.slideSpent && s >= M.slideMin + 1)) { p.sliding = true; p.slideSpent = false; if (s > 3 && s < M.slideMax && p.boostCool <= 0) { const k = (s + M.slideBoost) / s; v[0] *= k; v[2] *= k; p.boostCool = 0.9; say('boost'); } say('slide'); }
      else p.slideSpent = true;          /* too slow: you stay on your feet until you press again */
    } else if (s < M.slideMin && !downhill) { p.sliding = false; p.slideSpent = true; say('slideEnd'); }
  } else if (!inp.slide) { p.sliding = false; p.slideSpent = false; }

  if (p.climbing) {
    /* hand over hand: reach up (no movement), then heave (all of it) */
    const w = p.wall, into = -(wx * w.n[0] + wz * w.n[1]), tired = p.grip < 28;
    v[0] = -w.n[0] * 2; v[2] = -w.n[1] * 2; v[1] = 0;
    const along = wx * -w.n[1] + wz * w.n[0], moving = into > 0.25 || Math.abs(along) > 0.4;
    if (moving) {
      const was = p.pull % 1; p.pull += M.pulls * (tired ? 0.65 : 1) * (inp.sprint ? 1.35 : 1) * dt; const k = p.pull % 1;
      if (was < 0.35 && k >= 0.35) say('pull', { tired });
      const heave = 0.35 + (k < 0.35 ? 0 : Math.sin((k - 0.35) / 0.65 * Math.PI) * 1.57);      /* surges with each pull, never stops dead; averages 1 */
      if (into > 0.25) v[1] = M.climb * heave * (tired ? 0.8 : 1) * (inp.sprint ? 1.3 : 1);
      v[0] += -w.n[1] * along * 3 * heave; v[2] += w.n[0] * along * 3 * heave;
    } else if (into < -0.6) v[1] = -4;
    const before = p.grip; p.grip -= (moving ? M.drain * (inp.sprint ? 1.7 : 1) : into < -0.6 ? 2 : M.hang) * dt;
    if (before >= 28 && p.grip < 28) say('tired');
    p.face = Math.atan2(w.n[0], w.n[1]);
    if (p.grip <= 0 || slideP) { if (p.grip <= 0) { p.grip = 0; p.spent = true; say('slip'); } p.climbing = false; p.noGrab = 0.4; v[0] = w.n[0] * 2; v[2] = w.n[1] * 2; }
  } else if (p.roll > 0) {
    p.rollV = Math.max(M.run, p.rollV - 14 * dt); v[0] = p.rollDir[0] * p.rollV; v[2] = p.rollDir[1] * p.rollV;
  } else if (p.grounded && p.sliding) {
    const [gx, gz] = slopeAt(L, p.pos[0], p.pos[2]), flat = floorAt(L, p.pos[0], p.pos[2], p.pos[1]).flat;
    if (!flat) { v[0] -= gx * M.gravity * 1.25 * dt; v[2] -= gz * M.gravity * 1.25 * dt; }
    const s = Math.hypot(v[0], v[2]);
    if (s > 0.01) {          /* steer without losing speed, and slowly run out of it on the flat */
      p.turn = wl > 0.1 ? (v[2] * wx - v[0] * wz) / s : 0;       /* how hard you are carving, for the lean */
      let dx = v[0] / s + wx * M.slideTurn * dt, dz = v[2] / s + wz * M.slideTurn * dt; const n = Math.hypot(dx, dz) || 1, next = clamp(s - M.slideDrag * dt, 0, M.slideMax);
      v[0] = dx / n * next; v[2] = dz / n * next; p.face = Math.atan2(-v[0], -v[2]);
    }
  } else if (p.lock <= 0) {          /* just after a wall kick the stick waits, so the kick is never cancelled */
    const acc = (p.grounded ? (wl > 0.05 ? M.accel : M.friction) : M.air) * dt, speed = Math.hypot(v[0], v[2]);
    /* in the air you keep speed you earned from a slide; the stick only turns it */
    const pace = inp.sprint ? M.sprint : M.run, top = p.grounded ? pace : Math.max(pace, speed);
    if (wl > 0.05 && speed > 3) {
      /* a gentle turn swings your speed round; a sharp about-face still skids and goes */
      const have = Math.atan2(v[2], v[0]), gap = Math.atan2(Math.sin(Math.atan2(wz, wx) - have), Math.cos(Math.atan2(wz, wx) - have));
      if (Math.abs(gap) < 2.2) { const a = have + gap * (1 - Math.exp(-(p.grounded ? M.turn : M.airTurn) * dt)); v[0] = Math.cos(a) * speed; v[2] = Math.sin(a) * speed; }
    }
    if (p.grounded || wl > 0.05) { const dx = wx * top - v[0], dz = wz * top - v[2], d = Math.hypot(dx, dz); if (d <= acc) { v[0] = wx * top; v[2] = wz * top; } else { v[0] += dx / d * acc; v[2] += dz / d * acc; } }
    if (wl > 0.15) p.face = Math.atan2(-wx, -wz);
    if (p.grounded && speed > 1) p.stride += speed * dt * 1.15;
  }

  if (p.buffer > 0) {
    if (p.climbing) {          /* kick off the wall */
      const n = p.wall.n; v[0] = n[0] * M.kickOut; v[2] = n[1] * M.kickOut; v[1] = M.kickUp; p.climbing = false; p.noGrab = 0.18; p.lock = 0.22; p.grip = Math.max(0, p.grip - M.kickCost); p.face = Math.atan2(-n[0], -n[1]); p.flip = 0.45; p.buffer = 0; say('kick');
    } else if (p.grounded || p.coyote > 0) { v[1] = M.jump + (p.sliding ? 1.5 : 0); p.grounded = false; p.coyote = 0; p.buffer = 0; p.sliding = false; p.roll = 0; say('jump'); }
  }

  if (!p.climbing && !p.grounded) { v[1] -= (v[1] > 0 && inp.jump ? M.gravity : M.fall) * dt; v[1] = Math.max(v[1], -45); }

  const was = p.grounded, fell = -v[1];
  /* small steps so nothing is ever jumped through */
  const steps = Math.max(1, Math.ceil(Math.hypot(v[0], v[1], v[2]) * dt / 0.25)); let wall = null;
  for (let i = 0; i < steps; i++) { p.pos[0] += v[0] * dt / steps; p.pos[2] += v[2] * dt / steps; p.pos[1] += v[1] * dt / steps; const w = pushOut(L, p.pos); if (w) wall = w; }

  const f = floorAt(L, p.pos[0], p.pos[2], p.pos[1] + (was ? 0.3 : Math.max(0, fell * dt)));
  const stick = was && v[1] <= 0.01 ? (p.sliding && Math.hypot(v[0], v[2]) > 25 ? 0.2 : 0.6) : 0;       /* fast slides fly off crests */
  if (p.climbing && v[1] >= 0 && p.pos[1] >= f.y) p.grounded = false;          /* holding the wall between heaves is not standing */
  else if (v[1] <= 0.01 && p.pos[1] <= f.y + stick) { p.pos[1] = f.y; p.grounded = true; v[1] = 0; }
  else if (p.pos[1] < f.y) { p.pos[1] = f.y; p.grounded = true; v[1] = 0; }
  else { if (was && p.sliding && v[1] <= 0) { const [gx, gz] = slopeAt(L, p.pos[0] - v[0] * 0.08, p.pos[2] - v[2] * 0.08); v[1] = Math.max(0, gx * v[0] + gz * v[2]) * 0.8; if (v[1] > 2) say('air'); } p.grounded = false; }

  if (p.grounded) { p.grip = Math.min(M.grip, p.grip + 90 * dt); p.spent = false; p.airRolled = false; if (!was && p.airT > 0.2) say('land', { v: fell }); p.climbing = false; p.coyote = M.coyote; p.airT = 0; }
  else { p.coyote = Math.max(0, p.coyote - dt); p.airT += dt; if (was) p.coyote = M.coyote; }

  /* grab walls: jump at one, or run at it and keep pushing */
  if (wall) {
    const into = -(wx * wall.n[0] + wz * wall.n[1]);
    if (!p.climbing && p.roll <= 0 && !p.spent && p.noGrab <= 0 && into > 0.35 && wall.top > p.pos[1] + 1 && (!p.grounded || (p.stick += dt) > 0.08)) { p.climbing = true; p.wall = wall; p.grounded = false; p.sliding = false; v[1] = 0; p.pos[1] = Math.max(p.pos[1], floorAt(L, p.pos[0], p.pos[2], p.pos[1]).y + 0.35); p.pull = Math.floor(p.pull) + 0.02; say('grab'); }
    else if (p.climbing) p.wall = wall;
    if (p.sliding && into <= 0.35) { const d = v[0] * wall.n[0] + v[2] * wall.n[1]; if (d < 0) { v[0] -= wall.n[0] * d; v[2] -= wall.n[1] * d; } }
  } else p.stick = 0;
  if (p.climbing) {
    /* near the top: haul yourself over. The arena walls have no top you can get onto */
    if (p.pos[1] > p.wall.top - M.reach && p.wall.top < WALL) { p.climbing = false; p.noGrab = 0.4; p.mantle = { t: 0, time: M.mantle + 0.22 * clamp(p.wall.top - p.pos[1], 0, 1.4), x0: p.pos[0], y0: p.pos[1], z0: p.pos[2], top: p.wall.top, n: p.wall.n.slice() }; say('over'); }
    else if (p.wall.top >= WALL && p.pos[1] > WALL - 1.4) { p.pos[1] = WALL - 1.4; v[1] = 0; }
    else if (!wall) p.climbing = false;
  }
}
const API = { HALF, CELL, N, WALL, M, R, H, rng, makeMap, height, floorAt, createGame, step };
if (typeof module !== 'undefined') module.exports = API; else root.Arena = API;
})(typeof window !== 'undefined' ? window : globalThis);
