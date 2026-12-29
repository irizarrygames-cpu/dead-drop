'use strict';
/* sixty seasons, a new one every week, read off the calendar, so they never run out. Winter's are November to February,
   spring's March to May, summer's June to August, autumn's September and October. A few fall on their own dates
   (Christmas, New Year, Valentine's, Halloween), and each year the rest come round in another order.
   ?theme=1..60 shows any of them, ?season=winter|spring|summer|autumn the first of that time of year. No DOM needed: tools/season-themes-test.js */
(function (root) {
/* name | decoration, second decoration | hat | air | ground colour | how strong | sky colour | how strong | three lamp colours | game: the thing thrown, or the thing hunted */
const RAW = {
  winter: `
CHRISTMAS|pine,snowman|santa|snow|d2deF5|60|9fc4f5|10|ff1f1a,26ff40,ffd21a|ball:snow
NEW YEAR|rocket,balloons|party|confetti|c8d0f0|50|1a1450|45|ffd21a,ffffff,ff3fae|ball:confetti
HEARTS WEEK|heart,gifts|halo|heart|f5cfe0|55|ff9fc8|30|ff2f6e,ff9fc8,ffffff|hunt:heart
SNOW DAY|snowman,pine|bobble|snow|eef4ff|70|cfe0ff|20|6fc8ff,ffffff,3f7fff|ball:snow
FROST FAIR|crystal,lantern|tophat|snow|bfe8ff|62|7fd0ff|30|8fe8ff,ffffff,b06fff|ball:snow
NORTHERN LIGHTS|crystal,pine|viking|star|9fe8d0|48|083a4a|55|30ffb0,b060ff,30c8ff|hunt:gem
GINGERBREAD TOWN|cane,cake|chef|snow|d8a878|45|ffcf9f|25|ff5a3a,ffffff,3fc860|hunt:candy
PENGUIN PARADE|snowman,crystal|cat|snow|e2f0ff|66|6fb8e8|25|ff8a1a,ffffff,202840|ball:snow
TOY WORKSHOP|gifts,balloons|propeller|confetti|d8d0f0|45|b0a0ff|22|ff3030,30a0ff,ffd21a|hunt:gift
COCOA NIGHTS|lantern,cake|bobble|snow|b89880|45|2a1830|48|ffb03f,ff7a2a,fff0c0|ball:snow
ICE PALACE|crystal,star|crown|snow|c8f4ff|72|a8e8ff|35|bff8ff,7fd8ff,ffffff|hunt:gem
POLAR NIGHT|pine,lantern|headlamp|star|8fa0d0|52|02041a|70|ffe060,80b0ff,ffffff|hunt:star
SKI TRIP|snowman,palm|bobble|snow|f0f6ff|68|4fa8ff|30|ff3f3f,3fff8f,3f8fff|ball:snow
SILVER BELLS|cane,pine|halo|snow|dfe4f0|60|c0c8e0|30|e8ecff,c0c8d8,ffd870|hunt:coin
MIDWINTER FEAST|cake,lantern|viking|ember|d0b8a8|42|401828|45|ff5a1a,ffc01a,ff2a2a|hunt:cake
CANDY CANE LANE|cane,gifts|santa|confetti|ffd8d8|52|ffb0b0|22|ff2020,ffffff,20c050|hunt:candy
BLIZZARD|snowman,crystal|headlamp|blizzard|f4f8ff|78|b8c4d8|50|ffd21a,ff6a1a,ffffff|ball:snow
MITTEN MARKET|gifts,lantern|tophat|snow|d0c0e8|55|9080c0|28|ff6fa0,6fe0c0,ffe06f|hunt:coin
FIREWORKS NIGHT|rocket,star|party|ember|a0a0c8|40|060820|65|ff3fce,3fffe0,fff03f|hunt:star
FIRST THAW|flowers,snowman|bunny|bubble|cfe8d8|45|b0e8ff|20|9fffcf,ffffff,ffd0f0|ball:water`,
  spring: `
SPRING BLOOM|flowers,mushroom|flowers|petal|6cb833|30|cfdcf5|12|ff8cc6,fff27a,99e6ff|hunt:egg
EGG HUNT|flowers,balloons|bunny|petal|80c840|35|bfe0ff|18|ffd21a,8ad8ff,ff8ac4|hunt:egg
CHERRY BLOSSOM|lantern,flowers|straw|petal|e8b8c8|38|ffc8dc|35|ff6fa8,ffc0d8,ffffff|hunt:heart
BUTTERFLY MEADOW|flowers,star|antlers|butterfly|70c050|36|a8d8ff|22|ffb01a,b060ff,2fd8ff|hunt:gem
RAINBOW DAYS|balloons,flowers|propeller|confetti|78c860|28|7fd8ff|30|ff3030,30ff60,3070ff|hunt:coin
LUCKY CLOVER|mushroom,flowers|tophat|leaf-green|30a840|48|9fe8a0|24|2fff5a,ffd21a,ffffff|hunt:coin
BUNNY HOLLOW|flowers,mushroom|bunny|petal|90c868|34|ffe0f0|24|ffb8e0,b8e0ff,e0ffb8|hunt:egg
APRIL SHOWERS|mushroom,umbrella|bobble|drizzle|5a9048|34|708098|52|6fb8ff,b0e0ff,ffffff|ball:water
MUSHROOM FOREST|mushroom,lantern|mushroom|glow|607838|40|403060|35|ff4a3a,c080ff,7affb0|hunt:mushroom
TULIP FAIR|flowers,cake|flowers|petal|68b038|30|ffd0a8|30|ff3a3a,ffb01a,d040ff|hunt:candy
KITE FESTIVAL|kite,balloons|propeller|leaf-green|88c048|26|58b8ff|40|ff5a2a,2ad8a0,ffd21a|hunt:star
FROG POND|mushroom,crystal|crown|bubble|48a860|44|80d8c0|28|7aff3a,3affd0,fff03a|ball:water
HONEY WEEK|flowers,cake|antlers|butterfly|d8b030|36|ffe090|28|ffc01a,ff8a1a,fff6a0|hunt:acorn
PICNIC PARTY|umbrella,cake|chef|petal|7ab840|28|a0d8ff|20|ff3f3f,ffffff,3fa0ff|hunt:cake
MOONLIT GARDEN|flowers,lantern|halo|glow|386858|46|101040|58|a0c8ff,d0a0ff,ffffff|hunt:gem`,
  summer: `
SUMMER PARTY|umbrella,palm|straw|glow|bfb226|12|0d8cff|30|ffcc1a,ff591a,19e6e6|ball:water
SPLASH BASH|umbrella,balloons|propeller|bubble|60c0c8|20|20a8ff|40|2fd8ff,ffffff,2f7fff|ball:water
PIRATE COVE|palm,castle|pirate|bubble|d8b868|40|2878b8|36|ffb01a,c02818,f0e0b0|hunt:coin
BEACH DAYS|castle,umbrella|straw|glow|f0d890|48|58c8ff|32|ffe060,ff8a5a,5ae0d0|hunt:shell
TIKI NIGHTS|palm,lantern|flowers|ember|806830|34|301048|52|ff7a1a,ffcf1a,ff2a8a|hunt:coin
ICE CREAM WEEK|cake,umbrella|chef|confetti|f8d0d8|42|a8e0ff|36|ff8ac4,8affd0,fff08a|hunt:candy
FIREFLY EVENINGS|lantern,flowers|headlamp|glow|486030|38|182048|55|f0ff4a,a0ff5a,ffd060|hunt:gem
SPORTS DAY|balloons,star|party|confetti|70b840|24|38a0ff|34|ff2a2a,2a70ff,ffe02a|hunt:star
SAFARI TRAIL|palm,cactus|straw|leaf-gold|c89838|44|ffc060|34|ffa01a,8a5a1a,fff0b0|hunt:shell
UNDER THE SEA|castle,crystal|crown|bubble|3888a0|52|085078|55|3affe0,3a9aff,ff7ac0|hunt:shell
CARNIVAL|balloons,rocket|tophat|confetti|d07848|24|7048d0|30|ff2ad0,2affd8,ffd82a|ball:confetti
DESERT HEAT|cactus,castle|cat|dust|e0a048|52|ffb868|44|ff6a1a,ffd05a,c0381a|hunt:gem
JUNGLE FIESTA|palm,flowers|flowers|leaf-green|20802c|40|60e0b0|26|ff3a1a,ffd21a,3aff5a|hunt:cake
STARGAZERS|star,rocket|halo|star|585888|44|02021a|72|ffffff,8ab8ff,ffd88a|hunt:star
MELON FEST|umbrella,cake|viking|petal|58a838|36|ff9a9a|22|ff3a5a,3ac84a,ffffff|ball:water`,
  autumn: `
SPOOKY HARVEST|pumpkin,scarecrow|witch|leaf|a85710|42|381a52|30|ff730a,a62bff,73ff26|hunt:pumpkin
HALLOWEEN|pumpkin,tomb|witch|ember|604040|40|180828|60|ff7a0a,a84bff,86e02a|hunt:candy
GHOST TOWN|tomb,lantern|tophat|ghost|707888|46|303848|55|b0ffe0,ffffff,8ab0ff|hunt:gem
GOLDEN LEAVES|scarecrow,flowers|straw|leaf-gold|c88818|48|ffb050|32|ffb01a,ff5a0a,ffe06a|hunt:acorn
BACK TO SCHOOL|balloons,gifts|propeller|leaf|a07830|26|68a8e8|22|ff3a3a,3a8aff,ffd23a|hunt:coin
ACORN RUSH|mushroom,scarecrow|antlers|leaf|906028|46|d08858|30|c87a1a,8a4a10,ffd870|hunt:acorn
WITCHING HOUR|tomb,mushroom|witch|glow|385038|48|100820|68|6aff2a,c02aff,2affc0|hunt:mushroom
HARVEST MOON|scarecrow,cake|cat|leaf-gold|b86820|44|401838|48|ff9a1a,ffd84a,ff4a1a|hunt:pumpkin
FOGGY HOLLOW|tomb,crystal|headlamp|ghost|808878|44|9098a0|52|ffe0a0,a0d0c0,d0a0ff|hunt:mushroom
MONSTER MASH|pumpkin,balloons|viking|confetti|608028|40|481868|40|40ff40,ff40c0,ffa020|ball:slime`
};
const hex = v => [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
const THEMES = [];
for (const period of ['winter', 'spring', 'summer', 'autumn']) for (const line of RAW[period].trim().split('\n')) {
  const [name, deco, hatName, airName, ground, gk, skyCol, sk, lamps, game] = line.split('|'), [kind, item] = game.split(':');
  THEMES.push({ n: THEMES.length, name, period, deco: deco.split(','), hat: hatName, air: airName, ground: hex(ground), gk: +gk / 100, sky: hex(skyCol), sk: +sk / 100, lamps: lamps.split(',').map(hex), game: kind, item });
}
/* seasons that belong to their own days: [month (0 is January), from, to] */
const DATED = { CHRISTMAS: [[11, 18, 26]], 'NEW YEAR': [[11, 31, 31], [0, 1, 3]], 'HEARTS WEEK': [[1, 9, 15]], HALLOWEEN: [[9, 24, 31]] };
const periodOf = m => (m >= 10 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn');
const START = { winter: 10, spring: 2, summer: 5, autumn: 8 };
/* which season is on: date -> { theme, week, daysLeft } */
function pick(date) {
  const m = date.getMonth(), d = date.getDate(), period = periodOf(m), year = m <= 1 ? date.getFullYear() - 1 : date.getFullYear();
  const day = Math.floor((Date.UTC(date.getFullYear(), m, d) - Date.UTC(year, START[period], 1)) / 864e5), week = Math.floor(day / 7), left = 7 - (day % 7);
  for (const name in DATED) if (DATED[name].some(([mm, a, b]) => mm === m && d >= a && d <= b)) return { theme: THEMES.find(t => t.name === name), week, left: Math.max(1, DATED[name].find(q => q[0] === m)[2] - d + 1) };
  const list = THEMES.filter(t => t.period === period && !DATED[t.name]);
  /* every year starts somewhere else in the list, and steps through it in another stride */
  const strides = [1, 3, 7, 11].filter(s => gcd(s, list.length) === 1), stride = strides[((year % strides.length) + strides.length) % strides.length];
  return { theme: list[(((week * stride + year * 5) % list.length) + list.length) % list.length], week, left };
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }

const ask = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
const asked = ask && (ask.get('theme') ? THEMES[(+ask.get('theme') || 1) - 1] : ask.get('season') ? THEMES.find(t => t.period === ask.get('season')) : null);
const now = pick(new Date()), cur = asked || now.theme, id = cur.period, title = cur.name;

/* ---------- the colours of every world, turned to the season ---------- */
const mix = (c, to, k) => c.map((v, i) => v + (to[i] - v) * k);
function dress(look, theme, which) {
  const q = which === undefined ? cur : THEMES[which], t = Object.assign({}, look), hot = theme === 'volcano' || theme === 'space', gk = q.period === 'winter' ? 0 : Math.min(0.8, q.gk * (hot ? 0.8 : 1.15));
  const turn = (keys, to, k) => { for (const n of keys) if (t[n]) t[n] = mix(t[n], to, k); };
  turn(['low', 'high', 'cap', 'tuft'], q.ground, gk); turn(['stone', 'wall', 'rock'], q.ground, gk * 0.3); const own = theme === 'jungle' || theme === 'snow' ? 1 : 0.25;          /* a desert sunset or a haunted night stays itself */
  turn(['sky'], q.sky, Math.min(0.78, q.sk * 1.5) * own); turn(['fog', 'cloud'], q.sky, Math.min(0.55, q.sk * 1.05) * own); turn(['bit'], q.ground, 0.7);
  if (!hot && t.leaf) t.leaf = q.period === 'winter' ? t.leaf : q.period === 'autumn' ? [mix(q.lamps[0], [0.8, 0.35, 0.05], 0.6), mix(q.ground, [0.6, 0.12, 0.05], 0.4)] : [mix(t.leaf[0], q.ground, 0.4), mix(t.leaf[1], q.lamps[0], q.period === 'spring' ? 0.75 : 0.2)];
  return t;
}

/* ---------- what drifts through the air ---------- */
const AIRS = {
  snow: { col: [[1, 1, 1], [0.85, 0.92, 1]], fall: -1.7, size: 0.12, n: 420, spin: 0 }, blizzard: { col: [[1, 1, 1], [0.88, 0.93, 1]], fall: -5, size: 0.14, n: 650, spin: 0 },
  petal: { col: [[1, 0.62, 0.8], [1, 0.92, 0.95]], fall: -0.8, size: 0.09, n: 110, spin: 1 }, glow: { col: [[1, 0.88, 0.25], [0.8, 1, 0.35]], fall: 0.3, size: 0.055, n: 80, spin: 1 },
  leaf: { col: [[0.95, 0.45, 0.05], [0.7, 0.16, 0.04]], fall: -1.1, size: 0.13, n: 110, spin: 1 }, 'leaf-green': { col: [[0.25, 0.7, 0.15], [0.55, 0.85, 0.2]], fall: -0.9, size: 0.11, n: 90, spin: 1 },
  'leaf-gold': { col: [[1, 0.75, 0.1], [0.9, 0.5, 0.05]], fall: -0.9, size: 0.13, n: 120, spin: 1 }, confetti: { col: [[1, 0.2, 0.45], [0.2, 0.8, 1]], fall: -1.3, size: 0.1, n: 170, spin: 1 },
  bubble: { col: [[0.75, 0.95, 1], [1, 1, 1]], fall: 0.9, size: 0.09, n: 90, spin: 0 }, ember: { col: [[1, 0.45, 0.05], [1, 0.8, 0.2]], fall: 1.4, size: 0.055, n: 110, spin: 1 },
  star: { col: [[1, 0.95, 0.55], [0.75, 0.85, 1]], fall: -0.3, size: 0.07, n: 90, spin: 1 }, heart: { col: [[1, 0.2, 0.45], [1, 0.6, 0.75]], fall: 0.7, size: 0.13, n: 70, spin: 0, shape: 'heart' },
  butterfly: { col: [[1, 0.65, 0.1], [0.6, 0.4, 1]], fall: 0.05, size: 0.13, n: 45, spin: 0, shape: 'wings' }, ghost: { col: [[0.9, 0.95, 1], [0.75, 0.85, 0.9]], fall: 0.25, size: 0.17, n: 28, spin: 0, shape: 'ghost' },
  drizzle: { col: [[0.65, 0.78, 0.95], [0.8, 0.9, 1]], fall: -12, size: 0.11, n: 220, spin: 0, shape: 'drop' }, dust: { col: [[0.9, 0.7, 0.4], [0.75, 0.55, 0.3]], fall: -0.2, size: 0.05, n: 150, spin: 1 }
};
const air = AIRS[cur.period === 'winter' ? (cur.air === 'blizzard' ? 'blizzard' : 'snow') : cur.air];          /* all winter it snows */
/* one mote of it, built on a Shape (s) at size 1 */
function mote(s, col) {
  if (air.shape === 'heart') { for (const k of [-1, 1]) s.box([k * 0.28, 0.2, 0], [0.55, 0.55, 0.3], col, 6); s.box([0, -0.2, 0], [0.6, 0.6, 0.3], col, 6); }
  else if (air.shape === 'wings') { for (const k of [-1, 1]) { s.box([k * 0.6, 0.15, 0], [0.9, 0.7, 0.08], col, 6); s.box([k * 0.45, -0.4, 0], [0.55, 0.4, 0.08], col, 6); } s.box([0, 0, 0], [0.2, 1.1, 0.2], [0.1, 0.06, 0.05], 6); }
  else if (air.shape === 'ghost') { s.blob([0, 0.2, 0], [0.55, 0.6, 0.55], col, 6, 8, 5); for (const k of [-0.35, 0, 0.35]) s.box([k, -0.45, 0], [0.24, 0.4, 0.4], col, 6); for (const k of [-1, 1]) s.box([k * 0.2, 0.3, -0.55], [0.14, 0.18, 0.06], [0.08, 0.05, 0.12], 6); }
  else if (air.shape === 'drop') s.box([0, 0, 0], [0.22, 4.2, 0.22], col, 6);
  else s.box([0, 0, 0], [1, 0.4, 1], col, 6);
}

/* ---------- decorations: around the banana pile and at the hideout. Nothing you can bump into ---------- */
const RED = [0.85, 0.06, 0.05], GREEN = [0.04, 0.36, 0.14], WHITE = [0.96, 0.97, 1], GOLD = [1, 0.8, 0.12], WOOD = [0.42, 0.25, 0.1], DARK = [0.05, 0.04, 0.08], ORANGE = [1, 0.45, 0.03], STONE = [0.55, 0.55, 0.62], PINK = [1, 0.4, 0.65];
const PIECES = {
  pine(s, x, y, z, L) {
    s.limb([x, y, z], [x, y + 0.8, z], 0.25, 0.22, WOOD, 0, 7);
    for (let i = 0; i < 3; i++) s.limb([x, y + 0.6 + i * 0.9, z], [x, y + 2 + i * 0.9, z], 1.35 - i * 0.33, 0.05, GREEN, 0, 9);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, h = 0.8 + i * 0.16, r = 1.2 - i * 0.065; s.blob([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], [0.13, 0.13, 0.13], L[i % 3], 5, 6, 4); }
    s.box([x, y + 4, z], [0.55, 0.18, 0.18], GOLD, 5); s.box([x, y + 4, z], [0.18, 0.55, 0.18], GOLD, 5);
  },
  snowman(s, x, y, z, L) {
    s.blob([x, y + 0.6, z], [0.75, 0.7, 0.75], WHITE, 0, 10, 6); s.blob([x, y + 1.55, z], [0.52, 0.5, 0.52], WHITE, 0, 10, 6); s.blob([x, y + 2.25, z], [0.36, 0.36, 0.36], WHITE, 0, 10, 6);
    const l = Math.hypot(x, z) || 1, fx = -x / l, fz = -z / l;          /* he looks in at the pile */
    s.limb([x + fx * 0.3, y + 2.25, z + fz * 0.3], [x + fx * 0.8, y + 2.2, z + fz * 0.8], 0.08, 0.01, ORANGE, 0, 6);
    for (const k of [-1, 1]) s.blob([x + fx * 0.32 - fz * 0.13 * k, y + 2.38, z + fz * 0.32 + fx * 0.13 * k], [0.06, 0.06, 0.06], DARK, 0, 6, 4);
    s.limb([x, y + 2.52, z], [x, y + 3, z], 0.27, 0.27, DARK, 0, 9); s.box([x, y + 2.54, z], [0.75, 0.07, 0.75], DARK, 0); s.box([x, y + 1.97, z], [0.82, 0.16, 0.82], L[0], 0);
  },
  pumpkin(s, x, y, z) {
    const one = (px, pz, r) => { const l = Math.hypot(px, pz) || 1, fx = -px / l, fz = -pz / l; s.blob([px, y + r * 0.75, pz], [r, r * 0.8, r], ORANGE, 0, 11, 6); s.limb([px, y + r * 1.45, pz], [px + r * 0.15, y + r * 1.85, pz], r * 0.13, r * 0.08, GREEN, 0, 5); for (const k of [-1, 1]) s.blob([px + fx * r * 0.9 - fz * r * 0.33 * k, y + r * 0.92, pz + fz * r * 0.9 + fx * r * 0.33 * k], [r * 0.15, r * 0.15, r * 0.15], [1, 0.95, 0.3], 5, 5, 3); };
    one(x, z, 0.9); one(x + 1.1, z + 0.3, 0.45);
  },
  flowers(s, x, y, z, L) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + i * 0.13, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = 0.45 + (i % 3) * 0.2, col = L[i % 3]; s.limb([px, y, pz], [px, y + h, pz], 0.03, 0.02, GREEN, 0, 4); for (let k = 0; k < 5; k++) { const b = k * 1.257; s.blob([px + Math.cos(b) * 0.13, y + h, pz + Math.sin(b) * 0.13], [0.1, 0.05, 0.1], col, 4, 5, 3); } s.blob([px, y + h + 0.02, pz], [0.07, 0.06, 0.07], GOLD, 4, 5, 3); }
  },
  umbrella(s, x, y, z, L) {
    s.limb([x, y, z], [x, y + 3, z], 0.08, 0.07, WOOD, 0, 6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; s.tri([x, y + 3.5, z], [x + Math.cos(a) * 2, y + 2.6, z + Math.sin(a) * 2], [x + Math.cos(b) * 2, y + 2.6, z + Math.sin(b) * 2], i % 2 ? L[0] : WHITE, 0, [x, y, z]); }
    s.blob([x + 1.3, y + 0.45, z + 0.6], [0.45, 0.45, 0.45], L[2], 0, 9, 6); s.box([x - 1.2, y + 0.06, z - 0.4], [1.1, 0.08, 1.9], L[1], 0);
  },
  cane(s, x, y, z) { for (let i = 0; i < 8; i++) s.limb([x, y + i * 0.45, z], [x, y + (i + 1) * 0.45, z], 0.24, 0.24, i % 2 ? WHITE : RED, 0, 8); let p = [x, y + 3.6, z]; for (let i = 1; i <= 7; i++) { const a = i / 7 * 3.14159, q = [x + 0.7 - Math.cos(a) * 0.7, y + 3.6 + Math.sin(a) * 0.7, z]; s.limb(p, q, 0.24, 0.24, i % 2 ? WHITE : RED, 0, 8); p = q; } },
  gifts(s, x, y, z, L) { for (const [dx, dy, dz, w, c] of [[0, 0, 0, 1.3, 0], [1.3, 0, 0.6, 0.85, 1], [-1.1, 0, -0.5, 0.7, 2], [0.1, 1.3, 0.05, 0.8, 1]]) { s.box([x + dx, y + dy + w / 2, z + dz], [w, w, w], L[c], 0); s.box([x + dx, y + dy + w / 2, z + dz], [w + 0.04, w + 0.04, w * 0.22], WHITE, 0); s.box([x + dx, y + dy + w / 2, z + dz], [w * 0.22, w + 0.05, w + 0.05], WHITE, 0); s.blob([x + dx, y + dy + w + 0.08, z + dz], [w * 0.24, w * 0.14, w * 0.24], WHITE, 0, 6, 4); } },
  crystal(s, x, y, z, L) { for (const [dx, dz, h, r, c] of [[0, 0, 3.6, 0.55, 0], [0.8, 0.3, 2.2, 0.36, 1], [-0.7, 0.5, 1.7, 0.3, 2], [0.2, -0.8, 1.4, 0.28, 1]]) { s.limb([x + dx, y, z + dz], [x + dx * 1.5, y + h * 0.75, z + dz * 1.5], r, r * 0.8, L[c], 5, 5); s.limb([x + dx * 1.5, y + h * 0.75, z + dz * 1.5], [x + dx * 1.7, y + h, z + dz * 1.7], r * 0.8, 0.02, L[c], 5, 5); } },
  mushroom(s, x, y, z, L) { for (const [dx, dz, h, r, c] of [[0, 0, 2.2, 1.3, 0], [1.6, 0.7, 1.1, 0.65, 1], [-1.3, -0.6, 0.8, 0.5, 2]]) { s.limb([x + dx, y, z + dz], [x + dx, y + h, z + dz], r * 0.26, r * 0.2, [0.93, 0.88, 0.76], 0, 8); s.blob([x + dx, y + h + r * 0.2, z + dz], [r, r * 0.55, r], L[c], 0, 11, 5); for (let i = 0; i < 5; i++) { const a = i * 1.26; s.blob([x + dx + Math.cos(a) * r * 0.6, y + h + r * 0.55, z + dz + Math.sin(a) * r * 0.6], [r * 0.16, r * 0.09, r * 0.16], WHITE, 4, 6, 4); } } },
  lantern(s, x, y, z, L) { s.limb([x, y, z], [x, y + 3.2, z], 0.12, 0.09, WOOD, 0, 6); s.limb([x, y + 3.1, z], [x + 0.9, y + 3.1, z], 0.07, 0.07, WOOD, 0, 5); s.blob([x + 0.9, y + 2.5, z], [0.45, 0.55, 0.45], L[0], 5, 9, 6); for (const h of [1.98, 3.02]) s.box([x + 0.9, y + h, z], [0.45, 0.1, 0.45], DARK, 0); },
  balloons(s, x, y, z, L) { for (let i = 0; i < 5; i++) { const a = i * 1.26, px = x + Math.cos(a) * 0.9, pz = z + Math.sin(a) * 0.9, h = 3 + (i % 3) * 0.7; s.limb([x, y + 0.3, z], [px, y + h, pz], 0.02, 0.02, DARK, 0, 3); s.blob([px, y + h + 0.45, pz], [0.45, 0.55, 0.45], L[i % 3], 4, 9, 6); } s.box([x, y + 0.2, z], [0.5, 0.4, 0.5], WOOD, 2); },
  tomb(s, x, y, z, L) { s.box([x, y + 0.8, z], [1.3, 1.6, 0.4], STONE, 2); s.blob([x, y + 1.6, z], [0.65, 0.45, 0.2], STONE, 2, 9, 5); s.box([x, y + 1.25, z], [0.14, 0.7, 0.46], DARK, 0); s.box([x, y + 1.38, z], [0.5, 0.14, 0.46], DARK, 0); s.blob([x + 0.9, y + 0.3, z + 0.6], [0.18, 0.3, 0.18], L[0], 5, 6, 4); s.box([x, y + 0.08, z + 0.9], [1.3, 0.16, 1.2], [0.3, 0.2, 0.15], 2); },
  heart(s, x, y, z, L) { s.limb([x, y, z], [x, y + 1.4, z], 0.09, 0.08, WOOD, 0, 6); const l = Math.hypot(x, z) || 1, tx = -z / l, tz = x / l; for (const k of [-1, 1]) { s.blob([x + tx * 0.55 * k, y + 2.6, z + tz * 0.55 * k], [0.66, 0.66, 0.4], L[0], 4, 10, 6); s.limb([x + tx * 0.85 * k, y + 2.4, z + tz * 0.85 * k], [x, y + 1.35, z], 0.34, 0.04, L[0], 4, 7); } s.limb([x, y + 2.6, z], [x, y + 1.35, z], 0.5, 0.04, L[0], 4, 8); },
  rocket(s, x, y, z, L) { s.limb([x, y + 0.5, z], [x, y + 2.6, z], 0.45, 0.45, L[2], 0, 10); s.limb([x, y + 2.6, z], [x, y + 3.6, z], 0.45, 0.01, L[0], 0, 10); for (let i = 0; i < 3; i++) { const a = i * 2.094; s.tri([x + Math.cos(a) * 0.4, y + 1.3, z + Math.sin(a) * 0.4], [x + Math.cos(a) * 1.05, y + 0.2, z + Math.sin(a) * 1.05], [x + Math.cos(a) * 0.4, y + 0.55, z + Math.sin(a) * 0.4], L[1], 0, [x, y, z]); } s.blob([x, y + 1.9, z - 0.4], [0.2, 0.2, 0.1], WHITE, 4, 8, 5); },
  castle(s, x, y, z) { const sand = [0.92, 0.76, 0.42]; s.box([x, y + 0.5, z], [2.2, 1, 2.2], sand, 2); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { s.limb([x + dx, y, z + dz], [x + dx, y + 1.7, z + dz], 0.42, 0.38, sand, 2, 8); s.limb([x + dx, y + 1.7, z + dz], [x + dx, y + 2.4, z + dz], 0.46, 0.02, sand, 2, 8); } s.limb([x, y + 1, z], [x, y + 2.8, z], 0.05, 0.05, WOOD, 0, 4); s.box([x + 0.35, y + 2.6, z], [0.7, 0.36, 0.05], RED, 0); },
  palm(s, x, y, z) { let p = [x, y, z]; for (let i = 1; i <= 5; i++) { const q = [x + i * i * 0.05, y + i * 0.85, z]; s.limb(p, q, 0.28 - i * 0.025, 0.26 - i * 0.025, WOOD, 2, 7); p = q; } for (let i = 0; i < 6; i++) { const a = i * 1.047, m = [p[0] + Math.cos(a) * 1.2, p[1] + 0.35, p[2] + Math.sin(a) * 1.2], e = [p[0] + Math.cos(a) * 2.3, p[1] - 0.6, p[2] + Math.sin(a) * 2.3]; s.limb(p, m, 0.1, 0.28, GREEN, 3, 4); s.limb(m, e, 0.28, 0.02, [0.12, 0.52, 0.16], 3, 4); } for (const k of [-1, 1]) s.blob([p[0] + k * 0.22, p[1] - 0.2, p[2]], [0.22, 0.24, 0.22], [0.45, 0.28, 0.1], 0, 7, 4); },
  cactus(s, x, y, z, L) { const g = [0.16, 0.5, 0.18]; s.limb([x, y, z], [x, y + 3.2, z], 0.42, 0.36, g, 0, 9); for (const k of [-1, 1]) { const h = k > 0 ? 1.4 : 2; s.limb([x, y + h, z], [x + k * 0.9, y + h, z], 0.24, 0.24, g, 0, 8); s.limb([x + k * 0.9, y + h, z], [x + k * 0.9, y + h + 0.95, z], 0.24, 0.2, g, 0, 8); } s.blob([x, y + 3.3, z], [0.24, 0.2, 0.24], L[0], 4, 8, 5); },
  scarecrow(s, x, y, z, L) { s.limb([x, y, z], [x, y + 2.2, z], 0.1, 0.1, WOOD, 0, 6); s.limb([x - 1.1, y + 1.75, z], [x + 1.1, y + 1.75, z], 0.08, 0.08, WOOD, 0, 6); s.box([x, y + 1.45, z], [0.9, 0.9, 0.45], L[0], 0); s.blob([x, y + 2.3, z], [0.38, 0.38, 0.38], [0.9, 0.72, 0.4], 0, 8, 6); s.limb([x, y + 2.55, z], [x, y + 2.62, z], 0.65, 0.62, [0.75, 0.55, 0.2], 0, 10); s.limb([x, y + 2.6, z], [x, y + 3.05, z], 0.34, 0.2, [0.75, 0.55, 0.2], 0, 9); for (const k of [-1, 1]) s.blob([x + k * 1.15, y + 1.7, z], [0.2, 0.14, 0.14], [1, 0.82, 0.2], 0, 6, 4); },
  star(s, x, y, z, L) { s.limb([x, y, z], [x, y + 2.4, z], 0.1, 0.08, WOOD, 0, 6); const l = Math.hypot(x, z) || 1, tx = -z / l, tz = x / l; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.5708; s.limb([x, y + 3.2, z], [x + tx * Math.cos(a) * 1.15, y + 3.2 + Math.sin(a) * 1.15, z + tz * Math.cos(a) * 1.15], 0.34, 0.01, L[0], 5, 5); } },
  kite(s, x, y, z, L) { const k = [x + 0.8, y + 5, z]; s.limb([x, y, z], k, 0.02, 0.02, DARK, 0, 3); const l = Math.hypot(x, z) || 1, tx = -z / l * 0.8, tz = x / l * 0.8, top = [k[0], k[1] + 1, k[2]], bot = [k[0], k[1] - 1.2, k[2]], le = [k[0] - tx, k[1], k[2] - tz], ri = [k[0] + tx, k[1], k[2] + tz], mid = [k[0] * 0.9, k[1], k[2] * 0.9]; s.tri(top, le, k, L[0], 4, mid); s.tri(top, k, ri, L[1], 4, mid); s.tri(le, bot, k, L[1], 4, mid); s.tri(k, bot, ri, L[2], 4, mid); for (let i = 1; i <= 3; i++) s.box([k[0], k[1] - 1.2 - i * 0.5, k[2]], [0.3, 0.14, 0.3], L[i % 3], 4); },
  cake(s, x, y, z, L) { s.limb([x, y, z], [x, y + 0.9, z], 1.2, 1.2, [0.95, 0.75, 0.45], 0, 12); s.limb([x, y + 0.9, z], [x, y + 1.1, z], 1.24, 1.2, L[0], 0, 12); s.limb([x, y + 1.1, z], [x, y + 1.7, z], 0.75, 0.75, [0.95, 0.75, 0.45], 0, 12); s.limb([x, y + 1.7, z], [x, y + 1.88, z], 0.8, 0.76, L[1], 0, 12); for (let i = 0; i < 4; i++) { const a = i * 1.571, px = x + Math.cos(a) * 0.4, pz = z + Math.sin(a) * 0.4; s.limb([px, y + 1.85, pz], [px, y + 2.3, pz], 0.06, 0.06, L[2], 0, 6); s.blob([px, y + 2.42, pz], [0.08, 0.14, 0.08], [1, 0.75, 0.15], 5, 5, 4); } }
};
/* the big pieces are drawn at two thirds size, so they never tower over a chimp */
function shrunk(s, x, y, z) {
  const k = 0.66, at = p => [x + (p[0] - x) * k, y + (p[1] - y) * k, z + (p[2] - z) * k], by = v => v * k;
  return { box: (c, d, ...rest) => s.box(at(c), d.map(by), ...rest), blob: (c, r, ...rest) => s.blob(at(c), r.map(by), ...rest), limb: (a, b, r0, r1, ...rest) => s.limb(at(a), at(b), r0 * k, r1 * k, ...rest), tri: (a, b, c, col, kind, mid) => s.tri(at(a), at(b), at(c), col, kind, at(mid)) };
}
/* s: the still things. a and b: two sets of bulbs that take turns to shine. at(x, z): how high the ground is */
function decorate(still, a, b, at, home, which) {
  const q = which === undefined ? cur : THEMES[which], L = q.lamps, piece = (i, x, y, z) => PIECES[q.deco[i % q.deco.length]](shrunk(still, x, y, z), x, y, z, L);
  /* on a slope a thing stands on its lowest corner, so no edge of it hangs in the air */
  const sat = (x, z) => Math.min(at(x, z), at(x - 0.9, z), at(x + 0.9, z), at(x, z - 0.9), at(x, z + 0.9)) - 0.04;
  /* a string of bulbs from pillar to pillar round the pile */
  const post = i => { const r = i * 0.785, x = Math.cos(r) * 15, z = Math.sin(r) * 15; return [x, at(x, z) + 3, z]; };
  for (let i = 0; i < 8; i++) {
    const p = post(i), r = post(i + 1); let last = p;
    still.limb([p[0], p[1] - 3.6, p[2]], p, 0.11, 0.07, WOOD, 0, 6);          /* a whole pole, from under the grass to the wire */
    for (let k = 1; k <= 12; k++) {
      const u = k / 12, pt = [p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u - Math.sin(u * Math.PI) * 1.1, p[2] + (r[2] - p[2]) * u];
      still.limb(last, pt, 0.025, 0.025, DARK, 0, 4); last = pt;
      if (k < 12) { const col = L[(i * 11 + k) % L.length], on = k % 2 ? a : b, off = k % 2 ? b : a, c = [pt[0], pt[1] - 0.17, pt[2]]; on.blob(c, [0.15, 0.19, 0.15], col, 5, 6, 4); off.blob(c, [0.14, 0.18, 0.14], col.map(v => v * 0.35), 0, 6, 4); }
    }
  }
  for (let i = 0; i < 6; i++) { const r = i / 6 * 6.283 + 0.4, x = Math.cos(r) * 18.5, z = Math.sin(r) * 18.5; piece(i, x, sat(x, z), z); }
  if (home) for (let i = 0; i < 2; i++) { const x = home[0] + (i ? 4.6 : -4.6), z = home[2] + 1.5; piece(i, x, sat(x, z), z); }
}

/* ---------- what everybody wears on their head this season, unless they picked a hat of their own ---------- */
const STRAW = [0.93, 0.76, 0.32];
const HATS = {
  santa(s) { s.limb([0, 0.42, 0.03], [0, 0.52, 0.03], 0.27, 0.26, WHITE, 0, 10); s.limb([0, 0.5, 0.03], [0.06, 0.78, 0.1], 0.23, 0.11, RED, 0, 9); s.limb([0.06, 0.76, 0.1], [0.24, 0.82, 0.22], 0.11, 0.04, RED, 0, 8); s.blob([0.27, 0.81, 0.24], [0.09, 0.09, 0.09], WHITE, 0, 7, 5); },
  witch(s) { s.limb([0, 0.44, 0.03], [0, 0.49, 0.03], 0.42, 0.4, DARK, 0, 11); s.limb([0, 0.49, 0.03], [0.02, 0.78, 0.08], 0.24, 0.11, DARK, 0, 9); s.limb([0.02, 0.77, 0.08], [0.14, 0.99, 0.2], 0.11, 0.01, DARK, 0, 7); s.limb([0, 0.49, 0.03], [0, 0.57, 0.03], 0.245, 0.215, ORANGE, 4, 9); },
  flowers(s, L) { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; s.blob([Math.cos(a) * 0.23, 0.47, 0.03 + Math.sin(a) * 0.23], [0.09, 0.075, 0.09], L[i % 3], 4, 6, 4); } },
  straw(s, L) { s.limb([0, 0.44, 0.03], [0, 0.48, 0.03], 0.45, 0.42, STRAW, 0, 11); s.limb([0, 0.48, 0.03], [0, 0.66, 0.03], 0.24, 0.19, STRAW, 0, 10); s.limb([0, 0.49, 0.03], [0, 0.55, 0.03], 0.25, 0.235, L[0], 0, 10); },
  party(s, L) { for (let i = 0; i < 4; i++) s.limb([0, 0.44 + i * 0.13, 0.03], [0, 0.57 + i * 0.13, 0.03], 0.2 - i * 0.048, 0.2 - (i + 1) * 0.048, L[i % 3], 0, 9); s.blob([0, 0.98, 0.03], [0.07, 0.07, 0.07], WHITE, 0, 7, 5); },
  halo(s) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; s.limb([Math.cos(a) * 0.27, 0.78, 0.03 + Math.sin(a) * 0.27], [Math.cos(b) * 0.27, 0.78, 0.03 + Math.sin(b) * 0.27], 0.042, 0.042, GOLD, 5, 5); } },
  bobble(s, L) { s.blob([0, 0.46, 0.03], [0.29, 0.2, 0.29], L[0], 0, 10, 5); s.limb([0, 0.42, 0.03], [0, 0.49, 0.03], 0.3, 0.29, L[1], 0, 10); s.blob([0, 0.7, 0.03], [0.11, 0.11, 0.11], WHITE, 0, 7, 5); },
  viking(s) { s.blob([0, 0.45, 0.03], [0.29, 0.18, 0.29], [0.55, 0.58, 0.65], 0, 10, 5); for (const k of [-1, 1]) { s.limb([k * 0.24, 0.5, 0.03], [k * 0.44, 0.62, 0.03], 0.08, 0.06, WHITE, 0, 6); s.limb([k * 0.44, 0.62, 0.03], [k * 0.46, 0.85, 0], 0.06, 0.008, WHITE, 0, 6); } },
  tophat(s, L) { s.limb([0, 0.45, 0.03], [0, 0.49, 0.03], 0.38, 0.37, DARK, 0, 11); s.limb([0, 0.49, 0.03], [0, 0.88, 0.03], 0.22, 0.24, DARK, 0, 11); s.limb([0, 0.52, 0.03], [0, 0.6, 0.03], 0.235, 0.238, L[0], 0, 11); },
  cat(s) { for (const k of [-1, 1]) { s.limb([k * 0.17, 0.44, 0.03], [k * 0.25, 0.72, 0.03], 0.13, 0.008, DARK, 0, 4); s.limb([k * 0.17, 0.46, 0], [k * 0.23, 0.66, 0], 0.07, 0.006, PINK, 4, 4); } },
  crown(s) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283, at = (r, y) => [Math.sin(r) * 0.21, y, 0.03 + Math.cos(r) * 0.21]; s.limb(at(a, 0.47), at(b, 0.47), 0.05, 0.05, GOLD, 0, 5); if (i % 2 === 0) { s.limb(at(a, 0.47), at(a, 0.66), 0.05, 0.008, GOLD, 0, 5); s.blob(at(a, 0.67), [0.03, 0.03, 0.03], i % 4 ? WHITE : RED, 4, 6, 4); } } },
  chef(s) { s.limb([0, 0.43, 0.03], [0, 0.66, 0.03], 0.22, 0.2, WHITE, 0, 10); s.blob([0, 0.74, 0.03], [0.3, 0.17, 0.3], WHITE, 0, 10, 5); },
  propeller(s, L) { s.blob([0, 0.44, 0.03], [0.28, 0.14, 0.28], L[1], 0, 10, 5); s.limb([0, 0.55, 0.03], [0, 0.7, 0.03], 0.025, 0.025, DARK, 0, 5); for (const k of [-1, 1]) s.box([k * 0.17, 0.71, 0.03], [0.3, 0.035, 0.1], L[0], 4); },
  bunny(s) { for (const k of [-1, 1]) { s.blob([k * 0.13, 0.75, 0.05], [0.085, 0.3, 0.06], WHITE, 0, 8, 6); s.blob([k * 0.13, 0.75, 0.005], [0.045, 0.22, 0.025], PINK, 4, 7, 5); } },
  antlers(s) { const c = [0.55, 0.36, 0.16]; for (const k of [-1, 1]) { s.limb([k * 0.14, 0.46, 0.03], [k * 0.27, 0.78, 0.03], 0.055, 0.04, c, 0, 5); s.limb([k * 0.27, 0.78, 0.03], [k * 0.42, 0.95, 0.03], 0.04, 0.012, c, 0, 5); s.limb([k * 0.22, 0.66, 0.03], [k * 0.4, 0.72, 0.03], 0.035, 0.012, c, 0, 5); s.limb([k * 0.27, 0.78, 0.03], [k * 0.22, 0.98, 0.03], 0.03, 0.01, c, 0, 5); } },
  mushroom(s, L) { s.blob([0, 0.52, 0.03], [0.4, 0.22, 0.4], L[0], 0, 11, 5); for (let i = 0; i < 5; i++) { const a = i * 1.26; s.blob([Math.cos(a) * 0.24, 0.68, 0.03 + Math.sin(a) * 0.24], [0.07, 0.035, 0.07], WHITE, 4, 6, 4); } },
  headlamp(s) { s.limb([0, 0.4, 0.03], [0, 0.47, 0.03], 0.3, 0.29, DARK, 0, 11); s.box([0, 0.45, -0.28], [0.18, 0.13, 0.08], [0.6, 0.62, 0.7], 0); s.box([0, 0.45, -0.33], [0.11, 0.08, 0.02], [1, 0.97, 0.6], 5); },
  pirate(s) { s.blob([0, 0.46, 0.03], [0.3, 0.17, 0.3], RED, 0, 10, 5); s.box([0, 0.52, -0.06], [0.72, 0.09, 0.14], DARK, 0); s.box([0, 0.62, -0.06], [0.42, 0.16, 0.1], DARK, 0); s.box([0, 0.6, -0.115], [0.11, 0.1, 0.01], WHITE, 4); }
};
const hat = (s, which) => { const q = which === undefined ? cur : THEMES[which]; HATS[q.hat](s, q.lamps); };

/* ---------- things to throw, and things to find ---------- */
const BALLS = { snow: [0.96, 0.98, 1], water: [1, 0.3, 0.4], confetti: [1, 0.8, 0.2], slime: [0.4, 1, 0.15] };
/* the season's thrown thing, or the thing you hunt, built at the origin */
function prize(s, which) {
  const q = which === undefined ? cur : THEMES[which], L = q.lamps, it = q.item;
  if (q.game === 'ball') { const c = BALLS[it]; s.blob([0, 0, 0], [0.31, 0.32, 0.31], c, 4, 8, 6); if (it === 'water') s.blob([0, 0.36, 0], [0.09, 0.09, 0.09], [0.7, 0.1, 0.2], 0, 5, 3); if (it === 'confetti') for (let i = 0; i < 5; i++) s.box([Math.cos(i * 1.26) * 0.3, Math.sin(i * 2.1) * 0.2, Math.sin(i * 1.26) * 0.3], [0.13, 0.13, 0.13], L[i % 3], 4); return; }
  if (it === 'egg') { s.blob([0, 0.45, 0], [0.34, 0.46, 0.34], L[1], 4, 10, 7); s.box([0, 0.45, 0], [0.7, 0.1, 0.7], L[0], 4); s.box([0, 0.66, 0], [0.58, 0.07, 0.58], L[2], 4); }
  else if (it === 'gift') { s.box([0, 0.42, 0], [0.7, 0.7, 0.7], L[0], 4); s.box([0, 0.42, 0], [0.74, 0.74, 0.16], WHITE, 4); s.box([0, 0.42, 0], [0.16, 0.74, 0.74], WHITE, 4); s.blob([0, 0.84, 0], [0.18, 0.11, 0.18], WHITE, 4, 6, 4); }
  else if (it === 'candy') { s.blob([0, 0.45, 0], [0.34, 0.28, 0.28], L[0], 4, 9, 6); for (const k of [-1, 1]) s.limb([k * 0.3, 0.45, 0], [k * 0.62, 0.45, 0], 0.05, 0.22, L[2], 4, 6); }
  else if (it === 'shell') { for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.4; s.limb([0, 0.15, 0], [Math.cos(a) * 0.55, 0.15 + Math.sin(a) * 0.55, 0], 0.06, 0.13, i % 2 ? [1, 0.75, 0.65] : [1, 0.9, 0.82], 4, 5); } }
  else if (it === 'star') { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.5708; s.limb([0, 0.55, 0], [Math.cos(a) * 0.55, 0.55 + Math.sin(a) * 0.55, 0], 0.17, 0.01, [1, 0.85, 0.15], 4, 5); } }
  else if (it === 'heart') { for (const k of [-1, 1]) { s.blob([k * 0.19, 0.62, 0], [0.24, 0.24, 0.17], [1, 0.15, 0.35], 4, 8, 6); s.limb([k * 0.3, 0.55, 0], [0, 0.18, 0], 0.13, 0.02, [1, 0.15, 0.35], 4, 6); } s.limb([0, 0.62, 0], [0, 0.18, 0], 0.18, 0.02, [1, 0.15, 0.35], 4, 6); }
  else if (it === 'coin') { s.limb([0, 0.5, -0.07], [0, 0.5, 0.07], 0.42, 0.42, GOLD, 4, 12); s.box([0, 0.5, 0], [0.12, 0.4, 0.18], [1, 0.95, 0.6], 4); }
  else if (it === 'gem') { s.limb([0, 0.12, 0], [0, 0.55, 0], 0.01, 0.38, L[0], 4, 6); s.limb([0, 0.55, 0], [0, 0.82, 0], 0.38, 0.14, L[0], 4, 6); }
  else if (it === 'mushroom') { s.limb([0, 0, 0], [0, 0.45, 0], 0.15, 0.12, [0.93, 0.88, 0.76], 4, 7); s.blob([0, 0.55, 0], [0.42, 0.24, 0.42], L[0], 4, 9, 5); for (let i = 0; i < 4; i++) s.blob([Math.cos(i * 1.57) * 0.25, 0.72, Math.sin(i * 1.57) * 0.25], [0.07, 0.04, 0.07], WHITE, 4, 5, 3); }
  else if (it === 'pumpkin') { s.blob([0, 0.4, 0], [0.45, 0.36, 0.45], ORANGE, 4, 10, 6); s.limb([0, 0.7, 0], [0.08, 0.92, 0], 0.07, 0.04, GREEN, 4, 5); }
  else if (it === 'acorn') { s.blob([0, 0.38, 0], [0.27, 0.34, 0.27], [0.78, 0.5, 0.18], 4, 8, 6); s.blob([0, 0.66, 0], [0.33, 0.16, 0.33], [0.45, 0.28, 0.1], 4, 8, 4); s.limb([0, 0.75, 0], [0, 0.95, 0], 0.04, 0.03, [0.35, 0.2, 0.08], 4, 5); }
  else { s.limb([0, 0.05, 0], [0, 0.4, 0], 0.36, 0.34, [0.95, 0.75, 0.45], 4, 10); s.limb([0, 0.4, 0], [0, 0.52, 0], 0.38, 0.34, L[0], 4, 10); s.blob([0, 0.64, 0], [0.11, 0.11, 0.11], L[1], 4, 6, 4); }
}

const API = { THEMES, pick, of: periodOf, id, title, theme: cur.n, game: cur.game, item: cur.item, lamps: cur.lamps, left: now.left, dress, air, mote, decorate, hat, prize, sky };
/* the hour and the weather, drawn from the match: day, sunset, night or rain */
function sky(look, seed) {
  const n = Math.abs(seed | 0) % 5, t = Object.assign({}, look), all = ['fog', 'sky', 'cloud', 'low', 'high', 'cap', 'stone', 'wall'];
  const tint = (keys, to, k) => { for (const q of keys) if (t[q]) t[q] = mix(t[q], to, k); };
  if (n === 1) { t.time = 'sunset'; tint(['sky'], [0.95, 0.35, 0.25], 0.55); tint(['fog', 'cloud'], [1, 0.55, 0.25], 0.45); tint(['low', 'high', 'cap', 'stone', 'wall'], [0.8, 0.4, 0.15], 0.14); }
  if (n === 2) { t.time = 'night'; tint(all, [0.03, 0.04, 0.14], 0.48); t.stars = 1; t.moon = 1; }
  if (n === 3) { t.time = 'rain'; tint(['sky', 'fog', 'cloud'], [0.3, 0.36, 0.44], 0.6); tint(['low', 'high', 'cap', 'stone', 'wall'], [0.12, 0.16, 0.22], 0.18); t.den = (t.den || 0.009) * 1.35; t.stars = 0; }
  return t;
}
if (typeof document !== 'undefined' && document.body) {
  document.body.classList.add('season-' + id);
  cur.lamps.forEach((c, i) => document.body.style.setProperty('--b' + (i + 1), 'rgb(' + c.map(v => Math.round(v * 255)).join() + ')'));
}
/* the ones this player has played in, kept on this device */
API.seen = () => { try { const v = JSON.parse(root.localStorage.getItem('bh_seasons')); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
API.visit = () => { const v = API.seen(); if (v.includes(cur.name)) return false; v.push(cur.name); try { root.localStorage.setItem('bh_seasons', JSON.stringify(v.slice(-80))); } catch (e) { /* storage blocked */ } return true; };
if (typeof module !== 'undefined') module.exports = API; else root.Season = API;
})(typeof window !== 'undefined' ? window : globalThis);
