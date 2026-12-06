// run in the browser: walks the main screens and reports texts that had to be squeezed a lot
window.requestAnimationFrame = () => 0; window.__TRDBG = []; window.__TRREC = new Set();
const D = window.DD, errs = [];
const R = (n) => { for (let i = 0; i < (n || 2); i++) { try { D.render(); } catch (e) { errs.push(String(e.message)); } } };
const S = (name) => { D.screen = name; R(3); };
try {
  for (const s of ['title', 'controls', 'daily', 'ranks', 'careermenu', 'qpick', 'reward', 'mylevels', 'levels']) { try { S(s); } catch (e) { errs.push(s + ':' + e.message); } }
  D.screen = 'skins'; for (const tab of ['skins', 'emotes', 'crates']) { D.LOCK.tab = tab; for (let p = 0; p < 3; p++) { D.LOCK.page = p; R(2); } }
  D.CR = { t: 2, res: { crate: 5, kind: 'chat', i: 140, rar: 3, dup: true, refund: 250 } }; R(2); D.CR = null;
  D.startRun(1); D.loadLevel(1, false, 5); R(3);
  D.openShop && D.openShop(); R(3);
  for (let t = 0; t < 4; t++) { try { D.onKey && D.onKey({ code: 'KeyT', preventDefault() {} }); } catch (e) {} R(2); }
  D.screen = 'play'; R(2);
  const G = D.G, p = G.players[0]; for (let i = 0; i < 30; i++) { p.inv = 9; D.tick(1 / 60, [{ x: 0 }]); } R(2);
  D.loadLevel(0, false); D.startRun(2); R(3);
  for (const s of ['over', 'victory', 'lobby', 'create', 'lvdone', 'tutdone', 'careerwin', 'mylevels', 'levels']) { try { D.G.endT = 5; S(s); } catch (e) { errs.push(s + ':' + e.message); } }
  try { D.startRun(1); D.loadLevel(1, false, 5); D.screen = 'play'; D.onKey && D.onKey({ code: 'KeyP', preventDefault() {} }); R(3); D.onKey && D.onKey({ code: 'KeyP', preventDefault() {} }); D.onKey && D.onKey({ code: 'KeyN', preventDefault() {} }); R(2); D.onKey && D.onKey({ code: 'KeyN', preventDefault() {} }); D.onKey && D.onKey({ code: 'KeyH', preventDefault() {} }); R(2); D.onKey && D.onKey({ code: 'KeyH', preventDefault() {} }); } catch (e) { errs.push('keys:' + e.message); }
} catch (e) { errs.push('walk:' + e.message); }
const untr = [...window.__TRREC].filter(s => D.tr(s) === s && /[A-Za-z]{3}/.test(s)); const out = { untr: untr.slice(0, 150), nUntr: untr.length, lang: D.LANG, squeezed: [...new Set(window.__TRDBG)].slice(0, 40), nSqueezed: new Set(window.__TRDBG).size, errs: errs.slice(0, 5) };
JSON.stringify(out);
