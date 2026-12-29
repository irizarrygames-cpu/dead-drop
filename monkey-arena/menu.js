'use strict';
/* the main menu: play, rooms for friends, signing up, how to play. Accounts are the same ones Dead Drop uses. */
window.Menu = (() => {
  const URL0 = 'https://pjahfkdvahdfjleyfors.supabase.co', KEY = 'sb_publishable_2cL981OU2O07OL2I462R4g_3Ruwcy_x';          /* the public key, meant to be in the page */
  const box = () => document.getElementById('menu');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (s, ...a) => esc(tr(s, ...a));
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } } };
  let who = 'gorilla', page = 'main', msg = '', busy = false, code = '', typed = { name: '', pass: '' };

  /* ---------- one game at a time: the one opened last wins, the others stop ----------
     Tabs and windows of one browser hear each other directly. Other browsers and devices are only known to be you
     when signed in to the same account: then they meet on a private line named after it */
  const One = (() => {
    const id = Math.random().toString(36).slice(2), here = { t: 'here', id };
    let tabs = null, line = null, account = '';
    function stop() {
      if (window.BH_STOPPED) return; window.BH_STOPPED = true;
      try { Match.stop(); } catch (e) { /* not searching */ } try { HeistUI.toMenu(); Party.leave(); } catch (e) { /* not in anything */ } try { Music.stop(); } catch (e) { /* no sound */ }
      const box = document.createElement('div'); box.id = 'one'; box.innerHTML = '<p>' + T('You are already playing somewhere else') + '</p><button>' + T('PLAY HERE') + '</button>';
      box.querySelector('button').addEventListener('click', () => location.reload()); document.body.appendChild(box); if (document.pointerLockElement) document.exitPointerLock();
    }
    const heard = m => { if (m && m.t === 'here' && m.id !== id) stop(); };
    try { tabs = new BroadcastChannel('bh-one'); tabs.onmessage = e => heard(e.data); tabs.postMessage(here); } catch (e) { /* an old browser */ }
    async function signedIn(user) {
      if (!user || account === user || window.BH_STOPPED) return; account = user; if (line) line.close(); line = null;
      try { const l = await channel('one-v1-' + user, heard, () => { if (account === user) { line = null; account = ''; } }); if (account !== user) { l.close(); return; } line = l; l.send(here); } catch (e) { account = ''; }
    }
    return { signedIn, signedOut() { account = ''; if (line) line.close(); line = null; } };
  })();

  /* ---------- account ---------- */
  const Acc = {
    session: null, name: '', stats: store.get('bh_stats') || { wins: 0, losses: 0 },
    async api(path, o) {
      const h = { apikey: KEY, 'Content-Type': 'application/json' }; if (o.token) h.Authorization = 'Bearer ' + o.token; if (o.prefer) h.Prefer = o.prefer;
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000); let r;
      try { r = await fetch(URL0 + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined, signal: stop.signal }); }
      catch (e) { throw new Error('No internet connection'); } finally { clearTimeout(timer); }
      const data = await r.json().catch(() => null);
      if (!r.ok) { const m = String((data && (data.msg || data.message || data.error_description || data.error)) || r.status); throw new Error(/already|duplicate/i.test(m) ? 'That name is already taken' : /invalid/i.test(m) ? 'Wrong name or password' : m); }
      return data;
    },
    take(sess) {
      this.session = sess; this.session.until = Date.now() + (sess.expires_in || 3600) * 1000; store.set('dd_session', { refresh_token: sess.refresh_token });
      const u = sess.user || {}; this.name = String(u.email || '').split('@')[0];
      const bh = u.user_metadata && u.user_metadata.bh; if (bh) this.stats = { wins: Math.max(0, bh.wins | 0), losses: Math.max(0, bh.losses | 0) };
      Party.wanted = this.name; if (u.id) One.signedIn(String(u.id));
      if (window.Social) { Social.profile(); Social.listen(); }
    },
    check(name, pass) { if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) throw new Error('Name: 3-16 letters, numbers or _'); if (this.signing && Clean.nameBad(name)) throw new Error('Please pick a different name'); if (pass.length < 6) throw new Error('Password: at least 6 characters'); },
    email: n => n.toLowerCase() + '@players.dead-drop-zombies.onrender.com',
    async signUp(name, pass, agreed) { if (!agreed) throw new Error('Tick the box to accept the privacy page'); this.signing = true; try { this.check(name, pass); } finally { this.signing = false; } const s = await this.api('/auth/v1/signup', { method: 'POST', body: { email: this.email(name), password: pass } }); if (!s || !s.access_token) throw new Error('Sign up is switched off right now'); this.take(s); this.save(); },
    async signIn(name, pass) { this.check(name, pass); this.take(await this.api('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: this.email(name), password: pass } })); },
    async restore() { const saved = store.get('dd_session'); if (!saved || !saved.refresh_token) return; try { this.take(await this.api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: saved.refresh_token } })); if (page === 'main') render(); } catch (e) { /* stay signed out */ } },
    signOut() { One.signedOut(); if (window.Social) Social.deafen(); this.session = null; this.name = ''; Party.wanted = ''; store.set('dd_session', null); },
    async save() {
      store.set('bh_stats', this.stats); if (!this.session) return;
      try { if (Date.now() > this.session.until - 60000) this.take(await this.api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: this.session.refresh_token } })); await this.api('/auth/v1/user', { method: 'PUT', token: this.session.access_token, body: { data: { bh: this.stats } } }); } catch (e) { /* kept on this device, saved next time */ }
    }
  };
  const record = won => { Acc.stats[won ? 'wins' : 'losses']++; Acc.save(); };

  /* ---------- the pages ---------- */
  /* installing: Android and computers offer a prompt, iPhones have it behind the share button */
  let offer = null;
  const installed = () => !!store.get('bh_installed') || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true;
  const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; store.set('bh_installed', null); if (HeistUI.inMenu || HeistUI.lobby) render(); });          /* offered again: it is not installed (any more) */
  addEventListener('appinstalled', () => { offer = null; store.set('bh_installed', 1); page = 'main'; if (HeistUI.inMenu || HeistUI.lobby) render(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  /* ---------- your own room's rules ---------- */
  const MAPS = () => ['vote', ...Arena.MAPS];
  const rules = () => { const r = store.get('bh_room') || {}, o = Heist.rulesOf(r); if (!FRIEND_MODES.includes(o.mode)) o.mode = null; const mine = window.Builder && Builder.saved().includes(r.mine) ? r.mine : 0; o.build = mine ? Builder.level(mine) : null; return Object.assign(o, { mine, map: 'vote' }); };
  /* the modes that stay in step between friends' screens */
  const FRIEND_MODES = [null, 'rush', 'giant', 'gold', 'blackout', 'onelife', 'chaos', 'boss'], modeName = m => T(m ? Modes.LIST.find(q => q.id === m).name : 'NORMAL');
  let offline = false;
  const LEVELS = ['EASY', 'MEDIUM', 'HARD'];
  const level = () => { const v = store.get('bh_level'); return v === 0 || v === 2 ? v : 1; };          /* how good the computer gorilla is */
  const best = id => { const v = store.get('bh_best_' + id + (id === 'daily' ? '_' + Modes.today() : '')); return v ? Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0') : ''; };          /* survival: longest; daily: quickest today */
  const SEASON_NAMES = { winter: 'WINTER', spring: 'SPRING', summer: 'SUMMER', autumn: 'AUTUMN' };
  let shown = null, board = null, waiting = null;
  const slider = (k, label, min, max) => '<label class="set"><span>' + T(label) + '</span><input type="range" data-s="' + k + '" min="' + min + '" max="' + max + '" step="0.05" value="' + Settings.get(k) + '"></label>';
  const toggle = (k, label) => '<button data-a="t:' + k + '">' + T(label) + ': ' + T(Settings.get(k) ? 'ON' : 'OFF') + '</button>';
  function newKey(code) { if (!waiting) return; const ok = code === 'Escape' || Settings.bind(waiting, code); if (!ok) msg = 'That key is taken by the game'; waiting = null; render(); }
  /* the leaderboard: only for people who are signed in, and only once the server has been set up */
  async function upload() { if (!Acc.session) return; const d = Rewards.load(); try { await Acc.api('/rest/v1/rpc/bh_submit', { method: 'POST', token: Acc.session.access_token, body: { p_wins: Acc.stats.wins, p_xp: d.xp, p_streak: d.best, p_survival: Math.round(store.get('bh_best_survival') || 0) } }); } catch (e) { /* not set up, or offline */ } }
  async function ranks() { board = null; render(); try { board = await Acc.api('/rest/v1/rpc/bh_top', { method: 'POST', body: {} }); if (!Array.isArray(board)) board = []; } catch (e) { board = 'off'; } if (page === 'ranks') render(); }          /* in someone else's room: what they have chosen */
  const mapLabel = m => (m === 'vote' || !Arena.MAPS.includes(m) ? T('MAP VOTE') : esc(mapName(m)));
  const summary = r => modeName(r.mode) + ' · 🍌 ' + r.goal + ' · ' + Math.round(r.time / 60) + ':00 · ' + (r.mine ? T('MY LEVEL') + ' ' + r.mine : mapLabel(r.map)) + ' · ' + T('CRATES') + ' ' + T(r.crates ? 'ON' : 'OFF');
  const tell = () => { if (Party.on && Party.host) Party.send({ t: 'rules', r: rules() }); };
  function rulesPage() {
    const r = rules(), row = (k, label, value) => '<div class="pick"><button data-a="r:' + k + ':-1">◀</button><span>' + T(label) + ' <small>' + value + '</small></span><button data-a="r:' + k + ':1">▶</button></div>';
    return '<p>' + T('GAME SETTINGS') + '</p>' + row('mode', 'MODE', modeName(r.mode)) + row('goal', 'BANANAS', r.goal) + row('mine', 'MAP', r.mine ? T('MY LEVEL') + ' ' + r.mine : T('MAP VOTE')) + row('time', 'TIME', Math.round(r.time / 60) + ':00') + row('crates', 'CRATES', T(r.crates ? 'ON' : 'OFF'))
      + (Party.on ? '<button data-a="friends">' + T('BACK') + '</button>' : '<div class="line"><button class="big" data-a="custom">' + T('START') + '</button><button data-a="main">' + T('BACK') + '</button></div>');
  }
  function turn(k, d) {
    const r = rules(), next = (list, v) => list[(list.indexOf(v) + d + list.length) % list.length], join = (w, l) => (l ? w + '~' + l : w);
    if (k === 'mode') r.mode = next(FRIEND_MODES, r.mode);
    else if (k === 'mine') { r.mine = next([0, ...Builder.saved()], r.mine); r.build = null; if (!Builder.saved().length) msg = 'Make a level first: MODES, then LEVEL BUILDER.'; }
    else if (k === 'world') { const w = next(['vote', ...Arena.WORLDS], r.map === 'vote' ? 'vote' : Arena.worldOf(r.map)); r.map = w === 'vote' ? 'vote' : join(w, r.map === 'vote' ? '' : Arena.layoutOf(r.map)); }
    else if (k === 'layout') r.map = join(Arena.worldOf(r.map), next(Arena.LAYOUTS.map(q => q[0]), Arena.layoutOf(r.map)));
    else r[k] = next(Heist.CHOICES[k], r[k]);
    store.set('bh_room', Object.assign(r, { build: null })); tell();
  }

  /* ---------- the locker and shop: a picture for everything; tap what you own to wear it, tap anything else to try it on ---------- */
  const OLD_NAMES = [
    { g: ['CHARCOAL', 'SILVER', 'SNOW', 'CHESTNUT', 'CRIMSON', 'SAPPHIRE', 'JUNGLE', 'PLUM', 'FROST', 'BLOSSOM', 'SUNSHINE', 'HARVEST'], c: ['BROWN', 'GOLDEN', 'CHARCOAL', 'SNOW', 'SILVER', 'CRIMSON', 'SAPPHIRE', 'BUBBLEGUM', 'FROST', 'BLOSSOM', 'SUNSHINE', 'HARVEST'] },
    { g: ['CLASSIC', 'RED', 'BLUE', 'GREEN', 'GOLD', 'PINK'], c: ['TEAM COLOUR', 'RED', 'BLUE', 'GREEN', 'GOLD', 'PINK'] },
    { g: ['RED EYES', 'SHADES', 'GOLD SHADES', 'VISOR'], c: ['SHADES', 'BARE EYES', 'GOLD SHADES', 'VISOR'] },
    { g: ['NO HAT', 'CROWN', 'CAP', 'HEADPHONES', 'HORNS', 'PARTY HAT'] },
    { g: ['NOTHING', 'GOLD CHAIN', 'RED TIE'] }];
  const PARTS = { 0: 'FUR', 1: 'PANTS', 2: 'FACE', 3: 'HAT', 4: 'NECK', 7: 'PET', 6: 'DANCE' };
  const DANCES = ['CHEER', 'FLEX', 'HANDSTAND', 'SHADES', 'DISCO', 'BACKFLIP', 'FLOSS', 'ROBOT', 'THE WAVE', 'BREAKDANCE', 'BELLY DRUM', 'AIR GUITAR', 'ZOMBIE', 'SPRINKLER', 'HULA', 'STAR JUMPS'];
  let part_ = 3, mineOnly = false, picked = null, preview = {};
  const sideKey = () => (who === 'chimp' ? ['bh_chimp', 'c'] : ['bh_look', 'g']);
  const worn = () => { const [key, side] = sideKey(); return Rewards.wearable(cleanLook(store.get(key)), side); };
  const tryOn = key => preview[key] || null;
  const nameOf = n => { if (part_ === 6) return tr(DANCES[n]); if (part_ === 7) return trName(Cosmetics.PETS[n].name); const it = Cosmetics.item(part_, n); if (it) return trName(it.name); const names = OLD_NAMES[part_]; return trName((who === 'chimp' && names.c ? names.c : names.g)[n]); };
  const tierOf = n => { if (part_ === 7) return Cosmetics.PETS[n].tier; const it = Cosmetics.item(part_, n); if (it) return it.tier; const p = Rewards.price(sideKey()[1], part_, n); return p < 200 ? 0 : p < 2000 ? 1 : p < 4000 ? 2 : 3; };
  function wearIt(n) { const [key] = sideKey(), look = worn(); look[part_] = n; store.set(key, look); delete preview[key]; if (HeistUI.inMenu) HeistUI.celebrate(); }
  function tapItem(n) {
    const [key, side] = sideKey(); picked = n;
    if (Rewards.owns(side, part_, n)) { wearIt(n); beep(900, 1300, 0.07, 'square', 0.05); } else { const look = worn(); look[part_] = n; preview[key] = look; beep(500, 700, 0.06, 'square', 0.04); }
  }
  function card(n) {
    const [, side] = sideKey(), own = Rewards.owns(side, part_, n), on = worn()[part_] === n, season = Rewards.seasonFur(part_, n), tier = Cosmetics.TIERS[tierOf(n)];
    const tag = on ? '<em class="on">✔ ' + T('WEARING') + '</em>' : own ? '<em class="own">' + T('OWNED') + '</em>' : season ? '<em class="own">🔒 ' + T(SEASON_NAMES[season]) + '</em>' : '<em class="cost">' + Rewards.price(side, part_, n) + '</em>';
    return '<button class="card' + (on ? ' on' : '') + (picked === n ? ' sel' : '') + '" style="--tier:' + tier.css + '" data-a="it:' + n + '"><img alt="" data-i="' + n + '"><b>' + esc(nameOf(n)) + '</b>' + tag + '</button>';
  }
  /* a picture takes a moment to draw: the first screenful at once, the rest a few at a time, so the page never stalls */
  let painting = 0;
  function paintCards(grid) {
    const todo = [...grid.querySelectorAll('img[data-i]')], chimp = who === 'chimp', slot = part_; clearTimeout(painting);
    const some = count => { for (const img of todo.splice(0, count)) { img.src = HeistUI.icon(slot, +img.dataset.i, chimp); img.removeAttribute('data-i'); } if (todo.length) painting = setTimeout(() => some(8), 16); };
    some(24);
  }
  /* what you have picked, and the one button that matters for it */
  function bar() {
    const [, side] = sideKey(), n = picked === null ? worn()[part_] : picked, own = Rewards.owns(side, part_, n), season = Rewards.seasonFur(part_, n), tier = Cosmetics.TIERS[tierOf(n)], coins = Rewards.load().coins;
    let act;
    if (own) act = worn()[part_] === n ? '<button class="go done" data-a="it:' + n + '">✔ ' + T('WEARING') + '</button>' : '<button class="go" data-a="it:' + n + '">' + T('WEAR') + '</button>';
    else if (season) act = '<p class="lock">' + T('Win 3 matches in {0} to earn it', T(SEASON_NAMES[season])) + '</p>';
    else { const price = Rewards.price(side, part_, n); act = coins >= price ? '<button class="go buy" data-a="getit">' + T('BUY') + ' · ' + price + '</button>' : '<p class="lock">' + T('{0} more coins to buy', price - coins) + '</p>'; }
    return '<div class="shopbar" style="--tier:' + tier.css + '"><img alt="" src="' + HeistUI.icon(part_, n, who === 'chimp') + '"><span><b>' + esc(nameOf(n)) + '</b><small>' + T(tier.name) + (own ? '' : ' · ' + T('TRYING ON')) + '</small></span>' + act + '</div>';
  }
  function shopPage() {
    const [, side] = sideKey(), chimp = who === 'chimp';
    let h = '<p>' + T('LOCKER ROOM') + ' · <span class="coins">' + Rewards.load().coins + ' ' + T('COINS') + '</span></p><div class="line">' + [['gorilla', 'GORILLA'], ['chimp', 'CHIMP']].map(([k, n]) => '<button data-a="w:' + k + '"' + (who === k ? ' class="big"' : '') + '>' + T(n) + '</button>').join('') + '</div>';
    h += '<div class="tabs">' + [0, 1, 2, 3, 4, 7].concat(chimp ? [6] : []).map(i => '<button data-a="tab:' + i + '"' + (part_ === i ? ' class="on"' : '') + '>' + T(PARTS[i]) + '</button>').join('') + '<button data-a="tab:9"' + (part_ === 9 ? ' class="on"' : '') + '>' + T('MORE') + '</button></div>';
    if (part_ === 9) {
      const look = worn();
      h += (chimp ? '<div class="pick"><button data-a="k:5:-1">◀</button><span>' + T('KNACK') + ' <small>' + T(['ALL-ROUNDER', 'FAST', 'STRONG', 'SNEAKY'][look[5]]) + '</small></span><button data-a="k:5:1">▶</button></div>' : '')
        + '<button data-a="kr">' + T('SURPRISE ME') + '</button><button data-a="book">' + T('ITEM BOOK') + '</button>';
    } else {
      const cost = n => (Rewards.seasonFur(part_, n) && !Rewards.owns(side, part_, n) ? 1e9 : Rewards.price(side, part_, n));          /* cheapest first; the ones only winning gets you, last */
      const all = Array.from({ length: LOOK_N[part_] }, (_, n) => n), list = mineOnly ? all.filter(n => Rewards.owns(side, part_, n)) : all.slice().sort((a, b) => cost(a) - cost(b) || a - b);
      h += '<div class="line filter"><button data-a="f:0"' + (mineOnly ? '' : ' class="on"') + '>' + T('ALL') + ' ' + all.length + '</button><button data-a="f:1"' + (mineOnly ? ' class="on"' : '') + '>' + T('MINE') + ' ' + all.filter(n => Rewards.owns(side, part_, n)).length + '</button></div><div class="shopgrid" data-k="' + who + part_ + (mineOnly ? 'm' : '') + '">' + list.map(card).join('') + '</div>' + bar();
    }
    return h + '<button data-a="main">' + T('BACK') + '</button>';
  }

  /* ---------- the prize wheel ---------- */
  let turn_ = null;          /* the spin in progress or just done: { won, at, end, faces } */
  const SPIN = 4500, SLICES = 12, hour = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const thingName = q => { if (q.slot === 6) return tr(DANCES[q.n]); if (q.slot === 7) return trName(Cosmetics.PETS[q.n].name); const it = Cosmetics.item(q.slot, q.n); if (it) return trName(it.name); const names = OLD_NAMES[q.slot]; return names.g[q.n] || (names.c && names.c[q.n]) || ''; };
  const sample = n => { const all = Rewards.locker(); return Array.from({ length: n }, () => all[Math.random() * all.length | 0]); };
  let idleFaces = null, ticking = 0;
  function spinWheel() {
    const got = Rewards.spin(Date.now()); if (typeof got === 'string') return render();
    const faces = sample(SLICES), land = Math.random() * SLICES | 0; faces[land] = got;
    turn_ = { won: got, at: Date.now(), faces, end: 360 * 6 - (land + 0.5) * (360 / SLICES) };
    beep(300, 900, 0.3, 'triangle', 0.14);
    for (let i = 0, t = 0; t < SPIN - 400; i++) { setTimeout(() => { if (page === 'wheel') beep(1200, 900, 0.03, 'square', 0.04); }, t); t += 70 + i * i * 0.45; }          /* the pointer clacking, slower and slower */
    setTimeout(() => { beep(900, 1500, 0.35, 'square', 0.1); if (page === 'wheel') render(); }, SPIN + 60);
    upload(); render();
  }
  function wheelPage() {
    const now = Date.now(), coins = Rewards.load().coins, wait = Rewards.wheelWait(now), done = turn_ && now - turn_.at >= SPIN, going = turn_ && !done;
    const faces = turn_ ? turn_.faces : idleFaces || (idleFaces = sample(SLICES));
    const slice = 360 / SLICES, pics = faces.map((q, i) => '<i style="transform:rotate(' + (i + 0.5) * slice + 'deg)"><img alt="" src="' + HeistUI.icon(q.slot, q.n, q.slot === 6) + '"></i>').join('');
    const style = !turn_ ? '' : done ? 'transform:rotate(' + turn_.end + 'deg)' : '--end:' + turn_.end + 'deg;animation:wheelspin ' + SPIN + 'ms cubic-bezier(.12,.6,.1,1) ' + -(now - turn_.at) + 'ms both';
    let under;
    if (done) { const q = turn_.won, tier = Cosmetics.TIERS[q.tier]; under = '<div class="wprize" style="--tier:' + tier.css + '"><img alt="" src="' + HeistUI.icon(q.slot, q.n, q.slot === 6) + '"><span><b>' + esc(thingName(q)) + '</b><small>' + T(tier.name) + '</small></span><button data-a="wwear">' + T('WEAR') + '</button></div>'; }
    else under = '<p>' + T('Every prize is something you do not have yet.') + '</p>';
    const btn = going ? '<button class="big" disabled>…</button>' : wait > 0 ? '<button class="big" disabled>' + T('Next spin in {0}', hour(wait)) + '</button>' : coins < Rewards.WHEEL.cost ? '<button class="big" disabled>' + T('{0} more coins to spin', Rewards.WHEEL.cost - coins) + '</button>' : '<button class="big openit" data-a="spin">' + T('SPIN · {0}', Rewards.WHEEL.cost) + '</button>';
    clearTimeout(ticking); if (wait > 0 && !going) ticking = setTimeout(() => { if (page === 'wheel') render(); }, 1000);          /* the countdown */
    return '<p>' + T('PRIZE WHEEL') + ' · <span class="coins">' + coins + ' ' + T('COINS') + '</span></p><div class="wheelbox"><b class="pointer"></b><div class="wheel" style="' + style + '">' + pics + '</div></div>' + under + btn + '<button data-a="main">' + T('BACK') + '</button>';
  }

  let loot = null;          /* what the chest just gave */
  let shownPage = '';
  function render() {
    const el = box(); let h = '<h1>BANANA<br>BANDITS</h1>';
    if (page === 'main') {
      const two = (a, b) => (a && b ? '<div class="line">' + a + b + '</div>' : a + b), btn = (a, text) => '<button data-a="' + a + '">' + text + '</button>', file = window.SS_FILE;
      h += '<button class="season" data-a="seasons">' + esc(T(Season.title)) + ' ›</button><button class="big" data-a="solo">' + T('PLAY') + '</button>' + '<div class="daily">' + '<button data-a="daily"' + (Daily.chestReady(Modes.today()) ? ' class="ready"' : '') + '><i class="mini-chest"></i>' + T('DAILY CHEST') + '</button><button data-a="wheel"' + (!Rewards.wheelWait(Date.now()) && Rewards.load().coins >= Rewards.WHEEL.cost ? ' class="ready"' : '') + '><i class="mini-wheel"></i>' + T('WHEEL') + '</button><button data-a="quests">' + T('QUESTS') + '<b>' + Daily.quests(Modes.today()).filter(q => q.done).length + '/3</b></button><button data-a="ranked">' + Daily.badge(Daily.standing().rank, 30) + T(Daily.RANKS[Daily.standing().rank].name) + '</button></div>' + two(btn('modes', T('MODES')), btn('level', T(LEVELS[level()]))) + btn('vibe', vibeLabel()) + two(btn('locker', T('LOCKER ROOM')), btn('settings', T('SETTINGS'))) + (file ? btn('rules', T('CUSTOM GAME')) : two(btn('random', T('PLAY WITH RANDOMS')), btn('friends', T('PLAY WITH FRIENDS') + (window.Social && Social.unreadAll() ? ' (' + Social.unreadAll() + ')' : ''))) + btn('account', Acc.name ? T('ACCOUNT: {0}', Acc.name) : T('SIGN UP / SIGN IN'))) + '<div class="line"><button data-a="how">' + T('HOW TO PLAY') + '</button><button data-a="lang">🌐 ' + esc(I18N.LANGS.find(l => l[0] === I18N.lang)[1]) + '</button><button data-a="music">' + T(Music.on ? 'MUSIC ON' : 'MUSIC OFF') + '</button></div>'
        + '<button class="level" data-a="awards">' + T('LEVEL {0}', Rewards.level()) + ' · ' + T(Rewards.rank()) + ' · ' + Rewards.load().coins + ' ' + T('COINS') + '<small>' + T('Wins {0} · Losses {1}', Acc.stats.wins, Acc.stats.losses) + '</small></button>'
        + (installed() || window.SS_FILE ? '' : '<button class="get" data-a="install"><img src="icon-192.png" alt="">' + T('INSTALL APP') + '</button>');          /* its own corner, so it can never be pushed off a short screen */
    } else if (page === 'install') {
      h = '<img class="cover" src="cover.png" alt="Banana Bandits"><p>' + T(apple() ? 'On iPhone: open this page in Safari, tap Share, then Add to Home Screen.' : 'In your browser menu, choose Install app or Add to Home screen.') + '</p><button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'lang') {
      h += '<p>' + T('LANGUAGE') + '</p><div class="slots">' + I18N.LANGS.map(l => '<button data-a="l:' + l[0] + '"' + (l[0] === I18N.lang ? ' class="big"' : '') + '>' + l[1] + '</button>').join('') + '</div>' + (locked() ? '' : '<button data-a="main">' + T('BACK') + '</button>');
    } else if (page === 'random') {
      h += '<p>' + T('Finding players…') + '</p><div class="radar"><i></i></div><div class="code">' + found + '/5</div><p>' + T('A match needs at least 2 players.') + '</p><p>' + T('The closest players with the best connection are picked first.') + '</p><div class="line"><button data-a="stopfind">' + T('CANCEL') + '</button></div>';
    } else if (page === 'rules') {
      h += rulesPage();
    } else if (page === 'settings') {
      h += '<p>' + T('SETTINGS') + '</p><div class="sets">' + slider('music', 'MUSIC', 0, 1) + slider('sfx', 'SOUNDS', 0, 1) + slider('sens', 'CAMERA SPEED', 0.5, 2.5) + (PHONE ? slider('size', 'BUTTON SIZE', 0.5, 1.4) : '') + '</div>'
        + '<div class="line">' + toggle('low', 'LOW GRAPHICS') + toggle('blind', 'COLOUR-BLIND') + '</div>' + '<button data-a="vibe">' + vibeLabel() + '</button>' + toggle('mini', 'MINI-MAP') + toggle('sharp', 'SHARP PICTURE') + (PHONE ? toggle('lite', 'OLD PHONE MODE') : '') + '<div class="line">' + (PHONE ? '<button data-a="layout">' + T('MOVE BUTTONS') + '</button>' : '<button data-a="keys">' + T('CHANGE KEYS') + '</button>') + '<button data-a="main">' + T('BACK') + '</button></div>';
    } else if (page === 'keys') {
      h += '<p>' + T(waiting ? 'Press the new key (ESC cancels)' : 'CHANGE KEYS') + '</p><div class="pals">' + Settings.ACTIONS.map(([n, d]) => '<div><b>' + T(n) + '</b><button data-a="k_:' + d + '"' + (waiting === d ? ' class="big"' : '') + '>' + esc(Settings.keyName(d)) + '</button></div>').join('') + '</div><div class="line"><button data-a="kreset">' + T('RESET') + '</button><button data-a="settings">' + T('BACK') + '</button></div>';
    } else if (page === 'pals') {
      h += '<p>' + T('MY FRIENDS') + '</p>';
      if (!Acc.name) h += '<p>' + T('Sign in to add friends.') + '</p><button data-a="account">' + T('SIGN UP / SIGN IN') + '</button>';
      else h += '<div class="line"><input id="pal" maxlength="16" placeholder="' + T('NAME') + '" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(palName) + '"><button data-a="padd">' + T('ADD') + '</button></div>'
        + '<div class="pals">' + (Social.list.length ? Social.list.map(f => '<div><b>' + esc(f.name) + '</b>' + (f.status === 'accepted' ? (sure === f.name ? '<small>' + T('Remove this friend?') + '</small><button data-a="pdel:' + esc(f.name) + '">' + T('YES') + '</button><button data-a="pkeep">' + T('NO') + '</button>' : (Party.on ? '<button data-a="pinv:' + esc(f.name) + '">' + T('INVITE') + '</button>' : '') + '<button data-a="talk:' + esc(f.name) + '"' + (Social.unread(f.name) ? ' class="new"' : '') + '>' + T('CHAT') + (Social.unread(f.name) ? ' (' + Social.unread(f.name) + ')' : '') + '</button><button data-a="psure:' + esc(f.name) + '">' + T('REMOVE') + '</button>') : f.incoming ? '<button data-a="pyes:' + esc(f.name) + '">' + T('ACCEPT') + '</button><button data-a="pno:' + esc(f.name) + '">' + T('DECLINE') + '</button>' : '<small>' + T('asked') + '</small>') + '</div>').join('') : '<p>' + T('No friends yet. Type a name above.') + '</p>') + '</div>';
      h += '<button data-a="friends">' + T('BACK') + '</button>';
    } else if (page === 'talk') {
      const lines = Social.thread(talkWith);
      h = '<h1 class="small">' + esc(talkWith) + '</h1><div class="talk">' + (lines.length ? lines.map(m => '<div class="' + (m.me ? 'me' : '') + '"><bdi>' + esc(m.text) + '</bdi>' + (m.me ? '<small>' + T(m.got ? 'seen on their screen' : 'not there yet') + '</small>' : '') + '</div>').join('') : '<p>' + T('Say hello. Be kind, and never share anything about yourself.') + '</p>') + '</div>'
        + '<div class="line"><input id="dm" maxlength="60" autocomplete="off" placeholder="' + T('Type a message') + '" value="' + esc(draft) + '"><button data-a="dmsend">' + T('SEND') + '</button></div><p><small>' + T('Your friend needs to have the game open to get it.') + '</small></p><button data-a="pals">' + T('BACK') + '</button>';
    } else if (page === 'rooms') {
      const open = Social.openRooms();
      h += '<p>' + T('OPEN ROOMS') + '</p>' + (open.length ? '<div class="pals">' + open.map(r => '<div><b>' + esc(r.name) + '</b><small>' + r.n + '/5</small><button data-a="rjoin:' + r.code + '">' + T('JOIN') + '</button></div>').join('') + '</div>' : '<p>' + T('No open rooms right now. Make one and switch on OPEN TO ANYONE.') + '</p>') + '<div class="line"><button data-a="rooms">' + T('REFRESH') + '</button><button data-a="friends">' + T('BACK') + '</button></div>';
    } else if (page === 'seasons') {
      const seen = Season.seen(), when = { winter: 'WINTER', spring: 'SPRING', summer: 'SUMMER', autumn: 'AUTUMN' };
      h += '<p>' + T('SEASONS') + ' · ' + T('{0} OF {1} SEEN', seen.filter(n => Season.THEMES.some(t => t.name === n)).length, Season.THEMES.length) + '</p><p>' + T('NOW: {0}. A new one in {1} days.', T(Season.title), Season.left) + '</p><div class="book">' + ['winter', 'spring', 'summer', 'autumn'].map(p => '<span class="head">' + T(when[p]) + '</span>' + Season.THEMES.filter(t => t.period === p).map(t => '<span class="' + (t.n === Season.theme ? 't2' : seen.includes(t.name) ? 't1' : 'no') + '">' + T(t.name) + ' <small>' + T(t.game === 'ball' ? 'THROW' : 'HUNT') + '</small></span>').join('')).join('') + '</div><button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'awards') {
      const d = Rewards.load();
      h += '<p>' + T('AWARDS') + ' · ' + d.awards.length + '/' + Rewards.AWARDS.length + '</p><div class="book">' + Rewards.AWARDS.map(a => '<span class="' + (d.awards.includes(a.id) ? 't2' : 'no') + '">' + (d.awards.includes(a.id) ? '★ ' : '') + T(a.name) + (a.tier ? ' ' + a.tier : '') + ' <small>' + (a.need ? T(a.about, a.need[1]) + (d.awards.includes(a.id) ? '' : ' (' + Rewards.progress(a) + '/' + a.need[1] + ')') : T(a.about)) + '</small></span>').join('') + '</div><div class="line"><button data-a="ranks">' + T('LEADERBOARD') + '</button><button data-a="main">' + T('BACK') + '</button></div>';
    } else if (page === 'ranks') {
      h += '<p>' + T('LEADERBOARD') + '</p>' + (board === null ? '<p>…</p>' : board === 'off' ? '<p>' + T('The leaderboard is not switched on yet.') + '</p>' : board.length ? '<div class="book">' + board.slice(0, 20).map((r, i) => '<span>' + (i + 1) + '. ' + esc(String(r.name).slice(0, 16)) + ' <small>' + T('Wins {0} · Losses {1}', r.wins | 0, 0).split('·')[0] + '</small></span>').join('') + '</div>' : '<p>' + T('Nobody is on it yet. Sign in and play.') + '</p>') + '<button data-a="awards">' + T('BACK') + '</button>';
    } else if (page === 'book') {
      let mine = []; const v = store.get('bh_book'); if (Array.isArray(v)) mine = v.filter(id => Items.ITEMS[id]);
      const total = Items.ITEMS.filter(it => !it.tool).length, list = mine.filter(id => !Items.ITEMS[id].tool).sort((a, b) => Items.ITEMS[b].tier - Items.ITEMS[a].tier || a - b);
      h += '<p>' + T('ITEM BOOK') + ' · ' + list.length + '/' + total + '</p>' + (list.length ? '<div class="book">' + list.map(id => { const it = Items.ITEMS[id]; return '<span class="t' + it.tier + '">' + esc(trName(it.name)) + ' <small>' + it.tags.map(t => T(t)).join(' + ') + '</small></span>'; }).join('') + '</div>' : '<p>' + T('Open crates to fill it.') + '</p>') + '<button data-a="locker">' + T('BACK') + '</button>';
    } else if (page === 'modes') {
      h += '<p>' + T('MODES') + '</p><div class="modes">' + Modes.LIST.map(m => '<button data-a="m:' + m.id + '">' + T(m.name) + '<small>' + T(m.about) + (best(m.id) ? ' · ' + T('BEST {0}', best(m.id)) : '') + '</small></button>').join('') + '<button data-a="build">' + T('LEVEL BUILDER') + '<small>' + T('Make your own map and play it.') + '</small></button></div><button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'daily') {
      const day = Modes.today(), ready = Daily.chestReady(day), streak = Daily.chestStreak(day);
      let prize = '';
      if (loot) { const it = loot.item && Cosmetics.item(loot.item.slot, loot.item.n);
        prize = '<div class="prize" style="--tier:' + (it ? Cosmetics.TIERS[it.tier].css : '#ffe14a') + '">' + (it ? '<img alt="" src="' + HeistUI.icon(loot.item.slot, loot.item.n, false) + '"><b>' + esc(trName(it.name)) + '</b><small>' + T(Cosmetics.TIERS[it.tier].name) + ' · ' + T('NOW IN YOUR LOCKER') + '</small>' : '<b class="big">+' + loot.coins + '</b><small>' + T('COINS') + '</small>') + '</div>'; }
      h += '<p>' + T('DAILY CHEST') + '</p><div class="chestbox">' + Daily.chest(!ready) + prize + '</div><p>' + T('Day {0} in a row', streak) + '</p><div class="days">' + [1, 2, 3, 4, 5, 6, 7].map(d => '<i class="' + (d <= Math.min(7, streak - (ready ? 1 : 0)) ? 'got' : d === Math.min(7, streak) && ready ? 'now' : '') + '">' + d + '</i>').join('') + '</div>'
        + (ready ? '<button class="big openit" data-a="openchest">' + T('OPEN') + '</button>' : '<p>' + T('Come back tomorrow for another one.') + '</p>') + '<button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'quests') {
      const list = Daily.quests(Modes.today());
      h += '<p>' + T('DAILY QUESTS') + '</p>' + list.map(q => '<div class="quest' + (q.done ? ' done' : '') + '"><b>' + q.parts.map(p => T(p.text, p.n)).join(' + ') + '</b><em>' + (q.done ? '✔' : '+' + q.coins) + '</em><u><s style="width:' + Math.round(q.have / q.n * 100) + '%"></s></u><small>' + q.have + ' / ' + q.n + '</small></div>').join('')
        + '<p>' + T('Three new ones every day.') + '</p><button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'ranked') {
      const s = Daily.standing(), r = Daily.RANKS[s.rank];
      h += '<p>' + T('YOUR RANK') + '</p><div class="myrank" style="--a:' + r.a + ';--b:' + r.b + '">' + Daily.badge(s.rank, 96) + '<b>' + T(r.name) + '</b><u><s style="width:' + Math.round(s.part * 100) + '%"></s></u><small>' + (s.next === null ? T('{0} points', s.points) : s.points + ' / ' + s.next) + '</small></div>'
        + '<p class="record">' + T('Wins {0} · Losses {1}', s.wins, s.losses) + '</p><div class="ladder">' + Daily.RANKS.map((q, i) => '<div' + (i === s.rank ? ' class="on"' : '') + '>' + Daily.badge(i, 34) + '<span>' + T(q.name) + '</span><small>' + q.at + '</small></div>').reverse().join('') + '</div>'
        + '<p>' + T('Ranks move only in ranked matches, against real players: a win goes up, a loss goes down.') + '</p><button class="big" data-a="rankfind">' + T('PLAY RANKED') + '</button><button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'wheel') {
      h += wheelPage();
    } else if (page === 'locker') {
      h += shopPage();
    } else if (page === 'friends') {
      if (busy) h += '<p>' + T('Looking for the room…') + '</p><button data-a="leave">' + T('CANCEL') + '</button>';
      else if (!Party.on) h += '<button class="big" data-a="create">' + T('CREATE ROOM') + '</button><p>' + T("or type a friend's room code") + '</p><div class="line"><input id="code" maxlength="5" placeholder="' + T('CODE') + '" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(code) + '"><button data-a="join">' + T('JOIN') + '</button></div><div class="line"><button data-a="pals">' + T('MY FRIENDS') + (Social.unreadAll() ? ' (' + Social.unreadAll() + ')' : '') + '</button><button data-a="rooms">' + T('OPEN ROOMS') + '</button></div><button data-a="main">' + T('BACK') + '</button>';
      else {
        const list = Party.host || !Party.others.length ? Party.members() : Party.others;
        h = '<p>' + T('ROOM CODE') + '</p><div class="code">' + esc(Party.code) + '</div><p>' + T('WAITING FOR PLAYERS {0}/5', Math.min(5, list.length)) + '</p><div class="slots">' + [0, 1, 2, 3, 4].filter(i => list[i]).map(i => list[i] ? '<div class="on">' + (list[i].id === (Party.host ? Party.me : Party.hostId) ? '<b class="host">' + T('HOST') + '</b> ' : '') + esc(list[i].name) + (list[i].id === Party.me ? ' ' + T('(you)') : '<span class="acts"><button data-a="mute:' + esc(list[i].name) + '">' + T(Social.isMuted(list[i].name) ? 'UNMUTE' : 'MUTE') + '</button><button data-a="rep:' + esc(list[i].name) + '">' + T('REPORT') + '</button></span>') + '</div>' : '<div>' + T('waiting…') + '</div>').join('') + '</div><p>' + T('You need at least 2 players. One is drawn as the gorilla and the rest are chimps.') + '</p>'
          + '<p>' + summary(Party.host ? rules() : shown || rules()) + '</p>' + (Party.host ? '<div class="line"><button data-a="rules">' + T('GAME SETTINGS') + '</button><button class="big" data-a="startroom"' + (list.length < 2 ? ' disabled' : '') + '>' + T('START') + '</button></div>' : '<p>' + T('Waiting for the host to start…') + '</p>') + (Party.host ? '<button data-a="public">' + T(Party.random ? 'OPEN TO ANYONE: ON' : 'OPEN TO ANYONE: OFF') + '</button>' : '') + (Acc.name && !Party.random ? '<button data-a="pals">' + T('INVITE A FRIEND') + '</button>' : '') + '<div class="line"><button data-a="copy">' + T('COPY INVITE') + '</button><button data-a="leave">' + T('LEAVE') + '</button></div>';
      }
    } else if (page === 'account') {
      if (Acc.name) h += '<p>' + T('Signed in as {0}', Acc.name) + '</p><p>' + T('Wins {0} · Losses {1}', Acc.stats.wins, Acc.stats.losses) + '</p><p>' + T('Friends see this name in your room.') + '</p><button data-a="out">' + T('SIGN OUT') + '</button><button data-a="main">' + T('BACK') + '</button>';
      else h += '<input id="name" maxlength="16" placeholder="' + T('NAME') + '" autocomplete="username" autocapitalize="off" spellcheck="false" value="' + esc(typed.name) + '"><input id="pass" type="password" maxlength="60" placeholder="' + T('PASSWORD') + '" autocomplete="current-password" value="' + esc(typed.pass) + '">'
        + '<label><input id="agree" type="checkbox"><span>' + T('I accept the') + ' <a href="privacy.html" target="_blank" rel="noopener">' + T('privacy page') + '</a> ' + T('(to sign up)') + '</span></label><div class="line"><button data-a="up"' + (busy ? ' disabled' : '') + '>' + T('SIGN UP') + '</button><button data-a="in"' + (busy ? ' disabled' : '') + '>' + T('SIGN IN') + '</button></div>' + (!locked() ? '<button data-a="main">' + T('BACK') + '</button>' : offline ? '<button data-a="skip">' + T('PLAY OFFLINE') + '</button>' : '');
    } else {
      h += '<p>' + T('One player is drawn as the giant gorilla. The chimps steal 10 bananas and carry them to their flag. The longer you go without being the gorilla, the better your odds.') + '</p><p>' + T('Red on the ground means move. Roll to dodge, jump a shockwave, slide between his legs.') + '</p><p>' + T('The bananas are at the top of the mountain. Climb up, then slide home. Watch out for rolling boulders and the mudslide.') + '</p><p>' + T('Every 20 seconds crates drop near the players. Walk into one for its power. Chimps take the wooden ones, the gorilla takes the dark ones.') + '</p><p>' + T('Before each round you pick 2 tools out of 50. Use them with keys 1 and 2 or by tapping them. They recharge.') + '</p><p>' + T('Chimps can stand by a knocked-out friend to get them up, jump on the gorilla from behind to steal his hat, hide in barrels and bushes, and throw peels (G). Z shouts where the gorilla is, X shouts for help.') + '</p><p>' + T('As the gorilla you can grab boulders and logs and throw them, flatten walls and thin trees with heavy blows, and follow footprints. When most bananas are gone you get a short second wind.') + '</p><p>' + T('There are 60 seasons, a new one every week. Each has its own game: throw things with B, or find ten hidden treats for coins.') + '</p><p>' + T('There are 400 different finds: 250 for chimps and 150 for the gorilla. Some give you a power, others are weapons or build things like walls, bounce pads and traps. They go into your 4 slots. Use one with keys 3-6 or by tapping it.') + '</p><p>' + T('As the gorilla, keep clicking for a three-hit combo. Right click cycles rock, triple rock and great slam. You can walk while you attack.') + '</p><p>' + T(PHONE ? 'Left thumb moves (push all the way to sprint). Right thumb looks. Buttons jump, slide, roll and emote.' : 'WASD move · SHIFT sprint · SPACE jump · CTRL slide · Q roll · E throw or emote · ENTER chat') + '</p><button data-a="main">' + T('BACK') + '</button>';
    }
    const typing = document.activeElement && document.activeElement.id === 'dm';
    if (page !== 'locker') { preview = {}; picked = null; }
    el.classList.toggle('shop', page === 'locker');
    const grid = el.querySelector('.shopgrid'), was = grid && [grid.dataset.k, grid.scrollTop];
    const at = shownPage === page ? el.scrollTop : 0; if (shownPage !== page) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }          /* a new page eases in; the same page redrawn stays still */
    shownPage = page;
    el.innerHTML = h + (msg ? '<p class="warn">' + T(msg) + '</p>' : '');
    if (page === 'friends' && Party.on && !busy) HeistUI.beginLobby(Party.code); else HeistUI.endLobby();
    el.scrollTop = at; const after = el.querySelector('.shopgrid'); if (after && was && after.dataset.k === was[0]) after.scrollTop = was[1]; if (after) paintCards(after); const box_ = el.querySelector('.talk'); if (box_) box_.scrollTop = box_.scrollHeight; if (typing) { const i = el.querySelector('#dm'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }
  /* on a phone: go full screen and stay sideways, where the phone allows it (iPhones do not) */
  function fill() { if (!PHONE) return; try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) { /* not allowed here */ } }
  let palName = '', talkWith = '', sure = '', draft = '';
  async function talk() { const to = talkWith, text = draft; if (!text.trim()) return; draft = ''; const why = await Social.message(to, text); if (why && why.trim()) { msg = why; draft = why === 'No internet connection' ? text : ''; } if (page === 'talk') render(); }
  async function pals() { page = 'pals'; render(); if (!Acc.name) return; try { await Social.friends(); } catch (e) { msg = 'Could not reach your friends list'; } if (page === 'pals') render(); }
  async function room(make) {
    msg = ''; busy = true; render();
    try { await (make ? Party.create() : Party.join(code)); busy = false; } catch (e) { Party.leave(); busy = false; msg = e.message; }
    render();
  }
  /* strangers: look until at least one other person turns up, gather in a room, start when everyone is in */
  let hunt = 0, found = 1;
  let ranked = false, joins = [], filled = 0;          /* filled: the pretend joining while nobody else is searching */
  function stopFinding() { clearInterval(hunt); hunt = 0; joins.forEach(clearTimeout); joins = []; Match.stop(); }
  /* nobody else turned up: the match goes ahead with computer players who look like anybody. It never counts for rank */
  function withBots() { stopFinding(); found = 5; page = 'main'; close(); document.body.classList.remove('menu'); HeistUI.begin(true); }
  function find() {
    stopFinding(); page = 'random'; msg = ''; found = 1; filled = 1; Party.nick = nickFor(Math.random()); render();
    const show = n => { if (n !== found && page === 'random') { found = n; beep(600 + n * 90, 900 + n * 90, 0.08, 'square', 0.05); render(); } };
    if (!ranked) { let at = 2500; joins = [2, 3, 4, 5].map(n => { at += 1800 + Math.random() * 1600; return setTimeout(() => { filled = n; show(n); }, at); }); }
    Match.start({
      ranked, count: n => show(Math.max(n, filled)),
      alone: () => { show(5); joins.push(setTimeout(withBots, 900)); },
      failed: why => { msg = why; page = 'main'; render(); },
      found: async (code, host, others) => {
        found = others + 1; render();
        try { await Party.open(code, host, true); } catch (e) { Party.leave(); if (page === 'random') find(); return; }
        if (page !== 'random') { Party.leave(); return; }
        if (!host) return;          /* the host's vote takes us from here */
        const t0 = Date.now(); let full = 0;
        hunt = setInterval(() => {
          const n = Party.members().length, waited = Date.now() - t0;
          if (n > others) full = full || Date.now();
          if ((full && Date.now() - full > 1500) || (waited > 9000 && n > 1)) { stopFinding(); page = 'main'; close(); document.body.classList.remove('menu'); HeistUI.beginRoom(); }
          else if (waited > 9000) { HeistUI.leaveRoom(); if (ranked) find(); else withBots(); }
        }, 300);
      }
    });
  }
  const VIBE_NAMES = { mix: 'MIX', party: 'JUNGLE PARTY', stadium: 'STADIUM HYPE', heist: 'SNEAKY HEIST' };
  const vibeLabel = () => '♪ ' + T('VIBE: {0}', T(VIBE_NAMES[Music.vibe]));
  function leave() { HeistUI.leaveRoom(); busy = false; msg = ''; }
  async function click(a) {
    msg = ''; Music.fx('click', 0.55);
    if (a === 'random' || a === 'rankfind') { ranked = a === 'rankfind'; fill(); return find(); }
    if (a === 'music') { Music.toggle(); return render(); }
    if (a === 'vibe') { Music.nextVibe(); return render(); }
    if (a === 'modes') { page = 'modes'; return render(); }
    if (a === 'book') { page = 'book'; return render(); }
    if (a === 'awards') { page = 'awards'; return render(); }
    if (a === 'seasons') { page = 'seasons'; return render(); }
    if (a === 'settings') { waiting = null; page = 'settings'; return render(); }
    if (a === 'keys') { page = 'keys'; return render(); }
    if (a.startsWith('t:')) { const k = a.slice(2); Settings.set(k, !Settings.get(k)); if (k === 'blind') Settings.apply(); return render(); }
    if (a.startsWith('k_:')) { waiting = a.slice(3); return render(); }
    if (a === 'kreset') { Settings.set('keys', {}); waiting = null; return render(); }
    if (a === 'layout') { Layout.open(); return; }
    if (a !== 'rooms' && !a.startsWith('rjoin:')) Social.stopLooking();
    if (a === 'pals') { sure = ''; return pals(); }
    if (a.startsWith('psure:')) { sure = a.slice(6); return render(); }
    if (a === 'pkeep') { sure = ''; return render(); }
    if (a.startsWith('talk:')) { talkWith = a.slice(5); draft = ''; page = 'talk'; Social.markRead(talkWith); Social.listen(); return render(); }
    if (a === 'dmsend') return talk();
    if (a === 'padd' || a.startsWith('pyes:') || a.startsWith('pno:') || a.startsWith('pdel:')) {
      sure = '';
      try { if (a === 'padd') { const r = await Social.add(palName); msg = r === 'accepted' ? 'You are friends now' : 'Friend request sent'; palName = ''; } else if (a.startsWith('pdel:')) await Social.remove(a.slice(5)); else await Social.answer(a.slice(a.indexOf(':') + 1), a[1] === 'y'); } catch (e) { msg = e.message; }
      const note = msg; await pals(); msg = note; return render();
    }
    if (a.startsWith('pinv:')) { try { await Social.send(a.slice(5), Party.code); msg = 'Invite sent'; } catch (e) { msg = e.message; } return render(); }
    if (a === 'rooms') { page = 'rooms'; render(); try { await Social.look(); } catch (e) { msg = e.message; } return render(); }
    if (a.startsWith('rjoin:')) { Social.stopLooking(); page = 'friends'; busy = true; msg = ''; render(); fill(); try { await Party.open(a.slice(6), false, true); busy = false; } catch (e) { Party.leave(); busy = false; msg = e.message; } return render(); }
    if (a === 'public') { Party.random = !Party.random; Party.nick = Party.nick || nickFor(Party.me); document.body.classList.toggle('randoms', Party.random); try { await Social.open(Party.random); } catch (e) { msg = e.message; } Party.roster(); return render(); }
    if (a.startsWith('mute:')) { Social.mute(a.slice(5)); return render(); }
    if (a.startsWith('rep:')) { const name = a.slice(4), said = (HeistUI.H ? HeistUI.H.chat : []).filter(m => m.who === name).slice(-8).map(m => m.text).join(' | '); try { await Social.report(name, said); msg = 'Reported. Thank you!'; } catch (e) { msg = e.message; } return render(); }
    if (locked() && !(a.startsWith('l:') || a === 'up' || a === 'in' || a === 'skip')) return;
    if (a === 'skip') { skipped = true; gate = false; page = 'main'; return render(); }          /* only offered when the sign-in server cannot be reached */
    if (a === 'ranks') { page = 'ranks'; return ranks(); }
    if (a === 'build') return Builder.open();
    if (a.startsWith('m:')) { fill(); if (Party.on) HeistUI.leaveRoom(); page = 'main'; close(); document.body.classList.remove('menu'); HeistUI.beginMode(a.slice(2)); return; }
    if (a === 'level') { store.set('bh_level', (level() + 1) % 3); return render(); }
    if (a === 'stopfind') { stopFinding(); if (Party.on) HeistUI.leaveRoom(); page = 'main'; return render(); }
    if (a === 'solo') { if (Party.on) HeistUI.leaveRoom(); fill(); close(); document.body.classList.remove('menu'); HeistUI.begin(); return; }
    if (a === 'install') { if (offer) { const o = offer; offer = null; o.prompt(); return; } page = 'install'; return render(); }
    if (a === 'rules') { page = 'rules'; return render(); }
    if (a.startsWith('r:')) { const [, k, d] = a.split(':'); turn(k, +d); return render(); }
    if (a === 'custom') { fill(); page = 'main'; close(); document.body.classList.remove('menu'); HeistUI.beginCustom(); return; }
    if (a === 'daily' || a === 'quests' || a === 'ranked') { page = a; loot = null; Daily.check(Modes.today()); return render(); }
    if (a === 'wheel') { page = 'wheel'; if (turn_ && Date.now() - turn_.at >= SPIN) turn_ = null; idleFaces = null; return render(); }
    if (a === 'spin') return spinWheel();
    if (a === 'wwear') { const q = turn_ && turn_.won; if (!q) return render(); who = q.slot === 6 ? 'chimp' : who; part_ = q.slot; wearIt(q.n); picked = q.n; page = 'locker'; return render(); }
    if (a === 'openchest') { loot = Daily.openChest(Modes.today()); if (loot) { beep(300, 900, 0.3, 'triangle', 0.14); setTimeout(() => beep(900, 1500, 0.35, 'square', 0.09), 260); } return render(); }
    if (a.startsWith('w:')) { who = a.slice(2); if (who !== 'chimp' && part_ === 6) part_ = 3; picked = null; preview = {}; return render(); }
    if (a.startsWith('tab:')) { part_ = +a.slice(4); picked = null; preview = {}; return render(); }
    if (a.startsWith('f:')) { mineOnly = a === 'f:1'; return render(); }
    if (a.startsWith('it:')) { tapItem(+a.slice(3)); return render(); }
    if (a === 'getit') { const [, side] = sideKey(); if (picked !== null && Rewards.buy(side, part_, picked)) { wearIt(picked); HeistUI.celebrate(true); Music.fx('cheer', 0.6); beep(700, 1400, 0.3, 'triangle', 0.1); } else msg = 'Not enough coins yet. Play to earn more.'; return render(); }
    if (a.startsWith('k:')) { const [, i, d] = a.split(':'), look = worn(); look[+i] = (look[+i] + +d + LOOK_N[+i]) % LOOK_N[+i]; store.set(sideKey()[0], look); return render(); }
    if (a === 'kr') { const [key, side] = sideKey(), look = worn(); for (const k of [0, 1, 2, 3, 4, 7]) { const mine = Array.from({ length: LOOK_N[k] }, (_, n) => n).filter(n => Rewards.owns(side, k, n)); look[k] = mine[Math.random() * mine.length | 0] || 0; } store.set(key, look); preview = {}; picked = null; return render(); }
    if (a === 'locker' || a === 'friends' || a === 'main' || a === 'how' || a === 'account' || a === 'lang') page = a;
    else if (a.startsWith('l:')) { I18N.set(a.slice(2)); HeistUI.relabel(); store.set('bh_asked_lang', 1); page = locked() ? 'account' : 'main'; }
    else if (a === 'create') { fill(); return room(true); }
    else if (a === 'join') { fill(); return room(false); }
    else if (a === 'leave') leave();
    else if (a === 'startroom') { if (Party.members().length < 2) msg = 'A match needs at least 2 players.'; else { fill(); HeistUI.beginRoom(); return; } }
    else if (a === 'copy') { const url = location.origin + location.pathname + '?room=' + Party.code; try { await navigator.clipboard.writeText(url); msg = 'Invite link copied'; } catch (e) { msg = url; } }
    else if (a === 'out') { Acc.signOut(); gate = true; skipped = false; page = 'account'; }
    else if (a === 'up' || a === 'in') {
      const agree = document.getElementById('agree').checked; busy = true; render();
      try { await (a === 'up' ? Acc.signUp(typed.name.trim(), typed.pass, agree) : Acc.signIn(typed.name.trim(), typed.pass)); typed = { name: '', pass: '' }; gate = false; page = 'main'; if (invited) { code = invited; invited = ''; page = 'friends'; busy = false; render(); return room(false); } } catch (e) { msg = e.message; if (e.message === 'No internet connection') offline = true; }
      busy = false;
    }
    render();
  }
  let gate = false, skipped = false, invited = '';
  const locked = () => gate && !Acc.name;
  function open() {
    if (!window.SS_FILE && !skipped && !Acc.name && !store.get('dd_session')) { gate = true; page = store.get('bh_asked_lang') ? 'account' : 'lang'; }
    render();
  }
  function close() { stopFinding(); msg = ''; busy = false; }
  /* a friend's invite: asked wherever you are, in the menu or in the middle of a match */
  let invbox = null, invShown = null, heardAt = 0;
  function invitePop() {
    if (!window.Social) return;
    if (Acc.name && Date.now() > heardAt) { heardAt = Date.now() + 15000; Social.listen(); }          /* (does nothing while the line is up) */
    const q = Social.invite, want = q && !(Party.on && Party.code === q.code) ? q : null;
    if (want === invShown) return; invShown = want;
    if (!want) { if (invbox) invbox.style.display = 'none'; return; }
    if (!invbox) { invbox = document.createElement('div'); invbox.id = 'invitebox'; document.body.appendChild(invbox); invbox.addEventListener('pointerdown', e => e.stopPropagation()); invbox.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (b) answerInvite(b.dataset.y === '1'); }); }
    invbox.innerHTML = '<b>' + T('{0} INVITED YOU', want.from) + '</b>' + (!HeistUI.inMenu || Party.on ? '<small>' + T('Joining leaves what you are doing now.') + '</small>' : '') + '<div><button data-y="1">' + T('YES') + '</button><button data-y="0">' + T('NO') + '</button></div>';
    invbox.style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock(); beep(900, 1400, 0.2, 'square', 0.09);
  }
  function answerInvite(yes) {
    const q = invShown; Social.clearInvite(); invitePop(); if (!yes || !q) return;
    stopFinding(); if (!HeistUI.inMenu) HeistUI.toMenu(); else if (Party.on) HeistUI.leaveRoom();
    open(); code = q.code; page = 'friends'; fill(); room(false);
  }
  setInterval(invitePop, 500);
  addEventListener('DOMContentLoaded', () => {
    const el = box();
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.a) { wake(); beep(520, 700, 0.07, 'square', 0.04); click(b.dataset.a); } });
    el.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.s) Settings.set(e.target.dataset.s, +e.target.value); if (e.target.id === 'pal') palName = e.target.value; if (e.target.id === 'dm') draft = e.target.value; if (e.target.id === 'code') code = e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (e.target.id === 'name') typed.name = e.target.value; if (e.target.id === 'pass') typed.pass = e.target.value; });
    el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.id === 'code') click('join'); if (e.key === 'Enter' && e.target.id === 'dm') click('dmsend'); if (e.key === 'Enter' && e.target.id === 'pass') click('in'); });
    const leave = () => { sure.style.display = 'none'; stopFinding(); page = 'main'; HeistUI.toMenu(); }, sure = document.getElementById('sure');
    /* one stray click must not throw a match away: in the middle of one, it asks first */
    document.getElementById('home').addEventListener('click', e => { e.currentTarget.blur(); if (!HeistUI.busy) return leave(); sure.querySelector('p').textContent = T('Leave the match?'); sure.querySelector('.yes').textContent = T('YES, LEAVE'); sure.querySelector('.no').textContent = T('KEEP PLAYING'); sure.style.display = 'flex'; });
    sure.querySelector('.yes').addEventListener('click', leave);
    sure.querySelector('.no').addEventListener('click', () => { sure.style.display = 'none'; });
    addEventListener('keydown', e => { if (e.code === 'Escape') sure.style.display = 'none'; });
    Party.onChange = () => { if (HeistUI.inMenu || HeistUI.lobby) render(); };
    Social.onChange = from => { if (from && HeistUI.inMenu) { if (page === 'talk' && from.toLowerCase() === talkWith.toLowerCase()) { Social.markRead(talkWith); beep(900, 1200, 0.08, 'square', 0.06); render(); } else if (page === 'pals' || page === 'main') { beep(700, 1100, 0.15, 'square', 0.08); render(); } return; } if (HeistUI.inMenu && (page === 'main' || page === 'rooms')) { render(); if (Social.invite) beep(700, 1200, 0.3, 'triangle', 0.12); } };
    Party.onMessage = (d, from) => {
      if (d.t === 'vc') { if (Party.host && d.to && d.to !== Party.me) { Party.send(Object.assign({}, d, { who: from }), d.to); } else Voice.hear(d, Party.host ? from : d.who); return; }
      if (d.t === 'lob') { HeistUI.lobbyHear(d, from); return; }
      if (d.t === 'left') HeistUI.lobbyGone(from);
      if (d.t === 'start' || d.t === 'vote' || d.t === 'roll' || d.t === 'pick' || d.t === 'tally' || d.t === 'chosen') HeistUI.endLobby();
      if (d.t === 'joined') tell();
      if (d.t === 'rules') { if (!Party.host && d.r) { shown = Object.assign(Heist.rulesOf(d.r), { map: MAPS().includes(d.r.map) ? d.r.map : 'vote' }); if (HeistUI.inMenu || HeistUI.lobby) render(); } }
      else if (d.t === 'left') HeistUI.someoneLeft(from);
      else if (d.t === 'gone') { if (!Party.host) HeistUI.gone(d); }
      else if (d.t === 'roll') { if (!Party.host && Array.isArray(d.list) && d.list.length <= 6) { const list = d.list.map(e => ({ name: String(e && e.name).replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 16), odds: Math.max(0, Math.min(1, +(e && e.odds) || 0)) })), w = d.winner | 0; if (list[w]) HeistUI.showRoll(list, w, null); } }
      else if (d.t === 'vote' || d.t === 'pick' || d.t === 'tally' || d.t === 'chosen') { if (!Party.host && d.t === 'vote') { stopFinding(); page = 'main'; close(); document.body.classList.remove('menu'); } HeistUI.ballot(d, from); }
      else if (d.t !== 'joined') HeistUI.session.receive(d, from);
    };
    Party.onEnd = why => { if (page === 'random') { setTimeout(find, 0); return; } const strangers = document.body.classList.contains('randoms'), playing = !HeistUI.inMenu, host = HeistUI.hostName; stopFinding();
      if (why === 'The host left' && host) HeistUI.gone({ name: host, gorilla: HeistUI.hostWasGorilla });
      if (why === 'The host left' && strangers && playing) { HeistUI.toMenu(); find(); return; }
      HeistUI.toMenu(); page = strangers ? 'main' : 'friends'; busy = false; msg = why; render(); };
    addEventListener('pagehide', () => Party.leave());
    if (window.SS_FILE) return;
    Acc.restore();
    /* an installed app can sit open for days: when a newer version is on the site, load it (only ever from the menu) */
    const mine = (document.querySelector('meta[name=build]') || {}).content;
    const fresh = async () => {
      if (!mine || mine === 'dev') return;
      try { const r = await fetch('version.txt?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = (await r.text()).trim();
        if (v && v !== mine && HeistUI.inMenu && !Party.on && !Match.on && sessionStorage.getItem('bh_tried') !== v) { sessionStorage.setItem('bh_tried', v); location.reload(); } } catch (e) { /* no connection */ }
    };
    fresh(); setInterval(fresh, 60000); addEventListener('visibilitychange', () => { if (!document.hidden) fresh(); });
    /* an invite link drops you straight into the room */
    const invite = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (invite.length === 5) { if (locked()) invited = invite; else { code = invite; page = 'friends'; room(false); } }          /* asked in by a friend: sign in first, then in you go */
  });
  return { get tab() { return part_; }, get ranked() { return ranked; }, tryOn, upload, level, key: newKey, get waiting() { return page === 'keys' && HeistUI.inMenu ? waiting : null; }, open, close, record, Acc, rules, search: () => find(), room: () => { page = 'friends'; render(); }, get page() { return page; }, get who() { return who; } };
})();

/* drag the phone's buttons to where your thumbs are */
window.Layout = (() => {
  const IDS = ['jump', 'slide', 'roll', 'throw', 'peel', 'ping', 'splash'];
  let from = null, bar = null;
  function down(e) { const id = e.target.id; if (!IDS.includes(id)) return; e.preventDefault(); e.stopImmediatePropagation(); const p = Settings.get('pos')[id] || [0, 0]; from = { id, x: e.clientX - p[0], y: e.clientY - p[1] }; }
  function move(e) { if (!from) return; const pos = Object.assign({}, Settings.get('pos')); pos[from.id] = [Math.max(-innerWidth + 60, Math.min(innerWidth - 60, e.clientX - from.x)), Math.max(-innerHeight + 60, Math.min(innerHeight - 60, e.clientY - from.y))]; Settings.set('pos', pos); }
  const up = () => { from = null; };
  function close() { document.body.classList.remove('layout'); if (bar) bar.remove(); bar = null; removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); }
  function open() {
    close(); document.body.classList.add('layout'); bar = document.createElement('div'); bar.id = 'layoutbar';
    bar.innerHTML = '<p></p><button data-x="reset"></button><button data-x="done"></button>'; bar.querySelector('p').textContent = tr('Drag the buttons where you like them'); bar.children[1].textContent = tr('RESET'); bar.children[2].textContent = tr('DONE');
    bar.addEventListener('click', e => { if (e.target.dataset.x === 'reset') Settings.set('pos', {}); if (e.target.dataset.x === 'done') close(); }); document.body.appendChild(bar);
    addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up);
  }
  return { open, close };
})();
