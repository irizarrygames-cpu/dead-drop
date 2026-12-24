'use strict';
/* things that make a map lively: jump pads, ziplines, vines, chimp-sized tunnels, bridges that give way, and the
   weather or traffic each world throws at you. Laid out from the match's seed, so every screen builds the same place.
   No DOM: tools/features-test.js runs this in Node. */
(function (root) {
const A = typeof module !== 'undefined' ? require('./core.js') : root.Arena;
const TAU = Math.PI * 2, BRIDGE = { hold: 1.4, gone: 14 };
/* what happens in each world now and then */
const EVENTS = { jungle: ['rain', 'COCONUTS ARE FALLING!'], volcano: ['rain', 'THE VOLCANO IS ERUPTING!'], space: ['rain', 'METEOR SHOWER!'], candy: ['rain', 'GUMBALL STORM!'], canyon: ['rain', 'ROCKSLIDE!'],
  snow: ['roll', 'AVALANCHE!'], city: ['roll', 'TRAFFIC!'], desert: ['roll', 'TUMBLEWEEDS!'], haunted: ['fog', 'A GHOSTLY FOG ROLLS IN'], beach: ['fog', 'SEA MIST!'] };
const EVERY = 40, FIRST = 30;

function build(H) {
  const L = H.L, R = A.rng(H.seed * 97 + 29), home = { x: H.home[0], z: H.home[2] }, taken = [];
  /* open ground between `near` and `far` from the pile, clear of everything already there */
  const spot = (near, far, room) => {
    for (let i = 0; i < 300; i++) {
      const a = R() * TAU, d = near + R() * (far - near), x = Math.cos(a) * d, z = Math.sin(a) * d, y = A.height(L, x, z);
      if ((L.lava !== null && y < L.lava + 0.4) || (L.water !== null && y < L.water) || Math.hypot(x - home.x, z - home.z) < 10 + room || taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + room)) continue;
      if (L.boxes.some(b => x > b.x0 - room && x < b.x1 + room && z > b.z0 - room && z < b.z1 + room) || L.cyls.some(c => Math.hypot(x - c.x, z - c.z) < c.r + room)) continue;
      taken.push({ x, z, r: room }); return { x, y, z };
    }
    return null;
  };
  L.pads = []; L.zips = []; L.vines = []; H.tunnels = []; H.bridges = [];
  for (let i = 0; i < 5; i++) { const s = spot(18, 60, 3); if (s) L.pads.push(s); }
  for (let i = 0; i < 2; i++) {
    const a = spot(22, 55, 4); if (!a) continue;
    const dir = R() * TAU, x = a.x + Math.cos(dir) * 26, z = a.z + Math.sin(dir) * 26;
    if (Math.abs(x) > A.HALF - 8 || Math.abs(z) > A.HALF - 8) continue;
    L.zips.push({ a: [a.x, a.y + 2.2, a.z], b: [x, A.height(L, x, z) + 2.2, z] });
  }
  for (let i = 0; i < 5; i++) { const s = spot(20, 62, 3); if (s) L.vines.push({ x: s.x, y: s.y + 4.2, z: s.z }); }
  /* a tunnel: two low walls and a lid. A chimp fits, the gorilla does not */
  for (let i = 0; i < 2; i++) {
    const s = spot(20, 46, 9); if (!s) continue;
    const along = R() < 0.5, w = along ? 6 : 2.1, d = along ? 2.1 : 6, y0 = s.y - 2, top = s.y + 2.5;
    const wall = (x, z, hw, hd) => L.boxes.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y0, y1: top, kind: 'tower' });
    if (along) { wall(s.x, s.z - d, w, 0.4); wall(s.x, s.z + d, w, 0.4); } else { wall(s.x - w, s.z, 0.4, d); wall(s.x + w, s.z, 0.4, d); }
    L.boxes.push({ x0: s.x - w - 0.4, x1: s.x + w + 0.4, z0: s.z - d - 0.4, z1: s.z + d + 0.4, y0: top, y1: top + 0.7, kind: 'tower' });
    H.tunnels.push({ x: s.x, y: s.y, z: s.z, along });
  }
  /* a plank walk up in the air, with a step at each end: quick, until it gives way */
  for (let i = 0; i < 2; i++) {
    const s = spot(16, 44, 12); if (!s) continue;
    const along = R() < 0.5, y = s.y + 3.4, planks = [];
    for (let k = -3; k <= 3; k++) planks.push({ x: s.x + (along ? k * 2.6 : 0), z: s.z + (along ? 0 : k * 2.6), y, t: 0, gone: 0 });
    for (const end of [-1, 1]) for (const [step, h] of [[4.4, 1.3], [5.4, 0]]) { if (!h) continue; const x = s.x + (along ? end * 2.6 * step : 0), z = s.z + (along ? 0 : end * 2.6 * step); L.boxes.push({ x0: x - 1.3, x1: x + 1.3, z0: z - 1.3, z1: z + 1.3, y0: s.y - 2, y1: s.y + h + 0.4, kind: 'wafer' }); }
    H.bridges.push({ planks });
  }
  boards(H);
  H.event = { kind: EVENTS[L.theme][0], say: EVENTS[L.theme][1], next: FIRST, t: 0, drops: [] };
}
/* the planks that are still there are solid */
function boards(H) {
  const L = H.L; L.boxes = L.boxes.filter(b => !b.plank);
  for (const br of H.bridges) for (const p of br.planks) if (!(p.gone > 0)) L.boxes.push({ x0: p.x - 1.25, x1: p.x + 1.25, z0: p.z - 1.25, z1: p.z + 1.25, y0: p.y - 0.4, y1: p.y, kind: 'wafer', plank: true });
}

function stepBridges(H, dt) {
  let changed = false;
  for (const br of H.bridges) for (const p of br.planks) {
    if (p.gone > 0) { p.gone -= dt; if (p.gone <= 0) { p.gone = 0; p.t = 0; changed = true; } continue; }
    const on = H.chimps.some(c => c.state === 'alive' && Math.abs(c.G.p.pos[0] - p.x) < 1.3 && Math.abs(c.G.p.pos[2] - p.z) < 1.3 && Math.abs(c.G.p.pos[1] - p.y) < 0.3);
    if (on) p.t += dt; else if (p.t > 0 && p.t < BRIDGE.hold * 0.6) p.t = Math.max(0, p.t - dt); else if (p.t > 0) p.t += dt;          /* cracked past saving */
    if (p.t >= BRIDGE.hold) { p.gone = BRIDGE.gone; changed = true; H.events.push({ k: 'plank', pos: [p.x, p.y, p.z] }); }
  }
  if (changed) boards(H);
}

/* the world's own trouble: hit(chimp, dirx, dirz) knocks one flying, stun() stops a gorilla */
function stepEvent(H, dt, hit, stun) {
  const e = H.event; if (!e) return;
  e.next -= dt; e.t = Math.max(0, e.t - dt);
  if (e.next <= 0) {
    e.next = EVERY; e.t = e.kind === 'fog' ? 14 : 9; e.drops = []; H.events.push({ k: 'weather', say: e.say });
    if (e.kind === 'rain') for (let i = 0; i < 16; i++) { const a = H.rand() * TAU, d = 6 + H.rand() * 46; e.drops.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, at: 1.6 + i * 0.4, done: false }); }
    if (e.kind === 'roll') { const dir = H.rand() * TAU; e.dir = [Math.cos(dir), Math.sin(dir)]; for (let i = 0; i < 6; i++) e.drops.push({ off: (i - 2.5) * 13 + (H.rand() - 0.5) * 5, at: 1.4 + H.rand() * 2.5, run: -62, done: false }); }
  }
  if (e.t <= 0) { e.drops.length = 0; return; }
  if (e.kind === 'rain') for (const d of e.drops) {
    if (d.done) continue; d.at -= dt; if (d.at > 0) continue;
    d.done = true; const y = A.height(H.L, d.x, d.z); H.events.push({ k: 'impact', pos: [d.x, y, d.z] });
    for (const c of H.chimps) { const p = c.G.p.pos, q = Math.hypot(p[0] - d.x, p[2] - d.z); if (c.state === 'alive' && q < 3.4 && p[1] - y < 4) hit(c, (p[0] - d.x) / (q || 1), (p[2] - d.z) / (q || 1)); }
    for (const g of H.gorillas) if (Math.hypot(g.pos[0] - d.x, g.pos[2] - d.z) < 3.4) stun(g, 0.9);
  }
  if (e.kind === 'roll') for (const d of e.drops) {
    if (d.at > 0) { d.at -= dt; continue; }
    d.run += dt * 24; if (d.run > 62) { d.done = true; continue; }
    const x = e.dir[0] * d.run - e.dir[1] * d.off, z = e.dir[1] * d.run + e.dir[0] * d.off; d.x = x; d.z = z;
    const y = A.height(H.L, x, z);
    for (const c of H.chimps) { const p = c.G.p.pos; if (c.state === 'alive' && !(c.rolled > H.t) && Math.hypot(p[0] - x, p[2] - z) < 2.3 && p[1] - y < 2.2) { c.rolled = H.t + 2; hit(c, e.dir[0], e.dir[1]); } }          /* jump it and it passes under you */
    for (const g of H.gorillas) if (!(d.got || []).includes(g) && Math.hypot(g.pos[0] - x, g.pos[2] - z) < 3) { (d.got = d.got || []).push(g); stun(g, 0.6); }
  }
}
/* a level somebody built: flat ground with only what they put on it. items: [kind, x, z] */
const KINDS = ['wallx', 'wallz', 'tower', 'block', 'tree', 'barrel', 'bush', 'boulder', 'log', 'pad', 'vine', 'zip'];
const tidy = b => ({ theme: b && A.MAPS.includes(b.theme) ? b.theme : 'jungle', items: (b && Array.isArray(b.items) ? b.items : []).filter(q => Array.isArray(q) && KINDS.includes(q[0]) && isFinite(q[1]) && isFinite(q[2])).slice(0, 250).map(q => [q[0], Math.max(-85, Math.min(85, Math.round(q[1]))), Math.max(-85, Math.min(85, Math.round(q[2])))]) });
function custom(H, data) {
  const L = H.L, b = tidy(data), gy = (x, z) => (L.mountain ? A.height(L, x, z) : 0); if (!L.mountain) L.hills.fill(0);          /* on the mountain your things stand on its slopes */
 L.boxes.length = L.cyls.length = L.discs.length = 0; L.lava = L.water = null; L.sights = [];
  L.pads = []; L.zips = []; L.vines = []; H.tunnels = []; H.bridges = []; H.hides = []; H.props = []; H.event = null;
  const box = (x, z, w, d, h, kind) => L.boxes.push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d, y0: gy(x, z) - 3, y1: gy(x, z) + h, kind });
  let end = null;
  for (const [k, x, z] of b.items) {
    if (Math.hypot(x, z) < 7 || Math.hypot(x - H.home[0], z - H.home[2]) < 8) continue;          /* the pile and the hideout stay clear */
    if (k === 'wallx') box(x, z, 4, 0.7, 4, 'tower'); else if (k === 'wallz') box(x, z, 0.7, 4, 4, 'tower'); else if (k === 'tower') box(x, z, 2, 2, 11, 'tower'); else if (k === 'block') box(x, z, 3.5, 3.5, 1.8, 'sand');
    else if (k === 'tree') { L.cyls.push({ x, z, r: 0.8, y0: gy(x, z) - 2, y1: gy(x, z) + 9 }); L.discs.push({ x, z, r: 3.2, y: gy(x, z) + 9.6, depth: 2.2 }); }
    else if (k === 'barrel' || k === 'bush') H.hides.push({ x, y: gy(x, z), z, kind: k });
    else if (k === 'boulder' || k === 'log') H.props.push({ x, y: gy(x, z), z, kind: k, away: 0 });
    else if (k === 'pad') L.pads.push({ x, y: gy(x, z), z });
    else if (k === 'vine') L.vines.push({ x, y: gy(x, z) + 4.2, z });
    else if (k === 'zip') { if (end) { L.zips.push({ a: [end[0], gy(end[0], end[1]) + 2.2, end[1]], b: [x, gy(x, z) + 2.2, z] }); end = null; } else end = [x, z]; }
  }
  H.home[1] = gy(H.home[0], H.home[2]); H.pile[1] = gy(0, 0); H.gorilla.pos[1] = gy(H.gorilla.pos[0], H.gorilla.pos[2]); for (const c of H.chimps) { c.spawn[1] = gy(c.spawn[0], c.spawn[2]); c.G.p.pos[1] = gy(c.G.p.pos[0], c.G.p.pos[2]); }
}
/* is the air too thick to see far? */
const foggy = H => !!(H.event && H.event.kind === 'fog' && H.event.t > 0);
const API = { KINDS, tidy, custom, EVENTS, BRIDGE, build, boards, stepBridges, stepEvent, foggy };
if (typeof module !== 'undefined') module.exports = API; else root.Features = API;
})(typeof window !== 'undefined' ? window : globalThis);
