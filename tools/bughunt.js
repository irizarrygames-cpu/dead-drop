// Bug hunt: every floor material + weather, random play on every map, every menu, phone turning. Usage: node tools/bughunt.js [part: all|mat|play|ui|turn]
const fs = require('fs'), path = require('path'), tsrc = fs.readFileSync(path.join(__dirname, 'zombie-test.js'), 'utf8'), PART = process.argv[2] || 'all';
eval(tsrc.slice(0, tsrc.indexOf('const sig =')).replace('const D = window.DD, T = D.T,', 'var D = window.DD, T = D.T,') + `
D.CONFIG.missions = true; D.CONFIG.easyPaths = true; D.CONFIG.calmer = true; const bugs = []; const bug = (k, m) => { if (bugs.filter(b => b.startsWith(k)).length < 6) bugs.push(k + ': ' + m); };
const TILES = { ice: 11, convL: 9, convR: 10, crumb: 13, sand: 14, lava: 15, water: 16, windL: 17, windR: 18, windUp: 19, piston: 20, spike: 7, pad: 8, elec: 12 };
const inSolid = b => { for (let ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - 1) / T); ty++) for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) if (D.solid(tx, ty)) return true; return false; };
// ---------- 1. every floor material, with every weather ----------
if (PART === 'all' || PART === 'mat') {
  let n = 0; const fastest = {};
  for (const [name, v] of Object.entries(TILES)) for (const weather of [null, 'blizzard', 'storm', 'monsoon', 'sand']) for (const gm of [1, 0.6]) {
    D.LEVELS[0] = () => { const L = D.newLevel(140, 22, { theme: 'dusk', title: 'T', sub: 'T', dark: 0 }); F(L, 0, 17, 139, 21, 5); const solidMat = v === 11 || v === 9 || v === 10 || v === 13;
      if (solidMat) F(L, 20, 17, 100, 17, v); else if (v === 16 || v === 14) F(L, 20, 13, 100, 17, v); else if (v === 19) F(L, 40, 4, 45, 16, v); else if (v === 17 || v === 18) F(L, 20, 10, 100, 16, v); else F(L, 30, 16, 32, 16, v);
      L.start = [10, 17]; L.exitX = 135 * T; if (weather) L.weather = weather; if (gm < 1) L.gmul = gm; return L; };
    D.startRun(1); D.CONFIG.easyPaths = false; D.CONFIG.missions = false; D.loadLevel(0, false, 5); D.CONFIG.easyPaths = true; D.CONFIG.missions = true; D.G.zs = []; D.screen = 'play'; D.pwPick = null; D.G.card = 0;
    const p = D.G.players[0], tag = name + '/' + (weather || 'clear') + (gm < 1 ? '/lowgrav' : ''); n++;
    const plan = [[90, {}], [150, { x: 1 }], [120, { x: 1, sprint: true }], [200, f => ({ x: 1, sprint: true, down: f % 20 < 4, jump: f % 20 > 12 })], [180, {}], [120, { x: -1, sprint: true }], [90, f => ({ x: 1, jump: f % 30 < 10 })], [240, {}]];
    let f = 0, maxV = 0, stuckSolid = 0, idleV = 0;
    for (const [len, inp] of plan) for (let i = 0; i < len; i++, f++) {
      p.hp = 100; p.inv = 1; p.dead = false; p.downed = false; D.G.deadT = 0; D.tick(1 / 60, [In(typeof inp === 'function' ? inp(i) : inp)]); if (D.screen !== 'play') { D.screen = 'play'; }
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx)) { bug('mat', tag + ' position became NaN'); break; }
      if (!p.rope && !(p.dashT > 0)) maxV = Math.max(maxV, Math.abs(p.vx));
      stuckSolid = inSolid(p) ? stuckSolid + 1 : 0; if (stuckSolid > 20) { bug('mat', tag + ' stuck inside a wall'); break; }
      if (p.y > D.LV.h * T + 200) { bug('mat', tag + ' fell through the floor'); break; }
    }
    { const z = D.zoneOf(p); idleV = Math.abs(p.vx); if (idleV > 60 && !/wind/.test(name) && !weather) bug('mat', tag + ' still moving ' + Math.round(idleV) + ' px/s after letting go for 4 s'); }
    fastest[tag] = Math.round(maxV); if (maxV > 700) bug('mat', tag + ' too fast: ' + Math.round(maxV) + ' px/s');
  }
  const top = Object.entries(fastest).sort((a, b) => b[1] - a[1]).slice(0, 4); ok(!bugs.some(b => b.startsWith('mat')), n + ' material + weather tests: never too fast, never stuck, never through the floor (fastest: ' + top.map(t => t.join(' ')).join(', ') + ')');
  D.LEVELS[0] = ORIG[0];
}
// ---------- 2. random play on every map: crashes, NaN, stuck in walls, things piling up, locked exits ----------
if (PART === 'all' || PART === 'play') {
  let maps = 0, ticks = 0; const t0 = Date.now(); const err = {};
  D.MAPS.forEach((mp, i) => { if (i % (+process.argv[3] || 1)) return; try {
    D.startRun(1); D.G.stage = 1 + (i * 7) % 24; D.loadLevel(mp.gen, false, (i * 2654435761) >>> 0, i); maps++; D.pwPick = null; D.screen = 'play'; D.G.card = 0;
    const p = D.G.players[0]; let wallT = 0, last = null;
    for (let f = 0; f < 60 * 25; f++) {
      const r = In({ x: Math.sin(f / 50 + i) > -0.3 ? 1 : -1, jump: f % 37 < 9, sprint: f % 200 < 120, shoot: f % 90 < 60, down: f % 150 === 0, rope: f % 160 === 5, use: f % 70 < 10, throw: f % 400 === 7, ab1: f % 500 === 9, heal: f % 333 === 1, swapTo: f % 250 === 3 ? 2 : 0, reload: f % 300 === 4 });
      if (f % 400 === 200) { p.hp = Math.max(p.hp, 60); } p.inv = Math.max(p.inv, 0.5);
      D.tick(1 / 60, [r]); ticks++; if (f % 45 === 0) D.render();
      if (D.screen !== 'play') { if (D.screen === 'clear' || D.screen === 'over') break; bug('play', mp.name + ' went to screen ' + D.screen); break; }
      if (!Number.isFinite(p.x + p.y + p.vx + p.vy + p.hp)) { bug('play', mp.name + ' player NaN'); break; }
      wallT = inSolid(p) && !p.dead ? wallT + 1 : 0; if (wallT === 40) bug('play', mp.name + ' player stuck in a wall at ' + Math.round(p.x / T) + ',' + Math.round(p.y / T));
      if (D.G.zs.some(z => !Number.isFinite(z.x + z.y))) { bug('play', mp.name + ' zombie NaN'); break; }
      if (D.G.parts.length > 800 || D.G.bullets.length > 600 || D.G.eshots.length > 300 || D.G.items.length > 400 || D.G.zs.length > 220) { bug('play', mp.name + ' too many things: parts ' + D.G.parts.length + ' bullets ' + D.G.bullets.length + ' shots ' + D.G.eshots.length + ' items ' + D.G.items.length + ' zombies ' + D.G.zs.length); break; }
      const M = D.G.mis; if (M && M.state !== 'on' && !M.bonus && D.G.exitLock && !(D.G.left > 0) && !D.LV.waves && !D.LV.nestN && f % 60 === 0) { last = (last || 0) + 1; if (last > 3) { bug('play', mp.name + ' exit locked with nothing left to do'); break; } }
    }
  } catch (e) { const k = e.message; err[k] = (err[k] || 0) + 1; if (err[k] < 3) bug('play', mp.name + ': ' + e.stack.split('\\n').slice(0, 3).join(' ')); } });
  ok(!bugs.some(b => b.startsWith('play')), 'random play on ' + maps + ' maps (' + ticks + ' frames, ' + Math.round((Date.now() - t0) / 1000) + ' s): no crash, NaN, stuck player or pile-up');
}
// ---------- 3. every menu screen: draw + random taps and keys ----------
if (PART === 'all' || PART === 'ui') {
  const screens = ['title', 'lang', 'skins', 'daily', 'ranks', 'levels', 'mylevels', 'create', 'qpick', 'lobby', 'reward', 'careerwin', 'clear', 'over', 'lvdone', 'play'];
  const keys = ['Enter', 'Space', 'Escape', 'KeyP', 'KeyB', 'KeyO', 'KeyN', 'KeyH', 'KeyT', 'KeyC', 'KeyX', 'KeyG', 'Digit1', 'Digit2', 'Digit3', 'ArrowLeft', 'ArrowRight', 'KeyM', 'KeyI', 'Tab'];
  let acts = 0; for (const touch of [false, true]) for (const sc of screens) { for (let k = 0; k < 140; k++) { try {
    if (k === 0) { D.toTitle(); D.touchUI = touch; if (sc === 'play') { D.startRun(1); } else D.screen = sc; }
    if (D.screen === 'play' && D.pwPick && k % 7 === 0) D.pwChoose(0);
    const r = (k * 7919 + sc.length * 31) % 10000; D.mouse.x = (r % 100) / 100 * D.W; D.mouse.y = ((r / 100) | 0) / 100 * D.H;
    if (k % 3) D.onClick(); else D.onKey(keys[k % keys.length]); acts++;
    if (k % 5 === 0) { D.tick && D.screen === 'play' && D.tick(1 / 60, [In({})]); D.render(); }
    if (typeof document !== 'undefined' && D.closeAccount2) {}
  } catch (e) { bug('ui', sc + (touch ? ' (touch)' : '') + ' after ' + k + ' actions: ' + e.stack.split('\\n').slice(0, 3).join(' ')); break; } } }
  for (const lang of D.LANGS.map(l => l.id || l[0] || l)) { try { D.setLang(lang); D.toTitle(); D.render(); D.startRun(1); D.pwPick = null; D.screen = 'play'; D.G.card = 0; D.render(); } catch (e) { bug('ui', 'language ' + lang + ': ' + e.message); } } D.setLang('en');
  ok(!bugs.some(b => b.startsWith('ui')), acts + ' random taps / keys on ' + screens.length + ' screens (mouse and touch) + every language: no crash');
}
// ---------- 3b. joystick: a lost finger never jams it ----------
if (PART === 'all' || PART === 'ui') {
  D.startRun(1); D.pwPick = null; D.screen = 'play'; D.G.card = 0; D.touchUI = true; const tc = (id, x, y) => ({ identifier: id, clientX: x, clientY: y });
  D.onTouchStart({ changedTouches: [tc(1, 100, 400)], touches: [tc(1, 100, 400)] }); D.onTouchMove({ changedTouches: [tc(1, 170, 400)], touches: [tc(1, 170, 400)] });
  const stuck = D.joy.id === 1 && D.joy.x > 0.5; /* the phone never says finger 1 lifted. A new touch must still work: */
  D.onTouchStart({ changedTouches: [tc(2, 120, 420)], touches: [tc(2, 120, 420)] }); D.onTouchMove({ changedTouches: [tc(2, 60, 420)], touches: [tc(2, 60, 420)] });
  const r = D.readInput(0); ok(stuck && D.joy.id === 2 && r.x < 0, 'joystick: if the phone loses a finger, the next touch still moves you (' + r.x.toFixed(2) + ')');
  D.touchReset(); D.onTouchStart({ changedTouches: [tc(3, 100, 400)], touches: [tc(3, 100, 400)] }); D.onTouchMove({ changedTouches: [tc(3, 104, 400)], touches: [tc(3, 104, 400)] }); ok(D.readInput(0).x === 0, 'a tiny wobble of your thumb does not move you');
  D.onTouchMove({ changedTouches: [tc(3, 135, 400)], touches: [tc(3, 135, 400)] }); const half = D.readInput(0).x; ok(half > 0.3 && half < 1, 'half-way pushes walk slower (' + half.toFixed(2) + ')'); D.touchReset(); D.touchUI = false;
}
// ---------- 4. turning the phone, odd window sizes ----------
if (PART === 'all' || PART === 'turn') {
  D.touchUI = true; let bad = 0; const sizes = [[390, 844], [844, 390], [360, 740], [740, 360], [1024, 768], [768, 1024], [1920, 1080], [400, 400], [2560, 600], [915, 412], [412, 915]];
  for (const [w, h] of sizes) { global.innerWidth = w; global.innerHeight = h; D.fit(); const cw = parseFloat(D.cvStyle().width), ch = parseFloat(D.cvStyle().height), l = parseFloat(D.cvStyle().left), t = parseFloat(D.cvStyle().top);
    const covers = Math.abs(cw - w) < 2 || Math.abs(ch - h) < 2, centered = Math.abs(l - (w - cw) / 2) < 1.5 && Math.abs(t - (h - ch) / 2) < 1.5, inside = cw <= w + 1 && ch <= h + 1;
    if (!covers || !centered || !inside) { bad++; bug('turn', w + 'x' + h + ': canvas ' + Math.round(cw) + 'x' + Math.round(ch) + ' at ' + l + ',' + t); }
    if (w > h && h <= 450 && !(Math.abs(cw - w) < 2 && Math.abs(ch - h) < 2)) bug('turn', w + 'x' + h + ' sideways phone does not fill the whole screen'); }
  global.innerWidth = 960; global.innerHeight = 540; D.touchUI = false; D.fit();
  ok(!bugs.some(b => b.startsWith('turn')), sizes.length + ' screen sizes (phone both ways, tablet, PC, odd): the game is centred and fills the screen');
}
for (const b of bugs) console.log('  BUG ' + b);
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
`);
