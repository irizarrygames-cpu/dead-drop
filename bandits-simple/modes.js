'use strict';
/* the other ways to play, all against the computer. Each one is a set of rules laid on top of the ordinary match.
   No DOM: tools/modes-test.js runs this in Node. */
(function (root) {
const LIST = [
  { id: 'tutorial', name: 'TUTORIAL', about: 'Learn by doing, one step at a time.' },
  { id: 'practice', name: 'PRACTICE GORILLA', about: 'Be the gorilla. Endless breath, no clock.' },
  { id: 'daily', name: 'DAILY CHALLENGE', about: 'One map and one twist a day, the same for everyone.' },
  { id: 'double', name: 'DOUBLE TROUBLE', about: 'Eight chimps against two gorillas.' },
  { id: 'tag', name: 'GORILLA TAG', about: 'Get caught and you turn into a gorilla. Last two minutes.' },
  { id: 'king', name: 'KING OF THE PILE', about: 'Stand on the bananas. First to 40 seconds wins.' },
  { id: 'survival', name: 'SURVIVAL', about: 'One life. He only gets faster.' },
  { id: 'boss', name: 'BOSS GORILLA', about: 'Throw bananas at him (10 damage). Banking one only does 4.' },
  { id: 'rush', name: 'BANANA RUSH', about: 'Ninety seconds. Bank ten or more to win.' },
  { id: 'giant', name: 'GIANT GORILLA', about: 'He reaches further and hits much harder.' },
  { id: 'gold', name: 'ALL GOLD', about: 'Every banana is golden and worth three. Get to 30.' },
  { id: 'blackout', name: 'BLACKOUT', about: 'Pitch dark. He cannot see far, and neither can you.' },
  { id: 'onelife', name: 'ONE LIFE', about: 'No coming back. Eight bananas.' },
  { id: 'chaos', name: 'CRATE CHAOS', about: 'Crates everywhere, every few seconds.' },
  { id: 'hide', name: 'HIDE AND SEEK: HIDE', about: 'Turn into a barrel, bush or rock. Do not get found.' },
  { id: 'seek', name: 'HIDE AND SEEK: SEEK', about: 'Be the gorilla. Find every hiding chimp.' }
];
const TWISTS = ['LOW GRAVITY', 'GOLDEN RUSH', 'FURIOUS GORILLA', 'BIG HAUL'];
const KING = 40, KING_R = 7;
/* hide and seek: seconds to hide, seconds to search, and how many real barrels, bushes and rocks lie about to fool the seeker */
const HIDE = 20, SEEK = 120, PROPS = 30, KINDS = 6, WHISTLE = 8;          /* KINDS: barrel, bush, rock, crate, cactus, mushroom */
const hiding = H => H.mode === 'hide' || H.mode === 'seek';
const disguised = c => c.disguise !== null && c.disguise !== undefined;
/* a chimp's buttons in this game: E turns you into something (again for the next thing); any move gives you away */
function hideInput(H, c, inp) {
  const p = c.G.p, press = !!inp.toss && !c.wasToss; c.wasToss = !!inp.toss;
  const blow = !!inp.roll && !c.wasRoll; c.wasRoll = !!inp.roll;
  if (press && p.grounded && !p.climbing && Math.hypot(p.vel[0], p.vel[2]) < 4) { c.disguise = disguised(c) ? (c.disguise + 1) % KINDS : c.id % KINDS; p.vel = [0, 0, 0]; }
  else if (disguised(c) && (inp.mx || inp.mz || inp.jump || p.hurt > 0)) c.disguise = null;
  return disguised(c) ? { yaw: inp.yaw || 0, whistle: blow } : Object.assign({}, inp, { toss: false });
}
/* a cheeky whistle from inside a disguise: coins if you live to the end, but he hears it */
function whistle(H, c) {
  if (H.modeT < HIDE || H.modeT - (c.loud || -99) < WHISTLE) return false;
  c.loud = H.modeT; c.whistles = (c.whistles || 0) + 1; H.events.push({ k: 'whistle', id: c.id, pos: c.G.p.pos.slice() }); return true;
}
/* how close the seeker is to the nearest hider, from 0 freezing to 4 hot */
function warmth(H) {
  let near = 1e9; for (const c of H.chimps) if (c.state === 'alive') near = Math.min(near, Math.hypot(c.G.p.pos[0] - H.gorilla.pos[0], c.G.p.pos[2] - H.gorilla.pos[2]));
  return near < 10 ? 4 : near < 18 ? 3 : near < 28 ? 2 : near < 42 ? 1 : 0;
}
/* a computer chimp hiding: off to a spot among the real things, then hold very still */
function hider(H, c, dt) {
  const p = c.G.p;
  if (disguised(c)) return { yaw: p.face };
  const b = c.hideAt || (c.hideAt = (() => { const q = H.masks[Math.floor(H.rand() * H.masks.length)] || { pos: [0, 0, 20] }, a = H.rand() * 6.283; const x = q.pos[0] + Math.cos(a) * 3, z = q.pos[2] + Math.sin(a) * 3, in_ = 43 / Math.max(43, Math.hypot(x, z)); return { x: x * in_, z: z * in_, since: H.modeT, was: p.pos.slice() }; })());
  const d = Math.hypot(b.x - p.pos[0], b.z - p.pos[2]);
  if ((d < 2 || H.modeT - b.since > 14) && p.grounded) { c.disguise = Math.floor(H.rand() * KINDS); p.vel = [0, 0, 0]; return { yaw: p.face }; }
  let yaw = Math.atan2(-(b.x - p.pos[0]), -(b.z - p.pos[2]));
  b.t = (b.t || 0) + dt; if (b.t > 0.7) { b.stuck = Math.hypot(p.pos[0] - b.was[0], p.pos[2] - b.was[2]) < 1.5; b.was = p.pos.slice(); b.t = 0; b.side = H.rand() < 0.5 ? -1.3 : 1.3; }
  return { mz: 1, yaw: yaw + (b.stuck ? b.side : 0), sprint: true, jump: b.stuck && (H.modeT * 3 | 0) % 2 === 0 };
}
/* the computer gorilla searching: run down anyone he sees moving, otherwise go and hit one likely thing after another */
function seek(H, dt, move, attack) {
  const g = H.gorilla, at = q => Math.hypot(q[0] - g.pos[0], q[2] - g.pos[2]);
  if (H.modeT < HIDE) { g.state = 'guard'; g.vel = [0, 0, 0]; return; }
  const seen = H.chimps.filter(c => c.state === 'alive' && !disguised(c) && at(c.G.p.pos) < 32).sort((a, b) => at(a.G.p.pos) - at(b.G.p.pos))[0];
  let to = null;
  const heard = !seen && H.chimps.find(c => c.state === 'alive' && H.modeT - (c.loud || -99) < 5);          /* somebody whistled: go there */
  if (heard) g.sniff = { thing: { pos: heard.G.p.pos, chimp: heard }, since: H.modeT, done: false };
  if (seen) to = seen.G.p.pos;
  else {
    if (g.sniff && !g.sniff.done && H.modeT - g.sniff.since > 7) { const t = g.sniff.thing; if (t.chimp) t.chimp.checked = true; else t.checked = true; g.sniff.done = true; }          /* cannot get there: try something else */
    if (!g.sniff || g.sniff.done) {
      const all = H.masks.filter(q => !q.checked).concat(H.chimps.filter(c => c.state === 'alive' && disguised(c) && !c.checked).map(c => ({ pos: c.G.p.pos, chimp: c })));
      if (!all.length) { for (const q of H.masks) q.checked = false; for (const c of H.chimps) c.checked = false; return; }
      let best = null, score = 1e9; for (const q of all) { const v = (at(q.pos) + 6) * (0.5 + H.rand()) * (q.chimp ? (at(q.pos) < 22 ? 0.3 : 0.65) : 1);          /* something about a chimp in disguise catches his nose */ if (v < score) { score = v; best = q; } }
      g.sniff = { thing: best, since: H.modeT, done: false };
    }
    to = g.sniff.thing.pos;
  }
  g.state = 'chase'; const d = at(to);
  if (d < 8 && g.cool <= 0) { g.face = Math.atan2(-(to[0] - g.pos[0]), -(to[2] - g.pos[2])); if (!seen) { g.sniff.done = true; const t = g.sniff.thing; if (t.chimp) t.chimp.checked = true; else t.checked = true; } attack(H, 'swat', null); }
  else move(H, to, 14.5, dt);
}

/* today's date as one number: the same map and twist for everybody */
const today = d => { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const twistOf = seed => TWISTS[seed % TWISTS.length];
const copy = v => JSON.parse(JSON.stringify(v));

/* another gorilla, standing at pos, with everything the first one carries */
function another(H, pos) {
  const g = H.gorilla, n = Object.assign({}, g, { pos: pos.slice(), vel: [0, 0, 0], state: 'slip', daze: 1.6, t: 0, cool: 1.5, roarCool: 18, leapCool: 8, target: null, held: null, mark: null, hit: false, prop: null, camp: 0, outside: 0, leaving: false,
    cds: copy(g.cds), inv: [], tools: [], toolCd: [0, 0], input: {}, was: {}, power: null, powerT: 0, player: false, remote: false, name: 'GORILLA', combo: 0, queued: null, rageT: 0 });
  H.gorillas.push(n); return n;
}

function setup(H, A) {
  const m = H.mode; if (!m) return;
  H.best = 0; H.modeT = 0;
  if (m === 'double') { H.goal = 20; H.left = Math.round(H.left * 1.3); const g2 = another(H, [H.gorilla.pos[0] + 8, H.gorilla.pos[1], H.gorilla.pos[2] - 12]); g2.state = 'guard'; H.gorilla.pos[0] -= 8; }
  if (m === 'practice') { H.goal = 99; H.left = 5999; H.lastAt = 0; }
  if (m === 'tutorial') { H.goal = 1; H.left = 5999; H.lastAt = 0; H.dropT = 1e9; H.goldT = 1e9; H.frozen = true; H.gorilla.pos = [-20, A.height(H.L, -20, -20), -20]; for (const c of H.chimps.slice(1)) { c.state = 'dead'; c.respawn = Infinity; c.gone = true; } }
  if (m === 'tag') { H.goal = 99; H.left = 120; H.lastAt = 0; H.ready = 1e9; }          /* no bananas to take: just do not get caught */
  if (m === 'king') { H.goal = KING; H.left = 240; H.lastAt = 0; H.ready = 1e9; }
  if (m === 'survival') { H.goal = 99; H.left = 5999; H.lastAt = 0; H.ready = 1e9; }
  if (m === 'boss') { H.goal = 100; H.left = 240; H.lastAt = 0; }
  if (m === 'rush') { H.goal = 999; H.left = 90; H.lastAt = 0; }
  if (m === 'giant') H.gorilla.big = 1.4;
  if (m === 'gold') { H.goal = 30; H.left = 150; H.lastAt = 40; }
  if (m === 'blackout') { H.left = 165; H.lastAt = 45; }
  if (m === 'onelife') { H.goal = 8; H.left = 180; H.lastAt = 0; }
  if (m === 'chaos') { H.goal = 12; H.left = 180; H.lastAt = 40; H.dropT = 3; }
  if (hiding(H)) {
    H.left = HIDE + SEEK; H.lastAt = 0; H.ready = 1e9; H.dropT = 1e9; H.goldT = 1e9; H.masks = [];
    for (let i = 0, tries = 0; i < PROPS && tries < 400; tries++) { const a = H.rand() * 6.283, r = 16 + H.rand() * 24, x = Math.cos(a) * r, z = Math.sin(a) * r, y = A.height(H.L, x, z); if ((H.L.lava !== null && y < H.L.lava + 0.3) || A.floorAt(H.L, x, z, 40).y - y > 0.1) continue; H.masks.push({ pos: [x, y, z], kind: i % KINDS, checked: false }); i++; }
    for (const c of H.chimps) { c.disguise = null; c.hideAt = null; c.checked = false; c.loud = -99; c.whistles = 0; }
    H.goal = H.chimps.length; H.score = H.goal;
  }
  if (m === 'daily') {
    H.twist = twistOf(H.seed);
    if (H.twist === 'LOW GRAVITY') H.L.grav *= 0.55;
    if (H.twist === 'BIG HAUL') { H.goal = 15; H.left = 160; }
  }
}

/* events: what happened in the tick just played */
function step(H, dt, events, A) {
  const m = H.mode; if (!m || H.phase !== 'play') return;
  H.modeT += dt;
  if (m === 'practice') { H.gorilla.stam = 100; H.left = 5999; }
  if (m === 'gold') for (const c of H.chimps) if (c.carry) c.gold = true;
  if (m === 'onelife') for (const c of H.chimps) if (c.state === 'dead') { c.respawn = Infinity; c.fell = null; }
  if (m === 'chaos') H.dropT = Math.min(H.dropT, 6);
  if (m === 'tutorial') H.left = 5999;
  if (m === 'daily') { if (H.twist === 'GOLDEN RUSH') H.goldT = Math.min(H.goldT, 8); if (H.twist === 'FURIOUS GORILLA') H.gorilla.rageT = 1; }
  if (m === 'survival') { H.left = 5999; H.gorilla.rageT = H.modeT > 90 ? 1 : 0; for (const c of H.chimps) if (c.state === 'dead') { c.respawn = Infinity; c.fell = null; } }
  if (hiding(H)) {
    H.ready = 1e9; H.gorilla.camp = 0; H.dropT = 1e9;
    for (const e of events) {
      if (e.k === 'swing' || e.k === 'slam') {          /* a blow flattens the real things it lands on */
        const g = H.gorilla, mark = e.k === 'slam' ? { x: e.pos[0], z: e.pos[2], r: e.r || 6 } : { x: g.pos[0] - Math.sin(g.face) * 5, z: g.pos[2] - Math.cos(g.face) * 5, r: 5.5 };
        for (let i = H.masks.length - 1; i >= 0; i--) if (Math.hypot(H.masks[i].pos[0] - mark.x, H.masks[i].pos[2] - mark.z) < mark.r) { H.events.push({ k: 'popped', pos: H.masks[i].pos.slice() }); H.masks.splice(i, 1); }
      }
      if (e.k !== 'smack' && e.k !== 'squash' && e.k !== 'grabbed') continue;
      const c = H.chimps[e.id]; if (!c || c.found) continue;
      for (const g of H.gorillas) if (g.held === c.id) { g.held = null; g.state = 'chase'; g.cool = 1; }
      c.found = true; c.disguise = null; Object.assign(c, { state: 'dead', respawn: Infinity, fell: null, carry: false });
      H.events.push({ k: 'found', id: c.id, pos: c.G.p.pos.slice() });
    }
    for (const c of H.chimps) if (c.state === 'dead') { c.respawn = Infinity; c.fell = null; }
    H.score = H.chimps.filter(c => c.state !== 'dead').length; H.left = Math.max(0, HIDE + SEEK - H.modeT);
  }
  if (m === 'king') {
    H.ready = 1e9;
    for (const c of H.chimps) if (c.state === 'alive' && Math.hypot(c.G.p.pos[0] - H.pile[0], c.G.p.pos[2] - H.pile[2]) < KING_R) c.score += dt;
    H.score = Math.floor(H.chimps[0].score);
  }
  if (m === 'tag') {
    H.ready = 1e9;
    for (const e of events) {
      if (e.k !== 'squash' && e.k !== 'grabbed') continue;
      const c = H.chimps[e.id]; if (!c || c.gone) continue;
      const at = e.k === 'grabbed' ? [H.gorilla.pos[0] + 6, H.gorilla.pos[1], H.gorilla.pos[2]] : (c.fell || c.G.p.pos);
      for (const g of H.gorillas) if (g.held === c.id) { g.held = null; g.state = 'chase'; g.cool = 1; }
      Object.assign(c, { state: 'dead', respawn: Infinity, gone: true, fell: null, carry: false });
      const n = another(H, [at[0], A.height(H.L, at[0], at[2]), at[2]]);
      if (e.id === 0 && !H.chimps[0].remote) { n.player = true; n.name = c.name; H.turned = true; H.gorillas.splice(H.gorillas.indexOf(n), 1); H.gorillas.unshift(n); H.gorilla = n; H.events.push({ k: 'turned', pos: n.pos.slice() }); }
      else H.events.push({ k: 'tagged', id: e.id, pos: n.pos.slice() });
    }
    H.score = H.chimps.filter(c => !c.gone).length; H.left = Math.max(0, 120 - H.modeT);          /* a clock no find can add to */
  }
  if (m === 'boss') {
    for (const e of events) { if (e.k === 'hat') hurt(H, 12, e.pos); if (e.k === 'slipped') hurt(H, 5, e.pos); if (e.k === 'score') hurt(H, 4, H.gorilla.pos); }
    const g = H.gorilla;
    for (let i = H.loose.length - 1; i >= 0; i--) {          /* a thrown banana that hits him */
      const b = H.loose[i];
      if (b.t > 0.12 && Math.hypot(b.vel[0], b.vel[2]) > 6 && Math.hypot(b.pos[0] - g.pos[0], b.pos[2] - g.pos[2]) < 3.2 && b.pos[1] - g.pos[1] > -0.5 && b.pos[1] - g.pos[1] < 8.5) { H.loose.splice(i, 1); hurt(H, b.gold ? 30 : 10, b.pos); }
    }
  }
}
function hurt(H, n, pos) { H.score = Math.min(H.goal, H.score + n); H.events.push({ k: 'ouch', n, pos: pos.slice() }); }

/* 'won' or 'lost' for the chimps, or null to carry on. Ordinary rules when there is no mode */
function result(H) {
  const m = H.mode, allOut = H.chimps.every(c => c.state === 'dead');
  if (m === 'practice' || m === 'tutorial') return null;
  if (m === 'hide' || m === 'seek') return allOut ? 'lost' : H.modeT >= HIDE + SEEK ? 'won' : null;
  if (m === 'tag') return H.chimps.every(c => c.gone) ? 'lost' : H.modeT >= 120 ? 'won' : null;
  if (m === 'king') { if (H.chimps[0].score >= KING) return 'won'; return H.chimps.some(c => c.score >= KING) || H.left <= 0 ? 'lost' : null; }
  if (m === 'survival') return H.chimps[0].state === 'dead' ? 'lost' : null;
  if (m === 'rush') return H.left <= 0 ? (H.score >= 10 ? 'won' : 'lost') : null;
  if (m === 'onelife') return H.score >= H.goal ? 'won' : allOut || H.left <= 0 ? 'lost' : null;
  if (H.score >= H.goal) return 'won';
  return H.left <= 0 || (H.final && allOut) ? 'lost' : null;
}
const API = { KINDS, WHISTLE, whistle, warmth, HIDE, SEEK, hiding, disguised, hideInput, hider, seek, LIST, TWISTS, KING, KING_R, today, twistOf, setup, step, result, another };
if (typeof module !== 'undefined') module.exports = API; else root.Modes = API;
})(typeof window !== 'undefined' ? window : globalThis);
