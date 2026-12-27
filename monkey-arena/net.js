/* Playing with friends. The host runs the match (gorilla, bananas, computer chimps) and sends everyone what is
   happening. Each friend moves their own chimp on their own screen, so it feels instant, and tells the host where it is.
   link: { me, host, send(obj, to), members() }. No DOM: the test runs this in Node with a pretend line. */
(function (root) {
'use strict';
const A = typeof module !== 'undefined' ? require('./core.js') : root.Arena, Heist = typeof module !== 'undefined' ? require('./heist.js') : root.Heist, Features = typeof module !== 'undefined' ? require('./features.js') : root.Features;
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d || 0), r2 = v => Math.round(v * 100) / 100;
const vec = v => (Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 500) ? v.slice() : null);
const nameOk = n => String(n || '').replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 16) || 'chimp';
/* all that strangers can say to each other */
const QUICK = ['follow me', 'distract him', 'go go go', 'wait', 'help', 'lol'];
const Cos = typeof module !== 'undefined' ? require('./cosmetics.js') : root.Cosmetics, MOST = Cos.LOOKS;
const lookOk = a => (Array.isArray(a) ? a.slice(0, 8).map((v, i) => (Number.isInteger(v) && v >= 0 && v < MOST[i] ? v : 0)) : null);
const FLAGS = ['grounded', 'sliding', 'climbing', 'braced'];
const packP = p => ({ p: p.pos.map(r2), v: p.vel.map(r2), f: r2(p.face), x: (p.grounded ? 1 : 0) | (p.sliding ? 2 : 0) | (p.climbing ? 4 : 0), r: r2(p.roll), h: r2(p.hurt), s: r2(p.stride), a: r2(p.airT), pl: r2(p.pull), fl: r2(p.flip), w: p.wall && p.climbing ? [p.wall.n, p.wall.top] : 0 });
function unpackP(p, d, jump) {
  const pos = vec(d.p); if (!pos) return;
  const far = jump || Math.hypot(pos[0] - p.pos[0], pos[1] - p.pos[1], pos[2] - p.pos[2]) > 6;
  p.goal = pos; if (far) p.pos = pos.slice();
  p.vel = vec(d.v) || [0, 0, 0]; p.face = num(d.f); p.grounded = !!(d.x & 1); p.sliding = !!(d.x & 2); p.climbing = !!(d.x & 4); p.roll = num(d.r); p.hurt = num(d.h); p.stride = num(d.s); p.airT = num(d.a); p.pull = num(d.pl); p.flip = num(d.fl);
  if (p.climbing && Array.isArray(d.w) && Array.isArray(d.w[0])) p.wall = { n: [num(d.w[0][0]), num(d.w[0][1])], top: num(d.w[1], 10) }; else if (p.climbing) p.climbing = false;
}
/* between messages, carry each copied monkey on towards where it was heading */
function glide(p, dt) { if (!p.goal) return; const k = Math.min(1, dt * 14); for (let i = 0; i < 3; i++) { p.goal[i] += p.vel[i] * dt * 0.7; p.pos[i] += (p.goal[i] - p.pos[i]) * k; } }

function createSession(link, hooks) {
  const S = { H: null, n: 0, seen: 0, seat: 0, run: 0, seats: [], running: false, sendT: 0, events: [], chatAt: 0, early: [] };
  const seatOf = id => { const s = S.seats.find(q => q.id === id); return s ? s.seat : -1; };
  const pkt = (t, more) => Object.assign({ t, run: S.run, n: ++S.n }, more);          /* n: which is newer, as the quick line can arrive out of order */
  function begin(seed, theme, seats, gorilla, cast, rules) {
    S.seats = seats; S.gorilla = gorilla; const mine = seats.find(s => s.id === link.me); S.seat = mine ? mine.seat : -1; S.running = true; S.sendT = 0; S.events = []; S.chatAt = 0; S.n = 0; S.seen = 0; S.newest = {};
    S.H = hooks.begin(seed, theme, seats.map(s => ({ seat: s.seat, name: s.name, local: s.id === link.me, chimp: s.chimp })), S.seat, { name: gorilla.name, bot: !gorilla.id, local: gorilla.id === link.me, remote: !!gorilla.id && gorilla.id !== link.me, look: lookOk(gorilla.look) }, cast, rules);
  }
  /* gorilla: { id (a friend's, or '' for the computer), name } */
  S.start = (seed, theme, gorilla, cast, rules) => {
    if (!link.host) return;
    gorilla = gorilla || { id: '', name: 'GORILLA' };
    S.run = 1 + Math.floor(Math.random() * 1e9);
    const seats = link.members().filter(m => m.id !== gorilla.id).slice(0, 4).map((m, i) => ({ id: m.id, seat: i, name: nameOk(m.name), chimp: lookOk(m.chimp) }));
    link.send(pkt('start', { seed, theme, seats, gorilla, cast, rules }));
    begin(seed, theme, seats, gorilla, cast, rules);
  };
  S.stop = () => { S.running = false; S.H = null; S.seats = []; };
  S.left = id => {          /* returns who it was, so everyone can be told */
    if (link.host && S.H && S.gorilla && S.gorilla.id === id) { const name = S.gorilla.name; S.gorilla = { id: '', name }; Heist.takeGorilla(S.H); return { name, gorilla: true }; }
    const n = seatOf(id); if (n < 0 || !link.host) return null; S.seats = S.seats.filter(s => s.id !== id); if (!S.H) return null; const name = S.H.chimps[n].name; Heist.takeOver(S.H, n); return { name, seat: n };
  };
  S.pick = ids => { if (link.host) Heist.choose(S.H, S.seat < 0 ? -1 : S.seat, ids); else link.send(pkt('tools', { ids })); };
  S.tool = n => { if (link.host) Heist.useTool(S.H, S.seat < 0 ? -1 : S.seat, n); else link.send(pkt('tool', { n: n | 0 })); };
  S.use = slot => { if (link.host) Heist.use(S.H, S.seat < 0 ? -1 : S.seat, slot); else link.send(pkt('use', { slot: slot | 0 })); };
  S.peel = yaw => { if (link.host) Heist.peel(S.H, S.seat, yaw); else link.send(pkt('peel', { yaw: r2(yaw) })); };
  S.splash = yaw => { if (link.host) Heist.splash(S.H, S.seat, yaw); else link.send(pkt('splash', { yaw: r2(yaw) })); };
  S.ping = n => { if (link.host) Heist.ping(S.H, S.seat, n); else link.send(pkt('ping', { n: n | 0 })); };
  S.say = text => { if (link.host) Heist.say(S.H, text, S.seat < 0 ? -1 : S.seat); else link.send(pkt('say', { text: String(text).slice(0, 70) })); };
  S.receive = (d, from) => {
    if (!d || typeof d.t !== 'string') return;
    if (d.t === 'start') {
      if (link.host || !Array.isArray(d.seats) || !Number.isFinite(d.seed) || (S.running && S.run === d.run)) return;
      const seats = d.seats.filter(s => s && Number.isInteger(s.seat) && s.seat >= 0 && s.seat < 4 && typeof s.id === 'string').slice(0, 4).map(s => ({ id: s.id, seat: s.seat, name: nameOk(s.name), chimp: lookOk(s.chimp) }));
      const g = d.gorilla || {}, gorilla = { id: typeof g.id === 'string' ? g.id : '', name: nameOk(g.name), look: lookOk(g.look) };
      if (!seats.some(s => s.id === link.me) && gorilla.id !== link.me) return;
      const cast = Array.isArray(d.cast) ? d.cast.slice(0, 4).map(c => ({ name: nameOk(c && c.name), chimp: lookOk(c && c.chimp) })) : null;
      S.run = d.run; begin(d.seed, String(d.theme), seats, gorilla, cast, d.rules); return;
    }
    if (!S.running || d.run !== S.run || !S.H) return;
    const H = S.H;
    if (link.random && d.t === 'say' && !QUICK.includes(d.text)) return;
    if (link.host) {
      const late = d.t === 'pos' && d.n < (S.newest[from] || 0); if (d.t === 'pos' && !late) S.newest[from] = d.n;
      if (late && !d.toss && !(d.k && Object.values(d.k).includes(true))) return;          /* old news */
      if (S.gorilla && from === S.gorilla.id) {
        if (d.t === 'pos' && d.k) H.gorilla.input = { mx: num(d.k.mx), mz: num(d.k.mz), yaw: num(d.k.yaw), swat: !!d.k.swat, slam: !!d.k.slam, grab: !!d.k.grab, leap: !!d.k.leap, roar: !!d.k.roar, spin: !!d.k.spin, rock: !!d.k.rock, clap: !!d.k.clap, charge: !!d.k.charge, mud: !!d.k.mud };
        else if (d.t === 'say') Heist.say(H, d.text, -1);
        else if (d.t === 'use') Heist.use(H, -1, d.slot);
        else if (d.t === 'tools') Heist.choose(H, -1, d.ids);
        else if (d.t === 'tool' && (d.n === 0 || d.n === 1)) Heist.useTool(H, -1, d.n);
        return;
      }
      const n = seatOf(from), c = H.chimps[n]; if (n < 0 || !c || !c.remote) return;
      if (d.t === 'pos' && d.s) {
        if (c.state === 'alive') unpackP(c.G.p, d.s);
        c.wantToss = !!d.toss; c.tossYaw = num(d.yaw); c.emote = Number.isInteger(d.em) ? d.em : null;
        c.mash = Math.max(c.mash, c.state === 'held' ? Math.min(20, num(d.mash)) : 0);
      } else if (d.t === 'say') Heist.say(H, d.text, n);
      else if (d.t === 'peel') Heist.peel(H, n, num(d.yaw));
      else if (d.t === 'splash') Heist.splash(H, n, num(d.yaw));
      else if (d.t === 'ping') Heist.ping(H, n, d.n === 1 ? 1 : 0);
      else if (d.t === 'use') Heist.use(H, n, d.slot);
      else if (d.t === 'tools') Heist.choose(H, n, d.ids);
      else if (d.t === 'tool' && (d.n === 0 || d.n === 1)) Heist.useTool(H, n, d.n);
      return;
    }
    if (d.t === 'snap') apply(d);
  };
  function news(d) {
    const H = S.H, me = S.seat < 0 ? null : H.chimps[S.seat];
    for (const m of Array.isArray(d.chat) ? d.chat : []) { if (link.random && typeof m.line !== 'string' && !QUICK.includes(m.text)) continue; H.chat.push({ who: nameOk(m.who), col: /^#[0-9a-f]{6}$/i.test(m.col) ? m.col : '#ffffff', text: String(m.text).slice(0, 70), line: typeof m.line === 'string' ? m.line.slice(0, 80) : undefined, id: m.id | 0, at: H.t }); if (H.chat.length > 40) H.chat.shift(); S.events.push({ k: 'chat', id: m.id | 0 }); }
    for (const e of Array.isArray(d.ev) ? d.ev : []) if (e && typeof e.k === 'string' && e.k !== 'chat') { if (e.pos && !vec(e.pos)) continue; S.events.push(e); }
    for (const o of Array.isArray(d.out) ? d.out : []) {
      if (!me || o.to !== S.seat) continue;
      if (o.k === 'fling' && vec(o.v)) A.fling(me.G, o.v[0], o.v[1], o.v[2], Math.min(2, num(o.time, 1)));
      if (o.k === 'power' && o.set) { for (const k of ['jet', 'boost', 'boostT', 'jumpMul', 'jumpT', 'gravMul', 'gravT', 'stuck', 'climbMul', 'climbT', 'slideMul', 'slideT', 'airT2']) if (k in o.set) me.G.p[k] = Math.max(0, Math.min(25, num(o.set[k]))); if (vec(o.pos)) me.G.p.pos = vec(o.pos); if (vec(o.vel)) { me.G.p.vel = vec(o.vel); me.G.p.pos[1] += 0.3; me.G.p.grounded = false; } }
      if (o.k === 'revive') { me.G.p = A.newPlayer(vec(o.pos) || me.spawn); hooks.revived(me); }
    }
  }
  /* a guest takes in the host's picture of the match */
  function apply(d) {
    const H = S.H, me = S.seat < 0 ? null : H.chimps[S.seat], g = H.gorilla, G = d.g || {};
    if (d.n < S.seen) { news(d); return; }          /* overtaken on the way: only what happened in it still matters */
    S.seen = d.n || S.seen;
    H.t = num(d.time); H.balls = (Array.isArray(d.bl) ? d.bl : []).slice(0, 12).filter(q => vec(q)).map(q => ({ pos: vec(q), vel: [0, 0, 0], t: 0, by: -1 })); (Array.isArray(d.eg) ? d.eg : []).forEach((v, i) => { if (H.eggs[i]) H.eggs[i].got = !!v; }); (Array.isArray(d.bc) ? d.bc : []).forEach((v, i) => { if (H.chimps[i]) H.chimps[i].ballCd = num(v); }); if (Array.isArray(d.br)) { let ch = false, k = 0; for (const b of H.bridges) for (const p of b.planks) { const v = num(d.br[k++]); if ((v > 0) !== (p.gone > 0)) ch = true; p.gone = Math.max(0, v); p.t = v < 0 ? -v : 0; } if (ch) Features.boards(H); } if (H.event && d.ev2) { H.event.t = num(d.ev2[0]); H.event.dir = Array.isArray(d.ev2[1]) ? [num(d.ev2[1][0]), num(d.ev2[1][1])] : null; H.event.drops = (Array.isArray(d.ev2[2]) ? d.ev2[2] : []).slice(0, 20).map(q => ({ x: num(q[0]), z: num(q[1]), at: num(q[2]), done: !!q[3], run: num(q[4]) })); } for (const i of Array.isArray(d.ft) ? d.ft : []) Heist.fell(H, i | 0); if (Array.isArray(d.wb)) Heist.walls(H, d.wb.slice(0, 200).filter(q => Array.isArray(q) && Number.isInteger(q[0]) && Array.isArray(q[1]) && q[1].length <= 25 && q[1].every(p => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite)))); (Array.isArray(d.pr) ? d.pr : []).forEach((v, i) => { if (H.props[i]) H.props[i].away = v ? 1 : 0; }); g.prop = Number.isInteger(G.pp) && H.props[G.pp] ? G.pp : null; g.rageT = num(G.rg); H.left = num(d.left); H.score = num(d.score); H.ready = num(d.ready); H.final = !!d.final;
    const gp = vec(G.p); if (gp) { g.goal = gp; if (Math.hypot(gp[0] - g.pos[0], gp[2] - g.pos[2]) > 8) g.pos = gp.slice(); }
    if (!(S.own && (G.st === 'guard' || G.st === 'chase'))) g.face = num(G.f);
    g.state = String(G.st); g.t = num(G.t); g.hit = !!G.h; g.target = G.tg; g.held = G.held; g.vel = vec(G.v) || [0, 0, 0]; g.stride = num(G.s); g.mark = G.m && Number.isFinite(G.m.x) ? G.m : null;
    g.stam = Math.max(0, Math.min(100, num(G.br, 100))); g.camp = Math.max(0, num(G.cp)); g.outside = Math.max(0, num(G.co)); g.v = num(G.vr) | 0; if (Array.isArray(G.cd)) Object.keys(g.cds).forEach((k, i) => { g.cds[k] = num(G.cd[i]); });
    (Array.isArray(d.c) ? d.c : []).forEach((q, i) => {
      const c = H.chimps[i]; if (!c || !q) return;
      const was = c.state;
      Object.assign(c, { state: ['alive', 'dead', 'held'].includes(q.st) ? q.st : 'alive', carry: !!q.ca, pry: num(q.pr), respawn: q.re === -1 ? Infinity : num(q.re), score: num(q.sc), hits: num(q.hi), deaths: num(q.de), name: nameOk(q.n), player: !!q.pl, emote: Number.isInteger(q.em) ? q.em : null });
      c.gold = !!q.gd; c.hat = !!q.ht; c.hidden = !!q.hd; c.fell = c.state === 'dead' && vec(q.fe) ? vec(q.fe) : null; c.help = num(q.hp); c.peelCd = num(q.pc);
      if (i !== S.seat) unpackP(c.G.p, q.s, was !== c.state);
      else if (c) { c.mash = num(q.ma); if (c.state === 'held') { const at = vec(q.s.p); if (at) { c.G.p.pos = at; c.G.p.vel = [0, 0, 0]; c.G.p.face = num(q.s.f); c.G.p.grounded = false; } } }
    });
    H.loose = (Array.isArray(d.loose) ? d.loose : []).slice(0, 12).map(p => ({ pos: vec(p) || [0, 0, 0], vel: [0, 0, 0], t: 1 })); (Array.isArray(d.lg) ? d.lg : []).forEach(i => { if (H.loose[i | 0]) H.loose[i | 0].gold = true; });
    { const u = d.pu || {}, arr = v => (Array.isArray(v) ? v : []), held = (who, q) => { who.power = Array.isArray(q) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < 600 ? q[0] : null; who.powerT = who.power === null ? 0 : num(q[1]); };
      held(g, u.g); H.chimps.forEach((c, i) => held(c, arr(u.c)[i]));
      H.things = arr(u.th).slice(0, 18).filter(q => Array.isArray(q) && vec(q[3])).map(q => ({ id: q[0] | 0, k: String(q[1]).slice(0, 10), side: q[2] === 'g' ? 'g' : 'c', pos: vec(q[3]), r: num(q[4]), age: num(q[5]), life: num(q[6], 9), w: Math.min(8, num(q[7])), d: Math.min(8, num(q[8])), h: Math.min(16, num(q[9])) })); Heist.syncBoxes(H);
      H.chimps.forEach((c, i) => { c.veil = !!arr(u.v)[i]; });
      const rounds = q => { const out = {}; if (q && typeof q === 'object') for (const k of Object.keys(q).slice(0, 4)) if (+k >= 0 && +k < 400) out[+k] = Math.max(0, Math.min(99, num(q[k]))); return out; };
      g.ammo = rounds(arr(u.am)[0]); H.chimps.forEach((c, i) => { c.ammo = rounds(arr(u.am)[i + 1]); });
      const bag = q => arr(q).filter(v => Number.isInteger(v) && v >= 0 && v < 400).slice(0, 4); g.inv = bag(arr(u.bag)[0]); H.chimps.forEach((c, i) => { c.inv = bag(arr(u.bag)[i + 1]); });
      H.crates = arr(u.cr).slice(0, 12).filter(q => Array.isArray(q) && vec(q[2])).map(q => ({ id: q[0] | 0, who: q[1] === 'g' ? 'g' : 'c', pos: vec(q[2]), age: num(q[3]), open: num(q[4]), gold: !!q[5] }));
      g.opening = num(arr(u.o)[0]); H.chimps.forEach((c, i) => { c.opening = num(arr(u.o)[i + 1]); });
      H.litter = arr(u.li).slice(0, 24).filter(q => Array.isArray(q) && vec(q[1])).map(q => ({ kind: q[0] === 'trap' ? 'trap' : 'peel', pos: vec(q[1]) }));
      H.decoys = arr(u.de).slice(0, 4).filter(q => Array.isArray(q) && vec(q[0])).map((q, i) => { const old = H.decoys[i]; return { pos: vec(q[0]), face: num(q[1]), by: q[2] | 0, stride: old ? old.stride + 0.75 : 0 }; });
    }
    news(d);
    H.hold = Math.max(0, Math.min(Heist.PICK, num(d.hold)));
    [g, ...H.chimps].forEach((q, i) => { const t = Array.isArray(d.tl) && d.tl[i]; if (!Array.isArray(t)) return; const ids = (Array.isArray(t[0]) ? t[0] : []).filter(v => Number.isInteger(v) && v >= 400 && v < 600).slice(0, 2); if (H.hold <= 0 || ids.length >= q.tools.length) q.tools = ids; q.toolCd = [num(t[1] && t[1][0]), num(t[1] && t[1][1])]; });
    H.phase = ['play', 'won', 'lost'].includes(d.phase) ? d.phase : 'play';
  }
  /* you are the gorilla on a friend's screen: walk as your own keys say, and lean towards where the host has you, a
     little ahead of the last word to make up for the delay */
  function steer(g, k, dt) {
    const mx = k ? num(k.mx) : 0, mz = k ? num(k.mz) : 0, yaw = k ? num(k.yaw) : 0, wx = -Math.sin(yaw) * mz + Math.cos(yaw) * mx, wz = -Math.cos(yaw) * mz - Math.sin(yaw) * mx, wl = Math.hypot(wx, wz), going = wl > 0.2;
    S.own = going;
    if (going) {
      const want = Math.atan2(-wx, -wz), gap = Math.atan2(Math.sin(want - g.face), Math.cos(want - g.face)), most = Heist.RULES.turn * dt; g.face += Math.max(-most, Math.min(most, gap));
      if (Math.abs(gap) < 1.2) { const v = Heist.RULES.run * dt; g.pos[0] -= Math.sin(g.face) * v; g.pos[2] -= Math.cos(g.face) * v; g.stride += v * 0.5; }
    }
    const lead = going ? 0.25 : 0, off = Math.hypot(g.goal[0] - g.pos[0], g.goal[2] - g.pos[2]), k2 = Math.min(1, dt * (going ? (off > 6 ? 5 : 1.5) : 8));
    g.pos[0] += (g.goal[0] + g.vel[0] * lead - g.pos[0]) * k2; g.pos[2] += (g.goal[2] + g.vel[2] * lead - g.pos[2]) * k2; g.pos[1] += (A.height(S.H.L, g.pos[0], g.pos[2]) - g.pos[1]) * Math.min(1, dt * 12);
  }
  /* host: note what happened this tick, so it can be told */
  S.note = events => { if (S.running && link.host) for (const e of events) if (e.k !== 'chat') S.events.push(e); };
  /* guest: what has happened since last asked */
  S.take = () => S.events.splice(0);
  S.update = (dt, mine) => {
    if (!S.running || !S.H) return;
    const H = S.H;
    if (link.host) { for (const c of H.chimps) if (c.remote && c.state === 'alive') glide(c.G.p, dt); }
    else { if (H.phase === 'play') H.t += dt;          /* countdowns run smoothly between the host's messages */
      if (S.seat >= 0 && root.Obstacles && H.chimps[S.seat]) root.Obstacles.wade(H, H.chimps[S.seat].G.p);
      for (const c of H.chimps) if (c.id !== S.seat && c.state === 'alive') glide(c.G.p, dt); const g = H.gorilla; if (g.goal) { if (S.seat < 0 && (g.state === 'guard' || g.state === 'chase')) steer(g, mine.keys, dt); else { S.own = false; for (let i = 0; i < 3; i++) g.pos[i] += (g.goal[i] - g.pos[i]) * Math.min(1, dt * 12); } } g.t += dt; }
    S.sendT -= dt; if (S.sendT > 0) return;
    if (!link.host) { S.sendT = link.fast ? 1 / 20 : 1 / 15; if (S.seat < 0) link.send(pkt('pos', { k: mine.keys })); else link.send(pkt('pos', { s: packP(H.chimps[S.seat].G.p), toss: mine.toss ? 1 : 0, yaw: r2(mine.yaw), mash: H.chimps[S.seat].mash, em: mine.emote })); return; }
    S.sendT = link.fast ? 1 / 20 : 1 / 12;          /* a straight line between you can carry more, so there is less to guess at */
    if (link.members().length < 2) { S.events.length = 0; H.out.length = 0; return; }
    const g = H.gorilla, chat = H.chat.filter(m => m.at > S.chatAt); if (chat.length) S.chatAt = chat[chat.length - 1].at;
    link.send(pkt('snap', { time: r2(H.t), left: r2(H.left), score: H.score, ready: r2(H.ready), final: H.final, phase: H.phase,
      g: { p: g.pos.map(r2), f: r2(g.face), st: g.state, t: r2(g.t), h: g.hit ? 1 : 0, tg: g.target, held: g.held, v: g.vel.map(r2), s: r2(g.stride), m: g.mark, br: r2(g.stam), cp: r2(g.camp), co: r2(g.outside), vr: g.v, cd: g.cds && Object.values(g.cds).map(r2), pp: g.prop, rg: r2(g.rageT) }, br: H.bridges.flatMap(b => b.planks.map(p => r2(p.gone > 0 ? p.gone : -p.t))), ev2: H.event ? [r2(H.event.t), H.event.dir || 0, H.event.drops.map(q => [r2(q.x || 0), r2(q.z || 0), r2(q.at), q.done ? 1 : 0, r2(q.run || 0)])] : 0, bl: H.balls.slice(0, 12).map(b => b.pos.map(r2)), eg: H.eggs.map(e => (e.got ? 1 : 0)), bc: H.chimps.map(c => r2(c.ballCd || 0)), ft: H.felled, wb: Heist.wallState(H), pr: H.props.map(o => (o.away > 0 ? 1 : 0)),
      c: H.chimps.map((c, i) => ({ st: c.state, ca: c.carry ? 1 : 0, pr: r2(c.pry), re: c.respawn === Infinity ? -1 : r2(c.respawn), sc: c.score, hi: c.hits, de: c.deaths, n: c.name, pl: c.player ? 1 : 0, ma: c.mash, em: i === S.seat ? mine.emote : c.emote, s: packP(c.G.p), gd: c.gold ? 1 : 0, ht: c.hat ? 1 : 0, hd: c.hidden ? 1 : 0, fe: c.fell ? c.fell.map(r2) : 0, hp: r2(c.help || 0), pc: r2(c.peelCd || 0) })),
      loose: H.loose.slice(0, 12).map(b => b.pos.map(r2)), lg: H.loose.slice(0, 12).map((b, i) => (b.gold ? i : -1)).filter(i => i >= 0), hold: r2(H.hold || 0), tl: [g, ...H.chimps].map(q => [q.tools, q.toolCd.map(r2)]), pu: { am: [g.ammo || {}, ...H.chimps.map(c => c.ammo || {})], th: H.things.map(t => [t.id, t.k, t.side, t.pos.map(r2), r2(t.r), r2(t.age), r2(t.life), r2(t.w), r2(t.d), r2(t.h)]), v: H.chimps.map(c => (c.veil ? 1 : 0)), bag: [g.inv, ...H.chimps.map(c => c.inv)], g: g.power === null ? 0 : [g.power, r2(g.powerT)], c: H.chimps.map(c => (c.power === null || c.power === undefined ? 0 : [c.power, r2(c.powerT)])), cr: H.crates.map(b => [b.id, b.who, b.pos.map(r2), r2(b.age), r2(b.open || 0), b.gold ? 1 : 0]), o: [r2(g.opening || 0), ...H.chimps.map(c => r2(c.opening || 0))], li: H.litter.slice(-24).map(q => [q.kind, q.pos.map(r2)]), de: H.decoys.map(d => [d.pos.map(r2), r2(d.face), d.by]) }, chat, ev: S.events.splice(0).slice(-40), out: H.out.splice(0) }));
  };
  return S;
}
const API = { createSession };
if (typeof module !== 'undefined') module.exports = API; else root.Net = API;
})(typeof window !== 'undefined' ? window : globalThis);
