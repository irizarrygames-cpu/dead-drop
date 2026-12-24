/* Snowbound Salvage rules. No DOM, so tools/snowbound-test.js can play it in Node.
   u = how far up the mountain (u = -z). Camp is u < 14, the stream is at u 20-28, the summit at u = TOP. */
(function (root) {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const i = Math.floor(x), k = Math.floor(z), fx = x - i, fz = z - k, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, k), b = hash(i + 1, k), c = hash(i, k + 1), d = hash(i + 1, k + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const PEAKS = [
  { name: 'Bunny Ridge', top: 230, wait: 150, wave: 9, loot: 26, yetis: 1, need: 0 },
  { name: 'Grumpy Peak', top: 320, wait: 180, wave: 10.5, loot: 34, yetis: 2, need: 1500 },
  { name: 'The Widowmaker', top: 420, wait: 220, wave: 10.8, loot: 44, yetis: 3, need: 5000 }
];
const ITEMS = [
  { key: 'one', name: 'banana', val: 40, size: 1 }, { key: 'bunch', name: 'banana bunch', val: 90, size: 1 },
  { key: 'stalk', name: 'giant stalk', val: 180, size: 1 }, { key: 'crate', name: 'banana crate', val: 450, size: 2 },
  { key: 'gold', name: 'GOLDEN BANANA', val: 900, size: 3 }
];
const SHOP = [
  { key: 'sled', name: 'Faster sled', cost: [400, 1200, 2600] }, { key: 'bag', name: 'Bigger bag', cost: [300, 900, 2000] },
  { key: 'traps', name: 'More traps', cost: [350, 900, 1700] },
  { key: 'boots', name: 'Mud boots', cost: [250, 800, 1800] }, { key: 'helmet', name: 'Silly helmet', cost: [500, 1500] }
];
/* the shape of this run's mountain: how the track winds, where the lumps and the jumps are */
let V = null;
function reseed(seed, top = 420) {
  const R = rng(seed), V0 = { a1: 7 + R() * 9, f1: 0.014 + R() * 0.012, p1: R() * 6.28, a2: R() * 6, f2: 0.035 + R() * 0.025, p2: R() * 6.28, ox: R() * 900, oz: R() * 900, ramps: [] };
  V = V0;
  V.ledges = []; for (let u = 72 + R() * 16; u < top - 24; u += 44 + R() * 30) V.ledges.push({ u, h: 1.9 + R() * 0.9 });
  for (let u = 80 + R() * 20; u < top - 30; u += 30 + R() * 34) V.ramps.push({ u, dx: (R() - 0.5) * 11, w: 3.2 + R() * 2, h: 1.3 + R() * 1.4 });
  return V;
}
const path = z => (Math.sin(z * V.f1 + V.p1) * V.a1 + Math.sin(z * V.f2 + V.p2) * V.a2) * smooth(30, 90, -z);
/* a kicker: rises as you come down to it, then drops away */
function ramp(x, u) {
  let y = 0;
  for (const r of V.ramps) { const du = u - r.u; if (du < -1.2 || du > 8) continue; const dx = Math.abs(x - path(-r.u) - r.dx); if (dx > r.w) continue;
    y += r.h * (du >= 0 ? smooth(8, 0, du) : smooth(-1.2, 0, du)) * smooth(r.w, r.w * 0.55, dx); }
  return y;
}
function height(x, z) {
  const u = -z, side = Math.abs(x - path(z));
  let y = u < 34 ? 0 : (u - 34) * 0.46 * (u < 60 ? smooth(34, 60, u) : 1);
  y += (noise(x * 0.07 + V.ox, z * 0.07 + V.oz) * 3.6 + noise(x * 0.19 + V.oz, z * 0.19) * 0.9 - 2.2) * smooth(34, 70, u);
  if (u > 60) { y += ramp(x, u); for (const l of V.ledges) if (u > l.u) y += l.h * smooth(l.u, l.u + 1.3, u); }
  y += Math.pow(Math.max(side - 26, 0), 1.25) * 0.55 * smooth(10, 50, u) + Math.pow(Math.max(Math.abs(x) - 30, 0), 1.2) * 0.35;
  y -= 1.3 * smooth(18, 21, u) * (1 - smooth(27, 30, u));          /* the stream */
  return y;
}
const WATER = -0.35;
function rng(seed) { let s = (seed % 2147483646) + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function forest(peak, seed = 77 + peak) {
  const R = rng(seed), trees = [], rocks = [], top = PEAKS[peak].top;
  for (let u = -40; u < top + 90; u += 3.4) for (let k = -16; k <= 16; k++) {
    const x = k * 5.2 + (R() - 0.5) * 4, z = -(u + (R() - 0.5) * 3), side = Math.abs(x - path(z));
    if (u > 17 && u < 31) continue;          /* the stream stays clear */
    if (u <= 17 ? Math.abs(x) < 24 && u > -14 : side < 17) continue;
    if (R() < (side < 24 ? 0.16 : 0.34)) trees.push({ x, z, s: 0.8 + R() * 0.9, r: 0.7 });
  }
  for (let i = 0; i < top / 9; i++) {
    const u = 45 + R() * (top - 90), z = -u, x = path(z) + (R() - 0.5) * 30;
    if (i % 3) rocks.push({ x, z, s: 0.55 + R() * 0.6 }); else trees.push({ x, z, s: 0.8 + R() * 0.5, r: 0.7 });
  }
  return { trees, rocks };
}

function hero(name, col, x, z, bot) {
  return { name, col, bot, x, z, y: height(x, z), vx: 0, vz: 0, vy: 0, yaw: Math.PI, ground: true, sled: false, tumble: 0, safe: 0, lean: 0, trick: 0, airT: 0, rise: 0, bag: [], walk: 0, say: '', sayT: 0, spin: 0 };
}
function create(seed) {
  reseed(seed || 1);
  const g = { seed: seed || 1, peak: 0, money: 0, earned: 0, runs: 0, up: { sled: 0, bag: 0, boots: 0, helmet: 0, traps: 0 }, traps: [], flows: [], trapsLeft: 0, clock: 0, phase: 'camp', t: 0, events: [],
    you: null, pals: [], loot: [], yetis: [], wave: null, timer: 0, world: forest(0), stamp: 1 };
  toCamp(g);
  return g;
}
function toCamp(g) {
  g.phase = 'camp'; g.wave = null; g.loot = []; g.yetis = [];
  g.you = hero('YOU', 0, 0, -6, false); g.you.yaw = 0;
  g.pals = [hero('MIA', 1, -1.6, -5.4, true), hero('JAY', 2, 1.6, -5.4, true)]; for (const p of g.pals) p.yaw = 0;
}
const size = c => c.bag.reduce((a, i) => a + ITEMS[i].size, 0);
const room = g => 4 + g.up.bag * 2;
const value = c => c.bag.reduce((a, i) => a + ITEMS[i].val, 0);
function say(c, text) { c.say = text; c.sayT = 1.8; }

/* up the lift: a new run from the top */
function ride(g) {
  if (g.phase !== 'camp') return false;
  const P = PEAKS[g.peak], R = rng(g.seed * 31 + g.runs * 977 + g.peak);
  g.phase = 'run'; g.runs++; g.clock = 0;
  const land = g.seed * 131 + g.runs * 7919 + g.peak; reseed(land, P.top); g.world = forest(g.peak, land + 5); g.stamp++; g.land = land; g.timer = P.wait; g.wave = null; g.loot = [];
  for (let i = 0; i < P.loot; i++) {
    const high = R(), u = 55 + high * (P.top - 60), z = -u, x = path(z) + (R() - 0.5) * 34, r = R() + high * 0.55;
    g.loot.push({ x, z, type: r > 1.4 ? 4 : r > 1.15 ? 3 : r > 0.8 ? 2 : r > 0.4 ? 1 : 0, got: false, air: 0 });
  }
  const top = -40, crew = [g.you, ...g.pals];
  crew.forEach((c, i) => { c.x = path(top) + [0, -3, 3][i]; c.z = top; c.y = height(c.x, c.z); c.vx = c.vz = c.vy = 0; c.bag = []; c.sled = false; c.tumble = 0; c.yaw = Math.PI; c.ground = true; c.left = false; c.done = false; c.buried = false; c.greed = 2 + R() * 3; });
  { const u = P.top - 10; g.loot.push({ x: path(-u), z: -u, type: 4, got: false, air: 0, prize: true }); }
  g.traps = []; g.trapsLeft = 2 + g.up.traps; g.flows = []; g.flowT = 2;
  g.yetis = []; for (let i = 0; i < P.yetis; i++) { const z = -(P.top * (0.32 + 0.22 * i)); g.yetis.push({ x: path(z) + (R() - 0.5) * 20, z, y: height(path(z), z), yaw: 0, walk: 0, cool: 0, roar: 0, home: z }); }
  say(g.pals[0], 'up we go!'); g.events.push({ k: 'ride' });
  return true;
}
function buy(g, i) {
  const it = SHOP[i]; if (!it || g.phase !== 'camp') return false;
  const lv = g.up[it.key], cost = it.cost[lv]; if (cost === undefined || g.money < cost) return false;
  g.money -= cost; g.up[it.key]++; g.events.push({ k: 'buy' }); return true;
}
function pickPeak(g, i) {
  if (g.phase !== 'camp' || !PEAKS[i] || g.earned < PEAKS[i].need) return false;
  g.peak = i; g.stamp++; return true;
}

function tumble(g, c, vx, vz, why) {
  if (c.tumble > 0 || c.safe > 0) return;
  c.tumble = g.up.helmet && c === g.you ? 1.6 - g.up.helmet * 0.4 : 1.6; c.safe = c.tumble + 1.2; c.sled = false;
  c.vx = vx; c.vz = vz; c.vy = 7; c.ground = false;
  const drop = c === g.you && g.up.helmet > 1 ? 0 : 1;
  for (let i = 0; i < drop && c.bag.length; i++) {
    const type = c.bag.pop(), a = hash(g.t, c.x) * 6.283;
    g.loot.push({ x: c.x + Math.cos(a) * 3, z: c.z + Math.sin(a) * 3, type, got: false, air: 1 });
  }
  say(c, why === 'yeti' ? 'NOT THE FACE!' : why === 'tree' ? 'oof. tree.' : why === 'mud' ? 'blegh MUD' : 'AAAAAA');
  g.events.push({ k: why || 'bonk', x: c.x, y: c.y, z: c.z, you: c === g.you });
}

/* one body for everybody: in = { x, z (world wish), jump, brake } */
function move(g, c, input, dt) {
  c.sayT -= dt; if (c.sayT <= 0) c.say = '';
  c.safe = Math.max(0, c.safe - dt);
  if (!c.sled) { c.lean = 0; c.trick = 0; }
  const gy = height(c.x, c.z), e = 0.6;
  const sx = (height(c.x + e, c.z) - height(c.x - e, c.z)) / (2 * e), sz = (height(c.x, c.z + e) - height(c.x, c.z - e)) / (2 * e);
  const wet = gy < WATER - 0.1 && c.y < WATER;
  if (c.tumble > 0) {
    c.tumble -= dt; c.spin += dt * 13; c.vx -= c.vx * 1.2 * dt; c.vz -= c.vz * 1.2 * dt;
  } else if (c.sled) {
    c.spin = 0;
    if (!c.ground && input.trick) c.trick += input.trick * dt * 8.5;
    const top = 25 + g.up.sled * 4 * (c === g.you ? 1 : 0.5), heavy = 1 - size(c) * 0.035;
    if (c.ground) { c.vx -= sx * 21 * dt; c.vz -= sz * 21 * dt; }
    let sp = Math.hypot(c.vx, c.vz);
    const ml = Math.hypot(input.x, input.z);
    if (ml > 0.2 && c.ground) {          /* lean: swing the way you are going towards the stick */
      if (sp < 5) { c.vx += input.x / ml * 9 * dt; c.vz += input.z / ml * 9 * dt; }
      else { let d = Math.atan2(input.x, input.z) - Math.atan2(c.vx, c.vz); d = Math.atan2(Math.sin(d), Math.cos(d));
        c.lean += (clamp(d, -1, 1) - c.lean) * Math.min(1, dt * 7);
        const turn = c.lean * 2.7 * heavy * dt, cs = Math.cos(turn), sn = Math.sin(turn), vx = c.vx; c.vx = vx * cs + c.vz * sn; c.vz = -vx * sn + c.vz * cs; }
    }
    if (c.ground) { const f = input.brake ? 2.4 : wet ? 0.7 : 0.07; if (ml <= 0.2) c.lean *= 1 - Math.min(1, dt * 6); c.vx -= c.vx * f * dt; c.vz -= c.vz * f * dt; }
    sp = Math.hypot(c.vx, c.vz); if (sp > top) { c.vx *= top / sp; c.vz *= top / sp; }
    if (sp > 1.5) c.yaw = Math.atan2(c.vx, c.vz);
  } else {
    c.spin = 0;
    const speed = (7.2 + g.up.boots * 0.9 * (c === g.you ? 1 : 0.5)) * (1 - size(c) * 0.05) * (wet ? 0.55 : 1);
    const k = Math.min(1, dt * (c.ground ? 11 : 2.5));
    c.vx += (input.x * speed - c.vx) * k; c.vz += (input.z * speed - c.vz) * k;
    if (Math.hypot(input.x, input.z) > 0.2) c.yaw = Math.atan2(input.x, input.z);
  }
  if (input.jump && c.ground && c.tumble <= 0) { c.vy = 9 + Math.max(0, c.rise || 0) * 0.6; c.airT = 0; c.ground = false; g.events.push({ k: 'jump', you: c === g.you }); }
  const ox = c.x, oz = c.z;
  c.x += c.vx * dt; c.z += c.vz * dt;
  const top = PEAKS[g.peak].top;
  c.x = clamp(c.x, -62, 62); c.z = clamp(c.z, g.phase === 'camp' ? -15 : -(top + 6), 14);
  let ny = height(c.x, c.z);
  c.climb = Math.max(0, (c.climb || 0) - dt);
  if (!c.sled && c.tumble <= 0 && ny - c.y > 0.45) {          /* hand over hand */
    c.x = ox; c.z = oz; c.y += (4.2 + g.up.boots * 0.6) * dt; c.climb = 0.18; c.ground = true; c.vy = 0; ny = c.y;
    c.walk += dt * 3;
  }
  if (c.ground) {
    const rise = (ny - c.y) / Math.max(dt, 1e-4);
    /* the ground drops away under a fast sled: fly off with whatever upward speed the lip gave */
    if (c.sled && rise < c.rise - 7 && Math.hypot(c.vx, c.vz) > 9) { c.ground = false; c.vy = clamp(c.rise, -2, 8) + 3; c.airT = 0; }
    else { c.y = ny; c.vy = 0; c.rise = rise; }
  }
  if (!c.ground) {
    c.airT += dt; c.vy -= 22 * dt; c.y += c.vy * dt;
    if (c.y <= ny) {
      c.y = ny; c.ground = true; c.rise = 0; const hard = -c.vy; c.vy = 0;
      const off = Math.abs(Math.atan2(Math.sin(c.trick), Math.cos(c.trick))), turns = Math.round(Math.abs(c.trick) / 6.2832);
      if (c.sled && off > 1.25) { c.trick = 0; tumble(g, c, c.vx * 0.6, c.vz * 0.6, 'bump'); }
      else {
        if (c.sled && c.airT > 0.45) { const boost = 1.08 + turns * 0.14; c.vx *= boost; c.vz *= boost; g.events.push({ k: 'trick', you: c === g.you, turns, air: c.airT }); }
        if (c.airT > 0.2) g.events.push({ k: 'land', you: c === g.you, hard, x: c.x, y: c.y, z: c.z });
      }
      c.trick = 0; c.airT = 0;
    }
  }
  c.walk += Math.hypot(c.vx, c.vz) * dt;
  /* solid things */
  for (const [list, rad] of [[g.world.trees, 0.55], [g.world.rocks, 1.0]]) for (const o of list) {
    if (Math.abs(o.z - c.z) > 3 || Math.abs(o.x - c.x) > 3) continue;
    const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), r = rad * o.s + 0.45;
    if (d < r && c.y < height(o.x, o.z) + 2.6 * o.s) {
      const n = d || 1, sp = Math.hypot(c.vx, c.vz);
      c.x = o.x + dx / n * r; c.z = o.z + dz / n * r;
      if (c.sled && sp > 9) tumble(g, c, dx / n * 6, dz / n * 6, 'tree');
      else {
        const into = (c.vx * dx + c.vz * dz) / n; if (into < 0) { c.vx -= dx / n * into; c.vz -= dz / n * into; }
        /* a sled never wedges against something: it slips off round the side */
        if (c.sled && sp < 5) { const side = c.x - path(c.z) > 0 === dz > 0 ? 1 : -1; c.vx += -dz / n * side * 4; c.vz += dx / n * side * 4; }
      }
    }
  }
}

function grab(g, c) {
  if (c.tumble > 0) return false;
  for (const l of g.loot) {
    if (l.got || Math.hypot(l.x - c.x, l.z - c.z) > (c.sled ? 2.6 : 2.2)) continue;
    if (!l.prize && size(c) + ITEMS[l.type].size > (c === g.you ? room(g) : 4)) { if (c === g.you && !c.say) say(c, 'bag is FULL'); continue; }
    l.got = true; c.bag.push(l.type);
    if (l.prize && g.wave === null) { g.timer = 0; say(c, 'uh oh'); } g.events.push({ k: 'grab', you: c === g.you, type: l.type, x: l.x, z: l.z });
    if (l.type >= 3 && c.bot) say(c, l.type === 4 ? 'THE GOLDEN BANANA!!' : 'ooh shiny');
    return true;
  }
  return false;
}

function think(g, c) {
  const u = -c.z, hurry = g.wave !== null, input = { x: 0, z: 0, jump: false, brake: false };
  if (g.phase === 'camp') { const dx = (c.col === 1 ? -1.6 : 1.6) - c.x, dz = -5.4 - c.z, d = Math.hypot(dx, dz); if (d > 0.4) { input.x = dx / d * 0.5; input.z = dz / d * 0.5; } return input; }
  if (hurry) {
    if (!c.sled && c.tumble <= 0) c.sled = true;
    /* aim a little down the run, steering round what is in the way */
    const ahead = c.z + 14; let tx = path(ahead) - c.x, tz = 14;
    for (const list of [g.world.trees, g.world.rocks]) for (const o of list) { const dz = o.z - c.z; if (dz > 0 && dz < 11 && Math.abs(o.x - c.x) < 2.4) tx += o.x > c.x ? -7 : 7; }
    const d = Math.hypot(tx, tz); input.x = tx / d; input.z = tz / d;
  } else {
    let best = null, bd = 1e9;
    for (const l of g.loot) { if (l.got || l.prize || Math.abs(-l.z + g.you.z) > 22 || size(c) + ITEMS[l.type].size > 4) continue; const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < bd) { bd = d; best = l; } }
    if (best) { input.x = (best.x - c.x) / bd; input.z = (best.z - c.z) / bd; }
    else { const tx = g.you.x + (c.col === 1 ? -2.5 : 2.5) - c.x, tz = g.you.z + 2 - c.z, d = Math.hypot(tx, tz); if (d > 1.5) { input.x = tx / d; input.z = tz / d; } }
    c.sled = false;
  }
  return input;
}

function step(g, input, dt) {
  dt = Math.min(dt, 0.05); g.t += dt;
  const me = g.you;
  if (input.sled && g.phase === 'run' && me.tumble <= 0) {
    me.sled = !me.sled; g.events.push({ k: 'sled' });
    if (me.sled) { const sp = Math.hypot(me.vx, me.vz); if (sp < 14) { const down = Math.cos(me.yaw) > 0.2; me.vx += down ? Math.sin(me.yaw) * 6 : 0; me.vz += down ? Math.cos(me.yaw) * 6 : 6; } }          /* a running dive onto it */
  }
  if (input.trap && g.phase === 'run' && g.trapsLeft > 0 && me.tumble <= 0 && !me.sled && me.ground) {
    g.trapsLeft--; const x = me.x + Math.sin(me.yaw) * 1.6, z = me.z + Math.cos(me.yaw) * 1.6; g.traps.push({ x, z, y: height(x, z), sprung: false }); g.events.push({ k: 'trapset', x, z });
  }
  if (!me.done) move(g, me, input, dt);
  for (const p of g.pals) if (!p.done) move(g, p, think(g, p), dt);
  if (g.phase !== 'run') return;
  for (const c of [me, ...g.pals]) if (!c.done && (c.bot || input.grab || c.sled)) grab(g, c);
  for (const l of g.loot) if (l.air > 0) l.air = Math.max(0, l.air - dt);
  /* bumping into each other: sledding into a friend sends them flying */
  const crew = [me, ...g.pals].filter(c => !c.done);
  for (let i = 0; i < crew.length; i++) for (let j = i + 1; j < crew.length; j++) {
    const a = crew[i], b = crew[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d > 1.3 || d < 0.01) continue;
    const rel = Math.hypot(a.vx - b.vx, a.vz - b.vz), push = (1.3 - d) / 2 / d;
    a.x -= dx * push; a.z -= dz * push; b.x += dx * push; b.z += dz * push;
    if (rel > 8) { const hit = Math.hypot(a.vx, a.vz) > Math.hypot(b.vx, b.vz) ? b : a, by = hit === a ? b : a; tumble(g, hit, by.vx * 0.8, by.vz * 0.8, 'bump'); }
  }
  for (const y of g.yetis) {
    y.cool -= dt; y.roar -= dt;
    y.stuck = Math.max(0, (y.stuck || 0) - dt);
    for (const tr of g.traps) if (!tr.sprung && Math.hypot(tr.x - y.x, tr.z - y.z) < 2) { tr.sprung = true; y.stuck = 11; y.x = tr.x; y.z = tr.z; g.events.push({ k: 'trapped', x: y.x, z: y.z }); say(g.you, 'GOT HIM!'); }
    if (y.stuck > 0) { y.hunting = false; y.dist = Math.hypot(g.you.x - y.x, g.you.z - y.z); y.y = height(y.x, y.z); continue; }
    let t = null, td = 34; for (const c of crew) { const d = Math.hypot(c.x - y.x, c.z - y.z); if (d < td && c.safe <= 0) { td = d; t = c; } }
    let tx = path(y.home) - y.x, tz = y.home - y.z, sp = 2.4; y.hunting = !!(t && y.cool <= 0); y.dist = Math.hypot(g.you.x - y.x, g.you.z - y.z);
    if (t && y.cool <= 0) { tx = t.x - y.x; tz = t.z - y.z; sp = 8.2 + g.peak * 0.7 + (td < 9 ? 2 : 0);          /* faster than you can walk: get on the sled */ if (y.roar <= 0) { y.roar = 7; g.events.push({ k: 'roar', x: y.x, z: y.z }); } }
    const d = Math.hypot(tx, tz);
    if (d > 1.5) { y.x += tx / d * sp * dt; y.z += tz / d * sp * dt; y.yaw = Math.atan2(tx, tz); y.walk += sp * dt; }
    y.y = height(y.x, y.z);
    if (t && y.cool <= 0 && td < 3 && t.y < y.y + 3.8) { y.cool = 4.5; g.events.push({ k: 'maul', you: t === g.you }); tumble(g, t, (t.x - y.x) * 6, (t.z - y.z) * 6 + 7, 'yeti'); }
  }
  /* the mountain lets go */
  if (g.wave === null) { g.timer -= dt; if (g.timer <= 0) { g.timer = 0; g.wave = PEAKS[g.peak].top + 70; g.events.push({ k: 'avalanche' }); say(g.pals[1], 'RUN!!!'); } }
  else g.wave = Math.max(34, g.wave - PEAKS[g.peak].wave * dt);
  g.clock += dt;
  if (g.wave !== null && !me.done && -me.z > 75) {
    g.flowT -= dt;
    if (g.flowT <= 0) { g.flowT = 2.6; const side = hash(g.clock, me.z) < 0.5 ? -1 : 1, u = -me.z - 24 - hash(me.z, g.clock) * 10, z = -u; g.flows.push({ x: path(z) + side * 17, z, v: -side * 11, t: 3.4 }); g.events.push({ k: 'flow', x: path(z), z }); }
  }
  for (let i = g.flows.length - 1; i >= 0; i--) { const m = g.flows[i]; m.x += m.v * dt; if ((m.t -= dt) <= 0) { g.flows.splice(i, 1); continue; }
    for (const c of crew) if (Math.abs(c.x - m.x) < 3 && Math.abs(c.z - m.z) < 2.4 && c.y < height(c.x, c.z) + 1.3) tumble(g, c, m.v, c.vz * 0.4, 'mud'); }
  for (const c of crew) {
    if (-c.z > 34) c.left = true;
    if (g.wave !== null && g.wave > 34 && -c.z >= g.wave) {
      c.done = true; c.buried = true; c.bag = []; say(c, 'mmmph!');
      g.events.push({ k: 'buried', you: c === me });
    } else if (-c.z < 14 && (c.left || g.wave !== null)) {
      c.done = true; c.sled = false; const v = value(c);
      g.money += v; g.earned += v; g.events.push({ k: 'home', you: c === me, val: v, name: c.name });
    }
  }
  if (me.done) {
    const buried = me.buried, sold = buried ? 0 : value(me), pals = g.pals.reduce((a, p) => a + (p.done && !p.buried ? value(p) : 0), 0);
    /* friends still out there make it if the snow has not got them */
    let late = 0; for (const p of g.pals) if (!p.done && (g.wave === null || -p.z < g.wave - 40)) late += value(p);
    g.money += late; g.earned += late;
    g.result = { buried, sold, pals: pals + late }; g.traps = []; g.flows = [];
    toCamp(g); g.events.push({ k: 'result' });
  }
}

/* give up on a run: back to camp, the bag stays on the mountain */
function quit(g) { if (g.phase === 'run') { g.traps = []; g.flows = []; toCamp(g); } }
const API = { quit, reseed, create, step, ride, buy, pickPeak, height, path, forest, noise, size, room, value, PEAKS, ITEMS, SHOP, WATER };
if (typeof module !== 'undefined') module.exports = API; else root.Snow = API;
})(typeof window !== 'undefined' ? window : globalThis);
