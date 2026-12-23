// Sea rocks. Each stone is a block cut by a dozen random planes, then weathered: bedding ledges, a few clefts, worn edges.
import * as THREE from 'three';
import { TAU, rng } from './util.js';
import { L, M } from './surfaces.js';
import { Kit, at, sm, fb, n3, lump } from './kit.js';
export const NV = 8;
function stone(seed) {   // direction -> surface point, about 1 unit in radius
  const r = rng(seed * 977 + 5), PL = [], tall = r(), n = 11 + (r() * 5 | 0), s = seed * 13.7, tx = (r() - .5) * .5, tz = (r() - .5) * .5, bed = 3.4 + r() * 2.2;
  for (let i = 0; i < n; i++) { const y = i < 3 ? .55 + r() * .4 : (r() - .35) * 1.1, a = i < 3 ? r() * TAU : (i + r() * .9) / n * TAU * 2, h = Math.sqrt(Math.max(.05, 1 - y * y)), l = Math.hypot(h, y); PL.push([Math.cos(a) * h / l, y / l, Math.sin(a) * h / l, i < 3 ? .74 + r() * .30 : .62 + r() * .34]); }
  return (x, y, z) => {
    let q = 0; for (const p of PL) { const d = p[0] * x + p[1] * y + p[2] * z; if (d > .02) q += Math.pow(d / p[3], 16); } let R = Math.min(1.22, Math.pow(q + 1e-6, -1 / 16));   // smooth minimum over the cutting planes
    const X = x * R, Y = y * R, Z = z * R, b = (Y + X * tx + Z * tz) * bed + .7 * fb(X * 1.5 + s, Y * 1.5, Z * 1.5, 2), f = b - Math.floor(b), id = n3(Math.floor(b) * 3.7, s, 1.5);
    R += (.055 * (id - .5) + .030 * sm(0, .28, f) - .020 * sm(.72, 1, f)) * sm(.05, .4, 1 - Math.abs(y)) * 1.5; R += .17 * (fb(X * 1.9 + s, Y * 1.4, Z * 1.9, 4) - .5) + .05 * (fb(X * 7 + s, Y * 9, Z * 7, 3) - .5);
    const c = Math.abs(fb(X * 1.6 + s + 9, Y * .5, Z * 1.6 + 4, 3) - .5); R -= .13 * sm(.045, .0, c) * sm(-.6, .2, Y);
    return [x * R, y * R * (1.02 + .22 * tall), z * R, sm(.06, 0, c), id];
  };
}
// Three levels of detail for each of the eight shapes. The smaller shoulders around the main block are part of the mesh.
const G3 = [];
function shapes() {
  for (let v = 0; v < NV; v++) {
    const r = rng(300 + v * 31), main = stone(v + 1), sub = []; for (let i = 0; i < 2 + (v & 1); i++) { const a = r() * TAU, k = .34 + r() * .22; sub.push([stone(40 + v * 5 + i), Math.cos(a) * (.98 - k * .5), -.05 + r() * .22, Math.sin(a) * (.98 - k * .5), k, r() * TAU]); }
    const tint = g => (t, x, y, z, nx, ny, nz, i) => { const q = g.e[i], up = sm(.35, .9, ny), warm = q[4], n = fb(x * 2.4 + v * 5, y * 2.4, z * 2.4, 3); let k = (.72 + .5 * n) * (1 - .5 * q[3]) * (.86 + .26 * warm); t[0] *= k * (1.02 + .22 * warm); t[1] *= k * (1 + .06 * warm); t[2] *= k * (1.02 - .08 * warm); const h = up * sm(.42, .62, n) * sm(.1, .5, y) * .55; t[0] += (.105 - t[0]) * h; t[1] += (.125 - t[1]) * h; t[2] += (.105 - t[2]) * h; };
    G3.push([[13, 6], [6, 3], [3, 1]].map(([d, e], lod) => { const K = new Kit(v + 1), put = (g, M) => K.add(g, { l: L.rock, c: 0x4a5658, wet: 1, tide: 1, j: .05, f: tint(g) }, M); put(lump(d, main)); for (const s of sub) put(lump(e, s[0]), at(s[1], s[2], s[3], 0, s[5], 0, s[4])); return K.build({ ao: { cell: .075, dist: .55, k: .85 } }); }));
  }
}
export function rockMesh(v, near = 46, mid = 105) { if (!G3.length) shapes(); const l = new THREE.LOD(); G3[v].forEach((g, i) => l.addLevel(new THREE.Mesh(g, M.rock), [0, near, mid][i], .06)); return l; }
