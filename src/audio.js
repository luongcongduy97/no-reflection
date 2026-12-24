// The mixing desk. Every sound is computed by foley.js when the page opens; here they are placed around your head, driven by what the boat, the sea and the lights are doing, and mixed.
// Kept quiet, dark and close on purpose. Nothing may jump out: a gentle compressor and a soft ceiling stand behind everything.
import { cl, mix } from './util.js';
import { foley } from './foley.js';
const BANK = {}, COUNT = {}, WAIT = [], CH = { night: [73.4, 110, 146.8, 174.6], still: [58.3, 116.5, 146.8, 220], home: [73.4, 146.8, 185, 277.2], away: [65.4, 130.8, 196, 246.9], none: null };
let A = null, left = 0, vol = .7, voices = 0, heads = 0, lite = false, paused = false, gone = false, sunk = 0, off = 0; const L = {}, N = {}, last = {}, T = { bowl: 0, lap: 1, creak: 3, knock: 5, helm: 0, chain: 0, flap: 1, near: 2, quay: 2, lean: 0 };
// ---------- making the sounds: in a worker, or in small steps on the page if a worker is not allowed ----------
for (const [n, c] of foley().LIST) { COUNT[n] = c; left += c; }
function put(name, i, sr, ch) { const P = BANK[name] ||= []; if (P[i]) return; const b = P[i] = new AudioBuffer({ length: ch[0].length, numberOfChannels: ch.length, sampleRate: sr }); ch.forEach((c, k) => b.copyToChannel(c, k)); left--; if (whole(name)) for (const w of WAIT) if (w[0] === name && A) w[1](); }
const whole = n => { const P = BANK[n]; if (!P) return false; for (let i = 0; i < COUNT[n]; i++) if (!P[i]) return false; return true; }, when = (n, f) => { WAIT.push([n, f]); if (whole(n)) f(); };
(function cook() {
  let hand = false; const here = () => { if (hand) return; hand = true; const F = foley(), Q = F.LIST.flatMap(([n, c]) => Array.from({ length: c }, (_, i) => [n, i])), go = () => { const q = Q.shift(); if (!q) return; if (!BANK[q[0]]?.[q[1]]) { const { sr, ch } = F.make(...q); put(...q, sr, ch); } setTimeout(go, 12); }; go(); };
  try { const w = new Worker(URL.createObjectURL(new Blob([`const F=(${foley})();for(const[n,c]of F.LIST)for(let i=0;i<c;i++){const{sr,ch}=F.make(n,i);postMessage([n,i,sr,ch],ch.map(x=>x.buffer))}close()`], { type: 'text/javascript' }))); w.onmessage = e => put(...e.data); w.onerror = e => { e.preventDefault?.(); here(); }; } catch { here(); }
})();
// ---------- small parts ----------
const g = v => { const n = A.createGain(); n.gain.value = v; return n; }, f = (t, fr, q = .7) => { const n = A.createBiquadFilter(); n.type = t; n.frequency.value = fr; n.Q.value = q; return n; };
const set = (p, v, k = .4) => { if (p.was !== undefined && Math.abs(v - p.was) <= Math.max(2e-4, Math.abs(p.was) * .01)) return; p.was = v; p.setTargetAtTime(v, A.currentTime, k); };   // small changes are not worth an event
const rnd = (a, b) => a + (b - a) * Math.random(), side = () => Math.random() < .5 ? -1 : 1;
const head = (az, el = 0) => { const p = A.createPanner(); p.panningModel = lite || heads > 11 ? 'equalpower' : 'HRTF'; p.rolloffFactor = 0; aim(p, az, el); return p; }, aim = (p, az, el = 0) => { p.positionX.value = Math.sin(az) * Math.cos(el); p.positionY.value = Math.sin(el); p.positionZ.value = -Math.cos(az) * Math.cos(el); };   // the listener never moves (Firefox cannot turn it), the sounds do
const dull = d => 900 + 15000 / (1 + d / 22), airy = d => .10 + .75 * d / (d + 70);   // fog swallows the bright part of far sounds, and what is left comes from everywhere
// One sound, once. az: where it is (0 ahead, + right), null for sounds that already carry both ears. d: metres away. fog, deck: how much of the space around it is heard
function play(name, { i, at = 0, rate = 1, gain = 1, az = null, el = 0, d = 0, fog = az === null ? .06 : airy(d), deck = 0, lp = d ? dull(d) : 0 } = {}) {
  const P = BANK[name]; if (!A || gone || !P || gain < .0015 || voices > 30) return; if (i === undefined) { i = Math.random() * COUNT[name] | 0; if (i === last[name]) i = (i + 1) % COUNT[name]; last[name] = i; } if (!P[i]) return;
  const s = A.createBufferSource(), k = g(gain), all = [s, k]; s.buffer = P[i]; s.playbackRate.value = rate; s.connect(k); let o = k; const to = n => { o.connect(n); all.push(n); o = n; }; if (lp) to(f('lowpass', lp, .5)); const dry = o; if (az !== null) { heads++; to(head(az, el)); } o.connect(N.world);
  if (fog > .01) { const w = g(fog); dry.connect(w); w.connect(N.fog); all.push(w); } if (deck > .01) { const w = g(deck); dry.connect(w); w.connect(N.deck); all.push(w); }
  if (deck > .15) lean(at, P[i].duration / rate); voices++; s.onended = () => { voices--; if (az !== null) heads--; for (const n of all) n.disconnect(); }; s.start(A.currentTime + at);
}
function lean(at, sec) { const p = N.beds.gain, t = A.currentTime + at; if (t < T.lean) return; T.lean = t + sec + .5; p.setTargetAtTime(.74, t, .10); p.setTargetAtTime(1, t + Math.min(sec, 1.6) * .7, .7); }   // the ear leans in to a small close sound: the rest steps back a little
function bed(name, { fog = 0, lp = 0 } = {}) {   // something that never stops, only swells and fades
  const o = g(0), b = L[name] = { g: o.gain, s: [] }; let e = o; if (lp) { const q = f('lowpass', lp, .4); b.f = q.frequency; o.connect(q); e = q; } e.connect(N.beds); if (fog) { const w = g(fog); e.connect(w); w.connect(N.fog); }
  when(name, () => { if (b.s.length) return; b.s = BANK[name].map(u => { const s = A.createBufferSource(); s.buffer = u; s.loop = true; s.connect(o); s.start(0, Math.random() * u.duration); return s; }); });
}
// An old engine is heard stroke by stroke, so each stroke is played on its own: it slows down, stumbles a little and picks up again like the real thing
const motor = (fogK, deckK, tone) => { const i = g(1), q = f('lowpass', 2400, .5), p = A.createPanner(); p.panningModel = 'HRTF'; p.rolloffFactor = 0; aim(p, 0, -.4); i.connect(q); q.connect(p); p.connect(N.beds); const w = g(fogK), k = g(deckK); q.connect(w); w.connect(N.fog); q.connect(k); k.connect(N.deck); return { i, q, p, w, tone, v: 0, t: 0, next: 0, n: 0 }; };
function strokes(m, v, level) {
  const t = A.currentTime, dt = cl(t - m.t, 0, .2); m.t = t; m.v += (v - m.v) * (1 - Math.exp(-dt / (v > m.v ? .45 : .8))); if (m.v < .035 && v < .02) { m.next = 0; return; } const P = BANK.stroke; if (!P || gone) return; if (m.next < t) m.next = t + .02;
  while (m.next < t + .24) { const odd = m.n++ & 1, s = A.createBufferSource(), k = g(level * (.62 + .38 * m.v) * (odd ? .74 : 1) * rnd(.9, 1.06)), b = P[Math.random() * P.length | 0]; if (b) { s.buffer = b; s.playbackRate.value = m.tone * (.95 + .13 * m.v) * (odd ? 1.03 : 1) * rnd(.985, 1.015); s.connect(k); k.connect(m.i); s.onended = () => k.disconnect(); s.start(m.next); } m.next += (1 + (odd ? .05 : -.05) + rnd(-.022, .022)) / (2.7 + 5.4 * m.v); }
}
function air() {   // how clearly the world comes through: under water in the fog, or behind a closed door while the game is paused
  const k = Math.max(sunk, paused ? .8 : 0); set(N.veil.frequency, 19000 * Math.pow(.017, k), paused ? .12 : .35); set(N.world.gain, mix(1, .42, k), .3);
}
function wake() {   // running, silent or asleep
  clearTimeout(off); if (gone) { set(N.out.gain, 0, .05); off = setTimeout(() => A.suspend().catch(() => {}), 260); } else { A.resume().catch(() => {}); set(N.out.gain, vol, .25); }
}
const pad = { name: 'none', lv: 0, o: null };
export const audio = {
  get on() { return !!A && A.state === 'running'; }, ready: () => left < 1,
  start() {
    gone = false; if (A) { wake(); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
    try {
      A = new X(); N.out = g(0); N.out.connect(A.destination); const top = A.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < .45 ? a : .45 + .25 * Math.tanh((a - .45) / .25)); } top.curve = c; top.connect(N.out);
      const glue = A.createDynamicsCompressor(), trim = g(.76); glue.threshold.value = -26; glue.knee.value = 22; glue.ratio.value = 2.2; glue.attack.value = .012; glue.release.value = .35; N.bus = g(1); N.bus.connect(glue); glue.connect(trim); trim.connect(top);
      N.veil = f('lowpass', 19000, .5); N.veil.connect(N.bus); N.world = g(1); N.world.connect(N.veil); N.beds = g(1); N.beds.connect(N.world);
      for (const [n, v] of [['fog', 1.5], ['deck', .9]]) { const r = A.createConvolver(), o = g(v); N[n] = g(1); N[n].connect(r); r.connect(o); o.connect(N.world); when(n, () => { if (r.buffer) return; const b = BANK[n][0]; if (b.sampleRate === A.sampleRate) { r.buffer = b; return; } const m = b.length * A.sampleRate / b.sampleRate | 0, q = A.createBuffer(2, m, A.sampleRate), k = b.sampleRate / A.sampleRate; for (let e = 0; e < 2; e++) { const x = b.getChannelData(e), y = q.getChannelData(e); for (let i = 0; i < m; i++) { const p = i * k, j = p | 0; y[i] = x[j] + ((x[j + 1] || 0) - x[j]) * (p - j); } } r.buffer = q; }); }
      bed('sea'); bed('wash', { fog: .12 }); bed('trickle', { lp: 5000 }); bed('stream', { lp: 2600 }); bed('wind', { lp: 1500 }); bed('drizzle', { fog: .03 }); bed('flame'); bed('purr'); bed('hiss', { lp: 2200 }); L.me = motor(.07, .32, 1); L.him = motor(.5, 0, .87);
      when('glass', () => { const n = pad.name; if (n !== 'none') { pad.name = 'none'; audio.pad(n, pad.lv, 3); } }); set(N.out.gain, vol, 1.1);
    } catch (e) { console.warn('audio unavailable', e); A = null; }
  },
  vol(v) { vol = v * v * .55 + v * .45; if (A && !gone) set(N.out.gain, vol, .06); },
  hold(p) { paused = p; if (A) { if (p) { set(L.purr.g, 0, .2); set(L.hiss.g, 0, .1); L.me.v = L.him.v = 0; } air(); } },   // paused: the sea goes on, far away
  away(v) { if (gone === v && (v || !A || A.state === 'running')) return; gone = v; if (A) wake(); },   // another window is in front
  veil(v) { sunk = v; if (A) air(); },
  lite() { lite = true; },   // slow machine: plain left and right
  // ---------- the water and the air ----------
  sea(rough, wind, clear) {
    if (!A) return; set(L.sea.g, .135 + rough * .50, .8); set(L.wash.g, .075 + rough * .34, .8); set(L.wind.g, .035 + wind * wind * .28, 1.2); set(L.wind.f, 700 + 1500 * wind, 1.2); set(L.drizzle.g, mix(.24, .05, clear), 1.5);
    const t = A.currentTime; if (t > T.bowl) { if (pad.name !== 'none' && T.bowl) play('bowl', { rate: CH[pad.name][Math.random() * 3 | 0] / 146.8, gain: pad.lv * .55, fog: .5 }); T.bowl = t + rnd(9, 20); }
  },
  surf(v, az, d) { play('surf', { gain: .55 * v / (1 + d / 24), rate: rnd(.86, 1.1), az, d }); },
  lap(v, az, d) { play('lap', { gain: v / (1 + d / 9), rate: rnd(.86, 1.12), az, el: -.4, d }); },   // against a rock or a buoy
  near(dt, dist, az, rough) { T.near -= dt; if (T.near > 0 || dist > 26) return; T.near = rnd(1.1, 3.4); audio.lap(.2 + .22 * rough, az, dist); },
  quay(dt, k, az) { T.quay -= dt * k; if (k < .03 || T.quay > 0) return; T.quay = rnd(.7, 2.6); const a = az + rnd(-.9, .9), d = mix(170, 60, k); play(['knock', 'rope', 'knock', 'lap'][Math.random() * 4 | 0], { gain: rnd(.05, .13) * k, rate: rnd(.8, 1.1), az: a, d }); },   // moored boats nudge the wall
  bump(v, az) { play('knock', { gain: .10 + .16 * v, rate: rnd(.8, .95), az, el: -.4, d: 3, deck: .3 }); },   // a crate knocks along the planks
  shutter(az) { play('knock', { gain: .055, rate: rnd(1.1, 1.4), az, d: 130, fog: .8 }); },
  // ---------- your boat. q: what it is doing this moment ----------
  boat(dt, q) {
    if (!A) return; const v = cl(Math.abs(q.v) / 7), roll = Math.abs(q.wr), t = A.currentTime;
    strokes(L.me, q.engine, .30); set(L.purr.g, L.me.v < .035 ? 0 : .05 + .12 * L.me.v, .3); for (const s of L.purr.s) set(s.playbackRate, .72 + .5 * L.me.v, .3);
    set(L.stream.g, .46 * Math.pow(v, 1.3), .35); set(L.stream.f, 1100 + 3600 * v, .4); for (const s of L.stream.s) set(s.playbackRate, .88 + .2 * v, .5); set(L.trickle.g, .34 - .18 * v, .6); set(L.flame.g, .075 * q.lamp, .12);
    T.lap -= dt * (1 + v); if (T.lap < 0) { T.lap = rnd(1.1, 3.4); const s = side(), az = s * rnd(.5, 2.3); play('lap', { gain: rnd(.15, .25) + .16 * q.rough, rate: rnd(.84, 1.12), az, el: -.5, fog: .03, deck: .16 }); if (Math.random() < .6) for (let k = 1 + Math.random() * 3 | 0; k--;) play('drip', { at: rnd(.5, 2), gain: rnd(.05, .13), rate: rnd(.8, 1.15), az: az + rnd(-.7, .7), el: -.3, fog: .04, deck: .22 }); }
    T.creak -= dt * (.35 + 12 * roll + 5 * Math.abs(q.wp)); if (T.creak < 0) { T.creak = rnd(4, 11); play(Math.random() < .62 ? 'creak' : 'rope', { gain: .085 + .15 * cl(roll * 3.5), rate: rnd(.8, 1.12), az: side() * rnd(.3, 2.6), el: -.2, fog: .03, deck: .42 }); }
    T.knock -= dt * (roll > .12 ? .4 + 3 * roll : 0); if (T.knock < 0) { T.knock = rnd(2.5, 7); play('knock', { gain: rnd(.10, .16) + .12 * cl(roll * 2), rate: rnd(.88, 1.2), az: side() * rnd(.6, 2.8), el: -.4, fog: .02, deck: .4 }); }
    T.turn = mix(T.turn ?? 0, q.helm, 1 - Math.exp(-dt * 1.6)); if (Math.abs(q.helm - T.turn) > .42 && t > T.helm) { T.helm = t + rnd(1.8, 3.6); play(Math.random() < .5 ? 'rope' : 'creak', { gain: .10, rate: rnd(1.15, 1.4), az: rnd(-.3, .3), el: -.3, fog: .02, deck: .4 }); }   // the tiller moves on its pin
    const up = q.swing > (T.sw ?? 0); if (T.up && !up && T.sw > .045 && t > T.chain) { T.chain = t + rnd(1.5, 4.5); play('chain', { gain: .035 + .12 * cl(T.sw * 3), rate: rnd(.9, 1.1), az: .55, el: .35, fog: .05, deck: .2 }); } T.up = up; T.sw = q.swing;   // the lantern reaches the end of its swing
    T.flap -= dt * (.12 + q.wind * .9 + v * .5); if (T.flap < 0) { T.flap = rnd(.25, 1.1); play('flap', { gain: rnd(.02, .055) * (.5 + q.wind + v), rate: rnd(.8, 1.2), az: rnd(-.2, .3), el: .8, fog: .02 }); }
  },
  slap(v) { play('slap', { gain: .42 * v, rate: rnd(.9, 1.08), fog: .08, deck: .12 }); if (v > .4) for (let k = 3; k--;) play('drip', { at: rnd(.7, 2.4), gain: rnd(.03, .08), az: rnd(-2.6, 2.6), fog: .05, deck: .2 }); },   // the bow drops onto a wave
  thud(v) { play('thud', { gain: .2 + .38 * v, rate: rnd(.92, 1.06), fog: .1, deck: .2 }); play('rope', { at: .35, gain: .05 + .05 * v, az: side() * 1.2, deck: .4 }); },
  other(v, az, d) { if (!A) return; const m = L.him; strokes(m, v, .55); if (v < .02) return; const k = 1 / (1 + d / 20); set(m.i.gain, k, .15); set(m.q.frequency, cl(dull(d) * .5, 500, 2400), .2); set(m.w.gain, .12 + .8 * airy(d), .2); for (const [p, x] of [[m.p.positionX, Math.sin(az)], [m.p.positionZ, -Math.cos(az)]]) set(p, x, .08); },   // somebody else's boat
  // ---------- the lamp and the signal ----------
  lamp(k) { if (k === 'down') play('click', { i: Math.random() * 5 | 0, gain: .26, deck: .12, fog: 0 }); if (k === 'up') play('click', { i: 5 + Math.random() * 3 | 0, gain: .13, deck: .1, fog: 0 }); if (k === 'out') play('snuff', { gain: .20, deck: .1 }); if (k === 'lit') play('light', { gain: .22, deck: .12 }); },
  // The two notes. `under`: the low answer from the water, heard from below and a moment late. Lights without a reflection do not have it.
  note(i, { gain = .2, az = 0, d = 0, under = 1, at = 0 } = {}) { gain *= .8; play('note', { i, at, gain, az, el: .08, d, fog: .22 + airy(d) * .8, lp: Math.max(2200, dull(d)) }); if (under > .1) play('note', { i: 2 + i, at: at + .03, gain: gain * 1.05 * under, az, el: -.6, d, fog: .3 + airy(d) * .8, lp: 1600 }); },
  answer() { for (const i of [0, 1]) play('note', { i: 2 + i, at: .6 + i * .95, gain: .13, az: 0, el: -.7, d: 6, fog: .7, lp: 1200 }); },   // the water answers for you as well, at last
  bell(gain, { az = 0, d = 0, id = 0, hard = 1, big = false } = {}) { play('bell', { i: big ? 2 : id & 1, gain, az, d, rate: big ? 1 : 1 + ((id * 37) % 11 - 5) * .009, lp: Math.min(dull(d), 1100 + 5200 * hard), fog: .16 + airy(d) }); },
  pad(name, lv = .1, t = 3) {   // the only music: bowls being rubbed, far below everything else
    const c = CH[name]; pad.lv = lv; if (name === pad.name) { if (pad.o) set(pad.o.gain, lv, t); return; } pad.name = name; if (!A) return; if (pad.o) { const o = pad.o, s = pad.s; set(o.gain, 0, t * .8); s.forEach(x => x.stop(A.currentTime + t * 5)); s[0].onended = () => o.disconnect(); pad.o = null; } if (!c || !whole('glass')) return;
    const o = pad.o = g(0), q = f('lowpass', 760, .4), w = g(.35); q.connect(o); o.connect(N.world); o.connect(w); w.connect(N.fog); pad.s = c.map(fr => { const s = A.createBufferSource(), k = g(1.5 * Math.pow(110 / fr, .6)); s.buffer = BANK.glass[0]; s.loop = true; s.playbackRate.value = fr / 110; s.connect(k); k.connect(q); s.start(0, Math.random() * 15); return s; }); set(o.gain, lv, t);
  },
  radio(sec) { if (!A) return; play('click', { i: 6, gain: .05, lp: 1800 }); const p = L.hiss.g, t = A.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(.055, t, .12); p.setTargetAtTime(0, t + sec, .25); p.was = undefined; play('click', { i: 5, at: sec + .1, gain: .035, lp: 1500 }); },   // the receiver opens and closes
  ui(k) { play('tap', { i: k, gain: k ? .16 : .05, rate: k ? 1 : 1.18, fog: .05 }); },
};
