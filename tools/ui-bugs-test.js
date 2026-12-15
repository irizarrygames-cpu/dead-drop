// Bugs players reported, so they stay fixed: dancing, clicks that also shot, typing a space, keys used by menus.
// Usage: node tools/ui-bugs-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const L = {};
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener: (e, f) => { (L[e] = L[e] || []).push(f); }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
const store = {}, ctx = { console, setTimeout, clearTimeout, queueMicrotask, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener: (e, f) => { (L[e] = L[e] || []).push(f); }, innerWidth: 960, innerHeight: 540,
  document: { getElementById: el, createElement: el }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext('(function(){' + SRC + '\n})();', ctx);
const D = ctx.DD; D.CONFIG.askDifficulty = false; D.CONFIG.missions = false; D.CONFIG.gentleFirst = false;
const fire = (type, e) => (L[type] || []).forEach(f => f(Object.assign({ preventDefault() {} }, e)));
const step = n => { for (let i = 0; i < n; i++) D.tick(1 / 60, [D.readInput(0)]); };
function begin() { D.toTitle(); D.startRunNow(1); D.pwPick = null; D.pwPending = false; step(40); D.pwPick = null; const p = D.G.players[0]; p.inv = 999; D.G.zs.length = 0; return p; }
const centre = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const clickAt = r => { const [x, y] = centre(r); fire('mousemove', { clientX: x, clientY: y, button: 0 }); fire('mousedown', { clientX: x, clientY: y, button: 0 }); fire('mouseup', { clientX: x, clientY: y, button: 0 }); };
const tap = r => { const [x, y] = centre(r), t = { identifier: 1, clientX: x, clientY: y }; fire('touchstart', { changedTouches: [t], touches: [t] }); fire('touchend', { changedTouches: [t], touches: [] }); };

{ const p = begin(); D.emoteMenu = 'dance'; D.dancePage = 0; const shots = D.G.shots; clickAt(D.emoteRect(4)); step(90); ok(p.emote && p.emote.id === 4, 'clicking a dance with the mouse makes you dance, and you keep dancing'); ok(D.G.shots === shots, 'and the click does not fire the gun'); }
{ const p = begin(); fire('keydown', { code: 'KeyN' }); fire('keyup', { code: 'KeyN' }); ok(D.emoteMenu === 'dance', 'N opens the dance menu'); const slot = p.gi; fire('keydown', { code: 'Digit3' }); step(30); fire('keyup', { code: 'Digit3' }); ok(D.emoteMenu === 'dance' && !p.emote && p.gi === slot, 'number keys do nothing in the dance menu: you click a dance'); clickAt(D.emoteRect(2)); step(60); ok(p.emote && p.emote.id === 2, 'clicking it dances'); }
{ const p = begin(); D.emoteMenu = 'dance'; D.emoteSel = 7; fire('keydown', { code: 'Enter' }); step(5); fire('keyup', { code: 'Enter' }); step(60); ok(!!p.emote, 'Enter picks a dance'); fire('keydown', { code: 'KeyD' }); step(10); fire('keyup', { code: 'KeyD' }); ok(!p.emote, 'walking still stops the dance'); }
{ const p = begin(); D.touchUI = true; D.emoteMenu = 'dance'; D.dancePage = 0; tap(D.emoteRect(1)); step(90); ok(p.emote && p.emote.id === 1, 'tapping a dance on a phone makes you dance'); D.touchUI = false; }
{ begin(); const shots = D.G.shots; const r = D.hotbarRects ? D.hotbarRects(D.hotbarSlots(D.G.players[0]).length)[0] : null; if (r) { clickAt(r); step(20); ok(D.G.shots === shots, 'clicking a hotbar slot does not shoot'); } }
{ begin(); let prevented = false; fire('keydown', { code: 'Space', target: { tagName: 'TEXTAREA' }, preventDefault() { prevented = true; } }); ok(!prevented, 'space can be typed in the bug report box'); }
// ---- a brand-new player's first level is kept simple
{ D.CONFIG.missions = true; D.CONFIG.gentleFirst = true; D.Rec.s.levels = 0; D.toTitle(); D.startRunNow(1); step(30); ok(D.gentle() && !D.pwPick && !D.G.mis, 'first level: no power-up pick, no mission'); ok(D.hudBtns().length === 0, 'no chat / dance buttons yet'); try { D.render(); D.touchUI = true; D.render(); D.touchUI = false; ok(true, 'it draws (keyboard and touch)'); } catch (e) { ok(false, e.stack); }
  D.Rec.s.levels = 1; D.toTitle(); D.startRunNow(1); step(30); ok(!D.gentle() && D.hudBtns().map(b => b.k).join() === 'dance', 'after a cleared level everything is back (CHAT only shows when playing with friends)'); D.CONFIG.missions = false; }
// ---- crate prices, the class banner, and the phone ability buttons
{ ok(D.CRATES[0].price === 300 && D.CRATES[19].price === 75000, 'crates cost 3 times more');
  const c = D.CLASSES.find(q => q.rar >= 3); D.Bank.clsOwned = [c.id]; D.Bank.cls = c.id; D.Rec.s.levels = 3; D.toTitle(); D.startRunNow(1); D.pwPick = null; D.pwPending = false; step(5);
  ok(D.G.clsBan && D.G.clsBan.title.includes(c.name), 'a level starts by saying your class and its power: ' + (D.G.clsBan && D.G.clsBan.title));
  const p = D.G.players[0]; p.abil.cd = {}; D.useClassPower(p); ok(D.G.clsBan.title.includes('used') && D.G.clsBan.line.length > 5, 'using the power says what it did: ' + D.G.clsBan.title);
  D.touchUI = true; try { D.render(); ok(true, 'the phone screen draws'); } catch (e) { ok(false, e.stack); }
  ok(!!D.touchAbil(p, 'ab3') && D.touchAbil(p, 'ab1') === null, 'phones: POW shows the class, empty ability buttons are hidden'); D.touchUI = false; }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
