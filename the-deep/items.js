'use strict';
/* The Deep: things you can pick up, and what you can do with them. No drawing here, so it can be tested in Node.
   A thing is either in the world (it falls, bounces, rolls, floats or sinks), in your hands, or on your back. */
(function (root) {
const Deep = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Deep;
const { probe, cast, unstick, clamp } = Deep;

/* r size, weight (heavy things need both hands and slow you), bounce, floats, pack = fits in your backpack */
const TYPES = {
  rock:    { name: 'Rock',        r: 0.15, weight: 1,   bounce: 0.3,  floats: false, pack: true },
  boulder: { name: 'Big rock',    r: 0.34, half: 0.33, weight: 3,   bounce: 0.15, floats: false, pack: false },
  crystal: { name: 'Crystal',     r: 0.15, weight: 1,   bounce: 0.25, floats: false, pack: true },
  gold:    { name: 'Gold idol',   r: 0.2,  weight: 2,   bounce: 0.15, floats: false, pack: true },
  apple:   { name: 'Cave apple',  r: 0.13, weight: 0.5, bounce: 0.35, floats: true,  pack: true, eat: 0.55 },
  shroom:  { name: 'Glow shroom', r: 0.14, weight: 0.5, bounce: 0.3,  floats: true,  pack: true, eat: 0.3 },
  flare:   { name: 'Flare',       r: 0.12, weight: 0.5, bounce: 0.3,  floats: true,  pack: true, burns: 45 },
  lantern: { name: 'Lantern',     r: 0.18, weight: 1,   bounce: 0.2,  floats: false, pack: true },
  piton:   { name: 'Piton',       r: 0.13, weight: 0.5, bounce: 0.2,  floats: false, pack: true },
  ball:    { name: 'Beach ball',  r: 0.3,  weight: 0.5, bounce: 0.82, floats: true,  pack: false },
  crate:   { name: 'Crate',       r: 0.36, half: 0.32, weight: 3,   bounce: 0.12, floats: true,  pack: false },
  coil:    { name: 'Rope coil',   r: 0.19, weight: 1,   bounce: 0.15, floats: true,  pack: true },
  chest:   { name: 'Chest',       r: 0.45, weight: 9,   bounce: 0,    floats: false, pack: false, fixed: true },
  friend:  { name: 'Your friend', r: 0.42, weight: 3,  bounce: 0.2,  floats: true,  pack: false },
  bandage: { name: 'Bandage',     r: 0.11, weight: 0.5, bounce: 0.1,  floats: true,  pack: true, grip: 'cup', low: 0.06, wrap: 0.07, mine: 0.85 },
  tank:    { name: 'Air tank',    r: 0.17, weight: 1,   bounce: 0.1,  floats: false, pack: false, wear: 'tank', low: 0.17 },
  fins:    { name: 'Swim fins',   r: 0.19, weight: 0.5, bounce: 0.1,  floats: false, pack: false, wear: 'fins', low: 0.04 },
  buddy:   { name: 'Your buddy',  r: 0.42, weight: 3,   bounce: 0.2,  floats: true,  pack: false }
};
/* cup = sits on your open palm, fist = your fingers close round it, hang = dangles from your fingers.
   low = how far the drawn shape reaches below its middle, so it rests on things instead of hovering over them */
for (const [type, grip, low] of [['rock', 'cup', 0.12], ['crystal', 'cup', 0.165], ['gold', 'cup', 0.205], ['apple', 'cup', 0.105], ['ball', 'cup', 0.3], ['shroom', 'fist', 0.12], ['flare', 'fist', 0.036], ['piton', 'fist', 0.07], ['lantern', 'hang', 0.12], ['coil', 'hang', 0.1], ['boulder', null, 0.29], ['crate', null, 0.325], ['chest', null, 0.32]]) Object.assign(TYPES[type], { grip, low });
for (const [type, wrap, mine] of [['rock', 0.125, 0.6], ['crystal', 0.095, 0.62], ['gold', 0.09, 0.6], ['apple', 0.105, 0.68], ['ball', 0.29, 0.4], ['shroom', 0.042, 0.75], ['flare', 0.034, 0.95], ['piton', 0.027, 1], ['lantern', 0.012, 0.62], ['coil', 0.018, 0.62]]) Object.assign(TYPES[type], { wrap, mine });
const SLOTS = 4, REACH = 2.5;

function make(type, x, y, z) { return { type, x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, tumble: 0, where: 'world', rest: 0, burn: 0, lit: false, hitAt: 0 }; }
/* where the things start: most of them round the camp, the good ones far away */
const START = [['rock', -10.6, 1.2], ['rock', -9.8, 0.4], ['rock', -7.5, 4.2], ['boulder', -8.2, -1.6], ['apple', -11.2, 5.0], ['apple', -11.5, 5.4], ['apple', -19, -9], ['flare', -13.0, 4.4], ['flare', -12.8, 4.0],
  ['lantern', -12.1, 5.2], ['piton', -12.0, 3.0], ['piton', -11.6, 2.7], ['piton', -11.2, 3.1], ['ball', -8.4, 6.4], ['crate', -14.8, 2.6], ['shroom', -17.5, -11.4], ['shroom', -5, 11], ['crystal', -23, -4], ['crystal', 3, -15], ['crystal', 14, 12],
  ['gold', 23, -3.2], ['coil', -12.4, 1.6], ['coil', -9.6, 5.4], ['rock', -46, 8], ['shroom', -52, -2], ['apple', -16, -34], ['crystal', 2, -40], ['ball', 48, 9], ['rock', 25, 2], ['apple', 27, -5], ['crystal', -27, 8]];
/* for now the only thing in the game is the bandage (the user has a new idea for items): every other thing is kept
   out of the world and out of the chests. (The kinds themselves still exist, so bringing one back is one word here) */
const KEPT = ['bandage'];
/* spots: given for the way down, left out for the sandbox */
function create(spots) {
  const number = l => { l.forEach((it, n) => { it.id = String(n); }); return l; };
  if (spots) { spots = spots.filter(q => KEPT.includes(q[0]) || q[0] === 'chest').map(q => (q[0] === 'chest' ? [q[0], q[1], q[2], q[3], ['bandage']] : q)); return { list: number(spots.map(([type, x, y, z, loot]) => { const it = make(type, x, y + (type === 'chest' ? 0.34 : TYPES[type].r + 0.05), z); if (type === 'chest') { it.loot = loot || []; it.open = 0; it.rest = 9; } return it; })), hand: null, pack: new Array(SLOTS).fill(null), pitons: [], focus: null, charge: 0, eating: 0, events: [], was: {} }; }
  const list = START.filter(q => KEPT.includes(q[0])).concat([['bandage', -11.4, 4.6], ['bandage', -10.4, 2.4], ['bandage', -17.5, -9.5]]).map(([type, x, z]) => { const t = cast(x, 9, z, 0, -1, 0, 30), y = t < 0 ? 2 : 9 - t; return make(type, x, y + TYPES[type].r + 0.05, z); });
  list.push(make('buddy', -12.6, 2.4, 4.6));
  /* chests, each in a place you have to get to: [x, z, look from this height, what is inside] */
  for (const [x, z, from, loot] of [[-20.5, 15.5, 6, ['flare', 'coil', 'apple']], [55, 3, 12, ['gold', 'lantern', 'flare']], [-49.5, 3.5, 12, ['coil', 'crystal', 'apple']], [4.5, -43, 12, ['gold', 'piton', 'piton']], [19, -2, -5, ['gold', 'coil', 'lantern']]]) {
    const t = cast(x, from, z, 0, -1, 0, 30), c = make('chest', x, (t < 0 ? 2 : from - t) + 0.34, z); c.loot = ['bandage']; c.open = 0; c.rest = 9; list.push(c);
  }
  number(list);
  return { list, hand: null, pack: new Array(SLOTS).fill(null), pitons: [], focus: null, charge: 0, eating: 0, events: [], was: {} };
}

/* one thing falling about */
function body(G, I, it, dt) {
  const T = TYPES[it.type], r = T.r;
  if (it.rest > 0.7) return;
  const WATER = Deep.sea(it.x, it.y, it.z), wet = it.y < WATER;
  if (wet) {
    it.vy += (T.floats ? 9 * clamp((WATER - it.y) / (r * 1.2), 0, 1.6) - 6 : -4.5) * dt;
    const drag = Math.exp(-(T.floats ? 2.2 : 2.6) * dt); it.vx *= drag; it.vz *= drag; it.vy *= Math.exp(-2.4 * dt);
  } else it.vy -= 17 * dt;
  let flatness = 0;
  const sp = Math.hypot(it.vx, it.vy, it.vz), n = Math.max(1, Math.ceil(sp * dt / (r * 0.6))), h = dt / n; let touching = false;
  for (let i = 0; i < n; i++) {
    const before = it.y;
    it.x += it.vx * h; it.y += it.vy * h; it.z += it.vz * h;
    if (before >= WATER && it.y < WATER && it.vy < -2.5) { I.events.push({ e: 'plop', x: it.x, z: it.z, big: clamp(r * 3, 0.3, 1.2) }); it.vy *= 0.5; }
    for (let k = 0; k < 2; k++) {
      const s = probe(it.x, it.y, it.z); if (s.d >= r) break;
      const push = r - s.d; it.x += s.nx * push; it.y += s.ny * push; it.z += s.nz * push; touching = touching || s.ny > 0.4; flatness = Math.max(flatness, s.ny);
      const into = it.vx * s.nx + it.vy * s.ny + it.vz * s.nz;
      if (into < 0) {
        const b = into < -2 ? T.bounce : 0; it.vx -= s.nx * into * (1 + b); it.vy -= s.ny * into * (1 + b); it.vz -= s.nz * into * (1 + b);
        if (into < -3) { I.events.push({ e: 'thud', x: it.x, y: it.y, z: it.z, hard: clamp(-into / 12, 0.2, 1) }); it.spin = (into * 0.8) * (it.vx > 0 ? 1 : -1); }
      }
    }
  }
  { const q = { x: it.x, y: it.y - r, z: it.z }, w = { x: 0, y: it.vy, z: 0 }; if (unstick(q, w, r, r * 2)) { touching = true; flatness = 1; it.vy = 0; } it.x = q.x; it.y = q.y + r; it.z = q.z; }
  if (touching) { const f = Math.exp(-(it.type === 'ball' ? 0.5 : 5) * dt); it.vx *= f; it.vz *= f; }
  /* on anything short of steep, a slow thing stops where it is instead of creeping down into the dips */
  if (touching && flatness > 0.72 && it.type !== 'ball' && Math.hypot(it.vx, it.vy, it.vz) < 1) it.vx = it.vy = it.vz = 0;
  it.yaw += it.spin * dt; it.tumble += Math.hypot(it.vx, it.vz) * dt / r; it.spin *= Math.exp(-(touching ? 4 : 0.4) * dt);
  if (!(touching || (wet && T.floats)) || Math.hypot(it.vx, it.vy, it.vz) > 0.25) it.rest = 0; else if (!wet) it.rest += dt;
  if (it.y < (Deep.way ? Deep.way.BOTTOM - 30 : -12.5) || !isFinite(it.x + it.y + it.z)) Object.assign(it, { x: -12, y: 3, z: 3, vx: 0, vy: 0, vz: 0 });
}
/* what a flying thing does to the shark and your buddy */
function hits(G, I, it) {
  const sp = Math.hypot(it.vx, it.vy, it.vz); if (sp < 4 || G.t - it.hitAt < 0.6) return;
  const s = G.shark;
  if (Math.hypot(s.x - it.x, s.y - it.y, s.z - it.z) < TYPES[it.type].r + 1.1) { it.hitAt = G.t; it.vx *= -0.3; it.vy *= -0.2; it.vz *= -0.3; s.mode = 'leave'; s.timer = 5; s.anger = 0; I.events.push({ e: 'bonk', who: 'shark', x: it.x, y: it.y, z: it.z }); }
  const b = I.list.find(o => o.type === 'buddy' && o.where === 'world' && o !== it);
  if (b && Math.hypot(b.x - it.x, b.y + 0.4 - it.y, b.z - it.z) < TYPES[it.type].r + 0.6) { it.hitAt = G.t; b.vx += it.vx * 0.4; b.vz += it.vz * 0.4; b.vy = 4; b.rest = 0; b.spin = 9; it.vx *= -0.25; it.vz *= -0.25; I.events.push({ e: 'bonk', who: 'buddy', x: it.x, y: it.y, z: it.z }); }
}

/* the thing you are looking at and could reach */
function focusOf(G, I, inp) {
  const p = G.p, ex = p.x, ey = p.y + 1.45, ez = p.z, cp = Math.cos(inp.pitch || 0), dx = -Math.sin(inp.yaw || 0) * cp, dy = Math.sin(inp.pitch || 0), dz = -Math.cos(inp.yaw || 0) * cp;
  let best = null, score = 0;
  for (const it of I.friends ? I.list.concat(I.friends) : I.list) {
    if (it.where !== 'world' || it.open > 0) continue;
    const ox = it.x - ex, oy = it.y - ey, oz = it.z - ez, d = Math.hypot(ox, oy, oz), feet = Math.hypot(it.x - p.x, it.y - p.y - 0.3, it.z - p.z);
    if (d > REACH + TYPES[it.type].r && feet > 1.2) continue;
    const look = (ox * dx + oy * dy + oz * dz) / (d || 1);
    if (look < 0.55 && feet > 0.9) continue;
    const wall = cast(ex, ey, ez, ox / d, oy / d, oz / d, Math.max(0, d - TYPES[it.type].r - 0.35)); if (wall >= 0) continue;
    const s = look * 2 - d * 0.3; if (s > score || !best) { best = it; score = s; }
  }
  return best;
}

const free = I => I.pack.indexOf(null);
/* let go of what you hold, in front of you */
function release(G, I, inp, speed, up) {
  const it = I.hand; if (!it) return null;
  const friend = it.type === 'friend';
  const p = G.p, cp = Math.cos(inp.pitch || 0), dx = -Math.sin(inp.yaw || 0) * cp, dy = Math.sin(inp.pitch || 0), dz = -Math.cos(inp.yaw || 0) * cp, r = TYPES[it.type].r;
  let x = p.x, y = p.y + 1.15, z = p.z;
  for (let t = 0.15; t <= 0.85; t += 0.1) { const nx = p.x + dx * t, ny = p.y + 1.15 + dy * t, nz = p.z + dz * t, s = probe(nx, ny, nz); if (s.d < r * 0.9) break; x = nx; y = ny; z = nz; }
  Object.assign(it, { where: 'world', x, y, z, vx: dx * speed + G.v.x * 0.6, vy: dy * speed + up + Math.max(0, G.v.y) * 0.4, vz: dz * speed + G.v.z * 0.6, rest: 0, spin: speed * 0.9, hitAt: 0 });
  I.hand = null; I.charge = 0; I.eating = 0;
  if (friend) I.events.push({ e: 'toss', who: it.who, x: it.x, y: it.y, z: it.z, vx: it.vx, vy: it.vy, vz: it.vz });
  return it;
}
/* the lid swings up and what was inside hops out */
function open(G, I, c) {
  c.open = 0.001; I.events.push({ e: 'open', x: c.x, y: c.y, z: c.z });
  const to = Math.atan2(G.p.x - c.x, G.p.z - c.z);
  c.loot.forEach((type, i) => { const a = to + (i - (c.loot.length - 1) / 2) * 0.6, it = make(type, c.x, c.y + 0.55, c.z); it.vx = Math.sin(a) * 1.7; it.vz = Math.cos(a) * 1.7; it.vy = 4.2; it.spin = 5; I.list.push(it); });
}
function take(G, I, it) {
  if (it.type === 'chest') { open(G, I, it); return; }
  if (TYPES[it.type].wear) { G[TYPES[it.type].wear] = true; it.where = 'used'; I.events.push({ e: 'wear', type: it.type }); return; }          /* goes straight on */
  const friend = it.type === 'friend' ? it.who : null;
  if (I.hand) {
    const i = free(I);
    if (TYPES[I.hand.type].pack && i >= 0) { I.hand.where = 'pack'; I.pack[i] = I.hand; I.hand = null; } else release(G, I, { yaw: G.face, pitch: -0.3 }, 1, 0.5);
  }
  if (friend) { it = make('friend', it.x, it.y, it.z); it.who = friend; I.events.push({ e: 'carry', who: friend }); }
  it.where = 'hand'; it.rest = 0; it.spin = 0; I.hand = it; I.charge = 0; I.events.push({ e: 'pick', type: it.type });
}
/* 1-4: swap what is in your hands with that pocket */
function swap(G, I, i) {
  if (i < 0 || i >= SLOTS) return;
  if (I.hand && !TYPES[I.hand.type].pack) { I.events.push({ e: 'no', why: 'Too big for the backpack' }); return; }
  const a = I.hand, b = I.pack[i];
  if (a) a.where = 'pack'; if (b) b.where = 'hand';
  I.pack[i] = a; I.hand = b; I.charge = 0; I.eating = 0; if (a || b) I.events.push({ e: 'stow' });
}
/* F: whatever the thing in your hands is for */
function use(G, I, inp) {
  const it = I.hand; if (!it) return;
  const T = TYPES[it.type];
  if (T.eat) { if (I.eating <= 0) { I.eating = 0.001; I.events.push({ e: 'munch' }); } }
  else if (it.type === 'coil') {
    const p = G.p, cp = Math.cos(inp.pitch || 0), dx = -Math.sin(inp.yaw || 0) * cp, dy = Math.sin(inp.pitch || 0), dz = -Math.cos(inp.yaw || 0) * cp, t = cast(p.x, p.y + 1.45, p.z, dx, dy, dz, 18);
    if (t < 0) { I.events.push({ e: 'no', why: 'Aim at rock high up' }); return; }
    const hx = p.x + dx * t, hy = p.y + 1.45 + dy * t, hz = p.z + dz * t, s = probe(hx, hy, hz);
    /* it hooks on and hangs a little way out from the rock, so you can climb it */
    const x = hx + s.nx * 0.75, y = hy + (s.ny < -0.5 ? s.ny * 0.5 : 1.3), z = hz + s.nz * 0.75;
    const down = cast(x, y, z, 0, -1, 0, 18), len = Math.min(16, (down < 0 ? 18 : down) - 0.25);
    if (probe(x, y, z).d < 0.2 || len < 2.4) { I.events.push({ e: 'no', why: 'Too low to hang a rope there' }); return; }
    G.ropes.push({ x, y, z, len, hx, hy, hz }); it.where = 'used'; I.hand = null; I.events.push({ e: 'hook', x: hx, y: hy, z: hz });
  }
  else if (it.type === 'flare') { if (!it.lit) { it.lit = true; it.burn = T.burns; I.events.push({ e: 'light' }); } }
  else if (it.type === 'bandage') {          /* (also reached straight from your pack when you are hurt) */
    /* a hurt friend within reach first, otherwise yourself */
    const friend = (G.others || []).find(o => o.hurt && Math.hypot(o.x - G.p.x, o.y - G.p.y, o.z - G.p.z) < 2.4);
    if (friend) { it.where = 'used'; I.hand = null; I.events.push({ e: 'mend', who: friend.id }); }
    else if (G.hurt || G.lamps < 3) { if (I.eating <= 0) { I.eating = 0.001; I.events.push({ e: 'wrap' }); } }
    else I.events.push({ e: 'no', why: 'Nobody needs bandaging' });
  }
  else if (it.type === 'piton') {
    const p = G.p, cp = Math.cos(inp.pitch || 0), dx = -Math.sin(inp.yaw || 0) * cp, dy = Math.sin(inp.pitch || 0), dz = -Math.cos(inp.yaw || 0) * cp;
    const t = cast(p.x, p.y + 1.45, p.z, dx, dy, dz, 2.2);
    if (t < 0) { I.events.push({ e: 'no', why: 'Look at a wall close by' }); return; }
    const x = p.x + dx * t, y = p.y + 1.45 + dy * t, z = p.z + dz * t, s = probe(x, y, z);
    if (Math.abs(s.ny) > 0.65) { I.events.push({ e: 'no', why: 'Pitons only go in walls' }); return; }
    I.pitons.push({ x, y, z, nx: s.nx, ny: s.ny, nz: s.nz }); it.where = 'used'; I.hand = null; I.events.push({ e: 'hammer', x, y, z });
  }
}
/* how much slower the things you carry make you */
function load(I) { let w = I.hand ? TYPES[I.hand.type].weight : 0; for (const it of I.pack) if (it) w += TYPES[it.type].weight * 0.4; return clamp(1 - Math.max(0, w - 1) * 0.07, 0.65, 1); }

/* inp: take (E), throwing (held mouse), drop (Q), use (F), slot (0-3 or -1), yaw, pitch */
function step(G, I, inp, dt) {
  dt = Math.min(dt, 0.05); I.events.length = 0;
  const hit = k => inp[k] && !I.was[k], let_go = k => !inp[k] && I.was[k];
  if (I.hand && G.events.includes('chomp')) { release(G, I, inp, 2, 2); I.events.push({ e: 'drop' }); }
  /* eaten: everything in your backpack spills out where it happened */
  if (G.events.includes('dead')) I.pack.forEach((it, i) => { if (it) { Object.assign(it, { where: 'world', x: G.p.x, y: G.p.y + 0.8, z: G.p.z, vx: Math.cos(i * 1.7) * 1.5, vy: 2, vz: Math.sin(i * 1.7) * 1.5, rest: 0 }); I.pack[i] = null; } });
  I.focus = G.state === 'climb' || G.state === 'rope' || G.state === 'down' || G.state === 'carried' || G.state === 'dead' ? null : focusOf(G, I, inp);
  if (hit('take') && I.focus) take(G, I, I.focus);
  if (inp.slot >= 0 && inp.slot !== I.was.slot) swap(G, I, inp.slot);
  if (hit('drop') && I.hand) { release(G, I, inp, 1.2, 0.6); I.events.push({ e: 'drop' }); }
  if (hit('use')) {
    if (G.hurt && !I.hand) { const i = I.pack.findIndex(q => q && q.type === 'bandage'); if (i >= 0) { I.hand = I.pack[i]; I.pack[i] = null; I.hand.where = 'hand'; } }          /* hurt: straight to your bandage */
    use(G, I, inp);
  }
  /* wind up and throw: the longer you hold, the further it goes */
  if (I.hand && inp.throwing) I.charge = Math.min(1, I.charge + dt / 0.9);
  else if (I.hand && let_go('throwing') && I.charge > 0) { const T = TYPES[I.hand.type], k = I.charge, strong = T.weight >= 3 ? 0.55 : T.weight >= 2 ? 0.75 : 1; release(G, I, inp, (5 + 13 * k) * strong, 1.2 + k * 1.4); I.events.push({ e: 'throw', k }); }
  else I.charge = 0;
  if (I.eating > 0 && !I.hand) I.eating = 0;
  if (I.eating > 0) {
    I.eating += dt;
    /* winding your own bandage on takes a while, and you cannot do it swimming */
    if (I.hand && I.hand.type === 'bandage') { if (I.eating >= 6.5) { G.mend = true; I.hand.where = 'used'; I.hand = null; I.eating = 0; } }
    else if (I.eating >= 1.3 && I.hand && TYPES[I.hand.type].eat) { G.bite = true; G.stamina = Math.min(1, G.stamina + TYPES[I.hand.type].eat); I.hand.where = 'used'; I.hand = null; I.eating = 0; I.events.push({ e: 'ate' }); }
  }
  /* your hands are needed for climbing, ropes, and a hard fall: things go in the backpack, or on the floor */
  if (I.hand && (G.state === 'climb' || G.state === 'rope' || G.state === 'down' || G.state === 'carried' || G.state === 'dead')) {
    const i = free(I);
    if (TYPES[I.hand.type].pack && i >= 0 && G.state !== 'down') { I.hand.where = 'pack'; I.pack[i] = I.hand; I.hand = null; I.events.push({ e: 'stow' }); I.eating = 0; }
    else { I.eating = 0; release(G, I, { yaw: G.face, pitch: -0.2 }, 1.5, 1); I.events.push({ e: 'drop' }); }
  }
  for (const it of I.list) {
    if (it.lit && it.burn > 0) { it.burn -= dt; if (it.burn <= 0) { it.lit = false; it.where === 'hand' && (I.hand = null); const i = I.pack.indexOf(it); if (i >= 0) I.pack[i] = null; it.where = 'used'; } }
    if (it.type === 'chest') { if (it.open > 0) it.open = Math.min(1, it.open + dt * 2.2); continue; }
    if (it.where === 'world') { if (Math.hypot(it.x - G.p.x, it.z - G.p.z) < 40 && Math.abs(it.y - G.p.y) < 30 && (!I.sim || I.sim(it))) { body(G, I, it, dt); hits(G, I, it); } }          /* far-off things sleep until you are near */
    else if (it.where === 'hand') { const p = G.p; it.x = p.x - Math.sin(G.face) * 0.5; it.y = p.y + 1.1; it.z = p.z - Math.cos(G.face) * 0.5; }
  }
  /* two things cannot share a spot: the lighter one gives way */
  const who = [G.p].concat(G.others || []);          /* (only what is near somebody: comparing all of them was most of the work each frame) */
  const loose = I.list.filter(i => i.where === 'world' && (!I.sim || I.sim(i) || TYPES[i.type].fixed) && who.some(p => Math.abs(i.x - p.x) < 40 && Math.abs(i.z - p.z) < 40 && Math.abs(i.y - (p.y === undefined ? i.y : p.y)) < 30));
  for (let i = 0; i < loose.length; i++) for (let j = i + 1; j < loose.length; j++) {
    const a = loose[i], b = loose[j], A = TYPES[a.type], B = TYPES[b.type], min = (A.half || A.r) + (B.half || B.r), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    if (Math.abs(dx) >= min || Math.abs(dz) >= min || Math.abs(dy) >= min) continue;
    const flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy); if (d >= min) continue;
    /* sideways, so a pile does not fire things into the air */
    const nx = flat > 1e-3 ? dx / flat : Math.cos(i), nz = flat > 1e-3 ? dz / flat : Math.sin(i), push = Math.sqrt(Math.max(0, min * min - dy * dy)) - flat, wa = A.fixed ? 0 : B.fixed ? 1 : B.weight / (A.weight + B.weight);
    if (push <= 0.001) continue;
    a.x -= nx * push * wa; a.z -= nz * push * wa; b.x += nx * push * (1 - wa); b.z += nz * push * (1 - wa); if (push > 0.03) { a.rest = 0; b.rest = 0; }
  }
  /* big things lying about are solid: you shove them out of the way */
  for (const it of I.list) {
    if (it.where !== 'world') continue;
    const r = TYPES[it.type].r; if (r < 0.25 || Math.abs(it.x - G.p.x) > 40 || Math.abs(it.z - G.p.z) > 40) continue;
    const dx = it.x - G.p.x, dz = it.z - G.p.z, d = Math.hypot(dx, dz), min = r + 0.36;
    if (TYPES[it.type].fixed) { if (d < min && G.p.y < it.y + 0.3 && G.p.y > it.y - 1.4) { G.p.x -= dx / (d || 1) * (min - d); G.p.z -= dz / (d || 1) * (min - d); } continue; }
    if (d < min && it.y > G.p.y - r && it.y < G.p.y + 1.5) { if (I.claim && !I.sim(it)) I.claim(it); const k = (min - d) / (d || 1); it.x += dx * k; it.z += dz * k; const push = TYPES[it.type].weight >= 3 ? 1 : 3; it.vx += dx / (d || 1) * push * (0.4 + Math.hypot(G.v.x, G.v.z) * 0.3); it.vz += dz / (d || 1) * push * (0.4 + Math.hypot(G.v.x, G.v.z) * 0.3); it.rest = 0; }
  }
  /* hanging near a piton gets your strength back */
  if (G.state === 'climb') for (const q of I.pitons) if (Math.hypot(q.x - G.p.x, q.y - G.p.y - 1, q.z - G.p.z) < 1.2) { G.stamina = Math.min(1, G.stamina + dt * 0.45); break; }
  I.was = { take: !!inp.take, drop: !!inp.drop, use: !!inp.use, throwing: !!inp.throwing, slot: inp.slot };
}

const DeepItems = { TYPES, KEPT, SLOTS, make, create, step, load, take, release, swap };
if (typeof module !== 'undefined' && module.exports) module.exports = DeepItems; else root.DeepItems = DeepItems;
})(this);
