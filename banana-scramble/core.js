/* Monkey arena: the random map and how the monkey moves. No DOM, the test runs it in Node. */
(function (root) {
'use strict';
const HALF = 270, CELL = 3, N = HALF * 2 / CELL, WALL = 16, R = 0.5, H = 1.5;
const M = { run: 11, sprint: 17, accel: 85, air: 38, friction: 75, turn: 17, airTurn: 6, jump: 12.5, gravity: 30, fall: 40, coyote: 0.13, buffer: 0.18, climb: 2.4, reach: 1.35, pulls: 2.3, grip: 100, drain: 5.5, hang: 3, kickCost: 10, mantle: 0.5, kickOut: 11, kickUp: 12, slideBoost: 4, slideMax: 34, slideDrag: 1.5, slideMin: 8, rollT: 0.56, rollV: 18, rollCool: 0.22, slideTurn: 3.2, tick: 1 / 120 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

/* ---------- ten worlds. Each has its own shape of land, its own things to climb and its own feel ---------- */
const WORLDS = ['jungle', 'desert', 'snow', 'space', 'volcano', 'candy', 'beach', 'haunted', 'canyon', 'city'];
/* and ten more ways to lay each of them out, so there are 110 maps. A map is 'world' (its own way) or 'world~layout' */
const LAYOUTS = [['', ''], ['maze', 'MAZE'], ['sky', 'SKYWAYS'], ['towers', 'HIGH TOWERS'], ['crater', 'CRATER'], ['temples', 'TEMPLES'], ['bridges', 'BRIDGES'], ['thicket', 'THICKET'], ['fort', 'FORTRESS'], ['terraces', 'TERRACES'], ['trenches', 'TRENCHES'], ['h1', 'BANANA VILLAGE'], ['h2', 'FIRST STEPS'], ['h3', 'THE ORCHARD'], ['h4', 'THE OLD WALL'], ['h5', 'TWIN TOWERS'], ['h6', 'STONE BRIDGES'], ['h7', 'THE SPIRAL'], ['h8', 'THE GATEHOUSE'], ['h9', 'ROCK GARDEN'], ['h10', 'THE LABYRINTH'], ['h11', 'TEMPLE STEPS'], ['h12', 'THREE RINGS'], ['h13', 'THE LOOKOUTS'], ['h14', 'FALLEN PILLARS'], ['h15', 'THE CANOPY'], ['h16', 'ZIGZAG PASS'], ['h17', 'WATCH FIRES'], ['h18', 'CROWN OF STONE'], ['h19', 'THE LAST LADDER'], ['h20', 'THE KING SUMMIT']];
const MAPS = []; for (const w of WORLDS) for (const [k] of LAYOUTS) MAPS.push(k ? w + '~' + k : w);
const worldOf = id => String(id).split('~')[0], layoutOf = id => String(id).split('~')[1] || '';
/* what each world builds with, and what its trees are like */
const STONE = { jungle: 'tower', desert: 'pyramid', snow: 'ice', space: 'metal', volcano: 'basalt', candy: 'cake', beach: 'sand', haunted: 'crypt', canyon: 'mesa', city: 'building' };
const TREE = { jungle: [6, 12, 0.7, 1.1, 2.8, 4, 2.2], desert: [3, 7, 0.55, 0.8, 0, 0, 0.3], snow: [5, 10, 0.6, 0.9, 1.3, 1.6, 6.5], space: [4, 14, 0.7, 1.4, 0, 0, 0.3], volcano: [3, 8, 0.5, 0.8, 0, 0, 0.3], candy: [5, 11, 0.45, 0.6, 2.4, 3.4, 4], beach: [6, 12, 0.5, 0.75, 2, 2.6, 1.6], haunted: [5, 11, 0.6, 1, 0, 0, 0.3], canyon: [3, 7, 0.5, 0.8, 1.6, 2.4, 1.4], city: [5, 7, 0.22, 0.28, 0, 0, 0.3] };
/* every round is built afresh: its own lie of the land, three landmarks out of a dozen and three wonders to look at */
const SHAPES = ['mountain', 'ridge', 'river', 'plateau', 'waves', 'bowl', 'twins', 'dells'];
const MARKS = ['spiral', 'arch', 'ziggurat', 'monoliths', 'skyisles', 'greattree', 'mushrooms', 'serpent', 'colosseum', 'aqueduct', 'stilts', 'needle'];
const WONDERS = ['banana', 'skull', 'head', 'floating', 'crystals', 'balloons', 'rainbow', 'ribs'];
/* clear: circles kept flat and empty (for a match: the banana pile and the hideout) */
/* no ground so steep that walking up it looks like flying, or that a body cannot stand against it without going in:
   wherever two neighbouring corners differ too much, the high one comes down and the low one comes up */
const STEEP = 0.95;          /* most rise over run, along either direction: about 44 degrees */
function ease(h) {
  const most = STEEP * CELL, W = N + 1;
  const level = (a, b) => { const d = h[a] - h[b], over = Math.abs(d) - most; if (over <= 0.001) return false; const s = (d > 0 ? over : -over) / 2; h[a] -= s; h[b] += s; return true; };
  for (let pass = 0, more = true; more && pass < 80; pass++) {
    more = false;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (i < N && level(k, k + 1)) more = true; if (j < N && level(k, k + W)) more = true; }
  }
}
/* One tall mountain, different every round: a flat summit for the banana pile, slopes to run up and knee-slide
   down, gullies, a few boulders to climb and trees to hide behind. Each world dresses it in its own colours. */
const PEAK_H = 30, SUMMIT = 15, FOOT = 84;
/* the twenty stages of the climb, each laid out by hand. a: degrees round from your house, r: metres from the bananas */
const STAGES = [
  k => { for (const a of [-70, -35, 35, 70]) k.block(a, 68, 5, 3.4); k.block(-15, 52, 3, 2.2); k.block(20, 50, 3, 2.2); k.tower(180, 40, 7); k.grove(130, 55, 5); k.grove(-130, 55, 5); },          /* 1 BANANA VILLAGE */
  k => { k.stairs(0, 62, 34, 6); k.stairs(120, 62, 34, 6); k.stairs(-120, 62, 34, 6); k.arc(44, 150, 210, 2.2); k.grove(60, 60, 4); k.grove(-60, 60, 4); k.grove(180, 70, 6); },          /* 2 FIRST STEPS */
  k => { for (const r of [32, 48, 64]) for (let a = 0; a < 360; a += 45) k.tree(a + r, r); k.block(90, 40, 3, 2); k.block(-90, 40, 3, 2); k.block(180, 56, 4, 2.6); },          /* 3 THE ORCHARD */
  k => { k.arc(46, -150, -40, 3.4); k.arc(46, -20, 20, 3.4); k.arc(46, 40, 150, 3.4); k.arc(46, 170, 190, 3.4); for (const a of [-30, 30, 160, -160]) k.tower(a, 46, 8); k.grove(0, 64, 4); k.grove(180, 66, 5); },          /* 4 THE OLD WALL */
  k => { for (const a of [75, -75]) { k.tower(a, 42, 14); k.stairs(a + 24, 52, 44, 4); k.block(a - 14, 44, 3, 4); } k.arc(58, 160, 200, 2.6); k.grove(0, 56, 4); k.grove(180, 36, 4); },          /* 5 TWIN TOWERS */
  k => { for (let a = 45; a < 360; a += 90) { k.tower(a, 36, 6); k.tower(a, 56, 6); k.bridge(a, 36, 56, 6); } k.grove(0, 60, 4); k.grove(180, 66, 4); },          /* 6 STONE BRIDGES */
  k => { for (let i = 0; i < 22; i++) k.block(i * 34, 66 - i * 2, 2.6, 1.6 + (i % 3) * 0.5); k.grove(90, 70, 4); k.grove(-90, 70, 4); },          /* 7 THE SPIRAL */
  k => { k.tower(-9, 54, 11); k.tower(9, 54, 11); k.bridge2(-9, 9, 54, 9); k.arc(54, -90, -18, 3); k.arc(54, 18, 90, 3); k.tower(-90, 54, 8); k.tower(90, 54, 8); k.arc(38, 130, 230, 3); k.grove(0, 70, 3); k.grove(180, 58, 5); },          /* 8 THE GATEHOUSE */
  k => { for (let i = 0; i < 26; i++) k.block(i * 137, 26 + (i * 17) % 44, 1.6 + (i % 3), 1.4 + (i % 4) * 0.7); k.grove(60, 62, 3); k.grove(-100, 58, 3); },          /* 9 ROCK GARDEN */
  k => { k.arc(34, -120, 60, 3.6); k.arc(34, 100, 200, 3.6); k.arc(46, -30, 140, 3.6); k.arc(46, 180, 300, 3.6); k.arc(58, 60, 240, 3.6); k.arc(58, -90, 20, 3.6); k.grove(0, 70, 3); },          /* 10 THE LABYRINTH */
  k => { for (const a of [45, 135, 225, 315]) { k.pyramid(a, 46, 7, 4); } k.arc(30, -20, 20, 2); k.arc(30, 160, 200, 2); k.grove(90, 66, 4); k.grove(-90, 66, 4); k.tree(0, 64); },          /* 11 TEMPLE STEPS */
  k => { for (const [r, h, off] of [[28, 2.2, 0], [44, 2.8, 45], [62, 3.4, 90]]) for (let q = 0; q < 4; q++) k.arc(r, off + q * 90 + 12, off + q * 90 + 62, h); k.grove(180, 72, 4); },          /* 12 THREE RINGS */
  k => { for (let a = 30; a < 360; a += 60) { k.tower(a, 50, 9 + (a % 120 ? 3 : 0)); k.block(a + 9, 46, 2.4, 3.6); } k.grove(0, 36, 4); k.grove(180, 66, 5); },          /* 13 THE LOOKOUTS */
  k => { for (let i = 0; i < 12; i++) { const a = i * 30 + 15; k.wall(a, 34 + (i % 3) * 13, 6, 1.6); if (i % 2) k.tower(a + 8, 44 + (i % 3) * 8, 5 + (i % 4)); } k.grove(0, 60, 3); },          /* 14 FALLEN PILLARS */
  k => { for (let a = 0; a < 360; a += 30) { k.tree(a, 32, 8); k.tree(a + 15, 46, 11); k.tree(a, 62, 9); } for (const a of [60, 180, 300]) { k.bridge(a, 32, 46, 9); } },          /* 15 THE CANOPY */
  k => { for (let i = 0; i < 6; i++) { const r = 66 - i * 8; k.arc(r, i % 2 ? -70 : -10, i % 2 ? 10 : 70, 2.8); } k.arc(50, 120, 240, 4); k.stairs(180, 66, 44, 4); k.grove(100, 60, 4); k.grove(-100, 60, 4); },          /* 16 ZIGZAG PASS */
  k => { for (let a = 0; a < 360; a += 45) { k.block(a, 56, 3.2, 2); k.tower(a + 22, 40, 6); } k.grove(22, 68, 3); k.grove(-158, 68, 3); },          /* 17 WATCH FIRES */
  k => { for (let a = 0; a < 360; a += 24) k.tower(a, 30, a % 48 ? 4 : 8); k.arc(50, -50, 50, 3); k.arc(50, 130, 230, 3); k.stairs(90, 66, 40, 5); k.stairs(-90, 66, 40, 5); },          /* 18 CROWN OF STONE */
  k => { k.stairs(0, 70, 24, 10); k.stairs(180, 70, 24, 10); for (const a of [40, -40, 140, -140]) { k.tower(a, 40, 12); k.block(a, 52, 3, 4); } k.grove(90, 56, 5); k.grove(-90, 56, 5); },          /* 19 THE LAST LADDER */
  k => { for (const a of [45, 135, 225, 315]) { k.pyramid(a, 32, 5, 3); k.tower(a, 56, 15); k.bridge(a, 40, 56, 8); } k.arc(68, -30, 30, 3); k.arc(68, 150, 210, 3); k.grove(90, 68, 4); k.grove(-90, 68, 4); }          /* 20 THE KING SUMMIT */
];
/* what each stage is made of: two to every world */
const STAGE_WORLD = ['jungle', 'snow', 'candy', 'desert', 'city', 'beach', 'volcano', 'haunted', 'desert', 'canyon', 'jungle', 'space', 'beach', 'canyon', 'candy', 'snow', 'volcano', 'space', 'haunted', 'city'];
const BEST = STAGES.map((s, i) => STAGE_WORLD[i] + '~h' + (i + 1));
/* the big thing standing in each corner of a stage: half its width, and its height. What you see is drawn by app.js */
const CORNER = 84, LANDMARK = { jungle: [6, 9], desert: [7, 9], snow: [5, 6], space: [2.6, 13], volcano: [6, 9], candy: [5, 9], beach: [3, 13], haunted: [5, 7], canyon: [5, 11], city: [4, 16] };
/* the solid blocks of each landmark above its footing: [half width, half depth, bottom, top], following app.js landmark() */
function solid(theme) {
  const out = [], sq = (hw, y0, y1) => out.push([hw, hw, y0, y1]), round = (r, y0, y1) => out.push([r * 0.93, r * 0.38, y0, y1], [r * 0.38, r * 0.93, y0, y1], [r * 0.72, r * 0.72, y0, y1]);
  if (theme === 'jungle') for (let i = 0; i < 4; i++) sq(6 - i * 1.2, i * 1.75, (i + 1) * 1.75);
  else if (theme === 'desert') for (let i = 0; i < 9; i++) sq(7 * (1 - i / 10), i, i + 1);
  else if (theme === 'snow') for (let i = 0; i < 5; i++) round(5 * Math.sqrt(1 - Math.pow((i + 0.6) / 5, 2)), i * 1.2, (i + 1) * 1.2);
  else if (theme === 'space') { sq(2.6, 0, 0.6); round(1.65, 0.6, 10); round(0.8, 10, 11.7); }
  else if (theme === 'volcano') for (let i = 0; i < 8; i++) sq(6 * (1 - i * 0.085), i * 1.1, (i + 1) * 1.1);
  else if (theme === 'candy') { sq(5, 0, 3.4); sq(3.63, 3.4, 6.4); sq(2.25, 6.4, 9); round(0.9, 9, 10.8); }
  else if (theme === 'beach') { for (let i = 0; i < 5; i++) round(2.85 - i * 0.3, i * 2.2, (i + 1) * 2.2); sq(1.9, 11, 11.4); round(1, 11.4, 12.9); }
  else if (theme === 'haunted') { sq(5, 0, 2); round(4.3, 2, 6.8); }
  else if (theme === 'canyon') for (let i = 0; i < 10; i++) sq(5 * (0.95 - (i % 3) * 0.1), i * 1.1, (i + 1) * 1.1);
  else sq(4, 0, 16);
  return out;
}
function makeMap(seed, theme, clear) {
  const map = MAPS.includes(theme) ? theme : 'jungle'; theme = worldOf(map);
  const stage = /~h\d+$/.test(map) ? +map.split('~h')[1] - 1 : -1, Rn = rng(stage >= 0 ? 4111 + stage * 131 : seed * 2654435761 + MAPS.indexOf(map) * 7919 + 3), rand = (a, b) => a + Rn() * (b - a);
  const L = { seed, theme, map, mountain: true, hills: new Float32Array((N + 1) * (N + 1)), boxes: [], cyls: [], discs: [], grav: 1, drag: 1, lava: null, water: null, shape: 'mountain', marks: [], wonders: [], sights: [] };
  const house = clear && clear[1];
  const lumps = Array.from({ length: 46 }, () => { const a = rand(0, 6.283), q = rand(22, 92); return { x: Math.cos(a) * q, z: Math.sin(a) * q, r: rand(7, 15), h: rand(-2.2, 2.6) }; });
  const g1 = rand(0, 6.283), g2 = rand(0, 6.283), gn = 3 + (Rn() * 3 | 0);
  const raw = (x, z) => {
    const d = Math.hypot(x, z), a = Math.atan2(z, x), k = clamp((FOOT - d) / (FOOT - SUMMIT), 0, 1), slope = clamp((d - SUMMIT) / 9, 0, 1);
    let y = PEAK_H * k;
    for (const b of lumps) { const q = Math.hypot(x - b.x, z - b.z) / b.r; if (q < 1) { const s = 1 - q * q; y += b.h * s * s * slope; } }
    return y + Math.sin(a * gn + g1 + Math.sin(d * 0.07 + g2) * 1.4) * 1.5 * slope * k;          /* gullies running down it */
  };
  const flat = house ? raw(house.x, house.z) : 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL; let y = raw(x, z);
    if (house) { const m = clamp((Math.hypot(x - house.x, z - house.z) - 11) / 9, 0, 1); y = flat + (y - flat) * m; }
    L.hills[j * (N + 1) + i] = clamp(y, -4, 36);
  }
  ease(L.hills);
  if (stage >= 0 && STAGES[stage]) {
    const K = STONE[theme], T = TREE[theme], home = house ? Math.atan2(house.z, house.x) : Math.PI / 2, at = (a, r) => { const q = home + a * Math.PI / 180; return [Math.cos(q) * r, Math.sin(q) * r]; };
    const clearOf = (x, z, pad) => Math.hypot(x, z) > SUMMIT + 3 && (!house || Math.hypot(x - house.x, z - house.z) > 13 + pad);
    const put = (x, z, w, d, h, y0) => { if (!clearOf(x, z, Math.max(w, d))) return; const g = height(L, x, z); L.boxes.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0: y0 === undefined ? Math.min(g, height(L, x - w, z - d), height(L, x + w, z + d), height(L, x - w, z + d), height(L, x + w, z - d)) - 2 : y0, y1: h, kind: K }); };
    const kit = {
      block: (a, r, w, h) => { const [x, z] = at(a, r); put(x, z, w, w, height(L, x, z) + h); },
      tower: (a, r, h) => { const [x, z] = at(a, r); put(x, z, 2.4, 2.4, height(L, x, z) + h); },
      arc: (r, a0, a1, h) => { const n = Math.max(1, Math.round(Math.abs(a1 - a0) * Math.PI / 180 * r / 3.2)); for (let i = 0; i <= n; i++) { const [x, z] = at(a0 + (a1 - a0) * i / n, r); put(x, z, 1.7, 1.7, height(L, x, z) + h); } },
      wall: (a, r, len, h) => kit.arc(r, a - len / r * 28.6, a + len / r * 28.6, h),
      stairs: (a, r0, r1, n) => { for (let i = 0; i < n; i++) { const [x, z] = at(a, r0 + (r1 - r0) * i / (n - 1)); put(x, z, 2.4, 2.4, height(L, x, z) + 1.3 + (i % 2) * 0.9); } },
      pyramid: (a, r, size, tiers) => { const [x, z] = at(a, r), y = height(L, x, z); for (let q = 0; q < tiers; q++) { const w = size * (1 - q / (tiers + 0.5)); put(x, z, w, w, y + 1.7 * (q + 1)); } },
      bridge: (a, r0, r1, h) => { const [x0, z0] = at(a, r0), [x1, z1] = at(a, r1), y = Math.max(height(L, x0, z0), height(L, x1, z1)) + h, n = Math.ceil(Math.abs(r1 - r0) / 3); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; put(x, z, 1.8, 1.8, y, y - 0.9); } },
      bridge2: (a0, a1, r, h) => { const [x0, z0] = at(a0, r), [x1, z1] = at(a1, r), y = Math.max(height(L, x0, z0), height(L, x1, z1)) + h; for (let i = 0; i <= 5; i++) { const x = x0 + (x1 - x0) * i / 5, z = z0 + (z1 - z0) * i / 5; put(x, z, 1.8, 1.8, y, y - 0.9); } },
      tree: (a, r, tall) => { const [x, z] = at(a, r); if (!clearOf(x, z, 2) || Math.abs(x) > HALF - 5 || Math.abs(z) > HALF - 5) return; const y = height(L, x, z), h = tall || (T[1] + T[2]) * 0.4, rr = (T[3] + T[4]) / 2, top = T[5] ? (T[5] + (T[6] || T[5])) / 2 : rr; L.cyls.push({ x, z, r: rr, y0: y - 2, y1: y + h }); L.discs.push({ x, z, r: top, y: y + h + 0.6, depth: T[7] === undefined ? 1.4 : T[7] }); },
      grove: (a, r, n) => { for (let i = 0; i < n; i++) kit.tree(a + (i % 2 ? 1 : -1) * (i * 4), r + ((i * 7) % 9) - 4); }
    };
    STAGES[stage](kit);
    const [w, h] = LANDMARK[theme];
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const x = sx * CORNER, z = sz * CORNER; if (house && Math.hypot(x - house.x, z - house.z) < 16) continue;
      const g = height(L, x, z), low = Math.min(g, height(L, x - w, z - w), height(L, x + w, z + w), height(L, x - w, z + w), height(L, x + w, z - w)) - 3;
      L.boxes.push({ x0: x - w, x1: x + w, z0: z - w, z1: z + w, y0: low, y1: g, kind: 'mark', mw: w, mh: h });          /* the footing: this one is drawn */
      for (const [hw, hd, y0, y1] of solid(theme)) L.boxes.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y0: g + y0, y1: g + y1, kind: 'hidden' });
    }
    return L;
  }
  const K = STONE[theme], low = (x, z, w, d) => Math.min(height(L, x, z), height(L, x - w, z - d), height(L, x + w, z - d), height(L, x - w, z + d), height(L, x + w, z + d));
  const spots = [{ x: 0, z: 0, r: SUMMIT + 6 }]; if (house) spots.push({ x: house.x, z: house.z, r: 14 });
  const place = (r, near, far) => { for (let t = 0; t < 60; t++) { const a = rand(0, 6.283), q = rand(near, far), x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(x) < HALF - 5 && Math.abs(z) < HALF - 5 && spots.every(s => Math.hypot(x - s.x, z - s.z) > s.r + r + 1)) { spots.push({ x, z, r }); return { x, z }; } } return null; };
  /* rocks to clamber up, leap off and hide from boulders behind */
  for (let i = 0; i < 16; i++) { const at = place(4.5, 24, 74); if (!at) continue; const w = rand(1.8, 3.6), d = rand(1.8, 3.6); L.boxes.push({ x0: at.x - w, x1: at.x + w, z0: at.z - d, z1: at.z + d, y0: low(at.x, at.z, w, d) - 2, y1: height(L, at.x, at.z) + rand(1.6, 3.8), kind: K }); }
  const T = TREE[theme];
  for (let i = 0; i < 44; i++) { const at = place(2.2, 24, 90); if (!at) continue; const y = height(L, at.x, at.z), h = rand(T[1], T[2]) * 0.8, r = rand(T[3], T[4]), top = T[5] ? rand(T[5], T[6] || T[5]) : r; L.cyls.push({ x: at.x, z: at.z, r, y0: y - 2, y1: y + h }); L.discs.push({ x: at.x, z: at.z, r: top, y: y + h + 0.6, depth: T[7] === undefined ? 1.4 : T[7] }); }
  return L;
}
function oldMakeMap(seed, theme, clear) {
  const map = MAPS.includes(theme) ? theme : 'jungle', lay = layoutOf(map); theme = worldOf(map);
  const Rn = rng(seed * 2654435761 + WORLDS.indexOf(theme) * 977 + LAYOUTS.findIndex(q => q[0] === lay) * 7717), rand = (a, b) => a + Rn() * (b - a);
  const L = { seed, theme, map, hills: new Float32Array((N + 1) * (N + 1)), boxes: [], cyls: [], discs: [], grav: 1, drag: 1, lava: null, water: null };
  if (theme === 'space') L.grav = 0.5;
  if (theme === 'snow') L.drag = 0.45;
  if (theme === 'volcano') L.lava = -1.4;
  if (theme === 'beach') L.water = -0.55;

  /* the land */
  const bumps = [], bump = (n, rMin, rMax, hMin, hMax) => { for (let i = 0; i < n; i++) bumps.push({ x: rand(-92, 92), z: rand(-92, 92), r: rand(rMin, rMax), h: rand(hMin, hMax) }); };
  const shape = { jungle: () => { bump(48, 9, 22, 2, 8.5); bump(12, 8, 14, -3, -1.5); },
    desert: () => { bump(10, 14, 26, 1, 4); },
    snow: () => { bump(22, 20, 36, 7, 14); bump(20, 8, 14, 2, 4); },
    space: () => { bump(16, 14, 24, 1, 4); },
    volcano: () => { bump(26, 10, 22, 2, 7); bump(30, 9, 17, -6, -3.5); },
    candy: () => { bump(60, 9, 15, 3, 7.5); },
    beach: () => { bump(34, 12, 24, 1.5, 6); bump(30, 14, 24, -3, -1.6); },
    haunted: () => { bump(34, 10, 24, 1, 6); bump(14, 8, 12, -2.5, -1); },
    canyon: () => { bump(30, 16, 30, 3, 12); },
    city: () => { } };
  /* a layout brings its own land */
  const LAND = { maze: () => bump(8, 14, 24, 1, 2.5), sky: () => bump(20, 10, 20, 1, 4), towers: () => bump(8, 16, 28, 2, 5), crater: () => bump(14, 8, 16, 1, 4), temples: () => bump(10, 14, 24, 1, 3),
    bridges: () => { bump(26, 9, 16, -5, -3); bump(14, 12, 22, 2, 5); }, thicket: () => bump(40, 9, 18, 1, 5), fort: () => bump(10, 14, 22, 1, 3), terraces: () => bump(30, 18, 32, 4, 11), trenches: () => bump(12, 12, 22, 1, 4) };
  if (lay) LAND[lay](); else shape[theme]();
  if (theme !== 'city' || lay) bumps.push({ x: rand(-12, 12), z: rand(-40, -32), r: 28, h: theme === 'snow' ? 14 : 11 });          /* there is always a great slide hill in front of you */
  const craters = []; if (theme === 'space' && !lay) for (let i = 0; i < 16; i++) craters.push({ x: rand(-85, 85), z: rand(-85, 85), r: rand(8, 17), h: rand(2.5, 4.5) });
  const turn = rand(0, 3.14), cs = Math.cos(turn), sn = Math.sin(turn);
  /* this round's own features, from the seed alone so every screen builds the same place */
  const Fx = rng(seed * 40503 + 9176 + MAPS.indexOf(map) * 7919), take = (list, n) => { const bag = list.slice(), out = []; while (out.length < n) out.push(bag.splice(Fx() * bag.length | 0, 1)[0]); return out; };
  L.shape = take(SHAPES, 1)[0]; L.marks = take(MARKS, 3); L.wonders = take(WONDERS, 3);
  const fa = Fx() * 6.283, fx0 = Math.cos(fa) * (45 + Fx() * 25), fz0 = Math.sin(fa) * (45 + Fx() * 25), big = 8 + Fx() * 6, wob = Fx() * 6.283;
  const lie = (x, z) => {
    const u = x * Math.cos(fa) + z * Math.sin(fa), v = z * Math.cos(fa) - x * Math.sin(fa), near = (px, pz, r) => { const q = Math.hypot(x - px, z - pz) / r; return q < 1 ? (1 - q * q) * (1 - q * q) : 0; };
    if (L.shape === 'mountain') return near(fx0, fz0, 46) * (big + 6);
    if (L.shape === 'twins') return (near(fx0, fz0, 32) + near(-fx0, -fz0, 32)) * big;
    if (L.shape === 'ridge') return Math.max(0, 1 - Math.abs(u - 44 - Math.sin(v / 22 + wob) * 14) / 16) * big;
    if (L.shape === 'river') return -Math.max(0, 1 - Math.abs(u - 34 - Math.sin(v / 19 + wob) * 17) / 9) * 4;
    if (L.shape === 'plateau') return Math.min(1, Math.max(0, (u - 30) / 7)) * (4 + big * 0.35);
    if (L.shape === 'waves') return Math.sin(u / 11 + wob) * Math.sin(v / 14) * 3.2;
    if (L.shape === 'bowl') return Math.min(1, Math.max(0, (Math.hypot(x, z) - 55) / 30)) * big;
    return -(near(fx0, fz0, 26) + near(-fz0, fx0, 24) + near(-fx0, -fz0, 22)) * 4;          /* dells */
  };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL; let y = 0;
    for (const b of bumps) { const d = Math.hypot(x - b.x, z - b.z) / b.r; if (d < 1) { const k = 1 - d * d; y += b.h * k * k; } }
    if (lay === 'crater') y += 10 * Math.exp(-Math.pow((Math.hypot(x, z) - 58) / 11, 2));          /* one great ring of hills */
    if (lay === 'trenches' && Math.abs(Math.sin(x / 13 + Math.sin(z / 28) * 1.4)) < 0.3) y -= 4.5;
    if (theme === 'desert' && !lay) { const u = x * cs + z * sn, v = z * cs - x * sn, w = u / 17 + Math.sin(v / 23) * 1.3, f = w - Math.floor(w); y += (f < 0.72 ? f / 0.72 : (1 - f) / 0.28) * (3.6 + Math.sin(v / 31) * 1.6); }          /* long dunes: gentle up one side, steep down the other */
    for (const c of craters) { const d = Math.hypot(x - c.x, z - c.z) / c.r; if (d < 1.5) y += d < 1 ? -c.h * (1 - d * d) + c.h * 0.55 * d * d * d : c.h * 0.55 * (1.5 - d) * 2; }
    if ((theme === 'canyon' && !lay) || lay === 'terraces') { const step = 3.5, k = y / step, f = k - Math.floor(k); y = (Math.floor(k) + clamp((f - 0.35) / 0.3, 0, 1)) * step; }          /* flat shelves with short steep drops */
    const calm = clamp((Math.hypot(x, z) - 6) / 10, 0, 1);          /* you start on flat ground */
    for (const c of clear || []) y *= clamp((Math.hypot(x - c.x, z - c.z) - c.r) / 9, 0, 1);
    y += lie(x, z);
    for (const c of clear || []) y *= clamp((Math.hypot(x - c.x, z - c.z) - c.r) / 9, 0, 1);
    L.hills[j * (N + 1) + i] = clamp(y, -6, 18) * calm * clamp((HALF - Math.max(Math.abs(x), Math.abs(z))) / 14, 0.25, 1);
  }
  ease(L.hills);

  /* the things on it */
  const spots = [{ x: 0, z: 0, r: 8 }];
  const place = r => { for (let t = 0; t < 40; t++) { const x = rand(-HALF + r + 3, HALF - r - 3), z = rand(-HALF + r + 3, HALF - r - 3); if (spots.every(q => Math.hypot(x - q.x, z - q.z) > q.r + r + 1.5) && (L.lava === null || height(L, x, z) > L.lava + 0.6)) { spots.push({ x, z, r }); return { x, z }; } } return null; };
  /* the lowest ground anywhere under a footprint, not just at its corners: what stands on it reaches right down, nothing hangs in the air */
  const low = (x, z, w, d) => { let m = Infinity; const nx = Math.max(2, Math.ceil(w)), nz = Math.max(2, Math.ceil(d)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) m = Math.min(m, height(L, x - w + 2 * w * i / nx, z - d + 2 * d * j / nz)); return m; };
  const box = (x, z, w, d, y0, y1, kind) => L.boxes.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0, y1, kind });
  const towers = (n, wMin, wMax, hMin, hMax, kind) => { for (let i = 0; i < n; i++) { const w = rand(wMin, wMax), d = rand(wMin, wMax), at = place(Math.hypot(w, d)); if (at) box(at.x, at.z, w, d, low(at.x, at.z, w, d) - 2, height(L, at.x, at.z) + rand(hMin, hMax), kind || 'tower'); } };
  /* stepped pyramids and layer cakes: each tier a climb */
  const stacks = (n, size, tiers, step, kind) => { for (let i = 0; i < n; i++) { const at = place(size * 1.42); if (!at) continue; const base = low(at.x, at.z, size, size), top = height(L, at.x, at.z); for (let k = 0; k < tiers; k++) { const w = size * (1 - k / (tiers + 0.4)); box(at.x, at.z, w, w, k ? top + step * k - 0.5 : base - 2, top + step * (k + 1), kind); } } };
  /* slabs hanging in the air, in little staircases */
  const floats = (n, kind) => { for (let i = 0; i < n; i++) { const at = place(7); if (!at) continue; let y = height(L, at.x, at.z) + rand(2.6, 3.4), a = rand(0, 6.28), x = at.x, z = at.z; for (let k = 0; k < 3; k++) { const w = rand(1.8, 3); y = Math.max(y, height(L, x, z) + 2.6); box(x, z, w, w, y - 0.8, y, kind); x = clamp(x + Math.cos(a) * 6, -HALF + 5, HALF - 5); z = clamp(z + Math.sin(a) * 6, -HALF + 5, HALF - 5); y += rand(2.4, 3.6); a += rand(-0.7, 0.7); } } };
  /* anything tall and round to climb, with a flat top to stand on. depth: how far its crown hangs below that top */
  const poles = (n, hMin, hMax, rMin, rMax, topMin, topMax, depth, clear) => { for (let i = 0; i < n; i++) { const at = place(clear || 3); if (!at) continue; const y = low(at.x, at.z, 1, 1), h = rand(hMin, hMax), r = rand(rMin, rMax), top = topMin ? rand(topMin, topMax) : r; L.cyls.push({ x: at.x, z: at.z, r, y0: y - 1, y1: y + h }); L.discs.push({ x: at.x, z: at.z, r: top, y: y + h + 0.6, depth }); } };

  /* the landmarks go up first, so nothing else crowds them */
  {
    const K = STONE[theme], ground = (x, z) => height(L, x, z), far = r => { for (let t = 0; t < 60; t++) { const a = Fx() * 6.283, q = 36 + Fx() * 46, x = clamp(Math.cos(a) * q, -HALF + r + 4, HALF - r - 4), z = clamp(Math.sin(a) * q, -HALF + r + 4, HALF - r - 4); if (spots.every(s => Math.hypot(x - s.x, z - s.z) > s.r + r + 1) && (clear || []).every(s => Math.hypot(x - s.x, z - s.z) > s.r + r * 0.5) && (L.lava === null || ground(x, z) > L.lava + 0.5)) { spots.push({ x, z, r }); return { x, z, y: ground(x, z) }; } } return null; };
    const block = (x, z, w, dd, h, kind) => box(x, z, w, dd, low(x, z, w, dd) - 2, ground(x, z) + h, kind || K), disc = (x, z, r, y) => L.discs.push({ x, z, r, y, depth: 1.2 }), trunk = (x, z, r, h) => L.cyls.push({ x, z, r, y0: low(x, z, r, r) - 1, y1: ground(x, z) + h });
    const BUILD = {
      spiral: () => { const at = far(11); if (!at) return; block(at.x, at.z, 2, 2, 24); for (let i = 0; i < 11; i++) { const a = i * 0.9, x = at.x + Math.cos(a) * 6, z = at.z + Math.sin(a) * 6, y = at.y + 2.4 + i * 2; box(x, z, 2, 2, y - 0.7, y, K); } },
      arch: () => { const at = far(12); if (!at) return; const flat = Fx() < 0.5, dx = flat ? 9 : 0, dz = flat ? 0 : 9; for (const s of [-1, 1]) block(at.x + dx * s, at.z + dz * s, 2, 2, 14); box(at.x, at.z, flat ? 11 : 2.2, flat ? 2.2 : 11, at.y + 12.5, at.y + 15, K); },
      ziggurat: () => { const at = far(15); if (!at) return; const base = low(at.x, at.z, 12, 12) - 2; for (let k = 0; k < 6; k++) { const w = 12 - k * 1.9; box(at.x, at.z, w, w, k ? at.y + k * 2.4 - 0.5 : base, at.y + (k + 1) * 2.4, K); } },
      monoliths: () => { const at = far(14); if (!at) return; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; block(at.x + Math.cos(a) * 11, at.z + Math.sin(a) * 11, 1.2, 1.2, 8 + (i % 3) * 4); } },
      skyisles: () => { const at = far(10); if (!at) return; let x = at.x, z = at.z, y = at.y + 3, a = Fx() * 6.283; for (let i = 0; i < 9; i++) { const w = 2.4 + Fx() * 2; box(x, z, w, w, y - 1, y, K); x = clamp(x + Math.cos(a) * 7.5, -HALF + 8, HALF - 8); z = clamp(z + Math.sin(a) * 7.5, -HALF + 8, HALF - 8); y += 1.6 + Fx() * 1.2; a += 0.55; } },
      greattree: () => { const at = far(13); if (!at) return; trunk(at.x, at.z, 3, 22); disc(at.x, at.z, 12, at.y + 22.6); for (let i = 0; i < 5; i++) { const a = i * 1.26, x = at.x + Math.cos(a) * 7, z = at.z + Math.sin(a) * 7, y = at.y + 4 + i * 3.6; box(x, z, 2.2, 2.2, y - 0.7, y, 'hut'); } },
      mushrooms: () => { for (let i = 0; i < 7; i++) { const at = far(5); if (!at) continue; const h = 3 + i * 2; trunk(at.x, at.z, 0.9, h); disc(at.x, at.z, 4, at.y + h + 0.6); } },
      serpent: () => { const at = far(6); if (!at) return; let x = at.x, z = at.z, a = Fx() * 6.283; for (let i = 0; i < 11; i++) { if (Math.hypot(x, z) > 32) block(x, z, 1.8, 1.8, 4 + Math.sin(i * 0.8) * 2.5); x = clamp(x + Math.cos(a) * 3.6, -HALF + 6, HALF - 6); z = clamp(z + Math.sin(a) * 3.6, -HALF + 6, HALF - 6); a += Math.sin(i * 0.9) * 0.5; } },
      colosseum: () => { const at = far(17); if (!at) return; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; if (i % 4 === 0) continue; block(at.x + Math.cos(a) * 15, at.z + Math.sin(a) * 15, 2.4, 2.4, i % 2 ? 9 : 6.5); } block(at.x, at.z, 2, 2, 3); },
      aqueduct: () => { const at = far(8); if (!at) return; const flat = Math.abs(at.x) < Math.abs(at.z), y = at.y + 11; box(at.x, at.z, flat ? 24 : 1.8, flat ? 1.8 : 24, y - 1, y, K); for (let k = -22; k <= 22; k += 11) { const x = clamp(at.x + (flat ? k : 0), -HALF + 4, HALF - 4), z = clamp(at.z + (flat ? 0 : k), -HALF + 4, HALF - 4); box(x, z, 1.3, 1.3, low(x, z, 1.3, 1.3) - 2, y - 0.8, K); } },
      stilts: () => { const at = far(13); if (!at) return; for (let i = 0; i < 4; i++) { const x = at.x + (i % 2 ? 7 : -7), z = at.z + (i > 1 ? 7 : -7), y = at.y + 5 + i * 1.6; box(x, z, 4, 4, y - 0.8, y, 'hut'); trunk(x, z, 0.5, 5 + i * 1.6 - 0.8); disc(x, z, 0.5, y - 0.8); } },
      needle: () => { const at = far(9); if (!at) return; block(at.x, at.z, 1.6, 1.6, 34); for (let i = 0; i < 12; i++) { const a = i * 1.571, y = at.y + 2.6 + i * 2.5; box(at.x + Math.cos(a) * 3.2, at.z + Math.sin(a) * 3.2, 1.7, 1.7, y - 0.6, y, K); } }
    };
    for (const m of L.marks) BUILD[m]();
    /* a wonder settles as low as the ground under its feet goes (how far its feet reach, at size 1) */
    const FEET = { banana: 3.5, skull: 4, head: 3.5, crystals: 5, ribs: 7.5, rainbow: 14 };
    L.sights = L.wonders.map(kind => { const at = far(7); if (!at) return null; const s = { kind, x: at.x, y: at.y, z: at.z, turn: Fx() * 6.283, size: 0.8 + Fx() * 0.6 }, r = (FEET[kind] || 0) * s.size; if (r) s.y = low(s.x, s.z, r, r); return s; }).filter(Boolean);
  }
  if (lay) {
    const K = STONE[theme], trees = n => poles(n, ...TREE[theme]), ground = (x, z) => height(L, x, z);
    if (lay === 'maze') { for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) { if (Rn() < 0.22) continue; const x = gx * 21 + rand(-3, 3), z = gz * 21 + rand(-3, 3), flat = Rn() < 0.5, w = flat ? rand(5, 7.5) : 0.9, dd = flat ? 0.9 : rand(5, 7.5); box(x, z, w, dd, low(x, z, w, dd) - 2, ground(x, z) + rand(4, 8), K); spots.push({ x, z, r: 6 }); } trees(14); }
    if (lay === 'sky') { floats(38, K === 'building' ? 'metal' : K); towers(8, 2, 4, 6, 11, K); trees(16); }
    if (lay === 'towers') { towers(42, 2, 5, 9, 24, K); floats(6, K); }
    if (lay === 'crater') { towers(26, 2, 5, 3, 9, K); floats(8, K); trees(34); }
    if (lay === 'temples') { stacks(15, 7, 4, 2.6, K); trees(16); }
    if (lay === 'bridges') { for (let i = 0; i < 16; i++) { const at = place(12); if (!at) continue; const along = Rn() < 0.5, y = ground(at.x, at.z) + rand(4.5, 7.5), w = along ? 10 : 1.6, dd = along ? 1.6 : 10; box(at.x, at.z, w, dd, y - 0.8, y, K); for (const s of [-8.6, 8.6]) { const x = at.x + (along ? s : 0), z = at.z + (along ? 0 : s); box(x, z, 1.2, 1.2, low(x, z, 1.2, 1.2) - 2, y - 0.6, K); } } towers(8, 2, 4, 3, 8, K); trees(18); }
    if (lay === 'thicket') { trees(150); towers(8, 2, 4, 4, 9, K); }
    if (lay === 'fort') { for (let i = 0; i < 6; i++) { const at = place(15); if (!at) continue; const base = low(at.x, at.z, 11, 11) - 2, top = ground(at.x, at.z) + rand(4, 6); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(at.x + dx * 10, at.z + dz * 10, 2, 2, base, top + 4, K); const open = (Rn() * 4) | 0; [[0, -10, 7, 0.8], [0, 10, 7, 0.8], [-10, 0, 0.8, 7], [10, 0, 0.8, 7]].forEach(([dx, dz, w, dd], n) => { if (n !== open) box(at.x + dx, at.z + dz, w, dd, base, top, K); }); } trees(18); }
    if (lay === 'terraces') { towers(16, 3, 7, 2, 6, K); stacks(6, 5, 3, 2.6, K); trees(28); }
    if (lay === 'trenches') { towers(18, 2, 5, 3, 9, K); floats(12, K === 'building' ? 'metal' : K); trees(22); }
  } else {
  if (theme === 'jungle') { towers(24, 2.5, 6, 4, 13); poles(80, 6, 12, 0.7, 1.1, 2.8, 4, 2.2); }
  if (theme === 'desert') { stacks(7, 9, 4, 2.6, 'pyramid'); towers(14, 2, 5, 3, 9); poles(40, 3, 7, 0.55, 0.8, 0, 0, 0.3); }
  if (theme === 'snow') { towers(14, 2, 4, 3, 10, 'ice'); poles(80, 5, 10, 0.6, 0.9, 1.3, 1.6, 6.5); stacks(5, 4, 3, 2.6, 'ice'); }
  if (theme === 'space') { floats(22, 'metal'); towers(10, 3, 6, 4, 10, 'metal'); poles(34, 4, 14, 0.7, 1.4, 0, 0, 0.3); }
  if (theme === 'volcano') { towers(34, 1.6, 4, 3, 14, 'basalt'); floats(8, 'basalt'); poles(20, 3, 8, 0.5, 0.8, 0, 0, 0.3); }
  if (theme === 'candy') { stacks(12, 4.5, 3, 2.6, 'cake'); poles(60, 5, 11, 0.45, 0.6, 2.4, 3.4, 4); floats(8, 'wafer'); }
  if (theme === 'beach') { towers(10, 2.5, 4.5, 2.6, 6, 'hut'); poles(60, 6, 12, 0.5, 0.75, 2, 2.6, 1.6); stacks(3, 6, 3, 2.4, 'sand'); }
  if (theme === 'haunted') { for (let i = 0; i < 90; i++) { const at = place(1.2); if (at) box(at.x, at.z, 0.6, 0.25, low(at.x, at.z, 1, 1) - 0.5, height(L, at.x, at.z) + rand(0.9, 1.6), 'grave'); } towers(12, 3, 6, 5, 11, 'crypt'); poles(55, 5, 11, 0.6, 1, 0, 0, 0.3); }
  if (theme === 'canyon') { towers(30, 3, 8, 5, 15, 'mesa'); floats(6, 'mesa'); poles(24, 3, 7, 0.5, 0.8, 1.6, 2.4, 1.4); }
  if (theme === 'city') { for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) { if (Math.abs(gx) + Math.abs(gz) < 1 || Rn() < 0.14) continue; const x = gx * 21 + rand(-2, 2), z = gz * 21 + rand(-2, 2), w = rand(3.5, 6.5), d = rand(3.5, 6.5), h = Math.abs(gx) + Math.abs(gz) < 3 ? rand(4, 8) : rand(6, 20); spots.push({ x, z, r: Math.hypot(w, d) }); box(x, z, w, d, Math.min(-2, low(x, z, w, d) - 2), h, 'building'); } poles(30, 5, 7, 0.22, 0.28, 0, 0, 0.3, 2); }
  }
  if (clear) {
    const hit = (x0, x1, z0, z1) => clear.some(c => Math.hypot(clamp(c.x, x0, x1) - c.x, clamp(c.z, z0, z1) - c.z) < c.r);
    L.boxes = L.boxes.filter(b => !hit(b.x0, b.x1, b.z0, b.z1));
    const keep = L.cyls.map(c => !hit(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r));
    L.cyls = L.cyls.filter((c, i) => keep[i]); L.discs = L.discs.filter((d, i) => keep[i]);
  }
  return L;
}
/* the ground under a point (the same two triangles per square that get drawn) */
function height(L, x, z) {
  const fx = clamp((x + HALF) / CELL, 0, N - 1e-4), fz = clamp((z + HALF) / CELL, 0, N - 1e-4), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, at = (a, b) => L.hills[b * (N + 1) + a];
  return u + v < 1 ? at(i, j) + (at(i + 1, j) - at(i, j)) * u + (at(i, j + 1) - at(i, j)) * v : at(i + 1, j + 1) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - u) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - v);
}
const slopeAt = (L, x, z) => [(height(L, x + 0.6, z) - height(L, x - 0.6, z)) / 1.2, (height(L, x, z + 0.6) - height(L, x, z - 0.6)) / 1.2];
/* the highest thing you can stand on at or below y */
function floorAt(L, x, z, y) {
  let f = height(L, x, z), flat = false;
  for (const b of L.boxes) if (x > b.x0 - R * 0.6 && x < b.x1 + R * 0.6 && z > b.z0 - R * 0.6 && z < b.z1 + R * 0.6 && b.y1 <= y + 0.45 && b.y1 > f) { f = b.y1; flat = true; }
  for (const d of L.discs) if (d.y <= y + 0.45 && d.y > f && Math.hypot(x - d.x, z - d.z) < d.r) { f = d.y; flat = true; }
  return { y: f, flat };
}
const headIn = (L, x, y, z) => L.boxes.some(b => x > b.x0 - R + 0.01 && x < b.x1 + R - 0.01 && z > b.z0 - R + 0.01 && z < b.z1 + R - 0.01 && y < b.y0 - 0.01 && y + H > b.y0 + 0.03);
/* keep whichever half of a step does not climb, so you slide along the edge instead of sticking to it */
function noHigher(L, p, x, z) {
  const h = height(L, x, z) + 1e-4;
  if (height(L, p[0], z) <= h) p[2] = z; else if (height(L, x, p[2]) <= h) p[0] = x; else { p[0] = x; p[2] = z; }
}
/* is there room to stand with your feet at this height */
const roomAbove = (L, x, top, z) => !L.boxes.some(b => x > b.x0 - R + 0.05 && x < b.x1 + R - 0.05 && z > b.z0 - R + 0.05 && z < b.z1 + R - 0.05 && b.y0 < top + H && b.y1 > top + 0.45);
/* push out of everything solid sideways; remembers the wall touched: normal and how high it goes */
function pushOut(L, p, was) {          /* was: where he was an instant ago */
  let wall = null; const [x, y, z] = p, hit = (nx, nz, top, arena) => { if (!wall || top > wall.top) wall = { n: [nx, nz], top, arena: !!arena }; };
  const lim = HALF - R;
  if (p[0] > lim) { p[0] = lim; hit(-1, 0, WALL, true); } if (p[0] < -lim) { p[0] = -lim; hit(1, 0, WALL, true); }
  if (p[2] > lim) { p[2] = lim; hit(0, -1, WALL, true); } if (p[2] < -lim) { p[2] = -lim; hit(0, 1, WALL, true); }
  if (L.spire && y < L.spire.top - 6) {          /* (above that the summit cap is solid by itself) */ const d = Math.hypot(p[0], p[2]), min = L.spire.rad(y, Math.atan2(p[2], p[0])) + R; if (d < min) { const k = d > 1e-4 ? min / d : 1; p[0] = d > 1e-4 ? p[0] * k : min; p[2] *= k; } }
  for (const b of L.boxes) {
    if (y >= b.y1 - 0.05 || y + H <= b.y0) continue;
    /* dipping a little into the top you are landing on: that is a landing, not a reason to be thrown off the side */
    if (y >= b.y1 - 0.45 && p[0] > b.x0 && p[0] < b.x1 && p[2] > b.z0 && p[2] < b.z1) continue;
    const dx0 = p[0] - (b.x0 - R), dx1 = (b.x1 + R) - p[0], dz0 = p[2] - (b.z0 - R), dz1 = (b.z1 + R) - p[2];
    if (dx0 <= 0 || dx1 <= 0 || dz0 <= 0 || dz1 <= 0) continue;
    if (was) {
      const over = was[0] > b.x0 - R + 1e-6 && was[0] < b.x1 + R - 1e-6 && was[2] > b.z0 - R + 1e-6 && was[2] < b.z1 + R - 1e-6, clear = !over || was[1] >= b.y1 - 0.45 || was[1] + H <= b.y0 + 0.02;
      /* rising into something: you stop there, rather than being snapped down below it */
      if (over && was[1] + H <= b.y0 + 0.02 && p[1] > was[1]) { p[1] = was[1]; pushOut.bonk = true; continue; }
      /* suddenly deep inside something you were clear of (your head under a low ledge): stay where you were. Never
         throw him out of the far side */
      if (clear && Math.min(dx0, dx1, dz0, dz1) > 0.3) { const mx = was[0] - p[0], mz = was[2] - p[2]; p[0] = was[0]; p[2] = was[2]; if (mx || mz) { if (Math.abs(mx) > Math.abs(mz)) hit(Math.sign(mx), 0, b.y1); else hit(0, Math.sign(mz), b.y1); } continue; }
    }
    /* coming up into the underside of a floating slab: you bump your head (the computer players still use the old rule) */
    if (!was && b.y0 > y && y + H - b.y0 < 0.6 && b.y0 - H >= height(L, p[0], p[2])) { p[1] = b.y0 - H; pushOut.bonk = true; continue; }
    if (was && b.y0 > y && was[0] > b.x0 - R && was[0] < b.x1 + R && was[2] > b.z0 - R && was[2] < b.z1 + R) {          /* under it already: it is a ceiling, never a wall */
      if (b.y0 - H >= height(L, p[0], p[2])) p[1] = b.y0 - H;
      else if (height(L, p[0], p[2]) > height(L, was[0], was[2]) + 1e-4) noHigher(L, p, was[0], was[2]);          /* no room to duck: no further uphill, though you can always go back */
      pushOut.bonk = true; continue;
    }
    const m = Math.min(dx0, dx1, dz0, dz1);
    if (m === dx0) { p[0] = b.x0 - R; hit(-1, 0, b.y1); } else if (m === dx1) { p[0] = b.x1 + R; hit(1, 0, b.y1); } else if (m === dz0) { p[2] = b.z0 - R; hit(0, -1, b.y1); } else { p[2] = b.z1 + R; hit(0, 1, b.y1); }
  }
  for (const c of L.cyls) {
    if (y >= c.y1 || y + H <= c.y0) continue;
    const dx = p[0] - c.x, dz = p[2] - c.z, d = Math.hypot(dx, dz), min = c.r + R;
    if (d >= min) continue;
    const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; p[0] = c.x + nx * min; p[2] = c.z + nz * min; hit(nx, nz, c.y1 + 0.6);
  }
  return wall;
}

/* ---------- the monkey ---------- */
function newPlayer(pos) { return { pos: pos.slice(), vel: [0, 0, 0], face: 0, grounded: true, coyote: 0, buffer: 0, sliding: false, wall: null, climbing: false, stick: 0, noGrab: 0, flip: 0, stride: 0, airT: 0, jumpHeld: false, slideHeld: false, boostCool: 0, turn: 0, lock: 0, grip: 100, pull: 0, mantle: null, spent: false, slideSpent: false, roll: 0, rollCool: 0, rollV: 0, rollDir: [0, -1], airRolled: false, rollHeld: false, hurt: 0 }; }
/* knocked flying: no control for a moment */
function fling(G, vx, vy, vz, time) { const p = G.p; p.vel = [vx, vy, vz]; p.hurt = time; p.grounded = false; p.coyote = 0; p.climbing = false; p.mantle = null; p.sliding = false; p.roll = 0; p.noGrab = time; p.pos[1] += 0.15; p.face = Math.atan2(vx, vz); }
/* THE PEAK: a great crag of rock hundreds of metres high. Its sides bulge and bite in as they please, and three rough
   ways of loose rocks wander up it, turning back on themselves. No safety net. rad(y, a) is how thick it is at a height
   and a bearing */
const TOP = 460, CAP = 12, WAYS = 3, ZONES = [115, 230, 345], WIDE = 0.48;          /* WIDE: how far to each side of its face a way strays (radians) */
const base = y => CAP + 56 * Math.pow(clamp(1 - y / TOP, 0, 1), 0.92);
function crag(R) {
  const p = Array.from({ length: 6 }, () => R() * 6.283);
  return (y, a) => { const k = clamp((TOP - 8 - y) / 40, 0, 1) * (3 + 5 * clamp(1 - y / TOP, 0, 1)); return base(y) + k * (Math.sin(a * 3 + p[0] + Math.sin(y * 0.021 + p[1]) * 1.6) * 0.62 + Math.sin(a * 5 + p[2] - y * 0.034) * 0.34 + Math.sin(a * 8 + p[3] + y * 0.09) * 0.14 + Math.sin(y * 0.055 + p[4] + a * 2) * 0.3); };
}
/* a mountain with no blocked face anywhere: roll until one comes up clean */
function peakMap(seed) {
  let best = null;
  for (let k = 0; k < 40; k++) { const L = rollPeak(seed + k * 7919, k === 39); if (L && (!best || L.blocked < best.blocked)) best = L; if (best && !best.blocked) break; }
  best.seed = seed; return best;
}
function rollPeak(seed, last) {
  const R = rng(seed * 7919 + 17), rand = (a, b) => a + R() * (b - a);
  /* three great shoulders stand out between the climbing faces, each rising to a peak of its own, so it is a mountain
     and not a chimney. They are part of the rock: rad says where it is, for your feet and for the picture alike */
  const s0 = R() * 6.283, shoulders = [0, 1, 2].map(k => ({ a: s0 + (k + 0.5) * 6.283 / 3 + (R() - 0.5) * 0.2, out: 28 + R() * 26, high: 190 + R() * 190, wide: 0.45 + R() * 0.12 }));
  const rough = crag(R), rad = (y, a) => { let r = rough(y, a); for (const q of shoulders) { if (y >= q.high) continue; const d = Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) / q.wide; if (d < 1) { const k = 1 - y / q.high; r += q.out * Math.pow(k, 0.55) * Math.pow(1 - d * d, 1.4) * (1 + Math.sin(y * 0.11 + q.a * 7) * 0.12); } } return r; };
  const L = { seed, theme: 'jungle', map: 'jungle', mountain: true, hills: new Float32Array((N + 1) * (N + 1)), boxes: [], cyls: [], discs: [], grav: 1, drag: 1, lava: null, water: null, shape: 'mountain', marks: [], wonders: [], sights: [], pads: [], zips: [], vines: [], spire: { top: TOP, rad, shoulders }, route: [], starts: [] };
  const lumps = Array.from({ length: 70 }, () => { const a = rand(0, 6.283), q = rand(175, 265); return { x: Math.cos(a) * q, z: Math.sin(a) * q, r: rand(16, 40), h: rand(5, 26) }; });
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL, out = clamp((Math.hypot(x, z) - 150) / 30, 0, 1); let y = 0;
    for (const b of lumps) { const q = Math.hypot(x - b.x, z - b.z) / b.r; if (q < 1) { const s = 1 - q * q; y += b.h * s * s; } }
    L.hills[j * (N + 1) + i] = clamp(y * out, 0, 60);
  }
  ease(L.hills);
  /* would a rock here sit in another one's headroom? Level with it is fine, far above or below is fine */
  /* rocks and climbing spaces are filed by height, so each new rock is only checked against its neighbours */
  const file = () => { const bins = []; return { add(o, n) { const k = Math.max(0, o.y1 / 16 | 0); (bins[k] || (bins[k] = [])).push([o, n]); }, cut(n) { for (const l of bins) if (l) while (l.length && l[l.length - 1][1] >= n) l.pop(); }, some(y0, y1, test) { for (let k = Math.max(0, (y0 - 14) / 16 | 0), end = Math.max(0, (y1 + 14) / 16 | 0); k <= end; k++) { const l = bins[k]; if (l) for (let i = 0; i < l.length; i++) if (test(l[i][0], l[i][1])) return true; } return false; } }; };
  const rocksBy = file(), colsBy = file();
  const clash = (b, but, but2) => rocksBy.some(b.y0, b.y1, o => o !== but && o !== but2 && b.x0 < o.x1 + 0.7 && b.x1 > o.x0 - 0.7 && b.z0 < o.z1 + 0.7 && b.z1 > o.z0 - 0.7 && Math.abs(b.y1 - o.y1) > 0.45 && b.y0 < o.y1 + 3.7 && o.y0 < b.y1 + 3.7);
  const cols = [], meets = (b, c) => b.x0 < c.x1 && b.x1 > c.x0 && b.z0 < c.z1 && b.z1 > c.z0 && b.y0 < c.y1 && b.y1 > c.y0 + 0.6;
  /* a face to climb starts a step out from where you stand, or you would walk underneath it */
  const apart = (c, p) => Math.max(Math.abs(c.x - p.x), Math.abs(c.z - p.z)) > c.half + p.half + 0.9;
  /* near enough to make it from one to the other */
  const within = (c, p) => Math.hypot(c.x - p.x, c.z - p.z) <= c.half + p.half + (c.kind === 'wall' || c.kind === 'gap' ? 6.5 : 5.3);
  const column = (c, p) => { if (!p || c.y - p.y < 2.2) return null; const dx = p.x - c.x, dz = p.z - c.z, onX = Math.abs(dx) > Math.abs(dz), e = c.half + 1.1, x = c.x + (onX ? Math.sign(dx) * e : clamp(dx, -c.half * 0.5, c.half * 0.5)), z = c.z + (onX ? clamp(dz, -c.half * 0.5, c.half * 0.5) : Math.sign(dz) * e); return { x0: x - 1.3, x1: x + 1.3, z0: z - 1.3, z1: z + 1.3, y0: p.y, y1: c.y + 0.4 }; };
  /* how far out a rock must sit so the mountain does not swallow the top of it */
  const reachAt = (y, a, half, below) => { let m = 0; const w = (half + 2) / base(y); for (let i = -1; i <= 1; i += 0.5) for (const h of [-below, -below * 0.66, -below * 0.33, 0, 1.5, 3]) m = Math.max(m, rad(y + h, a + i * w)); return m; };
  /* every screen must build the very same mountain, and their sums differ in the last decimal places: so round */
  const snap = v => Math.round(v * 100) / 100;
  const rock = (x, z, half, y, deep, kind) => ({ x0: x - half, x1: x + half, z0: z - half, z1: z + half, y0: y - deep, y1: y, kind: 'hidden', rock: kind });
  const first = R() < 0.5 ? -1 : 1;
  for (let way = 0; way < WAYS; way++) {
    /* build it, look it over, and throw it away if any face on it is blocked */
    const r0 = L.route.length, b0 = L.boxes.length, c0 = cols.length, starts0 = L.starts.length; let kept = null;
    for (let attempt = 0; attempt < 30; attempt++) {
    L.route.length = r0; L.boxes.length = b0; cols.length = c0; L.starts.length = starts0; rocksBy.cut(b0); colsBy.cut(c0);
    let a = s0 + way * 6.283 / WAYS, y = 0, dir = first, prev = null, prevBox = null, n = 0; L.starts.push(a);
    const add = (cand) => { const col = column(cand, prev); if (col) { colsBy.add(col, cols.length); cols.push(col); } const node = { x: cand.x, y: cand.y, z: cand.z, half: cand.half, kind: cand.kind, way, next: -1 }; if (prev) prev.next = L.route.length; else L.starts[way] = L.route.length; L.route.push(node); rocksBy.add(cand.box, L.boxes.length); L.boxes.push(cand.box); prev = node; prevBox = cand.box; a = cand.a; y = cand.y; n++; };
    const make = (kind, rise, step, d, out) => {
      const half = snap(kind === 'rest' ? 3.8 : kind === 'wall' ? rand(2.4, 2.8) : rand(2.1, 3)), y2 = snap(y + rise);
      const a2 = a + d * (step + (prev && prev.half > 3.5 ? 1.5 : 0)) / (base(y2) + 4), q = snap(reachAt(y2, a2, half, Math.max(1, rise)) + half + 0.4 + out), x = snap(Math.cos(a2) * q), z = snap(Math.sin(a2) * q);
      return { x, y: y2, z, a: a2, half, kind, step, box: rock(x, z, half, y2, kind === 'wall' ? Math.max(1.8, rise - 0.8) : rand(1.6, 2.1), kind) };
    };
    const off = c => !prev ? 0 : Math.hypot(c.x - prev.x, c.z - prev.z);
    add(make('hop', 1.3, 0, dir, 0));
    /* each way runs across its own face of the mountain, climbs a tall rock, and runs back over itself. Near the top all
       three wind round the same way, which keeps them clear of each other */
    /* each way keeps to its own face of the mountain and goes UP it, zigzagging as it likes: a few rocks to one side,
       then back. Nothing ever goes round. A turn comes only off the top of a climb, and starts with another, so the
       way back never hangs over the way there */
    const home = a, lean = () => (a - home) * dir;
    let run = 0, len = 1 + (R() * 3 | 0), camp = 0;
    while (y < TOP - 16) {
      const want = run >= len || lean() > WIDE, turn = want && prev.kind === 'wall';
      if (turn) { dir = -dir; run = 0; len = 1 + (R() * 4 | 0); }
      let got = null, spare = null;
      for (let t = 0; t < 70 && !got; t++) {
        const rest = (ZONES[camp] && y > ZONES[camp] - 3 || n % 19 === 18) && run > 0 && !want && t < 20;
        const k = rest ? 'rest' : turn || (want && t < 50) || run === 0 ? 'wall' : R() < 0.45 ? 'wall' : R() < 0.2 ? 'gap' : 'hop';
        const c = make(k, k === 'wall' ? rand(4.6, 7.4) : k === 'gap' ? rand(0.2, 0.7) : k === 'rest' ? 1 : rand(1, 1.8), k === 'wall' ? rand(6.6, 8.4) : k === 'gap' ? rand(8.4, 9.8) : k === 'rest' ? 7.4 : rand(6, 8), dir, t > 6 ? rand(0, 3.2) : R() * R() * 2.2);
        const d = off(c), good = (k === 'wall' ? apart(c, prev) : d > c.half + prev.half - 0.8) && within(c, prev);
        if (!spare || (good && !spare.good)) { spare = c; spare.good = good; }
        const col = column(c, prev);
        if (good && !clash(c.box, prevBox) && !colsBy.some(c.box.y0, c.box.y1, o => meets(c.box, o)) && !(col && rocksBy.some(col.y0, col.y1, o => o !== prevBox && meets(o, col)))) got = c;
      }
      add(got || spare); if (ZONES[camp] && y >= ZONES[camp] - 2) { prev.camp = true; camp++; } if (!got) L.tight = (L.tight || 0) + 1;
      run++;
    }
    /* the last pitch: round to its own face of the summit, then straight up it */
    const face = Math.round(home / 1.5708) * 1.5708, near = () => face + (a < face ? -0.36 : 0.36);
    for (let guard = 0; (Math.abs(near() - a) > 0.1 || y < TOP - 12) && guard < 14; guard++) { const tall = y < TOP - 12, d = Math.sign(near() - a) || 1; add(make(tall ? 'wall' : 'hop', tall ? Math.min(6, TOP - 10 - y) : clamp(TOP - 10 - y, 0, 1.6), tall ? 7.6 : Math.max(5.6, Math.min(7, Math.abs(near() - a) * (base(y) + 4))), d, 0)); }
    const q = CAP + 3.1, x = Math.round(Math.cos(face)) * q, z = Math.round(Math.sin(face)) * q, py = TOP - 4.6;
    add({ x, y: py, z, a: face, half: 2.6, kind: 'wall', box: rock(x, z, 2.6, py, Math.max(3.5, py - y + 3), 'wall') });          /* reaches well down: no sailing underneath it */
    let bad = 0;
    for (let i = r0; i < L.route.length; i++) { const box = L.boxes[i], under = i > r0 ? L.boxes[i - 1] : null, col = i > r0 ? column(L.route[i], L.route[i - 1]) : null; if ((col && rocksBy.some(col.y0, col.y1, o => o !== box && o !== under && meets(o, col))) || clash(box, under, L.boxes[i + 1]) || colsBy.some(box.y0, box.y1, (o, n) => n < c0 && meets(box, o)) || i > r0 && L.route[i].y - L.route[i - 1].y > 2.2 && !apart(L.route[i], L.route[i - 1]) || i > r0 && !within(L.route[i], L.route[i - 1])) bad++; if (kept && bad >= kept.bad && bad > 0 && i > r0 + 60) break; }
    if (!kept || bad < kept.bad) kept = { bad, route: L.route.slice(r0), boxes: L.boxes.slice(b0), cols: cols.slice(c0), start: L.starts[way] };
    if (!bad) break;
    }
    L.route.length = r0; L.boxes.length = b0; cols.length = c0; rocksBy.cut(b0); colsBy.cut(c0); L.route.push(...kept.route); for (const o of kept.boxes) { rocksBy.add(o, L.boxes.length); L.boxes.push(o); } for (const o of kept.cols) { colsBy.add(o, cols.length); cols.push(o); } L.starts[way] = kept.start; L.blocked = (L.blocked || 0) + kept.bad;
    if (kept.bad && !last) return null;          /* a way that will not come clean: throw the whole mountain back */
  }
  const top = L.route.length; for (let way = 0; way < WAYS; way++) { const end = way < WAYS - 1 ? L.starts[way + 1] - 1 : top - 1; L.route[end].next = top; }
  L.boxes.push({ x0: -CAP, x1: CAP, z0: -CAP, z1: CAP, y0: TOP - 3.8, y1: TOP, kind: 'hidden', rock: 'summit' });
  L.route.push({ x: 0, y: TOP, z: 0, half: CAP, kind: 'summit', way: 0, next: -1 });
  /* what each zone has on it. Jungle: bouncy mushrooms under tall faces. Everywhere: some faces have a vine or a rope,
     which is quicker to climb. Black rock: lava vents. Picked by counting, so they do not disturb the roll of the rocks */
  L.vents = [];
  L.route.forEach((w, i) => {
    const to = L.route[w.next]; if (!to) return;
    if (to.kind === 'wall' && (i * 7) % 10 < 3) to.vine = true;
    const from = L.route.find(o => o.next === i), ahead = from && (to.x - w.x) * (w.x - from.x) + (to.z - w.z) * (w.z - from.z) > 0;          /* not where the way doubles back: there is rock overhead */
    if (w.y < ZONES[0] - 8 && ahead && to.kind === 'wall' && to.y - w.y > 4.4 && i % 2 === 1) { const d = Math.hypot(to.x - w.x, to.z - w.z) || 1, q = Math.max(0, w.half - 1.6); const px = w.x - (to.x - w.x) / d * q * 0.4 - (to.z - w.z) / d * q, pz = w.z - (to.z - w.z) / d * q * 0.4 + (to.x - w.x) / d * q, up = Math.sqrt(72 * (to.y - w.y + 2.2)), air = up / 34 + Math.sqrt(4.4 / 40);
      const pad = { x: px, y: w.y, z: pz, up, vx: (to.x - px) / air, vz: (to.z - pz) / air, on: i, to: [to.x, to.y, to.z] }; L.pads.push(pad); }          /* sprung up and over onto the top */
    if (w.y > ZONES[1] + 6 && w.y < ZONES[2] - 6 && !w.camp && i % 6 === 2) { const out = Math.hypot(w.x, w.z) || 1; L.vents.push({ x: w.x + w.x / out * (w.half - 1), y: w.y, z: w.z + w.z / out * (w.half - 1), at: (i * 1.7) % 7 }); }
  });
  /* jungle round the foot */
  for (let i = 0; i < 380; i++) { const t = rand(0, 6.283), q = rand(152, 262), x = Math.cos(t) * q, z = Math.sin(t) * q, gy = height(L, x, z), giant = i % 23 === 0, h = giant ? rand(16, 24) : rand(5, 10), r = giant ? rand(1.4, 1.9) : rand(0.5, 0.85); L.cyls.push({ x, z, r, y0: gy - 2, y1: gy + h }); L.discs.push({ x, z, r: giant ? rand(6, 8) : rand(2, 3.4), y: gy + h + 0.6, depth: 1.4 }); }
  return L;
}
function createGame(seed, theme) {
  const L = peakMap(seed || 1);
  return { L, t: 0, events: [], p: newPlayer([80, 0, 0]) };
}
/* inp: mx mz (stick, forward is mz), yaw (camera), jump, slide */
function step(G, inp, dt) {
  const p = G.p, L = G.L, v = p.vel; G.t += dt;
  if (p.boostT > 0) { p.boostT -= dt; if (p.boostT <= 0) p.boost = 1; }
  if (p.jet > 0) p.jet = Math.max(0, p.jet - dt);
  if (p.jumpT > 0) { p.jumpT -= dt; if (p.jumpT <= 0) p.jumpMul = 1; }
  if (p.gravT > 0) { p.gravT -= dt; if (p.gravT <= 0) p.gravMul = 1; }
  if (p.climbT > 0) { p.climbT -= dt; if (p.climbT <= 0) p.climbMul = 1; }
  if (p.slideT > 0) { p.slideT -= dt; if (p.slideT <= 0) p.slideMul = 1; }
  if (p.airT2 > 0) p.airT2 -= dt; if (p.grounded || p.climbing) p.again = false;
  if (p.stuck > 0) { p.stuck = Math.max(0, p.stuck - dt); inp = { yaw: inp.yaw }; v[0] = v[2] = 0; }
  if (p.hurt > 0) { p.hurt = Math.max(0, p.hurt - dt); inp = { yaw: inp.yaw }; p.lock = Math.max(p.lock, 0.03); if (p.grounded) { const k = Math.exp(-4 * dt); v[0] *= k; v[2] *= k; } }
  const say = (k, more) => G.events.push(Object.assign({ k }, more));
  /* riding a zipline: hang on until the far end, or jump off */
  if (p.zip) {
    const z = p.zip; z.t += dt * (z.pace || 24) / z.len; const k = Math.min(1, z.t);
    for (let i = 0; i < 3; i++) p.pos[i] = z.a[i] + (z.b[i] - z.a[i]) * k - (i === 1 ? 1.9 - Math.sin(k * Math.PI) * (z.arc || 0) : 0);
    p.pos[1] = Math.max(p.pos[1], height(L, p.pos[0], p.pos[2])); p.vel = [(z.b[0] - z.a[0]) / z.len * 24, 0, (z.b[2] - z.a[2]) / z.len * 24]; p.face = Math.atan2(-p.vel[0], -p.vel[2]); p.grounded = false; p.airT = 0;
    const off = !!inp.jump && !p.jumpHeld && !z.arc; p.jumpHeld = !!inp.jump;
    if (k >= 1 || off) { p.zip = null; p.zipCool = 1.2; const k2 = z.soft ? 0.04 : 0.6; p.vel = [p.vel[0] * k2, off ? 9 : 3, p.vel[2] * k2]; }
    return;
  }
  p.zipCool = Math.max(0, (p.zipCool || 0) - dt); p.padCool = Math.max(0, (p.padCool || 0) - dt); p.vineCool = Math.max(0, (p.vineCool || 0) - dt);
  if (p.hurt <= 0 && !p.climbing && !p.mantle) {
    if (p.padCool <= 0) for (const q of L.pads || []) if (Math.hypot(p.pos[0] - q.x, p.pos[2] - q.z) < 1.7 && p.pos[1] - q.y < 0.9 && p.pos[1] - q.y > -0.5) { if (q.to) { const a = [q.x, q.y + 1.9, q.z], b = [q.to[0], q.to[1] + 1.95, q.to[2]]; p.padCool = 1.2; p.zip = { a, b, t: 0, len: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, soft: true, pace: 17, arc: 3.4 }; p.face = Math.atan2(a[0] - b[0], a[2] - b[2]); p.grounded = false; p.sliding = false; p.roll = 0; say('pad', { pos: [q.x, q.y, q.z] }); break; }          /* a fixed flight: it always sets you down where it says */
      p.padCool = 0.7; v[1] = q.up || 22; if (q.vx !== undefined) { v[0] = q.vx; v[2] = q.vz; p.lock = 0.5; p.face = Math.atan2(-q.vx, -q.vz); } p.grounded = false; p.coyote = 0; p.sliding = false; p.airRolled = false; say('pad', { pos: [q.x, q.y, q.z] }); break; }
    if (p.zipCool <= 0) for (const z of L.zips || []) for (const [a, b] of [[z.a, z.b], [z.b, z.a]]) if (!p.zip && Math.hypot(p.pos[0] - a[0], p.pos[2] - a[2]) < 1.6 && Math.abs(p.pos[1] - (a[1] - 2.2)) < 2) { p.zip = { a, b, t: 0, len: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1 }; say('zip'); }
    if (p.vineCool <= 0 && !p.grounded) for (const q of L.vines || []) if (Math.hypot(p.pos[0] - q.x, p.pos[2] - q.z) < 1.7 && p.pos[1] < q.y && p.pos[1] > q.y - 3.4) { p.vineCool = 1; const fx = -Math.sin(p.face), fz = -Math.cos(p.face); v[0] = fx * 20; v[2] = fz * 20; v[1] = 13; p.airRolled = false; p.flip = 0.45; say('vine'); break; }
    if (p.zip) return;
  }
  const jumpP = !!inp.jump && !p.jumpHeld, slideP = !!inp.slide && !p.slideHeld; p.jumpHeld = !!inp.jump; p.slideHeld = !!inp.slide;
  const sy = Math.sin(inp.yaw || 0), cy = Math.cos(inp.yaw || 0);
  let wx = -sy * (inp.mz || 0) + cy * (inp.mx || 0), wz = -cy * (inp.mz || 0) - sy * (inp.mx || 0); let wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; wl = 1; }
  p.buffer = jumpP ? M.buffer : Math.max(0, p.buffer - dt);
  p.noGrab = Math.max(0, p.noGrab - dt); p.lock = Math.max(0, p.lock - dt); p.boostCool = Math.max(0, p.boostCool - dt); p.turn = 0; p.flip = Math.max(0, p.flip - dt);

  /* hauling yourself over the edge: up on your arms, then a knee over */
  if (p.mantle) {
    const m = p.mantle; m.t = Math.min(1, m.t + dt / m.time);
    const up = clamp(m.t / 0.7, 0, 1), over = clamp((m.t - 0.4) / 0.6, 0, 1), ease = k => k * k * (3 - 2 * k);
    p.pos[1] = m.y0 + (m.top + 0.02 - m.y0) * ease(up); p.pos[0] = m.x0 - m.n[0] * 1.15 * ease(over); p.pos[2] = m.z0 - m.n[1] * 1.15 * ease(over);
    p.pos[1] = Math.max(p.pos[1], height(L, p.pos[0], p.pos[2])); v[0] = v[1] = v[2] = 0; p.airT = 0;          /* (a hillside can be higher than the ledge) */
    if (m.t >= 1) { p.mantle = null; p.grounded = true; p.coyote = M.coyote; }
    return;
  }

  /* dodge roll: a quick tumble where you push, or straight ahead. Once on the ground, or once per jump */
  const rollP = !!inp.roll && !p.rollHeld; p.rollHeld = !!inp.roll;
  p.roll = Math.max(0, p.roll - dt); p.rollCool = Math.max(0, p.rollCool - dt);
  if (rollP && !p.climbing && p.rollCool <= 0 && (p.grounded || !p.airRolled)) {
    p.rollDir = wl > 0.2 ? [wx / wl, wz / wl] : [-Math.sin(p.face), -Math.cos(p.face)];
    p.rollV = clamp(Math.hypot(v[0], v[2]) + 3, M.rollV, M.slideMax); p.roll = M.rollT; p.rollCool = M.rollT + M.rollCool; p.sliding = false; p.slideSpent = true; p.lock = 0;          /* no sliding out of a roll unless you press slide again */

    p.face = Math.atan2(-p.rollDir[0], -p.rollDir[1]); if (!p.grounded) { p.airRolled = true; v[1] = Math.max(v[1], 4); }
    say('roll');
  }

  /* sliding: hold it, and hills pull you */
  if (p.grounded && inp.slide && p.roll <= 0) {
    const s = Math.hypot(v[0], v[2]), [gx, gz] = slopeAt(L, p.pos[0], p.pos[2]);
    /* a steep drop under you keeps a slide going (or starts one) however slow you are */
    const downhill = !floorAt(L, p.pos[0], p.pos[2], p.pos[1] + 0.1).flat && Math.hypot(gx, gz) > 0.22 && v[0] * gx + v[2] * gz <= 0.01;
    if (!p.sliding) {
      if (downhill || (!p.slideSpent && s >= M.slideMin + 1 && wl > 0.1)) { p.sliding = true; p.slideSpent = false; if (s > 3 && s < M.slideMax && p.boostCool <= 0) { const k = (s + M.slideBoost) / s; v[0] *= k; v[2] *= k; p.boostCool = 0.9; say('boost'); } say('slide'); }
      else p.slideSpent = true;          /* too slow: you stay on your feet until you press again */
    } else if ((s < M.slideMin || wl < 0.1) && !downhill) { p.sliding = false; p.slideSpent = true; say('slideEnd'); }
  } else if (!inp.slide) { p.sliding = false; p.slideSpent = false; }

  if (p.climbing) {
    /* hand over hand: reach up (no movement), then heave (all of it) */
    const w = p.wall, into = -(wx * w.n[0] + wz * w.n[1]), tired = p.grip < 28;
    v[0] = -w.n[0] * 2; v[2] = -w.n[1] * 2; v[1] = 0;
    const along = wx * -w.n[1] + wz * w.n[0], moving = into > 0.25 || Math.abs(along) > 0.4;
    if (moving) {
      const was = p.pull % 1; p.pull += M.pulls * (tired ? 0.65 : 1) * (inp.sprint ? 1.35 : 1) * dt; const k = p.pull % 1;
      if (was < 0.35 && k >= 0.35) say('pull', { tired });
      const heave = 0.35 + (k < 0.35 ? 0 : Math.sin((k - 0.35) / 0.65 * Math.PI) * 1.57);      /* surges with each pull, never stops dead; averages 1 */
      if (into > 0.25) v[1] = M.climb * heave * (tired ? 0.8 : 1) * (inp.sprint ? 1.3 : 1) * (p.climbMul || 1);
      v[0] += -w.n[1] * along * 3 * heave; v[2] += w.n[0] * along * 3 * heave;
    } else if (into < -0.6) v[1] = -4;
    const before = p.grip; p.grip -= (moving ? M.drain * (inp.sprint ? 1.7 : 1) : into < -0.6 ? 2 : M.hang) * dt;
    if (before >= 28 && p.grip < 28) say('tired');
    p.face = Math.atan2(w.n[0], w.n[1]);
    if (p.grip <= 0 || slideP) { if (p.grip <= 0) { p.grip = 0; p.spent = true; say('slip'); } p.climbing = false; p.noGrab = 0.4; v[0] = w.n[0] * 2; v[2] = w.n[1] * 2; }
  } else if (p.roll > 0) {
    p.rollV = Math.max(M.run, p.rollV - 14 * dt); v[0] = p.rollDir[0] * p.rollV; v[2] = p.rollDir[1] * p.rollV;
  } else if (p.grounded && p.sliding) {
    const [gx, gz] = slopeAt(L, p.pos[0], p.pos[2]), flat = floorAt(L, p.pos[0], p.pos[2], p.pos[1]).flat;
    if (!flat) { v[0] -= gx * M.gravity * 1.25 * dt; v[2] -= gz * M.gravity * 1.25 * dt; }
    const s = Math.hypot(v[0], v[2]);
    if (s > 0.01) {          /* steer without losing speed, and slowly run out of it on the flat */
      p.turn = wl > 0.1 ? (v[2] * wx - v[0] * wz) / s : 0;       /* how hard you are carving, for the lean */
      let dx = v[0] / s + wx * M.slideTurn * dt, dz = v[2] / s + wz * M.slideTurn * dt; const n = Math.hypot(dx, dz) || 1, next = clamp(s + ((p.slideMul || 1) - 1) * 6 * dt - M.slideDrag * L.drag * dt, 0, M.slideMax);
      v[0] = dx / n * next; v[2] = dz / n * next; p.face = Math.atan2(-v[0], -v[2]);
    }
  } else if (p.lock <= 0) {          /* just after a wall kick the stick waits, so the kick is never cancelled */
    const acc = (p.grounded ? (wl > 0.05 ? M.accel : M.friction * L.drag * L.drag) : M.air) * dt, speed = Math.hypot(v[0], v[2]);
    /* in the air you keep speed you earned from a slide; the stick only turns it */
    const pace = (inp.sprint ? M.sprint : M.run) * (p.boost || 1) * (p.quick || 1), top = p.grounded ? pace : Math.max(pace, speed);
    if (wl > 0.05 && speed > 3) {
      /* a gentle turn swings your speed round; a sharp about-face still skids and goes */
      const have = Math.atan2(v[2], v[0]), gap = Math.atan2(Math.sin(Math.atan2(wz, wx) - have), Math.cos(Math.atan2(wz, wx) - have));
      if (Math.abs(gap) < 2.2) { const a = have + gap * (1 - Math.exp(-(p.grounded ? M.turn : M.airTurn) * dt)); v[0] = Math.cos(a) * speed; v[2] = Math.sin(a) * speed; }
    }
    if (p.grounded || wl > 0.05) { const dx = wx * top - v[0], dz = wz * top - v[2], d = Math.hypot(dx, dz); if (d <= acc) { v[0] = wx * top; v[2] = wz * top; } else { v[0] += dx / d * acc; v[2] += dz / d * acc; } }
    if (wl > 0.15) p.face = Math.atan2(-wx, -wz);
    if (p.grounded && speed > 1) p.stride += Math.min(speed * 0.95, 8 + speed * 0.16) * dt;
  }

  if (p.buffer > 0) {
    if (p.climbing) {          /* kick off the wall */
      const n = p.wall.n; v[0] = n[0] * M.kickOut; v[2] = n[1] * M.kickOut; v[1] = M.kickUp; p.climbing = false; p.noGrab = 0.18; p.lock = 0.22; p.grip = Math.max(0, p.grip - M.kickCost); p.face = Math.atan2(-n[0], -n[1]); p.flip = 0.45; p.buffer = 0; say('kick');
    } else if (p.grounded || p.coyote > 0) { v[1] = (M.jump + (p.sliding ? 1.5 : 0)) * (p.jumpMul || 1); p.grounded = false; p.coyote = 0; p.buffer = 0; p.sliding = false; p.roll = 0; say('jump'); }
    else if (p.airT2 > 0 && !p.again) { v[1] = M.jump * (p.jumpMul || 1); p.again = true; p.buffer = 0; p.flip = 0.45; say('jump'); }
  }

  if (!p.climbing && !p.grounded) { v[1] -= (v[1] > 0 && inp.jump ? M.gravity : M.fall) * L.grav * (p.gravMul || 1) * dt; v[1] = Math.max(v[1], -48); }

  if (p.jet > 0 && inp.jump && !p.climbing) { v[1] = Math.min(Math.max(v[1], -4) + 75 * dt, p.pos[1] - height(L, p.pos[0], p.pos[2]) < 17 ? 10 : 0); p.grounded = false; p.airRolled = false; }          /* hold jump to fly */

  const was = p.grounded, fell = -v[1];
  /* small steps so nothing is ever jumped through */
  const steps = Math.max(1, Math.ceil(Math.hypot(v[0], v[1], v[2]) * dt / 0.25)); let wall = null;
  const fromX = p.pos[0], fromY = p.pos[1], fromZ = p.pos[2];

  for (let i = 0; i < steps; i++) { p.pos[0] += v[0] * dt / steps; p.pos[2] += v[2] * dt / steps; p.pos[1] += v[1] * dt / steps; pushOut.bonk = false; const at = p.pos.slice(); at[0] -= v[0] * dt / steps; at[1] -= v[1] * dt / steps; at[2] -= v[2] * dt / steps; const w = pushOut(L, p.pos, inp.hands ? at : null); if (w) wall = w; if (pushOut.bonk && v[1] > 0) v[1] = 0; }

  const f = floorAt(L, p.pos[0], p.pos[2], p.pos[1] + (was ? 0.3 : Math.max(0, fell * dt)));
  const stick = was && v[1] <= 0.01 ? (p.sliding && Math.hypot(v[0], v[2]) > 25 ? 0.2 : 0.6) : 0;       /* fast slides fly off crests */
  if (p.climbing && v[1] >= 0 && p.pos[1] >= f.y) p.grounded = false;          /* holding the wall between heaves is not standing */
  else if (v[1] <= 0.01 && p.pos[1] <= f.y + stick) { p.pos[1] = f.y; p.grounded = true; v[1] = 0; }
  else if (p.pos[1] < f.y) { p.pos[1] = f.y; p.grounded = true; v[1] = 0; }
  else { if (was && p.sliding && v[1] <= 0) { const [gx, gz] = slopeAt(L, p.pos[0] - v[0] * 0.08, p.pos[2] - v[2] * 0.08); v[1] = Math.max(0, gx * v[0] + gz * v[2]) * 0.8; if (v[1] > 2) say('air'); } p.grounded = false; }

  if (L.lava !== null && p.pos[1] <= L.lava + 0.02 && height(L, p.pos[0], p.pos[2]) < L.lava) { p.pos[1] = L.lava + 0.02; v[1] = 19; p.grounded = false; p.climbing = false; p.sliding = false; p.airRolled = false; say('lava'); }          /* lava flings you back out */

  if (p.grounded) { p.grip = Math.min(M.grip, p.grip + 90 * dt); p.spent = false; p.airRolled = false; if (!was && p.airT > 0.2) say('land', { v: fell }); p.climbing = false; p.coyote = M.coyote; p.airT = 0; }
  else { p.coyote = Math.max(0, p.coyote - dt); p.airT += dt; if (was) p.coyote = M.coyote; }

  /* grab walls: jump at one, or run at it and keep pushing */
  if (wall) {
    const into = -(wx * wall.n[0] + wz * wall.n[1]);
    if (!p.climbing && p.roll <= 0 && !p.spent && p.noGrab <= 0 && into > 0.35 && wall.top > p.pos[1] + 1 && (!p.grounded || (p.stick += dt) > 0.08)) { p.climbing = true; p.wall = wall; p.grounded = false; p.sliding = false; v[1] = 0; p.pos[1] = Math.max(p.pos[1], floorAt(L, p.pos[0], p.pos[2], p.pos[1]).y + 0.35); p.pull = Math.floor(p.pull) + 0.02; say('grab'); }
    else if (p.climbing) p.wall = wall;
    if (p.sliding && into <= 0.35) { const d = v[0] * wall.n[0] + v[2] * wall.n[1]; if (d < 0) { v[0] -= wall.n[0] * d; v[2] -= wall.n[1] * d; } }
  } else p.stick = 0;
  if (p.climbing) {
    /* near the top: haul yourself over. The arena walls have no top you can get onto */
    if (p.pos[1] > p.wall.top - M.reach && !p.wall.arena && inp.hands && !roomAbove(L, p.pos[0] - p.wall.n[0] * 1.15, p.wall.top, p.pos[2] - p.wall.n[1] * 1.15)) v[1] = 0;          /* something hangs over the top: no way up here */
    else if (p.pos[1] > p.wall.top - M.reach && !p.wall.arena) { p.climbing = false; p.noGrab = 0.4; p.mantle = { t: 0, time: 0.2 + 0.07 * clamp(p.wall.top - p.pos[1], 0, 1.4), x0: p.pos[0], y0: p.pos[1], z0: p.pos[2], top: p.wall.top, n: p.wall.n.slice() }; say('over'); }
    else if (p.wall.arena && p.pos[1] > WALL - 1.4) { p.pos[1] = Math.max(WALL - 1.4, p.pos[1] - 5 * dt); v[1] = 0; }          /* eased down, not snapped */
    else if (!wall) p.climbing = false;
  }
  /* rising ground or a fresh hand-hold must not put your head up inside a ledge: you stop short of it instead */
  if (inp.hands && headIn(L, p.pos[0], p.pos[1], p.pos[2]) && !headIn(L, fromX, fromY, fromZ) && height(L, p.pos[0], p.pos[2]) >= height(L, fromX, fromZ)) {          /* downhill is always open: it is the way out */ noHigher(L, p.pos, fromX, fromZ); p.pos[1] = Math.max(fromY, height(L, p.pos[0], p.pos[2])); if (v[1] > 0) v[1] = 0; if (floorAt(L, fromX, fromZ, fromY).y > fromY - 0.05) p.grounded = true; }
}
const API = { TOP, CAP, WAYS, ZONES, base, BEST, newPlayer, fling, makeMap, SHAPES, MARKS, WONDERS, WORLDS, MAPS, LAYOUTS, worldOf, layoutOf, HALF, CELL, N, WALL, M, R, H, rng, makeMap, height, floorAt, createGame, step };
if (typeof module !== 'undefined') module.exports = API; else root.Arena = API;
})(typeof window !== 'undefined' ? window : globalThis);
