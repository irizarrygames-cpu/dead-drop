// Every shop, clicked like a player: in normal play, pause menu, stage clear, career, survival, base defense and the locker crates. Usage: node tools/shop-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540;
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.requestAnimationFrame = () => {};
let seed = 5; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0]);
const D = window.DD, T = D.T; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
D.CONFIG.randomMaps = true; D.CONFIG.missions = true; const In = () => D.idleInput();
D.Diff.cur = 1;      // the difficulty picked on the screen (tests skip the screen)
const tick = n => { for (let i = 0; i < n; i++) { D.pwPick = null; D.pwPending = false; D.tick(1 / 60, [D.idleInput()]); } };
const click = r => { D.mouse.x = r[0] + r[2] / 2; D.mouse.y = r[1] + r[3] / 2; D.mouse.l = true; D.onClick(); D.mouse.l = false; };
const pauseBtn = name => { const b = D.pauseBtns().find(q => q[0] === name); if (b) click([480 - 100, b[1], 200, 44]); return !!b; };
const has = () => D.pauseBtns().some(b => b[0] === 'SHOP');
store.dd_tut = '1';
// buy every single thing on every tab and page of the shop that is open, by clicking it
function buyAll(where) {
  let bought = 0, bad = [];
  for (const [tab, , rect] of D.SHOP_TABS) {
    click(rect);
    const pages = D.shopPageItems().pages;
    for (let pg = 0; pg < pages; pg++) {
      const n = D.shopPageItems().items.length;
      for (let i = 0; i < n; i++) {
        D.G.coins = 1e7; const it = D.shopPageItems().items[i]; if (!it) break;
        const before = D.G.coins; click(D.shopRect(i));
        if (!D.shopOpen) { bad.push('closed by ' + it.label); return; }
        const can = !it.maxed && it.can !== false && !it.act && it.price > 0;
        if (can) { if (D.G.coins === before - it.price) bought++; else bad.push(tab + ': ' + it.label + ' took ' + (before - D.G.coins)); }
      }
      try { D.render(); } catch (e) { bad.push(tab + ' page ' + pg + ' ' + e.message); }
      if (tab !== 'gear') click(D.SHOP_NEXT);
    }
  }
  ok(!bad.length && bought >= 90, where + ': every item on every tab can be bought (' + bought + ' buys)' + (bad.length ? ' -> ' + bad.slice(0, 4).join(' | ') : ''));
  D.G.coins = 0; click(D.SHOP_TABS[0][2]); const p = D.G.players[0]; p.turretInv = 0; const it = D.shopPageItems().items.findIndex(x => x.label.startsWith('Turret')); click(D.shopRect(it)); ok(D.G.coins === 0 && p.turretInv === 0, where + ': no coins, no item');
  D.G.coins = 100; click(D.shopRect(it)); ok(D.G.coins === 40 && p.turretInv === 1, where + ': a turret costs 60 and you get it');
}
const closeBtn = () => [480 - 80, 540 - 52, 160, 38];
// ---- normal play: B key
D.startRun(1); tick(30); D.onKey('KeyB'); ok(D.shopOpen && D.paused, 'PLAY: B opens the shop'); buyAll('PLAY'); click(closeBtn()); ok(!D.shopOpen && !D.paused, 'PLAY: CLOSE goes back to the game');
// ---- pause menu button
D.onKey('KeyP'); ok(D.paused && has(), 'the pause menu has SHOP'); D.render(); pauseBtn('SHOP'); ok(D.shopOpen, 'pause menu SHOP opens it'); D.onKey('Escape'); ok(!D.shopOpen && !D.paused, 'Esc closes it');
// ---- stage clear screen
D.screen = 'clear'; D.G.clearT = 2; D.G.coins = 500; D.render(); click([480 - 210, 398, 200, 46]); ok(D.shopOpen && D.screen === 'clear', 'STAGE CLEAR: the SHOP button opens it'); D.render(); buyAll('STAGE CLEAR'); click(closeBtn()); ok(!D.shopOpen && D.screen === 'clear', 'STAGE CLEAR: closing goes back to the clear screen');
// ---- with bot partners
D.toTitle(); D.startRun(3); tick(20); D.onKey('KeyB'); ok(D.shopOpen, 'SQUAD: the shop opens'); click(closeBtn());
// ---- career
D.toTitle(); D.startCareer(false); if (D.screen === 'story') { D.G.endT = 2; D.closeStory(); } tick(20); D.onKey('KeyB'); ok(D.shopOpen, 'CAREER: the shop opens'); buyAll('CAREER'); click(closeBtn()); ok(JSON.parse(store.dd_career).coins === D.G.coins, 'CAREER: what you bought is saved');
// ---- survival: only between waves
D.toTitle(); D.beginMode('survival'); tick(10); ok(D.G.md.brk > 0 && D.canShop(), 'SURVIVAL: between waves the shop can be opened');
click(D.shopBtn()); ok(D.shopOpen, 'SURVIVAL: the SHOP button on screen opens it'); buyAll('SURVIVAL'); click(closeBtn()); ok(!D.shopOpen && !D.paused && D.G.md.brk > 0, 'SURVIVAL: close and carry on');
D.onKey('KeyP'); ok(has(), 'SURVIVAL between waves: pause menu has SHOP'); pauseBtn('SHOP'); ok(D.shopOpen, 'and it opens'); D.onKey('KeyB');
D.startWave(); tick(10); D.onKey('KeyP'); D.render(); ok(!has() && D.pauseBtns().map(b => b[0]).join() === 'RESUME,SETTINGS,QUIT TO MENU', 'SURVIVAL during a wave: no SHOP button that does nothing'); D.onKey('KeyP');
D.onKey('KeyB'); ok(!D.shopOpen, 'B during a wave does not open it');
// ---- modes with no shop
for (const [id, name, guns] of [['rush', 'BOSS RUSH', ['smg', 'rifle', 'shotgun']], ['daily', 'DAILY RUN'], ['weekly', 'WEEKLY'], ['defense', 'BASE DEFENSE']]) {
  D.toTitle(); D.beginMode(id, guns); tick(20); D.onKey('KeyP'); D.render(); ok(D.paused && !has() && !D.canShop(), name + ': no SHOP button in the pause menu');
  click([480 - 100, D.pauseBtns()[1][1], 200, 44]); ok(!D.shopOpen, name + ': the button in that spot is SETTINGS, not a shop'); D.paused = true; pauseBtn('RESUME'); ok(!D.paused, name + ': RESUME works'); D.onKey('KeyB'); ok(!D.shopOpen, name + ': B opens nothing');
}
// ---- base defense build buttons (its own shop)
D.toTitle(); D.beginMode('defense'); tick(10); { const G = D.G, p = G.players[0]; const at = i => { p.x = G.md.spots[i].x - p.w / 2; p.y = 15 * D.T - p.h; };
  G.coins = 1000; at(3); click(D.defBtn(0)); ok(G.turrets.length === 1 && G.coins === 900, 'BASE DEFENSE: TURRET button builds');
  at(2); click(D.defBtn(1)); ok(G.md.spots[2].kind === 'spikes' && G.coins === 860, 'BASE DEFENSE: SPIKES button builds');
  at(4); click(D.defBtn(2)); ok(G.md.spots[4].kind === 'wall' && G.coins === 800, 'BASE DEFENSE: BARRICADE button builds');
  G.md.house -= 400; const h = G.md.house; click(D.defBtn(3)); ok(G.md.house === h + 250 && G.coins === 720, 'BASE DEFENSE: REPAIR button repairs'); }
// ---- locker crates (the bank-coin shop)
D.toTitle(); { const B = D.Bank; let bad = 0; for (let i = 0; i < D.CRATES.length; i++) { B.coins = 200000; const c = B.coins, r = B.openCrate(i); if (!r || B.coins >= c) bad++; B.coins = 0; if (B.openCrate(i)) bad++; } ok(!bad && D.CRATES.length === 20, 'LOCKER: all 20 crates open when you can pay and not when you cannot'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
