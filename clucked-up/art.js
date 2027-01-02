/* CLUCKED UP! - everything built in code: the island, sky bits, effects, and stand-in models
   used only when a Tripo model in models/ is missing. */
(function () {
'use strict';
const { M, Builder, MAT, hex } = window.Shapes;
const B = window.Brawl;
const C = {
  grass: hex(0x8fd14a), grass2: hex(0x79c23c), dirt: hex(0xe0a55c), dirt2: hex(0xd0934c), rock: hex(0x8d86b8), rock2: hex(0x756e9e),
  wood: hex(0xc9853f), wood2: hex(0xe0a052), wood3: hex(0xa8662c), red: hex(0xd8403a), white: hex(0xfff6ee), roof: hex(0x7d7aa8),
  hay: hex(0xffcc33), hay2: hex(0xf0b21f), stone: hex(0x9d9cb4), leaf: hex(0x57b83a), leaf2: hex(0x6fcd46), black: hex(0x1d1a24),
};
const rnd = B.makeRng(77);
const hex2 = c => c[0] === '#' ? hex(parseInt(c.slice(1), 16)) : hex(c.match(/\d+/g).slice(0, 3).reduce((n, v) => n * 256 + +v, 0));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (x, z) => Math.sin(x * .9 + Math.sin(z * .7) * 2) * Math.cos(z * .8 + Math.sin(x * .6) * 2);

const SPAN = 58;   // the ground picture covers -29..29
/* the flat top of the island, ready for the painted picture */
function groundTop() {
  const out = [];
  const add = (cx, cz, r, rings, segs, y) => {
    const pt = (i, j) => { const q = r * i / rings, a = j / segs * Math.PI * 2, x = cx + Math.sin(a) * q, z = cz + Math.cos(a) * q; return [x, y, z, 0, 1, 0, x / SPAN + .5, z / SPAN + .5]; };
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
      const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      for (const k of i ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) out.push(...q[k]);
    }
  };
  add(0, 0, B.R + .55, 14, 180, 0);
  B.LOBES.forEach(([x, z, r], i) => add(x, z, r, 3, 56, -.012 - i * .002));
  return new Float32Array(out);
}

/* every map has its own paint box */
const THEMES = {
  farm: { base: '#7fc23a', patch: ['rgba(160,222,72,.45)', 'rgba(104,170,40,.40)', 'rgba(188,226,84,.28)'], yard: '#d59b5c', rim: '#b09c40',
    speck: ['rgba(240,188,110,.5)', 'rgba(190,122,62,.28)', 'rgba(228,150,72,.32)'], isle: '#86c63f', isleRim: '#b7a93f', stone: ['#8c7f86', '#b7b0bd', 'rgba(214,208,220,.75)'],
    blade: ['rgba(70,132,28,.55)', 'rgba(196,236,92,.7)'], flower: ['#fffaf0', '#ffd0e4'], rock: '#8d86b8', rock2: '#756e9e', lip: '#8fd14a', lip2: '#79c23c', tuft: '#57b83a', tuft2: '#6fcd46',
    wood: '#c9853f', wood2: '#e0a052', wood3: '#a8662c' },
  desert: { base: '#e8b868', patch: ['rgba(250,214,140,.5)', 'rgba(206,146,78,.34)', 'rgba(244,196,110,.4)'], yard: '#d68f52', rim: '#c07c46',
    speck: ['rgba(246,204,140,.5)', 'rgba(164,96,52,.3)', 'rgba(214,126,64,.35)'], isle: '#e7b96c', isleRim: '#c4884a', stone: ['#9a6450', '#c68a6a', 'rgba(232,180,148,.7)'],
    blade: ['rgba(146,112,40,.5)', 'rgba(240,214,120,.65)'], flower: ['#ff8fb0', '#fff0c0'], rock: '#c97a52', rock2: '#a85a40', lip: '#eab65e', lip2: '#dc9f4e', tuft: '#a9a23c', tuft2: '#c9b84a',
    wood: '#b87236', wood2: '#d08a46', wood3: '#8e5428' },
  snow: { base: '#e6eefb', patch: ['rgba(255,255,255,.65)', 'rgba(184,204,236,.35)', 'rgba(214,230,252,.5)'], yard: '#d3dff4', rim: '#b6c8e8',
    speck: ['rgba(255,255,255,.7)', 'rgba(168,190,226,.3)', 'rgba(202,220,248,.45)'], isle: '#f4f8ff', isleRim: '#bccce8', stone: ['#7d8bae', '#a7b5d4', 'rgba(214,224,244,.75)'],
    blade: ['rgba(126,152,196,.45)', 'rgba(255,255,255,.9)'], flower: ['#ffffff', '#cfe6ff'], rock: '#7f8fb8', rock2: '#5f6e98', lip: '#f6faff', lip2: '#dfe9fb', tuft: '#4f9a7c', tuft2: '#72b89a',
    wood: '#a87248', wood2: '#c28a58', wood3: '#855434' },
  volcano: { base: '#574651', patch: ['rgba(110,86,96,.45)', 'rgba(40,28,38,.42)', 'rgba(132,96,88,.3)'], yard: '#7b5a58', rim: '#3a2630',
    speck: ['rgba(176,126,104,.4)', 'rgba(36,24,32,.4)', 'rgba(226,112,48,.22)'], isle: '#66525c', isleRim: '#382833', stone: ['#2e2430', '#6b5a66', 'rgba(140,122,134,.7)'],
    blade: ['rgba(30,20,28,.6)', 'rgba(255,150,60,.65)'], flower: ['#ff9a3c', '#ffd04a'], rock: '#4c3a48', rock2: '#33252f', lip: '#6b5661', lip2: '#57454f', tuft: '#b85a2c', tuft2: '#e08a34',
    wood: '#8a5636', wood2: '#a56a40', wood3: '#653c28' },
};
/* a hand-painted look: soft ground, worn tracks, flat stones (and a frozen pond on the peak) */
function paintGround(id) {
  const T = THEMES[id] || THEMES.farm;
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), R = B.makeRng(12), u = S / SPAN;
  const P = (x, z) => [(x / SPAN + .5) * S, (z / SPAN + .5) * S];
  const blob = (x, z, rx, rz, fill, wobble, edge, ew) => {
    const n = 14, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 1 + (R() - .5) * (wobble === undefined ? .45 : wobble); pts.push(P(x + Math.sin(a) * rx * k, z + Math.cos(a) * rz * k)); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    g.beginPath(); g.moveTo(...mid(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) g.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]));
    g.closePath();
    if (edge) { g.strokeStyle = edge; g.lineWidth = ew * u; g.lineJoin = 'round'; g.stroke(); }
    g.fillStyle = fill; g.fill();
  };
  g.fillStyle = T.base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1100; i++) blob(R() * SPAN - SPAN / 2, R() * SPAN - SPAN / 2, .5 + R() * 1.6, .4 + R() * 1.2, T.patch[i % 3]);
  blob(0, -.3, 15, 14.4, T.yard, .24, T.rim, .5);
  for (const a of B.DOCKS) for (let d = 13; d <= B.R + .6; d += 1) blob(Math.sin(a) * d, Math.cos(a) * d, 1.6, 1.6, T.yard, .35);
  for (let i = 0; i < 420; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 13.6; blob(Math.sin(a) * r, Math.cos(a) * r, .4 + R() * 1.1, .3 + R() * .8, T.speck[i % 3]); }
  for (const [x, z, r] of [[-10, -9.4, 2.6], [10.4, -9, 2.4], [-11.4, 4.6, 2.3], [11, 5.6, 2.7], [-2.8, 12, 2], [5.6, 12.6, 1.7], [-5.8, -11.8, 1.8], [12.8, -2.6, 1.7], [4.6, -4.4, 1.5], [-5.2, 3.2, 1.6]]) {
    blob(x, z, r, r * .75, T.isle, .55, T.isleRim, .16);
    for (let i = 0; i < 8; i++) blob(x + (R() - .5) * r, z + (R() - .5) * r * .7, .25 + R() * .5, .2 + R() * .35, T.patch[i % 3]);
  }
  blob(0, -1, 3.5, 3.3, T.isle, .28, T.isleRim, .22);
  if (id === 'snow') {   // the slippery pond
    const ice = B.MAPS.snow.ice;
    blob(0, 0, ice + .25, ice + .25, '#8fc4ee', .08, '#ffffff', .6);
    for (let i = 0; i < 90; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * (ice - 1); blob(Math.sin(a) * r, Math.cos(a) * r, .5 + R(), .3 + R() * .6, i % 2 ? 'rgba(190,228,255,.45)' : 'rgba(86,150,214,.28)'); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) { let a = R() * 6.283, r = R() * (ice - 1.5), x = Math.sin(a) * r, z = Math.cos(a) * r, h = R() * 6.283; g.beginPath(); g.moveTo(...P(x, z)); for (let k = 0; k < 4; k++) { h += (R() - .5) * 1.4; x += Math.sin(h) * .6; z += Math.cos(h) * .6; g.lineTo(...P(x, z)); } g.stroke(); }
  }
  if (id === 'volcano') {   // glowing cracks
    const Q = B.makeRng(31);
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      let a = Q() * 6.283, r = 3 + Q() * 16, x = Math.sin(a) * r, z = Math.cos(a) * r, h = Q() * 6.283; const path = [[x, z]];
      for (let k = 0; k < 5; k++) { h += (Q() - .5) * 1.5; x += Math.sin(h) * .65; z += Math.cos(h) * .65; path.push([x, z]); }
      for (const [col, w] of [['rgba(255,90,20,.35)', .34], ['#ff7a1e', .12], ['#ffd25a', .045]]) { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.moveTo(...P(...path[0])); for (const p of path.slice(1)) g.lineTo(...P(...p)); g.stroke(); }
    }
  }
  const stone = (x, z, rx, rz) => { blob(x + .03, z + .09, rx, rz, T.stone[0], .3); blob(x, z, rx, rz, T.stone[1], .3); blob(x - rx * .12, z - rz * .15, rx * .6, rz * .55, T.stone[2], .3); };
  for (const [x, z] of [[-9, 1], [8.4, -6], [-4.4, 8], [9.4, 12.4], [-13.4, -5], [4, -11], [-10, 9.6], [12.6, 6], [-2, -13.6], [2.6, 5.2], [-12.4, 11], [13.6, -10]]) { stone(x, z, .55, .4); stone(x + .75, z + .25, .3, .24); stone(x - .35, z + .55, .24, .2); }
  const ice = id === 'snow' ? B.MAPS.snow.ice : 0;
  for (let i = 0; i < 15000; i++) {
    const x = R() * 46 - 23, z = R() * 46 - 23, [px, py] = P(x, z), rad = Math.hypot(x, z);
    if (rad < ice) continue;
    const onYard = Math.hypot(x, z + .3) < 14.4 && Math.hypot(x, z + 1) > 3.6;
    if (onYard && i % 5) { g.fillStyle = i % 3 ? T.speck[1] : T.speck[0]; g.beginPath(); g.ellipse(px, py, 1.5 + R() * 3.5, 1 + R() * 2.8, 0, 0, 7); g.fill(); continue; }
    if (onYard) continue;
    g.strokeStyle = T.blade[i % 4 ? 0 : 1]; g.lineWidth = 2.4; g.lineCap = 'round';
    const h = (.14 + R() * .18) * u;
    g.beginPath(); g.moveTo(px - h * .45, py - h * .7); g.lineTo(px, py); g.lineTo(px + h * .1, py - h); g.moveTo(px, py); g.lineTo(px + h * .55, py - h * .6); g.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const a = R() * 6.283, r = 15.4 + R() * 3.4, [px, py] = P(Math.sin(a) * r, Math.cos(a) * r);
    g.fillStyle = T.flower[i % 4 ? 0 : 1];
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(px + Math.sin(k * 1.257) * 5, py + Math.cos(k * 1.257) * 5, 4.4, 4.4, 0, 0, 7); g.fill(); }
    g.fillStyle = '#ffb81f'; g.beginPath(); g.arc(px, py, 3, 0, 7); g.fill();
  }
  for (const [x, z, r, w, a] of [[0, 0, B.R, .9, .1], [0, 0, B.R, .45, .1]]) { const [px, py] = P(x, z); g.strokeStyle = `rgba(60,40,70,${a})`; g.lineWidth = w * u; g.beginPath(); g.arc(px, py, r * u, 0, 7); g.stroke(); }
  return cv;
}

function disc(b, cx, cz, radius, rings, segs, y, colorAt) {
  const pt = (i, j) => { const r = radius * i / rings, a = j / segs * Math.PI * 2; return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]; };
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
    for (const k of i ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) b.vert(q[k], [0, 1, 0], colorAt(q[k][0], q[k][2]), MAT.plain);
  }
}
/* chunky faceted boulder, used for the cliffs */
function boulder(b, rnd, x, y, z, sx, sy, sz, col) {
  const m = M.chain(M.t(x, y, z), M.ry(rnd() * 6.3)), n = 7;
  const ring = (h, k, tw) => Array.from({ length: n }, (_, i) => { const a = (i + tw) / n * 6.283, j = k * (.85 + rnd() * .3); return M.point(m, [Math.cos(a) * sx * j, h * sy, Math.sin(a) * sz * j]); });
  const R0 = ring(-.5, .55, 0), R1 = ring(-.2, 1, .5), R2 = ring(.3, .98, .2), R3 = ring(.5, .74, .6);
  const band = (A, D) => { for (let i = 0; i < n; i++) { const k = (i + 1) % n; b.flat(A[i], D[k], A[k], col, MAT.plain); b.flat(A[i], D[i], D[k], col, MAT.plain); } };
  band(R0, R1); band(R1, R2); band(R2, R3);
  for (let i = 1; i < n - 1; i++) { b.flat(R3[0], R3[i + 1], R3[i], col, MAT.plain); b.flat(R0[0], R0[i], R0[i + 1], col, MAT.plain); }
}

function island(id, bare) {   // bare: the fences have fallen
  const T = THEMES[id] || THEMES.farm, b = new Builder(), rnd = B.makeRng(77);
  const rock = hex2(T.rock), rock2 = hex2(T.rock2), lip = hex2(T.lip), lip2 = hex2(T.lip2), tuft = hex2(T.tuft), tuft2 = hex2(T.tuft2), wood = hex2(T.wood), wood2 = hex2(T.wood2), wood3 = hex2(T.wood3);
  const circles = [[0, 0, B.R + .55], ...B.LOBES];
  const inside = (x, z, skip) => circles.some((c, i) => i !== skip && Math.hypot(x - c[0], z - c[1]) < c[2] - .25);
  circles.forEach(([cx, cz, r], ci) => {
    const n = Math.round(r * 4.4);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, ux = Math.sin(a), uz = Math.cos(a), x = cx + ux * r, z = cz + uz * r;
      if (inside(x, z, ci)) continue;
      b.ball(M.chain(M.t(x - ux * .12, -.24, z - uz * .12), M.ry(a)), .86, .24, .3, i % 2 ? lip : lip2, MAT.plain, 8, 6);
      const h = 2.6 + rnd() * 1.8;
      boulder(b, rnd, x - ux * .65, -.25 - h / 2, z - uz * .65, 1.15, h, 1.05, i % 2 ? rock : rock2);
      if (i % 2) boulder(b, rnd, x - ux * 2.2, -3 - h * .7, z - uz * 2.2, 1.6, h * 1.2, 1.5, rock2);
    }
  });
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, r = rnd() * 14.5, h = 3.5 + rnd() * 3.5;
    boulder(b, rnd, Math.sin(a) * r, -3.6 - (14.5 - r) * .42, Math.cos(a) * r, 3, h, 3, i % 2 ? rock : rock2);
  }
  /* stone ring round the middle */
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 6.283;
    b.box(M.chain(M.t(Math.sin(a) * 2.3, .015 + (i % 2) * .008, -1 + Math.cos(a) * 2.3), M.ry(a)), .74, .09, .56, i % 3 ? hex2(T.stone[1]) : hex2(T.stone[0]), MAT.plain, .04);
  }
  const clear = (x, z) => !B.SOLIDS.some(([a, c, r]) => Math.hypot(x - a, z - c) < r + .4);
  const clump = (x, z, s) => { for (let k = 0; k < 6; k++) { const q = k / 6 * 6.283 + rnd(); b.tube(M.chain(M.t(x + Math.sin(q) * .11 * s, 0, z + Math.cos(q) * .11 * s), M.ry(q), M.rx(.25 + rnd() * .45)), .075 * s, .006, (.28 + rnd() * .24) * s, k % 2 ? tuft : tuft2, MAT.plain, 5, false); } };
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 + rnd() * .05, r = B.R + (i % 3 ? -.5 : .4), x = Math.sin(a) * r, z = Math.cos(a) * r; if (B.fenced(x, z) && clear(x, z)) clump(x, z, .8 + rnd() * .6); }
  for (const [x, z] of [[-10.4, -9.6], [10.6, -9.2], [-11.6, 4.8], [11.2, 5.8], [-2.6, 12.2], [5.8, 12.8], [-4.6, -3.4], [4.8, 2.8], [-8, 8], [9, -12]]) if (clear(x, z)) { clump(x, z, 1.1); clump(x + .5, z + .25, .75); }
  /* fences (with a cap of snow on the peak) */
  const posts = 76;
  for (let i = 0; i < posts; i++) {
    const a = i / posts * 6.283, a2 = (i + 1) / posts * 6.283;
    const p = [Math.sin(a) * B.R, 0, Math.cos(a) * B.R], q = [Math.sin(a2) * B.R, 0, Math.cos(a2) * B.R];
    if (bare || !B.fenced(p[0], p[2])) continue;
    b.box(M.chain(M.t(p[0], .55, p[2]), M.ry(a)), .38, 1.1, .38, wood3, MAT.wood, .09);
    b.box(M.chain(M.t(p[0], 1.17, p[2]), M.ry(a)), .45, .16, .45, id === 'snow' ? [1, 1, 1] : wood2, MAT.wood, .07);
    if (!B.fenced(q[0], q[2])) continue;
    const mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2, len = Math.hypot(q[0] - p[0], q[2] - p[2]);
    for (const y of [.43, .83]) b.box(M.chain(M.t(mx, y, mz), M.ry((a + a2) / 2)), len, .22, .18, y > .5 ? wood2 : wood, MAT.wood, .07);
  }
  /* gate posts and docks */
  for (const a of B.DOCKS) {
    const R = M.ry(a), w = B.DOCK_W, len = B.DOCK_END - B.R + .6;
    for (const side of [-1, 1]) {
      const gx = side * (w + .14);
      b.box(M.chain(R, M.t(gx, .65, Math.sqrt(B.R * B.R - gx * gx))), .42, 1.3, .42, wood3, MAT.wood, .08);
      for (const z of [B.R + 1.4, B.DOCK_END - .25]) b.box(M.chain(R, M.t(side * (w - .05), -.85, z)), .26, 1.7, .26, wood3, MAT.wood, .05);
      b.box(M.chain(R, M.t(side * (w - .05), -.14, B.R - .5 + len / 2)), .2, .24, len, wood3, MAT.wood, .05);
    }
    for (let i = 0; i * .48 < len; i++) b.box(M.chain(R, M.t(0, -.045 + (i % 2) * .006, B.R - .3 + i * .48)), w * 2 - (i % 2) * .08, .13, .45, i % 2 ? wood2 : wood, MAT.wood, .035);
  }
  return b.data();
}

/* ---------- stand-in farm models (origin at the base) ---------- */
function standIns() {
  const out = {};
  let b = new Builder();
  b.box(M.t(0, .5, 0), .92, .92, .92, C.wood, MAT.wood, .05);
  for (const a of [-1, 1]) for (const d of [-1, 1]) { b.box(M.t(a * .44, .5 + d * .44, 0), .14, .14, 1.02, C.wood3, MAT.wood, .03); b.box(M.t(0, .5 + d * .44, a * .44), 1.02, .14, .14, C.wood3, MAT.wood, .03); b.box(M.t(a * .44, .5, d * .44), .14, 1.02, .14, C.wood3, MAT.wood, .03); }
  out.crate = b.data();
  b = new Builder();
  const prof = [[0, .42], [.25, .52], [.55, .55], [.85, .52], [1.1, .42]];
  for (let i = 0; i < 4; i++) b.tube(M.t(0, prof[i][0], 0), prof[i][1], prof[i + 1][1], prof[i + 1][0] - prof[i][0], C.wood, MAT.wood, 16, i === 0 || i === 3, C.wood2);
  for (const y of [.18, .86]) b.tube(M.t(0, y, 0), .52, .52, .08, C.rock2, MAT.plain, 16, false);
  out.barrel = b.data();
  b = new Builder();
  b.box(M.t(0, .4, 0), 2.2, .8, 1.6, C.hay, MAT.plain, .24); b.box(M.t(0, 1.1, 0), 1.75, .66, 1.3, C.hay, MAT.plain, .24);
  for (const x of [-.55, .55]) { b.box(M.t(x, .4, 0), .11, .84, 1.64, C.hay2, MAT.plain, .03); b.box(M.t(x * .8, 1.1, 0), .11, .7, 1.34, C.hay2, MAT.plain, .03); }
  out.haybale = b.data();
  b = new Builder();
  b.box(M.t(0, 1.4, 0), 4, 2.8, 2.8, C.red, MAT.plain, .06);
  for (const s of [-1, 1]) {
    b.box(M.chain(M.t(s * 1.5, 3.3, 0), M.rz(-s * .85)), 1.7, .22, 3.2, C.roof, MAT.plain, .06);
    b.box(M.chain(M.t(s * .55, 4.13, 0), M.rz(-s * .42)), 1.35, .22, 3.2, C.roof, MAT.plain, .06);
    b.box(M.t(s * .62, 1.0, 1.43), .14, 2.0, .06, C.white, MAT.plain, .02);
    b.box(M.chain(M.t(0, 1.0, 1.43), M.rz(s * .56)), .12, 2.3, .06, C.white, MAT.plain, .02);
    b.box(M.t(s * 2.0, 1.4, 1.42), .18, 2.8, .08, C.white, MAT.plain, .02);
  }
  for (let i = 0; i < 12; i++) b.box(M.t(0, 2.85 + i * .1, 0), Math.max(.4, 3.5 - i * .27), .11, 2.75, C.red, MAT.plain, .01);
  b.box(M.t(0, 2.0, 1.43), 1.4, .14, .06, C.white, MAT.plain, .02);
  b.box(M.t(0, 3.05, 1.42), .6, .55, .08, C.white, MAT.plain, .03); b.box(M.t(0, 3.05, 1.47), .4, .36, .04, C.black, MAT.plain, .01);
  out.barn = b.data();
  b = new Builder();
  b.tube(M.id(), 1.0, 1.0, 3.9, C.red, MAT.gloss, 20);
  for (const y of [.15, 1.4, 2.65, 3.8]) b.tube(M.t(0, y, 0), 1.06, 1.06, .16, C.white, MAT.plain, 20, false);
  b.ball(M.t(0, 3.9, 0), 1.08, 1.05, 1.08, C.roof, MAT.gloss, 20, 12, p => [p[0], Math.max(0, p[1]), p[2]]);
  out.silo = b.data();
  b = new Builder();
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube(M.between([x * .85, 0, z * .85], [x * .2, 4.2, z * .2]), .12, .09, 1, C.wood3, MAT.wood, 8);
  for (const y of [1.2, 2.6]) { const k = .85 - y / 4.2 * .65; for (const s of [-1, 1]) { b.box(M.t(0, y, s * k), k * 2, .11, .11, C.wood2, MAT.wood, .02); b.box(M.t(s * k, y, 0), .11, .11, k * 2, C.wood2, MAT.wood, .02); } }
  b.box(M.t(0, 4.3, 0), .6, .35, .6, C.wood, MAT.wood, .06);
  out.windmill = b.data();
  b = new Builder();
  for (let i = 0; i < 8; i++) { const R = M.rz(i / 8 * 6.283); b.box(M.chain(R, M.t(0, .78, 0), M.ry(.35)), .42, 1.1, .06, i % 2 ? C.white : C.red, MAT.plain, .02); b.box(M.chain(R, M.t(0, .35, 0)), .07, .7, .07, C.wood3, MAT.wood, .01); }
  b.ball(M.t(0, 0, .08), .19, .19, .16, C.roof, MAT.gloss, 12, 9);
  out.windmill_blades = b.data();
  b = new Builder();
  b.tube(M.id(), .3, .2, 1.5, C.wood3, MAT.wood, 10, false);
  for (const [x, y, z, r] of [[0, 2.1, 0, .95], [.6, 1.75, .25, .6], [-.6, 1.8, -.15, .65], [.05, 1.75, -.6, .55], [-.1, 1.75, .6, .55]]) b.ball(M.t(x, y, z), r, r * .85, r, y > 2 ? C.leaf2 : C.leaf, MAT.plain, 16, 12);
  out.tree = b.data();
  b = new Builder();
  for (const [x, y, z, r] of [[0, .4, 0, .5], [.45, .25, .1, .33], [-.45, .25, -.05, .36], [.05, .22, .4, .3]]) b.ball(M.t(x, y, z), r, r * .9, r, x ? C.leaf : C.leaf2, MAT.plain, 14, 10);
  out.bush = b.data();
  b = new Builder(); boulder(b, rnd, 0, .3, 0, .55, .7, .45, C.stone); out.rock = b.data();
  return out;
}

/* a smooth shape of revolution: profile is a list of [radius, height] */
function lathe(b, prof, squashZ, col, mat) {
  const N = 28;
  const at = (i, j) => {
    const a = j / N * 6.283185, [r, y] = prof[i], [r0, y0] = prof[Math.max(0, i - 1)], [r1, y1] = prof[Math.min(prof.length - 1, i + 1)];
    const dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy), nr = dy / l, ny = -dr / l;
    const n = [Math.sin(a) * nr, ny, Math.cos(a) * nr / squashZ], nl = Math.hypot(...n);
    return [[Math.sin(a) * r, y, Math.cos(a) * r * squashZ], n.map(v => v / nl)];
  };
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < N; j++) {
    const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
    for (const k of [0, 1, 2, 0, 2, 3]) b.vert(q[k][0], q[k][1], col, mat);
  }
}

/* ---------- stand-in chicken pieces ---------- */
function chickenStandIns() {
  const red = hex(0xe8262c), yellow = hex(0xff9d0a), white = hex(0xfff3ea), out = {};
  let b = new Builder();   // body and head in one smooth capsule, origin at its bottom
  lathe(b, [[0, 0], [.2, .012], [.33, .07], [.425, .18], [.468, .32], [.47, .46], [.448, .6], [.41, .74], [.39, .85], [.36, .95], [.3, 1.04], [.21, 1.11], [.11, 1.15], [0, 1.165]], .93, white, MAT.gloss);
  for (const [y, z, r] of [[1.17, .15, .135], [1.25, -.03, .17], [1.14, -.2, .13]]) b.ball(M.t(0, y, z), r * .68, r, r, red, MAT.gloss, 16, 12);
  const beak = hex(0xff9500);
  b.ball(M.t(0, .7, .36), .135, .08, .21, beak, MAT.plain, 18, 14, p => { const k = Math.max(0, p[2] / .21); return [p[0] * (1 - k * k * .8), p[1] * (1 - k * k * .7) - k * .012, p[2]]; });
  b.ball(M.t(0, .645, .37), .085, .045, .13, hex(0xe67a00), MAT.plain, 14, 10);
  for (const s of [-1, 1]) b.ball(M.chain(M.t(s * .057, .5, .45), M.rz(s * .2)), .07, .125, .058, red, MAT.gloss, 14, 11);
  for (const [x, y] of [[0, .43], [-.09, .36], [.09, .36]]) b.ball(M.t(x, y, -.43), .095, .11, .09, white, MAT.gloss, 12, 9);
  out.chicken_body = b.data();
  b = new Builder();       // wing: shoulder at the origin, hanging down and a little out
  b.ball(M.chain(M.rz(.2), M.t(0, -.23, 0)), .115, .29, .17, white, MAT.gloss, 16, 14);
  out.chicken_wing = b.data();
  b = new Builder();       // foot: origin on the ground under the ankle
  b.tube(M.t(0, .06, 0), .095, .09, .14, yellow, MAT.gloss, 10, false);
  for (const a of [-.52, 0, .52]) b.ball(M.chain(M.ry(a), M.t(0, .065, .15)), .075, .065, .17, yellow, MAT.gloss, 12, 9);
  b.ball(M.t(0, .07, .0), .11, .075, .11, yellow, MAT.gloss, 12, 9);
  out.chicken_foot = b.data();
  return out;
}

/* ---------- little pieces for faces and effects ---------- */
function bits() {
  const out = {};
  let b = new Builder(); b.ball(M.id(), 1, 1, 1, C.black, MAT.gloss, 14, 10); out.dot = b.data();
  b = new Builder(); b.ball(M.id(), 1, 1, 1, [1, 1, 1], MAT.glow, 8, 6); out.glint = b.data();
  b = new Builder(); b.box(M.id(), 1, 1, 1, C.black, MAT.plain, .18); out.bar = b.data();
  b = new Builder(); b.ball(M.id(), 1, 1, 1, [1, 1, 1], MAT.glow, 12, 9); out.puff = b.data();
  b = new Builder(); b.ball(M.id(), .25, .06, 1, [1, 1, 1], MAT.glow, 8, 6); out.feather = b.data();
  b = new Builder();   // five point star, flat, facing +y
  const P = i => { const a = i / 10 * 6.283, r = i % 2 ? .45 : 1; return [Math.sin(a) * r, 0, Math.cos(a) * r]; };
  for (let i = 0; i < 10; i++) { b.flat([0, .18, 0], P(i), P(i + 1), [1, .85, .15], MAT.glow); b.flat([0, -.18, 0], P(i + 1), P(i), [1, .7, .1], MAT.glow); }
  out.star = b.data();
  b = new Builder();   // ring on the ground (radius 1)
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * 6.283, c = (i + 1) / 48 * 6.283, q = (r, t) => [Math.sin(t) * r, 0, Math.cos(t) * r];
    for (const t of [[q(.84, a), q(1, a), q(1, c)], [q(.84, a), q(1, c), q(.84, c)]]) for (const p of t) b.vert(p, [0, 1, 0], [1, 1, 1], MAT.glow);
  }
  out.ring = b.data();
  b = new Builder();   // crescent swoosh from angle -1.6 to 1.6, thick at the leading end
  for (let i = 0; i < 24; i++) {
    const t0 = i / 24, t1 = (i + 1) / 24, q = (t, inner) => { const a = -1.6 + t * 3.2, w = .42 * Math.sin(Math.PI * Math.min(1, t * .9 + .05)) * (.35 + t * .65); const r = inner ? 1 - w : 1; return [Math.sin(a) * r, 0, Math.cos(a) * r]; };
    for (const tri of [[q(t0, 1), q(t0, 0), q(t1, 0)], [q(t0, 1), q(t1, 0), q(t1, 1)]]) for (const p of tri) b.vert(p, [0, 1, 0], [1, 1, 1], MAT.glow);
  }
  out.swoosh = b.data();
  b = new Builder(); disc(b, 0, 0, 1, 2, 24, 0, () => [0, 0, 0]); out.shadow = b.data();
  b = new Builder();   // a fat cartoon cloud, white on top and blue underneath
  for (const [x, y, z, r] of [[0, 0, 0, 1.4], [1.3, -.25, .2, 1], [-1.35, -.3, -.1, 1.05], [.55, .6, -.2, .85], [-.6, .45, .3, .75], [2.2, -.55, 0, .6]]) b.ball(M.t(x, y, z), r, r * .72, r * .9, [1, 1, 1], MAT.glow, 14, 10);
  for (let i = 0; i < b.v.length; i += 11) { const k = Math.max(0, Math.min(1, (b.v[i + 1] + 1) / 1.9)); b.v[i + 6] = .55 + .36 * k; b.v[i + 7] = .65 + .28 * k; b.v[i + 8] = .90 + .06 * k; }
  out.cloud = b.data();
  return out;
}

window.Art = { THEMES, island, groundTop, paintGround, standIns, chickenStandIns, bits, C };
})();
