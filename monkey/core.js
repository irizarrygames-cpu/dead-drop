/* DON'T WAKE THE MOUNTAIN, phase 1: how the monkey moves. No DOM in here, the test runs it in Node. */
(function (root) {
'use strict';
const B = typeof module !== 'undefined' ? require('./base.js') : { CFG, rng, hitBox, moveAxis, raycast, aimHook };
const { hitBox: boxAt, moveAxis: slide, raycast: ray, aimHook: aim } = B;
const C = B.CFG;

const M = {
  walk: 6, sprint: 11.5, accel: 85, air: 26, friction: 14, gravity: 26, jump: 9.6, coyote: 0.12, buffer: 0.14,
  rollT: 0.55, rollV: 12.5, stand: 1.5, low: 0.9, wallUp: 10.2, wallOut: 8.2, hardFall: 19, bagMax: 8, saddleMax: 4, rope: 7,
  maxSpeed: 34, tick: 1 / 120, linkMax: 7, linkMin: 2.5, ghost: 9
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- loot: what it is worth and how much it weighs ---------- */
const LOOT = {
  banana: ['Golden Banana', 100, 0.5], idol: ['Golden Idol', 400, 2], gem: ['Giant Gem', 300, 1.5], relic: ['Ancient Relic', 600, 3], crown: ['THE CROWN', 2000, 4]
};

/* ---------- the ten tools: pick two at camp ---------- */
const TOOLS = [
  { id: 'glider', name: 'Leaf Glider', note: 'Open it in the air to float far.', cool: 0.3, charges: -1 },
  { id: 'boots', name: 'Spring Boots', note: 'Huge jumps for 6 seconds.', cool: 14, charges: -1, time: 6 },
  { id: 'snack', name: 'Banana Snacks', note: 'Run and jump better. 3 bananas.', cool: 1, charges: 3, time: 7 },
  { id: 'claws', name: 'Wall Claws', note: 'Climb any wall for 6 seconds.', cool: 12, charges: -1, time: 6 },
  { id: 'shroom', name: 'Bouncy Mushroom', note: 'Plant it, land on it, fly.', cool: 3, charges: 3 },
  { id: 'pillow', name: 'Feather Pillow', note: 'Land on it and it never hurts.', cool: 2, charges: 3 },
  { id: 'pick', name: 'Pickaxe & Pitons', note: 'Crack crystals, or hammer a ledge in.', cool: 0.6, charges: -1 },
  { id: 'rocket', name: 'Rocket Umbrella', note: 'Blast upward, then drift down.', cool: 12, charges: -1 },
  { id: 'horn', name: 'Air Horn', note: 'So loud it throws you backwards.', cool: 5, charges: -1 },
  { id: 'balloon', name: 'Loot Balloon', note: 'Your bag weighs nothing for 10 seconds.', cool: 20, charges: -1, time: 10 }
];

/* ---------- the test mountain: camp in the south, summit in the north ---------- */
function makeMountain() {
  const L = { boxes: [], movers: [], killY: -14, ramps: [], vines: [], updrafts: [], loot: [], crystals: [], fires: [], signs: [], trees: [], spawn: [0, 0.01, 14], camp: { x: 0, z: 14, r: 7 } };
  const box = (x0, y0, z0, x1, y1, z1, kind, opt) => { const b = Object.assign({ min: [x0, y0, z0], max: [x1, y1, z1], mat: 'stone', hook: true, kind }, opt || {}); L.boxes.push(b); return b; };
  const loot = (id, x, y, z) => L.loot.push({ uid: 'L' + L.loot.length, id, pos: [x, y, z], state: 'here' });
  const fire = (x, y, z) => L.fires.push({ pos: [x, y, z], lit: false });
  /* 1. base camp */
  box(-18, -30, 2, 18, 0, 26, 'mud');
  for (const [x0, x1, z0, z1] of [[-20, -18, -100, 28], [18, 20, -100, 28], [-18, 18, 26, 28]]) box(x0, -30, z0, x1, x0 === -18 ? 3 : 2.4, z1, 'edge');
  fire(-5, 0, 13); loot('banana', 6, 0, 8);
  L.signs.push([0, 2.6, 4, 'RUN at the steps: you scramble up by yourself']);
  /* 2. waist high steps */
  box(-6, -30, -1, 6, 1.1, 2, 'root'); box(-6, -30, -4, 6, 2.2, -1, 'root'); box(-6, -30, -7, 6, 3.3, -4, 'root'); box(-8, -30, -16, 8, 4, -7, 'grass');
  loot('banana', -5, 3.3, -5.5);
  /* the ground either side of the steps */
  box(-18, -30, -11, -8, 0, 2, 'mud'); box(8, -30, -11, 11, 0, 2, 'mud'); box(-8, -30, -7, -6, 0, 2, 'mud'); box(6, -30, -7, 8, 0, 2, 'mud'); box(16, -30, -16, 18, 0, 2, 'mud');
  box(-18, -30, -16, -8, 4, -12, 'grass'); box(8, -30, -16, 10.8, 4, -12, 'grass');
  /* 3. roll under the fallen log */
  box(-8, 5.0, -12, 8, 7.4, -11, 'log'); box(-18, -30, -12, -8, 9, -11, 'cliff'); box(8, -30, -12, 10.8, 9, -11, 'cliff');
  L.signs.push([0, 6.6, -10.9, 'ROLL under the log  (C)']);
  fire(5, 4, -14.5);
  /* 4. the canyon: kick from wall to wall */
  box(-18, -30, -30, -2.2, 14, -16, 'cliff'); box(2.2, -30, -30, 10.8, 14, -16, 'cliff'); box(16.2, -30, -30, 18, 14, -16, 'cliff'); box(-2.2, -30, -28, 2.2, 4, -16, 'grass'); box(-2.2, -30, -30, 2.2, 13, -28, 'cliff');
  L.signs.push([0, 7, -17, 'JUMP at a wall, then JUMP again to kick off']);
  loot('gem', 0, 4, -26);
  /* a ledge part way up the back wall, and the top */
  box(-2.2, 9.2, -28, 2.2, 9.6, -26.4, 'ledge');
  box(-18, -30, -40, 18, 13, -30, 'grass');
  fire(-4, 13, -34); loot('idol', 9, 13, -37);
  /* 5. the vines over the gorge */
  box(-18, -30, -58, 18, 3, -40, 'grass');                 /* the gorge floor */
  box(-18, 3, -46, -14, 5.8, -40, 'root'); box(-18, 5.8, -43.5, -14, 8.6, -40, 'root'); box(-18, 8.6, -41.5, -14, 11.2, -40, 'root');     /* a way back up */
  box(-18, -30, -72, 18, 13, -58, 'grass');
  L.vines.push({ top: [0, 24, -45], len: 10 }, { top: [0, 24, -53], len: 10 }, { top: [9, 23, -46], len: 9 }, { top: [9, 23, -53], len: 9 });
  L.signs.push([0, 15.6, -39, 'JUMP into a vine to swing. JUMP again to let go']);
  loot('gem', 9, 3, -50);
  fire(-5, 13, -62);
  box(-18, -30, -86, 18, 13, -72, 'grass');
  /* 6. the ruins: stairs of broken stone to the top, and a quicker way for show-offs */
  for (let i = 0; i < 7; i++) box(-4, 13, -64 - i * 2 - 2, 4, 14 + i, -64 - i * 2, 'ruin');
  box(-10, 13, -86, 10, 20, -78, 'ruin');
  for (const [x, h] of [[-12, 17], [12, 18.5]]) box(x - 1.5, 13, -74, x + 1.5, h, -71, 'ruin');
  loot('relic', 12, 18.5, -72.5); loot('banana', -12, 17, -72.5);
  L.updrafts.push({ x: -13, z: -63, r: 2.2, top: 27 });
  /* 7. the summit */
  box(-18, -30, -100, 18, 20, -86, 'snow');
  box(-2, 20, -97, 2, 21, -93, 'ruin');
  loot('crown', 0, 21, -95); fire(7, 20, -84);
  /* the mud slide: the fast way down the east side */
  L.ramps.push({ x0: 11, x1: 16, z0: -30, z1: -7, y0: 13, y1: 4 }, { x0: 11, x1: 16, z0: -7, z1: 6, y0: 4, y1: 0 });
  L.signs.push([13.5, 15.6, -31, 'MUD SLIDE home: ROLL down it']);
  L.crystals.push({ pos: [-7, 0, 6], hp: 3 }, { pos: [-9, 4, -14], hp: 3 }, { pos: [7, 13, -68], hp: 3 });
  for (const b of [[-13, 0, 10, 7, 'oak'], [13, 0, 18, 8, 'oak'], [-12, 0, 20, 6, 'oak'], [-13, 4, -9, 6, 'oak'], [-12, 13, -36, 7, 'oak'], [6, 13, -33, 6, 'oak'], [-9, 13, -68, 8, 'oak']]) {
    const [x, y, z, h] = b; L.trees.push(b); box(x - 0.45, y, z - 0.45, x + 0.45, y + h, z + 0.45, 'trunk'); box(x - 1.8, y + h, z - 1.8, x + 1.8, y + h + 0.5, z + 1.8, 'branch');
  }
  return L;
}
/* (it levels out a little before the top, so the lip never catches your back) */
const rampY = (r, z) => r.y1 + (r.y0 - r.y1) * clamp((z - r.z1) / (r.z0 + 0.45 - r.z1), 0, 1);
/* z0 is the high far end, z1 the low near end */
const rampAt = (L, x, z) => L.ramps.find(r => x > r.x0 && x < r.x1 && z >= r.z0 && z <= r.z1) || null;
/* is something solid where a body of this height would be? */
function blocked(L, x, y, z, h) {
  if (boxAt(L, x, y, z, null, C.half, h)) return true;
  const r = rampAt(L, x, z); return !!r && y < rampY(r, z) - 1.4;
}

/* ---------- a new run ---------- */
function createGame(opt) {
  opt = opt || {};
  const L = makeMountain();
  const G = { L, t: 0, events: [], solo: true, banked: 0, won: false, best: 0, mushrooms: [], pillows: [], ledges: 0, hitstop: 0,
    p: { pos: L.spawn.slice(), vel: [0, 0, 0], yaw: 0, face: 0, grounded: true, coyote: 0, buffer: 0, airT: 0, stride: 0, hp: 100,
      roll: 0, rollCool: 0, rollDir: [0, -1], rollAge: 9, low: false, wallT: 0, wallN: [0, 0], lastWall: [0, 0], mantle: null, noMantle: 0, vine: null, noVine: 0, hook: null,
      stun: 0, glide: false, claws: false, climbing: false, slope: 0, fallV: 0, bag: [], saddle: [], checkpoint: L.spawn.slice(), jumpHeld: false, hookHeld: false, rollHeld: false, useHeld: [false, false], takeHeld: false, dropHeld: false, ghost: false, carry: null, braced: false, cut: false, cutT: 0, pebbleCool: 0, safe: L.spawn.slice() },
    tools: (opt.tools || ['glider', 'boots']).slice(0, 2).map(id => { const t = TOOLS.find(q => q.id === id) || TOOLS[0]; return { id: t.id, cool: 0, left: t.charges, on: 0 }; }),
    seat: 0, peers: [], packs: [], pebbles: [], drops: 0, reel: M.linkMax,
    goat: { pos: [2, 0.01, 15.5], vel: [0, 0, 0], yaw: 0, grounded: true, taut: false, bleatT: 18, hop: null, stuckT: 0 }, rand: B.rng(opt.seed || 7) };
  return G;
}
const bagWeight = bag => bag.reduce((a, id) => a + LOOT[id][2], 0);
const packOf = (G, owner) => G.packs.find(k => k.owner === owner) || null;
/* what is on your back, including a friend's backpack */
const weight = G => { const k = G.p.carry === null ? null : packOf(G, G.p.carry), friend = k ? 1.5 + bagWeight(k.bag) : 0; return G.tools.some(t => t.id === 'balloon' && t.on > 0) ? 0 : bagWeight(G.p.bag) + friend; };
const boost = (G, id) => G.tools.some(t => t.id === id && t.on > 0);
const say = (G, k, more) => G.events.push(Object.assign({ k }, more));
const height = p => p.low ? M.low : M.stand;

/* ---------- friends, ghosts and the rope ---------- */
const chest = pos => [pos[0], pos[1] + 0.75, pos[2]];
const livingPeers = G => G.peers.filter(q => !q.ghost && !q.away);
function revive(G, at) {
  const p = G.p, k = packOf(G, G.seat);
  p.ghost = false; p.pos = at.slice(); p.safe = at.slice(); p.vel = [0, 0, 0]; p.hp = 100; p.cut = false; p.fallV = 0; p.airT = 0;
  if (k) { p.bag = k.bag.slice(); G.packs.splice(G.packs.indexOf(k), 1); }
  say(G, 'revived', { pos: at.slice() });
}
function die(G, why) {
  const p = G.p;
  if (!livingPeers(G).length) { respawn(G, why); return; }
  const at = (why === 'lost' || why === 'fall') ? p.safe.slice() : p.pos.slice();
  if (p.carry !== null) dropPack(G, at);
  p.ghost = true; p.braced = false; p.hung = false; p.vine = null; p.hook = null; p.mantle = null; p.glide = false; p.roll = 0; p.low = false; p.stun = 0; p.hp = 0; p.vel = [0, 0, 0]; p.pos = [at[0], at[1] + 1, at[2]];
  G.packs = G.packs.filter(k => k.owner !== G.seat); G.packs.push({ owner: G.seat, bag: p.bag.slice(), pos: at.slice(), by: null });
  say(G, 'died', { pos: at, bag: p.bag.slice(), owner: G.seat }); p.bag = [];
}
function dropPack(G, at) {
  const k = packOf(G, G.p.carry); G.p.carry = null;
  if (!k) return; k.by = null; k.pos = at.slice(); say(G, 'packdrop', { owner: k.owner, pos: at.slice() });
}
/* ghosts float through everything and can only throw pebbles */
function ghostStep(G, inp, dt) {
  const p = G.p, sy = Math.sin(inp.yaw), cy = Math.cos(inp.yaw);
  let wx = -sy * (inp.mz || 0) + cy * (inp.mx || 0), wz = -cy * (inp.mz || 0) - sy * (inp.mx || 0); const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  const k = 1 - Math.exp(-8 * dt), up = (inp.jump ? 1 : 0) - (inp.roll ? 1 : 0), sp = M.ghost * (inp.sprint ? 1.6 : 1);
  p.vel[0] += (wx * sp - p.vel[0]) * k; p.vel[1] += (up * 6 - p.vel[1]) * k; p.vel[2] += (wz * sp - p.vel[2]) * k;
  for (let a = 0; a < 3; a++) p.pos[a] += p.vel[a] * dt;
  p.pos[0] = clamp(p.pos[0], -28, 28); p.pos[1] = clamp(p.pos[1], -6, 40); p.pos[2] = clamp(p.pos[2], -110, 34);
  if (wl > 0.15) p.face = Math.atan2(-wx, -wz);
  p.grounded = false;
  p.pebbleCool = Math.max(0, p.pebbleCool - dt);
  if ((inp.use1 || inp.use2) && p.pebbleCool <= 0) {
    p.pebbleCool = 0.7; const c = Math.cos(inp.pitch || 0), d = [-sy * c, Math.sin(inp.pitch || 0), -cy * c];
    const q = { pos: [p.pos[0] + d[0], p.pos[1] + 1 + d[1], p.pos[2] + d[2]], vel: [d[0] * 18, d[1] * 18 + 2, d[2] * 18], life: 2.5 };
    G.pebbles.push(q); say(G, 'pebble', { pos: q.pos.slice(), vel: q.vel.slice() });
  }
}
function pebbleStep(G, dt) {
  const p = G.p;
  for (let i = G.pebbles.length - 1; i >= 0; i--) {
    const q = G.pebbles[i]; q.life -= dt; q.vel[1] -= 14 * dt; for (let a = 0; a < 3; a++) q.pos[a] += q.vel[a] * dt;
    const c = chest(p.pos);
    if (!p.ghost && Math.hypot(q.pos[0] - c[0], q.pos[1] - c[1], q.pos[2] - c[2]) < 0.75) { p.vel[0] += q.vel[0] * 0.16; p.vel[2] += q.vel[2] * 0.16; if (p.grounded) p.vel[1] = 2.5; p.grounded = false; say(G, 'bonk', { pos: q.pos.slice() }); G.pebbles.splice(i, 1); }
    else if (q.life <= 0 || blocked(G.L, q.pos[0], q.pos[1], q.pos[2], 0.1)) G.pebbles.splice(i, 1);
  }
}
/* who you are tied to: the next living monkey before and after you in line */
function neighbours(G) {
  if (G.p.ghost || G.p.cut) return [];
  const line = G.peers.filter(q => !q.ghost && !q.cut && !q.away);
  const before = line.filter(q => q.seat < G.seat).sort((a, b) => b.seat - a.seat)[0], after = line.filter(q => q.seat > G.seat).sort((a, b) => a.seat - b.seat)[0];
  return [before, after].filter(Boolean);
}
const linkLength = (G, q) => Math.min(G.reel, q.reel || M.linkMax);
/* how easily the rope moves someone: braced barely at all, in the air completely, and gold makes you drag others */
const give = (braced, grounded, w) => braced ? 0.001 : grounded ? 0.3 + w * 0.01 : 1 + w * 0.16;
/* the rope never snaps. each screen moves only its own monkey, by its own share of the pull */
function ropeStep(G, inp, dt) {
  const p = G.p; let hauling = false, held = false;
  const share = q => { const mine = give(p.braced, p.grounded || p.climbing, weight(G)); return mine / (mine + give(q.braced, q.grounded, q.weight || 0)); };
  for (const q of neighbours(G)) {
    const a = chest(p.pos), b = chest(q.pos), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1, len = linkLength(G, q);
    if (d > 24) continue;      /* (that far apart only happens when someone has just jumped back to a campfire) */
    /* dangling under a friend: it stays that way while you climb, until you are nearly level with them */
    const under = !p.grounded && b[1] > a[1] + 1 && (d > len || p.hung);
    if (under && share(q) > 0.5) { held = true; if (inp.jump) hauling = true; }
    if (d <= len) continue;
    const nx = dx / d, ny = dy / d, nz = dz / d, part = share(q);
    let pull = (d - len) * part * Math.min(1, dt * 16);
    if (d > len + 3) pull = Math.max(pull, (d - len - 3) * Math.min(1, part * 2) * 0.5);
    for (const [ax, n] of [[1, ny], [0, nx], [2, nz]]) { const to = p.pos.slice(); to[ax] += n * pull; if (!blocked(G.L, to[0], to[1], to[2], height(p))) p.pos = to; }
    const out = -(p.vel[0] * nx + p.vel[1] * ny + p.vel[2] * nz), cut = !p.grounded || p.braced || d > len + 1.5 ? Math.max(0, out) * Math.min(1, part * 2) : 0;      /* on your feet you can drag a friend along */
    if (out > 9 && part > 0.5) say(G, 'catch');
    p.vel[0] += nx * cut; p.vel[1] += ny * cut; p.vel[2] += nz * cut;
  }
  p.hung = held && !p.vine && !p.hook && !p.mantle;
  /* dangling: hold jump to climb your friend's rope */
  if (p.hung && hauling) { const up = [p.pos[0], p.pos[1] + 5 * dt, p.pos[2]]; p.vel = [0, 0, 0]; p.airT = 0; if (!blocked(G.L, up[0], up[1], up[2], height(p))) p.pos = up; }
}

/* ---------- the pieces of moving ---------- */
function respawn(G, why) {
  const p = G.p; p.pos = p.checkpoint.slice(); p.safe = p.pos.slice(); p.cut = false; p.carry = null; p.hung = false; p.vel = [0, 0, 0]; p.hp = 100; p.roll = 0; p.low = false; p.vine = null; p.hook = null; p.mantle = null; p.glide = false; p.stun = 0; p.fallV = 0;
  G.goat.pos = [p.pos[0] + 1.2, p.pos[1] + 0.05, p.pos[2] + 0.6]; G.goat.vel = [0, 0, 0]; G.goat.hop = null;
  say(G, 'respawn', { why });
}
function startMantle(G, top, end) {
  const p = G.p, rise = top - p.pos[1];
  p.mantle = { from: p.pos.slice(), up: [p.pos[0], top + 0.02, p.pos[2]], end, t: 0, time: 0.1 + rise * 0.09, keep: [p.vel[0], p.vel[2]] };
  p.vel = [0, 0, 0]; p.hook = null; p.vine = null; p.glide = false; say(G, 'scramble');
}
/* is there a ledge just ahead that can be climbed without breaking stride? */
function findLedge(G, dx, dz, reach) {
  const p = G.p, L = G.L;
  if (p.noMantle > 0) return false;
  const ax = Math.abs(dx) > Math.abs(dz) ? 0 : 2, s = Math.sign(ax === 0 ? dx : dz);
  if (!s) return false;
  const probe = p.pos.slice(); probe[ax] += s * 0.24;
  const b = boxAt(L, probe[0], probe[1], probe[2], null, C.half, M.stand) || boxAt(L, probe[0], probe[1] + 0.9, probe[2], null, C.half, M.stand);
  if (!b || b.kind === 'edge') return false;
  let top = b.max[1];
  for (let i = 0; i < 4; i++) { const above = boxAt(L, probe[0], top + 0.001, probe[2], null, C.half, M.stand); if (!above || above.max[1] <= top) break; top = above.max[1]; }
  const rise = top - p.pos[1];
  if (rise <= 0.05 || rise > reach) return false;
  const end = [p.pos[0], top + 0.02, p.pos[2]]; end[ax] = (s > 0 ? b.min[ax] : b.max[ax]) + s * (C.half + 0.14);
  if (blocked(L, p.pos[0], top + 0.02, p.pos[2], M.stand) || blocked(L, end[0], end[1], end[2], M.stand)) return false;
  startMantle(G, top, end);
  return true;
}
function land(G, speed) {
  const p = G.p;
  const soft = G.pillows.some(q => Math.hypot(q.pos[0] - p.pos[0], q.pos[2] - p.pos[2]) < 2 && Math.abs(q.pos[1] - p.pos[1]) < 1);
  const shroom = G.mushrooms.find(q => Math.hypot(q.pos[0] - p.pos[0], q.pos[2] - p.pos[2]) < 1.3 && Math.abs(q.pos[1] - p.pos[1]) < 0.7);
  if (shroom) { p.vel[1] = 18.5; p.grounded = false; p.coyote = 0; p.airT = 0; shroom.squash = 1; say(G, 'bounce'); return; }
  const w = weight(G), loud = clamp((speed - 6) / 20, 0, 1) * (1 + w * 0.12);
  if (soft) { say(G, 'poof'); return; }
  if (speed > M.hardFall) {
    /* tuck and roll just before you hit and it costs nothing */
    if (p.rollAge < 0.3) { p.roll = M.rollT; p.low = true; const h = Math.hypot(p.vel[0], p.vel[2]) || 1; p.rollDir = h > 1 ? [p.vel[0] / h, p.vel[2] / h] : [-Math.sin(p.face), -Math.cos(p.face)]; say(G, 'save'); return; }
    const hurt = Math.round((speed - M.hardFall) * 7); p.hp -= hurt; p.stun = 0.45; p.vel[0] *= 0.2; p.vel[2] *= 0.2; G.hitstop = 0.07; say(G, 'slam', { loud });
    if (p.hp <= 0) die(G, 'fall');
  } else say(G, 'land', { v: speed, loud });
}

/* ---------- tools ---------- */
function addLedge(G, b) { const L = G.L; L.boxes.push(b); G.ledges++; const old = L.boxes.filter(x => x.kind === 'piton'); if (old.length > 6) L.boxes.splice(L.boxes.indexOf(old[0]), 1); L.grid = null; }
function useTool(G, i, inp) {
  const p = G.p, L = G.L, t = G.tools[i]; if (!t) return;
  const def = TOOLS.find(q => q.id === t.id), fx = -Math.sin(p.face), fz = -Math.cos(p.face);
  if (t.id === 'glider') { if (p.glide) { p.glide = false; say(G, 'glideOff'); } else if (!p.grounded && !p.vine && !p.mantle) { p.glide = true; p.hook = null; say(G, 'glide'); } return; }
  if (t.cool > 0 || t.left === 0) { say(G, 'no'); return; }
  if (t.id === 'boots' || t.id === 'snack' || t.id === 'claws' || t.id === 'balloon') { t.on = def.time; say(G, t.id); }
  else if (t.id === 'shroom' || t.id === 'pillow') {
    const q = [p.pos[0] + (p.grounded ? fx * 1.6 : 0), p.pos[1] + 0.6, p.pos[2] + (p.grounded ? fz * 1.6 : 0)];
    const down = ray(L, q, [0, -1, 0], 30), r = rampAt(L, q[0], q[2]);
    const y = Math.max(down ? down.p[1] : -99, r ? rampY(r, q[2]) : -99);
    if (y < -50) { say(G, 'no'); return; }
    const list = t.id === 'shroom' ? G.mushrooms : G.pillows; list.push({ pos: [q[0], y, q[2]], squash: 0 }); if (list.length > 3) list.shift(); say(G, t.id, { pos: [q[0], y, q[2]] });
  } else if (t.id === 'pick') {
    const c = L.crystals.find(c => c.hp > 0 && Math.hypot(c.pos[0] - p.pos[0], c.pos[2] - p.pos[2]) < 2.6 && Math.abs(c.pos[1] - p.pos[1]) < 1.8);
    if (c) { c.hp--; say(G, 'chip', { pos: c.pos, i: L.crystals.indexOf(c), hp: c.hp }); if (c.hp <= 0) { L.loot.push({ uid: 'C' + L.crystals.indexOf(c), id: 'gem', pos: c.pos.slice(), state: 'here' }); say(G, 'shatter', { pos: c.pos }); } }
    else {
      /* hammer a ledge into the wall in front */
      const hit = ray(L, [p.pos[0], p.pos[1] + 0.8, p.pos[2]], [fx, 0, fz], 2);
      if (!hit || hit.box.kind === 'edge' || hit.n[1] !== 0) { say(G, 'swing'); t.cool = def.cool; return; }
      const cx = hit.p[0] + hit.n[0] * 0.45, cz = hit.p[2] + hit.n[2] * 0.45, y = p.pos[1] + (p.grounded ? 1.75 : -0.1);
      const b = { min: [cx - (hit.n[0] ? 0.45 : 0.7), y - 0.18, cz - (hit.n[2] ? 0.45 : 0.7)], max: [cx + (hit.n[0] ? 0.45 : 0.7), y, cz + (hit.n[2] ? 0.45 : 0.7)], mat: 'wood', hook: true, kind: 'piton' };
      const pokes = p.pos[0] + C.half > b.min[0] && p.pos[0] - C.half < b.max[0] && p.pos[2] + C.half > b.min[2] && p.pos[2] - C.half < b.max[2] && p.pos[1] + M.stand > b.min[1] && p.pos[1] < b.max[1];
      if (pokes) { say(G, 'no'); return; }
      addLedge(G, b); say(G, 'piton', { pos: [cx, y, cz], min: b.min, max: b.max });
    }
  } else if (t.id === 'rocket') { p.vel[1] = 17; p.grounded = false; p.coyote = 0; p.vine = null; p.hook = null; p.mantle = null; p.glide = false; t.on = 2.6; say(G, 'rocket'); }
  else if (t.id === 'horn') { p.vel[0] -= fx * 11; p.vel[2] -= fz * 11; p.vel[1] = Math.max(p.vel[1], 6.5); p.grounded = false; p.coyote = 0; p.vine = null; p.mantle = null; p.stun = 0.18; say(G, 'horn'); say(G, 'bleat', { startled: true }); }
  t.cool = def.cool; if (t.left > 0) t.left--;
}

/* ---------- one step. input: mx mz (stick, forward is mz), sprint jump roll hook use1 use2 take drop, yaw pitch (the camera) ---------- */
function step(G, inp, dt) {
  const p = G.p, L = G.L;
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  G.t += dt;
  G.solo = !G.peers.length;
  pebbleStep(G, dt);
  const press = (name, held) => { const yes = !!inp[name] && !p[held]; p[held] = !!inp[name]; return yes; };
  const jumpP = press('jump', 'jumpHeld'), hookP = press('hook', 'hookHeld'), rollP = press('roll', 'rollHeld'), takeP = press('take', 'takeHeld'), dropP = press('drop', 'dropHeld');
  if (p.ghost) { ghostStep(G, inp, dt); if (!livingPeers(G).length) { p.ghost = false; const k = packOf(G, G.seat); if (k) { p.bag = k.bag.slice(); } G.packs.length = 0; respawn(G, 'wipe'); } return; }
  p.buffer = jumpP ? M.buffer : Math.max(0, p.buffer - dt);
  p.rollAge = rollP ? 0 : p.rollAge + dt;
  p.stun = Math.max(0, p.stun - dt); p.rollCool = Math.max(0, p.rollCool - dt); p.noMantle = Math.max(0, p.noMantle - dt); p.noVine = Math.max(0, p.noVine - dt); p.wallT = Math.max(0, p.wallT - dt);
  for (const t of G.tools) { t.cool = Math.max(0, t.cool - dt); t.on = Math.max(0, t.on - dt); }
  for (const m of G.mushrooms) m.squash = Math.max(0, m.squash - dt * 4);
  [inp.use1, inp.use2].forEach((u, i) => { if (u && !p.useHeld[i]) useTool(G, i, inp); p.useHeld[i] = !!u; });

  /* rope work, when there are friends on it */
  p.braced = !G.solo && !!inp.brace && p.grounded && !p.cut;
  if (!G.solo) {
    if (inp.reelIn) G.reel = Math.max(M.linkMin, G.reel - 3 * dt);
    if (inp.reelOut) G.reel = Math.min(M.linkMax, G.reel + 3 * dt);
    if (inp.cut && !p.cut) { p.cutT += dt; if (p.cutT > 0.8) { p.cut = true; p.cutT = 0; say(G, 'snip'); } } else p.cutT = 0;
  }

  /* what you carry */
  if (takeP) take(G);
  if (dropP && p.bag.length) { const id = p.bag.pop(); L.loot.push({ id, pos: [p.pos[0] - Math.sin(p.face) * 1.2, p.pos[1], p.pos[2] - Math.cos(p.face) * 1.2], state: 'here' }); const l = L.loot[L.loot.length - 1]; l.uid = G.seat + '-' + (++G.drops); if (blocked(L, l.pos[0], l.pos[1] + 0.05, l.pos[2], 0.5)) l.pos = p.pos.slice(); say(G, 'drop', { uid: l.uid, id, pos: l.pos.slice() }); }
  else if (dropP && p.carry !== null) dropPack(G, p.pos);

  const w = weight(G), slow = (p.braced ? 0.12 : 1) / (1 + w * 0.055), grav = M.gravity * (1 + w * 0.028), lift = Math.max(0.62, 1 - w * 0.028);
  const snack = boost(G, 'snack'), jumpV = M.jump * lift * (boost(G, 'boots') ? 1.55 : 1) * (snack ? 1.15 : 1);

  if (p.mantle) {
    const m = p.mantle; m.t = Math.min(1, m.t + dt / m.time);
    const a = m.t < 0.6 ? m.from : m.up, b = m.t < 0.6 ? m.up : m.end; let k = m.t < 0.6 ? m.t / 0.6 : (m.t - 0.6) / 0.4; k = k * k * (3 - 2 * k);
    for (let i = 0; i < 3; i++) p.pos[i] = a[i] + (b[i] - a[i]) * k;
    if (m.t >= 1) { p.vel = [m.keep[0], 0, m.keep[1]]; p.mantle = null; p.grounded = true; p.coyote = M.coyote; }
    after(G, inp, dt, w); return;
  }

  /* the stick, turned by the camera */
  const sy = Math.sin(inp.yaw), cy = Math.cos(inp.yaw);
  let wx = -sy * (inp.mz || 0) + cy * (inp.mx || 0), wz = -cy * (inp.mz || 0) - sy * (inp.mx || 0);
  let wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; wl = 1; }
  if (p.stun > 0) { wx = wz = wl = 0; }
  if (wl > 0.15) p.face = Math.atan2(-wx, -wz);
  p.yaw = inp.yaw;
  const top = (inp.sprint ? M.sprint : M.walk) * slow * (snack ? 1.3 : 1);

  /* roll */
  if (rollP && p.grounded && p.roll <= 0 && p.rollCool <= 0 && p.stun <= 0) {
    p.rollDir = wl > 0.1 ? [wx / wl, wz / wl] : [-Math.sin(p.face), -Math.cos(p.face)];
    p.roll = M.rollT; p.low = true; p.rollSpeed = Math.max(M.rollV * (0.45 + 0.55 * slow), Math.hypot(p.vel[0], p.vel[2]) + 1.5); say(G, 'roll');
  }
  if (p.roll > 0) {
    p.roll -= dt;
    /* rolling downhill keeps going, faster and faster */
    if (p.slope > 0 && inp.roll) p.roll = Math.max(p.roll, 0.15);
    if (p.roll <= 0) p.rollCool = 0.12;
  }
  if (p.roll <= 0 && p.low && !blocked(L, p.pos[0], p.pos[1], p.pos[2], M.stand)) p.low = false;

  /* grapple: a straight yank to whatever you point at */
  if (hookP && G.solo) {
    const eye = [p.pos[0], p.pos[1] + C.eye, p.pos[2]], a = aim(L, eye, inp.yaw, inp.pitch || 0, true);
    if (a.ok && a.hit.box.kind !== 'edge') { p.hook = { p: a.hit.p.slice(), len: a.hit.t, t: 0 }; p.roll = 0; p.vine = null; p.glide = false; if (p.grounded) { p.vel[1] = Math.max(p.vel[1], 5); p.grounded = false; p.coyote = 0; } say(G, 'hook'); }
    else say(G, 'miss');
  }
  if (p.hook && !inp.hook) { p.hook = null; say(G, 'unhook'); }

  const v = p.vel;
  /* vines: fly into one and you are swinging */
  if (!p.vine && !p.grounded && p.noVine <= 0 && !p.hook) for (const q of L.vines) {
    const dx = p.pos[0] - q.top[0], dy = p.pos[1] + 1.1 - q.top[1], dz = p.pos[2] - q.top[2], d = Math.hypot(dx, dy, dz);
    if (Math.hypot(dx, dz) < 8 && d <= q.len + 1.1 && d > q.len - 3.2 && Math.hypot(p.pos[0] - q.top[0], p.pos[2] - q.top[2]) < q.len * 0.75) { p.vine = { q, len: clamp(d, q.len - 3, q.len + 1.1), t: 0 }; p.glide = false; p.roll = 0; p.lastWall = [0, 0]; say(G, 'vine'); break; }
  }

  if (p.vine) {
    const q = p.vine.q; p.vine.t += dt;
    v[1] -= grav * dt;
    v[0] += wx * 9 * dt; v[2] += wz * 9 * dt;
    /* the vine only ever holds you in: it stops you flying outward and draws any slack back, without ever flinging you */
    const dx = p.pos[0] - q.top[0], dy = p.pos[1] + 1.1 - q.top[1], dz = p.pos[2] - q.top[2], d = Math.hypot(dx, dy, dz) || 1;
    p.vine.len = Math.max(Math.min(p.vine.len, q.len), p.vine.len - 2 * dt);
    if (d > p.vine.len - 0.02) { const nx = dx / d, ny = dy / d, nz = dz / d, out = v[0] * nx + v[1] * ny + v[2] * nz, pull = Math.min(5, Math.max(0, d - p.vine.len) * 8), cut = Math.max(0, out + pull); v[0] -= nx * cut; v[1] -= ny * cut; v[2] -= nz * cut; }
    if (p.pos[1] + 1.1 > q.top[1] - 2 && v[1] > 0) v[1] = 0;
    const damp = Math.exp(-0.12 * dt); v[0] *= damp; v[2] *= damp;
    if (p.buffer > 0 && p.vine.t > 0.12) { p.vine = null; p.noVine = 0.45; p.buffer = 0; const h = Math.hypot(v[0], v[2]) || 1; v[0] += v[0] / h * 3; v[2] += v[2] / h * 3; v[1] = Math.max(v[1], 0) + 7.5 * lift; say(G, 'jump'); }
  } else if (p.roll > 0) {
    p.rollSpeed = p.slope > 0 ? Math.min(26, p.rollSpeed + p.slope * 34 * dt) : Math.max(M.walk * slow, p.rollSpeed - 5 * dt);
    if (wl > 0.1) { const k = Math.min(1, dt * 3), nx = p.rollDir[0] + (wx / wl - p.rollDir[0]) * k, nz = p.rollDir[1] + (wz / wl - p.rollDir[1]) * k, n = Math.hypot(nx, nz) || 1; p.rollDir = [nx / n, nz / n]; }
    v[0] = p.rollDir[0] * p.rollSpeed; v[2] = p.rollDir[1] * p.rollSpeed;
  } else if (p.grounded && !p.hook) {
    const tx = wx * top * (p.low ? 0.5 : 1), tz = wz * top * (p.low ? 0.5 : 1);
    const acc = Math.max(wl > 0.01 ? M.accel : 0, M.friction * Math.max(M.walk, Math.hypot(v[0], v[2]))) * dt;
    const dx = tx - v[0], dz = tz - v[2], d = Math.hypot(dx, dz);
    if (d <= acc) { v[0] = tx; v[2] = tz; } else { v[0] += dx / d * acc; v[2] += dz / d * acc; }
  } else if (p.stun <= 0 && wl > 0.01) {
    /* steering in the air adds speed where you push and never takes your momentum away */
    const along = (v[0] * wx + v[2] * wz) / wl, add = Math.min(M.air * dt, Math.max(0, top - along));
    v[0] += wx / wl * add; v[2] += wz / wl * add;
  } else if (!p.hook) { const k = Math.exp(-0.5 * dt); v[0] *= k; v[2] *= k; }

  if (!p.vine) v[1] -= grav * (p.hook ? 0.4 : 1) * dt;
  if (p.hook) {
    const H = p.hook; H.t += dt;
    let dx = H.p[0] - p.pos[0], dy = H.p[1] - (p.pos[1] + 1), dz = H.p[2] - p.pos[2]; const d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
    v[0] += dx * C.hookPull * dt; v[1] += dy * C.hookPull * dt; v[2] += dz * C.hookPull * dt;
    H.len = Math.max(1, Math.min(H.len, d) - C.hookReel * slow * dt);
    const radial = v[0] * dx + v[1] * dy + v[2] * dz;
    if (d > H.len + 0.02 && radial < C.hookReel * slow * 0.75) { const add = (C.hookReel * slow * 0.75 - radial) * Math.min(1, dt * 9); v[0] += dx * add; v[1] += dy * add; v[2] += dz * add; }
    const r2 = v[0] * dx + v[1] * dy + v[2] * dz, k2 = Math.exp(-0.9 * dt);
    v[0] = dx * r2 + (v[0] - dx * r2) * k2; v[1] = dy * r2 + (v[1] - dy * r2) * k2; v[2] = dz * r2 + (v[2] - dz * r2) * k2;
    if (d < 1.5) { const k = Math.exp(-14 * dt); v[0] *= k; v[1] *= k; v[2] *= k; }
  }

  /* jumping and wall kicks */
  if (p.buffer > 0 && p.stun <= 0 && !p.vine && !p.braced) {
    const roomUp = !(p.low && blocked(L, p.pos[0], p.pos[1], p.pos[2], M.stand));
    if (p.hook) { p.hook = null; v[1] = Math.max(v[1] + 4, jumpV * 0.9); p.buffer = 0; say(G, 'jump'); }
    else if ((p.grounded || p.coyote > 0) && roomUp) {
      /* a jump out of a roll or slide keeps all that speed */
      v[1] = jumpV; p.grounded = false; p.coyote = 0; p.buffer = 0; p.roll = 0; say(G, 'jump');
    } else if (p.wallT > 0 && !(p.wallN[0] === p.lastWall[0] && p.wallN[1] === p.lastWall[1])) {
      const out = M.wallOut * lift;
      v[0] = p.wallN[0] * out + (p.wallN[0] ? v[0] * 0 : v[0] * 0.5); v[2] = p.wallN[1] * out + (p.wallN[1] ? 0 : v[2] * 0.5); v[1] = M.wallUp * lift * (boost(G, 'boots') ? 1.25 : 1);
      p.lastWall = p.wallN.slice(); p.wallT = 0; p.buffer = 0; p.face = Math.atan2(-p.wallN[0], -p.wallN[1]); p.noMantle = 0; p.glide = false; say(G, 'walljump');
    }
  }
  /* wall claws: push into any wall and go up it */
  p.climbing = false;
  if (boost(G, 'claws') && wl > 0.2 && p.roll <= 0 && !p.vine) {
    const q = [p.pos[0] + wx * 0.28, p.pos[1] + 0.3, p.pos[2] + wz * 0.28], b = boxAt(L, q[0], q[1], q[2], null, C.half, height(p));
    if (b && b.kind !== 'edge') { v[1] = 5 * slow; p.climbing = true; p.grounded = false; }
  }
  if (p.glide) {
    if (p.grounded || p.hook || p.vine) p.glide = false;
    else {
      const h = Math.hypot(v[0], v[2]), dir = wl > 0.1 ? [wx / wl, wz / wl] : [-Math.sin(p.face), -Math.cos(p.face)], want = 11 * slow + Math.max(0, h - 11) * 0.98, k = Math.min(1, dt * 3);
      v[0] += (dir[0] * want - v[0]) * k; v[2] += (dir[1] * want - v[2]) * k;
      if (v[1] < -2.4 - w * 0.3) v[1] = -2.4 - w * 0.3;
    }
  }
  if (boost(G, 'rocket') && !p.grounded && v[1] < -4.5) v[1] = -4.5;
  for (const u of L.updrafts) if (Math.hypot(p.pos[0] - u.x, p.pos[2] - u.z) < u.r && p.pos[1] < u.top && !p.grounded) v[1] = Math.min(v[1] + (p.glide ? 62 : 34) * dt, p.glide ? 9 : 3);

  const sp = Math.hypot(v[0], v[1], v[2]); if (sp > M.maxSpeed) { const k = M.maxSpeed / sp; v[0] *= k; v[1] *= k; v[2] *= k; }

  /* move, one axis at a time */
  const wasGrounded = p.grounded, fallSpeed = -v[1], h = height(p);
  let hitX = 0, hitZ = 0;
  for (const a of [0, 2]) {
    const want = v[a] * dt, before = p.pos[a];
    let b = slide(L, p.pos, a, want, C.half, h);
    if (!b && blocked(L, p.pos[0], p.pos[1], p.pos[2], h)) { p.pos[a] = before; b = true; }
    if (b) {
      let stepped = false;
      if (wasGrounded && b.max && b.max[1] - p.pos[1] <= C.stepUp && b.max[1] > p.pos[1]) {
        const q = p.pos.slice(); q[1] = b.max[1] + 0.001; q[a] = before + want;
        if (!blocked(L, p.pos[0], q[1], p.pos[2], h) && !blocked(L, q[0], q[1], q[2], h)) { p.pos = q; stepped = true; }
      }
      if (!stepped) { if (a === 0) hitX = Math.sign(want); else hitZ = Math.sign(want); }
    }
  }
  p.grounded = false;
  const vy = v[1] * dt, floorHit = slide(L, p.pos, 1, vy, C.half, h);
  if (floorHit) { if (vy < 0) p.grounded = true; v[1] = 0; }
  if (!p.grounded && v[1] <= 0 && boxAt(L, p.pos[0], p.pos[1] - 0.03, p.pos[2], null, C.half, h)) p.grounded = true;
  p.slope = 0;
  const r = rampAt(L, p.pos[0], p.pos[2]);
  if (r) {
    const ry = rampY(r, p.pos[2]);
    if (p.hook) { if (p.pos[1] < ry) { p.pos[1] = ry; v[1] = Math.max(0, v[1]); } }
    else if (p.pos[1] <= ry + (wasGrounded && v[1] <= 0 ? 0.55 : 0.02) && p.pos[1] > ry - 1.5) {
      p.pos[1] = ry; p.grounded = true; v[1] = 0;
      /* how steep it is in the direction you are going: more than zero means downhill */
      const s = Math.hypot(v[0], v[2]); p.slope = s > 0.5 && v[2] > 0 ? (r.y0 - r.y1) / (r.z1 - r.z0) * (v[2] / s) : 0;
    }
  }
  if (hitX) v[0] = 0; if (hitZ) v[2] = 0;

  if (p.grounded) {
    if (!wasGrounded) { p.vine = null; p.glide = false; if (p.airT > 0.15) land(G, fallSpeed); }
    if (p.grounded) {
      p.coyote = M.coyote; p.airT = 0; p.lastWall = [0, 0];
      const hs = Math.hypot(v[0], v[2]);
      if (hs > 0.5 && !p.hook && p.roll <= 0) { const before = Math.floor(p.stride / Math.PI); p.stride += hs * dt * (hs > 8 ? 0.95 : 1.5); if (Math.floor(p.stride / Math.PI) !== before) say(G, 'step', { run: hs > 8, loud: (hs / M.sprint) * (0.25 + w * 0.09) }); }
    }
  } else { p.coyote = Math.max(0, p.coyote - dt); p.airT += dt; }

  /* walls you touch in the air, and ledges you can pull yourself over */
  if (!p.grounded && (hitX || hitZ) && !p.vine) {
    const n = Math.abs(v[0]) + Math.abs(wx) >= Math.abs(v[2]) + Math.abs(wz) && hitX ? [-hitX, 0] : hitZ ? [0, -hitZ] : [-hitX, 0];
    p.wallN = n; p.wallT = 0.16;
  }
  if ((hitX || hitZ) && p.roll <= 0 && p.stun <= 0 && !p.vine) {
    let dx = hitX, dz = hitZ; if (dx && dz) { if (Math.abs(wx) >= Math.abs(wz)) dz = 0; else dx = 0; }
    if (p.hook) findLedge(G, dx, dz, 2.3);
    else if (wx * dx + wz * dz > 0.3 && (p.grounded || v[1] < 5)) findLedge(G, dx, dz, p.grounded ? 1.2 : 1.45);
  }
  after(G, inp, dt, w);
}

/* pick things up, or hand your top item to the goat */
function lootNear(G) {
  const p = G.p; let best = null, bd = 1.9;
  for (const l of G.L.loot) { if (l.state !== 'here' || Math.abs(l.pos[1] - p.pos[1]) > 1.6) continue; const d = Math.hypot(l.pos[0] - p.pos[0], l.pos[2] - p.pos[2]); if (d < bd) { bd = d; best = l; } }
  return best;
}
function goatNear(G) { return G.solo && Math.hypot(G.goat.pos[0] - G.p.pos[0], G.goat.pos[2] - G.p.pos[2]) < 2.4 && Math.abs(G.goat.pos[1] - G.p.pos[1]) < 1.5; }
function packNear(G) {
  const p = G.p; if (p.carry !== null) return null;
  return G.packs.find(k => k.by === null && k.owner !== G.seat && Math.abs(k.pos[1] - p.pos[1]) < 1.8 && Math.hypot(k.pos[0] - p.pos[0], k.pos[2] - p.pos[2]) < 2) || null;
}
function take(G) {
  const p = G.p, k = packNear(G), l = lootNear(G);
  if (k) { k.by = G.seat; p.carry = k.owner; say(G, 'pack', { owner: k.owner }); }
  else if (l) { if (p.bag.length >= M.bagMax) { say(G, 'full'); return; } l.state = 'taken'; p.bag.push(l.id); say(G, 'take', { id: l.id, uid: l.uid }); }
  else if (goatNear(G) && p.bag.length && p.saddle.length < M.saddleMax) { p.saddle.push(p.bag.pop()); say(G, 'saddle'); }
  else say(G, 'no');
}

/* everything that happens around you once you have moved */
function after(G, inp, dt, w) {
  const p = G.p, L = G.L;
  if (p.grounded && !p.hung) p.safe = p.pos.slice();
  if (G.solo) goatStep(G, inp, dt); else ropeStep(G, inp, dt);
  for (let i = 0; i < L.fires.length; i++) {
    const f = L.fires[i]; if (Math.hypot(f.pos[0] - p.pos[0], f.pos[2] - p.pos[2]) >= 2.4 || Math.abs(f.pos[1] - p.pos[1]) >= 1.5) continue;
    if (!f.lit) { f.lit = true; p.checkpoint = [f.pos[0] + 1.2, f.pos[1] + 0.02, f.pos[2]]; p.hp = 100; say(G, 'campfire', { i }); }
    p.cut = false;      /* you can tie back on here */
    if (p.carry !== null) { const k = packOf(G, p.carry), at = [f.pos[0] - 1.2, f.pos[1] + 0.05, f.pos[2]], owner = p.carry; p.carry = null; if (k) G.packs.splice(G.packs.indexOf(k), 1); say(G, 'revive', { owner, pos: at }); }
  }
  /* back at camp: everything you carried is yours */
  if (p.grounded && Math.hypot(p.pos[0] - L.camp.x, p.pos[2] - L.camp.z) < L.camp.r && p.pos[1] < 1) {
    const goatHome = G.goat.pos[1] < 2 && Math.hypot(G.goat.pos[0] - L.camp.x, G.goat.pos[2] - L.camp.z) < L.camp.r + M.rope;
    const all = p.bag.concat(goatHome ? p.saddle : []);
    if (all.length) { const got = all.reduce((a, id) => a + LOOT[id][1], 0); G.banked += got; const crown = all.includes('crown'); p.bag = []; if (goatHome) p.saddle = []; say(G, 'bank', { v: got, crown }); if (crown && !G.won) { G.won = true; G.best = G.t; say(G, 'won'); } }
  }
  G.best = G.best || 0;
  if (p.pos[1] < L.killY || Math.abs(p.pos[0]) > 30 || p.pos[2] > 40 || p.pos[2] < -115) die(G, 'lost');
}

/* ---------- the goat: follows, scrambles, and holds the other end of your rope ---------- */
function goatStep(G, inp, dt) {
  const g = G.goat, p = G.p, L = G.L;
  g.bleatT -= dt; if (g.bleatT <= 0) { g.bleatT = 18 + G.rand() * 22; say(G, 'bleat', { startled: false }); }
  const dx = p.pos[0] - g.pos[0], dy = p.pos[1] - g.pos[1], dz = p.pos[2] - g.pos[2], flat = Math.hypot(dx, dz), far = Math.hypot(flat, dy);
  g.taut = far >= M.rope - 0.05;
  if (g.hop) {      /* mid leap: a neat arc to where you were */
    const h = g.hop; h.t = Math.min(1, h.t + dt / h.time);
    for (let a = 0; a < 3; a++) g.pos[a] = h.from[a] + (h.to[a] - h.from[a]) * h.t;
    g.pos[1] += Math.sin(h.t * Math.PI) * h.arc; g.yaw = Math.atan2(-(h.to[0] - h.from[0]), -(h.to[2] - h.from[2]));
    if (h.t >= 1) { g.hop = null; g.vel = [0, 0, 0]; g.grounded = true; say(G, 'clop'); }
    return;
  }
  /* you are hanging below your goat: it digs its hooves in and you swing on the rope */
  const free = !p.grounded && !p.vine && !p.hook && !p.mantle;
  if (!free || !g.grounded || g.pos[1] < p.pos[1] + 1) p.hung = false; else if (g.pos[1] > p.pos[1] + 2.5 && far >= M.rope) p.hung = true;
  if (p.hung) {
    const nx = dx / far, ny = dy / far, nz = dz / far, out = p.vel[0] * nx + p.vel[1] * ny + p.vel[2] * nz;
    if (out > 0) { p.vel[0] -= nx * out; p.vel[1] -= ny * out; p.vel[2] -= nz * out; if (out > 9) { say(G, 'catch'); say(G, 'bleat', { startled: true }); } }
    const over = far - M.rope; if (over > 0) { const k = Math.min(1, over) * Math.min(1, dt * 10); const q = [p.pos[0] - nx * over * k, p.pos[1] - ny * over * k, p.pos[2] - nz * over * k]; if (!blocked(L, q[0], q[1], q[2], height(p))) p.pos = q; }
    /* hold jump and the goat hauls you up */
    if (inp.jump) { p.vel = [0, 0, 0]; p.airT = 0; const up = [p.pos[0], p.pos[1] + 6 * dt, p.pos[2]]; if (!blocked(L, up[0], up[1], up[2], height(p))) p.pos = up; else { const q = [p.pos[0] - nx * 6 * dt, p.pos[1], p.pos[2] - nz * 6 * dt]; if (!blocked(L, q[0], q[1], q[2], height(p))) p.pos = q; } if (g.pos[1] - p.pos[1] < 1.6) { const to = [g.pos[0] - dx / (flat || 1) * 0.8, g.pos[1] + 0.02, g.pos[2] - dz / (flat || 1) * 0.8]; if (!blocked(L, to[0], to[1], to[2], M.stand)) startMantle(G, g.pos[1], to); } }
    g.yaw = Math.atan2(-dx, -dz); return;
  }
  /* too far, stuck, or you have gone somewhere it cannot walk: leap after you */
  const settled = p.grounded && !p.mantle;
  g.stuckT = flat > 3.5 || Math.abs(dy) > 1.3 ? g.stuckT + dt : 0;
  if (settled && (far > 12 || g.stuckT > 1.4 || g.pos[1] < L.killY + 2)) {
    let to = null;
    for (const [ax, az] of [[1.1, 0.6], [-1.1, 0.6], [0.6, -1.1], [0.6, 1.1], [0, 0]]) { const q = [p.pos[0] + ax, p.pos[1] + 0.02, p.pos[2] + az]; const r = rampAt(L, q[0], q[2]); if (r) q[1] = rampY(r, q[2]) + 0.02; if (!blocked(L, q[0], q[1], q[2], 0.9) && (r || boxAt(L, q[0], q[1] - 0.3, q[2], null, 0.3, 0.3))) { to = q; break; } }
    if (to) { g.hop = { from: g.pos.slice(), to, t: 0, time: 0.55, arc: 1.6 + Math.max(0, dy) * 0.3 }; g.stuckT = 0; g.grounded = false; say(G, 'hop'); return; }
  }
  if (g.pos[1] < L.killY) { g.pos = p.checkpoint.slice(); g.vel = [0, 0, 0]; }
  const go = flat > 2.6 && settled ? Math.min(10, (flat - 2.2) * 3) : 0;
  g.vel[0] = go ? dx / flat * go : 0; g.vel[2] = go ? dz / flat * go : 0;
  if (go) g.yaw = Math.atan2(-dx, -dz);
  g.vel[1] -= M.gravity * dt;
  for (const a of [0, 2]) if (slide(L, g.pos, a, g.vel[a] * dt, 0.3, 0.9) && g.grounded && go) g.vel[1] = 8.5;
  g.grounded = false;
  if (slide(L, g.pos, 1, g.vel[1] * dt, 0.3, 0.9)) { if (g.vel[1] < 0) g.grounded = true; g.vel[1] = 0; }
  const r = rampAt(L, g.pos[0], g.pos[2]);
  if (r) { const ry = rampY(r, g.pos[2]); if (g.pos[1] <= ry + 0.3 && g.pos[1] > ry - 0.8) { g.pos[1] = ry; g.vel[1] = 0; g.grounded = true; } }
}

const API = { M, LOOT, TOOLS, makeMountain, createGame, step, weight, lootNear, goatNear, packNear, neighbours, linkLength, revive, addLedge, blocked, rampAt, rampY };
if (typeof module !== 'undefined') module.exports = API; else root.Core = API;
})(typeof window !== 'undefined' ? window : globalThis);
