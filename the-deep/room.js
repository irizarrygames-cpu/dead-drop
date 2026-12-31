'use strict';
/* The Deep's rooms: a 5 letter code, up to 4 friends. Free public message servers work as the noticeboard, with
   everything locked by a key made from the code; players then link straight to the host when their networks allow.
   There are no strangers, no names and no typing to each other. */
(function (root) {
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 4;
const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
const enc = s => new TextEncoder().encode(s);
const str = s => { const b = enc(s); return [b.length >> 8, b.length & 255, ...b]; };
const packet = (first, body) => { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; len.push(d); } while (n > 0); return new Uint8Array([first, ...len, ...body]); };
/* the smallest message client over a WebSocket that will do */
function noticeboard(url, onMessage, onClose) {
  return new Promise((res, rej) => {
    let ws, buf = new Uint8Array(0), ping = 0, ready = false;
    const fail = () => { clearTimeout(timer); clearInterval(ping); try { ws.close(); } catch (e) { /* already closed */ } rej(new Error('no answer')); };
    const timer = setTimeout(fail, 6000);
    const out = bytes => { if (ws.readyState === 1) ws.send(bytes); };
    const api = { sub(t) { out(packet(0x82, [0, 1, ...str(t), 0])); }, pub(t, bytes) { out(packet(0x30, [...str(t), ...bytes])); }, close() { clearInterval(ping); ws.onclose = null; out(new Uint8Array([0xE0, 0])); ws.close(); } };
    try { ws = new WebSocket(url, ['mqtt']); } catch (e) { fail(); return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => out(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('dp' + Math.random().toString(36).slice(2, 12))]));
    ws.onerror = () => { if (!ready) fail(); };
    ws.onclose = () => { clearInterval(ping); if (!ready) fail(); else onClose(); };
    ws.onmessage = ev => {
      const add = new Uint8Array(ev.data), all = new Uint8Array(buf.length + add.length); all.set(buf); all.set(add, buf.length); buf = all;
      while (buf.length >= 2) {
        let mul = 1, len = 0, j = 1, d;
        do { if (j >= buf.length) return; d = buf[j++]; len += (d & 127) * mul; mul *= 128; } while (d & 128 && mul < 1e7);
        if (buf.length < j + len) return;
        const type = buf[0] >> 4, body = buf.slice(j, j + len); buf = buf.slice(j + len);
        if (type === 2) { if (body[1] !== 0) { fail(); return; } ready = true; clearTimeout(timer); ping = setInterval(() => out(new Uint8Array([0xC0, 0])), 30000); res(api); }
        else if (type === 3) { const tl = (body[0] << 8) | body[1]; onMessage(new TextDecoder().decode(body.slice(2, 2 + tl)), body.slice(2 + tl)); }
      }
    };
  });
}
/* one private channel: the code decides both where to look and the key that opens it */
async function channel(name, onMessage, onClose) {
  const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc(s)));
  const t = await digest('deep-topic-v1:' + name), key = await crypto.subtle.importKey('raw', await digest('deep-key-v1:' + name), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'deep/v1/' + Array.from(t.subarray(0, 16), b => b.toString(16).padStart(2, '0')).join('');
  const got = async (at, bytes) => { if (at !== topic || bytes.length < 13 || bytes.length > 60000) return; try { const m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12)))); if (m && typeof m === 'object') onMessage(m); } catch (e) { /* not for us */ } };
  let board = null;
  for (const url of BROKERS) { try { board = await noticeboard(url, got, onClose); break; } catch (e) { /* next server */ } }
  if (!board) throw new Error('Could not reach the room servers');
  board.sub(topic);
  return {
    async send(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc(JSON.stringify(obj)))), out = new Uint8Array(12 + data.length); out.set(iv); out.set(data, 12); board.pub(topic, out); },
    close() { board.close(); }
  };
}

/* guests talk only to the host; the host passes on what the others need to hear */
const Room = {
  on: false, host: false, code: '', me: '', hostId: '', links: new Map(), board: null, timer: 0, knocker: 0,
  onMessage: null, onJoin: null, onLeave: null, onEnd: null, onChange: null,
  async open(code, host) {
    this.leave();
    Object.assign(this, { on: true, host, code, me: Math.random().toString(36).slice(2, 10) }); this.hostId = host ? this.me : '';
    const mine = this.board = await channel(code, m => this.fromBoard(m), () => { if (this.board === mine) this.end('Lost the connection'); });
    if (!host) { let tries = 0; const knock = () => { if (!this.on || this.hostId) return; if (++tries > 7) { this.end('No room with that code'); return; } this.board.send({ t: 'knock', from: this.me }); this.knocker = setTimeout(knock, 1400); }; knock(); }
    this.timer = setInterval(() => this.tidy(), 2000);
    this.changed();
  },
  create() { let c = ''; const r = crypto.getRandomValues(new Uint8Array(5)); for (const v of r) c += CHARS[v % CHARS.length]; return this.open(c, true); },
  join(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return code.length === 5 ? this.open(code, false) : Promise.reject(new Error('A room code is 5 letters')); },
  changed() { if (this.onChange) this.onChange(); },
  link(id) { let l = this.links.get(id); if (!l) { l = { id, pc: null, ch: null, quick: null, direct: false, seen: Date.now(), last: 0 }; this.links.set(id, l); } return l; },
  fromBoard(m) {
    if (!this.on || typeof m.from !== 'string' || !m.from || m.from === this.me || m.from.length > 16 || (m.to && m.to !== this.me)) return;
    if (m.t === 'knock') {
      if (!this.host) return;
      if (!this.links.has(m.from) && this.links.size >= MAX - 1) { this.board.send({ t: 'full', from: this.me, to: m.from }); return; }
      const fresh = !this.links.has(m.from), l = this.link(m.from);
      this.board.send({ t: 'welcome', from: this.me, to: m.from });
      if (fresh) { this.direct(l, true); this.changed(); if (this.onJoin) this.onJoin(m.from); }
      return;
    }
    if (!this.host && m.t === 'welcome' && !this.hostId) { this.hostId = m.from; clearTimeout(this.knocker); this.link(m.from); this.changed(); return; }
    if (!this.host && m.t === 'full') { this.end('That room is full'); return; }
    const l = this.links.get(m.from); if (!l) return;
    l.seen = Date.now();
    if (m.t === 'rtc') this.signal(l, m.d); else if (m.t === 'm') this.deliver(m.d, m.from); else if (m.t === 'bye') this.drop(m.from);
  },
  direct(l, offer) {
    if (typeof RTCPeerConnection === 'undefined') return null;
    try {
      const pc = l.pc = new RTCPeerConnection({ iceServers: STUN });
      const hear = ev => { if (typeof ev.data !== 'string' || ev.data.length > 60000) return; l.seen = Date.now(); try { this.deliver(JSON.parse(ev.data), l.id); } catch (e) { /* bad message */ } };
      const attach = ch => { ch.onmessage = hear; if (ch.label === 'quick') { l.quick = ch; return; } l.ch = ch; ch.onopen = () => { l.direct = true; this.changed(); }; ch.onclose = () => { l.direct = false; }; };
      pc.ondatachannel = ev => attach(ev.channel);
      const gathered = () => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && res()); });
      const post = async () => { await gathered(); if (this.board) this.board.send({ t: 'rtc', from: this.me, to: l.id, d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }); };
      if (offer) { attach(pc.createDataChannel('game')); attach(pc.createDataChannel('quick', { ordered: false, maxRetransmits: 0 })); pc.createOffer().then(o => pc.setLocalDescription(o)).then(post).catch(() => {}); }
      l.post = post; return pc;
    } catch (e) { return null; }
  },
  async signal(l, d) {
    if (!d) return;
    try {
      if (d.type === 'offer') { const pc = this.direct(l, false); if (!pc) return; await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); l.post(); }
      else if (d.type === 'answer' && l.pc && l.pc.signalingState === 'have-local-offer') await l.pc.setRemoteDescription(d);
    } catch (e) { /* the noticeboard still carries everything */ }
  },
  /* m is { d: message, from: who said it, to: who it is for } */
  deliver(m, link) {
    if (!m || typeof m !== 'object' || !m.d) return;
    if (!this.host && link !== this.hostId) return;
    const from = this.host ? link : String(m.from || link);
    if (this.host) {
      if (m.to && m.to !== this.me) { this.push({ d: m.d, from, to: m.to }, this.links.get(m.to), false); return; }
      for (const l of this.links.values()) if (l.id !== link && !m.to) this.push({ d: m.d, from }, l, m.d.t === 'p' || m.d.t === 'm');
    }
    if (this.onMessage) this.onMessage(m.d, from);
  },
  push(msg, l, skippable) {
    if (!l) return;
    const line = l.direct ? (skippable && l.quick && l.quick.readyState === 'open' ? l.quick : l.ch) : null;
    if (line && line.readyState === 'open') { if (skippable && line.bufferedAmount > 100000) return; try { line.send(JSON.stringify(msg)); return; } catch (e) { /* use the noticeboard */ } }
    /* the public servers are shared and free: send the fast changing things less often through them */
    if (skippable) { const k = msg.d.t + (msg.from || ''), at = l.lastBy || (l.lastBy = {}); if (Date.now() - (at[k] || 0) < 110) return; at[k] = Date.now(); }
    if (this.board) this.board.send({ t: 'm', from: this.me, to: l.id, d: msg });
  },
  send(d, to) {
    if (!this.on) return;
    const skippable = d.t === 'p' || d.t === 'm' || d.t === 'shark' || d.t === 'guide';
    if (this.host) { for (const l of this.links.values()) if (!to || l.id === to) this.push({ d, from: this.me }, l, skippable); }
    else if (this.hostId) this.push({ d, from: this.me, to: to && to !== this.hostId ? to : undefined }, this.links.get(this.hostId), skippable);
  },
  drop(id) {
    const l = this.links.get(id); if (!l) return;
    this.links.delete(id); try { l.pc && l.pc.close(); } catch (e) { /* already closed */ }
    if (!this.host && id === this.hostId) { this.end('The host left'); return; }
    if (this.host) this.send({ t: 'gone', id });
    this.changed(); if (this.onLeave) this.onLeave(id);
  },
  tidy() {
    if (!this.on) return;
    this.send({ t: 'ping' });
    for (const l of [...this.links.values()]) if (Date.now() - l.seen > 15000) this.drop(l.id);
  },
  leave() {
    clearInterval(this.timer); clearTimeout(this.knocker);
    const b = this.board; this.board = null;
    if (b) { Promise.resolve(b.send({ t: 'bye', from: this.me })).then(() => setTimeout(() => b.close(), 150)); }
    for (const l of this.links.values()) { try { l.pc && l.pc.close(); } catch (e) { /* already closed */ } }
    this.links.clear(); this.on = false; this.hostId = ''; this.changed();
  },
  end(why) { this.leave(); if (this.onEnd) this.onEnd(why); }
};
root.DeepRoom = Room;
})(this);
