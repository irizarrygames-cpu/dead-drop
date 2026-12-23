'use strict';
/* voice chat: only between people on each other's friend list, only while they are in a match together, never in a room
   open to strangers. The microphone stays off until you press the button. Sound goes straight from one device to the
   other and is not recorded. The messages that set it up go through the room like everything else. */
window.Voice = (() => {
  const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
  let stream = null, mic = false, asking = false;
  const peers = new Map();          /* id -> { pc, audio } */
  const tidings = [];          /* what the player should be told */

  const friendNames = () => (window.Social ? Social.list.filter(f => f.status === 'accepted').map(f => f.name.toLowerCase()) : []);
  const inMatch = () => typeof HeistUI !== 'undefined' && !HeistUI.inMenu && HeistUI.started;
  const roomOk = () => Party.on && !Party.random && inMatch() && !!(window.Menu && Menu.Acc.name);
  const nameOf = id => (Party.members().find(m => m.id === id) || Party.others.find(m => m.id === id) || { name: Party.nameOf(id) }).name;
  const allowed = id => { if (!roomOk() || id === Party.me) return false; const n = String(nameOf(id) || '').toLowerCase(); return friendNames().includes(n); };
  const everyone = () => (Party.host || !Party.others.length ? Party.members() : Party.others).map(m => m.id);
  const friendsHere = () => (roomOk() ? everyone().filter(allowed) : []);
  const tell = (to, more) => { const d = Object.assign({ t: 'vc', to, who: Party.me }, more); if (Party.host) Party.send(d, to); else Party.send(d); };

  /* the echo guard: while a friend's voice is coming out of your speakers, your mic is held shut, so it cannot be sent
     back to them. It opens again a moment after they stop */
  let ears = null, guard = 0, until = 0;
  function listenTo(p, remote) {
    if (!ears) return;
    try { p.ear = ears.createAnalyser(); p.ear.fftSize = 512; ears.createMediaStreamSource(remote).connect(p.ear); } catch (e) { p.ear = null; }
  }
  function hush() {
    const wave = new Uint8Array(512), now = performance.now();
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
    const pc = new RTCPeerConnection({ iceServers: STUN }), p = { pc, audio: null }; peers.set(id, p);
    pc.ontrack = ev => { if (!p.audio) { p.audio = document.createElement('audio'); p.audio.autoplay = true; p.audio.dataset.voice = id; document.body.appendChild(p.audio); } const remote = ev.streams[0] || new MediaStream([ev.track]); p.audio.srcObject = remote; p.audio.play().catch(() => {}); listenTo(p, remote); };
    pc.onconnectionstatechange = () => {
      if (peers.get(id) === p && pc.connectionState === 'connected') tidings.push({ text: 'Voice connected with {0}', name: nameOf(id) });
      if (peers.get(id) === p && pc.connectionState === 'failed') tidings.push({ text: 'Voice could not connect with {0}', name: nameOf(id), bad: true });
      if (['failed', 'closed'].includes(pc.connectionState) && peers.get(id) === p) drop(id); };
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
    const id = from || d.who; if (!id || !allowed(id)) return;
    try {
      if (d.k === 'hi') tell(id, { k: 'yo' });          /* someone switched their mic on: say we are here */
      else if (d.k === 'yo' && mic) await offer(id);
      else if (d.k === 'offer' && typeof d.sdp === 'string' && d.sdp.length < 20000) {
        const p = connection(id); await p.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        if (mic && stream) for (const t of stream.getAudioTracks()) p.pc.addTrack(t, stream);
        await p.pc.setLocalDescription(await p.pc.createAnswer()); await gathered(p.pc);
        if (peers.get(id) === p) tell(id, { k: 'answer', sdp: p.pc.localDescription.sdp });
      } else if (d.k === 'answer' && peers.get(id) && typeof d.sdp === 'string' && peers.get(id).pc.signalingState === 'have-local-offer') await peers.get(id).pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
      else if (d.k === 'bye') drop(id);
    } catch (e) { drop(id); }
  }
  /* the mic button. Returns a word on what went wrong, or '' */
  async function toggle() {
    if (mic) { mic = false; if (stream) stream.getAudioTracks().forEach(t => { t.enabled = false; }); return ''; }
    if (!Party.on || Party.random) return 'Voice chat is only for rooms with friends';
    if (!Menu.Acc.name) return 'Sign in to use voice chat';
    if (!friendsHere().length) return 'No friends from your list are in this match';
    if (asking) return '';
    try { ears = ears || new AudioContext(); ears.resume(); if (!guard) guard = setInterval(hush, 40); for (const p of peers.values()) if (!p.ear && p.audio) listenTo(p, p.audio.srcObject); } catch (e) { /* no guard here */ }
    if (!stream) {
      asking = true;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch (e) { asking = false; return 'The microphone is not allowed'; }
      asking = false;
      if (!roomOk()) { stop(); return ''; }
    }
    mic = true; stream.getAudioTracks().forEach(t => { t.enabled = true; });
    for (const id of friendsHere()) { const p = peers.get(id); if (!p || !p.pc.getSenders().some(s => s.track)) tell(id, { k: 'hi' }); }
    return '';
  }
  /* leaving the match or the room: hang up and let go of the microphone */
  function stop() {
    for (const id of [...peers.keys()]) drop(id);
    if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; mic = false; asking = false;
    clearInterval(guard); guard = 0; until = 0;
  }
  /* called often: hang up on anyone who should not be connected, and keep muted people quiet */
  function check() {
    if (!roomOk()) { if (stream || peers.size) stop(); return; }
    for (const [id, p] of peers) { if (!allowed(id)) drop(id); else if (p.audio) { p.audio.muted = Social.isMuted(nameOf(id)); if (p.audio.paused) p.audio.play().catch(() => {}); } }
  }
  return { toggle, hear, stop, check, news: () => tidings.shift(), friendsHere, allowed, get mic() { return mic; }, get peers() { return peers; }, get available() { return roomOk() && friendsHere().length > 0; } };
})();
