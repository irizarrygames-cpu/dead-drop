'use strict';
/* the level builder: put things down on a plan of the field, then play it. The level is kept on this device */
window.Builder = (() => {
  const NAMES = { wallx: 'WIDE WALL', wallz: 'DEEP WALL', tower: 'TOWER', block: 'PLATFORM', tree: 'TREE', barrel: 'BARREL', bush: 'BUSH', boulder: 'BOULDER', log: 'LOG', pad: 'JUMP PAD', vine: 'VINE', zip: 'ZIPLINE', erase: 'ERASE' };
  const DRAW = { wallx: ['#c9c2d8', 8, 1.6], wallz: ['#c9c2d8', 1.6, 8], tower: ['#8d86a0', 4, 4], block: ['#d8b060', 7, 7], tree: ['#1f7a2a', 6, 6], barrel: ['#a0622a', 3, 3], bush: ['#46b03a', 3, 3], boulder: ['#77727c', 3, 3], log: ['#7a4a1e', 4, 2], pad: ['#ff5a9a', 3.4, 3.4], vine: ['#9dff6a', 2.4, 2.4], zip: ['#ffffff', 2.4, 2.4] };
  const SPAN = 180, PX = 720, box = () => document.getElementById('builder');
  let data = null, tool = 'wallx', down = false, canvas = null;
  let slot = 1;          /* three levels to keep */
  const keyOf = n => (n > 1 ? 'bh_build' + n : 'bh_build');
  const level = n => { try { return Features.tidy(JSON.parse(localStorage.getItem(keyOf(n)))); } catch (e) { return Features.tidy(null); } };
  const load = () => level(slot);
  const save = () => { try { localStorage.setItem(keyOf(slot), JSON.stringify(data)); } catch (e) { /* storage blocked */ } };
  const home = () => { const a = Arena.rng(1 * 7919 + 13)() * Math.PI * 2; return [Math.cos(a) * 80, Math.sin(a) * 80]; };
  const px = v => (v + SPAN / 2) / SPAN * PX;
  function paint() {
    const g = canvas.getContext('2d'); g.clearRect(0, 0, PX, PX);
    g.strokeStyle = '#ffffff18'; g.lineWidth = 1; for (let v = -80; v <= 80; v += 20) { g.beginPath(); g.moveTo(px(v), 0); g.lineTo(px(v), PX); g.moveTo(0, px(v)); g.lineTo(PX, px(v)); g.stroke(); }
    const ring = (x, z, r, col) => { g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(px(x), px(z), r / SPAN * PX, 0, 7); g.stroke(); };
    ring(0, 0, 13, '#ffd21a'); const h = home(); ring(h[0], h[1], 8, '#5dff7a');
    g.fillStyle = '#ffd21a'; g.fillRect(px(-3), px(-3), 24, 24); g.fillStyle = '#5dff7a'; g.fillRect(px(h[0] - 2), px(h[1] - 2), 16, 16);
    let end = null;
    for (const [k, x, z] of data.items) { const [col, w, d] = DRAW[k], s = PX / SPAN; g.fillStyle = col; g.fillRect(px(x) - w * s / 2, px(z) - d * s / 2, w * s, d * s); if (k === 'zip') { if (end) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(px(end[0]), px(end[1])); g.lineTo(px(x), px(z)); g.stroke(); end = null; } else end = [x, z]; } }
  }
  function put(e) {
    const r = canvas.getBoundingClientRect(), x = Math.round(((e.clientX - r.left) / r.width * SPAN - SPAN / 2) / 2) * 2, z = Math.round(((e.clientY - r.top) / r.height * SPAN - SPAN / 2) / 2) * 2;
    if (tool === 'erase') data.items = data.items.filter(q => Math.hypot(q[1] - x, q[2] - z) > 4);
    else if (data.items.length < 250 && !data.items.some(q => Math.hypot(q[1] - x, q[2] - z) < (tool === 'wallx' || tool === 'wallz' ? 1 : 3))) data.items.push([tool, x, z]);
    else return;
    save(); paint();
  }
  function render() {
    const el = box();
    el.innerHTML = '<div class="side"><b>' + tr('LEVEL BUILDER') + '</b><button data-a="slot">' + tr('MY LEVEL') + ' ' + slot + '/3</button><div class="tools">' + Object.keys(NAMES).map(k => '<button data-t="' + k + '"' + (k === tool ? ' class="on"' : '') + '>' + tr(NAMES[k]) + '</button>').join('') + '</div><button data-a="theme">' + tr('WORLD') + ': ' + tr(LOOK[Arena.worldOf(data.theme)].name) + '</button><button data-a="play">' + tr('PLAY IT') + '</button><button data-a="clear">' + tr('CLEAR ALL') + '</button><button data-a="back">' + tr('BACK') + '</button></div><div class="stage"><canvas width="' + PX + '" height="' + PX + '"></canvas></div>';
    canvas = el.querySelector('canvas'); paint();
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); down = true; put(e); });
    canvas.addEventListener('pointermove', e => { if (down) put(e); });
  }
  let sure = 0;
  function close() { box().style.display = 'none'; down = false; }
  function open() { data = load(); box().style.display = 'flex'; render(); }
  addEventListener('pointerup', () => { down = false; });
  addEventListener('DOMContentLoaded', () => box().addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.t) { tool = b.dataset.t; return render(); }
    if (b.dataset.a === 'theme') { data.theme = Arena.WORLDS[(Arena.WORLDS.indexOf(Arena.worldOf(data.theme)) + 1) % Arena.WORLDS.length]; save(); return render(); }
    if (b.dataset.a === 'clear') { if (performance.now() - sure < 2500) { data.items = []; save(); return render(); } sure = performance.now(); b.textContent = tr('TAP AGAIN TO CLEAR'); return; }
    if (b.dataset.a === 'slot') { slot = slot % 3 + 1; data = load(); return render(); }
    if (b.dataset.a === 'back') return close();
    if (b.dataset.a === 'play') { close(); HeistUI.beginBuild(data); }
  }));
  return { open, close, level, saved: () => [1, 2, 3].filter(n => level(n).items.length) };
})();
