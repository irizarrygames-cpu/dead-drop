'use strict';
/* the look: painted pixel textures, soft jungle light, teal mist. */

/* materials. the number picks the texture and how it is lit */
const ART = { plain: 0, fur: 1, skin: 2, cloth: 3, gold: 4, glow: 5, leaf: 6, blade: 7, ground: 8, rock: 9, bark: 10, plank: 11, ruin: 12, snow: 13, mud: 14, sand: 15, hair: 16 };
const TS2 = 64, LAYERS = 17;

/* ---------- pixel textures, painted in grey so the model's own colour shows through (128 = unchanged) ---------- */
function paintArt() {
  const R = rng(1234), r = (a, b) => a + R() * (b - a);
  /* smooth noise that repeats at the edges */
  const lattice = n => { const g = []; for (let i = 0; i < n * n; i++) g.push(R()); return (x, y) => { const fx = x / TS2 * n, fy = y / TS2 * n, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, at = (a, b) => g[((b % n + n) % n) * n + ((a % n + n) % n)], s = t => t * t * (3 - 2 * t); return lerp(lerp(at(ix, iy), at(ix + 1, iy), s(tx)), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), s(tx)), s(ty)); }; };
  const layers = [];
  const make = paint => { const d = new Uint8Array(TS2 * TS2 * 4); const px = (x, y, v, warm) => { const i = (((y % TS2) + TS2) % TS2 * TS2 + ((x % TS2) + TS2) % TS2) * 4; d[i] = clamp(v + (warm || 0), 0, 255); d[i + 1] = clamp(v, 0, 255); d[i + 2] = clamp(v - (warm || 0), 0, 255); d[i + 3] = 255; }; paint(px); layers.push(d); };
  const base = (px, fn) => { for (let y = 0; y < TS2; y++) for (let x = 0; x < TS2; x++) px(x, y, fn(x, y)); };
  const speck = (amp, mid) => px => { const a = lattice(8), b = lattice(32); base(px, (x, y) => (mid || 128) + (a(x, y) - 0.5) * amp + (b(x, y) - 0.5) * amp * 0.7); };
  const strands = (n, len, dark, light, mid) => px => { const a = lattice(8); base(px, (x, y) => (mid || 118) + (a(x, y) - 0.5) * 30); for (let i = 0; i < n; i++) { let x = r(0, TS2), y = r(0, TS2); const v = R() < 0.55 ? r(dark, dark + 25) : r(light - 30, light), dx = r(-0.35, 0.35), L = r(len * 0.5, len); for (let k = 0; k < L; k++) px(Math.round(x + dx * k), Math.round(y + k), v + k * 2); } };
  /* 0 plain */ make(speck(14));
  /* 1 fur */ make(strands(420, 8, 62, 205, 112));
  /* 2 skin: soft mottle with creases */ make(px => { speck(34)(px); for (let i = 0; i < 26; i++) { let x = r(0, TS2), y = r(0, TS2); for (let k = 0; k < r(4, 11); k++) { px(Math.round(x), Math.round(y), 88, 6); x += r(0.4, 1); y += r(-0.45, 0.45); } } });
  /* 3 cloth: a weave with folds */ make(px => { const f = lattice(5); base(px, (x, y) => 126 + ((x + y) % 2 ? 7 : -7) + (f(x, y) - 0.5) * 62); });
  /* 4 gold: bright bands */ make(px => { const a = lattice(8); base(px, (x, y) => 134 + Math.sin((x + y * 1.7) * 0.3) * 42 + (a(x, y) - 0.5) * 30); for (let i = 0; i < 40; i++) px(r(0, TS2) | 0, r(0, TS2) | 0, 245); });
  /* 5 glow */ make(speck(10, 140));
  /* 6 leaf */ make(speck(56));
  /* 7 blade */ make(speck(20));
  /* 8 ground: painterly grass seen from above */ make(px => { const a = lattice(4), b = lattice(16); base(px, (x, y) => 122 + (a(x, y) - 0.5) * 48 + (b(x, y) - 0.5) * 34); for (let i = 0; i < 260; i++) { const x = r(0, TS2) | 0, y = r(0, TS2) | 0, v = R() < 0.5 ? r(76, 100) : r(154, 186); for (let k = 0; k < 3; k++) px(x + (k === 2 ? 1 : 0), y - k, v + k * 8, -5); } });
  /* 9 rock: big cracked faces with strata */ make(px => { const a = lattice(4), b = lattice(16), s = lattice(8); const pts = []; for (let i = 0; i < 14; i++) pts.push([r(0, TS2), r(0, TS2), r(-30, 30)]); base(px, (x, y) => { let d1 = 1e9, d2 = 1e9, tone = 0; for (const [qx, qy, t] of pts) { let dx = Math.abs(x - qx), dy = Math.abs(y - qy) * 1.5; dx = Math.min(dx, TS2 - dx); dy = Math.min(dy, TS2 * 1.5 - dy); const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; tone = t; } else if (d < d2) d2 = d; } return (d2 - d1 < 1.6 ? 74 : 128 + tone * 0.8) + (a(x, y) - 0.5) * 30 + (b(x, y) - 0.5) * 34 + (s(x, y * 3) - 0.5) * 22; }); });
  /* 10 bark */ make(px => { const a = lattice(8); const ridge = []; for (let x = 0; x < TS2; x++) ridge[x] = r(-26, 26); base(px, (x, y) => { const w = Math.round(x + (a(x, y) - 0.5) * 9); return 122 + ridge[((w % TS2) + TS2) % TS2] + ((w % 9) === 0 ? -48 : 0) + (a(x * 2, y) - 0.5) * 24; }); });
  /* 11 plank */ make(px => { const a = lattice(8), tone = []; for (let i = 0; i < 4; i++) tone[i] = r(-18, 18); base(px, (x, y) => { const k = x >> 4; return (x % 16 === 0 || (y + k * 23) % 48 === 0) ? 68 : 130 + tone[k] + Math.sin((y * 0.22) + a(x * 3, y) * 9) * 13 + (a(x, y) - 0.5) * 18; }); for (let k = 0; k < 4; k++) for (const y of [(48 - k * 23 % 48 + 4) % 64, (48 - k * 23 % 48 + 42) % 64]) { px(k * 16 + 7, y, 58); px(k * 16 + 8, y, 190); } });
  /* 12 ruin: old mossy blocks */ make(px => { const a = lattice(8), b = lattice(32), tone = []; for (let i = 0; i < 40; i++) tone.push(r(-20, 20)); base(px, (x, y) => { const row = y >> 4, ox = (x + (row % 2) * 16) % 64, col = ox >> 5; return (y % 16 < 1 || ox % 32 < 1) ? 70 : (y % 16 === 1 ? 176 : 126 + tone[row * 2 + col] + (b(x, y) - 0.5) * 30 + (a(x, y) - 0.5) * 30); }); });
  /* 13 snow */ make(speck(20, 140));
  /* 14 mud: wet ridges */ make(px => { const a = lattice(8), b = lattice(32); base(px, (x, y) => 122 + Math.sin(x * 0.4 + a(x, y) * 6) * 22 + (b(x, y) - 0.5) * 34); for (let i = 0; i < 30; i++) px(r(0, TS2) | 0, r(0, TS2) | 0, 205); });
  /* 15 sand: pebbly trail */ make(px => { speck(30)(px); for (let i = 0; i < 70; i++) { const x = r(0, TS2) | 0, y = r(0, TS2) | 0, v = r(96, 176); px(x, y, v); px(x + 1, y, v); px(x, y + 1, v - 34); px(x + 1, y + 1, v - 34); } });
  /* 16 hair tufts */ make(strands(260, 6, 75, 215, 125));
  return layers;
}
{
  const layers = paintArt(), tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, TS2, TS2, LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  layers.forEach((d, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TS2, TS2, 1, gl.RGBA, gl.UNSIGNED_BYTE, d));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.activeTexture(gl.TEXTURE0);
}

const artProg = program(`
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec3 aCol; layout(location=3) in float aMat;
uniform mat4 uVP, uModel, uShadow; uniform float uTime, uObj;
out vec3 vW, vN, vC, vL, vLN; out float vM; out vec4 vS;
void main(){
  vec4 w = uModel*vec4(aPos,1.0); vec3 n = mat3(uModel)*aNrm;
  int m = int(aMat+0.5);
  if(m==7){ float tip = fract(aMat); w.x += sin(uTime*1.7+w.x*0.9+w.z*0.6)*0.09*tip; w.z += cos(uTime*1.3+w.x*0.4+w.z)*0.07*tip; }
  if(m==6 && uObj<0.5){ w.x += sin(uTime*1.2+w.y*1.3+w.z)*0.035; }
  vW=w.xyz; vN=n; vC=aCol; vM=floor(aMat+0.01); vL=aPos; vLN=aNrm; vS=uShadow*vec4(w.xyz+normalize(n)*0.07,1.0);
  gl_Position=uVP*w;
}`, `
in vec3 vW, vN, vC, vL, vLN; in float vM; in vec4 vS;
uniform vec3 uEye, uSun, uSunCol, uSky, uGround, uFogCol; uniform float uFog, uObj, uTime, uFloor;
uniform highp sampler2DShadow uMap; uniform highp sampler2DArray uArt;
uniform vec4 uLightP[8]; uniform vec3 uLightC[8];
out vec4 o;
float shadow(){
  vec3 p=vS.xyz/vS.w*0.5+0.5;
  if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0) return 1.0;
  float t=1.0/2048.0, s=0.0;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uMap,vec3(p.xy+vec2(x,y)*t*1.3,p.z-0.001));
  return mix(s/9.0,1.0,smoothstep(0.85,1.0,max(abs(p.x-0.5),abs(p.y-0.5))*2.0));
}
/* the texture wrapped round a shape from three sides */
vec3 tri(float layer, vec3 p, vec3 n, float sc){
  vec3 b=pow(abs(normalize(n)),vec3(4.0)); b/=b.x+b.y+b.z;
  return texture(uArt,vec3(vec2(p.z,-p.y)*sc,layer)).rgb*b.x + texture(uArt,vec3(p.xz*sc,layer)).rgb*b.y + texture(uArt,vec3(vec2(p.x,-p.y)*sc,layer)).rgb*b.z;
}
void main(){
  int m=int(vM+0.5);
  bool obj=uObj>0.5, soft=(m==6||m==7);
  vec3 N=normalize(vN), c=vC, V=normalize(uEye-vW);
  if(soft && dot(N,V)<0.0) N=-N;
  vec3 P = obj ? vL : vW, PN = obj ? vLN : vN;
  float sc = obj ? (m==1||m==16 ? 1.9 : m==3 ? 1.5 : 1.7) : (m==8 ? 0.55 : m==9 ? 0.46 : m==12 ? 0.42 : m==15 ? 0.4 : m==10 ? 0.55 : 0.45);
  if(!soft){ vec3 t=tri(float(m),P,PN,sc)*2.0; c*=t; }
  /* patches of colour so big surfaces never look flat */
  float patch1=texture(uArt,vec3(vW.xz*0.021+vW.y*0.013,0.0)).r, patch2=texture(uArt,vec3(vW.zx*0.063+vW.y*0.05,6.0)).r;
  if(m==8){ if(N.y<0.55){ c=vec3(0.3,0.19,0.12)*tri(9.0,P,PN,0.3)*2.0; } else { c=mix(c, c*vec3(1.35,1.14,0.6), smoothstep(0.5,0.68,patch2)); c=mix(c, c*vec3(0.62,0.8,0.9), smoothstep(0.5,0.62,patch1)); } }
  if(m==9 && !obj){ float moss=smoothstep(0.45,0.8,N.y+(patch2-0.5)*1.5); c=mix(c, vec3(0.13,0.3,0.1)*tri(6.0,P,PN,0.5)*2.0, moss); c*=mix(vec3(0.72,0.7,0.8),vec3(1.12,1.04,0.94),patch1*1.6-0.3); }
  if(m==12){ c=mix(c, vec3(0.18,0.34,0.13)*tri(6.0,P,PN,0.55)*2.0, smoothstep(0.52,0.6,patch2)*(0.55+0.45*step(0.5,N.y))); }
  float sh=shadow();
  float nl=dot(N,uSun);
  float wrap = soft ? abs(nl)*0.5+0.5 : clamp(nl*0.72+0.28,0.0,1.0);
  float diff = mix(wrap, smoothstep(0.08,0.62,wrap), 0.55) * mix(0.28,1.0,sh);
  vec3 light = mix(uGround,uSky,N.y*0.5+0.5) + uSunCol*diff;
  for(int i=0;i<8;i++){ vec3 d=uLightP[i].xyz-vW; float r=uLightP[i].w; if(r<=0.0) continue; float l=length(d), a=clamp(1.0-l/r,0.0,1.0); light+=uLightC[i]*a*a*(0.3+0.7*max(dot(N,d/max(l,0.001)),0.0))*1.6; }
  vec3 col=c*light;
  if(m==4){ vec3 H=normalize(V+uSun); col+=vec3(1.0,0.86,0.45)*pow(max(dot(N,H),0.0),22.0)*0.9 + c*pow(1.0-max(dot(N,V),0.0),2.0)*0.6; }
  if(m==5) col=c*(1.45+0.2*sin(uTime*4.0+vW.x*2.0));
  /* a cool rim so characters stand out from the jungle */
  if(obj && m!=5) col += vec3(0.3,0.62,0.7)*pow(1.0-max(dot(N,V),0.0),3.0)*(0.35+0.4*clamp(N.y+0.5,0.0,1.0));
  if(m==7) col += c*vec3(0.9,1.0,0.5)*pow(max(dot(-V,uSun),0.0),3.0)*0.6;
  /* mist: thicker far off and down low */
  float dist=length(vW-uEye);
  float fog=1.0-exp(-max(dist-7.0,0.0)*uFog);
  fog=max(fog, smoothstep(uFloor-3.0,uFloor-16.0,vW.y)*0.9);
  col=mix(col,uFogCol,clamp(fog,0.0,0.94)*(m==5?0.45:1.0));
  o=vec4(col, soft ? -1.0 : gl_FragCoord.w);
}`);

/* the sky: a deep teal dome with rows of misty jungle behind it */
const jungleSky = program(fullVS, `
in vec2 vUv; uniform mat4 uInv; uniform vec3 uEye, uSun, uSunCol, uFogCol; uniform float uTime; out vec4 o;
${NOISE}
void main(){
  vec4 f=uInv*vec4(vUv*2.0-1.0,1.0,1.0); vec3 d=normalize(f.xyz/f.w-uEye);
  vec3 top=vec3(0.015,0.16,0.3), c=mix(uFogCol, top, pow(clamp(d.y,0.0,1.0),0.6));
  float s=max(dot(d,uSun),0.0);
  c+=uSunCol*(pow(s,6.0)*0.12+pow(s,60.0)*0.3+smoothstep(0.9985,0.9992,s)*1.6);
  if(d.y>0.02){ vec2 p=d.xz/(d.y+0.2)*1.5+vec2(uTime*0.006,0.0); float cl=smoothstep(0.52,0.82,fbm(vec3(p,0.5))*0.7+fbm(vec3(p*3.2,2.0))*0.3); c=mix(c,vec3(0.42,0.72,0.76),cl*0.5*smoothstep(0.02,0.25,d.y)); }
  float az=atan(d.x,d.z);
  for(int i=2;i>=0;i--){
    float k=float(i);
    vec2 q=vec2(sin(az),cos(az));
    float ridge=0.03+k*0.05 + fbm(vec3(q*(3.0+k),k*7.0))*0.13 + abs(noise(vec3(q*(22.0+k*9.0),k))-0.5)*0.07 - 0.07;
    float m=smoothstep(0.004,-0.004,d.y-ridge);
    vec3 tree=mix(vec3(0.012,0.12,0.16), uFogCol, 0.28+k*0.27);
    tree*=0.88+0.24*noise(vec3(q*60.0, d.y*90.0+k));
    c=mix(c,tree,m);
  }
  c=mix(c,uFogCol*0.85,smoothstep(0.0,-0.25,d.y));
  o=vec4(c,0.0);
}`);

const gradeProg = program(fullVS, `
in vec2 vUv; uniform sampler2D uTex, uBloom, uBloom2; uniform float uSpeed, uTime, uLdr; out vec4 o;
void main(){
  vec2 q=vUv-0.5; float r=dot(q,q);
  vec2 size=vec2(textureSize(uTex,0)), px=1.0/size;
  vec3 c=texture(uTex,vUv).rgb;
  float th=max(1.0,size.y/620.0);
  float m=texture(uTex,vUv).a, a=texture(uTex,vUv+vec2(px.x*th,0)).a, b=texture(uTex,vUv-vec2(px.x*th,0)).a,
        d=texture(uTex,vUv+vec2(0,px.y*th)).a, e=texture(uTex,vUv-vec2(0,px.y*th)).a;
  float near=max(max(m,max(a,b)),max(d,e)), least=min(min(m,min(a,b)),min(d,e));
  float edge=smoothstep(0.045,0.13,(abs(a+b-2.0*m)+abs(d+e-2.0*m))/max(near,0.0001));
  edge*=smoothstep(0.02,0.07,near)*step(-0.001,least)*(1.0-uLdr);      /* close things get an ink line; leaves and grass never do */
  c+=(texture(uBloom,vUv).rgb*0.35+texture(uBloom2,vUv).rgb*0.5)*(uLdr>0.5?1.3:1.0);
  c=clamp((c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14),0.0,1.0);
  float l=dot(c,vec3(0.299,0.587,0.114)); c=clamp(mix(vec3(l),c,1.12),0.0,1.0);
  c=mix(c,c*vec3(0.9,1.02,1.1),1.0-smoothstep(0.1,0.55,l));
  c=mix(c,vec3(0.02,0.015,0.03),edge*0.82);
  float an=atan(q.y,q.x); float streak=step(0.82,fract(sin(floor(an*38.0)*91.7+floor(uTime*18.0)*17.3)*4375.5));
  c+=streak*smoothstep(0.16,0.45,r)*uSpeed*0.14;
  c*=1.0-r*0.55;
  o=vec4(c,1.0);
}`);
