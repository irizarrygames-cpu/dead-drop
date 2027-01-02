/* CLUCKED UP! - main menu, pause menu, controller support and music */
(function () {
'use strict';
const K = window.CLUCK; if (!K) return;
const S = K.settings, Snd = K.Snd;
const query = new URLSearchParams(location.search);

/* ---------- saved settings ---------- */
let saved = {};
try { saved = JSON.parse(localStorage.getItem('cu_set')) || {}; } catch (e) { saved = {}; }
const HATS = [['none', 'NO HAT'], ['crown', 'CROWN'], ['wizard', 'WIZARD'], ['pirate', 'PIRATE'], ['cowboy', 'COWBOY'], ['viking', 'VIKING']];
const SKILLS = ['EASY', 'NORMAL', 'HARD'];
const prefs = { chaos: saved.chaos !== false, skill: saved.skill === 0 || saved.skill === 2 ? saved.skill : 1, hat: HATS.some(h => h[0] === saved.hat) ? saved.hat : 'none', skin: Math.max(0, Math.min(4, saved.skin | 0)), shake: saved.shake !== false, fancy: saved.fancy !== false, sound: saved.sound !== false, music: saved.music !== false };
const save = () => { try { localStorage.setItem('cu_set', JSON.stringify(prefs)); } catch (e) { /* private window: nothing to save to */ } };
function apply() {
  S.skill = prefs.skill; S.chaos = prefs.chaos; S.skin = prefs.skin; S.hat = prefs.hat; S.shake = prefs.shake; S.fancy = prefs.fancy;
  const on = prefs.sound && !query.has('mute');
  Snd.on = on; if (!on && Snd.ctx) Snd.ctx.suspend(); else if (on && Snd.ctx) Snd.ctx.resume();
}

/* ---------- the screens ---------- */
const SKINS = [['WHITE', '#fff6ee'], ['GOLDIE', '#ffc54a'], ['MIDNIGHT', '#676786'], ['BERRY', '#ffa0bb'], ['SKYE', '#a0d2ff']];
const ui = document.createElement('div'); ui.id = 'ui';
const word = (w, d) => '<span class="word">' + [...w].map((c, i) => `<i style="animation-delay:${(d + i * .07).toFixed(2)}s">${c}</i>`).join('') + '</span>';
ui.innerHTML = `
<div id="menu">
  <div class="logo" id="logo">${word('CLUCKED', 0)}${word('UP!', .55)}</div>
  <div class="tag" id="tag">FIGHT DIRTY. CLUCK LOUD.</div>
  <div class="col" id="main">
    <button class="btn big" data-a="play">PLAY</button>
    <button class="btn" data-a="online">PLAY WITH FRIENDS</button>
    <button class="btn" data-a="skins">MY CHICKEN</button>
    <button class="btn" data-a="how">HOW TO PLAY</button>
    <button class="btn" data-a="settings">SETTINGS</button>
  </div>
  <div class="hint" id="hint"></div>
</div>
<div id="veil" hidden><div class="panel" id="pause"><h2>PAUSED</h2>
  <button class="btn" data-a="resume">RESUME</button>
  <button class="btn" data-a="restart">RESTART</button>
  <button class="btn" data-a="settings">SETTINGS</button>
  <button class="btn" data-a="menu">MAIN MENU</button>
</div></div>
<div id="vote" hidden></div>
<div id="result" hidden></div>
<div id="count" hidden></div>
<div id="wipe"><span>CLUCK OFF!</span></div>`;
document.body.appendChild(ui);
const $ = id => ui.querySelector('#' + id);

const myLook = () => ({ c: prefs.skin, hat: prefs.hat });
let netNote = '';
const panels = {
  online: () => Net.role && Net.code ? `<h2>PARTY ${Net.code}</h2><div class="how">${Net.role === 'host' ? 'Tell your friends this code.' : Net.hostId ? 'Waiting for the host to start.' : 'Looking for the party...'}</div>
    <div class="party">${(Net.role === 'host' ? Net.players() : Net.list || []).map(p => `<span><i style="background:${SKINS[p.look.c][1]}"></i>${p.idx === (Net.role === 'host' ? 0 : Net.mine) ? 'YOU' : p.idx === 0 ? 'HOST' : 'FRIEND'}</span>`).join('')}</div>
    ${Net.role === 'host' ? `<button class="btn" data-a="nstart">PICK A MAP</button><button class="btn" data-a="ncopy">${netNote === 'copied' ? 'LINK COPIED!' : 'COPY INVITE LINK'}</button>` : ''}<button class="btn" data-a="nleave">LEAVE</button>`
    : `<h2>PLAY WITH FRIENDS</h2><button class="btn" data-a="nhost">START A PARTY</button><div class="how">or type a friend's code:</div><input id="code" maxlength="5" autocomplete="off" spellcheck="false" placeholder="ABCDE">${Pad.active ? `<div class="letters">${[..."ABCDEFGHJKLMNPQRSTUVWXYZ23456789<"].map(c => `<button class="btn" data-a="key" data-k="${c}">${c === "<" ? "&#9003;" : c}</button>`).join("")}</div>` : ""}<button class="btn" data-a="njoin">JOIN</button><div class="how" id="netnote">${netNote}</div><button class="btn" data-a="back">BACK</button>`,
  skins: () => `<h2>MY CHICKEN</h2><div class="skins">${SKINS.map(([n, c], i) => `<button class="btn${i === prefs.skin ? ' on' : ''}" data-a="skin" data-i="${i}"><span class="egg" style="background:${c}"></span>${n}</button>`).join('')}</div><div class="skins">${HATS.map(([h, n]) => `<button class="btn${h === prefs.hat ? ' on' : ''}" data-a="hat" data-h="${h}">${n}</button>`).join('')}</div><button class="btn" data-a="back">DONE</button>`,
  how: () => `<h2>HOW TO PLAY</h2>${K.touch.on ? `<table class="how">
    <tr><td>Waddle</td><td>Left thumb</td></tr>
    <tr><td>Camera</td><td>Drag the screen</td></tr>
    <tr><td>Aim</td><td>Walk that way</td></tr>
    <tr><td>Attacks</td><td>PECK, SLAP, SQUAWK, EGG</td></tr>
    <tr><td>Dodge</td><td>DASH</td></tr>
    <tr><td>Pause</td><td>II at the top</td></tr></table>` : `<table class="how">
    <tr><td></td><td>KEYBOARD</td><td>CONTROLLER</td></tr>
    <tr><td>Waddle</td><td>WASD</td><td>Left stick</td></tr>
    <tr><td>Camera</td><td>Mouse</td><td>Right stick</td></tr>
    <tr><td>Aim</td><td>Walk that way</td><td>Walk that way</td></tr>
    <tr><td>Peck</td><td>Click / J</td><td>X</td></tr>
    <tr><td>Wing slap</td><td>Right click / K</td><td>Y</td></tr>
    <tr><td>Squawk</td><td>E / L</td><td>B</td></tr>
    <tr><td>Egg bomb</td><td>Q / F</td><td>LB / LT</td></tr>
    <tr><td>Jump</td><td>Space</td><td>A</td></tr>
    <tr><td>Belly slide</td><td>Shift</td><td>RB / RT</td></tr>
    <tr><td>Pause</td><td>Esc</td><td>Start</td></tr></table>`}
    <div>Hits add percent. The higher it is, the further you fly.<br>Fall off the island and you lose a life. 3 lives. Last chicken wins!<br>Flung off? JUMP once in the air to flap back.<br>Grab snacks: corn heals, chili = huge hits, golden egg = BOOM.<br>The golden crown makes you a giant!</div><button class="btn" data-a="back">GOT IT</button>`,
  settings: () => `<h2>SETTINGS</h2><button class="btn" data-a="skill">COMPUTERS: ${SKILLS[prefs.skill]}</button>${[['chaos', 'CHAOS RULES'], ['sound', 'SOUND'], ['music', 'MUSIC'], ['shake', 'SCREEN SHAKE'], ['fancy', 'FANCY GRAPHICS']].map(([k, n]) => `<button class="btn" data-a="toggle" data-k="${k}">${n}: ${prefs[k] ? 'ON' : 'OFF'}</button>`).join('')}<button class="btn" data-a="back">DONE</button>`,
};

let sub = null, focus = 0, busy = false, subEl = null;
const visible = () => !$('result').hidden ? $('result') : !$('vote').hidden ? $('vote') : subEl || (K.mode === 'menu' ? $('main') : K.mode === 'pause' ? $('pause') : null);
const buttons = () => { const p = visible(); return p ? [...p.querySelectorAll('.btn')] : []; };
function setFocus(i, sound) {
  const b = buttons(); if (!b.length) return;
  focus = (i + b.length) % b.length;
  ui.querySelectorAll('.btn.focus').forEach(x => x.classList.remove('focus'));
  b[focus].classList.add('focus');
  if (sound) blip(520 + focus * 40, .05);
}
function open(name, keep) {
  close(true);
  sub = name;
  subEl = document.createElement('div'); subEl.className = 'panel'; subEl.innerHTML = panels[name]();
  if (K.mode === 'pause') { $('pause').hidden = true; $('veil').appendChild(subEl); }
  else { $('main').hidden = true; $('tag').hidden = true; if (name !== 'skins') $('logo').hidden = true; $('menu').insertBefore(subEl, $('hint')); }
  setFocus(keep !== undefined ? keep : name === 'skins' ? prefs.skin : 0);
}
function close(quiet) {
  if (subEl) subEl.remove();
  subEl = null; sub = null;
  $('main').hidden = false; $('tag').hidden = false; $('logo').hidden = false; $('pause').hidden = false;
  if (!quiet) setFocus(0);
}

/* the orange circle that covers the screen while things change */
function wipe(change) {
  busy = true; $('wipe').classList.add('on'); blip(300, .2, 900);
  setTimeout(() => { change(); setTimeout(() => { $('wipe').classList.remove('on'); busy = false; }, 120); }, 400);
}
let countTimer = [];
function countdown() {
  countTimer.forEach(clearTimeout);
  const c = $('count'); K.mode = 'count';
  countTimer = ['3', '2', '1', 'CLUCK!'].map((t, i) => setTimeout(() => {
    c.hidden = false; c.textContent = t; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
    blip(i < 3 ? 440 : 880, i < 3 ? .14 : .45);
    if (i === 3) { K.mode = 'play'; countTimer.push(setTimeout(() => { c.hidden = true; }, 650)); }
  }, 450 + i * 620));
}
/* most matches get one silly rule; the first after opening the game is plain */
let played = 0;
const pickRule = () => { if (!prefs.chaos || !played++ || Math.random() < .35) return null; const k = Object.keys(window.Brawl.RULES); return k[(Math.random() * k.length) | 0]; };
function toPlay(map, opts) { opts = Object.assign({}, opts); if (opts.rule === undefined && !(window.Net && Net.role)) opts.rule = pickRule(); wipe(() => { if (window.Net) Net.playing = !!Net.role; close(true); $('vote').hidden = true; $('menu').hidden = true; $('veil').hidden = true; $('result').hidden = true; K.newMatch(Object.assign({ map: map || lastMap }, opts)); lastMap = map || lastMap; K.mode = 'count'; countdown(); }); }

/* ---------- map vote ---------- */
const MAPS = window.Brawl.MAPS, ids = Object.keys(MAPS);
let lastMap = 'farm', ballot = null, thumbs = null;
/* a picture of each map, taken from the sky the first time it is needed */
function pictures() {
  if (thumbs) return thumbs;
  thumbs = {};
  const canvas = document.getElementById('c'), small = document.createElement('canvas'), was = K.mode;
  small.width = 480; small.height = 300;
  for (const id of ids) {
    K.newMatch({ map: id, seed: 5, sandbox: true }); K.view([0, 40, 38], [0, -2, -2]); K.render();
    const w = Math.min(canvas.width, canvas.height * 1.6), h = w / 1.6;
    small.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, 480, 300);
    thumbs[id] = small.toDataURL('image/jpeg', .85);
  }
  K.newMatch({ map: 'farm', sandbox: true }); K.mode = was;
  return thumbs;
}
function drawVotes() {
  ids.forEach(id => {
    const el = $('vote').querySelector(`[data-m="${id}"]`); if (!el) return;
    const who = Object.entries(ballot.votes).filter(v => v[1] === id);
    el.querySelector('.votes').innerHTML = who.map(v => `<i style="background:${SKINS[(ballot.colours[v[0]] || 0)][1]}"></i>`).join('');
    el.classList.toggle('mine', ballot.votes[ballot.mine] === id);
    el.classList.toggle('won', ballot.won === id);
  });
  const c = $('clockleft'); if (c) c.textContent = ballot.won ? MAPS[ballot.won].name + '!' : 'VOTING ENDS IN ' + Math.max(0, Math.ceil(ballot.left));
}
/* everyone has one egg; the most eggs wins, a tie is settled by luck */
function openVote(opts) {
  const pics = pictures(), colours = [prefs.skin, ...[0, 1, 2, 3, 4].filter(k => k !== prefs.skin)];
  close(true); $('menu').hidden = true; $('veil').hidden = true;
  $('vote').innerHTML = `<h2>PICK A MAP</h2><div class="maps">${ids.map(id => `<button class="btn" data-a="vote" data-m="${id}"><img alt="" src="${pics[id]}">${MAPS[id].name}<small>${MAPS[id].blurb}</small><div class="votes"></div></button>`).join('')}</div><div id="clockleft"></div><button class="btn" data-a="vback">BACK</button>`;
  $('vote').hidden = false;
  ballot = Object.assign({ votes: {}, colours: Object.fromEntries(colours.map((c, i) => [i, c])), mine: 0, humans: [0], left: 10, won: null, sent: false }, opts);
  ballot.bots = [0, 1, 2, 3, 4].filter(i => !ballot.humans.includes(i)).map(i => ({ i, at: 9.4 - Math.random() * 5, map: ids[(Math.random() * ids.length) | 0] }));
  setFocus(ids.indexOf(lastMap));
  drawVotes();
}
function cast(who, map) { if (!ballot || ballot.won || !MAPS[map]) return; ballot.votes[who] = map; if (ballot.humans.every(h => ballot.votes[h])) ballot.left = Math.min(ballot.left, 1.6); drawVotes(); }
function voteTick(dt) {
  if (!ballot || $('vote').hidden) return;
  ballot.left -= dt;
  if (!ballot.follower) {
    for (const b of ballot.bots) if (!ballot.votes[b.i] && ballot.left <= b.at) { cast(b.i, b.map); blip(420, .05); }
    if (ballot.left <= 0 && !ballot.won) {
      const score = ids.map(id => [id, Object.values(ballot.votes).filter(v => v === id).length]), best = Math.max(...score.map(x => x[1])), top = score.filter(x => x[1] === best);
      ballot.won = top[(Math.random() * top.length) | 0][0]; ballot.left = 1.4; blip(880, .3);
    } else if (ballot.won && ballot.left <= 0 && !ballot.sent) { ballot.sent = true; if (ballot.done) ballot.done(ballot.won); else toPlay(ballot.won); }
    if (ballot.share) ballot.share(ballot);
  }
  drawVotes();
}
function toMenu(then) { if (!then) series = {}; wipe(() => { countTimer.forEach(clearTimeout); $('count').hidden = true; close(true); $('veil').hidden = true; $('vote').hidden = true; $('result').hidden = true; ballot = null; $('menu').hidden = false; K.newMatch({ map: 'farm', sandbox: true }); K.mode = 'menu'; setFocus(0); if (then) then(); }); }
/* ---------- who won ---------- */
const PLACE = ['', '1st', '2nd', '3rd', '4th', '5th'];
function result(G) {
  if (K.mode !== 'play') return;
  if (document.exitPointerLock) { K.mode = 'result'; document.exitPointerLock(); }
  K.mode = 'result';
  if (G.winner >= 0) series[K.looks[G.winner].c] = (series[K.looks[G.winner].c] || 0) + 1;
  const rows = G.chickens.slice().sort((a, b) => (a.place || 9) - (b.place || 9) || b.kos - a.kos), me = G.chickens[K.mine];
  const name = c => c.i === K.mine ? 'YOU' : c.name;
  const buttons = !Net.role ? '<button class="btn big" data-a="again">PLAY AGAIN</button><button class="btn" data-a="maps">PICK A MAP</button>'
    : Net.role === 'host' ? '<button class="btn big" data-a="party">BACK TO PARTY</button>' : '<div class="how">Waiting for the host...</div>';
  const top = (f, title) => { const c = G.chickens.slice().sort((a, b) => f(b) - f(a))[0]; return f(c) > 0 ? `<span><b>${title}</b>${name(c)}</span>` : ''; };
  const awards = top(c => c.dealt, 'HEAVY BEAK') + top(c => c.took, 'PUNCHING BAG') + top(c => c.falls - c.kos, 'CLUMSY CLUCK');
  $('result').innerHTML = `<div class="panel"><h2>${me.place === 1 ? 'YOU WIN!' : 'YOU CAME ' + PLACE[me.place || 2]}</h2><table class="how"><tr><td></td><td></td><td>KNOCKED OFF</td><td>FELL</td><td>WINS</td></tr>${rows.map(c => `<tr class="${c.i === K.mine ? 'me' : ''}"><td>${PLACE[c.place] || '-'}</td><td><i style="background:${SKINS[K.looks[c.i].c][1]}"></i>${name(c)}</td><td>${c.kos}</td><td>${c.falls}</td><td>${series[K.looks[c.i].c] || 0}</td></tr>`).join('')}</table><div class="awards">${awards}</div>${buttons}<button class="btn" data-a="menu">${Net.role ? 'LEAVE' : 'MAIN MENU'}</button></div>`;
  $('result').hidden = false; setFocus(0); resultAt = performance.now();
}
/* the party stays together between matches */
function toParty() { Net.playing = false; toMenu(() => open('online')); }
let resumeTo = 'play', resultAt = 0, series = {};   // wins since you left the menu, by colour
function pause() { if (K.mode !== 'play' && K.mode !== 'count') return; $('pause').querySelector('[data-a=restart]').hidden = !!Net.role; resumeTo = K.mode; countTimer.forEach(clearTimeout); $('count').hidden = true; K.mode = 'pause'; close(true); $('veil').hidden = false; setFocus(0, true); }
function resume() { close(true); $('veil').hidden = true; if (resumeTo === 'count') countdown(); else K.mode = 'play'; }

function act(el) {
  if (busy) return;
  const a = el.dataset.a;
  if (['again', 'maps', 'party', 'menu'].includes(a) && !$('result').hidden && performance.now() - resultAt < 900) return;   // still mashing jump
  Snd.start(); Music.start(); blip(760, .08, 1100);
  if (a === 'play') { Net.leave(); openVote(); }
  else if (a === 'online') open('online');
  else if (a === 'nhost') { netNote = ''; Net.host(myLook()).catch(netFail); open('online'); }
  else if (a === 'njoin') { const code = ui.querySelector('#code').value; netNote = ''; Net.join(code, myLook()).then(() => { if (sub === 'online') open('online'); }).catch(netFail); }
  else if (a === 'nleave') { Net.leave(); open('online'); }
  else if (a === 'nstart') netVote();
  else if (a === 'ncopy') { const link = location.href.split(/[?#]/)[0] + '?room=' + Net.code; const done = () => { netNote = 'copied'; open('online', focus); }; if (navigator.clipboard) navigator.clipboard.writeText(link).then(done).catch(() => window.prompt('Copy this link:', link)); else window.prompt('Copy this link:', link); }
  else if (a === 'vback') leaveVote();
  else if (a === 'key') { const i = ui.querySelector('#code'); if (i) i.value = el.dataset.k === '<' ? i.value.slice(0, -1) : (i.value + el.dataset.k).slice(0, 5); }
  else if (a === 'vote') { if (ballot) { if (ballot.cast) ballot.cast(el.dataset.m); cast(ballot.mine, el.dataset.m); } }
  else if (a === 'skins' || a === 'how' || a === 'settings') open(a);
  else if (a === 'back') close();
  else if (a === 'skill') { prefs.skill = (prefs.skill + 1) % 3; apply(); save(); open('settings', focus); }
  else if (a === 'skin') { prefs.skin = +el.dataset.i; apply(); save(); open('skins', prefs.skin); }
  else if (a === 'hat') { prefs.hat = el.dataset.h; apply(); save(); open('skins', focus); }
  else if (a === 'toggle') { const k = el.dataset.k; prefs[k] = !prefs[k]; apply(); save(); open('settings', focus); }
  else if (a === 'resume') resume();
  else if (a === 'restart' && !Net.role) { $('veil').hidden = true; close(true); K.newMatch({ map: lastMap, rule: K.G.rule }); countdown(); }
  else if (a === 'again') toPlay(lastMap);
  else if (a === 'maps') { $('result').hidden = true; openVote(); }
  else if (a === 'party') toParty();
  else if (a === 'menu') { Net.leave(); toMenu(); }
}
/* the host backing out of the vote keeps the party together */
function leaveVote() {
  ballot = null;
  if (Net.role === 'host') { Net.send({ t: 'novote' }); toMenu(() => open('online')); } else { Net.leave(); toMenu(); }
}
function back() { if (busy || !$('result').hidden) return; if (!$('vote').hidden) { leaveVote(); return; } if (sub === 'online' && Net.role) { Net.leave(); } if (sub) { close(); blip(300, .08); } else if (K.mode === 'pause') resume(); }
ui.addEventListener('click', e => { const b = e.target.closest('.btn'); if (b) { setFocus(buttons().indexOf(b)); act(b); } });
ui.addEventListener('mousemove', e => { const b = e.target.closest('.btn'); if (b && !b.classList.contains('focus')) setFocus(buttons().indexOf(b), true); });
ui.addEventListener('mousedown', e => e.stopPropagation());
/* a friend's code being typed must not steer the game */
ui.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') return; e.stopPropagation(); if (e.code === 'Enter') { const b = buttons().find(x => x.dataset.a === 'njoin'); if (b) act(b); } else if (e.code === 'Escape') back(); });

/* ---------- friends ---------- */
function netFail(err) { netNote = String((err && err.message) || err).slice(0, 70); Net.leave(); if (K.mode !== 'menu') toMenu(); setTimeout(() => open('online'), K.mode !== 'menu' ? 700 : 0); }
/* everyone votes; the host's screen is the one that counts */
function netVote() {
  const humans = Net.players().map(p => p.idx);
  let last = 0;
  openVote({ humans, colours: lookList().map(l => l.c), share: b => { const now = Date.now(); if (now - last < 200 && !b.sent) return; last = now; Net.send({ t: 'vote', votes: b.votes, left: Math.round(b.left * 10) / 10, won: b.won, colours: b.colours, humans }); },
    done: map => { const seed = (Math.random() * 1e9) | 0, looks = lookList(), rule = pickRule(); for (const p of Net.peers.values()) Net.send({ t: 'start', map, seed, looks, rule, mine: p.idx }, p.id); toPlay(map, { seed, looks, rule, mine: 0 }); } });
}
/* who wears what: the players first choice, computer chickens take what is left */
function lookList() {
  const list = [null, null, null, null, null];
  const spare = [0, 1, 2, 3, 4], hats = ['none', 'wizard', 'pirate', 'cowboy', 'viking'];
  /* nobody shares a colour: whoever comes second with the same one gets a free one */
  for (const p of Net.players()) { let at = spare.indexOf(p.look.c); if (at < 0) at = 0; list[p.idx] = { c: spare.splice(at, 1)[0], hat: p.look.hat, p: 1 }; }
  return list.map((l, i) => l || { c: spare.length ? spare.shift() : i, hat: hats[i] });
}
Net.on = {
  change: () => { if (sub === 'online' && K.mode === 'menu') open('online', focus); },
  fail: why => netFail(why),
  message: (m, p) => {
    if (Net.role === 'host') { if (m.t === 'cast') cast(p.idx, m.map); return; }
    if (m.t === 'novote' && K.mode === 'menu' && !$('vote').hidden) { ballot = null; $('vote').hidden = true; $('menu').hidden = false; open('online'); return; }
    if (m.t === 'lobby' && K.mode !== 'menu' && (K.mode === 'result' || K.G.over && K.mode === 'pause') && !busy) { toParty(); return; }
    if (m.t === 'lobby' && Array.isArray(m.list)) { const was = JSON.stringify(Net.list); Net.list = m.list.slice(0, 5).map(q => ({ idx: q.idx | 0, look: { c: Math.max(0, Math.min(4, q.look.c | 0)) } })); if (was !== JSON.stringify(Net.list) && sub === 'online') open('online', focus); }
    else if (m.t === 'vote') {
      if (K.mode !== 'menu') return;
      if ($('vote').hidden) openVote({ follower: true, mine: Net.mine, cast: map => Net.send({ t: 'cast', map }, Net.hostId) });
      if (ballot) { ballot.votes = m.votes || {}; ballot.left = +m.left || 0; ballot.won = MAPS[m.won] ? m.won : null; ballot.colours = m.colours || ballot.colours; drawVotes(); }
    } else if (m.t === 'start' && MAPS[m.map] && Array.isArray(m.looks)) toPlay(m.map, { seed: m.seed, looks: m.looks, rule: m.rule || null, mine: Net.mine });
  },
};

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.code === 'Enter') { const b = buttons().find(x => x.dataset.a === 'njoin'); if (b) act(b); } else if (e.code === 'Escape') back(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  hint();
  Snd.start(); Music.start();
  if (e.code === 'KeyM') { prefs.sound = !prefs.sound; apply(); save(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (K.mode === 'play' || K.mode === 'count') pause(); else back(); return; }
  if (K.mode === 'play' && (e.code === 'Enter' || e.code === 'NumpadEnter')) { K.skip(); return; }
  if (K.mode !== 'menu' && K.mode !== 'pause' && K.mode !== 'result') return;
  if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(e.code)) setFocus(focus + 1, true);
  else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(e.code)) setFocus(focus - 1, true);
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); const b = buttons()[focus]; if (b) act(b); }
  else if (e.code === 'Backspace') back();
});
/* leaving the window pauses the fight */
document.addEventListener('visibilitychange', () => { if (document.hidden && K.mode === 'play') pause(); });

/* ---------- controller ---------- */
const Pad = window.Pad = {
  active: false, mx: 0, mz: 0, rx: 0, ry: 0, index: -1, was: [], repeat: 0,
  rumble(big, hurt) {
    if (!this.active || !S.shake) return;
    const p = this.get(), v = p && p.vibrationActuator;
    if (v && v.playEffect) v.playEffect('dual-rumble', { duration: big ? 180 : 80, strongMagnitude: hurt ? .9 : big ? .6 : .2, weakMagnitude: big ? .8 : .4 }).catch(() => {});
  },
  get() { const all = navigator.getGamepads ? navigator.getGamepads() : []; return [...all].find(p => p && p.connected) || null; },
  poll(dt) {
    const p = this.get();
    if (!p) { this.mx = this.mz = this.rx = this.ry = 0; this.was = []; return; }
    const dead = (x, y) => { const l = Math.hypot(x, y); if (l < .24) return [0, 0]; const k = Math.min(1, (l - .24) / .7) / l; return [x * k, y * k]; };
    const ax = p.axes || [], held = p.buttons.map(b => b.pressed || b.value > .5);
    let [mx, mz] = dead(ax[0] || 0, ax[1] || 0);
    const [rx, ry] = dead(ax[2] || 0, ax[3] || 0);
    this.rx = rx; this.ry = ry;
    const down = i => held[i] && !this.was[i];
    if (mx || mz || rx || ry || held.some(Boolean)) { if (!this.active) { this.active = true; hint(); } Snd.start(); Music.start(); }
    if (K.mode === 'play') {
      if (held[14]) mx = -1; if (held[15]) mx = 1; if (held[12]) mz = -1; if (held[13]) mz = 1;   // d-pad
      this.mx = mx; this.mz = mz;
      if (down(2)) K.press.KeyJ = true;
      if (down(3)) K.press.KeyK = true;
      if (down(1)) K.press.KeyL = true;
      if (down(0)) { K.press.Space = true; K.skip(); }
      if (down(4) || down(6)) K.press.KeyQ = true;
      if (down(5) || down(7)) K.press.ShiftLeft = true;
      if (down(9) || down(8)) pause();
    } else {
      this.mx = this.mz = 0;
      const cur = buttons()[focus], row = cur && cur.dataset.a === 'key' ? 11 : 1;   // up and down jump a row of letters
      const dir = (held[15] || mx > .5 ? 1 : 0) - (held[14] || mx < -.5 ? 1 : 0) + ((held[13] || mz > .5 ? 1 : 0) - (held[12] || mz < -.5 ? 1 : 0)) * row;
      this.repeat = dir ? this.repeat - dt : 0;
      if (dir && this.repeat <= 0) { const join = row > 1 && dir > 0 && (focus + dir >= buttons().length || buttons()[focus + dir].dataset.a !== 'key'); setFocus(join ? buttons().findIndex(b => b.dataset.a === 'njoin') : focus + dir, true); this.repeat = this.was.dir === dir ? .16 : .36; }
      this.was.dir = dir;
      if (down(0)) { const b = buttons()[focus]; if (b) act(b); }
      if (down(1)) back();
      if (down(9)) { if (K.mode === 'pause') resume(); else if (K.mode === 'menu' && !sub) { const b = buttons()[0]; if (b) act(b); } else if (K.mode === 'count') pause(); }
    }
    const dir = this.was.dir; this.was = held; this.was.dir = dir;
  },
};
addEventListener('gamepadconnected', () => { Pad.active = true; hint(); });
addEventListener('gamepaddisconnected', () => { Pad.active = false; hint(); if (K.mode === 'play') pause(); });
addEventListener('mousedown', () => hint());
addEventListener('touchstart', () => hint(), { passive: true });
function hint() {
  if (K.touch.on) { $('hint').hidden = true; return; }
  $('hint').innerHTML = Pad.active ? '<b>A</b> choose &nbsp; <b>B</b> back' : '<b>ENTER</b> choose &nbsp; <b>ESC</b> back &nbsp; Controller ready';
}

/* ---------- little sounds and a bouncy tune, all made here ---------- */
function blip(f, dur, to) { if (Snd.ctx && Snd.on) Snd.tone(f, to || f * .8, dur, .09, 'triangle'); }
const note = n => 220 * Math.pow(2, n / 12);
const Music = {
  timer: null, next: 0, step: 0,
  start() { if (this.timer || !Snd.ctx) return; this.next = Snd.ctx.currentTime + .1; this.timer = setInterval(() => this.run(), 60); },
  run() {
    const c = Snd.ctx; if (!c || !Snd.on || !prefs.music || document.hidden) { if (c) this.next = c.currentTime + .1; return; }
    const menu = K.mode === 'menu', len = 60 / (menu ? 116 : K.G.sudden && !K.G.over ? 174 : 132) / 2;   // sudden death speeds up
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .25) {
      const s = this.step % 64, bar = (s / 16) | 0, root = [3, 8, 10, 3][bar], at = this.next - c.currentTime, v = menu ? 1 : .62;
      const tune = [12, null, 16, 19, null, 21, 19, null, 16, null, 12, 14, 16, null, null, null];
      if (s % 4 === 0) Snd.tone(note(root - 12 + (s % 8 ? 7 : 0)), note(root - 12), len * 1.7, .16 * v, 'triangle', at);
      if (s % 4 === 2) { Snd.tone(note(root + 4), note(root + 4), len * .7, .035 * v, 'square', at); Snd.tone(note(root + 7), note(root + 7), len * .7, .03 * v, 'square', at); }
      const t = tune[(s + (bar === 2 ? 2 : 0)) % 16];
      if (t !== null && (menu || bar % 2 === 0)) Snd.tone(note(root + t), note(root + t) * .985, len * 1.3, .06 * v, 'sawtooth', at);
      if (s % 8 === 4) Snd.noise(.08, .09 * v, 2200, 900, 'bandpass', at);
      if (s % 2 === 1) Snd.noise(.025, .03 * v, 7000, 5000, 'highpass', at);
      if (s % 32 === 30 && menu) { Snd.cluck(.07, 640, at); Snd.cluck(.06, 760, at + len); }
      this.next += len; this.step++;
    }
  },
};

apply(); hint(); setFocus(0);
/* opened from a friend's invite link: straight into their party */
const invited = (query.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (invited.length === 5 && window.Net) { netNote = ''; Net.join(invited, myLook()).then(() => { if (sub === 'online') open('online'); }).catch(netFail); open('online'); }
if (query.has('play')) { $('menu').hidden = true; K.newMatch({ map: 'farm' }); K.mode = 'play'; }
let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, Math.max(0, ((now || last) - last) / 1000)); last = now || last;
  Pad.poll(dt);
  voteTick(dt);
})();
window.UI = { Pad, prefs, open, close, pause, resume, result, toPlay, toMenu, openVote, cast, voteTick, get ballot() { return ballot; } };
})();
