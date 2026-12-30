'use strict';
/* The Deep: the way down. One long winding cave: deep shafts you pick your way down ledge by ledge, joined by
   crooked passages with holes in the floor. Fall too far and you die. No drawing here, so it can be tested in Node. */
(function (root) {
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const TOP = 372, DROP = 24, SHAFTS = 14, BOTTOM = TOP - DROP * SHAFTS;

function build(seed, noise) {
  let n = seed || 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const shafts = [], halls = [], shelves = [], beams = [], ropes = [], crumbs = [], fires = [], route = [], holes = [];
  let x = 0, z = 0, floor = TOP, heading = 0.3;
  const point = (px, py, pz, kind) => route.push({ x: px, y: py, z: pz, kind: kind || 'walk' });
  /* a slab of rock sticking out of a wall: top at y, centred at (x,z), turned to face the middle of the shaft */
  const shelf = (px, y, pz, turn, along, out, opt) => shelves.push(Object.assign({ x: px, y, z: pz, c: Math.cos(turn), s: Math.sin(turn), a: along, o: out, thick: 0.75 }, opt));
  /* the start: a round room with a camp, its floor at the top */
  shafts.push({ x: 0, z: 0, r: 10, top: TOP + 10, bottom: TOP });
  point(0, TOP, 0); fires.push({ x: -3, y: TOP, z: 2.5 });
  let fromX = 0, fromZ = 0, fromR = 10;
  for (let i = 0; i < SHAFTS; i++) {
    const hard = i / (SHAFTS - 1);          /* 0 at the top, 1 at the bottom */
    const R = 8 + rnd() * 2.2, len = 9 + rnd() * 9;
    const turn = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 1.1); heading += turn;
    const dx = Math.cos(heading), dz = Math.sin(heading), far = fromR + len + R;
    x = fromX + dx * far; z = fromZ + dz * far;
    /* the passage from the last shaft to this one, sometimes with a hole to jump */
    const ax = fromX + dx * (fromR - 3), az = fromZ + dz * (fromR - 3), bx = x - dx * (R - 1.2), bz = z - dz * (R - 1.2);
    halls.push({ ax, az, bx, bz, y: floor, r: 4.2 + rnd() * 1.4 });
    point(fromX + dx * (fromR - 1), floor, fromZ + dz * (fromR - 1));
    if (i > 0) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, gap = 1.7 + hard * 0.9;
      holes.push({ x: mx, z: mz, dx, dz, half: gap / 2, wide: 7, y: floor, deep: 30 });
      point(mx - dx * (gap / 2 + 0.7), floor, mz - dz * (gap / 2 + 0.7));
      /* deeper down there is only a thin stone bridge, or nothing but your legs */
      if (i % 3 === 2) { beams.push({ ax: mx - dx * (gap / 2 + 0.3), az: mz - dz * (gap / 2 + 0.3), bx: mx + dx * (gap / 2 + 0.3), bz: mz + dz * (gap / 2 + 0.3), y: floor - 0.34, r: 0.36 }); point(mx + dx * (gap / 2 + 0.6), floor, mz + dz * (gap / 2 + 0.6)); }
      else point(mx + dx * (gap / 2 + 0.7), floor, mz + dz * (gap / 2 + 0.7), 'jump');
    }
    if (i % 3 === 0 && i > 0) fires.push({ x: ax + dx * 4 - dz * 1.6, y: floor, z: az + dz * 4 + dx * 1.6 });
    point(x - dx * (R - 0.8), floor, z - dz * (R - 0.8));
    /* the shaft itself, and the ledges that spiral down its wall from where you come in */
    const bottom = floor - DROP; shafts.push({ x, z, r: R, top: floor + 7, bottom });
    const next = heading + 1.2 * (rnd() - 0.5) * 2, come = Math.atan2(-dz, -dx), way = rnd() < 0.5 ? -1 : 1;
    let sweep = ((way * (next - come) - 0.9) % 6.2832 + 6.2832) % 6.2832; if (sweep < 2.4) sweep += 6.2832;          /* stop short of the door out, so no ledge hangs over it */
    const rr = R - 1.35, spacing = 3.1 + hard * 0.9, steps = Math.max(Math.ceil(sweep * rr / spacing), 11), da = sweep / steps, fall = DROP / steps;
    let k = 1;
    while (k < steps) {
      const a = come + way * da * k, y = floor - fall * k; if (y < bottom + 2.4) break; const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, roll = rnd(), turned = Math.atan2(Math.cos(a), -Math.sin(a));
      const along = mix(1.55, 0.95, hard) + rnd() * 0.2;
      if (roll < 0.1 + hard * 0.14 && k > 1 && k < steps - 4 && route[route.length - 1].kind !== 'vine') {
        /* no ledge for a stretch: a vine hangs where you have to swing or slide down to the next one */
        const jump = 2, am = come + way * da * k, vx = x + Math.cos(am) * (rr - 0.9), vz = z + Math.sin(am) * (rr - 0.9), top = floor - fall * (k - 1) + 5.5, low = floor - fall * (k + jump - 1) - 0.6;
        ropes.push({ x: vx, y: top, z: vz, len: top - low, vine: true });
        point(vx, floor - fall * k, vz, 'vine');
        k += jump - 1; continue;
      }
      if (roll > 0.82 - hard * 0.2 && k > 1 && k < steps - 1) { crumbs.push({ x: px, y, z: pz, c: Math.cos(turned), s: Math.sin(turned), a: along, o: 1.45, t: 0, gone: 0 }); point(px, y, pz, 'crumble'); }
      else { shelf(px, y, pz, turned, along, 1.75, { slick: hard > 0.35 && rnd() < 0.18 }); point(px, y, pz); }
      /* a strip of rock out to the wall, so no ledge floats in the air */
      k++;
    }
    const endA = come + way * sweep; point(x + Math.cos(endA) * rr, bottom, z + Math.sin(endA) * rr);
    fromX = x; fromZ = z; fromR = R; floor = bottom; heading = next;
  }
  /* the last chamber, with what you came for */
  const dx = Math.cos(heading), dz = Math.sin(heading), cx = x + dx * (fromR + 14), cz = z + dz * (fromR + 14);
  halls.push({ ax: x + dx * (fromR - 3), az: z + dz * (fromR - 3), bx: cx, bz: cz, y: floor, r: 5 });
  shafts.push({ x: cx, z: cz, r: 14, top: floor + 15, bottom: floor });
  point(x + dx * (fromR + 1), floor, z + dz * (fromR + 1)); point(cx, floor, cz, 'gold');
  const goal = { x: cx, y: floor, z: cz };

  /* everything is filed by height, so asking about one spot only looks at what is near it */
  const CELL = 8, files = new Map(), file = (lo, hi, kind, o) => { for (let k = Math.floor(lo / CELL); k <= Math.floor(hi / CELL); k++) { let f = files.get(k); if (!f) files.set(k, f = { shaft: [], hall: [], shelf: [], beam: [], hole: [] }); f[kind].push(o); } };
  for (const s of shafts) file(s.bottom - 6, s.top + 6, 'shaft', s);
  for (const h of halls) file(h.y - 6, h.y + 10, 'hall', h);
  for (const s of shelves) file(s.y - 5, s.y + 4, 'shelf', s);
  for (const b of beams) file(b.y - 4, b.y + 4, 'beam', b);
  for (const h of holes) file(h.y - h.deep - 4, h.y + 4, 'hole', h);
  const EMPTY = { shaft: [], hall: [], shelf: [], beam: [], hole: [] };
  const seg = (px, pz, a) => { const bx = a.bx - a.ax, bz = a.bz - a.az, t = clamp(((px - a.ax) * bx + (pz - a.az) * bz) / (bx * bx + bz * bz || 1), 0, 1); return Math.hypot(px - a.ax - bx * t, pz - a.az - bz * t); };

  /* above 0 is air, below 0 is rock */
  function sdf(px, py, pz) {
    const f = files.get(Math.floor(py / CELL)) || EMPTY;
    let d = -4;
    for (const s of f.shaft) { const v = Math.min(s.r - Math.hypot(px - s.x, pz - s.z), py - s.bottom, s.top - py); if (v > d) d = v; }
    for (const h of f.hall) { const side = seg(px, pz, h), up = py - h.y - 1.6, v = Math.min(h.r - Math.hypot(side, up * 1.15), py - h.y); if (v > d) d = v; }
    for (const h of f.hole) { const rx = px - h.x, rz = pz - h.z, along = rx * h.dx + rz * h.dz, across = -rx * h.dz + rz * h.dx, v = Math.min(h.half - Math.abs(along), h.wide - Math.abs(across), h.y + 1.5 - py, py - (h.y - h.deep)); if (v > d) d = v; }
    /* rough rock, but only on the walls and the roof: floors stay where they are so ledges are fair */
    if (d < 1.6 && d > -1.6) d += ((noise(px * 0.5, py * 0.5, pz * 0.5) - 0.5) * 0.7 + (noise(px * 1.4, py * 2.1, pz * 1.4) - 0.5) * 0.18) * (1 - Math.abs(d) / 1.6);
    for (const s of f.shelf) {
      const rx = px - s.x, rz = pz - s.z; if (rx * rx + rz * rz > 16) continue;
      const along = rx * s.c + rz * s.s, out = -rx * s.s + rz * s.c;          /* out: towards the wall behind */
      const reach = out < 0 ? Math.abs(out) - s.o : out - (s.o + 1.6);          /* the back of the ledge runs into the wall */
      const under = clamp((s.y - py) / 2.6, 0, 1), qx = Math.abs(along) - s.a * (1 - under * 0.5), qz = reach, qy = Math.abs(py - (s.y - s.thick)) - s.thick;
      const v = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.12;
      if (v < d) d = v;
    }
    for (const b of f.beam) { const v = Math.hypot(seg(px, pz, b), py - b.y) - b.r; if (v < d) d = v; }
    return d;
  }
  return { seed, sdf, TOP, BOTTOM, shafts, halls, holes, shelves, beams, ropes, crumbs, fires, route, goal, start: { x: -1.5, y: TOP + 0.2, z: 0 } };
}

/* how far down you are, in metres */
const depth = p => Math.max(0, Math.round(TOP - p.y));
/* one cave a day, the same for everyone on Earth: it changes at midnight UTC */
const dayNumber = now => Math.floor((now === undefined ? Date.now() : now) / 864e5);
const daily = now => ((Math.imul(dayNumber(now), 2654435761) >>> 0) % 2147483646) + 1;
const hoursLeft = now => { const t = now === undefined ? Date.now() : now; return Math.ceil(((dayNumber(t) + 1) * 864e5 - t) / 36e5); };
const Descent = { build, depth, daily, dayNumber, hoursLeft, TOP, BOTTOM };
if (typeof module !== 'undefined' && module.exports) module.exports = Descent; else root.DeepDescent = Descent;
})(this);
