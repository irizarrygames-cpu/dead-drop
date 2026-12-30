'use strict';
/* The Deep: the way down. A chain of big chambers built the way the sandbox cave is built, each one half lake and
   half dry land, each lower than the last, joined by rocky passages that open high up in the next one.
   No drawing here, so it can be tested in Node. */
(function (root) {
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const ROOMS = 9, DROP = 24, TOP_LEVEL = 260, MOUTH = 12;          /* MOUTH: how far above the next lake a passage opens */

function build(seed, noise) {
  let n = seed % 2147483646 + 1; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const pick = (a, b) => a + rnd() * (b - a);
  const rooms = [], tunnels = [], ropes = [], crumbs = [], fires = [];
  let x = 0, z = 0, heading = 0.3, way = rnd() < 0.5 ? 1 : -1;
  for (let i = 0; i < ROOMS; i++) {
    const L = TOP_LEVEL - DROP * i, rx = pick(25, 31), rz = pick(19, 23), side = rnd() < 0.5 ? 1 : -1;
    if (i > 0) { heading += way * pick(0.35, 1); if (rnd() < 0.4) way = -way; const far = rooms[i - 1].rx + rx + 13; x += Math.cos(heading) * far; z += Math.sin(heading) * far; }
    const c = Math.cos(heading), s = Math.sin(heading);
    /* local to world: u runs the way you are travelling, v across; the lake lies on the v = side half */
    const cx = x, cz = z, at = (u, v) => [cx + c * u - s * v, cz + s * u + c * v];
    const room = { i, x, z, c, s, rx, rz, side, L, at, lumps: [], shelves: [], bars: [], kind: i === 0 ? 'start' : ['rubble', 'vines', 'plunge', 'ledges'][(i - 1 + Math.floor(rnd() * 2)) % 4], glows: [], shark: i > 0 && i % 2 === 0, lake: at(2, side * rz * 0.45) };
    const sky = at(pick(-6, 6), -side * pick(0, 6)); room.sky = { x: sky[0], z: sky[1], r: 3.6 };
    const lump = (u, y, v, a, b, d) => { const p = at(u, v); room.lumps.push([p[0], L + y, p[1], a, b, d]); };
    const shelf = (u, y, v, hw, hh, hd, round) => { const p = at(u, v); room.shelves.push([p[0], L + y, p[1], hw, hh, hd, round || 1.1]); };
    const bar = (u0, y0, v0, u1, y1, v1, r) => { const p = at(u0, v0), q = at(u1, v1); room.bars.push([p[0], L + y0, p[1], q[0], L + y1, q[1], r]); };
    /* rocks in the water you can climb out on, boulders and cliffs on land, a pillar or two and an arch under water */
    for (let k = 0; k < 4; k++) lump(pick(-rx * 0.55, rx * 0.55), pick(-7, -3), side * pick(rz * 0.25, rz * 0.65), pick(2.4, 4), pick(4, 7.5), pick(2.4, 4));
    for (let k = 0; k < 5; k++) lump(pick(-rx * 0.5, rx * 0.55), 0.9, -side * pick(rz * 0.2, rz * 0.7), pick(1.3, 2.6), pick(1, 2.2), pick(1.3, 2.4));
    { const u = pick(-4, 8), v = -side * rz * 0.78; shelf(u, 3.2, v, pick(5, 8), 3.6, 5); shelf(u + pick(-6, 6), 5.6, v - side * 2.5, pick(3, 4.5), 5, 3.2); }
    for (let k = 0; k < 2; k++) { const u = pick(-rx * 0.4, rx * 0.5), v = (k ? side : -side) * pick(rz * 0.5, rz * 0.75); bar(u, -9, v, u + pick(-2, 2), 22, v + pick(-2, 2), pick(1.3, 2)); }
    { const u = pick(-2, 10), v = side * pick(3, rz * 0.4); bar(u - 2.5, -10, v, u - 1.5, -3.4, v + 1, 1.15); bar(u - 1.5, -3.4, v + 1, u + 1.5, -3.2, v + 3.6, 1.05); bar(u + 1.5, -3.2, v + 3.6, u + 2.5, -10, v + 4.8, 1.15); }
    rooms.push(room);
    /* some chambers are walled off down the middle: the only way on is to dive and swim through */
    if (i === 2 || i === 4 || i === 7) {
      const u = rx * 0.12, v = side * rz * 0.36, y = L - 4.3, e = at(u - 4.5, v), o = at(u + 4.5, v);
      room.sump = { u, v, y, T: 2.8, r: 2.5, in: { x: e[0], y: y, z: e[1] }, out: { x: o[0], y: y, z: o[1] } };
    }
    /* a campfire on the dry side */
    { const p = at(i === 0 ? -rx * 0.3 : -rx * 0.2, -side * rz * 0.42); fires.push({ x: p[0], y: L + 1.2, z: p[1], room: i }); }
    /* vines over the lake to swing on, and on the dry side too */
    for (let k = 0; k < 4; k++) { const p = at(pick(-rx * 0.45, rx * 0.5), (k < 3 ? side : -side) * pick(rz * 0.15, rz * 0.55)); ropes.push({ x: p[0], y: L + 17, z: p[1], len: 16, vine: true, room: i }); }
    if (i === 0) continue;
    /* the passage from the chamber above: level out of its dry side, then a rocky chute down into this one */
    const up = rooms[i - 1], mouthSide = room.kind === 'plunge' ? side : -side;
    const a = up.at(up.rx * 0.72, -up.side * up.rz * 0.28), m = up.at(up.rx + 2, -up.side * up.rz * 0.2), e = at(-rx - 1, mouthSide * rz * 0.22), o = at(-rx * 0.66, mouthSide * rz * 0.28);
    const y0 = up.L + 1.15, y1 = L + MOUTH;
    tunnels.push({ ax: a[0], az: a[1], ay: y0, bx: m[0], bz: m[1], by: y0, r: 3.6 }, { ax: m[0], az: m[1], ay: y0, bx: e[0], bz: e[1], by: y1, r: 3.4 }, { ax: e[0], az: e[1], ay: y1, bx: o[0], bz: o[1], by: y1, r: 3.4 });
    room.mouth = { x: o[0], y: y1, z: o[1] };
    const mu = -rx * 0.66, mv = mouthSide * rz * 0.28;
    { const from = -rx - 1.5, to = mu + 1.7; shelf((from + to) / 2, MOUTH - 2.2, mv, (to - from) / 2, 2.2, 3.4, 1); }          /* a lip of rock out from the passage */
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
  const last = rooms[ROOMS - 1], g = last.at(last.rx * 0.5, -last.side * last.rz * 0.35), goal = { x: g[0], y: last.L + 1.2, z: g[1] };

  /* rooms only matter near their own height, tunnels too */
  const inRoom = (r, px, py, pz) => {
    const dx = px - r.x, dz = pz - r.z; if (dx * dx + dz * dz > 1500) return -20;
    const u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c, L = r.L;
    const kx = u / r.rx, ky = (py - L - 5) / 19, kz = v / r.rz, k = Math.sqrt(kx * kx + ky * ky + kz * kz);
    let d = (1 - k) * 15; if (d < -3) return d;
    const dry = L + 1.15 + (noise(px * 0.16, 7, pz * 0.16) - 0.5) * 1.1, deep = L - 8.6 + (noise(px * 0.11, 3, pz * 0.11) - 0.5) * 3.4;
    d = Math.min(d, py - mix(dry, deep, smooth((v * r.side + (noise(u * 0.13, 1, 2) - 0.5) * 6 + 5) / 10)));
    for (const l of r.lumps) { const ax = (px - l[0]) / l[3], ay = (py - l[1]) / l[4], az = (pz - l[2]) / l[5], q = ax * ax + ay * ay + az * az; if (q < 4) d = Math.min(d, (Math.sqrt(q) - 1) * Math.min(l[3], l[4], l[5])); }
    for (const b of r.bars) { const bx = b[3] - b[0], by = b[4] - b[1], bz = b[5] - b[2], t = clamp(((px - b[0]) * bx + (py - b[1]) * by + (pz - b[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1); d = Math.min(d, Math.hypot(px - b[0] - bx * t, py - b[1] - by * t, pz - b[2] - bz * t) - b[6]); }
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
  /* above 0 is air, below 0 is rock */
  function sdf(px, py, pz) {
    let d = -4;
    const near = [];
    for (const r of rooms) if (py > r.L - 14 && py < r.L + 27) { const v = inRoom(r, px, py, pz); if (v > -4) near.push(r); if (v > d) d = v; }
    for (const t of tunnels) if (py > Math.min(t.ay, t.by) - 2 && py < Math.max(t.ay, t.by) + 7) { const v = inTunnel(t, px, py, pz); if (v > d) d = v; }
    for (const r of near) d = inShelf(r, px, py, pz, d);
    for (const r of near) { const q = r.sump; if (!q) continue;
      const dx = px - r.x, dz = pz - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c; if ((u / r.rx) ** 2 + (v / r.rz) ** 2 > 1.4) continue;
      d = Math.min(d, Math.abs(u - q.u) - q.T);                                                                  /* the wall */
      d = Math.max(d, q.r - Math.hypot(Math.max(0, Math.abs(u - q.u) - q.T - 5), v - q.v, py - q.y));          /* and the drowned hole through it */
    }
    if (d < 1.8 && d > -1.8) d += ((noise(px * 0.55, py * 0.55, pz * 0.55) - 0.5) * 0.85 + (noise(px * 1.3, py * 2.4, pz * 1.3) - 0.5) * 0.22) * smooth((1.8 - Math.abs(d)) / 0.8);
    return d;
  }
  /* which chamber a spot belongs to, and how high the water stands there */
  const roomAt = (px, py, pz) => { for (const r of rooms) { if (py < r.L - 14 || py > r.L + 27) continue; const dx = px - r.x, dz = pz - r.z, u = dx * r.c + dz * r.s, v = -dx * r.s + dz * r.c; if ((u / r.rx) ** 2 + (v / r.rz) ** 2 < 1.05) return r; } return null; };
  const water = (px, py, pz) => { const r = roomAt(px, py, pz); return r && py < r.L + 7 ? r.L : -1000; };
  /* vines must hang in clear air and end where you can catch them */
  for (const q of ropes) { while (sdf(q.x, q.y, q.z) < 0.5 && q.len > 3) { q.y -= 0.6; q.len -= 0.6; } let clear = q.len; for (let dd = 0.6; dd < q.len; dd += 0.3) if (sdf(q.x, q.y - dd, q.z) < 0.15) { clear = dd - 0.3; break; } q.len = Math.max(1, clear); }
  const s0 = fires[0], start = { x: s0.x - 2.4, y: rooms[0].L + 1.6, z: s0.z };
  return { seed, sdf, water, roomAt, rooms, tunnels, ropes: ropes.filter(q => q.len > 3), crumbs, fires, goal, start, TOP: rooms[0].L + 1.2, BOTTOM: last.L + 1.2 };
}

/* how far down you are, in metres */
const depth = (p, way) => Math.max(0, Math.round((way ? way.TOP : TOP_LEVEL + 1.2) - p.y));
/* one cave a day, the same for everyone on Earth: it changes at midnight UTC */
const dayNumber = now => Math.floor((now === undefined ? Date.now() : now) / 864e5);
const daily = now => ((Math.imul(dayNumber(now), 2654435761) >>> 0) % 2147483646) + 1;
const hoursLeft = now => { const t = now === undefined ? Date.now() : now; return Math.ceil(((dayNumber(t) + 1) * 864e5 - t) / 36e5); };
const Descent = { build, depth, daily, dayNumber, hoursLeft, ROOMS };
if (typeof module !== 'undefined' && module.exports) module.exports = Descent; else root.DeepDescent = Descent;
})(this);
