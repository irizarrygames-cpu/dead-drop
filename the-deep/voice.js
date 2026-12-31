'use strict';
/* Voice chat: only with the friends in your own room (the one you get into with its 5 letter code). Your microphone
   stays off until you press the button, anyone can be muted or reported, and nothing is recorded. The sound goes
   straight from one device to the other; the messages that set it up travel through the room like everything else. */
(function (root) {
const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
const REPORT_URL = 'https://pjahfkdvahdfjleyfors.supabase.co/rest/v1/rpc/report_bug', REPORT_KEY = 'sb_publishable_2cL981OU2O07OL2I462R4g_3Ruwcy_x';
let game = null, stream = null, mic = false, asking = false, room = '', note = '', noteAt = 0, drawn = '';
const peers = new Map();          /* id -> { pc, audio, ear } */
const muted = new Set(), reported = new Set(), sure = new Map(), called = new Map();
try { for (const n of JSON.parse(root.localStorage.getItem('deep_muted') || '[]')) muted.add(String(n)); } catch (e) { /* none kept */ }

const inRoom = () => !!(root.DeepRoom && DeepRoom.on && DeepRoom.hostId);
const players = () => { const s = game && game.sync(); return s ? s.players : new Map(); };
const friends = () => (inRoom() ? [...new Set([...players().keys(), ...DeepRoom.links.keys()])].filter(id => id !== DeepRoom.me) : []);
const nameOf = id => { const p = players().get(id); return (p && p.name) || ''; };
const label = (id, i) => nameOf(id) || 'Friend ' + (i + 1);
const isMuted = id => muted.has(id) || (!!nameOf(id) && muted.has('name:' + nameOf(id)));
function setMuted(id, yes) {
  for (const key of [id, nameOf(id) && 'name:' + nameOf(id)]) if (key) { if (yes) muted.add(key); else muted.delete(key); }
  try { root.localStorage.setItem('deep_muted', JSON.stringify([...muted].filter(k => k.startsWith('name:')).slice(-50))); } catch (e) { /* not kept */ }
  const p = peers.get(id); if (p && p.audio) p.audio.muted = yes;
}
const tell = (to, more) => DeepRoom.send(Object.assign({ t: 'vc' }, more), to);
const say = text => { note = text; noteAt = Date.now(); draw(); };

/* the echo guard: while a friend's voice is coming out of your speakers your mic is held shut, so it is not sent
   back to them. It opens again a moment after they stop */
let ears = null, guard = 0, until = 0;
function listenTo(p, remote) {
  if (!ears) return;
  try { p.ear = ears.createAnalyser(); p.ear.fftSize = 512; ears.createMediaStreamSource(remote).connect(p.ear); } catch (e) { p.ear = null; }
}
function hush() {
  const wave = new Uint8Array(512), now = Date.now();
  for (const p of peers.values()) {
    if (!p.ear || (p.audio && p.audio.muted)) continue;
    p.ear.getByteTimeDomainData(wave); let sum = 0; for (const v of wave) sum += (v - 128) * (v - 128);
    if (Math.sqrt(sum / wave.length) / 128 > 0.02) until = now + 280;
  }
  if (stream) for (const t of stream.getAudioTracks()) t.enabled = mic && now > until;
}
function drop(id) { const p = peers.get(id); if (!p) return; peers.delete(id); try { p.pc.close(); } catch (e) { /* already closed */ } if (p.audio) { p.audio.srcObject = null; p.audio.remove(); } }
function connection(id) {
  drop(id);
  const pc = new RTCPeerConnection({ iceServers: STUN }), p = { pc, audio: null, ear: null }; peers.set(id, p);
  pc.ontrack = ev => {
    if (!p.audio) { p.audio = document.createElement('audio'); p.audio.autoplay = true; p.audio.dataset.voice = id; document.body.appendChild(p.audio); }
    const remote = ev.streams[0] || new MediaStream([ev.track]); p.audio.srcObject = remote; p.audio.muted = isMuted(id); p.audio.play().catch(() => {}); listenTo(p, remote);
  };
  pc.onconnectionstatechange = () => {
    if (peers.get(id) !== p) return;
    if (pc.connectionState === 'failed') say('Voice could not connect');
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') drop(id);
  };
  return p;
}
const gathered = pc => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); setTimeout(res, 2000); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && res()); });
async function offer(id) {
  const p = connection(id); if (stream) for (const t of stream.getAudioTracks()) p.pc.addTrack(t, stream);
  await p.pc.setLocalDescription(await p.pc.createOffer()); await gathered(p.pc);
  if (peers.get(id) === p) tell(id, { k: 'offer', sdp: p.pc.localDescription.sdp });
}
/* a message from the room. from: who sent it */
async function hear(d, from) {
  if (!from || !friends().includes(from) || typeof RTCPeerConnection === 'undefined') return;
  const id = from;
  try {
    if (d.k === 'hi') { if (!peers.has(id)) tell(id, { k: 'yo' }); else { drop(id); tell(id, { k: 'yo' }); } }          /* someone switched their mic on */
    else if (d.k === 'yo' && mic) await offer(id);
    else if (d.k === 'offer' && typeof d.sdp === 'string' && d.sdp.length < 20000) {
      const p = connection(id); await p.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
      if (mic && stream) for (const t of stream.getAudioTracks()) p.pc.addTrack(t, stream);
      await p.pc.setLocalDescription(await p.pc.createAnswer()); await gathered(p.pc);
      if (peers.get(id) === p) tell(id, { k: 'answer', sdp: p.pc.localDescription.sdp });
    } else if (d.k === 'answer' && typeof d.sdp === 'string' && d.sdp.length < 20000 && peers.get(id) && peers.get(id).pc.signalingState === 'have-local-offer') await peers.get(id).pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
  } catch (e) { drop(id); }
}
/* call anyone who is not yet hearing you (someone who joined after you turned your mic on, say) */
function call() {
  for (const id of friends()) {
    const p = peers.get(id); if (p && p.pc.getSenders().some(s => s.track)) continue;
    if (Date.now() - (called.get(id) || 0) < 8000) continue;
    called.set(id, Date.now()); tell(id, { k: 'hi' });
  }
}
async function toggle() {
  if (mic) { mic = false; if (stream) stream.getAudioTracks().forEach(t => { t.enabled = false; }); draw(); return; }
  if (!inRoom() || asking) return;
  const media = root.navigator && navigator.mediaDevices;
  if (!media || !media.getUserMedia || typeof RTCPeerConnection === 'undefined') { say('Voice chat does not work in this browser'); return; }
  try { ears = ears || new (root.AudioContext || root.webkitAudioContext)(); ears.resume(); if (!guard) guard = setInterval(hush, 40); for (const p of peers.values()) if (!p.ear && p.audio) listenTo(p, p.audio.srcObject); } catch (e) { /* no guard here */ }
  if (!stream) {
    asking = true;
    try { stream = await media.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { asking = false; say('The microphone is not allowed'); return; }
    asking = false;
    if (!inRoom()) { stop(); return; }
  }
  mic = true; note = ''; stream.getAudioTracks().forEach(t => { t.enabled = true; }); called.clear(); call(); draw();
}
/* leaving the room: hang up and let go of the microphone */
function stop() {
  for (const id of [...peers.keys()]) drop(id);
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; mic = false; asking = false;
  clearInterval(guard); guard = 0; until = 0; called.clear(); sure.clear(); note = '';
}
/* press twice, so nobody is reported by a slip. A report also mutes them */
async function report(id, i) {
  if (reported.has(id)) return;
  if (Date.now() - (sure.get(id) || 0) > 4000) { sure.set(id, Date.now()); draw(); return; }
  sure.delete(id); reported.add(id); setMuted(id, true); draw();
  const s = game.sync(), me = game.name() || 'no account';
  try {
    const res = await fetch(REPORT_URL, { method: 'POST', headers: { apikey: REPORT_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_msg: 'VOICE REPORT (The Deep): player "' + label(id, i) + '" in room ' + DeepRoom.code + ', reported by "' + me + '"' + (s && s.host ? ' (the host)' : ''), p_info: 'the-deep voice' }) });
    if (!res.ok) throw new Error('refused');
    say('Reported. They are muted for you');
  } catch (e) { reported.delete(id); say('Could not send the report. They are still muted'); }
}
function draw() {
  const box = document.getElementById('voice'), quick = document.getElementById('mic');
  if (!box || !quick) return;
  const on = inRoom(), list = friends();
  if (note && Date.now() - noteAt > 6000) note = '';
  const sig = JSON.stringify([on, mic, note, list.map((id, i) => [id, label(id, i), isMuted(id), reported.has(id), Date.now() - (sure.get(id) || 0) < 4000])]);
  if (sig === drawn) return; drawn = sig;
  quick.hidden = !on; quick.textContent = mic ? 'MIC ON' : 'MIC OFF'; quick.classList.toggle('live', mic);
  box.textContent = '';
  if (!on) return;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const button = (text, cls, act) => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', act); return b; };
  box.appendChild(button(mic ? 'Turn mic off' : 'Turn mic on', mic ? 'live' : '', () => toggle()));
  list.forEach((id, i) => {
    const row = el('div', '', 'who'), who = el('span', label(id, i)); if (nameOf(id)) who.setAttribute('translate', 'no');
    row.appendChild(who);
    row.appendChild(button(isMuted(id) ? 'Unmute' : 'Mute', 'small', () => { setMuted(id, !isMuted(id)); draw(); }));
    row.appendChild(button(reported.has(id) ? 'Reported' : Date.now() - (sure.get(id) || 0) < 4000 ? 'Sure?' : 'Report', 'small red', () => report(id, i)));
    box.appendChild(row);
  });
  if (note) box.appendChild(el('div', note, 'note'));
}
function tick() {
  const now = inRoom() ? DeepRoom.code : '';
  if (now !== room) { if (room) stop(); room = now; }
  if (now) { const list = friends(); for (const [id, p] of peers) { if (!list.includes(id)) drop(id); else if (p.audio) { p.audio.muted = isMuted(id); if (p.audio.paused) p.audio.play().catch(() => {}); } } if (mic) call(); }
  draw();
}
/* g: { sync(): the room's game state, name(): your account name } */
function init(g) {
  game = g;
  document.getElementById('mic').addEventListener('click', e => { e.currentTarget.blur(); toggle(); });
  addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) toggle(); });
  setInterval(tick, 500);
}
root.DeepVoice = { init, hear, stop, toggle, tick, get mic() { return mic; }, get peers() { return peers; } };
})(this);
