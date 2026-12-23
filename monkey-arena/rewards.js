'use strict';
/* coins, what they buy, levels, awards and winning streaks. All kept on this device (bh_save).
   No DOM: tools/rewards-test.js runs this in Node. */
(function (root) {
const mem = {};
const store = {
  get(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return mem[k] || null; } },
  set(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } }
};
const fresh = () => ({ coins: 0, xp: 0, streak: 0, best: 0, games: 0, owned: [], awards: [], season: {} });
let data = null;
function load() {
  if (data) return data;
  const v = store.get('bh_save'), d = fresh();
  if (v && typeof v === 'object') { for (const k of ['coins', 'xp', 'streak', 'best', 'games']) d[k] = Math.max(0, Math.min(1e7, v[k] | 0)); if (Array.isArray(v.owned)) d.owned = v.owned.filter(x => typeof x === 'string').slice(0, 400); if (Array.isArray(v.awards)) d.awards = v.awards.filter(x => typeof x === 'string'); if (v.season && typeof v.season === 'object') d.season = v.season; }
  else {          /* the first time: whatever you were already wearing stays yours */
    for (const [key, side] of [['bh_look', 'g'], ['bh_chimp', 'c']]) { const look = store.get(key); if (Array.isArray(look)) look.forEach((n, slot) => { if (price(side, slot, n | 0)) d.owned.push(side + slot + ':' + (n | 0)); }); }
  }
  data = d; return d;
}
const save = () => store.set('bh_save', load());
const reset = () => { data = null; };

/* ---------- the shop. slot: 0 fur, 1 trousers, 2 face, 3 hat, 4 neck, 5 knack (free), 6 victory dance ---------- */
const FREE = [3, 3, 2, 2, 1, 99, 1], COST = [120, 80, 100, 150, 90, 0, 120];
const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
/* furs 8 to 11 cannot be bought: you win them by playing in their season */
const seasonFur = (slot, n) => (slot === 0 && n >= 8 ? SEASONS[n - 8] : null);
const price = (side, slot, n) => (seasonFur(slot, n) || n < FREE[slot] ? 0 : COST[slot] + (n - FREE[slot]) * 30);
const owns = (side, slot, n) => (seasonFur(slot, n) ? load().owned.includes(side + slot + ':' + n) : n < FREE[slot] || load().owned.includes(side + slot + ':' + n));
function buy(side, slot, n) {
  const d = load(); if (owns(side, slot, n) || seasonFur(slot, n)) return false;
  const c = price(side, slot, n); if (d.coins < c) return false;
  d.coins -= c; d.owned.push(side + slot + ':' + n); save(); return true;
}
/* what you may actually wear into a match: anything not yours goes back to the plain one */
const wearable = (look, side) => look.map((n, slot) => (owns(side, slot, n) ? n : 0));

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
const PRIZE = 60;
function award(id) {
  const d = load(); if (d.awards.includes(id) || !AWARDS.some(a => a.id === id)) return null;
  d.awards.push(id); d.coins += PRIZE; save(); return AWARDS.find(a => a.id === id);
}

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
  /* three wins in a season earn its fur, for your chimp and your gorilla, to keep */
  let skin = null;
  if (r.won && SEASONS.includes(r.season)) {
    d.season[r.season] = (d.season[r.season] | 0) + 1; const n = 8 + SEASONS.indexOf(r.season);
    if (d.season[r.season] >= 3 && !d.owned.includes('g0:' + n)) { d.owned.push('g0:' + n, 'c0:' + n); skin = r.season; }
  }
  save(); return { coins, streak: d.streak, awards: got, skin };
}
const API = { load, save, reset, price, owns, buy, wearable, seasonFur, level, rank, toNext, AWARDS, award, match, PRIZE, FREE };
if (typeof module !== 'undefined') module.exports = API; else root.Rewards = API;
})(typeof window !== 'undefined' ? window : globalThis);
