// Every light in the game is a Lamp. `reflect` decides whether the water shows it: that number is the whole puzzle.
import * as THREE from 'three';
import { cl, ss } from './util.js';
export const GLOW_MAX = 28, WATER_MAX = 12;
export const lamps = [];
export const P2 = .95;                                              // gap between the two blinks: about one per second, far below 3 per second
const env = t => t <= 0 ? 0 : t < .24 ? ss(0, .24, t) : t < .34 ? 1 : 1 - ss(.34, .9, t);
export class Lamp {
  constructor(o) { Object.assign(this, { x: 0, y: 2, z: 0, power: 1, reflect: 1, on: 0, to: 0, rate: 2.2, ember: .24, size: 1, bulb: null, hide: false }, o); this.p = []; this.level = 0; this.pulse = 0; this.sd = lamps.length * 2.1; lamps.push(this); }
  blink(t) { this.p = [t, t + P2]; }
  flare(t) { this.p = this.p.filter(s => t - s < 1).concat(t).slice(-2); }
  update(t, dt, reduced) {
    this.on += (this.to - this.on) * (1 - Math.exp(-this.rate * dt)); if (this.on < .002 && !this.to) this.on = 0;
    let e = 0; for (const s of this.p) e = Math.max(e, env(t - s));
    const s = this.sd, w = reduced ? 1 : 1 + .030 * Math.sin(t * 2.3 + s) + .022 * Math.sin(t * 3.7 + s * 1.7) * Math.sin(t * .9 + s);   // a flame breathes by a few percent; far too little and too slow to read as a blink
    this.pulse = e; this.level = this.on * (reduced ? .62 : this.ember + (1 - this.ember) * e) * w;
    if (this.bulb) this.bulb.material.color.setRGB(.035 + this.level * 3, .03 + this.level * 1.86, .028 + this.level * .84);
  }
}
const vs = `attribute vec4 aP;attribute vec4 aR;attribute float aI;varying vec2 q;varying vec4 vR;varying float vI,vH;
void main(){q=position.xy*2.;vR=aR;vI=aI;vH=aP.y+position.y*aP.w*2.;vec4 m=viewMatrix*vec4(aP.xyz,1.);float d=max(-m.z,1.);m.xyz*=1.-min(.9/d,.2);m.xy+=q*aP.w;gl_Position=projectionMatrix*m;if(aI<=0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const fs = `precision highp float;varying vec2 q;varying vec4 vR;varying float vI,vH;uniform vec3 uC;uniform float uHaze;
void main(){float r=length(q);if(r>1.)discard;float e=1.-r;
float core=exp(-r*r*900.)*5.,mid=exp(-r*r*70.)*.55,halo=e*e*e*mix(.10,.23,uHaze)*smoothstep(.0,3.2,vH);   // the glow thins out before it meets the water, so the horizon never cuts it
float ring=vR.y*exp(-pow((r-vR.x)/.035,2.))+vR.w*exp(-pow((r-vR.z)/.035,2.));
vec3 c=mix(uC,vec3(1.,.86,.62),clamp(core*.35,0.,1.));
gl_FragColor=vec4(c*(core+mid+halo+ring*.5)*vI,1.);}`;
export function makeGlow(scene, C) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position);
  const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(GLOW_MAX * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const aP = at('aP', 4), aR = at('aR', 4), aI = at('aI', 1); g.instanceCount = GLOW_MAX;
  const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { uC: { value: C.amber }, uHaze: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.layers.set(2); scene.add(mesh);
  const S = [];
  // Fills the glow instances and the water's lamp list.
  return Object.assign(function sync(G, cam, uL, wl) {
    S.length = 0;
    for (const l of lamps) { if (l.level < .003) continue; l.d = Math.hypot(l.x - cam.x, l.y - cam.y, l.z - cam.z); l.att = Math.exp(-l.d * G.lampFog); l.score = l.level * l.power * l.att / (20 + l.d); S.push(l); }
    S.sort((a, b2) => b2.score - a.score); m.uniforms.uHaze.value = G.haze;
    let n = 0, w = 0;
    for (const l of S) {
      if (n < GLOW_MAX && !l.hide) { const s = (2.2 + l.d * .085) * l.size; aP.setXYZW(n, l.x, l.y, l.z, s); aI.setX(n, l.level * l.att * Math.min(1.6, l.power));
        let r1 = 0, a1 = 0, r2 = 0, a2 = 0; if (G.reduced) { const f = s0 => { const u = (G.t - s0) / 1.5; return u > 0 && u < 1 ? [.06 + .8 * (1 - (1 - u) * (1 - u)), (1 - u) * (1 - u) * ss(0, .12, u) * 1.4] : [0, 0]; }; if (l.p[0] != null) [r1, a1] = f(l.p[0]); if (l.p[1] != null) [r2, a2] = f(l.p[1]); }
        aR.setXYZW(n, r1, a1, r2, a2); n++; }
      if (w < WATER_MAX && l.reflect > .002) { uL[w].set(l.x, l.y, l.z, l.level * l.att * l.reflect * l.power * wl(l)); w++; }
    }
    for (let i = n; i < GLOW_MAX; i++) aI.setX(i, 0);
    for (; w < WATER_MAX; w++) uL[w].set(0, 0, 0, 0);
    aP.needsUpdate = aR.needsUpdate = aI.needsUpdate = true;
  }, { top: S });
}
export { cl };
