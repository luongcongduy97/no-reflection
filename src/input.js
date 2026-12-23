// Movement + one signal button. Keyboard, mouse (click = signal) and touch (left thumb steers, right thumb signals).
import { cl } from './util.js';
const MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 's', Enter: 's' };
export const input = { k: {}, jx: 0, jy: 0, sig: false, touch: false, onDown: null, onUp: null, onPause: null, live: () => false,
  steer() { return cl((this.k.r ? 1 : 0) - (this.k.l ? 1 : 0) + this.jx, -1, 1); },
  drive() { return cl((this.k.f ? 1 : 0) - (this.k.b ? 1 : 0) + this.jy, -1, 1); },
  clear() { this.k = {}; this.jx = this.jy = 0; if (this.sig) { this.sig = false; this.onUp && this.onUp(true); } } };
const press = () => { if (!input.sig) { input.sig = true; input.onDown && input.onDown(); } };
const release = () => { if (input.sig) { input.sig = false; input.onUp && input.onUp(false); } };
export function initInput(canvas, stick, knob, btn) {
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) input.onPause && input.onPause(e); return; }
    if (!input.live() || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = MAP[e.code]; if (!a) return;
    e.preventDefault(); if (e.repeat) return;
    if (a === 's') press(); else input.k[a] = true;
  });
  addEventListener('keyup', e => { const a = MAP[e.code]; if (!a) return; if (a === 's') release(); else input.k[a] = false; });
  addEventListener('blur', () => input.clear());
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  let sid = null, ox = 0, oy = 0, bid = null;
  const move = e => { const R = 52, dx = e.clientX - ox, dy = e.clientY - oy, l = Math.hypot(dx, dy) || 1, k = Math.min(1, R / l);
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    const nx = dx * k / R, ny = -dy * k / R; input.jx = Math.abs(nx) < .14 ? 0 : nx; input.jy = Math.abs(ny) < .14 ? 0 : cl(ny * 1.25, -1, 1); };
  canvas.addEventListener('pointerdown', e => {
    if (!input.live()) return;
    if (e.pointerType === 'mouse') { if (e.button === 0) { bid = e.pointerId; press(); } return; }
    e.preventDefault(); setTouch();
    if (e.clientX < innerWidth * .55 && sid === null) { sid = e.pointerId; ox = e.clientX; oy = e.clientY; stick.style.left = ox + 'px'; stick.style.top = oy + 'px'; stick.classList.add('on'); try { canvas.setPointerCapture(sid); } catch {} }
    else if (bid === null) { bid = e.pointerId; press(); }
  });
  addEventListener('pointermove', e => { if (e.pointerId === sid) move(e); });
  const up = e => {
    if (e.pointerId === sid) { sid = null; input.jx = input.jy = 0; knob.style.transform = ''; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; }
    if (e.pointerId === bid) { bid = null; release(); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  btn.addEventListener('pointerdown', e => { if (!input.live()) return; e.preventDefault(); e.stopPropagation(); setTouch(); bid = e.pointerId; press(); });
  function setTouch() { if (!input.touch) { input.touch = true; document.body.classList.add('touch'); } }
  if (matchMedia('(pointer:coarse)').matches) setTouch();
}
