/* CLUCKED UP! - friends by room code. Free public message servers find each other, then a direct link carries the match. */
(function () {
'use strict';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const mqttStr = s => { const b = new TextEncoder().encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const mqttPacket = (first, body) => { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0); return new Uint8Array([first, ...len, ...body]); };
/* the smallest message client over a WebSocket that will do */
function noticeboard(url, onMessage, onClose) {
  return new Promise((res, rej) => {
    let ws, buf = new Uint8Array(0), ping = 0, ready = false;
    const timer = setTimeout(() => fail(), 6000);
    const fail = () => { clearTimeout(timer); clearInterval(ping); try { ws.close(); } catch (e) { /* already closed */ } rej(new Error('no answer')); };
    const send = bytes => { if (ws.readyState === 1) ws.send(bytes); };
    const api = {
      sub(topic) { send(mqttPacket(0x82, [0, 1, ...mqttStr(topic), 0])); },
      pub(topic, bytes) { send(mqttPacket(0x30, [...mqttStr(topic), ...bytes])); },
      close() { clearInterval(ping); ws.onclose = null; send(new Uint8Array([0xE0, 0])); ws.close(); }
    };
    try { ws = new WebSocket(url, ['mqtt']); } catch (e) { fail(); return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => send(mqttPacket(0x10, [...mqttStr('MQTT'), 4, 2, 0, 60, ...mqttStr('bh' + Math.random().toString(36).slice(2, 12))]));
    ws.onerror = () => { if (!ready) fail(); };
    ws.onclose = () => { clearInterval(ping); if (!ready) fail(); else onClose && onClose(); };
    ws.onmessage = ev => {
      const add = new Uint8Array(ev.data), all = new Uint8Array(buf.length + add.length);
      all.set(buf); all.set(add, buf.length); buf = all;
      while (buf.length >= 2) {
        let mul = 1, len = 0, j = 1, d;
        do { if (j >= buf.length) return; d = buf[j++]; len += (d & 127) * mul; mul *= 128; } while (d & 128 && mul < 1e7);
        if (buf.length < j + len) return;
        const type = buf[0] >> 4, body = buf.slice(j, j + len);
        buf = buf.slice(j + len);
        if (type === 2) { if (body[1] !== 0) { fail(); return; } ready = true; clearTimeout(timer); ping = setInterval(() => send(new Uint8Array([0xC0, 0])), 30000); res(api); }
        else if (type === 3) { const tl = (body[0] << 8) | body[1]; onMessage(new TextDecoder().decode(body.slice(2, 2 + tl)), body.slice(2 + tl)); }
      }
    };
  });
}
/* one private channel: the name decides both where to look and the key that opens it */
async function channel(name, onMessage, onClose) {
  const enc = s => new TextEncoder().encode(s), dig = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc(s)));
  const t = await dig('cu-topic-v1:' + name), k = await crypto.subtle.importKey('raw', await dig('cu-key-v1:' + name), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'cu/v1/' + Array.from(t.subarray(0, 16), b => b.toString(16).padStart(2, '0')).join('');
  let board = null;
  const got = async (at, bytes) => {
    if (at !== topic || bytes.length < 13 || bytes.length > 60000) return;
    try { const m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, k, bytes.subarray(12)))); if (m && typeof m === 'object') onMessage(m); } catch (e) { /* not for us */ }
  };
  /* everyone tries the servers in the same order, so they meet on the same one */
  for (const url of BROKERS) { try { board = await noticeboard(url, got, onClose); break; } catch (e) { /* next server */ } }
  if (!board) throw new Error('Could not reach the party servers');
  board.sub(topic);
  return {
    async send(obj) {
      const iv = crypto.getRandomValues(new Uint8Array(12)), data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc(JSON.stringify(obj))));
      const out = new Uint8Array(12 + data.length); out.set(iv); out.set(data, 12); board.pub(topic, out);
    },
    close() { board.close(); }
  };
}

/* ---------- the room: up to five players, the host's computer runs the fight ---------- */
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
const num = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;
const HATS = ['none', 'crown', 'wizard', 'pirate', 'cowboy', 'viking'];
const cleanLook = l => ({ c: num(l && l.c, 0, 4) | 0, hat: HATS.includes(l && l.hat) ? l.hat : 'none' });

const Net = window.Net = {
  role: null, code: '', me: Math.random().toString(36).slice(2, 10), peers: new Map(), hostId: null, room: null, playing: false, mine: 0,
  on: {},          // the menus plug in here: change, fail, message
  log: [], acc: 0,

  async open(code, role, look) {
    this.leave();
    this.role = role; this.code = code; this.look = cleanLook(look); this.mine = 0;
    const room = await channel('room-' + code, m => this.board(m), () => { if (this.room === room) this.end('Lost the party servers'); });
    if (this.code !== code) { room.close(); return; }
    this.room = room;
    this.beat = setInterval(() => this.housekeeping(), 1500);
    if (role === 'guest') {
      let tries = 0;
      const knock = () => { if (this.hostId || this.room !== room) return; if (++tries > 7) { this.end('No party with that code'); return; } this.post({ t: 'knock', look: this.look }); this.knockT = setTimeout(knock, 1400); };
      knock();
    }
    this.changed();
  },
  host(look) { let c = ''; for (let i = 0; i < 5; i++) c += CHARS[(Math.random() * CHARS.length) | 0]; return this.open(c, 'host', look); },
  join(code, look) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) return Promise.reject(new Error('A code has 5 letters'));
    return this.open(code, 'guest', look);
  },
  leave() {
    if (this.room) { this.post({ t: 'bye' }); const r = this.room; setTimeout(() => r.close(), 200); }
    clearInterval(this.beat); clearTimeout(this.knockT);
    for (const p of this.peers.values()) { try { p.pc && p.pc.close(); } catch (e) { /* closed */ } }
    this.peers.clear(); this.room = null; this.hostId = null; this.role = null; this.code = ''; this.playing = false; this.log = [];
  },
  end(why) { this.leave(); if (this.on.fail) this.on.fail(why); },
  changed() { if (this.on.change) this.on.change(); },
  post(o, to) { if (this.room) this.room.send(Object.assign({ from: this.me, to }, o)).catch(() => {}); },
  /* direct when the link is up, through the message server until then */
  send(o, to) {
    const targets = to ? [to] : [...this.peers.keys()];
    const msg = JSON.stringify(Object.assign({ from: this.me }, o));
    let slow = false;
    for (const id of targets) { const p = this.peers.get(id); if (p && p.ch && p.ch.readyState === 'open') { try { p.ch.send(msg); } catch (e) { slow = true; } } else slow = true; }
    if (slow) { const now = Date.now(); if (o.t === 's' || o.t === 'in') { if (now - (this.slowAt || 0) < 100) return; this.slowAt = now; } this.post(o, to || (this.role === 'guest' ? this.hostId : undefined)); }
  },

  peer(id) { let p = this.peers.get(id); if (!p) { p = { id, seen: Date.now(), pc: null, ch: null, idx: 0, look: cleanLook(), pending: {}, mx: 0, mz: 0 }; this.peers.set(id, p); } return p; },
  direct(p, offer) {
    if (typeof RTCPeerConnection === 'undefined') return null;
    const pc = p.pc = new RTCPeerConnection({ iceServers: STUN });
    const attach = ch => { p.ch = ch; ch.onmessage = ev => { if (typeof ev.data !== 'string' || ev.data.length > 60000) return; try { this.hear(JSON.parse(ev.data), p.id); } catch (e) { /* bad message */ } }; };
    pc.ondatachannel = ev => attach(ev.channel);
    const ready = () => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); setTimeout(res, 2000); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && res()); });
    if (offer) { attach(pc.createDataChannel('game', { ordered: false, maxRetransmits: 1 })); pc.createOffer().then(o => pc.setLocalDescription(o)).then(ready).then(() => this.post({ t: 'rtc', d: { type: 'offer', sdp: pc.localDescription.sdp } }, p.id)).catch(() => {}); }
    p.ready = ready;
    return pc;
  },
  async rtc(m) {
    const d = m.d || {};
    try {
      if (d.type === 'offer' && this.role === 'guest') { const p = this.peer(m.from), pc = this.direct(p, false); if (!pc) return; await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); await p.ready(); this.post({ t: 'rtc', d: { type: 'answer', sdp: pc.localDescription.sdp } }, m.from); }
      else if (d.type === 'answer' && this.role === 'host') { const p = this.peers.get(m.from); if (p && p.pc && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription(d); }
    } catch (e) { /* stay on the message server */ }
  },
  /* from the message server */
  board(m) {
    if (m.from === this.me || (m.to && m.to !== this.me)) return;
    if (m.t === 'rtc') { this.rtc(m); return; }
    if (this.role === 'host' && m.t === 'knock') {
      let p = this.peers.get(m.from);
      if (!p) {
        if (this.playing) { this.post({ t: 'no', why: 'They are mid-match. Try again in a moment' }, m.from); return; }
        const used = new Set([...this.peers.values()].map(q => q.idx)); let idx = 1; while (used.has(idx)) idx++;
        if (idx > 4) { this.post({ t: 'no', why: 'That party is full' }, m.from); return; }
        p = this.peer(m.from); p.idx = idx; p.look = cleanLook(m.look); this.direct(p, true); this.changed();
      }
      p.seen = Date.now(); this.post({ t: 'welcome', idx: p.idx }, m.from); this.lobby(); return;
    }
    if (this.role === 'guest' && m.t === 'welcome' && !this.hostId) { this.hostId = m.from; this.mine = num(m.idx, 1, 4) | 0; this.peer(m.from); this.changed(); return; }
    if (this.role === 'guest' && m.t === 'no') { this.end(String(m.why).slice(0, 60)); return; }
    this.hear(m, m.from);
  },
  /* a game message from someone in the room */
  hear(m, from) {
    const p = this.peers.get(from);
    if (!p || !m) return;
    p.seen = Date.now();
    if (m.t === 'bye') { this.drop(from); return; }
    if (this.role === 'host') {
      if (m.t === 'in') {
        p.inAt = Date.now(); p.mx = num(m.mx, -1, 1); p.mz = num(m.mz, -1, 1);
        if (m.a) for (const k of ['peck', 'slap', 'squawk', 'egg', 'dash']) if (Number.isFinite(m.a[k])) p.pending[k] = { v: m.a[k], t: Date.now() };
        if (m.j) p.pending.jump = { v: true, t: Date.now() };
      } else if (m.t === 'cast' && this.on.message) this.on.message(m, p);
    } else if (from === this.hostId) {
      if (m.t === 's') this.snapshot(m);
      else if (this.on.message) this.on.message(m, p);
    }
  },
  drop(id) {
    const p = this.peers.get(id); if (!p) return;
    try { p.pc && p.pc.close(); } catch (e) { /* closed */ }
    this.peers.delete(id);
    if (this.role === 'guest') { this.end('The host left'); return; }
    const G = window.CLUCK && window.CLUCK.G; if (G && G.inputs) delete G.inputs[p.idx];   // the computer takes over
    this.lobby(); this.changed();
  },
  housekeeping() {
    const now = Date.now();
    if (this.role === 'host') { this.send({ t: 'ping' }); if (!this.playing) this.lobby(); }
    else if (this.hostId) this.send({ t: 'ping' }, this.hostId);
    for (const [id, p] of this.peers) if (now - p.seen > 12000) this.drop(id);
  },
  players() { return [{ idx: 0, look: this.look }, ...[...this.peers.values()].map(p => ({ idx: p.idx, look: p.look }))].sort((a, b) => a.idx - b.idx); },
  lobby() { if (this.role !== 'host') return; this.list = this.players(); this.send({ t: 'lobby', list: this.list }); },

  /* ---- during a match ---- */
  /* host: feed the friends' buttons into the fight */
  feed(G) {
    G.inputs = G.inputs || {};
    for (const p of this.peers.values()) {
      const lost = Date.now() - (p.inAt || 0) > 400, inp = { mx: lost ? 0 : p.mx, mz: lost ? 0 : p.mz };   // a silent friend stands still
      for (const k in p.pending) { if (Date.now() - p.pending[k].t > 260) delete p.pending[k]; else inp[k] = p.pending[k].v; }
      G.inputs[p.idx] = inp;
    }
  },
  /* host: after the step, forget used presses and tell everyone what happened */
  after(G, dt) {
    for (const p of this.peers.values()) { const c = G.chickens[p.idx]; if (!c) continue; for (const k in p.pending) if ((k === 'jump' && c.y > 0) || (k !== 'jump' && c.cd[k] > 0)) delete p.pending[k]; }
    this.log.push(...G.events.filter(e => e.type !== 'step'));
    this.acc += dt;
    if (this.acc < .05) return;
    this.acc = 0;
    const r = v => Math.round(v * 100) / 100;
    this.send({ t: 's', c: G.chickens.map(c => [r(c.x), r(c.y), r(c.z), r(c.yaw), r(c.pct), c.state, c.move, r(c.t), r(c.walk), r(c.speed), c.alive ? 1 : 0, c.gone ? 1 : 0, r(c.roll), r(c.safe), r(c.flash), r(c.koT), r(c.cd.peck), r(c.cd.slap), r(c.cd.squawk), r(c.cd.dash), r(c.vy), c.landed ? 1 : 0, c.lives, c.out ? 1 : 0, c.kos, c.falls, c.place, c.flaps, r(c.hot), r(c.giant), c.dealt, c.took, c.kos, r(c.cd.egg), r(c.gx), r(c.gz), r(c.boo)]),
      q: G.eggs.slice(0, 10).map(e => [r(e.x), r(e.z), r(e.t), e.by]),
      i: G.items.map(it => [it.kind, r(it.x), r(it.z), r(it.t)]),
      g: [r(G.left), G.over ? 1 : 0, G.winner === null ? -1 : G.winner, G.sudden ? 1 : 0],
      h: G.haz.map(h => [h.kind, r(h.x), r(h.z), r(h.vx || 0), r(h.vz || 0), r(h.r), r(h.t)]), e: this.log.splice(0, 40) });
  },
  /* guest: remember what the host said */
  snapshot(m) {
    if (!Array.isArray(m.c) || !this.playing) return;
    this.last = m; if (Array.isArray(m.e)) this.log.push(...m.e.slice(0, 40)); if (this.log.length > 120) this.log.splice(0, this.log.length - 120);
    this.fresh = true;
  },
  /* guest: glide every chicken toward where the host has it */
  follow(G, dt) {
    const m = this.last, k = 1 - Math.exp(-dt * 16);
    G.events.push(...this.log.splice(0));
    if (!m) return;
    const apply = this.fresh; this.fresh = false;
    if (apply && Array.isArray(m.g)) { G.left = num(m.g[0], 0, 999); G.over = !!m.g[1]; G.winner = num(m.g[2], -1, 4); G.sudden = !!m.g[3]; }
    m.c.forEach((a, i) => {
      const c = G.chickens[i]; if (!c) return;
      if (apply) {
        const changed = c.state !== a[5] || c.move !== a[6];
        c.state = String(a[5]); c.move = a[6]; if (changed || Math.abs(c.t - a[7]) > .12) c.t = a[7]; c.walk = Math.abs(c.walk - a[8]) > 2 ? a[8] : c.walk;
        c.pct = num(a[4], 0, 999); c.lives = num(a[22], 0, 3) | 0; c.out = !!a[23]; c.kos = num(a[24], 0, 99) | 0; c.falls = num(a[25], 0, 99) | 0; c.place = num(a[26], 0, 5) | 0; c.flaps = a[27] ? 1 : 0; c.hot = num(a[28], 0, 30); c.giant = num(a[29], 0, 9999); c.gx = num(a[34], -30, 30); c.gz = num(a[35], -30, 30); c.boo = num(a[36], 0, 30); c.dealt = num(a[30], 0, 99999); c.took = num(a[31], 0, 99999); c.speed = num(a[9], 0, 30); c.alive = !!a[10]; c.gone = !!a[11]; c.safe = a[13]; c.flash = a[14]; c.koT = a[15]; c.cd = { peck: a[16], slap: a[17], squawk: a[18], dash: a[19], egg: num(a[33], 0, 30) }; c.vy = a[20]; c.landed = !!a[21];
      } else { c.t += dt; c.flash = Math.max(0, c.flash - dt); c.safe = Math.max(0, c.safe - dt); }
      if (c.state === 'run') c.walk += c.speed * dt * 3.1;
      const far = Math.hypot(a[0] - c.x, a[2] - c.z) > 4, f = far ? 1 : k;
      c.x += (num(a[0], -99, 99) - c.x) * f; c.y += (num(a[1], -30, 30) - c.y) * f; c.z += (num(a[2], -99, 99) - c.z) * f;
      c.yaw += Math.atan2(Math.sin(a[3] - c.yaw), Math.cos(a[3] - c.yaw)) * f; c.roll += (a[12] - c.roll) * f;
    });
    G.eggs = (Array.isArray(m.q) ? m.q : []).slice(0, 10).map(a => ({ x: num(a[0], -30, 30), z: num(a[1], -30, 30), t: num(a[2], 0, 9), by: num(a[3], 0, 4) | 0 }));
    G.items = (Array.isArray(m.i) ? m.i : []).slice(0, 4).map(a => ({ kind: ['corn', 'chili', 'crown'].includes(a[0]) ? a[0] : 'egg', x: num(a[1], -30, 30), z: num(a[2], -30, 30), t: num(a[3], 0, 30) }));
    G.haz = (Array.isArray(m.h) ? m.h : []).slice(0, 12).map(h => ({ kind: h[0] === 'weed' || h[0] === 'fire' ? h[0] : 'snow', x: h[1], z: h[2], vx: h[3], vz: h[4], r: h[5], t: h[6] }));
  },
  /* guest: send your buttons */
  input(inp, dt) {
    this.pending = this.pending || { a: {}, j: false };
    for (const k of ['peck', 'slap', 'squawk', 'egg', 'dash']) if (inp[k] !== undefined) this.pending.a[k] = inp[k];
    if (inp.jump) this.pending.j = true;
    this.acc += dt;
    if (this.acc < .033) return;
    this.acc = 0;
    this.send({ t: 'in', mx: Math.round(inp.mx * 100) / 100, mz: Math.round(inp.mz * 100) / 100, a: this.pending.a, j: this.pending.j }, this.hostId);
    this.pending = { a: {}, j: false };
  },
};
addEventListener('pagehide', () => Net.leave());
})();
