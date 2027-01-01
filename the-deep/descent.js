'use strict';
/* The Deep: the way down. A new random cave every run (friends share the host's). Thirty-two caverns, some small, some enormous,
   each half lake and half land and each lower than the last. 3D noise pushes their walls about so no two are the same
   shape ("cheese"); winding passages join them ("spaghetti"); some are walled off so you must dive through; and off to
   the side are drowned tunnels leading to air pockets with gear in them.
   No drawing here, so it can be tested in Node. */
(function (root) {
const Themes = typeof module !== 'undefined' && module.exports ? require('./themes.js') : root.DeepThemes;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const DROP = 24, FLOOR = 52, TOP_LEVEL = FLOOR + 40 * DROP, MOUTH = 12;          /* how many caverns a cave has, 30 to 50, is written into its number */
const roomsIn = seed => 30 + (seed % 21);          /* MOUTH: how far above the next lake a passage opens */
/* half length, half width and height: the least and most of each */
const SIZES = { small: [[18, 21], [15, 18], [13, 15]], mid: [[24, 30], [19, 23], [17, 21]], huge: [[36, 44], [27, 33], [24, 28]] };

function build(seed, noise) {
  const ROOMS = roomsIn(seed), TOP = FLOOR + ROOMS * DROP;
  let n = seed % 2147483646 + 1; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const pick = (a, b) => a + rnd() * (b - a);
  const rooms = [], tunnels = [], ropes = [], crumbs = [], fires = [], legs = [];
  let heading = 0.3, turn = rnd() < 0.5 ? 1 : -1, pockets = 0, last_ = '';
  /* a different cavern every time, none twice: the ones with a sump or a side cave get one with a lake */
  const mixed = list => { const l = list.slice(); for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; } return l; };
  const wetPile = mixed(Themes.WET), wildPile = mixed(Themes.WILD);
  const theme = i => {
    if (i === 0) return Themes.START;
    const needs = i % 4 === 2 || i % 3 === 1 || i === ROOMS - 1, pile = !needs && wildPile.length ? wildPile : wetPile.length ? wetPile : wildPile;
    if (!pile.length) { wetPile.push(...mixed(Themes.WET)); wildPile.push(...mixed(Themes.WILD)); return theme(i); }          /* (a long cave sees some caverns again) */
    /* no lava or bottomless pits in the first few caverns: those come once you know how to climb */
    const fits = t => t.layout !== last_ && !(i < 6 && (t.layout === 'lava' || t.layout === 'chasm'));
    let k = pile.findIndex(fits); if (k < 0) k = 0;
    return pile.splice(k, 1)[0];
  };
  for (let i = 0; i < ROOMS; i++) {
    const L = TOP - DROP * i, side = rnd() < 0.5 ? 1 : -1, deep = i / (ROOMS - 1);          /* 0 at the top, 1 at the bottom: everything nasty grows with it */
    /* never two small ones running, and every few caverns a truly enormous one */
    const size = i === 0 ? 'mid' : i % 4 === 2 ? 'huge' : rooms[i - 1].size === 'small' ? 'mid' : rnd() < 0.45 ? 'small' : 'mid';
    const look = theme(i), layout = last_ = look.layout, hazard = layout === 'lava' ? { kind: 'lava', y: L - 1 } : layout === 'chasm' ? { kind: 'spikes', y: L - 6 } : null;
    const stones = !!hazard || layout === 'islands';
    const [a_, b_, c_] = SIZES[size], rx = pick(...a_), rz = pick(...b_), ry = layout === 'cathedral' ? pick(28, 33) : layout === 'low' ? pick(14, 15) : pick(...c_);
    let x = 0, z = 0;
    if (i > 0) {
      /* wander off in a new direction, somewhere that does not run into the caverns just above */
      const prev = rooms[i - 1];
      for (let go = 0; ; go++) {
        /* if the cavern above has a side cave off its lake, leave by the other side, well away from it */
        const h = heading + (prev.pocket ? -prev.side : turn * (go > 8 ? -1 : 1)) * pick(0.25, 1.15), far = prev.rx * 1.36 + rx + 24 + pick(0, 10) + Math.floor(go / 6) * 8;
        x = prev.x + Math.cos(h) * far; z = prev.z + Math.sin(h) * far;
        if (go > 40 || rooms.every(o => i - o.i > 3 || o === prev || Math.hypot(x - o.x, z - o.z) > o.rx + rx + 16)) { heading = h; break; }
      }
      if (rnd() < 0.45) turn = -turn;
    }
    const c = Math.cos(heading), s = Math.sin(heading);
    /* local to world: u runs the way you are travelling, v across; the lake lies on the v = side half */
    const cx = x, cz = z, at = (u, v) => [cx + c * u - s * v, cz + s * u + c * v];
    const room = { i, x, z, c, s, rx, rz, ry, size, side, L, top: L + 8 + ry, at, lumps: [], shelves: [], bars: [], holes: [], theme: layout, look, stones, hazard, path: null, traps: [], kind: i === 0 ? 'start' : stones ? 'stairs' : (layout === 'river' ? ['rubble', 'vines', 'rubble', 'ledges'] : ['rubble', 'vines', 'plunge', 'ledges'])[(i - 1 + Math.floor(rnd() * 2)) % 4],          /* (nothing to plunge into beside a river) */ shark: i > 0 && i % 2 === 0 && !hazard && layout !== 'river', lake: at(2, side * rz * 0.45) };
    const big = clamp(rx * rz / 570, 0.6, 2.2);
    const sky = at(pick(-6, 6), -side * pick(0, 6)); room.sky = { x: sky[0], z: sky[1], r: 3.6 };
    const lump = (u, y, v, a, b, d) => { const p = at(u, v); room.lumps.push([p[0], L + y, p[1], a, b, d]); };
    const shelf = (u, y, v, hw, hh, hd, round) => { const p = at(u, v); room.shelves.push([p[0], L + y, p[1], hw, hh, hd, round || 1.1]); };
    const bar = (u0, y0, v0, u1, y1, v1, r) => { const p = at(u0, v0), q = at(u1, v1); room.bars.push([p[0], L + y0, p[1], q[0], L + y1, q[1], r]); };
    /* rocks in the water you can climb out on, boulders on land, pillars floor to roof and an arch under water */
    if (!stones) for (let k = 0; k < 4 * big; k++) lump(pick(-rx * 0.55, rx * 0.55), pick(-7, -3), side * pick(rz * 0.25, rz * 0.65), pick(2.4, 4.4), pick(4, 7.5), pick(2.4, 4.4));
    if (!stones) for (let k = 0; k < 5 * big; k++) lump(pick(-rx * 0.5, rx * 0.55), 0.9, -side * pick(rz * 0.2, rz * 0.7), pick(1.3, 2.8), pick(1, 2.4), pick(1.3, 2.6));
    /* cliffs: stacks of rock stepping up the back wall */
    if (!stones && layout !== 'river') { let u = pick(-rx * 0.15, rx * 0.2); const v = -side * rz * 0.76, tiers = size === 'huge' ? 4 : size === 'mid' ? 2 : 1;
      for (let k = 0; k < tiers; k++) { const h = 3.4 + k * 3.2; shelf(u, (h - 2) / 2, v - side * k * 1.4, pick(3.5, 7) - k * 0.5, (h + 2) / 2, pick(3.2, 5)); u += pick(-6, 6); } }
    for (let k = 0; k < (size === 'huge' ? 5 : size === 'mid' ? 2 : 1); k++) { const u = pick(-rx * 0.4, rx * 0.45), v = (k % 2 ? side : -side) * pick(rz * 0.45, rz * 0.75); bar(u, -9, v, u + pick(-3, 3), ry + 8, v + pick(-3, 3), pick(1.2, 2.4)); }
    if (layout === 'columns') for (let k = 0; k < 14 * big; k++) { const u = pick(-rx * 0.55, rx * 0.55), v = pick(-rz * 0.7, rz * 0.7); if (Math.abs(v + side * rz * 0.3) < 2.5 || Math.abs(u - rx * 0.12) < 7) continue; bar(u, -9, v, u + pick(-1, 1), ry + 8, v + pick(-1, 1), pick(0.55, 1.1)); }
    if (layout === 'arches') for (let k = 0; k < 3; k++) { const u = -rx * 0.4 + k * rx * 0.4 + pick(-3, 3), h = pick(8, ry * 0.75), w = rz * pick(0.45, 0.6); let pu = u, py = -2, pv = -w; for (let j = 1; j <= 6; j++) { const a = j / 6 * Math.PI, nv = -Math.cos(a) * w, ny = -2 + Math.sin(a) * h; bar(pu, py, pv, u, ny, nv, 1.25); py = ny; pv = nv; } }
    if (layout === 'terraces') for (let k = 0; k < 4; k++) { const h = 1.9 + k * 1.5; shelf(pick(-3, 3), (h - 2) / 2, -side * rz * (0.5 + k * 0.1), rx * (0.5 - k * 0.08), (h + 2) / 2, rz * 0.07 + 0.6, 0.5); }
    if (!stones && layout !== 'river') { const u = pick(-2, 10), v = side * pick(3, rz * 0.4); bar(u - 2.5, -10, v, u - 1.5, -3.4, v + 1, 1.15); bar(u - 1.5, -3.4, v + 1, u + 1.5, -3.2, v + 3.6, 1.05); bar(u + 1.5, -3.2, v + 3.6, u + 2.5, -10, v + 4.8, 1.15); }
    /* hollows bitten out of the walls, high and dry */
    for (let k = 0; k < 3 + big; k++) { const a = rnd() * 6.2832, p = at(Math.cos(a) * rx * 0.9, Math.sin(a) * rz * 0.9); room.holes.push([p[0], L + pick(5, ry * 0.8), p[1], pick(4, 8), pick(3, 6), pick(4, 8)]); }
    /* cliffs right across the cavern: the only way on is over the top, hand over hand. The tall ones have a ledge
       half way up to get your breath back on, so no single pull is longer than your arms can manage. Over lava and
       spikes there is a ledge at the foot to jump to, and a long way to fall */
    room.walls = [];
    {
      const wall = (u, h, extra) => {          /* (never so far along that it sits on the way out, however small the cavern) */
        const T = pick(1.5, 2.1); room.walls.push(Object.assign({ u: Math.min(u, rx * 0.71 - T - (extra && extra.tier ? 4.2 : 1.8)), h, T, seed: pick(0, 50) }, extra));
      };
      const tallH = () => 6.7 + deep * 1.2 + pick(0, 0.3), tall = () => wall(rx * 0.4, tallH(), { tier: true }), low = u => wall(u, 3.2 + deep * 1.3 + pick(0, 0.3));
      if (i === 0) wall(rx * 0.42, 3.2);
      else if (stones) wall(rx * 0.02, pick(3.8, 4.6), { ledge: true });
      else if (layout === 'river') wall(rx * 0.56, pick(3.6, 4.6));
      else if (i % 4 === 2) wall(-rx * 0.52, deep < 0.15 ? 4 : tallH(), deep < 0.15 ? undefined : { tier: true });
      else { if (i % 2 && deep > 0.15) tall(); else low(rx * 0.4); if (rx > 21 && deep > 0.3) low(rx * 0.04); }
    }
    rooms.push(room);
    /* some caverns are walled off down the middle: the only way on is to dive and swim through */
    if (i % 4 === 2) {
      const u = rx * 0.12, v = side * rz * 0.36, y = L - 4.3, e = at(u - 4.5, v), o = at(u + 4.5, v);
      room.sump = { u, v, y, T: 2.8, r: 2.5, in: { x: e[0], y, z: e[1] }, out: { x: o[0], y, z: o[1] } };
    }
    /* a drowned side tunnel out under the wall, to a pocket of air with something left in it */
    if (i % 3 === 1) {
      const u = pick(-rx * 0.3, rx * 0.05), v0 = side * rz * 0.5, v1 = side * (rz * 1.18 + 9), a = at(u, v0), b = at(u, v1), e = at(u, v1 + side * 3), loot = at(u, v1 + side * 5.2);
      room.pocket = { u, v0, v1, ax: a[0], az: a[1], bx: b[0], bz: b[1], y: L - 4.6, r: 2.4, x: e[0], z: e[1], type: ['tank', 'fins', 'gold', 'lantern', 'crystal'][pockets % 5], loot: { x: loot[0], y: L + 0.9, z: loot[1] } }; pockets++;
      shelf(u, -3.5, v1 + side * 5.6, 3.2, 4, 2.6, 0.7);          /* a ledge to climb out onto */
    }
    /* a campfire on the dry side */
    { const p = at(i === 0 ? -rx * 0.3 : -rx * 0.2, -side * rz * 0.42); fires.push({ x: p[0], y: L + 1.2, z: p[1], room: i }); }
    /* vines over the lake to swing on, and on the dry side too */
    for (let k = 0; k < 4 * big; k++) { const p = at(pick(-rx * 0.45, rx * 0.5), (k % 4 < 3 ? side : -side) * pick(rz * 0.15, rz * 0.55)); ropes.push({ x: p[0], y: L + Math.min(17, ry), z: p[1], len: Math.min(16, ry - 1), vine: true, room: i }); }
    if (i === 0) continue;
    /* the passage from the cavern above: level out of its dry side, then twisting down into this one */
    const up = rooms[i - 1], mouthSide = room.kind === 'plunge' ? side : -side;
    /* stay level until well clear of the lake above, working round to face the new cavern, and only then go down */
    const swung = Math.atan2(s * up.c - c * up.s, c * up.c + s * up.s), out_ = (f, e_) => up.at(Math.cos(f) * up.rx * e_, Math.sin(f) * up.rz * e_);
    const f0 = Math.atan2(-up.side * 0.3, 1), f1 = Math.atan2(Math.sin(swung) / up.rz, Math.cos(swung) / up.rx);
    const a = out_(f0, 0.74), m = out_(f1, 1.35), e = at(-rx - 2, mouthSide * rz * 0.22), o = at(-rx * 0.66, mouthSide * rz * 0.28);
    if (up.stones) causeway(up, a);
    const y0 = up.L + 1.15, y1 = L + MOUTH, wide = pick(3.1, 4.2);
    const way = [[a[0], y0, a[1]]];
    { const steps = Math.max(1, Math.ceil(Math.abs(f1 - f0) / 0.4)); for (let k = 0; k <= steps; k++) { const p = out_(f0 + (f1 - f0) * k / steps, k === 0 ? 1.3 : 1.35); way.push([p[0], y0, p[1]]); } }
    { const dx = e[0] - m[0], dz = e[1] - m[1], len = Math.hypot(dx, dz) || 1, swing = Math.min(8, len * 0.22) * (rnd() < 0.5 ? 1 : -1);
      for (let k = 1; k <= 2; k++) { const t = k / 3, w = swing * (k % 2 ? 1 : -1) * pick(0.5, 1); way.push([m[0] + dx * t - dz / len * w, mix(y0, y1, t), m[1] + dz * t + dx / len * w]); } }
    way.push([e[0], y1, e[1]], [o[0], y1, o[1]]);
    for (let k = 1; k < way.length; k++) tunnels.push({ ax: way[k - 1][0], ay: way[k - 1][1], az: way[k - 1][2], bx: way[k][0], by: way[k][1], bz: way[k][2], r: wide, room: i });
    legs[i] = way;
    room.mouth = { x: o[0], y: y1, z: o[1] };
    { const d = at(-rx * 0.66 + 7, mouthSide * rz * 0.28); tunnels.push({ ax: o[0], ay: y1, az: o[1], bx: d[0], by: y1, bz: d[1], r: wide, room: i }); }          /* (and on into the cavern, so its roof can never shut the doorway) */
    const mu = -rx * 0.66, mv = mouthSide * rz * 0.28;
    { const from = -rx - 2.5, to = mu + 1.7; shelf((from + to) / 2, MOUTH - 2.2, mv, (to - from) / 2, 2.2, 3.4, 1); }          /* a lip of rock out from the passage */
    if (room.kind === 'stairs') {
      /* broad steps down from the lip to the start of the way across */
      let u = mu + 2.4, y = MOUTH - 1.7;
      for (;; u += 2.3, y -= 1.8) { const top = Math.max(1.25, y); shelf(u, (top - 10) / 2, mv, 1.55, (top + 10) / 2, 1.8, 0.4); if (top <= 1.25) break; }
      room.foot = [u, mv];
    } else if (room.kind === 'rubble') {
      /* a tumble of fallen blocks, no two the same, piled up from the floor */
      let u = mu + 2.2, v = mv, y = MOUTH - 2.2;
      while (y > 2) { shelf(u, (y - 10) / 2, v, pick(1.5, 2.3), (y + 10) / 2, pick(1.5, 2.3), 0.8); u += pick(1.6, 3); v += pick(-2.4, 2.4); y -= pick(1.8, 2.8); }
    } else if (room.kind === 'vines') {
      for (let k = 0; k < 3; k++) { const p = at(mu + 2.6 + k * 2.6, mv + (k - 1) * 3 + pick(-1, 1)); ropes.push({ x: p[0], y: y1 + 7, z: p[1], len: MOUTH + 5, vine: true, room: i }); }
    } else if (room.kind === 'ledges') {
      /* thin stacks of rock to hop down, with loose slabs sticking out of them */
      let u = mu + 2.4, v = mv, y = MOUTH - 1.6;
      for (let k = 0; y > 1.5; k++, y -= pick(1.6, 2.4)) {
        shelf(u, (y - 10) / 2, v, pick(1.15, 1.5), (y + 10) / 2, pick(1.15, 1.5), 0.5);
        if (k % 2 === 1) { const p = at(u, v - mouthSide * 2.3); crumbs.push({ x: p[0], y: L + y - 0.2, z: p[1], c, s, a: 1.2, o: 1.1, t: 0, gone: 0, room: i }); }
        u += pick(2.2, 2.7); v += mouthSide * (k % 3 === 2 ? -1.6 : 1);
      }
    }
  }
  /* stepping stones: a crooked line of rock pillars from the foot of the steps to the way out, with real gaps */
  function causeway(r, out) {
    const dx = out[0] - r.x, dz = out[1] - r.z, end = [dx * r.c + dz * r.s, -dx * r.s + dz * r.c];
    const turns = [r.foot, [-r.rx * 0.18, r.side * r.rz * 0.34], [r.rx * 0.14, -r.side * r.rz * 0.34], [r.rx * 0.42, r.side * r.rz * 0.22], end];
    r.path = [];
    const stone = (u, v, hw, mark) => { const p = r.at(u, v); r.shelves.push([p[0], r.L - 4.4, p[1], hw, 5.6, hw, Math.min(hw * 0.7, 0.9)]); r.path.push({ x: p[0], y: r.L + 1.2, z: p[1], mark }); };
    for (let k = 1; k < turns.length; k++) {
      const [au, av] = turns[k - 1], [bu, bv] = turns[k], len = Math.hypot(bu - au, bv - av), steps = Math.max(1, Math.ceil(len / 2.75));          /* never further apart than a hop */
      for (let j = 1; j <= steps; j++) { const t = j / steps, corner = j === steps; stone(au + (bu - au) * t, av + (bv - av) * t, corner ? 2.3 : pick(0.95, 1.15), corner || j % 3 === 0); }
    }
    /* a fire on the middle island */
    const mid = r.at(turns[3][0], turns[3][1]); fires[r.i] = { x: mid[0], y: r.L + 1.2, z: mid[1], room: r.i };
  }
  const last = rooms[ROOMS - 1], g = last.at(last.rx * 0.64, -last.side * last.rz * 0.32), goal = { x: g[0], y: last.L + 1.2, z: g[1] };

  /* each cavern and passage only matters near itself: checking that first is much quicker */
  for (const r of rooms) r.far = (Math.max(r.rx, r.rz) * 1.55 + 8) ** 2;
  for (const t of tunnels) { t.x0 = Math.min(t.ax, t.bx) - t.r - 2; t.x1 = Math.max(t.ax, t.bx) + t.r + 2; t.z0 = Math.min(t.az, t.bz) - t.r - 2; t.z1 = Math.max(t.az, t.bz) + t.r + 2; t.y0 = Math.min(t.ay, t.by) - 4; t.y1 = Math.max(t.ay, t.by) + 7; }
  const BAND = 12, shelfOf = new Map(), NONE = [];
  for (const t of tunnels) for (let b = Math.floor(t.y0 / BAND); b <= Math.floor(t.y1 / BAND); b++) { let l = shelfOf.get(b); if (!l) shelfOf.set(b, l = []); l.push(t); }
  const roomsNear = new Map();
  for (const r of rooms) for (let b = Math.floor((r.L - 14) / BAND); b <= Math.floor(r.top / BAND); b++) { let l = roomsNear.get(b); if (!l) roomsNear.set(b, l = []); l.push(r); }
  const inRoom = (r, px, py, pz) => {
    const dx = px - r.x, dz = pz - r.z; if (dx * dx + dz * dz > r.far) return -20;
    const u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c, L = r.L;
    const kx = u / r.rx, ky = (py - L - 5) / (r.ry + 3), kz = v / r.rz, k0 = Math.sqrt(kx * kx + ky * ky + kz * kz);
    let d = -20;
    if (k0 < 1.6) {
      /* the noise that makes a cavern a cavern and not an egg */
      const k = k0 + (noise(px * 0.075, py * 0.09, pz * 0.075) - 0.5) * 0.52 + (noise(px * 0.21 + 5, py * 0.23, pz * 0.21) - 0.5) * 0.15;
      d = (1 - k) * Math.min(r.ry, 17);
    }
    for (const h of r.holes) { const ax = (px - h[0]) / h[3], ay = (py - h[1]) / h[4], az = (pz - h[2]) / h[5], q = ax * ax + ay * ay + az * az; if (q < 2.2) d = Math.max(d, (1 - Math.sqrt(q)) * Math.min(h[3], h[4], h[5])); }
    if (d < -3) return d;
    const dry = L + 1.15 + (noise(px * 0.16, 7, pz * 0.16) - 0.5) * 1.1, deep = L - 8.6 + (noise(px * 0.11, 3, pz * 0.11) - 0.5) * 3.4;
    const wetness = r.stones ? 1 : r.theme === 'river' ? smooth((r.rx * 0.2 - Math.abs(u - r.rx * 0.14 + (noise(v * 0.11, 2, 5) - 0.5) * 7)) / 3 + 0.5) : smooth((v * r.side + (noise(u * 0.13, 1, 2) - 0.5) * 6 + (r.theme === 'flooded' ? 8.5 : 5)) / 10);
    d = Math.min(d, py - mix(dry, deep, wetness));
    for (const l of r.lumps) { const ax = (px - l[0]) / l[3], ay = (py - l[1]) / l[4], az = (pz - l[2]) / l[5], q = ax * ax + ay * ay + az * az; if (q < 4) d = Math.min(d, (Math.sqrt(q) - 1) * Math.min(l[3], l[4], l[5])); }
    for (const b of r.bars) { const bx = b[3] - b[0], by = b[4] - b[1], bz = b[5] - b[2], t = clamp(((px - b[0]) * bx + (py - b[1]) * by + (pz - b[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1); d = Math.min(d, Math.hypot(px - b[0] - bx * t, py - b[1] - by * t, pz - b[2] - bz * t) - b[6] * (1.25 - 0.5 * Math.sin(t * Math.PI))); }
    return d;
  };
  const inShelf = (r, px, py, pz, d) => {
    for (const h of r.shelves) {
      const dx = px - h[0], dz = pz - h[2]; if (dx * dx + dz * dz > 130) continue;
      const u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c, q = h[6], qx = Math.abs(u) - h[3] + q, qy = Math.abs(py - h[1]) - h[4] + q, qz = Math.abs(v) - h[5] + q;
      d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - q);
    }
    return d;
  };
  const inTunnel = (t, px, py, pz) => {
    const bx = t.bx - t.ax, bz = t.bz - t.az, k = clamp(((px - t.ax) * bx + (pz - t.az) * bz) / (bx * bx + bz * bz || 1), 0, 1), side = Math.hypot(px - t.ax - bx * k, pz - t.az - bz * k);
    if (side > t.r + 1) return -20;
    const floor = mix(t.ay, t.by, k), up = py - floor - 1.7;
    return Math.min(t.r - Math.hypot(side, up * 1.1), py - floor);
  };
  /* the drowned side tunnel and the pocket at the end of it */
  const inPocket = (q, L, px, py, pz) => {
    const bx = q.bx - q.ax, bz = q.bz - q.az, k = clamp(((px - q.ax) * bx + (pz - q.az) * bz) / (bx * bx + bz * bz), 0, 1);
    const pipe = q.r - Math.hypot(px - q.ax - bx * k, py - q.y, pz - q.az - bz * k);
    const ax = (px - q.x) / 6.2, ay = (py - L + 0.5) / 5.4, az = (pz - q.z) / 6.2;
    return Math.max(pipe, (1 - Math.sqrt(ax * ax + ay * ay + az * az)) * 5.4);
  };
  /* above 0 is air, below 0 is rock */
  function sdf(px, py, pz) {
    let d = -4;
    const near = [], level = roomsNear.get(Math.floor(py / BAND)) || NONE;
    for (const r of level) if (py > r.L - 14 && py < r.top) { const v = inRoom(r, px, py, pz); if (v > -4) near.push(r); if (v > d) d = v; }
    /* every passage has solid rock under its floor, even where it comes out into a cavern: no holes to fall through */
    const tubes = shelfOf.get(Math.floor(py / BAND)) || NONE;
    for (const t of tubes) if (px > t.x0 && px < t.x1 && pz > t.z0 && pz < t.z1 && py > t.y0 && py < t.y1) { const bx = t.bx - t.ax, bz = t.bz - t.az, k = clamp(((px - t.ax) * bx + (pz - t.az) * bz) / (bx * bx + bz * bz || 1), 0, 1), floor = mix(t.ay, t.by, k), side = Math.hypot(px - t.ax - bx * k, pz - t.az - bz * k); if (py < floor + 0.6 && py > floor - 4) d = Math.min(d, Math.max(py - floor, floor - 2.4 - py, side - t.r * 0.8)); }
    for (const t of tubes) if (px > t.x0 && px < t.x1 && pz > t.z0 && pz < t.z1 && py > t.y0 && py < t.y1) { const v = inTunnel(t, px, py, pz); if (v > d) d = v; }
    /* a bank of solid rock all round each lake, so the water is always held by something */
    for (const r of level) { if (py < r.L - 14 || py > r.L + 3) continue; const dx = px - r.x, dz = pz - r.z; if (dx * dx + dz * dz > r.far) continue; const e = Math.hypot((dx * r.c + dz * r.s) / r.rx, (-dx * r.s + dz * r.c) / r.rz); if (e > 0.75 && e < 1.4) d = Math.min(d, Math.max((0.92 - e) * r.rz, (e - 1.18) * r.rz, py - r.L - 0.8)); }
    for (const r of level) { const q = r.pocket; if (q && py > r.L - 9 && py < r.L + 7 && (px - q.x) ** 2 + (pz - q.z) ** 2 < (Math.abs(q.v1 - q.v0) + 12) ** 2) { const v = inPocket(q, r.L, px, py, pz); if (v > d) d = v; } }
    for (const r of level) if (py > r.L - 14 && py < r.top) { const dx = px - r.x, dz = pz - r.z; if (dx * dx + dz * dz < r.far) d = inShelf(r, px, py, pz, d); }
    for (const r of level) {
      if (!r.walls.length || py < r.L - 14 || py > r.L + 9) continue; const dx = px - r.x, dz = pz - r.z;
      const u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c; const edge = Math.max((Math.sqrt((u / r.rx) ** 2 + (v / r.rz) ** 2) - 1.378) * Math.min(r.rx, r.rz), Math.sqrt(dx * dx + dz * dz) - Math.sqrt(r.far)); if (edge > 3) continue;
      for (const w of r.walls) {
        const off = u - w.u - (noise(v * 0.13, w.seed, 1) - 0.5) * 3.2; if (Math.abs(off) > w.T + 3) continue;
        const bump = (noise(v * 0.3, w.seed, 7) - 0.5) * 0.7, top = r.L + 1.2 + w.h + bump;
        d = Math.min(d, Math.max(Math.abs(off) - w.T, py - top, edge));
        if (w.tier) d = Math.min(d, Math.max(Math.abs(off) - w.T - 2.4, py - (r.L + 1.2 + w.h / 2 + bump), edge));          /* the ledge half way */
        if (w.ledge) d = Math.min(d, Math.max(Math.abs(off) - w.T - 2.2, py - (r.L + 1.2), edge));          /* somewhere to stand at the foot */
      }
      const q = r.pocket;          /* the drowned side tunnel still goes through (just the pipe: the ledge inside stays) */
      if (q && Math.abs(py - q.y) < q.r + 0.5) { const bx = q.bx - q.ax, bz = q.bz - q.az, k = clamp(((px - q.ax) * bx + (pz - q.az) * bz) / (bx * bx + bz * bz), 0, 1); d = Math.max(d, q.r - Math.hypot(px - q.ax - bx * k, py - q.y, pz - q.az - bz * k)); }
    }
    for (const r of near) { const q = r.sump; if (!q) continue;
      const dx = px - r.x, dz = pz - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c; if ((u / r.rx) ** 2 + (v / r.rz) ** 2 > 1.4) continue;
      d = Math.min(d, Math.abs(u - q.u) - q.T);                                                                  /* the wall */
      d = Math.max(d, q.r - Math.hypot(Math.max(0, Math.abs(u - q.u) - q.T - 5), v - q.v, py - q.y));          /* and the drowned hole through it */
      if (py > q.y && py < r.L + 3) d = Math.max(d, 2.4 - Math.hypot(Math.abs(u - q.u) - q.T - 2.6, v - q.v));          /* with clear water to come up in at both ends */
    }
    if (d < 1.8 && d > -1.8) d += ((noise(px * 0.55, py * 0.55, pz * 0.55) - 0.5) * 0.85 + (noise(px * 1.3, py * 2.4, pz * 1.3) - 0.5) * 0.22) * smooth((1.8 - Math.abs(d)) / 0.8);
    return d;
  }
  /* which cavern a spot belongs to, and how high the water stands there */
  const roomAt = (px, py, pz) => {
    for (const r of roomsNear.get(Math.floor(py / BAND)) || NONE) {
      if (py < r.L - 14 || py > r.top) continue; const dx = px - r.x, dz = pz - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c;
      if ((u / r.rx) ** 2 + (v / r.rz) ** 2 < 1.05) return r;
      if (r.pocket && py < r.L + 7 && inPocket(r.pocket, r.L, px, py, pz) > -1.2) return r;
    }
    return null;
  };
  const water = (px, py, pz) => { const r = roomAt(px, py, pz); return r && !r.hazard && py < r.L + 7 ? r.L : -1000; };
  /* would standing here kill you? lava, or the spikes at the bottom of a pit */
  const deadly = (px, py, pz) => { const r = roomAt(px, py, pz); return !!(r && r.hazard && py < r.hazard.y + (r.hazard.kind === 'spikes' ? 0.45 : 0)); };          /* (the points stand proud of a lumpy floor) */
  /* loose rock overhead, along the dry ways: it creaks, then drops */
  for (const r of rooms) {
    if (r.i === 0) continue;
    const want = Math.round(1 + 11 * r.i / (ROOMS - 1)) + (r.look.ice ? 3 : 0);          /* falling rocks: one or two at the top, a dozen at the bottom */
    for (let n = 0; n < 60 && r.traps.length < want; n++) {
      let x, z, floor;
      if (r.path) { const q = r.path[Math.floor(rnd() * r.path.length)]; x = q.x; z = q.z; floor = r.L + 1.2; }
      else { [x, z] = r.at(pick(-r.rx * 0.6, r.rx * 0.65), -r.side * pick(r.rz * 0.12, r.rz * 0.6)); floor = r.L + 1.2; }
      if (sdf(x, floor + 0.7, z) < 0.4 || sdf(x, floor + 1.2, z) < 0.85) continue;          /* room to stand right under it */
      { let y = floor + 0.7; while (y > r.L - 0.5 && sdf(x, y, z) > 0) y -= 0.2; if (y < r.L + 0.3) continue; floor = y + 0.1; }          /* only over ground you can stand on */
      let top = floor + 1; while (top < r.top && sdf(x, top, z) > 0) top += 0.5;
      if (top >= r.top || top - floor < 5 || r.traps.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue;
      r.traps.push({ x, y: top - 0.9, z, floor, t: 0, gone: 0, fall: 0, hit: false, room: r.i });
    }
  }
  /* vines must hang in clear air and end where you can catch them */
  for (const q of ropes) { while (sdf(q.x, q.y, q.z) < 0.5 && q.len > 3) { q.y -= 0.6; q.len -= 0.6; } let clear = q.len; for (let dd = 0.6; dd < q.len; dd += 0.3) if (sdf(q.x, q.y - dd, q.z) < 0.15) { clear = dd - 0.3; break; } q.len = Math.max(1, clear); }
  /* you wake just past the camp fire, looking the way you are going, with nothing in your face */
  const s0 = fires[0], to = legs[1][0], gone = Math.hypot(to[0] - s0.x, to[2] - s0.z) || 1, ahead = [(to[0] - s0.x) / gone, (to[2] - s0.z) / gone], start = { x: s0.x + ahead[0] * 3, y: rooms[0].L + 1.6, z: s0.z + ahead[1] * 3, ahead };

  /* the places the way down goes through, in order: what the guide walks between */
  const marks = [];
  const flat = (u, v, r, near) => { const [mx, mz] = r.at(u, v); return { x: mx, y: r.L + 1.2, z: mz, room: r.i, near }; };
  /* the way across each cavern: always onwards, weaving from the land to the lake and back, never doubling back on
     itself. Only spots there is really room at are used (ground to stand on, or water to swim in) */
  const see = (r, u, v) => {
    for (const [du, dv] of [[0, 0], [1.5, 0], [0, 3], [0, -3], [1.5, 4], [1.5, -4]]) {
      const [mx, mz] = r.at(u * r.rx + du, v * r.side * r.rz + dv);
      for (let y = r.L + 3.6; y > r.L + 0.2; y -= 0.3) if (sdf(mx, y - 0.4, mz) < 0 && sdf(mx, y + 0.5, mz) > 0.5 && sdf(mx, y + 1.3, mz) > 0.5) { marks.push({ x: mx, y, z: mz, room: r.i, near: 4, tour: true }); return; }
      if (sdf(mx, r.L - 0.8, mz) > 0.6 && sdf(mx, r.L + 0.3, mz) > 0.6 && water(mx, r.L - 1.2, mz) === r.L) { marks.push({ x: mx, y: r.L - 1.2, z: mz, room: r.i, near: 4, tour: true }); return; }
    }
  };
  for (const r of rooms) {
    if (r.i > 0) marks.push({ x: r.mouth.x, y: r.mouth.y, z: r.mouth.z, room: r.i });
    /* (a stepping stone swallowed by the cliff is not somewhere to aim for) */
    if (r.path) { for (const q of r.path) if (q.mark && sdf(q.x, q.y + 0.6, q.z) > 0.4 && sdf(q.x, q.y + 1.3, q.z) > 0.4) marks.push({ x: q.x, y: q.y, z: q.z, room: r.i, near: 2 }); }
    else {
      marks.push(flat(-r.rx * 0.2, -r.side * r.rz * 0.3, r, 5));
      if (r.sump) {
        marks.push({ x: r.sump.in.x, y: r.sump.y - 0.7, z: r.sump.in.z, room: r.i }, { x: r.sump.out.x, y: r.sump.y - 0.7, z: r.sump.out.z, room: r.i });
        see(r, 0.48, 0.3); see(r, 0.58, -0.35);
      } else if (r.theme === 'river') { see(r, 0.14, -0.35); see(r, 0.42, 0.3); }
      else { see(r, 0.1, 0.38); see(r, 0.24, -0.45); see(r, 0.56, 0.2); }
    }
    const way = legs[r.i + 1];
    if (way) for (let k = 0; k < way.length - 2; k++) marks.push({ x: way[k][0], y: way[k][1], z: way[k][2], room: r.i });
  }
  marks.push({ x: goal.x, y: goal.y, z: goal.z, room: ROOMS - 1 });
  /* wherever the way goes from one side of a cliff to the other, aim for its top on the way: that is the climb */
  const local = (r, p) => { const dx = p.x - r.x, dz = p.z - r.z; return [dx * r.c + dz * r.s, -dx * r.s + dz * r.c]; };
  for (let i = marks.length - 1; i > 0; i--) {
    const a = marks[i - 1], b = marks[i], r = rooms[b.room]; if (a.room !== b.room || !r.walls.length) continue;
    const [au, av] = local(r, a), [bu, bv] = local(r, b);
    const crossed = r.walls.filter(w => (au - w.u) * (bu - w.u) < 0).sort((p, q) => (bu > au ? p.u - q.u : q.u - p.u));
    const tops = [];
    for (const w of crossed) {
      const t = (w.u - au) / (bu - au), v0 = clamp(av + (bv - av) * t, -r.rz * 0.6, r.rz * 0.6);
      for (const dv of [0, -3, 3, -6, 6, -9]) {
        const v = v0 + dv * r.side, off = (noise(v * 0.13, w.seed, 1) - 0.5) * 3.2, [x, z] = r.at(w.u + off, v);
        let y = r.L + 1.2 + w.h + 1.4; while (y > r.L + 2 && sdf(x, y - 0.3, z) > 0) y -= 0.25;
        if (y > r.L + 2.5 && sdf(x, y + 0.6, z) > 0.4 && sdf(x, y + 1.3, z) > 0.4) {
          if (w.tier) { const [lx, lz] = r.at(w.u + off - Math.sign(bu - au) * (w.T + 1.2), v); let ly = r.L + 1.2 + w.h / 2 + 1.2; while (ly > r.L + 1 && sdf(lx, ly - 0.3, lz) > 0) ly -= 0.25; tops.push({ x: lx, y: ly, z: lz, room: r.i, near: 2.2, tour: true }); }
          tops.push({ x, y, z, room: r.i, near: 2.5, tour: true }); break; }
      }
    }
    marks.splice(i, 0, ...tops);
  }

  const slickAt = (px, py, pz) => { const r = roomAt(px, py, pz); return !!(r && r.look.ice); };

  return { seed, sdf, water, deadly, slickAt, traps: rooms.flatMap(r => r.traps), roomAt, rooms, tunnels, ropes: ropes.filter(q => q.len > 3 && Math.hypot(q.x - start.x, q.z - start.z) > 7), crumbs, fires, goal, start, marks, TOP: rooms[0].L + 1.2, BOTTOM: last.L + 1.2 };
}

/* how far down you are, in metres */
const depth = (p, way) => Math.max(0, Math.round((way ? way.TOP : TOP_LEVEL + 1.2) - p.y));
/* a fresh cave each time, but how long today's caves are changes every 24 hours (nobody is told) */
const random = now => { const day = dayNumber(now), want = ((Math.imul(day, 2246822519) >>> 0) >>> 7) % 21, r = 21 + Math.floor(Math.random() * 2147483000); return r - r % 21 + want; };
const dayNumber = now => Math.floor((now === undefined ? Date.now() : now) / 864e5);
const daily = now => ((Math.imul(dayNumber(now), 2654435761) >>> 0) % 2147483646) + 1;
const hoursLeft = now => { const t = now === undefined ? Date.now() : now; return Math.ceil(((dayNumber(t) + 1) * 864e5 - t) / 36e5); };
/* bump this whenever the shape of the caves changes, so an old save is not dropped into a different cave */
const GEN = 14;
const Descent = { GEN, build, depth, random, daily, dayNumber, hoursLeft, roomsIn };
if (typeof module !== 'undefined' && module.exports) module.exports = Descent; else root.DeepDescent = Descent;
})(this);
