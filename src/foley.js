// The sounds themselves, computed once while the first screen is on show. Nothing is recorded: water is made of single air bubbles, wood and metal of the tones they ring with,
// creaks of a surface that sticks and slips. What makes them pleasant up close is kept in mind throughout: dark and soft, many small details, slow repeating motion, and a different sound in each ear.
// This function must not use anything from outside itself: its source text is what runs in the worker.
export function foley() {
  const TAU = Math.PI * 2, SR = 48000, LO = 24000; let sr = LO, r = Math.random;   // most of it is dark enough for half the rate, which also halves the memory
  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ri = (a, b) => a + (b - a) * r(), rl = (a, b) => a * Math.pow(b / a, r()), sg = () => r() < .5 ? -1 : 1;
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const buf = (s, c = 2) => Array.from({ length: c }, () => new Float32Array(Math.round(s * sr)));
  // ---------- one ear ----------
  // A round head (Woodworth's delay, Brown and Duda's shadow filter). For a single tone the filter is just a gain. az: 0 ahead, positive to the right. dist: metres; very near things are much louder in the near ear.
  const ear = (f, az, dist, side) => {
    const a = .0875, th = Math.acos(cl(Math.sin(az) * side, -1, 1)), q = 1.05 + .95 * Math.cos(Math.min(th * 1.2, Math.PI)), w = TAU * f * a / 686, d = th < Math.PI / 2 ? -a * Math.cos(th) : a * (th - Math.PI / 2);
    return [Math.sqrt((q * q * w * w + 1) / (w * w + 1)) * Math.max(dist, .2) / (Math.max(dist, .2) + d), (d + a) / 343];
  };
  // ---------- one tone that dies away ----------
  // f: Hz, d: decay per second, rise: how fast the pitch climbs, att: seconds to full strength. In a loop the tail wraps around, so there is no seam.
  const ping = (o, t, f, d, a, { rise = 0, att = .0006, az = 0, dist = 1, loop = false } = {}) => {
    if (f > sr * .44) return; const n = o[0].length, N = Math.min(6.4 / d * sr, loop ? n * .95 : n) | 0, at = Math.max(1, att * sr), k = Math.exp(-d / sr), w = TAU * f / sr, u = .5 * rise / sr;
    for (let c = 0; c < o.length; c++) {
      const e = o.length > 1 ? ear(f, az, dist, c ? 1 : -1) : [1, 0], s = (t + e[1]) * sr, i0 = Math.ceil(s), x = o[c]; let g = a * e[0], p = i0 - s;
      for (let i = 0; i < N; i++, p++) { let j = i0 + i; if (j >= n) { if (!loop) break; j %= n; } if (j >= 0) x[j] += g * (i < at ? .5 - .5 * Math.cos(Math.PI * i / at) : 1) * Math.sin(w * p * (1 + u * p)); g *= k; }
    }
  };
  // ---------- one bubble ----------
  // Air shut in water rings at a pitch set by its size (Minnaert), dies away through heat and sound, and climbs in pitch as it nears the surface (van den Doel). R: radius in millimetres
  const bubble = (o, t, R, a, p = {}) => { const m = R / 1000, d = .13 / m + .0072 * Math.pow(m, -1.5); ping(o, t, 3 / m, d, a, { att: Math.min(.004, .35 / d), ...p, rise: (p.xi ?? .05) * d }); };
  // ---------- noise and filters ----------
  const white = n => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; };
  const pink = (n, loop) => { const x = white(n); let a = 0, b = 0, c = 0; for (let p = loop ? 0 : 1; p < 2; p++) for (let i = 0; i < n; i++) { const w = x[i]; a = .99765 * a + w * .0990460; b = .96300 * b + w * .2965164; c = .57000 * c + w * 1.0526913; if (p) x[i] = (a + b + c + w * .1848) * .25; } return x; };
  // f may be a number or a function of time. A loop is run through twice, so that the filter starts in the state it will end in.
  const filt = (x, type, f, q = .707, loop = false) => {
    const n = x.length, dyn = typeof f === 'function'; let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const set = F => { const w = TAU * cl(F, 15, sr * .46) / sr, c = Math.cos(w), s = Math.sin(w) / (2 * q), k = 1 / (1 + s); a1 = -2 * c * k; a2 = (1 - s) * k; if (type === 'lp') { b1 = (1 - c) * k; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c) * k; b0 = b2 = -b1 / 2; } else { b0 = s * k; b1 = 0; b2 = -b0; } }; if (!dyn) set(f);
    for (let p = loop ? 0 : 1; p < 2; p++) for (let i = 0; i < n; i++) { if (dyn && !(i & 63)) set(f(i / sr)); const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; if (p) x[i] = y; } return x;
  };
  const add = (o, x, g = 1, at = 0) => { const n = o.length, s = at * sr | 0, dyn = typeof g === 'function'; let k = dyn ? 0 : g; for (let i = 0; i < x.length && i + s < n; i++) { if (dyn && !(i & 15)) k = g(i / sr); o[i + s] += x[i] * k; } };
  const shape = (x, g) => { let a = g(0); for (let i = 0; i < x.length; i += 32) { const b = g((i + 32) / sr), k = (b - a) / 32; for (let j = 0; j < 32 && i + j < x.length; j++) x[i + j] *= a + k * j; a = b; } return x; };
  // things that ring when pushed: x is the force, each mode is [Hz, decay per second, strength]
  const ring = (x, M, o, g = 1) => { for (const [f, d, a] of M) { if (f > sr * .44) continue; const R = Math.exp(-d / sr), w = TAU * f / sr, c1 = 2 * R * Math.cos(w), c2 = R * R, k = a * g * Math.sin(w); let y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const y = k * x[i] + c1 * y1 - c2 * y2; y2 = y1; y1 = y; o[i] += y; } } };
  const push = (x, t, ms, a) => { const n = Math.max(2, ms * sr / 1000 | 0), s = t * sr | 0; for (let i = 0; i < n && s + i < x.length; i++) x[s + i] += a * (1 - Math.cos(TAU * i / n)) / n; };   // a soft knock: the longer the contact, the duller the sound
  const pulse = (t, up, k) => t < 0 ? 0 : t < up ? Math.sin(t / up * Math.PI / 2) ** 2 : Math.exp(-(t - up) * k);
  const peak = (o, v) => { let m = 1e-9; for (const x of o) for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); for (const x of o) for (let i = 0; i < x.length; i++) x[i] *= v / m; return o; };
  const rms = (o, v) => { let m = 1e-12, n = 0; for (const x of o) { for (let i = 0; i < x.length; i++) m += x[i] * x[i]; n += x.length; } const k = v / Math.sqrt(m / n); for (const x of o) for (let i = 0; i < x.length; i++) x[i] *= k; return o; };
  const ends = (o, a = .002, b = .03) => { for (const x of o) { const n = x.length, A = a * sr | 0, B = Math.min(n, b * sr | 0); for (let i = 0; i < A; i++) x[i] *= i / A; for (let i = 0; i < B; i++) x[n - 1 - i] *= i / B; } return o; };
  const soft = (o, f, loop) => { for (const x of o) filt(x, 'lp', f, .6, loop); return o; };
  // slow drift that comes back to where it began: whole cycles per loop
  const drift = (L, lo, hi, m = 5) => { const c = Array.from({ length: m }, () => [Math.round(ri(lo, hi)) * TAU / L, r() * TAU, ri(.5, 1)]), s = c.reduce((a, b) => a + b[2], 0) * .62; return t => cl(c.reduce((a, b) => a + b[2] * Math.sin(b[0] * t + b[1]), 0) / s, -1, 1); };
  // waves one after another, evenly but never quite: [time, strength, direction]
  const train = (L, T, j = .16) => { const n = Math.max(1, Math.round(L / T)); return Array.from({ length: n }, (_, i) => [(i + .5 + ri(-j, j)) * L / n, ri(.6, 1), ri(-1, 1)]); };
  const swell = (W, L, up, k, off = 0, side = 0) => { const n = Math.ceil(L * 100), T = new Float32Array(n + 1); for (let i = 0; i <= n; i++) for (const [t, a, p] of W) { const u = ((i % n) / 100 - t + off + side * p * .3 + 3 * L) % L; T[i] += a * (1 + side * p * .45) * pulse(u, up, k); } return t => { const q = (t % L) * 100, i = q | 0; return T[i] + (T[Math.min(n, i + 1)] - T[i]) * (q - i); }; };

  const HULL = [[72, 17, 1], [113, 20, .8], [164, 25, .62], [228, 30, .46], [309, 40, .34], [421, 52, .22], [588, 75, .13], [812, 105, .07]];   // the open wooden hull, heard from inside
  const make = {
    // ---------- beds: these repeat for as long as you play. Two lengths of each, so the pair never repeats ----------
    sea(i) {   // the swell breathes in and out about ten times a minute
      const L = [19.2, 25.6][i], o = buf(L), n = o[0].length, W = train(L, 6.4), M = pink(n, true);
      o.forEach((x, c) => { const s = c ? 1 : -1, E = swell(W, L, 2.5, .55, 0, s), N = pink(n, true); for (let k = 0; k < n; k++) x[k] = N[k] * .8 + M[k] * .5; filt(x, 'lp', t => 130 + 520 * E(t), .6, true); filt(x, 'hp', 38, .6, true); shape(x, t => .34 + .66 * E(t)); }); return rms(o, .1);
    },
    wash(i) {   // small waves turning over: a sigh of water, then the foam ticking as it dies
      const L = [11.2, 14.4][i], o = buf(L), n = o[0].length, W = train(L, 2.7, .22), F = swell(W, L, .8, .9, -.35);
      o.forEach((x, c) => { const E = swell(W, L, .75, 1.5, 0, c ? 1 : -1); x.set(pink(n, true)); filt(x, 'hp', 260, .6, true); filt(x, 'lp', t => 520 + 2100 * E(t), .5, true); shape(x, t => .5 * (.08 + E(t))); });
      for (let t = 0; t < L; t += 1 / 1500) { const e = F(t); if (r() > e) continue; let az = 0, b = 9; for (const w of W) { const u = (t - w[0] + L) % L; if (u < b) { b = u; az = w[2] * 1.4; } } bubble(o, t + r() * .004, rl(.35, 1.9), .055 * r() * r() * e, { xi: ri(0, .1), az: az + ri(-.9, .9), dist: ri(.8, 3), loop: true }); } return rms(soft(o, 7500, true), .1);
    },
    trickle() {   // water finding its way along the planks beside you: glug, glug, and a few drops
      const L = 16, o = buf(L); let t = .2, s = 1; while (t < L - .4) { s = r() < .72 ? -s : s; const n = 2 + r() * 5 | 0, az = s * ri(.7, 2.3), dist = ri(.3, .8); let u = t, R = rl(6, 14); const v = ri(.35, 1); for (let k = 0; k < n; k++) { bubble(o, u, R, v * ri(.5, 1) * (R / 12), { xi: ri(.02, .13), az: az + ri(-.12, .12), dist, loop: true }); u += ri(.045, .15); R *= ri(.68, 1.02); } for (let k = r() * 5 | 0; k--;) bubble(o, u + r() * .5, rl(1.1, 3), .12 * v * r(), { xi: .1, az: az + ri(-.4, .4), dist, loop: true }); t += ri(.45, 1.35); }
      for (let q = 0; q < L * 60; q++) bubble(o, r() * L, rl(.7, 3.2), .022 * r() * r(), { xi: ri(0, .1), az: sg() * ri(.5, 2.4), dist: ri(.4, 1.2), loop: true }); return rms(soft(o, 5200, true), .1);
    },
    stream() {   // under way: hundreds of bubbles a second run down both sides
      const L = 9.6, o = buf(L), n = o[0].length, P = [drift(L, 6, 22), drift(L, 6, 22)];
      o.forEach((x, c) => { x.set(pink(n, true)); filt(x, 'hp', 240, .6, true); filt(x, 'lp', t => 1150 + 500 * P[c](t), .6, true); shape(x, t => .24 * (1 + .4 * P[c](t))); });
      for (let q = 0; q < L * 620; q++) { const t = r() * L, s = sg(), e = .55 + .45 * P[s > 0 ? 1 : 0](t); if (r() > e) continue; const R = .8 * Math.pow(1 - r() * .985, -.62); bubble(o, t, Math.min(R, 11), .075 * Math.pow(R, .7) * r() * e, { xi: ri(0, .09), az: s * ri(.5, 2.5), dist: ri(.4, 1.3), loop: true }); } return rms(soft(o, 5600, true), .1);
    },
    wind() {   // air over the water, and thin wires humming in the gusts
      const L = 21.6, o = buf(L), n = o[0].length, G = drift(L, 1, 5), M = pink(n, true);
      o.forEach((x, c) => { const H = drift(L, 2, 9), g = t => cl(.5 + .34 * G(t) + .2 * H(t)), N = pink(n, true), a = new Float32Array(n); for (let k = 0; k < n; k++) x[k] = N[k] * .8 + M[k] * .45; a.set(N); filt(x, 'bp', t => 170 + 330 * g(t), .75, true); filt(x, 'lp', 1400, .6, true); shape(x, t => .2 + g(t) ** 1.6);
        for (const [f, q] of [[296, .5], [441, .34], [667, .16]]) { const y = a.slice(); filt(y, 'bp', t => f * (c ? 1.006 : 1) * (.93 + .16 * g(t)), 38, true); add(x, shape(y, t => q * 1.5 * g(t) ** 3)); } }); return rms(o, .1);
    },
    drizzle() {   // fine rain on what is around you: planks, water, the canvas and the tin of the lantern
      sr = SR; const L = 17.6, o = buf(L), n = o[0].length, G = drift(L, 1, 4); o.forEach(x => { x.set(white(n)); filt(x, 'bp', 3100, .45, true); for (let k = 0; k < n; k++) x[k] *= .0055; });
      for (let q = 0; q < L * 46; q++) { const t = r() * L; if (r() > .72 + .28 * G(t)) continue; const v = .05 + .95 * r() ** 4, az = ri(-Math.PI, Math.PI), k = r(), p = { az, dist: .3 + 1.1 * r(), loop: true };
        if (k < .46) { const f = rl(300, 760); ping(o, t, f, ri(70, 130), .24 * v, { ...p, att: .0016 }); ping(o, t, f * ri(2.2, 2.6), ri(150, 240), .11 * v, { ...p, att: .0009 }); ping(o, t, f * ri(4, 5), 420, .05 * v, p); }
        else if (k < .76) { ping(o, t, ri(2400, 4200), 1100, .06 * v, p); bubble(o, t + ri(.006, .02), rl(.9, 2.6), .2 * v, { ...p, xi: ri(.06, .15) }); }
        else if (k < .95) for (let j = 0; j < 6; j++) ping(o, t + r() * .003, rl(420, 2300), ri(260, 620), .055 * v, { ...p, att: .0012 });
        else { const f = ri(1900, 2500); ping(o, t, f, 60, .03 * v, { ...p, att: .001 }); ping(o, t, f * 1.62, 90, .022 * v, p); ping(o, t, f * 2.41, 130, .012 * v, p); } } return rms(soft(o, 8200, true), .1);
    },
    flame() {   // the lamp beside you
      const L = 8.8, o = buf(L), n = o[0].length, A = drift(L, 50, 110, 7), B = drift(L, 3, 12); o.forEach(x => { x.set(pink(n, true)); filt(x, 'bp', t => 210 + 90 * B(t), .6, true); shape(x, t => .45 + .3 * A(t) + .2 * B(t)); });
      for (let q = 0; q < 34; q++) { const t = r() * L, az = .5 + ri(-.2, .2); for (let j = 1 + r() * 4 | 0; j--;) ping(o, t + r() * .03, rl(900, 4200), ri(500, 1200), .2 * r() * r(), { az, dist: .4, loop: true }); } return rms(o, .1);
    },
    purr() {   // flywheel and shaft, under the strokes. Every part completes whole turns in the loop
      const L = 4, o = buf(L), n = o[0].length, H = drift(L, 3, 9); o.forEach((x, c) => { x.set(pink(n, true)); filt(x, 'lp', 260, .6, true); shape(x, t => .5 * (.6 + .4 * Math.sin(TAU * 6 * t + c))); for (const [f, a] of [[36.5, .35], [73, .5], [109.75, .26], [146.25, .18], [219.5, .08], [293, .04]]) { const p = r() * TAU; for (let k = 0; k < n; k++) x[k] += a * .22 * (1 + .25 * H(k / sr)) * Math.sin(TAU * f * k / sr + p); } }); return rms(o, .1);
    },
    glass() {   // a bowl being rubbed, at 110 Hz. The two ears are a fraction of a hertz apart
      const L = 16, o = buf(L), n = o[0].length; o.forEach((x, c) => { for (const [f, a] of [[110, 1], [110.1875 + c * .125, .5], [220.125 - c * .1875, .3], [220.5, .16], [330.25 + c * .125, .1], [440.375, .035], [298.125, .035]]) { const p = r() * TAU, w = Math.round(ri(1, 3)) * TAU / L, q = r() * TAU; for (let k = 0; k < n; k++) x[k] += a * (.8 + .2 * Math.sin(w * k / sr + q)) * Math.sin(TAU * f * k / sr + p); } const y = pink(n, true); filt(y, 'bp', 220, 9, true); for (let k = 0; k < n; k++) x[k] += y[k] * .5; }); return rms(o, .1);
    },
    hiss() {   // the receiver, open and listening
      const L = 6.4, o = buf(L, 1), x = o[0], n = x.length, A = drift(L, 4, 26, 7); x.set(pink(n, true)); filt(x, 'hp', 320, .7, true); filt(x, 'lp', 1900, .7, true); filt(x, 'lp', 2400, .7, true); shape(x, t => .8 + .2 * A(t)); for (let q = 0; q < 40; q++) ping(o, r() * L, rl(500, 1700), 700, .16 * r() ** 2, { loop: true }); return rms(o, .1);
    },
    // ---------- single sounds ----------
    stroke() {   // one turn of an old single-cylinder engine: a soft thump, a breath from the pipe, valves, and bubbles where the pipe meets the water
      const o = buf(.36, 1), x = o[0], n = x.length, f0 = ri(74, 82); let p = 0; for (let k = 0; k < n; k++) { const t = k / sr; p += TAU * (44 + (f0 - 44) * Math.exp(-t * 26)) / sr; x[k] += .8 * pulse(t, .007, 22) * Math.sin(p); }
      const e = pink(n); for (let k = 0; k < n; k++) e[k] *= pulse(k / sr - .004, .009, 40); filt(e, 'lp', 700, .6); ring(e, [[97, 34, 1], [191, 42, .62], [303, 55, .36], [452, 75, .2]], x, .16); add(x, e, .5);
      for (const [t, a] of [[.014, 1], [.083 + ri(0, .006), .7]]) for (const f of [870, 1390, 2130]) ping(o, t, f * ri(.98, 1.02), ri(170, 260), .032 * a * 870 / f, { att: .001 }); for (let k = 2 + r() * 2 | 0; k--;) bubble(o, ri(.04, .17), rl(6.5, 12), .10 * ri(.4, 1), { xi: ri(.03, .1) }); return ends(peak(soft(o, 3400), .8), .001, .06);
    },
    lap() {   // a wave closes against the planks and shuts some air in
      const o = buf(1.7, 1), x = o[0], n = x.length; let t = .06, R = rl(8, 13.5); for (let k = 3 + r() * 4 | 0; k--;) { bubble(o, t, R, ri(.3, .62) * R / 11, { xi: ri(.02, .13), att: .005 }); t += ri(.045, .14); R *= ri(.62, .98); }
      const f = x.slice(); push(f, .05, 14, 7); ring(f, HULL, x, .012); const w = pink(n), q = ri(520, 900); filt(w, 'bp', u => q + 700 * pulse(u - .06, .2, 3), .6); add(x, w, u => .34 * pulse(u - .02, .19, 4.6));
      for (let k = 0; k < 85; k++) { const u = .14 - Math.log(1 - r() * .98) * .28; bubble(o, u, rl(.6, 2.4), .05 * r() * Math.exp(-u), { xi: ri(0, .1) }); } for (let k = r() * 4 | 0; k--;) bubble(o, ri(.55, 1.4), rl(1.4, 3), .11 * r(), { xi: .12 }); return ends(peak(soft(o, 5200), .8), .004, .2);
    },
    drip() { sr = SR; const o = buf(.42, 1), R = rl(1.5, 3.9), t = ri(.01, .02); ping(o, .003, ri(1900, 3000), 900, .1); bubble(o, t, R, .8, { xi: ri(.08, .16), att: .0016 }); if (r() < .7) bubble(o, t + ri(.05, .12), R * ri(.5, .8), .3, { xi: .12, att: .0012 }); if (r() < .4) bubble(o, t + ri(.14, .24), R * ri(.45, .7), .14, { xi: .12 }); return ends(peak(soft(o, 6000), .8), .001, .05); },
    surf() {   // a swell runs up a rock and drains off again
      const o = buf(4.4, 1), x = o[0], n = x.length, a = pink(n), b = pink(n), h = ri(.55, .85); filt(a, 'lp', 230, .6); add(x, a, t => 1.5 * pulse(t, h, 1.5)); filt(b, 'hp', 280, .6); filt(b, 'lp', t => 420 + 2300 * pulse(t - .1, h, 1.7), .55); add(x, b, t => .72 * pulse(t - .1, h, 1.55));
      for (let k = 0; k < 1700; k++) { const t = h - Math.log(1 - r() * .985) * .8; bubble(o, t, rl(.4, 2.6), .07 * r() * r() * Math.exp(-t * .45), { xi: ri(0, .1) }); } for (let k = 0; k < 9; k++) bubble(o, h + ri(.4, 2.6), rl(4, 10), .09 * r(), { xi: .08 }); return ends(peak(soft(o, 6400), .8), .02, .7);
    },
    slap() {   // the bow comes down: the hull booms softly, a sheet of water folds over, drops come back down around you
      const o = buf(2.4), n = o[0].length, f = new Float32Array(n), h = new Float32Array(n); push(f, .012, 17, 9); push(f, .05, 26, 5); ring(f, HULL, h, .09); for (const x of o) { add(x, h, 1); const w = pink(n); filt(w, 'lp', t => 420 + 1700 * pulse(t - .02, .05, 5), .5); filt(w, 'hp', 150, .6); add(x, w, t => .5 * pulse(t - .01, .07, 4.4)); }
      for (let k = 0; k < 5; k++) bubble(o, .05 + r() * .22, rl(8, 15), .2 * ri(.4, 1), { xi: ri(.02, .1), az: ri(-1, 1), dist: 1.2, att: .005 }); for (let k = 0; k < 190; k++) { const t = .16 - Math.log(1 - r() * .97) * .42; bubble(o, t, rl(.7, 3), .085 * r() * r() * Math.exp(-t * .6), { xi: ri(0, .13), az: ri(-2.4, 2.4), dist: ri(.4, 2) }); } return ends(peak(soft(o, 6000), .8), .004, .3);
    },
    creak(i) {   // two planks lean on each other, hold, and let go, over and over. Slow ones are heard as separate ticks
      const T = [.8, 1.1, 1.5, 1.9, .7, 1.3, 2.3, 1.7][i], o = buf(T + .25, 1), x = o[0], n = x.length, f = new Float32Array(n), lo = ri(13, 24), hi = lo * ri(1.9, 3.6), pk = ri(.35, .7), k = ri(.82, 1.22); let t = .02; while (t < T) { const u = t / T, a = u < pk ? u / pk : (1 - u) / (1 - pk), e = Math.sin(a * Math.PI / 2); push(f, t, ri(.35, .9), (.25 + .75 * e) * ri(.6, 1.25) * Math.min(1, a * 5)); if (r() < .22) push(f, t + ri(.002, .006), .4, .35 * e); t += (1 + ri(-.17, .17)) / (lo + (hi - lo) * e * e); }
      ring(f, [[176, 48, .55], [298, 60, .8], [447, 78, 1], [668, 105, .72], [975, 150, .42], [1420, 210, .22], [2080, 300, .1]].map(([q, d, a]) => [q * k * ri(.96, 1.04), d, a * ri(.6, 1.2)]), x, 1); ring(f, HULL, x, .16); filt(x, 'hp', 90, .6); return ends(peak(soft(o, 3300), .8), .004, .12);
    },
    rope() {   // wet rope taking the strain
      const T = ri(.7, 1.5), o = buf(T + .2, 1), x = o[0], n = x.length, f = new Float32Array(n), a = ri(30, 46), k = ri(.85, 1.2); let t = .02; while (t < T) { const e = Math.sin(t / T * Math.PI); push(f, t, ri(.8, 2.2), e * ri(.3, 1)); t += (1 + ri(-.34, .34)) / (a + 42 * e); } const w = pink(n); filt(w, 'bp', 720 * k, .9); ring(f, [[262, 130, .8], [418, 170, 1], [730, 230, .7], [1180, 330, .4], [1760, 460, .18]].map(([q, d, g]) => [q * k, d, g]), x, 1); peak(o, 1); add(x, w, u => .3 * Math.sin(cl(u / T) * Math.PI) ** 2); return ends(peak(soft(o, 2900), .8), .01, .12);
    },
    knock() {   // something wooden rolls against something wooden
      const o = buf(.75, 1), x = o[0], f = new Float32Array(x.length), q = ri(170, 300); let t = .01, a = 1; for (let k = 1 + r() * 2.6 | 0; k--;) { push(f, t, ri(2.4, 4.4), a); t += ri(.09, .2); a *= ri(.3, .6); } ring(f, [[1, 30, 1], [2.36, 46, .55], [3.94, 78, .3], [5.7, 120, .14], [8.1, 190, .06]].map(([m, d, g]) => [q * m * ri(.97, 1.03), d, g]), x, 1); ring(f, HULL, x, .3); return ends(peak(soft(o, 2800), .8), .001, .15);
    },
    thud() {   // the hull meets a rock: low and round, then a scrape along the planks
      const o = buf(1.9), n = o[0].length, f = new Float32Array(n), g = new Float32Array(n), h = new Float32Array(n), s = new Float32Array(n); push(f, .01, 15, 12); push(f, .16, 24, 4); let t = .07; while (t < .75) { push(g, t, ri(.7, 1.8), ri(.3, 1) * Math.exp(-t * 4)); t += ri(.006, .03) * (1 + t * 2); } ring(f, HULL, h, .1); ring(f, [[51, 13, 1]], h, .12); ring(g, [[236, 55, 1], [388, 75, .8], [612, 110, .5], [930, 170, .25]], s, .16);
      o.forEach((x, c) => { add(x, h, 1); add(x, s, c ? .8 : 1.1, c ? .0004 : 0); }); for (let k = 0; k < 60; k++) { const u = .1 - Math.log(1 - r() * .97) * .35; bubble(o, u, rl(.9, 7), .05 * r(), { xi: .08, az: ri(-1.6, 1.6), dist: ri(.5, 1.5) }); } return ends(peak(soft(o, 3400), .8), .003, .3);
    },
    bell(i) {   // cast bronze. The pairs of nearly equal tones are why a real bell shimmers. 0, 1: buoys. 2: the harbor
      const big = i === 2, o = buf(big ? 9.5 : 6.4, 1), f = big ? 220 : [402, 377][i], k = big ? .62 : 1, x = o[0];
      for (const [m, a, T] of [[.5, .42, 5.6], [1, .8, 3.6], [1.187, .62, 3.1], [1.506, .26, 1.5], [2, .74, 1.9], [2.51, .2, .95], [2.66, .16, .85], [3.01, .3, .8], [4.17, .16, .5], [5.43, .08, .34], [6.8, .04, .22]]) { const q = f * m * (1 + ri(-.002, .002)), s = ri(.25, .9) * (m > 1.9 ? 1.6 : 1), d = 6.9 / T * k * .62, at = big ? .006 : .0035; ping(o, .004, q, d, a, { att: at }); ping(o, .004, q + s, d * 1.05, a * ri(.35, .6), { att: at }); }
      const c = new Float32Array(x.length); push(c, .002, 1.4, 1); ring(c, [[640, 260, .5], [1310, 340, .4], [2240, 420, .25]], x, .7); return ends(peak(soft(o, big ? 3000 : 4200), .8), .001, .9);
    },
    // The two notes of the signal. 0, 1: the lamp. 2, 3: the low answer from the water, slower, wavering, a moment late
    note(i) {
      const lo = i > 1, f = [587.33, 440][i & 1], o = buf(lo ? 3.6 : 2.9, 1), x = o[0], n = x.length; if (!lo) {
        for (const [m, a, d, u, s] of [[1, .82, 2.3, .07, 0], [1, .26, 2.0, .11, .9], [2, .13, 4.2, .045, .5], [3, .03, 7, .03, 0], [2.76, .022, 9, .012, 0], [5.4, .008, 22, .004, 0]]) ping(o, .005, f * m + s, d, a, { att: u }); const y = pink(n); filt(y, 'bp', f, 26); filt(y, 'bp', f, 14); add(x, y, t => 1.7 * pulse(t, .06, 3)); return ends(peak(o, 1), .002, .5); }
      for (let c = 0; c < 2; c++) for (const [m, a, d] of [[.5, .8, 1.7], [.25, .5, 1.5], [.75, .05, 2.6]]) { const w = ri(3.6, 4.8), q = r() * TAU, z = f * m + c * .6; for (let k = 0; k < n; k++) { const t = k / sr - .05; if (t > 0) x[k] += a * (c ? .4 : .7) * pulse(t, .13, d) * (1 + .1 * Math.sin(w * t + q)) * Math.sin(TAU * z * t + .5 * Math.sin(w * 1.3 * t + q)); } } for (let k = 0; k < 5; k++) bubble(o, ri(.12, 1.1), rl(9, 16), .035, { xi: .05, att: .006 }); return ends(peak(o, 1), .01, .7);
    },
    bowl() { const o = buf(9); for (const [m, a, d] of [[1, 1, .52], [2.02, .16, 1.0], [2.74, .12, 1.3], [5.2, .02, 3]]) for (const s of [-1, 1]) ping(o, .01, 146.8 * m + s * .16 * m, d, a * (s > 0 ? .62 : .3), { att: .05, az: s * .9, dist: .5 }); return ends(peak(o, .8), .004, 2); },
    // the brass lever of your lamp, close to your right hand. 0 to 4: down, 5 to 7: up
    click(i) {
      sr = SR; const up = i > 4, o = buf(.26), k = ri(.93, 1.07), p = { az: .75, dist: .28 }; for (const [t, g] of up ? [[.004, .55]] : [[.004, .6], [.03 + ri(0, .009), 1]]) { for (const [f, d, a] of [[212, 62, .55], [370, 95, .5], [760, 160, .42], [1490, 230, .3], [2380, 300, .2], [3720, 420, .11], [5600, 650, .045]]) ping(o, t, f * k * ri(.97, 1.03), d, a * g * (up && f > 2000 ? .5 : 1), { ...p, att: up ? .0012 : .0007 }); }
      const w = white(o[0].length); filt(w, 'bp', 1700, .8); add(o[1], w, t => .05 * pulse(t - .008, .008, 60)); add(o[0], w, t => .02 * pulse(t - .0085, .008, 60)); return ends(peak(soft(o, 6000), .8), .0005, .05);
    },
    snuff() {   // the lamp goes out: a breath, and the wick ticking as it cools
      const o = buf(1.5), n = o[0].length, m = pink(n); o.forEach((x, c) => { const y = pink(n); for (let k = 0; k < n; k++) y[k] = y[k] * .5 + m[k] * .8; filt(y, 'bp', t => 260 + 900 * Math.exp(-t * 7), .55); add(x, y, t => (c ? 1 : .55) * pulse(t, .05, 6.5)); }); for (let k = 0; k < 26; k++) { const t = .12 - Math.log(1 - r() * .95) * .36; ping(o, t, rl(1300, 4600), ri(500, 1100), .09 * r() * Math.exp(-t * 1.4), { az: .7 + ri(-.2, .2), dist: .3 }); } return ends(peak(soft(o, 5200), .8), .004, .3);
    },
    light() {   // and catches again: a small soft whoomp
      const o = buf(1.1), n = o[0].length; o.forEach((x, c) => { const y = pink(n); filt(y, 'lp', t => 170 + 620 * pulse(t, .07, 9), .7); add(x, y, t => (c ? 1.2 : .7) * pulse(t, .06, 7)); }); ping(o, .012, 92, 17, .3, { att: .02 }); for (let k = 0; k < 12; k++) ping(o, .06 + r() * .5, rl(1100, 3600), 800, .06 * r(), { az: .7, dist: .3 }); return ends(peak(soft(o, 4200), .8), .004, .2);
    },
    chain(i) {   // the lantern swings back and its links settle
      const o = buf(.7, 1), k = ri(.88, 1.14); let t = .006; for (let q = 2 + r() * 4 | 0; q--;) { const v = ri(.3, 1), m = ri(.92, 1.08) * k; for (const [f, d, a] of [[1240, 60, .3], [1985, 75, .42], [2870, 95, .3], [4130, 140, .13]]) ping(o, t, f * m, d, a * v, { att: .0011 }); ping(o, t, 420 * m, 120, .3 * v, { att: .002 }); t += ri(.03, .13); }
      if (i > 3) { const x = o[0], f = new Float32Array(x.length), T = ri(.25, .4); let u = .02; while (u < T) { const e = Math.sin(u / T * Math.PI); push(f, u, .5, e * ri(.7, 1)); u += (1 + ri(-.03, .03)) / (150 + 60 * e); } ring(f, [[610 * k, 70, 1], [1220 * k, 120, .35], [1890 * k, 200, .12]], x, .5); } return ends(peak(soft(o, 4300), .8), .001, .1);
    },
    flap() { const o = buf(.4, 1), x = o[0], T = ri(.05, .1), a = pink(x.length), q = ri(260, 520); filt(a, 'bp', t => q + 700 * pulse(t - .01, T * .5, 26), .6); add(x, a, t => pulse(t, T, 24) + .5 * pulse(t - T * 1.7, T * .5, 34)); return ends(peak(soft(o, 3000), .8), .004, .08); },
    tap() { sr = SR; const o = buf(.16, 1), x = o[0], f = new Float32Array(x.length); push(f, .003, 1.9, 1); const k = ri(.95, 1.06); ring(f, [[392 * k, 62, 1], [905 * k, 105, .4], [1730 * k, 190, .15]], x, 1); return ends(peak(soft(o, 3600), .8), .001, .04); },
    // ---------- the space around ----------
    fog() {   // open water at night: no walls, only a dark tail, and three far echoes
      sr = SR; const T = 2.7, o = buf(T), n = o[0].length; for (const x of o) { for (const [lo, hi, k, g] of [[60, 260, 2.6, .8], [260, 800, 3.0, 1], [800, 2000, 4.4, .72], [2000, 5000, 8, .38]]) { const y = white(n); filt(y, 'hp', lo, .7); filt(y, 'lp', hi, .7); add(x, y, t => g * (t < .1 ? (t / .1) ** 1.5 : 1) * Math.exp(-t * k)); } for (let k = 0; k < 14; k++) { const i = (.012 + .11 * r()) * sr | 0, a = .9 * r() * sg(); for (let j = 0; j < 30; j++) x[i + j] += a * Math.sin(Math.PI * j / 30) / 5; } }
      const d = o.map(x => filt(x.slice(), 'lp', 1100, .6)); o.forEach((x, c) => { for (const [t, g] of [[.41, .42], [.88, .24], [1.42, .13]]) add(x, d[(c + (t > .8 ? 1 : 0)) % 2], g, t); }); return ends(o, 0, .8);
    },
    deck() { sr = SR; const o = buf(.16), n = o[0].length; for (const x of o) { const y = white(n); filt(y, 'lp', 1700, .6); filt(y, 'hp', 110, .6); add(x, y, t => Math.exp(-t * 48)); for (let k = 0; k < 9; k++) x[(.002 + .022 * r()) * sr | 0] += 1.6 * r() * sg(); filt(x, 'lp', 3000, .6); } return ends(o, 0, .04); },   // the inside of the boat
  };
  // what is needed first comes first
  const LIST = [['fog', 1], ['deck', 1], ['sea', 2], ['tap', 3], ['note', 4], ['click', 8], ['wash', 2], ['trickle', 1], ['stroke', 6], ['purr', 1], ['glass', 1], ['stream', 1], ['wind', 1], ['lap', 9], ['drizzle', 1], ['flame', 1], ['creak', 8], ['drip', 8], ['bell', 3], ['slap', 4], ['knock', 6], ['rope', 4], ['snuff', 1], ['light', 1], ['hiss', 1], ['chain', 6], ['flap', 5], ['thud', 3], ['surf', 4], ['bowl', 1]];
  return { LIST, make(name, i) { sr = LO; let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); r = rng(h + i * 7919); const ch = make[name](i); return { sr, ch }; } };
}
