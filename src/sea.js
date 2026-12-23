// The open sea: eight trochoidal (Gerstner) swells. Water particles move in circles, so crests are narrow and troughs are wide, as in real deep water.
// The same sum runs here for everything that floats and, written out as GLSL, on the graphics card for everything that is drawn.
import * as THREE from 'three';
import { TAU } from './util.js';
export const NW = 8, WIND = [Math.sin(.32), Math.cos(.32)];         // the wind blows from the harbor out to sea
const LEN = [36, 23, 15, 9.8, 6.4, 4.3, 2.9, 2.0], DIR = [.30, -.42, .86, -.08, 1.12, -.72, .52, .10], STEEP = [.0345, .0345, .0345, .0345, .034, .032, .030, .028];
export const K = LEN.map((l, i) => { const k = TAU / l; return { l, k, dx: Math.sin(DIR[i]), dz: Math.cos(DIR[i]), a: STEEP[i] / k, w: Math.sqrt(9.81 * k) * .86, ph: i * 1.7, A: 0 }; });
const N2 = v => v.toFixed(5), each = f => K.map((w, i) => f(w, i)).join('');
export const sea = { rough: .3, uw: K.map(() => new THREE.Vector2()), top: 0, uTop: { value: 0 },
  update(dt) { const r = this.rough; this.top = 0; K.forEach((w, i) => { w.ph = (w.ph + w.w * dt) % TAU; w.A = w.a * (.16 - .008 * i + r * (1.5 + .02 * i)); this.top += w.A; this.uw[i].set(w.A, w.ph); }); this.uTop.value = this.top; },
  // Surface over the world point x, z. Swells also shift the water sideways, so first find which bit of water has been carried here. o: h height, x y slope, dx dz sideways shift
  look(x, z, o, n = 2) {
    let u = x, v = z, X = 0, Z = 0; for (let k = 0; k < n; k++) { X = Z = 0; for (const w of K) { const c = w.A * Math.cos(w.k * (w.dx * u + w.dz * v) - w.ph); X += c * w.dx; Z += c * w.dz; } u = x - X; v = z - Z; }
    let h = 0, gx = 0, gz = 0, a = 1, b = 0, d = 1; for (const w of K) { const t = w.k * (w.dx * u + w.dz * v) - w.ph, s = Math.sin(t) * w.A, c = Math.cos(t) * w.A * w.k; h += s; gx += c * w.dx; gz += c * w.dz; const q = s * w.k; a -= q * w.dx * w.dx; b -= q * w.dx * w.dz; d -= q * w.dz * w.dz; }
    const e = 1 / Math.max(.2, a * d - b * b); o.h = h; o.x = (gx * d - gz * b) * e; o.y = (gz * a - gx * b) * e; o.dx = X; o.dz = Z; return o; },
  h(x, z) { return this.look(x, z, T).h; }, slope(x, z, o) { return this.look(x, z, o); } };
const T = {};
// ---------- the same in GLSL ----------
// swell(p, d): how far the water at rest point p has moved. Short waves are left to the shading once the mesh is too coarse for them (d metres away).
export const GL_SEA = `uniform vec2 uW[${NW}];
vec3 swell(vec2 p,float d){vec3 r=vec3(0.);float t,a;${each((w, i) => `t=dot(vec2(${N2(w.dx * w.k)},${N2(w.dz * w.k)}),p)-uW[${i}].y;a=uW[${i}].x*(1.-smoothstep(${(w.l * 8).toFixed(1)},${(w.l * 20).toFixed(1)},d));r+=a*vec3(${N2(w.dx)}*cos(t),sin(t),${N2(w.dz)}*cos(t));`)}return r;}
`;
// height only, longest five: enough to know where the waterline is on a rock or a hull
export const GL_LINE = `uniform vec2 uW[${NW}];float swellH(vec2 p){float y=0.;${each((w, i) => i < 5 ? `y+=uW[${i}].x*sin(dot(vec2(${N2(w.dx * w.k)},${N2(w.dz * w.k)}),p)-uW[${i}].y);` : '')}return y;}`;
// slopes at rest point p. f: metres covered by one pixel. Waves too small to be resolved turn into roughness (lost). J: how much the surface is squeezed; below about .7 crests break
export const GL_SLOPE = `void slopes(vec2 p,float f,out vec2 s,out float J,out float lost){vec2 g=vec2(0.);vec3 m=vec3(0.);lost=0.;float t,a,q,w;${each((w, i) => `t=dot(vec2(${N2(w.dx * w.k)},${N2(w.dz * w.k)}),p)-uW[${i}].y;w=1.-smoothstep(.12,.6,f*${N2(1 / w.l)});a=uW[${i}].x*${N2(w.k)};q=a*w;g+=vec2(${N2(w.dx)},${N2(w.dz)})*cos(t)*q;m+=vec3(${N2(w.dx * w.dx)},${N2(w.dx * w.dz)},${N2(w.dz * w.dz)})*sin(t)*q;lost+=.5*a*a*(1.-w*w);`)}
float A=1.-m.x,B=-m.y,D=1.-m.z;J=A*D-B*B;s=vec2(g.x*D-g.y*B,g.y*A-g.x*B)/max(J,.25);}`;
