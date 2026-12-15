// Loads the game as if in a big 1920x1080 PC window and checks the menus still line up. Usage: node tools/zombie-test-bigwindow.js
// grapple, smart zombies, co-op modes, specials, boss, level flow and a long random-input fuzz.
// Usage: node tools/zombie-test.js     (dev tool only)
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 1920; global.innerHeight = 1080;
global.localStorage = { getItem: () => null, setItem() {} };
global.requestAnimationFrame = () => {};
let seed = 7; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
eval(src);
const D = window.DD; let bad = 0; const chk = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
chk(D.W > 960 && D.H === 760, 'loaded in a big window: the game is ' + D.W + 'x' + D.H + ' (fills the screen, smaller HUD)');
const click = (x, y) => { D.mouse.x = x * D.VM.s + D.VM.ox; D.mouse.y = y * D.VM.s + D.VM.oy; D.onClick(); };
for (const sc of ['title', 'controls', 'over', 'clear', 'lobby']) { D.screen = sc; D.render(); } chk(true, 'every menu draws');
D.screen = 'more'; D.render(); { const r = D.moreItems()[0].r; click(r[0] + 90, r[1] + 20); } chk(D.screen === 'play' && D.G.tut, 'MORE > HOW TO PLAY works');
D.onKey('KeyP'); chk(D.paused, 'P pauses'); D.render(); click(480, 270 - 14 + 22); chk(!D.paused, 'pause menu RESUME button lines up');
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
