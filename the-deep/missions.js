'use strict';
/* MISSIONS: every cavern has one. 25 things x 20 jobs = 500 different missions; a climb goes through 32 of them, never
   the same one twice. They get harder the deeper you are: more to find, more to do, a clock, and a marker that leaves
   you to look for yourself once you are close. They never block the way down. Rules only: app.js draws them. */
(function (root) {
const THINGS = ['Banana', 'Crystal', 'Shell', 'Lantern', 'Feather', 'Coin', 'Mushroom', 'Bone', 'Ruby', 'Map Scrap', 'Drum', 'Bell', 'Key', 'Acorn', 'Pearl', 'Compass', 'Flower', 'Fossil', 'Egg', 'Mask', 'Hammer Charm', 'Star Stone', 'Frog Statue', 'Rope Knot', 'Top Hat'];
const COLOURS = [[1, 0.85, 0.15], [0.5, 0.85, 1], [1, 0.7, 0.75], [1, 0.6, 0.2], [0.9, 0.95, 1], [1, 0.8, 0.25], [0.95, 0.3, 0.3], [0.95, 0.92, 0.8], [1, 0.2, 0.35], [0.85, 0.7, 0.45], [0.75, 0.35, 0.2], [1, 0.75, 0.3], [0.95, 0.85, 0.3], [0.7, 0.45, 0.2], [0.95, 0.95, 1], [0.6, 0.85, 0.7], [1, 0.45, 0.8], [0.7, 0.6, 0.5], [0.95, 0.9, 0.75], [0.6, 0.9, 0.5], [0.7, 0.75, 0.85], [1, 0.95, 0.4], [0.35, 0.8, 0.4], [0.85, 0.65, 0.4], [0.45, 0.3, 0.7]];
/* what you do to the thing once you have walked up to it */
const ACTS = { get: 'Walk into the floating @ to grab it', dance: 'Go to the @ and press Z to dance', hoot: 'Go to the @ and press Y to hoot', duck: 'Go to the @ and hold C to crouch', jump: 'Go to the @ and jump 3 times', still: 'Go to the @ and stand still', pound: 'By the @: jump, then press C in the air' };
/* 20 jobs: its name, what you do at each thing, and whether it ends back at a campfire or in a race */
const JOBS = [
  ['Find the @', ['get']], ['@ Party', ['dance']], ['Wake the @', ['hoot']], ['Sneak up on the @', ['duck']], ['@ Bounce', ['jump']],
  ['Guard the @', ['still']], ['Slam the @', ['pound']], ['Bring the @ home', ['get'], 'fire'], ['@ Race', ['get'], 'race'], ['@ Trail', ['get', 'get']],
  ['Song of the @', ['hoot', 'dance']], ['Secret of the @', ['duck', 'hoot']], ['@ Festival', ['jump', 'dance']], ['The quiet @', ['duck', 'still']], ['@ Thunder', ['pound', 'hoot']],
  ['Campfire @', ['dance'], 'fire'], ['Speedy @', ['jump'], 'race'], ['@ Hunt', ['get', 'get', 'get']], ['Three calls of the @', ['hoot', 'hoot', 'hoot']], ['The great @', ['get', 'dance', 'pound']]];
const TOTAL = THINGS.length * JOBS.length;
const mixed = n => { let h = (n ^ 0x5f356495) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
/* which of the 500 is in cavern i of this cave: stepping through them by a stride that shares nothing with 500 */
const pick = (seed, i) => { const step = [3, 7, 11, 13, 17, 19, 23, 27, 29, 31][mixed(seed) % 10] + 40 * (mixed(seed + 1) % 12); return (mixed(seed + 2) % TOTAL + i * step) % TOTAL; };

/* places in cavern i where you can certainly stand: the marks the guide walks, on dry flat floor */
function places(way, sdf, cast, i) {
  const out = [];
  for (const m of way.marks) {
    if (m.room !== i) continue;
    const t = cast(m.x, m.y + 0.8, m.z, 0, -1, 0, 3); if (t < 0) continue;
    const y = m.y + 0.8 - t;
    if (y < way.water(m.x, y + 1, m.z) - 0.4 || way.deadly(m.x, y + 0.4, m.z) || sdf(m.x, y + 0.7, m.z) < 0.3 || sdf(m.x, y + 1.4, m.z) < 0.3) continue;
    if (!out.some(q => Math.hypot(q.x - m.x, q.z - m.z) < 4 && Math.abs(q.y - y) < 3)) out.push({ x: m.x, y, z: m.z });
  }
  return out;
}
/* the mission for cavern i (0 is the top, depth grows with i). null if there is nowhere to put it */
function make(way, sdf, cast, seed, i) {
  const id = pick(seed, i), thing = id % THINGS.length, job = JOBS[Math.floor(id / THINGS.length)];
  const [title, acts, kind] = job, hard = Math.min(1, i / Math.max(1, way.rooms.length - 1)), spots = places(way, sdf, cast, i);
  if (!spots.length) return null;
  const list = acts.slice(); if (hard > 0.35) list.push('get'); if (hard > 0.7) list.unshift('get');          /* deeper: more to find */
  const fire = way.fires.find(f => f.room === i), steps = [];
  let from = fire || spots[0], left = spots.slice(), r = mixed(seed * 31 + i);
  for (const act of list) {
    if (!left.length) left = spots.slice();
    /* the next thing is well away from the last one; deeper down, the farther the better */
    left.sort((a, b) => Math.hypot(b.x - from.x, b.z - from.z) - Math.hypot(a.x - from.x, a.z - from.z));
    r = mixed(r); const reach = Math.max(1, Math.ceil(left.length * (1 - hard * 0.75))), at = left.splice(r % reach, 1)[0];
    steps.push({ act, x: at.x, y: at.y, z: at.z, text: ACTS[act] }); from = at;
  }
  if (kind === 'fire' && fire) { const t = cast(fire.x + 1.2, fire.y + 1.5, fire.z, 0, -1, 0, 4); steps.push({ act: 'home', x: fire.x, y: t > 0 ? fire.y + 1.5 - t : fire.y - 1.2, z: fire.z, text: 'Take the @ back to the campfire' }); }
  let long = 0; for (let k = 1; k < steps.length; k++) long += Math.hypot(steps[k].x - steps[k - 1].x, steps[k].z - steps[k - 1].z);
  const limit = kind === 'race' || hard > 0.55 ? Math.round((long / 3 + steps.length * 14 + 25) * (1.7 - hard * 0.7)) : 0;
  return { id, i, thing: THINGS[thing], colour: COLOURS[thing], shape: thing, title, steps, step: 0, limit, left: limit, hard, hide: hard > 0.45 ? 4 + hard * 6 : 0, got: 0, held: 0, jumps: 0, done: false, failed: 0 };
}
/* one moment of play. did: { x, y, z, grounded, crouch, dance, hoot, jumped, slammed }. Returns '', 'step', 'done' or 'late' */
function tick(m, did, dt) {
  if (!m || m.done) return '';
  if (m.limit && m.step > 0) { m.left -= dt; if (m.left <= 0) { m.step = 0; m.left = m.limit; m.held = m.jumps = 0; m.failed++; return 'late'; } }          /* out of time: from the start again, no harm done */
  const s = m.steps[m.step], near = Math.hypot(did.x - s.x, did.z - s.z) < 2.2 && Math.abs(did.y - s.y) < 2.6;
  if (!near) { m.held = 0; m.jumps = 0; return ''; }
  let ok = false;
  if (s.act === 'get' || s.act === 'home') ok = Math.hypot(did.x - s.x, did.z - s.z) < 1.6;
  else if (s.act === 'dance') ok = did.dance;
  else if (s.act === 'hoot') ok = did.hoot;
  else if (s.act === 'duck') { m.held = did.crouch ? m.held + dt : 0; ok = m.held > 0.6; }
  else if (s.act === 'still') { m.held = did.grounded && !did.moving ? m.held + dt : 0; ok = m.held > 2 + m.hard * 3; }
  else if (s.act === 'jump') { if (did.jumped) m.jumps++; ok = m.jumps >= 3; }
  else if (s.act === 'pound') ok = did.slammed;
  if (!ok) return '';
  m.step++; m.held = m.jumps = 0;
  if (m.step >= m.steps.length) { m.done = true; return 'done'; }
  return 'step';
}
const api = { THINGS, JOBS, ACTS, TOTAL, pick, places, make, tick };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DeepMissions = api;
})(this);
