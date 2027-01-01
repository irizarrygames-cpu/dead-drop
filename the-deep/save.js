'use strict';
/* The Deep: keeping your place in a climb. One save, on this device only. What is kept: which cave, the last safe
   spot you stood, your campfire, what you carry and wear, the time, and where the guide had got to.
   No drawing here, so it can be tested in Node. */
(function (root) {
const KEY = 'deep_save', SLOTS = 4;
const num = v => typeof v === 'number' && isFinite(v);
const spot = p => (p && num(p.x) && num(p.y) && num(p.z) ? { x: p.x, y: p.y, z: p.z } : null);

/* made while you stand somewhere safe; null otherwise, so a fall or a swim is never what you come back to */
function snapshot(G, items, guide, way, time, gen) {
  if (!way || G.state !== 'walk' || G.hurt || G.won) return null;
  const q = guide && guide.path[guide.n];
  return { when: Date.now(), gen, seed: way.seed, at: spot(G.p), camp: spot(G.camp), time: Math.round(time), tank: !!G.tank, fins: !!G.fins, lamps: G.lamps || 3, lives: G.lives === undefined ? 3 : G.lives,
    hand: items.hand && items.hand.type !== 'friend' ? items.hand.type : null, pack: items.pack.map(it => (it ? it.type : null)),
    guide: q ? Object.assign(spot(guide), { mark: q.m || 0 }) : null, depth: Math.max(0, Math.round(way.TOP - G.p.y)) };
}
/* read it back, trusting nothing: a save from an older cave shape, or a damaged one, is no save */
function parse(text, gen, types) {
  let s; try { s = JSON.parse(text); } catch (e) { return null; }
  if (!s || s.gen !== gen || !num(s.seed) || s.seed < 1 || !spot(s.at)) return null;
  const type = t => (typeof t === 'string' && Object.prototype.hasOwnProperty.call(types, t) && t !== 'friend' && t !== 'chest' ? t : null);
  const pack = Array.from({ length: SLOTS }, (_, i) => type(Array.isArray(s.pack) ? s.pack[i] : null));
  const g = s.guide && spot(s.guide) && num(s.guide.mark) ? Object.assign(spot(s.guide), { mark: Math.max(0, s.guide.mark | 0) }) : null;
  return { when: num(s.when) ? s.when : 0, gen, seed: Math.floor(s.seed), at: spot(s.at), camp: spot(s.camp), time: num(s.time) ? Math.max(0, s.time) : 0, tank: !!s.tank, fins: !!s.fins, lamps: num(s.lamps) ? Math.min(3, Math.max(1, Math.round(s.lamps))) : 3, lives: num(s.lives) ? Math.max(1, Math.min(3, Math.floor(s.lives))) : 3, hand: type(s.hand), pack, guide: g, depth: num(s.depth) ? Math.max(0, s.depth) : 0 };
}
/* starting a new cave must not wipe a long climb by accident: the new one takes its place once you are well into it */
const replaces = (old, next) => !old || old.seed === next.seed || next.depth > 15;
/* the browser may refuse to keep anything (private windows): then there is simply no save */
const load = (gen, types) => { try { return parse(root.localStorage.getItem(KEY), gen, types); } catch (e) { return null; } };
const store = s => { try { root.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* no save */ } };
const clear = () => { try { root.localStorage.removeItem(KEY); } catch (e) { /* none */ } };

const Save = { KEY, snapshot, parse, replaces, load, store, clear };
if (typeof module !== 'undefined' && module.exports) module.exports = Save; else root.DeepSave = Save;
})(this);
