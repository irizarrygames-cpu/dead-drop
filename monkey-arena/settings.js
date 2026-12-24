'use strict';
/* your settings, kept on this device: volume, camera speed, keys, phone buttons, graphics, colours and controller */
(function (root) {
const DEFAULTS = { music: 0.8, sfx: 1, sens: 1, size: 1, low: false, sharp: false, lite: false, blind: false, mini: true, keys: {}, pos: {} };
/* what can be moved to another key, and where it is to begin with */
const ACTIONS = [['FORWARD', 'KeyW'], ['BACK UP', 'KeyS'], ['LEFT', 'KeyA'], ['RIGHT', 'KeyD'], ['JUMP', 'Space'], ['SPRINT', 'ShiftLeft'], ['SLIDE', 'KeyC'], ['ROLL', 'KeyQ'], ['EMOTE', 'KeyE'], ['PEEL', 'KeyG'], ['GORILLA HERE!', 'KeyZ'], ['HELP!', 'KeyX'], ['SPLASH', 'KeyB']];
let data = null;
function load() {
  if (data) return data;
  let v = null; try { v = JSON.parse(root.localStorage.getItem('bh_set')); } catch (e) { /* storage blocked */ }
  data = JSON.parse(JSON.stringify(DEFAULTS));
  /* a phone starts on the lighter picture; once you have chosen for yourself, your choice stands */
  const phone = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches); data.low = phone;
  /* an iPhone that cannot go past iOS 16 is an old one (iPhone 8 and its age): it starts in the lightest mode */
  const old = /(iPhone|iPad|iPod)[^)]*OS ([1-9]|1[0-6])_/.test((root.navigator && root.navigator.userAgent) || ''); data.lite = old;
  if (v && typeof v === 'object') {
    for (const k of ['music', 'sfx']) if (typeof v[k] === 'number' && isFinite(v[k])) data[k] = Math.max(0, Math.min(1, v[k]));
    for (const k of ['sens', 'size']) if (typeof v[k] === 'number' && isFinite(v[k])) data[k] = Math.max(0.5, Math.min(k === 'sens' ? 2.5 : 1.4, v[k]));
    for (const k of ['blind', 'mini', 'lowPicked', 'lite', 'sharp']) if (typeof v[k] === 'boolean') data[k] = v[k];
    if (typeof v.low === 'boolean' && (data.lowPicked || !phone)) data.low = v.low;
    if (v.keys && typeof v.keys === 'object') for (const [, def] of ACTIONS) if (typeof v.keys[def] === 'string') data.keys[def] = v.keys[def].slice(0, 20);
    if (v.pos && typeof v.pos === 'object') for (const k of Object.keys(v.pos).slice(0, 20)) if (Array.isArray(v.pos[k]) && v.pos[k].every(n => typeof n === 'number' && isFinite(n))) data.pos[k] = [v.pos[k][0], v.pos[k][1]];
  }
  return data;
}
const save = () => { try { root.localStorage.setItem('bh_set', JSON.stringify(load())); } catch (e) { /* storage blocked */ } };
const get = k => (k === 'low' && load().lite ? true : load()[k]);
function set(k, v) { load()[k] = v; if (k === 'low') load().lowPicked = true; data = load(); save(); if (k === 'music' || k === 'sfx') { if (root.Music) root.Music.volume(); if (root.sfxVolume) root.sfxVolume(); } if (k === 'size' || k === 'pos' || k === 'lite') apply(); }
/* the key you pressed, turned back into the one the game knows */
function canon(code) {
  const keys = load().keys;
  for (const [, def] of ACTIONS) if (keys[def] === code) return def;
  return keys[code] && keys[code] !== code ? 'Off' + code : code;
}
/* give an action a new key; whoever had it takes the old one */
function bind(def, code) {
  if (/^(Digit|Numpad|Escape|Enter|F\d)/.test(code) || !ACTIONS.some(a => a[1] === def)) return false;
  const keys = load().keys, now = d => keys[d] || d, old = now(def), other = ACTIONS.find(a => a[1] !== def && now(a[1]) === code);
  keys[def] = code; if (other) keys[other[1]] = old;
  for (const [, d] of ACTIONS) if (keys[d] === d) delete keys[d];
  save(); return true;
}
const keyName = def => (load().keys[def] || def).replace(/^Key|^Arrow/, '').replace('ShiftLeft', 'SHIFT').replace('Space', 'SPACE').toUpperCase();
/* where the phone's buttons sit and how big they are */
function apply() {
  if (typeof document === 'undefined' || !document.head) return;
  let css = document.getElementById('myset'); if (!css) { css = document.createElement('style'); css.id = 'myset'; document.head.appendChild(css); }
  const d = load();
  css.textContent = '.btn{scale:' + d.size + '}' + Object.entries(d.pos).map(([id, [x, y]]) => '#' + String(id).replace(/[^a-z]/g, '') + '{translate:' + Math.round(x) + 'px ' + Math.round(y) + 'px}').join('');
  document.body && document.body.classList.toggle('blind', d.blind);
  document.body && document.body.classList.toggle('lite', d.lite);
}
const reset = () => { data = null; };
const API = { load, save, get, set, canon, bind, keyName, apply, reset, ACTIONS, DEFAULTS };
if (typeof module !== 'undefined') module.exports = API; else { root.Settings = API; if (root.document) root.document.addEventListener('DOMContentLoaded', apply); }
})(typeof window !== 'undefined' ? window : globalThis);
