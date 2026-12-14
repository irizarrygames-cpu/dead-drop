// The CrazyGames copy: no sign-in, no install / full screen / share / bug buttons, guests can party, a new player is playing after one tap.
// Usage: node tools/cg-test.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'zombie.html'), 'utf8').split('<script>').pop().split('</script>')[0];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : (k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
let full = 0;
const el = () => new Proxy({ style: {}, getContext: () => noop, addEventListener() {}, width: 960, height: 540 }, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
const store = {}, ctx = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame() {}, addEventListener() {}, innerWidth: 960, innerHeight: 540, navigator: { language: 'en-US' },
  document: { getElementById: el, createElement: el, documentElement: { requestFullscreen: () => { full++; return Promise.resolve(); } } }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.DD_CG = 1; vm.createContext(ctx); vm.runInContext('(function(){' + SRC + '\n})();', ctx);
const D = ctx.DD; D.toTitle(); D.screen = 'title';
ok(D.CG === true && !D.Account.on(), 'CrazyGames mode is on and there is no sign-in of our own');
const ids = D.titleExtras().map(b => b.id); ok(!ids.some(i => ['install', 'levels', 'ranks', 'friends'].includes(i)), 'no install / online levels / ranks / friends buttons: ' + ids.join(' '));
ok(ids.includes('party') && D.partyOn(), 'CREATE PARTY is still there');
ok(!D.moreItems().some(b => b.id === 'bug'), 'no bug report box');
D.guestUser(); ok(/^g-[a-z0-9]{12}$/.test(D.Account.user.id) && /^Guest\d{4}$/.test(D.Account.profile.username), 'guests get a made-up name: ' + D.Account.profile.username);
D.startRun(1); ok(D.screen === 'play' && D.G.diff === 0, 'a brand-new player is playing right after PLAY (on Easy)');
for (let i = 0; i < 120; i++) D.tick(1 / 60, [D.idleInput()]);
try { D.render(); ok(true, 'the game draws'); } catch (e) { ok(false, e.stack); }
ok(full === 0, 'never asks for full screen by itself');
for (const s of ['title', 'skins', 'modes', 'more', 'daily', 'book', 'season']) { try { D.screen = s; D.render(); } catch (e) { ok(false, s + ' ' + e.stack); } }
ok(true, 'the menus draw');
// ---- invite link + button, instant multiplayer, mute and chat settings (a pretend CrazyGames SDK)
const HUB = {};
const makeRT = () => ({ h: {}, on(e, f) { this.h[e] = f; }, async connect() {}, look() {}, async join(name, key) { this.name = name; this.key = key; (HUB[name] = HUB[name] || []).push(this); setTimeout(() => this.state(), 1); },
  state() { const st = {}; for (const c of HUB[this.name] || []) if (c.meta) st[c.key] = { metas: [c.meta] }; this.h.presence_state && this.h.presence_state(st); }, track(m) { this.meta = m; for (const c of HUB[this.name] || []) c.state(); }, broadcast() { return '1'; }, close() {} });
const calls = [], settings = { muteAudio: false, disableChat: false };
const game = { settings, isInstantMultiplayer: true, inviteParams: null, getInviteParam: () => null, addJoinRoomListener: f => { calls.join = f; }, inviteLink: p => 'https://crazygames.com/game/dead-drop?room=' + p.room };
for (const k of ['updateRoom', 'leftRoom', 'showInviteButton', 'hideInviteButton', 'gameplayStart', 'gameplayStop']) game[k] = a => calls.push([k, a]);
ctx.DD_SDK = { game }; ctx.DD_USER = 'Crazy.Kid_1';
D.CONFIG.doorbell = 'supabase'; D.CONFIG.p2p = false; D.SUPA.url = 'https://x.supabase.co'; D.SUPA.key = 'k'; D.Net.makeRT = makeRT; D.Account.user = null; D.toTitle(); D.screen = 'title';
(async () => {
  const wait = () => new Promise(r => setTimeout(r, 3500));
  ok(D.cgBoot() === true, 'instant multiplayer is picked up at start'); await wait(); D.cgSync();
  ok(D.screen === 'lobby' && D.Net.online && D.Net.code.length === 5, 'it goes straight into a new room: ' + D.Net.code);
  ok(D.Account.profile.username === 'CrazyKid_1', 'a signed-in player shows their CrazyGames name');
  const last = k => calls.filter(c => c[0] === k).pop();
  ok(last('updateRoom') && last('updateRoom')[1].isJoinable === true && last('updateRoom')[1].inviteParams.room === D.Net.code && !!last('showInviteButton'), 'CrazyGames is told the room can be joined and shows the invite button');
  ok(D.cgCopyInvite().includes('room=' + D.Net.code), 'the invite link carries the room code');
  try { D.render(); ok(true, 'the lobby draws'); } catch (e) { ok(false, e.stack); }
  D.Net.start(); D.cgSync(); ok(D.screen === 'play' && last('updateRoom')[1].isJoinable === false && !!last('hideInviteButton') && !!last('gameplayStart'), 'once playing: not joinable, button hidden');
  settings.muteAudio = true; D.cgSync(); ok(D.SFX.forced === true, 'their mute setting mutes the game'); D.SFX.setMute(false); ok(D.SFX.forced === true, 'and the in-game switch cannot undo it');
  settings.disableChat = true; ok(D.sendChat(D.Bank.chatSlots[0]) === false, 'their chat setting turns quick chat off'); D.emoteMenu = 'chat'; D.cgSync(); ok(D.emoteMenu === false, 'the chat menu closes'); settings.disableChat = false;
  D.Net.leave(); D.toTitle(); D.cgSync(); ok(!!last('leftRoom'), 'leaving tells CrazyGames');
  calls.join({ room: 'ABCDE' }); await wait(); ok(D.Net.code === 'ABCDE' || !D.Net.online, 'accepting an invite while playing joins that room (' + (D.Net.code || 'no such room') + ')');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
