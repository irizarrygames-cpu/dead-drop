/* Banana Scramble: the menu, your chimp, badges, records, settings, pause. Saved on this device only */
window.BS = (() => {
'use strict';
const $ = id => document.getElementById(id);
const FURS = [['CHESTNUT', [0.34, 0.17, 0.055], [0.77, 0.52, 0.22]], ['MIDNIGHT', [0.16, 0.14, 0.17], [0.6, 0.5, 0.42]], ['GINGER', [0.6, 0.34, 0.1], [0.95, 0.72, 0.4]], ['STONE', [0.42, 0.42, 0.46], [0.8, 0.7, 0.6]], ['SNOWY', [0.8, 0.76, 0.68], [0.96, 0.74, 0.58]], ['CHERRY', [0.45, 0.13, 0.08], [0.85, 0.55, 0.32]], ['BLUEBERRY', [0.14, 0.2, 0.46], [0.66, 0.66, 0.86]], ['BUBBLEGUM', [0.82, 0.34, 0.56], [0.98, 0.78, 0.72]], ['LIME', [0.24, 0.46, 0.14], [0.82, 0.82, 0.42]], ['GOLDEN', [0.86, 0.6, 0.05], [1, 0.86, 0.45]]];
const PANTS = [['NAVY', [0.11, 0.12, 0.19]], ['RED', [0.8, 0.12, 0.1]], ['BLUE', [0.08, 0.35, 0.8]], ['GREEN', [0.1, 0.55, 0.2]], ['ORANGE', [0.9, 0.5, 0.05]], ['PURPLE', [0.5, 0.12, 0.65]], ['TEAL', [0.05, 0.55, 0.6]], ['PINK', [0.9, 0.3, 0.55]]];
/* name, how many badges it takes */
const HATS = [['NOTHING', 0], ['SCOUT CAP', 0], ['HEADBAND', 1], ['PARTY HAT', 3], ['FLOWER', 5], ['BEANIE', 7], ['BANANA HAT', 9], ['PROPELLER', 11], ['VIKING', 13], ['CROWN', 15], ['HALO', 18]];
const LEVELS = [['EASY', 'slow chimps, gentle shoving'], ['NORMAL', 'about five minutes to the top'], ['HARD', 'quick chimps who push a lot']];
/* id, name, what to do */
const BADGES = [
  ['first', 'First Steps', 'Climb 40 m'], ['red', 'Second Camp', 'Reach the second zone'], ['black', 'Third Camp', 'Reach the third zone'], ['frost', 'High Camp', 'Reach the top zone'],
  ['win', 'Top Banana', 'Eat the banana'], ['fast', 'Lightning Paws', 'Win in under 4 minutes'], ['hard', 'No Mercy', 'Win on hard'], ['daily', 'Early Bird', "Win on today's mountain"], ['clean', 'Sure Footed', 'Win without falling 25 m'],
  ['push', 'Shover', 'Knock 3 chimps off in one match'], ['bully', 'Public Menace', 'Knock off 50 chimps, all told'], ['fall', 'Long Way Down', 'Fall 100 m'], ['icarus', 'Icarus', 'Fall 180 m'],
  ['armed', 'Armed and Silly', 'Use 5 items in one match'], ['boom', 'Demolition', 'Knock off 3 with one bomb'], ['peel', 'Slippery Customer', 'Someone slips on your peel'], ['rope', 'Line Dancer', 'Use a rope shot'],
  ['collect', 'Collector', 'Pick up all 13 kinds of item'], ['regular', 'Regular', 'Play 10 matches'], ['climber', 'Marathon', 'Climb 5,000 m, all told']];
const FRESH = () => ({ v: 1, who: Math.random() * 25 | 0, fur: 0, pants: 0, hat: 1, level: 1, daily: true, seen: false, badges: {}, found: {}, stats: { matches: 0, wins: 0, best: 0, fastest: 0, pushes: 0, falls: 0, longest: 0, climbed: 0 } });
let data = FRESH();
try { const v = JSON.parse(localStorage.getItem('bs_save')); if (v && typeof v === 'object') { const d = FRESH(); for (const k of ['fur', 'pants', 'hat', 'level', 'who']) if (Number.isInteger(v[k]) && v[k] >= 0 && v[k] < 20) d[k] = v[k]; d.daily = v.daily !== false; d.seen = !!v.seen; if (v.badges) for (const [id] of BADGES) if (v.badges[id]) d.badges[id] = 1; if (v.found) for (const k of Object.keys(v.found).slice(0, 16)) d.found[k] = 1; if (v.stats) for (const k in d.stats) if (Number.isFinite(v.stats[k]) && v.stats[k] >= 0) d.stats[k] = v.stats[k]; data = d; } } catch (e) { /* storage blocked */ }
data.who %= 25; data.fur %= FURS.length; data.pants %= PANTS.length; data.hat %= HATS.length; data.level %= 3;
const save = () => { try { localStorage.setItem('bs_save', JSON.stringify(data)); } catch (e) { /* storage blocked */ } };
const count = () => Object.keys(data.badges).length;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const click = () => { try { wake(); beep(520, 780, 0.07, 'square', 0.05); } catch (e) { /* no sound */ } };
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* the stone, grass and wood that the buttons and boards are made of: little squares painted here */
(() => {
  const tile = (base, spread, top) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = 1 + (R() - 0.5) * spread; g.fillStyle = 'rgb(' + base.map(v => Math.min(255, v * k) | 0).join() + ')'; g.fillRect(x * 4, y * 4, 4, 4); }
    if (top) for (let x = 0; x < 16; x++) { const h = 2 + (R() * 3 | 0); for (let y = 0; y < h; y++) { const k = 1 + (R() - 0.5) * 0.3; g.fillStyle = 'rgb(' + top.map(v => Math.min(255, v * k) | 0).join() + ')'; g.fillRect(x * 4, y * 4, 4, 4); } }
    return 'url(' + c.toDataURL() + ')'; };
  const set = (name, v) => document.documentElement.style.setProperty(name, v);
  set('--stone', tile([96, 90, 110], 0.34)); set('--wood', tile([172, 108, 30], 0.3)); set('--grass', tile([112, 76, 42], 0.35, [62, 158, 52])); set('--water', tile([38, 100, 150], 0.3)); set('--paper', tile([52, 46, 68], 0.22));
})();
/* ---------- this match ---------- */
let run = null;
function begin() { $('again').textContent = 'CLIMB AGAIN'; run = { pushes: 0, used: 0, biggest: 0, boomAt: -9, booms: 0, earned: [], best: 0, daily: data.daily, level: data.level }; }
const waiting = [];
function toast(title, text) { if ($('toasts').children.length >= 3) { waiting.push([title, text]); return; } const d = document.createElement('div'); d.innerHTML = '<b></b><span></span>'; d.firstChild.textContent = title; d.lastChild.textContent = text; $('toasts').appendChild(d); setTimeout(() => { d.remove(); const n = waiting.shift(); if (n) toast(...n); }, 3200); }
function award(id) {
  if (data.badges[id]) return; const b = BADGES.find(x => x[0] === id); if (!b) return;
  data.badges[id] = 1; save(); if (run) run.earned.push(b[1]); toast('BADGE: ' + b[1].toUpperCase(), b[2]); [660, 880, 1320].forEach((f, i) => setTimeout(() => beep(f, f, 0.14, 'square', 0.07), i * 90));
  const hat = HATS.find(h => h[1] === count()); if (hat) setTimeout(() => toast('NEW HAT', hat[0] + ' is in MY CHIMP'), 700);
}
/* what happens in a match comes through here */
function on(e, M) {
  if (!run) return; const me = M.chimps[0], s = data.stats;
  if (e.k === 'height') { run.best = Math.max(run.best, e.y); if (e.y >= 40) award('first'); if (e.y >= 80) award('red'); if (e.y >= 160) award('black'); if (e.y >= 240) award('frost'); }
  else if (e.k === 'bonk' && e.by === 0 && e.who !== 0) { run.pushes++; s.pushes++; if (run.pushes >= 3) award('push'); if (s.pushes >= 50) award('bully'); if (M.t - run.boomAt < 0.05) { if (++run.booms >= 3) award('boom'); } if (e.peel) award('peel'); }
  else if (e.k === 'boom' && e.by === 0) { run.boomAt = M.t; run.booms = 0; }
  else if (e.k === 'use' && e.who === 0) { if (++run.used >= 5) award('armed'); if (e.type === 'rope') award('rope'); }
  else if (e.k === 'got' && e.who === 0) { data.found[e.type] = 1; if (Object.keys(data.found).length >= 13) award('collect'); }
  else if (e.k === 'fell' && e.who === 0) { s.falls++; run.biggest = Math.max(run.biggest, e.metres); s.longest = Math.max(s.longest, e.metres); if (e.metres >= 100) award('fall'); if (e.metres >= 180) award('icarus'); }
}
/* the match is over: put it in the records */
function end(result) {
  if (!run) return; const s = data.stats;
  s.matches++; s.best = Math.max(s.best, Math.round(result.best)); s.climbed += Math.round(result.climbed);
  if (result.won) { s.wins++; if (!s.fastest || result.time < s.fastest) s.fastest = Math.round(result.time); award('win'); if (result.time < 240) award('fast'); if (run.level === 2) award('hard'); if (run.daily) award('daily'); if (run.biggest < 25) award('clean'); }
  if (s.matches >= 10) award('regular'); if (s.climbed >= 5000) award('climber');
  save();
  const rows = [['YOUR BEST HEIGHT', Math.round(result.best) + ' m'], ['CHIMPS KNOCKED OFF', run.pushes], ['LONGEST FALL', run.biggest ? run.biggest + ' m' : 'none'], ['ITEMS USED', run.used], ['BADGES EARNED', run.earned.length ? run.earned.join(', ') : 'none this time']];
  const box = $('endrows'); box.textContent = ''; for (const [a, b] of rows) { const d = document.createElement('div'); d.innerHTML = '<span></span><b></b>'; d.firstChild.textContent = a; d.lastChild.textContent = b; box.appendChild(d); }
  run = null;
}

/* ---------- screens ---------- */
let page = '';
const el = (tag, cls, text) => { const d = document.createElement(tag); if (cls) d.className = cls; if (text !== undefined) d.textContent = text; return d; };
const button = (text, cls, fn) => { const b = el('button', cls, text); b.addEventListener('click', e => { e.stopPropagation(); click(); fn(b); }); return b; };
function show(name) {
  page = name; const m = $('menu'); m.textContent = ''; m.className = name ? 'on p-' + name : ''; if (!name) return;
  PAGES[name](m);
}
const panel = (m, title) => { const p = el('div', 'panel'); p.appendChild(el('h2', '', title)); m.appendChild(p); return p; };
const back = (p, to) => p.appendChild(button('BACK', 'go small', () => show(to || 'home')));
const TIPS = ['Vines and ropes climb faster.', 'Open the chests: there is one on many a boulder.', 'You can climb bare rock anywhere. Mind your stamina.', 'Jump off with a glider and fly where you face.', 'Suitcases on far boulders hold good things.', 'Hop on a red mushroom to spring up a whole face.', 'A balloon saves you from the longest fall.', 'Rest at a campfire: your push comes back and there is a present.', 'When the wind warns you, get against the rock.', 'Stand clear of a smoking vent.', 'The top is icy. Slow down before the edge.', 'A shield shrugs off pushes, clubs and bombs.', 'Drop banana peels behind you on a narrow ledge.', 'There is no path. Pick your own way up.'];
function loading(on) { const b = $('building'); b.style.display = on ? 'flex' : 'none'; if (on) { b.innerHTML = 'BUILDING THE MOUNTAIN...<small></small>'; b.lastChild.textContent = TIPS[Math.random() * TIPS.length | 0]; } }
function play() {
  show(''); wake(); loading(true);
  setTimeout(() => { try { begin(); GAME.start({ seed: data.daily ? today() : 1 + (Math.random() * 1e6 | 0), level: data.level }); if (window.Music) Music.mood('play'); } finally { loading(false); } }, 60);
}
function home(then) {
  loading(true);
  setTimeout(() => { try { GAME.attract(today()); } finally { loading(false); } if (window.Music) Music.mood('menu'); show(then || 'home'); }, 60);
}
const PAGES = {
  home: m => {
    const logo = el('div', 'logo'); logo.appendChild(el('span', '', 'BANANA')); logo.appendChild(el('span', '', 'SCRAMBLE')); m.appendChild(logo);
    const col = el('div', 'col');
    col.appendChild(button('CLIMB!', 'go big', () => { if (Party.on) show('friends'); else if (!data.seen) { data.seen = true; save(); show('how'); } else play(); }));
    col.appendChild(button(Party.on ? 'YOUR ROOM: ' + Party.code : 'PLAY WITH FRIENDS', 'go friends', () => show('friends')));
    const pick = el('div', 'row');
    pick.appendChild(button(data.daily ? "TODAY'S MOUNTAIN" : 'RANDOM MOUNTAIN', 'go alt', () => { data.daily = !data.daily; save(); show('home'); }));
    pick.appendChild(button(LEVELS[data.level][0], 'go alt', () => { data.level = (data.level + 1) % 3; save(); show('home'); }));
    col.appendChild(pick); col.appendChild(el('p', 'hint', LEVELS[data.level][1]));
    const grid = el('div', 'grid');
    for (const [t, to] of [['MY CHIMP', 'chimp'], ['BADGES ' + count() + '/' + BADGES.length, 'badges'], ['RECORDS', 'records'], ['HOW TO PLAY', 'how'], ['SETTINGS', 'settings']]) grid.appendChild(button(t, 'go small', () => show(to)));
    col.appendChild(grid); m.appendChild(col);
  },
  friends: m => {
    const p = panel(m, 'PLAY WITH FRIENDS');
    if (!Party.on) {
      p.appendChild(el('p', 'hint', 'Up to 4 friends on the same mountain, with computer chimps making up the 100. Only people you give your code to can join. No chat.'));
      const who = el('div', 'pick'); who.appendChild(el('b', '', 'YOUR NAME')); const step = d => { data.who = (data.who + d + 25) % 25; save(); show('friends'); }; who.appendChild(button('<', 'go arrow', () => step(-1))); who.appendChild(el('span', '', name())); who.appendChild(button('>', 'go arrow', () => step(1))); p.appendChild(who);
      p.appendChild(button('MAKE A ROOM', 'go big', () => open(true)));
      const row = el('div', 'pick'), i = el('input', 'code'); i.maxLength = 5; i.placeholder = 'CODE'; i.autocomplete = 'off'; i.spellcheck = false; i.value = typed; i.addEventListener('input', () => { i.value = typed = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); }); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') open(false); }); row.appendChild(i); row.appendChild(button('JOIN', 'go', () => open(false))); p.appendChild(row);
    } else {
      p.appendChild(el('p', 'hint', Party.host ? 'Give your friends this code' : 'You are in the room'));
      p.appendChild(el('div', 'roomcode', Party.code));
      const list = Party.host ? Party.members() : Party.others.length ? Party.others : Party.members();
      for (const q of list) { const d = el('div', 'line'); d.appendChild(el('span', '', Friends.safeName(q.name) + (q.id === Party.me ? ' (you)' : ''))); d.appendChild(el('b', '', q.id === (Party.host ? Party.me : Party.hostId) ? 'runs the room' : 'ready')); p.appendChild(d); }
      if (Party.host) p.appendChild(button('CLIMB!', 'go big', () => playTogether()));
      else p.appendChild(el('p', 'hint', 'Waiting for your friend to press CLIMB...'));
    }
    if (roomNote) p.appendChild(el('p', 'hint note', roomNote));
    p.appendChild(button(Party.on ? 'LEAVE ROOM' : 'BACK', 'go small', () => { if (Party.on) { Party.leave(); roomNote = ''; show('friends'); } else show('home'); }));
  },
  chimp: m => {
    const p = panel(m, 'MY CHIMP');
    const row = (label, list, key, locked) => { const r = el('div', 'pick'); r.appendChild(el('b', '', label));
      const step = d => { let v = data[key]; for (let i = 0; i < list.length; i++) { v = (v + d + list.length) % list.length; if (!locked || !locked(v)) break; } data[key] = v; save(); show('chimp'); };
      r.appendChild(button('<', 'go arrow', () => step(-1))); r.appendChild(el('span', '', list[data[key]][0])); r.appendChild(button('>', 'go arrow', () => step(1))); p.appendChild(r); };
    row('FUR', FURS, 'fur'); row('SHORTS', PANTS, 'pants'); row('HAT', HATS, 'hat', i => HATS[i][1] > count());
    const next = HATS.find(h => h[1] > count()); p.appendChild(el('p', 'hint', next ? 'Next hat: ' + next[0] + ' at ' + next[1] + ' badges (you have ' + count() + ')' : 'You have every hat.'));
    back(p);
  },
  badges: m => {
    const p = panel(m, 'BADGES ' + count() + '/' + BADGES.length), g = el('div', 'badges');
    for (const [id, name, how] of BADGES) { const d = el('div', data.badges[id] ? 'got' : ''); d.appendChild(el('i', '', data.badges[id] ? '★' : '?')); d.appendChild(el('b', '', name)); d.appendChild(el('span', '', how)); g.appendChild(d); }
    p.appendChild(g); back(p);
  },
  records: m => {
    const p = panel(m, 'RECORDS'), s = data.stats;
    for (const [a, b] of [['MATCHES', s.matches], ['BANANAS EATEN', s.wins], ['HIGHEST CLIMB', s.best + ' m'], ['FASTEST WIN', s.fastest ? clock(s.fastest) : '-'], ['CHIMPS KNOCKED OFF', s.pushes], ['FALLS', s.falls], ['LONGEST FALL', s.longest + ' m'], ['METRES CLIMBED', s.climbed]]) { const d = el('div', 'line'); d.appendChild(el('span', '', a)); d.appendChild(el('b', '', String(b))); p.appendChild(d); }
    back(p);
  },
  how: m => {
    const p = panel(m, 'HOW TO PLAY'), touch = document.body.classList.contains('touch');
    for (const t of ['100 chimps. One mountain. One banana on the very tip. First one up eats it.', 'Cliffs, shelves and boulders in four zones. Gold rock gives your breath back, moss is fast, cracked rock breaks. Chimps will grab your legs and throw coconuts.', 'Climb ANYTHING: push into any rock, tree or the mountain itself. Watch your stamina: stand somewhere to get it back.', 'PUSH every 15 seconds. Grab items on the way and use them on whoever is ahead.', 'There is no net. Fall off and you can go all the way to the bottom.']) p.appendChild(el('p', '', t));
    p.appendChild(el('p', 'keys', touch ? 'Stick to move (push far to sprint) · JUMP · PUSH · USE · drag to look' : 'WASD move · SHIFT sprint · SPACE jump · CLICK or F push · E use item · T show off · mouse to look · V camera · ESC pause. A game controller works too.'));
    p.appendChild(button("LET'S GO", 'go big', () => { if (Party.on) show('friends'); else play(); })); back(p);
  },
  settings: m => {
    const p = panel(m, 'SETTINGS'), back2 = run ? 'pause' : 'home';
    const slide = (label, key, lo, hi) => { const r = el('div', 'pick'); r.appendChild(el('b', '', label)); const i = el('input'); i.type = 'range'; i.min = lo; i.max = hi; i.step = 0.05; i.value = Settings.get(key); i.addEventListener('input', () => { Settings.set(key, +i.value); if (window.Music) Music.volume(); }); r.appendChild(i); p.appendChild(r); };
    slide('MUSIC', 'music', 0, 1); slide('SOUNDS', 'sfx', 0, 1); slide('LOOK SPEED', 'sens', 0.5, 2.5);
    const q = Settings.get('lite') ? 0 : Settings.get('low') ? 1 : Settings.get('sharp') ? 3 : 2;
    const r = el('div', 'pick'); r.appendChild(el('b', '', 'PICTURE')); r.appendChild(button(['LIGHTEST', 'FAST', 'NICE', 'SHARPEST'][q], 'go alt', () => { const n = (q + 1) % 4; Settings.set('lite', n === 0); Settings.set('low', n === 1); Settings.set('sharp', n === 3); show('settings'); })); p.appendChild(r);
    if (document.documentElement.requestFullscreen) p.appendChild(button(document.fullscreenElement ? 'LEAVE FULL SCREEN' : 'FULL SCREEN', 'go alt', () => { const done = () => setTimeout(() => { if (page === 'settings') show('settings'); }, 200); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(done, done); }));
    const a = el('a', 'privacy', 'Privacy'); a.href = 'privacy.html'; a.target = '_blank'; a.rel = 'noopener'; p.appendChild(a);
    back(p, back2);
  },
  pause: m => {
    const p = panel(m, 'PAUSED');
    p.appendChild(button('KEEP CLIMBING', 'go big', () => resume()));
    p.appendChild(button('SETTINGS', 'go small', () => show('settings')));
    if (!Party.on) p.appendChild(button('START OVER', 'go small', () => { run = null; GAME.pause(false); play(); }));
    p.appendChild(button(Party.on ? 'LEAVE AND GO TO MENU' : 'MAIN MENU', 'go small', () => { run = null; GAME.pause(false); Party.leave(); home(); }));
  }
};
/* ---------- rooms ---------- */
let typed = '', roomNote = '', busy = false;
const name = () => Friends.PLAIN[data.who % Friends.PLAIN.length];
function open(host) {
  if (busy) return; if (!host && typed.length !== 5) { roomNote = 'A code is 5 letters'; show('friends'); return; }
  busy = true; roomNote = 'Connecting...'; show('friends'); wake();
  looks.clear(); (host ? Party.create() : Party.join(typed)).then(() => { busy = false; roomNote = ''; if (page === 'friends') show('friends'); if (!host) { const tell = n => { if (!Party.on) return; if (Party.hostId) Party.send({ t: 'look', look: look() }); else if (n < 20) setTimeout(() => tell(n + 1), 400); }; tell(0); } }).catch(e => { busy = false; Party.leave(); roomNote = (e && e.message) || 'Could not connect'; if (page === 'friends') show('friends'); });
}
/* the host starts a match for everyone in the room */
function playTogether() {
  if (!Party.on || !Party.host) return;
  const seed = data.daily ? today() : 1 + (Math.random() * 1e6 | 0), others = Party.members().slice(1), names = [name(), 'Friend', 'Friend', 'Friend'], ids = {};
  const wear = [look(), null, null, null];
  others.forEach((q, i) => { ids[q.id] = i + 1; names[i + 1] = Friends.safeName(q.name); wear[i + 1] = BS.looks.get(q.id) || [0, 0, 0]; });
  show(''); loading(true);
  setTimeout(() => { try { const spots = GAME.spots(seed); for (const q of others) Party.send({ t: 'start', seed, level: data.level, j: ids[q.id], names, spots, looks: wear }, q.id); begin(); run.daily = data.daily; GAME.start({ seed, level: data.level, together: { host: true, j: 0, ids, names, spots, looks: wear } }); if (window.Music) Music.mood('play'); } finally { loading(false); } }, 80);
}
function started(d) {
  if (!Number.isFinite(d.seed) || !Array.isArray(d.spots) || !Array.isArray(d.names) || !(d.j >= 1 && d.j <= 3)) return;
  show(''); loading(true); $('end').style.display = 'none';
  setTimeout(() => { try { begin(); run.level = d.level | 0; run.daily = d.seed === today(); const spots = d.spots.slice(0, 4).map(a => [+a[0] || 0, +a[1] || 0, +a[2] || 0]); GAME.start({ seed: d.seed | 0, level: d.level | 0, together: { host: false, j: d.j | 0, names: d.names.slice(0, 4), spots, looks: Array.isArray(d.looks) ? d.looks.slice(0, 4).map(l => (Array.isArray(l) ? l.slice(0, 3).map(v => v | 0) : null)) : [] } }); if (window.Music) Music.mood('play'); } finally { loading(false); } }, 80);
}
Party.onChange = () => { if (page === 'friends') show('friends'); };
Party.onMessage = (d, from) => { if (!Party.host && d.t === 'start') { started(d); return; } if (d.t === 'look') { if (Party.host && Array.isArray(d.look)) looks.set(from, d.look.slice(0, 3).map(v => v | 0)); return; } GAME.hear(d, from); if (d.t === 'joined' || d.t === 'left') { if (page === 'friends') show('friends'); if (d.t === 'left' && GAME.playing) toast('A FRIEND LEFT', 'A computer chimp took over'); } };
Party.onEnd = why => { GAME.lostHost(); run = null; roomNote = why || 'The room closed'; if ($('end')) $('end').style.display = 'none'; if (GAME.inMenu) { if (page) show('friends'); } else home('friends'); };
function pause() { if (!GAME.playing || page) return; GAME.pause(true); if (document.pointerLockElement) document.exitPointerLock(); show('pause'); }
function resume() { show(''); GAME.pause(false); if (!('ontouchstart' in window)) { const c = $('c'); if (c.requestPointerLock) { const r = c.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } } }
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (page === 'pause') resume(); else if (!page) pause(); else if (page !== 'home') show(run ? 'pause' : 'home'); e.preventDefault(); } });
let locked = false;
document.addEventListener('pointerlockchange', () => { const now = !!document.pointerLockElement; if (locked && !now) pause(); locked = now; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
/* a phone turned upright is covered by the 'turn sideways' notice: stop the race meanwhile */
addEventListener('resize', () => { if (matchMedia('(orientation:portrait) and (pointer:coarse)').matches) pause(); });
addEventListener('DOMContentLoaded', () => {
  $('again').addEventListener('click', () => { click(); if (Party.on && !Party.host) { $('again').textContent = 'WAITING FOR YOUR FRIEND...'; return; } $('end').style.display = 'none'; if (Party.on) playTogether(); else play(); });
  $('tomenu').addEventListener('click', () => { click(); $('end').style.display = 'none'; home(); });          /* the room stays open */
  $('pausebtn').addEventListener('click', e => { e.preventDefault(); pause(); });
  home();
});
/* the music can only start once the page has been touched */
addEventListener('pointerdown', () => wake(), { once: true });
const look = () => [data.fur, data.pants, HATS[data.hat][1] <= count() ? data.hat : 0];
/* the colours for a friend's choice, checked, since it came from outside */
const lookOf = l => { const n = (v, m) => (Number.isInteger(v) && v >= 0 && v < m ? v : 0), f = FURS[n(l[0], FURS.length)]; return { fur: f[1], tan: f[2], pants: PANTS[n(l[1], PANTS.length)][1], hat: n(l[2], HATS.length) }; };
const looks = new Map();
return { lookOf, look, looks, on, end, show, play, home, pause, resume, name, playTogether, get data() { return data; }, get page() { return page; }, FURS, PANTS, HATS, BADGES, today, me: () => ({ fur: FURS[data.fur][1], tan: FURS[data.fur][2], pants: PANTS[data.pants][1], hat: HATS[data.hat][1] <= count() ? data.hat : 0 }), height: (y, M) => on({ k: 'height', y }, M) };
})();
