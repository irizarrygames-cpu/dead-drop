/* The obstacles on the mountain. Nine kinds; each map has its own four. Where they stand comes from the map's seed and
   where their moving parts are comes from the match clock, so every screen in a room agrees without sending anything. */
(function (root) {
'use strict';
const A = typeof module !== 'undefined' ? require('./core.js') : root.Arena;
const KINDS = ['hammer', 'log', 'bumper', 'fan', 'glove', 'stomper', 'cannon', 'geyser', 'honey'];
/* how much clear ground each one wants */
const ROOM = { hammer: 6.2, log: 6, bumper: 2, fan: 2.4, glove: 5.6, stomper: 2.4, cannon: 3, geyser: 2.2, honey: 3 };
const TAU = 6.283185307;
/* the twenty hand-built stages each get a different four of the nine; other maps get theirs from their name */
const MIX = [[0, 2, 7, 8], [1, 3, 4, 5], [2, 6, 7, 0], [3, 8, 1, 4], [4, 5, 6, 2], [0, 1, 3, 7], [5, 7, 8, 6], [0, 4, 6, 8], [1, 2, 5, 7], [3, 4, 2, 0],
  [6, 1, 8, 5], [7, 4, 0, 1], [8, 2, 3, 5], [0, 5, 6, 3], [1, 4, 7, 2], [2, 8, 4, 6], [3, 6, 1, 7], [5, 0, 8, 4], [6, 3, 2, 1], [7, 8, 5, 3]];
function setFor(map) {
  const m = /~h(\d+)$/.exec(map || ''); let n = m ? +m[1] - 1 : 0;
  if (!m) for (const ch of String(map)) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return MIX[n % MIX.length].map(i => KINDS[i]);
}
/* three of each of the map's four, spread round the slopes: never by the pile, never by the house, never inside anything */
function place(L, seed, home) {
  if (!L.mountain) return [];
  const R = A.rng(((L.seed || seed) * 131 + 977) >>> 0), out = [], kinds = setFor(L.map), turn = R() * TAU;
  const clear = (x, z, room) => Math.abs(x) < A.HALF - 8 && Math.abs(z) < A.HALF - 8 && Math.hypot(x - home[0], z - home[2]) > room + 13
    && !L.boxes.some(b => x > b.x0 - room * 0.7 && x < b.x1 + room * 0.7 && z > b.z0 - room * 0.7 && z < b.z1 + room * 0.7)
    && !L.cyls.some(c => Math.hypot(x - c.x, z - c.z) < c.r + room * 0.6)
    && !out.some(o => Math.hypot(x - o.x, z - o.z) < room + ROOM[o.k] + 1);
  for (let n = 0; n < 12; n++) {
    const k = kinds[n % 4];
    for (let tries = 0; tries < 160; tries++) {
      const a = turn + (n + (R() - 0.5) * (tries < 60 ? 0.8 : 6)) / 12 * TAU, q = 29 + R() * (tries < 60 ? 30 : 42), x = Math.cos(a) * q, z = Math.sin(a) * q;
      if (!clear(x, z, ROOM[k])) continue;
      out.push({ k, x, z, y: A.height(L, x, z), a: a + 1.5708 + (R() - 0.5) * 0.8, ph: R() * 10 });          /* a: facing along the slope, so it lies across the way up */
      break;
    }
  }
  return out;
}
/* where the dangerous part of one is at time t: { x, y, z, r (how near counts), dx, dz (which way it knocks), on } */
function part(L, o, t) {
  const s = t + o.ph, ca = Math.cos(o.a), sa = Math.sin(o.a), ground = (x, z) => A.height(L, x, z);
  if (o.k === 'hammer') { const a = s * 1.7, x = o.x + Math.cos(a) * 4.6, z = o.z + Math.sin(a) * 4.6; return { x, y: ground(x, z) + 1.1, z, r: 1.55, dx: -Math.sin(a), dz: Math.cos(a), on: true, a }; }
  if (o.k === 'log') { const w = Math.sin(s * 1.9), x = o.x + ca * w * 5, z = o.z + sa * w * 5, way = Math.cos(s * 1.9) >= 0 ? 1 : -1; return { x, y: ground(x, z) + 1 + w * w * 1.5, z, r: 1.35, half: 1.7, dx: ca * way, dz: sa * way, on: true, w }; }
  if (o.k === 'glove') { const c = s % 2.8, out = c < 1.9 ? 0 : c < 2.08 ? (c - 1.9) / 0.18 : c < 2.35 ? 1 : 1 - (c - 2.35) / 0.45, d = 0.9 + out * 4.2, x = o.x + ca * d, z = o.z + sa * d; return { x, y: o.y + 1.2, z, r: 1.35, dx: ca, dz: sa, on: c >= 1.9 && c < 2.35, out, warn: c > 1.4 && c < 1.9 }; }
  if (o.k === 'stomper') { const c = s % 3.2, h = c < 1.8 ? 6 : c < 1.98 ? 6 * (1 - (c - 1.8) / 0.18) : c < 2.6 ? 0 : 6 * (c - 2.6) / 0.6; return { x: o.x, y: o.y + h, z: o.z, r: 1.9, dx: 0, dz: 0, on: c > 1.86 && c < 2.15, h, warn: c > 1.1 && c < 1.8 }; }
  if (o.k === 'cannon') { const c = s % 3.4, d = 2 + c * 11, x = o.x + ca * d, z = o.z + sa * d, live = c < 2.2 && Math.abs(x) < A.HALF - 3 && Math.abs(z) < A.HALF - 3; return { x, y: ground(x, z) + 0.9, z, r: 1.25, dx: ca, dz: sa, on: live, shot: c, ball: live, warn: c > 2.9 }; }
  if (o.k === 'geyser') { const c = s % 4.2; return { x: o.x, y: o.y, z: o.z, r: 1.7, dx: 0, dz: 0, on: c > 2.9 && c < 3.6, warn: c > 1.8 && c <= 2.9, up: c > 2.9 && c < 3.6 }; }
  return { x: o.x, y: o.y, z: o.z, r: o.k === 'fan' ? 1.8 : o.k === 'honey' ? 2.7 : 1.5, dx: 0, dz: 0, on: true };
}
/* is somebody standing at pos touching it? (big: the gorilla, who is wide and tall) */
function touches(L, o, t, pos, big) {
  const q = part(L, o, t); if (!q.on) return null;
  const wide = big ? 1.6 : 0; let dx = pos[0] - q.x, dz = pos[2] - q.z;
  if (o.k === 'log') { const ux = -Math.sin(o.a), uz = Math.cos(o.a), along = Math.max(-q.half, Math.min(q.half, dx * ux + dz * uz)); dx -= ux * along; dz -= uz * along; }          /* it is long, across the way it swings */
  const d = Math.hypot(dx, dz); if (d > q.r + wide) return null;
  const foot = pos[1], low = o.k === 'stomper' || o.k === 'geyser' ? o.y - 1 : q.y - 1.9, high = o.k === 'stomper' ? o.y + 3 : o.k === 'geyser' ? o.y + 2.2 : o.k === 'honey' ? o.y + 0.6 : o.k === 'fan' ? o.y + 1.6 : o.k === 'bumper' ? o.y + 2.2 : q.y + (big ? 6 : 0.75);
  if (o.k !== 'honey' && o.k !== 'fan' && o.k !== 'bumper' && o.k !== 'stomper' && o.k !== 'geyser' && big ? foot > q.y + 1 : foot < low || foot > high) return null;          /* jump it and it goes under you */
  /* which way you are sent: the way it was going, or straight away from it */
  let kx = q.dx, kz = q.dz; if (!kx && !kz) { kx = d > 0.05 ? dx / d : 1; kz = d > 0.05 ? dz / d : 0; }
  return { dx: kx, dz: kz };
}
/* sticky ground: you wade */
function wade(H, p, big) {
  if (!H.obs) return false;
  for (const o of H.obs) if (o.k === 'honey' && Math.abs(p.pos[1] - o.y) < 1.2 && Math.hypot(p.pos[0] - o.x, p.pos[2] - o.z) < 2.7 + (big ? 1 : 0)) {
    const s = Math.hypot(p.vel[0], p.vel[2]); if (s > 4.5) { p.vel[0] *= 4.5 / s; p.vel[2] *= 4.5 / s; } if (p.vel[1] > 6) p.vel[1] = 6; return true; }
  return false;
}
/* what a computer chimp does about whatever is just ahead: hop it, or give it a wide berth */
function dodge(H, p, yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  for (const o of H.obs || []) {
    const dx = o.x - p.pos[0], dz = o.z - p.pos[2], d = Math.hypot(dx, dz), room = ROOM[o.k];
    if (o.k === 'fan' || d > room + 2.5) continue;
    const q = part(H.L, o, H.t), near = Math.hypot(q.x - p.pos[0], q.z - p.pos[2]);
    if (o.k === 'hammer' || o.k === 'log' || o.k === 'cannon') { if (near < 4.2 && q.on) return { yaw, jump: true }; continue; }
    if ((dx * fx + dz * fz) / (d || 1) < 0.5 || d > (o.k === 'glove' ? 6 : 4.5)) continue;
    if ((o.k === 'stomper' || o.k === 'geyser') && !q.warn && !q.on) continue;
    return { yaw: yaw + (dx * fz - dz * fx > 0 ? 0.95 : -0.95), jump: false };
  }
  return null;
}
const API = { KINDS, ROOM, setFor, place, part, touches, wade, dodge };
if (typeof module !== 'undefined') module.exports = API; else root.Obstacles = API;
})(typeof window !== 'undefined' ? window : globalThis);
