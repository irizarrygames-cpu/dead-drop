/* the screen side of Banana Scramble: draws the hundred chimps with the movement game's own models, sound, and words */
window.GAME = (() => {
  const $ = id => document.getElementById(id);
  let M = null, meG = null, clockNow = 0, msgT = 0, feedT = 0, playing = false, paused = false, attract = false, intro = null, net = null, sendAt = 0, outbox = [], news = 0, padWas = {}, spin = 0, climbed = 0, lastY = 0, dots = 0;
  const shows = [], banana = part(s => { const P = [[-0.34, 0.14], [-0.2, 0], [0, -0.05], [0.2, 0], [0.34, 0.16]]; for (let i = 0; i < 4; i++) s.limb([P[i][0], P[i][1], 0], [P[i + 1][0], P[i + 1][1], 0], [0.05, 0.1, 0.11, 0.09][i], [0.1, 0.11, 0.09, 0.04][i], [1, 0.82, 0.08], 5, 6); s.box([0.37, 0.19, 0], [0.08, 0.09, 0.07], [0.35, 0.22, 0.05], 0); });
  /* a far-off chimp: the same colours and shape in a handful of pieces */
  const small = part(s => {
    s.blob([0, 0.95, 0.02], [0.52, 0.45, 0.36], FUR, 0, 7, 4); s.blob([0, 0.62, 0.03], [0.3, 0.28, 0.24], FUR, 0, 6, 3); s.blob([0, 1.5, -0.18], [0.3, 0.3, 0.27], FUR, 0, 7, 4); s.blob([0, 1.4, -0.38], [0.2, 0.15, 0.14], TAN, 0, 6, 3);
    s.box([0, 1.55, -0.46], [0.46, 0.12, 0.05], BLACK, 4);
    for (const x of [-1, 1]) { s.limb([x * 0.5, 1.1, 0], [x * 0.66, 0.35, -0.12], 0.17, 0.14, FUR, 0, 5); s.blob([x * 0.68, 0.24, -0.14], [0.19, 0.17, 0.19], TAN, 0, 6, 3); s.limb([x * 0.2, 0.5, 0.02], [x * 0.22, 0.06, -0.06], 0.17, 0.12, PANT, 0, 5); }
  });
  const rock = part(s => s.blob([0, 0, 0], [1.4, 1.3, 1.4], [0.5, 0.45, 0.42], 2, 9, 6));
  const beam = part(s => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; s.quad([Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [Math.cos(b), 1, Math.sin(b)], [Math.cos(a), 1, Math.sin(a)], [1, 0.92, 0.3], 4); } });
  const gem = part(s => { const P = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]; for (let i = 0; i < 4; i++) { s.tri(P[i], P[(i + 1) % 4], [0, 1, 0], [1, 0.85, 0.15], 4, [0, 0, 0]); s.tri(P[i], P[(i + 1) % 4], [0, -1, 0], [1, 0.6, 0.05], 4, [0, 0, 0]); } });
  const mark = part(s => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, p = (q, r) => [Math.cos(q) * r, 0, Math.sin(q) * r]; s.quad(p(a, 0.7), p(a, 1), p(b, 1), p(b, 0.7), [1, 0.12, 0.08], 4); } });
  const FURS = [[[0.34, 0.17, 0.055], [0.77, 0.52, 0.22]], [[0.16, 0.14, 0.17], [0.6, 0.5, 0.42]], [[0.6, 0.34, 0.1], [0.95, 0.72, 0.4]], [[0.42, 0.42, 0.46], [0.8, 0.7, 0.6]], [[0.8, 0.76, 0.68], [0.96, 0.74, 0.58]], [[0.45, 0.13, 0.08], [0.85, 0.55, 0.32]]];
  const PANTS = [[0.11, 0.12, 0.19], [0.8, 0.12, 0.1], [0.08, 0.35, 0.8], [0.1, 0.55, 0.2], [0.85, 0.55, 0.05], [0.5, 0.12, 0.65], [0.05, 0.55, 0.6], [0.85, 0.3, 0.55]];
  const colours = i => [FURS[(i * 7) % FURS.length], PANTS[(i * 3) % PANTS.length]];
  function dress(c) {
    const look = c.i === 0 ? (window.BS && BS.me()) : c.look ? BS.lookOf(c.look) : null;
    if (look) { paint(look.fur, look.tan, look.pants); return look.hat; }
    const col = colours(c.i); paint(col[0][0], col[0][1], col[1]); return c.hat;
  }

  /* ---------- the peak and the sights: built once for each mountain ---------- */
  const STONE = [0.55, 0.47, 0.36], STONE2 = [0.4, 0.35, 0.3], GOLD = [1, 0.78, 0.1], WOOD = [0.45, 0.27, 0.12], LEAF = [0.12, 0.46, 0.14], LEAF2 = [0.28, 0.62, 0.12];
  /* four zones, one above another. Each height has two looks, and every mountain picks its own four.
     rock: colour at the foot and head of the zone; top: what settles on flat places; leaf: its plants */
  const LOOKS = [
    [{ name: 'THE JUNGLE', rock: [[0.34, 0.38, 0.2], [0.4, 0.38, 0.24]], top: [0.36, 0.55, 0.16], leaf: [[0.12, 0.46, 0.14], [0.28, 0.62, 0.12]], meter: '#6fae4a' },
     { name: 'THE BEACH CLIFFS', rock: [[0.72, 0.6, 0.42], [0.62, 0.5, 0.36]], top: [0.93, 0.82, 0.52], leaf: [[0.06, 0.55, 0.42], [0.3, 0.7, 0.3]], meter: '#e8cf7a' }],
    [{ name: 'THE RED CLIFFS', rock: [[0.62, 0.33, 0.2], [0.56, 0.27, 0.2]], top: [0.86, 0.62, 0.34], leaf: [[0.55, 0.6, 0.15], [0.82, 0.6, 0.16]], meter: '#d9783f' },
     { name: 'THE CANDY LEDGES', rock: [[0.86, 0.46, 0.58], [0.72, 0.42, 0.66]], top: [0.99, 0.9, 0.82], leaf: [[0.2, 0.72, 0.76], [0.95, 0.4, 0.6]], meter: '#ff8fb8' }],
    [{ name: 'THE BLACK ROCK', rock: [[0.23, 0.2, 0.26], [0.28, 0.24, 0.31]], top: [0.36, 0.31, 0.38], leaf: [[1, 0.45, 0.08], [0.85, 0.3, 0.05]], meter: '#6a5578', fire: [1, 0.55, 0.08] },
     { name: 'THE CRYSTAL CAVES', rock: [[0.1, 0.26, 0.34], [0.2, 0.2, 0.42]], top: [0.24, 0.46, 0.52], leaf: [[0.2, 0.95, 0.85], [0.66, 0.4, 1]], meter: '#3fb8c8', fire: [0.25, 0.95, 1] }],
    [{ name: 'THE FROZEN TIP', rock: [[0.52, 0.66, 0.84], [0.74, 0.8, 0.9]], top: [0.93, 0.95, 1], leaf: [[0.97, 0.98, 1], [0.8, 0.9, 1]], meter: '#dceaff' },
     { name: 'THE CLOUD CROWN', rock: [[0.8, 0.7, 0.62], [0.9, 0.82, 0.66]], top: [1, 0.93, 0.7], leaf: [[1, 0.86, 0.35], [1, 0.97, 0.9]], meter: '#ffe39a' }]];
  let zones = LOOKS.map(l => l[0]), BANDS = [];
  const topsNow = new Float32Array(12);
  function pick(seed) {
    zones = LOOKS.map((l, i) => l[(seed >>> (3 + i)) & 1]);
    const edge = [0, ...Arena.ZONES, 460];
    BANDS = []; zones.forEach((z, i) => { topsNow.set(z.top, i * 3); BANDS.push([edge[i] + (i ? 7 : 0), z.rock[0]], [edge[i + 1] - (i < 3 ? 7 : 0), z.rock[1]]); });
  }
  const zoneOf = y => Arena.ZONES.filter(z => y > z - 2).length;
  const rockCol = y => { let i = 0; while (i < BANDS.length - 2 && y > BANDS[i + 1][0]) i++; const [y0, a] = BANDS[i], [y1, b] = BANDS[i + 1], k = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); return [0, 1, 2].map(n => a[n] + (b[n] - a[n]) * k); };
  const FLAGS = [[0.9, 0.16, 0.12], [1, 0.55, 0.05], [1, 0.85, 0.1], [0.15, 0.6, 0.95], [0.65, 0.2, 0.85]];
  let lamps = [], falls = [], fires = [];
  /* a skin over rings of points, shaded smoothly. colour(p, i, j) picks each point's colour */
  function skin(t, rings, colour, kind, middle) {
    const n = rings[0].length, N = rings.map(r => r.map(() => [0, 0, 0]));
    const face = (a, b, c) => { const p = rings[a[0]][a[1]], q = rings[b[0]][b[1]], r = rings[c[0]][c[1]]; let f = cross(sub(q, p), sub(r, p)); const m = middle(p), out = sub(p, m); if (f[0] * out[0] + f[1] * out[1] + f[2] * out[2] < 0) f = times(f, -1); for (const [i, j] of [a, b, c]) for (let k = 0; k < 3; k++) N[i][j][k] += f[k]; };
    const tris = [];
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; tris.push([[i, j], [i, k], [i + 1, k]], [[i, j], [i + 1, k], [i + 1, j]]); }
    for (const [a, b, c] of tris) face(a, b, c);
    for (const tri of tris) for (const [i, j] of tri) { const p = rings[i][j], nn = norm(N[i][j]), c = colour(p, i, j); t.v.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], c[0], c[1], c[2], kind); }
  }
  const wobble = R => { const p = [R() * 6.283, R() * 6.283, R() * 6.283]; return (a, y) => Math.sin(a * 2 + p[0] + y * 0.6) * 0.5 + Math.sin(a * 3 + p[1] - y * 1.1) * 0.32 + Math.sin(a * 5 + p[2] + y * 2.3) * 0.18; };
  /* a lumpy round boulder, any size */
  function lump(t, R, x, y, z, rx, ry2, rz2, col, rows, seg, rough) {
    const w = wobble(R), rings = [];
    for (let i = 0; i <= rows; i++) { const v = i / rows * Math.PI, s = Math.sin(v), c = -Math.cos(v); rings.push(Array.from({ length: seg }, (_, j) => { const a = j / seg * 6.283, m = 1 + w(a, i * 0.9) * rough * s; return [x + Math.cos(a) * s * rx * m, y + c * ry2 * (1 + w(a + 2, i) * rough * 0.5 * s), z + Math.sin(a) * s * rz2 * m]; })); }
    skin(t, rings, () => col, 2.2, p => [x, y + (p[1] - y) * 0.3, z]);
  }
  function scenery(L) {
    const t = new Shape(), R = Arena.rng(L.seed + 5), Y = (x, z) => Arena.height(L, x, z), TOP = Arena.TOP;
    lamps = []; falls = []; fires = []; pick(L.seed);
    const leafAt = (y, k) => zones[zoneOf(y)].leaf[k];
    /* a phone (and an old one most of all) gets the same mountain drawn with fewer pieces. What you can stand on is identical */
    const fine = LITE() || Settings.get('low') && PHONE ? 0.45 : PHONE ? 0.65 : 1, of = n => Math.max(1, Math.round(n * fine));
    const torch = (x, z, y, h) => { t.limb([x, y - 0.3, z], [x, y + h, z], 0.2, 0.15, WOOD, 0, 6); t.box([x, y + h + 0.12, z], [0.6, 0.22, 0.6], STONE2, 2); t.blob([x, y + h + 0.6, z], [0.27, 0.5, 0.27], [1, 0.5, 0.06], 5, 7, 5); t.blob([x, y + h + 0.5, z], [0.14, 0.3, 0.14], [1, 0.9, 0.35], 5, 6, 4); lamps.push([x, y + h + 0.8, z, 9, 1.1, 0.6, 0.2]); };
    const shade = (c, k) => c.map(v => Math.min(1, v * k));
    /* the needle of rock: a smooth weathered face with gullies running up it and shelves across it, never sticking out past
       what stops you */
    { const seg = fine < 0.6 ? 54 : fine < 1 ? 72 : 96, rings = [], w1 = R() * 6.283, w2 = R() * 6.283, w = wobble(R), faces = L.starts.map(i => Math.atan2(L.route[i].z, L.route[i].x));
      /* away from the three climbing faces the rock is cut much deeper: gullies, buttresses and great broken shelves */
      const wild = a => Math.max(0, Math.min(1, (Math.min(...faces.map(f => Math.abs(Math.atan2(Math.sin(a - f), Math.cos(a - f))))) - 0.5) / 0.35)), cut = [];
      for (let y = -3; ; y += fine < 0.6 ? 4.6 : fine < 1 ? 3.6 : 2.6) { const hh = Math.min(y, TOP - 6); rings.push(Array.from({ length: seg }, (_, j) => { const a = j / seg * 6.283, gully = Math.pow(Math.abs(Math.sin(a * 9 + w1 + Math.sin(hh * 0.031) * 2.4)), 0.4), shelf = Math.pow((hh / 11.5 + Math.sin(a * 3 + w2) * 0.6 + 9) % 1, 3), deep = (1 - gully) * 2.6 + shelf * 1.7 + (w(a * 3, hh * 0.21) + 1) * 0.55, far = wild(a), crack = Math.pow(Math.abs(Math.sin(a * 17 + w2 + Math.sin(hh * 0.047 + a * 3) * 1.8)), 0.22), slab = Math.abs(Math.sin(hh * 0.085 + Math.sin(a * 6 + w1) * 2.2)), extra = far * ((1 - crack) * 9 + slab * slab * 5 + (1 - gully) * 4), q = L.spire.rad(Math.max(0, hh), a) - 0.1 - (deep + extra) * (hh > 400 ? 0.3 : 1); cut.push(deep + extra); return [Math.cos(a) * q, hh, Math.sin(a) * q]; })); if (hh >= TOP - 6) break; }
      skin(t, rings, (p, i, j) => shade(rockCol(p[1] + Math.sin(p[0] * 0.21) * 2.5 + Math.sin(p[2] * 0.17) * 2.5), Math.max(0.68, 1.1 - cut[i * seg + j] * 0.028)), 2.2, p => [0, p[1], 0]); }          /* darker down in the cracks */
    /* horns of rock standing up off the three shoulders */
    for (const sh of L.spire.shoulders) for (let k = 0; k < 7; k++) { const a = sh.a + (R() - 0.5) * 0.5, y = sh.high * (0.25 + R() * 0.6), q = L.spire.rad(y, a) - 9, x = Math.cos(a) * q, z = Math.sin(a) * q, tall = 16 + R() * 30, wide = 5 + R() * 6, out = 9 + R() * 8, col = shade(rockCol(y + tall * 0.6), 0.8 + R() * 0.3), w = wobble(R);
      const rings = []; for (let n = 0; n <= 7; n++) { const u = n / 7, cx = x + Math.cos(a) * out * u, cz = z + Math.sin(a) * out * u, r = wide * Math.pow(1 - u, 0.75) + 0.3; rings.push(Array.from({ length: 11 }, (_, j) => { const b = j / 11 * 6.283, m = r * (1 + w(b, n * 1.3) * 0.3); return [cx + Math.cos(b) * m, y - 8 + (tall + 8) * u, cz + Math.sin(b) * m]; })); }
      skin(t, rings, () => col, 2.2, p => [x + Math.cos(a) * out * (p[1] - y) / tall, p[1], z + Math.sin(a) * out * (p[1] - y) / tall]); }
    /* each rock you stand on: flat on top, rounded over at the edge, narrowing underneath. Faces to climb are tall columns */
    const ledgeRock = (b, tall) => {
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, hx = (b.x1 - b.x0) / 2, hz = (b.z1 - b.z0) / 2, y = b.y1, deep = y - b.y0, w = wobble(R), col = shade(rockCol(y), 0.92 + R() * 0.24), seg = fine < 0.6 ? 10 : fine < 1 ? 14 : 18;
      const ring = (h, k, rough) => Array.from({ length: seg }, (_, j) => { const a = j / seg * 6.283, c = Math.cos(a), sn = Math.sin(a), m = Math.pow(c * c * c * c + sn * sn * sn * sn, -0.25) * k * (1 + w(a, h) * rough); return [cx + c * m * hx, h, cz + sn * m * hz]; });
      const rings = [ring(y, 0.02, 0), ring(y, 0.6, 0), ring(y - 0.02, 0.93, 0.02), ring(y - 0.22, 1.04, 0.04)];
      if (tall) { const n = Math.ceil((deep - 0.22) / 1.25); for (let i = 1; i <= n; i++) rings.push(ring(y - 0.22 - (deep - 0.22) * i / n, (i % 2 ? 1.0 : 1.05) * (i === n ? 0.9 : 1), 0.07)); }
      else rings.push(ring(y - 0.62, 1.12, 0.09), ring(y - deep * 0.72, 1.0, 0.14), ring(y - deep, 0.74, 0.18));
      const d = Math.hypot(cx, cz) || 1, low = b.y0 - 1.2 - R() * 3;
      rings.push(ring(b.y0 - 0.5, 0.42, 0.25).map(p => [p[0] - cx / d * hx * 0.7, p[1], p[2] - cz / d * hz * 0.7]));
      rings.push(ring(low, 0.04, 0).map(p => [p[0] - cx / d * hx * 1.3, p[1], p[2] - cz / d * hz * 1.3]));
      skin(t, rings, p => shade(col, p[1] > y - 0.3 ? 1.1 : 0.82 + 0.22 * Math.max(0, (p[1] - low) / (y - low))), 2.2, p => [cx, Math.min(p[1], y - 0.5), cz]);
      /* tufts round the rim */
      if (R() < 0.6) for (let k = 0; k < 3; k++) { const p = rings[3][R() * seg | 0]; if (y < 112) t.blob([p[0], y - 0.12, p[2]], [0.35 + R() * 0.35, 0.2, 0.35 + R() * 0.35], leafAt(y, R() < 0.5 ? 0 : 1), 3, 8, 5, 0.3, R); else if (y < 228) for (let q = 0; q < 4; q++) t.tri([p[0] - 0.1, y - 0.1, p[2]], [p[0] + 0.1, y - 0.1, p[2]], [p[0] + (R() - 0.5) * 0.7, y + 0.3 + R() * 0.3, p[2] + (R() - 0.5) * 0.7], leafAt(y, 1), 3, [p[0], y, p[2] - 1]); }
    };
    L.route.forEach((w, i) => { if (w.kind !== 'summit') ledgeRock(L.boxes[i], w.kind === 'wall'); });
    /* the very top: a broad cap of snowy rock, rounded over at the edge and hung with ice */
    { const C = Arena.CAP, seg = 64, w = wobble(R), ring = (h, k, rough) => Array.from({ length: seg }, (_, j) => { const a = j / seg * 6.283, c = Math.cos(a), sn = Math.sin(a), m = Math.min(1.42, 1 / Math.max(Math.abs(c), Math.abs(sn))) * k * (1 + w(a * 2, h) * rough) * C; return [c * m, h, sn * m]; });
      skin(t, [ring(TOP, 0.02, 0), ring(TOP, 0.55, 0), ring(TOP - 0.01, 0.96, 0.01), ring(TOP - 0.45, 1.04, 0.02), ring(TOP - 2, 1.03, 0.05), ring(TOP - 3.8, 0.96, 0.06), ring(TOP - 6.5, 0.7, 0.08)], p => (p[1] > TOP - 0.6 ? [0.86, 0.9, 0.99] : [0.6, 0.72, 0.9]), 2.2, p => [0, p[1] - 1, 0]);
      for (let i = 0; i < 30; i++) { const a = R() * 6.283, c = Math.cos(a), sn = Math.sin(a), m = Math.min(1.42, 1 / Math.max(Math.abs(c), Math.abs(sn))) * C * 0.99; t.limb([c * m, TOP - 2.6, sn * m], [c * m, TOP - 4 - R() * 2.5, sn * m], 0.3, 0.03, [0.78, 0.9, 1], 0, 6); } }
    /* boulders, horns and plants all over the faces, kept clear of the ways up */
    for (let i = 0; i < of(1100); i++) {
      const y = 1 + R() * 448, a = R() * 6.283, w = 0.9 + R() * R() * 5, q = L.spire.rad(y, a) - w * 0.55, x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (L.route.some(o => Math.abs(o.y - y) < w + 6 && Math.hypot(o.x - x, o.z - z) < w + o.half + 1.5)) continue;
      const col = shade(rockCol(y), 0.82 + R() * 0.36);
      if (i % 7 === 0 && y > 120) { const tip = [x + Math.cos(a) * w * 0.7, y + w * (R() < 0.7 ? 1.6 : -1.2), z + Math.sin(a) * w * 0.7]; t.limb([x, y, z], tip, w * 0.5, 0.06, col, 2.2, 9); }
      else lump(t, R, x, y, z, w, w * (0.6 + R() * 0.8), w * (0.75 + R() * 0.45), col, fine < 1 ? 5 : 6, fine < 1 ? 7 : 9, 0.26);
      if (y < 112 && i % 2 === 0) for (let k = 0; k < 3; k++) t.blob([x + (R() - 0.5) * w, y + w * 0.6, z + (R() - 0.5) * w], [w * 0.55, w * 0.34, w * 0.55], leafAt(y, R() < 0.5 ? 0 : 1), 3, 9, 6, 0.22, R);
      if (y < 228 && y > 115 && i % 9 === 0) { const h = 1.2 + R() * 2; t.limb([x + Math.cos(a) * w * 0.7, y + w * 0.3, z + Math.sin(a) * w * 0.7], [x + Math.cos(a) * w * 0.7, y + w * 0.3 + h, z + Math.sin(a) * w * 0.7], 0.28, 0.24, [0.3, 0.55, 0.24], 0, 7); }
      if (y > 345 && i % 4 === 0) t.limb([x + Math.cos(a) * w * 0.8, y, z + Math.sin(a) * w * 0.8], [x + Math.cos(a) * w * 0.8, y - 1.5 - R() * 3, z + Math.sin(a) * w * 0.8], 0.35, 0.04, [0.78, 0.9, 1], 0, 6);
    }
    if (zones[2].name === 'THE CRYSTAL CAVES') for (let i = 0; i < of(150); i++) { const y = 236 + R() * 102, a = R() * 6.283, q = L.spire.rad(y, a) - 1.2, x = Math.cos(a) * q, z = Math.sin(a) * q; if (L.route.some(o => Math.abs(o.y - y) < 6 && Math.hypot(o.x - x, o.z - z) < o.half + 2.5)) continue; const col = zones[2].leaf[i % 2]; for (let k = 0; k < 3; k++) { const len = 1.5 + R() * 3, lean = (R() - 0.5) * 2; t.limb([x, y, z], [x + Math.cos(a) * len * 0.8 - Math.sin(a) * lean, y + (R() - 0.3) * len, z + Math.sin(a) * len * 0.8 + Math.cos(a) * lean], 0.34, 0.04, col, 5, 6); } }
    /* rocks heaped round the foot */
    for (let i = 0; i < 130; i++) { const a = R() * 6.283, w = 1 + R() * R() * 4, q = L.spire.rad(0, a) + R() * 4 - 1, x = Math.cos(a) * q, z = Math.sin(a) * q; if (L.route.some(o => o.y < 12 && Math.hypot(o.x - x, o.z - z) < w + o.half + 3)) continue; lump(t, R, x, w * 0.2, z, w, w * 0.75, w, shade(rockCol(0), 0.9 + R() * 0.5), 6, 10, 0.3); }
    /* bouncy mushrooms under some tall faces */
    for (const p of L.pads) { const a = Math.atan2(p.vz, p.vx); t.limb([p.x, p.y - 0.1, p.z], [p.x, p.y + 0.32, p.z], 0.42, 0.34, [0.95, 0.9, 0.78], 0, 12); t.blob([p.x, p.y + 0.38, p.z], [1.15, 0.34, 1.15], [0.95, 0.2, 0.16], 0, 18, 8); for (let k = 0; k < 7; k++) { const b = k * 0.9 + a; t.blob([p.x + Math.cos(b) * 0.66, p.y + 0.63, p.z + Math.sin(b) * 0.66], [0.17, 0.07, 0.17], [1, 0.97, 0.9], 0, 8, 5); } }
    /* a vine or a knotted rope hanging down some faces: quicker climbing */
    L.route.forEach((w, i) => { if (!w.vine) return; const prev = L.route.find(o => o.next === i); if (!prev) return; const dx = prev.x - w.x, dz = prev.z - w.z, onX = Math.abs(dx) > Math.abs(dz), e = w.half * 1.1 + 0.12, x = w.x + (onX ? Math.sign(dx) * e : 0), z = w.z + (onX ? 0 : Math.sign(dz) * e), tall = w.y - prev.y + 0.6, green = w.y < Arena.ZONES[0] + 5;
      for (const side of [-0.45, 0.45]) { const ox = onX ? 0 : side, oz = onX ? side : 0; let last = [x + ox, w.y + 0.1, z + oz]; for (let h = 0.7; h < tall + 0.7; h += 0.7) { const q = [x + ox + Math.sin(h * 2.3 + side * 5) * 0.1, w.y - Math.min(h, tall), z + oz + Math.cos(h * 1.9 + side * 3) * 0.1]; t.limb(last, q, 0.11, 0.11, green ? [0.18, 0.44, 0.14] : [0.72, 0.52, 0.26], 0, 6); if (green) t.blob([q[0] + (onX ? Math.sign(dx) * 0.14 : 0.16), q[1], q[2] + (onX ? 0.16 : Math.sign(dz) * 0.14)], [0.24, 0.1, 0.24], LEAF2, 3, 7, 4); else t.blob(q, [0.18, 0.13, 0.18], [0.6, 0.42, 0.2], 0, 7, 5); last = q; } } });
    /* lava vents: a ring of black rock with a glow down in it */
    for (const v of L.vents) { for (let k = 0; k < 9; k++) { const b = k * 0.7; lump(t, R, v.x + Math.cos(b) * 0.85, v.y + 0.1, v.z + Math.sin(b) * 0.85, 0.3, 0.26, 0.3, [0.16, 0.13, 0.16], 4, 7, 0.3); } t.blob([v.x, v.y + 0.02, v.z], [0.75, 0.08, 0.75], zones[2].fire, 5, 14, 5); lamps.push([v.x, v.y + 0.9, v.z, 6, ...zones[2].fire.map(c => c * 0.8)]); }
    /* a camp where each zone begins: a fire, logs to sit on, a flag */
    L.route.forEach((w, i) => { if (!w.camp && i !== L.starts[0] && i !== L.starts[1] && i !== L.starts[2]) return; const d = Math.hypot(w.x, w.z) || 1, ox = w.x / d, oz = w.z / d, x = w.x + ox * (w.half - 0.7), z = w.z + oz * (w.half - 0.7), col = FLAGS[zoneOf(w.y)];
      t.limb([x, w.y - 0.3, z], [x, w.y + 5.5, z], 0.16, 0.11, WOOD, 0, 6); t.box([x + 0.9, w.y + 4.6, z], [1.7, 1.3, 0.12], col, 0); t.blob([x, w.y + 5.7, z], [0.26, 0.26, 0.26], GOLD, 0, 7, 5);
      if (!w.camp) return; const fx = w.x - ox * 0.6 + oz * (w.half - 1), fz = w.z - oz * 0.6 - ox * (w.half - 1);
      for (let k = 0; k < 7; k++) { const b = k * 0.9; t.blob([fx + Math.cos(b) * 0.7, w.y + 0.12, fz + Math.sin(b) * 0.7], [0.22, 0.18, 0.22], STONE2, 2, 6, 4); }
      for (let k = 0; k < 3; k++) t.limb([fx + Math.cos(k * 2.1) * 0.55, w.y + 0.12, fz + Math.sin(k * 2.1) * 0.55], [fx, w.y + 0.6, fz], 0.1, 0.07, WOOD, 0, 6);
      fires.push([fx, w.y, fz, 0.45]); });
    /* the shrine at the very tip: gold underfoot, four pillars and two great golden bananas crossed overhead */
    for (let k = 0; k < 2; k++) { const q = 5.4 - k * 2.6; for (let i = 0; i < 20 - k * 8; i++) { const a = i / (20 - k * 8) * 6.283; t.box([Math.cos(a) * q, TOP + 0.02 + k * 0.02, Math.sin(a) * q], [1.2, 0.12, 1.2], (i + k) % 2 ? STONE : GOLD, 2); } }
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const x = sx * 8.1, z = sz * 8.1; t.box([x, TOP + 3, z], [1.1, 6, 1.1], STONE, 2); t.box([x, TOP + 6.2, z], [1.7, 0.45, 1.7], STONE2, 2); t.blob([x, TOP + 6.9, z], [0.55, 0.55, 0.55], GOLD, 0, 9, 6); torch(sx * 6.6, sz * 8.1, TOP, 2.6); }
    for (const [sx, sz] of [[1, 1], [1, -1]]) { const P = [[-8.1, 6.2], [-6, 10.5], [-3, 13], [0, 13.8], [3, 13], [6, 10.5], [8.1, 6.2]]; for (let i = 0; i < 6; i++) { const at = n => [sx * P[n][0] * 1, TOP + P[n][1], sz * P[n][0]], w = n => 0.95 - Math.abs(n - 3) * 0.16; t.limb(at(i), at(i + 1), w(i), w(i + 1), GOLD, 0, 9); } }
    /* great stone heads round the foot */
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.9, x = Math.cos(a) * 172, z = Math.sin(a) * 172, y = Y(x, z) - 1; t.blob([x, y + 8, z], [6, 9, 6], STONE, 2, 12, 9); t.blob([x * 0.962, y + 12, z * 0.962], [5.6, 1.6, 4], STONE2, 2, 10, 6); for (const e of [-1, 1]) t.blob([x * 0.954 - Math.sin(a) * e * 2.2, y + 10.4, z * 0.954 + Math.cos(a) * e * 2.2], [0.9, 0.7, 0.9], [0.2, 0.95, 0.85], 5, 8, 5); t.limb([x * 0.95, y + 10, z * 0.95], [x * 0.93, y + 5.6, z * 0.93], 0.9, 1.7, STONE, 2, 8); t.blob([x, y + 17, z], [3.4, 1.6, 3.4], LEAF, 3, 9, 5); lamps.push([x * 0.93, y + 10, z * 0.93, 12, 0.1, 0.6, 0.55]); }
    /* giant mushrooms and boulders heaped with moss */
    for (let i = 0; i < 60; i++) { const a = R() * 6.283, q = 150 + R() * 100, x = Math.cos(a) * q, z = Math.sin(a) * q, y = Y(x, z); if (i % 2) { const h = 2 + R() * 4, w = 1.4 + R() * 2.2, col = [[0.9, 0.14, 0.1], [1, 0.5, 0.1], [0.6, 0.25, 0.85]][i % 3]; t.limb([x, y - 0.3, z], [x, y + h, z], w * 0.3, w * 0.2, [0.95, 0.9, 0.78], 0, 8); t.blob([x, y + h + 0.3, z], [w, w * 0.55, w], col, 0, 12, 7); for (let k = 0; k < 6; k++) { const b = k * 1.05; t.blob([x + Math.cos(b) * w * 0.6, y + h + 0.3 + w * 0.42, z + Math.sin(b) * w * 0.6], [w * 0.13, w * 0.06, w * 0.13], [1, 0.97, 0.9], 0, 7, 4); } } else { const w = 1.6 + R() * 3; t.blob([x, y + w * 0.3, z], [w, w * 0.75, w * 0.9], STONE2, 2, 9, 6, 0.22, R); t.blob([x, y + w * 0.85, z], [w * 0.75, w * 0.3, w * 0.7], LEAF2, 3, 9, 5, 0.2, R); } }
    /* campfires */
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.2, q = L.spire.rad(0, a) + (i % 2 ? 16 : 34), x = Math.cos(a) * q, z = Math.sin(a) * q, y = Y(x, z); for (let k = 0; k < 7; k++) { const b = k * 0.9; t.blob([x + Math.cos(b), y + 0.2, z + Math.sin(b)], [0.32, 0.26, 0.32], STONE2, 2, 6, 4); } for (let k = 0; k < 3; k++) t.limb([x + Math.cos(k * 2.1) * 0.8, y + 0.2, z + Math.sin(k * 2.1) * 0.8], [x, y + 0.9, z], 0.14, 0.1, WOOD, 0, 6); fires.push([x, y, z]); }
    /* four falls pouring down the face */
    for (let i = 0; i < 4; i++) falls.push({ a: i * 1.571 + 0.4, from: 150 + i * 62 });
    if (window.SCENERY) window.SCENERY.forEach(drop); window.SCENERY = tiles(t);
  }
  const water = part(s => { s.quad([-0.5, 0, 0], [-0.17, 0.1, 0], [-0.17, 0.1, 1.04], [-0.5, 0, 1.04], [0.45, 0.74, 0.95], 4); s.quad([-0.17, 0.1, 0], [0.17, 0.1, 0], [0.17, 0.1, 1.04], [-0.17, 0.1, 1.04], [0.66, 0.9, 1], 4); s.quad([0.17, 0.1, 0], [0.5, 0, 0], [0.5, 0, 1.04], [0.17, 0.1, 1.04], [0.45, 0.74, 0.95], 4); }), foam = part(s => s.blob([0, 0, 0], [0.5, 0.2, 0.5], [0.96, 0.99, 1], 4, 9, 6));
  const coldFlame = part(s => s.blob([0, 0, 0], [0.34, 0.62, 0.34], [0.3, 0.95, 1], 5, 7, 5)), flame = part(s => s.blob([0, 0, 0], [0.34, 0.62, 0.34], [1, 0.55, 0.08], 5, 7, 5)), puffy = part(s => s.blob([0, 0, 0], [1.05, 0.95, 1.05], [0.97, 0.97, 1], 4, 12, 8));
  const bird = part(s => { s.blob([0, 0, 0], [0.3, 0.26, 0.8], [0.9, 0.25, 0.12], 4, 7, 4); s.tri([0, 0, -1.1], [-0.16, 0, -0.7], [0.16, 0, -0.7], [1, 0.8, 0.1], 4, [0, -1, -0.8]); }), wing = part(s => { s.quad([0, 0, -0.45], [2, 0, 0], [1.9, 0, 0.3], [0, 0, 0.45], [0.95, 0.5, 0.1], 4); });
  const models = {
    bat: part(s => { s.limb([0, -0.6, 0], [0, 0.1, 0], 0.09, 0.12, WOOD, 0, 7); s.limb([0, 0.1, 0], [0, 0.75, 0], 0.18, 0.3, [0.6, 0.38, 0.18], 0, 8); for (let i = 0; i < 5; i++) s.blob([Math.cos(i * 2.2) * 0.3, 0.35 + i * 0.1, Math.sin(i * 2.2) * 0.3], [0.08, 0.08, 0.08], [0.75, 0.77, 0.8], 0, 6, 4); }),
    coconut: part(s => { s.limb([0, 0, 0.45], [0, 0, -0.5], 0.26, 0.34, [0.25, 0.27, 0.3], 0, 10); s.blob([0, 0.02, -0.66], [0.26, 0.26, 0.26], [0.4, 0.24, 0.1], 0, 8, 6); s.box([0, -0.34, 0.2], [0.14, 0.4, 0.16], WOOD, 0); }),
    bomb: part(s => { s.blob([0, 0, 0], [0.44, 0.44, 0.44], [0.08, 0.08, 0.1], 0, 12, 9); s.limb([0, 0.42, 0], [0.12, 0.66, 0], 0.07, 0.05, WOOD, 0, 6); s.blob([0.14, 0.74, 0], [0.12, 0.14, 0.12], [1, 0.6, 0.1], 5, 6, 4); }),
    peel: part(s => { for (let i = 0; i < 4; i++) { const a = i * 1.571; s.limb([0, 0.12, 0], [Math.cos(a) * 0.4, 0.16, Math.sin(a) * 0.4], 0.12, 0.09, [1, 0.84, 0.1], 0, 6); s.limb([Math.cos(a) * 0.4, 0.16, Math.sin(a) * 0.4], [Math.cos(a) * 0.65, 0.03, Math.sin(a) * 0.65], 0.09, 0.02, [1, 0.88, 0.25], 0, 6); } s.blob([0, 0.2, 0], [0.14, 0.16, 0.14], [0.5, 0.34, 0.08], 0, 6, 4); }),
    spring: part(s => { for (let i = 0; i < 26; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283; s.limb([Math.cos(a) * 0.32, -0.45 + i * 0.033, Math.sin(a) * 0.32], [Math.cos(b) * 0.32, -0.45 + (i + 1) * 0.033, Math.sin(b) * 0.32], 0.07, 0.07, [0.75, 0.78, 0.85], 0, 5); } s.box([0, 0.5, 0], [0.8, 0.14, 0.8], [0.9, 0.16, 0.12], 0); }),
    shield: part(s => { s.blob([0, 0, 0], [0.5, 0.58, 0.12], [0.15, 0.5, 0.95], 0, 12, 8); s.blob([0, 0, -0.1], [0.2, 0.24, 0.08], GOLD, 0, 10, 6); }),
    balloon: part(s => { s.blob([0, 0.35, 0], [0.42, 0.52, 0.42], [0.95, 0.2, 0.35], 0, 14, 10); s.blob([0, -0.2, 0], [0.07, 0.06, 0.07], [0.8, 0.12, 0.25], 0, 8, 5); s.limb([0, -0.22, 0], [0.06, -0.75, 0], 0.015, 0.015, [0.95, 0.95, 0.9], 0, 5); }),
    juice: part(s => { s.limb([0, -0.42, 0], [0, 0.16, 0], 0.26, 0.26, [1, 0.62, 0.08], 0, 12); s.limb([0, 0.16, 0], [0, 0.34, 0], 0.26, 0.11, [1, 0.7, 0.2], 0, 12); s.limb([0, 0.34, 0], [0, 0.46, 0], 0.1, 0.1, [0.2, 0.55, 0.95], 0, 9); s.limb([0, -0.2, 0], [0, -0.02, 0], 0.285, 0.285, [1, 0.95, 0.85], 0, 12); }),
    horn: part(s => { s.limb([0, 0, 0.3], [0, 0, -0.3], 0.08, 0.14, [0.9, 0.16, 0.12], 0, 10); s.limb([0, 0, -0.3], [0, 0, -0.55], 0.14, 0.42, [1, 0.8, 0.1], 0, 12); s.blob([0, 0, 0.36], [0.17, 0.17, 0.14], [0.2, 0.2, 0.24], 0, 9, 6); }),
    rocket: part(s => { s.limb([0, -0.45, 0], [0, 0.3, 0], 0.2, 0.2, [0.92, 0.93, 0.95], 0, 12); s.limb([0, 0.3, 0], [0, 0.66, 0], 0.2, 0.02, [0.9, 0.16, 0.12], 0, 12); s.blob([0, 0.08, -0.19], [0.09, 0.09, 0.05], [0.25, 0.65, 0.95], 0, 9, 6); for (let k = 0; k < 3; k++) { const a = k * 2.094; s.limb([Math.cos(a) * 0.16, -0.25, Math.sin(a) * 0.16], [Math.cos(a) * 0.42, -0.55, Math.sin(a) * 0.42], 0.09, 0.02, [0.9, 0.16, 0.12], 0, 5); } s.blob([0, -0.62, 0], [0.13, 0.22, 0.13], [1, 0.6, 0.1], 5, 8, 6); }),
    rope: part(s => { for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, r = 0.42 - k * 0.04; s.limb([Math.cos(a) * r, -0.15 + k * 0.14, Math.sin(a) * r], [Math.cos(b) * r, -0.15 + k * 0.14, Math.sin(b) * r], 0.07, 0.07, [0.85, 0.66, 0.35], 0, 5); } s.limb([0.4, 0.25, 0], [0.6, 0.62, 0], 0.07, 0.07, [0.6, 0.62, 0.68], 0, 6); })
  };
  const glowDisc = part(s => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283, p = (q, r) => [Math.cos(q) * r, 0, Math.sin(q) * r]; s.quad(p(a, 0.75), p(a, 1), p(b, 1), p(b, 0.75), [1, 0.9, 0.3], 4); } });
  const coconut = part(s => s.blob([0, 0, 0], [0.34, 0.34, 0.34], [0.42, 0.25, 0.1], 0, 8, 6)), bubble = part(s => s.blob([0, 0, 0], [1, 1.25, 1], [0.35, 0.75, 1], 4, 12, 8)), line = part(s => s.limb([0, 0, 0.02], [0, 0, 0.98], 0.07, 0.07, [0.85, 0.66, 0.35], 4, 5));
  let ropes = [];
  const smoke = part(s => s.blob([0, 0, 0], [0.5, 0.5, 0.5], [0.3, 0.26, 0.3], 4, 8, 6)), gust = part(s => s.box([0, 0, 0], [0.018, 0.012, 1], [0.98, 0.86, 0.66], 4)), flake = part(s => s.blob([0, 0, 0], [0.06, 0.06, 0.06], [1, 1, 1], 4, 5, 3));
  function weather(eye) {
    const L = G.L, far = (x, y, z) => Math.hypot(x - eye[0], y - eye[1], z - eye[2]), wrap = (v, c, span) => c - span / 2 + (((v - c) % span) + span) % span;
    for (const v of L.vents) { if (far(v.x, v.y, v.z) > 70 || !v.warn && !v.on) continue;
      for (let i = 0; i < (v.on ? 16 : 5); i++) { const k = (clockNow * (v.on ? 2.6 : 0.8) + i / (v.on ? 16 : 5)) % 1, q = v.on ? 1.3 - k : 0.3 + k * 0.6; window.drawMesh(v.on ? (zones[2].name === 'THE CRYSTAL CAVES' ? coldFlame : flame) : smoke, chain(trans(v.x + Math.sin(i * 7 + clockNow * 9) * 0.3 * k, v.y + k * (v.on ? 5.5 : 2.2), v.z + Math.cos(i * 5) * 0.4 * k), scale(q * 1.3, q * (v.on ? 1.8 : 1), q * 1.3))); } }
    /* wind streaks while it blows on the red cliffs */
    const w = M.wind; if (playing && w.blow > 0 && eye[1] > Arena.ZONES[0] - 10 && eye[1] < Arena.ZONES[1] + 10) { const d = Math.hypot(eye[0], eye[2]) || 1, tx = -eye[2] / d * w.side, tz = eye[0] / d * w.side, hard = w.t < 2.2 ? 1 : 0.35;
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.45);
      for (let i = 0; i < 46 * hard; i++) { const run = wrap(i * 7.3 + clockNow * 30, 0, 44), side = wrap(i * 3.7, 0, 24), up = wrap(i * 5.1, 0, 16); window.drawMesh(gust, chain(trans(eye[0] + tx * run + eye[0] / d * (side - 6), eye[1] + up - 2, eye[2] + tz * run + eye[2] / d * (side - 6)), ry(Math.atan2(tx, tz)), scale(1, 1, 0.8 + hard * 1.6))); }
      gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true); }
    /* snow at the top */
    if (eye[1] > Arena.ZONES[2] - 8) for (let i = 0; i < 240; i++) { const x = wrap(i * 3.97 + Math.sin(clockNow + i) * 0.8 + clockNow * 1.5, eye[0], 44), y = wrap(i * 1.71 - clockNow * (2.4 + i % 4 * 0.5), eye[1], 30), z = wrap(i * 9.61 + Math.cos(clockNow * 0.7 + i) * 0.8, eye[2], 44); window.drawMesh(flake, trans(x, y, z)); }
  }
  const along = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; return chain(trans(a[0], a[1], a[2]), ry(Math.atan2(dx, dz)), rx(Math.atan2(-dy, Math.hypot(dx, dz))), scale(1, 1, Math.hypot(dx, dy, dz))); };
  function loot(eye) {
    for (const it of M.items) { if (it.back > 0 || Math.hypot(it.x - eye[0], it.y - eye[1], it.z - eye[2]) > 120) continue; const bob = it.y + 1.15 + Math.sin(clockNow * 3 + it.x) * 0.18; window.drawMesh(models[it.type], chain(trans(it.x, bob, it.z), ry(clockNow * 2), scale(1.15, 1.15, 1.15))); window.drawMesh(glowDisc, chain(trans(it.x, it.y + 0.06, it.z), ry(clockNow), scale(1.1, 1, 1.1))); }
    for (const q of M.shots) window.drawMesh(q.kind === 'bomb' ? models.bomb : coconut, chain(trans(q.x, q.y, q.z), ry(q.t * 6), rx(q.t * 9)));
    for (const q of M.peels) window.drawMesh(models.peel, chain(trans(q.x, q.y, q.z), ry(q.x), scale(1.5, 1.2, 1.5)));
    /* what each of them is carrying, on his back or in his fist */
    for (const c of M.chimps) { const p = c.p; if (Math.hypot(p.pos[0] - eye[0], p.pos[1] - eye[1], p.pos[2] - eye[2]) > 45) continue;
      if (c.item) { const s2 = Math.sin(p.face), c2 = Math.cos(p.face), swing = c.used > 0.45 && c.item.type === 'bat' ? (0.7 - c.used) * 9 : 0; window.drawMesh(models[c.item.type], swing ? chain(trans(p.pos[0], p.pos[1] + 1.25, p.pos[2]), ry(p.face), trans(0.8, 0, -0.2), rx(-swing), scale(0.95, 0.95, 0.95)) : chain(trans(p.pos[0], p.pos[1] + 1.05, p.pos[2]), ry(p.face), trans(0.2, 0, 0.62), rz(0.7), scale(0.6, 0.6, 0.6))); }          /* slung on the back until it is swung */
      if (c.shield > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.25); window.drawMesh(bubble, chain(trans(p.pos[0], p.pos[1] + 1, p.pos[2]), scale(1.3, 1.3, 1.3))); gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true); } }
    for (let i = ropes.length - 1; i >= 0; i--) { const r = ropes[i]; r.t -= lastDt; if (r.t <= 0) { ropes.splice(i, 1); continue; } window.drawMesh(line, along([r.from[0], r.from[1] + 1.4, r.from[2]], [r.to[0], r.to[1] + 1, r.to[2]])); }
  }
  /* each mountain has its hour, and each zone its own air. For each hour: haze then sky overhead, for the four zones */
  const HOURS = {
    noon: { sun: [0.78, 0.6, 0.4], sky: [0.6, 0.62, 0.92], gnd: [0.56, 0.4, 0.44], haze: [0.3, 0.17, 0.04], cloud: [1, 0.97, 0.94], stars: 0, air: [[[0.56, 0.74, 0.86], [0.13, 0.36, 0.76]], [[0.93, 0.68, 0.52], [0.3, 0.4, 0.74]], [[0.52, 0.38, 0.6], [0.12, 0.12, 0.34]], [[0.74, 0.83, 0.97], [0.17, 0.36, 0.74]]] },
    dawn: { sun: [0.82, 0.55, 0.42], sky: [0.62, 0.56, 0.86], gnd: [0.56, 0.4, 0.46], haze: [0.34, 0.14, 0.1], cloud: [1, 0.82, 0.8], stars: 0, air: [[[0.93, 0.72, 0.68], [0.33, 0.46, 0.76]], [[0.97, 0.66, 0.56], [0.38, 0.36, 0.68]], [[0.7, 0.42, 0.6], [0.2, 0.16, 0.42]], [[0.95, 0.8, 0.86], [0.34, 0.48, 0.8]]] },
    dusk: { sun: [0.95, 0.48, 0.25], sky: [0.55, 0.42, 0.72], gnd: [0.55, 0.32, 0.34], haze: [0.42, 0.14, 0.02], cloud: [1, 0.66, 0.46], stars: 0, air: [[[0.95, 0.56, 0.42], [0.24, 0.22, 0.52]], [[0.96, 0.46, 0.34], [0.26, 0.14, 0.44]], [[0.62, 0.24, 0.4], [0.1, 0.06, 0.24]], [[0.93, 0.62, 0.66], [0.2, 0.22, 0.54]]] },
    night: { sun: [0.3, 0.38, 0.62], sky: [0.42, 0.46, 0.78], gnd: [0.26, 0.24, 0.42], haze: [0.04, 0.05, 0.12], cloud: [0.26, 0.3, 0.52], stars: 1, air: [[[0.14, 0.2, 0.38], [0.02, 0.04, 0.13]], [[0.26, 0.17, 0.36], [0.04, 0.03, 0.14]], [[0.2, 0.1, 0.32], [0.02, 0.01, 0.08]], [[0.26, 0.36, 0.6], [0.02, 0.05, 0.18]]] } };
  let hour = 'noon';
  const mixed = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  function airAt(h) {
    const A2 = HOURS[hour], Z = Arena.ZONES; let i = 0; while (i < 3 && h > Z[i]) i++;
    const edge = i > 0 ? Z[i - 1] : -1e9, k = Math.max(0, Math.min(1, (h - edge + 14) / 28));
    let low = A2.air[i], fog = low[0], top = low[1];
    if (i > 0 && k < 1) { fog = mixed(A2.air[i - 1][0], fog, k); top = mixed(A2.air[i - 1][1], top, k); }
    if (i < 3 && h > Z[i] - 14) { const up = Math.max(0, Math.min(1, (h - Z[i] + 14) / 28)); fog = mixed(fog, A2.air[i + 1][0], up); top = mixed(top, A2.air[i + 1][1], up); }
    T.fog = fog; T.sky = top; T.cloud = A2.cloud; T.stars = A2.stars; T.den = 0.0105;
    LIGHT.day = [A2.sun, A2.sky, A2.gnd, A2.haze];
  }
  function sights(eye) {
    airAt(eye[1]);
    gl.uniform3fv(worldProg.u('uTops[0]'), topsNow);
    const L = G.L, high = (x, y, z) => Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
    /* falls: see-through water sliding down the rock, with froth riding on it */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const f of falls) { const cx = Math.cos(f.a), cz = Math.sin(f.a);
      if (!f.points) { f.points = []; for (let y = f.from; y >= 0; y -= 2.4) { const w = Math.sin(y * 0.05) * 2, q = L.spire.rad(y, f.a) + 0.2; f.points.push([cx * q - cz * w, y, cz * q + cx * w]); } }
      for (let n = 0; n < f.points.length - 1; n++) { const a = f.points[n], b = f.points[n + 1], seen = high(a[0], a[1], a[2]); if (seen > 190 || seen < 22) continue;          /* (never right in front of your nose) */
        const flow = chain(along(a, b), scale(2.1 + Math.sin(n * 0.8) * 0.35, 1, 1));
        gl.uniform1f(worldProg.u('uAlpha'), 0.34); window.drawMesh(water, flow);
        if (seen < 90) { const u = (clockNow * 1.7 + n * 0.29) % 1, side = Math.sin(n * 5) * 0.55, at = [a[0] + (b[0] - a[0]) * u - cz * side + cx * 0.22, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + cx * side + cz * 0.22];
          gl.uniform1f(worldProg.u('uAlpha'), 0.6); window.drawMesh(water, chain(along(at, [at[0] + (b[0] - a[0]) * 0.5, at[1] + (b[1] - a[1]) * 0.5, at[2] + (b[2] - a[2]) * 0.5]), scale(0.28, 0.9, 1))); } } }
    gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true);
    for (const [x, y, z, big = 1] of fires) if (high(x, y, z) < 200) for (let i = 0; i < 4; i++) { const k = (clockNow * 1.6 + i / 4) % 1, q = (1.5 - k) * big; window.drawMesh(flame, chain(trans(x + Math.sin(i * 9 + clockNow * 5) * 0.25 * big, y + (0.6 + k * 1.5) * big, z + Math.cos(i * 7) * 0.25 * big), scale(q, q, q))); }
    for (let i = 0; i < 14; i++) { const a = clockNow * (0.09 + (i % 3) * 0.02) + i * 0.7, y = 40 + i * 33, q = Arena.base(Math.min(y, Arena.TOP)) + 30 + (i * 23) % 40, x = Math.cos(a) * q, z = Math.sin(a) * q, flap = Math.sin(clockNow * 7 + i) * 0.6, body = chain(trans(x, y, z), ry(-a + 3.1416), scale(1.5, 1.5, 1.5));
      window.drawMesh(bird, body); for (const e of [-1, 1]) window.drawMesh(wing, chain(body, rz(e * flap), scale(e, 1, 1))); }
    /* two belts of cloud: you climb up through them and look down on them */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), hour === 'night' ? 0.05 : 0.11);
    for (const [height, ring, many] of [[130, 172, 24], [325, 112, 20]]) for (let i = 0; i < many; i++) { const a = i / many * 6.283 + clockNow * 0.008, q = ring + Math.sin(i * 5) * 30, x = Math.cos(a) * q, z = Math.sin(a) * q, y = height + Math.sin(i * 3) * 9; if (high(x, y, z) < 30) continue;
      for (let k = 0; k < 9; k++) window.drawMesh(puffy, chain(trans(x + Math.cos(a + 1.57) * (k - 4) * 4.6 + Math.sin(k * 5 + i) * 3, y + Math.sin(k * 3 + i) * 1.3, z + Math.sin(a + 1.57) * (k - 4) * 4.6 + Math.cos(k * 7 + i) * 3), scale(7.5 - Math.abs(k - 4) * 0.9, 2.1 - Math.abs(k - 4) * 0.25, 7 - Math.abs(k - 4) * 0.8))); }
    gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true);
  }
  /* ---------- the winner eats the banana, and everyone watches ---------- */
  let scene = null;
  const flesh = part(s => s.limb([0, 0, 0.05], [0, 0, 0.95], 0.1, 0.085, [1, 0.95, 0.68], 0, 9));
  const peel = part(s => { s.limb([0, 0, 0], [0.13, 0, 0.14], 0.075, 0.07, [1, 0.82, 0.08], 0, 6); s.limb([0.13, 0, 0.14], [0.27, -0.14, 0.12], 0.07, 0.02, [1, 0.86, 0.2], 0, 6); });
  const stub = part(s => { s.blob([0, 0, 0], [0.12, 0.12, 0.12], [1, 0.82, 0.08], 0, 8, 5); s.box([0, 0, -0.13], [0.07, 0.07, 0.09], [0.35, 0.22, 0.05], 0); });
  const confetti = FLAGS.map(col => part(s => s.box([0, 0, 0], [0.16, 0.16, 0.03], col, 4)));
  const BITES = [4.6, 6.6, 8.6], END = 13.5;
  const mix = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k), ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const eaten = t => BITES.filter(b => t > b).length;
  function winnerHands(t) {
    const up = [[-0.24, 1.55, -0.4], [0.24, 1.55, -0.4]], front = [[-0.2, 0.18, -0.74], [0.3, 0.2, -0.76]], pole = k => [k, -0.7, 0.2];
    if (t < 10.2) {
      let near = 0; for (const b of BITES) near = Math.max(near, t < b ? ease((t - b + 0.7) / 0.6) : ease(1 - (t - b - 0.15) / 0.5));
      const down = ease((t - 2.2) / 0.9);
      return { hands: [mix(up[0], front[0], down), mix(mix(up[1], front[1], down), [0.14, 0.5, -0.82], near)], pole };
    }
    return { hands: beatHands((t * 5) % 4), pole: k => [k, -0.5, 0.05] };          /* and he beats his chest */
  }
  function startScene(i) {
    const TOP = Arena.TOP, star = Arena.newPlayer([0, TOP, 0]); star.unclipped = true;
    star.hands = () => winnerHands(scene.t);
    star.poseFn = q => { const t = scene.t; let chew = 0; for (const b of BITES) if (t > b && t < b + 1.4) chew = Math.abs(Math.sin((t - b) * 11)); q.head = t < 2.2 ? 0.42 : t < 10.2 ? 0.2 - chew * 0.2 : 0.55; q.headY = t > 9.6 && t < 10.2 ? Math.sin(t * 9) * 0.3 : 0; q.lean = t < 10.2 ? -0.05 : 0.16; q.bend = 0.04 + chew * 0.05; return q; };
    const crowd = [];
    let n = 0; for (const c of M.chimps) { if (c.i === i) continue; if (n >= 30) break; const inner = n < 16, a = n / (inner ? 16 : 14) * 6.283 + (inner ? 0.1 : 0.35), r = inner ? 6.6 : 8.2, p = Arena.newPlayer([Math.cos(a) * r, TOP, Math.sin(a) * r]), phase = n * 1.7; p.face = Math.atan2(p.pos[0], p.pos[2]); p.unclipped = true;
      p.hands = () => ({ hands: [[-0.75, 1.15 + Math.sin(scene.t * 8 + phase) * 0.35, -0.3], [0.75, 1.15 + Math.cos(scene.t * 8 + phase) * 0.35, -0.3]], pole: k => [k, -0.4, 0.2] });
      crowd.push({ c, p, phase }); n++; }
    scene = { i, t: 0, star, crowd, bits: [], said: -1 };
    document.body.classList.add('scene'); if (document.pointerLockElement) document.exitPointerLock();
  }
  function film(dt) {
    const S2 = scene, TOP = Arena.TOP; S2.t += dt; const t = S2.t, name = S2.i === 0 ? 'YOU' : M.chimps[S2.i].name.toUpperCase();
    const say2 = (n, text) => { if (!S2.done && S2.said < n) { S2.said = n; message(text, 3); } };
    if (t < 2.4) say2(0, name + (S2.i === 0 ? ' MADE IT TO THE TOP!' : ' MADE IT TO THE TOP!')); else if (t < 10.2) say2(1, name + (S2.i === 0 ? ' EAT THE BANANA' : ' IS EATING THE BANANA')); else say2(2, name + (S2.i === 0 ? ' ARE THE BANANA KING!' : ' IS THE BANANA KING!'));
    msgT -= dt; if (msgT <= 0) $('msg').textContent = '';
    /* the camera: sweeps in from wide, circles close while he eats, pulls back for the party */
    const far = t < 3 ? 11 - ease(t / 3) * 7.9 : t < 10.2 ? 3.1 - Math.sin((t - 3) * 0.4) * 0.2 : 3.1 + 0.9 + ease((t - 10.2) / 1.5) * 3.2, a = -0.75 + t * 0.12, lift = t < 3 ? 3.6 - ease(t / 3) * 1.8 : t < 10.2 ? 1.8 : 1.8 + ease((t - 10.2) / 1.5) * 1.6;
    window.CAM = { eye: [-Math.sin(a) * far, TOP + lift, -Math.cos(a) * far], at: [0, TOP + 1.55, 0] };
    if (t >= END && !S2.done) finish();
  }
  function drawScene(dt) {
    const S2 = scene, t = S2.t, TOP = Arena.TOP;
    const one = (c, p, at) => { const h = dress(c); shown = shows[c.i]; eyes = 3; const parts = monkeyParts(p, at, dt); for (const [m, model] of parts) window.drawMesh(m, model); if (h) hat(h, parts); return parts; };
    for (const q of S2.crowd) { q.p.pos[1] = TOP + Math.max(0, Math.sin(t * 5 + q.phase)) * 0.45; one(q.c, q.p, t + q.phase); }
    const parts = one(M.chimps[S2.i], S2.star, t);
    shown = mine; eyes = view; paint();
    const hands = parts.filter(([m]) => m === MONKEY.hand), head = parts.find(([m]) => m === MONKEY.head || m === MONKEY.bare);
    if (!hands[1] || !head) return;
    const hand = [hands[1][1][12], hands[1][1][13], hands[1][1][14]], mouth = point(head[1], 0, -0.12, -0.44);
    const n = eaten(t), left = [1, 0.66, 0.34, 0][n];
    const d = sub(mouth, hand), flat = Math.hypot(d[0], d[2]), toward = t < 2.6 ? chain(trans(hand[0] - 0.2, hand[1] + 0.16, hand[2]), ry(1.5708)) : chain(trans(...hand), ry(Math.atan2(d[0], d[2])), rx(Math.atan2(-d[1], flat)));
    if (t < 2.6) window.drawMesh(banana, chain(toward, ry(-1.5708), scale(1.8, 1.8, 1.8)));          /* held high, still in its skin */
    else if (t < 10.2) {
      const open = ease((t - 2.8) / 1.1);
      window.drawMesh(stub, chain(toward, scale(1.3, 1.3, 1.3)));
      if (left > 0) window.drawMesh(flesh, chain(toward, scale(1.35, 1.35, 0.6 * left)));
      for (let k = 0; k < 3; k++) window.drawMesh(peel, chain(toward, rz(k * 2.094 + 0.5), ry(-1.25 * (1 - open)), scale(1.3, 1.3, 1.3)));          /* the skin comes down in three strips */
    } else {          /* and away goes the peel */
      const k = t - 10.2, x = 0.6 + k * 2.2, y = TOP + 1.6 + k * 3 - k * k * 4.5, fly = chain(trans(x, Math.max(TOP + 0.1, y), -0.6), ry(k * 9), rx(1.57));
      for (let i = 0; i < 3; i++) window.drawMesh(peel, chain(fly, rz(i * 2.094), scale(1.4, 1.4, 1.4)));
    }
    if (n > S2.bits.length) { S2.bits.push(t); if (AC) { beep(240, 70, 0.12, 'square', 0.2); setTimeout(() => beep(180, 60, 0.1, 'square', 0.14), 90); } if (n === 3) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f, 0.3, 'square', 0.1), 400 + i * 140)); }
    for (const born of S2.bits) { const k = t - born; if (k < 0.8) for (let i = 0; i < 14; i++) { const a = i * 2.4, v = 0.7 + (i % 4) * 0.35; window.drawMesh(confetti[2], chain(trans(mouth[0] + Math.cos(a) * v * k, mouth[1] + (i % 3) * 0.9 * k - 4 * k * k, mouth[2] + Math.sin(a) * v * k), ry(a + k * 9), scale(0.4, 0.4, 1))); } }
    if (t > 9) for (let i = 0; i < 160; i++) { const k = ((t - 9) * 0.3 + i * 0.618) % 1, a = i * 2.4, q = 1.5 + (i % 9) * 0.9; window.drawMesh(confetti[i % 5], chain(trans(Math.cos(a) * q + Math.sin(k * 9 + i) * 0.4, TOP + 9 - k * 9, Math.sin(a) * q), ry(k * 14 + i), rx(k * 11))); }
  }
  function sound(k) { if (!AC) return;
    if (k === 'bonk') beep(220, 60, 0.16, 'sine', 0.25); else if (k === 'push') beep(330, 90, 0.2, 'sawtooth', 0.12); else if (k === 'rock') beep(120, 40, 0.5, 'sawtooth', 0.1); else if (k === 'fell') beep(600, 70, 0.7, 'square', 0.08);
    else if (k === 'wind') { beep(180, 420, 0.9, 'sine', 0.08); beep(120, 300, 1.2, 'triangle', 0.06); } else if (k === 'vent') beep(90, 420, 0.5, 'sawtooth', 0.12); else if (k === 'camp') [392, 523, 659].forEach((f, i) => setTimeout(() => beep(f, f, 0.4, 'triangle', 0.1), i * 130)); else if (k === 'horn') { beep(233, 233, 0.5, 'sawtooth', 0.16); beep(294, 294, 0.5, 'sawtooth', 0.14); } else if (k === 'rocket') { noise(1.3, 700, 0.14); beep(160, 900, 1.1, 'sawtooth', 0.08); } else if (k === 'boing') beep(180, 660, 0.22, 'sine', 0.2); else if (k === 'got') beep(520, 1040, 0.16, 'square', 0.09); else if (k === 'boom') { beep(150, 30, 0.6, 'sawtooth', 0.25); beep(70, 25, 0.8, 'sine', 0.3); }
    else if (k === 'go') { beep(660, 660, 0.14, 'square', 0.12); setTimeout(() => beep(990, 990, 0.3, 'square', 0.12), 140); } else if (k === 'count') beep(440, 440, 0.12, 'square', 0.09); }
  /* soft rushes of air made from noise, and the sounds of each zone: birds low down, wind higher up */
  let hissBuf = null, whooshAt = 0, soundAt = 0;
  function noise(secs, pitchHz, vol) {
    if (!AC) return; if (!hissBuf) { hissBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = hissBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = AC.currentTime, src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = hissBuf; f.type = 'bandpass'; f.frequency.value = pitchHz; f.Q.value = 0.7;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + secs * 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + secs); src.connect(f); f.connect(g); g.connect(sfxOut()); src.start(t, Math.random() * 0.4, secs + 0.05);
  }
  function ambience(y) {
    if (!AC || clockNow < soundAt) return; const z = zoneOf(y);
    if (z === 0) { soundAt = clockNow + 1.6 + Math.random() * 3.5; const f = 1900 + Math.random() * 1500, n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) setTimeout(() => beep(f, f * (1.15 + Math.random() * 0.2), 0.08, 'sine', 0.022), i * 110); }
    else if (z === 2) { soundAt = clockNow + 2.5 + Math.random() * 3; noise(1.6, 180, 0.05); beep(70, 45, 1.2, 'sine', 0.05); }
    else { soundAt = clockNow + 2 + Math.random() * 3; noise(1.4 + Math.random(), z === 1 ? 420 + Math.random() * 200 : 900 + Math.random() * 500, z === 1 ? 0.035 : 0.05); }
  }
  function feed(text) { const d = document.createElement('div'); d.textContent = text; $('feed').appendChild(d); while ($('feed').children.length > 4) $('feed').firstChild.remove(); feedT = 4; }
  function message(text, secs) { $('msg').textContent = text; msgT = secs || 2; }

  function build(seed) {
    meG = null; newMap(seed, 'jungle'); meG = G; scenery(G.L);
    shows.length = 0; for (let i = 0; i < Scramble.COUNT; i++) shows.push(newShown());
    hour = ['noon', 'noon', 'dawn', 'dusk', 'night'][seed % 5]; news = 0; taught = {}; tipT = 0; if ($('tip')) $('tip').style.display = 'none'; ropes = []; zone = 0; scene = null; window.CAM = null; $('feed').textContent = ''; $('msg').textContent = ''; msgT = 0;
    document.body.classList.remove('scene'); $('end').style.display = 'none'; for (const el of tags) el.style.display = 'none';
  }
  /* other chimps wear hats too, some of them */
  const hats = () => { for (const c of M.chimps) c.hat = c.i && (c.i * 7) % 3 === 0 ? 1 + (c.i * 5) % 9 : 0; };
  function start(opts) {
    opts = opts || {}; wake(); paused = false; attract = false;
    build(opts.seed || 1 + (Math.random() * 1e6 | 0)); M = Scramble.create(G.L, G.p, G.L.seed, opts.level); hats();
    net = null; outbox = []; sendAt = 0; if (opts.together) join(opts);
    playing = true; climbed = 0; lastY = 0; document.body.classList.add('playing');
    yaw = G.p.face; pitch = 0.3; message('THE BANANA IS UP THERE', 2.2);
    intro = { t: 0, from: G.p.pos.slice() };
    if (!('ontouchstart' in window) && canvas.requestPointerLock) { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); }
  }
  /* friends: opts.together = { host, j (my slot), ids: {who: slot}, names: [by slot], spots: [by slot] } */
  function join(opts) {
    const o = opts.together; net = { host: o.host, j: o.j, ids: o.ids || {} };
    const looks = o.looks || [];
    if (o.host) { for (const j of Object.values(net.ids)) { Friends.seat(M, j, o.names[j], o.spots[j]); M.chimps[j].look = looks[j] || [0, 0, 0]; } return; }
    o.names.forEach((name, i) => { const c = M.chimps[Friends.swap(i, o.j)]; if (c.i && looks[i]) { c.look = looks[i]; c.name = Friends.safeName(name); c.hat = 1; c.p.pos = o.spots[i].slice(); c.to = o.spots[i].slice(); c.toFace = c.p.face; c.flags = 1; } });
    M.chimps[0].p.pos = o.spots[o.j].slice(); for (const c of M.chimps) if (c.i && !c.to) { c.to = c.p.pos.slice(); c.toFace = c.p.face; c.flags = 1; }
  }
  /* where each of up to four friends stands at the start: side by side */
  const spots = seed => { const g = Arena.createGame(seed, 'jungle'), probe = Scramble.create(g.L, g.p, seed), at = probe.chimps[0].p.pos, d = Math.hypot(at[0], at[2]) || 1; return [0, 1, 2, 3].map(j => { const side = [0, 1.8, -1.8, 3.6][j], x = at[0] - at[2] / d * side, z = at[2] + at[0] / d * side; return [x, Arena.height(g.L, x, z), z]; }); };
  /* something arrived from a friend (or from the one running the match) */
  function hear(d, from) {
    if (!net || !M) return;
    if (net.host) {
      const j = net.ids[from]; if (d.t === 'left') { if (j) { Friends.unseat(M, Scramble, j); M.chimps[j].look = null; delete net.ids[from]; } return; }
      if (!j) return;
      if (d.t === 'pos') Friends.hear(M, j, d);
      else if (d.t === 'act' && Array.isArray(d.d) && !M.over) { const c = M.chimps[j], v = d.d.map(n => Math.max(-1, Math.min(1.5, +n || 0)));
        if (d.a === 'push') { c.p.hurt = 0; Scramble.push(M, c, v[0], v[2]); }
        else if (d.a === 'use' && c.item) { const type = c.item.type; if (['shield', 'spring', 'rope', 'balloon', 'juice', 'rocket'].includes(type)) { if (type === 'shield') c.safe = c.shield = 12; M.events.push({ k: 'use', who: j, type, echo: true });          /* they have already done it on their own screen */ if (--c.item.n <= 0) c.item = null; } else { c.p.hurt = 0; c.used = 0; Scramble.use(M, c, v); } } }
    } else {
      if (d.t === 'snap') { Friends.apply(M, net.j, d.s); for (const e of Array.isArray(d.ev) ? d.ev.slice(0, 200) : []) M.events.push(Friends.mine(e, net.j)); }
    }
  }
  function lostHost() { if (net && !net.host) { net = null; playing = false; } }
  /* a friend's own chimp being sent flying */
  function hit(v) { const me = M.chimps[0], p = me.p; if (me.shield > 0) return; p.vel = [+v[0] || 0, +v[1] || 0, +v[2] || 0]; p.pos[1] += 0.15; p.grounded = false; p.coyote = 0; p.hurt = 1; p.climbing = false; p.mantle = null; p.sliding = false; p.roll = 0; p.lock = 0.5; p.noGrab = 1; p.zip = null; }
  /* behind the menu: today's mountain with the computer chimps already on their way up it */
  function show(seed) {
    paused = false; playing = false; attract = true; intro = null; document.body.classList.remove('playing'); if (document.pointerLockElement) document.exitPointerLock();
    build(seed); M = Scramble.create(G.L, G.p, G.L.seed, 1); hats();
    M.t = 0; for (let i = 0; i < 2400 && !M.over; i++) { M.chimps[0].safe = 1e9; Scramble.step(M, 1 / 30); M.events.length = 0; }
    spin = 0.6; orbit(0);
  }
  function orbit(dt) {
    spin += dt * 0.045;
    const h = 150 + Math.sin(spin * 1.7) * 90, d = 225 + Math.sin(spin * 0.9) * 32;
    window.CAM = { eye: [Math.cos(spin) * d, h, Math.sin(spin) * d], at: [Math.cos(spin - 1.15) * 22, h + 18, Math.sin(spin - 1.15) * 22] };
  }
  function useItem() {
    if (!M || !playing || scene || paused) return; const c = M.chimps[0]; if (!c.item) { message('NOTHING TO USE YET', 0.9); return; }
    const look = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    const aim = c.item.type === 'coconut' || c.item.type === 'bomb' ? Scramble.target(M, c, look, 30, 0.8) : null;          /* a little help with the aim */
    const dir = aim || (c.item.type === 'coconut' || c.item.type === 'bomb' ? [look[0], Math.max(-0.2, look[1] + 0.12), look[2]] : [-Math.sin(yaw), 0, -Math.cos(yaw)]);
    if (net && !net.host) { const self = ['shield', 'spring', 'rope', 'balloon', 'juice', 'rocket'].includes(c.item.type); if (M.t <= 0 || M.over || c.used > 0 || c.p.hurt > 0) return; Party.send({ t: 'act', a: 'use', d: dir }); if (self) Scramble.use(M, c, dir); else c.used = 0.7; return; }
    Scramble.use(M, c, dir);
  }
  function swing() { if (!M || !playing || scene || paused) return; const c = M.chimps[0]; if (M.t > 0 && c.cool > 0) { message('PUSH READY IN ' + Math.ceil(c.cool), 0.9); return; } if (net && !net.host) { if (M.t <= 0 || M.over) return; c.cool = Scramble.PUSH; Party.send({ t: 'act', a: 'push', d: [-Math.sin(yaw), 0, -Math.cos(yaw)] }); sound('push'); burstAt([c.p.pos[0] - Math.sin(yaw) * 2, c.p.pos[1] + 1, c.p.pos[2] - Math.cos(yaw) * 2], 14, 'white', 6, 2, 0.35); return; }
    Scramble.push(M, c, -Math.sin(yaw), -Math.cos(yaw)); }
  addEventListener('keydown', e => { if (e.repeat || !playing || paused) return; if (e.code === 'KeyF') swing(); else if (e.code === 'KeyE') useItem(); else if (e.code === 'KeyT') doEmote(); });
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); useItem(); });
  /* the click that takes hold of the mouse again is only that: it does not spend your push */
  canvas.addEventListener('pointerdown', e => { if (e.button === 0 && e.pointerType !== 'touch' && (document.pointerLockElement === canvas || !canvas.requestPointerLock)) swing(); });

  const clockText = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function finish() {
    playing = false; if (scene) scene.done = true; else { scene = { over: true }; window.CAM = null; } if (document.pointerLockElement) document.exitPointerLock();
    const w = M.winner >= 0 ? M.chimps[M.winner] : null;
    if (window.Music) Music.jingle(!!w && w.i === 0);
    BS.end({ won: !!w && w.i === 0 && M.t < Scramble.LIMIT, time: M.t, best: M.chimps[0].high, climbed });
    $('endtitle').textContent = !w ? 'NOBODY WINS' : w.i === 0 ? 'YOU WIN!' : w.name.toUpperCase() + ' WINS';
    $('endtext').textContent = (M.t < Scramble.LIMIT ? 'The banana was eaten after ' + clockText(M.t) + '.' : 'Time is up: highest chimp wins.') + ' Your best climb: ' + Math.round(M.chimps[0].high) + ' m of ' + Arena.TOP + '.';
    $('end').style.display = 'flex'; document.body.classList.remove('playing'); document.body.classList.remove('scene'); $('msg').textContent = '';
  }
  function step(dt) {
    if (!M || meG !== G) return;
    if (playing && G.events.some(e => e.k === 'pad')) sound('boing');
    const me = M.chimps[0], p = me.p;
    if (attract) { p.vel[0] = p.vel[1] = p.vel[2] = 0; p.pos[0] = 92; p.pos[1] = 0; p.pos[2] = 0; G.events.length = 0; me.safe = 1e9; Scramble.step(M, dt); M.events.length = 0; if (M.over) { M.over = false; M.winner = -1; for (const c of M.chimps) if (c.i && c.p.pos[1] > Arena.TOP - 8) { const s = G.L.route[G.L.starts[c.way]]; c.p.pos = [s.x, s.y, s.z]; c.at = G.L.starts[c.way]; c.seg = null; } } return; }
    if (!net && paused || !playing && !scene) return;
    if (intro && !scene) {          /* a swoop from the tip of the mountain down to you, while everyone waits for the start */
      intro.t += dt; const k = Math.min(1, intro.t / 3.6), e = k * k * (3 - 2 * k), f = intro.from, a0 = Math.atan2(f[2], f[0]);
      const a = a0 + (1 - e) * 2.4, far = 105 + e * (Math.hypot(f[0], f[2]) + 6 - 105), high = Arena.TOP + 26 - e * (Arena.TOP + 21);
      window.CAM = { eye: [Math.cos(a) * far, high, Math.sin(a) * far], at: [Math.cos(a) * far * 0.1 * (1 - e) + f[0] * e * 0.6, (Arena.TOP + 2) * (1 - e) + 6 * e, Math.sin(a) * far * 0.1 * (1 - e) + f[2] * e * 0.6] };
      if (k >= 1) { intro = null; window.CAM = null; }
    }
    tell(dt);
    if (scene) { p.vel[0] = p.vel[1] = p.vel[2] = 0; p.pos[0] = 7; p.pos[1] = Arena.TOP; p.pos[2] = 7; G.events.length = 0; if (!scene.over) film(dt); return; }
    if (M.t < 0) { p.vel[0] = p.vel[2] = 0; if (me.start) { p.pos[0] = me.start[0]; p.pos[2] = me.start[2]; } else me.start = p.pos.slice(); }
    if (p.grounded && p.pos[1] > lastY) { climbed += p.pos[1] - lastY; } if (p.grounded || p.pos[1] < lastY) lastY = p.pos[1];
    if (p.grounded) BS.height(p.pos[1], M);
    const was = Math.ceil(-M.t);
    if (net && !net.host) { M.t += dt; Friends.glide(M, dt); Scramble.mineOnly(M, dt); sendAt -= dt; if (sendAt <= 0) { sendAt = 0.07; Party.send({ t: 'pos', p: Friends.myState(p) }); } }
    else Scramble.step(M, dt); if (M.t < 0 && Math.ceil(-M.t) !== was && was <= 4) { sound('count'); message(String(Math.ceil(-M.t)), 1); }
    for (const e of M.events.splice(0)) {
      if (net && net.host && outbox.length < 200) outbox.push(e);
      if (e.k === 'hit') { if (net && !net.host && e.who === 0) hit(e.v); continue; }
      if (net && !net.host && e.echo && e.who === 0) continue;
      if (net && !net.host) { if (e.k === 'camp' && e.who === 0) { p.grip = 100; } if (e.k === 'camp' && e.who !== 0) continue; if (e.k === 'win') { M.winner = e.who; M.over = true; } }
      BS.on(e, M); if (window.Music && M.chimps[M.leader].p.pos[1] > 385) Music.mood('final');
      const who = e.who >= 0 ? M.chimps[e.who] : null, mine = e.who === 0, at = who ? who.p.pos : null, close = at ? Math.max(0, 1 - Math.hypot(at[0] - p.pos[0], at[1] - p.pos[1], at[2] - p.pos[2]) / 45) : 0;
      if (e.k === 'go') { sound('go'); message('GO! FIRST TO THE BANANA', 2.5); }
      else if (e.k === 'bonk') { if (mine) { sound('bonk'); shake = Math.max(shake, 0.6); message(e.by >= 0 ? M.chimps[e.by].name.toUpperCase() + ' GOT YOU!' : e.by === -2 ? 'HOT! HOT!' : 'ROCK!', 1.4); } else if (e.by === 0) { sound('bonk'); shake = Math.max(shake, 0.3); feed('You pushed ' + who.name + ' off!'); } else if (close > 0.7 && Math.random() < 0.3) sound('bonk'); if (at && close > 0.2) burstAt(at, 8, 'spark', 4, 5, 0.4); }
      else if (e.k === 'push') { if (mine) { sound('push'); burstAt([p.pos[0] - Math.sin(yaw) * 2, p.pos[1] + 1, p.pos[2] - Math.cos(yaw) * 2], 14, 'white', 6, 2, 0.35); } }
      else if (e.k === 'rock') { if (Math.hypot(e.at[0] - p.pos[0], e.at[1] - p.pos[1], e.at[2] - p.pos[2]) < 30) sound('rock'); }
      else if (e.k === 'fell') { if (mine) { sound('fell'); message('YOU FELL ' + e.metres + ' m!', 2.5); shake = Math.max(shake, 0.7); } else if (e.metres > 120) feed(who.name + ' fell ' + e.metres + ' m'); }
      else if (e.k === 'wind') { if (p.pos[1] > Arena.ZONES[0] - 6 && p.pos[1] < Arena.ZONES[1]) { sound('wind'); message('GUST COMING!', 1.2); } }
      else if (e.k === 'vent') { if (Math.hypot(e.at[0] - p.pos[0], e.at[1] - p.pos[1], e.at[2] - p.pos[2]) < 24) { sound('vent'); burstAt(e.at, 18, 'spark', 4, 12, 0.5); } }
      else if (e.k === 'camp') { sound('camp'); message('CAMPFIRE: rested', 1.6); }
      else if (e.k === 'got') { if (mine) { sound('got'); message(Scramble.ITEMS[e.type].name + '!', 1.4); } }
      else if (e.k === 'use') { if (mine) sound(e.type === 'bat' ? 'push' : 'got'); }
      else if (e.k === 'horn') { const d = Math.hypot(e.at[0] - p.pos[0], e.at[1] - p.pos[1], e.at[2] - p.pos[2]); if (d < 60) { sound('horn'); shake = Math.max(shake, 0.6 * (1 - d / 60)); burstAt(e.at, 30, 'white', 13, 3, 0.45); } }
      else if (e.k === 'rocket') { if (e.by === 0) sound('rocket'); }
      else if (e.k === 'rope') { ropes.push({ from: e.from, to: e.to, t: 1.2 }); }
      else if (e.k === 'boom') { const d = Math.hypot(e.at[0] - p.pos[0], e.at[1] - p.pos[1], e.at[2] - p.pos[2]); if (d < 50) { sound('boom'); shake = Math.max(shake, 0.8 * (1 - d / 50)); burstAt(e.at, 40, 'spark', 14, 12, 0.6); burstAt(e.at, 20, 'dust', 9, 5, 0.8); } }
      else if (e.k === 'win') { if (who && who.p.pos[1] > Arena.TOP - 1) startScene(e.who); else finish(); }
    }
  }

  /* the host tells everyone how things stand, ten times a second (less often if it has to go the long way round) */
  function tell(dt) { if (!net || !net.host || !M) return; sendAt -= dt; if (sendAt > 0) return; sendAt = Party.allDirect ? 0.1 : 0.2; Party.send({ t: 'snap', s: Friends.snapshot(M), ev: outbox.splice(0) }); }
  let lastDt = 1 / 60, zone = 0;
  /* names over your friends, and a mark over whoever leads */
  const tags = [];
  function names(VP) {
    let n = 0;
    const put = (at, text, cls) => { const x = VP[0] * at[0] + VP[4] * at[1] + VP[8] * at[2] + VP[12], y = VP[1] * at[0] + VP[5] * at[1] + VP[9] * at[2] + VP[13], w = VP[3] * at[0] + VP[7] * at[1] + VP[11] * at[2] + VP[15]; if (w <= 1 || Math.abs(x / w) > 1 || Math.abs(y / w) > 1) return; let el = tags[n]; if (!el) { el = tags[n] = document.createElement('div'); document.body.appendChild(el); } n++; if (el.textContent !== text) el.textContent = text; el.className = 'tag ' + cls; el.style.display = 'block'; el.style.left = (x / w * 0.5 + 0.5) * innerWidth + 'px'; el.style.top = (0.5 - y / w * 0.5) * innerHeight + 'px'; };
    if (M && VP && playing && !scene && !paused) for (const c of M.chimps) {
      if (!c.i) continue; const friend = c.remote || net && !net.host && (c.i === net.j || Object.values(net.ids).includes(c.i)) || c.look, lead = M.t > 5 && c.i === M.leader;
      if (!friend && !lead) continue;
      put([c.p.pos[0], c.p.pos[1] + 2.5, c.p.pos[2]], (lead ? '\u2605 ' : '') + c.name, friend ? 'friend' : 'lead');
    }
    for (let i = n; i < tags.length; i++) tags[i].style.display = 'none';
  }
  function draw(dt, eye, VP) {
    names(VP);
    if (!M || meG !== G) return;
    clockNow += dt; lastDt = dt;
    if (attract) { if (window.BS && BS.page === 'chimp') fitting(); else orbit(dt); }
    sights(eye);
    if (attract && window.BS && BS.page === 'chimp') dummy(dt);
    if (scene) { if (scene.over) return; drawScene(dt); return; }
    /* the nearest two dozen are drawn in full, the rest as their simple shape */
    const near = M.chimps.slice(1).map(c => [c, Math.hypot(c.p.pos[0] - eye[0], c.p.pos[1] - eye[1], c.p.pos[2] - eye[2])]).sort((a, b) => a[1] - b[1]);
    near.forEach(([c, d], n) => {
      if (d < 2.1) return;          /* one right against your eye would fill the whole picture */
      const p = c.p, wears = dress(c);
      if (n < (LITE() ? 10 : 24) && d < 42) {
        shown = shows[c.i]; eyes = 3; p.unclipped = true;
        const parts = monkeyParts(p, clockNow + c.i, dt); for (const [m, model] of parts) window.drawMesh(m, model); if (wears) hat(wears, parts);
      } else {
        const bob = p.grounded ? Math.abs(Math.sin(p.stride)) * 0.14 : 0;
        window.drawMesh(small, chain(trans(p.pos[0], p.pos[1] + bob, p.pos[2]), ry(p.face), rx(p.hurt > 0 ? p.hurt * 7 : p.climbing ? 0.1 : p.grounded ? -0.14 : -0.45)));
      }
    });
    shown = mine; eyes = view; paint();
    loot(eye);
    weather(eye);
    /* a long way down: streaks past your eyes and the air roaring */
    if (playing && !paused) { const q = G.p, fast = !q.grounded && !q.zip && !(M.chimps[0].balloon > 0) ? Math.max(0, Math.min(1, (-q.vel[1] - 22) / 22)) : 0; if (fast > 0) { rush = Math.max(rush, fast * 0.6); if (clockNow - whooshAt > 0.22) { whooshAt = clockNow; noise(0.34, 500 + fast * 900, 0.05 + fast * 0.09); } } ambience(q.pos[1]); }
    const W = G.L.route, me = M.chimps[0];
    /* falling rocks, each with a red ring where it will land */
    for (const b of M.rocks) { window.drawMesh(rock, chain(trans(b.x, b.y, b.z), ry(b.x), rx(b.t * 6))); if (b.y > b.ground) { const k = 1.5 + Math.sin(clockNow * 14) * 0.2; window.drawMesh(mark, chain(trans(b.x, b.ground + 0.1, b.z), scale(k, 1, k))); } }
    /* the banana on the tip, under a pillar of light you can see from the bottom */
    const at = [0, Arena.TOP + 1.3 + Math.sin(clockNow * 3) * 0.2, 0];
    const dressing = attract && window.BS && BS.page === 'chimp';
    if (!dressing) window.drawMesh(banana, chain(trans(...at), ry(clockNow * 2), scale(2.6, 2.6, 2.6)));
    /* a bobbing marker over your next ledge */
    const to = me.at < 0 ? G.L.starts[me.way] : W[me.at].next, next = to >= 0 ? W[to] : null;
    if (playing && next && next.kind !== 'summit') window.drawMesh(gem, chain(trans(next.x, next.y + 2.6 + Math.sin(clockNow * 4) * 0.25, next.z), ry(clockNow * 3), scale(0.55, 0.8, 0.55)));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.17);
    const off = Math.hypot(eye[0], eye[2]), wide = Math.min(1.8, 0.25 + off * 0.014);
    if (!dressing) window.drawMesh(beam, chain(trans(0, Arena.TOP, 0), scale(wide, 90, wide)));
    gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true);
    if (playing) hud(next);
  }
  /* hats: built to sit on a chimp's head, in the head's own space */
  const HAT = [null,
    part(s => { s.blob([0, 0.27, -0.02], [0.3, 0.17, 0.31], [0.22, 0.42, 0.2], 0, 12, 7); s.blob([0, 0.24, -0.33], [0.2, 0.035, 0.17], [0.16, 0.32, 0.15], 0, 10, 5); s.blob([0, 0.45, -0.02], [0.05, 0.035, 0.05], [1, 0.82, 0.1], 0, 8, 5); }),
    part(s => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283; s.limb([Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(b) * 0.3, 0.2, Math.sin(b) * 0.3], 0.05, 0.05, [0.9, 0.14, 0.12], 0, 7); } s.limb([0.1, 0.2, 0.3], [0.26, 0.02, 0.48], 0.045, 0.02, [0.9, 0.14, 0.12], 0, 6); }),
    part(s => { s.limb([0, 0.28, 0], [0, 0.72, 0], 0.2, 0.02, [0.2, 0.55, 0.95], 0, 12); s.limb([0, 0.42, 0], [0, 0.5, 0], 0.15, 0.12, [1, 0.85, 0.15], 0, 12); s.blob([0, 0.74, 0], [0.08, 0.08, 0.08], [0.95, 0.3, 0.5], 0, 8, 6); }),
    part(s => { for (let i = 0; i < 6; i++) { const a = i * 1.047; s.blob([0.2 + Math.cos(a) * 0.1, 0.3, -0.06 + Math.sin(a) * 0.1], [0.085, 0.035, 0.085], [1, 0.55, 0.75], 0, 8, 5); } s.blob([0.2, 0.33, -0.06], [0.06, 0.05, 0.06], [1, 0.85, 0.15], 0, 8, 5); }),
    part(s => { s.blob([0, 0.28, 0], [0.31, 0.22, 0.31], [0.95, 0.5, 0.1], 0, 14, 8); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; s.blob([Math.cos(a) * 0.29, 0.2, Math.sin(a) * 0.29], [0.07, 0.07, 0.07], [0.98, 0.95, 0.85], 0, 6, 4); } s.blob([0, 0.52, 0], [0.09, 0.09, 0.09], [0.98, 0.95, 0.85], 0, 8, 6); }),
    part(s => { const P = [[-0.34, 0.34], [-0.2, 0.26], [0, 0.29], [0.2, 0.4], [0.3, 0.55]]; for (let i = 0; i < 4; i++) s.limb([P[i][0], P[i][1], 0], [P[i + 1][0], P[i + 1][1], 0], [0.05, 0.11, 0.11, 0.08][i], [0.11, 0.11, 0.08, 0.04][i], [1, 0.82, 0.08], 0, 8); s.box([0.31, 0.59, 0], [0.07, 0.08, 0.07], [0.35, 0.22, 0.05], 0); }),
    part(s => { s.blob([0, 0.26, 0], [0.29, 0.16, 0.29], [0.9, 0.16, 0.14], 0, 12, 7); s.limb([0, 0.38, 0], [0, 0.56, 0], 0.025, 0.025, [0.3, 0.3, 0.34], 0, 6); s.box([0, 0.58, 0], [0.52, 0.025, 0.1], [1, 0.85, 0.1], 0); s.box([0, 0.57, 0], [0.1, 0.025, 0.52], [0.2, 0.55, 0.95], 0); }),
    part(s => { s.blob([0, 0.24, 0], [0.33, 0.21, 0.33], [0.6, 0.62, 0.68], 0, 14, 8); for (const x of [-1, 1]) { s.limb([x * 0.28, 0.3, 0], [x * 0.5, 0.44, 0], 0.09, 0.065, [0.96, 0.92, 0.8], 0, 9); s.limb([x * 0.5, 0.44, 0], [x * 0.52, 0.66, -0.04], 0.065, 0.012, [0.96, 0.92, 0.8], 0, 9); } }),
    part(s => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283, x = Math.cos(a) * 0.27, z = Math.sin(a) * 0.27; s.limb([x, 0.3, z], [Math.cos(b) * 0.27, 0.3, Math.sin(b) * 0.27], 0.065, 0.065, [1, 0.8, 0.1], 0, 7); s.limb([x, 0.3, z], [x * 1.08, 0.52, z * 1.08], 0.06, 0.01, [1, 0.84, 0.2], 0, 6); s.blob([x * 1.09, 0.53, z * 1.09], [0.035, 0.035, 0.035], i % 2 ? [0.9, 0.1, 0.2] : [0.2, 0.6, 1], 0, 6, 4); } }),
    part(s => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = (i + 1) / 18 * 6.283; s.limb([Math.cos(a) * 0.3, 0.6, Math.sin(a) * 0.3], [Math.cos(b) * 0.3, 0.6, Math.sin(b) * 0.3], 0.038, 0.038, [1, 0.92, 0.35], 5, 6); } })];
  function hat(n, parts) { const head = parts.find(([m]) => m === MONKEY.head || m === MONKEY.bare || m === MONKEY.angry); if (head && HAT[n]) window.drawMesh(HAT[n], head[1]); }
  const paintMe = () => { if (!window.BS) return paint(); const c = BS.me(); paint(c.fur, c.tan, c.pants); };
  const wearMe = body => { if (!window.BS) return; const c = BS.me(); if (c.hat) hat(c.hat, body); paint(); };
  /* the fitting room: your chimp turning round on top of the world, while you choose what it wears */
  let model = null;
  function fitting() { const y = Arena.TOP, side = innerWidth > 760 ? 1.55 : 0, back = innerWidth > 760 ? 4.6 : 5.2; window.CAM = { eye: [-side, y + 1.9, -back], at: [-side, y + (innerWidth > 760 ? 1.15 : 0.55), 0] }; }
  function dummy(dt) {
    if (!model) { model = { p: Arena.newPlayer([0, 0, 0]), show: newShown() }; model.p.unclipped = true; }
    const p = model.p, c = BS.me(); p.pos = [0, Arena.TOP, 0]; p.face = Math.sin(clockNow * 0.6) * 1.1;
    paint(c.fur, c.tan, c.pants); shown = model.show; eyes = 3; const parts = monkeyParts(p, clockNow, dt); for (const [m, at] of parts) window.drawMesh(m, at); if (c.hat) hat(c.hat, parts); shown = mine; eyes = view; paint();
  }
  /* a game controller: right trigger or X pushes, Y uses what you carry, LB shows off, Start pauses. In menus the pad
     moves between the buttons and A presses one */
  function controller() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let g2 = null; for (const q of pads) if (q && q.connected) { g2 = q; break; } if (!g2 || !window.BS) return;
    const tap = (name, i) => { const now = !!(g2.buttons[i] && g2.buttons[i].pressed), was = padWas[name]; padWas[name] = now; return now && !was; };
    const rt = tap('rt', 7), x = tap('x', 2), y = tap('y', 3), lb = tap('lb', 4), a = tap('a', 0), up = tap('up', 12), dn = tap('down', 13), lf = tap('left', 14), rg = tap('right', 15);
    if (tap('start', 9)) { if (BS.page === 'pause') BS.resume(); else BS.pause(); }
    const menu = document.getElementById(document.getElementById('end').style.display === 'flex' ? 'end' : 'menu');
    if (BS.page || menu.id === 'end') {
      const all = [...menu.querySelectorAll('button, input')]; let i = all.indexOf(document.activeElement);
      if (up || lf) i = i <= 0 ? all.length - 1 : i - 1; if (dn || rg) i = (i + 1) % all.length;
      if ((up || lf || dn || rg) && all[i]) { all[i].focus(); all[i].scrollIntoView({ block: 'nearest' }); }
      if (a) { if (all[i]) all[i].click(); else if (all[0]) all[0].focus(); }
      return;
    }
    if (!playing || paused) return;
    if (rt || x) swing(); if (y) useItem(); if (lb) doEmote();
  }
  setInterval(controller, 33);
  function burstAt(pos, n, kind, spread, up, life) { const keep = G.p.pos, v = G.p.vel; G.p.pos = pos; G.p.vel = [0, 0, 0]; puff(n, kind, spread, up, life); G.p.pos = keep; G.p.vel = v; }
  /* the climb meter down the side: the four zones, and a dot for every chimp */
  const alt = $('alt').getContext('2d');
  function meter() {
    const W = 108, H = 860, y = v => H - 34 - Math.max(0, Math.min(1, v / Arena.TOP)) * (H - 70);
    alt.clearRect(0, 0, W, H);
    const edge = [0, ...Arena.ZONES, Arena.TOP], col = zones.map(z => z.meter);
    alt.fillStyle = '#1d1526'; alt.beginPath(); alt.roundRect(36, y(Arena.TOP) - 8, 36, y(0) - y(Arena.TOP) + 16, 18); alt.fill();
    for (let i = 0; i < 4; i++) { alt.fillStyle = col[i]; alt.fillRect(44, y(edge[i + 1]), 20, y(edge[i]) - y(edge[i + 1]) - 3); }
    for (const c of M.chimps) if (c.i) { alt.fillStyle = 'rgba(255,255,255,.55)'; alt.fillRect(46 + (c.i * 7) % 14, y(c.p.pos[1]) - 2, 4, 4); }
    const dot = (v, fill, r) => { alt.beginPath(); alt.arc(54, y(v), r, 0, 6.283); alt.fillStyle = fill; alt.fill(); alt.lineWidth = 5; alt.strokeStyle = '#1d1526'; alt.stroke(); };
    if (M.leader) dot(M.chimps[M.leader].p.pos[1], '#ff5a45', 14);
    dot(M.chimps[0].p.pos[1], '#ffd93b', 18);
    alt.font = '30px Lilita, sans-serif'; alt.textAlign = 'center'; alt.fillStyle = '#ffd93b'; alt.fillText('\u25B2', 54, 24); alt.fillStyle = '#fff'; alt.fillText(Arena.TOP + 'm', 54, H - 4);
  }
  /* your first couple of matches: one hint at a time, only when it matters, each shown once */
  let taught = {}, tipT = 0;
  function coach(me, next) {
    const el = $('tip'); tipT -= lastDt; if (tipT <= 0 && el.style.display !== 'none') el.style.display = 'none';
    if (!window.BS || BS.data.stats.matches >= 2 || M.t <= 0 || tipT > -1.2) return;
    const p = me.p, touch = document.body.classList.contains('touch'), say1 = (id, text) => { if (taught[id]) return false; taught[id] = 1; el.textContent = text; el.style.display = 'block'; tipT = 4.5; return true; };
    if (say1('go', touch ? 'Push the stick to run. Follow the yellow arrow and the gem.' : 'WASD to run, SHIFT to sprint. Follow the yellow arrow and the gem.')) return;
    if (next && next.kind !== 'wall' && next.y > p.pos[1] + 0.6 && me.at >= 0 && say1('jump', touch ? 'JUMP across to the next rock' : 'SPACE to jump to the next rock')) return;
    if (next && next.kind === 'wall' && Math.hypot(next.x - p.pos[0], next.z - p.pos[2]) < 12 && say1('climb', 'Tall rock: jump at it and keep holding forward to climb')) return;
    if (p.climbing && say1('grip', 'Climbing uses stamina (bottom left). Stand on a rock to get it back.')) return;
    if (me.item && say1('item', touch ? 'You found something: tap USE' : 'You found something: press E to use it')) return;
    if (me.cool <= 0 && M.chimps.some(o => o.i && Math.hypot(o.p.pos[0] - p.pos[0], o.p.pos[2] - p.pos[2]) < 3.4 && Math.abs(o.p.pos[1] - p.pos[1]) < 2) && me.at >= 3 && say1('push', touch ? 'Somebody close: PUSH them off!' : 'Somebody close: click or F to PUSH them off!')) return;
    if (p.pos[1] > Arena.ZONES[1] - 6 && me.shield <= 0 && say1('vent', 'Black rock: keep away from a vent when it smokes')) return;
  }
  function hud(next) {
    const me = M.chimps[0], lead = M.chimps[M.leader], p = me.p.pos, high = v => Math.max(0, Math.round(v));
    let place = 1; for (const c of M.chimps) if (c.i && c.p.pos[1] > p[1] + 0.5) place++;
    const who = high(p[1]) + ' m  \u00B7  ' + (place === 1 ? '1ST' : place === 2 ? '2ND' : place === 3 ? '3RD' : place + 'TH'); if ($('who').textContent !== who) $('who').textContent = who;
    $('who').style.color = place === 1 ? '#9dff7a' : '#fff3c4';
    const nums = (lead.i ? lead.name.toUpperCase() + ' leads at ' + high(lead.p.pos[1]) + ' m' : 'you are in the lead') + '  \u00B7  ' + clockText(Math.max(0, M.t)); if ($('nums').textContent !== nums) $('nums').textContent = nums;
    const ready = me.cool <= 0, pt = ready ? 'PUSH' : 'PUSH ' + Math.ceil(me.cool); if ($('push').textContent !== pt) { $('push').textContent = pt; $('push').classList.toggle('ready', ready); $('slotpush').classList.toggle('ready', ready); $('hit').textContent = ready ? 'PUSH' : Math.ceil(me.cool); }
    $('pushbar').style.width = (1 - Math.min(1, me.cool / Scramble.PUSH)) * 100 + '%';
    if (++dots % 4 === 0) meter();
    /* the arrow shows the way to the next ledge */
    const t = next || { x: 0, z: 0 }, dx = t.x - p[0], dz = t.z - p[2], d = Math.hypot(dx, dz), turn = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw));
    $('arrow').style.display = d < 2.5 ? 'none' : 'block'; $('arrow').style.transform = 'translateX(-50%) rotate(' + (-turn) + 'rad)'; $('far').textContent = d < 2.5 ? '' : me.at < 0 ? 'THE WAY UP' : next && next.kind === 'wall' ? 'CLIMB' : next && next.kind === 'gap' ? 'BIG JUMP' : 'NEXT';
    const it = me.item, label = it ? Scramble.ITEMS[it.type].name + (it.n > 1 ? ' x' + it.n : '') : 'NO ITEM';
    if ($('item').textContent !== label) { $('item').textContent = label; $('slotitem').classList.toggle('full', !!it); }
    /* shout when somebody else breaks into a new zone first, and when one is nearly there */
    if (M.t > 0 && lead.i) { const lz = zoneOf(lead.p.pos[1]); if (lz > news) { news = lz; if (lz > zoneOf(p[1])) feed(lead.name + ' reached ' + zones[lz].name.toLowerCase()); } if (news < 4 && lead.p.pos[1] > Arena.TOP - 35) { news = 4; message(lead.name.toUpperCase() + ' IS NEARLY AT THE BANANA!', 2.5); sound('count'); } }
    coach(me, next);
    const z = zoneOf(p[1]); if (z > zone && M.t > 0) { zone = z; message(zones[z].name, 2.5); }
    msgT -= lastDt; if (msgT <= 0 && $('msg').textContent) $('msg').textContent = '';
    feedT -= lastDt; if (feedT <= 0 && $('feed').firstChild) { $('feed').firstChild.remove(); feedT = 2; }
  }
  const lights = () => (meG === G ? lamps.concat(fires.map(([x, y, z, big = 1]) => [x, y + 1.4 * big, z, (11 + Math.sin(clockNow * 11 + x) * 0.8) * (big < 1 ? 0.6 : 1), 1.2 * big, 0.6 * big, 0.18 * big])).filter(q => Math.abs(q[1] - G.p.pos[1]) < 60 || scene) : []);
  return { start, step, draw, swing, useItem, hear, lostHost, spots, get online() { return !!net && !!M && (playing || !!scene); }, get M2() { return M; }, attract: show, paintMe, wearMe, pause: v => { paused = v; }, get paused() { return paused; }, get playing() { return playing && !scene; }, get inMenu() { return attract; }, lights, get M() { return M; }, get scene() { return attract || !!scene && !scene.over; }, film: i => startScene(i) };
})();
document.getElementById('hit').addEventListener('pointerdown', e => { e.preventDefault(); GAME.swing(); });
document.getElementById('use').addEventListener('pointerdown', e => { e.preventDefault(); GAME.useItem(); });
