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
  { id: 'chaos', name: 'CRATE CHAOS', about: 'Crates everywhere, every few seconds.' }
];
const TWISTS = ['LOW GRAVITY', 'GOLDEN RUSH', 'FURIOUS GORILLA', 'BIG HAUL'];
const KING = 40, KING_R = 7;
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
  if (m === 'tag') return H.chimps.every(c => c.gone) ? 'lost' : H.modeT >= 120 ? 'won' : null;
  if (m === 'king') { if (H.chimps[0].score >= KING) return 'won'; return H.chimps.some(c => c.score >= KING) || H.left <= 0 ? 'lost' : null; }
  if (m === 'survival') return H.chimps[0].state === 'dead' ? 'lost' : null;
  if (m === 'rush') return H.left <= 0 ? (H.score >= 10 ? 'won' : 'lost') : null;
  if (m === 'onelife') return H.score >= H.goal ? 'won' : allOut || H.left <= 0 ? 'lost' : null;
  if (H.score >= H.goal) return 'won';
  return H.left <= 0 || (H.final && allOut) ? 'lost' : null;
}
const API = { LIST, TWISTS, KING, KING_R, today, twistOf, setup, step, result, another };
if (typeof module !== 'undefined') module.exports = API; else root.Modes = API;
})(typeof window !== 'undefined' ? window : globalThis);
