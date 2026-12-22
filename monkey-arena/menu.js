'use strict';
/* the main menu: play, rooms for friends, signing up, how to play. Accounts are the same ones Dead Drop uses. */
window.Menu = (() => {
  const URL0 = 'https://pjahfkdvahdfjleyfors.supabase.co', KEY = 'sb_publishable_2cL981OU2O07OL2I462R4g_3Ruwcy_x';          /* the public key, meant to be in the page */
  const box = () => document.getElementById('menu');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (s, ...a) => esc(tr(s, ...a));
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } } };
  let page = 'main', msg = '', busy = false, code = '', typed = { name: '', pass: '' };

  /* ---------- account ---------- */
  const Acc = {
    session: null, name: '', stats: store.get('bh_stats') || { wins: 0, losses: 0 },
    async api(path, o) {
      const h = { apikey: KEY, 'Content-Type': 'application/json' }; if (o.token) h.Authorization = 'Bearer ' + o.token;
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
      Party.wanted = this.name;
    },
    check(name, pass) { if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) throw new Error('Name: 3-16 letters, numbers or _'); if (pass.length < 6) throw new Error('Password: at least 6 characters'); },
    email: n => n.toLowerCase() + '@players.dead-drop-zombies.onrender.com',
    async signUp(name, pass, agreed) { if (!agreed) throw new Error('Tick the box to accept the privacy page'); this.check(name, pass); const s = await this.api('/auth/v1/signup', { method: 'POST', body: { email: this.email(name), password: pass } }); if (!s || !s.access_token) throw new Error('Sign up is switched off right now'); this.take(s); this.save(); },
    async signIn(name, pass) { this.check(name, pass); this.take(await this.api('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: this.email(name), password: pass } })); },
    async restore() { const saved = store.get('dd_session'); if (!saved || !saved.refresh_token) return; try { this.take(await this.api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: saved.refresh_token } })); if (page === 'main') render(); } catch (e) { /* stay signed out */ } },
    signOut() { this.session = null; this.name = ''; Party.wanted = ''; store.set('dd_session', null); },
    async save() {
      store.set('bh_stats', this.stats); if (!this.session) return;
      try { if (Date.now() > this.session.until - 60000) this.take(await this.api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: this.session.refresh_token } })); await this.api('/auth/v1/user', { method: 'PUT', token: this.session.access_token, body: { data: { bh: this.stats } } }); } catch (e) { /* kept on this device, saved next time */ }
    }
  };
  const record = won => { Acc.stats[won ? 'wins' : 'losses']++; Acc.save(); };

  /* ---------- the pages ---------- */
  function render() {
    const el = box(); let h = '<h1>SILVERBACK<br>SNATCH</h1>';
    if (page === 'main') {
      h += '<button class="big" data-a="solo">' + T('PLAY') + '</button><button data-a="friends">' + T('PLAY WITH FRIENDS') + '</button><button data-a="account">' + (Acc.name ? T('ACCOUNT: {0}', Acc.name) : T('SIGN UP / SIGN IN')) + '</button><div class="line"><button data-a="how">' + T('HOW TO PLAY') + '</button><button data-a="lang">🌐 ' + esc(I18N.LANGS.find(l => l[0] === I18N.lang)[1]) + '</button></div>'
        + '<p>' + T('Wins {0} · Losses {1}', Acc.stats.wins, Acc.stats.losses) + '</p>';
    } else if (page === 'lang') {
      h += '<p>' + T('LANGUAGE') + '</p><div class="slots">' + I18N.LANGS.map(l => '<button data-a="l:' + l[0] + '"' + (l[0] === I18N.lang ? ' class="big"' : '') + '>' + l[1] + '</button>').join('') + '</div><button data-a="main">' + T('BACK') + '</button>';
    } else if (page === 'friends') {
      if (busy) h += '<p>' + T('Looking for the room…') + '</p><button data-a="leave">' + T('CANCEL') + '</button>';
      else if (!Party.on) h += '<button class="big" data-a="create">' + T('CREATE ROOM') + '</button><p>' + T("or type a friend's room code") + '</p><div class="line"><input id="code" maxlength="5" placeholder="' + T('CODE') + '" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(code) + '"><button data-a="join">' + T('JOIN') + '</button></div><button data-a="main">' + T('BACK') + '</button>';
      else {
        const list = Party.host || !Party.others.length ? Party.members() : Party.others;
        h += '<p>' + T('ROOM CODE') + '</p><div class="code">' + esc(Party.code) + '</div><p>' + T('WAITING FOR PLAYERS {0}/4', Math.min(4, list.length)) + '</p><div class="slots">' + [0, 1, 2, 3].map(i => list[i] ? '<div class="on">' + esc(list[i].name) + (list[i].id === Party.me ? ' ' + T('(you)') : '') + '</div>' : '<div>' + T('waiting…') + '</div>').join('') + '</div><p>' + T('Start when everyone is in. Computer players fill the rest, and one player is drawn as the gorilla.') + '</p>'
          + (Party.host ? '<button class="big" data-a="startroom">' + T('START') + '</button>' : '<p>' + T('Waiting for the host to start…') + '</p>') + '<div class="line"><button data-a="copy">' + T('COPY INVITE') + '</button><button data-a="leave">' + T('LEAVE') + '</button></div>';
      }
    } else if (page === 'account') {
      if (Acc.name) h += '<p>' + T('Signed in as {0}', Acc.name) + '</p><p>' + T('Wins {0} · Losses {1}', Acc.stats.wins, Acc.stats.losses) + '</p><p>' + T('Friends see this name in your room.') + '</p><button data-a="out">' + T('SIGN OUT') + '</button><button data-a="main">' + T('BACK') + '</button>';
      else h += '<input id="name" maxlength="16" placeholder="' + T('NAME') + '" autocomplete="username" autocapitalize="off" spellcheck="false" value="' + esc(typed.name) + '"><input id="pass" type="password" maxlength="60" placeholder="' + T('PASSWORD') + '" autocomplete="current-password" value="' + esc(typed.pass) + '">'
        + '<label><input id="agree" type="checkbox"><span>' + T('I accept the') + ' <a href="privacy.html" target="_blank" rel="noopener">' + T('privacy page') + '</a> ' + T('(to sign up)') + '</span></label><div class="line"><button data-a="up"' + (busy ? ' disabled' : '') + '>' + T('SIGN UP') + '</button><button data-a="in"' + (busy ? ' disabled' : '') + '>' + T('SIGN IN') + '</button></div><button data-a="main">' + T('BACK') + '</button>';
    } else {
      h += '<p>' + T('One player is drawn as the giant gorilla. The chimps steal 10 bananas and carry them to their flag. The longer you go without being the gorilla, the better your odds.') + '</p><p>' + T('Red on the ground means move. Roll to dodge, jump a shockwave, slide between his legs.') + '</p><p>' + T(PHONE ? 'Left thumb moves (push all the way to sprint). Right thumb looks. Buttons jump, slide, roll and emote.' : 'WASD move · SHIFT sprint · SPACE jump · CTRL slide · Q roll · E throw or emote · ENTER chat') + '</p><button data-a="main">' + T('BACK') + '</button>';
    }
    el.innerHTML = h + (msg ? '<p class="warn">' + T(msg) + '</p>' : '');
  }
  /* on a phone: go full screen and stay sideways, where the phone allows it (iPhones do not) */
  function fill() { if (!PHONE) return; try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) { /* not allowed here */ } }
  async function room(make) {
    msg = ''; busy = true; render();
    try { await (make ? Party.create() : Party.join(code)); busy = false; } catch (e) { Party.leave(); busy = false; msg = e.message; }
    render();
  }
  function leave() { HeistUI.leaveRoom(); busy = false; msg = ''; }
  async function click(a) {
    msg = '';
    if (a === 'solo') { fill(); close(); document.body.classList.remove('menu'); HeistUI.begin(); return; }
    if (a === 'friends' || a === 'main' || a === 'how' || a === 'account' || a === 'lang') page = a;
    else if (a.startsWith('l:')) { I18N.set(a.slice(2)); HeistUI.relabel(); page = 'main'; }
    else if (a === 'create') { fill(); return room(true); }
    else if (a === 'join') { fill(); return room(false); }
    else if (a === 'leave') leave();
    else if (a === 'startroom') { fill(); HeistUI.beginRoom(); return; }
    else if (a === 'copy') { const url = location.origin + location.pathname + '?room=' + Party.code; try { await navigator.clipboard.writeText(url); msg = 'Invite link copied'; } catch (e) { msg = url; } }
    else if (a === 'out') Acc.signOut();
    else if (a === 'up' || a === 'in') {
      const agree = document.getElementById('agree').checked; busy = true; render();
      try { await (a === 'up' ? Acc.signUp(typed.name.trim(), typed.pass, agree) : Acc.signIn(typed.name.trim(), typed.pass)); typed = { name: '', pass: '' }; page = 'main'; } catch (e) { msg = e.message; }
      busy = false;
    }
    render();
  }
  function open() { render(); }
  function close() { msg = ''; busy = false; }
  addEventListener('DOMContentLoaded', () => {
    const el = box();
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.a) { wake(); beep(520, 700, 0.07, 'square', 0.04); click(b.dataset.a); } });
    el.addEventListener('input', e => { if (e.target.id === 'code') code = e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (e.target.id === 'name') typed.name = e.target.value; if (e.target.id === 'pass') typed.pass = e.target.value; });
    el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.id === 'code') click('join'); if (e.key === 'Enter' && e.target.id === 'pass') click('in'); });
    document.getElementById('home').addEventListener('click', () => { page = 'main'; HeistUI.toMenu(); });
    Party.onChange = () => { if (HeistUI.inMenu) render(); };
    Party.onMessage = (d, from) => {
      if (d.t === 'left') HeistUI.session.left(from);
      else if (d.t === 'roll') { if (!Party.host && Array.isArray(d.list) && d.list.length <= 6) { const list = d.list.map(e => ({ name: String(e && e.name).replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 16), odds: Math.max(0, Math.min(1, +(e && e.odds) || 0)) })), w = d.winner | 0; if (list[w]) HeistUI.showRoll(list, w, null); } }
      else if (d.t !== 'joined') HeistUI.session.receive(d, from);
    };
    Party.onEnd = why => { if (!HeistUI.inMenu) HeistUI.toMenu(); page = 'friends'; busy = false; msg = why; render(); };
    addEventListener('pagehide', () => Party.leave());
    Acc.restore();
    /* an invite link drops you straight into the room */
    const invite = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (invite.length === 5) { code = invite; page = 'friends'; room(false); }
  });
  return { open, close, record, Acc };
})();
