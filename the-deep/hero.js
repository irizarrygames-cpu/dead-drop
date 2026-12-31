'use strict';
/* The Deep: the explorers. One soft, boneless blob of a creature in a single colour with a few spots: no clothes, no
   pack, nothing to poke through anything else. Arms and legs grow out of it and bend like dough, it squashes when it
   lands and stretches when it leaps, and the three lights on its top hat show how many knocks it can still take. */
(function (root) {
root.DeepHero = function (K, moves) {
const { probe, cast, ball, part, draw, stream, M, size, move, rx, ry, rz, norm, cross, sub, clamp, mix, smooth, corner } = K;
const W = [1, 1, 1], BLACK = [0.07, 0.05, 0.1], IRIS = [0.2, 0.12, 0.1], BLUSH = [1, 0.45, 0.5];
/* body colour, its shade, and the spots. 1 is the guide (and your buddy) */
const COLOURS = [[[1, 0.66, 0.1], [0.86, 0.45, 0.04], [1, 0.92, 0.5]], [[0.97, 0.93, 0.82], [0.8, 0.7, 0.55], [0.98, 0.55, 0.2]], [[0.42, 0.82, 0.3], [0.24, 0.6, 0.2], [0.82, 1, 0.55]], [[1, 0.47, 0.62], [0.82, 0.28, 0.46], [1, 0.8, 0.86]], [[0.64, 0.46, 0.95], [0.44, 0.28, 0.75], [0.85, 0.76, 1]]];
const at = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const dir = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];

/* the colour of each one's eyes */
const EYES = [[0.16, 0.5, 0.45], [0.28, 0.42, 0.72], [0.6, 0.36, 0.12], [0.45, 0.25, 0.6], [0.2, 0.52, 0.3]];
const LEATHER = [0.46, 0.25, 0.12], SOLE = [0.2, 0.13, 0.11], BRASS = [1, 0.8, 0.28], LACE = [0.95, 0.86, 0.62];
const dim = (c, k) => c.map(v => v * k), lighter = (c, k) => c.map(v => mix(v, 1, k));
const cap = (x, y, z, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - mix(r0, r1, t); };
const egg = (x, y, z, cx, cy, cz, rx_, ry_, rz_) => { const a = (x - cx) / rx_, b = (y - cy) / ry_, c = (z - cz) / rz_, k = Math.hypot(a, b, c); return k < 1e-6 ? -Math.min(rx_, ry_, rz_) : k * (k - 1) / Math.hypot(a / rx_, b / ry_, c / rz_); };
const blend = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const near = (x, y, z, cx, cy, cz, r) => clamp(1 - Math.hypot(x - cx, y - cy, z - cz) / r, 0, 1);
/* the whole head is one carved piece: skull, full cheeks, chin, brow, nose and hollow ears, all flowing together */
function headShape(x, y, z) {
  const ax = Math.abs(x);
  let d = egg(x, y, z, 0, 0.335, 0.008, 0.212, 0.168, 0.198);
  d = blend(d, egg(x, y, z, 0, 0.245, -0.012, 0.207, 0.112, 0.186), 0.05);
  d = blend(d, cap(x, y, z, [0, 0.1, 0.004], [0, 0.17, 0], 0.082, 0.1), 0.035);
  d = blend(d, egg(x, y, z, 0, 0.172, -0.105, 0.07, 0.042, 0.066), 0.035);
  d = blend(d, egg(ax, y, z, 0.075, 0.398, -0.158, 0.066, 0.022, 0.034), 0.025);
  d = blend(d, egg(ax, y, z, 0.115, 0.232, -0.13, 0.066, 0.05, 0.056), 0.035);
  d = blend(d, cap(x, y, z, [0, 0.318, -0.178], [0, 0.262, -0.222], 0.018, 0.033), 0.022);
  d = blend(d, egg(ax, y, z, 0.024, 0.253, -0.205, 0.022, 0.018, 0.022), 0.012);
  let ear = egg(ax, y, z, 0.214, 0.29, 0.016, 0.034, 0.072, 0.052);
  ear = Math.max(ear, -egg(ax, y, z, 0.248, 0.293, 0.004, 0.024, 0.046, 0.03));
  return blend(d, ear, 0.014);
}
function headPaint(set, x, y, z, n) {
  const ax = Math.abs(x), up = n[1] * 0.5 + 0.5, k = 0.76 + 0.34 * up;
  let c = set.BODY;
  const to = (col, t) => { if (t > 0) c = c.map((v, i) => mix(v, col[i], Math.min(1, t))); };
  to(lighter(set.BODY, 0.55), near(x, y * 1.4, z, 0, 0.19 * 1.4, -0.2, 0.14) * 2);
  to([1, 0.42, 0.42], near(ax, y, z, 0.128, 0.235, -0.165, 0.075) * 1.5);
  to([0.95, 0.4, 0.34], near(x, y, z, 0, 0.262, -0.25, 0.06) * 1.3);
  to(dim(set.SHADE, 0.8), near(ax, y, z, 0.232, 0.29, 0.006, 0.055) * 2.2);
  to(set.SHADE, near(ax, y, z, 0.078, 0.315, -0.19, 0.095) * 0.8);
  return c.map(v => Math.min(1, v * k));
}
/* a proper little boot: thick sole, round toe, ankle collar, heel tab and laces. Ankle at the origin, toe towards -z */
const bootFoot = (x, y, z) => blend(blend(cap(x, y, z, [0, 0.042, 0.006], [0, -0.035, 0], 0.08, 0.086), egg(x, y, z, 0, -0.048, -0.07, 0.102, 0.068, 0.152), 0.03), egg(x, y, z, 0, -0.045, -0.155, 0.093, 0.055, 0.075), 0.02);
const bootSole = (x, y, z) => Math.max(bootFoot(x, -0.062, z) - 0.009, Math.abs(y + 0.097) - 0.022);
const bootShape = (x, y, z) => Math.min(Math.max(bootFoot(x, y, z), -0.083 - y), bootSole(x, y, z));
function bootPaint(x, y, z, n) {
  const k = 0.78 + 0.34 * (n[1] * 0.5 + 0.5);
  let c = LEATHER;
  if (y < -0.077) c = y > -0.088 ? LACE : SOLE;
  else if (y > 0.052) c = dim(LEATHER, 0.62);
  else if (z < -0.158 + x * x * 3) c = dim(LEATHER, 0.72);
  else if (z > 0.058 && Math.abs(x) < 0.032) c = dim(LEATHER, 0.6);
  else if (n[1] > 0.35 && Math.abs(x) < 0.046 && z < -0.028 && z > -0.135) { const t = (z + 0.135) * 36, w = Math.abs((t - Math.floor(t)) - 0.5); c = Math.abs(w - Math.abs(x) * 9) < 0.14 ? LACE : dim(LEATHER, 0.7); }
  return c.map(v => Math.min(1, v * k));
}

/* where the hips, hands and feet go. All in the body's own space: x right, y up, -z forward.
   hands are measured from the chest, feet from the ground */
function targets(s) {
  const t = s.t, a = s.phase, c = Math.cos(a), sn = Math.sin(a), k = s.k, run = s.run;
  const q = { hipY: 0.74, lean: -0.03, roll: 0, twist: 0, lay: 0, lift: 0, head: 0, turn: 0, mouth: 'smile', wide: 0,
    hands: [-1, 1].map(d => ({ p: [d * 0.37, -0.02, -0.02], f: [0, -1, -0.15], b: [d, 0, 0], curl: 0.35, pole: [d * 0.6, -0.1, 1] })),
    feet: [-1, 1].map(d => ({ p: [d * 0.14, 0.11, 0], toe: [d * 0.16, 0, -1], pole: [d * 0.2, 0, -1] })) };
  const H = q.hands, F = q.feet;
  if (s.mode === 'walk' || s.mode === 'crouch') {
    const low = s.mode === 'crouch', sp = Math.hypot(s.f, s.s) || 1, mx = s.s / sp, mz = -s.f / sp, back = s.f < -0.5 && Math.abs(s.s) < -s.f, side = Math.abs(s.s) > Math.abs(s.f);
    q.hipY = (low ? 0.5 : 0.74) + Math.abs(c) * (0.035 + run * 0.035) * k + Math.sin(t * 2.1) * 0.006 * (1 - k);
    q.lean = low ? -0.42 : back ? 0.1 * k : side ? -0.05 : -(0.07 + run * 0.28) * k - 0.02;
    q.roll = side ? -Math.sign(s.s) * 0.09 * k : c * 0.04 * k; q.twist = side ? -Math.sign(s.s) * 0.16 * k : sn * 0.17 * k; q.head = -q.lean * 0.7;
    q.turn = k < 0.1 && !s.me ? 0 : k < 0.1 ? Math.sin(t * 0.43) * 0.5 * smooth(Math.sin(t * 0.21) + 0.3) : -q.twist * 0.6;
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, ph = a + (i ? Math.PI : 0), step = Math.sin(ph) * (0.27 + run * 0.17) * k * (side ? 0.7 : 1), up = Math.max(0, Math.cos(ph)) * (0.14 + run * 0.18) * k;
      F[i].p = [d * (0.14 + (side ? 0.06 * k : 0)) + mx * step, 0.11 + up, mz * step];
      const sw = -Math.sin(ph);
      if (side) H[i].p = [d * (0.5 + (Math.sign(s.s) === d ? 0.08 : -0.02)) * (0.75 + 0.25 * k), 0.08 + sw * 0.05 * k, -0.08];
      else if (back) H[i].p = [d * 0.46, 0.1 + sw * 0.08 * k, -0.2 + sw * 0.1 * k];
      else H[i].p = [d * (0.37 - run * 0.05), -0.02 + run * 0.14 + Math.abs(sw) * 0.04 * k - (low ? 0.02 : 0), -0.02 + sw * (0.24 + run * 0.14) * (d < 0 ? -1 : 1) * d * k];
      if (!side && !back) { H[i].p[2] = -0.04 - sw * (0.22 + run * 0.16) * k; H[i].curl = 0.35 + run * 0.5; H[i].pole = [d * 0.5, -0.3, 1]; }
    }
    if (run > 0.5) q.mouth = 'open';
  } else if (s.mode === 'crawl') {          /* hurt: dragging yourself along on your hands and knees */
    q.hipY = 0.52 + Math.sin(t * 2.6) * 0.012; q.lean = -1.3; q.head = 1.05; q.roll = sn * 0.14 * k; q.mouth = 'grit'; q.wide = 0.3;
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, g = sn * d * k; H[i] = { p: [d * 0.27, 0.46 + g * 0.2, -0.34 + Math.max(0, c * d) * 0.1 * k], f: [-d * 0.12, 1, 0], b: [0, 0, 1], curl: 0.2, pole: [d, -0.4, 0.6] }; F[i].p = [d * 0.19, 0.06, 0.22 - g * 0.14]; F[i].toe = [d * 0.2, -0.5, 1]; F[i].pole = [d * 0.2, -1, -0.5]; }
  } else if (s.mode === 'slide') {
    q.hipY = 0.3; q.lean = 0.75; q.head = -0.6; q.mouth = 'open'; q.wide = 0.4;
    F[0].p = [-0.14, 0.16, -0.66]; F[1].p = [0.2, 0.12, -0.35]; F[0].pole = [-0.2, 1, -0.4]; F[1].pole = [0.4, 1, -0.3];
    H[0] = { p: [-0.5, -0.18, 0.34], f: [-0.3, -1, 0.3], b: [0, 0, 1], curl: 0, pole: [-1, 0, 0.6] }; H[1] = { p: [0.5, 0.22, -0.28], f: [0.2, 0.3, -1], b: [0, 1, 0], curl: 0, pole: [1, -0.5, 0.3] };
  } else if (s.mode === 'air') {
    const up = clamp(s.vy / 6, -1, 1);
    q.mouth = up < -0.5 ? 'open' : 'smile'; q.wide = up < -0.5 ? 1 : 0;
    if (up > 0) { q.lean = -0.14; H[0].p = [-0.34, 0.42 * up, -0.28]; H[1].p = [0.42, 0.14 * up, -0.02]; H[0].f = [0, 1, -0.3]; F[0].p = [-0.15, 0.4, -0.2]; F[1].p = [0.15, 0.17, 0.18]; }
    else { const w = Math.sin(t * 16) * clamp(-s.vy / 9, 0, 1); for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.62, 0.22 + w * d * 0.17, -0.05 + Math.cos(t * 16) * 0.12 * d], f: [d, 0.4, 0], b: [0, 1, 0], curl: 0, pole: [d * 0.3, -0.2, 1] }; F[i].p = [d * 0.22, 0.22 + w * d * 0.1, w * d * 0.22]; } q.head = -0.15; }
  } else if (s.mode === 'down') {
    /* flat on your back, then up on your hands and feet */
    const rise = smooth(1 - clamp(s.downT / 0.6, 0, 1));
    q.lay = (1 - rise) * 1.45; q.hipY = mix(0.2, 0.74, rise); q.lean = -0.5 * Math.sin(rise * Math.PI); q.mouth = rise < 0.5 ? 'open' : 'grit'; q.wide = 1 - rise;
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * mix(0.62, 0.37, rise), mix(0.18, -0.02, rise), 0.04], f: [d, 0, 0], b: [0, 0, 1], curl: 0.1, pole: [d, 0, 1] }; F[i].p = [d * mix(0.3, 0.14, rise), 0.11 + (1 - rise) * 0.04, mix(-0.3, 0, rise)]; }
  } else if (s.mode === 'climb') {
    q.hipY = 0.66; q.lean = -0.1; q.twist = s.sway * 0.22; q.roll = s.sway * 0.1; q.head = 0.42; q.turn = -s.sway * 0.2; q.mouth = 'grit'; q.wide = s.stamina < 0.25 ? 1 : 0;
  } else if (s.mode === 'rope') {
    q.lean = 0.06; q.head = 0.3; q.mouth = 'grit';
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.04, 0.9 + d * 0.12 + sn * d * 0.11, -0.48], f: [-d * 0.37, 0, -0.93], b: [d * 0.95, 0, 0.3], curl: 1, pole: [d, -0.6, 0.2] }; F[i].p = [d * 0.05, 0.3 - d * 0.07 - sn * d * 0.14, -0.5]; F[i].pole = [d * 0.8, 0.3, -1]; }
  } else if (s.mode === 'swim') {
    const flat = Math.hypot(s.f, s.s), going = flat > 0.8 || Math.abs(s.vy) > 1.2;
    if (!going) { q.lean = -0.14; q.lift = 0.05; for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, b = a * 1.3 + i * 3.14; H[i] = { p: [d * (0.55 + Math.cos(b) * 0.14), -0.03 + Math.sin(b * 2) * 0.03, -0.14 + Math.sin(b) * 0.17], f: [d * 0.5, 0, -1], b: [0, 1, 0], curl: 0.1, pole: [d * 0.4, -1, 0.4] }; F[i].p = [d * 0.22 + Math.sin(b) * 0.1, 0.24 + Math.cos(b) * 0.13, Math.sin(b * 1.0) * 0.2]; F[i].toe = [0, -0.7, -1]; } }
    else {
      const crawl = !s.under && flat > 3.3, u = ((a * 0.72) / 6.2832 % 1 + 1) % 1;
      const dive = s.under ? clamp(Math.atan2(s.vy || 0, Math.max(flat, 1)), -0.9, 0.9) : 0; q.lean = -1.38 + dive; q.lay = 0; q.head = 1.05 - dive * 0.6; q.lift = 0.35; q.mouth = s.under ? 'grit' : 'open';
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        if (crawl) { const th = a * 0.55 + i * Math.PI; H[i] = { p: [d * (0.3 + Math.max(0, -Math.sin(th)) * 0.2), 0.05 + Math.cos(th) * 0.55, -0.1 - Math.sin(th) * 0.33], f: [0, Math.cos(th), -Math.sin(th) - 0.2], b: [0, 0, 1], curl: 0.1, pole: [d, 0, 0.8] }; q.roll = Math.sin(a * 0.55) * 0.3; q.turn = Math.max(0, Math.sin(a * 0.55)) * 0.7; }
        else { const reach = u < 0.3 ? 1 - smooth(u / 0.3) : smooth((u - 0.55) / 0.45), wide = u < 0.55 ? Math.sin(clamp(u / 0.55, 0, 1) * Math.PI) : 0; H[i] = { p: [d * (0.08 + wide * 0.55), mix(0.1, 0.62, reach), -0.2 - (1 - reach) * 0.06], f: [d * wide, 1, -0.2], b: [-d * wide, 0, 1], curl: 0.1, pole: [d, 0, -0.3] }; }
        const kick = crawl ? Math.sin(a * 2.1 + i * Math.PI) * 0.17 : 0, frog = !crawl && u > 0.45 && u < 0.85 ? Math.sin((u - 0.45) / 0.4 * Math.PI) : 0;
        F[i].p = [d * (0.13 + frog * 0.22), 0.11 + frog * 0.34, kick + frog * 0.18]; F[i].toe = [d * frog, -1, -0.25]; F[i].pole = [d * (0.2 + frog), 0, -1];
      }
    }
  }
  if (s.wave) { const w = Math.sin(t * 8); q.roll += w * 0.04; H[1] = { p: [0.54 + w * 0.22, 0.6 - Math.abs(w) * 0.07, -0.08], f: [w * 0.8, 1, 0], b: [0, 0, 1], curl: 0, pole: [1, -0.6, 0.3] }; q.turn = 0; }
  if (s.cheer) { for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * (0.4 + Math.sin(t * 13) * 0.08 * d), 0.72, -0.05], f: [0, 1, 0], b: [0, 0, 1], curl: 0, pole: [d, -0.3, 0.3] }; } q.mouth = 'open'; }
  /* carrying: one hand for a small thing, both arms for a big one */
  if (s.hold) {
    q.holdAt = null;
    if (s.hold.over) { for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.56, OVER - 0.265, -0.02], f: [-d * 0.6, 0.05, -1], b: [0, -1, 0], curl: 0.2, pole: [d, -0.35, 0.15] }; } q.holdAt = [0, OVER, -0.02]; if (s.mode !== 'swim') q.mouth = 'grit'; }
    else if (s.hold.big) { const w = s.hold.r; for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * (w + 0.06), -0.08, -(w + 0.14)], f: [-d * 0.1, 0.05, -1], b: [d, 0, 0], curl: 0.1, pole: [d, -0.5, 0.4] }; } q.holdAt = [0, -0.07, -(w + 0.27)]; q.lean += 0.12; q.mouth = 'grit'; }
    else {
      const ch = s.hold.charge, eat = s.hold.eating;
      const g = s.hold.grip;
      H[1] = { p: [mix(0.27, 0.42, ch), mix(g === 'hang' ? 0.14 : 0.08, 0.55, ch), mix(-0.36, 0.18, ch)], f: [0, ch, -1 + ch], b: g === 'hang' ? [0, 1, 0] : [1, -0.25, 0], curl: g === 'cup' ? 0.45 : 1, pole: [1, -0.6, 0.4] };
      if (eat) { H[1].p = [0.09, 0.29 + Math.max(0, Math.sin(t * 9)) * 0.08, -0.62]; H[1].pole = [1, -1, 0.2]; q.head += Math.sin(t * 18) * 0.14; H[1].f = [-0.7, 0.4, -0.45]; q.mouth = Math.sin(t * 17) > 0 ? 'open' : 'smile'; }
      q.holdHand = 1;
    }
  }
  return q;
}


/* the face, and the spots, lids and lamp of each colour */
const eye = part(o => ball(o, [0, 0, 0], [0.07, 0.092, 0.036], W, [1.2, 1.2, 1.2], 0.35, 22, 16));
const cheek = part(o => ball(o, [0, 0, 0], [0.042, 0.026, 0.014], BLUSH, null, 0.15, 14, 10));
const lash = part(o => { let p = null; for (let i = 0; i <= 10; i++) { const t = i / 10 * 2 - 1, q = [t * 0.071, 0.098 * Math.sqrt(Math.max(0, 1 - t * t * 0.82)), -0.016 - (1 - t * t) * 0.012], r = 0.0022 + (1 - t * t) * 0.0042; if (p) K.tube(o, p, q, r, r, BLACK, null, 0, 7); p = q; } });
/* a round slab with flat ends, from height a to height b */
function drum(out, a, b, r0, r1, col) {
  const at_ = (y, r, i) => { const q = i / 28 * 6.2832; return [Math.cos(q) * r, y, Math.sin(q) * r]; }, out_ = i => { const q = i / 28 * 6.2832; return [Math.cos(q), 0, Math.sin(q)]; };
  for (let i = 0; i < 28; i++) {
    const p = [at_(a, r0, i), at_(a, r0, i + 1), at_(b, r1, i + 1), at_(b, r1, i)], n = [out_(i), out_(i + 1), out_(i + 1), out_(i)];
    for (const k of [0, 2, 1, 0, 3, 2]) corner(out, p[k], n[k], col, W, 0);
    for (const [y, r, up] of [[b, r1, 1], [a, r0, -1]]) { const t = [[0, y, 0], at_(y, r, i), at_(y, r, i + 1)]; for (const k of up > 0 ? [0, 2, 1] : [0, 1, 2]) corner(out, t[k], [0, up, 0], col, W, 0); }
  }
}
const MOUTHS = {
  smile: part(o => { let p = null; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1, q = [t * 0.05, -0.02 * (1 - t * t), t * t * 0.014], r = 0.0036 + (1 - t * t) * 0.0046; if (p) K.tube(o, p, q, r, r, [0.34, 0.1, 0.12], null, 0, 8); p = q; } }),
  open: part(o => { ball(o, [0, -0.012, 0.004], [0.038, 0.047, 0.016], BLACK, null, 0, 16, 12); ball(o, [0, -0.038, -0.008], [0.022, 0.016, 0.01], [0.95, 0.35, 0.4], null, 0, 10, 8); }),
  grit: part(o => { ball(o, [0, -0.008, 0.004], [0.052, 0.022, 0.013], BLACK, null, 0, 14, 10); ball(o, [0, -0.002, -0.007], [0.042, 0.009, 0.008], W, [1.1, 1.1, 1.1], 0.2, 10, 8); })
};
K.skins = COLOURS.map(c => c[0].join());
K.leather = [LEATHER.join()];
const sets = COLOURS.map(([BODY, SHADE, SPOT], i) => ({
  BODY, SHADE, SPOT, look: [BODY, SHADE, BODY],
  pupil: part(o => { ball(o, [0, 0, 0], [0.046, 0.062, 0.016], dim(EYES[i], 0.55), null, 0.05, 18, 14); ball(o, [0, -0.004, -0.006], [0.038, 0.052, 0.014], EYES[i], null, 0.12, 18, 14); ball(o, [0, 0.002, -0.012], [0.024, 0.033, 0.012], BLACK, null, 0, 14, 10); ball(o, [-0.014, 0.024, -0.022], [0.014, 0.017, 0.007], W, [1.4, 1.4, 1.4], 0.9, 10, 8); ball(o, [0.014, -0.022, -0.02], [0.007, 0.008, 0.005], W, [1.3, 1.3, 1.3], 0.9, 8, 6); }),
  lid: part(o => ball(o, [0, 0, 0], [0.077, 0.1, 0.042], BODY, null, 0, 18, 14)),
  brow: part(o => { let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1, q = [t * 0.042, 0.011 * (1 - t * t), t * t * 0.012], r = 0.004 + (1 - t * t) * 0.004; if (p) K.tube(o, p, q, r, r, SHADE.map(c => c * 0.55), null, 0, 7); p = q; } }),
  /* a tall top hat: brim, straight crown, flat lid and a bright band */
  hat: part(o => { const felt = [0.17, 0.11, 0.22];
    drum(o, -0.016, 0.014, 0.285, 0.285, felt); drum(o, 0.014, 0.265, 0.172, 0.19, felt); drum(o, 0.014, 0.088, 0.181, 0.186, SPOT);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; ball(o, [Math.cos(a) * 0.258, 0.016, Math.sin(a) * 0.258], [0.008, 0.004, 0.008], [0.62, 0.52, 0.7], null, 0, 6, 5); }
    for (const [dx, dy, r] of [[0, 0.028, 0.008], [0, -0.028, 0.008], [0.026, 0, 0.008], [-0.026, 0, 0.008]]) ball(o, [0.182 + 0.004, 0.051 + dy, dx], [r, dx ? 0.032 : r, dx ? r : 0.032], BRASS, null, 0.25, 8, 6);
    /* a feather tucked into the band */
    let p = [-0.184, 0.06, 0.02]; for (let i = 1; i <= 9; i++) { const t = i / 9, q = [-0.19 - t * 0.075, 0.06 + t * 0.27, 0.02 + t * t * 0.13]; K.tube(o, p, q, 0.006, 0.005, LACE, null, 0, 6); ball(o, q, [0.011, 0.028, 0.046 * Math.sin(Math.min(1, t * 1.08) * 3.14) + 0.008], i > 6 ? [0.96, 0.95, 0.9] : [0.9, 0.24, 0.2], null, 0, 8, 6); p = q; } }),
  bulb: part(o => ball(o, [0, 0, 0], [0.031, 0.031, 0.022], [1, 0.95, 0.55], [1.3, 1.3, 1.3], 1, 12, 9)),
  off: part(o => ball(o, [0, 0, 0], [0.026, 0.026, 0.018], [0.34, 0.3, 0.38], null, 0, 10, 8))
}));
/* carved once, the first time someone of that colour is seen */
function headMesh(set) { if (!set.head) { const out = []; K.sculpt(out, headShape, (x, y, z, n) => headPaint(set, x, y, z, n), [-0.28, 0.06, -0.29], [0.28, 0.53, 0.24], 0.0085); K.hide(out, set.BODY); set.head = part(o => { for (let i = 0; i < out.length; i++) o.push(out[i]); }); } return set.head; }
let boot_ = null;
function boot() { if (!boot_) { const out = []; K.sculpt(out, bootShape, bootPaint, [-0.135, -0.135, -0.25], [0.135, 0.14, 0.11], 0.0075); K.hide(out, LEATHER); boot_ = part(o => { for (let i = 0; i < out.length; i++) o.push(out[i]); }); } return boot_; }
const frameOf = (at_, x, y, z, k) => new Float32Array([x[0] * k, x[1] * k, x[2] * k, 0, y[0] * k, y[1] * k, y[2] * k, 0, z[0] * k, z[1] * k, z[2] * k, 0, at_[0], at_[1], at_[2], 1]);
K.boot = boot;
/* everything about one person's body that carries over from frame to frame */
const person = colour => ({ push: [0, 0, 0], colour, blink: 2, look: [0, 0], lookV: [0, 0], bounce: 0, bounceV: 0, lastY: 0, vy: 0, pose: null, charge: 0, fling: 0, wob: 0, flop: [{}, {}] });

/* how high above the chest a carried friend lies */
const OVER = 1.58;
/* skin is never one flat colour: warmer and deeper where it faces down or tucks in, brighter on top, and mottled a
   little, so the body reads as round and alive instead of a cut-out shape */
function tone(rgb, p, n, deep) {
  const up = n[1] * 0.5 + 0.5, k = (0.74 + 0.36 * up) * (deep === undefined ? 1 : deep);
  return [Math.min(1, rgb[0] * (k + 0.05 * (1 - up))), Math.min(1, rgb[1] * k), Math.min(1, rgb[2] * (k - 0.03 * (1 - up)))];
}
/* one smooth skin round a line of rings: [point, radius], sides going round; rgb one colour */
/* o.paint(height, sin, cos) gives [colour, how far it stands proud]; each facet takes one colour, so hems are crisp */
function skin(out, rings, side, rgb, flat, o) {
  const pts = [], kind = -kindOf(rgb), seed = o && o.seed || 0, belly = o && o.belly, pale = [0, 1, 2].map(c => mix(rgb[c], 1, c === 2 ? 0.5 : 0.62));
  let along = 0;
  for (let i = 0; i < rings.length - 1; i++) { const p0 = rings[Math.max(0, i - 1)], p1 = rings[i], p2 = rings[i + 1], p3 = rings[Math.min(rings.length - 1, i + 2)];
    for (let k = 0, div = o && o.div || 3; k < div; k++) { const t = k / div, cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); pts.push({ p: [0, 1, 2].map(n => cr(p0[0][n], p1[0][n], p2[0][n], p3[0][n])), r: Math.max(0.004, cr(p0[1], p1[1], p2[1], p3[1])), h: mix(p1[2] || 0, p2[2] || 0, t) }); } }
  pts.push({ p: rings[rings.length - 1][0], r: rings[rings.length - 1][1], h: rings[rings.length - 1][2] || 0 });
  const N = o && o.sides || 18, paint = o && o.paint; let u = side.slice(), prev = null;
  const loops = pts.map((q, i) => {
    const d = norm(sub(pts[Math.min(pts.length - 1, i + 1)].p, pts[Math.max(0, i - 1)].p)), k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    u = norm([u[0] - d[0] * k, u[1] - d[1] * k, u[2] - d[2] * k]); const v = cross(d, u);
    const slope = (pts[Math.max(0, i - 1)].r - pts[Math.min(pts.length - 1, i + 1)].r) / (Math.hypot(...sub(pts[Math.min(pts.length - 1, i + 1)].p, pts[Math.max(0, i - 1)].p)) || 1);
    if (i) along += Math.hypot(...sub(q.p, pts[i - 1].p));
    return Array.from({ length: N }, (_, j) => { const a = j / N * 6.2832, c = Math.cos(a), s = Math.sin(a) * (flat || 1), skin_ = [c * q.r + seed, along + seed * 0.7, Math.sin(a) * q.r]; const front = belly ? smooth((Math.sin(a) - 0.45) / 0.4) * smooth((along - 0.05) / 0.12) * smooth((belly - along) / 0.14) : 0; const rn = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; const up_ = paint ? paint(q.h, Math.sin(a), c)[1] : 0; return { h: q.h, a, at: skin_, rgb: front ? [0, 1, 2].map(k => mix(rgb[k], pale[k], front)) : rgb, p: [q.p[0] + rn[0] * (q.r + up_), q.p[1] + rn[1] * (q.r + up_), q.p[2] + rn[2] * (q.r + up_)], n: norm([rn[0] + d[0] * slope, rn[1] + d[1] * slope, rn[2] + d[2] * slope]) }; });
  });
  for (let i = 0; i < loops.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = loops[i][j], b = loops[i][(j + 1) % N], c = loops[i + 1][(j + 1) % N], e = loops[i + 1][j];
    let col = null, k_ = kind;
    if (paint) { const mid = (j + 0.5) / N * 6.2832; col = paint((a.h + e.h) / 2, Math.sin(mid), Math.cos(mid))[0]; k_ = -kindOf(col); }
    for (const q of [a, b, c, a, c, e]) corner(out, q.p, q.n, tone(col || q.rgb, q.p, q.n), q.at, k_); }
  /* close both ends */
  for (const [end, ring, dirn] of [[0, loops[0], -1], [pts.length - 1, loops[loops.length - 1], 1]]) { const d = norm(sub(pts[Math.min(pts.length - 1, end + 1)].p, pts[Math.max(0, end - 1)].p)), tip = [0, 1, 2].map(n => pts[end].p[n] + d[n] * dirn * pts[end].r * 0.55), tn = d.map(x => x * dirn);
    for (let j = 0; j < N; j++) { const a = ring[j], b = ring[(j + 1) % N]; const col = paint ? paint(pts[end].h, 0, 1)[0] : null, t_ = { p: tip, n: tn, at: [seed, ring[0].at[1] + dirn * pts[end].r * 0.55, 0], rgb }; for (const q of dirn > 0 ? [a, b, t_] : [b, a, t_]) corner(out, q.p, q.n, tone(col || q.rgb, q.p, q.n), q.at, col ? -kindOf(col) : kind); } }
}
/* a soft limb from the body to a hand or a foot, bowing towards the pole */
function noodle(out, from, to, pole, r0, r1, rgb, seed, paint) {
  const gap = sub(to, from), far = Math.hypot(...gap) || 0.01, p = norm(pole), bow = Math.sqrt(Math.max(0, 0.42 * 0.42 - far * far)) * 0.45 + 0.025;
  const d = gap.map(x => x / far), k = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], out_ = norm([p[0] - d[0] * k, p[1] - d[1] * k, p[2] - d[2] * k]);
  const mid = [0, 1, 2].map(n => from[n] + gap[n] * 0.5 + out_[n] * bow);
  const rings = []; for (let i = 0; i <= 5; i++) { const t = i / 5; rings.push([[0, 1, 2].map(n => (1 - t) * (1 - t) * from[n] + 2 * (1 - t) * t * mid[n] + t * t * to[n]), mix(r0, r1, t), t]); }
  skin(out, rings, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : norm(cross(d, [0, 1, 0])), rgb, 1, { seed, paint, div: paint ? 6 : 2, sides: 14 });
}
/* a squashed ball anywhere, in the body's own colour: feet and mitts */
function pad(out, at_, ax, ay, az, rx_, ry_, rz_, rgb) {
  const kind = -kindOf(rgb), seed = at_ === null ? 0 : rx_ * 37;
  const pt = (i, j) => { const v = i / 9 * Math.PI, u = j / 14 * 6.2832, x = Math.sin(v) * Math.cos(u), y = -Math.cos(v), z = Math.sin(v) * Math.sin(u); return { at: [x * rx_ + seed, y * ry_ + seed, z * rz_], p: [0, 1, 2].map(n => at_[n] + ax[n] * x * rx_ + ay[n] * y * ry_ + az[n] * z * rz_), n: norm([0, 1, 2].map(n => ax[n] * x / rx_ + ay[n] * y / ry_ + az[n] * z / rz_)) }; };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); for (const q of [a, c, b, a, d, c]) corner(out, q.p, q.n, tone(rgb, q.p, q.n), q.at, kind); }
}
/* which skin goes with a colour: stripes, patches, frog spots, dots, waves */
function kindOf(rgb) { return K.kindOf(rgb); }

/* how much bigger than life the head is */
const BIG = 1.42;
/* the body of a little person, all in one skin: seat, waist, chest, sloping shoulders, a neck, then a round head */
function body(out, hips, chest, hm, set, fat, headless, breath) {
  const side = [chest[0], chest[1], chest[2]], puff = 1 + (breath || 0);
  const rings = [[at(hips, 0, -0.16, 0.004), 0.11, -0.16], [at(hips, 0, -0.09, 0.008), 0.235 * fat, -0.09], [at(hips, 0, 0.03, 0.006), 0.265 * fat, 0.03], [at(hips, 0, 0.12, -0.006), 0.272 * fat, 0.12],
    [at(chest, 0, 0.18, -0.008), 0.255 * fat * puff, 0.18], [at(chest, 0, 0.27, -0.006), 0.232 * fat * puff, 0.27], [at(chest, 0, 0.34, 0), 0.18 * fat, 0.34], [at(chest, 0, 0.39, 0), 0.128, 0.4]];
  if (!headless) rings.push([at(hm, 0, 0.08, -0.004), 0.108, 0.46], [at(hm, 0, 0.14, -0.004), 0.1, 0.52]);
  skin(out, rings, side, set.BODY, 0.86, { belly: 0.5, sides: 18, div: 3 });
  /* round shoulders for the arms to grow from */
  for (const x of [-1, 1]) pad(out, at(chest, x * 0.212 * fat, 0.268, 0), [chest[0], chest[1], chest[2]], [chest[4], chest[5], chest[6]], [chest[8], chest[9], chest[10]], 0.105, 0.098, 0.105, set.BODY);
}
/* the throw, seen from outside: wound right back over the shoulder, then whipped through */
function throwing(who, s, q, dt) {
  const c = s.hold ? s.hold.charge || 0 : 0;
  if (who.charge > 0.04 && c === 0) who.fling = 0.45;
  who.charge = c;
  if (c > 0) { const k = smooth(Math.min(1, c * 2.5)); q.hands[1] = { p: [mix(0.34, 0.3, k), mix(0.12, 0.74, k), mix(-0.3, 0.34, k)], f: [0, 1, 0.3], b: [1, 0, 0], curl: 0.6, pole: [1, -0.2, 0.6] }; q.hands[0] = { p: [-0.3, mix(0, 0.3, k), mix(-0.1, -0.46, k)], f: [0, 0.2, -1], b: [0, 1, 0], curl: 0.1, pole: [-1, -0.4, 0.4] }; q.twist -= 0.45 * k; q.lean += 0.22 * k; q.holdHand = 1; }
  else if (who.fling > 0) { who.fling -= dt; const t = 1 - Math.max(0, who.fling) / 0.45, k = Math.sin(Math.min(1, t * 1.7) * Math.PI / 2), back = smooth((t - 0.6) / 0.4); q.hands[1] = { p: [mix(mix(0.3, 0.16, k), 0.37, back), mix(mix(0.74, -0.02, k), 0, back), mix(mix(0.34, -0.55, k), -0.02, back)], f: [0, -0.3, -1], b: [0, 1, 0], curl: 0.1, pole: [1, -0.4, 0.4] }; q.twist += 0.5 * k * (1 - back); q.lean -= 0.3 * k * (1 - back); }
}
/* what your arms are doing with the thing in your hand, as others see it (and as you do from outside) */
const LASTS = { pick: 0.45, stow: 0.4, drop: 0.3, strike: 0.6, hammer: 0.75, toss: 0.6, open: 0.7 };
function using(s, q, t) {
  const H = q.hands, set_ = (i, p, f, curl) => { H[i] = { p, f: f || [0, 0, -1], b: [0, 1, 0], curl: curl === undefined ? 0.6 : curl, pole: [i ? 1 : -1, -0.5, 0.5] }; };
  if (s.wrap > 0) {          /* one arm held out, the other winding round and round it */
    const a = s.wrap * 40; set_(0, [-0.3, 0.26, -0.56], [0.6, 0, -1], 0.2); set_(1, [-0.24 + Math.cos(a) * 0.04, 0.26 + Math.sin(a) * 0.17, -0.44 + Math.cos(a) * 0.14], [-1, 0, -0.3], 0.8); q.head += 0.2; q.mouth = 'grit'; q.holdHand = 1; return;
  }
  const a = s.act, long = a && LASTS[a.name]; if (!long || a.t >= long) return;
  const u = a.t / long, w = Math.sin(u * Math.PI);
  if (a.name === 'pick') { q.lean -= 0.55 * w; q.hipY -= 0.12 * w; set_(1, [0.3, -0.35 * w + 0.05, -0.42 * w - 0.05], [0, -1, -0.4], w > 0.7 ? 0.9 : 0.2); q.holdHand = 1; }
  else if (a.name === 'stow') set_(1, [0.3 - 0.22 * w, 0.02 + 0.08 * w, -0.34 + 0.12 * w], [-1, 0, -0.4], 0.7);
  else if (a.name === 'drop') set_(1, [0.34, -0.12 * w, -0.34 - 0.1 * w], [0, -0.6, -1], 1 - w);
  else if (a.name === 'strike') { set_(0, [-0.1 + 0.22 * w, 0.22 + 0.1 * (u > 0.45 ? w : 0), -0.42], [1, 0.2, -0.4], 0.9); q.lean += 0.08 * w; q.wide = w; }
  else if (a.name === 'hammer') { const k = Math.abs(Math.sin(u * Math.PI * 3)); set_(1, [0.22, 0.2 + k * 0.45, -0.5 + k * 0.3], [0, k, -1], 1); set_(0, [-0.14, 0.2, -0.55], [0.3, 0, -1], 0.8); q.lean -= (1 - k) * 0.18; q.mouth = 'grit'; }
  else if (a.name === 'toss') { const up = smooth(u * 2), over = smooth((u - 0.5) * 2); for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; set_(i, [d * 0.22, -0.1 + up * 0.85 - over * 0.3, -0.3 - over * 0.35], [0, 1, -0.3], 0.2); } q.lean += up * 0.2 - over * 0.45; }
  else if (a.name === 'open') { for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; set_(i, [d * 0.24, -0.15 + w * 0.55, -0.46], [0, 0.3, -1], 0.3); } q.lean -= 0.3 * (1 - u) * w; q.mouth = 'open'; }
}
/* ---------- the way the chimps move in Banana Bandits: a bounding knuckle gallop, fidgets when you stand, a proper
   leap and fall, and a one-knee slide. Joints are swung and then sprung, so everything carries on a little ---------- */
const HIP_ = 0.6, lerp_ = (a, b, k) => a + (b - a) * k;
/* Z: five dances, taken from Banana Bandits. Gives back where the hands go, on the chest's own measurements */
const smooth_ = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function emotePose(q, i, t) {
  const beat = Math.sin(t * 6.5);
  Object.assign(q, { y: HIP_, lean: 0, head: 0.25, headY: 0, twist: 0, bend: 0.05, roll: 0, l: [0.3, 0.3], k: [-0.45, -0.45], ls: [0.2, 0.2], w: [0, 0], an: [0, 0], a: [[0.3, 0.2], [0.3, 0.2]], e: [0.15, 0.15], long: [1, 1] });
  if (i === 0) {          /* both biceps, pumping */
    const pump = Math.max(0, beat); q.lean = 0.12; q.head = 0.3 + pump * 0.15; q.twist = Math.sin(t * 3.25) * 0.35; q.headY = -q.twist * 0.6; q.bend = 0.12 + pump * 0.1; q.y = HIP_ + 0.04 - pump * 0.05;
    q.to = [-1, 1].map(d => [d * (0.78 - pump * 0.2), 1.1 + pump * 0.06, -0.1]); q.pole = d => [d, -0.55, 0.1];
  } else if (i === 1) {          /* disco: point up, point down, hips swinging */
    const side = Math.floor(t * 2.6) % 2; q.y = HIP_ + 0.02 + Math.abs(beat) * 0.09; q.twist = (side ? 1 : -1) * 0.4; q.roll = (side ? 1 : -1) * 0.12; q.headY = -q.twist * 0.5; q.head = 0.3; q.l = side ? [0.55, 0.15] : [0.15, 0.55]; q.k = side ? [-0.9, -0.3] : [-0.3, -0.9];
    q.to = side ? [[-0.62, 0.05, -0.3], [1.05, 1.35, -0.25]] : [[-1.05, 1.35, -0.25], [0.62, 0.05, -0.3]]; q.pole = d => [d, -0.4, 0.2];
  } else if (i === 2) {          /* floss: both arms one side, hips the other */
    const w = Math.sin(t * 8) > 0 ? 1 : -1, front = Math.sin(t * 4) > 0 ? -0.45 : 0.3; q.roll = -w * 0.16; q.twist = w * 0.12;
    q.to = [[w * 0.75 - 0.2, 0.25, front], [w * 0.75 + 0.2, 0.25, -front * 0.4]]; q.pole = d => [d, -0.6, 0.2];
  } else if (i === 3) {          /* the wave rolls from one hand to the other */
    const w = k => Math.sin(t * 6 - k * 1.6); q.roll = Math.sin(t * 6) * 0.1; q.head = 0.3 + Math.sin(t * 6 - 0.8) * 0.1;
    q.to = [[-1.1, 0.75 + w(0) * 0.35, -0.25], [1.1, 0.75 + w(1) * 0.35, -0.25]]; q.pole = d => [0, -w(d > 0 ? 1 : 0), 0.3];
  } else if (i === 5) {          /* breakdance: round and round, low, legs flying */
    const kick = Math.sin(t * 10); q.whirl = (t * 7) % 6.2832; q.y = HIP_ - 0.2 + Math.abs(kick) * 0.06; q.lean = -0.25; q.l = [1.2 + kick * 0.7, 1.2 - kick * 0.7]; q.k = [-0.5, -0.5]; q.ls = [0.7, 0.7];
    q.to = [[-0.8, -0.35, -0.2], [0.75 + kick * 0.2, 0.9, -0.3]]; q.pole = d => [d, 0.2, 0.4];
  } else if (i === 6) {          /* a drum roll on the belly */
    const w = Math.sin(t * 17); q.lean = 0.18; q.head = -0.05 + Math.sin(t * 4) * 0.2; q.roll = Math.sin(t * 4) * 0.08; q.y = HIP_ + Math.abs(w) * 0.03;
    q.to = [[-0.25, 0.3 + Math.max(0, w) * 0.3, -0.55], [0.25, 0.3 + Math.max(0, -w) * 0.3, -0.55]]; q.pole = d => [d, -0.2, 0.5];
  } else if (i === 7) {          /* star jumps */
    const j = (t % 0.8) / 0.8, up = Math.sin(j * Math.PI); q.y = HIP_ + up * 0.75; q.head = 0.3; q.k = [-0.3 - (1 - up) * 0.6, -0.3 - (1 - up) * 0.6]; q.ls = [0.2 + up * 0.8, 0.2 + up * 0.8];
    q.to = [-1, 1].map(d => [d * (0.55 + up * 0.55), 0.25 + up * 1.15, -0.15]); q.pole = d => [d, -0.3, 0.4];
  } else if (i === 8) {          /* the robot: snap, hold, snap */
    const n = Math.floor(t * 3) % 4; q.head = 0.2; q.headY = [0.5, 0, -0.5, 0][n]; q.twist = [-0.25, 0, 0.25, 0][n]; q.y = HIP_ + (n % 2) * 0.05;
    q.to = [[[-0.9, 0.9, -0.3], [0.55, 0.2, -0.55]], [[-0.55, 0.9, -0.55], [0.55, 0.9, -0.55]], [[-0.55, 0.2, -0.55], [0.9, 0.9, -0.3]], [[-0.55, 0.2, -0.55], [0.55, 0.2, -0.55]]][n]; q.pole = d => [d, -1, 0.1];
  } else {          /* backflip */
    const c = t % 1.5, crouch = c < 0.3 ? Math.sin(c / 0.3 * Math.PI / 2) : c < 0.45 ? 1 - (c - 0.3) / 0.15 : c > 1.05 ? Math.max(0, 1 - (c - 1.05) / 0.3) : 0, air = clamp((c - 0.35) / 0.7, 0, 1), tuck = Math.sin(air * Math.PI);
    q.y = HIP_ - crouch * 0.22 + tuck * 1.9; q.spin = smooth_(air) * 6.2832; q.lean = -0.5 * crouch; q.head = 0.2; q.l = [0.4 + tuck * 1.6, 0.4 + tuck * 1.6]; q.k = [-0.5 - tuck * 1.7, -0.5 - tuck * 1.7];
    const arm = air > 0.02 && air < 0.98 ? 1.3 : 2.4 * (1 - crouch) - 0.6 * crouch; q.a = [[arm, 0.45], [arm, 0.45]]; q.e = [0.3 + tuck * 1.3, 0.3 + tuck * 1.3];
  }
  return q;
}
function apePose(a, s, t) {
  const q = { y: HIP_, lean: -0.3, head: 0.22, a: [[0.34, 0.16], [0.34, 0.16]], e: [0.12, 0.12], l: [0.45, 0.45], k: [-0.7, -0.7], headY: 0, twist: 0, bend: 0, roll: 0, w: [0, 0], an: [0, 0], ls: [0.12, 0.12], long: [1, 1], leg: [1, 1] };
  const speed = a.speed;
  if (s.emote && s.mode === 'walk') return emotePose(q, s.emote.i, s.emote.t);
  if (s.mode === 'down' && s.rag !== undefined) {          /* a rag doll: tumbling, every limb doing its own thing, then it settles */
    const u = s.rag, loose = Math.max(0, 1 - u / 1.25), sn = (f, o) => Math.sin(u * f + o) * loose;
    q.y = 0.42 + Math.abs(sn(9, 0)) * 0.25; q.spin = -(1 - Math.pow(Math.max(0, 1 - u / 0.9), 2)) * 12.566 - (u > 0.9 ? 0 : 0); q.lean = -0.2 - (1 - loose) * 0.9; q.head = 0.2 + sn(17, 1) * 1.1; q.headY = sn(13, 2) * 1.2; q.roll = sn(11, 0.5) * 1.1; q.twist = sn(12, 3) * 0.9;
    q.a = [[1.2 + sn(19, 0) * 1.9, 1 + sn(14, 1) * 0.9], [1.2 + sn(16, 2) * 1.9, 1 + sn(21, 3) * 0.9]]; q.e = [0.5 + sn(23, 1), 0.5 + sn(18, 4)]; q.l = [0.9 + sn(15, 5) * 1.5, 0.9 + sn(20, 2) * 1.5]; q.k = [-1 + sn(22, 0), -1 + sn(17, 3)]; q.ls = [0.4 + sn(10, 1) * 0.4, 0.4 + sn(12, 4) * 0.4]; q.long = [1 + Math.abs(sn(13, 0)) * 0.35, 1 + Math.abs(sn(13, 2)) * 0.35];
  } else if (s.mantle !== undefined) {          /* over the top: hands push down, one knee comes up */
    const m = s.mantle, push = clamp(m / 0.7, 0, 1), knee = Math.sin(clamp((m - 0.4) / 0.6, 0, 1) * Math.PI);
    q.lean = -0.2 - Math.sin(m * Math.PI) * 0.9; q.head = 0.5 * (1 - m); q.a = [[2.9 - push * 2.3, 0.35], [2.9 - push * 2.3, 0.35]]; q.e = [Math.sin(push * Math.PI) * 1.8, Math.sin(push * Math.PI) * 1.8]; q.l = [0.45 + knee * 1.7, 0.3]; q.k = [-0.7 - knee * 1.5, -0.6];
  } else if (s.mode === 'climb') {
    const pull = s.pull !== undefined ? s.pull : (s.phase || 0) / 2.4, k = pull % 1, hand = Math.floor(pull) % 2 ? 1 : -1, r = k < 0.35 ? Math.sin(k / 0.35 * Math.PI / 2) : 1 - (k - 0.35) / 0.65;
    q.lean = -0.12; q.head = 0.5; q.headY = -hand * r * 0.35; q.y = HIP_ - 0.04; q.roll = -hand * r * 0.1; q.bend = Math.sin(pull * 6.283) * 0.14;
  } else if (s.mode === 'slide') {
    const w = Math.sin(t * 8) * 0.07;
    q.y = 0.34; q.lean = 0.24; q.head = -0.12; q.twist = 0.28; q.headY = -0.22; q.l = [0.35, 1.5]; q.k = [-2.05, -0.06]; q.leg = [1.05, 1.6]; q.ls = [0.3, 0.1];
    q.a = [[-0.75 + w, 0.85], [0.45 - w, 1.55]]; q.e = [0.25, 0.35]; q.long = [1.12, 1.1]; q.bend = 0.08; q.w = [-0.9, -0.2]; q.an = [1.3, -0.35];
  } else if (s.mode === 'air' && s.pound) {          /* one flip, then fists first at the ground */
    q.lean = 0.35; q.head = -0.25; q.a = [[0.15, 0.55], [0.15, 0.55]]; q.e = [0.1, 0.1]; q.l = [1.7, 1.7]; q.k = [-2.1, -2.1]; q.y = 0.5; q.spin = -Math.min(1, a.poundT / 0.15) * 6.2832;
  } else if (s.mode === 'air') {
    if (s.vy > 0) { const up = clamp(s.vy / 12, 0, 1); q.lean = -0.25 - up * 0.3; q.head = 0.35; q.twist = 0.18 * up; q.a = [[2.3 + up * 0.7, 0.45], [1.5 + up * 0.4, 0.8]]; q.e = [0.25, 0.8]; q.l = [1.5, 0.15]; q.k = [-1.9, -0.6]; q.bend = 0.28; q.w = [-0.7, -0.4]; q.an = [0.9, 0.5]; }
    else { q.lean = -0.45; q.a = [[1.6 + Math.sin(t * 16) * 0.25, 1.2], [1.6 - Math.sin(t * 16) * 0.25, 1.2]]; q.e = [0.35, 0.35]; q.l = [0.7, 0.9]; q.k = [-1, -1.2]; q.bend = -0.25; q.w = [Math.sin(t * 18) * 0.7, -Math.sin(t * 18) * 0.7]; q.an = [-0.45, -0.2]; }
  } else if (speed > 0.6) {          /* Banana Bandits' bounding knuckle gallop */
    const p = a.stride, sn = Math.sin(p), c = Math.cos(p), k = clamp(speed / 8.2, 0, 1), fast = clamp((speed - 5.6) / 3, 0, 1), c2 = Math.cos(p - 0.4), s2 = Math.sin(p - 0.4);
    q.lean = -0.5 - k * 0.45 + c * 0.16 * k; q.head = 0.38 + k * 0.45 - c * 0.14; q.y = HIP_ - 0.08 + (0.5 + 0.5 * sn) * (0.2 + fast * 0.08) * k; q.gallop = fast;          /* (a big happy bound, fists on the floor) */
    q.twist = Math.sin(p - 0.2) * (0.09 + 0.13 * fast) * k; q.roll = c * (0.04 + 0.06 * fast) * k + a.bank * 0.28; q.headY = -q.twist * 0.8;
    q.a = [[0.6 + sn * (1.05 + 0.35 * fast) * k, 0.16 + Math.max(0, c) * 0.22 * fast], [0.6 + s2 * (1.05 + 0.35 * fast) * k, 0.16 + Math.max(0, c2) * 0.22 * fast]];
    q.e = [0.15 + Math.max(0, c) * 0.8, 0.15 + Math.max(0, c2) * 0.8];
    q.l = [0.55 - sn * 1.1 * k, 0.55 - Math.sin(p - 0.35) * 1.1 * k]; q.k = [-0.65 - Math.max(0, -c) * 1.1, -0.65 - Math.max(0, -c) * 1.1];
    q.bend = Math.sin(p + 0.9) * 0.24 * k; q.w = [Math.sin(p - 1.3) * 0.85 * k, Math.sin(p - 1.7) * 0.85 * k]; q.an = [-Math.sin(p - 0.9) * 0.75 * k, -Math.sin(p - 1.25) * 0.75 * k];
  } else {
    const breath = Math.sin(t * 2.6), idle = s.idle === undefined ? a.idle : s.idle, turn_ = Math.floor((idle - 4) / 6), k = ((idle - 4) % 6) / 0.34, fidget = turn_ % 2 ? 1 + (turn_ - 1) / 2 % 3 : 4;
    q.y += breath * 0.022; q.lean += breath * 0.035; q.a = [[0.34 + breath * 0.04, 0.16 + breath * 0.04], [0.34 + breath * 0.04, 0.16 + breath * 0.04]];
    q.headY = Math.sin(idle * 0.9) * 0.45 * clamp(idle - 0.8, 0, 1); q.head += Math.sin(idle * 1.7) * 0.07; q.bend = breath * 0.06; q.w = [Math.sin(t * 2.6 - 1) * 0.16, Math.sin(t * 2.6 - 1.4) * 0.16];
    if (idle > 4 && k >= 0 && k < 4) {
      const e = Math.min(1, Math.sin(k / 4 * Math.PI) * 2), to = (x, y) => x + (y - x) * e;
      if (fidget === 1) { q.a[1] = [to(q.a[1][0], 2.75), to(q.a[1][1], 0.45)]; q.e[1] = to(q.e[1], 1.9 + Math.sin(t * 24) * 0.3); q.head = to(q.head, 0.05); q.headY = to(q.headY, 0.25); q.roll = 0.09 * e; }
      else if (fidget === 2) { q.a = q.a.map(([x, y]) => [to(x, 2.9), to(y, 0.95)]); q.e = [to(q.e[0], 0.5), to(q.e[1], 0.5)]; q.lean = to(q.lean, 0.22); q.head = to(q.head, 0.85); q.headY = to(q.headY, 0); q.y += 0.07 * e; }
      else if (fidget === 3) { q.a[1] = [to(q.a[1][0], -0.75), to(q.a[1][1], 0.2)]; q.e[1] = to(q.e[1], 1.15 + Math.sin(t * 22) * 0.28); q.twist = 0.3 * e; q.headY = to(q.headY, -0.75); q.lean = to(q.lean, -0.5); }
      else {          /* boom boom boom boom: the chest pound */
        const f = k % 1, jolt = f > 0.6 ? 1 - (f - 0.6) / 0.4 : 0; q.y = HIP_ + 0.09 - jolt * 0.04; q.lean = 0.16 + jolt * 0.04; q.head = 0.45 + jolt * 0.08; q.headY = 0; q.twist = (Math.floor(k) % 2 ? 1 : -1) * jolt * 0.1; q.beat = k;
      }
    }
  }
  return q;
}
/* ---------- climbing, the Banana Bandits way: hands and feet take hold of real spots on the rock. A limb stays put
   while the body moves past it, then lets go, swings up off the wall and takes hold again, opposite hand and foot together.
   (All its measurements are in Banana Bandits' units, times S) ---------- */
function stretched(root, target, l1, l2, pole, most) {
  const d = sub(target, root), dist = Math.hypot(...d) || 1e-4, way = d.map(v => v / dist), stretch = clamp(dist / ((l1 + l2) * 0.98), 1, most), a = l1 * stretch, b = l2 * stretch, far = Math.min(dist, (a + b) * 0.999);
  const along = (a * a - b * b + far * far) / (2 * far), off = Math.sqrt(Math.max(0, a * a - along * along)), dot_ = pole[0] * way[0] + pole[1] * way[1] + pole[2] * way[2], side = norm(pole.map((v, i) => v - way[i] * dot_));
  return [root.map((v, i) => v + way[i] * along + side[i] * off), root.map((v, i) => v + way[i] * far)];
}
function climbLimbs(who, s, dt, set_, chest, root, wrists, ankles) {
  const C = K.chimp, S = 0.74, n = s.normal, t = [n[2], 0, -n[0]], pos = { x: s.x, y: s.y, z: s.z };
  const spot = (side, width, h, proud, hand) => moves.gripFor(pos, n, t, side * width * S, h * S, proud, hand);
  const pull = s.pull !== undefined ? s.pull : (s.phase || 0) / 2.4, cyc = Math.floor(pull), k = pull % 1;
  let g = who.grip;
  if (!g || Math.hypot(s.x - g.x, s.y - g.y, s.z - g.z) > 1.5) g = who.grip = { cyc, hands: [-1, 1].map((d, i) => ({ cur: spot(d, 0.66, 1.85 - i * 0.45, 0.07, true), from: null })), feet: [-1, 1].map((d, i) => ({ cur: spot(d, 0.34, 0.1 + i * 0.25, 0.11, false), from: null })) };
  g.x = s.x; g.y = s.y; g.z = s.z;
  if (cyc !== g.cyc) { g.cyc = cyc; const h = ((cyc % 2) + 2) % 2; g.hands[h].from = g.hands[h].cur.slice(); g.feet[1 - h].from = g.feet[1 - h].cur.slice(); }
  const ease = 1 - Math.exp(-18 * dt);
  const take = (limb, d, width, goal, proud, hand, lo, hi) => {
    if (limb.from) {
      const u = clamp(k / 0.4, 0, 1), e = u * u * (3 - 2 * u), to = spot(d, width, goal, proud, hand), lift = Math.sin(u * Math.PI) * 0.12;
      limb.cur = [0, 1, 2].map(j => limb.from[j] + (to[j] - limb.from[j]) * e + n[j] * lift);
      if (u >= 1) limb.from = null;
    } else {          /* holding. Out of reach: the grip slides, it never jumps */
      const h = clamp((limb.cur[1] - s.y) / S, lo, hi), to = spot(d, width, h, proud, hand), away = Math.hypot(limb.cur[0] - to[0], limb.cur[1] - to[1], limb.cur[2] - to[2]);
      if (away > 0.28) limb.cur = limb.cur.map((v, j) => v + (to[j] - v) * ease);
    }
    return limb.cur;
  };
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, sh = at(chest, d * 0.52, 0.58, -0.04), hand = take(g.hands[i], d, 0.66, 2.15, 0.07, true, 0.85, 2.3);
    const [elbow, end] = stretched(sh, hand, 0.42 * S, 0.5 * S, [t[0] * d + n[0] * 0.6, -0.7, t[2] * d + n[2] * 0.6], 1.6);
    C.bone(set_.upper, sh, elbow, 0.42, n, S); C.bone(set_.fore, elbow, end, 0.36, n, S);
    C.fist(set_, end, [-n[0] * 0.4, 1, -n[2] * 0.4], n, d, S); wrists.push(end);
    const hip = at(root, d * 0.21, -0.04, 0.05), foot = take(g.feet[i], d, 0.34, 0.42, 0.11, false, -0.08, 0.5);
    const [knee, ankle] = stretched(hip, foot, 0.22 * S, 0.29 * S, [t[0] * d + n[0] * 0.5, 0.25, t[2] * d + n[2] * 0.5], 1.45);
    C.bone(set_.thigh, hip, knee, 0.22, n, S); C.bone(set_.shin, knee, ankle, 0.2, n, S);
    C.foot(set_, ankle, [-n[0], 0, -n[2]], [0, 1, 0], S); ankles.push(ankle);
  }
}
/* a fist or a foot about to go into the rock is set on top of it instead */
function clearOf(pt, r) { for (let n = 0; n < 3; n++) { const h = probe(pt[0], pt[1], pt[2]); if (h.d >= r) break; pt[0] += h.nx * (r - h.d); pt[1] += h.ny * (r - h.d); pt[2] += h.nz * (r - h.d); } }
function apeBody(who, s, dt) {
  const C = K.chimp, set_ = C.get(who.colour), S = 0.74, t = s.t + who.colour * 1.7;
  const a = who.ape || (who.ape = { x: s.x, z: s.z, speed: 0, stride: 0, idle: 0, face: s.face, bank: 0, q: null, v: {}, air: false, fall: 0, squash: 1, sv: 0 });
  const step_ = dt > 0 ? Math.hypot(s.x - a.x, s.z - a.z) / dt : 0, fx = -Math.sin(s.face), fz = -Math.cos(s.face), ahead = (s.x - a.x) * fx + (s.z - a.z) * fz;
  { const now = s.speed !== undefined ? s.speed : step_; if (now < 30) a.speed += (now - a.speed) * (1 - Math.exp(-14 * dt)); } a.x = s.x; a.z = s.z;
  { const v = a.speed / S, was_ = a.stride; a.stride += (s.speed === undefined && ahead < -0.002 ? -1 : 1) * Math.min(v * 1.15, 9.5 + v * 0.2) * dt;          /* (Banana Bandits' beat) */
    if (s.mode === 'walk' && a.speed > 1.5 && Math.floor(a.stride / Math.PI) !== Math.floor(was_ / Math.PI)) K.sound(s.me ? 'step' : 'farstep', s.x, s.y, s.z); }
  a.idle = a.speed > 0.5 || s.mode !== 'walk' ? 0 : a.idle + dt;
  const turned = Math.atan2(Math.sin(s.face - a.face), Math.cos(s.face - a.face)); a.face += turned * (1 - Math.exp(-16 * dt));
  a.bank += (clamp(turned * 2.5, -1, 1) * clamp(a.speed / 5, 0, 1) - a.bank) * (1 - Math.exp(-9 * dt));
  /* lie along the hill, so fists and feet meet a slope instead of sinking into it */
  { let tilt = 0; if (s.mode === 'walk') { const fall = d => { const x = s.x + fx * d, z = s.z + fz * d, t_ = cast(x, s.y + 0.7, z, 0, -1, 0, 1.4); return t_ > 0 ? 0.7 - t_ : null; }, f_ = fall(0.45), b_ = fall(-0.45); if (f_ !== null && b_ !== null) tilt = clamp(Math.atan((f_ - b_) / 0.9), -0.45, 0.45); } a.tilt = (a.tilt || 0) + (tilt - (a.tilt || 0)) * (1 - Math.exp(-8 * dt)); }
  /* squash on landing, stretch as you fly */
  if (s.mode === 'air') a.fall = Math.max(0, -(s.vy || 0)); else if (a.fall > 4) { a.squash = Math.max(0.68, 1 - a.fall * 0.022); a.sv = 0; a.fall = 0; }
  const tall = s.mode === 'air' ? clamp(1 + Math.abs(s.vy || 0) * 0.011, 1, 1.2) : 1;
  if (!s.pound && a.poundT > 0 && a.q) { a.q.spin = 0; a.v = {}; }
  a.poundT = s.pound ? (a.poundT || 0) + dt : 0;
  const want = apePose(a, s, t), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
  for (let i = 0; i < n; i++) { a.sv += ((tall - a.squash) * 320 - a.sv * 15) * h; a.squash = clamp(a.squash + a.sv * h, 0.6, 1.3); }
  if (!a.q) a.q = JSON.parse(JSON.stringify(want));
  if (want.spin === undefined && a.q.spin) a.q.spin = Math.atan2(Math.sin(a.q.spin), Math.cos(a.q.spin)) * Math.exp(-12 * dt);          /* (cut off mid flip: roll on round, no snap) */
  if (want.beat !== undefined && !s.me) { const hit = want.beat % 1 >= 0.6 ? Math.floor(want.beat) : -1; if (hit >= 0 && hit !== a.thump) K.sound('thump', s.x, s.y, s.z); a.thump = hit; }
  const LOOSE = { e: 0.55, k: 0.6, w: 0.34, an: 0.36, head: 0.5, headY: 0.5, bend: 0.6, twist: 0.7 };
  const spring = (x, key, goal, soft) => { const stiff = 520 * soft, damp = 2 * 0.58 * Math.sqrt(520) * Math.sqrt(soft) * (soft < 1 ? 0.85 : 1); for (let i = 0; i < n; i++) { a.v[key] = (a.v[key] || 0) + ((goal - x) * stiff - (a.v[key] || 0) * damp) * h; x += a.v[key] * h; } return x; };
  const q = a.q;
  for (const key in want) {
    if (key === 'beat' || key === 'gallop' || key === 'fours' || key === 'to' || key === 'pole' || key === 'whirl') continue;          /* (turned directly, never sprung) */
    if (key === 'spin' || ((want.spin !== undefined || (s.emote && s.emote.i === 7)) && key === 'y')) { q[key] = want[key]; continue; }
    const soft = LOOSE[key] || 1;
    if (Array.isArray(want[key])) q[key] = q[key].map((x, i) => Array.isArray(x) ? x.map((y, j) => spring(y, key + i + j, want[key][i][j], soft)) : spring(x, key + i, want[key][i], soft));
    else q[key] = spring(q[key], key, want[key], soft);
  }
  const st = a.squash, wide = 1 / Math.sqrt(st), gripping = s.mode === 'climb' && !!s.normal, shove = gripping ? [s.normal[0] * 0.08, 0, s.normal[2] * 0.08] : who.push;          /* (on the rock: room for his nose) */
  const root = M(move(s.x + shove[0], s.y + shove[1], s.z + shove[2]), ry(a.face + (want.whirl || 0)), rx(a.tilt), size(wide * S, st * S, wide * S), move(0, 0, 0), rz(q.roll), move(0, q.y + 0.34, -0.16), rx(q.spin || 0), move(0, -0.34, 0.16));
  const hips = M(root, ry(-q.twist * 0.6), rx(q.lean * 0.4)), belly = M(root, ry(q.twist * 0.3), rx(q.lean)), chest = M(belly, move(0, 0.3, 0.02), ry(q.twist * 0.7), rx(q.bend), move(0, -0.3, -0.02));
  const head_ = M(chest, move(0, 0.72, -0.22), ry(q.headY), rx(q.head));
  C.put(set_.hips, hips); C.put(set_.torso, belly); C.put(set_.chest, chest); C.put(set_.head, head_);
  const wrists = [], ankles = [], mitts = [];
  if (gripping) { climbLimbs(who, s, dt, set_, chest, root, wrists, ankles); who.pose = null; return { head_, chest, hips, wrists, ankles }; }
  who.grip = null;
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1;
    if (want.beat !== undefined) {          /* fists landing on the chest, one then the other */
      const strike = Math.floor(want.beat), f = want.beat - strike, hit = f < 0.6 ? Math.pow(f / 0.6, 3) : 1 - (f - 0.6) / 0.4 * 0.75, k = strike % 2 === i ? hit : 0.2;
      const from = at(chest, d * 0.56, 0.6, -0.04), to = at(chest, d * lerp_(0.42, 0.16, k), lerp_(0.62, 0.4, k), lerp_(-0.86, -0.47, k));
      const [elbow, end] = moves.reach(from, to, 0.42 * S, 0.4 * S, dir(chest, d, -0.5, 0.05));
      C.bone(set_.upper, from, elbow, 0.42, [0, 0, 1], S); C.bone(set_.fore, elbow, end, 0.36, [0, 0, 1], S); C.fist(set_, end, dir(chest, -d * 0.7, 0, 0.7), dir(chest, 0, 0, -1), d, S); wrists.push(end);
    } else if (want.to) {
      const from = at(chest, d * 0.56, 0.6, -0.04), h_ = want.to[i], to = at(chest, h_[0], h_[1], h_[2]), pl = want.pole(d), [elbow, end] = moves.reach(from, to, 0.42 * S, 0.4 * S, dir(chest, pl[0], pl[1], pl[2]));
      C.bone(set_.upper, from, elbow, 0.42, [0, 0, 1], S); C.bone(set_.fore, elbow, end, 0.36, [0, 0, 1], S); C.fist(set_, end, norm(sub(end, elbow)), dir(chest, 0, 0, -1), d, S); wrists.push(end);
    } else if (want.gallop !== undefined && !s.emote) {          /* knuckles down: plant, shove back, swing high, reach on */
      const fast = want.gallop, ph = a.stride + (i ? Math.PI * (1 - fast * 0.82) : 0), ax = -Math.sin(a.face), az = -Math.cos(a.face), gx = -az, gz = ax;
      const reach_ = 0.52 + Math.cos(ph) * (0.34 + fast * 0.14), up = Math.max(0, -Math.sin(ph)), x = s.x + ax * reach_ + gx * d * 0.4, z = s.z + az * reach_ + gz * d * 0.4;
      const down_ = cast(x, s.y + 0.8, z, 0, -1, 0, 1.6), ground = down_ > 0 ? clamp(s.y + 0.8 - down_, s.y - 0.45, s.y + 0.5) : s.y;
      const from = at(chest, d * 0.54, 0.6, -0.04), [elbow, end] = stretched(from, [x, ground + 0.13 + up * (0.34 + fast * 0.2), z], 0.42 * S, 0.45 * S, [gx * d * 0.7 - ax * 0.5, 0.35, gz * d * 0.7 - az * 0.5], 1.6);
      C.bone(set_.upper, from, elbow, 0.42, [-ax, 0, -az], S); C.bone(set_.fore, elbow, end, 0.36, [-ax, 0, -az], S);
      C.fist(set_, end, [ax * up * 1.6, -1, az * up * 1.6], [ax, 0.15, az], d, S * 1.04); wrists.push(end);
    } else {
      const sh = M(chest, move(d * 0.56, 0.6, -0.04), rz(d * q.a[i][1]), rx(q.a[i][0]), size(1, q.long[i], 1)), fore = M(sh, move(0, -0.42, 0), rx(q.e[i])), hand = M(fore, move(0, -0.38, 0), rx(q.w[i]));
      C.put(set_.upper, sh); C.put(set_.fore, fore); C.put(set_.hand, hand); wrists.push(at(hand, 0, -0.1, 0));
    }
    const hip = M(root, move(d * 0.21, -0.04, 0.05), rz(d * q.ls[i]), rx(q.l[i]), size(1, q.leg[i], 1)), shin = M(hip, move(0, -0.22, 0), rx(q.k[i])), foot = M(shin, move(0, -0.2, 0), rx(q.an[i]));
    C.put(set_.thigh, hip); C.put(set_.shin, shin); C.put(set_.foot, foot); ankles.push(at(foot, 0, 0, 0));
  }
  who.pose = null;
  return { head_, chest, hips, wrists, ankles };
}

/* when the body changes from one kind of moving to another (picking something up, starting to climb), every part
   glides from where it was to where it now belongs over a moment, instead of jumping there */
const handed = m => Math.sign(m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]));
function between(m, was, moved, e) {
  if (handed(m) !== handed(was)) return m;
  const out = new Float32Array(m), ax = [], long = [];
  for (let c = 0; c < 3; c++) {
    const a = [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]], w = [was[c * 4], was[c * 4 + 1], was[c * 4 + 2]], la = Math.hypot(...a) || 1e-6, lw = Math.hypot(...w) || 1e-6;
    ax.push(a.map((v, i) => v / la + (w[i] / lw - v / la) * e)); long.push(la + (lw - la) * e);
  }
  /* keep the three axes square to each other; if they nearly fold flat (turned half round) just take the new pose */
  const y = ax[1], ly = Math.hypot(...y); if (ly < 0.25) return m; for (let i = 0; i < 3; i++) y[i] /= ly;
  let z = ax[2]; const d = z[0] * y[0] + z[1] * y[1] + z[2] * y[2]; z = z.map((v, i) => v - y[i] * d); const lz = Math.hypot(...z); if (lz < 0.25) return m; z = z.map(v => v / lz);
  let x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; if (x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0 && handed(m) < 0) x = x.map(v => -v);
  [x, y, z].forEach((v, c) => { for (let i = 0; i < 3; i++) out[c * 4 + i] = v[i] * long[c]; });
  for (let c = 12; c < 15; c++) out[c] = m[c] + (was[c] + moved[c - 12] - m[c]) * e;
  return out;
}
function blender(who, s, rig, dt) {
  const b = who.blend || (who.blend = { rig, k: 0, last: new Map(), next: new Map(), n: new Map(), x: s.x, y: s.y, z: s.z });
  if (b.rig !== rig) { b.rig = rig; b.k = 1; }
  if (Math.hypot(s.x - b.x, s.y - b.y, s.z - b.z) > 2.5) { b.k = 0; b.last.clear(); }          /* moved far in one go: nothing to glide from */
  const moved = [s.x - b.x, s.y - b.y, s.z - b.z]; b.x = s.x; b.y = s.y; b.z = s.z;
  b.k = Math.max(0, b.k - dt / 0.2); [b.last, b.next] = [b.next, b.last]; b.next.clear(); b.n.clear();
  return (piece, m) => {
    const i = b.n.get(piece) || 0; b.n.set(piece, i + 1); let list = b.next.get(piece); if (!list) b.next.set(piece, list = []);
    const was = (b.last.get(piece) || [])[i]; let out = m;
    if (was && b.k > 0) out = between(m, was, moved, b.k * b.k * (3 - 2 * b.k));
    list[i] = out; return out;
  };
}
/* s: where they are and what they are doing. Returns where a held thing should be drawn */
function drawPerson(who, s, dt) {
  const set = sets[who.colour], q = targets(s);
  throwing(who, s, q, dt); using(s, q, s.t);
  /* ease everything, so no pose ever snaps */
  const want = [q.hipY, q.lean, q.roll, q.twist, q.lay, q.lift, q.head, q.turn];
  for (const h of q.hands) want.push(...h.p, ...norm(h.f), ...norm(h.b), ...h.pole, h.curl);
  for (const f of q.feet) want.push(...f.p, ...norm(f.toe), ...f.pole);
  if (!who.pose) who.pose = want.slice();
  const quick = who.fling > 0 ? 34 : s.mode === 'walk' || s.mode === 'crouch' ? 18 : 12, e = 1 - Math.exp(-quick * dt);
  for (let i = 0; i < want.length; i++) who.pose[i] += (want[i] - who.pose[i]) * e;
  let n = 0; const take = c => who.pose.slice(n, n += c), [hipY, lean, roll, twist, lay, lift, head, turn] = take(8);
  const hands = q.hands.map(() => ({ p: take(3), f: take(3), b: take(3), pole: take(3), curl: take(1)[0] })), feet = q.feet.map(() => ({ p: take(3), toe: take(3), pole: take(3) }));
  /* jelly: it wobbles after every bump, stretches as it flies and squashes as it lands */
  const vy = dt > 0 ? (s.y - who.lastY) / dt : 0; who.lastY = s.y;
  const acc = clamp(vy - who.vy, -6, 6); who.vy = vy; who.bounceV += (acc * 0.3 - who.bounce * 160 - who.bounceV * 9) * dt; who.bounce = clamp(who.bounce + who.bounceV * dt, -0.2, 0.2);
  const stretch = clamp((s.mode === 'air' ? Math.min(Math.abs(s.vy || 0), 14) * 0.012 : 0) + who.bounce + (s.mode === 'walk' ? Math.abs(Math.cos(s.phase)) * 0.045 * s.k - 0.022 * s.k : Math.sin(s.t * 2.2) * 0.012), -0.18, 0.18), fat = 1 - stretch * 0.55;
  const lying = clamp(-lean / 1.38, 0, 1);
  const shove = s.base || s.grips ? [0, 0, 0] : who.push;
  const base = s.base || M(move(s.x + shove[0], s.y + shove[1] + Math.sin(clamp(lay, 0, 1.5708)) * 0.22 + lift + (s.mode === 'swim' ? lying * 0.05 - 0.06 : 0), s.z), ry(s.face), rx(lay), move(0, s.mode === 'down' ? lay * 0.12 : 0, s.mode === 'rope' ? 0.54 : 0));
  const hips = M(base, move(0, hipY * (s.mode === 'swim' || s.base ? 1 : 0.6) * (1 + stretch), s.mode === 'swim' ? lying * 0.3 : 0), rx(lean), rz(roll), size(1, 1 + stretch, 1));
  const sway = s.mode === 'walk' && s.k < 0.1 ? Math.sin(s.t * 0.9 + who.colour * 2) : 0;
  const chest = M(hips, ry(twist + sway * 0.05), move(0, -0.02, 0), rz(sway * 0.035));
  const hm = M(chest, move(0, 0.29, -0.012), ry(clamp(turn - twist * 0.5, -0.5, 0.5)), rx(head * 0.6), rz(Math.sin(s.t * 1.7) * 0.03 + who.bounce * 0.9), size(BIG));
  let head_, J;
  const busy = s.hold || (s.grips && s.mode !== 'climb') || s.base || s.wrap > 0 || s.wave || s.cheer || (s.act && LASTS[s.act.name] && s.act.t < LASTS[s.act.name]);
  const free__ = !busy && (s.mode === 'walk' || s.mode === 'air' || s.mode === 'slide' || (s.mode === 'climb' && !!s.grips) || (s.mode === 'down' && s.rag !== undefined));
  K.chimp.filter(blender(who, s, free__ && s.mode !== 'climb' ? 'ape' : s.mode === 'climb' || s.mode === 'rope' || s.mode === 'swim' ? s.mode : 'hands', dt));
  if (free__) {
    const b = apeBody(who, s, dt);
    head_ = b.head_; J = who.j = { head: at(head_, 0, 0.17, 0), chest: at(b.chest, 0, 0.36, 0), hips: at(b.hips, 0, 0, 0), pack: at(b.chest, 0, 0.3, 0.3), wrists: b.wrists, ankles: b.ankles };
  } else {
    who.ape = null;
  const out = [], C = K.chimp, set_ = C.get(who.colour), BIG_ = 0.74, breath = 1 + Math.sin(s.t * 2.3 + who.colour) * (s.tired ? 0.05 : 0.018);
    C.put(set_.hips, M(hips, size(BIG_, BIG_, BIG_))); C.put(set_.torso, M(hips, size(BIG_ * fat, BIG_, BIG_ * fat * breath)));
    C.put(set_.chest, M(chest, size(BIG_ * fat, BIG_, BIG_ * fat * breath)));
    head_ = M(chest, move(0, 0.72 * BIG_, -0.22 * BIG_), ry(clamp(turn - twist * 0.5, -0.6, 0.6)), rx(head * 0.6), rz(Math.sin(s.t * 1.7) * 0.03 + who.bounce * 0.9), size(BIG_));
    C.put(set_.head, head_);
    J = who.j = { head: at(head_, 0, 0.17, 0), chest: at(chest, 0, 0.36, 0), hips: at(hips, 0, 0, 0), pack: at(chest, 0, 0.3, 0.3), wrists: [], ankles: [] };
    const mitts = [];
    const free_ = !s.grips && !s.hold && s.mode !== 'rope' && !(s.wrap > 0);
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, h = hands[i];
      /* a chimp's shoulders are broad and its arms long, so a swinging hand is carried further out */
      let wrist = free_ ? at(chest, d * 0.41 + (h.p[0] - d * 0.245) * 1.2, 0.44 + (h.p[1] - 0.26) * 1.15, h.p[2] * 1.2) : at(chest, h.p[0], h.p[1] + 0.02, h.p[2]);
      let fingers = dir(chest, h.f[0], h.f[1], h.f[2]), back = dir(chest, h.b[0], h.b[1], h.b[2]), curl = h.curl, pole = dir(chest, h.pole[0], h.pole[1], h.pole[2]);
      if (s.grips) { const g = s.grips[i], nn = s.normal, tt = [nn[2], 0, -nn[0]]; wrist = [g.cur[0] + nn[0] * 0.08, g.cur[1] - 0.1, g.cur[2] + nn[2] * 0.08]; fingers = [-nn[0] * 0.4, 1, -nn[2] * 0.4]; back = nn; curl = g.t < 1 ? 0 : 0.65; pole = [tt[0] * d + nn[0] * 0.5, -0.6, tt[2] * d + nn[2] * 0.5]; }
      /* floppy: the hands trail after the body and swing on past */
      if (free_ && s.mode !== 'swim' && !s.wave) {
        const f_ = who.flop[i];
        if (!f_.p || Math.hypot(f_.p[0] - wrist[0], f_.p[1] - wrist[1], f_.p[2] - wrist[2]) > 0.9) { f_.p = wrist.slice(); f_.v = [0, 0, 0]; }
        for (let k = 0, h_ = Math.min(dt, 0.05) / 3; k < 3; k++) for (let c = 0; c < 3; c++) { f_.v[c] += ((wrist[c] - f_.p[c]) * 190 - f_.v[c] * 13) * h_; f_.p[c] += f_.v[c] * h_; }
        const off = [0, 1, 2].map(c => f_.p[c] - wrist[c]), far = Math.hypot(...off), keep = far > 0.2 ? 0.2 / far : 1;
        wrist = wrist.map((v, c) => v + off[c] * keep);
      } else who.flop[i].p = null;
      const shoulder = at(chest, d * 0.4, 0.44, -0.03), shaped = s.mode === 'rope' ? moves.gripGlove(0.05 / 1.42, set_.tan) : i === 1 && q.holdHand && s.hold && s.hold.grip ? moves.gripGlove(s.hold.wrap / 1.42, set_.tan) : null;
      const [elbow, end] = moves.reach(shoulder, wrist, 0.31, 0.3, pole);
      C.bone(set_.upper, shoulder, elbow, 0.42, [0, 0, 1], BIG_ * 0.82); C.bone(set_.fore, elbow, end, 0.36, [0, 0, 1], BIG_ * 0.82);
      J.wrists.push(end);
      mitts.push({ wrist: end, fingers, back, d, curl, shaped });
    }
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1, hip = at(hips, d * 0.155, -0.03, 0.035), f = feet[i];
      let ankle = at(base, f.p[0] * 1.2, f.p[1] + 0.01, f.p[2]), toe = dir(base, f.toe[0], f.toe[1], f.toe[2]), pole = dir(base, f.pole[0], f.pole[1], f.pole[2]);
      if (s.mode === 'swim') { ankle = at(hips, f.p[0] * 1.2, f.p[1] - 0.74, f.p[2]); toe = dir(hips, f.toe[0], f.toe[1], f.toe[2]); pole = dir(hips, f.pole[0], f.pole[1], f.pole[2]); }
      if (s.grips) { const g = s.grips[2 + i], nn = s.normal, tt = [nn[2], 0, -nn[0]]; ankle = [g.cur[0] + nn[0] * 0.12, g.cur[1] + 0.02, g.cur[2] + nn[2] * 0.12]; toe = [-nn[0], 0, -nn[2]]; pole = [tt[0] * d * 1.4 + nn[0] * 0.5, 0.35, tt[2] * d * 1.4 + nn[2] * 0.5]; }
      if (!s.base && !s.grips && s.mode !== 'swim') for (let n_ = 0; n_ < 2; n_++) { const p_ = probe(ankle[0], ankle[1], ankle[2]); if (p_.d >= 0.11) break; const k = 0.11 - p_.d; ankle = [ankle[0] + p_.nx * k, ankle[1] + p_.ny * k, ankle[2] + p_.nz * k]; }
      const [knee, end] = moves.reach(hip, ankle, 0.165, 0.155, pole);
      J.ankles.push(end);
      C.bone(set_.thigh, hip, knee, 0.22, [0, 0, 1], BIG_); C.bone(set_.shin, knee, end, 0.2, [0, 0, 1], BIG_);
      C.foot(set_, end, toe, s.mode === 'climb' ? [0, 1, 0] : [base[4], base[5], base[6]], BIG_);
    }
    if (s.wrap > 0) { bandage(out, at(chest, -0.36, 0.4, 0), J.wrists[0], Math.min(1, s.wrap)); stream(out); }
    for (const m of mitts) { if (m.shaped) moves.mitt(m.wrist, m.fingers, m.back, m.d, m.curl, 1.55, set_.tan, m.shaped); else C.fist(set_, m.wrist, m.fingers, m.back, m.d, BIG_ * 0.82); }
  }
  /* a top hat, with three little lights on the band for the knocks it can still take */
  const lamps = s.lamps === undefined ? 3 : s.lamps;
  const hat = M(head_, move(0, 0.47, 0.05), size(1.12), rz(-0.06 + who.bounce * 0.9 + Math.sin(s.t * 2.1) * 0.015), rx(clamp(0.07 - who.bounce * 0.7, -0.15, 0.25)));
  draw(set.hat, hat);
  const flick = lamps === 1 && Math.sin(s.t * 23) > 0.2;
  for (let i = 0; i < 3; i++) draw(i < lamps && !flick ? set.bulb : set.off, M(hat, ry((1 - i) * 0.42), move(0, 0.053, -0.19)));
  /* anything now inside rock shoves the whole body clear, a little at a time */
  if (!s.base && !s.grips) {
    const want_ = [0, 0, 0];
    for (const [p, r] of [[J.head, 0.29], [J.chest, 0.26], [J.hips, 0.25]]) { const p_ = probe(p[0], p[1], p[2]); if (p_.d < r) { const k = r - p_.d, nn = [p_.nx, p_.ny, p_.nz]; for (let c = 0; c < 3; c++) { const v = who.push[c] + nn[c] * k; if (Math.abs(v) > Math.abs(want_[c])) want_[c] = v; } } else for (let c = 0; c < 3; c++) if (p_.d < r + 0.06 && Math.abs(who.push[c]) > Math.abs(want_[c])) want_[c] = who.push[c]; }
    const e2 = 1 - Math.exp(-18 * dt); for (let c = 0; c < 3; c++) who.push[c] = clamp(who.push[c] + (want_[c] - who.push[c]) * e2, -0.6, 0.6);
  }
  K.chimp.filter(null);
  if (q.holdAt) return at(chest, q.holdAt[0], q.holdAt[1], q.holdAt[2]);
  if (!q.holdHand) return null;
  const fw = norm(dir(chest, ...hands[1].f)), bk0 = norm(dir(chest, ...hands[1].b)), along = fw[0] * bk0[0] + fw[1] * bk0[1] + fw[2] * bk0[2];
  return { w: J.wrists[1], f: fw, b: norm([bk0[0] - fw[0] * along, bk0[1] - fw[1] * along, bk0[2] - fw[2] * along]), s: 1.42 };
}
/* the bandage: a flat white strip wound along an arm from the hand up, as far as you have got */
function bandage(out, shoulder, wrist, done) {
  const d = sub(wrist, shoulder), far = Math.hypot(...d) || 0.01, a = d.map(x => x / far), u = norm(cross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(a, u), turns = 5, N = Math.max(1, Math.round(done * turns * 16));
  const pt = (i, edge) => { const t = i / 16, along = 1.02 - (t / turns) * 0.7 + edge * 0.075, q = t * 6.2832, rr = 0.074 + (1 - along) * 0.04 + (i % 2) * 0.002, n = [0, 1, 2].map(k => u[k] * Math.cos(q) + v[k] * Math.sin(q)); return { p: [0, 1, 2].map(k => shoulder[k] + d[k] * along + n[k] * rr), n }; };
  for (let i = 0; i < N; i++) { const A = pt(i, -0.5), B = pt(i + 1, -0.5), C = pt(i + 1, 0.5), D = pt(i, 0.5); for (const q of [A, B, C, A, C, D]) corner(out, q.p, q.n, [0.98, 0.96, 0.9], W, 0); }
}
/* your own front, seen when you look down */
function drawChest(who, x, y, z, face) {
  const set_ = K.chimp.get(who.colour), m = M(move(x, y - 0.1, z), ry(face), rx(-0.04), move(0, 0, 0.09), size(0.52, 0.56, 0.46));
  K.chimp.put(set_.hips, m); K.chimp.put(set_.torso, m);
}
return { person, drawPerson, drawChest, bandage, colours: K.chimp.colours };
};
})(this);
