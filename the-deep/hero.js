'use strict';
/* The Deep: the explorers. One soft, boneless blob of a creature in a single colour with a few spots: no clothes, no
   pack, nothing to poke through anything else. Arms and legs grow out of it and bend like dough, it squashes when it
   lands and stretches when it leaps, and the three lights on its top hat show how many knocks it can still take. */
(function (root) {
root.DeepHero = function (K, moves) {
const { probe, ball, part, draw, stream, M, size, move, rx, ry, rz, norm, cross, sub, clamp, mix, smooth, corner } = K;
const W = [1, 1, 1], BLACK = [0.07, 0.05, 0.1], IRIS = [0.2, 0.12, 0.1], BLUSH = [1, 0.45, 0.5];
/* body colour, its shade, and the spots. 1 is the guide (and your buddy) */
const COLOURS = [[[1, 0.66, 0.1], [0.86, 0.45, 0.04], [1, 0.92, 0.5]], [[0.97, 0.93, 0.82], [0.8, 0.7, 0.55], [0.98, 0.55, 0.2]], [[0.42, 0.82, 0.3], [0.24, 0.6, 0.2], [0.82, 1, 0.55]], [[1, 0.47, 0.62], [0.82, 0.28, 0.46], [1, 0.8, 0.86]], [[0.64, 0.46, 0.95], [0.44, 0.28, 0.75], [0.85, 0.76, 1]]];
const at = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const dir = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];

/* what each colour wears: [dungarees, shirt, neckerchief, eyes] */
const OUTFITS = [[[0.12, 0.38, 0.5], [0.95, 0.9, 0.76], [0.85, 0.2, 0.18], [0.16, 0.5, 0.45]], [[0.62, 0.27, 0.2], [0.24, 0.55, 0.55], [0.98, 0.72, 0.16], [0.28, 0.42, 0.72]], [[0.46, 0.32, 0.62], [0.96, 0.88, 0.7], [0.98, 0.55, 0.14], [0.6, 0.36, 0.12]], [[0.2, 0.33, 0.62], [0.97, 0.95, 0.9], [0.2, 0.66, 0.5], [0.45, 0.25, 0.6]], [[0.2, 0.46, 0.32], [0.98, 0.84, 0.42], [0.82, 0.24, 0.42], [0.2, 0.52, 0.3]]];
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
    q.hipY = 0.36 + Math.sin(t * 2.6) * 0.012; q.lean = -1.3; q.head = 1.05; q.roll = sn * 0.14 * k; q.mouth = 'grit'; q.wide = 0.3;
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, g = sn * d * k; H[i] = { p: [d * 0.27, 0.46 + g * 0.2, -0.34 + Math.max(0, c * d) * 0.1 * k], f: [-d * 0.12, 1, 0], b: [0, 0, 1], curl: 0.2, pole: [d, -0.4, 0.6] }; F[i].p = [d * 0.19, 0.09, 0.5 - g * 0.16]; F[i].toe = [d * 0.2, -0.5, 1]; F[i].pole = [d * 0.2, -1, -0.5]; }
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
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; H[i] = { p: [d * 0.13, 0.36 + d * 0.11 + sn * d * 0.11, -0.165], f: [-d * 0.37, 0, -0.93], b: [d * 0.95, 0, 0.3], curl: 1, pole: [d, -0.6, 0.2] }; F[i].p = [d * 0.05, 0.34 - d * 0.07 - sn * d * 0.14, -0.3]; F[i].pole = [d * 0.8, 0.3, -1]; }
  } else if (s.mode === 'swim') {
    const flat = Math.hypot(s.f, s.s), going = flat > 0.8 || Math.abs(s.vy) > 1.2;
    if (!going) { q.lean = -0.14; q.lift = 0.05; for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, b = a * 1.3 + i * 3.14; H[i] = { p: [d * (0.55 + Math.cos(b) * 0.14), -0.03 + Math.sin(b * 2) * 0.03, -0.14 + Math.sin(b) * 0.17], f: [d * 0.5, 0, -1], b: [0, 1, 0], curl: 0.1, pole: [d * 0.4, -1, 0.4] }; F[i].p = [d * 0.22 + Math.sin(b) * 0.1, 0.24 + Math.cos(b) * 0.13, Math.sin(b * 1.0) * 0.2]; F[i].toe = [0, -0.7, -1]; } }
    else {
      const crawl = !s.under && flat > 3.3, u = ((a * 0.72) / 6.2832 % 1 + 1) % 1;
      q.lean = -1.38; q.lay = 0; q.head = 1.05; q.lift = 0.35; q.mouth = s.under ? 'grit' : 'open';
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        if (crawl) { const th = a * 0.55 + i * Math.PI; H[i] = { p: [d * (0.3 + Math.max(0, -Math.sin(th)) * 0.2), 0.05 + Math.cos(th) * 0.55, -0.1 - Math.sin(th) * 0.33], f: [0, Math.cos(th), -Math.sin(th) - 0.2], b: [0, 0, 1], curl: 0.1, pole: [d, 0, 0.8] }; q.roll = Math.sin(a * 0.55) * 0.3; q.turn = Math.max(0, Math.sin(a * 0.55)) * 0.7; }
        else { const reach = u < 0.3 ? 1 - smooth(u / 0.3) : smooth((u - 0.55) / 0.45), wide = u < 0.55 ? Math.sin(clamp(u / 0.55, 0, 1) * Math.PI) : 0; H[i] = { p: [d * (0.08 + wide * 0.55), mix(0.1, 0.62, reach), -0.2 - (1 - reach) * 0.06], f: [d * wide, 1, -0.2], b: [-d * wide, 0, 1], curl: 0.1, pole: [d, 0, -0.3] }; }
        const kick = crawl ? Math.sin(a * 2.1 + i * Math.PI) * 0.17 : 0, frog = !crawl && u > 0.45 && u < 0.85 ? Math.sin((u - 0.45) / 0.4 * Math.PI) : 0;
        F[i].p = [d * (0.13 + frog * 0.22), 0.11 + frog * 0.34, kick + frog * 0.18]; F[i].toe = [d * frog, -1, -0.25]; F[i].pole = [d * (0.2 + frog), 0, -1];
      }
    }
  }
  if (s.wave) { H[1] = { p: [0.56, 0.56 + Math.sin(t * 9) * 0.04, -0.06], f: [Math.sin(t * 9) * 0.5, 1, 0], b: [0, 0, 1], curl: 0, pole: [1, -0.6, 0.3] }; q.turn = 0; }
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
      if (eat) { H[1].p = [0.1, 0.56 + Math.sin(t * 17) * 0.025, -0.4]; H[1].f = [-0.7, 0.4, -0.45]; q.mouth = Math.sin(t * 17) > 0 ? 'open' : 'smile'; }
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
K.cloth = []; K.leather = [LEATHER.join()];
const sets = COLOURS.map(([BODY, SHADE, SPOT], i) => ({
  BODY, SHADE, SPOT, look: [BODY, SHADE, BODY], wear: OUTFITS[i],
  pupil: part(o => { ball(o, [0, 0, 0], [0.046, 0.062, 0.016], dim(OUTFITS[i][3], 0.55), null, 0.05, 18, 14); ball(o, [0, -0.004, -0.006], [0.038, 0.052, 0.014], OUTFITS[i][3], null, 0.12, 18, 14); ball(o, [0, 0.002, -0.012], [0.024, 0.033, 0.012], BLACK, null, 0, 14, 10); ball(o, [-0.014, 0.024, -0.022], [0.014, 0.017, 0.007], W, [1.4, 1.4, 1.4], 0.9, 10, 8); ball(o, [0.014, -0.022, -0.02], [0.007, 0.008, 0.005], W, [1.3, 1.3, 1.3], 0.9, 8, 6); }),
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
K.wearOf = col => clothes(sets[Math.max(0, K.skins.indexOf(col.join()))]);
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
  skin(out, rings, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : norm(cross(d, [0, 1, 0])), rgb, 1, { seed, paint, div: paint ? 6 : 3, sides: 20 });
}
/* a squashed ball anywhere, in the body's own colour: feet and mitts */
function pad(out, at_, ax, ay, az, rx_, ry_, rz_, rgb) {
  const kind = -kindOf(rgb), seed = at_ === null ? 0 : rx_ * 37;
  const pt = (i, j) => { const v = i / 9 * Math.PI, u = j / 14 * 6.2832, x = Math.sin(v) * Math.cos(u), y = -Math.cos(v), z = Math.sin(v) * Math.sin(u); return { at: [x * rx_ + seed, y * ry_ + seed, z * rz_], p: [0, 1, 2].map(n => at_[n] + ax[n] * x * rx_ + ay[n] * y * ry_ + az[n] * z * rz_), n: norm([0, 1, 2].map(n => ax[n] * x / rx_ + ay[n] * y / ry_ + az[n] * z / rz_)) }; };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); for (const q of [a, c, b, a, d, c]) corner(out, q.p, q.n, tone(rgb, q.p, q.n), q.at, kind); }
}
/* which skin goes with a colour: stripes, patches, frog spots, dots, waves */
function kindOf(rgb) { return K.kindOf(rgb); }
/* the clothes, as colours worked out by where on the body you are */
function clothes(set) {
  if (set.paint) return set.paint;
  const [DUN, SHIRT, TIE] = set.wear, DARK = dim(DUN, 0.7), HEM = lighter(DUN, 0.22), CUFF = dim(SHIRT, 0.82);
  K.cloth.push(...[DUN, SHIRT, TIE, DARK, HEM, CUFF, BRASS].map(c => c.join()));
  return set.paint = {
    /* h is height up the body; sn > 0 is the front, cs is side to side */
    trunk(h, sn, cs) {
      const ax = Math.abs(cs), front = sn > 0;
      if (h > 0.41 && h < 0.47) return [TIE, 0.016];
      if (front && h > 0.345 && h <= 0.41 && ax < (h - 0.335) * 4.2) return [TIE, 0.012];
      if (h >= 0.47) return [set.BODY, 0];
      if (h > 0.098 && h < 0.142) return front && ax < 0.17 && sn > 0.9 ? [BRASS, 0.024] : [LEATHER, 0.012];
      if (h <= 0.098) return ax < 0.075 || (h < 0.085 && h > 0.0 && front && Math.abs(ax - 0.62) < 0.05) ? [DARK, 0] : [DUN, 0];
      const bib = front && ax < 0.56 && h < 0.3;
      if (front && ax > 0.36 && ax < 0.56 && h >= 0.262 && h < 0.3) return [BRASS, 0.017];
      if (ax > 0.38 && ax < 0.56 && h >= 0.262) return [DUN, 0.013];
      if (bib) {
        if (h > 0.276 || ax > 0.5) return [HEM, 0.012];
        if (h > 0.17 && h < 0.245 && ax < 0.27) return h > 0.222 ? [HEM, 0.016] : [DARK, 0.011];
        return [DUN, 0.008];
      }
      return front && ax < 0.07 ? [CUFF, 0.003] : [SHIRT, 0];
    },
    arm(h) { return h < 0.36 ? [SHIRT, 0.012] : h < 0.47 ? [CUFF, 0.022] : h > 0.86 && h < 0.97 ? [LEATHER, 0.012] : [set.BODY, 0]; },
    leg(h, sn) { return h > 0.8 ? [HEM, 0.014] : [DUN, 0.004]; }
  };
}
/* how much bigger than life the head is */
const BIG = 1.42;
/* the body of a little person, all in one skin: seat, waist, chest, sloping shoulders, a neck, then a round head */
function body(out, hips, chest, hm, set, fat, headless, breath) {
  const side = [chest[0], chest[1], chest[2]], puff = 1 + (breath || 0);
  const rings = [[at(hips, 0, -0.16, 0.004), 0.11, -0.16], [at(hips, 0, -0.09, 0.008), 0.235 * fat, -0.09], [at(hips, 0, 0.03, 0.006), 0.265 * fat, 0.03], [at(hips, 0, 0.12, -0.006), 0.272 * fat, 0.12],
    [at(chest, 0, 0.18, -0.008), 0.255 * fat * puff, 0.18], [at(chest, 0, 0.27, -0.006), 0.232 * fat * puff, 0.27], [at(chest, 0, 0.34, 0), 0.18 * fat, 0.34], [at(chest, 0, 0.39, 0), 0.128, 0.4]];
  if (!headless) rings.push([at(hm, 0, 0.08, -0.004), 0.108, 0.46], [at(hm, 0, 0.14, -0.004), 0.1, 0.52]);
  const wear = clothes(set);
  skin(out, rings, side, set.BODY, 0.86, { paint: wear.trunk, sides: 32, div: 7 });
  /* sleeves over the shoulders, for the arms to grow from */
  for (const x of [-1, 1]) pad(out, at(chest, x * 0.212 * fat, 0.268, 0), [chest[0], chest[1], chest[2]], [chest[4], chest[5], chest[6]], [chest[8], chest[9], chest[10]], 0.11, 0.102, 0.11, set.wear[1]);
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
    const a = s.wrap * 40; set_(0, [-0.16, 0.16, -0.5], [0.6, 0, -1], 0.2); set_(1, [-0.14 + Math.cos(a) * 0.04, 0.16 + Math.sin(a) * 0.17, -0.38 + Math.cos(a) * 0.14], [-1, 0, -0.3], 0.8); q.head += 0.2; q.mouth = 'grit'; q.holdHand = 1; return;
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
  const base = s.base || M(move(s.x + shove[0], s.y + shove[1] + Math.sin(clamp(lay, 0, 1.5708)) * 0.42 + lift + (s.mode === 'swim' ? lying * 0.45 : 0), s.z), ry(s.face), rx(lay), move(0, s.mode === 'down' ? lay * 0.12 : 0, s.mode === 'rope' ? 0.3 : 0));
  const hips = M(base, move(0, hipY * (s.mode === 'swim' || s.base ? 1 : 0.6) * (1 + stretch), s.mode === 'swim' ? lying * 0.3 : 0), rx(lean), rz(roll), size(1, 1 + stretch, 1));
  const sway = s.mode === 'walk' && s.k < 0.1 ? Math.sin(s.t * 0.9 + who.colour * 2) : 0;
  const chest = M(hips, ry(twist + sway * 0.05), move(0, -0.02, 0), rz(sway * 0.035));
  const hm = M(chest, move(0, 0.29, -0.012), ry(clamp(turn - twist * 0.5, -0.5, 0.5)), rx(head * 0.6), rz(Math.sin(s.t * 1.7) * 0.03 + who.bounce * 0.9), size(BIG));
  const out = [];
  const breath = Math.sin(s.t * 2.3 + who.colour) * (s.tired ? 0.05 : 0.018);
  body(out, hips, chest, hm, set, fat, false, breath);
  const wear = clothes(set);
  draw(headMesh(set), hm);
  /* arms and legs, grown straight out of the body */
  const J = who.j = { head: at(hm, 0, 0.3, 0), chest: at(chest, 0, 0.3, 0), hips: at(hips, 0, 0, 0), pack: at(chest, 0, 0.25, 0.2), wrists: [], ankles: [] };
  const mitts = [];
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, h = hands[i];
    let wrist = at(chest, h.p[0], h.p[1] + (s.mode === 'walk' && !s.hold ? 0.07 : 0.02), h.p[2]), fingers = dir(chest, h.f[0], h.f[1], h.f[2]), back = dir(chest, h.b[0], h.b[1], h.b[2]), curl = h.curl, pole = dir(chest, h.pole[0], h.pole[1], h.pole[2]);
    if (s.grips) { const g = s.grips[i], nn = s.normal, tt = [nn[2], 0, -nn[0]]; wrist = [g.cur[0] + nn[0] * 0.05, g.cur[1] - 0.07, g.cur[2] + nn[2] * 0.05]; fingers = [-nn[0] * 0.4, 1, -nn[2] * 0.4]; back = nn; curl = g.t < 1 ? 0 : 0.65; pole = [tt[0] * d + nn[0] * 0.5, -0.6, tt[2] * d + nn[2] * 0.5]; }
    /* floppy: the hands trail after the body and swing on past, like they have no bones in them */
    if (!s.grips && !s.hold && s.mode !== 'rope' && s.mode !== 'swim' && !s.wave) {
      const f_ = who.flop[i];
      if (!f_.p || Math.hypot(f_.p[0] - wrist[0], f_.p[1] - wrist[1], f_.p[2] - wrist[2]) > 0.9) { f_.p = wrist.slice(); f_.v = [0, 0, 0]; }
      for (let k = 0, h_ = Math.min(dt, 0.05) / 3; k < 3; k++) for (let c = 0; c < 3; c++) { f_.v[c] += ((wrist[c] - f_.p[c]) * 190 - f_.v[c] * 13) * h_; f_.p[c] += f_.v[c] * h_; }
      const off = [0, 1, 2].map(c => f_.p[c] - wrist[c]), far = Math.hypot(...off), keep = far > 0.2 ? 0.2 / far : 1;
      wrist = wrist.map((v, c) => v + off[c] * keep);
    } else who.flop[i].p = null;
    const shoulder = at(chest, d * 0.245, 0.26, 0);
    noodle(out, shoulder, wrist, pole, 0.108, 0.062, set.BODY, 2 + i, wear.arm);
    J.wrists.push(wrist);
    mitts.push({ wrist, fingers, back, d, curl, shaped: s.mode === 'rope' ? moves.gripGlove(0.05 / 1.42, set.BODY) : i === 1 && q.holdHand && s.hold && s.hold.grip ? moves.gripGlove(s.hold.wrap / 1.42, set.BODY) : null });
  }
  const boots = [];
  for (let i = 0; i < 2; i++) {
    const d = i ? 1 : -1, hip = at(hips, d * 0.125, -0.05, 0), f = feet[i];
    let ankle = at(base, f.p[0], f.p[1], f.p[2]), toe = dir(base, f.toe[0], f.toe[1], f.toe[2]), pole = dir(base, f.pole[0], f.pole[1], f.pole[2]);
    if (s.mode === 'swim') { ankle = at(hips, f.p[0], f.p[1] - 0.74, f.p[2]); toe = dir(hips, f.toe[0], f.toe[1], f.toe[2]); pole = dir(hips, f.pole[0], f.pole[1], f.pole[2]); }
    if (s.grips) { const g = s.grips[2 + i], nn = s.normal, tt = [nn[2], 0, -nn[0]]; ankle = [g.cur[0] + nn[0] * 0.1, g.cur[1] + 0.02, g.cur[2] + nn[2] * 0.1]; toe = [-nn[0], 0, -nn[2]]; pole = [tt[0] * d * 1.4 + nn[0] * 0.5, 0.35, tt[2] * d * 1.4 + nn[2] * 0.5]; }
    if (!s.base && !s.grips && s.mode !== 'swim') for (let n_ = 0; n_ < 2; n_++) { const p_ = probe(ankle[0], ankle[1], ankle[2]); if (p_.d >= 0.09) break; const k = 0.09 - p_.d; ankle = [ankle[0] + p_.nx * k, ankle[1] + p_.ny * k, ankle[2] + p_.nz * k]; }
    J.ankles.push(ankle);
    noodle(out, hip, ankle, pole, 0.15, 0.092, set.BODY, 4 + i, wear.leg);
    const fw = norm(toe), side = norm(cross(fw, [0, 1, 0])), sx = Number.isFinite(side[0]) && Math.hypot(...side) > 0.5 ? side : [1, 0, 0], up = cross(sx, fw);
    boots.push(frameOf(ankle, sx, up, [-fw[0], -fw[1], -fw[2]], 1.06));
  }
  if (s.wrap > 0) bandage(out, at(chest, -0.23, 0.22, 0), J.wrists[0], Math.min(1, s.wrap));
  stream(out);
  for (const m of boots) draw(boot(), m);
  for (const m of mitts) moves.mitt(m.wrist, m.fingers, m.back, m.d, m.curl, 1.42, set.BODY, m.shaped);
  /* face */
  who.blink -= dt; if (who.blink < -0.13) who.blink = 1.4 + Math.random() * 3.6;
  const push = [Math.sin(s.face - (who.lastFace === undefined ? s.face : who.lastFace)) * 7, -vy * 0.035]; who.lastFace = s.face;
  for (let i = 0; i < 2; i++) { who.lookV[i] += ((push[i] - who.look[i]) * 55 - who.lookV[i] * 7) * dt; who.look[i] = clamp(who.look[i] + who.lookV[i] * dt, -1, 1); }
  const shut = who.blink < 0 ? 1 : s.tired ? 0.45 : 0, wide = q.wide;
  /* idle eyes wander; brows lift in surprise and knot with effort */
  const idle = s.k < 0.1 && s.mode === 'walk', gaze = idle ? [Math.sin(s.t * 0.7 + who.colour) * 0.6, Math.sin(s.t * 1.1) * 0.25] : who.look, strain = q.mouth === 'grit';
  for (const x of [-1, 1]) {
    const e_ = M(hm, move(x * 0.078, 0.31, -0.19), ry(x * -0.34), size(0.74 + wide * 0.14));
    draw(eye, e_); draw(lash, M(e_, move(0, -0.002, 0))); draw(set.pupil, M(e_, move(clamp(gaze[0], -1, 1) * 0.022, clamp(gaze[1], -1, 1) * 0.026, -0.032), size(1 - wide * 0.3)));
    if (shut > 0) draw(set.lid, M(e_, move(0, 0.095 * (1 - shut), -0.02), size(1, shut, 1)));
    draw(set.brow, M(hm, move(x * 0.082, 0.405 + wide * 0.022 - (strain ? 0.012 : 0), -0.186), ry(x * -0.34), rz(x * (strain ? 0.34 : wide ? -0.26 : -0.08))));
  }
  draw(MOUTHS[q.mouth], M(hm, move(0, q.mouth === 'open' ? 0.19 : 0.202, q.mouth === 'open' ? -0.2 : -0.208)));
  /* a top hat, with three little lights on the band for the knocks it can still take */
  const lamps = s.lamps === undefined ? 3 : s.lamps;
  const hat = M(hm, move(0, 0.458, 0.004), rz(-0.06 + who.bounce * 0.9 + Math.sin(s.t * 2.1) * 0.015), rx(clamp(0.07 - who.bounce * 0.7, -0.15, 0.25)));
  draw(set.hat, hat);
  const flick = lamps === 1 && Math.sin(s.t * 23) > 0.2;
  for (let i = 0; i < 3; i++) draw(i < lamps && !flick ? set.bulb : set.off, M(hat, ry((1 - i) * 0.42), move(0, 0.053, -0.19)));
  /* anything now inside rock shoves the whole body clear, a little at a time */
  if (!s.base && !s.grips) {
    const want_ = [0, 0, 0];
    for (const [p, r] of [[J.head, 0.29], [J.chest, 0.26], [J.hips, 0.25]]) { const p_ = probe(p[0], p[1], p[2]); if (p_.d < r) { const k = r - p_.d, nn = [p_.nx, p_.ny, p_.nz]; for (let c = 0; c < 3; c++) { const v = who.push[c] + nn[c] * k; if (Math.abs(v) > Math.abs(want_[c])) want_[c] = v; } } else for (let c = 0; c < 3; c++) if (p_.d < r + 0.06 && Math.abs(who.push[c]) > Math.abs(want_[c])) want_[c] = who.push[c]; }
    const e2 = 1 - Math.exp(-18 * dt); for (let c = 0; c < 3; c++) who.push[c] = clamp(who.push[c] + (want_[c] - who.push[c]) * e2, -0.6, 0.6);
  }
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
/* your own round front, seen when you look down */
function drawChest(who, x, y, z, face) {
  const set = sets[who.colour], hips = M(move(x, y - 0.05, z), ry(face), rx(-0.04), move(0, 0, 0.05), size(0.82, 0.86, 0.76)), out = [];
  body(out, hips, hips, hips, set, 1, true, 0); stream(out);
}
return { person, drawPerson, drawChest, bandage, colours: COLOURS.map(c => c[0]) };
};
})(this);
