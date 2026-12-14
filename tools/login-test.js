// Signed-in requests after the login has expired (it only lasts about an hour). Usage: node tools/login-test.js
global.setInterval = () => 0;
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
global.window = global; global.document = { getElementById: el, createElement: el };
global.addEventListener = () => {}; global.innerWidth = 960; global.innerHeight = 540; global.requestAnimationFrame = () => {};
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
// a pretend server: only the newest ticket works
let good = 'T0', ticket = 'R0', renewals = 0, rows = [];
const res = (status, data) => Promise.resolve({ ok: status < 300, status, text: () => Promise.resolve(data === null ? '' : JSON.stringify(data)) });
global.fetch = (url, o) => {
  const path = url.replace(/^https?:\/\/[^/]+/, ''), body = o.body ? JSON.parse(o.body) : {}, auth = o.headers.Authorization;
  if (path.startsWith('/auth/v1/token')) { if (body.refresh_token !== ticket) return res(400, { error_description: 'Invalid Refresh Token' }); renewals++; good = 'T' + renewals; ticket = 'R' + renewals; return res(200, { access_token: good, refresh_token: ticket, expires_in: 3600, user: { id: 'u1' } }); }
  if (auth && auth !== 'Bearer ' + good) return res(401, { message: 'JWT expired' });
  if (path.includes('submit_mode_score')) { if (!auth) return res(401, { message: 'sign in first' }); rows.push(body); return res(204, null); }
  return res(200, [{ username: 'me', score: 5, ms: 0 }]);
};
eval(require('fs').readFileSync(require('path').join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0]);
const D = window.DD, A = D.Account; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const login = (exp) => { good = 'T0'; ticket = 'R0'; renewals = 0; rows = []; A.session = { access_token: 'T0', refresh_token: 'R0', expires_at: exp }; A.user = { id: 'u1' }; A.profile = { username: 'me', best_stage: 3 }; };
const now = () => Math.floor(Date.now() / 1000);
(async () => {
  login(now() + 3000); ok((await A.modeBoard('rush', 'all')).length === 1 && renewals === 0, 'a fresh login just works');
  login(now() - 10); good = 'gone'; ok((await A.modeBoard('rush', 'all')).length === 1 && renewals === 1, 'an old login is renewed before the board is asked for');
  login(now() - 10); good = 'gone'; await A.submitMode('survival', 'all', 7, 0); ok(rows.length === 1 && rows[0].p_score === 7, 'a score sent after an hour is saved');
  login(now() + 3000); good = 'gone'; ok((await A.leaderboard()).length === 1 && renewals === 1, 'a wrong device clock: the server says expired, we renew and try again');
  login(now() - 10); good = 'gone'; const all = await Promise.all([A.modeBoard('rush', 'all'), A.leaderboard(), A.submitMode('rush', 'all', 3, 9)]); ok(all[0].length === 1 && all[1].length === 1 && rows.length === 1 && renewals === 1, 'three requests at once renew only once');
  login(now() - 10); good = 'gone'; ticket = 'used-up'; ok((await A.modeBoard('rush', 'all')).length === 1, 'even if the login is dead, the boards still load');
  D.CONFIG.askDifficulty = false; D.beginMode('survival', null, 2); ok(D.MRANKS.mode === 'survival' && D.MRANKS.diff === 2 && D.MRANKS.party === 1, 'the boards open on what you just played');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
