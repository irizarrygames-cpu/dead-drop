/* CLUCKED UP! - renderer, angled camera, animation, HUD, sound and controls */
(function () {
'use strict';
const B = window.Brawl, A = window.Art, M = window.Shapes.M;
const $ = id => document.getElementById(id);
const canvas = $('c'), hudCanvas = $('h'), h2 = hudCanvas.getContext('2d');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
if (!gl) { $('fail').style.display = 'grid'; return; }
const query = new URLSearchParams(location.search);

/* ================= shaders ================= */
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec2 aM;
uniform mat4 uModel,uVP; out vec3 vW,vN,vC; out vec2 vUV; flat out int vMat;
void main(){ vec4 w=uModel*vec4(aP,1.0); vW=w.xyz; vN=transpose(inverse(mat3(uModel)))*aN; vC=aC; vUV=aM; vMat=int(aM.x+.5); gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vW,vN,vC; in vec2 vUV; flat in int vMat;
uniform sampler2DShadow uShadow; uniform sampler2D uTex; uniform int uTaps; uniform mat4 uShadowVP; uniform vec3 uCam,uSun,uTint; uniform float uUseTex,uFlash,uAlpha,uFlat,uMirror,uGround; uniform vec3 uSunC,uAmbLo,uAmbHi,uDeep; out vec4 o;
float shadow(vec3 n){
  vec4 s=uShadowVP*vec4(vW+n*.05,1.0); vec3 q=s.xyz*.5+.5;
  if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0||q.z>1.0) return 1.0;
  vec2 tx=1.0/vec2(textureSize(uShadow,0)); float r=0.0;
  for(int x=-uTaps;x<=uTaps;x++)for(int y=-uTaps;y<=uTaps;y++) r+=texture(uShadow,vec3(q.xy+vec2(x,y)*tx*1.25,q.z-.0015));
  return r/float((2*uTaps+1)*(2*uTaps+1));
}
void main(){
  vec3 col=vC; bool glow = uUseTex<.5 && vMat==6;
  if(uUseTex>.5) col=texture(uTex,vUV).rgb;
  /* team colour only tints the white feathers, never the comb, beak or eyes */
  float hi=max(col.r,max(col.g,col.b)), lo=min(col.r,min(col.g,col.b));
  col=mix(col,col*uTint,smoothstep(.62,.78,lo)*(1.0-smoothstep(.16,.3,hi-lo)));
  if(uFlat>.5){ o=vec4(col*uTint,uAlpha); return; }
  if(glow){ o=vec4(mix(col*uTint,vec3(1),uFlash),uAlpha); return; }
  vec3 V=normalize(uCam-vW), n=normalize(vN); if(gl_FrontFacing==(uMirror>.5)) n=-n;
  float sh=shadow(n), nl=dot(n,uSun), diff=smoothstep(-.25,.85,nl)*sh;
  /* warm golden sun, cool violet shade, a little light bounced up off the ground */
  vec3 amb=mix(uAmbLo,uAmbHi,n.y*.5+.5);
  amb*=mix(.72,1.0,smoothstep(-.05,.75,vW.y+max(n.y,0.0)*.75));
  vec3 lit=col*(amb*.62+uSunC*diff*.70);
  lit+=col*vec3(1.0,.62,.30)*max(-n.y,0.0)*.18;
  bool ground = uGround>.5, shiny = !ground && (uUseTex>.5 || vMat==9);
  vec3 H=normalize(uSun+V);
  if(!ground){
    lit+=vec3(1.0,.93,.78)*pow(max(dot(n,H),0.0),shiny?24.0:50.0)*(shiny?.16:.08)*sh;
    float fr=pow(1.0-max(dot(n,V),0.0),2.6);
    lit+=mix(vec3(.55,.70,1.0),vec3(1.0,.86,.55),clamp(dot(n,uSun)*.7+.5,0.0,1.0))*fr*(shiny?.34:.16);
  }
  lit=mix(lit,mix(lit,uDeep,.75),smoothstep(-1.5,-9.0,vW.y));   // the rock fades into the sky below
  lit=mix(lit,vec3(1.0),uFlash);
  o=vec4(lit,uAlpha);
}`;
const DFS = `#version 300 es
precision mediump float; void main(){}`;
const SKY_VS = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.0-1.0,.9999,1); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 uv; uniform float uTime,uAsp,uTurn; uniform vec3 uSkyLo,uSkyHi; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.0),f.x),f.y); }
void main(){
  vec3 c=mix(uSkyLo,uSkyHi,smoothstep(0.15,1.0,uv.y));
  vec2 p=vec2(uv.x*uAsp*2.2+uTime*.012-uTurn*2.2,uv.y*3.4);
  float f=n(p)*.55+n(p*2.1)*.3+n(p*4.4)*.15;
  c=mix(c,vec3(.88,.92,1.0),smoothstep(.56,.70,f)*.7);
  o=vec4(c,1);
}`;

function compile(t, src) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function program(vs, fs) {
  const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const scene = program(VS, FS), depth = program(VS, DFS), sky = program(SKY_VS, SKY_FS), emptyVao = gl.createVertexArray();

/* ================= meshes ================= */
function buffer(data, stride, attrs) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [i, n, off] of attrs) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); }
  gl.bindVertexArray(null);
  return vao;
}
const bounds = (d, stride) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < d.length; i += stride) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d[i + k]); hi[k] = Math.max(hi[k], d[i + k]); } return { lo, hi }; };
/* built in code: position, normal, colour, material */
function mesh(d) { return { vao: buffer(d, 11, [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]]), count: d.length / 11, tex: null, data: d, stride: 11, box: bounds(d, 11) }; }
/* made with Tripo: position, normal, uv, and a picture */
function loaded(m) {
  const bin = atob(m.v), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const d = new Float32Array(bytes.buffer);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([230, 225, 220]));
  const img = new Image();
  img.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
  img.src = m.tex;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return { vao: buffer(d, 8, [[0, 3, 0], [1, 3, 3], [3, 2, 6]]), count: d.length / 8, tex, data: d, stride: 8, box: bounds(d, 8) };
}
const MODELS = query.has('standins') ? {} : window.MODELS || {};
const meshes = {};
{
  const own = Object.assign(A.standIns(), A.chickenStandIns());
  for (const k in own) meshes[k] = MODELS[k] ? loaded(MODELS[k]) : mesh(own[k]);
  /* chicken pieces go in as a set: mixing styles would look wrong */
  if (!(MODELS.chicken_body && MODELS.chicken_wing && MODELS.chicken_foot)) for (const k of ['chicken_body', 'chicken_wing', 'chicken_foot']) meshes[k] = mesh(own[k]);
  if (MODELS.windmill && !MODELS.windmill_blades) meshes.windmill_blades = null;
  for (const [k, v] of Object.entries(A.bits())) meshes[k] = mesh(v);
  for (const k of ['chicken_comb', 'cactus', 'mesa', 'mine', 'wagon', 'pine', 'snowman', 'igloo', 'hat_crown', 'hat_wizard', 'hat_pirate', 'hat_cowboy', 'hat_viking']) if (MODELS[k]) meshes[k] = loaded(MODELS[k]);
  /* if a Tripo prop is missing, something built in code stands in */
  for (const [k, alt] of [['cactus', 'tree'], ['pine', 'tree'], ['mesa', 'rock'], ['mine', 'barn'], ['igloo', 'barn'], ['wagon', 'haybale'], ['snowman', 'barrel']]) if (!meshes[k]) meshes[k] = meshes[alt];
  const Sh = window.Shapes, weed = new Sh.Builder(), R0 = B.makeRng(4);
  for (let i = 0; i < 26; i++) {   // a tumbleweed is a ball of bent twigs
    const dir = () => { const v = [R0() - .5, R0() - .5, R0() - .5], l = Math.hypot(...v) || 1; return v.map(x => x / l * .8); };
    weed.tube(M.between(dir(), dir()), .04, .025, 1, Sh.hex(i % 2 ? 0xb98a45 : 0x8f6a34), Sh.MAT.plain, 5, false);
  }
  meshes.weed = mesh(weed.data());
  /* the snacks */
  const corn = new Sh.Builder();
  corn.ball(M.t(0, .45, 0), .24, .46, .24, Sh.hex(0xffd21f), Sh.MAT.plain, 16, 12);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r * .35, y = .2 + r * .125, k = .235 * Math.sqrt(Math.max(.05, 1 - ((y - .45) / .46) ** 2)); corn.ball(M.t(Math.sin(a) * k, y, Math.cos(a) * k), .065, .055, .065, Sh.hex(0xffe765), Sh.MAT.plain, 8, 6); }
  for (const s of [-1, 1]) corn.ball(M.chain(M.t(s * .2, .25, 0), M.rz(-s * .45)), .11, .34, .17, Sh.hex(0x5fae3a), Sh.MAT.plain, 12, 9);
  meshes.corn = mesh(corn.data());
  const chili = new Sh.Builder();
  for (let i = 0; i < 9; i++) { const u = i / 8, k = .25 - u * u * .2; chili.ball(M.t(u * u * .34 - .08, .74 - u * .6, 0), k, k * 1.1, k, Sh.hex(0xe8262c), Sh.MAT.gloss, 14, 10); }
  chili.tube(M.between([-.08, .92, 0], [-.22, 1.14, 0]), .055, .04, 1, Sh.hex(0x3f8f2c), Sh.MAT.plain, 8, true); chili.ball(M.t(-.08, .93, 0), .16, .08, .16, Sh.hex(0x4fa834), Sh.MAT.plain, 12, 8);
  meshes.chili = mesh(chili.data());
  const egg = new Sh.Builder(); egg.ball(M.t(0, .5, 0), .38, .5, .38, Sh.hex(0xffc21a), Sh.MAT.gloss, 22, 16, p => [p[0] * (1 - Math.max(0, p[1]) * .35), p[1], p[2] * (1 - Math.max(0, p[1]) * .35)]);
  meshes.egg = mesh(egg.data());
  /* a little island for the far distance: grass on top, rock tapering away underneath */
  for (const [id, grass, rock] of [['farm', 0x79b83c, 0x9a7458], ['desert', 0xd9a058, 0xb0623c], ['snow', 0xe8f2ff, 0x8795b8], ['volcano', 0x66525c, 0x33252f]]) {
    const isle = new Sh.Builder();
    isle.tube(M.t(0, -.5, 0), 3, 3.1, .5, Sh.hex(grass), Sh.MAT.plain, 11, true, Sh.hex(grass));
    for (const [x, y, z, r, h] of [[0, -1.5, 0, 2.5, 1.5], [.9, -2.3, .4, 1.6, 1.5], [-1.1, -2.1, -.5, 1.5, 1.3], [.1, -3.4, -.2, 1.2, 1.5], [-.2, -4.6, .2, .55, 1]]) isle.ball(M.t(x, y, z), r, h, r, Sh.hex(rock), Sh.MAT.plain, 14, 10);
    for (let i = 0; i < 24; i++) { const q = i / 24 * 6.283; isle.ball(M.t(Math.sin(q) * 2.88, -.2, Math.cos(q) * 2.88), .5, .28, .5, Sh.hex(grass), Sh.MAT.plain, 10, 7); }
    meshes['isle_' + id] = mesh(isle.data());
  }
  const sea = new Sh.Builder(), R3 = B.makeRng(21);
  sea.ball(M.id(), 150, .2, 150, Sh.hex(0xe0480f), Sh.MAT.glow, 48, 8);
  for (let i = 0; i < 260; i++) { const a = R3() * 6.283, r = Math.sqrt(R3()) * 110, k = 1.5 + R3() * 6; sea.ball(M.t(Math.sin(a) * r, .22 + R3() * .04, Math.cos(a) * r), k, .06, k * (.5 + R3() * .6), Sh.hex(i % 5 === 0 ? 0xffb11f : i % 5 === 1 ? 0xff7a12 : i % 2 ? 0x7c1d14 : 0x9c2a12), Sh.MAT.glow, 9, 5); }
  meshes.sea = mesh(sea.data());
  const bomb = new Sh.Builder(), R1 = B.makeRng(9);
  bomb.ball(M.t(0, .5, 0), .4, .5, .4, Sh.hex(0x2d2733), Sh.MAT.gloss, 20, 14);
  for (let i = 0; i < 12; i++) { const a = R1() * 6.283, y = .2 + R1() * .55, k = .39 * Math.sqrt(Math.max(.05, 1 - ((y - .5) / .5) ** 2)); bomb.ball(M.t(Math.sin(a) * k, y, Math.cos(a) * k), .075, .075, .075, Sh.hex(0xff3a2a), Sh.MAT.plain, 8, 6); }
  bomb.tube(M.between([0, .96, 0], [.14, 1.28, 0]), .05, .04, 1, Sh.hex(0xcdb27a), Sh.MAT.plain, 8, true);
  meshes.bomb = mesh(bomb.data());
  const ball = new Sh.Builder(); for (let i = 0, R2 = B.makeRng(6); i < 14; i++) { const v = [R2() - .5, R2() - .5, R2() - .5], l = Math.hypot(...v) || 1; ball.ball(M.t(v[0] / l * .8, v[1] / l * .8, v[2] / l * .8), .36, .36, .36, Sh.hex(0xe4efff), Sh.MAT.plain, 10, 7); } ball.ball(M.id(), 1, 1, 1, Sh.hex(0xf4f9ff), Sh.MAT.plain, 20, 14); meshes.snowball = mesh(ball.data());
}
const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), grounds = {};
function ground(id) {
  if (grounds[id]) return grounds[id];
  B.use(id);
  const top = A.groundTop(), pic = A.paintGround(id), tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return grounds[id] = { island: mesh(A.island(id)), bare: null, top: { vao: buffer(top, 8, [[0, 3, 0], [1, 3, 3], [3, 2, 6]]), count: top.length / 8, tex, ground: true }, pic };
}
/* sudden death: the same island with the fences gone */
function dropFences() {
  const g = ground(B.mapId); g.bare = g.bare || mesh(A.island(B.mapId, true));
  if (staticDraws[0]) staticDraws[0].m = g.bare;
}
/* sky, sun and shade for each map */
const LOOKS = {
  farm: { skyLo: [.80, .95, 1.0], skyHi: [.30, .68, 1.0], sun: [.90, .82, .62], lo: [.76, .60, .52], hi: [.80, .84, .92] },
  desert: { skyLo: [1.0, .90, .70], skyHi: [.36, .68, .98], sun: [1.0, .86, .58], lo: [.84, .58, .46], hi: [.86, .78, .82] },
  snow: { skyLo: [.88, .97, 1.0], skyHi: [.30, .62, 1.0], sun: [.86, .82, .74], lo: [.62, .64, .80], hi: [.70, .80, .98] },
  volcano: { deep: [1, .34, .08], skyLo: [.98, .50, .24], skyHi: [.24, .14, .30], sun: [1.0, .76, .50], lo: [.90, .52, .42], hi: [.82, .68, .80] },
};
let look = LOOKS.farm, staticDraws = [];
const clouds = Array.from({ length: 22 }, (_, i) => { const a = i * 2.4; return [Math.sin(a) * (44 + i % 4 * 7), -12 - (i % 5) * 2.4, Math.cos(a) * (40 + i % 3 * 7), 2.4 + (i % 4)]; });
function loadMap(id) {
  const g = ground(id);
  B.use(id); look = LOOKS[B.mapId];
  staticDraws = [{ m: g.island, model: M.id() }, { m: g.top, model: M.id() }];
  const put = (k, x, z, turn, size) => { if (meshes[k]) staticDraws.push({ m: meshes[k], model: M.chain(M.t(x, 0, z), M.ry(turn || 0), M.s(size || 1, size || 1, size || 1)), kind: k, x, z, size: size || 1 }); };
  for (const [x, z, , , k, turn, size] of B.map.solids) put(k, x, z, turn, size);
  for (const [k, x, z, turn, size] of B.map.decor) put(k, x, z, turn, size);
  /* neighbours floating far off, each with something on it */
  const things = { farm: ['tree', 'windmill', 'tree', 'haybale', 'silo', 'tree'], desert: ['cactus', 'mesa', 'cactus', 'wagon', 'mesa', 'cactus'], volcano: ['mesa', 'rock', 'mesa', 'mine', 'rock', 'mesa'], snow: ['pine', 'igloo', 'pine', 'snowman', 'pine', 'pine'] }[B.mapId];
  things.forEach((k, i) => {
    const a = i / things.length * 6.283 + .5, r = 52 + (i % 3) * 9, y = -6 + (i * 5) % 11, size = 1 + (i % 2) * .45, x = Math.sin(a) * r, z = Math.cos(a) * r;
    staticDraws.push({ m: meshes['isle_' + B.mapId], model: M.chain(M.t(x, y, z), M.ry(i), M.s(size, size, size)), far: true });
    if (meshes[k]) staticDraws.push({ m: meshes[k], model: M.chain(M.t(x, y, z), M.ry(-a), M.s(size * .9, size * .9, size * .9)), far: true });
  });
}

/* where the eyes sit: look straight back into the front of the body */
function frontZ(m, x, y) {
  const d = m.data, s = m.stride; let best = -1e9;
  for (let i = 0; i < d.length; i += s * 3) {
    const ax = d[i], ay = d[i + 1], bx = d[i + s], by = d[i + s + 1], cx = d[i + 2 * s], cy = d[i + 2 * s + 1];
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den;
    if (u < 0 || v < 0 || u + v > 1) continue;
    best = Math.max(best, u * d[i + 2] + v * d[i + s + 2] + (1 - u - v) * d[i + 2 * s + 2]);
  }
  return best < -1e8 ? .36 : best;
}
const BODY = meshes.chicken_body, bh = BODY.box.hi[1], bw = (BODY.box.hi[0] - BODY.box.lo[0]) / 2;
const NEW = !!meshes.chicken_comb;   // the split Tripo chicken: every piece shares one frame, feet on the ground
const RIG = NEW ? { lift: 0, wingX: .265, wingY: .55, wingZ: -.015, wingOut: .1, footX: .165, footZ: .02, eye: [.052, .09, .03] }
  : { lift: .13, wingX: bw * .86, wingY: bh * .54, wingZ: .02, wingOut: 0, footX: .21, footZ: .03, eye: [.062, .092, .038] };
const EYE = NEW ? { x: .122, y: .785 } : { x: bw * .37, y: bh * .69 };
EYE.z = frontZ(BODY, EYE.x, EYE.y) + (NEW ? .004 : 0);
const HATS = { crown: { y: 1.09, w: .44, z: 0 }, wizard: { y: 1.04, w: .8, z: -.02 }, pirate: { y: 1.05, w: .78, z: 0 }, cowboy: { y: 1.04, w: .82, z: 0 }, viking: { y: .96, w: .74, z: -.02 } };

const SHADOW = 2048, shadowTex = gl.createTexture(), shadowFb = gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D, shadowTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.drawBuffers([gl.NONE]);

/* ================= state ================= */
let mode = 'menu';   // menu, count, play, pause
const settings = { skin: 0, hat: 'none', shake: true, fancy: true, skill: 1, chaos: true };
let nemesis = -1;
let G = B.createGame(5), clock = 0, shake = 0, hitStop = 0, kos = 0, zoom = 1, paused = false, started = false;
zoom = 1;
const TINTS = [[1, 1, 1], [1, .80, .30], [.40, .40, .52], [1, .66, .78], [.62, .82, 1]];
/* your colour first; the computer chickens share the rest */
let looks = [], mine = 0;
const tintOf = i => TINTS[(looks[i] || { c: i }).c];
const you = () => G.chickens[mine];
/* your colour and hat from the menu; the others get a hat each */
function dress() {
  const colours = [0, 1, 2, 3, 4].filter(k => k !== settings.skin), hats = ['wizard', 'pirate', 'cowboy', 'viking', 'none'].filter(h => h !== settings.hat).sort(() => Math.random() - .5);
  return [{ c: settings.skin, hat: settings.hat }, ...colours.map((c, i) => ({ c, hat: hats[i] }))];
}
/* the chicken that shows off on the menu, up on the hay */
const hero = { hero: true, i: 0, x: 0, y: 1.36, z: -1, yaw: 0, state: 'idle', move: null, t: 0, landed: false, walk: 0, speed: 0, flash: 0, safe: 0, alive: true, gone: false, koT: 0, roll: 0, vy: 0, cd: {} };
function heroStep(dt) {
  hero.t += dt;
  const beat = (clock % 9);
  const want = beat > 2.6 && beat < 3.3 ? 'squawk' : beat > 5.4 && beat < 6.05 ? 'slap' : beat > 7.4 && beat < 7.75 ? 'peck' : null;
  if (want && hero.move !== want) { hero.state = 'attack'; hero.move = want; hero.t = 0; hero.landed = false; }
  else if (!want && hero.state === 'attack' && hero.t > B.MOVES[hero.move].time) { hero.state = 'idle'; hero.move = null; }
  if (hero.state === 'attack' && hero.t >= B.MOVES[hero.move].hit) hero.landed = true;
  hero.yaw = Math.sin(clock * .12) * .45 + Math.sin(clock * .7) * .12;
}
const MARK = ['#37c84a', '#ffb71f', '#8d6bff', '#ff4f86', '#2f9bff'];
const RGB = MARK.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
const fx = [], nums = [], feet = new Map(), feed = [];
let banner = null, overT = 0, streak = 0, streakT = -9;
const feed_ = (text, col) => { feed.push({ text, col, t: 0 }); if (feed.length > 3) feed.shift(); };
const draws = [];   // solid things: {m, model, tint, flash}
const clear = [];   // see-through effects: {m, model, tint, alpha}
const add = (m, model, tint, flash) => m && draws.push({ m, model, tint, flash });
const ghost = (m, model, tint, alpha) => clear.push({ m, model, tint, alpha });

/* ================= sound ================= */
const Snd = {
  ctx: null, on: !query.has('mute'), last: {},
  start() {
    if (!this.on) return; if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C(); this.out = this.ctx.createGain(); this.out.gain.value = .5; this.out.connect(this.ctx.destination);
    const n = this.ctx.sampleRate; this.nb = this.ctx.createBuffer(1, n, n); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  },
  tone(f0, f1, dur, vol, type, when) {
    const c = this.ctx, t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + .03);
  },
  noise(dur, vol, f0, f1, type, when) {
    const c = this.ctx, t = c.currentTime + (when || 0), s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.nb; s.loop = true; f.type = type || 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1 || f0, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
  },
  cluck(v, base, when) { this.tone(base, base * .55, .08, v, 'sawtooth', when); this.tone(base * 2, base, .06, v * .35, 'square', when); },
  play(name, vol) {
    if (!this.ctx || !this.on || this.duck) return;
    const now = this.ctx.currentTime; if (now - (this.last[name] || -9) < .06) return; this.last[name] = now;
    const v = vol === undefined ? 1 : vol, r = .9 + Math.random() * .2;
    if (name === 'peck') { this.noise(.07, .12 * v, 2500, 900, 'bandpass'); this.cluck(.08 * v, 700 * r); }
    else if (name === 'slap') { this.noise(.24, .25 * v, 400, 2600, 'bandpass', .12); this.cluck(.08 * v, 560 * r); }
    else if (name === 'squawk') { for (let i = 0; i < 3; i++) this.tone(900 * r + i * 130, 420, .32, .11 * v, 'sawtooth', .18 + i * .025); this.noise(.4, .18 * v, 3000, 300, 'lowpass', .2); }
    else if (name === 'hit') { this.tone(240, 70, .16, .35 * v); this.noise(.1, .3 * v, 1800, 300); }
    else if (name === 'hurt') { this.cluck(.13 * v, 820 * r); this.cluck(.1 * v, 900 * r, .09); }
    else if (name === 'jump') this.tone(330, 640, .14, .1 * v, 'triangle');
    else if (name === 'dash') this.noise(.3, .14 * v, 900, 2200, 'bandpass');
    else if (name === 'smash') { this.tone(150, 40, .35, .4 * v); this.noise(.28, .35 * v, 5000, 200); this.tone(1200, 300, .25, .12 * v, 'square'); }
    else if (name === 'thud') this.noise(.16, .3 * v, 500, 90);
    else if (name === 'bonk') this.tone(190, 80, .16, .25 * v);
    else if (name === 'step') this.noise(.04, .05 * v, 900, 500);
    else if (name === 'ko') { this.tone(700, 160, .55, .16 * v, 'triangle'); this.cluck(.1 * v, 500, .1); }
    else if (name === 'fall') this.tone(900, 180, .9, .15 * v, 'sine');
    else if (name === 'spawn') { this.tone(400, 800, .12, .1 * v, 'triangle'); this.tone(600, 1200, .12, .1 * v, 'triangle', .1); }
  },
};

/* ================= effects ================= */
const R = (a, b) => a + Math.random() * (b - a);
function spawn(o) { if (fx.length < 320) fx.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: .5, age: 0, s0: .2, s1: .2, tint: [1, 1, 1], a: 1, mesh: 'puff', rot: 0, vr: 0, solid: false }, o)); }
const dust = (x, z, n, s) => { for (let i = 0; i < n; i++) spawn({ x: x + R(-.25, .25), y: .12, z: z + R(-.25, .25), vx: R(-1.6, 1.6), vy: R(.2, 1.1), vz: R(-1.6, 1.6), drag: 3.5, life: R(.3, .6), s0: s * R(.6, 1), s1: .02, tint: [1, .96, .9], a: .9 }); };
const feathers = (x, y, z, n, tint) => { for (let i = 0; i < n; i++) spawn({ x, y, z, vx: R(-3.5, 3.5), vy: R(1, 4.5), vz: R(-3.5, 3.5), g: 6, drag: 2.5, life: R(.7, 1.4), s0: .17, s1: .12, mesh: 'feather', rot: R(0, 6), vr: R(-9, 9), tint }); };
function handle(e) {
  const me = you();
  const near = Math.max(.15, 1 - Math.hypot(e.x - me.x, e.z - me.z) / 32);
  if (e.type === 'hit') {
    Snd.play('hit', near); Snd.play('hurt', near * .8);
    const big = e.move !== 'peck';
    spawn({ x: e.x, y: e.y + .8, z: e.z, life: .16, s0: .15, s1: big ? .85 : .5, tint: [1, .97, .7], a: .85 });
    for (let i = 0; i < (big ? 7 : 3); i++) spawn({ x: e.x, y: e.y + 1, z: e.z, vx: R(-4, 4), vy: R(1.5, 4), vz: R(-4, 4), g: 9, drag: 1.5, life: R(.35, .6), s0: big ? .2 : .14, s1: .05, mesh: 'star', rot: R(0, 6), vr: R(-8, 8) });
    feathers(e.x, e.y + .7, e.z, big ? 10 : 4, tintOf(e.who));
    nums.push({ x: e.x, y: e.y + 1.7, z: e.z, t: 0, text: '+' + e.dmg + '%', col: e.who === mine ? '#ff5a4a' : big ? '#ffd128' : '#fff' });
    if (e.big) { Snd.play('smash', near); spawn({ x: e.x, y: e.y + .9, z: e.z, life: .3, s0: .4, s1: 2.6, mesh: 'ring', tint: [1, .85, .3], a: .95 }); if (mode === 'play' && (e.by === mine || e.who === mine)) { hitStop = .14; if (settings.shake) shake = .5; } }
    if (mode === 'play' && (e.by === mine || e.who === mine)) { hitStop = big ? .09 : .04; if (settings.shake) shake = Math.max(shake, big ? .32 : .12); if (window.Pad) window.Pad.rumble(big, e.who === mine); }
  } else if (e.type === 'peck' || e.type === 'slap' || e.type === 'squawk' || e.type === 'jump' || e.type === 'dash') {
    Snd.play(e.type, near); if (e.type === 'jump' || e.type === 'dash') dust(e.x, e.z, 6, .22);
  } else if (e.type === 'thud' || e.type === 'bonk') { Snd.play(e.type, near); dust(e.x, e.z, 8, .3); }
  else if (e.type === 'flap') { Snd.play('jump', near); Snd.play('hurt', near * .5); feathers(e.x, e.y + .6, e.z, 6, tintOf(e.who)); spawn({ x: e.x, y: e.y + .1, z: e.z, life: .3, s0: .4, s1: 1.2, mesh: 'ring', tint: [1, 1, 1], a: .8 }); }
  else if (e.type === 'fall') {
    Snd.play('fall', near); Snd.play('ko', near); if (e.by === mine && e.who !== mine) kos++;
    /* feathers pop up over the edge where they went */
    const r = Math.hypot(e.x, e.z) || 1, k = Math.min(1, (B.R + 2) / r);
    if (B.mapId === 'volcano') for (let i = 0; i < 26; i++) spawn({ x: e.x * k, y: -6, z: e.z * k, vx: R(-4, 4), vy: R(7, 17), vz: R(-4, 4), g: 18, life: R(.8, 1.4), s0: R(.3, .7), s1: .05, tint: [1, R(.25, .8), .05] });
    feathers(e.x * k, 1, e.z * k, 22, tintOf(e.who));
    const who = (c => c === mine ? 'YOU' : G.chickens[c].name);
    if (e.by === mine && e.who !== mine && mode === 'play') {          // you did that: make a moment of it
      streak = clock - streakT < 6 ? streak + 1 : 1; streakT = clock; hitStop = .3; if (settings.shake) shake = .45;
      banner = { text: streak > 2 ? 'TRIPLE CLUCK!' : streak > 1 ? 'DOUBLE CLUCK!' : who(e.who).toUpperCase() + ' GOT CLUCKED!', sub: '', t: .5 };
      for (let i = 0; i < 20; i++) spawn({ x: e.x * k, y: 1.2, z: e.z * k, vx: R(-7, 7), vy: R(2, 10), vz: R(-7, 7), g: 12, life: R(.6, 1.2), s0: .4, s1: .08, mesh: 'star', rot: R(0, 6), vr: R(-9, 9) });
    }
    feed_(e.by >= 0 ? who(e.by) + (e.by === mine ? ' KNOCKED OFF ' : ' KNOCKED OFF ') + who(e.who) + '!' : who(e.who) + (e.who === mine ? ' FELL!' : ' FELL!'), e.by === mine ? '#6ee7ff' : e.who === mine ? '#ff5a4a' : '#fff');
    if (e.who === mine && e.by >= 0) nemesis = e.by;
    else if (e.by === mine && e.who === nemesis) { nemesis = -1; banner = { text: 'REVENGE!', sub: '', t: .5 }; }
  } else if (e.type === 'pick') {
    Snd.play('spawn', near);
    nums.push({ x: e.x, y: e.y + 2.2, z: e.z, t: -.5, small: e.who !== mine, text: e.kind === 'corn' ? '-35%' : e.kind === 'chili' ? 'SPICY!' : e.kind === 'crown' ? 'GIANT!' : 'EGGSPLOSION!', col: e.kind === 'corn' ? '#6dff74' : e.kind === 'chili' ? '#ff6a3a' : '#ffd128' });
    if (e.kind === 'crown') { Snd.play('smash', near); feed_((e.who === mine ? 'YOU ARE' : G.chickens[e.who].name.toUpperCase() + ' IS') + ' A GIANT!', '#ffd128'); }
    if (e.kind === 'egg') { Snd.play('smash', near); feathers(e.x, e.y + .8, e.z, 24, [1, .85, .2]); for (let i = 0; i < 3; i++) spawn({ x: e.x, y: .15 + i * .3, z: e.z, age: -i * .06, life: .45, s0: .6, s1: 5.5 - i, mesh: 'ring', tint: [1, .85, .25], a: .95 }); if (settings.shake && near > .6) shake = .45; }
    else feathers(e.x, e.y + .8, e.z, 8, e.kind === 'corn' ? [.6, 1, .4] : [1, .45, .2]);
  } else if (e.type === 'lay') Snd.play('jump', near);
  else if (e.type === 'boom') {
    Snd.play('smash', near); dust(e.x, e.z, 14, .45); feathers(e.x, .6, e.z, 10, [1, .97, .85]);
    spawn({ x: e.x, y: .1, z: e.z, life: .35, s0: .5, s1: B.MOVES.egg.range, mesh: 'ring', tint: [1, .8, .2], a: .95 });
    spawn({ x: e.x, y: .6, z: e.z, life: .18, s0: .3, s1: 1.5, tint: [1, .9, .4], a: .9 });
    for (let i = 0; i < 9; i++) spawn({ x: e.x, y: .4, z: e.z, vx: R(-6, 6), vy: R(2, 7), vz: R(-6, 6), g: 15, life: R(.4, .8), s0: .18, s1: .06, tint: i % 2 ? [1, .75, .1] : [1, 1, .95] });
  } else if (e.type === 'crown') { Snd.play('spawn', 1); feed_('THE GOLDEN CROWN IS DOWN!', '#ffd128'); }
  else if (e.type === 'out') feed_((e.who === mine ? 'YOU ARE' : G.chickens[e.who].name.toUpperCase() + ' IS') + ' OUT!', '#ffd128');
  else if (e.type === 'sudden') { Snd.play('squawk', 1); banner = { text: 'SUDDEN DEATH!', sub: 'The fences are gone', t: 0 }; }
  else if (e.type === 'win') { Snd.play('spawn', 1); banner = { text: e.who === mine ? 'YOU WIN!' : e.who >= 0 ? G.chickens[e.who].name.toUpperCase() + ' WINS!' : 'DRAW!', sub: '', t: 0 }; }
  else if (e.type === 'spawn') { Snd.play('spawn', near); spawn({ x: e.x, y: .05, z: e.z, life: .8, s0: 1.4, s1: .5, mesh: 'ring', tint: [1, .95, .5], a: .9 }); }
  else if (e.type === 'combo') { Snd.play('bonk', near); if (e.by === mine) nums.push({ x: e.x, y: e.y + 2.4, z: e.z, t: 0, text: 'COMBO!', col: '#6ee7ff' }); }
  else if (e.type === 'crash') {
    Snd.play('thud', near); dust(e.x, e.z, 26, .6);
    if (e.fire) { Snd.play('smash', near); for (let i = 0; i < 18; i++) spawn({ x: e.x, y: .4, z: e.z, vx: R(-6, 6), vy: R(2, 8), vz: R(-6, 6), g: 15, life: R(.5, 1), s0: .3, s1: .05, tint: [1, R(.3, .8), .05] }); spawn({ x: e.x, y: .08, z: e.z, life: .4, s0: .5, s1: 2.2, mesh: 'ring', tint: [1, .55, .1], a: .95 }); if (mode === 'play' && settings.shake && near > .6) shake = Math.max(shake, .25); return; }
    spawn({ x: e.x, y: .08, z: e.z, life: .4, s0: .5, s1: 2.4, mesh: 'ring', tint: [1, 1, 1], a: .9 });
    for (let i = 0; i < 16; i++) spawn({ x: e.x, y: .4, z: e.z, vx: R(-6, 6), vy: R(2, 7), vz: R(-6, 6), g: 16, life: R(.5, 1), s0: .22, s1: .05, tint: [.94, .97, 1] });
    if (mode === 'play' && settings.shake && near > .6) shake = Math.max(shake, .25);
  }
}
/* effects that belong to an attack, timed to the moment it lands */
const fired = new WeakMap();
function moveEffects(c) {
  if (c.state !== 'attack') { fired.delete(c); return; }
  if (!c.landed || fired.get(c) === c.move) return;
  fired.set(c, c.move);
  if (c.move === 'slap') spawn({ x: c.x, y: .75, z: c.z, life: .24, s0: 1.7, s1: 2.35, mesh: 'swoosh', rot: c.yaw, vr: 7, tint: [1, .93, .45], a: .92 });
  else if (c.move === 'peck') spawn({ x: c.x + Math.sin(c.yaw) * 1.25, y: .6, z: c.z + Math.cos(c.yaw) * 1.25, life: .13, s0: .12, s1: .4, tint: [1, 1, .85], a: .8 });
  else if (c.move === 'squawk') {
    for (let i = 0; i < 3; i++) spawn({ x: c.x, y: .12 + i * .3, z: c.z, age: -i * .07, life: .4, s0: .5, s1: B.MOVES.squawk.range - i * .4, mesh: 'ring', tint: i ? [1, .9, .35] : [1, 1, 1], a: .95 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; spawn({ x: c.x + Math.sin(a) * .8, y: 1, z: c.z + Math.cos(a) * .8, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, drag: 5, life: .32, s0: .34, s1: .05, mesh: 'feather', rot: a, tint: [1, .85, .15] }); }
    if (c.i === mine && mode === 'play' && settings.shake) shake = Math.max(shake, .25);
  }
}

/* ================= chickens ================= */
const ease = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const FOOT = RIG.lift, SIZE = 1.45;   // how big a chicken is drawn   // how big a chicken is drawn
function drawChicken(c) {
  if (c.gone) return;
  const t = clock + c.i * 1.7, tint = tintOf(c.i), flash = c.flash > .1 ? .4 : c.safe > .6 && Math.sin(clock * 22) > .4 ? .45 : 0;
  const run = Math.min(1, c.speed / 4), ph = c.walk;
  /* pose: pitch/roll/yaw of the whole body about a middle point, plus pieces */
  let pitch = 0, roll = 0, yawOff = 0, lift = 0, squash = 0, fwd = 0;
  const wing = { lz: .18, lx: 0, rz: .18, rx: 0 };   // z = out from the side, x = swing forward(-)/back(+)
  const foot = [[-RIG.footX, 0, RIG.footZ, 0], [RIG.footX, 0, RIG.footZ, 0]];
  let face = Math.sin(t * .9) > .985 ? 'blink' : 'open';
  if (c.state === 'idle') { squash = Math.sin(t * 3) * .018; roll = Math.sin(t * 1.5) * .025; wing.lz = wing.rz = .18 + Math.sin(t * 3) * .05; }
  if (c.state === 'run') {
    pitch = .17 * run; roll = Math.sin(ph) * .13; lift = Math.abs(Math.sin(ph)) * .11;
    for (let s = 0; s < 2; s++) {
      const cyc = (((ph + s * Math.PI) / 6.283) % 1 + 1) % 1;
      if (cyc < .5) foot[s][2] += .26 - cyc * 1.04;
      else { const u = (cyc - .5) * 2; foot[s][2] += -.26 + u * .52; foot[s][1] = Math.sin(u * Math.PI) * .22; foot[s][3] = -Math.cos(u * Math.PI) * .35; }
    }
    wing.lx = Math.sin(ph) * .7; wing.rx = -Math.sin(ph) * .7; wing.lz = wing.rz = .34;
  }
  if (G.over && !c.hero && c.i === G.winner && c.alive && c.state !== 'fly') {   // victory dance
    const b = Math.abs(Math.sin(clock * 7)); lift = b * .5; squash = (b - .5) * .16; yawOff = Math.sin(clock * 3.5) * 1.1;
    wing.lz = wing.rz = 1.6 + Math.sin(clock * 14) * .7; roll = Math.sin(clock * 7) * .14; face = 'happy';
    yawOff = Math.atan2(cam.eye[0] - c.x, cam.eye[2] - c.z) - c.yaw + Math.sin(clock * 3.5) * .45;
    if (Math.random() < .25) spawn({ x: c.x + R(-1.5, 1.5), y: R(2, 3.5), z: c.z + R(-1.5, 1.5), vy: -.5, g: 3, life: R(.7, 1.2), s0: .2, s1: .1, mesh: 'star', rot: R(0, 6), vr: R(-6, 6), tint: RGB[(Math.random() * 5) | 0] });
  }
  const airborne = !c.hero && c.y > .05 && (c.state === 'idle' || c.state === 'run');
  if (airborne) { const f = Math.sin(clock * 26); wing.lz = wing.rz = 1.5 + f * .55; pitch = c.vy > 0 ? -.12 : .14; roll = 0; lift = 0; squash = c.vy > 0 ? .09 : -.02; for (const f2 of foot) { f2[1] = .14; f2[2] = .03; f2[3] = .45; } }
  if (c.state === 'attack' && c.move === 'peck') {
    const back = ease(c.t, 0, .1) * (1 - ease(c.t, .1, .14)), lunge = ease(c.t, .09, .14) * (1 - ease(c.t, .18, .34));
    pitch = -.35 * back + 1.05 * lunge; fwd = .42 * lunge - .08 * back; wing.lx = wing.rx = .9 * lunge; wing.lz = wing.rz = .5; face = lunge > .3 ? 'strain' : face; squash = .06 * lunge;
  }
  if (c.state === 'attack' && c.move === 'slap') {
    const wind = ease(c.t, 0, .2), swing = ease(c.t, .2, .34), back = ease(c.t, .4, .62);
    yawOff = (-1.25 * wind + 2.75 * swing) * (1 - back);
    wing.rz = .2 + 1.4 * wind * (1 - back); wing.rx = (1.0 * wind - 2.3 * swing) * (1 - back); wing.lz = .6 + .5 * wind * (1 - back);
    pitch = .18 * swing * (1 - back); squash = -.08 * wind * (1 - swing); face = c.hero ? 'happy' : 'strain';
  }
  if (c.state === 'attack' && c.move === 'squawk') {
    const crouch = ease(c.t, 0, .18) * (1 - ease(c.t, .18, .26)), yell = ease(c.t, .18, .26) * (1 - ease(c.t, .48, .66));
    squash = -.2 * crouch + .17 * yell; wing.lz = wing.rz = .18 + 1.9 * yell - .1 * crouch; pitch = .2 * crouch - .28 * yell;
    roll = Math.sin(clock * 70) * .06 * yell; face = yell > .3 ? (c.hero ? 'happy' : 'strain') : face;
  }
  if (c.state === 'dash') {
    const k = ease(c.t, 0, .08) * (1 - ease(c.t, .26, .34));
    pitch = 1.42 * k; wing.lz = wing.rz = .2 + 1.1 * k; wing.lx = wing.rx = .9 * k; face = 'strain';
    for (const f2 of foot) { f2[2] = -.3 * k; f2[1] = .12 * k; f2[3] = 1.0 * k; }
  }
  if (c.state === 'fly') {
    const f = Math.sin(clock * 30); wing.lz = 1.4 + f * .8; wing.rz = 1.4 - f * .8; face = 'hurt';
    if (c.move === 'slap') { pitch = -c.roll; roll = Math.sin(c.roll * .7) * .5; } else { pitch = -.4; roll = Math.sin(clock * 18) * .18; }
    for (let s = 0; s < 2; s++) { foot[s][1] = .16 + Math.sin(clock * 20 + s * 3) * .12; foot[s][2] = .1 + Math.cos(clock * 17 + s * 3) * .18; }
  }
  if (c.state === 'getup') { const u = 1 - ease(c.t, .08, .42); pitch = -1.45 * u; face = u > .5 ? 'hurt' : 'open'; wing.lz = wing.rz = .2 + u * 1.2; squash = Math.sin(ease(c.t, .3, .45) * Math.PI) * .12; }
  if (c.state === 'ko' || (!c.alive && c.y < -.5)) {
    face = 'ko'; const u = ease(c.koT, 0, .35);
    pitch = -1.52 * u; roll = 0; wing.lz = wing.rz = 1.5; lift = 0;
    for (let s = 0; s < 2; s++) { foot[s][1] = .1 + Math.sin(clock * 9 + s * 3) * .07 * Math.max(0, 1 - c.koT); foot[s][2] = .12; foot[s][3] = -.4; }
  }

  const mid = .65;
  const shrink = c.state === 'ko' && c.koT > 1.35 ? Math.max(.05, 1 - (c.koT - 1.35) / .35) : 1;
  const big = shrink * SIZE * (c.giant > 0 ? 1.5 : 1);
  let root = M.chain(M.t(c.x, c.y + lift, c.z), M.ry(c.yaw + yawOff), M.t(0, 0, fwd), M.s(big, big, big), M.t(0, mid, 0), M.rx(pitch), M.rz(roll), M.t(0, -mid, 0));
  /* nothing may sink into the ground: lift the whole bird by its lowest point */
  if (B.onLand(c.x, c.z) && c.y >= 0 && Math.abs(pitch) + Math.abs(roll) > .05) {
    let low = 1e9;
    const hw = bw * .92, hz = (BODY.box.hi[2] - BODY.box.lo[2]) / 2;
    for (const p of [[0, FOOT + bh - .05, 0], [0, FOOT + bh * .6, hz], [0, FOOT + bh * .6, -hz], [0, FOOT + .08, hz * .6], [0, FOOT + .08, -hz * .6], [0, FOOT, 0], [hw, FOOT + bh * .45, 0], [-hw, FOOT + bh * .45, 0]]) low = Math.min(low, M.point(root, p)[1]);
    if (low < 0) root = M.chain(M.t(0, -low, 0), root);
  }
  const body = M.chain(root, M.t(0, FOOT, 0), M.s(1 - squash * .5, 1 + squash, 1 - squash * .5));
  add(meshes.chicken_body, body, tint, flash);
  const style = c.hero ? { hat: settings.hat } : looks[c.i] || { hat: 'none' }, hat = HATS[style.hat] && meshes['hat_' + style.hat];
  if (hat) { const h = HATS[style.hat]; add(hat, M.chain(body, M.t(0, h.y, h.z), M.s(h.w, h.w, h.w)), [1, 1, 1], flash); }
  else if (NEW) add(meshes.chicken_comb, body, [1, 1, 1], flash);
  for (const s of [-1, 1]) {   // wings: -1 is the chicken's right (screen left when facing you)
    const out = s < 0 ? wing.rz : wing.lz, swing = s < 0 ? wing.rx : wing.lx;
    add(meshes.chicken_wing, M.chain(body, M.t(s * RIG.wingX, RIG.wingY, RIG.wingZ), M.rx(swing), M.rz(s * (out + RIG.wingOut)), M.s(s, 1, 1)), tint, flash);
  }
  for (let s = 0; s < 2; s++) {
    const [x, y, z, tip] = foot[s];
    add(meshes.chicken_foot, M.chain(root, M.t(x, y, z), M.rx(tip)), [1, 1, 1], flash);
  }
  /* face */
  for (const s of [-1, 1]) {
    const at = M.chain(body, M.t(s * EYE.x, EYE.y, EYE.z), M.ry(s * .36));
    if (face === 'open') { add(meshes.dot, M.chain(at, M.s(...RIG.eye)), [1, 1, 1], flash); add(meshes.glint, M.chain(at, M.t(-.014, .032, RIG.eye[2] * .95), M.s(.019, .024, .009)), [1, 1, 1], 0); add(meshes.glint, M.chain(at, M.t(.018, -.03, RIG.eye[2] * .9), M.s(.009, .01, .007)), [1, 1, 1], 0); }
    else if (face === 'happy') for (const r of [-1, 1]) add(meshes.bar, M.chain(at, M.t(r * .029, 0, .03), M.rz(-r * .7), M.s(.082, .032, .032)), [1, 1, 1], flash);
    else if (face === 'blink') add(meshes.bar, M.chain(at, M.t(0, 0, .02), M.s(.12, .03, .03)), [1, 1, 1], flash);
    else if (face === 'ko') for (const r of [-.75, .75]) add(meshes.bar, M.chain(at, M.t(0, 0, .026), M.rz(r), M.s(.16, .036, .036)), [1, 1, 1], flash);
    else for (const r of [-1, 1]) add(meshes.bar, M.chain(at, M.t(0, r * .03 * (face === 'strain' ? .8 : 1), .026), M.rz(r * s * .48), M.s(.125, .034, .034)), [1, 1, 1], flash);   // > <
  }
  /* soft contact shadow */
  if (!c.hero && B.onLand(c.x, c.z) && c.y >= 0 && c.y < 5) ghost(meshes.shadow, M.chain(M.t(c.x, .03, c.z), M.s(.62 - Math.min(.3, c.y * .08), 1, .62 - Math.min(.3, c.y * .08))), [0, 0, 0], .2);
  if (c.safe > .6 && c.state !== 'ko') ghost(meshes.ring, M.chain(M.t(c.x, .06, c.z), M.s(.8, 1, .8)), [1, .95, .45], .7);
  if (c.alive && !c.hero && mode !== 'menu' && c.y >= 0 && B.onLand(c.x, c.z)) { const me_ = c.i === mine, k = (me_ ? .82 : .7) * (c.giant > 0 ? 1.5 : 1); ghost(meshes.ring, M.chain(M.t(c.x, .045 + c.i * .002, c.z), M.s(k, 1, k)), RGB[c.i], me_ ? .95 : .6); }
  if (c.alive && !c.hero && c.pct >= 100 && Math.random() < Math.min(.35, c.pct / 600)) spawn({ x: c.x + R(-.2, .2), y: c.y + 1.9, z: c.z + R(-.2, .2), vy: R(.8, 1.6), life: .6, s0: .14, s1: .3, tint: [.45, .42, .48], a: .45 });
  if (c.giant > 0 && c.alive && Math.random() < .3) spawn({ x: c.x + R(-.8, .8), y: c.y + R(.3, 2.4), z: c.z + R(-.8, .8), vy: 1.2, life: .45, s0: .16, s1: .02, mesh: 'star', rot: R(0, 6), tint: [1, .9, .3] });
  if (c.hot > 0 && c.alive && Math.random() < .55) spawn({ x: c.x + R(-.4, .4), y: c.y + R(.2, 1.2), z: c.z + R(-.4, .4), vy: R(1.2, 2.6), life: R(.25, .5), s0: .2, s1: .02, tint: Math.random() < .5 ? [1, .35, .1] : [1, .8, .15], a: .85 });
  /* a launched chicken leaves a trail */
  if (c.state === 'fly' && c.speed > 11 && Math.random() < .7) spawn({ x: c.x, y: c.y + .7, z: c.z, life: .35, s0: .38, s1: .04, tint: c.speed > 18 ? [1, .55, .25] : [1, 1, 1], a: .75 });
  /* kicked up dust */
  if (c.y === 0 && c.alive) {
    const n = Math.floor(ph / Math.PI);
    if (c.state === 'run' && feet.get(c) !== n) { feet.set(c, n); if (c.speed > 2) { dust(c.x - Math.sin(c.yaw) * .35, c.z - Math.cos(c.yaw) * .35, 2, .18); if (c.i === mine) Snd.play('step'); } }
    if (c.state === 'dash' && Math.random() < .5) dust(c.x - Math.sin(c.yaw) * .5, c.z - Math.cos(c.yaw) * .5, 2, .28);
  }
}

/* ================= world ================= */
function buildDraws() {
  draws.length = 0; clear.length = 0;
  for (const d of staticDraws) {
    add(d.m, d.model, [1, 1, 1], 0);
    if (d.kind === 'windmill' && meshes.windmill_blades) add(meshes.windmill_blades, M.chain(M.t(d.x, (meshes.windmill.tex ? 4.05 : meshes.windmill.box.hi[1] * .82) * d.size, d.z + .55 * d.size), M.rz(clock * .9), M.s(d.size, d.size, d.size)), [1, 1, 1], 0);
  }
  if (B.mapId === 'volcano') add(meshes.sea, M.chain(M.t(0, -17 + Math.sin(clock * .5) * .25, 0), M.ry(clock * .006)), [1, 1, 1], 0);
  else for (const [x, y, z, k] of clouds) add(meshes.cloud, M.chain(M.t(x + Math.sin(clock * .05 + z) * 2, y, z), M.s(k * 1.15, k * .5, k)), [1, 1, 1], 0);
  for (const c of G.chickens) drawChicken(c);
  if (mode === 'menu') drawChicken(hero);
  for (const it of G.items || []) {
    const drop = Math.max(0, 1 - it.t / .7), y = .18 + drop * drop * 9 + (drop ? 0 : Math.abs(Math.sin(clock * 3)) * .22);
    const show = it.t < B.ITEM_LIFE - 3 || Math.sin(clock * 16) > -.3;
    const model = it.kind === 'crown' ? meshes.hat_crown || meshes.egg : meshes[it.kind], size = it.kind === 'crown' ? 1.5 : 1.15;
    if (show) add(model, M.chain(M.t(it.x, y + (it.kind === 'crown' ? .35 : 0), it.z), M.ry(clock * 2), M.s(size, size, size)), [1, 1, 1], 0);
    if (it.kind === 'crown' && Math.random() < .3) spawn({ x: it.x + R(-.9, .9), y: R(.3, 2), z: it.z + R(-.9, .9), vy: 1, life: .6, s0: .18, s1: .02, mesh: 'star', rot: R(0, 6), tint: [1, .92, .4] });
    ghost(meshes.shadow, M.chain(M.t(it.x, .04, it.z), M.s(.5, 1, .5)), [0, 0, 0], .22);
    ghost(meshes.ring, M.chain(M.t(it.x, .06, it.z), M.s(.85 + Math.sin(clock * 5) * .08, 1, .85 + Math.sin(clock * 5) * .08)), it.kind === 'corn' ? [.5, 1, .4] : it.kind === 'chili' ? [1, .35, .2] : [1, .85, .2], .85);
    if (it.kind === 'crown') ghost(meshes.ring, M.chain(M.t(it.x, .07, it.z), M.s(1.4 + Math.sin(clock * 4) * .2, 1, 1.4 + Math.sin(clock * 4) * .2)), [1, .9, .3], .7);
    if (it.kind === 'egg' && Math.random() < .12) spawn({ x: it.x + R(-.5, .5), y: R(.4, 1.3), z: it.z + R(-.5, .5), vy: .8, life: .5, s0: .12, s1: .02, mesh: 'star', rot: R(0, 6), tint: [1, .95, .4] });
  }
  for (const c of G.chickens) if (c.out && !G.over && (c.i === mine || window.Net && window.Net.role)) {
    const y = .85 + Math.sin(clock * 3 + c.i) * .18, root = M.chain(M.t(c.gx, y, c.gz), M.ry(c.i === mine ? follow.yaw : clock), M.s(1.2, 1.2, 1.2));
    ghost(meshes.chicken_body, root, [.85, .95, 1], .72);
    for (let i = 0; i < 4; i++) ghost(meshes.puff, M.chain(M.t(c.gx, .15 + i * .2, c.gz), M.s(.055, .055, .055)), [1, 1, 1], .8);
    if (c.boo <= 0) ghost(meshes.bomb, M.chain(M.t(c.gx, .05, c.gz), M.s(.45, .45, .45)), [1, 1, 1], .6);
    for (const s of [-1, 1]) ghost(meshes.chicken_wing, M.chain(root, M.t(s * RIG.wingX, RIG.wingY, RIG.wingZ), M.rz(s * (1.2 + Math.sin(clock * 8) * .4)), M.s(s, 1, 1)), [.85, .95, 1], .65);
    ghost(meshes.ring, M.chain(M.t(c.gx, .08, c.gz), M.s(c.boo > 0 ? .6 : 1.1, 1, c.boo > 0 ? .6 : 1.1)), RGB[c.i], c.boo > 0 ? .4 : .9);
  }
  for (const e of G.eggs || []) {          // it wobbles faster and faster before it goes
    const hurry = e.t > 1.5, wob = Math.sin(clock * (hurry ? 38 : 14)) * (hurry ? .22 : .08);
    add(meshes.bomb, M.chain(M.t(e.x, 0, e.z), M.rz(wob), M.s(.75, .75, .75)), [1, 1, 1], hurry && Math.sin(clock * 30) > 0 ? .5 : 0);
    if (Math.random() < .5) spawn({ x: e.x + .1, y: .98, z: e.z, vx: R(-1, 1), vy: R(.5, 2), vz: R(-1, 1), g: 5, life: .25, s0: .1, s1: .02, tint: [1, R(.5, .95), .1] });
    ghost(meshes.ring, M.chain(M.t(e.x, .055, e.z), M.s(.75, 1, .75)), RGB[e.by], .8);
  }
  for (const h of G.haz || []) {
    if (h.kind === 'fire') {
      const u = Math.min(1, h.t / 1.15), y = 1 + (1 - u * u) * 15, x = h.x + (1 - u) * 5;
      ghost(meshes.shadow, M.chain(M.t(h.x, .045, h.z), M.s(h.r * u, 1, h.r * u)), [.5, .12, 0], .4);
      ghost(meshes.ring, M.chain(M.t(h.x, .07, h.z), M.s(h.r, 1, h.r)), [1, .5, .1], .55 + .35 * Math.sin(clock * 18));
      ghost(meshes.puff, M.chain(M.t(x, y, h.z), M.s(.85, .85, .85)), [1, .45, .08], .92); ghost(meshes.puff, M.chain(M.t(x, y, h.z), M.s(.5, .5, .5)), [1, .9, .35], 1);
      spawn({ x: x + R(-.3, .3), y: y + R(0, .5), z: h.z + R(-.3, .3), vy: R(.5, 2), life: .4, s0: .5, s1: .05, tint: [1, R(.3, .7), .05], a: .8 });
      continue;
    }
    if (h.kind === 'weed') {
      const hop = .8 + Math.abs(Math.sin(h.t * 6)) * .35;
      add(meshes.weed, M.chain(M.t(h.x, hop, h.z), M.ry(Math.atan2(h.vx, h.vz)), M.rx(h.t * 9)), [1, 1, 1], 0);
      ghost(meshes.shadow, M.chain(M.t(h.x, .04, h.z), M.s(.8, 1, .8)), [0, 0, 0], .2);
    } else {
      const u = Math.min(1, h.t / 1.15);
      ghost(meshes.shadow, M.chain(M.t(h.x, .045, h.z), M.s(h.r * u, 1, h.r * u)), [.35, .1, .1], .3);
      ghost(meshes.ring, M.chain(M.t(h.x, .07, h.z), M.s(h.r, 1, h.r)), [1, .25, .2], .55 + .35 * Math.sin(clock * 18));
      const at = M.chain(M.t(h.x, 1.1 + (1 - u * u) * 14, h.z), M.rx(h.t * 4), M.s(1.15, 1.15, 1.15));
      if (Math.hypot(h.x - you().x, h.z - you().z) < 3) ghost(meshes.snowball, at, [.92, .95, 1], .45); else add(meshes.snowball, at, [1, 1, 1], 0);   // never hide your own chicken
    }
  }
  for (const p of fx) {
    if (p.age < 0) continue;
    const u = p.age / p.life, k = p.s0 + (p.s1 - p.s0) * u;
    const flat = p.mesh === 'ring' || p.mesh === 'swoosh';
    const model = M.chain(M.t(p.x, p.y, p.z), M.ry(p.rot), flat ? M.s(k, 1, k) : M.s(k, k, k), p.mesh === 'star' ? M.rx(.8) : M.id());
    ghost(meshes[p.mesh], model, p.tint, p.a * Math.min(1, (1 - u) * 1.8));
  }
}

/* ================= camera ================= */
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function lookAt(eye, at) {
  const f = norm([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  return { m: [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1], f, r, u };
}
const NEAR = .4, FAR = 260, ZA = (FAR + NEAR) / (NEAR - FAR), ZB = 2 * FAR * NEAR / (NEAR - FAR);
const follow = { yaw: Math.PI, pitch: .6, dist: 11, far: 1, x: 0, y: 1.6, z: 12, looked: 0 };
const cam = { eye: [0, 12, 24], at: [0, 1, 0], view: null, vp: null, t: 1.8, asp: 1.6 };
function aim(eye, at, fov) {
  const asp = canvas.width / canvas.height, t = 1 / Math.tan(fov / 2);
  cam.eye = eye; cam.at = at; cam.t = t; cam.asp = asp;
  cam.view = lookAt(eye, at);
  cam.vp = M.mul([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, ZA, -1, 0, 0, ZB, 0], cam.view.m);
}
/* turn the camera by hand (mouse or right stick) */
function turn(dx, dy) { follow.yaw -= dx; follow.pitch = Math.max(.2, Math.min(1.1, follow.pitch + dy)); follow.looked = clock; }
function updateCamera(dt) {
  const me = you(), asp = canvas.width / canvas.height;
  if (mode === 'menu') {   // swing round the champion; the buttons sit on the left
    const a = Math.sin(clock * .12) * .5, dist = asp < 1.2 ? 15 : 10.5, side = asp < 1.2 ? 0 : 2.5;
    const at = [hero.x - Math.cos(a) * side, asp < 1.2 ? .4 : 2.35, hero.z + Math.sin(a) * side];
    aim([at[0] + Math.sin(a) * dist, (asp < 1.2 ? 6.2 : 5.2) + Math.sin(clock * .23) * .3, at[2] + Math.cos(a) * dist], at, 30 * Math.PI / 180);
    return;
  }
  if (mode === 'result' || G.over && mode === 'play' && G.chickens[G.winner] && G.chickens[G.winner].alive) {   // circle the champion
    const w = G.chickens[G.winner], x = w && w.alive ? w.x : 0, z = w && w.alive ? w.z : 0, a = clock * .35;
    const side = mode === 'result' && asp >= 1.2 ? -2.9 : 0, dist = 7.5, at = [x + Math.cos(a) * side, 1.4, z - Math.sin(a) * side];
    if (Math.random() < .8) spawn({ x: x + R(-4, 4), y: R(3, 6), z: z + R(-4, 4), vx: R(-.5, .5), vy: -1.2, g: .5, life: R(1.5, 2.5), s0: .16, s1: .14, mesh: 'feather', rot: R(0, 6), vr: R(-7, 7), tint: RGB[(Math.random() * 5) | 0] });
    const eye = [at[0] + Math.sin(a) * dist, 4.2, at[2] + Math.cos(a) * dist], k = 1 - Math.exp(-dt * 4);
    aim(cam.eye.map((v, i) => v + (eye[i] - v) * k), cam.at.map((v, i) => v + (at[i] - v) * k), 44 * Math.PI / 180);
    return;
  }
  const pd = window.Pad;
  if (pd && mode === 'play' && (pd.rx || pd.ry)) turn(pd.rx * 3 * dt, pd.ry * 1.8 * dt);
  /* when you walk and have not been steering, the camera swings round behind you */
  if (me.alive && me.state === 'run' && clock - follow.looked > 1.4) {
    const d = Math.atan2(Math.sin(me.yaw - follow.yaw), Math.cos(me.yaw - follow.yaw));
    if (Math.abs(d) < 2.3) follow.yaw += d * (1 - Math.exp(-dt * 1.3));
  }
  const k = 1 - Math.exp(-dt * 14);
  const who = me.out && !G.over ? { alive: true, i: -2, x: me.gx, z: me.gz } : me;
  if (who !== me) { follow.x += (who.x - follow.x) * k; follow.z += (who.z - follow.z) * k; follow.y += (1.9 - follow.y) * k; }
  if (me.alive) { follow.x += (me.x - follow.x) * k; follow.z += (me.z - follow.z) * k; follow.y += (1.9 + Math.max(0, Math.min(3, me.y)) - follow.y) * (1 - Math.exp(-dt * 8)); }
  /* knocked off or out: pull right back and look over the island */
  let wide = 1;
  if (!me.alive && who === me) {
    const slow = 1 - Math.exp(-dt * 4), t = who !== me && who.alive ? who : { x: 0, z: 0 };
    follow.x += (t.x - follow.x) * slow; follow.z += (t.z - follow.z) * slow; follow.y += (1.5 - follow.y) * slow; wide = 1.7;
  }
  follow.far += (wide - follow.far) * (1 - Math.exp(-dt * 4));
  const cy = Math.cos(follow.pitch), back = [-Math.sin(follow.yaw) * cy, Math.sin(follow.pitch), -Math.cos(follow.yaw) * cy];
  /* do not bury the lens inside a barn or a mesa */
  let d = follow.dist * zoom * follow.far;
  const blocked = k2 => { const x = follow.x + back[0] * k2, y = follow.y + back[1] * k2, z = follow.z + back[2] * k2; return B.SOLIDS.some(([a, b, r, h]) => h > 1.8 && y < h + .4 && Math.hypot(x - a, z - b) < r + .35); };
  while (d > 2.5 && blocked(d)) d -= .25;
  const jit = () => (Math.random() - .5) * shake * .6;
  const at = [follow.x + Math.sin(follow.yaw) * 1.6 + jit(), follow.y - .6 + jit(), follow.z + Math.cos(follow.yaw) * 1.6 + jit()];
  aim([follow.x + back[0] * d, follow.y + back[1] * d, follow.z + back[2] * d], at, (asp < 1 ? 70 : 56) * Math.PI / 180);
  shake *= Math.exp(-dt * 7);
}
function project(x, y, z) {
  const m = cam.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * innerWidth, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * innerHeight, w];
}

/* ================= render ================= */
const SUN = norm([-.45, .8, .42]);
let shadowVP = M.id();
function aimSun() {
  const cx = mode === 'menu' ? 0 : follow.x + Math.sin(follow.yaw) * 10, cz = mode === 'menu' ? -8 : follow.z + Math.cos(follow.yaw) * 10;
  const v = lookAt([cx + SUN[0] * 60, SUN[1] * 60, cz + SUN[2] * 60], [cx, 0, cz]).m, r = 28, n = 20, f = 110;
  shadowVP = M.mul([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1], v);
}
/* graphics step down by themselves when the device cannot keep up: 0 all on, 1 phone, 2 slow phone */
let quality = query.has('q') ? Math.max(0, Math.min(2, +query.get('q') | 0)) : navigator.maxTouchPoints > 1 ? 1 : 0;
const speed = { t: 0, n: 0, warm: 0 };
function watchSpeed(ms) {
  if (document.hidden || ms > 250 || quality >= 2 || query.has('q')) { speed.t = speed.n = 0; return; }   // a hidden or stalled tab proves nothing
  if ((speed.warm += ms) < 4000) return;
  speed.t += ms; speed.n++;
  if (speed.t >= 2500) { if (speed.t / speed.n > 25) { quality++; speed.warm = 2000; } speed.t = speed.n = 0; }
}
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt([2.0e6, 1.1e6, .6e6][quality] / (innerWidth * innerHeight * dpr * dpr)));
  const w = Math.max(2, Math.round(innerWidth * dpr * k)), h = Math.max(2, Math.round(innerHeight * dpr * k));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const hw = Math.round(innerWidth * dpr), hh = Math.round(innerHeight * dpr);
  if (hudCanvas.width !== hw || hudCanvas.height !== hh) { hudCanvas.width = hw; hudCanvas.height = hh; }
  return dpr;
}
const HDR = gl.getExtension('EXT_color_buffer_float') ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
const QVS = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.0-1.0,0,1); }`;
const aoP = program(QVS, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uDepth; uniform vec4 uProj; out vec4 o;
float lin(vec2 p){ return uProj.w/(texture(uDepth,p).r*2.0-1.0+uProj.z); }
vec3 pos(vec2 p){ float d=lin(p); return vec3((p*2.0-1.0)*d/uProj.xy,-d); }
void main(){
  vec3 P=pos(uv); float d=-P.z; if(d>90.0){ o=vec4(1); return; }
  vec2 tx=1.0/vec2(textureSize(uDepth,0));
  vec3 a1=pos(uv+vec2(tx.x,0))-P, a2=P-pos(uv-vec2(tx.x,0)), b1=pos(uv+vec2(0,tx.y))-P, b2=P-pos(uv-vec2(0,tx.y));
  vec3 n=normalize(cross(abs(a1.z)<abs(a2.z)?a1:a2, abs(b1.z)<abs(b2.z)?b1:b2));
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, occ=0.0, R=.85;
  for(int i=0;i<12;i++){
    float f=(float(i)+.5)/12.0, t=a+float(i)*2.39996;
    vec3 v=pos(uv+vec2(cos(t),sin(t))*f*R*uProj.xy/d*.5)-P; float l=length(v);
    occ+=max(0.0,dot(n,v/max(l,.001))-.1)*smoothstep(R*2.0,R*.4,l);
  }
  o=vec4(vec3(clamp(1.0-occ/12.0*1.9,0.0,1.0)),1);
}`);
const blurP = program(QVS, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uTex; uniform float uThresh; out vec4 o;
vec3 get(vec2 p){ vec3 c=texture(uTex,p).rgb; if(uThresh>0.0){ float l=max(c.r,max(c.g,c.b)); c*=max(0.0,l-uThresh)/max(l,.001); } return c; }
void main(){
  vec2 s=1.0/vec2(textureSize(uTex,0)); vec3 c=get(uv)*.25;
  c+=(get(uv+s*vec2(1,1))+get(uv+s*vec2(-1,1))+get(uv+s*vec2(1,-1))+get(uv+s*vec2(-1,-1)))*.125;
  c+=(get(uv+s*vec2(2,0))+get(uv+s*vec2(-2,0))+get(uv+s*vec2(0,2))+get(uv+s*vec2(0,-2)))*.0625;
  o=vec4(c,1);
}`);
const postP = program(QVS, `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uTex,uAO,uSoft,uB1,uB2,uDepth; uniform vec4 uProj; uniform float uSoftEdge,uFlashAll,uFancy; out vec4 o;
float lin(vec2 p){ return uProj.w/(texture(uDepth,p).r*2.0-1.0+uProj.z); }
void main(){
  vec2 t=2.0/vec2(textureSize(uTex,0));
  vec3 c=texture(uTex,uv).rgb;
  float ao=0.0; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) ao+=texture(uAO,uv+vec2(x,y)*t).r; ao/=9.0;
  c*=mix(vec3(1.0),mix(vec3(.66,.54,.62),vec3(1.0),ao),1.0*uFancy);     // soft contact shade
  /* a toy-diorama blur at the very top and bottom */
  float edge=smoothstep(.30,.52,abs(uv.y-.47))*uSoftEdge;
  c=mix(c,texture(uSoft,uv).rgb,edge);
  c+=(texture(uB1,uv).rgb*.55+texture(uB2,uv).rgb*.75)*.10*uFancy;
  c+=vec3(1.0,.9,.7)*uFlashAll;
  /* a thin ink line wherever one thing stands in front of another */
  vec2 px=1.35/vec2(textureSize(uDepth,0)); float d=lin(uv);
  float jump=max(max(lin(uv+vec2(px.x,0))+lin(uv-vec2(px.x,0))-2.0*d, lin(uv+vec2(0,px.y))+lin(uv-vec2(0,px.y))-2.0*d), 0.0);
  float ink=smoothstep(.018,.05,jump/d)*(1.0-smoothstep(30.0,48.0,d));
  c=mix(c,c*vec3(.58,.44,.46),ink);
  c=mix(c,vec3(.82)+.18*(1.0-exp(-max(c-.82,0.0)/.18)),step(vec3(.82),c));
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.14);
  c=mix(c,c*c*(3.0-2.0*c),.08);
  c=pow(max(c,0.0),vec3(.94));
  c*=mix(vec3(.97,.97,1.05),vec3(1.04,1.015,.95),smoothstep(.2,.8,l));
  vec2 q=uv-.5; c*=1.0-dot(q,q)*.08;
  o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.0,1);
}`);
let RT = null;
function target(w, h, depthTex) {
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, HDR[0], w, h, 0, gl.RGBA, HDR[1], null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let d = null;
  if (depthTex) {
    d = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, d); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0);
  }
  return { fb, tex, d, w, h };
}
function targets() {
  const w = canvas.width, h = canvas.height;
  if (RT && RT.w === w && RT.h === h && RT.q === quality) return;
  if (RT) { for (const t of [RT.main, RT.ao, RT.soft, RT.b1, RT.b2]) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); if (t.d) gl.deleteTexture(t.d); } gl.deleteFramebuffer(RT.ms); gl.deleteRenderbuffer(RT.mc); gl.deleteRenderbuffer(RT.md); }
  const ms = gl.createFramebuffer(), mc = gl.createRenderbuffer(), md = gl.createRenderbuffer(), n = Math.min([4, 2, 0][quality], gl.getParameter(gl.MAX_SAMPLES));
  gl.bindRenderbuffer(gl.RENDERBUFFER, mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, HDR[0], w, h);
  gl.bindRenderbuffer(gl.RENDERBUFFER, md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, mc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, md);
  RT = { w, h, q: quality, ms, mc, md, main: target(w, h, true), ao: target(w >> 1, h >> 1), soft: target(w >> 1, h >> 1), b1: target(w >> 2, h >> 2), b2: target(w >> 3, h >> 3) };
}
function finish() {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.main.fb);
  gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, RT.w, RT.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.blitFramebuffer(0, 0, RT.w, RT.h, 0, 0, RT.w, RT.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(emptyVao);
  const bind = (unit, t, p, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[name], unit); };
  const pass = (t, p) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : RT.w, t ? t.h : RT.h); gl.useProgram(p.p); };
  const fancy = settings.fancy && quality === 0;
  if (fancy) { pass(RT.ao, aoP); bind(0, RT.main.d, aoP, 'uDepth'); gl.uniform4f(aoP.u.uProj, cam.t / cam.asp, cam.t, ZA, ZB); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  const blur = (from, to, thresh) => { pass(to, blurP); bind(0, from.tex, blurP, 'uTex'); gl.uniform1f(blurP.u.uThresh, thresh); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  if (fancy) { blur(RT.main, RT.soft, 0); blur(RT.main, RT.b1, 1.0); blur(RT.b1, RT.b2, 0); }
  pass(null, postP);
  bind(5, RT.main.d, postP, 'uDepth'); gl.uniform4f(postP.u.uProj, cam.t / cam.asp, cam.t, ZA, ZB);
  bind(0, RT.main.tex, postP, 'uTex'); bind(1, RT.ao.tex, postP, 'uAO'); bind(2, RT.soft.tex, postP, 'uSoft'); bind(3, RT.b1.tex, postP, 'uB1'); bind(4, RT.b2.tex, postP, 'uB2');
  gl.uniform1f(postP.u.uFancy, fancy ? 1 : 0); gl.uniform1f(postP.u.uSoftEdge, fancy ? (mode === 'menu' ? .45 : .16) : 0); gl.uniform1f(postP.u.uFlashAll, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  for (let i = 0; i < 6; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
}
function drawOne(prog, d) {
  gl.uniformMatrix4fv(prog.u.uModel, false, d.model);
  gl.bindVertexArray(d.m.vao);
  if (prog === scene) {
    gl.uniform3fv(scene.u.uTint, d.tint || [1, 1, 1]);
    const o = d.model;
    gl.uniform1f(scene.u.uMirror, o[0] * (o[5] * o[10] - o[6] * o[9]) - o[4] * (o[1] * o[10] - o[2] * o[9]) + o[8] * (o[1] * o[6] - o[2] * o[5]) < 0 ? 1 : 0);
    gl.uniform1f(scene.u.uUseTex, d.m.tex ? 1 : 0);
    gl.uniform1f(scene.u.uGround, d.m.ground ? 1 : 0);
    if (d.m.tex) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, d.m.tex); }
    else gl.vertexAttrib2f(3, 0, 0);
  }
  gl.drawArrays(gl.TRIANGLES, 0, d.m.count);
}
function render() {
  const dpr = resize();
  if (!cam.vp) updateCamera(.016);
  buildDraws();
  aimSun();
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.uVP, false, shadowVP);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
  for (const d of draws) if (d.m !== meshes.cloud && d.m !== meshes.sea) drawOne(depth, d);
  gl.disable(gl.POLYGON_OFFSET_FILL);

  targets(); gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(sky.p); gl.uniform1f(sky.u.uTime, clock); gl.uniform1f(sky.u.uAsp, canvas.width / canvas.height);
  gl.uniform3fv(sky.u.uSkyLo, look.skyLo); gl.uniform3fv(sky.u.uSkyHi, look.skyHi); gl.uniform1f(sky.u.uTurn, mode === 'menu' ? 0 : follow.yaw / 6.283);
  gl.depthMask(false); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  gl.useProgram(scene.p);
  gl.uniformMatrix4fv(scene.u.uVP, false, cam.vp); gl.uniformMatrix4fv(scene.u.uShadowVP, false, shadowVP);
  gl.uniform3fv(scene.u.uCam, cam.eye); gl.uniform3fv(scene.u.uSun, SUN);
  gl.uniform3fv(scene.u.uDeep, look.deep || [.62, .70, 1]); gl.uniform3fv(scene.u.uSunC, look.sun); gl.uniform3fv(scene.u.uAmbLo, look.lo); gl.uniform3fv(scene.u.uAmbHi, look.hi);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(scene.u.uShadow, 0); gl.uniform1i(scene.u.uTex, 1);
  gl.uniform1f(scene.u.uAlpha, 1); gl.uniform1f(scene.u.uFlat, 0); gl.uniform1i(scene.u.uTaps, 2 - quality);
  for (const d of draws) { gl.uniform1f(scene.u.uFlash, d.flash || 0); drawOne(scene, d); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.uniform1f(scene.u.uFlash, 0); gl.uniform1f(scene.u.uFlat, 1);
  for (const d of clear) { gl.uniform1f(scene.u.uAlpha, d.alpha); drawOne(scene, d); }
  gl.depthMask(true); gl.disable(gl.BLEND);
  finish();
  hud(dpr);
}

/* ================= HUD ================= */
const FONT = s => `${s}px Party, 'Arial Rounded MT Bold', sans-serif`;
const INK = '#1a2166';
function rr(x, y, w, h, r, fill, line, lw) { h2.beginPath(); h2.roundRect(x, y, w, h, r); if (fill) { h2.fillStyle = fill; h2.fill(); } if (line) { h2.strokeStyle = line; h2.lineWidth = lw || 3; h2.stroke(); } }
function label(text, x, y, size, col, align) { h2.font = FONT(size); h2.textAlign = align || 'center'; h2.textBaseline = 'middle'; h2.lineJoin = 'round'; h2.strokeStyle = INK; h2.lineWidth = size * .24; h2.strokeText(text, x, y); h2.fillStyle = col || '#fff'; h2.fillText(text, x, y); }
function face(x, y, r, i, dead) {
  const e = (cx, cy, rx, ry, c) => { h2.beginPath(); h2.ellipse(x + cx * r, y + cy * r, rx * r, ry * r, 0, 0, 7); h2.fillStyle = c; h2.fill(); };
  e(0, 0, 1, 1, MARK[i]); h2.lineWidth = r * .13; h2.strokeStyle = INK; h2.stroke();
  const body = 'rgb(' + [255, 246, 238].map((v, k) => Math.round(v * tintOf(i)[k])).join() + ')';
  e(-.14, -.6, .17, .2, '#e8262c'); e(.1, -.66, .19, .23, '#e8262c'); e(.32, -.54, .15, .18, '#e8262c');
  e(0, .1, .64, .66, body);
  if (dead) { h2.strokeStyle = INK; h2.lineWidth = r * .11; for (const s of [-.27, .27]) { h2.beginPath(); h2.moveTo(x + (s - .1) * r, y - .18 * r); h2.lineTo(x + (s + .1) * r, y + .02 * r); h2.moveTo(x + (s + .1) * r, y - .18 * r); h2.lineTo(x + (s - .1) * r, y + .02 * r); h2.stroke(); } }
  else { e(-.26, -.06, .1, .15, '#1d1a24'); e(.26, -.06, .1, .15, '#1d1a24'); }
  e(0, .22, .24, .15, '#ffa51e'); e(-.06, .46, .08, .13, '#e8262c'); e(.06, .46, .08, .13, '#e8262c');
}
/* white when fresh, then yellow, orange and deep red */
const heat = p => p < 35 ? '#ffffff' : p < 70 ? '#ffe14a' : p < 110 ? '#ff9a2e' : p < 160 ? '#ff4a3c' : '#e0133a';
function pips(x, y, k, lives, col) { for (let i = 0; i < B.LIVES; i++) rr(x - 23 * k + i * 16 * k, y - 3.5 * k, 13 * k, 7 * k, 3.5 * k, i < lives ? col : '#232a52', INK, 2); }
/* a round map, turned so that "up" is the way the camera looks */
function minimap(cx, cy, r) {
  const k = r / (B.DOCK_END + 1.5), a = follow.yaw;
  const P = (x, z) => { const dx = x, dz = z, right = -dx * Math.cos(a) + dz * Math.sin(a), ahead = dx * Math.sin(a) + dz * Math.cos(a); return [cx + right * k, cy - ahead * k]; };
  h2.beginPath(); h2.arc(cx, cy, r, 0, 7); h2.fillStyle = 'rgba(22,28,72,.66)'; h2.fill(); h2.lineWidth = 3; h2.strokeStyle = '#fff'; h2.stroke();
  h2.beginPath(); h2.arc(cx, cy, (B.R + .5) * k, 0, 7); h2.fillStyle = { farm: '#6fae38', desert: '#d9a058', snow: '#cfdcf4', volcano: '#6a5360' }[B.mapId]; h2.fill();
  h2.strokeStyle = '#b87a3c'; h2.lineWidth = 7 * k * .7;
  for (const d of B.DOCKS) { h2.beginPath(); h2.moveTo(...P(Math.sin(d) * B.R, Math.cos(d) * B.R)); h2.lineTo(...P(Math.sin(d) * B.DOCK_END, Math.cos(d) * B.DOCK_END)); h2.stroke(); }
  const dot = (x, z, size, fill) => { const [px, py] = P(x, z); h2.beginPath(); h2.arc(px, py, size, 0, 7); h2.fillStyle = fill; h2.fill(); };
  for (const [x, z, sr] of B.SOLIDS) if (Math.hypot(x, z) < B.R) dot(x, z, Math.max(2, sr * k), 'rgba(60,40,30,.5)');
  for (const it of G.items || []) dot(it.x, it.z, it.kind === 'crown' ? 6 : 3.6, it.kind === 'chili' ? '#ff5a2a' : '#ffe02a');
  for (const h of G.haz) dot(h.x, h.z, Math.max(3, h.r * k), '#ff4a3c');
  for (const c of G.chickens) if (c.alive && c.i !== mine) { dot(c.x, c.z, 4.2, INK); dot(c.x, c.z, 3, MARK[c.i]); }
  const me = you();
  if (me.alive) { const [px, py] = P(me.x, me.z); h2.save(); h2.translate(px, py); h2.rotate(a - me.yaw); h2.beginPath(); h2.moveTo(0, -8); h2.lineTo(6, 6); h2.lineTo(0, 3); h2.lineTo(-6, 6); h2.closePath(); h2.fillStyle = '#fff'; h2.strokeStyle = INK; h2.lineWidth = 2; h2.fill(); h2.stroke(); h2.restore(); }
}
const skills = [['peck', 'PECK', 'CLICK / J'], ['slap', 'WING SLAP', 'R-CLICK / K'], ['squawk', 'SQUAWK', 'E / L'], ['egg', 'EGG BOMB', 'Q / F']];
function hud(dpr) {
  h2.setTransform(dpr, 0, 0, dpr, 0, 0); h2.clearRect(0, 0, innerWidth, innerHeight);
  if (mode === 'menu' || mode === 'result') return;
  const pad = window.Pad && window.Pad.active;
  const W = innerWidth, H = innerHeight, u = Math.max(touch.on ? .8 : .6, Math.min(1.25, Math.min(W / 1100, H / 700)));
  if (G.over) {                // the victory shot: nothing but the champion and their name
    if (banner && mode === 'play') label(banner.text, W / 2, H * .13, 62 * u * (.5 + Math.min(1, banner.t * 6) * .5), '#ffd128');
    return;
  }
  /* over each chicken: percent, and three little lines for the lives left. Nearest first, and a tag
     that would sit on another one slides up out of its way */
  const tags = [], taken = [];
  for (const c of G.chickens) {
    if (c.gone || !c.alive || c.y < -1) continue;
    const [x, y, w] = project(c.x, c.y + (c.i === mine ? -.45 : 2.5), c.z); if (w < 0 || (c.i !== mine && w > 42)) continue;
    const s = u * Math.max(.72, Math.min(1, 16 / w));
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    /* not over the clock or the portraits in the corners */
    if (c.i !== mine && (Math.abs(x - W / 2) < 150 * u && y - 40 * s < 12 + 72 * u || (touch.on ? y - 40 * s < 80 * u && x > W / 2 : y - 40 * s < 380 * u && x > W - 190 * u) || y - 40 * s < 110 * u && x < 190 * u)) continue;
    tags.push({ c, x, y, w: c.i === mine ? 0 : w, s });
  }
  /* anyone you cannot see: their face at the edge of the screen, pointing the way */
  const edges = [];
  for (const c of G.chickens) {
    if (c.i === mine || c.out || !c.alive) continue;
    const [px, py, w] = project(c.x, c.y + 1, c.z);
    if (w > 0 && px > 0 && px < W && py > 0 && py < H) continue;
    let dx = px - W / 2, dy = py - H / 2; if (w < 0) { dx = -dx; dy = Math.abs(dy) + H; }
    const m = 34 * u, k = Math.min((W / 2 - m) / Math.abs(dx || 1), (H / 2 - m) / Math.abs(dy || 1)), a = Math.atan2(dy, dx);
    let ax = W / 2 + dx * k, ay = Math.max(100 * u, Math.min(H - 190 * u, H / 2 + dy * k));
    if (ay < 420 * u && ax > W - 210 * u) ax = W - 210 * u;
    for (let n = 0; n < 5; n++) { const o = edges.find(o => Math.hypot(o[0] - ax, o[1] - ay) < 46 * u); if (!o) break; ay = o[1] + 48 * u; }
    edges.push([ax, ay]);
    h2.save(); h2.translate(ax, ay); h2.rotate(a); h2.beginPath(); h2.moveTo(30 * u, 0); h2.lineTo(17 * u, -9 * u); h2.lineTo(17 * u, 9 * u); h2.closePath(); h2.fillStyle = MARK[c.i]; h2.strokeStyle = INK; h2.lineWidth = 3; h2.stroke(); h2.fill(); h2.restore();
    face(ax, ay, 15 * u, c.i); label(Math.round(c.pct) + '%', ax, ay + 24 * u, 12 * u, heat(c.pct));
  }
  tags.sort((a, b) => a.w - b.w);
  for (const t of tags) {
    const half = 34 * t.s, tall = 54 * t.s;
    let y = t.y + (t.c.i === mine ? 26 * t.s : 0);
    for (let n = 0; n < 5; n++) { const hit = taken.find(r => Math.abs(r.x - t.x) < r.half + half && y + 14 * t.s > r.top && y + 14 * t.s - tall < r.bottom); if (!hit) break; y = hit.top - 15 * t.s; }
    t.y = y; taken.push({ x: t.x, half, top: y + 14 * t.s - tall, bottom: y + 14 * t.s });
  }
  for (const { c, x, y, s } of tags.reverse()) {
    const pop = c.flash > 0 ? 1 + c.flash * 2.6 : 1, jig = c.flash > 0 ? Math.sin(clock * 90) * 3 : 0;
    label(Math.round(c.pct) + '%', x + jig, y - 10 * s, 26 * s * pop, heat(c.pct));
    if (!G.sandbox) pips(x, y + 9 * s, s, c.lives, MARK[c.i]);
    if (c.i !== mine) label(c.name, x, y - 32 * s, Math.max(12, 13 * s), MARK[c.i]);
  }
  /* corners: portraits */
  const panel = (c, x, y, right) => {
    const r = 27 * u, tx = right ? x - r - 10 * u : x + r + 10 * u, side = right ? 'right' : 'left';
    face(x, y, r, c.i, c.out || !c.alive);
    label(c.i === mine ? 'YOU' : c.name, tx, y - 17 * u, 14 * u, '#fff', side);
    label(c.out ? 'OUT' : Math.round(c.pct) + '%', tx, y + 3 * u, 24 * u, c.out ? '#9aa3c8' : heat(c.pct), side);
    if (!G.sandbox) pips(right ? tx - 26 * u : tx + 26 * u, y + 22 * u, u, c.lives, MARK[c.i]);
  };
  const top = 40 * u + 8;
  panel(you(), 38 * u + 8, top, false);
  if (!touch.on) G.chickens.filter(c => c.i !== mine).forEach((c, n) => panel(c, W - 38 * u - 8, top + n * 66 * u, true));
  else G.chickens.filter(c => c.i !== mine).forEach((c, n) => {      // on a phone: a row along the top, thumbs need the sides
    const x = W - 26 * u - n * 48 * u, y = 8 + 18 * u;
    face(x, y, 16 * u, c.i, c.out || !c.alive);
    label(c.out ? 'OUT' : Math.round(c.pct) + '%', x, y + 28 * u, 14 * u, c.out ? '#9aa3c8' : heat(c.pct));
    if (!G.sandbox) for (let i = 0; i < B.LIVES; i++) rr(x - 19 * u + i * 13 * u, y + 38 * u, 11 * u, 5 * u, 2.5 * u, i < c.lives ? MARK[c.i] : '#232a52', INK, 2);
  });
  rr(W / 2 - 78 * u, 12, 156 * u, 46 * u, 14 * u, 'rgba(26,33,66,.82)', INK, 3);
  const secs = Math.ceil(G.left);
  label(G.sandbox ? 'KOs  ' + kos : G.sudden ? 'SUDDEN!' : ((secs / 60) | 0) + ':' + String(secs % 60).padStart(2, '0'), W / 2, 13 + 23 * u, 27 * u, G.sudden || (!G.sandbox && secs <= 15) ? '#ff5a4a' : '#fff');
  if (G.rule) label(B.RULES[G.rule][0], W / 2, 12 + 58 * u, 13 * u, '#9ee8ff');
  feed.forEach((f, i) => { h2.globalAlpha = Math.min(1, 3 - f.t); label(f.text, W / 2, 12 + (G.rule ? 82 : 66) * u + i * 24 * u, 17 * u, f.col); h2.globalAlpha = 1; });
  /* attacks */
  if (touch.on) minimap(16 + 52 * u, 92 * u + 52 * u, 52 * u); else minimap(28 + 74 * u, H - 28 - 74 * u, 74 * u);
  const me = you(), size = 66 * u, gap = 26 * u, total = skills.length * size + (skills.length - 1) * gap;
  if (touch.on) touchHud();
  else if (me.out) {                       // a ghost has one trick
    const size = 78 * u, x = W - size - 34 * u, y = H - size - 44 * u;
    rr(x, y, size, size, 20 * u, '#3fae4f', INK, 4); h2.fillStyle = '#fff'; h2.beginPath(); h2.ellipse(x + size / 2, y + size / 2, 17 * u, 23 * u, 0, 0, 7); h2.fill();
    if (me.boo > 0) { h2.save(); h2.beginPath(); h2.roundRect(x, y, size, size, 20 * u); h2.clip(); h2.fillStyle = 'rgba(16,20,50,.62)'; h2.fillRect(x, y + size * (1 - me.boo / B.BOO), size, size * me.boo / B.BOO); h2.restore(); }
    label('DROP EGG', x + size / 2, y + size + 13 * u, 15 * u); label(pad ? 'X' : 'CLICK', x + size / 2, y + size + 30 * u, 11 * u, '#cfe0ff');
  }
  if (!me.out && !touch.on) skills.forEach(([id, name, key], n) => {
    const x = W - total - 30 * u + n * (size + gap), y = H - size - 40 * u, cd = me.cd[id], full = B.MOVES[id].cd;
    rr(x, y, size, size, 18 * u, ['#2b9bff', '#ff8a2a', '#a45cff', '#3fae4f'][n], INK, 4);
    const cx = x + size / 2, cy = y + size / 2;
    h2.strokeStyle = '#fff'; h2.fillStyle = '#fff'; h2.lineWidth = 5 * u; h2.lineCap = 'round';
    if (id === 'peck') { h2.beginPath(); h2.moveTo(cx - 15 * u, cy - 12 * u); h2.lineTo(cx + 17 * u, cy); h2.lineTo(cx - 15 * u, cy + 12 * u); h2.closePath(); h2.fill(); }
    else if (id === 'slap') for (let k = 0; k < 3; k++) { h2.beginPath(); h2.arc(cx - 12 * u, cy + 10 * u, (13 + k * 10) * u, -1.45, -.15); h2.stroke(); }
    else if (id === 'egg') { h2.beginPath(); h2.ellipse(cx, cy + 2 * u, 15 * u, 20 * u, 0, 0, 7); h2.fill(); }
    else for (let k = 0; k < 3; k++) { h2.beginPath(); h2.arc(cx - 18 * u, cy, (10 + k * 11) * u, -.8, .8); h2.stroke(); }
    if (cd > 0) { h2.save(); h2.beginPath(); h2.roundRect(x, y, size, size, 18 * u); h2.clip(); h2.fillStyle = 'rgba(16,20,50,.62)'; h2.fillRect(x, y + size * (1 - cd / full), size, size * cd / full); h2.restore(); if (full > 1) label(cd.toFixed(1), cx, cy, 20 * u); }
    label(name, cx, y + size + 11 * u, 14 * u, '#fff'); label(pad ? ['X', 'Y', 'B', 'LB'][n] : key, cx, y + size + 26 * u, 11 * u, '#cfe0ff');
  });
  /* what a snack does, before you grab it */
  for (const it of G.items || []) {
    if (it.t < .7 || Math.hypot(it.x - me.x, it.z - me.z) > 8) continue;
    const [x, y, w] = project(it.x, 1.75, it.z); if (w > 0) label({ corn: 'HEAL', chili: 'SPICY', egg: 'BOOM', crown: 'BE GIANT' }[it.kind], x, y, 14 * u, '#fff');
  }
  /* damage numbers */
  for (const n of nums) { const [x, y, w] = project(n.x, n.y + Math.max(0, n.t) * 1.2, n.z); if (w < 0 || x < 0 || x > W || y < 60 * u || y > H) continue; h2.globalAlpha = Math.min(1, (.8 - n.t) * 3); label(n.text, x + (n.text[0] === '+' ? 48 * u : 0), y, (n.small ? 17 : 24 + Math.max(0, .12 - Math.max(0, n.t)) * 130) * u, n.col); h2.globalAlpha = 1; }
  if (me.out && !G.over) { label('YOU ARE A GHOST', W / 2, H * .74, 30 * u, '#cfe6ff'); label(me.boo > 0 ? 'Next egg in ' + Math.ceil(me.boo) : 'Float over them and ' + (touch.on ? 'tap DROP EGG' : pad ? 'press X' : 'click') + ' to drop an egg bomb', W / 2, H * .74 + 30 * u, 18 * u); if (!(window.Net && window.Net.role)) if (!touch.on) label((pad ? 'A' : 'ENTER') + ' skips to the results', W / 2, H * .74 + 56 * u, 15 * u, '#cfe0ff'); }
  else if (!me.alive && !G.over) label('KNOCKED OFF!  back in ' + Math.max(1, Math.ceil(B.BACK - me.koT)), W / 2, H * .76, 34 * u, '#ff5a4a');
  else if (me.alive && !B.onLand(me.x, me.z) && me.flaps > 0) label((touch.on ? 'TAP JUMP' : pad ? 'A' : 'SPACE') + ' TO FLAP BACK!', W / 2, H * .76, 34 * u * (1 + Math.sin(clock * 14) * .05), '#ffd128');
  if (banner && banner.t < 2.4 && banner.t > -3.2 + (mode === 'count' ? 99 : 0)) {
    const k = Math.min(1, banner.t * 6), out = Math.min(1, (2.4 - banner.t) * 3);
    h2.globalAlpha = out; label(banner.text, W / 2, H * .24, 62 * u * (.5 + Math.max(0, k) * .5), '#ffd128'); if (banner.sub) label(banner.sub, W / 2, H * .24 + 42 * u, 22 * u); h2.globalAlpha = 1;
  }
}

/* ================= controls ================= */
const keys = {}, press = {};
function begin() { Snd.start(); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys[e.code] = true; if (e.repeat) return;
  begin();
  if (!query.has('touch') && !(e.target && e.target.tagName === 'INPUT')) touch.on = false;   // a keyboard is in use
  if (window.Pad) window.Pad.active = false;
  if (e.code === 'KeyM' || mode !== 'play') return;
  press[e.code] = true;
  if (e.code === 'KeyH') $('keys').hidden = !$('keys').hidden;
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
/* the mouse steers the camera: click once and it is captured, Esc lets it go */
let held = false, hadLock = false;
addEventListener('mousemove', e => {
  if (mode !== 'play') return;
  if (document.pointerLockElement === canvas) turn(e.movementX * .0027, e.movementY * .0021);
  else if (held) turn(e.movementX * .005, e.movementY * .004);
});
addEventListener('mousedown', e => {
  begin(); held = true;
  if (window.Pad) window.Pad.active = false;
  if (mode !== 'play') return;
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); }
  press[e.button === 2 ? 'Right' : e.button === 1 ? 'KeyE' : 'Left'] = true;
});
addEventListener('mouseup', () => { held = false; });
document.addEventListener('pointerlockchange', () => {
  const on = document.pointerLockElement === canvas;
  if (!on && hadLock && mode === 'play' && window.UI) window.UI.pause();
  hadLock = on;
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { zoom = Math.max(.65, Math.min(1.5, zoom + Math.sign(e.deltaY) * .08)); }, { passive: true });

/* ---------- phones: a thumb stick on the left, round buttons on the right, drag elsewhere to look ---------- */
const touch = { on: query.has('touch'), mx: 0, mz: 0, stick: null, look: null, lit: {} };
const unit = () => Math.max(.62, Math.min(1.15, Math.min(innerWidth / 900, innerHeight / 430)));
function touchButtons() {
  const W = innerWidth, H = innerHeight, u = unit() * .9, me = you(), at = (id, dx, dy, r, label, col) => ({ id, x: W - dx * u, y: H - dy * u, r: r * u, label, col });
  const top = { id: 'pause', x: W / 2 + 112 * u, y: 34, r: 22, label: 'II', col: '#2b3266' };
  const skipper = { id: 'skip', x: top.x, y: 92, r: 24, label: 'SKIP', col: '#2b3266' };   // up by the clock, away from your attacking thumb
  if (me.out) return [top, at('KeyJ', 82, 82, 46, 'DROP EGG', '#3fae4f'), ...(window.Net && window.Net.role ? [] : [skipper])];
  return [top, at('KeyJ', 76, 80, 44, 'PECK', '#2b9bff'), at('KeyK', 178, 62, 36, 'SLAP', '#ff8a2a'), at('Space', 58, 190, 36, 'JUMP', '#e0553c'),
    at('KeyL', 156, 156, 33, 'SQUAWK', '#a45cff'), at('KeyQ', 268, 46, 30, 'EGG', '#3fae4f'), at('ShiftLeft', 150, 248, 28, 'DASH', '#2b3266')];
}
function touchStart(e) {
  e.preventDefault(); touch.on = true; begin();
  if (mode !== 'play' && mode !== 'count') return;
  for (const t of e.changedTouches) {
    const b = touchButtons().find(b => Math.hypot(t.clientX - b.x, t.clientY - b.y) < b.r * 1.2);
    if (b) {
      touch.lit[b.id] = t.identifier;
      if (b.id === 'pause') { if (window.UI) window.UI.pause(); }
      else if (b.id === 'skip') skip();
      else if (mode === 'play') press[b.id] = true;
    } else if (t.clientX < innerWidth * .45 && !touch.stick) touch.stick = { id: t.identifier, x: t.clientX, y: t.clientY, dx: 0, dy: 0 };
    else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
  }
}
function touchMove(e) {
  e.preventDefault();
  for (const t of e.changedTouches) {
    const s = touch.stick, l = touch.look;
    if (s && t.identifier === s.id) {
      const max = 55 * unit(); let dx = t.clientX - s.x, dy = t.clientY - s.y; const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      s.dx = dx; s.dy = dy; const far = Math.hypot(dx, dy) / max;
      touch.mx = far > .18 ? dx / max : 0; touch.mz = far > .18 ? dy / max : 0;
    } else if (l && t.identifier === l.id) { turn((t.clientX - l.x) * .007, (t.clientY - l.y) * .004); l.x = t.clientX; l.y = t.clientY; }
  }
}
function touchEnd(e) {
  for (const t of e.changedTouches) {
    if (touch.stick && t.identifier === touch.stick.id) { touch.stick = null; touch.mx = touch.mz = 0; }
    if (touch.look && t.identifier === touch.look.id) touch.look = null;
    for (const k in touch.lit) if (touch.lit[k] === t.identifier) delete touch.lit[k];
  }
}
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !query.has('touch')) touch.on = false; });
function touchDrop() { touch.stick = touch.look = null; touch.mx = touch.mz = 0; touch.lit = {}; }
for (const el of [canvas, hudCanvas]) { el.addEventListener('touchstart', touchStart, { passive: false }); el.addEventListener('touchmove', touchMove, { passive: false }); }
addEventListener('touchend', touchEnd); addEventListener('touchcancel', touchEnd);
addEventListener('blur', touchDrop); document.addEventListener('visibilitychange', touchDrop);
addEventListener('touchstart', () => { touch.on = true; }, { passive: true });
function touchHud() {
  const u = unit(), me = you(), s = touch.stick;
  const sx = s ? s.x : 95 * u, sy = s ? s.y : innerHeight - 95 * u;
  h2.globalAlpha = s ? .85 : .45;
  h2.beginPath(); h2.arc(sx, sy, 55 * u, 0, 7); h2.fillStyle = 'rgba(22,28,72,.55)'; h2.fill(); h2.lineWidth = 3; h2.strokeStyle = '#fff'; h2.stroke();
  h2.beginPath(); h2.arc(sx + (s ? s.dx : 0), sy + (s ? s.dy : 0), 25 * u, 0, 7); h2.fillStyle = '#fff'; h2.fill();
  h2.globalAlpha = 1;
  const move = { KeyJ: 'peck', KeyK: 'slap', KeyL: 'squawk', KeyQ: 'egg', ShiftLeft: 'dash' };
  for (const b of touchButtons()) {
    const down = touch.lit[b.id] !== undefined, r = b.r * (down ? .9 : 1);
    h2.beginPath(); h2.arc(b.x, b.y, r, 0, 7); h2.fillStyle = b.col; h2.globalAlpha = .88; h2.fill(); h2.globalAlpha = 1; h2.lineWidth = 3; h2.strokeStyle = down ? '#fff' : INK; h2.stroke();
    const m = move[b.id], left = me.out && b.id === 'KeyJ' ? me.boo / B.BOO : m ? me.cd[m] / (m === 'dash' ? B.DASH.cd : B.MOVES[m].cd) : 0;
    if (left > 0) { h2.beginPath(); h2.moveTo(b.x, b.y); h2.arc(b.x, b.y, r, -1.571, -1.571 + 6.283 * Math.min(1, left)); h2.closePath(); h2.fillStyle = 'rgba(16,20,50,.6)'; h2.fill(); }
    label(b.label, b.x, b.y, Math.min(15 * u, r * .5));
  }
}

/* a new round: pick the map, who wears what and which chicken is yours */
function newMatch(o) {
  o = o || {};
  if (o.map) loadMap(o.map); else B.use(B.mapId);
  G = B.createGame(o.seed || (Math.random() * 1e9) | 0, { map: B.mapId, sandbox: !!o.sandbox, skill: settings.skill, rule: o.rule });
  nemesis = -1;
  if (G.rule === 'open') dropFences();
  loadMap(B.mapId); feed.length = 0; banner = G.rule ? { text: B.RULES[G.rule][0], sub: B.RULES[G.rule][1], t: -3.2 } : null; overT = 0; streak = 0; streakT = -9;
  mine = o.mine || 0; looks = o.looks || dress();
  if (o.names) o.names.forEach((n, i) => { if (n) G.chickens[i].name = n; });
  G.chickens.forEach((c, i) => { if (!o.names && i !== mine) c.name = looks[i].p ? (i === 0 ? 'HOST' : 'FRIEND ' + i) : ['Goldie', 'Midnight', 'Berry', 'Skye', 'Nugget'][(looks[i].c + 4) % 5]; });
  kos = 0; fx.length = 0; nums.length = 0; hitStop = 0; shake = 0; for (const k in press) delete press[k];
  const me = you(); follow.yaw = me.yaw; follow.pitch = .6; follow.far = 1; follow.x = me.x; follow.z = me.z; follow.y = 1.9; follow.looked = clock;
}
function readInput() {
  const me = you();
  let r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const pd = window.Pad;
  if (pd && (pd.mx || pd.mz)) { r = pd.mx; f = -pd.mz; }
  if (touch.mx || touch.mz) { r = touch.mx; f = -touch.mz; }
  /* forward means the way the camera looks */
  const sn = Math.sin(follow.yaw), cs = Math.cos(follow.yaw);
  const inp = { mx: f * sn - r * cs, mz: f * cs + r * sn };
  /* attacks go the way you are walking, or the way you face when standing still */
  const way = () => me.out ? 0 : inp.mx || inp.mz ? Math.atan2(inp.mx, inp.mz) : me.yaw;
  if (press.KeyJ || press.Left) inp.peck = way();
  if (press.KeyK || press.Right) inp.slap = way();
  if (press.KeyL || press.KeyE) inp.squawk = way();
  if (press.KeyQ || press.KeyF) inp.egg = me.yaw;
  if (press.Space) inp.jump = true;
  if (press.ShiftLeft || press.ShiftRight) inp.dash = way();
  return inp;
}

/* you are out: play the rest of the fight in an instant */
function skip() {
  if (mode !== 'play' || !you().out || G.over || (window.Net && window.Net.role)) return;
  G.auto = true;
  for (let i = 0; i < 60 * 600 && !G.over; i++) { G.events.length = 0; B.step(G, {}, 1 / 60); }
  G.events.length = 0; overT = 99;
}
/* ================= loop ================= */
function tick(dt) {
  const net = window.Net && window.Net.playing && mode !== 'menu' ? window.Net : null;   // playing with friends: nothing ever freezes
  if (mode === 'pause' && !net) return;
  clock += dt;
  Snd.duck = mode === 'menu';
  if (mode === 'count' && !(net && net.role === 'host')) { for (const k in press) delete press[k]; follow.looked = clock; updateCamera(dt); return; }
  G.auto = mode === 'menu';
  if (mode === 'menu') { heroStep(dt); moveEffects(hero); }
  /* a press is kept until it can actually be used, so fast clicks are not lost */
  const me = you(), inp = mode === 'play' ? readInput() : { mx: 0, mz: 0 };
  for (const k in press) {
    const move = { KeyJ: 'peck', Left: 'peck', KeyK: 'slap', Right: 'slap', KeyL: 'squawk', KeyE: 'squawk', KeyQ: 'egg', KeyF: 'egg' }[k];
    press[k] = press[k] === true ? clock : press[k];
    const ready = !move || (me.cd[move] <= 0 && me.state !== 'attack' && me.state !== 'dash' && me.state !== 'fly' && me.state !== 'getup');
    if (ready || clock - press[k] > .22) delete press[k];
  }
  let sim = dt;
  if (hitStop > 0) { hitStop -= dt; sim = dt * .1; }
  G.events.length = 0;
  G.me = mine;
  if (net && net.role === 'guest') { net.input(inp, dt); net.follow(G, dt); }   // paused or not in play sends standing still
  else { if (net) net.feed(G); if (mode !== 'count') B.step(G, inp, sim); if (net) net.after(G, dt); }
  for (const e of G.events) handle(e);
  if ((G.sudden || G.rule === 'open') && staticDraws[0] && staticDraws[0].m !== ground(B.mapId).bare) dropFences();
  for (let i = feed.length - 1; i >= 0; i--) if ((feed[i].t += dt) > 3) feed.splice(i, 1);
  if (banner) banner.t += dt;
  /* the winner gets a moment, then the results */
  if (G.over && mode === 'play' && (overT += dt) > 2.4 && window.UI) { overT = 0; window.UI.result(G); }
  for (const c of G.chickens) moveEffects(c);
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i]; p.age += sim; if (p.age < 0) continue;
    if (p.age >= p.life) { fx.splice(i, 1); continue; }
    p.vy -= p.g * sim; const k = Math.max(0, 1 - p.drag * sim); p.vx *= k; p.vy *= k; p.vz *= k;
    p.x += p.vx * sim; p.y += p.vy * sim; p.z += p.vz * sim; p.rot += p.vr * sim;
    if (p.y < .04 && B.onLand(p.x, p.z) && p.mesh !== 'ring') { p.y = .04; p.vy = 0; p.vx *= .7; p.vz *= .7; p.vr = 0; }
  }
  if (B.mapId === 'volcano' && Math.random() < dt * 14) spawn({ x: follow.x + R(-14, 14), y: R(-1, 2), z: follow.z + R(-14, 14), vx: R(-.6, .6), vy: R(.8, 2.2), life: R(1.4, 2.6), s0: .09, s1: .02, tint: [1, R(.4, .75), .1], a: .9 });
  for (let i = nums.length - 1; i >= 0; i--) if ((nums[i].t += dt) > .8) nums.splice(i, 1);
  updateCamera(dt);
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (paused) return;
  watchSpeed(now - last);
  const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
  resize(); tick(dt); render();
}
loadMap('farm'); looks = dress();
/* a hidden tab stops drawing, but friends still need the host to keep the fight going */
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' })));
  w.onmessage = () => { if (document.hidden && window.Net && window.Net.playing && window.Net.role === 'host') tick(.05); };
} catch (e) { /* no background timer: the host should keep the game on screen */ }

window.CLUCK = { get quality() { return quality; }, set quality(v) { quality = v; }, settings, touch, skip, newMatch, hero, follow, loadMap, LOOKS, get mine() { return mine; }, get looks() { return looks; }, mapPicture: id => ground(id).pic,
  get mode() { return mode; }, set mode(m) { mode = m; for (const k in keys) keys[k] = false; for (const k in press) delete press[k]; if (m === 'menu') { fx.length = 0; nums.length = 0; } },
  get G() { return G; }, cam, tick, render, press, keys, fx, gl, meshes, Snd, EYE,
  set paused(v) { paused = v; }, set zoom(v) { zoom = v; },
  /* for screenshots: put the camera anywhere */
  view(eye, at) { aim(eye, at, 50 * Math.PI / 180); } };
requestAnimationFrame(frame);
})();
