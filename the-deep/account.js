'use strict';
/* The Deep: accounts. A made-up name and a password, nothing else (no e-mail, no real name). The account server is
   only used to sign in and to keep your saved climb; playing with friends goes straight from one player to the other,
   never through it. The server calls are here and testable in Node; the panel is drawn at the bottom. */
(function (root) {
const URL_ = 'https://pjahfkdvahdfjleyfors.supabase.co', KEY = 'sb_publishable_2cL981OU2O07OL2I462R4g_3Ruwcy_x';
const BAD = ['fuck', 'fuk', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'porn', 'sex', 'nigg', 'fag', 'slut', 'whore', 'rape', 'nazi', 'hitler', 'penis', 'vagina', 'boob', 'anus', 'retard', 'kys', 'admin', 'moderator'];
const plain = s => String(s).toLowerCase().replace(/[013457@$]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' })[c]).replace(/[^a-z]/g, '').replace(/(.)\1{2,}/g, '$1');
const nameProblem = name => (!/^[A-Za-z0-9_]{3,16}$/.test(name) ? 'Names are 3 to 16 letters, numbers or _' : BAD.some(w => plain(name).includes(w)) || /\d{7,}/.test(name) ? 'That name is not allowed' : null);
/* a name from another player is only shown if it is one we would have accepted */
const cleanName = name => (typeof name === 'string' && !nameProblem(name) ? name : '');

/* fetch and storage are passed in so tests can stand in for the server */
function make(fetch_, storage) {
  const A = { session: null, name: '' };
  const read = () => { try { const s = JSON.parse(storage.getItem('deep_account')); if (s && s.session && s.session.refresh_token) { A.session = s.session; A.name = cleanName(s.name); } } catch (e) { /* signed out */ } };
  const write = () => { try { if (A.session) storage.setItem('deep_account', JSON.stringify({ session: A.session, name: A.name })); else storage.removeItem('deep_account'); } catch (e) { /* not kept */ } };
  async function call(path, method, body, token, keepalive) {
    let res; try { res = await fetch_(URL_ + path, { method, keepalive: !!keepalive, headers: Object.assign({ apikey: KEY, 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: body ? JSON.stringify(body) : undefined }); } catch (e) { const err = new Error('No internet connection'); err.offline = true; throw err; }
    let data = null; try { data = await res.json(); } catch (e) { /* empty */ }
    if (!res.ok) { const why = String((data && (data.error_code || data.msg || data.error_description || data.message)) || ''); const err = new Error(/already|exists/i.test(why) ? 'That name is taken' : /invalid_credentials|invalid login|invalid_grant/i.test(why) ? 'Wrong name or password' : res.status === 429 ? 'Wait a minute, then try again' : 'Something went wrong. Try again.'); err.status = res.status; throw err; }
    return data;
  }
  const email = name => name.toLowerCase() + '@players.dead-drop-zombies.onrender.com';          /* made up: nothing is ever sent */
  function take(data, name) { if (!data || !data.access_token) throw new Error('Something went wrong. Try again.'); A.session = { access_token: data.access_token, refresh_token: data.refresh_token, expires: Date.now() + (data.expires_in || 3600) * 1000 }; A.name = cleanName((data.user && data.user.user_metadata && data.user.user_metadata.username) || name); write(); }
  A.signUp = async (name, password) => { const bad = nameProblem(name); if (bad) throw new Error(bad); if (String(password).length < 6) throw new Error('Passwords need at least 6 characters'); take(await call('/auth/v1/signup', 'POST', { email: email(name), password, data: { username: name } }), name); };
  A.signIn = async (name, password) => { if (!/^[A-Za-z0-9_]{3,16}$/.test(name) || !password) throw new Error('Wrong name or password'); take(await call('/auth/v1/token?grant_type=password', 'POST', { email: email(name), password }), name); };
  A.signOut = () => { A.session = null; A.name = ''; write(); };
  let renewing = null;
  async function token() {
    if (!A.session) throw new Error('Wrong name or password');
    if (Date.now() < A.session.expires - 60000) return A.session.access_token;
    if (!renewing) renewing = call('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: A.session.refresh_token }).then(d => take(d, A.name)).catch(e => { if (e.status === 400 || e.status === 401) A.signOut(); throw e; }).finally(() => { renewing = null; });
    await renewing; return A.session.access_token;
  }
  /* the saved climb, kept with the account: { save (or null once finished), when } */
  A.pull = async () => { const u = await call('/auth/v1/user', 'GET', null, await token()); const d = u && u.user_metadata && u.user_metadata.deep; return d && typeof d.when === 'number' ? { when: d.when, save: d.save || null } : null; };
  A.push = async (save, when, keepalive) => { await call('/auth/v1/user', 'PUT', { data: { deep: { save, when } } }, keepalive && A.session ? A.session.access_token : await token(), keepalive); };
  A.remove = async () => { await call('/rest/v1/rpc/delete_my_account', 'POST', {}, await token()); A.signOut(); };
  read();
  return A;
}
/* which climb wins: the one saved last (a finished climb counts too) */
const newer = (cloud, localWhen) => !!cloud && cloud.when > (localWhen || 0);

const Account = { make, newer, nameProblem, cleanName };
if (typeof module !== 'undefined' && module.exports) { module.exports = Account; return; }
root.DeepAccounts = Account;

/* ---------- the panel ---------- */
let box = null;
Account.panel = function (acc, opts) {
  const I = root.DeepI18n, doc = root.document;
  if (box) box.remove();
  box = doc.createElement('div'); box.id = 'acct';
  const lang = '<label class="lang"><span>Language</span><select id="alang" translate="no">' + I.LANGS.map(([k, v]) => '<option value="' + k + '"' + (k === I.lang ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></label>';
  box.innerHTML = '<div class="card"><b>ACCOUNT</b>' + lang + (acc.session
    ? '<p>Signed in as</p><strong translate="no">' + acc.name + '</strong><p>Your climb is saved to your account.</p><div class="row"><button id="aclose">BACK</button><button id="aout">SIGN OUT</button></div><button id="adel" class="quiet">DELETE ACCOUNT</button>'
    : '<input id="aname" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="Username"><input id="apass" type="password" maxlength="72" autocomplete="current-password" placeholder="Password"><small>Make up a name. Do not use your real one.</small><label class="tick"><input type="checkbox" id="aok"><span>I have read the privacy page</span></label><a href="privacy.html" target="_blank" rel="noopener">Privacy</a><div class="row"><button id="aup">SIGN UP</button><button id="ain">SIGN IN</button></div><button id="aclose" class="quiet">PLAY WITHOUT AN ACCOUNT</button>')
    + '<div id="amsg"></div></div>';
  doc.body.appendChild(box);
  const $ = id => box.querySelector('#' + id), say = text => { $('amsg').textContent = text; };
  const close = () => { box.remove(); box = null; if (!I.chosen) I.set(I.lang); opts.closed(); };
  $('alang').addEventListener('change', e => I.set(e.target.value));
  $('aclose').addEventListener('click', close);
  let busy = false;
  const run = async work => { if (busy) return; busy = true; say('One moment…'); try { await work(); } catch (e) { say(e.message); } busy = false; };
  if (acc.session) {
    $('aout').addEventListener('click', () => { acc.signOut(); opts.changed(); close(); });
    let sure = false;
    $('adel').addEventListener('click', () => { if (!sure) { sure = true; $('adel').textContent = 'PRESS AGAIN TO DELETE FOR GOOD'; say('This deletes your account in all our games.'); return; } run(async () => { await acc.remove(); opts.changed(); close(); }); });
  } else {
    $('aup').addEventListener('click', () => run(async () => {
      if (!$('aok').checked) throw new Error('Tick the privacy box first');
      let last = 0; try { last = +root.localStorage.getItem('deep_signup') || 0; } catch (e) { /* none */ } if (Date.now() - last < 60000) throw new Error('Wait a minute, then try again');
      await acc.signUp($('aname').value.trim(), $('apass').value); try { root.localStorage.setItem('deep_signup', Date.now()); } catch (e) { /* none */ }
      await opts.signedIn(); close();
    }));
    const signIn = () => run(async () => { await acc.signIn($('aname').value.trim(), $('apass').value); await opts.signedIn(); close(); });
    $('ain').addEventListener('click', signIn);
    $('apass').addEventListener('keydown', e => { if (e.key === 'Enter') signIn(); });
  }
};
Account.open = () => !!box;
})(this);
