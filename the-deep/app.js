'use strict';
/* The Deep: drawing, the explorer's animations, camera, controls and sound. The rules are in core.js. */
(() => {
const { sdf, probe, cast, floorY, noise, hash, BOUNDS, SKY, ROPE, clamp, mix, smooth } = Deep;
/* the water level where you are standing: 0 in the sandbox, a different one in every chamber on the way down */
let WATER = 0;
const canvas = document.getElementById('c'), gl = canvas.getContext('webgl2', { antialias: true });
if (!gl) { document.getElementById('load').textContent = 'This needs WebGL 2.'; return; }

/* ---------- small maths ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const move = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
const size = (x, y, z) => { const m = ident(); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; };
const rx = a => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const ry = a => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const rz = a => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
const M = (...l) => l.reduce(mul);
const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function lookAt(eye, at, tilt) { const f = norm(sub(at, eye)), r0 = norm(cross(f, [0, 1, 0])), u0 = cross(r0, f), c = Math.cos(tilt || 0), s = Math.sin(tilt || 0), r = r0.map((v, i) => v * c + u0[i] * s), u = u0.map((v, i) => v * c - r0[i] * s); return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * eye[0] + r[1] * eye[1] + r[2] * eye[2]), -(u[0] * eye[0] + u[1] * eye[1] + u[2] * eye[2]), f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2], 1]); }

/* ---------- shaders ---------- */
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const cache = {}; return { p, u: n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
}
/* each corner carries: where, which way it faces, its colour, the light already worked out for it, and how much it glows */
const solid = program(`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aL; layout(location=4) in float aG;
uniform mat4 uVP, uModel; uniform float uTime, uSway; uniform vec3 uBend; out vec3 vW, vN, vC, vL; out float vG; out vec3 vM;
void main(){ vec3 q=aP; vM=aP;
  /* a swimming body waves from the head to the tail */
  if(uBend.x>0.0){ float k=uBend.z>0.5 ? smoothstep(-1.5,2.6,aP.z) : smoothstep(-0.15,0.22,aP.z); q.x+=sin(uBend.y-aP.z*(uBend.z>0.5?1.9:9.0))*uBend.x*k*(uBend.z>0.5?k:1.0); }
  vec4 w=uModel*vec4(q,1.0);
  if(uSway>0.0){ float k=max(aP.y,0.0)*uSway; w.x+=sin(uTime*1.4+w.x*0.7+w.z)*0.09*k; w.z+=cos(uTime*1.1+w.z*0.8)*0.07*k; }
  vW=w.xyz; vN=mat3(uModel)*aN; vC=aC; vL=aL; vG=aG; gl_Position=uVP*w; }`, `
in vec3 vW, vN, vC, vL; in float vG; in vec3 vM; uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform vec3 uEye, uLamp, uAt, uBend; uniform float uTime, uBaked, uUnder, uLampK, uSea, uInked; out vec4 o;
float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float nz(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float relief(vec3 p){ return nz(p*1.7)*0.16+nz(p*4.3+7.0)*0.055; }
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
  vec3 c=vC, light=vL;
  if(uBaked>0.5){
    /* surface detail made per pixel, so the rock is smooth in shape and rich up close */
    float near=clamp(1.0-length(vW-uEye)/34.0,0.0,1.0), wall=1.0-smoothstep(0.45,0.78,abs(n.y)), flat_=smoothstep(0.62,0.88,n.y);
    float big=nz(vW*0.55), mid=nz(vW*1.9+3.0), fine=nz(vW*6.5);
    c*=0.93+big*0.09+mid*0.06+(fine-0.5)*0.05*near;
    /* bumps: tilt the normal by the slope of the noise and light the difference */
    float e=0.09; float h0=relief(vW); vec3 g=vec3(relief(vW+vec3(e,0,0))-h0, relief(vW+vec3(0,e,0))-h0, relief(vW+vec3(0,0,e))-h0)/e;
    vec3 bn=normalize(n-(g-n*dot(g,n))*(0.17+wall*0.1)*near);
    vec3 key=normalize(vec3(0.35,0.75,0.5));
    light*=clamp(1.0+(dot(bn,key)-dot(n,key))*0.85,0.55,1.45);
    /* soft layers of stone and a few dark cracks on the walls */
    float y_=vW.y*0.62+nz(vW*0.22)*2.6+mid*0.35, band=fract(y_);
    c*=1.0+wall*(smoothstep(0.0,0.1,band)*(1.0-smoothstep(0.55,0.9,band))*0.12-0.05);
    c*=1.0-wall*(1.0-smoothstep(0.0,0.05,band))*0.06*near;
    float crack=1.0-smoothstep(0.0,0.035,abs(nz(vW*vec3(0.9,0.55,0.9)+11.0)-0.5));
    c*=1.0-wall*crack*smoothstep(0.45,0.7,big)*0.1*near;
    /* grit underfoot */
    c*=1.0+flat_*near*(smoothstep(0.72,0.8,nz(vW*11.0))*0.16-smoothstep(0.74,0.82,nz(vW*9.0+5.0))*0.13);
    /* pits and pale flecks you only see with your nose on the rock */
    float close=clamp(1.0-length(vW-uEye)/4.0,0.0,1.0);
    c*=1.0+close*(smoothstep(0.66,0.8,nz(vW*19.0))*0.14-smoothstep(0.68,0.82,nz(vW*13.0+9.0))*0.2+(nz(vW*34.0)-0.5)*0.12);
    n=bn;
    if(uInked>0.5){
    /* Banana Bandits look: every face of the rock is flat and takes the sun in two steps */
    vec3 face_=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(face_,uEye-vW)<0.0) face_=-face_;
    float sun_=dot(face_,normalize(vec3(-0.45,0.68,0.4))), diff_=smoothstep(-0.04,0.28,sun_)*0.62+smoothstep(0.42,0.66,sun_)*0.38;
    c=vC*(0.93+big*0.09+mid*0.07+(fine-0.5)*0.06*near);
    light=vL*(0.72+diff_*0.42); n=face_; }
    /* a happy, open light: shadows lifted and warmed, the tops of things catching the sun */
    light=light*0.86+vec3(0.27,0.24,0.25)+vec3(0.16,0.12,0.04)*smoothstep(0.2,1.0,n.y); }
  else { /* the explorer and the shark are lit as they move */
    float sky=n.y*0.5+0.5, sun=max(dot(n,normalize(vec3(0.3,0.85,0.35))),0.0);
    light=vL*(mix(vec3(0.46,0.34,0.3),vec3(0.62,0.72,0.9),sky)+vec3(1.0,0.86,0.62)*smoothstep(0.0,0.9,sun)*0.62);
    /* weave on the cloth, grain on the leather, and the shark's rough hide with a wet shine */
    if(vG<-7.5){
      float sun_=dot(n,normalize(vec3(-0.45,0.68,0.4))), diff=smoothstep(-0.04,0.28,sun_)*0.62+smoothstep(0.42,0.66,sun_)*0.38;
      light=vL*(mix(vec3(0.6,0.52,0.48),vec3(0.72,0.8,0.98),sky)+vec3(0.72,0.6,0.4)*diff);
      c=vC*(0.95+nz(vM*38.0)*0.1);
      light+=pow(1.0-abs(dot(n,normalize(uEye-vW))),3.0)*vec3(0.5,0.42,0.3)/max(c,vec3(0.25))*0.35;
    } else if(vG<-0.5){
      /* living skin: vL is a spot on this part of the body, so the markings stay put as it moves */
      vec3 p=vL; float kind=floor(-vG+0.5), o_shine=0.0; light=vec3(mix(vec3(0.46,0.34,0.3),vec3(0.62,0.72,0.9),sky)+vec3(1.0,0.86,0.62)*smoothstep(0.0,0.9,sun)*0.62);
      float pore=nz(p*85.0), blotch=nz(p*11.0+3.0);
      c*=0.93+blotch*0.13+(pore-0.5)*0.12;
      vec3 deep=c*vec3(0.74,0.52,0.46);
      if(kind>5.5){
        /* canvas and leather: weave or grain, worn paler in places */
        float grain=nz(p*(kind<6.5?150.0:70.0)), wear=nz(p*9.0+11.0);
        c=vC*(0.9+wear*0.2+(grain-0.5)*(kind<6.5?0.26:0.14));
        if(kind<6.5){ c*=0.96+0.08*step(0.5,fract((p.x+p.y+p.z)*70.0))*clamp(1.0-length(vW-uEye)/3.0,0.0,1.0); o_shine=0.04; } else o_shine=0.24;
        light+=vec3(1.0,0.9,0.78)*pow(max(dot(n,normalize(normalize(uEye-vW)+vec3(0.3,0.85,0.35))),0.0),18.0)*o_shine;
      } else {
      if(kind<1.5){ float w=sin(p.y*46.0+nz(p*8.0)*6.0); c=mix(c,deep,smoothstep(0.35,0.7,w)*smoothstep(0.36,0.52,nz(p*4.5+9.0))); }
      else if(kind<2.5) c=mix(c,vec3(0.96,0.72,0.46),smoothstep(0.62,0.7,nz(p*7.0+2.0)));
      else if(kind<3.5){ float s_=nz(p*15.0+5.0); c=mix(c,deep,smoothstep(0.62,0.68,s_)); c=mix(c,c*1.35,smoothstep(0.76,0.8,s_)); }
      else if(kind<4.5) c=mix(c,mix(c,vec3(1.0,0.93,0.9),0.75),smoothstep(0.66,0.73,nz(p*19.0+7.0)));
      else { float w=sin((p.y+p.x*0.6)*38.0+nz(p*7.0)*5.0); c=mix(c,mix(c,vec3(0.82,0.74,1.0),0.7),smoothstep(0.6,0.88,w)*0.8); }
      /* freckles over the top, and a soft shine where the light catches it */
      c=mix(c,deep*0.85,smoothstep(0.76,0.83,nz(p*34.0+4.0))*0.5);
      vec3 half_=normalize(normalize(uEye-vW)+vec3(0.3,0.85,0.35));
      light+=vec3(1.0,0.9,0.78)*pow(max(dot(n,half_),0.0),22.0)*(0.1+pore*0.16);
      }
    } else c*=0.95+nz(vM*55.0)*0.1;
    if(uBend.z>0.5){ c*=0.9+nz(vM*23.0)*0.2; vec3 v_=normalize(uEye-vW); light+=vec3(0.5,0.7,0.85)*pow(max(dot(n,normalize(v_+vec3(0.2,0.9,0.3))),0.0),28.0)*0.9; }
  }
  /* the lamp on your helmet lights what is near */
  vec3 to=uLamp-vW; float far=length(to); light+=vec3(1.0,0.78,0.5)*pow(clamp(1.0-far/11.0,0.0,1.0),2.0)*(0.25+0.75*max(dot(n,to/max(far,0.01)),0.0))*(uBaked>0.5?uLampK:0.16+uLampK*0.2);
  /* flares, lanterns and glowing things you carry */
  for(int i=0;i<6;i++){ if(uPL[i].w<=0.0) continue; vec3 q=uPL[i].xyz-vW; float r=length(q); if(r>uPL[i].w) continue; light+=uPC[i]*pow(1.0-r/uPL[i].w,2.0)*(0.3+0.9*max(dot(n,q/max(r,0.01)),0.0)); }
  /* sunlight through waves, dancing on anything under water */
  if(vW.y<uSea){ float a=sin(vW.x*2.1+uTime*1.3+sin(vW.z*1.7+uTime*0.7)*1.4), b=sin(vW.z*2.4-uTime*1.1+sin(vW.x*1.3-uTime*0.9)*1.4); float web=pow(1.0-abs(a+b)*0.5,7.0); light+=vec3(0.35,0.75,0.8)*web*max(n.y,0.15)*smoothstep(-9.0,-0.3,vW.y-uSea)*0.75; }
  vec3 col=c*light;
  float rim=pow(1.0-max(dot(n,normalize(uEye-vW)),0.0),3.0); col+=rim*(uBaked>0.5?0.05:0.22)*vec3(0.75,0.85,1.0);
  col=mix(col,vC*1.25,clamp(vG,0.0,1.0)); float glow_=max(vG,0.0);
  float d=length(vW-uEye);
  if(uUnder>0.5){ vec3 sea=mix(vec3(0.015,0.13,0.2),vec3(0.08,0.46,0.52),smoothstep(-9.0,0.0,uEye.y-uSea)); col*=vec3(0.82,1.0,1.04); col=mix(col,sea,clamp(1.0-exp(-d*0.052),0.0,0.95)*(1.0-glow_*0.5)); }
  else { vec3 haze=mix(vec3(0.43,0.38,0.6),vec3(0.86,0.74,0.72),smoothstep(-4.0,16.0,vW.y-uSea)); col=mix(col,haze,max(clamp(1.0-exp(-pow(d*0.0105,1.6)),0.0,0.8),smoothstep(38.0,62.0,d))*(1.0-glow_*0.6)); }
  col=col/(1.0+max(col-0.66,0.0)*0.85);          /* bright places roll off softly */
  float lum=dot(col,vec3(0.3,0.6,0.1)); col=mix(vec3(lum),col,1.22);
  o=vec4(pow(col,vec3(0.9)), uInked>0.5 && !(vW.y<uSea-0.05) ? 1.0 : (uInked>-0.5 ? 0.0 : 1.0)); }`);
const water = program(`
layout(location=0) in vec3 aP; layout(location=1) in float aShore; uniform mat4 uVP; uniform float uTime; out vec3 vW; out float vShore;
void main(){ vec3 w=aP; if(aShore>-0.5) w.y+=sin(w.x*0.9+uTime*1.5)*0.055+cos(w.z*1.1+uTime*1.15)*0.05; vW=w; vShore=aShore; gl_Position=uVP*vec4(w,1.0); }`, `
in vec3 vW; in float vShore; uniform vec3 uEye; uniform float uTime, uUnder; uniform vec4 uRings[8]; out vec4 o;
float slope(vec2 p, float t){ return sin(p.x*1.7+t*1.6+sin(p.y*1.3+t)*1.2)+sin(p.y*2.2-t*1.3+sin(p.x*0.9)*1.5); }
void main(){
  vec2 p=vW.xz; float t=uTime, s=slope(p,t), sx=slope(p+vec2(0.12,0),t)-s, sz=slope(p+vec2(0,0.12),t)-s;
  vec3 n=normalize(vec3(-sx*0.55,1.0,-sz*0.55)), v=normalize(uEye-vW);
  if(uUnder>0.5){ float up=clamp(-v.y,0.0,1.0); vec3 c=mix(vec3(0.02,0.14,0.2),vec3(0.5,0.85,0.88),smoothstep(0.55,0.95,up+s*0.05)); o=vec4(c,0.55); return; }
  float fres=pow(1.0-max(dot(n,v),0.0),3.0);
  if(vShore<-4.0){ float a=sin(p.x*0.9+uTime*0.5+sin(p.y*0.7-uTime*0.4)*2.0), b=sin(p.y*1.1-uTime*0.35+sin(p.x*0.6+uTime*0.3)*2.0), hot=smoothstep(0.2,1.7,a+b), crust=smoothstep(0.1,-1.3,a+b);
    vec3 c=mix(vec3(0.95,0.28,0.03),vec3(1.0,0.82,0.18),hot); c=mix(c,vec3(0.3,0.05,0.04),crust*0.85); float pop=smoothstep(0.985,1.0,sin(p.x*3.1+uTime*1.7)*sin(p.y*2.7-uTime*1.3)); c+=vec3(1.0,0.7,0.2)*pop;
    float d=length(vW-uEye); c=mix(c,vec3(0.5,0.16,0.12),clamp(1.0-exp(-pow(d*0.013,1.5)),0.0,0.6)); o=vec4(c,1.0); return; }
  if(vShore<-0.5){ float edge=-vShore-1.0; vec3 c=mix(vec3(0.05,0.3,0.36),vec3(0.62,0.75,0.9),fres*0.8+smoothstep(1.3,2.0,s)*0.22);
    float ripple=0.0; for(int k=0;k<2;k++){ float a=fract(uTime*0.45+float(k)*0.5+floor(p.x*0.3+p.y*0.3)*0.37); ripple+=(1.0-a)*smoothstep(0.035,0.0,abs(fract(length(fract(p*0.55)-0.5)*1.0-a*0.6)-0.5)); }
    for(int i=0;i<8;i++){ if(uRings[i].w<=0.0) continue; float d=length(p-uRings[i].xy); ripple+=smoothstep(0.07,0.0,abs(d-uRings[i].z))*uRings[i].w; }
    c+=ripple*0.35; c+=vec3(1.0,0.95,0.8)*pow(max(sin(vW.x*3.3+uTime*1.6+sin(vW.z*1.9))*sin(vW.z*2.9-uTime*1.2+sin(vW.x*2.3)),0.0),7.0)*0.85; o=vec4(c,(0.72-edge*0.25)*(1.0-smoothstep(0.7,1.0,edge))); return; }
  vec3 c=mix(vec3(0.02,0.27,0.31),vec3(0.55,0.6,0.72),fres);
  vec3 hdir=normalize(v+normalize(vec3(0.2,0.8,0.3))); c+=vec3(1.0,0.93,0.75)*pow(max(dot(n,hdir),0.0),90.0)*0.9;
  c+=vec3(0.1,0.35,0.36)*smoothstep(1.15,2.0,s)*0.35;
  /* foam where it laps the rock */
  float lap=vShore+sin(t*1.8+p.x*1.6+p.y*1.2)*0.13;
  float foam=smoothstep(0.2,0.02,lap)*0.8+smoothstep(0.045,0.0,abs(lap-0.5))*0.3;
  for(int i=0;i<8;i++){ if(uRings[i].w<=0.0) continue; float d=length(p-uRings[i].xy), r=uRings[i].z; foam+=smoothstep(0.16,0.0,abs(d-r))*uRings[i].w*0.75; }
  c=mix(c,vec3(0.92,0.98,1.0),clamp(foam,0.0,0.85));
  float d=length(vW-uEye); c=mix(c,vec3(0.2,0.18,0.25),clamp(1.0-exp(-pow(d*0.017,1.5)),0.0,0.8));
  o=vec4(c,clamp(0.6+fres*0.35+foam,0.0,0.96)); }`);
const beam = program(`
layout(location=0) in vec3 aP; layout(location=1) in float aA; uniform mat4 uVP; out float vA; out vec3 vW;
void main(){ vA=aA; vW=aP; gl_Position=uVP*vec4(aP,1.0); }`, `
in float vA; in vec3 vW; uniform float uTime; out vec4 o;
void main(){ float streak=0.75+0.25*sin(atan(vW.z-1.0,vW.x+5.0)*9.0+uTime*0.35); o=vec4(vec3(1.0,0.88,0.62)*vA*streak,1.0); }`);

/* ---------- meshes ---------- */
function upload(data) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 3, 9], [4, 1, 12]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, at * 4); });
  gl.bindVertexArray(null); return { vao, count: data.length / 13 };
}
const corner = (out, p, n, c, l, g) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], l[0], l[1], l[2], g || 0);
const WHITE1 = [1, 1, 1];
/* smooth shapes for the explorer, shark and props */
function ball(out, at, rad, col, light, glow, seg, rows, lump) {
  seg = seg || 14; rows = rows || 10;
  const pt = (i, j) => { const v = i / rows * Math.PI, u = j / seg * 6.2832, k = lump && i && i < rows ? 1 + (hash(j % seg, i, 7 + Math.floor(at[0] * 9)) - 0.5) * lump : 1; const d = [Math.sin(v) * Math.cos(u), -Math.cos(v), Math.sin(v) * Math.sin(u)]; return { p: [at[0] + d[0] * rad[0] * k, at[1] + d[1] * rad[1] * k, at[2] + d[2] * rad[2] * k], n: norm([d[0] / rad[0], d[1] / rad[1], d[2] / rad[2]]) }; };
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); for (const q of [a, c, b, a, d, c]) corner(out, q.p, q.n, col, light || WHITE1, glow); }
}
/* a tube from a to b, radius r0 to r1, with round ends */
function tube(out, a, b, r0, r1, col, light, glow, seg) {
  seg = seg || 10; const d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s);
  const ring = (p, r) => Array.from({ length: seg + 1 }, (_, i) => { const q = i / seg * 6.2832, n = [s[0] * Math.cos(q) + t[0] * Math.sin(q), s[1] * Math.cos(q) + t[1] * Math.sin(q), s[2] * Math.cos(q) + t[2] * Math.sin(q)]; return { p: [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n }; });
  const x = ring(a, r0), y = ring(b, r1);
  for (let i = 0; i < seg; i++) for (const q of [x[i], x[i + 1], y[i + 1], x[i], y[i + 1], y[i]]) corner(out, q.p, q.n, col, light || WHITE1, glow);
  if (r0 > 0.02) ball(out, a, [r0, r0, r0], col, light, glow, seg, 6);
  if (r1 > 0.02) ball(out, b, [r1, r1, r1], col, light, glow, seg, 6);
}
function tri(out, a, b, c, col, light, glow) { const n = norm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) corner(out, p, n, col, light || WHITE1, glow); }

/* ---------- the light of the cave, worked out once ---------- */
const SUN = norm([-0.05, 1, 0.04]);
const GLOWS = [];          /* crystals and mushrooms that light the rock round them */
/* the same light for a chamber on the way down: cool over its lake, warm over its land, and its own daylight */
function lightIn(p, n, ao, room, glows) {
  const up = n[1] * 0.5 + 0.5, v = -(p[0] - room.x) * room.s + (p[2] - room.z) * room.c, u = (p[0] - room.x) * room.c + (p[2] - room.z) * room.s, out_ = clamp((1.3 - Math.hypot(u / room.rx, v / room.rz)) * 4, 0, 1), wet = smooth((v * room.side + 6) / 16) * out_;          /* the cool light belongs to the lake, not the passages */
  const a = [mix(0.62, 0.42, wet), mix(0.46, 0.55, wet), mix(0.5, 0.82, wet)], b = [mix(0.92, 0.68, wet), mix(0.86, 0.9, wet), mix(0.92, 1.16, wet)];
  const L = [mix(a[0], b[0], up) * ao, mix(a[1], b[1], up) * ao, mix(a[2], b[2], up) * ao];
  const off = Math.hypot(p[0] - room.sky.x, p[2] - room.sky.z), spill = Math.pow(clamp(1 - off / 26, 0, 1), 1.5) * ao * (0.4 + up * 0.55);
  L[0] += spill * 0.5; L[1] += spill * 0.4; L[2] += spill * 0.27;
  for (const g of glows) {
    const dx = g.p[0] - p[0], dy = g.p[1] - p[1], dz = g.p[2] - p[2], d = Math.hypot(dx, dy, dz); if (d > g.r) continue;
    const k = Math.pow(1 - d / g.r, 2) * (0.45 + 0.55 * Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / (d || 1)));
    L[0] += g.c[0] * k; L[1] += g.c[1] * k; L[2] += g.c[2] * k;
  }
  if (room.theme === 'lava') { const k = clamp(1 - (p[1] - room.L + 1) / 14, 0, 1) * (0.6 - n[1] * 0.25) * ao; L[0] += k * 0.62; L[1] += k * 0.2; L[2] += k * 0.05; }          /* lit from underneath */
  if (room.theme === 'chasm') { const k = 0.45 + 0.55 * clamp((p[1] - room.L + 9) / 11, 0, 1); L[0] *= k; L[1] *= k; L[2] *= k; }          /* it gets dark down the pit */
  return L;
}
function lightAt(p, n, ao) {
  const up = n[1] * 0.5 + 0.5, wet = smooth((p[0] + 4) / 16);
  /* soft light from all round: warm on the dry side, cool over the water */
  const a = [mix(0.62, 0.42, wet), mix(0.46, 0.55, wet), mix(0.5, 0.82, wet)], b = [mix(0.92, 0.68, wet), mix(0.86, 0.9, wet), mix(0.92, 1.16, wet)];
  const L = [mix(a[0], b[0], up) * ao, mix(a[1], b[1], up) * ao, mix(a[2], b[2], up) * ao];
  /* the sun through the hole: a clear pool of warm light, spilling wide */
  const facing = n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2];
  if (facing > 0 && Math.hypot(p[0] - SKY.x, p[2] - SKY.z) < 20 && cast(p[0] + n[0] * 0.3, p[1] + n[1] * 0.3, p[2] + n[2] * 0.3, SUN[0], SUN[1], SUN[2], 26) < 0) { const k = Math.pow(facing, 0.7) * 0.42; L[0] += k; L[1] += k * 0.85; L[2] += k * 0.56; }
  const off = Math.hypot(p[0] - SKY.x, p[2] - SKY.z), spill = Math.pow(clamp(1 - off / 24, 0, 1), 1.6) * ao * (0.35 + up * 0.45);
  L[0] += spill * 0.34; L[1] += spill * 0.26; L[2] += spill * 0.18;
  for (const g of GLOWS) {
    const dx = g.p[0] - p[0], dy = g.p[1] - p[1], dz = g.p[2] - p[2], d = Math.hypot(dx, dy, dz); if (d > g.r) continue;
    const k = Math.pow(1 - d / g.r, 2) * (0.45 + 0.55 * Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / (d || 1)));
    L[0] += g.c[0] * k; L[1] += g.c[1] * k; L[2] += g.c[2] * k;
  }
  return L;
}

/* ---------- the rock: a smooth skin over the cave function ---------- */
/* a phone carves a slightly coarser cave: less to draw and less to hold in memory */
const CELL = matchMedia('(pointer: coarse)').matches ? 0.52 : 0.4;
/* each cavern has its own stone */
function rockColour(p, n, base, sky, look) {
  const c = stone(p, n, base, sky), k = look && look.tint, theme = look && look.layout;
  if (!k) return c;
  const lum = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15, mix_ = 0.8, out = c.map((v, i) => mix(v, k[i] * (0.45 + lum * 0.95), mix_));
  if (look.ice && n[1] > 0.6) { const snow = smooth((noise(p[0] * 0.4, 0, p[2] * 0.4) - 0.3) / 0.3); return out.map((v, i) => mix(v, [0.94, 0.97, 1.04][i], snow)); }
  if (theme === 'lava') { const hot = clamp(1 - (p[1] - base + 1) / 7, 0, 1), crack = smooth((0.06 - Math.abs(noise(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9) - 0.5)) / 0.05); return out.map((v, i) => v * 0.8 + [0.6, 0.2, 0.03][i] * (hot * hot * 0.8 + crack * 0.25)); }
  return out;
}
function stone(p, n, base, sky) {
  const x = p[0], y = p[1] - (base || 0), z = p[2], SUNLIT = sky || SKY, band = noise(x * 0.07, y * 0.9 + noise(x * 0.2, 0, z * 0.2) * 1.6, z * 0.07), patch = noise(x * 0.13 + 9, y * 0.13, z * 0.13);
  /* layers of warm rock, turning cooler and darker lower down */
  const stops = [[0.3, 0.27, 0.52], [0.52, 0.34, 0.55], [0.86, 0.42, 0.32], [0.98, 0.62, 0.28], [0.99, 0.82, 0.46]];
  const h = clamp((y + 9) / 24 * 4 + (band - 0.5) * 2.2, 0, 3.999), i = Math.floor(h), k = smooth((h - i - 0.3) / 0.4);
  let c = [mix(stops[i][0], stops[i + 1][0], k), mix(stops[i][1], stops[i + 1][1], k), mix(stops[i][2], stops[i + 1][2], k)];
  if (patch > 0.62) c = [c[0] * 0.82, c[1] * 0.8, c[2] * 0.9];
  if (n[1] > 0.72 && y > 0.25) {          /* flat tops: moss where it is damp, sand otherwise */
    const moss = noise(x * 0.3, y * 0.3, z * 0.3) + (1 - clamp(Math.hypot(x - SUNLIT.x, z - SUNLIT.z) / 16, 0, 1)) * 0.35;
    const g = smooth((moss - 0.5) / 0.22), t = smooth((moss - 0.74) / 0.16), sand = [0.8, 0.56, 0.38], deep = [0.22, 0.47, 0.27], lime = [0.4, 0.6, 0.22]; c = sand.map((v, i) => mix(mix(v, deep[i], g), lime[i], t));
  }
  for (const [mx, my, mz, mr] of base === undefined ? [[-49.5, 8, 3.5, 4.2], [-51, 5.4, -7.5, 3]] : []) {
    const d = Math.hypot(x - mx, z - mz);
    if (d < mr && Math.abs(y - my) < 1.3) c = y < my - 0.3 ? [0.95, 0.86, 0.72] : noise(x * 1.1, 5, z * 1.1) > 0.66 ? [1, 0.93, 0.8] : mr > 4 ? [0.9, 0.24, 0.3] : [0.25, 0.7, 0.75];
    else if (d < 2.1 && y < my && y > 1.9) c = [0.92, 0.84, 0.7];
  }
  if (y < 1.5 && y > -1.2 && n[1] > 0.5 && (base !== undefined || x > -6)) c = noise(x * 1.4, 0, z * 1.4) > 0.6 ? [0.74, 0.56, 0.38] : [0.83, 0.65, 0.44];          /* the beach */
  if (y < 0.35) { const d = smooth((0.35 - y) / 1.2); c = [mix(c[0], c[0] * 0.78 + 0.04, d), mix(c[1], c[1] * 0.86 + 0.05, d), mix(c[2], c[2] * 0.82 + 0.08, d)]; }
  return c;
}
/* surface nets: one corner inside every cell the surface passes through, joined across each crossed edge.
   The cave is carved one square block at a time, nearest first, so you can start playing at once */
const NX = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CELL) + 1, NY = Math.ceil((BOUNDS.y1 - BOUNDS.y0) / CELL) + 1, NZ = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CELL) + 1, CHUNK = 30;
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function rockChunk(i0, k0) {
  const i1 = Math.min(i0 + CHUNK, NX - 1), k1 = Math.min(k0 + CHUNK, NZ - 1), a0 = i0 - 1, c0 = k0 - 1, nx = i1 - a0 + 1, nz = k1 - c0 + 1, ny = NY;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  const at = (i, j, k) => sdf(BOUNDS.x0 + (i + a0) * CELL, BOUNDS.y0 + j * CELL, BOUNDS.z0 + (k + c0) * CELL), B = 4;
  let any = false, neg = false, pos = false;
  for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let e = 0; e < nx; e += B) {
    const mid = at(e + 1.5, b + 1.5, c + 1.5), far = Math.abs(mid) > 3.4;
    for (let k = c; k < Math.min(c + B, nz); k++) for (let j = b; j < Math.min(b + B, ny); j++) for (let i = e; i < Math.min(e + B, nx); i++) { const v = far ? mid : at(i, j, k); val[id(i, j, k)] = v; if (v < 0) neg = true; else pos = true; }
  }
  if (!neg || !pos) return [];
  const vert = new Map(), cube = new Float64Array(8);
  const vertex = (i, j, k) => {
    const key = id(i, j, k); let v = vert.get(key); if (v !== undefined) return v;
    for (let c = 0; c < 8; c++) cube[c] = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
    let x = 0, y = 0, z = 0, n = 0;
    for (const [p, q] of EDGES) { if ((cube[p] < 0) === (cube[q] < 0)) continue; const t = cube[p] / (cube[p] - cube[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2 & 1) + ((q >> 2 & 1) - (p >> 2 & 1)) * t; n++; }
    if (!n) v = null;
    else {
      const p = [BOUNDS.x0 + (i + a0 + x / n) * CELL, BOUNDS.y0 + (j + y / n) * CELL, BOUNDS.z0 + (k + c0 + z / n) * CELL], s = probe(p[0], p[1], p[2]), no = [s.nx, s.ny, s.nz];
      let ao = 1; for (const [r, w] of [[0.5, 0.3], [1.3, 0.28], [3, 0.22]]) ao -= w * clamp(1 - sdf(p[0] + no[0] * r, p[1] + no[1] * r, p[2] + no[2] * r) / r, 0, 1);
      v = { p, c: rockColour(p, no), n: no, l: lightAt(p, no, clamp(ao, 0.22, 1)) };
    }
    vert.set(key, v); return v;
  };
  const out = [];
  const quad = (a, b, c, d, flip) => { if (!a || !b || !c || !d) return; for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) corner(out, v.p, v.n, v.c, v.l, 0); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = val[id(i, j, k)] < 0;
    if (a !== (val[id(i + 1, j, k)] < 0)) quad(vertex(i, j - 1, k - 1), vertex(i, j, k - 1), vertex(i, j, k), vertex(i, j - 1, k), !a);
    if (a !== (val[id(i, j + 1, k)] < 0)) quad(vertex(i - 1, j, k - 1), vertex(i - 1, j, k), vertex(i, j, k), vertex(i, j, k - 1), !a);
    if (a !== (val[id(i, j, k + 1)] < 0)) quad(vertex(i - 1, j - 1, k), vertex(i, j - 1, k), vertex(i, j, k), vertex(i - 1, j, k), !a);
    out;
  }
  return out;
}
/* a mesh with a box round it, so what is behind you or lost in the haze is not drawn */
function boxed(data) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < data.length; i += 13) for (let n = 0; n < 3; n++) { const v = data[i + n]; if (v < lo[n]) lo[n] = v; if (v > hi[n]) hi[n] = v; }
  return { lo, hi };
}
/* cut a big pile of triangles into square blocks of the cave */
function inBlocks(data, lift) {
  const bins = new Map();
  for (let i = 0; i < data.length; i += 39) { const k = Math.floor(data[i] / 12) + ',' + Math.floor(data[i + 2] / 12); let b = bins.get(k); if (!b) bins.set(k, b = []); for (let j = 0; j < 39; j++) b.push(data[i + j]); }
  return [...bins.values()].map(d => { const box = boxed(d); if (lift) { box.lo[1] = -12; box.hi[1] = 24; } return { data: d, box }; });
}
function seen(box, VP, eye) {
  if (Math.hypot(Math.max(box.lo[0] - eye[0], 0, eye[0] - box.hi[0]), Math.max(box.lo[2] - eye[2], 0, eye[2] - box.hi[2])) > (Deep.way ? 80 : 62)) return false;
  let l = 0, r = 0, t = 0, b = 0, back = 0;
  for (let c = 0; c < 8; c++) { const x = c & 1 ? box.hi[0] : box.lo[0], y = c & 2 ? box.hi[1] : box.lo[1], z = c & 4 ? box.hi[2] : box.lo[2]; const cx = VP[0] * x + VP[4] * y + VP[8] * z + VP[12], cy = VP[1] * x + VP[5] * y + VP[9] * z + VP[13], w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; if (cx < -w) l++; if (cx > w) r++; if (cy < -w) b++; if (cy > w) t++; if (w < 0) back++; }
  return l < 8 && r < 8 && t < 8 && b < 8 && back < 8;
}

/* ---------- the things in the cave ---------- */
function onFloor(x, z, from) { const y = from === undefined ? 20 : from; if (from !== undefined && sdf(x, y, z) < 0) return null; const t = cast(x, y, z, 0, -1, 0, 36); return t < 0 ? null : y - t; }
function onRoof(x, z, from) { if (sdf(x, from, z) < 0) return null; const t = cast(x, from, z, 0, 1, 0, 24); return t < 0 ? null : from + t; }
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function crystalSpots() {
  const spots = [[-27, -13, 0], [-19, 13, 0], [-6, 15.5, 1], [3, -17, 2], [14, 14, 0], [22, -13, 1], [27, 3, 2], [13, -2, 1], [19, 3, 0], [9, -9, 2], [-24, -2, 2], [25, -4, 0], [1.5, -19, 1], [-60, -8, 1], [-45, 14, 0], [-35, -6, 2], [-22, -42, 0], [6, -38, 1], [-11, -47, 2], [58, -9, 0], [61, 7, 1], [44, 13, 2]];
  const cols = [[0.45, 0.95, 1], [0.82, 0.55, 1], [1, 0.55, 0.75]], out = [];
  for (const [x, z, c] of spots) { const y = onFloor(x, z, x === 1.5 ? 10 : z === 15.5 ? 10 : 9); if (y === null) continue; out.push({ p: [x, y, z], c: cols[c] }); GLOWS.push({ p: [x, y + 1.1, z], c: cols[c].map(v => v * (y < 0 ? 0.95 : 0.75)), r: y < 0 ? 8 : 6.5 }); }
  return out;
}
function mushroomSpots() {
  const out = [];
  for (const [x, z] of [[-17, -12], [-4, 12], [-10, -13], [-25, 8], [28, -6], [27, 2], [-2, -14], [-20, 1], [-44, 10], [-55, -6], [-40, 0], [-58, 11], [-47, -10], [-20, -36], [0, -34], [-32, -22]]) { const y = onFloor(x, z, 14); if (y === null || y < 0.3) continue; out.push([x, y, z]); GLOWS.push({ p: [x, y + 0.9, z], c: [0.55, 0.3, 0.12], r: 4.5 }); }
  return out;
}
function buildProps(crystals, shrooms) {
  const out = [], lit = (p, ao) => lightAt(p, [0, 1, 0], ao === undefined ? 1 : ao);
  for (const q of crystals) {
    const [x, y, z] = q.p;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, d = i ? 0.35 + rnd() * 0.55 : 0, len = i ? 0.5 + rnd() * 1 : 1.9, w = i ? 0.1 + rnd() * 0.1 : 0.27;
      const base = [x + Math.cos(a) * d, y - 0.25, z + Math.sin(a) * d], tip = [base[0] + Math.cos(a) * d * 0.7, base[1] + len, base[2] + Math.sin(a) * d * 0.7];
      const axis = norm(sub(tip, base)), s = norm(cross(axis, [0.3, 0, 1])), t = cross(axis, s), shoulder = [base[0] + (tip[0] - base[0]) * 0.75, base[1] + (tip[1] - base[1]) * 0.75, base[2] + (tip[2] - base[2]) * 0.75];
      const ring = (p, r) => Array.from({ length: 6 }, (_, k) => { const g = k * 1.0472; return [p[0] + (s[0] * Math.cos(g) + t[0] * Math.sin(g)) * r, p[1] + (s[1] * Math.cos(g) + t[1] * Math.sin(g)) * r, p[2] + (s[2] * Math.cos(g) + t[2] * Math.sin(g)) * r]; });
      const a0 = ring(base, w), a1 = ring(shoulder, w * 1.05);
      for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, sh = 0.72 + (k % 3) * 0.17, col = q.c.map(v => v * sh); tri(out, a0[k], a0[j], a1[j], col, WHITE1, 0.72); tri(out, a0[k], a1[j], a1[k], col, WHITE1, 0.72); tri(out, a1[k], a1[j], tip, col.map(v => Math.min(1, v * 1.25)), WHITE1, 0.85); }
    }
  }
  for (const [x, y, z] of shrooms) for (let i = 0; i < 5; i++) {
    const a = i * 2.4, d = i ? 0.3 + rnd() * 0.6 : 0, h = i ? 0.25 + rnd() * 0.45 : 0.95, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = onFloor(px, pz, y + 1.5);
    if (py === null) continue;
    tube(out, [px, py - 0.1, pz], [px + 0.04, py + h, pz], h * 0.13, h * 0.09, [0.95, 0.88, 0.76], lit([px, py + 0.5, pz]), 0.15, 14);
    ball(out, [px + 0.04, py + h, pz], [h * 0.48, h * 0.27, h * 0.48], [1, 0.52, 0.2], WHITE1, 0.62, 24, 14);
    for (let k = 0; k < 4; k++) ball(out, [px + Math.cos(k * 1.7) * h * 0.28, py + h + h * 0.2, pz + Math.sin(k * 1.7) * h * 0.28], [h * 0.07, h * 0.05, h * 0.07], [1, 0.93, 0.75], WHITE1, 0.8, 8, 6);
  }
  /* stalactites */
  for (let i = 0; i < 520; i++) {
    const x = -64 + rnd() * 128, z = -49 + rnd() * 68; if (Math.hypot(x - SKY.x, z - SKY.z) < 6 || Math.hypot(x - ROPE.x, z - ROPE.z) < 3) continue;
    const y = onRoof(x, z, 9); if (y === null) continue; const len = 0.5 + rnd() * rnd() * 3, col = rockColour([x, y - 1, z], [0, -1, 0]), l = lightAt([x, y - len * 0.6, z], [0, -0.3, 0.95], 0.85);
    tube(out, [x, y + 0.3, z], [x + (rnd() - 0.5) * 0.2, y - len, z + (rnd() - 0.5) * 0.2], 0.2 + len * 0.12, 0.02, col, l, 0, 14);
  }
  /* pebbles and boulders */
  for (let i = 0; i < 650; i++) {
    const x = -64 + rnd() * 128, z = -49 + rnd() * 68, y = onFloor(x, z, 6); if (y === null) continue;
    const r = 0.08 + rnd() * rnd() * 0.42; ball(out, [x, y + r * 0.25, z], [r, r * 0.7, r * (0.8 + rnd() * 0.5)], rockColour([x, y + 0.4, z], [1, 0, 0]), lit([x, y + 0.6, z], 0.85), 0, 16, 11, 0.22);
  }
  /* an old camp by the start: a tent, a fire ring, crates */
  { const gy = onFloor(-15, 6, 8), L = lit([-15, gy + 1, 6]);
    const tent = (x, z) => { const a = [x - 1.3, gy - 0.1, z - 1.1], b = [x + 1.3, gy - 0.1, z - 1.1], c = [x, gy + 1.7, z - 1.1], d = [x - 1.3, gy - 0.1, z + 1.3], e = [x + 1.3, gy - 0.1, z + 1.3], f = [x, gy + 1.7, z + 1.3];
      tri(out, a, f, c, [0.93, 0.34, 0.24], L); tri(out, a, d, f, [0.93, 0.34, 0.24], L); tri(out, b, c, f, [0.98, 0.5, 0.3], L); tri(out, b, f, e, [0.98, 0.5, 0.3], L); tri(out, a, c, b, [0.62, 0.2, 0.18], L); tube(out, c, f, 0.05, 0.05, [0.35, 0.24, 0.16], L, 0, 6); };
    tent(-16.6, 7.4);
    for (let i = 0; i < 9; i++) ball(out, [-13.6 + Math.cos(i * 0.7) * 0.55, gy + 0.08, 6.4 + Math.sin(i * 0.7) * 0.55], [0.17, 0.13, 0.17], [0.55, 0.5, 0.5], L, 0, 8, 6, 0.4);
    for (let i = 0; i < 3; i++) tube(out, [-13.6 + Math.cos(i * 2.1) * 0.38, gy + 0.08, 6.4 + Math.sin(i * 2.1) * 0.38], [-13.6, gy + 0.42, 6.4], 0.08, 0.05, [0.45, 0.28, 0.14], L, 0, 7);
    for (let i = 0; i < 5; i++) ball(out, [-13.6 + (rnd() - 0.5) * 0.25, gy + 0.3 + i * 0.09, 6.4 + (rnd() - 0.5) * 0.25], [0.13 - i * 0.02, 0.22 - i * 0.03, 0.13 - i * 0.02], i < 2 ? [1, 0.45, 0.08] : [1, 0.8, 0.25], WHITE1, 0.95, 9, 7);
    GLOWS.push({ p: [-13.6, gy + 0.7, 6.4], c: [0.9, 0.42, 0.14], r: 7 });
  }
  /* the chest at the bottom of the lake, and the flag on the far bank */
  { const y = onFloor(19, -2, -5), x = 19, z = -2, L = [0.75, 0.95, 1.1], box = (cx, cy, cz, w, h, d, col, g) => { const p = i => [cx + (i & 1 ? w : -w), cy + (i & 2 ? h : -h), cz + (i & 4 ? d : -d)]; for (const f of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) { tri(out, p(f[0]), p(f[1]), p(f[2]), col, L, g); tri(out, p(f[0]), p(f[2]), p(f[3]), col, L, g); } };
    if (y !== null) { GLOWS.push({ p: [x, y + 1.5, z], c: [0.8, 0.6, 0.15], r: 6 }); for (let i = 0; i < 14; i++) ball(out, [x + (rnd() - 0.5) * 2.4, y + 0.08, z + (rnd() - 0.5) * 2], [0.13, 0.035, 0.13], [1, 0.8, 0.22], WHITE1, 0.55, 8, 5); }
    const fy = onFloor(26, -3, 8); if (fy !== null) { tube(out, [26, fy - 0.2, -3], [26, fy + 3.2, -3], 0.07, 0.05, [0.62, 0.45, 0.24], lit([26, fy + 2, -3]), 0, 8); tri(out, [26, fy + 3.15, -3], [27.6, fy + 2.7, -3], [26, fy + 2.25, -3], [1, 0.82, 0.14], lit([26, fy + 3, -3]), 0.2); }
  }
  /* the rope's anchor */
  { const top = onRoof(ROPE.x, ROPE.z, 9) || 18; tube(out, [ROPE.x, ROPE.y, ROPE.z], [ROPE.x, top + 0.4, ROPE.z], 0.05, 0.05, [0.72, 0.56, 0.3], lit([ROPE.x, ROPE.y, ROPE.z]), 0, 7); ball(out, [ROPE.x, ROPE.y, ROPE.z], [0.17, 0.17, 0.17], [0.35, 0.37, 0.45], lit([ROPE.x, ROPE.y, ROPE.z]), 0, 10, 8); }
  life.buildStuff(out, lit, onFloor);
  /* the sky, seen up through the hole */
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832; tri(out, [SKY.x, 23.6, SKY.z], [SKY.x + Math.cos(a) * 9, 23.5, SKY.z + Math.sin(a) * 9], [SKY.x + Math.cos(b) * 9, 23.5, SKY.z + Math.sin(b) * 9], [0.6, 0.82, 1], [1, 1, 1], 1); }
  return out;
}
/* things that sway: grass on the dry side, weed under water */
function buildPlants() {
  const out = [];
  const blade = (x, y, z, h, w, col, L, a) => {
    const sx = Math.cos(a), sz = Math.sin(a), bend = (0.25 + Math.abs(Math.sin(a * 3)) * 0.35) * h * (Math.sin(a * 7) < 0 ? -1 : 1), n = norm([sz, 1.1, -sx]), N = 4;
    const pt = (i, side) => { const k = i / N, wide = w * 1.25 * (1 - k * k) + 0.004, o = bend * k * k; return [x + sx * wide * side - sz * o, h * (k - 0.12 * k * k), z + sz * wide * side + sx * o, k]; };
    for (let i = 0; i < N; i++) { const A = pt(i, -1), B = pt(i, 1), C = pt(i + 1, 1), D = pt(i + 1, -1); for (const q of [A, B, C, A, C, D]) { const t = 0.62 + q[3] * 0.78; out.push(q[0], q[1], q[2], n[0], n[1], n[2], col[0] * t, col[1] * t, col[2] * t, L[0], L[1], L[2], y); } }
  };
  for (let i = 0; i < 3600; i++) {
    const x = -64 + rnd() * 128, z = -49 + rnd() * 68, y = onFloor(x, z, 12); if (y === null) continue;
    const s = probe(x, y + 0.05, z); if (s.ny < 0.75) continue;
    const under = y < -1;
    if (!under && (y < 0.5 || (noise(x * 0.3, y * 0.3, z * 0.3) < 0.5 && Math.hypot(x - SKY.x, z - SKY.z) > 9))) continue;
    const L = lightAt([x, y + 0.3, z], [0, 1, 0], 0.95), col = under ? (i % 3 ? [0.16, 0.55, 0.38] : [0.55, 0.28, 0.6]) : (i % 5 === 0 ? [0.72, 0.72, 0.24] : [0.36, 0.62, 0.2]);
    const many = under ? 4 : 7;
    for (let k = 0; k < many; k++) blade(x + (rnd() - 0.5) * 0.7, y - 0.05, z + (rnd() - 0.5) * 0.7, under ? Math.min(0.8 + rnd() * 1.9, -y - 0.35) : 0.25 + rnd() * 0.5, under ? 0.09 : 0.045, col, L, rnd() * 6.28);
    if (!under && i % 9 === 0) { const fc = i % 18 ? [1, 0.45, 0.6] : [1, 0.92, 0.5]; for (let k = 0; k < 3; k++) { const fx = x + (rnd() - 0.5) * 0.6, fz = z + (rnd() - 0.5) * 0.6, h = 0.35 + rnd() * 0.25; blade(fx, y - 0.05, fz, h, 0.02, [0.3, 0.55, 0.18], L, rnd() * 6); for (let q = 0; q < 5; q++) { const a = q * 1.2566; [[0, 0], [Math.cos(a) * 0.13, Math.sin(a) * 0.13], [Math.cos(a + 1.1) * 0.13, Math.sin(a + 1.1) * 0.13]].forEach(([ox, oz]) => out.push(fx + ox, h, fz + oz, 0, 1, 0, fc[0], fc[1], fc[2], L[0], L[1], L[2], y - 0.05)); } } }
  }
  life.buildGreens(out, (p, ao) => lightAt(p, [0, 1, 0], ao), onFloor);
  return out;
}
/* plants are stored with their height above the ground in y (so only the tips sway); put them back at their real height */
function raisePlants(data) { const out = []; for (let i = 0; i < data.length; i += 13) { const v = data.slice(i, i + 13); out.push(v); } return out; }
function uploadPlants(data) {
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 3, 9], [4, 1, 12]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, at * 4); });
  gl.bindVertexArray(null); return { vao, count: data.length / 13 };
}

/* ---------- the water surface, knowing how close the rock is at every point ---------- */
function buildWater() {
  const out = [], S = 0.6, x0 = -26, x1 = 68, z0 = -52, z1 = 22;
  const at = (x, z) => [x, WATER, z, sdf(x, -0.05, z)];
  for (let x = x0; x < x1; x += S) for (let z = z0; z < z1; z += S) {
    const a = at(x, z), b = at(x + S, z), c = at(x + S, z + S), d = at(x, z + S);
    if (a[3] < -0.5 && b[3] < -0.5 && c[3] < -0.5 && d[3] < -0.5) continue;
    for (const q of [a, b, c, a, c, d]) out.push(...q);
  }
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12); gl.bindVertexArray(null);
  return { vao, count: out.length / 4 };
}
function buildBeam() {
  const out = [], top = 22;
  for (const [spread, strength] of [[0.55, 0.075], [0.85, 0.045]]) for (let i = 0; i < 28; i++) {
    const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832, p = (q, y, r) => [SKY.x + Math.cos(q) * r, y, SKY.z + Math.sin(q) * r];
    const t0 = p(a, top, SKY.r * spread), t1 = p(b, top, SKY.r * spread), b0 = p(a, 1, SKY.r * spread * 1.8), b1 = p(b, 1, SKY.r * spread * 1.8);
    for (const [q, v] of [[t0, strength], [b0, 0], [b1, 0], [t0, strength], [b1, 0], [t1, strength]]) out.push(...q, v);
  }
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12); gl.bindVertexArray(null);
  return { vao, count: out.length / 4 };
}

/* ---------- the explorer: round, bright and a bit silly ---------- */
const part = build => { const o = []; build(o); return upload(o); };
function inked() { return part; }          /* (nothing is outlined any more: it all matches the cave) */
const GLOVE = [0.95, 0.3, 0.2], CUFF = [1, 0.88, 0.55], SKIN = [0.93, 0.62, 0.43], JACKET = [1, 0.72, 0.1], TEAL = [0.1, 0.55, 0.6], DARK = [0.2, 0.17, 0.26], BOOT = [0.42, 0.22, 0.12], PACK = [0.9, 0.3, 0.22], HELM = [0.95, 0.27, 0.2], EYE = [1, 1, 1], BLACK = [0.05, 0.04, 0.08];
const BODY = {
  rope: part(o => { tube(o, [0, 0, 0], [0, -1, 0], 0.055, 0.055, [0.8, 0.62, 0.34], null, 0, 8); }),
  leaf: part(o => { for (const [a, b, c] of [[[0.04, 0, 0], [0.17, 0.02, -0.085], [0.32, 0, 0]], [[0.04, 0, 0], [0.32, 0, 0], [0.17, 0.02, 0.085]]]) { tri(o, a, b, c, [0.38, 0.68, 0.18], [1.1, 1.1, 0.9]); tri(o, a, c, b, [0.3, 0.56, 0.14], [1.1, 1.1, 0.9]); } tube(o, [0, 0, 0], [0.3, 0.012, 0], 0.007, 0.004, [0.24, 0.42, 0.1], null, 0, 5); }),
  knot: part(o => ball(o, [0, 0, 0], [0.085, 0.085, 0.085], [0.6, 0.44, 0.22], null, 0, 10, 8)),
  bubble: part(o => ball(o, [0, 0, 0], [1, 1, 1], [0.8, 0.96, 1], [1.2, 1.2, 1.2], 0.55, 8, 6)),
  drop: part(o => ball(o, [0, 0, 0], [1, 1, 1], [0.85, 0.96, 1], null, 0.75, 7, 5)),
  mote: part(o => ball(o, [0, 0, 0], [1, 1, 1], [0.75, 0.95, 0.9], null, 0.55, 6, 4)),
  crumb: part(o => ball(o, [0, 0, 0], [1, 0.8, 1], [1, 0.94, 0.66], null, 0.15, 6, 4)),
  firefly: part(o => ball(o, [0, 0, 0], [1, 1, 1], [1, 0.94, 0.62], null, 1, 6, 4)),
  /* what drifts through each cavern, and the confetti for the gold */
  snow: part(o => ball(o, [0, 0, 0], [1, 0.45, 1], [1, 1, 1], null, 1, 6, 3)),
  ember: part(o => ball(o, [0, 0, 0], [1, 1.4, 1], [1, 0.52, 0.12], null, 1, 5, 3)),
  petal: part(o => ball(o, [0, 0, 0], [1.6, 0.3, 1], [1, 0.62, 0.78], null, 0.45, 6, 3)),
  leafbit: part(o => ball(o, [0, 0, 0], [1.7, 0.28, 0.9], [0.55, 0.82, 0.22], null, 0.25, 6, 3)),
  drip: part(o => ball(o, [0, 0, 0], [0.55, 2.4, 0.55], [0.7, 0.9, 1], null, 0.4, 5, 3)),
  ash: part(o => ball(o, [0, 0, 0], [1.2, 0.5, 1], [0.62, 0.58, 0.6], null, 0.15, 5, 3)),
  con0: part(o => ball(o, [0, 0, 0], [1.4, 0.3, 0.9], [1, 0.25, 0.3], null, 0.5, 5, 3)),
  con1: part(o => ball(o, [0, 0, 0], [1.4, 0.3, 0.9], [1, 0.8, 0.15], null, 0.5, 5, 3)),
  con2: part(o => ball(o, [0, 0, 0], [1.4, 0.3, 0.9], [0.25, 0.75, 1], null, 0.5, 5, 3)),
  con3: part(o => ball(o, [0, 0, 0], [1.4, 0.3, 0.9], [0.45, 0.95, 0.35], null, 0.5, 5, 3)),
  grit: part(o => ball(o, [0, 0, 0], [1, 0.6, 0.8], [0.8, 0.66, 0.45], null, 0, 5, 3)),
  spore: part(o => ball(o, [0, 0, 0], [1, 1, 1], [0.6, 1, 0.92], null, 0.8, 6, 4)),
  spark: part(o => ball(o, [0, 0, 0], [1, 1, 1], [1, 0.72, 0.3], null, 1, 6, 4)),
  dust: part(o => ball(o, [0, 0, 0], [1, 0.75, 1], [0.86, 0.7, 0.5], null, 0.1, 9, 7)),
  shadow5: part(o => { for (const [g, up] of [[1.22, 0.04], [1.08, 0.046], [0.94, 0.052], [0.8, 0.058], [0.64, 0.064]]) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; tri(o, [0, up, 0], [Math.cos(b) * g, up, Math.sin(b) * g], [Math.cos(a) * g, up, Math.sin(a) * g], [0, 0, 0], [0, 0, 0]); } }),
  shadow: part(o => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; tri(o, [0, 0, 0], [Math.cos(b), 0, Math.sin(b)], [Math.cos(a), 0, Math.sin(a)], [0, 0, 0], [0, 0, 0]); } }),
  shark: part(o => { const BACK = [0.3, 0.4, 0.55], BELLY = [0.93, 0.95, 0.98];
    const at = z => { const k = clamp((z + 1.8) / 3.6, 0, 1); return Math.sin(Math.pow(k, 0.62) * Math.PI) * 0.52 + 0.05; };
    const N = 30, S = 18; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const pt = (a, b) => { const z = -1.8 + a / N * 3.6, r = at(z), q = b / S * 6.2832; return { p: [Math.cos(q) * r * 0.82, Math.sin(q) * r, z], n: norm([Math.cos(q), Math.sin(q) * 0.85, (at(z - 0.1) - at(z + 0.1)) * 3]), q: Math.sin(q) }; }; const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); for (const v of [a, b, c, a, c, d]) corner(o, v.p, v.n, v.q < -0.18 ? BELLY : BACK, WHITE1, 0); }
    const fin = (pts, col) => { tri(o, pts[0], pts[1], pts[2], col); tri(o, pts[0], pts[2], pts[1], col); };
    fin([[0, 0.45, -0.45], [0, 1.25, 0.3], [0, 0.42, 0.35]], BACK); fin([[0.3, -0.15, -0.6], [1.15, -0.45, 0.15], [0.3, -0.2, -0.05]], BACK); fin([[-0.3, -0.15, -0.6], [-1.15, -0.45, 0.15], [-0.3, -0.2, -0.05]], BACK); fin([[0, 0.22, 1.15], [0, 0.55, 1.45], [0, 0.18, 1.45]], BACK);
    for (const x of [-1, 1]) { ball(o, [x * 0.3, 0.13, -1.28], [0.085, 0.095, 0.085], EYE, null, 0.4, 10, 8); ball(o, [x * 0.355, 0.13, -1.33], [0.045, 0.055, 0.04], BLACK, null, 0, 8, 6); tube(o, [x * 0.2, 0.27, -1.36], [x * 0.37, 0.21, -1.17], 0.025, 0.025, BACK, null, 0, 6); for (let k = 0; k < 3; k++) tube(o, [x * 0.415, 0.02, -0.72 + k * 0.13], [x * 0.39, -0.2, -0.69 + k * 0.13], 0.012, 0.012, [0.16, 0.22, 0.32], null, 0, 5); }
    ball(o, [0, -0.2, -1.3], [0.25, 0.085, 0.34], [0.35, 0.08, 0.12], null, 0, 14, 8);
    for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.5, x = Math.sin(a) * 0.23, z = -1.34 - Math.cos(a) * 0.27; tri(o, [x - 0.035, -0.13, z], [x + 0.035, -0.13, z], [x, -0.24, z - 0.01], BELLY, [1.3, 1.3, 1.3]); tri(o, [x + 0.035, -0.13, z], [x - 0.035, -0.13, z], [x, -0.24, z - 0.01], BELLY, [1.3, 1.3, 1.3]); } }),
  tail: part(o => { const BACK = [0.3, 0.4, 0.55]; const fin = pts => { tri(o, pts[0], pts[1], pts[2], BACK); tri(o, pts[0], pts[2], pts[1], BACK); }; tube(o, [0, 0, -0.1], [0, 0, 0.35], 0.13, 0.06, BACK); fin([[0, 0.04, 0.25], [0, 0.85, 0.85], [0, 0.02, 0.62]]); fin([[0, -0.04, 0.25], [0, -0.02, 0.62], [0, -0.55, 0.72]]); })
};

/* sculpt a shape: field(x,y,z) is below 0 inside it, colour(x,y,z,normal) paints it, lo..hi is the box it lives in */
function sculpt(out, field, colour, lo, hi, C, glow) {
  const N = lo.map((v, c) => Math.ceil((hi[c] - v) / C) + 2), val = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) val[id(i, j, k)] = field(lo[0] + (i - 0.5) * C, lo[1] + (j - 0.5) * C, lo[2] + (k - 0.5) * C);
  const vert = new Map(), EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cube = new Float64Array(8);
  const vertex = (i, j, k) => {
    const key = id(i, j, k); let v = vert.get(key); if (v !== undefined) return v;
    for (let c = 0; c < 8; c++) cube[c] = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))];
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of EDGES) { if ((cube[a] < 0) === (cube[b] < 0)) continue; const t = cube[a] / (cube[a] - cube[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; n++; }
    if (!n) v = null; else {
      const p = [lo[0] + (i - 0.5 + x / n) * C, lo[1] + (j - 0.5 + y / n) * C, lo[2] + (k - 0.5 + z / n) * C], e = C * 0.5;
      const no = norm([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]);
      v = { p, n: no, c: colour(p[0], p[1], p[2], no) };
    }
    vert.set(key, v); return v;
  };
  const quad = (a, b, c, d, flip) => { if (a && b && c && d) for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) corner(out, v.p, v.n, v.c, WHITE1, glow || 0); };
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
    const a = val[id(i, j, k)] < 0;
    if (a !== (val[id(i + 1, j, k)] < 0)) quad(vertex(i, j - 1, k - 1), vertex(i, j, k - 1), vertex(i, j, k), vertex(i, j - 1, k), !a);
    if (a !== (val[id(i, j + 1, k)] < 0)) quad(vertex(i - 1, j, k - 1), vertex(i - 1, j, k), vertex(i, j, k), vertex(i, j, k - 1), !a);
    if (a !== (val[id(i, j, k + 1)] < 0)) quad(vertex(i - 1, j - 1, k), vertex(i, j - 1, k), vertex(i, j, k), vertex(i - 1, j, k), !a);
  }
}

/* draw with the far sides only: how the black edge round a chimp is made */
function culled(fn) { const was = gl.isEnabled(gl.CULL_FACE); gl.enable(gl.CULL_FACE); fn(); if (!was) gl.disable(gl.CULL_FACE); }
/* which skin goes with a body colour, and painting it on to a sculpted shape */
const kindOf = col => { const id = col.join(), i = (kit.skins || []).indexOf(id); return i >= 0 ? i + 1 : (kit.leather || []).includes(id) ? 7 : 6; };
function hide(data, col) {
  const kind = kindOf(col);
  for (let i = 0; i < data.length; i += 13) { data[i + 9] = data[i]; data[i + 10] = data[i + 1]; data[i + 11] = data[i + 2]; data[i + 12] = -kind; }
  return data;
}

/* ---------- the cave, built once ---------- */
let kit, world, props, plants, sheet, light_, cascade, shafts, life, moves, fallAt, hero, gear, view3, garden;
const bend = (amp, phase, big) => gl.uniform3f(solid.u('uBend'), amp, phase, big || 0);
const queue = [];
function carve() { const [i, k] = queue.shift(), data = rockChunk(i, k); if (data.length) world.push({ mesh: upload(data), box: boxed(data) }); }
function build() {
  kit = { sound: monkeySound, beat: () => myBeat(), inked, culled, hide, kindOf, ownBody: () => ownBody(), looking: () => cam.pitch, ropePoint: (g, l) => Deep.ropePoint(g, l), sculpt, SKY, action: () => action, draw, stream, ball, tube, tri, corner, part, upload, draw, M, size, move, rx, ry, rz, norm, cross, sub, probe, sdf, cast, noise, hash, clamp, mix, smooth, sea: () => WATER, rockColour, lightIn, uploadPlants, strip, Items: DeepItems, hold: () => { const it = items.hand; if (!it) return null; const T = DeepItems.TYPES[it.type]; return { wrapping: it.type === 'bandage' && items.eating > 0, wrap: T.wrap, mine: T.mine, grip: T.grip, r: T.half || T.r, big: T.weight >= 3 && it.type !== 'buddy' && it.type !== 'friend', over: it.type === 'buddy' || it.type === 'friend', charge: items.charge, eating: items.eating }; }, get G() { return G; } };
  kit.tint = () => hero ? hero.colours[Math.max(0, myColour())] : [1, 0.66, 0.1]; life = DeepLife(kit); kit.chimp = DeepChimp(kit); moves = DeepMoves(kit); kit.free = free; kit.ident = ident; hero = DeepHero(kit, moves); gear = DeepGear(kit); kit.life = life; meP = hero.person(0); budP = hero.person(1); guideP = hero.person(1); kit.gear = gear; garden = DeepGarden(kit); kit.garden = garden; view3 = DeepView(kit);
  const crystals = crystalSpots(), shrooms = mushroomSpots();
  GLOWS.push({ p: [-13.6, (onFloor(-15, 6, 8) || 1) + 0.7, 6.4], c: [0.5, 0.24, 0.08], r: 6 });
  const prop = buildProps(crystals, shrooms);
  for (const q of crystals) Deep.solid(q.p[0], q.p[2], 0.34, q.p[1] - 0.6, q.p[1] + 1.4);
  for (const [x, y, z] of shrooms) Deep.solid(x, z, 0.2, y - 0.6, y + 0.8);
  props = inBlocks(prop).map(b => ({ mesh: upload(b.data), box: b.box }));
  world = []; queue.length = 0;
  for (let i = 1; i < NX - 1; i += CHUNK) for (let k = 1; k < NZ - 1; k += CHUNK) queue.push([i, k, Math.hypot(BOUNDS.x0 + (i + CHUNK / 2) * CELL + 9, BOUNDS.z0 + (k + CHUNK / 2) * CELL - 3)]);
  queue.sort((p, q) => p[2] - q[2]);
  while (queue.length && queue[0][2] < 26) carve();
  /* plants keep the ground height in the glow slot: shift them in the shader by drawing each tuft at that height */
  const grass = buildPlants(), moved = [];
  const tufts = []; { const bins = new Map(); for (let i = 0; i < grass.length; i += 39) { const k = Math.floor(grass[i] / 12) + ',' + Math.floor(grass[i + 2] / 12); let b = bins.get(k); if (!b) bins.set(k, b = []); for (let j = 0; j < 39; j++) b.push(grass[i + j]); } for (const d of bins.values()) { const box = boxed(d); box.lo[1] = -12; box.hi[1] = 22; tufts.push({ mesh: uploadPlants(d), box }); } }
  plants = tufts;
  sheet = buildWater(); light_ = buildBeam(); shafts = buildShafts();
  fallAt = life.buildFall(onRoof); cascade = strip(fallAt.out, [3, 2]);
}
const fall = program(`
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP; out vec2 vU; void main(){ vU=aU; gl_Position=uVP*vec4(aP,1.0); }`, `
in vec2 vU; uniform float uTime; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float s=nz(vec2(vU.x*9.0, vU.y*14.0-uTime*7.0)), t=nz(vec2(vU.x*23.0, vU.y*40.0-uTime*13.0));
  float a=smoothstep(0.35,0.85,s*0.7+t*0.45); vec3 c=mix(vec3(0.35,0.7,0.82),vec3(0.95,0.99,1.0),a); o=vec4(c, (0.16+a*0.55)*smoothstep(0.0,0.04,vU.y)+smoothstep(0.9,1.0,vU.y)*0.35); }`);
const rays = program(`
layout(location=0) in vec3 aP; layout(location=1) in float aA; uniform mat4 uVP; uniform float uTime; out float vA; out vec3 vW;
void main(){ vA=aA; vec3 w=aP; w.x+=sin(uTime*0.4+aP.z)*0.6*step(aA,0.01); vW=w; gl_Position=uVP*vec4(w,1.0); }`, `
in float vA; in vec3 vW; uniform float uTime; uniform vec3 uEye; out vec4 o;
void main(){ float k=0.6+0.4*sin(uTime*1.1+vW.x*0.9+vW.z*0.7); o=vec4(vec3(0.35,0.8,0.85)*vA*k*smoothstep(0.5,4.0,length(vW-uEye)),1.0); }`);
function strip(data, sizes) { const vao = gl.createVertexArray(), buf = gl.createBuffer(), n = sizes.reduce((x, y) => x + y, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); let at = 0; sizes.forEach((c, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, gl.FLOAT, false, n * 4, at * 4); at += c; }); gl.bindVertexArray(null); return { vao, count: data.length / n }; }
function buildShafts() { const out = []; for (let n = 0; n < 16; n++) { const x = 3 + (n * 5.7) % 23, z = -13 + (n * 9.3) % 26, w = 0.4 + (n % 3) * 0.3, lean = 1.6; for (const [dx, dz] of [[w, 0], [0, w]]) { const t0 = [x - dx, -0.1, z - dz, 0.05], t1 = [x + dx, -0.1, z + dz, 0.05], b0 = [x - dx * 2 + lean, -8.5, z - dz * 2, 0], b1 = [x + dx * 2 + lean, -8.5, z + dz * 2, 0]; for (const q of [t0, t1, b1, t0, b1, b0]) out.push(...q); } } return strip(out, [3, 1]); }
/* a dim cavern: the whole picture is turned down a little, least in the middle where you are (your lamp) */
const dusk = program(`
out vec2 vS; void main(){ vec2 p=vec2(gl_VertexID==1?3.0:-1.0, gl_VertexID==2?3.0:-1.0); vS=p; gl_Position=vec4(p,0.0,1.0); }`, `
in vec2 vS; uniform float uDim; out vec4 o;
void main(){ float near=1.0-smoothstep(0.1,1.15,length(vS*vec2(1.0,0.9))); float k=mix(uDim, min(1.0,uDim+0.22), near); o=vec4(k*0.96, k*0.98, min(1.0,k*1.06), 1.0); }`);
let dim = 1;
/* about one cavern in three, the same for everybody, never the first */
const dimFor = (way, p) => { const r = way && way.roomAt(p.x, p.y, p.z); if (!r || !r.i) return 1; const h = Math.imul((way.seed % 100000) + r.i * 7919, 2654435761) >>> 9; return h % 3 ? 1 : h % 2 ? 0.56 : 0.68; };
const plantProg = program(`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aL; layout(location=4) in float aBase;
uniform mat4 uVP; uniform float uTime, uSea; out vec3 vW, vC, vL; void main(){ vec3 w=vec3(aP.x, aBase+aP.y, aP.z); float k=aP.y<0.0 ? aP.y*0.035 : aP.y*(aBase<uSea-1.0?0.14:0.1); w.x+=sin(uTime*1.5+aP.x*0.8+aP.z)*k; w.z+=cos(uTime*1.2+aP.z*0.9)*k*0.8; vW=w; vC=aC; vL=aL; gl_Position=uVP*vec4(w,1.0); }`, `
in vec3 vW, vC, vL; uniform vec3 uEye, uLamp; uniform float uUnder, uNoInk; out vec4 o;
void main(){ vec3 col=vC*vL; float far=length(uLamp-vW); col+=vC*vec3(1.0,0.78,0.5)*pow(clamp(1.0-far/11.0,0.0,1.0),2.0)*0.55; float d=length(vW-uEye);
  if(uUnder>0.5){ col*=vec3(0.62,0.9,1.0); col=mix(col,vec3(0.05,0.3,0.38),clamp(1.0-exp(-d*0.052),0.0,0.95)); } else col=mix(col,vec3(0.22,0.19,0.26),clamp(1.0-exp(-pow(d*0.017,1.5)),0.0,0.9));
  o=vec4(col,1.0-uNoInk); }`);

/* ---------- game, camera, controls ---------- */
const G = Deep.create();
let shot = null;          /* the menu's camera, while the menu is up */
const cam = { yaw: 2.6, pitch: -0.05, eye: [0, 0, 0] };
const CHEST = [19, -9, -2], CAMP = [-14, 2, 6.6];
let dip = 0, outside = 1, back = 3.2;          /* (always seen from behind) */
/* how far what you see trails behind where you really are, up and down */
let swung = 0, aim = null;          /* (swung: how far the camera has lifted to see over your head) */
let rideY = null, camFar = null, camOff = null;
let lag = 0, wasY = null, wasState = '', turning = 0;
function glide(dt) {
  const y = G.p.y, moved = wasY === null ? 0 : y - wasY; wasY = y;
  const onFoot = (G.state === 'walk' || G.state === 'climb') && Math.abs(moved) < 0.3;
  if (onFoot) lag = clamp(lag - moved, -0.35, 0.35); else if (Math.abs(moved) >= 0.3) lag = 0;
  lag *= Math.exp(-(onFoot ? 13 : 20) * dt);
  /* catching hold of rock at a slant, your head comes round to it, so both your hands are in front of you */
  if (G.state === 'climb' && wasState !== 'climb') turning = 0.45;
  wasState = G.state;
  if (turning > 0 && G.state === 'climb' && moves.wall.on) {
    turning -= dt; const n = moves.wall.n, off = Math.atan2(n[0], n[2]) - cam.yaw, e = 1 - Math.exp(-11 * dt);
    cam.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * e; cam.pitch += (clamp(cam.pitch, -0.25, 0.6) - cam.pitch) * e;
  }
}
const keys = {};
const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, held = { jump: false, dive: false, grab: false, run: false, take: false, throwing: false, use: false, drop: false };
let drag = null;
let eRope = true;          /* E is for the rope only if there was nothing to pick up when you pressed it */
addEventListener('keydown', e => { if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') || DeepAccounts.open()) return; if (e.code === 'KeyP' && !e.repeat) { toggleRoom(); return; } if (menu && menu.on) { if (e.code === 'Enter') play(); return; } if (e.code === 'KeyE' && !e.repeat) eRope = !items.focus; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); wake(); if (e.code === 'KeyZ' && !e.repeat) startEmote(); if (e.code === 'KeyY' && !e.repeat) hoot(); if (e.code === 'KeyR') reset(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
canvas.addEventListener('pointerdown', e => {
  wake();
  if (menu && menu.on) return;
  if (e.pointerType === 'mouse') { if (document.pointerLockElement === canvas && e.button === 0) held.throwing = true; if (canvas.requestPointerLock) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (err) { /* drag instead */ } } drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
  document.body.classList.add('touch');
  if (e.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (document.pointerLockElement === canvas) { cam.yaw -= e.movementX * 0.0022; cam.pitch = clamp(cam.pitch - e.movementY * 0.0022, -1.25, 1.05); return; }
  if (e.pointerId === stick.id) { stick.x = clamp((e.clientX - stick.ox) / 55, -1, 1); stick.y = clamp((e.clientY - stick.oy) / 55, -1, 1); return; }
  if (drag && e.pointerId === drag.id) { cam.yaw -= (e.clientX - drag.x) * 0.0048; cam.pitch = clamp(cam.pitch - (e.clientY - drag.y) * 0.0036, -1.25, 1.05); drag.x = e.clientX; drag.y = e.clientY; }
});
const release = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } if (drag && e.pointerId === drag.id) drag = null; };
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') held.throwing = false; }); addEventListener('pointerup', release); addEventListener('pointercancel', release);
/* on a phone you tap a pocket to take the thing out, and DANCE is its own button */
document.getElementById('slots').addEventListener('pointerdown', e => { const i = [...document.getElementById('slots').children].findIndex(c => c.contains(e.target)); if (i >= 0) { e.preventDefault(); e.stopPropagation(); held.slot = i; wake(); } });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { delete held.slot; });
document.getElementById('bhoot').addEventListener('pointerdown', e => { e.preventDefault(); wake(); hoot(); });
document.getElementById('bdance').addEventListener('pointerdown', e => { e.preventDefault(); wake(); startEmote(); });
for (const [id, k] of [['bjump', 'jump'], ['bdive', 'dive'], ['bgrab', 'grab'], ['brun', 'run'], ['btake', 'take'], ['bthrow', 'throwing'], ['buse', 'use'], ['bdrop', 'drop']]) { const el = document.getElementById(id); el.addEventListener('pointerdown', e => { e.preventDefault(); held[k] = true; wake(); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, () => { held[k] = false; }); }
/* ---------- a game controller (Xbox, PlayStation and the like): left stick moves, right stick looks ---------- */
const pad = { mx: 0, mz: 0, jump: false, run: false, dive: false, take: false, throwing: false, use: false, drop: false, slot: -1, pocket: 0, was: [] };
function padPoll(dt) {
  const list = navigator.getGamepads ? navigator.getGamepads() : [], g = [...list].find(q => q && q.connected && q.buttons.length > 9);
  if (!g) { if (pad.on) { Object.assign(pad, { on: false, mx: 0, mz: 0, jump: false, run: false, dive: false, take: false, throwing: false, use: false, drop: false, slot: -1, was: [] }); } return; }
  pad.on = true;
  const stickOf = (x, y) => { const l = Math.hypot(x || 0, y || 0); if (l < 0.18) return [0, 0]; const k = Math.min(1, (l - 0.18) / 0.78) / l; return [x * k, y * k]; };
  const [lx, ly] = stickOf(g.axes[0], g.axes[1]), [rx_, ry_] = stickOf(g.axes[2], g.axes[3]);
  const down = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.45)), hit = i => down(i) && !pad.was[i];
  if (g.buttons.some((b, i) => hit(i))) wake();
  if (menu && menu.on) {
    if (hit(0) || hit(9)) { if (!DeepAccounts.open()) play(); }
    Object.assign(pad, { mx: 0, mz: 0, jump: false, run: false, dive: false, take: false, throwing: false, use: false, drop: false, slot: -1 });
  } else {
    pad.mx = lx; pad.mz = -ly;
    cam.yaw -= rx_ * Math.abs(rx_) * 3.2 * dt; cam.pitch = clamp(cam.pitch - ry_ * Math.abs(ry_) * 2.2 * dt, -1.25, 1.05);
    if (hit(2)) eRope = !items.focus;
    pad.jump = down(0); pad.dive = down(1); pad.take = down(2); pad.use = down(3); pad.drop = down(4); pad.run = down(6) || down(10); pad.throwing = down(7);
    if (hit(5)) hoot();
    if (hit(12)) startEmote();
    if (hit(8)) DeepVoice.toggle();
    if (hit(9)) document.getElementById('tomenu').click();
    const turn = (hit(15) ? 1 : 0) - (hit(14) ? 1 : 0); if (turn) pad.pocket = (pad.pocket + turn + 4) % 4;
    pad.slot = turn ? pad.pocket : -1;          /* d-pad left and right: take that pocket's thing in your hand */
  }
  pad.was = g.buttons.map((b, i) => down(i));
}
const input = () => ({
  mx: clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x + pad.mx, -1, 1), mz: clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y + pad.mz, -1, 1),
  yaw: cam.yaw, pitch: cam.pitch, fp: false, jump: !!(keys.Space || held.jump || pad.jump), run: !!(keys.ShiftLeft || keys.ShiftRight || held.run || pad.run), dive: !!(keys.KeyC || keys.ControlLeft || held.dive || pad.dive), crouch: !!(keys.KeyC || keys.ControlLeft || held.dive || pad.dive),
  take: !!(keys.KeyE || held.take || pad.take), grab: !!(((keys.KeyE || pad.take) && eRope) || held.grab), drop: !!(keys.KeyQ || held.drop || pad.drop), use: !!(keys.KeyF || held.use || pad.use), throwing: !!(keys.KeyT || held.throwing || pad.throwing),
  slot: keys.Digit1 ? 0 : keys.Digit2 ? 1 : keys.Digit3 ? 2 : keys.Digit4 ? 3 : held.slot === undefined ? pad.slot : held.slot
});

/* ---------- sound: drips, splashes, breath and a nervous tune when the shark comes ---------- */
let ac = null, out = null, hush = null, soundOn = true;
function wake() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); hush = ac.createBiquadFilter(); hush.type = 'lowpass'; hush.frequency.value = 18000; out = ac.createGain(); out.gain.value = 0.5; out.connect(hush); hush.connect(ac.destination); }
    if (ac.state !== 'running') ac.resume();
  } catch (e) { /* no sound */ }
}
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !(e.target && e.target.tagName === 'INPUT')) { soundOn = !soundOn; if (out) out.gain.value = soundOn ? 0.5 : 0; } });
function tone(f0, f1, dur, vol, type, delay) { if (!ac) return; const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); }
let noiseBuf = null;
function hiss(dur, freq, vol, type) { if (!ac) return; if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type || 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02); }
let drip = 1.5, pulse = 0, stepBeat = 0;

/* ---------- the chimp's own noises, all made up on the spot ---------- */
function monkeySound(kind, x, y, z) {
  if (!ac) return;
  const near_ = x === undefined ? 1 : clamp(1 - Math.hypot(x - G.p.x, y - G.p.y, z - G.p.z) / 18, 0, 1); if (near_ <= 0) return;
  if (kind === 'thump') { tone(120, 40, 0.22, 0.45 * near_); hiss(0.07, 260, 0.35 * near_); }
  else if (kind === 'step' || kind === 'farstep') hiss(0.05, 320, (kind === 'step' ? 0.13 : 0.07) * near_);
  else if (kind === 'hoot') { tone(300, 520, 0.11, 0.09 * near_, 'triangle'); tone(420, 700, 0.12, 0.09 * near_, 'triangle', 0.13); }
  else if (kind === 'grunt') { tone(150, 85, 0.13, 0.14 * near_, 'sawtooth'); }
  else if (kind === 'ooh') { for (let i = 0; i < 4; i++) tone(330 + i * 55, 470 + i * 70, 0.1, 0.08 * near_, 'triangle', i * 0.14); tone(700, 980, 0.28, 0.09 * near_, 'sawtooth', 0.58); }
  else if (kind === 'screech') { for (let i = 0; i < 3; i++) tone(900 + i * 120, 620, 0.16, 0.07 * near_, 'sawtooth', i * 0.12); }
}
/* standing still: after four seconds you pound your chest, and again every so often. Z starts a dance */
let still = 0, emote = null, emoteNext = 0, struck = -1, falling = false;
const EMOTES = ['FLEX', 'DISCO', 'FLOSS', 'THE WAVE', 'BACKFLIP', 'BREAKDANCE', 'BELLY DRUM', 'STAR JUMPS', 'ROBOT'];
const myBeat = () => { if (still < 4 || emote || Math.floor((still - 4) / 6) % 2) return -1; const k = ((still - 4) % 6) / 0.34; return k < 4 ? k : -1; };
function alive(dt, inp) {
  const moving = Math.abs(inp.mx) + Math.abs(inp.mz) > 0.1 || inp.jump || inp.dive || inp.grab || inp.throwing || inp.use;
  still = G.state === 'walk' && !moving && !G.hurt && !items.hand && Math.hypot(G.v.x, G.v.z) < 0.4 ? still + dt : 0;
  if (emote && (moving || G.state !== 'walk' || G.hurt || items.hand || clock - emote.at > 8)) emote = null;
  const beat = myBeat(), hit = beat >= 0 && beat % 1 >= 0.6 ? Math.floor(beat) : -1;
  if (hit >= 0 && hit !== struck) monkeySound('thump'); struck = hit;
  if (G.state === 'air' && G.v.y < -13) { if (!falling) monkeySound('screech'); falling = true; } else if (G.state !== 'air') falling = false;
}
function startEmote() {
  if (G.state !== 'walk' || G.hurt || items.hand || (menu && menu.on) || Math.hypot(G.v.x, G.v.z) > 0.6) return;
  emote = { i: emoteNext, at: clock }; emoteNext = (emoteNext + 1) % EMOTES.length; still = 0;
  monkeySound('ooh'); say(EMOTES[emote.i]); sayT = 1.6;
}

/* ---------- animation: where every joint should be, eased so nothing ever snaps ---------- */
const POSE = { y: 0.55, lean: 0, roll: 0, twist: 0, head: 0, turn: 0, lift: 0, al: [0, 0.12, 0.25], ar: [0, 0.12, 0.25], ll: [0, 0.04, 0.1], lr: [0, 0.04, 0.1] };          /* limbs: swing, spread, bend */
let now = JSON.parse(JSON.stringify(POSE)), landed = 0, clock = 0;
function pose(dt) {
  const q = JSON.parse(JSON.stringify(POSE)), v = G.v, s = G.stride, flat = Math.hypot(v.x, v.z), t = clock;
  if (G.state === 'walk') {
    const run = clamp((flat - 4.2) / 2.2, 0, 1), k = clamp(flat / 4.1, 0, 1), a = Math.sin(s), c = Math.cos(s);
    if (k > 0.08) {
      q.y = 0.55 + Math.abs(c) * (0.05 + run * 0.05) * k; q.lean = -(0.08 + run * 0.3) * k; q.twist = a * 0.14 * k; q.roll = c * 0.035 * k; q.head = (0.04 + run * 0.18) * k;
      q.ll = [a * (0.75 + run * 0.35) * k, 0.04, 0.12 + Math.max(0, c) * (0.8 + run * 0.7) * k]; q.lr = [-a * (0.75 + run * 0.35) * k, 0.04, 0.12 + Math.max(0, -c) * (0.8 + run * 0.7) * k];
      q.al = [-a * (0.7 + run * 0.5) * k, 0.16, 0.35 + run * 1.0]; q.ar = [a * (0.7 + run * 0.5) * k, 0.16, 0.35 + run * 1.0];
      const g = moves.gait;
      if (g.wB > 0.5) { q.lean = 0.16 * k; q.head = -0.06; q.twist = -a * 0.08; q.ll = [-a * 0.55 * k, 0.07, 0.15 + Math.max(0, c) * 1.1 * k]; q.lr = [a * 0.55 * k, 0.07, 0.15 + Math.max(0, -c) * 1.1 * k]; q.al = [0.5 + a * 0.15, 0.6, 0.7]; q.ar = [0.5 - a * 0.15, 0.6, 0.7]; }
      else if (g.wS > 0.5) { const d = g.sg; q.lean = -0.04; q.twist = -d * 0.18; q.roll = -d * 0.11 * k; q.ll = [Math.max(0, c) * 0.3, 0.04 + a * 0.45 * -d * k, 0.15 + Math.max(0, c) * 0.8 * k]; q.lr = [Math.max(0, -c) * 0.3, 0.04 + a * 0.45 * -d * k, 0.15 + Math.max(0, -c) * 0.8 * k]; q.al = [0.15, (d < 0 ? 1.25 : 0.35) + a * 0.2, 0.4]; q.ar = [0.15, (d > 0 ? 1.25 : 0.35) + a * 0.2, 0.4]; }
    } else {          /* standing: breathe, look about */
      q.y = 0.55 + Math.sin(t * 2.2) * 0.008; q.turn = Math.sin(t * 0.45) * 0.45 * smooth((Math.sin(t * 0.21) + 0.2)); q.head = Math.sin(t * 0.9) * 0.05;
      q.al = [0.04, 0.14 + Math.sin(t * 2.2) * 0.025, 0.22]; q.ar = [0.04, 0.14 + Math.sin(t * 2.2) * 0.025, 0.22];
    }
  } else if (G.state === 'air') {
    const up = clamp(v.y / 6, -1, 1);
    if (up > 0) { q.al = [2.3 * up + 0.4, 0.45, 0.3]; q.ar = [1.2 * up, 0.6, 0.6]; q.ll = [1.1, 0.08, 1.5]; q.lr = [-0.2, 0.08, 0.35]; q.lean = -0.16; }
    else { const w = Math.sin(t * 17) * 0.4 * clamp(-v.y / 10, 0, 1); q.al = [1.5 + w, 1.1, 0.35]; q.ar = [1.5 - w, 1.1, 0.35]; q.ll = [0.45 - w * 0.6, 0.12, 0.6]; q.lr = [0.15 + w * 0.6, 0.12, 0.8]; q.lean = -0.06; q.head = -0.2; }
  } else if (G.state === 'climb') {
    const a = Math.sin(s), tired = G.stamina < 0.25 ? Math.sin(t * 38) * 0.04 : 0;
    q.y = 0.55 + Math.abs(a) * 0.05; q.lean = -0.08 + tired; q.twist = a * 0.2; q.roll = a * 0.08 + tired; q.head = 0.35; q.turn = -a * 0.2;
    q.al = [2.35 + a * 0.55, 0.4, 0.55 - a * 0.45]; q.ar = [2.35 - a * 0.55, 0.4, 0.55 + a * 0.45];
    q.ll = [0.75 - a * 0.55, 0.4, 1.35 - a * 0.6]; q.lr = [0.75 + a * 0.55, 0.4, 1.35 + a * 0.6];
  } else if (G.state === 'rope') {
    const a = Math.sin(s);
    q.al = [2.75 + a * 0.3, -0.16, 0.6 - a * 0.4]; q.ar = [2.45 - a * 0.3, -0.16, 0.85 + a * 0.4]; q.ll = [0.9 + a * 0.35, -0.02, 1.5 + a * 0.3]; q.lr = [0.65 - a * 0.35, -0.02, 1.25 - a * 0.3];
    q.lean = clamp(G.rope.vx * -Math.sin(G.face) + G.rope.vz * -Math.cos(G.face), -0.5, 0.5) * -0.5; q.head = 0.25;
  } else {          /* swimming */
    const under = G.p.y < WATER - 1.75, going = flat > 0.8 || Math.abs(v.y) > 1.2, fast = flat > 3.3;
    if (!going) {          /* treading water: sculling hands, slow bicycle kicks */
      q.lift = 0.02; q.lean = -0.12; q.head = 0.1; q.al = [0.75 + Math.sin(s) * 0.25, 1.05 + Math.cos(s) * 0.25, 0.7]; q.ar = [0.75 - Math.sin(s) * 0.25, 1.05 - Math.cos(s) * 0.25, 0.7];
      q.ll = [0.55 + Math.sin(s * 1.5) * 0.55, 0.3, 0.9 + Math.cos(s * 1.5) * 0.5]; q.lr = [0.55 - Math.sin(s * 1.5) * 0.55, 0.3, 0.9 - Math.cos(s * 1.5) * 0.5];
    } else if (under || !fast) {          /* breaststroke: reach, sweep wide, tuck, and a frog kick */
      const pitch = Math.atan2(v.y, Math.max(flat, 0.6)), c = (s * 0.75) % 6.2832, pull = c < 2.6 ? Math.sin(c / 2.6 * Math.PI) : 0, reach = c < 2.6 ? 1 - smooth(c / 2.6) : smooth((c - 2.6) / 2.2), kick = c > 2.6 && c < 4.8 ? Math.sin((c - 2.6) / 2.2 * Math.PI) : 0;
      q.lean = clamp(-1.42 + pitch, -2.7, -0.5); if (!under) q.lean = -1.0;
      q.head = under ? 0.95 : 0.85;
      q.al = [mix(0.9, 2.9, reach), 0.12 + pull * 1.35, 0.15 + pull * 0.7 + (c > 2.6 && c < 3.6 ? 1.2 : 0)]; q.ar = q.al.slice();
      q.ll = [0.1 + kick * 0.55, 0.06 + kick * 0.6, 0.15 + kick * 1.5]; q.lr = q.ll.slice(); q.lift = -0.05;
    } else {          /* front crawl: windmill arms, fluttering feet, a roll with each stroke */
      q.lean = -1.38; q.head = 0.95; q.roll = Math.sin(s * 0.55) * 0.28; q.turn = Math.max(0, Math.sin(s * 0.55)) * 0.7; q.lift = 0.06;
      const arm = ph => { const c = ((s * 0.55 + ph) % 6.2832) / 6.2832; return [3.15 - c * 6.2832, 0.16 + Math.sin(c * Math.PI) * 0.12, c > 0.5 ? 1.3 * Math.sin((c - 0.5) * 6.2832) : 0.15]; };
      q.al = arm(0); q.ar = arm(3.1416); q.ll = [Math.sin(s * 2.1) * 0.42, 0.05, 0.25 + Math.max(0, Math.sin(s * 2.1)) * 0.35]; q.lr = [-Math.sin(s * 2.1) * 0.42, 0.05, 0.25 + Math.max(0, -Math.sin(s * 2.1)) * 0.35];
    }
  }
  landed = Math.max(0, landed - dt * 4.5);
  if (landed > 0) { q.y -= landed * 0.2; q.ll[2] += landed * 1.2; q.lr[2] += landed * 1.2; q.ll[0] += landed * 0.6; q.lr[0] += landed * 0.6; q.al[1] += landed * 0.8; q.ar[1] += landed * 0.8; }
  const k = 1 - Math.exp(-(G.state === 'swim' ? 10 : 16) * dt);
  /* a windmilling arm must go on round, not spin back the long way */
  const ease = (a, b, angle) => { let d = b - a; if (angle) d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
  for (const key in q) { if (Array.isArray(q[key])) now[key] = now[key].map((a, i) => ease(a, q[key][i], i === 0)); else now[key] = ease(now[key], q[key]); }
}

/* ---------- specks: bubbles, spray, dust and rings on the water ---------- */
const bits = [], rings = [];
function spawn(kind, x, y, z, vx, vy, vz, s, life) { bits.push({ kind, p: [x, y, z], v: [vx, vy, vz], s, t: 0, life }); if (bits.length > 420) bits.shift(); }
function splashAt(x, z, big, level) { if (level === undefined) level = WATER; for (let i = 0; i < 26 * big; i++) { const a = Math.random() * 6.28, r = Math.random() * 2.6 * big; spawn('drop', x, level + 0.1, z, Math.cos(a) * r, 2 + Math.random() * 5 * big, Math.sin(a) * r, 0.035 + Math.random() * 0.055, 0.9); } rings.push({ x, z, r: 0.3, a: 1 }); rings.push({ x, z, r: 0.05, a: 0.8 }); while (rings.length > 8) rings.shift(); }
let spray = 0, ringT = 0, bubbleT = 0, said = null, sayT = 0;
function say(text) { const el = document.getElementById('say'); el.textContent = text; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sayT = 1.6; }
function effects(dt) {
  const p = G.p, flat = Math.hypot(G.v.x, G.v.z), swim = G.state === 'swim';
  for (const e of G.events) {
    if (e === 'splash') { splashAt(p.x, p.z, 1.3); hiss(0.6, 1500, 0.45); }
    if (e === 'jump') { mdid.jumped = true; tone(260, 520, 0.14, 0.12, 'triangle'); monkeySound('hoot'); }
    if (e === 'grab' || e === 'mantle') { monkeySound('grunt'); tone(150, 90, 0.1, 0.18); hiss(0.06, 800, 0.2); }
    if (e === 'dead' && !Deep.way) { say('THE SHARK GOT YOU'); sayT = 3.2; tone(150, 40, 1.1, 0.4, 'sawtooth'); tone(90, 30, 1.6, 0.3, 'sine', 0.3); for (let i = 0; i < 30; i++) spawn('bubble', p.x + Math.cos(i) * 0.4, p.y + Math.random() * 1.4, p.z + Math.sin(i) * 0.4, Math.cos(i) * 0.6, 0.6 + Math.random(), Math.sin(i) * 0.6, 0.02 + Math.random() * 0.05, 2.5); }
    if (e === 'wriggle') { hiss(0.3, 700, 0.3); }
    if (e === 'pound') { tone(520, 180, 0.22, 0.16, 'triangle'); monkeySound('hoot'); }
    if (e === 'lunge') { monkeySound('grunt'); hiss(0.18, 900, 0.22); }
    if (e === 'slam') { mdid.slammed = true; monkeySound('thump'); tone(80, 32, 0.4, 0.55, 'square'); hiss(0.35, 350, 0.55); dip = 1.6; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; spawn('grit', p.x + Math.cos(a) * 0.5, p.y + 0.12, p.z + Math.sin(a) * 0.5, Math.cos(a) * (3 + Math.random() * 2.2), 0.5 + Math.random() * 0.9, Math.sin(a) * (3 + Math.random() * 2.2), 0.022 + Math.random() * 0.028, 0.3 + Math.random() * 0.2); }
      for (const it of items.list) if (it.where === 'world' && it.type !== 'chest' && Math.hypot(it.x - p.x, it.y - p.y, it.z - p.z) < 3 && DeepItems.TYPES[it.type].weight < 3) { const d = Math.hypot(it.x - p.x, it.z - p.z) || 1; it.vx += (it.x - p.x) / d * 3; it.vz += (it.z - p.z) / d * 3; it.vy += 3.5; it.rest = 0; } }
    if (e === 'boing') { tone(180, 520, 0.22, 0.3, 'sine'); hiss(0.15, 500, 0.3); for (let i = 0; i < 10; i++) spawn('dust', p.x + Math.cos(i) * 0.5, p.y + 0.1, p.z + Math.sin(i) * 0.5, Math.cos(i) * 2, 0.6, Math.sin(i) * 2, 0.1, 0.45); }
    if (e === 'knock' && !G.hurt) { say(G.lamps === 2 ? 'SQUISHED!' : 'ONE LIGHT LEFT!'); sayT = 1.8; tone(420, 90, 0.35, 0.35, 'square'); }
    if (e === 'mended1') { tone(520, 1040, 0.25, 0.16, 'triangle'); }
    if (e === 'healed') { say('PATCHED UP'); tone(440, 880, 0.3, 0.2, 'triangle'); tone(660, 1320, 0.3, 0.14, 'triangle', 0.14); }
    if (e === 'dead' && Deep.way && G.bleed <= 0) { say('YOU PASSED OUT'); sayT = 3.2; tone(150, 40, 1.1, 0.35, 'sawtooth'); }
    if (e === 'creak') { hiss(0.5, 700, 0.3); tone(110, 70, 0.4, 0.16, 'sawtooth'); for (let i = 0; i < 8; i++) spawn('dust', p.x + Math.cos(i) * 0.4, p.y + 3.2, p.z + Math.sin(i) * 0.4, 0, -1.2, 0, 0.06, 0.8); }
    if (e === 'smash') { hiss(0.5, 400, 0.5); tone(100, 40, 0.3, 0.3, 'square'); for (let i = 0; i < 14; i++) spawn('dust', p.x + Math.cos(i) * 0.9, p.y + 0.2, p.z + Math.sin(i) * 0.9, Math.cos(i) * 2, 1, Math.sin(i) * 2, 0.12, 0.6); }
    if (e === 'crush') { tone(90, 30, 0.5, 0.6, 'square'); }
    if (e === 'burnt') { say('YOU FELL IN THE LAVA'); sayT = 3.2; hiss(1.4, 2600, 0.5, 'highpass'); tone(300, 40, 0.9, 0.4, 'sawtooth'); for (let i = 0; i < 24; i++) spawn('spark', p.x + Math.cos(i) * 0.5, p.y + 0.4, p.z + Math.sin(i) * 0.5, Math.cos(i), 3 + (i % 4), Math.sin(i), 0.05, 1.2); }
    if (e === 'spiked') { say('THE SPIKES GOT YOU'); sayT = 3.2; tone(160, 40, 0.7, 0.5, 'square'); hiss(0.4, 900, 0.5); }
    if (e === 'splat') { tone(90, 30, 0.5, 0.6, 'square'); hiss(0.7, 300, 0.8); }
    if (e === 'crumble') { hiss(0.7, 500, 0.5); tone(120, 45, 0.3, 0.3, 'square'); for (let i = 0; i < 12; i++) spawn('dust', p.x + Math.cos(i) * 0.7, p.y, p.z + Math.sin(i) * 0.7, Math.cos(i), 0.4, Math.sin(i), 0.12, 0.6); }
    if (e === 'camp') { say('CAMP REACHED  ·  ' + Math.floor(climbTime / 60) + ':' + String(Math.floor(climbTime % 60)).padStart(2, '0')); tone(440, 880, 0.3, 0.2, 'triangle'); tone(660, 1320, 0.3, 0.14, 'triangle', 0.16); }
    if (e === 'won') { for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, r = Math.random() * 3.2; spawn('con' + (i % 4), p.x + Math.cos(a) * 0.4, p.y + 1.6, p.z + Math.sin(a) * 0.4, Math.cos(a) * r, 3 + Math.random() * 6, Math.sin(a) * r, 0.045 + Math.random() * 0.035, 2 + Math.random() * 1.6); } monkeySound('ooh'); }
    if (e === 'dead' && Deep.way) {          /* a life gone: kept at once, so leaving and coming back does not give it back */
      const s = saved(); if (s && s.seed === Deep.way.seed && G.lives > 0 && !(sync && !sync.host)) { s.lives = G.lives; DeepSave.store(s); }
      if (G.lives > 0) { say(G.lives === 1 ? 'LAST LIFE!' : '2 LIVES LEFT'); sayT = 3.2; } }
    if (e === 'respawn' && Deep.way) { say(G.lives === 1 ? 'LAST LIFE!' : '2 LIVES LEFT'); sayT = 2.6; }
    if (e === 'over') { if (!(sync && !sync.host)) finished(); if (document.exitPointerLock) document.exitPointerLock(); const d = document.getElementById('done'); d.querySelector('b').textContent = 'GAME OVER'; document.getElementById('dtime').textContent = 'All three lives are gone'; document.getElementById('dstay').hidden = true; document.getElementById('dagain').hidden = !!sync; d.hidden = false; }
    if (e === 'won') { document.querySelector('#done b').textContent = 'YOU MADE IT DOWN'; document.getElementById('dstay').hidden = false; if (document.exitPointerLock) document.exitPointerLock(); document.getElementById('dagain').hidden = !!(sync && !sync.host); document.getElementById('dtime').textContent = 'You reached the gold in ' + Math.floor(climbTime / 60) + ':' + String(Math.floor(climbTime % 60)).padStart(2, '0') + '.'; document.getElementById('done').hidden = false; for (const [i, f] of [523, 659, 784, 1046].entries()) tone(f, f * 1.5, 0.35, 0.2, 'triangle', i * 0.13); }
    if (e === 'respawn') { cam.yaw = 2.6; cam.pitch = -0.05; say('TRY AGAIN'); tone(330, 660, 0.3, 0.2, 'triangle'); }
    if (e === 'tumble') { say('OOF!'); tone(160, 50, 0.4, 0.35, 'square'); hiss(0.5, 400, 0.5); }
    if (e === 'slide') hiss(0.6, 700, 0.3);
    if (e === 'land') { monkeySound('grunt'); landed = 1; dip = 1; hiss(0.16, 500, 0.4); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; spawn('dust', p.x + Math.cos(a) * 0.35, p.y + 0.1, p.z + Math.sin(a) * 0.35, Math.cos(a) * 1.8, 0.5, Math.sin(a) * 1.8, 0.14, 0.45); } }
    if (e === 'hunt') { say('!!'); }
    if (e === 'chomp') { say('CHOMP!'); tone(200, 60, 0.35, 0.4, 'square'); hiss(0.4, 1200, 0.5); splashAt(p.x, p.z, 1.4); }
  }
  if (p.y < WATER && G.wasY >= WATER && G.v.y < -5) { splashAt(p.x, p.z, clamp(-G.v.y / 9, 0.6, 1.8)); hiss(0.7, 1300, 0.5); tone(180, 60, 0.25, 0.2); }
  G.wasY = p.y;
  if (swim && p.y > WATER - 1.6) { ringT -= dt; if (ringT <= 0) { ringT = flat > 1 ? 0.22 : 0.7; rings.push({ x: p.x, z: p.z, r: 0.35, a: flat > 1 ? 0.75 : 0.4 }); while (rings.length > 8) rings.shift(); }
    if (flat > 3.3) { spray -= dt; if (spray <= 0) { spray = 0.06; const fx = -Math.sin(G.face), fz = -Math.cos(G.face); for (const d of [0.7, -0.6]) spawn('drop', p.x + fx * d, WATER + 0.05, p.z + fz * d, (Math.random() - 0.5) * 1.5, 1.4 + Math.random() * 1.8, (Math.random() - 0.5) * 1.5, 0.04, 0.6); if (Math.random() < 0.3) hiss(0.18, 1400, 0.12); } } }
  if (swim && p.y < WATER - 1.7) { bubbleT -= dt; if (bubbleT <= 0) { bubbleT = 0.12 + Math.random() * 0.2; const fx = -Math.sin(G.face), fz = -Math.cos(G.face); spawn('bubble', p.x + fx * 0.9 + (Math.random() - 0.5) * 0.5, p.y + 0.55, p.z + fz * 0.9 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.3, 0.9, (Math.random() - 0.5) * 0.3, 0.008 + Math.random() * 0.018, 3); if (Math.random() < 0.15) tone(500 + Math.random() * 500, 1300, 0.07, 0.05); } }
  if (G.state === 'walk' && flat > 1) { const b = Math.floor(G.stride / Math.PI); if (b !== stepBeat) { stepBeat = b; if (flat > 5.2 && p.y >= WATER) for (let i = 0; i < 3; i++) spawn('grit', p.x - G.v.x * 0.05 + (Math.random() - 0.5) * 0.4, p.y + 0.08, p.z - G.v.z * 0.05 + (Math.random() - 0.5) * 0.4, -G.v.x * 0.12, 0.5 + Math.random() * 0.4, -G.v.z * 0.12, 0.025 + Math.random() * 0.02, 0.28); if (p.y < WATER) { splashAt(p.x, p.z, 0.25); hiss(0.1, 1800, 0.18); } else { hiss(0.07, 500 + Math.random() * 350, 0.34); tone(90 + Math.random() * 30, 60, 0.05, 0.1); if (flat > 5) spawn('dust', p.x, p.y + 0.08, p.z, 0, 0.5, 0, 0.11, 0.35); } } }
  drip -= dt; if (drip <= 0) { drip = 0.8 + Math.random() * 3; const f = 700 + Math.random() * 900; tone(f, f * 1.9, 0.09, 0.05); tone(f, f * 1.9, 0.09, 0.015, 'sine', 0.28); }
  if (G.shark.mode === 'hunt') { pulse -= dt; if (pulse <= 0) { const d = Math.hypot(G.shark.x - p.x, G.shark.z - p.z); pulse = clamp(d / 14, 0.16, 0.6); tone(82, 76, 0.17, 0.4, 'sawtooth'); } }
  for (let i = bits.length - 1; i >= 0; i--) {
    const q = bits[i]; q.t += dt; if (q.t > q.life) { bits.splice(i, 1); continue; }
    if (q.kind === 'snow' || q.kind === 'petal' || q.kind === 'leafbit' || q.kind === 'ash') { q.p[0] += Math.sin(q.t * 2.3 + q.p[2]) * dt * 0.45; q.p[2] += Math.cos(q.t * 1.9 + q.p[0]) * dt * 0.3; }
    if (q.kind === 'drop') { q.v[1] -= 16 * dt; if (q.p[1] < WATER && q.v[1] < 0) { bits.splice(i, 1); continue; } }
    else if (q.kind === 'bubble') { q.p[0] += Math.sin(q.t * 9 + i) * dt * 0.2; if (q.p[1] > WATER - 0.05) { bits.splice(i, 1); continue; } }
    else if (q.kind === 'spark' || q.kind === 'crumb' || q.kind === 'spore' || q.kind === 'grit' || q.kind === 'con0' || q.kind === 'con1' || q.kind === 'con2' || q.kind === 'con3') q.v[1] -= 6 * dt;
    else if (q.kind === 'dust') { q.v[0] *= Math.exp(-4 * dt); q.v[2] *= Math.exp(-4 * dt); }
    for (let n = 0; n < 3; n++) q.p[n] += q.v[n] * dt;
  }
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].r += dt * 1.6; rings[i].a -= dt * 0.55; if (rings[i].a <= 0) rings.splice(i, 1); }
  if (sayT > 0) sayT -= dt;
}

/* ---------- black ink round everything, as in Banana Bandits: the world is drawn off screen, then copied to the screen
   with a dark line wherever the distance jumps ---------- */
const inkProg = program(`
out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`, `
in vec2 vUv; uniform sampler2D uTex; uniform highp sampler2D uDepth; uniform vec2 uPx; out vec4 o;
float far_(vec2 q){ float d=texture(uDepth,q).r*2.0-1.0; return 2.0*0.04*140.0/(140.04-d*139.96); }
void main(){ vec4 c=texture(uTex,vUv); float m=far_(vUv), w=1.3;
  float e=max(abs(far_(vUv-vec2(uPx.x*w,0.0))+far_(vUv+vec2(uPx.x*w,0.0))-2.0*m), abs(far_(vUv-vec2(0.0,uPx.y*w))+far_(vUv+vec2(0.0,uPx.y*w))-2.0*m))/max(m,0.2);
  float keep=min(c.a, min(min(texture(uTex,vUv+vec2(uPx.x*w,0.0)).a, texture(uTex,vUv-vec2(uPx.x*w,0.0)).a), min(texture(uTex,vUv+vec2(0.0,uPx.y*w)).a, texture(uTex,vUv-vec2(0.0,uPx.y*w)).a)));
  float ink=smoothstep(0.04,0.09,e)*(1.0-smoothstep(11.0,34.0,m))*keep;
  o=vec4(mix(c.rgb,c.rgb*0.16,ink*0.92),1.0); gl_FragDepth=texture(uDepth,vUv).r; }`);
let paper = null; const bare = gl.createVertexArray();
const INKED = /look=ink/.test(location.search);          /* the outlined look was tried and turned down (ugly, laggy): off unless asked for */
function sheetFor(w, h) {
  if (paper && paper.w === w && paper.h === h) return paper;
  if (paper) { for (const f of [paper.many, paper.one]) gl.deleteFramebuffer(f); for (const r of paper.bufs) gl.deleteRenderbuffer(r); gl.deleteTexture(paper.tex); gl.deleteTexture(paper.depth); }
  const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), buf = format => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, format, w, h); return r; };
  const texture = (format, filter) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const bufs = [buf(gl.RGBA8), buf(gl.DEPTH_COMPONENT24)], tex = texture(gl.RGBA8, gl.LINEAR), depth = texture(gl.DEPTH_COMPONENT24, gl.NEAREST), many = gl.createFramebuffer(), one = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, many); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, bufs[0]); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, bufs[1]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  return paper = { w, h, bufs, tex, depth, many, one };
}
function inkIt() {
  const q = paper, w = q.w, h = q.h;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, q.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, q.one); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(inkProg.p); gl.bindVertexArray(bare);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.depth); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tex);
  gl.uniform1i(inkProg.u('uTex'), 0); gl.uniform1i(inkProg.u('uDepth'), 1); gl.uniform2f(inkProg.u('uPx'), 1 / w, 1 / h);
  gl.depthFunc(gl.ALWAYS); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); gl.bindVertexArray(null);
}

const smooth01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
/* ---------- drawing ---------- */
let sharp = 1, slow = 0, quick = 0, wasDt = 0;
/* draw at the screen's own sharpness, up to about a full HD picture's worth of pixels (2.3 million) */
function resize() { const r = Math.min(window.devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt(2300000 / Math.max(innerWidth * innerHeight * r * r, 1))) * sharp, w = Math.round(innerWidth * r * k), h = Math.round(innerHeight * r * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
let bendy = null;
function stream(data) {
  if (!bendy) { bendy = upload(data); bendy.buf = null; gl.bindVertexArray(bendy.vao); bendy.buf = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING); gl.bindVertexArray(null); }
  gl.bindBuffer(gl.ARRAY_BUFFER, bendy.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STREAM_DRAW); bendy.count = data.length / 13; draw(bendy, ident());
}
/* give a mesh's memory back */
function free(mesh) { gl.bindVertexArray(mesh.vao); const buf = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING); gl.bindVertexArray(null); if (buf) gl.deleteBuffer(buf); gl.deleteVertexArray(mesh.vao); }
function draw(mesh, model) {
  /* a mirrored thing (your right hand) winds the other way round: say so, or it is lit from the wrong side */
  const m = model; gl.frontFace(m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0 ? gl.CW : gl.CCW);
  gl.uniformMatrix4fv(solid.u('uModel'), false, model); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  if (mesh.ink) culled(() => { gl.bindVertexArray(mesh.ink.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.ink.count); }); }
/* lying across your two palms, as you see it */
const overhead = C => [C[12] - C[8] * 0.82 + C[4] * 0.46, C[13] - C[9] * 0.82 + C[5] * 0.46, C[14] - C[10] * 0.82 + C[6] * 0.46];
/* the thing in your hands, as you see it */
function heldFirstPerson(C) {
  const it = items.hand; if (!it || it.type === 'friend') return;
  const T = DeepItems.TYPES[it.type], h = moves.hands[1];
  if (it.type === 'buddy') { drawBuddy(0.016, overhead(C)); return; }
  if (T.weight >= 3) gear.drawHeld(it, M(C, move(0, -0.45, -0.87)), clock);
  else {
    const p = moves.palms[1]; if (!p) return;
    gear.drawHeld(it, gear.attach(it, p.wrist, p.fingers, p.back, 1, T.mine * 1.6, cam.yaw), clock, items.eating / 1.3);
  }
}
/* where your own chest is when you look down: how far behind your eyes, and how high your hips are */
function ownBody() { return { back: G.state === 'climb' ? 0.04 : G.state === 'rope' ? 0.27 : G.state === 'swim' ? 0.34 : 0.23, low: G.state === 'swim' ? 0.5 : G.crouched && G.state === 'walk' ? 0.45 : G.state === 'rope' ? 0.56 : 0.66 }; }
/* what each body is doing this frame */
const myColour = () => (sync ? COLOUR(sync.seat) : 0);
let meP = null, budP = null, holdSpot = null;
function myState() {
  const g = moves.gait, climbing = G.state === 'climb' && moves.wall.on, it = items.hand, T = it && DeepItems.TYPES[it.type];
  return { me: true, pound: !!G.pound, idle: still, emote: emote ? { i: emote.i, t: clock - emote.at } : null, act: action, wrap: it && it.type === 'bandage' && items.eating > 0 ? items.eating / 6.5 : 0, lamps: G.lamps, x: G.p.x, y: G.p.y + lag, z: G.p.z, face: G.face, t: clock, f: g.f, s: g.s, k: g.k, run: g.run, phase: G.state === 'walk' ? g.phase : G.stride, vy: G.v.y,
    mode: G.state === 'dead' ? 'down' : G.state === 'walk' ? (G.hurt ? 'crawl' : G.slide > 0 ? 'slide' : G.crouched ? 'crouch' : 'walk') : G.state, under: G.p.y < WATER - 1.75, sway: moves.wall.sway, stamina: G.stamina, tired: G.stamina < 0.2, downT: G.state === 'dead' ? 3 : G.downT || 0,
    grips: climbing ? moves.grips : null, normal: moves.wall.n, cheer: cheer > 0,
    hold: it ? { wrap: T.wrap, mine: T.mine, grip: T.grip, r: T.half || T.r, big: T.weight >= 3 && it.type !== 'buddy', over: it.type === 'buddy' || it.type === 'friend', charge: items.charge, eating: it.type === 'bandage' ? 0 : items.eating } : null };
}
let lastC = null, theirSpot = null;
let airFor = 0, drawn = null, ragT = 0;
function drawMe(dt) { meP.colour = Math.max(0, myColour()); const st = myState(); st.speed = Math.hypot(G.v.x, G.v.z); st.pull = G.pull || 0; ragT = G.state === 'down' ? ragT + dt : 0; if (G.state === 'down') { st.mode = 'down'; st.rag = ragT; st.hold = null; }
  airFor = G.state === 'air' ? airFor + dt : 0; if (st.mode === 'air' && airFor < 0.18 && st.vy < 3 && !G.pound) st.mode = 'walk';          /* (a dip in the floor is not a fall) */
  if (G.state === 'climb') { if (!drawn || Math.hypot(st.x - drawn[0], st.y - drawn[1], st.z - drawn[2]) > 0.8) drawn = [st.x, st.y, st.z]; const k = 1 - Math.exp(-16 * dt); drawn = [drawn[0] + (st.x - drawn[0]) * k, drawn[1] + (st.y - drawn[1]) * k, drawn[2] + (st.z - drawn[2]) * k]; [st.x, st.y, st.z] = drawn; } else drawn = null;
  if (G.state === 'climb') st.hold = null; if (G.wriggle && G.wriggle.dur) st.mantle = G.wriggle.t; if (G.state === 'walk' && Math.hypot(G.v.x, G.v.z) > 6 && !items.charge && !st.act) st.hold = null;          /* (sprinting: whatever you carry is tucked away, and it is fists and feet) */ if (G.state === 'carried' && theirSpot) { st.mode = 'air'; st.vy = -9; st.base = M(move(theirSpot.p[0], theirSpot.p[1], theirSpot.p[2]), ry(theirSpot.face + 1.57), rx(-1.52 + Math.sin(clock * 7) * 0.05), move(0, -0.82, 0)); } holdSpot = hero.drawPerson(meP, st, dt); const it = items.hand; if (it && holdSpot && it.type !== 'friend') { if (it.type === 'buddy') drawBuddy(dt, holdSpot); else gear.drawHeld(it, holdSpot.w ? gear.attach(it, holdSpot.w, holdSpot.f, holdSpot.b, holdSpot.s, 1, G.face) : M(move(holdSpot[0], holdSpot[1], holdSpot[2]), ry(G.face + 1.57)), clock); } }
/* your buddy: waves when you are near, flails when you carry him, tumbles when thrown */
function drawBuddy(dt, carried) {
  const b = buddyItem, p = G.p, t = clock, flying = !carried && Math.hypot(b.vx, b.vy, b.vz) > 2.2, d = Math.hypot(p.x - b.x, p.z - b.z);
  const s = { x: b.x, y: b.y - 0.42, z: b.z, face: Math.atan2(-(p.x - b.x), -(p.z - b.z)), t, f: 0, s: 0, k: 0, run: 0, phase: t * 2, vy: 0, mode: 'walk', sway: 0, stamina: 1, downT: 0, grips: null, hold: null, wave: (b.waving = d > (b.waving ? 1.4 : 1.9) && d < 9 && b.y < 3 && b.y > 0) };
  if (b.y < WATER - 0.1 && !carried) { s.mode = 'swim'; s.y = WATER - 1.15; s.phase = t * 5; }
  if (carried || flying) { s.mode = 'air'; s.vy = -9; s.wave = false; const spin = carried ? -1.5 + Math.sin(t * 7) * 0.12 : b.tumble * 0.8; const c = carried || [b.x, b.y, b.z]; s.base = M(move(c[0], c[1], c[2]), ry(G.face + (carried ? 1.57 : 0)), rx(spin), move(0, -0.82, 0)); }
  if (!carried && (d > 50 || d > 3 && Math.sin(cam.yaw) * (b.x - p.x) + Math.cos(cam.yaw) * (b.z - p.z) > d * 0.35 + (outside ? 4 : 0.5))) return;
  hero.drawPerson(budP, s, dt);
}

function segment(a, b) { const d = sub(b, a), l = Math.hypot(...d) || 1e-3, y = [-d[0] / l, -d[1] / l, -d[2] / l], x = norm(cross(y, Math.abs(y[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), z = cross(x, y); return new Float32Array([x[0], x[1], x[2], 0, y[0] * l, y[1] * l, y[2] * l, 0, z[0], z[1], z[2], 0, a[0], a[1], a[2], 1]); }
/* every rope: one smooth twisted line, however it bends */
function cord(points, thick, green, keep) {
  const path = [];
  for (let i = 0; i < points.length - 1; i++) { const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)], steps = Math.max(3, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / (green ? 0.2 : 0.09)));
    for (let s = 0; s < steps; s++) { const t = s / steps; path.push([0, 1, 2].map(n => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))); } }
  path.push(points[points.length - 1]);
  const SIDES = green ? 7 : 9, out = []; let side = null, far = 0, prev = null;
  path.forEach((p, i) => {
    const d = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    if (!side) side = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const k = side[0] * d[0] + side[1] * d[1] + side[2] * d[2]; side = norm([side[0] - d[0] * k, side[1] - d[1] * k, side[2] - d[2] * k]);
    const up = cross(d, side); if (i) far += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]);
    const ring = Array.from({ length: SIDES + 1 }, (_, j) => { const q = j / SIDES * 6.2832, n = [0, 1, 2].map(c => side[c] * Math.cos(q) + up[c] * Math.sin(q)), stripe = 0.84 + 0.22 * Math.max(-1, Math.min(1, Math.sin(q * 3 + far * 26) * 2.2)); return [p[0] + n[0] * thick, p[1] + n[1] * thick, p[2] + n[2] * thick, n[0], n[1], n[2], (green ? 0.3 : 0.82) * stripe, (green ? 0.56 : 0.63) * stripe, (green ? 0.16 : 0.35) * stripe, 1, 1, 1, 0]; });
    if (prev) for (let j = 0; j < SIDES; j++) out.push(...prev[j], ...prev[j + 1], ...ring[j + 1], ...prev[j], ...ring[j + 1], ...ring[j]);
    prev = ring;
  });
  if (keep) return out;
  stream(out);
}
/* a vine that is not being swung on never changes shape: build it once, leaves and all, and just swing the whole thing
   gently from where it hangs */
function stillVine(an, at) {
  const points = [], n = Math.max(6, Math.round(an.len * 1.2));
  for (let i = 0; i <= n; i++) points.push([an.x, an.y - i / n * an.len, an.z]);
  const out = cord(points, 0.055, true, true);
  for (let i = 1; i < points.length; i++) for (const k of [0.25, 0.75]) {
    const a = points[i - 1], b = points[i], y = a[1] + (b[1] - a[1]) * k, turn = i * 2.4 + k * 5 + at, c = Math.cos(turn), s = Math.sin(turn);
    const pt = (x, h, z) => [an.x + x * c + z * s, y + h - x * 0.45, an.z - x * s + z * c], L = [1.1, 1.1, 0.9];
    for (const [p, q, r_] of [[pt(0.04, 0, 0), pt(0.17, 0.02, -0.085), pt(0.32, 0, 0)], [pt(0.04, 0, 0), pt(0.32, 0, 0), pt(0.17, 0.02, 0.085)]]) { tri(out, p, q, r_, [0.38, 0.68, 0.18], L); tri(out, p, r_, q, [0.3, 0.56, 0.14], L); }
  }
  return upload(out);
}
function theRope() {
  const r = G.rope;
  G.ropes.forEach((an, at) => {
    if (Math.hypot(an.x - cam.eye[0], an.z - cam.eye[2]) > 34 || cam.eye[1] > an.y + 30 || cam.eye[1] < an.y - an.len - 30) return;          /* too far off to see */
    const mine = G.state === 'rope' && r.at === at, points = [];
    if (an.vine && !mine) { if (!an.mesh) an.mesh = stillVine(an, at); const q = Math.sin(clock * 1.1 + at) * 0.008; draw(an.mesh, M(move(an.x, an.y, an.z), rz(q), rx(q * 0.7), move(-an.x, -an.y, -an.z))); return; }
    if (an.hx !== undefined) points.push([an.hx, an.hy, an.hz], [(an.hx + an.x) / 2, (an.hy + an.y) / 2 + 0.08, (an.hz + an.z) / 2]);
    const n = Math.max(6, Math.round(an.len * 1.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n * an.len, sway = mine ? 0 : Math.sin(clock * 1.1 + t * 0.5 + at) * 0.07 * i / n;
      let q = [an.x + sway, an.y - t, an.z];
      /* straight down to your hands, then the tail hangs and drifts */
      if (mine) { if (t <= r.len) q = [an.x + r.dx * t, an.y + r.dy * t, an.z + r.dz * t]; else { const h = Deep.ropePoint(G, r.len), e = t - r.len; q = [h.x + r.dx * e * Math.exp(-e) + Math.sin(clock * 2 + e) * 0.03 * Math.min(1, e), h.y + r.dy * e * Math.exp(-e * 0.8) - e * (1 - Math.exp(-e * 0.8)), h.z + r.dz * e * Math.exp(-e)]; } }
      points.push(q);
    }
    cord(points, an.vine ? 0.055 : 0.045, an.vine);
    if (an.vine) {          /* leaves all the way down, so you can tell it apart and see it from far off */
      for (let i = 1; i < points.length; i++) for (const k of [0.25, 0.75]) { const a = points[i - 1], b = points[i], q = [0, 1, 2].map(c => a[c] + (b[c] - a[c]) * k), turn = i * 2.4 + k * 5 + at; draw(BODY.leaf, M(move(q[0], q[1], q[2]), ry(turn), rz(-0.45 + Math.sin(clock * 1.7 + i + at) * 0.14))); }
    } else { draw(BODY.knot, move(points[0][0], points[0][1], points[0][2])); const end = points[points.length - 1]; draw(BODY.knot, move(end[0], end[1], end[2])); }
  });
}
let slowFps = 60;
let tiltNow = 0, fovNow = 0;
let crouchNow = 0;
function render(dt) {
  /* swinging looks wrong from your own eyes: step outside until you let go */
  const chosen = outside; if (!shot && emote) outside = 2;          /* (and you turn round to watch yourself dance) */
  resize(); gl.viewport(0, 0, canvas.width, canvas.height);
  const p = G.p, swim = G.state === 'swim';
  /* your eyes: a small bob when walking, a dip when you land, a sway on the rope and rock */
  const flat = Math.hypot(G.v.x, G.v.z), bob = G.state === 'walk' ? Math.cos(G.stride) ** 2 * clamp(flat / 6, 0, 1) * 0.008 : G.state === 'climb' || G.state === 'rope' ? Math.abs(Math.sin(G.stride)) * 0.035 : swim ? Math.sin(clock * 2) * 0.012 : 0;
  dip = Math.max(0, dip - dt * 3.5);
  const lying = G.state === 'down' ? Math.min(1, G.downT / 0.9) * 0.85 : 0;
  crouchNow += ((G.hurt && G.state === 'walk' ? 0.85 : G.slide > 0 ? 0.5 : G.crouched && G.state === 'walk' ? 0.5 : 0) - crouchNow) * (1 - Math.exp(-12 * dt));
  glide(dt);
  if (rideY === null || Math.abs(p.y - rideY) > 1.2 || G.state !== 'walk') rideY = p.y; else rideY += (p.y - rideY) * (1 - Math.exp(-9 * dt)); rideY = clamp(rideY, p.y - 0.3, p.y + 0.3);
  const eye = [p.x, (G.state === 'walk' ? rideY : p.y + lag) + 1.45 + bob - dip * dip * 0.3 - crouchNow - lying * 1.05, p.z];
  /* never let the eyes sink into the rock, or sit exactly on the waterline */
  for (let i = 0; i < 2; i++) { const hit = probe(eye[0], eye[1], eye[2]); if (hit.d < 0.24) { const push = 0.24 - hit.d; eye[0] += hit.nx * push; eye[1] += hit.ny * push; eye[2] += hit.nz * push; } }
  const sea = Deep.way ? Deep.sea(eye[0], eye[1], eye[2]) : 0;
  if (Math.abs(eye[1] - sea) < 0.16) eye[1] = eye[1] >= sea ? sea + 0.16 : sea - 0.16;
  if (shot) eye.splice(0, 3, shot.eye[0], shot.eye[1], shot.eye[2]);
  /* on a rope your face is beside it, not in it */
  if (G.state === 'rope' && !outside) { eye[0] += Math.sin(cam.yaw) * 0.55; eye[2] += Math.cos(cam.yaw) * 0.55; }
  cam.eye = eye; aim = null;
  document.body.classList.toggle('outside', !!outside); document.body.classList.toggle('dancing', !!emote);
  if (outside && !shot) {
    /* a steady camera: it follows you smoothly, goes where YOU turn it, and only ever slides in or up for rock */
    const flip = outside === 2 ? -1 : 1, want_ = [G.p.x, G.p.y + lag + (emote ? 0.85 : 1.3 - crouchNow * 0.6 - lying * 0.6), G.p.z];
    if (!camOff || Math.hypot(want_[0] - camOff[0], want_[1] - camOff[1], want_[2] - camOff[2]) > 4) { camOff = want_.slice(); camFar = null; swung = 0; }
    const kx = 1 - Math.exp(-28 * dt), ky = 1 - Math.exp(-8 * dt); camOff[0] += (want_[0] - camOff[0]) * kx; camOff[2] += (want_[2] - camOff[2]) * kx; camOff[1] += (want_[1] - camOff[1]) * ky;
    const way_ = up => { const pt = clamp((emote ? -0.12 : cam.pitch * flip) - up, -1.35, 1.2), c = Math.cos(pt); return [-Math.sin(cam.yaw) * c * flip, Math.sin(pt), -Math.cos(cam.yaw) * c * flip]; };
    const room = v => { let was_ = 1; for (let t = 0.25; t <= back + 0.3; t += 0.15) { const h = sdf(camOff[0] - v[0] * t, camOff[1] - v[1] * t, camOff[2] - v[2] * t); if (h < 0.3) return clamp(t - 0.15 * clamp((0.3 - h) / Math.max(0.01, was_ - h), 0, 1) - 0.15, 0.5, back); was_ = h; } return back; };
    /* with your back to a wall it lifts to look over your head, a little at a time, never jumping from side to side */
    swung += (clamp((2.4 - room(way_(0))) / 1.4, 0, 1) * 1.05 - swung) * (1 - Math.exp(-4 * dt));
    const d = way_(swung), most = room(d);
    camFar = camFar === null ? most : camFar + (most - camFar) * (1 - Math.exp(-(most < camFar ? 12 : 2) * dt));
    aim = d; for (let i = 0; i < 3; i++) eye[i] = camOff[i] - d[i] * camFar;
    for (let i = 0; i < 2; i++) { const hit = probe(eye[0], eye[1], eye[2]); if (hit.d < 0.24) { const push = 0.24 - hit.d; eye[0] += hit.nx * push; eye[1] += hit.ny * push; eye[2] += hit.nz * push; } }
    if (Math.abs(eye[1] - sea) < 0.18) eye[1] = eye[1] >= sea ? sea + 0.18 : sea - 0.18;
  }
  const cp = Math.cos(cam.pitch), turned = outside === 2 ? -1 : 1, dir = aim && outside ? aim.slice() : [-Math.sin(cam.yaw) * cp * turned, Math.sin(cam.pitch) * turned, -Math.cos(cam.yaw) * cp * turned], at = [eye[0] + dir[0], eye[1] + dir[1], eye[2] + dir[2]];
  if (shot) { const d = norm(sub(shot.at, eye)); for (let i = 0; i < 3; i++) { at[i] = shot.at[i]; dir[i] = d[i]; } }
  /* your head leans into a side step, sways from hand to hand on the rock, and rolls with each stroke */
  const g = moves.gait, lean = G.state === 'down' && !outside ? Math.min(1, G.downT / 0.9) * 0.55 : G.state === 'walk' ? g.s * 0.003 : G.state === 'climb' ? moves.wall.sway * 0.045 : swim ? Math.sin(G.stride * 0.55) * 0.02 * clamp(flat / 4, 0, 1) - g.s * 0.012 : 0;
  tiltNow += ((outside ? 0 : lean) - tiltNow) * (1 - Math.exp(-7 * dt));
  if (!outside && G.state === 'climb') { const w = moves.wall; for (let i = 0; i < 3; i++) eye[i] += w.t[i] * w.sway * 0.06 + w.n[i] * 0.4; eye[1] -= w.tug * w.tug * 0.035; }
  fovNow += ((G.state === 'climb' ? 0.2 : (G.state === 'walk' && g.speed > 6.5) || (swim && g.speed > 3.6) ? 0.05 : 0) - fovNow) * (1 - Math.exp(-5 * dt));
  const view = lookAt(eye, at, tiltNow), under = eye[1] < sea ? 1 : 0, asp = canvas.width / canvas.height, proj = persp((asp < 1 ? 1.5 : 1.2) + fovNow, asp, 0.04, 140), VP = mul(proj, view); lastVP = VP;
  /* the view turned inside out: where the camera is in the cave, to hang the hands off */
  const camWorld = new Float32Array([view[0], view[4], view[8], 0, view[1], view[5], view[9], 0, view[2], view[6], view[10], 0, eye[0], eye[1], eye[2], 1]);
  const fx = -Math.sin(G.face), fz = -Math.cos(G.face), lamp = [eye[0] + dir[0] * 1.1, eye[1] + 0.2 + dir[1] * 1.1, eye[2] + dir[2] * 1.1];
  if (INKED) gl.bindFramebuffer(gl.FRAMEBUFFER, sheetFor(canvas.width, canvas.height).many);
  gl.clearColor(under ? 0.03 : 0.36, under ? 0.2 : 0.31, under ? 0.27 : 0.45, 1)          /* what is too far to draw fades into the haze, not into blue sky */; gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.CULL_FACE);
  gl.useProgram(solid.p); gl.uniformMatrix4fv(solid.u('uVP'), false, VP); gl.uniform3fv(solid.u('uEye'), eye); gl.uniform3fv(solid.u('uLamp'), lamp); gl.uniform1f(solid.u('uTime'), clock); gl.uniform1f(solid.u('uUnder'), under);
  const down = Deep.way, level = Math.max(sea, -999); gl.uniform1f(solid.u('uSea'), level); gl.uniform1f(solid.u('uInked'), INKED ? 1 : -1); gl.uniform1f(solid.u('uLampK'), down ? 0.45 : 0.3);
  if (down && !under) { const hi = smooth01((eye[1] - Math.max(sea, -999) + 4) / 20); gl.clearColor(0.41 + hi * 0.33, 0.37 + hi * 0.28, 0.55 + hi * 0.09, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  const lamps = gear.lights(items, eye, clock).concat(down ? view3.glows(eye, clock).concat(garden.glows(eye, clock), guide ? [{ d: Math.hypot(guide.x - eye[0], guide.y - eye[1], guide.z - eye[2]) - 14, p: [guide.x, guide.y + 1.1, guide.z, 9], c: [0.9, 0.7, 0.35] }] : []).sort((a, b) => a.d - b.d) : []).slice(0, 6), PL = new Float32Array(24), PC = new Float32Array(18); lamps.forEach((q, i) => { PL.set(q.p, i * 4); PC.set(q.c, i * 3); }); gl.uniform4fv(solid.u('uPL[0]'), PL); gl.uniform3fv(solid.u('uPC[0]'), PC);
  gl.uniform1f(solid.u('uBaked'), 1); gl.uniform1f(solid.u('uSway'), 0); const still = ident(); if (down) { view3.drawRock(VP, eye, seen); for (const z of garden.ready(eye)) for (const m of z.solid) draw(m, still); } else { for (const b of world) if (seen(b.box, VP, eye)) draw(b.mesh, still); for (const b of props) if (seen(b.box, VP, eye)) draw(b.mesh, still); }
  gl.uniform1f(solid.u('uBaked'), 0);
  lastC = camWorld; if (outside || shot) drawMe(dt); else if (G.slide > 0 && G.state === 'walk') { if (cam.pitch < -0.12) moves.drawLegs(); } else if (cam.pitch < -0.4 && !shot && !G.hurt && G.state !== 'down' && G.state !== 'dead') {          /* look down and there you are */
    const { back, low } = ownBody();
    hero.drawChest(meP, G.p.x + Math.sin(G.face) * back, G.p.y + low, G.p.z + Math.cos(G.face) * back, G.face); moves.drawLegs();
  }
  drawSprings(); drawLeaps(dt); drawMission(); drawFriends(dt, eye); if (down) { drawGuide(dt); drawTraps(); } if (buddyItem && buddyItem.where === 'world') drawBuddy(dt); if (down) view3.drawThings(p, clock); theRope(); gear.drawItems(items, clock, eye);
  if (down) { for (const z of garden.ready(eye)) garden.drawZone(z, dt, clock, bend, G); if (G.lair) life.drawShark(dt, bend, clock); }
  else { life.drawFlyers(bend, clock); life.drawAir(clock); life.drawFish(dt, bend, clock); life.drawShark(dt, bend, clock); }
  gl.uniform1f(solid.u('uInked'), INKED ? 0 : -1); for (const q of bits) { if (Math.hypot(q.p[0] - eye[0], q.p[1] - eye[1], q.p[2] - eye[2]) < 1.3 && q.kind !== 'bubble') continue; if ((q.p[0] - eye[0]) * dir[0] + (q.p[1] - eye[1]) * dir[1] + (q.p[2] - eye[2]) * dir[2] < -0.3) continue; const fade = 1 - q.t / q.life, r = q.kind === 'dust' ? q.s * (0.6 + q.t * 3) * fade * 1.6 : q.s * Math.min(1, fade * 4); const BM = BM_ || (BM_ = ident()); BM[0] = BM[5] = BM[10] = r; BM[12] = q.p[0]; BM[13] = q.p[1]; BM[14] = q.p[2]; draw(BODY[q.kind], BM); }
  gl.uniform1f(solid.u('uInked'), INKED ? 1 : -1);
  /* grass and weed */
  gl.useProgram(plantProg.p); gl.uniform1f(plantProg.u('uNoInk'), INKED ? 1 : 0); gl.uniformMatrix4fv(plantProg.u('uVP'), false, VP); gl.uniform1f(plantProg.u('uTime'), clock); gl.uniform3fv(plantProg.u('uEye'), eye); gl.uniform3fv(plantProg.u('uLamp'), lamp); gl.uniform1f(plantProg.u('uUnder'), under); gl.uniform1f(plantProg.u('uSea'), level);
  for (const b of down ? [] : plants) if (seen(b.box, VP, eye)) { gl.bindVertexArray(b.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, b.mesh.count); }
  if (down) for (const z of garden.ready(eye)) for (const m of z.plants) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); }
  if (INKED) inkIt();
  gl.useProgram(solid.p); gl.uniform1f(solid.u('uInked'), -1);          /* from here on it goes straight to the screen, solid */
  gl.enable(gl.BLEND); gl.depthMask(false);
  /* your shadow on the ground */
  if (!swim) { const t = cast(p.x, p.y + 0.5, p.z, 0, -1, 0, 14); if (t >= 0 && (p.y + 0.5 - t > WATER - 0.3 || p.y < WATER)) { const gy = p.y + 0.5 - t, n = probe(p.x, gy, p.z), a = clamp(1 - (t - 0.5) / 9, 0, 1);
    gl.useProgram(solid.p); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.blendColor(0, 0, 0, a * 0.17); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_CONSTANT_ALPHA);
    const ax = norm(cross([n.nx, n.ny, n.nz], [0, 0, 1])), az = cross(ax, [n.nx, n.ny, n.nz]), r = 0.45 * (0.6 + a * 0.4);
    for (const [g, up] of [[1.16, -0.008], [0.92, 0.002], [0.66, 0.012]]) draw(BODY.shadow, new Float32Array([ax[0] * r * g, ax[1] * r * g, ax[2] * r * g, 0, n.nx, n.ny, n.nz, 0, az[0] * r * g, az[1] * r * g, az[2] * r * g, 0, p.x + n.nx * 0.06, gy + n.ny * 0.06 + up, p.z + n.nz * 0.06, 1])); } }
  drawShadows(eye);
  gl.useProgram(water.p); gl.uniformMatrix4fv(water.u('uVP'), false, VP); gl.uniform1f(water.u('uTime'), clock); gl.uniform3fv(water.u('uEye'), eye); gl.uniform1f(water.u('uUnder'), under);
  const rr = new Float32Array(32); rings.forEach((r, i) => { rr[i * 4] = r.x; rr[i * 4 + 1] = r.z; rr[i * 4 + 2] = r.r; rr[i * 4 + 3] = r.a; }); gl.uniform4fv(water.u('uRings[0]'), rr);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const sheets = down ? garden.ready(eye).map(z => z.water).filter(Boolean) : [sheet]; for (const m of sheets) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); }
  gl.useProgram(fall.p); gl.uniformMatrix4fv(fall.u('uVP'), false, VP); gl.uniform1f(fall.u('uTime'), clock); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); for (const m of down ? garden.ready(eye).map(z => z.fall && z.fall.mesh).filter(Boolean) : [cascade]) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); }
  if (under) { gl.useProgram(rays.p); gl.uniformMatrix4fv(rays.u('uVP'), false, VP); gl.uniform1f(rays.u('uTime'), clock); gl.uniform3fv(rays.u('uEye'), eye); gl.blendFunc(gl.ONE, gl.ONE); for (const m of down ? garden.ready(eye).map(z => z.shafts).filter(Boolean) : [shafts]) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); } }
  if (!under) { gl.useProgram(beam.p); gl.uniformMatrix4fv(beam.u('uVP'), false, VP); gl.uniform1f(beam.u('uTime'), clock); gl.blendFunc(gl.ONE, gl.ONE); for (const m of down ? garden.ready(eye).map(z => z.beam) : [light_]) { gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); } }
  dim += (dimFor(down, G.p) - dim) * 0.04;
  if (dim < 0.99) { gl.useProgram(dusk.p); gl.uniform1f(dusk.u('uDim'), dim); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.bindVertexArray(bare); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); }
  gl.depthMask(true); gl.disable(gl.BLEND);
  /* your hands go on top of everything, except round a rope: there the far side of your fingers must hide behind it */
  
  if (!(G.state === 'rope' && !outside)) gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(solid.p); gl.uniform1f(solid.u('uBaked'), 0); if (!outside && !shot && G.state !== 'dead') {
    const tip = Math.max(cam.pitch, -0.42), c = Math.cos(tip), v2 = lookAt(eye, [eye[0] - Math.sin(cam.yaw) * c, eye[1] + Math.sin(tip), eye[2] - Math.cos(cam.yaw) * c], tiltNow);
    const hands = new Float32Array([v2[0], v2[4], v2[8], 0, v2[1], v2[5], v2[9], 0, v2[2], v2[6], v2[10], 0, eye[0], eye[1], eye[2], 1]);
    moves.drawArms(hands); heldFirstPerson(hands);
    if (items.hand && items.hand.type === 'bandage' && items.eating > 0 && moves.palms[0]) { const w = moves.palms[0].wrist, out = [], back = [w[0] - moves.palms[0].fingers[0] * 0.34, w[1] - moves.palms[0].fingers[1] * 0.34, w[2] - moves.palms[0].fingers[2] * 0.34]; hero.bandage(out, back, w, items.eating / 6.5); stream(out); }
  } gl.bindVertexArray(null);
  if (hush) hush.frequency.value = under ? 900 : 18000;
  outside = chosen;
}
function hud() {
  { const el = document.getElementById('lamps'); el.hidden = !Deep.way || !!(menu && menu.on); const k = String(G.lamps); if (el._k !== k) { el._k = k; [...el.children].forEach((c, i) => c.classList.toggle('out', i >= G.lamps)); } }
  { const el = document.getElementById('hurt'), on = G.hurt && G.state !== 'dead' && !(menu && menu.on); el.hidden = !on; if (on) { const has = items.hand && items.hand.type === 'bandage' || items.pack.some(q => q && q.type === 'bandage'), text = has ? document.body.classList.contains('touch') ? 'Press USE to bandage yourself (slow), or get a friend to' : 'Press F to bandage yourself (slow), or get a friend to' : sync && sync.players.size ? 'Get a friend with a bandage, or crawl to a campfire' : 'Crawl to a campfire or find a bandage'; if (el._k !== text) el.children[1].textContent = el._k = text; el.children[2].firstChild.style.width = Math.max(0, G.bleed / Deep.BLEED * 100) + '%'; } }
  const bar = (id, v, show) => { const el = document.getElementById(id); el.style.opacity = show ? 1 : 0; el.firstElementChild.style.width = Math.round(v * 100) + '%'; };
  bar('stamina', G.stamina, G.stamina < 0.995 || G.state === 'climb'); bar('breath', G.breath, G.breath < 0.995);
  const hint = document.getElementById('hint'), text = G.state === 'rope' ? 'SPACE up  ·  C down  ·  WASD swing  ·  E let go' : Deep.nearRope(G) ? (G.ropes[G.near].vine ? 'E  grab the vine' : 'E  grab the rope') : G.state === 'climb' ? 'W A S D climb  ·  SPACE jump off' : G.state === 'swim' ? (G.shark.anger > 0.35 ? 'Swim gently. It hears splashing.' : 'C dive  ·  SPACE up  ·  SHIFT swim fast') : 'WASD move  ·  SHIFT run  ·  C crouch  ·  SPACE jump and climb  ·  Z dance';
  if (hint._k !== text) hint.textContent = hint._k = text;
  const dz = document.getElementById('danger'); dz.style.opacity = G.shark.mode === 'hunt' || G.state === 'dead' ? 1 : 0; dz.style.background = G.state === 'dead' ? 'rgba(60,0,8,' + Math.min(0.85, (3.4 - G.deadT) / 2).toFixed(2) + ')' : 'none';
  if (sayT <= 0 && document.getElementById('say').textContent) document.getElementById('say').textContent = '';
  missionPanel();
  marks();
  const dp = document.getElementById('depth'); dp.hidden = !Deep.way; if (Deep.way) { const t = '▼ ' + DeepDescent.depth(G.p) + ' m<u>' + '♥'.repeat(Math.max(0, G.lives)) + '<s>' + '♥'.repeat(Math.max(0, 3 - G.lives)) + '</s></u>' + (guide ? '<small>guide ' + Math.round(Math.hypot(guide.x - G.p.x, guide.y - G.p.y, guide.z - G.p.z)) + ' m away' + (G.tank ? ' · air tank' : '') + (G.fins ? ' · fins' : '') + '</small>' : ''); if (dp._k !== t) dp.innerHTML = dp._k = t; }
  gear.hud(items, 1 / 60, document.body.classList.contains('touch'));
}
/* the waterfall's spray, specks in the water, and the noise of a hand taking hold */
let mist = 0, motes = 0;
/* down below: spray off each waterfall, specks in the lakes, drips into the puddles and puddle splashes */
let wade = 0;
function below(dt) {
  const p = G.p;
  for (const z of garden.ready()) {
    const f = z.fall;
    if (f && Math.hypot(f.x - p.x, f.z - p.z) < 30 && Math.abs(z.L - p.y) < 18) { z.mist = (z.mist || 0) - dt; while (z.mist <= 0) { z.mist += 0.06; const a = Math.random() * 6.28, r = 0.5 + Math.random() * 0.7; spawn('drop', f.x + Math.cos(a) * r, z.L + 0.1, f.z + Math.sin(a) * r, Math.cos(a) * 1.4, 1 + Math.random() * 2.6, Math.sin(a) * 1.4, 0.03 + Math.random() * 0.05, 0.8); } if (Math.random() < dt * 2.5) rings.push({ x: f.x, z: f.z, r: 0.6, a: 0.7 }); }
    for (const q of z.puddles) { q.t -= dt; if (q.t > 0 || Math.hypot(q.x - p.x, q.z - p.z) > 14 || Math.abs(q.y - p.y) > 6) continue; q.t = 2 + Math.random() * 4; spawn('drop', q.x, q.roof, q.z, 0, 0, 0, 0.035, Math.sqrt((q.roof - q.y) / 8)); q.drip = Math.sqrt((q.roof - q.y) / 8); }
    for (const q of z.puddles) if (q.drip !== undefined && (q.drip -= dt) <= 0) { q.drip = undefined; rings.push({ x: q.x, z: q.z, r: 0.05, a: 0.9 }); const f0 = 900 + Math.random() * 700; tone(f0, f0 * 1.8, 0.08, 0.04); }
  }
  const puddle = garden.puddle(p);
  if (puddle && G.state === 'walk' && Math.hypot(G.v.x, G.v.z) > 1) { wade -= dt; if (wade <= 0) { wade = 0.26; splashAt(p.x, p.z, 0.22, puddle.y); hiss(0.12, 2000, 0.2); } }
  while (rings.length > 8) rings.shift();
  if (G.state === 'swim') { motes -= dt; while (motes <= 0) { motes += 0.07; spawn('mote', p.x + (Math.random() - 0.5) * 9, Math.min(WATER - 0.2, p.y + (Math.random() - 0.3) * 4), p.z + (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 0.12, -0.04, (Math.random() - 0.5) * 0.12, 0.008 + Math.random() * 0.01, 5); } }
  if (moves.tookHold()) { hiss(0.05, 900, 0.16); tone(130, 85, 0.06, 0.1); }
}
/* the music and the sounds of the place follow where you are */
let music = null;
function soundscape(dt) {
  if (!ac) return; if (!music) music = DeepMusic(ac, out);
  const way = Deep.way, r = way && way.roomAt(G.p.x, G.p.y, G.p.z), l = r && r.look.layout;
  const mood = menu && menu.on ? 'menu' : !way ? 'sunny' : !r ? 'cool' : r.hazard ? 'hot' : r.look.green > 0.6 ? 'sunny' : 'cool';
  music.update(dt, { mood, under: cam.eye[1] < WATER, lava: l === 'lava', water: !way ? clamp((G.p.x + 14) / 14, 0.15, 1) : !r || r.hazard ? 0 : clamp(1 - (G.p.y - WATER) / 6, 0.2, 1) });
}
function ambient(dt) {
  soundscape(dt);
  if (Deep.way) { below(dt); return; }
  mist -= dt; while (mist <= 0) { mist += 0.04; const a = Math.random() * 6.28, r = 0.5 + Math.random() * 0.7; spawn('drop', fallAt.x + Math.cos(a) * r, WATER + 0.1, fallAt.z + Math.sin(a) * r, Math.cos(a) * 1.4, 1 + Math.random() * 2.6, Math.sin(a) * 1.4, 0.03 + Math.random() * 0.05, 0.8); }
  if (Math.random() < dt * 2.5) { rings.push({ x: fallAt.x, z: fallAt.z, r: 0.6, a: 0.7 }); while (rings.length > 8) rings.shift(); }
  if (G.p.y < WATER - 1.3) { motes -= dt; while (motes <= 0) { motes += 0.07; spawn('mote', G.p.x + (Math.random() - 0.5) * 9, Math.min(WATER - 0.2, G.p.y + (Math.random() - 0.3) * 4), G.p.z + (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 0.12, -0.04, (Math.random() - 0.5) * 0.12, 0.008 + Math.random() * 0.01, 5); } }
  if (moves.tookHold()) { hiss(0.05, 900, 0.16); tone(130, 85, 0.06, 0.1); }
}
let cheer = 0, action = { name: '', t: 9 }, crumbs = 0, mote = 0, spark = 0;
const act = name => { action = { name, t: 0 }; };

/* ---------- playing with friends ---------- */
let sync = null, lastVP = null;
const COLOUR = seat => (seat <= 0 ? 0 : seat + 1), HEX = ['#ffb81a', '#3daef2', '#66cc47', '#ff759e', '#a375f2'], others = new Map();
function together(dt) {
  if (sync) sync.climb = climbTime;
  if (!sync) return;
  /* kicked free, or bitten, or threw someone: tell them */
  if (sync.carriedBy && G.state !== 'carried') { DeepRoom.send({ t: 'escape' }, sync.carriedBy); sync.carriedBy = null; }
  for (const e of G.events) { if (e === 'escape' && sync.carriedBy) { DeepRoom.send({ t: 'escape' }, sync.carriedBy); sync.carriedBy = null; } if (e.startsWith('bite:')) DeepRoom.send({ t: 'chomp', x: G.shark.x, z: G.shark.z }, e.slice(5)); }
  for (const e of items.events) { if (e.e === 'mend') DeepRoom.send({ t: 'mend' }, e.who); if (e.e === 'carry') DeepRoom.send({ t: 'carry' }, e.who); if (e.e === 'toss') DeepRoom.send({ t: 'toss', x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz }, e.who); }
  items.friends = []; G.others = [];
  for (const [id, p] of sync.players) {
    const k = 1 - Math.exp(-14 * dt); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k; if (Math.hypot(p.tx - p.x, p.ty - p.y, p.tz - p.z) > 4) { p.x = p.tx; p.y = p.ty; p.z = p.tz; }
    if (p.state !== 'carried' && p.state !== 'dead') items.friends.push({ type: 'friend', who: id, x: p.x, y: p.y + 0.8, z: p.z, where: 'world' });
    /* you cannot stand inside each other */
    if (p.state !== 'carried' && G.state !== 'carried' && G.state !== 'climb' && G.state !== 'rope' && !(items.hand && items.hand.who === id)) { const dx = G.p.x - p.x, dz = G.p.z - p.z, d = Math.hypot(dx, dz); if (d < 0.72 && Math.abs(G.p.y - p.y) < 1.4) { const k = (0.72 - d) * 0.5 / (d || 1); G.p.x += (d ? dx : 1) * k; G.p.z += dz * k; } }
    G.others.push({ id, hurt: p.hurt, x: p.x, y: p.y, z: p.z, in: p.state === 'swim', splash: p.state === 'swim' ? Math.hypot(p.f, p.s) : 0 });
    /* what they are holding goes where their hands are */
    for (const it of items.list) if (it.where === 'other' && it.by === id) { it.x = p.x - Math.sin(p.face) * 0.5; it.y = p.y + 1.05; it.z = p.z - Math.cos(p.face) * 0.5; }
  }
  if (items.hand && items.hand.type === 'friend') { const h = items.hand, p = sync.players.get(h.who); if (!p) items.hand = null; else { h.x = G.p.x; h.y = G.p.y + 2.1; h.z = G.p.z; } }
  const holder = sync.carriedBy && sync.players.get(sync.carriedBy);
  if (G.state === 'carried') { if (holder) { G.p.x = holder.x; G.p.y = holder.y + 2.05; G.p.z = holder.z; } else { G.state = 'air'; sync.carriedBy = null; } }
  /* the host's shark */
  if (!sync.host && sync.shark) { const s = G.shark, q = sync.shark, k = 1 - Math.exp(-10 * dt); G.netShark = true; s.x += (q.x - s.x) * k; s.y += (q.y - s.y) * k; s.z += (q.z - s.z) * k; s.heading += Math.atan2(Math.sin(q.heading - s.heading), Math.cos(q.heading - s.heading)) * k; s.mode = q.mode; }
  const carried = items.hand && items.hand.type === 'friend';
  const info = { x: +G.p.x.toFixed(2), y: +G.p.y.toFixed(2), z: +G.p.z.toFixed(2), face: +G.face.toFixed(2), state: G.state, hurt: G.hurt ? 1 : 0, pd: G.pound ? 1 : 0, mt: G.wriggle && G.wriggle.dur ? +G.wriggle.t.toFixed(2) : undefined, hn: hoots, em: emote ? emote.i + 1 : 0, et: emote ? +(clock - emote.at).toFixed(2) : 0, l: G.lamps, n: account.name || undefined, a: action.t < 0.8 ? action.name : '', at: +action.t.toFixed(2), hold: holding() ? 1 : 0, stride: +G.stride.toFixed(2), f: +moves.gait.f.toFixed(1), s: +moves.gait.s.toFixed(1), vy: +G.v.y.toFixed(1), pitch: +cam.pitch.toFixed(2), crouch: !!G.crouched, slide: +(G.slide || 0).toFixed(2), downT: +(G.downT || 0).toFixed(2), charge: +items.charge.toFixed(2), eating: +items.eating.toFixed(2), rope: carried ? [1] : null, who: carried ? items.hand.who : null };
  for (const o of DeepSync.tick(sync, info, dt)) DeepRoom.send(o.msg, o.to);
}
/* where a friend's hands and feet would be on the rock */
function theirGrips(p) {
  const fx = -Math.sin(p.face), fz = -Math.cos(p.face), s = probe(p.x + fx * 0.45, p.y + 0.9, p.z + fz * 0.45), l = Math.hypot(s.nx, s.nz), n = l > 0.2 ? [s.nx / l, 0, s.nz / l] : [-fx, 0, -fz];
  const t = [n[2], 0, -n[0]], grips = [[-0.27, 1.64, 0.07], [0.27, 1.47, 0.07], [-0.42, 0.06, 0.14], [0.42, 0.28, 0.14]].map(([side, y, proud], i) => ({ cur: moves.gripFor(p, n, t, side, y + Math.sin(p.stride * 1.6 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.14, proud, i < 2), t: 1 }));
  return { grips, n };
}
let shroom_ = null;
/* the bouncy mushrooms near you, squashing and springing back when somebody lands on one */
function drawSprings() {
  if (!shroom_) shroom_ = part(o => {
    const RED = [0.95, 0.24, 0.3], CREAM = [1, 0.93, 0.8], DOT = [1, 0.97, 0.9];
    tube(o, [0, -0.15, 0], [0, 0.5, 0], 0.34, 0.24, CREAM, null, 0, 20);
    ball(o, [0, 0.56, 0], [1.02, 0.32, 1.02], RED, [1, 1, 1], 0.12, 34, 18); ball(o, [0, 0.47, 0], [0.9, 0.12, 0.9], CREAM, [1, 1, 1], 0.1, 28, 8);
    for (const [a, k, r] of [[0.3, 0.55, 0.15], [1.7, 0.7, 0.11], [2.9, 0.4, 0.13], [4.1, 0.72, 0.14], [5.3, 0.5, 0.1], [0, 0, 0.17]]) ball(o, [Math.cos(a) * k, 0.56 + 0.32 * Math.sqrt(1 - k * k / 1.05), Math.sin(a) * k], [r, r * 0.35, r], DOT, [1, 1, 1], 0.4, 12, 8);
  });
  const p = G.p, rooms = Deep.way ? Deep.way.rooms.filter(r => Math.abs(r.L - p.y) < 30 && Math.hypot(r.x - p.x, r.z - p.z) < 90) : [null];
  let fresh = 0; for (const r of rooms) if (!(r && !r._springs && fresh++)) for (const q of Deep.springs(r)) { if (Math.hypot(q.x - p.x, q.z - p.z) > 70) continue; const t = G.t - q.hit, w = t < 0.6 ? Math.sin(t * 26) * 0.35 * (1 - t / 0.6) : Math.sin(clock * 2 + q.x) * 0.015; draw(shroom_, M(move(q.x, q.y, q.z), size(1 + w * 0.6, 1 - w, 1 + w * 0.6))); }
}
const under_ = new Map();
let BM_ = null;
/* the ground below a spot (remembered, so a resting thing is only looked at once) */
function floorUnder(x, y, z) {
  const key = Math.round(x * 4) + ',' + Math.round(y * 4) + ',' + Math.round(z * 4) + ',' + cave; let q = under_.get(key); if (q !== undefined) return q;
  if (under_.size > 700) under_.clear();
  const t = cast(x, y + 0.4, z, 0, -1, 0, 7); q = null;
  if (t >= 0) { const gy = y + 0.4 - t, n = probe(x, gy, z); if (n.ny > 0.45) q = { y: gy, n: [n.nx, n.ny, n.nz] }; }
  under_.set(key, q); return q;
}
function drawShadows(eye) {
  const spots = [], near = (x, z, far) => Math.hypot(x - eye[0], z - eye[2]) < far;
  for (const it of items.list) if (it.where === 'world' && it.type !== 'buddy' && near(it.x, it.z, 20) && spots.length < 34) { const T = DeepItems.TYPES[it.type]; spots.push([it.x, it.y, it.z, (T.half || T.r) * 1.25]); }
  if (buddyItem && buddyItem.where === 'world' && near(buddyItem.x, buddyItem.z, 40)) spots.push([buddyItem.x, buddyItem.y - 0.3, buddyItem.z, 0.5]);
  if (guide && near(guide.x, guide.z, 45)) spots.push([guide.x, guide.y + 0.2, guide.z, 0.5]);
  if (sync) for (const q of sync.players.values()) if (near(q.x, q.z, 40)) spots.push([q.x, q.y + 0.2, q.z, 0.5]);
  const room_ = Deep.way ? Deep.way.roomAt(G.p.x, G.p.y, G.p.z) : null; if (!Deep.way || room_) for (const q of Deep.springs(room_)) if (near(q.x, q.z, 45)) spots.push([q.x, q.y + 0.1, q.z, 1.15]);
  if (!spots.length) return;
  gl.useProgram(solid.p); gl.blendColor(0, 0, 0, 0.068); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_CONSTANT_ALPHA);
  for (const [x, y, z, r] of spots) { const q = floorUnder(x, y, z); if (!q || y - q.y > 4) continue; const n = q.n, ax = norm(cross(n, [0, 0, 1])), az = cross(ax, n), k = r * clamp(1 - (y - q.y) / 6, 0.4, 1);
    draw(BODY.shadow5, new Float32Array([ax[0] * k, ax[1] * k, ax[2] * k, 0, n[0], n[1], n[2], 0, az[0] * k, az[1] * k, az[2] * k, 0, x, q.y, z, 1])); }
}
/* Y: a big chimp hoot. A ring of puffs rolls out from you, and friends hear it from where you are */
let hoots = 0, hootAt = -9;
function hootRing(x, y, z) {
  monkeySound('ooh', x, y, z);
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; spawn('firefly', x + Math.cos(a) * 0.5, y + 0.2, z + Math.sin(a) * 0.5, Math.cos(a) * 7, 0.15, Math.sin(a) * 7, 0.032, 0.5); }
}
function hoot() { if (G.state === 'dead' || (menu && menu.on) || clock - hootAt < 1.4) return; hootAt = clock; hoots++; mdid.hoot = true; hootRing(G.p.x, G.p.y, G.p.z); answerAt = clock + 0.9; }
/* whoever is with you hoots back: the guide in the cave, your buddy at camp */
let answerAt = 0;
function answer() {
  if (!answerAt || clock < answerAt) return; answerAt = 0;
  const q = Deep.way ? guide : buddyItem && buddyItem.where === 'world' ? buddyItem : null;
  if (q && Math.hypot(q.x - G.p.x, q.y - G.p.y, q.z - G.p.z) < 40) hootRing(q.x, q.y - (Deep.way ? 0 : 0.4), q.z);
}
/* now and then a fish leaps clean out of the water near you */
let leap = null, leapWait = 3;
function drawLeaps(dt) {
  if (!leap && (leapWait -= dt) <= 0) {
    leapWait = 1.5 + Math.random() * 4; const a = Math.random() * 6.283, d = 5 + Math.random() * 12, x = G.p.x + Math.cos(a) * d, z = G.p.z + Math.sin(a) * d;
    const h = Math.random() * 6.283, wet = (px, pz) => sdf(px, WATER - 0.7, pz) > 0.5 && sdf(px, WATER + 1.4, pz) > 0.5 && (!Deep.way || Deep.way.water(px, WATER - 0.5, pz) === WATER);
    if (Math.abs(G.p.y - WATER) < 14 && wet(x, z) && wet(x + Math.cos(h) * 0.9, z + Math.sin(h) * 0.9) && wet(x + Math.cos(h) * 1.8, z + Math.sin(h) * 1.8)) { leap = { x, z, t: 0, dx: Math.cos(h), dz: Math.sin(h), w: WATER, kind: Math.floor(Math.random() * life.KINDS.length) }; splashAt(x, z, 0.3); }
  }
  if (!leap) return;
  leap.t += dt / 0.9; if (leap.t >= 1) { splashAt(leap.x + leap.dx * 1.8, leap.z + leap.dz * 1.8, 0.45); hiss(0.18, 1500, 0.14); leap = null; return; }
  const u = leap.t, y = leap.w + Math.sin(u * Math.PI) * 1.25 - 0.1, tilt = Math.cos(u * Math.PI) * 1.05;
  draw(life.KINDS[leap.kind], M(move(leap.x + leap.dx * 1.8 * u, y, leap.z + leap.dz * 1.8 * u), ry(Math.atan2(-leap.dx, -leap.dz)), rx(tilt), size(1.7)));
}
function drawFriends(dt, eye) {
  if (!sync) return;
  /* those doing the carrying are drawn first, so the carried can be laid on their hands */
  const spots = new Map(); theirSpot = null;
  const h = items.hand; if (h && h.type === 'friend') { const c = outside ? holdSpot : lastC && overhead(lastC); if (c) spots.set(h.who, { p: c, face: G.face }); }
  for (const [id, p] of [...sync.players].sort((a, b) => (a[1].state === 'carried' ? 1 : 0) - (b[1].state === 'carried' ? 1 : 0))) {
    const lift = p.state === 'carried' && spots.get(id);
    if (p.hn !== p.hnWas) { if (p.hnWas !== undefined && p.hn > p.hnWas && clock - (p.hootAt || -9) > 1.4) { p.hootAt = clock; if (Math.hypot(p.x - G.p.x, p.y - G.p.y, p.z - G.p.z) < 55) hootRing(p.x, p.y, p.z); } p.hnWas = p.hn; }
    if (!lift && Math.hypot(p.x - eye[0], p.z - eye[2]) > 55 || (!outside && !lift && Math.hypot(p.x - eye[0], p.y + 1.3 - eye[1], p.z - eye[2]) < 0.6)) continue;          /* never draw someone inside your own eyes */
    let who = others.get(id); if (!who || who.colour !== COLOUR(p.seat)) others.set(id, who = hero.person(COLOUR(p.seat)));
    const held = items.list.find(i => i.where === 'other' && i.held && i.by === id), T = held && DeepItems.TYPES[held.type], sp = Math.hypot(p.f, p.s), carrying = p.rope && p.rope[0] === 1;
    const wraps = held && held.type === 'bandage' && p.eating > 0; if (p.em !== p.emWas || p.emT !== p.emHeard) { if (p.em !== p.emWas || Math.abs(p.emT - p.emClock) > 0.4) p.emClock = p.emT; p.emWas = p.em; p.emHeard = p.emT; } p.emClock += dt;
    const st = { rag: p.state === 'down' ? Math.max(0, 1.6 - p.downT) : undefined, mantle: p.mantle, pound: !!p.pound, emote: p.em ? { i: p.em - 1, t: p.emClock } : null, act: p.act ? { name: p.act, t: p.actT } : null, wrap: wraps ? p.eating / 6.5 : 0, lamps: p.lamps, x: p.x, y: p.y, z: p.z, face: p.face, t: clock + p.seat * 3, f: p.f, s: p.s, k: clamp(sp / 3.4, 0, 1), run: clamp((sp - 4.3) / 2, 0, 1), phase: p.stride, vy: p.vy, mode: p.state === 'dead' ? 'down' : p.state === 'walk' ? (p.hurt ? 'crawl' : p.slide > 0 ? 'slide' : p.crouch ? 'crouch' : 'walk') : p.state === 'carried' ? 'air' : p.state, under: p.y < WATER - 1.75, sway: Math.sin(p.stride * 1.6) * 0.8, stamina: 1, downT: p.state === 'dead' ? 3 : p.downT, grips: null, normal: null,
      hold: carrying ? { r: 0.42, over: true, charge: p.charge, eating: 0 } : held && held.type !== 'buddy' ? { wrap: T.wrap, grip: T.grip, r: T.half || T.r, big: T.weight >= 3, over: false, charge: p.charge, eating: wraps ? 0 : p.eating } : held ? { r: T.r, over: true, charge: p.charge, eating: 0 } : null };
    if (p.state === 'climb') { const g = theirGrips(p); st.grips = g.grips; st.normal = g.n; }
    if (p.state === 'carried') { st.vy = -9; const c = lift ? lift.p : [p.x, p.y, p.z], f = lift ? lift.face + 1.57 : p.face; st.base = M(move(c[0], c[1], c[2]), ry(f), rx(-1.52 + Math.sin(clock * 7) * 0.05), move(0, -0.82, 0)); }
    const spot = hero.drawPerson(who, st, dt);
    if (carrying && spot && p.who) { if (p.who === sync.me) theirSpot = { p: spot, face: p.face }; else spots.set(p.who, { p: spot, face: p.face }); }
    if (held && spot) { if (held.type === 'buddy') drawBuddy(dt, spot); else gear.drawHeld(held, spot.w ? gear.attach(held, spot.w, spot.f, spot.b, spot.s, 1, p.face) : M(move(spot[0], spot[1], spot[2]), ry(p.face + 1.57)), clock); }
  }
}
/* a little arrow in their colour over each friend, so you can find each other */
/* ---------- missions: one in every cavern (rules in missions.js) ---------- */
let mission = null, mroom = -1, mfor = undefined, mdone = new Set(), mmade = new Map();
const mdid = { hoot: false, jumped: false, slammed: false };
let missionsWon = 0; try { missionsWon = +localStorage.getItem('deep_missions') || 0; } catch (e) { /* not kept */ }
const missionMesh = new Map();
function missionThing(m) {
  let mesh = missionMesh.get(m.shape); if (mesh) return mesh;
  mesh = part(o => {
    const c = m.colour, dark = c.map(v => v * 0.55);
    if (m.thing === 'Banana') { const at = i => { const a = -1.1 + i * 0.44; return [Math.sin(a) * 0.34, (1 - Math.cos(a)) * 0.34, 0]; }, fat = [0.03, 0.075, 0.098, 0.098, 0.075, 0.035]; for (let i = 0; i < 5; i++) tube(o, at(i), at(i + 1), fat[i], fat[i + 1], c, null, 0.55, 7); tube(o, at(-0.35), at(0), 0.022, 0.03, [0.4, 0.28, 0.1], null, 0, 6); }
    else { const sides = 3 + m.shape % 5, tall = 0.22 + (m.shape % 3) * 0.07, wide = 0.13 + (m.shape % 4) * 0.025; tube(o, [0, 0, 0], [0, tall, 0], wide, 0.01, c, null, 0.55, sides); tube(o, [0, 0, 0], [0, -tall * 0.7, 0], wide, 0.01, dark, null, 0.35, sides); if (m.shape % 2) ball(o, [0, tall + 0.08, 0], [0.06, 0.06, 0.06], c, null, 0.9, 6, 4); }
  });
  missionMesh.set(m.shape, mesh); return mesh;
}
function missionStep(dt, inp) {
  const way = Deep.way;
  if (!way || (menu && menu.on)) { mission = null; mroom = -1; mdid.hoot = mdid.jumped = mdid.slammed = false; return; }
  if (mfor !== way) { mfor = way; mission = null; mroom = -1; mmade = new Map(); mdone = new Set(); try { const q = JSON.parse(localStorage.getItem('deep_mdone') || 'null'); if (q && q.seed === way.seed) mdone = new Set(q.rooms); } catch (e) { /* none */ } }
  const r = way.roomAt(G.p.x, G.p.y, G.p.z);
  if (r && r.i !== mroom) {
    mroom = r.i;
    if (!mmade.has(r.i)) { const m = DeepMissions.make(way, way.sdf, marchDown(way.sdf), way.seed, r.i); if (m && mdone.has(r.i)) m.done = true; mmade.set(r.i, m); if (m && !m.done) { say('NEW MISSION'); sayT = 2.2; tone(440, 880, 0.18, 0.12, 'triangle'); } }
    mission = mmade.get(r.i);
  }
  const what = DeepMissions.tick(mission, { x: G.p.x, y: G.p.y, z: G.p.z, grounded: G.state === 'walk', moving: Math.abs(inp.mx) + Math.abs(inp.mz) > 0.1, crouch: G.state === 'walk' && !!G.crouched, dance: !!emote, hoot: mdid.hoot, jumped: mdid.jumped, slammed: mdid.slammed }, dt);
  mdid.hoot = mdid.jumped = mdid.slammed = false;
  if (what === 'step') { tone(660, 990, 0.14, 0.14, 'triangle'); for (let i = 0; i < 16; i++) spawn('spark', G.p.x, G.p.y + 0.8, G.p.z, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.03, 0.8); }
  if (what === 'late') { say('OUT OF TIME: TRY AGAIN'); sayT = 2.4; tone(300, 120, 0.4, 0.15, 'sawtooth'); }
  if (what === 'done') {
    missionsWon++; mdone.add(mission.i); G.bite = true; G.stamina = 1;
    try { localStorage.setItem('deep_missions', '' + missionsWon); localStorage.setItem('deep_mdone', JSON.stringify({ seed: way.seed, rooms: [...mdone] })); } catch (e) { /* not kept */ }
    say('MISSION COMPLETE'); sayT = 2.6; [523, 659, 784, 1046].forEach((n, i) => tone(n, n, 0.22, 0.14, 'triangle', i * 0.11));
    for (let i = 0; i < 70; i++) spawn(['snow', 'ember', 'petal', 'leaf'][i % 4], G.p.x + (Math.random() - 0.5), G.p.y + 2, G.p.z + (Math.random() - 0.5), (Math.random() - 0.5) * 5, 1 + Math.random() * 4, (Math.random() - 0.5) * 5, 0.04, 1.6);
  }
}
function drawMission() {
  drawWay();
  if (!mission || mission.done) return;
  const s = mission.steps[mission.step]; if (s.act === 'home') return;
  if (Math.hypot(s.x - G.p.x, s.z - G.p.z) > 60) return;
  if (Math.random() < 0.35) spawn('spark', s.x + (Math.random() - 0.5) * 0.6, s.y + 0.4 + Math.random() * 3.5, s.z + (Math.random() - 0.5) * 0.6, 0, 0.9, 0, 0.05, 0.8);          /* (a column of sparks, so you can spot it) */
  draw(missionThing(mission), M(move(s.x, s.y + 0.55 + Math.sin(clock * 2.4) * 0.08, s.z), ry(clock * 1.6), size(2.7)));
}
const TAP_SAY = { dance: 'Go to the @ and tap DANCE', hoot: 'Go to the @ and tap HOOT', duck: 'Go to the @ and hold DIVE to crouch', pound: 'By the @: tap JUMP, then DIVE in the air' };
function missionPanel() {
  const el = document.getElementById('mission'), m = mission, show = !!(m && Deep.way && !(menu && menu.on) && !(m.done && m.shown && clock - m.shown > 6));
  if (m && m.done && !m.shown) m.shown = clock;
  if (el.hidden === show) el.hidden = !show;
  if (!show) return;
  const s = m.steps[Math.min(m.step, m.steps.length - 1)], far = Math.hypot(s.x - G.p.x, s.z - G.p.z), up = s.y - G.p.y, here = far < 2.2 && Math.abs(up) < 2.6, d = Math.round(Math.hypot(far, up));
  const where = here ? (s.act === 'jump' ? 'Jumps: ' + Math.min(3, m.jumps) + ' of 3' : 'You are there! Do it now') : up > 3 ? 'Follow the green arrow: ' + d + ' m, higher up' : up < -3 ? 'Follow the green arrow: ' + d + ' m, lower down' : 'Follow the green arrow: ' + d + ' m';
  const key = m.i + ':' + m.step + ':' + m.done + ':' + where + ':' + (m.limit && m.step > 0 ? Math.ceil(m.left) : 0);
  if (el._k === key) return; el._k = key; el.textContent = '';
  const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; el.appendChild(e); return e; };
  add('b', 'YOUR MISSION');
  if (m.done) { add('p', 'Done!', 'ok'); return; }
  add('p', ((matchMedia('(pointer: coarse)').matches && TAP_SAY[s.act]) || s.text).replace('@', m.thing), 'now');
  add('p', where, 'where');
  if (m.steps.length > 1) add('small', 'Step ' + (m.step + 1) + ' of ' + m.steps.length);
  if (m.limit) add('small', m.step > 0 ? 'Time left: ' + Math.max(0, Math.ceil(m.left)) + ' s' : 'Time limit: ' + m.limit + ' s');
}
/* ---------- the way down: yellow arrows along a walkable path (waynav.js works it out) ---------- */
let nav = null, wayAim = null, chev = null;
function wayStep(dt) {
  const way = Deep.way;
  if (!way || (menu && menu.on) || G.won || G.state === 'dead') { wayAim = null; return; }
  if (!nav || nav.way !== way) nav = DeepWay.create(way);
  wayAim = DeepWay.update(nav, G.p, G.state === 'walk' || G.state === 'swim' || G.state === 'climb', dt, 3);
}
/* little yellow arrowheads hanging over the next stretch of the path */
function drawWay() {
  const path = wayAim && wayAim.path; if (!path) return;
  if (!chev) chev = part(o => { tube(o, [0, 0, -0.16], [0, 0, 0.3], 0.2, 0.01, [1, 0.82, 0.12], null, 0.85, 4); });
  let since = 1.2, shown = 0;
  for (let i = wayAim.n + 1; i < path.length && shown < 5; i++) {
    const a = path[i - 1], b = path[i]; since += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (since < 2.4) continue; since = 0;
    const c = path[Math.min(path.length - 1, i + 2)], dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, beat = 1 + 0.28 * Math.max(0, Math.sin(clock * 5 - shown * 0.9)); shown++;
    draw(chev, M(move(b.x, b.y + 0.55, b.z), ry(Math.atan2(dx, dz)), rx(-Math.atan2(dy, Math.hypot(dx, dz))), size(beat)));
  }
}
const WAY_SAY = { 2: ['DIVE: hold C', 'DIVE: hold DIVE'], 3: ['GRAB THE VINE: E', 'GRAB THE VINE: ROPE'], 4: ['CLIMB: hold SPACE', 'CLIMB: hold JUMP'], 1: ['HOP DOWN', 'HOP DOWN'] };
function wayMark() {
  if (!wayAim) return '';
  const say_ = WAY_SAY[wayAim.kind], text = say_ ? say_[matchMedia('(pointer: coarse)').matches ? 1 : 0] : 'THIS WAY';
  return arrowAt(wayAim.x, wayAim.y + 1.6, wayAim.z, 'way', '<s>' + text + '</s>');
}
/* an arrow over a place when you can see it, at the edge of the screen pointing the way when not */
function arrowAt(x, y, z, cls, words) {
  if (!lastVP) return '';
  const V = lastVP, w = V[3] * x + V[7] * y + V[11] * z + V[15];
  let sx = (V[0] * x + V[4] * y + V[8] * z + V[12]) / Math.abs(w || 1), sy = (V[1] * x + V[5] * y + V[9] * z + V[13]) / Math.abs(w || 1);
  const off = w <= 0.2 || Math.abs(sx) > 0.72 || Math.abs(sy) > 0.72;
  let turn = 180;
  if (off) { if (w <= 0.2 && Math.abs(sx) < 0.2) sx = sx < 0 ? -0.2 : 0.2; const k = 0.7 / Math.max(Math.abs(sx), Math.abs(sy) * 1.1, 1e-3); sx *= k; sy *= k; turn = Math.atan2(sx, sy) * 180 / Math.PI; }
  return '<i class="' + cls + '" style="left:' + ((sx * 0.5 + 0.5) * 100).toFixed(1) + '%;top:' + ((0.5 - sy * 0.5) * 100).toFixed(1) + '%"><u style="transform:rotate(' + turn.toFixed(0) + 'deg)">▲</u>' + words + '</i>';
}
/* the arrow to the step you are on: over it when you can see it, at the edge of the screen pointing the way when not */
function missionMark() {
  const m = mission; if (!m || m.done || !lastVP) return '';
  const s = m.steps[m.step], d = Math.hypot(s.x - G.p.x, s.y - G.p.y, s.z - G.p.z);
  const V = lastVP, x = s.x, y = s.y + 1.5, z = s.z, w = V[3] * x + V[7] * y + V[11] * z + V[15];
  let sx = (V[0] * x + V[4] * y + V[8] * z + V[12]) / Math.abs(w || 1), sy = (V[1] * x + V[5] * y + V[9] * z + V[13]) / Math.abs(w || 1);
  const off = w <= 0.2 || Math.abs(sx) > 0.86 || Math.abs(sy) > 0.8;
  let turn = 180;
  if (off) { if (w <= 0.2 && Math.abs(sx) < 0.2) sx = sx < 0 ? -0.2 : 0.2; const k = 0.82 / Math.max(Math.abs(sx), Math.abs(sy) * 1.1, 1e-3); sx *= k; sy *= k; turn = Math.atan2(sx, sy) * 180 / Math.PI; }
  return '<i class="goal" style="left:' + ((sx * 0.5 + 0.5) * 100).toFixed(1) + '%;top:' + ((0.5 - sy * 0.5) * 100).toFixed(1) + '%"><u style="transform:rotate(' + turn.toFixed(0) + 'deg)">▲</u>' + Math.round(d) + ' m</i>';
}
function marks() {
  const el = document.getElementById('marks'); let html = wayMark() + missionMark();
  if (sync && lastVP) for (const p of sync.players.values()) {
    const V = lastVP, x = p.x, y = p.y + (p.hurt ? 1.35 : 2.35), z = p.z, w = V[3] * x + V[7] * y + V[11] * z + V[15]; if (w <= 0.2) continue;
    const sx = (V[0] * x + V[4] * y + V[8] * z + V[12]) / w, sy = (V[1] * x + V[5] * y + V[9] * z + V[13]) / w; if (Math.abs(sx) > 0.98 || Math.abs(sy) > 0.95) continue;
    html += '<i style="left:' + ((sx * 0.5 + 0.5) * 100).toFixed(1) + '%;top:' + ((0.5 - sy * 0.5) * 100).toFixed(1) + '%;color:' + HEX[COLOUR(p.seat)] + '">' + (DeepAccounts.cleanName(p.name) ? '<s translate="no">' + p.name + '</s><br>' : '') + (p.hurt ? '✚ HURT' : '▼') + '</i>';
  }
  if (guide && lastVP) {
    const V = lastVP, x = guide.x, y = guide.y + 2.3, z = guide.z, w = V[3] * x + V[7] * y + V[11] * z + V[15], e = cam.eye, dx = x - e[0], dy = guide.y + 1.2 - e[1], dz = z - e[2], d = Math.hypot(dx, dy, dz);
    guideSeen = d < 40 && (d < 1 || cast(e[0], e[1], e[2], dx / d, dy / d, dz / d, d - 0.6) < 0);
    if (guideSeen && w > 0.2) { const sx = (V[0] * x + V[4] * y + V[8] * z + V[12]) / w, sy = (V[1] * x + V[5] * y + V[9] * z + V[13]) / w; if (Math.abs(sx) < 0.95 && Math.abs(sy) < 0.9) html += '<i class="lead" style="left:' + ((sx * 0.5 + 0.5) * 100).toFixed(1) + '%;top:' + ((0.5 - sy * 0.5) * 100).toFixed(1) + '%">' + (guide.wait ? 'WAITING' : d < DeepGuide.REACH ? 'HOLD E' : 'GUIDE') + '<br>▼</i>'; }
  }
  if (el._k !== html) el.innerHTML = el._k = html;
}
const $ = id => document.getElementById(id);
function toggleRoom(show) { const el = $('room'); el.hidden = show === undefined ? !el.hidden : !show; $('say').style.visibility = el.hidden ? '' : 'hidden'; if (!el.hidden && document.exitPointerLock) document.exitPointerLock(); }
function roomUI(msg) {
  const on = DeepRoom.on; $('rout').hidden = on; $('rin').hidden = !on; if (msg !== undefined) $('rmsg').textContent = msg;
  if (on) { $('rshow').textContent = DeepRoom.code; const n = sync ? sync.players.size + 1 : 1; $('rwho').textContent = !DeepRoom.hostId ? 'Looking for the room…' : n + (n === 1 ? ' player: waiting for friends' : ' players'); }
  $('friends').textContent = on ? DeepRoom.code + ' · ' + (sync ? sync.players.size + 1 : 1) : 'FRIENDS';
}
/* leaving a room: what others held is put down, and the cave is yours alone again */
let borrowed = false;
function alone() {
  if (!sync) return;
  if (!sync.host && cave && sync.visited) borrowed = true;          /* this cave was a friend's: it is not yours to save */
  for (const id of [...sync.players.keys()]) DeepSync.left(sync, id);
  for (const it of items.list) if (it.where === 'other') { it.where = 'world'; it.rest = 0; }
  if (!sync.host && guide && Deep.way) { let best = 1e9, mark = 0; Deep.way.marks.forEach((m, i) => { const d = Math.hypot(m.x - guide.x, m.y - guide.y, m.z - guide.z); if (d < best) { best = d; mark = i; } }); DeepGuide.resume(guide, { mark, x: guide.x, y: guide.y, z: guide.z }); }
  items.sim = null; items.claim = null; items.friends = []; G.others = []; G.netShark = false; if (G.state === 'carried') G.state = 'air'; if (items.hand && items.hand.type === 'friend') items.hand = null; sync = null;
}
function enter(how) {
  const fromMenu = menu && menu.on; if (fromMenu) { play('down'); toggleRoom(true); }
  alone(); wake(); roomUI('Connecting…');
  /* someone joining starts from a fresh cave, then hears what has changed */
  const go = how === 'make' ? DeepRoom.create() : DeepRoom.join($('rcode').value);
  roomUI('');
  go.then(() => { if (!DeepRoom.on) return; if (how !== 'make') { keep(); const q = saved(); setCave(cave, q && q.seed === cave ? q : null); } sync = DeepSync.create(DeepRoom.me, DeepRoom.host, G, items); sync.cave = cave; roomUI(''); }).catch(e => { DeepRoom.leave(); alone(); roomUI(e.message); });
}
DeepVoice.init({ sync: () => sync, name: () => account.name });
DeepRoom.onMessage = (m, from) => { if (m.t === 'vc') { DeepVoice.hear(m, from); return; } if (!sync) return; if (m.t === 'world' && !sync.host && (m.cave || null) !== cave) { setCave(m.cave || null); sync = DeepSync.create(DeepRoom.me, false, G, items); sync.cave = cave; }
  if (m.t === 'world' && !sync.host) { sync.visited = true; if (typeof m.tm === 'number' && m.tm >= 0 && m.tm < 1e6) climbTime = m.tm; } if (m.t === 'world' && !sync.host && cave) { if (m.solo) guide = null; else if (!guide) guide = DeepGuide.create(Deep.way); } if (m.t === 'gone') { DeepSync.left(sync, m.id); others.delete(m.id); roomUI(); return; } const n = sync.players.size; DeepSync.receive(sync, m, from); if (sync.players.size !== n) roomUI(); };
DeepRoom.onJoin = id => { if (sync) DeepSync.welcome(sync, id); say('A FRIEND!'); tone(520, 1040, 0.25, 0.2, 'triangle'); };
DeepRoom.onLeave = id => { if (sync) { DeepSync.left(sync, id); others.delete(id); } roomUI(); };
DeepRoom.onEnd = why => { alone(); roomUI(why); toggleRoom(true); };
DeepRoom.onChange = () => roomUI();
$('friends').addEventListener('click', () => toggleRoom());
$('rmake').addEventListener('click', () => enter('make'));
$('rjoin').addEventListener('click', () => enter('join'));
$('rcode').addEventListener('keydown', e => { if (e.key === 'Enter') enter('join'); });
$('rleave').addEventListener('click', () => { DeepRoom.leave(); alone(); roomUI(''); });
$('rclose').addEventListener('click', () => toggleRoom(false));
$('rcopy').addEventListener('click', () => { const link = location.origin + location.pathname + '?room=' + DeepRoom.code; (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => roomUI('Link copied!'), () => roomUI(link)); });
addEventListener('pagehide', () => { keep(); sendClimb(true, true); DeepRoom.leave(); });
/* ---------- the front door ---------- */
let menu = null;
function play(mode, seed) {
  if (!menu || !menu.on) return;
  menu.hide(); toggleRoom(false);
  const from = mode === 'continue' ? saved() : null;
  setCave(from ? from.seed : mode === 'sand' ? null : seed || DeepCaves.today(), from); click(); saveIn = 4;
  if (cave) { say(from ? 'WELCOME BACK' : 'FIND THE WAY DOWN'); sayT = 3.5; }
}
function click() { wake(); tone(190, 110, 0.09, 0.25, 'triangle'); hiss(0.05, 900, 0.2); }
$('tomenu').addEventListener('click', () => { keep(); sendClimb(true); if (sync) { DeepRoom.leave(); alone(); roomUI(''); } toggleRoom(false); if (document.exitPointerLock) document.exitPointerLock(); setCave(null); if (menu) menu.show(); click(); });
/* an invite link brings you straight in */
{ const code = new URLSearchParams(location.search).get('room'); if (code) { setTimeout(() => { $('rcode').value = code; toggleRoom(true); enter('join'); }, 600); } }
const items = DeepItems.create(); let buddyItem = items.list.find(i => i.type === 'buddy');
/* which cave: 'sand' the sandbox, or 'down' the long way (its number says which one) */
let cave = null, climbTime = 0;
/* the guide, and how he looks */
let guide = null, guideP = null, guideSeen = false;
const holding = () => !!(keys.KeyE || held.take || pad.take);
function leadOn(dt) {
  if (!guide) { if (sync && sync.host) { sync.guide = null; sync.noGuide = true; } return; }
  if (sync && !sync.host) {          /* in a friend's room the host's guide is the real one */
    const q = sync.lead; if (!q) return; const k = 1 - Math.exp(-12 * dt);
    if (Math.hypot(q.x - guide.x, q.y - guide.y, q.z - guide.z) > 6) Object.assign(guide, { x: q.x, y: q.y, z: q.z });
    guide.x += (q.x - guide.x) * k; guide.y += (q.y - guide.y) * k; guide.z += (q.z - guide.z) * k; guide.face += Math.atan2(Math.sin(q.face - guide.face), Math.cos(q.face - guide.face)) * k; guide.stride = q.stride; guide.speed = q.speed; guide.vy = q.vy; guide.wait = q.wait;
    if (q.kind !== undefined) guide.kind = q.kind; guide.walked += q.speed * dt; if (guide.walked > 2.2) { guide.walked = 0; guide.trail.push({ x: guide.x, y: guide.y, z: guide.z, t: 0 }); } for (let i = guide.trail.length - 1; i >= 0; i--) if ((guide.trail[i].t += dt) > 45) guide.trail.splice(i, 1);
    return;
  }
  const friends = sync ? [...sync.players.values()].map(p => ({ x: p.x, y: p.y, z: p.z, hold: p.hold })) : [];
  const was = guide.wait;
  DeepGuide.update(guide, [{ x: G.p.x, y: G.p.y, z: G.p.z, hold: holding() }].concat(friends), dt, 3);
  if (guide.wait && !was) { say('HE WAITS'); sayT = 1.2; tone(520, 660, 0.12, 0.12, 'triangle'); }
  if (sync) { sync.guide = guide; sync.noGuide = !guide; }
}
/* the loose rock: hanging quietly, shaking when you are under it, then on its way down */
let ICICLE = null, FANG = null;
function drawTraps() {
  if (!ICICLE) { const make = (col, tip) => part(o => { tube(o, [0, 0.9, 0], [0, 0.2, 0], 0.42, 0.3, col, WHITE1, 0, 9); tube(o, [0, 0.2, 0], [0, -1, 0], 0.3, 0.02, tip, WHITE1, 0.15, 9); }); FANG = make([0.5, 0.36, 0.4], [0.74, 0.55, 0.45]); ICICLE = make([0.62, 0.82, 1], [0.9, 0.97, 1.1]); }
  const eye = cam.eye;
  for (const q of Deep.way.traps) {
    if (q.gone > 0 || Math.hypot(q.x - eye[0], q.z - eye[2]) > 34 || Math.abs(q.floor - eye[1]) > 30) continue;
    const shake = q.t > 0 && q.t < 0.8 ? Math.sin(q.t * 70) * 0.07 : 0, ice = Deep.way.rooms[q.room].theme === 'ice';
    draw(ice ? ICICLE : FANG, M(move(q.x + shake, q.y - q.fall, q.z + shake * 0.6), rz(shake * 0.8)));
  }
}
function drawGuide(dt) {
  const g = guide; if (!g) return;
  const eye = cam.eye, d = Math.hypot(g.x - eye[0], g.y - eye[1], g.z - eye[2]);
  for (const q of g.trail) if (Math.hypot(q.x - eye[0], q.y - eye[1], q.z - eye[2]) < 30) draw(BODY.spore, M(move(q.x, q.y + 0.12 + Math.sin(clock * 3 + q.x) * 0.03, q.z), size(0.038 * (1 - q.t / 45) + 0.012)));
  if (d > 55 || d < 0.7) return;
  const water_ = Deep.way.water(g.x, g.y, g.z), moving = g.speed > 0.4, under = g.y < water_ - 1.75;
  const mode = g.kind === 4 && !g.wait && Math.abs(g.vy) > 0.2 ? 'climb' : g.y < water_ - 0.9 ? 'swim' : g.kind === 1 && g.vy < -2 ? 'air' : g.kind === 3 && Math.abs(g.vy) > 1 ? 'rope' : 'walk';
  const st = { x: g.x, y: g.y, z: g.z, face: g.face, t: clock, f: moving ? g.speed : 0, s: 0, k: clamp(g.speed / 3.4, 0, 1), run: 0, phase: g.stride, vy: g.vy, mode, under, sway: Math.sin(g.stride * 1.6) * 0.8, stamina: 1, downT: 0, grips: null, normal: null, hold: null, wave: !moving && mode === 'walk' && d < 14 };
  if (mode === 'climb') { const t = theirGrips(st); st.grips = t.grips; st.normal = t.n; }
  hero.drawPerson(guideP, st, dt);
}
/* how far down to the floor from here, or -1 */
const marchDown = sdf_ => (x, y, z) => { for (let t = 0; t < 4; t += 0.05) if (sdf_(x, y - t, z) <= 0) return t; return -1; };
function supplies(way) {
  const s = way.start, list = [['flare', s.x + 1.6, s.y, s.z - 1], ['flare', s.x + 2, s.y, s.z - 0.6], ['coil', s.x - 0.5, s.y, s.z - 2], ['coil', s.x + 0.4, s.y, s.z - 2.2], ['piton', s.x + 2.4, s.y, s.z + 1], ['piton', s.x + 2.7, s.y, s.z + 0.6], ['piton', s.x + 3, s.y, s.z + 1.2], ['apple', s.x - 2, s.y, s.z - 1], ['apple', s.x - 2.3, s.y, s.z - 0.7], ['lantern', s.x + 0.5, s.y, s.z + 2.4], ['bandage', s.x + 1.2, s.y, s.z - 1.8], ['bandage', s.x + 1.6, s.y, s.z - 1.9], ['bandage', s.x + 2, s.y, s.z - 1.8], ['bandage', s.x + 2.4, s.y, s.z - 1.6]];
  /* every campfire has a little left by whoever came before */
  way.fires.slice(1).forEach(f => list.push(['apple', f.x - 0.9, f.y, f.z], ['coil', f.x, f.y, f.z - 1], ['flare', f.x - 0.4, f.y, f.z + 0.9], ['bandage', f.x - 1, f.y, f.z + 0.3], ['bandage', f.x - 1.3, f.y, f.z - 0.2]));
  /* what is waiting at the end of each drowned side cave */
  for (const r of way.rooms) if (r.pocket) { const q = r.pocket.loot; list.push([r.pocket.type, q.x, q.y, q.z], ['bandage', q.x + 0.5, q.y, q.z + 0.4]); }
  /* a chest to find in every cavern, somewhere off the path you came in by (the same one for everyone in a room) */
  const GOODS = ['flare', 'coil', 'piton', 'apple', 'bandage', 'lantern', 'gold', 'crystal'];
  for (const r of way.rooms) {
    const spots = DeepMissions.places(way, way.sdf, marchDown(way.sdf), r.i); if (!spots.length) continue;
    const roll = k => (Math.imul(way.seed ^ (r.i * 2654435761 + k * 40503), 2246822519) >>> 0) >>> 5, q = spots[roll(1) % spots.length];
    list.push(['chest', q.x + 1.1, q.y, q.z + 0.6, [GOODS[roll(2) % GOODS.length], GOODS[roll(3) % GOODS.length], roll(4) % 2 ? 'bandage' : 'apple']]);
    const last = list[list.length - 1], floor = marchDown(way.sdf)(last[1], last[2] + 1, last[3]); if (floor < 0 || Math.abs(last[2] + 1 - floor - q.y) > 0.5 || way.sdf(last[1], last[2] + 0.7, last[3]) < 0.4) { last[1] = q.x; last[3] = q.z; } else last[2] = last[2] + 1 - floor;          /* (beside the spot only if the floor there is as good) */
  }
  return list;
}
/* ---------- your account ---------- */
const account = DeepAccounts.make((u, o) => fetch(u, o), { getItem: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, setItem: (k, v) => localStorage.setItem(k, v), removeItem: k => localStorage.removeItem(k) });
let pushed = 0, pushedWhen = 0;
const localWhen = () => { const s = saved(); let cleared = 0; try { cleared = +localStorage.getItem('deep_cleared') || 0; } catch (e) { /* none */ } return Math.max(s ? s.when : 0, cleared); };
/* a finished climb is finished on the account too, or it comes back next time */
function finished() { DeepSave.clear(); try { localStorage.setItem('deep_cleared', Date.now()); } catch (e) { /* none */ } sendClimb(true); }
function sendClimb(now, keepalive) {
  if (!account.session || (!now && Date.now() - pushed < 60000)) return;
  const when = localWhen(); if (!when || when === pushedWhen) return;
  pushed = Date.now(); pushedWhen = when; account.push(saved(), when, keepalive).catch(() => { pushedWhen = 0; });
}
/* take the account's climb if it is the later one, otherwise give it ours */
async function fetchClimb() {
  const cloud = await account.pull();
  if (DeepAccounts.newer(cloud, localWhen())) { const s = cloud.save && DeepSave.parse(JSON.stringify(cloud.save), DeepDescent.GEN, DeepItems.TYPES); if (s) DeepSave.store(s); else if (!cloud.save) { { DeepSave.clear(); try { localStorage.setItem('deep_cleared', Date.now()); } catch (e) { /* none */ } sendClimb(true); } try { localStorage.setItem('deep_cleared', cloud.when); } catch (e) { /* none */ } } pushedWhen = cloud.when; }
  else sendClimb(true);
}
function who() { const el = document.getElementById('macct'); if (el) { el.textContent = account.name || 'SIGN IN'; el.setAttribute('translate', account.name ? 'no' : 'yes'); } if (menu && menu.on) menu.offer(); }
function openAccount() {
  DeepAccounts.panel(account, { closed: who, changed: () => { pushedWhen = 0; who(); }, signedIn: async () => { try { await fetchClimb(); } catch (e) { /* the climb on this device stays */ } who(); } });
}
/* ---------- keeping your place ---------- */
let saveIn = 4, inRoom = -1;
/* with a guide to follow, or finding your own way */
let wantGuide = false;          /* (the guide is gone) */
function announce() {
  if (!Deep.way || (menu && menu.on)) return;
  const r = Deep.way.roomAt(G.p.x, G.p.y, G.p.z); if (!r || r.i === inRoom) return;
  const first = inRoom < 0; inRoom = r.i; if (!first) { say(r.look.name.toUpperCase()); sayT = 2.6; tone(330, 495, 0.5, 0.1, 'triangle'); }
}
const saved = () => DeepSave.load(DeepDescent.GEN, DeepItems.TYPES);
function keep() {
  if (borrowed || !cave || !Deep.way || (menu && menu.on) || (sync && !sync.host)) return;          /* a friend's climb is theirs to keep */
  const s = DeepSave.snapshot(G, items, guide, Deep.way, climbTime, DeepDescent.GEN);
  if (s && DeepSave.replaces(saved(), s)) { DeepSave.store(s); sendClimb(false); }
}
function setCave(seed, from) {
  borrowed = false;
  for (const an of G.ropes || []) if (an.mesh) free(an.mesh);
  const way = seed ? Deep.world(DeepDescent.build(seed, Deep.noise)) : Deep.world(null);
  guide = way && wantGuide ? DeepGuide.create(way) : null;
  if (guide) { DeepGuide.plan(guide, 250); const q = guide.path[guide.path.length > 3 ? 3 : 0]; if (guide.path.length > 1) { guide.x = q.x; guide.y = q.y; guide.z = q.z; guide.n = guide.path.length > 3 ? 3 : 0; } }
  cave = seed || null; climbTime = 0; inRoom = -1;
  G.tank = G.fins = false; Object.assign(G, Deep.create()); if (!way) G.ropes.length && (G.way = null);
  const fresh = DeepItems.create(way ? supplies(way) : undefined); Object.assign(items, fresh); buddyItem = items.list.find(i => i.type === 'buddy') || null;
  if (way && from) {          /* back where you left off */
    Object.assign(G.p, from.at); G.wake = { x: from.at.x, y: from.at.y, z: from.at.z }; G.camp = from.camp;          /* (nothing drops on you as you pick up where you left off) */
    G.lamps = from.lamps; G.lives = from.lives || 3; from.hand = from.hand === 'bandage' ? from.hand : null; from.pack = from.pack.map(t => (t === 'bandage' ? t : null));          /* (only bandages carry over) */ climbTime = from.time;
    let more = 0; const thing = (type, where) => { const it = DeepItems.make(type, from.at.x, from.at.y + 0.5, from.at.z); it.where = where; it.id = 'r' + more++; items.list.push(it); return it; };
    for (const type of [from.hand, ...from.pack]) { const i = type ? items.list.findIndex(q => q.type === type && q.where === 'world' && type !== 'buddy') : -1; if (i >= 0) items.list[i].where = 'used'; }
    if (from.hand) items.hand = thing(from.hand, 'hand');
    from.pack.forEach((type, i) => { if (type) items.pack[i] = thing(type, 'pack'); });
    if (guide) {          /* saved without him: he waits at the nearest point of the way to you, not back at the top */
      let at_ = from.guide;
      if (!at_) { let best = 1e9; way.marks.forEach((m, i) => { const d = Math.hypot(m.x - from.at.x, m.y - from.at.y, m.z - from.at.z); if (d < best) { best = d; at_ = { mark: i, x: m.x, y: m.y, z: m.z }; } }); }
      if (at_) { DeepGuide.resume(guide, at_); DeepGuide.plan(guide, 250); } }
  }
  if (way) { garden.enter(way); view3.enter(way); garden.around(G.p, 120); view3.around(G.p, 700); cam.yaw = from && from.guide && guide ? Math.atan2(from.at.x - from.guide.x, from.at.z - from.guide.z) : Math.atan2(-way.start.ahead[0], -way.start.ahead[1]); } else { garden.leave(); view3.leave(); cam.yaw = 2.6; }
  cam.pitch = -0.1; const done = document.getElementById('done'); done.hidden = true;
}
function reset() { if (Deep.way) return;          /* (the R key is only for the sandbox) */
  if (sync || cave) { const n = Deep.create(G.camp); Object.assign(G, { p: n.p, v: n.v, state: 'air', stamina: 1, breath: 1 }); return; }          /* in a room you only send yourself back to camp */
  Object.assign(G, Deep.create()); const fresh = DeepItems.create(); Object.assign(items, fresh); buddyItem = items.list.find(i => i.type === 'buddy'); }
/* noises and puffs for whatever just happened to the things */
function happenings(dt) {
  cheer -= dt; action.t += dt;
  for (const e of items.events) { if (e.e === 'pick') act('pick'); if (e.e === 'stow') act('stow'); if (e.e === 'throw') act('throw'); if (e.e === 'drop') act('drop'); if (e.e === 'light') act('strike'); if (e.e === 'hammer') act('hammer'); if (e.e === 'hook') act('toss'); if (e.e === 'open') act('open'); }
  if ((mote -= dt) <= 0) {
    const room_ = Deep.way && Deep.way.roomAt(G.p.x, G.p.y, G.p.z), look = room_ && room_.look;
    const air = !look ? 'firefly' : look.ice ? 'snow' : room_.theme === 'lava' ? 'ember' : look.thing === 'flowers' ? 'petal' : room_.theme === 'flooded' ? 'drip' : look.thing === 'bones' ? 'ash' : look.green >= 0.9 ? 'leafbit' : 'firefly';
    mote = (air === 'firefly' ? 0.16 : 0.028) * (sharp < 0.9 ? 3 : 1);          /* (less in the air on a slow machine) */ const a = Math.random() * 6.283, d = 1.8 + Math.random() * 7, up = air === 'ember' ? 0.1 + Math.random() : air === 'firefly' ? 0.3 + Math.random() * 4 : 2.2 + Math.random() * 3.5;
    const vy = air === 'snow' ? -0.55 - Math.random() * 0.3 : air === 'ember' ? 0.7 + Math.random() * 0.9 : air === 'petal' || air === 'leafbit' || air === 'ash' ? -0.45 - Math.random() * 0.35 : air === 'drip' ? -4.5 : 0.08 + Math.random() * 0.22;
    spawn(air, G.p.x + Math.cos(a) * d, G.p.y + up, G.p.z + Math.sin(a) * d, (Math.random() - 0.5) * 0.35, vy, (Math.random() - 0.5) * 0.35, air === 'firefly' ? 0.014 + Math.random() * 0.016 : air === 'drip' ? 0.02 : air === 'snow' || air === 'ember' ? 0.014 + Math.random() * 0.016 : 0.03 + Math.random() * 0.028, air === 'drip' ? 1 : 4.5);
  }
  if (Deep.way && (spark -= dt) <= 0) { spark = 0.07 + Math.random() * 0.12; for (const f of Deep.way.fires) { const far = Math.hypot(f.x - G.p.x, f.y - G.p.y, f.z - G.p.z); if (far > 16) continue; spawn('ember', f.x + (Math.random() - 0.5) * 0.4, f.y + 0.7, f.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 1.3, (Math.random() - 0.5) * 0.5, 0.012 + Math.random() * 0.012, 1.3); if (Math.random() < 0.55) hiss(0.02 + Math.random() * 0.03, 1200 + Math.random() * 2400, 0.16 * (1 - far / 16)); break; } }
  if (items.eating > 0 && (crumbs -= dt) <= 0) { crumbs = 0.18; const x = G.p.x - Math.sin(cam.yaw) * 0.42, z = G.p.z - Math.cos(cam.yaw) * 0.42, apple = items.hand && items.hand.type === 'apple'; for (let i = 0; i < 4; i++) spawn(apple ? 'crumb' : 'spore', x, G.p.y + 1.24, z, (Math.random() - 0.5) * 1.2, Math.random() * 0.8, (Math.random() - 0.5) * 1.2, 0.012 + Math.random() * 0.012, 0.45); }
  for (const e of items.events) {
    if (e.e === 'pick') { tone(380, 620, 0.08, 0.14, 'triangle'); hiss(0.05, 1200, 0.15); if (e.type === 'gold') { cheer = 1.6; say('TREASURE!'); tone(520, 1040, 0.3, 0.2, 'triangle'); tone(780, 1560, 0.3, 0.15, 'triangle', 0.14); } }
    if (e.e === 'stow') hiss(0.09, 700, 0.22);
    if (e.e === 'drop') tone(220, 140, 0.08, 0.1, 'triangle');
    if (e.e === 'throw') { hiss(0.22, 900 + e.k * 900, 0.2 + e.k * 0.2); tone(200 + e.k * 200, 420, 0.12, 0.08, 'sine'); }
    if (e.e === 'plop') { splashAt(e.x, e.z, e.big); hiss(0.3, 1200, 0.2 * e.big + 0.1); }
    if (e.e === 'thud' && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 18) { tone(120, 60, 0.09, 0.22 * e.hard); hiss(0.07, 500, 0.25 * e.hard); for (let i = 0; i < 4 * e.hard; i++) spawn('dust', e.x, e.y - 0.1, e.z, Math.cos(i * 2) * 1.2, 0.4, Math.sin(i * 2) * 1.2, 0.07, 0.35); }
    if (e.e === 'bonk') { say('BONK!'); tone(300, 90, 0.18, 0.35, 'square'); for (let i = 0; i < 10; i++) spawn('dust', e.x, e.y, e.z, Math.cos(i) * 2.4, Math.sin(i * 1.7) * 2, Math.sin(i) * 2.4, 0.09, 0.3); }
    if (e.e === 'munch') for (const d of [0, 0.4, 0.8]) tone(190, 120, 0.09, 0.2, 'square', d);
    if (e.e === 'ate') tone(440, 880, 0.2, 0.18, 'triangle');
    if (e.e === 'light') { hiss(1.2, 3200, 0.35, 'highpass'); }
    if (e.e === 'hammer') { for (const d of [0, 0.14, 0.28]) tone(900, 500, 0.05, 0.2, 'square', d); for (let i = 0; i < 7; i++) spawn('dust', e.x, e.y, e.z, Math.cos(i) * 1.5, Math.sin(i * 2) * 1.5, Math.sin(i) * 1.5, 0.06, 0.4); }
    if (e.e === 'no') gear.say(e.why);
    if (e.e === 'wear') { say(e.type === 'tank' ? 'AIR TANK ON' : 'FINS ON'); sayT = 2; tone(420, 840, 0.25, 0.2, 'triangle'); gear.say(e.type === 'tank' ? 'You can stay under three times as long' : 'You swim much faster'); }
    if (e.e === 'wrap') { act('stow'); hiss(0.5, 2400, 0.18, 'highpass'); gear.say('Winding the bandage on…'); }
    if (e.e === 'mend') { act('open'); hiss(0.6, 2400, 0.22, 'highpass'); say('BANDAGED THEM'); sayT = 1.8; }
    if (e.e === 'open') { say('!'); cheer = 0.9; tone(180, 90, 0.25, 0.25, 'square'); for (let i = 0; i < 3; i++) tone(520 + i * 260, 900 + i * 260, 0.18, 0.14, 'triangle', 0.15 + i * 0.09); for (let i = 0; i < 18; i++) spawn('spark', e.x, e.y + 0.4, e.z, Math.cos(i) * 1.8, 2 + (i % 4), Math.sin(i) * 1.8, 0.022, 0.8); }
    if (e.e === 'hook') { hiss(0.35, 1500, 0.3); tone(700, 300, 0.1, 0.2, 'square', 0.25); for (let i = 0; i < 9; i++) spawn('dust', e.x, e.y, e.z, Math.cos(i) * 1.3, Math.sin(i * 2), Math.sin(i) * 1.3, 0.09, 0.5); }
  }
  /* a burning flare spits sparks */
  for (const it of items.list) if (it.lit && it.where !== 'pack' && Math.random() < dt * 30) { const x = it.where === 'hand' ? G.p.x - Math.sin(G.face) * 0.6 : it.x, z = it.where === 'hand' ? G.p.z - Math.cos(G.face) * 0.6 : it.z; if (it.where !== 'hand') spawn(it.y < WATER ? 'bubble' : 'spark', x, it.y + 0.1, z, (Math.random() - 0.5) * 1.4, 0.7 + Math.random() * 1.6, (Math.random() - 0.5) * 1.4, it.y < WATER ? 0.014 : 0.012, 0.6); }
  for (const t0 = performance.now(); !Deep.way && queue.length && performance.now() - t0 < 14;) carve();
}

function frame(dt) {
  clock += dt;
  if ((saveIn -= dt) <= 0) { saveIn = 4; keep(); }
  announce();
  WATER = Deep.way ? Deep.way.water(G.p.x, G.p.y, G.p.z) : 0;
  if (Deep.way) { view3.around(G.p, 8, cam.yaw); garden.around(G.p, 5); if (!G.won && !(menu && menu.on)) climbTime += dt; }
  padPoll(dt);
  const front = !!(menu && menu.on), inp = front ? menu.input(dt) : input(); shot = front ? menu.camera() : null; if (shot && shot.cheer) cheer = 0.1; missionStep(Math.min(dt, 0.05), inp); wayStep(Math.min(dt, 0.05)); inp.load = DeepItems.load(items); alive(dt, inp); answer(); Deep.step(G, inp, dt); if (G.events.includes('won') && !(sync && !sync.host)) finished(); DeepItems.step(G, items, inp, dt); together(dt); happenings(dt); effects(dt); pose(dt); moves.update(dt, inp, clock); if (!(menu && menu.on)) leadOn(dt); ambient(dt); render(dt); hud();
  if ((!Deep.way && G.p.y < -12) || !isFinite(G.p.x + G.p.y + G.p.z)) Object.assign(G, Deep.create());
}
let last = 0, running = true;
function loop(t) { if (!running) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  /* only a device that is really struggling (under 30 frames a second) draws a slightly softer picture */
  const dragging = dt > 0.034 && wasDt > 0.034; wasDt = dt;
  if (dragging) { slow += dt; quick = 0; } else if (dt < 0.027) { quick += dt; slow = Math.max(0, slow - dt); }
  if (slow > 1.5) { sharp = Math.max(0.75, sharp - 0.08); slow = 0; } if (quick > 4) { sharp = Math.min(1, sharp + 0.08); quick = 0; } frame(dt); }
setTimeout(() => {
  try { build(); } catch (e) { document.getElementById('load').textContent = 'Something broke: ' + e.message; throw e; }
  document.getElementById('load').remove();
  $('dagain').addEventListener('click', () => {
    if (sync && sync.host) { const old = sync; setCave(DeepCaves.today()); sync = DeepSync.create(DeepRoom.me, true, G, items); sync.cave = cave; sync.seats = old.seats; sync.guide = guide; sync.noGuide = !guide; for (const id of old.players.keys()) DeepSync.welcome(sync, id); click(); return; }
    if (sync) { DeepRoom.leave(); alone(); roomUI(''); } setCave(DeepCaves.today()); click(); });
  $('dmenu').addEventListener('click', () => $('tomenu').click());
  $('dstay').addEventListener('click', () => { $('done').hidden = true; click(); });
  menu = DeepMenu({ G, play, saved, account: () => { click(); openAccount(); }, click, friends: () => { click(); toggleRoom(true); }, creak: () => { wake(); tone(120 + Math.random() * 40, 70, 0.12, 0.06, 'sawtooth'); } });
  menu.show();
  DeepI18n.start(); who(); 
  if (account.session) fetchClimb().then(who, () => {}); else if (!DeepI18n.chosen) openAccount();
  window.DEEP = { mission: () => mission, account, openAccount, keep, saved, get guide() { return guide; }, get body() { return meP.j; }, get spot() { return holdSpot; }, play, menu, view3, setCave, G, cam, frame, keys, items, queue, get sync() { return sync; }, toggleRoom, outside(v) { outside = +v; }, get moves() { return moves; }, stop() { running = false; }, get pose() { return now; } };
  requestAnimationFrame(loop);
}, 30);
})();
