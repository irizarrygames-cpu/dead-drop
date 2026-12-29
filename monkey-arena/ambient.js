'use strict';
/* the little lives on each world: birds, butterflies, crabs, tumbleweeds, bats, penguins, balloons. Only for looking at
   (nothing is sent online and nothing can be bumped into), but they notice you: run at them and they are off.
   Uses the drawing helpers of app.js (part, draw_, chain, trans, rx, ry, rz, scale) when it is called */
window.Ambient = (() => {
  const draw_ = (m, model) => window.drawMesh(m, model);
  /* what lives where: kind, how many, its two colours */
  const WORLDS = {
    jungle: [['butterfly', 9, [1, 0.56, 0.08], [0.2, 0.55, 1]], ['bird', 5, [0.9, 0.16, 0.12], [1, 0.82, 0.12]]],
    desert: [['tumbleweed', 6, [0.6, 0.42, 0.18], [0.72, 0.54, 0.24]], ['eagle', 3, [0.3, 0.18, 0.1], [0.9, 0.86, 0.76]]],
    snow: [['penguin', 7, [0.1, 0.12, 0.18], [0.96, 0.97, 1]], ['bird', 5, [0.86, 0.22, 0.16], [0.42, 0.28, 0.2]]],
    space: [['asteroid', 9, [0.4, 0.36, 0.52], [0.56, 0.5, 0.7]], ['saucer', 2, [0.66, 0.72, 0.86], [0.45, 0.95, 0.8]]],
    volcano: [['bat', 7, [0.22, 0.1, 0.14], [0.8, 0.26, 0.1]], ['tumbleweed', 3, [0.2, 0.14, 0.12], [1, 0.45, 0.08]]],
    candy: [['balloon', 8, [1, 0.35, 0.55], [0.35, 0.75, 1]], ['butterfly', 8, [1, 0.5, 0.75], [0.55, 0.95, 0.7]]],
    beach: [['crab', 8, [0.95, 0.3, 0.14], [1, 0.55, 0.3]], ['gull', 4, [0.96, 0.96, 0.98], [0.3, 0.32, 0.4]]],
    haunted: [['bat', 9, [0.16, 0.12, 0.24], [0.4, 0.22, 0.5]], ['ghost', 4, [0.9, 0.93, 1], [0.1, 0.1, 0.2]]],
    canyon: [['tumbleweed', 5, [0.55, 0.32, 0.14], [0.7, 0.44, 0.2]], ['eagle', 4, [0.24, 0.14, 0.1], [0.94, 0.9, 0.82]]],
    city: [['pigeon', 10, [0.5, 0.53, 0.62], [0.34, 0.5, 0.46]], ['balloon', 4, [0.95, 0.2, 0.2], [1, 0.82, 0.15]]]
  };
  const made = new Map();
  /* a flat two-sided wing or fin from a list of corners */
  const sheet = (s, pts, col, k) => { for (let i = 1; i < pts.length - 1; i++) { s.tri(pts[0], pts[i], pts[i + 1], col, k || 0, [0, -5, 0]); s.tri(pts[0], pts[i + 1], pts[i], col, k || 0, [0, 5, 0]); } };
  function models(kind, a, b) {
    const key = kind + a.join() + b.join(); let m = made.get(key); if (m) return m;
    const BLACK = [0.03, 0.03, 0.05], ORANGE = [1, 0.6, 0.08];
    const bird = (wide, long, tail) => ({
      body: part(s => { s.blob([0, 0, 0], [0.2, 0.19, 0.34], a, 0, 9, 7); s.blob([0, 0.14, -0.28], [0.15, 0.15, 0.15], kind === 'eagle' ? b : a, 0, 8, 6); s.limb([0, 0.12, -0.4], [0, 0.09, -0.55], 0.055, 0.005, ORANGE, 0, 5); for (const x of [-0.08, 0.08]) s.blob([x, 0.18, -0.36], [0.03, 0.03, 0.03], BLACK, 4, 5, 4); sheet(s, [[0, 0.02, 0.24], [-0.2, 0.02, tail], [0, 0.05, tail - 0.08], [0.2, 0.02, tail]], b); s.blob([0, -0.08, -0.05], [0.14, 0.12, 0.22], kind === 'gull' || kind === 'pigeon' ? b : a.map(v => Math.min(1, v * 1.25)), 0, 7, 5); }),
      wing: part(s => { sheet(s, [[0, 0, -0.16], [wide * 0.55, 0.02, -long], [wide, 0, -0.02], [wide * 0.62, 0, 0.14], [0, 0, 0.18]], a); sheet(s, [[wide * 0.6, 0.012, -long * 0.8], [wide * 1.16, 0.012, 0.02], [wide * 0.66, 0.012, 0.08]], b); })
    });
    if (kind === 'bird') m = bird(0.55, 0.14, 0.62);
    else if (kind === 'gull') m = bird(0.95, 0.2, 0.55);
    else if (kind === 'eagle') m = bird(1.5, 0.34, 0.72);
    else if (kind === 'pigeon') m = bird(0.55, 0.16, 0.55);
    else if (kind === 'bat') m = { body: part(s => { s.blob([0, 0, 0], [0.16, 0.18, 0.2], a, 0, 8, 6); for (const x of [-0.09, 0.09]) { s.limb([x, 0.12, -0.02], [x * 1.7, 0.34, -0.02], 0.06, 0.004, a, 0, 4); s.blob([x * 0.7, 0.03, -0.18], [0.035, 0.035, 0.025], [1, 0.25, 0.1], 4, 5, 4); } }), wing: part(s => { sheet(s, [[0, 0.02, -0.1], [0.45, 0.04, -0.2], [0.95, 0, -0.06], [0.72, 0, 0.06], [0.58, 0, -0.02], [0.45, 0, 0.14], [0.3, 0, 0.04], [0.14, 0, 0.16], [0, -0.02, 0.1]], b); }) };
    else if (kind === 'butterfly') m = { body: part(s => { s.limb([0, 0, -0.14], [0, 0, 0.14], 0.035, 0.028, BLACK, 0, 5); for (const x of [-1, 1]) s.limb([x * 0.01, 0.02, -0.14], [x * 0.09, 0.14, -0.24], 0.008, 0.008, BLACK, 0, 3); }), wing: part(s => { sheet(s, [[0, 0, -0.06], [0.16, 0, -0.27], [0.34, 0, -0.22], [0.3, 0, -0.04]], a, 4); sheet(s, [[0, 0, 0], [0.3, 0, 0], [0.24, 0, 0.2], [0.08, 0, 0.18]], b, 4); sheet(s, [[0.2, 0.006, -0.19], [0.27, 0.006, -0.19], [0.27, 0.006, -0.12], [0.2, 0.006, -0.12]], [1, 1, 0.94], 4); }) };
    else if (kind === 'crab') m = { body: part(s => { s.blob([0, 0.22, 0], [0.42, 0.2, 0.3], a, 0, 10, 7); for (const x of [-1, 1]) { s.limb([x * 0.1, 0.34, -0.2], [x * 0.14, 0.52, -0.24], 0.03, 0.03, a, 0, 4); s.blob([x * 0.14, 0.55, -0.24], [0.065, 0.065, 0.065], [1, 1, 0.95], 4, 6, 5); s.blob([x * 0.14, 0.555, -0.3], [0.03, 0.03, 0.02], BLACK, 4, 5, 4); s.limb([x * 0.34, 0.24, -0.14], [x * 0.55, 0.38, -0.3], 0.06, 0.05, a, 0, 5); s.blob([x * 0.6, 0.44, -0.34], [0.14, 0.16, 0.1], b, 0, 8, 6); } }), wing: part(s => { for (const z of [-0.14, 0.04, 0.22]) { s.limb([0.26, 0.2, z], [0.56, 0.26, z + 0.04], 0.045, 0.035, a, 0, 4); s.limb([0.56, 0.26, z + 0.04], [0.68, 0, z + 0.07], 0.035, 0.012, a, 0, 4); } }) };
    else if (kind === 'penguin') m = { body: part(s => { s.blob([0, 0.52, 0], [0.32, 0.5, 0.28], a, 0, 11, 9); s.blob([0, 0.46, -0.1], [0.24, 0.4, 0.2], b, 0, 10, 8); for (const x of [-1, 1]) { s.blob([x * 0.1, 0.83, -0.22], [0.045, 0.045, 0.035], [1, 1, 1], 4, 6, 5); s.blob([x * 0.1, 0.83, -0.255], [0.022, 0.022, 0.012], BLACK, 4, 5, 4); s.blob([x * 0.14, 0.04, -0.1], [0.12, 0.05, 0.18], ORANGE, 0, 7, 4); } s.limb([0, 0.75, -0.24], [0, 0.72, -0.42], 0.075, 0.008, ORANGE, 0, 6); }), wing: part(s => { s.limb([0, 0, 0], [0.16, -0.36, 0], 0.085, 0.035, a, 0, 6); }) };
    else if (kind === 'tumbleweed') m = { body: part(s => { let n = 9; const rnd = () => { n = (n * 16807) % 2147483647; return n / 2147483647 * 2 - 1; }; for (let i = 0; i < 34; i++) { const p = [rnd(), rnd(), rnd()], q = [rnd(), rnd(), rnd()], dp = Math.hypot(...p) || 1, dq = Math.hypot(...q) || 1; s.limb(p.map(v => v / dp * 0.6), q.map(v => v / dq * 0.6), 0.02, 0.012, i % 2 ? a : b, 0, 3); } }) };
    else if (kind === 'balloon') m = { body: part(s => { s.blob([0, 0, 0], [0.55, 0.68, 0.55], a, 0, 12, 9); s.blob([-0.2, 0.26, -0.4], [0.1, 0.16, 0.06], [1, 0.95, 0.95], 4, 6, 5); s.limb([0, -0.66, 0], [0, -0.76, 0], 0.1, 0.03, a, 0, 6); s.limb([0, -0.76, 0], [0.06, -1.5, 0], 0.012, 0.012, [0.95, 0.93, 0.85], 0, 3); s.limb([0.06, -1.5, 0], [-0.04, -2.1, 0], 0.012, 0.012, [0.95, 0.93, 0.85], 0, 3); }), other: part(s => { s.blob([0, 0, 0], [0.55, 0.68, 0.55], b, 0, 12, 9); s.blob([-0.2, 0.26, -0.4], [0.1, 0.16, 0.06], [1, 0.95, 0.95], 4, 6, 5); s.limb([0, -0.66, 0], [0, -0.76, 0], 0.1, 0.03, b, 0, 6); s.limb([0, -0.76, 0], [0.06, -1.5, 0], 0.012, 0.012, [0.95, 0.93, 0.85], 0, 3); }) };
    else if (kind === 'ghost') m = { body: part(s => { s.blob([0, 0, 0], [0.55, 0.62, 0.5], a, 4, 12, 10); for (let i = 0; i < 6; i++) { const q = i * 1.047; s.limb([Math.cos(q) * 0.34, -0.3, Math.sin(q) * 0.3], [Math.cos(q) * 0.4, -0.85 - (i % 2) * 0.16, Math.sin(q) * 0.36], 0.2, 0.015, a, 4, 7); } for (const x of [-0.19, 0.19]) s.blob([x, 0.1, -0.47], [0.085, 0.14, 0.05], b, 4, 7, 6); s.blob([0, -0.17, -0.47], [0.09, 0.12, 0.05], b, 4, 7, 6); }) };
    else if (kind === 'asteroid') m = { body: part(s => { let n = 5; const R = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; s.blob([0, 0, 0], [1.3, 1, 1.15], a, 2, 8, 6, 0.3, R); s.blob([0.8, 0.5, 0.2], [0.55, 0.5, 0.5], b, 2, 6, 5, 0.3, R); }) };
    else m = { body: part(s => { s.blob([0, 0, 0], [1.5, 0.38, 1.5], a, 0, 16, 7); s.blob([0, 0.28, 0], [0.62, 0.55, 0.62], b, 4, 12, 8); for (let i = 0; i < 8; i++) { const q = i * 0.785; s.blob([Math.cos(q) * 1.28, -0.12, Math.sin(q) * 1.28], [0.13, 0.11, 0.13], [1, 0.85, 0.3], 4, 6, 5); } }) };
    made.set(key, m); return m;
  }

  const FLY = { butterfly: 1, bird: 1, gull: 1, eagle: 1, bat: 1, pigeon: 1 };
  let lives = [], forL = null;
  function populate(L) {
    forL = L; lives = [];
    const R = Arena.rng(((L.seed || 7) * 53 + 17) >>> 0);
    for (const [kind, many, a, b] of WORLDS[L.theme] || WORLDS.jungle) for (let i = 0, n = Math.ceil(many / 3); i < n; i++) {
      const ang = R() * 6.283, far = 18 + R() * 52, x = Math.cos(ang) * far, z = Math.sin(ang) * far;
      lives.push({ kind, a, b, m: null, hx: x, hz: z, x, z, y: 0, yaw: R() * 6.283, t: R() * 100, ph: R() * 6.283, scared: 0, vx: 0, vz: 0, up: 0, i });
    }
  }
  /* L: the world. people: where the monkeys and the gorilla are, so the creatures can run from them */
  function draw(L, dt, people) {
    if (window.BH_SLOW || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (window.Settings && (window.Settings.get('lite') || window.Settings.get('low')))) return;
    if (L !== forL) populate(L);
    const few = window.Settings && window.Settings.get('low'), height = (x, z) => Arena.height(L, x, z);
    for (const q of lives) {
      if (few && q.i % 2) continue;
      q.t += dt; const k = q.kind, m = q.m || (q.m = models(k, q.a, q.b)), sky = k === 'asteroid' || k === 'saucer' || k === 'eagle';
      /* someone coming? */
      if (!sky && q.scared <= 0) for (const p of people) { const dx = q.x - p[0], dz = q.z - p[2], d = Math.hypot(dx, dz); if (d < 7 && Math.abs(q.y - p[1]) < 6) { q.scared = 3.5; q.vx = dx / (d || 1); q.vz = dz / (d || 1); if (window.Music) { if (k === 'bird' || k === 'gull' || k === 'pigeon') { window.Music.fx('flap', 0.4); window.Music.fx('chirp', 0.45); } else if (k === 'bat') window.Music.fx('flap', 0.35); else if (k === 'penguin' || k === 'crab') window.Music.fx('squeak', 0.3); } break; } }
      if (q.scared > 0) q.scared -= dt;
      const run = q.scared > 0;
      if (FLY[k]) {
        /* circle about home; when startled, away and up, then drift back */
        const r = k === 'butterfly' ? 3.5 : k === 'eagle' ? 22 : 9, speed = k === 'butterfly' ? 0.5 : k === 'eagle' ? 0.16 : 0.42, ang = q.t * speed + q.ph;
        const tx = q.hx + Math.cos(ang) * r + (k === 'butterfly' ? Math.sin(q.t * 2.3) * 1.2 : 0), tz = q.hz + Math.sin(ang) * r + (k === 'butterfly' ? Math.cos(q.t * 1.7) * 1.2 : 0);
        if (run) { q.x += q.vx * 13 * dt; q.z += q.vz * 13 * dt; q.up = Math.min(9, q.up + 9 * dt); }
        else { q.up = Math.max(0, q.up - 2.5 * dt); const ease = 1 - Math.exp(-0.9 * dt); q.x += (tx - q.x) * ease; q.z += (tz - q.z) * ease; }
        const rest = k === 'pigeon' ? 0.25 : k === 'butterfly' ? 1.4 + Math.sin(q.t * 3.1) * 0.5 : k === 'eagle' ? 24 : 7 + Math.sin(q.t * 0.7) * 1.5;
        q.y = height(q.x, q.z) + rest + q.up;
        const sitting = k === 'pigeon' && q.up < 0.3, dx = run ? q.vx : sitting ? Math.cos(q.ph) : -Math.sin(ang), dz = run ? q.vz : sitting ? Math.sin(q.ph) : Math.cos(ang);
        const want = Math.atan2(-dx, -dz); q.yaw += Math.atan2(Math.sin(want - q.yaw), Math.cos(want - q.yaw)) * (1 - Math.exp(-6 * dt));
        const size = k === 'butterfly' ? 1.25 : k === 'eagle' ? 1.3 : 1.1, peck = sitting && Math.sin(q.t * 3 + q.ph) > 0.7 ? 0.55 : 0;
        const at = chain(trans(q.x, q.y, q.z), ry(q.yaw), rx(-peck), scale(size, size, size)); draw_(m.body, at);
        const rate = k === 'butterfly' ? 17 : k === 'bat' ? 14 : k === 'eagle' ? 2.2 : run ? 22 : k === 'gull' ? 5 : 11, flap = sitting ? -0.05 : Math.sin(q.t * rate) * (k === 'butterfly' ? 1.05 : k === 'eagle' && !run ? 0.22 : 0.75) + (k === 'butterfly' ? 0.35 : 0);
        for (const side of [1, -1]) draw_(m.wing, chain(at, trans(side * (k === 'butterfly' ? 0.02 : 0.13), k === 'butterfly' ? 0.02 : 0.05, 0), scale(side * (sitting ? 0.35 : 1), 1, 1), rz(flap)));
      } else if (k === 'crab' || k === 'penguin') {
        const pace = run ? (k === 'crab' ? 6 : 5) : Math.sin(q.t * 0.4 + q.ph) > 0.2 ? 0.9 : 0;
        let dx = run ? q.vx : Math.cos(q.ph + Math.floor(q.t / 6)), dz = run ? q.vz : Math.sin(q.ph + Math.floor(q.t / 6));
        if (!run && Math.hypot(q.x - q.hx, q.z - q.hz) > 7) { const d = Math.hypot(q.hx - q.x, q.hz - q.z); dx = (q.hx - q.x) / d; dz = (q.hz - q.z) / d; }
        const nx = q.x + dx * pace * dt, nz = q.z + dz * pace * dt; if (Math.abs(nx) < Arena.HALF - 4 && Math.abs(nz) < Arena.HALF - 4) { q.x = nx; q.z = nz; }
        q.y = height(q.x, q.z);
        if (pace) { const want = Math.atan2(-dx, -dz) + (k === 'crab' ? 1.5708 : 0); q.yaw += Math.atan2(Math.sin(want - q.yaw), Math.cos(want - q.yaw)) * (1 - Math.exp(-9 * dt)); }          /* crabs go sideways */
        const step = q.t * (run ? 17 : 8), moving = pace ? 1 : 0, waddle = k === 'penguin' ? Math.sin(step) * 0.16 * moving : 0;
        const at = chain(trans(q.x, q.y + (k === 'penguin' ? Math.abs(Math.sin(step)) * 0.06 * moving : 0), q.z), ry(q.yaw), rz(waddle), scale(k === 'crab' ? 0.95 : 1.05, k === 'crab' ? 0.95 : 1.05, k === 'crab' ? 0.95 : 1.05)); draw_(m.body, at);
        if (k === 'crab') for (const side of [1, -1]) draw_(m.wing, chain(at, trans(0, Math.sin(step + side) * 0.05 * moving, 0), scale(side, 1, 1)));
        else for (const side of [1, -1]) draw_(m.wing, chain(at, trans(side * 0.29, 0.68, 0), scale(side, 1, 1), rz(run ? 1.3 + Math.sin(q.t * 24) * 0.5 : 0.12 + waddle * side)));
      } else if (k === 'tumbleweed') {
        const way = 0.6 + Math.sin(q.ph) * 0.3, gust = 3.2 + Math.sin(q.t * 0.5 + q.ph) * 1.8 + (run ? 7 : 0);
        q.x += (run ? q.vx : Math.cos(way)) * gust * dt; q.z += (run ? q.vz : Math.sin(way)) * gust * dt;
        if (Math.abs(q.x) > 72 || Math.abs(q.z) > 72) { q.x = -q.x * 0.96; q.z = -q.z * 0.96; }
        q.y = height(q.x, q.z) + 0.55 + Math.abs(Math.sin(q.t * 2.6 + q.ph)) * 0.7;
        draw_(m.body, chain(trans(q.x, q.y, q.z), ry(-way), rz(-q.t * gust * 1.4)));
      } else if (k === 'balloon') {
        const rise = (q.t * 0.6 + q.ph * 3) % 26; q.x = q.hx + Math.sin(q.t * 0.4 + q.ph) * 2; q.z = q.hz + Math.cos(q.t * 0.3 + q.ph) * 2; q.y = height(q.x, q.z) + 3 + rise;
        const size = Math.min(1, rise, (26 - rise) * 0.7);          /* appears, floats up, and shrinks away */
        if (size > 0.03) draw_(q.i % 2 ? m.other : m.body, chain(trans(q.x, q.y, q.z), rz(Math.sin(q.t * 1.1 + q.ph) * 0.12), scale(size, size, size)));
      } else if (k === 'ghost') {
        const ang = q.t * 0.22 + q.ph; if (run) { q.x += q.vx * 6 * dt; q.z += q.vz * 6 * dt; } else { const ease = 1 - Math.exp(-0.6 * dt); q.x += (q.hx + Math.cos(ang) * 8 - q.x) * ease; q.z += (q.hz + Math.sin(ang) * 8 - q.z) * ease; }
        q.y = height(q.x, q.z) + 2.4 + Math.sin(q.t * 1.8 + q.ph) * 0.55;
        const size = run ? Math.max(0.05, 1 - (3.5 - q.scared) * 1.4) : 0.9;          /* startled, it shrinks to nothing and comes back */
        draw_(m.body, chain(trans(q.x, q.y, q.z), ry(Math.atan2(Math.sin(ang), -Math.cos(ang))), rz(Math.sin(q.t * 2) * 0.12), scale(size, size, size)));
      } else if (k === 'asteroid') {
        const ang = q.t * 0.035 + q.ph, r = 70 + (q.i % 4) * 9; draw_(m.body, chain(trans(Math.cos(ang) * r, 26 + (q.i % 5) * 7 + Math.sin(q.t * 0.3) * 2, Math.sin(ang) * r), ry(q.t * 0.3 + q.ph), rz(q.t * 0.17), scale(1 + q.i % 3 * 0.6, 1 + q.i % 3 * 0.6, 1 + q.i % 3 * 0.6)));
      } else {
        const ang = q.t * 0.14 + q.ph, r = 34 + q.i * 16; draw_(m.body, chain(trans(Math.cos(ang) * r, 30 + q.i * 8 + Math.sin(q.t * 2) * 0.8, Math.sin(ang) * r), ry(q.t * 2.4), rz(Math.sin(q.t * 1.3) * 0.12)));
      }
    }
  }
  /* ---------- now and then the weather does something: a shower, a sand gust, a meteor shower. A few seconds, then clear
     again. Drawn in a box round the camera, so it is always where you are looking ---------- */
  /* piece, colour, how many, fall speed, sideways speed, stretch */
  const SKIES = {
    jungle: ['drop', [0.62, 0.82, 1], 70, 26, 2, 1],                 /* a warm shower */
    city: ['drop', [0.66, 0.74, 0.92], 90, 30, 3, 1.1],
    desert: ['streak', [0.92, 0.72, 0.42], 60, 1.5, 24, 1],          /* a sand gust */
    canyon: ['streak', [0.84, 0.52, 0.3], 55, 1.5, 21, 1],
    snow: ['flake', [0.97, 0.98, 1], 90, 6, 9, 1],                   /* a flurry */
    beach: ['streak', [0.96, 0.98, 1], 24, 0.5, 17, 1],              /* sea wind */
    volcano: ['ember', [1, 0.48, 0.08], 55, -5, 2.5, 1],             /* the mountain spits: sparks rise */
    candy: ['sprinkle', [1, 0.4, 0.65], 70, 9, 2, 1],                /* it rains sprinkles */
    haunted: ['leaf', [0.34, 0.2, 0.36], 45, 4, 8, 1],
    space: ['meteor', [1, 0.86, 0.5], 14, 16, 30, 1]
  };
  const SPRINKLES = [[1, 0.35, 0.55], [0.35, 0.7, 1], [1, 0.85, 0.2], [0.45, 0.9, 0.55]];
  const bits = new Map();
  function bit(kind, col) {
    const key = kind + col.join(); let m = bits.get(key); if (m) return m;
    m = part(s => {
      if (kind === 'drop') s.box([0, 0, 0], [0.025, 0.55, 0.025], col, 4);
      else if (kind === 'streak') s.box([0, 0, 0], [1.3, 0.025, 0.04], col, 4);
      else if (kind === 'flake') { s.box([0, 0, 0], [0.11, 0.11, 0.11], col, 4); }
      else if (kind === 'ember') s.box([0, 0, 0], [0.09, 0.09, 0.09], col, 4);
      else if (kind === 'sprinkle') s.limb([0, -0.13, 0], [0, 0.13, 0], 0.045, 0.045, col, 0, 5);
      else if (kind === 'leaf') s.box([0, 0, 0], [0.24, 0.025, 0.13], col, 0);
      else { s.blob([0, 0, 0], [0.35, 0.35, 0.35], col, 4, 7, 5); s.limb([0, 0, 0], [-3.6, 2, 0], 0.22, 0.004, [1, 0.6, 0.2], 4, 5); }
    });
    bits.set(key, m); return m;
  }
  let clockW = 0, spell = 0, next = 22, drops = [];
  const noise = i => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
  function weather(L, dt, eye) {
    if (!eye || (window.Settings && (window.Settings.get('lite') || window.Settings.get('low')))) return;
    clockW += dt; if (spell > 0) spell -= dt; else if ((next -= dt) <= 0) { spell = 9 + Math.random() * 6; next = 35 + Math.random() * 35; }
    if (spell <= 0) return;
    const [kind, col, n, fall, side, long] = SKIES[L.theme] || SKIES.jungle, strength = Math.min(1, spell / 2), count = Math.round(n * strength), W = kind === 'meteor' ? 90 : 26, H_ = kind === 'meteor' ? 30 : 18;
    for (let i = 0; i < count; i++) {
      const sx = noise(i) * W, sy = noise(i + 500) * H_, sz = noise(i + 900) * W, speed = 0.75 + noise(i + 1300) * 0.5;
      const wrap = (v, span) => ((v % span) + span) % span - span / 2;
      const x = eye[0] + wrap(sx + clockW * side * speed - eye[0], W), z = eye[2] + wrap(sz + clockW * side * 0.3 * speed - eye[2], W);
      const y = (kind === 'meteor' ? 34 : eye[1] - 6) + wrap(sy - clockW * fall * speed, H_) + H_ / 2;
      if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 3.5) continue;          /* never stuck to the glass */
      const m = bit(kind, kind === 'sprinkle' ? SPRINKLES[i % 4] : col);
      let at = trans(x, y, z);
      if (kind === 'streak') at = chain(at, ry(-0.29));
      else if (kind === 'sprinkle' || kind === 'leaf' || kind === 'flake') at = chain(at, ry(i + clockW * 3), rz(i * 2 + clockW * (kind === 'flake' ? 1 : 5)));
      else if (kind === 'drop') at = chain(at, rz(side / fall), scale(1, long, 1));
      else if (kind === 'meteor') at = chain(at, ry(-0.29));
      draw_(m, at);
    }
  }
  return { draw, weather, WORLDS, SKIES, storm() { spell = 9; }, calm() { spell = 0; next = 22; }, get lives() { return lives; }, repopulate() { forL = null; } };
})();
