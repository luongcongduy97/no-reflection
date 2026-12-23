export const TAU = Math.PI * 2;
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = (cur, to, rate, dt) => cur + (to - cur) * (1 - Math.exp(-rate * dt));
export const angd = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
export const rng = seed => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
// Small coroutine runner on game time. A script yields: a number (wait seconds) or a function (wait until it is true).
export class Script {
  constructor(gen) { this.g = gen; this.w = 0; this.done = false; }
  update(dt) {
    if (this.done) return;
    if (typeof this.w === 'number') { this.w -= dt; if (this.w > 0) return; }
    else if (!this.w()) return;
    const r = this.g.next();
    if (r.done) this.done = true; else this.w = r.value ?? 0;
  }
}
