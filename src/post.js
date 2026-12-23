// Final picture: mist that drifts through the scene and is lit by its lamps, glare, exposure (eyes adapting to the dark), grain and dither against banding.
import * as THREE from 'three';
import { rng } from './util.js';
import { WIND } from './sea.js';
const VOL = 6, STEPS = 14, LV = 6, F1 = v => v.toFixed(4);
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (fs, U) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'precision highp float;varying vec2 u;' + fs, uniforms: U, depthTest: false, depthWrite: false });
function noise3() {   // small tile of soft 3D noise
  const S = 32, d = new Uint8Array(S * S * S), r = rng(808), G = [4, 8, 16].map(n => [n, Float32Array.from({ length: n * n * n }, () => r())]), sm = t => t * t * (3 - 2 * t);
  for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, o++) { let v = 0, w = .56; for (const [n, g] of G) { const X = x / S * n, Y = y / S * n, Z = z / S * n, i = X | 0, j = Y | 0, k = Z | 0, a = sm(X - i), b = sm(Y - j), c = sm(Z - k), q = (p, e, f) => g[((k + f) % n * n + (j + e) % n) * n + (i + p) % n], l = (e, f) => q(0, e, f) + (q(1, e, f) - q(0, e, f)) * a, m = f => l(0, f) + (l(1, f) - l(0, f)) * b; v += w * (m(0) + (m(1) - m(0)) * c); w *= .5; } d[o] = Math.min(255, v / .98 * 255); }
  const t = new THREE.Data3DTexture(d, S, S, S); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export function makePost(renderer, C) {
  const hf = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), type = hf ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const main = new THREE.WebGLRenderTarget(16, 16, { type, samples: 4, depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) }), o = { type, depthBuffer: false }, T = () => new THREE.WebGLRenderTarget(8, 8, o), dn = Array.from({ length: LV }, T), up = Array.from({ length: LV - 1 }, T), fog = T();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); q.frustumCulled = false; sc.add(q);
  const px = { value: new THREE.Vector2() }, src = { value: null }, src2 = { value: null };
  // ---------- mist: walk along each line of sight through drifting banks that lie on the water. Lamps shine into the air around them, and whatever stands in front of that air hides it
  const VU = { z: { value: main.depthTexture }, n: { value: noise3() }, iM: { value: new THREE.Matrix4() }, o: { value: new THREE.Vector3() }, T: { value: 0 }, K: { value: 1 }, F: { value: C.fog }, A: { value: C.amber }, L: { value: Array.from({ length: VOL }, () => new THREE.Vector4()) }, H: { value: 1 } };
  const vol = mk(`precision highp sampler3D;uniform sampler2D z;uniform sampler3D n;uniform mat4 iM;uniform vec3 o,F,A;uniform float T,K,H;uniform vec4 L[${VOL}];
float dens(vec3 p){vec3 w=vec3(${F1(WIND[0])},0.,${F1(WIND[1])})*T;float a=textureLod(n,(p-w*.62)*vec3(.0085,.030,.0085),0.).r,b=textureLod(n,(p-w*.95)*vec3(.031,.075,.031)+.3,0.).r;return smoothstep(.40,.74,a*.64+b*.36)*exp(-max(p.y,0.)*.17);}
void main(){vec4 q=iM*vec4(u*2.-1.,texture2D(z,u).r*2.-1.,1.);vec3 D=q.xyz/q.w-o;float l=length(D);D/=l;float E=min(l,150.),j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),t0=0.,tr=1.;vec3 S=vec3(0.);
 float mo=max(dot(D,vec3(-.551,.341,-.762)),0.);vec3 am=F*(1.38+.9*mo*mo*mo)+vec3(.002,.004,.005);
 if(K>.01)for(int i=0;i<${STEPS};i++){float s=(float(i)+1.)/${STEPS}.,t1=E*s*sqrt(s),t=mix(t0,t1,j);vec3 p=o+D*t;float a=dens(p)*K*.030*smoothstep(7.,34.,t),e=exp(-a*(t1-t0));if(a>0.){vec3 li=am;for(int k=0;k<3;k++){vec3 d=L[k].xyz-p;li+=A*L[k].w*2.6/(9.+dot(d,d));}S+=li*tr*(1.-e);tr*=e;}t0=t1;}
 // glow of the lamps in the even haze between the banks, summed exactly along the ray
 for(int k=0;k<${VOL};k++){if(L[k].w<=0.)continue;vec3 d=o-L[k].xyz;float b=dot(d,D),c=sqrt(max(dot(d,d)-b*b,.0)+.09);S+=A*(L[k].w*H*.0155*(atan((l+b)/c)-atan(b/c))/c);}
 gl_FragColor=vec4(S,tr);}`, VU);
  // ---------- glare: halve the picture step by step, then add the steps back from coarse to fine (after Jimenez 2014). Bright dots are weighed down first, so they do not shimmer
  const first = mk('uniform sampler2D t;uniform vec2 p;vec3 a(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(12.));return c*smoothstep(.015,.45,max(c.r,max(c.g,c.b)));}float w(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}void main(){vec3 s=vec3(0.);float k=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(x,y)*2.-1.;vec3 c=(a(o)*2.+a(o*2.)+a(vec2(o.x*2.,0.))*.5+a(vec2(0.,o.y*2.))*.5)*.25;float q=w(c);s+=c*q;k+=q;}gl_FragColor=vec4(s/k,1.);}', { t: src, p: px });
  const down = mk('uniform sampler2D t;uniform vec2 p;vec3 a(float x,float y){return texture2D(t,u+vec2(x,y)*p).rgb;}void main(){gl_FragColor=vec4(a(0.,0.)*.125+(a(-2.,-2.)+a(2.,-2.)+a(-2.,2.)+a(2.,2.))*.03125+(a(0.,-2.)+a(-2.,0.)+a(2.,0.)+a(0.,2.))*.0625+(a(-1.,-1.)+a(1.,-1.)+a(-1.,1.)+a(1.,1.))*.125,1.);}', { t: src, p: px });
  const rise = mk('uniform sampler2D t,b;uniform vec2 p;uniform float k;vec3 a(float x,float y){return texture2D(b,u+vec2(x,y)*p).rgb;}void main(){vec3 c=a(0.,0.)*.25+(a(-1.,0.)+a(1.,0.)+a(0.,-1.)+a(0.,1.))*.125+(a(-1.,-1.)+a(1.,-1.)+a(-1.,1.)+a(1.,1.))*.0625;gl_FragColor=vec4(mix(texture2D(t,u).rgb,c,k),1.);}', { t: src, b: src2, p: px, k: { value: .62 } });
  const U = { t: { value: main.texture }, b: { value: up[0].texture }, v: { value: fog.texture }, z: { value: main.depthTexture }, r: { value: new THREE.Vector4() }, nf: { value: new THREE.Vector2() }, e: { value: 1 }, g: { value: 1 }, s: { value: 0 } };
  const fin = mk(`uniform sampler2D t,b,v,z;uniform vec4 r;uniform vec2 nf;uniform float e,g,s;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 // the mist was worked out on fewer pixels: take it only from neighbours that are as far away as this one, so outlines stay clean
 float d=texture2D(z,u).r,q=24.*(nf.y-nf.x)/(nf.x*nf.y),W=0.;vec2 p=u*r.xy-.5,i=floor(p),f=p-i;vec4 m=vec4(0.);for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){vec2 o=vec2(x,y),c=(i+o+.5)*r.zw,k=1.-abs(o-f);float w=(k.x*k.y+.004)/(.02+abs(texture2D(z,c).r-d)*q);m+=texture2D(v,c)*w;W+=w;}m/=W;
 vec3 x=texture2D(t,u).rgb*m.a+m.rgb+texture2D(b,u).rgb*.34;x*=e;
x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=clamp(x,0.,1.);x=mix(1.055*pow(x,vec3(1./2.4))-.055,x*12.92,vec3(lessThan(x,vec3(.0031308))));
float n=h(gl_FragCoord.xy+vec2(s,s*1.7))+h(gl_FragCoord.yx*1.13+vec2(s*2.3,41.))-1.;x+=n*(.013*g+.003);gl_FragColor=vec4(x,1.);}`, U);
  const pass = (m, to) => { q.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); }, from = (a, b = a) => { src.value = a.texture; px.value.set(1 / b.width, 1 / b.height); };
  return { main, U, VU, type, fine: 4, w: 16, h: 16,
    size(w, h) { this.w = w; this.h = h; main.setSize(w, h); let W = w, H = h; for (let i = 0; i < LV; i++) { W = Math.max(2, W >> 1); H = Math.max(2, H >> 1); dn[i].setSize(W, H); if (i < LV - 1) up[i].setSize(W, H); } this.grid(this.fine); },
    grid(n) { this.fine = n; const a = Math.max(8, Math.ceil(this.w / n)), b = Math.max(8, Math.ceil(this.h / n)); fog.setSize(a, b); U.r.value.set(a, b, 1 / a, 1 / b); },
    run(c) {
      VU.iM.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); VU.o.value.copy(c.position); U.nf.value.set(c.near, c.far); pass(vol, fog);
      from(main); pass(first, dn[0]); for (let i = 1; i < LV; i++) { from(dn[i - 1]); pass(down, dn[i]); }
      for (let i = LV - 2; i >= 0; i--) { const lo = i === LV - 2 ? dn[LV - 1] : up[i + 1]; src2.value = lo.texture; from(dn[i], lo); pass(rise, up[i]); }
      pass(fin, null);
    } };
}
export { VOL };
