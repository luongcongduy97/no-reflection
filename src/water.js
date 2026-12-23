// Sea surface, written for this game: the swells of sea.js and the simulated patch around the boat, ripples and gusts, foam, a planar mirror of the
// scene, and one light path per lamp (how much of the surface is tilted just right to throw that lamp at the eye).
// Waves too small for a pixel are never thrown away: they widen the mirror image and the light paths instead (after LEAN mapping and Bruneton's ocean lighting).
import * as THREE from 'three';
import { TAU, rng } from './util.js';
import { WATER_MAX } from './lamps.js';
import { sea, NW, GL_SEA, GL_SLOPE, WIND } from './sea.js';
import { Waves, GN, GL } from './waves.js';
export { sea };
const F1 = v => v.toFixed(4);
function rippleTex() {   // sum of whole-number sine waves: tiles perfectly, no image file. rg: slope, b: height, a: mean square of the slope (mipmaps turn it into roughness)
  const S = 256, r = rng(4242), H = new Float32Array(S * S), W = [];
  for (let i = 0; i < 46; i++) { const f = 2 + Math.floor(r() * r() * 26), a = r() * TAU, kx = Math.round(Math.cos(a) * f), kz = Math.round(Math.sin(a) * f), m = Math.hypot(kx, kz) || 1; W.push([kx, kz, r() * TAU, 1 / Math.pow(m, 1.25)]); }
  for (const w of W) { const X = new Float32Array(S * 2); for (let x = 0; x < S; x++) { const t = w[0] * x / S * TAU; X[x * 2] = Math.sin(t) * w[3]; X[x * 2 + 1] = Math.cos(t) * w[3]; } for (let y = 0; y < S; y++) { const t = w[1] * y / S * TAU + w[2], c = Math.cos(t), s = Math.sin(t); for (let x = 0, o = y * S; x < S; x++, o++) H[o] += X[x * 2] * c + X[x * 2 + 1] * s; } }
  const d = new Uint8Array(S * S * 4), sx = new Float32Array(S * S), sz = new Float32Array(S * S); let mx = 1e-6;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]; sx[i] = a; sz[i] = b; mx = Math.max(mx, Math.abs(a), Math.abs(b)); }
  for (let i = 0; i < S * S; i++) { const a = sx[i] / mx, b = sz[i] / mx; d[i * 4] = 128 + a * 127; d[i * 4 + 1] = 128 + b * 127; d[i * 4 + 2] = Math.min(255, Math.max(0, 128 + H[i] * 30)); d[i * 4 + 3] = Math.min(255, (a * a + b * b) * 255); }
  return tile(d, S);
}
let dots = null; export function grit() { if (dots) return dots; const S = 128, d = new Uint8Array(S * S), r = rng(55); for (let i = 0; i < 9; i++) r(); for (let i = 0; i < S * S; i++) d[i] = r() * 256; const t = new THREE.DataTexture(d, S, S, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return dots = t; }   // random dots; blending between them gives soft noise in a single read
function foamTex() {   // r: lace, the torn net that old foam leaves. g: fine bubbles
  const S = 256, d = new Uint8Array(S * S * 4), cell = (n, seed) => { const r = rng(seed), P = Array.from({ length: n * n }, () => [r(), r()]); return (x, y) => { const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = P[((j + q + n) % n) * n + (i + p + n) % n], e = i + p + c[0] - u, f = j + q + c[1] - v, l = e * e + f * f; if (l < a) { b = a; a = l; } else if (l < b) b = l; } return [Math.sqrt(a), Math.sqrt(b)]; }; }, A = cell(7, 11), B = cell(17, 12), C = cell(38, 13), D = cell(4, 14);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, w = .02 * Math.sin(v * TAU * 3 + Math.sin(u * TAU * 2)), z = .02 * Math.cos(u * TAU * 2 + 1.3 * Math.sin(v * TAU)), a = A((u + w + 1) % 1, (v + z + 1) % 1), b = B((u + z + 1) % 1, (v + w + 1) % 1), c = C(u, v), e = D((u + w * 2 + 1) % 1, (v + z * 2 + 1) % 1), net = Math.max(0, 1 - (a[1] - a[0]) * 2.6) * .62 + Math.max(0, 1 - (b[1] - b[0]) * 2.4) * .40, i = (y * S + x) * 4; d[i] = Math.min(255, 255 * (net * (.55 + .7 * e[0]) + .10 * (1 - c[0]))); d[i + 1] = Math.min(255, 255 * (1 - c[0]) * (.5 + .6 * b[0])); d[i + 3] = 255; }
  return tile(d, S);
}
function tile(d, S) { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
// Height of the drawn surface, for everything else that lies on it (flecks, drops)
export const GL_PATCH = `uniform sampler2D tG;uniform vec3 uG;float patchW(vec2 p){vec2 e=abs(p-uG.xy);return uG.z*smoothstep(${F1(GL / 2 - 1)},${F1(GL / 2 - 7)},max(e.x,e.y));}`;
const vs = GL_SEA + GL_PATCH + `uniform vec3 uCam;uniform vec2 uDir;varying vec3 vP;varying vec2 vR;
void main(){vec2 q=vec2(position.x*uDir.x-position.z*uDir.y,position.x*uDir.y+position.z*uDir.x)+uCam.xz;float d=length(position.xz);vec3 w=swell(q,d);vec3 p=vec3(q.x+w.x,w.y,q.y+w.z);
 float k=patchW(p.xz);if(k>0.)p.y+=k*texture2D(tG,p.xz/${F1(GL)}+${F1(.5 / GN)}).r;
 vR=q;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const fs = `precision highp float;
uniform vec4 uL[${WATER_MAX}];uniform vec3 uCam,uDeep,uFog,uZen,uC,uMoon;uniform float uD,uT,uRough,uMir,uGain,uPx,uFm,uSh;uniform sampler2D tM,tD,tF,tS,tN;uniform mat4 uMM;uniform vec4 uS;varying vec3 vP;varying vec2 vR;
${GL_SEA.split('\n')[0]}
${GL_PATCH}${GL_SLOPE}
vec4 patchS(vec2 p){   // smooth lookup (cubic B-spline in four reads), so the cells of the simulation never show in the mirror image
 vec2 u=p*${F1(GN / GL)}+.5,i=floor(u-.5)+.5,f=u-i,g=f*f,h=g*f,a=(1.-3.*f+3.*g-h)/6.,b=(4.-6.*g+3.*h)/6.,c=(1.+3.*f+3.*g-3.*h)/6.,d=h/6.,s0=a+b,s1=c+d,q0=(i-1.+b/s0)/${F1(GN)},q1=(i+1.+d/s1)/${F1(GN)};
 return (textureLod(tG,q0,0.)*s0.x+textureLod(tG,vec2(q1.x,q0.y),0.)*s1.x)*s0.y+(textureLod(tG,vec2(q0.x,q1.y),0.)*s0.x+textureLod(tG,q1,0.)*s1.x)*s1.y;}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(tN,(i+f+.5)/128.).r;}
vec3 mir(vec3 P,vec3 R,float far,float lod){vec4 m=uMM*vec4(P.x+R.x*far,R.y*far,P.z+R.z*far,1.);return textureLod(tM,clamp(m.xy/max(m.w,.001),.002,.998),lod).rgb;}
void main(){
 vec3 V=uCam-vP;float d=length(V);V/=d;float foot=d*uPx/clamp(V.y,.06,1.);
 vec2 s;float J,var;slopes(vR,foot,s,J,var);
 // gusts darken and smooth the water in slow patches
 float gust=vn(vP.xz*vec2(.062,.034)-uT*vec2(${F1(WIND[0] * .10)},${F1(WIND[1] * .10)}))*.65+vn(vP.xz*vec2(.19,.11)+7.7-uT*vec2(${F1(WIND[0] * .22)},${F1(WIND[1] * .22)}))*.35;gust=.42+1.18*smoothstep(.22,.80,gust);
 vec4 A=texture2D(tD,vP.xz*.052+vec2(uT*.011,uT*.017)),B=texture2D(tD,vP.zx*.17+vec2(-uT*.031,uT*.023)),C=texture2D(tD,vP.xz*.47+vec2(uT*.05,-uT*.041));
 vec2 a=(A.xy-.502)*2.,b=(B.xy-.502)*2.,c3=(C.xy-.502)*2.;float amp=(.030+.27*uRough)*gust,near=exp(-d*.03);
 s+=(a*.9+b.yx*.75+c3*.34*near)*amp;var+=amp*amp*.5*(max(A.a-dot(a,a),0.)*.81+max(B.a-dot(b,b),0.)*.56+C.a*.115*(1.-near*near));
 float foam=0.,k=patchW(vP.xz);if(k>0.){vec4 g=patchS(vP.xz);s+=g.zw*k;foam=g.g*k;}
 // foam: crests that fold over, the wake, and the line where the sea works against rock
 float cr=smoothstep(.90,.66,J+(.5-A.b)*.24)*smoothstep(.32,.8,uRough)*(1.-smoothstep(60.,170.,d));foam+=cr*.9;
 vec2 su=(vP.xz-uS.xy)*vec2(uS.z,-uS.z)+.5;if(uSh>0.&&max(abs(su.x-.5),abs(su.y-.5))<.49){vec2 h=textureLod(tS,su,0.).rg;float e=h.g*(1.-smoothstep(.55,.8,h.r)),wv=.5+.5*sin(h.g*15.+uT*1.25+A.b*7.+B.b*3.);foam+=(smoothstep(.16,.62,h.g)*(.30+.55*wv)+e*.25*wv)*uSh*(1.-smoothstep(90.,150.,d));}
 float cov=0.;if(foam>.004){vec2 fu=vR*.21+s*.12;float fl=log2(max(sqrt(foot*d*uPx)*53.,1.));vec4 f1=textureLod(tF,fu+uT*.004,fl),f2=textureLod(tF,fu.yx*2.3-uT*.006,fl+1.2);   // explicit detail level: some drivers cannot work it out inside a branch
 float t=f1.r*.72+f2.g*.42;foam=min(foam,1.25);cov=smoothstep(1.02-foam*.92,1.30-foam*.62,t)*min(1.,foam*2.2);cov=mix(cov,min(1.,foam*.42),smoothstep(.12,.7,foot));s*=1.-.5*cov;var+=.03*cov;}
 vec3 N=normalize(vec3(-s.x,1.,-s.y));float sd=sqrt(var),nv=clamp(dot(N,V),.0,1.);
 float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sd))/(1.+22.7*sd*sqrt(sd));
 // mirror: follow the reflected ray into the scene, spread out by the waves that are too small to see. The spread is tall and narrow, as on real water
 // (the mirror gets a gentler version of the slopes: what lies on the water has to stay readable, the whole story hangs on it)
 vec3 R=reflect(-V,normalize(vec3(-s.x*.36,1.,-s.y*.36)));R.y=abs(R.y)+.004;float up=sd*.34,lod=clamp(log2(1.+sd*5.),0.,1.6);
 vec3 r=mir(vP,R,60.,lod)*.62+mir(vP,vec3(R.x,R.y+up,R.z),60.,lod)*.26+mir(vP,vec3(R.x,R.y+up*2.8,R.z),60.,lod+.7)*.12;
 // light that enters the back of a wave and leaves through its crest
 float cre=clamp(vP.y*1.5+.25,0.,1.),thin=pow(max(dot(V,normalize(vec3(-uMoon.x,.10,-uMoon.z))),0.),4.);vec3 deep=uDeep+vec3(.004,.017,.020)*cre*(.10+thin*(.4+1.4*length(s)))*(.4+uRough);
 vec3 c=mix(deep,mix(uFog*.72,r,uMir),F);
 // the hidden moon glitters where the ripples face it
 {vec3 H=uMoon+V;vec2 q=H.xz/H.y+s;float w=1./(2.*(var+.0022));c+=vec3(.060,.092,.110)*F*(exp(-dot(q,q)*w)*min(1.,.03*w)*.9);}
 float sg=.020+.055*uRough+.00016*d;sg=sqrt(sg*sg+var*.8);k=1./(2.*sg*sg);float gn=uGain*min(1.,.052/sg);
 vec3 lp=vec3(0.);float fl=0.;
 for(int i=0;i<${WATER_MAX};i++){vec4 l=uL[i];if(l.w<=0.)break;vec3 L=l.xyz-vP;float D=length(L);L/=D;vec3 H=L+V;vec2 q=H.xz/H.y+s;   // slope still missing for a perfect mirror hit
  float e=dot(q,q)*k,g=exp(-e)+.10*exp(-e*.12);lp+=uC*(g*l.w);fl+=l.w*max(L.y,.05)/(1.+D*D*.012);}
 c+=lp*gn*(.25+.75*F)*(1.-.85*cov);
 c=mix(c,(uFog*.95+uZen*1.1+vec3(.016,.024,.026))*uFm+uC*fl*.10,cov*.86);
 float fg=1.-exp(-d*d*uD*uD);c=mix(c,uFog,fg);
 gl_FragColor=vec4(c,1.);}`;
export function makeWater(scene, C) {
  // a fan that always opens toward the view: quarter-metre cells at the camera, wider with distance
  const A = 176, H = 1.50, R = []; for (let r = 0; r < 1500; r += Math.max(.26, r * .026)) R.push(r); R[0] = -2.5;
  const pos = [], idx = []; for (const r of R) for (let i = 0; i <= A; i++) { const t = (i / A * 2 - 1) * H; if (r < 0) pos.push((i / A * 2 - 1) * 6, 0, 3); else pos.push(Math.sin(t) * r, 0, -Math.cos(t) * r); }
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const uL = Array.from({ length: WATER_MAX }, () => new THREE.Vector4());
  // the simulated patch
  const waves = new Waves(), gd = new Uint16Array(GN * GN * 4), gt = new THREE.DataTexture(gd, GN, GN, THREE.RGBAFormat, THREE.HalfFloatType); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.minFilter = gt.magFilter = THREE.LinearFilter; gt.needsUpdate = true;
  // the shore: everything solid that breaks the surface, drawn from above, then blurred. r: a narrow blur, g: a wide one
  const SW = 224, SR = 512, so = { depthBuffer: false, type: THREE.UnsignedByteType }, s0 = new THREE.WebGLRenderTarget(SR, SR, { type: THREE.UnsignedByteType }), s1 = new THREE.WebGLRenderTarget(SR, SR, so), s2 = new THREE.WebGLRenderTarget(SR, SR, so), top = new THREE.OrthographicCamera(-SW / 2, SW / 2, SW / 2, -SW / 2, 0, 90); top.up.set(0, 0, -1); top.layers.enable(1);
  const flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), bs = new THREE.Scene(), bc = new THREE.Camera(), bu = { t: { value: null }, p: { value: new THREE.Vector2() } }, bm = new THREE.ShaderMaterial({ uniforms: bu, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec2 s=vec2(0.),w=vec2(0.);for(int i=-10;i<=10;i++){float x=float(i);vec2 k=vec2(exp(-x*x*.5),exp(-x*x*.022));s+=k*texture2D(t,u+p*x).rg;w+=k;}gl_FragColor=vec4(s/w,0.,1.);}` }), bq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bm); bq.frustumCulled = false; bs.add(bq);
  const uS = new THREE.Vector4(1e9, 0, 1 / SW, 0);
  const U = { uW: { value: sea.uw }, uL: { value: uL }, uCam: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector2(1, 0) }, uDeep: { value: C.deep }, uFog: { value: C.fog }, uZen: { value: C.zen }, uC: { value: C.amber }, uMoon: { value: new THREE.Vector3(-.551, .341, -.762) }, uD: { value: .01 }, uT: { value: 0 }, uRough: { value: .3 }, uMir: { value: 1 }, uGain: { value: 1 }, uPx: { value: .001 }, uFm: { value: 1 }, uSh: { value: 1 }, uS: { value: uS },
    tM: { value: rt.texture }, tD: { value: rippleTex() }, tF: { value: foamTex() }, tN: { value: grit() }, tS: { value: s0.texture }, tG: { value: gt }, uG: { value: new THREE.Vector3(0, 0, 0) }, uMM: { value: new THREE.Matrix4() } };
  const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: U }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.layers.set(1); scene.add(mesh);
  const vc = new THREE.PerspectiveCamera(), tg = new THREE.Vector3(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), nrm = new THREE.Vector3(0, 1, 0), org = new THREE.Vector3(0, .03, 0), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), half = THREE.DataUtils.toHalfFloat; let key = '';
  return { U, uL, rt, waves,
    size(w, h) { rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)); },
    view(cam, h) { cam.getWorldDirection(tg); const l = Math.hypot(tg.x, tg.z) || 1; U.uDir.value.set(-tg.z / l, tg.x / l); U.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h; },
    stale() { key = ''; },   // the graphics card has lost its memory
    upload() { U.uG.value.set(waves.cx, waves.cz, waves.live ? 1 : 0); if (waves.live) { waves.pack(gd, half); gt.needsUpdate = true; } },
    shore(renderer, x, z, tag, hide) {   // redrawn only when the camera has gone some way or the places have changed
      const X = Math.round(x / 28) * 28, Z = Math.round(z / 28) * 28, n = X + ',' + Z + tag; if (n === key) return; key = n; uS.x = X; uS.y = Z; const vis = hide.map(o => o.visible), old = renderer.getRenderTarget(); hide.forEach(o => { o.visible = false; }); mesh.visible = false;
      top.position.set(X, 90, Z); top.lookAt(X, 0, Z); top.updateMatrixWorld(); const fog = scene.fog, cl = renderer.getClearColor(new THREE.Color()); scene.fog = null; scene.overrideMaterial = flat; renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(s2); renderer.clear(); renderer.setRenderTarget(s0); renderer.clear(); renderer.render(scene, top); scene.overrideMaterial = null; scene.fog = fog; renderer.setClearColor(cl, 1); mesh.visible = true; hide.forEach((o, i) => { o.visible = vis[i]; });
      bu.t.value = s0.texture; bu.p.value.set(1 / SR, 0); renderer.setRenderTarget(s1); renderer.render(bs, bc); bu.t.value = s1.texture; bu.p.value.set(0, 1 / SR); renderer.setRenderTarget(s2); renderer.render(bs, bc); U.tS.value = s2.texture; renderer.setRenderTarget(old); },
    mirror(renderer, cam, y = .03) { org.y = y;   // the scene seen from under the surface; layer 0 only, so whatever sits on another layer has no reflection
      cam.getWorldDirection(tg).add(cam.position); vc.position.set(cam.position.x, -cam.position.y, cam.position.z); vc.up.set(0, 1, 0).applyQuaternion(cam.quaternion); vc.up.y *= -1;
      vc.lookAt(tg.x, -tg.y, tg.z); vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
      U.uMM.value.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      pl.setFromNormalAndCoplanarPoint(nrm, org).applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      const e = vc.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q));
      e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vc);
    }, mc: vc };
}
