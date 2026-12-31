'use strict';
/* HIGH HOLLOW: rules only (movement, the level, hazards). No drawing here, so it can be tested in Node.
   Everything solid is a plain box, so there is nothing to snag on. */
(function (root) {
const T = 32, W = 32, TOP = 112;          /* tile size, level width and height in tiles */
const HW = 10, HH = 38;          /* half width and height of the chimp */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const Y = h => (TOP - h) * T;          /* h: tiles above the floor */
const K = { run: 235, accel: 2600, air: 1700, grav: 1750, fall: 640, jump: 630, glide: 105, dash: 580, dashT: 0.17, climb: 135, drainUp: 21, drainHold: 7, coyote: 0.11, buffer: 0.13 };

function level() {
  const solids = [], spikes = [], shrooms = [], hooks = [], fires = [], bugs = [];
  const box = (x, h, w, tall, kind) => solids.push({ x: x * T, y: Y(h), w: w * T, h: tall * T, kind: kind || 'rock' });
  const ledge = (x, h, w) => box(x, h, w, 1, 'ledge');          /* h is the top you stand on */
  box(-2, TOP + 2, 3, TOP + 6, 'wall'); box(W - 1, TOP + 2, 3, TOP + 6, 'wall');          /* the sides */
  box(1, 0, W - 2, 4, 'floor');
  /* 1: jumping */
  ledge(8, 3, 5); ledge(15, 6, 5); ledge(22, 9, 7);
  /* 2: your first wall */
  box(17, 17, 3, 7);
  /* 3: the chimney */
  ledge(8, 18, 7); box(6, 32, 2, 12); box(12, 29, 2, 8);
  /* 4: running jumps and dashes over thorns */
  ledge(1, 32, 5); ledge(13, 33, 3); ledge(20, 34, 3); ledge(26, 35, 5);
  ledge(9, 27, 19); for (let x = 15; x < 27; x++) spikes.push({ x: x * T, y: Y(27) - 14, w: T, h: 14 });
  /* 5: the big mushroom */
  shrooms.push({ x: 29 * T, y: Y(35), w: 46 }); ledge(22, 42, 5);
  /* 6: silk hooks */
  hooks.push({ x: 19 * T, y: Y(47) }, { x: 13 * T, y: Y(51) }); ledge(3, 51, 6);
  /* 7: the long climb, with places to rest */
  box(10, 71, 3, 18); ledge(7, 61, 3);
  ledge(13, 71, 8); fires.push({ x: 17 * T, y: Y(71) });
  /* 8: glide across and climb home */
  ledge(27, 68, 4); shrooms.push({ x: 29.2 * T, y: Y(68), w: 46 });
  ledge(21, 75, 4); ledge(14, 78, 4); hooks.push({ x: 10 * T, y: Y(83) }); ledge(2, 84, 6);
  ledge(9, 87, 3); box(14, 98, 3, 9); ledge(17, 98, 10);
  fires.push({ x: 4 * T, y: Y(84) });
  bugs.push({ x: 24 * T, y: Y(9) - 9, a: 22.5 * T, b: 28 * T, dir: 1 }, { x: 4 * T, y: Y(32) - 9, a: 1.5 * T, b: 5.5 * T, dir: 1 });
  bugs.push({ x: 24 * T, y: Y(39), fly: 1, a: 0, b: 0, dir: 1 });
  return { solids, spikes, shrooms, hooks, fires, bugs, goal: { x: 24 * T, y: Y(98) }, start: { x: 3 * T, y: Y(0) }, w: W * T, h: TOP * T };
}

function create(L) {
  L = L || level();
  return { L, x: L.start.x, y: L.start.y, vx: 0, vy: 0, face: 1, state: 'air', ground: false, wall: 0, stamina: 100, hearts: 3, coyote: 0, buffer: 0, was: {}, dashT: 0, dashCool: 0, canDash: true,
    hook: null, mantle: null, rag: 0, hurtT: 0, atk: null, atkCool: 0, peak: L.start.y, safe: { x: L.start.x, y: L.start.y }, camp: { x: L.start.x, y: L.start.y }, lock: 0, won: false, t: 0, gliding: false, events: [] };
}
const hit = (ax, ay, aw, ah, b) => ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
const blocked = (L, x, y) => L.solids.some(s => hit(x - HW, y - HH, HW * 2, HH, s));          /* (x, y) are the feet */
function moveX(G, dx) {
  let n = Math.ceil(Math.abs(dx) / 8); if (!n) return 0; const step = dx / n;
  while (n--) { if (blocked(G.L, G.x + step, G.y)) { let k = 8; while (k-- && !blocked(G.L, G.x + Math.sign(step), G.y)) G.x += Math.sign(step); return Math.sign(dx); } G.x += step; }
  return 0;
}
function moveY(G, dy) {
  let n = Math.ceil(Math.abs(dy) / 8); if (!n) return 0; const step = dy / n;
  while (n--) { if (blocked(G.L, G.x, G.y + step)) {
      if (step < 0) { for (let k = 2; k <= 9; k += 1) for (const s of [1, -1]) if (!blocked(G.L, G.x + s * k, G.y + step)) { G.x += s * k; G.y += step; return 0; } }          /* clipped a corner with your head: slip round it */
      let k = 8; while (k-- && !blocked(G.L, G.x, G.y + Math.sign(step))) G.y += Math.sign(step); return Math.sign(dy); }
    G.y += step; }
  return 0;
}
const touching = (G, d) => blocked(G.L, G.x + d * 2, G.y);
/* the top of a wall within reach of your hands: up you go */
function findLedge(G, d) {
  const ahead = G.x + d * (HW + 4);
  for (const s of G.L.solids) {
    if (ahead < s.x || ahead > s.x + s.w) continue;
    const top = s.y; if (top > G.y - 6 || top < G.y - HH - 12) continue;
    const tx = d > 0 ? Math.max(G.x + d * 16, s.x + HW + 1) : Math.min(G.x + d * 16, s.x + s.w - HW - 1);
    if (!blocked(G.L, tx, top - 0.5) && !blocked(G.L, G.x, top - 0.5)) return { x: tx, y: top - 0.01 };
  }
  return null;
}
function hurt(G, why) {
  if (G.hurtT > 0) return; G.hearts--; G.hurtT = 1.1; G.events.push('hurt', why);
  const to = G.hearts <= 0 ? G.camp : G.safe; if (G.hearts <= 0) { G.hearts = 3; G.events.push('down'); }
  G.x = to.x; G.y = to.y; G.vx = G.vy = 0; G.hook = G.mantle = null; G.rag = 0; G.dashT = 0; G.peak = G.y; G.state = 'air';
}
function nearHook(G) {
  let best = null, far = 250;
  for (const h of G.L.hooks) { const d = Math.hypot(h.x - G.x, h.y - (G.y - 22)); if (d < far && h.y < G.y - 8) { far = d; best = h; } }
  return best;
}
/* inp: { x: -1..1, y: -1 up..1 down, jump, dash, attack, hook } */
function step(G, inp, dt) {
  dt = Math.min(dt, 1 / 60); const L = G.L, E = G.events; E.length = 0; G.t += dt;
  const press = k => !!inp[k] && !G.was[k];
  const jumpHit = press('jump'), dashHit = press('dash'), atkHit = press('attack'), hookHit = press('hook');
  G.was = { jump: !!inp.jump, dash: !!inp.dash, attack: !!inp.attack, hook: !!inp.hook };
  G.buffer = jumpHit ? K.buffer : G.buffer - dt; G.hurtT -= dt; G.dashCool -= dt; G.atkCool -= dt; G.lock -= dt; G.gliding = false;
  const dx = Math.abs(inp.x || 0) > 0.3 ? Math.sign(inp.x) : 0;
  bugsStep(G, dt);

  if (G.mantle) {          /* pulling yourself up over an edge */
    const m = G.mantle; m.t = Math.min(1, m.t + dt / 0.2);
    G.x = m.fx + (m.x - m.fx) * clamp((m.t - 0.6) / 0.4, 0, 1); G.y = m.fy + (m.y - m.fy) * clamp(m.t / 0.6, 0, 1);
    if (m.t >= 1) { G.mantle = null; G.state = 'ground'; G.ground = true; G.peak = G.y; G.vx = G.vy = 0; }
    return;
  }
  if (G.hook) {          /* zipping up your silk */
    const h = G.hook, ex = h.x - G.x, ey = h.y - (G.y - 22), d = Math.hypot(ex, ey) || 1, v = 760;
    G.vx = ex / d * v; G.vy = ey / d * v; G.face = ex > 0 ? 1 : -1;
    const bx = moveX(G, G.vx * dt), by = moveY(G, G.vy * dt);
    if (d < 26 || (bx && by) || (h.t += dt) > 0.6) { G.hook = null; G.vy = -520; G.vx *= 0.42; G.canDash = true; G.peak = G.y; G.state = 'air'; E.push('release'); }
    return;
  }
  if (G.rag > 0) {          /* a rag doll after a long drop: nothing to do but flop */
    G.rag -= dt; G.vy = Math.min(K.fall, G.vy + K.grav * dt); G.vx *= Math.exp(-2.5 * dt);
    if (moveX(G, G.vx * dt)) G.vx *= -0.5; const by = moveY(G, G.vy * dt);
    if (by > 0) { G.vy = G.vy > 260 ? -G.vy * 0.38 : 0; G.ground = !G.vy; } else if (by < 0) G.vy = 0;
    G.state = 'rag'; G.peak = G.y; return;
  }
  if (hookHit) { const h = nearHook(G); if (h) { G.hook = { x: h.x, y: h.y, t: 0 }; G.dashT = 0; E.push('hook'); return; } }
  if (dashHit && G.canDash && G.dashCool <= 0) { const d = G.wall && !G.ground ? -G.wall : dx || G.face; G.face = d; G.dashT = K.dashT; G.dashCool = 0.34; G.canDash = G.ground; G.peak = G.y; E.push('dash'); }
  if (atkHit && G.atkCool <= 0) {
    const down = inp.y > 0.5 && !G.ground, up = inp.y < -0.5;
    G.atk = { t: 0, dir: down ? 'down' : up ? 'up' : 'side', face: G.wall && !G.ground ? -G.wall : G.face, done: false }; G.atkCool = 0.3; E.push('slash');
  }
  if (G.atk) { G.atk.t += dt; if (!G.atk.done && G.atk.t > 0.03) strike(G); if (G.atk.t > 0.22) G.atk = null; }

  if (G.dashT > 0) {
    G.dashT -= dt; G.vx = G.face * K.dash; G.vy = 0; G.state = 'dash';
    if (moveX(G, G.vx * dt)) { const l = findLedge(G, G.face); if (l) { startMantle(G, l); return; } G.dashT = 0; }
    if (G.dashT <= 0) G.vx = G.face * K.run;
    after(G); return;
  }

  G.coyote = G.ground ? K.coyote : G.coyote - dt;
  G.wall = !G.ground && touching(G, 1) ? 1 : !G.ground && touching(G, -1) ? -1 : 0;
  const clinging = G.wall && dx === G.wall && G.vy > -140 && G.lock <= 0;

  /* jumping: off the ground, or off a wall */
  if (G.buffer > 0 && G.coyote > 0) { G.vy = -K.jump; G.ground = false; G.coyote = 0; G.buffer = 0; E.push('jump'); }
  else if (G.buffer > 0 && G.wall && !G.ground) { G.vy = -K.jump * 0.94; G.vx = -G.wall * 270; G.face = -G.wall; G.lock = 0.16; G.buffer = 0; G.stamina = Math.max(0, G.stamina - 8); G.canDash = true; G.peak = G.y; E.push('walljump'); }

  if (clinging && !(G.buffer > 0)) {
    const l = findLedge(G, G.wall); if (l && inp.y <= 0.5) { startMantle(G, l); return; }
    const tired = G.stamina <= 0, up = inp.y < -0.3, down = inp.y > 0.3;
    G.vy = down ? 200 : tired ? 70 : up ? -K.climb : 0; G.vx = 0; G.face = G.wall; G.state = 'climb'; G.canDash = true;
    if (!tired && !down) G.stamina = Math.max(0, G.stamina - dt * (up ? K.drainUp : K.drainHold));
    if (tired) G.state = 'slide';
    if (moveY(G, G.vy * dt) > 0) G.ground = true;
    G.peak = G.y; after(G); return;
  }

  /* running and flying */
  if (G.lock <= 0) { const a = (G.ground ? K.accel : K.air) * dt, want = dx * K.run; G.vx += clamp(want - G.vx, -a, a); if (dx && !G.atk) G.face = dx; }
  let grav = K.grav;
  if (inp.jump && Math.abs(G.vy) < 90) grav *= 0.55;          /* a moment of hang at the top */
  if (!inp.jump && G.vy < -180 && G.lock <= 0) grav *= 2.4;          /* let go early for a small hop */
  G.vy = Math.min(K.fall, G.vy + grav * dt);
  if (inp.jump && G.vy > K.glide && !G.ground) { G.vy = K.glide; G.gliding = true; G.peak = G.y; }          /* the leaf catches the air */
  if (G.wall && G.vy > 220) G.vy = 220;          /* brushing a wall slows you */
  const side = moveX(G, G.vx * dt);
  if (side) { G.vx = 0; if (!G.ground && G.vy > -200) { const l = findLedge(G, side); if (l && dx === side) { startMantle(G, l); return; } } }
  const by = moveY(G, G.vy * dt), was = G.ground;
  if (by > 0) {
    const fell = G.y - G.peak; G.ground = true; G.vy = 0; G.canDash = true;
    if (!was) { E.push('land'); if (fell > 11 * T) { G.rag = 1.15; G.vy = -230; G.vx = (G.vx || G.face * 90); G.ground = false; E.push('oof'); } }
    G.peak = G.y;
  } else { if (by < 0) G.vy = 0; G.ground = blocked(L, G.x, G.y + 1.5); if (G.ground) G.peak = G.y; }
  if (!G.ground) G.peak = Math.min(G.peak, G.y);
  G.state = G.ground ? 'ground' : 'air';
  if (G.ground) { G.stamina = Math.min(100, G.stamina + dt * 160); G.canDash = true;
    if (L.solids.some(s => G.x - HW - 14 >= s.x && G.x + HW + 14 <= s.x + s.w && Math.abs(G.y - s.y) < 2) && !L.spikes.some(k => Math.abs(k.x + k.w / 2 - G.x) < 70 && Math.abs(k.y - G.y) < 60)) G.safe = { x: G.x, y: G.y }; }
  after(G);
}
function startMantle(G, l) { G.mantle = { t: 0, fx: G.x, fy: G.y, x: l.x, y: l.y }; G.face = l.x >= G.x ? 1 : -1; G.state = 'mantle'; G.vx = G.vy = 0; G.dashT = 0; G.wall = 0; G.events.push('mantle'); }
/* your claw: what it reaches. Hitting something below you bounces you back up */
function reach(G) {
  const a = G.atk, cx = G.x, cy = G.y - 20;
  return a.dir === 'down' ? { x: cx - 24, y: cy + 4, w: 48, h: 52 } : a.dir === 'up' ? { x: cx - 24, y: cy - 62, w: 48, h: 48 } : { x: a.face > 0 ? cx : cx - 58, y: cy - 24, w: 58, h: 46 };
}
function strike(G) {
  const a = G.atk, r = reach(G); let got = false;
  for (const b of G.L.bugs) if (!b.dead && hit(r.x, r.y, r.w, r.h, { x: b.x - 14, y: b.y - 14, w: 28, h: 28 })) { b.dead = 4; got = true; G.events.push('squish'); }
  const low = a.dir === 'down' && (G.L.spikes.some(s => hit(r.x, r.y, r.w, r.h, s)) || G.L.shrooms.some(s => hit(r.x, r.y, r.w, r.h, { x: s.x - s.w / 2, y: s.y - 22, w: s.w, h: 22 })));
  if (got || low) { a.done = true; if (a.dir === 'down') { G.vy = -600; G.canDash = true; G.peak = G.y; G.events.push('pogo'); } else if (a.dir === 'side') G.vx = -a.face * 180; }
}
function bugsStep(G, dt) {
  for (const b of G.L.bugs) {
    if (b.dead) { b.dead -= dt; if (b.dead <= 0) b.dead = 0; continue; }
    if (b.fly) { b.y0 = b.y0 === undefined ? b.y : b.y0; b.y = b.y0 + Math.sin(G.t * 2.2) * 18; }
    else { b.x += b.dir * 46 * dt; if (b.x > b.b) b.dir = -1; else if (b.x < b.a) b.dir = 1; }
  }
}
function after(G) {
  const L = G.L, E = G.events;
  for (const s of L.shrooms) if (G.vy >= 0 && Math.abs(G.x - s.x) < s.w / 2 + 6 && G.y > s.y - 24 && G.y < s.y + 4) { G.vy = -930; G.y = s.y - 25; G.ground = false; G.canDash = true; G.dashT = 0; G.lock = 0; G.peak = G.y; G.state = 'air'; s.t = G.t; E.push('boing'); }
  for (const s of L.spikes) if (hit(G.x - HW + 3, G.y - HH + 6, HW * 2 - 6, HH - 8, s)) { hurt(G, 'spike'); return; }
  for (const b of L.bugs) if (!b.dead && G.hurtT <= 0 && hit(G.x - HW, G.y - HH, HW * 2, HH, { x: b.x - 10, y: b.y - 10, w: 20, h: 20 }) && !(G.atk && G.atk.dir === 'down' && G.y < b.y + 4)) { hurt(G, 'bug'); return; }
  for (const f of L.fires) if (Math.abs(G.x - f.x) < 40 && Math.abs(G.y - f.y) < 40 && (G.camp.x !== f.x || G.camp.y !== f.y)) { G.camp = { x: f.x, y: f.y }; G.safe = { x: f.x, y: f.y }; G.hearts = 3; E.push('camp'); }
  if (!G.won && Math.abs(G.x - L.goal.x) < 40 && Math.abs(G.y - L.goal.y) < 60) { G.won = true; E.push('won'); }
  if (G.y > L.h + 200) hurt(G, 'fell');
}
const api = { T, W, TOP, HW, HH, K, Y, level, create, step, blocked, nearHook, reach };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hollow = api;
})(this);
