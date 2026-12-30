'use strict';
/* The Deep: the way down. A new random cave every run (friends share the host's). Thirty-two caverns, some small, some enormous,
   each half lake and half land and each lower than the last. 3D noise pushes their walls about so no two are the same
   shape ("cheese"); winding passages join them ("spaghetti"); some are walled off so you must dive through; and off to
   the side are drowned tunnels leading to air pockets with gear in them.
   No drawing here, so it can be tested in Node. */
(function (root) {
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const ROOMS = 32, DROP = 24, TOP_LEVEL = 820, MOUTH = 12;          /* MOUTH: how far above the next lake a passage opens */
/* half length, half width and height: the least and most of each */
const SIZES = { small: [[18, 21], [15, 18], [13, 15]], mid: [[24, 30], [19, 23], [17, 21]], huge: [[36, 44], [27, 33], [24, 28]] };

function build(seed, noise) {
  let n = seed % 2147483646 + 1; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const pick = (a, b) => a + rnd() * (b - a);
  const rooms = [], tunnels = [], ropes = [], crumbs = [], fires = [], legs = [];
  let heading = 0.3, turn = rnd() < 0.5 ? 1 : -1, pockets = 0;
  for (let i = 0; i < ROOMS; i++) {
    const L = TOP_LEVEL - DROP * i, side = rnd() < 0.5 ? 1 : -1;
    /* never two small ones running, and every few caverns a truly enormous one */
    const size = i === 0 ? 'mid' : i % 4 === 2 ? 'huge' : rooms[i - 1].size === 'small' ? 'mid' : rnd() < 0.45 ? 'small' : 'mid';
    const [a_, b_, c_] = SIZES[size], rx = pick(...a_), rz = pick(...b_), ry = pick(...c_);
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
    const room = { i, x, z, c, s, rx, rz, ry, size, side, L, top: L + 8 + ry, at, lumps: [], shelves: [], bars: [], holes: [], kind: i === 0 ? 'start' : ['rubble', 'vines', 'plunge', 'ledges'][(i - 1 + Math.floor(rnd() * 2)) % 4], shark: i > 0 && i % 2 === 0, lake: at(2, side * rz * 0.45) };
    const big = clamp(rx * rz / 570, 0.6, 2.2);
    const sky = at(pick(-6, 6), -side * pick(0, 6)); room.sky = { x: sky[0], z: sky[1], r: 3.6 };
    const lump = (u, y, v, a, b, d) => { const p = at(u, v); room.lumps.push([p[0], L + y, p[1], a, b, d]); };
    const shelf = (u, y, v, hw, hh, hd, round) => { const p = at(u, v); room.shelves.push([p[0], L + y, p[1], hw, hh, hd, round || 1.1]); };
    const bar = (u0, y0, v0, u1, y1, v1, r) => { const p = at(u0, v0), q = at(u1, v1); room.bars.push([p[0], L + y0, p[1], q[0], L + y1, q[1], r]); };
    /* rocks in the water you can climb out on, boulders on land, pillars floor to roof and an arch under water */
    for (let k = 0; k < 4 * big; k++) lump(pick(-rx * 0.55, rx * 0.55), pick(-7, -3), side * pick(rz * 0.25, rz * 0.65), pick(2.4, 4.4), pick(4, 7.5), pick(2.4, 4.4));
    for (let k = 0; k < 5 * big; k++) lump(pick(-rx * 0.5, rx * 0.55), 0.9, -side * pick(rz * 0.2, rz * 0.7), pick(1.3, 2.8), pick(1, 2.4), pick(1.3, 2.6));
    /* cliffs: stacks of rock stepping up the back wall */
    { let u = pick(-rx * 0.15, rx * 0.2); const v = -side * rz * 0.76, tiers = size === 'huge' ? 4 : size === 'mid' ? 2 : 1;
      for (let k = 0; k < tiers; k++) { const h = 3.4 + k * 3.2; shelf(u, (h - 2) / 2, v - side * k * 1.4, pick(3.5, 7) - k * 0.5, (h + 2) / 2, pick(3.2, 5)); u += pick(-6, 6); } }
    for (let k = 0; k < (size === 'huge' ? 5 : size === 'mid' ? 2 : 1); k++) { const u = pick(-rx * 0.4, rx * 0.45), v = (k % 2 ? side : -side) * pick(rz * 0.45, rz * 0.75); bar(u, -9, v, u + pick(-3, 3), ry + 8, v + pick(-3, 3), pick(1.2, 2.4)); }
    { const u = pick(-2, 10), v = side * pick(3, rz * 0.4); bar(u - 2.5, -10, v, u - 1.5, -3.4, v + 1, 1.15); bar(u - 1.5, -3.4, v + 1, u + 1.5, -3.2, v + 3.6, 1.05); bar(u + 1.5, -3.2, v + 3.6, u + 2.5, -10, v + 4.8, 1.15); }
    /* hollows bitten out of the walls, high and dry */
    for (let k = 0; k < 3 + big; k++) { const a = rnd() * 6.2832, p = at(Math.cos(a) * rx * 0.9, Math.sin(a) * rz * 0.9); room.holes.push([p[0], L + pick(5, ry * 0.8), p[1], pick(4, 8), pick(3, 6), pick(4, 8)]); }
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
    const y0 = up.L + 1.15, y1 = L + MOUTH, wide = pick(3.1, 4.2);
    const way = [[a[0], y0, a[1]]];
    { const steps = Math.max(1, Math.ceil(Math.abs(f1 - f0) / 0.4)); for (let k = 0; k <= steps; k++) { const p = out_(f0 + (f1 - f0) * k / steps, k === 0 ? 1.3 : 1.35); way.push([p[0], y0, p[1]]); } }
    { const dx = e[0] - m[0], dz = e[1] - m[1], len = Math.hypot(dx, dz) || 1, swing = Math.min(8, len * 0.22) * (rnd() < 0.5 ? 1 : -1);
      for (let k = 1; k <= 2; k++) { const t = k / 3, w = swing * (k % 2 ? 1 : -1) * pick(0.5, 1); way.push([m[0] + dx * t - dz / len * w, mix(y0, y1, t), m[1] + dz * t + dx / len * w]); } }
    way.push([e[0], y1, e[1]], [o[0], y1, o[1]]);
    for (let k = 1; k < way.length; k++) tunnels.push({ ax: way[k - 1][0], ay: way[k - 1][1], az: way[k - 1][2], bx: way[k][0], by: way[k][1], bz: way[k][2], r: wide, room: i });
    legs[i] = way;
    room.mouth = { x: o[0], y: y1, z: o[1] };
    const mu = -rx * 0.66, mv = mouthSide * rz * 0.28;
    { const from = -rx - 2.5, to = mu + 1.7; shelf((from + to) / 2, MOUTH - 2.2, mv, (to - from) / 2, 2.2, 3.4, 1); }          /* a lip of rock out from the passage */
    if (room.kind === 'rubble') {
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
  const last = rooms[ROOMS - 1], g = last.at(last.rx * 0.45, -last.side * last.rz * 0.35), goal = { x: g[0], y: last.L + 1.2, z: g[1] };

  /* each cavern and passage only matters near itself: checking that first is much quicker */
  for (const r of rooms) r.far = (Math.max(r.rx, r.rz) * 1.55 + 8) ** 2;
  for (const t of tunnels) { t.x0 = Math.min(t.ax, t.bx) - t.r - 2; t.x1 = Math.max(t.ax, t.bx) + t.r + 2; t.z0 = Math.min(t.az, t.bz) - t.r - 2; t.z1 = Math.max(t.az, t.bz) + t.r + 2; t.y0 = Math.min(t.ay, t.by) - 4; t.y1 = Math.max(t.ay, t.by) + 7; }
  const BAND = 12, shelfOf = new Map(), NONE = [];
  for (const t of tunnels) for (let b = Math.floor(t.y0 / BAND); b <= Math.floor(t.y1 / BAND); b++) { let l = shelfOf.get(b); if (!l) shelfOf.set(b, l = []); l.push(t); }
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
    d = Math.min(d, py - mix(dry, deep, smooth((v * r.side + (noise(u * 0.13, 1, 2) - 0.5) * 6 + 5) / 10)));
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
    const near = [];
    for (const r of rooms) if (py > r.L - 14 && py < r.top) { const v = inRoom(r, px, py, pz); if (v > -4) near.push(r); if (v > d) d = v; }
    /* every passage has solid rock under its floor, even where it comes out into a cavern: no holes to fall through */
    const tubes = shelfOf.get(Math.floor(py / BAND)) || NONE;
    for (const t of tubes) if (px > t.x0 && px < t.x1 && pz > t.z0 && pz < t.z1 && py > t.y0 && py < t.y1) { const bx = t.bx - t.ax, bz = t.bz - t.az, k = clamp(((px - t.ax) * bx + (pz - t.az) * bz) / (bx * bx + bz * bz || 1), 0, 1), floor = mix(t.ay, t.by, k), side = Math.hypot(px - t.ax - bx * k, pz - t.az - bz * k); if (py < floor + 0.6 && py > floor - 4) d = Math.min(d, Math.max(py - floor, floor - 2.4 - py, side - t.r * 0.8)); }
    for (const t of tubes) if (px > t.x0 && px < t.x1 && pz > t.z0 && pz < t.z1 && py > t.y0 && py < t.y1) { const v = inTunnel(t, px, py, pz); if (v > d) d = v; }
    /* a bank of solid rock all round each lake, so the water is always held by something */
    for (const r of rooms) { if (py < r.L - 14 || py > r.L + 3) continue; const dx = px - r.x, dz = pz - r.z; if (dx * dx + dz * dz > r.far) continue; const e = Math.hypot((dx * r.c + dz * r.s) / r.rx, (-dx * r.s + dz * r.c) / r.rz); if (e > 0.75 && e < 1.4) d = Math.min(d, Math.max((0.92 - e) * r.rz, (e - 1.18) * r.rz, py - r.L - 0.8)); }
    for (const r of rooms) { const q = r.pocket; if (q && py > r.L - 9 && py < r.L + 7 && (px - q.x) ** 2 + (pz - q.z) ** 2 < (Math.abs(q.v1 - q.v0) + 12) ** 2) { const v = inPocket(q, r.L, px, py, pz); if (v > d) d = v; } }
    for (const r of rooms) if (py > r.L - 14 && py < r.top) { const dx = px - r.x, dz = pz - r.z; if (dx * dx + dz * dz < r.far) d = inShelf(r, px, py, pz, d); }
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
    for (const r of rooms) {
      if (py < r.L - 14 || py > r.top) continue; const dx = px - r.x, dz = pz - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c;
      if ((u / r.rx) ** 2 + (v / r.rz) ** 2 < 1.05) return r;
      if (r.pocket && py < r.L + 7 && inPocket(r.pocket, r.L, px, py, pz) > -1.2) return r;
    }
    return null;
  };
  const water = (px, py, pz) => { const r = roomAt(px, py, pz); return r && py < r.L + 7 ? r.L : -1000; };
  /* vines must hang in clear air and end where you can catch them */
  for (const q of ropes) { while (sdf(q.x, q.y, q.z) < 0.5 && q.len > 3) { q.y -= 0.6; q.len -= 0.6; } let clear = q.len; for (let dd = 0.6; dd < q.len; dd += 0.3) if (sdf(q.x, q.y - dd, q.z) < 0.15) { clear = dd - 0.3; break; } q.len = Math.max(1, clear); }
  /* you wake just past the camp fire, looking the way you are going, with nothing in your face */
  const s0 = fires[0], to = legs[1][0], gone = Math.hypot(to[0] - s0.x, to[2] - s0.z) || 1, ahead = [(to[0] - s0.x) / gone, (to[2] - s0.z) / gone], start = { x: s0.x + ahead[0] * 3, y: rooms[0].L + 1.6, z: s0.z + ahead[1] * 3, ahead };

  /* the places the way down goes through, in order: what the guide walks between */
  const marks = [];
  const flat = (u, v, r, near) => { const [mx, mz] = r.at(u, v); return { x: mx, y: r.L + 1.2, z: mz, room: r.i, near }; };
  /* the long way round: he shows you the whole of each cavern, across the lake and along the far side. Only spots
     there is really room at are used (ground to stand on, or water to swim in) */
  const see = (r, u, v) => {
    for (const [du, dv] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [5, 5], [-5, -5]]) {
      const [mx, mz] = r.at(u * r.rx + du, v * r.side * r.rz + dv);
      for (let y = r.L + 3.6; y > r.L + 0.2; y -= 0.3) if (sdf(mx, y - 0.4, mz) < 0 && sdf(mx, y + 0.5, mz) > 0.5 && sdf(mx, y + 1.3, mz) > 0.5) { marks.push({ x: mx, y, z: mz, room: r.i, near: 4, tour: true }); return; }
      if (sdf(mx, r.L - 0.8, mz) > 0.6 && sdf(mx, r.L + 0.3, mz) > 0.6 && water(mx, r.L - 1.2, mz) === r.L) { marks.push({ x: mx, y: r.L - 1.2, z: mz, room: r.i, near: 4, tour: true }); return; }
    }
  };
  for (const r of rooms) {
    if (r.i > 0) marks.push({ x: r.mouth.x, y: r.mouth.y, z: r.mouth.z, room: r.i });
    marks.push(flat(-r.rx * 0.2, -r.side * r.rz * 0.3, r, 5));
    if (r.sump) {
      see(r, -0.45, -0.45); see(r, -0.35, 0.4);
      marks.push({ x: r.sump.in.x, y: r.sump.y - 0.7, z: r.sump.in.z, room: r.i }, { x: r.sump.out.x, y: r.sump.y - 0.7, z: r.sump.out.z, room: r.i });
      see(r, 0.5, 0.4); see(r, 0.45, -0.4);
    } else { see(r, 0.45, -0.45); see(r, 0.4, 0.45); see(r, -0.4, 0.45); see(r, -0.45, -0.45); see(r, 0.15, -0.5); }
    const way = legs[r.i + 1];
    if (way) for (let k = 0; k < way.length - 2; k++) marks.push({ x: way[k][0], y: way[k][1], z: way[k][2], room: r.i });
  }
  marks.push({ x: goal.x, y: goal.y, z: goal.z, room: ROOMS - 1 });

  return { seed, sdf, water, roomAt, rooms, tunnels, ropes: ropes.filter(q => q.len > 3), crumbs, fires, goal, start, marks, TOP: rooms[0].L + 1.2, BOTTOM: last.L + 1.2 };
}

/* how far down you are, in metres */
const depth = (p, way) => Math.max(0, Math.round((way ? way.TOP : TOP_LEVEL + 1.2) - p.y));
/* a fresh cave each time; the daily number is kept for tests */
const random = () => 1 + Math.floor(Math.random() * 2147483645);
const dayNumber = now => Math.floor((now === undefined ? Date.now() : now) / 864e5);
const daily = now => ((Math.imul(dayNumber(now), 2654435761) >>> 0) % 2147483646) + 1;
const hoursLeft = now => { const t = now === undefined ? Date.now() : now; return Math.ceil(((dayNumber(t) + 1) * 864e5 - t) / 36e5); };
/* bump this whenever the shape of the caves changes, so an old save is not dropped into a different cave */
const GEN = 1;
const Descent = { GEN, build, depth, random, daily, dayNumber, hoursLeft, ROOMS };
if (typeof module !== 'undefined' && module.exports) module.exports = Descent; else root.DeepDescent = Descent;
})(this);
