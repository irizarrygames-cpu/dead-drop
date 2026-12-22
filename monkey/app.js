'use strict';
/* camp screen, controls, cameras, drawing and sound */
const $ = id => document.getElementById(id);
const hud = $('hud'), H = hud.getContext('2d'), menu = $('menu');
const { M: MOVE, LOOT, TOOLS } = Core;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } } };
let view = store.get('dwm_view', 3) === 1 ? 1 : 3, muted = store.get('dwm_mute', false), picked = store.get('dwm_tools', ['glider', 'boots']).filter(id => TOOLS.some(t => t.id === id)).slice(0, 2);
let save = store.get('dwm_save', { bank: 0, best: 0, crowns: 0 });
let G = Core.createGame({ tools: picked }), screen = 'camp', yaw = 0, pitch = -0.18, clock = 0, acc = 0, last = 0;

/* ===================== friends ===================== */
const SEATCOL = ['#ffd23f', '#ff7a6a', '#74b0ff', '#8ae872'];
let partyMsg = '', codeTyped = '', joining = false;
const netLink = { get me() { return Party.me; }, get host() { return Party.host; }, send: (o, to, not) => Party.send(o, to, not), members: () => Party.members() };
const session = Net.createSession(netLink, { begin: seat => { freshRun(); play(); toast('You are the ' + Net.SEATS[seat] + ' monkey. You are roped together!'); return G; }, event: e => remoteNews(e) });
function freshRun() { G = Core.createGame({ tools: picked }); yaw = 0; pitch = -0.18; look.camY = null; fx.length = 0; winT = 0; acc = 0; }
const who = n => (n === G.seat ? 'You' : Net.SEATS[n] || 'A friend');
Party.onChange = () => { if (screen === 'camp') drawCamp(); };
Party.onMessage = (d, from) => {
  if (d.t === 'joined') { session.joined(from); toast('A friend joined the party'); }
  else if (d.t === 'left') { session.left(from); toast('A friend left'); }
  else if (d.t === 'camp') { if (!Party.host && session.running) { session.stop(); campScreen(); } }
  else session.receive(d, from);
};
Party.onEnd = why => { session.stop(); partyMsg = why; joining = false; toast(why); if (screen === 'camp') drawCamp(); };
function party(make) {
  partyMsg = ''; joining = true; drawCamp();
  (make ? Party.create() : Party.join(codeTyped)).then(() => { joining = false; if (screen === 'camp') drawCamp(); }, e => { Party.leave(); joining = false; partyMsg = e.message; if (screen === 'camp') drawCamp(); });
}
function leaveParty() { Party.leave(); session.stop(); joining = false; partyMsg = ''; }
addEventListener('pagehide', () => Party.leave());
/* what a friend just did */
function remoteNews(e) {
  const at = e.pos || (G.peers.find(q => q.seat === e.seat) || G.p).pos, near = Math.hypot(at[0] - G.p.pos[0], at[2] - G.p.pos[2]) < 22;
  if (e.k === 'won') { toast('The crown is home!'); sound(e); winT = 1.6; return; }
  if (e.k === 'died') { toast(who(e.seat) + ' fell! Carry that backpack to a campfire'); sound(e); }
  else if (e.k === 'revive' && e.owner === G.seat) toast('You are back!');
  else if (e.k === 'bank') { toast(who(e.seat) + ' banked $' + e.v); sound(e); if (screen !== 'camp') { save.bank += e.v; store.set('dwm_save', save); } }
  else if (e.k === 'campfire') { toast(who(e.seat) + ' lit a campfire'); sound(e); }
  else if (e.k === 'snip') { toast(who(e.seat) + ' cut the rope!'); sound(e); }
  else if (e.k === 'pack') toast(who(e.seat) + ' picked up ' + (e.owner === G.seat ? 'your' : 'a') + ' backpack');
  else if (near && ['take', 'drop', 'chip', 'shatter', 'shroom', 'pillow', 'piton', 'pebble'].includes(e.k)) { sound(e); if (e.pos) puff(e.pos, 7, 2, 2, 'spark', 0.5); }
}

/* ===================== sound, all made here ===================== */
let AC = null;
function wake() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume(); } catch (e) { /* no sound */ } }
function beep(f, dur, type, vol, to, delay) {
  if (!AC || muted) return; const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.001, Math.max(0, t - 0.001)); g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, cut, delay) {
  if (!AC || muted) return; const n = Math.ceil(AC.sampleRate * dur), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (1 - i / n);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(AC.currentTime + (delay || 0));
}
const jingle = v => { for (let i = 0; i < 3; i++) beep(3000 + Math.random() * 2200, 0.05, 'triangle', v, null, i * 0.022); };
const tune = (notes, gap, type, vol) => notes.forEach((n, i) => { if (n) beep(n, gap * 1.6, type, vol, null, i * gap); });
function sound(e) {
  switch (e.k) {
    case 'step': noise(0.07, 0.1 + Math.min(0.35, e.loud * 0.5), e.run ? 900 : 650); beep(e.run ? 110 : 90, 0.07, 'sine', 0.05 + e.loud * 0.12, 50); if (e.run) jingle(0.018); break;
    case 'jump': beep(230, 0.18, 'sine', 0.13, 640); noise(0.07, 0.1, 1500); jingle(0.02); break;
    case 'walljump': beep(300, 0.16, 'square', 0.06, 900); noise(0.1, 0.3, 2000); jingle(0.02); break;
    case 'roll': noise(0.45, 0.22, 700); beep(320, 0.35, 'sawtooth', 0.03, 90); break;
    case 'scramble': noise(0.14, 0.2, 1400); beep(170, 0.18, 'triangle', 0.08, 300); break;
    case 'land': beep(110, 0.16, 'sine', 0.12 + e.loud * 0.3, 40); noise(0.1, 0.1 + e.loud * 0.3, 900); jingle(0.02); break;
    case 'save': noise(0.3, 0.25, 900); tune([520, 780], 0.07, 'triangle', 0.09); break;
    case 'slam': beep(90, 0.45, 'sine', 0.5, 30); noise(0.3, 0.6, 600); jingle(0.05); break;
    case 'vine': beep(180, 0.25, 'triangle', 0.1, 360); noise(0.12, 0.18, 3000); break;
    case 'hook': noise(0.22, 0.2, 5000); beep(300, 0.25, 'sawtooth', 0.04, 1200); beep(900, 0.1, 'square', 0.05, 260); break;
    case 'miss': case 'no': beep(150, 0.09, 'square', 0.035); break;
    case 'take': if (e.id === 'crown') tune([523, 659, 784, 1046, 1318], 0.09, 'square', 0.07); else tune([988, 1319, 1760], 0.06, 'square', 0.04); break;
    case 'drop': case 'saddle': noise(0.1, 0.25, 800); beep(160, 0.12, 'triangle', 0.1, 80); break;
    case 'full': tune([300, 240], 0.1, 'square', 0.05); break;
    case 'bank': tune([988, 1319, 1568, 1976, 2637], 0.07, 'square', 0.05); break;
    case 'campfire': noise(0.7, 0.14, 2500); tune([392, 494, 587], 0.1, 'triangle', 0.08); break;
    case 'bleat': { const v = e.startled ? 0.09 : 0.045; for (let i = 0; i < 5; i++) beep(520 - i * 14 + (i % 2) * 60, 0.09, 'sawtooth', v, 430, i * 0.065); break; }
    case 'hop': beep(250, 0.3, 'sine', 0.07, 700); break;
    case 'clop': noise(0.05, 0.2, 2000); noise(0.05, 0.16, 2000, 0.08); break;
    case 'catch': beep(140, 0.3, 'triangle', 0.2, 70); noise(0.12, 0.2, 1200); break;
    case 'bounce': beep(160, 0.4, 'sine', 0.2, 900); break;
    case 'poof': noise(0.3, 0.2, 1800); break;
    case 'boots': tune([220, 330, 440, 660], 0.05, 'square', 0.05); break;
    case 'snack': noise(0.06, 0.35, 3000); noise(0.06, 0.3, 2500, 0.11); tune([660, 880], 0.08, 'triangle', 0.07); break;
    case 'claws': beep(2400, 0.2, 'sawtooth', 0.04, 900); break;
    case 'balloon': beep(300, 0.6, 'sine', 0.1, 900); break;
    case 'shroom': case 'pillow': noise(0.2, 0.2, 1500); beep(200, 0.2, 'sine', 0.12, 420); break;
    case 'chip': noise(0.07, 0.4, 4500); beep(1700, 0.1, 'triangle', 0.09, 900); break;
    case 'shatter': for (let i = 0; i < 7; i++) beep(1200 + Math.random() * 2400, 0.18, 'square', 0.03, 300, i * 0.02); noise(0.25, 0.3, 6000); break;
    case 'piton': for (let i = 0; i < 3; i++) { noise(0.05, 0.4, 3000, i * 0.11); beep(500 + i * 90, 0.08, 'square', 0.06, 200, i * 0.11); } break;
    case 'swing': noise(0.16, 0.14, 1000); break;
    case 'glide': noise(0.5, 0.14, 1200); break;
    case 'rocket': noise(0.7, 0.4, 1800); beep(120, 0.6, 'sawtooth', 0.07, 800); break;
    case 'horn': for (const f of [233, 311, 370]) beep(f, 0.55, 'sawtooth', 0.11); noise(0.4, 0.15, 5000); break;
    case 'snip': noise(0.05, 0.4, 6000); beep(2200, 0.08, 'square', 0.05, 800); break;
    case 'pack': case 'packdrop': noise(0.12, 0.25, 900); beep(220, 0.12, 'triangle', 0.09, 120); break;
    case 'died': tune([440, 370, 294, 220], 0.14, 'triangle', 0.1); break;
    case 'revive': case 'revived': tune([392, 523, 659, 1046], 0.08, 'triangle', 0.1); break;
    case 'pebble': beep(700, 0.1, 'sine', 0.06, 300); break;
    case 'bonk': beep(190, 0.16, 'square', 0.12, 90); noise(0.06, 0.3, 2500); break;
    case 'respawn': tune([392, 330, 262], 0.12, 'triangle', 0.09); break;
    case 'won': tune([523, 659, 784, 1046, 784, 1046, 1318], 0.13, 'square', 0.07); break;
  }
}
let beat = 0, beatT = 0, windT = 0, birdT = 2;
function music(dt) {
  if (!AC || muted || screen === 'pause') return;
  beatT -= dt; windT -= dt; birdT -= dt;
  const hi = clamp(G.p.pos[1] / 21, 0, 1);
  if (beatT <= 0) { beatT += 0.2; if (beatT < 0) beatT = 0.2; const i = beat++ % 32, bass = [110, 147, 131, 165][(i >> 3) % 4];
    if (i % 4 === 0) beep(bass, 0.3, 'sine', 0.09); if (i % 4 === 2) noise(0.05, 0.07, 7000); if (i % 8 === 6) { beep(180, 0.09, 'sine', 0.08, 90); }
    const tuneN = [440, 0, 523, 587, 0, 659, 587, 0, 523, 0, 440, 392, 0, 440, 0, 0][i % 16]; if (tuneN && screen !== 'camp') beep(tuneN * (hi > 0.7 ? 1.5 : 1), 0.14, 'triangle', 0.028); }
  if (windT <= 0) { windT = 1.4; if (hi > 0.35) noise(1.6, 0.03 + hi * 0.06, 500); }
  if (birdT <= 0) { birdT = 2 + Math.random() * 5; const f = 2100 + Math.random() * 1100; tune([f, f * 1.22, 0, f * 1.08], 0.07, 'sine', 0.02); }
  if (G.tools.some(t => t.id === 'rocket' && t.on > 0) && Math.random() < dt * 8) noise(0.1, 0.06, 1500);
}

/* ===================== the world ===================== */
let worldMesh = [], softMesh = [], built = false;
/* cut the mountain into slices from south to north, so only what is near casts shadows and the far end is skipped */
const SLICE = 18;
function slices(mesher) {
  const v = mesher.v, bins = new Map();
  for (let i = 0; i < v.length; i += 30) { const k = Math.floor((v[i + 2] + v[i + 12] + v[i + 22]) / 3 / SLICE); let b = bins.get(k); if (!b) bins.set(k, b = []); for (let j = 0; j < 30; j++) b.push(v[i + j]); }
  return [...bins].map(([k, data]) => ({ z: (k + 0.5) * SLICE, mesh: makeMesh({ v: data }) }));
}
const drawNear = (list, z, reach) => { for (const s of list) if (Math.abs(s.z - z) < reach + SLICE / 2) drawMesh(s.mesh); };
/* the mountain is the same every run, so it is only built once */
function buildWorld(L) { if (built) return; const w = mountainMesh(L); worldMesh = slices(w.solid); softMesh = slices(w.soft); built = true; }
buildWorld(G.L);
const ropeMesh = makeMesh(new Mesher(), true), emptyVao = gl.createVertexArray();
const MOOD = { sun: norm([-0.42, 0.74, 0.5]), sunCol: [1.38, 1.12, 0.74], sky: [0.32, 0.54, 0.72], ground: [0.2, 0.2, 0.16], fogCol: [0.035, 0.27, 0.38], fog: 0.015 };
const ID = M4.ident();
let curProg = null, VP = ID, EYE = [0, 0, 0];
const look = { stretch: 1, squashV: 0, spin: 0, rollFor: 0, shake: 0, flash: 0, fov: 0, camY: null, dist: 5.4, run: 0, punch: 0 };
const fx = [];
function puff(pos, n, speed, up, kind, life) { for (let i = 0; i < n && fx.length < 160; i++) { const a = Math.random() * 6.283, v = speed * (0.4 + Math.random()); fx.push({ kind: kind || 'dust', p: [pos[0] + Math.cos(a) * 0.2, pos[1] + 0.08, pos[2] + Math.sin(a) * 0.2], v: [Math.cos(a) * v, up * (0.4 + Math.random()), Math.sin(a) * v], life: life || 0.45, t: 0 }); } }
function react(e) {
  const p = G.p;
  if (e.k === 'land') { look.stretch = 1 - clamp(e.v / 70, 0.06, 0.3); puff(p.pos, 6 + Math.min(10, e.v / 2), 2.2, 1); }
  if (e.k === 'slam') { look.stretch = 0.55; look.shake = 1; look.flash = 0.5; puff(p.pos, 18, 4, 2); }
  if (e.k === 'jump' || e.k === 'walljump' || e.k === 'bounce') { look.stretch = 1.22; puff(p.pos, 5, 1.5, 0.6); }
  if (e.k === 'roll' || e.k === 'save') { look.spin = 0; puff(p.pos, 6, 2, 1); }
  if (e.k === 'step' && e.run) puff(p.pos, 2, 0.8, 0.8);
  if (e.k === 'take') puff(p.pos, 14, 2, 4, 'spark', 0.6);
  if (e.k === 'chip' || e.k === 'shatter') { puff(e.pos, e.k === 'shatter' ? 24 : 8, 3, 3.5, 'spark', 0.55); look.shake = Math.max(look.shake, 0.35); }
  if (e.k === 'rocket' || e.k === 'horn') { puff(p.pos, 16, 3.5, 1); look.shake = Math.max(look.shake, 0.5); }
  if (e.k === 'piton') { puff(e.pos, 8, 2, 1); look.shake = 0.3; }
  if (e.k === 'campfire' || e.k === 'bank') puff(p.pos, 18, 1.6, 4, 'spark', 0.8);
  if (e.k === 'respawn') { look.flash = 1; yaw = 0; look.camY = null; }
  if (e.k === 'take' || e.k === 'full' || e.k === 'saddle' || e.k === 'bank' || e.k === 'campfire' || e.k === 'respawn' || e.k === 'save') toast(e.k === 'take' ? LOOT[e.id][0] + '  $' + LOOT[e.id][1] + '  ·  weighs ' + LOOT[e.id][2] : e.k === 'full' ? 'Your bag is full' : e.k === 'saddle' ? 'Into the goat’s saddlebag' : e.k === 'bank' ? 'Banked $' + e.v + ' at camp!' : e.k === 'campfire' ? 'Campfire lit: you come back here' : e.k === 'save' ? 'Perfect roll! No damage' : e.why === 'fall' ? 'Splat. Back to your campfire' : 'Lost! Back to your campfire');
  if (e.k === 'bank') { save.bank += e.v; store.set('dwm_save', save); }
  if (e.k === 'snip') toast('You cut yourself loose. Campfires tie you back on');
  if (e.k === 'died') { look.flash = 0.8; toast('You are a ghost now'); }
  if (e.k === 'revived') { puff(p.pos, 24, 2, 4, 'spark', 0.9); look.camY = null; toast('You are back!'); }
  if (e.k === 'pack') toast('You have their backpack. Get it to a campfire');
  if (e.k === 'revive') { puff(e.pos, 24, 2, 4, 'spark', 0.9); toast('Your friend is back on the rope!'); }
  if (e.k === 'bonk') look.shake = 0.6;
  if (e.k === 'won') { save.crowns++; if (!save.best || G.t < save.best) save.best = Math.round(G.t); store.set('dwm_save', save); winT = 1.6; }
}
let toastText = '', toastT = 0, winT = 0;
function toast(t) { toastText = t; toastT = 2.6; }

/* what the monkey is doing right now */
function poseKind() {
  const p = G.p, hs = Math.hypot(p.vel[0], p.vel[2]);
  if (p.ghost) return { a: 'glide', k: 0 };
  if (p.mantle) return { a: 'mantle', k: p.mantle.t };
  if (p.vine) return { a: 'swing', k: clamp((p.vel[0] * -Math.sin(p.face) + p.vel[2] * -Math.cos(p.face)) / 14, -0.6, 0.6) };
  if (p.hook) return { a: 'hang', k: 0 };
  if (p.roll > 0) return { a: 'roll', k: 0 };
  if (p.climbing) return { a: 'climb', k: 0 };
  if (p.hung) return { a: 'hang', k: 0 };
  if (p.braced) return { a: 'brace', k: 0 };
  if (p.glide) return { a: 'glide', k: 0 };
  if (!p.grounded && p.airT > 0.12) return { a: p.vel[1] > -5 ? 'jump' : 'fall', k: 0 };
  return { a: hs > 8 ? 'sprint' : hs > 0.6 ? 'walk' : 'idle', k: 0 };
}
const poseOf = (q, stride, spin) => monkeyPose(q.a, q.a === 'walk' ? stride * 1.6 : q.a === 'sprint' ? stride * 2 : q.a === 'roll' ? spin : q.a === 'climb' ? clock * 11 : clock, q.k);
const poseNow = () => poseOf(poseKind(), G.p.stride, look.spin);
/* the see-through ones, drawn after everything else */
let ghosts = [];
/* a friend's backpack, on someone's back */
const onBack = (out, chest) => out.push([PROPS.pack, M4.chain(chest, M4.trans(0, 0.34, 0.62), M4.scale(1.15, 1.15, 1.15))]);
function friends(out) {
  for (const q of G.peers) {
    if (q.away || !q.heard) continue;
    const list = q.ghost ? ghosts : out, y = q.pos[1] + (q.ghost ? Math.sin(clock * 2 + q.seat) * 0.12 : 0);
    const chest = drawMonkey(list, q.pos[0], y, q.pos[2], q.face, poseOf(q, q.stride, clock * 13), 1, q.seat);
    if (q.bag.length && !q.ghost) { const s = 0.75 + Math.min(1, q.bag.length / 8) * 0.6; out.push([PROPS.pack, M4.chain(chest, M4.trans(0, 0.3, 0.26 + s * 0.08), M4.scale(s, s, s))]); }
    if (G.packs.some(k => k.by === q.seat)) onBack(out, chest);
  }
  for (const k of G.packs) {
    if (k.by !== null) continue;
    out.push([PROPS.pack, M4.chain(M4.trans(k.pos[0], k.pos[1] + 0.35 + Math.sin(clock * 2.4) * 0.07, k.pos[2]), M4.ry(clock), M4.scale(1.5, 1.5, 1.5))]);
    for (let i = 0; i < 3; i++) out.push([PROPS.fly, M4.chain(M4.trans(k.pos[0] + Math.cos(clock * 2 + i * 2.1) * 0.6, k.pos[1] + 0.5 + i * 0.4, k.pos[2] + Math.sin(clock * 2 + i * 2.1) * 0.6), M4.scale(1.6, 1.6, 1.6))]);
  }
  for (const q of G.pebbles) out.push([PROPS.dust, M4.chain(M4.trans(q.pos[0], q.pos[1], q.pos[2]), M4.scale(0.9, 0.9, 0.9))]);
}
function actors() {
  const out = [], p = G.p, L = G.L;
  ghosts = []; friends(out);
  if (view === 3 || screen === 'camp') {
    const P = poseNow(), facing = screen === 'camp' ? 0.34 + Math.PI : p.vine ? Math.atan2(-p.vel[0] || 0, -p.vel[2] || -1) : p.face;
    const chest = drawMonkey(p.ghost ? ghosts : out, p.pos[0], p.pos[1], p.pos[2], facing, P, look.stretch, G.seat);
    if (p.carry !== null) onBack(out, chest);
    /* the bag swells with what you stuff in it */
    if (p.bag.length) { const s = 0.75 + Math.min(1, p.bag.length / 8) * 0.6, pack = M4.chain(chest, M4.trans(0, 0.3, 0.26 + s * 0.08), M4.scale(s, s, s)); out.push([PROPS.pack, pack]); p.bag.slice(-5).forEach((id, i) => out.push([LOOTMESH[id], M4.chain(pack, M4.trans(((i % 3) - 1) * 0.15, 0.17 + Math.floor(i / 3) * 0.16, 0.03), M4.rz((i % 2 - 0.5) * 0.7), M4.scale(0.55, 0.55, 0.55))])); }
    const on = id => G.tools.some(t => t.id === id && t.on > 0);
    if (on('boots')) for (const s of [-1, 1]) out.push([PROPS.boot, M4.chain(M4.trans(p.pos[0] + Math.cos(facing) * s * 0.2, p.pos[1] + 0.2, p.pos[2] - Math.sin(facing) * s * 0.2), M4.ry(facing))]);
    if (p.glide) out.push([PROPS.leaf, M4.chain(M4.trans(p.pos[0], p.pos[1] + 2.0, p.pos[2]), M4.ry(facing), M4.rz(Math.sin(clock * 2.4) * 0.07))]);
    if (on('rocket')) out.push([PROPS.umbrella, M4.chain(M4.trans(p.pos[0], p.pos[1] + 2.0, p.pos[2]), M4.ry(clock * 9))]);
  }
  if (G.tools.some(t => t.id === 'balloon' && t.on > 0)) out.push([PROPS.balloon, M4.chain(M4.trans(p.pos[0] + Math.sin(p.face) * 0.35, p.pos[1] + 1.1 + Math.sin(clock * 3) * 0.05, p.pos[2] + Math.cos(p.face) * 0.35))]);
  if (G.solo) drawGoat(out, G.goat, clock, Math.hypot(G.goat.vel[0], G.goat.vel[2]));
  for (const l of L.loot) { if (l.state !== 'here') continue; const s = l.id === 'crown' ? 1.6 : 1.15; out.push([LOOTMESH[l.id], M4.chain(M4.trans(l.pos[0], l.pos[1] + 0.25 + Math.sin(clock * 2.5 + l.pos[0]) * 0.08, l.pos[2]), M4.ry(clock * 1.3), M4.scale(s, s, s))]); if ((Math.floor(clock * 5 + l.pos[0]) % 7) === 0) out.push([PROPS.spark, M4.chain(M4.trans(l.pos[0] + Math.sin(clock * 7) * 0.4, l.pos[1] + 0.8, l.pos[2] + Math.cos(clock * 5) * 0.4), M4.ry(clock * 8), M4.scale(0.5, 0.5, 0.5))]); }
  for (const c of L.crystals) if (c.hp > 0) { const s = 0.7 + c.hp * 0.1; out.push([PROPS.crystal, M4.chain(M4.trans(c.pos[0], c.pos[1], c.pos[2]), M4.scale(s, s, s))]); }
  for (const f of L.fires) if (f.lit || f === L.fires[0]) out.push([PROPS.flame, M4.chain(M4.trans(f.pos[0], f.pos[1] + 0.1, f.pos[2]), M4.ry(clock * 4), M4.scale(1.2, 1.1 + Math.sin(clock * 13 + f.pos[0]) * 0.2, 1.2))]);
  for (const m of G.mushrooms) { const sq = 1 - m.squash * 0.45; out.push([PROPS.shroom, M4.chain(M4.trans(m.pos[0], m.pos[1], m.pos[2]), M4.scale(1 + m.squash * 0.3, sq, 1 + m.squash * 0.3))]); }
  for (const q of G.pillows) out.push([PROPS.pillow, M4.trans(q.pos[0], q.pos[1], q.pos[2])]);
  for (const b of L.boxes) if (b.kind === 'piton') out.push([PROPS.rung, M4.chain(M4.trans((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2), M4.scale(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]))]);
  for (let i = 0; i < 46; i++) { const cell = v => Math.floor(v / 9) * 9, x = cell(p.pos[0]) + ((i * 7.31) % 27) - 9 + Math.sin(clock * 0.5 + i) * 1.3, z = cell(p.pos[2]) + ((i * 11.77) % 27) - 9 + Math.cos(clock * 0.4 + i * 2) * 1.3, y = cell(p.pos[1]) + ((i * 3.9) % 9) + Math.sin(clock * 0.9 + i * 3) * 0.5, s = 0.45 + 0.55 * Math.max(0, Math.sin(clock * 2.2 + i * 1.7)); out.push([PROPS.fly, M4.chain(M4.trans(x, y, z), M4.scale(s, s, s))]); }
  for (const q of fx) { const s = Math.max(0.05, (1 - q.t / q.life) * (q.kind === 'spark' ? 1 : 1.3)); out.push([q.kind === 'spark' ? PROPS.spark : PROPS.dust, M4.chain(M4.trans(q.p[0], q.p[1], q.p[2]), M4.ry(q.t * 9), M4.scale(s, s, s))]); }
  return out;
}
/* vines and ropes are rebuilt every frame: they sway and stretch */
function ropes(handAt) {
  const M = new Mesher(), p = G.p;
  const rope = (a, b, sag, r, col, leaves) => { let lastP = a; const n = 16; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)]; rod2(M, lastP, q, r, r, col, leaves ? ART.bark : ART.cloth, 7); if (leaves) for (let k = 0; k < 3; k++) { const an = i * 2.1 + k * 2.1; leaf(M, q, [Math.cos(an), -0.35, Math.sin(an)], 0.26, 0.09, k ? LEAFG : LEAFL); } lastP = q; } };
  for (const v of G.L.vines) {
    const sway = Math.sin(clock * 1.3 + v.top[2]) * 0.25, mine = p.vine && p.vine.q === v;
    const end = mine ? handAt : [v.top[0], v.top[1] - v.len, v.top[2] + sway];
    rope(v.top, end, 0, 0.07, [0.34, 0.58, 0.2], true); if (!mine) crown(M, end[0], end[1], end[2], 0.42, 0.36, 40, rng(5));
  }
  /* you and the goat, or you and your friends */
  if (G.solo) {
    const g = G.goat, a = [p.pos[0] + Math.cos(p.face) * 0.25, p.pos[1] + (p.low ? 0.4 : 0.68), p.pos[2] - Math.sin(p.face) * 0.25], b = [g.pos[0], g.pos[1] + 0.68, g.pos[2]], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < 14) rope(a, b, Math.min(0.42, Math.max(0, MOVE.rope - d) * 0.07), 0.026, [0.5, 0.16, 0.12]);
  } else {
    const line = [{ seat: G.seat, pos: p.pos, ghost: p.ghost, cut: p.cut, reel: G.reel }, ...G.peers.filter(q => q.heard && !q.away)].filter(q => !q.ghost && !q.cut).sort((a, b) => a.seat - b.seat);
    for (let i = 1; i < line.length; i++) {
      const u = line[i - 1], v = line[i], a = [u.pos[0], u.pos[1] + 0.68, u.pos[2]], b = [v.pos[0], v.pos[1] + 0.68, v.pos[2]], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (d < 24) rope(a, b, clamp((Math.min(u.reel, v.reel) - d) * 0.22, 0, 0.62), 0.038, [0.78, 0.52, 0.2]);
    }
  }
  if (p.hook) { rope(handAt, p.hook.p, 0, 0.04, [0.85, 0.62, 0.3]); orb(M, p.hook.p[0], p.hook.p[1], p.hook.p[2], 0.14, 0.14, 0.14, GOLD, ART.gold, 8); }
  updateMesh(ropeMesh, M);
}
/* your own fists in first person */
function hands(camM) {
  if (G.p.ghost) return [];
  const K = KITS[G.seat], p = G.p, out = [], hs = Math.hypot(p.vel[0], p.vel[2]), run = clamp(hs / MOVE.sprint, 0, 1), asp = canvas.width / canvas.height, spread = clamp(asp / 1.6, 0.6, 1.15);
  for (const s of [-1, 1]) {
    const ph = p.stride * (hs > 8 ? 1.9 : 1.5) + (s > 0 && hs <= 8 ? Math.PI : s > 0 ? -0.35 : 0);
    let x = s * 0.5 * spread, y = -0.5 + Math.max(0, Math.cos(ph)) * 0.13 * run + Math.sin(clock * 2 + s) * 0.006, z = -0.7 - Math.sin(ph) * 0.24 * run, rx = 1.25 + Math.sin(ph) * 0.3 * run, rz = -s * 0.12;
    if (p.vine) { x = s * 0.14; y = -0.05; z = -0.7; rx = 2.35; } else if (p.climbing || p.mantle) { const k = p.mantle ? 1 - p.mantle.t : 0.5 + 0.5 * Math.sin(clock * 11 + (s > 0 ? Math.PI : 0)); x = s * 0.4 * spread; y = -0.55 + k * 0.42; z = -0.75; rx = 1.7 + k * 0.5; }
    else if (p.glide) { x = s * 0.55 * spread; y = 0.04; z = -0.8; rx = 2.3; } else if (!p.grounded) { x = s * 0.62 * spread; y = -0.36; rx = 1.5; rz = -s * 0.4; }
    if (p.hook && s < 0) { x = -0.3 * spread; y = -0.3; z = -0.72; rx = 1.75; }
    if (p.roll > 0) y -= 0.25;
    const sh = M4.chain(camM, M4.trans(x, y + 0.26, z + 0.55), M4.rz(rz), M4.rx(rx), M4.scale(0.72, 0.72, 0.72));
    out.push([K.upper, sh]); const fore = M4.chain(sh, M4.trans(0, -0.34, 0), M4.rx(0.14)); out.push([K.fore, fore]);
    if (G.tools.some(t => t.id === 'claws' && t.on > 0)) out.push([PROPS.claw, fore]);
  }
  return out;
}

function drawMesh(mesh, model) { if (!mesh.count) return; gl.uniformMatrix4fv(curProg.u('uModel'), false, model || ID); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); }
const drawList = list => { for (const [mesh, m] of list) drawMesh(mesh, m); };
function render(dt) {
  resize();
  const p = G.p, k = r => 1 - Math.exp(-r * dt), hs = Math.hypot(p.vel[0], p.vel[2]), speed = Math.hypot(p.vel[0], p.vel[1], p.vel[2]);
  look.stretch = lerp(look.stretch, p.grounded || p.vine ? 1 : clamp(1 + Math.abs(p.vel[1]) * 0.006, 1, 1.12), k(9));
  if (p.roll > 0) look.spin += dt * Math.max(9, hs * 1.15); else look.spin = 0;
  look.shake *= Math.exp(-7 * dt); look.flash = Math.max(0, look.flash - dt * 2.5);
  look.run = lerp(look.run, clamp((hs - MOVE.walk) / (MOVE.sprint - MOVE.walk), 0, 1), k(5));
  look.fov = lerp(look.fov, look.run * 9 + clamp((speed - 13) / 14, 0, 1) * 16 + (p.roll > 0 ? 6 : 0), k(6));
  if (look.camY === null) look.camY = p.pos[1]; look.camY = lerp(look.camY, p.pos[1], k(p.grounded ? 14 : 8));
  let eye, cyaw = yaw, cpitch = pitch, croll = 0, hfov = (view === 1 ? 86 : 76) + look.fov;
  if (screen === 'camp') {      /* stand the monkey in whatever room the menu leaves */
    cyaw = 0.34; cpitch = -0.14; hfov = 70;
    const off = clamp((menu.offsetWidth || 0) / innerWidth, 0, 0.8) * Math.tan(hfov * Math.PI / 360) * 3.5;
    eye = [p.pos[0] + Math.sin(cyaw) * 3.5 + Math.cos(cyaw) * off, p.pos[1] + 1.25, p.pos[2] + Math.cos(cyaw) * 3.5 - Math.sin(cyaw) * off];
  }
  else if (view === 3) {
    const d = lookDir(yaw, pitch), head = [p.pos[0], look.camY + 1.25 - look.run * 0.28, p.pos[2]];
    let far = 3.7 + look.run * 0.9; const hit = !p.ghost && raycast(G.L, head, [-d[0], -d[1], -d[2]], far); if (hit) far = Math.max(0.9, hit.t - 0.3);
    look.dist = far < look.dist ? far : lerp(look.dist, far, k(5));
    eye = [head[0] - d[0] * look.dist, head[1] - d[1] * look.dist, head[2] - d[2] * look.dist];
    const ramp = Core.rampAt(G.L, eye[0], eye[2]); if (ramp) eye[1] = Math.max(eye[1], Core.rampY(ramp, eye[2]) + 0.4);
  } else {
    const low = p.low ? 0.55 : 1.22, bob = p.grounded && hs > 0.6 && p.roll <= 0 ? Math.abs(Math.sin(p.stride * (hs > 8 ? 1.9 : 1.5))) * (0.05 + look.run * 0.08) : 0;
    look.eyeH = lerp(look.eyeH || 1.22, low - look.run * 0.2, k(14));
    eye = [p.pos[0], p.pos[1] + look.eyeH + bob, p.pos[2]];
    if (p.roll > 0) cpitch -= Math.sin((1 - p.roll / MOVE.rollT) * Math.PI) * 0.45;
    croll = clamp(-(p.vel[0] * Math.cos(yaw) - p.vel[2] * Math.sin(yaw)) * 0.004, -0.04, 0.04);
  }
  cpitch += Math.sin(clock * 73) * look.shake * 0.045; cyaw += Math.sin(clock * 59) * look.shake * 0.03;
  const camM = M4.chain(M4.trans(eye[0], eye[1], eye[2]), M4.ry(cyaw), M4.rx(cpitch), M4.rz(croll)), vm = M4.invert(camM), asp = canvas.width / canvas.height;
  const vfov = clamp(2 * Math.atan(Math.tan(hfov * Math.PI / 360) / Math.max(asp, 1.2)), 0.6, 1.75);
  VP = M4.mul(M4.persp(vfov, asp, 0.08, 600), vm); EYE = eye;
  const list = actors(), hl = view === 1 && screen !== 'camp' ? hands(camM) : null;
  /* where the ropes start in your hands */
  let hand = [p.pos[0], p.pos[1] + (p.vine ? 1.55 : 0.9), p.pos[2]];
  if (hl) { const at = (x, y, z) => [0, 1, 2].map(i => camM[12 + i] + camM[i] * x + camM[4 + i] * y + camM[8 + i] * z); hand = p.vine ? at(0, 0.02, -0.75) : at(-0.3, -0.3, -0.72); }
  ropes(hand);
  /* shadows: the ground, rocks and characters cast them; greenery only receives */
  const R = 22, f = MOOD.sun, rt = norm(cross([0, 1, 0], f)), up = cross(f, rt), texel = 2 * R / SHADOW, c3 = a => p.pos[0] * a[0] + p.pos[1] * a[1] + p.pos[2] * a[2];
  const sx = Math.round(c3(rt) / texel) * texel, sy = Math.round(c3(up) / texel) * texel;
  const shadowVP = M4.mul(M4.ortho(R, 1, 150), new Float32Array([rt[0], up[0], f[0], 0, rt[1], up[1], f[1], 0, rt[2], up[2], f[2], 0, -sx, -sy, -c3(f) - 70, 1]));
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB); gl.viewport(0, 0, SHADOW, SHADOW);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
  curProg = depthProg; gl.useProgram(depthProg.p); gl.uniformMatrix4fv(depthProg.u('uVP'), false, shadowVP);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); drawNear(worldMesh, p.pos[2], R + 4); drawList(list); gl.disable(gl.POLYGON_OFFSET_FILL);
  /* the scene */
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms); gl.viewport(0, 0, RT.w, RT.h);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  curProg = artProg; gl.useProgram(artProg.p);
  const U = n => artProg.u(n);
  gl.uniformMatrix4fv(U('uVP'), false, VP); gl.uniformMatrix4fv(U('uShadow'), false, shadowVP);
  gl.uniform3fv(U('uEye'), eye); gl.uniform3fv(U('uSun'), MOOD.sun); gl.uniform3fv(U('uSunCol'), MOOD.sunCol); gl.uniform3fv(U('uSky'), MOOD.sky); gl.uniform3fv(U('uGround'), MOOD.ground); gl.uniform3fv(U('uFogCol'), MOOD.fogCol);
  gl.uniform1f(U('uFog'), MOOD.fog); gl.uniform1f(U('uTime'), clock); gl.uniform1f(U('uObj'), 0); gl.uniform1f(U('uFloor'), Math.min(0, p.pos[1] - 6));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(U('uMap'), 0); gl.uniform1i(U('uArt'), 5);
  const lp = new Float32Array(32), lc = new Float32Array(24);
  G.L.fires.filter(q => q.lit || q === G.L.fires[0]).slice(0, 8).forEach((q, i) => { const fl = 1 + Math.sin(clock * 11 + i * 2) * 0.08; lp.set([q.pos[0], q.pos[1] + 0.9, q.pos[2], 7.5], i * 4); lc.set([1.5 * fl, 0.7 * fl, 0.2], i * 3); });
  gl.uniform4fv(U('uLightP[0]'), lp); gl.uniform3fv(U('uLightC[0]'), lc);
  drawNear(worldMesh, eye[2], 150); drawNear(softMesh, eye[2], 95); drawMesh(ropeMesh);
  gl.uniform1f(U('uObj'), 1); drawList(list); gl.uniform1f(U('uObj'), 0);
  gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
  curProg = jungleSky; gl.useProgram(jungleSky.p);
  gl.uniformMatrix4fv(jungleSky.u('uInv'), false, M4.invert(VP)); gl.uniform3fv(jungleSky.u('uEye'), eye); gl.uniform3fv(jungleSky.u('uSun'), MOOD.sun); gl.uniform3fv(jungleSky.u('uSunCol'), MOOD.sunCol); gl.uniform3fv(jungleSky.u('uFogCol'), MOOD.fogCol); gl.uniform1f(jungleSky.u('uTime'), clock); gl.uniform1i(jungleSky.u('uNoise'), 3);
  gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); gl.depthMask(true);
  if (ghosts.length) {      /* see-through: blended over the finished scene, leaving the ink channel alone */
    curProg = artProg; gl.useProgram(artProg.p); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.42); gl.blendFuncSeparate(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    gl.uniform1f(U('uObj'), 1); drawList(ghosts); gl.uniform1f(U('uObj'), 0); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  if (hl) { curProg = artProg; gl.useProgram(artProg.p); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U('uVP'), false, M4.mul(M4.persp(1.1, asp, 0.02, 20), vm)); gl.uniform1f(U('uObj'), 1); drawList(hl); gl.uniform1f(U('uObj'), 0); }
  /* bloom and the final picture */
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.scene.fb); gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, RT.w, RT.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(emptyVao); gl.useProgram(blurProg.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(blurProg.u('uTex'), 0);
  const pass = (src, dst, x, y, th) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform2f(blurProg.u('uStep'), x / dst.w, y / dst.h); gl.uniform1f(blurProg.u('uThresh'), th); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const [b0, b1, b2, b3] = RT.b;
  pass(RT.scene, b0, 1, 0, hdr ? 1.1 : 0.86); pass(b0, b1, 0, 1.3, 0); pass(b1, b0, 1.3, 0, 0); pass(b0, b2, 1.4, 0, 0); pass(b2, b3, 0, 1.6, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(gradeProg.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, RT.scene.tex); gl.uniform1i(gradeProg.u('uTex'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b1.tex); gl.uniform1i(gradeProg.u('uBloom'), 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b3.tex); gl.uniform1i(gradeProg.u('uBloom2'), 2); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(gradeProg.u('uSpeed'), screen === 'play' ? clamp((speed - 11) / 10, 0, 1) : 0); gl.uniform1f(gradeProg.u('uTime'), clock); gl.uniform1f(gradeProg.u('uLdr'), hdr ? 0 : 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
}

/* ===================== words on screen ===================== */
function ink(text, x, y, size, col, align) { H.font = '900 ' + size + 'px "Arial Black","Trebuchet MS",sans-serif'; H.textAlign = align || 'center'; H.textBaseline = 'middle'; H.lineJoin = 'round'; H.lineWidth = Math.max(3, size * 0.24); H.strokeStyle = '#14101f'; H.strokeText(text, x, y); H.fillStyle = col || '#fff7df'; H.fillText(text, x, y); }
function box(x, y, w, h, fill) { H.beginPath(); H.roundRect ? H.roundRect(x, y, w, h, Math.min(10, h / 2)) : H.rect(x, y, w, h); H.fillStyle = fill; H.fill(); H.lineWidth = 3; H.strokeStyle = '#14101f'; H.stroke(); }
function project(x, y, z) { const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < 0.4) return null; return [0.5 + 0.5 * (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, 0.5 - 0.5 * (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; }
const clockText = s => Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2);
function overlay(dt) {
  const w = hud.clientWidth, h = hud.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
  if (hud.width !== Math.round(w * d) || hud.height !== Math.round(h * d)) { hud.width = Math.round(w * d); hud.height = Math.round(h * d); }
  H.setTransform(d, 0, 0, d, 0, 0); H.clearRect(0, 0, w, h);
  if (look.flash > 0) { H.fillStyle = 'rgba(255,245,220,' + look.flash * 0.55 + ')'; H.fillRect(0, 0, w, h); }
  if (screen === 'camp') return;
  const p = G.p, small = w < 700 || h < 430;
  for (const f of G.peers) { if (f.away || !f.heard) continue; const q = project(f.pos[0], f.pos[1] + 2, f.pos[2]); if (!q || q[2] > 45) continue; const sx = q[0] * w, sy = q[1] * h; if (sx > 0 && sx < w && sy > 40 && sy < h) ink(Net.SEATS[f.seat] + (f.ghost ? ' (ghost)' : ''), sx, sy, clamp(130 / q[2] + 7, 10, small ? 13 : 17), SEATCOL[f.seat]); }
  for (const [x, y, z, text] of p.ghost ? [] : G.L.signs) { const q = project(x, y, z); if (!q || q[2] > 17) continue; const sx = q[0] * w, sy = q[1] * h; if (sy < 60 || sx < 0 || sx > w) continue; ink(text, sx, sy, clamp(150 / q[2] + 6, 10, small ? 13 : 18), '#ffe27a'); }
  /* health, money, time */
  box(14, 14, small ? 130 : 210, 18, 'rgba(20,16,31,0.55)'); if (p.hp > 0) box(14, 14, (small ? 130 : 210) * p.hp / 100, 18, p.hp > 40 ? '#57e06a' : '#ff5a4a');
  ink('$' + G.banked, 14, 52, small ? 17 : 24, '#ffd23f', 'left'); ink(clockText(G.won ? G.best : G.t), w / 2, 24, small ? 15 : 20);
  const have = p.bag.includes('crown') || p.saddle.includes('crown');
  ink(G.won ? 'You got the crown!' : have ? 'Take the crown back to camp!' : 'Climb to the crown', w / 2, small ? 44 : 52, small ? 12 : 16, '#bff6ff');
  /* what is on your back, and in the goat's bags */
  const wt = Core.weight(G);
  ink('BAG ' + p.bag.length + '/' + MOVE.bagMax + '  ·  weight ' + Math.round(wt * 10) / 10, w - 14, 22, small ? 11 : 15, wt > 6 ? '#ff9a5a' : '#fff7df', 'right');
  if (G.solo) ink('GOAT ' + p.saddle.length + '/' + MOVE.saddleMax, w - 14, 44, small ? 10 : 13, '#d8d0f0', 'right');
  else ink(p.ghost ? 'GHOST' : p.cut ? 'ROPE CUT' : 'ROPE ' + G.reel.toFixed(1) + ' m', w - 14, 44, small ? 10 : 13, p.cut ? '#ff9a5a' : '#d8d0f0', 'right');
  if (Party.on) { ink('PARTY ' + Party.code, 14, 76, small ? 10 : 13, '#d8d0f0', 'left'); [{ seat: G.seat, ghost: p.ghost, hp: p.hp }, ...G.peers].sort((a, b) => a.seat - b.seat).forEach((f, i) => ink(Net.SEATS[f.seat] + (f.seat === G.seat ? ' (you)' : '') + (f.away ? ' · away' : f.ghost ? ' · ghost' : ''), 14, 95 + i * (small ? 14 : 18), small ? 9 : 12, SEATCOL[f.seat], 'left')); }
  p.bag.forEach((id, i) => { const bx = w - 30 - i * (small ? 22 : 28); box(bx, 56, small ? 18 : 22, small ? 18 : 22, { banana: '#ffe14a', idol: '#f2a81d', gem: '#4fdcff', relic: '#8fc9a0', crown: '#ff5a8a' }[id]); });
  /* the two tools */
  G.tools.forEach((t, i) => {
    const def = TOOLS.find(q => q.id === t.id), tw = small ? 104 : 168, tx = touch ? w / 2 - tw - 6 + i * (tw + 12) : w / 2 - tw - 6 + i * (tw + 12), ty = h - (small ? 40 : 54), empty = t.left === 0;
    if (p.ghost) return;
    box(tx, ty, tw, small ? 30 : 40, t.on > 0 ? '#57c8ff' : empty ? '#4a4560' : 'rgba(40,30,70,0.82)');
    if (t.cool > 0.05) { H.fillStyle = 'rgba(0,0,0,0.45)'; H.fillRect(tx + 2, ty + 2, (tw - 4) * clamp(t.cool / def.cool, 0, 1), (small ? 26 : 36)); }
    ink((touch ? '' : (i + 1) + '  ') + def.name + (t.left >= 0 ? ' ×' + t.left : ''), tx + tw / 2, ty + (small ? 15 : 20), small ? 9 : 13, empty ? '#9a93b8' : '#fff7df');
  });
  const l = p.ghost ? null : Core.lootNear(G), k = p.ghost ? null : Core.packNear(G);
  if (k) ink((touch ? 'TAKE' : 'F') + ': pick up ' + Net.SEATS[k.owner] + '\u2019s backpack', w / 2, h * 0.68, small ? 12 : 17, SEATCOL[k.owner]);
  else if (l) ink((touch ? 'TAKE' : 'F') + ': take the ' + LOOT[l.id][0] + ' ($' + LOOT[l.id][1] + ', weighs ' + LOOT[l.id][2] + ')', w / 2, h * 0.68, small ? 12 : 17, '#ffd23f');
  else if (Core.goatNear(G) && p.bag.length && p.saddle.length < MOVE.saddleMax) ink((touch ? 'TAKE' : 'F') + ': put your top item on the goat', w / 2, h * 0.68, small ? 11 : 15, '#d8d0f0');
  if (p.hung) ink((G.solo ? 'Your goat has you!' : 'Your friends have you!') + ' Hold JUMP to climb', w / 2, h * 0.3, small ? 13 : 20, '#ffe27a');
  if (p.ghost) { ink('YOU ARE A GHOST', w / 2, h * 0.3, small ? 16 : 26, '#bff6ff'); ink(touch ? 'JUMP up · ROLL down · TOOL 1 throws a pebble' : 'Space up · C down · click to throw a pebble', w / 2, h * 0.3 + (small ? 20 : 30), small ? 10 : 15); ink('A friend can carry your backpack to a campfire to bring you back', w / 2, h * 0.3 + (small ? 36 : 54), small ? 10 : 14, '#ffe27a'); }
  else if (p.carry !== null) ink('Take ' + Net.SEATS[p.carry] + '\u2019s backpack to a campfire', w / 2, h * 0.75, small ? 11 : 15, SEATCOL[p.carry]);
  if (p.braced) ink('BRACED', w / 2, h * 0.58, small ? 12 : 18, '#8dffb0');
  if (p.cutT > 0) ink('Cutting the rope\u2026 ' + Math.round(p.cutT / 0.8 * 100) + '%', w / 2, h * 0.58, small ? 12 : 18, '#ff9a5a');
  if (toastT > 0) { toastT -= dt; H.globalAlpha = clamp(toastT, 0, 1); ink(toastText, w / 2, h * 0.22, small ? 13 : 20, '#8dffb0'); H.globalAlpha = 1; }
  if (view === 1) { const a = Core.weight && aimHook(G.L, [p.pos[0], p.pos[1] + CFG.eye, p.pos[2]], yaw, pitch, true); H.beginPath(); H.arc(w / 2, h / 2, a && a.ok ? 6 : 3, 0, 7); H.lineWidth = 2.5; H.strokeStyle = a && a.ok ? '#6ff0ff' : 'rgba(255,255,255,0.75)'; H.stroke(); }
  if (touch) {
    for (const b of buttons()) { H.beginPath(); H.arc(b.x, b.y, b.r, 0, 7); H.fillStyle = held(b.k) ? 'rgba(255,220,120,0.65)' : 'rgba(30,20,55,0.45)'; H.fill(); H.lineWidth = 3; H.strokeStyle = 'rgba(255,245,215,0.85)'; H.stroke(); ink(b.label, b.x, b.y, small ? 9 : 12); }
    H.beginPath(); H.arc(stick.bx, stick.by, 50, 0, 7); H.lineWidth = 3; H.strokeStyle = 'rgba(255,245,215,0.55)'; H.stroke(); H.beginPath(); H.arc(stick.bx + stick.x * 34, stick.by - stick.y * 34, 22, 0, 7); H.fillStyle = 'rgba(255,245,215,0.45)'; H.fill();
  } else if (!small) ink(!document.pointerLockElement ? 'Click to look around' : G.solo ? 'Shift sprint · C roll · E grapple · F take · G drop · 1 / 2 tools · V camera · Esc pause' : 'Shift sprint · C roll · hold B brace · R / T rope shorter / longer · hold X cut · F take · G drop · 1 / 2 tools · Esc pause', 14, h - 12, 11, 'rgba(255,247,223,0.9)', 'left');
}

/* ===================== camp and pause screens ===================== */
const KEYS_HELP = 'WASD move · mouse look · Shift knuckle-sprint · Space jump (again off a wall) · C roll · E or right click grapple · F take · G drop · 1 / 2 or click tools · V first or third person · With friends: hold B brace, R / T rope, hold X cut';
function campScreen() {
  screen = 'camp'; if (document.pointerLockElement) document.exitPointerLock();
  G = Core.createGame({ tools: picked }); look.camY = null; acc = 0;
  G.goat.pos = [-1.5, 0.01, 12.4]; G.goat.yaw = Math.PI + 0.8;
  drawCamp();
}
function drawCamp() {
  menu.className = 'camp';
  menu.innerHTML = '<h1>DON’T WAKE<br>THE MOUNTAIN</h1><p class="sub">Climb. Steal the crown. Bring it home.</p>'
    + '<p class="label">Pick two tools (' + picked.length + '/2)</p><div class="tools">'
    + TOOLS.map(t => '<button class="tool' + (picked.includes(t.id) ? ' on' : '') + '" data-tool="' + t.id + '"><b>' + t.name + '</b><span>' + t.note + '</span></button>').join('')
    + '</div>' + partyHTML() + '<div class="row"><button class="big" data-a="start"' + (picked.length === 2 && (!Party.on || Party.host) && !joining ? '' : ' disabled') + '>' + (!Party.on ? 'START CLIMBING' : Party.host ? 'START TOGETHER (' + Party.members().length + ')' : 'Waiting for the host\u2026') + '</button><button data-a="view">Camera: ' + (view === 3 ? 'third person' : 'first person') + '</button><button data-a="mute">Sound: ' + (muted ? 'off' : 'on') + '</button></div>'
    + '<p class="small">Banked $' + save.bank + (save.crowns ? ' · crowns stolen ' + save.crowns + ' · best ' + clockText(save.best) : '') + '</p><p class="small help">' + (touch ? 'Stick to move, drag on the right to look. Turn your phone sideways.' : KEYS_HELP) + '</p>';
}
function partyHTML() {
  const msg = partyMsg ? '<p class="small warn">' + partyMsg.replace(/[<>&]/g, '') + '</p>' : '';
  if (joining) return '<p class="label">Finding the party\u2026</p><div class="row"><button data-a="leave">Cancel</button></div>';
  if (!Party.on) return '<p class="label">Play with friends (up to 4)</p><div class="row friends"><button data-a="create">CREATE A PARTY</button><input id="code" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + codeTyped.replace(/[^A-Z0-9]/g, '') + '"><button data-a="join">JOIN</button></div>' + msg;
  const list = Party.host || !Party.others.length ? Party.members() : Party.others;
  return '<p class="label">Party code <span class="code">' + Party.code.replace(/[^A-Z0-9]/g, '') + '</span></p><p class="members">' + list.slice(0, 4).map((m, i) => '<b style="color:' + SEATCOL[i] + '">' + Net.SEATS[i] + (m.id === Party.me ? ' (you)' : '') + '</b>').join('') + '</p><div class="row friends"><button data-a="leave">Leave the party</button><span class="small">Friends type the code on their screen and press JOIN.</span></div>' + msg;
}
let pausedAt = 0;
function pauseScreen() {
  screen = 'pause'; pausedAt = performance.now(); if (document.pointerLockElement) document.exitPointerLock();
  menu.className = 'pause';
  menu.innerHTML = '<h2>Paused</h2><div class="col"><button class="big" data-a="resume">CARRY ON</button><button data-a="view">Camera: ' + (view === 3 ? 'third person' : 'first person') + '</button><button data-a="mute">Sound: ' + (muted ? 'off' : 'on') + '</button><button data-a="camp">' + campLabel() + '</button></div><p class="small help">' + KEYS_HELP + '</p>';
}
const campLabel = () => !Party.on ? 'Back to camp (change tools)' : Party.host ? 'Back to camp (brings everyone)' : 'Leave the party';
function winScreen() {
  screen = 'win'; if (document.pointerLockElement) document.exitPointerLock();
  menu.className = 'pause';
  menu.innerHTML = '<h2>THE CROWN IS YOURS</h2><p class="sub">Home in ' + clockText(G.best) + ' with $' + G.banked + '</p><div class="col"><button class="big" data-a="camp">' + (Party.on ? campLabel() : 'CLIMB AGAIN') + '</button><button data-a="resume">Keep exploring</button></div>';
}
function play() { screen = 'play'; menu.className = 'hidden'; menu.innerHTML = ''; clearInput(); wake(); lock(); }
menu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; wake(); beep(520, 0.08, 'square', 0.04, 700);
  if (b.dataset.tool) { const id = b.dataset.tool; if (picked.includes(id)) picked = picked.filter(x => x !== id); else { picked.push(id); if (picked.length > 2) picked.shift(); } store.set('dwm_tools', picked); const at = menu.scrollTop; drawCamp(); menu.scrollTop = at; return; }
  const a = b.dataset.a;
  if (a === 'start') { if (!Party.on) { freshRun(); play(); } else if (Party.host) { session.start(); } }
  if (a === 'create') party(true);
  if (a === 'join') party(false);
  if (a === 'leave') { leaveParty(); drawCamp(); }
  if (a === 'resume') play();
  if (a === 'camp') { if (Party.on && session.running) { if (Party.host) { Party.send({ t: 'camp' }); session.stop(); } else leaveParty(); } campScreen(); }
  if (a === 'view') { toggleView(); screen === 'camp' ? drawCamp() : pauseScreen(); }
  if (a === 'mute') { muted = !muted; store.set('dwm_mute', muted); screen === 'camp' ? drawCamp() : pauseScreen(); }
});
menu.addEventListener('input', e => { if (e.target.id === 'code') { codeTyped = e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); } });
function toggleView() { view = view === 3 ? 1 : 3; store.set('dwm_view', view); }

/* ===================== controls ===================== */
const keys = {}, taps = {}, mouse = { l: false, r: false, drag: null }, fingers = new Map(), stick = { id: null, x: 0, y: 0, bx: 90, by: 0 };
function clearInput() { for (const k in keys) keys[k] = false; for (const k in taps) delete taps[k]; mouse.l = mouse.r = false; mouse.drag = null; fingers.clear(); stick.id = null; stick.x = stick.y = 0; stick.by = hud.clientHeight - 90; }
function lock() { if (!touch && hud.requestPointerLock) { try { const r = hud.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* drag to look instead */ } } }
const buttons = () => { const w = hud.clientWidth, h = hud.clientHeight, s = Math.min(1, h / 390); return [['jump', 'JUMP', 56, 62, 38], ['roll', 'ROLL', 138, 46, 30], ['sprint', 'RUN', 126, 118, 28], ...(G.solo ? [['hook', 'HOOK', 50, 148, 30]] : [['brace', 'BRACE', 50, 148, 30], ['reelIn', 'ROPE -', 196, 160, 24], ['reelOut', 'ROPE +', 196, 216, 24], ['cut', 'CUT', 122, 244, 21]]), ['take', 'TAKE', 122, 186, 24], ['use1', 'TOOL 1', 196, 100, 27], ['use2', 'TOOL 2', 200, 40, 27], ['drop', 'DROP', 48, 218, 22], ['view', 'VIEW', 40, h / s - 118, 22], ['pause', 'II', 96, h / s - 118, 22]].map(([k, label, dx, dy, r]) => ({ k, label, x: w - dx * s, y: h - dy * s, r: r * s })); };
const held = k => [...fingers.values()].some(f => f.k === k);
function turn(dx, dy) { yaw = Math.atan2(Math.sin(yaw - dx), Math.cos(yaw - dx)); pitch = clamp(pitch - dy, -1.35, 1.2); }
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') party(false); return; }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') pauseScreen(); else if ((screen === 'pause' || screen === 'win') && performance.now() - pausedAt > 250) play(); return; }
  if (e.code === 'KeyV' && screen === 'play') toggleView();
  if (e.code === 'KeyM') { muted = !muted; store.set('dwm_mute', muted); }
  if (screen !== 'play') return;
  keys[e.code] = true; taps[e.code] = true; wake();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { clearInput(); if (screen === 'play') pauseScreen(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && screen === 'play' && !touch && lockedOnce) pauseScreen(); lockedOnce = !!document.pointerLockElement; });
let lockedOnce = false;
addEventListener('touchend', wake); addEventListener('click', wake);
hud.addEventListener('contextmenu', e => e.preventDefault());
hud.addEventListener('pointerdown', e => {
  e.preventDefault(); wake(); if (screen !== 'play') return;
  if (e.pointerType === 'touch') {
    if (!touch) { touch = true; document.body.classList.add('touch'); clearInput(); }
    const x = e.offsetX, y = e.offsetY, b = buttons().find(b => Math.hypot(x - b.x, y - b.y) < b.r + 9);
    if (b) { if (b.k === 'view') toggleView(); else if (b.k === 'pause') { pauseScreen(); return; } fingers.set(e.pointerId, { k: b.k, x, y }); taps[b.k] = true; }
    else if (x < hud.clientWidth * 0.4 && stick.id === null) { stick.id = e.pointerId; stick.bx = clamp(x, 60, 240); stick.by = clamp(y, 80, hud.clientHeight - 60); }
    else fingers.set(e.pointerId, { k: 'look', x, y });
    return;
  }
  if (!document.pointerLockElement) { lock(); mouse.drag = [e.clientX, e.clientY]; return; }
  if (e.button === 2) { mouse.r = true; taps.hook = true; } else if (e.button === 0) { mouse.l = true; taps.use1 = true; }
});
hud.addEventListener('pointermove', e => {
  if (screen !== 'play') return;
  if (e.pointerType === 'touch') {
    if (e.pointerId === stick.id) { const dx = e.offsetX - stick.bx, dy = e.offsetY - stick.by, l = Math.max(50, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = -dy / l; return; }
    const f = fingers.get(e.pointerId); if (f && (f.k === 'look' || f.k === 'hook' || f.k === 'jump')) { turn((e.offsetX - f.x) * 0.0065, (e.offsetY - f.y) * 0.0055); f.x = e.offsetX; f.y = e.offsetY; }
    return;
  }
  if (!document.pointerLockElement && mouse.drag) { turn((e.clientX - mouse.drag[0]) * 0.005, (e.clientY - mouse.drag[1]) * 0.005); mouse.drag = [e.clientX, e.clientY]; }
});
const lift = e => { if (e.pointerType === 'touch') { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } fingers.delete(e.pointerId); return; } if (e.button === 2) mouse.r = false; else mouse.l = false; mouse.drag = null; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
addEventListener('mousemove', e => { if (screen === 'play' && document.pointerLockElement === hud) turn((e.movementX || 0) * 0.0023, (e.movementY || 0) * 0.0023); });
const down = k => !!(keys[k] || taps[k]);
function readInput() {
  return {
    mx: clamp((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, -1, 1), mz: clamp((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + stick.y, -1, 1),
    sprint: !!(keys.ShiftLeft || keys.ShiftRight || held('sprint') || Math.hypot(stick.x, stick.y) > 0.97),
    jump: !!(down('Space') || taps.jump || held('jump')), roll: !!(down('KeyC') || down('ControlLeft') || taps.roll || held('roll')),
    hook: !!(down('KeyE') || taps.hook || mouse.r || held('hook')), take: !!(down('KeyF') || taps.take), drop: !!(down('KeyG') || taps.drop),
    use1: !!(down('Digit1') || taps.use1), use2: !!(down('Digit2') || down('KeyQ') || taps.use2), yaw, pitch,
    brace: !!(down('KeyB') || held('brace')), reelIn: !!(down('KeyR') || held('reelIn')), reelOut: !!(down('KeyT') || held('reelOut')), cut: !!(down('KeyX') || held('cut'))
  };
}

/* ===================== the loop ===================== */
function tick(dt) {
  clock += dt;
  if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) turn(((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 2.4 * dt, ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * 2.4 * dt);
  if (screen === 'play' || screen === 'win' || (screen === 'pause' && session.running)) {      /* a party does not stop for one */
    acc += dt;
    while (acc >= MOVE.tick) {
      acc -= MOVE.tick; G.p.prev = G.p.pos.slice(); G.goat.prev = G.goat.pos.slice();
      Core.step(G, screen === 'play' ? readInput() : { mx: 0, mz: 0, yaw, pitch }, MOVE.tick);
      for (const k in taps) delete taps[k];
      for (const e of G.events) { sound(e); react(e); session.local(e); } G.events.length = 0;
    }
    if (session.running) session.update(dt, poseKind());
    if (winT > 0 && screen === 'play' && (winT -= dt) <= 0) winScreen();
  } else acc = 0;
  for (let i = fx.length - 1; i >= 0; i--) { const q = fx[i]; q.t += dt; if (q.t >= q.life) { fx.splice(i, 1); continue; } q.v[1] -= (q.kind === 'spark' ? 9 : 4) * dt; for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt; }
  music(dt);
}
/* draw part way between the last two steps, so motion is even on any screen */
function draw(dt) {
  const a = clamp(acc / MOVE.tick, 0, 1), back = [];
  for (const o of [G.p, G.goat]) { if (!o.prev || screen !== 'play' || Math.hypot(o.pos[0] - o.prev[0], o.pos[1] - o.prev[1], o.pos[2] - o.prev[2]) > 1.5) continue; back.push([o, o.pos]); o.pos = [0, 1, 2].map(i => lerp(o.prev[i], o.pos[i], a)); }
  try { render(dt); overlay(dt); } finally { for (const [o, pos] of back) o.pos = pos; }
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (screen !== 'pause' || session.running) tick(dt);
  draw(dt || 0.016); adaptResolution(dt);
  requestAnimationFrame(frame);
}
window.DWM = { session, Party, get G() { return G; }, get screen() { return screen; }, get view() { return view; }, toggleView, set: (y, p, pos) => { yaw = y; pitch = p; if (pos) { G.p.pos = pos.slice(); G.p.prev = null; G.p.vel = [0, 0, 0]; G.goat.pos = [pos[0] + 1.2, pos[1], pos[2] + 1]; look.camY = null; } }, play, campScreen, keys, frame: dt => { tick(dt || 0.016); draw(dt || 0.016); } };
campScreen();
requestAnimationFrame(frame);
