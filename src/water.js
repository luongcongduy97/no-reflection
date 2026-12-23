// Sea surface, written for this game: five sine swells + tileable ripple slopes, a planar mirror of the scene,
// and one light path per lamp (how much of the surface is tilted just right to throw that lamp at the eye).
import * as THREE from 'three';
import { TAU, rng } from './util.js';
import { WATER_MAX } from './lamps.js';
const NW = 5, WL = [34, 21, 13, 8.1, 5.3], WA = [.2, .13, .085, .05, .032], WD = [.25, -.5, .8, -.15, 1.3];
const K = WL.map((l, i) => { const k = TAU / l, a = WD[i]; return { x: Math.sin(a) * k, z: Math.cos(a) * k, a: WA[i], w: Math.sqrt(9.81 * k) * .72, ph: i * 1.7 }; });
export const sea = { rough: .3, uw: K.map(() => new THREE.Vector4()),
  update(dt) { const s = .16 + this.rough * 1.55; K.forEach((w, i) => { w.ph = (w.ph + w.w * dt * (.75 + this.rough * .4)) % TAU; this.uw[i].set(w.x, w.z, w.a * s, w.ph); }); },
  h(x, z) { let y = 0; for (const w of this.uw) y += w.z * Math.sin(w.x * x + w.y * z - w.w); return y; },
  slope(x, z, o) { o.x = o.y = 0; for (const w of this.uw) { const c = w.z * Math.cos(w.x * x + w.y * z - w.w); o.x += c * w.x; o.y += c * w.y; } return o; } };
function rippleTex() {   // sum of whole-number sine waves: tiles perfectly, no image file
  const S = 256, r = rng(4242), H = new Float32Array(S * S), W = [];
  for (let i = 0; i < 46; i++) { const f = 2 + Math.floor(r() * r() * 26), a = r() * TAU, kx = Math.round(Math.cos(a) * f), kz = Math.round(Math.sin(a) * f), m = Math.hypot(kx, kz) || 1; W.push([kx, kz, r() * TAU, 1 / Math.pow(m, 1.25)]); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let h = 0; for (const w of W) h += w[3] * Math.sin((w[0] * x + w[1] * y) / S * TAU + w[2]); H[y * S + x] = h; }
  const d = new Uint8Array(S * S * 4); let mx = 1e-6; const sx = [], sz = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]; sx.push(a); sz.push(b); mx = Math.max(mx, Math.abs(a), Math.abs(b)); }
  for (let i = 0; i < S * S; i++) { d[i * 4] = 128 + sx[i] / mx * 127; d[i * 4 + 1] = 128 + sz[i] / mx * 127; d[i * 4 + 2] = 128 + H[i] * 30; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const vs = `uniform vec4 uW[${NW}];uniform vec3 uCam;varying vec3 vP;
void main(){vec3 p=position;p.xz+=uCam.xz;float d=length(position.xz),f=exp(-d*.009),y=0.;for(int i=0;i<${NW};i++)y+=uW[i].z*sin(dot(uW[i].xy,p.xz)-uW[i].w);p.y=y*f;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const fs = `precision highp float;
uniform vec4 uW[${NW}];uniform vec4 uL[${WATER_MAX}];uniform vec3 uCam,uDeep,uFog,uC;uniform float uD,uT,uRough,uMir,uGain;uniform sampler2D tM,tD;uniform mat4 uMM;varying vec3 vP;
void main(){
 vec3 V=uCam-vP;float d=length(V);V/=d;float far=exp(-d*.010);
 vec2 s=vec2(0.);for(int i=0;i<${NW};i++)s+=uW[i].xy*uW[i].z*cos(dot(uW[i].xy,vP.xz)-uW[i].w);
 s*=mix(.35,1.,far);
 vec2 a=(texture2D(tD,vP.xz*.052+vec2(uT*.011,uT*.017)).xy-.502)*2.,b=(texture2D(tD,vP.zx*.17+vec2(-uT*.031,uT*.023)).xy-.502)*2.;
 float amp=.035+.30*uRough;vec2 rp=(a*.9+b.yx*.75)*amp;
 s+=rp;
 vec3 N=normalize(vec3(-s.x,1.,-s.y));
 float nv=max(dot(N,V),0.),F=.025+.9*pow(1.-nv,4.2);
 vec4 mp=uMM*vec4(vP.x,0.,vP.z,1.);vec2 uv=mp.xy/mp.w;
 vec2 o=vec2(s.x,abs(s.y)*.6+s.y*.4)*vec2(.05,.10)*mix(1.,.5,far);
 vec3 R=texture2D(tM,uv+o).rgb*.5+texture2D(tM,uv+o*2.1).rgb*.3+texture2D(tM,uv+o*.3).rgb*.2;
 vec3 c=mix(uDeep,mix(uFog*.72,R,uMir),F);
 float fg=1.-exp(-d*d*uD*uD);c=mix(c,uFog,fg);
 float sg=.018+.10*uRough+.00022*d,k=1./(2.*sg*sg),gn=uGain*min(1.,.05/sg);
 vec3 lp=vec3(0.);
 for(int i=0;i<${WATER_MAX};i++){vec4 l=uL[i];if(l.w<=0.)continue;vec3 L=l.xyz-vP;L/=length(L);vec3 H=L+V;vec2 q=H.xz/H.y+s;   // slope still missing for a perfect mirror hit
  float g=exp(-dot(q,q)*k)+.10*exp(-dot(q,q)*k*.12);lp+=uC*(g*l.w);}
 c+=lp*gn*(.25+.75*F);
 gl_FragColor=vec4(c,1.);}`;
export function makeWater(scene, C) {
  const A = 128, R = [0]; for (let i = 0; i < 92; i++) R.push(1.2 * (i + 1) * Math.pow(1.045, i));
  const pos = [0, 0, 0], idx = [];
  for (let j = 1; j < R.length; j++) for (let i = 0; i < A; i++) { const t = i / A * TAU; pos.push(Math.cos(t) * R[j], 0, Math.sin(t) * R[j]); }
  for (let i = 0; i < A; i++) idx.push(0, 1 + (i + 1) % A, 1 + i);
  for (let j = 1; j < R.length - 1; j++) for (let i = 0; i < A; i++) { const a = 1 + (j - 1) * A + i, b = 1 + (j - 1) * A + (i + 1) % A, c = a + A, d = b + A; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
  const uL = Array.from({ length: WATER_MAX }, () => new THREE.Vector4());
  const U = { uW: { value: sea.uw }, uL: { value: uL }, uCam: { value: new THREE.Vector3() }, uDeep: { value: C.deep }, uFog: { value: C.fog }, uC: { value: C.amber }, uD: { value: .01 }, uT: { value: 0 }, uRough: { value: .3 }, uMir: { value: 1 }, uGain: { value: 1 }, tM: { value: rt.texture }, tD: { value: rippleTex() }, uMM: { value: new THREE.Matrix4() } };
  const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: U }), mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.layers.set(1); scene.add(mesh);
  const vc = new THREE.PerspectiveCamera(), tg = new THREE.Vector3(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), nrm = new THREE.Vector3(0, 1, 0), org = new THREE.Vector3(0, .03, 0), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  return { U, uL, rt,
    size(w, h) { rt.setSize(Math.max(64, w | 0), Math.max(64, h | 0)); },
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
