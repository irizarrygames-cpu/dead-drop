/* CLUCKED UP! - fight rules only (no DOM). Tested by tools/clucked-test.js */
(function (root) {
'use strict';
const R = 19;                 // fence radius
const DOCK_END = 22.8, DOCK_W = 1.6;   // wooden docks through the fence gaps
const MATCH = 180, LIVES = 3, RAD = .55;
const BACK = 2.2;               // seconds before a knocked-off chicken drops back in
/* every map: docks (0 = south, +x = east), extra island bits behind the fence [x,z,r], solid things [x,z,r,height],
   stretches with no fence [angle, half-width], and what it throws at you */
const S = Math.PI / 2;
/* solids are [x, z, radius, height, model, turn, size]; decor is [model, x, z, turn, size] and is never in the way */
const corners = (a, b) => [[-a, -a, 2.8], [a, -a, 2.8], [-b, b, 2.3], [b, b, 2.3]];
const mirror = list => list.flatMap(([x, z, ...rest]) => [[x, z, ...rest], [-x, -z, ...rest]]);
const MAPS = {
  farm: { name: 'FARM FRENZY', blurb: 'Barn, hay and fences', docks: [0, S, 3 * S], open: [], ice: 0, hazard: null,
    lobes: [[0, -19.8, 6.8], ...corners(14.7, 14.5)],
    solids: [[0, -1, 1.25, 1.5, 'haybale', 0, 1],
      [-11.4, -3.2, .62, 1, 'barrel', .4, 1], [-6.2, 11, .68, 1.1, 'crate', .35, 1], [10.6, 8.6, .75, 1.2, 'crate', -.5, 1.12], [13.1, 2, .62, 1, 'barrel', 0, 1],
      [-4.5, -13.2, .62, 1, 'crate', -.2, 1], [6.2, -14, .62, 1, 'barrel', .9, 1], [-7.5, -6.5, 1.15, 1.4, 'haybale', .7, .95], [8, -5.5, 1.15, 1.4, 'haybale', -.5, .95],
      [-12.5, 6.5, 1.15, 1.4, 'haybale', 1.2, .95], [3.5, 10.5, .62, 1, 'barrel', 0, 1], [-1.8, 5.8, .62, 1, 'crate', .8, 1], [14.5, -6.5, .68, 1.1, 'crate', .1, 1],
      [-15, 0, .62, 1, 'crate', .5, 1], [1.5, -8, .62, 1, 'barrel', 0, 1],
      [0, -22.6, 2.4, 5, 'barn', 0, 1], [-5.4, -21.4, 1.1, 5, 'silo', 0, 1], [5.4, -21.4, 1.1, 5.5, 'windmill', 0, 1],
      [-15.2, -15.2, .6, 3, 'tree', 0, 1], [15.2, -15.2, .6, 3, 'tree', 2.1, 1]],
    decor: [['tree', -14.5, 14.6, 1, .85], ['tree', 14.5, 14.6, 2, .85], ['bush', -3, -20.2, 0], ['bush', 3.1, -20.3, 2], ['bush', -16.2, -13.4, 1], ['bush', 16.2, -13.5, 3], ['bush', -15.6, 13.4, 2], ['bush', 15.5, 13.5, 0],
      ['rock', -13.4, -16.2, 1], ['rock', 13.4, -16.2, 2], ['rock', -14, 15.6, 0], ['haybale', -3.4, -19.2, .3, .45], ['haybale', 3.4, -19.1, -.4, .45]] },
  desert: { name: 'DESERT DUEL', blurb: 'Open edges and tumbleweeds', docks: [0, S, 3 * S], open: [[S * 1.5, .3], [-S * 1.5, .3], [S / 2, .2], [-S / 2, .2]], ice: 0, hazard: 'weed',
    lobes: [[0, -19.8, 6.8], [-14.7, -14.7, 2.8], [14.7, -14.7, 2.8]],
    solids: [[0, -1, 1.5, 5, 'mesa', 0, 1],
      ...mirror([[-10, 4.4, .6, 3, 'cactus', .3, 1], [-6, -10, .65, 3, 'cactus', 1.4, 1.1], [-13.5, -4, 1.3, 3, 'mesa', 1, .6], [-4.6, 9.4, .65, 1, 'crate', .4, 1], [-9, -1.5, .62, 1, 'barrel', 0, 1], [-3, -5, .8, 1, 'rock', .7, 1.3], [-14, 9, .6, 3, 'cactus', 2, .9]]),
      [0, -22.4, 2.8, 5, 'mine', 0, 1], [-5.8, -20.6, 1.3, 4, 'mesa', .5, .8], [5.8, -20.6, 2, 2.6, 'wagon', -.4, 1], [-15.2, -15.2, .7, 3, 'cactus', 0, 1.2], [15.2, -15.2, .7, 3, 'cactus', 2, 1.1]],
    decor: [['rock', -4, -19, 1], ['rock', 4, -19.4, 2], ['barrel', -3.2, -21, 0, .8], ['cactus', -16.4, -13.5, 1, .6], ['cactus', 16.3, -13.4, 2, .6], ['rock', -13.3, -16.4, 0, 1.4], ['rock', 13.4, -16.3, 3, 1.4]] },
  snow: { name: 'FROSTY PEAK', blurb: 'Slippery ice and giant snowballs', docks: [0, S, 2 * S, 3 * S], open: [], ice: 10.5, hazard: 'snow',
    lobes: corners(14.7, 14.5),
    solids: [[0, 0, .95, 2.4, 'snowman', 0, 1],
      ...mirror([[-11, -8, .8, 3, 'pine', .3, 1], [-13, 3.5, .8, 3, 'pine', 1.7, 1.15], [-5.5, 12.5, .65, 1, 'crate', .4, 1], [-7, -2.5, .95, 2.4, 'snowman', 1.2, .85], [4, -12, .8, 1, 'rock', .7, 1.3], [9.5, 11.5, .8, 3, 'pine', 0, .9]]),
      [-15.4, -15.4, 1.2, 5, 'pine', 0, 1.5], [15.4, -15.4, 2.2, 2.6, 'igloo', -.75, 1], [-15.2, 15.2, .9, 4, 'pine', 1, 1.2], [15.2, 15.2, .9, 4, 'pine', 2, 1.2]],
    decor: [['pine', -16.6, -13.2, 1, .8], ['pine', -13, -16.8, 2, .9], ['rock', 13.2, -16.6, 1, 1.4], ['pine', -13.6, 16, 1, .7], ['pine', 16, 13.6, 3, .7]] },
  volcano: { name: 'LAVA ROCK', blurb: 'Fireballs and broken fences', docks: [0, 2 * S], open: [[S, .42], [-S, .42]], ice: 0, hazard: 'fire',
    lobes: [[0, -19.8, 6.8], [-14.7, 14.5, 2.3], [14.7, 14.5, 2.3]],
    solids: [[0, -1, 1.5, 5, 'mesa', 0, 1],
      ...mirror([[-9, 6, .8, 1, 'rock', .3, 1.4], [-7, -9, 1.3, 3, 'mesa', .8, .6], [-12.5, -6, .8, 1, 'rock', 1.5, 1.3], [-3.5, 9.5, .62, 1, 'barrel', 0, 1], [-13, 7.5, 1.3, 3, 'mesa', 2.2, .55], [-5, 1.5, .65, 1, 'crate', .4, 1]]),
      [0, -22.4, 2.8, 5, 'mine', 0, 1], [-5.8, -20.6, 1.3, 4, 'mesa', .5, .8], [5.8, -20.6, 1.3, 4, 'mesa', 2.5, .8]],
    decor: [['rock', -4, -19, 1, 1.4], ['rock', 4, -19.4, 2, 1.2], ['rock', -14.2, 14.9, 0, 1.6], ['rock', 14.2, 14.9, 2, 1.6], ['rock', -17, -12, 1, 1.5], ['rock', 17, -12, 3, 1.5]] },
};
const DOCKS = [], LOBES = [], SOLIDS = [];
let MAP = MAPS.farm, mapId = 'farm';
/* switch maps: the shared lists are refilled so everyone holding them sees the new map */
function use(id) {
  mapId = MAPS[id] ? id : 'farm'; MAP = MAPS[mapId];
  DOCKS.splice(0, DOCKS.length, ...MAP.docks); LOBES.splice(0, LOBES.length, ...MAP.lobes); SOLIDS.splice(0, SOLIDS.length, ...MAP.solids);
}
use('farm');
const MOVES = {
  peck: { time: .3, hit: .09, cd: .34, range: 1.8, arc: .8, dmg: 8, kb: 4.4, up: 2.2, lunge: 5 },
  slap: { time: .54, hit: .2, cd: 1.35, range: 2.35, arc: 1.8, dmg: 17, kb: 9.2, up: 4.8, lunge: 3.2 },
};
MOVES.egg = { time: .36, hit: .14, cd: 6, range: 2.8, arc: 3.2, dmg: 13, kb: 9, up: 4.4, lunge: 0 };
MOVES.squawk = { time: .6, hit: .2, cd: 4, range: 3.4, arc: 3.2, dmg: 10, kb: 9.5, up: 3.6, lunge: 0 };
const DASH = { time: .34, speed: 13.5, cd: 1.1 };
const JUMP = 7.4;
const NAMES = ['YOU', 'Goldie', 'Midnight', 'Berry', 'Skye'];

function makeRng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

/* is there floor under (x,z)? */
function onLand(x, z) {
  if (Math.hypot(x, z) <= R + .55) return true;
  if (LOBES.some(([a, b, r]) => Math.hypot(x - a, z - b) <= r)) return true;
  return DOCKS.some(a => {
    const s = Math.sin(a), c = Math.cos(a), along = x * s + z * c, side = x * c - z * s;
    return along > 0 && along <= DOCK_END && Math.abs(side) <= DOCK_W;
  });
}
/* is the fence there at this angle? (no fence across a dock) */
function fenced(x, z, down) {
  if (down) return false;
  const at = Math.atan2(x, z);
  if (MAP.open.some(([a, w]) => Math.abs(Math.atan2(Math.sin(at - a), Math.cos(at - a))) < w)) return false;
  return !DOCKS.some(a => { const s = Math.sin(a), c = Math.cos(a); return x * s + z * c > 0 && Math.abs(x * c - z * s) < DOCK_W; });
}

/* one silly rule may shake up a match */
const RULES = {
  moon: ['MOON CHICKENS', 'Floaty jumps, long flights'], giants: ['ALL GIANTS', 'Everyone is huge'], butter: ['BUTTER FLOOR', 'The whole island is slippery'],
  eggs: ['EGG WAR', 'Egg bombs reload fast'], feast: ['FEAST DAY', 'Snacks everywhere'], open: ['NO FENCES', 'Watch your step'],
};
function createGame(seed, opts) {
  if (opts && opts.map) use(opts.map); else use(mapId);
  const n = (opts && opts.players) || 5, rnd = makeRng(seed || 1);
  const G = { t: 0, left: MATCH, rnd, events: [], over: false, winner: null, sudden: false, rule: opts && RULES[opts.rule] ? opts.rule : null, eggs: [], skill: opts && opts.skill !== undefined ? opts.skill : 1, items: [], itemT: 8, crownT: 28, chickens: [], sandbox: !(opts && opts.sandbox === false), falls: 0, map: mapId, haz: [], hazT: 5 };
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.sin(a) * 12, z = Math.cos(a) * 12;
    G.chickens.push({ i, name: NAMES[i % NAMES.length] , x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: a + Math.PI, pct: 0, lives: LIVES, out: false, place: 0, falls: 0, flaps: 1, hot: 0, giant: 0, dealt: 0, took: 0,
      alive: true, gone: false, state: 'idle', t: 0, move: null, landed: false, cd: { peck: 0, slap: 0, squawk: 0, egg: 0, dash: 0 }, hitT: 0,
      safe: 1.2, gx: x * .6, gz: z * .6, boo: 0, air: 0, combo: 0, comboT: 0, walk: 0, speed: 0, spin: 0, roll: 0, flash: 0, koT: 0, think: rnd(), aim: 0, strafe: rnd() < .5 ? -1 : 1, kos: 0, last: -1 });
  }
  if (G.rule === 'giants') for (const c of G.chickens) c.giant = 9999;
  return G;
}

const ev = (G, type, c, extra) => G.events.push(Object.assign({ type, x: c.x, y: c.y, z: c.z, who: c.i }, extra));
const busy = c => c.state === 'attack' || c.state === 'dash' || c.state === 'fly' || c.state === 'getup' || c.state === 'ko';

function startMove(G, c, name, aim) {
  if (busy(c) || c.cd[name] > 0) return false;
  c.state = 'attack'; c.move = name; c.t = 0; c.landed = false; c.cd[name] = MOVES[name].cd;
  if (aim !== undefined) c.yaw = aim;
  ev(G, name, c);
  return true;
}
/* a little help for players: an attack turns to face a chicken that is nearly in front of you */
function assist(G, c, name, aim) {
  const reach = MOVES[name].range * 1.5;
  let best = aim, score = 1e9;
  for (const o of G.chickens) {
    if (o === c || !o.alive || Math.abs(o.y - c.y) > 1.3) continue;
    const d = Math.hypot(o.x - c.x, o.z - c.z), a = Math.atan2(o.x - c.x, o.z - c.z);
    const off = Math.abs(Math.atan2(Math.sin(a - aim), Math.cos(a - aim)));
    if (d < reach && off < 1.25 && d + off < score) { score = d + off; best = a; }
  }
  return best;
}
function startDash(G, c, aim) {
  if (c.state === 'fly' || c.state === 'ko' || c.state === 'getup' || c.cd.dash > 0) return false;
  if (aim !== undefined) c.yaw = aim;
  c.state = 'dash'; c.t = 0; c.cd.dash = DASH.cd; c.safe = Math.max(c.safe, DASH.time);
  ev(G, 'dash', c);
  return true;
}

/* the only way to lose a life is to fall off the island */
function ko(G, c, by) {
  if (!c.alive || G.over && c.i === G.winner) return;
  c.alive = false; c.koT = 0; c.falls++;
  const who = by >= 0 && by !== c.i && c.hitT > 0 ? by : -1;
  if (who >= 0) G.chickens[who].kos++;
  c.hot = 0; c.giant = 0;
  if (!G.sandbox && --c.lives <= 0) { c.out = true; c.place = G.chickens.filter(o => !o.out).length + 1; }
  ev(G, 'fall', c, { by: who, lives: c.lives });
  if (c.out) ev(G, 'out', c, { by: who });
}

/* the higher your percent, the further you fly */
const power = (G, c) => (1 + Math.min(300, c.pct) / 100 * 2.4) * (G.sudden ? 1.5 : 1) * (c.giant > 0 ? .45 : 1);   // a giant is hard to shift
function damage(G, c, amount, by) {
  c.pct = Math.min(999, c.pct + amount); c.flash = .18; c.took += amount;
  if (by >= 0) G.chickens[by].dealt += amount;
  if (by >= 0) { c.last = by; c.hitT = 5; }
}

function land(G, by, move) {
  if (move === 'egg') {                                        // laid just behind, on the ground
    const x = by.x - Math.sin(by.yaw) * 1.05, z = by.z - Math.cos(by.yaw) * 1.05;
    if (onLand(x, z)) { G.eggs.push({ x, z, t: 0, by: by.i }); ev(G, 'lay', by); }
    return;
  }
  const m = MOVES[move], fx = Math.sin(by.yaw), fz = Math.cos(by.yaw);
  for (const c of G.chickens) {
    if (c === by || !c.alive || c.safe > 0) continue;
    const dx = c.x - by.x, dz = c.z - by.z, d = Math.hypot(dx, dz);
    if (d > m.range * (by.giant > 0 ? 1.3 : 1) || Math.abs(c.y - by.y) > 1.3) continue;
    const a = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (d || 1))));
    if (a > m.arc && d > RAD * 2.2) continue;
    const dmg = Math.round(m.dmg * (by.hot > 0 || by.giant > 0 ? 1.35 : 1));
    damage(G, c, dmg, by.i);
    let mul = by.hot > 0 || by.giant > 0 ? 1.5 : 1, heavy = false;
    if (move === 'peck') {
      by.combo = by.comboT > 0 ? by.combo + 1 : 1; by.comboT = 1.2;
      if (by.combo >= 3) { by.combo = 0; mul *= 1.9; heavy = true; ev(G, 'combo', c, { by: by.i }); }
    }
    const nx = d > .01 ? dx / d : fx, nz = d > .01 ? dz / d : fz;
    const kx = nx * .6 + fx * .4, kz = nz * .6 + fz * .4, l = Math.hypot(kx, kz) || 1;
    const k = power(G, c) * mul;
    const stagger = move === 'peck' && !heavy;
    ev(G, 'hit', c, { move, dmg, by: by.i, big: !stagger && m.kb * k > 14 });
    const speed = move === 'peck' ? m.kb * (.45 + k * .55) : m.kb * k;       // a peck mostly staggers
    c.vx = kx / l * speed; c.vz = kz / l * speed; c.vy = move === 'peck' ? m.up * (heavy ? 1.9 : 1) : Math.min(13, m.up * k);
    c.state = 'fly'; c.t = 0; c.spin = stagger ? 0 : 9 + G.rnd() * 5; c.move = stagger ? 'peck' : 'slap';
  }
}

/* out of lives? haunt the match: float about and drop an egg bomb now and then */
const BOO = 6;
function haunt(G, c, inp, dt) {
  c.boo = Math.max(0, c.boo - dt);
  c.gx += (inp.mx || 0) * 8 * dt; c.gz += (inp.mz || 0) * 8 * dt;
  const r = Math.hypot(c.gx, c.gz); if (r > R) { c.gx *= R / r; c.gz *= R / r; }
  if (c.boo <= 0 && ['peck', 'slap', 'squawk', 'egg'].some(k => inp[k] !== undefined) && onLand(c.gx, c.gz)) {
    c.boo = BOO; G.eggs.push({ x: c.gx, z: c.gz, t: 0, by: c.i }); G.events.push({ type: 'lay', x: c.gx, y: 0, z: c.gz, who: c.i });
  }
}

/* ---------- computer chickens ---------- */
function think(G, c, dt) {
  const inp = { mx: 0, mz: 0, ai: true };
  if (!onLand(c.x, c.z)) {                                   // knocked off: flap for home
    const d = Math.hypot(c.x, c.z) || 1; inp.mx = -c.x / d; inp.mz = -c.z / d;
    if (c.vy < 1 && c.flaps > 0 && (c.state !== 'fly' || c.t > .35 + (c.i % 3) * .14)) inp.jump = true;
    return inp;
  }
  let best = null, bd = 1e9;
  for (const o of G.chickens) if (o !== c && o.alive) {
    const d = Math.hypot(o.x - c.x, o.z - c.z) + (o.i === c.last ? -2 : 0) + (!G.auto && o.i === (G.me || 0) ? [5, .8, -.6][G.skill] : 0) - Math.min(3, o.pct / 45);
    if (d < bd) { bd = d; best = o; }
  }
  const r = Math.hypot(c.x, c.z);
  if (best) {
    const dx = best.x - c.x, dz = best.z - c.z, d = Math.hypot(dx, dz) || 1, aim = Math.atan2(dx, dz);
    c.think -= dt;
    if (d > 1.5) { inp.mx = dx / d; inp.mz = dz / d; }
    else { inp.mx = -dz / d * .55 * c.strafe; inp.mz = dx / d * .55 * c.strafe; }
    if (c.think <= 0 && !busy(c)) {
      c.think = (.3 + G.rnd() * .55) * [2.1, 1, .6][G.skill];
      if (G.rnd() < .25) c.strafe *= -1;
      if (d < 3 && c.cd.egg <= 0 && G.rnd() < .09) inp.egg = aim + Math.PI;
      else if (d < 2.8 && c.cd.squawk <= 0 && G.rnd() < .18) inp.squawk = aim;
      else if (d < 2 && c.cd.slap <= 0 && G.rnd() < (best.pct > 70 ? .8 : .45)) inp.slap = aim + (G.rnd() - .5) * .5;
      else if (d < 1.65 && G.rnd() < .75) inp.peck = aim + (G.rnd() - .5) * .4;
      else if (best.state === 'attack' && d < 2.4 && G.rnd() < .35) inp.dash = aim + Math.PI + (G.rnd() - .5);
      else if (d > 5 && G.rnd() < .3) inp.dash = aim;
    }
  }
  if (!busy(c)) for (const it of G.items) {                    // go for a snack that is worth it
    if (it.kind === 'corn' && c.pct < 35) continue;
    const dx = it.x - c.x, dz = it.z - c.z, d = Math.hypot(dx, dz) || 1;
    if (it.kind === 'crown' && c.i % 2 === 0 || d < 7 && (c.i + Math.floor(it.t)) % 3) { inp.mx = dx / d; inp.mz = dz / d; break; }
  }
  const edge = G.sudden ? 99 : fenced(c.x, c.z, down(G)) ? R - 2 : R - 3.4;   // in sudden death they hunt you anywhere
  if (r > R && c.y === 0 && fenced(c.x, c.z, down(G)) && !busy(c)) inp.jump = true;    // hop back over the fence
  if (r > edge) { inp.mx -= c.x / r * (r - edge); inp.mz -= c.z / r * (r - edge); }   // stay off the edge
  for (const h of G.haz) if (h.kind !== 'weed') { const dx = c.x - h.x, dz = c.z - h.z, d = Math.hypot(dx, dz) || 1; if (d < 2.2 && c.i % 2) { inp.mx += dx / d * 1.4; inp.mz += dz / d * 1.4; } }
  for (const [x, z, sr] of SOLIDS) {                                                          // walk round things
    const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), near = sr + 1.3;
    if (d < near) { const k = (near - d) / 1.3; inp.mx += (dx / d - dz / d * c.strafe) * k; inp.mz += (dz / d + dx / d * c.strafe) * k; }
  }
  const l = Math.hypot(inp.mx, inp.mz);
  if (l > 1) { inp.mx /= l; inp.mz /= l; }
  const pace = [.7, .88, .97][G.skill]; inp.mx *= pace; inp.mz *= pace;
  return inp;
}

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const down = G => G.sudden || G.rule === 'open';
/* one frantic flap in mid air: stops the tumble and heads where you point */
function flap(G, c, inp) {
  const l = Math.hypot(inp.mx || 0, inp.mz || 0);
  c.flaps--; c.state = 'idle'; c.move = null; c.spin = 0; c.roll = 0; c.vy = 8.5;
  c.vx = l > .1 ? inp.mx / l * 7.5 : c.vx * .25; c.vz = l > .1 ? inp.mz / l * 7.5 : c.vz * .25;
  if (l > .1) c.yaw = Math.atan2(inp.mx, inp.mz);
  ev(G, 'flap', c);
}

function stepChicken(G, c, inp, dt) {
  c.t += dt; c.comboT = Math.max(0, c.comboT - dt); c.hitT = c.y === 0 && onLand(c.x, c.z) ? Math.max(0, c.hitT - dt) : c.hitT; c.flash = Math.max(0, c.flash - dt); c.hot = Math.max(0, c.hot - dt); c.giant = Math.max(0, c.giant - dt); c.safe = Math.max(0, c.safe - dt);
  for (const k in c.cd) c.cd[k] = Math.max(0, c.cd[k] - dt * (k === 'egg' && G.rule === 'eggs' ? 4 : 1));
  if (!c.alive) c.koT += dt;
  if (c.alive && !G.over) {
    if (inp.peck !== undefined) startMove(G, c, 'peck', inp.ai ? inp.peck : assist(G, c, 'peck', inp.peck));
    if (inp.slap !== undefined) startMove(G, c, 'slap', inp.ai ? inp.slap : assist(G, c, 'slap', inp.slap));
    if (inp.squawk !== undefined) startMove(G, c, 'squawk', inp.squawk);
    if (inp.egg !== undefined) startMove(G, c, 'egg', inp.egg);
    if (inp.jump && c.y === 0 && onLand(c.x, c.z) && (c.state === 'idle' || c.state === 'run')) { c.vy = JUMP; ev(G, 'jump', c); }
    else if (inp.jump && c.flaps > 0 && (c.y > .25 || !onLand(c.x, c.z)) && (c.state === 'idle' || c.state === 'run' || c.state === 'fly' && c.t > .35)) flap(G, c, inp);
    if (inp.dash !== undefined) startDash(G, c, inp.dash);
  }
  const ml = Math.hypot(inp.mx || 0, inp.mz || 0), mx = ml > 1 ? inp.mx / ml : inp.mx || 0, mz = ml > 1 ? inp.mz / ml : inp.mz || 0;
  if (c.state === 'idle' || c.state === 'run') {
    const icy = c.y === 0 && (G.rule === 'butter' || MAP.ice && Math.hypot(c.x, c.z) < MAP.ice), k = ease(c.y !== 0 ? 5 : icy ? 2.1 : 14, dt);
    c.vx += (mx * 6.2 - c.vx) * k; c.vz += (mz * 6.2 - c.vz) * k;
    if (ml > .1) { let d = Math.atan2(mx, mz) - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * ease(14, dt); }
    c.state = Math.hypot(c.vx, c.vz) > .8 ? 'run' : 'idle';
  } else if (c.state === 'attack') {
    const m = MOVES[c.move], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const go = c.t > m.hit * .5 && c.t < m.hit + .06 ? m.lunge : 0, k = ease(14, dt);
    c.vx += (fx * go - c.vx) * k; c.vz += (fz * go - c.vz) * k;
    if (!c.landed && c.t >= m.hit) { c.landed = true; land(G, c, c.move); }
    if (c.state === 'attack' && c.t >= m.time) { c.state = 'idle'; c.move = null; }
  } else if (c.state === 'dash') {
    c.vx = Math.sin(c.yaw) * DASH.speed; c.vz = Math.cos(c.yaw) * DASH.speed;
    if (c.t >= DASH.time) { c.state = 'idle'; c.vx *= .35; c.vz *= .35; }
  } else if (c.state === 'fly') {
    if (c.y <= 0 && onLand(c.x, c.z)) {
      const k = ease(4.5, dt); c.vx -= c.vx * k; c.vz -= c.vz * k; c.spin *= 1 - ease(5, dt);
      if (Math.hypot(c.vx, c.vz) < 1.2 && c.t > .22) {
        if (c.move === 'slap') { c.state = 'getup'; c.t = 0; } else { c.state = 'idle'; }
      }
    }
    c.roll += c.spin * dt;
  } else if (c.state === 'getup') {
    c.vx *= 1 - ease(12, dt); c.vz *= 1 - ease(12, dt);
    if (c.t >= .45) { c.state = 'idle'; c.safe = .5; c.roll = 0; c.spin = 0; c.move = null; }
  }

  /* move, a little at a time so nothing tunnels through the fence */
  const steps = Math.max(1, Math.ceil(Math.hypot(c.vx, c.vz) * dt / .2));
  for (let s = 0; s < steps; s++) {
    const h = dt / steps, px = c.x, pz = c.z;
    c.x += c.vx * h; c.z += c.vz * h;
    /* below the edge the island is a cliff, not something to walk into */
    if (c.y < -.35 && onLand(c.x, c.z) && !onLand(px, pz)) { c.x = px; c.z = pz; c.vx = 0; c.vz = 0; }
    /* the fence keeps you in unless you are flung over it */
    const r = Math.hypot(c.x, c.z), pr = Math.hypot(px, pz);
    if (c.y < .7 && fenced(c.x, c.z, down(G)) && pr <= R && r > R - RAD) {
      const nx = c.x / r, nz = c.z / r, vn = c.vx * nx + c.vz * nz;
      c.x = nx * (R - RAD); c.z = nz * (R - RAD);
      if (vn > 0) { const b = c.state === 'fly' ? 1.5 : 1; c.vx -= b * vn * nx; c.vz -= b * vn * nz; if (vn > 5) ev(G, 'bonk', c); }
    } else if (c.y < .7 && c.y > -.35 && fenced(c.x, c.z, down(G)) && pr > R && r < R + RAD && onLand(c.x / r * (R + 1.2), c.z / r * (R + 1.2))) {     // solid from behind too
      const nx = c.x / r, nz = c.z / r, vn = c.vx * nx + c.vz * nz;
      c.x = nx * (R + RAD); c.z = nz * (R + RAD);
      if (vn < 0) { c.vx -= vn * nx; c.vz -= vn * nz; }
    }
    for (const [x, z, sr, sh] of SOLIDS) {
      if (c.y >= sh) continue;
      const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), min = sr + RAD;
      if (d < min) {
        const nx = d > .001 ? dx / d : 1, nz = d > .001 ? dz / d : 0, vn = c.vx * nx + c.vz * nz;
        c.x = x + nx * min; c.z = z + nz * min;
        if (vn < 0) { const b = c.state === 'fly' ? 1.6 : 1; c.vx -= b * vn * nx; c.vz -= b * vn * nz; if (vn < -5) ev(G, 'bonk', c); }
      }
    }
  }
  /* gravity and falling off */
  if (c.y !== 0 || c.vy > 0 || !onLand(c.x, c.z)) {
    c.vy -= (G.rule === 'moon' ? 11 : 20) * dt;
    const was = c.y;
    c.y += c.vy * dt;
    if (c.y <= 0 && was >= -.35 && onLand(c.x, c.z)) {
      if (c.vy < -6 && c.state === 'fly') ev(G, 'thud', c);
      c.y = 0; c.vy = 0;
    }
  }
  if (c.y === 0 && onLand(c.x, c.z)) c.flaps = 1;
  if (c.y < -3.2 && c.alive) ko(G, c, c.last);
  if (c.y < -14) c.gone = true;
  c.speed = Math.hypot(c.vx, c.vz);
  c.air = c.y > .02 ? c.air + dt : 0;
  if (c.y === 0 && c.state === 'run') c.walk += c.speed * dt * 3.1;
}

/* sandbox: knocked-out chickens drop back in */
function respawn(G, c) {
  const a = G.rnd() * Math.PI * 2, r = 4 + G.rnd() * 10;
  Object.assign(c, { x: Math.sin(a) * r, z: Math.cos(a) * r, y: 7, vx: 0, vy: 0, vz: 0, pct: 0, flaps: 1, hitT: 0, hot: 0, giant: G.rule === 'giants' ? 9999 : 0, alive: true, gone: false,
    state: 'idle', move: null, t: 0, roll: 0, spin: 0, koT: 0, safe: 2.2, last: -1 });
  ev(G, 'spawn', c);
}

/* snacks drop in: corn heals, a chili makes your hits huge, a golden egg goes off around you */
const ITEM_LIFE = 14;
function goItems(G, dt) {
  if (G.over) return;
  G.itemT -= dt;
  if (G.itemT <= 0 && G.items.filter(i => i.kind !== 'crown').length < (G.rule === 'feast' ? 4 : 2)) {
    for (let tries = 0; tries < 20; tries++) {
      const a = G.rnd() * 6.283, r = 3 + G.rnd() * 12, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (SOLIDS.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + 1)) continue;
      const q = G.rnd();
      G.items.push({ kind: q < .45 ? 'corn' : q < .82 ? 'chili' : 'egg', x, z, t: 0 });
      break;
    }
    G.itemT = G.rule === 'feast' ? 1.5 + G.rnd() * 1.5 : 7 + G.rnd() * 5;
  }
  /* every so often the golden crown drops in the middle: wear it and you are a giant */
  G.crownT -= dt;
  if (G.crownT <= 0 && !G.items.some(i => i.kind === 'crown') && !G.chickens.some(c => c.giant > 0)) {
    for (let tries = 0; tries < 30; tries++) {
      const a = G.rnd() * 6.283, r = 2 + G.rnd() * 4, x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (SOLIDS.some(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) < sr + 1)) continue;
      G.items.push({ kind: 'crown', x, z, t: 0 }); G.crownT = 35; G.events.push({ type: 'crown', x, y: 0, z, who: -1 });
      break;
    }
  }
  for (let i = G.items.length - 1; i >= 0; i--) {
    const it = G.items[i]; it.t += dt;
    if (it.t > ITEM_LIFE) { G.items.splice(i, 1); continue; }
    if (it.t < .7) continue;                                    // still dropping in
    const c = G.chickens.find(c => c.alive && c.y < 1.2 && c.state !== 'fly' && Math.hypot(c.x - it.x, c.z - it.z) < 1.15);
    if (!c) continue;
    G.items.splice(i, 1); eat(G, c, it.kind);
  }
}
function eat(G, c, kind) {
  G.events.push({ type: 'pick', x: c.x, y: c.y, z: c.z, who: c.i, kind });
  if (kind === 'corn') c.pct = Math.max(0, c.pct - 35);
  else if (kind === 'chili') c.hot = 7;
  else if (kind === 'crown') c.giant = 9;
  else for (const o of G.chickens) {
    if (o === c || !o.alive || o.safe > 0) continue;
    const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz) || 1;
    if (d > 5.5) continue;
    damage(G, o, 15, c.i);
    const k = power(G, o);
    o.vx = dx / d * 9.5 * k; o.vz = dz / d * 9.5 * k; o.vy = Math.min(13, 4.5 * k); o.state = 'fly'; o.move = 'slap'; o.t = 0; o.spin = 11;
    ev(G, 'hit', o, { move: 'slap', dmg: 15, by: c.i, big: true });
  }
}

/* a laid egg goes off when someone else comes close, or on its own after a moment */
function goEggs(G, dt) {
  for (let i = G.eggs.length - 1; i >= 0; i--) {
    const e = G.eggs[i]; e.t += dt;
    const near = e.t > .45 && G.chickens.some(c => c.i !== e.by && c.alive && c.y < 1 && Math.hypot(c.x - e.x, c.z - e.z) < 1.15);
    if (!near && e.t < 2.4) continue;
    G.eggs.splice(i, 1);
    G.events.push({ type: 'boom', x: e.x, y: 0, z: e.z, who: e.by });
    for (const c of G.chickens) {
      if (c.i === e.by || !c.alive || c.safe > 0 || c.y > 1.6) continue;
      const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz) || 1, m = MOVES.egg;
      if (d > m.range) continue;
      damage(G, c, m.dmg, e.by);
      const k = power(G, c);
      c.vx = dx / d * m.kb * k; c.vz = dz / d * m.kb * k; c.vy = Math.min(13, m.up * k); c.state = 'fly'; c.move = 'slap'; c.t = 0; c.spin = 11;
      ev(G, 'hit', c, { move: 'slap', dmg: m.dmg, by: e.by, big: m.kb * k > 14 });
    }
  }
}

/* tumbleweeds roll through the desert; giant snowballs drop on the peak */
function hurl(G, h, dx, dz, dmg) {
  for (const c of G.chickens) {
    if (!c.alive || c.safe > 0 || c.y > 1.2) continue;
    const ox = c.x - h.x, oz = c.z - h.z, d = Math.hypot(ox, oz);
    if (d > h.r + RAD) continue;
    const nx = dx === undefined ? ox / (d || 1) : dx, nz = dz === undefined ? oz / (d || 1) : dz;
    damage(G, c, dmg, -1); const k = power(G, c); c.vx = nx * 8 * k; c.vz = nz * 8 * k; c.vy = Math.min(13, 5 * k); c.state = 'fly'; c.move = 'slap'; c.t = 0; c.spin = 10; c.safe = .7;
    ev(G, 'hit', c, { move: 'slap', dmg, by: -1 });
  }
}
function hazards(G, dt) {
  if (!MAP.hazard || G.over) return;
  G.hazT -= dt;
  if (G.hazT <= 0) {
    if (MAP.hazard === 'fire') {
      const who = G.chickens.filter(c => c.alive), c = who[(G.rnd() * who.length) | 0];
      const near = c && G.rnd() < .5, a = G.rnd() * 6.283, q = Math.sqrt(G.rnd()) * 16;
      G.haz.push({ kind: 'fire', x: near ? c.x : Math.sin(a) * q, z: near ? c.z : Math.cos(a) * q, r: 1.35, t: 0 });
      G.hazT = .9 + G.rnd() * 1.2;
    } else if (MAP.hazard === 'weed') {
      const a = G.rnd() * 6.283, off = (G.rnd() - .5) * 11, sx = Math.sin(a), sz = Math.cos(a);
      G.haz.push({ kind: 'weed', x: -sx * 22 + sz * off * 2, z: -sz * 22 - sx * off * 2, vx: sx * 9, vz: sz * 9, r: .85, t: 0 });
      G.hazT = 1.4 + G.rnd() * 1.6;
    } else {
      const who = G.chickens.filter(c => c.alive), c = who[(G.rnd() * who.length) | 0];
      const near = c && G.rnd() < .6, a = G.rnd() * 6.283, q = Math.sqrt(G.rnd()) * 15;
      G.haz.push({ kind: 'snow', x: near ? c.x : Math.sin(a) * q, z: near ? c.z : Math.cos(a) * q, r: 1.6, t: 0 });
      G.hazT = .7 + G.rnd() * 1;
    }
  }
  for (let i = G.haz.length - 1; i >= 0; i--) {
    const h = G.haz[i]; h.t += dt;
    if (h.kind === 'weed') {
      h.x += h.vx * dt; h.z += h.vz * dt; hurl(G, h, h.vx / 9, h.vz / 9, 9);
      if (h.t > 5) G.haz.splice(i, 1);
    } else if (h.t >= 1.15) { G.events.push({ type: 'crash', x: h.x, y: 0, z: h.z, who: -1, fire: h.kind === 'fire' }); hurl(G, h, undefined, undefined, h.kind === 'fire' ? 14 : 12); G.haz.splice(i, 1); }
  }
}

function step(G, input, dt) {
  dt = Math.min(dt, 1 / 30);
  G.t += dt;
  if (!G.over) G.left = Math.max(0, G.left - dt);
  for (const c of G.chickens) {
    if (c.out && !G.over) { const h = G.inputs && G.inputs[c.i] || (c.i === (G.me || 0) && !G.auto ? input : null); if (h) haunt(G, c, h, dt); }
    if (!c.alive && !c.out && c.koT > BACK && !G.over) respawn(G, c);
    if (c.gone) { if (!c.alive) c.koT += dt; continue; }
    const inp = !c.alive || G.over ? { mx: 0, mz: 0 } : G.inputs && G.inputs[c.i] ? G.inputs[c.i] : c.i === (G.me || 0) && !G.auto ? input : think(G, c, dt);
    stepChicken(G, c, inp, dt);
  }
  /* a winner still in the air when it ends is set safely back down */
  if (G.over && G.winner >= 0) { const w = G.chickens[G.winner]; if (w && w.alive && (!onLand(w.x, w.z) || w.y < -.3)) { w.x *= .94; w.z *= .94; w.y = Math.max(w.y, .3); w.vx = w.vz = w.vy = 0; w.state = 'idle'; w.move = null; } }
  hazards(G, dt);
  goItems(G, dt);
  goEggs(G, dt);
  /* chickens push each other apart */
  const cs = G.chickens.filter(c => !c.gone);   // knocked-out ones are solid too
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j];
    if (Math.abs(a.y - b.y) > 1) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, o = RAD * 2 - d;
    if (o > 0) { const nx = dx / d, nz = dz / d; a.x -= nx * o / 2; a.z -= nz * o / 2; b.x += nx * o / 2; b.z += nz * o / 2; }
  }
  /* time up: the fences fall, and percents race upward until someone is left */
  if (G.left <= 0 && !G.over && !G.sandbox) {
    if (!G.sudden) { G.sudden = true; G.events.push({ type: 'sudden', x: 0, y: 0, z: 0, who: -1 }); }
    for (const c of G.chickens) if (c.alive) c.pct = Math.min(999, c.pct + 4 * dt);
  }
  if (!G.over && !G.sandbox) {
    const left = G.chickens.filter(c => !c.out);
    if (left.length <= 1) { const win = left[0] || G.chickens.find(c => c.place === 1);     // both fell at once: the last to go takes it
      G.over = true; G.winner = win ? win.i : -1; if (win) { win.place = 1; if (!win.alive) respawn(G, win); }   /* there to take the bow */ G.events.push({ type: 'win', x: 0, y: 0, z: 0, who: G.winner }); G.haz.length = 0; G.eggs.length = 0; }
  }
}

const Brawl = { R, MAPS, use, get map() { return MAP; }, get mapId() { return mapId; }, LOBES, JUMP, DOCKS, DOCK_END, DOCK_W, SOLIDS, MOVES, DASH, RAD, LIVES, BACK, MATCH, ITEM_LIFE, RULES, BOO, eat, createGame, step, onLand, fenced, startMove, startDash, makeRng };
root.Brawl = Brawl;
if (typeof module !== 'undefined') module.exports = Brawl;
})(typeof window !== 'undefined' ? window : globalThis);
