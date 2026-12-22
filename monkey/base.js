/* made by build-engine.py: numbers, random and collision. no DOM */
const CFG = {
  half: 0.38, height: 1.5, eye: 1.35,
  walk: 5.4, sprint: 8.8, gravity: 24, jump: 8.6,
  groundAccel: 70, airAccel: 22, friction: 12,
  coyote: 0.12, jumpBuffer: 0.14,
  hookRange: 42, hookReel: 17, hookPull: 30, maxSpeed: 34,
  stepUp: 0.5, mantleReach: 1.45, mantleTime: 0.34,
  tick: 1 / 120
};

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------- collision ---------- */
function overlap(b, x0, y0, z0, x1, y1, z1) {
  return x0 < b.max[0] && x1 > b.min[0] && y0 < b.max[1] && y1 > b.min[1] && z0 < b.max[2] && z1 > b.min[2];
}
function hitBox(L, x, y, z, extra, h, H) {
  h = h || CFG.half; H = H || CFG.height;
  const e = 1e-4;
  const x0 = x - h + e, y0 = y + e, z0 = z - h + e, x1 = x + h - e, y1 = y + H - e, z1 = z + h - e;
  if (!L.grid || L.gridN !== L.boxes.length) buildGrid(L);
  for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let j = Math.floor(z0 / 8); j <= Math.floor(z1 / 8); j++) {
    const list = L.grid.get(i * 4096 + j);
    if (list) for (const b of list) if (overlap(b, x0, y0, z0, x1, y1, z1)) return b;
  }
  for (const m of L.movers) if (m !== extra && overlap(m.box, x0, y0, z0, x1, y1, z1)) return m.box;
  return null;
}
function buildGrid(L) {
  L.grid = new Map(); L.gridN = L.boxes.length;
  for (const b of L.boxes) for (let i = Math.floor(b.min[0] / 8); i <= Math.floor(b.max[0] / 8); i++) for (let j = Math.floor(b.min[2] / 8); j <= Math.floor(b.max[2] / 8); j++) {
    const k = i * 4096 + j; if (!L.grid.has(k)) L.grid.set(k, []); L.grid.get(k).push(b);
  }
}
function freeAt(L, x, y, z) { return !hitBox(L, x, y, z); }
/* is the straight move from a to b clear? (sampled finely) */
function pathFree(L, a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.12));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (!freeAt(L, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)) return false;
  }
  return true;
}
/* move one axis in small steps and stop flush against whatever is hit; returns the box hit */
function moveAxis(L, p, axis, d, hw, hh) {
  if (!d) return null;
  hw = hw || CFG.half; hh = hh || CFG.height;
  const n = Math.max(1, Math.ceil(Math.abs(d) / 0.15));
  const step = d / n;
  for (let i = 0; i < n; i++) {
    const old = p[axis];
    p[axis] += step;
    let b = hitBox(L, p[0], p[1], p[2], null, hw, hh);
    if (b) {
      for (let k = 0; k < 4 && b; k++) {
        if (axis === 1) p[1] = step > 0 ? b.min[1] - hh : b.max[1];
        else p[axis] = step > 0 ? b.min[axis] - hw : b.max[axis] + hw;
        const nb = hitBox(L, p[0], p[1], p[2], null, hw, hh);
        if (!nb) return b;
        b = nb;
      }
      p[axis] = old;
      return b || true;
    }
  }
  return null;
}

/* ray against every box; returns {t, p, n, box} */
function raycast(L, o, d, range) {
  let best = null, bt = range;
  const test = b => {
    let t0 = 0, t1 = bt, axis = -1, sign = 0;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < b.min[a] || o[a] > b.max[a]) return; continue; }
      let n = (b.min[a] - o[a]) / d[a], f = (b.max[a] - o[a]) / d[a], s = -1;
      if (n > f) { const t = n; n = f; f = t; s = 1; }
      if (n > t0) { t0 = n; axis = a; sign = s; }
      if (f < t1) t1 = f;
      if (t0 > t1) return;
    }
    if (axis < 0) return;
    bt = t0;
    const n = [0, 0, 0]; n[axis] = sign;
    best = { t: t0, p: [o[0] + d[0] * t0, o[1] + d[1] * t0, o[2] + d[2] * t0], n, box: b };
  };
  for (const b of L.boxes) test(b);
  for (const m of L.movers) test(m.box);
  return best;
}
function lookDir(yaw, pitch) { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; }
/* what the hook would grab right now: centre ray first, then a little aim help */
/* on phones the hook also reaches for something useful near where you point */
function hookHelp(L, eye, yaw, pitch) {
  const feet = eye[1] - CFG.eye;
  let best = null, score = 9;
  for (const off of [0.045, 0.09, 0.14, 0.2]) for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, h = raycast(L, eye, lookDir(yaw + Math.cos(a) * off / Math.max(0.35, Math.cos(pitch)), pitch + Math.sin(a) * off), CFG.hookRange);
    if (!h || !h.box.hook || h.t < 3) continue;
    const under = h.n[1] > 0 && h.p[1] < feet + 0.6;
    if (under) continue;
    /* hook stones first, then the lips of ledges you can pull yourself over */
    const stone = h.box.mat === 'rune', lip = !stone && h.n[1] === 0 && h.box.max[1] - h.p[1] < 1.6 && h.box.max[1] > feet + 1;
    const value = off - (stone ? 0.1 : lip ? 0.06 : h.p[1] > feet + 2 ? 0.02 : 0);
    if (value < score) {
      score = value; best = h;
      if (lip) best = { t: h.t, n: h.n, box: h.box, p: [h.p[0], Math.max(h.p[1], h.box.max[1] - 0.3), h.p[2]] };
    }
  }
  return best;
}
function aimHook(L, eye, yaw, pitch, help) {
  const first = raycast(L, eye, lookDir(yaw, pitch), CFG.hookRange);
  if (help) {
    /* pointing right at a stone or a wall is left alone; the floor, the sky or a near miss gets help */
    const good = first && first.box.hook && first.t > 3 && (first.box.mat === 'rune' || (first.n[1] === 0 && first.box.max[1] > eye[1] - 0.6));
    if (!good) { const h = hookHelp(L, eye, yaw, pitch); if (h) return { hit: h, ok: true, helped: true }; }
  }
  if (first && first.box.hook && first.t > 1.2) return { hit: first, ok: true };
  if (first && !first.box.hook && first.t < 12) return { hit: first, ok: false };
  for (const r of [0.025, 0.05]) {
    let best = null;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const h = raycast(L, eye, lookDir(yaw + Math.cos(a) * r, pitch + Math.sin(a) * r), CFG.hookRange);
      if (h && h.box.hook && h.t > 1.2 && (!best || h.t < best.t)) best = h;
    }
    if (best) return { hit: best, ok: true };
  }
  return { hit: first, ok: false };
}

if (typeof module !== 'undefined') module.exports = { CFG, rng, hitBox, moveAxis, raycast, lookDir, aimHook, pathFree, buildGrid };
