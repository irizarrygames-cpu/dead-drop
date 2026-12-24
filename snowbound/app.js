/* Snowbound Salvage: drawing (raw WebGL2, everything modelled in code), controls, screens and sound. */
(() => {
'use strict';
const S = window.Snow, canvas = document.getElementById('c'), $ = id => document.getElementById(id);
const gl = canvas.getContext('webgl2', { antialias: false });
if (!gl) { $('msg').textContent = 'This browser cannot draw 3D. Try Chrome.'; return; }

/* ---------- maths ---------- */
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const chain = (...m) => m.reduce(mul);
const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const Sc = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
const RX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const RY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
const persp = (f, a, n, far) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]); };
const ortho = (w, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const look = (e, at, tilt = 0) => { const z = norm(sub(e, at)), x0 = norm(cross([0, 1, 0], z)), y0 = cross(z, x0), x = x0.map((v, i) => v * Math.cos(tilt) + y0[i] * Math.sin(tilt)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };

/* ---------- shaders ---------- */
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const locs = new Map(); return { p, u: n => { if (!locs.has(n)) locs.set(n, gl.getUniformLocation(p, n)); return locs.get(n); } };
}
/* the scene is drawn in true light values; the last pass turns them into the picture */
const SKY = `
uniform vec3 uSun;
float hh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=0.,s=.5; for(int i=0;i<4;i++){a+=s*nz(p);p*=2.03;s*=.5;} return a; }
vec3 skyCol(vec3 d){
  vec3 c=mix(vec3(.62,.74,.86),vec3(.07,.22,.62),pow(clamp(d.y*1.7,0.,1.),.62));
  float sd=max(dot(d,uSun),0.); c+=vec3(1.,.66,.30)*(pow(sd,900.)*9.+pow(sd,7.)*.34);
  if(d.y>.02){ vec2 q=d.xz/(d.y+.1); float n=fbm(q*.9+3.)+.5*fbm(q*3.1); float cl=smoothstep(.70,1.02,n)*smoothstep(.02,.18,d.y); c=mix(c,mix(vec3(.52,.55,.70),vec3(1.5,1.22,.95),clamp((n-.74)*2.8,0.,1.)),cl*.92); }
  return c;
}`;
const meshVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec4 aI;
uniform mat4 uVP, uM, uL; uniform float uInst, uWind, uTime; out vec3 vN, vC, vW, vO; out vec4 vL;
void main(){
  vec4 w=uM*vec4(aP,1.); vec3 n=mat3(uM)*aN;
  if(uInst>.5){ float c=cos(aI.w*37.), s=sin(aI.w*37.); vec3 p=aP*aI.w; p.xz=mat2(c,s,-s,c)*p.xz; n=aN; n.xz=mat2(c,s,-s,c)*n.xz; w=vec4(p+aI.xyz,1.);
    float sway=uWind*max(aP.y,0.); w.x+=sin(uTime*1.7+w.x*.35+w.z*.21)*sway; w.z+=cos(uTime*1.3+w.x*.23)*sway*.7; }
  vW=w.xyz; vN=n; vC=aC; vO=aP; vL=uL*w; gl_Position=uVP*w;
}`;
const meshFS = SKY + `
in vec3 vN, vC, vW, vO; in vec4 vL; out vec4 o; uniform vec3 uEye; uniform highp sampler2DShadow uShadow; uniform float uGround, uGlow, uMat;
float n3(vec3 p){ return (nz(p.xy+p.z*.37)+nz(p.yz+p.x*.71)+nz(p.zx+p.y*.53))/3.; }
vec3 bump(vec3 n, vec3 p, float f, float k){ float e=.35, a=n3(p*f); vec3 g=vec3(n3(p*f+vec3(e,0,0))-a, n3(p*f+vec3(0,e,0))-a, n3(p*f+vec3(0,0,e))-a); return normalize(n-(g-n*dot(g,n))*k); }
const vec2 TAPS[12]=vec2[](vec2(-.33,-.62),vec2(.2,-.83),vec2(.74,-.42),vec2(-.81,-.2),vec2(-.1,-.14),vec2(.45,.02),vec2(.93,.17),vec2(-.56,.28),vec2(.08,.43),vec2(.6,.55),vec2(-.36,.79),vec2(.22,.91));
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing && uMat>5.5) n=-n; vec3 al=vC; float wet=0.;
  if(uGround>.5){          /* the ground: grass, churned mud, a trodden track, warm rock where it is steep */
    float u=-vW.z, big=fbm(vW.xz*.09), mid=fbm(vW.xz*.55), fine=nz(vW.xz*7.);
    vec3 grass=mix(vec3(.045,.11,.012),vec3(.17,.27,.028),smoothstep(.3,.72,mid))*(.8+.45*fine); grass=mix(grass,vec3(.30,.27,.06),smoothstep(.55,.75,big)*.55);
    vec3 mud=mix(vec3(.075,.038,.017),vec3(.20,.11,.048),mid)*(.82+.36*fine);
    float track=abs(vW.x-sin(vW.z*.021)*11.*smoothstep(30.,90.,u));
    float muddy=max(smoothstep(.50,.66,fbm(vW.xz*.16+7.)), 1.-smoothstep(1.6,4.2,track+(mid-.5)*4.));
    muddy=max(muddy, smoothstep(70.,190.,u)*smoothstep(.36,.6,big));
    al=mix(grass,mud,muddy);
    float shingle=smoothstep(-.1,-.7,vW.y)*step(16.,u)*step(u,32.); al=mix(al,vec3(.13,.10,.075)*(.5+fine),shingle);
    float rock=smoothstep(.82,.64,n.y+(mid-.5)*.2);
    al=mix(al,mix(vec3(.17,.075,.038),vec3(.42,.24,.13),fbm(vec2(vW.x*.3+vW.z*.3,vW.y*1.7)))*(.75+.5*fine),rock);
    wet=muddy*smoothstep(.62,.74,fbm(vW.xz*.7+31.))*(1.-rock);          /* puddles */
    n=bump(n,vW,6.,.55*(1.-wet)); n=bump(n,vW,1.3,.5*(1.-wet)); if(rock>.01) n=normalize(mix(n,bump(n,vW,1.6,3.),rock));
    al*=1.-wet*.3;
  }
  else if(uMat>1.5&&uMat<2.5){ n=bump(n,vO,26.,.3); al*=.92+.16*n3(vO*55.); }
  else if(uMat>2.5&&uMat<3.5){ n=bump(n,vW,2.6,2.4); n=bump(n,vW,13.,.8); al=mix(vec3(.17,.085,.045),vec3(.40,.25,.15),n3(vW*1.3))*(.75+.5*nz(vec2(vW.y*5.+n3(vW)*3.,vW.x*.3))); al=mix(al,vec3(.06,.13,.015),smoothstep(.62,.9,n.y+(n3(vW*3.)-.5)*.6)); }
  vec3 s=vL.xyz/vL.w*.5+.5; float sh=1.;
  if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){ float a=hh(gl_FragCoord.xy)*6.283; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); sh=0.; for(int i=0;i<12;i++) sh+=texture(uShadow,vec3(s.xy+r*TAPS[i]*2.6/2048.,s.z-.0018)); sh/=12.; }
  vec3 v=normalize(uEye-vW); float dif=max(dot(n,uSun),0.);
  bool leaf=uMat>3.5&&uMat<4.5||uMat>5.5;
  if(leaf) dif=max(abs(dot(n,uSun))*.55+dot(n,uSun)*.25+.2,0.);
  vec3 sun=vec3(3.3,2.25,1.22);
  float occ=leaf?.55+.45*smoothstep(0.,1.4,vO.y):1.;
  vec3 c=al*(sun*dif*sh + vec3(.30,.44,.78)*(.55+.35*n.y)*occ + vec3(.34,.22,.10)*(.5-.5*n.y)*.6);
  if(leaf) c+=al*sun*pow(max(dot(-v,uSun),0.),3.)*.7*sh;          /* light through leaves */
  if(uMat>.5&&uMat<2.5||uMat>4.5&&uMat<5.5) c+=sun*pow(1.-max(dot(n,v),0.),3.)*max(dot(-v,uSun)*.5+.5,0.)*al*.55;
  if(wet>.01) c=mix(c,skyCol(reflect(-v,vec3(0,1,0)))*.55+sun*pow(max(dot(reflect(-v,n),uSun),0.),160.)*sh*.8,wet*(.12+.55*pow(1.-max(v.y,0.),3.)));
  c+=al*uGlow;
  float dist=length(vW-uEye); vec3 hz=skyCol(normalize(vec3(-v.x,max(-v.y,.06),-v.z))); c=mix(c,hz,1.-exp(-dist*dist*.000022));
  o=vec4(c,1.);
}`;
const meshP = program(meshVS, meshFS);
const depthP = program(meshVS, `in vec3 vN, vC, vW, vO; in vec4 vL; out vec4 o; void main(){ o=vec4(1.); }`);
const fullVS = `out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.-1.,.99999,1.); }`;
const skyP = program(fullVS, SKY + `
in vec2 vUv; out vec4 o; uniform vec3 uF,uR,uU;
void main(){
  vec2 p=vUv*2.-1.; vec3 d=normalize(uF+uR*p.x+uU*p.y); vec3 c=skyCol(d);
  vec2 a=normalize(d.xz+vec2(.00001));
  for(int i=0;i<2;i++){ float k=float(i); float h=.015-k*.02+.11*fbm(a*3.+vec2(k*11.,k*3.))*(1.-k*.3);
    if(d.y<h){ float g=fbm(a*14.+d.y*20.); vec3 m=mix(vec3(.11,.14,.07),vec3(.30,.20,.11),smoothstep(.4,.65,g)); c=mix(m,vec3(.55,.67,.84),.66-k*.2); } }
  o=vec4(c,1.);
}`);
const waterP = program(`layout(location=0) in vec3 aP; uniform mat4 uVP; out vec3 vW; void main(){ vW=aP; gl_Position=uVP*vec4(aP,1.); }`, SKY + `
in vec3 vW; out vec4 o; uniform vec3 uEye; uniform float uTime;
void main(){
  vec2 q=vW.xz*vec2(.9,1.6)+vec2(uTime*.7,0.); float e=.08, n0=fbm(q), nx=fbm(q+vec2(e,0)), ny=fbm(q+vec2(0,e));
  vec3 n=normalize(vec3((n0-nx)*1.6,1.,(n0-ny)*1.6)), v=normalize(uEye-vW), r=reflect(-v,n); r.y=abs(r.y);
  float f=.06+.94*pow(1.-max(dot(n,v),0.),4.);
  vec3 c=mix(vec3(.045,.085,.04),skyCol(r),f)+vec3(3.,2.1,1.1)*pow(max(dot(r,uSun),0.),200.);
  o=vec4(c,.85);
}`);
const partP = program(`layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uH; out vec4 vC; void main(){ gl_Position=uVP*vec4(aP.xyz,1.); gl_PointSize=min(600.,aP.w*uH/max(.1,gl_Position.w)); vC=aC; }`,
  `in vec4 vC; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float n=fract(sin(dot(floor(p*7.),vec2(12.9,78.2)))*43758.5); float a=pow(1.-d,1.4)*(.75+.25*n); o=vec4(vC.rgb*(1.1-p.y*.3),vC.a*a); }`);
/* the finishing pass: corner shading, soft distance, glow, colour */
const postP = program(fullVS, `
in vec2 vUv; out vec4 o; uniform sampler2D uC; uniform highp sampler2D uD; uniform vec2 uPx; uniform float uFocus;
float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float lin(vec2 p){ float z=texture(uD,p).r*2.-1.; return 2.*.3*700./(700.3-z*699.7); }
void main(){
  float z=lin(vUv), ao=0., a0=hh(gl_FragCoord.xy)*6.283;
  float rad=clamp(.55/z,.002,.06);
  for(int i=0;i<12;i++){ float k=(float(i)+.5)/12., a=a0+float(i)*2.39996; vec2 off=vec2(cos(a),sin(a)*uPx.y/uPx.x)*rad*sqrt(k);
    float za=lin(vUv+off), zb=lin(vUv-off); float d=z-(za+zb)*.5; ao+=smoothstep(.015*z*.3,.12+.01*z,d)*(1.-smoothstep(.6,1.8,d)); }
  ao=1.-clamp(ao/12.*1.5,0.,.62)*(1.-smoothstep(40.,90.,z));
  float blur=smoothstep(uFocus*2.2,uFocus*9.,z)*2.4+(1.-smoothstep(1.,uFocus*.55,z))*3.;
  vec3 c=texture(uC,vUv).rgb; vec3 sum=c; float w=1.; vec3 glow=vec3(0);
  for(int i=0;i<20;i++){ float k=(float(i)+.5)/20., a=float(i)*2.39996; vec2 dir=vec2(cos(a),sin(a));
    if(blur>.15){ vec2 q=vUv+dir*sqrt(k)*blur*uPx; sum+=texture(uC,q).rgb; w+=1.; }
    vec3 g=texture(uC,vUv+dir*(4.+30.*k)*uPx).rgb; glow+=max(g-1.35,0.)*(1.-k); }
  c=sum/w*ao; c+=glow*.05;
  c*=1.02; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.14); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(vec3(.96,.99,1.06),vec3(1.05,1.01,.94),smoothstep(.2,.8,l));
  vec2 d=vUv-.5; c*=1.-dot(d,d)*.45;
  o=vec4(c+(hh(gl_FragCoord.xy)-.5)/200.,1.);
}`);

/* ---------- meshes ---------- */
function makeMesh(data) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); }
  gl.bindVertexArray(null); return { vao, buf, n: data.length / 9 };
}
/* shapes are added to a list of numbers: position, normal, colour */
const tri = (d, a, b, c, na, nb, nc, col) => d.push(...a, ...na, ...col, ...b, ...nb, ...col, ...c, ...nc, ...col);
/* a lumpy ball; rough pushes the surface about */
function ball(d, c, r, col, seg = 18, rough = 0) {
  const rx = r[0] ?? r, ry = r[1] ?? r, rz = r[2] ?? r, H = seg >> 1;
  const at = (i, j) => { const a = i / seg * 6.2832, b = j / H * 3.1416, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const k = 1 + (rough ? (S.noise((i % seg) * 1.7 + c[0] * 3, j * 1.9 + c[2] * 3) - 0.5) * rough : 0);
    return [[c[0] + n[0] * rx * k, c[1] + n[1] * ry * k, c[2] + n[2] * rz * k], norm([n[0] / rx, n[1] / ry, n[2] / rz])]; };
  for (let i = 0; i < seg; i++) for (let j = 0; j < H; j++) { const [p, a] = at(i, j), [q, b] = at(i + 1, j), [s, e] = at(i + 1, j + 1), [t, f] = at(i, j + 1); tri(d, p, q, s, a, b, e, col); tri(d, p, s, t, a, e, f, col); }
}
/* a tube from a to b, fat r0 to r1, with round ends */
function tube(d, a, b, r0, r1, col, seg = 12, caps = true) {
  const w = norm(sub(b, a)), u = norm(cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(w, u);
  const at = (i, r, p) => { const g = i / seg * 6.2832, n = [u[0] * Math.cos(g) + v[0] * Math.sin(g), u[1] * Math.cos(g) + v[1] * Math.sin(g), u[2] * Math.cos(g) + v[2] * Math.sin(g)]; return [[p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n]; };
  for (let i = 0; i < seg; i++) { const [p, n] = at(i, r0, a), [q, m] = at(i + 1, r0, a), [s, o] = at(i + 1, r1, b), [t, k] = at(i, r1, b); tri(d, p, q, s, n, m, o, col); tri(d, p, s, t, n, o, k, col); }
  if (caps) { if (r0 > 0.01) ball(d, a, r0, col, seg); if (r1 > 0.01) ball(d, b, r1, col, seg); }
}
function box(d, c, h, col) {
  for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const n = [0, 0, 0]; n[ax] = s; const i = (ax + 1) % 3, j = (ax + 2) % 3;
    const p = (a, b) => { const v = c.slice(); v[ax] += s * h[ax]; v[i] += a * h[i]; v[j] += b * h[j]; return v; };
    tri(d, p(-1, -1), p(1, -1), p(1, 1), n, n, n, col); tri(d, p(-1, -1), p(1, 1), p(-1, 1), n, n, n, col);
  }
}
const built = fn => { const d = []; fn(d); return makeMesh(d); };
const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

/* ---------- growing things ---------- */
const rnd = (a, b) => S.noise(a * 7.31 + 0.5, b * 3.17 + 0.5);
/* a fir: dozens of drooping branches, each a spine with needle sprays */
const pineMesh = built(d => {
  tube(d, [0, -0.3, 0], [0, 4.6, 0], 0.19, 0.02, hex('#5a3a22'), 9, false);
  for (let t = 0; t < 17; t++) {
    const y = 0.7 + t * 0.235, len = 1.6 * Math.pow(1 - t / 19, 0.85) + 0.12, N = t < 11 ? 8 : 6;
    for (let b = 0; b < N; b++) {
      const a = b / N * 6.283 + t * 2.4 + rnd(t, b) * 0.7, L = len * (0.75 + rnd(b, t) * 0.45), ca = Math.cos(a), sa = Math.sin(a), side = [-sa, 0, ca];
      const at = k => [ca * L * k, y + 0.18 * Math.sin(k * 2.2) - k * k * L * 0.3, sa * L * k];
      const green = hex(['#2f5a26', '#417030', '#26491f', '#4d7a2c'][(t + b) % 4]);
      for (let j = 0; j < 4; j++) { const p = at(j / 4), q = at((j + 1) / 4), w = L * 0.34 * (1 - j / 4 * 0.72), m = at((j + 0.75) / 4);
        for (const s of [-1, 1]) { const tip = [m[0] + side[0] * w * s, m[1] - w * 0.3, m[2] + side[2] * w * s], n = norm([side[0] * s * 0.4 + ca * 0.3, 0.8, side[2] * s * 0.4 + sa * 0.3]); tri(d, p, tip, q, n, n, n, green); } }
    }
  }
});
/* a leaf: a small pointed quad */
function leaf(d, p, size, a, tilt, col, n) {
  const u = [Math.cos(a) * size, Math.sin(tilt) * size * 0.6, Math.sin(a) * size], v = [-Math.sin(a) * size * 0.45, size * 0.12, Math.cos(a) * size * 0.45];
  const q = (i, j) => [p[0] + u[0] * i + v[0] * j, p[1] + u[1] * i + v[1] * j, p[2] + u[2] * i + v[2] * j];
  tri(d, q(-1, 0), q(0, 1), q(1, 0), n, n, n, col); tri(d, q(-1, 0), q(1, 0), q(0, -1), n, n, n, col);
}
function clump(d, c, r, count, size, cols, seed) {
  for (let i = 0; i < count; i++) { const a = rnd(seed, i) * 6.283, b = Math.acos(2 * rnd(i, seed + 3) - 1), k = 0.55 + rnd(i + 9, seed) * 0.5;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    leaf(d, [c[0] + n[0] * r * k, c[1] + n[1] * r * k * 0.8, c[2] + n[2] * r * k], size * (0.7 + rnd(i, i) * 0.6), a * 3, b, hex(cols[i % cols.length]), norm([n[0], n[1] + 0.5, n[2]])); }
}
const leafyMesh = built(d => {
  const bark = hex('#6a472c');
  tube(d, [0, -0.3, 0], [0.1, 1.9, 0], 0.26, 0.16, bark, 10, false);
  for (const [x, y, z] of [[0.9, 3, 0.2], [-0.8, 2.8, -0.4], [0.1, 3.5, 0.6], [-0.2, 3.9, -0.3], [0.5, 2.7, -0.8]]) { tube(d, [0.1, 1.8, 0], [x * 0.8, y - 0.3, z * 0.8], 0.11, 0.04, bark, 7, false); clump(d, [x, y, z], 1.0, 210, 0.19, ['#5f8f2a', '#74a832', '#4a7524', '#8cb83c'], x * 10 + 20); }
});
const bushMesh = built(d => { for (const [x, y, z, r] of [[0, 0.35, 0, 0.6], [0.5, 0.25, 0.2, 0.42], [-0.45, 0.22, -0.2, 0.4]]) clump(d, [x, y, z], r, 150, 0.11, ['#3f6e22', '#56872c', '#6d9c34'], r * 50 + x * 7); });
/* a tuft of grass; some carry a flower */
const tuft = flower => built(d => {
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 0.03 + rnd(i, 2) * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.2 + rnd(i, 5) * 0.3, lean = 0.1 + rnd(5, i) * 0.16, w = 0.022;
    const dx = Math.cos(a) * lean, dz = Math.sin(a) * lean, side = [-Math.sin(a) * w, 0, Math.cos(a) * w], col = hex(['#6f9a2a', '#89b034', '#5a8222', '#a3b93c'][i % 4]), n = norm([dx, 1, dz]);
    const b0 = [x - side[0], 0, z - side[2]], b1 = [x + side[0], 0, z + side[2]], m0 = [x + dx * 0.4 - side[0] * 0.7, h * 0.65, z + dz * 0.4 - side[2] * 0.7], m1 = [x + dx * 0.4 + side[0] * 0.7, h * 0.65, z + dz * 0.4 + side[2] * 0.7], tip = [x + dx, h, z + dz];
    tri(d, b0, b1, m1, n, n, n, col); tri(d, b0, m1, m0, n, n, n, col); tri(d, m0, m1, tip, n, n, n, col);
  }
  if (flower) for (let i = 0; i < 3; i++) { const x = Math.cos(i * 2.1) * 0.13, z = Math.sin(i * 2.1) * 0.13, y = 0.34 + i * 0.05; tube(d, [x, 0, z], [x, y, z], 0.006, 0.006, hex('#5a8222'), 5, false); for (let p = 0; p < 6; p++) leaf(d, [x + Math.cos(p * 1.047) * 0.034, y, z + Math.sin(p * 1.047) * 0.034], 0.03, p * 1.047, 0, hex(flower), [0, 1, 0]); ball(d, [x, y + 0.008, z], 0.016, hex('#e8a414'), 6); }
});
const grassMesh = tuft(null), daisyMesh = tuft('#f2f0e6'), yellowMesh = tuft('#f2c21c');
/* a boulder: broken, faceted stone */
const rockMesh = built(d => {
  const seg = 34, H = 18, col = [1, 1, 1];
  const at = (i, j) => { const a = (i % seg) / seg * 6.2832, b = j / H * 3.1416, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const k = 0.72 + S.noise(n[0] * 2.1 + 7, n[1] * 2.1 + n[2] * 1.3) * 0.5 + S.noise(n[2] * 5.3 + 3, n[0] * 4.1 + n[1] * 3) * 0.17;
    return [n[0] * 1.15 * k, 0.4 + n[1] * 0.82 * k, n[2] * k]; };
  for (let i = 0; i < seg; i++) for (let j = 0; j < H; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i + 1, j + 1), t = at(i, j + 1);
    for (const [a, b, c] of [[p, q, r], [p, r, t]]) { let n = norm(cross(sub(b, a), sub(c, a))); if (dot(n, [a[0] + b[0] + c[0], a[1] + b[1] + c[1] - 1.2, a[2] + b[2] + c[2]]) < 0) n = n.map(v => -v); tri(d, a, b, c, n, n, n, col); } }
});

/* ---------- our goofy people: big heads, googly eyes, noodle arms ---------- */
const SUITS = ['#d9402f', '#2f76d6', '#4da03c', '#e8a91c'].map(hex), SKINS = ['#f0b48a', '#b9774e', '#f6c6a0', '#d99b70'].map(hex);
const INK = hex('#171722'), WHITE = hex('#f4f2ea'), GOLD = hex('#ffc62e'), WOOD = hex('#7a4a22'), LEATHER = hex('#5b3a22');
const PARTS = SUITS.map((col, who) => {
  const skin = SKINS[who], dark = col.map(v => v * 0.55);
  return {
    body: built(d => { ball(d, [0, 0.82, 0], [0.42, 0.5, 0.38], col, 30); tube(d, [0, 0.615, 0], [0, 0.66, 0], 0.385, 0.398, LEATHER, 30, false); box(d, [0, 0.638, 0.392], [0.07, 0.045, 0.014], GOLD);
      for (const y of [0.82, 0.98]) ball(d, [0, y, 0.385 - (y - 0.82) * 0.22], [0.04, 0.04, 0.022], WHITE, 10);
      tube(d, [-0.17, 1.17, 0.14], [0.17, 1.17, 0.14], 0.11, 0.11, dark, 16); tube(d, [0.1, 1.15, 0.24], [0.17, 0.82, 0.39], 0.07, 0.085, dark, 12);
      for (const s of [-1, 1]) tube(d, [s * 0.22, 1.18, 0.16], [s * 0.29, 0.75, 0.29], 0.032, 0.032, LEATHER, 8, false); }),
    head: built(d => {
      ball(d, [0, 0, 0], [0.56, 0.53, 0.52], skin, 36);
      ball(d, [0, 0.29, -0.03], [0.58, 0.38, 0.555], dark, 36); tube(d, [0, 0.27, -0.02], [0, 0.37, -0.02], 0.578, 0.56, col, 36, false);
      ball(d, [0, 0.7, -0.05], 0.15, col, 16, 0.3);
      for (const s of [-1, 1]) { ball(d, [s * 0.555, -0.04, 0], [0.09, 0.14, 0.09], skin, 14); ball(d, [s * 0.33, -0.17, 0.405], [0.1, 0.065, 0.045], skin.map((v, i) => v * [1.05, 0.62, 0.62][i]), 12); }
      ball(d, [0, -0.09, 0.53], [0.13, 0.11, 0.13], skin.map((v, i) => v * [0.95, 0.68, 0.66][i]), 18);
    }),
    limbArm: built(d => { tube(d, [0, 0, 0], [0, -0.44, 0], 0.125, 0.092, col, 14); tube(d, [0, -0.41, 0], [0, -0.48, 0], 0.11, 0.11, dark, 14, false); ball(d, [0, -0.56, 0], [0.14, 0.15, 0.13], LEATHER, 16); ball(d, [0.09, -0.52, 0.06], 0.06, LEATHER, 10); }),
    limbLeg: built(d => { tube(d, [0, 0, 0], [0, -0.3, 0], 0.15, 0.12, hex('#4a3b2a'), 14); ball(d, [0, -0.37, 0.08], [0.17, 0.12, 0.27], LEATHER, 18); ball(d, [0, -0.44, 0.08], [0.175, 0.045, 0.28], INK, 16); }),
    bag: built(d => { ball(d, [0, 0, 0], [0.36, 0.42, 0.28], WOOD, 20); ball(d, [0, -0.08, -0.22], [0.2, 0.18, 0.1], LEATHER, 14); tube(d, [-0.2, 0.34, 0], [0.2, 0.34, 0], 0.09, 0.09, hex('#8a8250'), 14); })
  };
});
const clerkParts = PARTS[3];
const eyeMesh = built(d => ball(d, [0, 0, 0], 0.17, WHITE, 24)), pupilMesh = built(d => { ball(d, [0, 0, 0], 0.075, INK, 14); ball(d, [0.025, 0.028, 0.065], 0.022, [3, 3, 3], 8); });
const mouthMesh = built(d => { ball(d, [0, 0, 0], [0.17, 0.13, 0.07], INK, 18); ball(d, [0, -0.06, 0.03], [0.1, 0.06, 0.06], hex('#e05a6a'), 14); box(d, [-0.045, 0.085, 0.055], [0.038, 0.045, 0.015], WHITE); box(d, [0.045, 0.085, 0.055], [0.038, 0.045, 0.015], WHITE); });
const sledMesh = built(d => {
  box(d, [0, 0.22, 0], [0.5, 0.05, 0.8], hex('#c9862f')); for (const x of [-0.3, 0, 0.3]) box(d, [x, 0.28, 0], [0.09, 0.02, 0.78], hex('#e0a44a'));
  for (const s of [-1, 1]) { tube(d, [s * 0.42, 0.04, -0.85], [s * 0.42, 0.04, 0.8], 0.05, 0.05, hex('#c4232a'), 8); tube(d, [s * 0.42, 0.04, 0.8], [s * 0.34, 0.38, 1.05], 0.05, 0.04, hex('#c4232a'), 8); }
  tube(d, [-0.34, 0.38, 1.05], [0.34, 0.38, 1.05], 0.045, 0.045, WOOD, 8);
});
const lootMesh = [
  built(d => { tube(d, [0, 0, 0], [0, 0.45, 0], 0.2, 0.2, hex('#b8bcc8'), 14, false); ball(d, [0, 0.45, 0], [0.2, 0.03, 0.2], hex('#8d92a0'), 14); tube(d, [0, 0.12, 0], [0, 0.32, 0], 0.207, 0.207, hex('#d0342c'), 14, false); }),
  built(d => { const Y = hex('#ffd21f'); ball(d, [0, 0.22, 0], [0.32, 0.24, 0.4], Y); ball(d, [0, 0.55, 0.2], 0.22, Y); ball(d, [0, 0.52, 0.45], [0.13, 0.06, 0.13], hex('#ff7a1a')); for (const s of [-1, 1]) ball(d, [s * 0.11, 0.62, 0.38], 0.04, INK, 8); }),
  built(d => { const C = hex('#35d8e8'), N = 6, p = i => [Math.cos(i / N * 6.28) * 0.34, 0.42, Math.sin(i / N * 6.28) * 0.34]; for (let i = 0; i < N; i++) for (const tip of [[0, 0.95, 0], [0, 0.02, 0]]) { const a = p(i), b = p(i + 1), m = norm([(a[0] + b[0]) / 2, tip[1] > 0.5 ? 0.3 : -0.3, (a[2] + b[2]) / 2]); tri(d, a, b, tip, m, m, m, C); } }),
  built(d => { box(d, [0, 0.08, 0], [0.34, 0.08, 0.34], GOLD); tube(d, [0, 0.16, 0], [0, 0.66, 0], 0.22, 0.13, GOLD); ball(d, [0, 0.9, 0], 0.24, GOLD); for (const s of [-1, 1]) tube(d, [s * 0.14, 0.55, 0], [s * 0.42, 0.95, 0], 0.07, 0.05, GOLD, 8); }),
  built(d => { tube(d, [0, 0, 0], [0, 0.42, 0], 0.28, 0.4, GOLD, 18, false); ball(d, [0, 0.45, 0.08], [0.48, 0.11, 0.55], GOLD, 20); box(d, [0, 0.85, -0.42], [0.42, 0.4, 0.14], GOLD); ball(d, [0, 0.54, 0.1], [0.3, 0.02, 0.36], hex('#7a5608'), 18); })
];
/* camp: the lodge, the stall and the lift */
const campMesh = built(d => {
  const LOG = hex('#8a5128'), DARK = hex('#3f2412'), RED = hex('#a5262b');
  box(d, [-17, 2.2, 2], [4, 2.2, 4.5], LOG); for (let i = 0; i < 8; i++) tube(d, [-12.9, 0.3 + i * 0.55, -2.6], [-12.9, 0.3 + i * 0.55, 6.6], 0.27, 0.27, LOG, 10);
  for (const s of [-1, 1]) { const n = norm([s * 0.6, 1, 0]); const e = [-17 + s * 4.9, 4.1, -3.2], f = [-17 + s * 4.9, 4.1, 7.2], g = [-17, 7.2, 7.2], h = [-17, 7.2, -3.2]; tri(d, e, f, g, n, n, n, RED); tri(d, e, g, h, n, n, n, RED);
    const up = v => [v[0], v[1] + 0.35, v[2]], mid = (a, b) => a.map((v, i) => v + (b[i] - v) * 0.35); tri(d, up(mid(e, h)), up(mid(f, g)), up(g), n, n, n, hex('#7a8a3a')); tri(d, up(mid(e, h)), up(g), up(h), n, n, n, hex('#7a8a3a')); }
  box(d, [-12.75, 1.2, 2], [0.1, 1.2, 0.8], DARK); for (const z of [-0.8, 4.8]) box(d, [-12.7, 2.2, z], [0.08, 0.6, 0.6], hex('#ffd98a'));
  /* stall with a striped awning */
  box(d, [-7.5, 0.55, -3], [1.8, 0.55, 0.7], LOG); box(d, [-7.5, 1.14, -3], [2, 0.07, 0.9], DARK);
  for (const x of [-9.3, -5.7]) tube(d, [x, 0, -3.6], [x, 3, -3.6], 0.11, 0.11, DARK, 8);
  for (let i = 0; i < 9; i++) box(d, [-9.45 + i * 0.49, 3.05, -3.1], [0.245, 0.07, 1.1], i % 2 ? WHITE : hex('#e0332f'));
  for (let i = 0; i < 14; i++) tube(d, [-8.6 + (i % 5) * 0.22, 1.24 + (i / 5 | 0) * 0.07, -2.8], [-8.6 + (i % 5) * 0.22, 1.29 + (i / 5 | 0) * 0.07, -2.8], 0.13, 0.13, GOLD, 10);
  /* the lift: towers, cable and a red cabin */
  for (const z of [-4, -13]) { tube(d, [13, 0, z], [13, 6, z], 0.22, 0.16, DARK, 10); box(d, [13, 6, z], [0.9, 0.12, 0.2], DARK); }
  tube(d, [12.4, 6.1, 4], [12.4, 30, -70], 0.05, 0.05, INK, 6);
  box(d, [11.9, 1.5, -2], [1.3, 1.15, 1.2], hex('#d8322c')); box(d, [11.9, 1.85, -2], [1.34, 0.5, 0.95], hex('#9fd4ff')); box(d, [11.9, 2.75, -2], [1.45, 0.12, 1.35], WHITE); tube(d, [11.9, 2.8, -2], [12.4, 6.2, -2], 0.08, 0.08, DARK, 8);
  /* a camp fire */
  for (let i = 0; i < 5; i++) { const a = i * 1.257; tube(d, [6 + Math.cos(a) * 0.9, 0.12, 2 + Math.sin(a) * 0.9], [6, 0.35, 2], 0.14, 0.1, DARK, 8); }
});
const flameMesh = built(d => { tube(d, [0, 0, 0], [0, 1.3, 0], 0.42, 0.01, hex('#ff7a12'), 12); tube(d, [0, 0, 0.1], [0, 0.8, 0.1], 0.3, 0.01, hex('#ffd24a'), 12); });

/* ---------- the land, rebuilt when you change mountain ---------- */
let terrain = null, water = null, inst = null, builtStamp = 0;
function planted(mesh, list, mat, wind, casts) {
  const data = new Float32Array(list.flatMap(o => [o.x, S.height(o.x, o.z) - (o.sink ?? 0.12), o.z, o.s])), vao = gl.createVertexArray(), ib = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); }
  gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null); return { vao, ib, n: mesh.n, count: list.length, mat, wind, casts };
}
function buildLand(G) {
  if (terrain) { gl.deleteBuffer(terrain.buf); gl.deleteVertexArray(terrain.vao); for (const i of inst) { gl.deleteBuffer(i.ib); gl.deleteVertexArray(i.vao); } }
  const top = S.PEAKS[G.peak].top, d = [], cell = 1.6, x0 = -88, x1 = 88, z0 = -(top + 110), z1 = 60, nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell);
  const P = [], N = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cell, z = z0 + j * cell; P.push([x, S.height(x, z), z]); N.push(norm([S.height(x - 0.8, z) - S.height(x + 0.8, z), 1.6, S.height(x, z - 0.8) - S.height(x, z + 0.8)])); }
  const col = [1, 1, 1];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; tri(d, P[a], P[c], P[b], N[a], N[c], N[b], col); tri(d, P[b], P[c], P[e], N[b], N[c], N[e], col); }
  terrain = makeMesh(d);
  const w = [], W = S.WATER; tri(w, [-60, W, -31], [60, W, -31], [60, W, -17], [0, 1, 0], [0, 1, 0], [0, 1, 0], col); tri(w, [-60, W, -31], [60, W, -17], [-60, W, -17], [0, 1, 0], [0, 1, 0], [0, 1, 0], col);
  if (!water) water = makeMesh(w);
  /* greenery: firs and broad trees, then bushes and thick grass everywhere feet do not wear it away */
  const firs = [], leafy = [], bushes = [], grass = [], daisies = [], yellows = [];
  G.world.trees.forEach((o, i) => (i % 3 === 0 && -o.z < 140 ? leafy : firs).push(o));
  let seed = 9 + G.peak; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const track = (x, z) => Math.abs(x - S.path(z)), wetAt = z => -z > 18 && -z < 30, camp = (x, z) => -z < 16 && -z > -8 && x > -20 && x < 16;
  for (let i = 0; i < 26000; i++) {
    const u = -30 + R() * R() * (top + 40), z = -u, x = S.path(z) + (R() - 0.5) * 70;
    if (wetAt(z) || (camp(x, z) && R() < 0.93) || (u > 30 && track(x, z) < 2 + R() * 2.5)) continue;
    if (S.noise(x * 0.16 + 3, z * 0.16) > 0.66) continue;          /* bare mud */
    const o = { x, z, s: 0.7 + R() * 0.8, sink: 0.04 }, k = R(); (k < 0.05 ? daisies : k < 0.09 ? yellows : grass).push(o);
  }
  for (let i = 0; i < top * 2.2; i++) { const u = -28 + R() * (top + 30), z = -u, x = S.path(z) + (R() - 0.5) * 66; if (!wetAt(z) && !camp(x, z) && track(x, z) > 6) bushes.push({ x, z, s: 0.6 + R() * 0.8 }); }
  inst = [planted(pineMesh, firs, 4, 0.006, true), planted(leafyMesh, leafy, 6, 0.008, true), planted(rockMesh, G.world.rocks, 3, 0, true), planted(bushMesh, bushes, 6, 0.03, true),
    planted(grassMesh, grass, 6, 0.16, false), planted(daisyMesh, daisies, 6, 0.14, false), planted(yellowMesh, yellows, 6, 0.14, false)];
  builtStamp = G.stamp;
}

/* ---------- shadows, and the picture before it is finished ---------- */
const SM = 2048, shadowTex = gl.createTexture(), shadowFb = gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
const hdr = !!gl.getExtension('EXT_color_buffer_float'), FMT = hdr ? gl.RGBA16F : gl.RGBA8, samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
let target = null;
function sized(W, H) {
  if (target && target.W === W && target.H === H) return target;
  if (target) { gl.deleteFramebuffer(target.ms); gl.deleteFramebuffer(target.fb); gl.deleteTexture(target.color); gl.deleteTexture(target.depth); target.rb.forEach(r => gl.deleteRenderbuffer(r)); }
  const ms = gl.createFramebuffer(), rb = [FMT, gl.DEPTH_COMPONENT24].map((f, i) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); return r; });
  const tex = (f, filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, W, H); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const color = tex(FMT, gl.LINEAR), depth = tex(gl.DEPTH_COMPONENT24, gl.NEAREST), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  return target = { W, H, ms, fb, rb, color, depth };
}
const SUN = norm([-0.6, 0.46, 0.32]);

/* ---------- drawing people ---------- */
const eyes = new Map();          /* googly pupils swing on a spring */
function person(out, c, G, dt, own) {
  const P = PARTS[c.col], sp = Math.hypot(c.vx, c.vz), k = c.walk * 2.6, run = c.ground && !c.sled && c.tumble <= 0 ? Math.min(1, sp / 6) : 0, air = !c.ground && c.tumble <= 0;
  let e = eyes.get(c); if (!e) eyes.set(c, e = { x: 0, y: 0, vx: 0, vy: 0, vx0: 0, vz0: 0 });
  const ax = c.vx - e.vx0, az = c.vz - e.vz0; e.vx0 = c.vx; e.vz0 = c.vz;
  e.vx += (-e.x * 140 - e.vx * 5) * dt + (ax * Math.cos(c.yaw) - az * Math.sin(c.yaw)) * -0.012 + Math.sin(G.t * 9 + c.col) * run * 0.02;
  e.vy += (-e.y * 140 - e.vy * 5) * dt - 0.004 + (c.vy || 0) * -0.0009 + Math.abs(Math.cos(k)) * run * 0.012;
  e.x = Math.max(-0.07, Math.min(0.07, e.x + e.vx * dt * 4)); e.y = Math.max(-0.07, Math.min(0.07, e.y + e.vy * dt * 4));
  const bob = Math.abs(Math.sin(k)) * 0.14 * run, squash = 1 + Math.sin(k * 2) * 0.07 * run + Math.sin(G.t * 2.4 + c.col * 2) * 0.015;
  let root = chain(T(c.x, c.y + bob, c.z), RY(c.yaw));
  if (c.tumble > 0) root = chain(root, T(0, 0.8, 0), RX(c.spin), RZ(Math.sin(c.spin * 0.7) * 0.8), T(0, -0.8, 0));
  /* follow the lie of the land: how steeply it climbs ahead of you, and across you */
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), on = c.ground && c.climb <= 0;
  const ahead = on ? Math.atan((S.height(c.x + fx * 0.7, c.z + fz * 0.7) - S.height(c.x - fx * 0.7, c.z - fz * 0.7)) / 1.4) : c.climb > 0 ? 0.9 : Math.atan((c.vy || 0) / Math.max(8, sp)) * 0.6;
  const across = on ? Math.atan((S.height(c.x + fz * 0.7, c.z - fx * 0.7) - S.height(c.x - fz * 0.7, c.z + fx * 0.7)) / 1.4) : 0;
  e.tp = (e.tp || 0) + (Math.max(-0.75, Math.min(0.95, ahead)) - (e.tp || 0)) * Math.min(1, dt * 10); e.tr = (e.tr || 0) + (Math.max(-0.6, Math.min(0.6, across)) - (e.tr || 0)) * Math.min(1, dt * 10);
  if (c.sled && c.tumble <= 0) root = chain(T(c.x, c.y + 0.05, c.z), RY(c.yaw), RX(-e.tp), RZ(e.tr - (c.lean || 0) * 0.22));          /* the sled lies flat on the slope */
  else if (c.tumble <= 0) root = chain(root, RX(run * 0.18 + e.tp * (c.climb > 0 ? 0.7 : e.tp > 0 ? 1.15 : 0.8)), RZ(Math.sin(k) * 0.12 * run + e.tr * 0.25));          /* lean into the hill, lean back going down */
  if (c.sled) { out.push([sledMesh, root]); root = chain(root, T(0, 0.04, -0.15), RX(-0.28)); }
  const torso = chain(root, Sc(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)));
  if (!own) out.push([P.body, torso, 0, 2]);
  const head = chain(root, T(0, 1.55 * squash, 0.02), RZ(Math.sin(k) * -0.16 * run + Math.sin(G.t * 1.7 + c.col) * 0.05), RX(-run * 0.12 + (c.sled ? 0.2 : 0)));
  if (!own) out.push([P.head, head, 0, 5]);
  const scared = c.tumble > 0 || (G.wave !== null && !c.done);
  if (!own) for (const s of [-1, 1]) { const eye = chain(head, T(s * 0.21, 0.06, 0.46), Sc(scared ? 1.3 : 1)); out.push([eyeMesh, eye, 0.12], [pupilMesh, chain(eye, T(e.x, e.y, 0.14), Sc(scared ? 0.7 : 1))]); }
  const open = scared ? 1.25 + Math.sin(G.t * 30) * 0.2 : c.say ? 0.9 + Math.abs(Math.sin(G.t * 16)) * 0.5 : sp > 4 ? 0.8 : 0.35;
  if (!own) out.push([mouthMesh, chain(head, T(0, -0.29, 0.46), Sc(scared ? 1.15 : 1, open, 1))]);
  for (const s of [-1, 1]) {
    const flail = scared && !c.sled && !own, raise = flail ? 2.5 + Math.sin(G.t * 17 + s) * 0.7 : c.sled ? 2.3 + Math.sin(G.t * 12 + s * 2) * 0.35 : air ? 2.6 : 0.3 + run * 0.5 + Math.sin(k * 2) * 0.2 * run;
    const climbing = c.climb > 0 && !own, reach = Math.sin(c.walk * 2.4) * s, party = G.menu && (s > 0 || c.col === 0) ? 2.3 + Math.sin(G.t * 6 + c.col * 2 + s) * 0.5 : 0;
    out.push([P.limbArm, chain(root, T(s * 0.4, 1.08, 0), RZ(s * (party || (climbing ? 2.55 + reach * 0.45 : raise))), RX(c.sled || air || flail ? 0 : climbing ? -0.5 : own ? -0.9 - Math.sin(k) * s * 0.5 * run : -Math.sin(k) * s * 1.1 * run)), 0, 2]);
    out.push([P.limbLeg, chain(root, T(s * 0.19, 0.46, 0), RX(c.sled ? -1.35 : air ? -0.5 * s : Math.sin(k) * s * 0.9 * run), RZ(c.tumble > 0 ? s * 0.8 : 0)), 0, 2]);
  }
  if (c.bag.length && !own) { const n = S.size(c), grow = 0.75 + n * 0.09; out.push([P.bag, chain(torso, T(0, 0.9, -0.34 - grow * 0.16), RZ(Math.sin(k) * 0.12 * run), Sc(grow)), 0, 2]); c.bag.forEach((type, i) => out.push([lootMesh[type], chain(torso, T((i % 2 ? 1 : -1) * 0.16 * (i > 0), 1.05 + grow * 0.28 + i * 0.07, -0.34 - grow * 0.18), RZ(Math.sin(i * 2.3) * 0.5), Sc(0.55))])); }
}
/* ---------- the bigfoot: huge, hunched, shaggy, red-eyed, long claws ---------- */
function fur(d, c, r, count, len, cols, seed) {
  for (let i = 0; i < count; i++) {
    const a = rnd(seed, i) * 6.283, b = Math.acos(2 * rnd(i, seed + 5) - 1), n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const p = [c[0] + n[0] * r[0] * 0.96, c[1] + n[1] * r[1] * 0.96, c[2] + n[2] * r[2] * 0.96], nn = norm(n.map((v, k) => v / r[k]));
    const side = norm(cross(nn, [0.2, 1, 0.1])), w = len * 0.2, tip = [p[0] + nn[0] * len * 0.45, p[1] + nn[1] * len * 0.45 - len * (0.6 + rnd(i, i) * 0.6), p[2] + nn[2] * len * 0.45];
    tri(d, [p[0] - side[0] * w, p[1] - side[1] * w, p[2] - side[2] * w], [p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w], tip, nn, nn, nn, hex(cols[i % cols.length]));
  }
}
const FUR = ['#4a2f1c', '#6b4528', '#33200f', '#85603a'], HIDE = hex('#2a1b12'), BONE = hex('#cdbf9a'), BLOOD = hex('#4a0c0a');
const mass = (d, c, r, seg, count, len, seed) => { ball(d, c, r, HIDE, seg, 0.12); fur(d, c, r, count, len, FUR, seed); };
const bigfootMesh = {
  body: built(d => {
    mass(d, [0, 2.0, -0.05], [0.95, 0.9, 0.75], 26, 700, 0.42, 3); mass(d, [0, 2.85, -0.2], [1.45, 0.95, 0.9], 30, 1300, 0.55, 7); mass(d, [0, 3.45, -0.35], [1.05, 0.62, 0.75], 22, 500, 0.5, 11);
    mass(d, [0, 3.38, 0.45], [0.55, 0.55, 0.5], 22, 380, 0.3, 13);          /* the head sunk low between the shoulders */
    ball(d, [0, 3.58, 0.82], [0.48, 0.13, 0.22], HIDE, 16);          /* a heavy brow */
    ball(d, [0, 3.3, 0.86], [0.36, 0.3, 0.16], hex('#2b1d18'), 16);
    ball(d, [0, 3.34, 1.02], [0.14, 0.11, 0.09], HIDE, 12);
    ball(d, [0, 3.02, 0.92], [0.34, 0.24, 0.14], BLOOD, 18);          /* jaws open */
    ball(d, [0, 2.8, 0.88], [0.34, 0.11, 0.2], HIDE, 14);
    for (const x of [-0.22, -0.11, 0.01, 0.13, 0.23]) { const big = Math.abs(x) > 0.18; tube(d, [x, 3.19, 1.02], [x * 0.95, 3.19 - (big ? 0.24 : 0.11), 1.07], big ? 0.042 : 0.028, 0.002, BONE, 8, false); tube(d, [x * 0.9, 2.86, 1.04], [x * 0.9, 2.86 + (big ? 0.19 : 0.08), 1.08], big ? 0.036 : 0.024, 0.002, BONE, 8, false); }
  }),
  eyes: built(d => { for (const s of [-1, 1]) ball(d, [s * 0.19, 3.47, 0.94], [0.075, 0.05, 0.05], [9, 0.35, 0.1], 10); }),
  arm: built(d => {
    mass(d, [0, -0.45, 0], [0.48, 0.7, 0.48], 16, 320, 0.42, 17); mass(d, [0.05, -1.45, 0.14], [0.36, 0.7, 0.36], 16, 280, 0.4, 19); mass(d, [0.08, -2.2, 0.3], [0.42, 0.5, 0.42], 14, 220, 0.34, 23);
    ball(d, [0.08, -2.62, 0.4], [0.36, 0.28, 0.34], HIDE, 14); for (let i = 0; i < 4; i++) { const x = -0.14 + i * 0.15; tube(d, [x, -2.75, 0.55], [x * 1.3, -2.98, 0.72], 0.085, 0.05, HIDE, 8); tube(d, [x * 1.3, -2.98, 0.72], [x * 1.4, -3.24, 0.66], 0.048, 0.003, BONE, 7, false); }
  }),
  leg: built(d => { mass(d, [0, -0.4, 0], [0.5, 0.62, 0.52], 14, 260, 0.38, 29); mass(d, [0, -1.05, -0.05], [0.32, 0.55, 0.34], 12, 160, 0.34, 31); ball(d, [0, -1.55, 0.28], [0.44, 0.2, 0.72], HIDE, 16); })
};
const trapMesh = built(d => { const ROPE = hex('#b08a4a'), WOODD = hex('#4a3018'); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = (i + 1) / 18 * 6.283; tube(d, [Math.cos(a) * 1.2, 0.12, Math.sin(a) * 1.2], [Math.cos(b) * 1.2, 0.12, Math.sin(b) * 1.2], 0.07, 0.07, ROPE, 8, false); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047; tube(d, [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [Math.cos(a) * 1.05, 0.75, Math.sin(a) * 1.05], 0.1, 0.03, WOODD, 8); tube(d, [Math.cos(a) * 1.2, 0.12, Math.sin(a) * 1.2], [0, 0.06, 0], 0.035, 0.035, ROPE, 6, false); } });
const mudMesh = built(d => { for (let i = 0; i < 9; i++) ball(d, [(rnd(i, 1) - 0.5) * 4, 0.35 + rnd(i, 2) * 0.6, (rnd(i, 3) - 0.5) * 2.6], [1 + rnd(i, 4), 0.45 + rnd(i, 5) * 0.4, 0.9 + rnd(i, 6) * 0.6], hex(i % 3 ? '#3a2110' : '#5a3a1e'), 16, 0.5); });
function yeti(out, y, G) {
  const k = y.walk * 1.35, chasing = y.hunting, stuck = y.stuck > 0, close = chasing && y.dist < 7;
  const hunch = stuck ? 0.15 : chasing ? 0.34 : 0.14, breathe = Math.sin(G.t * (chasing ? 7 : 2)) * 0.025;
  const shudder = stuck ? Math.sin(G.t * 31) * 0.12 : 0;
  const base = chain(T(y.x + shudder, y.y + Math.abs(Math.sin(k)) * (chasing ? 0.3 : 0.14), y.z), RY(y.yaw), Sc(1.18), RZ(Math.sin(k) * 0.08 + shudder * 0.5));
  const upper = chain(base, T(0, 1.6, 0), RX(hunch + breathe), T(0, -1.6, 0));
  out.push([bigfootMesh.body, upper, 0, 2], [bigfootMesh.eyes, upper, 0.6]);
  const roaring = y.roar > 5.6 || close;
  for (const s of [-1, 1]) {
    const lift = stuck ? 1.9 + Math.sin(G.t * 19 + s * 2) * 0.9 : roaring ? 1.55 + Math.sin(G.t * 9 + s) * 0.25 : 0.22;
    const swing = stuck ? 0 : roaring ? -0.45 : chasing ? -0.35 - Math.sin(k) * s * 0.95 : -Math.sin(k) * s * 0.45 - 0.1;
    out.push([bigfootMesh.arm, chain(upper, T(s * 1.38, 3.15, -0.15), RZ(s * lift), RX(swing), Sc(s, 1, 1)), 0, 2]);
    out.push([bigfootMesh.leg, chain(base, T(s * 0.55, 1.68, -0.05), RX(stuck ? 0 : Math.sin(k) * s * (chasing ? 0.85 : 0.55))), 0, 2]);
  }
}

/* ---------- little flying things ---------- */
const parts = [], partBuf = gl.createBuffer(), partVao = gl.createVertexArray();
gl.bindVertexArray(partVao); gl.bindBuffer(gl.ARRAY_BUFFER, partBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null);
const puff = (x, y, z, n, spread, size, col, life, up = 2) => { for (let i = 0; i < n && parts.length < 700; i++) parts.push({ x: x + (Math.random() - 0.5) * 0.6, y: y + Math.random() * 0.4, z: z + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5) * spread, vy: Math.random() * up, vz: (Math.random() - 0.5) * spread, size: size * (0.6 + Math.random() * 0.8), col, life, t: life }); };

/* ---------- sound ---------- */
let ac = null, rumble = null;
function audio() {
  if (ac) { if (ac.state === 'suspended' && !muted) ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = (type, freq) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); return g; };
  rumble = { avalanche: noise('lowpass', 170), slide: noise('bandpass', 1400), wind: noise('lowpass', 500) };
  if (muted) ac.suspend();
}
function tone(f0, f1, dur, type = 'square', vol = 0.1, wob = 0) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  if (wob) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = wob; lg.gain.value = f0 * 0.12; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
}
const scream = loud => tone(520 + Math.random() * 300, 900 + Math.random() * 300, 0.6, 'sawtooth', 0.09 * loud, 14);

/* ---------- controls ---------- */
const keys = {}, pressed = {}, touch = matchMedia('(pointer: coarse)').matches;
let fp = false, roll = 0, dip = 0, heart = 0, held = false, yaw = Math.PI, pitch = -0.12, stick = null, drag = null;
if (touch) document.body.classList.add('touch');
addEventListener('keydown', e => { if (!e.repeat) pressed[e.code] = true; keys[e.code] = true; audio(); if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const lookBy = (dx, dy) => { yaw -= dx; pitch = Math.max(fp ? -1.25 : -0.75, Math.min(fp ? 1.1 : 0.35, pitch - dy)); };
canvas.addEventListener('pointerdown', e => {
  audio();
  if (e.pointerType === 'touch') { if (e.clientX < innerWidth * 0.45 && !stick) stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; else drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
  else if (document.pointerLockElement !== canvas) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.requestPointerLock?.()?.catch?.(() => {}); }
  else pressed.KeyE = true;
});
addEventListener('pointermove', e => {
  if (document.pointerLockElement === canvas) lookBy(e.movementX * 0.0025, e.movementY * 0.002);
  else if (drag && e.pointerId === drag.id) { lookBy((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004); drag.x = e.clientX; drag.y = e.clientY; }
  if (stick && e.pointerId === stick.id) { stick.x = Math.max(-1, Math.min(1, (e.clientX - stick.x0) / 50)); stick.y = Math.max(-1, Math.min(1, (e.clientY - stick.y0) / 50)); }
});
const lift = e => { if (stick && e.pointerId === stick.id) stick = null; if (drag && e.pointerId === drag.id) drag = null; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
for (const [id, code] of [['tJ', 'Space'], ['tS', 'KeyF'], ['tE', 'KeyE'], ['tT', 'KeyQ'], ['tV', 'KeyV']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); keys[code] = pressed[code] = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { keys[code] = false; }); }

/* ---------- the game and its screens ---------- */
let G = S.create(1 + (Math.random() * 1e6 | 0));
try { const s = JSON.parse(localStorage.getItem('snowbound')); if (s) { G.money = +s.money || 0; G.earned = +s.earned || 0; Object.assign(G.up, s.up); } } catch (e) { /* storage blocked */ }
const save = () => { try { localStorage.setItem('snowbound', JSON.stringify({ money: G.money, earned: G.earned, up: G.up })); } catch (e) { /* storage blocked */ } };
let msgT = 0, shake = 0, shopKey = '';
const msg = (text, secs = 2.5) => { $('msg').textContent = text; msgT = secs; };
/* ---------- the main menu ---------- */
let muted = false, sure = 0;
try { muted = localStorage.getItem('mud_mute') === '1'; } catch (e) { /* storage blocked */ }
function setMenu(on) {
  G.menu = on; document.body.classList.toggle('menu', on); $('how').style.display = 'none'; $('msg').textContent = ''; shopKey = ''; camPos = null; sure = 0; $('home').textContent = 'MENU';
  if (on && document.pointerLockElement) document.exitPointerLock();
  if (!on) { yaw = Math.PI; pitch = -0.12; }
}
const soundLabel = () => { $('mSound').textContent = muted ? 'SOUND: OFF' : 'SOUND: ON'; };
$('mPlay').onclick = () => { audio(); setMenu(false); };
$('mHow').onclick = () => { $('how').style.display = $('how').style.display === 'block' ? 'none' : 'block'; };
$('mSound').onclick = () => { audio(); muted = !muted; try { localStorage.setItem('mud_mute', muted ? '1' : '0'); } catch (e) { /* storage blocked */ } if (ac) { if (muted) ac.suspend(); else ac.resume(); } soundLabel(); };
$('home').onclick = e => {
  e.currentTarget.blur();
  if (G.phase !== 'run') return setMenu(true);
  if (!sure) { sure = 1; $('home').textContent = 'QUIT THIS RUN?'; setTimeout(() => { sure = 0; $('home').textContent = 'MENU'; }, 2500); return; }
  S.quit(G); setMenu(true);
};
soundLabel();
const act = fn => { audio(); fn(); shopKey = ''; };
$('shop').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; act(() => { if (b.dataset.go) S.ride(G); else if (b.dataset.buy) { if (S.buy(G, +b.dataset.buy)) save(); } else if (b.dataset.peak) S.pickPeak(G, +b.dataset.peak); }); });
function shop() {
  const near = G.phase === 'camp' && !G.menu, el = $('shop'); el.style.display = near ? 'block' : 'none'; if (!near) return;
  const key = [G.money, G.earned, G.peak, ...Object.values(G.up)].join(); if (key === shopKey) return; shopKey = key;
  el.innerHTML = '<button id="go" data-go="1">CLIMB ▲</button><h3>MOUNTAIN</h3>' + S.PEAKS.map((p, i) => '<button data-peak="' + i + '" class="' + (i === G.peak ? 'on' : '') + '"' + (G.earned < p.need ? ' disabled' : '') + '><span>' + p.name + '</span><span>' + (G.earned < p.need ? 'earn $' + p.need : '') + '</span></button>').join('')
    + '<h3>SELLING CAMP SHOP</h3>' + S.SHOP.map((it, i) => { const lv = G.up[it.key], c = it.cost[lv]; return '<button data-buy="' + i + '"' + (c === undefined || G.money < c ? ' disabled' : '') + '><span>' + it.name + ' ' + '★'.repeat(lv) + '</span><span>' + (c === undefined ? 'MAX' : '$' + c) + '</span></button>'; }).join('');
}
function events() {
  for (const e of G.events.splice(0)) {
    const near = e.x === undefined ? 1 : Math.max(0.1, 1 - Math.hypot(e.x - G.you.x, e.z - G.you.z) / 50);
    if (e.k === 'grab') { tone(500 + e.type * 120, 1100 + e.type * 180, 0.14, 'triangle', e.you ? 0.14 : 0.05); puff(e.x, S.height(e.x, e.z) + 0.6, e.z, 10, 3, 0.16, [1, 0.85, 0.3], 0.7); if (e.you) msg('+$' + S.ITEMS[e.type].val + '  ' + S.ITEMS[e.type].name, 1.4); }
    else if (e.k === 'jump') { if (e.you) tone(200, 500, 0.15, 'sine', 0.08); }
    else if (e.k === 'yeti' || e.k === 'tree' || e.k === 'bump') { scream(near); tone(180, 50, 0.3, 'square', 0.14 * near); puff(e.x, e.y + 0.5, e.z, 26, 8, 0.5, [0.22, 0.13, 0.06], 0.9, 5); if (e.you) shake = 0.8; }
    else if (e.k === 'roar') { tone(120, 34, 1.8, 'sawtooth', 0.32 * near, 27); tone(83, 28, 2, 'square', 0.18 * near, 19); setTimeout(() => tone(300, 70, 0.9, 'sawtooth', 0.12 * near, 40), 120); shake = Math.max(shake, near * 0.7); }
    else if (e.k === 'maul') { if (e.you) { tone(60, 25, 0.9, 'sawtooth', 0.35, 30); shake = 1.6; $('dread').style.opacity = 1; } }
    else if (e.k === 'trapset') tone(400, 200, 0.2, 'square', 0.1);
    else if (e.k === 'trapped') { tone(800, 120, 0.4, 'square', 0.16); tone(100, 40, 1.4, 'sawtooth', 0.2, 30); msg('BIGFOOT TRAPPED!', 2); }
    else if (e.k === 'flow') tone(110, 50, 1.1, 'sawtooth', 0.14 * near, 9);
    else if (e.k === 'mud') { tone(150, 40, 0.5, 'square', 0.2 * near); puff(e.x, e.y + 0.5, e.z, 30, 8, 0.6, [0.2, 0.11, 0.05], 1, 5); if (e.you) shake = 1; }
    else if (e.k === 'land') { if (e.you) { dip = Math.min(0.55, e.hard * 0.035); shake = Math.max(shake, Math.min(0.7, e.hard * 0.04)); tone(120, 45, 0.22, 'sine', 0.3); } puff(e.x, e.y + 0.2, e.z, 16, 6, 0.55, [0.24, 0.14, 0.07], 0.7, 2); }
    else if (e.k === 'trick') { if (e.you) { msg(e.turns ? (e.turns > 1 ? e.turns * 360 + '! BOOST' : '360! BOOST') : 'AIR! BOOST', 1.2); tone(500, 1400, 0.3, 'triangle', 0.14); } }
    else if (e.k === 'avalanche') { msg('MUDSLIDE!!  SLED! (F)', 2.5); tone(90, 40, 1.4, 'sawtooth', 0.2); }
    else if (e.k === 'buried') { if (e.you) { scream(1); tone(120, 30, 1, 'square', 0.2); } }
    else if (e.k === 'home') { if (e.val) [0, 90, 180].forEach((d, i) => setTimeout(() => tone(600 + i * 200, 900 + i * 200, 0.12, 'square', 0.07), d)); }
    else if (e.k === 'ride') { tone(300, 700, 0.5, 'triangle', 0.1); yaw = Math.PI; pitch = -0.1; msg(S.PEAKS[G.peak].name + ': climb to the golden prize!', 3.5); }
    else if (e.k === 'buy') tone(700, 1400, 0.2, 'square', 0.1);
    else if (e.k === 'result') { const r = G.result; yaw = Math.PI; msg(r.buried ? 'BURIED! You lost your bag.' + (r.pals ? ' Friends made +$' + r.pals : '') : 'MADE IT! +$' + (r.sold + r.pals), 4); save(); shopKey = ''; }
  }
}
const says = $('says'), bubbles = new Map();
function hud(VP) {
  const me = G.you, run = G.phase === 'run';
  $('money').innerHTML = 'CAMP CASH <b>$' + G.money + '</b>';
  $('bag').innerHTML = run ? (G.wave === null ? '★ prize ' + Math.max(0, Math.round(S.PEAKS[G.peak].top - 10 + me.z)) + ' m up<br>' : '') + 'TRAPS ' + G.trapsLeft + '<br>' + 'BAG ' + '■'.repeat(S.size(me)) + '□'.repeat(Math.max(0, S.room(G) - S.size(me))) + '<br>$' + S.value(me) + ' · camp ' + Math.max(0, Math.round(-me.z - 14)) + ' m' : 'BASE CAMP';
  const w = $('wave'); w.style.display = run ? 'block' : 'none'; w.className = 'box' + (G.wave !== null ? ' go' : '');
  if (run) w.textContent = G.wave === null ? (G.timer > 30 ? 'Reach the summit prize' : 'MUDSLIDE IN ' + Math.ceil(G.timer)) : 'MUDSLIDE ' + Math.max(0, Math.round(G.wave + me.z)) + ' m BEHIND YOU';
  $('hint').textContent = touch ? (run ? 'left thumb moves · right side looks' : 'CLIMB to start') : run ? (me.sled ? 'A D steer · SPACE jump · A D in the air = spin · S brake · V view' : 'WASD climb · E grab · Q trap · SHIFT slide · SPACE jump · V first person') : 'click to look around · ENTER starts the climb · V first person';
  const live = new Set();
  for (const c of [me, ...G.pals]) {
    if (!c.say || c.done) continue; const y = c.y + (c.sled ? 2.2 : 2.7), p = [c.x, y, c.z], q = [0, 1, 2, 3].map(r => VP[r] * p[0] + VP[4 + r] * p[1] + VP[8 + r] * p[2] + VP[12 + r]); if (q[3] < 0.5) continue;
    let b = bubbles.get(c.col); if (!b) { b = document.createElement('div'); b.className = 'say'; says.appendChild(b); bubbles.set(c.col, b); }
    b.textContent = (c.bot ? c.name + ': ' : '') + c.say; b.style.left = (q[0] / q[3] * 0.5 + 0.5) * innerWidth + 'px'; b.style.top = (0.5 - q[1] / q[3] * 0.5) * innerHeight + 'px'; b.style.display = 'block'; live.add(c.col);
  }
  for (const [k, b] of bubbles) if (!live.has(k)) b.style.display = 'none';
}

/* ---------- a frame ---------- */
let last = 0, camPos = null, scale = 1, slow = 0;
function frame(dt) {
  const me = G.you;
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  if (stick) { mx = stick.x; my = -stick.y; }
  const f = [Math.sin(yaw), Math.cos(yaw)], r = [-f[1], f[0]];
  let ix = f[0] * my + r[0] * mx, iz = f[1] * my + r[1] * mx; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const brake = me.sled && my < -0.5; if (brake) { ix = 0; iz = 0; }
  if (G.menu) { if (pressed.Enter) setMenu(false); for (const k in pressed) delete pressed[k]; mx = my = ix = iz = 0; }
  else if (pressed.Escape) $('home').click();
  else if (pressed.Enter && G.phase === 'camp') { S.ride(G); shopKey = ''; }
  if (pressed.KeyV) { fp = !fp; pitch = fp ? 0.1 : -0.2; }
  const holding = keys.ShiftLeft || keys.ShiftRight || keys.KeyC; let toggle = pressed.KeyF;
  if (holding && !me.sled && !held && G.phase === 'run') { toggle = true; held = true; } else if (!holding && held) { if (me.sled) toggle = true; held = false; }
  S.step(G, { x: ix, z: iz, jump: pressed.Space, sled: toggle, grab: pressed.KeyE || keys.KeyE, brake, trap: pressed.KeyQ, trick: me.sled && !me.ground ? -mx : 0 }, dt);
  for (const k in pressed) delete pressed[k];
  events();
  const now = G.you;
  /* sledding: the camera swings round behind you */
  if (now.sled && !drag && Math.hypot(now.vx, now.vz) > 4) { let d = Math.atan2(now.vx, now.vz) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 2.2); }
  if (builtStamp !== G.stamp) buildLand(G);
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
  shop();
  /* size */
  const dpr = Math.min(devicePixelRatio || 1, touch ? 1.25 : 1.6) * scale, W = Math.max(2, Math.round(innerWidth * dpr)), H = Math.max(2, Math.round(innerHeight * dpr));
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  /* camera */
  const sp = Math.hypot(now.vx, now.vz), dist = now.sled ? 5.6 : G.phase === 'camp' ? 5 : 6;
  roll += (((now.sled ? now.lean * 0.16 : 0)) - roll) * Math.min(1, dt * 6); dip *= Math.exp(-7 * dt);
  const dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  let at, cam;
  shake *= Math.exp(-5 * dt);
  if (G.wave !== null) shake = Math.max(shake, Math.max(0, 0.35 - (G.wave + now.z) * 0.006));
  if (now.sled && now.ground && sp > 14) shake = Math.max(shake, (sp - 14) * 0.006);
  if (fp) {
    const bob = now.ground && !now.sled ? Math.abs(Math.sin(now.walk * 2.6)) * 0.07 * Math.min(1, sp / 6) : 0;
    const eye = [now.x + Math.sin(yaw) * 0.25, now.y + (now.sled ? 1.3 : 1.78) + bob - dip, now.z + Math.cos(yaw) * 0.25];
    cam = eye.map(v => v + (Math.random() - 0.5) * shake * 0.08); at = [cam[0] + dir[0], cam[1] + dir[1] - (now.tumble > 0 ? Math.sin(now.spin) : 0), cam[2] + dir[2]]; camPos = cam;
  } else {
    at = [now.x, now.y + (now.sled ? 1.1 : 1.45) - dip * 0.5, now.z];
    const eye = [at[0] - dir[0] * dist, at[1] - dir[1] * dist + (now.sled ? 0.35 : 0.5) - dip, at[2] - dir[2] * dist];
    eye[1] = Math.max(eye[1], S.height(eye[0], eye[2]) + 0.8);
    if (!camPos || Math.hypot(...sub(eye, camPos)) > 25) camPos = eye; else camPos = camPos.map((v, i) => v + (eye[i] - v) * Math.min(1, dt * 14));
    let clear = camPos;
    for (let i = 0; i < 14; i++) { const tree = G.world.trees.some(o => Math.abs(o.x - clear[0]) < 3 && Math.hypot(o.x - clear[0], o.z - clear[2]) < 1.55 * o.s && clear[1] < S.height(o.x, o.z) + 5 * o.s); if (!tree && clear[1] > S.height(clear[0], clear[2]) + 0.6) break; clear = clear.map((v, k) => v + (at[k] - v) * 0.14); }
    cam = clear.map(v => v + (Math.random() - 0.5) * shake * 0.3); cam[1] = Math.max(cam[1], S.height(cam[0], cam[2]) + 0.6);
  }
  if (G.menu) {          /* a slow drift round the gang at camp */
    const a = Math.sin(G.t * 0.17) * 0.45, wide = W / H > 1.25;
    cam = [Math.sin(a) * 7.6, 2.5 + Math.sin(G.t * 0.11) * 0.3, -5.5 + Math.cos(a) * 7.6]; at = wide ? [-2.3 * Math.cos(a), 1.35, -5.5 + 2.3 * Math.sin(a)] : [0, 2.2, -5.5]; camPos = cam;
  }
  const aspect = W / H, fov = (aspect < 1 ? 1.25 : fp ? 1.15 : 0.95) + Math.min(0.55, Math.max(0, sp - 8) * 0.03), proj = persp(fov, aspect, 0.3, 700), view = look(cam, at, roll), VP = mul(proj, view);
  /* wind lines at speed, and dread when something big is close */
  $('rush').style.opacity = now.sled ? Math.min(0.9, Math.max(0, (sp - 13) / 12)) : 0;
  let near = 1e9; for (const y of G.yetis) if (!(y.stuck > 0) && y.hunting) near = Math.min(near, Math.hypot(y.x - now.x, y.z - now.z));
  const dread = Math.max(0, Math.min(1, 1 - (near - 4) / 24)); $('dread').style.opacity = dread * 0.7;
  if (dread > 0.05 && (heart -= dt) <= 0) { heart = 1.05 - dread * 0.6; tone(70, 40, 0.13, 'sine', 0.3 * dread); setTimeout(() => tone(60, 35, 0.12, 'sine', 0.22 * dread), 160); shake = Math.max(shake, dread * 0.12); }
  const light = mul(ortho(30, 1, 200), look([at[0] + SUN[0] * 90, at[1] + SUN[1] * 90, at[2] + SUN[2] * 90 - 0], at));
  /* what moves */
  const list = [];
  for (const c of [now, ...G.pals]) if (!c.done) person(list, c, G, dt, fp && c === now);
  for (const y of G.yetis) yeti(list, y, G);
  for (const tr of G.traps) list.push([trapMesh, chain(T(tr.x, tr.y + 0.05, tr.z), Sc(1, tr.sprung ? 2.2 : 1, 1)), tr.sprung ? 0 : 0.25]);
  for (const m of G.flows) list.push([mudMesh, chain(T(m.x, S.height(m.x, m.z) + Math.sin(G.t * 13) * 0.15, m.z), RZ(m.v > 0 ? -G.t * 1.5 % 0.4 : G.t * 1.5 % 0.4)), 0, 0]);
  for (const m of G.flows) if (Math.random() < dt * 40) puff(m.x - Math.sign(m.v) * 2, S.height(m.x, m.z) + 0.4, m.z, 2, 5, 0.5, [0.22, 0.12, 0.05], 0.8, 4);
  for (const lo of G.loot) if (!lo.got && Math.hypot(lo.x - now.x, lo.z - now.z) < 120) { const hop = lo.air > 0 ? Math.sin(lo.air * 3.14) * 2 : 0; list.push([lootMesh[lo.type], chain(T(lo.x, S.height(lo.x, lo.z) + 0.25 + Math.sin(G.t * 2.5 + lo.x) * 0.12 + hop, lo.z), RY(G.t * 1.3 + lo.x), Sc(1.15)), 0.18]); if (Math.random() < dt * 2) puff(lo.x, S.height(lo.x, lo.z) + 1, lo.z, 1, 0.6, 0.09, [1, 0.9, 0.45], 0.8, 0.8); }
  list.push([campMesh, T(0, 0, 0)]);
  list.push([flameMesh, chain(T(6, 0.2, 2), Sc(1 + Math.sin(G.t * 13) * 0.1, 1 + Math.sin(G.t * 9) * 0.25, 1)), 1.4]);
  { const clerk = chain(T(-7.5, 0.75, -4.2)), head = chain(clerk, T(0, 1.55, 0), RZ(Math.sin(G.t * 2) * 0.12)); list.push([clerkParts.body, clerk, 0, 2], [clerkParts.head, head, 0, 5], [mouthMesh, chain(head, T(0, -0.29, 0.46), Sc(1, 0.5, 1))]); for (const d of [-1, 1]) list.push([eyeMesh, chain(head, T(d * 0.21, 0.06, 0.46)), 0.12], [pupilMesh, chain(head, T(d * 0.21, 0.05, 0.6))], [clerkParts.limbArm, chain(clerk, T(d * 0.4, 1.08, 0), RZ(d * 0.5), RX(-0.6)), 0, 2]); }
  /* snow thrown up by sleds and feet */
  for (const c of [now, ...G.pals]) { const v = Math.hypot(c.vx, c.vz); if (!c.done && c.ground && v > 3 && Math.random() < dt * (c.sled ? 40 : 7)) puff(c.x - c.vx * 0.06, c.y + 0.15, c.z - c.vz * 0.06, c.sled ? 2 : 1, 2.5, c.sled ? 0.55 : 0.24, [0.2, 0.12, 0.06], 0.6, c.sled ? 3 : 1); }
  /* the avalanche itself: a rolling wall */
  if (G.wave !== null) for (let i = 0; i < 16; i++) { const z = -(G.wave + Math.random() * 9), x = S.path(z) + (Math.random() - 0.5) * 62; if (parts.length < 1200) parts.push({ x, y: S.height(x, z) + Math.random() * 3.5, z, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4, vz: S.PEAKS[G.peak].wave * 0.9, size: 4 + Math.random() * 6, col: Math.random() < 0.75 ? [0.19, 0.1, 0.045] : [0.33, 0.2, 0.1], life: 1.1, t: 1.1 }); }
  if (Math.random() < dt * 30) puff(now.x + (Math.random() - 0.5) * 24, now.y + 1 + Math.random() * 4, now.z + (Math.random() - 0.5) * 24, 1, 0.8, 0.035, [1.6, 1.3, 0.7], 4, 0.2);
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.t -= dt) <= 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.life < 2) p.vy -= 3 * dt; }
  /* shadows first, then the scene in true light, then the finishing pass */
  const world = (prog, vp, shadow) => {
    gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u('uVP'), false, vp); gl.uniformMatrix4fv(prog.u('uL'), false, light); gl.uniform1f(prog.u('uTime'), G.t);
    gl.uniform1f(prog.u('uInst'), 0); gl.uniform1f(prog.u('uWind'), 0); gl.uniform1f(prog.u('uGlow'), 0); gl.uniform1f(prog.u('uMat'), 0); gl.uniform1f(prog.u('uGround'), 1); gl.uniformMatrix4fv(prog.u('uM'), false, T(0, 0, 0)); gl.bindVertexArray(terrain.vao); gl.drawArrays(gl.TRIANGLES, 0, terrain.n);
    gl.uniform1f(prog.u('uGround'), 0); gl.uniform1f(prog.u('uInst'), 1);
    for (const i of inst) { if (shadow && !i.casts) continue; gl.uniform1f(prog.u('uMat'), i.mat); gl.uniform1f(prog.u('uWind'), i.wind); gl.bindVertexArray(i.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, i.n, i.count); }
    gl.uniform1f(prog.u('uInst'), 0);
    for (const [mesh, m, glow, mat] of list) { gl.uniform1f(prog.u('uMat'), mat || 0); gl.uniformMatrix4fv(prog.u('uM'), false, m); gl.uniform1f(prog.u('uGlow'), glow || 0); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.n); }
  };
  const tg = sized(W, H);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); world(depthP, light, true);
  gl.bindFramebuffer(gl.FRAMEBUFFER, tg.ms); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(meshP.p); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(meshP.u('uShadow'), 0); gl.uniform3fv(meshP.u('uSun'), SUN); gl.uniform3fv(meshP.u('uEye'), cam);
  world(meshP, VP, false);
  const fw = norm(sub(at, cam)), rt = [view[0], view[4], view[8]], up = [view[1], view[5], view[9]], th = Math.tan(fov / 2);
  gl.depthFunc(gl.LEQUAL); gl.useProgram(skyP.p); gl.uniform3fv(skyP.u('uF'), fw); gl.uniform3fv(skyP.u('uR'), rt.map(v => v * th * aspect)); gl.uniform3fv(skyP.u('uU'), up.map(v => v * th)); gl.uniform3fv(skyP.u('uSun'), SUN); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  gl.useProgram(waterP.p); gl.uniformMatrix4fv(waterP.u('uVP'), false, VP); gl.uniform3fv(waterP.u('uSun'), SUN); gl.uniform3fv(waterP.u('uEye'), cam); gl.uniform1f(waterP.u('uTime'), G.t); gl.bindVertexArray(water.vao); gl.drawArrays(gl.TRIANGLES, 0, water.n);
  if (parts.length) {
    const data = new Float32Array(parts.length * 8); parts.forEach((p, i) => data.set([p.x, p.y, p.z, p.size, p.col[0], p.col[1], p.col[2], Math.min(1, p.t / p.life * 1.8) * (p.size > 2 ? 0.7 : 0.75)], i * 8));
    gl.useProgram(partP.p); gl.uniformMatrix4fv(partP.u('uVP'), false, VP); gl.uniform1f(partP.u('uH'), H / (2 * th)); gl.bindVertexArray(partVao); gl.bindBuffer(gl.ARRAY_BUFFER, partBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); gl.drawArrays(gl.POINTS, 0, parts.length);
  }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tg.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tg.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.useProgram(postP.p);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tg.depth); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tg.color);
  gl.uniform1i(postP.u('uC'), 0); gl.uniform1i(postP.u('uD'), 1); gl.uniform2f(postP.u('uPx'), 1 / W, 1 / H); gl.uniform1f(postP.u('uFocus'), fp ? 14 : Math.hypot(...sub(at, cam))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
  hud(VP);
  if (rumble) {
    const set = (g, v) => g.gain.setTargetAtTime(v, ac.currentTime, 0.12);
    set(rumble.avalanche, G.wave === null ? 0 : Math.max(0.05, 0.6 - (G.wave + now.z) * 0.006)); set(rumble.slide, now.sled && now.ground ? Math.min(0.09, sp * 0.005) : 0); set(rumble.wind, 0.04);
  }
}
function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  frame(dt);
  /* a slow machine gets a slightly softer picture instead of a slow game */
  slow = dt > 0.028 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90 && scale > 0.55) { scale -= 0.15; slow = 0; }
  requestAnimationFrame(loop);
}
window.SB = { menu: setMenu, get G() { return G; }, frame, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, keys, pressed };
setMenu(true);
requestAnimationFrame(loop);
})();
