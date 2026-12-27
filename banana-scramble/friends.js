/* Playing with friends. The one who made the room runs the computer chimps, items, rocks and who wins; each friend moves
   their own chimp on their own screen and hears about the rest ten times a second. Private rooms only, no typed words.
   Works on a match from rules.js; the screen side calls in from game.js */
(function (root) {
'use strict';
const PLAIN = ['Mikey', 'Sofia', 'JJ', 'Ava', 'Leo', 'Coco', 'Biscuit', 'Noodle', 'Pickle', 'Tank', 'Peanut', 'Mango', 'Ziggy', 'Bongo', 'Waffle', 'Nacho', 'Pepper', 'Gizmo', 'Scooter', 'Jelly', 'Rocket', 'Pudding', 'Taco', 'Muffin', 'Bubbles'];
/* only names off the list ever show, whatever arrives */
const safeName = n => (PLAIN.includes(String(n)) ? String(n) : 'Friend');
const num = (v, lo, hi) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : 0);
const r1 = v => Math.round(v * 10) / 10;
/* on a friend's screen they are chimp 0 and their own slot holds the host's chimp: the two are swapped */
const swap = (c, j) => (c === 0 ? j : c === j ? 0 : c);
const TYPES = ['', 'bat', 'coconut', 'bomb', 'peel', 'spring', 'shield', 'rope', 'balloon', 'juice', 'horn', 'rocket'];

/* ---------- host ---------- */
/* one friend's chimp as the host holds it */
function seat(M, j, name, pos) { const c = M.chimps[j]; c.remote = true; c.name = name; c.seg = null; c.p.pos = pos.slice(); c.p.vel = [0, 0, 0]; c.p.grounded = true; c.cool = 0; }
function unseat(M, S, j) { const c = M.chimps[j]; if (!c.remote) return; c.remote = false; c.seg = null; c.at = S.ledgeAt(M, c.p.pos); c.wait = 1; c.p.grounded = c.at >= 0 || c.p.pos[1] < 0.6; c.name = PLAIN[j % PLAIN.length]; }
/* where a friend says they are */
function hear(M, j, m) {
  const c = M.chimps[j]; if (!c || !c.remote || !Array.isArray(m.p)) return; const p = c.p;
  p.pos = [num(m.p[0], -270, 270), num(m.p[1], -5, 480), num(m.p[2], -270, 270)]; p.vel = [num(m.p[3], -60, 60), num(m.p[4], -60, 60), num(m.p[5], -60, 60)]; p.face = num(m.p[6], -7, 7);
  const f = m.p[7] | 0; p.grounded = !!(f & 1); p.climbing = !!(f & 2); p.hurt = f & 4 ? Math.max(p.hurt, 0.1) : 0; if (p.climbing) p.wall = { n: [Math.sin(p.face), Math.cos(p.face)], top: p.pos[1] + 3 };
}
/* the whole race, small */
function snapshot(M) {
  const a = [];
  for (const c of M.chimps) { const p = c.p; a.push(Math.round(p.pos[0] * 10), Math.round(p.pos[1] * 10), Math.round(p.pos[2] * 10), Math.round(p.face * 10), (p.grounded ? 1 : 0) | (p.climbing ? 2 : 0) | (p.hurt > 0 ? 4 : 0) | (c.shield > 0 ? 8 : 0) | (c.item ? TYPES.indexOf(c.item.type) << 4 : 0) | (c.item ? Math.min(7, c.item.n) << 8 : 0)); }
  return { a, mt: r1(M.t), cool: M.chimps.filter(c => c.remote).map(c => [c.i, r1(c.cool)]), taken: M.items.map((it, i) => (it.back > 0 ? i : -1)).filter(i => i >= 0),
    rocks: M.rocks.map(b => [r1(b.x), r1(b.y), r1(b.z), r1(b.ground), r1(b.t)]), shots: M.shots.map(s => [s.kind === 'bomb' ? 1 : 0, r1(s.x), r1(s.y), r1(s.z), r1(s.vx), r1(s.vy), r1(s.vz), r1(s.t)]), peels: M.peels.map(e => [r1(e.x), r1(e.y), r1(e.z)]),
    wind: [M.wind.blow, r1(M.wind.t), M.wind.side || 1], vents: M.L.vents.map(v => (v.on ? 2 : v.warn ? 1 : 0)).join('') };
}

/* ---------- friend ---------- */
function apply(M, j, s) {
  if (!s || !Array.isArray(s.a) || s.a.length !== M.chimps.length * 5) return;
  for (let c = 0; c < M.chimps.length; c++) {
    const i = swap(c, j), o = M.chimps[i], k = c * 5, f = s.a[k + 4] | 0;
    const type = TYPES[(f >> 4) & 15]; o.item = type ? { type, n: (f >> 8) & 7 } : null; o.shield = f & 8 ? 1 : 0;
    if (i === 0) continue;          /* you move yourself */
    o.to = [num(s.a[k] / 10, -270, 270), num(s.a[k + 1] / 10, -5, 480), num(s.a[k + 2] / 10, -270, 270)]; o.toFace = num(s.a[k + 3] / 10, -7, 7); o.flags = f;
  }
  M.t += (num(s.mt, -10, 2000) - M.t) * (Math.abs(s.mt - M.t) > 0.6 ? 1 : 0.2);
  for (const [c, cool] of s.cool || []) if (c === j) M.chimps[0].cool = num(cool, 0, 20);
  const taken = new Set(s.taken || []); M.items.forEach((it, i) => { it.back = taken.has(i) ? 1 : 0; });
  M.rocks = (s.rocks || []).slice(0, 20).map(b => ({ x: +b[0], y: +b[1], z: +b[2], ground: +b[3], t: +b[4] }));
  M.shots = (s.shots || []).slice(0, 40).map(q => ({ kind: q[0] ? 'bomb' : 'coconut', x: +q[1], y: +q[2], z: +q[3], vx: +q[4], vy: +q[5], vz: +q[6], t: +q[7] }));
  M.peels = (s.peels || []).slice(0, 60).map(e => ({ x: +e[0], y: +e[1], z: +e[2] }));
  if (s.wind) { M.wind.blow = s.wind[0] ? 1 : 0; M.wind.t = num(s.wind[1], -1, 20); M.wind.side = s.wind[2] < 0 ? -1 : 1; }
  M.L.vents.forEach((v, i) => { const n = +(s.vents || '')[i] || 0; v.on = n === 2; v.warn = n === 1; });
}
/* between words from the host, everyone glides on */
function glide(M, dt) {
  const k = 1 - Math.exp(-14 * dt);
  for (let i = 1; i < M.chimps.length; i++) {
    const c = M.chimps[i], p = c.p, to = c.to; if (!to) continue;
    const was = p.pos.slice(), far = Math.hypot(to[0] - p.pos[0], to[1] - p.pos[1], to[2] - p.pos[2]);
    for (let n = 0; n < 3; n++) p.pos[n] += (to[n] - p.pos[n]) * (far > 12 ? 1 : k);
    if (far <= 12) { p.vel = [(p.pos[0] - was[0]) / dt, (p.pos[1] - was[1]) / dt, (p.pos[2] - was[2]) / dt]; } else p.vel = [0, 0, 0];
    p.face += Math.atan2(Math.sin(c.toFace - p.face), Math.cos(c.toFace - p.face)) * k;
    p.grounded = !!(c.flags & 1); p.climbing = !!(c.flags & 2); p.hurt = c.flags & 4 ? 0.5 : 0; p.airT = p.grounded ? 0 : p.airT + dt;
    if (p.climbing) { p.pull = (p.pull || 0) + dt * 2.3; p.wall = { n: [Math.sin(p.face), Math.cos(p.face)], top: p.pos[1] + 3 }; }
    else p.stride += Math.hypot(p.vel[0], p.vel[2]) * dt * 1.15;
  }
  for (const b of M.rocks) { b.t += dt; if (b.t > 1) b.y -= 42 * dt; }
  for (const q of M.shots) { q.t += dt; q.vy -= (q.kind === 'bomb' ? 24 : 7) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
  let top = 0, most = -1e9; for (const c of M.chimps) if (c.p.pos[1] > most) { most = c.p.pos[1]; top = c.i; } M.leader = top;
}
/* an event from the host, in the friend's own numbering */
function mine(e, j) { const o = Object.assign({}, e); for (const k of ['who', 'by']) if (Number.isInteger(o[k]) && o[k] >= 0) o[k] = swap(o[k], j); return o; }
const myState = p => [r1(p.pos[0]), r1(p.pos[1]), r1(p.pos[2]), r1(p.vel[0]), r1(p.vel[1]), r1(p.vel[2]), r1(p.face), (p.grounded ? 1 : 0) | (p.climbing ? 2 : 0) | (p.hurt > 0 ? 4 : 0)];

const API = { PLAIN, safeName, swap, seat, unseat, hear, snapshot, apply, glide, mine, myState, TYPES };
if (typeof module !== 'undefined') module.exports = API; else root.Friends = API;
})(typeof window !== 'undefined' ? window : globalThis);
