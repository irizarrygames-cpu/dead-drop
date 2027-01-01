'use strict';
/* The Deep: the sound of the place. Bright adventure tunes (a singing lead over bouncy bass, plucked chords and
   light drums, in the spirit of classic 2D adventure games; every tune here is our own), one for each kind of cavern,
   and under it the cave itself: moving air, water, lava, little creatures. */
(function (root) {
root.DeepMusic = function (ac, out) {
  /* note names to pitches: C4 is middle C, '#' a sharp */
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = name => { const m = /^([A-G])(#?)(\d)$/.exec(name); return 440 * Math.pow(2, (STEP[m[1]] + (m[2] ? 1 : 0) - 9) / 12 + (+m[3] - 4)); };
  const chord = text => text.split(' ').map(hz), bar = text => text.split(' ');
  /* each song: speed, eight bars of chords, and two eight-bar tunes in eighth notes ('.' rest, '-' hold on) */
  const song = (bpm, drums, chords, a_, b_) => ({ eighth: 30 / bpm, drums, chords: chords.map(chord), a: a_.map(bar), b: b_.map(bar) });
  const SONGS = {
    /* the title: setting off */
    menu: song(108, 1, ['C4 E4 G4', 'G3 B3 D4', 'A3 C4 E4', 'F3 A3 C4', 'C4 E4 G4', 'E3 G3 B3', 'F3 A3 C4', 'G3 B3 D4'],
      ['G4 - C5 - E5 - D5 C5', 'D5 - - B4 G4 - . .', 'A4 - C5 - E5 - G5 E5', 'F5 - - E5 C5 - . .', 'G5 - E5 - C5 - D5 E5', 'G5 - - E5 B4 - . .', 'A4 C5 F5 - E5 - D5 C5', 'D5 - - - . . G4 .'],
      ['E5 - E5 F5 G5 - C5 .', 'D5 - D5 E5 D5 - B4 .', 'C5 - C5 D5 E5 - A4 .', 'A4 - F4 A4 C5 - . .', 'E5 - G5 - C6 - B5 G5', 'E5 - - G5 B4 - . .', 'F5 - A5 - G5 F5 E5 D5', 'E5 - D5 - C5 - - .']),
    /* green caverns: a sunny stroll */
    sunny: song(116, 1, ['F3 A3 C4', 'C4 E4 G4', 'D3 F3 A3', 'A#3 D4 F4', 'F3 A3 C4', 'A3 C4 E4', 'A#3 D4 F4', 'C4 E4 G4'],
      ['A4 . C5 A4 F4 . G4 A4', 'G4 - - E4 C4 - . .', 'F4 . A4 D5 C5 . A4 F4', 'D5 - - C5 A#4 - . .', 'C5 . F5 E5 C5 . A4 C5', 'E5 - - C5 A4 - . .', 'D5 . F5 D5 A#4 . D5 F5', 'E5 - D5 - C5 - . .'],
      ['F5 - C5 . A4 - C5 .', 'E5 - C5 . G4 - . .', 'D5 E5 F5 - A5 - F5 D5', 'F5 - - D5 A#4 - . .', 'A5 - F5 . C5 - F5 .', 'A5 - E5 . C5 - . .', 'A#4 C5 D5 F5 A#5 - A5 G5', 'F5 - - - . . C5 .']),
    /* the dark rocky ones: slower, strange and quiet */
    cool: song(84, 0, ['A3 C4 E4', 'A3 C4 E4', 'F3 A3 C4', 'G3 B3 D4', 'A3 C4 E4', 'C4 E4 G4', 'D3 F3 A3', 'E3 G#3 B3'],
      ['E5 - - - A4 - B4 -', 'C5 - - - . . . .', 'A4 - - C5 F5 - E5 -', 'D5 - - - B4 - . .', 'E5 - - - A5 - G5 -', 'E5 - - - C5 - . .', 'D5 - F5 - E5 - D5 -', 'B4 - - - G#4 - . .'],
      ['. . A4 - E5 - D5 -', 'C5 - B4 - A4 - . .', '. . C5 - A5 - G5 -', 'F5 - E5 - D5 - . .', '. . E5 - C6 - B5 -', 'G5 - - - E5 - . .', 'F5 - E5 - D5 - C5 -', 'B4 - - - - - . .']),
    /* lava and long drops: fast and tense */
    hot: song(138, 2, ['D3 F3 A3', 'D3 F3 A3', 'A#2 D3 F3', 'C3 E3 G3', 'D3 F3 A3', 'F3 A3 C4', 'G3 A#3 D4', 'A3 C#4 E4'],
      ['D5 . D5 F5 A5 - F5 .', 'D5 . D5 E5 F5 E5 D5 .', 'A#4 . D5 F5 A#5 - A5 F5', 'G5 - E5 . C5 - . .', 'D5 . A5 . G5 F5 E5 D5', 'C5 . F5 . A5 - C6 A5', 'A#5 - A5 G5 D5 - G5 -', 'A5 - - E5 C#5 - . .'],
      ['A5 - - G5 F5 - D5 .', 'F5 - - E5 D5 - A4 .', 'D5 E5 F5 G5 A#5 - A5 -', 'G5 - - E5 C6 - . .', 'A5 . A5 . D6 - A5 .', 'C6 - A5 . F5 - A5 .', 'G5 A5 A#5 A5 G5 F5 E5 D5', 'E5 - C#5 - A4 - . .'])
  };
  const bus = ac.createGain(); bus.gain.value = 0.55; bus.connect(out);
  /* the lead is a square wave with its sharp edges rounded off */
  const mellow = ac.createBiquadFilter(); mellow.type = 'lowpass'; mellow.frequency.value = 2600; mellow.connect(bus);
  /* a little echo, so the notes ring round the cave */
  const echo = ac.createDelay(1), back = ac.createGain(), soft = ac.createBiquadFilter(); echo.delayTime.value = 0.37; back.gain.value = 0.36; soft.type = 'lowpass'; soft.frequency.value = 2400;
  echo.connect(soft); soft.connect(back); back.connect(echo); echo.connect(bus);
  function note(f, at, len, vol, type, attack, wet) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0008, at + len);
    o.connect(g); g.connect(bus); if (wet) g.connect(echo); o.start(at); o.stop(at + len + 0.1);
  }
  /* loops of filtered noise for air, water and lava: turned up and down as you move about */
  const buf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = buf.getChannelData(0); { let last = 0; for (let i = 0; i < d.length; i++) { last = last * 0.62 + (Math.random() * 2 - 1) * 0.38; d[i] = last; } }
  const loop = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(0, Math.random() * 2); return { g, f }; };
  const air = loop('lowpass', 320, 0.7), water = loop('bandpass', 1500, 0.6), lava = loop('lowpass', 130, 4);
  function hit(kind, at, vol) {
    if (kind === 'kick') { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.12); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0008, at + 0.16); o.connect(g); g.connect(bus); o.start(at); o.stop(at + 0.2); return; }
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), len = kind === 'snare' ? 0.13 : 0.04;
    src.buffer = buf; f.type = 'highpass'; f.frequency.value = kind === 'snare' ? 1400 : 5200; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0008, at + len); src.connect(f); f.connect(g); g.connect(bus); src.start(at, Math.random() * 2, len + 0.02);
  }
  function voice(f, at, len, vol) {          /* the singing lead: held notes shimmer a little */
    const o = ac.createOscillator(), twin = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; twin.type = 'triangle'; o.frequency.value = f; twin.frequency.value = f * 1.004;
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.015); g.gain.setTargetAtTime(vol * 0.6, at + 0.03, 0.12); g.gain.setTargetAtTime(0.0001, at + len, 0.06);
    o.connect(g); twin.connect(g); g.connect(mellow); g.connect(echo); o.start(at); twin.start(at); o.stop(at + len + 0.4); twin.stop(at + len + 0.4);
  }
  let next = 0, step = 0, mood = '', chirp = 3;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  /* the order of a song: two bars to settle, tune A, tune B, tune A, then a breather */
  const FORM = [null, null].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => ['a', i]), [0, 1, 2, 3, 4, 5, 6, 7].map(i => ['b', i]), [0, 1, 2, 3, 4, 5, 6, 7].map(i => ['a', i]), [null, null, null, null]);
  function play(S, n, at) {
    const beat = n % 8, turn = Math.floor(n / 8) % FORM.length, part = FORM[turn], c = S.chords[(part ? part[1] : turn % 8)], e = S.eighth;
    if (beat === 0) for (const f of c) note(f, at, e * 8.5, 0.018, 'sine', 0.25);
    /* bass: root, fifth and back, bouncing */
    const low = c[0] / 2;
    if (beat === 0 || beat === 3 || beat === 4) note(low, at, e * (beat === 0 ? 2.4 : 1), 0.085, 'triangle', 0.008);
    if (beat === 6) note(low * 1.5, at, e * 1.6, 0.06, 'triangle', 0.008);
    /* plucked chord notes running up and down */
    note(c[[0, 1, 2, 1, 0, 1, 2, 1][beat]] * (beat > 3 ? 2 : 1), at, e * 2.2, beat % 2 ? 0.016 : 0.028, 'triangle', 0.006, true);
    if (S.drums && turn > 0) {
      if (beat === 0 || beat === 4 || (S.drums > 1 && beat === 3)) hit('kick', at, 0.16);
      if (beat === 2 || beat === 6) hit('snare', at, 0.05);
      if (S.drums > 1 || beat % 2 === 1) hit('hat', at, 0.022);
    }
    if (part) {
      const row = S[part[0]][part[1]], name = row[beat];
      if (name !== '.' && name !== '-') { let long = 1; while (beat + long < 8 && row[beat + long] === '-') long++; voice(hz(name), at, e * long * 0.92, 0.032); }
    }
  }
  function update(dt, where) {
    if (ac.state !== 'running') return;
    const name = SONGS[where.mood] ? where.mood : 'sunny'; if (name !== mood) { mood = name; step = 0; }
    const S = SONGS[mood], now = ac.currentTime; if (next < now) next = now + 0.05;
    while (next < now + 0.3) { play(S, step, next); next += S.eighth; step++; }
    const k = Math.min(1, dt * 1.5), to = (l, v) => { l.g.gain.value += (v - l.g.gain.value) * k; };
    to(air, where.under ? 0.02 : 0.1); air.f.frequency.value = 260 + Math.sin(now * 0.21) * 110;
    to(water, where.under ? 0 : where.water * 0.075); water.f.frequency.value = 1300 + Math.sin(now * 2.7) * 300 + Math.sin(now * 7.3) * 180;
    to(lava, where.lava ? 0.5 : 0); if (where.lava && Math.random() < dt * 3) note(70 + Math.random() * 60, now, 0.18, 0.12, 'sine', 0.01);
    /* the cave is full of things calling: birds, frogs, crickets and now and then a whoop, all over each other */
    chirp -= dt; if (chirp <= 0) {
      chirp = 0.5 + Math.random() * 1.6;
      const birds = () => { for (let i = 0; i < 2 + Math.floor(Math.random() * 4); i++) { const f = 2000 + Math.random() * 1600; note(f, now + i * 0.11, 0.09, 0.04, 'sine', 0.01, true); note(f * 1.3, now + i * 0.11 + 0.04, 0.07, 0.026, 'sine', 0.01); } };
      const frogs = () => { const f = 130 + Math.random() * 90; for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) note(f - i * 6, now + i * 0.12, 0.11, 0.085, 'sawtooth', 0.01); };
      const crickets = () => { const f = 3800 + Math.random() * 700; for (let i = 0; i < 9; i++) note(f, now + i * 0.055 + (i > 4 ? 0.12 : 0), 0.035, 0.016, 'square', 0.004); };
      const whoop = () => { const f = 480 + Math.random() * 300; for (let i = 0; i < 3; i++) { note(f + i * 90, now + i * 0.2, 0.17, 0.035, 'triangle', 0.03, true); } };
      const chime = () => { const f = 1500 + Math.random() * 900; note(f, now, 2.2, 0.03, 'sine', 0.01, true); note(f * 1.5, now + 0.09, 1.8, 0.018, 'sine', 0.01, true); };
      const drip = () => { note(900 + Math.random() * 700, now, 0.14, 0.07, 'sine', 0.004, true); };
      if (!where.under) pick(where.mood === 'hot' ? [drip, whoop, crickets] : where.mood === 'cool' ? [frogs, frogs, crickets, birds, chime, drip, whoop] : [birds, birds, birds, frogs, frogs, crickets, crickets, whoop, drip])();
    }
  }
  return { update, SONGS };
};
})(this);
