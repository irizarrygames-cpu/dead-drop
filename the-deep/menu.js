'use strict';
/* The Deep's front door. The cave itself is the picture: the camera drifts round four little scenes while your
   explorer really waves, climbs and swims in them. The signs and tags over the top are hand drawn expedition gear. */
(function (root) {
/* ---------- the carved lettering: every letter is our own shape on a 100 x 130 board ---------- */
const GLYPH = {
  T: { w: 96, d: 'M2 8 L94 2 L97 36 L66 34 L68 126 L30 129 L31 35 L4 39 Z' },
  H: { w: 98, d: 'M5 5 L37 2 L36 50 L62 49 L63 3 L95 6 L92 127 L61 125 L62 80 L36 81 L35 129 L3 126 Z' },
  E: { w: 84, d: 'M5 5 L81 1 L79 33 L40 34 L40 50 L72 48 L73 79 L40 81 L40 96 L83 94 L82 127 L3 129 Z' },
  D: { w: 96, d: 'M4 4 L50 2 Q96 8 94 66 Q93 122 48 128 L3 126 Z M37 36 L36 95 L48 95 Q61 90 61 65 Q61 40 48 36 Z' },
  P: { w: 90, d: 'M5 4 L52 2 Q90 6 89 44 Q87 82 48 84 L37 84 L38 127 L3 129 Z M37 32 L37 56 L49 56 Q58 54 58 44 Q58 33 49 32 Z' }
};
function word(text, x, y, scale, tilt) {
  let out = '', at = x;
  [...text].forEach((c, i) => {
    const g = GLYPH[c], turn = tilt[i % tilt.length];
    const tf = 'translate(' + at + ' ' + y + ') scale(' + scale + ') rotate(' + turn + ' 48 65)';
    out += '<g transform="' + tf + '"><path d="' + g.d + '" transform="translate(5 9)" fill="#3a1a10"/><path d="' + g.d + '" fill="url(#face)" stroke="#4a2212" stroke-width="7" stroke-linejoin="round" fill-rule="evenodd"/><path d="M10 14 L' + (g.w - 14) + ' 11" stroke="#fff6c8" stroke-width="5" stroke-linecap="round" opacity=".75" fill="none"/></g>';
    at += (g.w + 12) * scale;
  });
  return out;
}
const nail = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#c9d0dc" stroke="#3b2a22" stroke-width="3"/><circle cx="' + (x - 2) + '" cy="' + (y - 2) + '" r="2.5" fill="#fff"/>';
const plankShape = 'M8 22 L40 10 L180 16 L330 6 L452 18 L466 70 L450 92 L462 150 L330 160 L190 152 L60 162 L14 146 L24 96 L6 66 Z';
const SIGN = '<svg viewBox="0 0 472 232" aria-label="The Deep">' +
  '<defs><linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe46a"/><stop offset=".55" stop-color="#ffb62c"/><stop offset="1" stop-color="#ee6a1e"/></linearGradient></defs>' +
  '<g transform="translate(0 56)"><path d="' + plankShape + '" transform="translate(6 10)" fill="#00000055"/><path d="' + plankShape + '" fill="#8a5630" stroke="#3b2012" stroke-width="7" stroke-linejoin="round"/>' +
  '<path d="M18 62 Q120 52 236 64 T456 58 M26 112 Q150 122 250 108 T446 116 M70 36 Q110 30 150 38 M300 136 Q350 130 400 140" stroke="#6b3f21" stroke-width="4" fill="none" stroke-linecap="round"/>' +
  '<ellipse cx="404" cy="44" rx="14" ry="8" fill="#6b3f21"/><ellipse cx="62" cy="126" rx="11" ry="7" fill="#6b3f21"/>' + nail(36, 36) + nail(436, 34) + nail(40, 134) + nail(434, 130) + '</g>' +
  '<g transform="translate(146 0)">' + word('THE', 8, 8, 0.56, [-4, 3, -2]) + '</g>' + word('DEEP', 46, 84, 0.93, [-3, 2, -2, 4]) +
  '</svg>';
const ICON = {
  play: '<svg viewBox="0 0 48 48"><path d="M10 40 L30 20" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M17 8 Q33 4 43 21 L37 25 Q30 14 21 15 Z" fill="#cdd5e3" stroke="#3b2a22" stroke-width="3" stroke-linejoin="round"/></svg>',
  friends: '<svg viewBox="0 0 48 48"><g stroke="#3b2a22" stroke-width="3"><circle cx="17" cy="21" r="9" fill="#ffd9b5"/><path d="M6 19 Q9 7 18 9 Q27 8 29 19 Z" fill="#ee4436"/><circle cx="32" cy="27" r="9" fill="#ffd9b5"/><path d="M21 25 Q24 13 33 15 Q42 14 44 25 Z" fill="#3daef2"/></g></svg>',
  how: '<svg viewBox="0 0 48 48"><path d="M6 10 L17 6 L31 11 L42 7 L42 38 L31 42 L17 37 L6 41 Z" fill="#f4e4bd" stroke="#3b2a22" stroke-width="3" stroke-linejoin="round"/><path d="M13 30 q6 -10 11 -4 t11 -9" stroke="#c43a2a" stroke-width="3" stroke-dasharray="3 4" fill="none"/><path d="M32 14 l6 6 m0 -6 l-6 6" stroke="#c43a2a" stroke-width="3.5"/></svg>'
};
const tag = (id, icon, big, small) => '<div class="hang"><svg class="string"><path class="a"/><path class="b"/><circle r="5"/></svg><button id="' + id + '" class="tag">' + ICON[icon] + '<span><b>' + big + '</b><small>' + small + '</small></span></button></div>';
const HOW = [['YELLOW ARROWS', 'the way down'], ['MISSION', 'one in every cavern: follow the green arrow'], ['WASD', 'walk'], ['SHIFT', 'run'], ['SPACE', 'jump, hold on a wall to climb'], ['C', 'crouch, slide, dive'], ['Z', 'dance'], ['Y', 'hoot'], ['C IN THE AIR', 'ground pound'], ['SHIFT + SPACE', 'leap while climbing'], ['FALLING', 'hold SPACE to catch a wall or vine'], ['LANDING', 'tap SPACE just before the ground to bounce'], ['LAMP', 'three lights: knocks put them out'], ['LIVES', 'three to a climb, then it is over'], ['DANGER', 'lava, spikes, loose rock, long drops'], ['E', 'pick up, open, grab rope'], ['HOLD CLICK', 'wind up and throw'], ['Q', 'drop'], ['F', 'bandage yourself or a friend'], ['1-4', 'backpack'], ['P', 'friends'], ['V', 'mic on and off (in a room)'], ['CONTROLLER', 'sticks move and look, A jump, X pick up, RT throw, LT run'], ['M', 'sound']];
/* on a phone the notes name the buttons on the screen */
if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) {
  const KEY = { SHIFT: 'RUN', SPACE: 'JUMP', C: 'DIVE', Z: 'DANCE', Y: 'HOOT', 'C IN THE AIR': 'DIVE', 'SHIFT + SPACE': 'RUN · JUMP', E: 'PICK', Q: 'DROP', F: 'USE', 'HOLD CLICK': 'THROW', V: 'MIC' }, SAY = { 'hold SPACE to catch a wall or vine': 'hold JUMP to catch a wall or vine', 'tap SPACE just before the ground to bounce': 'tap JUMP just before the ground to bounce' };
  for (let i = HOW.length - 1; i >= 0; i--) { const [k, v] = HOW[i]; if (['WASD', '1-4', 'P', 'M', 'CONTROLLER'].includes(k)) HOW.splice(i, 1); else HOW[i] = [KEY[k] || k, SAY[v] || v]; }
}

/* ---------- the four scenes the camera drifts round: where you stand, what you do, where we look from ---------- */
const SCENES = [
  { from: [-11.2, 1.4, 1.9], face: -2.2, keys: () => ({}), cheer: true, eye: t => [-7.9 - Math.sin(t * 0.11) * 0.8, 2.6 + t * 0.03, 1.4 + t * 0.14], at: () => [-11.9, 2.1, 3.9] },
  { from: [-13.4, 2, -5], face: Math.PI / 2, keys: t => ({ mz: t < 6.5 ? 1 : 0, jump: (t > 0.5 && t < 0.65) || (t > 0.95 && t < 1.15) }), eye: (t, p) => [p.x + 3.4 - t * 0.08, p.y + 1.5, p.z + 2.4 - t * 0.12], at: p => [p.x, p.y + 0.9, p.z] },
  { from: [11, -3.2, 3], face: -1.9, keys: t => ({ mz: 0.55, mx: Math.sin(t * 0.5) * 0.3, pitch: 0 }), shark: true, eye: (t, p) => [p.x - 3.4 + t * 0.25, p.y + 1.4, p.z + 2.8], at: (p, s) => [(p.x + s.x) / 2, (p.y + s.y) / 2 + 0.3, (p.z + s.z) / 2] },
  { from: [1.5, 2.4, 2.5], face: -0.9, keys: () => ({}), eye: t => [-4.5 + t * 0.28, 6.4 - t * 0.08, 6.5 - t * 0.2], at: () => [9, 0.6, -8] }
];
const LENGTH = 8;

root.DeepMenu = function (K) {
  const { G } = K, body = document.body;
  const wrap = document.createElement('div'); wrap.id = 'menu';
  wrap.innerHTML = '<div id="fade"></div><div id="mtop"><button id="macct">SIGN IN</button></div><div id="board"><div id="sign">' + SIGN + '</div>' +
    '<div id="tags">' + tag('mcont', 'play', 'CONTINUE', 'your climb') + tag('mplay', 'play', 'CLIMB DOWN', 'a new cave every day') + tag('msand', 'how', 'SANDBOX', 'mess about') + tag('mfriends', 'friends', 'FRIENDS', 'up to four of you') + tag('mhow', 'how', 'HOW TO', 'every button') + '</div></div>' +
    '<div id="how" hidden><b>FIELD NOTES</b><dl>' + HOW.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl><button id="mback">BACK</button></div>';
  body.appendChild(wrap);
  const $ = id => document.getElementById(id), M = { on: false, t: 0, i: 0 };
  /* the tags hang on real strings: the wind shoves them about, your pointer bats them, a press yanks them */
  const hang = [...wrap.querySelectorAll('.hang')].map((el, i) => ({ el, tag: el.querySelector('button'), path: el.querySelectorAll('path'), nail: el.querySelector('circle'), a: -6 + i * 5, va: 0, x: -40, vx: 0, y: -30 - i * 20, vy: 0, over: false, gust: 0.5 + i * 0.4 }));
  const sign = { el: $('sign'), a: 0, va: 0, gust: 1.5 };
  let clock = 0;
  for (const h of hang) {
    h.tag.addEventListener('pointerenter', () => { h.over = true; h.va -= 45; h.vy -= 40; });
    h.tag.addEventListener('pointerleave', () => { h.over = false; h.va += 30; });
    h.tag.addEventListener('pointerdown', () => { h.vy += 190; h.va += 80; for (const o of hang) if (o !== h) o.va += (Math.random() - 0.5) * 60; sign.va += 9; });
  }
  addEventListener('pointermove', e => {
    if (!M.on) return;
    for (const h of hang) { const r = h.tag.getBoundingClientRect(); if (e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16) { h.va += Math.max(-9, Math.min(9, (e.movementY || 0) * 0.55)); h.vx += Math.max(-25, Math.min(25, (e.movementX || 0) * 1.2)); } }
  });
  M.sway = dt => {
    dt = Math.min(dt, 0.05); clock += dt;
    sign.gust -= dt; if (sign.gust <= 0) { sign.gust = 2 + Math.random() * 2.5; sign.va += (Math.random() - 0.5) * 9; }
    sign.va += (-sign.a * 7 - sign.va * 0.55 + Math.sin(clock * 1.25) * 9) * dt; sign.a += sign.va * dt;
    sign.el.style.transform = 'rotate(' + Math.max(-5, Math.min(5, sign.a)).toFixed(2) + 'deg)';
    hang.forEach((h, i) => {
      h.gust -= dt; if (h.gust <= 0) { h.gust = 1.2 + Math.random() * 2.2; h.va += (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 26); h.vy += (Math.random() - 0.3) * 40; }
      const breeze = Math.sin(clock * 2.1 + i * 1.9) * 34 + Math.sin(clock * 0.9 + i) * 18, restX = h.over ? 16 : 0;
      h.va += (-h.a * 22 - h.va * 1.5 + breeze) * dt; h.a += h.va * dt;
      h.vx += ((restX - h.x) * 70 - h.vx * 7 + Math.sin(clock * 1.6 + i * 2.4) * 280) * dt; h.x += h.vx * dt;
      h.vy += (-h.y * 110 - h.vy * 6 + Math.sin(clock * 2.6 + i * 1.3) * 420) * dt; h.y += h.vy * dt;
      const a = Math.max(-3, Math.min(3, h.a)), flutter = Math.max(-4, Math.min(4, h.va * 0.05)), tall = h.tag.offsetHeight;
      h.tag.style.transform = 'translate(' + h.x.toFixed(1) + 'px,' + h.y.toFixed(1) + 'px) rotate(' + a.toFixed(2) + 'deg) skewX(' + flutter.toFixed(2) + 'deg)';
      /* the string runs from a nail to the hole in the tag, sagging when slack and pulled straight when the tag tugs */
      const nx = -40, ny = tall / 2 - 26, ex = 18 + h.x, ey = tall / 2 + h.y, sag = Math.max(2, 16 - h.x * 0.6 - h.y * 0.4), d = 'M' + nx + ' ' + ny + ' Q' + ((nx + ex) / 2 - h.vx * 0.04).toFixed(1) + ' ' + ((ny + ey) / 2 + sag).toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
      h.path[0].setAttribute('d', d); h.path[1].setAttribute('d', d); h.nail.setAttribute('cx', nx); h.nail.setAttribute('cy', ny);
    });
  };
  function scene(i) {
    M.i = i % SCENES.length; M.t = 0; const s = SCENES[M.i];
    Object.assign(G.p, { x: s.from[0], y: s.from[1], z: s.from[2] }); Object.assign(G.v, { x: 0, y: 0, z: 0 });
    Object.assign(G, { state: s.from[1] < -0.5 ? 'swim' : 'air', face: s.face, stamina: 1, breath: 1 });
    if (s.shark) Object.assign(G.shark, { x: s.from[0] + 5, y: s.from[1] + 0.6, z: s.from[2] - 2, heading: 1.6, a: -0.6, mode: 'circle' });
  }
  /* CONTINUE only hangs there when there is a climb to go back to */
  const offer = () => { const s = K.saved(), el = $('mcont'); el.closest('.hang').hidden = !s; if (s) el.querySelector('small').textContent = s.depth + ' m down, ' + Math.max(1, Math.round(s.time / 60)) + ' min in'; };
  M.offer = offer;
  M.show = () => { M.on = true; body.classList.add('menu'); $('how').hidden = true; $('board').hidden = false; offer(); scene(0); };
  M.hide = () => { M.on = false; body.classList.remove('menu', 'reading'); $('how').hidden = true; };
  /* what your explorer is "pressing" while the picture plays */
  M.input = dt => {
    M.sway(dt); M.t += dt; if (M.t > LENGTH) scene(M.i + 1);
    const s = SCENES[M.i], k = s.keys(M.t);
    $('fade').style.opacity = Math.max(0, 1 - M.t / 0.6, (M.t - (LENGTH - 0.6)) / 0.6);
    G.breath = 1; G.stamina = 1; if (s.shark) { G.shark.anger = 0; G.shark.mode = 'circle'; }
    return Object.assign({ mx: 0, mz: 0, yaw: s.face, pitch: 0, fp: true, jump: false, slot: -1 }, k);
  };
  M.camera = () => {
    const s = SCENES[M.i], eye = s.eye(M.t, G.p), at = s.at(G.p, G.shark);
    /* on a wide screen look a bit to the left of the action, so the signs do not cover it */
    if (innerWidth > innerHeight) { const fx = at[0] - eye[0], fz = at[2] - eye[2], far = Math.hypot(fx, fz) || 1, k = 0.17 * Math.hypot(fx, at[1] - eye[1], fz); at[0] += fz / far * k; at[2] -= fx / far * k; }
    return { eye, at, cheer: !!s.cheer && M.t % 4 > 2.4 };
  };
  $('mcont').addEventListener('click', () => K.play('continue'));
  $('macct').addEventListener('click', () => K.account());
  $('mplay').addEventListener('click', () => K.play('down'));
  $('msand').addEventListener('click', () => K.play('sand'));
  $('mfriends').addEventListener('click', () => K.friends());
  $('mhow').addEventListener('click', () => { $('how').hidden = false; $('board').hidden = true; body.classList.add('reading'); K.click(); });
  $('mback').addEventListener('click', () => { $('how').hidden = true; $('board').hidden = false; body.classList.remove('reading'); K.click(); });
  wrap.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('button') && !e.target.closest('button').contains(e.relatedTarget)) K.creak(); });
  return M;
};
})(this);
