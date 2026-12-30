'use strict';
/* The Deep: what the things look like, and the bits of screen that tell you what you are holding. */
(function (root) {
root.DeepGear = function (K) {
const { ball, tube, tri, part, draw, M, size, move, rx, ry, rz, norm, sub, cross, hash, clamp, Items } = K;
const W = [1, 1, 1], WOOD = [0.62, 0.42, 0.2], WOOD2 = [0.42, 0.27, 0.13], METAL = [0.66, 0.7, 0.8], DARK = [0.22, 0.2, 0.28], GOLD = [1, 0.79, 0.22];
const path = (o, pts, r, col, glow, seg) => { for (let i = 1; i < pts.length; i++) tube(o, pts[i - 1], pts[i], r, r, col, null, glow || 0, seg || 7); };
const circle = (c, r, axis, n) => Array.from({ length: (n || 20) + 1 }, (_, i) => { const a = i / (n || 20) * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r; return axis === 'x' ? [c[0], c[1] + x, c[2] + y] : axis === 'z' ? [c[0] + x, c[1] + y, c[2]] : [c[0] + x, c[1], c[2] + y]; });
/* a lumpy stone with flat-ish faces and darker pits */
const stone = (o, r, col, seed) => {
  ball(o, [0, 0, 0], [r, r * 0.82, r * 0.94], col, null, 0, 26, 20, 0.26);
  for (let i = 0; i < 12; i++) { const a = hash(i, seed, 1) * 6.28, b = hash(i, seed, 2) * 2.6 - 1.3, k = 0.86; ball(o, [Math.cos(a) * Math.cos(b) * r * k, Math.sin(b) * r * 0.7, Math.sin(a) * Math.cos(b) * r * k], [r * 0.2, r * 0.17, r * 0.2], col.map(c => c * (0.78 + hash(i, seed, 3) * 0.4)), null, 0, 10, 8, 0.3); }
};
const gem = (o, base, tip, w, col) => {
  const axis = norm(sub(tip, base)), s = norm(cross(axis, [0.3, 0.1, 1])), t = cross(axis, s), mid = base.map((v, i) => v + (tip[i] - v) * 0.72);
  const ring = (p, r) => Array.from({ length: 6 }, (_, k) => { const g = k * 1.0472; return p.map((v, i) => v + (s[i] * Math.cos(g) + t[i] * Math.sin(g)) * r); });
  const a = ring(base, w * 0.8), b = ring(mid, w);
  for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, c = col.map(v => v * (0.7 + (k % 3) * 0.2)); tri(o, a[k], a[j], b[j], c, W, 0.72); tri(o, a[k], b[j], b[k], c, W, 0.72); tri(o, b[k], b[j], tip, c.map(v => Math.min(1, v * 1.3)), W, 0.85); tri(o, a[j], a[k], base, c, W, 0.7); }
};
const MESH = {
  rock: part(o => stone(o, 0.16, [0.6, 0.56, 0.64], 5)),
  boulder: part(o => { stone(o, 0.36, [0.55, 0.48, 0.58], 9); ball(o, [0.05, 0.25, 0], [0.2, 0.08, 0.2], [0.3, 0.55, 0.22], null, 0, 16, 10, 0.3); }),
  crystal: part(o => { gem(o, [0, -0.11, 0], [0.01, 0.2, 0], 0.07, [0.45, 0.95, 1]); gem(o, [0.02, -0.1, 0.02], [0.15, 0.07, 0.04], 0.04, [0.82, 0.55, 1]); gem(o, [-0.02, -0.1, -0.01], [-0.12, 0.09, -0.06], 0.045, [0.5, 0.8, 1]); stone(o, 0.0, [0, 0, 0], 1); ball(o, [0, -0.12, 0], [0.11, 0.055, 0.1], [0.4, 0.36, 0.46], null, 0, 14, 10, 0.3); }),
  gold: part(o => {
    ball(o, [0, -0.17, 0], [0.14, 0.04, 0.13], [0.5, 0.34, 0.14], null, 0.15, 24, 10); ball(o, [0, -0.07, 0], [0.11, 0.11, 0.085], GOLD, W, 0.3, 24, 18); ball(o, [0, 0.09, 0], [0.105, 0.1, 0.095], GOLD, W, 0.3, 24, 18);
    for (const x of [-1, 1]) { ball(o, [x * 0.1, 0.1, 0], [0.025, 0.05, 0.03], GOLD, W, 0.3, 12, 10); tube(o, [x * 0.09, -0.02, 0], [x * 0.135, -0.11, -0.05], 0.028, 0.022, GOLD, W, 0.3, 10); ball(o, [x * 0.04, 0.11, -0.09], [0.019, 0.022, 0.01], [0.3, 0.95, 0.6], W, 0.9, 10, 8); }
    tube(o, [-0.038, 0.055, -0.09], [0.038, 0.055, -0.09], 0.008, 0.008, [0.55, 0.36, 0.1], null, 0, 6); for (let i = -2; i <= 2; i++) tube(o, [i * 0.04, 0.17 - Math.abs(i) * 0.014, 0], [i * 0.056, 0.245 - Math.abs(i) * 0.03, 0], 0.017, 0.004, GOLD, W, 0.35, 8); ball(o, [0, -0.06, -0.085], [0.03, 0.03, 0.014], [1, 0.35, 0.4], W, 0.8, 12, 10);
  }),
  apple: part(o => { for (const x of [-1, 1]) ball(o, [x * 0.028, 0, 0], [0.1, 0.108, 0.1], [0.93, 0.18, 0.2], null, 0.06, 28, 20); ball(o, [-0.055, 0.04, -0.075], [0.022, 0.032, 0.012], [1, 0.8, 0.7], null, 0.3, 10, 8); tube(o, [0, 0.085, 0], [0.018, 0.155, 0.008], 0.01, 0.008, WOOD2, null, 0, 8); ball(o, [0.062, 0.135, 0], [0.052, 0.008, 0.028], [0.34, 0.66, 0.2], null, 0, 14, 8); }),
  shroom: part(o => { tube(o, [0, -0.12, 0], [0.012, 0.035, 0], 0.045, 0.034, [0.95, 0.9, 0.8], null, 0.2, 18); ball(o, [0.012, 0.05, 0], [0.125, 0.07, 0.125], [0.3, 0.9, 0.85], W, 0.65, 28, 16); for (let i = 0; i < 7; i++) ball(o, [0.012 + Math.cos(i * 0.9) * 0.074, 0.097 - (i % 2) * 0.012, Math.sin(i * 0.9) * 0.074], [0.019, 0.012, 0.019], [0.95, 1, 0.9], W, 0.95, 8, 6); ball(o, [0.012, 0.022, 0], [0.108, 0.014, 0.108], [0.85, 0.95, 0.9], W, 0.4, 24, 6); }),
  flare: part(o => { tube(o, [-0.13, 0, 0], [0.09, 0, 0], 0.033, 0.033, [0.9, 0.18, 0.2], null, 0, 18); for (const x of [-0.1, 0.05]) tube(o, [x, 0, 0], [x + 0.012, 0, 0], 0.036, 0.036, [1, 0.9, 0.7], null, 0, 18); tube(o, [0.09, 0, 0], [0.135, 0, 0], 0.036, 0.03, DARK, null, 0, 18); }),
  flame: part(o => { ball(o, [0, 0, 0], [0.06, 0.085, 0.06], [1, 0.42, 0.18], W, 1, 14, 10, 0.5); ball(o, [0, 0.015, 0], [0.032, 0.048, 0.032], [1, 0.92, 0.6], W, 1, 10, 8); }),
  lantern: part(o => { ball(o, [0, -0.02, 0], [0.075, 0.095, 0.075], [1, 0.82, 0.4], W, 0.98, 24, 18); for (const y of [-0.12, 0.085]) tube(o, [0, y, 0], [0, y + 0.03, 0], 0.095, 0.085, DARK, null, 0, 22); tube(o, [0, 0.11, 0], [0, 0.15, 0], 0.055, 0.02, BRASSY(), null, 0, 18); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.78; path(o, [[Math.cos(a) * 0.082, -0.1, Math.sin(a) * 0.082], [Math.cos(a) * 0.098, -0.01, Math.sin(a) * 0.098], [Math.cos(a) * 0.08, 0.09, Math.sin(a) * 0.08]], 0.008, DARK); } path(o, circle([0, 0.185, 0], 0.055, 'z'), 0.009, METAL); }),
  piton: part(o => { tube(o, [0, -0.02, 0], [0.14, -0.02, 0], 0.026, 0.004, METAL, null, 0, 10); tube(o, [-0.05, -0.02, 0], [0.01, -0.02, 0], 0.03, 0.03, METAL.map(c => c * 0.8), null, 0, 10); path(o, circle([-0.085, -0.02, 0], 0.042, 'z'), 0.012, [1, 0.55, 0.2]); }),
  ball: part(o => { const cols = [[1, 0.3, 0.3], [1, 0.95, 0.9], [0.25, 0.7, 1], [1, 0.82, 0.2], [1, 0.95, 0.9], [0.4, 0.85, 0.35]]; for (let j = 0; j < 36; j++) for (let i = 0; i < 24; i++) { const p = (a, b) => { const v = a / 24 * Math.PI, u = b / 36 * 6.2832; return [Math.sin(v) * Math.cos(u) * 0.3, -Math.cos(v) * 0.3, Math.sin(v) * Math.sin(u) * 0.3]; }; const c = i < 2 || i > 21 ? [1, 0.95, 0.9] : cols[Math.floor(j / 6)]; const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]; for (const n of [[0, 2, 1], [0, 3, 2]]) for (const k of n) K.corner(o, q[k], norm(q[k]), c, W, 0); } tube(o, [0, 0.29, 0], [0, 0.315, 0], 0.022, 0.016, [0.9, 0.3, 0.3], null, 0, 10); }),
  coil: part(o => { const ROPE = [0.9, 0.72, 0.42]; for (let k = 0; k < 6; k++) path(o, Array.from({ length: 29 }, (_, i) => { const a = i / 28 * 6.2832, r = 0.15 - (k % 3) * 0.012; return [Math.cos(a) * r, -0.07 + k * 0.024 + Math.sin(a * 3 + k) * 0.008, Math.sin(a) * r]; }), 0.017, ROPE.map(c => c * (k % 2 ? 1 : 0.84))); for (const a of [0.5, 2.6, 4.7]) tube(o, [Math.cos(a) * 0.14, -0.1, Math.sin(a) * 0.14], [Math.cos(a) * 0.14, 0.09, Math.sin(a) * 0.14], 0.024, 0.024, [0.5, 0.29, 0.14], null, 0, 8); path(o, [[0.14, 0.05, 0], [0.22, 0.07, 0.02], [0.25, 0.02, 0.03]], 0.017, ROPE); path(o, circle([0.28, 0.0, 0.03], 0.035, 'z'), 0.012, METAL); }),
  chest: part(o => { box(o, [0, -0.1, 0], [0.42, 0.22, 0.29], WOOD); for (const x of [-0.3, 0.3]) box(o, [x, -0.1, 0], [0.045, 0.235, 0.305], GOLD, 0.3); box(o, [0, 0.11, 0], [0.43, 0.022, 0.3], WOOD2); box(o, [0, 0.03, 0.295], [0.07, 0.08, 0.02], GOLD, 0.4); ball(o, [0, 0.015, 0.318], [0.018, 0.028, 0.008], DARK, null, 0, 8, 6); for (const x of [-1, 1]) path(o, circle([x * 0.445, -0.07, 0], 0.065, 'x'), 0.014, METAL); }),
  /* built round its hinge at the back */
  lid: part(o => { for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI, y = Math.sin(a) * 0.15, z = 0.29 - Math.cos(a) * 0.29; tube(o, [-0.41, y, z], [0.41, y, z], 0.055, 0.055, WOOD.map(c => c * (0.85 + (i % 2) * 0.25)), null, 0, 10); for (const x of [-0.3, 0.3, -0.42, 0.42]) ball(o, [x, y * 1.12, z + (z - 0.29) * 0.08], [0.042, 0.05, 0.05], GOLD, W, 0.3, 10, 8); } for (const x of [-0.41, 0.41]) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, b = (i + 1) / 6 * Math.PI; tri(o, [x, 0, 0.29], [x, Math.sin(a) * 0.15, 0.29 - Math.cos(a) * 0.29], [x, Math.sin(b) * 0.15, 0.29 - Math.cos(b) * 0.29], WOOD2); tri(o, [x, 0, 0.29], [x, Math.sin(b) * 0.15, 0.29 - Math.cos(b) * 0.29], [x, Math.sin(a) * 0.15, 0.29 - Math.cos(a) * 0.29], WOOD2); } box(o, [0, 0.03, 0.6], [0.05, 0.055, 0.018], GOLD, 0.4); }),
  crate: part(o => { const h = 0.29, face = (o_, ax, s) => { for (let i = -2; i <= 1; i++) { const u = (i + 0.5) * h * 0.5, c = [0, 0, 0]; c[ax] = s * h; const a = (ax + 1) % 3, b = (ax + 2) % 3, quad = [[u - h * 0.24, -h], [u + h * 0.24, -h], [u + h * 0.24, h], [u - h * 0.24, h]].map(([x, y]) => { const p = c.slice(); p[a] = x; p[b] = y; return p; }); const col = WOOD.map(v => v * (0.9 + hash(i, ax, s + 2) * 0.25)); for (const t of [[0, 1, 2], [0, 2, 3]]) { const pts = t.map(k => quad[k]), n = [0, 0, 0]; n[ax] = s; for (const p of pts) K.corner(o_, p, n, col, W, 0); } } }; for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) face(o, ax, s); const c = i => [i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? h : -h]; for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) tube(o, c(a), c(b), 0.035, 0.035, WOOD2, null, 0, 10); for (const s of [-1, 1]) { tube(o, [-h, -h, s * (h + 0.008)], [h, h, s * (h + 0.008)], 0.026, 0.026, WOOD2, null, 0, 8); tube(o, [s * (h + 0.008), -h, -h], [s * (h + 0.008), h, h], 0.026, 0.026, WOOD2, null, 0, 8); } for (let i = 0; i < 8; i++) ball(o, c(i), [0.045, 0.045, 0.045], METAL, null, 0, 10, 8); })
};
function box(o, c, h, col, glow) { const p = i => [c[0] + (i & 1 ? h[0] : -h[0]), c[1] + (i & 2 ? h[1] : -h[1]), c[2] + (i & 4 ? h[2] : -h[2])]; for (const f of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) { tri(o, p(f[0]), p(f[1]), p(f[2]), col, W, glow); tri(o, p(f[0]), p(f[2]), p(f[3]), col, W, glow); } for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) tube(o, p(a), p(b), 0.014, 0.014, col.map(v => v * 0.7), null, glow || 0, 6); }
function BRASSY() { return [1, 0.82, 0.32]; }
const LIGHTS = { flare: [[1, 0.36, 0.22], 13], lantern: [[1, 0.76, 0.42], 10], crystal: [[0.4, 0.75, 1], 5], shroom: [[0.3, 0.95, 0.75], 4.5], gold: [[0.5, 0.36, 0.1], 3] };

/* draw everything lying about. The one in your hands and your buddy are drawn by their own code */
function drawItems(I, t, eye) {
  for (const it of I.list) {
    if (it.where !== 'world' || it.type === 'buddy' || Math.hypot(it.x - eye[0], it.z - eye[2]) > 45) continue;
    const r = Items.TYPES[it.type].r, still = it.rest > 0.3;
    const roll = it.type === 'ball' || it.type === 'rock' || it.type === 'boulder' || it.type === 'apple' || it.type === 'crate';
    draw(MESH[it.type], M(move(it.x, it.y, it.z), ry(it.yaw), rx(still || !roll ? 0 : it.tumble)));
    if (it.type === 'chest') draw(MESH.lid, M(move(it.x, it.y, it.z), ry(it.yaw), move(0, 0.13, -0.29), rx(-it.open * it.open * (3 - 2 * it.open) * 1.85)));
    if (it.lit) draw(MESH.flame, M(move(it.x + Math.cos(it.yaw) * 0.16, it.y + 0.05, it.z - Math.sin(it.yaw) * 0.16), size(1 + Math.sin(t * 31) * 0.2, 1 + Math.sin(t * 23) * 0.35, 1)));
  }
  for (const q of I.pitons) { const yaw = Math.atan2(q.nz, -q.nx); draw(MESH.piton, M(move(q.x + q.nx * 0.07, q.y, q.z + q.nz * 0.07), ry(yaw), size(1.25))); }
}
/* a thing drawn in your hand: m is where the hand is */
function drawHeld(it, m, t) { draw(MESH[it.type], m); if (it.lit) draw(MESH.flame, M(m, move(0.17, 0.02, 0), size(1 + Math.sin(t * 29) * 0.2, 1 + Math.sin(t * 21) * 0.3, 1))); }
/* the nearest things that give light: [x, y, z, reach] and colour */
function lights(I, eye, t) {
  const all = [];
  for (const it of I.list) {
    const L = LIGHTS[it.type]; if (!L || it.where === 'used' || (it.type === 'flare' && !it.lit) || (it.where === 'pack' && it.type !== 'lantern' && !it.lit)) continue;
    const flick = it.type === 'flare' ? 0.82 + Math.sin(t * 27 + it.x) * 0.1 + Math.sin(t * 13) * 0.08 : 1;
    all.push({ d: Math.hypot(it.x - eye[0], it.y - eye[1], it.z - eye[2]) - (it.type === 'flare' || it.type === 'lantern' ? 20 : 0), p: [it.x, it.y + 0.15, it.z, L[1]], c: L[0].map(v => v * flick * (it.type === 'flare' || it.type === 'lantern' ? 1 : 0.5)) });
  }
  return all.sort((a, b) => a.d - b.d).slice(0, 6);
}

/* ---------- the screen: what you can pick up, what is in your pockets, how hard you are about to throw ---------- */
const DOT = { rock: '#a79fb4', boulder: '#8d7c99', crystal: '#7ee8ff', gold: '#ffc93a', apple: '#ee3a3a', shroom: '#4ee6d0', flare: '#ff5a3a', lantern: '#ffd25a', piton: '#c3ccdd', ball: '#4ab4ff', crate: '#b07a38', buddy: '#ffd23a', coil: '#e8bc6a', chest: '#ffc93a', friend: '#7dff8a' };
const el = id => document.getElementById(id), seen = {};
const put = (id, html) => { if (seen[id] !== html) { seen[id] = html; el(id).innerHTML = html; } };
const chip = it => (it ? '<i style="background:' + DOT[it.type] + '"></i>' + Items.TYPES[it.type].name : '');
let warn = 0, warnText = '';
function say(text) { warnText = text; warn = 1.8; }
function hud(I, dt, touch) {
  warn -= dt;
  const f = I.focus, h = I.hand, T = h && Items.TYPES[h.type];
  put('prompt', warn > 0 ? warnText : f ? (touch ? '' : '<b>E</b> ') + (f.type === 'chest' ? 'open ' : 'pick up ') + Items.TYPES[f.type].name : '');
  put('slots', I.pack.map((it, i) => '<div class="' + (it ? 'full' : '') + '"><u>' + (i + 1) + '</u>' + chip(it) + '</div>').join(''));
  put('held', h ? chip(h) + '<small>' + (touch ? '' : 'hold click: throw' + (T.eat ? ' · F eat' : h.type === 'flare' && !h.lit ? ' · F light' : h.type === 'piton' ? ' · F hammer into wall' : h.type === 'coil' ? ' · look up, F to hang a rope' : '') + ' · Q drop') + '</small>' : '');
  el('charge').style.opacity = I.charge > 0 ? 1 : 0; el('charge').firstElementChild.style.width = Math.round(I.charge * 100) + '%';
  el('eat').style.opacity = I.eating > 0 ? 1 : 0; el('eat').firstElementChild.style.width = Math.round(Math.min(1, I.eating / 1.3) * 100) + '%';
}
return { drawItems, drawHeld, lights, hud, say, MESH };
};
})(this);
