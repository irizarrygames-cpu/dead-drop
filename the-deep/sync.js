'use strict';
/* The Deep with friends: what gets told to whom. No networking and no drawing here, so two worlds can be tested
   against each other in Node.
   The rules: each player moves only their own body. A thing belongs to whoever touched it last, and that screen works
   out how it falls and tells the others. The host looks after things nobody has touched, and the shark. */
(function (root) {
const Items = typeof module !== 'undefined' && module.exports ? require('./items.js') : root.DeepItems;
const num = (v, lo, hi) => (Number.isFinite(v) ? (v < lo ? lo : v > hi ? hi : v) : 0);
const pos = (o, m) => { o.x = num(m.x, -9000, 9000); o.y = num(m.y, -60, 1200); o.z = num(m.z, -9000, 9000); };
const vel = (o, m) => { o.vx = num(m.vx, -30, 30); o.vy = num(m.vy, -30, 30); o.vz = num(m.vz, -30, 30); };
const STATES = ['walk', 'air', 'climb', 'rope', 'swim', 'down', 'carried', 'dead'];

function create(me, host, G, I) {
  const S = { me, host, G, I, out: [], players: new Map(), was: new Map(), seat: host ? 0 : -1, seats: new Map(), ropes: G.ropes.length, pitons: I.pitons.length, t: 0, posAt: 0, movedAt: 0, carriedBy: null, synced: host };
  I.list.forEach((it, i) => { if (it.id === undefined) it.id = String(i); it.ver = it.ver || 0; it.by = it.by || null; });
  I.sim = it => (it.by ? it.by === me : S.host);
  I.claim = it => { if (it.id === undefined) return; it.by = me; it.ver++; send(S, { t: 'i', it: wire(S, it) }); };
  for (const it of I.list) S.was.set(it.id, sig(it));
  return S;
}
const sig = it => it.where + '|' + (it.lit ? 1 : 0) + '|' + (it.open > 0 ? 1 : 0) + '|' + (it.held ? 1 : 0);
const find = (I, id) => I.list.find(i => i.id === id);
const send = (S, msg, to) => S.out.push({ msg, to });
/* one thing, as it goes down the wire */
const wire = (S, it) => ({ id: it.id, type: it.type, w: it.where === 'world' ? 'world' : it.where === 'used' ? 'used' : 'other', held: it.where === 'hand' || (it.where === 'other' && !!it.held), by: it.by, ver: it.ver, x: it.x, y: it.y, z: it.z, vx: it.vx, vy: it.vy, vz: it.vz, yaw: it.yaw, lit: !!it.lit, burn: it.burn, open: it.open > 0 });

/* take what someone else says about a thing, unless ours is newer */
function accept(S, m, from) {
  const { I } = S; if (!m || typeof m.id !== 'string' || m.id.length > 12 || !Object.prototype.hasOwnProperty.call(Items.TYPES, m.type)) return;
  let it = find(I, m.id);
  if (!it) { if (I.list.length > 700) return; it = Items.make(m.type, 0, 0, 0); it.id = m.id; it.ver = -1; it.by = null; if (m.type === 'chest') { it.loot = []; it.open = 0; } I.list.push(it); }
  const ver = num(m.ver, 0, 1e6), by = typeof m.by === 'string' ? m.by.slice(0, 16) : null;
  /* two people grabbing at once: the newer version wins, and on a tie the smaller name */
  if (ver < it.ver || (ver === it.ver && it.by && by && by > it.by)) return;
  if (it.type === 'chest') {
    if (m.open && !(it.open > 0)) openQuietly(S, it);
    it.ver = ver; it.by = by; S.was.set(it.id, sig(it)); return;
  }
  const mine = I.hand === it || I.pack.includes(it);
  if (mine && by !== S.me) { if (I.hand === it) I.hand = null; const i = I.pack.indexOf(it); if (i >= 0) I.pack[i] = null; }
  it.ver = ver; it.by = by; it.lit = !!m.lit; it.burn = num(m.burn, 0, 99); it.yaw = num(m.yaw, -1e4, 1e4); it.rest = 0;
  it.where = m.w === 'world' ? 'world' : m.w === 'used' ? 'used' : 'other'; it.held = !!m.held;
  pos(it, m); vel(it, m);
  S.was.set(it.id, sig(it));
}
/* someone else opened a chest: swing the lid, and make the same loot with the same names */
function openQuietly(S, c) {
  c.open = 0.001;
  (c.loot || []).forEach((type, i) => {
    const id = c.id + '.' + i; if (find(S.I, id)) return;
    const a = (i - (c.loot.length - 1) / 2) * 0.6, it = Items.make(type, c.x, c.y + 0.55, c.z); it.id = id; it.ver = 0; it.by = null; it.vx = Math.sin(a) * 1.7; it.vz = Math.cos(a) * 1.7; it.vy = 4.2;
    S.I.list.push(it); S.was.set(id, sig(it));
  });
  S.I.events.push({ e: 'open', x: c.x, y: c.y, z: c.z });
}

/* after the rules have run: see what changed here and tell the others. info is what your body is doing */
function tick(S, info, dt) {
  const { G, I } = S; S.t += dt;
  /* chest loot made here gets its shared names */
  for (const c of I.list) if (c.type === 'chest' && c.open > 0 && !c.named) {
    c.named = true; let i = 0;
    for (const it of I.list) if (it.id === undefined) { it.id = c.id + '.' + i++; it.ver = 1; it.by = S.me; }
  }
  for (const it of I.list) {
    if (it.id === undefined) continue;
    const now = sig(it), before = S.was.get(it.id);
    if (now === before) continue;
    S.was.set(it.id, now);
    if (it.where === 'other') continue;
    it.by = S.me; it.ver++; send(S, { t: 'i', it: wire(S, it) });
  }
  /* new ropes and pitons */
  while (S.ropes < G.ropes.length) send(S, { t: 'rope', r: G.ropes[S.ropes++] });
  while (S.pitons < I.pitons.length) send(S, { t: 'pit', q: I.pitons[S.pitons++] });
  S.ropes = G.ropes.length; S.pitons = I.pitons.length;
  if (S.t - S.posAt >= 0.066) { S.posAt = S.t; send(S, Object.assign({ t: 'p', seat: S.seat }, info)); }
  if (S.t - S.movedAt >= 0.09) {
    S.movedAt = S.t;
    const moving = I.list.filter(it => it.where === 'world' && it.type !== 'chest' && I.sim(it) && Math.hypot(it.vx, it.vy, it.vz) > 0.25).slice(0, 24);
    if (moving.length) send(S, { t: 'm', list: moving.map(it => [it.id, +it.x.toFixed(2), +it.y.toFixed(2), +it.z.toFixed(2), +it.vx.toFixed(1), +it.vy.toFixed(1), +it.vz.toFixed(1), +it.yaw.toFixed(1), it.ver]) });
    if (S.host && S.players.size) { const s = G.shark; send(S, { t: 'shark', s: [s.x, s.y, s.z, s.heading].map(v => +v.toFixed(2)), mode: s.mode }); }
    const g = S.guide; if (S.host && S.players.size && g) send(S, { t: 'guide', s: [g.x, g.y, g.z, g.face, g.stride, g.speed, g.vy].map(v => +v.toFixed(2)), k: g.kind, w: g.wait ? 1 : 0 });
  }
  const out = S.out; S.out = []; return out;
}

const person = id => ({ id, seat: 1, x: 0, y: -50, z: 0, tx: 0, ty: -50, tz: 0, face: 0, state: 'walk', fresh: true, seen: 0, stride: 0, f: 0, s: 0, vy: 0, pitch: 0, crouch: false, slide: 0, downT: 0, charge: 0, eating: 0, rope: null });
/* a message from another player */
function receive(S, m, from) {
  if (!m || typeof m.t !== 'string' || typeof from !== 'string') return;
  const { G, I } = S;
  if (m.t === 'p') {
    let p = S.players.get(from); if (!p) { if (S.players.size >= 3) return; p = person(from); S.players.set(from, p); }
    p.seat = num(m.seat, 0, 3) | 0; p.tx = num(m.x, -9000, 9000); p.ty = num(m.y, -60, 1200); p.tz = num(m.z, -9000, 9000); p.face = num(m.face, -1e4, 1e4);
    p.state = STATES.includes(m.state) ? m.state : 'walk'; p.stride = num(m.stride, -1e6, 1e6); p.f = num(m.f, -12, 12); p.s = num(m.s, -12, 12); p.vy = num(m.vy, -30, 30); p.pitch = num(m.pitch, -2, 2);
    p.hurt = !!m.hurt; p.em = num(m.em, 0, 9) | 0; p.pound = !!m.pd; p.mantle = m.mt === undefined ? undefined : num(m.mt, 0, 1); p.hn = num(m.hn, 0, 1e6) | 0; p.emT = num(m.et, 0, 20); p.act = typeof m.a === 'string' ? m.a.slice(0, 8) : ''; p.actT = num(m.at, 0, 9); p.lamps = num(m.l, 0, 3) | 0; p.name = typeof m.n === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(m.n) ? m.n : ''; p.hold = !!m.hold; p.crouch = !!m.crouch; p.slide = num(m.slide, 0, 1); p.downT = num(m.downT, 0, 3); p.charge = num(m.charge, 0, 1); p.eating = num(m.eating, 0, 2);
    p.who = typeof m.who === 'string' ? m.who.slice(0, 16) : null; p.rope = Array.isArray(m.rope) ? m.rope.map(v => num(v, -60, 1200)) : null; p.seen = S.t;
    if (p.fresh) { p.fresh = false; p.x = p.tx; p.y = p.ty; p.z = p.tz; }
  } else if (m.t === 'i') accept(S, m.it, from);
  else if (m.t === 'm' && Array.isArray(m.list)) {
    for (const a of m.list.slice(0, 24)) { const it = find(I, a[0]); if (!it || it.where !== 'world' || I.sim(it) || a[8] < it.ver) continue; pos(it, { x: a[1], y: a[2], z: a[3] }); vel(it, { vx: a[4], vy: a[5], vz: a[6] }); it.yaw = num(a[7], -1e4, 1e4); it.rest = 0; }
  } else if (m.t === 'rope' && m.r && G.ropes.filter(q => q.hx !== undefined).length < 64) {
    const r = m.r, o = { x: num(r.x, -9000, 9000), y: num(r.y, -60, 1200), z: num(r.z, -9000, 9000), len: num(r.len, 1, 18), hx: num(r.hx, -9000, 9000), hy: num(r.hy, -60, 1200), hz: num(r.hz, -9000, 9000) };
    G.ropes.push(o); S.ropes = G.ropes.length;
  } else if (m.t === 'pit' && m.q && I.pitons.length < 40) { const q = m.q; I.pitons.push({ x: num(q.x, -9000, 9000), y: num(q.y, -60, 1200), z: num(q.z, -9000, 9000), nx: num(q.nx, -1, 1), ny: num(q.ny, -1, 1), nz: num(q.nz, -1, 1) }); S.pitons = I.pitons.length; }
  else if (m.t === 'shark' && !S.host && Array.isArray(m.s)) { S.shark = { x: num(m.s[0], -9000, 9000), y: num(m.s[1], -60, 1200), z: num(m.s[2], -9000, 9000), heading: num(m.s[3], -1e4, 1e4), mode: ['circle', 'hunt', 'leave'].includes(m.mode) ? m.mode : 'circle' }; }
  /* a friend has bandaged you */
  else if (m.t === 'mend') { if (S.players.has(from)) G.mend = true; }
  else if (m.t === 'guide' && !S.host && Array.isArray(m.s)) S.lead = { x: num(m.s[0], -9000, 9000), y: num(m.s[1], -60, 1200), z: num(m.s[2], -9000, 9000), face: num(m.s[3], -1e4, 1e4), stride: num(m.s[4], -1e7, 1e7), speed: num(m.s[5], 0, 12), vy: num(m.s[6], -30, 30), kind: num(m.k, 0, 4) | 0, wait: !!m.w };
  else if (m.t === 'chomp' && !S.host) G.bitten = { x: num(m.x, -9000, 9000), z: num(m.z, -9000, 9000) };
  /* being picked up and thrown about by a friend */
  else if (m.t === 'carry') { if (!S.carriedBy && !(I.hand && I.hand.type === 'friend') && G.state !== 'carried' && G.state !== 'dead') { S.carriedBy = from; G.state = 'carried'; G.v.x = G.v.y = G.v.z = 0; } else send(S, { t: 'escape' }, from); }
  else if (m.t === 'toss' && S.carriedBy === from) { S.carriedBy = null; G.state = 'air'; const p = S.players.get(from); if (p) { G.p.x = num(m.x, -9000, 9000); G.p.y = num(m.y, -60, 1200); G.p.z = num(m.z, -9000, 9000); } G.v.x = num(m.vx, -20, 20); G.v.y = num(m.vy, -12, 16); G.v.z = num(m.vz, -20, 20); G.noGrab = 0.4; }
  else if (m.t === 'escape' && I.hand && I.hand.type === 'friend' && I.hand.who === from) I.hand = null;
  /* the whole cave as it stands, for someone who has just arrived */
  else if (m.t === 'world' && !S.host) {
    S.seat = num(m.seat, 1, 3) | 0; S.synced = true;
    if (m.at && [m.at.x, m.at.y, m.at.z].every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 9000)) G.camp = { x: m.at.x, y: m.at.y, z: m.at.z };
    if (G.camp) { G.p.x = G.camp.x; G.p.y = G.camp.y; G.p.z = G.camp.z + S.seat * 1.3; if (typeof Deep !== 'undefined' && Deep.way && Deep.standAt(G.p.x, G.camp.y, G.p.z) === null) G.p.z = G.camp.z; }          /* (not over an edge) */ else { G.p.z = 3 - S.seat * 1.5; G.p.x = -9; G.p.y = 2.2; } G.state = 'air';          /* each arrives on their own patch */
    for (const c of I.list) if (c.type === 'chest' && Array.isArray(m.open) && m.open.includes(c.id)) { c.open = 1; c.named = true; S.was.set(c.id, sig(c)); }
    for (const it of Array.isArray(m.items) ? m.items.slice(0, 200) : []) accept(S, it, from);
    for (const r of Array.isArray(m.ropes) ? m.ropes.slice(0, 40) : []) receive(S, { t: 'rope', r }, from);
    for (const q of Array.isArray(m.pitons) ? m.pitons.slice(0, 40) : []) receive(S, { t: 'pit', q }, from);
  }
}
/* the host welcomes someone: a free seat, and everything that has changed */
function welcome(S, id) {
  let seat = S.seats.get(id);
  if (!seat) { const used = new Set(S.seats.values()); for (seat = 1; used.has(seat) && seat < 3; seat++); S.seats.set(id, seat); }
  send(S, { t: 'world', tm: Math.round(S.climb || 0), at: S.cave && S.G.camp ? { x: S.G.camp.x, y: S.G.camp.y, z: S.G.camp.z } : null, solo: !!S.noGuide, cave: S.cave || null, seat, open: S.I.list.filter(i => i.type === 'chest' && i.open > 0).map(i => i.id), items: S.I.list.filter(i => i.type !== 'chest' && i.id !== undefined).map(i => wire(S, i)), ropes: S.G.ropes.filter(r => r.hx !== undefined), pitons: S.I.pitons }, id);
}
/* someone has gone: what they held drops where they were */
function left(S, id) {
  const p = S.players.get(id); S.players.delete(id); S.seats.delete(id);
  for (const it of S.I.list) if (it.by === id) { it.by = null; if (it.where === 'other') { it.where = 'world'; if (p) { it.x = p.x; it.y = p.y + 1; it.z = p.z; } it.vx = it.vy = it.vz = 0; it.rest = 0; S.was.set(it.id, sig(it)); } }
  if (S.I.hand && S.I.hand.type === 'friend' && S.I.hand.who === id) S.I.hand = null;
  if (S.carriedBy === id) { S.carriedBy = null; S.G.state = 'air'; }
}

const Sync = { create, tick, receive, welcome, left };
if (typeof module !== 'undefined' && module.exports) module.exports = Sync; else root.DeepSync = Sync;
})(this);
