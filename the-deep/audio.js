'use strict';
/* The Deep: the sound of the place. Calm music that is made up as it goes (soft plucked notes over slow warm chords),
   in a mood that follows where you are, and under it the cave itself: moving air, water, lava, little creatures. */
(function (root) {
root.DeepMusic = function (ac, out) {
  const hz = n => 220 * Math.pow(2, n / 12);
  /* each mood: the chords it drifts between (semitones from A) and the notes a tune may use */
  const MOODS = {
    menu: { chords: [[3, 7, 10, 15], [8, 12, 15, 19], [5, 8, 12, 17], [10, 14, 17, 22]], tune: [15, 17, 19, 22, 24, 27], beat: 0.46 },
    sunny: { chords: [[3, 7, 10, 14], [8, 12, 15, 19], [1, 5, 8, 12], [10, 14, 17, 20]], tune: [15, 17, 19, 22, 24, 26, 27], beat: 0.5 },
    cool: { chords: [[0, 3, 7, 10], [5, 8, 12, 15], [8, 12, 15, 19], [3, 7, 10, 14]], tune: [12, 15, 17, 19, 22, 24], beat: 0.62 },
    hot: { chords: [[0, 3, 7, 12], [-2, 2, 5, 10], [-4, 0, 3, 8], [-5, -1, 2, 7]], tune: [12, 14, 15, 19, 20, 24], beat: 0.56 }
  };
  const bus = ac.createGain(); bus.gain.value = 0.5; bus.connect(out);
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
  let next = 0, step = 0, bar = 0, mood = '', chirp = 3, phrase = 2;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function update(dt, where) {
    if (ac.state !== 'running') return;
    const M = MOODS[where.mood] || MOODS.sunny; if (where.mood !== mood) { mood = where.mood; step = 0; bar = 0; }
    const now = ac.currentTime; if (next < now) next = now + 0.05;
    while (next < now + 0.3) {
      const beat = step % 8, chord = M.chords[bar % M.chords.length];
      if (beat === 0) for (const [i, n] of chord.entries()) note(hz(n - 12), next + i * 0.05, M.beat * 9.5, i ? 0.022 : 0.045, 'sine', 1.1);
      /* a soft round bass under it, and a wooden tick that keeps the walk going */
      if (beat % 4 === 0) note(hz(chord[0] - 24), next, M.beat * 3.2, 0.06, 'sine', 0.05);
      if (beat === 6) note(hz(chord[2] - 24), next, M.beat * 1.6, 0.038, 'sine', 0.04);
      if (beat % 2 === 1 && mood !== 'cool') note(hz(chord[0] + 24), next, 0.07, 0.014, 'triangle', 0.003);
      /* a gentle plucked walk up the chord */
      if (beat % 2 === 0) note(hz(chord[(beat / 2) % chord.length]), next, 1.2, 0.035, 'triangle', 0.012, true);
      /* and now and then a little tune over the top */
      if (phrase > 0 && (beat === 1 || beat === 3 || beat === 6) && Math.random() < 0.8) note(hz(pick(M.tune)), next, 1.6, 0.042, 'sine', 0.015, true);
      next += M.beat; step++; if (step % 8 === 0) { bar++; phrase = bar % 4 < 2 ? 1 : Math.random() < 0.4 ? 1 : 0; }
    }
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
  return { update };
};
})(this);
