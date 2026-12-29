'use strict';
/* the soundtrack, the funny noises and the animals, all made live: nothing is downloaded.
   three vibes (jungle party, stadium hype, sneaky heist) and MIX, which picks one for each moment.
   moments: menu, locker (chill), play (creeping), chase, final (last minute), podium */
window.Music = (() => {
  let ac = null, out = null, music = null, echo = null, noise = null, crunch = null, timer = 0;
  let gust = null, want = 'menu', now = '', style = 'party', step = 0, at = 0, loops = 0, on = true, rest = 0, total = 0, vibe = 'mix';
  const VIBES = ['mix', 'party', 'stadium', 'heist'];
  const MIX = { menu: 'party', locker: 'party', play: 'heist', chase: 'stadium', final: 'stadium', podium: 'party' };
  try { on = localStorage.getItem('bh_music') !== 'off'; const v = localStorage.getItem('bh_vibe'); if (VIBES.includes(v)) vibe = v; } catch (e) { /* storage blocked */ }
  const vol = k => (window.Settings ? window.Settings.get(k) : k === 'sfx' ? 1 : 0.8);
  const loud = () => (on ? 0.5 * vol('music') : 0);
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const styleFor = m => (vibe === 'mix' ? MIX[m] || 'party' : vibe);

  function build(context) {
    ac = context;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = vol('sfx'); out.connect(comp);          /* roars, cheers and bonks */
    music = ac.createGain(); music.gain.value = loud(); music.connect(comp);
    echo = ac.createDelay(1); echo.delayTime.value = 0.23; const back = ac.createGain(), tone = ac.createBiquadFilter(); back.gain.value = 0.2; tone.type = 'lowpass'; tone.frequency.value = 2600; echo.connect(tone); tone.connect(back); back.connect(echo); tone.connect(music);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crunch = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; crunch[i] = Math.tanh(x * 3.2); }
  }
  function use(context) { if (ac || !context) return; build(context); timer = setInterval(schedule, 30); }

  /* ---------- instruments ---------- */
  function env(t, peak, attack, dur, to) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(dur, attack + 0.01)); g.connect(to || music); return g; }
  function osc(type, f, t, dur, to, detune) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune; o.connect(to); o.start(t); o.stop(t + dur + 0.05); return o; }
  function hiss(t, dur, type, f, q, peak, to, attack) { const s = ac.createBufferSource(), flt = ac.createBiquadFilter(); s.buffer = noise; s.loop = dur > 0.45; flt.type = type; flt.frequency.value = f; flt.Q.value = q; s.connect(flt); flt.connect(env(t, peak, attack || 0.002, dur, to)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); return flt; }
  const kick = (t, v) => { const g = env(t, v, 0.002, 0.22); osc('sine', 150, t, 0.22, g).frequency.exponentialRampToValueAtTime(42, t + 0.14); hiss(t, 0.02, 'lowpass', 2200, 0.7, v * 0.4); };
  const snare = (t, v) => { hiss(t, 0.16, 'bandpass', 1900, 0.8, v); osc('triangle', 220, t, 0.1, env(t, v * 0.7, 0.002, 0.1)).frequency.exponentialRampToValueAtTime(130, t + 0.09); };
  const hat = (t, v, open) => hiss(t, open ? 0.16 : 0.035, 'highpass', 7500, 0.7, v);
  const shaker = (t, v) => hiss(t, 0.06, 'bandpass', 6200, 1.4, v, null, 0.02);
  const bongo = (t, v, f) => { osc('sine', f, t, 0.14, env(t, v, 0.002, 0.14)).frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.12); };
  const crash = (t, v) => hiss(t, 0.9, 'highpass', 4200, 0.5, v);
  const clap = (t, v, to) => { for (let i = 0; i < 3; i++) hiss(t + i * 0.011, i === 2 ? 0.13 : 0.02, 'bandpass', 1500, 0.9, v, to); };
  const snap = (t, v) => { hiss(t, 0.05, 'bandpass', 2600, 4, v); osc('sine', 1800, t, 0.03, env(t, v * 0.25, 0.001, 0.03)); };
  const marimba = (t, n, dur, v) => { const g = env(t, v, 0.003, dur); g.connect(echo); osc('sine', hz(n), t, dur, g); osc('sine', hz(n) * 4, t, 0.05, env(t, v * 0.35, 0.001, 0.05)); };
  const vibes = (t, n, dur, v) => { const g = env(t, v, 0.006, dur), shake = ac.createGain(), depth = ac.createGain(); g.connect(echo); shake.gain.value = 0.75; depth.gain.value = 0.25; osc('sine', 6, t, dur, depth); depth.connect(shake.gain); shake.connect(g); osc('sine', hz(n), t, dur, shake); osc('triangle', hz(n + 12), t, dur * 0.4, env(t, v * 0.18, 0.004, dur * 0.4)); };
  const round = (t, n, dur, v) => { const g = env(t, v, 0.008, dur); osc('triangle', hz(n), t, dur, g); osc('sine', hz(n - 12), t, dur, g); };
  function bass(t, n, dur, v) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(220, t + dur); f.connect(env(t, v, 0.005, dur)); osc('sawtooth', hz(n), t, dur, f); osc('square', hz(n - 12), t, dur, f); }
  function lead(t, n, dur, v) {
    const g = env(t, v, 0.008, dur), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3800; f.connect(g); g.connect(echo);
    for (const d of [-9, 9]) { const o = osc('square', hz(n), t, dur, f, d); o.frequency.setValueAtTime(hz(n - 1), t); o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.03); }
  }
  function stab(t, notes, dur, v) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + dur); f.connect(env(t, v, 0.01, dur)); for (const n of notes) for (const d of [-7, 7]) osc('sawtooth', hz(n), t, dur, f, d); }
  /* a little singing mouth: monkeys and football crowds. open 0 is "ooh", 1 is "aah" */
  function voice(t, f0, open, dur, v, to, bend) {
    const g = env(t, v, 0.03, dur, to), a = ac.createBiquadFilter(), b = ac.createBiquadFilter();
    a.type = b.type = 'bandpass'; a.frequency.value = open ? 800 : 380; b.frequency.value = open ? 1250 : 850; a.Q.value = 4; b.Q.value = 5; a.connect(g); b.connect(g);
    const o = osc('sawtooth', f0 * (bend < 0 ? 1.15 : 0.88), t, dur, a); o.connect(b); o.frequency.exponentialRampToValueAtTime(f0 * (bend < 0 ? 0.85 : 1.08), t + dur * 0.7);
  }
  const oohah = (t, v, to) => { voice(t, 430, 0, 0.14, v, to); voice(t + 0.19, 620, 1, 0.2, v * 1.15, to); };

  /* ---------- the songs: 16 steps to the bar, four bars, two tunes that take turns ---------- */
  const _ = 0;
  const SET = {
    /* C, F, G, C: the silly one you hum afterwards */
    party: {
      chords: [[48, [60, 64, 67]], [41, [60, 65, 69]], [43, [59, 62, 67]], [48, [60, 64, 67]]],
      a: [[76, _, 79, _, 76, _, 72, _, _, _, 74, _, 76, _, _, _], [77, _, 81, _, 77, _, 72, _, _, _, 74, _, 77, _, _, _], [79, _, 79, 81, _, _, 79, _, 74, _, 71, _, 74, _, 79, _], [76, _, 74, _, 72, _, _, _, 67, _, 72, _, _, _, _, _]],
      b: [[84, _, _, 79, _, _, 76, _, 79, _, 84, _, _, _, 79, _], [81, _, _, 77, _, _, 72, _, 77, _, 81, _, _, _, 77, _], [83, _, 81, _, 79, _, 77, _, 76, _, 74, _, 71, _, 74, _], [72, _, _, 76, _, _, 79, _, 84, _, _, _, _, _, _, _]],
      bpm: { menu: 116, locker: 92, play: 120, chase: 150, final: 164, podium: 128 }
    },
    /* A minor, F, C, G: the whole stadium sings */
    stadium: {
      chords: [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]],
      a: [[69, _, _, _, _, _, 72, _, 76, _, _, _, 74, _, 72, _], [72, _, _, _, _, _, 69, _, 65, _, _, _, 69, _, _, _], [76, _, _, _, _, _, 79, _, 76, _, _, _, 72, _, 74, _], [74, _, _, _, 71, _, _, _, 67, _, 71, _, 74, _, _, _]],
      b: [[81, _, 81, _, _, _, 79, _, 76, _, _, _, 79, _, _, _], [77, _, 77, _, _, _, 76, _, 72, _, _, _, 76, _, _, _], [79, _, 79, _, _, _, 76, _, 79, _, 84, _, _, _, 83, _], [83, _, _, _, 79, _, _, _, 74, _, 79, _, 83, _, 86, _]],
      bpm: { menu: 108, locker: 92, play: 122, chase: 140, final: 150, podium: 126 }
    },
    /* E minor with a sly step down: tiptoes and a trench coat */
    heist: {
      chords: [[40, [55, 59, 64]], [40, [55, 59, 64]], [48, [55, 60, 64]], [47, [54, 57, 63]]],
      a: [[64, _, _, _, 67, _, 69, _, 70, _, 71, _, _, _, _, _], [_, _, 74, _, 71, _, _, _, 67, _, 64, _, _, _, _, _], [72, _, _, _, 71, _, 67, _, 64, _, _, _, 67, _, _, _], [71, _, _, 69, _, _, 66, _, 63, _, _, _, _, _, _, _]],
      b: [[76, _, _, 75, _, _, 74, _, _, _, 71, _, _, _, _, _], [76, _, 79, _, 76, _, _, _, 71, _, _, _, 67, _, _, _], [79, _, _, 78, _, _, 76, _, _, _, 72, _, 76, _, _, _], [75, _, _, _, 78, _, _, _, 81, _, 78, _, 75, _, 71, _]],
      bpm: { menu: 104, locker: 88, play: 112, chase: 150, final: 162, podium: 118 }
    }
  };
  const RANK = { menu: 0, locker: 0, podium: 0, play: 1, chase: 2, final: 3 };
  function playStep(t, i) {
    const bar = i >> 4 & 3, s = i & 15, set = SET[style], [root, chord] = set.chords[bar], sec = loops % 4, spb = 60 / set.bpm[now] / 4;
    const up = now === 'chase' ? 2 : now === 'final' ? 3 : 0, hot = up > 0, calm = now === 'locker', tune = sec % 2 ? set.b : set.a, note = tune[bar][s];
    const long = tune[bar][s + 1] === 0 && tune[bar][s + 2] === 0;
    echo.delayTime.setValueAtTime(spb * 3, t);          /* the echo answers in time with the song, never against it */
    if (s === 0 && bar === 0 && !calm) crash(t, 0.04);
    if (window.Season && window.Season.id === 'winter' && (s === 4 || s === 12)) hiss(t, 0.12, 'bandpass', 8200, 9, 0.08);          /* sleigh bells */
    if (style === 'party') {
      if (s % 2 === 0) shaker(t, (s % 4 === 2 ? 0.1 : 0.05) * (calm ? 0.5 : 1));
      else if (hot) shaker(t, 0.05);
      if (s === 0 || s === 8 || (!calm && (s === 6 || (hot && s % 4 === 0)))) kick(t, calm ? 0.28 : 0.44);
      if (!calm && (s === 4 || s === 12)) clap(t, 0.13);
      /* the bongos */
      const hit = [3, 7, 10, 11, 14].indexOf(s); if (hit >= 0) bongo(t, calm ? 0.09 : 0.2, [300, 230, 340, 300, 230][hit]);
      if (s === 0 || s === 6 || s === 8 || s === 14) round(t, root + up + (s === 6 ? 7 : s === 14 ? 12 : 0) - 0, spb * (s === 0 || s === 8 ? 3 : 1.6), 0.19);
      if (s % 8 === 4 && !calm) stab(t, chord.map(n => n + up), spb * 1.5, 0.018);
      if (note && (!calm || sec % 2 === 0)) marimba(t, note + up - (calm ? 12 : 0), spb * (long ? 4 : 2), calm ? 0.11 : 0.17);
      if (note && hot) lead(t, note + up - 12, spb * 1.5, 0.028);
      /* the monkeys answer on the beat */
      if ((now === 'menu' || now === 'podium') && bar === 3 && s === 8) oohah(t, 0.11, music);
      if (now === 'podium' && bar === 1 && s === 12) oohah(t, 0.09, music);
    } else if (style === 'stadium') {
      if (s % 4 === 0 && (!calm || s % 8 === 0)) kick(t, calm ? 0.32 : 0.55);
      if (s === 4 || s === 12) { if (calm) snare(t, 0.06); else { clap(t, 0.2); snare(t, 0.12); } }
      if (!calm && (s % 4 === 2 || (hot && s % 2 === 0))) hat(t, s % 4 === 2 ? 0.08 : 0.04, s === 14);
      if (s % 4 === 2) bass(t, root + up, spb * 1.8, calm ? 0.1 : 0.17);
      if (s === 0) stab(t, chord.map(n => n + up), spb * (calm ? 8 : hot ? 5 : 7), calm ? 0.016 : 0.032);
      if (note && !calm) { voice(t, hz(note + up - 12), 1, spb * (long ? 5 : 2.2), 0.085, music); voice(t + 0.015, hz(note + up - 12) * 1.006, 0, spb * (long ? 5 : 2.2), 0.06, music); if (sec % 2 || hot) lead(t, note + up, spb * (long ? 3 : 1.4), 0.04); }
      else if (note && sec % 2) vibes(t, note - 12, spb * 4, 0.07);
      if (s === 0 && bar === 0 && !calm) hiss(t, spb * 56, 'bandpass', 900, 0.6, now === 'menu' ? 0.022 : 0.03, null, spb * 20);          /* the crowd swells */
    } else {
      /* swung: the off beats come late */
      const late = s % 4 === 2 ? spb * 0.6 : 0, x = t + late;
      if (s % 2 === 0) hat(x, (s % 4 === 0 ? 0.035 : 0.022) * (calm ? 0.6 : 1));
      if (s === 4 || s === 12) snap(t, calm ? 0.09 : 0.2);
      if (s === 0 || (hot && s % 4 === 0)) kick(t, hot ? 0.42 : 0.22);
      if (hot && (s === 4 || s === 12)) snare(t, 0.15);
      /* a walking bass: root, third, fifth, then a half step into the next chord */
      if (s % 4 === 0) { const nxt = set.chords[(bar + 1) % 4][0]; round(t, root + up + [0, bar === 2 ? 4 : 3, 7, nxt - root + 1][s / 4], spb * 3, calm ? 0.13 : 0.22); }
      if (s === 6 && !calm && bar % 2) stab(x, chord.map(n => n + up), spb, 0.02);
      if (note) { if (hot) { stab(x, [note + up - 12, note + up], spb * (long ? 4 : 1.6), 0.04); } vibes(x, note + up, spb * (long ? 6 : 3), calm ? 0.08 : 0.13); }
      if (now === 'play' && bar === 3 && s === 14 && sec % 2) bongo(t, 0.14, 520);
    }
  }
  function begin() { style = styleFor(now); step = 0; loops = 0; }
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    if (!on || document.hidden || !want || ac.currentTime < rest) { now = ''; return; }
    if (!now || at < ac.currentTime - 0.2) { now = want; begin(); at = ac.currentTime + 0.05; }
    while (at < ac.currentTime + 0.16) {
      /* a new mood comes in on the next beat, so it never stumbles; a new vibe starts its tune from the top */
      if ((want !== now || styleFor(want) !== style) && step % 4 === 0) {
        if (RANK[want] > RANK[now]) { crash(at, 0.12); kick(at, 0.6); }
        now = want; if (styleFor(now) !== style || RANK[now] === 0) begin();
      }
      playStep(at, step); at += 60 / SET[style].bpm[now] / 4; total++; step = (step + 1) % 64; if (!step) loops++;
    }
  }
  /* where the music is, in beats, so the menu can dance to it */
  function beat() {
    if (ac && ac.state === 'running' && now && on) return total / 4 - Math.max(0, at - ac.currentTime) * SET[style].bpm[now] / 60;
    return performance.now() / 1000 * 116 / 60;
  }
  /* the end of a round; the song rests while it plays. A win is one of three fanfares, with a drum roll, fireworks and clapping */
  const FANFARES = [
    { tune: [[72, 0], [76, 0.14], [79, 0.28], [84, 0.42], [79, 0.66], [84, 0.82], [88, 1.5], [84, 1.68], [91, 1.86]], end: [60, 64, 67, 72] },
    { tune: [[67, 0], [67, 0.12], [67, 0.24], [72, 0.38], [76, 0.66], [74, 0.82], [76, 0.96], [79, 1.14], [84, 1.5], [84, 1.86]], end: [60, 67, 72, 76] },
    { tune: [[84, 0], [83, 0.1], [79, 0.2], [76, 0.3], [79, 0.42], [83, 0.54], [84, 0.66], [86, 0.96], [88, 1.14], [86, 1.32], [91, 1.56]], end: [62, 67, 71, 79] }
  ];
  let last = -1;
  function jingle(won) {
    now = ''; if (!ac || !on) return; const t = ac.currentTime + 0.05; rest = t + (won ? 4.6 : 2.6);
    if (!won) { for (const [n, d] of [[64, 0], [63, 0.3], [62, 0.6], [57, 0.95]]) { lead(t + d, n, 0.45, 0.14); bass(t + d, n - 24, 0.3, 0.16); } stab(t + 0.95, [45, 48, 52], 1.6, 0.09); kick(t + 0.95, 0.6); return; }
    last = (last + 1 + (Math.random() * (FANFARES.length - 1) | 0)) % FANFARES.length;          /* never the same one twice running */
    const f = FANFARES[last];
    for (let i = 0; i < 9; i++) snare(t + i * 0.045, 0.05 + i * 0.025);
    const go = t + 0.42; crash(go, 0.2); kick(go, 0.7);
    for (const [n, d] of f.tune) { lead(go + d, n, d > 1.4 ? 0.55 : 0.3, 0.14); bass(go + d, n - 36, 0.26, 0.15); bongo(go + d, 0.25, 320); }
    stab(go + 0.82, f.end, 0.8, 0.08); stab(go + 1.86, f.end.map(n => n + 2), 2.2, 0.1); crash(go + 1.86, 0.2); kick(go + 1.86, 0.7);
    for (let i = 0; i < 14; i++) chime(go + 1.9 + i * 0.07, 84 + [0, 4, 7, 12][i % 4] + (i / 4 | 0) * 2);
    for (let i = 0; i < 6; i++) firework(go + 0.5 + i * 0.42 + Math.random() * 0.2);
    for (let i = 0; i < 90; i++) { const d = 0.4 + Math.random() * 3; hiss(go + d, 0.03, 'bandpass', 1300 + Math.random() * 1600, 1.2, 0.09 * Math.sin(Math.min(1, d / 3.4) * Math.PI), out); }          /* clapping */
  }
  function chime(t, n) { osc('triangle', hz(n), t, 0.3, env(t, 0.06, 0.003, 0.3)); }
  /* a whistle going up, a bang, and crackle coming down */
  function firework(t) {
    osc('sine', 500, t, 0.3, env(t, 0.04, 0.05, 0.3, out)).frequency.exponentialRampToValueAtTime(1700, t + 0.28);
    hiss(t + 0.3, 0.5, 'lowpass', 900, 0.7, 0.3, out);
    for (let i = 0; i < 12; i++) hiss(t + 0.38 + Math.random() * 0.45, 0.02, 'highpass', 3500, 0.8, 0.1, out);
  }

  /* ---------- funny noises ---------- */
  const FX = {
    /* a hollow wooden head and a thud */
    bonk(t, v) { osc('sine', 520, t, 0.16, env(t, v * 0.9, 0.001, 0.16, out)).frequency.exponentialRampToValueAtTime(230, t + 0.07); osc('square', 190, t, 0.09, env(t, v * 0.25, 0.001, 0.09, out)).frequency.exponentialRampToValueAtTime(70, t + 0.08); hiss(t, 0.04, 'lowpass', 1400, 0.8, v * 0.6, out); },
    /* slide whistle: up you go... and down */
    whistle(t, v) { const g = env(t, v * 0.3, 0.05, 1.3, out), o = osc('sine', 450, t, 1.3, g), w = ac.createGain(); w.gain.value = 18; osc('sine', 9, t, 1.3, w); w.connect(o.frequency); o.frequency.exponentialRampToValueAtTime(1900, t + 0.55); o.frequency.exponentialRampToValueAtTime(380, t + 1.3); },
    fall(t, v) { osc('sine', 1600, t, 0.8, env(t, v * 0.28, 0.03, 0.8, out)).frequency.exponentialRampToValueAtTime(220, t + 0.8); },
    boing(t, v) { const o = osc('triangle', 130, t, 0.55, env(t, v * 0.6, 0.005, 0.55, out)), w = ac.createGain(); w.gain.setValueAtTime(90, t); w.gain.exponentialRampToValueAtTime(4, t + 0.5); osc('sine', 17, t, 0.55, w); w.connect(o.frequency); o.frequency.linearRampToValueAtTime(330, t + 0.4); },
    squeak(t, v) { for (let i = 0; i < 2; i++) { const a = t + i * 0.1, o = osc('square', 1500, a, 0.08, env(a, v * 0.12, 0.004, 0.08, out)); o.frequency.exponentialRampToValueAtTime(2500, a + 0.04); o.frequency.exponentialRampToValueAtTime(1700, a + 0.08); } },
    /* the big guy finds it very funny: HO HO HO ho ho */
    laugh(t, v) { for (let i = 0; i < 6; i++) { const a = t + i * 0.17, f = 150 - i * 9; voice(a, f, 1, 0.13, v * 1.5, out, -1); osc('sawtooth', f * 0.5, a, 0.11, env(a, v * 0.18, 0.01, 0.11, out)); } },
    cheer(t, v) {
      hiss(t, 1.9, 'bandpass', 1100, 0.55, v * 0.4, out, 0.35); hiss(t, 1.5, 'bandpass', 2400, 0.8, v * 0.16, out, 0.45);
      for (let i = 0; i < 9; i++) voice(t + Math.random() * 0.35, 190 + Math.random() * 260, 1, 0.6 + Math.random() * 0.7, v * 0.16, out);
      for (let i = 0; i < 24; i++) hiss(t + 0.2 + Math.random() * 1.3, 0.025, 'bandpass', 1400 + Math.random() * 1400, 1.2, v * 0.14, out);
    },
    aww(t, v) { for (let i = 0; i < 8; i++) voice(t + Math.random() * 0.12, 170 + Math.random() * 190, 0, 0.9, v * 0.2, out, -1); hiss(t, 0.9, 'bandpass', 600, 0.7, v * 0.18, out, 0.2); },
    monkeys(t, v) { for (let i = 0; i < 4; i++) oohah(t + i * 0.16 + Math.random() * 0.08, v * (0.2 + Math.random() * 0.1), out); },
    /* a squeezed rubber chicken */
    squawk(t, v) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 3; f.connect(env(t, v * 1.1, 0.02, 0.5, out)); const o = osc('sawtooth', 520, t, 0.5, f), w = ac.createGain(); w.gain.value = 90; osc('square', 31, t, 0.5, w); w.connect(o.frequency); o.frequency.linearRampToValueAtTime(980, t + 0.12); o.frequency.exponentialRampToValueAtTime(430, t + 0.5); },
    toot(t, v) { const d = 0.22 + Math.random() * 0.22, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 9; f.connect(env(t, v * 0.8, 0.015, d, out)); const o = osc('sawtooth', 92 + Math.random() * 45, t, d, f), w = ac.createGain(); w.gain.value = 40; osc('square', 24 + Math.random() * 10, t, d, w); w.connect(o.frequency); o.frequency.linearRampToValueAtTime(60 + Math.random() * 90, t + d); },
    /* ah... ah... CHOO */
    sneeze(t, v) { voice(t, 210, 1, 0.22, v * 1.2, out); voice(t + 0.3, 260, 1, 0.3, v * 1.4, out); hiss(t + 0.85, 0.45, 'bandpass', 2600, 0.7, v * 0.8, out, 0.01); voice(t + 0.85, 180, 0, 0.35, v * 1.3, out, -1); },
    /* little sounds: a button, a footfall, a stomp, a bird, wings, the last seconds */
    click(t, v) { osc('square', 760, t, 0.05, env(t, v * 0.18, 0.002, 0.05, out)).frequency.exponentialRampToValueAtTime(1250, t + 0.04); },
    step(t, v) { hiss(t, 0.045, 'lowpass', 700 + Math.random() * 500, 0.8, v * 0.5, out); },
    stomp(t, v) { osc('sine', 85, t, 0.22, env(t, v * 0.9, 0.003, 0.22, out)).frequency.exponentialRampToValueAtTime(34, t + 0.18); hiss(t, 0.09, 'lowpass', 420, 0.7, v * 0.45, out); },
    chirp(t, v) { const base = 2100 + Math.random() * 900; for (let i = 0; i < 3; i++) { const a = t + i * 0.09, o = osc('sine', base, a, 0.07, env(a, v * 0.16, 0.008, 0.07, out)); o.frequency.exponentialRampToValueAtTime(base * (i === 2 ? 0.75 : 1.4), a + 0.06); } },
    flap(t, v) { for (let i = 0; i < 5; i++) hiss(t + i * 0.075, 0.05, 'bandpass', 900, 0.9, v * (0.5 - i * 0.07), out, 0.012); },
    tick(t, v) { osc('sine', 1180, t, 0.09, env(t, v * 0.35, 0.002, 0.09, out)); },
    /* sneaky "uh oh" */
    uhoh(t, v) { vibesOut(t, 67, 0.25, v * 0.3); vibesOut(t + 0.2, 61, 0.5, v * 0.3); }
  };
  function vibesOut(t, n, dur, v) { const g = env(t, v, 0.006, dur, out); osc('sine', hz(n), t, dur, g); osc('triangle', hz(n), t, dur, g); }
  const lately = {};
  /* one of the noises above; the same one never piles up on itself */
  function fx(name, v) {
    if (!ac || !FX[name] || (v === undefined ? (v = 0.5) : v) < 0.03) return false; const t = ac.currentTime;
    const gap = name === 'step' || name === 'stomp' ? 0.09 : name === 'chirp' || name === 'flap' ? 0.8 : name === 'laugh' ? 4 : name === 'cheer' || name === 'aww' || name === 'monkeys' ? 1.4 : 0.14;
    if (lately[name] !== undefined && t - lately[name] < gap) return false;
    lately[name] = t; FX[name](t, Math.min(1, v)); return true;
  }
  /* a happy noise that suits the vibe */
  function hooray(v) { const s = styleFor(now === 'menu' || !now ? 'chase' : now); return s === 'stadium' ? fx('cheer', v) : fx('monkeys', v); }

  /* ---------- animals ---------- */
  /* a gorilla's roar: a rough low voice through a wide open mouth, with breath on top. size 0..1 */
  function roar(vol, size) {
    if (!ac || vol < 0.02) return; const t = ac.currentTime, dur = 0.55 + size * 0.95;
    const shaper = ac.createWaveShaper(), mouth = ac.createBiquadFilter(), g = env(t, vol * 0.75, 0.07, dur, out), rough = ac.createGain();
    shaper.curve = crunch; mouth.type = 'lowpass'; mouth.Q.value = 7; mouth.frequency.setValueAtTime(260, t); mouth.frequency.linearRampToValueAtTime(1100, t + dur * 0.28); mouth.frequency.exponentialRampToValueAtTime(230, t + dur);
    rough.gain.value = 0.65; const flutter = osc('square', 27, t, dur, ac.createGain()), depth = ac.createGain(); flutter.disconnect(); depth.gain.value = 0.35; flutter.connect(depth); depth.connect(rough.gain); flutter.frequency.linearRampToValueAtTime(19, t + dur);
    for (const f of [78, 117, 81.5]) { const o = osc('sawtooth', f * 0.8, t, dur, shaper); o.frequency.linearRampToValueAtTime(f * 1.35, t + dur * 0.25); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur); }
    shaper.connect(rough); rough.connect(mouth); mouth.connect(g);
    hiss(t, dur, 'bandpass', 620, 1.1, vol * 0.3, out).frequency.exponentialRampToValueAtTime(280, t + dur);
    music.gain.cancelScheduledValues(t); if (on && size > 0.5) { music.gain.setTargetAtTime(loud() * 0.35, t, 0.05); music.gain.setTargetAtTime(loud(), t + dur * 0.8, 0.25); }          /* the song ducks under a big one */
  }
  /* a chimp: ooh, ooh, AAH */
  function screech(vol, cries) {
    if (!ac || vol < 0.02) return; let t = ac.currentTime; const n = cries || 3;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, dur = last ? 0.22 : 0.11, base = (last ? 820 : 430 + i * 70) * (0.92 + Math.random() * 0.16), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = last ? 1700 : 950; f.Q.value = 2.2; f.connect(env(t, vol * 1.4, 0.012, dur, out));
      const o = osc('sawtooth', base * 0.75, t, dur, f); o.frequency.linearRampToValueAtTime(base * 1.3, t + dur * 0.5); o.frequency.exponentialRampToValueAtTime(base * 0.85, t + dur);
      t += dur + 0.04;
    }
  }
  /* fists on the chest: hollow knocks */
  function drum(vol, n) { if (!ac || vol < 0.02) return; for (let i = 0; i < (n || 6); i++) { const t = ac.currentTime + i * 0.11; osc('sine', i % 2 ? 165 : 190, t, 0.12, env(t, vol * 0.6, 0.002, 0.12, out)).frequency.exponentialRampToValueAtTime(70, t + 0.1); hiss(t, 0.03, 'bandpass', 700, 1, vol * 0.25, out); } }

  /* for the tests: plays a mood (or a noise) into an offline context and hands back the sound */
  async function render(context, v, mood, secs, noiseName) {
    const keep = [ac, out, music, echo, noise, crunch, vibe, now, style, step, loops]; build(context); vibe = v; now = mood; begin();
    if (noiseName) FX[noiseName](0.02, 0.8); else for (let t = 0.02; t < secs - 0.1; t += 60 / SET[style].bpm[now] / 4) { playStep(t, step); step = (step + 1) % 64; if (!step) loops++; }
    [ac, out, music, echo, noise, crunch, vibe, now, style, step, loops] = keep;
    return context.startRendering();
  }

  return {
    /* air rushing past: louder the faster you go */
    wind(level) {
      if (!ac || ac.state !== 'running') return;
      if (!gust) { if (!(level > 0.02)) return; const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = noise; src.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(out); src.start(); gust = { f, g }; }
      const v = Math.max(0, Math.min(1, level || 0)); gust.g.gain.setTargetAtTime(v * v * 0.22, ac.currentTime, 0.12); gust.f.frequency.setTargetAtTime(350 + v * 900, ac.currentTime, 0.15);
    },
    use, roar, screech, drum, jingle, stop() { if (ac) { clearInterval(timer); ac.suspend(); } }, fx, hooray, beat, render, VIBES, mood: m => { want = m; },
    get vibe() { return vibe; }, set vibe(v) { if (!VIBES.includes(v)) return; vibe = v; try { localStorage.setItem('bh_vibe', v); } catch (e) { /* storage blocked */ } },
    nextVibe() { this.vibe = VIBES[(VIBES.indexOf(vibe) + 1) % VIBES.length]; return vibe; },
    volume() { if (!ac) return; music.gain.setValueAtTime(loud(), ac.currentTime); out.gain.setValueAtTime(vol('sfx'), ac.currentTime); },
    get on() { return on; }, get playing() { return now; }, get style() { return style; }, get wanted() { return want; },
    toggle() { on = !on; try { localStorage.setItem('bh_music', on ? 'on' : 'off'); } catch (e) { /* storage blocked */ } if (music) { music.gain.cancelScheduledValues(ac.currentTime); music.gain.setValueAtTime(loud(), ac.currentTime); } return on; }
  };
})();
