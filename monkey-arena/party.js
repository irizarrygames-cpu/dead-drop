/* room codes and the lines between friends (the same way Lantern Line does it). Made of free public message servers and direct links. */
/* ===================== finding each other ===================== */
/* Free public message servers act as the noticeboard. Everything posted is locked with a key made from the party code. */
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
  const t = await dig('bh-topic-v1:' + name), k = await crypto.subtle.importKey('raw', await dig('bh-key-v1:' + name), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'bh/v1/' + Array.from(t.subarray(0, 16), b => b.toString(16).padStart(2, '0')).join('');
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

/* ---------- how your gorilla looks: fur, pants, face, hat, neck ---------- */
const Shop = typeof Cosmetics !== 'undefined' ? Cosmetics : typeof require === 'function' ? require('./cosmetics.js') : { LOOKS: [12, 6, 4, 6, 3, 4, 16, 15] };
const LOOK_N = Shop.LOOKS;          /* fur, trousers, face, hat, neck, knack, dance, pet */          /* the last one is a chimp's knack: all-rounder, fast, strong, sneaky */
const cleanLook = a => LOOK_N.map((n, i) => { const v = Array.isArray(a) ? a[i] | 0 : 0; return v >= 0 && v < n ? v : 0; });
const savedLook = key => { try { return cleanLook(JSON.parse(localStorage.getItem(key))); } catch (e) { return cleanLook(); } };
/* what you actually have on: in the locker you may try anything, in a match only what is yours */
const trying = () => typeof Menu !== 'undefined' && Menu.page === 'locker' && typeof HeistUI !== 'undefined' && HeistUI.inMenu;
const dressed = (key, side) => { const l = savedLook(key); if (trying()) return (Menu.tryOn && Menu.tryOn(key)) || l; return typeof Rewards === 'undefined' ? l : Rewards.wearable(l, side); };          /* in the locker you see what you are trying on */
const myLook = () => dressed('bh_look', 'g'), myChimp = () => dressed('bh_chimp', 'c');          /* your gorilla, your chimp */

/* nicknames for matches with strangers: made from a player's id, so nobody types anything personal */
const NICKS = ['jayden', 'kai', 'nova', 'mango', 'zed', 'luca', 'mira', 'ghost', 'pixel', 'toasty', 'reese', 'noodle', 'dex', 'ivy', 'blaze', 'koko', 'rex', 'finn', 'ari', 'milo', 'skye', 'beans', 'tako', 'juno', 'remy', 'ozzy', 'nico', 'pip', 'ash', 'leo'];
function nickFor(id) { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const n = NICKS[h % NICKS.length], k = (h >>> 8) % 5; return k === 0 ? n + ((h >>> 12) % 90 + 10) : k === 1 ? n + '_' + ((h >>> 12) % 9 + 1) : k === 2 ? n[0].toUpperCase() + n.slice(1) : n; }

/* ===================== the party ===================== */
/* Guests talk only to the host: directly (WebRTC) when the networks allow it, through the noticeboard when not. */
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PARTY_MAX = 5;
const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
/* a newer message, keeping what only the skipped one had: events, chat, orders, and buttons pressed */
const pressed = m => !!(m.toss || (m.ev && m.ev.length) || (m.chat && m.chat.length) || (m.out && m.out.length) || (m.k && Object.values(m.k).includes(true)));
function merge(old, now) {
  const out = Object.assign({}, now);
  for (const k of ['ev', 'chat', 'out']) if (old[k] && old[k].length) out[k] = old[k].concat(now[k] || []).slice(-60);
  if (old.toss) out.toss = old.toss;
  if (old.k && now.k) { out.k = Object.assign({}, now.k); for (const i in old.k) if (old.k[i] === true) out.k[i] = true; }
  return out;
}
const Party = {
  on: false, host: false, code: '', me: '', name: '', links: new Map(), room: null, timer: 0, hostId: '', level: null, onChange: null, onMessage: null, onEnd: null,
  wanted: '', random: false, nick: '', gone: null, myName() { return this.random ? this.nick || nickFor(this.me) : this.wanted || 'chimp' + this.me.slice(0, 3); },          /* strangers see a made-up name */
  async open(code, host, random) {
    this.leave();
    this.random = !!random; this.gone = null; this.on = true; this.host = host; this.code = code; this.me = Math.random().toString(36).slice(2, 10); this.hostId = host ? this.me : '';
    const mine = this.room = await channel('room-' + code, m => this.fromBoard(m), () => { if (this.room === mine) this.end('Lost the party servers'); });
    if (!host) {
      let tries = 0;
      const knock = () => { if (this.hostId || !this.on) return; if (++tries > 6) { this.end('No party with that code'); return; } this.room.send({ t: 'knock', from: this.me, name: this.myName(), look: myLook(), chimp: myChimp() }); this.knockT = setTimeout(knock, 1500); };
      knock();
    }
    this.timer = setInterval(() => this.housekeeping(), 2000);
    this.changed();
  },
  create() { let c = ''; for (let i = 0; i < 5; i++) c += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)]; return this.open(c, true); },
  join(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) return Promise.reject(new Error('A party code is 5 letters'));
    return this.open(code, false);
  },
  changed() { if (this.onChange) this.onChange(); },
  members() { return [{ id: this.me, name: this.myName(), host: this.host, look: myLook(), chimp: myChimp() }, ...[...this.links.values()].map(l => ({ id: l.id, name: l.name, host: l.id === this.hostId, look: cleanLook(l.look), chimp: cleanLook(l.chimp) }))]; },
  link(id, name) {
    let l = this.links.get(id);
    if (l) return l;
    l = { id, name: String(name || 'Monkey').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16) || 'Monkey', pc: null, ch: null, direct: false, seen: Date.now() };
    this.links.set(id, l); return l;
  },
  async fromBoard(m) {
    if (!this.on || typeof m.from !== 'string' || m.from === this.me || m.from.length > 16 || (m.to && m.to !== this.me)) return;
    if (this.host && m.t === 'knock') {
      if (!this.links.has(m.from) && this.links.size >= PARTY_MAX - 1) { this.room.send({ t: 'full', from: this.me, to: m.from }); return; }
      const fresh = !this.links.has(m.from), l = this.link(m.from, m.name); l.look = cleanLook(m.look); l.chimp = cleanLook(m.chimp);
      this.room.send({ t: 'welcome', from: this.me, to: m.from, name: this.myName() });
      if (fresh) { this.changed(); this.direct(l, true); this.roster(); if (this.onMessage) this.onMessage({ t: 'joined' }, m.from); }
      return;
    }
    if (!this.host && m.t === 'welcome' && !this.hostId) { this.hostId = m.from; clearTimeout(this.knockT); this.link(m.from, m.name); this.changed(); return; }
    if (!this.host && m.t === 'full') { this.end('That party is full'); return; }
    const l = this.links.get(m.from);
    if (!l) return;
    l.seen = Date.now();
    if (m.t === 'rtc') this.signal(l, m.d);
    else if (m.t === 'm' && m.d) this.deliver(m.d, m.from);
    else if (m.t === 'bye') this.drop(m.from);
  },
  /* try for a direct line; the noticeboard carries the handshake */
  direct(l, offer) {
    if (typeof RTCPeerConnection === 'undefined') return null;
    try {
      const pc = l.pc = new RTCPeerConnection({ iceServers: STUN });
      const hear = ev => { if (typeof ev.data !== 'string' || ev.data.length > 60000) return; l.seen = Date.now(); try { this.deliver(JSON.parse(ev.data), l.id); } catch (e) { /* bad message */ } };
      const attach = ch => { if (ch.label === 'quick') { l.quick = ch; ch.onmessage = hear; return; } l.ch = ch; ch.onopen = () => { l.direct = true; this.changed(); }; ch.onclose = () => { l.direct = false; setTimeout(() => { if (this.links.get(l.id) === l && Date.now() - l.seen > 5000) this.drop(l.id); }, 6000); }; ch.onmessage = ev => { if (typeof ev.data !== 'string' || ev.data.length > 60000) return; l.seen = Date.now(); try { this.deliver(JSON.parse(ev.data), l.id); } catch (e) { /* bad message */ } }; };
      pc.ondatachannel = ev => attach(ev.channel);
      const gathered = () => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && res()); });
      const post = async () => { await gathered(); this.room && this.room.send({ t: 'rtc', from: this.me, to: l.id, d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }); };
      if (offer) { attach(pc.createDataChannel('game')); attach(pc.createDataChannel('quick', { ordered: false, maxRetransmits: 0 })); pc.createOffer().then(o => pc.setLocalDescription(o)).then(post).catch(() => {}); }
      return pc;
    } catch (e) { return null; }
  },
  async signal(l, d) {
    if (!d) return;
    try {
      if (d.type === 'offer') { const pc = this.direct(l, false); if (!pc) return; await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); setTimeout(() => this.room && this.room.send({ t: 'rtc', from: this.me, to: l.id, d: { type: 'answer', sdp: pc.localDescription.sdp } }), 1500); }
      else if (d.type === 'answer' && l.pc && l.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription(d);
    } catch (e) { /* the noticeboard still carries everything */ }
  },
  /* the host passes a guest's position on to the other guests */
  deliver(d, from) {
    if (!d || typeof d.t !== 'string') return;
    if (this.host) {
    } else if (from !== this.hostId) return;
    if (d.t === 'echo') { this.send({ t: 'echoed', s: d.s }, from); return; }
    if (d.t === 'echoed') { const ms = performance.now() - d.s; if (ms >= 0 && ms < 20000) this.rtt = Math.round(ms); return; }
    if (d.t === 'roster' && !this.host) { this.others = Array.isArray(d.list) ? d.list.slice(0, PARTY_MAX) : []; this.changed(); }
    if (this.onMessage) this.onMessage(d, d.who || from);
  },
  others: [],
  roster() { if (this.host) this.send({ t: 'roster', list: this.members().map(m => ({ id: m.id, name: m.name })) }); },
  nameOf(id) { const l = this.links.get(id); if (l) return l.name; const o = this.others.find(o => o.id === id); return o ? String(o.name).slice(0, 16) : 'Monkey'; },
  lastRelay: 0, rtt: 0, get allDirect() { const l = [...this.links.values()]; return l.length > 0 && l.every(q => q.direct); },
  send(obj, to, not) {
    if (!this.on) return;
    let slow = false;
    for (const l of this.links.values()) {
      if ((to && l.id !== to) || l.id === not) continue;
      /* the fast changing things may be skipped, but what happened in a skipped one rides along with the next */
      const fast = obj.t === 'pos' || obj.t === 'snap', key = obj.t + (obj.who || ''), held = l.held || (l.held = {}), msg = fast && held[key] ? merge(held[key], obj) : obj;
      /* where things are goes down the quick line: a lost one is not waited for, the next is already better. Anything
         that must arrive (something happened, a button was pressed) goes down the line that does not lose things */
      const line = l.direct && (fast && !pressed(msg) && l.quick && l.quick.readyState === 'open' ? l.quick : l.ch);
      if (line && line.readyState === 'open') { if (fast && line.bufferedAmount > 100000) { held[key] = msg; continue; } try { line.send(JSON.stringify(msg)); delete held[key]; continue; } catch (e) { /* fall through */ } }
      /* public servers: send the fast changing things less often */
      if (fast) { l.last = l.last || {}; if (Date.now() - (l.last[key] || 0) < 75) { held[key] = msg; continue; } l.last[key] = Date.now(); delete held[key]; slow = true; }
      if (this.room) this.room.send({ t: 'm', from: this.me, to: l.id, d: msg });
    }
    return slow;
  },
  drop(id) {
    const l = this.links.get(id);
    if (!l) return;
    this.links.delete(id);
    try { l.pc && l.pc.close(); } catch (e) { /* already closed */ }
    if (!this.host && id === this.hostId) { this.gone = { name: l.name, id }; this.end('The host left'); return; }
    this.roster(); this.changed(); if (this.onMessage) this.onMessage({ t: 'left' }, id);
  },
  housekeeping() {
    if (!this.on) return;
    this.send({ t: 'ping' });
    if (!this.host) this.send({ t: 'echo', s: performance.now() });          /* how long there and back: shown in the corner */
    if (this.host) this.roster();
    for (const l of [...this.links.values()]) if (Date.now() - l.seen > 12000) this.drop(l.id);
  },
  leave() {
    if (this.room) { this.room.send({ t: 'bye', from: this.me }); const r = this.room; this.room = null; setTimeout(() => r.close(), 200); }
    for (const l of this.links.values()) try { l.pc && l.pc.close(); } catch (e) { /* already closed */ }
    this.links.clear(); this.others = []; this.on = false; this.random = false; this.host = false; this.hostId = ''; this.code = ''; this.level = null;
    clearInterval(this.timer); clearTimeout(this.knockT);
  },
  end(why) { this.leave(); this.changed(); if (this.onEnd) this.onEnd(why); }
};

/* ===================== playing with strangers ===================== */
/* Everyone looking for a game meets on one noticeboard per part of the world. Whoever has waited longest pings the
   others, takes the quickest four, makes a room and calls them in. Nobody around: keep looking. */
const Match = {
  on: false, board: null, id: '', run: 0, timer: 0, seen: new Map(), channel: (name, got, lost) => channel(name, got, lost), wait: 18000,
  region() { try { return String(Intl.DateTimeFormat().resolvedOptions().timeZone).split('/')[0].replace(/[^A-Za-z]/g, '') || 'world'; } catch (e) { return 'world'; } },
  zone() { return new Date().getTimezoneOffset(); },
  async start(h) {          /* h: { ranked, count(n), found(code, host, others), alone(), failed(message) } */
    this.stop(); this.on = true; this.h = h; this.ranked = !!h.ranked; this.id = Math.random().toString(36).slice(2, 10); this.since = Date.now(); this.wait = 15500 + Math.random() * 4000; const run = ++this.run;
    let board; try { board = await this.channel('find-v1-' + (this.ranked ? 'ranked-' : '') + this.region(), d => this.hear(d), () => {}); } catch (e) { if (run === this.run && this.on) { this.stop(); h.failed(e.message); } return; }
    if (run !== this.run || !this.on) { board.close(); return; }
    this.board = board; this.since = Date.now(); this.timer = setInterval(() => this.tick(), 1000); this.tick();
  },
  post(o) { if (this.board) this.board.send(Object.assign({ from: this.id }, o)); },
  tick() {
    if (!this.on) return; const now = Date.now(), age = now - this.since;
    this.post({ t: 'seek', since: this.since, tz: this.zone() });
    for (const [id, o] of this.seen) { if (now - o.at > 4000) this.seen.delete(id); else this.post({ t: 'ping', to: id, sent: now }); }
    const others = [...this.seen.values()];
    this.h.count(Math.min(5, others.length + 1));
    /* both sides compare the same two numbers, so exactly one of any two thinks it has waited longer */
    const eldest = others.every(o => this.since < o.since || (this.since === o.since && this.id < o.id));
    if (!others.length && !this.ranked && age >= this.wait && this.h.alone) { const h = this.h; this.stop(); h.alone(); return; }          /* nobody about: the computer fills the match */
    if (others.length && eldest && ((others.length >= 4 && age >= 3000) || age >= this.wait)) this.pick(others);          /* a full game starts soon, but only after listening long enough to know who has waited longer */
      },
  /* closest first: the quickest answer, and a little extra for every hour of time zones between us */
  best(others, zone) { const score = o => (o.ping === undefined ? 2000 : o.ping) + Math.abs(o.tz - zone); return others.slice().sort((a, b) => score(a) - score(b)).slice(0, 4); },
  pick(others) {
    const to = this.best(others, this.zone()).map(o => o.id); let code = ''; for (let i = 0; i < 5; i++) code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    this.post({ t: 'go', to, code }); const h = this.h; this.stop(); h.found(code, true, to.length);
  },
  hear(d) {
    if (!this.on || typeof d.from !== 'string' || d.from === this.id || d.from.length > 16) return;
    const o = this.seen.get(d.from);
    if (d.t === 'seek') this.seen.set(d.from, { id: d.from, since: +d.since || 0, tz: +d.tz || 0, at: Date.now(), ping: o && o.ping });
    else if (d.t === 'ping' && d.to === this.id) this.post({ t: 'pong', to: d.from, sent: d.sent });
    else if (d.t === 'pong' && d.to === this.id && o) { const ms = Date.now() - d.sent; if (ms >= 0 && (o.ping === undefined || ms < o.ping)) o.ping = ms; }
    else if (d.t === 'go' && Array.isArray(d.to) && d.to.includes(this.id) && /^[A-Z0-9]{5}$/.test(d.code)) { const h = this.h; this.stop(); h.found(d.code, false, d.to.length); }
    else if (d.t === 'go' && Array.isArray(d.to)) { this.seen.delete(d.from); for (const id of d.to.slice(0, 4)) this.seen.delete(id); }          /* they are taken: stop counting them */
  },
  stop() { this.on = false; clearInterval(this.timer); this.seen.clear(); const b = this.board; this.board = null; if (b) setTimeout(() => b.close(), 600); }
};
