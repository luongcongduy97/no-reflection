// Small things in the air and on the water: flecks (they make speed readable in the dark), fine drizzle that only shows in lamplight, and spray.
import * as THREE from 'three';
import { TAU, rng, cl } from './util.js';
import { sea, GL_SEA, WIND } from './sea.js';
import { GL_PATCH } from './water.js';
import { GN, GL } from './waves.js';
const LIT = `uniform vec3 uF,uA;uniform vec4 uL1,uL2;vec3 lit(vec3 p){vec3 a=uL1.xyz-p,b=uL2.xyz-p;return uF*2.6+vec3(.030,.042,.046)+uA*(uL1.w*.9/(.35+dot(a,a))+uL2.w*2.2/(1.5+dot(b,b)));}`;   // light that a drop of water catches
export function makeFx(scene, C, W) {
  const r = rng(321), U = { uW: { value: sea.uw }, uCam: { value: new THREE.Vector3() }, uT: { value: 0 }, uF: { value: C.fog }, uA: { value: C.amber }, uS: { value: 1 }, uL1: { value: new THREE.Vector4() }, uL2: { value: new THREE.Vector4() }, uK: { value: 1 }, tG: W.U.tG, uG: W.U.uG };
  const cloud = (g, m, o) => { const x = new THREE.Points(g, m); x.frustumCulled = false; x.renderOrder = o; x.layers.set(2); scene.add(x); return x; }, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  // flecks: bits of foam and weed, carried by the swell
  { const N = 560, p = new Float32Array(N * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) p.set([r() * 64, r(), r() * 64], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    cloud(g, new THREE.ShaderMaterial({ uniforms: U, ...add, vertexShader: GL_SEA + GL_PATCH + `uniform vec3 uCam;uniform float uS,uT;varying float v;void main(){vec2 c=mod(position.xz-uCam.xz+vec2(uT*.05,uT*.12),64.)-32.+uCam.xz;float d=length(c-uCam.xz);v=(1.-smoothstep(12.,31.,d))*smoothstep(2.,5.,d)*(.3+.7*position.y);vec3 w=swell(c,d);vec2 q=c+w.xz;float k=patchW(q);if(k>0.)w.y+=k*texture2D(tG,q/${GL.toFixed(1)}+${(.5 / GN).toFixed(5)}).r;vec4 m=viewMatrix*vec4(q.x,w.y+.03,q.y,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,uS*(5.+position.y*11.)/-m.z);}`,
      fragmentShader: `varying float v;void main(){float q=1.-length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.10,.15,.165)*max(q,0.)*v,1.);}` }), 6); }
  // drizzle: too fine to see, except where a lamp shines through it
  { const N = 1500, p = new Float32Array(N * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) p.set([r() * 22, r() * 8, r() * 22], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    cloud(g, new THREE.ShaderMaterial({ uniforms: U, ...add, vertexShader: `uniform vec3 uCam,uA;uniform vec4 uL1,uL2;uniform float uS,uT,uK;varying vec3 c;void main(){float s=.7+.6*fract(position.x*7.31);vec3 p=position+vec3(${(WIND[0] * 1.1).toFixed(3)}*uT+.35*sin(uT*.7+position.z),-.34*uT*s,${(WIND[1] * 1.1).toFixed(3)}*uT+.35*cos(uT*.6+position.x));p.xz=mod(p.xz-uCam.xz,22.)-11.+uCam.xz;p.y=mod(p.y,8.);
 vec3 a=uL1.xyz-p,b=uL2.xyz-p;float l=uL1.w*.50/(.22+dot(a,a)*1.15)+uL2.w*.5/(1.+dot(b,b));vec4 m=viewMatrix*vec4(p,1.);c=uA*l*uK*smoothstep(.8,3.,-m.z)*(.5+.5*s);gl_Position=l*uK<.006?vec4(2.,2.,2.,1.):projectionMatrix*m;gl_PointSize=max(1.2,uS*(3.4+s*2.6)/-m.z);}`,
      fragmentShader: `varying vec3 c;void main(){float q=1.-length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*max(q,0.),1.);}` }), 21); }
  // spray: every drop is a small body with weight and air drag, thrown up where hull, rock and sea meet
  const N = 1400, P = new Float32Array(N * 3), V = new Float32Array(N * 3), S = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N), kind = new Uint8Array(N), g = new THREE.BufferGeometry(), dyn = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', dyn(P, 3)); g.setAttribute('aV', dyn(V, 3)); g.setAttribute('aS', dyn(S, 3)); let next = 0, live = 0;
  const pts = cloud(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: LIT + `attribute vec3 aV,aS;uniform float uS;varying vec4 c;varying vec3 k;void main(){vec4 m=viewMatrix*vec4(position,1.);vec3 v=mat3(viewMatrix)*aV;float z=max(-m.z,.3),l=length(v.xy),e=aS.z>.5?1.:1.+min(l*.42,3.2);k=vec3(l>.01?v.xy/l:vec2(1.,0.),e);float s=uS*aS.x*e/z,a=aS.y*min(1.,s*.6)*smoothstep(.5,1.6,z);c=vec4(lit(position)*a,a*(aS.z>.5?.55:.35));gl_Position=aS.y<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;gl_PointSize=clamp(s,1.4,190.);}`,
    fragmentShader: `varying vec4 c;varying vec3 k;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;vec2 q=vec2(dot(p,k.xy),dot(p,vec2(-k.y,k.x))*k.z);float r=dot(q,q);if(r>1.)discard;r=1.-r;gl_FragColor=c*r*r*(k.z>1.?1.:.35+.65*r);}` }), 9); pts.visible = false;
  function drop(x, y, z, vx, vy, vz, size, t, a, mist) { const i = next; next = (next + 1) % N; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz; S[i * 3] = size; S[i * 3 + 1] = a; S[i * 3 + 2] = mist ? 1 : 0; life[i] = full[i] = t; kind[i] = mist ? 2 : 1; amp[i] = a; siz[i] = size; live = 1; }
  const amp = new Float32Array(N), siz = new Float32Array(N), R = Math.random;
  return { U, drop, clear() { life.fill(0); for (let i = 0; i < N; i++) S[i * 3 + 1] = 0; g.attributes.aS.needsUpdate = true; },
    // a splash at x, y, z that leans along nx, nz. p: 0 a slap, 1 a wall of water
    splash(x, y, z, nx, nz, p, wide = .5) {
      const n = 16 + p * 110 | 0; for (let i = 0; i < n; i++) { const a = R() * TAU, q = R(), u = (1.4 + 3.6 * p) * (.35 + q), w = (.4 + 1.5 * p) * R(); drop(x + (R() - .5) * wide, y + R() * .1, z + (R() - .5) * wide, nx * w * 1.4 + Math.cos(a) * w, u, nz * w * 1.4 + Math.sin(a) * w, 6 + R() * R() * R() * 34, .5 + R() * 1.2, .35 + R() * .5); }
      for (let i = 0, m = 1 + p * 5; i < m; i++) drop(x + (R() - .5) * wide, y + .2, z + (R() - .5) * wide, nx * .6 + (R() - .5) * .8, .7 + 1.5 * p * R(), nz * .6 + (R() - .5) * .8, 300 + 700 * p * R(), 1.0 + R() * 1.1, .04 + .11 * p, true); },
    // sheets of drops off the bow, a torn line of them along the hull, froth at the propeller
    bow(dt, x, y, z, h, v, side, thrust) {
      const s = Math.sin(h), c = Math.cos(h), q = cl((v - 3) / 4); let n = q * q * 420 * dt + R(); for (; n > 1; n--) { const d = R() < .5 + side * .3 ? 1 : -1, k = R(), l = -2.35 + k * 1.7, o = d * (.30 + k * .55), out = d * (.7 + 1.5 * R()) * (.5 + q), up = (.7 + 1.7 * R() * R()) * (.45 + .7 * q), f = v * (.30 + .3 * R()); drop(x + o * c - l * s, y + .12, z + o * s + l * c, out * c + s * f, up, out * s - c * f, 5 + R() * R() * R() * 24, .35 + R() * .7, .25 + .45 * R() * q); } if (R() < q * 14 * dt) { const d = R() < .5 + side * .3 ? 1 : -1, o = d * .8, l = -1.6; drop(x + o * c - l * s, y + .25, z + o * s + l * c, d * c * 1.1 + s * v * .35, .7, d * s * 1.1 - c * v * .35, 170 + 260 * R(), .5 + R() * .5, .035 * q, true); }
      n = thrust * 26 * dt + R(); for (; n > 1; n--) { const o = (R() - .5) * .5, u = v * .35 - 1.3 * R(); drop(x + o * c - 3.1 * s, y + .04, z + o * s + 3.1 * c, s * u + (R() - .5), .5 + 1.1 * R() * thrust, -c * u + (R() - .5), 6 + R() * 10, .3 + R() * .4, .25 * thrust * R()); } },
    update(dt, wind) {
      pts.visible = !!live; if (!live) return; live = 0; const wx = WIND[0] * wind, wz = WIND[1] * wind;
      for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; const k = i * 3; life[i] -= dt; const mist = kind[i] === 2, d = mist ? 1.5 : .5 + 7 / siz[i]; V[k] += (wx - V[k]) * Math.min(1, d * dt * .7); V[k + 2] += (wz - V[k + 2]) * Math.min(1, d * dt * .7); V[k + 1] += ((mist ? -.9 : -9.81) - V[k + 1] * d * .5) * dt; P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
        const t = Math.max(0, life[i] / full[i]); if (mist) { S[k] = siz[i] * (1.6 - .9 * t); S[k + 1] = amp[i] * Math.min(1, (1 - t) * 6) * t; } else { S[k + 1] = amp[i] * Math.min(1, t * 3); if (V[k + 1] < 0 && P[k + 1] < sea.top && P[k + 1] < sea.look(P[k], P[k + 2], H, 1).h) { life[i] = 0; if (siz[i] > 20) W.waves.froth(P[k], P[k + 2], .8, .10); } }
        if (life[i] <= 0) S[k + 1] = 0; else live = 1; }
      g.attributes.position.needsUpdate = g.attributes.aV.needsUpdate = g.attributes.aS.needsUpdate = true; } };
}
const H = {};
