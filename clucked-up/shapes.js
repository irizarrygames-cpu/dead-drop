/* CLUCKED UP! - little mesh-building kit */
(function () {
'use strict';
/* ---------- matrices (column major) ---------- */
const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  chain(...m) { return m.reduce((a, b) => M.mul(a, b)); },
  t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  s: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1],
  ry: a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1],
  rz: a => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  /* unit-height shape along +y stretched from point a to point b */
  between(a, b) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1e-4;
    const y = d.map(v => v / l), up = Math.abs(y[1]) > .99 ? [1, 0, 0] : [0, 1, 0];
    let x = [y[1] * up[2] - y[2] * up[1], y[2] * up[0] - y[0] * up[2], y[0] * up[1] - y[1] * up[0]];
    const xl = Math.hypot(...x); x = x.map(v => v / xl);
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return [x[0], x[1], x[2], 0, y[0] * l, y[1] * l, y[2] * l, 0, z[0], z[1], z[2], 0, a[0], a[1], a[2], 1];
  },
  point: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
};

/* materials: 0 plain 1 wood 2 stone 3 ground 4 leaf 5 metal 6 glow 7 feathers 8 grass 9 paint */
const MAT = { plain: 0, wood: 1, stone: 2, ground: 3, leaf: 4, metal: 5, glow: 6, feather: 7, grass: 8, gloss: 9 };
const hex = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

class Builder {
  constructor() { this.v = []; }
  /* one vertex: position, normal, colour, material, sway weight */
  vert(p, n, c, mat, w) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], mat, w || 0); }
  tri(a, b, c, na, nb, nc, col, mat, w) { this.vert(a, na, col, mat, w); this.vert(b, nb, col, mat, w); this.vert(c, nc, col, mat, w); }
  flat(a, b, c, col, mat, w) { const n = norm(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, n, n, n, col, mat, w); }
  /* ellipsoid; taper squeezes the +z or +y end */
  ball(m, rx, ry, rz, col, mat = 0, seg = 12, ring = 9, shape, w) {
    const pt = (i, j) => {
      const u = i / seg * Math.PI * 2, v = j / ring * Math.PI;
      let p = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
      let n = norm([p[0] / rx, p[1] / ry, p[2] / rz]);
      p = [p[0] * rx, p[1] * ry, p[2] * rz];
      if (shape) p = shape(p);
      return [M.point(m, p), norm(M.dir(m, n))];
    };
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      if (j) this.tri(a[0], b[0], c[0], a[1], b[1], c[1], col, mat, w);
      if (j < ring - 1) this.tri(a[0], c[0], d[0], a[1], c[1], d[1], col, mat, w);
    }
  }
  /* cylinder / cone from y=0 to y=h with flat caps */
  tube(m, r0, r1, h, col, mat = 0, seg = 12, caps = true, capCol) {
    const slope = (r0 - r1) / h;
    const ring = (i, y, r) => { const a = i / seg * Math.PI * 2; return M.point(m, [Math.cos(a) * r, y, Math.sin(a) * r]); };
    const nr = i => { const a = i / seg * Math.PI * 2; return norm(M.dir(m, [Math.cos(a), slope, Math.sin(a)])); };
    for (let i = 0; i < seg; i++) {
      const a = ring(i, 0, r0), b = ring(i + 1, 0, r0), c = ring(i + 1, h, r1), d = ring(i, h, r1), n0 = nr(i), n1 = nr(i + 1);
      this.tri(a, b, c, n0, n1, n1, col, mat); this.tri(a, c, d, n0, n1, n0, col, mat);
      if (!caps) continue;
      const top = norm(M.dir(m, [0, 1, 0])), bot = [-top[0], -top[1], -top[2]];
      if (r1 > 0) this.tri(M.point(m, [0, h, 0]), d, c, top, top, top, capCol || col, mat);
      if (r0 > 0) this.tri(M.point(m, [0, 0, 0]), b, a, bot, bot, bot, capCol || col, mat);
    }
  }
  /* box with chamfered edges, centred on m */
  box(m, sx, sy, sz, col, mat = 0, bev = .04) {
    const h = [sx / 2, sy / 2, sz / 2]; bev = Math.min(bev, h[0] * .6, h[1] * .6, h[2] * .6);
    const P = (ax, s) => { // corner s, pushed out on axis ax
      const p = [0, 1, 2].map(k => s[k] * (h[k] - (k === ax ? 0 : bev)));
      return M.point(m, p);
    };
    const N = v => norm(M.dir(m, v));
    const out = (pts, n) => { // wind so the face points along n
      const f = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
      if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) pts.reverse();
      for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], n, n, n, col, mat);
    };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const c = [0, 0, 0]; c[ax] = s; c[u] = a; c[v] = b; return P(ax, c); });
      const n = [0, 0, 0]; n[ax] = s; out(pts, N(n));
    }
    for (let ax = 0; ax < 3; ax++) { // 12 edges, ax = the direction the edge runs
      const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const c0 = [0, 0, 0], c1 = [0, 0, 0]; c0[u] = c1[u] = a; c0[v] = c1[v] = b; c0[ax] = -1; c1[ax] = 1;
        const n = [0, 0, 0]; n[u] = a; n[v] = b;
        out([P(u, c0), P(u, c1), P(v, c1), P(v, c0)], N(norm(n)));
      }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
      const s = [a, b, c]; out([P(0, s), P(1, s), P(2, s)], N(norm(s)));
    }
  }
  /* faceted rock */
  rock(m, r, col, rnd, squash = .8) {
    const t = (1 + Math.sqrt(5)) / 2;
    let pts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const mid = new Map(), half = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (!mid.has(k)) { mid.set(k, pts.length); pts.push(norm([0, 1, 2].map(i => pts[a][i] + pts[b][i]))); } return mid.get(k); };
    faces = faces.flatMap(([a, b, c]) => { const ab = half(a, b), bc = half(b, c), ca = half(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
    const P = pts.map(p => { const k = r * (.82 + rnd() * .22); return M.point(m, [p[0] * k, p[1] * k * squash, p[2] * k]); });
    for (const [a, b, c] of faces) this.flat(P[a], P[b], P[c], col, MAT.stone);
  }
  data() { return new Float32Array(this.v); }
}

window.Shapes = { M, Builder, MAT, hex, norm };
})();
