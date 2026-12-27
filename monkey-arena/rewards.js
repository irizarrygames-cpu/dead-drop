'use strict';
/* coins, what they buy, levels, awards and winning streaks. All kept on this device (bh_save).
   No DOM: tools/rewards-test.js runs this in Node. */
(function (root) {
const mem = {};
const store = {
  get(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return mem[k] || null; } },
  set(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } }
};
const Cos = typeof module !== 'undefined' ? require('./cosmetics.js') : root.Cosmetics;
const fresh = () => ({ coins: 0, xp: 0, streak: 0, best: 0, games: 0, owned: [], awards: [], season: {}, stats: {}, daily: { day: 0, streak: 0 }, quests: { day: 0, ids: [], base: {}, done: [] }, rank: { points: 0, wins: 0, losses: 0 }, wheelAt: 0 });
let data = null;
function load() {
  if (data) return data;
  const v = store.get('bh_save'), d = fresh();
  if (v && typeof v === 'object') { for (const k of ['coins', 'xp', 'streak', 'best', 'games']) d[k] = Math.max(0, Math.min(1e7, v[k] | 0)); const num = x => Math.max(0, Math.min(1e8, x | 0));          /* whatever is saved, only sensible numbers come back */
    d.wheelAt = Number.isFinite(+v.wheelAt) && +v.wheelAt > 0 ? +v.wheelAt : 0;
    if (v.daily) d.daily = { day: num(v.daily.day), streak: num(v.daily.streak) };
    if (v.quests && Array.isArray(v.quests.ids)) d.quests = { day: num(v.quests.day), ids: v.quests.ids.filter(x => Number.isInteger(x) && x >= 0 && x < 5000).slice(0, 3), base: v.quests.base && typeof v.quests.base === 'object' ? v.quests.base : {}, done: Array.isArray(v.quests.done) ? v.quests.done.filter(Number.isInteger).slice(0, 3) : [] };
    if (v.rank) d.rank = { points: num(v.rank.points), wins: num(v.rank.wins), losses: num(v.rank.losses) };
    if (Array.isArray(v.owned)) d.owned = v.owned.filter(x => typeof x === 'string').slice(0, 6000); if (Array.isArray(v.awards)) d.awards = v.awards.filter(x => typeof x === 'string'); if (v.season && typeof v.season === 'object') d.season = v.season; if (v.stats && typeof v.stats === 'object') for (const k of Object.keys(v.stats).slice(0, 60)) d.stats[k] = Math.max(0, Math.min(1e7, v.stats[k] | 0)); }
  else {          /* the first time: whatever you were already wearing stays yours */
    for (const [key, side] of [['bh_look', 'g'], ['bh_chimp', 'c']]) { const look = store.get(key); if (Array.isArray(look)) look.forEach((n, slot) => { if (price(side, slot, n | 0)) d.owned.push(side + slot + ':' + (n | 0)); }); }
  }
  data = d; return d;
}
const save = () => store.set('bh_save', load());
const reset = () => { data = null; };

/* ---------- the shop. slot: 0 fur, 1 trousers, 2 face, 3 hat, 4 neck, 5 knack (free), 6 victory dance ---------- */
const FREE = [3, 3, 2, 2, 1, 99, 1, 1], COST = [120, 80, 100, 150, 90, 0, 120, 0];
const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
/* furs 8 to 11 cannot be bought: you win them by playing in their season */
const seasonFur = (slot, n) => (slot === 0 && n >= 8 ? SEASONS[n - 8] : null);
const price = (side, slot, n) => (slot === 7 ? (Cos.PETS[n] ? Cos.PETS[n].price : 0) : slot === 6 && n >= 5 ? 800 + (n - 5) * 500 : Cos.item(slot, n) ? Cos.item(slot, n).price : seasonFur(slot, n) || n < FREE[slot] ? 0 : COST[slot] + (n - FREE[slot]) * 30);
/* one of the new things is bought once and then worn by your gorilla and your chimp alike */
const owns = (side, slot, n) => (Cos.item(slot, n) || (slot === 7 && n > 0) ? load().owned.includes('g' + slot + ':' + n) || load().owned.includes('c' + slot + ':' + n)
  : seasonFur(slot, n) ? load().owned.includes(side + slot + ':' + n) : n < FREE[slot] || load().owned.includes(side + slot + ':' + n));
function buy(side, slot, n) {
  const d = load(); if (owns(side, slot, n) || seasonFur(slot, n)) return false;
  const c = price(side, slot, n); if (d.coins < c) return false;
  d.coins -= c; d.owned.push(side + slot + ':' + n); count('bought', 1); save(); return true;
}
/* what you may actually wear into a match: anything not yours goes back to the plain one */
const wearable = (look, side) => look.map((n, slot) => (owns(side, slot, n) ? n : 0));

/* ---------- the prize wheel: 500 coins, once an hour, and it only ever lands on something you do not have yet ---------- */
const WHEEL = { cost: 500, wait: 3600000, weight: [50, 28, 14, 6, 2] };          /* how often each rarity comes up */
/* everything in the locker room that can be had */
function locker() {
  const out = [], tierOf = c => (c < 200 ? 0 : c < 2000 ? 1 : c < 4000 ? 2 : 3);
  for (let slot = 0; slot < Cos.LOOKS.length; slot++) {
    if (slot === 5) continue;          /* the knack is free */
    for (let n = 1; n < Cos.LOOKS[slot]; n++) {
      const it = Cos.item(slot, n), season = seasonFur(slot, n), cost = price('g', slot, n);
      if (!it && !season && !cost) continue;          /* free to everyone */
      out.push({ slot, n, tier: it ? it.tier : slot === 7 ? Cos.PETS[n].tier : season ? 4 : tierOf(cost) });
    }
  }
  return out;
}
const has = (slot, n) => load().owned.includes('g' + slot + ':' + n) || load().owned.includes('c' + slot + ':' + n);
const wheelWait = now => { const at = load().wheelAt; return at && at <= now + 60000 ? Math.max(0, at + WHEEL.wait - now) : 0; };          /* a clock set back never locks it for ever */
/* -> the prize { slot, n, tier }, or why not: 'wait', 'coins', 'all' */
function spin(now, rand) {
  const d = load(), R = rand || Math.random;
  if (wheelWait(now) > 0) return 'wait';
  if (d.coins < WHEEL.cost) return 'coins';
  const left = locker().filter(q => !has(q.slot, q.n)); if (!left.length) return 'all';
  const tiers = [0, 1, 2, 3, 4].filter(t => left.some(q => q.tier === t));
  let at = R() * tiers.reduce((a, t) => a + WHEEL.weight[t], 0), tier = tiers[tiers.length - 1]; for (const t of tiers) { at -= WHEEL.weight[t]; if (at < 0) { tier = t; break; } }
  const of = left.filter(q => q.tier === tier), won = of[Math.min(of.length - 1, Math.floor(R() * of.length))];
  d.coins -= WHEEL.cost; d.wheelAt = now; d.owned.push('g' + won.slot + ':' + won.n, 'c' + won.slot + ':' + won.n); save(); return won;
}

/* ---------- levels ---------- */
const RANKS = ['ROOKIE', 'SNEAK', 'BANDIT', 'MASTER THIEF', 'LEGEND'];
const level = () => 1 + Math.floor(Math.sqrt(load().xp / 60));
const rank = () => RANKS[Math.min(RANKS.length - 1, Math.floor((level() - 1) / 4))];
const toNext = () => { const l = level(); return 60 * l * l - load().xp; };

/* ---------- awards: each pays once ---------- */
const AWARDS = [
  { id: 'win', name: 'FIRST HEIST', about: 'Win a match.' },
  { id: 'five', name: 'BUSY HANDS', about: 'Bank 5 bananas in one match.' },
  { id: 'king', name: 'KING KONG', about: 'Win as the gorilla.' },
  { id: 'hard', name: 'TOUGH NUT', about: 'Win with the gorilla on Hard.' },
  { id: 'hat', name: 'HAT TRICK', about: 'Steal the gorilla’s hat.' },
  { id: 'gold', name: 'SOLID GOLD', about: 'Bank a golden banana.' },
  { id: 'saver', name: 'GOOD FRIEND', about: 'Get a knocked-out friend up.' },
  { id: 'clean', name: 'UNTOUCHABLE', about: 'Win without being hit once.' },
  { id: 'streak', name: 'ON FIRE', about: 'Win 3 matches in a row.' },
  { id: 'ten', name: 'REGULAR', about: 'Play 10 matches.' },
  { id: 'live', name: 'SURVIVOR', about: 'Last 3 minutes in Survival.' },
  { id: 'daily', name: 'DAILY BREAD', about: 'Beat a Daily Challenge.' },
  { id: 'boss', name: 'GIANT SLAYER', about: 'Beat the Boss Gorilla.' },
  { id: 'school', name: 'GRADUATE', about: 'Finish the tutorial.' }
];
/* the long haul: each counts something up. name, how it reads, what is counted, and the steps */
const ROMAN = ['I', 'II', 'III', 'IV'];
for (const [key, name, about, steps] of [
  ['wins', 'CHAMPION', 'Win {0} matches.', [5, 25, 100]], ['bananas', 'BANANA TYCOON', 'Bank {0} bananas in all.', [10, 50, 200, 1000]], ['gorillaWins', 'SILVERBACK', 'Win {0} times as the gorilla.', [5, 25]],
  ['hats', 'HAT COLLECTOR', 'Steal {0} hats.', [5, 25]], ['saves', 'MEDIC', 'Get friends up {0} times.', [5, 25]], ['golden', 'GOLD RUSH', 'Bank {0} golden bananas.', [5]], ['games', 'MARATHON', 'Play {0} matches.', [50, 200]],
  ['streak', 'UNSTOPPABLE', 'Win {0} matches in a row.', [5, 10]], ['peels', 'SLIPPERY', 'Throw {0} banana peels.', [20]], ['treats', 'TREASURE HUNTER', 'Find {0} season treats.', [10, 100]],
  ['crates', 'UNBOXER', 'Open {0} crates.', [25, 200]], ['legends', 'JACKPOT', 'Open {0} golden crates.', [1]], ['tagWins', 'CANNOT CATCH ME', 'Win Gorilla Tag {0} times.', [1]], ['kingWins', 'ROYALTY', 'Win King of the Pile {0} times.', [1]],
  ['doubleWins', 'DOUBLE OR NOTHING', 'Win Double Trouble {0} times.', [1]], ['survival', 'IRON WILL', 'Last {0} seconds in Survival.', [300]], ['dailies', 'EVERY DAY', 'Beat the Daily Challenge on {0} days.', [7]],
  ['level', 'RISING STAR', 'Reach level {0}.', [5, 10, 20]], ['seasons', 'TIME TRAVELLER', 'Play in {0} different seasons.', [5, 20]], ['builds', 'ARCHITECT', 'Play a level you built.', [1]], ['bought', 'SHOPPER', 'Unlock {0} looks.', [5]]
]) steps.forEach((n, i) => AWARDS.push({ id: key + n, name, tier: steps.length > 1 ? ROMAN[i] : '', about, need: [key, n] }));
const PRIZE = 60;
function award(id) {
  const d = load(); if (d.awards.includes(id) || !AWARDS.some(a => a.id === id)) return null;
  d.awards.push(id); d.coins += PRIZE; save(); return AWARDS.find(a => a.id === id);
}

/* something worth counting happened. how: 'add' (the default) or 'max' to keep the highest. Returns the awards it earned */
function count(key, n, how) {
  const d = load(), had = d.stats[key] || 0; d.stats[key] = how === 'max' ? Math.max(had, n | 0) : had + (n === undefined ? 1 : n | 0);
  const got = []; for (const a of AWARDS) if (a.need && a.need[0] === key && d.stats[key] >= a.need[1]) { const q = award(a.id); if (q) got.push(q); }
  if (d.stats[key] !== had) save(); return got;
}
const progress = a => (a.need ? Math.min(a.need[1], load().stats[a.need[0]] || 0) : 0);

/* a match is over. r: { won, mode, gorilla, bananas, hits, hard, golden, seconds, season } -> { coins, streak, awards, skin } */
function match(r) {
  const d = load(), got = [];
  if (r.mode === 'practice' || r.mode === 'tutorial') return { coins: 0, streak: d.streak, awards: got, skin: null };
  d.games++; d.streak = r.won ? d.streak + 1 : 0; d.best = Math.max(d.best, d.streak);
  const coins = 10 + Math.min(30, (r.bananas || 0) * 3) + (r.won ? 25 + (r.hard ? 20 : 0) + Math.min(50, (d.streak - 1) * 5) : 0);
  d.coins += coins; d.xp += coins;
  const give = (id, yes) => { if (yes) { const a = award(id); if (a) got.push(a); } };
  give('win', r.won); give('five', r.bananas >= 5); give('king', r.won && r.gorilla); give('hard', r.won && r.hard && !r.mode);
  give('clean', r.won && !r.gorilla && !r.hits && !r.mode); give('streak', d.streak >= 3); give('ten', d.games >= 10);
  give('live', r.mode === 'survival' && r.seconds >= 180); give('daily', r.mode === 'daily' && r.won); give('boss', r.mode === 'boss' && r.won); give('gold', r.golden);
  const tally = (k, n, how) => { for (const a of count(k, n, how)) got.push(a); };
  tally('games', 1); if (r.won) tally('wins', 1); if (r.bananas > 0) tally('bananas', r.bananas); if (r.won && r.gorilla) tally('gorillaWins', 1); tally('streak', d.streak, 'max');
  if (r.won && r.mode === 'tag') tally('tagWins', 1); if (r.won && r.mode === 'king') tally('kingWins', 1); if (r.won && r.mode === 'double') tally('doubleWins', 1);
  if (r.mode === 'survival') tally('survival', Math.floor(r.seconds || 0), 'max');
  if (r.won && r.mode === 'daily' && r.day && d.season.lastDaily !== r.day) { d.season.lastDaily = r.day; tally('dailies', 1); }
  tally('level', level(), 'max');
  /* three wins in a season earn its fur, for your chimp and your gorilla, to keep */
  let skin = null;
  if (r.won && SEASONS.includes(r.season)) {
    d.season[r.season] = (d.season[r.season] | 0) + 1; const n = 8 + SEASONS.indexOf(r.season);
    if (d.season[r.season] >= 3 && !d.owned.includes('g0:' + n)) { d.owned.push('g0:' + n, 'c0:' + n); skin = r.season; }
  }
  save(); return { coins, streak: d.streak, awards: got, skin };
}
const API = { WHEEL, locker, spin, wheelWait, count, progress, load, save, reset, price, owns, buy, wearable, seasonFur, level, rank, toNext, AWARDS, award, match, PRIZE, FREE };
if (typeof module !== 'undefined') module.exports = API; else root.Rewards = API;
})(typeof window !== 'undefined' ? window : globalThis);
