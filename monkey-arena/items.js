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
  rage: ['no cooldowns', 'Furious', 'War Paint', [1, 1, 1], [5, 7, 9]],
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
/* how much fuss opening it deserves: 2 a great prize (flash, blast, light), 1 a good one (sparks), 0 a small one (just the lid) */
const GREAT = ['jet', 'ghost', 'double', 'launch', 'daze', 'rage', 'quake', 'freeze', 'throne', 'xray'], SMALL = ['jump', 'float', 'peel', 'tiny', 'haul', 'magnet', 'steady', 'recall', 'chill'];
for (const it of ITEMS) it.tier = it.fx.some(f => GREAT.includes(f[0])) || it.name.startsWith('Mega ') ? 2 : it.fx.every(f => SMALL.includes(f[0])) ? 0 : 1;
const API = { ITEMS, CHIMP, GORILLA };
if (typeof module !== 'undefined') module.exports = API; else root.Items = API;
})(typeof window !== 'undefined' ? window : globalThis);
