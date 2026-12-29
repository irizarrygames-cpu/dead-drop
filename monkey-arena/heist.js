/* Banana heist: one giant gorilla guards a pile of bananas, a troop of chimps steals them. The rules,
   the gorilla's brain, the computer chimps and what they say. No DOM, the test plays whole matches in Node.
   Every chimp, you included, moves with the very same physics (core.js); a bot just presses the buttons. */
(function (root) {
'use strict';
const A = typeof module !== 'undefined' ? require('./core.js') : root.Arena;
const { ITEMS, TOOLS } = typeof module !== 'undefined' ? require('./items.js') : root.Items;
const Modes = typeof module !== 'undefined' ? require('./modes.js') : root.Modes;
const Features = typeof module !== 'undefined' ? require('./features.js') : root.Features;
const Obstacles = typeof module !== 'undefined' ? require('./obstacles.js') : root.Obstacles;
const Clean = typeof module !== 'undefined' ? require('./chatfilter.js') : root.Clean;
const RULES = { goal: 10, time: 240, final: 60, respawn: 6, homeR: 7, pileR: 3.2, leash: 46, size: 4.3, walk: 9.7, run: 14.2, turn: 4.2, pry: 1.625, rest: 0.95, carry: 11.9, again: 4 };
/* a person's gorilla: every attack has its own recovery and costs breath. Breath comes back fast on the move and
   slowly standing still, and swinging again without having moved costs much more. */
const GAP = 0.8;          /* after any blow, at least this long before the next one */
const GKEYS = { cd: { swat: 1.6, slam: 2, grab: 6.4, spin: 9, leap: 8, roar: 28, rock: 22, clap: 24, charge: 26, mud: 30 }, cost: { swat: 9, slam: 16, grab: 24, spin: 34, leap: 22, roar: 0, rock: 40, clap: 42, charge: 44 }, rest: 5, move: 16, planted: 1.6, walk: 3.5 };
/* he may not camp the bananas: after `stay` seconds in the circle he is blown out of it. The count only starts again
   once he has been outside for `away` seconds. */
const FAR = 2.45;          /* every blow of his sends a chimp three times as far */
const RING = { r: 11, stay: 15, away: 3, air: 1.1, land: 31, daze: 0.9 };
/* supply drops: every so often crates fall near the players. Walk into one and its power is yours at once */
const DROP = { first: 10, every: 20, fall: 1.6, life: 38, near: 9, far: 22, pry: 0.9, smash: 0.7 };          /* pry, smash: how long it takes to get one open */
const SLOTS = 4, PICK = 15;          /* seconds to choose your two tools */
const POOL = { c: ITEMS.map((it, i) => (it.side === 'c' && !it.tool ? i : -1)).filter(i => i >= 0), g: ITEMS.map((it, i) => (it.side === 'g' && !it.tool ? i : -1)).filter(i => i >= 0) };          /* what crates can hold: never the belt tools */
const FIRST = ITEMS.map((it, i) => (i < 200 && it.side === 'c' && !it.fx.some(f => f[0] === 'lucky') ? i : -1)).filter(i => i >= 0);          /* what a lucky coin can turn up */
/* what someone (chimp or gorilla) has of an effect right now: its strength, or `none` */
const val = (who, key, none) => { if (who.power === null || who.power === undefined) return none; const it = ITEMS[who.power]; if (!it) return none; for (const f of it.fx) if (f[0] === key) return f[1]; return none; };
const has = (who, key) => val(who, key, 0) !== 0;
const big = (g, key) => Math.max(val(g, key, 1), val(g, 'giant', 1), g.big || 1);
/* an item by number, or the plain middle one of an effect by name */
const itemOf = (side, kind) => (typeof kind === 'number' ? kind : ITEMS.findIndex((it, i) => it.side === side && it.fx.length === 1 && it.fx[0][0] === kind && i % 3 === 1));
/* a person's gorilla swings faster than the computer's and keeps walking while he does it.
   Left click runs through swipe, backhand, double pound; right click through rock, three rocks, great slam. */
const PWIND = { swat: 0.24, pound: 0.3, slam: 0.55, grab: 0.34, spin: 0.42, leap: 0.45, roar: 1.3, rock: 0.45, clap: 0.6, charge: 0.6 };
const PACE = { swat: 0.85, slam: 0.45, grab: 0.55, spin: 0.85, rock: 0.7, clap: 0.45, roar: 0.35 };
const windOf = g => (g.player ? (g.state === 'slam' && g.v === 2 ? PWIND.pound : PWIND[g.state]) : WIND[g.state]) || 0;
/* what the owner of a room can change. Anything odd falls back to the usual game */
const CHOICES = { goal: [5, 10, 15, 20], time: [120, 240, 360, 480], crates: [1, 0] };
const rulesOf = o => ({ goal: o && CHOICES.goal.includes(o.goal) ? o.goal : RULES.goal, time: o && CHOICES.time.includes(o.time) ? o.time : RULES.time, season: o && ['winter', 'spring', 'summer', 'autumn'].includes(o.season) ? o.season : null, game: o && ['ball', 'hunt'].includes(o.game) ? o.game : null, lively: o && o.lively ? 1 : 0, build: o && o.build ? o.build : null, mode: o && Modes.LIST.some(m => m.id === o.mode) ? o.mode : null, level: o && (o.level === 0 || o.level === 2) ? o.level : 1, pick: o && o.pick ? 1 : 0, crates: o && o.crates === 0 ? 0 : 1, fill: o && o.fill === 0 ? 0 : 1, power: o && o.power === 2 ? 2 : 1 });          /* fill 0: online, only the people who are there */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const faceTo = (from, to) => Math.atan2(-(to[0] - from[0]), -(to[2] - from[2]));
const ahead = (face, d) => [-Math.sin(face) * d, -Math.cos(face) * d];

/* ---------- the computer chimps: who they are and how they talk ---------- */
const CREW = [
  { name: 'mikey', col: '#ff7a5c', pants: [0.62, 0.1, 0.08], style: 'bold', react: 0.3, dodge: 0.55, chatty: 0.9 },
  { name: 'sofia', col: '#6fd3ff', pants: [0.08, 0.36, 0.62], style: 'sneaky', react: 0.38, dodge: 0.65, chatty: 0.6 },
  { name: 'jj', col: '#9dff6a', pants: [0.14, 0.45, 0.12], style: 'helper', react: 0.34, dodge: 0.6, chatty: 0.75 },
  { name: 'tbone', col: '#ffa45c', pants: [0.62, 0.3, 0.04], style: 'bold', react: 0.33, dodge: 0.55, chatty: 0.7 }
];
/* four more for the eight-chimp game */
const MORE = [['nico', '#7affd6'], ['ruby', '#ff6ab0'], ['max', '#b0b8ff'], ['zoe', '#ffd87a']].map(([name, col], i) => ({ name, col, pants: CREW[i].pants, style: CREW[i].style, react: CREW[i].react + 0.02, dodge: CREW[i].dodge, chatty: 0.3 }));
/* who gets to be the gorilla. Everyone is in the draw; the longer a person has gone without it, the better their odds.
   list: [{ name, bot, since }] */
function odds(list) { const w = list.map(e => e.bot ? 0.6 : 1 + 0.75 * Math.min(8, e.since || 0)), sum = w.reduce((a, b) => a + b, 0); return w.map(v => v / sum); }
function pickGorilla(list, roll) { const o = odds(list); let at = roll === undefined ? Math.random() : roll; for (let i = 0; i < o.length; i++) { at -= o[i]; if (at <= 0) return i; } return o.length - 1; }
const LINES = {
  start: ['lets do this', 'split up', 'lets get this bread. i mean banana', 'ok dont die this time', 'im going left', 'who wants to be the bait lol', 'quiet.. hes right there', 'ez bananas', 'bro hes HUGE'],
  grab: ['mine now', 'got one', 'banana secured', 'coming home with it', 'got it got it got it', 'cover me', 'dont look at me dont look at me'],
  chased: ['not the face', 'HES ON ME', 'help help help', 'why is it always me', 'AAAA', 'get him off me', 'he picked me bro', 'RUNNING'],
  swat: ['i saw stars', 'OW', 'BRO', 'i can see my house from here', 'WHEEEE', 'that was personal', 'my banana!!', 'he smacked me into next week'],
  squash: ['flat as a pancake', 'im dead lmao', 'he sat on me basically', 'rip me', 'nah that was lag', 'i got flattened', 'tell my story', 'ok that one was my fault'],
  grabbed: ['HES HOLDING ME', 'put me DOWN', 'help hes looking at me', 'his breath stinks', 'no no no not the throw'],
  back: ['i am fine. mostly', 'im back', 'ok round two', 'did yall miss me', 'revenge time'],
  score: ['easy one', 'who is next', 'BANKED', 'thats one more', 'too easy', 'lets gooo', 'yesss'],
  yourScore: ['W', 'nice one', 'ok youre cracked', 'clutch', 'carry us', 'sheeesh'],
  yourDown: ['nooo', 'bro 💀', 'i saw that', 'we lost a good one', 'you good?', 'he got you bad'],
  friendDown: ['rip', 'lmaooo', 'focus up', 'not again', 'who fed the gorilla'],
  roar: ['my ears', 'he sees us', 'uh oh', 'dont move', 'hes mad now', 'yeah thats not good'],
  bait: ['hey ugly over here', 'ill distract him, GO', 'come get me big boy', 'im bait, take the bananas', 'YOO look at me'],
  last: ['last minute no respawns. dont die', 'ONE LIFE now be careful', 'final minute lock in'],
  close: ['one more push', 'two more!!', 'we almost got this', 'dont choke now'],
  win: ['best heist ever', 'GGGGG', 'WE DID IT', 'ez clap', 'he can keep the rest', 'best heist ever'],
  lose: ['we go again', 'gg', 'we were so close', 'run it back', 'that gorilla is hacking', 'rematch rn'],
  follow: ['ok following you', 'right behind you', 'lead the way'], distract: ['say less, im on it', 'ok ill bait him', 'watch this'],
  rush: ['GOING', 'rushing', 'all in!!'], wait: ['ok waiting', 'holding', 'fine but hurry'], help: ['omw', 'coming', 'hang on'],
  hi: ['yo', 'heyy', 'sup', 'hi hi'], thanks: ['np', 'ofc', 'u owe me a banana'], praise: ['ty ty', 'i know', 'aw thx'], rude: ['rude', 'ok buddy', 'you first then'],
  lol: ['LMAO', 'fr', '💀💀'], where: ['pile is in the middle, hideout has the flag', 'follow the arrows bro', 'middle. where the giant angry guy is'],
  taunt: ['come get us big guy', 'you cant catch me', 'nice try', 'slow monkey detected', 'banana tax'],
  what: ['huh', 'wdym', 'focus on the bananas', 'ye', 'idk man just grab bananas', 'true']
};
/* with strangers everyone has only the quick phrases, so the computer keeps to them too */
const QUICKLY = { start: 'go go go', grab: 'go go go', rush: 'go go go', score: 'go go go', close: 'go go go', last: 'wait', wait: 'wait', roar: 'wait', chased: 'help', grabbed: 'help', squash: 'lol', follow: 'follow me', bait: 'distract him', distract: 'distract him', help: 'follow me' };
/* what you typed -> what they understand */
const HEARD = [
  [/\b(follow|come with|with me|on me)\b/i, 'follow'], [/\b(distract|bait|aggro|pull him|lure)\b/i, 'distract'],
  [/\b(go|rush|now|push|all in|steal)\b/i, 'rush'], [/\b(wait|hold|stop|hide|chill)\b/i, 'wait'], [/\b(help|save|sos)\b/i, 'help'],
  [/\b(hi|hey|yo|sup|hello)\b/i, 'hi'], [/\b(thanks|thx|ty)\b/i, 'thanks'], [/\b(nice|gg|good|great|w)\b/i, 'praise'],
  [/\b(bad|noob|trash|suck)\w*/i, 'rude'], [/\b(lol|lmao|haha)\w*/i, 'lol'], [/\b(where|how|what do)\b/i, 'where']
];

/* humans: the friends playing, [{ seat, name, local, remote }]; computer chimps fill the other seats */
/* gorilla: who plays him: { name, bot } for the computer, { name, local } or { name, remote } for a person */
function createMatch(seed, theme, humans, gorilla, cast, custom) {
  const set = rulesOf(custom);          /* cast: names for the computer chimps in a match with strangers, who then only use the quick phrases */
  gorilla = gorilla || { name: 'GORILLA', bot: true };
  if (gorilla.bot && !(custom && custom.goal)) { set.goal = SMART[set.level].goal; set.time = SMART[set.level].time; }          /* against the computer the difficulty sets the clock too */
  humans = humans && (humans.length || !gorilla.bot) ? humans : [{ seat: 0, name: 'you', local: true }];
  const stand = cast && cast.filter(c => c.name !== gorilla.name);
  const crew = (set.mode === 'double' || set.mode === 'hide' || set.mode === 'seek' ? CREW.concat(MORE) : CREW).filter(c => c.name !== gorilla.name).map((c, k) => (stand && stand[k] ? Object.assign({}, c, { name: stand[k].name, chimp: stand[k].chimp }) : c));
  const R = A.rng(seed * 7919 + 13), turn = R() * TAU, ang = /~h\d+$/.test(theme) ? Math.PI / 2 : turn;          /* a hand-built stage keeps its house in one place */
  const home = { x: Math.cos(ang) * 80, z: Math.sin(ang) * 80 };
  const L = A.makeMap(seed, theme, [{ x: 0, z: 0, r: 27 }, { x: home.x, z: home.z, r: 13 }]);
  set.lively = 0; house(L, home);
  const gy = (x, z) => A.height(L, x, z);
  L.heist = [home.x, 0, home.z];
  const H = { mode: set.mode, power: set.power, L, seed, lastAt: Math.min(RULES.final, Math.round(set.time * 0.3)), level: set.level, quick: !!cast, crates: [], litter: [], decoys: [], things: [], thingId: 0, hushT: 0, butterT: 0, butter: 1, sleepT: 0, sleep: 0, chillT: 0, dropT: set.crates ? DROP.first : Infinity, crateId: 0, t: 0, left: set.time, goal: set.goal, hold: set.pick ? PICK : 0, phase: 'play', score: 0, ready: 0, events: [], out: [], chat: [], queue: [], loose: [], final: false,
    home: [home.x, gy(home.x, home.z), home.z], pile: [0, gy(0, 0), 0], rand: R, chimps: [],
    gorilla: { pos: [0, gy(0, 6), 6], vel: [0, 0, 0], face: faceTo([0, 0, 6], [home.x, 0, home.z]), state: 'guard', t: 0, cool: 2.5, roarCool: 14, leapCool: 8, target: null, held: null, stride: 0, mark: null, patrol: 0, alert: 0, hit: false, mad: 0 } };
  const spawn = i => { const x = home.x + Math.cos(i * 1.7) * 3, z = home.z + Math.sin(i * 1.7) * 3; return [x, gy(x, z), z]; };
  const YOURS = ['#ffe14a', '#ff9ad5', '#c9a6ff', '#ffb04a'], PANTS = [[0.11, 0.12, 0.19], [0.52, 0.08, 0.4], [0.3, 0.14, 0.55], [0.6, 0.32, 0.03]];
  let bots = 0;
  const places = set.mode === 'double' ? 8 : set.mode === 'hide' || set.mode === 'seek' ? 6 :          /* hide and seek wants a crowd */ set.fill ? 4 : Math.max(1, Math.min(4, humans.length));
  for (let i = 0; i < places; i++) {
    const h = humans.find(q => q.seat === i), c = h ? { name: h.name, col: YOURS[i], pants: PANTS[i], player: true, remote: !h.local, chatty: 0 } : crew[bots++];
    const chimp = Object.assign({ id: i, G: { L, t: 0, events: [], p: A.newPlayer(spawn(i)) }, spawn: spawn(i), state: 'alive', carry: false, respawn: 0, mash: 0, pry: 0, score: 0, hits: 0, deaths: 0, immune: 0, inv: [], tools: [], toolCd: [0, 0], useT: 0, power: null, powerT: 0, grabHeld: false, tossHeld: false }, c);
    chimp.G.p.face = faceTo(chimp.spawn, H.pile);
    brain(H, chimp);
    H.chimps.push(chimp);
  }
  if (L.mountain && !(custom && custom.time) && !(gorilla.bot && !(custom && custom.goal))) { H.left = Math.min(260, H.left * 1.5); H.lastAt = Math.min(RULES.final, Math.round(H.left * 0.3)); }
  H.boulders = []; H.nextBoulder = 9; H.mud = null; H.mudNext = Infinity; H.hides = hidingPlaces(L, seed, home); H.goldT = 20; H.props = boulders(L, seed, home); H.felled = []; H.gorilla.prop = null; H.gorilla.rageT = 0;
  H.gorilla.name = gorilla.name; H.gorilla.player = !gorilla.bot; H.gorilla.remote = !!gorilla.remote; H.gorilla.input = {}; H.gorilla.was = {}; Object.assign(H.gorilla, { stam: 100, cds: { swat: 0, slam: 0, grab: 0, spin: 0, leap: 0, roar: 0, rock: 0, clap: 0, charge: 0, mud: 0 }, walked: 99, denied: 0, special: 15, camp: 0, outside: 0, leaving: false, tools: [], toolCd: [0, 0], inv: [], useT: 0, power: null, powerT: 0, blind: 0, mud: 1, mudT: 0, v: 0, combo: 0, comboT: 0, heavy: 0, queued: null, queuedT: 0, turbo: 0, rage: 0, xray: 0 });
  H.gorillas = [H.gorilla]; H.season = set.season; H.game = set.game || (set.season === 'winter' || set.season === 'summer' ? 'ball' : set.season === 'spring' ? 'hunt' : null); H.balls = []; Modes.setup(H, A);
  if (set.build) { Features.custom(H, set.build); H.props.push({ x: 0, y: -99, z: 0, kind: 'log', away: 1e9 }); H.gorilla.prop = null; }
  else if (set.lively) Features.build(H);
  else { L.pads = []; L.zips = []; L.vines = []; H.tunnels = []; H.bridges = []; H.event = null; }
  H.obs = set.build || set.mode === 'hide' || set.mode === 'seek' || set.mode === 'tutorial' ? [] : Obstacles.place(L, seed, H.home);
  if (H.obs.length) { const near = q => H.obs.some(o => Math.hypot((q[0] !== undefined ? q[0] : q.x) - o.x, (q[2] !== undefined ? q[2] : q.z) - o.z) < Obstacles.ROOM[o.k]); H.hides = H.hides.filter(q => !near(q)); }
  H.eggs = H.game === 'hunt' && !set.mode ? eggs(H.L, seed, home) : [];
  talk(H, bot(H), 'start', 1, 1.2); talk(H, bot(H), 'start', 0.7, 3.4);
  return H;
}

function brain(H, chimp) { chimp.bot = { think: H.rand() * 0.2, input: { mx: 0, mz: 0, yaw: chimp.G.p.face }, order: null, orderT: 0, stuck: 0, side: H.rand() < 0.5 ? -1 : 1, sideT: 0, seen: 0, dodged: false, mood: 'fetch', hop: 1 + H.rand() * 4, orbit: H.rand() * TAU, quiet: 0 }; }
/* one of the computer chimps, at random (nobody, when four friends are playing) */
function bot(H) { const list = H.chimps.filter(c => !c.player); return list.length ? list[(H.rand() * list.length) | 0] : null; }
/* a friend left: a computer takes over their chimp where it stands */
/* the chimps' house: the door side faces the bananas. Solid walls, an open wide doorway and a roof to stand on */
const HOUSE = 6.5;
function house(L, home) {
  const y = A.height(L, home.x, home.z), ax = Math.abs(home.x) > Math.abs(home.z), s = ax ? -Math.sign(home.x) : -Math.sign(home.z);
  const box = (u0, u1, v0, v1, y0, y1, kind) => {          /* u runs towards the door, v across it */
    const a = home[ax ? 'x' : 'z'] + Math.min(u0 * s, u1 * s), b = home[ax ? 'x' : 'z'] + Math.max(u0 * s, u1 * s), c = home[ax ? 'z' : 'x'] + v0, d = home[ax ? 'z' : 'x'] + v1;
    L.boxes.push(ax ? { x0: a, x1: b, z0: c, z1: d, y0, y1, kind } : { x0: c, x1: d, z0: a, z1: b, y0, y1, kind });
  };
  const W = HOUSE, top = y + 6;
  box(-W, -W + 0.8, -W, W, y - 3, top, 'house');          /* back */
  box(-W + 0.8, W, -W, -W + 0.8, y - 3, top, 'house'); box(-W + 0.8, W, W - 0.8, W, y - 3, top, 'house');          /* sides */
  box(W - 0.8, W, -W + 0.8, -3.6, y - 3, top, 'house'); box(W - 0.8, W, 3.6, W - 0.8, y - 3, top, 'house');          /* beside the door */
  box(-W - 0.8, W + 0.8, -W - 0.8, W + 0.8, top, top + 0.8, 'roof');
}
/* ---------- the gorilla's mountain: boulders roll down it, and it can slide ---------- */
const BOULDER_LIFE = 11;
/* one step of a rolling boulder: it gathers speed down the slope. The screens use this too, so they all see the same */
function rollStep(L, b, dt) {
  const e = 1, sx = (A.height(L, b.x + e, b.z) - A.height(L, b.x - e, b.z)) / 2, sz = (A.height(L, b.x, b.z + e) - A.height(L, b.x, b.z - e)) / 2;
  b.vx -= (sx * 26 + b.vx * 0.22) * dt; b.vz -= (sz * 26 + b.vz * 0.22) * dt;
  const sp = Math.hypot(b.vx, b.vz); if (sp > 24) { b.vx *= 24 / sp; b.vz *= 24 / sp; }
  b.x += b.vx * dt; b.z += b.vz * dt; const gy = A.height(L, b.x, b.z) + 1.1;
  b.vy -= 30 * dt; b.y += b.vy * dt; if (b.y <= gy) { b.vy = b.vy < -5 ? -b.vy * 0.35 : 0; b.y = gy; }
  b.t += dt;
  return b.t < BOULDER_LIFE && Math.abs(b.x) < A.HALF - 2 && Math.abs(b.z) < A.HALF - 2;
}
function rollBoulder(H, from, face) {
  if (H.boulders.length >= 7) return;
  const f = ahead(face, 1), b = { x: from[0] + f[0] * 4, z: from[2] + f[1] * 4, y: A.height(H.L, from[0] + f[0] * 4, from[2] + f[1] * 4) + 3, vx: f[0] * 12, vz: f[1] * 12, vy: 3, t: 0, hit: [] };
  H.boulders.push(b); H.events.push({ k: 'roll', b: [b.x, b.y, b.z, b.vx, b.vy, b.vz] });
}
const inHouse = (H, p) => Math.hypot(p[0] - H.home[0], p[2] - H.home[2]) < 8;
function stepMountain(H, dt) {
  if (!H.L.mountain) return;
  const g = H.gorilla;
  for (let i = H.boulders.length - 1; i >= 0; i--) {
    const b = H.boulders[i]; if (!rollStep(H.L, b, dt)) { H.boulders.splice(i, 1); continue; }
    const sp = Math.hypot(b.vx, b.vz); if (sp < 6) continue;
    for (const c of H.chimps) { if (!hittable(c) || b.hit.includes(c.id) || inHouse(H, c.G.p.pos)) continue; const p = c.G.p.pos;
      if (Math.hypot(p[0] - b.x, p[2] - b.z) < 2.1 && p[1] < b.y + 0.9 && p[1] > b.y - 3.2) { b.hit.push(c.id); smack(H, c, b.vx / sp, b.vz / sp, 22, 11); } }          /* jump it and it rolls under you */
  }
  /* a computer gorilla bowls them down at whoever is climbing */
  if (!g.player && H.t > H.nextBoulder && ['guard', 'chase'].includes(g.state)) {
    const below = H.chimps.filter(c => c.state === 'alive' && !inHouse(H, c.G.p.pos) && Math.hypot(c.G.p.pos[0], c.G.p.pos[2]) > 18);
    if (below.length) { const c = below[H.rand() * below.length | 0]; rollBoulder(H, g.pos, faceTo(g.pos, c.G.p.pos) + (H.rand() - 0.5) * 0.25); }
    H.nextBoulder = H.t + 4.5 + H.rand() * 3;
  }
  /* the first banana to leave the pile brings the mountain down, and it keeps coming */
  if (H.mudNext !== Infinity && H.t > H.mudNext) { H.mud = { front: 14, hit: [] }; H.mudNext = H.t + 60; H.events.push({ k: 'mudslide' }); }
  if (H.mud) {
    H.mud.front += 11 * dt;
    for (const c of H.chimps) { if (!hittable(c) || H.mud.hit.includes(c.id) || inHouse(H, c.G.p.pos)) continue; const p = c.G.p.pos, d = Math.hypot(p[0], p[2]) || 1;
      if (Math.abs(d - H.mud.front) < 1.4 && p[1] - A.height(H.L, p[0], p[2]) < 0.9) { H.mud.hit.push(c.id); launch(H, c, p[0] / d * 20, 7, p[2] / d * 20, 0.8); } }
    if (H.mud.front > 88) H.mud = null;
  }
}
function takeOver(H, seat) { const c = H.chimps[seat]; if (!c) return; Object.assign(c, { player: false, remote: false, style: 'helper', react: 0.35, dodge: 0.6, chatty: 0.6 }); brain(H, c); }
/* throw a chimp about. A friend's screen moves their own monkey, so they are told as well */
function launch(H, c, vx, vy, vz, time) { A.fling(c.G, vx, vy, vz, time); c.immune = time + 0.15; if (c.remote) H.out.push({ to: c.id, k: 'fling', v: [vx, vy, vz], time }); }

/* ---------- the obstacles: they hit whoever is in the way, chimp or gorilla ---------- */
function stepObstacles(H, dt) {
  if (!H.obs || !H.obs.length) return;
  const T = Obstacles;
  for (const c of H.chimps) {
    c.obsT = Math.max(0, (c.obsT || 0) - dt); const p = c.G.p;
    if (c.state !== 'alive' || c.obsT > 0 || c.immune > 0 || p.roll >= 0.1 || c.safe || c.hidden) continue;
    for (const o of H.obs) {
      if (o.k === 'honey') continue; const hit = T.touches(H.L, o, H.t, p.pos); if (!hit) continue;
      c.obsT = c.player ? 4 : 22;          /* the computer ones get longer before anything can catch them again: flying all match, they never got a banana home */
      /* a hit sends you across the map, like one of his punches: about ninety metres, with no say in it until you come down */
      if (o.k === 'fan' || o.k === 'geyser') { const v = Math.hypot(p.vel[0], p.vel[2]), dx = v > 1 ? p.vel[0] / v : -Math.sin(p.face), dz = v > 1 ? p.vel[2] / v : -Math.cos(p.face); launch(H, c, dx * 46, 38, dz * 46, 2.6); }          /* the way you were going, banana and all */
      else if (!shielded(H, c)) { const [out, up] = o.k === 'bumper' ? [60, 28] : o.k === 'stomper' ? [48, 34] : [55, 31]; const d = Math.hypot(p.pos[0] - o.x, p.pos[2] - o.z) || 1, dx = hit.dx || (p.pos[0] - o.x) / d, dz = hit.dz || (p.pos[2] - o.z) / d; launch(H, c, dx * out, up, dz * out, 2.4); }
      H.events.push({ k: 'bonked', id: c.id, o: o.k, pos: p.pos.slice() });
      break;
    }
  }
  for (const g of H.gorillas) {
    g.obsT = Math.max(0, (g.obsT || 0) - dt);
    if (g.obsT > 0 || g.state === 'flung' || g.state === 'leap') continue;
    for (const o of H.obs) {
      if (o.k === 'fan' || o.k === 'geyser') continue;          /* he is far too heavy */
      const hit = T.touches(H.L, o, H.t, g.pos, true); if (!hit) continue;
      if (o.k === 'honey') { g.mud = Math.min(g.mud || 1, 0.7); g.mudT = Math.max(g.mudT || 0, 0.3); continue; }
      g.obsT = 10;
      /* he goes flying too. Never further out than he is allowed to walk, or he would jump back when he landed */
      { let x = g.pos[0] + hit.dx * 70, z = g.pos[2] + hit.dz * 70; const far = Math.hypot(x, z), k = Math.min(1, 44 / (far || 1)); x *= k; z *= k;
        if (g.held !== null) { H.chimps[g.held].state = 'alive'; g.held = null; }
        setState(g, 'flung'); g.from = g.pos.slice(); g.mark = { x, z, r: 0, core: 0 }; g.vel = [0, 0, 0]; g.target = null; }
      H.events.push({ k: 'oof', o: o.k, pos: g.pos.slice() });
      break;
    }
  }
}
/* ---------- chat ---------- */
function talk(H, c, key, chance, delay) {
  if (!c || c.player) return;
  if (H.rand() > (chance === undefined ? 1 : chance) * c.chatty) return;
  if (H.queue.filter(m => m.who === c.name).length || (H.t < c.bot.quiet && key !== 'win' && key !== 'lose')) return;
  const list = H.quick ? [QUICKLY[key] || 'lol'] : LINES[key]; let text = list[(H.rand() * list.length) | 0];
  const line = text;
  if (!H.quick && H.rand() < 0.08 && text.length > 5) { const i = 1 + ((H.rand() * (text.length - 3)) | 0); text = text.slice(0, i) + text[i + 1] + text[i] + text.slice(i + 2); }          /* fat fingers */
  c.bot.quiet = H.t + 5 + H.rand() * 5;
  H.queue.push({ at: H.t + (delay || 0.5 + H.rand() * 1.1) + text.length * 0.02, who: c.name, col: c.col, text, line, id: c.id });
}
function post(H, who, col, text, id, line) { H.chat.push({ who, col, text, id, line, at: H.t }); if (H.chat.length > 40) H.chat.shift(); H.events.push({ k: 'chat', id }); }
/* you say something: it shows up, and somebody answers (and may do what you asked) */
function say(H, text, id) {
  { const ok = Clean.clean(text); if (!ok.ok) return false; text = ok.text; }          /* nothing rude or personal gets said */
  id = id || 0; const me = H.chimps[id];
  if (!me) {          /* the gorilla is talking: they talk back */
    const words = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 70); if (!words) return;
    post(H, H.gorilla.name, '#ff6a4a', words, -1); const c = bot(H); if (c) { c.bot.quiet = 0; talk(H, c, H.rand() < 0.5 ? 'taunt' : 'rude', 9, 0.8 + H.rand()); } return;
  }
  text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 70); if (!text) return;
  post(H, me.name, me.col, text, id);
  const heard = (HEARD.find(([re]) => re.test(text)) || [0, 'what'])[1], alive = H.chimps.filter(c => !c.player && c.state === 'alive');
  if (!alive.length) return;
  alive.sort((a, b) => dist(a.G.p.pos, me.G.p.pos) - dist(b.G.p.pos, me.G.p.pos));
  const order = c => { c.bot.order = heard === 'help' ? 'distract' : heard; c.bot.orderT = H.t + (heard === 'wait' ? 7 : 14); };
  let answer = alive[0];
  if (heard === 'follow' || heard === 'rush' || heard === 'wait') alive.forEach(order);
  else if (heard === 'distract' || heard === 'help') { answer = alive.find(c => !c.carry) || alive[0]; order(answer); }
  else answer = alive[(H.rand() * alive.length) | 0];
  answer.bot.quiet = 0; H.queue = H.queue.filter(m => m.who !== answer.name); talk(H, answer, heard, 9, 0.7 + H.rand() * 0.8);
}

/* ---------- bananas ---------- */
function drop(H, c, fly) {
  if (!c.carry) return;
  const clever = smart(H); if (clever && clever.back && !fly) { lose(H, c); return; }          /* he snatches it straight back to the pile */
  c.carry = false;
  const p = c.G.p.pos; H.loose.push({ pos: [p[0], p[1] + 0.9, p[2]], vel: fly || [(H.rand() - 0.5) * 7, 6, (H.rand() - 0.5) * 7], t: 0, by: c.id, gold: !!c.gold }); c.gold = false;
  H.events.push({ k: 'drop', id: c.id });
}
/* he gets it back: a swatted banana flies home to the pile */
function lose(H, c) { if (!c.carry) return; c.carry = false; c.gold = false; H.events.push({ k: 'returned', id: c.id }); }
function stepLoose(H, dt) {
  for (let i = H.loose.length - 1; i >= 0; i--) {
    const b = H.loose[i]; b.t += dt;
    const floor = Math.max(A.floorAt(H.L, b.pos[0], b.pos[2], b.pos[1]).y, H.L.lava === null ? -99 : H.L.lava) + 0.25;
    b.vel[1] -= 20 * dt; for (let k = 0; k < 3; k++) b.pos[k] += b.vel[k] * dt;
    b.pos[0] = clamp(b.pos[0], -A.HALF + 1, A.HALF - 1); b.pos[2] = clamp(b.pos[2], -A.HALF + 1, A.HALF - 1);
    if (b.pos[1] <= floor) { b.pos[1] = floor; b.vel = [b.vel[0] * 0.6, b.vel[1] < -6 ? -b.vel[1] * 0.35 : 0, b.vel[2] * 0.6]; }
    if (b.t > 18) { H.loose.splice(i, 1); H.events.push({ k: 'returned' }); }          /* left lying too long: back on the pile */
  }
}

/* ---------- supply drops ---------- */
function spot(H, from) {          /* open ground a little way off somebody */
  for (let i = 0; i < 40; i++) {
    const a = H.rand() * TAU, d = DROP.near + H.rand() * (DROP.far - DROP.near); let x = from[0] + Math.cos(a) * d, z = from[2] + Math.sin(a) * d;
    x = clamp(x, -A.HALF + 6, A.HALF - 6); z = clamp(z, -A.HALF + 6, A.HALF - 6); const y = A.height(H.L, x, z);
    if (A.floorAt(H.L, x, z, 40).y - y > 0.1 || (H.L.lava !== null && y < H.L.lava + 0.3) || (H.L.water !== null && y < H.L.water) || H.L.cyls.some(c => !c.gone && y < c.y1 && Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue;          /* nor inside a trunk */
    return [x, y, z];
  }
  return [from[0], A.height(H.L, from[0], from[2]), from[2]];
}
function supply(H) {
  const alive = H.chimps.filter(c => c.state === 'alive'), add = (who, pos) => H.crates.push({ id: ++H.crateId, who, pos, age: 0, open: 0, by: null, gold: who === 'c' && H.rand() < 0.1 });
  for (let i = alive.length - 1; i > 0; i--) { const j = H.rand() * (i + 1) | 0; [alive[i], alive[j]] = [alive[j], alive[i]]; }
  alive.slice(0, 2).forEach(c => add('c', spot(H, c.G.p.pos))); add('g', spot(H, H.gorilla.pos));
  H.events.push({ k: 'supply' });
}
const tell = (H, c, set, pos, vel) => { Object.assign(c.G.p, set); if (c.remote) H.out.push({ to: c.id, k: 'power', set, pos, vel }); };
function give(H, c, kind) {
  const id = itemOf('c', kind), it = ITEMS[id], g = H.gorilla; if (!it) return;
  c.power = id; c.powerT = it.t; c.peels = 0;
  for (const [key, v] of it.fx) {
    const p = c.G.p;
    if (key === 'jet') tell(H, c, { jet: it.t });
    if (key === 'speed') tell(H, c, { boost: v, boostT: it.t });
    if (key === 'jump') tell(H, c, { jumpMul: v, jumpT: it.t });
    if (key === 'float') tell(H, c, { gravMul: v, gravT: it.t });
    if (key === 'shield') c.shields = v;
    if (key === 'peel') { c.peels = v; c.peelT = 0.2; }
    if (key === 'decoy') for (let i = 0; i < v; i++) H.decoys.push({ by: c.id, pos: p.pos.slice(), face: H.rand() * TAU, t: it.t || 8, stride: 0 });
    if (key === 'blink') { const f = ahead(p.face, v); const x = clamp(p.pos[0] + f[0], -A.HALF + 3, A.HALF - 3), z = clamp(p.pos[2] + f[1], -A.HALF + 3, A.HALF - 3), pos = [x, Math.max(A.floorAt(H.L, x, z, 40).y, p.pos[1]) + 0.3, z]; p.pos = pos.slice(); tell(H, c, {}, pos); }
    if (key === 'launch') { const f = ahead(p.face, 9), vel = [f[0], v, f[1]]; p.vel = vel.slice(); p.pos[1] += 0.3; p.grounded = false; tell(H, c, {}, null, vel); }
    if (key === 'daze' && dist(g.pos, p.pos) < 45 && !has(g, 'steady') && !(g.sureT > 0) && ['guard', 'chase', 'charge'].includes(g.state)) { setState(g, 'slip'); g.vel = [0, 0, 0]; g.mark = null; g.daze = v; }
    if (key === 'blind' && !has(g, 'steady')) g.blind = it.t;
    if (key === 'mud' && !has(g, 'steady')) { g.mud = v; g.mudT = it.t; }
    if (key === 'climb') tell(H, c, { climbMul: v, climbT: it.t });
    if (key === 'slide') tell(H, c, { slideMul: v, slideT: it.t });
    if (key === 'air') tell(H, c, { airT2: it.t });
    if (key === 'lucky') for (let i = 0; i < v + 1 && c.inv.length < SLOTS; i++) c.inv.push(FIRST[H.rand() * FIRST.length | 0]);
    if (key === 'rally') for (const q of H.chimps) tell(H, q, { boost: v, boostT: it.t });
    if (key === 'time') H.left += v;
    if (key === 'share') for (const q of H.chimps) q.immune = Math.max(q.immune, v);
    if (key.startsWith('make_')) raise(H, 'c', key.slice(5), v, p.pos, p.face, c.id);
  }
  H.events.push({ k: 'power', id: c.id, kind: id, pos: c.G.p.pos.slice() });
}
function empower(H, kind) {
  const id = itemOf('g', kind), it = ITEMS[id], g = H.gorilla; if (!it) return;
  g.power = id; g.powerT = it.t;
  const near = r => H.chimps.filter(c => c.state === 'alive' && !c.safe && dist(c.G.p.pos, g.pos) < r);
  for (const [key, v] of it.fx) {
    if (key === 'traps') for (let i = 0; i < v; i++) { const a = i / v * TAU + H.rand(), d = 4 + H.rand() * 7, x = g.pos[0] + Math.cos(a) * d, z = g.pos[2] + Math.sin(a) * d; H.litter.push({ kind: 'trap', pos: [x, A.height(H.L, x, z), z], t: 28 }); }
    if (key === 'breath') g.stam = 100;
    if (key === 'steady') { g.blind = 0; g.mudT = 0; g.mud = 1; }
    if (key === 'quake') { H.events.push({ k: 'slam', pos: g.pos.slice(), r: v }); for (const c of near(v)) { const d = dist(c.G.p.pos, g.pos) || 1; if (hittable(c)) smack(H, c, (c.G.p.pos[0] - g.pos[0]) / d, (c.G.p.pos[2] - g.pos[2]) / d, 18, 14); } }
    if (key === 'suck') for (const c of near(v)) { const d = dist(c.G.p.pos, g.pos) || 1; if (hittable(c) && !shielded(H, c)) launch(H, c, (g.pos[0] - c.G.p.pos[0]) / d * Math.min(26, d * 2), 9, (g.pos[2] - c.G.p.pos[2]) / d * Math.min(26, d * 2), 0.5); }
    if (key === 'freeze') for (const c of near(v)) if (!shielded(H, c)) tell(H, c, { stuck: 1.7 });
    if (key === 'recall') { H.loose.length = 0; if (v > 1) g.stam = Math.min(100, g.stam + v); H.events.push({ k: 'returned' }); }
    if (key === 'chill') for (const c of H.chimps) tell(H, c, { boost: v, boostT: it.t });
    if (key === 'gale') { H.events.push({ k: 'slam', pos: g.pos.slice(), r: v }); for (const c of near(v)) { const d = dist(c.G.p.pos, g.pos) || 1; if (hittable(c) && !shielded(H, c)) launch(H, c, (c.G.p.pos[0] - g.pos[0]) / d * 30, 14, (c.G.p.pos[2] - g.pos[2]) / d * 30, 0.8); } }
    if (key === 'rush' || key === 'pounce') {          /* a great leap to where he is wanted */
      const t = key === 'rush' ? null : H.chimps.filter(c => c.state === 'alive' && !c.safe).sort((a, b) => (b.carry - a.carry) || dist(a.G.p.pos, g.pos) - dist(b.G.p.pos, g.pos))[0];
      const to = t ? t.G.p.pos : [H.pile[0] + 6, 0, H.pile[2]], k = RULES.leash / Math.max(RULES.leash, Math.hypot(to[0], to[2])), x = to[0] * k, z = to[2] * k;
      g.from = g.pos.slice(); g.mark = { x, z, r: 8, core: 3 }; setState(g, 'leap'); g.t = WIND.leap;
    }
    if (key === 'heavy') for (const c of H.chimps) tell(H, c, { jumpMul: v, jumpT: it.t });
    if (key === 'drift') for (const c of H.chimps) { tell(H, c, { gravMul: v, gravT: it.t }); if (c.state === 'alive' && !c.safe) launch(H, c, 0, 9, 0, 0.2); }
    if (key === 'sticky') for (const c of H.chimps) if (c.carry) tell(H, c, { boost: v, boostT: it.t });
    if (key === 'calm') { for (const k in g.cds) g.cds[k] = 0; g.stam = 100; }
    if (key === 'rattle') for (const c of H.chimps) { c.toolCd[0] = Math.max(c.toolCd[0], v); c.toolCd[1] = Math.max(c.toolCd[1], v); }
    if (key === 'claw') for (const c of near(v)) if (c.carry && !shielded(H, c)) lose(H, c);
    if (key === 'lock') H.ready = Math.max(H.ready, H.t + v);
    if (key === 'drop') for (const c of near(v)) drop(H, c);
    if (key === 'pocket') for (const c of H.chimps) c.inv.splice(0, v);
    if (key === 'hush') H.hushT = v;
    if (key === 'butter') { H.butter = v; H.butterT = it.t; }
    if (key === 'sleep') { H.sleep = v; H.sleepT = it.t; }
    if (key === 'clock') H.left = Math.max(12, H.left - v);
    if (key === 'reclaim') H.score = Math.max(0, H.score - v);
    if (key.startsWith('make_')) raise(H, 'g', key.slice(5), v, g.pos, g.face, -1);
  }
  H.events.push({ k: 'power', id: -1, kind: id, pos: g.pos.slice() });
}
/* two finds that do the same thing melt into the Mega one */
function combine(H, who, id, item) {
  const it = ITEMS[item]; if (it.fx.length !== 1 || it.ammo) return false;
  const key = it.fx[0][0], mega = ITEMS.findIndex(o => o.side === it.side && !o.tool && !o.ammo && o.fx.length === 1 && o.fx[0][0] === key && o.name.startsWith('Mega ')); if (mega < 0) return false;
  const at = who.inv.findIndex(j => j !== mega && ITEMS[j].fx.length === 1 && ITEMS[j].fx[0][0] === key && !ITEMS[j].ammo); if (at < 0) return false;
  who.inv[at] = mega; H.events.push({ k: 'combined', id, item: mega, slot: at + 1 }); return true;
}
/* what a golden crate holds: two of the great ones */
const GREATS = { c: [], g: [] };
ITEMS.forEach((it, i) => { if (it.tier === 2 && !it.tool) GREATS[it.side].push(i); });
function stow(H, who, id, item) { if (combine(H, who, id, item)) return; who.inv.push(item); if (ITEMS[item].ammo) (who.ammo = who.ammo || {})[item] = ((who.ammo || {})[item] || 0) + ITEMS[item].ammo; who.useT = 0.8 + H.rand() * 2.5; H.events.push({ k: 'got', id, item, slot: who.inv.length }); }
/* use what is in one of your four slots. who: a chimp's seat, or -1 for the gorilla */
/* with more than one gorilla about, a chimp's things work on the nearest */
function use(H, who, slot) { return atNearest(H, who, () => use1(H, who, slot)); }
function use1(H, who, slot) {
  const g = H.gorilla, holder = who === -1 ? g : H.chimps[who];
  if (H.phase !== 'play' || !holder || !Number.isInteger(slot) || slot < 0 || slot >= holder.inv.length) return false;
  if (who === -1 ? g.state === 'flung' || g.state === 'slip' : holder.state !== 'alive' || H.hushT > 0) return false;
  const item = holder.inv[slot];
  if (ITEMS[item].ammo) {          /* a weapon stays in its slot until it is empty */
    if (holder.reload > 0 || !fire(H, who, ITEMS[item].fx[0][0].slice(4))) return false;
    holder.reload = 0.6; holder.ammo = holder.ammo || {}; const left = (holder.ammo[item] === undefined ? ITEMS[item].ammo : holder.ammo[item]) - 1; holder.ammo[item] = left;
    if (left <= 0) { holder.inv.splice(slot, 1); delete holder.ammo[item]; }
    return true;
  }
  holder.inv.splice(slot, 1);
  if (who === -1) empower(H, item); else give(H, holder, item);
  return true;
}
/* choosing your two tools. who: a chimp's seat, or -1 for the gorilla */
function choose(H, who, ids) {
  const holder = who === -1 ? H.gorilla : H.chimps[who]; if (!(H.hold > 0) || !holder || !Array.isArray(ids)) return false;
  holder.tools = [...new Set(ids)].filter(i => TOOLS[who === -1 ? 'g' : 'c'].includes(i)).slice(0, 2); return true;
}
/* everyone who has not chosen two gets the rest at random, and the round begins */
function arm(H) {
  for (const [holder, side] of [...H.chimps.map(c => [c, 'c']), [H.gorilla, 'g']]) while (holder.tools.length < 2) { const i = TOOLS[side][H.rand() * TOOLS[side].length | 0]; if (!holder.tools.includes(i)) holder.tools.push(i); }
  H.hold = 0; H.events.push({ k: 'go' });
}
function waiting(H, dt) {
  H.hold -= dt;
  const people = [...H.chimps.filter(c => c.player), ...(H.gorilla.player ? [H.gorilla] : [])];
  if (people.length && people.every(q => q.tools.length === 2)) H.hold = Math.min(H.hold, 0.7);
  if (H.hold <= 0) arm(H);
}
/* with more than one gorilla about, a chimp's things work on the nearest */
function useTool(H, who, n) { return atNearest(H, who, () => useTool1(H, who, n)); }
function useTool1(H, who, n) {
  const g = H.gorilla, holder = who === -1 ? g : H.chimps[who], id = holder && holder.tools[n], it = ITEMS[id];
  if (H.phase !== 'play' || H.hold > 0 || !it || holder.toolCd[n] > 0) return false;
  if (who === -1 ? g.state === 'flung' || g.state === 'slip' : holder.state !== 'alive' || H.hushT > 0) return false;
  if (it.ammo) { if (!fire(H, who, it.fx[0][0].slice(4))) return false; }
  else {
    const before = holder.power, left = holder.powerT;
    if (who === -1) empower(H, id); else give(H, holder, id);
    if (!it.lasts && before !== null) { holder.power = before; holder.powerT = left; }          /* a quick tool does not throw away what you were already holding */
  }
  holder.toolCd[n] = it.cd; const at = who === -1 ? g.pos : holder.G.p.pos; H.events.push({ k: 'tool', id: who, item: id, n, pos: at.slice() }); return true;
}
const REACH = { coconut: 26, boomerang: 38, sling: 30, hammer: 8, rocket: 46, ray: 24, mudgun: 22, pie: 18, cannon: 42, club: 10, lasso: 30, bees: 28, zap: 46 };
/* false when nobody is in reach: then nothing is used up */
function fire(H, who, kind) {
  const g = H.gorilla, reach = REACH[kind];
  if (who !== -1) {
    const c = H.chimps[who], from = c.G.p.pos, d = dist(from, g.pos);
    if (d > reach || g.state === 'flung') { H.events.push({ k: 'far', id: who }); return false; }
    H.events.push({ k: 'shot', pos: [from[0], from[1] + 1.4, from[2]], to: [g.pos[0], g.pos[1] + 4, g.pos[2]] });
    c.G.p.face = faceTo(from, g.pos);
    if (has(g, 'steady')) return true;          /* it bounces off */
    const stun = { coconut: 0.7, boomerang: 0.5, hammer: 1.6, rocket: 1.3 }[kind];
    if (stun && !(g.dizzyT > H.t) && !(g.sureT > 0) && ['guard', 'chase', 'charge', 'swat', 'slam', 'grab', 'spin', 'rock', 'clap'].includes(g.state)) { g.dizzyT = H.t + stun + 2.5; setState(g, 'slip'); g.daze = stun; g.vel = [0, 0, 0]; g.mark = null; H.events.push({ k: 'slipped', pos: g.pos.slice() }); }
    if (kind === 'rocket' && g.state === 'slip') { const q = d || 1; g.pos[0] += (g.pos[0] - from[0]) / q * 7; g.pos[2] += (g.pos[2] - from[2]) / q * 7; around(H); }
    const slow = { sling: [0.6, 2.5], ray: [0.35, 3], mudgun: [0.5, 4] }[kind]; if (slow) { g.mud = slow[0]; g.mudT = slow[1]; }
    if (kind === 'pie') g.blind = Math.max(g.blind, 2.5);
    return true;
  }
  const near = H.chimps.filter(c => hittable(c) && dist(c.G.p.pos, g.pos) < reach).sort((a, b) => dist(a.G.p.pos, g.pos) - dist(b.G.p.pos, g.pos));
  if (!near.length) { H.events.push({ k: 'far', id: -1 }); return false; }
  const t = near[0], to = t.G.p.pos.slice(); g.face = faceTo(g.pos, to);
  H.events.push({ k: 'shot', pos: [g.pos[0], g.pos[1] + 5, g.pos[2]], to: [to[0], to[1] + 1, to[2]] });
  const away = (c, force, up) => { const q = dist(c.G.p.pos, g.pos) || 1; smack(H, c, (c.G.p.pos[0] - g.pos[0]) / q, (c.G.p.pos[2] - g.pos[2]) / q, force, up); };
  if (kind === 'cannon') { H.events.push({ k: 'slam', pos: to, r: 4 }); away(t, 24, 12); }
  if (kind === 'club') for (const c of near) away(c, 22, 14);
  if (kind === 'lasso' && !shielded(H, t)) { drop(H, t); const q = dist(t.G.p.pos, g.pos) || 1; launch(H, t, (g.pos[0] - to[0]) / q * Math.min(28, q * 1.7), 10, (g.pos[2] - to[2]) / q * Math.min(28, q * 1.7), 0.7); }
  if (kind === 'bees') for (const c of near.filter(c => dist(c.G.p.pos, to) < 8)) if (!shielded(H, c)) tell(H, c, { stuck: 1.5 });
  if (kind === 'zap' && !shielded(H, t)) { drop(H, t); tell(H, t, { stuck: 2.2 }); H.events.push({ k: 'trapped', id: t.id, pos: to }); }
  return true;
}
/* ---------- things that get built ---------- */
const SOLID = { wall: 1, tower: 1, rampart: 1 };
/* solid things are part of the land while they last, on every screen */
function atNearest(H, who, fn) {
  const c = who >= 0 && H.gorillas && H.gorillas.length > 1 && H.chimps[who]; if (!c) return fn();
  const was = H.gorilla; let best = H.gorillas[0]; for (const g of H.gorillas) if (dist(c.G.p.pos, g.pos) < dist(c.G.p.pos, best.pos)) best = g;
  H.gorilla = best; try { return fn(); } finally { H.gorilla = was; }
}
function syncBoxes(H) {
  const key = H.things.filter(t => SOLID[t.k]).map(t => t.id).join(); if (key === H.boxKey) return; H.boxKey = key;
  H.L.boxes = H.L.boxes.filter(b => !b.made);
  for (const t of H.things) if (SOLID[t.k]) H.L.boxes.push({ x0: t.pos[0] - t.w, x1: t.pos[0] + t.w, z0: t.pos[2] - t.d, z1: t.pos[2] + t.d, y0: t.pos[1] - 1, y1: t.pos[1] + t.h, kind: H.L.theme === 'city' ? 'building' : 'tower', made: true });
}
function raise(H, side, k, size, from, face, by) {
  if (k === 'crow') { const f = ahead(face, 4); H.decoys.push({ by: Math.max(0, by), pos: [from[0] + f[0], A.height(H.L, from[0] + f[0], from[2] + f[1]), from[2] + f[1]], face, t: 6 + size * 3, stride: 0, still: true }); return; }
  const s = [0.75, 1, 1.45][size - 1] || 1, f = ahead(face, SOLID[k] ? (side === 'g' ? 6 : 4) : ['bounce', 'pad'].includes(k) ? 3 : ['smoke', 'dome', 'fire'].includes(k) ? 0 : side === 'g' ? 6 : 2);
  const x = clamp(from[0] + f[0], -A.HALF + 8, A.HALF - 8), z = clamp(from[2] + f[1], -A.HALF + 8, A.HALF - 8), pos = [x, A.height(H.L, x, z), z];
  const flat = Math.abs(Math.sin(face)) > Math.abs(Math.cos(face)), t = { id: ++H.thingId, k, side, pos, by, cd: 0, age: 0, r: 3, life: 12 + size * 4, w: 0, d: 0, h: 0 };
  t.r = { bounce: 2, pad: 2.6, tar: 4.5, ice: 4, net: 2.6, turret: 20, smoke: 5, dome: 5, mine: 2.4, spikes: 3.2, swamp: 5.5, eye: 14, geyser: 3, magnet: 9, cage: 2.4, bomb: 8, vines: 4, fire: 5 }[k] || 2;
  t.r *= s; if (k === 'turret') t.r = 20;
  if (k === 'wall' || k === 'rampart') { t.w = flat ? 0.7 : 3.5 * s; t.d = flat ? 3.5 * s : 0.7; t.h = 3 + size; }
  if (k === 'tower') { t.w = t.d = 1.4 * s; t.h = 6 + size * 2.5; }
  if (k === 'bomb') t.life = 2.2;
  H.things.push(t); if (H.things.length > 18) H.things.shift(); H.events.push({ k: 'built', pos: pos.slice(), thing: k });
}
function stepThings(H, dt) {
  const g = H.gorilla, awake = () => ['guard', 'chase', 'charge'].includes(g.state) && !has(g, 'steady') && !(g.sureT > 0), dizzy = (secs, pos) => { setState(g, 'slip'); g.daze = secs; g.vel = [0, 0, 0]; g.mark = null; H.events.push({ k: 'slipped', pos: pos.slice() }); };
  for (const c of H.chimps) { c.veil = false; c.lit = false; if (c.bounceCd > 0) c.bounceCd -= dt; if (c.snagCd > 0) c.snagCd -= dt; }
  g.fireT = 0;
  for (let i = H.things.length - 1; i >= 0; i--) {
    const t = H.things[i]; if (!t) continue;          /* a blow this very step may have brought several down */
    t.age += dt; t.cd -= dt;
    if (t.age >= t.life) { H.things.splice(i, 1); if (t.k === 'bomb') shockwave(H, t.pos[0], t.pos[2], t.r * 0.35, t.r); continue; }
    if (t.age < 0.4 || SOLID[t.k]) continue;
    const gd = Math.hypot(g.pos[0] - t.pos[0], g.pos[2] - t.pos[2]), here = H.chimps.filter(c => c.state === 'alive' && Math.hypot(c.G.p.pos[0] - t.pos[0], c.G.p.pos[2] - t.pos[2]) < t.r && Math.abs(c.G.p.pos[1] - t.pos[1]) < 3.5);
    if (t.side === 'c') {
      if (t.k === 'bounce') for (const c of here) if (!(c.bounceCd > 0) && c.G.p.pos[1] - t.pos[1] < 1.2) { c.bounceCd = 1; const p = c.G.p, vel = [p.vel[0], 22, p.vel[2]]; p.vel = vel.slice(); p.pos[1] += 0.3; p.grounded = false; tell(H, c, {}, null, vel); H.events.push({ k: 'boing', pos: t.pos.slice() }); }
      if (t.k === 'pad') for (const c of here) if (!(c.snagCd > 0)) { c.snagCd = 1.2; tell(H, c, { boost: 1.55, boostT: 2.2 }); }
      if (t.k === 'tar' && gd < t.r && !has(g, 'steady')) { g.mud = 0.45; g.mudT = 0.25; }
      if (t.k === 'ice' && gd < t.r && t.cd <= 0 && awake()) { t.cd = 4; dizzy(1.1, t.pos); }
      if (t.k === 'net' && gd < t.r + 1.5 && awake()) { H.things.splice(i, 1); dizzy(2.2, t.pos); }
      if (t.k === 'mine' && gd < t.r + 1.5 && awake()) { H.things.splice(i, 1); H.events.push({ k: 'slam', pos: t.pos.slice(), r: 6 }); dizzy(1.6, t.pos); }
      if (t.k === 'turret' && gd < t.r && t.cd <= 0 && awake()) { t.cd = 3.4; H.events.push({ k: 'shot', pos: [t.pos[0], t.pos[1] + 2.5, t.pos[2]], to: [g.pos[0], g.pos[1] + 4, g.pos[2]] }); dizzy(0.6, g.pos); }
      if (t.k === 'smoke') for (const c of here) c.veil = true;
      if (t.k === 'dome') for (const c of here) c.immune = Math.max(c.immune, 0.15);
    } else {
      if (t.k === 'spikes') for (const c of here) if (hittable(c) && c.G.p.grounded) smack(H, c, Math.sin(t.age * 7), Math.cos(t.age * 7), 11, 12);
      if (t.k === 'swamp') for (const c of here) if (!(c.snagCd > 0)) { c.snagCd = 0.4; tell(H, c, { boost: 0.55, boostT: 0.6 }); }
      if (t.k === 'eye') for (const c of here) c.lit = true;
      if (t.k === 'geyser' && t.cd <= 0 && here.some(hittable)) { t.cd = 2.6; for (const c of here) if (hittable(c) && !shielded(H, c)) { drop(H, c); launch(H, c, 0, 24, 0, 0.9); } H.events.push({ k: 'boing', pos: t.pos.slice() }); }
      if (t.k === 'magnet' && t.cd <= 0) { t.cd = 1.3; for (const c of here) if (hittable(c) && dist(c.G.p.pos, t.pos) > 1.5) { const q = dist(c.G.p.pos, t.pos); launch(H, c, (t.pos[0] - c.G.p.pos[0]) / q * 14, 6, (t.pos[2] - c.G.p.pos[2]) / q * 14, 0.3); } }
      if (t.k === 'cage') { const c = here.find(c => hittable(c) && !c.G.p.stuck); if (c) { H.things.splice(i, 1); if (!shielded(H, c)) { drop(H, c); tell(H, c, { stuck: 2.6 }); H.events.push({ k: 'trapped', id: c.id, pos: c.G.p.pos.slice() }); } } }
      if (t.k === 'vines') for (const c of here) if (hittable(c) && !(c.snagCd > 0)) { c.snagCd = 3.5; tell(H, c, { stuck: 1 }); H.events.push({ k: 'trapped', id: c.id, pos: c.G.p.pos.slice() }); }
      if (t.k === 'fire' && gd < t.r) g.fireT = 1;
    }
  }
  syncBoxes(H);
  H.hushT = Math.max(0, H.hushT - dt); H.butterT = Math.max(0, H.butterT - dt); H.sleepT = Math.max(0, H.sleepT - dt);
}
function stepSupply(H, dt) {
  stepThings(H, dt);
  /* the computer uses what it finds after a moment, like anyone would */
  for (const q of [...H.chimps, H.gorilla]) {
    if (q.reload > 0) q.reload -= dt;
    for (let n = 0; n < 2; n++) if (q.toolCd[n] > 0) q.toolCd[n] -= dt;
    if (!q.player && q.tools.length && H.rand() < dt * 0.2) useTool(H, q === H.gorilla ? -1 : q.id, H.rand() * 2 | 0);
    if (q.player || !q.inv.length || (q.useT -= dt) > 0) continue;
    const who = q === H.gorilla ? -1 : q.id; q.useT = 1.2;
    for (let i = 0; i < q.inv.length; i++) if ((ITEMS[q.inv[i]].ammo || q.power === null) && use(H, who, i)) break;
  }
  const g = H.gorilla;
  H.dropT -= dt; if (H.dropT <= 0) { H.dropT += DROP.every; supply(H); }
  /* a crate has to be pried open: stay by it until it gives. Walk off (or get hit) and you start again */
  for (const c of H.chimps) c.opening = 0; g.opening = 0;
  for (let i = H.crates.length - 1; i >= 0; i--) {
    const b = H.crates[i]; b.age += dt; if (b.age > DROP.life) { H.crates.splice(i, 1); continue; }
    if (b.age < DROP.fall) continue;
    if (b.who === 'c') {
      const at = c => c.state === 'alive' && c.inv.length < SLOTS && c.G.p.hurt <= 0 && !c.opening && Math.hypot(c.G.p.pos[0] - b.pos[0], c.G.p.pos[2] - b.pos[2]) < 2.5 && Math.abs(c.G.p.pos[1] - b.pos[1]) < 3;
      const c = b.by != null && at(H.chimps[b.by]) ? H.chimps[b.by] : H.chimps.find(at);
      if (!c) { b.open = 0; b.by = null; continue; }
      if (b.by !== c.id) { b.by = c.id; b.open = 0; H.events.push({ k: 'prying', pos: b.pos.slice() }); }
      b.open = (b.open || 0) + dt; c.opening = Math.min(1, b.open * val(c, 'open', 1) / DROP.pry);
      if (b.open * val(c, 'open', 1) >= DROP.pry) { H.crates.splice(i, 1); c.opening = 0; const from = b.gold ? GREATS.c : POOL.c, id = from[H.rand() * from.length | 0]; H.events.push({ k: 'opened', pos: b.pos.slice(), id: c.id, who: 'c', item: id }); stow(H, c, c.id, id); if (b.gold) { H.events.push({ k: 'legend', id: c.id, pos: b.pos.slice() }); if (c.inv.length < SLOTS) stow(H, c, c.id, from[H.rand() * from.length | 0]); } }
    } else {
      if (!((g.state === 'guard' || g.state === 'chase') && g.inv.length < SLOTS && Math.hypot(g.pos[0] - b.pos[0], g.pos[2] - b.pos[2]) < 5)) { b.open = 0; continue; }
      if (!b.open) H.events.push({ k: 'prying', pos: b.pos.slice() });
      b.open = (b.open || 0) + dt; g.opening = Math.min(1, b.open / DROP.smash);
      if (b.open >= DROP.smash) { H.crates.splice(i, 1); g.opening = 0; const id = POOL.g[H.rand() * POOL.g.length | 0]; H.events.push({ k: 'opened', pos: b.pos.slice(), id: -1, who: 'g', item: id }); stow(H, g, -1, id); }
    }
  }
  for (const c of H.chimps) {
    if (c.powerT > 0) { c.powerT -= dt; if (c.powerT <= 0 || c.state === 'dead') { c.power = null; c.powerT = 0; c.peels = 0; } }
    if (c.peels > 0 && c.state === 'alive' && c.G.p.grounded && (c.peelT -= dt) <= 0) { c.peelT = 0.8; c.peels--; H.litter.push({ kind: 'peel', pos: c.G.p.pos.slice(), t: 30 }); }
  }
  for (let i = H.litter.length - 1; i >= 0; i--) {
    const q = H.litter[i]; q.t -= dt; if (q.t <= 0) { H.litter.splice(i, 1); continue; }
    if (q.kind === 'peel') {
      if (!has(g, 'steady') && !(g.sureT > 0) && ['guard', 'chase', 'charge'].includes(g.state) && Math.hypot(g.pos[0] - q.pos[0], g.pos[2] - q.pos[2]) < 3 && Math.abs(g.pos[1] - q.pos[1]) < 2) { H.litter.splice(i, 1); setState(g, 'slip'); g.daze = 1.5; g.vel = [0, 0, 0]; g.mark = null; H.events.push({ k: 'slipped', pos: q.pos.slice() }); talk(H, bot(H), 'lol', 0.8); }
    } else {
      const c = H.chimps.find(c => hittable(c) && c.G.p.grounded && Math.hypot(c.G.p.pos[0] - q.pos[0], c.G.p.pos[2] - q.pos[2]) < 1.6 && Math.abs(c.G.p.pos[1] - q.pos[1]) < 1.5);
      if (c) { H.litter.splice(i, 1); if (!shielded(H, c)) { drop(H, c); c.immune = 0; tell(H, c, { stuck: 1.8 }); H.events.push({ k: 'trapped', id: c.id, pos: q.pos.slice() }); } }
    }
  }
  for (let i = H.decoys.length - 1; i >= 0; i--) {
    const d = H.decoys[i]; d.t -= dt;
    const away = Math.atan2(-(d.pos[0] - g.pos[0]), -(d.pos[2] - g.pos[2])) + Math.PI + Math.sin(d.t * 1.7 + i * 2) * 1.1, f = ahead(away, 9);
    if (d.still) { if (d.t <= 0) H.decoys.splice(i, 1); continue; }
    d.face = away; d.pos[0] = clamp(d.pos[0] + f[0] * dt, -A.HALF + 3, A.HALF - 3); d.pos[2] = clamp(d.pos[2] + f[1] * dt, -A.HALF + 3, A.HALF - 3); d.pos[1] = A.height(H.L, d.pos[0], d.pos[2]); d.stride += dt * 9;
    if (d.t <= 0) H.decoys.splice(i, 1);
  }
  g.blind = Math.max(0, g.blind - dt); g.mudT = Math.max(0, g.mudT - dt); if (g.mudT <= 0) g.mud = 1;
  if (g.powerT > 0) {
    g.powerT -= dt;
    if (has(g, 'rage')) { g.stam = 100; for (const k in g.cds) if (k !== 'roar' && k !== 'mud') g.cds[k] = Math.min(g.cds[k], GAP); g.cool = Math.min(g.cool, GAP); }
    if (has(g, 'breath')) g.stam = 100;
    if (has(g, 'trail') && Math.hypot(g.vel[0], g.vel[2]) > 3 && (g.trailT = (g.trailT || 0) - dt) <= 0) { g.trailT = val(g, 'trail', 0.7); H.litter.push({ kind: 'trap', pos: [g.pos[0], A.height(H.L, g.pos[0], g.pos[2]), g.pos[2]], t: 14 }); }
    if (has(g, 'throne')) { g.camp = 0; g.outside = 0; g.leaving = false; }
    if (has(g, 'spring')) g.cds.leap = Math.min(g.cds.leap, 0.6);
    if (has(g, 'stomp') && Math.hypot(g.vel[0], g.vel[2]) > 3 && (g.stompT = (g.stompT || 0) - dt) <= 0) { g.stompT = 1.4; shockwave(H, g.pos[0], g.pos[2], 0, val(g, 'stomp', 6)); }
    if (g.powerT <= 0) { g.power = null; g.powerT = 0; }
  }
}
/* a bubble takes one hit for you */
function shielded(H, c) {
  if (has(c, 'tiny') && H.rand() < val(c, 'tiny', 0)) { c.immune = 0.8; H.events.push({ k: 'missed', id: c.id }); return true; }
  if (!has(c, 'shield') || !(c.shields > 0)) return false;
  c.shields--; if (c.shields <= 0) { c.power = null; c.powerT = 0; } c.immune = 1.4; H.events.push({ k: 'blocked', id: c.id, pos: c.G.p.pos.slice() }); return true; }

/* ---------- getting hurt ---------- */
const hittable = c => c.state === 'alive' && c.G.p.hurt <= 0 && !(c.immune > 0) && c.G.p.roll < 0.1 && !c.safe;
const STRONG = 1.7;          /* against strangers the gorilla is twice the gorilla: this much more force sends you twice as far */
function smack(H, c, dirx, dirz, force, up) {
  if (shielded(H, c)) return;
  const hard = big(H.gorilla, 'force') * (H.power === 2 ? STRONG : 1); force *= hard; up *= Math.sqrt(hard);
  drop(H, c); c.hits++; launch(H, c, dirx * force * FAR, up * 1.3, dirz * force * FAR, 1.85);
  H.events.push({ k: 'smack', id: c.id, pos: c.G.p.pos.slice() });
  if (c.player) talk(H, bot(H), 'yourDown', 0.6); else talk(H, c, 'swat', 0.85, 0.9);
}
function squash(H, c) {
  if (shielded(H, c)) return;
  if (has(c, 'second')) { c.power = null; c.powerT = 0; c.immune = 2; H.events.push({ k: 'blocked', id: c.id, pos: c.G.p.pos.slice() }); return; }
  lose(H, c); c.deaths++; c.state = 'dead'; c.help = 0; { const p = c.G.p.pos, f = A.floorAt(H.L, p[0], p[2], p[1] + 1).y; c.fell = [p[0], Math.max(f, H.L.lava === null ? f : H.L.lava), p[2]]; } c.respawn = H.final ? Infinity : RULES.respawn * (H.power === 2 ? 1.5 : 1) * (smart(H) ? smart(H).respawn : 1) + (H.sleepT > 0 ? H.sleep : 0);
  H.events.push({ k: 'squash', id: c.id, pos: c.G.p.pos.slice() });
  if (c.player) talk(H, bot(H), 'yourDown', 1);
  else { talk(H, c, 'squash', 0.9); talk(H, H.chimps.find(o => !o.player && o !== c && o.state === 'alive'), 'friendDown', 0.45, 2); }
}
/* ---------- the chimps' own tricks ---------- */
/* what a chimp is good at, picked in the locker: 0 all-rounder, 1 fast, 2 strong, 3 sneaky */
const typeOf = c => (c && c.type) || 0;
const carryTop = c => RULES.carry * (typeOf(c) === 2 ? 1.08 : typeOf(c) === 1 ? 1.04 : 1);
const HELP = 1.5, GOLDEN = 45, PEEL = 12;          /* seconds to get a friend up; between golden bananas; between peels */
function hidingPlaces(L, seed, home) {
  const R = A.rng(seed * 31 + 5), out = [];
  for (let i = 0; i < 400 && out.length < 10; i++) {
    const a = R() * TAU, d = 17 + R() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d, y = A.height(L, x, z);
    if (A.floorAt(L, x, z, 40).y - y > 0.2 || (L.lava !== null && y < L.lava + 0.3) || (L.water !== null && y < L.water) || Math.hypot(x - home.x, z - home.z) < 9 || out.some(o => Math.hypot(o.x - x, o.z - z) < 9)) continue;
    if (L.boxes.some(b => x > b.x0 - 1.5 && x < b.x1 + 1.5 && z > b.z0 - 1.5 && z < b.z1 + 1.5) || L.cyls.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 1.5)) continue;
    out.push({ x, y, z, kind: out.length % 2 ? 'bush' : 'barrel' });
  }
  return out;
}
/* a banana peel lobbed ahead of you: he slips on it */
function peel(H, id, yaw) {
  const c = H.chimps[id]; if (!c || c.state !== 'alive' || H.phase !== 'play' || H.hold > 0 || c.peelCd > 0) return false;
  const p = c.G.p.pos, f = ahead(Number.isFinite(yaw) ? yaw : c.G.p.face, 9), x = clamp(p[0] + f[0], -A.HALF + 3, A.HALF - 3), z = clamp(p[2] + f[1], -A.HALF + 3, A.HALF - 3);
  c.peelCd = PEEL; H.litter.push({ kind: 'peel', pos: [x, A.floorAt(H.L, x, z, p[1] + 2).y, z], t: 25 }); H.events.push({ k: 'peel', id, pos: [p[0], p[1], p[2]] }); return true;
}
/* shout to your team: n 0 "the gorilla is here", 1 "help me" */
function ping(H, id, n) {
  const c = H.chimps[id]; if (!c || H.phase !== 'play' || c.pingT > H.t) return false;
  c.pingT = H.t + 2.5; const at = n === 1 ? (c.state === 'dead' && c.fell ? c.fell : c.G.p.pos) : H.gorilla.pos;
  H.events.push({ k: 'ping', id, n: n === 1 ? 1 : 0, pos: [at[0], at[1], at[2]] });
  if (n === 1) for (const o of H.chimps) if (o !== c && !o.player && o.state === 'alive' && dist(o.G.p.pos, at) < 45) o.bot.call = { pos: at.slice(), t: H.t + 6 };
  return true;
}
/* ---------- the gorilla's strength: things to pick up, things to flatten, a second wind ---------- */
function boulders(L, seed, home) {
  const R = A.rng(seed * 57 + 11), out = [];
  for (let i = 0; i < 300 && out.length < 9; i++) {
    const a = R() * TAU, d = 16 + R() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d, y = A.height(L, x, z);
    if (A.floorAt(L, x, z, 40).y - y > 0.2 || (L.lava !== null && y < L.lava + 0.3) || (L.water !== null && y < L.water) || Math.hypot(x - home.x, z - home.z) < 9 || out.some(o => Math.hypot(o.x - x, o.z - z) < 11)) continue;
    if (L.boxes.some(b => x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2) || L.cyls.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 2)) continue;
    out.push({ x, y, z, kind: out.length % 3 === 2 ? 'log' : 'boulder', away: 0 });
  }
  return out;
}
const PROP_BACK = 25, RAGE = 8;
/* grab by a boulder or a log and it goes up over his head; the next blow throws it */
function pickUp(H) {
  const g = H.gorilla; if (g.prop !== null) return false;
  const i = H.props.findIndex(o => o.away <= 0 && Math.hypot(o.x - g.pos[0], o.z - g.pos[2]) < 5.5);
  if (i < 0) return false; g.prop = i; H.props[i].away = 1e9; H.events.push({ k: 'lift', pos: g.pos.slice() }); return true;
}
function hurl(H, c) {
  const g = H.gorilla, kind = H.props[g.prop].kind; attack(H, 'rock', c, 0);
  g.mark.r = kind === 'log' ? 6 : 6.8; g.mark.core = kind === 'log' ? 2.4 : 2.9; g.mark.prop = kind;          /* bigger than a rock he digs up */
  H.props[g.prop].away = PROP_BACK; g.prop = null;
}
/* whatever a heavy blow lands on comes down: walls somebody built, and the thinner trees */
function smash(H, x, z, r) {
  for (let i = H.things.length - 1; i >= 0; i--) { const t = H.things[i]; if (SOLID[t.k] && t.side === 'c' && Math.hypot(Math.max(0, Math.abs(t.pos[0] - x) - t.w), Math.max(0, Math.abs(t.pos[2] - z) - t.d)) < r) { H.things.splice(i, 1); H.events.push({ k: 'smashed', pos: t.pos.slice() }); } }
  H.L.cyls.forEach((c, i) => { if (!c.gone && c.r < 0.95 && Math.hypot(c.x - x, c.z - z) < r * 0.6 + c.r) fell(H, i); });
}
function fell(H, i) {
  const c = H.L.cyls[i], d = H.L.discs[i]; if (!c || c.gone) return;
  H.events.push({ k: 'smashed', pos: [c.x, A.height(H.L, c.x, c.z), c.z], tree: true }); c.gone = true; c.y0 = c.y1 = -99; if (d) { d.y = -99; d.r = 0; } H.felled.push(i);
}
function stepStrength(H, dt) {
  const g = H.gorilla; for (const o of H.props) if (o.away < 1e8) o.away = Math.max(0, o.away - dt);
  g.rageT = Math.max(0, g.rageT - dt);
  /* most of the bananas gone: once a round he finds a second wind */
  if (!H.raged && H.score >= Math.ceil(H.goal * 0.7)) { H.raged = true; g.rageT = RAGE; g.stam = 100; H.events.push({ k: 'rage', pos: g.pos.slice() }); }
  if (g.state === 'charge' && !g.hit) smash(H, g.pos[0], g.pos[2], 2.6);
}
function stepTricks(H, dt) {
  const g = H.gorilla; H.hatT = Math.max(0, (H.hatT || 0) - dt); H.goldT = Math.max(0, H.goldT - dt);
  for (const c of H.chimps) {
    c.peelCd = Math.max(0, (c.peelCd || 0) - dt);
    const p = c.G.p;
    c.hidden = c.state === 'alive' && !c.carry && Math.hypot(p.vel[0], p.vel[2]) < 4 && H.hides.some(h => Math.hypot(p.pos[0] - h.x, p.pos[2] - h.z) < 1.7 && Math.abs(p.pos[1] - h.y) < 2);
    /* a friend standing by you gets you back on your feet where you fell */
    if (c.state === 'dead' && c.fell) {
      const near = H.chimps.some(o => o !== c && o.state === 'alive' && Math.hypot(o.G.p.pos[0] - c.fell[0], o.G.p.pos[2] - c.fell[2]) < 2.8 && Math.abs(o.G.p.pos[1] - c.fell[1]) < 3);
      c.help = near ? (c.help || 0) + dt : 0;
      if (c.help >= HELP) revive(H, c, c.fell);
    }
    /* jump on his back from behind and you come away with his hat: he stops to look for it */
    if (c.state === 'alive' && H.hatT <= 0 && !(g.sureT > 0) && !p.grounded && ['guard', 'chase', 'swat', 'slam', 'grab', 'roar'].includes(g.state)) {
      const up = p.pos[1] - g.pos[1];
      if (up > 1.6 && up < 10 && dist(p.pos, g.pos) < 2.7 && Math.abs(wrap(faceTo(g.pos, p.pos) - g.face)) > 1.7) {
        H.hatT = 35; c.hat = true; g.daze = 1.5; g.mark = null; g.vel = [0, 0, 0]; setState(g, 'slip');
        const f = ahead(faceTo(g.pos, p.pos), 1); launch(H, c, f[0] * 9, 13, f[1] * 9, 0.3); H.events.push({ k: 'hat', id: c.id, pos: p.pos.slice() });
      }
    }
  }
}
/* ---------- the season's games: snowballs or water balloons to throw, eggs to find ---------- */
const BALL = 5;          /* seconds between throws */
function eggs(L, seed, home) {
  const R = A.rng(seed * 89 + 3), out = [];
  for (let i = 0; i < 300 && out.length < 10; i++) {
    const a = R() * TAU, d = 14 + R() * 56, x = Math.cos(a) * d, z = Math.sin(a) * d, y = A.height(L, x, z);
    if (A.floorAt(L, x, z, 40).y - y > 0.2 || (L.lava !== null && y < L.lava + 0.4) || (L.water !== null && y < L.water) || Math.hypot(x - home.x, z - home.z) < 9 || out.some(o => Math.hypot(o.x - x, o.z - z) < 8)) continue;
    out.push({ x, y, z, got: false });
  }
  return out;
}
function splash(H, id, yaw) {
  const c = H.chimps[id]; if (!c || H.game !== 'ball' || c.state !== 'alive' || H.phase !== 'play' || H.hold > 0 || c.ballCd > 0) return false;
  const p = c.G.p.pos, f = ahead(Number.isFinite(yaw) ? yaw : c.G.p.face, 1);
  let vel = [f[0] * 22, 6, f[1] * 22];
  /* it curves to whoever you are looking at, gorilla first */
  for (const q of [...H.gorillas.map(g => [g.pos[0], g.pos[1] + 4, g.pos[2]]), ...H.chimps.filter(o => o !== c && o.state === 'alive').map(o => [o.G.p.pos[0], o.G.p.pos[1] + 0.8, o.G.p.pos[2]])]) {
    const d = dist(p, q); if (d > 2 && d < 28 && Math.abs(wrap(faceTo(p, q) - (Number.isFinite(yaw) ? yaw : c.G.p.face))) < 0.3) { const t = clamp(d / 24, 0.25, 1.1); vel = [(q[0] - p[0]) / t, (q[1] - p[1] - 1.2) / t + 9 * t, (q[2] - p[2]) / t]; break; }
  }
  c.ballCd = BALL; H.balls.push({ pos: [p[0], p[1] + 1.2, p[2]], vel, by: id, t: 0 }); H.events.push({ k: 'splash', id, pos: p.slice() }); return true;
}
function stepSeason(H, dt) {
  for (const c of H.chimps) c.ballCd = Math.max(0, (c.ballCd || 0) - dt);
  for (let i = H.balls.length - 1; i >= 0; i--) {
    const b = H.balls[i]; b.t += dt; b.vel[1] -= 18 * dt; for (let k = 0; k < 3; k++) b.pos[k] += b.vel[k] * dt;
    let hit = b.pos[1] <= A.floorAt(H.L, b.pos[0], b.pos[2], b.pos[1] + 0.5).y || b.t > 3 || Math.abs(b.pos[0]) > A.HALF || Math.abs(b.pos[2]) > A.HALF;
    for (const g of H.gorillas) if (!hit && Math.hypot(b.pos[0] - g.pos[0], b.pos[2] - g.pos[2]) < 2.3 && b.pos[1] - g.pos[1] > 0 && b.pos[1] - g.pos[1] < 8) {          /* a face full: he flinches and drags his feet, not too often */
      hit = true; if (!(g.wet > H.t) && !(g.sureT > 0) && ['guard', 'chase'].includes(g.state)) { g.wet = H.t + 6; setState(g, 'slip'); g.daze = 0.45; g.vel = [0, 0, 0]; g.mud = 0.7; g.mudT = 2; }
    }
    if (!hit) for (const c of H.chimps) if (c.id !== b.by && c.state === 'alive' && Math.hypot(b.pos[0] - c.G.p.pos[0], b.pos[2] - c.G.p.pos[2]) < 1 && Math.abs(b.pos[1] - c.G.p.pos[1] - 0.8) < 1.1) { hit = true; launch(H, c, b.vel[0] * 0.2, 4, b.vel[2] * 0.2, 0.2); if (!c.player) splash(H, c.id, faceTo(c.G.p.pos, H.chimps[b.by].G.p.pos)); break; }          /* and they throw one back */
    if (hit) { H.events.push({ k: 'splat', pos: b.pos.slice() }); H.balls.splice(i, 1); }
  }
  /* now and then a computer chimp cannot resist */
  if (H.game === 'ball') for (const c of H.chimps) if (!c.player && c.state === 'alive' && !c.carry && H.rand() < dt * 0.05) splash(H, c.id, faceTo(c.G.p.pos, H.gorilla.pos));
  H.eggs.forEach((e, i) => {
    if (e.got) return;
    const c = H.chimps.find(c => c.state === 'alive' && c.player && Math.hypot(c.G.p.pos[0] - e.x, c.G.p.pos[2] - e.z) < 1.7 && Math.abs(c.G.p.pos[1] - e.y) < 2.5);
    if (c) { e.got = true; H.events.push({ k: 'egg', id: c.id, n: H.eggs.filter(q => q.got).length, pos: [e.x, e.y, e.z] }); }
  });
}
function revive(H, c, at) {
  const where = at || c.spawn, p = c.G.p = A.newPlayer(where); p.face = faceTo(where, H.pile); c.state = 'alive'; c.mash = 0; c.fell = null; c.help = 0; if (at) c.immune = 2; if (c.remote) H.out.push({ to: c.id, k: 'revive', pos: at ? at.slice() : null });
  H.events.push({ k: 'revive', id: c.id, saved: !!at }); talk(H, c, 'back', 0.6);
}

/* ---------- the gorilla ---------- */
const WIND = { swat: 0.56, slam: 0.92, grab: 0.47, spin: 0.65, leap: 0.55, roar: 1.3, rock: 1, clap: 1, charge: 0.85 };
const FLIGHT = 0.75, DASH = 0.6;          /* how long a thrown rock is in the air, how long a charge lasts */
function setState(g, s) { g.state = s; g.t = 0; g.hit = false; }
function sees(H, c) {
  const g = H.gorilla, p = c.G.p.pos, d = dist(g.pos, p); if (c.state !== 'alive' || c.safe || g.blind > 0 || ((has(c, 'ghost') || c.veil) && !c.lit)) return 0;
  if (c.hidden && !c.lit && !has(g, 'xray')) return 0;
  if ((has(g, 'xray') || c.lit) && d < 70) return 90 - d + (c.carry ? 45 : 0);
  if (!g.player && c.carry && d < 60) return 120 - d;          /* a computer gorilla hears his bananas going */
  const front = Math.abs(wrap(faceTo(g.pos, p) - g.face)), loud = Math.hypot(c.G.p.vel[0], c.G.p.vel[2]) > 12.5 || (c.G.p.sliding);
  const eyes = (typeOf(c) === 3 ? 0.68 : 1) * (Features.foggy(H) || H.mode === 'blackout' ? 0.45 : 1);
  if (!(d < 9 * eyes || (d < 38 * eyes && front < 1.35) || (loud && d < 24 * eyes) || g.mad > 0 && d < 55)) return 0;
  return 60 - d + (c.carry ? 45 : 0) + (dist(p, H.pile) < 9 ? 22 : 0) + (c.player ? 2 : 0) + (g.target === c.id ? 9 : 0);
}
/* does the straight walk from a to b pass through this rectangle? gives how far along it goes in (0..1), or -1 */
function crosses(a, b, x0, x1, z0, z1) {
  let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], x0, x1], [a[2], b[2] - a[2], z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return -1; continue; }
    const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 >= t1) return -1;
  }
  return t0;
}
/* a wall in the way (built with a tool, or part of the map): where to walk first to get round it.
   r: how wide the walker is. low, high: only what stands between those heights is in the way */
function detour(L, from, to, r, low, high) {
  const solid = L.boxes.filter(b => b.y1 > low && b.y0 < high);
  let hit = null, first = 2;
  for (const b of solid) { const t = crosses(from, to, b.x0 - r, b.x1 + r, b.z0 - r, b.z1 + r); if (t >= 0 && t < first && t * dist(from, to) < 16) { first = t; hit = b; } }
  if (!hit) return to;
  if (to[0] > hit.x0 - r && to[0] < hit.x1 + r && to[2] > hit.z0 - r && to[2] < hit.z1 + r) return to;          /* what we want is on or against it */
  /* the shortest way past: from here, round its corners, to there */
  const o = r + 0.9, node = [from, [hit.x0 - o, 0, hit.z0 - o], [hit.x1 + o, 0, hit.z0 - o], [hit.x1 + o, 0, hit.z1 + o], [hit.x0 - o, 0, hit.z1 + o], to];
  const k = r - 0.15, open = (i, j) => crosses(node[i], node[j], hit.x0 - k, hit.x1 + k, hit.z0 - k, hit.z1 + k) < 0;
  const far = node.map((n, i) => (i ? Infinity : 0)), via = [], done = [];
  for (;;) {
    let i = -1; for (let n = 0; n < 6; n++) if (!done[n] && far[n] < Infinity && (i < 0 || far[n] < far[i])) i = n;
    if (i < 0 || i === 5) break; done[i] = true;
    for (let j = 1; j < 6; j++) { if (done[j] || !open(i, j)) continue; const d = far[i] + dist(node[i], node[j]); if (d < far[j]) { far[j] = d; via[j] = i; } }
  }
  if (via[5] === undefined) return to;
  let i = 5; while (via[i]) i = via[i];
  return node[i];
}
function move(H, to, speed, dt) {
  speed *= H.gorilla.mud;
  const g = H.gorilla;
  if (!g.player && speed > 1 && H.mode !== 'hide') { const far = H.L.mountain ? 46 : RULES.leash, k = far / Math.max(far, Math.hypot(to[0], to[2])); to = [to[0] * k, 0, to[2] * k]; }          /* never after something beyond where he may go */
  if (!g.player && speed > 1) to = detour({ boxes: H.L.boxes.filter(b => b.kind === 'house'), cyls: H.L.cyls }, g.pos, to, 2.1, g.pos[1] + 1.5, g.pos[1] + 5);          /* walls he simply climbs; only the house is walked round */          /* a person steers for themselves */
  if (!g.player && speed > 1) {          /* walking and getting nowhere: strike off another way for a moment */
    if (!(H.t < g.strayT)) {
      if (!g.probe || dist(g.pos, g.probe) > 2 || H.t - g.seenAt > 0.3) { g.probe = g.pos.slice(); g.probeT = H.t; }
      else if (H.t - g.probeT > 1.5) { g.strayT = H.t + 0.9; g.stray = H.rand() * TAU; g.probe = null; }
    }
    g.seenAt = H.t; if (H.t < g.strayT) { const f = ahead(g.stray, 9); to = [g.pos[0] + f[0], 0, g.pos[2] + f[1]]; }
  }
  const want = faceTo(g.pos, to), d = dist(g.pos, to);
  g.face = wrap(g.face + clamp(wrap(want - g.face), -RULES.turn * dt, RULES.turn * dt));
  const go = d > 0.8 && Math.abs(wrap(want - g.face)) < 1.2 ? speed : 0, f = ahead(g.face, go);
  g.vel = [f[0], 0, f[1]]; g.pos[0] += f[0] * dt; g.pos[2] += f[1] * dt; g.stride += Math.min(speed, go) * dt * 0.5;
  around(H);
}
/* what is under his feet: the ground, or whatever he has climbed onto */
function support(H, x, z, from) {
  let f = A.height(H.L, x, z);
  for (const b of H.L.boxes) if (b.y1 <= from + 1.6 && b.y1 > f && b.kind !== 'roof' && b.kind !== 'house' && x > b.x0 - 2.05 && x < b.x1 + 2.05 && z > b.z0 - 2.05 && z < b.z1 + 2.05) f = b.y1;
  for (const d of H.L.discs) if (d.y <= from + 1.6 && d.y > f && Math.hypot(x - d.x, z - d.z) < d.r) f = d.y;
  return f;
}
function settle(H, dt) {
  const g = H.gorilla, f = support(H, g.pos[0], g.pos[2], g.pos[1]);
  if (g.touch > g.pos[1]) { g.pos[1] = Math.min(g.touch, g.pos[1] + 11 * dt); g.vy = 0; g.stride += dt * 7; }          /* up he goes */
  else if (g.pos[1] > f + 0.05) { g.vy = (g.vy || 0) + 45 * dt; g.pos[1] = Math.max(f, g.pos[1] - g.vy * dt); }
  else { g.pos[1] = f; g.vy = 0; }
  g.touch = 0;
}
function around(H) {          /* big stuff in the way: he climbs it */
  const g = H.gorilla;
  for (const b of H.L.boxes) {
    const x = clamp(g.pos[0], b.x0, b.x1), z = clamp(g.pos[2], b.z0, b.z1), dx = g.pos[0] - x, dz = g.pos[2] - z, q = Math.hypot(dx, dz);
    if (q < 2.05 && q > 0.001 && b.y1 > g.pos[1] + 1.5 && b.y0 < g.pos[1] + 5) { g.pos[0] = x + dx / q * 2.05; g.pos[2] = z + dz / q * 2.05; if (b.kind !== 'house' && b.kind !== 'roof') g.touch = Math.max(g.touch || 0, b.y1); }          /* a little less than the room his route keeps (2.1), or he walks into what he means to walk round */
  }
}
const wishOf = inp => { const sy = Math.sin(inp.yaw || 0), cy = Math.cos(inp.yaw || 0), x = -sy * (inp.mz || 0) + cy * (inp.mx || 0), z = -cy * (inp.mz || 0) - sy * (inp.mx || 0), l = Math.hypot(x, z); return l > 0.2 ? [x / l, z / l] : null; };
/* a person's gorilla mid-attack: still walking, still steering the blow with the camera, and the next press is remembered */
function duringAttack(H, dt, rage) {
  const g = H.gorilla, inp = g.input || {}, press = k => { const yes = !!inp[k] && !g.was[k]; g.was[k] = !!inp[k]; return yes; };
  for (const k of ['swat', 'slam', 'grab', 'leap', 'spin', 'rock', 'clap', 'charge', 'roar']) if (press(k)) { g.queued = k; g.queuedT = 1.2; }
  const w = wishOf(inp), pace = (PACE[g.state] || 0) * RULES.run * rage * val(g, 'turbo', 1) * g.mud;
  if (w && pace) { g.pos[0] += w[0] * pace * dt; g.pos[2] += w[1] * pace * dt; around(H); g.stride += pace * dt * 0.5; g.vel = [w[0] * pace, 0, w[1] * pace]; g.walked = Math.min(99, g.walked + pace * dt); g.stam = Math.min(100, g.stam + GKEYS.rest * dt); } else g.vel = [0, 0, 0];
  if (['swat', 'slam', 'clap', 'grab'].includes(g.state) && g.t < windOf(g) && Number.isFinite(inp.yaw)) g.face = wrap(g.face + clamp(wrap(inp.yaw - g.face), -7 * dt, 7 * dt));
  if (g.state === 'slam' && g.mark && !g.hit) { const f = ahead(g.face, g.v === 2 ? 4.2 : 5.5); g.mark.x = g.pos[0] + f[0]; g.mark.z = g.pos[2] + f[1]; }
}
/* where a chimp will be in t seconds if it keeps going */
const lead = (c, t) => [c.G.p.pos[0] + c.G.p.vel[0] * t, c.G.p.pos[1], c.G.p.pos[2] + c.G.p.vel[2] * t];
/* head a thief off: the spot between them and their flag that he can reach first */
function cutOff(H, c) {
  const p = c.G.p.pos, d = dist(p, H.home) || 1, k = Math.min(dist(H.gorilla.pos, p) * 0.7, d * 0.6, 24) / d;
  return [p[0] + (H.home[0] - p[0]) * k, 0, p[2] + (H.home[2] - p[2]) * k];
}
function attack(H, kind, c, v) {
  const g = H.gorilla; setState(g, kind); g.v = v || 0; g.target = c ? c.id : null; g.vel = [0, 0, 0];
  if (kind === 'slam') { const to = c && !g.player ? lead(c, windOf(g) * 0.55) : c && c.G.p.pos; if (c && !g.player) g.face = faceTo(g.pos, to); const d = c ? clamp(dist(g.pos, to), 3.5, 7.5) : 5.5, f = ahead(g.face, d); g.mark = g.v === 2 ? { x: g.pos[0] + f[0] * 0.75, z: g.pos[2] + f[1] * 0.75, r: 5.5, core: 2 } : { x: g.pos[0] + f[0], z: g.pos[2] + f[1], r: 8.5, core: 3.5 }; }
  if (kind === 'leap') { const p = c ? c.G.p : { pos: [g.pos[0] + ahead(g.face, 24)[0], 0, g.pos[2] + ahead(g.face, 24)[1]], vel: [0, 0, 0] }; let x = p.pos[0] + p.vel[0] * 0.55, z = p.pos[2] + p.vel[2] * 0.55; const k = RULES.leash / Math.max(RULES.leash, Math.hypot(x, z)); x *= k; z *= k; g.mark = { x, z, r: 9.5, core: 3.8 }; g.from = g.pos.slice(); g.face = faceTo(g.pos, [x, 0, z]); }
  if (kind === 'rock' && g.player && H.L.mountain) rollBoulder(H, g.pos, g.face);          /* your throw sends one bowling down the slope too */
  if (kind === 'rock') {          /* he lobs it where you are going to be */
    const p = c ? c.G.p : null, f = ahead(g.face, 22); let x = p ? p.pos[0] + p.vel[0] * 0.6 : g.pos[0] + f[0], z = p ? p.pos[2] + p.vel[2] * 0.6 : g.pos[2] + f[1];
    const far = dist(g.pos, [x, 0, z]), k = far > 42 ? 42 / far : 1; x = g.pos[0] + (x - g.pos[0]) * k; z = g.pos[2] + (z - g.pos[2]) * k; g.face = faceTo(g.pos, [x, 0, z]);
    g.mark = { x, z, r: 4.8, core: 1.7, fx: g.pos[0], fz: g.pos[2] };
    if (!g.player && p && p.pos[1] - g.pos[1] > PERCH) g.mark.up = p.pos[1];          /* you are up on something: he throws it up at you */
    if (g.v === 1) { const side = ahead(g.face + Math.PI / 2, 7); g.mark.r = 3.8; g.mark.core = 1.4; g.mark.more = [[x + side[0], z + side[1]], [x - side[0], z - side[1]]]; }
  }
  if (kind === 'charge') { g.hitList = []; if (c) g.face = faceTo(g.pos, c.G.p.pos); }
  if (kind === 'clap' && c) g.face = faceTo(g.pos, c.G.p.pos);
  if (kind === 'spin') g.mark = { x: g.pos[0], z: g.pos[2], r: 8, core: 0 };
  H.events.push({ k: 'windup', kind, id: g.target, pos: g.pos.slice() });
}
/* a throw at somebody on a perch: it bursts at their height and smacks them off it */
const PERCH = 4;
function knockDown(H, m) {
  H.events.push({ k: 'slam', pos: [m.x, m.up, m.z], r: m.r });
  for (const c of H.chimps) {
    if (!hittable(c)) continue;
    const p = c.G.p.pos, d = Math.hypot(p[0] - m.x, p[2] - m.z);
    if (d < m.r && Math.abs(p[1] - m.up) < 3) { const n = d || 1, a = H.rand() * TAU; smack(H, c, d > 0.3 ? (p[0] - m.x) / n : Math.cos(a), d > 0.3 ? (p[2] - m.z) / n : Math.sin(a), 24, 9); }
  }
}
function shockwave(H, x, z, core, r) {
  const wide = big(H.gorilla, 'reach'); r *= wide; core *= wide;
  const y = A.height(H.L, x, z);
  H.events.push({ k: 'slam', pos: [x, y, z], r });
  smash(H, x, z, r * 0.65);
  for (const c of H.chimps) {
    if (!hittable(c)) continue;
    const p = c.G.p.pos, d = Math.hypot(p[0] - x, p[2] - z);
    if (d < core && p[1] - y < 2.6) squash(H, c);
    else if (d < r && p[1] - y < 1.1 && c.G.p.grounded) { const n = d || 1; smack(H, c, (p[0] - x) / n, (p[2] - z) / n, 15, 13); }          /* jump the shockwave and it misses you */
  }
}
function launchGorilla(H) {
  const g = H.gorilla; if (g.held !== null) { const c = H.chimps[g.held]; c.state = 'alive'; g.held = null; }
  const d = Math.hypot(g.pos[0], g.pos[2]), a = d > 0.5 ? Math.atan2(g.pos[2], g.pos[0]) : H.rand() * TAU;
  setState(g, 'flung'); g.from = g.pos.slice(); g.mark = { x: Math.cos(a) * RING.land, z: Math.sin(a) * RING.land, r: 0, core: 0 }; g.vel = [0, 0, 0]; g.camp = 0; g.outside = 0; g.leaving = false; g.target = null;
  H.events.push({ k: 'launched', pos: g.from.slice() }); talk(H, bot(H), 'score', 0.6);
}
const SURE = 18;          /* seconds after a slip in which he cannot be tripped again */
function stepGorilla(H, dt) {
  const g = H.gorilla, gy = () => A.height(H.L, g.pos[0], g.pos[2]);
  /* a person playing him gets back up quickly and then keeps his feet for a while: four chimps' worth of peels, ice and
     traps one after another left no way to walk at all */
  g.sureT = Math.max(0, (g.sureT || 0) - dt);
  if (g.state !== 'slip') g.down = false; else if (g.player && !g.down) { g.down = true; g.daze = Math.min(g.daze || 1, 1); g.sureT = g.daze + SURE; }
  g.t += dt * (smart(H) && BLOWS.includes(g.state) ? smart(H).quick : 1); g.special = Math.max(0, g.special - dt * (smart(H) ? smart(H).quick : 1)); for (const k in g.cds) g.cds[k] = Math.max(0, g.cds[k] - dt); g.cool = Math.max(0, g.cool - dt); g.roarCool -= dt; g.leapCool -= dt; g.mad = Math.max(0, g.mad - dt);
  const rage = 1 + (H.score / H.goal) * 0.16 + (H.final ? 0.08 : 0);          /* the more you take, the angrier he gets */
  let best = null, bs = 0; for (const c of H.chimps) { const s = sees(H, c); if (s > bs) { bs = s; best = c; } }
  const wind = windOf(g);
  if (g.player && ['swat', 'slam', 'grab', 'spin', 'rock', 'clap', 'roar'].includes(g.state)) duringAttack(H, dt, rage);
  if (g.state !== 'flung') {
    if (Math.hypot(g.pos[0], g.pos[2]) < RING.r) { g.camp += dt; g.outside = 0; }
    else if (g.camp > 0) { g.outside += dt; if (g.outside >= RING.away) { g.camp = 0; g.outside = 0; g.leaving = false; } }
    if (g.camp >= RING.stay) launchGorilla(H);
  }
  if (g.state === 'flung') {
    const k = Math.min(1, g.t / RING.air), y1 = A.height(H.L, g.mark.x, g.mark.z);
    g.pos[0] = g.from[0] + (g.mark.x - g.from[0]) * k; g.pos[2] = g.from[2] + (g.mark.z - g.from[2]) * k;
    g.pos[1] = k < 1 ? g.from[1] + (y1 - g.from[1]) * k + Math.sin(k * Math.PI) * 16 : y1;
    if (k >= 1 && !g.hit) { g.hit = true; H.events.push({ k: 'slam', pos: [g.mark.x, y1, g.mark.z], r: 7 }); }
    if (g.t > RING.air + RING.daze) { g.mark = null; setState(g, 'chase'); g.cool = 0.4; }
  } else if (g.player && (g.state === 'guard' || g.state === 'chase')) {
    const bx = g.pos[0], bz = g.pos[2];
    const inp = g.input || {}, press = k => { const yes = !!inp[k] && !g.was[k]; g.was[k] = !!inp[k]; return yes; };
    const sy = Math.sin(inp.yaw || 0), cy = Math.cos(inp.yaw || 0), wx = -sy * (inp.mz || 0) + cy * (inp.mx || 0), wz = -cy * (inp.mz || 0) - sy * (inp.mx || 0), wl = Math.hypot(wx, wz);
    g.state = wl > 0.2 ? 'chase' : 'guard';
    if (wl > 0.2) move(H, [g.pos[0] + wx / wl * 8, 0, g.pos[2] + wz / wl * 8], RULES.run * rage * (g.rageT > 0 ? 1.1 : 1) * val(g, 'turbo', 1) * (g.fireT ? 1.3 : 1), dt); else g.vel = [0, 0, 0];
    const went = Math.hypot(g.pos[0] - bx, g.pos[2] - bz); g.walked = Math.min(99, g.walked + went);
    g.stam = g.rageT > 0 ? 100 : Math.min(100, g.stam + (went > dt * 3 ? GKEYS.move : GKEYS.rest) * dt);
    /* the nearest chimp in front of him is who a blow is aimed at */
    let aim = null, ad = 12; for (const c of H.chimps) { if (c.state !== 'alive' || c.safe || ((has(c, 'ghost') || c.veil) && !c.lit)) continue; const d = dist(g.pos, c.G.p.pos); if (d < ad && Math.abs(wrap(faceTo(g.pos, c.G.p.pos) - g.face)) < 1.5) { ad = d; aim = c; } }
    g.target = aim ? aim.id : null;
    const keys = { swat: press('swat'), slam: press('slam'), grab: press('grab'), leap: press('leap'), roar: press('roar'), spin: press('spin'), rock: press('rock'), clap: press('clap'), charge: press('charge') };
    let far = null, fd = 44; if (!aim) for (const c of H.chimps) { if (c.state !== 'alive' || c.safe) continue; const d = dist(g.pos, c.G.p.pos); if (d < fd && Math.abs(wrap(faceTo(g.pos, c.G.p.pos) - g.face)) < 0.7) { fd = d; far = c; } }
    g.comboT = Math.max(0, g.comboT - dt); if (g.comboT <= 0) g.combo = 0;
    if (press('mud') && H.L.mountain && g.cds.mud <= 0 && !H.mud) { g.cds.mud = GKEYS.cd.mud; H.mud = { front: 14, hit: [] }; if (H.mudNext !== Infinity) H.mudNext = Math.max(H.mudNext, H.t + 60); H.events.push({ k: 'mudslide' }); }
    if (g.queued) { keys[g.queued] = true; if ((g.queuedT -= dt) <= 0) g.queued = null; }
    const want = keys.roar && g.cds.roar <= 0 ? 'roar' : g.cool <= 0 ? ['swat', 'slam', 'grab', 'spin', 'leap', 'rock', 'clap', 'charge'].find(k => keys[k] && g.cds[k] <= 0) : null;
    if (g.prop !== null) {
      if (keys.swat || keys.slam || keys.rock || keys.grab) { if (g.cool <= 0) { if (Number.isFinite(inp.yaw) && !aim) g.face = inp.yaw; hurl(H, aim || far); g.queued = null; } }
      g.denied = Math.max(0, g.denied - dt);
    } else if (keys.grab && g.cool <= 0 && !aim && pickUp(H)) { g.cool = 0.5; g.queued = null; }
    else if (want && g.cds[want] <= 0) {
      const cost = GKEYS.cost[want] * (g.walked < GKEYS.walk ? GKEYS.planted : 1);
      if (g.stam < cost) g.denied = 0.6;
      else {
        g.stam -= cost; g.cds[want] = GKEYS.cd[want]; g.queued = null;
        if (!aim && Number.isFinite(inp.yaw) && want !== 'roar') g.face = inp.yaw;          /* swing where you are looking */ if (['rock', 'clap', 'charge'].includes(want)) for (const k of ['rock', 'clap', 'charge']) g.cds[k] = Math.max(g.cds[k], 8);          /* no chaining the big ones */ if (want !== 'roar') g.walked = 0;
        if (want === 'leap') { const f = ahead(wl > 0.2 ? Math.atan2(-wx, -wz) : (inp.yaw || g.face), 1); g.face = Math.atan2(-f[0], -f[1]); g.walked = 99; }
        if (want === 'swat') { const step = g.combo; g.combo = (step + 1) % 3; g.comboT = 2.6; if (step === 2) attack(H, 'slam', aim, 2); else attack(H, 'swat', aim, step); }
        else if (want === 'slam') { const step = g.heavy; g.heavy = (step + 1) % 3; if (step === 2) attack(H, 'slam', aim); else attack(H, 'rock', aim || far, step); }
        else attack(H, want, want === 'grab' ? aim : ['rock', 'clap', 'charge'].includes(want) ? aim || far : null);
      }
    }
    else if (g.cool > 0) { const k = ['swat', 'slam', 'grab', 'spin', 'leap', 'rock', 'clap', 'charge'].find(k => keys[k]); if (k && !g.queued) { g.queued = k; g.queuedT = 1.2; } }          /* pressed during the wait: it goes when the wait is over */
    g.denied = Math.max(0, g.denied - dt);
  } else if ((g.state === 'guard' || g.state === 'chase') && H.mode === 'hide') {
    Modes.seek(H, dt, move, attack);
  } else if (g.state === 'guard' || g.state === 'chase') {
    if (g.camp > 12.5) g.leaving = true;          /* the computer does not use all of it: chimps would never get in */
    if (g.leaving) { const a = Math.atan2(g.pos[2], g.pos[0]), out = RING.r + 5; g.state = 'chase'; if (Math.hypot(g.pos[0], g.pos[2]) < out - 1) move(H, [Math.cos(a) * out, 0, Math.sin(a) * out], RULES.run * rage, dt); else g.vel = [0, 0, 0]; }
    else if (g.cool <= 0 && H.decoys.some(d => dist(g.pos, d.pos) < 9)) { const i = H.decoys.findIndex(d => dist(g.pos, d.pos) < 9); g.face = faceTo(g.pos, H.decoys[i].pos); H.events.push({ k: 'popped', pos: H.decoys[i].pos.slice() }); H.decoys.splice(i, 1); attack(H, 'swat', null); }
    else if (H.decoys.some(d => dist(g.pos, d.pos) < 35)) { const d = H.decoys.find(d => dist(g.pos, d.pos) < 35); g.state = 'chase'; move(H, d.pos, RULES.run * rage, dt); }
    else if ((!best || dist(g.pos, best.G.p.pos) > 16) && H.crates.some(b => b.who === 'g' && b.age > DROP.fall && dist(g.pos, b.pos) < 30 && Math.hypot(b.pos[0], b.pos[2]) < RULES.leash)) { const b = H.crates.find(b => b.who === 'g' && b.age > DROP.fall && dist(g.pos, b.pos) < 30 && Math.hypot(b.pos[0], b.pos[2]) < RULES.leash); g.state = 'chase'; move(H, b.pos, RULES.run * rage, dt); }
    else if (g.roarCool <= 0 && !g.held) { g.roarCool = 26 + H.rand() * 10; attack(H, 'roar'); }
    else if (g.prop !== null && best && g.cool <= 0 && dist(g.pos, best.G.p.pos) < 40) { g.face = faceTo(g.pos, best.G.p.pos); hurl(H, best); }
    else if (g.prop === null && g.cool <= 0 && best && dist(g.pos, best.G.p.pos) > 13 && pickUp(H)) { g.cool = 0.6; }
    else if (best && (Math.hypot(best.G.p.pos[0], best.G.p.pos[2]) < RULES.leash + 6)) {
      if (g.target !== best.id) { g.target = best.id; if (!best.player) talk(H, best, 'chased', 0.6, 0.8); H.events.push({ k: 'spotted', id: best.id }); }
      g.state = 'chase';
      const p = best.G.p.pos, d = dist(g.pos, p), high = p[1] - g.pos[1], front = Math.abs(wrap(faceTo(g.pos, p) - g.face));
      const close = H.chimps.filter(c => hittable(c) && dist(g.pos, c.G.p.pos) < 7).length;
      if (g.cool <= 0 && high > PERCH && d < 36 && (best.G.p.grounded || best.G.p.climbing)) attack(H, 'rock', best);          /* no standing about underneath them */
      else if (g.cool <= 0 && (close >= 2 || (d < 7 && front > 1.3)) && high < 6) attack(H, 'spin', best);          /* something is crawling round his ankles */
      else if (g.cool <= 0 && d < 10 && front < 1.25 && high < 8) attack(H, high > 2.5 || H.rand() < (best.carry ? 0.45 : 0.25) ? 'grab' : H.rand() < 0.55 ? 'swat' : 'slam', best);
      else if (g.cool <= 0 && g.special <= 0 && d > 10 && d < 40 && front < 1 && high < 6) { g.special = 18 + H.rand() * 10; attack(H, d < 13 ? 'clap' : d < 26 && H.rand() < 0.5 ? 'charge' : 'rock', best); }
      else if (g.cool <= 0 && g.leapCool <= 0 && d > (best.carry ? 10 : 12) && d < 44) { g.leapCool = best.carry ? smart(H).leap + H.rand() * 2 : smart(H).leap + 3 + H.rand() * 5; attack(H, 'leap', best); }
      else {
        let [tx, , tz] = best.carry && d > 9 ? cutOff(H, best) : p; const k = RULES.leash / Math.max(RULES.leash, Math.hypot(tx, tz)); tx *= k; tz *= k;
        if (d > 4.5) move(H, [tx, 0, tz], RULES.run * rage * (g.rageT > 0 ? 1.1 : 1) * smart(H).run, dt); else move(H, p, 0.01, dt);
      }
    } else {          /* nobody in sight: walk the pile, looking about */
      g.state = 'guard'; g.target = null; g.patrol += dt * 0.32;
      const side = Math.atan2(H.home[2], H.home[0]) + Math.sin(g.patrol * 0.9) * 1.1;
      move(H, [Math.cos(side) * (RING.r + 2.5), 0, Math.sin(side) * (RING.r + 2.5)], RULES.walk, dt); if (dist(g.pos, [Math.cos(side) * (RING.r + 2.5), 0, Math.sin(side) * (RING.r + 2.5)]) < 2) g.face = wrap(g.face + clamp(wrap(faceTo(g.pos, H.pile) - g.face), -2 * dt, 2 * dt));
    }
  } else if (g.state === 'swat') {
    const c = H.chimps[g.target]; if (c && g.t < wind * (g.player ? 0.6 : 0.8)) g.face = wrap(g.face + clamp(wrap(faceTo(g.pos, g.player ? c.G.p.pos : lead(c, 0.15)) - g.face), -(g.player ? 3 : 4.5) * dt, (g.player ? 3 : 4.5) * dt));
    if (!g.hit && g.t >= wind) {
      g.hit = true; H.events.push({ k: 'swing', pos: g.pos.slice() });
      for (const c of H.chimps) {
        if (!hittable(c)) continue;
        const p = c.G.p.pos, d = dist(g.pos, p), a = wrap(faceTo(g.pos, p) - g.face), dy = p[1] - g.pos[1];
        if (d > 11 * big(g, 'reach') || Math.abs(a) > 1.8 || dy < -3 || dy > 5 || (c.G.p.sliding && d < 4.5)) continue;          /* slide between his legs, or jump high */
        const f = ahead(g.face + (g.v === 1 ? -1.15 : 1.15), 1); smack(H, c, f[0], f[1], 30, 13);
      }
    }
    if (g.t > wind + (g.player ? 0.16 : 0.45)) { setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'slam') {
    if (!g.hit && g.t >= wind) { g.hit = true; shockwave(H, g.mark.x, g.mark.z, g.mark.core, g.mark.r); }
    if (g.t > wind + (g.player ? 0.24 : 0.6)) { g.mark = null; setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'leap') {
    const air = 0.95;
    if (g.t > WIND.leap && !g.hit) {
      const k = Math.min(1, (g.t - WIND.leap) / air);
      g.pos[0] = g.from[0] + (g.mark.x - g.from[0]) * k; g.pos[2] = g.from[2] + (g.mark.z - g.from[2]) * k;
      g.pos[1] = g.from[1] + (A.height(H.L, g.mark.x, g.mark.z) - g.from[1]) * k + Math.sin(k * Math.PI) * 13;
      if (k >= 1) { g.hit = true; shockwave(H, g.mark.x, g.mark.z, g.mark.core, g.mark.r); }
    }
    if (g.t > WIND.leap + air + 0.55) { g.mark = null; setState(g, 'chase'); g.cool = Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'grab') {
    const c = H.chimps[g.target];
    if (c && g.t < wind) g.face = wrap(g.face + clamp(wrap(faceTo(g.pos, c.G.p.pos) - g.face), -3.4 * dt, 3.4 * dt));
    if (!g.hit && g.t >= wind) {
      g.hit = true;
      if (c && hittable(c) && dist(g.pos, c.G.p.pos) < 10 * big(g, 'reach') && Math.abs(wrap(faceTo(g.pos, c.G.p.pos) - g.face)) < 1.25 && c.G.p.pos[1] - g.pos[1] < 8) {
        if (shielded(H, c)) { setState(g, 'chase'); g.cool = 1; return; }
        lose(H, c); c.state = 'held'; c.mash = 0; g.held = c.id; setState(g, 'hold'); H.events.push({ k: 'grabbed', id: c.id });
        if (!c.player) talk(H, c, 'grabbed', 0.9, 0.3);
      }
    }
    if (g.state === 'grab' && g.t > wind + (g.player ? 0.2 : 0.5)) { setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'hold') {
    const c = H.chimps[g.held], f = ahead(g.face, 4.2);
    c.G.p.pos = [g.pos[0] + f[0], g.pos[1] + 4.6 + Math.sin(g.t * 9) * 0.15, g.pos[2] + f[1]]; c.G.p.vel = [0, 0, 0]; c.G.p.face = wrap(g.face + Math.PI); c.G.p.grounded = false;
    const free = c.mash >= 7 || (has(c, 'escape') && g.t > 0.25);
    if (free || g.t > 1.9) {
      c.state = 'alive'; const out = ahead(g.face + (H.rand() - 0.5) * 1.2, 1);
      if (free) { launch(H, c, out[0] * 8, 9, out[1] * 8, 0.35); H.events.push({ k: 'wriggle', id: c.id }); }
      else { c.hits++; launch(H, c, out[0] * 32 * FAR, 22, out[1] * 32 * FAR, 2.1); H.events.push({ k: 'thrown', id: c.id, pos: c.G.p.pos.slice() }); talk(H, c, 'swat', 0.7, 1); }
      g.held = null; setState(g, 'chase'); g.cool = 1 / rage;
    }
  } else if (g.state === 'spin') {
    if (!g.hit && g.t >= wind) {
      g.hit = true; H.events.push({ k: 'swing', pos: g.pos.slice() });
      for (const c of H.chimps) { if (!hittable(c)) continue; const p = c.G.p.pos, d = dist(g.pos, p) || 1; if (d < 8 * big(g, 'reach') && p[1] - g.pos[1] < 3.2) smack(H, c, (p[0] - g.pos[0]) / d, (p[2] - g.pos[2]) / d, 26, 13); }
    }
    g.face = wrap(g.face + (g.t > wind - 0.15 && g.t < wind + 0.25 ? 15.7 * dt : 0));
    if (g.t > wind + (g.player ? 0.25 : 0.5)) { g.mark = null; setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'rock') {
    if (!g.hit && g.t >= wind + FLIGHT && g.mark.up !== undefined) { g.hit = true; knockDown(H, g.mark); }
    if (!g.hit && g.t >= wind + FLIGHT) { g.hit = true; shockwave(H, g.mark.x, g.mark.z, g.mark.core, g.mark.r); for (const [x, z] of g.mark.more || []) shockwave(H, x, z, g.mark.core, g.mark.r); }
    if (g.t > wind + FLIGHT + (g.player ? 0.05 : 0.3)) { g.mark = null; setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'clap') {          /* a blast of air in front: get out of the way or behind him */
    if (!g.hit && g.t >= wind) {
      g.hit = true; const f = ahead(g.face, 5); H.events.push({ k: 'slam', pos: [g.pos[0] + f[0], g.pos[1], g.pos[2] + f[1]], r: 9 });
      for (const c of H.chimps) { if (!hittable(c)) continue; const p = c.G.p.pos, d = dist(g.pos, p) || 1; if (d < 14 && Math.abs(wrap(faceTo(g.pos, p) - g.face)) < 0.55 && Math.abs(p[1] - g.pos[1]) < 7) smack(H, c, (p[0] - g.pos[0]) / d, (p[2] - g.pos[2]) / d, 17, 8); }
    }
    if (g.t > wind + (g.player ? 0.25 : 0.55)) { setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'charge') {
    if (g.t > wind && !g.hit) {
      const f = ahead(g.face, 29); g.vel = [f[0], 0, f[1]]; g.pos[0] += f[0] * dt; g.pos[2] += f[1] * dt; g.stride += dt * 12;
      for (const c of H.chimps) { if (!hittable(c) || g.hitList.includes(c.id)) continue; const p = c.G.p.pos, d = dist(g.pos, p) || 1; if (d < 3.6 && p[1] - g.pos[1] < 4) { g.hitList.push(c.id); const side = wrap(faceTo(g.pos, p) - g.face) > 0 ? 1.3 : -1.3, out = ahead(g.face + side, 1); smack(H, c, out[0], out[1], 20, 10); } }
      if (g.t >= wind + DASH) { g.hit = true; g.vel = [0, 0, 0]; }
    }
    if (g.t > wind + DASH + (g.player ? 0.15 : 0.5)) { setState(g, 'chase'); g.cool = g.player ? GAP : Math.max(GAP, RULES.rest / rage); }
  } else if (g.state === 'slip') {
    if (g.t > (g.daze || 1.5)) { setState(g, 'chase'); g.cool = 0.4; }
  } else if (g.state === 'roar') {
    if (!g.hit && g.t > 0.4) { g.hit = true; g.mad = 5; H.events.push({ k: 'roar', pos: g.pos.slice() }); talk(H, bot(H), 'roar', 0.7); }
    if (g.t > WIND.roar) { setState(g, 'chase'); g.cool = GAP; }
  }
  if (g.state !== 'leap' && g.state !== 'flung') { settle(H, dt); const k = (RULES.leash + 2) / Math.max(RULES.leash + 2, Math.hypot(g.pos[0], g.pos[2])); g.pos[0] *= k; g.pos[2] *= k; }
}

/* ---------- a computer chimp's thumbs ---------- */
/* the house is one room with one door. u: towards the door from the middle of the house, v: across */
function houseAt(H, q) { const h = H.home, ax = Math.abs(h[0]) > Math.abs(h[2]), s = -Math.sign(ax ? h[0] : h[2]); return { u: (ax ? q[0] - h[0] : q[2] - h[2]) * s, v: ax ? q[2] - h[2] : q[0] - h[0], at: (u, v) => (ax ? [h[0] + u * s, 0, h[2] + v] : [h[0] + v, 0, h[2] + u * s]) }; }
function indoors(H, q) { const k = houseAt(H, q); return Math.abs(k.u) < HOUSE && Math.abs(k.v) < HOUSE && q[1] - H.home[1] < 5.8; }
/* where to head first when the way goes through that door (null: walk as usual) */
function doorway(H, from, to) {
  const a = houseAt(H, from), inA = indoors(H, from), b = houseAt(H, to), inB = Math.abs(b.u) < HOUSE && Math.abs(b.v) < HOUSE;
  if (inA === inB) return null;
  if (inA) return a.u < HOUSE - 1.2 && Math.abs(a.v) > 2 ? a.at(Math.min(a.u, 3), 0) : a.at(HOUSE + 6, 0);
  if (a.u > HOUSE - 1 && Math.abs(a.v) < 2.8) return a.at(Math.min(2, a.u - 3), 0);          /* in front of it: straight in */
  if (a.u > HOUSE) return a.at(HOUSE + 2.5, 0);
  const side = a.v < 0 ? -1 : 1, wide = HOUSE + 3;
  return Math.abs(a.v) < HOUSE + 1.5 ? a.at(a.u, side * wide) : a.at(HOUSE + 3.5, side * (HOUSE + 1));          /* from the side or behind: round the corner */
}
function think(H, c, dt) {
  const b = c.bot, p = c.G.p, g = H.gorilla, me = H.chimps[0], inp = b.input, dg = dist(p.pos, g.pos);
  if (b.order && H.t > b.orderT) b.order = null;
  if (c.state === 'held') { b.hop -= dt; if (b.hop <= 0) { b.hop = 0.19 + H.rand() * 0.16; c.mash++; } return { yaw: inp.yaw }; }          /* wriggle */
  /* seeing an attack coming takes a moment, like it would a person */
  const threat = ['swat', 'slam', 'grab', 'leap', 'rock', 'clap', 'charge'].includes(g.state) && !g.hit;
  if (threat) b.seen += dt; else { b.seen = 0; b.dodged = false; b.roll = null; }
  if (threat && !b.dodged && b.seen > c.react) {
    const lane = g.state === 'clap' || g.state === 'charge', near = g.mark ? Math.hypot(p.pos[0] - g.mark.x, p.pos[2] - g.mark.z) < g.mark.r + 1 : lane ? dg < 24 && Math.abs(wrap(faceTo(g.pos, p.pos) - g.face)) < 0.6 : dg < 12.5;
    if (near) { b.dodged = true; if (H.rand() < c.dodge) b.roll = { at: H.t + Math.max(0, (g.state === 'leap' ? 1.25 : windOf(g)) - b.seen - 0.22 - H.rand() * 0.1), jump: g.mark && H.rand() < 0.4 }; }
  }
  b.think -= dt;
  if (b.think > 0) return inp;
  b.think = 0.11 + H.rand() * 0.07;
  const hunted = g.target === c.id && g.state !== 'guard' && dg < 26;
  let goal = null, sprint = true, mood;
  if (H.t < c.party && !hunted && dg > 16) return { yaw: inp.yaw };          /* a little dance after banking one */
  const away = () => { const k = faceTo(g.pos, p.pos) + b.side * 0.55; const f = ahead(k, 15); return [p.pos[0] + f[0], 0, p.pos[2] + f[1]]; };
  const nearest = H.loose.filter(x => dist(x.pos, p.pos) < 40 && dist(x.pos, g.pos) > 6).sort((x, y) => dist(x.pos, p.pos) - dist(y.pos, p.pos))[0];
  if (c.carry) {
    mood = 'carry'; goal = H.home;
    const toG = wrap(faceTo(p.pos, g.pos) - faceTo(p.pos, H.home));
    if (dg < 17 && Math.abs(toG) < 0.9) { const f = ahead(faceTo(p.pos, H.home) - Math.sign(toG || b.side) * 1.25, 14); goal = [p.pos[0] + f[0], 0, p.pos[2] + f[1]]; }          /* go round him, not through him */
  } else if (hunted && dg < 16) { mood = 'flee'; goal = away(); }
  else if (b.order === 'follow' && me.state === 'alive') { mood = 'follow'; goal = [me.G.p.pos[0] + Math.cos(c.id * 2) * 3.5, 0, me.G.p.pos[2] + Math.sin(c.id * 2) * 3.5]; sprint = dist(p.pos, goal) > 6; }
  else if (b.order === 'wait') { mood = 'wait'; goal = dg < 13 ? away() : null; }
  else if (b.order === 'distract' || (c.style === 'helper' && H.chimps.some(o => o !== c && o.carry && dist(o.G.p.pos, g.pos) < 18))) {
    mood = 'bait';
    if (b.mood !== 'bait') talk(H, c, 'bait', 0.8, 0.3);
    const f = ahead(g.face + Math.sin(H.t * 0.9 + c.id) * 0.8, 12.5); goal = [g.pos[0] + f[0], 0, g.pos[2] + f[1]]; sprint = dg < 10 || dist(p.pos, goal) > 8;
  } else {
    mood = 'fetch'; goal = nearest ? nearest.pos : H.pile;
    const guard = dist(g.pos, goal), looking = Math.abs(wrap(faceTo(g.pos, goal) - g.face)) < 1.2, busy = g.target !== null && g.target !== c.id;
    /* the sneaky ones hang about behind him until he is looking the other way */
    if (b.order !== 'rush' && c.style !== 'bold' && !(g.player && g.stam < 25) && guard < 14 && looking && !busy && dg < 34) {
      mood = 'sneak'; b.orbit += dt * 2.5 * b.side; const f = ahead(g.face + Math.PI + Math.sin(b.orbit * 0.3) * 0.5, 17); goal = [g.pos[0] + f[0], 0, g.pos[2] + f[1]]; sprint = dg < 12;
    }
  }
  const crate = !c.carry && !hunted && c.power === null && H.crates.find(q => q.who === 'c' && q.age > DROP.fall && dist(q.pos, p.pos) < 18 && dist(q.pos, g.pos) > 9);
  if (crate && mood !== 'bait') { goal = crate.pos; sprint = true; }
  const down = !c.carry && !hunted && H.chimps.find(o => o !== c && o.state === 'dead' && o.fell && o.respawn > 2 && dist(o.fell, p.pos) < 24 && dist(o.fell, g.pos) > 11);
  if (down) { goal = down.fell; sprint = true; mood = 'rescue'; }
  if (b.call && H.t < b.call.t && !c.carry && !hunted && dist(p.pos, b.call.pos) > 3) goal = b.call.pos;
  if (mood === 'flee' && dg > 8) { const h = H.hides.find(h => Math.hypot(h.x - p.pos[0], h.z - p.pos[2]) < 11 && Math.hypot(h.x - g.pos[0], h.z - g.pos[2]) > 12); if (h) goal = [h.x, 0, h.z]; }
  if (dg < 20 && dg > 6 && (hunted || c.carry) && H.rand() < (g.player ? 0.005 : 0.02)) peel(H, c.id, faceTo(p.pos, g.pos));
  b.mood = mood;
  const out = { mx: 0, mz: 0, yaw: inp.yaw };
  let step2;
  /* landed on their own roof (jumping down the mountain does it): walk off the door side, or they stand up there
     for ever over the spot they are trying to reach, far from the bananas and out of everyone's sight */
  if (p.grounded && p.pos[1] - H.home[1] > 4.5 && Math.abs(p.pos[0] - H.home[0]) < HOUSE + 1.4 && Math.abs(p.pos[2] - H.home[2]) < HOUSE + 1.4) { const f = ahead(faceTo(H.home, H.pile), 18); goal = [H.home[0] + f[0], 0, H.home[2] + f[1]]; }
  else if (goal && (step2 = doorway(H, p.pos, goal))) goal = step2;
  else if (goal && !p.climbing && p.grounded) goal = detour(H.L, p.pos, goal, 0.7, p.pos[1] + 1.2, p.pos[1] + 1.4);
  if (goal) {
    const d = dist(p.pos, goal);
    if (d > 1.1) { out.mz = 1; out.yaw = faceTo(p.pos, goal) + Math.sin(H.t * 2.3 + c.id * 4) * 0.1; out.sprint = sprint && d > 3; }
    /* stuck on something: hop, or try going round one side */
    if (out.mz && Math.hypot(p.vel[0], p.vel[2]) < 3 && !p.climbing) b.stuck += 0.15; else b.stuck = Math.max(0, b.stuck - 0.1);
    if (b.stuck > 0.55) { b.stuck = 0; b.sideT = H.t + 0.8; b.side = -b.side; out.jump = true; }
    if (H.t < b.sideT) out.yaw += b.side * 1.3;
    /* still wedged after hopping about: give up on the straight way and strike off somewhere else for a moment */
    if (!b.mark || dist(p.pos, b.mark) > 2.5 || !out.mz) { b.mark = p.pos.slice(); b.since = H.t; }
    if (H.t - b.since > 2.5 && !(c.pry > 0) && d > 2.5) { b.strayT = H.t + 1.4; b.stray = H.rand() * TAU; b.since = H.t; }
    if (H.t < b.strayT) { out.yaw = b.stray; out.mz = 1; out.jump = (H.t * 3 | 0) % 2 === 0; }
    /* showing off like everybody does */
    b.hop -= 0.14; if (b.hop <= 0 && d > 8 && mood !== 'sneak') { b.hop = 1.2 + H.rand() * 2.3; if (H.rand() < 0.2) out.jump = true; else b.slideFor = H.t + 0.8 + H.rand() * 0.6; }
    /* they slide the way a player does: down every slope, and under his arm when he swings */
    if (p.grounded && mood !== 'sneak' && Math.hypot(p.vel[0], p.vel[2]) > 9) {
      const downhill = A.height(H.L, p.pos[0] + p.vel[0] * 0.15, p.pos[2] + p.vel[2] * 0.15) < p.pos[1] - 0.4;
      if (downhill) b.slideFor = Math.max(b.slideFor || 0, H.t + 0.35); else if (g.state === 'swat' && dg < 12 && H.rand() < 0.3) b.slideFor = H.t + 0.8;
    }
    if (H.t < (b.slideFor || 0) && !out.jump) out.slide = true;
  } else out.yaw = faceTo(p.pos, g.pos);
  if (p.climbing && (mood === 'flee' || mood === 'carry') && p.grip < 25) out.jump = true;
  if (out.mz && c.dodge > 0.3 && !p.climbing) { const d = Obstacles.dodge(H, p, out.yaw); if (d) { out.yaw = d.yaw; if (d.jump && p.grounded && H.rand() < c.dodge) out.jump = true; } }
  if (p.climbing && indoors(H, p.pos)) out.jump = true;          /* nobody climbs their own walls from the inside */
  if (p.jet > 0 && dg < 18) out.jump = true;          /* up and over him */
  b.input = out; return out;
}

/* a person's gorilla never falls over: whatever would have tripped him only slows him for a moment. (With four chimps
   throwing peels and setting traps he spent the match on the floor) */
function keepFeet(H) {
  let tripped = false;
  for (const g of H.gorillas || [H.gorilla]) {
    if (!g.player || g.state !== 'slip') continue;
    setState(g, 'chase'); g.daze = 0; g.mud = Math.min(g.mud || 1, 0.65); g.mudT = Math.max(g.mudT || 0, 1.2); tripped = true;
  }
  if (tripped) for (const e of H.events) if (e.k === 'slipped') e.k = 'stumbled';          /* nobody is told he fell */
}
/* ---------- one step of the match. pin: your buttons (mx mz yaw sprint jump slide roll toss) ---------- */
/* pin: your buttons. As a chimp they drive your chimp; as the gorilla they drive him */
/* a heavy blow leaves a hole in the hill. Never on the summit or by the house, never under anything standing, and only so
   deep, so nobody can be trapped. Whatever was lying there goes down with the ground */
const DENT = { deep: 1.1, most: 1.5 };
function dent(H, x, z, r, deep) {
  const L = H.L; if (!L.mountain || Math.hypot(x, z) < 19 || Math.hypot(x - H.home[0], z - H.home[2]) < 16) return false;
  L.base = L.base || L.hills.slice();
  const low = H.crates.concat(H.litter).map(q => q.pos).concat((H.hides || []).map(q => q), (H.props || []).map(q => q), H.obs || [], (H.things || []).map(t => t.pos)).filter(q => q && Math.hypot((q[0] !== undefined ? q[0] : q.x) - x, (q[2] !== undefined ? q[2] : q.z) - z) < r + 2);
  const at = q => A.height(L, q[0] !== undefined ? q[0] : q.x, q[2] !== undefined ? q[2] : q.z), was = low.map(at);
  let changed = false;
  for (let j = Math.ceil((z - r + A.HALF) / A.CELL); j <= (z + r + A.HALF) / A.CELL; j++) for (let i = Math.ceil((x - r + A.HALF) / A.CELL); i <= (x + r + A.HALF) / A.CELL; i++) {
    if (i < 1 || j < 1 || i >= A.N || j >= A.N) continue;
    const nx = i * A.CELL - A.HALF, nz = j * A.CELL - A.HALF, d = Math.hypot(nx - x, nz - z); if (d >= r) continue;
    if (L.boxes.some(b => nx > b.x0 - A.CELL && nx < b.x1 + A.CELL && nz > b.z0 - A.CELL && nz < b.z1 + A.CELL) || L.cyls.some(c => !c.gone && Math.hypot(nx - c.x, nz - c.z) < c.r + A.CELL)) continue;
    if (L.keep && L.keep.some(q => Math.abs(nx - q[0]) < A.CELL && Math.abs(nz - q[1]) < A.CELL)) continue;
    const k = j * (A.N + 1) + i, to = Math.max(L.base[k] - DENT.most, L.hills[k] - (deep || DENT.deep) * (1 - (d / r) * (d / r)));
    if (to < L.hills[k] - 0.02) { L.hills[k] = to; changed = true; }
  }
  if (!changed) return false;
  low.forEach((q, n) => { const down = at(q) - was[n]; if (Array.isArray(q)) q[1] += down; else q.y += down; });
  (L.dents = L.dents || []).push([x, z, r]);
  return true;
}
/* ---------- walls and buildings come apart, only where they are hit. A box is cut into columns the first time something
   strikes it; a blow takes down the columns it reaches, from the top to about where it landed, and the rest stands. Only ever
   lower or gone, never bigger, so nobody can be shut in. The chimps' house always stands; landmarks crack but stay ---------- */
const unbreakable = b => b.gone || b.plank || b.made || b.kind === 'house' || b.kind === 'roof';
const PART = 2.2;          /* about how wide one column is */
function split(H, i) {
  const B = H.L.boxes, b = B[i]; if (!b || b.of !== undefined || b.kind === 'hidden' || b.kind === 'mark' || unbreakable(b)) return;
  const nx = Math.max(1, Math.min(5, Math.round((b.x1 - b.x0) / PART))), nz = Math.max(1, Math.min(5, Math.round((b.z1 - b.z0) / PART)));
  const whole = { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: b.y0, y1: b.y1 }, w = (b.x1 - b.x0) / nx, d = (b.z1 - b.z0) / nz;
  b.of = i; b.whole = whole;
  for (let u = nx - 1; u >= 0; u--) for (let v = nz - 1; v >= 0; v--) {          /* the box itself becomes the first column, the rest join the end */
    const q = u || v ? { y0: whole.y0, y1: whole.y1, kind: b.kind, of: i, whole } : b;
    q.x0 = whole.x0 + u * w; q.x1 = u === nx - 1 ? whole.x1 : whole.x0 + (u + 1) * w; q.z0 = whole.z0 + v * d; q.z1 = v === nz - 1 ? whole.z1 : whole.z0 + (v + 1) * d;
    if (q !== b) B.push(q);
  }
}
const columns = (H, i) => H.L.boxes.filter(q => q.of === i);
const gap = (b, x, z) => Math.hypot(x - Math.max(b.x0, Math.min(b.x1, x)), z - Math.max(b.z0, Math.min(b.z1, z)));
function wreck(H, x, y, z, r) {
  const B = H.L.boxes, reach = Math.max(1.2, Math.min(2.6, r * 0.3)), chunk = r >= 6 ? 3.2 : r >= 4 ? 2.4 : 1.2, many = B.length;
  for (let i = 0; i < many; i++) {          /* cut up whatever this blow touches */
    const b = B[i]; if (b.of === undefined && !unbreakable(b) && b.y1 >= y - 2 && b.y0 <= y + 9 && gap(b, x, z) <= reach) split(H, i);
  }
  const hit = [], marks = new Set();
  for (let i = 0; i < B.length; i++) {
    const b = B[i]; if (unbreakable(b) || b.y1 < y - 2 || b.y0 > y + 9 || gap(b, x, z) > reach) continue;
    if (b.kind === 'hidden' || b.kind === 'mark') { let k = i; while (k > 0 && B[k].kind !== 'mark') k--; marks.add(k); } else hit.push(b);
  }
  for (const b of hit) breakBox(H, b, y, chunk);
  for (const k of marks) { const b = B[k]; if ((b.hits || 0) < 4) { b.hits = (b.hits || 0) + 1; (H.broke = H.broke || new Set()).add(k); H.events.push({ k: 'wrecked', pos: [(b.x0 + b.x1) / 2, Math.max(y, b.y1) + 2, (b.z0 + b.z1) / 2], w: 2, d: 2 }); } }
}
function breakBox(H, b, y, chunk) {
  if (b.gone) return;
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, ground = A.height(H.L, cx, cz), was = b.y1;
  b.was = b.was || { y0: b.y0, y1: b.y1 }; (H.broke = H.broke || new Set()).add(b.of === undefined ? H.L.boxes.indexOf(b) : b.of); b.hits = (b.hits || 0) + 1;
  H.events.push({ k: 'wrecked', pos: [cx, Math.max(ground + 0.5, was), cz], w: (b.x1 - b.x0) / 2, d: (b.z1 - b.z0) / 2 });
  const raze = () => { b.gone = true; b.y0 = b.y1 = -99; };
  if (b.y0 > ground + 0.8) { if (b.hits >= 2 || was - b.y0 <= chunk * 0.5) raze(); }          /* something hanging in the air cracks, then falls */
  else { const to = Math.min(was - chunk, Math.max(y + 1.2, was - 9)); if (to - ground < 0.9) raze(); else b.y1 = to; }          /* all above the blow comes down */
  if (b.gone || b.y1 < was) { const at = { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }; unprop(H, at, was, 0); settleOn(H, at); }
}
/* whatever rested on it falls once nothing at all is left underneath */
function unprop(H, under, top, depth) {
  if (depth > 6) return;
  const over = (a, c) => a.x1 > c.x0 + 0.2 && a.x0 < c.x1 - 0.2 && a.z1 > c.z0 + 0.2 && a.z0 < c.z1 - 0.2;
  for (const c of H.L.boxes) {
    if (unbreakable(c) || c.kind === 'hidden' || c.kind === 'mark' || !over(under, c) || c.y0 < top - 0.6 || c.y0 > top + 0.6) continue;
    if (H.L.boxes.some(q => q !== c && !q.gone && over(q, c) && q.y1 >= c.y0 - 0.1 && q.y0 < c.y0 - 0.1)) continue;          /* still held up somewhere */
    const was = c.y1; c.was = c.was || { y0: c.y0, y1: c.y1 }; (H.broke = H.broke || new Set()).add(c.of === undefined ? H.L.boxes.indexOf(c) : c.of); c.gone = true; c.y0 = c.y1 = -99; unprop(H, c, was, depth + 1); settleOn(H, c);
  }
}
/* things that were lying on it come down with it */
function settleOn(H, b) {
  const over = (x, z) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1;
  for (const q of H.crates.concat(H.litter)) if (over(q.pos[0], q.pos[2])) q.pos[1] = A.floorAt(H.L, q.pos[0], q.pos[2], q.pos[1]).y;
  for (const q of (H.hides || []).concat(H.props || [], H.eggs || [])) if (over(q.x, q.z)) q.y = A.floorAt(H.L, q.x, q.z, q.y).y;
}
/* how the broken walls stand, for a friend: which box, and each of its columns in turn */
const r2_ = v => Math.round(v * 100) / 100;
const wallState = H => [...(H.broke || [])].map(i => { const b = H.L.boxes[i], parts = b.of === undefined ? [b] : columns(H, i); return [i, parts.map(q => [r2_(q.y0), r2_(q.y1), q.hits || 0, q.gone ? 1 : 0])]; });
function walls(H, list) {
  for (const [i, parts] of list) {
    const b = H.L.boxes[i]; if (!b) continue;
    if (parts.length > 1) split(H, i);
    const mine = b.of === undefined ? [b] : columns(H, i);
    parts.forEach((p, n) => { const q = mine[n]; if (!q) return; if (!q.was && (p[1] !== r2_(q.y1) || p[2])) q.was = { y0: q.y0, y1: q.y1 }; q.y0 = p[0]; q.y1 = p[1]; q.hits = p[2]; q.gone = !!p[3]; });
  }
}
/* every slam in the list digs its hole once */
function crater(H) {
  const many = H.events.length;          /* what breaks adds to the list as we go */
  for (let n = 0; n < many; n++) { const e = H.events[n]; if (e.dug || (e.k !== 'slam' && e.k !== 'swing')) continue; e.dug = true;
    if (e.k === 'slam') { const h = holeOf(e); dent(H, e.pos[0], e.pos[2], h.r, h.deep); wreck(H, e.pos[0], e.pos[1], e.pos[2], e.r); }
    else { const f = ahead(H.gorilla.face, 5); wreck(H, e.pos[0] + f[0], e.pos[1] + 2, e.pos[2] + f[1], 4); } }          /* a punch goes through masonry too */
}
/* how wide and deep a blow digs: a thrown rock makes a little pit, a leap or a slam a real crater */
function holeOf(e) { return e.r >= 4 ? { r: Math.min(6.5, e.r * 0.7), deep: e.r >= 6 ? 1.4 : 1.1 } : { r: Math.max(2.2, e.r), deep: 0.55 }; }
function step(H, pin, dt) {
  if (H.gorilla.player && !H.gorilla.remote) H.gorilla.input = H.mode === 'seek' && H.modeT < Modes.HIDE ? {} : pin;          /* counting: no peeking and no walking */
  if (H.hold > 0 && H.phase === 'play') { waiting(H, dt); flush(H); return; }          /* nobody moves while the tools are being chosen */
  if (H.phase !== 'play') { for (const c of H.chimps) if (c.state === 'alive') A.step(c.G, { yaw: c.G.p.face }, dt); H.t += dt; flush(H); return; }
  H.t += dt; H.left = Math.max(0, H.left - dt);
  const before = H.events.length;
  if (!H.final && H.left <= H.lastAt) { H.final = true; H.events.push({ k: 'final' }); talk(H, bot(H), 'last', 3, 0.6); }
  for (const c of H.chimps) {
    c.immune = Math.max(0, c.immune - dt);
    c.safe = !Modes.hiding(H) && dist(c.G.p.pos, H.home) < RULES.homeR * val(c, 'den', 1) && c.G.p.pos[1] - H.home[1] < 5;
    if (c.state === 'dead') { c.respawn -= dt; if (c.respawn <= 0) revive(H, c); continue; }
    let inp;
    if (c.remote) inp = { jump: false, toss: c.wantToss, yaw: c.tossYaw || 0 }; else if (c.player) inp = pin;
    else if (H.gorillas.length > 1) { let near = H.gorillas[0]; for (const g of H.gorillas) if (dist(c.G.p.pos, g.pos) < dist(c.G.p.pos, near.pos)) near = g; H.gorilla = near; inp = think(H, c, dt); H.gorilla = H.gorillas[0]; }
    else if (Modes.hiding(H)) inp = Modes.hider(H, c, dt);
    else inp = think(H, c, dt);
    if (Modes.hiding(H) && c.player) { inp = Modes.hideInput(H, c, inp); if (inp.whistle) Modes.whistle(H, c); }
    if (!c.player && c.bot.roll && H.t >= c.bot.roll.at) { const f = faceTo(H.gorilla.pos, c.G.p.pos) + c.bot.side * 0.7; inp = { mz: 1, yaw: f, roll: !c.bot.roll.jump, jump: c.bot.roll.jump, sprint: true }; if (H.t >= c.bot.roll.at + 0.35) c.bot.roll = null; }
    if (c.state === 'held') { const press = !!inp.jump && !c.grabHeld; c.grabHeld = !!inp.jump; if (c.player && press) c.mash++; continue; }
    if (!c.remote) { A.step(c.G, inp, dt); Obstacles.wade(H, c.G.p); } else c.G.p.hurt = Math.max(0, c.G.p.hurt - dt);
    if (!c.player) c.G.events.length = 0;
    const p = c.G.p;
    /* throwing your banana to a friend */
    const toss = !!inp.toss && !c.tossHeld; c.tossHeld = !!inp.toss;
    if (toss && c.carry) {
      let f = ahead(inp.yaw, 1), vel = [f[0] * 17, 8.5, f[1] * 17], best = 0.6;
      for (const o of H.chimps) { if (o === c || o.state !== 'alive' || o.carry) continue; const q = o.G.p.pos, d = dist(p.pos, q), off = Math.abs(wrap(faceTo(p.pos, q) - inp.yaw)); if (d > 3 && d < 24 && off < best) { best = off; const t = clamp(d / 18, 0.4, 1.2); vel = [(q[0] - p.pos[0]) / t, (q[1] - p.pos[1]) / t + 10 * t, (q[2] - p.pos[2]) / t]; } }
      drop(H, c, vel); c.noPick = H.t + 0.6;
    }
    if (p.hurt > 0) { c.pry = 0; continue; }
    if (!c.carry && H.t > (c.noPick || 0)) {
      const i = H.loose.findIndex(x => (x.t > 0.45 || x.by !== c.id) && Math.hypot(x.pos[0] - p.pos[0], x.pos[2] - p.pos[2]) < val(c, 'magnet', 1.8) && Math.abs(x.pos[1] - p.pos[1] - 0.6) < 2 + val(c, 'magnet', 0));
      if (i >= 0) { c.gold = !!H.loose[i].gold; H.loose.splice(i, 1); c.carry = true; H.events.push({ k: 'pick', id: c.id }); }
      else if (H.t >= H.ready && dist(p.pos, H.pile) < RULES.pileR * val(c, 'arms', 1) && p.pos[1] - H.pile[1] < 3) { c.pry += dt * (typeOf(c) === 2 ? 1.35 : 1) * val(c, 'pull', 1) * (H.butterT > 0 ? H.butter : 1); if (c.pry >= RULES.pry) { c.pry = 0; c.carry = true; c.gold = H.goldT <= 0; if (c.gold) { H.goldT = GOLDEN; H.events.push({ k: 'golden', id: c.id }); } H.ready = H.t + RULES.again; H.chimps.forEach(o => { o.pry = 0; }); H.events.push({ k: 'pick', id: c.id }); talk(H, c, 'grab', 0.5); if (H.mudNext === Infinity && H.L.mountain) H.mudNext = H.t + 1.5; } }
      else c.pry = 0;
    } else c.pry = 0;
    if (c.carry && c.safe) {
      c.carry = false; c.party = H.t + 1.6; const extra = val(c, 'double', 0); if (extra) { c.power = null; c.powerT = 0; } const worth = (c.gold ? 3 : 1) + extra; c.gold = false; c.score += worth; H.score = Math.min(H.goal, H.score + worth); H.events.push({ k: 'score', id: c.id, pos: p.pos.slice() });
      if (c.player) talk(H, bot(H), 'yourScore', 0.8); else talk(H, c, 'score', 0.6);
      if (H.score === H.goal - 2) talk(H, bot(H), 'close', 2, 1.5);
    }
    /* carrying a banana slows you down a little */
    if (c.carry && !has(c, 'haul') && !c.remote && p.grounded && !p.sliding && p.roll <= 0) { const s = Math.hypot(p.vel[0], p.vel[2]), top = carryTop(c) * (p.boost || 1); if (s > top) { p.vel[0] *= top / s; p.vel[2] *= top / s; } }
  }
  /* chimps shoulder each other aside rather than standing inside one another */
  for (let i = 0; i < H.chimps.length; i++) for (let j = i + 1; j < H.chimps.length; j++) {
    const a = H.chimps[i], b = H.chimps[j]; if (a.state !== 'alive' || b.state !== 'alive') continue;
    const p = a.G.p, q = b.G.p; if (a.remote || b.remote || p.climbing || q.climbing || p.mantle || q.mantle) continue;
    let dx = q.pos[0] - p.pos[0], dz = q.pos[2] - p.pos[2]; const d = Math.hypot(dx, dz);
    if (d >= 1.25 || Math.abs(q.pos[1] - p.pos[1]) > 1.3) continue;
    if (d < 0.01) { dx = 1; dz = 0; } const push = (1.25 - d) * Math.min(1, dt * 14) / 2 / (d < 0.01 ? 1 : d);          /* never divide by next to nothing: it flung them out of the world */
    p.pos[0] -= dx * push; p.pos[2] -= dz * push; q.pos[0] += dx * push; q.pos[2] += dz * push;
  }
  H.gorilla = H.gorillas[(H.beat = (H.beat || 0) + 1) % H.gorillas.length]; stepSupply(H, dt); H.gorilla = H.gorillas[0];          /* traps work on whichever of them walks in */
  if (H.gorillas.length > 1) {
    for (const g of H.gorillas) { H.gorilla = g; stepTricks(H, dt / (g === H.gorillas[0] ? 1 : 1e9)); stepStrength(H, dt); if (!H.frozen) stepGorilla(H, dt); }
    H.gorilla = H.gorillas[0];
  } else { stepTricks(H, dt); stepStrength(H, dt); if (!H.frozen) stepGorilla(H, dt); }
  stepMountain(H, dt);
  stepObstacles(H, dt);
  crater(H);
  stepLoose(H, dt); stepSeason(H, dt);
  Features.stepBridges(H, dt);
  Features.stepEvent(H, dt, (c, dx, dz) => smack(H, c, dx, dz, 17, 11), (g, secs) => { if (!(g.sureT > 0) && ['guard', 'chase'].includes(g.state)) { setState(g, 'slip'); g.daze = secs; g.vel = [0, 0, 0]; g.mark = null; } });
  Modes.step(H, dt, H.events.slice(before), A);
  keepFeet(H);
  const over = Modes.result(H); if (over) end(H, over);
  flush(H);
}
function end(H, result) {
  H.phase = result; H.events.push({ k: result });
  for (const g of H.gorillas) if (g.held !== null) { if (!H.chimps[g.held].gone) H.chimps[g.held].state = 'alive'; g.held = null; }
  setState(H.gorilla, result === 'won' ? 'sulk' : 'roar'); H.gorilla.mark = null;
  for (const c of H.chimps) if (!c.player) talk(H, c, result === 'won' ? 'win' : 'lose', 3, 0.6 + H.rand() * 2);
}
function flush(H) { for (let i = 0; i < H.queue.length; i++) if (H.queue[i].at <= H.t) { const m = H.queue.splice(i--, 1)[0]; post(H, m.who, m.col, m.text, m.id, m.line); } }

function takeGorilla(H) { H.gorilla.player = false; H.gorilla.remote = false; }
/* how good the computer gorilla is, by the difficulty you pick: easy, normal, hard. None of it touches a person playing him */
const SMART = [{ run: 1.2, quick: 0.96, leap: 2.5, back: true, respawn: 1.3, goal: 10, time: 120 }, { run: 1.5, quick: 1.16, leap: 2, back: true, respawn: 1.5, goal: 15, time: 180 }, { run: 1.48, quick: 1.13, leap: 1.5, back: true, respawn: 1.9, goal: 25, time: 240 }];
const BLOWS = ['swat', 'slam', 'grab', 'spin', 'leap', 'rock', 'clap', 'charge'];
const smart = H => (H.gorilla.player ? null : SMART[H.level]);
const API = { wreck, walls, wallState, split, dent, holeOf, rollStep, SMART, splash, BALL, smash, fell, pickUp, peel, ping, carryTop, HELP, PEEL, detour, PICK, TOOLS, choose, useTool, SLOTS, use, syncBoxes, raise, CHOICES, rulesOf, PWIND, windOf, DROP, ITEMS, has, val, give, empower, RING, GKEYS, FLIGHT, LINES, WIND, RULES, CREW, createMatch, step, say, takeOver, takeGorilla, odds, pickGorilla };
if (typeof module !== 'undefined') module.exports = API; else root.Heist = API;
})(typeof window !== 'undefined' ? window : globalThis);
