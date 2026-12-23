// Sky, rocks, beacons, buoys, boats and the harbor. All shapes are built here from code; there are no model files.
import * as THREE from 'three';
import { TAU, rng, cl } from './util.js';
import { Lamp } from './lamps.js';
export const C = { amber: new THREE.Color(0xff9c3a), fog: new THREE.Color(0x213842), zen: new THREE.Color(0x0b1820), deep: new THREE.Color(0x040c11), rock: 0x1b2529, wood: 0x3a2f27, iron: 0x23292c };
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const M = { rock: lam(0x2b373c, { flatShading: true }), wood: lam(0x4a3b30, { flatShading: true }), dark: lam(0x1d2427, { flatShading: true }), wall: lam(0x3a4448, { flatShading: true }), stone: lam(0x39444a, { flatShading: true }), roof: lam(0x1c2326, { flatShading: true }), white: lam(0x8b9896, { flatShading: true }) };
export const foam = { value: 1 };
for (const k of ['rock', 'stone']) { M[k].onBeforeCompile = q => { q.uniforms.uFoam = foam; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
  q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uFoam;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat wy=vWp.y+.12*sin(vWp.x*1.7)+.1*sin(vWp.z*2.3);diffuseColor.rgb*=mix(.42,1.,smoothstep(.15,1.3,wy));diffuseColor.rgb+=vec3(.085,.11,.115)*uFoam*exp(-pow((wy-.13)/.09,2.));'); }; }
export function makeSky(scene) {
  const U = { uF: { value: C.fog }, uZ: { value: C.zen }, uH: { value: .5 }, uG: { value: 1 }, uT: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 vD;uniform vec3 uF,uZ;uniform float uH,uG,uT;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uF,uZ,1.-exp(-y/uH));
vec2 p=d.xz/(y+.22);float n=vn(p*1.3+uT*.012)*.55+vn(p*3.1-uT*.018)*.3+vn(p*7.+uT*.02)*.15;   // thin cloud, lit from behind by a moon you never see
float g=max(dot(d,normalize(vec3(-.55,.34,-.76))),0.);c+=vec3(.021,.034,.041)*(pow(g,5.)*.9+pow(g,26.)*1.1)*(.45+n*1.1)*uG;c*=1.+(n-.5)*.34*smoothstep(0.,.18,y);
gl_FragColor=vec4(c,1.);}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), m); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const N = 1100, r = rng(77), p = [], b = []; for (let i = 0; i < N; i++) { const y = Math.pow(r(), 1.25) * .97 + .02, a = r() * TAU, h = Math.sqrt(1 - y * y); p.push(h * Math.cos(a) * 480, y * 480, h * Math.sin(a) * 480); b.push(.25 + Math.pow(r(), 5) * 1.9, r() * TAU); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 2));
  const SU = { uK: { value: 0 }, uS: { value: 2 }, uT: { value: 0 } };
  const sm = new THREE.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aB;uniform float uK,uS,uT;varying float v;void main(){vec3 d=normalize(position);v=aB.x*uK*smoothstep(.03,.3,d.y)*(.85+.15*sin(uT*.7+aB.y));gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;gl_PointSize=uS*(.8+aB.x*.7);}`,
    fragmentShader: `varying float v;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.72,.86,.95)*v*max(0.,1.-r*r),1.);}` });
  const st = new THREE.Points(g, sm); st.frustumCulled = false; st.renderOrder = -9; scene.add(st);
  return { U, SU };
}
const RG = []; { for (let v = 0; v < 4; v++) { const r = rng(11 + v * 7), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(n => n.toFixed(3)).join(); const f = seen[k] ??= .72 + r() * .5; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); RG.push(g); } }
export class Section {
  constructor(scene, seed) { this.g = new THREE.Group(); this.r = rng(seed); this.col = []; this.x0 = 0; this.z0 = 0; this.g.visible = false; scene.add(this.g); }
  place(x, z) { this.x0 = x; this.z0 = z; this.g.position.set(x, 0, z); this.g.visible = true; }
  rock(x, d, s, h = 1) { const r = this.r, m = new THREE.Mesh(RG[r() * 4 | 0], M.rock); m.position.set(x, -s * .25, -d); m.scale.set(s * (.8 + r() * .5), s * h * (.7 + r() * .7), s * (.8 + r() * .5)); m.rotation.y = r() * TAU; this.g.add(m); this.col.push([x, d, s * .92]); }
  row(x1, d1, x2, d2, step = 7, s = 4, h = 1) { const L = Math.hypot(x2 - x1, d2 - d1), n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) { const k = i / n, r = this.r; this.rock(x1 + (x2 - x1) * k + (r() - .5) * 2.5, d1 + (d2 - d1) * k + (r() - .5) * 2.5, s * (.75 + r() * .6), h); } }
}
const box = (g, m, x, y, z, w, h, d, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); return b; };
const cyl = (g, m, x, y, z, r1, r2, h, n = 8) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); b.position.set(x, y, z); g.add(b); return b; };
const bar = (g, m, a, b, r = .05) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 6), m); c.position.copy(A).add(B).multiplyScalar(.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); g.add(c); return c; };
const bulb = (g, x, y, z, r = .16) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ fog: false })); b.position.set(x, y, z); b.layers.set(2); g.add(b); return b; };
const lantern = (g, x, y, z, s = 1) => { cyl(g, M.dark, x, y + .3 * s, z, .06 * s, .24 * s, .16 * s, 6); cyl(g, M.dark, x, y - .25 * s, z, .2 * s, .2 * s, .07 * s, 6); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; bar(g, M.dark, [x + Math.cos(a) * .18 * s, y - .25 * s, z + Math.sin(a) * .18 * s], [x + Math.cos(a) * .18 * s, y + .26 * s, z + Math.sin(a) * .18 * s], .016 * s); } return bulb(g, x, y, z, .13 * s); };
export function setLayer(o, l) { o.traverse(c => { if (!(c.layers.mask & 4)) c.layers.set(l); }); }
export function makeBeacon(scene) {
  const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3; bar(g, M.wood, [Math.cos(a) * 1.9, -2, Math.sin(a) * 1.9], [Math.cos(a) * .55, 4.1, Math.sin(a) * .55], .13); }
  cyl(g, M.wood, 0, 4.15, 0, .95, .95, .16, 6); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3, b = (i + 1) / 3 * TAU + .3; bar(g, M.wood, [Math.cos(a) * 1.35, .9, Math.sin(a) * 1.35], [Math.cos(b) * .9, 2.7, Math.sin(b) * .9], .06); }
  const b = lantern(g, 0, 4.75, 0, 1.7); g.visible = false; scene.add(g);
  const o = { g, lamp: new Lamp({ bulb: b, power: 1.15 }), place(x, z) { g.position.set(x, 0, z); g.visible = true; this.lamp.x = x; this.lamp.y = 4.75; this.lamp.z = z; }, real(v) { this.lamp.reflect = v ? 1 : 0; setLayer(g, v ? 0 : 1); } };
  return o;
}
export function makeBuoy(scene) {
  const g = new THREE.Group(); cyl(g, M.dark, 0, .15, 0, 1.0, .75, .9, 12); cyl(g, M.wall, 0, .64, 0, .98, .98, .09, 12);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; bar(g, M.dark, [Math.cos(a) * .75, .6, Math.sin(a) * .75], [Math.cos(a) * .22, 2.35, Math.sin(a) * .22], .05); }
  const bell = cyl(g, M.wall, 0, 1.5, 0, .12, .32, .42, 10); const b = lantern(g, 0, 2.72, 0, 1.1); g.visible = false; scene.add(g);
  return { g, bell, lamp: new Lamp({ bulb: b, power: .8 }), place(x, z) { g.position.set(x, 0, z); g.visible = true; }, bob(sea, t) { if (!g.visible) return; const p = g.position, s = sea.slope(p.x, p.z, this.s ??= {}); p.y = sea.h(p.x, p.z) * .85; g.rotation.set(s.y * .9 + Math.sin(t * 1.1) * .02, 0, -s.x * .9 + Math.sin(t * .8 + 1) * .02); this.lamp.x = p.x - s.x * 2; this.lamp.y = p.y + 2.72; this.lamp.z = p.z - s.y * 2; } };
}
function hull(L, B, H) {   // lofted hull: stations along the length, bow at -z
  const S = 14, Q = 9, p = [], ix = [];
  for (let i = 0; i <= S; i++) { const u = i / S, w = B / 2 * (1 - Math.pow(Math.max(0, (u - .42) / .58), 2.3)) * (u < .1 ? .9 + u : 1), sh = H * (.72 + .5 * u * u), kl = -.42 + .3 * Math.pow(u, 5), z = L / 2 - u * L - (u === 1 ? 0 : 0);
    for (let j = 0; j < Q; j++) { const v = j / (Q - 1) * 2 - 1, a = Math.abs(v), x = Math.sign(v) * w * Math.pow(a, .62), y = kl + (sh - kl) * Math.pow(a, 2.2); p.push(x, y, z - (y - kl) * .22 * u * u); } }
  for (let i = 0; i < S; i++) for (let j = 0; j < Q - 1; j++) { const a = i * Q + j, b = a + 1, c = a + Q, d = c + 1; ix.push(a, b, c, b, d, c); }
  const c0 = p.length / 3; p.push(0, .1, L / 2); for (let j = 0; j < Q - 1; j++) ix.push(c0, j + 1, j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g.toNonIndexed(); }
function lid(L, B, H) {   // an invisible cover over the open hull: it only writes depth, so the sea never shows inside the boat
  const S = 14, p = [], ix = []; for (let i = 0; i <= S; i++) { const u = i / S, w = B / 2 * (1 - Math.pow(Math.max(0, (u - .42) / .58), 2.3)) * (u < .1 ? .9 + u : 1), kl = -.42 + .3 * Math.pow(u, 5), y = H * (.72 + .5 * u * u) - .03, z = L / 2 - u * L - (y - kl) * .22 * u * u; p.push(-w, y, z, w, y, z); if (i < S) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; m.layers.set(1); m.userData.lid = true; return m; }
export function makeBoat(scene, mine) {
  const mt = { h: lam(0x9fb0ae, { flatShading: true, side: THREE.DoubleSide }), w: lam(0x6b5b4c, { flatShading: true }), c: lam(0xa9b5b0, { flatShading: true }), d: lam(0x20292c, { flatShading: true }), n: lam(0x3c5257, { flatShading: true }) }, g = new THREE.Group();
  const hg = hull(5.6, 2.1, .95); hg.computeVertexNormals(); mt.h.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLy=position.y;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLy;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.10,.14,.16),vec3(1.),smoothstep(.10,.125,vLy));'); }; g.add(new THREE.Mesh(hg, mt.h));
  box(g, mt.w, 0, .16, 1.1, 1.36, .06, 3.0); box(g, mt.w, 0, .5, 1.9, 1.7, .07, .4);
  for (const s of [-1, 1]) bar(g, mt.w, [s * 1.02, .72, 2.7], [s * 1.03, .82, -.4], .05), bar(g, mt.w, [s * 1.03, .82, -.4], [s * .5, 1.05, -2.4], .05);
  box(g, mt.c, 0, 1.01, -.75, 1.2, 1.43, 1.35); box(g, mt.d, 0, 1.83, -.72, 1.55, .1, 1.7).rotation.x = .05;
  box(g, mt.d, .4, 1.36, -.055, .3, .36, .04); box(g, mt.d, -.4, 1.36, -.055, .3, .36, .04); box(g, mt.d, .605, 1.3, -.8, .04, .42, .8); box(g, mt.d, -.605, 1.3, -.8, .04, .42, .8); box(g, mt.d, 0, 1.3, -1.43, .95, .42, .04);
  bar(g, mt.w, [0, 1.8, -.4], [0, 3.1, -.35], .045); box(g, mt.d, 0, .55, 2.95, .32, .7, .3); box(g, mt.d, 0, -.1, 3.0, .1, 1.0, .16);
  for (const [x, z] of [[-1.06, 1.5], [-1.08, .2], [1.07, 1.3]]) { const f = new THREE.Mesh(new THREE.TorusGeometry(.17, .075, 6, 10), mt.d); f.position.set(x, .34, z); f.rotation.y = Math.PI / 2; g.add(f); }
  box(g, mt.w, -.42, .38, 1.15, .56, .38, .44, .2); { const c = new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 5, 12), mt.c); c.position.set(.42, .24, 1.2); c.rotation.x = Math.PI / 2; g.add(c); const c2 = c.clone(); c2.position.y = .33; c2.scale.setScalar(.86); g.add(c2); }
  box(g, mt.n, 0, .98, -.05, .5, 1.2, .05); { const rg = new THREE.Mesh(new THREE.TorusGeometry(.2, .055, 6, 14), mt.w); rg.position.set(-.67, .98, -.45); rg.rotation.y = Math.PI / 2; g.add(rg); }
  const sx = 1.75; bar(g, mt.w, [.55, 1.75, -.2], [sx, 2.35, .35], .04); bar(g, mt.d, [sx, 2.33, .35], [sx, 1.95, .35], .012);
  const b = lantern(g, sx, 1.62, .35, 1); scene.add(g);
  const lamp = new Lamp({ bulb: b, power: .9, reflect: mine ? 0 : 1, ember: .5, size: .8 });
  const o = { g, mt, lamp, off: new THREE.Vector3(sx, 1.62, .35), v: new THREE.Vector3(), sync() { g.updateMatrixWorld(); this.v.copy(this.off).applyMatrix4(g.matrixWorld); lamp.x = this.v.x; lamp.y = this.v.y; lamp.z = this.v.z; } };
  if (mine) setLayer(g, 1); else g.visible = false; g.add(lid(5.6, 2.1, .95)); return o;
}
export function makeHarbor(sec) {   // sec: the last section. The harbor lies behind a breakwater with one gap
  const g = sec.g, r = rng(909), wins = [], lampsQ = [];
  const D = 452;   // distance of the breakwater
  for (const s of [-1, 1]) { for (let i = 0; i < 13; i++) { const x = s * (17 + i * 7.2), h = 2.6 + r() * .3; box(g, M.stone, x, h / 2 - 1.2, -D - (i * i) * .16, 7.4, h + 2.4, 5.2, s * .02 * i); sec.col.push([x - 2, D + i * i * .16, 4.2], [x + 2, D + i * i * .16, 4.2]); } for (let i = 0; i < 7; i++) sec.rock(s * (21 + i * 13 + r() * 5), D - 4.2, 2 + r() * 1.3, 1.25); }
  // lighthouse
  { const x = 41, z = -D - 8; const L = new THREE.Group(); L.position.set(x, 0, z); cyl(L, M.stone, 0, 1.4, 0, 7, 8.5, 5, 9); cyl(L, M.white, 0, 13, 0, 2.1, 3.3, 20, 14); cyl(L, M.dark, 0, 23.1, 0, 3, 2.6, .5, 14); cyl(L, M.dark, 0, 27.4, 0, .2, 1.9, 1.5, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; bar(L, M.dark, [Math.cos(a) * 1.6, 23.3, Math.sin(a) * 1.6], [Math.cos(a) * 1.6, 26.7, Math.sin(a) * 1.6], .06); bar(L, M.dark, [Math.cos(a) * 2.8, 23.3, Math.sin(a) * 2.8], [Math.cos(a) * 2.8, 24.4, Math.sin(a) * 2.8], .04); } box(L, M.dark, 0, 5.2, 3.1, 1.1, 2, .3); g.add(L); sec.light = [x, 25, -z]; }
  // quay and houses in three terraces
  box(g, M.stone, 0, .5, -D - 108, 210, 3.6, 24); box(g, M.stone, -88, .5, -D - 62, 24, 3.6, 90); box(g, M.stone, 88, .5, -D - 62, 24, 3.6, 90);
  const house = (x, y, z, w, h, d, ry) => { const H = new THREE.Group(); H.position.set(x, y, z); H.rotation.y = ry; box(H, M.wall, 0, h / 2, 0, w, h, d); const rf = new THREE.Mesh(new THREE.CylinderGeometry(.001, 1, 1, 4, 1), M.roof); { const a = new THREE.BufferGeometry(), q = h * .42 + 1.2, W = w / 2 + .4, E = d / 2 + .4; const v = [-W, 0, E, W, 0, E, 0, q, E, -W, 0, -E, 0, q, -E, W, 0, -E]; a.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); a.setIndex([0, 1, 2, 3, 4, 5, 1, 5, 4, 1, 4, 2, 0, 2, 4, 0, 4, 3]); const n = a.toNonIndexed(); n.computeVertexNormals(); rf.geometry = n; } rf.position.y = h; H.add(rf); if (r() < .7) box(H, M.wall, w * .22, h + h * .3 + .9, -d * .2, .7, 2, .7);
    const mt = new THREE.MeshBasicMaterial({ color: 0, fog: true }), rows = h > 6 ? 2 : 1; for (let k = 0; k < rows; k++) for (let i = 0; i < 2; i++) if (r() < .8 || (!k && !i)) box(H, mt, (i - .5) * w * .5, 1.9 + k * 2.9, d / 2 + .02, .95, 1.25, .06); wins.push({ m: mt, on: 0, to: 0, x, z: -z, rate: 1.4 + r(), k: .7 + r() * .5 }); g.add(H); };
  for (let i = 0; i < 13; i++) house(-84 + i * 14 + (r() - .5) * 3, 2.3, -D - 113 - r() * 3, 8 + r() * 3.5, 5 + r() * 4, 8, (r() - .5) * .12);
  for (let i = 0; i < 11; i++) house(-76 + i * 15 + (r() - .5) * 4, 7.5, -D - 131 - r() * 3, 8 + r() * 3, 5.5 + r() * 4, 8, (r() - .5) * .15);
  for (let i = 0; i < 8; i++) house(-58 + i * 16 + (r() - .5) * 4, 14, -D - 150 - r() * 3, 8 + r() * 3, 5.5 + r() * 3, 8, (r() - .5) * .15);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) house(s * 90, 2.3, -D - 30 - i * 17, 8, 5 + r() * 3.5, 8, -s * Math.PI / 2);
  box(g, M.rock, 0, 3, -D - 134, 190, 9, 26); box(g, M.rock, 0, 7, -D - 156, 170, 14, 26);
  { const hill = new THREE.Mesh(RG[1], M.rock); hill.position.set(20, 0, -D - 215); hill.scale.set(190, 46, 50); g.add(hill); const h2 = new THREE.Mesh(RG[2], M.rock); h2.position.set(-130, 0, -D - 200); h2.scale.set(120, 34, 50); g.add(h2); }
  const post = (x, d) => { bar(g, M.dark, [x, 2, -d], [x, 5.4, -d], .07); const b = lantern(g, x, 5.7, -d, 1.2); lampsQ.push({ lamp: new Lamp({ bulb: b, power: .8, ember: .75 }), x, d }); };
  post(-15.5, D); post(15.5, D); for (const x of [-62, -36, -12, 12, 36, 62]) post(x, D + 97.5); for (const s of [-1, 1]) for (const d of [30, 62]) post(s * 77, D + d);
  for (const [x, d, a] of [[-30, 88, 1.4], [-24, 91, 1.7], [26, 90, 1.5], [44, 89, 1.6], [-70, 48, .1], [70, 40, -.1]]) { const b = new THREE.Group(), hg = hull(6 + r() * 2, 2.3, 1); hg.computeVertexNormals(); b.add(new THREE.Mesh(hg, M.wood)); bar(b, M.dark, [0, .5, 0], [0, 5 + r() * 2, 0], .06); box(b, M.wall, 0, 1.1, -.6, 1.3, 1.2, 1.5); b.position.set(x, .05, -D - d); b.rotation.y = a; g.add(b); }
  const ppl = new THREE.Group(), arms = []; for (let i = 0; i < 15; i++) { const x = -34 + i * 5 + (r() - .5) * 2.6, h = 1.45 + r() * .4, q = new THREE.Group(); cyl(q, M.dark, 0, h * .42, 0, .17, .3, h * .84, 7); const hd = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), M.wall); hd.position.y = h; q.add(hd); const a = new THREE.Group(); a.position.set(r() < .5 ? .22 : -.22, h * .8, 0); bar(a, M.dark, [0, 0, 0], [0, .62, 0], .055); q.add(a); arms.push([a, r() * 6, r() < .65]); q.position.set(x, 2.3, -D - 97 - r() * 1.2); ppl.add(q); } ppl.visible = false; g.add(ppl); let T = 0;
  return { D, wins, lampsQ, ppl, update(dt) { T += dt; if (ppl.visible) for (const [a, p, w] of arms) a.rotation.z = w ? Math.sin(T * 3.1 + p) * .5 : 2.7; for (const w of wins) { w.on += (w.to - w.on) * (1 - Math.exp(-w.rate * dt)); const k = w.on * w.k; w.m.color.setRGB(.012 + 1.5 * k, .018 + .78 * k, .02 + .27 * k); } } };
}
export { cl };
