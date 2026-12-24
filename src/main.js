import * as THREE from 'three';
import { cl, mix, ss, ease, angd, TAU, Script } from './util.js';
import { input, initInput } from './input.js';
import { lamps, makeGlow, Lamp, P2 } from './lamps.js';
import { sea, makeWater } from './water.js';
import { WIND } from './sea.js';
import { Hull, sail, collide } from './phys.js';
import { C, foam, makeSky, Section, makeBeacon, makeBuoy, makeBoat, makeHarbor, makeCrate, nameplate, PLATE } from './world.js';
import { makeFx } from './fx.js';
import { makePost, VOL } from './post.js';
import { makeShade } from './shade.js';
import { bake, FLAME } from './surfaces.js';
import { audio } from './audio.js';

const $ = id => document.getElementById(id), DBG = /[?&]debug/.test(location.search);
// ---------- options ----------
const KEY = 'no_reflection_options', opt = { vol: 70, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches };
try { Object.assign(opt, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const saveOpt = () => { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch {} };
// ---------- renderer ----------
const canvas = $('c'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { document.body.innerHTML = '<main class="scr"><div class="col"><h2>This game needs WebGL 2</h2><p>Please open it in a current version of Chrome, Edge, Firefox or Safari, with hardware acceleration turned on.</p></div></main>'; throw e; }
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = true; renderer.setClearColor(0x000000, 1);
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(C.fog.clone(), .011);
const cam = new THREE.PerspectiveCamera(55, 1, .3, 1400); cam.layers.enable(1); cam.layers.enable(2);
bake(renderer); canvas.addEventListener('webglcontextrestored', () => { bake(renderer); water.stale(); });
const post = makePost(renderer, C), water = makeWater(scene, C), waves = water.waves, sky = makeSky(scene), glow = makeGlow(scene, C), fx = makeFx(scene, C, water);
const hemi = new THREE.HemisphereLight(0xa9ccd8, 0x101b20, .8), moon = new THREE.DirectionalLight(0xb4d3e4, 1.0); moon.position.set(-60, 70, -40);
const pl1 = new THREE.PointLight(0xffb562, 0, 26, 1.5), pl2 = new THREE.PointLight(0xffb562, 0, 46, 1.5); scene.add(hemi, moon, pl1, pl2); for (const l of [hemi, moon, pl1, pl2]) l.layers.enableAll();
let W = 1, H = 1, scale = 1, starPx = 2;
function resize() { W = innerWidth; H = innerHeight; const pr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.6e6 / (W * H)))) * scale; renderer.setPixelRatio(1); const w = Math.max(2, W * pr | 0), h = Math.max(2, H * pr | 0); renderer.setSize(w, h, false); post.size(w, h); water.size(w * .5, h * .5); cam.aspect = W / H; starPx = Math.max(1.4, h / 620); fx.U.uS.value = h / 720 * 1.4; }
addEventListener('resize', resize);
// ---------- game state ----------
const G = { t: 0, mode: 'warn', reduced: opt.reduced, ctrl: false, cap: 1, lampFog: 1 / 260, haze: 1, sig: 0, hold: 0, lastTap: -9, lastFlare: -9, choice: false, gate: null, wrong: [0, 0, 0], ck: { ch: 'start', i: 0 }, quiet: false, auto: null, boost: 1, ending: null };
const E = { fogD: .011, stars: 0, rough: .3, wind: .5, mir: 1, haze: 1, lf: 1 / 260, veil: 1, exp: 1, clear: 0, me: 0 }, ET = { ...E }, ER = { fogD: .35, stars: .3, rough: .55, wind: .4, mir: .45, haze: .5, lf: .4, veil: 1, exp: 1.6, clear: .3, me: .35 };
const FOG0 = C.fog.clone(), ZEN0 = C.zen.clone(), FOG1 = new THREE.Color(0x1a323d), ZEN1 = new THREE.Color(0x060f17);
const boat = makeBoat(scene, true), shade = makeShade(boat.geo), hull = new Hull(), B = { x: 0, z: 0, h: 0, v: 0, s: 0, w: 0, y: 0, helm: 0, thr: 0, acc: 0, shake: 0 }, own = boat.lamp; own.to = 1; own.rate = 4;
const fisher = makeBoat(scene, false), hullF = new Hull(), FS = { x: 0, z: 0, h: 0, v: 0, lane: 0, on: false };
const LH = new Lamp({ x: 0, y: 25, z: -470, power: 5, size: 1.7, ember: .1, rate: 1 });
const FAR = Array.from({ length: 5 }, () => Object.assign(new Lamp({ y: 4.75, power: 1.6, reflect: 0, ember: .55, rate: 1.6 }), { lie: 0 }));   // the ones who followed your light, one for each false light at the forks. lie: 1 once the water takes it
// ---------- places ----------
const S1 = new Section(scene, 5), S1B = [[6, 24], [-28, 118], [26, 214]];
S1.row(1, 70, 62, 74); S1.row(-72, 166, -13, 168); S1.row(27, 262, 68, 258); for (const s of [-1, 1]) S1.row(s * 72, -30, s * 74, 262, 15, 6.5, 1.3);
const FK = [{ xs: [-34, 34], bd: 40, ld: 190, w: 66 }, { xs: [-56, 0, 56], bd: 110, ld: 265, w: 90 }, { xs: [-56, 0, 56], bd: 70, ld: 225, w: 90 }].map((f, i) => {
  const s = new Section(scene, 31 + i * 9), L = f.ld; f.s = s; f.b = f.xs.map(() => makeBeacon(scene)); f.buoy = makeBuoy(scene); f.lit = false; f.tru = 0;
  if (i) { for (const q of [-1, 1]) { s.row(q * 28, L - 26, q * 28, L + 6, 8, 3.6, .55); s.row(q * 34, 14, q * 94, 96, 10, 5.5, 1.2); s.row(q * 95, 104, q * 92, L + 14, 13, 6.5, 1.3); } }
  else { s.row(0, L - 34, 0, L + 6, 8, 3.8, .6); for (const q of [-1, 1]) s.row(q * 73, 6, q * 66, L + 12, 14, 6.5, 1.3); }
  return f; });
const S3 = new Section(scene, 88), HB = makeHarbor(S3), S3B = [[9, 62], [-15, 208], [-9, 309]], cb = S3B.map(() => makeBuoy(scene)), sb = S1B.map(() => makeBuoy(scene)), box = makeCrate(scene); LH.bulb = HB.bulb; nameplate(sb[1], true); nameplate(cb[2]);
for (const q of [-1, 1]) { S3.row(q * 32, 12, q * 60, 60, 11, 4.5); S3.row(q * 66, 70, q * 74, 300, 32, 4.5, .8); }
const secs = [S1, ...FK.map(f => f.s), S3]; let sec = S1;
const D = () => sec.z0 - B.z, near = (b, r) => Math.hypot(b.g.position.x - B.x, b.g.position.z - B.z) < r;
// ---------- words ----------
const say = {}; for (const id of ['cap', 'recv', 'hint']) say[id] = { el: $(id), t: 0 };
function put(id, s, dur) { const o = say[id]; o.t = dur; if (o.s !== s) { o.s = s; o.el.innerHTML = s; } o.el.classList.toggle('on', !!s); }
const cap = (s, d = 4.2) => { put('cap', s, d); return d + .5; }, recv = (s, d = 3.2) => { put('recv', s, d); say.recv.el.classList.toggle('old', s[0] === '…'); audio.radio(d); return d + .35; }, hint = (s, d = 9) => { put('hint', s, d); return 0; };
const hush = () => { for (const id in say) if (say[id].t > 0 || say[id].s) { say[id].t = 0; say[id].el.classList.remove('on'); } };
const SPC = n => input.touch ? (n === 2 ? '<kbd>Tap the lamp</kbd> twice' : '<kbd>Hold the lamp</kbd>') : (n === 2 ? 'Tap <kbd>Space</kbd> twice' : 'Hold <kbd>Space</kbd>');
const dots = { in: $('r-in').querySelectorAll('i'), out: $('r-out').querySelectorAll('i') }, dt0 = { in: [-9, -9], out: [-9, -9] };
// ---------- signals ----------
let Q = []; const at = (d, f) => Q.push({ t: G.t + d, f });
const from = (x, z) => { const dx = x - cam.position.x, dz = z - cam.position.z; return { d: Math.hypot(dx, dz), az: Math.atan2(dx, -dz) - rig.yawNow }; };   // where something is heard: distance and direction
const heard = l => { const o = from(l.x, l.z); o.gain = .3 * Math.min(1.2, l.power) / (1 + o.d / 90); return o; };
function blink(list, { strip = true, loud = 1 } = {}) {   // every light that is not yours: two pulses, two notes, two marks on the receiver
  list.forEach((l, j) => { l.blink(G.t); for (const i of [0, 1]) at(i * P2, () => { const h = heard(l); audio.note(i, { ...h, gain: h.gain * loud / Math.sqrt(list.length), under: l.reflect, at: j * .05 }); }); });
  if (strip) for (const i of [0, 1]) at(i * P2, () => { dt0.in[i] = G.t; if (!i) dt0.in[1] = -9; });
}
input.onDown = () => {
  G.hold = 0; $('sbtn').classList.add('dn'); if (G.quiet) return; audio.lamp('down');
  const second = G.t - G.lastTap < 1.5 && G.lastTap > 0; if (G.t - G.lastFlare > .42) { own.flare(G.t); G.lastFlare = G.t; audio.note(second ? 1 : 0, { gain: .12, az: .4, d: 2, under: E.me }); }
  if (second) { dt0.out[1] = G.t; G.lastTap = -9; G.sig++; if (G.choice && G.hold < .4) G.want = 'a'; } else { dt0.out[0] = G.t; dt0.out[1] = -9; G.lastTap = G.t; }
};
input.onUp = cut => { if (!cut && !G.quiet) audio.lamp('up'); G.hold = 0; $('sbtn').classList.remove('dn', 'out'); };
// ---------- scripts ----------
let main = null; const side = []; const run = g => { main = new Script(g); }, also = g => side.push(new Script(g));
const until = (f, max = 1e9) => { const t0 = G.t; return () => f() || G.t - t0 > max; };
const idle = () => say.cap.t <= 0 && say.recv.t <= 0;   // nothing is being said
const signalled = max => { const s = G.sig; return until(() => G.sig > s, max); };
const check = c => { G.ck = c; };
function* stage1(i) {
  LH.to = 1; also(function* () { for (;;) { yield 7.5; if (!G.busy) blink([LH], { loud: .7 }); } }());
  if (!i) {
    yield 1; const x = B.x, z = B.z; hint(input.touch ? 'Drag on the left to steer.' : 'Steer with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrow keys.', 40);
    also(function* () { yield () => Math.hypot(B.x - x, B.z - z) > 7; if (say.hint.s && /teer/.test(say.hint.s)) hint('', 0); }());
    yield cap('02:13. The last mile home.', 3.4); yield cap('The keeper taught you a rhyme.', 3.4); blink([LH]); yield .6; yield cap('Two blinks means come home.', 4);
  }
  G.gate = S1B[2][1] + 50;
  for (; i < 3; i++) {
    const b = sb[i], nx = i < 2 ? sb[i + 1] : FK[0].buoy; yield () => near(b, 22) || D() > S1B[i][1] + 6; check({ ch: 'start', i });
    const s = G.sig; if (i < 2) hint(i ? 'Signal again. ' + SPC(2) + '.' : 'Answer the light. ' + SPC(2) + '.', 60); yield until(() => G.sig > s || D() > S1B[i][1] + 34, i < 2 ? 1e9 : 7);
    if (G.sig === s && i === 2) { hint(SPC(2) + ' to signal.', 30); yield () => G.sig > s || D() > S1B[i][1] + 34; }
    hint('', 0); G.busy = true; yield 1; blink([LH, nx.lamp]); nx.lamp.to = 1; yield 1.2; G.busy = false;
    yield cap(['It answers. A buoy lights up ahead.', 'The next one lights. Follow it.', 'One more. The harbor is close.'][i], 3.8);
    if (i < 2) yield cap(['Fine rain. Your sleeves stay dry.', 'A name is cut into the iron. You don\'t stop.'][i], 3.6);
  }
  start('fork', 0, true);
}
const T1 = [['Two lights answer.', 'The same blink. The same two notes.', 'Only one of them is real.', 'Something out here has learned your signal.'], ['Three lights, far off in the fog.', 'Your own lamp is too bright to see past.'], ['Rough water. It breaks every light to pieces.', 'Wait for the sea to lie still. Then look.', 'You were never good at waiting.']];
const T2 = [['This one lies on the water. It is real.', 'The other light never touched the sea.', 'Look below. That was the second line.'], ['It lies on the water. It is real.', 'You have learned to look down.', '…Haskel here. Are you the harbor?', 'Dim your own. You remember that one too.'], ['Real. Its light lies long on the water.', 'The harbor is just ahead.', 'There was a last line. You can\'t find it.']];
const T0 = [['…Wren? Love, Tam\'s taken the little boat.'], ['…I see your lamp, Wren.', '…Watch Wren\'s light, Tam.'], ['…Tam\'s in, love. Now you.', '…Not yet. Wait for it to lie still.']];   // the receiver. A call that starts with … is from that night, not from this one
function light(f) { f.lit = true; f.b.forEach(b => { b.lamp.to = 1; }); blink(f.b.map(b => b.lamp)); }
function deal(f) { let n; do n = Math.random() * f.xs.length | 0; while (f.last != null && n === f.last && f.xs.length > 2 && Math.random() < .7); f.last = f.tru = n; f.b.forEach((b, i) => b.real(i === n)); }
function* fork(k, again) {
  const f = FK[k], w = G.wrong[k], far = f.ld - (k === 1 ? 85 : 60); LH.to = 0; G.gate = again ? far : f.bd + (k === 1 ? 0 : 15); if (!k && again && w === 1) recv('…Saltmere? Is that you, Saltmere?', 4);
  also(function* () { yield () => D() > f.bd - 18; f.buoy.lamp.to = 1; }());   // lit as you come up to it, even while the calls are still going
  if (!again) { if (k === 1) adrift(f); for (const l of T0[k]) yield recv(l, 3.4); if (k === 1) { yield () => box.z > B.z - 24; yield cap('A fish crate adrift. The knot on it is one you tie.', 4.4); } }
  yield () => D() > f.bd - 18; check({ ch: 'fork', i: k });
  if (!again) yield cap(['The lighthouse is gone. Fog took it.', 'Another buoy. The fog is thicker here.', 'The wind turns. The sea gets up.'][k], 3.2); G.gate = far;
  const s = G.sig; if (!f.lit) { hint(SPC(2) + ' to signal.', 60); yield () => G.sig > s || D() > f.bd + 40; hint('', 0); yield .9; light(f); yield 1.6; }
  also(function* () { while (f.lit) { yield 5.2; if (f.lit) blink(f.b.map(b => b.lamp), { loud: .75, strip: false }); } }());
  also(function* () { while (f.lit) { yield signalled(); yield .8; if (f.lit) blink(f.b.map(b => b.lamp)); } }());
  if (!again) for (const l of T1[k]) yield cap(l, 3.3); else if (w < 2) { yield idle; yield cap('The lights are back. Look again.', 3); }
  if (k === 1) { const h = own.on; hint(SPC(1) + ' to put your lamp out.', 26); G.gate = null; yield until(() => own.on < .25, 26); hint('', 0); G.gate = f.ld - 60; if (!again) { yield cap('In the dark, the water shows more.', 3.6); yield cap('Yet the water beside you gets no darker.', 3.8); } }
  G.gate = null; if (w >= 2) hint('Look at the water below each light. A real light lies on it.', 60); else if (w === 1 && k !== 1) hint('Look below the lights.', 8);
}
function* wrong(k, i) {
  const f = FK[k]; G.ctrl = false; f.lit = false; G.wrong[k]++; hush(); f.b[i].lamp.rate = 6; f.b.forEach((b, j) => { if (j === f.tru) b.lamp.to = 0; else b.leave(); }); ET.fogD = .05; audio.veil(1); yield .25; cap(G.wrong[k] > 1 ? 'Nothing under this one either.' : 'There was nothing under that light.', 2.6); yield .55; $('fade').classList.add('on'); yield 1.15;
  f.b[i].lamp.rate = 2.2; enter({ ch: 'fork', i: k }, true); yield 0;
}
function* right(k, i) {
  const f = FK[k]; f.lit = false; f.done = true; hush(); side.length = 0; f.b.forEach((b, j) => { if (j !== i) b.leave(); }); blink([f.b[i].lamp]);
  G.gate = f.ld + 45; if (k === 2) roughAt(.1); yield .7; for (const l of T2[k]) yield l[0] === '…' ? recv(l, 3.4) : cap(l, 3.4); start(k < 2 ? 'fork' : 'act3', k + 1, true);
}
const roughAt = v => { ET.rough = v; };
function* act3() {
  Object.assign(ET, { fogD: .0028, stars: 1, rough: .0, wind: .1, haze: .55, lf: 1 / 620, veil: 1, clear: 1 }); LH.to = 1; audio.pad('still', .10, 4); quay(1); G.gate = 128; fisherAt(-19, 168, .5); fisher.lamp.to = 1; also(function* () { yield () => D() > S3B[0][1] - 12; cb[0].lamp.to = 1; }());
  yield 1.5; yield cap('The fog lets go of the water.', 3.6); yield () => D() > 26; blink([LH, cb[0].lamp]); cb[0].lamp.to = 1; yield 2.4; yield cap('The harbor answers.', 3); yield cap('You had not signaled yet.', 3.8);
  let asked = 0; also(function* () { yield signalled(); yield 2.2; asked = 1; }()); const none = function* () { if (asked === 1) { asked = 2; yield cap('No answer.', 2.6); } };   // you may signal at any time; the silence is noticed at the next gap in the story
  yield () => D() > S3B[0][1] - 8; check({ ch: 'act3', i: 0 }); cb[1].lamp.to = 1; cb[2].lamp.to = 1;
  yield () => D() > 112; G.gate = 172; yield* none(); yield cap('A fishing boat. Its lamp lies on the water, like a road.', 3.8); yield recv('Tam, you\'re closest. Lamp out. Stay put.', 3.4); yield () => D() > 137; fisher.lamp.to = 0; G.gate = 205; yield 1.3; yield cap('It puts its lamp out as you come near.', 3.8);
  yield recv('Mum. It\'s right beside me.', 3); yield recv('Don\'t look at it. Watch my light.', 3.2); G.gate = 262;
  yield () => D() > 196; yield* none(); blink([LH]); yield 1.4; yield recv('Harbor to all boats.', 2.6); yield recv('There is a light in the channel.', 3.2);
  also(function* () { const o = HB.wins.slice().sort((a, b) => (a.z + Math.abs(a.x) * .4) - (b.z + Math.abs(b.x) * .4)); for (const w of o) { w.to = 0; const p = from(sec.x0 + w.x, sec.z0 - w.z); audio.shutter(p.az); yield .34; } }());
  also(function* () { yield 2; for (const q of HB.lampsQ.slice(2)) { q.lamp.to = 0; yield .8; } }());
  yield recv('It blinks twice, like ours.', 3.4); yield recv('Same light. Eleventh winter.', 3.4); yield () => D() > 252; G.auto = { x: 1.2, d: 301, v: 5.2, stop: 26 }; G.ctrl = false; yield cap('One by one, the windows go dark.', 3.6);
  yield () => D() > 280; recv('Look at the water under it.', 6); rigTo('look'); yield () => D() > 297; yield 2.4; hint(SPC(2) + '.', 20); yield signalled(11); hint('', 0); yield 2.6;
  yield cap('The buoy has a light below it. So do the stars.', 4); yield cap('Under your lamp there is only water.', 4.4); yield cap('All night you looked under every light but one.', 4.6); yield 1; yield cap('No one is calling you. They are talking about you.', 4.6);
  readName(cb[2]); yield 2; yield cap('This time you read the name on the buoy. Wren.', 4.8);
  rigTo('follow'); yield 1.1; G.auto = null; G.ctrl = true; G.gate = 420; yield recv('Don\'t follow it, Tam. Haskel did.', 3.4); yield cap('Haskel asked if you were the harbor.', 3.8); yield cap('They learned that blink from you.', 4); yield () => D() > 404; start('mouth', 0, true);
}
function* mouth() {
  check({ ch: 'mouth', i: 0 }); G.ctrl = false; G.auto = { x: 0, d: 424, v: 4.2, stop: 16 }; rigTo('mouth'); yield () => D() > 418; yield .6; blink([LH]); yield 2.2;
  yield cap('The lighthouse blinks twice.', 3); yield cap('To them it means come home.', 3.2); yield cap('To you it means stay away.', 3.8);
  yield recv('It\'s Mum, Wren. Blink twice and I\'ll open.', 4.2); yield cap('The last line comes back. Nothing under? Let it go.', 4.6); yield cap('You thought she meant the other lights.', 4);
  audio.pad('none', 0, 2); hint(`${SPC(2)} to ask them to let you in.<br>${SPC(1)} to let your lamp go out.`, 1e6); G.lastTap = -9; G.hold = -1; G.want = null; G.choice = true; also(function* () { for (;;) { yield 9; if (G.choice) blink([LH], { loud: .6 }); } }());
  yield () => G.want; const w = G.want; G.choice = false; hint('', 0); side.length = 0; hush(); run(w === 'a' ? endA() : endB());
}
function* endA() {   // everyone welcomes you in, and the harbor becomes what you are
  G.ending = 'a'; G.quiet = true; audio.pad('home', .13, 3); yield 1.8; blink([LH]); yield 2.4; yield recv('Come home, Wren.', 3.2);
  also(function* () { for (const q of HB.lampsQ) { q.lamp.to = 1; yield .5; } }()); also(function* () { const o = HB.wins.slice().sort((a, b) => a.z - b.z); for (const w of o) { w.to = 1.15; yield .28; } }());
  HB.ppl.visible = true; G.auto = { x: 0, d: 524, v: 5.4, stop: 40 }; rigTo('home'); yield cap('A window lights. Then another.', 4); yield () => D() > 446; audio.bell(.20, { az: .35, d: 40, big: true });
  yield cap('Someone rings a bell for you.', 3.8); ET.mir = 0; also(function* () { for (const q of HB.lampsQ) { q.fade = 1; yield .75; } }()); LH.fade = 1; audio.bell(.16, { az: .3, d: 45, big: true });
  fisherAt(-8, D() - 22, 0); FS.lane = -8; FS.v = 8.5; fisher.lamp.on = fisher.lamp.reflect = 0; yield cap('They are so glad. They wave, and call your name.', 4.4); fisher.lamp.to = 1; yield cap('Tam\'s lamp comes back. Nothing lies under it.', 4.2); yield 1.2; rigTo('home2'); yield cap('Your mother does not wave. She looks at the water.', 4.6); yield cap('No one else looks down.', 5); yield 3; endCard('a');
}
function* endB() {   // you keep the channel dark, somebody else gets home, and the water finally shows you
  G.ending = 'b'; G.quiet = true; own.to = 0; own.rate = 3; audio.pad('away', .12, 4); yield 1; audio.bell(.06, { az: -.4, d: 120 }); yield cap('Your lamp goes out.', 3.4);
  fisherAt(-8, 300, 0); FS.v = 6.2; FS.on = true; fisher.lamp.on = 0; fisher.lamp.to = 1; G.auto = { x: 20, d: 250, v: 3.6, stop: 0 }; rigTo('leave'); yield cap('The dark is not as dark as you thought.', 4.2);
  yield until(() => D() - (sec.z0 - FS.z) < 38, 14); yield cap('A boat comes by, going home.', 4); yield cap('That night, your light brought Tam home.', 4); yield cap('Tonight, your dark does.', 4); yield until(() => sec.z0 - FS.z > 392, 14); blink([LH]); yield 2; const w = cap('Behind you, the light blinks twice.', 4);
  also(function* () { for (const w of HB.wins) { w.to = .9; yield .2; } }()); quay(1); yield w; rigTo('far'); G.auto.v = 1.4; farOut(); yield 3.4; also(function* () { for (const l of FAR) { l.lie = 1; yield .45; } yield .5; blink(FAR, { strip: false, loud: .7 }); }()); yield cap('Far out, other lights lie down on the water.', 5);
  also(function* () { for (const l of FAR) { l.to = 0; yield .6; } }()); yield recv('Goodnight, Wren.', 3.4); rigTo('under'); yield 2.4; ET.me = 1; audio.answer(); $('clock').textContent = '02:14'; yield 2; yield cap('And on the black water, for the first time,', 3.6); yield cap('there is a boat under yours.', 5.2); rigTo('after'); G.auto.v = .5; yield 3.4; endCard('b');
}
function quay(v) { HB.lampsQ.forEach(q => { q.lamp.to = v; q.fade = 0; q.lamp.reflect = 1; }); LH.fade = 0; LH.reflect = 1; }
function adrift(f) { const q = B.x - f.s.x0; box.place(Math.abs(q) < 9 ? f.s.x0 + q * .3 + 3.6 : B.x - 3.6 * Math.sign(q), f.s.z0 - Math.max(D() + 26, f.bd - 4), -.45); }   // just before the buoy, where you come upon it as the calls end
function farOut() { for (const b of [cb[0], cb[1]]) { b.lamp.to = 0; also(function* () { yield () => b.lamp.on < .02; b.g.visible = false; }()); } [[-36, 165], [42, 145], [-24, 140], [58, 175], [-2, 150]].forEach(([x, d], i) => { const l = FAR[i]; l.x = S3.x0 + x; l.z = S3.z0 - d; l.lie = l.reflect = 0; l.to = 1; }); }   // back down the channel, the way you came
function fisherAt(x, d, h) { FS.lane = 0; fisher.lamp.reflect = 1; FS.x = S3.x0 + x; FS.z = S3.z0 - d; FS.h = h; FS.v = 0; FS.on = true; fisher.g.visible = true; hullF.reset(); fisher.reset(); }
// ---------- chapters ----------
function world(ch, i) {   // which places exist right now
  const on = ch === 'start' || ch === 'title' ? [0, 1] : ch === 'fork' ? [i, i + 1, i + 2] : [3, 4]; secs.forEach((s, j) => { s.g.visible = on.includes(j) && !!(j < 2 || s.set); });
  FK.forEach((f, j) => { const v = on.includes(j + 1) && !!f.s.set; f.buoy.g.visible = v; f.b.forEach(b => { b.g.visible = v && !b.gone; if (!b.g.visible) { b.lamp.to = b.lamp.on = 0; } }); if (!f.buoy.g.visible) f.buoy.lamp.to = f.buoy.lamp.on = 0; });
  sb.forEach(b => { b.g.visible = on[0] === 0; if (!b.g.visible) b.lamp.to = b.lamp.on = 0; }); cb.forEach(b => { b.g.visible = on.includes(4) && !!S3.set; if (!b.g.visible) b.lamp.to = b.lamp.on = 0; }); if (!on.includes(4)) { fisher.g.visible = FS.on = false; fisher.lamp.to = fisher.lamp.on = 0; HB.lampsQ.forEach(q => { q.lamp.to = q.lamp.on = 0; }); }
}
function placeFork(k, x, z) { const f = FK[k]; f.s.place(x, z); f.s.set = true; f.b.forEach((b, i) => b.place(x + f.xs[i], z - f.ld)); f.buoy.place(x, z - f.bd); }
function placeEnd(x, z) { S3.place(x, z); S3.set = true; cb.forEach((b, i) => b.place(x + S3B[i][0], z - S3B[i][1])); for (const q of HB.lampsQ) { q.lamp.x = x + q.x; q.lamp.y = 5.7; q.lamp.z = z - q.d; } }
const beaconPos = (k, i) => FK[k].b[i].g.position;
function start(ch, i = 0, flow = false) {   // flow: carried on from the chapter before, nothing jumps
  if (ch !== 'fork' || i !== 1 || flow) box.g.visible = false; side.length = 0; G.busy = false; G.choice = false; G.want = null; G.gate = null;
  // nothing further along the route exists yet: a second run must not show places left over from the first
  const ahead = ch === 'start' ? 0 : ch === 'fork' ? i : 3; FK.forEach((f, j) => { if (j > ahead) f.s.set = false; if (j > ahead || (j === ahead && !(flow && ch === 'fork'))) f.b.forEach(b => { b.lamp.to = b.lamp.on = 0; }); }); if (ahead < 3) S3.set = false;
  if (ch === 'start') { sec = S1; world('start', 0); run(stage1(i)); }
  if (ch === 'fork') { const f = FK[i]; if (flow && i) { const p = beaconPos(i - 1, FK[i - 1].tru); placeFork(i, p.x, p.z); } sec = f.s; f.lit = f.done = false; G.wasLit = null; deal(f); world(ch, i); Object.assign(ET, [{ fogD: .0115, rough: .16, wind: .4, veil: 1 }, { fogD: .0155, rough: .2, wind: .4, veil: .05 }, { fogD: .0125, rough: 1, wind: 1, veil: .55 }][i], { stars: 0, haze: 1, lf: [1 / 240, 1 / 190, 1 / 240][i], clear: 0, mir: 1, me: 0 }); audio.pad('night', .05 + i * .015, 5); run(fork(i, !flow)); }
  if (ch === 'act3') { if (flow) { const p = beaconPos(2, FK[2].tru); placeEnd(p.x, p.z); } sec = S3; world(ch, i); HB.wins.forEach(w => { w.to = 1; w.on = flow ? 0 : 1; }); run(act3()); }
  if (ch === 'mouth') { sec = S3; world(ch, i); if (!flow) { quay(0); HB.lampsQ.slice(0, 2).forEach(q => { q.lamp.to = 1; }); HB.wins.forEach(w => { w.to = w.on = 0; }); cb.forEach(b => { b.lamp.to = 1; }); } run(mouth()); }
}
function enter(c, back = false) {   // go to a buoy: used by wrong turns, by the pause menu and after an ending
  $('fade').classList.add('on'); hush(); audio.veil(0); Q = []; G.quiet = false; G.auto = null; G.cap = 1; G.ending = null; G.ck = c; own.to = own.on = 1; own.rate = 4; own.p = []; $('clock').textContent = '02:13'; $('end').hidden = true; $('hud').hidden = false; HB.ppl.visible = false; input.clear(); lamps.forEach(l => { l.p = []; });
  Object.assign(ET, { mir: 1, me: 0 }); FS.v = 0; for (const l of FAR) l.to = l.on = l.lie = l.reflect = 0;
  let x, d; if (c.ch === 'start') { S1.place(0, 0); S1.set = true; sb.forEach((b, i) => { b.place(S1B[i][0], -S1B[i][1]); b.lamp.to = b.lamp.on = i <= c.i ? 1 : 0; }); placeFork(0, 0, -270); FK[0].buoy.lamp.to = FK[0].buoy.lamp.on = 0; world('start', 0); [x, d] = c.i ? [S1B[c.i][0] + 3, S1B[c.i][1] - 14] : [0, 0]; if (!c.i) { G.wrong = [0, 0, 0]; } Object.assign(ET, { fogD: .011, stars: 0, rough: .3, wind: .5, haze: 1, lf: 1 / 230, veil: 1, clear: 0 }); audio.pad('night', .04, 4); }
  if (c.ch === 'fork') { x = 5; d = FK[c.i].bd - 15; if (!FK[c.i].s.set) placeFork(c.i, 0, 0); } if (c.ch === 'act3') { x = 0; d = S3B[0][1] - 20; } if (c.ch === 'mouth') { x = 0; d = 398; } if (c.ch === 'act3' || c.ch === 'mouth') if (!S3.set) placeEnd(0, 0);
  start(c.ch, c.i, false); if (c.ch === 'mouth') Object.assign(ET, { fogD: .0028, stars: 1, rough: 0, wind: .1, haze: .55, lf: 1 / 620, veil: 1, clear: 1 }); if (c.ch === 'mouth' || c.ch === 'act3') { LH.to = 1; quay(c.ch === 'act3' ? 1 : 0); if (c.ch === 'mouth') { fisherAt(-19, 168, .5); fisher.lamp.to = fisher.lamp.on = 0; audio.pad('still', .1, 3); HB.lampsQ.slice(0, 2).forEach(q => { q.lamp.to = 1; }); } }
  B.x = sec.x0 + x; B.z = sec.z0 - d; B.h = B.v = B.s = B.w = B.helm = B.shake = 0; hull.reset(); hullF.reset(); boat.reset(); fisher.reset(); waves.clear(); fx.clear(); Object.assign(E, ET); if (c.ch === 'act3') Object.assign(E, { fogD: .0028, stars: 1, rough: 0, clear: 1, haze: .55, lf: 1 / 620 }); rigTo('follow', true); G.ctrl = true; setTimeout(() => $('fade').classList.remove('on'), back ? 120 : 350);
}
// ---------- camera ----------
const RIG = { title: [15, 2.6, .62, .3, 9, 0], follow: [8.6, 3.5, 0, 1.35, 13, 0], look: [7.2, 1.75, .92, .7, .8, 0], mouth: [10.5, 4.2, .12, 3.6, 22, 0], home: [15, 6, .16, 4.4, 34, 0], home2: [34, 17, .3, 3, 30, .17], leave: [12, 3.6, 3.2, 1.9, 1, -.1], far: [11, 2.5, .28, 1.5, 26, 0], under: [9.6, 1.15, 1.62, .55, 0, 0], after: [14, 1.7, 1.75, 3.3, 0, .13] };
const rig = { v: RIG.title.slice(), to: RIG.title.slice(), yaw: 0, yawNow: 0, rate: .55, k: 0, near: 0, p: new THREE.Vector3(), t: new THREE.Vector3(), l: new THREE.Vector3() };   // k: how far the camera has left the boat to look at one thing (p: from where, t: at what, l: lit from where)
function rigTo(n, now) { rig.to = RIG[n].slice(); rig.rate = n === 'follow' ? .9 : .5; rig.near = 0; if (now) { rig.k = 0; rig.v = rig.to.slice(); rig.yaw = B.h; } }
function readName(b) { const s = Math.sin(PLATE), c = Math.cos(PLATE), q = b.g.position, side = cam.aspect > 1 ? .85 : 0; rig.near = 1; rig.p.set(q.x + s * 4.1, 1.62, q.z + c * 4.1); rig.t.set(q.x + c * side, 1.32, q.z - s * side); rig.l.set(q.x + s * 2 + c * 1.1, 2.0, q.z + c * 2 - s * 1.1); }
const tgt = new THREE.Vector3(), pos = new THREE.Vector3();
function camera(dt) {
  for (let i = 0; i < 6; i++) rig.v[i] = ease(rig.v[i], rig.to[i], rig.rate, dt); rig.yaw += angd(rig.yaw, B.h) * (1 - Math.exp(-1.7 * dt)); const [dist0, h, off, ly, ahead, sh] = rig.v, por = cl(1.25 / cam.aspect, 1, 1.75), dist = dist0 * mix(1, por, .6), a = rig.yaw - off; rig.yawNow = a;
  pos.set(B.x - Math.sin(a) * dist, h + B.y * .35, B.z + Math.cos(a) * dist); const by = opt.reduced ? 0 : 1; tgt.set(B.x + Math.sin(rig.yaw) * ahead, ly + B.y * .2 * by, B.z - Math.cos(rig.yaw) * ahead);
  rig.k = cl(rig.k + (rig.near ? dt / 2.6 : -dt / 2)); if (rig.k) { const k = ss(0, 1, rig.k); pos.lerp(rig.p, k); tgt.lerp(rig.t, k); pos.y += Math.sin(k * Math.PI) * 2.6; }   // up and over the boat
  cam.position.copy(pos); cam.fov = 52 * mix(1, por, .28) + (opt.reduced ? 0 : 2.4 * ss(3, 7, B.v)); const sx = cam.aspect < 1 ? (G.mode === 'title' ? -.2 : 0) : sh; cam.setViewOffset(W, H, sx * W, 0, W, H); cam.lookAt(tgt); if (!opt.reduced) { cam.rotateZ(-B.w * .035); if (B.shake > .003) { const k = B.shake * B.shake * .022, t = G.t * 21; cam.rotateX(k * Math.sin(t)); cam.rotateZ(k * Math.sin(t * .83 + 1)); } } cam.updateMatrixWorld();
}
// ---------- boat ----------
const sl = {}, sl2 = {}, stones = []; let surfT = 2, simT = 0, simN = 1, simMs = 0;
const local = (x, z, h, lx, lz, f, ...o) => f(x + lx * Math.cos(h) - lz * Math.sin(h), z + lx * Math.sin(h) + lz * Math.cos(h), ...o);
function wake(x, z, h, v, thrust, dt) {   // a hull presses on the water; bow and propeller whip air into it. The waves do the rest
  const q = cl(Math.abs(v) / 7), c = Math.cos(h), s = Math.sin(h); waves.hull(x + .1 * -s, z + .1 * c, c, s, 2.75, 1.12, (.07 + .25 * cl(q * 1.5)) * dt); if (q < .08 && thrust < .1) return;
  for (const d of [-1, 1]) { local(x, z, h, d * .60, -2.0, (a, b) => waves.froth(a, b, .85, q * q * 11 * dt)); local(x, z, h, d * 1.02, -.4, (a, b) => waves.froth(a, b, .8, q * q * 5 * dt)); local(x, z, h, d * 1.08, 1.4, (a, b) => waves.froth(a, b, .8, q * q * 1.6 * dt)); }
  local(x, z, h, 0, 3.0, (a, b) => { waves.froth(a, b, 1.15, (thrust * 3.4 + q * q * 2.2) * dt); waves.press(a, b, 1.1, -.05 * thrust * dt); });
}
function struck(hit, p = 1) {   // the hull has run into something solid
  if (hit < 1.2 || G.t - (B.hit || 0) < .7) return; B.hit = G.t; const q = cl(hit / 7), c = Math.cos(B.h), s = Math.sin(B.h); audio.thud(q * p); B.shake = Math.max(B.shake, .35 + q * .65); hull.wr -= (B.nx * c + B.nz * s) * hit * .10; hull.wp -= (B.nx * s - B.nz * c) * hit * .05;
  fx.splash(B.px, hull.y + .1, B.pz, B.nx, B.nz, .15 + q * .6, 1.1); waves.froth(B.px, B.pz, 1.8, .4 + q * .7); waves.drop(B.px, B.pz, 1.6, .10 + q * .22);
}
function moveBoat(dt) {
  let st = G.ctrl ? input.steer() : 0, dr = G.ctrl ? input.drive() : 0, vm = 7;
  if (dr > 0 && G.gate !== null) dr *= cl((G.gate - D()) / 40, .1, 1);   // G.gate: how far along this section the story has got to. Nobody outruns a line, and nobody is stopped
  if (G.auto) { const a = G.auto, tx = sec.x0 + a.x - B.x, tz = sec.z0 - a.d - B.z, L = Math.hypot(tx, tz), want = Math.atan2(tx, -tz); if (L > 2.5) st = cl(angd(B.h, want) * 1.6, -1, 1) * cl(L / 7); vm = a.v; dr = a.stop ? cl(L / a.stop) : 1; if (L < 2.5) dr = 0; }
  const n = Math.max(1, Math.ceil(dt * 60)); sea.slope(B.x, B.z, sl); for (let i = 0; i < n; i++) sail(B, dt / n, { drive: dr, steer: st, top: vm, auto: !!G.auto, slope: sl });
  // the current keeps you in the channel: never a wall, never a way to get lost
  const lx = B.x - sec.x0, d = D(), f = FK.find(q => q.s === sec), hw = f ? (sec === FK[0].s ? 62 : mix(34, 86, ss(12, 92, d))) : sec === S1 ? 62 : mix(30, 52, ss(20, 60, d)), ov = Math.abs(lx) - hw; if (ov > 0 && !G.auto) { B.x -= Math.sign(lx) * Math.min(7, ov * 1.2) * dt; B.h += angd(B.h, -Math.sign(lx) * .5) * Math.min(1, ov * .12) * dt; }
  const lo = G.ck.ch === 'start' && sec === S1 ? -14 + (G.ck.i ? S1B[G.ck.i][1] - 20 : 0) : f ? (D() > f.bd - 10 ? f.bd - 34 : -30) : sec === S3 && G.ck.ch === 'act3' ? 24 : -30; if (d < lo && !G.auto) { B.z -= Math.min(7, (lo - d) * 1.2) * dt; }
  if (sec === S3 && !G.auto && d > 430) B.z += (d - 430) * dt * 2;
  // solid things. Rocks do not give; a buoy swings away on its chain, and its bell complains
  stones.length = 0; for (const s of secs) if (s.g.visible) for (const [cx, cd, r] of s.col) { const x = s.x0 + cx, z = s.z0 - cd, l = Math.abs(x - B.x) + Math.abs(z - B.z); if (l > 48 + r) continue; stones.push([x, z, r * .92]); if (l < r * 1.5 + 6) struck(collide(B, dt, x, z, r)); }
  if (f) for (const b of f.b) if (b.g.visible) struck(collide(B, dt, b.g.position.x, b.g.position.z, 2.05));
  for (const b of allB) if (b.g.visible) { const p = b.g.position, h = collide(B, dt, p.x, p.z, 1.12, .5); if (h > .2) { b.m.knock(B.nx, B.nz, h); struck(h, .5); } }
  if (box.g.visible) { const p = box.g.position, h = collide(B, dt, p.x, p.z, .5, .9); if (h > .1) { box.push(B.nx, B.nz, h); if (h > .5 && G.t - (B.bump || 0) > .9) { B.bump = G.t; audio.bump(cl(h / 6), from(p.x, p.z).az); } } }
  // how the boat sits in the sea
  hull.update(dt, B.x, B.z, B.h, { trim: .30 * B.acc + .014 * B.v * Math.abs(B.v), lean: -.085 * B.w * B.v }); B.y = hull.y; B.shake = Math.max(0, B.shake - dt * 1.5); const air = 1.2 + 6 * E.wind, wx = WIND[0] * air, wz = WIND[1] * air, sh = Math.sin(B.h), ch = Math.cos(B.h);
  boat.g.rotation.order = 'YXZ'; boat.g.position.set(B.x, hull.y - .02, B.z); boat.g.rotation.set(hull.pit, -B.h, hull.rol); boat.sync(dt, G.t, wx - sh * B.v, wz + ch * B.v, opt.reduced ? 1 : 0);
  const push = cl(B.thr / 3.3); wake(B.x, B.z, B.h, B.v, push, dt); fx.bow(dt, B.x, hull.y, B.z, B.h, B.v, B.w, push);
  if (hull.slam > 1.7 && G.t - (B.slap || 0) > .8 && B.v > 1) { B.slap = G.t; const q = cl((hull.slam - 1.5) / 2); for (const k of [-1, 1]) local(B.x, B.z, B.h, k * .6, -2.1, (x, z) => fx.splash(x, hull.y + .15, z, k * ch + sh * .5, k * sh - ch * .5, .12 + q * .45, .7)); waves.froth(hull.slamX, hull.slamZ, 1.6, .35 + q * .5); audio.slap(.25 + q * .6); B.shake = Math.max(B.shake, .16 + q * .25); }
  if (fisher.g.visible) { if (FS.v) { const tx = S3.x0 + FS.lane - FS.x, g0 = sec.z0 - FS.z; FS.h = ease(FS.h, g0 > 330 ? Math.atan2(tx * 1.2, 60) : 0, 1, dt); FS.x += Math.sin(FS.h) * FS.v * dt; FS.z -= Math.cos(FS.h) * FS.v * dt; if (g0 > 500) FS.v = ease(FS.v, .01, .6, dt); wake(FS.x, FS.z, FS.h, FS.v, FS.v / 9, dt); if (Math.hypot(FS.x - B.x, FS.z - B.z) < 60) fx.bow(dt, FS.x, hullF.y, FS.z, FS.h, FS.v, 0, FS.v / 12); }
    hullF.update(dt, FS.x, FS.z, FS.h, { trim: .014 * FS.v * FS.v }); fisher.g.position.set(FS.x, hullF.y, FS.z); fisher.g.rotation.set(hullF.pit, -FS.h, hullF.rol, 'YXZ'); fisher.sync(dt, G.t, wx - Math.sin(FS.h) * FS.v, wz + Math.cos(FS.h) * FS.v, opt.reduced ? 1 : 0); }
  const sw = boat.swing, end = sw.n[1].p; audio.boat(dt, { v: B.v, engine: Math.abs(dr) * .45 + cl(Math.abs(B.thr) / 4) * .3 + Math.abs(B.v) / vm * .25, helm: B.helm, wr: hull.wr, wp: hull.wp, rough: E.rough, wind: E.wind, lamp: own.on, swing: Math.hypot(end.x - sw.h.x, end.z - sw.h.z) });
  { const o = from(FS.x, FS.z); audio.other(fisher.g.visible ? cl(FS.v / 7) : 0, o.az, o.d); }
  let bx = 0, bz = 0, bd = 1e9; const nigh = (x, z, r) => { const d = Math.hypot(x - B.x, z - B.z) - r; if (d < bd) { bd = d; bx = x; bz = z; } }; for (const q of stones) nigh(...q); for (const b of allB) if (b.g.visible) nigh(b.g.position.x, b.g.position.z, .8); if (bd < 26) audio.near(dt, Math.max(1, bd), from(bx, bz).az, E.rough);   // water plays around the nearest rock or buoy
  if (sec === S3 && S3.set) audio.quay(dt, ss(250, 460, d), from(S3.x0, S3.z0 - 500).az);
}
function surf(dt) {   // swells break on the nearest rocks
  surfT -= dt * E.rough; if (surfT > 0 || E.rough < .22 || !stones.length) return; surfT = .10 + Math.random() * .35; const s = stones[Math.random() * stones.length | 0], a = Math.atan2(-WIND[0], -WIND[1]) + (Math.random() - .5) * 4.2, nx = Math.sin(a), nz = Math.cos(a), x = s[0] + nx * s[2] * 1.02, z = s[1] + nz * s[2] * 1.02, o = sea.look(x, z, sl2); if (o.h < sea.top * .22) { surfT = .05; return; }
  const q = cl(o.h / sea.top) * (.25 + .75 * E.rough); fx.splash(x, o.h + .1, z, nx, nz, q * .9, 1.6); waves.froth(x, z, 1.8, .5 * q); { const p = from(x, z); audio.surf(q, p.az, p.d); }
}
// ---------- one step ----------
const allB = [...sb, ...FK.map(f => f.buoy), ...cb]; let nSim = 0, dirty = true;
function step(dt) {
  G.t += dt;
  // signal button: tap = blink, hold = lamp out
  if (input.sig && !G.quiet && G.mode === 'play') { G.hold += dt; if (G.hold > .36) { if (own.to) audio.lamp('out'); own.to = 0; $('sbtn').classList.add('out'); if (G.choice) { own.rate = 1.5; if (G.hold > 2.3) G.want = 'b'; } } } else if (!G.quiet) { if (!own.to) audio.lamp('lit'); own.to = 1; own.rate = 4; }
  for (let i = 0; i < Q.length; i++) if (Q[i].t <= G.t) { const q = Q.splice(i--, 1)[0]; q.f(); }
  if (main) main.update(dt); for (let i = side.length - 1; i >= 0; i--) { side[i].update(dt); if (side[i]?.done) side.splice(i, 1); }
  // fork decision: the light you sail to is your answer
  const k = FK.findIndex(f => f.s === sec); if (k >= 0 && G.ctrl) { const f = FK[k], d = D(); if (!f.lit && !f.done && d > f.ld - 60 && main && G.wasLit !== f) { G.wasLit = f; light(f); } if (f.lit) { let best = 0, bd = 1e9; f.b.forEach((b, i) => { const l = Math.hypot(b.g.position.x - B.x, b.g.position.z - B.z); if (l < bd) { bd = l; best = i; } }); if (bd < 16 || d > f.ld + 3) { side.length = 0; run(best === f.tru ? right(k, best) : wrong(k, best)); G.wasLit = null; } } }
  // third fork: the sea lies still for a while, then gets up again. The bell tells you too.
  if (k === 2 && FK[2].lit) { G.cyc = (G.cyc || 0) + dt; const c = G.cyc % 17; roughAt(c < 7.5 ? 1 : .05); } else G.cyc = 3;
  moveBoat(dt); for (const q in E) E[q] = ease(E[q], q === 'exp' ? (own.on > .3 ? 1 : 1.75) : ET[q], ER[q], dt); E.rough = Math.max(0, E.rough);
  sea.rough = E.rough; sea.update(dt); surf(dt); fx.update(dt, 1 + 5 * E.wind);
  simT += dt; if (++nSim % simN === 0) { const t0 = performance.now(); waves.step(simT, B.x, B.z, stones); simT = 0; dirty = true; simMs = mix(simMs, performance.now() - t0, .05); if (simMs > 4.5 && simN < 3) { simN++; simMs = 2; } }   // the wave patch may skip frames on a slow processor: its steps stay exact at any length
  if (sec !== S3) { LH.x = sec.x0 + 14; LH.z = B.z - 470; } else { LH.x = S3.x0 + S3.light[0]; LH.z = S3.z0 - S3.light[2]; } for (const q of HB.lampsQ) if (q.fade) q.lamp.reflect = ease(q.lamp.reflect, 0, 1.1, dt); if (LH.fade) LH.reflect = ease(LH.reflect, 0, .8, dt); for (const l of FAR) l.reflect = ease(l.reflect, l.lie, 1.4, dt);
  HB.update(dt); for (const l of lamps) l.update(G.t, dt, G.reduced); for (const f of FK) for (const b of f.b) b.fade(dt);
  for (const b of allB) if (b.g.visible) { const hit = b.bob(dt, G.t, waves), p = b.g.position; if (Math.abs(p.x - B.x) + Math.abs(p.z - B.z) < 40) waves.press(p.x, p.z, 1.5, (.03 - .10 * b.m.vy) * dt); if (hit && b.lamp.on > .4) { const h = heard(b.lamp), q = cl(.28 + hit * .8); audio.bell(h.gain * .5 * q, { ...h, id: allB.indexOf(b), hard: q }); } }
  if (box.g.visible) box.bob(dt, G.t, waves);
  audio.sea(E.rough, E.wind, E.clear);
  for (const id in say) { const o = say[id]; if (o.t > 0 && (o.t -= dt) <= 0) o.el.classList.remove('on'); }
  for (const s of ['in', 'out']) dots[s].forEach((el, i) => el.classList.toggle('on', G.t - dt0[s][i] < (i ? 1.1 : 1.9)));
}
function draw(dt) {
  camera(dt); const f = scene.fog; f.density = E.fogD; f.color.copy(FOG0).lerp(FOG1, E.clear); C.fog.copy(f.color); C.zen.copy(ZEN0).lerp(ZEN1, E.clear); sky.U.uH.value = mix(.5, .16, E.clear); sky.SU.uK.value = E.stars * (own.on > .3 ? .8 : 1.1); sky.SU.uT.value = sky.U.uT.value = fx.U.uT.value = G.t; sky.U.uG.value = mix(1, 1.35, E.clear); fx.U.uCam.value.copy(cam.position); fx.U.uK.value = mix(1, .25, E.clear); FLAME.uT.value = G.t; FLAME.uCalm.value = opt.reduced ? 1 : 0; G.lampFog = E.lf; G.haze = E.haze;
  const see = own.on > .3 ? E.veil : mix(1, E.veil, own.on), calm = mix(1, .03, ss(.28, .8, E.rough)); glow(G, cam.position, water.uL, l => (FK.some(q => q.b.some(b => b.lamp === l)) ? see * (G.wrong[FK.findIndex(q => q.s === sec)] > 1 ? 1.7 : 1) : 1) * calm);
  const VU = post.VU; VU.T.value = G.t; VU.K.value = mix(1, .16, E.clear); VU.H.value = E.fogD / .011; for (let i = 0; i < VOL; i++) { const l = glow.top[i], v = VU.L.value[i]; if (l) v.set(l.x, l.y, l.z, l.level * l.att * Math.min(1.6, l.power) * (l === own ? 1 + 1.6 * (1 - E.veil) : 1)); else v.set(0, 0, 0, 0); }   // in thick fog your own lamp lights up the air in front of you
  const U = water.U; U.uCam.value.copy(cam.position); water.view(cam, post.h); if (dirty) { dirty = false; water.upload(); } U.uSh.value = .22 + E.rough * .85; U.uD.value = E.fogD; U.uT.value = G.t; U.uRough.value = E.rough; foam.value = .15 + E.rough * 1.05; U.uMir.value = E.mir;
  pl1.position.set(own.x, own.y + .1, own.z); pl1.intensity = own.level * 13; let bl = null, bs = 0; for (const l of lamps) if (l !== own && l !== LH && l.level > .02) { const s = l.level / (30 + Math.hypot(l.x - B.x, l.z - B.z)); if (s > bs) { bs = s; bl = l; } } fx.U.uL1.value.set(own.x, own.y, own.z, own.level); if (bl) fx.U.uL2.value.set(bl.x, bl.y, bl.z, bl.level); else fx.U.uL2.value.w = 0; if (bl) { pl2.position.set(bl.x, bl.y, bl.z); pl2.intensity = bl.level * (bl === fisher.lamp ? 17 : 60); } else pl2.intensity = 0; if (rig.k) { pl2.position.copy(rig.l); pl2.intensity = 5 * ss(.3, 1, rig.k); } else if (box.g.visible) { const p = box.g.position, x = B.x - p.x, z = B.z - p.z, l = Math.hypot(x, z) || 1; if (l < 30) { pl2.position.set(p.x + x / l * 1.6, 1.9, p.z + z / l * 1.6); pl2.intensity = 7 * own.level * ss(30, 18, l); } }   // what your lantern falls on
  water.shore(renderer, cam.position.x - Math.sin(rig.yawNow) * -30, cam.position.z - Math.cos(rig.yawNow) * 30, secs.map(s => s.g.visible ? s.x0 + ':' + s.z0 : '-').join(), hidden); shade.draw(renderer, boat, own);
  // own boat in the mirror: only once the lamp is out for good
  const me = E.me > .01; if (me) { water.mc.layers.enable(3); for (const n in boat.mt) { boat.mt[n].transparent = true; boat.mt[n].opacity = E.me; } } else water.mc.layers.disable(3); sky.SU.uS.value = starPx * .62; water.mirror(renderer, cam, me ? -.35 : .03); sky.SU.uS.value = starPx; if (me) for (const n in boat.mt) { boat.mt[n].transparent = false; boat.mt[n].opacity = 1; }
  renderer.setRenderTarget(post.main); renderer.render(scene, cam); post.U.e.value = E.exp; post.U.g.value = opt.reduced ? .3 : 1; post.U.s.value = opt.reduced ? 0 : (G.t * 60 | 0) % 97 * 3.1; post.run(cam);
}
boat.g.traverse(o => { if (!(o.layers.mask & 4) && !o.userData.lid) o.layers.enable(3); }); const hidden = [boat.g, fisher.g, box.g, ...allB.map(b => b.g), ...FK.flatMap(f => f.b.map(b => b.g)), ...sky.all];   // floating things are not shore
// ---------- loop ----------
let last = 0, acc = 0, nf = 0, slow = 0, tier = 0; const TIERS = [[1, 4, true], [.84, 4, true], [.84, 6, false], [.70, 6, false], [.57, 8, false], [.45, 8, false]];   // share of the pixels, how coarse the mist may be, moving shadows
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .05); if (G.mode !== 'play' && G.mode !== 'title') return;
  step(dt); draw(dt);
  if (raw > .8 || document.hidden) return; acc += raw; if (++nf >= 60 || acc > 2) { const ms = acc / nf * 1000; acc = nf = 0; slow = ms > 21 ? slow + 1 : 0; if (slow > 1 && tier < TIERS.length - 1) { slow = 0; tier = Math.min(TIERS.length - 1, tier + (ms > 45 ? 2 : 1)); [scale, post.fine, shade.on] = TIERS[tier]; if (tier > 3) audio.lite(); resize(); } }   // slow machine: fewer pixels, same game
}
// ---------- screens ----------
const show = (id, v) => { $(id).hidden = !v; }; input.live = () => G.mode === 'play' && $('end').hidden;
function setRed(v) { opt.reduced = G.reduced = v; $('o-red').checked = $('p-red').checked = v; saveOpt(); } function setVol(v) { opt.vol = +v; $('o-vol').value = $('p-vol').value = v; audio.vol(v / 100); saveOpt(); }
$('o-red').onchange = e => setRed(e.target.checked); $('p-red').onchange = e => setRed(e.target.checked); $('o-vol').oninput = e => setVol(e.target.value); $('p-vol').oninput = e => setVol(e.target.value); setRed(opt.reduced); audio.vol(opt.vol / 100); $('o-vol').value = $('p-vol').value = opt.vol;
$('w-go').onclick = () => { audio.start(); setVol(opt.vol); show('warn', false); toTitle(); };
function toTitle() { enter({ ch: 'start', i: 0 }); main = null; side.length = 0; G.mode = 'title'; G.ctrl = false; show('hud', false); show('title', true); rigTo('title', true); LH.to = 0; LH.on = 0; own.p = []; $('t-go').focus({ preventScroll: true }); }
$('t-go').onclick = () => { show('title', false); show('hud', true); G.mode = 'play'; G.ctrl = true; rigTo('follow'); start('start', 0); canvas.focus(); document.activeElement?.blur?.(); };
function pause(v) { if (v && G.mode === 'play' && $('end').hidden) { G.mode = 'pause'; input.clear(); show('pause', true); audio.hold(true); $('p-go').focus({ preventScroll: true }); } else if (!v && G.mode === 'pause') { G.mode = 'play'; show('pause', false); audio.hold(false); last = performance.now(); document.activeElement?.blur?.(); } }
input.onPause = () => { if (!$('credits').hidden) { $('c-back').click(); return; } G.mode === 'pause' ? pause(false) : pause(true); };
$('pbtn').onclick = () => pause(true); $('p-go').onclick = () => pause(false); $('p-buoy').onclick = () => { pause(false); const c = { ...G.ck }; enter(c); }; $('p-new').onclick = () => { pause(false); enter({ ch: 'start', i: 0 }); };
document.addEventListener('visibilitychange', () => { audio.away(document.hidden); if (document.hidden) pause(true); }); addEventListener('blur', () => { audio.away(true); pause(true); }); addEventListener('focus', () => audio.away(false)); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => audio.away(false), true);
for (const b of document.querySelectorAll('button:not(#sbtn),input')) { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') audio.ui(0); }); b.addEventListener('click', () => audio.ui(1)); }
let crFrom = null; const credits = f => { crFrom = f; show('credits', true); $('c-back').focus({ preventScroll: true }); }; $('t-cr').onclick = () => credits('t-cr'); $('e-cr').onclick = () => credits('e-cr'); $('c-back').onclick = () => { show('credits', false); crFrom && $(crFrom).focus({ preventScroll: true }); };
function endCard(e) { hush(); $('e-k').textContent = e === 'a' ? 'Ending: two blinks' : 'Ending: lamp out'; $('e-t').textContent = e === 'a' ? 'You came home.' : 'They came home.'; show('hud', false); $('end').className = 'scr ' + e; show('end', true); }   // no autofocus: a last tap on Space must not press a button
$('e-again').onclick = () => enter({ ch: 'mouth', i: 0 }); $('e-new').onclick = () => enter({ ch: 'start', i: 0 });
initInput(canvas, $('stick'), $('knob'), $('sbtn')); resize(); $('w-go').disabled = false; $('w-go').textContent = 'Continue'; requestAnimationFrame(t => { last = t; frame(t); });
if (DBG) window.NR = { scene, box, sb, cb, audio, waves, water, post, hull, boat, fisher, fx, shade, allB, get tier() { return tier; }, fs: () => FS, G, B, E, ET, FK, S1, S3, HB, own, LH, lamps, input, rig, cam, sea, renderer, D, enter, step, draw, say, get sec() { return sec; }, get scale() { return scale; } };
