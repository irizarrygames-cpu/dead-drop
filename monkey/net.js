/* DON'T WAKE THE MOUNTAIN, friends: who is who, and keeping every screen telling the same story. No DOM, the test runs it in Node.
   Each screen moves only its own monkey. The host hands out seats, settles who grabbed what first and passes news along.
   link: { me, host, send(obj, to, not), members() }. hooks: begin(seat) makes this screen's game and returns it, event(e) shows a friend's news. */
(function (root) {
'use strict';
const Core = typeof module !== 'undefined' ? require('./core.js') : root.Core;
const { LOOT, M } = Core;
const SEATS = ['Yellow', 'Red', 'Blue', 'Green'];
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d || 0);
const vec = v => (Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && isFinite(n) && Math.abs(n) < 500) ? v.slice() : null);
const seatOk = s => Number.isInteger(s) && s >= 0 && s < 4;
const bagOf = b => (Array.isArray(b) ? b.filter(id => Object.prototype.hasOwnProperty.call(LOOT, id)).slice(0, M.bagMax) : []);
const uidOk = u => typeof u === 'string' && u.length < 20;
const SHARED = { take: 1, drop: 1, chip: 1, shroom: 1, pillow: 1, piton: 1, campfire: 1, bank: 1, won: 1, died: 1, pack: 1, packdrop: 1, revive: 1, pebble: 1, snip: 1, revived: 1, wipe: 1 };
/* where each seat starts, close enough that the rope is slack */
const startAt = (spawn, seat) => [spawn[0] + [0, -1.7, 1.7, -3.2][seat], spawn[1], spawn[2] + [0, 0.4, 0.4, 1][seat]];

function createSession(link, hooks) {
  const S = { G: null, seat: 0, run: 0, seats: [], running: false, clock: 0, sendT: 0, worldT: 0 };
  const seatOfId = id => { const s = S.seats.find(q => q.id === id); return s ? s.seat : -1; };
  const idOfSeat = n => { const s = S.seats.find(q => q.seat === n); return s ? s.id : null; };
  const peer = n => S.G && S.G.peers.find(q => q.seat === n);
  const addPeer = n => {
    if (n === S.seat || peer(n)) return peer(n);
    const at = startAt(S.G.L.spawn, n), q = { seat: n, pos: at.slice(), goal: at.slice(), vel: [0, 0, 0], face: 0, grounded: true, braced: false, ghost: false, cut: false, away: false, reel: M.linkMax, weight: 0, carry: null, a: 'idle', k: 0, bag: [], hp: 100, age: 0, heard: false, stride: 0 };
    S.G.peers.push(q); return q;
  };
  const pkt = (t, more) => Object.assign({ t, run: S.run }, more);

  function setUp(seat) {
    S.seat = seat; const G = S.G = hooks.begin(seat); S.running = true; S.sendT = S.worldT = 0;
    G.seat = seat; G.drops = Math.floor(Math.random() * 1e6);
    const at = startAt(G.L.spawn, seat); G.p.pos = at.slice(); G.p.safe = at.slice(); G.p.prev = null;
    for (const s of S.seats) addPeer(s.seat);
  }
  /* the host: give a seat to everyone who has none, and tell them all to begin */
  function seatEveryone() {
    const here = link.members().map(m => m.id);
    S.seats = S.seats.filter(s => here.includes(s.id));
    for (const id of here) if (seatOfId(id) < 0) { let n = 0; while (S.seats.some(s => s.seat === n)) n++; if (n < 4) S.seats.push({ id, seat: n }); }
  }
  S.start = () => {
    if (!link.host) return;
    S.run = 1 + Math.floor(Math.random() * 1e9); S.seats = [{ id: link.me, seat: 0 }]; seatEveryone();
    for (const s of S.seats) if (s.id !== link.me) link.send(pkt('start', { seats: S.seats }), s.id);
    setUp(0);
  };
  /* someone arrives while the climb is already going */
  S.joined = id => {
    if (!link.host || !S.running) return;
    seatEveryone(); const n = seatOfId(id); if (n < 0) return;
    addPeer(n); link.send(pkt('start', { seats: S.seats }), id); link.send(world(), id);
    for (const s of S.seats) if (s.id !== link.me && s.id !== id) link.send(pkt('seats', { seats: S.seats }), s.id);
  };
  function removeSeat(n) {
    const G = S.G, q = peer(n);
    if (q) G.peers.splice(G.peers.indexOf(q), 1);
    /* their backpack goes with them; anything they were carrying is put down where they stood */
    for (const k of G.packs.slice()) { if (k.owner === n) { G.packs.splice(G.packs.indexOf(k), 1); if (G.p.carry === n) G.p.carry = null; } else if (k.by === n) { k.by = null; if (q) k.pos = q.pos.slice(); } }
  }
  S.left = id => {
    const n = seatOfId(id); if (n < 0) return;
    S.seats = S.seats.filter(s => s.id !== id);
    if (S.running) removeSeat(n);
    if (link.host && S.running) for (const s of S.seats) if (s.id !== link.me) link.send(pkt('seats', { seats: S.seats }), s.id);
  };
  S.stop = () => { S.running = false; S.seats = []; S.run = 0; if (S.G) { S.G.peers.length = 0; S.G.packs.length = 0; S.G.p.carry = null; S.G.p.ghost && Core.revive(S.G, S.G.p.checkpoint); } };

  /* ---------- what the host remembers, sent now and then so a lost message never lasts ---------- */
  function world() {
    const G = S.G, L = G.L;
    return pkt('world', {
      taken: L.loot.filter(l => l.state !== 'here').map(l => l.uid).slice(-200), extra: L.loot.filter(l => l.state === 'here' && !/^L/.test(l.uid)).slice(-40).map(l => [l.uid, l.id, l.pos]),
      lit: L.fires.map((f, i) => (f.lit ? i : -1)).filter(i => i >= 0), cr: L.crystals.map(c => c.hp), banked: G.banked, won: G.won, best: G.best || 0,
      ledges: L.boxes.filter(b => b.kind === 'piton').map(b => [b.min, b.max]), packs: G.packs.map(k => ({ owner: k.owner, bag: k.bag, pos: k.pos, by: k.by }))
    });
  }
  const addLoot = (uid, id, pos) => { const L = S.G.L; if (!uidOk(uid) || !LOOT[id] || !pos || L.loot.some(l => l.uid === uid)) return; L.loot.push({ uid, id, pos, state: 'here' }); };
  const addPiton = (min, max) => { const G = S.G; if (!min || !max || G.L.boxes.some(b => b.kind === 'piton' && Math.hypot(b.min[0] - min[0], b.min[1] - min[1], b.min[2] - min[2]) < 0.05)) return; Core.addLedge(G, { min, max, mat: 'wood', hook: true, kind: 'piton' }); };
  function applyWorld(d) {
    const G = S.G, L = G.L;
    const taken = new Set(Array.isArray(d.taken) ? d.taken : []);
    for (const e of Array.isArray(d.extra) ? d.extra : []) if (Array.isArray(e)) addLoot(e[0], e[1], vec(e[2]));
    for (const l of L.loot) if (taken.has(l.uid)) l.state = 'taken';
    for (const i of Array.isArray(d.lit) ? d.lit : []) if (L.fires[i]) L.fires[i].lit = true;
    (Array.isArray(d.cr) ? d.cr : []).forEach((hp, i) => { const c = L.crystals[i]; if (!c || num(hp, c.hp) >= c.hp) return; c.hp = hp; if (hp <= 0) addLoot('C' + i, 'gem', c.pos.slice()); });
    G.banked = Math.max(G.banked, num(d.banked));
    if (d.won && !G.won) { G.won = true; G.best = num(d.best); hooks.event({ k: 'won' }); }
    for (const b of Array.isArray(d.ledges) ? d.ledges.slice(0, 8) : []) if (Array.isArray(b)) addPiton(vec(b[0]), vec(b[1]));
    for (const k of Array.isArray(d.packs) ? d.packs : []) {
      if (!k || !seatOk(k.owner) || !vec(k.pos) || G.packs.some(q => q.owner === k.owner)) continue;
      const ghost = k.owner === S.seat ? G.p.ghost : peer(k.owner) && peer(k.owner).ghost;
      if (ghost) G.packs.push({ owner: k.owner, bag: bagOf(k.bag), pos: vec(k.pos), by: seatOk(k.by) ? k.by : null });
    }
  }

  /* ---------- news ---------- */
  /* something a friend did, happening here too */
  function apply(e, from) {
    const G = S.G, L = G.L, p = G.p, pos = vec(e.pos), packOf = n => G.packs.find(k => k.owner === n);
    if (e.k === 'take') { const l = L.loot.find(l => l.uid === e.uid); if (l) l.state = 'taken'; }
    else if (e.k === 'drop') addLoot(e.uid, e.id, pos);
    else if (e.k === 'chip') { const c = L.crystals[e.i]; if (!c) return; c.hp = Math.min(c.hp, num(e.hp)); if (c.hp <= 0) addLoot('C' + e.i, 'gem', c.pos.slice()); }
    else if ((e.k === 'shroom' || e.k === 'pillow') && pos) { const list = e.k === 'shroom' ? G.mushrooms : G.pillows; list.push({ pos, squash: 0 }); if (list.length > 6) list.shift(); }
    else if (e.k === 'piton') addPiton(vec(e.min), vec(e.max));
    else if (e.k === 'campfire') { const f = L.fires[e.i]; if (!f) return; f.lit = true; p.checkpoint = [f.pos[0] + 1.2, f.pos[1] + 0.02, f.pos[2]]; }
    else if (e.k === 'bank') { G.banked += Math.max(0, num(e.v)); }
    else if (e.k === 'won') { if (G.won) return; G.won = true; G.best = num(e.t, G.t); }
    else if (e.k === 'died' && pos && seatOk(e.owner)) { G.packs = G.packs.filter(k => k.owner !== e.owner); G.packs.push({ owner: e.owner, bag: bagOf(e.bag), pos, by: null }); if (p.carry === e.owner) p.carry = null; const q = peer(e.owner); if (q) q.ghost = true; }
    else if (e.k === 'pack') { const k = packOf(e.owner); if (k) k.by = from; }
    else if (e.k === 'packdrop' && pos) { const k = packOf(e.owner); if (k) { k.by = null; k.pos = pos; } }
    else if (e.k === 'revive' && pos) {
      if (e.owner === S.seat) { if (p.ghost) Core.revive(G, pos); }
      else { const k = packOf(e.owner); if (k) G.packs.splice(G.packs.indexOf(k), 1); const q = peer(e.owner); if (q) { q.ghost = false; q.pos = pos.slice(); q.goal = pos.slice(); q.vel = [0, 0, 0]; } }
    }
    else if (e.k === 'pebble' && pos && vec(e.vel)) { if (G.pebbles.length < 40) G.pebbles.push({ pos, vel: vec(e.vel), life: 2.5 }); }
    /* the last one standing fell: everyone starts again together */
    else if (e.k === 'wipe') { G.packs = G.packs.filter(k => k.owner === S.seat); p.carry = null; if (p.ghost) Core.revive(G, startAt(p.checkpoint, S.seat)); G.packs.length = 0; }
    hooks.event(Object.assign({}, e, { remote: true, seat: from }));
  }
  /* the host settles two monkeys grabbing the same thing */
  function refused(e, n) {
    const G = S.G;
    if (e.k === 'take') { const l = G.L.loot.find(l => l.uid === e.uid); return !!l && l.state !== 'here'; }
    if (e.k === 'pack') { const k = G.packs.find(k => k.owner === e.owner); return !!k && k.by !== null && k.by !== n; }
    return false;
  }
  S.local = e => {
    if (!S.running) return;
    const G = S.G;
    if (e.k === 'respawn' && G.peers.length && G.peers.every(q => q.ghost || q.away)) { G.packs.length = 0; G.p.carry = null; link.send(pkt('ev', { s: S.seat, e: { k: 'wipe' } })); return; }
    if (!SHARED[e.k]) return;
    link.send(pkt('ev', { s: S.seat, e: e.k === 'won' ? { k: 'won', t: G.best } : e }));
  };
  S.receive = (d, from) => {
    if (!d || typeof d.t !== 'string') return;
    if (d.t === 'start' || d.t === 'seats') {
      if (link.host || !Array.isArray(d.seats)) return;
      const seats = d.seats.filter(s => s && seatOk(s.seat) && typeof s.id === 'string').slice(0, 4), mine = seats.find(s => s.id === link.me);
      if (!mine) return;
      if (d.t === 'start') { if (S.running && S.run === d.run) return; S.run = d.run; S.seats = seats; setUp(mine.seat); }
      else if (S.running && d.run === S.run) { S.seats = seats; for (const q of S.G.peers.slice()) if (!seats.some(s => s.seat === q.seat)) removeSeat(q.seat); for (const s of seats) addPeer(s.seat); }
      return;
    }
    if (!S.running || d.run !== S.run) return;
    if (d.t === 'pos') {
      const n = link.host ? seatOfId(from) : d.s, pos = vec(d.p);
      if (!seatOk(n) || n === S.seat || !pos || !S.seats.some(s => s.seat === n)) return;      /* (not from someone who has just left) */
      const q = addPeer(n);
      if (!q.heard || Math.hypot(pos[0] - q.pos[0], pos[1] - q.pos[1], pos[2] - q.pos[2]) > 5) q.pos = pos.slice();
      q.heard = true; q.away = false; q.age = 0; q.goal = pos; q.vel = vec(d.v) || [0, 0, 0]; q.face = num(d.f); q.grounded = !!d.g; q.braced = !!d.b; q.ghost = !!d.gh; q.cut = !!d.c;
      q.reel = Math.max(M.linkMin, Math.min(M.linkMax, num(d.r, M.linkMax))); q.weight = Math.max(0, num(d.w)); q.carry = seatOk(d.cy) ? d.cy : null; q.a = typeof d.a === 'string' ? d.a.slice(0, 10) : 'idle'; q.k = num(d.k); q.bag = bagOf(d.bg); q.hp = num(d.hp, 100);
      /* a friend who is up and about has no backpack lying around */
      const G = S.G, k = !q.ghost && G.packs.find(k => k.owner === n); if (k && (q.lived = (q.lived || 0) + 1) > 20) { G.packs.splice(G.packs.indexOf(k), 1); if (G.p.carry === n) G.p.carry = null; } if (!k) q.lived = 0;
    } else if (d.t === 'ev') {
      const e = d.e, n = link.host ? seatOfId(from) : d.s;
      if (!e || !SHARED[e.k] || !seatOk(n) || n === S.seat) return;
      if (link.host) {
        if (refused(e, n)) { link.send(pkt('deny', { e }), from); return; }
        for (const s of S.seats) if (s.id !== link.me && s.id !== from) link.send(pkt('ev', { s: n, e }), s.id);
      }
      apply(e, n);
    } else if (d.t === 'deny' && !link.host && d.e) {
      const G = S.G, p = G.p;
      if (d.e.k === 'take') { const i = p.bag.lastIndexOf(d.e.id); if (i >= 0) p.bag.splice(i, 1); }
      else if (d.e.k === 'pack' && p.carry === d.e.owner) p.carry = null;
    } else if (d.t === 'world' && !link.host) applyWorld(d);
  };
  /* every frame: tell the others about me, and move their monkeys smoothly. me: { a, k } is the pose */
  S.update = (dt, me) => {
    if (!S.running) return;
    const G = S.G, p = G.p;
    for (const q of G.peers) {
      q.age += dt; q.away = q.age > 4;
      const lead = Math.min(q.age, 0.2), a = Math.min(1, dt * 14);
      for (let i = 0; i < 3; i++) q.pos[i] += (q.goal[i] + q.vel[i] * lead - q.pos[i]) * a;
      q.stride += Math.hypot(q.vel[0], q.vel[2]) * dt * 1.2;
    }
    S.sendT -= dt;
    if (S.sendT <= 0) {
      S.sendT = 1 / 15;
      const r = v => Math.round(v * 100) / 100;
      link.send(pkt('pos', { who: link.me, s: S.seat, p: p.pos.map(r), v: p.vel.map(r), f: r(p.face), g: p.grounded || p.climbing ? 1 : 0, b: p.braced ? 1 : 0, gh: p.ghost ? 1 : 0, c: p.cut ? 1 : 0, r: r(G.reel), w: r(Core.weight(G)), cy: p.carry, a: me ? me.a : 'idle', k: me ? r(me.k) : 0, bg: p.bag, hp: Math.round(p.hp) }));
    }
    if (link.host) { S.worldT -= dt; if (S.worldT <= 0) { S.worldT = 3; if (G.peers.length) link.send(world()); } }
  };
  S.idOfSeat = idOfSeat;
  return S;
}
const API = { createSession, SEATS, startAt };
if (typeof module !== 'undefined') module.exports = API; else root.Net = API;
})(typeof window !== 'undefined' ? window : globalThis);
