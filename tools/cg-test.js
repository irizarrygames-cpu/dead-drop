// The CrazyGames copy: no sign-in, no install / full screen / share / bug buttons, guests can party, a new player is playing after one tap.
// Usage: node tools/cg-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>')[1].split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
let full = 0;
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
const store = {}, ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: 960, innerHeight: 540, navigator: { language: 'en-US' },
  document: { getElementById: el, createElement: el, documentElement: { requestFullscreen: () => { full++; return Promise.resolve(); } } }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.DD_CG = 1; vm.createContext(ctx); vm.runInContext('(function(){' + SRC + '\n})();', ctx);
const D = ctx.DD; D.toTitle(); D.screen = 'title';
ok(D.CG === true && !D.Account.on(), 'CrazyGames mode is on and there is no sign-in of our own');
const ids = D.titleExtras().map(b => b.id); ok(!ids.some(i => ['install', 'levels', 'ranks', 'friends'].includes(i)), 'no install / online levels / ranks / friends buttons: ' + ids.join(' '));
ok(ids.includes('party') && D.partyOn(), 'CREATE PARTY is still there');
ok(!D.moreItems().some(b => b.id === 'bug'), 'no bug report box');
D.guestUser(); ok(/^g-[a-z0-9]{12}$/.test(D.Account.user.id) && /^Guest\d{4}$/.test(D.Account.profile.username), 'guests get a made-up name: ' + D.Account.profile.username);
D.startRun(1); ok(D.screen === 'play' && D.G.diff === 0, 'a brand-new player is playing right after PLAY (on Easy)');
for (let i = 0; i < 120; i++) D.tick(1 / 60, [D.idleInput()]);
try { D.render(); ok(true, 'the game draws'); } catch (e) { ok(false, e.stack); }
ok(full === 0, 'never asks for full screen by itself');
for (const s of ['title', 'skins', 'modes', 'more', 'daily', 'book', 'season']) { try { D.screen = s; D.render(); } catch (e) { ok(false, s + ' ' + e.stack); } }
ok(true, 'the menus draw');
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
