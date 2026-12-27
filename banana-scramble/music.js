'use strict';
/* the soundtrack and the animal noises, all played live: nothing is downloaded.
   four tracks: menu (bouncy), play (driving jungle), chase (the gorilla is on you), final (last minute) */
window.Music = (() => {
  let ac = null, out = null, music = null, echo = null, noise = null, crunch = null, timer = 0;
  let want = 'menu', now = '', step = 0, at = 0, loops = 0, on = true;
  try { on = localStorage.getItem('bh_music') !== 'off'; } catch (e) { /* storage blocked */ }
  const vol = k => (window.Settings ? window.Settings.get(k) : k === 'sfx' ? 1 : 0.8);
  const loud = () => (on ? 0.5 * vol('music') : 0);
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function use(context) {
    if (ac || !context) return; ac = context;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = vol('sfx'); out.connect(comp);          /* roars and screeches */
    music = ac.createGain(); music.gain.value = loud(); music.connect(comp);
    echo = ac.createDelay(1); echo.delayTime.value = 0.23; const back = ac.createGain(), tone = ac.createBiquadFilter(); back.gain.value = 0.2; tone.type = 'lowpass'; tone.frequency.value = 2600; echo.connect(tone); tone.connect(back); back.connect(echo); tone.connect(music);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    crunch = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; crunch[i] = Math.tanh(x * 3.2); }
    timer = setInterval(schedule, 30);
  }

  /* ---------- instruments ---------- */
  function env(t, peak, attack, dur, to) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + dur); g.connect(to || music); return g; }
  function osc(type, f, t, dur, to, detune) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune; o.connect(to); o.start(t); o.stop(t + dur + 0.05); return o; }
  function hiss(t, dur, type, f, q, peak, to) { const s = ac.createBufferSource(), flt = ac.createBiquadFilter(); s.buffer = noise; flt.type = type; flt.frequency.value = f; flt.Q.value = q; s.connect(flt); flt.connect(env(t, peak, 0.002, dur, to)); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); return flt; }
  const kick = (t, v) => { const g = env(t, v, 0.002, 0.22); osc('sine', 150, t, 0.22, g).frequency.exponentialRampToValueAtTime(42, t + 0.14); hiss(t, 0.02, 'lowpass', 2200, 0.7, v * 0.4); };
  const snare = (t, v) => { hiss(t, 0.16, 'bandpass', 1900, 0.8, v); osc('triangle', 220, t, 0.1, env(t, v * 0.7, 0.002, 0.1)).frequency.exponentialRampToValueAtTime(130, t + 0.09); };
  const hat = (t, v, open) => hiss(t, open ? 0.16 : 0.035, 'highpass', 7500, 0.7, v);
  const bongo = (t, v, f) => { osc('sine', f, t, 0.14, env(t, v, 0.002, 0.14)).frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.12); };
  const crash = (t, v) => hiss(t, 0.9, 'highpass', 4200, 0.5, v);
  function bass(t, n, dur, v) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(220, t + dur); f.connect(env(t, v, 0.005, dur)); osc('sawtooth', hz(n), t, dur, f); osc('square', hz(n - 12), t, dur, f); }
  function lead(t, n, dur, v) {
    const g = env(t, v, 0.008, dur), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3800; f.connect(g); g.connect(echo);
    for (const d of [-9, 9]) { const o = osc('square', hz(n), t, dur, f, d); o.frequency.setValueAtTime(hz(n - 1), t); o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.03); }
  }
  function stab(t, notes, dur, v) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + dur); f.connect(env(t, v, 0.01, dur)); for (const n of notes) for (const d of [-7, 7]) osc('sawtooth', hz(n), t, dur, f, d); }

  /* ---------- the songs: 16 steps to the bar, four chords, two tunes that take turns ---------- */
  const CHORDS = [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]];          /* A minor, F, C, G */
  const _ = 0;
  const TUNE_A = [[69, _, _, 72, _, _, 76, _, 74, _, 72, _, 69, _, _, _], [69, _, _, 72, _, _, 77, _, 76, _, 72, _, 74, _, _, _], [76, _, 76, _, 79, _, 76, _, 74, _, 72, _, 74, _, 76, _], [74, _, _, 71, _, _, 67, _, 71, _, 74, _, 76, 74, 71, _]];
  const TUNE_B = [[81, _, 79, 76, _, _, 79, _, 81, _, _, 84, _, 81, _, _], [81, _, 77, 72, _, _, 77, _, 81, _, 79, _, 77, _, 76, _], [79, _, 76, 72, _, 76, _, 79, 84, _, 83, _, 79, _, 76, _], [83, _, _, 79, _, 74, _, 79, 83, _, 86, _, 83, 81, 79, _]];
  const SONGS = {
    menu: { bpm: 112, up: 0 }, play: { bpm: 134, up: 0 }, chase: { bpm: 152, up: 2 }, final: { bpm: 164, up: 3 }
  };
  function playStep(t, i) {
    const bar = i >> 4 & 3, s = i & 15, song = SONGS[now], [root, chord] = CHORDS[bar], up = song.up, sec = loops % 4, spb = 60 / song.bpm / 4;
    const tune = sec % 2 ? TUNE_B : TUNE_A, note = tune[bar][s];
    /* the echo answers in time with the song, never against it */
    echo.delayTime.setValueAtTime(spb * 3, t);
    if (s === 0 && bar === 0) crash(t, 0.05);
    if (window.Season && window.Season.id === 'winter' && (s === 4 || s === 12)) hiss(t, 0.12, 'bandpass', 8200, 9, 0.11);          /* sleigh bells, together with the backbeat */
    if (now === 'menu') {
      if (s === 0 || s === 8) kick(t, 0.36); if (s === 4 || s === 12) snare(t, 0.09); if (s % 4 === 2) hat(t, 0.05);
      if (s === 0 || s === 6 || s === 8) bass(t, root + (s === 6 ? 7 : 0), spb * 3, 0.15);
      if (s === 0) stab(t, chord, spb * 8, 0.022);
      if (note && sec % 2) lead(t, note - 12, spb * 2.4, 0.045);
      return;
    }
    const hot = now !== 'play';
    if (s % 4 === 0) kick(t, 0.46);
    if (s === 4 || s === 12) snare(t, 0.2);
    if (s % 4 === 2 || (hot && s % 2 === 0) || (now === 'final' && s % 2)) hat(t, s % 4 === 2 ? 0.1 : 0.045);
    if (s % 4 === 2) bass(t, root + up + (s === 14 ? 7 : 0), spb * 1.8, 0.17);          /* between the kicks, never on top of them */
    if (s === 0) stab(t, chord.map(n => n + up), spb * (hot ? 4 : 6), 0.025);
    if (note) lead(t, note + up, spb * (tune[bar][s + 1] ? 1.1 : 2.4), 0.07);
  }
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    if (!on || document.hidden || !want) { now = ''; return; }
    if (!now || at < ac.currentTime - 0.2) { now = want; step = 0; loops = 0; at = ac.currentTime + 0.05; }
    while (at < ac.currentTime + 0.16) {
      /* a new mood comes in on the next beat, so it never stumbles */
      if (want !== now && step % 4 === 0) { const rank = { menu: 0, play: 1, chase: 2, final: 3 }; if (rank[want] > rank[now]) { crash(at, 0.14); kick(at, 0.6); } now = want; if (now === 'menu') { step = 0; loops = 0; } }
      playStep(at, step); at += 60 / SONGS[now].bpm / 4; step = (step + 1) % 64; if (!step) loops++;
    }
  }
  /* the end of a round; the song rests while it plays. A win is one of three fanfares, with a drum roll, fireworks and clapping */
  const FANFARES = [
    { tune: [[72, 0], [76, 0.14], [79, 0.28], [84, 0.42], [79, 0.66], [84, 0.82], [88, 1.5], [84, 1.68], [91, 1.86]], end: [60, 64, 67, 72] },
    { tune: [[67, 0], [67, 0.12], [67, 0.24], [72, 0.38], [76, 0.66], [74, 0.82], [76, 0.96], [79, 1.14], [84, 1.5], [84, 1.86]], end: [60, 67, 72, 76] },
    { tune: [[84, 0], [83, 0.1], [79, 0.2], [76, 0.3], [79, 0.42], [83, 0.54], [84, 0.66], [86, 0.96], [88, 1.14], [86, 1.32], [91, 1.56]], end: [62, 67, 71, 79] }
  ];
  let last = -1;
  function jingle(won) {
    want = ''; now = ''; if (!ac || !on) return; const t = ac.currentTime + 0.05;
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
  function drum(vol, n) { if (!ac || !(vol >= 0.02)) return; for (let i = 0; i < (n || 6); i++) { const t = ac.currentTime + i * 0.11; osc('sine', i % 2 ? 165 : 190, t, 0.12, env(t, vol * 0.6, 0.002, 0.12, out)).frequency.exponentialRampToValueAtTime(70, t + 0.1); hiss(t, 0.03, 'bandpass', 700, 1, vol * 0.25, out); } }

  return {
    use, roar, screech, drum, jingle, mood: m => { want = m; },
    volume() { if (!ac) return; music.gain.setValueAtTime(loud(), ac.currentTime); out.gain.setValueAtTime(vol('sfx'), ac.currentTime); },
    get on() { return on; }, get playing() { return now; }, get wanted() { return want; },
    toggle() { on = !on; try { localStorage.setItem('bh_music', on ? 'on' : 'off'); } catch (e) { /* storage blocked */ } if (music) { music.gain.cancelScheduledValues(ac.currentTime); music.gain.setValueAtTime(loud(), ac.currentTime); } return on; }
  };
})();
