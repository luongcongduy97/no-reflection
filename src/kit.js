// Geometry kit. A model is a list of parts (lofts, lathes, swept timbers, bevelled boxes) merged into one mesh,
// with colour, surface type, wear and occlusion stored on the vertices. No model files anywhere.
// A part is { p, n, u, i }: positions, normals, uvs in metres, triangle indices.
import * as THREE from 'three';
import { TAU, rng } from './util.js';
const V = THREE.Vector3;
export const v3 = (x, y, z) => new V(x, y, z), UP = v3(0, 1, 0);
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// ---------- noise ----------
const hs = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function n3(x, y, z) {   // value noise, 0..1
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = x - X, b = y - Y, c = z - Z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const l = (p, q, k) => p + (q - p) * k, e = (j, k) => l(hs(X, Y + j, Z + k), hs(X + 1, Y + j, Z + k), a);
  return l(l(e(0, 0), e(1, 0), b), l(e(0, 1), e(1, 1), b), c);
}
export const fb = (x, y, z, o = 4) => { let s = 0, w = .5, t = 0; for (let i = 0; i < o; i++) { s += w * n3(x, y, z); t += w; w *= .5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.9; } return s / t; };
// ---------- placing ----------
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? v3(...s) : v3(s, s, s));
export const aim = (p, dir, up = UP) => { const z = dir.clone().normalize(), x = new V().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); return new THREE.Matrix4().makeBasis(x, new V().crossVectors(z, x), z).setPosition(p); };   // local +z looks along dir
// ---------- parts ----------
function normals(g) {   // area weighted, smooth over shared vertices
  const { p, i } = g, n = g.n = new Array(p.length).fill(0);
  for (let k = 0; k < i.length; k += 3) { const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
  return unit(g);
}
const unit = g => { const n = g.n; for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; } return g; };
export function grid(nu, nv, fn, o = {}) {   // surface from fn(u, v) -> [x, y, z]; uvs follow the arc length, so textures keep their real size (or fn returns them as well). o.t(u, v): shade
  const g = { p: [], n: null, u: [], i: [] }, W = nu + 1, D = (a, b) => Math.hypot(g.p[a * 3] - g.p[b * 3], g.p[a * 3 + 1] - g.p[b * 3 + 1], g.p[a * 3 + 2] - g.p[b * 3 + 2]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv, i, j); g.p.push(q[0], q[1], q[2]); if (q.length > 3) g.u.push(q[3], q[4]); if (o.t) (g.t ??= []).push(o.t(i / nu, j / nv, i, j)); }
  if (!g.u.length) { const U = [0], T = [0], mj = nv >> 1, mi = nu >> 1; for (let i = 1; i <= nu; i++) U.push(U[i - 1] + D(mj * W + i, mj * W + i - 1)); for (let j = 1; j <= nv; j++) T.push(T[j - 1] + D(j * W + mi, (j - 1) * W + mi)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) o.swap ? g.u.push(T[j], U[i]) : g.u.push(U[i], T[j]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; o.flip ? g.i.push(a, c, b, b, c, d) : g.i.push(a, b, c, b, d, c); }
  normals(g); if (o.wrap) for (let j = 0; j <= nv; j++) { const a = j * W * 3, b = a + nu * 3; for (let k = 0; k < 3; k++) g.n[a + k] = g.n[b + k] = g.n[a + k] + g.n[b + k]; } return o.wrap ? unit(g) : g;
}
const frames = (P, side) => { let s0 = null; return P.map((p, i) => { const t = new V().subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); let s = Array.isArray(side) ? side[i].clone() : side ? side.clone() : s0 ? s0.clone() : Math.abs(t.y) > .9 ? v3(1, 0, 0) : new V().crossVectors(UP, t); s.addScaledVector(t, -s.dot(t)); if (s.lengthSq() < 1e-8) s.set(t.y, t.z, t.x).cross(t); s.normalize(); s0 = s; return { p, t, s, b: new V().crossVectors(t, s) }; }); };
// A timber along a path: half width a (along `side`), half height b, bevelled edges and ends. taper(t) scales both.
export function beam(P, a, b, o = {}) {
  const g = { p: [], n: [], u: [], i: [], long: 1 }, c = Math.min(o.c ?? .012, a * .8, b * .8), F = frames(P, o.side), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const ring = (f, l, k, cut, ax) => { const A = a * k[0], B = b * k[1], q = [[A, c - B, 1, 0], [A, B - c, 1, 0], [A - c, B, 0, 1], [c - A, B, 0, 1], [-A, B - c, -1, 0], [-A, c - B, -1, 0], [c - A, -B, 0, -1], [A - c, -B, 0, -1]]; let per = 0;
    for (let j = 0; j <= 8; j++) { const e = q[j % 8], x = cut ? e[0] * (1 - c / A) : e[0], y = cut ? e[1] * (1 - c / B) : e[1]; if (j) { const d = q[j - 1]; per += Math.hypot(e[0] - d[0], e[1] - d[1]); } g.p.push(f.p.x + f.s.x * x + f.b.x * y + f.t.x * l.d, f.p.y + f.s.y * x + f.b.y * y + f.t.y * l.d, f.p.z + f.s.z * x + f.b.z * y + f.t.z * l.d); cut ? g.n.push(f.t.x * ax, f.t.y * ax, f.t.z * ax) : g.n.push(f.s.x * e[2] + f.b.x * e[3], f.s.y * e[2] + f.b.y * e[3], f.s.z * e[2] + f.b.z * e[3]); g.u.push(l.s, per); } };
  const N = P.length, tp = i => { const q = o.taper ? o.taper(L[i] / L[N - 1]) : 1; return Array.isArray(q) ? q : [q, q]; };
  ring(F[0], { d: 0, s: 0 }, tp(0), true, -1); for (let i = 0; i < N; i++) ring(F[i], { d: i ? (i === N - 1 ? -c : 0) : c, s: L[i] }, tp(i), false, 0); ring(F[N - 1], { d: 0, s: L[N - 1] }, tp(N - 1), true, 1);
  for (let r = 0; r < N + 1; r++) for (let j = 0; j < 8; j++) { const q = r * 9 + j; g.i.push(q, q + 1, q + 9, q + 1, q + 10, q + 9); } const e = (N + 1) * 9; for (let j = 1; j < 7; j++) { g.i.push(0, j + 1, j); g.i.push(e, e + j, e + j + 1); }
  return g;
}
export function box(w, h, d, o = {}) {   // bevelled box, grain along the longest side; seg: extra cuts so light and shade can fall across it
  const m = Math.max(w, h, d), n = o.seg ?? 1, P = []; const ax = m === d ? 2 : m === w ? 0 : 1; for (let i = 0; i <= n; i++) { const t = (i / n - .5) * m; P.push(ax === 2 ? v3(0, 0, t) : ax === 0 ? v3(t, 0, 0) : v3(0, t, 0)); }
  return ax === 2 ? beam(P, w / 2, h / 2, { c: o.c, side: v3(1, 0, 0) }) : ax === 0 ? beam(P, h / 2, d / 2, { c: o.c, side: v3(0, 1, 0) }) : beam(P, w / 2, d / 2, { c: o.c, side: v3(1, 0, 0) });
}
const RAW = [[0, 1, 2], [1, 2, 0], [2, 0, 1]]; export function brick(w, h, d) {   // plain box for things seen from far away
  const g = { p: [], n: [], u: [], i: [] }, H = [w / 2, h / 2, d / 2]; for (const [a, b, c] of RAW) for (const s of [-1, 1]) { const o = g.p.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[b] = i * H[b]; p[c] = j * H[c]; n[a] = s; g.p.push(...p); g.n.push(...n); g.u.push(a === 0 ? p[2] : p[0], a === 1 ? p[2] : p[1]); } s > 0 ? g.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : g.i.push(o, o + 2, o + 1, o, o + 3, o + 2); } return g;
}
export function tube(P, r, n = 6, o = {}) {   // round bar, spar, rope or pipe through points; r: number or function of 0..1
  const g = { p: [], n: [], u: [], i: [], long: 1 }, F = frames(P, o.side), R = typeof r === 'function' ? r : () => r, N = P.length; let l = 0;
  for (let k = 0; k < N; k++) { const f = F[k], q = R(k / (N - 1)); if (k) l += P[k].distanceTo(P[k - 1]); for (let j = 0; j <= n; j++) { const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a), x = f.s.x * c + f.b.x * s, y = f.s.y * c + f.b.y * s, z = f.s.z * c + f.b.z * s; g.p.push(f.p.x + x * q, f.p.y + y * q, f.p.z + z * q); g.n.push(x, y, z); g.u.push(l, j / n * TAU * q); } }
  for (let k = 0; k < N - 1; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j, b = a + n + 1; g.i.push(a, a + 1, b, a + 1, b + 1, b); }
  if (o.cap !== false) for (const [k, s] of [[0, -1], [N - 1, 1]]) { const f = F[k], o0 = g.p.length / 3, a = k * (n + 1) * 3; for (let j = 0; j < n; j++) { g.p.push(g.p[a + j * 3], g.p[a + j * 3 + 1], g.p[a + j * 3 + 2]); g.n.push(f.t.x * s, f.t.y * s, f.t.z * s); g.u.push(g.p[a + j * 3], g.p[a + j * 3 + 2]); } for (let j = 1; j < n - 1; j++) s > 0 ? g.i.push(o0, o0 + j, o0 + j + 1) : g.i.push(o0, o0 + j + 1, o0 + j); }
  return g;
}
export const rod = (a, b, r, n = 6, r2 = r, o) => tube([v3(...a), v3(...b)], t => r + (r2 - r) * t, n, o);
export const curve = (P, n, closed) => new THREE.CatmullRomCurve3(P.map(q => q.isVector3 ? q : v3(...q)), !!closed).getPoints(n);
export function lathe(pf, n = 16, o = {}) {   // turned shape from [radius, height] points. Corners sharper than 40 degrees stay crisp. flat: n-sided prism with hard edges
  const g = { p: [], n: [], u: [], i: [] }, K = [], M = pf.length, T = []; let l = 0; for (let k = 0; k < M - 1; k++) { const dx = pf[k + 1][0] - pf[k][0], dy = pf[k + 1][1] - pf[k][1], q = Math.hypot(dx, dy) || 1; T.push([dy / q, -dx / q, q]); }
  for (let k = 0; k < M; k++) { if (k) l += T[k - 1][2]; const a = T[k - 1], b = T[k]; if (a && b && a[0] * b[0] + a[1] * b[1] > .766) { const q = Math.hypot(a[0] + b[0], a[1] + b[1]); K.push([k, (a[0] + b[0]) / q, (a[1] + b[1]) / q, l, 1]); } else { if (a) K.push([k, a[0], a[1], l, 0]); if (b) K.push([k, b[0], b[1], l, 1]); } }
  const ph = o.ph ?? 0, S = o.flat ? n * 2 : n + 1, ang = j => o.flat ? ((j >> 1) + (j & 1)) / n * TAU + ph : j / n * TAU + ph; let rm = 0; for (const q of pf) rm = Math.max(rm, q[0]);
  for (const [k, nr, ny, s] of K) for (let j = 0; j < S; j++) { const a = ang(j), b = o.flat ? ((j >> 1) + .5) / n * TAU + ph : a; g.p.push(Math.cos(a) * pf[k][0], pf[k][1], Math.sin(a) * pf[k][0]); g.n.push(Math.cos(b) * nr, ny, Math.sin(b) * nr); g.u.push((a - ph) * rm, s); }
  for (let k = 0; k < K.length - 1; k++) { if (K[k][0] === K[k + 1][0]) continue; for (let j = 0; j < S - 1; j += o.flat ? 2 : 1) { const a = k * S + j, b = a + S; g.i.push(a, b, a + 1, a + 1, b, b + 1); } }
  return g;
}
export function torus(R, r, n = 18, m = 6, arc = TAU) {   // ring in the xy plane
  const g = { p: [], n: [], u: [], i: [] }; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * arc, b = j / m * TAU, x = Math.cos(b) * Math.cos(a), y = Math.cos(b) * Math.sin(a), z = Math.sin(b); g.p.push(Math.cos(a) * R + x * r, Math.sin(a) * R + y * r, z * r); g.n.push(x, y, z); g.u.push(a * R, b * r); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; g.i.push(a, b, a + 1, a + 1, b, b + 1); } return g;
}
export const ball = (r, n = 10, m = 7, sy = 1) => lathe(Array.from({ length: m + 1 }, (_, i) => { const a = -Math.PI / 2 + i / m * Math.PI; return [Math.max(0, Math.cos(a)) * r, Math.sin(a) * r * sy]; }), n);
export function slab(q, h) {   // flat polygon [x, z]... (counter-clockwise seen from above) with thickness h below y = 0
  const g = { p: [], n: [], u: [], i: [] }, N = q.length; for (const [y, s] of [[0, 1], [-h, -1]]) { const o = g.p.length / 3; for (const [x, z] of q) { g.p.push(x, y, z); g.n.push(0, s, 0); g.u.push(x, z); } for (let j = 1; j < N - 1; j++) s > 0 ? g.i.push(o, o + j, o + j + 1) : g.i.push(o, o + j + 1, o + j); }
  let l = 0; for (let j = 0; j < N; j++) { const a = q[j], b = q[(j + 1) % N], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, o = g.p.length / 3; g.p.push(a[0], 0, a[1], b[0], 0, b[1], a[0], -h, a[1], b[0], -h, b[1]); for (let k = 0; k < 4; k++) g.n.push(nx, 0, nz); g.u.push(l, 0, l + d, 0, l, h, l + d, h); l += d; g.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  return g;
}
export function quad(a, b, c, d, nu = 1, nv = 1) { return grid(nu, nv, (u, v) => { const q = k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v; return [q(0), q(1), q(2)]; }); }   // corners counter-clockwise seen from the front
const icoC = {}; export function ico(d) {   // welded icosphere
  if (icoC[d]) return icoC[d]; const s = new THREE.IcosahedronGeometry(1, d).attributes.position, M = new Map(), g = { p: [], i: [] };
  for (let k = 0; k < s.count; k++) { const x = s.getX(k), y = s.getY(k), z = s.getZ(k), key = Math.round(x * 2e3) + ',' + Math.round(y * 2e3) + ',' + Math.round(z * 2e3); let j = M.get(key); if (j == null) { j = g.p.length / 3; M.set(key, j); g.p.push(x, y, z); } g.i.push(j); } return icoC[d] = g;
}
export function lump(d, fn) { const s = ico(d), g = { p: [], u: [], i: s.i, e: [] }; for (let k = 0; k < s.p.length; k += 3) { const q = fn(s.p[k], s.p[k + 1], s.p[k + 2]); g.e.push(q); g.p.push(q[0], q[1], q[2]); g.u.push(q[0], q[2]); } return normals(g); }
// ---------- merging ----------
const tc = new THREE.Color(), col = c => c == null ? [1, 1, 1] : Array.isArray(c) ? c : (tc.set(c), [tc.r, tc.g, tc.b]), nm = new THREE.Matrix3(), q0 = new V(), I4 = new THREE.Matrix4();
export class Kit {
  constructor(seed = 1) { this.L = []; this.m = I4; this.r = rng(seed); this.k = 1; }
  in(M, f) { const o = this.m; this.m = o.clone().multiply(M); f(this); this.m = o; return this; }   // build f's parts inside the frame M
  // mat: { l: surface layer, c: colour, r: roughness factor, m: metalness, f: tint(t, x, y, z, nx, ny, nz) in part space, fix: keep the uvs where they are }
  add(g, mat, M) { const T = M ? this.m.clone().multiply(M) : this.m.clone(); this.L.push({ g, mat, T, o: mat.fix ? [0, 0] : [this.r() * 9, this.r() * 9], j: 1 + (this.r() - .5) * (mat.j ?? .12) }); return this; }
  build(o = {}) {
    let nv = 0, ni = 0; for (const { g } of this.L) { nv += g.p.length / 3; ni += g.i.length; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), T = new Uint8Array(nv * 4), S = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let b = 0, bi = 0; const t = [0, 0, 0], g8 = x => Math.round(Math.sqrt(Math.min(1, Math.max(0, x))) * 255);
    for (const { g, mat, T: M, o: uo, j } of this.L) {
      const c = col(mat.c), n = g.p.length / 3, sf = mat.l | (mat.wet ? 32 : 0) | (mat.tide ? 64 : 0), ro = Math.min(255, Math.round((mat.r ?? 1) * 127)), me = Math.round((mat.m ?? 0) * 255), fl = M.determinant() < 0; nm.getNormalMatrix(M);
      for (let k = 0; k < n; k++) { const a = k * 3, q = (b + k) * 3, w = (b + k) * 4; q0.set(g.p[a], g.p[a + 1], g.p[a + 2]).applyMatrix4(M).toArray(P, q); q0.set(g.n[a], g.n[a + 1], g.n[a + 2]).applyMatrix3(nm).normalize().toArray(N, q); const sw = g.long && mat.l === 2 ? 1 : 0; U[(b + k) * 2 + sw] = g.u[k * 2] + uo[0]; U[(b + k) * 2 + 1 - sw] = g.u[k * 2 + 1] + uo[1];   // rust runs down a pipe, grain runs along a plank
       
        t[0] = c[0] * j; t[1] = c[1] * j; t[2] = c[2] * j; if (g.t) for (let h = 0; h < 3; h++) t[h] *= g.t[k]; if (mat.f) mat.f(t, g.p[a], g.p[a + 1], g.p[a + 2], g.n[a], g.n[a + 1], g.n[a + 2], k); if (o.f) o.f(t, P[q], P[q + 1], P[q + 2], N[q], N[q + 1], N[q + 2]); T[w] = g8(t[0]); T[w + 1] = g8(t[1]); T[w + 2] = g8(t[2]); T[w + 3] = 255; S[w] = sf; S[w + 1] = ro; S[w + 2] = me; S[w + 3] = 255; }
      for (let k = 0; k < g.i.length; k += 3) { I[bi++] = g.i[k] + b; I[bi++] = g.i[k + (fl ? 2 : 1)] + b; I[bi++] = g.i[k + (fl ? 1 : 2)] + b; } b += n;
    }
    this.L = []; if (o.ao) occlude(P, N, I, T, S, o.ao);
    if (o.glow) for (let k = 0; k < nv; k++) { let e = 0; for (const l of o.glow) { const x = l[0] - P[k * 3], y = l[1] - P[k * 3 + 1], z = l[2] - P[k * 3 + 2], d = x * x + y * y + z * z; if (d > 500) continue; e += Math.max(0, (N[k * 3] * x + N[k * 3 + 1] * y + N[k * 3 + 2] * z) / Math.sqrt(d) * .85 + .15) * 7 / (3 + d) * (1 - d / 500); } S[k * 4 + 3] = Math.round(Math.sqrt(Math.min(1, e)) * 255); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('aT', new THREE.BufferAttribute(T, 4, true)); G.setAttribute('aS', new THREE.BufferAttribute(S, 4)); G.setIndex(new THREE.BufferAttribute(I, 1)); G.computeBoundingSphere(); return G;
  }
}
// ---------- baked light ----------
const DIR = (() => { const L = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 26 * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y); L.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return L; })();
// Fills a voxel grid with the model, then looks around from every vertex: how much sky is hidden (T.a), and, with a lamp position, whether the lamp can be seen from here (S.w).
function occlude(P, N, I, T, S, { cell, dist, k = 1, lamp = null, skip = .2 }) {
  const st = Math.max(2, Math.round(dist / cell)), pad = st + 3, q = 1 / cell, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const X = Math.ceil((hi[0] - lo[0]) * q) + pad * 2, Y = Math.ceil((hi[1] - lo[1]) * q) + pad * 2, Z = Math.ceil((hi[2] - lo[2]) * q) + pad * 2, G = new Uint8Array(X * Y * Z), ox = lo[0] - pad * cell, oy = lo[1] - pad * cell, oz = lo[2] - pad * cell, id = (x, y, z) => (((y - oy) * q | 0) * Z + ((z - oz) * q | 0)) * X + ((x - ox) * q | 0);
  const len = (a, b) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]);
  for (let i = 0; i < I.length; i += 3) { let a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; const ab = len(a, b), bc = len(b, c), ca = len(c, a); if (ab >= bc && ab >= ca) [a, b, c] = [c, a, b]; else if (ca >= bc) [a, b, c] = [b, c, a];   // walk along the two shorter edges
    const nu = Math.min(500, Math.ceil(len(a, b) * q * 1.4)) || 1, nv = Math.min(500, Math.ceil(len(a, c) * q * 1.4)) || 1; for (let u = 0; u <= nu; u++) { const s = u / nu, m = Math.ceil((1 - s) * nv); for (let v = 0; v <= m; v++) { const t = Math.min(1 - s, v / nv), w = 1 - s - t; G[id(P[a] * w + P[b] * s + P[c] * t, P[a + 1] * w + P[b + 1] * s + P[c + 1] * t, P[a + 2] * w + P[b + 2] * s + P[c + 2] * t)] = 1; } } }
  const J = new Int32Array(DIR.length * st), M = new Map(); DIR.forEach((d, n) => { for (let s = 0; s < st; s++) J[n * st + s] = (Math.round(d[1] * (s + 1)) * Z + Math.round(d[2] * (s + 1))) * X + Math.round(d[0] * (s + 1)); });
  for (let v = 0; v < P.length / 3; v++) {
    const a = v * 3, nx = N[a], ny = N[a + 1], nz = N[a + 2], x = P[a] + nx * cell * 1.5, y = P[a + 1] + ny * cell * 1.5, z = P[a + 2] + nz * cell * 1.5, b = id(x, y, z), key = b * 343 + Math.round(nx * 3 + 3) * 49 + Math.round(ny * 3 + 3) * 7 + Math.round(nz * 3 + 3); let R = M.get(key);
    if (R === undefined) { let o = 0, w = 0; for (let n = 0; n < DIR.length; n++) { const d = DIR[n], c = d[0] * nx + d[1] * ny + d[2] * nz; if (c < .12) continue; w += c; for (let s = 0, j = n * st; s < st; s++) if (G[b + J[j + s]]) { o += c * (1 - s / st); break; } }
      M.set(key, R = Math.max(0, 1 - k * o / w) * 255); }
    T[v * 4 + 3] = R; if (!lamp) continue;
    let L = 0; for (let h = 0; h < 5; h++) { const tx = lamp[0] + Math.cos(h * 1.26) * .1 - x, ty = lamp[1] + (h - 2) * .07 - y, tz = lamp[2] + Math.sin(h * 1.26) * .1 - z, l = Math.hypot(tx, ty, tz), n = (l - skip) * q * 1.2 | 0; let f = 51; for (let s = 0; s < n; s++) { const e = s / (q * 1.2) / l, i = id(x + tx * e, y + ty * e, z + tz * e); if (G[i]) { f = 0; break; } } L += f; } S[v * 4 + 3] = L;
  }
}
