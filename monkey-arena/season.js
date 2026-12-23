'use strict';
/* the time of year, read off the calendar, so it comes round again every year:
   winter holidays November to February, spring March to May, summer June to August, spooky harvest September and October.
   ?season=winter|spring|summer|autumn shows any of them on any day */
window.Season = (() => {
  const ask = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('season');
  const of = m => (m >= 10 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn');          /* m: 0 is January */
  const id = ['winter', 'spring', 'summer', 'autumn'].includes(ask) ? ask : of(new Date().getMonth());
  const title = { winter: 'WINTER HOLIDAYS', spring: 'SPRING BLOOM', summer: 'SUMMER PARTY', autumn: 'SPOOKY HARVEST' }[id];

  /* ---------- the colours of every world, turned to the season ---------- */
  const mix = (c, to, k) => c.map((v, i) => v + (to[i] - v) * k);
  function dress(look, theme) {
    const t = Object.assign({}, look), hot = theme === 'volcano' || theme === 'space';          /* snow barely settles there */
    const turn = (keys, to, k) => { for (const q of keys) if (t[q]) t[q] = mix(t[q], to, k); };
    if (id === 'winter') { turn(['low', 'high', 'cap', 'tuft'], [0.82, 0.87, 0.96], hot ? 0.45 : 0.6); turn(['stone', 'wall', 'rock'], [0.7, 0.8, 0.95], 0.25); turn(['fog', 'cloud'], [0.72, 0.82, 0.95], hot ? 0.08 : 0.22); turn(['bit'], [1, 1, 1], 0.85); t.leaf = look.leaf.map(c => (hot ? c : mix(c, [0.9, 0.95, 1], 0.4))); }
    if (id === 'autumn') { turn(['low', 'high', 'cap', 'tuft', 'bit'], [0.66, 0.34, 0.06], 0.42); turn(['fog', 'cloud'], [0.5, 0.24, 0.3], 0.25); turn(['sky'], [0.22, 0.1, 0.32], 0.3); if (!hot) t.leaf = [[0.88, 0.38, 0.04], [0.7, 0.14, 0.05]]; }
    if (id === 'spring') { turn(['low', 'high', 'cap', 'tuft'], [0.42, 0.72, 0.2], hot ? 0.12 : 0.3); turn(['fog'], [0.8, 0.86, 0.96], hot ? 0.04 : 0.12); if (!hot) t.leaf = [mix(look.leaf[0], [0.3, 0.66, 0.2], 0.3), [0.98, 0.62, 0.78]]; }
    if (id === 'summer') { turn(['sky'], [0.05, 0.55, 1], hot ? 0 : 0.3); turn(['fog'], [0.95, 0.82, 0.55], hot ? 0.04 : 0.12); turn(['low', 'high', 'cap'], [0.75, 0.7, 0.15], 0.1); }
    return t;
  }

  /* ---------- what drifts through the air: colour, speed up or down, size, how many, glowing or not ---------- */
  const air = {
    winter: { col: [[1, 1, 1], [0.85, 0.92, 1]], fall: -1.7, size: 0.12, n: 420, kind: 4 },
    spring: { col: [[1, 0.62, 0.8], [1, 0.92, 0.95]], fall: -0.8, size: 0.09, n: 110, kind: 4 },
    summer: { col: [[1, 0.88, 0.25], [0.8, 1, 0.35]], fall: 0.3, size: 0.05, n: 70, kind: 5 },
    autumn: { col: [[0.95, 0.45, 0.05], [0.7, 0.16, 0.04]], fall: -1.1, size: 0.13, n: 110, kind: 4 }
  }[id];

  /* ---------- decorations: around the banana pile and at the hideout. Nothing you can bump into ---------- */
  const RED = [0.85, 0.06, 0.05], GREEN = [0.04, 0.36, 0.14], WHITE = [0.96, 0.97, 1], GOLD = [1, 0.8, 0.12], WOOD = [0.42, 0.25, 0.1], DARK = [0.05, 0.04, 0.08], ORANGE = [1, 0.45, 0.03];
  const BULBS = { winter: [[1, 0.12, 0.1], [0.15, 1, 0.25], [1, 0.82, 0.1], [0.2, 0.55, 1]], spring: [[1, 0.55, 0.8], [1, 1, 0.5], [0.6, 0.9, 1]], summer: [[1, 0.8, 0.1], [1, 0.35, 0.1], [0.1, 0.9, 0.9]], autumn: [[1, 0.45, 0.02], [0.65, 0.2, 1], [0.45, 1, 0.15]] }[id];
  function pine(s, x, y, z) {
    s.limb([x, y, z], [x, y + 0.8, z], 0.25, 0.22, WOOD, 0, 7);
    for (let i = 0; i < 3; i++) s.limb([x, y + 0.6 + i * 0.9, z], [x, y + 2 + i * 0.9, z], 1.35 - i * 0.33, 0.05, GREEN, 0, 9);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, h = 0.8 + i * 0.16, r = 1.2 - i * 0.065; s.blob([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], [0.13, 0.13, 0.13], BULBS[i % 4], 5, 6, 4); }
    s.box([x, y + 4, z], [0.55, 0.18, 0.18], GOLD, 5); s.box([x, y + 4, z], [0.18, 0.55, 0.18], GOLD, 5);
    for (const [dx, dz, col] of [[1.5, 0.5, RED], [-1.2, 1.1, GOLD], [0.3, -1.6, [0.15, 0.4, 0.95]]]) { s.box([x + dx, y + 0.3, z + dz], [0.6, 0.6, 0.6], col, 0); s.box([x + dx, y + 0.3, z + dz], [0.64, 0.64, 0.14], WHITE, 0); }
  }
  function snowman(s, x, y, z) {
    s.blob([x, y + 0.6, z], [0.75, 0.7, 0.75], WHITE, 0, 10, 6); s.blob([x, y + 1.55, z], [0.52, 0.5, 0.52], WHITE, 0, 10, 6); s.blob([x, y + 2.25, z], [0.36, 0.36, 0.36], WHITE, 0, 10, 6);
    const fx = -x / (Math.hypot(x, z) || 1), fz = -z / (Math.hypot(x, z) || 1);          /* he looks in at the pile */
    s.limb([x + fx * 0.3, y + 2.25, z + fz * 0.3], [x + fx * 0.8, y + 2.2, z + fz * 0.8], 0.08, 0.01, ORANGE, 0, 6);
    for (const k of [-1, 1]) s.blob([x + fx * 0.32 - fz * 0.13 * k, y + 2.38, z + fz * 0.32 + fx * 0.13 * k], [0.06, 0.06, 0.06], DARK, 0, 6, 4);
    s.limb([x, y + 2.52, z], [x, y + 3, z], 0.27, 0.27, DARK, 0, 9); s.box([x, y + 2.54, z], [0.75, 0.07, 0.75], DARK, 0); s.box([x, y + 1.97, z], [0.82, 0.16, 0.82], RED, 0);
    for (const k of [-1, 1]) s.limb([x - fz * 0.45 * k, y + 1.6, z + fx * 0.45 * k], [x - fz * 1.25 * k, y + 2.05, z + fx * 1.25 * k], 0.06, 0.03, WOOD, 0, 5);
  }
  function pumpkin(s, x, y, z, big) {
    const r = big || 0.55, l = Math.hypot(x, z) || 1, fx = -x / l, fz = -z / l;
    s.blob([x, y + r * 0.75, z], [r, r * 0.8, r], ORANGE, 0, 11, 6); s.limb([x, y + r * 1.45, z], [x + r * 0.15, y + r * 1.85, z], r * 0.13, r * 0.08, GREEN, 0, 5);
    for (const k of [-1, 1]) s.blob([x + fx * r * 0.9 - fz * r * 0.33 * k, y + r * 0.92, z + fz * r * 0.9 + fx * r * 0.33 * k], [r * 0.15, r * 0.15, r * 0.15], [1, 0.95, 0.3], 5, 5, 3);
    for (let i = -2; i <= 2; i++) s.blob([x + fx * r * 0.93 - fz * r * 0.17 * i, y + r * (0.5 + (i % 2 ? 0.1 : 0)), z + fz * r * 0.93 + fx * r * 0.17 * i], [r * 0.1, r * 0.09, r * 0.1], [1, 0.95, 0.3], 5, 5, 3);
  }
  function flowers(s, x, y, z) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + i * 0.13, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = 0.35 + (i % 3) * 0.14, col = [[1, 0.4, 0.7], [1, 0.9, 0.2], [0.65, 0.4, 1], WHITE][i % 4]; s.limb([px, y, pz], [px, y + h, pz], 0.03, 0.02, GREEN, 0, 4); for (let k = 0; k < 5; k++) { const b = k * 1.257; s.blob([px + Math.cos(b) * 0.11, y + h, pz + Math.sin(b) * 0.11], [0.08, 0.04, 0.08], col, 4, 5, 3); } s.blob([px, y + h + 0.02, pz], [0.06, 0.05, 0.06], GOLD, 4, 5, 3); }
    s.blob([x, y + 0.35, z], [0.27, 0.36, 0.27], [0.45, 0.8, 1], 0, 9, 6); s.box([x, y + 0.36, z], [0.57, 0.08, 0.57], [1, 0.55, 0.75], 0);          /* a painted egg in the middle */
  }
  function umbrella(s, x, y, z) {
    s.limb([x, y, z], [x, y + 3, z], 0.08, 0.07, WOOD, 0, 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; s.tri([x, y + 3.5, z], [x + Math.cos(a) * 2, y + 2.6, z + Math.sin(a) * 2], [x + Math.cos(b) * 2, y + 2.6, z + Math.sin(b) * 2], i % 2 ? RED : WHITE, 0, [x, y, z]); }
    s.blob([x + 1.3, y + 0.45, z + 0.6], [0.45, 0.45, 0.45], [0.15, 0.6, 1], 0, 9, 6); s.box([x + 1.3, y + 0.46, z + 0.6], [0.93, 0.14, 0.93], WHITE, 0);
    s.box([x - 1.2, y + 0.06, z - 0.4], [1.1, 0.08, 1.9], [1, 0.75, 0.15], 0);
  }
  /* the big pieces are drawn at two thirds size, so they never tower over a chimp */
  function shrunk(s, x, y, z) {
    const k = 0.66, at = p => [x + (p[0] - x) * k, y + (p[1] - y) * k, z + (p[2] - z) * k], by = v => v * k;
    return { box: (c, d, ...rest) => s.box(at(c), d.map(by), ...rest), blob: (c, r, ...rest) => s.blob(at(c), r.map(by), ...rest), limb: (a, b, r0, r1, ...rest) => s.limb(at(a), at(b), r0 * k, r1 * k, ...rest), tri: (a, b, c, col, kind, mid) => s.tri(at(a), at(b), at(c), col, kind, at(mid)) };
  }
  const piece = (still, i, x, y, z) => { const s = shrunk(still, x, y, z); if (id === 'winter') (i % 2 ? snowman : pine)(s, x, y, z); else if (id === 'autumn') { pumpkin(s, x, y, z, i % 2 ? 0.9 : 0.6); if (!(i % 2)) pumpkin(s, x + 1.1, y, z + 0.3, 0.42); } else if (id === 'spring') flowers(s, x, y, z); else umbrella(s, x, y, z); };

  /* s: the still things. a and b: two sets of bulbs that take turns to shine. at(x, z): how high the ground is */
  function decorate(still, a, b, at, home) {
    /* a string of bulbs from pillar to pillar round the pile */
    const post = i => { const q = i * 0.785, x = Math.cos(q) * 15, z = Math.sin(q) * 15; return [x, at(x, z) + 3, z]; };
    for (let i = 0; i < 8; i++) {
      const p = post(i), q = post(i + 1); let last = p;
      still.limb([p[0], p[1] - 0.9, p[2]], p, 0.07, 0.06, WOOD, 0, 5);
      for (let k = 1; k <= 12; k++) {
        const u = k / 12, pt = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * 1.1, p[2] + (q[2] - p[2]) * u];
        still.limb(last, pt, 0.025, 0.025, DARK, 0, 4); last = pt;
        if (k < 12) { const col = BULBS[(i * 11 + k) % BULBS.length], on = k % 2 ? a : b, off = k % 2 ? b : a, c = [pt[0], pt[1] - 0.17, pt[2]]; on.blob(c, [0.15, 0.19, 0.15], col, 5, 6, 4); off.blob(c, [0.14, 0.18, 0.14], col.map(v => v * 0.35), 0, 6, 4); }
      }
    }
    for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283 + 0.4, x = Math.cos(q) * 18.5, z = Math.sin(q) * 18.5; piece(still, i, x, at(x, z), z); }
    if (home) for (let i = 0; i < 2; i++) { const x = home[0] + (i ? 4.6 : -4.6), z = home[2] + 1.5; piece(still, i, x, at(x, z), z); }
  }

  /* what everybody wears on their head this season, unless they picked a hat of their own */
  function hat(s) {
    if (id === 'winter') { s.limb([0, 0.42, 0.03], [0, 0.52, 0.03], 0.27, 0.26, WHITE, 0, 10); s.limb([0, 0.5, 0.03], [0.06, 0.78, 0.1], 0.23, 0.11, RED, 0, 9); s.limb([0.06, 0.76, 0.1], [0.24, 0.82, 0.22], 0.11, 0.04, RED, 0, 8); s.blob([0.27, 0.81, 0.24], [0.09, 0.09, 0.09], WHITE, 0, 7, 5); }
    else if (id === 'autumn') { s.limb([0, 0.44, 0.03], [0, 0.49, 0.03], 0.42, 0.4, DARK, 0, 11); s.limb([0, 0.49, 0.03], [0.02, 0.78, 0.08], 0.24, 0.11, DARK, 0, 9); s.limb([0.02, 0.77, 0.08], [0.14, 0.99, 0.2], 0.11, 0.01, DARK, 0, 7); s.limb([0, 0.49, 0.03], [0, 0.57, 0.03], 0.245, 0.215, ORANGE, 4, 9); }
    else if (id === 'spring') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = Math.cos(a) * 0.23, z = 0.03 + Math.sin(a) * 0.23; s.blob([x, 0.47, z], [0.09, 0.075, 0.09], [[1, 0.4, 0.7], [1, 0.9, 0.2], WHITE][i % 3], 4, 6, 4); } }
    else { s.limb([0, 0.44, 0.03], [0, 0.48, 0.03], 0.45, 0.42, [0.93, 0.76, 0.32], 0, 11); s.limb([0, 0.48, 0.03], [0, 0.66, 0.03], 0.24, 0.19, [0.93, 0.76, 0.32], 0, 10); s.limb([0, 0.49, 0.03], [0, 0.55, 0.03], 0.25, 0.235, RED, 0, 10); }
  }
  if (typeof document !== 'undefined' && document.body) document.body.classList.add('season-' + id);
  /* the hour and the weather, drawn from the match: day, sunset, night or rain */
  function sky(look, seed) {
    const n = Math.abs(seed | 0) % 5, t = Object.assign({}, look), all = ['fog', 'sky', 'cloud', 'low', 'high', 'cap', 'stone', 'wall'];
    const tint = (keys, to, k) => { for (const q of keys) if (t[q]) t[q] = mix(t[q], to, k); };
    if (n === 1) { t.time = 'sunset'; tint(['sky'], [0.95, 0.35, 0.25], 0.55); tint(['fog', 'cloud'], [1, 0.55, 0.25], 0.45); tint(['low', 'high', 'cap', 'stone', 'wall'], [0.8, 0.4, 0.15], 0.14); }
    if (n === 2) { t.time = 'night'; tint(all, [0.03, 0.04, 0.14], 0.48); t.stars = 1; t.moon = 1; }
    if (n === 3) { t.time = 'rain'; tint(['sky', 'fog', 'cloud'], [0.3, 0.36, 0.44], 0.6); tint(['low', 'high', 'cap', 'stone', 'wall'], [0.12, 0.16, 0.22], 0.18); t.den = (t.den || 0.009) * 1.35; t.stars = 0; }
    return t;
  }
  return { sky, id, of, title, dress, air, decorate, hat };
})();
