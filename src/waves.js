// The water around the boat, simulated. A patch of sea (128 x 128 cells of half a metre) carries the height and the velocity potential
// of deep water waves. Each step moves every wavelength at its own true speed (w^2 = g k), so whatever pushes on the surface makes the
// waves it would really make: rings from a buoy, and from a moving hull the V of a ship's wake. Nothing about its shape is drawn by hand.
// The patch wraps around like a tile and stays fixed to the world; a soft border that travels with the boat swallows waves before they wrap.
export const GN = 128, GL = 64;                                     // cells a side, metres a side
const N = GN, M = N - 1, DX = GL / N, G = 9.81, LOG = Math.log2(N);
const cosT = new Float32Array(N / 2), sinT = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) { cosT[i] = Math.cos(i / N * Math.PI * 2); sinT[i] = Math.sin(i / N * Math.PI * 2); }
const rev = new Uint16Array(N); for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < LOG; b++) if (i >> b & 1) r |= 1 << (LOG - 1 - b); rev[i] = r; }
// In-place transforms without reordering: forward leaves the spectrum bit-reversed, back expects it that way. Columns are done a whole row at a time.
function forward(re, im) {
  for (let h = N >> 1, s = 1; h; h >>= 1, s <<= 1) for (let a = 0; a < N; a += h * 2) for (let j = 0; j < h; j++) {
    const c = cosT[j * s], d = -sinT[j * s]; for (let p = (a + j) * N, q = p + h * N, e = p + N; p < e; p++, q++) { const xr = re[p] - re[q], xi = im[p] - im[q]; re[p] += re[q]; im[p] += im[q]; re[q] = xr * c - xi * d; im[q] = xr * d + xi * c; } }
  for (let y = 0; y < N * N; y += N) for (let h = N >> 1, s = 1; h; h >>= 1, s <<= 1) for (let j = 0; j < h; j++) {
    const c = cosT[j * s], d = -sinT[j * s]; for (let p = y + j, e = y + N; p < e; p += h * 2) { const q = p + h, xr = re[p] - re[q], xi = im[p] - im[q]; re[p] += re[q]; im[p] += im[q]; re[q] = xr * c - xi * d; im[q] = xr * d + xi * c; } }
}
function back(re, im) {
  for (let y = 0; y < N * N; y += N) for (let h = 1, s = N >> 1; h < N; h <<= 1, s >>= 1) for (let j = 0; j < h; j++) {
    const c = cosT[j * s], d = sinT[j * s]; for (let p = y + j, e = y + N; p < e; p += h * 2) { const q = p + h, xr = re[q] * c - im[q] * d, xi = re[q] * d + im[q] * c; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; } }
  for (let h = 1, s = N >> 1; h < N; h <<= 1, s >>= 1) for (let a = 0; a < N; a += h * 2) for (let j = 0; j < h; j++) {
    const c = cosT[j * s], d = sinT[j * s]; for (let p = (a + j) * N, q = p + h * N, e = p + N; p < e; p++, q++) { const xr = re[q] * c - im[q] * d, xi = re[q] * d + im[q] * c; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; } }
}
export class Waves {
  constructor() {
    const S = N * N; this.h = new Float32Array(S); this.p = new Float32Array(S); this.foam = new Float32Array(S); this.f2 = new Float32Array(S); this.cx = this.cz = 0; this.live = 0;
    this.K = new Float32Array(S); this.D = new Float32Array(S); this.neg = new Uint16Array(S);   // |k|, loss at high k and the place of -k, all in bit-reversed order
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = rev[x], v = rev[y], a = u > N / 2 ? u - N : u, b = v > N / 2 ? v - N : v, k = Math.hypot(a, b) * Math.PI * 2 / GL, i = y * N + x; this.K[i] = k; this.D[i] = .06 + .010 * k * k + .55 * Math.pow(k * DX / Math.PI, 6); this.neg[i] = rev[N - v & M] * N + rev[N - u & M]; }
    this.c = new Float32Array(S); this.a = new Float32Array(S); this.b = new Float32Array(S); this.dt = 0; this.edge = new Float32Array(N * 2); this.seen = new Float32Array(S); this.hulls = [];
  }
  clear() { this.h.fill(0); this.p.fill(0); this.foam.fill(0); this.live = 0; }
  // f(weight, index, dx, dz) for the cells within r of a world point
  cells(x, z, r, f) { const X = Math.floor((x - r) / DX), Xe = Math.ceil((x + r) / DX), Z = Math.floor((z - r) / DX), Ze = Math.ceil((z + r) / DX); for (let j = Z; j <= Ze; j++) for (let i = X; i <= Xe; i++) { const dx = i * DX - x, dz = j * DX - z, d = (dx * dx + dz * dz) / (r * r); if (d < 1) f((1 - d) * (1 - d), (j & M) * N + (i & M), dx, dz); } }
  inside(x, z, m = 5) { return Math.abs(x - this.cx) < GL / 2 - m && Math.abs(z - this.cz) < GL / 2 - m; }
  press(x, z, r, d) { if (!this.inside(x, z)) return; const k = d * G; this.cells(x, z, r, (w, i) => { this.p[i] -= k * w; }); this.live = 1; }     // weight on the water for d metre-seconds
  drop(x, z, r, d) { if (!this.inside(x, z)) return; this.cells(x, z, r, (w, i) => { this.h[i] += d * w; }); this.live = 1; }                      // push the surface up or down by d
  froth(x, z, r, d) { if (!this.inside(x, z)) return; this.cells(x, z, r, (w, i) => { this.foam[i] = Math.min(1.4, this.foam[i] + d * w); }); this.live = 1; }
  // a hull: a long soft weight. c, s: cosine and sine of the heading (0 looks along -z), hl, hb: half length and half beam
  hull(x, z, c, s, hl, hb, d) { if (!this.inside(x, z)) return; const R = hl + .6, k = d * G, p = this.p; this.cells(x, z, R, (w, i, dx, dz) => { const u = (dx * s - dz * c) / hl, v = (dx * c + dz * s) / hb, a = 1 - u * u, b = 1 - v * v; if (a > 0 && b > 0) p[i] -= k * Math.sqrt(a) * b; }); this.hulls.push([x, z, c, s, hl + .75, hb + .85]); this.live = 1; }
  at(x, z, o) {   // height and slope at a world point, 0 outside the patch
    const f = this.fade(x, z); if (!f || !this.live) { o.h = o.x = o.y = 0; return o; } const X = x / DX, Z = z / DX, i = Math.floor(X), j = Math.floor(Z), a = X - i, b = Z - j, h = this.h, A = h[(j & M) * N + (i & M)], B = h[(j & M) * N + (i + 1 & M)], C = h[(j + 1 & M) * N + (i & M)], D = h[(j + 1 & M) * N + (i + 1 & M)];
    o.h = f * ((A + (B - A) * a) * (1 - b) + (C + (D - C) * a) * b); o.x = f * ((B - A) * (1 - b) + (D - C) * b) / DX; o.y = f * ((C - A) * (1 - a) + (D - B) * a) / DX; return o; }
  fade(x, z) { const d = GL / 2 - Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz)), t = Math.min(1, Math.max(0, (d - 1) / 6)); return t * t * (3 - 2 * t); }
  step(dt, cx, cz, stones) {
    if (Math.hypot(cx - this.cx, cz - this.cz) > 24) this.clear(); this.cx = cx; this.cz = cz; if (!this.live) return;
    const { h, p, K, D, neg, c, a, b, edge: E, foam: F, f2 } = this, S = N * N;
    if (Math.abs(dt - this.dt) > 1e-5) { this.dt = dt; for (let i = 0; i < S; i++) { const k = K[i], w = Math.sqrt(G * k), l = Math.exp(-D[i] * dt) / S, s = Math.sin(w * dt), A = k ? k / w * s : 0, B = k ? G / w * s : G * dt; c[i] = Math.cos(w * dt) * l; a[i] = (A + B) / 2 * l; b[i] = (B - A) / 2 * l; } }
    for (let i = 0; i < N; i++) for (const [o, q] of [[0, cx], [N, cz]]) { let d = i * DX - q; d = GL / 2 - Math.abs(d - Math.round(d / GL) * GL); const t = Math.max(0, 1 - d / 7); E[o + i] = Math.exp(-9 * t * t * dt); if (d < DX) E[o + i] = 0; }
    for (let y = 0, i = 0; y < N; y++) { const e = E[N + y]; for (let x = 0; x < N; x++, i++) { const m = e * E[x]; h[i] *= m; p[i] *= m; F[i] *= m; } }
    if (stones) for (const [x, z, r] of stones) this.cells(x, z, r, (w, i) => { const m = w > .06 ? 0 : 1 - w * 10; h[i] *= m; p[i] *= m; F[i] *= m; });   // waves break against rock instead of passing through
    forward(h, p);
    // height and potential travel as the real and imaginary part of one signal, so a single transform does for both
    for (let i = 0; i < S; i++) { const j = neg[i]; if (j < i) continue; const r = h[i], q = p[i], u = h[j], v = p[j]; h[i] = c[i] * r + a[i] * q - b[i] * v; p[i] = c[i] * q - a[i] * r - b[i] * u; if (j !== i) { h[j] = c[i] * u + a[i] * v - b[i] * q; p[j] = c[i] * v - a[i] * u - b[i] * r; } }
    back(h, p);
    // foam spreads a little and dies; thick foam lasts longer than a thin film
    const kd = Math.min(.2, .35 * dt), fall = Math.exp(-.17 * dt), th = .012 * dt; let mx = 0;
    for (let y = 0; y < N; y++) { const o = y * N, up = (y - 1 & M) * N, dn = (y + 1 & M) * N; for (let x = 0; x < N; x++) { const i = o + x, f = F[i], q = f + (F[o + (x - 1 & M)] + F[o + (x + 1 & M)] + F[up + x] + F[dn + x] - 4 * f) * kd; f2[i] = Math.max(0, q * fall - th); const e = Math.abs(h[i]) + f2[i]; if (e > mx) mx = e; } }
    this.foam = f2; this.f2 = F; if (mx < .0008) this.clear();
    if (this.hulls.length > 6) this.hulls.splice(0, this.hulls.length - 6);
  }
  pack(out, half) {   // height, foam and slopes for the graphics card, as half floats
    // the hollow a hull presses into the water is filled by the hull itself, so it is evened out before anyone sees it
    const { seen: h, foam: F } = this, g = .5 / DX; h.set(this.h); for (const [x, z, c, s, hl, hb] of this.hulls) this.cells(x, z, hl, (w, i, dx, dz) => { const u = (dx * s - dz * c) / hl, v = (dx * c + dz * s) / hb, a = Math.min(1, Math.max(0, (1 - u * u - v * v) * 1.8)); h[i] += (Math.max(h[i], -.03) - h[i]) * a; }); this.hulls.length = 0;
    for (let y = 0; y < N; y++) { const o = y * N, up = (y - 1 & M) * N, dn = (y + 1 & M) * N; for (let x = 0; x < N; x++) { const i = o + x, k = i * 4; out[k] = half(h[i]); out[k + 1] = half(F[i]); out[k + 2] = half((h[o + (x + 1 & M)] - h[o + (x - 1 & M)]) * g); out[k + 3] = half((h[dn + x] - h[up + x]) * g); } }
  }
}
