// Sky, the sections of the route, beacons and bell buoys. All shapes are built here from code; there are no model files.
import * as THREE from 'three';
import { TAU, rng, cl } from './util.js';
import { grit } from './water.js';
import { Lamp } from './lamps.js';
import { G as SU0, M, L, foam, surface } from './surfaces.js';
import { Kit, v3, at, aim, sm, fb, box, beam, tube, rod, curve, lathe, torus, ball } from './kit.js';
import { P, tint, light, tyre, crate, lash, heap, toGeo } from './props.js';
import { rockMesh, NV } from './rocks.js';
import { Bob } from './phys.js';
export { foam }; export { makeBoat } from './boat.js'; export { makeHarbor } from './harbor.js';
export const C = { amber: new THREE.Color(0xff9c3a), fog: new THREE.Color(0x213842), zen: new THREE.Color(0x0b1820), deep: new THREE.Color(0x040c11) };
SU0.uSky.value = C.fog; SU0.uZen.value = C.zen;   // wet and polished surfaces mirror the same sky
export function makeSky(scene) {
  const U = { uF: { value: C.fog }, uZ: { value: C.zen }, uH: { value: .5 }, uG: { value: 1 }, uT: { value: 0 }, tN: { value: grit() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 vD;uniform vec3 uF,uZ;uniform float uH,uG,uT;
uniform sampler2D tN;float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(tN,(i+f+.5)/128.).r;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uF,uZ,1.-exp(-y/uH));
vec2 p=d.xz/(y+.20),w=vec2(.32,.95)*uT,q=vec2(vn(p*.9+w*.010),vn(p*.9+7.3-w*.008));   // thin cloud in two decks that drift past each other, folded by its own wind, lit from behind by a moon you never see
float lo=vn(p*1.25+q*1.3+w*.016)*.52+vn(p*2.9+q*2.1+w*.026)*.27+vn(p*6.3-q*1.7+w*.034)*.14+vn(p*13.7+w*.05)*.07,hi=vn(p*vec2(.7,1.7)+q*.8-w*.007+3.1)*.6+vn(p*vec2(1.9,5.1)+q-w*.011)*.4,n=lo*.72+hi*.28,g=max(dot(d,normalize(vec3(-.55,.34,-.76))),0.),g5=pow(g,5.);
float thin=1.-smoothstep(.34,.66,lo),rim=smoothstep(.30,.46,lo)*(1.-smoothstep(.46,.64,lo));   // edges of the cloud pass the most light
c+=vec3(.021,.034,.041)*((g5*.85+pow(g,26.)*.9)*(.40+n*1.0)+g5*rim*.55+pow(g,60.)*thin*1.6)*uG;c*=1.+(n-.5)*.55*smoothstep(0.,.20,y);
gl_FragColor=vec4(c,1.);}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), m); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const N = 1100, r = rng(77), p = [], b = []; for (let i = 0; i < N; i++) { const y = Math.pow(r(), 1.25) * .97 + .02, a = r() * TAU, h = Math.sqrt(1 - y * y); p.push(h * Math.cos(a) * 480, y * 480, h * Math.sin(a) * 480); b.push(.25 + Math.pow(r(), 5) * 1.9, r() * TAU); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 2));
  const SU = { uK: { value: 0 }, uS: { value: 2 }, uT: { value: 0 } };
  const sm = new THREE.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aB;uniform float uK,uS,uT;varying float v,tint;void main(){vec3 d=normalize(position);float lw=1.-smoothstep(.05,.6,d.y);v=aB.x*uK*smoothstep(.03,.3,d.y)*(.86+(.10+.16*lw)*sin(uT*(.7+1.3*fract(aB.y*3.7))+aB.y));tint=fract(aB.y*5.3);gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;gl_PointSize=uS*(.8+aB.x*.7);}`,
    fragmentShader: `varying float v,tint;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.62,.80,1.),vec3(.98,.86,.70),smoothstep(.55,1.,tint))*v*max(0.,1.-r*r),1.);}` });
  const st = new THREE.Points(g, sm); st.frustumCulled = false; st.renderOrder = -9; scene.add(st);
  return { U, SU, all: [sky, st] };
}
export class Section {
  constructor(scene, seed) { this.g = new THREE.Group(); this.r = rng(seed); this.col = []; this.x0 = 0; this.z0 = 0; this.g.visible = false; scene.add(this.g); }
  place(x, z) { this.x0 = x; this.z0 = z; this.g.position.set(x, 0, z); this.g.visible = true; }
  rock(x, d, s, h = 1) { const r = this.r, m = rockMesh(r() * NV | 0); m.position.set(x, -s * .25, -d); m.scale.set(s * (.8 + r() * .5), s * h * (.7 + r() * .7), s * (.8 + r() * .5)); m.rotation.y = r() * TAU; this.g.add(m); this.col.push([x, d, s * .92]); }
  row(x1, d1, x2, d2, step = 7, s = 4, h = 1) { const L = Math.hypot(x2 - x1, d2 - d1), n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) { const k = i / n, r = this.r; this.rock(x1 + (x2 - x1) * k + (r() - .5) * 2.5, d1 + (d2 - d1) * k + (r() - .5) * 2.5, s * (.75 + r() * .6), h); } }
}
export function setLayer(o, l) { o.traverse(c => { if (!(c.layers.mask & 4)) c.layers.set(l); }); }
const weed = (K, x, z, r, n, len, y = .12) => { for (let i = 0; i < n; i++) { const a = K.r() * TAU, l = len * (.6 + K.r() * .7), c = Math.cos(a), s = Math.sin(a), w = K.r() * 2; K.add(tube([v3(x + c * r, y, z + s * r), v3(x + c * (r + .03), y - l * .4, z + s * (r + .03)), v3(x + c * r + Math.sin(w) * .06, y - l, z + s * r)], t => .016 * (1 - t * .7), 4), { l: L.plain, c: 0x2a3014, r: .7, wet: 1 }); } };
// ---------- beacon: a braced timber tripod with a glazed lantern house ----------
let BG = null; const LY = 4.75;
function beaconGeo() {
  const K = new Kit(5), A = i => i / 3 * TAU + .3, leg = (i, y) => { const t = (y + 2) / 6.1, r = 1.9 + (.55 - 1.9) * t; return v3(Math.cos(A(i)) * r, y, Math.sin(A(i)) * r); }, pile = { ...P.tar, c: 0x6a5b4b, wet: 1, tide: 1, f: (t, x, y) => { const k = .75 + .45 * sm(.4, 2.6, y); t[0] *= k; t[1] *= k; t[2] *= k; } }, pin = (p, d) => K.add(lathe([[0, 0], [.034, 0], [.034, .02], [.020, .034], [0, .036]], 8), P.iron, aim(p, d).multiply(at(0, 0, 0, Math.PI / 2)));
  for (let i = 0; i < 3; i++) {
    K.add(tube([-2, -.6, .6, 1.8, 3, 4.16].map(y => leg(i, y)), t => .165 - .045 * t + .006 * Math.sin(t * 17 + i), 12), pile); for (const y of [.95, 2.62, 3.95]) { const p = leg(i, y), d = leg(i, y + .1).sub(p); K.add(lathe([[.150 - y * .008, -.045], [.168 - y * .008, -.045], [.168 - y * .008, .045], [.150 - y * .008, .045]], 14), P.iron, aim(p, d).multiply(at(0, 0, 0, Math.PI / 2))); }
    const j = (i + 1) % 3, brace = (y0, y1, off, w = .062) => { const a = leg(i, y0), b = leg(j, y1), m = a.clone().add(b).setY(0).normalize().multiplyScalar(off); a.add(m); b.add(m); K.add(beam([a, b], w, .028, { side: v3(0, 1, 0), c: .01 }), { ...P.grey, wet: 1 }); for (const q of [a, b]) pin(q.clone().addScaledVector(m.clone().normalize(), .028), m); };
    brace(.95, .95, .11); brace(2.62, 2.62, .10); brace(1.0, 2.55, .15); brace(2.55, 1.0, .075); brace(2.7, 3.9, .12, .05); brace(3.9, 2.7, .06, .05); const p = leg(i, 0); weed(K, p.x, p.z, .15, 12, .55, .22);
  }
  // platform: planks on a hexagonal frame, low rail
  const hex = (r, o = 0) => Array.from({ length: 6 }, (_, i) => v3(Math.cos(i / 6 * TAU + .3 + o) * r, 0, Math.sin(i / 6 * TAU + .3 + o) * r)), R6 = 1.02; K.in(at(0, 4.16, 0), k => {
    for (let i = 0; i < 12; i++) { const x = (i - 5.5) * .165, q = hex(R6); let lo = 1e9, hi = -1e9; for (let e = 0; e < 6; e++) { const a = q[e], b = q[(e + 1) % 6]; if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) { const z = a.z + (b.z - a.z) * (x - a.x) / (b.x - a.x); lo = Math.min(lo, z); hi = Math.max(hi, z); } } if (hi > lo) k.add(box(.152, .04, hi - lo, { c: .006 }), { ...P.grey, j: .35 }, at(x, .06 + (k.r() - .5) * .006, (lo + hi) / 2)); }
    hex(R6).forEach((a, i, q) => { const b = q[(i + 1) % 6]; k.add(beam([a, b], .024, .055, { side: a.clone().add(b).normalize() }), P.grey); k.add(rod([a.x * .95, .07, a.z * .95], [a.x * .95, .40, a.z * .95], .014, 7), P.iron); k.add(ball(.024, 8, 6), P.iron, at(a.x * .95, .41, a.z * .95)); for (const y of [.24, .40]) k.add(rod([a.x * .95, y, a.z * .95], [b.x * .95, y, b.z * .95], .009, 6), P.iron); });
    for (let i = 0; i < 3; i++) { const a = A(i); k.add(beam([v3(Math.cos(a) * .50, -.28, Math.sin(a) * .50), v3(Math.cos(a) * .92, .02, Math.sin(a) * .92)], .03, .03), P.grey); } });
  // ladder on the left side: in front it would cut through the glow of the lamp
  { const a = A(1) + TAU / 6, d = v3(Math.cos(a), 0, Math.sin(a)), s = v3(-d.z, 0, d.x), q = (y, k) => d.clone().multiplyScalar(1.30 - .055 * y).addScaledVector(s, k).setY(y); for (const k of [-.17, .17]) K.add(beam([q(-.7, k), q(4.55, k)], .018, .03, { side: d }), { ...P.grey, wet: 1 }); for (let y = -.4; y < 4.2; y += .27) K.add(rod(q(y, -.17).toArray(), q(y, .17).toArray(), .014, 7), { ...P.iron, wet: 1 }); K.in(aim(q(.42, 0).addScaledVector(d, .06), d), k => tyre(k, .19, .07)); }
  // lantern house: six panes, copper roof, ball and vane
  const s6 = o => ({ flat: true, ph: .3, ...o }), cop = { l: L.metal, c: 0x4d6f66, r: .85, m: .3 }; K.in(at(0, LY, 0), k => {
    k.add(lathe([[0, -.55], [.44, -.55], [.44, -.50], [.36, -.47], [.33, -.32], [.37, -.30], [.37, -.27], [.10, -.25], [.10, -.15], [0, -.15]], 6, s6()), cop); k.add(lathe([[.0, -.26], [.085, -.26], [.095, -.18], [.05, -.14], [.05, -.11], [0, -.11]], 14), P.brass);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, b = a + TAU / 6, p = [Math.cos(a) * .335, Math.sin(a) * .335], q = [Math.cos(b) * .335, Math.sin(b) * .335]; k.add(rod([p[0], -.28, p[1]], [p[0], .32, p[1]], .017, 7), cop); k.add(rod([p[0], .02, p[1]], [q[0], .02, q[1]], .008, 6), cop); }
    k.add(lathe([[.30, .30], [.42, .30], [.45, .325], [.45, .345], [.36, .40], [.20, .54], [.115, .60], [.0, .60]], 6, s6()), cop); k.add(lathe([[.0, .58], [.095, .58], [.095, .62], [.07, .63], [.07, .68], [.105, .70], [.09, .74], [.03, .78], [.024, .84], [.045, .87], [.045, .90], [.02, .93], [.008, 1.06], [0, 1.06]], 14), cop); for (let i = 0; i < 6; i++) k.add(box(.03, .03, .012, { c: .002 }), P.rubber, at(Math.cos(i) * .068, .655, Math.sin(i) * .068, 0, -i + Math.PI / 2)); });
  return K.build({ ao: { cell: .1, dist: .8, k: .85 } });
}
const hexGlass = () => toGeo(lathe([[.318, -.27], [.318, .30]], 6, { flat: true, ph: .3 }));
export function makeBeacon(scene) {
  BG ??= [beaconGeo(), hexGlass()]; const g = new THREE.Group(), gone = { value: 0 }; g.add(new THREE.Mesh(BG[0], surface({ gone }))); const b = light(g, 0, LY, 0, 1.7, BG[1]), glow = g.children.slice(1); g.visible = false; scene.add(g);
  return { g, lamp: new Lamp({ bulb: b, power: 1.15 }), left: false, place(x, z) { g.position.set(x, 0, z); g.visible = true; this.lamp.x = x; this.lamp.y = LY; this.lamp.z = z; this.back(); }, real(v) { this.lamp.reflect = v ? 1 : 0; setLayer(g, v ? 0 : 1); this.back(); },
    // a false light leaves nothing behind: once its flame is out the tower goes too, and stays gone until the fork is set up again
    get gone() { return gone.value >= 1; }, back() { this.left = false; gone.value = 0; for (const o of glow) o.visible = true; }, leave() { this.left = true; this.lamp.to = 0; },
    fade(dt) { if (!this.left || this.gone || this.lamp.on > .25) return; gone.value = Math.min(1, gone.value + dt / 1.6); if (gone.value > .4) for (const o of glow) o.visible = false; if (this.gone) g.visible = false; } };
}
// ---------- bell buoy ----------
let UG = null; const BY = 2.72;
function buoyGeo() {
  const K = new Kit(9), red = { l: L.metal, c: 0x7c2f22, r: .85, wet: 1, f: (t, x, y, z) => { const k = .8 + .3 * fb(x * 3, y * 4, z * 3), w = sm(.16, -.08, y + .12 * fb(x * 6, 0, z * 6)) * .85; t[0] = t[0] * k * (1 - w) + .028 * w; t[1] = t[1] * k * (1 - w) + .034 * w; t[2] = t[2] * k * (1 - w) + .014 * w; } }, dk = { ...P.iron, wet: 1 };
  K.add(lathe([[0, -.62], [.55, -.60], [.80, -.42], [.95, -.10], [1.0, .12], [1.0, .42], [.965, .56], [.93, .585], [.93, .60], [.2, .635], [0, .635]], 36), red); K.add(lathe([[.985, .13], [1.045, .14], [1.075, .18], [1.075, .27], [1.045, .31], [.985, .32]], 36), { ...P.rubber, wet: 1 }); K.add(lathe([[.90, .59], [.955, .59], [.965, .60], [.965, .625], [.955, .635], [.90, .635]], 36), dk);
  for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; K.add(ball(.017, 6, 4), red, at(Math.cos(a) * 1.0, .37, Math.sin(a) * 1.0)); K.add(ball(.014, 6, 4), dk, at(Math.cos(a) * .93, .64, Math.sin(a) * .93)); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; K.add(box(.018, .5, .05, { c: .004 }), red, at(Math.cos(a) * 1.0, .30, Math.sin(a) * 1.0, 0, -a)); K.add(torus(.06, .014, 14, 6), dk, at(Math.cos(a + .8) * .78, .66, Math.sin(a + .8) * .78, .3, a)); }
  K.add(lathe([[0, .62], [.24, .62], [.24, .655], [.21, .67], [0, .675]], 18), dk); for (let i = 0; i < 8; i++) K.add(ball(.013, 6, 4), dk, at(Math.cos(i / 8 * TAU) * .215, .672, Math.sin(i / 8 * TAU) * .215)); weed(K, 0, 0, .985, 54, .5, .06);
  // lattice tower
  const Q = (i, y) => { const a = i / 4 * TAU + .4, r = .76 + (.205 - .76) * (y - .6) / 1.78; return v3(Math.cos(a) * r, y, Math.sin(a) * r); }, wh = { l: L.metal, c: 0xa7aaa2, r: .85 }, c2 = i => i % 2 ? wh : red;
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; for (let k = 0; k < 3; k++) K.add(rod(Q(i, .6 + k * .593).toArray(), Q(i, .6 + (k + 1) * .593).toArray(), .034, 9), c2(k)); K.add(lathe([[0, 0], [.075, 0], [.075, .02], [.045, .03], [0, .03]], 10), dk, at(Q(i, .6).x, .625, Q(i, .6).z)); for (const y of [1.18, 1.86]) K.add(rod(Q(i, y).toArray(), Q(j, y).toArray(), .020, 7), wh); K.add(rod(Q(i, .72).toArray(), Q(j, 1.18).toArray(), .013, 6), wh); K.add(rod(Q(j, .72).toArray(), Q(i, 1.18).toArray(), .013, 6), wh); K.add(rod(Q(i, 1.20).toArray(), Q(j, 1.84).toArray(), .011, 6), wh); }
  K.add(rod([-.45, 1.86, -.19], [.45, 1.86, .19], .026, 8), dk);
  // light: caged glass on a small gallery
  K.in(at(0, BY, 0), k => { k.add(lathe([[0, -.36], [.30, -.36], [.31, -.35], [.31, -.325], [.18, -.31], [.15, -.22], [.17, -.20], [.17, -.165], [0, -.16]], 18), dk); k.add(lathe([[.10, .19], [.17, .19], [.185, .205], [.185, .225], [.12, .28], [.05, .31], [.03, .36], [.012, .37], [.01, .48], [0, .48]], 18), dk); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); k.add(tube(curve([[c * .165, -.17, s * .165], [c * .195, -.06, s * .195], [c * .195, .08, s * .195], [c * .172, .21, s * .172]], 8), .0085, 6), dk); } for (const y of [-.05, .07]) k.add(torus(.195, .007, 24, 5), dk, at(0, y, 0, Math.PI / 2)); });
  const B = new Kit(3), br = { ...P.brass, c: 0x8d7a55, r: .8 }; B.add(lathe([[0, .04], [.05, .04], [.05, .0], [.12, -.02], [.165, -.10], [.185, -.24], [.22, -.36], [.285, -.44], [.285, -.465], [.26, -.465], [.20, -.37], [.16, -.24], [.14, -.10], [0, -.06]], 24), br); for (const y of [-.12, -.35]) B.add(torus(y < -.2 ? .218 : .172, .008, 24, 5), br, at(0, y, 0, Math.PI / 2)); const CL = new Kit(4); CL.add(rod([0, 0, 0], [0, -.40, 0], .012, 6), P.iron); CL.add(ball(.075, 10, 7, 1.15), P.iron, at(0, -.42, 0));
  return [K.build({ ao: { cell: .06, dist: .5, k: .85 } }), B.build(), toGeo(lathe([[.105, -.165], [.150, -.10], [.162, 0], [.150, .11], [.11, .19]], 18)), CL.build()];
}
let nb = 0; export function makeBuoy(scene) {
  UG ??= buoyGeo(); const g = new THREE.Group(), bell = new THREE.Mesh(UG[1], M.solid), clap = new THREE.Mesh(UG[3], M.solid); g.add(new THREE.Mesh(UG[0], M.solid), bell, clap); bell.position.y = 1.82; clap.position.y = 1.76; const b = light(g, 0, BY, 0, 1.15, UG[2]), p = g.position; g.visible = false; g.rotation.order = 'YXZ'; scene.add(g);
  return { g, bell, clap, m: new Bob(++nb), x: 0, z: 0, lamp: new Lamp({ bulb: b, power: .8 }), place(x, z) { this.x = x; this.z = z; p.set(x, 0, z); g.visible = true; },
    bob(dt, t, waves) { if (!g.visible) return 0; const m = this.m; m.update(dt, this.x, this.z, t, waves); p.set(this.x + m.ox, m.y, this.z + m.oz); g.rotation.set(m.ax, 0, m.az); clap.rotation.set(m.cx, 0, m.cz); g.updateMatrixWorld(); const e = g.matrixWorld.elements; this.lamp.x = p.x + e[4] * BY; this.lamp.y = p.y + e[5] * BY; this.lamp.z = p.z + e[6] * BY; return m.ring; } };
}
// ---------- a fish crate adrift: the same rope, net and knot as the one on your own deck ----------
export function makeCrate(scene) {
  const K = new Kit(33), w = .84, h = .46, d = .62, g = new THREE.Group(), tub = new THREE.Group(); crate(K, w, h, d, tint(P.grey, 0x86725a, { wet: 1 })); const red = lash(K, w, h, d, .020); K.in(at(0, h * .55, 0), k => heap(k, w * .42, .22, d * .40, tint(P.net, 0x4b6f66), 6)); tub.add(new THREE.Mesh(K.build({ ao: { cell: .05, dist: .4, k: .85 } }), M.solid)); tub.position.y = -.13; tub.rotation.set(-.17, 0, -.13);
  const T = new Kit(34); T.add(tube(curve([[.44, .06, .1], [.75, .02, .34], [1.05, .02, .12], [1.45, .02, .30], [1.75, .02, .02], [2.1, .02, .16]], 26), .015, 6), red); for (const [x, z] of [[1.05, .12], [1.75, .02], [2.1, .16]]) T.add(lathe([[.014, -.07], [.06, -.06], [.075, 0], [.06, .06], [.014, .07]], 12), P.cork, at(x, .035, z, 0, .6, Math.PI / 2)); g.add(tub, new THREE.Mesh(T.build(), M.solid)); g.visible = false; g.rotation.order = 'YXZ'; scene.add(g);
  return { g, m: new Bob(7.3), x: 0, z: 0, u: 0, v: 0, place(x, z, ry) { this.x = x; this.z = z; this.u = this.v = 0; this.ry = ry; g.visible = true; },
    push(nx, nz, s) { this.u -= nx * s * .55; this.v -= nz * s * .55; },   // the hull shoulders it aside
    bob(dt, t, waves) { const m = this.m, k = Math.exp(-.9 * dt); this.x += (this.u + .05) * dt; this.z += (this.v + .14) * dt; this.u *= k; this.v *= k; m.update(dt, this.x, this.z, t, waves); g.position.set(this.x + m.ox, m.y, this.z + m.oz); g.rotation.set(m.ax * 1.3, this.ry + .10 * Math.sin(t * .31), m.az * 1.3); } };
}
// ---------- the name on the buoy: an iron plate bolted to the tower, letters cut in and painted once ----------
let PG = null;
function plateParts() {
  const W = 1024, H = 440, cv = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: H })), tx = cv.map(c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }); tx[0].colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    const [a, b] = cv.map(c => c.getContext('2d')), r = rng(213), words = (q, dx, dy) => { q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.font = '236px "Libre Caslon Text",Georgia,serif'; [...'WREN'].forEach((l, i) => q.fillText(l, [196, 420, 622, 826][i] + dx, 250 + dy)); q.font = '92px "Libre Caslon Text",Georgia,serif'; [...'02:13'].forEach((l, i) => q.fillText(l, [392, 458, 512, 566, 632][i] + dx, 378 + dy)); };
    a.fillStyle = '#37312d'; a.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, s = 4 + r() * r() * 60; a.fillStyle = r() < .5 ? `rgba(92,48,28,${.05 + r() * .12})` : `rgba(14,16,17,${.05 + r() * .16})`; a.beginPath(); a.ellipse(x, y, s, s * (.5 + r()), 0, 0, TAU); a.fill(); }
    a.fillStyle = '#0b0a0a'; words(a, -2, -4); a.fillStyle = '#7c7265'; words(a, 2, 4); a.fillStyle = '#cfc8b8'; words(a, 0, 0);
    for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * H, s = .8 + r() * r() * 7; a.fillStyle = r() < .6 ? 'rgba(66,42,30,.55)' : 'rgba(24,22,21,.5)'; a.beginPath(); a.arc(x, y, s, 0, TAU); a.fill(); } for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H * .7, l = 40 + r() * 190, q = a.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(104,52,26,${.18 + r() * .25})`); q.addColorStop(1, 'rgba(104,52,26,0)'); a.fillStyle = q; a.fillRect(x, y, 3 + r() * 12, l); }   // paint has flaked, rust has run
    b.fillStyle = '#fff'; b.fillRect(0, 0, W, H); b.filter = 'blur(2px)'; b.fillStyle = '#000'; words(b, 0, 0); b.filter = 'none'; for (const t of tx) t.needsUpdate = true;
  };
  draw(); document.fonts?.load('236px "Libre Caslon Text"').then(draw, () => {});
  const K = new Kit(35), w = .98, h = .43, dk = { ...P.iron, c: 0x3a322d }; K.add(box(w, h, .03, { c: .006 }), dk); for (const s of [-1, 1]) { K.add(box(w + .02, .024, .046, { c: .006 }), dk, at(0, s * (h / 2 - .004), .004)); K.add(box(.024, h, .046, { c: .006 }), dk, at(s * (w / 2 - .002), 0, .004)); for (const y of [-.30, .30]) K.add(rod([s * .30, y * .6, -.10], [s * .30, y * .6, 0], .016, 7), dk); for (const y of [-1, 1]) K.add(ball(.017, 9, 6, .7), dk, at(s * (w / 2 - .045), y * (h / 2 - .045), .018, Math.PI / 2)); }
  return [K.build(), new THREE.PlaneGeometry(w - .03, h - .03), new THREE.MeshStandardMaterial({ map: tx[0], bumpMap: tx[1], bumpScale: 2.2, roughness: .72, metalness: .12 })];
}
export const PLATE = .386;   // the tower stands turned by this much, and the plate lies flat against one of its faces
export function nameplate(b, back) {   // back: on the far side, where only somebody who stops and goes around will see it
  PG ??= plateParts(); const p = new THREE.Group(), t = new THREE.Group(), f = new THREE.Mesh(PG[1], PG[2]); t.position.set(0, 1.09, .485); t.rotation.x = -.217; f.position.z = .0165; t.add(new THREE.Mesh(PG[0], M.solid), f); p.rotation.y = PLATE + (back ? Math.PI : 0); p.add(t); b.g.add(p);
}
export { cl };
