// Many real online matches with players on different machines (run by GitHub Actions on the temporary branch match-test).
// env: MACHINE, MACHINES, ROOMS, SIZE, T0 (start time, seconds), TAG, PLAY (seconds), CHROME. Never touches Supabase.
const http = require('http'), fs = require('fs'), path = require('path'), E = process.env, n = k => +E[k];
const root = path.join(__dirname, '..');
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'privacy.html' : path.basename(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': 'text/html' }); r.end(d); } }); }).listen(0, async () => {
  const cfg = { machine: n('MACHINE'), machines: n('MACHINES'), rooms: n('ROOMS'), size: n('SIZE'), t0: n('T0') * 1000, tag: E.TAG, play: n('PLAY') * 1000, block: E.BLOCK === '1' };
  const b = await require('puppeteer-core').launch({ executablePath: E.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--mute-audio'] });
  const pg = await b.newPage(); pg.on('pageerror', e => console.log('PAGEERR ' + e.message)); await pg.goto('http://localhost:' + srv.address().port + '/');
  const res = await pg.evaluate(async cfg => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), until = t => wait(Math.max(0, t - Date.now())), CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const code = r => { let h = 2166136261; for (const c of cfg.tag + ':' + r) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; let o = ''; for (let i = 0; i < 5; i++) { o += CH[h % 31]; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; } return o; };
    const mine = []; for (let r = 0; r < cfg.rooms; r++) for (let s = 0; s < cfg.size; s++) if ((r + s * (1 + r % Math.max(1, cfg.machines - 1))) % cfg.machines === cfg.machine) mine.push([r, s]);
    const one = async ([r, s], k) => {
      const out = { late: Math.round((Date.now() - cfg.t0) / 1000), r, s, m: cfg.machine, joined: 0, members: 0, direct: 0, play: 0, mis: null, seed: null, got: 0, from: 0, gap: 0, supa: 0, err: '' };
      try {
        const f = document.createElement('iframe'); f.style.cssText = 'width:160px;height:90px'; f.src = 'zombie.html?lang=en&' + r + s; document.body.appendChild(f); await new Promise(q => f.onload = q);
        const w = f.contentWindow, D = w.DD; w.requestAnimationFrame = () => 0; const dead = () => { out.supa++; return { on() {}, async connect() { throw new Error('off'); }, close() {} }; };
        w.addEventListener('error', e => { out.err += 'JS:' + e.message + ';'; });
        if (cfg.block && s === cfg.size - 1) D.P2P.newPC = () => new w.RTCPeerConnection({ iceTransportPolicy: 'relay' });      /* a network that blocks direct links */
        D.Net.makeRT = dead; D.Inbox.makeRT = dead; const id = 'p' + cfg.tag + r + 'x' + s; D.Account.user = { id }; D.Account.profile = { username: 'bot' + r + '_' + s }; D.Account.session = { access_token: 'x' }; D.Account.loadFriends = async () => [];
        await until(cfg.t0 + (s ? 12000 + s * 1500 : 0) + (r % 10) * 300);
        for (let a = 0; a < 5; a++) { try { await D.Net.open(code(r), s === 0, cfg.size); out.joined = 1; out.url = D.Net.rt && D.Net.rt.url; break; } catch (e) { out.err = e.message; await wait(4000); } }
        if (!out.joined) return out; out.err = ''; D.enterLobby();
        await until(cfg.t0 + 62000); out.members = D.Net.count(); out.direct = D.P2P.count(); out.why = Object.values(D.P2P.peers).map(q => q.pc.iceConnectionState).join();
        if (!cfg.block && out.direct < cfg.size - 1) { await wait(3000); D.Net.leave(); return out; }
        const seen = {}; const oP = D.Net.gotPos.bind(D.Net); D.Net.gotPos = (from, p) => { const now = Date.now(); if (seen[from]) out.gap = Math.max(out.gap, now - seen[from].t); seen[from] = { t: now, c: (seen[from] ? seen[from].c : 0) + 1 }; out.got++; return oP(from, p); };
        if (s === 0) { await wait(1500); D.Net.start(); }
        const end = cfg.t0 + 68000 + cfg.play; let last = Date.now(), j = 0;
        while (Date.now() < end) { await wait(25); const now = Date.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (D.screen !== 'play') continue; out.play += dt; D.pwPending = false; const p = D.G.players[0]; p.inv = 3; p.hp = 100; j++; D.tick(dt, [{ x: Math.sin(j / 60) > -0.4 ? 1 : -1, jump: j % 30 < 8, shoot: j % 40 < 10, aimMode: 'auto' }]); if (D.G.mis) { out.mis = D.G.mis.id; } out.seed = D.LVSEED(); }
        out.from = Object.keys(seen).length; out.play = Math.round(out.play); out.members2 = D.Net.count(); out.direct2 = D.P2P.count(); out.bell = !!D.Net.rt; await wait(1500); D.Net.leave();
      } catch (e) { out.err += e.message; } return out;
    };
    return Promise.all(mine.map(one));
  }, cfg);
  for (const r of res) console.log('RESULT ' + JSON.stringify(r)); await b.close(); process.exit(0);
});
