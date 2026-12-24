// Shared pieces: the paint box, lanterns, ropes, crates and other things people leave on boats and quays.
import * as THREE from 'three';
import { TAU } from './util.js';
import { L, glass, flameMat } from './surfaces.js';
import { v3, at, fb, box, brick, tube, curve, lathe, torus, grid } from './kit.js';
export const P = {   // colours as they would look by day; the night does the rest
  oak: { l: L.wood, c: 0x8d6c4b, r: .8 }, grey: { l: L.wood, c: 0x7d766b }, tar: { l: L.wood, c: 0x3b3430, r: .85 }, deck: { l: L.wood, c: 0xa08a6b, r: .95 },
  iron: { l: L.metal, c: 0x2b3134, r: .9, m: .35 }, steel: { l: L.metal, c: 0x7b8588, r: .8, m: .5 }, brass: { l: L.plain, c: 0xb4915c, r: .62, m: .9 }, zinc: { l: L.plain, c: 0x98a2a4, r: .8, m: .75 },
  rope: { l: L.rope, c: 0xb39c74 }, dark: { l: L.rope, c: 0x4a4439 }, rubber: { l: L.plain, c: 0x15181a, r: 1.7 }, glass: { l: L.plain, c: 0x13232a, r: .16, j: 0 }, cork: { l: L.plain, c: 0xb5793f, r: 1.6 }, white: { l: L.paint, c: 0xc3cbc5, r: .9 }, red: { l: L.paint, c: 0x8e2f22, r: .85 }, net: { l: L.net, c: 0x4f6a63 },
};
export const tint = (m, c, o) => ({ ...m, c, ...o });
const flame = lathe([[0, -.07], [.045, -.05], [.058, -.01], [.046, .05], [.018, .1], [0, .125]], 12);
const toGeo = g => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setIndex(g.i); return b; };
const FG = toGeo(flame);
// The parts of a lantern that shine: the flame (the lamp drives its colour) and the glass around it. Both sit on layer 2, which water never mirrors.
export function light(parent, x, y, z, s, gl) {
  const b = new THREE.Mesh(FG, flameMat()); b.position.set(x, y, z); b.scale.setScalar(s); b.layers.set(2); parent.add(b);
  if (gl) { const g = new THREE.Mesh(gl.isBufferGeometry ? gl : toGeo(gl), glass(b.material.color)); g.position.set(x, y, z); g.layers.set(2); g.renderOrder = 8; parent.add(g); }
  return b;
}
const globe = s => toGeo(lathe([[.072, -.125], [.104, -.07], [.122, 0], [.112, .07], [.08, .14]].map(q => [q[0] * s, q[1] * s]), 16));
export function hurricane(K, s = 1, body = P.brass) {   // storm lantern, flame at the origin, hung by its bail
  K.in(at(0, 0, 0, 0, .5, 0, s), k => {
    k.add(lathe([[0, -.305], [.145, -.305], [.166, -.288], [.170, -.262], [.164, -.225], [.135, -.196], [.062, -.182], [.055, -.150], [0, -.150]], 18), body); k.add(lathe([[.048, -.152], [.104, -.150], [.114, -.138], [.104, -.124], [.05, -.120], [.03, -.085], [.0, -.082]], 16), body);
    k.add(lathe([[.078, .134], [.098, .142], [.098, .158], [.072, .176], [.074, .232], [.118, .252], [.124, .266], [.112, .28], [.066, .306], [.030, .330], [0, .334]], 18), body); k.add(lathe([[.0, -.2], [.028, -.2], [.032, -.185], [.0, -.18]], 8), P.brass, at(.105, .0, .05));
    for (const q of [-1, 1]) { k.add(tube(curve([[q * .15, -.235, 0], [q * .188, -.17, 0], [q * .196, .02, 0], [q * .188, .17, 0], [q * .13, .236, 0], [q * .07, .222, 0]], 16), .0145, 7), body); k.add(lathe([[0, -.012], [.012, -.012], [.012, .012], [0, .012]], 8), P.brass, at(q * .212, .11, 0, 0, 0, Math.PI / 2)); }
    for (const y of [-.052, .055]) k.add(torus(.134, .0055, 22, 5), body, at(0, y, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, c = Math.cos(a), n = Math.sin(a); k.add(tube(curve([[c * .1, -.14, n * .1], [c * .135, -.05, n * .135], [c * .135, .055, n * .135], [c * .088, .145, n * .088]], 8), .005, 5), body); }
    k.add(tube(curve([[-.212, .11, 0], [-.2, .26, 0], [-.11, .385, 0], [0, .42, 0], [.11, .385, 0], [.2, .26, 0], [.212, .11, 0]], 22), .007, 6), P.iron);
  }); return globe(s);
}
export function chain(K, a, b, r = .022, m = P.iron) {   // links between two points
  const A = v3(...a), D = v3(...b).sub(A), l = D.length(), n = Math.max(2, Math.round(l / (r * 2.7))), q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), D.clone().normalize()), g = torus(r, r * .3, 8, 4); for (let i = 0; i < n; i++) K.add(g, m, new THREE.Matrix4().compose(A.clone().addScaledVector(D, (i + .5) / n), q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), i * Math.PI / 2)), v3(.8, 1.35, .8)));
}
export function coil(K, R = .2, r = .022, turns = 4, m = P.rope) {   // flaked rope with one end thrown off
  const q = []; for (let i = 0; i <= turns * 20; i++) { const a = i / 20 * TAU, l = i / (turns * 20), k = R - ((i / 20) % 2 < 1 ? 0 : r * 1.7) - .012 * Math.sin(a * 2.3); q.push(v3(Math.cos(a) * k, r + l * r * turns * 1.55 + .006 * Math.sin(a * 3), Math.sin(a) * k)); } K.add(tube(q, r, 6), m);
  K.add(tube(curve([[R, r, 0], [R * 1.25, r, .1], [R * 1.45, r, .32], [R * 1.2, r, .5], [R * 1.5, r, .62]], 14), r, 6), m);
}
export function crate(K, w = .56, h = .34, d = .42, m = P.grey) {   // slatted fish box, open at the top
  const B = w > .8 ? (x, y, z) => brick(x, y, z) : (x, y, z, o) => box(x, y, z, o);
  for (const x of [-1, 1]) for (const z of [-1, 1]) K.add(B(.045, h, .045, { c: .005 }), m, at(x * (w / 2 - .035), h / 2, z * (d / 2 - .035)));
  for (let k = 0; k < 3; k++) { const y = h * (.17 + k * .33), b = h * .25; for (const s of [-1, 1]) { K.add(B(w, b, .018, { c: .004 }), m, at(0, y, s * d / 2, 0, 0, (K.r() - .5) * .012)); K.add(B(.018, b, d - .02, { c: .004 }), m, at(s * (w / 2 - .012), y, 0)); } }
  for (let k = 0; k < 4; k++) K.add(B(w - .03, .016, d / 4 - .012, { c: .003 }), m, at(0, .02, (k - 1.5) * d / 4));
}
export function lash(K, w, h, d, r = .011) {   // red line around a crate, tied off in front with a double bow. Only one person in the harbor ties it like this
  const m = { l: L.rope, c: 0xa8402c, r: .95 }, X = w / 2 + r * 1.6, Z = d / 2 + r * 1.6, y = h * .62, q = .03; for (const o of [0, r * 2.1]) K.add(tube([[-X + q, Z], [X - q, Z], [X, Z - q], [X, -Z + q], [X - q, -Z], [-X + q, -Z], [-X, -Z + q], [-X, Z - q], [-X + q, Z]].map(([a, b]) => v3(a, y + o, b)), r, 6), m);
  K.in(at(w * .12, y + r, Z + r * 1.4), k => { k.add(torus(r * 1.9, r * 1.15, 12, 7), m); k.add(torus(r * 1.5, r * 1.1, 12, 7), m, at(0, 0, r, 0, 1.2, .6)); for (const s of [-1, 1]) for (const [a, b] of [[.62, 4.4], [-.25, 3.5]]) { const c = Math.cos(a), n = Math.sin(a), l = r * b * 2.1, e = r * 2.4; k.add(tube(curve([[0, 0, r], [s * (l * .5 * c - e * n), l * .5 * n + e * c, r * 2.2], [s * l * c, l * n, r * 1.6], [s * (l * .5 * c + e * n), l * .5 * n - e * c, r * 2.2], [0, 0, r]], 14), r * .85, 6), m); } for (const s of [-1, 1]) k.add(tube(curve([[0, 0, r], [s * r * 2.5, -r * 5, r * 2], [s * r * 3.2, -r * 11, r]], 8), r * .85, 6), m); });
  return m;
}
export function heap(K, w, h, d, m = P.net, floats = 5) {   // a pile of net with cork floats
  const s = K.r() * 50, big = w > .8; K.add(grid(big ? 14 : 22, big ? 7 : 12, (u, v) => { const a = u * TAU, r = Math.sin(v * Math.PI / 2), f = 1 + .22 * (fb(Math.cos(a) * 2 + s, r * 2.4, Math.sin(a) * 2) - .5) * 2, y = Math.pow(Math.cos(v * Math.PI / 2), .8) * h * (.75 + .5 * fb(Math.cos(a) * r * 2.6 + s, 3, Math.sin(a) * r * 2.6)); return [Math.cos(a) * r * w * f, y, Math.sin(a) * r * d * f]; }, { wrap: true, flip: true }), m);
  for (let i = 0; i < 3; i++) { const a = K.r() * TAU, q = []; for (let k = 0; k <= 10; k++) { const t = k / 10 * 2 - 1, x = t * w * .85, z = Math.sin(t * 2 + a) * d * .5; q.push(v3(x, h * Math.max(0, 1 - (x / w) ** 2 - (z / d) ** 2) ** .5 + .015, z)); } K.add(tube(q, .011, 5), P.rope); }
  for (let i = 0; i < floats; i++) { const a = K.r() * TAU, r = .25 + K.r() * .55; K.add(lathe([[.012, -.04], [.045, -.036], [.055, 0], [.045, .036], [.012, .04]], 10), P.cork, at(Math.cos(a) * w * r, h * Math.sqrt(1 - r * r) + .02, Math.sin(a) * d * r, K.r() * 2, 0, K.r() * 2)); }
}
export function barrel(K, r = .3, h = .85, m = P.oak, n = 14) { K.add(lathe([[0, 0], [r * .82, 0], [r * .84, .02], [r * .97, h * .3], [r, h * .5], [r * .97, h * .7], [r * .84, h - .02], [r * .80, h], [r * .78, h - .035], [0, h - .035]], n), m); for (const y of [.09, .3, .7, .91]) K.add(lathe([[r * (.86 + .14 * Math.sin(y * Math.PI)) + .001, h * y - .022], [r * (.86 + .14 * Math.sin(y * Math.PI)) + .012, h * y - .02], [r * (.86 + .14 * Math.sin(y * Math.PI)) + .012, h * y + .02], [r * (.86 + .14 * Math.sin(y * Math.PI)) + .001, h * y + .022]], n), P.iron); }
export function bucket(K, r = .13, h = .24) { K.add(lathe([[0, 0], [r * .78, 0], [r, h], [r + .008, h + .006], [r - .006, h], [r * .76, .012], [0, .012]], 16), P.zinc); K.add(torus(r + .004, .006, 14, 5, Math.PI), P.iron, at(0, h * .97, 0, -1.25)); for (const y of [.3, .75]) K.add(torus(r * (.78 + .22 * y) + .002, .004, 18, 4), P.zinc, at(0, h * y, 0, Math.PI / 2)); }
export function tyre(K, R = .17, r = .07, n = 22, m = 9) { K.add(torus(R, r, n, m), P.rubber); if (n > 16) for (const z of [-.6, 0, .6]) K.add(torus(R + r * Math.cos(z) * .98, .006, 22, 4), P.rubber, at(0, 0, r * Math.sin(z))); }
export function ring(K, R = .2, r = .055) {   // lifebuoy: painted bands, grab line
  K.add(torus(R, r, 32, 10), { ...P.white, l: L.plain, r: 1.1, f: (t, x, y) => { const a = (Math.atan2(y, x) / TAU * 4 + 8.5) % 1; if (a < .26) { t[0] = .42; t[1] = .075; t[2] = .04; } } });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .1, b = a + TAU / 4 - .12; const q = []; for (let k = 0; k <= 8; k++) { const t = k / 8, g = a + (b - a) * t; q.push(v3(Math.cos(g) * (R + r + .012 + .02 * Math.sin(t * Math.PI)), Math.sin(g) * (R + r + .012 + .02 * Math.sin(t * Math.PI)), 0)); } K.add(tube(q, .008, 5), P.rope); }
}
export function cleat(K, s = 1) { K.add(box(.05 * s, .035 * s, .07 * s, { c: .006 }), P.iron, at(0, .018 * s, 0)); K.add(tube(curve([[0, .05 * s, -.12 * s], [0, .042 * s, -.05 * s], [0, .042 * s, .05 * s], [0, .05 * s, .12 * s]], 8), t => (.010 + .009 * Math.sin(t * Math.PI)) * s, 7), P.iron); }
export function pane(K, w, h, o = {}) {   // window in the local xy plane, looking along +z: frame, sill, glazing bars, dark glass. raw: unbevelled, for houses
  const f = o.f ?? .045, d = o.d ?? .05, m = o.m ?? P.oak, B = o.raw ? brick : (x, y, z) => box(x, y, z, { c: Math.min(.008, x * .2, y * .2, z * .2) }); if (!o.open) K.add(B(w, h, .012), o.g ?? P.glass, at(0, 0, .012));
  for (const s of [-1, 1]) { K.add(B(w + f * 2, f, d), m, at(0, s * (h + f) / 2, d * .3)); K.add(B(f, h, d), m, at(s * (w + f) / 2, 0, d * .3)); }
  if (o.sill) K.add(B(w + f * 3.4, f * .8, d * 2.1), m, at(0, -h / 2 - f * 1.25, d * .75)); const b = o.b ?? .02; for (let i = 1; i < (o.nx ?? 1); i++) K.add(B(b, h, d * .5), m, at((i / o.nx - .5) * w, 0, d * .24)); for (let i = 1; i < (o.ny ?? 1); i++) K.add(B(w, b, d * .5), m, at(0, (i / o.ny - .5) * h, d * .24));
}
export { toGeo };
