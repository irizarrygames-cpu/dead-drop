'use strict';
/* HIGH HOLLOW: rules only (movement, the caves, enemies, the boss). No drawing here, so it can be tested in Node.
   The world is a grid of tiles, so there is nothing odd-shaped to snag on. */
(function (root) {
const T = 32, W = 48, TOP = 116;
const HW = 10, HH = 38;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const Y = h => (TOP - h) * T;          /* h: tiles above the bottom of the map */
const K = { run: 235, accel: 2600, air: 1700, grav: 1750, fall: 640, jump: 630, glide: 105, dash: 580, dashT: 0.17, climb: 140, drainUp: 19, drainHold: 6, coyote: 0.11, buffer: 0.13 };
const HEARTS = 5;

/* ---------- the caves: solid rock with rooms carved out of it ---------- */
const ROOMS = [
  { name: 'Jungle Floor', h0: 0, h1: 18 }, { name: 'Mushroom Thicket', h0: 18, h1: 40 }, { name: 'River Grotto', h0: 40, h1: 64 },
  { name: 'Temple Falls', h0: 64, h1: 89 }, { name: "King Croak's Court", h0: 89, h1: TOP }];
function level() {
  const grid = new Uint8Array(W * TOP).fill(1);
  const put = (x0, x1, h0, h1, v) => { for (let h = h0; h < h1; h++) for (let x = x0; x <= x1; x++) grid[(TOP - 1 - h) * W + x] = v; };
  const air = (x0, x1, h0, h1) => put(x0, x1, h0, h1, 0), rock = (x0, x1, h0, h1) => put(x0, x1, h0, h1, 1);
  const spikes = [], shrooms = [], hooks = [], fires = [], foes = [], bananas = [];
  const thorns = (x0, x1, h) => { for (let x = x0; x <= x1; x++) spikes.push({ x: x * T, y: Y(h) - 14, w: T, h: 14 }); };
  const cages = [], cage = (x, h) => cages.push({ x: x * T, y: Y(h) });
  const ledge = (x0, x1, h) => rock(x0, x1, h - 1, h);          /* h is the top you stand on */
  const shroom = (x, h) => shrooms.push({ x: x * T, y: Y(h), w: 48 });
  const fire = (x, h) => fires.push({ x: x * T, y: Y(h) });
  const foe = (kind, x, h, more) => foes.push(Object.assign({ kind, x: x * T, y: Y(h) }, more));
  const fruit = (x, h, n, dx) => { for (let i = 0; i < n; i++) bananas.push({ x: (x + i * (dx || 1)) * T, y: Y(h) - 22 }); };

  const vines = [], vine = (x, h, len) => vines.push({ x: x * T, y: Y(h), len: len * T, a: 0 });          /* (x, h: where it hangs from) */
  /* 1: the jungle floor */
  vine(29.5, 12, 7);
  air(2, 45, 2, 15); fire(4, 2);
  rock(13, 17, 2, 4); rock(22, 25, 2, 5); thorns(28, 30, 2);
  ledge(34, 38, 5); ledge(41, 45, 8); ledge(34, 38, 11);
  foe('hopper', 19, 2); foe('charger', 35, 2); foe('flyer', 27, 9);

  fruit(13, 6, 4); fruit(28, 6, 3); fruit(35, 12, 3);
  cage(15.5, 4); cage(43, 8); foe('snake', 24, 12);
  /* up the shaft */
  air(40, 45, 15, 24); ledge(43, 45, 14); ledge(40, 41, 17); ledge(43, 45, 20);
  /* 2: Mushroom Hollow */
  air(2, 45, 23, 35); rock(40, 45, 22, 23); air(40, 42, 22, 23); air(38, 39, 23, 24); fire(37, 23);
  rock(27, 30, 23, 26); rock(17, 18, 23, 27); ledge(10, 13, 31);
  shroom(8, 23); thorns(21, 24, 23);
  foe('charger', 33, 23); foe('spitter', 28.5, 26); foe('hopper', 13, 23); foe('flyer', 22, 30);
  fruit(21, 27, 4); fruit(10, 32, 4);
  vine(22.5, 33, 6.5);
  cage(11.5, 31); foe('snake', 12.5, 30);
  /* the west chimney */
  air(2, 7, 35, 47); ledge(2, 3, 39);
  /* 3: Crystal Cavern */
  air(2, 45, 45, 59); air(2, 7, 44, 45); rock(8, 9, 44, 45);
  air(18, 30, 40, 45); thorns(18, 30, 40); fire(11, 45);
  hooks.push({ x: 20.5 * T, y: Y(50.5) }, { x: 27 * T, y: Y(50.5) });
  ledge(34, 36, 49); rock(40, 41, 45, 47);
  foe('flyer', 24, 53); foe('spitter', 35, 49); foe('hopper', 38, 45); foe('flyer', 15, 51); foe('charger', 14, 45); foe('roller', 33, 45);
  fruit(19, 48, 6, 2); fruit(34, 50, 3);
  cage(35, 49); foe('snake', 35.5, 48);
  /* the east shaft, sprung with mushrooms */
  air(40, 45, 59, 72); shroom(41, 47); ledge(43, 45, 55); ledge(40, 42, 61); shroom(41, 61); ledge(43, 45, 68);
  /* 4: Waterfall Gardens */
  air(2, 45, 70, 85); air(40, 42, 69, 70); fire(36, 70);
  rock(30, 32, 70, 73); ledge(23, 26, 75); rock(13, 15, 70, 78); thorns(17, 27, 70);
  foe('spitter', 31, 73); foe('charger', 37, 70); foe('flyer', 21, 80); foe('hopper', 8, 70); foe('flyer', 10, 80); foe('roller', 10, 70); foe('roller', 43, 70);
  fruit(17, 78, 5); fruit(23, 76, 4);
  shroom(5, 70);
  vine(19.5, 82, 7.5); vine(25.5, 82, 7.5);
  cage(24.5, 75); cage(14, 78);
  /* the last climb */
  air(2, 7, 85, 98); ledge(6, 7, 81); ledge(2, 3, 85); ledge(5, 7, 89);
  /* 5: the King's Court */
  air(2, 45, 93, 110); air(2, 7, 92, 93); fire(9.5, 93);
  ledge(13, 16, 97); ledge(31, 34, 97);
  foes.push({ kind: 'king', x: 28 * T, y: Y(93) });
  return { grid, cages, vines, spikes, shrooms, hooks, fires, foes, bananas, goal: { x: 24 * T, y: Y(93) }, start: { x: 4 * T, y: Y(2) }, w: W * T, h: TOP * T };
}
const solid = (L, tx, ty) => tx < 0 || tx >= W || ty >= TOP || (ty >= 0 && L.grid[ty * W + tx] === 1);
/* a box standing with its feet at (x, y) */
function hits(L, x, y, hw, hh) {
  const x0 = Math.floor((x - hw) / T), x1 = Math.floor((x + hw - 0.001) / T), y0 = Math.floor((y - hh) / T), y1 = Math.floor((y - 0.001) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solid(L, tx, ty)) return true;
  return false;
}
const blocked = (L, x, y) => hits(L, x, y, HW, HH);
function moveX(L, o, dx, hw, hh) {
  let n = Math.ceil(Math.abs(dx) / 8); if (!n) return 0; const step = dx / n;
  while (n--) { if (hits(L, o.x + step, o.y, hw, hh)) { let k = 8; while (k-- && !hits(L, o.x + Math.sign(step), o.y, hw, hh)) o.x += Math.sign(step); return Math.sign(dx); } o.x += step; }
  return 0;
}
function moveY(L, o, dy, hw, hh, slip) {
  let n = Math.ceil(Math.abs(dy) / 8); if (!n) return 0; const step = dy / n;
  while (n--) { if (hits(L, o.x, o.y + step, hw, hh)) {
      if (slip && step < 0) for (let k = 2; k <= 9; k++) for (const s of [1, -1]) if (!hits(L, o.x + s * k, o.y + step, hw, hh)) { o.x += s * k; o.y += step; return 0; }          /* clipped a corner with your head: slip round it */
      let k = 8; while (k-- && !hits(L, o.x, o.y + Math.sign(step), hw, hh)) o.y += Math.sign(step); return Math.sign(dy); }
    o.y += step; }
  return 0;
}

/* ---------- enemies ---------- */
const KIND = { hopper: { hp: 2, hw: 14, hh: 24 }, charger: { hp: 3, hw: 19, hh: 26 }, spitter: { hp: 2, hw: 15, hh: 32 }, flyer: { hp: 1, hw: 13, hh: 22 }, snake: { hp: 2, hw: 13, hh: 30 }, roller: { hp: 3, hw: 17, hh: 28 }, king: { hp: 16, hw: 42, hh: 70 } };
function wakeFoe(f, i) { const k = KIND[f.kind]; return Object.assign({ hp: k.hp, max: k.hp, hw: k.hw, hh: k.hh, vx: 0, vy: 0, dir: -1, mode: 'idle', t: 0.5 + (i % 5) * 0.2, flash: 0, dead: 0, gone: false, home: { x: f.x, y: f.y }, id: i }, f); }

function create(L) {
  L = L || level();
  return { L, x: L.start.x, y: L.start.y, vx: 0, vy: 0, face: 1, state: 'air', ground: false, wall: 0, stamina: 100, hearts: HEARTS, coyote: 0, buffer: 0, was: {}, dashT: 0, dashCool: 0, canDash: true,
    hook: null, mantle: null, vine: null, rag: 0, hurtT: 0, stun: 0, atk: null, atkCool: 0, combo: 0, peak: L.start.y, safe: { x: L.start.x, y: L.start.y }, camp: { x: L.start.x, y: L.start.y }, lock: 0, won: false, t: 0, gliding: false, events: [],
    foes: L.foes.map(wakeFoe), shots: [], waves: [], drops: [], kills: 0, freed: new Set(), got: new Set(), bananas: 0, noFoes: false, bossDown: false };
}
function nearHook(G) {
  let best = null, far = 270;
  for (const h of G.L.hooks) { const d = Math.hypot(h.x - G.x, h.y - (G.y - 22)); if (d < far && h.y < G.y - 8) { far = d; best = h; } }
  return best;
}
function findLedge(G, d) {
  const L = G.L, tx = Math.floor((G.x + d * (HW + 4)) / T);
  for (let ty = Math.floor((G.y - HH - 12) / T); ty <= Math.floor((G.y - 6) / T); ty++) {
    const top = ty * T; if (top > G.y - 6 || top < G.y - HH - 12) continue;
    if (!solid(L, tx, ty) || solid(L, tx, ty - 1)) continue;
    const x = d > 0 ? Math.max(G.x + d * 16, tx * T + HW + 1) : Math.min(G.x + d * 16, (tx + 1) * T - HW - 1);
    if (!blocked(L, x, top - 0.5) && !blocked(L, G.x, top - 0.5)) return { x, y: top - 0.01 };
  }
  return null;
}
function reset(G, to) { G.x = to.x; G.y = to.y; G.vx = G.vy = 0; G.hook = G.mantle = G.vine = null; G.rag = 0; G.dashT = 0; G.stun = 0; G.peak = G.y; G.state = 'air'; G.stamina = 100; }
/* from: where the blow came from (an enemy knocks you back); without it you are put back on your last safe spot */
/* back to the campfire: everything that was going on stops, and the baddies go home */
function toCamp(G) {
  reset(G, G.camp); G.shots = []; G.waves = []; G.drops = []; G.atk = null; G.dashCool = 0; G.hurtT = 1.5;
  for (const f of G.foes) if (!f.gone && !f.dead) Object.assign(f, { x: f.home.x, y: f.home.y, vx: 0, vy: 0, mode: 'idle', t: 1, hp: f.max });
}
function hurt(G, from) {
  if (G.hurtT > 0 || G.won) return;
  if (from !== undefined && Math.abs(G.x - G.camp.x) < 120 && Math.abs(G.y - G.camp.y) < 60 && !G.foes.some(f => f.kind === 'king' && !f.gone && f.hp < f.max)) return;          /* (not once you have picked a fight with the king) */          /* (nothing can hurt you by your campfire) */
  G.hearts--; G.hurtT = 1.3; G.events.push('hurt');
  if (G.hearts <= 0) {
    G.hearts = HEARTS; toCamp(G); G.events.push('down');
    return;
  }
  if (from === undefined) { reset(G, G.safe); return; }
  G.vx = (G.x < from ? -1 : 1) * 310; G.vy = -330; G.stun = 0.22; G.hook = G.mantle = G.vine = null; G.dashT = 0; G.atk = null; G.peak = G.y;
}
function step(G, inp, dt) {
  dt = Math.min(dt, 1 / 60); const E = G.events; E.length = 0; G.t += dt;
  const press = k => !!inp[k] && !G.was[k];
  const jumpHit = press('jump'), dashHit = press('dash'), atkHit = press('attack'), hookHit = press('hook');
  G.was = { jump: !!inp.jump, dash: !!inp.dash, attack: !!inp.attack, hook: !!inp.hook };
  G.buffer = jumpHit ? K.buffer : G.buffer - dt; G.hurtT -= dt; G.dashCool -= dt; G.atkCool -= dt; G.lock -= dt; G.stun -= dt; G.gliding = false;
  if (!G.noFoes) { foesStep(G, dt); shotsStep(G, dt); }
  move(G, inp, dt, jumpHit, dashHit, atkHit, hookHit);
  touch(G);
}
function move(G, inp, dt, jumpHit, dashHit, atkHit, hookHit) {
  const L = G.L, E = G.events, dx = Math.abs(inp.x || 0) > 0.3 ? Math.sign(inp.x) : 0;
  if (G.mantle) {          /* pulling yourself up over an edge: up first, then over */
    const m = G.mantle; m.t = Math.min(1, m.t + dt / 0.2);
    G.x = m.fx + (m.x - m.fx) * clamp((m.t - 0.6) / 0.4, 0, 1); G.y = m.fy + (m.y - m.fy) * clamp(m.t / 0.6, 0, 1);
    if (m.t >= 1) { G.mantle = null; G.state = 'ground'; G.ground = true; G.peak = G.y; G.vx = G.vy = 0; }
    return;
  }
  if (G.hook) {          /* zipping up your silk */
    const h = G.hook, ex = h.x - G.x, ey = h.y - (G.y - 22), d = Math.hypot(ex, ey) || 1, v = 760;
    G.vx = ex / d * v; G.vy = ey / d * v; G.face = ex > 0 ? 1 : -1;
    const bx = moveX(L, G, G.vx * dt, HW, HH), by = moveY(L, G, G.vy * dt, HW, HH, true);
    if (d < 26 || (bx && by) || (h.t += dt) > 0.6) { G.hook = null; G.vy = -520; G.vx *= 0.42; G.canDash = true; G.peak = G.y; G.state = 'air'; E.push('release'); }
    return;
  }
  if (G.rag > 0) {          /* flopping after a long drop */
    G.rag -= dt; G.vy = Math.min(K.fall, G.vy + K.grav * dt); G.vx *= Math.exp(-2.5 * dt);
    if (moveX(L, G, G.vx * dt, HW, HH)) G.vx *= -0.5; const by = moveY(L, G, G.vy * dt, HW, HH);
    if (by > 0) { G.vy = G.vy > 260 ? -G.vy * 0.38 : 0; G.ground = !G.vy; } else if (by < 0) G.vy = 0;
    G.state = 'rag'; G.peak = G.y; return;
  }
  const free = G.stun <= 0;
  if (G.vine) { swing(G, inp, dt, jumpHit); return; }
  if (free && !G.ground && G.t - (G.left || -9) > 0.35 && G.rag <= 0) for (const v of L.vines) {          /* fly into a vine and you have it */
    const d = G.y - 22 - v.y, wx = v.x + Math.sin(v.a) * d;
    if (d > 40 && d < v.len + 8 && Math.abs(G.x - wx) < 22) { v.a = Math.atan2(G.x - v.x, Math.max(40, d)); G.vine = { v, r: Math.min(v.len, Math.hypot(G.x - v.x, d)), w: G.vx * Math.cos(v.a) / Math.max(60, d) }; G.state = 'swing'; G.dashT = 0; G.canDash = true; G.stamina = 100; G.peak = G.y; E.push('grab'); return; }
  }
  if (free && hookHit) { const h = nearHook(G); if (h) { G.hook = { x: h.x, y: h.y, t: 0 }; G.dashT = 0; E.push('hook'); return; } }
  if (free && dashHit && G.canDash && G.dashCool <= 0) { const d = G.wall && !G.ground ? -G.wall : dx || G.face; G.face = d; G.dashT = K.dashT; G.dashCool = 0.34; G.canDash = G.ground; G.peak = G.y; E.push('dash'); }
  if (free && atkHit && G.atkCool <= 0) {
    const down = inp.y > 0.5 && !G.ground, up = inp.y < -0.5;
    G.combo = G.t - (G.lastAtk || -9) < 0.55 ? (G.combo + 1) % 3 : 0; G.lastAtk = G.t;
    G.atk = { t: 0, dir: down ? 'down' : up ? 'up' : 'side', face: G.wall && !G.ground ? -G.wall : G.face, done: false, combo: G.combo, hit: [] }; G.atkCool = G.combo === 2 ? 0.36 : 0.24; E.push('slash');
  }
  if (G.atk) { G.atk.t += dt; if (G.atk.t > 0.03 && G.atk.t < 0.15) strike(G); if (G.atk && G.atk.t > 0.22) G.atk = null; }
  if (G.dashT > 0) {
    G.dashT -= dt; G.vx = G.face * K.dash; G.vy = 0; G.state = 'dash';
    if (moveX(L, G, G.vx * dt, HW, HH)) { const l = findLedge(G, G.face); if (l) { startMantle(G, l); return; } G.dashT = 0; }
    if (G.dashT <= 0) G.vx = G.face * K.run;
    return;
  }
  G.coyote = G.ground ? K.coyote : G.coyote - dt;
  const touching = d => blocked(L, G.x + d * 2, G.y);
  G.wall = !G.ground && touching(1) ? 1 : !G.ground && touching(-1) ? -1 : 0;
  const clinging = free && G.wall && dx === G.wall && G.vy > -140 && G.lock <= 0;
  if (free && G.buffer > 0 && G.coyote > 0) { G.vy = -K.jump; G.ground = false; G.coyote = 0; G.buffer = 0; E.push('jump'); }
  else if (free && G.buffer > 0 && G.wall && !G.ground) { G.vy = -K.jump * 0.94; G.vx = -G.wall * 270; G.face = -G.wall; G.lock = 0.16; G.buffer = 0; G.stamina = Math.max(0, G.stamina - 8); G.canDash = true; G.peak = G.y; E.push('walljump'); }
  if (clinging && !(G.buffer > 0)) {
    const l = findLedge(G, G.wall); if (l && inp.y <= 0.5) { startMantle(G, l); return; }
    const tired = G.stamina <= 0, up = inp.y < -0.3, down = inp.y > 0.3;
    G.vy = down ? 200 : tired ? 70 : up ? -K.climb : 0; G.vx = 0; G.face = G.wall; G.state = tired ? 'slide' : 'climb'; G.canDash = true;
    if (!tired && !down) G.stamina = Math.max(0, G.stamina - dt * (up ? K.drainUp : K.drainHold));
    if (moveY(L, G, G.vy * dt, HW, HH, true) > 0) G.ground = true;
    G.peak = G.y; return;
  }
  if (free && G.lock <= 0) { const a = (G.ground ? K.accel : K.air) * dt, want = dx * K.run; G.vx += clamp(want - G.vx, -a, a); if (dx && !G.atk) G.face = dx; }
  let grav = K.grav;
  if (inp.jump && Math.abs(G.vy) < 90) grav *= 0.55;
  if (!inp.jump && G.vy < -180 && G.lock <= 0 && free) grav *= 2.4;          /* let go early for a small hop */
  G.vy = Math.min(K.fall, G.vy + grav * dt);
  if (inp.jump && G.vy > K.glide && !G.ground && free) { G.vy = K.glide; G.gliding = true; G.peak = G.y; }
  if (G.wall && G.vy > 220) G.vy = 220;
  const side = moveX(L, G, G.vx * dt, HW, HH);
  if (side) { G.vx = 0; if (free && !G.ground && G.vy > -200) { const l = findLedge(G, side); if (l && dx === side) { startMantle(G, l); return; } } }
  const by = moveY(L, G, G.vy * dt, HW, HH, true), was = G.ground;
  if (by > 0) {
    const fell = G.y - G.peak; G.ground = true; G.vy = 0; G.canDash = true;
    if (!was) { E.push('land'); if (fell > 11 * T) { G.rag = 1.1; G.vy = -230; G.vx = G.vx || G.face * 90; G.ground = false; E.push('oof'); } }
    G.peak = G.y;
  } else { if (by < 0) G.vy = 0; G.ground = blocked(L, G.x, G.y + 1.5) && G.vy >= 0; if (G.ground) G.peak = G.y; }
  if (!G.ground) G.peak = Math.min(G.peak, G.y);
  G.state = G.ground ? 'ground' : 'air';
  if (G.ground) { G.stamina = Math.min(100, G.stamina + dt * 160); G.canDash = true;
    if (blocked(L, G.x - 22, G.y + 2) && blocked(L, G.x + 22, G.y + 2) && !L.spikes.some(k => Math.abs(k.x + k.w / 2 - G.x) < 70 && Math.abs(k.y - G.y) < 60)) G.safe = { x: G.x, y: G.y }; }
}
/* hanging on a vine: swing with left and right, climb with up and down, jump to fly off */
function swing(G, inp, dt, jumpHit) {
  const s = G.vine, v = s.v, L = G.L, dx = Math.abs(inp.x || 0) > 0.3 ? Math.sign(inp.x) : 0;
  s.w += (-1750 / s.r * Math.sin(v.a) + dx * 3.4 * Math.cos(v.a)) * dt; s.w *= Math.exp(-0.25 * dt);
  s.s = s.w; v.a += s.w * dt; if (Math.abs(v.a) > 1.35) { v.a = Math.sign(v.a) * 1.35; s.w = 0; }
  if (Math.abs(inp.y || 0) > 0.5) s.r = clamp(s.r + Math.sign(inp.y) * 130 * dt, 60, v.len);
  const x = v.x + Math.sin(v.a) * s.r, y = v.y + Math.cos(v.a) * s.r + 22, tang = s.w * s.r;
  if (blocked(L, x, y)) { v.a -= s.w * dt; s.w *= -0.35; } else { G.vx = Math.cos(v.a) * tang; G.vy = -Math.sin(v.a) * tang; G.x = x; G.y = y; }
  if (dx) G.face = dx; G.state = 'swing'; G.peak = G.y; G.canDash = true;
  if (jumpHit || G.stun > 0) { G.vine = null; G.left = G.t; G.state = 'air'; G.vx = clamp(G.vx * 1.2, -520, 520); G.vy = Math.min(G.vy, 0) * 0.8 - 430; G.buffer = 0; G.lock = 0.2; G.events.push('jump'); }
}
function startMantle(G, l) { G.mantle = { t: 0, fx: G.x, fy: G.y, x: l.x, y: l.y }; G.face = l.x >= G.x ? 1 : -1; G.state = 'mantle'; G.vx = G.vy = 0; G.dashT = 0; G.wall = 0; G.events.push('mantle'); }
function reach(G) {
  const a = G.atk, cx = G.x, cy = G.y - 20, big = a.combo === 2 ? 10 : 0;
  return a.dir === 'down' ? { x: cx - 26, y: cy + 2, w: 52, h: 56 } : a.dir === 'up' ? { x: cx - 28, y: cy - 66 - big, w: 56, h: 52 + big } : { x: a.face > 0 ? cx - 6 : cx - 60 - big, y: cy - 28, w: 66 + big, h: 52 };
}
const over = (r, x, y, w, h) => r.x < x + w && r.x + r.w > x && r.y < y + h && r.y + r.h > y;
function strike(G) {
  const a = G.atk, r = reach(G); let got = false;
  for (const f of G.foes) {
    if (f.gone || f.dead || a.hit.includes(f.id) || !over(r, f.x - f.hw, f.y - f.hh, f.hw * 2, f.hh)) continue;
    if (f.mode === 'roll') { a.hit.push(f.id); got = true; G.events.push('clang'); continue; }
    a.hit.push(f.id); got = true; f.flash = 0.14; f.hp -= a.combo === 2 ? 2 : 1; G.events.push('hit');
    if (f.kind !== 'king') { if (f.kind !== 'snake') { f.vx = (f.x < G.x ? -1 : 1) * 260; f.vy = -190; } f.mode = 'hurt'; f.t = 0.28; }
    if (f.hp <= 0) { f.dead = 0.4; G.events.push('ko'); drop(G, f); if (f.kind === 'king') { f.dead = 1.6; G.bossDown = true; G.shots = []; G.waves = []; G.events.push('crown'); } }
  }
  for (const s of G.shots) if (!s.mine && over(r, s.x - 8, s.y - 8, 16, 16)) { s.mine = true; s.vx = (a.dir === 'side' ? a.face : 0) * 460; s.vy = a.dir === 'up' ? -460 : a.dir === 'down' ? 460 : -40; s.t = 2; got = true; G.events.push('bat'); }
  G.L.cages.forEach((c, i) => { if (!G.freed.has(i) && over(r, c.x - 20, c.y - 46, 40, 46)) { G.freed.add(i); got = true; G.events.push('free'); } });
  const low = a.dir === 'down' && (G.L.spikes.some(s => over(r, s.x, s.y, s.w, s.h)) || G.L.shrooms.some(s => over(r, s.x - s.w / 2, s.y - 22, s.w, 22)));
  if ((got || low) && !a.done) { a.done = true; if (a.dir === 'down') { G.vy = -600; G.canDash = true; G.peak = G.y; G.events.push('pogo'); } else if (a.dir === 'side') G.vx = -a.face * 150; }
}
/* every second baddie drops a heart */
function drop(G, f) { if (f.kind !== 'king' && ++G.kills % 2 === 0) G.drops.push({ x: f.x, y: f.y - f.hh / 2, vy: -260, t: 12 }); }
function fireShot(G, x, y, vx, vy, grav, kind) { G.shots.push({ x, y, vx, vy, grav, t: 3.5, mine: false, kind: kind || 'seed' }); G.events.push('spit'); }
function foesStep(G, dt) {
  const L = G.L;
  for (const f of G.foes) {
    if (f.gone) continue;
    if (f.dead) { f.dead -= dt; if (f.dead <= 0) f.gone = true; continue; }
    f.flash -= dt; f.t -= dt;
    const dx = G.x - f.x, dy = (G.y - 20) - (f.y - f.hh / 2), d = Math.hypot(dx, dy);
    if (f.kind !== 'king' && d > 900) continue;
    if (f.kind === 'flyer') flyer(G, f, dt, dx, dy, d);
    else if (f.kind === 'snake') snake(G, f, dt, dx, d);
    else {
      f.vy = Math.min(620, f.vy + 1500 * dt);
      if (f.mode === 'hurt') { if (f.t <= 0) { f.mode = 'idle'; f.t = 0.4; } }
      else if (f.kind === 'hopper') hopper(G, f, dx, dy);
      else if (f.kind === 'charger') charger(G, f, dx, dy);
      else if (f.kind === 'spitter') spitter(G, f, dx, dy, d);
      else if (f.kind === 'roller') roller(G, f, dx, dy);
      else king(G, f, dx, dy);
      const bx = moveX(L, f, f.vx * dt, f.hw, f.hh), by = moveY(L, f, f.vy * dt, f.hw, f.hh);
      if (f.kind === 'king') { f.x = clamp(f.x, 8 * T + f.hw + 2, (W - 2) * T - f.hw); if (f.y > Y(93) + 2) { f.x = f.home.x; f.y = f.home.y; f.vx = f.vy = 0; } }          /* (he never leaves his court) */
      f.hitWall = !!bx; if (bx && f.mode !== 'charge' && f.mode !== 'roll') f.vx = 0;
      f.onFloor = by > 0 || hits(L, f.x, f.y + 1.5, f.hw, f.hh); if (by) f.vy = 0;
      if (f.onFloor && (f.mode === 'idle' || f.mode === 'wind' || f.mode === 'hurt' || f.mode === 'rest')) f.vx *= Math.exp(-14 * dt);
    }
    if (f.kind !== 'king' && f.kind !== 'snake' && Math.abs(f.x - G.camp.x) < 150 && Math.abs(f.y - G.camp.y) < 90) { f.dir = f.x < G.camp.x ? -1 : 1; moveX(L, f, f.dir * 130 * dt, f.hw, f.hh);          /* (they back away, through no walls) */ if (f.mode !== 'hurt') { f.mode = 'idle'; f.t = Math.max(f.t, 1); f.vx = f.dir * 40; } }          /* (baddies keep away from campfires) */
    if (!f.dead && f.hurtless !== true && G.hurtT <= 0 && Math.abs(G.x - f.x) < f.hw + HW - 3 && G.y > f.y - f.hh + 4 && G.y - HH < f.y - 3 && !(G.atk && G.atk.dir === 'down' && G.y < f.y - f.hh / 2)) hurt(G, f.x);
  }
}
const edgeAhead = (L, f, d) => !hits(L, f.x + d * (f.hw + 6), f.y + 10, 2, 4);
function hopper(G, f, dx, dy) {
  const see = Math.abs(dx) < 280 && Math.abs(dy) < 170;
  if (f.mode === 'idle') { if (see) f.dir = Math.sign(dx) || 1; if (f.t <= 0 && f.onFloor) { if (see) { f.mode = 'wind'; f.t = 0.45; } else { f.dir = -f.dir; if (!edgeAhead(G.L, f, f.dir)) { f.vx = f.dir * 70; f.vy = -260; } f.t = 1.1; } } }
  else if (f.mode === 'wind') { f.dir = Math.sign(dx) || f.dir; if (f.t <= 0) { f.mode = 'leap'; f.vx = clamp(dx * 1.7, -330, 330); f.vy = -520; f.t = 0.25; G.events.push('hop'); } }
  else if (f.mode === 'leap') { if (f.onFloor && f.t <= 0) { f.mode = 'idle'; f.vx = 0; f.t = 0.9; } }
}
function charger(G, f, dx, dy) {
  const see = Math.abs(dx) < 340 && Math.abs(dy) < 60;
  if (f.mode === 'idle') { if (f.onFloor) { if (edgeAhead(G.L, f, f.dir) || f.hitWall) f.dir = -f.dir; f.vx = f.dir * 55; } if (see && f.t <= 0) { f.dir = Math.sign(dx) || 1; f.mode = 'wind'; f.t = 0.55; f.vx = 0; G.events.push('growl'); } }
  else if (f.mode === 'wind') { if (f.t <= 0) { f.mode = 'charge'; f.t = 1.4; } }
  else if (f.mode === 'charge') { f.vx = f.dir * 400; if (f.hitWall) { f.mode = 'rest'; f.t = 1.1; f.vx = -f.dir * 90; f.vy = -180; G.events.push('bonk'); } else if (f.t <= 0 || (f.onFloor && edgeAhead(G.L, f, f.dir))) { f.mode = 'rest'; f.t = 0.7; f.vx = 0; } }
  else if (f.mode === 'rest') { if (f.t <= 0) { f.mode = 'idle'; f.t = 0.3; } }
}
function roller(G, f, dx, dy) {
  const see = Math.abs(dx) < 300 && Math.abs(dy) < 70;
  if (f.mode === 'idle') { if (f.onFloor) { if (edgeAhead(G.L, f, f.dir) || f.hitWall) f.dir = -f.dir; f.vx = f.dir * 40; } if (see && f.t <= 0) { f.dir = Math.sign(dx) || 1; f.mode = 'wind'; f.t = 0.6; f.vx = 0; G.events.push('growl'); } }
  else if (f.mode === 'wind') { if (f.t <= 0) { f.mode = 'roll'; f.t = 2.4; f.vx = f.dir * 300; } }
  else if (f.mode === 'roll') { if (f.hitWall) { f.dir = -f.dir; f.vy = -260; G.events.push('bonk'); } f.vx = f.dir * 300; if (f.t <= 0) { f.mode = 'rest'; f.t = 1.6; f.vx = 0; } }
  else if (f.mode === 'rest') { if (f.t <= 0) { f.mode = 'idle'; f.t = 0.6; if (Math.abs(f.y - f.home.y) > 40) { f.x = f.home.x; f.y = f.home.y; } } }
}
function spitter(G, f, dx, dy, d) {
  f.dir = Math.sign(dx) || f.dir; f.vx = 0;
  if (f.mode === 'idle') { if (d < 430 && f.t <= 0) { f.mode = 'wind'; f.t = 0.6; } }
  else if (f.mode === 'wind') { if (f.t <= 0) { const air = clamp(d / 330, 0.55, 1.15), g = 900, x = f.x + f.dir * 14, y = f.y - 30; fireShot(G, x, y, (G.x - x) / air, (G.y - 24 - y - g * air * air / 2) / air, g); f.mode = 'rest'; f.t = 0.3; } }
  else if (f.mode === 'rest') { if (f.t <= 0) { f.mode = 'idle'; f.t = 1.5; } }
}
/* a snake hanging from the roof: it watches, coils up, then drops down at you and draws back */
function snake(G, f, dt, dx, d) {
  if (f.len === undefined) f.len = 40;
  const ty = Math.floor((G.y - 20) / T), under = Math.abs(dx) < 46 && G.y > f.home.y && G.y - f.home.y < 320;
  f.dir = Math.sign(dx) || f.dir;
  if (f.mode === 'idle') { f.len += (40 - f.len) * Math.min(1, dt * 4); if (under && f.t <= 0 && ty >= 0) { f.mode = 'wind'; f.t = 0.55; f.reach = Math.min(260, Math.max(70, G.y - 6 - f.home.y)); G.events.push('hiss'); } }
  else if (f.mode === 'wind') { f.len += (26 - f.len) * Math.min(1, dt * 10); if (f.t <= 0) { f.mode = 'strike'; f.t = 0.5; } }
  else if (f.mode === 'strike') { f.len = Math.min(f.reach, f.len + 900 * dt); if (f.t <= 0) { f.mode = 'back'; f.t = 0.9; } }
  else if (f.mode === 'hurt' || f.mode === 'back') { f.len += (40 - f.len) * Math.min(1, dt * 3.5); if (f.t <= 0) { f.mode = 'idle'; f.t = 0.8; } }
  f.x = f.home.x; f.y = f.home.y + f.len; f.vx = f.vy = 0;
}
function flyer(G, f, dt, dx, dy, d) {
  const L = G.L;
  if (f.mode === 'idle') {
    const wx = f.home.x + Math.sin(G.t * 0.9 + f.id) * 50, wy = f.home.y + Math.sin(G.t * 2.4 + f.id * 2) * 14;
    f.vx = clamp((wx - f.x) * 2, -90, 90); f.vy = clamp((wy - f.y) * 3, -110, 110); f.dir = Math.sign(dx) || f.dir;
    if (d < 290 && f.t <= 0) { f.mode = 'wind'; f.t = 0.5; G.events.push('buzz'); }
  } else if (f.mode === 'wind') { f.vx *= Math.exp(-8 * dt); f.vy = -34; f.dir = Math.sign(dx) || f.dir; if (f.t <= 0) { const l = d || 1; f.vx = dx / l * 390; f.vy = dy / l * 390; f.mode = 'dive'; f.t = 0.75; } }
  else if (f.mode === 'dive') { if (f.t <= 0) { f.mode = 'back'; f.t = 1.2; } }
  else { f.vx = clamp((f.home.x - f.x) * 1.6, -150, 150); f.vy = clamp((f.home.y - f.y) * 1.6, -150, 150); if (f.t <= 0) { f.mode = 'idle'; f.t = 1; f.vx = f.vy = 0; } }
  if (moveX(L, f, f.vx * dt, f.hw, f.hh) && f.mode === 'dive') f.t = 0; if (moveY(L, f, f.vy * dt, f.hw, f.hh) && f.mode === 'dive') f.t = 0;
}
/* King Bumble, a very round and very cross frog: he leaps to land on you, shakes the floor, and spits */
function king(G, f, dx, dy) {
  if (f.mode === 'idle') {
    f.dir = Math.sign(dx) || f.dir;
    if (G.y <= Y(93) + 4 && (G.x > 14 * T || f.hp < f.max) && Math.abs(dx) < 820 && f.t <= 0) {
      const angry = f.hp <= f.max / 2; f.n = (f.n || 0) + 1;
      f.mode = f.n % 3 === 0 ? 'gulp' : 'wind'; f.t = angry ? 0.5 : 0.75; G.events.push('growl');
    }
  } else if (f.mode === 'wind') { f.dir = Math.sign(dx) || f.dir; if (f.t <= 0) { f.mode = 'leap'; f.t = 0.3; f.vy = -760; f.vx = clamp(dx / 0.86, -420, 420); G.events.push('hop'); } }
  else if (f.mode === 'leap') { if (f.onFloor && f.t <= 0) { f.mode = 'rest'; f.t = f.hp <= f.max / 2 ? 0.75 : 1.15; f.vx = 0; for (const d of [-1, 1]) G.waves.push({ x: f.x + d * 40, y: f.y, dir: d, t: 1.3 }); G.events.push('quake'); } }
  else if (f.mode === 'gulp') { f.dir = Math.sign(dx) || f.dir; if (f.t <= 0) { const n = f.hp <= f.max / 2 ? 4 : 3; for (let i = 0; i < n; i++) fireShot(G, f.x + f.dir * 34, f.y - 46, f.dir * (150 + i * 95), -330 + i * 25, 760, 'goo'); f.mode = 'rest'; f.t = 1.1; } }
  else if (f.mode === 'rest') { if (f.t <= 0) { f.mode = 'idle'; f.t = 0.35; } }
}
function shotsStep(G, dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; if (!s) continue; s.t -= dt; s.vy += (s.mine ? 120 : s.grav) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    let gone = s.t <= 0 || hits(G.L, s.x, s.y + 5, 5, 10);
    if (!gone && s.mine) { for (const f of G.foes) if (!f.gone && !f.dead && Math.abs(s.x - f.x) < f.hw + 7 && s.y > f.y - f.hh - 7 && s.y < f.y + 5) { f.hp -= 2; f.flash = 0.14; gone = true; G.events.push('hit'); if (f.hp <= 0) { f.dead = f.kind === 'king' ? 1.6 : 0.4; G.events.push('ko'); drop(G, f); if (f.kind === 'king') { G.bossDown = true; G.waves = []; G.events.push('crown'); } } break; } }
    else if (!gone && Math.abs(s.x - G.x) < HW + 6 && s.y > G.y - HH - 4 && s.y < G.y + 4) { gone = true; hurt(G, s.x - s.vx); }
    if (gone && G.shots[i] === s) { G.events.push('splat'); G.shots.splice(i, 1); }
  }
  for (let i = G.waves.length - 1; i >= 0; i--) {
    const w = G.waves[i]; if (!w) continue; w.t -= dt; w.x += w.dir * 330 * dt;
    if (Math.abs(w.x - G.x) < 16 && G.y > w.y - 20 && G.y <= w.y + 4) hurt(G, w.x - w.dir * 10);
    if (G.waves[i] === w && (w.t <= 0 || hits(G.L, w.x, w.y - 1, 6, 12))) G.waves.splice(i, 1);
  }
}
function touch(G) {
  const L = G.L, E = G.events;
  for (const v of L.vines) if (!G.vine || G.vine.v !== v) v.a = Math.sin(G.t * 1.3 + v.x) * 0.05;          /* (the rest sway) */
  if (G.mantle) return;
  for (const s of L.shrooms) if (G.vy >= 0 && Math.abs(G.x - s.x) < s.w / 2 + 6 && G.y > s.y - 24 && G.y < s.y + 4) { G.vy = -1000; G.y = s.y - 25; G.ground = false; G.canDash = true; G.dashT = 0; G.lock = 0; G.rag = 0; G.peak = G.y; G.state = 'air'; s.t = G.t; E.push('boing'); }
  for (const s of L.spikes) if (G.x + HW - 3 > s.x && G.x - HW + 3 < s.x + s.w && G.y > s.y + 6 && G.y - HH < s.y + s.h) { hurt(G); return; }
  for (let i = 0; i < L.bananas.length; i++) { const b = L.bananas[i]; if (!G.got.has(i) && Math.abs(G.x - b.x) < 22 && Math.abs(G.y - 20 - b.y) < 28) { G.got.add(i); G.bananas++; E.push('fruit'); } }
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const d = G.drops[i]; d.t -= 1 / 120; d.vy = Math.min(300, d.vy + 6); const ny = d.y + d.vy / 120;
    if (!hits(L, d.x, ny + 10, 6, 8)) d.y = ny; else d.vy = 0;
    if (Math.abs(G.x - d.x) < 24 && Math.abs(G.y - 20 - d.y) < 30 && G.hearts < HEARTS) { G.hearts++; G.drops.splice(i, 1); E.push('heart'); } else if (d.t <= 0) G.drops.splice(i, 1);
  }
  for (const f of L.fires) if (Math.abs(G.x - f.x) < 40 && Math.abs(G.y - f.y) < 40 && (G.camp.x !== f.x || G.camp.y !== f.y)) { G.camp = { x: f.x, y: f.y }; G.safe = { x: f.x, y: f.y }; G.hearts = HEARTS; E.push('camp'); }
  if (!G.won && (G.bossDown || G.noFoes) && Math.abs(G.x - L.goal.x) < 44 && Math.abs(G.y - L.goal.y) < 60) { G.won = true; E.push('won'); }
  if (G.y > L.h + 100) hurt(G);
}
const api = { T, W, TOP, HW, HH, K, Y, HEARTS, ROOMS, level, create, step, toCamp, solid, hits, blocked, nearHook, reach, hurt };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Hollow = api;
})(this);
