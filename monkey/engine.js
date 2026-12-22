'use strict';
/* made by build-engine.py: drawing */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
/* ===================== math ===================== */
const M4 = {
  ident: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  trans(x, y, z) { const m = M4.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
  scale(x, y, z) { const m = M4.ident(); m[0] = x; m[5] = y; m[10] = z; return m; },
  rx(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  ry(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  rz(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  chain(...ms) { return ms.reduce(M4.mul); },
  persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  },
  ortho(r, n, f) { const m = M4.ident(); m[0] = 1 / r; m[5] = 1 / r; m[10] = -2 / (f - n); m[14] = -(f + n) / (f - n); return m; },
  invert(m) {
    const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m;
    const s0 = a * f - b * e, s1 = a * g - c * e, s2 = a * h - d * e, s3 = b * g - c * f, s4 = b * h - d * f, s5 = c * h - d * g;
    const c5 = k * r - l * q, c4 = j * r - l * p, c3 = j * q - k * p, c2 = i * r - l * n, c1 = i * q - k * n, c0 = i * p - j * n;
    const det = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
    o[0] = (f * c5 - g * c4 + h * c3) * det; o[1] = (-b * c5 + c * c4 - d * c3) * det;
    o[2] = (p * s5 - q * s4 + r * s3) * det; o[3] = (-j * s5 + k * s4 - l * s3) * det;
    o[4] = (-e * c5 + g * c2 - h * c1) * det; o[5] = (a * c5 - c * c2 + d * c1) * det;
    o[6] = (-n * s5 + q * s2 - r * s1) * det; o[7] = (i * s5 - k * s2 + l * s1) * det;
    o[8] = (e * c4 - f * c2 + h * c0) * det; o[9] = (-a * c4 + b * c2 - d * c0) * det;
    o[10] = (n * s4 - p * s2 + r * s0) * det; o[11] = (-i * s4 + j * s2 - l * s0) * det;
    o[12] = (-e * c3 + f * c1 - g * c0) * det; o[13] = (a * c3 - b * c1 + c * c0) * det;
    o[14] = (-n * s3 + p * s1 - q * s0) * det; o[15] = (i * s3 - j * s1 + k * s0) * det;
    return o;
  }
};
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* ===================== meshes (all made in code) ===================== */
const MAT = { plain: 0, stone: 1, grass: 2, wood: 3, iron: 4, glow: 5, leaf: 6, cloth: 7, tuft: 8, rock: 9, rune: 10, plank: 11, roof: 12, sand: 13, snow: 14, cobble: 15, mud: 16, crystal: 17, bone: 18 };
class Mesher {
  constructor() { this.v = []; }
  tri(a, b, c) {
    const u = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], w = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
    const n = cross(u, w);
    const s = n[0] * (a.n[0] + b.n[0] + c.n[0]) + n[1] * (a.n[1] + b.n[1] + c.n[1]) + n[2] * (a.n[2] + b.n[2] + c.n[2]);
    for (const q of s < 0 ? [a, c, b] : [a, b, c]) this.v.push(q.p[0], q.p[1], q.p[2], q.n[0], q.n[1], q.n[2], q.c[0], q.c[1], q.c[2], q.m);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /* box with rounded-looking bevelled edges */
  box(min, max, col, mat, bev, shade) {
    const c = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const h = [(max[0] - min[0]) / 2, (max[1] - min[1]) / 2, (max[2] - min[2]) / 2];
    const b = Math.min(bev, h[0] * 0.45, h[1] * 0.45, h[2] * 0.45);
    /* vertex on face `a` near corner signs s */
    const vert = (a, s) => {
      const p = [0, 0, 0], n = [0, 0, 0];
      for (let i = 0; i < 3; i++) p[i] = c[i] + s[i] * (i === a ? h[i] : h[i] - b);
      n[a] = s[a];
      const k = shade && s[1] < 0 ? 1 - shade : 1;
      return { p, n, c: [col[0] * k, col[1] * k, col[2] * k], m: mat };
    };
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, w = (a + 2) % 3;
      for (const s of [-1, 1]) {
        const q = (su, sw) => { const g = [0, 0, 0]; g[a] = s; g[u] = su; g[w] = sw; return vert(a, g); };
        this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1));
      }
      for (const su of [-1, 1]) for (const sw of [-1, 1]) {
        const g = t => { const x = [0, 0, 0]; x[a] = t; x[u] = su; x[w] = sw; return x; };
        this.quad(vert(u, g(-1)), vert(u, g(1)), vert(w, g(1)), vert(w, g(-1)));
      }
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const s = [x, y, z]; this.tri(vert(0, s), vert(1, s), vert(2, s));
    }
  }
  /* tapered rounded tube along -Z from z=0 to z=-len */
  tube(r0, r1, len, col, mat, seg) {
    seg = seg || 14;
    const rings = [[r0 * 0.55, r0 * 0.6], [r0 * 0.3, r0 * 0.9], [0, r0], [-len, r1], [-len - r1 * 0.3, r1 * 0.9], [-len - r1 * 0.6, r1 * 0.55]];
    const nz = [0.85, 0.45, 0, 0, -0.45, -0.85];
    const at = (i, j) => {
      const a = j / seg * Math.PI * 2, [z, r] = rings[i];
      return { p: [Math.cos(a) * r, Math.sin(a) * r, z], n: norm([Math.cos(a) * (1 - Math.abs(nz[i])), Math.sin(a) * (1 - Math.abs(nz[i])), nz[i]]), c: col, m: mat };
    };
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) this.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    for (const i of [0, rings.length - 1]) {
      const mid = { p: [0, 0, rings[i][0]], n: [0, 0, Math.sign(nz[i])], c: col, m: mat };
      for (let j = 0; j < seg; j++) this.tri(mid, at(i, j), at(i, j + 1));
    }
  }
}

/* ===================== WebGL ===================== */
const canvas = document.getElementById('c');
const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
if (!gl) { document.getElementById('nogl').style.display = 'block'; document.getElementById('menu').style.display = 'none'; throw new Error('WebGL 2 is not available'); }

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  return { p, u: n => n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) };
}

const NOISE = `
uniform sampler2D uNoise;
float hash(vec3 p){ p=fract(p*0.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  vec2 uv=i.xy+vec2(37.0,17.0)*i.z+f.xy; vec2 rg=textureLod(uNoise,(uv+0.5)/256.0,0.0).yx;
  return mix(rg.x,rg.y,f.z); }
float fbm(vec3 p){ return noise(p)*0.55+noise(p*2.13)*0.3+noise(p*4.37)*0.15; }
`;
const SKYFN = `
uniform vec3 uSun, uSunCol, uTop, uHor, uLow;
uniform float uNight, uTime;
vec3 skyBase(vec3 d){
  vec3 c = mix(uHor, uTop, pow(clamp(d.y,0.0,1.0),0.55));
  c = mix(c, uLow, smoothstep(0.02,-0.35,d.y));
  float s = max(dot(d,uSun),0.0);
  c += uSunCol*(pow(s,8.0)*0.22+pow(s,80.0)*0.45);
  return c;
}`;

const worldProg = program(`
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec3 aCol; layout(location=3) in float aMat;
uniform mat4 uVP, uModel, uShadow; uniform float uTime;
out vec3 vW, vN, vC, vL; out float vM; out vec4 vS;
void main(){
  vec4 w = uModel*vec4(aPos,1.0); vec3 n = mat3(uModel)*aNrm; float m = aMat;
  if(m>7.5 && m<8.9){ float k=(m-8.0); w.x+=sin(uTime*1.8+w.x*0.7+w.z*0.5)*0.11*k; w.z+=cos(uTime*1.3+w.z*0.8)*0.08*k; m=8.0; }
  vW=w.xyz; vN=n; vC=aCol; vM=m; vL=aPos; vS=uShadow*vec4(w.xyz+n*0.06,1.0);
  gl_Position=uVP*w;
}`, `
in vec3 vW, vN, vC, vL; in float vM; in vec4 vS;
uniform vec3 uEye, uAmbSky, uAmbGround; uniform float uFog, uShadowOn, uObj;
uniform highp sampler2DShadow uMap;
uniform highp sampler2DArray uTex;
uniform vec4 uTint;
uniform float uPatch;
uniform vec4 uLightP[8]; uniform vec3 uLightC[8];
out vec4 o;
${NOISE}${SKYFN}
float shadow(){
  if(uShadowOn<0.5) return 1.0;
  vec3 p=vS.xyz/vS.w*0.5+0.5;
  if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0) return 1.0;
  float t=1.0/2048.0, s=0.0;
  for(int x=0;x<=1;x++) for(int y=0;y<=1;y++) s+=texture(uMap,vec3(p.xy+(vec2(x,y)-0.5)*t*2.0,p.z-0.0009));
  float e=max(abs(p.x-0.5),abs(p.y-0.5))*2.0;
  return mix(s/4.0,1.0,smoothstep(0.85,1.0,e));
}
void main(){
  vec3 N=normalize(vN), c=vC, W=(uObj>0.5?vL*vec3(3.0):vW);
  int m=int(vM+0.5);
  float emit=0.0, spec=0.04, gloss=14.0;
  vec3 an=abs(N);
  bool obj=uObj>0.5;
  vec3 P = obj ? vL*3.0 : vW;
  vec2 uv = an.y>an.x&&an.y>an.z ? P.xz : (an.x>an.z ? P.zy : P.xy);
  uv.y=-uv.y;
  float layer=-1.0, sc=0.5;
  if(m==1){ layer=0.0; sc=0.42; }
  else if(m==2){ if(N.y>0.6){ layer=1.0; sc=0.36; } else { layer=2.0; sc=0.55; c=vec3(0.8,0.62,0.47); } }
  else if(m==3||m==11){ layer=3.0; sc=0.62; }
  else if(m==4){ layer=4.0; sc=0.6; spec=0.4; gloss=34.0; }
  else if(m==6){ layer=6.0; sc=0.75; }
  else if(m==7){ layer=7.0; sc=obj?0.8:1.4; }
  else if(m==9||m==10){ layer=5.0; sc=0.42; }
  else if(m==12){ layer=8.0; sc=0.62; }
  else if(m>=13){ layer=float(m-4); sc=m==15?0.5:0.4; }
  else if(m==0){ layer=7.0; sc=0.9; }
  if(layer>-0.5){
    vec3 t=texture(uTex,vec3(uv*sc,layer)).rgb*2.0;
    c*= m==0 ? mix(vec3(1.0),t,0.45) : t;
  }
  if(m==2&&N.y>0.6){ c=mix(c,c*vec3(1.35,1.12,0.6),smoothstep(0.5,0.85,fbm(vW*0.22))*0.8*uPatch); c*=0.82+0.36*noise(vW*0.55);
    if(uNight>0.5) c=mix(c,c*vec3(0.7,0.8,1.25),0.6); }
  else if(m==8){ if(uNight>0.5) c=mix(c,c*vec3(0.6,0.8,1.3),0.6); }
  else if(m==5){ emit=1.0; c*=1.5+0.25*sin(uTime*7.0+vW.x*3.0)+0.3*noise(vW*5.0+uTime*2.0); }
  else if(m==4){ c=mix(c,vec3(0.55,0.14,0.1),step(0.93,fract((uv.x+uv.y)*0.22))*0.7*(1.0-step(0.5,an.y))*(obj?0.0:1.0)); }
  else if(m==10){
    vec2 cen=fract((an.y>an.x&&an.y>an.z ? vW.xz : (an.x>an.z ? vW.zy : vW.xy))*0.555+0.5)-0.5;
    vec2 q=abs(cen);
    float d=abs(q.x+q.y-0.34);
    float ring=max(1.0-smoothstep(0.015,0.04,d), 1.0-smoothstep(0.05,0.08,length(cen)));
    if(ring>0.01){ c=mix(c,vec3(0.45,0.95,1.0)*(1.7+0.5*sin(uTime*3.0)),ring); emit=ring; }
  }
  if(m>=13 && N.y<0.5) c*=0.82;
  if(!obj && m!=5) c*=0.9+0.2*noise(vW*0.8);
  float sh=shadow();
  float nl=dot(N,uSun);
  float diff=mix(max(nl,0.0), smoothstep(0.0,0.14,nl)*0.5+smoothstep(0.42,0.62,nl)*0.42, 0.65)*sh;
  vec3 amb=mix(uAmbGround,uAmbSky,N.y*0.5+0.5);
  vec3 light=amb+uSunCol*diff;
  for(int i=0;i<8;i++){
    vec3 d=uLightP[i].xyz-vW; float r=uLightP[i].w; if(r<=0.0) continue;
    float l=length(d); float a=clamp(1.0-l/r,0.0,1.0);
    light+=uLightC[i]*a*a*(0.25+0.75*max(dot(N,d/max(l,0.001)),0.0))*1.5;
  }
  vec3 V=normalize(uEye-vW);
  vec3 H=normalize(V+uSun);
  vec3 col=c*light + uSunCol*pow(max(dot(N,H),0.0),gloss)*spec*sh;
  col+=uAmbSky*pow(1.0-max(dot(N,V),0.0),3.0)*0.22;
  col=mix(col,c,emit);
  float dist=length(vW-uEye);
  float fog=1.0-exp(-pow(dist*uFog,1.6));
  fog=max(fog, smoothstep(-6.0,-30.0,vW.y)*0.85);
  col=mix(col,skyBase(-V),clamp(fog,0.0,1.0)*(1.0-emit*0.6));
  /* pencil hatching in the shade */
  float shade=1.0-smoothstep(0.02,0.3,diff);
  float stroke=smoothstep(0.55,0.75,fract((gl_FragCoord.x+gl_FragCoord.y)/8.0+noise(vW*2.5)*0.7));
  col*=1.0-stroke*shade*0.2*(1.0-emit)*(1.0-smoothstep(18.0,45.0,dist));
  col=mix(col,uTint.rgb,uTint.a);
  o=vec4(col,gl_FragCoord.w);
}`);

const depthProg = program(`
layout(location=0) in vec3 aPos; uniform mat4 uVP, uModel;
void main(){ gl_Position=uVP*uModel*vec4(aPos,1.0); }`, `
out vec4 o; void main(){ o=vec4(1.0); }`);

const fullVS = `out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.0-1.0,1.0,1.0); }`;

const skyProg = program(fullVS, `
in vec2 vUv; uniform mat4 uInv; uniform vec3 uEye; out vec4 o;
${NOISE}${SKYFN}
void main(){
  vec4 f=uInv*vec4(vUv*2.0-1.0,1.0,1.0); vec3 d=normalize(f.xyz/f.w-uEye);
  vec3 c=skyBase(d);
  float s=max(dot(d,uSun),0.0);
  c+=uSunCol*smoothstep(0.9992,0.9995,s)*(uNight>0.5?1.6:3.0);
  if(uNight>0.5){
    vec3 g=d*180.0; float h=hash(floor(g));
    c+=vec3(0.9,0.95,1.0)*step(0.992,h)*smoothstep(0.45,0.0,length(fract(g)-0.5))*(0.7+0.6*sin(uTime*2.0+h*90.0))*smoothstep(0.0,0.2,d.y);
    float band=fbm(d*3.0+vec3(2.0));
    c+=vec3(0.18,0.1,0.34)*smoothstep(0.45,0.85,band)*smoothstep(0.0,0.4,d.y);
  }
  if(d.y>0.01){ /* high clouds */
    vec2 p=d.xz/(d.y+0.18)*1.6+vec2(uTime*0.008,0.0);
    float cl=smoothstep(0.5,0.85,fbm(vec3(p,0.5))*0.75+fbm(vec3(p*3.0,2.0))*0.25);
    vec3 cc=mix(uHor*1.15, vec3(1.0)*(uNight>0.5?0.22:1.0)+uSunCol*0.15, 0.55+0.3*s);
    c=mix(c,cc,cl*0.75*smoothstep(0.01,0.2,d.y));
  }
  if(d.y<-0.015){ /* sea of clouds far below */
    float t=(-45.0-uEye.y)/d.y; vec2 p=(uEye.xz+d.xz*t)*0.018+vec2(uTime*0.02,uTime*0.008);
    float n=fbm(vec3(p,1.0))*0.65+fbm(vec3(p*3.1,4.0))*0.35;
    float n2=fbm(vec3(p+uSun.xz*0.25,1.0))*0.65+fbm(vec3((p+uSun.xz*0.25)*3.1,4.0))*0.35;
    float lit=clamp(0.5+(n-n2)*3.0,0.0,1.0);
    vec3 cc=mix(uLow*0.9, mix(uHor,vec3(1.0),uNight>0.5?0.05:0.55)+uSunCol*0.12, lit);
    float a=smoothstep(0.34,0.62,n)*exp(-t*0.0028)*smoothstep(-0.015,-0.12,d.y);
    c=mix(c,cc,a);
  }
  o=vec4(c,0.0);
}`);

const partProg = program(`
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol; layout(location=2) in float aSize;
uniform mat4 uVP; uniform float uScale; out vec4 vC; out float vSolid;
void main(){ gl_Position=uVP*vec4(aPos,1.0); gl_PointSize=clamp(abs(aSize)*uScale/max(gl_Position.w,0.1),1.0,96.0); vC=aCol; vSolid=aSize<0.0?1.0:0.0; }`, `
in vec4 vC; in float vSolid; out vec4 o;
void main(){ float d=length(gl_PointCoord-0.5)*2.0;
  float a=mix(smoothstep(1.0,0.1,d), 1.0-step(0.8,d), vSolid)*vC.a;
  vec3 c=vC.rgb; if(vSolid>0.5 && d>0.55) c*=0.68;
  o=vec4(c*a, a*vSolid); }`);

const blurProg = program(fullVS, `
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uStep; uniform float uThresh; out vec4 o;
void main(){
  vec3 c=vec3(0.0); float w[5]=float[](0.227,0.1946,0.1216,0.054,0.0162);
  for(int i=-4;i<=4;i++){ vec3 s=texture(uTex,vUv+uStep*float(i)).rgb; if(uThresh>0.0) s=max(s-uThresh,0.0); c+=s*w[abs(i)]; }
  o=vec4(c,1.0);
}`);

const finalProg = program(fullVS, `
in vec2 vUv; uniform sampler2D uTex, uBloom, uBloom2; uniform float uSpeed, uTime, uLdr; out vec4 o;
void main(){
  vec2 q=vUv-0.5; float r=dot(q,q);
  vec2 size=vec2(textureSize(uTex,0)), px=1.0/size;
  vec3 c=texture(uTex,vUv).rgb;
  float th=max(1.0,size.y/700.0);
  float m=texture(uTex,vUv).a, a=texture(uTex,vUv+vec2(px.x*th,0)).a, b=texture(uTex,vUv-vec2(px.x*th,0)).a,
        d=texture(uTex,vUv+vec2(0,px.y*th)).a, e=texture(uTex,vUv-vec2(0,px.y*th)).a;
  float near=max(max(m,max(a,b)),max(d,e));
  float edge=smoothstep(0.03,0.09,(abs(a+b-2.0*m)+abs(d+e-2.0*m))/max(near,0.0001));
  edge*=smoothstep(0.012,0.05,near)*(1.0-uLdr);
  c+=(texture(uBloom,vUv).rgb*0.4+texture(uBloom2,vUv).rgb*0.45)*(uLdr>0.5?1.4:1.0);
  c=clamp((c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14),0.0,1.0);
  float l=dot(c,vec3(0.299,0.587,0.114)); c=clamp(mix(vec3(l),c,1.28),0.0,1.0);
  float green=smoothstep(0.01,0.12,c.g-max(c.r*0.93,c.b)); /* softer lines on grass and leaves */
  c=mix(c,vec3(0.04,0.03,0.06),edge*(0.85-0.62*green));
  float an=atan(q.y,q.x); float streak=step(0.82,fract(sin(floor(an*38.0)*91.7+floor(uTime*18.0)*17.3)*4375.5));
  c+=streak*smoothstep(0.16,0.45,r)*uSpeed*0.16;
  c*=1.0-r*0.35;
  o=vec4(c,1.0);
}`);

function makeMesh(m, dynamic) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, off); });
  gl.bindVertexArray(null);
  return { vao, buf, count: m.v.length / 10 };
}
function updateMesh(mesh, m) {
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.DYNAMIC_DRAW);
  mesh.count = m.v.length / 10;
}
function freeMesh(m) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.buf); }

/* noise texture: green is red shifted by (37,17), which gives smooth 3D noise from one lookup */
const noiseTex = gl.createTexture();
{
  const d = new Uint8Array(256 * 256 * 4), R = rng(4242), base = new Uint8Array(65536);
  for (let i = 0; i < 65536; i++) base[i] = R() * 256;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const i = (y * 256 + x) * 4;
    d[i] = base[y * 256 + x]; d[i + 1] = base[((y - 17) & 255) * 256 + ((x - 37) & 255)];
  }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, noiseTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.activeTexture(gl.TEXTURE0);
}

/* ===================== hand painted textures ===================== */
const TEXN = 15, TS = 256;
function paintTextures() {
  const R = rng(777), layers = [];
  const rnd = (a, b) => a + R() * (b - a);
  const gray = (v, a, warm) => `rgba(${v + (warm || 0)},${v},${v - (warm || 0)},${a === undefined ? 1 : a})`;
  const rgb = (r, g, b, a) => `rgba(${r | 0},${g | 0},${b | 0},${a === undefined ? 1 : a})`;
  const make = (base, fn) => {
    const c = document.createElement('canvas'); c.width = c.height = TS;
    const x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, TS, TS); x.lineCap = x.lineJoin = 'round';
    /* draw something at (px,py), repeated across the edges so the tile joins up */
    const wrap = (px, py, size, draw) => {
      for (const ox of [-TS, 0, TS]) for (const oy of [-TS, 0, TS]) {
        if (px + ox < -size || px + ox > TS + size || py + oy < -size || py + oy > TS + size) continue;
        x.save(); x.translate(px + ox, py + oy); draw(); x.restore();
      }
    };
    /* shaky pen line */
    const pen = (pts, width, style) => {
      x.strokeStyle = style; x.lineWidth = width; x.beginPath();
      pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
      x.stroke();
    };
    const crack = (len, a, w, st) => {
      const pts = [[0, 0]]; let px = 0, py = 0;
      for (let i = 0; i < 6; i++) { a += rnd(-0.7, 0.7); px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; pts.push([px, py]); }
      pen(pts, w, st);
    };
    const wash = (n, size, style) => { for (let i = 0; i < n; i++) { const s = rnd(size * 0.4, size), px = rnd(0, TS), py = rnd(0, TS), st = style(); wrap(px, py, s, () => { x.fillStyle = st; x.beginPath(); x.ellipse(0, 0, s, s * rnd(0.5, 0.9), rnd(0, 3), 0, 6.3); x.fill(); }); } };
    fn(x, wrap, pen, crack, wash);
    layers.push(c);
  };
  /* 0 cut stone: uneven blocks, inked joints, chips and moss */
  make(gray(64), (x, wrap, pen, crack, wash) => {
    let py = 0;
    for (const hh of [62, 66, 60, 68]) {
      let px = rnd(0, 60); const end = px + TS;
      while (px < end - 4) {
        let w = rnd(58, 118); if (end - px - w < 40) w = end - px;
        const v = rnd(112, 152), bx = px, by = py, warm = rnd(-6, 12);
        wrap(bx % TS, by, 130, () => {
          x.fillStyle = gray(v, 1, warm); x.beginPath();
          x.moveTo(rnd(3, 7), rnd(3, 7)); x.lineTo(w / 2, rnd(2, 5)); x.lineTo(w - rnd(3, 7), rnd(3, 7));
          x.lineTo(w - rnd(2, 5), hh / 2); x.lineTo(w - rnd(3, 8), hh - rnd(3, 7)); x.lineTo(w / 2, hh - rnd(2, 5)); x.lineTo(rnd(3, 7), hh - rnd(3, 7)); x.lineTo(rnd(2, 5), hh / 2); x.closePath(); x.fill();
          x.strokeStyle = gray(38, 0.8); x.lineWidth = 2.4; x.stroke();
          pen([[7, 8], [w - 9, 7]], 3, gray(195, 0.55)); pen([[8, hh - 8], [w - 8, hh - 9]], 3.5, gray(60, 0.45));
          for (let i = 0; i < 16; i++) { x.fillStyle = gray(rnd(60, 190), 0.4); x.fillRect(rnd(6, w - 8), rnd(6, hh - 8), rnd(1, 4), rnd(1, 3)); }
          if (R() < 0.5) { x.translate(rnd(10, w - 10), rnd(8, hh / 2)); crack(rnd(18, 44), rnd(0.3, 2.6), 1.6, gray(36, 0.75)); }
        });
        px += w;
      }
      py += hh;
    }
    wash(70, 9, () => rgb(rnd(70, 100), rnd(120, 150), rnd(50, 70), 0.33));
  });
  /* 1 grass seen from above: thousands of little brush strokes */
  make(gray(122), (x, wrap, pen, crack, wash) => {
    wash(90, 30, () => R() < 0.5 ? rgb(90, 112, 90, 0.35) : rgb(168, 160, 100, 0.3));
    for (let i = 0; i < 1500; i++) {
      const v = rnd(78, 190), a = rnd(-0.5, 0.5), l = rnd(5, 13), c = rgb(v * 0.95, v * rnd(1, 1.1), v * 0.75, 0.85);
      wrap(rnd(0, TS), rnd(0, TS), 16, () => pen([[0, 0], [a * l * 0.6, -l * 0.6], [a * l * 1.3, -l]], rnd(1.2, 2.4), c));
    }
    for (let i = 0; i < 26; i++) { const c = R() < 0.6 ? rgb(220, 215, 170) : rgb(205, 140, 130); wrap(rnd(0, TS), rnd(0, TS), 6, () => { x.fillStyle = c; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(Math.cos(k * 1.6) * 2.4, Math.sin(k * 1.6) * 2.4, 1.8, 0, 6.3); x.fill(); } }); }
  });
  /* 2 earth: layers, pebbles and roots */
  make(gray(112, 1, 8), (x, wrap, pen, crack, wash) => {
    for (let y = 0; y < TS; y += rnd(16, 30)) { const pts = []; for (let px = -20; px <= TS + 20; px += 32) pts.push([px, y + Math.sin(px / TS * 6.283 * 2 + y) * 5]); wrap(0, 0, 300, () => pen(pts, rnd(3, 9), gray(rnd(70, 150), 0.5, 8))); }
    for (let i = 0; i < 90; i++) {
      const s = rnd(3, 13), v = rnd(100, 165);
      wrap(rnd(0, TS), rnd(0, TS), 20, () => { x.rotate(rnd(0, 3)); x.fillStyle = gray(v, 1, 6); x.beginPath(); x.ellipse(0, 0, s, s * 0.65, 0, 0, 6.3); x.fill(); x.strokeStyle = gray(46, 0.75); x.lineWidth = 1.8; x.stroke(); x.fillStyle = gray(200, 0.45); x.fillRect(-s * 0.4, -s * 0.4, s * 0.6, 2); });
    }
    for (let i = 0; i < 9; i++) wrap(rnd(0, TS), rnd(0, TS), 90, () => crack(rnd(40, 90), rnd(1, 2.1), 2.6, rgb(72, 52, 36, 0.9)));
  });
  /* 3 planks: grain, knots, nails */
  make(gray(128), (x, wrap, pen, crack) => {
    for (let p = 0; p < 4; p++) {
      const x0 = p * 64, v = rnd(108, 150);
      x.fillStyle = gray(v, 1, 5); x.fillRect(x0, 0, 64, TS);
      for (let i = 0; i < 26; i++) {
        const gx = x0 + rnd(5, 59), gy = rnd(0, TS), len = rnd(40, 160), c = gray(rnd(62, 185), rnd(0.3, 0.6), 4), w = rnd(0.8, 2.2), bow = rnd(-3, 3);
        wrap(gx, gy, 170, () => pen([[0, 0], [bow, len * 0.33], [-bow * 0.5, len * 0.66], [bow * 0.3, len]], w, c));
      }
      if (R() < 0.8) wrap(x0 + rnd(18, 46), rnd(30, 220), 24, () => { for (let k = 3; k > 0; k--) { x.strokeStyle = gray(60, 0.7); x.lineWidth = 1.6; x.beginPath(); x.ellipse(0, 0, k * 2.6, k * 4.6, 0, 0, 6.3); x.stroke(); } x.fillStyle = gray(52); x.beginPath(); x.ellipse(0, 0, 2.6, 4.5, 0, 0, 6.3); x.fill(); });
      pen([[x0 + 1, 0], [x0 + rnd(0, 3), 90], [x0 + rnd(0, 3), 180], [x0 + 1, TS]], 3.5, gray(34, 0.95));
      pen([[x0 + 5, 0], [x0 + 5, TS]], 2, gray(200, 0.3));
      const joint = rnd(40, 210); pen([[x0, joint], [x0 + 32, joint + rnd(-3, 3)], [x0 + 64, joint]], 3, gray(36, 0.9));
      for (const ny of [joint - 10, joint + 11]) for (const nx of [x0 + 13, x0 + 51]) { x.fillStyle = gray(48); x.beginPath(); x.arc(nx, ny, 3.6, 0, 6.3); x.fill(); x.fillStyle = gray(190, 0.8); x.fillRect(nx - 2, ny - 2, 2, 2); }
    }
  });
  /* 4 old iron: plates, rivets, rust, scratches */
  make(gray(122), (x, wrap, pen, crack, wash) => {
    wash(120, 22, () => R() < 0.62 ? rgb(rnd(150, 185), rnd(92, 115), 70, 0.3) : gray(rnd(70, 165), 0.3));
    for (let i = 0; i < 110; i++) { const a = rnd(-0.3, 0.3) + 0.8, l = rnd(6, 34), c = gray(rnd(160, 215), 0.45); wrap(rnd(0, TS), rnd(0, TS), 40, () => pen([[0, 0], [Math.cos(a) * l, Math.sin(a) * l]], 1, c)); }
    for (const q of [0, 128]) { pen([[q + 2, 0], [q + 2, TS]], 4, gray(40, 0.9)); pen([[0, q + 2], [TS, q + 2]], 4, gray(40, 0.9)); pen([[q + 6, 0], [q + 6, TS]], 2, gray(198, 0.35)); }
    for (let px = 16; px < TS; px += 32) for (const py of [13, 116, 141, 244]) { x.fillStyle = gray(70); x.beginPath(); x.arc(px, py, 6, 0, 6.3); x.fill(); x.fillStyle = gray(180); x.beginPath(); x.arc(px - 1.5, py - 1.5, 2.8, 0, 6.3); x.fill(); x.fillStyle = rgb(130, 80, 50, 0.5); x.fillRect(px - 2, py + 5, 4, rnd(6, 20)); }
  });
  /* 5 rough rock */
  make(gray(120), (x, wrap, pen, crack, wash) => {
    for (let i = 0; i < 70; i++) {
      const s = rnd(18, 46), v = rnd(90, 160), pts = [];
      for (let k = 0; k < 6; k++) pts.push([Math.cos(k * 1.05) * s * rnd(0.6, 1.2), Math.sin(k * 1.05) * s * 0.75 * rnd(0.6, 1.2)]);
      wrap(rnd(0, TS), rnd(0, TS), 60, () => { x.fillStyle = gray(v, 0.95, 4); x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); pen([pts[3], pts[4], pts[5]], 2.6, gray(205, 0.45)); pen([pts[0], pts[1], pts[2], pts[3]], 2.4, gray(48, 0.75)); });
    }
    for (let i = 0; i < 16; i++) wrap(rnd(0, TS), rnd(0, TS), 70, () => crack(rnd(30, 70), rnd(0, 6), 1.5, gray(36, 0.7)));
  });
  /* 6 leaves */
  make(rgb(70, 82, 62), (x, wrap, pen) => {
    for (let i = 0; i < 420; i++) {
      const s = rnd(9, 20), v = rnd(90, 185), a = rnd(0, 6.3);
      wrap(rnd(0, TS), rnd(0, TS), 26, () => { x.rotate(a); x.fillStyle = rgb(v * 0.9, v, v * 0.68); x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * 0.72, s, 0); x.quadraticCurveTo(0, s * 0.72, -s, 0); x.fill(); x.strokeStyle = rgb(38, 46, 30, 0.75); x.lineWidth = 1.5; x.stroke(); pen([[-s * 0.7, 0], [s * 0.6, 0]], 1, rgb(215, 225, 170, 0.55)); });
    }
  });
  /* 7 cloth: weave, patches and stitches */
  make(gray(128), (x, wrap, pen, crack, wash) => {
    for (let i = 0; i < TS; i += 4) { pen([[i, 0], [i + rnd(-2, 2), TS]], 1.2, gray(R() < 0.5 ? 165 : 90, 0.28)); pen([[0, i], [TS, i + rnd(-2, 2)]], 1.2, gray(R() < 0.5 ? 165 : 90, 0.28)); }
    wash(36, 20, () => gray(rnd(60, 180), 0.2));
    for (let i = 0; i < 9; i++) wrap(rnd(0, TS), rnd(0, TS), 40, () => { const w = rnd(14, 34); x.strokeStyle = gray(52, 0.85); x.lineWidth = 2; x.setLineDash([5, 4]); x.strokeRect(0, 0, w, w * 0.8); x.setLineDash([]); });
  });
  /* 8 roof shingles */
  make(gray(70), (x, wrap) => {
    for (let row = 8; row >= -1; row--) for (let i = 0; i < 6; i++) {
      const v = rnd(105, 165);
      wrap(i * 43 + (row & 1) * 21 + rnd(-2, 2), row * 32, 50, () => { x.fillStyle = gray(v, 1, 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(40, 0); x.lineTo(40, 30); x.quadraticCurveTo(20, 46, 0, 30); x.closePath(); x.fill(); x.strokeStyle = gray(40, 0.9); x.lineWidth = 2.4; x.stroke(); x.fillStyle = gray(200, 0.35); x.fillRect(5, 26, 30, 3); });
    }
  });
  /* 9 sand ripples */
  make(gray(130), (x, wrap, pen) => {
    for (let y = 0; y < TS; y += 15) { const pts = []; for (let px = -20; px <= TS + 20; px += 24) pts.push([px, y + Math.sin(px / TS * 6.283 * 3 + y) * 4]); wrap(0, 0, 300, () => { pen(pts, 4, gray(176, 0.55)); pen(pts.map(p => [p[0], p[1] + 5]), 3, gray(90, 0.4)); }); }
    for (let i = 0; i < 1400; i++) { x.fillStyle = gray(R() < 0.5 ? 80 : 190, 0.35); x.fillRect(rnd(0, TS), rnd(0, TS), 2, 2); }
  });
  /* 10 snow */
  make(gray(134), (x, wrap, pen, crack, wash) => {
    wash(70, 34, () => R() < 0.5 ? gray(112, 0.18, -10) : gray(170, 0.25));
    for (let i = 0; i < 500; i++) { x.fillStyle = gray(R() < 0.3 ? 215 : 110, 0.5); x.fillRect(rnd(0, TS), rnd(0, TS), 2, 2); }
  });
  /* 11 cobbles */
  make(gray(66), (x, wrap) => {
    for (let row = 0; row < 8; row++) for (let i = 0; i < 7; i++) {
      const v = rnd(105, 165), rx = rnd(14, 19), ry = rnd(12, 15), c = gray(v, 1, rnd(-4, 8));
      wrap(i * 36.6 + (row & 1) * 18 + rnd(-3, 3), row * 32 + 16 + rnd(-3, 3), 24, () => { x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, rx, ry, rnd(-0.3, 0.3), 0, 6.3); x.fill(); x.strokeStyle = gray(36, 0.85); x.lineWidth = 2.4; x.stroke(); x.fillStyle = gray(205, 0.35); x.fillRect(-rx * 0.5, -ry * 0.55, rx * 0.8, 3); });
    }
  });
  /* 12 cracked mud */
  make(gray(124), (x, wrap, pen, crack, wash) => {
    wash(60, 26, () => gray(rnd(90, 160), 0.3));
    for (let i = 0; i < 70; i++) wrap(rnd(0, TS), rnd(0, TS), 60, () => crack(rnd(24, 60), rnd(0, 6.3), rnd(1.2, 3), gray(46, 0.75)));
    for (let i = 0; i < 120; i++) { x.fillStyle = gray(rnd(70, 180), 0.6); x.beginPath(); x.arc(rnd(0, TS), rnd(0, TS), rnd(1, 3), 0, 6.3); x.fill(); }
  });
  /* 13 crystal facets */
  make(gray(126), (x, wrap, pen) => {
    for (let i = 0; i < 120; i++) { const v = rnd(95, 195), a = [rnd(-34, 34), rnd(-34, 34)], b = [rnd(-34, 34), rnd(-34, 34)]; wrap(rnd(0, TS), rnd(0, TS), 40, () => { x.fillStyle = gray(v, 0.75, -6); x.beginPath(); x.moveTo(0, 0); x.lineTo(...a); x.lineTo(...b); x.closePath(); x.fill(); pen([[0, 0], a], 1.6, gray(215, 0.55)); pen([a, b], 1.4, gray(60, 0.5)); }); }
  });
  /* 14 old bone */
  make(gray(132, 1, 6), (x, wrap, pen, crack, wash) => {
    wash(80, 18, () => gray(rnd(95, 170), 0.25, 10));
    for (let i = 0; i < 90; i++) wrap(rnd(0, TS), rnd(0, TS), 30, () => pen([[0, 0], [rnd(-14, 14), rnd(-14, 14)]], 1.4, gray(70, 0.5, 8)));
    for (let i = 0; i < 26; i++) { const sz = rnd(3, 7); wrap(rnd(0, TS), rnd(0, TS), 10, () => { x.fillStyle = gray(68, 0.6, 8); x.beginPath(); x.ellipse(0, 0, sz, sz * 0.6, rnd(0, 3), 0, 6.3); x.fill(); }); }
  });
  return layers;
}
{
  const tex = gl.createTexture(), layers = paintTextures().map(c => { const s = document.createElement('canvas'); s.width = s.height = 64; s.getContext('2d').drawImage(c, 0, 0, 64, 64); return s; });
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, 64, 64, TEXN, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  layers.forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 64, 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, c));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  gl.activeTexture(gl.TEXTURE0);
}

/* ---------- render targets ---------- */
const hdr = !!gl.getExtension('EXT_color_buffer_float');
let touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
if (touch) document.body.classList.add('touch');
const upright = () => touch && window.innerHeight > window.innerWidth;
const settings = { sens: 1, fov: 90, vol: 0.8, quality: touch ? 1 : 2, bob: 1, auto: 1, assist: 1, invites: 1 };

let RT = null, autoScale = 1, fpsTime = 0, fpsFrames = 0, fpsGood = 0, probe = null, capped = false;
/* keep play smooth on modest graphics chips: render a little smaller when frames run slow.
   If that does not help (a capped or power-saving screen), go back to full sharpness and stop trying. */
function adaptResolution(dt) {
  if (dt <= 0 || dt >= 0.1) { fpsTime = fpsFrames = 0; return; }
  fpsTime += dt; fpsFrames++;
  if (fpsTime < 1.2) return;
  const fps = fpsFrames / fpsTime;
  fpsTime = fpsFrames = 0;
  if (probe) {
    if (fps < probe.fps * 1.08) { autoScale = probe.scale; capped = true; }
    probe = null; return;
  }
  if (fps < 50 && autoScale > 0.56 && !capped) { probe = { fps, scale: autoScale }; autoScale = Math.max(0.55, autoScale - (fps < 35 ? 0.2 : 0.1)); fpsGood = 0; }
  else if (fps > 58 && autoScale < 1) { if (++fpsGood >= 5) { autoScale = Math.min(1, autoScale + 0.1); fpsGood = 0; } }
  else fpsGood = 0;
}
function target(w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, w, h };
}
function resize() {
  const q = settings.quality;
  const dpr = Math.min(window.devicePixelRatio || 1, q === 2 ? 1.5 : 1) * (q === 0 ? 0.7 : 1) * autoScale;
  const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
  if (RT && RT.w === w && RT.h === h && RT.q === q) return;
  if (RT && canvas.clientWidth === 0) return;
  if (RT) {
    for (const t of [RT.scene, ...RT.b]) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    gl.deleteFramebuffer(RT.ms); gl.deleteRenderbuffer(RT.col); gl.deleteRenderbuffer(RT.dep);
  }
  canvas.width = w; canvas.height = h;
  const samples = Math.min(q === 2 && autoScale > 0.9 ? 4 : q > 0 ? 2 : 0, gl.getParameter(gl.MAX_SAMPLES));
  const fmt = hdr ? gl.RGBA16F : gl.RGBA8;
  const ms = gl.createFramebuffer(), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
  gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
  gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
  const W = n => Math.max(1, Math.round(w / n)), H = n => Math.max(1, Math.round(h / n));
  RT = { w, h, q, ms, col, dep, scene: target(w, h), b: [target(W(4), H(4)), target(W(4), H(4)), target(W(8), H(8)), target(W(8), H(8))] };
}

const SHADOW = 2048;
const shadowTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, shadowTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
const shadowFB = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);

/* ---------- character meshes ---------- */
const SKIN = [0.86, 0.6, 0.44], SLEEVE = [0.16, 0.38, 0.46], LEATHER = [0.34, 0.2, 0.12], BRASS = [0.82, 0.6, 0.24], PANTS = [0.2, 0.2, 0.3], BOOT = [0.24, 0.14, 0.09], SCARF = [0.9, 0.34, 0.2];
function part(fn) { const m = new Mesher(); fn(m); const mesh = makeMesh(m); mesh.data = m.v; return mesh; }
const B_ = (m, x, y, z, w, h, d, c, mat, bev) => m.box([x - w / 2, y - h / 2, z - d / 2], [x + w / 2, y + h / 2, z + d / 2], c, mat, bev === undefined ? Math.min(w, h, d) * 0.3 : bev);
const PARTS = {
  forearm: part(m => {
    m.tube(0.082, 0.052, 0.34, SLEEVE, MAT.cloth);
    const c = new Mesher(); c.tube(0.063, 0.058, 0.085, LEATHER, MAT.cloth);
    for (let i = 0; i < c.v.length; i += 10) c.v[i + 2] -= 0.27;
    for (const v of c.v) m.v.push(v);
    B_(m, 0, 0.061, -0.31, 0.028, 0.012, 0.022, BRASS, MAT.iron);
  }),
  palm: part(m => {
    B_(m, 0, 0, -0.05, 0.098, 0.044, 0.105, SKIN, MAT.cloth, 0.019);
    B_(m, 0, 0.004, -0.042, 0.106, 0.049, 0.074, LEATHER, MAT.cloth, 0.018);
  }),
  finger1: part(m => { m.tube(0.0125, 0.0112, 0.036, SKIN, MAT.cloth, 9); const c = new Mesher(); c.tube(0.0145, 0.0138, 0.017, LEATHER, MAT.cloth, 9); for (const v of c.v) m.v.push(v); }),
  finger2: part(m => m.tube(0.0112, 0.0094, 0.033, SKIN, MAT.cloth, 9)),
  gauntlet: part(m => {
    B_(m, 0, 0.062, -0.22, 0.092, 0.05, 0.15, BRASS, MAT.iron, 0.017);
    B_(m, 0, 0.09, -0.19, 0.052, 0.028, 0.06, [0.45, 0.95, 1], MAT.glow, 0.012);
    B_(m, -0.052, 0.062, -0.25, 0.018, 0.035, 0.13, [0.3, 0.3, 0.36], MAT.iron);
    B_(m, 0.052, 0.062, -0.25, 0.018, 0.035, 0.13, [0.3, 0.3, 0.36], MAT.iron);
    B_(m, 0, 0.07, -0.325, 0.045, 0.036, 0.07, [0.26, 0.26, 0.32], MAT.iron);
  }),
  hookHead: part(m => {
    B_(m, 0, 0, 0, 0.05, 0.05, 0.1, BRASS, MAT.iron);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { B_(m, x * 0.05, y * 0.05, -0.04, x ? 0.07 : 0.022, y ? 0.07 : 0.022, 0.022, BRASS, MAT.iron); B_(m, x * 0.08, y * 0.08, -0.015, 0.022, 0.022, 0.05, BRASS, MAT.iron); }
    B_(m, 0, 0, -0.065, 0.028, 0.028, 0.035, [0.45, 0.95, 1], MAT.glow);
  }),
  thigh: part(m => m.tube(0.11, 0.082, 0.4, PANTS, MAT.cloth)),
  shin: part(m => { m.tube(0.08, 0.062, 0.3, PANTS, MAT.cloth); const c = new Mesher(); c.tube(0.082, 0.078, 0.16, BOOT, MAT.cloth); for (let i = 0; i < c.v.length; i += 10) c.v[i + 2] -= 0.24; for (const v of c.v) m.v.push(v); }),
  boot: part(m => { B_(m, 0, 0, -0.06, 0.16, 0.11, 0.29, BOOT, MAT.cloth, 0.045); B_(m, 0, -0.055, -0.06, 0.17, 0.035, 0.3, [0.12, 0.09, 0.08], MAT.cloth, 0.012); B_(m, 0, 0.045, -0.04, 0.165, 0.022, 0.06, BRASS, MAT.iron); }),
  torso: part(m => {
    B_(m, 0, 0.14, 0.04, 0.4, 0.4, 0.22, SLEEVE, MAT.cloth, 0.09);
    B_(m, 0, -0.08, 0.035, 0.36, 0.09, 0.23, LEATHER, MAT.cloth, 0.03);
    B_(m, 0, -0.08, -0.085, 0.085, 0.065, 0.025, BRASS, MAT.iron);
    B_(m, -0.11, 0.2, -0.075, 0.045, 0.3, 0.015, LEATHER, MAT.cloth);
  }),
  head: part(m => { B_(m, 0, 0, 0, 0.27, 0.27, 0.27, SKIN, MAT.cloth, 0.11); B_(m, 0, -0.14, 0.02, 0.3, 0.09, 0.3, SCARF, MAT.cloth, 0.04); }),
  shadowArm: part(m => m.tube(0.075, 0.05, 0.58, SLEEVE, MAT.cloth)),
};
function lathe(m, cx, cy, cz, prof, seg, col, mat) {
  const at = (i, j) => { const a = j / seg * 6.2832, [y, r] = prof[i]; return { p: [cx + Math.cos(a) * r, cy + y, cz + Math.sin(a) * r], n: [Math.cos(a), 0, Math.sin(a)], c: col, m: mat }; };
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) m.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  for (const i of [0, prof.length - 1]) {
    const n = [0, i ? 1 : -1, 0], mid = { p: [cx, cy + prof[i][0], cz], n, c: col, m: mat };
    for (let j = 0; j < seg; j++) { const a = at(i, j), b = at(i, j + 1); m.tri(mid, { p: a.p, n, c: col, m: mat }, { p: b.p, n, c: col, m: mat }); }
  }
}
/* flat two sided triangle: leaves, flags, paper */
function flat(m, a, b, c, col, mat) {
  const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
  for (const s of [1, -1]) {
    const nn = [n[0] * s, n[1] * s, n[2] * s];
    m.tri({ p: a, n: nn, c: col, m: mat }, { p: b, n: nn, c: col, m: mat }, { p: c, n: nn, c: col, m: mat });
  }
}
/* a thin square rod between two points */
function rod(m, a, b, r, col, mat) {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u);
  const q = (p, i) => { const s = [[1, 0], [0, 1], [-1, 0], [0, -1]][i % 4], n = [u[0] * s[0] + w[0] * s[1], u[1] * s[0] + w[1] * s[1], u[2] * s[0] + w[2] * s[1]]; return { p: [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n, c: col, m: mat }; };
  for (let i = 0; i < 4; i++) m.quad(q(a, i), q(b, i), q(b, i + 1), q(a, i + 1));
}
/* move everything added since `from` by a matrix (the matrix may stretch; normals are kept square to the surface) */
function xform(m, from, M) {
  const sq = i => M[i] * M[i] + M[i + 1] * M[i + 1] + M[i + 2] * M[i + 2], s = [sq(0) || 1, sq(4) || 1, sq(8) || 1];
  for (let i = from; i < m.v.length; i += 10) {
    const x = m.v[i], y = m.v[i + 1], z = m.v[i + 2], a = m.v[i + 3] / s[0], b = m.v[i + 4] / s[1], c = m.v[i + 5] / s[2];
    for (let k = 0; k < 3; k++) m.v[i + k] = M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k];
    const n = norm([M[0] * a + M[4] * b + M[8] * c, M[1] * a + M[5] * b + M[9] * c, M[2] * a + M[6] * b + M[10] * c]);
    for (let k = 0; k < 3; k++) m.v[i + 3 + k] = n[k];
  }
}
/* a smooth egg: rx ry rz are half sizes */
function ball(m, x, y, z, rx, ry, rz, col, mat, seg) {
  seg = seg || 12; const rows = Math.max(6, seg - 4);
  const at = (i, j) => { const v = i / rows * Math.PI, u = j / seg * Math.PI * 2, n = [Math.sin(v) * Math.cos(u), -Math.cos(v), Math.sin(v) * Math.sin(u)]; return { p: [x + n[0] * rx, y + n[1] * ry, z + n[2] * rz], n: norm([n[0] / rx, n[1] / ry, n[2] / rz]), c: col, m: mat }; };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { if (i > 0) m.tri(at(i, j), at(i, j + 1), at(i + 1, j + 1)); else m.tri(at(i, j), at(i + 1, j + 1), at(i + 1, j)); if (i > 0 && i < rows - 1) m.tri(at(i, j), at(i + 1, j + 1), at(i + 1, j)); else if (i === rows - 1) m.tri(at(i, j), at(i + 1, j + 1), at(i + 1, j)); }
}
/* a round stick between two points, tapered, with rounded ends */
function stick2(m, a, b, r0, r1, col, mat, seg) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(d[0], d[1], d[2]) || 1, from = m.v.length, t = new Mesher();
  t.tube(r0, r1, len, col, mat, seg || 10); for (const v of t.v) m.v.push(v);
  const f = [d[0] / len, d[1] / len, d[2] / len], u = norm(cross(Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], f)), w = cross(f, u);
  xform(m, from, new Float32Array([u[0], u[1], u[2], 0, w[0], w[1], w[2], 0, -f[0], -f[1], -f[2], 0, a[0], a[1], a[2], 1]));
}
const bx = (m, x, y, z, w, h, d, c, mat, bev) => B_(m, x, y, z, w, h, d, c, mat === undefined ? MAT.plain : mat, bev);

