/* The 200 things you can find in a crate. Each is one or two effects, works the moment you touch it and wears off.
   Effect: [what it says, a describing word, a thing, its strength weak/normal/strong, how long weak/normal/strong (0 = at once)] */
(function (root) {
'use strict';
const CHIMP = {
  jet: ['fly: hold jump', 'Rocket', 'Jetpack', [1, 1, 1], [4, 6, 9]],
  speed: ['faster', 'Turbo', 'Sneakers', [1.25, 1.4, 1.6], [7, 9, 10]],
  jump: ['jump higher', 'Bouncy', 'Springs', [1.3, 1.5, 1.75], [8, 10, 12]],
  float: ['float', 'Feather', 'Balloon', [0.7, 0.55, 0.4], [8, 10, 12]],
  shield: ['blocks hits', 'Bubble', 'Shield', [1, 2, 3], [12, 14, 16]],
  ghost: ['invisible', 'Ghost', 'Cloak', [1, 1, 1], [5, 7, 10]],
  peel: ['drops peels', 'Slippy', 'Peel Bag', [3, 5, 8], [6, 8, 10]],
  decoy: ['sends a decoy', 'Copycat', 'Dummy', [1, 2, 3], [7, 8, 9]],
  pull: ['grab faster', 'Grabby', 'Gloves', [1.6, 2.3, 3.2], [10, 12, 14]],
  haul: ['run with bananas', 'Sturdy', 'Backpack', [1, 1, 1], [10, 13, 16]],
  magnet: ['banana magnet', 'Magnet', 'Hook', [4, 6, 9], [10, 12, 14]],
  double: ['next banana counts double', 'Golden', 'Basket', [1, 1, 2], [12, 16, 18]],
  blink: ['teleport ahead', 'Warp', 'Button', [13, 19, 27], [0, 0, 0]],
  launch: ['super launch', 'Cannon', 'Barrel', [18, 23, 29], [0, 0, 0]],
  daze: ['stuns the gorilla', 'Thunder', 'Coconut', [0.8, 1.2, 1.7], [0, 0, 0]],
  blind: ['blinds the gorilla', 'Smoky', 'Bomb', [1, 1, 1], [3, 5, 7]],
  mud: ['slows the gorilla', 'Muddy', 'Bucket', [0.72, 0.58, 0.42], [6, 8, 10]],
  tiny: ['hard to hit', 'Tiny', 'Potion', [0.4, 0.55, 0.7], [8, 10, 12]]
};
const GORILLA = {
  turbo: ['faster', 'Raging', 'Boots', [1.22, 1.35, 1.5], [7, 9, 10]],
  rage: ['quick attacks', 'Furious', 'War Paint', [1, 1, 1], [5, 7, 9]],
  xray: ['sees every chimp', 'Eagle', 'Goggles', [1, 1, 1], [6, 8, 11]],
  traps: ['lays traps', 'Sticky', 'Trap Sack', [3, 5, 8], [0, 0, 0]],
  breath: ['endless breath', 'Deep', 'Lungs', [1, 1, 1], [7, 10, 13]],
  reach: ['longer reach', 'Long', 'Gauntlets', [1.2, 1.38, 1.55], [8, 10, 12]],
  force: ['harder hits', 'Iron', 'Knuckles', [1.3, 1.55, 1.85], [8, 10, 12]],
  quake: ['ground quake', 'Quaking', 'Drum', [8, 10.5, 13], [0, 0, 0]],
  suck: ['pulls chimps in', 'Vacuum', 'Horn', [12, 17, 23], [0, 0, 0]],
  freeze: ['freezes chimps nearby', 'Frosty', 'Crystal', [8, 11, 15], [0, 0, 0]],
  recall: ['loose bananas go home', 'Homing', 'Whistle', [1, 40, 80], [0, 0, 0]],          /* the stronger ones give back some breath too */
  steady: ['cannot be slipped or slowed', 'Grounded', 'Sandals', [1, 1, 1], [10, 14, 18]],
  throne: ['may stay in the circle', 'Royal', 'Throne', [1, 1, 1], [8, 11, 14]],
  chill: ['slows all chimps', 'Heavy', 'Fog', [0.82, 0.72, 0.62], [5, 7, 9]]
};
const ITEMS = [], SIZE = ['Mini ', '', 'Mega '];
function build(side, table, pairs) {
  const keys = Object.keys(table);
  for (const k of keys) for (let s = 0; s < 3; s++) { const e = table[k]; ITEMS.push({ side, name: SIZE[s] + e[1] + ' ' + e[2], fx: [[k, e[3][s]]], t: e[4][s] || 3, tags: [e[0]] }); }
  /* then pairs, stepping through every couple in a mixed-up order so they are well spread */
  const all = []; for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) all.push([keys[i], keys[j]]);
  for (let n = 0, at = 0; n < pairs; n++, at = (at + 37) % all.length) { const [a, b] = all[at], x = table[a], y = table[b]; ITEMS.push({ side, name: x[1] + ' ' + y[2], fx: [[a, x[3][1]], [b, y[3][1]]], t: Math.max(x[4][1], y[4][1]) || 3, tags: [x[0], y[0]] }); }
}
build('c', CHIMP, 130 - Object.keys(CHIMP).length * 3);
build('g', GORILLA, 70 - Object.keys(GORILLA).length * 3);
/* a hundred more effects... (added after the first two hundred, so their numbers never change) */
const CHIMP2 = {
  climb: ['climb faster', 'Spider', 'Grips', [1.5, 2, 2.8], [9, 12, 15]],
  air: ['jump again in the air', 'Winged', 'Anklets', [1, 1, 1], [9, 12, 15]],
  slide: ['slide much faster', 'Greased', 'Board', [1.6, 2.4, 3.4], [9, 12, 15]],
  arms: ['grab the pile from farther', 'Stretchy', 'Arms', [1.6, 2.1, 2.8], [10, 13, 16]],
  open: ['open crates faster', 'Handy', 'Crowbar', [2, 3, 5], [12, 16, 20]],
  lucky: ['two more finds', 'Lucky', 'Coin', [1, 2, 3], [0, 0, 0]],
  escape: ['break free when grabbed', 'Slippery', 'Butter', [1, 1, 1], [9, 13, 17]],
  second: ['survive a squash', 'Phoenix', 'Feather', [1, 1, 1], [10, 14, 18]],
  rally: ['all chimps faster', 'Victory', 'Banner', [1.2, 1.3, 1.42], [6, 8, 10]],
  time: ['more time on the clock', 'Golden', 'Hourglass', [10, 20, 30], [0, 0, 0]],
  share: ['protects the whole troop', 'Guardian', 'Charm', [2, 3.5, 5], [0, 0, 0]],
  den: ['bigger hideout', 'Roomy', 'Carpet', [1.4, 1.9, 2.5], [10, 14, 18]]
};
const GORILLA2 = {
  lock: ['locks the banana pile', 'Heavy', 'Padlock', [4, 6, 9], [0, 0, 0]],
  drop: ['makes chimps drop bananas', 'Booming', 'Gong', [25, 45, 90], [0, 0, 0]],
  pocket: ['empties chimp pockets', 'Sneaky', 'Glove', [1, 2, 4], [0, 0, 0]],
  hush: ['chimps cannot use items', 'Silent', 'Bell', [5, 8, 12], [0, 0, 0]],
  butter: ['chimps grab slower', 'Sappy', 'Honey', [0.6, 0.45, 0.3], [9, 12, 15]],
  sleep: ['knocked out chimps wait longer', 'Sleepy', 'Pillow', [3, 5, 8], [10, 14, 18]],
  clock: ['less time for chimps', 'Ticking', 'Watch', [10, 18, 28], [0, 0, 0]],
  stomp: ['every step shakes', 'Stomping', 'Anklet', [5.5, 7, 8.5], [6, 8, 10]],
  spring: ['leap again and again', 'Spring', 'Heels', [1, 1, 1], [7, 10, 13]],
  reclaim: ['takes a banana back', 'Greedy', 'Basket', [1, 2, 3], [0, 0, 0]]
};
/* ...and a hundred that build things */
const CHIMP3 = {
  bounce: ['builds a bounce pad', 'Springy', 'Trampoline'], wall: ['builds a wall', 'Sturdy', 'Barricade'], tower: ['builds a climbing tower', 'Tall', 'Lookout'],
  pad: ['lays a speed strip', 'Zippy', 'Runway'], tar: ['pours tar that slows him', 'Gooey', 'Tar Pit'], ice: ['lays ice he slips on', 'Icy', 'Rink'],
  net: ['hides a net that holds him', 'Hidden', 'Net'], turret: ['builds a coconut thrower', 'Coconut', 'Catapult'], smoke: ['makes a smoke cloud to hide in', 'Misty', 'Cloud'],
  dome: ['raises a safe dome', 'Safe', 'Bunker'], mine: ['buries a banana bomb', 'Banana', 'Mine'], crow: ['puts up a scarecrow decoy', 'Straw', 'Scarecrow']
};
const GORILLA3 = {
  spikes: ['grows spikes', 'Spiky', 'Patch'], rampart: ['raises a rock wall', 'Stone', 'Rampart'], swamp: ['makes a swamp that slows chimps', 'Murky', 'Swamp'],
  eye: ['plants a watching totem', 'Watching', 'Totem'], geyser: ['opens a geyser', 'Boiling', 'Geyser'], magnet: ['plants a chimp magnet', 'Pulling', 'Post'],
  cage: ['sets a cage', 'Iron', 'Cage'], bomb: ['drops a timed boulder', 'Ticking', 'Boulder'], vines: ['grows grabbing vines', 'Creeping', 'Vines'], fire: ['lights a fire that speeds him', 'Blazing', 'Bonfire']
};
const MADE = ['Small ', '', 'Giant '];
function things(side, table, count) {
  const keys = Object.keys(table);
  for (const k of keys) for (let s = 0; s < 3; s++) { const e = table[k]; ITEMS.push({ side, name: MADE[s] + e[1] + ' ' + e[2], fx: [['make_' + k, s + 1]], t: 3, tags: [e[0]] }); }
  const all = []; for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) all.push([keys[i], keys[j]]);
  for (let n = keys.length * 3, at = 0; n < count; n++, at = (at + 37) % all.length) { const [a, b] = all[at]; ITEMS.push({ side, name: table[a][1] + ' ' + table[b][2] + ' Kit', fx: [['make_' + a, 2], ['make_' + b, 2]], t: 3, tags: [table[a][0], table[b][0]] }); }
}
build('c', CHIMP2, 60 - Object.keys(CHIMP2).length * 3);
build('g', GORILLA2, 40 - Object.keys(GORILLA2).length * 3);
things('c', CHIMP3, Object.keys(CHIMP3).length * 3);
things('g', GORILLA3, Object.keys(GORILLA3).length * 3);
/* ...and weapons: they stay in your slot, one shot per press, aimed for you at the other side */
const WEAPONS = {
  coconut: ['c', 'coconuts stun him', 'Coconut Blaster'], boomerang: ['c', 'boomerang stuns from far', 'Banana Boomerang'], sling: ['c', 'slingshot slows him', 'Slingshot'], hammer: ['c', 'hammer flattens him', 'Toy Hammer'],
  rocket: ['c', 'rocket blasts him back', 'Banana Bazooka'], ray: ['c', 'ray freezes him', 'Freeze Ray'], mudgun: ['c', 'mud gun slows him', 'Mud Soaker'], pie: ['c', 'pie blinds him', 'Cream Pie'],
  cannon: ['g', 'cannon blasts a chimp', 'Boulder Cannon'], club: ['g', 'club swats chimps', 'Tree Club'], lasso: ['g', 'lasso drags a chimp', 'Vine Lasso'], bees: ['g', 'bees hold chimps', 'Bee Jar'], zap: ['g', 'lightning stops a chimp', 'Storm Staff']
};
const ROUNDS = { c: [3, 5, 7], g: [3, 5] }, GRADE = ['Toy ', '', 'Golden '];
for (const [k, [side, says, name]] of Object.entries(WEAPONS)) ROUNDS[side].forEach((n, s) => ITEMS.push({ side, name: GRADE[side === 'g' ? s + 1 : s] + name, fx: [['gun_' + k, s + 1]], t: 3, ammo: n, tags: [says] }));
/* how much fuss opening it deserves: 2 a great prize (flash, blast, light), 1 a good one (sparks), 0 a small one (just the lid) */
const GREAT = ['jet', 'ghost', 'double', 'launch', 'daze', 'rage', 'quake', 'freeze', 'throne', 'xray', 'lucky', 'second', 'time', 'reclaim', 'gun_rocket', 'gun_hammer', 'gun_zap', 'make_turret', 'make_dome', 'make_tower', 'make_rampart', 'make_cage'], SMALL = ['jump', 'float', 'peel', 'tiny', 'haul', 'magnet', 'steady', 'recall', 'chill', 'climb', 'slide', 'arms', 'open', 'den'];
for (const it of ITEMS) it.tier = it.fx.some(f => GREAT.includes(f[0])) || it.name.startsWith('Mega ') ? 2 : it.fx.every(f => SMALL.includes(f[0])) ? 0 : 1;
const used = new Set();
for (const it of ITEMS) { let name = it.name, n = 2; while (used.has(name)) name = it.name + ' ' + n++; it.name = name; used.add(name); }
/* THE TOOL BELT: before a round everyone picks two of these (thirty each side). They recharge instead of running out. */
const BELT = {
  c: 'jet speed jump float shield ghost peel decoy magnet double blink launch daze blind mud climb air slide escape rally make_bounce make_wall make_tower make_tar make_turret make_dome gun_coconut gun_boomerang gun_hammer gun_ray pull haul tiny arms open lucky second time share den make_pad make_ice make_net make_smoke make_mine make_crow gun_sling gun_rocket gun_mudgun gun_pie',
  g: 'turbo rage xray traps breath reach force quake suck freeze recall steady chill drop hush butter stomp spring make_spikes make_rampart make_swamp make_eye make_geyser make_magnet make_cage make_bomb make_vines gun_cannon gun_lasso gun_zap throne lock pocket sleep clock reclaim make_fire gun_club gun_bees gale rush pounce heavy drift sticky calm trail giant rattle claw'
};
const RECHARGE = { time: 40, lock: 30, reclaim: 60, clock: 45, second: 30, lucky: 30, share: 26, pocket: 30, sleep: 30, rattle: 28, claw: 24, rush: 14, pounce: 14, jet: 20, shield: 22, ghost: 22, double: 30, blink: 12, launch: 10, daze: 24, blind: 24, escape: 24, rally: 26, make_tower: 20, make_turret: 22, make_dome: 22, rage: 24, xray: 18, quake: 16, suck: 20, freeze: 24, drop: 26, hush: 28, traps: 20, make_cage: 22, gun_coconut: 7, gun_boomerang: 7, gun_hammer: 9, gun_ray: 10, gun_cannon: 8, gun_lasso: 10, gun_zap: 12 };
/* gorilla powers that are only ever tools, never in a crate: what it says, its name, how strong, how long */
const EXTRA = {
  gale: ['blows chimps far away', 'Howling', 'Gale', 16, 3], rush: ['jumps back to the bananas', 'Homeward', 'Vine', 1, 3], pounce: ['lands on the nearest thief', 'Pouncing', 'Claws', 1, 3],
  heavy: ['chimps can barely jump', 'Leaden', 'Anklets', 0.55, 9], drift: ['chimps float helplessly', 'Lighter Than', 'Air', 0.4, 7], sticky: ['thieves crawl', 'Guilty', 'Glue', 0.45, 7],
  calm: ['every attack ready at once', 'Deep', 'Breath', 1, 3], trail: ['leaves traps as he walks', 'Prickly', 'Footsteps', 0.7, 9], giant: ['reaches far and hits hard', 'Giant', 'Growth', 1.35, 9],
  rattle: ['chimp tools go cold', 'Rattling', 'Skull', 14, 3], claw: ['snatches bananas home', 'Long', 'Arm', 16, 3]
};
const TOOLS = { c: [], g: [] };
for (const side of ['c', 'g']) for (const key of BELT[side].split(' ')) {
  const bare = key.replace(/^(make|gun)_/, ''), gun = key.startsWith('gun_'), make = key.startsWith('make_');
  const x = EXTRA[key], e = gun ? null : x ? [x[0], x[1], x[2], [x[3], x[3], x[3]], [x[4], x[4], x[4]]] : make ? (side === 'c' ? CHIMP3 : GORILLA3)[bare] : (side === 'c' ? CHIMP[key] || CHIMP2[key] : GORILLA[key] || GORILLA2[key]);
  const w = gun ? WEAPONS[bare] : null, t = gun || make ? 0 : e[4][1];
  TOOLS[side].push(ITEMS.length);
  ITEMS.push({ side, tool: true, name: gun ? w[2] : e[1] + ' ' + e[2], fx: [[key, gun || make ? 2 : e[3][1]]], t: t || 3, lasts: t > 0, ammo: gun ? 1 : undefined, tags: [gun ? w[1] : e[0]], cd: RECHARGE[key] || 15, tier: gun ? 1 : 0 });
}
const API = { ITEMS, TOOLS, CHIMP, GORILLA };
if (typeof module !== 'undefined') module.exports = API; else root.Items = API;
})(typeof window !== 'undefined' ? window : globalThis);
