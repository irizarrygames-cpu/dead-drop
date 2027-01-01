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
const MESH = DeepModels(Object.assign({}, K, { part: K.inked(0.0075) })).MESH;
Object.assign(MESH, {
  chest: part(o => { box(o, [0, -0.1, 0], [0.42, 0.22, 0.29], WOOD); for (const x of [-0.3, 0.3]) box(o, [x, -0.1, 0], [0.045, 0.235, 0.305], GOLD, 0.3); box(o, [0, 0.11, 0], [0.43, 0.022, 0.3], WOOD2); box(o, [0, 0.03, 0.295], [0.07, 0.08, 0.02], GOLD, 0.4); ball(o, [0, 0.015, 0.318], [0.018, 0.028, 0.008], DARK, null, 0, 8, 6); for (const x of [-1, 1]) path(o, circle([x * 0.445, -0.07, 0], 0.065, 'x'), 0.014, METAL); }),
  /* built round its hinge at the back */
  lid: part(o => { for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI, y = Math.sin(a) * 0.15, z = 0.29 - Math.cos(a) * 0.29; tube(o, [-0.41, y, z], [0.41, y, z], 0.055, 0.055, WOOD.map(c => c * (0.85 + (i % 2) * 0.25)), null, 0, 10); for (const x of [-0.3, 0.3, -0.42, 0.42]) ball(o, [x, y * 1.12, z + (z - 0.29) * 0.08], [0.042, 0.05, 0.05], GOLD, W, 0.3, 10, 8); } for (const x of [-0.41, 0.41]) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, b = (i + 1) / 6 * Math.PI; tri(o, [x, 0, 0.29], [x, Math.sin(a) * 0.15, 0.29 - Math.cos(a) * 0.29], [x, Math.sin(b) * 0.15, 0.29 - Math.cos(b) * 0.29], WOOD2); tri(o, [x, 0, 0.29], [x, Math.sin(b) * 0.15, 0.29 - Math.cos(b) * 0.29], [x, Math.sin(a) * 0.15, 0.29 - Math.cos(a) * 0.29], WOOD2); } box(o, [0, 0.03, 0.6], [0.05, 0.055, 0.018], GOLD, 0.4); })
});
function box(o, c, h, col, glow) { const p = i => [c[0] + (i & 1 ? h[0] : -h[0]), c[1] + (i & 2 ? h[1] : -h[1]), c[2] + (i & 4 ? h[2] : -h[2])]; for (const f of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) { tri(o, p(f[0]), p(f[1]), p(f[2]), col, W, glow); tri(o, p(f[0]), p(f[2]), p(f[3]), col, W, glow); } for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) tube(o, p(a), p(b), 0.014, 0.014, col.map(v => v * 0.7), null, glow || 0, 6); }
function BRASSY() { return [1, 0.82, 0.32]; }
const LIGHTS = { flare: [[1, 0.36, 0.22], 13], lantern: [[1, 0.76, 0.42], 10], crystal: [[0.4, 0.75, 1], 5], shroom: [[0.3, 0.95, 0.75], 4.5], gold: [[0.5, 0.36, 0.1], 3] };

/* draw everything lying about. The one in your hands and your buddy are drawn by their own code */
function drawItems(I, t, eye) {
  for (const it of I.list) {
    if (it.where !== 'world' || it.type === 'buddy' || Math.hypot(it.x - eye[0], it.z - eye[2]) > 45) continue;
    const r = Items.TYPES[it.type].r, still = it.rest > 0.3;
    const roll = it.type === 'ball' || it.type === 'rock' || it.type === 'boulder' || it.type === 'apple' || it.type === 'crate';
    const T = Items.TYPES[it.type], sink = T.low === undefined ? 0 : r - T.low;          /* settle onto whatever is under it */
    const big = it.type === 'bandage' ? 2.4 : 1;          /* (big enough to spot on the ground) */
    draw(MESH[it.type], M(move(it.x, it.y - sink - (T.low || 0) * (1 - big), it.z), ry(it.yaw), rx(still || !roll ? 0 : it.tumble), size(big)));
    if (it.type === 'chest') draw(MESH.lid, M(move(it.x, it.y, it.z), ry(it.yaw), move(0, 0.13, -0.29), rx(-it.open * it.open * (3 - 2 * it.open) * 1.85)));
    if (it.lit) draw(MESH.flame, M(move(it.x + Math.cos(it.yaw) * 0.16, it.y + 0.05, it.z - Math.sin(it.yaw) * 0.16), size(1 + Math.sin(t * 31) * 0.2, 1 + Math.sin(t * 23) * 0.35, 1)));
  }
  for (const q of I.pitons) { const yaw = Math.atan2(q.nz, -q.nx); draw(MESH.piton, M(move(q.x + q.nx * 0.07, q.y, q.z + q.nz * 0.07), ry(yaw), size(1.25))); }
}
/* put a thing in a hand: w wrist, f the way the fingers point, b the back of the hand, s how big the glove is, sc how
   big to draw the thing, yaw which way the holder faces */
function attach(it, w, f, b, s, sc, yaw) {
  const T = Items.TYPES[it.type], R = T.wrap * sc / s, q = [0, 1, 2].map(i => w[i] + f[i] * 0.09 * s - b[i] * (0.032 + R) * s);
  if (it.type === 'coil') return M(move(q[0], q[1] - 0.15 * sc, q[2]), ry(yaw), rx(1.5708), size(sc));          /* dangling by its edge */
  if (T.grip === 'hang') return M(move(q[0], q[1] - 0.185 * sc, q[2]), ry(yaw), size(sc));
  if (it.type === 'shroom') return M(move(q[0], q[1] + 0.055 * sc, q[2]), ry(yaw), size(sc));
  if (T.grip === 'fist') return M(move(q[0], q[1], q[2]), ry(yaw), rz(1.5708), size(sc));
  return M(move(q[0], q[1], q[2]), ry(yaw), size(sc));
}
/* every thing has its own little life while you hold it: tossed, twirled, swung or spun about its own middle */
let lastIt = null, since = 0;
const ease = u => u * u * (3 - 2 * u);
function lively(it, m, t, bitten) {
  if (it !== lastIt) { lastIt = it; since = t; }
  const age = Math.max(0, t - since), every = (gap, long, wait) => { const u = ((age + gap - (wait || 1.6)) % gap) / long; return age > (wait || 1.6) && u < 1 ? u : -1; };
  /* it pops into your hand with a little overshoot */
  if (age < 0.32) { const u = age / 0.32, k = 1 + Math.sin(u * Math.PI * 1.5) * 0.22 * (1 - u) - (1 - ease(Math.min(1, u * 2))) * 0.4; m = M(m, size(k, k, k)); }
  const ty = it.type;
  if (ty === 'apple' || ty === 'rock' || ty === 'bandage') {          /* a toss up and a catch */
    const u = bitten ? -1 : every(4.2, 0.55); if (u >= 0) m = M(m, move(0, Math.sin(u * Math.PI) * 0.17, 0), ty === 'bandage' ? rx(ease(u) * 6.2832) : rz(ease(u) * 6.2832));
  } else if (ty === 'ball') m = M(m, ry(t * 2.6), rz(Math.sin(t * 3.1) * 0.06));
  else if (ty === 'crystal' || ty === 'gold') m = M(m, move(0, 0.012 + Math.sin(t * 2.4) * 0.012, 0), ry(ty === 'gold' ? Math.sin(t * 0.9) * 0.7 : t * 0.9));
  else if (ty === 'lantern') m = M(m, move(0, 0.13, 0), rz(Math.sin(t * 2.7) * 0.16), rx(Math.sin(t * 1.9) * 0.08), move(0, -0.13, 0));
  else if (ty === 'coil') m = M(m, move(0, 0.1, 0), rz(Math.sin(t * 2.2) * 0.12), move(0, -0.1, 0));
  else if (ty === 'shroom') { const b = Math.sin(t * 4) * 0.045; m = M(m, size(1 + b, 1 - b, 1 + b)); }
  else if (ty === 'piton') { const u = every(3.8, 0.6); if (u >= 0) m = M(m, rz(ease(u) * 12.566)); }
  else if (ty === 'flare' && it.lit) m = M(m, move(0, Math.sin(t * 43) * 0.004, Math.sin(t * 37) * 0.004));
  if (bitten) { const chomp = Math.abs(Math.sin(t * 17)); m = M(m, size(1 + chomp * 0.08, 1 - chomp * 0.1, 1 + chomp * 0.08), rz(Math.sin(t * 17) * 0.12)); }
  return m;
}
/* a thing drawn in your hand */
function drawHeld(it, m, t, bitten) { m = lively(it, m, t, bitten); if (bitten) m = M(m, size(1 - bitten * 0.55, 1 - bitten * 0.3, 1 - bitten * 0.55)); draw(MESH[it.type], m); if (it.lit) draw(MESH.flame, M(m, move(0.17, 0.02, 0), size(1 + Math.sin(t * 29) * 0.2, 1 + Math.sin(t * 21) * 0.3, 1))); }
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
const DOT = { tank: '#ffcc22', fins: '#1ad9c0', bandage: '#fff2f0', rock: '#a79fb4', boulder: '#8d7c99', crystal: '#7ee8ff', gold: '#ffc93a', apple: '#ee3a3a', shroom: '#4ee6d0', flare: '#ff5a3a', lantern: '#ffd25a', piton: '#c3ccdd', ball: '#4ab4ff', crate: '#b07a38', buddy: '#ffd23a', coil: '#e8bc6a', chest: '#ffc93a', friend: '#7dff8a' };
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
  put('held', h ? chip(h) + '<small>' + (touch ? '' : 'hold click: throw' + (T.eat ? ' · F eat' : h.type === 'flare' && !h.lit ? ' · F light' : h.type === 'bandage' ? ' · F bandage yourself or a friend' : h.type === 'piton' ? ' · F hammer into wall' : h.type === 'coil' ? ' · look up, F to hang a rope' : '') + ' · Q drop') + '</small>' : '');
  el('charge').style.opacity = I.charge > 0 ? 1 : 0; el('charge').firstElementChild.style.width = Math.round(I.charge * 100) + '%';
  el('eat').style.opacity = I.eating > 0 ? 1 : 0; el('eat').firstElementChild.style.width = Math.round(Math.min(1, I.eating / (h && h.type === 'bandage' ? 6.5 : 1.3)) * 100) + '%';
}
return { attach, drawItems, drawHeld, lights, hud, say, MESH };
};
})(this);
