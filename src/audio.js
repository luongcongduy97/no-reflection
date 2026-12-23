// All sound is synthesised with Web Audio: no recordings. The engine idea (limiter, looped brown noise, slow LFOs) comes from the author's own earlier project; every sound here is new.
import { cl, mix } from './util.js';
let A = null, master, bus, wet, brown, L = {}, vol = .7, voices = 0;
const g = v => { const n = A.createGain(); n.gain.value = v; return n; }, f = (t, fr, q = .7) => { const n = A.createBiquadFilter(); n.type = t; n.frequency.value = fr; n.Q.value = q; return n; };
const lfo = (fr, d, p) => { const o = A.createOscillator(), k = g(d); o.frequency.value = fr; o.connect(k); k.connect(p); o.start(); };
const loop = () => { const s = A.createBufferSource(); s.buffer = brown; s.loop = true; s.start(0, Math.random() * 4); return s; };
const pan = v => { const p = A.createStereoPanner ? A.createStereoPanner() : g(1); if (p.pan) p.pan.value = cl(v, -.85, .85); return p; };
const set = (p, v, k = .4) => p.setTargetAtTime(v, A.currentTime, k);
const CH = { night: [73.4, 110, 146.8, 174.6], still: [58.3, 116.5, 146.8, 220], home: [73.4, 146.8, 185, 277.2], away: [65.4, 130.8, 196, 246.9], none: null };
export const audio = {
  get on() { return !!A && A.state === 'running'; },
  start() {
    if (A) { A.resume().catch(() => {}); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
    try {
      A = new X(); const lim = A.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 10; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .25;
      master = g(0); master.connect(lim); lim.connect(A.destination); bus = g(1); bus.connect(master); set(master.gain, vol * .9, .8);
      const n = A.sampleRate * 6; brown = A.createBuffer(1, n, A.sampleRate); const d = brown.getChannelData(0); let l = 0, mx = 1e-6; for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l; mx = Math.max(mx, Math.abs(l)); } const F = 4096; for (let i = 0; i < n; i++) d[i] *= .9 / mx; for (let i = 0; i < F; i++) d[i] = d[i] * (i / F) + d[n - F + i] * (1 - i / F);
      // a long soft tail for the signal notes and the bells
      wet = g(.5); const dl = A.createDelay(1), dl2 = A.createDelay(1), fb = g(.46), lp = f('lowpass', 1500); dl.delayTime.value = .31; dl2.delayTime.value = .43; wet.connect(dl); dl.connect(lp); lp.connect(dl2); dl2.connect(fb); fb.connect(dl); lp.connect(bus);
      const bed = (lo, hi, q) => { const s = loop(), a = f('highpass', lo, .5), b = f('lowpass', hi, q); s.connect(a); a.connect(b); const o = g(0); b.connect(o); o.connect(bus); return { o, b }; };
      L.sea = bed(40, 420, .6); lfo(.09, 110, L.sea.b.frequency); lfo(.13, .05, L.sea.o.gain);
      L.wash = bed(300, 1500, .5); L.rush = bed(420, 2400, .4); lfo(.7, 260, L.rush.b.frequency); lfo(.11, .035, L.wash.o.gain);
      L.wind = bed(180, 700, 1.2); lfo(.06, 160, L.wind.b.frequency);
      const eo = A.createOscillator(), eo2 = A.createOscillator(), am = g(.5), ef = f('lowpass', 210, .8); eo.type = 'sawtooth'; eo2.type = 'triangle'; eo.frequency.value = 41; eo2.frequency.value = 61.7; L.eng = g(0); eo.connect(ef); eo2.connect(ef); ef.connect(am); am.connect(L.eng); L.eng.connect(bus); const pu = A.createOscillator(), pg = g(.42); pu.frequency.value = 6.4; pu.connect(pg); pg.connect(am.gain); pu.start(); eo.start(); eo2.start(); L.eo = [eo, eo2, pu];
      const pf = f('lowpass', 620, .5); L.pad = g(0); pf.connect(L.pad); L.pad.connect(bus); L.pad.connect(wet); lfo(.05, 200, pf.frequency); L.v = CH.night.map((fr, i) => { const a = A.createOscillator(), b = A.createOscillator(), k = g(i ? .16 : .24); a.type = 'triangle'; b.type = 'sine'; a.frequency.value = fr; b.frequency.value = fr * 1.004; a.connect(k); b.connect(k); k.connect(pf); lfo(.04 + i * .017, .06, k.gain); a.start(); b.start(); return [a, b]; });
    } catch (e) { console.warn('audio unavailable', e); A = null; }
  },
  vol(v) { vol = v; if (A) set(master.gain, vol * .9, .08); },
  hold(p) { if (A) p ? A.suspend().catch(() => {}) : A.resume().catch(() => {}); },
  sea(rough, wind) { if (!A) return; set(L.sea.o.gain, .17 + rough * .34, .6); set(L.wash.o.gain, .035 + rough * .16, .6); set(L.wind.o.gain, .02 + wind * .12, 1); },
  engine(v) { if (!A) return; set(L.eng.gain, v < .02 ? 0 : .05 + v * .075, .25); L.eo[0].frequency.setTargetAtTime(36 + v * 17, A.currentTime, .3); L.eo[1].frequency.setTargetAtTime(54 + v * 25, A.currentTime, .3); L.eo[2].frequency.setTargetAtTime(4.6 + v * 5, A.currentTime, .3); },
  pad(name, lv = .1, t = 3) { if (!A) return; const c = CH[name]; if (c) L.v.forEach((p, i) => { p[0].frequency.setTargetAtTime(c[i], A.currentTime, 1.4); p[1].frequency.setTargetAtTime(c[i] * 1.004, A.currentTime, 1.4); }); set(L.pad.gain, c ? lv : 0, t); },
  // The two notes of the signal. `under`: the low answer from the water. Lights without a reflection do not have it.
  note(i, { gain = .2, pan: px = 0, under = 1, at = 0 } = {}) {
    if (!A || voices > 14 || gain < .004) return; const t = A.currentTime + at + .01, fr = i ? 440 : 587.33, p = pan(px); p.connect(bus); const send = g(.7); p.connect(send); send.connect(wet);
    const one = (q, a, d, ty) => { const o = A.createOscillator(), k = g(0); o.type = ty; o.frequency.value = q; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(a, t + .07); k.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(k); k.connect(p); o.start(t); o.stop(t + d + .05); voices++; o.onended = () => { voices--; o.disconnect(); k.disconnect(); }; };
    one(fr, gain, 1.15, 'sine'); one(fr * 2, gain * .12, .5, 'sine'); if (under > .1) { one(fr / 2, gain * .8 * under, 1.7, 'sine'); one(fr / 4, gain * .5 * under, 1.9, 'triangle'); }
  },
  bell(gain, px = 0) { if (!A || voices > 14 || gain < .003) return; const t = A.currentTime + .01, p = pan(px), fr = 402 * (1 + (Math.random() - .5) * .006); p.connect(bus); const s = g(.5); p.connect(s); s.connect(wet); [[1, 1, 2.6], [2.02, .4, 1.8], [2.74, .32, 1.3], [5.1, .1, .5], [.5, .3, 3]].forEach(([m, a, d]) => { const o = A.createOscillator(), k = g(0); o.frequency.value = fr * m; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(gain * a, t + .012); k.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(k); k.connect(p); o.start(t); o.stop(t + d + .05); voices++; o.onended = () => { voices--; o.disconnect(); k.disconnect(); }; }); },
  thud(v) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), l = f('lowpass', 170), k = g(0); s.buffer = brown; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(.5 * v, t + .02); k.gain.exponentialRampToValueAtTime(.0001, t + .5); s.connect(l); l.connect(k); k.connect(bus); s.start(t, Math.random() * 3); s.stop(t + .6); },
  rush(v) { if (!A) return; set(L.rush.o.gain, v * v * .085, .35); },   // water along the hull
  // the bow drops onto a wave: a soft thump, then the hiss of what it threw up
  slap(v) { if (!A) return; const t = A.currentTime; for (const [ty, fr, q, a, up, d] of [['lowpass', 210, .7, .30, .03, .42], ['bandpass', 1500, .5, .075, .10, 1.0]]) { const s = A.createBufferSource(), l = f(ty, fr, q), k = g(0); s.buffer = brown; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(a * v, t + up); k.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(l); l.connect(k); k.connect(bus); s.start(t, Math.random() * 4); s.stop(t + d + .05); } },
  // old timber working in the swell
  creak(v) { if (!A || voices > 12) return; const t = A.currentTime, d = .35 + Math.random() * .5, o = A.createOscillator(), m = A.createOscillator(), mg = g(16 + Math.random() * 14), l = f('bandpass', 520 + Math.random() * 420, 5), k = g(0), p = pan((Math.random() - .5) * .8), fr = 58 + Math.random() * 46; o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * (.8 + Math.random() * .5), t + d); m.frequency.value = 11 + Math.random() * 9; m.connect(mg); mg.connect(o.frequency); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v, t + d * .4); k.gain.linearRampToValueAtTime(0, t + d); o.connect(l); l.connect(k); k.connect(p); p.connect(bus); o.start(t); m.start(t); o.stop(t + d + .05); m.stop(t + d + .05); voices++; o.onended = () => { voices--; k.disconnect(); }; },
  lap(v, px) { if (!A || v < .004) return; const t = A.currentTime, s = A.createBufferSource(), l = f('bandpass', 380 + Math.random() * 380, .8), k = g(0), p = pan(px ?? (Math.random() - .5) * 1.4); s.buffer = brown; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v, t + .16); k.gain.exponentialRampToValueAtTime(.0001, t + .95); s.connect(l); l.connect(k); k.connect(p); p.connect(bus); s.start(t, Math.random() * 4); s.stop(t + 1); },
  duck(k) { if (A) set(bus.gain, mix(.25, 1, k), .3); },
};
