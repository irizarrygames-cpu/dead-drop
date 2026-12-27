'use strict';
/* the 1,000 things added to the shop: colours, trousers, faces, hats and things for your neck. Only data: what each one
   is called, its shape and colour, how rare it is and what it costs. No DOM: tools/cosmetics-test.js runs it in Node. */
(function (root) {
/* how many of each there were before (look slots 0 fur, 1 trousers, 2 face, 3 hat, 4 neck) */
const BASE = [12, 6, 4, 6, 3];
const TIERS = [
  { name: 'COMMON', css: '#c9d1dc', lo: 100, hi: 300 },
  { name: 'RARE', css: '#4fb8ff', lo: 500, hi: 1200 },
  { name: 'EPIC', css: '#c77dff', lo: 2000, hi: 4000 },
  { name: 'LEGENDARY', css: '#ffb21a', lo: 7000, hi: 12000 },
  { name: 'MYTHIC', css: '#ff4a6a', lo: 18000, hi: 30000 }
];
/* name, red, green, blue (as the game's lights see them), and how rare the colour is */
const COL = (name, r, g, b, tier) => ({ name, rgb: [r, g, b], tier });
const ACCENTS = [
  COL('RED', 0.8, 0.06, 0.04, 0), COL('BLUE', 0.04, 0.2, 0.75, 0), COL('GREEN', 0.08, 0.5, 0.1, 0), COL('BLACK', 0.025, 0.025, 0.03, 0),
  COL('ORANGE', 0.95, 0.36, 0.02, 1), COL('PINK', 0.95, 0.22, 0.55, 1), COL('PURPLE', 0.36, 0.06, 0.66, 1), COL('WHITE', 0.93, 0.93, 0.9, 1),
  COL('AQUA', 0.04, 0.9, 0.85, 2), COL('GOLD', 1, 0.72, 0.04, 3)
];
/* twenty five hues for fur and fifteen for trousers, each in six finishes */
const HUES = ['CHERRY', 'CORAL', 'TOMATO', 'TANGERINE', 'AMBER', 'BANANA', 'LEMON', 'LIME', 'APPLE', 'FOREST', 'JADE', 'MINT', 'TEAL', 'LAGOON', 'SKY', 'OCEAN', 'COBALT', 'INDIGO', 'VIOLET', 'GRAPE', 'ORCHID', 'MAGENTA', 'BUBBLEGUM', 'ROSE', 'RUBY'];
const FINISH = [          /* name, saturation, lightness, rarity */
  { name: '', s: 0.75, l: 0.4, tier: 0 }, { name: 'DEEP', s: 0.8, l: 0.2, tier: 0 }, { name: 'PASTEL', s: 0.65, l: 0.72, tier: 1 },
  { name: 'DUSTY', s: 0.3, l: 0.45, tier: 1 }, { name: 'NEON', s: 1, l: 0.55, tier: 2 }, { name: 'ROYAL', s: 0.95, l: 0.3, tier: 3 }
];
const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const linear = c => c.map(v => Math.round(Math.pow(Math.max(0, v), 1.6) * 1000) / 1000);          /* the lights brighten what they are given */
/* the rarest furs of all */
const MYTHIC_FURS = [['SOLID GOLD', [1, 0.7, 0.03], [1, 0.86, 0.35]], ['CHROME', [0.6, 0.66, 0.75], [0.9, 0.93, 0.98]], ['MIDNIGHT STAR', [0.015, 0.01, 0.09], [0.25, 0.8, 1]], ['LAVA KING', [0.09, 0.005, 0.005], [1, 0.33, 0.02]], ['GHOST', [0.75, 0.95, 0.95], [0.35, 0.9, 0.85]]];
function furs() {
  const out = [];
  for (let f = 0; f < 6; f++) for (let h = 0; h < 25; h++) {
    if (f === 5 && h >= 20) { const [name, fur, skin] = MYTHIC_FURS[h - 20]; out.push({ name, fur, skin, tier: 4 }); continue; }
    const q = FINISH[f], hue = h / 25, fur = linear(hsl(hue, q.s, q.l)), skin = linear(hsl((hue + 0.04) % 1, q.s * 0.6, Math.min(0.85, q.l + 0.28)));
    out.push({ name: (q.name ? q.name + ' ' : '') + HUES[h], fur, skin, tier: q.tier });
  }
  return out;          /* 150 */
}
function trousers() {
  const out = [];
  for (let f = 0; f < 6; f++) for (let h = 0; h < 15; h++) {
    const q = FINISH[f]; out.push({ name: (q.name ? q.name + ' ' : '') + HUES[(h * 25 / 15) | 0], rgb: linear(hsl(h / 15, q.s, q.l)), tier: q.tier });
  }
  return out;          /* 90 */
}
/* a shape in every accent colour. Each shape has its own rarity, and the rarer of the two counts */
const shaped = (shapes, colours) => { const out = []; for (const [shape, tier] of shapes) for (const c of colours) out.push({ name: c.name + ' ' + shape, shape, rgb: c.rgb, tier: Math.max(tier, c.tier) }); return out; };
const FACES = [['SHADES', 0], ['ROUND GLASSES', 0], ['NERD GLASSES', 0], ['EYE PATCH', 1], ['VISOR', 1], ['GOGGLES', 1], ['MONOCLE', 2], ['NINJA MASK', 2], ['STAR SHADES', 3]];          /* 9 x 10 = 90 */
const HATS = [['CAP', 0], ['BEANIE', 0], ['PARTY HAT', 0], ['HEADPHONES', 1], ['TOP HAT', 1], ['COWBOY HAT', 1], ['CHEF HAT', 1], ['MOHAWK', 2], ['BUNNY EARS', 2], ['HORNS', 2], ['PROPELLER CAP', 2], ['ANTENNAE', 2], ['WIZARD HAT', 3], ['CROWN', 3], ['HALO', 4]];          /* 15 x 8 = 120 */
const NECKS = [['BOW TIE', 0], ['TIE', 0], ['SCARF', 1], ['MEDAL', 2], ['CHAIN', 3]];          /* 5 x 10 = 50 */
const HAT_COLOURS = [ACCENTS[0], ACCENTS[1], ACCENTS[2], ACCENTS[3], ACCENTS[5], ACCENTS[6], ACCENTS[7], ACCENTS[9]];

/* the second five hundred. Always after the first: a saved look is a list of numbers, so nothing may ever move */
const MORE_FINISH = [          /* name, saturation, lightness, rarity */
  { name: 'ICY', s: 0.6, l: 0.84, tier: 1 }, { name: 'SHADOW', s: 0.55, l: 0.1, tier: 0 }, { name: 'CANDY', s: 1, l: 0.68, tier: 0 },
  { name: 'RUSTIC', s: 0.5, l: 0.29, tier: 0 }, { name: 'METAL', s: 0.22, l: 0.62, tier: 2 }, { name: 'SUNSET', s: 0.92, l: 0.5, tier: 3 }
];
function moreFurs() {
  const out = [];
  for (const q of MORE_FINISH) for (let h = 0; h < 25; h++) {
    const hue = (h + 0.5) / 25, two = q.name === 'SUNSET';          /* sunset furs have a face of quite another colour */
    out.push({ name: q.name + ' ' + HUES[h], fur: linear(hsl(hue, q.s, q.l)), skin: linear(hsl((hue + (two ? 0.3 : 0.08)) % 1, two ? 0.95 : q.s * 0.5, two ? 0.66 : Math.min(0.88, q.l + 0.3))), tier: q.tier });
  }
  out.push({ name: 'DIAMOND', fur: [0.55, 0.85, 1], skin: [1, 1, 1], tier: 4 }, { name: 'TOXIC SLIME', fur: [0.18, 0.95, 0.02], skin: [0.6, 0.02, 0.75], tier: 4 });
  return out;          /* 152 */
}
function moreTrousers() {
  const out = [];
  for (const q of MORE_FINISH) for (let h = 0; h < 25; h++) out.push({ name: q.name + ' ' + HUES[h], rgb: linear(hsl((h + 0.5) / 25, q.s, q.l)), tier: q.tier });
  return out;          /* 150 */
}
const MORE_FACES = [['HEART SHADES', 1], ['SHUTTER SHADES', 1], ['3D GLASSES', 0], ['CLOWN NOSE', 0], ['MOUSTACHE', 0], ['LASER EYE', 3]];          /* 6 x 10 = 60 */
const MORE_HATS = [['SANTA HAT', 1], ['VIKING HELMET', 2], ['SOMBRERO', 1], ['FLOWER CROWN', 2], ['PIRATE HAT', 2], ['TRAFFIC CONE', 0], ['SPIKES', 1], ['BUCKET HAT', 0], ['UNICORN HORN', 3], ['CAT EARS', 0], ['FEZ', 0]];          /* 11 x 8 = 88 */
const MORE_NECKS = [['FLOWER LEI', 0], ['BANDANA', 0], ['BELL', 1], ['CAPE', 3], ['AMULET', 2]];          /* 5 x 10 = 50 */

/* new[slot][n - BASE[slot]] */
const ITEMS = [furs().concat(moreFurs()), trousers().concat(moreTrousers()), shaped(FACES, ACCENTS).concat(shaped(MORE_FACES, ACCENTS)), shaped(HATS, HAT_COLOURS).concat(shaped(MORE_HATS, HAT_COLOURS)), shaped(NECKS, ACCENTS).concat(shaped(MORE_NECKS, ACCENTS))];
/* a price inside its rarity's range, a little different from one item to the next, rounded so it reads well */
ITEMS.forEach((list, slot) => list.forEach((it, i) => { const t = TIERS[it.tier], k = ((i * 37 + slot * 11) % 101) / 100; it.price = Math.round((t.lo + (t.hi - t.lo) * k) / 10) * 10; }));
const COUNTS = BASE.map((n, slot) => n + ITEMS[slot].length);
const item = (slot, n) => (slot >= 0 && slot < 5 && n >= BASE[slot] && n < COUNTS[slot] ? ITEMS[slot][n - BASE[slot]] : null);
const total = ITEMS.reduce((a, l) => a + l.length, 0);

/* pets follow whoever wears them; bought once, for gorilla and chimp alike. Look slot 7 */
const PETS = [['NO PET', 0], ['CRAB', 600], ['DUCK', 900], ['FROG', 1200], ['SNAIL', 1500], ['PIGLET', 2000], ['TURTLE', 2600], ['PARROT', 3500], ['PENGUIN', 4500], ['BEE', 5500], ['BAT', 7000], ['GHOST PAL', 9000], ['ROBOT', 12000], ['BABY DRAGON', 20000], ['GOLDEN MONKEY', 30000]].map(([name, price]) => ({ name, price, tier: price >= 18000 ? 4 : price >= 7000 ? 3 : price >= 2000 ? 2 : price >= 500 ? 1 : 0 }));
const DANCES = 16;          /* victory dances: the plain cheer and fifteen more */
const LOOKS = [...COUNTS, 4, DANCES, PETS.length];          /* how many choices each part of a look has */

const API = { MORE_FACES, MORE_HATS, MORE_NECKS, PETS, DANCES, LOOKS, BASE, COUNTS, TIERS, ITEMS, item, total, FACES, HATS, NECKS };
if (typeof module !== 'undefined') module.exports = API; else root.Cosmetics = API;
})(typeof window !== 'undefined' ? window : globalThis);
