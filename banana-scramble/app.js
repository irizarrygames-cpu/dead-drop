'use strict';
/* drawing, the monkey, cameras and controls */
const canvas = document.getElementById('c'), gl = canvas.getContext('webgl2', { antialias: false });
const help = document.getElementById('help');
if (!gl) { help.textContent = 'This game needs WebGL 2.'; throw new Error('no webgl2'); }
const { M, HALF, CELL, N, WALL, WORLDS } = Arena;
/* the look of each world. ground: low and high colours; fog is also the horizon */
const LOOK = {
  jungle: { name: 'JUNGLE RUINS', fog: [0.085, 0.43, 0.56], sky: [0.15, 0.66, 0.82], cloud: [0.03, 0.33, 0.47], den: 0.0105, low: [0.17, 0.3, 0.08], high: [0.36, 0.45, 0.12], stone: [0.3, 0.38, 0.42], cap: [0.22, 0.37, 0.09], wall: [0.25, 0.37, 0.45], leaf: [[0.09, 0.22, 0.1], [0.15, 0.31, 0.09]], trunk: [0.3, 0.17, 0.15], tree: 'round', tuft: [0.27, 0.44, 0.1], rock: [0.36, 0.42, 0.42], bit: [0.4, 0.66, 0.14] },
  desert: { name: 'SUNSET DUNES', fog: [0.86, 0.55, 0.36], sky: [0.35, 0.5, 0.78], cloud: [0.95, 0.72, 0.5], den: 0.0075, low: [0.72, 0.48, 0.2], high: [0.92, 0.7, 0.33], stone: [0.66, 0.46, 0.25], cap: [0.8, 0.6, 0.32], wall: [0.62, 0.34, 0.2], leaf: [[0.2, 0.42, 0.2], [0.27, 0.52, 0.22]], trunk: [0.2, 0.42, 0.2], tree: 'cactus', tuft: [0.6, 0.5, 0.2], rock: [0.6, 0.38, 0.22], bit: [0.9, 0.66, 0.3] },
  snow: { name: 'FROZEN PEAKS', fog: [0.6, 0.74, 0.86], sky: [0.3, 0.5, 0.8], cloud: [0.85, 0.9, 0.96], den: 0.0085, low: [0.66, 0.75, 0.85], high: [0.93, 0.96, 1], stone: [0.42, 0.66, 0.82], cap: [0.95, 0.97, 1], wall: [0.45, 0.56, 0.7], leaf: [[0.08, 0.25, 0.22], [0.13, 0.34, 0.3]], trunk: [0.26, 0.17, 0.14], tree: 'pine', tuft: [0.75, 0.85, 0.95], rock: [0.5, 0.58, 0.68], bit: [0.95, 0.98, 1] },
  space: { name: 'MOON BASE', fog: [0.06, 0.04, 0.14], sky: [0.0, 0.0, 0.02], cloud: [0.2, 0.08, 0.34], den: 0.006, stars: 1, planet: 1, low: [0.3, 0.3, 0.36], high: [0.55, 0.55, 0.62], stone: [0.45, 0.48, 0.58], cap: [0.62, 0.66, 0.76], wall: [0.24, 0.2, 0.36], leaf: [[0.2, 0.95, 0.9], [0.75, 0.35, 1]], trunk: [0.36, 0.38, 0.48], tree: 'crystal', tuft: [0.3, 0.9, 0.85], rock: [0.42, 0.42, 0.5], bit: [0.7, 0.7, 0.8] },
  volcano: { name: 'LAVA CAVERNS', fog: [0.3, 0.07, 0.04], sky: [0.08, 0.02, 0.04], cloud: [0.55, 0.16, 0.05], den: 0.0095, low: [0.15, 0.09, 0.09], high: [0.33, 0.2, 0.17], stone: [0.22, 0.17, 0.2], cap: [0.34, 0.22, 0.2], wall: [0.2, 0.11, 0.11], leaf: [[1, 0.45, 0.05], [1, 0.75, 0.1]], trunk: [0.17, 0.12, 0.13], tree: 'spike', tuft: [0.3, 0.14, 0.1], rock: [0.2, 0.15, 0.17], bit: [1, 0.5, 0.1], lava: [1, 0.38, 0.04] },
  candy: { name: 'CANDY HILLS', fog: [0.93, 0.66, 0.82], sky: [0.5, 0.74, 0.98], cloud: [1, 0.92, 0.96], den: 0.007, low: [0.45, 0.82, 0.55], high: [0.98, 0.6, 0.74], stone: [0.9, 0.62, 0.42], cap: [0.99, 0.55, 0.72], wall: [0.62, 0.36, 0.24], leaf: [[0.98, 0.25, 0.42], [0.98, 0.95, 0.95]], trunk: [0.96, 0.94, 0.92], tree: 'lolly', tuft: [0.98, 0.9, 0.3], rock: [0.4, 0.75, 0.95], bit: [1, 0.85, 0.9] },
  beach: { name: 'COCONUT ISLES', fog: [0.55, 0.82, 0.9], sky: [0.16, 0.56, 0.94], cloud: [0.95, 0.98, 1], den: 0.006, low: [0.9, 0.78, 0.45], high: [0.36, 0.62, 0.2], stone: [0.66, 0.46, 0.26], cap: [0.9, 0.72, 0.34], wall: [0.55, 0.42, 0.3], leaf: [[0.13, 0.5, 0.2], [0.27, 0.66, 0.2]], trunk: [0.55, 0.38, 0.2], tree: 'palm', tuft: [0.35, 0.6, 0.18], rock: [0.62, 0.6, 0.55], bit: [0.95, 0.85, 0.55], water: [0.08, 0.55, 0.75] },
  haunted: { name: 'HAUNTED GRAVEYARD', fog: [0.13, 0.11, 0.24], sky: [0.04, 0.03, 0.1], cloud: [0.25, 0.2, 0.38], den: 0.01, stars: 1, moon: 1, low: [0.17, 0.27, 0.22], high: [0.3, 0.4, 0.3], stone: [0.32, 0.33, 0.42], cap: [0.2, 0.3, 0.24], wall: [0.18, 0.17, 0.27], leaf: [[0.25, 0.18, 0.3], [0.3, 0.22, 0.34]], trunk: [0.17, 0.12, 0.17], tree: 'dead', tuft: [0.28, 0.36, 0.24], rock: [0.3, 0.3, 0.38], bit: [0.35, 0.5, 0.35] },
  canyon: { name: 'RED CANYON', fog: [0.78, 0.5, 0.42], sky: [0.25, 0.55, 0.88], cloud: [0.98, 0.86, 0.76], den: 0.0065, low: [0.62, 0.28, 0.13], high: [0.88, 0.52, 0.22], stone: [0.66, 0.27, 0.14], cap: [0.86, 0.5, 0.24], wall: [0.55, 0.2, 0.12], leaf: [[0.36, 0.46, 0.18], [0.46, 0.55, 0.2]], trunk: [0.35, 0.2, 0.12], tree: 'round', tuft: [0.7, 0.55, 0.22], rock: [0.6, 0.3, 0.18], bit: [0.85, 0.45, 0.2] },
  city: { name: 'NEON ROOFTOPS', fog: [0.1, 0.06, 0.22], sky: [0.02, 0.01, 0.07], cloud: [0.35, 0.1, 0.42], den: 0.007, stars: 1, moon: 1, low: [0.1, 0.1, 0.15], high: [0.14, 0.14, 0.2], stone: [0.16, 0.15, 0.26], cap: [0.28, 0.27, 0.4], wall: [0.13, 0.09, 0.22], leaf: [[1, 0.2, 0.75], [0.15, 0.95, 1]], trunk: [0.3, 0.3, 0.4], tree: 'lamp', tuft: [0.3, 0.3, 0.4], rock: [0.24, 0.24, 0.32], bit: [0.6, 0.6, 0.75] }
};
let T = LOOK.jungle;
/* a layout changes the time of day as well: the same world, lit differently */
const BRIGHT = {
  jungle: { stars: 0, moon: 0, fog: [0.46, 0.66, 0.9], sky: [0.06, 0.26, 0.7], cloud: [0.92, 0.95, 1], low: [0.14, 0.34, 0.08], high: [0.27, 0.46, 0.1], stone: [0.55, 0.45, 0.34], cap: [0.32, 0.62, 0.12], wall: [0.45, 0.42, 0.34], leaf: [[0.09, 0.42, 0.14], [0.22, 0.58, 0.12]] },
  volcano: { fog: [0.52, 0.2, 0.12], sky: [0.22, 0.07, 0.08], low: [0.27, 0.16, 0.14], high: [0.52, 0.31, 0.24], wall: [0.34, 0.19, 0.17] },
  desert: { fog: [0.98, 0.82, 0.6] }, snow: { fog: [0.8, 0.9, 1] }, canyon: { fog: [0.95, 0.76, 0.62] }, beach: { fog: [0.7, 0.92, 1] }, candy: { fog: [1, 0.82, 0.92] }
};
for (const k in LOOK) { Object.assign(LOOK[k], BRIGHT[k]); LOOK[k].den *= 0.42; }
const HOURS = [null, { tint: [1.18, 0.92, 0.76], sky: [1.3, 0.85, 0.75] }, { tint: [0.62, 0.7, 1.02], sky: [0.25, 0.3, 0.6], stars: 1, moon: 1 }, { tint: [1.08, 0.94, 1.08], sky: [1.2, 0.9, 1.1] }, { tint: [0.92, 1.02, 1.02], sky: [0.8, 0.95, 1], den: 1.5 }];
const lookOf = id => {
  const base = LOOK[Arena.worldOf(id)] || LOOK.jungle, i = Arena.LAYOUTS.findIndex(q => q[0] === Arena.layoutOf(id)), h = i > 0 ? HOURS[i % HOURS.length] : null;
  if (!h) return base;
  const mul = (c, k) => c.map((v, n) => Math.min(1, v * k[n])), out = Object.assign({}, base, { fog: mul(base.fog, h.tint), sky: mul(base.sky, h.sky), cloud: mul(base.cloud, h.tint), low: mul(base.low, h.tint), high: mul(base.high, h.tint), stone: mul(base.stone, h.tint), cap: mul(base.cap, h.tint), wall: mul(base.wall, h.tint) });
  if (h.stars) out.stars = 1; if (h.moon) out.moon = 1; if (h.den) out.den = base.den * h.den;
  return out;
};
/* and no two rounds are lit quite the same */
const shade = (look, seed) => {
  const R = Arena.rng(seed * 131 + 7), k = [0.86 + R() * 0.28, 0.86 + R() * 0.28, 0.86 + R() * 0.28], mul = c => c.map((v, n) => Math.min(1, v * k[n]));
  return Object.assign({}, look, { fog: mul(look.fog), sky: mul(look.sky), low: mul(look.low), high: mul(look.high), stone: mul(look.stone), cap: mul(look.cap), wall: mul(look.wall) });
};
const mapName = id => { const k = Arena.layoutOf(id), l = Arena.LAYOUTS.find(q => q[0] === k); return tr((LOOK[Arena.worldOf(id)] || LOOK.jungle).name) + (k && l ? ' · ' + tr(l[1]) : ''); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

/* ---------- small maths ---------- */
const mul = (a, b) => {          /* written out: it runs thousands of times a frame */
  const o = new Float32Array(16);
  o[0] = a[0] * b[0] + a[4] * b[1] + a[8] * b[2] + a[12] * b[3]; o[1] = a[1] * b[0] + a[5] * b[1] + a[9] * b[2] + a[13] * b[3]; o[2] = a[2] * b[0] + a[6] * b[1] + a[10] * b[2] + a[14] * b[3]; o[3] = a[3] * b[0] + a[7] * b[1] + a[11] * b[2] + a[15] * b[3];
  o[4] = a[0] * b[4] + a[4] * b[5] + a[8] * b[6] + a[12] * b[7]; o[5] = a[1] * b[4] + a[5] * b[5] + a[9] * b[6] + a[13] * b[7]; o[6] = a[2] * b[4] + a[6] * b[5] + a[10] * b[6] + a[14] * b[7]; o[7] = a[3] * b[4] + a[7] * b[5] + a[11] * b[6] + a[15] * b[7];
  o[8] = a[0] * b[8] + a[4] * b[9] + a[8] * b[10] + a[12] * b[11]; o[9] = a[1] * b[8] + a[5] * b[9] + a[9] * b[10] + a[13] * b[11]; o[10] = a[2] * b[8] + a[6] * b[9] + a[10] * b[10] + a[14] * b[11]; o[11] = a[3] * b[8] + a[7] * b[9] + a[11] * b[10] + a[15] * b[11];
  o[12] = a[0] * b[12] + a[4] * b[13] + a[8] * b[14] + a[12] * b[15]; o[13] = a[1] * b[12] + a[5] * b[13] + a[9] * b[14] + a[13] * b[15]; o[14] = a[2] * b[12] + a[6] * b[13] + a[10] * b[14] + a[14] * b[15]; o[15] = a[3] * b[12] + a[7] * b[13] + a[11] * b[14] + a[15] * b[15];
  return o;
};
const chain = (...m) => m.reduce(mul);
const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const trans = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
const scale = (x, y, z) => { const m = ident(); m[0] = x; m[5] = y; m[10] = z; return m; };
const rx = a => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const ry = a => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const rz = a => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
const persp = (fov, asp, near, far) => { const f = 1 / Math.tan(fov / 2); return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ---------- shaders: flat facets, chunky pixel texture, teal fog, black ink ---------- */
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const cache = {}; return { p, u: n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
}
const worldProg = program(`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aK;
uniform mat4 uVP, uModel; uniform float uTime; out vec3 vN, vC, vL, vW; flat out float vK;
void main(){ vec4 w=uModel*vec4(aP,1.0);
  if(aK>5.5){ float b=fract(aP.y*3.0)*0.0+1.0; w.x+=sin(uTime*2.2+w.x*0.6+w.z*0.4)*0.13*aN.y*b; w.z+=cos(uTime*1.7+w.x*0.3+w.z*0.7)*0.09*aN.y*b; }
  vW=w.xyz; vL=aP; vN=mat3(uModel)*aN; vC=aC; vK=aK; gl_Position=uVP*w; }`, `
in vec3 vN, vC, vL, vW; flat in float vK; uniform vec3 uEye, uFog, uFur, uTan, uPant; uniform float uAlpha, uDen; out vec4 o;
uniform vec3 uSunDir, uSunCol, uSky, uGnd, uHaze, uTops[4]; uniform mat4 uSun; uniform highp sampler2DShadow uShadow; uniform float uShade, uTexel; uniform vec4 uL[8]; uniform vec3 uLc[8]; uniform int uLights;
/* 1 in the sun, 0 behind something: four looks round the spot, so shadow edges are soft */
float shade(vec3 n){ if(uShade<0.5) return 1.0; vec3 s=(uSun*vec4(vW+n*0.14,1.0)).xyz*0.5+0.5; if(s.x<0.0||s.x>1.0||s.y<0.0||s.y>1.0) return 1.0; float z=s.z-0.0006, t=uTexel*0.9;
  float turn=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(0.0671,0.00584))))*6.283, sum=0.0; for(int i=0;i<10;i++){ float a=turn+float(i)*2.39996, r=sqrt((float(i)+0.5)/10.0)*uTexel*2.3; sum+=texture(uShadow,vec3(s.xy+vec2(cos(a),sin(a))*r,z)); } return sum*0.1; }
float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
void main(){
  vec3 n=normalize(vN), c=vC;
  if(vK<0.5){ if(distance(vC,vec3(0.34,0.17,0.055))<0.012) c=uFur; else if(distance(vC,vec3(0.24,0.115,0.04))<0.012) c=uFur*0.7; else if(distance(vC,vec3(0.77,0.52,0.22))<0.012) c=uTan; else if(distance(vC,vec3(0.55,0.34,0.14))<0.012||distance(vC,vec3(0.7,0.46,0.19))<0.012) c=uTan*0.75; else if(distance(vC,vec3(0.11,0.12,0.19))<0.012) c=uPant;
    vec3 q=floor(vL*17.0+0.01); c*=0.86+h(q)*0.22+h(floor(vL*6.0))*0.08; }                     /* skin, fur, cloth */
  else if(vK<1.5){ vec3 q=floor(vW*vec3(1.0,0.0,1.0)+0.001); c*=0.84+h(q)*0.24+h(floor(vW*4.0))*0.1; }    /* grass in squares */
  else if(abs(vK-2.2)<0.05){ vec3 q=floor(vW*1.7); float bed=floor(vW.y/1.6+h(floor(vW*0.45))*0.6);          /* boulders: chunky pixels of rock, no mortar lines */
    c*=0.76+h(q)*0.26+h(floor(vW*5.0))*0.1+h(vec3(bed,2.0,5.0))*0.16;
    if(n.y>0.72){ vec3 t=floor(vW*vec3(1.6,0.0,1.6)); c=(vW.y<78.0?uTops[0]:vW.y<158.0?uTops[1]:vW.y<238.0?uTops[2]:uTops[3])*(0.82+h(t)*0.3+h(floor(vW*5.0))*0.1); } }
  else if(vK<2.5){ float u=abs(n.x)>abs(n.z)?vW.z:vW.x, row=floor(vW.y/0.9), s=u/1.8+mod(row,2.0)*0.5;     /* stone blocks */
    float line=step(fract(s),0.05)+step(fract(vW.y/0.9),0.09); c*=(0.82+h(vec3(floor(s),row,1.0))*0.28+h(floor(vW*5.0))*0.14)*(line>0.0?0.66:1.0);
    if(n.y>0.72){ vec3 q=floor(vW*vec3(1.6,0.0,1.6)); c=(vW.y<78.0?uTops[0]:vW.y<158.0?uTops[1]:vW.y<238.0?uTops[2]:uTops[3])*(0.82+h(q)*0.3+h(floor(vW*5.0))*0.1); } }
  else if(vK<3.5){ c*=0.7+h(floor(vW*3.2))*0.55; }                                                        /* leaves */
  else if(vK<4.5){ o=vec4(c,uAlpha); return; }                                                            /* flat: glints, shadows, glowing things */
  else if(vK>5.5){ float d3=length(vW-uEye); o=vec4(mix(c*1.08,uFog,clamp(1.0-exp(-pow(d3*uDen,1.6)),0.0,0.93)),uAlpha*0.5); return; }
  else if(vK<5.5){ float d2=length(vW-uEye); o=vec4(mix(c,uFog,clamp(1.0-exp(-pow(d2*uDen*0.6,1.6)),0.0,0.8)),uAlpha); return; }   /* neon and lava: glows through the haze */
  /* the sun in soft steps, light bounced from the sky above and the ground below, and whatever glows nearby */
  float sun=dot(n,uSunDir), sh=shade(n);
  float diff=smoothstep(-0.04,0.28,sun)*0.62+smoothstep(0.42,0.66,sun)*0.38;
  vec3 lit=mix(uGnd,uSky,n.y*0.5+0.5)+uSunCol*diff*sh;
  for(int i=0;i<uLights;i++){ vec3 to=uL[i].xyz-vW; float far=length(to)+0.001, a=clamp(1.0-far/uL[i].w,0.0,1.0); lit+=uLc[i]*a*a*(0.4+0.6*max(dot(n,to/far),0.0)); }
  c*=lit;
  c-=max(c-0.78,0.0)*0.7;          /* bright places roll off instead of going flat white */
  if(vK<0.5){ float rim=pow(1.0-abs(dot(n,normalize(uEye-vW))),3.0); c+=rim*mix(uFog,vec3(1.0,0.92,0.7),0.55)*(0.3+0.25*sh); }          /* a bright edge lifts them off the ground */
  c*=0.93+0.07*clamp(vW.y*0.25+0.4,0.0,1.0);
  float d=length(vW-uEye), f=1.0-exp(-pow(d*uDen,1.6));
  vec3 air=uFog+uHaze*pow(max(dot(normalize(vW-uEye),normalize(vec3(uSunDir.x,0.12,uSunDir.z))),0.0),5.0);          /* the haze warms toward the sun */
  float mist=exp(-max(vW.y,0.0)/20.0)*smoothstep(50.0,280.0,d)*0.46; c=mix(c,vec3(0.62,0.76,0.94),mist);
  o=vec4(mix(c,air,clamp(f,0.0,0.93)),abs(vK-1.25)<0.1?uAlpha*0.5:uAlpha);          /* 1.25: the ground itself */
}`);
/* ---------- sunlight and shadows. The standing world is looked at once from the sun when a map is built ---------- */
const SUN = norm([-0.5, 0.62, 0.42]);
/* sun, light from the sky, light off the ground, and the haze toward the sun, for each sort of world */
const LIGHT = {
  day: [[0.84, 0.63, 0.36], [0.52, 0.66, 0.98], [0.5, 0.45, 0.46], [0.34, 0.2, 0.05]],
  desert: [[0.62, 0.48, 0.26], [0.66, 0.68, 0.86], [0.64, 0.52, 0.42], [0.22, 0.11, 0.02]],
  snow: [[0.46, 0.41, 0.3], [0.6, 0.7, 0.9], [0.5, 0.55, 0.68], [0.12, 0.08, 0.04]],
  candy: [[0.48, 0.38, 0.32], [0.66, 0.68, 0.88], [0.58, 0.5, 0.56], [0.14, 0.08, 0.08]],
  night: [[0.38, 0.5, 0.78], [0.64, 0.64, 0.94], [0.5, 0.46, 0.62], [0.05, 0.06, 0.14]],
  fire: [[0.66, 0.36, 0.22], [0.64, 0.54, 0.62], [0.76, 0.4, 0.26], [0.22, 0.06, 0]]
};
const lightFor = th => LIGHT[th === 'haunted' || th === 'space' || th === 'city' ? 'night' : th === 'volcano' ? 'fire' : th === 'desert' || th === 'canyon' ? 'desert' : th === 'snow' ? 'snow' : th === 'candy' ? 'candy' : 'day'];
/* a flat look straight down the sunbeams, wide enough for the whole arena */
const sunView = (() => {
  const f = [-SUN[0], -SUN[1], -SUN[2]], r = norm(cross(f, [0, 1, 0])), u = cross(r, f), S = 330, D = 520, MID = 120;          /* (the peak is tall: the sun looks at its middle) */
  return new Float32Array([r[0] / S, u[0] / S, f[0] / D, 0, r[1] / S, u[1] / S, f[1] / D, 0, r[2] / S, u[2] / S, f[2] / D, 0, -r[1] * MID / S, -u[1] * MID / S, -f[1] * MID / D, 1]);
})();
const depthProg = program(`layout(location=0) in vec3 aP; uniform mat4 uSun; void main(){ gl_Position=uSun*vec4(aP,1.0); }`, `void main(){}`);
let shadow = null, shadowKey = '';
function shadowMap(size) {
  const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.activeTexture(gl.TEXTURE0); return { tex, fb, size };
}
/* old-phone mode has none; phones and low graphics a coarser one. Made again only when the map or that choice changes,
   or a tree comes down */
let dugSeen = 0, dugAt = 0;
function shadowDug() { if (G.L.dug !== dugSeen && clock - dugAt > 1.2) { dugSeen = G.L.dug; dugAt = clock; } return dugSeen; }          /* new holes are relit, but not more than about once a second */
function bakeShadows() {
  const size = LITE() ? 1 : PHONE || Settings.get('low') ? 2048 : Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), key = world.stamp + ':' + size + ':' + G.L.cyls.filter(c => c.gone).length + ':' + shadowDug();
  if (key === shadowKey) return; shadowKey = key;
  if (!shadow || shadow.size !== size) { if (shadow) { gl.deleteFramebuffer(shadow.fb); gl.deleteTexture(shadow.tex); } shadow = shadowMap(size); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb); gl.viewport(0, 0, size, size); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
  if (size > 1) {
    gl.useProgram(depthProg.p); gl.uniformMatrix4fv(depthProg.u('uSun'), false, sunView); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    const cast = m => { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); };
    world.ground.forEach(cast); if (window.SCENERY) window.SCENERY.forEach(cast); world.land.forEach(t => t.forEach(cast)); world.walls.forEach(q => q.mesh.forEach(cast)); world.crowns.forEach((m, i) => { if (!G.L.cyls[i] || !G.L.cyls[i].gone) cast(m); }); world.deco[0].forEach(cast);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(null);
  }
}
/* the eight glows nearest the camera */
const glowAt = new Float32Array(32), glowCol = new Float32Array(24);
function glows(eye) {
  const all = HUI && HUI.lights ? HUI.lights() : window.GAME && window.GAME.lights ? window.GAME.lights() : [], near = all.sort((a, b) => Math.hypot(a[0] - eye[0], a[2] - eye[2]) - Math.hypot(b[0] - eye[0], b[2] - eye[2])).slice(0, LITE() ? 0 : 8);
  near.forEach((q, i) => { glowAt.set(q.slice(0, 4), i * 4); glowCol.set(q.slice(4, 7), i * 3); });
  return near.length;
}
const fullVS = `out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;
const inkProg = program(fullVS, `
in vec2 vUv; uniform sampler2D uTex; uniform highp sampler2D uDepth; uniform vec2 uPx; uniform float uInk, uSpeed, uTime; uniform vec3 uSun2; out vec4 o;
float z(vec2 p){ float d=texture(uDepth,p).r*2.0-1.0; return 2.0*0.12*900.0/(900.12-d*899.88); }
void main(){
  vec3 c=texture(uTex,vUv).rgb; float m=z(vUv), e=0.0;
  for(int i=0;i<4;i++){ vec2 k=(i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(1,1):vec2(1,-1))*uPx*uInk;
    float a=z(vUv+k), b=z(vUv-k); e=max(e,(2.0/m-1.0/a-1.0/b)*m); }
  float ink=smoothstep(0.045,0.09,e)*(1.0-smoothstep(24.0,75.0,m))*step(0.75,texture(uTex,vUv).a);
  c=mix(c,c*0.2,ink*0.9);
  if(m<120.0){ float spin=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(0.0671,0.00584))))*6.283, occ=0.0, rad=clamp(0.55/m,0.004,0.06);
    for(int i=0;i<8;i++){ float a=spin+float(i)*0.785, r=rad*(0.35+0.65*fract(float(i)*0.618)); vec2 off=vec2(cos(a)*uPx.x/uPx.y,sin(a))*r;
      float both=(m-z(vUv+off))+(m-z(vUv-off)); occ+=smoothstep(0.03,0.5,both)*(1.0-smoothstep(0.9,3.0,both)); }
    c*=mix(vec3(1.0),vec3(0.5,0.46,0.66),clamp(occ/8.0*1.25,0.0,0.8)*(1.0-smoothstep(60.0,120.0,m))); }
  if(uSun2.z>0.0){ vec2 step2=(uSun2.xy-vUv)/24.0; vec2 p=vUv; float lit=0.0, w=1.0; for(int i=0;i<24;i++){ p+=step2; if(p.x>0.0&&p.x<1.0&&p.y>0.0&&p.y<1.0) lit+=step(600.0,z(p))*w; w*=0.93; }
    c+=vec3(1.0,0.82,0.5)*lit*0.0085*uSun2.z*(1.0-smoothstep(0.2,1.3,distance(vUv,uSun2.xy))); }
  /* bright things glow a little, and the colours get a lift */
  vec3 glow=vec3(0.0); for(int i=0;i<8;i++){ float a=float(i)*0.785; vec3 s2=texture(uTex,vUv+vec2(cos(a),sin(a))*uPx*(i%2==0?3.5:6.0)).rgb; glow+=max(s2-0.76,0.0); }
  c+=glow*vec3(0.24,0.22,0.19);
  float lum=dot(c,vec3(0.3,0.6,0.1)); c=mix(vec3(lum),c,1.22); c=(c-0.5)*1.1+0.505; c*=vec3(1.04,1.0,0.96);
  vec2 v=vUv-0.5; float r=length(v*vec2(1.0,0.8)), a=atan(v.y,v.x);
  float streak=fract(sin(floor(a*38.0)*91.7+floor(uTime*24.0)*13.1)*4375.5);
  c=mix(c,vec3(0.93,0.98,1.0),step(0.86,streak)*smoothstep(0.27,0.55,r)*uSpeed*0.75);
  c*=1.0-dot(v,v)*0.42;
  o=vec4(pow(c,vec3(0.93)),1.0);
}`);
const skyProg = program(fullVS, `
in vec2 vUv; uniform vec3 uF, uR, uU, uFog, uTop, uCloud; uniform float uStars, uMoon, uPlanet; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 d=normalize(uF+uR*(vUv.x*2.0-1.0)+uU*(vUv.y*2.0-1.0));
  vec3 c=mix(uFog,uTop,smoothstep(0.02,0.7,d.y));
  vec2 p=floor(vec2(atan(d.x,d.z)*26.0,d.y*60.0));
  if(uStars>0.5){ vec2 q=floor(vec2(atan(d.x,d.z)*110.0,d.y*190.0)); if(d.y>0.04&&h(q)>0.992) c=vec3(0.6+h(q.yx)*0.4); }
  float cl=noise(p/vec2(14.0,7.0))*0.7+noise(p/vec2(5.0,3.0))*0.3;
  if(d.y>0.06&&cl>0.62) c=mix(c,uCloud,0.75);
  if(uMoon>0.5){ float m=distance(floor(d*130.0)/130.0,normalize(vec3(-0.4,0.42,-0.82))); if(m<0.075) c=vec3(0.92,0.93,0.82)*(h(floor(d.xy*60.0))>0.8?0.85:1.0); else c+=vec3(0.25,0.25,0.3)*max(0.0,1.0-(m-0.075)*9.0); }
  if(uPlanet>0.5){ vec3 pd=normalize(vec3(0.5,0.36,-0.79)), q=floor(d*120.0)/120.0; float m=distance(q,pd); if(m<0.16){ float lit=clamp(0.5+dot(q-pd,vec3(-4.0,3.0,0.0)),0.2,1.0); c=(noise(q.xy*26.0)>0.56?vec3(0.2,0.6,0.25):vec3(0.12,0.35,0.85))*lit; } }
  float sd=max(dot(d,normalize(vec3(-0.45,0.42,-0.79))),0.0); if(uStars<0.5) c+=vec3(1.0,0.86,0.55)*(pow(sd,400.0)*1.2+pow(sd,14.0)*0.22);
  o=vec4(c,1.0);
}`);

/* ---------- building shapes: every face flat ---------- */
function Shape() { this.v = []; }
Shape.prototype.tri = function (a, b, c, col, k, mid) {
  let n = norm(cross(sub(b, a), sub(c, a)));
  if (mid) { const out = sub(times(add(add(a, b), c), 1 / 3), mid); if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = times(n, -1); }
  for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], k || 0);
};
Shape.prototype.blade = function (a, b, tip, col) { for (const [p, w, k] of [[a, 0, 0.8], [b, 0, 0.8], [tip, 1, 1.35]]) this.v.push(p[0], p[1], p[2], 0, w, 0, col[0] * k, col[1] * k, col[2] * k, 6); };
Shape.prototype.quad = function (a, b, c, d, col, k, mid) { this.tri(a, b, c, col, k, mid); this.tri(a, c, d, col, k, mid); };
Shape.prototype.blob = function (c, r, col, k, seg, rows, lump, rand) {
  seg = seg || 8; rows = rows || 5; const g = [];
  for (let i = 0; i <= rows; i++) { g.push([]); const v = i / rows * Math.PI; for (let j = 0; j < seg; j++) { const u = (j + (i % 2) * 0.5) / seg * 6.283, m = lump && i && i < rows ? 1 - lump + rand() * lump * 2 : 1; g[i].push([c[0] + Math.sin(v) * Math.cos(u) * r[0] * m, c[1] - Math.cos(v) * r[1] * m, c[2] + Math.sin(v) * Math.sin(u) * r[2] * m]); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = g[i][j], b = g[i][(j + 1) % seg], d = g[i + 1][j], e = g[i + 1][(j + 1) % seg]; if (i) this.tri(a, b, e, col, k, c); if (i < rows - 1) this.tri(a, e, d, col, k, c); else this.tri(a, b, d, col, k, c); }
  return this;
};
/* a tapered limb from a to b, with rounded-off ends */
Shape.prototype.limb = function (a, b, r0, r1, col, k, sides) {
  sides = sides || 7; const d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), t = cross(d, s), mid = times(add(a, b), 0.5);
  const ring = (p, r) => Array.from({ length: sides }, (_, i) => { const q = i / sides * 6.283; return add(p, add(times(s, Math.cos(q) * r), times(t, Math.sin(q) * r))); });
  const rings = [ring(add(a, times(d, -r0 * 0.5)), r0 * 0.55), ring(a, r0), ring(b, r1), ring(add(b, times(d, r1 * 0.5)), r1 * 0.55)];
  for (let n = 0; n < 3; n++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; this.quad(rings[n][i], rings[n][j], rings[n + 1][j], rings[n + 1][i], col, k, mid); }
  return this;
};
Shape.prototype.box = function (c, s, col, k) {
  const p = i => [c[0] + (i & 1 ? s[0] : -s[0]) / 2, c[1] + (i & 2 ? s[1] : -s[1]) / 2, c[2] + (i & 4 ? s[2] : -s[2]) / 2];
  for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) this.quad(p(f[0]), p(f[1]), p(f[2]), p(f[3]), col, k, c);
  return this;
};
function mesh(shape) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(shape.v), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o * 4); });
  gl.bindVertexArray(null);
  let r = 0; for (let i = 0; i < shape.v.length; i += 10) r = Math.max(r, shape.v[i] * shape.v[i] + shape.v[i + 1] * shape.v[i + 1] + shape.v[i + 2] * shape.v[i + 2]);
  return { vao, buf, count: shape.v.length / 10, r: Math.sqrt(r) };          /* r: how far the shape reaches from its own middle */
}
const drop = m => { gl.deleteBuffer(m.buf); gl.deleteVertexArray(m.vao); };
const part = build => { const s = new Shape(); build(s); return mesh(s); };
/* a big standing shape cut into squares of land, so that only the squares in view are drawn. Each keeps the middle and
   reach of what is really in it, so a wide wall or a long triangle is never cut off */
const TILE = 40;
function tiles(shape) {
  const v = shape.v, cells = new Map();
  for (let i = 0; i < v.length; i += 30) {
    const key = Math.floor((v[i] + v[i + 10] + v[i + 20]) / 3 / TILE) + ',' + Math.floor((v[i + 2] + v[i + 12] + v[i + 22]) / 3 / TILE);
    let list = cells.get(key); if (!list) cells.set(key, list = []); for (let j = 0; j < 30; j++) list.push(v[i + j]);
  }
  return [...cells.values()].map(list => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < list.length; i += 10) for (let k = 0; k < 3; k++) { if (list[i + k] < lo[k]) lo[k] = list[i + k]; if (list[i + k] > hi[k]) hi[k] = list[i + k]; }
    const m = mesh({ v: list }); m.mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; m.span = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 1.5; delete m.r; return m;
  });
}

/* ---------- the monkey: brown, black shades, dark trousers, great big tan fists ---------- */
const FUR = [0.34, 0.17, 0.055], FURD = [0.24, 0.115, 0.04], TAN = [0.77, 0.52, 0.22], TAND = [0.55, 0.34, 0.14], PANT = [0.11, 0.12, 0.19], BLACK = [0.015, 0.015, 0.02], WHITE = [0.9, 0.93, 0.95];
function headShape(s, shades, bare) {
    s.blob([0, 0.17, 0.03], [0.29, 0.3, 0.27], FUR, 0, 12, 9);
    s.blob([0, 0.38, 0.05], [0.19, 0.15, 0.2], FUR, 0, 10, 6);
    for (let i = -2; i <= 2; i++) s.limb([i * 0.055, 0.45 - Math.abs(i) * 0.02, -0.02], [i * 0.1, 0.6 - Math.abs(i) * 0.05, 0.06], 0.05, 0.006, i % 2 ? FURD : FUR, 0, 5);          /* a tuft of hair */
    for (const x of [-1, 1]) {
      s.blob([x * 0.11, 0.26, -0.19], [0.13, 0.085, 0.09], TAN, 0, 9, 6);
      s.blob([x * 0.32, 0.17, 0.02], [0.08, 0.14, 0.11], TAN, 0, 10, 7); s.blob([x * 0.355, 0.17, -0.01], [0.048, 0.085, 0.065], TAND, 0, 8, 5); s.blob([x * 0.37, 0.15, -0.03], [0.022, 0.035, 0.03], FURD, 0, 6, 4);
      for (let i = 0; i < 3; i++) s.limb([x * 0.22, 0.02 - i * 0.06, -0.02], [x * (0.36 - i * 0.02), -0.04 - i * 0.075, 0.05], 0.055, 0.006, FUR, 0, 5);          /* cheek fur */
    }
    s.blob([0, 0.13, -0.19], [0.2, 0.15, 0.1], TAN, 0, 11, 6);
    s.blob([0, -0.02, -0.22], [0.25, 0.19, 0.2], TAN, 0, 13, 8);
    s.blob([0, 0.09, -0.385], [0.095, 0.06, 0.055], TAN, 0, 9, 5);
    for (const x of [-1, 1]) s.blob([x * 0.042, 0.086, -0.432], [0.022, 0.018, 0.014], BLACK, 4, 6, 4);
    s.box([0, -0.055, -0.418], [0.2, 0.022, 0.02], FURD); for (const x of [-1, 1]) s.box([x * 0.12, -0.03, -0.397], [0.06, 0.022, 0.02], FURD);
    for (const x of [-1, 0, 1]) s.box([x * 0.038, -0.072, -0.416], [0.03, 0.022, 0.012], WHITE, 4);
  if (bare) { for (const x of [-1, 1]) { s.blob([x * 0.11, 0.21, -0.29], [0.055, 0.045, 0.025], WHITE, 4, 8, 5); s.blob([x * 0.1, 0.205, -0.31], [0.026, 0.03, 0.012], BLACK, 4, 6, 4); } return; }
  if (!shades) { for (const x of [-1, 1]) { s.box([x * 0.12, 0.2, -0.3], [0.09, 0.05, 0.03], [0.9, 0.16, 0.05], 4); s.box([x * 0.12, 0.2, -0.318], [0.03, 0.035, 0.008], BLACK, 4); s.limb([x * 0.02, 0.245, -0.31], [x * 0.24, 0.32, -0.26], 0.05, 0.035, FURD); } return; }
    for (const x of [-1, 1]) {
      s.box([x * 0.13, 0.205, -0.318], [0.21, 0.12, 0.05], BLACK, 4); s.box([x * 0.13, 0.2, -0.347], [0.175, 0.085, 0.012], [0.06, 0.08, 0.13], 4);
      s.box([x * 0.17 - 0.012, 0.228, -0.356], [0.04, 0.03, 0.006], WHITE, 4); s.box([x * 0.135 - 0.012, 0.205, -0.356], [0.022, 0.022, 0.006], [0.55, 0.7, 0.85], 4); s.box([x * 0.105 - 0.012, 0.18, -0.356], [0.012, 0.012, 0.006], [0.4, 0.55, 0.7], 4);
      s.box([x * 0.27, 0.24, -0.17], [0.035, 0.035, 0.3], BLACK, 4);
    }
    s.box([0, 0.245, -0.32], [0.07, 0.03, 0.035], BLACK, 4); s.box([0, 0.272, -0.312], [0.48, 0.032, 0.052], [0.85, 0.62, 0.12], 4);
}
const MONKEY = {
  torso: part(s => { s.blob([0, 0.18, 0.04], [0.31, 0.32, 0.25], FUR, 0, 12, 8); s.blob([0, 0.13, -0.17], [0.22, 0.2, 0.11], TAN, 0, 11, 7); for (const y of [0.2, 0.08]) s.box([0, y, -0.272], [0.16, 0.012, 0.012], TAND); s.box([0, 0.14, -0.276], [0.012, 0.2, 0.012], TAND); }),
  chest: part(s => {
    s.blob([0, 0.5, 0.02], [0.53, 0.41, 0.37], FUR, 0, 14, 9); s.blob([0, 0.4, -0.23], [0.33, 0.29, 0.14], TAN, 0, 12, 8);
    for (const x of [-1, 1]) { s.blob([x * 0.16, 0.48, -0.29], [0.17, 0.14, 0.09], TAN, 0, 10, 6); s.blob([x * 0.43, 0.66, 0.02], [0.2, 0.19, 0.22], FUR, 0, 10, 7); for (let i = 0; i < 4; i++) s.limb([x * (0.4 + i * 0.03), 0.66 - i * 0.09, 0.1], [x * (0.6 - i * 0.01), 0.6 - i * 0.12, 0.2], 0.07, 0.008, i % 2 ? FURD : FUR, 0, 5); }
    for (let i = -2; i <= 2; i++) s.limb([i * 0.13, 0.82 - Math.abs(i) * 0.04, 0.2], [i * 0.17, 0.95 - Math.abs(i) * 0.06, 0.36], 0.08, 0.008, FUR, 0, 5);
    for (let i = 0; i <= 10; i++) { const a = -1.25 + i * 0.25; s.blob([Math.sin(a) * 0.27, 0.7 - Math.cos(a) * 0.2, -0.31 - Math.cos(a) * 0.075], [0.035, 0.035, 0.026], [1, 0.76, 0.12], 0, 6, 4); }          /* the gold chain */
    s.blob([0, 0.45, -0.41], [0.06, 0.065, 0.03], [1, 0.82, 0.2], 4, 9, 5);
  }),
  hips: part(s => { s.blob([0, 0, 0.02], [0.33, 0.22, 0.26], PANT, 0, 12, 7); s.box([0, 0.13, -0.02], [0.54, 0.075, 0.46], [0.07, 0.07, 0.12]); s.box([0, 0.13, -0.26], [0.13, 0.1, 0.03], [1, 0.76, 0.12], 4); for (const x of [-1, 1]) s.box([x * 0.19, -0.02, -0.215], [0.11, 0.09, 0.04], PANT); }),
  head: part(s => headShape(s, true)),
  angry: part(s => headShape(s, false)),
  bare: part(s => headShape(s, false, true)),
  specs: part(s => { for (const x of [-1, 1]) { s.box([x * 0.13, 0.205, -0.315], [0.205, 0.115, 0.05], BLACK, 4); s.box([x * 0.13, 0.2, -0.343], [0.175, 0.085, 0.012], [0.05, 0.06, 0.09], 4); } s.box([0, 0.27, -0.31], [0.47, 0.03, 0.05], BLACK, 4); }),
  upper: part(s => { s.blob([0, -0.02, 0], [0.21, 0.21, 0.21], FUR, 0, 11, 7); s.limb([0, -0.04, 0], [0, -0.42, 0], 0.175, 0.128, FUR, 0, 10); s.blob([0, -0.17, -0.04], [0.15, 0.14, 0.14], FUR, 0, 9, 6); }),
  fore: part(s => { s.limb([0, 0, 0], [0, -0.33, 0], 0.128, 0.175, FUR, 0, 10); s.limb([0, -0.28, 0], [0, -0.36, 0], 0.178, 0.162, FURD, 0, 10); for (let i = 0; i < 3; i++) s.limb([0, -0.14 - i * 0.04, 0.12], [0.02 * (i - 1), -0.05 - i * 0.05, 0.24], 0.05, 0.006, FUR, 0, 5); }),
  hand: part(s => {
    s.blob([0, -0.11, -0.02], [0.2, 0.17, 0.19], TAN, 0, 11, 7);
    for (let i = 0; i < 4; i++) { const x = -0.12 + i * 0.08, col = i % 2 ? TAN : [0.7, 0.46, 0.19]; s.limb([x, -0.11, -0.14], [x, -0.19, -0.19], 0.042, 0.04, col, 0, 6); s.limb([x, -0.19, -0.19], [x, -0.26, -0.13], 0.038, 0.032, col, 0, 6); s.blob([x, -0.135, -0.2], [0.03, 0.028, 0.026], TAND, 0, 6, 4); }
    s.limb([0.16, -0.05, -0.06], [0.17, -0.16, -0.16], 0.06, 0.045, TAN, 0, 8);
  }),
  thigh: part(s => s.limb([0, 0.02, 0], [0, -0.22, 0], 0.175, 0.132, PANT, 0, 10)),
  shin: part(s => { s.limb([0, 0, 0], [0, -0.2, 0], 0.132, 0.112, PANT, 0, 10); s.limb([0, -0.16, 0], [0, -0.21, 0], 0.135, 0.132, [0.07, 0.07, 0.12], 0, 10); }),
  foot: part(s => { s.blob([0, -0.07, -0.08], [0.155, 0.095, 0.22], TAN, 0, 11, 6); for (let i = -1; i <= 1; i++) { s.limb([i * 0.085, -0.09, -0.22], [i * 0.095, -0.115, -0.32], 0.045, 0.036, TAN, 0, 6); } s.limb([0.11, -0.06, -0.08], [0.2, -0.1, -0.18], 0.05, 0.035, TAND, 0, 6); })
};
const HIP = 0.6;
/* ---------- climbing: hands and feet take hold of real spots on the wall ---------- */
const ARM = [0.42, 0.5], LEG = [0.22, 0.29];
const point = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
/* a limb segment from a towards b (the mesh hangs down its own -y), its back turned to `back` */
function segment(a, b, len, back) {
  const yv = times(sub(a, b), 1 / len), u = norm(yv); let z = sub(back, times(u, back[0] * u[0] + back[1] * u[1] + back[2] * u[2])); z = norm(Math.hypot(...z) < 0.01 ? [u[1], -u[0], 0] : z);
  const x = cross(u, z);
  return new Float32Array([x[0], x[1], x[2], 0, yv[0], yv[1], yv[2], 0, z[0], z[1], z[2], 0, a[0], a[1], a[2], 1]);
}
/* two bones from a root to a target, the joint bending towards `pole` */
function reach(root, target, [l1, l2], pole) {
  const d = sub(target, root), dist = Math.hypot(...d) || 1e-4, dir = times(d, 1 / dist), stretch = clamp(dist / ((l1 + l2) * 0.98), 1, l1 < 0.3 ? 1.3 : 1.7), a = l1 * stretch, b = l2 * stretch, far = Math.min(dist, (a + b) * 0.999);
  const along = (a * a - b * b + far * far) / (2 * far), off = Math.sqrt(Math.max(0, a * a - along * along));
  const side = norm(sub(pole, times(dir, pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2])));
  return add(add(root, times(dir, along)), times(side, off));
}
/* the spot on the wall a given distance sideways of him, at a given height, standing `proud` of the surface */
function wallSpot(p, n, top, side, y, proud) {
  const L = G.L, tx = -n[1], tz = n[0];
  let x = p.pos[0] - n[0] * Arena.R + tx * side, z = p.pos[2] - n[1] * Arena.R + tz * side;
  const cliff = L.tiers && L.tiers.find((t, k) => k && Math.abs(t.y - top) < 0.1 && Math.abs(Math.hypot(p.pos[0], p.pos[2]) - Arena.wallAt(t, Math.atan2(p.pos[2], p.pos[0]))) < 1.6);
  if (cliff) { const a = Math.atan2(z, x), q = Arena.wallAt(cliff, a) + proud; return [Math.cos(a) * q, Math.min(y, top + 0.04), Math.sin(a) * q]; }
  const trunk = L.cyls.find(c => Math.hypot(p.pos[0] - c.x, p.pos[2] - c.z) < c.r + Arena.R + 0.15 && p.pos[1] < c.y1);
  if (trunk) { const k = (trunk.r + proud) / (Math.hypot(x - trunk.x, z - trunk.z) || 1); x = trunk.x + (x - trunk.x) * k; z = trunk.z + (z - trunk.z) * k; }
  else {
    const box = L.boxes.find(b => p.pos[0] > b.x0 - Arena.R - 0.15 && p.pos[0] < b.x1 + Arena.R + 0.15 && p.pos[2] > b.z0 - Arena.R - 0.15 && p.pos[2] < b.z1 + Arena.R + 0.15 && p.pos[1] < b.y1);
    if (box) { if (n[0]) z = clamp(z, box.z0 + 0.1, box.z1 - 0.1); else x = clamp(x, box.x0 + 0.1, box.x1 - 0.1); }
    x += n[0] * proud; z += n[1] * proud;
  }
  return [x, Math.min(y, top + 0.04), z];
}
function gripWall(out, p, chest, root) {
  const n = p.mantle ? p.mantle.n : p.wall.n, top = p.mantle ? p.mantle.top : p.wall.top, away = [n[0], 0, n[1]], tan = [-n[1], 0, n[0]], y = p.pos[1];
  const body = view === 1 ? out.filter(([mesh]) => mesh !== MONKEY.head) : out;
  if (!p.mantle) for (const [, m] of body) { m[12] += n[0] * 0.1; m[14] += n[1] * 0.1; }          /* room for his nose */
  /* which shoulder is on which side depends on the way he faces: s = -1 is his left, and tan points to his left */
  const spot = (s, h, proud) => wallSpot(p, n, top, -s * (proud > 0.12 ? 0.66 : 0.36), h, proud);
  let g = shown.grip;
  const cyc = Math.floor(p.pull), k = p.pull % 1;
  if (!g) g = shown.grip = { cyc, hands: [-1, 1].map((s, i) => ({ cur: spot(s, y + 1.85 - i * 0.45, 0.17), from: null })), feet: [-1, 1].map((s, i) => ({ cur: spot(s * 0.8, y + 0.1 + i * 0.25, 0.1), from: null })) };
  if (cyc !== g.cyc) { g.cyc = cyc; const h = cyc % 2; g.hands[h].from = g.hands[h].cur.slice(); g.feet[1 - h].from = g.feet[1 - h].cur.slice(); }
  /* going sideways: each limb reaches ahead in the way he is going, and none ever crosses to the other side */
  const lv = p.mantle ? 0 : p.vel[0] * tan[0] + p.vel[2] * tan[2], flat = Math.abs(lv) > 0.3 && Math.abs(p.vel[1]) < 0.3;
  /* shimmying: opposite hand and foot move together. A limb is still on the wall for most of each step
     (sliding back under him exactly as fast as he goes) and only then lifts and reaches ahead */
  const STEP = 0.4, dir = lv < 0 ? -1 : 1, travelled = (p.pos[0] * tan[0] + p.pos[2] * tan[2]) * dir / (STEP / 0.62);
  const shimmy = (limb, s, goalY, proud, width, off) => {
    const u = (((travelled + off) % 1) + 1) % 1, swing = u < 0.62 ? 0 : (u - 0.62) / 0.38, along = u < 0.62 ? STEP / 2 - STEP * u / 0.62 : -STEP / 2 + STEP * swing * swing * (3 - 2 * swing), lift = Math.sin(swing * Math.PI);
    const to = wallSpot(p, n, top, -s * width + dir * along, goalY + lift * 0.1, proud + lift * 0.14);
    limb.cur = limb.cur.map((v, j) => lerp(v, to[j], 0.45)); limb.from = null;
    return limb.cur;
  };
  const move = (limb, s, goalY, proud, lo, hi, width) => {
    const own = o => -s * clamp(-s * o, 0.18, width + 0.5);
    if (limb.from) {          /* letting go, swinging up off the wall, and taking hold again */
      const u = clamp(k / 0.4, 0, 1), e = u * u * (3 - 2 * u), to = wallSpot(p, n, top, -s * width, goalY, proud), lift = Math.sin(u * Math.PI) * 0.16;
      limb.cur = [lerp(limb.from[0], to[0], e) + n[0] * lift, lerp(limb.from[1], to[1], e), lerp(limb.from[2], to[2], e) + n[1] * lift];
      if (u >= 1) limb.from = null;
    } else {          /* holding: it stays put while the body moves past it, until it is out of reach */
      const off = (limb.cur[0] - p.pos[0]) * tan[0] + (limb.cur[2] - p.pos[2]) * tan[2], want = wallSpot(p, n, top, own(off), clamp(limb.cur[1], y + lo, y + hi), proud);
      limb.cur = limb.cur.map((v, j) => lerp(v, want[j], 0.3));          /* out of reach: the grip slides, it never jumps */
    }
    return limb.cur;
  };
  const limbs = [];
  [-1, 1].forEach((s, i) => {
    const sh = point(chest, s * 0.52, 0.58, -0.04);
    let hand;
    if (p.mantle) {          /* both hands on the lip, pushing down as he comes up over it */
      const lip = wallSpot({ pos: [p.mantle.x0, p.mantle.y0, p.mantle.z0] }, n, top, -s * 0.42, top + 0.04, -0.06), down = [sh[0] - n[0] * 0.2, Math.max(top + 0.12, sh[1] - 0.85), sh[2] - n[1] * 0.2], let_go = clamp((p.mantle.t - 0.72) / 0.28, 0, 1);
      hand = lip.map((v, j) => lerp(v, down[j], let_go));
    } else if (flat) hand = shimmy(g.hands[i], s, y + 1.8, 0.17, 0.54, i ? 0.5 : 0);
    else hand = move(g.hands[i], s, y + 2.15, 0.17, 0.85, 2.3, 0.66);
    const elbow = reach(sh, hand, ARM, add(add(times(tan, -s), [0, -0.7, 0]), times(away, 0.6)));
    const fore = segment(elbow, hand, ARM[1], away);
    limbs.push([MONKEY.upper, segment(sh, elbow, ARM[0], away)], [MONKEY.fore, fore], [MONKEY.hand, chain(fore, trans(0, -0.38, 0), rx(g.hands[i].from ? -0.8 : 0.15))]);
    const hip = point(root, s * 0.21, -0.04, 0.05);
    let foot;
    if (p.mantle) { const knee = Math.sin(clamp((p.mantle.t - 0.35) / 0.65, 0, 1) * Math.PI); foot = [hip[0] - n[0] * (0.1 + knee * 0.3), hip[1] - 0.46 + knee * 0.35 * (i ? 1 : 0.2), hip[2] - n[1] * (0.1 + knee * 0.3)]; }
    else if (flat) foot = shimmy(g.feet[i], s, y + 0.2, 0.1, 0.34, i ? 0 : 0.5);
    else foot = move(g.feet[i], s, y + 0.42, 0.1, -0.08, 0.5, 0.34);
    const knee = reach(hip, foot, LEG, add(add(times(tan, -s), [0, 0.25, 0]), times(away, 0.5)));
    const shin = segment(knee, foot, LEG[1], away);
    limbs.push([MONKEY.thigh, segment(hip, knee, LEG[0], away)], [MONKEY.shin, shin], [MONKEY.foot, chain(shin, trans(0, -0.2, 0), rx(g.feet[i].from ? 0.8 : 0))]);
  });
  return body.concat(limbs);
}
/* where every joint is. a: arm swing and spread, e: elbow, l: leg, k: knee */
function pose(p, t) {
  const q = { y: HIP, lean: -0.3, head: 0.22, a: [[0.34, 0.16], [0.34, 0.16]], e: [0.12, 0.12], l: [0.45, 0.45], k: [-0.7, -0.7], spin: 0, roll: 0, headY: 0, twist: 0, bend: 0, w: [0, 0], an: [0, 0], ls: [0.12, 0.12], long: [1, 1], leg: [1, 1], prone: 0 };
  const speed = Math.hypot(p.vel[0], p.vel[2]);
  if (p.held) { q.y = HIP; q.lean = 0.2; q.a = [[2.6 + Math.sin(t * 17) * 0.6, 0.9], [2.6 - Math.sin(t * 17) * 0.6, 0.9]]; q.e = [0.5, 0.5]; q.l = [0.5 + Math.sin(t * 15) * 0.9, 0.5 - Math.sin(t * 15) * 0.9]; q.k = [-1, -1]; }
  else if (p.hurt > 0 && !p.grounded) { q.spin = t * 11; q.a = [[1.9 + Math.sin(t * 21), 1.3], [1.9 - Math.sin(t * 21), 1.3]]; q.e = [0.6, 0.6]; q.l = [1.1 + Math.sin(t * 19) * 0.7, 1.1 - Math.sin(t * 19) * 0.7]; q.k = [-1.3, -1.3]; }
  else if (p.gliding && !p.grounded) {          /* hanging off the glider's bar by both hands, legs trailing */
    const sway = Math.sin(t * 2.2); q.lean = -0.3 + sway * 0.05; q.head = 0.55; q.a = [[2.95, 0.42], [2.95, 0.42]]; q.e = [0.12, 0.12]; q.long = [1.2, 1.2]; q.l = [-0.15 + sway * 0.18, -0.35 - sway * 0.18]; q.k = [-0.75, -1]; q.ls = [0.2, 0.2]; }
  else if (p.roll > 0) {          /* a real tumble: dive onto the hands, curl up and go over one shoulder, come up on the feet */
    const k = 1 - p.roll / M.rollT, turn = clamp((k - 0.1) / 0.76, 0, 1), tuck = Math.min(1, k / 0.2, (1 - k) / 0.22), mixT = (a, b) => a + (b - a) * tuck;
    q.spin = -(turn * 0.6 + turn * turn * (3 - 2 * turn) * 0.4) * 6.283; q.roll = Math.sin(turn * Math.PI) * 0.42;
    q.y = mixT(0.52, 0.34); q.lean = mixT(-0.6, -1.25); q.head = mixT(0.2, -0.75);
    const arm = k < 0.2 ? 1.9 : 1.15; q.a = [[mixT(0.8, arm), 0.3], [mixT(0.8, arm), 0.3]]; q.e = [mixT(0.3, 1.7), mixT(0.3, 1.7)]; q.l = [mixT(0.5, 2), mixT(0.5, 2.3)]; q.k = [mixT(-0.7, -2.3), mixT(-0.7, -2.5)]; q.ls = [0.2, 0.2]; }
  else if (p.flip > 0) { q.spin = -(1 - p.flip / 0.45) * 6.283; q.a = [[1.4, 0.3], [1.4, 0.3]]; q.e = [1.6, 1.6]; q.l = [1.9, 1.9]; q.k = [-2.2, -2.2]; }
  else if (p.mantle) { const m = p.mantle.t, push = clamp(m / 0.7, 0, 1), knee = Math.sin(clamp((m - 0.4) / 0.6, 0, 1) * Math.PI); q.lean = -0.2 - Math.sin(m * Math.PI) * 0.9; q.head = 0.5 * (1 - m); q.a = [[2.9 - push * 2.3, 0.35], [2.9 - push * 2.3, 0.35]]; q.e = [Math.sin(push * Math.PI) * 1.8, Math.sin(push * Math.PI) * 1.8]; q.l = [0.45 + knee * 1.7, 0.3]; q.k = [-0.7 - knee * 1.5, -0.6]; }
  else if (p.climbing) {
    const k = p.pull % 1, hand = Math.floor(p.pull) % 2 ? 1 : -1, r = k < 0.35 ? Math.sin(k / 0.35 * Math.PI / 2) : 1 - (k - 0.35) / 0.65, shake = p.grip < 28 ? Math.sin(t * 47) * 0.05 : 0;
    q.lean = -0.12 + shake; q.head = 0.5 + shake; q.headY = -hand * r * 0.35; q.y = HIP - 0.04; q.roll = -hand * r * 0.1 + shake; }
  else if (p.sliding) {          /* a low slide: one knee folded under him, the other leg shot out in front, arms out to balance */
    const w = Math.sin(t * 8) * 0.07, carve = clamp(p.turn || 0, -1, 1);
    q.y = 0.34; q.lean = 0.24; q.head = -0.12; q.twist = 0.28 - carve * 0.2; q.headY = -0.22;
    q.l = [0.35, 1.5]; q.k = [-2.05, -0.06]; q.leg = [1.05, 1.6]; q.ls = [0.3, 0.1];
    q.a = [[-0.75 + w, 0.85 + carve * 0.3], [0.45 - w, 1.55 - carve * 0.3]]; q.e = [0.25, 0.35]; q.long = [1.12, 1.1]; }
  else if (!p.grounded && p.airT > 0.1) {
    if (p.vel[1] > 0) { const up = clamp(p.vel[1] / 12, 0, 1); q.lean = -0.25 - up * 0.3; q.head = 0.35; q.twist = 0.18 * up; q.a = [[2.3 + up * 0.7, 0.45], [1.5 + up * 0.4, 0.8]]; q.e = [0.25, 0.8]; q.l = [1.5, 0.15]; q.k = [-1.9, -0.6]; }
    else { q.lean = -0.45; q.a = [[1.6 + Math.sin(t * 16) * 0.25, 1.2], [1.6 - Math.sin(t * 16) * 0.25, 1.2]]; q.e = [0.35, 0.35]; q.l = [0.7, 0.9]; q.k = [-1, -1.2]; }
  } else if (speed > 1) {          /* a bounding knuckle gallop */
    const s = Math.sin(p.stride), c = Math.cos(p.stride), k = clamp(speed / M.run, 0, 1);
    q.lean = -0.3 - k * 0.55 + c * 0.09 * k; q.head = 0.2 + k * 0.5 - c * 0.07; q.y = HIP - 0.04 + (0.5 + 0.5 * s) * 0.13 * k;          /* a smooth rise and fall */
    const fast = clamp((speed - M.run) / (M.sprint - M.run), 0, 1);          /* flat out: shoulders roll, elbows fly, head stays on the prize */
    const bend = shown.was === undefined ? 0 : Math.atan2(Math.sin(p.face - shown.was), Math.cos(p.face - shown.was)); shown.was = p.face; shown.lean_ = lerp(shown.lean_ || 0, clamp(bend * 9, -1, 1) * fast, 0.12);          /* into the turn */
    q.twist = Math.sin(p.stride - 0.2) * (0.09 + 0.13 * fast) * k; q.roll = c * (0.04 + 0.06 * fast) * k + shown.lean_ * 0.28; q.headY = -q.twist * 0.8;
    q.a = [[0.6 + s * (1.05 + 0.35 * fast) * k, 0.16 + Math.max(0, c) * 0.22 * fast], [0.6 + Math.sin(p.stride - 0.4) * (1.05 + 0.35 * fast) * k, 0.16 + Math.max(0, Math.cos(p.stride - 0.4)) * 0.22 * fast]]; q.e = [0.15 + Math.max(0, c) * 0.8, 0.15 + Math.max(0, Math.cos(p.stride - 0.4)) * 0.8];
    q.l = [0.5 - s * 0.95 * k, 0.5 - Math.sin(p.stride - 0.35) * 0.95 * k]; q.k = [-0.65 - Math.max(0, -c) * 1.1, -0.65 - Math.max(0, -c) * 1.1];
  } else {
    const breath = Math.sin(t * 2.6), idle = t - (shown.moved || 0), cycle = idle % 7;
    q.y += breath * 0.022; q.lean += breath * 0.035; q.a = [[0.34 + breath * 0.04, 0.16 + breath * 0.04], [0.34 + breath * 0.04, 0.16 + breath * 0.04]];
    q.headY = Math.sin(idle * 0.9) * 0.45 * clamp(idle - 0.8, 0, 1); q.head += Math.sin(idle * 1.7) * 0.07;
    const k = (cycle - 3) / 0.34;
    if (idle > 3 && k >= 0 && k < 4 && !p.size) {          /* BOOM BOOM BOOM BOOM */
      const f = k % 1, jolt = f > 0.6 ? 1 - (f - 0.6) / 0.4 : 0;
      q.y = HIP + 0.09 - jolt * 0.04; q.lean = 0.16 + jolt * 0.04; q.head = 0.45 + jolt * 0.08; q.headY = 0; q.twist = (Math.floor(k) % 2 ? 1 : -1) * jolt * 0.1;
      shown.beat = k;
      const n = Math.floor(k + 0.4);
      if (k % 1 >= 0.6 && shown.thump !== Math.floor(k) + Math.floor(idle / 7) * 10) { shown.thump = Math.floor(k) + Math.floor(idle / 7) * 10; if (shown === mine && !(HUI && HUI.inMenu)) { boom(0.3); shake = Math.max(shake, 0.18); }          /* in the menu he is not on show: the gorilla there makes his own (heist-ui) */ }
    }
  }
  if (p.shove > 0 && !p.climbing && !p.mantle && !p.held && !(p.hurt > 0) && !(p.roll > 0)) {          /* the PUSH: draw back, then both hands drive straight out */
    const u = 1 - p.shove, s = u < 0.18 ? -u / 0.18 * 0.35 : u < 0.4 ? -0.35 + (u - 0.18) / 0.22 * 1.35 : u < 0.65 ? 1 : (1 - u) / 0.35, w = clamp(Math.abs(s) * 3, 0, 1);
    q.a = q.a.map(a => [lerp(a[0], 0.55 + s * 1.75, w), lerp(a[1], 0.12, w)]); q.e = q.e.map(e => lerp(e, s > 0 ? 1.4 * (1 - s) : 1.6, w)); q.long = [1 + Math.max(0, s) * 0.3, 1 + Math.max(0, s) * 0.3];
    q.lean -= s * 0.35; q.head += s * 0.3; q.headY = lerp(q.headY, 0, w); q.twist = lerp(q.twist, 0, w); }
  return q;
}
const newShown = () => ({ q: null, stretch: 1, sv: 0, face: 0 });
const mine = newShown();
let shown = mine, eyes = 3;          /* whose body is being posed, and is it being looked out of */
/* the bits of him that stick out furthest, in each part's own space */
const TIPS = new Map([[MONKEY.hand, [[0, -0.28, -0.16], [0, -0.07, -0.24], [0.2, -0.11, 0], [-0.2, -0.11, 0], [0, -0.07, 0.17]]], [MONKEY.head, [[0, -0.02, -0.44], [0, 0.52, 0.05], [0.36, 0.17, 0], [-0.36, 0.17, 0]]], [MONKEY.foot, [[0, -0.14, -0.34], [0, -0.14, 0.1]]], [MONKEY.upper, [[0, -0.42, 0]]], [MONKEY.chest, [[0.52, 0.5, 0], [-0.52, 0.5, 0], [0, 0.5, -0.38], [0, 0.5, 0.38], [0, 0.9, 0.05]]], [MONKEY.torso, [[0, 0.18, 0.3]]], [MONKEY.hips, [[0, 0, 0.29], [0, -0.22, 0]]]]);
const tipPoints = parts => { const out = []; for (const [mesh, m] of parts) for (const [x, y, z] of TIPS.get(mesh) || []) out.push([m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]); return out; };
/* slide the whole drawing of him clear of whatever any tip is poking into */
function unclip(parts, p) {
  if (p.mantle) return parts;
  const L = G.L, gap = 0.04;
  for (let pass = 0; pass < 2; pass++) {
    let xa = 0, xb = 0, za = 0, zb = 0, up = 0;
    const move = (dx, dz) => { xa = Math.max(xa, dx); xb = Math.min(xb, dx); za = Math.max(za, dz); zb = Math.min(zb, dz); };
    for (const [x, y, z] of tipPoints(parts)) {
      const lim = HALF - gap; if (x > lim) move(lim - x, 0); if (x < -lim) move(-lim - x, 0); if (z > lim) move(0, lim - z); if (z < -lim) move(0, -lim - z);
      for (const b of L.boxes) {
        if (y <= b.y0 || y >= b.y1 || x <= b.x0 - gap || x >= b.x1 + gap || z <= b.z0 - gap || z >= b.z1 + gap) continue;
        /* out of the face he himself is standing off */
        if (p.pos[0] <= b.x0) move(b.x0 - gap - x, 0); else if (p.pos[0] >= b.x1) move(b.x1 + gap - x, 0); else if (p.pos[2] <= b.z0) move(0, b.z0 - gap - z); else if (p.pos[2] >= b.z1) move(0, b.z1 + gap - z);
      }
      for (const c of L.cyls) {
        if (y <= c.y0 || y >= c.y1 || Math.hypot(x - c.x, z - c.z) >= c.r + gap) continue;
        const nx = p.pos[0] - c.x, nz = p.pos[2] - c.z, n = Math.hypot(nx, nz) || 1, need = c.r + gap - ((x - c.x) * nx + (z - c.z) * nz) / n; move(nx / n * need, nz / n * need);
      }
      if (p.sliding) up = Math.max(up, Math.min(0.5, Arena.height(L, x, z) - y));
    }
    const dx = xa + xb, dz = za + zb; if (Math.abs(dx) + Math.abs(dz) + up < 0.005) break;
    for (const [, m] of parts) { m[12] += dx; m[13] += up; m[14] += dz; }
  }
  return parts;
}
/* ---------- the chest pound: four great booms, fists landing on the chest ---------- */
let thud = null;
function boom(vol) {
  if (!AC) return;
  beep(115, 38, 0.3, 'sine', vol); beep(70, 35, 0.34, 'triangle', vol * 0.7);
  if (!thud) { thud = AC.createBuffer(1, AC.sampleRate * 0.1, AC.sampleRate); const d = thud.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
  const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = thud; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = vol * 1.6; src.connect(f); f.connect(g); g.connect(sfxOut()); src.start();
}
/* where the two fists are, on the chest's own measurements, k = which strike and how far through it */
function beatHands(k) {
  const strike = Math.floor(k), f = k - strike, hit = f < 0.6 ? Math.pow(f / 0.6, 3) : 1 - (f - 0.6) / 0.4 * 0.75;
  return [-1, 1].map((side, i) => { const mine2 = strike % 2 === i, h = mine2 ? hit : 0.2; return [side * lerp(0.42, 0.16, h), lerp(0.62, 0.4, h), lerp(-0.86, -0.47, h)]; });
}

/* ---------- emotes: stand still and press E, each press is the next one ---------- */
const EMOTES = ['FLEX', 'HANDSTAND', 'SHADES', 'DISCO', 'BACKFLIP', 'FLOSS', 'ROBOT', 'THE WAVE', 'BREAKDANCE', 'BELLY DRUM', 'AIR GUITAR', 'ZOMBIE', 'SPRINKLER', 'HULA', 'STAR JUMPS'];
/* sparks, dust, music and thuds that go with whichever one you are doing */
let fxBeat = -1, fxAt = 0;
function burstAt(pos, n, kind, spread, up, life) { const keep = G.p.pos, v = G.p.vel; G.p.pos = pos; G.p.vel = [0, 0, 0]; puff(n, kind, spread, up, life); G.p.pos = keep; G.p.vel = v; }
function emoteFx() {
  if (!emote) { fxBeat = -1; return; }
  const t = clock - emote.at, p = G.p, fists = lastBody.filter(([m]) => m === MONKEY.hand).map(([, m]) => [m[12], m[13] - p.pos[1] < 0 ? p.pos[1] : m[13], m[14]]);
  if (fxAt !== emote.at) { fxAt = emote.at; fxBeat = -1; burstAt(p.pos, 16, 'spark', 4, 6, 0.6); }
  const every = [0.483, 0.349, 3.6, 0.385, 1.5][emote.i] || 0.45, beat = Math.floor((t + ([0.24, 0, 0.5, 0, 0.45][emote.i] || 0)) / every);
  if (emote.i > 4 && beat > 0) { burstAt(p.pos, 6, beat % 2 ? 'spark' : 'dust', 3, 2, 0.4); beep([196, 247, 294, 370][(beat + emote.i) % 4], 110, 0.14, ['square', 'triangle', 'sine'][emote.i % 3], 0.05); }
  if (beat === fxBeat) return; fxBeat = beat;
  if (emote.i === 0) { for (const f of fists) burstAt(f, 7, 'spark', 3, 3, 0.45); beep(150, 90, 0.14, 'sawtooth', 0.05); shake = Math.max(shake, 0.1); }
  if (emote.i === 1) { for (const f of fists) burstAt([f[0], p.pos[1], f[2]], 3, 'dust', 2, 1, 0.45); beep([523, 587, 659, 784][beat % 4], [523, 587, 659, 784][beat % 4], 0.12, 'triangle', 0.07); }
  if (emote.i === 2 && beat > 0) { burstAt([p.pos[0] - Math.sin(shown.face) * 0.5, p.pos[1] + 1.55, p.pos[2] - Math.cos(shown.face) * 0.5], 14, 'white', 3, 3, 0.4); beep(1800, 2600, 0.25, 'sine', 0.08); }
  if (emote.i === 3) { if (beat % 2) { beep(3200, 2800, 0.04, 'square', 0.025); } else { beep(110, 45, 0.18, 'sine', 0.22); } beep([262, 330, 392, 330, 440, 392, 330, 294][beat % 8], [262, 330, 392, 330, 440, 392, 330, 294][beat % 8], 0.16, 'square', 0.035); burstAt([p.pos[0] + (beat % 2 ? 1.3 : -1.3), p.pos[1] + 1.8, p.pos[2]], 5, 'spark', 2, 2, 0.6); }
  if (emote.i === 4 && beat > 0) { burstAt(p.pos, 18, 'dust', 5, 0.8, 0.5); burstAt(p.pos, 8, 'spark', 4, 4, 0.5); beep(130, 45, 0.22, 'sine', 0.22); shake = Math.max(shake, 0.3); }
}
/* the floor lights up under a disco */
function emoteFloor() {
  const act = emote; if (!act || act.i !== 3) return;
  const p = G.p, beat = Math.floor(clock * 2.6), cols = [[1, 0.2, 0.75], [0.15, 0.95, 1], [1, 0.85, 0.2], [0.5, 1, 0.35]];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const c = (i * 3 + j * 5 + beat + 40) % 4; if (i * i + j * j > 5) continue; draw(FLOOR[c], chain(trans(p.pos[0] + i * 0.95, p.pos[1] + 0.05, p.pos[2] + j * 0.95), scale(0.44, 1, 0.44))); }
}
const FLOOR = [[1, 0.2, 0.75], [0.15, 0.95, 1], [1, 0.85, 0.2], [0.5, 1, 0.35]].map(col => part(s => s.quad([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], col, 4)));
let emote = null, emoteNext = 0;
function doEmote() {
  const p = G.p;
  if (HUI && HUI.H && !HUI.inMenu && HUI.H.mode === 'hide') return false;          /* E is for hiding here */
  if (!p.grounded || p.sliding || p.climbing || p.roll > 0 || Math.hypot(p.vel[0], p.vel[2]) > 0.6 || p.hurt > 0) return false;
  emote = { i: emoteNext, at: clock }; emoteNext = (emoteNext + 1) % EMOTES.length;
  banner.textContent = tr(EMOTES[emote.i]); banner.style.animation = 'none'; void banner.offsetWidth; banner.style.animation = '';
  beep(440 + emote.i * 90, 880 + emote.i * 90, 0.12, 'square', 0.06);
  return true;
}
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* the body for an emote; returns where the hands go (on the chest's measurements) if they are placed by hand */
function emotePose(q, i, t) {
  const beat = Math.sin(t * 6.5), u = smooth(t / 0.35);
  Object.assign(q, { y: HIP, lean: 0, head: 0.25, headY: 0, twist: 0, bend: 0.05, roll: 0, spin: 0, l: [0.3, 0.3], k: [-0.45, -0.45], ls: [0.2, 0.2], w: [0, 0], an: [0, 0], a: [[0.3, 0.2], [0.3, 0.2]], e: [0.15, 0.15], long: [1, 1] });
  if (i === 0) {          /* both biceps, pumping */
    const pump = Math.max(0, beat); q.lean = 0.12; q.head = 0.3 + pump * 0.15; q.twist = Math.sin(t * 3.25) * 0.35; q.headY = -q.twist * 0.6; q.bend = 0.12 + pump * 0.1; q.y = HIP + 0.04 - pump * 0.05;
    return { hands: [-1, 1].map(s => [s * (0.78 - pump * 0.2), 1.1 + pump * 0.06, -0.1]), pole: s => [s, -0.55, 0.1] };
  }
  if (i === 1) {          /* up on his hands, legs going */
    const kick = Math.sin(t * 9); q.spin = Math.PI * u; q.lean = 0.05; q.head = 0.9; q.a = [[3.05 + Math.sin(t * 4.5) * 0.08, -0.2], [3.05 - Math.sin(t * 4.5) * 0.08, -0.2]]; q.e = [0.1, 0.1]; q.long = [1.25, 1.25];
    q.l = [kick * 0.85, -kick * 0.85]; q.k = [-0.35 - Math.max(0, -kick) * 1.1, -0.35 - Math.max(0, kick) * 1.1]; q.ls = [0.35, 0.35]; q.roll = Math.sin(t * 4.5) * 0.07; return null;
  }
  if (i === 2) {          /* off come the shades: a twirl, a puff of breath, and back on */
    const c = t % 3.6, out = c < 0.5 ? 0 : c < 1 ? smooth((c - 0.5) / 0.5) : c < 2.6 ? 1 : 1 - smooth((c - 2.6) / 0.5);
    const up = c < 0.5 ? smooth(c / 0.5) : c < 3.1 ? 1 : 1 - smooth((c - 3.1) / 0.4);
    const hand = lerp3([0.34, 0.95, -0.55], [0.5, 0.78, -0.98], out), rest = [0.62, 0.1, -0.25];
    q.lean = 0.06; q.head = c > 1.8 && c < 2.4 ? -0.05 : 0.25 + (c > 3.1 ? Math.sin((c - 3.1) * 16) * 0.15 : 0); q.headY = out * -0.25; q.twist = out * 0.2;
    return { hands: [[-0.42, 0.02, -0.34], lerp3(rest, hand, up)], pole: s => [s, -0.6, 0.15], specs: c > 0.5 && c < 3.1 ? { at: lerp3(rest, hand, up), turn: c > 1.1 && c < 1.9 ? smooth((c - 1.1) / 0.8) * 12.566 : 0, on: 1 - out } : null };
  }
  if (i === 3) {          /* disco: point up, point down, hips swinging */
    const side = Math.floor(t * 2.6) % 2; q.y = HIP + 0.02 + Math.abs(beat) * 0.09; q.twist = (side ? 1 : -1) * 0.4; q.roll = (side ? 1 : -1) * 0.12; q.headY = -q.twist * 0.5; q.head = 0.3; q.l = side ? [0.55, 0.15] : [0.15, 0.55]; q.k = side ? [-0.9, -0.3] : [-0.3, -0.9];
    return { hands: side ? [[-0.62, 0.05, -0.3], [1.05, 1.35, -0.25]] : [[-1.05, 1.35, -0.25], [0.62, 0.05, -0.3]], pole: s => [s, -0.4, 0.2], smooth: true };
  }
  if (i === 5) {          /* floss: both arms one side, hips the other */
    const s = Math.sin(t * 8) > 0 ? 1 : -1, front = Math.sin(t * 4) > 0 ? -0.45 : 0.3; q.roll = -s * 0.16; q.twist = s * 0.12; q.head = 0.25;
    return { hands: [[s * 0.75 - 0.2, 0.25, front], [s * 0.75 + 0.2, 0.25, -front * 0.4]], pole: k => [k, -0.6, 0.2], smooth: true };
  }
  if (i === 6) {          /* the robot: snap, hold, snap */
    const n = Math.floor(t * 3) % 4; q.head = 0.2; q.headY = [0.5, 0, -0.5, 0][n]; q.twist = [-0.25, 0, 0.25, 0][n]; q.y = HIP + (n % 2) * 0.05;
    const poses = [[[-0.9, 0.9, -0.3], [0.55, 0.2, -0.55]], [[-0.55, 0.9, -0.55], [0.55, 0.9, -0.55]], [[-0.55, 0.2, -0.55], [0.9, 0.9, -0.3]], [[-0.55, 0.2, -0.55], [0.55, 0.2, -0.55]]];
    return { hands: poses[n], pole: k => [k, -1, 0.1] };
  }
  if (i === 7) {          /* the wave rolls from one hand to the other */
    const w = k => Math.sin(t * 6 - k * 1.6); q.roll = Math.sin(t * 6) * 0.1; q.head = 0.3 + Math.sin(t * 6 - 0.8) * 0.1;
    return { hands: [[-1.1, 0.75 + w(0) * 0.35, -0.25], [1.1, 0.75 + w(1) * 0.35, -0.25]], pole: k => [0, -w(k > 0 ? 1 : 0), 0.3], smooth: true };
  }
  if (i === 8) {          /* breakdance: round and round, low, legs flying */
    const kick = Math.sin(t * 10); q.twist = t * 7; q.y = HIP - 0.2 + Math.abs(kick) * 0.06; q.lean = -0.25; q.l = [1.2 + kick * 0.7, 1.2 - kick * 0.7]; q.k = [-0.5, -0.5]; q.ls = [0.7, 0.7];
    return { hands: [[-0.8, -0.35, -0.2], [0.75 + kick * 0.2, 0.9, -0.3]], pole: k => [k, 0.2, 0.4], smooth: true };
  }
  if (i === 9) {          /* a drum roll on his own belly */
    const a = Math.sin(t * 17); q.lean = 0.18; q.head = -0.05 + Math.sin(t * 4) * 0.2; q.roll = Math.sin(t * 4) * 0.08; q.y = HIP + Math.abs(a) * 0.03;
    return { hands: [[-0.25, 0.3 + Math.max(0, a) * 0.3, -0.55], [0.25, 0.3 + Math.max(0, -a) * 0.3, -0.55]], pole: k => [k, -0.2, 0.5] };
  }
  if (i === 10) {          /* air guitar, down on one knee for the solo */
    const strum = Math.sin(t * 19), solo = (t % 4) > 2.4; q.lean = solo ? 0.3 : -0.12; q.head = solo ? -0.3 : 0.2 + Math.max(0, Math.sin(t * 9)) * 0.3; q.y = HIP - (solo ? 0.18 : 0); q.l = solo ? [1.1, -0.2] : [0.45, 0.15]; q.k = solo ? [-1.7, -1.6] : [-0.6, -0.4]; q.twist = 0.3;
    return { hands: [[-0.75, 0.55 + (solo ? 0.35 : 0), -0.45], [0.18, 0.22 + strum * 0.14, -0.6]], pole: k => [k, -0.7, 0.2], smooth: true };
  }
  if (i === 11) {          /* zombie shuffle: arms out, head lolling */
    const step = Math.sin(t * 3); q.lean = -0.2; q.roll = step * 0.18; q.head = 0.05; q.headY = Math.sin(t * 1.5) * 0.4; q.l = [0.25 + step * 0.3, 0.25 - step * 0.3]; q.k = [-0.3, -0.3];
    return { hands: [[-0.42, 0.75 + step * 0.08, -1.0], [0.42, 0.75 - step * 0.08, -1.0]], pole: k => [k, -1, 0] };
  }
  if (i === 12) {          /* the sprinkler */
    const n = (t * 2.2) % 2, turn = n < 1 ? -0.7 + Math.floor(n * 6) / 6 * 1.4 : 0.7 - smooth(n - 1) * 1.4; q.twist = turn; q.head = 0.3; q.y = HIP + Math.abs(Math.sin(t * 7)) * 0.04;
    return { hands: [[-0.2, 0.95, 0.25], [0.25, 0.85, -1.05]], pole: k => [k, k > 0 ? -1 : 0.4, 0.3], smooth: true };
  }
  if (i === 13) {          /* hula: hips in circles, arms flowing to one side */
    const a = t * 5; q.roll = Math.sin(a) * 0.2; q.bend = 0.05 + Math.cos(a) * 0.15; q.twist = Math.sin(a * 0.5) * 0.25; q.head = 0.3; q.y = HIP + Math.sin(a * 2) * 0.03;
    const s = Math.sin(t * 2.5);
    return { hands: [[-0.5 + s * 0.6, 0.7 + Math.sin(a) * 0.12, -0.55], [0.5 + s * 0.6, 0.7 + Math.cos(a) * 0.12, -0.55]], pole: k => [k, -0.8, 0.2], smooth: true };
  }
  if (i === 14) {          /* star jumps */
    const j = (t % 0.8) / 0.8, up = Math.sin(j * Math.PI); q.y = HIP + up * 0.75; q.head = 0.3; q.l = [0.3, 0.3]; q.k = [-0.3 - (1 - up) * 0.6, -0.3 - (1 - up) * 0.6]; q.ls = [0.2 + up * 0.8, 0.2 + up * 0.8];
    return { hands: [-1, 1].map(k => [k * (0.55 + up * 0.55), 0.25 + up * 1.15, -0.15]), pole: k => [k, -0.3, 0.4], smooth: true };
  }
  const c = t % 1.5, crouch = c < 0.3 ? Math.sin(c / 0.3 * Math.PI / 2) : c < 0.45 ? 1 - (c - 0.3) / 0.15 : c > 1.05 ? Math.max(0, 1 - (c - 1.05) / 0.3) : 0, air = clamp((c - 0.35) / 0.7, 0, 1);
  q.y = HIP - crouch * 0.22 + Math.sin(air * Math.PI) * 1.9; q.spin = smooth(air) * 6.283; q.lean = -0.5 * crouch; q.head = 0.2;
  const tuck = Math.sin(air * Math.PI); q.l = [0.4 + tuck * 1.6, 0.4 + tuck * 1.6]; q.k = [-0.5 - tuck * 1.7, -0.5 - tuck * 1.7]; q.a = air > 0.02 && air < 0.98 ? [[1.3, 0.35], [1.3, 0.35]] : [[2.4 * (1 - crouch) - 0.6 * crouch, 0.6], [2.4 * (1 - crouch) - 0.6 * crouch, 0.6]]; q.e = [0.3 + tuck * 1.3, 0.3 + tuck * 1.3];
  return null;
}
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/* wrists, ankles and spine: they follow whatever the big joints are doing */
function joints(q, p, t) {
  const speed = Math.hypot(p.vel[0], p.vel[2]), both = v => [v, v];
  if (p.roll > 0) { q.bend = -0.45; q.w = both(1); q.an = both(0.6); }
  else if (p.climbing || p.mantle) { q.bend = Math.sin(p.pull * 6.283) * 0.14; q.w = both(0); q.an = both(0); }
  else if (p.gliding && !p.grounded) { q.bend = -0.15; q.w = both(-0.2); q.an = both(-0.3); }
  else if (p.flip > 0) { q.bend = -0.5; q.w = both(0.8); q.an = both(0.7); }
  else if (p.sliding) { q.bend = 0.08 + Math.sin(t * 8) * 0.04; q.w = [-0.9, -0.2 + Math.sin(t * 11) * 0.35]; q.an = [1.3, -0.35]; }
  else if (!p.grounded && p.airT > 0.1) { if (p.vel[1] > 0) { q.bend = 0.28; q.w = [-0.7, -0.4]; q.an = [0.9, 0.5]; } else { q.bend = -0.25; q.w = [Math.sin(t * 18) * 0.7, -Math.sin(t * 18) * 0.7]; q.an = [-0.45, -0.2]; } }
  else if (speed > 1) {
    const s = p.stride, k = clamp(speed / M.run, 0, 1);          /* the spine coils and whips, wrists and ankles flick through after */
    q.bend = Math.sin(s + 0.9) * 0.24 * k; q.w = [Math.sin(s - 1.3) * 0.85 * k, Math.sin(s - 1.7) * 0.85 * k]; q.an = [-Math.sin(s - 0.9) * 0.75 * k, -Math.sin(s - 1.25) * 0.75 * k];
  } else { const b = Math.sin(t * 2.6); q.bend = b * 0.06; q.w = [Math.sin(t * 2.6 - 1) * 0.16, Math.sin(t * 2.6 - 1.4) * 0.16]; q.an = both(0); if (q.e[0] > 1.2) { q.w = [(q.e[0] - 1.7) * 1.1, (q.e[1] - 1.7) * 1.1]; q.bend = 0.14; } }
  return q;
}
function monkeyParts(p, t, dt) {
  shown.beat = null;
  let want = p.poseFn ? p.poseFn(pose(p, t), t) : joints(pose(p, t), p, t), placed = null;
  const act = shown === mine ? emote : shown.emote;
  if (act) { if (!p.grounded || Math.hypot(p.vel[0], p.vel[2]) > 0.6 || p.roll > 0 || p.climbing || p.sliding || p.held || p.hurt > 0) { if (shown === mine) emote = null; else shown.emote = null; } else { placed = emotePose(want, act.i, t - act.at); shown.beat = null; shown.moved = t - 1; } }
  else if (shown.beat !== null) placed = { hands: beatHands(shown.beat), pole: s2 => [s2, -0.5, 0.05] };
  if (p.size && H_roaring()) placed = { hands: beatHands((t * 6) % 4), pole: s2 => [s2, -0.5, 0.05] };
  if (p.hands) placed = p.hands(t) || placed;
  if (eyes === 1 && !p.climbing && !p.mantle) want.a = want.a.map(([a, spread]) => [a + 0.85, spread * 0.4]);          /* first person: arms held out where you can see them */
  const k = 1 - Math.exp(-(p.climbing || p.mantle ? 14 : 26) * dt);          /* snaps into each pose, with no mush */
  if (!shown.q) shown.q = want;
  if (!shown.v) shown.v = {};
  const STIFF = p.heavy ? 170 : p.climbing || p.mantle ? 260 : 520, DAMP = 2 * (p.climbing || p.mantle ? 0.85 : 0.58) * Math.sqrt(STIFF), steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
  const LOOSE = { e: 0.55, k: 0.6, w: 0.34, an: 0.36, head: 0.5, headY: 0.5, bend: 0.6, twist: 0.7 };
  let soft = 1;
  const spring = (x, v, goal, key) => { const stiff = STIFF * soft, damp = DAMP * Math.sqrt(soft) * (soft < 1 ? 0.85 : 1); for (let i = 0; i < steps; i++) { v[key] = (v[key] || 0) + ((goal - x) * stiff - (v[key] || 0) * damp) * h; x += v[key] * h; } return x; };
  const q = shown.q;
  for (const key in want) {
    if (key === 'spin') { q.spin = want.spin; continue; }
    if (act && act.i === 4 && (key === 'y' || key === 'l' || key === 'k')) { q[key] = want[key]; continue; }
    soft = p.climbing || p.mantle ? 1 : LOOSE[key] || 1;
    if (Array.isArray(want[key])) { const vel = shown.v[key] || (shown.v[key] = {}); q[key] = q[key].map((x, i) => Array.isArray(x) ? x.map((y, j) => spring(y, vel, want[key][i][j], i * 2 + j)) : spring(x, vel, want[key][i], i)); }
    else q[key] = spring(q[key], shown.v, want[key], key);
  }
  /* squash and stretch bounces too */
  const tall = p.grounded || p.climbing || p.mantle ? 1 + (p.roll > 0 ? Math.sin((1 - p.roll / M.rollT) * 6.283) * 0.14 : 0) : clamp(1 + Math.abs(p.vel[1]) * 0.011, 1, 1.22);
  for (let i = 0; i < steps; i++) { shown.sv = (shown.sv || 0) + ((tall - shown.stretch) * 320 - shown.sv * 15) * h; shown.stretch = clamp(shown.stretch + shown.sv * h, 0.6, 1.4); }
  if (Math.hypot(p.vel[0], p.vel[2]) > 0.5 || !p.grounded || p.roll > 0) shown.moved = t;
  if (eyes === 1 && !p.climbing && !p.mantle) shown.face = yaw;          /* first person: your body turns with you */
  else shown.face += Math.atan2(Math.sin(p.face - shown.face), Math.cos(p.face - shown.face)) * (1 - Math.exp(-22 * dt));
  /* lean into the turns when running */
  const turning = Math.atan2(Math.sin(p.face - shown.face), Math.cos(p.face - shown.face));
  shown.lean2 = lerp(shown.lean2 || 0, p.grounded && !p.sliding && p.roll <= 0 ? clamp(turning * 0.9, -0.3, 0.3) : 0, 1 - Math.exp(-9 * dt));
  const st = shown.stretch, wide = 1 / Math.sqrt(st), out = [];
  /* lie along the hill while sliding on it */
  let tilt = 0;
  if (p.sliding && p.grounded && !Arena.floorAt(G.L, p.pos[0], p.pos[2], p.pos[1] + 0.1).flat) { const fx2 = -Math.sin(shown.face) * 0.9, fz2 = -Math.cos(shown.face) * 0.9; tilt = Math.atan((Arena.height(G.L, p.pos[0] + fx2, p.pos[2] + fz2) - Arena.height(G.L, p.pos[0] - fx2, p.pos[2] - fz2)) / 1.8); }
  shown.tilt = lerp(shown.tilt || 0, tilt, 1 - Math.exp(-14 * dt));
  const big = p.size || 1;
  let root = chain(trans(p.pos[0], p.pos[1], p.pos[2]), ry(shown.face), rx(shown.tilt), scale(wide * big, st * big, wide * big), trans(0, q.y, 0));
  if (q.spin) root = chain(root, trans(0, 0.34, -0.16), rx(q.spin), trans(0, -0.34, 0.16));
  shown.bank = lerp(shown.bank || 0, p.sliding ? clamp(p.turn, -1, 1) * 0.5 : 0, 1 - Math.exp(-12 * dt));
  root = chain(root, trans(0, -q.y, 0), rz(shown.bank + q.roll + shown.lean2), trans(0, q.y, 0));
  if (q.prone) root = chain(root, rx(q.prone));
  const belly = chain(root, ry(q.twist * 0.3), rx(q.lean)), chest = chain(belly, trans(0, 0.3, 0.02), ry(q.twist * 0.7), rx(q.bend), trans(0, -0.3, -0.02));
  out.push([MONKEY.hips, chain(root, ry(-q.twist * 0.6), rx(q.lean * 0.4))], [MONKEY.torso, belly], [MONKEY.chest, chest], [p.size ? MONKEY.angry : placed && placed.specs ? MONKEY.bare : MONKEY.head, chain(chest, trans(0, 0.72, -0.22), ry(q.headY), rx(q.head))]);
  if (p.climbing || p.mantle) return gripWall(out, p, chest, root);
  if (placed && placed.specs) { const g2 = placed.specs, at = g2.at; out.push([MONKEY.specs, chain(chest, trans(lerp(at[0] - 0.16, 0, g2.on), lerp(at[1], 0.93, g2.on), lerp(at[2] - 0.06, -0.54, g2.on)), rz(g2.turn), trans(0, -0.21, 0.32))]); }
  shown.grip = null;
  if (!placed) shown.hands = null;
  [-1, 1].forEach((s, i) => {
    if (placed && placed.hands[i]) {          /* (a null hand keeps swinging as usual) */
      const was = shown.hands || (shown.hands = [[-0.6, 0, -0.3], [0.6, 0, -0.3]]), k2 = placed.smooth || act ? 1 - Math.exp(-20 * dt) : 1 - Math.exp(-60 * dt);
      const hand = was[i] = lerp3(was[i], placed.hands[i], k2), from = [s * 0.56, 0.6, -0.04], elbow = reach(from, hand, ARM, placed.pole(s)), fore2 = chain(chest, segment(elbow, hand, ARM[1], [0, 0, 1]));
      out.push([MONKEY.upper, chain(chest, segment(from, elbow, ARM[0], [0, 0, 1]))], [MONKEY.fore, fore2], [MONKEY.hand, chain(fore2, trans(0, -0.38, 0))]);
    } else {
    const sh = chain(chest, trans(s * 0.56, 0.6, -0.04), rz(s * q.a[i][1]), rx(q.a[i][0]), scale(1, q.long[i], 1));
      const fore = chain(sh, trans(0, -0.42, 0), rx(q.e[i]));
      out.push([MONKEY.upper, sh], [MONKEY.fore, fore], [MONKEY.hand, chain(fore, trans(0, -0.38, 0), rx(q.w[i]))]);
  }
    const hip = chain(root, trans(s * 0.21, -0.04, 0.05), rz(s * q.ls[i]), rx(q.l[i]), scale(1, q.leg[i], 1));
    const shin = chain(hip, trans(0, -0.22, 0), rx(q.k[i]));
    out.push([MONKEY.thigh, hip], [MONKEY.shin, shin], [MONKEY.foot, chain(shin, trans(0, -0.2, 0), rx(q.an[i]))]);
  });
  if (eyes === 1) {          /* through his own eyes: no head in the way, and the body sits just behind the camera */
    const back = p.climbing ? 0 : 0.34, bx = Math.sin(shown.face) * back, bz = Math.cos(shown.face) * back, own = out.filter(([mesh]) => mesh !== MONKEY.head);
    for (const [, m] of own) { m[12] += bx; m[14] += bz; }
    return unclip(own, p);
  }
  if (p.size) return out;
  if (act && act.i === 1) { let low = 99; for (const q2 of tipPoints(out)) low = Math.min(low, q2[1]); const lift2 = (p.pos[1] + 0.04 - low) * Math.min(1, (t - act.at) / 0.3); for (const [, m] of out) m[13] += lift2; return out; }
  if (p.roll > 0 && p.grounded) {
    let low = 99; for (const q2 of tipPoints(out)) low = Math.min(low, q2[1]);
    const k = 1 - p.roll / M.rollT, contact = Math.min(1, k / 0.15, (1 - k) / 0.2), lift = (p.pos[1] + 0.03 - low) * contact;
    for (const [, m] of out) m[13] += lift;
  }
  return unclip(out, p);
}

/* ---------- the arena ---------- */
let world = null, shadowDisc = null, dust = null, built = 0;
shadowDisc = part(s => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283; s.tri([0, 0, 0], [Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [0, 0.02, 0.01], 4); } });
dust = part(s => s.blob([0, 0, 0], [0.16, 0.14, 0.16], [0.66, 0.68, 0.42], 4, 5, 3));
const BITS = { of: {}, dust, grass: part(s => s.box([0, 0, 0], [0.12, 0.05, 0.2], [0.4, 0.66, 0.14], 4)), stone: part(s => s.box([0, 0, 0], [0.1, 0.1, 0.1], [0.62, 0.7, 0.74], 4)), spark: part(s => s.box([0, 0, 0], [0.06, 0.06, 0.34], [1, 0.86, 0.25], 4)), white: part(s => s.box([0, 0, 0], [0.05, 0.05, 0.6], [0.95, 0.98, 1], 4)) };
const skid = part(s => s.quad([-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5], [0.05, 0.1, 0.03], 4));
const trail = [];
let rush = 0, shake = 0, roll = 0;
function tree(s, x, y, z, r, top, leaf, R, crown, kind) {
  const trunk = T.trunk, [G1, G2] = T.leaf; kind = kind || T.tree; const c = crown || s;
  const stem = (ax, ay, az, bx, by, bz, r0, r1, col, k) => s.limb([ax, ay, az], [bx, by, bz], r0, r1, col || trunk, k || 0, 7);
  if (kind === 'round') {
    stem(x, y - 0.5, z, x, top, z, r * 1.12, r * 0.82);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(); stem(x, y + 0.7, z, x + Math.cos(a) * r * 1.9, y - 0.2, z + Math.sin(a) * r * 1.9, r * 0.4, r * 0.15); }
    c.blob([x, top - 0.45, z], [leaf, 1.05, leaf], G1, 3, 10, 5, 0.1, R);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(); c.blob([x + Math.cos(a) * leaf * 0.68, top - 0.55 - R() * 0.4, z + Math.sin(a) * leaf * 0.68], [leaf * 0.5, Math.min(0.75, leaf * 0.3), leaf * 0.5], i % 2 ? G1 : G2, 3, 7, 4, 0.16, R); }
    c.blob([x, top - 0.1, z], [leaf * 0.62, 0.6, leaf * 0.62], G2, 3, 8, 4, 0.12, R);
    if (!LITE()) {
      const lit = (col, k) => col.map(v => Math.min(1, v * k)), DARK = lit(G1, 0.66), LIGHT = lit(G2, 1.3), BARK = lit(trunk, 0.66);
      c.blob([x, top - 1.05, z], [leaf * 0.78, 0.55, leaf * 0.78], DARK, 3, 9, 4, 0.16, R);          /* shade underneath */
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + R() * 0.4, q = leaf * (0.86 + R() * 0.16); c.blob([x + Math.cos(a) * q, top - 0.5 - R() * 0.55, z + Math.sin(a) * q], [leaf * 0.24, 0.34, leaf * 0.24], i % 3 === 0 ? DARK : i % 3 === 1 ? G1 : G2, 3, 6, 3, 0.22, R); }
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + R(), q = leaf * (0.18 + R() * 0.4); c.blob([x + Math.cos(a) * q, top + 0.18, z + Math.sin(a) * q], [leaf * 0.22, 0.24, leaf * 0.22], LIGHT, 3, 6, 3, 0.2, R); }          /* sunlit tips */
      for (let i = 0; i < 5; i++) { const a = R() * 6.283, q = leaf * (0.55 + R() * 0.4), vx = x + Math.cos(a) * q, vz = z + Math.sin(a) * q, long = 0.7 + R() * 1.3; c.limb([vx, top - 0.9, vz], [vx, top - 0.9 - long, vz], 0.035, 0.025, DARK, 0, 4); c.blob([vx, top - 0.9 - long, vz], [0.14, 0.18, 0.14], G2, 3, 5, 3); if (i === 0) c.blob([vx, top - 0.95 - long * 0.5, vz], [0.13, 0.13, 0.13], [1, 0.3, 0.5], 0, 6, 4); }
      if (R() < 0.45) { const a = R() * 6.283, bx = x + Math.cos(a) * (r + 0.35), bz = z + Math.sin(a) * (r + 0.35); for (let i = 0; i < 4; i++) c.limb([bx, top - 1.35, bz], [bx + Math.cos(a + i * 0.7 - 1) * 0.35, top - 1.85, bz + Math.sin(a + i * 0.7 - 1) * 0.35], 0.1, 0.04, [1, 0.83, 0.12], 0, 5); }          /* a bunch of bananas */
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + R() * 0.5; stem(x + Math.cos(a) * r * 1.03, y - 0.1, z + Math.sin(a) * r * 1.03, x + Math.cos(a) * r * 0.82, top - 1.1 - R(), z + Math.sin(a) * r * 0.82, 0.07, 0.045, BARK); }
    }
  } else if (kind === 'pine') {
    stem(x, y - 0.5, z, x, top, z, r, r * 0.7);
    for (let i = 0; i < 4; i++) { const w = leaf * 2.1 - i * leaf * 0.36, b = top - 5.6 + i * 1.45, tip = [x, b + 2.1, z]; for (let k = 0; k < 9; k++) { const a = k * 0.698 + i, a2 = a + 0.698, p1 = [x + Math.cos(a) * w, b, z + Math.sin(a) * w], p2 = [x + Math.cos(a2) * w, b, z + Math.sin(a2) * w]; c.tri(p1, p2, tip, k % 2 ? G1 : G2, 3, [x, b + 0.5, z]); c.tri(p1, p2, [x, b + 0.3, z], G1, 3, [x, b + 1, z]); } }
    c.blob([x, top + 0.35, z], [leaf * 0.85, 0.3, leaf * 0.85], [0.94, 0.97, 1], 0, 8, 4);
  } else if (kind === 'cactus') {
    stem(x, y - 0.5, z, x, top + 0.2, z, r, r * 0.95, G1);
    for (let i = 0; i < 2; i++) { const a = R() * 6.28, h = y + (top - y) * (0.3 + R() * 0.35), ex = x + Math.cos(a) * (r + 0.7), ez = z + Math.sin(a) * (r + 0.7); stem(x, h, z, ex, h + 0.2, ez, r * 0.5, r * 0.5, G2); stem(ex, h + 0.1, ez, ex, h + 1.6 + R(), ez, r * 0.5, r * 0.4, G2); }
    s.blob([x, top + 0.55, z], [0.3, 0.18, 0.3], [0.98, 0.3, 0.55], 4, 6, 3);
  } else if (kind === 'palm') {
    const lean = R() * 6.28; stem(x, y - 0.5, z, x + Math.cos(lean) * 0.25, (y + top) / 2, z + Math.sin(lean) * 0.25, r * 1.1, r * 0.9); stem(x + Math.cos(lean) * 0.25, (y + top) / 2, z + Math.sin(lean) * 0.25, x, top, z, r * 0.9, r * 0.75);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + R(), w = leaf * 1.7, mid = [x + Math.cos(a) * w * 0.55, top + 0.7, z + Math.sin(a) * w * 0.55], end = [x + Math.cos(a) * w, top - 0.6, z + Math.sin(a) * w], sx = -Math.sin(a) * 0.55, sz = Math.cos(a) * 0.55; c.tri([x, top + 0.4, z], [mid[0] + sx, mid[1], mid[2] + sz], [mid[0] - sx, mid[1], mid[2] - sz], G2, 3, [x, top - 3, z]); c.tri([mid[0] + sx, mid[1], mid[2] + sz], end, [mid[0] - sx, mid[1], mid[2] - sz], G1, 3, [x, top - 3, z]); }
    for (let i = 0; i < 3; i++) c.blob([x + Math.cos(i * 2.1) * 0.35, top - 0.05, z + Math.sin(i * 2.1) * 0.35], [0.26, 0.3, 0.26], [0.35, 0.2, 0.08], 0, 6, 4);
    for (let k = 1; k < 7; k++) { const h = y + (top - y) * k / 7, off = k < 4 ? k / 3.5 * 0.25 : (7 - k) / 3.5 * 0.25; stem(x + Math.cos(lean) * off, h, z + Math.sin(lean) * off, x + Math.cos(lean) * off, h + 0.14, z + Math.sin(lean) * off, r * 1.14, r * 1.14, [0.3, 0.17, 0.07]); }
  } else if (kind === 'lolly') {
    stem(x, y - 0.5, z, x, top - leaf, z, r, r, G2);
    for (let i = 0; i < 6; i++) s.limb([x, y + i * (top - y - leaf * 2) / 6, z], [x, y + i * (top - y - leaf * 2) / 6 + 0.5, z], r * 1.06, r * 1.06, G1, 0, 7);
    const col = [[0.98, 0.25, 0.42], [0.35, 0.7, 0.98], [0.98, 0.75, 0.15], [0.6, 0.35, 0.95]][(R() * 4) | 0];
    c.blob([x, top - leaf * 0.75, z], [leaf, leaf * 0.75, leaf], col, 0, 10, 6); c.blob([x, top - leaf * 0.75, z], [leaf * 1.03, leaf * 0.2, leaf * 1.03], [0.98, 0.95, 0.95], 0, 10, 4);
  } else if (kind === 'dead') {
    stem(x, y - 0.5, z, x, top + 0.3, z, r * 1.15, r * 0.6);
    for (let i = 0; i < 5; i++) { const a = R() * 6.28, h = y + (top - y) * (0.4 + i * 0.13), l = 1.4 + R() * 1.8, ex = x + Math.cos(a) * l, ez = z + Math.sin(a) * l; stem(x, h, z, ex, h + 0.6 + R(), ez, r * 0.36, r * 0.14); stem(ex, h + 0.9, ez, ex + Math.cos(a + 1) * 0.8, h + 1.9, ez + Math.sin(a + 1) * 0.8, r * 0.14, r * 0.04); }
  } else if (kind === 'crystal') {
    stem(x, y - 0.5, z, x, top, z, r, r * 0.8);
    const col = R() < 0.5 ? G1 : G2; for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(), h = y + R() * (top - y) * 0.6; s.limb([x + Math.cos(a) * r * 0.8, h, z + Math.sin(a) * r * 0.8], [x + Math.cos(a) * (r + 0.9), h + 1.3, z + Math.sin(a) * (r + 0.9)], 0.3, 0.03, col, 5, 5); }
    s.blob([x, top + 0.3, z], [r * 0.9, 0.35, r * 0.9], col, 5, 6, 3);
  } else if (kind === 'spike') {
    stem(x, y - 0.5, z, x, top + 0.4, z, r * 1.3, r * 0.75);
    for (let i = 0; i < 3; i++) s.limb([x, y + (top - y) * (0.25 + i * 0.25), z], [x, y + (top - y) * (0.25 + i * 0.25) + 0.16, z], r * 1.16, r * 1.14, G1, 5, 7);
  } else {          /* a street lamp */
    stem(x, y - 0.5, z, x, top, z, r, r); s.box([x, top + 0.3, z], [0.9, 0.5, 0.9], R() < 0.5 ? G1 : G2, 5);
  }
}
const hash2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
/* where the ground is churned to mud: winding tracks down the mountain, and a few wet patches */
const muddy = (L, x, z) => { const d = Math.hypot(x, z), a = Math.atan2(z, x), track = Math.abs(Math.sin(a * 2.5 + Math.sin(d * 0.06 + L.seed) * 1.6 + L.seed)); return d > 16 && (track < 0.13 || hash2(Math.floor(x / 7), Math.floor(z / 7)) > 0.9) ? 1 : 0; };
/* what sits on top of the walls and bushes along their feet, one kind per world */
/* the hand-made thing in each corner of a stage. It fills the block core.js put there, so what you see is what you bump into */
function landmark(s, th, x, z, y, b, R, L) {
  const w = b.mw, h = b.mh, winter = Season.id === 'winter', SNOW = [0.93, 0.96, 1];
  const box = (dx, dy, dz, sx, sy, sz, col, mat) => s.box([x + dx, y + dy, z + dz], [sx, sy, sz], col, mat || 0);
  const ball = (dx, dy, dz, rx, ry_, rz_, col, mat) => s.blob([x + dx, y + dy, z + dz], [rx, ry_, rz_], col, mat || 0, 10, 7);
  const rod = (a, c, r0, r1, col, mat) => s.limb([x + a[0], y + a[1], z + a[2]], [x + c[0], y + c[1], z + c[2]], r0, r1, col, mat || 0, 8);
  const base = (col, mat) => box(0, (b.y0 - y) / 2, 0, w * 2, y - b.y0, w * 2, col, mat);          /* footing down into the slope */
  const faces = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  let top = h;
  if (th === 'jungle') {          /* a stepped temple with a golden banana on it */
    base([0.42, 0.4, 0.32], 2); for (let i = 0; i < 4; i++) { const q = w * 2 - i * 2.4; box(0, i * 1.75 + 0.85, 0, q, 1.75, q, i % 2 ? [0.55, 0.52, 0.4] : [0.46, 0.44, 0.34], 2); box(0, i * 1.75 + 1.76, 0, q + 0.3, 0.16, q + 0.3, [0.26, 0.5, 0.14], 1); }
    for (const [fx, fz] of faces) for (let i = 0; i < 8; i++) box(fx * (w + 0.1 - i * 0.58), i * 0.87 + 0.4, fz * (w + 0.1 - i * 0.58), fx ? 0.7 : 2, 0.4, fz ? 0.7 : 2, [0.66, 0.62, 0.48], 2);
    const P = [[-1.6, 9.2], [-0.8, 7.9], [0.2, 7.6], [1.1, 8.2], [1.7, 9.6]]; [0.35, 0.65, 0.65, 0.4].forEach((r, i) => rod([P[i][0], P[i][1], 0], [P[i + 1][0], P[i + 1][1], 0], r, [0.65, 0.65, 0.4, 0.15][i], [1, 0.82, 0.12], 4)); top = 9.8;
  } else if (th === 'desert') {          /* a pyramid with a gold cap */
    base([0.72, 0.52, 0.28], 2); for (let i = 0; i < 9; i++) { const q = w * 2 * (1 - i / 10); box(0, i + 0.5, 0, q, 1, q, i % 2 ? [0.9, 0.7, 0.36] : [0.8, 0.59, 0.29], 2); }
    rod([0, 9, 0], [0, 11, 0], 1, 0.02, [1, 0.84, 0.2], 4); box(0, 1.3, w - 0.3, 2.2, 2.6, 0.8, [0.16, 0.09, 0.05], 4); top = 11;
  } else if (th === 'snow') {          /* a great igloo */
    base([0.78, 0.86, 0.95], 2); ball(0, 0, 0, w, h, w, [0.9, 0.95, 1]); for (let i = 1; i < 5; i++) { const q = Math.cos(i / 5 * 1.5708) * w; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; box(Math.cos(a) * (q + 0.02), Math.sin(i / 5 * 1.5708) * h, Math.sin(a) * (q + 0.02), 0.3, 0.14, 0.3, [0.62, 0.76, 0.92]); } }
    ball(0, 0.4, w - 0.4, 1.7, 2.2, 1.4, [0.82, 0.9, 1]); ball(0, 0.3, w + 0.7, 1, 1.6, 0.5, [0.08, 0.12, 0.22], 4); ball(w * 0.55, h * 0.55, w * 0.55, 0.55, 0.55, 0.2, [1, 0.8, 0.35], 5); top = h;
  } else if (th === 'space') {          /* a rocket, ready to go */
    base([0.4, 0.42, 0.5], 2); box(0, 0.3, 0, w * 2, 0.6, w * 2, [0.35, 0.37, 0.46], 2); rod([0, 1.6, 0], [0, 10, 0], 1.7, 1.6, [0.92, 0.93, 0.97]); rod([0, 10, 0], [0, 13.4, 0], 1.6, 0.05, [0.95, 0.24, 0.2]); rod([0, 0.6, 0], [0, 1.6, 0], 1.2, 0.8, [0.3, 0.3, 0.36]);
    for (const [fx, fz] of faces) { rod([fx * 1.5, 4, fz * 1.5], [fx * 2.6, 0.7, fz * 2.6], 0.5, 0.25, [0.95, 0.24, 0.2]); ball(fx * 1.62, 7.6, fz * 1.62, fx ? 0.15 : 0.55, 0.55, fz ? 0.15 : 0.55, [0.3, 0.95, 1], 5); } top = 13.4;
  } else if (th === 'volcano') {          /* a little volcano, still going */
    base([0.16, 0.1, 0.1], 2); for (let i = 0; i < 8; i++) { const q = w * 2 * (1 - i * 0.085); box(0, i * 1.1 + 0.55, 0, q, 1.1, q * (i % 2 ? 0.94 : 1), i % 2 ? [0.24, 0.16, 0.16] : [0.18, 0.12, 0.13], 2); }
    box(0, 8.9, 0, 3.4, 0.3, 3.4, [1, 0.55, 0.08], 5); for (const [fx, fz] of faces) for (let i = 0; i < 5; i++) box(fx * (2 + i * 0.95) + fz * (i % 2) * 0.5, 8.4 - i * 1.6, fz * (2 + i * 0.95) + fx * (i % 2) * 0.5, 0.55, 1.5, 0.55, [1, 0.42 + i * 0.03, 0.04], 5);
    for (let i = 0; i < 6; i++) ball((R() - 0.5) * 2, 10.4 + i * 1.3, (R() - 0.5) * 2, 0.8 + i * 0.25, 0.7 + i * 0.2, 0.8 + i * 0.25, [0.22, 0.18, 0.2]); top = 9;
  } else if (th === 'candy') {          /* a three-tier cake */
    base([0.6, 0.38, 0.22], 0); [[w * 2, 3.4, [0.93, 0.74, 0.45]], [w * 1.45, 3, [0.98, 0.62, 0.72]], [w * 0.9, 2.6, [0.55, 0.33, 0.2]]].reduce((at, [q, t, col]) => { box(0, at + t / 2, 0, q, t, q, col); box(0, at + t, 0, q + 0.4, 0.4, q + 0.4, [0.99, 0.96, 0.93]); for (const [fx, fz] of faces) for (let k = -2; k <= 2; k++) box(fx * q / 2 + fz * k * q / 5.5, at + t - 0.55 - (k & 1) * 0.3, fz * q / 2 + fx * k * q / 5.5, 0.45, 0.8 + (k & 1) * 0.5, 0.45, [0.99, 0.96, 0.93]); return at + t; }, 0);
    ball(0, 10, 0, 1, 1, 1, [0.92, 0.1, 0.18]); rod([0, 10.8, 0], [0.7, 12, 0], 0.12, 0.08, [0.2, 0.5, 0.15]); top = 9;
  } else if (th === 'beach') {          /* a striped lighthouse */
    base([0.6, 0.55, 0.48], 2); for (let i = 0; i < 5; i++) rod([0, i * 2.2, 0], [0, i * 2.2 + 2.2, 0], w - i * 0.3, w - i * 0.3 - 0.3, i % 2 ? [0.96, 0.94, 0.9] : [0.9, 0.22, 0.18]);
    box(0, 11.2, 0, 3.8, 0.4, 3.8, [0.2, 0.2, 0.26]); box(0, 12.1, 0, 2, 1.5, 2, [1, 0.9, 0.4], 5); rod([0, 12.8, 0], [0, 14.6, 0], 1.7, 0.05, [0.9, 0.22, 0.18]); box(0, 1.2, w - 0.2, 1.3, 2.4, 0.5, [0.35, 0.2, 0.1]); top = 14.6;
  } else if (th === 'haunted') {          /* a giant jack-o-lantern on a tomb */
    base([0.2, 0.19, 0.28], 2); box(0, 1, 0, w * 2, 2, w * 2, [0.34, 0.34, 0.44], 2); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; ball(Math.cos(a) * 2, 4.6, Math.sin(a) * 2, 2.5, 2.9, 2.5, i % 2 ? [0.95, 0.45, 0.05] : [0.85, 0.36, 0.03]); }
    rod([0, 7, 0], [0.8, 9, 0], 0.6, 0.35, [0.22, 0.34, 0.1]); for (const [fx, fz] of faces) { for (const e of [-1.4, 1.4]) box(fx * 4.45 + fz * e, 5.4, fz * 4.45 + fx * e, fx ? 0.2 : 1, 1, fz ? 0.2 : 1, [1, 0.92, 0.3], 5); for (let k = -3; k <= 3; k++) box(fx * 4.45 + fz * k * 0.55, 3.6 - (k & 1) * 0.35, fz * 4.45 + fx * k * 0.55, fx ? 0.2 : 0.55, 0.55, fz ? 0.2 : 0.55, [1, 0.92, 0.3], 5); } top = 9;
  } else if (th === 'canyon') {          /* a tall banded stack of red rock */
    base([0.55, 0.22, 0.12], 2); for (let i = 0; i < 10; i++) { const q = w * 2 * (0.95 - (i % 3) * 0.1); box(0, i * 1.1 + 0.55, 0, q, 1.1, q, i % 2 ? [0.82, 0.42, 0.18] : [0.64, 0.25, 0.13], 2); }
    rod([0, 11, 0], [0, 14, 0], 0.55, 0.45, [0.3, 0.5, 0.18]); for (const e of [-1, 1]) { rod([0, 12 + e * 0.3, 0], [e * 1.5, 12 + e * 0.3, 0], 0.35, 0.35, [0.3, 0.5, 0.18]); rod([e * 1.5, 12 + e * 0.3, 0], [e * 1.5, 13.4 + e * 0.3, 0], 0.35, 0.3, [0.3, 0.5, 0.18]); } top = 11;
  } else {          /* a neon tower */
    base([0.12, 0.1, 0.2], 0); box(0, h / 2, 0, w * 2, h, w * 2, [0.16, 0.13, 0.3]); for (let f = 2; f < h - 1; f += 2.2) for (const [fx, fz] of faces) for (let k = -1; k <= 1; k++) box(fx * (w + 0.02) + fz * k * 2.2, f, fz * (w + 0.02) + fx * k * 2.2, fx ? 0.06 : 1.3, 1.1, fz ? 0.06 : 1.3, R() < 0.6 ? [1, 0.86, 0.45] : [0.15, 0.95, 1], 5);
    for (const e of [-1, 1]) { box(0, h + 0.1, e * w, w * 2 + 0.3, 0.2, 0.2, [1, 0.2, 0.75], 5); box(e * w, h + 0.1, 0, 0.2, 0.2, w * 2 + 0.3, [1, 0.2, 0.75], 5); } rod([0, h, 0], [0, h + 4, 0], 0.18, 0.08, [0.6, 0.6, 0.7]); ball(0, h + 4.2, 0, 0.35, 0.35, 0.35, [1, 0.2, 0.3], 5); top = h + 4;
  }
  if (!winter) return;
  /* dressed for Christmas: a star on the top, a string of coloured lights round the foot, and presents */
  const star = th === 'space' || th === 'city' || th === 'beach' ? top + 0.8 : top + 1.1;
  for (const [sx, sy] of [[1.7, 0.45], [0.45, 1.7], [0.95, 0.95]]) box(0, star, 0, sx, sy, 0.35, [1, 0.86, 0.15], 5);
  const LAMPS = [[1, 0.15, 0.15], [0.2, 0.9, 0.25], [1, 0.85, 0.2], [0.25, 0.55, 1]];
  for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, q = w + 0.9; const px = clamp(Math.cos(a) * q * 1.5, -q, q), pz = clamp(Math.sin(a) * q * 1.5, -q, q); box(px, 0.9 + Math.sin(i * 1.6) * 0.3, pz, 0.36, 0.36, 0.36, LAMPS[i % 4], 5); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5, px = Math.cos(a) * (w + 2), pz = Math.sin(a) * (w + 2), g = (L.keep.push([x + px, z + pz]), Arena.height(L, x + px, z + pz)); const t = 0.8 + R() * 0.6, col = LAMPS[(i + 1) % 4]; s.box([x + px, g + t / 2, z + pz], [t, t, t], col, 0); s.box([x + px, g + t / 2, z + pz], [t + 0.06, t + 0.06, 0.18], [1, 0.95, 0.8], 0); s.box([x + px, g + t + 0.12, z + pz], [0.45, 0.24, 0.2], [1, 0.95, 0.8], 0); }
}
/* ---------- the ground, in squares, so a blow redraws only what it broke ---------- */
const SIDE = 10, SPAN = SIDE * CELL, SQUARES = Math.ceil(N / SIDE);
const squareOf = v => clamp(Math.floor((v + HALF) / SPAN), 0, SQUARES - 1);
const groundY = (L, x, z) => Arena.height(L, x, z);
/* the colour of one facet of untouched ground */
function facet(L, tri) {
  const th = L.theme, cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3, y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
  const k = th === 'city' ? 1 : L.discs.reduce((m, d) => Math.min(m, 0.55 + 0.45 * clamp(Math.hypot(cx - d.x, cz - d.z) / (d.r + 1), 0, 1)), 1);
  let col = [0, 1, 2].map(n => lerp(T.low[n], T.high[n], clamp(y / (L.mountain ? 30 : 9), 0, 1)) * k), kind = 1.25;
  const steep = Math.max(tri[0][1], tri[1][1], tri[2][1]) - Math.min(tri[0][1], tri[1][1], tri[2][1]);
  if (L.mountain) {
    const patch = muddy(L, cx, cz), tone = 0.86 + hash2(Math.floor(cx / 3), Math.floor(cz / 3)) * 0.3;
    col = col.map((v, n) => (patch > 0.5 && th !== 'snow' && th !== 'candy' ? [0.36, 0.22, 0.11][n] * (0.9 + hash2(cx, cz) * 0.2) : v * tone));
    if (steep > 1.65) { col = T.stone.map(v => v * tone); kind = 2; }
  }
  if (th === 'canyon' && steep > 0.8) { col = T.stone; kind = 2; }          /* bare rock on the steep drops */
  if (th === 'candy') col = [[0.55, 0.88, 0.62], [0.98, 0.66, 0.78], [0.72, 0.68, 0.96], [0.99, 0.88, 0.55]][(Math.floor((cx + 100) / 18) + Math.floor((cz + 100) / 18) * 3) % 4].map(v => v * (0.9 + y * 0.015) * k);
  if (th === 'city') { const road = Math.abs(((cx + 1) % 21 + 21) % 21 - 10.5) < 2.5 || Math.abs(((cz + 1) % 21 + 21) % 21 - 10.5) < 2.5; col = road ? [0.07, 0.07, 0.1] : T.low; }
  if (Season.id === 'winter' && kind !== 2 && th !== 'volcano') {          /* drifts of snow lying over whatever the ground is */
    const drift = Math.sin(cx * 0.11 + Math.sin(cz * 0.07) * 2) + Math.sin(cz * 0.13 + L.seed) + hash2(Math.floor(cx / 2), Math.floor(cz / 2)) * 0.9;
    if (drift > 1.05) col = col.map((v, n) => lerp(v, [0.9, 0.93, 1][n], drift > 1.45 ? 0.95 : 0.55));
  }
  return { col, kind };
}
/* what shows where the ground has been torn open: [deep in it, the earth, the soil thrown up round it] */
const soil = th => th === 'snow' ? [[0.42, 0.48, 0.66], [0.66, 0.73, 0.88], [0.9, 0.94, 1]] : th === 'space' ? [[0.1, 0.09, 0.14], [0.24, 0.22, 0.3], [0.46, 0.43, 0.54]] : th === 'city' ? [[0.13, 0.09, 0.07], [0.3, 0.21, 0.14], [0.46, 0.4, 0.36]] : th === 'volcano' ? [[0.95, 0.36, 0.05], [0.2, 0.09, 0.06], [0.34, 0.2, 0.15]] : th === 'candy' ? [[0.3, 0.14, 0.08], [0.52, 0.29, 0.14], [0.9, 0.72, 0.5]] : [[0.17, 0.085, 0.035], [0.34, 0.19, 0.08], [0.52, 0.34, 0.15]];
const BROKEN = { hole: 1.25, groove: 1, mud: 1.1 };          /* how far past its radius each kind of damage shows */
/* the colour at one spot of broken ground; the edge is ragged, never a neat circle */
function torn(L, marks, x, z, col) {
  const snowy = col[0] > 0.7 && col[1] > 0.75 && col[2] > 0.8, [deep, earth, thrown] = soil(snowy ? 'snow' : L.theme);
  for (const m of marks) {
    const a = Math.atan2(z - m.z, x - m.x), jag = 1 + Math.sin(a * 5 + m.x) * 0.13 + Math.sin(a * 9 + m.z) * 0.09 + (hash2(Math.floor(x * 1.7), Math.floor(z * 1.7)) - 0.5) * 0.3, d = Math.hypot(x - m.x, z - m.z) / (m.r * jag);
    if (d >= BROKEN[m.kind]) continue;
    if (m.kind === 'hole') col = d < 0.38 ? deep : d < 0.82 ? earth.map((v, n) => lerp(deep[n], v, clamp((d - 0.38) / 0.3, 0, 1))) : d < 1 ? earth : col.map((v, n) => lerp(thrown[n], v, clamp((d - 1) / 0.25, 0, 0.75)));
    else if (m.kind === 'groove') col = col.map((v, n) => lerp(v, d < 0.45 ? deep[n] : earth[n], d < 0.7 ? 0.92 : 0.55));
    else col = col.map((v, n) => lerp(v, [0.34, 0.19, 0.07][n] * (0.85 + hash2(x * 0.7, z * 0.7) * 0.3), d < 0.8 ? 0.95 : 0.6));
  }
  return col;
}
/* a flat shape pressed on the ground, following every bump of it */
function patch(s, L, cx, cz, rx2, rz2, turn, col, up, sides) {
  const c = Math.cos(turn), n = Math.sin(turn), at = (u, v) => { const x = cx + u * c + v * n, z = cz - u * n + v * c; return [x, groundY(L, x, z) + up, z]; };
  for (let i = 0; i < sides; i++) { const a = i / sides * 6.283, b = (i + 1) / sides * 6.283; s.tri(at(0, 0), at(Math.cos(a) * rx2, Math.sin(a) * rz2), at(Math.cos(b) * rx2, Math.sin(b) * rz2), col, 1.25, [cx, -99, cz]); }
}
/* the details of one mark: cracks and thrown clods round a hole, loose stones along a groove, a footprint */
function debris(s, L, m, mine) {
  const [deep, , thrown] = soil(L.theme), R = Arena.rng((Math.round(m.x * 31) * 977 + Math.round(m.z * 31)) | 0);
  if (m.kind === 'foot') { if (!mine(m.x, m.z)) return; const col = deep.map(v => v * 1.15), c = Math.cos(m.turn), n = Math.sin(m.turn), at = (u, v) => [m.x + u * c + v * n, m.z - u * n + v * c];
    patch(s, L, m.x, m.z, 0.62, 0.78, m.turn, col, 0.07, 9); for (let i = -2; i <= 2; i++) { const [x, z] = at(i * 0.34, -1.02 + Math.abs(i) * 0.14); patch(s, L, x, z, 0.17, 0.2, m.turn, col, 0.08, 6); } return; }
  const lump = (x, z, w, col) => { if (!mine(x, z)) return; const y = groundY(L, x, z); s.blob([x, y + w * 0.35, z], [w, w * (0.55 + R() * 0.5), w * (0.7 + R() * 0.5)], col, 1.25, 5, 3, 0.3, R); };
  if (m.kind === 'hole') {
    const cracks = m.r > 3 ? 8 : 5;
    for (let i = 0; i < cracks; i++) { let a = i / cracks * 6.283 + R() * 0.6, d = m.r * 0.82, w = 0.17 + R() * 0.1; const legs = 3 + (R() * 2 | 0), step2 = m.r * (0.15 + R() * 0.11);
      let x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d;
      for (let k = 0; k < legs; k++) { a += (R() - 0.5) * 1.1; const nx = x + Math.cos(a) * step2, nz = z + Math.sin(a) * step2, w2 = w * 0.62, sx = -Math.sin(a), sz = Math.cos(a);
        if (mine((x + nx) / 2, (z + nz) / 2)) { const p = (px, pz, q) => [px + sx * q, groundY(L, px + sx * q, pz + sz * q) + 0.1, pz + sz * q]; s.quad(p(x, z, w), p(x, z, -w), p(nx, nz, -w2), p(nx, nz, w2), deep, 1.25, [x, -99, z]); }
        x = nx; z = nz; w = w2; } }
    for (let i = 0, many = Math.round(m.r * 3); i < many; i++) { const a = R() * 6.283, d = m.r * (0.95 + R() * 0.55), w = 0.14 + R() * R() * 0.5; lump(m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, w, i % 3 === 0 ? T.stone : i % 3 === 1 ? thrown : T.tuft); }
    for (let i = 0; i < 3; i++) { const a = R() * 6.283, d = m.r * R() * 0.6; lump(m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, 0.18 + R() * 0.2, thrown); }
  } else for (let i = 0; i < 3; i++) { const a = R() * 6.283, d = m.r * (0.6 + R() * 0.6); lump(m.x + Math.cos(a) * d, m.z + Math.sin(a) * d, 0.13 + R() * 0.22, i ? thrown : T.stone); }
}
function landSquare(L, ci, cj) {
  const s = new Shape(), H = (i, j) => L.hills[j * (N + 1) + i], x0 = -HALF + ci * SPAN, z0 = -HALF + cj * SPAN;
  const near = L.scars.filter(m => m.x > x0 - m.r * 3 - 2 && m.x < x0 + SPAN + m.r * 3 + 2 && m.z > z0 - m.r * 3 - 2 && m.z < z0 + SPAN + m.r * 3 + 2), stains = near.filter(m => BROKEN[m.kind]);
  for (let j = cj * SIDE; j < Math.min(N, (cj + 1) * SIDE); j++) for (let i = ci * SIDE; i < Math.min(N, (ci + 1) * SIDE); i++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL, a = [x, H(i, j), z], b = [x + CELL, H(i + 1, j), z], c = [x + CELL, H(i + 1, j + 1), z + CELL], d = [x, H(i, j + 1), z + CELL];
    const here = stains.filter(m => Math.hypot(m.x - x - CELL / 2, m.z - z - CELL / 2) < m.r * 1.8 + CELL * 0.71);
    for (const tri of [[a, d, b], [b, d, c]]) {
      const f = facet(L, tri);
      if (!here.length) { s.tri(tri[0], tri[1], tri[2], f.col, f.kind, [x, -99, z]); continue; }
      const cut = LITE() ? 3 : 5, [p, q, r] = tri, pt = (u, v) => [0, 1, 2].map(n => p[n] + (q[n] - p[n]) * u / cut + (r[n] - p[n]) * v / cut);
      for (let u = 0; u < cut; u++) for (let v = 0; u + v < cut; v++) {
        const small = [[pt(u, v), pt(u + 1, v), pt(u, v + 1)]]; if (u + v < cut - 1) small.push([pt(u + 1, v), pt(u + 1, v + 1), pt(u, v + 1)]);
        for (const t of small) { const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, mz = (t[0][2] + t[1][2] + t[2][2]) / 3, col = torn(L, here, mx, mz, f.col); s.tri(t[0], t[1], t[2], col, col === f.col ? f.kind : 1.25, [x, -99, z]); }
      }
    }
  }
  const mine = (x, z) => squareOf(x) === ci && squareOf(z) === cj;
  for (const m of near) debris(s, L, m, mine);
  /* what was growing or lying here: gone inside a hole, otherwise down with the ground */
  for (const q of (L.bits.get(ci * SQUARES + cj) || [])) {
    if (!q.stays && near.some(m => m.kind !== 'foot' && Math.hypot(q.x - m.x, q.z - m.z) < m.r * 0.95)) continue;
    if (!q.stays && near.some(m => m.kind === 'foot' && Math.hypot(q.x - m.x, q.z - m.z) < 0.9)) continue;
    const dy = groundY(L, q.x, q.z) - q.y, v = q.v;
    for (let n = 0; n < v.length; n += 10) s.v.push(v[n], v[n + 1] + dy, v[n + 2], v[n + 3], v[n + 4], v[n + 5], v[n + 6], v[n + 7], v[n + 8], v[n + 9]);
  }
  return tiles(s);
}
/* redraw the squares that have been damaged, a few each frame so that nothing stutters */
const dirty = new Set();
function smudge(x, z, r) { for (let i = squareOf(x - r); i <= squareOf(x + r); i++) for (let j = squareOf(z - r); j <= squareOf(z + r); j++) dirty.add(i * SQUARES + j); }
function mendLand() {
  const L = G.L; if (!world || !L.scars) return;
  if (L.dents.length) { for (const [x, z, r] of L.dents.splice(0)) smudge(x, z, r + 3); L.dug++; }
  let n = 0;
  for (const key of dirty) { dirty.delete(key); world.land[key].forEach(drop); world.land[key] = landSquare(L, Math.floor(key / SQUARES), key % SQUARES); if (L.tracks.has(key)) stale.add(key); if (++n >= (LITE() ? 1 : 3)) break; }
}
/* the prints of running feet. They stay all round, so each square keeps its own thin mesh of them, cheap to draw again */
const stale = new Set();
/* a runner's track is made the way a boulder's groove is: the ground itself torn to earth, with a ragged edge, a dark
   middle and stones thrown beside it. Only narrower. It is drawn just over the ground, and only where the feet went */
const RUN = 1.05;          /* a boulder's is 1.5 */
function printMesh(L, key) {
  const ci = Math.floor(key / SQUARES), cj = key % SQUARES, s = new Shape(), marks = [];
  for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) if (a >= 0 && b >= 0 && a < SQUARES && b < SQUARES) for (const m of L.tracks.get(a * SQUARES + b) || []) {
    for (const k of [0.5, 1]) marks.push({ x: m.x + (m.x1 - m.x) * k, z: m.z + (m.z1 - m.z) * k, r: RUN, kind: 'groove', end: k === 1 });
  }
  if (!marks.length) return [];
  const H = (i, j) => L.hills[j * (N + 1) + i], cut = LITE() ? 3 : 4, x0 = -HALF + ci * SPAN, z0 = -HALF + cj * SPAN;
  const local = marks.filter(m => m.x > x0 - 2 && m.x < x0 + SPAN + 2 && m.z > z0 - 2 && m.z < z0 + SPAN + 2);
  for (let j = cj * SIDE; j < Math.min(N, (cj + 1) * SIDE); j++) for (let i = ci * SIDE; i < Math.min(N, (ci + 1) * SIDE); i++) {
    const x = -HALF + i * CELL, z = -HALF + j * CELL, here = local.filter(m => Math.abs(m.x - x - CELL / 2) < CELL / 2 + RUN * 1.6 && Math.abs(m.z - z - CELL / 2) < CELL / 2 + RUN * 1.6);
    if (!here.length) continue;
    const a = [x, H(i, j), z], b = [x + CELL, H(i + 1, j), z], c = [x + CELL, H(i + 1, j + 1), z + CELL], d = [x, H(i, j + 1), z + CELL];
    for (const tri of [[a, d, b], [b, d, c]]) {
      const f = facet(L, tri), [p, q, r] = tri, pt = (u, v) => [0, 1, 2].map(n => p[n] + (q[n] - p[n]) * u / cut + (r[n] - p[n]) * v / cut + (n === 1 ? 0.045 : 0));
      for (let u = 0; u < cut; u++) for (let v = 0; u + v < cut; v++) {
        const small = [[pt(u, v), pt(u + 1, v), pt(u, v + 1)]]; if (u + v < cut - 1) small.push([pt(u + 1, v), pt(u + 1, v + 1), pt(u, v + 1)]);
        for (const t of small) {
          const mx = (t[0][0] + t[1][0] + t[2][0]) / 3, mz = (t[0][2] + t[1][2] + t[2][2]) / 3, close = here.filter(m => Math.abs(m.x - mx) < 1.6 && Math.abs(m.z - mz) < 1.6); if (!close.length) continue;
          /* many marks lie on top of each other along a path: the nearest one alone decides, so the edges stay soft */
          let best = close[0], bd = 1e9; for (const m of close) { const q2 = (m.x - mx) ** 2 + (m.z - mz) ** 2; if (q2 < bd) { bd = q2; best = m; } }
          const col = torn(L, [best], mx, mz, f.col); if (col !== f.col) s.tri(t[0], t[1], t[2], col, 1.25, [x, -99, z]);
        }
      }
    }
  }
  const mine = (px, pz) => squareOf(px) === ci && squareOf(pz) === cj;
  marks.forEach((m, n) => { if (m.end && n % 4 === 1) debris(s, L, { x: m.x, z: m.z, r: RUN, kind: 'groove' }, mine); });          /* the loose stones, as beside a boulder's */
  return s.v.length ? tiles(s) : [];
}
const printed = new Map();
function mendPrints() {
  if (!world || !G.L.tracks || !stale.size) return; let n = 0;
  for (const key of stale) { if (clock - (printed.get(key) || -9) < (LITE() ? 0.6 : 0.3) && clock >= printed.get(key)) continue; stale.delete(key); printed.set(key, clock); (world.tracks.get(key) || []).forEach(drop); world.tracks.set(key, printMesh(G.L, key)); if (++n >= (LITE() ? 1 : 2)) break; }
}
window.track = (x, z, x1, z1) => {
  const L = G && G.L; if (!L || !L.tracks) return;
  const key = squareOf(x) * SQUARES + squareOf(z); let list = L.tracks.get(key); if (!list) L.tracks.set(key, list = []);
  list.push({ x, z, x1, z1 }); if (list.length > (LITE() ? 90 : 220)) list.shift(); stale.add(key);
  for (const [dx, dz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const near = squareOf(x1 + dx) * SQUARES + squareOf(z1 + dz); if (near !== key) stale.add(near); }
};
/* something has marked the ground here. Footprints fade from the far past, so the list never grows without end */
window.scar = (x, z, r, kind, turn) => {
  const L = G && G.L; if (!L || !L.scars) return;
  if (L.scars.some(m => m.kind === kind && Math.hypot(m.x - x, m.z - z) < r * 0.3)) return;
  L.scars.push({ x, z, r, kind, turn: turn || 0 }); smudge(x, z, r * 2.6 + 1);
  const most = kind === 'foot' ? 90 : 260, of = L.scars.filter(m => m.kind === kind);
  if (of.length > most) { const old = of[0]; L.scars.splice(L.scars.indexOf(old), 1); smudge(old.x, old.z, old.r * 2.6 + 1); }
};
/* ---------- walls and buildings: each drawn on its own, and drawn again when something has hit it ---------- */
const wallSig = b => b.x0 + '|' + b.x1 + '|' + b.z0 + '|' + b.z1 + '|' + b.y0 + '|' + b.y1 + '|' + (b.hits || 0) + '|' + (b.gone ? 1 : 0);
/* the same dice for every column of one wall, so they match each other */
const wallSeed = (L, b) => L.seed * 13 + Math.round((b.whole || b).x0 * 71 + (b.whole || b).z0 * 1931) + 7;
/* what a broken one is made of */
const rubbleCol = (L, k) => k === 'hut' || k === 'wafer' ? [0.6, 0.4, 0.2] : k === 'cake' ? [0.93, 0.72, 0.45] : k === 'ice' ? [0.82, 0.9, 1] : T.stone;
function wallShape(s, L, b, R) {
  const th = L.theme, shade = (col, k) => col.map(v => Math.min(1, v * k)), pick = a => a[(R() * a.length) | 0];
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0, k = b.kind, n = Math.abs(Math.round(b.x0 * 7 + b.z0 * 13));
    const body = (col, mat, lid) => { s.box([cx, (b.y0 + b.y1 - lid) / 2, cz], [w, b.y1 - lid - b.y0, d], col, mat); };
    if (k === 'mark') { landmark(s, th, cx, cz, Arena.height(L, cx, cz), b, R, L); return; }
    if (Season.id === 'winter' && th !== 'volcano' && k !== 'house' && k !== 'roof') { const white = [0.93, 0.96, 1]; s.box([cx, b.y1 + 0.04, cz], [w * 0.82, 0.1, d * 0.82], white, 0); for (let i = 0; i < 5; i++) s.blob([cx + (R() - 0.5) * w * 0.7, b.y1 + 0.05, cz + (R() - 0.5) * d * 0.7], [0.5 + R() * 0.5, 0.16 + R() * 0.14, 0.5 + R() * 0.5], white, 0, 7, 4); }
    const cap = (col, mat, thick, lip) => s.box([cx, b.y1 - thick / 2, cz], [w + lip, thick, d + lip], col, mat);
    if (k === 'grave') { body(T.stone, 2, 0.15); cap(shade(T.stone, 1.25), 2, 0.16, 0.12); if (n % 3 === 0) { s.box([cx, b.y1 + 0.35, cz], [0.14, 0.7, 0.14], T.stone, 0); s.box([cx, b.y1 + 0.45, cz], [0.6, 0.14, 0.14], T.stone, 0); } }
    else if (k === 'building') {
      body(shade(T.stone, 0.8 + R() * 0.5), 0, 0.3); cap(T.cap, 1, 0.3, 0.3);
      const neon = pick([[1, 0.2, 0.75], [0.15, 0.95, 1], [1, 0.85, 0.2], [0.5, 0.35, 1]]);
      for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const along = dx ? d : w; for (let y = 2; y < b.y1 - 1.2; y += 2.3) for (let t = -along / 2 + 1.2; t < along / 2 - 0.6; t += 1.9) if (R() < 0.55) s.box([cx + (dx ? dx * (w / 2 + 0.02) : t), y, cz + (dz ? dz * (d / 2 + 0.02) : t)], [dx ? 0.05 : 0.8, 1, dz ? 0.05 : 0.8], R() < 0.7 ? [1, 0.86, 0.45] : neon, 5); }
      for (const side of [-1, 1]) { s.box([cx, b.y1 + 0.03, cz + side * d / 2], [w + 0.4, 0.14, 0.16], neon, 5); s.box([cx + side * w / 2, b.y1 + 0.03, cz], [0.16, 0.14, d + 0.4], neon, 5); }
    } else if (k === 'ice') { body(T.stone, 2, 0.4); cap([0.95, 0.97, 1], 1, 0.4, 0.3); for (let i = 0; i < (w + d) * 0.8; i++) { const side = R() < 0.5, e = R() < 0.5, x = side ? (e ? b.x0 - 0.12 : b.x1 + 0.12) : b.x0 + R() * w, z = side ? b.z0 + R() * d : (e ? b.z0 - 0.12 : b.z1 + 0.12); s.limb([x, b.y1 - 0.4, z], [x, b.y1 - 0.8 - R(), z], 0.13, 0.01, [0.75, 0.9, 1], 0, 4); } }
    else if (k === 'metal') { body(shade(T.stone, 0.85 + (n % 3) * 0.12), 2, 0.2); cap(T.cap, 0, 0.2, 0.2); for (const side of [-1, 1]) { s.box([cx, b.y1 - 0.45, cz + side * (d / 2 + 0.02)], [w * 0.7, 0.14, 0.05], [0.2, 0.95, 0.9], 5); s.box([cx + side * (w / 2 + 0.02), b.y1 - 0.45, cz], [0.05, 0.14, d * 0.7], [0.2, 0.95, 0.9], 5); } if (b.y0 > Arena.height(L, cx, cz) + 1) s.box([cx, b.y0 - 0.1, cz], [w * 0.4, 0.2, d * 0.4], [1, 0.45, 0.9], 5); }
    else if (k === 'basalt') { body(T.stone, 2, 0.3); cap(T.cap, 0, 0.3, 0.2); if (R() < 0.6) for (const side of [-1, 1]) s.box([cx + side * (w / 2 + 0.02), b.y0 + (b.y1 - b.y0) * (0.3 + R() * 0.4), cz + (R() - 0.5) * d * 0.5], [0.05, 1 + R() * 2.5, 0.18], [1, 0.45, 0.05], 5); }
    else if (k === 'cake') { const icing = pick([[0.99, 0.55, 0.72], [0.98, 0.95, 0.92], [0.45, 0.26, 0.16], [0.6, 0.85, 0.98]]); body(pick([[0.93, 0.74, 0.45], [0.95, 0.6, 0.62], [0.55, 0.33, 0.2]]), 0, 0.45); cap(icing, 0, 0.45, 0.35); for (let i = 0; i < (w + d) * 1.4; i++) { const side = R() < 0.5, e = R() < 0.5; s.box([side ? (e ? b.x0 - 0.1 : b.x1 + 0.1) : b.x0 + R() * w, b.y1 - 0.6, side ? b.z0 + R() * d : (e ? b.z0 - 0.1 : b.z1 + 0.1)], [0.32, 0.3 + R() * 0.7, 0.32], icing, 0); } for (let i = 0; i < 6; i++) s.blob([b.x0 + R() * w, b.y1 + 0.14, b.z0 + R() * d], [0.2, 0.2, 0.2], [0.95, 0.12, 0.2], 0, 6, 4); }
    else if (k === 'wafer') { body([0.93, 0.72, 0.4], 2, 0.2); cap([0.45, 0.26, 0.16], 0, 0.2, 0.2); }
    else if (k === 'hut') { body([0.62, 0.42, 0.22], 2, 0.3); cap([0.93, 0.75, 0.34], 0, 0.35, 0.9); s.box([cx, Arena.height(L, cx, b.z1) + 0.9, b.z1 + 0.03], [1.1, 1.8, 0.05], [0.2, 0.12, 0.07], 0); }
    else if (k === 'house') { s.box([cx, (b.y0 + b.y1) / 2, cz], [w, b.y1 - b.y0, d], [0.66, 0.43, 0.2], 2); for (let y = b.y1 - 5.6; y < b.y1; y += 1.1) s.box([cx, y, cz], [w + 0.1, 0.12, d + 0.1], [0.36, 0.22, 0.1], 0); s.box([cx, b.y1 - 0.15, cz], [w + 0.2, 0.34, d + 0.2], [0.93, 0.86, 0.66], 0); }
    else if (k === 'roof') { const red = [0.72, 0.18, 0.13]; for (let i = 0; i < 5; i++) s.box([cx, b.y0 + 0.4 + i * 0.75, cz], [w - i * 2.7, 0.8, d - i * 0.5], i % 2 ? shade(red, 0.82) : red, 0); s.box([cx + w * 0.24, b.y0 + 3.4, cz + d * 0.2], [1.2, 3.4, 1.2], [0.5, 0.45, 0.42], 2); }
    else if (k === 'sand' || k === 'pyramid') { body(T.stone, 2, 0.25); cap(T.cap, 0, 0.25, 0.25); }
    else if (k === 'crypt') { body(T.stone, 2, 0.35); cap(T.cap, 1, 0.35, 0.5); s.box([cx, Arena.height(L, cx, b.z1) + 1.1, b.z1 + 0.03], [1.3, 2.2, 0.05], [0.03, 0.02, 0.06], 4); for (const side of [-1, 1]) s.box([cx + side * 1.1, Arena.height(L, cx, b.z1) + 1.9, b.z1 + 0.12], [0.22, 0.3, 0.22], [0.5, 1, 0.55], 5); }
    else if (k === 'mesa') { body(T.stone, 2, 0.35); cap(T.cap, 1, 0.35, 0.35); for (let y = b.y0 + 2.5; y < b.y1 - 1; y += 2.6) s.box([cx, y, cz], [w + 0.08, 0.35, d + 0.08], [0.9, 0.62, 0.36], 2); }
    else { body(T.stone, 2, 0.35); s.box([cx, b.y1 - 0.18, cz], [w + 0.3, 0.36, d + 0.3], T.cap, 1); for (let i = 0; i < (w + d) * 1.2; i++) { const side = R() < 0.5, e = R() < 0.5; s.box([side ? (e ? b.x0 : b.x1) : b.x0 + R() * w, b.y1 - 0.45 - R() * 0.5, side ? b.z0 + R() * d : (e ? b.z0 : b.z1)], [0.5, 0.3 + R() * 0.7, 0.5], T.leaf[1], 3); } }
}
function wallMesh(L, b) {
  const s = new Shape(), R = Arena.rng(wallSeed(L, b)), now = { y0: b.y0, y1: b.y1 }, was = b.was || now, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0, col = rubbleCol(L, b.kind);
  const ground = Arena.height(L, cx, cz), dark = col.map(v => v * 0.32), shade = q => col.map(v => Math.min(1, v * q)), hurt = b.hits > 0;
  if (!b.gone) {
    wallShape(s, L, b, R);
    if (hurt) {
      if (b.kind !== 'mark' && b.y1 < was.y1 - 0.1) {          /* the top has been torn off: a ragged crown of what is left, and the dark inside showing */
        s.box([cx, b.y1 + 0.03, cz], [w * 0.86, 0.14, d * 0.86], dark, 0);
        for (let i = 0, many = Math.round((w + d) * 1.6); i < many; i++) { const side = i % 4, t = R() - 0.5, x = side < 2 ? cx + t * w * 0.9 : side === 2 ? b.x0 + 0.25 : b.x1 - 0.25, z = side < 2 ? (side ? b.z1 - 0.25 : b.z0 + 0.25) : cz + t * d * 0.9, h = 0.2 + R() * R() * 1.3; s.box([x, b.y1 + h / 2 - 0.05, z], [0.35 + R() * 0.7, h, 0.35 + R() * 0.7], shade(0.75 + R() * 0.45), 2); }
        for (let i = 0; i < 4; i++) s.blob([cx + (R() - 0.5) * w * 0.6, b.y1 + 0.12, cz + (R() - 0.5) * d * 0.6], [0.25 + R() * 0.4, 0.2 + R() * 0.25, 0.25 + R() * 0.4], shade(0.6 + R() * 0.3), 0, 5, 3, 0.3, R);
      }
      const top = b.kind === 'mark' ? ground + Math.min(9, b.mh || 9) : b.y1, low = Math.max(b.y0, ground - 0.5), pad = b.kind === 'mark' ? 0.08 : 0.06;
      for (let i = 0, many = Math.min(12, b.hits * (b.kind === 'mark' ? 4 : 2)); i < many; i++) {          /* cracks running down the faces */
        const side = (i + (R() * 4 | 0)) % 4, along = side < 2 ? w : d; let t = (R() - 0.5) * along * 0.8, y = top - R() * 0.4;
        for (let j = 0; j < 4 && y > low + 0.3; j++) { const nt = clamp(t + (R() - 0.5) * 1.1, -along / 2 + 0.1, along / 2 - 0.1), ny = Math.max(low, y - 0.4 - R() * 0.6), q = 0.1 - j * 0.018, p = (u, yy) => side < 2 ? [cx + u, yy, side ? b.z1 + pad : b.z0 - pad] : [side === 2 ? b.x0 - pad : b.x1 + pad, yy, cz + u]; s.quad(p(t - q, y), p(t + q, y), p(nt + q, ny), p(nt - q, ny), dark, 1.25, [cx, (y + ny) / 2, cz]); t = nt; y = ny; }
      }
    }
  }
  if (hurt) {          /* what has come off lies round the foot of it */
    const heap = b.gone, many = heap ? Math.min(26, Math.round((was.y1 - Math.max(was.y0, ground) + 2) * 1.6 + (w + d))) : Math.min(16, b.hits * 4);
    for (let i = 0; i < many; i++) {
      let x, z; if (heap) { x = cx + (R() - 0.5) * w * 1.3; z = cz + (R() - 0.5) * d * 1.3; } else { const a = R() * 6.283; x = cx + Math.cos(a) * (w / 2 + 0.4 + R() * 1.6); z = cz + Math.sin(a) * (d / 2 + 0.4 + R() * 1.6); }
      const size = 0.25 + R() * R() * (heap ? 1.1 : 0.7), y = Arena.height(L, x, z), h = size * (0.5 + R() * 0.5);
      if (i % 3) s.box([x, y + h * 0.4, z], [size, h, size * (0.6 + R() * 0.7)], shade(0.65 + R() * 0.55), 2); else s.blob([x, y + h * 0.3, z], [size * 0.7, h * 0.6, size * 0.6], shade(0.7 + R() * 0.3), 0, 5, 3, 0.35, R);
    }
  }
  return tiles(s);
}
/* draw again whatever has changed, a couple each frame */
function mendWalls() {
  const L = G.L; if (!world || !world.walls) return;
  if (L.boxes.length !== world.boxes) { world.boxes = L.boxes.length; const known = new Set(world.walls.map(q => q.b)); for (const b of L.boxes) if (b.of !== undefined && !known.has(b)) world.walls.push({ b, sig: '', mesh: [] }); }          /* a wall has just been cut into columns */
  let done = 0, lit = false;
  for (const q of world.walls) { const sig = wallSig(q.b); if (sig === q.sig) continue; q.sig = sig; q.mesh.forEach(drop); q.mesh = wallMesh(L, q.b); lit = true; if (++done >= (LITE() ? 6 : 14)) break; }
  if (lit) L.dug++;
}
function buildWorld(L) {
  const s = new Shape(), R = Arena.rng(L.seed + 77), H = (i, j) => L.hills[j * (N + 1) + i], th = L.theme;
  const shade = (col, k) => col.map(v => Math.min(1, v * k)), pick = a => a[(R() * a.length) | 0];
  const nearTree = (x, z) => L.discs.reduce((k, d) => Math.min(k, 0.55 + 0.45 * clamp(Math.hypot(x - d.x, z - d.z) / (d.r + 1), 0, 1)), 1);
  L.scars = []; L.dents = []; L.keep = []; L.dug = 0; L.tracks = new Map(); stale.clear();
  const bits = new Map();          /* grass, stones, bushes: kept by square, so a hole can take them away */
  const bit = (x, z, y, draw2, stays) => { const c = new Shape(); draw2(c); const key = squareOf(x) * SQUARES + squareOf(z); let list = bits.get(key); if (!list) bits.set(key, list = []); list.push({ x, z, y, v: c.v, stays }); };
  const flat = (y, col) => s.quad([-HALF, y, -HALF], [HALF, y, -HALF], [HALF, y, HALF], [-HALF, y, HALF], col, 5, [0, -99, 0]);
  if (L.lava !== null) { flat(L.lava, T.lava); for (let i = 0; i < 500; i++) { const x = (R() - 0.5) * HALF * 2, z = (R() - 0.5) * HALF * 2; if (Arena.height(L, x, z) < L.lava - 0.3) s.box([x, L.lava, z], [0.6 + R() * 2, 0.06, 0.6 + R() * 2], pick([[1, 0.62, 0.08], [1, 0.8, 0.2], [0.75, 0.2, 0.03]]), 5); } }
  if (L.water !== null) { flat(L.water, T.water); for (let i = 0; i < 900; i++) { const x = (R() - 0.5) * HALF * 2, z = (R() - 0.5) * HALF * 2; if (Arena.height(L, x, z) < L.water - 0.2) s.box([x, L.water + 0.01, z], [0.5 + R() * 2.2, 0.02, 0.14], [0.6, 0.88, 0.94], 4); } }

  /* the things to climb */
  const walls = L.boxes.filter(b => !b.plank && !b.made && b.kind !== 'hidden').map(b => ({ b, sig: wallSig(b), mesh: wallMesh(L, b) }));          /* each on its own, so it can be broken */

  /* the walls all round, and what stands on them */
  const E = HALF;
  for (const [x, z, w, d] of [[0, -E - 2, E * 2 + 8, 4], [0, E + 2, E * 2 + 8, 4], [-E - 2, 0, 4, E * 2], [E + 2, 0, 4, E * 2]]) { s.box([x, WALL / 2 - 3, z], [w, WALL + 6, d], T.wall, 2); s.box([x, WALL + 0.1, z], [w + 0.5, 0.6, d + 0.5], th === 'city' ? [1, 0.2, 0.75] : T.cap, th === 'city' ? 5 : 1); }
  for (let i = 0; i < 4; i++) for (let t = -E; t <= E; t += 7 + R() * 7) {
    const at = (o, y) => i === 0 ? [t, y, -E - o] : i === 1 ? [t, y, E + o] : i === 2 ? [-E - o, y, t] : [E + o, y, t];
    if (th === 'city') { const h = 6 + R() * 22; s.box(at(3, WALL + h / 2), [5, h, 5], shade(T.stone, 0.7 + R() * 0.5), 0); for (let k = 0; k < 12; k++) { const p = at(0.4, WALL + 1 + R() * (h - 1.5)); if (i < 2) p[0] += (R() - 0.5) * 4; else p[2] += (R() - 0.5) * 4; s.box(p, [0.6, 0.8, 0.6], pick([[1, 0.86, 0.45], [1, 0.2, 0.75], [0.15, 0.95, 1]]), 5); } }
    else if (R() < 0.62) { const p = at(1 + R() * 2.5, WALL); tree(s, p[0], WALL, p[2], 0.5, WALL + 4 + R() * 6, 2 + R() * 1.8, R); }
    else { const h = 2 + R() * 4; s.box(at(1.4, WALL + h / 2), [2.6, h, 2.6], shade(T.stone, 1.1), 2); }
    if (R() < 0.7 && th !== 'city') { const p = at(-0.2, 0), soft = th === 'jungle' || th === 'haunted'; s.blob([p[0], 0.8, p[2]], [2 + R() * 2, 1.6 + R() * 2.5, 2 + R() * 2], soft ? T.leaf[0] : th === 'snow' ? [0.9, 0.94, 1] : th === 'candy' ? pick([[0.98, 0.5, 0.65], [0.55, 0.8, 0.98], [0.98, 0.95, 0.95]]) : T.rock, soft ? 3 : 0, 8, 5, 0.18, R); }
  }
  for (const w of L.sights || []) {
    const S = w.size, at = (x, y, z) => { const c = Math.cos(w.turn), n = Math.sin(w.turn); return [w.x + (x * c - z * n) * S, w.y + y * S, w.z + (x * n + z * c) * S]; }, rod = (a, b, r0, r1, col, k) => s.limb(at(...a), at(...b), r0 * S, r1 * S, col, k || 0, 7), ball = (p, r, col, k) => s.blob(at(...p), r.map(v => v * S), col, k || 0, 10, 7);
    const GOLD = [1, 0.8, 0.12], BONE = [0.92, 0.89, 0.78], DARK = [0.08, 0.05, 0.1], ROCK = shade(T.stone, 1.15), GEM = [[0.3, 0.95, 1], [1, 0.4, 0.85], [0.55, 1, 0.45]];
    if (w.kind === 'banana') { ball([0, 0.6, 0], [4, 1.2, 4], ROCK); const P = [[-4.5, 9], [-2.6, 5.4], [0, 4.2], [2.6, 5.4], [4.5, 9.4]]; [1.1, 2, 2.1, 1.7].forEach((r, i) => rod([P[i][0], P[i][1], 0], [P[i + 1][0], P[i + 1][1], 0], r, [2, 2.1, 1.7, 0.7][i], GOLD, i % 2 ? 0 : 4)); rod([4.5, 9.4, 0], [5, 10.8, 0], 0.7, 0.5, [0.35, 0.22, 0.05]); }
    else if (w.kind === 'skull') { ball([0, 4, 0], [5, 4.4, 4.6], BONE); ball([0, 1.4, -1], [3.2, 1.8, 3], BONE); for (const x of [-1.9, 1.9]) ball([x, 4.2, -4], [1.3, 1.5, 0.9], DARK, 4); ball([0, 2.6, -4.1], [0.6, 0.8, 0.5], DARK, 4); for (let i = -2; i <= 2; i++) rod([i * 0.9, 1.5, -3.7], [i * 0.9, 0.4, -3.8], 0.3, 0.2, BONE); }
    else if (w.kind === 'head') { ball([0, 5, 0], [4.2, 6, 4], ROCK); ball([0, 8.2, -3], [4.4, 1, 1.6], shade(T.stone, 0.75)); for (const x of [-1.8, 1.8]) ball([x, 6.8, -3.6], [0.9, 0.6, 0.5], GEM[0], 4); rod([0, 7, -4], [0, 3.6, -4.8], 0.6, 1.2, ROCK); rod([-1.8, 2.2, -3.6], [1.8, 2.2, -3.6], 0.5, 0.5, shade(T.stone, 0.6)); }
    else if (w.kind === 'floating') { for (let i = 0; i < 7; i++) { const p = [Math.cos(i * 2.4) * (3 + i), 13 + (i % 3) * 4, Math.sin(i * 2.4) * (3 + i)], r = 1 + (i % 3) * 0.8; ball(p, [r, r * 0.7, r], ROCK); rod([p[0], p[1] - r * 0.5, p[2]], [p[0], p[1] - r * 2.2, p[2]], r * 0.6, 0.05, shade(T.stone, 0.7)); ball([p[0], p[1] + r * 0.55, p[2]], [r * 0.8, r * 0.25, r * 0.8], T.cap, 1); } }
    else if (w.kind === 'crystals') { for (let i = 0; i < 11; i++) { const a = i * 2.4, q = (i % 4) * 1.6, x = Math.cos(a) * q, z = Math.sin(a) * q, h = 4 + ((i * 7) % 6) * 1.4; rod([x, 0, z], [x * 1.6, h, z * 1.6], 0.9, 0.05, GEM[i % 3], 5); } }
    else if (w.kind === 'balloons') { for (let i = 0; i < 4; i++) { const x = Math.cos(i * 1.7) * 6, z = Math.sin(i * 1.7) * 6, y = 17 + (i % 3) * 5, col = [[0.95, 0.2, 0.25], [0.2, 0.6, 0.95], [1, 0.8, 0.1], [0.55, 0.3, 0.9]][i]; ball([x, y, z], [2.6, 3.2, 2.6], col); ball([x, y, z], [2.66, 1, 2.66], BONE); s.box(at(x, y - 5, z), [1.3 * S, 1 * S, 1.3 * S], [0.5, 0.33, 0.16], 2); for (const dx of [-0.6, 0.6]) rod([x + dx, y - 4.5, z], [x + dx * 2, y - 2.6, z], 0.06, 0.06, DARK); } }
    else if (w.kind === 'rainbow') { [[1, 0.2, 0.2], [1, 0.6, 0.1], [1, 0.9, 0.2], [0.3, 0.9, 0.3], [0.2, 0.6, 1], [0.6, 0.3, 0.9]].forEach((col, n) => { const R0 = 14 - n * 0.8; for (let i = 0; i < 12; i++) { const a = i / 12 * 3.1416, b = (i + 1) / 12 * 3.1416; rod([Math.cos(a) * R0, Math.sin(a) * R0, 0], [Math.cos(b) * R0, Math.sin(b) * R0, 0], 0.4, 0.4, col, 5); } }); }
    else { for (let i = 0; i < 6; i++) for (const x of [-1, 1]) { const z = i * 2.4 - 6, h = 7 - Math.abs(i - 2.5); rod([x * 4, 0, z], [x * 3.4, h * 0.75, z], 0.6, 0.45, BONE); rod([x * 3.4, h * 0.75, z], [x * 0.6, h, z], 0.45, 0.15, BONE); } rod([0, 7, -7.5], [0, 7, 7.5], 0.7, 0.7, BONE); }
  }
  const crowns = L.cyls.map((c, i) => { const crown = new Shape(); if (!c.mine) tree(c.r < 0.95 && L.heist ? crown : s, c.x, c.y0 + 1, c.z, c.r, c.y1, L.discs[i].r, R, crown); return mesh(crown); });

  if (L.heist) {
    const at = (x, z) => Arena.height(L, x, z), STONE = shade(T.stone, 1.1), WOOD = [0.5, 0.32, 0.15], FIRE = [1, 0.55, 0.08], GOLD = [1, 0.8, 0.15];
    const torch = (x, z, h) => { const y = at(x, z); s.limb([x, y - 0.2, z], [x, y + h, z], 0.16, 0.12, WOOD, 0, 6); s.box([x, y + h + 0.1, z], [0.5, 0.2, 0.5], STONE, 2); s.blob([x, y + h + 0.5, z], [0.22, 0.42, 0.22], FIRE, 5, 6, 4); s.blob([x, y + h + 0.42, z], [0.12, 0.26, 0.12], [1, 0.9, 0.35], 5, 5, 3); };
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = Math.cos(a) * 4.7, z = Math.sin(a) * 4.7; s.box([x, at(x, z) + 0.08, z], [1, 0.34, 1], i % 2 ? STONE : shade(STONE, 0.8), 2); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 14 + r * 8; i++) { const a = i / (14 + r * 8) * 6.283 + r, q = 1.2 + r * 1.15, x = Math.cos(a) * q, z = Math.sin(a) * q; s.box([x, at(x, z) + 0.02, z], [0.85, 0.08, 0.85], (i + r) % 2 ? T.cap : shade(GOLD, 0.75), 1); }
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; torch(Math.cos(a) * 9, Math.sin(a) * 9, 3.2); }
    for (let i = 0; i < 8; i++) { const a = i * 0.785, x = Math.cos(a) * 15, z = Math.sin(a) * 15, y = at(x, z); s.box([x, y + 0.9, z], [1.1, 2.2, 1.1], STONE, 2); s.box([x, y + 2.15, z], [1.35, 0.3, 1.35], shade(STONE, 1.2), 2); s.box([x, y + 2.55, z], [0.45, 0.5, 0.45], GOLD, 0); }
    const [hx, , hz] = L.heist, d = Math.hypot(hx, hz), ux = hx / d, uz = hz / d;
    for (let q = 7; q < d - 8; q += 2.1) { const side = Math.sin(q * 1.3) * 0.8, x = ux * q - uz * side, z = uz * q + ux * side; const y = at(x, z); bit(x, z, y, c => c.blob([x, y + 0.02, z], [0.75, 0.12, 0.6], shade(STONE, 0.85 + R() * 0.3), 0, 7, 3, 0.18, R)); }
    for (const q of [14, 28, 40]) for (const side of [-2.6, 2.6]) { const x = ux * q - uz * side, z = uz * q + ux * side; L.keep.push([x, z]); torch(x, z, 1.6); }
  }
  /* bushes and toadstools */
  for (let i = 0; i < 260; i++) {
    const x = (R() - 0.5) * (E * 2 - 6), z = (R() - 0.5) * (E * 2 - 6), y = Arena.height(L, x, z);
    if ((L.lava !== null && y < L.lava + 0.4) || (L.water !== null && y < L.water + 0.2) || Math.hypot(x, z) < 17 || th === 'city' || th === 'space') continue;
    bit(x, z, y, s => {
    if (th === 'jungle' || th === 'haunted' || th === 'candy') { if (i % 2) { const h = 0.3 + R() * 0.45, cap = th === 'haunted' ? [0.55, 0.95, 0.75] : th === 'candy' ? [0.98, 0.35, 0.55] : [0.86, 0.2, 0.12]; s.limb([x, y - 0.1, z], [x, y + h, z], 0.09, 0.07, [0.92, 0.88, 0.76], 0, 5); s.blob([x, y + h + 0.06, z], [0.28 + h * 0.3, 0.17, 0.28 + h * 0.3], cap, th === 'haunted' ? 5 : 0, 7, 4); } else s.blob([x, y + 0.2, z], [0.6 + R() * 0.6, 0.45 + R() * 0.3, 0.6 + R() * 0.6], T.leaf[i % 4 ? 0 : 1], 3, 7, 4, 0.2, R);
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(); s.blob([x + Math.cos(a) * 0.65, y + 0.12, z + Math.sin(a) * 0.65], [0.38 + R() * 0.2, 0.32 + R() * 0.18, 0.38 + R() * 0.2], T.leaf[k % 2].map(v => Math.min(1, v * (k === 2 ? 1.25 : 0.85))), 3, 6, 3, 0.22, R); }
      if (i % 8 === 0) for (let k = 0; k < 6; k++) { const a = k * 1.05 + R(); s.blob([x + Math.cos(a) * 0.6, y + 0.45 + R() * 0.25, z + Math.sin(a) * 0.6], [0.09, 0.09, 0.09], [0.95, 0.15, 0.25], 0, 5, 3); } }
    else { const w = 0.45 + R() * 0.7, h = 0.3 + R() * 0.45; s.blob([x, y + 0.1, z], [w, h, 0.45 + R() * 0.7], i % 3 ? T.rock : T.tuft, 0, 6, 4, 0.25, R); if (i % 3) { s.blob([x + w * 0.8, y + 0.05, z + 0.3], [w * 0.4, h * 0.5, w * 0.45], T.rock.map(v => v * 0.82), 0, 5, 3, 0.25, R); if (th === 'jungle' || th === 'haunted') s.blob([x, y + 0.1 + h * 0.72, z], [w * 0.6, h * 0.34, w * 0.6], T.leaf[0], 3, 6, 3, 0.2, R); } }
    });
  }

  /* small things lying about */
  for (let i = 0; i < (LITE() ? 0 : Settings.get('low') ? 1500 : PHONE ? 3500 : 9000); i++) {
    const x = (R() - 0.5) * (E * 2 - 3), z = (R() - 0.5) * (E * 2 - 3), y = Arena.height(L, x, z);
    if ((L.lava !== null && y < L.lava + 0.2) || (L.water !== null && y < L.water)) continue;
    bit(x, z, y, s => {
    if (i % 9 === 0) s.blob([x, y + 0.05, z], [0.2 + R() * 0.3, 0.16 + R() * 0.2, 0.2 + R() * 0.3], T.rock, 0, 6, 3, 0.2, R);
    else if (th === 'space') { if (i % 23 === 1) s.limb([x, y - 0.1, z], [x + R() * 0.3, y + 0.5 + R() * 0.7, z + R() * 0.3], 0.16, 0.02, pick(T.leaf), 5, 5); }
    else if (th === 'city') { if (i % 15 === 1) s.box([x, y + 0.35, z], [0.7, 0.7, 0.7], [0.3, 0.22, 0.18], 2); }
    else if (th === 'candy') { if (i % 4 === 1) s.box([x, y + 0.08, z], [0.1, 0.1, 0.42], pick([[0.98, 0.3, 0.45], [0.35, 0.6, 0.98], [0.98, 0.85, 0.2], [1, 1, 1]]), 1.25); }
    else if (th === 'haunted' && i % 37 === 1) s.box([x, y + 1 + R(), z], [0.12, 0.12, 0.12], [0.6, 1, 0.5], 4);
    else if (th === 'beach' && i % 41 === 1) s.blob([x, y + 0.08, z], [0.24, 0.1, 0.24], pick([[0.98, 0.5, 0.35], [0.98, 0.85, 0.75]]), 0, 5, 3);
    else if (i % 31 === 1 && (th === 'jungle' || th === 'beach')) { s.box([x, y + 0.34, z], [0.2, 0.12, 0.2], R() < 0.5 ? [1, 0.82, 0.15] : [1, 0.45, 0.55], 4); s.box([x, y + 0.16, z], [0.05, 0.3, 0.05], T.tuft); }
    else for (let k = 0; k < (th === 'desert' || th === 'canyon' ? 2 : 5); k++) { const a = k * 1.3 + R(), bx = x + Math.cos(a) * 0.14, bz = z + Math.sin(a) * 0.14; s.blade([bx - 0.06, y, bz], [bx + 0.06, y, bz], [bx + Math.cos(a) * 0.18, y + 0.3 + R() * 0.4, bz + Math.sin(a) * 0.18], T.tuft); }
    });
  }
  if (L.mountain && !['city', 'space', 'volcano', 'candy', 'snow'].includes(th)) {          /* long grass all over it */
    const many = LITE() ? 0 : Settings.get('low') ? 3000 : PHONE ? 7000 : 26000;
    for (let i = 0; i < many; i++) { const x = (R() - 0.5) * (HALF * 2 - 4), z = (R() - 0.5) * (HALF * 2 - 4); if (muddy(L, x, z) || Math.hypot(x, z) < 6) continue; const y = Arena.height(L, x, z), col = pick([[0.24, 0.46, 0.09], [0.34, 0.54, 0.1], [0.18, 0.38, 0.08], [0.48, 0.56, 0.15]]);
      bit(x, z, y, s => {
      for (let n = 0; n < 5; n++) { const a = n * 1.3 + R() * 6, bx = x + Math.cos(a) * 0.22, bz = z + Math.sin(a) * 0.22; s.blade([bx - 0.07, y - 0.03, bz], [bx + 0.07, y - 0.03, bz], [bx + Math.cos(a) * 0.2, y + 0.35 + R() * 0.4, bz + Math.sin(a) * 0.2], col); }
      if (i % 23 === 0) { const col = pick([[1, 1, 0.94], [1, 0.82, 0.1], [0.96, 0.4, 0.5], [0.6, 0.55, 1]]); for (const [fx2, fz, h] of [[0, 0, 0.55], [0.42, 0.2, 0.4], [-0.25, 0.38, 0.33]]) { s.box([x + fx2, y + h / 2, z + fz], [0.045, h, 0.045], T.tuft); for (const [px, pz] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) s.box([x + fx2 + px, y + h, z + fz + pz], [0.11, 0.05, 0.11], col, 4); s.box([x + fx2, y + h + 0.03, z + fz], [0.08, 0.06, 0.08], [1, 0.75, 0.05], 4); } }
      }); }
  }
  L.bits = bits;
  const land = [];
  for (let i = 0; i < SQUARES; i++) for (let j = 0; j < SQUARES; j++) land.push(landSquare(L, i, j));
  dirty.clear();
  return { ground: tiles(s), crowns, land, walls, boxes: L.boxes.length, tracks: new Map() };
}

/* leaves, snow, embers, fireflies... drifting round the camera */
const MOTES = { jungle: [[0.55, 0.85, 0.2], -0.5, 0.11], desert: [[0.98, 0.8, 0.5], -0.15, 0.06], snow: [[1, 1, 1], -1.3, 0.07], space: [[0.6, 0.9, 1], 0.15, 0.05], volcano: [[1, 0.5, 0.1], 1.4, 0.08], candy: [[1, 0.6, 0.85], -0.7, 0.1], beach: [[1, 1, 1], 0.1, 0.045], haunted: [[0.7, 1, 0.4], 0.12, 0.07], canyon: [[0.98, 0.65, 0.35], -0.2, 0.06], city: [[0.3, 0.95, 1], 0.5, 0.06] };
const motes = {};
/* the season's decorations, built once for each map */
function seasonMeshes() {
  const still = new Shape(), a = new Shape(), b = new Shape(); Season.decorate(still, a, b, (x, z) => { G.L.keep.push([x, z]); return Arena.height(G.L, x, z); }, HUI && HUI.H && HUI.H.home);          /* nothing is dug out from under a decoration */
  return [tiles(still), tiles(a), tiles(b)];
}
/* snow, petals, fireflies or falling leaves, all round the camera */
let drifting = null;
function drawSeason(eye) {
  const q = Season.air, R = 30; drifting = drifting || q.col.map(c => part(s => Season.mote(s, c)));
  const wrap = (v, c) => c + ((((v - c + R / 2) % R) + R) % R) - R / 2;
  for (let i = 0; i < (Settings.get('low') ? 0 : PHONE ? q.n >> 1 : q.n); i++) {
    const x = wrap(i * 5.19 + Math.sin(clock * 0.9 + i) * 1.1, eye[0]), z = wrap(i * 13.43 + Math.cos(clock * 0.8 + i * 3) * 1.1, eye[2]), y = wrap(i * 2.33 + clock * q.fall * (0.8 + (i % 5) * 0.1), eye[1]);
    if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 2) continue;
    const k = q.size * (0.7 + (i % 4) * 0.2);
    draw(drifting[i % 2], chain(trans(x, y, z), ry(clock * 2 + i), rz(q.spin ? clock * 2.3 + i : Math.sin(clock * 6 + i) * 0.15), scale(k, k, k)));
  }
}
/* rain: thin streaks falling fast */
let drops = null;
function drawRain(eye) {
  if (T.time !== 'rain' || Season.id === 'winter' || Season.air.shape === 'drop') return; const R = 24; drops = drops || part(s => s.box([0, 0, 0], [0.025, 0.7, 0.025], [0.65, 0.78, 0.95], 6));
  const wrap = (v, c) => c + ((((v - c + R / 2) % R) + R) % R) - R / 2;
  for (let i = 0; i < (Settings.get('low') || ease < 0.8 ? 60 : PHONE ? 150 : 320); i++) { const x = wrap(i * 3.97, eye[0]), z = wrap(i * 9.61, eye[2]), y = wrap(i * 1.71 - clock * 22 * (0.85 + (i % 4) * 0.1), eye[1]); if (Math.hypot(x - eye[0], z - eye[2]) > 1.2) draw(drops, trans(x, y, z)); }
}
function drawMotes(eye) {
  const th = G.L.theme, [col, fall, size] = MOTES[th], m = motes[th] || (motes[th] = part(s => s.box([0, 0, 0], [1, 0.35, 0.8], col, 4))), R = 26;
  const wrap = (v, c) => c + ((((v - c + R / 2) % R) + R) % R) - R / 2;
  for (let i = 0; i < 90; i++) {
    const x = wrap(i * 7.31 + Math.sin(clock * 0.7 + i) * 1.6, eye[0]), z = wrap(i * 11.77 + Math.cos(clock * 0.6 + i * 2) * 1.6, eye[2]), y = wrap(i * 3.77 + clock * fall + Math.sin(clock + i) * 0.4, eye[1]);
    if (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) < 2.2) continue;
    const k = size * (0.6 + 0.6 * Math.abs(Math.sin(clock * 2 + i)));
    draw(m, chain(trans(x, y, z), ry(clock + i), rz(clock * 1.7 + i), scale(k, k, k)));
  }
}

/* ---------- a run ---------- */
const speedEl = document.getElementById('speed'), gripEl = document.getElementById('grip'), gripFill = gripEl.firstElementChild;
const glide = [0, 0, 0];
let fpBack = 0, lastN = [0, 0];
let lastBeat = 0, rolling = false;
let low = 0, fovNow = 1.02, lastEye = [0, 0, 0], lastBody = [];
let G, seed = 1 + (Math.random() * 1e6 | 0), yaw = 0, pitch = -0.22, view = 3, camDist = 6, camY = 0, clock = 0, acc = 0, last = 0, prev = null;
const fx = [];
const banner = document.getElementById('banner');
const PHONE = matchMedia('(pointer: coarse)').matches;
/* old-phone mode: the plainest picture at a steady thirty a second, which feels far better than a jerky forty and keeps the phone cool */
const LITE = () => !!(window.Settings && Settings.get('lite'));
const portrait = () => PHONE && innerHeight > innerWidth;
/* ?free=1 is the old empty playground */
const HUI = window.HeistUI && !new URLSearchParams(location.search).has('free') ? window.HeistUI : null;
if (HUI) HUI.init();
/* each time you join: a different kind of world from last time, laid out afresh */
function freshWorld() { const asked = new URLSearchParams(location.search).get('map'); return Arena.MAPS.includes(asked) ? asked : 'jungle'; }          /* the green mountain */
const nextWorld = () => 'jungle';
const H_roaring = () => !!(HUI && HUI.H && HUI.H.gorilla.state === 'roar');
function newMap(s, theme) { emote = null; seed = s; theme = theme || (G ? nextWorld() : freshWorld()); G = HUI ? HUI.match(seed, theme) : Arena.createGame(seed, theme); T = Season.sky(Season.dress(shade(lookOf(theme), s), G.L.theme), HUI && HUI.inMenu ? 0 : s); Season.visit(); if (window.Rewards && HUI && !HUI.inMenu) Rewards.count('seasons', Season.seen().length, 'max'); try { localStorage.setItem('arena_world', theme); } catch (e) { /* storage blocked */ }
  BITS.grass = BITS.of[theme] || (BITS.of[theme] = part(s2 => s2.box([0, 0, 0], [0.12, 0.05, 0.2], T.bit, 4)));
  banner.textContent = mapName(theme); banner.style.animation = 'none'; void banner.offsetWidth; banner.style.animation = ''; dugSeen = 0; dugAt = -9; if (world) { world.tracks.forEach(t => t.forEach(drop)); world.walls.forEach(q => q.mesh.forEach(drop)); world.land.forEach(t => t.forEach(drop)); world.ground.forEach(drop); world.crowns.forEach(drop); world.deco.forEach(t => t.forEach(drop)); } world = buildWorld(G.L); world.deco = seasonMeshes(); world.stamp = ++built; yaw = 0; pitch = -0.22; camY = G.p.pos[1]; prev = null; fx.length = 0; trail.length = 0; mine.q = null; glide.fill(0); }
newMap(seed);
let AC = null, bus = null;
const sfxOut = () => { if (!bus) { bus = AC.createGain(); bus.gain.value = Settings.get('sfx'); bus.connect(AC.destination); } return bus; };
window.sfxVolume = () => { if (bus) bus.gain.value = Settings.get('sfx'); };
function beep(f, to, dur, type, vol) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(sfxOut()); o.start(t); o.stop(t + dur); }
const wake = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume(); if (window.Music) Music.use(AC); } catch (e) { /* no sound */ } };
function puff(n, kind, spread, up, life) {
  const v = G.p.vel;
  if (Settings.get('low') || ease < 0.8) n = Math.ceil(n / 3);
  for (let i = 0; i < n && fx.length < 220; i++) { const a = Math.random() * 6.283, s = (spread || 3) * Math.random(); fx.push({ kind: kind || 'dust', p: [G.p.pos[0] + Math.cos(a) * 0.35, G.p.pos[1] + 0.12, G.p.pos[2] + Math.sin(a) * 0.35], v: [Math.cos(a) * s + v[0] * 0.25, (up || 1.5) * (0.3 + Math.random()), Math.sin(a) * s + v[2] * 0.25], t: 0, life: (life || 0.45) * (0.6 + Math.random() * 0.8), spin: a }); }
}
/* the rushing sound of sliding: one hiss that gets louder and higher with speed */
let hiss = null;
function hissSet(level, pitchHz) {
  if (!AC) return;
  if (!hiss) { const buf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(sfxOut()); src.start(); hiss = { f, g }; }
  hiss.g.gain.setTargetAtTime(level, AC.currentTime, 0.04); hiss.f.frequency.setTargetAtTime(pitchHz, AC.currentTime, 0.05);
}
/* dirt, grass, sparks and the skid mark, while you slide */
let spray = 0, mark = 0;
function slideFx(dt) {
  const p = G.p, s = Math.hypot(p.vel[0], p.vel[2]), on = p.sliding && p.grounded && s > 6;
  hissSet(on ? clamp((s - 5) * 0.011, 0, 0.26) : !p.grounded && s > 16 ? 0.05 : 0, 500 + s * 70);
  rush = lerp(rush, clamp((s - 15) / 14, 0, 1), 1 - Math.exp(-8 * dt));
  if (!on) return;
  const stony = Arena.floorAt(G.L, p.pos[0], p.pos[2], p.pos[1] + 0.1).flat;
  const here = p.pos; p.pos = [here[0] - p.vel[0] / s * 0.9, here[1], here[2] - p.vel[2] / s * 0.9];          /* thrown up behind him, so the slide itself stays in view */
  for (spray += dt * (12 + s * 1.3); spray >= 1; spray--) { puff(1, 'dust', 2, 1, 0.42); puff(1, stony ? 'stone' : 'grass', 5, 4.5, 0.55); if (s > 21) puff(1, 'spark', 4, 2.5, 0.25); }
  p.pos = here;
  for (mark -= s * dt; mark <= 0; mark += 0.45) { const side = [-p.vel[2] / s, p.vel[0] / s], bx = p.pos[0] + p.vel[0] / s * mark, bz = p.pos[2] + p.vel[2] / s * mark, by = Arena.floorAt(G.L, bx, bz, p.pos[1] + 0.3).y; for (const o of [-0.28, 0.28]) trail.push({ x: bx + side[0] * o, y: by, z: bz + side[1] * o, a: Math.atan2(p.vel[0], p.vel[2]), t: 0 }); while (trail.length > 160) trail.shift(); }
}
function react(e) {
  if (e.k === 'jump') { beep(260, 720, 0.14, 'square', 0.06); puff(5); }
  if (e.k === 'kick') { beep(340, 960, 0.14, 'square', 0.06); puff(8); }
  if (e.k === 'land') { beep(150, 50, 0.12, 'sine', 0.2); puff(Math.min(20, e.v), 'dust', 6, 0.8); puff(Math.min(10, e.v / 2), 'grass', 5, 4); shake = Math.max(shake, clamp((e.v - 12) / 30, 0, 0.8)); shown.stretch = 1 - clamp(e.v / 60, 0.1, 0.4); shown.sv = 0; }
  if (e.k === 'slide') { beep(520, 160, 0.25, 'sawtooth', 0.04); puff(14, 'dust', 5); puff(8, 'grass', 6, 4); }
  if (e.k === 'roll') { beep(420, 110, 0.22, 'sawtooth', 0.05); puff(12, 'dust', 5, 1); puff(5, 'grass', 4, 3); }
  if (e.k === 'slideEnd') { held.slide = false; document.getElementById('slide').classList.remove('on'); puff(5); }
  if (e.k === 'lava') { beep(120, 700, 0.35, 'sawtooth', 0.12); puff(16, 'spark', 6, 7, 0.6); puff(10, 'dust', 4, 3); shake = Math.max(shake, 0.6); }
  if (e.k === 'pad') { beep(200, 1100, 0.3, 'triangle', 0.14); puff(14, 'spark', 4, 9, 0.6); shake = Math.max(shake, 0.3); }
  if (e.k === 'zip') { beep(300, 900, 0.5, 'sawtooth', 0.07); }
  if (e.k === 'vine') { beep(260, 640, 0.25, 'triangle', 0.1); puff(10, 'grass', 4, 4); }
  if (e.k === 'boost') { beep(200, 900, 0.22, 'square', 0.05); shake = Math.max(shake, 0.25); }
  if (e.k === 'air') { puff(10, 'grass', 4, 3); puff(6, 'white', 2, 1, 0.3); }
  if (e.k === 'grab') { beep(120, 60, 0.1, 'sine', 0.22); puff(6, 'stone', 2, 1, 0.5); }
  if (e.k === 'pull') { beep(e.tired ? 130 : 160, e.tired ? 80 : 105, e.tired ? 0.22 : 0.11, 'sawtooth', 0.035); puff(3, 'stone', 1.5, 0.5, 0.7); shake = Math.max(shake, e.tired ? 0.14 : 0.07); }
  if (e.k === 'tired') beep(420, 300, 0.25, 'square', 0.05);
  if (e.k === 'slip') { beep(500, 90, 0.5, 'sawtooth', 0.07); puff(12, 'stone', 3, 1, 0.8); }
  if (e.k === 'over' || e.k === 'air') beep(400, 800, 0.16, 'triangle', 0.08);
}

/* ---------- controls ---------- */
const keys = {}, stick = { id: null, x: 0, y: 0, bx: 0, by: 0 }, held = { jump: false, slide: false }, looks = new Map(), stickEl = document.getElementById('stick'), knob = document.getElementById('knob');
let tapped = {}, drag = null, looked = 9, touchPlay = false;
const turn = (dx, dy) => { looked = 0; const k = Settings.get('sens'); dx *= k; dy *= k; yaw -= dx; pitch = clamp(pitch - dy, -1.25, 1.1); };
/* Shift sprints, Ctrl or C slides. F is full screen, where Ctrl+W can be kept from closing the tab */
function fullscreen() { if (document.fullscreenElement) { document.exitFullscreen(); return; } document.documentElement.requestFullscreen().then(() => { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['KeyW', 'ControlLeft', 'ControlRight']).catch(() => {}); }).catch(() => {}); }
/* the settings page waiting for a new key takes it first */
const rebinding = e => { if (!window.Menu || !Menu.waiting) return false; e.preventDefault(); Menu.key(e.code); return true; };
addEventListener('keydown', e => { if (rebinding(e)) return; const code = Settings.canon(e.code); if (HUI && HUI.key(e, code)) return; if (/Space|Arrow|Control/.test(e.code) || e.ctrlKey) e.preventDefault(); wake(); if (e.repeat) return; keys[code] = true; tapped[code] = true; if (e.code === 'KeyV') view = view === 3 ? 1 : 3; if (e.code === 'KeyF' && !window.GAME) fullscreen(); if (code === 'KeyE' && !window.GAME) doEmote(); });
addEventListener('contextmenu', e => e.preventDefault());
/* the first touch or click anywhere lets the music start; M turns it off and on */
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(ev, wake, { capture: true });
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && window.Music && !/INPUT|TEXTAREA/.test(e.target.tagName)) Music.toggle(); });
addEventListener('keyup', e => { keys[Settings.canon(e.code)] = false; keys[e.code] = false; });
/* Ctrl+W closes a browser tab and no page can stop that, so at least ask first */
addEventListener('beforeunload', e => { if (keys.ControlLeft || keys.ControlRight) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; held.jump = held.slide = false; stick.id = null; stick.x = stick.y = 0; stickEl.style.display = 'none'; looks.clear(); for (const el of document.querySelectorAll('.btn')) el.classList.remove('on'); });
canvas.addEventListener('pointerdown', e => {
  wake(); e.preventDefault();
  if (HUI && HUI.inMenu) return;          /* a click on the menu's scenery does nothing */
  if (e.pointerType === 'touch') { touchPlay = true; document.body.classList.add('touch'); /* two fingers put down together are a pinch, wherever they land */
    if (stick.id !== null && !stick.x && !stick.y && performance.now() - stick.at < 250) { looks.set(stick.id, [stick.bx, stick.by]); stick.id = null; stickEl.style.display = 'none'; looks.set(e.pointerId, [e.clientX, e.clientY]); return; }
    if (e.clientX < innerWidth * 0.45 && stick.id === null && !looks.size) { stick.at = performance.now(); stick.id = e.pointerId; stick.bx = e.clientX; stick.by = e.clientY; stickEl.style.display = 'block'; stickEl.style.left = stick.bx + 'px'; stickEl.style.top = stick.by + 'px'; knob.style.transform = ''; } else looks.set(e.pointerId, [e.clientX, e.clientY]); return; }
  if (e.button === 2) { if (!window.GAME) tapped.roll = true; return; }
  if (e.button === 0 && document.pointerLockElement === canvas) tapped.toss = true;
  drag = [e.clientX, e.clientY]; if ((window.GAME ? GAME.playing && !GAME.paused : !HUI || HUI.aiming) && canvas.requestPointerLock) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (err) { /* drag to look instead */ } }
});
addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    let dx = e.clientX - stick.bx, dy = e.clientY - stick.by; const d = Math.hypot(dx, dy);
    if (d > 60) { stick.bx += dx * (1 - 60 / d); stick.by += dy * (1 - 60 / d); dx *= 60 / d; dy *= 60 / d; stickEl.style.left = stick.bx + 'px'; stickEl.style.top = stick.by + 'px'; }      /* the stick follows a wandering thumb */
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const l = Math.hypot(dx, dy), k = l < 7 ? 0 : clamp((l - 7) / 37, 0, 1) / l; stick.x = dx * k; stick.y = -dy * k; return;
  }
  const l = looks.get(e.pointerId);
  if (l && looks.size === 2) {
    const other = [...looks].find(q => q[0] !== e.pointerId)[1], was = Math.hypot(l[0] - other[0], l[1] - other[1]), now = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
    if (was > 20 && now > 20) zoomBy(was / now); looks.set(e.pointerId, [e.clientX, e.clientY]); return;
  }
  if (l) { turn((e.clientX - l[0]) * 0.0075, (e.clientY - l[1]) * 0.0055); looks.set(e.pointerId, [e.clientX, e.clientY]); return; }
  if (document.pointerLockElement === canvas) turn(e.movementX * 0.0024, e.movementY * 0.0024); else if (drag && e.pointerType !== 'touch') { turn((e.clientX - drag[0]) * 0.006, (e.clientY - drag[1]) * 0.006); drag = [e.clientX, e.clientY]; }
});
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stickEl.style.display = 'none'; } looks.delete(e.pointerId); drag = null; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
document.getElementById('roll').addEventListener('pointerdown', e => { e.preventDefault(); wake(); tapped.roll = true; });
const jumpEl = document.getElementById('jump'), slideEl = document.getElementById('slide');
jumpEl.addEventListener('pointerdown', e => { e.preventDefault(); wake(); held.jump = true; tapped.jump = true; jumpEl.classList.add('on'); try { jumpEl.setPointerCapture(e.pointerId); } catch (err) { /* the finger already lifted */ } });
for (const ev of ['pointerup', 'pointercancel']) jumpEl.addEventListener(ev, () => { held.jump = false; jumpEl.classList.remove('on'); });
slideEl.addEventListener('pointerdown', e => { e.preventDefault(); wake(); held.slide = !held.slide; slideEl.classList.toggle('on', held.slide); });      /* tap on, tap off: your thumb is then free to jump */
document.getElementById('map').addEventListener('pointerdown', () => newMap(1 + (Math.random() * 1e6 | 0)));
/* zoom: wheel or pinch. All the way in becomes first person */
let zoom = 5.4;
function zoomBy(k) {
  if (view === 1) { if (k > 1) { view = 3; zoom = camDist = 2.6; } return; }
  if (k < 1 && zoom <= 2.61) view = 1; else zoom = clamp(zoom * k, 2.6, 13);
}
/* the wheel zooms the camera while you play. On a menu or a list it scrolls, wherever the pointer is */
addEventListener('wheel', e => {
  for (let el = e.target; el && el !== document.body && el !== canvas; el = el.parentElement) if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;          /* the list under the pointer scrolls itself */
  e.preventDefault();
  if (HUI && HUI.inMenu) { document.getElementById('menu').scrollTop += e.deltaY * (e.deltaMode === 1 ? 30 : 1); return; }
  zoomBy(Math.exp(clamp(e.deltaY, -240, 240) * 0.0017));
}, { passive: false });
const down = k => !!(keys[k] || tapped[k]);
const input = () => ({
  hands: true,          /* a person at the keys, not a computer player */
  mx: clamp((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, -1, 1), mz: clamp((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + stick.y, -1, 1), yaw,
  jump: down('Space') || held.jump || !!tapped.jump, sprint: !!(keys.ShiftLeft || keys.ShiftRight) || Math.hypot(stick.x, stick.y) > 0.96, toss: down('KeyE') || !!tapped.toss, roll: down('KeyQ') || !!tapped.roll, slide: down('ControlLeft') || down('ControlRight') || down('KeyC') || held.slide || !!tapped.slide
});

/* ---------- drawing ---------- */
const emptyVao = gl.createVertexArray();
let target = null;
function resize() {
  const h = Math.max(2, Math.min(Math.round((LITE() ? 220 : Settings.get('sharp') ? (PHONE ? 560 : 800) : Settings.get('low') ? (PHONE ? 270 : 240) : PHONE ? (HUI && HUI.inMenu ? 280 : 380) : 480) * ease), Math.round(innerHeight))), w = Math.max(2, Math.round(innerWidth * h / Math.max(1, innerHeight)));      /* few, big pixels */
  if (target && target.w === w && target.h === h) return;
  if (target) { gl.deleteFramebuffer(target.fb); gl.deleteTexture(target.color); gl.deleteTexture(target.depth); }
  canvas.width = w; canvas.height = h;
  const tex = (internal, format, type) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return t; };
  const fb = gl.createFramebuffer(), color = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), depth = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  target = { fb, color, depth, w, h };
}
const identity = ident();
window.drawMesh = (m, model) => draw(m, model);
function paint(fur, tan, pant) { gl.uniform3fv(worldProg.u('uFur'), fur || FUR); gl.uniform3fv(worldProg.u('uTan'), tan || TAN); gl.uniform3fv(worldProg.u('uPant'), pant || PANT); }
/* what the camera cannot see is not drawn: each placed shape is checked against the five sides of the view */
const sides = new Float32Array(20);
function lookingAt(v) {
  [[3, 0, 1], [3, 0, -1], [3, 1, 1], [3, 1, -1], [3, 2, 1]].forEach(([a, b, sign], n) => {
    const x = v[a] + sign * v[b], y = v[a + 4] + sign * v[b + 4], z = v[a + 8] + sign * v[b + 8], w = v[a + 12] + sign * v[b + 12], l = Math.hypot(x, y, z) || 1;
    sides[n * 4] = x / l; sides[n * 4 + 1] = y / l; sides[n * 4 + 2] = z / l; sides[n * 4 + 3] = w / l;
  });
}
function unseen(m, t) {
  const reach = m.r * Math.sqrt(Math.max(t[0] * t[0] + t[1] * t[1] + t[2] * t[2], t[4] * t[4] + t[5] * t[5] + t[6] * t[6], t[8] * t[8] + t[9] * t[9] + t[10] * t[10])) * 1.3 + 1.5;          /* generous: a skewed or swaying shape reaches a little further */
  for (let n = 0; n < 20; n += 4) if (sides[n] * t[12] + sides[n + 1] * t[13] + sides[n + 2] * t[14] + sides[n + 3] < -reach) return true;
  return false;
}
function drawTiles(list) {
  next: for (const m of list) {
    for (let n = 0; n < 20; n += 4) if (sides[n] * m.mid[0] + sides[n + 1] * m.mid[1] + sides[n + 2] * m.mid[2] + sides[n + 3] < -m.span) continue next;
    draw(m);
  }
}
function draw(m, model) { if (model && m.r !== undefined && unseen(m, model)) return; gl.uniformMatrix4fv(worldProg.u('uModel'), false, model || identity); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); }
/* is this spot inside something you could see the inside of? */
function inSolid(x, y, z, m) {
  const L = G.L;
  return Math.abs(x) > HALF - m || Math.abs(z) > HALF - m || y < Arena.height(L, x, z) + m
    || (L.spire && y < L.spire.top - 0.4 && Math.hypot(x, z) < L.spire.rad(y, Math.atan2(z, x)) + m)
    || L.boxes.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && y > b.y0 && y < b.y1 + m)
    || L.cyls.some(c => y > c.y0 && y < c.y1 + m && Math.hypot(x - c.x, z - c.z) < c.r + m);
}
/* how far the camera can sit before something is in the way */
function clearDist(from, dir, far) {
  for (let t = 0.1; t <= far; t += 0.12) if (inSolid(from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t, 0.38)) return Math.max(0, t - 0.15);
  return far;
}
/* where the camera looks from. With a hill or a ledge right behind him it swings up over it instead of going inside */
let tilt = 0;
const lookAlong = t => { const a = clamp(pitch - t, -1.4, 1.1); return [-Math.sin(yaw) * Math.cos(a), Math.sin(a), -Math.cos(yaw) * Math.cos(a)]; };
function chaseCam(dt, p, dir, far) {
  const y = Math.max(camY + 1.75 - low, p.pos[1] + 0.9), n = p.wall && (p.climbing || p.mantle) ? (p.mantle ? p.mantle.n : p.wall.n) : [0, 0];
  const heads = [[p.pos[0], y, p.pos[2]], [p.pos[0], p.pos[1] + 1, p.pos[2]], [p.pos[0] + n[0] * 0.6, y, p.pos[2] + n[1] * 0.6], [p.pos[0], p.pos[1] + 2.4, p.pos[2]], [p.pos[0], p.pos[1] + 3.6, p.pos[2]]];
  const head = heads.find(h => !inSolid(h[0], h[1], h[2], 0.38)) || heads[0], enough = Math.min(far, 3);
  let best = 0, most = -1;
  for (const t of [0, 0.25, 0.5, 0.75, 1, 1.3]) { const room = clearDist(head, times(lookAlong(t), -1), far); if (room > most) { most = room; best = t; } if (room >= enough) { best = t; break; } }
  tilt = lerp(tilt, best, 1 - Math.exp(-(best > tilt ? 7 : 2) * dt));
  const d = lookAlong(tilt); dir[0] = d[0]; dir[1] = d[1]; dir[2] = d[2];
  return { head, want: clearDist(head, times(d, -1), far) };
}
let climbBack = 0;
function render(dt, p) {
  resize();
  const speed = Math.hypot(p.vel[0], p.vel[2]), dir = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  camY = lerp(camY, p.pos[1], 1 - Math.exp(-(p.grounded ? 18 : p.climbing || p.mantle ? 6 : 10) * dt));
  let eye;
  if (view === 3) { low = lerp(low, p.sliding ? 0.55 : 0, 1 - Math.exp(-7 * dt)); climbBack = lerp(climbBack, p.climbing || p.mantle ? 2.8 : 0, 1 - Math.exp(-3 * dt)); const chase = chaseCam(dt, p, dir, zoom + climbBack + clamp((speed - 11) * 0.12, 0, 2.2)); camDist = chase.want < camDist ? chase.want : lerp(camDist, chase.want, 1 - Math.exp(-6 * dt)); eye = add(chase.head, times(dir, -camDist)); }
  else {
    camDist = 0; eye = [p.pos[0], p.pos[1] + (p.sliding ? 1.3 : 1.75), p.pos[2]];
    const n = p.climbing && p.wall ? p.wall.n : [0, 0]; fpBack = lerp(fpBack, p.climbing ? 0.55 : 0, 1 - Math.exp(-10 * dt));
    if (p.climbing) lastN = n; const bx = eye[0] + lastN[0] * fpBack, bz = eye[2] + lastN[1] * fpBack; if (!inSolid(bx, eye[1], bz, 0.15)) { eye[0] = bx; eye[2] = bz; }
  }
  const shot = HUI ? HUI.shot() : window.CAM;          /* (CAM: a fixed view, for pictures) */
  if (shot) { eye = shot.eye; const d = norm(sub(shot.at, eye)); dir[0] = d[0]; dir[1] = d[1]; dir[2] = d[2]; camDist = 9; }
  const asp = target.w / target.h; fovNow = lerp(fovNow, clamp(1.02 + (speed - 11) * 0.02, 1.02, 1.45), 1 - Math.exp(-7 * dt));
  shake *= Math.exp(-9 * dt); roll = lerp(roll, p.sliding ? -clamp(p.turn, -1, 1) * 0.06 : 0, 1 - Math.exp(-6 * dt));
  const jit = view === 1 || camDist < 1 ? 0 : shake * 0.12 + rush * 0.012; eye = [eye[0] + (Math.random() - 0.5) * jit, eye[1] + (Math.random() - 0.5) * jit, eye[2] + (Math.random() - 0.5) * jit];
  const fov = fovNow * (asp < 1 ? 1.3 : 1), flatR = norm(cross(dir, [0, 1, 0])), flatU = cross(flatR, dir), right = add(times(flatR, Math.cos(roll)), times(flatU, Math.sin(roll))), up = cross(right, dir);
  const look = new Float32Array([right[0], up[0], -dir[0], 0, right[1], up[1], -dir[1], 0, right[2], up[2], -dir[2], 0, -(right[0] * eye[0] + right[1] * eye[1] + right[2] * eye[2]), -(up[0] * eye[0] + up[1] * eye[1] + up[2] * eye[2]), dir[0] * eye[0] + dir[1] * eye[1] + dir[2] * eye[2], 1]);
  const VP = mul(persp(fov, asp, 0.12, 900), look);
  lastEye = eye; lookingAt(VP);
  bakeShadows();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, target.w, target.h);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  const th = Math.tan(fov / 2);
  gl.useProgram(skyProg.p); gl.uniform3fv(skyProg.u('uFog'), T.fog); gl.uniform3fv(skyProg.u('uTop'), T.sky); gl.uniform3fv(skyProg.u('uCloud'), T.cloud); gl.uniform1f(skyProg.u('uStars'), T.stars || 0); gl.uniform1f(skyProg.u('uMoon'), T.moon || 0); gl.uniform1f(skyProg.u('uPlanet'), T.planet || 0); gl.uniform3fv(skyProg.u('uF'), dir); gl.uniform3fv(skyProg.u('uR'), times(right, th * asp)); gl.uniform3fv(skyProg.u('uU'), times(up, th)); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(worldProg.p); gl.uniformMatrix4fv(worldProg.u('uVP'), false, VP); paint();
  { const [sunCol, sky, gnd, haze] = lightFor(G.L.theme), n = glows(eye);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shadow.tex); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(worldProg.u('uShadow'), 2); gl.uniform1f(worldProg.u('uShade'), shadow.size > 1 ? 1 : 0); gl.uniform1f(worldProg.u('uTexel'), 1 / shadow.size); gl.uniformMatrix4fv(worldProg.u('uSun'), false, sunView);
    gl.uniform3fv(worldProg.u('uSunDir'), SUN); gl.uniform3fv(worldProg.u('uSunCol'), sunCol); gl.uniform3fv(worldProg.u('uSky'), sky); gl.uniform3fv(worldProg.u('uGnd'), gnd); gl.uniform3fv(worldProg.u('uHaze'), haze);
    gl.uniform1i(worldProg.u('uLights'), n); if (n) { gl.uniform4fv(worldProg.u('uL[0]'), glowAt); gl.uniform3fv(worldProg.u('uLc[0]'), glowCol); } } gl.uniform3fv(worldProg.u('uEye'), eye); gl.uniform3fv(worldProg.u('uFog'), T.fog); gl.uniform1f(worldProg.u('uDen'), T.den * 0.13); if (HUI && HUI.dark) gl.uniform3fv(worldProg.u('uFog'), [0.01, 0.01, 0.03]); gl.uniform1f(worldProg.u('uTime'), clock); gl.uniform1f(worldProg.u('uAlpha'), 1);
  mendLand(); world.land.forEach(drawTiles); mendPrints(); world.tracks.forEach(drawTiles); mendWalls(); world.walls.forEach(q => drawTiles(q.mesh));
  drawTiles(world.ground); if (window.SCENERY) drawTiles(window.SCENERY);
  if (!LITE()) { drawMotes(eye); drawSeason(eye); drawRain(eye); drawTiles(world.deco[0]); drawTiles(world.deco[1 + (Math.floor(clock * 2.5) & 1)]); }
  emoteFloor();
  /* leaves around him or around the camera go see-through, so you never stare at the inside of a tree */
  const within = (q, d) => q[1] > d.y - (d.depth || 2.2) - 0.3 && q[1] < d.y + 0.4 && Math.hypot(q[0] - d.x, q[2] - d.z) < d.r + 0.6, clear = G.L.discs.map(d => within(eye, d) || (p.pos[1] < d.y - 0.3 && within([p.pos[0], p.pos[1] + 1.2, p.pos[2]], d)));
  world.crowns.forEach((m, i) => { if (!clear[i] && !G.L.cyls[i].gone) draw(m); });          /* a felled tree is not there any more */
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.2);
  world.crowns.forEach((m, i) => { if (clear[i] && !G.L.cyls[i].gone) draw(m); });
  gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(worldProg.u('uAlpha'), 1);
  /* a soft shadow where you will land */
  if (window.GAME) paint();
  const floor = Arena.floorAt(G.L, p.pos[0], p.pos[2], p.pos[1] + 0.1), off = p.pos[1] - floor.y, s = clamp(0.8 - off * 0.03, 0.3, 0.8), sl = floor.flat ? [0, 0] : [(Arena.height(G.L, p.pos[0] + 0.5, p.pos[2]) - Arena.height(G.L, p.pos[0] - 0.5, p.pos[2])), (Arena.height(G.L, p.pos[0], p.pos[2] + 0.5) - Arena.height(G.L, p.pos[0], p.pos[2] - 0.5))];
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.4);
  draw(shadowDisc, chain(trans(p.pos[0], floor.y + 0.07, p.pos[2]), new Float32Array([1, sl[0], 0, 0, 0, 1, 0, 0, 0, sl[1], 1, 0, 0, 0, 0, 1]), scale(s, 1, s)));
  for (const q of trail) { gl.uniform1f(worldProg.u('uAlpha'), 0.45 * clamp((2.2 - q.t) / 1.2, 0, 1)); draw(skid, chain(trans(q.x, q.y + 0.05, q.z), ry(q.a), scale(0.3, 1, 0.62))); }
  gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(worldProg.u('uAlpha'), 1);
  shown = mine; eyes = view; if (HUI) p = HUI.dress(p); const body = monkeyParts(p, clock, dt); lastBody = body;
  if ((view === 3 ? camDist > 0.9 : p.roll <= 0) && !(HUI && HUI.hidden()) && !(window.GAME && GAME.scene)) { if (HUI) HUI.paintMe(); else if (window.GAME) GAME.paintMe(); for (const [m, model] of body) draw(m, model); if (HUI) HUI.wearMe(body); else if (window.GAME) GAME.wearMe(body); }      /* squeezed right up to him: look past, not through */
  if (HUI) HUI.draw(dt, eye, VP, body); else if (window.GAME) GAME.draw(dt, eye, VP);
  for (const soft of [false, true]) {
  if (soft) { gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(worldProg.u('uAlpha'), 0.6); }
  for (const q of fx) { if ((q.kind === 'dust') !== soft) continue; const k = Math.max(0.05, 1 - q.t / q.life), g = soft ? (1.9 - k) * Math.min(1, k * 2.5) : k; draw(BITS[q.kind], chain(trans(q.p[0], q.p[1], q.p[2]), ry(q.kind === 'spark' || q.kind === 'white' ? Math.atan2(q.v[0], q.v[2]) : q.spin + q.t * 11), rx(q.kind === 'grass' ? q.t * 13 : 0), scale(g, g, g))); }
  }
  gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(worldProg.u('uAlpha'), 1);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.useProgram(inkProg.p); gl.bindVertexArray(emptyVao);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, target.depth); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, target.color);
  gl.uniform1i(inkProg.u('uTex'), 0); gl.uniform1i(inkProg.u('uDepth'), 1); gl.uniform2f(inkProg.u('uPx'), 1 / target.w, 1 / target.h); gl.uniform1f(inkProg.u('uInk'), 1); gl.uniform1f(inkProg.u('uSpeed'), rush);
  { const at = [eye[0] + SUN[0] * 500, eye[1] + SUN[1] * 500, eye[2] + SUN[2] * 500], cx = VP[0] * at[0] + VP[4] * at[1] + VP[8] * at[2] + VP[12], cy = VP[1] * at[0] + VP[5] * at[1] + VP[9] * at[2] + VP[13], cw = VP[3] * at[0] + VP[7] * at[1] + VP[11] * at[2] + VP[15];
    gl.uniform3f(inkProg.u('uSun2'), cw > 0 ? cx / cw * 0.5 + 0.5 : 0, cw > 0 ? cy / cw * 0.5 + 0.5 : 0, cw > 0 ? 1 : 0); } gl.uniform1f(inkProg.u('uTime'), clock);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
}
/* a controller: left stick moves, right stick looks, A jump, B roll, X grab or throw, Y peel, the triggers and bumpers attack and use tools */
const PAD = { 0: 'Space', 1: 'KeyQ', 6: 'KeyC', 10: 'ShiftLeft' };          /* (push, item and showing off are the game's own: game.js) */
const padWas = {}; let padMoved = false;
function pad(dt) {
  const p = navigator.getGamepads && [...navigator.getGamepads()].find(g => g && g.connected); if (!p) return;
  const dead = v => (Math.abs(v) < 0.18 ? 0 : v), lx = dead(p.axes[0] || 0), ly = dead(p.axes[1] || 0), rx_ = dead(p.axes[2] || 0), ry_ = dead(p.axes[3] || 0);
  if (lx || ly) { stick.x = lx; stick.y = -ly; padMoved = true; } else if (padMoved) { stick.x = stick.y = 0; padMoved = false; }
  if (rx_ || ry_) turn(rx_ * 2.8 * dt, ry_ * 2 * dt);
  for (const [n, code] of Object.entries(PAD)) {
    const is = !!(p.buttons[n] && p.buttons[n].pressed), was = !!padWas[n]; if (is === was) continue; padWas[n] = is; wake();
    if (code === 'Attack') { if (is) tapped.toss = true; continue; }
    if (is) { if (HUI && HUI.key({ code, preventDefault() {}, repeat: false, target: null }, code)) continue; keys[code] = tapped[code] = true; if (code === 'KeyE') doEmote(); } else keys[code] = false;
  }
}
/* one thing going wrong must never stop the picture: note it (small red line, and kept for later) and carry on */
const seenBroken = new Set();
function crashed(where, e) {
  const m = where + ': ' + (e && e.message || e); if (seenBroken.has(m)) return; seenBroken.add(m); console.error(e);
  const at = String(e && e.stack || '').split('\n').slice(0, 3).join(' ').replace(/https?:\/\/[^ )]*\//g, '');
  try { localStorage.setItem('bh_err', m + ' | ' + at); } catch (x) { /* storage blocked */ }
  let box = document.getElementById('err'); if (!box) { box = document.createElement('div'); box.id = 'err'; box.style.cssText = 'position:fixed;left:6px;bottom:2px;z-index:99;max-width:70vw;font:10px monospace;color:#ff8a7a;background:#000b;padding:2px 5px;pointer-events:none'; document.body.appendChild(box); }
  box.textContent = m + ' | ' + at;
}
const safe = (where, fn) => { try { fn(); } catch (e) { crashed(where, e); } };
/* if the graphics card drops us, start again rather than sit on a dead picture */
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { localStorage.setItem('bh_err', 'graphics lost'); if (Date.now() - (+sessionStorage.getItem('bh_lost') || 0) < 60000) return; sessionStorage.setItem('bh_lost', Date.now()); } catch (x) { /* storage blocked */ } setTimeout(() => location.reload(), 800); });
function tick(dt, quiet) {
  pad(dt); if (HUI) dt *= HUI.slow(dt);
  { const boot = document.getElementById('boot'); if (boot) { boot.classList.add('gone'); setTimeout(() => boot.remove(), 500); } }
  clock += dt; acc += dt;
  if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) turn(((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 2.6 * dt, ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * 2 * dt);
  looked += dt;
  if (touchPlay && looked > 0.9 && !G.p.climbing && stick.y > -0.35) {
    const v = G.p.vel, s = Math.hypot(v[0], v[2]);
    if (s > 4) { const behind = Math.atan2(-v[0], -v[2]), gap = Math.atan2(Math.sin(behind - yaw), Math.cos(behind - yaw)); if (Math.abs(gap) < 2.4) yaw += gap * (1 - Math.exp(-(G.p.sliding ? 2.6 : 1.3) * dt)); pitch = lerp(pitch, G.p.sliding ? -0.34 : -0.24, 1 - Math.exp(-1.2 * dt)); }
  }
  acc = Math.min(acc, 0.25); while (acc >= M.tick) { acc -= M.tick; try { prev = G.p.pos.slice(); if (HUI) { if (!HUI.step(M.tick)) { tapped = {}; continue; } } else { if (window.GAME && GAME.paused && !GAME.online) continue; Arena.step(G, input(), M.tick); if (window.GAME) GAME.step(M.tick); }
    /* a sudden nudge (a step up, a corner) is drawn as a quick glide, never a blink */
    { const d = G.p.pos.map((v, i) => v - prev[i] - G.p.vel[i] * M.tick);
      if (G.p.grounded && Math.abs(G.p.pos[1] - Arena.height(G.L, G.p.pos[0], G.p.pos[2])) < 0.05) d[1] = 0;          /* walking up a hill is not a nudge, however steep */
      if (Math.hypot(d[0], d[2]) > 0.18 || d[1] > 0.18) { for (let i = 0; i < 3; i++) glide[i] = clamp(glide[i] - (i === 1 ? Math.max(0, d[i]) : d[i]), -1.2, 1.2); prev = G.p.pos.slice(); } }
    for (let i = 0; i < 3; i++) glide[i] *= Math.exp(-14 * M.tick); tapped = {}; for (const e of G.events) react(e); G.events.length = 0; } catch (e) { crashed('step', e); G.events.length = 0; tapped = {}; prev = null; } }
  if (quiet) return;          /* catching up: the match moves on, nothing is drawn */
  safe('slide', () => slideFx(dt));
  safe('emote', emoteFx);
  /* the camera comes round to the front to watch, unless you are steering it */
  if (emote && view === 3 && looked > 0.5) { const front = shown.face + Math.PI, gap = Math.atan2(Math.sin(front - yaw), Math.cos(front - yaw)), k = 1 - Math.exp(-3 * dt); yaw += gap * k; pitch = lerp(pitch, -0.12, k); }
  { const q = G.p, fastNow = Math.hypot(q.vel[0], q.vel[2]), beat = Math.floor(q.stride / Math.PI);
    if (q.grounded && !q.sliding && q.roll <= 0 && fastNow > 8 && beat !== lastBeat) { puff(fastNow > 13 ? 6 : 2, 'dust', 2.5, 1.3, 0.4); if (fastNow > 13) puff(3, 'grass', 3, 3, 0.45); beep(95, 55, 0.07, 'sine', fastNow > 13 ? 0.09 : 0.04); }
    lastBeat = beat;
    if (rolling && q.roll <= 0 && q.grounded) { puff(14, 'dust', 4.5, 0.8, 0.45); beep(130, 50, 0.13, 'sine', 0.18); shown.stretch = 0.78; shown.sv = 0; }
    rolling = q.roll > 0; }
  const g = G.p.grip / M.grip; gripEl.style.opacity = g < 0.995 ? 1 : 0; gripFill.style.width = g * 100 + '%'; gripFill.style.background = g < 0.28 ? '#ff4a3a' : '#8ff05a';
  if (G.p.grounded && !G.p.sliding && Math.hypot(G.p.vel[0], G.p.vel[2]) > 13 && Math.random() < dt * 22) puff(1, 'dust', 1.5, 1, 0.4);
  const s = Math.hypot(G.p.vel[0], G.p.vel[2]); const showSpeed = G.p.sliding && s > 12; speedEl.style.opacity = showSpeed ? 1 : 0; if (showSpeed) speedEl.textContent = Math.round(s * 3.6) + ' ' + tr('KM/H');
  for (let i = trail.length - 1; i >= 0; i--) if ((trail[i].t += dt) > 2.2) trail.splice(i, 1);
  for (let i = fx.length - 1; i >= 0; i--) { const q = fx[i]; q.t += dt; if (q.t > q.life) { fx.splice(i, 1); continue; } q.v[1] -= (q.kind === 'dust' ? 2 : 14) * dt; for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt; }
  const a = acc / M.tick, p = prev ? Object.assign({}, G.p, { pos: G.p.pos.map((v, i) => lerp(prev[i], v, a) + glide[i]) }) : G.p;
  if (HUI) safe('screen', () => HUI.frame(dt));
  if (HUI && !HUI.aiming && document.pointerLockElement === canvas) document.exitPointerLock();          /* menus and results need the mouse back */
  safe('draw', () => render(dt, HUI ? HUI.camera(p) : p));
}
function frame(now) { requestAnimationFrame(frame);          /* asked for first: whatever happens below, the next one still comes */
  if (((PHONE && HUI && HUI.inMenu) || LITE()) && now - last < 31) return;          /* the menu runs at half rate and a smaller picture on a phone */
  safe('frame', () => { advance(now); pace(now); }); }
/* a device that cannot keep up in a match draws a smaller picture until it can, and sharpens again when there is room */
let ease = 1, paced = 0, paceAt = 0, spare = 0;
function pace(now) {
  if (!paceAt || (HUI && HUI.inMenu) || document.hidden || now - paceAt > 6000) { paceAt = now; paced = 0; return; }
  paced++; if (now - paceAt < 2000) return;
  const fps = paced * 1000 / (now - paceAt) * (LITE() ? 2 : 1); paceAt = now; paced = 0;          /* (old-phone mode aims at thirty) */
  if (fps < 48) { ease = Math.max(0.55, ease - (fps < 30 ? 0.25 : 0.12)); spare = 0; } else if (fps > 56 && ease < 1) { if (++spare >= 6) { ease = Math.min(1, ease + 0.12); spare = 0; } } else spare = 0;
}
/* Alone, a slow device just plays a little slower. Online everyone goes by the host's clock, so it keeps real time:
   missed time is made up in small steps */
function advance(now, quiet) {
  let gap = (now - last) / 1000; if (!(gap > 0)) gap = last ? 0 : 0.016; last = Math.max(last, now);
  gap = Math.min(gap, HUI && HUI.online ? 1.2 : 0.05); if (!gap) return;
  for (; gap > 0.051; gap -= 0.05) tick(0.05, true);
  tick(gap, quiet);
}
/* a window that is hidden or covered stops drawing. A helper keeps an online match running behind it */
try { const beat = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},50)'], { type: 'text/javascript' }))); beat.onmessage = () => { if ((HUI && HUI.online || window.GAME && GAME.online) && performance.now() - last > 150) advance(performance.now(), true); }; } catch (e) { /* no helper here */ }
help.textContent = 'WASD run · SPACE jump · SHIFT sprint · run into a wall or tree to climb · SPACE on a wall to kick off · CTRL or C slide · Q or right-click roll · V camera · E emotes · SCROLL zoom · F full screen · N next world';
window.ARENA = { doEmote, get emote() { return emote; }, input, glide, inSolid, tips: () => tipPoints(lastBody), get eye() { return lastEye; }, zoomBy, get zoom() { return zoom; }, get view() { return view; }, get G() { return G; }, frame: tick, newMap, look: (y, p) => { yaw = y; pitch = p; }, keys };
if (PHONE) { touchPlay = true; document.body.classList.add('touch'); }
if (HUI) HUI.toMenu();
requestAnimationFrame(frame);
