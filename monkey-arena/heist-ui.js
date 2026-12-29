'use strict';
/* everything you see and hear of the banana heist: the gorilla, the other chimps, the bananas,
   the warnings on the ground, the chat and the screens. The rules are in heist.js. */
window.HeistUI = (() => {
  const rolling2 = []; let mudAt = 0;          /* the boulders and mud this screen is showing */
  let slides = 0, lanes = [], carved = 0;          /* where the mudslide digs */
  const lumps = []; let lump = null;          /* big pieces flying off a broken wall */
  const trails = new Map(), steps = new Map(); let streak = null, stage = null;          /* sprint trails, gorilla footprints, the draw stage */
  const $ = id => document.getElementById(id), RULES = Heist.RULES;
  const GPANT = [0.07, 0.065, 0.085];
  /* the gorilla's wardrobe: [fur, skin], pants; faces, hats and neckwear are little models stuck on him */
  const FURS = [[[0.085, 0.08, 0.1], [0.27, 0.25, 0.27]], [[0.42, 0.44, 0.5], [0.19, 0.18, 0.22]], [[0.82, 0.84, 0.9], [0.66, 0.46, 0.42]], [[0.2, 0.095, 0.035], [0.55, 0.36, 0.2]], [[0.45, 0.035, 0.03], [0.2, 0.07, 0.07]], [[0.035, 0.15, 0.48], [0.32, 0.56, 0.76]], [[0.09, 0.34, 0.05], [0.48, 0.62, 0.2]], [[0.23, 0.045, 0.38], [0.58, 0.36, 0.68]], [[0.55, 0.75, 0.95], [0.92, 0.96, 1]], [[0.95, 0.45, 0.65], [0.6, 0.85, 0.45]], [[0.95, 0.66, 0.02], [1, 0.88, 0.45]], [[0.32, 0.08, 0.42], [0.98, 0.45, 0.05]]];
  const PANTSES = [GPANT, [0.55, 0.05, 0.04], [0.05, 0.2, 0.6], [0.08, 0.38, 0.1], [0.8, 0.55, 0.03], [0.85, 0.2, 0.5]];
  /* who the computer players are when the draw picks them */
  const BOT_LOOKS = { mikey: [4, 0, 1, 2, 1], sofia: [5, 5, 1, 3, 0], jj: [6, 3, 0, 4, 0], tbone: [3, 4, 2, 1, 1] };
  /* chimps: their own brown first, and their team's trousers unless they pick others */
  const CHIMP_FURS = [[[0.34, 0.17, 0.055], [0.77, 0.52, 0.22]], [[0.78, 0.47, 0.04], [0.92, 0.72, 0.42]], FURS[0], FURS[2], FURS[1], FURS[4], FURS[5], [[0.85, 0.24, 0.45], [0.95, 0.66, 0.66]], FURS[8], FURS[9], FURS[10], FURS[11]];
  const BOT_CHIMPS = { mikey: [0, 0, 0, 2, 0], sofia: [0, 0, 0, 3, 0], jj: [0, 0, 0, 5, 0], tbone: [0, 0, 0, 0, 1] };
  /* the shop's colours carry on the same lists, so a number means the same thing everywhere */
  for (const q of Cosmetics.ITEMS[0]) { FURS.push([q.fur, q.skin]); CHIMP_FURS.push([q.fur, q.skin]); }
  for (const q of Cosmetics.ITEMS[1]) PANTSES.push(q.rgb);
  function paintChimp(l, team) { l = l || [0, 0, 0, 0, 0]; const f = CHIMP_FURS[l[0]]; paint(f[0], f[1], l[1] ? PANTSES[l[1]] : team); }
  /* put a chimp's parts on: other eyes mean their own shades come off first */
  function wearChimp(parts, l) {
    if (!l) l = [0, 0, 0, 0, 0]; if (l[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare;
    wear(parts, l, true);
  }
  let gorLook = cleanLook(), wardrobe = null;
  const lookNow = () => (inMenu ? myLook() : gorLook);
  function paintGor() { const l = lookNow(); paint(FURS[l[0]][0], FURS[l[0]][1], PANTSES[l[1]]); }
  function wear(parts, look, chimp) {
    const l = look || lookNow(), head = parts.find(q => q[0] === MONKEY.angry || q[0] === MONKEY.head || q[0] === MONKEY.bare), chest = parts.find(q => q[0] === MONKEY.chest);
    furExtras(parts, l[0], chimp); pantsExtras(parts, l[1]);
    if (head && l[2] > (chimp ? 1 : 0)) draw_(worn(2, l[2]), head[1]); if (head) { if (Season.id === 'autumn' && !chimp && !inMenu || Season.id === 'autumn' && !chimp && Menu.page === 'main') draw_(wardrobe.pumpkin, head[1]); else if (l[3]) draw_(worn(3, l[3]), head[1]); else if (!(inMenu && Menu.page === 'locker')) draw_(wardrobe.season, head[1]); } if (chest && l[4]) draw_(worn(4, l[4]), chest[1]);
  }
  const dressy = build => part(s => { s.fine = true; build(s); });
  const bright = (c, k) => c.map(v => Math.min(1, v + (1 - v) * k));
  /* the little extras that make each thing look made: stitching, badges, glints, studs. Rarer things get more */
  function trim(s, slot, shape, col, tier) {
    const DARK = [0.03, 0.03, 0.04], WHITE = [1, 1, 1], GOLD = [1, 0.78, 0.1], light = bright(col, 0.45), dark = col.map(v => v * 0.5), gem = (x, y, z, r, c) => { s.blob([x, y, z], [r, r, r * 0.7], c, 5, 6, 4); s.blob([x - r * 0.3, y + r * 0.35, z - r * 0.55], [r * 0.3, r * 0.3, r * 0.2], WHITE, 5, 5, 3); };
    const star = (x, y, z, r, c) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; s.limb([x, y, z], [x + Math.sin(a) * r, y + Math.cos(a) * r, z], r * 0.36, 0.002, c, 5, 4); } };
    if (slot === 2) {          /* faces: a glint on the glass, studs at the hinges */
      if (/SHADES|GLASSES|VISOR|GOGGLES|MONOCLE/.test(shape)) { for (const x of shape === 'MONOCLE' ? [1] : [-1, 1]) { s.box([x * 0.135 - 0.045, 0.232, -0.378], [0.035, 0.022, 0.006], WHITE, 5); s.box([x * 0.135 - 0.01, 0.205, -0.378], [0.014, 0.012, 0.006], WHITE, 5); gem(x * 0.245, 0.235, -0.33, 0.016, GOLD); } }
      if (shape === 'NINJA MASK') { for (let i = 0; i < 3; i++) s.box([0, 0.04 + i * 0.04, -0.35], [0.22, 0.008, 0.01], light, 0); }
      if (shape === 'EYE PATCH') { star(0.13, 0.205, -0.376, 0.045, GOLD); }
      if (shape === 'MOUSTACHE') { for (const x of [-1, 1]) s.limb([x * 0.02, 0.09, -0.43], [x * 0.15, 0.07, -0.41], 0.02, 0.008, light, 4, 4); }
      return;
    }
    if (slot === 3) {          /* hats */
      if (shape === 'CAP' || shape === 'PROPELLER CAP') { star(0, 0.47, -0.222, 0.06, GOLD); s.box([0, 0.462, -0.4], [0.3, 0.012, 0.02], light); for (const x of [-1, 1]) s.limb([x * 0.02, 0.585, 0.05], [x * 0.26, 0.45, 0.05], 0.01, 0.01, dark, 0, 4); }
      else if (shape === 'BEANIE') { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; s.limb([Math.sin(a) * 0.3, 0.39, 0.04 + Math.cos(a) * 0.3], [Math.sin(a) * 0.29, 0.46, 0.04 + Math.cos(a) * 0.29], 0.018, 0.018, light, 0, 4); } for (let i = 0; i < 9; i++) { const a = i * 2.4; s.blob([Math.cos(a) * 0.06, 0.7 + Math.sin(a * 1.7) * 0.06, 0.04 + Math.sin(a) * 0.06], [0.045, 0.045, 0.045], WHITE, 0, 5, 3); } }
      else if (shape === 'PARTY HAT') { for (let i = 0; i < 12; i++) { const h = i / 12, a = i * 2.3, r = 0.19 * (1 - h) + 0.008; gem(Math.sin(a) * r, 0.47 + h * 0.42, 0.03 + Math.cos(a) * r, 0.022, i % 2 ? GOLD : [0.2, 0.85, 1]); } for (let i = 0; i < 6; i++) { const a = i * 1.047; s.limb([0, 0.96, 0.03], [Math.sin(a) * 0.11, 1.02 + Math.cos(a * 2) * 0.03, 0.03 + Math.cos(a) * 0.11], 0.012, 0.004, GOLD, 5, 4); } }
      else if (shape === 'TOP HAT') { s.box([0, 0.55, -0.185], [0.075, 0.06, 0.02], WHITE, 4); s.limb([0.19, 0.55, -0.04], [0.27, 0.82, 0.08], 0.05, 0.004, [0.95, 0.12, 0.1], 0, 4); s.limb([0.19, 0.55, -0.04], [0.33, 0.76, -0.02], 0.035, 0.003, [0.95, 0.7, 0.1], 0, 4); ring(s, 0, 0.9, 0.03, 0.222, 0.012, light, true, 0, 16); }
      else if (shape === 'COWBOY HAT') { star(0, 0.57, -0.215, 0.055, [0.85, 0.88, 0.95]); ring(s, 0, 0.475, 0.03, 0.44, 0.012, light, true, 0, 20); }
      else if (shape === 'CHEF HAT') { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; s.limb([Math.sin(a) * 0.232, 0.5, 0.03 + Math.cos(a) * 0.232], [Math.sin(a) * 0.225, 0.68, 0.03 + Math.cos(a) * 0.225], 0.008, 0.008, dark, 0, 4); } gem(0, 0.55, -0.205, 0.03, [1, 0.25, 0.2]); }
      else if (shape === 'MOHAWK') { for (let i = 0; i < 7; i++) { const z = -0.2 + i * 0.085, h = 0.14 + Math.sin(i / 6 * 3.1416) * 0.2, y = 0.45 + Math.sin(i / 6 * 3.1416) * 0.08; s.limb([0, y + h * 0.66, z + 0.033], [0, y + h * 1.14, z + 0.057], 0.028, 0.002, light, 5, 4); } }
      else if (shape === 'WIZARD HAT') { star(-0.11, 0.66, -0.19, 0.055, GOLD); star(0.14, 0.58, -0.19, 0.038, WHITE); star(0.06, 0.88, -0.09, 0.034, GOLD); gem(0.17, 1.14, 0.12, 0.035, [0.3, 0.95, 1]); }
      else if (shape === 'CROWN') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.31; gem(Math.sin(a) * 0.245, 0.45, 0.03 + Math.cos(a) * 0.245, 0.024, [[0.95, 0.1, 0.15], [0.1, 0.5, 1], [0.15, 0.9, 0.35]][i % 3]); } ring(s, 0, 0.405, 0.03, 0.225, 0.03, WHITE, true, 0, 14); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; s.blob([Math.sin(a) * 0.25, 0.405, 0.03 + Math.cos(a) * 0.25], [0.012, 0.018, 0.012], DARK, 4, 4, 3); } }
      else if (shape === 'HEADPHONES') { for (const x of [-1, 1]) { ring(s, x * 0.37, 0.18, 0.02, 0.11, 0.03, DARK, false, 0, 10); gem(x * 0.485, 0.18, 0.02, 0.026, light); } }
      else if (shape === 'HORNS') { for (const x of [-1, 1]) for (const [px, py, r] of [[0.22, 0.44, 0.098], [0.31, 0.49, 0.084], [0.385, 0.6, 0.064]]) s.blob([x * px, py, 0.02], [r * 0.42, r, r], dark, 0, 7, 4); }
      else if (shape === 'ANTENNAE') { for (const x of [-1, 1]) { gem(x * 0.25, 0.9, -0.1, 0.035, light); ring(s, x * 0.18, 0.64, -0.01, 0.038, 0.012, GOLD, true, 4, 8); } }
      else if (shape === 'BUNNY EARS') { gem(0.2, 0.47, -0.19, 0.04, [1, 0.3, 0.55]); }
      else if (shape === 'CAT EARS') { gem(0, 0.46, -0.215, 0.038, GOLD); }
      else if (shape === 'SANTA HAT') { for (const x of [-1, 0, 1]) s.blob([x * 0.055 + 0.12, 0.49 + (x === 0 ? 0.03 : 0), -0.235], [0.05, 0.028, 0.012], [0.1, 0.55, 0.15], 0, 6, 3); for (const x of [-1, 1]) gem(0.12 + x * 0.02, 0.47, -0.25, 0.022, [0.95, 0.1, 0.1]); }
      else if (shape === 'VIKING HELMET') { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; gem(Math.sin(a) * 0.318, 0.43, 0.04 + Math.cos(a) * 0.318, 0.022, [0.85, 0.88, 0.95]); } for (const x of [-1, 1]) ring(s, x * 0.33, 0.54, 0.04, 0.075, 0.018, GOLD, false, 4, 8); }
      else if (shape === 'SOMBRERO') { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283; s.limb([Math.sin(a) * (i % 2 ? 0.36 : 0.52), 0.485, 0.03 + Math.cos(a) * (i % 2 ? 0.36 : 0.52)], [Math.sin(b) * (i % 2 ? 0.52 : 0.36), 0.485, 0.03 + Math.cos(b) * (i % 2 ? 0.52 : 0.36)], 0.012, 0.012, i % 4 < 2 ? GOLD : [0.95, 0.15, 0.1], 5, 4); } }
      else if (shape === 'FLOWER CROWN') { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.45; s.blob([Math.sin(a) * 0.265, 0.46, 0.03 + Math.cos(a) * 0.265], [0.055, 0.022, 0.04], [0.15, 0.62, 0.12], 0, 5, 3); } }
      else if (shape === 'PIRATE HAT') { s.limb([0.2, 0.6, -0.16], [0.46, 0.92, 0.02], 0.06, 0.004, [0.95, 0.15, 0.12], 0, 4); gem(-0.24, 0.55, -0.235, 0.028, GOLD); gem(0.24, 0.55, -0.235, 0.028, GOLD); }
      else if (shape === 'SPIKES') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; gem(Math.sin(a) * 0.2, 0.43, 0.03 + Math.cos(a) * 0.2, 0.026, light); } }
      else if (shape === 'BUCKET HAT') { s.box([0, 0.6, -0.225], [0.11, 0.075, 0.015], WHITE, 4); star(0, 0.6, -0.238, 0.028, col); }
      else if (shape === 'TRAFFIC CONE') { for (const x of [-1, 1]) for (const z of [-1, 1]) gem(x * 0.21, 0.49, 0.03 + z * 0.21, 0.022, [1, 0.9, 0.3]); }
      else if (shape === 'UNICORN HORN') { for (let i = 0; i < 6; i++) { const a = i * 1.9; gem(Math.sin(a) * (0.11 - i * 0.012), 0.52 + i * 0.09, -0.16 - i * 0.025 + Math.cos(a) * 0.06, 0.018, i % 2 ? [1, 0.5, 0.8] : [0.4, 0.9, 1]); } }
      else if (shape === 'FEZ') { ring(s, 0, 0.5, 0.03, 0.215, 0.014, GOLD, true, 4, 16); star(0, 0.6, -0.17, 0.045, GOLD); }
      else if (shape === 'HALO') { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; gem(Math.sin(a) * 0.25, 0.82, 0.03 + Math.cos(a) * 0.25, 0.028, WHITE); } ring(s, 0, 0.82, 0.03, 0.31, 0.01, light, true, 5, 22); }
      return;
    }
    if (shape === 'CHAIN') { gem(0, 0.37, -0.475, 0.045, tier >= 3 ? [0.35, 0.9, 1] : light); for (let i = 1; i < 14; i += 2) { const k = i / 7 - 1; gem(k * 0.31, 0.5 + k * k * 0.34, -0.465 + k * k * 0.1, 0.016, WHITE); } }
    else if (shape === 'TIE') { for (const y of [0.52, 0.36, 0.27]) s.box([0, y, -0.55], [0.11, 0.022, 0.012], light, 4); gem(0, 0.63, -0.485, 0.02, GOLD); }
    else if (shape === 'BOW TIE') { for (const x of [-1, 1]) for (const [px, py] of [[0.09, 0.645], [0.15, 0.6]]) gem(x * px, py, -0.51, 0.016, WHITE); }
    else if (shape === 'SCARF') { for (let i = 0; i < 4; i++) s.limb([0.1 + i * 0.033, 0.26, -0.45], [0.095 + i * 0.038, 0.18, -0.44], 0.014, 0.008, i % 2 ? WHITE : col, 0, 4); }
    else if (shape === 'MEDAL') { star(0, 0.37, -0.525, 0.075, WHITE); ring(s, 0, 0.37, -0.5, 0.125, 0.014, light, false, 4, 14); }
    else if (shape === 'FLOWER LEI') { for (let i = 0; i <= 14; i += 2) { const k = i / 7 - 1; gem(k * 0.33, 0.48 + k * k * 0.34, -0.5 + k * k * 0.12, 0.024, [1, 0.85, 0.15]); } }
    else if (shape === 'BANDANA') { for (const [x, y] of [[-0.12, 0.65], [0.12, 0.65], [0, 0.62], [-0.04, 0.45], [0.05, 0.53]]) gem(x, y, -0.56 + (0.6 - y) * 0.2, 0.016, WHITE); }
    else if (shape === 'BELL') { s.box([0, 0.44, -0.565], [0.11, 0.014, 0.012], DARK, 4); gem(-0.04, 0.54, -0.56, 0.022, WHITE); }
    else if (shape === 'CAPE') { for (const x of [-1, 1]) gem(x * 0.19, 0.72, -0.38, 0.045, tier >= 4 ? [0.3, 0.9, 1] : [0.95, 0.12, 0.2]); for (let i = 0; i < 5; i++) s.box([0, -0.02, 0.66], [0.04, 0.04, 0.02], GOLD, 5); for (let i = -2; i <= 2; i++) star(i * 0.2, 0.0 + Math.abs(i) * 0.03, 0.665, 0.05, GOLD); s.box([0, -0.16, 0.65], [1.1, 0.045, 0.06], GOLD, 4); }
    else if (shape === 'AMULET') { gem(0, 0.36, -0.52, 0.035, WHITE); }
  }
  /* bought trousers are more than a colour: a belt and buckle, turn-ups, and a stripe on the finer ones */
  const gear = new Map();
  function piece(key, build) { let m = gear.get(key); if (!m) { gear.set(key, m = dressy(build)); m.item = true; } return m; }
  function pantsExtras(parts, n) {
    if (!n) return;
    const it = Cosmetics.item(1, n), col = PANTSES[n] || GPANT, tier = it ? it.tier : 0, GOLD = [1, 0.78, 0.1], metal = tier >= 3 ? GOLD : [0.8, 0.83, 0.9], belt = col.map(v => v * 0.35), edge = bright(col, 0.35), stripe = tier >= 3 ? GOLD : tier >= 1 ? [0.96, 0.96, 0.92] : null;
    const hips = parts.find(q => q[0] === MONKEY.hips);
    if (hips) draw_(piece('belt' + n, s => { ring(s, 0, 0.15, -0.02, 0.29, 0.036, belt, true, 0, 18); s.box([0, 0.14, -0.315], [0.13, 0.095, 0.035], metal, 4); s.box([0, 0.14, -0.337], [0.055, 0.04, 0.012], belt, 4); if (tier >= 2) for (let i = 1; i < 6; i++) { const a = i / 6 * 6.283; s.blob([Math.sin(a) * 0.32, 0.15, -0.02 - Math.cos(a) * 0.32], [0.026, 0.026, 0.026], metal, 4, 6, 4); } }), hips[1]);
    let side = 0;
    for (const [m, at] of parts) {
      if (m === MONKEY.thigh) { const out = side++ % 2 ? 1 : -1; draw_(piece('thigh' + n + ':' + out, s => { s.box([0, -0.1, -0.15], [0.09, 0.1, 0.02], edge); s.box([0, -0.055, -0.162], [0.1, 0.018, 0.012], belt); if (stripe) s.limb([out * 0.165, 0.02, 0], [out * 0.128, -0.23, 0], 0.03, 0.028, stripe, tier >= 3 ? 4 : 0, 5); }), at); }
      if (m === MONKEY.shin) draw_(piece('cuff' + n, s => { ring(s, 0, -0.17, 0, 0.11, 0.032, edge, true, 0, 12); if (tier >= 4) ring(s, 0, -0.11, 0, 0.128, 0.014, GOLD, true, 5, 12); }), at);
    }
  }
  /* rare furs are marked: stripes down the back, then spots, then glowing crystals along the spine */
  function furExtras(parts, n, chimp) {
    if (n < Cosmetics.BASE[0]) return;
    const it = Cosmetics.item(0, n), tier = it ? it.tier : 0; if (tier < 1) return;
    const skin = (chimp ? CHIMP_FURS : FURS)[n][1], chest = parts.find(q => q[0] === MONKEY.chest), head = parts.find(q => q[0] === MONKEY.angry || q[0] === MONKEY.head || q[0] === MONKEY.bare);
    const back = (x, y, lift) => { const u = x / 0.52, v = (y - 0.5) / 0.4; return [x, y, 0.02 + 0.36 * Math.sqrt(Math.max(0, 1 - u * u - v * v)) + lift]; };          /* a spot on his back */
    if (chest) draw_(piece('fur' + n + (chimp ? 'c' : 'g'), s => {
      if (tier >= 1) for (const x of [-1, 1]) for (let i = 0; i < 3; i++) s.limb(back(x * 0.04, 0.7 - i * 0.17, 0.002), back(x * (0.32 - i * 0.04), 0.6 - i * 0.17, 0.002), 0.032, 0.006, skin, 0, 5);
      if (tier >= 2) for (const [x, y] of [[-0.3, 0.72], [0.3, 0.72], [-0.38, 0.52], [0.38, 0.52], [-0.18, 0.8], [0.18, 0.8]]) s.blob(back(x, y, 0.004), [0.046, 0.046, 0.022], skin, 0, 7, 4);
      if (tier >= 3) for (let i = 0; i < 4; i++) { const at = back(0, 0.78 - i * 0.16, 0); s.limb(at, [0, at[1] + 0.07, at[2] + 0.17 - i * 0.015], 0.062, 0.003, tier >= 4 ? skin : bright(skin, 0.4), tier >= 4 ? 5 : 4, 5); }
      if (tier >= 4) for (const x of [-1, 1]) s.limb([x * 0.4, 0.74, 0.03], [x * 0.55, 0.98, 0.1], 0.08, 0.003, skin, 5, 5);
    }), chest[1]);
    if (head && tier >= 2) draw_(piece('tuft' + n + (chimp ? 'c' : 'g'), s => { for (let i = 0; i < 4; i++) s.limb([0, 0.4 - i * 0.025, 0.08 + i * 0.075], [0, 0.55 - i * 0.04, 0.16 + i * 0.09], 0.05 - i * 0.006, 0.003, skin, tier >= 4 ? 5 : 0, 5); }), head[1]);
  }
  /* a hat, glasses or something for the neck: the first few are built at the start, the shop's when first put on */
  const shapes = new Map();
  function worn(slot, n) {
    const it = Cosmetics.item(slot, n); if (!it) return wardrobe[['', '', 'face', 'hat', 'neck'][slot]][n] || wardrobe.stolen;
    const key = slot + ':' + n; let m = shapes.get(key); if (!m) shapes.set(key, m = dressy(s => { (slot === 2 ? faceShape : slot === 3 ? hatShape : neckShape)(s, it.shape, it.rgb); trim(s, slot, it.shape, it.rgb, it.tier); })); if (slot !== 0) m.item = true; return m;
  }
  const dim = (c, k) => c.map(v => Math.min(1, v * k));
  const ring = (s, x, y, z, r, thick, col, flat, k, n) => { n = n || 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, at = q => (flat ? [x + Math.sin(q) * r, y, z + Math.cos(q) * r] : [x + Math.sin(q) * r, y + Math.cos(q) * r, z]); s.limb(at(a), at(b), thick, thick, col, k || 0, 5); } };
  function faceShape(s, shape, col) {
    const DARK = [0.03, 0.03, 0.04], WHITE = [0.95, 0.93, 0.85], GLASS = [0.08, 0.1, 0.16];
    const arms = () => { for (const x of [-1, 1]) s.box([x * 0.27, 0.23, -0.17], [0.035, 0.035, 0.32], col, 4); };
    if (shape === 'SHADES') { for (const x of [-1, 1]) { s.box([x * 0.13, 0.205, -0.325], [0.21, 0.12, 0.05], col, 4); s.box([x * 0.13, 0.2, -0.355], [0.17, 0.08, 0.012], GLASS, 4); } s.box([0, 0.25, -0.33], [0.08, 0.03, 0.04], col, 4); arms(); }
    else if (shape === 'ROUND GLASSES') { for (const x of [-1, 1]) { ring(s, x * 0.125, 0.205, -0.345, 0.085, 0.018, col, false, 4); s.box([x * 0.125, 0.205, -0.335], [0.11, 0.11, 0.012], [0.55, 0.75, 0.85], 4); } s.box([0, 0.23, -0.34], [0.08, 0.025, 0.02], col, 4); arms(); }
    else if (shape === 'NERD GLASSES') { for (const x of [-1, 1]) { for (const y of [0.27, 0.14]) s.box([x * 0.13, y, -0.335], [0.22, 0.035, 0.05], col, 4); for (const e of [-0.095, 0.095]) s.box([x * 0.13 + e, 0.205, -0.335], [0.035, 0.14, 0.05], col, 4); s.box([x * 0.13, 0.205, -0.33], [0.16, 0.1, 0.012], [0.7, 0.85, 0.9], 4); } s.box([0, 0.225, -0.345], [0.075, 0.06, 0.03], WHITE, 4); arms(); }
    else if (shape === 'EYE PATCH') { s.blob([0.13, 0.205, -0.33], [0.1, 0.085, 0.04], col, 4, 8, 5); ring(s, 0, 0.245, -0.03, 0.35, 0.016, col, true, 4, 14); }
    else if (shape === 'VISOR') { s.box([0, 0.205, -0.325], [0.46, 0.12, 0.07], DARK, 4); s.box([0, 0.21, -0.368], [0.41, 0.06, 0.012], col, 5); arms(); }
    else if (shape === 'GOGGLES') { for (const x of [-1, 1]) { s.blob([x * 0.135, 0.22, -0.33], [0.105, 0.09, 0.07], col, 4, 9, 5); s.blob([x * 0.135, 0.22, -0.385], [0.065, 0.055, 0.025], [0.55, 0.85, 0.95], 5, 8, 4); } ring(s, 0, 0.23, -0.02, 0.355, 0.024, dim(col, 0.5), true, 0, 14); }
    else if (shape === 'MONOCLE') { ring(s, 0.13, 0.205, -0.36, 0.095, 0.02, col, false, 4, 12); for (let i = 1; i < 7; i++) s.box([0.22 + i * 0.012, 0.2 - i * 0.04, -0.33 + i * 0.012], [0.022, 0.022, 0.022], col, 5); }
    else if (shape === 'NINJA MASK') { s.blob([0, 0.085, -0.19], [0.25, 0.13, 0.155], col, 0, 9, 5); ring(s, 0, 0.11, 0.0, 0.33, 0.03, col, true, 0, 14); ring(s, 0, 0.33, 0.02, 0.305, 0.028, dim(col, 0.7), true, 0, 14); }
    else if (shape === 'HEART SHADES') { for (const x of [-1, 1]) { for (const e of [-1, 1]) s.blob([x * 0.135 + e * 0.04, 0.235, -0.345], [0.06, 0.06, 0.025], col, 4, 8, 5); s.limb([x * 0.135, 0.23, -0.345], [x * 0.135, 0.11, -0.345], 0.085, 0.004, col, 4, 4); } s.box([0, 0.25, -0.34], [0.08, 0.025, 0.02], col, 4); arms(); }
    else if (shape === 'SHUTTER SHADES') { for (const x of [-1, 1]) for (let i = 0; i < 4; i++) s.box([x * 0.14, 0.15 + i * 0.043, -0.345], [0.22, 0.02, 0.04], col, 4); s.box([0, 0.28, -0.34], [0.52, 0.035, 0.045], col, 4); arms(); }
    else if (shape === '3D GLASSES') { s.box([0, 0.205, -0.32], [0.5, 0.15, 0.035], WHITE, 4); s.box([-0.125, 0.205, -0.345], [0.18, 0.095, 0.015], [0.95, 0.06, 0.05], 5); s.box([0.125, 0.205, -0.345], [0.18, 0.095, 0.015], [0.05, 0.55, 1], 5); s.box([0, 0.285, -0.335], [0.5, 0.025, 0.03], col, 4); arms(); }
    else if (shape === 'CLOWN NOSE') { s.blob([0, 0.12, -0.4], [0.105, 0.095, 0.095], col, 4, 10, 7); s.blob([-0.03, 0.15, -0.485], [0.028, 0.022, 0.015], WHITE, 5, 6, 4); }
    else if (shape === 'MOUSTACHE') { for (const x of [-1, 1]) { s.limb([0, 0.075, -0.385], [x * 0.16, 0.05, -0.36], 0.062, 0.035, col, 4, 7); s.limb([x * 0.16, 0.05, -0.36], [x * 0.25, 0.13, -0.33], 0.035, 0.008, col, 4, 6); } }
    else if (shape === 'LASER EYE') { s.box([0.13, 0.21, -0.335], [0.2, 0.13, 0.06], DARK, 4); s.blob([0.13, 0.21, -0.375], [0.06, 0.05, 0.03], col, 5, 8, 6); ring(s, 0, 0.25, -0.03, 0.355, 0.02, DARK, true, 0, 14); s.limb([0.13, 0.21, -0.38], [0.13, 0.19, -0.95], 0.018, 0.004, col, 5, 5); }
    else { for (const x of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; s.limb([x * 0.14, 0.205, -0.355], [x * 0.14 + Math.sin(a) * 0.125, 0.205 + Math.cos(a) * 0.125, -0.355], 0.055, 0.008, col, 4, 4); } s.blob([x * 0.14, 0.205, -0.36], [0.045, 0.045, 0.02], GLASS, 4, 7, 4); } arms(); }
  }
  function hatShape(s, shape, col) {
    const DARK = [0.03, 0.03, 0.04], WHITE = [0.95, 0.93, 0.85], GOLD = [1, 0.76, 0.08], dark = dim(col, 0.55);
    if (shape === 'CAP' || shape === 'PROPELLER CAP') {
      s.blob([0, 0.42, 0.05], [0.27, 0.17, 0.27], col, 0, 10, 5); s.box([0, 0.44, -0.3], [0.32, 0.045, 0.22], dark); s.blob([0, 0.59, 0.05], [0.04, 0.03, 0.04], WHITE, 0, 6, 4);
      if (shape === 'PROPELLER CAP') { s.limb([0, 0.58, 0.05], [0, 0.72, 0.05], 0.018, 0.018, DARK, 0, 5); s.box([0.14, 0.72, 0.05], [0.24, 0.018, 0.08], GOLD); s.box([-0.14, 0.72, 0.05], [0.24, 0.018, 0.08], [0.1, 0.75, 1]); }
    } else if (shape === 'BEANIE') { s.blob([0, 0.45, 0.04], [0.29, 0.22, 0.29], col, 0, 11, 6); ring(s, 0, 0.42, 0.04, 0.275, 0.045, dark, true, 0, 14); s.blob([0, 0.7, 0.04], [0.085, 0.085, 0.085], WHITE, 0, 7, 5); }
    else if (shape === 'PARTY HAT') { s.limb([0, 0.44, 0.03], [0, 0.95, 0.03], 0.19, 0.006, col, 0, 10); ring(s, 0, 0.6, 0.03, 0.135, 0.02, WHITE, true); s.blob([0, 0.96, 0.03], [0.065, 0.065, 0.065], GOLD, 5, 7, 5); }
    else if (shape === 'HEADPHONES') { const P = [[-0.37, 0.22], [-0.33, 0.43], [-0.19, 0.54], [0, 0.57], [0.19, 0.54], [0.33, 0.43], [0.37, 0.22]]; for (let i = 0; i < 6; i++) s.limb([P[i][0], P[i][1], 0.02], [P[i + 1][0], P[i + 1][1], 0.02], 0.042, 0.042, DARK, 0, 6); for (const x of [-1, 1]) { s.blob([x * 0.37, 0.18, 0.02], [0.095, 0.15, 0.13], col, 0, 9, 6); s.blob([x * 0.45, 0.18, 0.02], [0.03, 0.06, 0.055], WHITE, 5, 7, 4); } }
    else if (shape === 'TOP HAT') { s.limb([0, 0.45, 0.03], [0, 0.49, 0.03], 0.34, 0.34, col, 0, 14); s.limb([0, 0.49, 0.03], [0, 0.9, 0.03], 0.2, 0.22, col, 0, 12); ring(s, 0, 0.55, 0.03, 0.205, 0.03, GOLD, true, 4, 12); s.blob([0, 0.9, 0.03], [0.21, 0.015, 0.21], dark, 0, 12, 3); }
    else if (shape === 'COWBOY HAT') { s.limb([0, 0.45, 0.03], [0, 0.48, 0.03], 0.44, 0.44, col, 0, 16); for (const x of [-1, 1]) s.box([x * 0.42, 0.52, 0.03], [0.09, 0.05, 0.42], col); s.limb([0, 0.48, 0.03], [0, 0.72, 0.03], 0.23, 0.18, col, 0, 10); s.blob([0, 0.72, 0.03], [0.18, 0.05, 0.18], dark, 0, 10, 4); ring(s, 0, 0.52, 0.03, 0.23, 0.028, DARK, true, 0, 12); }
    else if (shape === 'CHEF HAT') { s.limb([0, 0.44, 0.03], [0, 0.68, 0.03], 0.23, 0.22, col, 0, 12); for (let i = 0; i < 5; i++) { const a = i * 1.257; s.blob([Math.sin(a) * 0.14, 0.76, 0.03 + Math.cos(a) * 0.14], [0.14, 0.12, 0.14], col, 0, 8, 5); } s.blob([0, 0.82, 0.03], [0.16, 0.12, 0.16], col, 0, 8, 5); ring(s, 0, 0.47, 0.03, 0.232, 0.022, WHITE, true, 0, 12); }
    else if (shape === 'MOHAWK') { for (let i = 0; i < 7; i++) { const z = -0.2 + i * 0.085, h = 0.14 + Math.sin(i / 6 * 3.1416) * 0.2, y = 0.45 + Math.sin(i / 6 * 3.1416) * 0.08; s.limb([0, y, z], [0, y + h, z + 0.05], 0.06, 0.006, col, 0, 5); } }
    else if (shape === 'BUNNY EARS') { for (const x of [-1, 1]) { s.blob([x * 0.14, 0.76, 0.05], [0.075, 0.27, 0.05], col, 0, 9, 7); s.blob([x * 0.14, 0.76, 0.0], [0.038, 0.2, 0.02], [1, 0.5, 0.65], 0, 7, 6); } ring(s, 0, 0.44, 0.04, 0.24, 0.022, dark, true, 0, 12); }
    else if (shape === 'HORNS') { for (const x of [-1, 1]) { s.limb([x * 0.15, 0.4, 0.02], [x * 0.36, 0.52, 0.02], 0.095, 0.07, col, 0, 7); s.limb([x * 0.36, 0.52, 0.02], [x * 0.41, 0.72, -0.02], 0.07, 0.04, col, 0, 7); s.limb([x * 0.41, 0.72, -0.02], [x * 0.35, 0.86, -0.08], 0.04, 0.008, WHITE, 0, 6); } }
    else if (shape === 'ANTENNAE') { for (const x of [-1, 1]) { s.limb([x * 0.12, 0.44, 0.02], [x * 0.24, 0.84, -0.04], 0.022, 0.016, DARK, 0, 5); s.blob([x * 0.25, 0.88, -0.045], [0.08, 0.08, 0.08], col, 5, 8, 6); } }
    else if (shape === 'WIZARD HAT') { s.limb([0, 0.45, 0.03], [0, 0.48, 0.03], 0.4, 0.4, dark, 0, 14); s.limb([0, 0.48, 0.03], [0.04, 0.88, 0.05], 0.25, 0.11, col, 0, 10); s.limb([0.04, 0.88, 0.05], [0.17, 1.12, 0.12], 0.11, 0.006, col, 0, 8); for (const [x, y, z] of [[-0.12, 0.6, -0.18], [0.13, 0.72, -0.11], [-0.02, 0.86, -0.1]]) s.box([x, y, z], [0.055, 0.055, 0.03], GOLD, 5); ring(s, 0, 0.51, 0.03, 0.25, 0.022, GOLD, true, 4, 12); }
    else if (shape === 'CROWN') { const R = 0.2; ring(s, 0, 0.45, 0.03, R, 0.05, col, true, 0, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, x = Math.sin(a) * R, z = 0.03 + Math.cos(a) * R; s.limb([x, 0.45, z], [x, 0.66, z], 0.055, 0.008, col, 0, 6); s.blob([x, 0.67, z], [0.035, 0.035, 0.035], WHITE, 5, 6, 4); } s.box([0, 0.46, 0.03 - R - 0.045], [0.07, 0.065, 0.025], [0.95, 0.08, 0.12], 5); }
    else if (shape === 'SANTA HAT') { ring(s, 0, 0.45, 0.03, 0.25, 0.07, WHITE, true, 0, 14); s.limb([0, 0.46, 0.03], [0.05, 0.78, 0.08], 0.25, 0.12, col, 0, 10); s.limb([0.05, 0.78, 0.08], [0.28, 0.82, 0.14], 0.12, 0.03, col, 0, 8); s.blob([0.31, 0.79, 0.15], [0.085, 0.085, 0.085], WHITE, 0, 8, 6); }
    else if (shape === 'VIKING HELMET') { s.blob([0, 0.43, 0.04], [0.29, 0.21, 0.29], col, 0, 12, 6); ring(s, 0, 0.43, 0.04, 0.29, 0.035, GOLD, true, 4, 14); s.box([0, 0.55, -0.24], [0.05, 0.2, 0.04], GOLD, 4); for (const x of [-1, 1]) { s.limb([x * 0.27, 0.5, 0.04], [x * 0.46, 0.62, 0.04], 0.08, 0.055, WHITE, 0, 7); s.limb([x * 0.46, 0.62, 0.04], [x * 0.47, 0.84, 0], 0.055, 0.006, WHITE, 0, 6); } }
    else if (shape === 'SOMBRERO') { s.blob([0, 0.46, 0.03], [0.6, 0.035, 0.6], col, 0, 16, 4); ring(s, 0, 0.5, 0.03, 0.6, 0.03, dark, true, 0, 18); s.limb([0, 0.47, 0.03], [0, 0.8, 0.03], 0.24, 0.1, col, 0, 12); ring(s, 0, 0.53, 0.03, 0.235, 0.028, GOLD, true, 4, 12); for (let i = 0; i < 6; i++) { const a = i * 1.047; s.blob([Math.sin(a) * 0.45, 0.48, 0.03 + Math.cos(a) * 0.45], [0.035, 0.035, 0.035], WHITE, 5, 6, 4); } }
    else if (shape === 'FLOWER CROWN') { ring(s, 0, 0.45, 0.03, 0.24, 0.028, [0.1, 0.45, 0.08], true, 0, 14); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, x = Math.sin(a) * 0.245, z = 0.03 + Math.cos(a) * 0.245; for (let k = 0; k < 5; k++) { const b = k * 1.257; s.blob([x + Math.sin(b) * 0.04, 0.48 + Math.cos(b) * 0.04, z], [0.033, 0.033, 0.033], i % 2 ? col : WHITE, 0, 6, 4); } s.blob([x, 0.48, z], [0.028, 0.028, 0.045], GOLD, 5, 6, 4); } }
    else if (shape === 'PIRATE HAT') { s.blob([0, 0.47, 0.04], [0.26, 0.19, 0.24], col, 0, 11, 6); s.box([0, 0.55, -0.2], [0.62, 0.22, 0.05], col); s.box([0, 0.55, 0.28], [0.56, 0.18, 0.05], col); s.blob([0, 0.57, -0.235], [0.065, 0.06, 0.012], WHITE, 4, 8, 5); for (const x of [-1, 1]) s.limb([x * 0.1, 0.5, -0.235], [-x * 0.1, 0.57, -0.235], 0.016, 0.016, WHITE, 4, 4); ring(s, 0, 0.45, 0.04, 0.25, 0.022, GOLD, true, 4, 12); }
    else if (shape === 'TRAFFIC CONE') { s.box([0, 0.46, 0.03], [0.5, 0.05, 0.5], col); s.limb([0, 0.47, 0.03], [0, 1.0, 0.03], 0.2, 0.035, col, 0, 10); ring(s, 0, 0.62, 0.03, 0.15, 0.028, WHITE, true, 4, 12); ring(s, 0, 0.8, 0.03, 0.09, 0.024, WHITE, true, 4, 10); }
    else if (shape === 'SPIKES') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = Math.sin(a) * 0.19, z = 0.03 + Math.cos(a) * 0.19; s.limb([x, 0.42, z], [x * 2, 0.68 + (i % 2) * 0.08, 0.03 + Math.cos(a) * 0.36], 0.075, 0.004, col, 0, 5); } s.limb([0, 0.45, 0.03], [0, 0.85, 0.03], 0.085, 0.004, col, 0, 5); }
    else if (shape === 'BUCKET HAT') { s.limb([0, 0.45, 0.03], [0, 0.68, 0.03], 0.26, 0.2, col, 0, 12); s.limb([0, 0.5, 0.03], [0, 0.4, 0.03], 0.27, 0.4, col, 0, 14); ring(s, 0, 0.52, 0.03, 0.258, 0.024, dark, true, 0, 14); }
    else if (shape === 'UNICORN HORN') { for (let i = 0; i < 6; i++) s.limb([0, 0.42 + i * 0.09, -0.12 - i * 0.025], [0, 0.51 + i * 0.09, -0.145 - i * 0.025], 0.085 - i * 0.013, 0.072 - i * 0.012, i % 2 ? WHITE : col, i % 2 ? 5 : 0, 8); for (const x of [-1, 1]) s.limb([x * 0.19, 0.42, 0.03], [x * 0.24, 0.6, 0.03], 0.06, 0.006, col, 0, 5); }
    else if (shape === 'CAT EARS') { for (const x of [-1, 1]) { s.limb([x * 0.17, 0.42, 0.02], [x * 0.24, 0.68, 0.02], 0.12, 0.005, col, 0, 4); s.limb([x * 0.17, 0.45, -0.05], [x * 0.23, 0.62, -0.035], 0.065, 0.004, [1, 0.5, 0.65], 0, 4); } ring(s, 0, 0.43, 0.04, 0.25, 0.02, dark, true, 0, 12); }
    else if (shape === 'FEZ') { s.limb([0, 0.44, 0.03], [0, 0.74, 0.03], 0.22, 0.16, col, 0, 12); s.blob([0, 0.74, 0.03], [0.16, 0.02, 0.16], dark, 0, 12, 3); s.limb([0, 0.76, 0.03], [0.2, 0.7, 0.03], 0.012, 0.012, DARK, 0, 4); s.limb([0.2, 0.7, 0.03], [0.22, 0.54, 0.03], 0.02, 0.045, GOLD, 0, 6); }
    else { ring(s, 0, 0.82, 0.03, 0.25, 0.036, col, true, 5, 18); }          /* halo */
  }
  function neckShape(s, shape, col) {
    const DARK = [0.03, 0.03, 0.04], WHITE = [0.95, 0.93, 0.85], GOLD = [1, 0.76, 0.08], dark = dim(col, 0.6);
    if (shape === 'CHAIN') { for (let i = 0; i <= 14; i++) { const k = i / 7 - 1; s.box([k * 0.31, 0.5 + k * k * 0.34, -0.43 + k * k * 0.1], [0.07, 0.065, 0.06], col, 4); } s.box([0, 0.37, -0.44], [0.17, 0.19, 0.05], col, 4); s.box([0, 0.37, -0.47], [0.05, 0.11, 0.01], WHITE, 5); }
    else if (shape === 'TIE') { s.box([0, 0.63, -0.43], [0.14, 0.1, 0.09], col); s.limb([0, 0.59, -0.445], [0, 0.3, -0.46], 0.05, 0.11, col, 0, 4); s.limb([0, 0.3, -0.46], [0, 0.17, -0.43], 0.11, 0.008, col, 0, 4); s.box([0, 0.44, -0.545], [0.1, 0.035, 0.015], GOLD, 4); for (const x of [-1, 1]) s.box([x * 0.11, 0.66, -0.42], [0.1, 0.07, 0.05], WHITE); }
    else if (shape === 'BOW TIE') { for (const x of [-1, 1]) { s.limb([x * 0.02, 0.62, -0.455], [x * 0.2, 0.62, -0.44], 0.03, 0.095, col, 0, 4); s.limb([x * 0.2, 0.62, -0.44], [x * 0.215, 0.62, -0.438], 0.095, 0.006, dark, 0, 4); } s.box([0, 0.62, -0.47], [0.085, 0.085, 0.06], dark); }
    else if (shape === 'SCARF') { for (let i = 0; i <= 12; i++) { const k = i / 6 - 1; s.blob([k * 0.34, 0.66 + k * k * 0.16, -0.38 + k * k * 0.22], [0.085, 0.09, 0.085], i % 2 ? col : dark, 0, 7, 4); } s.box([0.15, 0.43, -0.45], [0.14, 0.36, 0.05], col); for (const y of [0.34, 0.44, 0.54]) s.box([0.15, y, -0.479], [0.145, 0.03, 0.012], WHITE); }
    else if (shape === 'FLOWER LEI') { for (let i = 0; i <= 14; i++) { const k = i / 7 - 1; s.blob([k * 0.33, 0.48 + k * k * 0.34, -0.45 + k * k * 0.12], [0.062, 0.062, 0.05], i % 3 === 0 ? WHITE : i % 3 === 1 ? col : GOLD, 0, 7, 5); } }
    else if (shape === 'BANDANA') { ring(s, 0, 0.7, -0.02, 0.37, 0.04, col, true, 0, 14); s.limb([0, 0.7, -0.4], [0, 0.34, -0.47], 0.21, 0.008, col, 0, 4); for (const [x, y] of [[-0.07, 0.6], [0.07, 0.6], [0, 0.5]]) s.blob([x, y, -0.555 + (0.6 - y) * 0.2], [0.022, 0.022, 0.012], WHITE, 4, 5, 4); }
    else if (shape === 'BELL') { ring(s, 0, 0.68, -0.02, 0.37, 0.026, DARK, true, 0, 14); s.blob([0, 0.5, -0.47], [0.12, 0.12, 0.1], col, 4, 10, 7); ring(s, 0, 0.45, -0.47, 0.105, 0.022, GOLD, true, 4, 10); s.blob([0, 0.37, -0.47], [0.035, 0.035, 0.035], DARK, 4, 6, 4); }
    else if (shape === 'CAPE') { s.box([0, 0.72, -0.34], [0.34, 0.07, 0.06], GOLD, 4); for (const x of [-1, 1]) s.blob([x * 0.33, 0.73, -0.2], [0.14, 0.09, 0.2], col, 0, 8, 5); for (let i = 0; i < 4; i++) s.box([0, 0.62 - i * 0.26, 0.42 + i * 0.07], [0.7 + i * 0.13, 0.3, 0.05], i % 2 ? dim(col, 0.8) : col); }
    else if (shape === 'AMULET') { for (const x of [-1, 1]) s.limb([x * 0.24, 0.74, -0.36], [0, 0.46, -0.46], 0.02, 0.02, DARK, 4, 4); s.limb([0, 0.46, -0.47], [0, 0.36, -0.49], 0.004, 0.11, col, 5, 4); s.limb([0, 0.36, -0.49], [0, 0.23, -0.47], 0.11, 0.004, col, 5, 4); ring(s, 0, 0.36, -0.49, 0.115, 0.018, GOLD, false, 4, 8); }
    else { for (const x of [-1, 1]) s.limb([x * 0.2, 0.74, -0.37], [x * 0.02, 0.47, -0.46], 0.032, 0.032, col, 0, 4); s.limb([0, 0.37, -0.45], [0, 0.37, -0.49], 0.12, 0.12, GOLD, 4, 12); s.box([0, 0.37, -0.498], [0.05, 0.05, 0.012], DARK, 4); }          /* medal */
  }
  /* pets: little friends that trot or flutter after whoever has one */
  const petShapes = new Map(), pets = new Map(), FLIES = ['PARROT', 'BEE', 'BAT', 'GHOST PAL', 'BABY DRAGON'];
  function petShape(s, name) {
    const K = [0.03, 0.03, 0.04], W = [0.95, 0.94, 0.9], R = [0.85, 0.07, 0.04], O = [1, 0.45, 0.02], Y = [1, 0.8, 0.05], G = [0.12, 0.55, 0.1], B = [0.05, 0.25, 0.8], P = [1, 0.45, 0.55], GOLD = [1, 0.7, 0.03];
    const eyes = (y, z, x, r) => { for (const k of [-1, 1]) { s.blob([k * x, y, z], [r, r, r * 0.6], W, 4, 7, 5); s.blob([k * x, y, z - r * 0.55], [r * 0.5, r * 0.55, r * 0.4], K, 4, 6, 4); } };
    const legs = (col, x, z, h) => { for (const a of [-1, 1]) for (const b of [-1, 1]) s.limb([a * x, h, b * z], [a * x * 1.15, 0, b * z * 1.1], 0.05, 0.045, col, 0, 6); };
    if (name === 'CRAB') { s.blob([0, 0.22, 0], [0.32, 0.16, 0.24], R, 0, 10, 6); eyes(0.42, -0.16, 0.11, 0.055); for (const k of [-1, 1]) { s.limb([k * 0.11, 0.3, -0.14], [k * 0.11, 0.4, -0.16], 0.022, 0.022, R, 0, 5); s.limb([k * 0.24, 0.22, -0.08], [k * 0.44, 0.28, -0.22], 0.05, 0.04, R, 0, 6); s.blob([k * 0.48, 0.32, -0.27], [0.11, 0.09, 0.09], R, 0, 7, 5); for (let i = 0; i < 3; i++) s.limb([k * 0.2, 0.16, i * 0.09 - 0.04], [k * 0.46, 0, i * 0.13 - 0.05], 0.028, 0.02, R, 0, 5); } }
    else if (name === 'DUCK') { s.blob([0, 0.28, 0.06], [0.22, 0.2, 0.3], Y, 0, 10, 7); s.blob([0, 0.55, -0.14], [0.16, 0.16, 0.16], Y, 0, 9, 7); s.box([0, 0.52, -0.33], [0.14, 0.05, 0.14], O); eyes(0.6, -0.27, 0.07, 0.035); s.limb([0, 0.34, 0.3], [0, 0.46, 0.4], 0.08, 0.01, Y, 0, 6); for (const k of [-1, 1]) { s.box([k * 0.09, 0.02, -0.02], [0.1, 0.03, 0.16], O); s.limb([k * 0.09, 0.14, 0.02], [k * 0.09, 0.02, 0], 0.025, 0.025, O, 0, 5); s.blob([k * 0.21, 0.3, 0.1], [0.05, 0.11, 0.19], Y, 0, 7, 5); } }
    else if (name === 'FROG') { s.blob([0, 0.22, 0.02], [0.27, 0.2, 0.28], G, 0, 10, 7); for (const k of [-1, 1]) { s.blob([k * 0.13, 0.43, -0.1], [0.085, 0.085, 0.085], G, 0, 8, 6); s.blob([k * 0.27, 0.11, 0.14], [0.09, 0.1, 0.17], G, 0, 7, 5); s.box([k * 0.2, 0.02, -0.18], [0.12, 0.04, 0.14], G); } eyes(0.45, -0.17, 0.13, 0.05); s.box([0, 0.2, -0.27], [0.24, 0.025, 0.02], K); s.blob([0, 0.13, -0.16], [0.17, 0.08, 0.13], [0.75, 0.85, 0.35], 0, 8, 5); }
    else if (name === 'SNAIL') { s.blob([0, 0.1, -0.04], [0.11, 0.09, 0.34], [0.8, 0.65, 0.3], 0, 9, 6); s.blob([0, 0.32, 0.1], [0.13, 0.24, 0.24], [0.55, 0.12, 0.6], 0, 10, 8); s.blob([0.1, 0.32, 0.1], [0.05, 0.13, 0.13], P, 0, 8, 6); s.blob([-0.1, 0.32, 0.1], [0.05, 0.13, 0.13], P, 0, 8, 6); for (const k of [-1, 1]) s.limb([k * 0.06, 0.16, -0.3], [k * 0.11, 0.42, -0.38], 0.02, 0.018, [0.8, 0.65, 0.3], 0, 5); eyes(0.45, -0.39, 0.11, 0.04); }
    else if (name === 'PIGLET') { s.blob([0, 0.3, 0.06], [0.23, 0.2, 0.31], P, 0, 10, 7); s.blob([0, 0.42, -0.24], [0.17, 0.16, 0.15], P, 0, 9, 7); s.blob([0, 0.39, -0.39], [0.075, 0.055, 0.04], [0.95, 0.3, 0.42], 0, 8, 5); for (const k of [-1, 1]) { s.limb([k * 0.1, 0.54, -0.22], [k * 0.17, 0.68, -0.22], 0.06, 0.008, P, 0, 5); s.box([k * 0.025, 0.39, -0.43], [0.022, 0.03, 0.012], K); } eyes(0.47, -0.36, 0.08, 0.035); legs(P, 0.13, 0.17, 0.2); s.limb([0, 0.36, 0.36], [0.06, 0.46, 0.42], 0.025, 0.012, P, 0, 5); }
    else if (name === 'TURTLE') { s.blob([0, 0.26, 0.04], [0.3, 0.17, 0.34], [0.05, 0.32, 0.12], 0, 12, 7); s.blob([0, 0.33, 0.04], [0.18, 0.13, 0.21], [0.35, 0.6, 0.1], 0, 9, 6); s.blob([0, 0.26, -0.37], [0.12, 0.11, 0.13], [0.45, 0.7, 0.25], 0, 9, 6); eyes(0.31, -0.47, 0.055, 0.032); legs([0.45, 0.7, 0.25], 0.2, 0.19, 0.17); }
    else if (name === 'PARROT') { s.blob([0, 0, 0], [0.15, 0.2, 0.16], R, 0, 9, 7); s.blob([0, 0.24, -0.06], [0.13, 0.13, 0.13], R, 0, 9, 7); s.limb([0, 0.23, -0.17], [0, 0.14, -0.26], 0.06, 0.008, Y, 0, 6); eyes(0.27, -0.16, 0.065, 0.032); for (const k of [-1, 1]) { s.box([k * 0.27, 0.05, 0.03], [0.26, 0.035, 0.18], B); s.box([k * 0.44, 0.04, 0.06], [0.12, 0.03, 0.14], Y); } s.limb([0, -0.12, 0.1], [0, -0.38, 0.3], 0.06, 0.02, B, 0, 6); }
    else if (name === 'PENGUIN') { s.blob([0, 0.34, 0], [0.2, 0.3, 0.19], K, 0, 10, 8); s.blob([0, 0.31, -0.09], [0.14, 0.23, 0.12], W, 0, 9, 7); s.limb([0, 0.49, -0.17], [0, 0.46, -0.3], 0.05, 0.008, O, 0, 6); eyes(0.55, -0.16, 0.065, 0.035); for (const k of [-1, 1]) { s.limb([k * 0.18, 0.4, 0], [k * 0.3, 0.2, 0.02], 0.055, 0.02, K, 0, 6); s.box([k * 0.09, 0.03, -0.07], [0.12, 0.045, 0.17], O); } }
    else if (name === 'BEE') { s.blob([0, 0, 0.02], [0.17, 0.16, 0.23], Y, 0, 10, 8); for (const z of [0.03, 0.14]) s.blob([0, 0, z], [0.176, 0.166, 0.035], K, 0, 10, 3); s.limb([0, -0.02, 0.23], [0, -0.04, 0.34], 0.04, 0.004, K, 0, 5); eyes(0.05, -0.19, 0.08, 0.05); for (const k of [-1, 1]) { s.blob([k * 0.18, 0.18, 0.02], [0.17, 0.03, 0.11], [0.8, 0.93, 1], 5, 9, 4); s.limb([k * 0.06, 0.12, -0.16], [k * 0.13, 0.28, -0.24], 0.012, 0.012, K, 0, 4); s.blob([k * 0.13, 0.29, -0.245], [0.03, 0.03, 0.03], K, 4, 5, 4); } }
    else if (name === 'BAT') { const V = [0.22, 0.08, 0.32]; s.blob([0, 0, 0], [0.14, 0.17, 0.13], V, 0, 9, 7); for (const k of [-1, 1]) { s.limb([k * 0.08, 0.13, 0], [k * 0.16, 0.34, 0], 0.06, 0.006, V, 0, 4); s.box([k * 0.28, 0.06, 0.02], [0.3, 0.02, 0.17], V); s.box([k * 0.48, 0.01, 0.03], [0.14, 0.02, 0.12], V); s.limb([k * 0.035, -0.04, -0.13], [k * 0.035, -0.1, -0.135], 0.018, 0.002, W, 0, 4); } for (const k of [-1, 1]) s.blob([k * 0.055, 0.05, -0.12], [0.038, 0.038, 0.025], Y, 5, 6, 4); }
    else if (name === 'GHOST PAL') { const C = [0.82, 0.95, 1]; s.blob([0, 0.08, 0], [0.2, 0.23, 0.18], C, 5, 11, 8); for (let i = 0; i < 4; i++) s.blob([(i - 1.5) * 0.1, -0.14, 0], [0.055, 0.11, 0.08], C, 5, 6, 5); for (const k of [-1, 1]) { s.blob([k * 0.075, 0.13, -0.17], [0.036, 0.05, 0.025], K, 4, 6, 5); s.blob([k * 0.23, 0.0, -0.03], [0.07, 0.05, 0.05], C, 5, 6, 4); } s.blob([0, 0.02, -0.18], [0.035, 0.045, 0.02], K, 4, 6, 4); }
    else if (name === 'ROBOT') { const S = [0.45, 0.52, 0.62]; s.box([0, 0.3, 0], [0.36, 0.3, 0.26], S); s.box([0, 0.6, -0.02], [0.3, 0.22, 0.24], S); for (const k of [-1, 1]) { s.box([k * 0.07, 0.62, -0.15], [0.075, 0.06, 0.02], [0.1, 1, 0.9], 5); s.box([k * 0.23, 0.3, 0], [0.07, 0.22, 0.09], S); s.box([k * 0.1, 0.06, 0], [0.11, 0.14, 0.15], K); } s.limb([0, 0.7, 0], [0, 0.86, 0], 0.014, 0.014, K, 0, 4); s.blob([0, 0.88, 0], [0.045, 0.045, 0.045], R, 5, 6, 5); s.box([0, 0.31, -0.14], [0.14, 0.1, 0.02], Y, 5); }
    else if (name === 'BABY DRAGON') { const D = [0.08, 0.5, 0.28]; s.blob([0, 0, 0.03], [0.17, 0.17, 0.24], D, 0, 10, 8); s.blob([0, 0.2, -0.2], [0.14, 0.13, 0.15], D, 0, 9, 7); s.blob([0, 0.16, -0.34], [0.09, 0.065, 0.08], D, 0, 8, 6); eyes(0.26, -0.3, 0.07, 0.036); for (const k of [-1, 1]) { s.limb([k * 0.07, 0.3, -0.16], [k * 0.13, 0.46, -0.08], 0.035, 0.004, Y, 0, 5); s.box([k * 0.3, 0.16, 0.08], [0.3, 0.025, 0.2], O); s.box([k * 0.49, 0.22, 0.1], [0.12, 0.02, 0.14], R); } s.limb([0, -0.02, 0.24], [0, -0.14, 0.5], 0.08, 0.012, D, 0, 6); s.blob([0, -0.07, -0.05], [0.13, 0.11, 0.18], [0.95, 0.85, 0.35], 0, 8, 6); }
    else { s.blob([0, 0.28, 0], [0.18, 0.2, 0.15], GOLD, 4, 9, 7); s.blob([0, 0.56, -0.03], [0.17, 0.16, 0.15], GOLD, 4, 9, 7); s.blob([0, 0.53, -0.15], [0.11, 0.09, 0.06], [1, 0.88, 0.45], 4, 8, 6); eyes(0.61, -0.165, 0.055, 0.03); for (const k of [-1, 1]) { s.blob([k * 0.18, 0.6, 0], [0.065, 0.075, 0.035], GOLD, 4, 7, 5); s.limb([k * 0.15, 0.36, -0.02], [k * 0.26, 0.12, -0.1], 0.05, 0.045, GOLD, 4, 6); s.limb([k * 0.09, 0.18, 0.02], [k * 0.11, 0.02, -0.02], 0.06, 0.055, GOLD, 4, 6); } s.limb([0, 0.2, 0.13], [0, 0.36, 0.4], 0.035, 0.03, GOLD, 4, 5); s.limb([0, 0.36, 0.4], [0, 0.55, 0.34], 0.03, 0.02, GOLD, 4, 5); }
  }
  function drawPet(id, n, pos, face, size, dt, look) {
    const it = Cosmetics.PETS[n]; if (!it || !n) return;
    let m = petShapes.get(n); if (!m) petShapes.set(n, m = dressy(s => petShape(s, it.name)));
    const flies = FLIES.includes(it.name), fx = -Math.sin(face), fz = -Math.cos(face), far = 0.8 + size * 0.5;
    const tx = pos[0] - fx * far + Math.cos(face) * far * 0.8, tz = pos[2] - fz * far - Math.sin(face) * far * 0.8;
    let q = pets.get(id); if (!q || Math.hypot(q.x - tx, q.z - tz) > 10) pets.set(id, q = { x: tx, y: pos[1], z: tz, a: face, hop: 0 });
    const k = 1 - Math.exp(-5 * Math.min(0.1, dt)), dx = (tx - q.x) * k, dz = (tz - q.z) * k, going = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
    q.x += dx; q.z += dz;
    const ground = Arena.floorAt(H.L, q.x, q.z, pos[1] + 1.2).y, want = flies ? pos[1] + 1.35 * size + 0.3 + Math.sin(clock * 4 + q.x) * 0.14 : ground;
    q.y += (want - q.y) * (1 - Math.exp(-(flies ? 7 : 14) * Math.min(0.1, dt)));
    q.hop = !flies && going > 1.2 ? q.hop + dt * 11 : 0;
    const to = going > 1.2 ? Math.atan2(-dx, -dz) : look === undefined ? face : look; q.a += Math.atan2(Math.sin(to - q.a), Math.cos(to - q.a)) * k;
    const sz = 0.9 * size;
    draw_(m, chain(trans(q.x, q.y + (flies ? 0 : Math.abs(Math.sin(q.hop)) * 0.22 * size), q.z), ry(q.a), rz(flies ? Math.sin(clock * 14) * 0.12 : Math.sin(q.hop) * 0.08), scale(sz, sz, sz)));
  }
  /* hide and seek: the things a chimp can be. Real ones and disguised ones are the very same shapes */
  let propShapes = null;
  const propsOf = () => propShapes || (propShapes = [
    part(s => { const W = [0.42, 0.22, 0.07], B = [0.12, 0.12, 0.14]; s.limb([0, 0, 0], [0, 0.6, 0], 0.55, 0.68, W, 0, 10); s.limb([0, 0.6, 0], [0, 1.2, 0], 0.68, 0.55, W, 0, 10); for (const y of [0.22, 0.98]) s.limb([0, y, 0], [0, y + 0.1, 0], 0.66, 0.66, B, 0, 10); s.blob([0, 1.2, 0], [0.52, 0.03, 0.52], [0.32, 0.16, 0.05], 0, 10, 3); }),
    part(s => { const G1 = [0.07, 0.33, 0.06], G2 = [0.16, 0.5, 0.08]; s.blob([0, 0.55, 0], [0.75, 0.62, 0.75], G1, 3, 10, 7, 0.18, Math.random); for (let i = 0; i < 5; i++) { const a = i * 1.257; s.blob([Math.cos(a) * 0.45, 0.45 + (i % 2) * 0.28, Math.sin(a) * 0.45], [0.42, 0.36, 0.42], i % 2 ? G2 : G1, 3, 8, 5, 0.15, Math.random); } }),
    part(s => { const R = [0.33, 0.35, 0.4]; s.blob([0, 0.45, 0], [0.82, 0.62, 0.7], R, 0, 8, 6, 0.25, Math.random); s.blob([0.4, 0.3, 0.3], [0.4, 0.33, 0.38], [0.42, 0.44, 0.48], 0, 7, 5, 0.2, Math.random); }),
    part(s => { const W = [0.55, 0.32, 0.1], D = [0.32, 0.17, 0.05]; s.box([0, 0.55, 0], [1.1, 1.1, 1.1], W, 2); for (const y of [0.08, 1.02]) for (const e of [-1, 1]) { s.box([0, y, e * 0.55], [1.16, 0.14, 0.04], D); s.box([e * 0.55, y, 0], [0.04, 0.14, 1.16], D); } for (const e of [-1, 1]) { s.limb([-0.45, 0.14, e * 0.57], [0.45, 0.96, e * 0.57], 0.05, 0.05, D, 0, 4); s.limb([e * 0.57, 0.14, -0.45], [e * 0.57, 0.96, 0.45], 0.05, 0.05, D, 0, 4); } }),
    part(s => { const G3 = [0.06, 0.36, 0.14]; s.limb([0, 0, 0], [0, 1.5, 0], 0.32, 0.3, G3, 0, 9); s.blob([0, 1.5, 0], [0.3, 0.22, 0.3], G3, 0, 9, 5); for (const e of [-1, 1]) { s.limb([e * 0.25, 0.6 + (e > 0 ? 0.2 : 0), 0], [e * 0.6, 0.65 + (e > 0 ? 0.2 : 0), 0], 0.15, 0.14, G3, 0, 7); s.limb([e * 0.6, 0.65 + (e > 0 ? 0.2 : 0), 0], [e * 0.6, 1.15 + (e > 0 ? 0.2 : 0), 0], 0.14, 0.12, G3, 0, 7); } s.blob([0, 1.72, 0], [0.1, 0.09, 0.1], [1, 0.4, 0.6], 0, 7, 4); }),
    part(s => { s.limb([0, 0, 0], [0, 0.8, 0], 0.26, 0.2, [0.93, 0.88, 0.75], 0, 9); s.blob([0, 0.92, 0], [0.8, 0.42, 0.8], [0.85, 0.06, 0.04], 0, 12, 7); for (const [x, y, z] of [[0.35, 1.22, 0.2], [-0.3, 1.24, -0.25], [0.05, 1.33, -0.05], [-0.45, 1.1, 0.35], [0.42, 1.1, -0.38]]) s.blob([x, y, z], [0.11, 0.06, 0.11], [0.97, 0.96, 0.9], 0, 7, 4); })]);
  const drawProp = (kind, pos, turn) => draw_(propsOf()[kind], chain(trans(pos[0], pos[1], pos[2]), ry(turn || 0)));
  /* what gives off light just now: [x, y, z, reach, r, g, b] */
  function lights() {
    if (!H) return [];
    const out = [], t = performance.now() / 1000, p = H.pile, flicker = 0.92 + Math.sin(t * 7) * 0.05 + Math.sin(t * 13.7) * 0.03;
    if (!Modes.hiding(H)) out.push([p[0], p[1] + 2.2, p[2], 13, 0.55 * flicker, 0.4 * flicker, 0.06]);
    if (!inMenu && !Modes.hiding(H)) out.push([H.home[0], H.home[1] + 2.5, H.home[2], 10, 0.08, 0.45, 0.16]);
    for (const c of H.crates) out.push([c.pos[0], c.pos[1] + 2.2, c.pos[2], 4.5, 0.3, 0.2, 0.1]);
    for (const q of bursts) { const k = Math.max(0, 1 - q.t / 0.9); out.push([q.pos[0], q.pos[1] + 1.5, q.pos[2], 6 + 5 * q.big, q.rgb.rgb[0] * k, q.rgb.rgb[1] * k, q.rgb.rgb[2] * k]); }
    return out;
  }
  function makeWardrobe() {
    const GOLD = [1, 0.76, 0.08], RED = [0.8, 0.07, 0.05], DARK = [0.03, 0.03, 0.04], WHITE = [0.95, 0.93, 0.85];
    const lens = (frame, glass) => dressy(s => { for (const x of [-1, 1]) { s.box([x * 0.13, 0.205, -0.325], [0.21, 0.12, 0.05], frame, 4); s.box([x * 0.13, 0.2, -0.355], [0.17, 0.08, 0.012], glass, 4); s.box([x * 0.27, 0.24, -0.17], [0.04, 0.04, 0.32], frame, 4); } s.box([0, 0.25, -0.33], [0.08, 0.035, 0.035], frame, 4); });
    return {
      pumpkin: dressy(s => { s.blob([0, 0.22, -0.02], [0.46, 0.4, 0.46], [1, 0.46, 0.03], 0, 12, 8); s.limb([0, 0.58, 0], [0.07, 0.76, 0.03], 0.07, 0.04, [0.12, 0.4, 0.1], 0, 6); for (const k of [-1, 1]) s.box([k * 0.16, 0.3, -0.47], [0.12, 0.1, 0.03], [1, 0.95, 0.25], 5); for (let i = -2; i <= 2; i++) s.box([i * 0.08, 0.1 + (i % 2) * 0.04, -0.47], [0.07, 0.07, 0.03], [1, 0.95, 0.25], 5); }),
      season: part(s => Season.hat(s)),
      stolen: dressy(s => { s.limb([0, 0.62, 0.03], [0, 0.72, 0.03], 0.3, 0.29, [0.8, 0.05, 0.05], 0, 9); s.limb([0, 0.7, 0.03], [0, 1.05, 0.03], 0.17, 0.15, [0.08, 0.06, 0.1], 0, 9); s.box([0, 0.78, -0.13], [0.34, 0.08, 0.04], [1, 0.8, 0.1], 5); }),
      face: [null, lens(DARK, [0.08, 0.1, 0.16]), lens(GOLD, [0.35, 0.16, 0.02]), dressy(s => { s.box([0, 0.205, -0.325], [0.44, 0.1, 0.07], DARK, 4); s.box([0, 0.21, -0.366], [0.39, 0.04, 0.012], [0.1, 1, 0.9], 4); for (const x of [-1, 1]) s.box([x * 0.27, 0.22, -0.17], [0.035, 0.04, 0.32], DARK, 4); })],
      hat: [null,
        /* crown: a gold band sat down on the head, five points and jewels */
        dressy(s => { const R = 0.2; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283, at = (q, y) => [Math.sin(q) * R, y, 0.03 + Math.cos(q) * R]; s.limb(at(a, 0.45), at(b, 0.45), 0.05, 0.05, GOLD, 0, 5); if (i % 2 === 0) { s.limb(at(a, 0.45), at(a, 0.63), 0.052, 0.008, GOLD, 0, 5); s.blob(at(a, 0.64), [0.028, 0.028, 0.028], i % 4 ? WHITE : RED, 4, 6, 4); } } s.box([0, 0.45, -0.215], [0.07, 0.065, 0.03], RED, 4); }),
        /* cap: a rounded crown pulled down, the peak out front */
        dressy(s => { s.blob([0, 0.42, 0.05], [0.27, 0.17, 0.27], RED, 0, 10, 5); s.box([0, 0.44, -0.3], [0.32, 0.045, 0.22], [0.55, 0.03, 0.02]); s.blob([0, 0.59, 0.05], [0.04, 0.03, 0.04], WHITE, 0, 6, 4); s.box([0, 0.48, -0.21], [0.11, 0.08, 0.02], WHITE); }),
        /* headphones: the band curves over the skull and hugs it */
        dressy(s => { const P = [[-0.37, 0.22], [-0.33, 0.43], [-0.19, 0.54], [0, 0.57], [0.19, 0.54], [0.33, 0.43], [0.37, 0.22]]; for (let i = 0; i < 6; i++) s.limb([P[i][0], P[i][1], 0.02], [P[i + 1][0], P[i + 1][1], 0.02], 0.042, 0.042, DARK, 0, 6); for (const x of [-1, 1]) { s.blob([x * 0.37, 0.18, 0.02], [0.075, 0.14, 0.13], DARK, 0, 8, 5); s.blob([x * 0.43, 0.18, 0.02], [0.04, 0.095, 0.09], [0.1, 0.75, 1], 4, 8, 4); } }),
        dressy(s => { for (const x of [-1, 1]) { s.limb([x * 0.15, 0.4, 0.02], [x * 0.36, 0.52, 0.02], 0.095, 0.07, WHITE, 0, 7); s.limb([x * 0.36, 0.52, 0.02], [x * 0.41, 0.72, -0.02], 0.07, 0.04, WHITE, 0, 7); s.limb([x * 0.41, 0.72, -0.02], [x * 0.35, 0.86, -0.08], 0.04, 0.008, RED, 0, 6); } }),
        dressy(s => { const c = [[0.1, 0.8, 1], [1, 0.85, 0.1], [1, 0.25, 0.6], [0.3, 0.9, 0.3]]; for (let i = 0; i < 4; i++) s.limb([0, 0.39 + i * 0.12, 0.04], [0, 0.51 + i * 0.12, 0.04], 0.21 - i * 0.05, 0.21 - (i + 1) * 0.05, c[i], 0, 9); s.blob([0, 0.89, 0.04], [0.07, 0.07, 0.07], WHITE, 0, 7, 5); })],
      neck: [null,
        dressy(s => { for (let i = 0; i <= 14; i++) { const k = i / 7 - 1; s.box([k * 0.31, 0.5 + k * k * 0.34, -0.43 + k * k * 0.1], [0.07, 0.065, 0.06], GOLD, 4); } s.box([0, 0.37, -0.44], [0.17, 0.19, 0.05], GOLD, 4); s.box([0, 0.37, -0.47], [0.05, 0.11, 0.01], DARK, 4); }),
        /* a smart red tie down the chest */
        dressy(s => { s.box([0, 0.63, -0.43], [0.14, 0.1, 0.09], RED); s.limb([0, 0.59, -0.445], [0, 0.3, -0.46], 0.05, 0.11, RED, 0, 4); s.limb([0, 0.3, -0.46], [0, 0.17, -0.43], 0.11, 0.008, RED, 0, 4); s.box([0, 0.44, -0.545], [0.1, 0.035, 0.015], GOLD, 4); for (const x of [-1, 1]) s.box([x * 0.11, 0.68, -0.39], [0.14, 0.075, 0.08], WHITE); })] };
  }
  /* a little pixel portrait of a gorilla in those clothes, for the draw and the locker */
  const css = c => 'rgb(' + c.map(v => Math.round(Math.pow(Math.min(1, v), 0.75) * 255)).join() + ')';
  const faces = new Map();
  function face(look, chimp) {
    const l = cleanLook(look), key = l.join() + (chimp ? 'c' : ''); if (faces.has(key)) return faces.get(key);
    const c = document.createElement('canvas'); c.width = 20; c.height = 20; const g = c.getContext('2d'), box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const furs = chimp ? CHIMP_FURS : FURS, fur = css(furs[l[0]][0]), skin = css(furs[l[0]][1]), pant = css(PANTSES[l[1]]), out = '#0b0810';
    box(out, 1, 12, 18, 8); box(out, 4, 3, 12, 11); box(fur, 2, 13, 16, 6); box(pant, 6, 18, 8, 2); box(fur, 5, 4, 10, 10); box(fur, 7, 3, 6, 2);
    box(skin, 6, 7, 8, 3); box(skin, 6, 10, 8, 4); box(out, 7, 11, 1, 1); box(out, 12, 11, 1, 1); box(out, 7, 13, 6, 1); box(skin, 3, 14, 3, 3); box(skin, 14, 14, 3, 3);
    const own2 = Cosmetics.item(2, l[2]), own3 = Cosmetics.item(3, l[3]), own4 = Cosmetics.item(4, l[4]);
    if (l[2] === 0 || (own2 && ['EYE PATCH', 'NINJA MASK', 'MONOCLE'].includes(own2.shape))) { box('#ff3b20', 7, 8, 2, 1); box('#ff3b20', 11, 8, 2, 1); box(out, 6, 7, 3, 1); box(out, 11, 7, 3, 1); }
    else if (l[2] === 3) { box(out, 5, 7, 10, 3); box('#3ff0e0', 6, 8, 8, 1); }
    else if (!own2) { const f = l[2] === 2 ? '#ffd020' : '#101018'; box(f, 5, 7, 10, 1); box(f, 6, 8, 3, 2); box(f, 11, 8, 3, 2); box('#ffffff', 6, 8, 1, 1); box('#ffffff', 11, 8, 1, 1); }
    if (l[3] === 1) { box('#ffd020', 6, 2, 8, 2); box('#ffd020', 6, 0, 2, 2); box('#ffd020', 9, 0, 2, 2); box('#ffd020', 12, 0, 2, 2); box('#e02818', 9, 2, 2, 1); }
    if (l[3] === 2) { box('#e02818', 5, 2, 10, 3); box('#e02818', 7, 1, 6, 1); box('#a81810', 3, 4, 6, 1); }
    if (l[3] === 3) { box('#181820', 5, 2, 10, 1); box('#181820', 4, 3, 1, 4); box('#181820', 15, 3, 1, 4); box('#28c8ff', 3, 6, 2, 4); box('#28c8ff', 15, 6, 2, 4); }
    if (l[3] === 4) for (const [x, y] of [[4, 3], [3, 2], [3, 1], [15, 3], [16, 2], [16, 1]]) box(y === 1 ? '#e02818' : '#f4f0d8', x, y, 1, 1);
    if (l[3] === 5) { box('#ff40a0', 7, 2, 6, 2); box('#ffd020', 8, 1, 4, 1); box('#28c8ff', 9, 0, 2, 1); }
    if (l[4] === 1) { for (const [x, y] of [[5, 14], [6, 15], [7, 16], [12, 16], [13, 15], [14, 14]]) box('#ffd020', x, y, 1, 1); box('#ffd020', 8, 16, 4, 3); }
    if (l[4] === 2) { box('#f4f0d8', 7, 14, 6, 1); box('#e02818', 9, 14, 2, 2); box('#e02818', 8, 16, 4, 3); box('#e02818', 9, 19, 2, 1); }
    if (own2) faceDots(box, own2.shape, css(own2.rgb));
    if (own3) hatDots(box, own3.shape, css(own3.rgb));
    if (own4) neckDots(box, own4.shape, css(own4.rgb));
    const url = c.toDataURL(); faces.set(key, url); return url;
  }
  /* the shop's things on the little portrait, a few squares each */
  function faceDots(box, shape, col) {
    const K = '#0b0810', W = '#ffffff';
    if (shape === 'SHADES') { box(col, 5, 7, 10, 1); box(col, 5, 8, 4, 2); box(col, 11, 8, 4, 2); box(K, 6, 8, 2, 1); box(K, 12, 8, 2, 1); }
    else if (shape === 'ROUND GLASSES' || shape === 'NERD GLASSES') { for (const x of [5, 11]) { box(col, x, 7, 4, 4); box('#bfe8ff', x + 1, 8, 2, 2); } box(col, 9, 8, 2, 1); if (shape === 'NERD GLASSES') box(W, 9, 7, 2, 2); }
    else if (shape === 'EYE PATCH') { box(col, 11, 7, 4, 3); box(col, 4, 6, 12, 1); }
    else if (shape === 'VISOR') { box(K, 4, 7, 12, 3); box(col, 5, 8, 10, 1); }
    else if (shape === 'GOGGLES') { box(col, 4, 7, 12, 1); for (const x of [5, 11]) { box(col, x, 6, 4, 4); box('#bfe8ff', x + 1, 7, 2, 2); } }
    else if (shape === 'MONOCLE') { box(col, 10, 7, 4, 1); box(col, 10, 10, 4, 1); box(col, 10, 8, 1, 2); box(col, 13, 8, 1, 2); box(col, 14, 11, 1, 3); }
    else if (shape === 'NINJA MASK') { box(col, 5, 10, 10, 4); box(col, 5, 4, 10, 2); }
    else if (shape === 'HEART SHADES') { for (const x of [5, 11]) { box(col, x, 7, 1, 2); box(col, x + 3, 7, 1, 2); box(col, x, 8, 4, 2); box(col, x + 1, 10, 2, 1); } box(col, 9, 8, 2, 1); }
    else if (shape === 'SHUTTER SHADES') { for (const y of [6, 8, 10]) box(col, 4, y, 12, 1); box(col, 4, 6, 1, 5); box(col, 15, 6, 1, 5); }
    else if (shape === '3D GLASSES') { box(W, 4, 7, 12, 4); box('#ff3030', 5, 8, 4, 2); box('#2890ff', 11, 8, 4, 2); box(col, 4, 6, 12, 1); }
    else if (shape === 'CLOWN NOSE') { box(col, 8, 9, 4, 4); box(W, 9, 9, 1, 1); }
    else if (shape === 'MOUSTACHE') { box(col, 6, 12, 8, 2); box(col, 4, 11, 2, 2); box(col, 14, 11, 2, 2); }
    else if (shape === 'LASER EYE') { box(K, 10, 6, 5, 5); box(col, 11, 7, 3, 3); box(col, 14, 8, 6, 1); box(K, 4, 6, 12, 1); }
    else for (const x of [7, 13]) { box(col, x - 1, 6, 2, 5); box(col, x - 3, 8, 6, 2); box(K, x - 1, 8, 2, 1); }
  }
  function hatDots(box, shape, col) {
    const K = '#181820', W = '#f4f0e8', Y = '#ffd020';
    if (shape === 'CAP' || shape === 'PROPELLER CAP') { box(col, 5, 2, 10, 3); box(col, 7, 1, 6, 1); box(col, 3, 4, 6, 1); if (shape === 'PROPELLER CAP') { box(K, 10, 0, 1, 1); box(Y, 6, 0, 4, 1); box('#28c8ff', 11, 0, 4, 1); } }
    else if (shape === 'BEANIE') { box(col, 5, 2, 10, 3); box(col, 7, 1, 6, 1); box(K, 5, 4, 10, 1); box(W, 9, 0, 2, 1); }
    else if (shape === 'PARTY HAT') { box(col, 7, 3, 6, 1); box(col, 8, 2, 4, 1); box(col, 9, 1, 2, 1); box(Y, 9, 0, 2, 1); }
    else if (shape === 'HEADPHONES') { box(K, 5, 2, 10, 1); box(K, 4, 3, 1, 4); box(K, 15, 3, 1, 4); box(col, 3, 6, 2, 4); box(col, 15, 6, 2, 4); }
    else if (shape === 'TOP HAT') { box(col, 3, 4, 14, 1); box(col, 6, 0, 8, 4); box(Y, 6, 3, 8, 1); }
    else if (shape === 'COWBOY HAT') { box(col, 2, 4, 16, 1); box(col, 1, 3, 2, 1); box(col, 17, 3, 2, 1); box(col, 6, 1, 8, 3); box(K, 6, 3, 8, 1); }
    else if (shape === 'CHEF HAT') { box(col, 6, 2, 8, 3); box(col, 4, 0, 12, 2); box(W, 6, 4, 8, 1); }
    else if (shape === 'MOHAWK') { box(col, 8, 0, 4, 5); box(col, 9, 5, 2, 1); }
    else if (shape === 'BUNNY EARS') { for (const x of [6, 12]) { box(col, x, 0, 2, 5); box('#ff80a0', x, 1, 1, 3); } }
    else if (shape === 'HORNS') for (const [x, y] of [[4, 3], [3, 2], [3, 1], [15, 3], [16, 2], [16, 1]]) box(y === 1 ? W : col, x, y, 1, 1);
    else if (shape === 'ANTENNAE') { for (const x of [6, 13]) { box(K, x, 1, 1, 3); box(col, x - 1, 0, 3, 2); } }
    else if (shape === 'WIZARD HAT') { box(col, 3, 4, 14, 1); box(col, 6, 3, 8, 1); box(col, 7, 2, 6, 1); box(col, 9, 1, 4, 1); box(col, 11, 0, 3, 1); box(Y, 9, 2, 1, 1); box(Y, 7, 3, 1, 1); }
    else if (shape === 'CROWN') { box(col, 6, 2, 8, 2); for (const x of [6, 9, 12]) box(col, x, 0, 2, 2); box('#e02818', 9, 2, 2, 1); }
    else if (shape === 'SANTA HAT') { box(W, 4, 4, 12, 1); box(col, 5, 2, 10, 2); box(col, 8, 1, 8, 1); box(W, 16, 1, 3, 3); }
    else if (shape === 'VIKING HELMET') { box(col, 5, 2, 10, 3); box(col, 7, 1, 6, 1); box(Y, 5, 4, 10, 1); for (const x of [2, 16]) { box(W, x, 0, 2, 3); } box(W, 4, 3, 1, 2); box(W, 15, 3, 1, 2); }
    else if (shape === 'SOMBRERO') { box(col, 0, 4, 20, 1); box(col, 7, 1, 6, 3); box(col, 9, 0, 2, 1); box(Y, 7, 3, 6, 1); }
    else if (shape === 'FLOWER CROWN') { box('#3a9a30', 5, 4, 10, 1); for (const x of [5, 9, 13]) { box(col, x, 2, 2, 2); box(Y, x, 3, 1, 1); } box(W, 7, 3, 2, 2); box(W, 11, 3, 2, 2); }
    else if (shape === 'PIRATE HAT') { box(col, 3, 3, 14, 2); box(col, 6, 1, 8, 2); box(W, 9, 2, 2, 2); box(Y, 3, 4, 14, 1); }
    else if (shape === 'TRAFFIC CONE') { box(col, 5, 4, 10, 1); box(col, 7, 3, 6, 1); box(W, 8, 2, 4, 1); box(col, 9, 0, 2, 2); }
    else if (shape === 'SPIKES') { for (const x of [4, 7, 9, 12, 15]) box(col, x, x === 9 ? 0 : 2, 2, x === 9 ? 5 : 3); }
    else if (shape === 'BUCKET HAT') { box(col, 5, 1, 10, 3); box(col, 3, 4, 14, 2); box(K, 5, 3, 10, 1); }
    else if (shape === 'UNICORN HORN') { box(col, 8, 3, 4, 2); box(W, 9, 2, 2, 1); box(col, 9, 0, 2, 2); box(col, 5, 2, 1, 2); box(col, 14, 2, 1, 2); }
    else if (shape === 'CAT EARS') { for (const x of [4, 13]) { box(col, x, 2, 3, 3); box(col, x + 1, 0, 1, 2); box('#ff80a0', x + 1, 3, 1, 2); } }
    else if (shape === 'FEZ') { box(col, 7, 0, 6, 5); box(K, 10, 0, 4, 1); box(Y, 13, 1, 1, 3); }
    else { box(col, 6, 0, 8, 1); box(col, 5, 1, 2, 1); box(col, 13, 1, 2, 1); }
  }
  function neckDots(box, shape, col) {
    if (shape === 'CHAIN') { for (const [x, y] of [[5, 14], [6, 15], [7, 16], [12, 16], [13, 15], [14, 14]]) box(col, x, y, 1, 1); box(col, 8, 16, 4, 3); }
    else if (shape === 'TIE') { box('#f4f0d8', 7, 14, 6, 1); box(col, 9, 14, 2, 2); box(col, 8, 16, 4, 3); box(col, 9, 19, 2, 1); }
    else if (shape === 'BOW TIE') { box(col, 6, 14, 3, 3); box(col, 11, 14, 3, 3); box('#0b0810', 9, 15, 2, 1); }
    else if (shape === 'SCARF') { box(col, 4, 13, 12, 3); box(col, 11, 16, 3, 4); box('#f4f0d8', 11, 18, 3, 1); }
    else if (shape === 'FLOWER LEI') { [[5, 14], [6, 16], [8, 17], [11, 17], [13, 16], [14, 14]].forEach(([x, y], i) => box(i % 2 ? col : '#ffd020', x, y, 2, 2)); }
    else if (shape === 'BANDANA') { box(col, 4, 13, 12, 2); box(col, 6, 15, 8, 2); box(col, 8, 17, 4, 2); box('#f4f0d8', 9, 15, 1, 1); box('#f4f0d8', 11, 16, 1, 1); }
    else if (shape === 'BELL') { box('#181820', 5, 14, 10, 1); box(col, 7, 15, 6, 4); box('#ffd020', 6, 18, 8, 1); }
    else if (shape === 'CAPE') { box(col, 0, 12, 4, 8); box(col, 16, 12, 4, 8); box(col, 4, 13, 12, 1); box('#ffd020', 8, 13, 4, 2); }
    else if (shape === 'AMULET') { box('#181820', 7, 14, 1, 2); box('#181820', 12, 14, 1, 2); box(col, 9, 15, 2, 5); box(col, 8, 16, 4, 3); }
    else { box(col, 7, 14, 1, 2); box(col, 12, 14, 1, 2); box(col, 8, 15, 4, 1); box('#ffd020', 8, 16, 4, 4); }
  }
  /* the picture on a shop card: the thing itself, worn by a plain gorilla or chimp */
  const cardPics = new Map();
  /* a picture of a pet, or a little figure caught mid-dance */
  function smallArt(slot, n) {
    const c = document.createElement('canvas'); c.width = 20; c.height = 20; const g = c.getContext('2d'), box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, K = '#0b0810', W = '#ffffff';
    if (slot === 7) {
      if (!n) { box('#6a6488', 6, 9, 8, 2); return c.toDataURL(); }
      const col = ['', '#e8402c', '#ffd020', '#35b03a', '#b45ad0', '#ff8aa0', '#3f9a3a', '#e8402c', '#2a2f45', '#ffd020', '#6a3a9a', '#d8f4ff', '#8c9ab0', '#1fa06a', '#ffc21a'][n];
      box(K, 4, 6, 12, 11); box(col, 5, 7, 10, 9); box(W, 6, 8, 3, 3); box(W, 11, 8, 3, 3); box(K, 7, 9, 1, 1); box(K, 12, 9, 1, 1);
      const nm = Cosmetics.PETS[n].name;
      if (nm === 'CRAB') { box(col, 1, 4, 3, 4); box(col, 16, 4, 3, 4); box(col, 3, 17, 2, 2); box(col, 15, 17, 2, 2); }
      else if (nm === 'DUCK' || nm === 'PENGUIN' || nm === 'PARROT') { box('#ff8a10', 8, 12, 4, 2); if (nm === 'PENGUIN') box(W, 7, 14, 6, 2); if (nm === 'PARROT') { box('#2060e0', 1, 9, 3, 5); box('#2060e0', 16, 9, 3, 5); } box('#ff8a10', 6, 17, 3, 2); box('#ff8a10', 11, 17, 3, 2); }
      else if (nm === 'FROG') { box(col, 5, 4, 4, 3); box(col, 11, 4, 4, 3); box(K, 7, 13, 6, 1); }
      else if (nm === 'SNAIL') { box('#ff8ab0', 10, 3, 8, 8); box(K, 13, 6, 2, 2); box('#e0b860', 2, 16, 16, 2); }
      else if (nm === 'PIGLET') { box(col, 5, 4, 3, 3); box(col, 12, 4, 3, 3); box('#e05070', 8, 12, 4, 3); box(K, 9, 13, 1, 1); box(K, 11, 13, 1, 1); }
      else if (nm === 'TURTLE') { box('#1f6a30', 3, 13, 14, 4); box('#8ad040', 7, 4, 6, 3); }
      else if (nm === 'BEE') { box(K, 5, 12, 10, 2); box('#cfefff', 2, 3, 5, 4); box('#cfefff', 13, 3, 5, 4); box(K, 7, 4, 1, 3); box(K, 12, 4, 1, 3); }
      else if (nm === 'BAT') { box(col, 0, 8, 5, 4); box(col, 15, 8, 5, 4); box(col, 5, 3, 3, 3); box(col, 12, 3, 3, 3); box(W, 8, 13, 1, 2); box(W, 11, 13, 1, 2); }
      else if (nm === 'GHOST PAL') { for (const x of [5, 9, 13]) box(col, x, 16, 2, 3); box(K, 9, 13, 2, 2); }
      else if (nm === 'ROBOT') { box(K, 9, 2, 2, 4); box('#ff4a3a', 8, 1, 4, 2); box('#30ffe0', 6, 8, 3, 3); box('#30ffe0', 11, 8, 3, 3); box('#ffd020', 8, 13, 4, 2); }
      else if (nm === 'BABY DRAGON') { box('#ffd020', 6, 2, 2, 4); box('#ffd020', 12, 2, 2, 4); box('#ff7a10', 0, 7, 5, 5); box('#ff7a10', 15, 7, 5, 5); box('#ffe060', 7, 13, 6, 3); }
      else { box('#fff0a0', 2, 8, 3, 5); box('#fff0a0', 15, 8, 3, 5); box('#fff0a0', 7, 12, 6, 4); box(K, 8, 14, 4, 1); }
      return c.toDataURL();
    }
    const col = '#' + ['ffe14a', 'ff8a3a', '7dff9a', '4fd0ff', 'c77dff', 'ff5a8a'][n % 6].slice(0), d = [[[-6, -5], [6, -5]], [[-6, -2], [6, -2]], [[-4, 7], [4, 7]], [[-3, -1], [6, 2]], [[-6, -7], [6, 2]], [[-7, 2], [7, -2]], [[-6, 2], [-2, 4]], [[-6, -1], [6, -5]], [[-7, -3], [7, 1]], [[-6, 6], [5, -6]], [[-3, 2], [3, 1]], [[-6, -3], [1, 3]], [[7, -2], [7, 0]], [[-2, -5], [-7, -2]], [[2, -3], [6, -5]], [[-7, -6], [7, -6]]][n % 16];
    const line = (x0, y0, x1, y1) => { for (let k = 0; k <= 8; k++) box(col, Math.round(x0 + (x1 - x0) * k / 8), Math.round(y0 + (y1 - y0) * k / 8), 2, 2); };
    box(col, 8, 2, 4, 4); line(9, 7, 9, 12); line(9, 12, 5 + (n % 3), 17); line(9, 12, 13 - (n % 2) * 2, 17); for (const [x, y] of d) line(9, 8, 9 + x, 8 + y);
    return c.toDataURL();
  }
  /* ---------- the pictures on the locker's cards: the real 3D chimp or gorilla wearing the real thing, drawn here
     triangle by triangle onto a small canvas (the game's own screen is never touched) ---------- */
  const BIG_PIC = 112;
  function posed(look, chimp, dance) {
    const keep = shown, keepEyes = eyes, real = window.drawMesh, out = [];
    const p = { pos: [0, 500, 0], vel: [0, 0, 0], face: 0, stride: 0, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null, size: undefined, unclipped: true };
    try {
      shown = newShown(); eyes = 3; shown.moved = 100; if (dance !== undefined) shown.emote = { i: dance, at: 100 - (dance === 4 ? 1.2 : 0.9) };
      const parts = monkeyParts(p, 100, 1 / 60); window.drawMesh = (m, model) => out.push([m, model]);
      if (chimp) wearChimp(parts, look); else wear(parts, look);
      if (look[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare;
      for (const [m, model] of parts) out.push([m, model]);
    } finally { window.drawMesh = real; shown = keep; eyes = keepEyes; }
    return out.filter(([m]) => m !== wardrobe.season && m !== wardrobe.pumpkin);          /* the season's hats are not part of the thing being shown */
  }
  const near3 = (a, r, g, b) => Math.abs(a[0] - r) + Math.abs(a[1] - g) + Math.abs(a[2] - b) < 0.015;
  function photograph(list, colours, focus, turn) {
    const cs = Math.cos(turn), sn = Math.sin(turn), tris = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [m, M2] of list) {
      const v = m.v; if (!v) continue; const inFocus = !focus || focus(m);
      for (let i = 0; i + 30 <= v.length; i += 30) {
        const pts = []; let depth = 0;
        for (let k = 0; k < 3; k++) { const o = i + k * 10, x = v[o], y = v[o + 1], z = v[o + 2];
          const wx = M2 ? M2[0] * x + M2[4] * y + M2[8] * z + M2[12] : x, wy = M2 ? M2[1] * x + M2[5] * y + M2[9] * z + M2[13] - 500 : y, wz = M2 ? M2[2] * x + M2[6] * y + M2[10] * z + M2[14] : z;
          const sx = -(wx * cs + wz * sn), d = -wx * sn + wz * cs, sy = wy - d * 0.16; pts.push(sx, sy); depth += d + wy * 0.05;
          if (inFocus) { x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } }
        let nx = v[i + 3], ny = v[i + 4], nz = v[i + 5];
        if (M2) { const a = M2[0] * nx + M2[4] * ny + M2[8] * nz, b = M2[1] * nx + M2[5] * ny + M2[9] * nz, c = M2[2] * nx + M2[6] * ny + M2[10] * nz, l = Math.hypot(a, b, c) || 1; nx = a / l; ny = b / l; nz = c / l; }
        const vx = -(nx * cs + nz * sn), vz = -nx * sn + nz * cs;
        let c = [v[i + 6], v[i + 7], v[i + 8]]; const kind = v[i + 9];
        if (kind < 0.5 && colours) { const [fur, tan, pant] = colours; if (near3(c, 0.34, 0.17, 0.055)) c = fur; else if (near3(c, 0.24, 0.115, 0.04)) c = fur.map(q => q * 0.7); else if (near3(c, 0.77, 0.52, 0.22)) c = tan; else if (near3(c, 0.55, 0.34, 0.14) || near3(c, 0.7, 0.46, 0.19)) c = tan.map(q => q * 0.75); else if (near3(c, 0.11, 0.12, 0.19)) c = pant; }
        const light = kind === 5 ? 1.15 : 0.62 + 0.62 * Math.max(0, vx * -0.45 + ny * 0.7 + vz * -0.55);
        tris.push({ pts, depth, fill: 'rgb(' + c.map(q => Math.round(Math.pow(Math.min(1, Math.max(0, q * light)), 0.62) * 255)).join() + ')' });
      }
    }
    tris.sort((a, b) => b.depth - a.depth);
    const S = BIG_PIC, art = document.createElement('canvas'); art.width = art.height = S; const g = art.getContext('2d');
    const zoom = (S - 12) / Math.max(x1 - x0, y1 - y0, 0.2), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (const t of tris) { g.beginPath(); for (let k = 0; k < 6; k += 2) { const px = S / 2 + (t.pts[k] - mx) * zoom, py = S / 2 - (t.pts[k + 1] - my) * zoom; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fillStyle = g.strokeStyle = t.fill; g.lineWidth = 0.9; g.fill(); g.stroke(); }
    /* a dark line round the whole of it, like a sticker */
    const shade = document.createElement('canvas'); shade.width = shade.height = S; const s = shade.getContext('2d'); s.drawImage(art, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#0b0810'; s.fillRect(0, 0, S, S);
    const done = document.createElement('canvas'); done.width = done.height = S; const d = done.getContext('2d'); for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [0, 4]]) d.drawImage(shade, ox, oy); d.drawImage(art, 0, 0);
    return done.toDataURL();
  }
  function picture(slot, n, chimp) {
    if (slot === 7) { if (!n) return smallArt(7, 0); const s = new Shape(); s.fine = true; petShape(s, Cosmetics.PETS[n].name); return photograph([[{ v: s.v }, null]], null, null, 0.6); }
    const look = [chimp ? 3 : 0, chimp ? 2 : 0, 1, 0, 0, 0, 0, 0]; if (slot < 5) look[slot] = n; if (slot === 2 && n === 0) look[2] = 0;
    const list = posed(look, slot === 6 ? true : chimp, slot === 6 && n ? n - 1 : undefined);
    const fur = (slot === 6 || chimp ? CHIMP_FURS : FURS)[look[0]], colours = [fur[0], fur[1], look[1] ? PANTSES[look[1]] : chimp ? [0.11, 0.12, 0.19] : GPANT];
    const headish = m => m === MONKEY.head || m === MONKEY.bare || m === MONKEY.angry || m === MONKEY.specs;
    const worn_ = new Set(); for (const [m] of list) if (m.item && (slot !== 2 && slot !== 3 && slot !== 4 || ![...gear.values()].includes(m))) worn_.add(m);
    const focus = slot === 2 || slot === 3 ? m => headish(m) || worn_.has(m) : slot === 4 ? m => headish(m) || m === MONKEY.chest || worn_.has(m) : slot === 1 ? m => m === MONKEY.hips || m === MONKEY.thigh || m === MONKEY.shin || m === MONKEY.foot || m === MONKEY.torso : null;
    return photograph(list, colours, focus, slot === 1 || slot === 6 ? 0.35 : 0.5);
  }
  function icon(slot, n, chimp) {
    const key = slot + ':' + n + ':' + (chimp ? 1 : 0); let url = cardPics.get(key); if (url) return url;
    try { url = picture(slot, n, chimp); } catch (e) { url = slot >= 6 ? smallArt(slot, n) : face([chimp ? 3 : 0, chimp ? 2 : 0, 1, 0, 0].map((v, i) => (i === slot ? n : v)), chimp); }          /* never an empty card */
    cardPics.set(key, url); return url;
  }
  const swatch = (i, v, chimp) => (i < 2 ? '<i style="background:' + css(i ? (chimp && !v ? [0.11, 0.12, 0.19] : PANTSES[v]) : (chimp ? CHIMP_FURS : FURS)[v][0]) + '"></i>' : '');
  /* my own chimp is drawn by app.js, between these two */
  const crown = parts => { const head = parts.find(q => q[0] === MONKEY.angry || q[0] === MONKEY.head || q[0] === MONKEY.bare); if (head) draw_(wardrobe.stolen, head[1]); };
  const paintMe = () => { if (me && me.id >= 0 && !inMenu) paintChimp(me.look, me.pants); };
  const wearMe = body => { if (me && me.id >= 0 && !inMenu) { wearChimp(body, me.look); if (me.hat) crown(body); paint(); } };
  let cine = null, round = 1, wins = 0, losses = 0, H = null, started = false, mesh = null, me, others = [], gor, watch = 1, VP = null, thump = 0, chatShown = -1, overAt = 0, tags = new Map(), bubbles = new Map(), rings = [], stats = '';
  const el = {};
  /* who is playing this round: pending is filled in for a room of friends */
  let pending = null, online = false, latch = 0, inMenu = false, menuSet = null, randoms = false, cast = null, voting = null;
  const guest = () => online && !Party.host;
  /* playing the gorilla? Then "me" is just a stand-in that rides along with him */
  const kong = () => !!me && me.id === -1;
  /* little pixel pictures for the phone buttons */
  const ICONS = {
    jump: '....#....|...###...|..#####..|.#######.|...###...|...###...|...###...|.........|.#######.',
    slide: '.##......|.##......|..##.....|..###....|...######|...####..|.........|#.#.#.#.#|.#.#.#.#.',
    roll: '...###...|.##...##.|.#.....#.|#.......#|#.....###|#......#.|.#.......|.##...##.|...###...',
    emote: '..#####..|.#.....#.|#..#.#..#|#..#.#..#|#.......#|#.#...#.#|#..###..#|.#.....#.|..#####..',
    throw: '......##.|.....###.|....###..|...###...|..###....|.###.....|####.....|###......|.........',
    swat: '..#.#.#..|..#.#.#.#|..#.#.#.#|..#######|#.#######|#########|.########|..######.|...####..',
    slam: '...###...|...###...|.#######.|..#####..|...###...|....#....|.........|##.###.##|.##.#.##.',
    spin: '...####..|.##....#.|.#......#|#..###..#|#.#...#.#|#.#.###.#|#..#....#|.#..####.|..##.....',
    grab: '.........|.##.##.##|.##.##.##|.########|##.######|#########|.########|..######.|..######.',
    leap: '.....####|......###|.....#.##|....#...#|...#.....|..#......|.........|###...###|#########',
    roar: '#...#...#|.#..#..#.|..#.#.#..|.........|##.###.##|.........|..#.#.#..|.#..#..#.|#...#...#',
    rock: '.........|...###...|..##.##..|.#####.#.|##.######|#########|###.###.#|.#######.|..#####..',
    mud: '.....##..|....####.|...######|..##.####|.##..####|##..#####|#.#######|#########|#########',
    clap: '#...#...#|.#..#..#.|.........|..##.##..|#.##.##.#|..##.##..|.........|.#..#..#.|#...#...#',
    dash: '.........|#...#....|##..##...|.##..##..|..##..##.|.##..##..|##..##...|#...#....|.........',
    shield: '#########|#...#...#|#...#...#|#########|#...#...#|.#..#..#.|.#..#..#.|..#.#.#..|...###...',
    ghost: '..#####..|.#######.|##..#..##|##..#..##|#########|#########|#########|#########|#.#.#.#.#',
    star: '....#....|...###...|...###...|#########|.#######.|..#####..|..##.##..|.##...##.|.#.....#.',
    gun: '.........|########.|#########|########.|..##.....|..###....|..###....|..##.....|.........',
    chat: '#########|#.......#|#.#.#.#.#|#.......#|#########|..##.....|..#......'
  };
  function icons() {
    for (const k in ICONS) { let d = ''; ICONS[k].split('|').forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') d += 'M' + x + ' ' + y + 'h1v1h-1z'; });
      document.documentElement.style.setProperty('--ic-' + k, "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9' shape-rendering='crispEdges'><path d='" + d + "'/></svg>") + "\")"); }
  }
  const label = name => (name === 'you' || name === 'GORILLA' ? tr(name) : name);
  /* a computer player's line is looked up by its English; what a person types is shown as typed */
  const QUICK = ['follow me', 'distract him', 'go go go', 'wait', 'help', 'lol'];
  const said = m => (I18N.lang === 'en' ? m.text : m.line ? tr(m.line) : QUICK.includes(m.text) ? tr(m.text) : m.text);
  /* words that sit in the page itself */
  function relabel() {
    const put = (sel, key) => { const e = document.querySelector(sel); if (e) e.textContent = tr(key); };
    put('#chatbtn', 'CHAT'); put('#peel', 'PEEL'); put('#ping', 'SHOUT'); put('#home', 'MENU'); put('#swat', 'SWAT'); put('#roar', 'ROAR'); put('#rock', 'ROCK'); put('#clap', 'CLAP'); put('#mud', 'AVALANCHE'); put('#dash', 'CHARGE'); put('#rotate b', 'TURN YOUR PHONE SIDEWAYS');
    put('#jump', kong() ? 'LEAP' : 'JUMP'); put('#slide', kong() ? 'SLAM' : 'SLIDE'); put('#roll', kong() ? 'SPIN' : 'ROLL'); put('#throw', kong() ? 'GRAB' : 'EMOTE');
    for (const b of el.say.querySelectorAll('button[data-t]')) b.textContent = tr(b.dataset.t);
    el.say.querySelector('input').placeholder = tr('Press ENTER to chat...'); el.say.querySelector('input').dir = 'auto'; chatShown = -1;
  }
  let held = {}, reveal = 0, rolling = null, counted3 = 0, beatAt = 0;
  /* a find's name, and what it does in the player's language */
  const itemName = id => (Items.ITEMS[id] ? trName(Items.ITEMS[id].name) : ''), itemDoes = id => (Items.ITEMS[id] ? Items.ITEMS[id].tags.map(t => tr(t)).join(' + ') : '');
  const pity = () => { try { return JSON.parse(localStorage.getItem('bh_pity')) || {}; } catch (e) { return {}; } };
  const keepPity = v => { try { localStorage.setItem('bh_pity', JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const session = Net.createSession({ get me() { return Party.me; }, get host() { return Party.host; }, get random() { return Party.random; }, get fast() { return Party.allDirect; }, send: (o, to) => Party.send(o, to), members: () => Party.members() },
    { begin: (seed, theme, humans, seat, gorilla, cast, rules) => { pending = { humans, seat, gorilla, cast, rules }; online = true; randoms = !!Party.random; go(seed, theme); return H; }, revived: () => { mine.q = null; } });
  const sayIt = text => { if (text && text.trim() && !Clean.clean(text).ok) { notice(tr('That message cannot be sent'), true); return; } return online ? session.say(text) : Heist.say(H, text, me.id); };

  /* the round begins: everyone to their places */
  function go(seed, theme) {
    frames = []; clip = null; clipRank = 0; clipDue = 0; if (replay) { replay = null; document.body.classList.remove('replaying'); }
    halt = false; paid = null; tally.gold = tally.golden = false;
    if (rolling) { clearInterval(rolling); rolling = null; } el.roll.style.display = 'none';
    cine = null; inMenu = false; started = true; document.body.classList.remove('cine', 'menu'); newMap(seed, theme); relabel(); el.screen.style.display = 'none'; Menu.close(); document.body.classList.toggle('randoms', randoms);
    show(kong() ? tr('YOU ARE THE GORILLA') : H.gorilla.name === 'GORILLA' ? tr('STEAL {0} BANANAS!', H.goal) : tr('{0} IS THE GORILLA', H.gorilla.name.toUpperCase()));
  }
  /* the draw: a light runs along the players, slows down and stops on the gorilla */
  function showRoll(list, winner, done) {
    const n = list.length; if (rolling) clearInterval(rolling);
    stopVote(); el.screen.style.display = 'none'; el.roll.style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock();
    el.roll.classList.remove('done');
    el.roll.innerHTML = '<s class="vig"></s><h2>' + tr('Who is the gorilla?') + '</h2><div class="gap"></div><div class="cards">' + list.map(e => '<div class="who"><img src="' + face(e.look) + '" alt=""><b>' + esc(label(e.name)) + '</b><span>' + Math.round(e.odds * 100) + '%</span></div>').join('') + '</div><p>' + tr('EVERYONE IS IN') + '</p><div class="rain">' + Array.from({ length: 36 }, (_, i) => '<em style="left:' + (i * 137 % 100) + '%;animation-delay:' + (i % 9) * 0.11 + 's;font-size:' + (18 + i * 7 % 30) + 'px">🍌</em>').join('') + '</div><b class="flash"></b>';
    const cards = el.roll.querySelectorAll('.who'), steps = n * 6 + winner, t0 = performance.now(), length = 4800; let last = -1;
    stage = { from: performance.now(), won: 0, look: cleanLook(list[winner].look), shown: newShown(), sparks: 0 };
    wake(); Music.drum(0.5, 8);
    rolling = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / length), at = Math.floor((1 - Math.pow(1 - k, 3)) * steps);
      el.roll.style.setProperty('--k', k.toFixed(2));          /* the dark closes in and the shape behind grows as it slows */
      if (at !== last) { last = at; cards.forEach((c, i) => c.classList.toggle('lit', i === at % n)); wake();
        beep(420 + k * 500, 300 + k * 300, 0.07, 'square', 0.07); if (k > 0.6) boom(0.1 + (k - 0.6) * 0.5); }          /* each step heavier than the last */
      if (k >= 1) { clearInterval(rolling); cards[winner].classList.add('won'); el.roll.classList.add('done'); stage.won = performance.now();
        const mine2 = list[winner].name === 'you' || list[winner].me || (Party.on && list[winner].name === Party.myName());
        el.roll.querySelector('h2').textContent = mine2 ? tr('YOU ARE THE GORILLA') : tr('{0} IS THE GORILLA', label(list[winner].name).toUpperCase()); el.roll.querySelector('p').textContent = '';
        boom(0.8); setTimeout(() => boom(0.5), 260); setTimeout(() => boom(0.6), 520); Music.roar(1, 1.1); for (let i = 0; i < 4; i++) setTimeout(() => beep(260 + i * 180, 300 + i * 180, 0.2, 'square', 0.08), 700 + i * 110);
        rolling = setTimeout(() => { rolling = null; if (done) done(); }, 3400); }
    }, 40);
  }
  /* work out who is in, draw the gorilla, then start. Solo: you and four computer players, all here already */
  function startRound() {
    wake(); mode = null; built = null; if (voting || rolling) return;
    if ((online || Party.on) && !Party.host) return;
    if (Party.on) online = true;
    /* the owner of a room may have picked the map: then there is nothing to vote on */
    const set = custom();
    if (Party.on && Party.members().length < 2 && !botsFill()) { tooFew(); return; }
    if (set && set.build) drawLots('jungle'); else if (set && Arena.MAPS.includes(set.map)) drawLots(set.map); else vote(theme => drawLots(theme));
  }
  /* with strangers, computer players make up the numbers. Never in ranked */
  const botsFill = () => randoms && !Menu.ranked;
  /* the room owner's choices, only in your own room (or your own custom game) */
  let own = false;
  const custom = () => (!randoms && ((Party.on && Party.host) || own) ? Menu.rules() : null);
  /* one of the other modes: no vote and no draw, straight in */
  let mode = null, lesson = null;
  function beginMode(id) {
    wake(); own = false; if (online || Party.on) leaveRoom(); randoms = false; document.body.classList.remove('randoms'); stopVote(); if (rolling) return; mode = id;
    const seed = id === 'daily' ? Modes.today() : 1 + (Math.random() * 1e6 | 0), theme = id === 'daily' ? Arena.MAPS[seed % Arena.MAPS.length] : id === 'tutorial' ? 'jungle' : 'jungle';
    const rules = { season: id === 'tutorial' ? null : Season.id, game: Season.game, lively: id === 'tutorial' ? 0 : 1, mode: id, level: id === 'daily' || id === 'boss' ? 2 : id === 'tutorial' ? 0 : Menu.level(), pick: id === 'tutorial' || id === 'practice' || id === 'hide' || id === 'seek' ? 0 : 1, crates: id === 'tutorial' || id === 'hide' || id === 'seek' ? 0 : 1 };
    pending = id === 'practice' || id === 'seek' ? { humans: [], seat: -1, gorilla: { name: 'you', local: true, look: myLook() }, rules } : { humans: [{ seat: 0, name: 'you', local: true }], seat: 0, gorilla: { name: 'GORILLA', bot: true }, rules };
    el.screen.style.display = 'none'; go(seed, theme);
    show(tr(Modes.LIST.find(m => m.id === id).name)); lesson = id === 'tutorial' ? { step: 0, from: null, t: 0 } : null;
  }
  const clockText = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  /* the score at the top says whatever this mode is about */
  function scoreLine() {
    if (Modes.hiding(H)) return (H.modeT < Modes.HIDE ? '🙈 ' + Math.ceil(Modes.HIDE - H.modeT) : '🐒 ' + H.score + '/' + H.goal + '   ⏱ ' + clock2(H.left));
    if (H.mode === 'survival') return '⏱ ' + clockText(H.modeT);
    if (H.mode === 'king') return '👑 ' + H.score + '/' + H.goal + '   ⏱ ' + clock2(H.left);
    if (H.mode === 'tag') return '🐒 ' + H.chimps.filter(c => !c.gone).length + '   ⏱ ' + clock2(H.left);
    if (H.mode === 'boss') return '❤ ' + (H.goal - H.score) + '   ⏱ ' + clock2(H.left);
    if (H.mode === 'practice' || H.mode === 'tutorial') return '🍌 ' + H.score;
    if (H.mode === 'rush') return '🍌 ' + H.score + '   ⏱ ' + clock2(H.left);
    return '🍌 ' + H.score + '/' + H.goal + '   ⏱ ' + clock2(H.left);
  }
  const TOUCHY = () => matchMedia('(pointer: coarse)').matches;
  /* the tutorial: one thing at a time, each done when you have done it */
  const LESSONS = [
    { say: ['Move with W A S D', 'Push the left stick to move'], done: l => Math.hypot(G.p.pos[0] - l.from[0], G.p.pos[2] - l.from[2]) > 9 },
    { say: ['Press SPACE to jump', 'Tap JUMP'], done: () => !G.p.grounded && G.p.vel[1] > 3 },
    { say: ['Go to the banana pile and grab one', 'Go to the banana pile and grab one'], done: () => me.carry },
    { say: ['Carry it to the green flag. E throws it', 'Carry it to the green flag. THROW throws it'], done: () => me.score >= 1 },
    { say: ['Press G to throw a banana peel', 'Tap PEEL to throw a banana peel'], done: () => me.peelCd > 0 },
    { say: ['He is awake! When the ground turns red, get out or roll with Q', 'He is awake! When the ground turns red, get out or tap ROLL'], wake: true, done: l => l.t > 14 },
    { say: ['Well done. You are ready. Press MENU', 'Well done. You are ready. Tap MENU'], done: () => false }
  ];
  function teach(dt) {
    const box = $('lesson'); let html = '';
    if (started && !inMenu && !cine && H.phase === 'play') {
      if (H.mode === 'tutorial' && lesson && me.id === 0) {
        const s = LESSONS[lesson.step]; lesson.from = lesson.from || G.p.pos.slice(); lesson.t += dt;
        if (s.wake && H.frozen) { H.frozen = false; H.gorilla.pos = [0, 0, 14]; H.gorilla.cool = 2; }
        if (s.done(lesson)) { lesson.step++; lesson.from = null; lesson.t = 0; beep(700, 1200, 0.2, 'triangle', 0.12); if (lesson.step === LESSONS.length - 1) { Music.jingle(true); awardNow('school'); } }
        html = '<b>' + (Math.min(lesson.step + 1, LESSONS.length - 1)) + '/' + (LESSONS.length - 1) + '</b>' + esc(tr(LESSONS[lesson.step].say[TOUCHY() ? 1 : 0]));
      } else if (Modes.hiding(H) && H.modeT < Modes.HIDE) html = '<b>' + tr(H.mode === 'seek' ? 'COUNTING…' : 'HIDE!') + ' ' + Math.ceil(Modes.HIDE - H.modeT) + '</b>' + tr(H.mode === 'seek' ? 'No peeking. The chimps are hiding.' : TOUCHY() ? 'Tap HIDE to turn into something. Tap again to change. Moving gives you away.' : 'Press E to turn into something. Press again to change. Moving gives you away.');
      else if (H.mode === 'seek' && H.modeT > Modes.HIDE + 3) { const w = Modes.warmth(H); html = '<b class="warm w' + w + '">' + tr(['FREEZING', 'COLD', 'COOL', 'WARM', 'HOT!'][w]) + '</b>'; }
      else if (H.mode === 'boss') html = '<b>' + tr('BOSS GORILLA') + '</b>' + tr('Throw bananas at him (E)') + '<i><s style="width:' + Math.round((1 - H.score / H.goal) * 100) + '%"></s></i>';
      else if (H.mode && H.modeT < 7) html = '<b>' + tr(Modes.LIST.find(m => m.id === H.mode).name) + '</b>' + tr(H.mode === 'daily' ? H.twist : Modes.LIST.find(m => m.id === H.mode).about);
    }
    if (box._h !== html) { box._h = html; box.innerHTML = html; box.style.display = html ? 'block' : 'none'; }
  }
  /* what was your best */
  function keepBest() {
    const key = H.mode === 'survival' ? 'bh_best_survival' : H.mode === 'daily' && H.phase === 'won' ? 'bh_best_daily_' + Modes.today() : null; if (!key) return;
    const v = H.mode === 'survival' ? H.modeT : H.t; let old = 0; try { old = +localStorage.getItem(key) || 0; if (!old || (H.mode === 'survival' ? v > old : v < old)) localStorage.setItem(key, JSON.stringify(Math.round(v))); } catch (e) { /* storage blocked */ }
  }
  /* play what was made in the builder */
  function beginBuild(data) {
    wake(); own = false; if (online || Party.on) leaveRoom(); randoms = false; document.body.classList.remove('randoms', 'menu'); stopVote(); if (rolling) return; mode = null; built = Features.tidy(data);
    pending = { humans: [{ seat: 0, name: 'you', local: true }], seat: 0, gorilla: { name: 'GORILLA', bot: true }, rules: { level: Menu.level(), pick: 1, build: built, season: Season.id, game: Season.game } };
    el.screen.style.display = 'none'; go(1, built.theme); counted('builds', 1);
  }
  let built = null;
  function beginCustom() { wake(); if (online || Party.on) leaveRoom(); randoms = false; own = true; document.body.classList.remove('randoms'); startRound(); }
  /* everybody else has gone: strangers go back to searching, a room back to its waiting screen */
  function tooFew() {
    stopVote(); halt = false; notice(tr('A match needs at least 2 players.'), true);
    if (randoms) { toMenu(); Menu.search(); return; }
    session.stop(); if (!inMenu) { started = false; cine = null; inMenu = true; el.screen.style.display = 'none'; document.body.classList.remove('gor', 'cine', 'randoms'); document.body.classList.add('menu'); if (document.pointerLockElement) document.exitPointerLock(); newMap(1 + (Math.random() * 1e6 | 0)); menuSet = makeMenuScene(); }
    Menu.room();
  }
  function drawLots(theme) {
    const seed = 1 + (Math.random() * 1e6 | 0), saved = pity();
    /* who fills the empty places: the usual crew, or with strangers, players who look like anybody else */
    const bots = k => (randoms ? cast.slice(0, k).map(c => ({ name: c.name, look: c.look, chimp: c.chimp, since: c.since })) : Heist.CREW.slice(0, k).map(c => ({ name: c.name, bot: true, look: BOT_LOOKS[c.name] })));
    const computer = w => !!(w.bot || (randoms && !w.id && !w.me));
    const names = list => (randoms ? cast.map(c => ({ name: c.name, chimp: c.chimp })) : null);
    if (online) {
      /* friends and ranked are real people only, at least two. With strangers the computer fills the empty places */
      const members = Party.members().slice(0, 5), list = members.map(m => ({ name: m.name, id: m.id, look: m.look, since: saved[m.name] || 0 }));
      if (members.length < 2 && !botsFill()) { tooFew(); return; }
      if (botsFill()) for (const c of cast) if (list.length < 5 && !list.some(e => e.name === c.name)) list.push({ name: c.name, id: '', look: c.look, since: c.since });
      const rules = Object.assign({}, custom() || (randoms ? { goal: 15, power: 2 } : {}), { fill: botsFill() ? 1 : 0, pick: 1, lively: 1, season: Season.id, game: Season.game });
      const o = Heist.odds(list), w = Heist.pickGorilla(list); list.forEach((e, i) => { e.odds = o[i]; if (e.id) saved[e.name] = i === w ? 0 : (e.since || 0) + 1; }); keepPity(saved);
      const shown = list.map(e => ({ name: e.name, odds: e.odds, look: e.look }));
      Party.send({ t: 'roll', list: shown, winner: w });
      showRoll(shown, w, () => { pending = null; if (list[w].id && !Party.members().some(m => m.id === list[w].id)) { gone({ name: list[w].name, gorilla: true }); Party.send({ t: 'gone', name: list[w].name, gorilla: true }); drawLots(theme); return; } session.start(seed, theme, { id: list[w].id, name: list[w].name, look: list[w].look }, botsFill() ? cast.map(c => ({ name: c.name, chimp: c.chimp })) : null, rules); });
      return;
    }
    const list = [{ name: randoms ? Party.nick || nickFor(myId) : 'you', me: true, since: saved.you || 0, look: myLook() }].concat(bots(4)), o = Heist.odds(list), w = Heist.pickGorilla(list);
    list.forEach((e, i) => { e.odds = o[i]; }); saved.you = w === 0 ? 0 : (saved.you || 0) + 1; keepPity(saved);
    showRoll(list, w, () => {
      pending = w === 0 ? { humans: [], seat: -1, gorilla: { name: list[0].name, local: true, look: list[0].look }, cast: names(list) }
        : { humans: [{ seat: 0, name: list[0].name, local: true }], seat: 0, gorilla: { name: list[w].name, bot: computer(list[w]), look: list[w].look }, cast: names(list) };
      pending.rules = Object.assign({ level: randoms ? 1 : Menu.level() }, custom() || {}, { pick: 1, lively: 1, season: Season.id, game: Season.game }); go(seed, theme);
    });
  }
  /* four players to fill a match with strangers: they stay the same people from round to round */
  const myId = Math.random().toString(36).slice(2, 10);
  function newCast() {
    const used = new Set([Party.nick || nickFor(myId)]); cast = [];
    while (cast.length < 4) { const name = nickFor(Math.random().toString(36).slice(2)); if (used.has(name)) continue; used.add(name); const plain = () => Math.random() < 0.35, roll = () => (plain() ? cleanLook() : cleanLook(LOOK_N.map(n => Math.random() * n | 0))); cast.push({ name, look: roll(), chimp: roll(), since: Math.random() * 3 | 0 }); }
    return cast;
  }

  /* ---------- everyone votes for the map ---------- */
  const VOTE_MS = 9000;
  function paintMap(theme) {
    if (window.MAPSHOTS && MAPSHOTS[theme]) return MAPSHOTS[theme];          /* the real place; the sketch below is only for maps without a picture */
    const L = lookOf(theme), lay = Arena.layoutOf(theme), c = document.createElement('canvas'); c.width = 48; c.height = 30; const g = c.getContext('2d'), R = Arena.rng(Arena.MAPS.indexOf(theme) * 71 + 3);
    const box = (col, x, y, w, h, k) => { g.fillStyle = 'rgb(' + col.map(v => Math.round(Math.min(1, v * (k || 1)) * 255)).join() + ')'; g.fillRect(x, y, w, h); };
    box(L.sky, 0, 0, 48, 12); box(L.fog, 0, 12, 48, 8); for (let i = 0; i < 5; i++) box(L.cloud, R() * 40 | 0, 2 + (R() * 7 | 0), 4 + (R() * 8 | 0), 2);
    if (L.stars) for (let i = 0; i < 30; i++) box([1, 1, 1], R() * 48 | 0, R() * 12 | 0, 1, 1);
    if (L.moon || L.planet) { box([0.95, 0.93, 0.8], 37, 3, 6, 6); box([0.95, 0.93, 0.8], 36, 4, 8, 4); }
    for (let x = 0; x < 48; x++) { const h = 19 + Math.round(Math.sin(x * 0.21 + Arena.MAPS.indexOf(theme)) * 2.5); box(L.cap, x, h, 1, 2, x % 3 ? 1 : 1.2); box(L.low, x, h + 2, 1, 30 - h, x % 4 ? 0.9 : 1); }
    for (const x of [3, 33]) { const h = 8 + (R() * 6 | 0), y = 22 - h; box(L.stone, x, y, 9, h); for (let k = y + 2; k < 22; k += 3) box(L.stone, x, k, 9, 1, 0.65); box(L.cap, x - 1, y - 2, 11, 2, 1.25); }
    const leaf = L.leaf[0]; for (const x of [17, 26, 43]) { box([0.4, 0.26, 0.12], x + 2, 15, 2, 9); box(leaf, x - 1, 11, 8, 4); box(leaf, x + 1, 9, 4, 2, 1.3); }
    /* what the layout looks like, sketched in front */
    const st = L.stone, cap = L.cap;
    if (lay === 'maze') for (const [x, y, w, h] of [[6, 18, 12, 2], [16, 13, 2, 7], [28, 20, 2, 8], [30, 20, 10, 2], [42, 14, 2, 6]]) box(st, x, y, w, h, 0.8);
    if (lay === 'sky') for (const [x, y] of [[8, 15], [17, 11], [27, 8], [37, 13]]) { box(st, x, y, 7, 2); box(cap, x, y - 1, 7, 1, 1.2); }
    if (lay === 'towers') for (const [x, h] of [[13, 17], [21, 12], [29, 20], [40, 14]]) box(st, x, 24 - h, 4, h, 1.15);
    if (lay === 'crater') { for (let x = 0; x < 48; x++) { const h = Math.round(8 * Math.exp(-Math.pow((Math.abs(x - 24) - 17) / 4, 2))); if (h) box(L.high, x, 21 - h, 1, h + 1); } }
    if (lay === 'temples') for (const x of [14, 34]) for (let k = 0; k < 4; k++) box(st, x - 8 + k * 2, 22 - k * 3, 16 - k * 4, 3, 0.85 + k * 0.1);
    if (lay === 'bridges') { box(st, 6, 13, 36, 2, 1.1); for (const x of [8, 23, 38]) box(st, x, 15, 3, 9, 0.8); }
    if (lay === 'thicket') for (let x = 2; x < 48; x += 5) { box([0.4, 0.26, 0.12], x + 1, 13, 1, 11); box(L.leaf[0], x - 1, 9 + (x % 3), 5, 4); }
    if (lay === 'fort') { box(st, 12, 16, 24, 8); for (const x of [9, 34]) box(st, x, 11, 5, 13, 1.15); box([0.05, 0.04, 0.08], 21, 19, 6, 5); }
    if (lay === 'terraces') for (let k = 0; k < 5; k++) box(k % 2 ? cap : L.high, k * 6, 23 - k * 3, 48 - k * 6, 3, 0.9);
    if (lay === 'trenches') for (const x of [10, 26, 40]) box(L.low, x, 19, 5, 11, 0.4);
    box([1, 0.82, 0.1], 22, 25, 4, 2); box([1, 0.82, 0.1], 24, 23, 3, 2);
    return c.toDataURL();
  }
  function stopVote() { halt = false; if (voting) { clearInterval(voting.timer); clearTimeout(voting.after); voting = null; } if (el.vote) el.vote.style.display = 'none'; }
  function showVote(options) {
    el.screen.style.display = 'none'; el.roll.style.display = 'none'; el.vote.style.display = 'flex'; el.vote.classList.remove('done'); if (document.pointerLockElement) document.exitPointerLock();
    el.vote.innerHTML = '<u></u><h2>' + tr('VOTE FOR THE MAP') + '</h2><div class="cards">' + options.map((t, i) => '<button data-v="' + i + '"><img src="' + paintMap(t) + '" alt=""><b>' + mapName(t) + '</b><span></span><em>0</em></button>').join('') + '</div><p><i></i></p>';
    el.vote.querySelector('p i').style.animationDuration = VOTE_MS + 'ms';
    for (const b of el.vote.querySelectorAll('button[data-v]')) b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); choose(+b.dataset.v); });
  }
  function counts(list) {
    const cards = el.vote.querySelectorAll('button[data-v]'); let changed = false;
    cards.forEach((c, i) => { const n = list[i] || 0, em = c.querySelector('em'); if (+em.textContent !== n) { em.textContent = n; c.querySelector('span').innerHTML = '<s></s>'.repeat(n); changed = true; } });
    if (changed) beep(700, 1000, 0.06, 'square', 0.05);
  }
  function choose(i) {
    if (!voting || voting.done) return;
    el.vote.querySelectorAll('button[data-v]').forEach((c, n) => c.classList.toggle('mine', n === i)); beep(500, 800, 0.08, 'square', 0.08);
    if (voting.host) voting.picks.set('me', i); else Party.send({ t: 'pick', i });
  }
  function winner(i) {
    const cards = el.vote.querySelectorAll('button[data-v]'); if (!cards[i]) return;
    el.vote.classList.add('done'); cards.forEach((c, n) => c.classList.toggle('won', n === i)); boom(0.35); for (let k = 0; k < 3; k++) setTimeout(() => beep(400 + k * 200, 420 + k * 200, 0.14, 'square', 0.08), k * 100);
  }
  function vote(done, rerolled) {
    stopVote(); if (rolling) return;
    /* three maps from three different worlds */
    const worlds = Arena.BEST.filter(m => !H || m !== H.L.map), options = [];          /* three of the twenty stages */
    while (options.length < 3) { const w = worlds.splice(Math.random() * worlds.length | 0, 1)[0], l = ''; options.push(l ? w + '~' + l : w); }
    const humans = online ? Math.min(5, Party.members().length) : 1, others = 0;          /* only real people vote: playing alone, your pick is the map */
    const v = voting = { host: true, options, picks: new Map(), t0: performance.now(), done: false, timer: 0, after: 0 };
    /* the computer players make up their minds one at a time */
    const when = Array.from({ length: others }, () => ({ at: 900 + Math.random() * 5200, i: Math.random() * 3 | 0 }));
    showVote(options); if (online) Party.send({ t: 'vote', options });
    if (!rerolled) { const more = document.createElement('button'); more.className = 'again'; more.textContent = tr('NEW MAPS'); more.addEventListener('pointerdown', e => { e.preventDefault(); if (voting && !voting.done) { boom(0.2); vote(done, true); } }); el.vote.appendChild(more); }
    let told = '';
    v.timer = setInterval(() => {
      const t = performance.now() - v.t0, tally = [0, 0, 0];
      for (const i of v.picks.values()) tally[i]++;
      for (const w of when) if (t >= w.at) tally[w.i]++;
      counts(tally); if (online && told !== tally.join()) { told = tally.join(); Party.send({ t: 'tally', v: tally }); }
      if (t < VOTE_MS && tally[0] + tally[1] + tally[2] < humans + others) return;
      const top = Math.max(...tally), best = [0, 1, 2].filter(i => tally[i] === top), i = best[Math.random() * best.length | 0];
      clearInterval(v.timer); v.done = true; winner(i); if (online) Party.send({ t: 'chosen', i });
      v.after = setTimeout(() => { voting = null; el.vote.style.display = 'none'; done(options[i]); }, 1600);
    }, 100);
  }
  /* votes arriving from the others */
  /* ---------- somebody left ---------- */
  let halt = false, hostId = '';
  function notice(text, top) {
    const box = $('left'), line = document.createElement('div'); line.textContent = text; box.classList.toggle('top', !!top); box.appendChild(line);
    while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => line.remove(), 6000); beep(420, 200, 0.18, 'square', 0.07);
  }
  function gone(d) {
    const name = String(d.name || '').replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 16); if (!name) return;
    if (d.gorilla) { notice(tr('The gorilla, {0}, left the game', name), true); if (H && H.phase === 'play' && !inMenu) notice(tr('Picking a new gorilla…'), true); }
    else { notice(tr('{0} left the game', name)); notice(tr('A computer player takes over')); }
  }
  function someoneLeft(id) {
    const who = session.left(id); if (!who) return;
    Party.send(Object.assign({ t: 'gone' }, who)); gone(who);
    /* no gorilla, no game: stop, and draw again from whoever is still here */
    if (who.gorilla && H && H.phase === 'play' && !rolling && !voting) { const theme = H.L.map; halt = true; setTimeout(() => { if (halt && online && Party.host && !inMenu) drawLots(theme); }, 2200); }
  }
  function ballot(d, from) {
    if (Party.host) { if (d.t === 'pick' && voting && !voting.done && (d.i === 0 || d.i === 1 || d.i === 2)) voting.picks.set(String(from), d.i); return; }
    if (d.t === 'vote' && Array.isArray(d.options) && d.options.length === 3 && d.options.every(t => Arena.MAPS.includes(t))) { stopVote(); voting = { host: false, options: d.options, done: false }; showVote(d.options); }
    else if (d.t === 'tally' && voting && Array.isArray(d.v)) counts(d.v.map(n => Math.max(0, Math.min(5, n | 0))));
    else if (d.t === 'chosen' && voting) { voting.done = true; winner(d.i | 0); }
  }
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  /* the gorilla's buttons, from keys, mouse and the phone */
  function gorillaKeys(inp) {
    return { mx: inp.mx, mz: inp.mz, yaw: inp.yaw,
      swat: !!(tapped.g_swat || (tapped.toss && !tapped.KeyE && !tapped.g_grab)), slam: !!(tapped.g_slam || (tapped.roll && !tapped.KeyQ && !tapped.g_spin)),
      grab: !!(tapped.g_grab || down('KeyE')), spin: !!(tapped.g_spin || down('KeyQ')), roar: !!(tapped.g_roar || down('KeyR')), rock: !!(tapped.g_rock || down('KeyF')), clap: !!(tapped.g_clap || down('KeyC')), charge: !!(tapped.g_charge || down('KeyV')), leap: !!(tapped.g_leap || tapped.jump || down('Space')), mud: !!(tapped.g_mud || down('KeyX')) };
  }

  /* which little picture stands for each effect */
  const PICTURE = { jet: 'leap', speed: 'dash', jump: 'jump', float: 'roll', shield: 'shield', ghost: 'ghost', peel: 'slide', decoy: 'emote', pull: 'grab', haul: 'throw', magnet: 'grab', double: 'star', blink: 'dash', launch: 'leap', daze: 'roar', blind: 'clap', mud: 'slam', tiny: 'star',
    turbo: 'dash', rage: 'swat', xray: 'star', traps: 'slam', breath: 'roar', reach: 'swat', force: 'slam', quake: 'slam', suck: 'spin', freeze: 'star', recall: 'throw', steady: 'shield', throne: 'star', chill: 'spin',
    climb: 'grab', air: 'jump', slide: 'slide', arms: 'grab', open: 'throw', lucky: 'star', escape: 'spin', second: 'shield', rally: 'dash', time: 'star', share: 'shield', den: 'shield', lock: 'shield', drop: 'roar', pocket: 'grab', gale: 'blind', rush: 'leap', pounce: 'swat', heavy: 'slam', drift: 'roll', sticky: 'slide', calm: 'roar', trail: 'slam', giant: 'swat', rattle: 'chat', claw: 'grab', hush: 'chat', butter: 'slam', sleep: 'ghost', clock: 'star', stomp: 'slam', spring: 'leap', reclaim: 'throw' };
  const pic = key => PICTURE[key] || (key.startsWith('make_') ? 'rock' : key.startsWith('gun_') ? 'gun' : 'star');
  let slotsShown = '';
  const useSlot = i => { if (!H || H.phase !== 'play' || !me) return; const bag = kong() ? H.gorilla.inv : me.inv; if (!bag || i >= bag.length) return; wake(); if (online) session.use(i); else Heist.use(H, me.id, i); };
  /* the gorilla's time at the bananas, in words, with a bar: filling red inside, emptying green while he stays out */
  function ringBar() {
    const box = $('ring'), g = H.gorilla, on = started && !inMenu && !cine && H.phase === 'play' && g.camp > 0.05 && g.state !== 'flung';
    box.style.display = on ? 'block' : 'none'; if (!on) return;
    const inside = Math.hypot(g.pos[0], g.pos[2]) < Heist.RING.r, left = Math.max(0, Math.ceil(Heist.RING.stay - g.camp)), away = Math.max(0, Math.ceil(Heist.RING.away - g.outside));
    const text = inside ? tr(kong() ? 'GET OUT OF THE YELLOW CIRCLE! LAUNCH IN {0}' : 'GORILLA GETS LAUNCHED IN {0}', left) : tr(kong() ? 'STAY OUT {0} MORE SECONDS TO RESET' : 'GORILLA MUST STAY OUT {0} MORE SECONDS', away);
    if (box.firstChild.textContent !== text) box.firstChild.textContent = text;
    box.lastChild.firstChild.style.width = Math.round((inside ? g.camp / Heist.RING.stay : 1 - g.outside / Heist.RING.away) * 100) + '%';
    box.className = inside ? (left <= 3 ? 'in hot' : 'in') : 'out';
  }
  function slots() {
    const show = started && !inMenu && !cine && H && H.phase === 'play' && (kong() || me.state === 'alive'), box = $('inv'); box.style.display = show ? 'flex' : 'none'; if (!show) return;
    const holder = kong() ? H.gorilla : me, bag = holder.inv || [], rounds = holder.ammo || {}, key = bag.map(id => id + ':' + (rounds[id] || '')).join() + '|' + I18N.lang; if (key === slotsShown) return; slotsShown = key;
    box.innerHTML = [0, 1, 2, 3].map(i => { const it = Items.ITEMS[bag[i]]; return it ? '<button class="t' + it.tier + '" data-s="' + i + '" title="' + esc(trName(it.name)) + '"><u>' + (kong() ? 'QERF'[i] : i + 3) + '</u>' + (it.ammo ? '<em>×' + (rounds[bag[i]] === undefined ? it.ammo : rounds[bag[i]]) + '</em>' : '') + '<i style="-webkit-mask-image:var(--ic-' + pic(it.fx[0][0]) + ');mask-image:var(--ic-' + pic(it.fx[0][0]) + ')"></i><b>' + esc(itemDoes(bag[i])) + '</b></button>' : '<button class="empty" data-s="' + i + '"><u>' + (kong() ? 'QERF'[i] : i + 3) + '</u></button>'; }).join('');
  }

  /* ---------- what kind of thing a tool is: its colour, word and flourish ---------- */
  const KINDS = {
    move: { word: 'MOVE', css: '#2fd8ff', rgb: [0.2, 0.85, 1] }, guard: { word: 'GUARD', css: '#7dff9a', rgb: [0.45, 1, 0.6] }, attack: { word: 'ATTACK', css: '#ff5a3a', rgb: [1, 0.32, 0.18] },
    build: { word: 'BUILD', css: '#ffc61a', rgb: [1, 0.76, 0.1] }, trick: { word: 'TRICK', css: '#c77dff', rgb: [0.78, 0.45, 1] }
  };
  const GROUP = { move: 'rush pounce jet speed jump float blink launch climb air slide turbo spring breath', guard: 'second share den calm shield ghost escape steady', attack: 'gale claw giant daze blind quake suck freeze drop rage reach force stomp' };
  const kindOf = key => KINDS[key.startsWith('gun_') ? 'attack' : key.startsWith('make_') ? 'build' : Object.keys(GROUP).find(k => GROUP[k].split(' ').includes(key)) || 'trick'];
  const bursts = [];          /* rings and pillars in the world where a tool went off */
  const active = new Map();
  const working = id => { const a = active.get(id); if (!a) return ''; const left = (a.until - performance.now()) / 1000; if (left <= 0) { active.delete(id); return ''; } return '<span class="doing" style="--k:' + a.css + '">' + toolFace(a.item) + '<i style="width:' + Math.round(left / a.total * 10) * 10 + '%"></i></span>'; };
  function doingBar() {
    let box = $('doing'); if (!box) { box = document.createElement('div'); box.id = 'doing'; document.body.appendChild(box); }
    const id = me ? (kong() ? -1 : me.id) : null, a = id !== null && !inMenu && H && H.phase === 'play' ? active.get(id) : null, left = a ? (a.until - performance.now()) / 1000 : 0;
    if (!a || left <= 0) { box.style.display = 'none'; return; }
    const key = a.item + ':' + Math.ceil(left); box.style.display = 'flex'; if (box.dataset.k === key) return; box.dataset.k = key; box.style.setProperty('--k', a.css);
    box.innerHTML = toolFace(a.item) + '<div><b>' + esc(itemDoes(a.item)) + '</b><span><i style="width:' + Math.min(100, left / a.total * 100) + '%"></i></span></div><em>' + Math.ceil(left) + '</em>';
  }
  function toolUsed(e) {
    const it = Items.ITEMS[e.item]; if (!it) return; const key = it.fx[0][0], k = kindOf(key), mine = e.id === -1 ? kong() : e.id === me.id;
    const who = e.id === -1 ? H.gorilla.name : (H.chimps[e.id] || {}).name, loud = near(e.pos);
    { const secs = Math.max(3, it.t || 3); active.set(e.id, { item: e.item, total: secs, until: performance.now() + secs * 1000, css: k.css, kind: Object.keys(KINDS).find(n => KINDS[n] === k) }); }
    { const big = e.id === -1 ? 2.2 : 1; ringPuff(e.pos, 3 * big, big); toolShow(e, key); if (mine) { impactStar(e.pos, 1.3 * big, 2.2); punch = Math.max(punch, 0.07); } }
    
    const tune = { move: [320, 1500, 'sawtooth'], guard: [500, 1000, 'triangle'], attack: [260, 60, 'square'], build: [140, 420, 'square'], trick: [900, 300, 'triangle'] }[Object.keys(KINDS).find(n => KINDS[n] === k)];
    beep(tune[0], tune[1], 0.28, tune[2], mine ? 0.16 : 0.09 * loud + 0.01); if (mine) { setTimeout(() => beep(tune[1], tune[1] * 1.5, 0.12, 'square', 0.08), 130); }
    if (!mine) { if (loud > 0.35) tagUse(who, it, k); return; }
    shake = Math.max(shake, k === KINDS.attack ? 0.8 : 0.4); boom(k === KINDS.attack || k === KINDS.build ? 0.3 : 0.12);
    const card = $('used'); card.style.setProperty('--k', k.css); card.innerHTML = toolFace(e.item) + '<div><small>' + tr('YOU USED') + '</small><b>' + esc(trName(it.name)) + '</b><span>' + esc(itemDoes(e.item)) + '</span></div>';
    card.classList.remove('go'); void card.offsetWidth; card.classList.add('go');
    const edge = $('edge'); edge.style.setProperty('--k', k.css); edge.classList.remove('go'); void edge.offsetWidth; edge.classList.add('go');
    const b = $('tools').querySelector('button[data-n="' + e.n + '"]'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }
  /* somebody near you used one: a short line says who and what */
  function tagUse(who, it, k) { const box = $('left'), line = document.createElement('div'); line.textContent = label(who) + ' · ' + trName(it.name); line.style.borderRightColor = k.css; box.appendChild(line); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => line.remove(), 2600); }

  /* ---------- choosing two tools before the round ---------- */
  let chosen = [], pickShown = '';
  const toolFace = id => { const it = Items.ITEMS[id], key = it.fx[0][0], art = window.Drawn && Drawn.url(key); if (art) return '<img class="drawn" alt="" draggable="false" src="' + art + '">'; return '<i style="-webkit-mask-image:var(--ic-' + pic(key) + ');mask-image:var(--ic-' + pic(key) + ')"></i>'; };
  const lastPick = side => { try { const v = JSON.parse(localStorage.getItem('bh_tools_' + side)); return Array.isArray(v) && v.length === 2 && v.every(id => Heist.TOOLS[side].includes(id)) ? v : null; } catch (e) { return null; } };
  function pickTool(id) {
    if (!(H && H.hold > 0)) return; const at = chosen.indexOf(id);
    if (at >= 0) chosen.splice(at, 1); else { chosen.push(id); if (chosen.length > 2) chosen.shift(); }
    wake(); beep(500 + chosen.length * 220, 800 + chosen.length * 220, 0.08, 'square', 0.08);
    if (chosen.length === 2) try { localStorage.setItem('bh_tools_' + (kong() ? 'g' : 'c'), JSON.stringify(chosen)); } catch (e) { /* storage blocked */ }
    if (online) session.pick(chosen.slice()); else Heist.choose(H, me.id, chosen.slice());
    for (const b of $('loadout').querySelectorAll('button[data-id]')) { const n = chosen.indexOf(+b.dataset.id); b.classList.toggle('mine', n >= 0); b.querySelector('em').textContent = n >= 0 ? n + 1 : ''; }
    showPicked();
  }
  /* the two places at the bottom that your picks drop into */
  function showPicked() {
    const box = $('loadout').querySelector('.picked'); if (!box) return;
    box.innerHTML = [0, 1].map(n => { const it = Items.ITEMS[chosen[n]]; return it ? '<div style="--k:' + kindOf(it.fx[0][0]).css + '"><u>' + (kong() ? 'ZX'[n] : n + 1) + '</u>' + toolFace(chosen[n]) + '<b>' + esc(trName(it.name)) + '</b></div>' : '<div class="none"><u>' + (kong() ? 'ZX'[n] : n + 1) + '</u><b>?</b></div>'; }).join('');
  }
  const awardName = a => tr(a.name) + (a.tier ? ' ' + a.tier : '');
  const awardSay = a => notice(tr('AWARD: {0}', awardName(a)) + '  +' + Rewards.PRIZE, true);
  function awardNow(id) { const a = Rewards.award(id); if (a) awardSay(a); }
  const counted = (key, n, how) => { for (const a of Rewards.count(key, n, how)) awardSay(a); };
  /* every find you have ever held, kept on this device */
  const bookGet = () => { try { const v = JSON.parse(localStorage.getItem('bh_book')); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  function found(id) { const list = bookGet(); if (!Items.ITEMS[id] || list.includes(id)) return; list.push(id); try { localStorage.setItem('bh_book', JSON.stringify(list)); } catch (e) { /* storage blocked */ } }
  function loadout() {
    const box = $('loadout'), on = started && !inMenu && !cine && H && H.phase === 'play' && H.hold > 0;
    if (!on) { if (box.style.display !== 'none') { box.style.display = 'none'; pickShown = ''; } return; }
    const side = kong() ? 'g' : 'c', key = side + H.seed + I18N.lang;
    if (pickShown !== key) {
      pickShown = key; chosen = []; box.style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock();
      box.innerHTML = '<h2></h2><p class="drain"><i></i></p><div class="tools">' + Heist.TOOLS[side].map((id, i) => { const it = Items.ITEMS[id], k = kindOf(it.fx[0][0]); return '<button data-id="' + id + '" style="--k:' + k.css + ';animation-delay:' + i * 12 + 'ms"><em></em><small>' + tr(k.word) + '</small>' + toolFace(id) + '<b>' + esc(trName(it.name)) + '</b><span>' + esc(itemDoes(id)) + '</span></button>'; }).join('') + '</div><div class="under"><div class="picked"></div></div>';
      const last = lastPick(side); if (last) { const q = document.createElement('button'); q.className = 'same'; q.textContent = tr('SAME AS LAST TIME'); box.querySelector('.under').appendChild(q); q.addEventListener('click', () => { chosen = []; last.forEach(pickTool); }); }
      showPicked();
      for (const b of box.querySelectorAll('button[data-id]')) b.addEventListener('click', () => { pickTool(+b.dataset.id); });
    }
    const title = chosen.length === 2 && H.hold < Heist.PICK - 1 && online ? tr('READY! WAITING FOR THE OTHERS') : tr('PICK 2 TOOLS') + ' · ' + Math.ceil(H.hold), h = box.querySelector('h2');
    if (h.textContent !== title) h.textContent = title;
    box.querySelector('.drain i').style.width = Math.max(0, H.hold / Heist.PICK * 100) + '%';
  }
  const useTool = n => { if (!H || H.phase !== 'play' || !me || H.hold > 0) return; wake(); if (online) session.tool(n); else Heist.useTool(H, me.id, n); };
  let beltShown = '';
  function belt() {
    const show = started && !inMenu && !cine && H && H.phase === 'play' && !(H.hold > 0) && (kong() || me.state === 'alive'), box = $('tools'); box.style.display = show ? 'flex' : 'none'; if (!show) return;
    const holder = kong() ? H.gorilla : me, ids = holder.tools || [], key = ids.join() + I18N.lang;
    if (key !== beltShown) { beltShown = key; box.innerHTML = [0, 1].map(n => (Items.ITEMS[ids[n]] ? '<button data-n="' + n + '" title="' + esc(trName(Items.ITEMS[ids[n]].name)) + '"><u>' + (kong() ? 'ZX'[n] : n + 1) + '</u>' + toolFace(ids[n]) + '<b>' + esc(itemDoes(ids[n])) + '</b><s></s></button>' : '')).join(''); }
    box.querySelectorAll('button').forEach(b => { const n = +b.dataset.n; if (Items.ITEMS[ids[n]]) { b.style.setProperty('--k', kindOf(Items.ITEMS[ids[n]].fx[0][0]).css); b.classList.toggle('ready', !((holder.toolCd || [])[n] > 0)); } });
    box.querySelectorAll('button').forEach(b => { const n = +b.dataset.n, it = Items.ITEMS[ids[n]], left = Math.max(0, (holder.toolCd || [])[n] || 0); b.lastChild.style.height = Math.round(Math.min(1, left / it.cd) * 100) + '%'; });
  }

  function init() {
    document.body.classList.add('heist');
    $('chat').addEventListener('pointerdown', e => { const d = e.target.closest('div[data-who]'); if (!d || !online) return; e.preventDefault(); e.stopPropagation(); if (Social.mute(d.dataset.who)) notice(tr('{0} is muted', d.dataset.who), true); chatShown = -1; });
    for (const id of ['score', 'team', 'tags', 'mid', 'chat', 'say', 'screen', 'chatbtn', 'throw', 'banner', 'wipe']) el[id] = $(id);
    el.roll = $('rolldraw'); el.vote = $('votemap');
    /* which full-screen card is up, as a class on the page. (Asking the style sheet to work it out, with :has, made an old
       phone redo its styles on every small change) */
    const watching = new MutationObserver(() => { const up = id => { const e = $(id); return !!e && e.style.display === 'flex'; }; const c = document.body.classList; c.toggle('ov-vote', up('votemap')); c.toggle('ov-roll', up('rolldraw')); c.toggle('ov-tools', up('loadout')); c.toggle('stick-on', $('stick').style.display === 'block'); });
    for (const id of ['votemap', 'rolldraw', 'loadout', 'stick']) watching.observe($(id), { attributes: true, attributeFilter: ['style'] });
    $('tools').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); useTool(+b.dataset.n); } });
    $('gbar').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); wake(); tapped['g_' + b.dataset.k] = true; } });
    $('inv').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); useSlot(+b.dataset.s); } });
    icons(); queueMicrotask(relabel); el.breath = $('breath');
    for (const [id, key] of [['jump', 'leap'], ['slide', 'slam'], ['roll', 'spin'], ['throw', 'grab'], ['swat', 'swat'], ['roar', 'roar'], ['rock', 'rock'], ['clap', 'clap'], ['dash', 'charge'], ['mud', 'mud']]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); wake(); if (kong()) tapped['g_' + key] = true; });
    const banana = part(s => { const P = [[-0.34, 0.14], [-0.2, 0], [0, -0.05], [0.2, 0], [0.34, 0.16]]; for (let i = 0; i < 4; i++) s.limb([P[i][0], P[i][1], 0], [P[i + 1][0], P[i + 1][1], 0], [0.05, 0.1, 0.11, 0.09][i], [0.1, 0.11, 0.09, 0.04][i], [1, 0.82, 0.08], 5, 6); s.box([0.37, 0.19, 0], [0.08, 0.09, 0.07], [0.35, 0.22, 0.05], 0); });
    const fan = (half, inner) => part(s => { for (let i = 0; i < 28; i++) { const a = -half + i * half * 2 / 28, b = a + half * 2 / 28, at = (q, r) => [-Math.sin(q) * r, 0, -Math.cos(q) * r]; s.quad(at(a, inner), at(a, 1), at(b, 1), at(b, inner), [1, 0.16, 0.08], 4); } });
    const beamOf = col => part(s => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; s.quad([Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [Math.cos(b), 1, Math.sin(b)], [Math.cos(a), 1, Math.sin(a)], col, 4); } });
    const redRing = part(s => { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, b = (i + 1) / 40 * 6.283, at = (q, y) => [Math.cos(q), y, Math.sin(q)]; s.quad(at(a, 0), at(b, 0), at(b, 0.09), at(a, 0.09), [1, 0.2, 0.08], 4); } });
    const rock = part(s => { const R = Arena.rng(4); s.blob([0, 0, 0], [1.3, 1.15, 1.25], [0.45, 0.42, 0.46], 0, 7, 5, 0.28, R); });
    wardrobe = makeWardrobe();
    const circle = part(s => { for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, b = (i + 0.7) / 48 * 6.283, at = (q, r) => [Math.cos(q) * r, 0, Math.sin(q) * r]; s.quad(at(a, 0.95), at(a, 1), at(b, 1), at(b, 0.95), [1, 0.86, 0.2], 4); } });
    /* supply crates, made like crates: separate planks with dark between them, posts at the corners, iron caps with
       rivets, rope handles and a banana (or a fist, for him) painted on each side. Plain warm colours, nothing glows */
    const SIDES = [[0, 1], [0, -1], [1, 0], [-1, 0]], tone = (c, k) => c.map(v => Math.min(1, v * k));
    const face = (s, x, z, out, along, y, w, h, deep, col) => s.box([x * out + (x ? 0 : along), y, z * out + (z ? 0 : along)], [x ? deep : w, h, z ? deep : w], col, 0);          /* a flat piece on one side of the box */
    const banana_ = (s, x, z, col, tip) => { const P = [[-0.42, 0.98], [-0.26, 0.74], [-0.02, 0.62], [0.24, 0.66], [0.42, 0.84]], at = ([a, y]) => [x * 0.815 + (x ? 0 : a * (z || 1)), y, z * 0.815 + (z ? 0 : -a * (x || 1))];
      for (let i = 0; i < 4; i++) s.limb(at(P[i]), at(P[i + 1]), [0.035, 0.085, 0.095, 0.07][i], [0.085, 0.095, 0.07, 0.03][i], col, 0, 6); s.limb(at(P[0]), at([-0.45, 1.09]), 0.038, 0.03, tip, 0, 5); };
    const fist_ = (s, x, z, col) => { face(s, x, z, 0.815, 0, 0.72, 0.62, 0.36, 0.05, col); for (let n = 0; n < 4; n++) face(s, x, z, 0.82, -0.235 + n * 0.157, 1.0, 0.13, 0.2, 0.06, col); face(s, x, z, 0.84, -0.08, 0.72, 0.42, 0.11, 0.05, tone(col, 0.7)); };
    const crateOf = (o) => part(s => {
      s.fine = true;
      s.box([0, 0.8, 0], [1.46, 1.46, 1.46], tone(o.wood, 0.42), 0);          /* the dark inside, seen between the planks */
      for (const [x, z] of SIDES) { for (let n = 0; n < 4; n++) face(s, x, z, 0.755, 0, 0.27 + n * 0.355, 1.36, 0.325, 0.07, tone(o.wood, [1, 0.9, 1.07, 0.95][(n + x + z + 4) % 4]));
        for (const a of [-0.6, 0.6]) for (let n = 0; n < 4; n++) face(s, x, z, 0.795, a, 0.27 + n * 0.355, 0.05, 0.05, 0.02, o.metal);          /* nails */
        if (o.him) fist_(s, x, z, o.mark); else banana_(s, x, z, o.mark, o.tip); }
      for (const x of [-0.76, 0.76]) for (const z of [-0.76, 0.76]) { s.box([x, 0.8, z], [0.17, 1.62, 0.17], o.post, 0); for (const y of [0.08, 1.52]) { s.box([x, y, z], [0.23, 0.2, 0.23], o.metal, 0); s.blob([x * 1.14, y, z * 1.14], [0.035, 0.035, 0.035], tone(o.metal, 1.5), 0, 5, 3); } }
      for (const y of [0.08, 1.52]) for (const [x, z] of SIDES) face(s, x, z, 0.785, 0, y, 1.38, 0.13, 0.07, o.post);
      for (let n = 0; n < 4; n++) s.box([-0.54 + n * 0.36, 1.6, 0], [0.33, 0.08, 1.5], tone(o.wood, [1.05, 0.93, 1, 0.9][n]), 0);
      for (const x of [-0.87, 0.87]) { s.limb([x * 0.95, 1.14, -0.24], [x * 1.04, 0.92, -0.12], 0.035, 0.035, o.rope, 0, 5); s.limb([x * 1.04, 0.92, -0.12], [x * 1.04, 0.92, 0.12], 0.035, 0.035, o.rope, 0, 5); s.limb([x * 1.04, 0.92, 0.12], [x * 0.95, 1.14, 0.24], 0.035, 0.035, o.rope, 0, 5); }
    });
    const LOOK_C = { wood: [0.5, 0.29, 0.11], post: [0.3, 0.16, 0.06], metal: [0.2, 0.2, 0.22], rope: [0.62, 0.48, 0.24], mark: [0.86, 0.62, 0.08], tip: [0.16, 0.09, 0.03] };
    const LOOK_L = { wood: [0.36, 0.12, 0.05], post: [0.2, 0.06, 0.03], metal: [0.8, 0.56, 0.13], rope: [0.72, 0.6, 0.34], mark: [0.93, 0.7, 0.16], tip: [0.45, 0.28, 0.05] };
    const LOOK_G = { wood: [0.2, 0.17, 0.15], post: [0.09, 0.08, 0.08], metal: [0.34, 0.3, 0.28], rope: [0.3, 0.22, 0.13], mark: [0.55, 0.16, 0.09], tip: [0.1, 0.05, 0.03], him: true };
    const crateL = crateOf(LOOK_L), crateC = crateOf(LOOK_C), crateG = crateOf(LOOK_G);
    const chute = part(s => { const CREAM = [0.82, 0.74, 0.56], CLAY = [0.6, 0.24, 0.13], at = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r], rows = [[2.15, 3.35], [1.85, 3.95], [1.2, 4.4], [0.45, 4.65], [0.02, 4.7]];
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, col = (i >> 1) % 2 ? CREAM : CLAY; for (let n = 0; n < 4; n++) s.quad(at(a, rows[n][0], rows[n][1]), at(b, rows[n][0], rows[n][1]), at(b, rows[n + 1][0], rows[n + 1][1]), at(a, rows[n + 1][0], rows[n + 1][1]), col, 0, [0, 2.5, 0]);
        if (i % 2 === 0) s.limb(at(a, 2.1, 3.35), at(a, 0.74, 1.62), 0.02, 0.02, [0.3, 0.22, 0.13], 0, 4); } });
    const peel = part(s => { for (let i = 0; i < 4; i++) { const a = i * 1.571; s.limb([0, 0.12, 0], [Math.cos(a) * 0.75, 0.05, Math.sin(a) * 0.75], 0.2, 0.05, [1, 0.84, 0.1], 0, 5); } s.blob([0, 0.18, 0], [0.22, 0.2, 0.22], [1, 0.92, 0.35], 0, 6, 4); });
    const trap = part(s => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, at = q => [Math.cos(q) * 1.05, 0.1, Math.sin(q) * 1.05]; s.limb(at(a), at(a + 0.52), 0.1, 0.1, [0.35, 0.35, 0.4], 0, 5); s.limb(at(a), [Math.cos(a) * 0.8, 0.55, Math.sin(a) * 0.8], 0.09, 0.01, [0.8, 0.82, 0.88], 0, 4); } s.blob([0, 0.06, 0], [0.7, 0.08, 0.7], [0.45, 0.9, 0.2], 4, 8, 3); });
    const bubble = part(s => s.blob([0, 0, 0], [1.25, 1.35, 1.25], [0.4, 0.85, 1], 4, 10, 7));
    const lidOf = o => part(s => { s.fine = true; for (let n = 0; n < 4; n++) s.box([-0.6 + n * 0.4, 0, 0], [0.37, 0.12, 1.62], o.wood.map(v => v * [1.05, 0.93, 1, 0.9][n]), 0); for (const z of [-0.58, 0.58]) { s.box([0, 0.1, z], [1.66, 0.09, 0.2], o.post, 0); for (const x of [-0.6, -0.2, 0.2, 0.6]) s.blob([x, 0.16, z], [0.035, 0.025, 0.035], o.metal, 0, 5, 3); } });
    const slat = o => part(s => { s.fine = true; s.box([0, 0, 0], [1.3, 0.3, 0.08], o.wood, 0); for (const x of [-0.56, 0.56]) s.box([x, 0, 0.05], [0.05, 0.05, 0.02], o.metal, 0); });
    const prize = part(s => { s.fine = true; for (let n = 0; n < 3; n++) { const a = (n - 1) * 0.55; const P = [[0, 0.3], [0.1, 0.1], [0.16, -0.12], [0.14, -0.34]]; for (let i = 0; i < 3; i++) s.limb([Math.sin(a) * P[i][0] * 2, P[i][1], P[i][0] * (n - 1) * 0.6], [Math.sin(a) * P[i + 1][0] * 2, P[i + 1][1], P[i + 1][0] * (n - 1) * 0.6], [0.06, 0.1, 0.1][i], [0.1, 0.1, 0.04][i], [0.95, 0.68, 0.06], 0, 7); } s.box([0, 0.36, 0], [0.1, 0.12, 0.1], [0.24, 0.15, 0.04], 0); });
    const slats = { c: slat(LOOK_C), g: slat(LOOK_G) };
    /* one little model for each thing that can be built */
    const disc = (col, rim, deco) => part(s => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = (i + 1) / 18 * 6.283, at = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r]; s.tri([0, 0.14, 0], at(b, 0.9, 0.12), at(a, 0.9, 0.12), col, 0, [0, -5, 0]); s.quad(at(a, 0.9, 0.12), at(b, 0.9, 0.12), at(b, 1, 0.02), at(a, 1, 0.02), rim, 0, [0, -5, 0]); } if (deco) deco(s); });
    const spread = (n, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.25 + (i % 4) * 0.2; f(Math.cos(a) * r, Math.sin(a) * r, i); } };
    const THINGS = {
      bounce: disc([0.9, 0.15, 0.25], [0.15, 0.1, 0.2], s => s.blob([0, 0.14, 0], [0.45, 0.12, 0.45], [1, 0.85, 0.1], 0, 10, 4)),
      pad: disc([0.1, 0.55, 0.9], [0.05, 0.2, 0.4], s => { for (const z of [-0.4, 0.1, 0.6]) for (const x of [-1, 1]) s.limb([0, 0.18, z - 0.35], [x * 0.4, 0.18, z], 0.07, 0.07, [1, 0.95, 0.3], 0, 5); }),
      tar: disc([0.04, 0.03, 0.05], [0.12, 0.09, 0.1], s => spread(6, (x, z) => s.blob([x, 0.15, z], [0.14, 0.09, 0.14], [0.09, 0.07, 0.09], 0, 6, 3))),
      ice: disc([0.75, 0.92, 1], [0.4, 0.7, 0.95], s => spread(7, (x, z) => s.limb([x, 0.1, z], [x, 0.34, z], 0.07, 0.005, [0.95, 0.98, 1], 0, 4))),
      net: disc([0.35, 0.25, 0.12], [0.25, 0.18, 0.08], s => { for (let k = -0.6; k <= 0.6; k += 0.3) { s.box([k, 0.17, 0], [0.05, 0.04, 1.5], [0.85, 0.72, 0.45], 0); s.box([0, 0.19, k], [1.5, 0.04, 0.05], [0.85, 0.72, 0.45], 0); } }),
      mine: disc([0.3, 0.25, 0.1], [0.15, 0.12, 0.05], s => { s.blob([0, 0.2, 0], [0.4, 0.22, 0.4], [1, 0.82, 0.08], 0, 8, 4); s.box([0, 0.46, 0], [0.1, 0.14, 0.1], [0.9, 0.1, 0.05], 4); }),
      turret: part(s => { s.box([0, 0.3, 0], [1.6, 0.6, 1.6], [0.4, 0.26, 0.12], 2); s.limb([0, 0.5, 0], [0, 2, 0], 0.22, 0.18, [0.5, 0.33, 0.16], 0, 6); s.limb([0, 2, 0], [0.9, 2.6, 0], 0.14, 0.12, [0.5, 0.33, 0.16], 0, 6); s.blob([1, 2.75, 0], [0.34, 0.34, 0.34], [0.25, 0.14, 0.06], 0, 8, 5); }),
      smoke: part(s => spread(11, (x, z, i) => s.blob([x * 0.85, 0.18 + (i % 3) * 0.16, z * 0.85], [0.3, 0.24, 0.3], [0.78, 0.8, 0.86], 0, 7, 4))),
      dome: part(s => s.blob([0, 0, 0], [1, 0.75, 1], [0.5, 1, 0.75], 4, 12, 7)),
      spikes: disc([0.25, 0.22, 0.24], [0.15, 0.12, 0.14], s => spread(16, (x, z) => s.limb([x, 0.05, z], [x * 1.05, 0.55, z * 1.05], 0.09, 0.004, [0.82, 0.84, 0.9], 0, 4))),
      swamp: disc([0.16, 0.3, 0.1], [0.09, 0.18, 0.06], s => spread(8, (x, z) => s.blob([x, 0.14, z], [0.12, 0.07, 0.12], [0.35, 0.55, 0.15], 0, 6, 3))),
      eye: part(s => { s.box([0, 1.6, 0], [0.8, 3.2, 0.8], [0.35, 0.22, 0.12], 2); s.blob([0, 3.5, 0], [0.55, 0.45, 0.55], [1, 0.95, 0.85], 4, 10, 6); s.blob([0, 3.5, -0.5], [0.22, 0.22, 0.14], [0.9, 0.1, 0.05], 4, 8, 4); s.blob([0, 3.5, 0.5], [0.22, 0.22, 0.14], [0.9, 0.1, 0.05], 4, 8, 4); }),
      geyser: disc([0.4, 0.8, 1], [0.35, 0.3, 0.35], s => s.limb([0, 0.1, 0], [0, 0.9, 0], 0.3, 0.1, [0.75, 0.92, 1], 4, 8)),
      magnet: part(s => { s.limb([0, 0, 0], [0, 1.6, 0], 0.18, 0.16, [0.3, 0.3, 0.35], 0, 6); for (const x of [-1, 1]) { s.box([x * 0.45, 2.1, 0], [0.3, 1, 0.3], [0.85, 0.08, 0.06], 0); s.box([x * 0.45, 2.7, 0], [0.32, 0.25, 0.32], [0.9, 0.9, 0.95], 0); } s.box([0, 1.7, 0], [1.2, 0.3, 0.3], [0.85, 0.08, 0.06], 0); }),
      cage: part(s => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; s.limb([Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8], [Math.cos(a) * 0.55, 1.1, Math.sin(a) * 0.55], 0.04, 0.04, [0.55, 0.56, 0.62], 0, 5); } s.blob([0, 1.15, 0], [0.55, 0.1, 0.55], [0.35, 0.36, 0.42], 0, 9, 3); }),
      bomb: part(s => { s.blob([0, 0.22, 0], [0.24, 0.22, 0.24], [0.4, 0.36, 0.4], 0, 8, 6); s.box([0, 0.5, 0], [0.06, 0.12, 0.06], [1, 0.5, 0.1], 4); }),
      vines: disc([0.1, 0.25, 0.07], [0.07, 0.17, 0.05], s => spread(12, (x, z, i) => s.limb([x, 0.05, z], [x + Math.sin(i) * 0.25, 0.6, z + Math.cos(i) * 0.25], 0.06, 0.01, [0.2, 0.55, 0.12], 0, 5))),
      fire: part(s => { spread(7, (x, z, i) => s.blob([x * 0.4, 0.2 + (i % 3) * 0.14, z * 0.4], [0.1, 0.24, 0.1], i % 2 ? [1, 0.55, 0.08] : [1, 0.86, 0.3], 4, 6, 4)); s.box([0, 0.08, 0], [0.9, 0.12, 0.18], [0.35, 0.2, 0.1], 2); s.box([0, 0.1, 0], [0.18, 0.12, 0.9], [0.35, 0.2, 0.1], 2); })
    };
    const slab = part(s => { s.box([0, 0.5, 0], [2, 1, 2], [0.55, 0.45, 0.35], 2); s.box([0, 1.02, 0], [2.1, 0.08, 2.1], [0.85, 0.7, 0.2], 0); }), stone = part(s => { s.box([0, 0.5, 0], [2, 1, 2], [0.34, 0.31, 0.36], 2); s.box([0, 1.02, 0], [2.1, 0.08, 2.1], [0.7, 0.1, 0.06], 0); });
    const heap = part(s => s.blob([0, -0.12, 0], [2.15, 1.12, 2.15], [0.5, 0.32, 0.03], 0, 18, 9));
    /* the ones lying in the pile are lit like everything else (the glowing one turned a heap of them into one yellow cloud) */
    const fruit = [[1, 0.86, 0.1], [0.96, 0.7, 0.03], [1, 0.93, 0.3]].map(col => part(s => { const P = [[-0.34, 0.17], [-0.2, 0.02], [0, -0.04], [0.2, 0.02], [0.34, 0.19]]; for (let i = 0; i < 4; i++) s.limb([P[i][0], P[i][1], 0], [P[i + 1][0], P[i + 1][1], 0], [0.04, 0.09, 0.1, 0.085][i], [0.09, 0.1, 0.085, 0.035][i], col, 0, 6); s.box([0.36, 0.22, 0], [0.06, 0.07, 0.06], [0.35, 0.22, 0.05], 0); s.box([-0.35, 0.18, 0], [0.05, 0.05, 0.05], [0.2, 0.12, 0.03], 0); }));
    const kingCrown = part(s => { const gold = [1, 0.8, 0.12]; s.limb([0, -0.08, 0], [0, 0.14, 0], 0.34, 0.37, gold, 0, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = Math.cos(a) * 0.33, z = Math.sin(a) * 0.33; s.limb([x, 0.12, z], [x * 1.12, 0.46, z * 1.12], 0.11, 0.01, gold, 0, 5); s.blob([x * 1.14, 0.49, z * 1.14], [0.06, 0.06, 0.06], i % 2 ? [1, 0.2, 0.25] : [0.3, 0.75, 1], 5, 6, 4); } s.blob([0, 0.04, -0.36], [0.09, 0.09, 0.05], [1, 0.2, 0.25], 5, 6, 4); });
    mesh = { kingCrown, fruit, heap, THINGS, slab, stone, lidC: lidOf(LOOK_C), lidG: lidOf(LOOK_G), slats, bunch: prize, crateL, crateC, crateG, chute, peel, trap, bubble, circle, rock, cone: fan(0.55, 0.1), redBeam: beamOf([1, 0.1, 0.05]), redRing, banana, disc: fan(Math.PI, 0), rim: fan(Math.PI, 0.93), swat: fan(1.8, 0.12), grab: fan(0.6, 0.12),
      ring: part(s => { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, b = (i + 1) / 40 * 6.283, at = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r]; s.quad(at(a, 1, 0), at(b, 1, 0), at(b, 1, 0.09), at(a, 1, 0.09), [1, 0.9, 0.55], 4); s.quad(at(a, 0.93, 0), at(b, 0.93, 0), at(b, 1, 0), at(a, 1, 0), [1, 0.9, 0.55], 4); } }),
      beam: part(s => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; s.quad([Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [Math.cos(b), 1, Math.sin(b)], [Math.cos(a), 1, Math.sin(a)], [1, 0.92, 0.3], 4); } }),
      barrel: part(s => { s.limb([0, 0, 0], [0, 0.55, 0], 0.72, 0.86, [0.5, 0.3, 0.13], 2, 10); s.limb([0, 0.55, 0], [0, 1.1, 0], 0.86, 0.72, [0.55, 0.34, 0.15], 2, 10); for (const y of [0.18, 0.92]) s.limb([0, y, 0], [0, y + 0.1, 0], 0.83, 0.83, [0.25, 0.25, 0.3], 0, 10); }),
      bush: part(s => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.75 : 0; s.blob([Math.cos(a) * r, 0.55 + (i % 3) * 0.25, Math.sin(a) * r], [0.72, 0.62, 0.72], i % 2 ? [0.1, 0.36, 0.1] : [0.17, 0.46, 0.12], 3, 8, 5); } }),
      boulder: part(s => { const R = Arena.rng(9); s.blob([0, 0.9, 0], [1.25, 1, 1.2], [0.5, 0.47, 0.5], 2, 8, 6, 0.22, R); }),
      ...Object.fromEntries(Object.entries({ move: [0.2, 0.85, 1], guard: [0.45, 1, 0.6], attack: [1, 0.32, 0.18], build: [1, 0.76, 0.1], trick: [0.78, 0.45, 1] }).flatMap(([n, c]) => [['aura_' + n, part(s => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; s.box([Math.cos(a) * 1.5, 0.12, Math.sin(a) * 1.5], [i % 2 ? 0.34 : 0.2, 0.16, i % 2 ? 0.34 : 0.2], c, 5); } })], ['orb_' + n, part(s => { for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; s.box([Math.cos(a) * 1.25, (i % 2) * 0.5, Math.sin(a) * 1.25], [0.28, 0.28, 0.28], c, 5); s.box([Math.cos(a) * 1.25, (i % 2) * 0.5, Math.sin(a) * 1.25], [0.14, 0.5, 0.14], [1, 1, 1], 5); } })]])),
      bubble: part(s => { s.blob([0, 0, 0], [1.35, 1.35, 1.35], [0.55, 1, 0.9], 5, 12, 8); }),
      mud: part(s => { const R = Arena.rng(19); for (let i = 0; i < 5; i++) s.blob([(R() - 0.5) * 3, 0.3 + R() * 0.7, (R() - 0.5) * 2.4], [1 + R(), 0.55 + R() * 0.5, 0.9 + R() * 0.7], i % 2 ? [0.3, 0.17, 0.08] : [0.44, 0.27, 0.13], 0, 7, 4, 0.3, R); }),
      log: part(s => { s.limb([-1.7, 0.5, 0], [1.7, 0.5, 0], 0.5, 0.45, [0.42, 0.26, 0.12], 2, 9); for (const x of [-1.72, 1.72]) s.blob([x, 0.5, 0], [0.06, 0.4, 0.4], [0.82, 0.62, 0.34], 0, 8, 4); }),
      print: part(s => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; s.tri([0, 0, 0], [Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34], [Math.cos(b) * 0.34, 0, Math.sin(b) * 0.34], [1, 0.75, 0.15], 4, [0, -5, 0]); } }),
      pad: part(s => { s.limb([0, 0, 0], [0, 0.28, 0], 1.7, 1.55, [0.2, 0.2, 0.26], 0, 14); s.limb([0, 0.28, 0], [0, 0.42, 0], 1.3, 1.25, [1, 0.3, 0.55], 5, 14); s.box([0, 0.46, 0], [0.34, 0.06, 1.1], [1, 0.95, 0.3], 5); s.box([0, 0.47, -0.25], [1, 0.06, 0.3], [1, 0.95, 0.3], 5); }),
      post: part(s => { s.limb([0, -1, 0], [0, 2.6, 0], 0.2, 0.16, [0.45, 0.3, 0.14], 2, 7); s.blob([0, 2.6, 0], [0.3, 0.3, 0.3], [1, 0.8, 0.12], 5, 7, 4); }),
      rope: part(s => s.box([0, 0, 0.5], [0.07, 0.07, 1], [0.1, 0.08, 0.07], 4)),
      vine: part(s => { for (let i = 0; i < 10; i++) { s.limb([Math.sin(i) * 0.12, -i * 0.38, 0], [Math.sin(i + 1) * 0.12, -(i + 1) * 0.38, 0], 0.09, 0.09, [0.12, 0.42, 0.1], 3, 5); if (i % 2) s.blob([Math.sin(i) * 0.12 + 0.2, -i * 0.38, 0], [0.22, 0.08, 0.14], [0.22, 0.62, 0.16], 3, 6, 3); } s.blob([0, 0.45, 0], [1.1, 0.45, 1.1], [0.1, 0.36, 0.1], 3, 8, 4); }),
      plank: part(s => { for (let i = -2; i <= 2; i++) s.box([i * 0.5, -0.12, 0], [0.45, 0.2, 2.5], i % 2 ? [0.6, 0.4, 0.2] : [0.5, 0.32, 0.15], 2); }),
      car: part(s => { s.box([0, 0.75, 0], [2.2, 0.8, 4], [0.9, 0.15, 0.1], 0); s.box([0, 1.4, 0.2], [1.9, 0.65, 2], [0.5, 0.85, 1], 0); for (const x of [-1.1, 1.1]) for (const z of [-1.3, 1.3]) s.blob([x, 0.45, z], [0.2, 0.45, 0.45], [0.05, 0.05, 0.06], 0, 8, 5); for (const x of [-0.7, 0.7]) s.blob([x, 0.8, -2.02], [0.22, 0.18, 0.06], [1, 0.95, 0.5], 5, 6, 4); }),
      tumble: part(s => { const R = Arena.rng(5); for (let i = 0; i < 26; i++) { const a = R() * 6.28, b = R() * 3.14, p = [Math.cos(a) * Math.sin(b) * 1.3, Math.cos(b) * 1.3, Math.sin(a) * Math.sin(b) * 1.3]; s.limb([-p[0], -p[1], -p[2]], p, 0.05, 0.05, [0.62, 0.45, 0.2], 0, 4); } }),
      snowball: part(s => { const R = Arena.rng(6); s.blob([0, 0, 0], [1.6, 1.5, 1.6], [0.94, 0.96, 1], 0, 10, 7, 0.14, R); }),
      prize: part(s => Season.prize(s)),
      flag: part(s => { s.limb([0, 0, 0], [0, 6, 0], 0.16, 0.12, [0.45, 0.3, 0.16], 0, 6); s.quad([0, 6, 0], [2.6, 5.6, 0], [2.6, 4.3, 0], [0, 4.5, 0], [0.15, 0.85, 0.35], 4); s.quad([0, 6, 0.01], [0, 4.5, 0.01], [2.6, 4.3, 0.01], [2.6, 5.6, 0.01], [0.15, 0.85, 0.35], 4); }) };
    /* chat: enter to type, or the buttons */
    const input = el.say.querySelector('input'), quick = el.say.querySelector('.quick');
    for (const q of ['follow me', 'distract him', 'go go go', 'wait', 'help', 'lol']) { const b = document.createElement('button'); b.textContent = tr(q); b.dataset.t = q; b.addEventListener('pointerdown', e => { e.preventDefault(); sayIt(q); closeSay(); }); quick.appendChild(b); }
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { if (!randoms) sayIt(input.value); closeSay(); } if (e.key === 'Escape') closeSay(); });
    el.chatbtn.addEventListener('click', () => (el.say.classList.contains('open') ? closeSay() : openSay(false)));
    input.addEventListener('focus', () => { el.say.classList.add('open'); for (const k in keys) keys[k] = false; });
    input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input && !matchMedia('(pointer: coarse)').matches) el.say.classList.remove('open'); }, 150));
    const send = document.createElement('button'); send.textContent = tr('SEND'); send.dataset.t = 'SEND'; send.addEventListener('pointerdown', e => { e.preventDefault(); sayIt(input.value); closeSay(); }); el.say.querySelector('.row').appendChild(send);
    el.throw.addEventListener('pointerdown', e => { e.preventDefault(); wake(); tapped.toss = true; if (!me.carry) doEmote(); });
    $('mic').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleMic(); });
    $('splash').addEventListener('pointerdown', e => { e.preventDefault(); doSplash(); });
    $('peel').addEventListener('pointerdown', e => { e.preventDefault(); doPeel(); });
    $('ping').addEventListener('pointerdown', e => { e.preventDefault(); doPing(me && me.state !== 'alive' ? 1 : me && me.carry ? 1 : 0); });
  }
  function openSay(focus) { focus = focus && !randoms; el.say.classList.add('open'); for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); if (focus) setTimeout(() => el.say.querySelector('input').focus(), 0); }
  function closeSay() { const i = el.say.querySelector('input'); i.value = ''; i.blur(); el.say.classList.remove('open'); }
  /* the chimp's tricks: throw a peel, shout */
  const canTrick = () => H && H.phase === 'play' && me && me.id >= 0 && !inMenu && !cine;
  const doPeel = () => { if (!canTrick() || me.state !== 'alive') return; wake(); if (online) session.peel(yaw); else Heist.peel(H, me.id, yaw); };
  const ballTime = () => !!H && H.game === 'ball';
  const doSplash = () => { if (!canTrick() || me.state !== 'alive' || !ballTime()) return; wake(); if (online) session.splash(yaw); else Heist.splash(H, me.id, yaw); };
  const doPing = n => { if (!canTrick()) return; wake(); if (online) session.ping(n); else Heist.ping(H, me.id, n); };
  let micHint = '', fpsCount = 0, framesAt = 0, fps = 0;
  /* in an online match, a small line saying how good the connection and the frame rate are */
  function netInfo() {
    const box = $('net'), on = started && !inMenu && !cine; box.style.display = on ? 'block' : 'none'; if (!on) return;
    const text = (online && Party.on ? (Party.host ? 'HOST' : 'PING ' + (Party.rtt || '-') + ' MS') + ' · ' + (Party.allDirect ? 'DIRECT' : 'RELAY') + ' · ' : '') + fps + ' FPS'; if (box.textContent !== text) box.textContent = text;
  }
  async function toggleMic() { wake(); const why = await Voice.toggle(); if (why) notice(tr(why), true); }
  let micAt = 0;
  function micButton() {
    if (performance.now() < micAt) return; micAt = performance.now() + 300; Voice.check();
    const b = $('mic'), show_ = started && !inMenu && online && Party.on && !Party.random;
    if (show_ && H.phase === 'play' && micHint !== Party.code) { micHint = Party.code; if (Menu.Acc.name) Social.friends().catch(() => {}); notice(tr(matchMedia('(pointer: coarse)').matches ? 'Tap MIC OFF to turn your mic on' : 'Press N to turn your mic on')); }
    netInfo();
    if (!started || inMenu || H.phase !== 'play') { const q = $('sure'); if (q.style.display === 'flex') q.style.display = 'none'; }
    const heard = show_ ? Voice.news() : ''; if (heard) notice(tr(heard.text, heard.name), heard.bad); b.style.display = show_ ? 'block' : 'none';
    const word = tr(Voice.mic ? 'MIC ON' : 'MIC OFF') + (matchMedia('(pointer: coarse)').matches ? '' : ' [N]'); if (show_ && b.textContent !== word) b.textContent = word; b.classList.toggle('on', Voice.mic);
  }
  /* every button, in tiny letters in the bottom corner (computers; a phone has its buttons on the screen) */
  const HOW_KONG = [['WASD', 'MOVE'], ['CLICK', 'PUNCH'], ['RIGHT CLICK', 'THROW ROCKS'], ['SPACE', 'LEAP', 'leap'], ['1-8', 'ATTACKS'], ['Z X', 'TOOLS'], ['Q E R F', 'CRATE FINDS'], ['T', 'CHAT']];
  /* the gorilla's attack bar: number keys 1 to 8, each square filling up again while it rests */
  const BAR = [['slam', 'rock', 'THROW ROCKS'], ['grab', 'grab', 'GRAB'], ['spin', 'spin', 'SPIN'], ['roar', 'roar', 'ROAR'], ['rock', 'slam', 'BOULDER'], ['clap', 'clap', 'CLAP'], ['charge', 'dash', 'CHARGE'], ['mud', 'mud', 'AVALANCHE']];
  let barText = '';
  function attackBar(on) {
    const box = $('gbar'), g = H.gorilla;
    const text = !on ? '' : BAR.map(([k, ic, name], i) => { const left = Math.ceil(g.cds[k]), part = Math.round(g.cds[k] / Heist.GKEYS.cd[k] * 20) * 5;
      return '<button data-k="' + k + '"' + (left > 0 || g.stam < (Heist.GKEYS.cost[k] || 0) ? ' class="wait"' : '') + '><s style="height:' + Math.min(100, part) + '%"></s><u>' + (i + 1) + '</u><i style="--ic:var(--ic-' + ic + ')"></i><b>' + tr(name) + '</b>' + (left > 0 ? '<em>' + left + '</em>' : '') + '</button>'; }).join('');
    if (text === barText) return; barText = text; box.innerHTML = text; box.style.display = on ? 'flex' : 'none'; document.body.classList.toggle('barred', !!on);
  }
  let howText = '', fine = null;
  function howto() {
    const box = $('howto'); if (!fine) fine = matchMedia('(pointer: coarse)');
    const on = started && H.phase === 'play' && !cine && !inMenu && !fine.matches;
    attackBar(on && kong());
    let text = '';
    if (on && kong()) text = HOW_KONG.map(([k, what, cd]) => { const left = cd ? Math.ceil(H.gorilla.cds[cd]) : 0; return '<div' + (left > 0 ? ' class="wait"' : '') + '><span>' + tr(what) + (left > 0 ? ' ' + left + 's' : '') + '</span><b>' + tr(k) + '</b></div>'; }).join('');
    if (text === howText) return; howText = text; box.innerHTML = text; box.style.display = text ? 'block' : 'none';
    $('left').style.bottom = text ? box.offsetHeight + 16 + 'px' : '';
  }
  function key(e, code) {
    code = code || e.code;
    if (e.target && e.target.tagName === 'INPUT') return true;
    if (inMenu) return true;
    if (lobby) return false;
    if (code === 'KeyN' && online) { if (!e.repeat) toggleMic(); return true; }
    if (kong()) {          /* numbers are attacks, Z X the tools, Q E R F what you found in crates */
      const d = /^(?:Digit|Numpad)([1-8])$/.exec(e.code), tool = ['KeyZ', 'KeyX'].indexOf(e.code), find = ['KeyQ', 'KeyE', 'KeyR', 'KeyF'].indexOf(e.code);
      if (d || tool >= 0 || find >= 0) { e.preventDefault(); if (!e.repeat) { if (d) { wake(); tapped['g_' + BAR[d[1] - 1][0]] = true; } else if (tool >= 0) useTool(tool); else useSlot(find); } return true; }
    }
    if (!kong() && (code === 'KeyB' || code === 'KeyG' || code === 'KeyZ' || code === 'KeyX')) { if (!e.repeat) { if (code === 'KeyB') doSplash(); else if (code === 'KeyG') doPeel(); else doPing(code === 'KeyZ' ? 0 : 1); } return true; }
    const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n) { e.preventDefault(); if (!e.repeat) { if (+n[1] <= 2) useTool(+n[1] - 1); else useSlot(+n[1] - 3); } return true; }
    if (e.code === 'Enter' || e.code === 'KeyT') { e.preventDefault(); if (H.phase !== 'play' && el.screen.style.display !== 'none') { if (!guest()) again(); return true; } openSay(true); return true; }
    return false;
  }

  /* ---------- a match ---------- */
  function match(seed, theme) {
    { const q = pending && pending.gorilla; gorLook = cleanLook(q && (q.look || (q.local ? myLook() : BOT_LOOKS[q.name]))); }
    const pending_humans = pending && pending.humans; H = Heist.createMatch(seed, theme, pending ? pending.humans : null, pending ? pending.gorilla : null, pending ? pending.cast : null, pending ? pending.rules : null); const seat = pending ? pending.seat : 0; pending = null;
    { const people = pending_humans; H.chimps.forEach(c => { const h = people && people.find(q => q.seat === c.id); c.look = h ? cleanLook(h.chimp || (h.local ? myChimp() : null)) : c.player ? myChimp() : c.chimp ? cleanLook(c.chimp) : BOT_CHIMPS[c.name] || cleanLook(); }); }
    H.chimps.forEach(c => { c.type = (c.look && c.look[5]) || 0; c.G.p.quick = c.type === 1 ? 1.08 : 1; });
    me = seat >= 0 ? H.chimps[seat] : { id: -1, name: H.gorilla.name, col: '#ff6a4a', state: 'alive', carry: false, pry: 0, mash: 0, G: { L: H.L, t: 0, events: [], p: Arena.newPlayer(H.gorilla.pos) } };
    const k = seat < 0; document.body.classList.toggle('gor', k); held = {}; reveal = 0; if (k) { yaw = H.gorilla.face; pitch = -0.28; }
    for (const [id, a, b] of [['jump', 'JUMP', 'LEAP'], ['slide', 'SLIDE', 'SLAM'], ['roll', 'ROLL', 'SPIN']]) document.getElementById(id).textContent = tr(k ? b : a);
    others = H.chimps.filter(c => c !== me).map(c => ({ c, shown: newShown(), prev: c.G.p.pos.slice(), em: null }));
    gor = { shown: newShown(), prev: H.gorilla.pos.slice(), p: { pos: H.gorilla.pos.slice(), vel: [0, 0, 0], face: H.gorilla.face, stride: 0, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null, size: RULES.size, heavy: true, poseFn: gorillaPose } };
    Ambient.calm(); Music.wind(0); for (const t of tags.values()) t.remove(); tags = new Map(); bubbles = new Map(); rings = []; active.clear(); rolling2.length = 0; mudAt = 0; slides = 0; pancakes.length = 0; calledLast = false; calledHalf = false; lastTick = 0; flying.length = 0; clouds.length = 0; stars.length = 0; shards.length = 0; later.length = 0; marks_.length = 0; thudded.clear(); freezeT = 0; gWas = ''; gAir = false; trails.clear(); steps.clear(); lumps.length = 0; chatShown = -1; el.chat.textContent = ''; watch = (me.id + 1) % H.chimps.length; overAt = 0; latch = 0;
    camDist = 6; el.screen.style.display = 'none'; skinned = '';
    return me.G;
  }
  /* solo: you and three computer chimps */
  function begin(strangers) { own = false; wake(); if (online || Party.on) leaveRoom(); randoms = strangers === true; if (randoms && !cast) newCast(); document.body.classList.toggle('randoms', randoms); startRound(); }
  /* the host of a room starts everyone off */
  function beginRoom() { if (!Party.host) return; endLobby(); wake(); randoms = Party.random; if (randoms && !cast) newCast(); startRound(); }
  function leaveRoom() { Voice.stop(); stopVote(); own = false; online = false; randoms = false; cast = null; session.stop(); Party.leave(); }
  function toMenu() { if (lobby) { lobby = null; document.body.classList.remove('lobby'); } Voice.stop(); stopVote(); own = false; randoms = false; cast = null; document.body.classList.remove('randoms'); if (rolling) { clearInterval(rolling); clearTimeout(rolling); rolling = null; } if (el.roll) el.roll.style.display = 'none'; if (online || Party.on) leaveRoom(); document.body.classList.remove('gor'); started = false; cine = null; inMenu = true; el.screen.style.display = 'none'; document.body.classList.remove('cine'); document.body.classList.add('menu'); if (document.pointerLockElement) document.exitPointerLock(); closeSay(); newMap(1 + (Math.random() * 1e6 | 0)); menuSet = makeMenuScene(); Menu.open(); }
  function replayButton() {
    const row = el.screen.querySelector('.row2'); if (!row || !clip || clip.length < 20 || row.querySelector('[data-replay]')) return;
    const b = document.createElement('button'); b.textContent = tr('REPLAY'); b.dataset.replay = '1'; b.addEventListener('click', e => { e.stopPropagation(); startReplay(); }); row.appendChild(b);
  }
  function card(html, button, go) { queueMicrotask(replayButton); el.screen.style.display = 'flex'; el.screen.innerHTML = '<div class="card">' + html + '<div class="row2"><button data-go>' + button + '</button><button data-menu>' + tr('MENU') + '</button></div></div>'; const b = el.screen.querySelector('[data-go]'); if (go) b.addEventListener('click', go); else b.disabled = true; el.screen.querySelector('[data-menu]').addEventListener('click', toMenu); }
  /* a silly title for each chimp who stood out, one each: most bananas, most smacked, most flattened, never touched */
  function titles() {
    const out = new Map(), left = () => H.chimps.filter(c => !c.gone && !out.has(c.id));
    const give = (name, value, least) => { const best = left().reduce((a, c) => (!a || (least ? value(c) < value(a) : value(c) > value(a)) ? c : a), null); if (best && (least || value(best) > 0)) out.set(best.id, tr(name)); };
    give('BANANA HERO', c => c.score); give('PUNCHING BAG', c => c.hits); give('PANCAKE', c => c.deaths); give('UNTOUCHABLE', c => c.hits + c.deaths, true);
    return out;
  }
  function results() {
    const won = (H.phase === 'won') !== kong(); keepBest();
    if (H.mode && H.mode !== 'double') {
      const line = Modes.hiding(H) ? (H.mode === 'seek' ? (won ? tr('You found every one of them.') : tr('{0} chimps stayed hidden.', H.score)) : won ? tr('You were never all found.') : tr('He found every chimp.')) : H.mode === 'survival' ? tr('You lasted {0}.', clockText(H.modeT)) : H.mode === 'king' ? tr('You held the pile for {0} seconds.', H.score) : H.mode === 'boss' ? tr(won ? 'The boss is beaten.' : 'He had {0} health left.', H.goal - H.score) : H.mode === 'daily' ? (won ? tr('Done in {0}.', clockText(H.t)) : tr('He kept them: {0} of {1}.', H.score, H.goal)) : H.mode === 'tag' ? tr(won ? (kong() ? 'You caught every chimp.' : 'You got away.') : kong() ? 'Somebody got away.' : 'Everyone was caught.') : H.mode === 'rush' ? tr('You banked {0}.', H.score) : won ? tr('The bananas are yours.') : tr('He kept them: {0} of {1}.', H.score, H.goal);
      const hidden = Modes.hiding(H) ? H.chimps.filter(c => c.state === 'alive') : []; card('<h1 class="' + (H.mode === 'survival' ? 'win' : won ? 'win' : 'lose') + '">' + tr(H.mode === 'survival' ? 'TIME' : won ? 'YOU WIN' : 'YOU LOSE') + '</h1><div class="low"><p>' + line + '</p>' + (hidden.length ? '<p>' + tr('Still hidden: {0}', hidden.map(c => label(c.name)).join(', ')) + '</p>' : '') + earned() + '</div>', tr('AGAIN'), again); if (document.pointerLockElement) document.exitPointerLock(); return;
    }
    card('<h1 class="' + (won ? 'win' : 'lose') + '">' + tr(won ? 'YOU WIN' : 'YOU LOSE') + '</h1><div class="low"><p>' + (kong() ? (won ? tr('You kept your bananas. They got {0}.', H.score) : tr('They took all your bananas.')) : won ? tr('The bananas are yours.') : tr('He kept them: {0} of {1}.', H.score, H.goal)) + ' · ' + tr('Round {0} · wins {1} · losses {2}', round, wins, losses) + '</p><table><tr><th></th><th>' + tr('bananas') + '</th><th>' + tr('smacked') + '</th><th>' + tr('knocked out') + '</th></tr>'
      + (T_ => H.chimps.map(c => '<tr style="color:' + c.col + '"><td>' + esc(label(c.name)) + (T_.has(c.id) ? ' <small class="title">' + esc(T_.get(c.id)) + '</small>' : '') + '</td><td>' + c.score + '</td><td>' + c.hits + '</td><td>' + c.deaths + '</td></tr>').join(''))(titles()) + '</table>' + earned() + '</div>', tr(guest() ? 'WAITING FOR HOST' : 'NEXT ROUND'), guest() ? null : again);
    if (document.pointerLockElement) document.exitPointerLock();
    if (randoms && !guest()) { const r = round; setTimeout(() => { if (randoms && !inMenu && round === r) again(); }, 12000); }          /* strangers do not wait on anyone's button */
  }
  /* panels painted from the world you are in: its stone for the bricks, its ground for the grass on top */
  let skinned = '';
  function skin() {
    if (!H || skinned === H.L.map) return; skinned = H.L.map;
    const R = Arena.rng(9), tile = (w, h, paintPx) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = paintPx(x, y); if (col) { g.fillStyle = 'rgb(' + col.map(v => Math.round(clamp(v, 0, 1) * 255)).join() + ')'; g.fillRect(x, y, 1, 1); } } return 'url(' + c.toDataURL() + ')'; };
    const bricks = base => tile(16, 16, (x, y) => { const row = y >> 2, joint = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7, block = ((x + (row % 2) * 4) >> 3) + row * 3, k = (joint ? 0.55 : 0.9 + (block * 37 % 5) * 0.06) + (R() - 0.5) * 0.14; return base.map(v => v * k); });
    const grassTop = T.cap, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), stone = mix(T.stone, [0.16, 0.14, 0.24], 0.42);
    const drip = Array.from({ length: 16 }, () => 2 + ((R() * 4) | 0));
    const vars = { brick: bricks(stone), brickdark: bricks(stone.map(v => v * 0.68)), wood: tile(16, 16, (x, y) => { const k = (y % 5 === 4 ? 0.6 : 0.92 + ((y / 5) | 0) % 2 * 0.12) + (R() - 0.5) * 0.14; return [0.56 * k, 0.36 * k, 0.17 * k]; }), grass: tile(16, 6, (x, y) => (y < drip[x] ? grassTop.map(v => v * (y === 0 ? 1.45 : 1.1 + (R() - 0.5) * 0.3)) : null)) };
    for (const k in vars) document.body.style.setProperty('--' + k, vars[k]);
    document.body.style.setProperty('--trim', 'rgb(' + T.cap.map(v => Math.round(Math.min(1, v * 1.5) * 255)).join() + ')');
  }
  const clock2 = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  /* the messages at the top of the screen go one under another, never on top of each other */
  let stacked = 0;
  function stack() {
    if (stacked++ % 6) return;          /* ten times a second is plenty, and it asks the browser to measure things */
    let y = 0; const top = $('top').getBoundingClientRect(); if (top.height) y = top.bottom + 6;
    for (const id of ['ring', 'lesson', 'power', 'banner', 'used']) {
      const e = $(id); if (!e) continue; if (e.style.top) e.style.removeProperty('top');
      const c = getComputedStyle(e); if (c.display === 'none' || (+c.opacity < 0.05 && !e.getAnimations().some(a => a.playState === 'running'))) continue;
      const at = e.offsetTop, to = Math.max(at, y); if (to > at) e.style.setProperty('top', to + 'px', 'important'); y = to + e.offsetHeight + 8;
    }
  }
  function show(text) { el.banner.textContent = text; el.banner.classList.remove('hype'); el.banner.style.animation = 'none'; void el.banner.offsetWidth; el.banner.style.animation = ''; }
  /* the announcer: one big silly word, with what happened in small letters under it */
  function shout(word, sub) { show(tr(word)); el.banner.classList.add('hype'); if (sub) { const s = document.createElement('small'); s.textContent = sub; el.banner.appendChild(s); } }

  /* which song fits this very moment */
  let heat = 0, ticked = 0;
  function score(dt) {
    if (cine) { Music.mood('podium'); return; }
    if (inMenu || !started || !H || H.phase !== 'play') { if (!H || H.phase === 'play' || inMenu) Music.mood(inMenu && Menu.page === 'locker' ? 'locker' : 'menu'); return; }
    if (voting || rolling) { Music.mood('menu'); return; }
    if (shownNow($('loadout'))) { Music.mood('locker'); return; }
    const g = H.gorilla, apart = p => Math.hypot(p[0] - g.pos[0], p[2] - g.pos[2]);
    const danger = kong() ? H.chimps.some(c => c.state === 'alive' && (c.carry || apart(c.G.p.pos) < 16)) : me.state === 'held' || me.carry || (me.state === 'alive' && (g.target === me.id && g.state !== 'guard' || apart(me.G.p.pos) < 18));
    heat = danger ? 4 : Math.max(0, heat - dt);
    Music.mood(H.final ? 'final' : heat > 0 ? 'chase' : 'play');
    const left = Math.ceil(H.left); if (left <= 10 && left > 0 && left !== ticked) { ticked = left; beep(1200, 1200, 0.07, 'square', 0.09); }
  }
  const shownNow = e => !!e && e.style.display !== 'none' && e.style.display !== '';

  /* lie flat on the mountain: tipped to match the slope under it, so no edge floats or sinks. Up on a roof it stays level */
  function seat(x, y, z, yaw, r) {
    const d = Math.max(0.5, Math.min(r || 1, 3)), h = (a, b) => Arena.height(H.L, a, b);
    let nx = 0, ny = 1, nz = 0;
    if (Math.abs(y - h(x, z)) < 0.7) { nx = (h(x - d, z) - h(x + d, z)) / (2 * d); nz = (h(x, z - d) - h(x, z + d)) / (2 * d); const l = Math.hypot(nx, 1, nz); nx /= l; ny = 1 / l; nz /= l; }
    let ax = Math.cos(yaw || 0), ay = 0, az = -Math.sin(yaw || 0); const k = ax * nx + az * nz; ax -= nx * k; ay -= ny * k; az -= nz * k; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
    return new Float32Array([ax, ay, az, 0, nx, ny, nz, 0, ay * nz - az * ny, az * nx - ax * nz, ax * ny - ay * nx, 0, x, y, z, 1]);
  }

  /* ---------- cartoon effects, all solid low-poly pieces like the rest of the world: dust clouds, flying debris, comic
     impact stars and confetti. No glows or beams ---------- */
  let flying = [], clouds = [], stars = [], shards = [], later = [], fxSet = null, trailAt = 0; const thudded = new Set();
  const CONFETTI = [[1, 0.25, 0.25], [0.25, 0.65, 1], [1, 0.85, 0.15], [0.35, 0.85, 0.3], [0.85, 0.4, 0.95]];
  /* each world kicks up its own stuff: dust, ground bits, stones and leaves */
  const WORLD_BITS = {
    jungle: [[0.66, 0.52, 0.34], [0.42, 0.25, 0.11], [0.56, 0.54, 0.62], [0.32, 0.68, 0.16]],
    desert: [[0.84, 0.66, 0.38], [0.72, 0.5, 0.22], [0.66, 0.46, 0.3], [0.55, 0.62, 0.2]],
    snow: [[0.74, 0.83, 0.96], [0.86, 0.93, 1], [0.6, 0.72, 0.9], [0.16, 0.46, 0.34]],
    space: [[0.46, 0.42, 0.6], [0.3, 0.26, 0.42], [0.55, 0.52, 0.66], [0.45, 0.85, 1]],
    volcano: [[0.6, 0.52, 0.5], [1, 0.42, 0.06], [0.2, 0.16, 0.17], [1, 0.76, 0.12]],
    candy: [[0.96, 0.64, 0.76], [0.42, 0.22, 0.14], [0.6, 0.88, 0.76], [1, 0.4, 0.6]],
    beach: [[0.88, 0.74, 0.48], [0.82, 0.64, 0.36], [0.62, 0.58, 0.56], [0.2, 0.66, 0.3]],
    haunted: [[0.48, 0.42, 0.58], [0.24, 0.18, 0.22], [0.4, 0.4, 0.5], [0.34, 0.58, 0.42]],
    canyon: [[0.76, 0.44, 0.26], [0.62, 0.3, 0.14], [0.7, 0.42, 0.3], [0.5, 0.55, 0.18]],
    city: [[0.62, 0.61, 0.64], [0.34, 0.3, 0.3], [0.5, 0.5, 0.56], [0.9, 0.88, 0.8]]
  };
  const fxSets = new Map();
  const fxParts = () => { const th = WORLD_BITS[H.L.theme] ? H.L.theme : 'jungle'; fxSet = fxSets.get(th); if (fxSet) return fxSet; const [DUST, DIRT, STONE, LEAF] = WORLD_BITS[th], lit = DUST.map(v => Math.min(1, v * 1.18)); fxSets.set(th, fxSet = {
    cloud: part(s => { s.blob([0, 0, 0], [0.5, 0.42, 0.5], DUST, 0, 8, 6); s.blob([0.34, -0.08, 0.14], [0.32, 0.28, 0.32], DUST, 0, 7, 5); s.blob([-0.3, -0.06, -0.2], [0.34, 0.3, 0.34], DUST, 0, 7, 5); s.blob([-0.05, 0.22, 0.1], [0.3, 0.26, 0.3], lit, 0, 7, 5); }),
    dirt: part(s => s.blob([0, 0, 0], [0.2, 0.16, 0.19], DIRT, 2, 5, 3)),
    stone: part(s => s.box([0, 0, 0], [0.3, 0.24, 0.27], STONE, 2)),
    wood: part(s => s.box([0, 0, 0], [0.5, 0.1, 0.13], [0.62, 0.39, 0.15], 0)),
    leaf: part(s => { s.box([0, 0, 0], [0.26, 0.03, 0.14], LEAF, 0); s.box([0.16, 0, 0], [0.1, 0.025, 0.07], LEAF.map(v => Math.min(1, v * 1.25)), 0); }),
    shard: part(s => { s.limb([0, 0, -0.5], [0, 0, 0.5], 0.015, 0.075, [1, 0.95, 0.75], 4, 4); }),
    confetti: CONFETTI.map(c => part(s => s.box([0, 0, 0], [0.22, 0.02, 0.13], c, 4))),
    /* a comic-book hit: a jagged yellow star with a white heart, and a dark rim drawn just behind */
    star: part(s => { const ring = (R, r, z, col) => { const p = i => { const a = i / 18 * 6.283, q = i % 2 ? r : R * (i % 4 ? 0.8 : 1); return [Math.cos(a) * q, Math.sin(a) * q, z]; }; for (let i = 0; i < 18; i++) { s.tri([0, 0, z], p(i), p(i + 1), col, 4); s.tri([0, 0, z], p(i + 1), p(i), col, 4); } }; ring(1.14, 0.62, -0.01, [0.1, 0.05, 0.03]); ring(1, 0.52, 0.01, [1, 0.82, 0.08]); ring(0.55, 0.3, 0.03, [1, 1, 0.94]); })
  }); return fxSet; };
  const thrifty = () => (Settings.get('lite') ? 0.35 : Settings.get('low') ? 0.6 : 1);
  /* bits that fly up, bounce and shrink away. kind: banana, dirt, stone, wood, leaf or confetti */
  function chunks(pos, kind, n, out, up, big, life) {
    n = Math.max(1, Math.round(n * thrifty()));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.35 + Math.random() * 0.65) * out; flying.push({ kind, c: Math.random() * 5 | 0, p: [pos[0], pos[1], pos[2]], v: [Math.cos(a) * v, up * (0.55 + Math.random() * 0.6), Math.sin(a) * v], t: 0, spin: Math.random() * 6, big: (big || 1) * (0.75 + Math.random() * 0.55), life: (life || 1.4) * (0.8 + Math.random() * 0.4) }); }
    if (flying.length > 170) flying.splice(0, flying.length - 170);
  }
  function cloud(x, y, z, vx, vy, vz, size, life) { clouds.push({ p: [x, y, z], v: [vx, vy, vz], size, t: 0, life, spin: Math.random() * 6 }); if (clouds.length > 70) clouds.shift(); }
  /* a ring of dust rolling outwards along the ground */
  function ringPuff(pos, r, size) {
    const n = Math.round(clamp(r * 1.4, 6, 13) * thrifty());
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.8, v = r * (1.3 + Math.random() * 1.2), x = pos[0] + Math.cos(a) * 0.8, z = pos[2] + Math.sin(a) * 0.8; cloud(x, Arena.height(H.L, x, z) + Math.max(0, pos[1] - Arena.height(H.L, pos[0], pos[2])) + 0.3, z, Math.cos(a) * v, 0.8, Math.sin(a) * v, (size || 1) * (0.3 + Math.random() * Math.random() * 0.9), 0.4 + Math.random() * 0.35); }
  }
  function poof(pos, size) { for (let i = 0, n = Math.round(7 * thrifty()); i < n; i++) { const a = Math.random() * 6.283; cloud(pos[0], pos[1] + 0.4 + Math.random(), pos[2], Math.cos(a) * 3.5 * size, Math.random() * 3, Math.sin(a) * 3.5 * size, size * (0.7 + Math.random() * 0.6), 0.45 + Math.random() * 0.25); } }
  const impactStar = (pos, size, high) => { stars.push({ p: [pos[0], pos[1] + (high === undefined ? 1.3 : high), pos[2]], size, t: 0, turn: Math.random() * 6 }); if (stars.length > 8) stars.shift(); };
  function streaks(at, n, speed, long) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.6, up = Math.random() * 1.1 - 0.25, v = speed * (0.7 + Math.random() * 0.6); shards.push({ p: [at[0] + Math.cos(a) * 0.6, at[1], at[2] + Math.sin(a) * 0.6], v: [Math.cos(a) * v, up * v, Math.sin(a) * v], t: 0, long }); } if (shards.length > 60) shards.splice(0, shards.length - 60); }
  const soon = (secs, fn) => { if (later.length < 24) later.push({ t: secs, fn }); };
  /* a big hit: everything stops for a blink, the screen jumps, a star, dust and bananas */
  function wham(pos, mine) {
    const close = mine ? 1 : near(pos); if (close < 0.2) return;
    shake = Math.max(shake, mine ? 1.5 : 0.7 * close); if (mine) freezeT = Math.max(freezeT, 0.09);
    const at = [pos[0], pos[1] + 1.2, pos[2]], here = pos.slice();
    punch = Math.max(punch, mine ? 0.14 : 0.06 * close); streaks(at, mine ? 8 : 5, mine ? 22 : 16, mine ? 1.5 : 1.1); soon(0.14, () => ringPuff(here, mine ? 5 : 3.5, mine ? 1.1 : 0.8));
    impactStar(pos, mine ? 1.2 : 1); poof(pos, mine ? 1.1 : 0.8); chunks(at, 'banana', mine ? 5 : 3, 9, 13, 1, 1.4); chunks(at, 'dirt', mine ? 6 : 3, 8, 9);
  }
  /* what each thing that happens looks like. Sounds and words are react2's business */
  function drama(e) {
    const who = e.id === -1 ? null : H.chimps[e.id], at = e.pos || (e.id === -1 ? H.gorilla.pos : who && (who === me ? G.p.pos : who.G.p.pos));
    if (e.k === 'go') { for (const c of H.chimps) if (c.state === 'alive') poof(c === me ? G.p.pos : c.G.p.pos, 0.9); ringPuff(H.gorilla.pos, 9, 1.6); chunks([H.pile[0], H.pile[1] + 3, H.pile[2]], 'banana', 14, 9, 14); return; }
    if (e.k === 'won' || e.k === 'lost') { const p = [H.pile[0], H.pile[1] + 5, H.pile[2]]; chunks(p, 'confetti', 40, 14, 15, 1.3, 2.4); chunks(p, 'banana', 10, 10, 16, 1.1, 2); return; }
    if (e.k === 'rage') { ringPuff(H.gorilla.pos, 10, 1.7); chunks([H.gorilla.pos[0], H.gorilla.pos[1] + 1, H.gorilla.pos[2]], 'stone', 16, 9, 13, 1.4); return; }
    if (e.k === 'final') { ringPuff(H.pile, 14, 1.8); return; }
    if (!at) return;
    const top = [at[0], at[1] + 1.4, at[2]];
    if (e.k === 'pick') { chunks(top, 'banana', 6, 4, 9, 0.9, 1); impactStar(at, 0.9, 2.4); }
    else if (e.k === 'score') { punch = Math.max(punch, 0.1 * near(at)); chunks(top, 'confetti', 20, 8, 13, 1.1, 1.8); chunks(top, 'banana', 5, 6, 12); ringPuff(at, 4, 0.9); }
    else if (e.k === 'slam') { punch = Math.max(punch, 0.14 * near(at)); streaks([at[0], at[1] + 0.8, at[2]], 14, 24, 2); soon(0.16, () => ringPuff(at, (e.r || 8) * 0.6, 1.1)); ringPuff(at, e.r || 8, 1.5); chunks([at[0], at[1] + 0.5, at[2]], 'dirt', 18, 11, 13, 1.7); chunks([at[0], at[1] + 0.5, at[2]], 'stone', 8, 10, 11, 1.3); chunks([at[0], at[1] + 0.5, at[2]], 'leaf', 10, 9, 9); }
    else if (e.k === 'swing') { ringPuff(at, 4, 1); }
    else if (e.k === 'slipped') { poof(at, 1.7); ringPuff(at, 6, 1.4); impactStar(at, 1.7, 5); streaks([at[0], at[1] + 3, at[2]], 10, 18, 2); chunks([at[0], at[1] + 2, at[2]], 'banana', 10, 9, 12, 1.1); }
    else if (e.k === 'launched') { punch = Math.max(punch, 0.2); streaks([at[0], at[1] + 3, at[2]], 18, 34, 3.5); soon(0.18, () => ringPuff(at, 6, 2.2)); ringPuff(at, Heist.RING.r, 2); poof(at, 2); impactStar(at, 2.6, 4); chunks([at[0], at[1] + 2, at[2]], 'stone', 18, 13, 15, 1.6); chunks([at[0], at[1] + 3, at[2]], 'banana', 14, 12, 16, 1.2); }
    else if (e.k === 'roar') { ringPuff(at, 11, 1.3); chunks([at[0], at[1] + 6, at[2]], 'leaf', 16, 12, 5, 1.2); }
    else if (e.k === 'lift' || e.k === 'built') { poof(at, 1.2); chunks(top, 'dirt', 9, 6, 8, 1.2); if (e.k === 'built') chunks(top, 'wood', 8, 6, 9); }
    else if (e.k === 'smashed') { poof(top, 2); chunks(top, 'wood', 18, 11, 12, 1.5); chunks(top, 'stone', 12, 10, 11, 1.4); if (e.tree) chunks([at[0], at[1] + 5, at[2]], 'leaf', 26, 11, 8, 1.6, 2.2); }
    else if (e.k === 'wrecked') { poof(at, 2); chunks(at, 'stone', 16, 9, 9, 1.6); }
    else if (e.k === 'impact') { ringPuff(at, 4, 1); chunks(top, 'stone', 10, 9, 10, 1.3); impactStar(at, 1.6, 0.8); }
    else if (e.k === 'opened') { poof(top, 0.9); chunks(top, 'wood', 10, 6, 10); chunks(top, 'confetti', 14, 5, 11, 1, 1.6); }
    else if (e.k === 'got' || e.k === 'combined') { chunks(top, 'confetti', 12, 4, 8, 0.9, 1.1); }
    else if (e.k === 'golden' || e.k === 'legend') { chunks(top, 'confetti', 40, 9, 14, 1.3, 2.2); impactStar(at, 1.8, 2.6); }
    else if (e.k === 'egg' || e.k === 'hat' || e.k === 'found') { impactStar(at, 1.2, 2.4); chunks(top, 'confetti', 14, 5, 9); }
    else if (e.k === 'revive' && e.saved) { ringPuff(at, 3, 0.8); chunks(top, 'confetti', 20, 5, 10); }
    else if (e.k === 'boing' || e.k === 'trapped' || e.k === 'blocked') { ringPuff(at, 3, 0.8); impactStar(at, 1.1, 0.9); }
    else if (e.k === 'splat' || e.k === 'splash' || e.k === 'popped' || e.k === 'peel') { poof(at, 0.7); chunks([at[0], at[1] + 0.6, at[2]], e.k === 'peel' ? 'leaf' : 'dirt', 7, 5, 6); }
    else if (e.k === 'grabbed' || e.k === 'tagged' || e.k === 'turned' || e.k === 'ouch') { poof(at, 1); impactStar(at, 1.4); }
    else if (e.k === 'shot' && e.to) { poof(at, 0.6); impactStar(e.to, 1.8, 0); }
  }
  /* whoever is sent flying leaves a trail of dust puffs behind them */
  function trails2(dt) {
    if ((trailAt -= dt) > 0) return; trailAt = 0.055 / thrifty();
    const g = H.gorilla; if (g.state === 'flung' && g.t < Heist.RING.air) cloud(g.pos[0], g.pos[1] + 3, g.pos[2], 0, 0.3, 0, 2.6, 0.5);
    for (const c of H.chimps) { if (c.state !== 'alive') continue; const p = c === me ? G.p : c.G.p; if (p.hurt > 0 && !p.grounded && Math.hypot(p.vel[0], p.vel[2]) > 8) cloud(p.pos[0], p.pos[1] + 0.7, p.pos[2], 0, 0.3, 0, 0.9, 0.4); }
  }
  function drawFx(dt) {
    if (!flying.length && !clouds.length && !stars.length && !(H.phase === 'play')) return;
    const f = fxParts(); if (H.phase === 'play' && !inMenu) trails2(dt);
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) { const q = later.splice(i, 1)[0]; q.fn(); }
    for (let i = shards.length - 1; i >= 0; i--) {
      const q = shards[i]; q.t += dt; if (q.t > 0.2) { shards.splice(i, 1); continue; }
      for (let n = 0; n < 3; n++) q.p[n] += q.v[n] * dt;
      const size = 1 - q.t / 0.2, flat = Math.hypot(q.v[0], q.v[2]);
      draw_(f.shard, chain(trans(q.p[0], q.p[1], q.p[2]), ry(Math.atan2(q.v[0], q.v[2])), rx(-Math.atan2(q.v[1], flat)), scale(size * 1.3, size * 1.3, q.long * (0.4 + size))));
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const q = flying[i]; q.t += dt; if (q.t > q.life) { flying.splice(i, 1); continue; }
      const paper = q.kind === 'confetti' || q.kind === 'leaf';
      q.v[1] -= (paper ? 17 : 30) * dt; if (paper && q.v[1] < -3) q.v[1] = -3; const drag = paper ? Math.exp(-1.8 * dt) : 1; q.v[0] *= drag; q.v[2] *= drag;
      for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt;
      const floor = Arena.height(H.L, q.p[0], q.p[2]) + 0.1; if (q.p[1] < floor) { q.p[1] = floor; q.v = [q.v[0] * 0.5, Math.abs(q.v[1]) * (paper ? 0 : 0.4), q.v[2] * 0.5]; }
      const size = q.big * (q.kind === 'banana' ? 0.6 : 1) * Math.min(1, (q.life - q.t) * 3), mesh_ = q.kind === 'banana' ? mesh.banana : q.kind === 'confetti' ? f.confetti[q.c] : f[q.kind], still = q.p[1] - floor < 0.03;
      draw_(mesh_, chain(trans(q.p[0], q.p[1], q.p[2]), ry(q.spin + (still ? 0 : q.t * 7)), rz(still ? 0 : q.t * 11 + q.spin), scale(size, size, size)));
    }
    for (let i = clouds.length - 1; i >= 0; i--) {
      const q = clouds[i]; q.t += dt; if (q.t > q.life) { clouds.splice(i, 1); continue; }
      const slow_ = Math.exp(-4.5 * dt), k = q.t / q.life; for (let n = 0; n < 3; n++) { q.p[n] += q.v[n] * dt; q.v[n] *= slow_; }
      /* puffs up fast, then shrinks to nothing */
      const size = q.size * (k < 0.25 ? 0.4 + k * 3.2 : 1.2 * (1 - (k - 0.25) / 0.75)) * clamp((Math.hypot(q.p[0] - camEye[0], q.p[1] - camEye[1], q.p[2] - camEye[2]) - 2) / 9, 0, 1);          /* one right in your face would hide the game: it stays small */
      if (size > 0.03) draw_(f.cloud, chain(trans(q.p[0], q.p[1], q.p[2]), ry(q.spin + q.t), scale(size, size, size)));
    }
    for (let i = stars.length - 1; i >= 0; i--) {
      const q = stars[i]; q.t += dt; if (q.t > 0.22) { stars.splice(i, 1); continue; }
      const k = q.t / 0.22, size = q.size * (k < 0.35 ? 0.5 + k * 2.4 : 1.34 * (1 - (k - 0.35) / 0.65)), away = Math.hypot(q.p[0] - camEye[0], q.p[1] - camEye[1], q.p[2] - camEye[2]) || 1, pull = Math.min(1.6, away * 0.3) / away;          /* a little toward you, so bodies do not swallow it */
      if (size > 0.03) draw_(f.star, chain(trans(q.p[0] + (camEye[0] - q.p[0]) * pull, q.p[1] + (camEye[1] - q.p[1]) * pull, q.p[2] + (camEye[2] - q.p[2]) * pull), ry(Math.atan2(camEye[0] - q.p[0], camEye[2] - q.p[2])), rz(q.turn), scale(size, size, size)));
    }
  }

  /* ---------- the feel of moving: wind, streaks when you are flying along, and heads make fine trampolines ---------- */
  let whoosh = 0, bounced = 0;
  function feel(dt) {
    const p = G.p, s = Math.hypot(p.vel[0], p.vel[1], p.vel[2]), live = me.state === 'alive' && !kong() && H.phase === 'play' && !(H.hold > 0);
    Music.wind(live ? (s - 14) / 18 : 0); if (!live) return;
    if (s > 21 && (whoosh -= dt) <= 0) { whoosh = 0.05; const v = p.vel; shards.push({ p: [p.pos[0] + (Math.random() - 0.5) * 3.4, p.pos[1] + 0.3 + Math.random() * 2.2, p.pos[2] + (Math.random() - 0.5) * 3.4], v: [-v[0] * 0.35, -v[1] * 0.35, -v[2] * 0.35], t: 0, long: 1.1 }); }
    if ((bounced -= dt) > 0 || p.grounded || p.vel[1] > -5 || p.hurt > 0 || p.climbing) return;
    const heads = [[H.gorilla.pos, 2.8, 4.5, 8.5, 21]]; for (const c of H.chimps) if (c !== me && c.state === 'alive') heads.push([c.G.p.pos, 1.3, 1.1, 2.6, 16]);
    for (const [at, wide, low, high, up] of heads) {
      const dy = p.pos[1] - at[1]; if (dy < low || dy > high || Math.hypot(p.pos[0] - at[0], p.pos[2] - at[2]) > wide) continue;
      bounced = 0.3; p.vel[1] = up; p.airRolled = false; p.again = false; Music.fx('boing', 0.7); impactStar(p.pos, 0.8, 0); ringPuff(p.pos.slice(), 2.5, 0.6); shake = Math.max(shake, 0.3); yell(me.id, at === H.gorilla.pos ? 'BOING!' : 'HA HA HA!', 0.8); break;
    }
  }

  /* ---------- the gorilla's attacks: something gathers as he winds up, and something big happens as it lands. All of it
     is read off what he is doing, so every player sees it, online too ---------- */
  let gWas = '', gHit = false, gBeat = 0, gTick = 0, gAir = false;
  const front = (g, d, side) => { const fx_ = -Math.sin(g.face), fz = -Math.cos(g.face); return [g.pos[0] + fx_ * d - fz * (side || 0), g.pos[1], g.pos[2] + fz * d + fx_ * (side || 0)]; };
  function gorillaShow(dt) {
    const g = H.gorilla, s = g.state, wind = Heist.windOf(g) || 0.5, winding = ['swat', 'slam', 'grab', 'spin', 'leap', 'roar', 'rock', 'clap', 'charge'].includes(s) && g.t < wind, moving = Math.hypot(g.vel[0], g.vel[2]);
    const tick_ = (gTick -= dt) <= 0; if (tick_) gTick = 0.07 / thrifty();
    if (winding && tick_) {          /* pebbles lift off the ground and are drawn in toward him */
      const a = Math.random() * 6.283, r = 4 + Math.random() * 4, x = g.pos[0] + Math.cos(a) * r, z = g.pos[2] + Math.sin(a) * r, y = Arena.height(H.L, x, z) + 0.2;
      flying.push({ kind: Math.random() < 0.5 ? 'stone' : 'dirt', c: 0, p: [x, y, z], v: [-Math.cos(a) * r * 1.3, 9 + Math.random() * 5, -Math.sin(a) * r * 1.3], t: 0, spin: a, big: 0.8 + Math.random() * 0.8, life: Math.min(0.9, wind) });
    }
    /* the moment it goes off */
    const fire = !winding && (s !== gWas ? false : !gHit) && ['swat', 'grab', 'spin', 'clap', 'rock', 'roar', 'charge'].includes(s);
    if (fire) {
      gHit = true;
      if (s === 'swat') { for (let i = -5; i <= 5; i++) { const a = g.face + i * 0.22, x = g.pos[0] - Math.sin(a) * 7, z = g.pos[2] - Math.cos(a) * 7; shards.push({ p: [x, g.pos[1] + 2.6, z], v: [-Math.cos(a) * 26, 0, Math.sin(a) * 26], t: 0, long: 2.4 }); if (i % 2 === 0) cloud(x, Arena.height(H.L, x, z) + 0.4, z, -Math.sin(a) * 6, 1, -Math.cos(a) * 6, 1.1, 0.5); } }
      else if (s === 'grab') { const at = front(g, 5.5); poof(at, 1.3); impactStar(at, 1.6, 2.5); }
      else if (s === 'spin') { ringPuff(g.pos.slice(), 9, 1.6); chunks([g.pos[0], g.pos[1] + 1, g.pos[2]], 'leaf', 18, 13, 7, 1.4); }
      else if (s === 'clap') { const at = front(g, 4); impactStar(at, 3, 3.5); streaks([at[0], at[1] + 3.5, at[2]], 14, 30, 2.6); for (let d = 5; d <= 15; d += 2.5) for (const side of [-1, 0, 1]) { const q = front(g, d, side * d * 0.35); cloud(q[0], Arena.height(H.L, q[0], q[2]) + 1 + d * 0.08, q[2], -Math.sin(g.face) * 9, 0.5, -Math.cos(g.face) * 9, 0.35 + d * 0.035, 0.45 + d * 0.012); } punch = Math.max(punch, 0.12 * near(at)); }
      else if (s === 'rock') { const at = front(g, 3); poof(at, 1.2); chunks([at[0], at[1] + 3, at[2]], 'stone', 12, 8, 8, 1.3); }
      else if (s === 'roar') { for (let n = 0; n < 3; n++) soon(n * 0.22, () => { const q = H.gorilla; ringPuff(q.pos.slice(), 7 + n * 4, 0.9 + n * 0.25); streaks([q.pos[0], q.pos[1] + 7, q.pos[2]], 14, 24 + n * 6, 2.2); }); punch = Math.max(punch, 0.16 * near(g.pos)); }
      else if (s === 'charge') { ringPuff(g.pos.slice(), 5, 1.4); impactStar(front(g, 2), 2, 3); }
    }
    if (s === 'charge' && !winding && tick_) { const at = front(g, -2, (Math.random() - 0.5) * 3); cloud(at[0], Arena.height(H.L, at[0], at[2]) + 0.6, at[2], 0, 2, 0, 2.2, 0.55); chunks([at[0], at[1] + 0.3, at[2]], 'dirt', 2, 6, 8, 1.3); shards.push({ p: [at[0], at[1] + 3 + Math.random() * 3, at[2]], v: [Math.sin(g.face) * 22, 0, Math.cos(g.face) * 22], t: 0, long: 2.5 }); }
    if (s === 'spin' && !winding && g.t < wind + 0.5 && tick_) { const a = g.t * 18; cloud(g.pos[0] + Math.cos(a) * 6.5, g.pos[1] + 1.2, g.pos[2] + Math.sin(a) * 6.5, -Math.sin(a) * 9, 0.5, Math.cos(a) * 9, 1.3, 0.45); }
    /* leaps: a burst off the ground, and another coming down */
    const air = g.pos[1] - Arena.height(H.L, g.pos[0], g.pos[2]) > 3 && (s === 'leap' || s === 'flung');
    if (air !== gAir) { gAir = air; ringPuff([g.pos[0], Arena.height(H.L, g.pos[0], g.pos[2]), g.pos[2]], air ? 5 : 8, 1.5); if (!air) chunks([g.pos[0], g.pos[1] + 0.5, g.pos[2]], 'dirt', 14, 10, 12, 1.5); }
    /* every footfall of something that size raises dust */
    const beat_ = Math.floor(g.stride / Math.PI); if (beat_ !== gBeat) { gBeat = beat_; if (moving > 5 && !air && s !== 'flung') { const at = front(g, 0, beat_ % 2 ? 1.8 : -1.8); cloud(at[0], Arena.height(H.L, at[0], at[2]) + 0.3, at[2], 0, 1, 0, 1.2, 0.4); shake = Math.max(shake, 0.22 * Math.max(0, near(g.pos) - 0.6)); } }
    if (s !== gWas) { gWas = s; gHit = false; }
  }

  /* ---------- tools and crate finds: every family has its own shapes and its own way of moving ---------- */
  let toolSet = null, marks_ = [];
  const toolParts = () => {
    if (toolSet) return toolSet;
    const flat = (pts, col) => part(s => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (const z of [-0.04, 0.04]) { s.tri([0, 0, z], [a[0], a[1], z], [b[0], b[1], z], col, 4); s.tri([0, 0, z], [b[0], b[1], z], [a[0], a[1], z], col, 4); } } });
    const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 6.283, i));
    return (toolSet = {
      heart: flat(ring(18, a => [0.022 * 16 * Math.pow(Math.sin(a), 3), 0.022 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]), [1, 0.22, 0.34]),
      star: flat(ring(10, (a, i) => [Math.sin(a) * (i % 2 ? 0.16 : 0.38), Math.cos(a) * (i % 2 ? 0.16 : 0.38)]), [1, 0.86, 0.12]),
      plate: flat(ring(6, a => [Math.sin(a) * 0.36, Math.cos(a) * 0.36]), [0.3, 0.72, 1]),
      feather: flat([[0, 0.45], [0.14, 0.2], [0.12, -0.2], [0, -0.45], [-0.12, -0.2], [-0.14, 0.2]], [0.96, 0.96, 1]),
      flame: flat([[0, 0.48], [0.14, 0.14], [0.24, -0.1], [0.14, -0.3], [-0.14, -0.3], [-0.24, -0.08], [-0.1, 0.1]], [1, 0.52, 0.08]),
      coin: flat(ring(10, a => [Math.sin(a) * 0.26, Math.cos(a) * 0.26]), [1, 0.78, 0.1]),
      bolt: flat([[0.08, 0.45], [-0.18, -0.02], [-0.02, -0.02], [-0.1, -0.45], [0.2, 0.08], [0.03, 0.08]], [1, 0.95, 0.3]),
      drop: part(s => { s.blob([0, -0.06, 0], [0.18, 0.18, 0.18], [1, 0.82, 0.2], 0, 8, 6); s.limb([0, 0.02, 0], [0, 0.34, 0], 0.13, 0.008, [1, 0.82, 0.2], 0, 6); }),
      crystal: part(s => { for (let i = 0; i < 3; i++) { const a = i * 1.047; s.limb([-Math.sin(a) * 0.36, -Math.cos(a) * 0.36, 0], [Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0], 0.045, 0.045, [0.72, 0.93, 1], 4, 5); } }),
      note: part(s => { s.blob([-0.1, -0.22, 0], [0.15, 0.11, 0.08], [0.55, 0.3, 0.95], 0, 8, 5); s.box([0.02, 0.05, 0], [0.06, 0.56, 0.06], [0.55, 0.3, 0.95], 0); s.box([0.14, 0.28, 0], [0.22, 0.12, 0.06], [0.55, 0.3, 0.95], 0); }),
      eye: part(s => { s.blob([0, 0, 0], [0.3, 0.2, 0.12], [1, 1, 0.95], 4, 9, 6); s.blob([0, 0, -0.1], [0.12, 0.12, 0.06], [0.2, 0.5, 0.95], 4, 8, 5); s.blob([0, 0, -0.15], [0.055, 0.055, 0.03], [0.03, 0.03, 0.05], 4, 6, 4); }),
      cog: flat(ring(16, (a, i) => [Math.sin(a) * (i % 4 < 2 ? 0.36 : 0.25), Math.cos(a) * (i % 4 < 2 ? 0.36 : 0.25)]), [0.66, 0.68, 0.78]),
      zed: part(s => { const c = [0.75, 0.82, 1]; s.box([0, 0.24, 0], [0.42, 0.09, 0.06], c, 4); s.box([0, -0.24, 0], [0.42, 0.09, 0.06], c, 4); s.limb([-0.17, -0.2, 0], [0.17, 0.2, 0], 0.05, 0.05, c, 4, 4); }),
      wisp: part(s => { s.blob([0, 0, 0], [0.24, 0.2, 0.2], [0.93, 0.95, 1], 0, 8, 6); s.blob([0.16, -0.14, 0], [0.12, 0.1, 0.1], [0.9, 0.92, 1], 0, 6, 4); })
    });
  };
  /* which shape and which motion: up (spiral away), pop (burst out), in (drawn inward), ring (spread flat), orbit (circle you a while) */
  const TOOL_LOOK = [
    ['second share revive butter', 'heart', 'up'], ['shield steady den lock throne', 'plate', 'orbit'], ['float jet air breath', 'feather', 'up'], ['jump spring launch climb', 'star', 'up'],
    ['speed turbo rush slide pounce', 'bolt', 'ring'], ['rage force giant claw quake stomp', 'flame', 'pop'], ['freeze chill', 'crystal', 'ring'], ['rally hush time', 'note', 'up'], ['lucky double open reclaim recall', 'coin', 'pop'],
    ['pull magnet suck haul arms reach pocket', 'cog', 'in'], ['xray blind escape', 'eye', 'orbit'], ['sleep daze drop', 'zed', 'up'], ['ghost decoy blink tiny', 'wisp', 'pop'], ['mud traps peel gale clock', 'drop', 'ring'], ['make_', 'cog', 'pop'], ['gun_', 'star', 'ring']
  ];
  function toolShow(e, key) {
    const look = TOOL_LOOK.find(([keys]) => keys.split(' ').some(k => (k.endsWith('_') ? key.startsWith(k) : k === key))) || ['', 'star', 'pop'], big = e.id === -1 ? 2.6 : 1, id = e.id;
    const n = Math.round(8 * thrifty()), where = () => (id === -1 ? H.gorilla.pos : H.chimps[id] === me ? G.p.pos : H.chimps[id] ? H.chimps[id].G.p.pos : e.pos);
    for (let i = 0; i < n; i++) marks_.push({ shape: look[1], move: look[2], a: i / n * 6.283 + Math.random() * 0.3, t: -i * (look[2] === 'up' ? 0.04 : 0.008), life: look[2] === 'orbit' ? 2.2 : 1.1, big, where, id, hide: id !== -1 && kong() && H.chimps[id] && Heist.has(H.chimps[id], 'ghost') });
    if (marks_.length > 90) marks_.splice(0, marks_.length - 90);
  }
  function drawMarks(dt) {
    if (!marks_.length) return; const set = toolParts();
    for (let i = marks_.length - 1; i >= 0; i--) {
      const q = marks_[i]; q.t += dt; if (q.t < 0) continue; if (q.t > q.life) { marks_.splice(i, 1); continue; } if (q.hide) continue;
      const at = q.where(); if (!at) continue; const k = q.t / q.life, B = q.big; let r, y, a = q.a;
      if (q.move === 'up') { r = 1.1 + k * 0.5; y = 0.4 + k * 3.4; a += k * 5; }
      else if (q.move === 'pop') { r = 0.4 + Math.sin(Math.min(1, k * 1.4) * 1.5708) * 3; y = 1.3 + Math.sin(k * Math.PI) * 1.8 - k * 0.8; }
      else if (q.move === 'in') { r = 4.2 * (1 - k) + 0.3; y = 1.2 + Math.sin(a * 3) * 0.7 * (1 - k); a += k * 3; }
      else if (q.move === 'ring') { r = 0.6 + (1 - Math.pow(1 - k, 2)) * 4; y = 0.5 + Math.sin(k * Math.PI) * 0.5; }
      else { r = 1.3; y = 1.2 + Math.sin(k * 9 + a * 2) * 0.35; a += q.t * 3.2; }
      const size = B * Math.min(1, k * 7) * Math.min(1, (1 - k) * 4) * 1.05;
      if (size > 0.02) draw_(set[q.shape], chain(trans(at[0] + Math.cos(a) * r * B, at[1] + y * B, at[2] + Math.sin(a) * r * B), ry(q.shape === 'eye' ? Math.atan2(-Math.cos(a), -Math.sin(a)) : Math.atan2(camEye[0] - at[0], camEye[2] - at[2]) + (q.shape === 'coin' || q.shape === 'note' ? q.t * 7 : 0)), rz(q.shape === 'feather' ? Math.sin(q.t * 7 + q.a) * 0.6 : q.shape === 'cog' || q.shape === 'crystal' ? q.t * 4 : 0), scale(size, size, size)));
    }
  }

  /* ---------- the big moments are called out: the last banana, the last half minute, the last ten seconds ---------- */
  let calledLast = false, calledHalf = false, lastTick = 0, footBeat = 0;
  function moments() {
    const box = $('score'), live = H.phase === 'play' && !(H.hold > 0) && !lobby, left = Math.ceil(H.left);
    box.classList.toggle('urgent', live && left <= 10 && left > 0);
    if (!live) return;
    if (!calledLast && H.goal > 1 && H.score === H.goal - 1 && !Modes.hiding(H)) { calledLast = true; shout('LAST BANANA!'); Music.fx('cheer', 0.5); }
    if (!calledHalf && left <= 30 && left > 25 && H.modeT > 20) { calledHalf = true; shout('30 SECONDS!'); }
    if (left <= 10 && left > 0 && left !== lastTick) { lastTick = left; Music.fx('tick', 0.5 + (10 - left) * 0.05); punch = Math.max(punch, 0.02); }
    /* feet: yours patter, his shake the ground when he is close */
    const p = G.p, b = Math.floor(p.stride / Math.PI); if (b !== footBeat) { footBeat = b; if (p.grounded && !p.sliding && me.state === 'alive' && Math.hypot(p.vel[0], p.vel[2]) > 3) Music.fx(kong() ? 'stomp' : 'step', kong() ? 0.5 : 0.22); }
    if (!kong()) { const g = H.gorilla, gb = Math.floor(g.stride / Math.PI); if (gb !== g.heard) { g.heard = gb; const loud = near(g.pos); if (loud > 0.55 && Math.hypot(g.vel[0], g.vel[2]) > 4) Music.fx('stomp', (loud - 0.5) * 1.3); } }
  }

  /* ---------- slapstick: stars round a dizzy head, eyes popping out, chimps squashed flat ---------- */
  let gagMesh = null, pancakes = [];
  const gagParts = () => gagMesh || (gagMesh = {
    star: part(s => { const pt = i => { const a = i / 10 * 6.283, r = i % 2 ? 0.08 : 0.2; return [Math.sin(a) * r, Math.cos(a) * r, 0]; }; for (let i = 0; i < 10; i++) { s.tri([0, 0, 0.04], pt(i), pt(i + 1), [1, 0.86, 0.1], 4); s.tri([0, 0, -0.04], pt(i + 1), pt(i), [1, 0.86, 0.1], 4); } }),
    eye: part(s => { s.limb([0, 0, 0], [0, 0, -0.2], 0.035, 0.035, [0.45, 0.28, 0.12], 0, 6); s.blob([0, 0, -0.27], [0.12, 0.12, 0.11], [1, 1, 0.96], 4, 9, 7); s.blob([0, 0, -0.37], [0.048, 0.048, 0.03], [0.02, 0.02, 0.03], 4, 7, 5); })
  });
  const shownOf = id => (id === -1 ? gor && gor.shown : me && id === me.id ? mine : (others.find(o => o.c.id === id) || {}).shown);
  function daze(id, stars, pop) { const s = shownOf(id); if (!s) return; if (stars) s.dizzy = clock + stars; if (pop) { s.pop = clock + pop; s.big = clock + 1.4; } }
  /* a bonked head swells up like a balloon and wobbles back down (done before drawing, so hats and shades grow with it) */
  function swell(sh, parts) {
    if (!(sh.big > clock)) return; const head = parts.find(q => q[0] === MONKEY.angry || q[0] === MONKEY.head || q[0] === MONKEY.bare); if (!head) return;
    const k = 1 + Math.min(1, sh.big - clock) * (0.85 + Math.sin(clock * 22) * 0.12); head[1] = chain(head[1], scale(k, k, k));
  }
  /* silly things yelled over heads, and toots */
  const YELLS = ['AAAAH!', 'MY BANANAS!', 'NOT THE FACE!', 'I CAN FLY!', 'MOMMY!', 'OW OW OW!'], yells = new Map();
  function yell(id, text, secs) { yells.set(id, { text: tr(text || YELLS[Math.random() * YELLS.length | 0]), until: clock + (secs || 1.7) }); }
  const headOf = id => { if (id === -1) return gor && [H.gorilla.pos, 8.6]; if (me && id === me.id) return [G.p.pos, 2.7]; if (lobby && lobby.friends.has(id)) return [lobby.friends.get(id).p.pos, 3.2]; const o = others.find(o => o.c.id === id); return o && o.c.state === 'alive' && !(kong() && (Heist.has(o.c, 'ghost') || o.c.hidden || o.c.veil)) ? [o.c.G.p.pos, 3] : null; };
  function yellTags() {
    for (const [id, y] of yells) {
      const at = headOf(id), key = 'yell' + id; let t = tags.get(key);
      if (clock > y.until || !at) { yells.delete(id); if (t) { t.remove(); tags.delete(key); } continue; }
      if (!VP) continue; t = tag(key); t.classList.add('yell'); const x = at[0][0], h = at[0][1] + at[1], z = at[0][2], w = VP[3] * x + VP[7] * h + VP[11] * z + VP[15];
      if (w <= 0.1 || cine || (id === me.id && (view === 1 || el.banner.classList.contains('hype')))) { t.style.display = 'none'; continue; }
      if (t.textContent !== y.text) t.textContent = y.text; t.style.display = 'block';
      const half = t.offsetWidth * 0.7 + 8; t.style.left = clamp(((VP[0] * x + VP[4] * h + VP[8] * z + VP[12]) / w * 0.5 + 0.5) * innerWidth, half, Math.max(half, innerWidth - half)) + 'px'; t.style.top = clamp(0.5 - (VP[1] * x + VP[5] * h + VP[9] * z + VP[13]) / w * 0.5, 0.36, 0.9) * innerHeight + 'px';
    }
  }
  function toot(sh, p, id, odds) {
    const rolling = p.roll > 0, was = sh.rolled; sh.rolled = rolling; if (!rolling || was || Math.random() > odds) return;
    const back = [p.pos[0] + Math.sin(p.face) * 0.7, p.pos[1] + 0.6, p.pos[2] + Math.cos(p.face) * 0.7];
    burst(back, 16, 'grass', 2.5, 3, 0.8); burst(back, 6, 'dust', 1.5, 2, 0.9); Music.fx('toot', id === me.id ? 0.7 : 0.45 * near(p.pos)); yell(id, 'PFFT!', 0.9);
  }
  /* the gorilla's sneeze: 0..1 is the wind-up, then CHOO */
  let nextSneeze = 9, sneezeT = 9;
  const sneezing = () => clock - sneezeT;
  function sneeze() { sneezeT = clock; Music.fx('sneeze', 0.9); }
  function sneezePose(q) { const k = sneezing(); if (k < 0 || k > 1.7) return q; if (k < 0.85) { const u = k / 0.85; q.lean = -0.1 + u * 0.55; q.head = 0.2 + u * 0.7 + Math.sin(k * 40) * 0.05 * u; q.a = [[1.2 * u, 0.5], [1.2 * u, 0.5]]; q.e = [1.2 * u, 1.2 * u]; } else { q.lean = -1.15; q.head = -0.55; q.a = [[-0.5, 0.9], [-0.5, 0.9]]; q.e = [0.1, 0.1]; q.y = HIP - 0.12; } return q; }
  function gags(sh, parts, big) {
    const head = parts.find(q => q[0] === MONKEY.angry || q[0] === MONKEY.head || q[0] === MONKEY.bare); if (!head) return;
    const m = head[1], g = gagParts();
    if (sh.pop > clock) { const k = Math.min(1, (sh.pop - clock) * 3) * (1.25 + Math.sin(clock * 30) * 0.15); for (const x of [-0.13, 0.13]) draw_(g.eye, chain(m, trans(x, 0.2, -0.3), scale(k, k, k))); }
    if (sh.dizzy > clock) for (let i = 0; i < 4; i++) { const a = clock * 5 + i * 1.5708; draw_(g.star, chain(trans(m[12] + Math.cos(a) * 0.6 * big, m[13] + (0.55 + Math.sin(a * 2) * 0.08) * big, m[14] + Math.sin(a) * 0.6 * big), ry(clock * 6), scale(big, big, big))); }
  }
  function drawPancakes(dt) {
    for (let i = pancakes.length - 1; i >= 0; i--) {
      const q = pancakes[i]; if (clock > q.until) { pancakes.splice(i, 1); continue; }
      shown = q.shown; eyes = 3; paintChimp(q.look, q.pants);
      const parts = monkeyParts(q.p, clock, dt), P = q.p.pos, tip = chain(seat(P[0], P[1], P[2], 0, 1), trans(-P[0], -P[1], -P[2])); for (const part_ of parts) part_[1] = chain(tip, part_[1]); for (const [m, model] of parts) draw_(m, model); wearChimp(parts, q.look); gags(q.shown, parts, 1);
    }
  }
  /* a chimp who has just been flattened stays on the floor a moment, spread out like a rug */
  function pancake(c, pos) {
    const sh = newShown(); sh.flat = clock + 1.3; sh.dizzy = clock + 1.8; sh.pop = clock + 1;
    pancakes.push({ until: clock + 1.8, shown: sh, look: c.look, pants: c.pants, p: { pos: pos.slice(), vel: [0, 0, 0], face: c.G.p.face, stride: 0, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null, unclipped: true, poseFn: q => Object.assign(q, { a: [[0.2, 1.5], [0.2, 1.5]], e: [0, 0], ls: [0.9, 0.9], long: [1.3, 1.3] }) } });
    if (pancakes.length > 8) pancakes.shift();
  }

  /* ---------- the waiting room is a playground: run about, get bonked and bash into friends until the host starts ---------- */
  let lobby = null;
  function beginLobby(code) {
    if (lobby || !inMenu || voting || rolling || !code) return;
    let seed = 0; for (const ch of String(code)) seed = (seed * 31 + ch.charCodeAt(0)) % 999983;          /* the same ground for everyone in the room */
    wake(); online = false; pending = null; inMenu = false; started = true; cine = null; newMap(seed + 1, 'jungle');
    H.chimps = [me]; H.crates = []; H.eggs = []; H.balls = []; H.hides = []; H.hold = 0; H.gorilla.state = 'sulk'; H.gorilla.t = 0; others = [];
    const a = Math.random() * 6.283, x = H.pile[0] + Math.cos(a) * 13, z = H.pile[2] + Math.sin(a) * 13; me.G.p.pos = [x, Arena.height(H.L, x, z), z]; me.G.p.face = yaw = Math.atan2(x - H.pile[0], z - H.pile[2]); pitch = -0.25;
    lobby = { friends: new Map(), send: 0, safe: 2, roar: 0, sneeze: clock + 7, choo: 0 }; document.body.classList.remove('menu', 'gor', 'cine', 'randoms'); document.body.classList.add('lobby');
  }
  function endLobby() {
    if (!lobby) return; lobby = null; document.body.classList.remove('lobby'); for (const t of tags.values()) t.remove(); tags = new Map();
    started = false; inMenu = true; document.body.classList.add('menu'); if (document.pointerLockElement) document.exitPointerLock(); newMap(1 + (Math.random() * 1e6 | 0)); menuSet = makeMenuScene();
  }
  function bowledOver(vx, vz, up) {
    lobby.safe = 3; wham(me.G.p.pos.slice(), true); Arena.fling(me.G, vx, up, vz, 1.6); daze(me.id, 2.6, 0.9); Music.fx('bonk', 0.9); Music.fx('whistle', 0.8); shout('BONK!'); shake = Math.max(shake, 0.8);
  }
  function lobbyStep(dt) {
    const p = me.G.p, g = H.gorilla; Arena.step(me.G, input(), dt); Obstacles.wade(H, p); H.t += dt; g.t += dt; lobby.safe -= dt;
    if (lobby.roar > 0 && (lobby.roar -= dt) <= 0) { g.state = 'sulk'; g.t = 0; }
    if (clock > lobby.sneeze) { lobby.sneeze = clock + 13 + Math.random() * 8; sneeze(); lobby.choo = 0.85; yell(-1, 'AH... AH...', 0.85); }
    if (lobby.choo > 0 && (lobby.choo -= dt) <= 0) { yell(-1, 'CHOO!', 1.2); const at = [g.pos[0], g.pos[1] + 5, g.pos[2]]; ringPuff(g.pos, 14, 2); chunks(at, 'leaf', 18, 14, 6, 1.3); burst(g.pos, 30, 'dust', 20, 3, 0.9); shake = Math.max(shake, 0.7); const d = Math.hypot(p.pos[0] - g.pos[0], p.pos[2] - g.pos[2]); if (d < 22) { bowledOver((p.pos[0] - g.pos[0]) / (d || 1) * 24, (p.pos[2] - g.pos[2]) / (d || 1) * 24, 19); yell(me.id); } }
    if (lobby.safe <= 0 && p.roll < 0.1) {
      for (const o of H.obs || []) { if (o.k === 'honey') continue; const hit = Obstacles.touches(H.L, o, H.t, p.pos); if (!hit) continue; const d = Math.hypot(p.pos[0] - o.x, p.pos[2] - o.z) || 1; o.hit = H.t; bowledOver((hit.dx || (p.pos[0] - o.x) / d) * 30, (hit.dz || (p.pos[2] - o.z) / d) * 30, 24); break; }
      const d = Math.hypot(p.pos[0] - g.pos[0], p.pos[2] - g.pos[2]);
      if (lobby.safe <= 0 && d < 5 && p.pos[1] - g.pos[1] < 7) { g.state = 'roar'; g.t = 0; g.face = Math.atan2(g.pos[0] - p.pos[0], g.pos[2] - p.pos[2]); lobby.roar = 1.6; Music.roar(0.8, 0.8); Music.fx('laugh', 0.8); bowledOver((p.pos[0] - g.pos[0]) / (d || 1) * 34, (p.pos[2] - g.pos[2]) / (d || 1) * 34, 26); }
    }
    const now = performance.now();
    for (const [id, f] of lobby.friends) {
      if (now - f.at > 6000) { lobbyGone(id); continue; }
      const q = f.p, far = Math.hypot(f.goal[0] - q.pos[0], f.goal[2] - q.pos[2]) > 8, k = far ? 1 : Math.min(1, dt * 12); for (let i = 0; i < 3; i++) q.pos[i] += (f.goal[i] - q.pos[i]) * k;
      /* a friend who rolls or slides into you sends you flying */
      if (lobby.safe <= 0 && (q.roll > 0 || q.sliding) && Math.hypot(q.pos[0] - p.pos[0], q.pos[2] - p.pos[2]) < 1.8 && Math.abs(q.pos[1] - p.pos[1]) < 1.6) { const d = Math.hypot(p.pos[0] - q.pos[0], p.pos[2] - q.pos[2]) || 1; bowledOver((p.pos[0] - q.pos[0]) / d * 20, (p.pos[2] - q.pos[2]) / d * 20, 17); }
    }
    if ((lobby.send -= dt) <= 0) {
      lobby.send = Party.allDirect ? 1 / 12 : 1 / 4; const r = v => Math.round(v * 100) / 100;
      Party.send({ t: 'lob', s: [...p.pos, p.face, ...p.vel, p.stride, p.roll, p.hurt, p.airT].map(r), x: (p.grounded ? 1 : 0) | (p.sliding ? 2 : 0), look: myChimp() });
    }
    return true;
  }
  function lobbyHear(d, from) {
    if (!lobby || !Array.isArray(d.s) || d.s.length !== 11 || !d.s.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e5) || from === Party.me) return;
    if (Party.host) Party.send({ t: 'lob', s: d.s, x: d.x, look: d.look, who: from }, null, from);          /* pass it on to the other friends */
    const s = d.s, goal = [s[0], s[1], s[2]]; let f = lobby.friends.get(from);
    if (!f) { if (lobby.friends.size >= 6) return; f = { shown: newShown(), p: { pos: goal.slice(), climbing: false, mantle: null, flip: 0, wall: null, unclipped: true } }; lobby.friends.set(from, f); Music.fx('squeak', 0.7); }
    f.goal = goal; f.at = performance.now(); f.look = cleanLook(d.look); Object.assign(f.p, { face: s[3], vel: [s[4], s[5], s[6]], stride: s[7], roll: s[8], hurt: s[9], airT: s[10], grounded: !!(d.x & 1), sliding: !!(d.x & 2) });
  }
  function lobbyGone(id) { if (!lobby) return; lobby.friends.delete(id); const t = tags.get('pal' + id); if (t) { t.remove(); tags.delete('pal' + id); } }
  let chicken = null;
  const chickenMesh = () => chicken || (chicken = part(s => { const Y = [1, 0.88, 0.25], O = [1, 0.5, 0.05], R = [0.92, 0.1, 0.1]; s.blob([0, -0.55, 0], [0.26, 0.42, 0.24], Y, 0, 9, 7); s.limb([0, -0.2, 0], [0, 0.2, 0], 0.1, 0.09, Y, 0, 7); s.limb([0, -0.9, 0], [0, -1.25, -0.04], 0.09, 0.08, Y, 0, 7); s.blob([0, -1.38, -0.05], [0.17, 0.16, 0.17], Y, 0, 8, 6); for (let i = 0; i < 3; i++) s.blob([0, -1.52 - (i === 1 ? 0.05 : 0), -0.11 + i * 0.08], [0.04, 0.09, 0.05], R, 0, 5, 4); s.limb([0, -1.4, -0.18], [0, -1.42, -0.4], 0.07, 0.01, O, 0, 6); for (const x of [-0.11, 0.11]) { s.blob([x, -1.36, -0.15], [0.04, 0.04, 0.03], [0.02, 0.02, 0.02], 4, 5, 4); s.limb([x, -0.22, 0], [x * 1.6, 0.34, 0], 0.035, 0.03, O, 0, 5); for (const z of [-0.09, 0.02, 0.13]) s.limb([x * 1.6, 0.34, 0], [x * 2.2, 0.42, z], 0.025, 0.015, O, 0, 4); } for (const x of [-0.25, 0.25]) s.blob([x, -0.55, 0.03], [0.07, 0.24, 0.16], [0.95, 0.75, 0.15], 0, 7, 5); }));
  function drawFriends(dt) {
    for (const f of lobby.friends.values()) {
      shown = f.shown; eyes = 3; paintChimp(f.look, me.pants);
      const parts = monkeyParts(f.p, clock, dt); if (f.look && f.look[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare; swell(f.shown, parts); for (const [m, model] of parts) draw_(m, model); wearChimp(parts, f.look); gags(f.shown, parts, 1);
    }
  }
  function lobbyTags() {
    if (!VP) return;
    for (const [id, f] of lobby.friends) {
      const x = f.p.pos[0], y = f.p.pos[1] + 2.5, z = f.p.pos[2], w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15], t = tag('pal' + id, 'tag');
      if (w <= 0.1) { t.style.display = 'none'; continue; }
      const name = label(Party.nameOf(id)); if (t.textContent !== name) t.textContent = name; t.style.display = 'block';
      t.style.left = ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5) * innerWidth + 'px'; t.style.top = (0.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5) * innerHeight + 'px';
    }
  }

  /* something new put on in the locker: a little party round whoever is wearing it (a bigger one if just bought) */
  function celebrate(big) {
    if (!inMenu || !menuSet || !H) return; const chimp = Menu.who === 'chimp', who = menuSet.find(a => (chimp ? a.model : a.p.size)); if (!who) return;
    const p = who.p.pos, B = chimp ? 1 : 2.3, top = [p[0], p[1] + 2.4 * B, p[2] + 1.2];
    who.shown.stretch = 0.72; who.shown.sv = 0;          /* a happy bounce */
    chunks(top, 'confetti', big ? 34 : 10, 3 * B, 4 * B, big ? 1.2 : 0.8, big ? 2 : 1.2); if (big) { ringPuff(p, 3 * B, 0.7 * B); chunks(top, 'banana', 8, 4, 9, 0.8); }
  }

  /* one tick of the match; false means nothing moved */
  function step(dt) {
    if (replay) { playReplay(dt); return false; }
    if (lobby) return lobbyStep(dt);
    if (!started || halt) return false;
    if (!online && portrait()) return false;          /* phone held upright: the game waits */
    for (const o of others) o.prev = o.c.G.p.pos.slice(); gor.prev = H.gorilla.pos.slice();
    const inp = input(); if (inp.toss) latch = 0.2; else latch = Math.max(0, latch - dt);
    if (me.G) me.G.p.noHop = !!me.carry;
    if (me.id >= 0 && me.state === 'dead' && inp.jump && !watchHeld) nextWatch(); watchHeld = !!inp.jump;
    let events, keysNow = null, pin = inp;
    if (kong()) { keysNow = gorillaKeys(inp); for (const k in keysNow) if (typeof keysNow[k] === 'boolean') { held[k] = keysNow[k] ? 0.14 : Math.max(0, (held[k] || 0) - dt); } pin = keysNow; }
    if (guest() && kong()) events = session.take();
    else if (guest()) {
      if (me.state === 'alive' && H.phase === 'play' && !(H.hold > 0)) {
        if (inp.jump && !me.wasJump) { /* jumping is handled below */ }
        Arena.step(me.G, inp, dt);
        const p = me.G.p; if (me.carry && p.grounded && !p.sliding && p.roll <= 0) { const v = Math.hypot(p.vel[0], p.vel[2]), top = Heist.carryTop(me) * (p.boost || 1); if (v > top) { p.vel[0] *= top / v; p.vel[2] *= top / v; } }
      } else if (me.state === 'held' && inp.jump && !me.wasJump) me.mash++;
      me.wasJump = !!inp.jump;
      events = session.take();
    } else {
      Heist.step(H, pin, dt); events = H.events.slice(); H.events.length = 0;
      if (online) session.note(events);
    }
    feel(dt);
    if (online) { session.update(dt, { toss: latch > 0, yaw: inp.yaw, emote: emote ? emote.i : null, keys: keysNow && Object.assign({}, keysNow, Object.fromEntries(Object.keys(held).map(k => [k, held[k] > 0]))) }); if (guest() && H.phase !== 'play' && !overAt && !cine && !me.ended) { me.ended = true; if (!events.some(e => e.k === H.phase)) events.push({ k: H.phase }); } }
    for (const e of events) { if (e.k === H.phase && guest()) me.ended = true; react2(e); }
    tape(dt, events);
    for (const o of others) if (o.c.player && o.c.emote !== o.em) { o.em = o.c.emote; o.shown.emote = o.em === null || o.em === undefined ? null : { i: o.em, at: clock }; }
    if (kong()) { const q = me.G.p; q.pos = H.gorilla.pos.slice(); q.vel = [0, 0, 0]; q.grounded = false; }          /* ride along: sounds and nearness are measured from him */
    return true;
  }
  const near = pos => clamp(1 - Math.hypot(pos[0] - G.p.pos[0], pos[2] - G.p.pos[2]) / 70, 0, 1);
  function burst(pos, n, kind, spread, up, life) { const keep = G.p.pos, v = G.p.vel; G.p.pos = pos; G.p.vel = [0, 0, 0]; puff(n, kind, spread, up, life); G.p.pos = keep; G.p.vel = v; }
  function react2(e) {
    const g = H.gorilla, who = e.id !== undefined && e.id !== null ? H.chimps[e.id] : null, mineToo = who === me;
    drama(e);
    if (e.k === 'windup') { const loud = 0.25 * near(e.pos) + 0.03; if (e.kind === 'roar') return; if (e.kind === 'slam' || e.kind === 'leap' || e.kind === 'charge' || Math.random() < 0.3) Music.roar(0.5 * near(e.pos) + (kong() ? 0.1 : 0), 0.1); beep(e.kind === 'leap' ? 90 : 150, e.kind === 'slam' ? 340 : 70, 0.4, 'sawtooth', loud * 0.5); }
    else if (e.k === 'supply') { beep(600, 1200, 0.25, 'triangle', 0.09); setTimeout(() => beep(900, 1500, 0.2, 'triangle', 0.08), 130); show(tr('SUPPLY DROP!')); }
    else if (e.k === 'got') { if (e.id === -1 ? kong() : mineToo) { found(e.item); Music.fx('squeak', 0.5); const coarse = matchMedia('(pointer: coarse)').matches; show(itemName(e.item) + ' · ' + (coarse ? tr('TAP IT TO USE') : tr('PRESS {0} TO USE', e.slot + 2))); beep(700, 1100, 0.15, 'square', 0.1); } }
    else if (e.k === 'prying') { const loud = near(e.pos); if (loud > 0.5) { beep(180, 120, 0.12, 'square', 0.07 * loud); setTimeout(() => beep(240, 140, 0.12, 'square', 0.07 * loud), 260); setTimeout(() => beep(320, 160, 0.14, 'square', 0.08 * loud), 520); } }
    else if (e.k === 'opened') {
      const tier = (Items.ITEMS[e.item] || {}).tier || 0, got = e.who === 'g' ? kong() : mineToo, _n = got && counted('crates', 1), loud = near(e.pos), top = [e.pos[0], e.pos[1] + 1.5, e.pos[2]], mine_ = e.who === 'g' ? 'g' : 'c';
      lids.push({ mesh: e.who === 'g' ? mesh.lidG : mesh.lidC, pos: top.slice(), vx: (Math.random() - 0.5) * 3, vy: 9, vz: (Math.random() - 0.5) * 3, t: 0, spin: 0.45 });          /* the lid goes up and over once */
      for (let n = 0; n < 4; n++) { const a = n * 1.5708 + Math.random() * 0.5; lids.push({ mesh: mesh.slats[mine_], pos: [e.pos[0] + Math.sin(a) * 0.8, e.pos[1] + 0.9, e.pos[2] + Math.cos(a) * 0.8], vx: Math.sin(a) * 4, vy: 4 + Math.random() * 2, vz: Math.cos(a) * 4, t: 0, spin: 0.7, ry: a, floor: e.pos[1] + 0.1 }); }          /* and the sides fall away */
      burst(top, 14, 'dust', 4, 3, 0.7); burst(top, 8, 'stone', 4, 5, 0.6);
      beep(150, 70, 0.18, 'triangle', 0.14 * loud + 0.02); setTimeout(() => beep(110, 60, 0.12, 'triangle', 0.1 * loud), 90);
      if (tier >= 1) blasts.push({ pos: e.pos.slice(), t: 0, great: tier === 2 });
      if (tier === 2 && got) [0, 130, 260].forEach((ms, i) => setTimeout(() => beep([523, 659, 784][i], [523, 659, 784][i], 0.3, 'triangle', 0.1), ms));
    }
    else if (e.k === 'power') { const got = e.id === -1 ? kong() : mineToo; burst(e.pos, 18, 'spark', 5, 7, 0.7); if (got) { if (!Items.ITEMS[e.kind].tool) show(itemName(e.kind)); }          /* a tool has its own card */ else beep(500, 700, 0.1, 'square', 0.04 * near(e.pos)); }
    else if (e.k === 'built') { const loud = near(e.pos); beep(240, 480, 0.18, 'square', 0.1 * loud + 0.02); burst(e.pos, 16, 'dust', 6, 4, 0.7); burst(e.pos, 8, 'spark', 4, 7, 0.6); }
    else if (e.k === 'boing') { Music.fx('boing', 0.6 * near(e.pos) + 0.05); beep(220, 900, 0.22, 'triangle', 0.12 * near(e.pos) + 0.02); burst(e.pos, 10, 'spark', 3, 10, 0.5); }
    else if (e.k === 'shot' && e.to) { beep(500, 90, 0.2, 'square', 0.1 * near(e.pos) + 0.02); for (let i = 1; i < 8; i++) burst([0, 1, 2].map(n => e.pos[n] + (e.to[n] - e.pos[n]) * i / 8), 2, 'stone', 1, 1, 0.3); }
    else if (e.k === 'tool') toolUsed(e);
    else if (e.k === 'lift') { beep(90, 220, 0.3, 'square', 0.14 * near(e.pos) + 0.02); Music.roar(0.4 * near(e.pos), 0.2); burst(e.pos, 14, 'dust', 5, 3, 0.6); }
    else if (e.k === 'smashed') { const l = near(e.pos); boom(0.35 * l); shake = Math.max(shake, 0.8 * l); burst([e.pos[0], e.pos[1] + 2, e.pos[2]], 26, 'stone', 9, 8, 0.9); burst(e.pos, 14, 'dust', 8, 3, 0.8); if (e.tree) burst([e.pos[0], e.pos[1] + 5, e.pos[2]], 30, 'grass', 8, 6, 1); }
    else if (e.k === 'rage') { if (kong()) show(tr('SECOND WIND! FULL BREATH, FASTER FEET')); else shout("HE'S MAD!", tr('HE IS FURIOUS! RUN')); Music.roar(1, 1); shake = Math.max(shake, 0.8); }
    else if (e.k === 'turned') { me = { id: -1, name: H.gorilla.name, col: '#ff6a4a', state: 'alive', carry: false, pry: 0, mash: 0, G: { L: H.L, t: 0, events: [], p: Arena.newPlayer(H.gorilla.pos) } }; others = H.chimps.map(c => ({ c, shown: newShown(), prev: c.G.p.pos.slice(), em: null })); document.body.classList.add('gor'); relabel(); yaw = H.gorilla.face; pitch = -0.28; show(tr('CAUGHT! NOW YOU ARE A GORILLA')); Music.roar(1, 1); }
    else if (e.k === 'tagged') { show(tr('{0} IS A GORILLA NOW', H.chimps[e.id].name.toUpperCase())); Music.roar(0.7 * near(e.pos) + 0.2, 0.7); burst(e.pos, 30, 'dust', 9, 5, 0.8); }
    else if (e.k === 'ouch') { show('-' + e.n); Music.roar(0.6, 0.4); burst(e.pos, 30, 'spark', 9, 8, 0.8); shake = Math.max(shake, 0.4); }
    else if (e.k === 'weather') { show(tr(e.say)); beep(300, 700, 0.5, 'sawtooth', 0.12); setTimeout(() => beep(300, 700, 0.5, 'sawtooth', 0.12), 550); }
    else if (e.k === 'impact') { const l = near(e.pos); boom(0.3 * l); shake = Math.max(shake, 0.6 * l); burst(e.pos, 16, 'stone', 8, 8, 0.8); burst(e.pos, 10, 'dust', 6, 2, 0.6); }
    else if (e.k === 'plank') { beep(200, 60, 0.25, 'square', 0.12 * near(e.pos) + 0.02); burst(e.pos, 14, 'stone', 4, 2, 0.8); }
    else if (e.k === 'combined') { if (e.id === -1 ? kong() : mineToo) { show(tr('COMBINED INTO {0}', itemName(e.item))); beep(600, 1400, 0.3, 'triangle', 0.12); found(e.item); } }
    else if (e.k === 'legend') { if (mineToo) { counted('legends', 1); show(tr('LEGENDARY CRATE!')); [0, 120, 240, 360].forEach((ms, i) => setTimeout(() => beep(520 + i * 220, 560 + i * 220, 0.25, 'square', 0.1), ms)); } burst(e.pos, 50, 'spark', 14, 14, 1.2); }
    else if (e.k === 'splash') { beep(700, 300, 0.12, 'triangle', 0.08 * near(e.pos) + 0.01); }
    else if (e.k === 'splat') { beep(160, 60, 0.12, 'square', 0.08 * near(e.pos)); burst(e.pos, 14, 'spark', 5, 5, 0.5); burst(e.pos, 8, 'dust', 4, 2, 0.5); }
    else if (e.k === 'egg') { if (mineToo) { counted('treats', 1); const d = Rewards.load(), prize = e.n >= 10 ? 58 : 8; d.coins += prize; Rewards.save(); show(tr(e.n >= 10 ? 'FOUND THEM ALL!' : 'FOUND ONE') + ' ' + e.n + '/10 · +' + prize); beep(800, 1600, 0.25, 'triangle', 0.12); } burst(e.pos, 20, 'spark', 5, 8, 0.7); }
    else if (e.k === 'peel') { Music.fx('squeak', 0.5 * near(e.pos)); if (mineToo) counted('peels', 1); beep(500, 200, 0.14, 'triangle', 0.08 * near(e.pos) + 0.02); }
    else if (e.k === 'ping') { marks.push({ pos: e.pos.slice(), n: e.n, id: e.id, until: performance.now() + 4000 }); if (marks.length > 6) marks.shift(); if (!kong()) { beep(e.n ? 700 : 500, e.n ? 1000 : 800, 0.12, 'square', 0.09); setTimeout(() => beep(e.n ? 1000 : 500, e.n ? 1300 : 800, 0.12, 'square', 0.09), 130); } }
    else if (e.k === 'golden') { if (mineToo) tally.gold = true; show(mineToo ? tr('GOLDEN BANANA! WORTH 3') : tr('{0} HAS THE GOLDEN BANANA', who.name)); beep(880, 1760, 0.3, 'triangle', 0.12); }
    else if (e.k === 'hat') { if (mineToo) { awardNow('hat'); counted('hats', 1); } show(mineToo ? tr('YOU STOLE HIS HAT!') : kong() ? tr('THEY STOLE YOUR HAT!') : tr('{0} STOLE HIS HAT', who.name)); Music.roar(0.7, 0.7); Music.screech(0.5, 4); burst(e.pos, 24, 'spark', 7, 7, 0.7); }
    else if (e.k === 'go') { Music.roar(0.75, 1); Music.hooray(0.5); show(tr('GO!')); beep(660, 990, 0.25, 'square', 0.12); }
    else if (e.k === 'far') { if (e.id === -1 ? kong() : mineToo) show(tr('TOO FAR AWAY')); }
    else if (e.k === 'missed') { if (mineToo) show(tr('MISSED YOU!')); beep(900, 600, 0.12, 'triangle', 0.08); }
    else if (e.k === 'whistle') { const mine_ = e.id === (me && me.id), loud = mine_ ? 0.16 : 0.16 * near(e.pos); beep(1500, 2300, 0.16, 'sine', loud); setTimeout(() => beep(2300, 1700, 0.22, 'sine', loud), 170); burst(e.pos, 8, 'white', 3, 4, 0.5); }
    else if (e.k === 'found') { const c = H.chimps[e.id]; boom(0.35); burst(e.pos, 24, 'spark', 8, 7, 0.8); show(e.id === (me && me.id) ? tr('YOU WERE FOUND!') : tr('{0} WAS FOUND!', label(c ? c.name : ''))); }
    else if (e.k === 'slipped') { boom(0.3); shake = Math.max(shake, near(e.pos)); beep(900, 100, 0.5, 'triangle', 0.14); burst(e.pos, 22, 'spark', 8, 6, 0.8); daze(-1, 1.6, 1); yell(-1, 'WHO PUT THAT THERE?', 2); shout('OOPS!', tr('HE SLIPPED!')); Music.fx('fall', 0.7 * near(e.pos) + 0.1); if (!kong()) Music.hooray(0.5); Music.roar(0.5, 0.3); Music.screech(0.4, 4); }
    else if (e.k === 'bonked' || e.k === 'oof') { wham(e.pos, e.k === 'oof' ? kong() : mineToo); daze(e.k === 'oof' ? -1 : e.id, 2.6, 0.9); if (e.k === 'oof') yell(-1, 'OW OW OW!'); else yell(e.id);
      const loud = near(e.pos), yours = e.k === 'oof' ? kong() : mineToo, lift = e.o === 'fan' || e.o === 'geyser';
      for (const o of H.obs || []) if (o.k === e.o && Math.hypot(o.x - e.pos[0], o.z - e.pos[2]) < 8) o.hit = H.t;
      const fv = yours ? 0.8 : 0.45 * loud; Music.fx(lift || e.k === 'oof' ? 'boing' : 'bonk', fv); if (yours) Music.fx('whistle', 0.8);
      if (lift) beep(240, 900, 0.35, 'triangle', yours ? 0.16 : 0.1 * loud);
      else { beep(e.o === 'bumper' ? 180 : 420, e.o === 'bumper' ? 700 : 70, 0.22, 'square', yours ? 0.2 : 0.1 * loud); burst(e.pos, 14, 'spark', 7, 5, 0.5); if (e.k === 'bonked' && yours) { shake = 1; slowT = 0.3; Music.screech(0.6, 2); } else if (yours) { shake = 1; slowT = 0.25; Music.roar(0.6, 0.5); } }
      if (yours) shout(lift ? 'WHEEE!' : 'BONK!');
    }
    else if (e.k === 'blocked') { beep(1400, 400, 0.25, 'triangle', 0.12); burst(e.pos, 24, 'spark', 9, 6, 0.6); if (mineToo) show(tr('SHIELD BLOCKED IT')); }
    else if (e.k === 'trapped') { beep(160, 60, 0.3, 'square', 0.15); if (mineToo) show(tr('STUCK IN A TRAP!')); }
    else if (e.k === 'popped') { beep(700, 200, 0.2, 'square', 0.08 * near(e.pos) + 0.02); burst(e.pos, 20, 'dust', 6, 4, 0.6); }
    else if (e.k === 'launched') { beep(200, 900, 0.5, 'sawtooth', 0.2); boom(0.5); shake = Math.max(shake, 0.4 + near(e.pos)); burst(e.pos, 40, 'spark', 12, 12, 0.9); burst(e.pos, 30, 'dust', 16, 3, 0.8); shout('TO THE MOON!', tr(kong() ? 'LAUNCHED! STAY OUT OF THE CIRCLE' : 'THE GORILLA GOT LAUNCHED!')); Music.fx('whistle', 0.8); if (kong()) Music.fx('aww', 0.6); else Music.hooray(0.8); Music.roar(0.7, 0.6); Music.screech(0.3, 4); }
    else if (e.k === 'roar') { reveal = clock + 5; const loud = 0.45 * near(e.pos) + 0.08; beep(130, 45, 1.3, 'sawtooth', loud); beep(97, 38, 1.4, 'square', loud * 0.6); shake = Math.max(shake, near(e.pos)); show(tr(kong() ? 'ROAR! YOU CAN SEE THEM' : 'ROAR! HE CAN SEE YOU')); Music.roar(Math.min(1, loud * 1.8 + 0.25), 1); }
    else if (e.k === 'wrecked') { const loud = near(e.pos); beep(75, 30, 0.45, 'square', 0.14 * loud + 0.02); boom(0.3 * loud + 0.03); shake = Math.max(shake, 0.7 * loud); burst(e.pos, 16, 'stone', 7, 7, 1); burst(e.pos, 14, 'dust', 9, 2, 0.9);
      for (let i = 0; i < 14 && lumps.length < 90; i++) { const a = Math.random() * 6.283, out = 3 + Math.random() * 7; lumps.push({ p: [e.pos[0] + Math.cos(a) * e.w * Math.random(), e.pos[1] - Math.random(), e.pos[2] + Math.sin(a) * e.d * Math.random()], v: [Math.cos(a) * out, 3 + Math.random() * 9, Math.sin(a) * out], s: 0.25 + Math.random() * Math.random() * 0.8, t: 0, spin: Math.random() * 6 }); } }
    else if (e.k === 'slam') { const loud = near(e.pos), dug = Heist.holeOf(e); if (guest()) Heist.dent(H, e.pos[0], e.pos[2], dug.r, dug.deep); window.scar(e.pos[0], e.pos[2], dug.r, 'hole'); if (loud > 0.45 && e.r >= 4) slowT = Math.max(slowT, 0.09); burst(e.pos, Math.round(dug.r * 4), 'grass', dug.r * 2, 10, 0.9); burst(e.pos, Math.round(dug.r * 3), 'stone', dug.r * 2, 12, 1);          /* the ground flies up, and for a blink everything holds */ beep(90, 28, 0.6, 'sine', 0.6 * loud + 0.05); beep(160, 40, 0.3, 'square', 0.15 * loud); shake = Math.max(shake, 1.3 * loud); burst(e.pos, 30, 'dust', e.r * 1.6, 2, 0.7); burst(e.pos, 14, 'stone', 9, 8, 0.8); }
    else if (e.k === 'swing') { beep(420, 90, 0.25, 'sawtooth', 0.14 * near(e.pos)); Music.fx('squawk', 0.75 * near(e.pos) + 0.05); }
    else if (e.k === 'smack' || e.k === 'thrown') { wham(e.pos, mineToo || kong()); daze(e.id, 2.8, 0.9); yell(e.id); if (!kong()) yell(-1, 'HA HA HA!', 1.6); if (gor) gor.shown.laugh = clock + 1.8; beep(520, 80, 0.2, 'square', mineToo ? 0.2 : 0.09 * near(e.pos)); burst(e.pos, 14, 'spark', 7, 5, 0.5); Music.screech((mineToo ? 0.6 : 0.4 * near(e.pos)), e.k === 'thrown' ? 4 : 2); const fv = mineToo || kong() ? 0.85 : 0.45 * near(e.pos); Music.fx('bonk', fv); if (e.k === 'thrown') Music.fx('whistle', fv); if (mineToo) { shake = 1; slowT = 0.3; shout(e.k === 'thrown' ? 'YEET!' : 'BONK!'); if (Math.random() < 0.5) Music.fx('laugh', 0.6); } else if (kong()) shout(e.k === 'thrown' ? 'HOME RUN!' : 'BONK!', tr(e.k === 'thrown' ? 'YEETED {0}' : 'BONKED {0}', who.name.toUpperCase())); }
    else if (e.k === 'squash') { wham(e.pos, mineToo || kong()); if (who) pancake(who, e.pos); if (gor) gor.shown.laugh = clock + 1.8; Music.fx('squeak', mineToo || kong() ? 0.8 : 0.4 * near(e.pos)); Music.fx('laugh', mineToo || kong() ? 0.7 : 0.45 * near(e.pos)); Music.screech(mineToo ? 0.6 : 0.4 * near(e.pos), 2); Music.roar(0.35 * near(e.pos), 0.2); beep(110, 30, 0.5, 'sine', 0.4 * near(e.pos) + 0.05); burst(e.pos, 22, 'dust', 6, 3, 0.8); burst(e.pos, 8, 'spark', 4, 7, 0.9); if (mineToo) { shake = 1.2; slowT = 0.5; shout('SPLAT!', H.final ? tr('KNOCKED OUT') : tr('SMASHED! BACK IN {0}', RULES.respawn)); } else show(tr('{0} GOT SMASHED', who.name)); }
    else if (e.k === 'spotted' && kong()) { /* his own senses */ }
    else if (e.k === 'spotted' && mineToo) { show(tr('HE SEES YOU!')); Music.fx('uhoh', 0.7); Music.roar(0.5, 0.3); beep(880, 660, 0.18, 'square', 0.08); }
    else if (e.k === 'grabbed' && mineToo) { daze(e.id, 0, 1.2); shout('GOTCHA!', tr('HE GOT YOU!')); Music.fx('laugh', 0.8); Music.roar(0.7, 0.55); Music.screech(0.5, 3); }
    else if (e.k === 'wriggle') { beep(300, 900, 0.2, 'triangle', 0.1); if (mineToo) show(tr('SLIPPED FREE!')); }
    else if (e.k === 'roll') { const b = e.b; rolling2.push({ x: b[0], y: b[1], z: b[2], vx: b[3], vy: b[4], vz: b[5], t: 0 }); const l = near([b[0], b[1], b[2]]); boom(0.25 * l + 0.05); }
    else if (e.k === 'mudslide') { mudAt = 14; carved = 14; slides++; { const R = Arena.rng(H.L.seed * 7 + slides); lanes = [0, 1, 2].map(i => ({ a: i * 2.094 + R() * 1.4, w: R() * 6 })); } show(tr('MUDSLIDE! JUMP IT!')); boom(0.6); beep(120, 40, 1.4, 'sawtooth', 0.22); shake = Math.max(shake, 0.9); Music.roar(1, 0.9); }
    else if (e.k === 'pick' && mineToo) { burst([me.G.p.pos[0], me.G.p.pos[1] + 1.4, me.G.p.pos[2]], 22, 'spark', 5, 8, 0.7); slowT = Math.max(slowT, 0.08); beep(500, 900, 0.12, 'square', 0.1); shout('YOINK!', tr('GOT ONE! RUN TO THE FLAG')); Music.fx('squeak', 0.8); Music.screech(0.35, 2); }
    else if (e.k === 'score') { if (mineToo && tally.gold) { tally.golden = true; tally.gold = false; counted('golden', 1); } Music.screech(0.45, 4); Music.roar(0.3, 0.45); const o = others.find(o => o.c === who); if (o) o.shown.emote = { i: [0, 3, 4, 1][(H.score + e.id) % 4], at: clock }; beep(660, 660, 0.1, 'square', 0.1); setTimeout(() => beep(990, 990, 0.18, 'square', 0.1), 90); burst(e.pos, 16, 'spark', 4, 8, 0.8); const line = (mineToo ? tr('YOU BANKED ONE!') : tr('{0} BANKED ONE', who.name)) + '  ' + H.score + '/' + H.goal; if (mineToo) shout('BANANA-RAMA!', line); else show(line); if (kong()) Music.fx('aww', 0.5); else Music.hooray(mineToo ? 0.8 : 0.5); }
    else if (e.k === 'returned' && mineToo) { show(tr('HE TOOK IT BACK')); Music.fx('aww', 0.5); }
    else if (e.k === 'revive' && !mineToo && e.saved && me.id >= 0 && who && Math.hypot(who.G.p.pos[0] - G.p.pos[0], who.G.p.pos[2] - G.p.pos[2]) < 4) { awardNow('saver'); counted('saves', 1); }
    else if (e.k === 'revive' && mineToo) { show(tr(e.saved ? 'A FRIEND SAVED YOU!' : 'BACK IN!')); mine.q = null; }
    else if (e.k === 'final') { show(tr('NO MORE RESPAWNS')); beep(200, 800, 0.6, 'sawtooth', 0.1); }
    else if (e.k === 'won' || e.k === 'lost') { overAt = performance.now() + 1700; { const mineWon = (e.k === 'won') !== kong(), line = tr(e.k === 'won' ? 'HEIST COMPLETE!' : 'THE GORILLA WINS'); if (mineWon) shout('CHAMPIONS!', line); else show(line); Music.fx(mineWon ? 'cheer' : 'aww', 0.8); } Music.jingle((e.k === 'won') !== kong()); if ((e.k === 'won') !== kong()) { [0, 700, 1500, 2400].forEach((ms, i) => setTimeout(() => Music.screech(0.45, 3 + i % 3), ms)); if (kong()) { Music.roar(0.9, 1); Music.drum(0.5, 10); } } else { Music.roar(0.9, 1); setTimeout(() => Music.drum(0.5, 10), 700); } }
    else if (e.k === 'chat') { const m = H.chat[H.chat.length - 1]; if (m) { bubbles.set(m.id || 0, { text: said(m), until: performance.now() + 3600 }); beep(1100, 1300, 0.05, 'sine', 0.04); } }
  }

  /* ---------- the gorilla's body language ---------- */
  function gorillaPose(q, t) {
    const g = H.gorilla, k = g.t, W = Heist.WIND, moving = Math.hypot(g.vel[0], g.vel[2]) > 1;
    Object.assign(q, { twist: 0, bend: 0.1, w: [0, 0], an: [0, 0], roll: q.roll || 0 });
    if (moving) { const s = Math.sin(g.stride), c = Math.cos(g.stride); q.lean = -0.75 + c * 0.1; q.head = 0.7; q.y = HIP + Math.abs(s) * 0.08; q.twist = s * 0.18; q.roll = c * 0.1; q.a = [[0.6 + s * 0.8, 0.25], [0.6 - s * 0.8, 0.25]]; q.e = [0.2 + Math.max(0, c) * 0.6, 0.2 + Math.max(0, -c) * 0.6]; q.l = [0.5 - s * 0.6, 0.5 + s * 0.6]; q.k = [-0.7 - Math.max(0, -c) * 0.6, -0.7 - Math.max(0, c) * 0.6]; q.w = [-c * 0.5, c * 0.5]; }
    else { const b = Math.sin(t * 1.7); q.lean = -0.35 + b * 0.05; q.head = 0.25; q.headY = Math.sin(t * 0.8) * 0.6; q.y = HIP + b * 0.015; q.a = [[0.4, 0.3], [0.4, 0.3]]; q.e = [0.15, 0.15]; q.l = [0.45, 0.45]; q.k = [-0.7, -0.7];
      const at = t % 13, u = at > 9 && at < 11 ? Math.min(1, Math.sin((at - 9) / 2 * Math.PI) * 2) : 0;          /* a huge yawn, or a good scratch */
      if (u && Math.floor(t / 13) % 2) { q.a = [[0.4 + 2.4 * u, 0.3 + 0.7 * u], [0.4 + 2.4 * u, 0.3 + 0.7 * u]]; q.e = [0.15 + 0.5 * u, 0.15 + 0.5 * u]; q.lean = -0.35 + 0.7 * u; q.head = 0.25 + 0.65 * u; q.headY = 0; }
      else if (u) { q.a = [[0.4, 0.3], [0.4 + 2.3 * u, 0.3 + 0.2 * u]]; q.e = [0.15, 0.15 + (1.75 + Math.sin(t * 20) * 0.3) * u]; q.head = 0.25 - 0.2 * u; q.roll = 0.08 * u; }
      if (g.stam < 30) { const puffing = Math.sin(t * 9); q.lean = -0.6 + puffing * 0.1; q.head = 0.1 + puffing * 0.12; q.y = HIP - 0.06 + puffing * 0.035; q.a = [[0.6, 0.45 + puffing * 0.1], [0.6, 0.45 + puffing * 0.1]]; } }          /* out of breath */
    const s = g.state, wind = k < Heist.windOf(g);
    if (s === 'swat') { if (wind) { q.twist = -0.95; q.lean = -0.2; q.a = [[0.9, 0.3], [1.7, 1.75]]; q.e = [0.5, 0.35]; q.headY = 0.5; } else { q.twist = 1.15; q.lean = -0.55; q.a = [[0.3, 0.9], [1.45, -0.25]]; q.e = [0.3, 0.05]; q.headY = -0.3; } }
    if (s === 'slam') { if (wind) { q.lean = 0.32; q.head = 0.1; q.y = HIP + 0.14; q.a = [[3.1, 0.25], [3.1, 0.25]]; q.e = [0.5, 0.5]; q.bend = 0.3; } else { q.lean = -1.05; q.head = 0.95; q.y = HIP - 0.2; q.a = [[1.25, 0.12], [1.25, 0.12]]; q.e = [0.05, 0.05]; q.k = [-1.5, -1.5]; q.l = [1.1, 1.1]; q.bend = -0.35; } }
    if (s === 'grab') { if (wind) { q.lean = -0.25; q.a = [[0.9, 1.3], [0.9, 1.3]]; q.e = [0.7, 0.7]; } else { q.lean = -0.55; q.a = [[1.75, -0.15], [1.75, -0.15]]; q.e = [0.2, 0.2]; } }
    if (s === 'hold') { q.lean = -0.08; q.head = 0.02; q.headY = Math.sin(t * 7) * 0.12; q.a = [[1.75, -0.32], [1.75, -0.32]]; q.e = [0.55, 0.55]; q.l = [0.45, 0.45]; q.k = [-0.7, -0.7]; }
    if (s === 'spin') { if (wind) { q.twist = -0.8; q.y = HIP - 0.1; q.a = [[1.2, 1.2], [1.2, 1.2]]; } else { q.lean = -0.5; q.a = [[0.25, 1.65], [0.25, 1.65]]; q.e = [0.05, 0.05]; } }
    if (s === 'leap') { if (wind) { q.y = HIP - 0.24; q.lean = -0.9; q.l = [1.4, 1.4]; q.k = [-2, -2]; q.a = [[-0.5, 0.4], [-0.5, 0.4]]; } else if (!g.hit) { q.lean = -0.35; q.a = [[3, 0.6], [3, 0.6]]; q.e = [0.4, 0.4]; q.l = [1.5, 1.1]; q.k = [-1.9, -1.6]; } else { q.y = HIP - 0.2; q.lean = -0.95; q.a = [[1.2, 0.2], [1.2, 0.2]]; q.l = [1.1, 1.1]; q.k = [-1.5, -1.5]; } }
    if (s === 'roar') { const beat = Math.sin(t * 19); q.lean = 0.22; q.head = 0.6; q.headY = beat * 0.08; q.twist = beat * 0.12; q.y = HIP + 0.08; q.a = [[0.95 + Math.max(0, beat) * 0.6, -0.12], [0.95 + Math.max(0, -beat) * 0.6, -0.12]]; q.e = [2.15 - Math.max(0, beat) * 0.6, 2.15 - Math.max(0, -beat) * 0.6]; }
    if (s === 'rock') { if (wind) { q.lean = 0.25; q.y = HIP + 0.1; q.a = [[3, 0.3], [3, 0.3]]; q.e = [0.7, 0.7]; } else { q.lean = -0.8; q.a = [[1.6, 0.15], [1.6, 0.15]]; q.e = [0.05, 0.05]; } }
    if (s === 'clap') { if (wind) { q.lean = -0.05; q.head = 0.2; q.a = [[1.6, 1.6], [1.6, 1.6]]; q.e = [0.15, 0.15]; } else { q.lean = -0.55; q.a = [[1.6, -0.28], [1.6, -0.28]]; q.e = [0.2, 0.2]; } }
    if (s === 'charge' && wind) { q.y = HIP - 0.22; q.lean = -1; q.head = 0.9; q.l = [1.3, 1.3]; q.k = [-1.8, -1.8]; q.a = [[-0.4, 0.5], [-0.4, 0.5]]; }
    if (s === 'flung') { q.spin = k < Heist.RING.air ? -k * 11 : 0; if (k < Heist.RING.air) { q.a = [[2.4, 1.2], [2.4, 1.2]]; q.l = [1.2, 0.6]; q.k = [-1.2, -0.8]; } else { q.y = 0.34; q.lean = 0.3; q.head = -0.3; q.headY = Math.sin(t * 9) * 0.5; q.l = [1.55, 1.55]; q.k = [-0.5, -0.5]; } }
    if (s === 'swat' && g.v === 1) { q.a = [q.a[1], q.a[0]]; q.e = [q.e[1], q.e[0]]; q.twist = -q.twist; q.headY = -(q.headY || 0); }          /* the backhand is the swipe the other way round */
    if (moving && ['swat', 'slam', 'grab', 'rock', 'clap', 'spin'].includes(s)) { const w = Math.sin(g.stride), c = Math.cos(g.stride); q.l = [0.5 - w * 0.6, 0.5 + w * 0.6]; q.k = [-0.7 - Math.max(0, -c) * 0.6, -0.7 - Math.max(0, c) * 0.6]; }          /* legs keep walking under the blow */
    if (g.opening > 0 && !moving && (s === 'guard' || s === 'chase')) { const yank = Math.pow(Math.max(0, Math.sin(g.opening * 16)), 2); q.lean = -0.95 + yank * 0.75; q.head = 0.8 - yank * 0.6; q.y = HIP - 0.2 + yank * 0.16; q.a = [[1.3 + yank * 0.9, 0.12], [1.3 + yank * 0.9, 0.12]]; q.e = [0.2 + yank * 0.6, 0.2 + yank * 0.6]; q.l = [1.1, 1.1]; q.k = [-1.5, -1.5]; }          /* ripping the lid off */
    { const up = g.pos[1] - (g.lastY === undefined ? g.pos[1] : g.lastY); if (g.lastY !== g.pos[1]) { g.scaleT = up > 0.04 && (s === 'guard' || s === 'chase') && g.pos[1] - Arena.height(H.L, g.pos[0], g.pos[2]) > 0.4 ? performance.now() + 220 : g.scaleT; g.lastY = g.pos[1]; } if (performance.now() < g.scaleT) { const c = Math.sin(g.pos[1] * 1.5), a1 = Math.max(0, c), b1 = Math.max(0, -c); q.lean = -0.12; q.head = 0.75; q.twist = c * 0.3; q.a = [[1.7 + a1 * 1.4, 0.35], [1.7 + b1 * 1.4, 0.35]]; q.e = [1.3 - a1 * 1.15, 1.3 - b1 * 1.15]; q.l = [0.35 + b1 * 1.35, 0.35 + a1 * 1.35]; q.k = [-0.4 - b1 * 1.5, -0.4 - a1 * 1.5]; } }          /* hand over hand up a wall */
    if (s === 'slip') { q.y = 0.34; q.lean = 0.55; q.head = -0.3; q.headY = Math.sin(t * 11) * 0.6; q.l = [1.9, 1.5]; q.k = [-0.3, -0.5]; q.a = [[2.2, 1.3], [-0.6, 1.2]];
      if (k < 0.55) { q.spin = -k / 0.55 * 6.283; q.y = 0.34 + Math.sin(k / 0.55 * Math.PI) * 1.1; q.l = [2.2, 1.9]; q.a = [[2.6 + Math.sin(t * 30) * 0.5, 1.4], [2.6 - Math.sin(t * 30) * 0.5, 1.4]]; } }          /* feet in the air, over he goes */
    else if (s !== 'flung') q.spin = 0;
    if (gor && gor.shown.laugh > clock && (s === 'guard' || s === 'chase')) { const ha = Math.sin(clock * 22); q.lean = -0.02 + ha * 0.09; q.head = 0.75 + ha * 0.15; q.twist = ha * 0.07; q.a = [[0.85, 0.05], [1.75, 0.1]]; q.e = [2 + ha * 0.25, 0.02]; }          /* HA HA, pointing */
    if (s === 'sulk') { q.y = 0.34; q.lean = 0.12; q.head = -0.5; q.headY = Math.sin(t * 1.3) * 0.25; q.l = [1.55, 1.55]; q.k = [-0.5, -0.5]; q.a = [[0.5, 0.35], [0.5, 0.35]]; q.ls = [0.35, 0.35]; }
    if (lobby) sneezePose(q);
    return q;
  }

  /* ---------- the obstacles on the mountain ---------- */
  let obsMesh = null;
  function obstacleMeshes() {
    const WOOD = [0.5, 0.3, 0.12], DARK = [0.16, 0.15, 0.2], STEEL = [0.62, 0.66, 0.74], RED = [0.92, 0.12, 0.1], GOLD = [1, 0.8, 0.12], WHITE = [0.96, 0.95, 0.9], BLUE = [0.2, 0.5, 0.95], STONE = [0.45, 0.42, 0.5];
    return {
      hammerPost: part(s => { s.limb([0, -2, 0], [0, 2.2, 0], 0.7, 0.55, DARK, 0, 9); s.blob([0, 2.3, 0], [0.75, 0.5, 0.75], GOLD, 0, 9, 6); }),
      hammerArm: part(s => { s.limb([0, 0, 0], [4, 0, 0], 0.26, 0.26, WOOD, 0, 7); s.box([4.6, 0, 0], [1.5, 1.9, 2.4], RED, 0); for (const z of [-1.3, 1.3]) s.box([4.6, 0, z], [1.7, 2.1, 0.3], GOLD, 0); }),
      logBody: part(s => { s.limb([-2.3, 0, 0], [2.3, 0, 0], 0.72, 0.72, WOOD, 0, 10); for (const x of [-2.34, 2.34]) s.blob([x, 0, 0], [0.12, 0.66, 0.66], [0.82, 0.62, 0.34], 0, 10, 6); for (const x of [-1.4, 1.4]) s.limb([x - 0.16, 0, 0], [x + 0.16, 0, 0], 0.8, 0.8, DARK, 0, 10); }),
      logFrame: part(s => { for (const x of [-3.1, 3.1]) s.limb([x, -2, 0], [x, 8.6, 0], 0.28, 0.22, DARK, 0, 7); s.limb([-3.3, 8.6, 0], [3.3, 8.6, 0], 0.3, 0.3, DARK, 0, 7); }),
      rope: part(s => s.limb([0, 0, 0], [0, 1, 0], 0.07, 0.07, [0.85, 0.66, 0.35], 0, 5)),
      bumper: part(s => { s.limb([0, -0.6, 0], [0, 0.5, 0], 1.35, 1.35, DARK, 0, 14); for (let i = 0; i < 4; i++) s.limb([0, 0.5 + i * 0.4, 0], [0, 0.9 + i * 0.4, 0], 1.2, 1.2, i % 2 ? WHITE : RED, 0, 14); s.blob([0, 2.15, 0], [1.3, 0.55, 1.3], BLUE, 0, 14, 8); s.blob([0, 2.65, 0], [0.34, 0.34, 0.34], GOLD, 5, 8, 6); }),
      fanBase: part(s => { s.limb([0, -0.6, 0], [0, 0.22, 0], 2, 1.85, DARK, 0, 16); s.limb([0, 0.22, 0], [0, 0.3, 0], 1.7, 1.7, [0.3, 0.75, 0.95], 0, 16); }),
      fanBlade: part(s => { for (let i = 0; i < 4; i++) { const a = i * 1.5708; s.limb([0, 0, 0], [Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55], 0.09, 0.34, WHITE, 0, 5); } s.blob([0, 0.05, 0], [0.34, 0.22, 0.34], GOLD, 0, 8, 6); }),
      glovePost: part(s => { s.box([0, 0.7, -0.2], [1.6, 3, 1], BLUE, 0); s.box([0, 2.3, -0.2], [1.9, 0.35, 1.25], GOLD, 0); }),
      spring: part(s => { for (let i = 0; i < 40; i++) { const at = n => [Math.cos(n * 0.8) * 0.3, Math.sin(n * 0.8) * 0.3, n / 40]; s.limb(at(i), at(i + 1), 0.07, 0.07, STEEL, 0, 4); } }),
      glove: part(s => { s.blob([0, 0, 0.25], [0.95, 0.85, 1], RED, 0, 12, 9); s.blob([-0.65, -0.1, 0.35], [0.4, 0.38, 0.6], RED, 0, 9, 7); s.limb([0, 0, -0.75], [0, 0, -0.25], 0.5, 0.62, WHITE, 0, 10); }),
      stompFrame: part(s => { for (const x of [-1.9, 1.9]) { s.limb([x, -2, 0], [x, 9.4, 0], 0.26, 0.22, DARK, 0, 7); s.blob([x, 9.6, 0], [0.45, 0.4, 0.45], RED, 5, 8, 6); } s.limb([-2.1, 9.2, 0], [2.1, 9.2, 0], 0.24, 0.24, DARK, 0, 7); }),
      stompBlock: part(s => { s.box([0, 1.2, 0], [2.9, 2, 2.9], STONE, 2); s.box([0, 2.35, 0], [3.1, 0.35, 3.1], DARK, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -1.05 + i * 0.7, z = -1.05 + j * 0.7; s.limb([x, 0.25, z], [x, -0.1, z], 0.24, 0.02, STEEL, 0, 5); } for (const z of [-1.47, 1.47]) { s.box([-0.55, 1.4, z], [0.5, 0.28, 0.06], RED, 5); s.box([0.55, 1.4, z], [0.5, 0.28, 0.06], RED, 5); } }),
      cannon: part(s => { s.limb([0, 0.8, -0.8], [0, 1.05, 1.5], 0.75, 0.55, DARK, 0, 12); s.limb([0, 1.03, 1.3], [0, 1.06, 1.62], 0.68, 0.68, GOLD, 0, 12); for (const x of [-0.85, 0.85]) { s.limb([x - 0.15, 0.5, -0.2], [x + 0.15, 0.5, -0.2], 0.68, 0.68, WOOD, 0, 12); s.blob([x, 0.5, -0.2], [0.24, 0.24, 0.24], GOLD, 0, 8, 5); } }),
      ball: part(s => { s.blob([0, 0, 0], [0.82, 0.82, 0.82], [0.1, 0.09, 0.13], 0, 12, 9); s.blob([-0.25, 0.4, 0.3], [0.2, 0.14, 0.2], STEEL, 0, 6, 4); }),
      geyser: part(s => { for (let i = 0; i < 11; i++) { const a = i * 0.571; s.blob([Math.cos(a) * 1.55, 0.05, Math.sin(a) * 1.55], [0.5, 0.42 + (i % 3) * 0.12, 0.5], STONE, 2, 7, 5); } s.blob([0, -0.1, 0], [1.35, 0.2, 1.35], [0.3, 0.75, 1], 5, 14, 5); }),
      spout: part(s => { s.limb([0, 0, 0], [0, 1, 0], 1.1, 0.5, [0.55, 0.85, 1], 5, 10); s.blob([0, 1, 0], [0.9, 0.09, 0.9], [0.9, 0.98, 1], 5, 10, 6); }),
      goo: part(s => { s.blob([0, 0, 0], [0.82, 0.16, 0.82], [1, 0.66, 0.05], 0, 9, 4); s.blob([0.2, 0.1, -0.15], [0.22, 0.09, 0.22], [1, 0.9, 0.45], 5, 6, 4); }),
      warn: part(s => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = (i + 1) / 16 * 6.283, at = (q, r) => [Math.cos(q) * r, 0, Math.sin(q) * r]; s.quad(at(a, 0.72), at(a, 1), at(b, 1), at(b, 0.72), [1, 0.15, 0.1], 4); } })
    };
  }
  function drawObstacles(dt, eye) {
    if (!H.obs || !H.obs.length) return;
    const m = obsMesh || (obsMesh = obstacleMeshes()), t = H.t, L = H.L, gy = (x, z) => Arena.height(L, x, z);
    for (const o of H.obs) {
      const far = Math.hypot(o.x - eye[0], o.z - eye[2]); if (far > 150) continue;
      const real = Obstacles.part(L, o, t), B = Obstacles.BIG, down = (v, c) => c + (v - c) / B, th = Math.atan2(Math.cos(o.a), Math.sin(o.a)), at = chain(trans(o.x, o.y, o.z), ry(th)), close = far < 55, was = o.was; o.was = !!real.on;
      /* drawn at its ordinary size and then blown up about its foot, so every moving part lines up with what hits you */
      const q = Object.assign({}, real, { x: down(real.x, o.x), y: down(real.y, o.y), z: down(real.z, o.z) }), grow = chain(trans(o.x, o.y, o.z), scale(B, B, B), trans(-o.x, -o.y, -o.z));
      const put = (mesh, model) => draw_(mesh, chain(grow, model)), ground = (x, z) => down(gy(o.x + (x - o.x) * B, o.z + (z - o.z) * B), o.y);
      const loud = Math.max(0, 1 - Math.hypot(o.x - G.p.pos[0], o.z - G.p.pos[2]) / 40);
      if (o.k === 'hammer') { put(m.hammerPost, trans(o.x, o.y, o.z)); put(m.hammerArm, chain(trans(o.x, o.y + 1.1, o.z), ry(-q.a), rz(Math.atan2(q.y - (o.y + 1.1), 4.6)))); put(m.warn, chain(seat(q.x, ground(q.x, q.z) + 0.15, q.z, 0, 1.3 * B), scale(1.3, 1, 1.3))); }
      else if (o.k === 'log') { const lt = Math.atan2(-Math.cos(o.a), -Math.sin(o.a)), frame = chain(trans(o.x, o.y, o.z), ry(lt)); put(m.logFrame, frame); put(m.logBody, chain(trans(q.x, q.y, q.z), ry(lt))); for (const side of [-1.4, 1.4]) { const ux = -Math.sin(o.a) * side, uz = Math.cos(o.a) * side, x0 = o.x + ux, z0 = o.z + uz, y0 = o.y + 8.6, dx = q.x + ux - x0, dy = q.y - y0, dz = q.z + uz - z0, len = Math.hypot(dx, dy, dz); put(m.rope, chain(trans(x0, y0, z0), ry(Math.atan2(dx, dz)), rx(Math.acos(dy / len)), scale(1, len, 1))); } }
      else if (o.k === 'bumper') { const squash = o.hit && t - o.hit < 0.35 ? 1 + Math.sin((t - o.hit) / 0.35 * 3.14) * 0.3 : 1; put(m.bumper, chain(trans(o.x, o.y, o.z), scale(squash, 2 - squash, squash))); }
      else if (o.k === 'fan') { put(m.fanBase, seat(o.x, o.y, o.z, 0, 2 * B)); put(m.fanBlade, chain(seat(o.x, o.y, o.z, 0, 2 * B), trans(0, 0.45, 0), ry(t * 14))); if (close && Math.random() < dt * 22) burst([o.x + Math.random() * 2.4 - 1.2, o.y + 0.5, o.z + Math.random() * 2.4 - 1.2], 1, 'white', 0.4, 11, 0.5); }
      else if (o.k === 'glove') { const d = 0.9 + q.out * 4.2; put(m.glovePost, at); put(m.spring, chain(at, trans(0, 1.2, 0.2), scale(1, 1, Math.max(0.2, d - 0.8)))); put(m.glove, chain(at, trans(q.warn ? Math.sin(t * 50) * 0.12 : 0, 1.2, d))); if (q.on && !was && loud) beep(300, 90, 0.14, 'square', 0.1 * loud); }
      else if (o.k === 'stomper') { put(m.stompFrame, trans(o.x, o.y, o.z)); put(m.stompBlock, trans(o.x + (q.warn ? Math.sin(t * 55) * 0.1 : 0), q.y, o.z)); if (q.warn || q.on) put(m.warn, chain(seat(o.x, o.y + 0.15, o.z, 0, 2.3 * B), scale(2.3, 1, 2.3))); if (q.on && !was && loud) { beep(110, 40, 0.3, 'sine', 0.35 * loud); burst([o.x, o.y + 0.3, o.z], 16, 'dust', 8, 2, 0.6); shake = Math.max(shake, 0.25 * loud); } }
      else if (o.k === 'cannon') { put(m.cannon, chain(at, trans(0, 0, q.shot < 0.2 ? -0.35 * (1 - q.shot / 0.2) : 0))); if (q.ball) draw_(m.ball, chain(trans(real.x, real.y, real.z), scale(B, B, B), ry(th), rx(q.shot * 9))); if (q.on && !was && loud) { beep(160, 45, 0.3, 'sawtooth', 0.2 * loud); burst([o.x + Math.cos(o.a) * 2, o.y + 1.1, o.z + Math.sin(o.a) * 2], 12, 'dust', 6, 3, 0.5); } }
      else if (o.k === 'geyser') { put(m.geyser, seat(o.x, o.y, o.z, 0, 1.6 * B)); if (q.warn && close && Math.random() < dt * 30) burst([o.x + Math.random() * 1.8 - 0.9, o.y + 0.2, o.z + Math.random() * 1.8 - 0.9], 1, 'white', 0.8, 3, 0.35); if (q.warn) put(m.warn, chain(seat(o.x, o.y + 0.2, o.z, 0, 2 * B), scale(2, 1, 2))); if (q.up) { put(m.spout, chain(trans(o.x, o.y, o.z), scale(1, 6 + Math.sin(t * 30) * 0.6, 1))); if (close) burst([o.x, o.y + 6, o.z], 2, 'white', 5, 4, 0.7); if (!was && loud) beep(200, 900, 0.45, 'triangle', 0.14 * loud); } }
      else { draw_(m.goo, chain(seat(o.x, o.y + 0.09, o.z, 0, 1.3 * B), scale(1.6 * B, 1, 1.6 * B))); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 2.6 * B * Math.sqrt((i + 0.5) / 13), x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; draw_(m.goo, chain(seat(x, gy(x, z) + 0.09, z, a, 0.9 * B), scale(1.15 * B, 1, 1.15 * B))); } }
    }
  }
  /* the pile: a solid mound with bananas lying all over it, so not one hangs in the air. It sinks as they are stolen */
  function drawHeap(full) {
    const f = Math.max(0.16, Math.min(1, full)), wide = 0.55 + f * 0.45, tall = 0.3 + f * 0.7, x = H.pile[0], y = H.pile[1], z = H.pile[2], n = Math.round(14 + f * 48);
    draw_(mesh.heap, chain(trans(x, y, z), scale(wide, tall, wide)));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, a = i * 2.39996, r = 2.45 * wide * Math.sqrt(u), in_ = Math.min(1, r / (2.15 * wide)), top = Math.max(0, (Math.sqrt(1 - in_ * in_) * 1.12 - 0.12) * tall);
      const slope = in_ * in_ * 0.85 * (r > 2.15 * wide ? 0 : 1);          /* lies along the side of the mound */
      draw_(mesh.fruit[i % 3], chain(trans(x + Math.cos(a) * r, y + top + 0.14 + (i % 3) * 0.09, z + Math.sin(a) * r), ry(-a + 1.5708 + Math.sin(i * 7) * 0.7), rx(slope), scale(2.6, 2.6, 2.6)));
    }
  }
  /* ---------- hands: tugging a banana out of the pile, then carrying it ---------- */
  function dress(p, c) {
    c = c || me;
    if (cine || !H || c.state !== 'alive') return p;
    if (c.opening > 0 && Math.hypot(p.vel[0], p.vel[2]) < 5 && !p.climbing) {          /* both fists under the lid, heaving */
      const b = H.crates.find(q => q.who === 'c' && Math.hypot(q.pos[0] - p.pos[0], q.pos[2] - p.pos[2]) < 3), k = c.opening, yank = Math.pow(Math.max(0, Math.sin(k * 19)), 3), face = b ? Math.atan2(-(b.pos[0] - p.pos[0]), -(b.pos[2] - p.pos[2])) : p.face;
      return Object.assign({}, p, { face, poseFn: q => Object.assign(q, { y: HIP - 0.16 + yank * 0.22, lean: -0.75 + yank * 0.6, head: 0.55 - yank * 0.7, headY: 0, twist: Math.sin(k * 40) * 0.1, bend: -0.2 + yank * 0.4, roll: 0, l: [1.15, 1.15], k: [-1.7, -1.7], ls: [0.35, 0.35], w: [0, 0], an: [0.2, 0.2], a: [[1, 0.2], [1, 0.2]], e: [0.2, 0.2], long: [1, 1] }),
        hands: () => ({ hands: [-1, 1].map(s => [s * (0.3 + yank * 0.12), 0.1 + yank * 0.75, -0.78 + yank * 0.2]), pole: s => [s, -0.1, 0.4], smooth: true }) });
    }
    if (c.pry > 0) {
      const k = c.pry / RULES.pry, yank = Math.pow(Math.max(0, Math.sin(c.pry * 11)), 3), face = Math.atan2(-(H.pile[0] - p.pos[0]), -(H.pile[2] - p.pos[2]));
      return Object.assign({}, p, { face, prying: k, poseFn: q => Object.assign(q, { y: HIP - 0.2 + yank * 0.1, lean: -0.85 + yank * (0.35 + k * 0.25), head: 0.5 - yank * 0.5, headY: 0, twist: Math.sin(c.pry * 23) * 0.12, bend: -0.25 + yank * 0.4, roll: 0, l: [1.2, 1.2], k: [-1.8, -1.8], ls: [0.35, 0.35], w: [0, 0], an: [0.2, 0.2], a: [[1, 0.2], [1, 0.2]], e: [0.2, 0.2], long: [1, 1] }),
        hands: () => ({ hands: [-1, 1].map(s => [s * (0.14 + yank * 0.04), -0.12 + yank * (0.22 + k * 0.2), -0.92 + yank * (0.18 + k * 0.18)]), pole: s => [s, -0.1, 0.4], smooth: true }) });
    }
    if (c.carry && !p.climbing && !p.mantle && p.roll <= 0 && !p.sliding && !(p.hurt > 0)) return Object.assign({}, p, { hands: () => ({ hands: [null, [0.3, 0.2, -0.56]], pole: s => [s, -0.7, 0.2] }) });
    return p;
  }
  /* the banana sits in the fists (or on the hip when both hands are busy) */
  function bananaIn(parts, p, c) {
    const fists = parts.filter(([m]) => m === MONKEY.hand);
    if (c.pry > 0 && fists.length === 2) { const a = fists[0][1], b = fists[1][1], x = (a[12] + b[12]) / 2, y = (a[13] + b[13]) / 2, z = (a[14] + b[14]) / 2; draw_(mesh.banana, chain(trans(x, y - 0.08, z), ry(p.face), rz(Math.sin(clock * 23) * 0.18), scale(1.5, 1.5, 1.5))); }
    else if (c.carry) {
      if (p.hands && fists.length === 2) draw_(mesh.banana, chain(fists[1][1], trans(0, -0.14, -0.2), ry(0.5), rz(1.1), scale(1.35, 1.35, 1.35)));
      else { const hips = parts.find(([m]) => m === MONKEY.hips); if (hips) draw_(mesh.banana, chain(hips[1], trans(0.36, 0, 0.06), rz(1.4), scale(1.1, 1.1, 1.1))); }
    }
  }

  /* ---------- the ending: up on the peak ---------- */
  const PEAK = 90;
  function peakMesh() {
    return part(s => {
      const R = Arena.rng(H.seed + 5), ring = (y, r) => Array.from({ length: 13 }, (_, i) => { const a = i / 13 * 6.283, q = r * (0.85 + R() * 0.3); return [Math.cos(a) * q, y + (i % 2) * 0.8 - 0.4, Math.sin(a) * q]; });
      const rows = [[-46, 30], [-30, 20], [-17, 13], [-8, 8.5], [-2.5, 6], [0, 4.6]].map(([y, r]) => ring(y, r));
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < 13; i++) { const a = rows[j][i], b = rows[j][(i + 1) % 13], c = rows[j + 1][(i + 1) % 13], d = rows[j + 1][i], shade = 0.8 + R() * 0.45; s.quad(a, b, c, d, j > 2 ? [0.82 * shade, 0.86 * shade, 0.95 * shade] : [0.3 * shade, 0.25 * shade, 0.28 * shade], 0, [0, (a[1] + c[1]) / 2, 0]); }
      for (let i = 0; i < 13; i++) s.tri([0, 0, 0], rows[5][i], rows[5][(i + 1) % 13], [0.92, 0.95, 1], 0, [0, -5, 0]);
      for (let i = 0; i < 26; i++) { const a = R() * 6.283, q = 3 + R() * 3.4; s.blob([Math.cos(a) * q, -0.4 - R() * 1.6, Math.sin(a) * q], [0.5 + R(), 0.4 + R() * 0.7, 0.5 + R()], [0.42, 0.36, 0.4], 0, 6, 3, 0.25, R); }
    });
  }
  function makeMenuScene() {
    const actors = [], x = H.pile[0], y = H.pile[1], z = H.pile[2], stand = q => Object.assign(q, { headY: 0, twist: 0, roll: 0, bend: 0, spin: 0, w: [0, 0], an: [0, 0], ls: [0.2, 0.2], long: [1, 1], lean: 0, head: 0.25, y: HIP, l: [0.3, 0.3], k: [-0.45, -0.45], a: [[0.35, 0.2], [0.35, 0.2]], e: [0.15, 0.15] });
    const add = (dx, dz, face, pants, hands, pose, size) => actors.push({ shown: newShown(), pants, p: { pos: [x + dx, Arena.height(H.L, x + dx, z + dz), z + dz], vel: [0, 0, 0], face, stride: 0, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null, size, hands, unclipped: true, poseFn: q => Object.assign(stand(q), pose(clock)) } });
    const pants = H.chimps.map(c => c.pants), front = Math.PI, B = () => Music.beat(), hop = (t, h) => Math.abs(Math.sin(B() * Math.PI)) * h;
    add(0, -2.6, front, GPANT, () => (B() % 16 < 4 && !(sneezing() < 1.7) ? { hands: beatHands((B() * 2) % 4), pole: s => [s, -0.5, 0.05] } : null), t => (B() % 16 < 4 ? { y: HIP + 0.07, lean: 0.18, head: 0.5, twist: Math.sin(B() * Math.PI) * 0.12 } : { y: HIP + hop(t, 0.06), lean: -0.28 + hop(t, 0.06), head: 0.25 + hop(t, 0.22), twist: Math.sin(B() * Math.PI / 2) * 0.22, headY: Math.sin(B() * Math.PI / 4) * 0.4, a: [[0.5 + hop(t, 0.7), 0.35], [0.5 + hop(t, 0.7), 0.35]] }), RULES.size);
    const gorPose_ = actors[actors.length - 1].p.poseFn; actors[actors.length - 1].p.poseFn = q => sneezePose(gorPose_(q));
    add(-3.6, 3, front - 0.5, pants[1], () => ({ hands: [-1, 1].map(s => [s * (0.62 + 0.24 * Math.abs(Math.sin(B() * Math.PI))), 1.1, -0.1]), pole: s => [s, -0.55, 0.1], smooth: true }), t => ({ y: HIP + hop(t, 0.09), lean: 0.1, twist: Math.sin(B() * Math.PI / 2) * 0.35, head: 0.2 + hop(t, 0.2) }));
    add(3.4, 3.4, front + 0.5, pants[0], () => ({ hands: Math.floor(B()) % 2 ? [[-0.62, 0.05, -0.3], [1.05, 1.35, -0.25]] : [[-1.05, 1.35, -0.25], [0.62, 0.05, -0.3]], pole: s => [s, -0.4, 0.2], smooth: true }), t => ({ y: HIP + hop(t, 0.14), twist: Math.sin(B() * Math.PI) * 0.4 }));
    add(0.2, 4.6, front, pants[3], () => ({ hands: [[-0.42, 0.02, -0.34], [0.34, 0.95, -0.55]], pole: s => [s, -0.6, 0.15], smooth: true }), t => ({ y: HIP + hop(t, 0.07), lean: 0.05, headY: Math.sin(B() * Math.PI / 2) * 0.35, head: 0.2 + hop(t, 0.25) }));
    add(0, -2.6, front, pants[0], () => null, t => ({ lean: -0.2 + Math.sin(t * 1.9) * 0.04, head: 0.3, headY: Math.sin(t * 0.8) * 0.4, a: [[0.5, 0.3], [0.5, 0.3]] })); actors[actors.length - 1].model = true;
    return actors;
  }
  let menuFist = 0, menuChoo = true;
  function drawMenuScene(dt) {
    /* every so often he sneezes, and his little audience goes flat */
    if (Menu.page !== 'locker' && !document.hidden) { if (clock > nextSneeze) { nextSneeze = clock + 14 + Math.random() * 6; sneeze(); menuChoo = false; } if (!menuChoo && sneezing() > 0.85 && sneezing() < 3) { menuChoo = true; for (const a of menuSet) if (!a.p.size) { a.shown.flat = clock + 0.7; a.shown.dizzy = clock + 2.2; a.shown.pop = clock + 1.2; } ringPuff(H.pile, 9, 1.8); chunks([H.pile[0], H.pile[1] + 3, H.pile[2]], 'banana', 16, 10, 13); } }
    drawFx(dt); Ambient.draw(H.L, dt, []);
    /* a boom for each fist, on the frame it lands on the menu gorilla's chest */
    { const b = Music.beat(), fist = Math.floor(b * 2 + 0.4); if (fist !== menuFist) { menuFist = fist; if (b % 16 < 4 && Menu.page !== 'locker' && !document.hidden) boom(0.3); } }
    for (const a of menuSet) { shown = a.shown; eyes = 3; if (a.p.size) paintGor(); else paint(null, null, a.pants); const locker = Menu.page === 'locker', mineChimp = locker && Menu.who === 'chimp'; if (locker ? (mineChimp ? !a.model : !a.p.size) : a.model) continue; if (mineChimp) paintChimp(myChimp(), a.pants); const calm = locker && { face: Math.PI + Math.sin(clock * 0.6) * 0.55, hands: null, poseFn: q => Object.assign(q, { headY: 0, twist: 0, roll: 0, bend: 0, spin: 0, w: [0, 0], an: [0, 0], ls: [0.3, 0.3], long: [1, 1], y: HIP + Math.sin(clock * 2) * 0.012, lean: a.p.size ? -0.28 : -0.12, head: a.p.size ? 0.22 : 0.08, l: [0.4, 0.4], k: [-0.6, -0.6], a: [[0.32, 0.42], [0.32, 0.42]], e: [0.22, 0.22] }) };
      const p = Object.assign({}, a.p, { pos: a.p.pos.slice() }, calm), dance = mineChimp && Menu.tab === 6 ? myChimp()[6] | 0 : 0; if (dance) { delete p.poseFn; delete p.hands; if (!a.shown.emote || a.shown.emote.i !== dance - 1) a.shown.emote = { i: dance - 1, at: clock }; } else if (mineChimp) a.shown.emote = null;
      const parts = monkeyParts(p, clock, dt); if (mineChimp && myChimp()[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare; swell(a.shown, parts); for (const [m, model] of parts) draw_(m, model); if (a.p.size) { wear(parts); const hand = parts.filter(q => q[0] === MONKEY.hand)[1]; if (hand && Menu.page !== 'locker') draw_(chickenMesh(), chain(hand[1], scale(0.55, 0.55, 0.55))); } else { wearChimp(parts, mineChimp ? myChimp() : null); if (Menu.page !== 'locker') gags(a.shown, parts, 1); } }
    shown = mine; eyes = view; paint();
    /* pets sit by their owners in the menu: by the gorilla, or by the middle chimp */
    { const onChimp = Menu.page === 'locker' && Menu.who === 'chimp', owner = menuSet.find(a => (onChimp ? a.model : a.p.size)), look = onChimp ? myChimp() : myLook();
      if (owner && look[7]) drawPet('menu', look[7], owner.p.pos, 0, onChimp ? 1 : 2.3, dt, Math.PI); }          /* in front and to one side, facing you */
    if (Menu.page !== 'locker') { drawHeap(1); drawObstacles(dt, [H.pile[0], 0, H.pile[2]]); }
  }
  let paid = null, confetti = null; const tally = { golden: false };
  /* the last few seconds are always kept; the best thing that happened is saved for the end screen */
  let frames = [], clip = null, clipRank = 0, clipDue = 0, replay = null, tapeT = 0;
  const RANK = { score: 1, squash: 2, golden: 3, hat: 4, won: 5, lost: 5 };
  function tape(dt, events) {
    if ((tapeT -= dt) <= 0 && H.phase === 'play') { tapeT = 0.05; frames.push({ c: H.chimps.map(c => { const p = c.G.p; return [p.pos[0], p.pos[1], p.pos[2], p.face, p.vel[0], p.vel[2], p.stride, p.grounded ? 1 : 0, p.sliding ? 1 : 0, c.state === 'dead' ? 0 : 1, c.carry ? 1 : 0]; }), g: (q => [q.pos[0], q.pos[1], q.pos[2], q.face, q.vel[0], q.vel[2], q.stride, q.t, q.state, q.v])(H.gorilla) }); if (frames.length > 110) frames.shift(); }
    for (const e of events) { const r = RANK[e.k]; if (r && r >= clipRank) { clipRank = r; clipDue = e.k === 'won' || e.k === 'lost' ? 0.01 : 1.2; } }
    if (clipDue > 0 && (clipDue -= dt) <= 0) clip = frames.slice();
  }
  function startReplay() {
    if (!clip || clip.length < 20 || replay) return; replay = { frames: clip, i: 0, t: 0, saved: cine, gor: Object.assign({}, H.gorilla), chimps: H.chimps.map(c => ({ pos: c.G.p.pos.slice(), vel: c.G.p.vel.slice(), face: c.G.p.face, state: c.state, carry: c.carry })) };
    cine = null; el.screen.style.display = 'none'; document.body.classList.remove('cine'); document.body.classList.add('replaying');
  }
  function endReplay() {
    const r = replay; replay = null; cine = r.saved; Object.assign(H.gorilla, r.gor); H.chimps.forEach((c, i) => { const q = r.chimps[i]; Object.assign(c.G.p, { pos: q.pos, vel: q.vel, face: q.face }); c.state = q.state; c.carry = q.carry; });
    document.body.classList.add('cine'); document.body.classList.remove('replaying'); el.screen.style.display = 'flex';
  }
  function playReplay(dt) {
    replay.t += dt; const i = Math.floor(replay.t / 0.075); if (i >= replay.frames.length) { endReplay(); return; }          /* two thirds speed */
    const f = replay.frames[i], q = f.g; Object.assign(H.gorilla, { pos: [q[0], q[1], q[2]], face: q[3], vel: [q[4], 0, q[5]], stride: q[6], t: q[7], state: q[8], v: q[9], hit: true }); gor.prev = [q[0], q[1], q[2]];
    H.chimps.forEach((c, n) => { const a = f.c[n]; if (!a) return; Object.assign(c.G.p, { pos: [a[0], a[1], a[2]], face: a[3], vel: [a[4], 0, a[5]], stride: a[6], grounded: !!a[7], sliding: !!a[8], climbing: false, mantle: null, roll: 0, hurt: 0 }); c.state = a[9] ? 'alive' : 'dead'; c.carry = !!a[10]; });
    for (const o of others) o.prev = o.c.G.p.pos.slice();
  }
  /* one line under the result: what you earned */
  const rankLine = () => { const q = paid && paid.rank; if (!q) return ''; const s = Daily.standing(), r = Daily.RANKS[q.rank];
    return '<div class="ranked" style="--a:' + r.a + ';--b:' + r.b + '">' + Daily.badge(q.rank, 54) + '<span><b>' + tr(r.name) + (q.up ? ' ▲ ' + tr('RANK UP!') : q.down ? ' ▼' : '') + '</b><u><s style="width:' + Math.round(s.part * 100) + '%"></s></u><small>' + (q.delta > 0 ? '+' : '') + q.delta + ' · ' + q.points + '</small></span></div>'; };
  const questLines = () => (paid && paid.quests || []).map(q => '<p class="paid">✔ ' + q.parts.map(p => tr(p.text, p.n)).join(' + ') + ' +' + q.coins + '</p>').join('');
  const braveLine = () => (paid && paid.brave ? '<p class="paid">♪ ' + tr('Whistling bonus +{0}', paid.brave) + '</p>' : '');
  const earned = () => rankLine() + questLines() + braveLine() + (!paid || !paid.coins ? '' : '<p class="paid">+' + paid.coins + ' ' + tr('COINS') + (paid.streak > 1 ? ' · ' + tr('{0} WINS IN A ROW', paid.streak) : '') + paid.awards.map(a => '<br>★ ' + awardName(a) + ' +' + Rewards.PRIZE).join('') + (paid.skin ? '<br>★ ' + tr('NEW SEASON FUR IN THE LOCKER') : '') + '</p>');
  function podiumMesh(won) {
    return part(s => {
      const GOLD = [1, 0.78, 0.1], SILVER = [0.8, 0.83, 0.9], BRONZE = [0.82, 0.5, 0.22], step = (x, high, col, n, w) => { s.box([x, high / 2, 0], [w, high, 2.4], [0.36, 0.3, 0.42], 2); s.box([x, high - 0.09, 0], [w + 0.2, 0.2, 2.6], col, 0); for (let i = 0; i < n; i++) s.box([x + (i - (n - 1) / 2) * 0.34, high * 0.5, 1.23], [0.17, Math.min(0.8, high * 0.55), 0.06], col, 5); };
      if (won) { step(0, 2.5, GOLD, 1, 2.5); step(-2.6, 1.6, SILVER, 2, 2.5); step(2.6, 1, BRONZE, 3, 2.5); } else s.box([0, 1.25, -0.6], [4.4, 2.5, 3.2], [0.36, 0.3, 0.42], 2), s.box([0, 2.42, -0.6], [4.6, 0.2, 3.4], [0.85, 0.12, 0.1], 0);
    });
  }
  function startCinema(won) {
    cine = { won, t: 0, at: [H.pile[0], PEAK, H.pile[2]], mesh: peakMesh(), actors: [], card: false, sparks: 0, podium: podiumMesh(won) };
    const x = cine.at[0], z = cine.at[2], actor = (dx, dy, dz, face, pants, hands, pose, size) => { const a = { shown: newShown(), pants, p: { pos: [x + dx, PEAK + dy, z + dz], vel: [0, 0, 0], face, stride: 0, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null, size: size || undefined, unclipped: true, hands, poseFn: q => Object.assign(q, { headY: 0, twist: 0, roll: 0, bend: 0, spin: 0, w: [0, 0], an: [0, 0], ls: [0.2, 0.2], long: [1, 1], lean: 0, head: 0.25, y: HIP, l: [0.3, 0.3], k: [-0.45, -0.45], a: [[0.35, 0.2], [0.35, 0.2]], e: [0.15, 0.15] }, pose(clock)) } }; cine.actors.push(a); return a; };
    const face = Math.PI;          /* facing +z, where the camera starts */
    /* the best thief first: most bananas, then fewest times knocked out */
    const rank = H.chimps.filter(c => !c.gone).sort((a, b) => b.score - a.score || a.deaths - b.deaths || a.hits - b.hits), dress_ = (a, c) => { a.look = c.look; a.who = c; return a; };
    if (won) {          /* the podium: first in the middle with the crown, dancing */
      rank.slice(0, 4).forEach((c, n) => {
        const [dx, high] = [[0, 2.5], [-2.6, 1.6], [2.6, 1], [5, 0]][n];
        const a = dress_(actor(dx, high, n === 3 ? 0.6 : 0, face, c.pants, null, t => (n === 0 ? { y: HIP, head: 0.35 } : n === 3 ? { head: -0.3 + Math.sin(t * 2) * 0.05, lean: 0.25 } : { y: HIP + Math.abs(Math.sin(t * 5 + n)) * 0.12, a: [[2.6, 0.5], [0.4, 0.25]] })), c);
        if (n === 0) { a.crown = true; const own = c.look && c.look[6]; a.dance = own ? own - 1 : [0, 3, 5, 14][c.id % 4];          /* the computer ones stay on their feet, so the crown shows */ delete a.p.poseFn; }
      });
      cine.gor = actor(-6.4, -0.4, 1.2, face + 0.5, GPANT, null, () => ({ y: 0.34, lean: 0.12, head: -0.55, l: [1.55, 1.55], k: [-0.5, -0.5], a: [[0.5, 0.35], [0.5, 0.35]], ls: [0.35, 0.35] }), 2.3);          /* sulking */
    } else {          /* he takes the top step, and they are squashed flat round the bottom of it */
      const king = actor(0, 2.5, -0.6, face, GPANT, () => ({ hands: beatHands((clock * 4.2) % 4), pole: s => [s, -0.5, 0.05] }), t => ({ y: HIP + 0.08, lean: 0.2, head: 0.55, twist: Math.sin(t * 13) * 0.12, ls: [0.3, 0.3] }), RULES.size * 0.8);
      king.crown = true; cine.gor = null;
      rank.slice(0, 4).forEach((c, n) => { const [dx, dz] = [[-3.4, 2.6], [3.4, 2.5], [-1.2, 3.4], [1.3, 3.5]][n]; const a = dress_(actor(dx, 0, dz, face + (n - 1.5) * 0.7, c.pants, null, t => ({ y: 0.3, lean: 0.5, head: -0.55 + Math.sin(t * 2 + n) * 0.15, headY: Math.sin(t * 1.4 + n * 2) * 0.4, l: [1.5, 1.4], k: [-0.4, -0.6], a: [[-0.3, 0.7], [-0.3, 0.7]] })), c); a.flat = true; });
    }
    document.body.classList.add('cine'); el.screen.style.display = 'none'; if (document.pointerLockElement) document.exitPointerLock();
    if (won !== kong()) wins++; else losses++;
    if (H.mode !== 'practice' && H.mode !== 'tutorial') Menu.record(won !== kong());
    paid = Rewards.match({ won: won !== kong(), mode: H.mode, gorilla: kong(), bananas: kong() ? 0 : me.score | 0, hits: kong() ? 0 : me.hits, hard: H.level === 2, golden: !!tally.golden, seconds: H.modeT || 0, season: Season.id, day: Modes.today() });
    paid.brave = 0;
    if (H.mode === 'hide' && me.state === 'alive' && me.whistles) { paid.brave = Math.min(6, me.whistles) * 5; const d = Rewards.load(); d.coins += paid.brave; Rewards.save(); }          /* whistled and lived */
    paid.quests = Daily.check(Modes.today());
    paid.rank = randoms && Menu.ranked && online && !H.mode ? Daily.ranked(won !== kong() ? 1 : -1) : null;          /* against strangers it counts: up for a win, down for a loss */
    Menu.upload();
  }
  /* the camera: a slow circle, pushing in, looking up at them */
  function shot() {
    if (staging()) return stageShot();
    if (replay) { const g = H.gorilla.pos, a = replay.t * 0.45; return { eye: [g[0] + Math.sin(a) * 19, g[1] + 11, g[2] + Math.cos(a) * 19], at: [g[0], g[1] + 3, g[2]] }; }
    if (inMenu && Menu.page === 'locker' && Menu.who === 'chimp') { const x = H.pile[0], y = H.pile[1], z = H.pile[2]; return { eye: [x - 0.6, y + 2.2, z + 2.6], at: [x - 1.5, y + 1.2, z - 2.6] }; }
    if (inMenu && Menu.page === 'locker') { const x = H.pile[0], y = H.pile[1], z = H.pile[2]; return { eye: [x - 1.5, y + 4.6, z + 9.5], at: [x - 3.6, y + 3.4, z - 2.6] }; }
    if (inMenu) {          /* he stands to the right, leaving the left for the buttons */
      const a = Math.sin(clock * 0.12) * 0.35, y = H.pile[1], narrow = innerWidth / innerHeight < 1.5 ? 1.5 : 0;
      return { eye: [Math.sin(a) * (15 + narrow) - 2, y + 4.2, Math.cos(a) * (15 + narrow)], at: [-4.6, y + 3, -1] };
    }
    if (!cine && kong() && started) {
      const g = H.gorilla, d = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], head = [g.pos[0], g.pos[1] + 8.6, g.pos[2]], eye = [head[0] - d[0] * 17, head[1] - d[1] * 17, head[2] - d[2] * 17];
      let reach = 1; for (let k = 0.2; k <= 1; k += 0.05) if (inSolid(head[0] + (eye[0] - head[0]) * k, head[1] + (eye[1] - head[1]) * k, head[2] + (eye[2] - head[2]) * k, 0.4)) { reach = Math.max(0.2, k - 0.08); break; }          /* a wall behind him brings the camera in */
      for (let i = 0; i < 3; i++) eye[i] = head[i] + (eye[i] - head[i]) * reach;
      eye[1] = Math.max(eye[1], Arena.height(H.L, eye[0], eye[2]) + 1); return { eye, at: head };
    }
    if (!cine) return null;
    const t = cine.t, k = 1 - Math.pow(1 - Math.min(1, t / 2.6), 3), a = Math.sin(t * 0.28) * 0.55, r = lerp(cine.won ? 28 : 36, cine.won ? 12 : 17, k);
    return { eye: [cine.at[0] + Math.sin(a) * r, PEAK + lerp(9, cine.won ? 4.2 : 6.5, k), cine.at[2] + Math.cos(a) * r], at: [cine.at[0], PEAK + (cine.won ? 3 : 2.8), cine.at[2]] };
  }
  function drawCinema(dt) {
    cine.t += dt; rush = 0.55 + Math.sin(cine.t * 3) * 0.15;
    draw_(cine.mesh, trans(cine.at[0], PEAK, cine.at[2]));
    draw_(cine.podium, trans(cine.at[0], PEAK, cine.at[2]));
    confetti = confetti || [[1, 0.2, 0.3], [1, 0.85, 0.1], [0.2, 0.8, 1], [0.4, 1, 0.35], [0.85, 0.4, 1]].map(col => part(s => s.box([0, 0, 0], [0.24, 0.04, 0.16], col, 5)));
    for (let i = 0; i < 130; i++) { const fall = (cine.t * (0.1 + (i % 7) * 0.012) + i * 0.6180339) % 1; draw_(confetti[i % 5], chain(trans(cine.at[0] + Math.sin(i * 12.9) * 8 + Math.sin(clock * 2 + i) * 0.4, PEAK + 12 - fall * 13, cine.at[2] + Math.cos(i * 7.7) * 5), ry(clock * 3 + i), rx(clock * 5 + i * 2))); }
    for (let i = 0; i < 34; i++) { const fall = (cine.t * (0.16 + (i % 5) * 0.02) + i * 0.381966) % 1; draw_(mesh.banana, chain(trans(cine.at[0] + Math.sin(i * 7.7) * 10, PEAK + 15 - fall * 16, cine.at[2] + Math.cos(i * 5.3) * 7 - 1), ry(i + cine.t * 2), rz(i * 2 + cine.t * (2 + i % 3)), scale(0.8, 0.8, 0.8))); }
    for (const a of cine.actors) {
      shown = a.shown; eyes = 3; if (a.p.size) paintGor(); else if (a.look) paintChimp(a.look, a.pants); else paint(null, null, a.pants);
      const p = Object.assign({}, a.p, { pos: a.p.pos.slice() }); if (a.dance !== undefined) { delete p.poseFn; delete p.hands; a.shown.emote = a.shown.emote || { i: a.dance, at: clock }; if (clock - a.shown.emote.at > 3.5) a.shown.emote = { i: a.dance, at: clock }; } const parts = monkeyParts(p, clock, dt);
      if (a.look && a.look[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare;
      const squashed = a.flat ? chain(trans(p.pos[0], p.pos[1], p.pos[2]), scale(1.35, 0.42, 1.35), trans(-p.pos[0], -p.pos[1], -p.pos[2])) : null;
      for (const [m, model] of parts) draw_(m, squashed ? chain(squashed, model) : model);
      if (a.p.size) wear(parts); else if (!a.flat) wearChimp(parts, a.look);
      if (a.crown) { const head = parts.find(q => q[0] === MONKEY.angry || q[0] === MONKEY.head || q[0] === MONKEY.bare); if (head) draw_(mesh.kingCrown, chain(head[1], trans(0, 0.78 + Math.sin(clock * 3) * 0.04, 0), ry(clock * 1.2))); }
      if (!a.flat && a.look && a.look[7]) drawPet('cine' + a.who.id, a.look[7], [p.pos[0] + 0.9, p.pos[1], p.pos[2] + 0.7], 0, 0.8, dt, Math.PI);
    }
    shown = mine; eyes = view; paint();
    const x = cine.at[0], z = cine.at[2];
    if (cine.won) { draw_(mesh.banana, chain(trans(x, PEAK + 7.9 + Math.sin(clock * 3) * 0.1, z + 0.2), ry(clock * 2.5), scale(3, 3, 3))); for (let i = 0; i < 26; i++) { const q = (clock * 0.45 + i * 0.137) % 1; draw_(mesh.banana, chain(trans(x + Math.sin(i * 7.3) * 7, PEAK + 11 - q * 13, z + Math.cos(i * 5.1) * 5 - 1), ry(i + clock * 3), rz(clock * 4 + i))); } }
    /* aura: columns of light, rings climbing, sparks */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const alpha = v => gl.uniform1f(worldProg.u('uAlpha'), v), glow = cine.won ? mesh.beam : mesh.redBeam, hoop = cine.won ? mesh.ring : mesh.redRing;
    alpha(0.07 + Math.sin(clock * 8) * 0.02); draw_(glow, chain(trans(x, PEAK - 1, z - (cine.won ? 0 : 1.2)), ry(clock), scale(cine.won ? 1.9 : 4.6, 34, cine.won ? 1.9 : 4.6)));
    alpha(0.04); draw_(glow, chain(trans(x, PEAK - 1, z - (cine.won ? 0 : 1.2)), ry(-clock * 1.4), scale(cine.won ? 3.4 : 7, 24, cine.won ? 3.4 : 7)));
    for (let i = 0; i < 6; i++) { const q = (clock * 0.7 + i / 6) % 1, r = (cine.won ? 2.4 : 5.5) * (1.3 - q * 0.6); alpha(0.22 * (1 - q)); draw_(hoop, chain(trans(x, PEAK + q * (cine.won ? 8 : 11), z - (cine.won ? 0 : 1.2)), ry(q * 4), scale(r, 2.5, r))); }
    alpha(1); gl.disable(gl.BLEND); gl.depthMask(true);
    for (cine.sparks += dt * 40; cine.sparks >= 1; cine.sparks--) { const a = Math.random() * 6.283, r = 1 + Math.random() * 4; burst([x + Math.cos(a) * r, PEAK + 0.2, z + Math.sin(a) * r], 1, 'spark', 0.5, 14, 1.1); }
    if (!cine.card && cine.t > 1.7) { cine.card = true; results(); if (!cine.won) boom(0.4); }
  }
  /* next round: back to the draw */
  function again() {
    if (voting || rolling) return;
    round++; el.screen.style.display = 'none'; if (mode) beginMode(mode); else if (built) beginBuild(built); else startRound(); }

  /* ---------- drawing ---------- */
  const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  function project(x, y, z) {
    const m = VP, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * innerWidth, y: (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * innerHeight, front: w > 0.1, w };
  }
  const ghosts = [], lids = [], blasts = [], prints = [], extras = [];
  let camEye = [0, 0, 0];
  function blocked(pos, up, gorillaToo) {
    const q = [pos[0], pos[1] + up, pos[2]], d = [q[0] - camEye[0], q[1] - camEye[1], q[2] - camEye[2]], len = Math.hypot(...d), g = H.gorilla.pos;
    for (let t = 0.6; t < len - 0.8; t += 0.7) {
      const x = camEye[0] + d[0] * t / len, y = camEye[1] + d[1] * t / len, z = camEye[2] + d[2] * t / len;
      if (inSolid(x, y, z, 0) || (gorillaToo && y > g[1] && y < g[1] + 7 && Math.hypot(x - g[0], z - g[2]) < 2.3)) return true;
    }
    return false;
  }
  /* a chimp at full sprint leaves a short bright streak behind, and kicks up dust */
  function sprintTrails(dt, alpha) {
    if (cine) return; streak = streak || part(s => s.box([0, 0, 0], [1, 1, 1], [1, 0.97, 0.78], 4));
    const now = performance.now() / 1000, LAST = 0.34;
    for (const c of H.chimps) {
      let q = trails.get(c.id); if (!q) trails.set(c.id, q = { pts: [], dust: 0 });
      const p = c === me ? G.p : c.G.p, unseen_ = c.state !== 'alive' || c.gone || c.hidden || Modes.disguised(c) || (kong() && (c.veil || Heist.has(c, 'ghost')));
      const fast = !unseen_ && p.grounded && !p.sliding && !p.climbing && Math.hypot(p.vel[0], p.vel[2]) > 13;
      if (fast && p.pos[1] - Arena.height(H.L, p.pos[0], p.pos[2]) < 0.3) {          /* and his feet tear a narrow groove in the dirt */
        const w = q.was, far = w ? Math.hypot(p.pos[0] - w[0], p.pos[2] - w[1]) : 9;
        if (far > 3) q.was = [p.pos[0], p.pos[2]]; else if (far > 0.8) { window.track(w[0], w[1], p.pos[0], p.pos[2]); q.was = [p.pos[0], p.pos[2]]; }
      } else q.was = null;          /* a jump breaks the line */
      if (fast) { const l = q.pts[q.pts.length - 1]; if (!l || Math.hypot(p.pos[0] - l.p[0], p.pos[2] - l.p[2]) > 0.45) q.pts.push({ p: p.pos.slice(), t: now }); if ((q.dust -= dt) <= 0) { q.dust = 0.09; burst([p.pos[0] - p.vel[0] * 0.05, p.pos[1] + 0.1, p.pos[2] - p.vel[2] * 0.05], 1, 'dust', 1.2, 1.2, 0.4); } }
      while (q.pts.length && now - q.pts[0].t > LAST) q.pts.shift();
      if (unseen_) q.pts.length = 0;
      for (let i = 1; i < q.pts.length; i++) {
        const a = q.pts[i - 1].p, b = q.pts[i].p, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat_ = Math.hypot(dx, dz), age = (now - q.pts[i].t) / LAST; if (flat_ < 0.01 || flat_ > 3) continue;
        const k = Math.max(0, 1 - age), side = [-dz / flat_, dx / flat_];
        alpha(0.45 * k);
        for (const [off, high, wide] of [[0.34, 0.18, 0.16], [-0.34, 0.18, 0.16], [0, 0.95, 0.09]]) draw_(streak, chain(trans((a[0] + b[0]) / 2 + side[0] * off, (a[1] + b[1]) / 2 + high, (a[2] + b[2]) / 2 + side[1] * off), ry(Math.atan2(dx, dz)), rx(-Math.atan2(dy, flat_)), scale(wide * k, 0.05, Math.hypot(flat_, dy))));
      }
    }
    alpha(1);
  }
  /* ---------- the draw: the gorilla himself stands on the summit, a black shape until the light stops ---------- */
  const staging = () => !!stage && !!el.roll && el.roll.style.display === 'flex';
  function stageShot() {
    const x = H.pile[0], y = H.pile[1], z = H.pile[2] - 2.6, narrow = innerWidth / innerHeight < 1.5 ? 3 : 0;
    const age = (performance.now() - stage.from) / 1000, won = stage.won ? Math.min(1, (performance.now() - stage.won) / 450) : 0, k = Math.min(1, age / 4.8);
    const a = stage.won ? Math.sin((performance.now() - stage.won) / 1400) * 0.14 : 0.85 - k * 0.85, punch = 1 - Math.pow(1 - won, 3), d = lerp(21 - k * 4, 15.6, punch) + narrow, jolt = stage.won && won < 1 ? (1 - won) * 0.5 : 0;
    return { eye: [x + Math.sin(a) * d + (Math.random() - 0.5) * jolt, y + lerp(8, 3.6, punch) + (Math.random() - 0.5) * jolt, z + Math.cos(a) * d], at: [x, y + lerp(1.8, 3.2, punch), z] };          /* looked at low down, so he stands clear above the cards */
  }
  function drawStage(dt) {
    const x = H.pile[0], y = H.pile[1], z = H.pile[2] - 2.6, won = !!stage.won, t = won ? (performance.now() - stage.won) / 1000 : 0;
    const stand = q => Object.assign(q, { headY: 0, twist: 0, roll: 0, bend: 0, spin: 0, w: [0, 0], an: [0, 0], ls: [0.35, 0.35], long: [1, 1], lean: -0.3, head: 0.3, y: HIP, l: [0.35, 0.35], k: [-0.55, -0.55], a: [[0.45, 0.35], [0.45, 0.35]], e: [0.2, 0.2] });
    const beating = won && t % 3.2 < 2.2;
    const p = { pos: [x, Arena.height(H.L, x, z), z], vel: [0, 0, 0], face: Math.PI, stride: 0, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null, size: RULES.size, unclipped: true,
      hands: beating ? () => ({ hands: beatHands((clock * 3.8) % 4), pole: s => [s, -0.5, 0.05] }) : null,
      poseFn: q => Object.assign(stand(q), beating ? { y: HIP + 0.07, lean: 0.16, head: 0.55, twist: Math.sin(clock * 11) * 0.1 } : { lean: -0.3 + Math.sin(clock * 1.8) * 0.05, headY: Math.sin(clock * 0.9) * (won ? 0.3 : 0.6) }) };
    shown = stage.shown; eyes = 3;
    const l = stage.look; if (won) paint(FURS[l[0]][0], FURS[l[0]][1], PANTSES[l[1]]); else paint([0.012, 0.012, 0.018], [0.02, 0.02, 0.028], [0.012, 0.012, 0.018]);
    const bulk = monkeyParts(p, clock, dt); for (const [m, model] of bulk) draw_(m, model); if (won) wear(bulk, l);
    shown = mine; eyes = view; paint();
    drawHeap(1);          /* the same solid pile as everywhere else: the old loose layers hung in the air */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const alpha = v => gl.uniform1f(worldProg.u('uAlpha'), v);
    if (won) { alpha(0.12 + Math.sin(clock * 9) * 0.03); draw_(mesh.redBeam, chain(trans(x, y - 1, z - 1.5), ry(clock), scale(4.4, 34, 4.4)));
      for (let i = 0; i < 4; i++) { const q = (clock * 0.7 + i / 4) % 1, r = 6.5 * (1.25 - q * 0.6); alpha(0.8 * (1 - q)); draw_(mesh.redRing, chain(trans(x, y + q * 9, z), ry(q * 4), scale(r, 2.5, r))); }
      if (t < 0.7) { alpha(1 - t / 0.7); draw_(mesh.redRing, chain(trans(x, y + 0.4, z), scale(4 + t * 34, 6, 4 + t * 34))); }
    } else for (const side of [-1, 1]) { alpha(0.1); draw_(mesh.beam, chain(trans(x + side * (6 + Math.sin(clock * 2 + side) * 1.5), y - 1, z - 3), rz(side * 0.22 + Math.sin(clock * 1.6) * 0.12), scale(1.1, 30, 1.1))); }
    alpha(1); gl.disable(gl.BLEND); gl.depthMask(true);
    for (stage.sparks += dt * (won ? 36 : 10); stage.sparks >= 1; stage.sparks--) { const a = Math.random() * 6.283, r = 3 + Math.random() * 4; burst([x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r], 1, won ? 'spark' : 'dust', 0.5, won ? 13 : 3, 1); }
  }
  function draw(dt, eye, vp, body) {
    camEye = eye.slice();
    VP = vp;
    const k = clamp(acc / M.tick, 0, 1), g = H.gorilla, T0 = clock;
    if (cine) { drawCinema(dt); return; }
    if (staging()) { drawStage(dt); return; }
    if (inMenu) { drawMenuScene(dt); return; }
    if (!cine && Modes.hiding(H)) {
      (H.masks || []).forEach((q, i) => drawProp(q.kind, q.pos, i * 1.7));
      if (me && me.id >= 0 && me.state === 'alive' && Modes.disguised(me)) drawProp(me.disguise, G.p.pos, me.id * 1.7);
    }
    /* everybody's pets (not while someone is hiding from the gorilla) */
    if (!cine && !Settings.get('lite')) {
      for (const c of H.chimps) { if (c.state !== 'alive' || !c.look || !c.look[7] || c.hidden || Modes.disguised(c) || c.veil || (kong() && Heist.has(c, 'ghost'))) continue; const p = c === me ? G.p : c.G.p; drawPet('c' + c.id, c.look[7], p.pos, p.face, 1, dt); }
      if (gorLook && gorLook[7] && H.gorilla.state !== 'flung') drawPet('gor', gorLook[7], H.gorilla.pos, H.gorilla.face, 2.3, dt);
    }
    /* who is running for their life */
    for (const c of H.chimps) { const p = c === me ? G.p : c.G.p; p.scared = !c.carry && c.state === 'alive' && (g.state === 'chase' || g.state === 'charge') && !Modes.hiding(H) && Math.hypot(p.pos[0] - g.pos[0], p.pos[2] - g.pos[2]) < 14; }
    for (const o of others) {
      if (Modes.hiding(H) && Modes.disguised(o.c)) { if (!cine && o.c.state === 'alive') drawProp(o.c.disguise, o.c.G.p.pos, o.c.id * 1.7); continue; }
      const c = o.c; if (c.gone || c.state === 'dead' || (kong() && (c.hidden || Heist.has(c, 'ghost') || c.veil))) { o.shown.q = null; continue; }          /* the gorilla cannot see an invisible chimp at all */
      const p = dress(Object.assign({}, c.G.p, { pos: lerp3(o.prev, c.G.p.pos, k), held: c.state === 'held' }), c);
      shown = o.shown; eyes = 3; paintChimp(c.look, c.pants);
      if (Heist.has(c, 'ghost')) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.3); }
      const parts = monkeyParts(p, T0, dt); if (c.look && c.look[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare; swell(o.shown, parts); toot(o.shown, p, c.id, 0.3); for (const [m, model] of parts) draw_(m, model); wearChimp(parts, c.look); gags(o.shown, parts, 1); if (c.hat) crown(parts); if (Heist.has(c, 'ghost')) { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(worldProg.u('uAlpha'), 1); }
      bananaIn(parts, p, c);
    }
    Object.assign(gor.p, { pos: lerp3(gor.prev, g.pos, k), vel: g.vel, face: g.face, stride: g.stride });
    shown = gor.shown; eyes = 3; paintGor();
    const bulk = monkeyParts(gor.p, T0, dt), inside = Math.hypot(eye[0] - gor.p.pos[0], eye[2] - gor.p.pos[2]) < 3.4 && eye[1] - gor.p.pos[1] < 8;          /* camera in his belly: see through him */
    if (inside) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.22); }
    swell(gor.shown, bulk); for (const [m, model] of bulk) draw_(m, model);
    /* his weapon of choice: an enormous rubber chicken */
    if (!inside && ['swat', 'slam', 'spin', 'guard', 'chase', 'roar'].includes(g.state)) { const hands = bulk.filter(q => q[0] === MONKEY.hand), hand = hands[g.v === 1 ? 0 : 1]; if (hand) { const big = g.state === 'swat' || g.state === 'slam' || g.state === 'spin' ? 1 : 0.6; draw_(chickenMesh(), chain(hand[1], trans(0, -0.05, -0.05), scale(big, big, big))); } }
    if (!inside) { wear(bulk); if (g.state === 'slip') gor.shown.dizzy = clock + 0.1; gags(gor.shown, bulk, 2.3); }
    if (gor.shown.air && g.state !== 'flung') gor.shown.flat = clock + 0.35; gor.shown.air = g.state === 'flung' && g.t < Heist.RING.air;
    if (inside) { gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(worldProg.u('uAlpha'), 1); }
    for (let i = 1; i < H.gorillas.length; i++) {
      const q = H.gorillas[i]; let x = extras[i]; if (!x || x.of !== q) x = extras[i] = { of: q, p: Object.assign({}, gor.p, { pos: q.pos.slice() }), shown: newShown() };
      H.gorilla = q; Object.assign(x.p, { pos: q.pos.slice(), vel: q.vel, face: q.face, stride: q.stride }); shown = x.shown; eyes = 3; paintGor();
      const parts = monkeyParts(x.p, T0, dt); for (const [m, model] of parts) draw_(m, model); wear(parts); H.gorilla = H.gorillas[0];
    }
    shown = mine; eyes = view; paint();
    if (me.state === 'alive' && !kong()) { swell(mine, body); toot(mine, G.p, me.id, lobby ? 1 : 0.35); }
    if (me.state === 'alive') { bananaIn(body, dress(G.p), me); if (view !== 1 && !kong()) gags(mine, body, 1); }
    drawPancakes(dt); if (!lobby && !cine && H.phase === 'play') gorillaShow(dt); drawFx(dt); drawMarks(dt); if (!cine) Ambient.weather(H.L, dt, camEye); if (!cine) Ambient.draw(H.L, dt, [H.gorilla.pos, ...H.chimps.filter(c => c.state === 'alive').map(c => (c === me ? G.p.pos : c.G.p.pos)), ...(lobby ? [...lobby.friends.values()].map(f => f.p.pos) : [])]); if (lobby) drawFriends(dt); shown = mine; eyes = view; paint();
    /* the pile, loose ones and the hideout */
    const left = Math.max(3, H.goal + 6 - H.score);
    if (!Modes.hiding(H)) drawHeap(left / (H.goal + 6));
    drawObstacles(dt, eye);
    for (const b of H.loose) { const big = b.gold ? 2.2 : 1.4; draw_(mesh.banana, chain(trans(b.pos[0], b.pos[1] + 0.25 + Math.sin(T0 * 5) * 0.1, b.pos[2]), ry(T0 * 4), scale(big, big, big))); if (b.gold && Math.random() < dt * 14) burst(b.pos, 2, 'spark', 2, 4, 0.5); }
    for (const c of H.chimps) if (c.gold && c.state === 'alive' && Math.random() < dt * 24) burst([c.G.p.pos[0], c.G.p.pos[1] + 1, c.G.p.pos[2]], 2, 'spark', 2, 4, 0.5);
    for (const h of H.hides) draw_(mesh[h.kind], seat(h.x, h.y - 0.15, h.z, 0, 1));
    for (const b of H.balls) draw_(mesh.prize, chain(trans(b.pos[0], b.pos[1], b.pos[2]), ry(T0 * 9)));
    for (const e of H.eggs) if (!e.got) draw_(mesh.prize, chain(trans(e.x, e.y + Math.abs(Math.sin(T0 * 3 + e.x)) * 0.12, e.z), ry(T0)));
    for (const q of H.L.pads) draw_(mesh.pad, chain(trans(q.x, q.y, q.z), scale(1, 1 + Math.max(0, Math.sin(T0 * 5)) * 0.25, 1)));
    for (const z of H.L.zips) { draw_(mesh.post, trans(z.a[0], z.a[1] - 2.2, z.a[2])); draw_(mesh.post, trans(z.b[0], z.b[1] - 2.2, z.b[2])); const d = [z.b[0] - z.a[0], z.b[1] - z.a[1], z.b[2] - z.a[2]], flat_ = Math.hypot(d[0], d[2]); draw_(mesh.rope, chain(trans(z.a[0], z.a[1] + 0.3, z.a[2]), ry(Math.atan2(d[0], d[2])), rx(-Math.atan2(d[1], flat_)), scale(1, 1, Math.hypot(flat_, d[1])))); }
    for (const q of H.L.vines) draw_(mesh.vine, chain(trans(q.x, q.y, q.z), rz(Math.sin(T0 * 1.6 + q.x) * 0.1)));
    for (const br of H.bridges) for (const p of br.planks) if (!(p.gone > 0)) draw_(mesh.plank, chain(trans(p.x + (p.t > 0 ? Math.sin(T0 * 60) * 0.06 : 0), p.y - (p.t > 0 ? p.t * 0.12 : 0), p.z), ry(br.planks[0].x === br.planks[1].x ? 1.5708 : 0)));
    { const e = H.event; if (e && e.t > 0) for (const d of e.drops) { if (d.done) continue;
        if (e.kind === 'rain' && d.at < 1.6) draw_(mesh.boulder, chain(trans(d.x, Arena.height(H.L, d.x, d.z) + Math.max(0, d.at) * 30, d.z), ry(T0 * 6), rz(T0 * 4), scale(0.9, 0.9, 0.9)));
        if (e.kind === 'roll' && d.at <= 0 && e.dir) { const kind = H.L.theme === 'city' ? 'car' : H.L.theme === 'snow' ? 'snowball' : 'tumble', x = d.x, z = d.z, y = Arena.height(H.L, x, z); draw_(mesh[kind], kind === 'car' ? chain(trans(x, y, z), ry(Math.atan2(-e.dir[0], -e.dir[1]))) : chain(trans(x, y + 1.3, z), ry(Math.atan2(-e.dir[0], -e.dir[1])), rx(-d.run * 0.7))); } } }
    for (const o of H.props) if (o.away <= 0) draw_(mesh[o.kind], seat(o.x, o.y - 0.15, o.z, 0, 1.2));
    if (g.prop !== null && H.props[g.prop]) draw_(mesh[H.props[g.prop].kind], chain(trans(g.pos[0], g.pos[1] + 8.2 + Math.sin(T0 * 7) * 0.1, g.pos[2]), ry(g.face), scale(1.15, 1.15, 1.15)));
    if (g.rageT > 0 && Math.random() < dt * 40) burst([g.pos[0] + (Math.random() - 0.5) * 4, g.pos[1] + 1 + Math.random() * 5, g.pos[2] + (Math.random() - 0.5) * 4], 1, 'spark', 1, 6, 0.5);
    /* as the gorilla you can see which way they ran */
    if (kong()) {
      for (const c of H.chimps) { const p = c.G.p; if (c.state === 'alive' && p.grounded && c.type !== 3 && !c.hidden && Math.hypot(p.vel[0], p.vel[2]) > 4 && T0 - (c.printAt || 0) > 0.28) { c.printAt = T0; prints.push({ pos: p.pos.slice(), t: T0 }); if (prints.length > 120) prints.shift(); } }
      for (const q of prints) if (T0 - q.t < 6) draw_(mesh.print, chain(trans(q.pos[0], q.pos[1] + 0.12, q.pos[2]), scale(1 - (T0 - q.t) / 8, 1, 1 - (T0 - q.t) / 8)));
    }
    for (const [id, a] of active) {          /* somebody's tool is working: a ring, spinning blocks, and a bubble or a trail */
      if (performance.now() > a.until) continue;
      const c = id < 0 ? null : H.chimps[id], p = id < 0 ? H.gorilla.pos : c && me && id === me.id ? G.p.pos : c && c.G.p.pos; if (!p || (c && c.state !== 'alive') || (c && c !== me && kong() && Heist.has(c, 'ghost'))) continue;
      const size = id < 0 ? 3.2 : 1, pulse = 1 + Math.sin(T0 * 9) * 0.14;
      draw_(mesh['aura_' + a.kind], chain(seat(p[0], p[1] + 0.06, p[2], T0 * 1.6, size), scale(size * pulse * 0.72, size * 0.6, size * pulse * 0.72)));
      
      if (a.kind === 'guard') { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.2); draw_(mesh.bubble, chain(trans(p[0], p[1] + 0.95 * size, p[2]), ry(T0), scale(size * pulse, size * pulse, size * pulse))); gl.uniform1f(worldProg.u('uAlpha'), 1); gl.disable(gl.BLEND); gl.depthMask(true); }
      if (a.kind === 'move' && Math.random() < dt * 8) burst([p[0] + (Math.random() - 0.5) * size * 1.6, p[1] + Math.random() * 2 * size, p[2] + (Math.random() - 0.5) * size * 1.6], 1, 'spark', 1, a.kind === 'move' ? 1 : 5, 0.5);
    }
    for (let i = lumps.length - 1; i >= 0; i--) {          /* they tumble, bounce, and crumble away */
      const q = lumps[i]; q.t += dt; if (q.t > 2.6) { lumps.splice(i, 1); continue; }
      const floor = Arena.height(H.L, q.p[0], q.p[2]) + q.s * 0.4;
      q.v[1] -= 28 * dt; for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt;
      if (q.p[1] < floor) { q.p[1] = floor; q.v = [q.v[0] * 0.55, Math.abs(q.v[1]) * 0.3, q.v[2] * 0.55]; }
      const rest = q.p[1] - floor < 0.05 && Math.abs(q.v[1]) < 2, size = q.s * Math.min(1, (2.6 - q.t) * 2);
      lump = lump || part(s => s.box([0, 0, 0], [1, 1, 1], [0.62, 0.55, 0.47], 2));
      draw_(lump, chain(trans(q.p[0], q.p[1], q.p[2]), ry(q.spin), rx(rest ? 0 : q.t * 9 + q.spin), scale(size, size, size)));
    }
    for (let i = rolling2.length - 1; i >= 0; i--) { const b = rolling2[i]; if (!Heist.rollStep(H.L, b, dt)) { rolling2.splice(i, 1); continue; } if (b.y - Arena.height(H.L, b.x, b.z) < 2 && (b.gx === undefined || Math.hypot(b.x - b.gx, b.z - b.gz) > 1.6)) { b.gx = b.x; b.gz = b.z; Heist.dent(H, b.x, b.z, 2.6, 0.2); window.scar(b.x, b.z, 1.5, 'groove'); } draw_(mesh.rock, chain(trans(b.x, b.y - 0.2, b.z), ry(Math.atan2(b.vx, b.vz)), rx(b.t * 11), trans(0, -0.9, 0), scale(1.25, 1.25, 1.25))); if (Math.random() < dt * 25) burst([b.x, b.y - 1, b.z], 2, 'dust', 4, 2, 0.5); }
    if (mudAt > 0) { mudAt += 11 * dt; while (carved < Math.min(88, mudAt)) { for (const q of lanes) { const a = q.a + Math.sin(carved * 0.11 + q.w) * 0.16, x = Math.cos(a) * carved, z = Math.sin(a) * carved; if (Math.abs(x) > 96 || Math.abs(z) > 96) continue; Heist.dent(H, x, z, 3.6, 0.5); window.scar(x, z, 2.6, 'mud'); } const s = carved * 2.4 + slides; window.scar(Math.cos(s) * carved, Math.sin(s) * carved, 1.8, 'mud'); carved += 2.2; } for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283 + Math.sin(i * 7) * 0.04, q = mudAt + Math.sin(i * 3.7 + T0 * 9) * 0.7, x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(x) > 98 || Math.abs(z) > 98) continue; draw_(mesh.mud, chain(trans(x, Arena.height(H.L, x, z) - 0.1, z), ry(-a + i), scale(1, 0.8 + Math.sin(T0 * 12 + i) * 0.25, 1))); } if (mudAt > 88) mudAt = 0; }
    draw_(mesh.flag, chain(trans(H.home[0], H.home[1], H.home[2])));
    if (!cine && !replay && H.phase === 'play') H.gorillas.forEach((q, i) => {          /* the gorilla's weight presses footprints into the dirt */
      const p = i ? q.pos : gor.p.pos, was = steps.get(i);
      if (Settings.get('lite') || q.state === 'flung' || p[1] - Arena.height(H.L, p[0], p[2]) > 0.4) return;
      if (!was) { steps.set(i, { x: p[0], z: p[2], side: 1 }); return; }
      const far = Math.hypot(p[0] - was.x, p[2] - was.z); if (far < 2.6) return;
      if (far < 8) { const side = [-(p[2] - was.z) / far, (p[0] - was.x) / far]; window.scar(p[0] + side[0] * was.side * 1.25, p[2] + side[1] * was.side * 1.25, 0.8, 'foot', Math.atan2(-(p[0] - was.x), -(p[2] - was.z))); if (near(p) > 0.6) burst(p, 3, 'dust', 2, 1.5, 0.4); }
      was.x = p[0]; was.z = p[2]; was.side = -was.side;
    });
    /* supply drops: crates on parachutes, peels and traps, decoys that look like the real thing */
    for (const b of H.crates) { if (b.age >= Heist.DROP.fall && !thudded.has(b.id)) { thudded.add(b.id); if (b.age < Heist.DROP.fall + 0.6) { ringPuff(b.pos, 3, 0.9); chunks([b.pos[0], b.pos[1] + 0.3, b.pos[2]], 'dirt', 8, 6, 8); shake = Math.max(shake, 0.5 * near(b.pos)); Music.fx('boing', 0.25 * near(b.pos)); } } const k = clamp(b.age / Heist.DROP.fall, 0, 1), y = b.pos[1] + (1 - k) * (1 - k) * 22 - (k >= 1 ? 0.1 : 0), open = b.open ? Math.min(1, b.open / (b.who === 'g' ? Heist.DROP.smash : Heist.DROP.pry)) : 0, at = chain(k >= 1 ? seat(b.pos[0] + (open ? Math.sin(T0 * 55) * 0.09 * open : 0), y + open * Math.abs(Math.sin(T0 * 23)) * 0.22, b.pos[2], b.id, 0.8) : chain(trans(b.pos[0], y, b.pos[2]), ry(b.id)), rz(open ? Math.sin(T0 * 31) * 0.13 * open : 0)); draw_(b.who === 'g' ? mesh.crateG : b.gold ? mesh.crateL : mesh.crateC, at); if (b.gold && Math.random() < dt * 3) burst([b.pos[0], b.pos[1] + 1.8, b.pos[2]], 1, 'spark', 1, 2, 0.6); if (k < 1) draw_(mesh.chute, at); }
    for (const t of H.things) {
      const grow = Math.min(1, t.age * 3.5), [x, y, z] = t.pos;
      if (t.k === 'wall' || t.k === 'tower' || t.k === 'rampart') draw_(t.k === 'rampart' ? mesh.stone : mesh.slab, chain(trans(x, y - 1, z), scale(t.w, t.h * grow + 1, t.d)));
      else if (mesh.THINGS[t.k] && t.k !== 'dome' && t.k !== 'smoke') { const flat = ['turret', 'eye', 'magnet'].includes(t.k) ? 1 : t.k === 'bomb' ? t.r * 0.4 * (1 + Math.sin(t.age * 22) * 0.07) : t.k === 'cage' ? t.r : t.r; const tall = ['turret', 'eye', 'magnet'].includes(t.k) ? 1 : t.k === 'bomb' || t.k === 'cage' ? flat : 1.6; draw_(mesh.THINGS[t.k], chain(['turret', 'eye', 'magnet'].includes(t.k) ? trans(x, y - 0.25, z) : seat(x, y, z, 0, flat), ry(t.k === 'turret' ? Math.atan2(-(g.pos[2] - z), g.pos[0] - x) : t.k === 'eye' ? clock : 0), scale(flat * grow, tall * grow, flat * grow))); }
    }
    for (const q of H.litter) draw_(q.kind === 'trap' ? mesh.trap : mesh.peel, seat(q.pos[0], q.pos[1] - 0.04, q.pos[2], q.pos[0] * 3, q.kind === 'trap' ? 1.1 : 0.8));
    for (let i = 0; i < H.decoys.length; i++) {
      const d = H.decoys[i], by = H.chimps[d.by] || H.chimps[0]; while (ghosts.length <= i) ghosts.push(newShown());
      shown = ghosts[i]; eyes = 3; paintChimp(by.look, by.pants);
      const parts = monkeyParts({ pos: d.pos.slice(), vel: [-Math.sin(d.face) * 9, 0, -Math.cos(d.face) * 9], face: d.face, stride: d.stride, grounded: true, airT: 0, roll: 0, flip: 0, hurt: 0, sliding: false, climbing: false, mantle: null }, T0, dt);
      if (by.look && by.look[2]) for (const q of parts) if (q[0] === MONKEY.head) q[0] = MONKEY.bare; for (const [m, model] of parts) draw_(m, model); wearChimp(parts, by.look);
    }
    for (let i = lids.length - 1; i >= 0; i--) { const l = lids[i]; l.t += dt; if (l.t > 1.6) { lids.splice(i, 1); continue; } const down = l.floor !== undefined && l.pos[1] <= l.floor && l.vy < 0; if (!down) { l.vy -= 24 * dt; l.pos[0] += l.vx * dt; l.pos[1] += l.vy * dt; l.pos[2] += l.vz * dt; } const k = l.spin === undefined ? 1 : l.spin, small = l.t > 1.25 ? Math.max(0.01, (1.6 - l.t) / 0.35) : 1;
      draw_(l.mesh, chain(trans(l.pos[0], l.pos[1], l.pos[2]), ry((l.ry || 0) + l.t * 2 * k), down ? rx(1.5708) : rz(l.t * 9 * k), scale(small, small, small))); }
    shown = mine; eyes = view; paint();
    /* see-through things: warnings, rings, beams */
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const alpha = a => gl.uniform1f(worldProg.u('uAlpha'), a), ground = (x, z) => Arena.height(H.L, x, z) + 0.14;
    const under = (pos, r) => { const f = Arena.floorAt(H.L, pos[0], pos[2], pos[1] + 0.2); draw_(shadowDisc, chain(seat(pos[0], f.y + 0.09, pos[2], 0, r), scale(r, 1, r))); };
    sprintTrails(dt, alpha);
    alpha(0.35); for (const o of others) if (o.c.state !== 'dead') under(o.c.G.p.pos, clamp(0.8 - (o.c.G.p.pos[1] - Arena.height(H.L, o.c.G.p.pos[0], o.c.G.p.pos[2])) * 0.03, 0.35, 0.8));
    under(gor.p.pos, 3.3); for (let i = 1; i < H.gorillas.length; i++) under(H.gorillas[i].pos, 3.3); alpha(1);
    if (H.mode === 'king') { alpha(0.55); draw_(mesh.rim, chain(trans(H.pile[0], H.pile[1] + 0.2, H.pile[2]), scale(Modes.KING_R, 1, Modes.KING_R))); alpha(1); }
    const flatAt = (m, x, z, r, face, y) => draw_(m, chain(seat(x, y === undefined ? ground(x, z) : y, z, face || 0, r * 0.7), scale(r, 1, r)));
    const winding = g.state === 'flung' || g.state === 'slip' ? 0 : g.state === 'leap' ? Heist.windOf(g) + 0.95 : g.state === 'rock' ? Heist.windOf(g) + Heist.FLIGHT : g.state === 'roar' ? 0 : Heist.windOf(g);
    if (g.state === 'rock' && g.mark && !g.hit) { const k = clamp((g.t - Heist.windOf(g)) / Heist.FLIGHT, 0, 1); alpha(1); for (const [mx, mz] of [[g.mark.x, g.mark.z], ...(g.mark.more || [])]) { const x = lerp(g.mark.fx, mx, k), z = lerp(g.mark.fz, mz, k), y = lerp(g.pos[1] + 9, g.mark.up !== undefined ? g.mark.up + 1 : Arena.height(H.L, mx, mz) + 0.8, k) + Math.sin(k * Math.PI) * 7; draw_(mesh[g.mark.prop] || mesh.rock, chain(trans(x, y, z), ry(T0 * 5), rz(T0 * 7), scale(g.mark.more ? 0.75 : 1, g.mark.more ? 0.75 : 1, g.mark.more ? 0.75 : 1))); } }
    if (winding && !g.hit && H.phase === 'play') {
      const soon = clamp(g.t / winding, 0, 1), flash = 0.22 + soon * 0.3 + (soon > 0.7 ? Math.sin(T0 * 40) * 0.12 : 0);
      alpha(flash);
      if (g.mark && g.mark.more) for (const [mx, mz] of g.mark.more) { flatAt(mesh.disc, mx, mz, g.mark.r * (0.35 + soon * 0.65)); flatAt(mesh.rim, mx, mz, g.mark.r); }
      if (g.mark) { const at = g.mark.up === undefined ? undefined : g.mark.up + 0.1; flatAt(mesh.disc, g.mark.x, g.mark.z, g.mark.r * (0.35 + soon * 0.65), 0, at); alpha(0.95); flatAt(mesh.rim, g.mark.x, g.mark.z, g.mark.r, 0, at); flatAt(mesh.rim, g.mark.x, g.mark.z, g.mark.r * (1.03 + Math.sin(T0 * 16) * 0.04), 0, at); if (g.mark.core) { alpha(0.4); flatAt(mesh.disc, g.mark.x, g.mark.z, g.mark.core, 0, ground(g.mark.x, g.mark.z) + 0.05); } }
      else flatAt(g.state === 'grab' || g.state === 'charge' ? mesh.grab : g.state === 'clap' ? mesh.cone : mesh.swat, g.pos[0], g.pos[2], { grab: 10, clap: 14, charge: 18 }[g.state] || 11, g.face, g.pos[1] + 0.25);
    }
    { const e = H.event; if (e && e.t > 0) for (const d of e.drops) { if (d.done) continue; if (e.kind === 'rain' && d.at < 1.6) { alpha(0.35); flatAt(mesh.disc, d.x, d.z, 3.4); alpha(0.9); flatAt(mesh.rim, d.x, d.z, 3.4); }
        if (e.kind === 'roll' && e.dir) { alpha(0.25 + Math.sin(T0 * 12) * 0.12); for (let k = -40; k <= 40; k += 5) flatAt(mesh.disc, e.dir[0] * k - e.dir[1] * d.off, e.dir[1] * k + e.dir[0] * d.off, 1); } } }
    for (let i = 1; i < H.gorillas.length; i++) { const q = H.gorillas[i]; if (q.hit || !['swat', 'slam', 'grab', 'leap', 'spin', 'rock', 'clap', 'charge'].includes(q.state)) continue; alpha(0.45); if (q.mark) { flatAt(mesh.disc, q.mark.x, q.mark.z, q.mark.r); alpha(0.95); flatAt(mesh.rim, q.mark.x, q.mark.z, q.mark.r); } else flatAt(q.state === 'grab' || q.state === 'charge' ? mesh.grab : q.state === 'clap' ? mesh.cone : mesh.swat, q.pos[0], q.pos[2], { grab: 10, clap: 14, charge: 18 }[q.state] || 11, q.face, q.pos[1] + 0.25); }
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; if (q.t > 0.45) { rings.splice(i, 1); continue; } const s = q.r * (0.25 + q.t / 0.45 * 0.85); alpha(1 - q.t / 0.45); draw_(mesh.ring, chain(trans(q.pos[0], q.pos[1] + 0.2, q.pos[2]), scale(s, 6 * (1 - q.t / 0.45) + 1, s))); }
    for (const b of H.crates) { alpha(b.who === 'g' ? (kong() ? 0.1 : 0.03) : (kong() ? 0.03 : 0.1)); draw_(b.who === 'g' ? mesh.redBeam : mesh.beam, chain(trans(b.pos[0], b.pos[1] + 2.4, b.pos[2]), scale(0.16, 14, 0.16))); }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const q = bursts[i]; q.t += dt; if (q.t > 0.9) { bursts.splice(i, 1); continue; } const k = q.t / 0.9, s = q.big, mat = q.rgb === KINDS.attack ? mesh.redRing : mesh.ring, beam = q.rgb === KINDS.attack ? mesh.redBeam : mesh.beam;
      alpha(0.9 * (1 - k)); for (let n = 0; n < 3; n++) { const r = (0.6 + k * (5 - n)) * s; draw_(mat, chain(trans(q.pos[0], q.pos[1] + 0.2 + n * 0.8 * s * k, q.pos[2]), ry(q.t * 6 + n), scale(r, 3 * s, r))); }
      alpha(0.4 * (1 - k)); draw_(beam, chain(trans(q.pos[0], q.pos[1], q.pos[2]), scale((0.5 + k) * s, 14 * s, (0.5 + k) * s)));
      if (q.rgb === KINDS.guard) { alpha(0.3 * (1 - k)); draw_(mesh.bubble, chain(trans(q.pos[0], q.pos[1] + s, q.pos[2]), scale(s * (1 + k * 2), s * (1 + k * 2), s * (1 + k * 2)))); }
      if (q.rgb === KINDS.move && Math.random() < dt * 40) burst([q.pos[0], q.pos[1] + 0.6, q.pos[2]], 2, 'spark', 8, 2, 0.35);
    }
    for (let i = blasts.length - 1; i >= 0; i--) {          /* something good: a bunch of bananas rises out of it in a soft ring of warm light */
      const q = blasts[i]; q.t += dt; const long = q.great ? 1.6 : 1.1; if (q.t > long) { blasts.splice(i, 1); continue; } const k = q.t / long, up = 1 - Math.pow(1 - Math.min(1, k * 1.8), 3), size = (q.great ? 1.5 : 1) * (k > 0.8 ? (1 - k) / 0.2 : up);
      alpha(1); draw_(mesh.bunch, chain(trans(q.pos[0], q.pos[1] + 0.9 + up * 1.6, q.pos[2]), ry(q.t * 3), scale(size, size, size)));
      alpha(0.45 * (1 - k)); draw_(mesh.ring, chain(trans(q.pos[0], q.pos[1] + 0.12, q.pos[2]), scale(0.8 + k * (q.great ? 4 : 2.4), 1, 0.8 + k * (q.great ? 4 : 2.4))));
      if (q.great && Math.random() < dt * 16) burst([q.pos[0] + Math.random() * 1.6 - 0.8, q.pos[1] + 1.5 + Math.random(), q.pos[2] + Math.random() * 1.6 - 0.8], 1, 'spark', 0.6, 2, 0.7);
    }
    for (const t of H.things) if (t.k === 'smoke' || t.k === 'dome') { const fade = Math.min(1, t.age * 3, (t.life - t.age) * 1.5); alpha((t.k === 'smoke' ? 0.55 : 0.2) * fade); draw_(mesh.THINGS[t.k], chain(trans(t.pos[0], t.pos[1], t.pos[2]), ry(clock * (t.k === 'smoke' ? 0.5 : 0.2)), scale(t.r, t.k === 'smoke' ? t.r * 0.8 : t.r, t.r))); }
    for (const c of H.chimps) {
      if (c.state !== 'alive') continue; const p = c === me ? G.p : c.G.p;
      if (Heist.has(c, 'shield')) { alpha(0.22 + Math.sin(T0 * 5) * 0.05); draw_(mesh.bubble, chain(trans(p.pos[0], p.pos[1] + 0.95, p.pos[2]), ry(T0))); }
      if (Heist.has(c, 'jet') && !p.grounded && Math.random() < dt * 30) burst([p.pos[0], p.pos[1] + 0.3, p.pos[2]], 2, 'spark', 1.2, -5, 0.35);
      if (Heist.has(c, 'speed') && Math.hypot(p.vel[0], p.vel[2]) > 8 && Math.random() < dt * 20) burst([p.pos[0], p.pos[1] + 0.1, p.pos[2]], 1, 'spark', 1, 2, 0.3);
    }
    { const k = clamp(g.camp / Heist.RING.stay, 0, 1), hot = k > 0.7 && Math.sin(T0 * 18) > 0;
      if (H.phase === 'play') { alpha(hot ? 0.95 : 0.6); flatAt(mesh.circle, H.pile[0], H.pile[2], Heist.RING.r); if (k > 0) { alpha(0.1 + k * 0.22); flatAt(mesh.disc, H.pile[0], H.pile[2], Heist.RING.r * k); } } }
    alpha(0.8); flatAt(mesh.rim, H.home[0], H.home[2], RULES.homeR, 0, H.home[1] + 0.12);
    alpha(me.carry ? 0.3 + Math.sin(T0 * 6) * 0.08 : 0.1); draw_(mesh.beam, chain(trans(H.home[0], H.home[1], H.home[2]), scale(1.4, 40, 1.4)));
    alpha(me.carry || H.phase !== 'play' ? 0.03 : 0.12); draw_(mesh.beam, chain(trans(H.pile[0], H.pile[1] + 0.3, H.pile[2]), scale(0.6, 43, 0.6)));
    alpha(1); gl.disable(gl.BLEND); gl.depthMask(true);
  }
  const draw_ = (m, model) => window.drawMesh(m, model);

  /* ---------- words on the screen ---------- */
  function tag(key, cls) { let t = tags.get(key); if (!t) { t = document.createElement('div'); t.className = 'tag'; el.tags.appendChild(t); tags.set(key, t); } return t; }
  function put(t, pos, up, html, edge) {
    const s = project(pos[0], pos[1] + up, pos[2]);
    let x = s.x, y = s.y, top = innerHeight < 430 ? 96 : 112, off = !s.front || x < 30 || x > innerWidth - 30 || y < top || y > innerHeight - 50;
    if (off && !edge) { t.style.display = 'none'; return; }
    if (off) { let dx = x - innerWidth / 2, dy = y - innerHeight / 2; if (!s.front) { dx = -dx; dy = Math.abs(dy) + innerHeight; } const k = Math.min((innerWidth / 2 - 70) / (Math.abs(dx) || 1), (innerHeight / 2 - top) / (Math.abs(dy) || 1)); x = innerWidth / 2 + dx * k; y = innerHeight / 2 + dy * k; }
    x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; if (t.style.display !== 'block') { t.style.display = 'block'; t._w = 0; }
    t._x = x; t._y = y; const l = x + 'px', u = y + 'px'; if (t._l !== l) t.style.left = t._l = l; if (t.style.top !== u) t.style.top = u; if (t._h !== html) { t._h = html; t.innerHTML = html; t._w = 0; }
  }
  const marks = [];
  /* what the gorilla wants to know at a glance: red is after a banana or has one, black is just running about */
  const busy = c => c.carry || c.pry > 0;
  const dotFor = c => '<i class="dot' + (busy(c) ? ' red' : '') + '"></i>';
  function trickTags(now) {
    const seen = new Set();
    if (started && !cine && !inMenu && H.phase === 'play' && !kong()) {
      for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; if (now > m.until) { marks.splice(i, 1); continue; } const key = 'mark' + m.id; if (seen.has(key)) continue; seen.add(key); const who = H.chimps[m.id]; put(tag(key), m.pos, m.n ? 3.2 : 9.5, '<span>' + esc(m.n ? tr('HELP!') : tr('GORILLA HERE!')) + '</span><b style="color:' + (who ? who.col : '#fff') + '">▼</b>', true); }
      for (const c of H.chimps) if (c.state === 'dead' && c.fell && c !== me) { const key = 'fell' + c.id; seen.add(key); put(tag(key), c.fell, 1.6, '<b style="color:' + c.col + '">✚ ' + esc(label(c.name)) + (c.help > 0 ? ' ' + Math.min(100, Math.round(c.help / Heist.HELP * 100)) + '%' : '') + '</b>', false); }
    }
    for (const [k, t] of tags) if (typeof k === 'string' && /^(mark|fell)/.test(k) && !seen.has(k)) t.style.display = 'none';
    const chimp = started && !inMenu && !cine && H.phase === 'play' && !kong();
    const peelB = $('peel'), pingB = $('ping'), ballB = $('splash'); peelB.classList.toggle('off', !chimp); pingB.classList.toggle('off', !chimp); ballB.classList.toggle('off', !chimp || !ballTime()); if (chimp && ballTime()) { const word = tr(Season.item === 'snow' ? 'SNOWBALL' : Season.item === 'water' ? 'BALLOON' : 'SPLASH'); if (ballB.textContent !== word) ballB.textContent = word; ballB.style.setProperty('--cd', ((me.ballCd || 0) / Heist.BALL).toFixed(3)); }
    if (chimp) peelB.style.setProperty('--cd', ((me.peelCd || 0) / Heist.PEEL).toFixed(3));
  }
  let miniAt = 0;
  function mini() {
    const c = $('mini'), on = started && !inMenu && !cine && H.phase === 'play' && miniOn(); c.style.display = on ? 'block' : 'none';
    if (!on || performance.now() < miniAt) return; miniAt = performance.now() + 100;
    const g = c.getContext('2d'), W = 132, k = 1 / 1.05, mine = kong() ? H.gorilla.pos : G.p.pos, cs = Math.cos(yaw), sn = Math.sin(yaw);
    const at = p => { const dx = p[0] - mine[0], dz = p[2] - mine[2], x = dx * cs - dz * sn, z = dx * sn + dz * cs, far = Math.hypot(x, z) * k, clip = far > 60 ? 60 / far : 1; return [W / 2 + x * k * clip, W / 2 + z * k * clip]; };
    const dot = (p, col, r) => { const q = at(p); g.fillStyle = col; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); };
    g.clearRect(0, 0, W, W);
    const pile = at(H.pile); g.strokeStyle = '#ffd21a'; g.lineWidth = 1.5; g.beginPath(); g.arc(pile[0], pile[1], Heist.RING.r * k, 0, 7); g.stroke();
    dot(H.pile, '#ffd21a', 4); dot(H.home, '#5dff7a', 4);
    for (const q of H.crates) if (q.who === (kong() ? 'g' : 'c')) dot(q.pos, '#c98a40', 2.5);
    for (const q of H.chimps) { if (q.state !== 'alive' || q === me || (Modes.hiding(H) && kong()) || (kong() && (q.hidden || q.veil || Heist.has(q, 'ghost') || Math.hypot(q.G.p.pos[0] - mine[0], q.G.p.pos[2] - mine[2]) > 45))) continue; if (kong()) { dot(q.G.p.pos, '#fff', 4); dot(q.G.p.pos, busy(q) ? '#ff2b1a' : '#000', 3); } else dot(q.G.p.pos, q.col, 3); }
    if (!Features.foggy(H)) for (const q of H.gorillas) if (!(kong() && q === H.gorilla)) dot(q.pos, '#ff4a36', 5);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(W / 2, W / 2 - 6); g.lineTo(W / 2 + 4.5, W / 2 + 5); g.lineTo(W / 2 - 4.5, W / 2 + 5); g.fill();
  }
  const miniOn = () => Settings.get('mini') && !Settings.get('lite');
  let slow3 = 0;
  function unstack() {
    const placed = [];
    const shown = [];
    for (const t of tags.values()) if (t.style.display === 'block' && !t.classList.contains('yell')) { if (!t._w) { t._w = t.offsetWidth; t._tall = t.offsetHeight; } shown.push({ t, x: t._x || 0, y: t._y || 0, w: t._w, h: t._tall }); }          /* measuring makes the browser lay the page out, so it is done once */
    shown.sort((a, b) => b.y - a.y);
    for (const a of shown) {
      for (let again = true; again;) { again = false; for (const b of placed) if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y > b.y - b.h - 2 && a.y - a.h < b.y) { a.y = b.y - b.h - 3; again = true; } }
      placed.push(a); if (a.y !== a.t._y) a.t.style.top = a.y + 'px';
    }
  }
  function inDanger() {
    const g = H.gorilla, p = G.p.pos; if (g.hit) return false;
    const d = Math.hypot(p[0] - g.pos[0], p[2] - g.pos[2]), ahead_ = Math.abs(Math.atan2(Math.sin(Math.atan2(-(p[0] - g.pos[0]), -(p[2] - g.pos[2])) - g.face), Math.cos(Math.atan2(-(p[0] - g.pos[0]), -(p[2] - g.pos[2])) - g.face)));
    if (['slam', 'leap', 'rock', 'spin'].includes(g.state) && g.mark) return [[g.mark.x, g.mark.z], ...(g.mark.more || [])].some(([x, z]) => Math.hypot(p[0] - x, p[2] - z) < g.mark.r);
    if (g.state === 'clap') return d < 14 && ahead_ < 0.55;
    if (g.state === 'charge') return d < 22 && ahead_ < 0.25;
    return (g.state === 'swat' && d < 11 && ahead_ < 1.8) || (g.state === 'grab' && d < 10 && ahead_ < 1.25);
  }
  function frame(dt) { fpsCount++; { const t = performance.now(); if (t - framesAt > 1000) { fps = Math.round(fpsCount * 1000 / Math.max(1, t - framesAt)); fpsCount = 0; framesAt = t; } }
    if (lobby) { skin(); Music.mood('menu'); lobbyTags(); yellTags(); return; }
    if (started && !inMenu && !cine) moments(); else $('score').classList.remove('urgent');
    const g = H.gorilla, now = performance.now(); skin(); score(dt);
    if (Modes.hiding(H) && started && !inMenu && H.phase === 'play') {
      const left = Math.ceil(Modes.HIDE - H.modeT);
      if (left > 0 && left <= 3 && left !== counted3) { counted3 = left; beep(880, 880, 0.12, 'square', 0.1); }
      if (left <= 0 && counted3 !== -1) { counted3 = -1; show(tr('READY OR NOT, HERE I COME!')); boom(0.4); Music.roar(0.6, 0.5); }
      if (left > 3) counted3 = 0;
      if (H.mode === 'hide' && me.state === 'alive' && left <= 0) {          /* your heart, when he is close */
        const d = Math.hypot(G.p.pos[0] - g.pos[0], G.p.pos[2] - g.pos[2]);
        if (d < 18 && now > beatAt) { beatAt = now + 260 + d * 45; beep(70, 40, 0.1, 'sine', 0.5 * (1 - d / 22)); setTimeout(() => beep(60, 35, 0.1, 'sine', 0.35 * (1 - d / 22)), 110); }
      }
      const roll = $('roll'), word = tr(H.mode === 'hide' && Modes.disguised(me) ? 'WHISTLE' : kong() ? 'SPIN' : 'ROLL'); if (roll.textContent !== word) roll.textContent = word;
    }
    document.body.classList.toggle('counting', !inMenu && started && H.mode === 'seek' && H.phase === 'play' && H.modeT < Modes.HIDE);
    { const label = tr(kong() ? 'GRAB' : H.mode === 'hide' ? 'HIDE' : me.carry ? 'THROW' : 'EMOTE'); if (el.throw.textContent !== label) el.throw.textContent = label; el.throw.classList.toggle('carry', me.carry && !kong()); }
    el.breath.style.display = kong() && started && H.phase === 'play' && !cine && !inMenu ? 'block' : 'none';
    if (kong()) {
      el.breath.firstChild.style.width = Math.round(g.stam) + '%'; el.breath.classList.toggle('low', g.stam < 32 || g.denied > 0);
      for (const [id, k] of [['jump', 'leap'], ['slide', 'slam'], ['roll', 'spin'], ['throw', 'grab'], ['swat', 'swat'], ['roar', 'roar'], ['rock', 'rock'], ['clap', 'clap'], ['dash', 'charge'], ['mud', 'mud']]) { const b = $(id), cd = (g.cds[k] / Heist.GKEYS.cd[k]).toFixed(2); if (b._cd !== cd) b.style.setProperty('--cd', b._cd = cd); b.classList.toggle('tired', g.stam < Heist.GKEYS.cost[k]); }
    }
    if (overAt && now > overAt) { overAt = 0; startCinema(H.phase === 'won'); }
    /* his footsteps shake the ground when he is close */
    const gs = Math.hypot(g.vel[0], g.vel[2]); thump -= dt * gs;
    if (started && gs > 1 && thump <= 0) { thump = 4.2; const n = near(g.pos); beep(70, 30, 0.18, 'sine', 0.35 * n * n); shake = Math.max(shake, 0.35 * n * n * n); }
    const s = scoreLine(); if (el.score.textContent !== s) el.score.textContent = s;
    el.score.style.color = H.final ? '#ff6a4a' : '#ffe14a';
    const team = H.chimps.map(c => '<span style="color:' + c.col + '">' + label(c.name) + (c.state === 'dead' ? (c.respawn === Infinity ? ' 💀' : ' 💀' + Math.ceil(c.respawn)) : c.state === 'held' ? ' ✊' : c.carry ? ' 🍌' : '') + '</span>').join('');
    if (team !== stats) { stats = team; el.team.innerHTML = team; }
    while (bubbles.size) { const [id, b] = bubbles.entries().next().value; if (b.until < now) bubbles.delete(id); else break; }
    doingBar();
    if (VP && started && !cine && !inMenu) {
      for (const o of others) { const c = o.c, b = bubbles.get(c.id); if (c.state === 'dead' || (Modes.hiding(H) && (Modes.disguised(c) || kong())) || (kong() && (Heist.has(c, 'ghost') || c.veil)) || (kong() && clock > reveal && !Heist.has(g, 'xray') && Math.hypot(c.G.p.pos[0] - g.pos[0], c.G.p.pos[2] - g.pos[2]) > 34)) { tag(c.id).style.display = 'none'; continue; } if (!(kong() && (clock < reveal || Heist.has(g, 'xray'))) && blocked(c.G.p.pos, 1.8, true)) { tag(c.id).style.display = 'none'; continue; } put(tag(c.id), c.G.p.pos, 2.4 + (c.id % 3) * 0.55, (b && b.until > now ? '<span>' + esc(b.text) + '</span>' : '') + '<b style="color:' + c.col + '">' + (kong() ? dotFor(c) : '') + c.name + '</b>' + working(c.id), kong() && (clock < reveal || Heist.has(g, 'xray'))); }
      if (Modes.hiding(H)) { tag('pile').style.display = 'none'; tag('home').style.display = 'none'; } else put(tag('pile'), H.pile, 3.5, '<b style="color:#ffe14a">🍌 ' + tr('BANANAS') + (g.camp > 0.05 && H.phase === 'play' ? ' · <em style="color:#ff6a4a;font-style:normal">⏱' + Math.max(0, Math.ceil(Heist.RING.stay - g.camp)) + '</em>' : '') + '</b>', !me.carry && me.state === 'alive');
      if (!Modes.hiding(H)) put(tag('home'), H.home, 7.5, '<b style="color:#8dff9a">⚑ ' + tr('HIDEOUT') + ' ' + Math.round(Math.hypot(H.home[0] - G.p.pos[0], H.home[2] - G.p.pos[2])) + 'm</b>', me.carry);
      if (kong() || (g.target !== me.id && blocked(g.pos, 6, false))) tag('gor').style.display = 'none'; else put(tag('gor'), g.pos, 8.4, '<b style="color:#ff6a4a">' + (g.target === me.id && g.state !== 'guard' ? '‼ ' : '') + esc(g.name === 'GORILLA' ? tr('GORILLA') : g.name + ' · ' + tr('GORILLA')) + '</b>' + working(-1), g.target === me.id);
    }
    teach(dt); trickTags(now); unstack(); yellTags(); mini(); micButton(); howto();
    if (!Settings.get('lite') || !(slow3++ % 3)) { slots(); belt(); }
    ringBar(); loadout();
    { let chip = '';
      if (started && H.phase === 'play' && !cine && !inMenu) {
        const who = kong() ? g : me;
        if (who.power !== null && who.power !== undefined && (kong() || me.state === 'alive')) chip = itemName(who.power) + ': ' + itemDoes(who.power) + '  ' + Math.ceil(who.powerT);
      }
      const box = $('power'); if (box.textContent !== chip) box.textContent = chip; box.style.display = chip ? 'block' : 'none'; }
    let mid = '';
    if (cine) for (const t of tags.values()) t.style.display = 'none';
    if (started && H.phase === 'play') {
      if (me.state === 'held') mid = tr(matchMedia('(pointer: coarse)').matches ? 'MASH JUMP!' : 'MASH SPACE!') + '<i><b style="width:' + Math.min(100, me.mash / 7 * 100) + '%"></b></i>';
      else if (me.state === 'dead') { const f = H.chimps[watch]; mid = (me.respawn === Infinity ? tr('YOU ARE OUT') : tr('BACK IN {0}', Math.ceil(me.respawn))) + (f && f.state !== 'dead' ? '<br><small style="color:' + f.col + '">' + tr('watching {0}', label(f.name)) + ' · ' + tr(matchMedia('(pointer: coarse)').matches ? 'JUMP: next' : 'SPACE: next') + '</small>' : ''); }
      else if (!kong() && me.opening > 0) mid = '<i><b style="width:' + me.opening * 100 + '%"></b></i>';
      else if (kong() && g.opening > 0) mid = '<i><b style="width:' + g.opening * 100 + '%"></b></i>';
      else if (me.pry > 0) mid = '<i><b style="width:' + me.pry / RULES.pry * 100 + '%"></b></i>';
      else if (!me.carry && H.t < H.ready && Math.hypot(G.p.pos[0] - H.pile[0], G.p.pos[2] - H.pile[2]) < RULES.pileR) mid = tr('STUCK TIGHT… {0}', Math.ceil(H.ready - H.t));
    }
    if (!kong() && started && !inMenu && !cine && H.phase === 'play' && me.state === 'alive' && !mid && inDanger()) mid = '<u class="move">' + tr('MOVE!') + '</u>';
    if (el.mid._h !== mid) { el.mid._h = mid; el.mid.innerHTML = mid; }
    stack();
    /* the chat keeps the last few lines, and old ones fade away */
    /* the messages sit on top of the chat box, however tall it is just now */
    if (!(sayTick++ % 12) || !sayBox) sayBox = el.say.getBoundingClientRect();
    const under = matchMedia('(pointer: coarse)').matches || !sayBox.width ? '' : Math.round(innerHeight - sayBox.top + 6) + 'px'; if (el.chat._b !== under) { el.chat._b = under; el.chat.style.bottom = under; }
    const lines = H.chat.filter(m => !Social.isMuted(m.who)).slice(-6), id = lines.length + ':' + (H.chat.length ? H.chat[H.chat.length - 1].at : 0);
    if (chatShown !== id) { chatShown = id; el.chat.innerHTML = lines.map(m => '<div data-who="' + esc(m.who) + '"><b style="color:' + m.col + '">' + esc(label(m.who)) + '</b> <bdi>' + esc(said(m)) + '</bdi></div>').join(''); }
  }
  let slowT = 0, freezeT = 0, sayBox = null, sayTick = 0;
  addEventListener('resize', () => { sayBox = null; for (const t of tags.values()) t._w = 0; });
  const slow = dt => { if (online) return 1; if (freezeT > 0) { freezeT -= dt; return 0.06; } if (slowT <= 0) return 1; slowT -= dt; return 0.4; };
  let watchHeld = false;
  function nextWatch() { for (let i = 1; i <= H.chimps.length; i++) { const n = (watch + i) % H.chimps.length; if (n !== me.id && H.chimps[n].state !== 'dead') { watch = n; break; } } }
  /* a ghost watches a friend */
  function camera(p) {
    if (me.state !== 'dead') return p;
    if (!H.chimps[watch] || H.chimps[watch].state === 'dead') { const i = H.chimps.findIndex((c, n) => n !== me.id && c.state !== 'dead'); watch = i < 0 ? (me.id + 1) % H.chimps.length : i; }
    const c = H.chimps[watch]; return c.state === 'dead' ? p : Object.assign({}, p, { pos: c.G.p.pos.slice(), vel: c.G.p.vel, grounded: c.G.p.grounded, climbing: false, sliding: false, mantle: null, roll: 0 });
  }
  return { celebrate, beginLobby, endLobby, lobbyHear, lobbyGone, get lobby() { return lobby; }, lights, icon, slow, beginBuild, beginMode, beginCustom, gone, someoneLeft, get hostName() { return Party.gone ? Party.gone.name : ''; }, get hostWasGorilla() { return !!H && !!Party.gone && H.gorilla.name === Party.gone.name; }, ballot, newCast, swatch, paintMe, wearMe, relabel, init, match, step, draw, frame, camera, key, dress, shot, startCinema, hidden: () => staging() || !!cine || inMenu || kong() || me.state === 'dead' || (!!H && Modes.hiding(H) && Modes.disguised(me)), showRoll, startRound, toMenu, beginRoom, leaveRoom, session, say: sayIt, get me() { return me; }, get inMenu() { return inMenu; }, get busy() { return started && !inMenu && !!H && H.phase === 'play'; }, get online() { return online && !inMenu; }, get aiming() { return started && !inMenu && !cine && !voting && !!H && H.phase === 'play' && !(H.hold > 0); }, get foggy() { return !!H && !inMenu && (H.mode === 'blackout' || Features.foggy(H)); }, get dark() { return !!H && !inMenu && H.mode === 'blackout'; }, get H() { return H; }, begin, get started() { return started; } };
})();
