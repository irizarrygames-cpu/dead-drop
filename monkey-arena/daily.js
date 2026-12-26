'use strict';
/* the daily chest, the three daily quests and the eight ranks. Kept with the rest of your save (bh_save).
   No DOM: tools/daily-test.js runs this in Node. */
(function (root) {
const R = typeof module !== 'undefined' ? require('./rewards.js') : root.Rewards, Cos = typeof module !== 'undefined' ? require('./cosmetics.js') : root.Cosmetics;

/* ---------- the chest: once a day. Days in a row make the coins bigger ---------- */
const dayBefore = day => { const d = new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100 - 1); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const ODDS = [0.66, 0.24, 0.075, 0.022, 0.003];          /* which rarity an item from the chest is */
const chestReady = day => R.load().daily.day !== day && day > R.load().daily.day;          /* putting the clock back opens nothing */
const chestStreak = day => { const c = R.load().daily; return c.day === day ? c.streak : c.day === dayBefore(day) ? c.streak + 1 : 1; };
function openChest(day, rand) {
  rand = rand || Math.random; if (!chestReady(day)) return null;
  const d = R.load(), streak = chestStreak(day); d.daily = { day, streak };
  let prize = null;
  if (rand() < 0.3) {          /* something from the shop you do not have yet */
    let roll = rand(), tier = 0; while (tier < 4 && roll >= ODDS[tier]) roll -= ODDS[tier++];
    const free = []; Cos.ITEMS.forEach((list, slot) => list.forEach((it, i) => { const n = Cos.BASE[slot] + i; if (it.tier === tier && !R.owns('g', slot, n)) free.push([slot, n]); }));
    if (free.length) { const [slot, n] = free[Math.floor(rand() * free.length)]; d.owned.push('g' + slot + ':' + n); prize = { item: { slot, n }, streak }; }
  }
  if (!prize) { const coins = 100 + 50 * (streak - 1); d.coins += coins; prize = { coins, streak }; }
  R.save(); return prize;
}

/* ---------- quests: three a day, the same three all day, out of 5,000 different ones, so none comes back for over four years.
   Each asks for one, two or three of the things the awards count ---------- */
const GOALS = [          /* key, most asked for in a day, coins each, words */
  ['bananas', 20, 9, 'Bank {0} bananas'], ['games', 8, 18, 'Play {0} matches'], ['crates', 12, 15, 'Open {0} crates'], ['peels', 12, 12, 'Throw {0} banana peels'],
  ['wins', 5, 45, 'Win {0} matches'], ['saves', 6, 35, 'Get friends up {0} times'], ['hats', 3, 80, 'Steal the gorilla’s hat'], ['golden', 3, 90, 'Bank a golden banana'], ['gorillaWins', 3, 110, 'Win as the gorilla']
];
const TOTAL = 5000, EASY = 4;          /* the first four can all be done just by playing */
const wordFor = (i, n) => (n > 1 && GOALS[i][0] === 'hats' ? 'Steal {0} hats.' : n > 1 && GOALS[i][0] === 'golden' ? 'Bank {0} golden bananas.' : n > 1 && GOALS[i][0] === 'gorillaWins' ? 'Win {0} times as the gorilla.' : GOALS[i][3]);
function build() {
  let s = 90210; const rand = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const mix = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const all = [], sets = [];
  GOALS.forEach((a, i) => { sets.push([i]); for (let j = i + 1; j < GOALS.length; j++) { sets.push([i, j]); for (let k = j + 1; k < GOALS.length; k++) sets.push([i, j, k]); } });
  for (const set of sets) {          /* every amount of every mix, a few of each mix so the days vary */
    let amounts = [[]]; for (const g of set) amounts = amounts.flatMap(a => Array.from({ length: set.length > 2 ? Math.min(6, GOALS[g][1]) : GOALS[g][1] }, (_, n) => [...a, n + 1]));
    const easy = set.every(g => g < EASY);
    all.push(...mix(amounts).slice(0, set.length === 1 ? 99 : easy ? 400 : set.length === 2 ? 30 : 60).map(a => ({ set, a, easy })));
  }
  const make = q => ({ parts: q.set.map((g, i) => ({ key: GOALS[g][0], n: q.a[i], text: wordFor(g, q.a[i]) })), coins: Math.min(600, Math.round((40 + q.set.reduce((t, g, i) => t + GOALS[g][2] * q.a[i], 0)) / 10) * 10) });
  const easy = mix(all.filter(q => q.easy)).slice(0, Math.ceil(TOTAL / 3)), hard = mix(all.filter(q => !q.easy)).slice(0, TOTAL - easy.length);
  return Array.from({ length: TOTAL }, (_, i) => make(i % 3 === 0 ? easy[i / 3] : hard[i - Math.floor(i / 3) - 1]));
}
const POOL = build();
const dayNumber = day => Math.round(Date.UTC(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100) / 864e5);
function pick(day) { const d = Math.max(0, dayNumber(day) - dayNumber(20261201)); return [0, 1, 2].map(k => (d * 3 + k) % TOTAL); }          /* one easy one and two others */
/* start the day's counting from where the totals stand now */
function ensure(day) {
  const d = R.load(), ids = pick(day); if (d.quests.day === day && d.quests.ids.join() === ids.join()) return d.quests;
  const base = {}; for (const i of ids) for (const p of POOL[i].parts) base[p.key] = d.stats[p.key] || 0;
  d.quests = { day, ids, base, done: [] }; R.save(); return d.quests;
}
function quests(day) {
  const q = ensure(day), d = R.load();
  return q.ids.map(i => {
    const parts = POOL[i].parts.map(p => ({ ...p, have: Math.max(0, Math.min(p.n, (d.stats[p.key] || 0) - (q.base[p.key] || 0))) }));
    return { id: i, coins: POOL[i].coins, parts, n: parts.reduce((t, p) => t + p.n, 0), have: parts.reduce((t, p) => t + p.have, 0), done: q.done.includes(i) };
  });
}
/* pay for any that have just been finished, and say which */
function check(day) {
  const fresh = quests(day).filter(q => !q.done && q.have >= q.n); if (!fresh.length) return fresh;
  const d = R.load(); for (const q of fresh) { d.quests.done.push(q.id); d.coins += q.coins; } R.save(); return fresh;
}

/* ---------- eight ranks, moved by matches with strangers: a win is up, a loss is down, a draw changes nothing ---------- */
const RANKS = [
  { name: 'BANANA SPROUT', at: 0, a: '#9be36a', b: '#3f8f2a' }, { name: 'BRONZE', at: 100, a: '#f0a868', b: '#8a4b1f' },
  { name: 'SILVER', at: 250, a: '#eef4ff', b: '#8492a8' }, { name: 'GOLD', at: 450, a: '#ffe66a', b: '#c98a00' },
  { name: 'PLATINUM', at: 700, a: '#b8fff2', b: '#2a9d8f' }, { name: 'DIAMOND', at: 1000, a: '#a8e4ff', b: '#2b6fe0' },
  { name: 'MASTER', at: 1400, a: '#e2a8ff', b: '#6a1fb8' }, { name: 'BANANA KING', at: 2000, a: '#ffd21a', b: '#e0342b' }
];
const WIN = 30, LOSS = 18;
const rankOf = points => { let i = 0; while (i < RANKS.length - 1 && points >= RANKS[i + 1].at) i++; return i; };
/* result: 1 won, -1 lost, 0 a draw */
function ranked(result) {
  const d = R.load(), k = d.rank, was = k.points;
  if (result > 0) { k.points += WIN; k.wins++; } else if (result < 0) { k.points = Math.max(0, k.points - LOSS); k.losses++; }
  R.save(); return { delta: k.points - was, points: k.points, rank: rankOf(k.points), up: rankOf(k.points) > rankOf(was), down: rankOf(k.points) < rankOf(was) };
}
const standing = () => { const k = R.load().rank, i = rankOf(k.points), next = RANKS[i + 1]; return { ...k, rank: i, next: next ? next.at : null, part: next ? (k.points - RANKS[i].at) / (next.at - RANKS[i].at) : 1 }; };

/* ---------- drawings ---------- */
/* a rank's badge: a shield that grows finer as you climb. Wings from Platinum, a crown for Master and the King */
function badge(i, size) {
  const r = RANKS[i], id = 'rk' + i + '_' + (size | 0), star = (x, y, s) => '<path d="M' + x + ' ' + (y - s) + 'l' + s * 0.29 + ' ' + s * 0.68 + 'h' + s * 0.74 + 'l-' + s * 0.6 + ' ' + s * 0.45 + 'l' + s * 0.22 + ' ' + s * 0.72 + 'l-' + s * 0.65 + '-' + s * 0.43 + 'l-' + s * 0.65 + ' ' + s * 0.43 + 'l' + s * 0.22 + '-' + s * 0.72 + 'l-' + s * 0.6 + '-' + s * 0.45 + 'h' + s * 0.74 + 'z" fill="#fff" stroke="#14101f" stroke-width="1"/>';
  const wing = side => '<g transform="' + (side < 0 ? 'translate(100 0) scale(-1 1)' : '') + '"><path d="M72 34 L98 22 L90 38 L97 40 L86 50 L91 54 L74 62 Z" fill="url(#' + id + ')" stroke="#14101f" stroke-width="3" stroke-linejoin="round"/></g>';
  const stars = [1, 2, 3, 1, 2, 3, 3, 3][i];
  return '<svg class="badge r' + i + '" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r.a + '"/><stop offset="1" stop-color="' + r.b + '"/></linearGradient></defs>'
    + (i >= 4 ? wing(1) + wing(-1) : '')
    + '<path d="M50 12 L80 24 V52 C80 72 66 84 50 92 C34 84 20 72 20 52 V24 Z" fill="url(#' + id + ')" stroke="#14101f" stroke-width="4" stroke-linejoin="round"/>'
    + '<path d="M50 21 L71 30 V52 C71 66 61 75 50 81 C39 75 29 66 29 52 V30 Z" fill="#14101f" opacity=".28"/>'
    + '<path d="M36 42 C40 62 58 68 68 52 C64 56 50 58 43 40 Z" fill="#ffd21a" stroke="#14101f" stroke-width="2.5" stroke-linejoin="round"/>'          /* the banana */
    + (i >= 6 ? '<path d="M32 16 L34 2 L42 10 L50 0 L58 10 L66 2 L68 16 Z" fill="#ffd21a" stroke="#14101f" stroke-width="3" stroke-linejoin="round"/>' : '')
    + Array.from({ length: stars }, (_, k) => star(50 + (k - (stars - 1) / 2) * 15, i >= 6 ? 74 : 72, 6)).join('')
    + '</svg>';
}
/* the chest in the game's own blocks: square pixels, black edges, wood, gold and a banana on the lock */
function chest(open) {
  const O = '#0b0810', GOLD = '#ffd21a', SHINE = '#ffef9a', DEEP = '#b98600', WOOD = '#8a4b1f', LIT = '#b56a2c', DARK = '#5e3013';
  const r = (x, y, w, h, c) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>';
  const planks = (y, h) => r(4, y, 32, h, WOOD) + Array.from({ length: Math.ceil(h / 3) }, (_, i) => r(4, y + i * 3, 32, 1, LIT) + (i * 3 + 2 < h ? r(4, y + i * 3 + 2, 32, 1, DARK) : '')).join('');
  const straps = (y, h) => [7, 30].map(x => r(x, y, 3, h, GOLD) + r(x, y, 1, h, SHINE) + r(x + 2, y, 1, h, DEEP) + r(x + 1, y + 1, 1, 1, O) + r(x + 1, y + h - 2, 1, 1, O)).join('');
  const lid = r(5, 6, 30, 1, O) + r(4, 7, 32, 1, O) + r(3, 8, 34, 10, O) + planks(9, 8) + r(4, 8, 32, 1, LIT) + r(5, 7, 30, 1, SHINE.replace(SHINE, '#d98a3e')) + straps(7, 10) + r(4, 16, 32, 1, DEEP);
  const body = r(3, 18, 34, 15, O) + planks(19, 13) + straps(19, 13) + r(4, 19, 32, 2, GOLD) + r(4, 19, 32, 1, SHINE) + r(4, 30, 32, 2, DEEP)
    + r(14, 20, 12, 11, O) + r(15, 21, 10, 9, GOLD) + r(15, 21, 10, 1, SHINE) + r(15, 29, 10, 1, DEEP)
    + r(22, 22, 2, 3, O) + r(21, 24, 3, 2, O) + r(20, 25, 3, 2, O) + r(16, 26, 6, 1, O) + r(17, 27, 4, 1, O) + r(16, 25, 1, 1, O) + r(22, 21, 2, 1, '#5e3013');          /* a little banana */
  const hoard = open ? r(4, 14, 32, 5, O) + [[7, 14], [11, 12], [16, 13], [21, 11], [26, 13], [30, 14], [14, 15], [24, 15]].map(([x, y], i) => i % 3 === 2 ? r(x, y, 4, 4, DEEP) + r(x + 1, y + 1, 2, 2, GOLD) : r(x, y + 2, 4, 2, GOLD) + r(x + 3, y, 2, 3, GOLD) + r(x + 4, y - 1, 1, 1, DARK) + r(x, y + 2, 3, 1, SHINE)).join('') : '';
  const sparks = open ? [[2, 4, 0], [36, 2, 1], [8, -3, 2], [30, -5, 0], [19, -7, 1], [39, 12, 2], [-2, 13, 1]].map(([x, y, d]) => '<g class="spark" style="animation-delay:' + d * 0.3 + 's">' + r(x, y - 1, 1, 3, SHINE) + r(x - 1, y, 3, 1, SHINE) + '</g>').join('') : '';
  const grass = r(0, 33, 40, 4, O) + r(1, 34, 38, 2, '#3f9b2e') + r(1, 34, 38, 1, '#7ed64a') + [3, 9, 14, 22, 27, 33].map(x => r(x, 36, 2, 1, '#3f9b2e')).join('');
  return '<svg class="chest' + (open ? ' open' : '') + '" viewBox="-4 -10 48 48" width="156" height="156" shape-rendering="crispEdges" aria-hidden="true">' + grass + body + hoard + '<g class="lid">' + lid + '</g>' + sparks + '</svg>';
}
const API = { badge, chest, chestReady, chestStreak, openChest, dayBefore, POOL, pick, quests, check, RANKS, WIN, LOSS, rankOf, ranked, standing };
if (typeof module !== 'undefined') module.exports = API; else root.Daily = API;
})(typeof window !== 'undefined' ? window : globalThis);
