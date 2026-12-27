/* the screen side of Banana Scramble: draws the hundred chimps with the movement game's own models, sound, and words */
window.GAME = (() => {
  const $ = id => document.getElementById(id);
  let M = null, meG = null, clockNow = 0, msgT = 0, feedT = 0, playing = false;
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

  /* ---------- the peak and the sights: built once for each mountain ---------- */
  const STONE = [0.55, 0.47, 0.36], STONE2 = [0.4, 0.35, 0.3], GOLD = [1, 0.78, 0.1], WOOD = [0.45, 0.27, 0.12], LEAF = [0.12, 0.46, 0.14], LEAF2 = [0.28, 0.62, 0.12];
  /* the rock changes colour as you go up: jungle, red stone, black stone, ice */
  const BANDS = [[0, [0.3, 0.36, 0.17]], [70, [0.46, 0.38, 0.26]], [160, [0.62, 0.36, 0.22]], [265, [0.27, 0.24, 0.29]], [370, [0.6, 0.72, 0.86]], [430, [0.93, 0.95, 1]]];
  const rockCol = y => { let i = 0; while (i < BANDS.length - 2 && y > BANDS[i + 1][0]) i++; const [y0, a] = BANDS[i], [y1, b] = BANDS[i + 1], k = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); return [0, 1, 2].map(n => a[n] + (b[n] - a[n]) * k); };
  const FLAGS = [[0.9, 0.16, 0.12], [1, 0.55, 0.05], [1, 0.85, 0.1], [0.15, 0.6, 0.95], [0.65, 0.2, 0.85]];
  let lamps = [], falls = [], fires = [];
  function scenery(L) {
    const t = new Shape(), R = Arena.rng(L.seed + 5), Y = (x, z) => Arena.height(L, x, z), TOP = Arena.TOP;
    lamps = []; falls = []; fires = [];
    const torch = (x, z, y, h) => { t.limb([x, y - 0.3, z], [x, y + h, z], 0.2, 0.15, WOOD, 0, 6); t.box([x, y + h + 0.12, z], [0.6, 0.22, 0.6], STONE2, 2); t.blob([x, y + h + 0.6, z], [0.27, 0.5, 0.27], [1, 0.5, 0.06], 5, 7, 5); t.blob([x, y + h + 0.5, z], [0.14, 0.3, 0.14], [1, 0.9, 0.35], 5, 6, 4); lamps.push([x, y + h + 0.8, z, 9, 1.1, 0.6, 0.2]); };
    /* the needle of rock: ring upon ring, jagged, never sticking out past what stops you */
    { const seg = 44, rings = [], step = 5;
      for (let y = -3, n = 0; ; y += step, n++) { const h = Math.min(y, TOP - 6); rings.push(Array.from({ length: seg }, (_, j) => { const a = (j + (n % 2) * 0.5) / seg * 6.283, q = Arena.rad(Math.max(0, h)) - 0.1 - R() * (h > 400 ? 0.8 : 2) - Math.max(0, Math.sin(a * 7 + h * 0.02)) * 0.7; return [Math.cos(a) * q, h + (R() - 0.5) * 1.6, Math.sin(a) * q]; })); if (h >= TOP - 6) break; }
      for (let n = 0; n < rings.length - 1; n++) for (let j = 0; j < seg; j++) { const a = rings[n][j], b = rings[n][(j + 1) % seg], c = rings[n + 1][j], d = rings[n + 1][(j + 1) % seg], col = rockCol(a[1]).map(v => v * (0.86 + R() * 0.28)), mid = [0, a[1], 0]; t.tri(a, b, d, col, 2, mid); t.tri(a, d, c, col.map(v => v * 0.93), 2, mid); }
      for (let i = 0; i < 520; i++) { const y = 2 + R() * R() * 300, a = R() * 6.283, q = Arena.rad(y) - 0.9, w = 0.9 + R() * 2.2; t.blob([Math.cos(a) * q, y, Math.sin(a) * q], [w, w * 0.5, w], R() < 0.5 ? LEAF : LEAF2, 3, 8, 5, 0.25, R); }
      for (let i = 0; i < 150; i++) { const y = 340 + R() * 108, a = R() * 6.283, q = Arena.rad(y) - 0.5; t.limb([Math.cos(a) * q, y, Math.sin(a) * q], [Math.cos(a) * q, y - 1.5 - R() * 3, Math.sin(a) * q], 0.4, 0.04, [0.8, 0.92, 1], 0, 5); } }
    /* a wooden strut under every ledge, and a flag on each wide one */
    L.route.forEach((w, i) => { if (w.kind === 'summit') return; const d = Math.hypot(w.x, w.z) || 1;
      if (w.kind !== 'wall') { const q = Arena.rad(Math.max(0, w.y - 7)) - 1.4, inx = w.x / d * q, inz = w.z / d * q; t.limb([w.x, w.y - 1.6, w.z], [inx, Math.max(0, w.y - 7), inz], 0.36, 0.28, WOOD, 0, 6); }
      if (w.kind === 'rest' || i === 0) { const x = w.x + w.x / d * (w.half - 0.6), z = w.z + w.z / d * (w.half - 0.6), col = FLAGS[Math.min(4, Math.floor(w.y / 92))]; t.limb([x, w.y - 0.3, z], [x, w.y + 6, z], 0.18, 0.12, WOOD, 0, 6); t.box([x + 1, w.y + 5, z], [1.9, 1.5, 0.12], col, 0); t.blob([x, w.y + 6.2, z], [0.28, 0.28, 0.28], GOLD, 0, 7, 5); torch(w.x - w.x / d * (w.half - 0.7), w.z - w.z / d * (w.half - 0.7), w.y, 1.6); } });
    /* the shrine at the very tip: gold underfoot, four pillars and two great golden bananas crossed overhead */
    for (let k = 0; k < 2; k++) { const q = 5.4 - k * 2.6; for (let i = 0; i < 20 - k * 8; i++) { const a = i / (20 - k * 8) * 6.283; t.box([Math.cos(a) * q, TOP + 0.02 + k * 0.02, Math.sin(a) * q], [1.2, 0.12, 1.2], (i + k) % 2 ? STONE : GOLD, 2); } }
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const x = sx * 8.1, z = sz * 8.1; t.box([x, TOP + 3, z], [1.1, 6, 1.1], STONE, 2); t.box([x, TOP + 6.2, z], [1.7, 0.45, 1.7], STONE2, 2); t.blob([x, TOP + 6.9, z], [0.55, 0.55, 0.55], GOLD, 0, 9, 6); torch(sx * 6.6, sz * 8.1, TOP, 2.6); }
    for (const [sx, sz] of [[1, 1], [1, -1]]) { const P = [[-8.1, 6.2], [-6, 10.5], [-3, 13], [0, 13.8], [3, 13], [6, 10.5], [8.1, 6.2]]; for (let i = 0; i < 6; i++) { const at = n => [sx * P[n][0] * 1, TOP + P[n][1], sz * P[n][0]], w = n => 0.95 - Math.abs(n - 3) * 0.16; t.limb(at(i), at(i + 1), w(i), w(i + 1), GOLD, 0, 9); } }
    /* great stone heads round the foot */
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.9, x = Math.cos(a) * 150, z = Math.sin(a) * 150, y = Y(x, z) - 1; t.blob([x, y + 8, z], [6, 9, 6], STONE, 2, 12, 9); t.blob([x * 0.962, y + 12, z * 0.962], [5.6, 1.6, 4], STONE2, 2, 10, 6); for (const e of [-1, 1]) t.blob([x * 0.954 - Math.sin(a) * e * 2.2, y + 10.4, z * 0.954 + Math.cos(a) * e * 2.2], [0.9, 0.7, 0.9], [0.2, 0.95, 0.85], 5, 8, 5); t.limb([x * 0.95, y + 10, z * 0.95], [x * 0.93, y + 5.6, z * 0.93], 0.9, 1.7, STONE, 2, 8); t.blob([x, y + 17, z], [3.4, 1.6, 3.4], LEAF, 3, 9, 5); lamps.push([x * 0.93, y + 10, z * 0.93, 12, 0.1, 0.6, 0.55]); }
    /* giant mushrooms and boulders heaped with moss */
    for (let i = 0; i < 60; i++) { const a = R() * 6.283, q = 108 + R() * 140, x = Math.cos(a) * q, z = Math.sin(a) * q, y = Y(x, z); if (i % 2) { const h = 2 + R() * 4, w = 1.4 + R() * 2.2, col = [[0.9, 0.14, 0.1], [1, 0.5, 0.1], [0.6, 0.25, 0.85]][i % 3]; t.limb([x, y - 0.3, z], [x, y + h, z], w * 0.3, w * 0.2, [0.95, 0.9, 0.78], 0, 8); t.blob([x, y + h + 0.3, z], [w, w * 0.55, w], col, 0, 12, 7); for (let k = 0; k < 6; k++) { const b = k * 1.05; t.blob([x + Math.cos(b) * w * 0.6, y + h + 0.3 + w * 0.42, z + Math.sin(b) * w * 0.6], [w * 0.13, w * 0.06, w * 0.13], [1, 0.97, 0.9], 0, 7, 4); } } else { const w = 1.6 + R() * 3; t.blob([x, y + w * 0.3, z], [w, w * 0.75, w * 0.9], STONE2, 2, 9, 6, 0.22, R); t.blob([x, y + w * 0.85, z], [w * 0.75, w * 0.3, w * 0.7], LEAF2, 3, 9, 5, 0.2, R); } }
    /* campfires */
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.2, q = [78, 112][i % 2], x = Math.cos(a) * q, z = Math.sin(a) * q, y = Y(x, z); for (let k = 0; k < 7; k++) { const b = k * 0.9; t.blob([x + Math.cos(b), y + 0.2, z + Math.sin(b)], [0.32, 0.26, 0.32], STONE2, 2, 6, 4); } for (let k = 0; k < 3; k++) t.limb([x + Math.cos(k * 2.1) * 0.8, y + 0.2, z + Math.sin(k * 2.1) * 0.8], [x, y + 0.9, z], 0.14, 0.1, WOOD, 0, 6); fires.push([x, y, z]); }
    /* four falls pouring down the face */
    for (let i = 0; i < 4; i++) falls.push({ a: i * 1.571 + 0.4, from: 150 + i * 62 });
    if (window.SCENERY) window.SCENERY.forEach(drop); window.SCENERY = tiles(t);
  }
  const water = part(s => s.quad([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5], [0.35, 0.72, 1], 4)), foam = part(s => s.blob([0, 0, 0], [0.5, 0.2, 0.5], [0.94, 0.98, 1], 4, 7, 4));
  const flame = part(s => s.blob([0, 0, 0], [0.34, 0.62, 0.34], [1, 0.55, 0.08], 5, 7, 5)), puffy = part(s => s.box([0, 0, 0], [1.7, 1.5, 1.7], [0.97, 0.98, 1], 4));
  const bird = part(s => { s.blob([0, 0, 0], [0.3, 0.26, 0.8], [0.9, 0.25, 0.12], 4, 7, 4); s.tri([0, 0, -1.1], [-0.16, 0, -0.7], [0.16, 0, -0.7], [1, 0.8, 0.1], 4, [0, -1, -0.8]); }), wing = part(s => { s.quad([0, 0, -0.45], [2, 0, 0], [1.9, 0, 0.3], [0, 0, 0.45], [0.95, 0.5, 0.1], 4); });
  function sights(eye) {
    const L = G.L, high = (x, y, z) => Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
    for (const f of falls) { const cx = Math.cos(f.a), cz = Math.sin(f.a);
      if (!f.points) { f.points = []; for (let y = f.from; y >= 0; y -= 6) { const w = Math.sin(y * 0.05) * 2, q = Arena.rad(y) + 0.25; f.points.push([cx * q - cz * w, y, cz * q + cx * w]); } }          /* one unbroken ribbon down the rock */
      for (let n = 0; n < f.points.length - 1; n++) { const a = f.points[n], b = f.points[n + 1]; if (high(a[0], a[1], a[2]) > 230) continue; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat = Math.hypot(dx, dz) || 0.001, len = Math.hypot(flat, dy), turn = ry(Math.atan2(dx, dz)), tip = rx(Math.atan2(-dy, flat));
        window.drawMesh(water, chain(trans((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), turn, tip, scale(2.6 + Math.sin(n * 0.7) * 0.4, 1, len + 0.3)));
        if (high(a[0], a[1], a[2]) < 100) { const k = (clockNow * 2.2 + n * 0.37) % 1, side = Math.sin(n * 7); window.drawMesh(foam, chain(trans(a[0] + dx * k - dz / flat * side + cx * 0.2, a[1] + dy * k, a[2] + dz * k + dx / flat * side + cz * 0.2), turn, tip, scale(0.5, 0.35, 1.7))); } } }
    for (const [x, y, z] of fires) if (high(x, y, z) < 200) for (let i = 0; i < 4; i++) { const k = (clockNow * 1.6 + i / 4) % 1; window.drawMesh(flame, chain(trans(x + Math.sin(i * 9 + clockNow * 5) * 0.25, y + 0.6 + k * 1.5, z + Math.cos(i * 7) * 0.25), scale(1.5 - k, 1.5 - k, 1.5 - k))); }
    for (let i = 0; i < 14; i++) { const a = clockNow * (0.09 + (i % 3) * 0.02) + i * 0.7, y = 40 + i * 33, q = Arena.rad(Math.min(y, Arena.TOP)) + 24 + (i * 23) % 40, x = Math.cos(a) * q, z = Math.sin(a) * q, flap = Math.sin(clockNow * 7 + i) * 0.6, body = chain(trans(x, y, z), ry(-a + 3.1416), scale(1.5, 1.5, 1.5));
      window.drawMesh(bird, body); for (const e of [-1, 1]) window.drawMesh(wing, chain(body, rz(e * flap), scale(e, 1, 1))); }
    /* two belts of cloud: you climb up through them and look down on them */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.13);
    for (const [height, ring, many] of [[130, 112, 22], [325, 82, 18]]) for (let i = 0; i < many; i++) { const a = i / many * 6.283 + clockNow * 0.008, q = ring + Math.sin(i * 5) * 30, x = Math.cos(a) * q, z = Math.sin(a) * q, y = height + Math.sin(i * 3) * 9; if (high(x, y, z) < 30) continue;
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
    const one = (c, p, at) => { const col = colours(c.i); paint(col[0][0], col[0][1], col[1]); shown = shows[c.i]; eyes = 3; const parts = monkeyParts(p, at, dt); for (const [m, model] of parts) window.drawMesh(m, model); return parts; };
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
    else if (k === 'go') { beep(660, 660, 0.14, 'square', 0.12); setTimeout(() => beep(990, 990, 0.3, 'square', 0.12), 140); } else if (k === 'count') beep(440, 440, 0.12, 'square', 0.09); }
  function feed(text) { const d = document.createElement('div'); d.textContent = text; $('feed').appendChild(d); while ($('feed').children.length > 4) $('feed').firstChild.remove(); feedT = 4; }
  function message(text, secs) { $('msg').textContent = text; msgT = secs || 2; }

  function start() {
    wake(); meG = null; newMap(1 + (Math.random() * 1e6 | 0), 'jungle'); M = Scramble.create(G.L, G.p, G.L.seed); meG = G; scenery(G.L);
    shows.length = 0; for (let i = 0; i < Scramble.COUNT; i++) shows.push(newShown());
    playing = true; scene = null; window.CAM = null; $('start').style.display = 'none'; $('end').style.display = 'none'; document.body.classList.add('playing'); document.body.classList.remove('scene'); $('feed').textContent = '';
    yaw = G.p.face; pitch = 0.06; message('RACE TO THE TOP', 3);
    if (!('ontouchstart' in window) && canvas.requestPointerLock) { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); }
  }
  function swing() { if (!M || !playing || scene) return; const c = M.chimps[0]; if (M.t > 0 && c.cool > 0) { message('PUSH READY IN ' + Math.ceil(c.cool), 0.9); return; } Scramble.push(M, c, -Math.sin(yaw), -Math.cos(yaw)); }
  addEventListener('keydown', e => { if ((e.code === 'KeyF' || e.code === 'KeyE') && !e.repeat) swing(); });
  canvas.addEventListener('pointerdown', e => { if (e.button === 0 && e.pointerType !== 'touch') swing(); });

  const clockText = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function finish() {
    playing = false; if (scene) scene.done = true; else { scene = { over: true }; window.CAM = null; } if (document.pointerLockElement) document.exitPointerLock();
    const w = M.winner >= 0 ? M.chimps[M.winner] : null;
    $('endtitle').textContent = !w ? 'NOBODY WINS' : w.i === 0 ? 'YOU WIN!' : w.name.toUpperCase() + ' WINS';
    $('endtext').textContent = (M.t < Scramble.LIMIT ? 'The banana was eaten after ' + clockText(M.t) + '.' : 'Time is up: highest chimp wins.') + ' Your best climb: ' + Math.round(M.chimps[0].high) + ' m of ' + Arena.TOP + '.';
    $('end').style.display = 'flex'; document.body.classList.remove('playing'); document.body.classList.remove('scene'); $('msg').textContent = '';
  }
  function step(dt) {
    if (!M || meG !== G) return;
    const me = M.chimps[0], p = me.p;
    if (scene) { p.vel[0] = p.vel[1] = p.vel[2] = 0; p.pos[0] = 7; p.pos[1] = Arena.TOP; p.pos[2] = 7; G.events.length = 0; if (!scene.over) film(dt); return; }
    if (M.t < 0) { p.vel[0] = p.vel[2] = 0; if (me.start) { p.pos[0] = me.start[0]; p.pos[2] = me.start[2]; } else me.start = p.pos.slice(); }
    const was = Math.ceil(-M.t); Scramble.step(M, dt); if (M.t < 0 && Math.ceil(-M.t) !== was && was <= 4) { sound('count'); message(String(Math.ceil(-M.t)), 1); }
    for (const e of M.events.splice(0)) {
      const who = e.who >= 0 ? M.chimps[e.who] : null, mine = e.who === 0, at = who ? who.p.pos : null, close = at ? Math.max(0, 1 - Math.hypot(at[0] - p.pos[0], at[1] - p.pos[1], at[2] - p.pos[2]) / 45) : 0;
      if (e.k === 'go') { sound('go'); message('GO! FIRST TO THE BANANA', 2.5); }
      else if (e.k === 'bonk') { if (mine) { sound('bonk'); shake = Math.max(shake, 0.6); message(e.by >= 0 ? M.chimps[e.by].name.toUpperCase() + ' PUSHED YOU!' : 'ROCK!', 1.4); } else if (e.by === 0) { sound('bonk'); shake = Math.max(shake, 0.3); feed('You pushed ' + who.name + ' off!'); } else if (close > 0.7 && Math.random() < 0.3) sound('bonk'); if (at && close > 0.2) burstAt(at, 8, 'spark', 4, 5, 0.4); }
      else if (e.k === 'push') { if (mine) { sound('push'); burstAt([p.pos[0] - Math.sin(yaw) * 2, p.pos[1] + 1, p.pos[2] - Math.cos(yaw) * 2], 14, 'white', 6, 2, 0.35); } }
      else if (e.k === 'rock') { if (Math.hypot(e.at[0] - p.pos[0], e.at[1] - p.pos[1], e.at[2] - p.pos[2]) < 30) sound('rock'); }
      else if (e.k === 'fell') { if (mine) { sound('fell'); message('YOU FELL ' + e.metres + ' m!', 2.5); shake = Math.max(shake, 0.7); } else if (e.metres > 120) feed(who.name + ' fell ' + e.metres + ' m'); }
      else if (e.k === 'win') { if (who && who.p.pos[1] > Arena.TOP - 1) startScene(e.who); else finish(); }
    }
  }

  let lastDt = 1 / 60;
  function draw(dt, eye) {
    if (!M || meG !== G) return;
    clockNow += dt; lastDt = dt;
    sights(eye);
    if (scene) { if (scene.over) return; drawScene(dt); return; }
    /* the nearest two dozen are drawn in full, the rest as their simple shape */
    const near = M.chimps.slice(1).map(c => [c, Math.hypot(c.p.pos[0] - eye[0], c.p.pos[1] - eye[1], c.p.pos[2] - eye[2])]).sort((a, b) => a[1] - b[1]);
    near.forEach(([c, d], n) => {
      const col = colours(c.i), p = c.p;
      paint(col[0][0], col[0][1], col[1]);
      if (n < (LITE() ? 10 : 24) && d < 42) {
        shown = shows[c.i]; eyes = 3; p.unclipped = true;
        for (const [m, model] of monkeyParts(p, clockNow + c.i, dt)) window.drawMesh(m, model);
      } else {
        const bob = p.grounded ? Math.abs(Math.sin(p.stride)) * 0.14 : 0;
        window.drawMesh(small, chain(trans(p.pos[0], p.pos[1] + bob, p.pos[2]), ry(p.face), rx(p.hurt > 0 ? p.hurt * 7 : p.climbing ? 0.1 : p.grounded ? -0.14 : -0.45)));
      }
    });
    shown = mine; eyes = view; paint();
    const W = G.L.route, me = M.chimps[0];
    /* falling rocks, each with a red ring where it will land */
    for (const b of M.rocks) { window.drawMesh(rock, chain(trans(b.x, b.y, b.z), ry(b.x), rx(b.t * 6))); if (b.y > b.ground) { const k = 1.5 + Math.sin(clockNow * 14) * 0.2; window.drawMesh(mark, chain(trans(b.x, b.ground + 0.1, b.z), scale(k, 1, k))); } }
    /* the banana on the tip, under a pillar of light you can see from the bottom */
    const at = [0, Arena.TOP + 1.3 + Math.sin(clockNow * 3) * 0.2, 0];
    window.drawMesh(banana, chain(trans(...at), ry(clockNow * 2), scale(2.6, 2.6, 2.6)));
    /* a bobbing marker over your next ledge */
    const next = me.at + 1 < W.length ? W[me.at + 1] : null;
    if (next && next.kind !== 'summit') window.drawMesh(gem, chain(trans(next.x, next.y + 2.6 + Math.sin(clockNow * 4) * 0.25, next.z), ry(clockNow * 3), scale(0.55, 0.8, 0.55)));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.17);
    const off = Math.hypot(eye[0], eye[2]), wide = Math.min(1.8, 0.25 + off * 0.014);
    window.drawMesh(beam, chain(trans(0, Arena.TOP, 0), scale(wide, 90, wide)));
    gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true);
    hud(next);
  }
  function burstAt(pos, n, kind, spread, up, life) { const keep = G.p.pos, v = G.p.vel; G.p.pos = pos; G.p.vel = [0, 0, 0]; puff(n, kind, spread, up, life); G.p.pos = keep; G.p.vel = v; }
  function hud(next) {
    const me = M.chimps[0], lead = M.chimps[M.leader], p = me.p.pos, high = v => Math.max(0, Math.round(v));
    let place = 1; for (const c of M.chimps) if (c.i && c.p.pos[1] > p[1] + 0.5) place++;
    const who = high(p[1]) + ' m OF ' + Arena.TOP + '  ·  PLACE ' + place; if ($('who').textContent !== who) $('who').textContent = who;
    $('who').style.color = place === 1 ? '#7dff6a' : '#ffe14a';
    $('mine').style.width = Math.min(100, high(p[1]) / Arena.TOP * 100) + '%'; $('best').style.width = Math.min(100, high(lead.p.pos[1]) / Arena.TOP * 100) + '%';
    const nums = (lead.i ? 'LEADER ' + lead.name.toUpperCase() + ' ' + high(lead.p.pos[1]) + ' m' : 'YOU ARE IN THE LEAD') + '  ·  ' + clockText(Math.max(0, M.t)); if ($('nums').textContent !== nums) $('nums').textContent = nums;
    const ready = me.cool <= 0, pt = ready ? 'PUSH READY' : 'PUSH ' + Math.ceil(me.cool); if ($('push').textContent !== pt) { $('push').textContent = pt; $('push').className = 'hud' + (ready ? ' ready' : ''); $('hit').textContent = ready ? 'PUSH' : Math.ceil(me.cool); }
    $('pushbar').style.width = (1 - Math.min(1, me.cool / Scramble.PUSH)) * 100 + '%';
    /* the arrow shows the way to the next ledge */
    const t = next || { x: 0, z: 0 }, dx = t.x - p[0], dz = t.z - p[2], d = Math.hypot(dx, dz), turn = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw));
    $('arrow').style.display = d < 2.5 ? 'none' : 'block'; $('arrow').style.transform = 'translateX(-50%) rotate(' + (-turn) + 'rad)'; $('far').textContent = d < 2.5 ? '' : me.at < 0 ? 'THE WAY UP' : next && next.kind === 'wall' ? 'CLIMB' : next && next.kind === 'gap' ? 'BIG JUMP' : 'NEXT';
    msgT -= lastDt; if (msgT <= 0 && $('msg').textContent) $('msg').textContent = '';
    feedT -= lastDt; if (feedT <= 0 && $('feed').firstChild) { $('feed').firstChild.remove(); feedT = 2; }
  }
  const lights = () => (meG === G ? lamps.concat(fires.map(([x, y, z]) => [x, y + 1.4, z, 11 + Math.sin(clockNow * 11 + x) * 0.8, 1.2, 0.6, 0.18])).filter(q => Math.abs(q[1] - G.p.pos[1]) < 60 || scene) : []);
  return { start, step, draw, swing, lights, get M() { return M; }, get scene() { return !!scene && !scene.over; }, film: i => startScene(i) };
})();
document.getElementById('play').addEventListener('click', () => GAME.start());
document.getElementById('again').addEventListener('click', () => GAME.start());
document.getElementById('hit').addEventListener('pointerdown', e => { e.preventDefault(); GAME.swing(); });
