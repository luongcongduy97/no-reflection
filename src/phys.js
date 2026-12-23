// Mechanics of the things that float, hang and flutter. Weights are divided out: every force below is already an acceleration.
import * as THREE from 'three';
import { cl } from './util.js';
import { sea, WIND } from './sea.js';
const G = 9.81, W = {}, R = {};
const PASS = 1 / 90, passes = dt => Math.max(1, Math.ceil(dt / PASS - 1e-6));
// ---------- a boat ----------
// Fifteen columns of water under the hull. Each one carries as much as it is deep, so the boat finds its own level, rides up a swell late,
// overshoots, pitches over crests and rolls in a cross sea. A column that meets the water fast slams.
export class Hull {
  constructor({ len = 5.6, beam = 2.1, draft = .42 } = {}) {
    this.draft = draft; this.C = []; for (const [z, b, k] of [[-.42, .42, .6], [-.22, .86, 1], [0, 1, 1.1], [.22, .98, 1.1], [.41, .9, 1]]) for (const x of [-.35, 0, .35]) this.C.push({ x: x * b * beam, z: z * len, k, side: x !== 0, q: draft, h: 0, r: 0 });
    let s = 0, m = 0; for (const c of this.C) s += c.k; for (const c of this.C) { c.k /= s; m += c.k * c.z; } for (const c of this.C) c.z -= m; this.off = m; this.reset();
  }
  reset() { this.y = this.vy = this.pit = this.rol = this.wp = this.wr = 0; this.slam = 0; this.slamX = this.slamZ = 0; this.cold = true; }
  // x, z, h: place and heading. trim, lean: turning pushes from the engine, the planing hull and the helm. wake: the simulated patch, for boats that other boats can rock
  update(dt, x, z, h, { trim = 0, lean = 0, wake = null } = {}) {
    const s = Math.sin(h), c = Math.cos(h), n = passes(dt), e = dt / n, D = this.draft; this.slam = 0;
    for (const q of this.C) { q.wx = x + q.x * c - q.z * s; q.wz = z + q.x * s + q.z * c; let H = sea.look(q.wx, q.wz, W, 1).h; if (wake) H += wake.at(q.wx, q.wz, R).h; q.r = this.cold ? 0 : cl((H - q.h) / dt, -4, 4); q.h0 = this.cold ? H : q.h; q.h = H; }
    if (this.cold) { let m = 0; for (const q of this.C) m += q.h * q.k; this.y = m; this.cold = false; }
    for (let i = 1; i <= n; i++) {
      let F = 0, P = 0, Q = 0; const k = i / n;
      for (const q of this.C) {
        const d = q.h0 + (q.h - q.h0) * k - (this.y + this.rol * q.x - this.pit * q.z) + D, f = cl(d / D, 0, 2.6), v = q.r - (this.vy + this.wr * q.x - this.wp * q.z);   // v: how fast the water comes up at this column
        let a = G * f * (1 + .2 * Math.max(0, f - 1)); if (d > 0) { if (!q.side) a += 15 * v; if (v > 1.5 && q.z < 0 && f < .8) { const w = (v - 1.5) * (v - 1.5) * 9; a += w; if (v > this.slam) { this.slam = v; this.slamX = q.wx; this.slamZ = q.wz; } } }
        F += a * q.k; P -= q.z * a * q.k; Q += q.x * a * q.k;
      }
      this.vy += (F - G) / 2 * e; this.wp += (P / 3.7 + trim - (.7 + 1.2 * Math.abs(this.wp)) * this.wp) * e; this.wr += (Q / .66 - 5.2 * this.rol + lean - (.75 + 1.6 * Math.abs(this.wr)) * this.wr) * e;
      this.y += this.vy * e; this.pit = cl(this.pit + this.wp * e, -.6, .6); this.rol = cl(this.rol + this.wr * e, -.7, .7);
    }
  }
}
// ---------- the helm ----------
// B: x z place, h heading, v speed ahead, s speed sideways, w rate of turn, helm. The keel resists sideways motion but not at once, so a fast boat skids a little through a turn.
export function sail(B, dt, { drive, steer, top = 7, auto = false, slope }) {
  const drag = v => { const q = v / 7; return 3.3 * (.42 * q + .58 * q * Math.abs(q)); }, sh = Math.sin(B.h), ch = Math.cos(B.h), want = drive >= 0 ? drive * top : drive * 2.6;
  let T = auto ? cl(drag(want) + (want - B.v) * 1.6, -1.6, 3.3) : drive >= 0 ? 3.3 * drive * (1.25 - .25 * cl(B.v / 7)) : drag(want) * (B.v > 0 ? 2.2 : 1); if (!drive) T -= .24 * B.v;   // a stopped propeller is a brake
  const up = slope ? slope.x * sh - slope.y * ch : 0; B.thr = T; B.helm += (steer - B.helm) * (1 - Math.exp(-6 * dt));
  const wash = Math.max(0, T) / 3.3, goal = B.helm * (.22 + .48 * cl(Math.abs(B.v) / 6) + .10 * wash) * (B.v < -.3 ? -1 : 1); B.w += ((goal - B.w) * 2.9 + (slope ? (slope.x * ch + slope.y * sh) * -.35 : 0)) * dt;
  const dv = T - drag(B.v) - up * G * .45 + B.w * B.s * .6, ds = -B.w * B.v - B.s * (2.8 + 1.2 * Math.abs(B.s)); B.v += dv * dt; B.s += ds * dt; B.acc = dv; B.h += B.w * dt;
  B.x += (sh * B.v + ch * B.s) * dt; B.z += (-ch * B.v + sh * B.s) * dt;
}
// The hull as three circles against a round obstacle. Gives back how hard they met; the blow turns the boat around the point it hit, and a bow that keeps pushing slides off to one side instead of sticking.
const BODY = [[-1.95, .62], [-.1, 1.0], [1.8, .92]];
export function collide(B, dt, x, z, r, give = 0) {
  const s = Math.sin(B.h), c = Math.cos(B.h), far = r + 3.2; if ((B.x - x) ** 2 + (B.z - z) ** 2 > far * far) return 0; let hit = 0;
  for (const [l, q] of BODY) {
    const px = -l * s, pz = l * c, dx = B.x + px - x, dz = B.z + pz - z, d = Math.hypot(dx, dz) || .01, o = r + q - d; if (o <= 0) continue; const nx = dx / d, nz = dz / d, m = 1 - give;
    B.x += nx * o * m; B.z += nz * o * m; if (l < 0 && B.thr > 0) B.w += (c * nx + s * nz >= 0 ? 2.4 : -2.4) * dt * m; let vx = s * B.v + c * B.s - B.w * pz, vz = -c * B.v + s * B.s + B.w * px; const vn = vx * nx + vz * nz; B.nx = nx; B.nz = nz; B.px = B.x + px - nx * q; B.pz = B.z + pz - nz * q; if (vn >= 0) continue;
    const arm = px * nz - pz * nx, j = -(1.18 * vn) / (1 + arm * arm / 2.6) * m, tx = -nz, tz = nx, vt = vx * tx + vz * tz, f = -cl(vt, -.12 * j, .12 * j) * m, ix = nx * j + tx * f, iz = nz * j + tz * f; hit = Math.max(hit, -vn);
    B.v += s * ix - c * iz; B.s += c * ix + s * iz; B.w += cl((px * iz - pz * ix) / 2.6, -.9, .9);
  }
  return hit;
}
// ---------- a bell buoy ----------
// It heaves and leans on springs of water, is held by its chain, and carries a bell with a loose clapper. The bell only sounds when the clapper strikes it.
export class Bob {
  constructor(seed) { this.y = this.vy = this.ax = this.az = this.wx = this.wz = this.ox = this.oz = this.ux = this.uz = this.cx = this.cz = this.vx = this.vz = 0; this.ring = 0; this.last = 9; this.seed = seed * 2.4; }
  knock(nx, nz, v) { this.ux -= nx * v * .8; this.uz -= nz * v * .8; this.wx += nz * v * .22; this.wz -= nx * v * .22; }
  update(dt, x, z, t, wake) {
    sea.look(x, z, W); let H = W.h, sx = W.x, sz = W.y; wake.at(x, z, R); H += R.h; sx += R.x * .8; sz += R.y * .8; const n = passes(dt), e = dt / n; this.ring = 0; this.last += dt; const j = this.seed;
    const gx = -sz + .018 * Math.sin(t * 1.13 + j), gz = sx + .018 * Math.sin(t * .87 + j * 1.7);    // where the water would like it to lean
    for (let i = 0; i < n; i++) {
      const ay = 7.8 * (H - this.y) - 1.5 * this.vy; this.vy += ay * e; this.y += this.vy * e;
      const ax = 7.6 * (gx * 1.1 - this.ax) - 1.5 * this.wx, az = 7.6 * (gz * 1.1 - this.az) - 1.5 * this.wz; this.wx += ax * e; this.wz += az * e; this.ax += this.wx * e; this.az += this.wz * e;
      this.ux += (1.1 * (W.dx * .8 - this.ox) - 1.0 * this.ux) * e; this.uz += (1.1 * (W.dz * .8 - this.oz) - 1.0 * this.uz) * e; this.ox += this.ux * e; this.oz += this.uz * e;
      // clapper: a pendulum .45 m long, measured from the axis of the bell; it feels the bell's own turning
      const g = (G + ay) / .45; this.vx += (-g * (this.cx + this.ax) - ax * 3.2 - .5 * this.vx) * e; this.vz += (-g * (this.cz + this.az) - az * 3.2 - .5 * this.vz) * e; this.cx += this.vx * e; this.cz += this.vz * e;
      const r = Math.hypot(this.cx, this.cz); if (r > .1) { const a = this.cx / r, b = this.cz / r, v = this.vx * a + this.vz * b; this.cx = a * .1; this.cz = b * .1; if (v > 0) { this.vx -= a * v * 1.45; this.vz -= b * v * 1.45; if (v > .13 && this.last > .8) { this.ring = Math.max(this.ring, v); this.last = 0; } } }
    }
  }
}
// ---------- a lantern on a chain ----------
// Two weights on two rigid links hang from a point that the boat throws about. o: the boat's group, P: hook, a b: length of the chain and of the lantern
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), qi = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
export class Swing {
  constructor(P, a, b) { this.P = P; this.a = a; this.b = b; this.n = [0, 1].map(() => ({ p: new THREE.Vector3(), o: new THREE.Vector3() })); this.h = new THREE.Vector3(); this.cold = true; this.d1 = new THREE.Quaternion(); this.d2 = new THREE.Quaternion(); }
  update(dt, M, q, calm = 0, wind = 0, t = 0) {   // M: the boat's world matrix, q: its rotation
    v0.copy(this.P).applyMatrix4(M); const [A, B] = this.n; if (this.cold || v0.distanceToSquared(this.h) > 9) { this.h.copy(v0); A.p.copy(v0).y -= this.a; A.o.copy(A.p); B.p.copy(A.p).y -= this.b; B.o.copy(B.p); this.cold = false; }
    const n = passes(dt), e = dt / n, k = Math.exp(-(1.7 + calm * 7) * e), wx = WIND[0] * wind * (.6 + .4 * Math.sin(t * 1.7)), wz = WIND[1] * wind * (.6 + .4 * Math.sin(t * 1.7)); v1.copy(this.h); this.h.copy(v0); const j = (1 - k) / n, ux = (v0.x - v1.x) * j, uy = (v0.y - v1.y) * j, uz = (v0.z - v1.z) * j;   // the air slows the swing, the boat carries it along
    for (let i = 1; i <= n; i++) {
      v2.lerpVectors(v1, this.h, i / n);
      for (const c of this.n) { const { p, o } = c, x = p.x, y = p.y, z = p.z; p.x += (p.x - o.x) * k + ux + wx * e * e; p.y += (p.y - o.y) * k + uy - G * e * e; p.z += (p.z - o.z) * k + uz + wz * e * e; o.set(x, y, z); }
      for (let r = 0; r < 4; r++) { pull(v2, A.p, this.a, 0); pull(A.p, B.p, this.b, .85); } pull(v2, A.p, this.a, 0); pull(A.p, B.p, this.b, 0);
    }
    qi.copy(q).invert(); this.d1.setFromUnitVectors(DOWN, v1.copy(A.p).sub(this.h).applyQuaternion(qi).normalize()); this.d2.setFromUnitVectors(DOWN, v1.copy(B.p).sub(A.p).applyQuaternion(qi).normalize());
  }
}
function pull(a, b, l, k) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1e-6, f = (d - l) / d; a.x += x * f * k; a.y += y * f * k; a.z += z * f * k; b.x -= x * f * (1 - k); b.y -= y * f * (1 - k); b.z -= z * f * (1 - k); }
// ---------- a pennant ----------
// Cloth made of points and threads, held along its left edge, pushed by the wind over the deck. rest(u, v): its shape as cut, in the boat's own space
export class Flag {
  constructor(geo, nu, nv, w, h) { this.g = geo; this.W = nu + 1; this.H = nv + 1; this.w = w; const p = geo.attributes.position, N = this.N = p.count; this.pin = Float32Array.from(p.array); this.p = new Float32Array(N * 3); this.o = new Float32Array(N * 3); this.cold = true; this.L = [];
    const link = (a, b) => { const d = Math.hypot(this.pin[a * 3] - this.pin[b * 3], this.pin[a * 3 + 1] - this.pin[b * 3 + 1], this.pin[a * 3 + 2] - this.pin[b * 3 + 2]); this.L.push([a * 3, b * 3, d]); };
    for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) { const a = j * this.W + i; if (i < nu) link(a, a + 1); if (j < nv) link(a, a + this.W); if (i < nu && j < nv) { link(a, a + this.W + 1); link(a + 1, a + this.W); } } p.setUsage(THREE.DynamicDrawUsage); geo.attributes.normal.setUsage(THREE.DynamicDrawUsage); }
  update(dt, M, Mi, wx, wz, t) {
    const { p, o, pin, W, N } = this, n = Math.min(3, passes(dt)), e = dt / n, k = Math.exp(-1.4 * e), f = v0; for (let i = 0; i < N; i++) if (this.cold || i % W === 0) { f.fromArray(pin, i * 3).applyMatrix4(M); if (this.cold || (i === 0 && Math.abs(f.x - p[0]) + Math.abs(f.z - p[2]) > 3)) this.jump = true; }
    if (this.cold || this.jump) { for (let i = 0; i < N; i++) f.fromArray(pin, i * 3).applyMatrix4(M).toArray(p, i * 3); o.set(p); this.cold = this.jump = false; }
    for (let s = 0; s < n; s++) {
      for (let j = 0; j < this.H; j++) for (let i = 0; i < W; i++) { const a = (j * W + i) * 3; if (!i) { f.fromArray(pin, a).applyMatrix4(M).toArray(p, a); o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2]; continue; }
        const x = p[a], y = p[a + 1], z = p[a + 2], b = 9 * t - i * .95 + j * .35, g = 1 + .35 * Math.sin(t * 2.1 + i * .3), sp = Math.hypot(wx, wz), fl = Math.sin(b) * sp * 1.5; p[a] += (x - o[a]) * k + (wx * 3.1 * g - wz / (sp + .1) * fl) * e * e; p[a + 1] += (y - o[a + 1]) * k + (Math.sin(b * .7) * sp * .5 - G * .55) * e * e; p[a + 2] += (z - o[a + 2]) * k + (wz * 3.1 * g + wx / (sp + .1) * fl) * e * e; o[a] = x; o[a + 1] = y; o[a + 2] = z; }
      for (let r = 0; r < 5; r++) for (const [a, b, d] of this.L) { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, q = (l - d) / l, A = a % (W * 3) === 0 ? 0 : b % (W * 3) === 0 ? 1 : .5, B = a % (W * 3) === 0 ? (b % (W * 3) === 0 ? 0 : 1) : b % (W * 3) === 0 ? 0 : .5; p[a] += x * q * A; p[a + 1] += y * q * A; p[a + 2] += z * q * A; p[b] -= x * q * B; p[b + 1] -= y * q * B; p[b + 2] -= z * q * B; }
    }
    const P = this.g.attributes.position; for (let i = 0; i < N; i++) f.fromArray(p, i * 3).applyMatrix4(Mi).toArray(P.array, i * 3); P.needsUpdate = true; this.g.computeVertexNormals();
  }
}
