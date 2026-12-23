// Drifting fog banks, the boat's wake and small flecks on the water (they make speed readable in the dark).
import * as THREE from 'three';
import { TAU, rng } from './util.js';
import { sea } from './water.js';
const wave = `uniform vec4 uW[5];float wv(vec2 p){float y=0.;for(int i=0;i<5;i++)y+=uW[i].z*sin(dot(uW[i].xy,p)-uW[i].w);return y;}`;
const noise = `float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
export function makeFx(scene, C) {
  const r = rng(321), U = { uW: { value: sea.uw }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uF: { value: C.fog }, uK: { value: 1 }, uD: { value: .01 }, uS: { value: 1 } };
  // fog banks: soft upright cards that wrap around the camera and thin out at the waterline
  { const N = 34, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) a.set([r() * 260, r() * 260, .6 + r() * .9, r() * 100], i * 4); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aO;uniform vec3 uCam;uniform float uT;varying vec2 q;varying float vA,vY,vS;void main(){vec2 c=mod(aO.xy+vec2(uT*.55,uT*.22)-uCam.xz,260.)-130.+uCam.xz;vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);rt.y=0.;rt=normalize(rt);float w=70.*aO.z,h=13.*aO.z;vec3 p=vec3(c.x,h*.36,c.y)+rt*position.x*w+vec3(0.,position.y*h,0.);q=position.xy;vY=p.y;vS=aO.w;float d=length(c-uCam.xz);vA=smoothstep(14.,48.,d)*(1.-smoothstep(92.,128.,d));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: noise + `varying vec2 q;varying float vA,vY,vS;uniform vec3 uF;uniform float uK,uT;void main(){vec2 e=1.-abs(q)*2.;float n=vn(q*vec2(5.,2.6)+vS+uT*.02)*.6+vn(q*vec2(13.,6.)-vS+uT*.03)*.4;float a=smoothstep(0.,.75,e.x)*smoothstep(0.,.8,e.y)*smoothstep(0.,2.6,vY)*smoothstep(.25,.85,n)*vA*uK*.42;gl_FragColor=vec4(uF*1.45+vec3(.002,.004,.005),a);}` });
    const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 12; x.layers.set(2); scene.add(x); }
  // flecks
  { const N = 520, p = new Float32Array(N * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) p.set([r() * 64, r(), r() * 64], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: wave + `uniform vec3 uCam;uniform float uS,uT;varying float v;void main(){vec2 c=mod(position.xz-uCam.xz+vec2(uT*.12,0.),64.)-32.+uCam.xz;float d=length(c-uCam.xz);v=(1.-smoothstep(12.,31.,d))*smoothstep(2.,5.,d)*(.3+.7*position.y);vec4 m=viewMatrix*vec4(c.x,wv(c)+.03,c.y,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,uS*(5.+position.y*11.)/-m.z);}`, fragmentShader: `varying float v;void main(){float q=1.-length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.10,.15,.165)*max(q,0.)*v,1.);}` });
    const x = new THREE.Points(g, m); x.frustumCulled = false; x.renderOrder = 6; x.layers.set(2); scene.add(x); }
  // wake: a ribbon through the last positions of the stern
  const wakes = []; function wake() {
    const N = 72, pos = new Float32Array(N * 2 * 3), at = new Float32Array(N * 2 * 3), ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aK', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: wave + `attribute vec3 aK;varying vec3 k;varying vec2 w;void main(){k=aK;vec3 p=position;w=p.xz;p.y=wv(p.xz)+.035;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: noise + `varying vec3 k;varying vec2 w;uniform float uT;void main(){float s=abs(k.x),n=vn(w*2.1)*.55+vn(w*5.3+uT*.3)*.45;float edge=smoothstep(.55,.9,s)*(1.-smoothstep(.93,1.,s)),mid=(1.-smoothstep(.0,.34,s))*exp(-k.y*.55);float a=(edge*.5+mid*.75)*smoothstep(.36,.75,n)*k.z*exp(-k.y*.34);gl_FragColor=vec4(vec3(.055,.08,.086)*a,1.);}` });
    const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 5; x.layers.set(2); scene.add(x); const T = []; let lx = 1e9, lz = 0;
    const o = { reset() { T.length = 0; lx = 1e9; }, update(x0, z0, h, v, t) {
      const sx = x0 - Math.sin(h) * 2.6, sz = z0 + Math.cos(h) * 2.6; if (Math.hypot(sx - lx, sz - lz) > 30) T.length = 0; if (Math.hypot(sx - lx, sz - lz) > .55) { T.unshift([sx, sz, Math.cos(h), Math.sin(h), t, Math.min(1, v / 5)]); lx = sx; lz = sz; if (T.length > N - 1) T.pop(); }
      for (let i = 0; i < N; i++) { const q = i ? T[Math.min(i - 1, T.length - 1)] : [sx, sz, Math.cos(h), Math.sin(h), t, Math.min(1, v / 5)]; if (!q) { for (const s of [0, 1]) pos.set([sx, 0, sz], (i * 2 + s) * 3), at.set([0, 0, 0], (i * 2 + s) * 3); continue; } const age = t - q[4], hw = .75 + age * .62 * q[5]; for (const s of [0, 1]) { const e = s ? 1 : -1; pos.set([q[0] + q[2] * hw * e, 0, q[1] + q[3] * hw * e], (i * 2 + s) * 3); at.set([e, age, i >= T.length ? 0 : q[5]], (i * 2 + s) * 3); } }
      g.attributes.position.needsUpdate = g.attributes.aK.needsUpdate = true; } }; wakes.push(o); return o; }
  return { U, wake };
}
