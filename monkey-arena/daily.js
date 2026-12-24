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
  if (!prize) { const coins = 60 + 20 * Math.min(7, streak) + Math.floor(rand() * 9) * 10; d.coins += coins; prize = { coins, streak }; }
  R.save(); return prize;
}

/* ---------- quests: three a day, the same three all day. They count the same things the awards do ---------- */
const POOL = [
  { key: 'bananas', n: 8, coins: 90, text: 'Bank {0} bananas' }, { key: 'games', n: 3, coins: 70, text: 'Play {0} matches' },
  { key: 'wins', n: 2, coins: 120, text: 'Win {0} matches' }, { key: 'hats', n: 1, coins: 110, text: 'Steal the gorilla’s hat' },
  { key: 'saves', n: 2, coins: 90, text: 'Get friends up {0} times' }, { key: 'peels', n: 4, coins: 70, text: 'Throw {0} banana peels' },
  { key: 'crates', n: 4, coins: 80, text: 'Open {0} crates' }, { key: 'golden', n: 1, coins: 130, text: 'Bank a golden banana' },
  { key: 'gorillaWins', n: 1, coins: 150, text: 'Win as the gorilla' }
];
function pick(day) {          /* always one easy to finish by playing, and two others */
  let s = day % 2147483647 || 1; const rand = () => (s = (s * 48271) % 2147483647) / 2147483647; rand(); rand();
  const easy = [0, 1, 6], out = [easy[Math.floor(rand() * easy.length)]];
  while (out.length < 3) { const k = Math.floor(rand() * POOL.length); if (!out.includes(k)) out.push(k); }
  return out;
}
/* start the day's counting from where the totals stand now */
function ensure(day) {
  const d = R.load(); if (d.quests.day === day) return d.quests;
  const ids = pick(day), base = {}; for (const i of ids) base[POOL[i].key] = d.stats[POOL[i].key] || 0;
  d.quests = { day, ids, base, done: [] }; R.save(); return d.quests;
}
function quests(day) {
  const q = ensure(day), d = R.load();
  return q.ids.map(i => ({ ...POOL[i], have: Math.max(0, Math.min(POOL[i].n, (d.stats[POOL[i].key] || 0) - (q.base[POOL[i].key] || 0))), done: q.done.includes(i), id: i }));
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
function chest(open) {
  return '<svg class="chest' + (open ? ' open' : '') + '" viewBox="0 0 120 100" width="150" height="125" aria-hidden="true">'
    + '<g class="rays">' + Array.from({ length: 10 }, (_, i) => '<path d="M60 52 L' + (60 + Math.cos(i * 0.628) * 70) + ' ' + (52 + Math.sin(i * 0.628) * 70) + ' L' + (60 + Math.cos(i * 0.628 + 0.22) * 70) + ' ' + (52 + Math.sin(i * 0.628 + 0.22) * 70) + ' Z" fill="#ffe14a" opacity=".35"/>').join('') + '</g>'
    + '<rect x="20" y="50" width="80" height="40" rx="4" fill="#8a4b1f" stroke="#14101f" stroke-width="4"/><rect x="26" y="50" width="10" height="40" fill="#ffd21a" stroke="#14101f" stroke-width="2"/><rect x="84" y="50" width="10" height="40" fill="#ffd21a" stroke="#14101f" stroke-width="2"/>'
    + '<g class="lid"><path d="M20 52 V40 C20 24 38 20 60 20 C82 20 100 24 100 40 V52 Z" fill="#a85c26" stroke="#14101f" stroke-width="4"/><rect x="26" y="25" width="10" height="27" fill="#ffd21a" stroke="#14101f" stroke-width="2"/><rect x="84" y="25" width="10" height="27" fill="#ffd21a" stroke="#14101f" stroke-width="2"/></g>'
    + '<rect x="52" y="46" width="16" height="18" rx="3" fill="#ffe14a" stroke="#14101f" stroke-width="3"/><rect x="58" y="51" width="4" height="8" fill="#14101f"/></svg>';
}
const API = { badge, chest, chestReady, chestStreak, openChest, dayBefore, POOL, pick, quests, check, RANKS, WIN, LOSS, rankOf, ranked, standing };
if (typeof module !== 'undefined') module.exports = API; else root.Daily = API;
})(typeof window !== 'undefined' ? window : globalThis);
