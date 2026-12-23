// Final picture: soft bloom, exposure (eyes adapting to the dark), grain and dither against banding.
import * as THREE from 'three';
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk = (fs, U) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'precision highp float;varying vec2 u;' + fs, uniforms: U, depthTest: false, depthWrite: false });
export function makePost(renderer) {
  const hf = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), type = hf ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const main = new THREE.WebGLRenderTarget(16, 16, { type, samples: 4 }), o = { type, depthBuffer: false }, b1 = new THREE.WebGLRenderTarget(8, 8, o), b2 = new THREE.WebGLRenderTarget(8, 8, o), c1 = new THREE.WebGLRenderTarget(4, 4, o), c2 = new THREE.WebGLRenderTarget(4, 4, o);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); q.frustumCulled = false; sc.add(q);
  const px = { value: new THREE.Vector2() }, src = { value: null };
  const down = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=min(texture2D(t,u+vec2(x,y)*p).rgb,vec3(6.));c/=9.;gl_FragColor=vec4(c*smoothstep(.02,.5,max(c.r,max(c.g,c.b))),1.);}', { t: src, p: px });
  const blur = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0702;gl_FragColor=vec4(c,1.);}', { t: src, p: px });
  const U = { t: { value: main.texture }, b: { value: b1.texture }, c: { value: c1.texture }, e: { value: 1 }, g: { value: 1 }, s: { value: 0 }, a: { value: 1 } };
  const fin = mk(`uniform sampler2D t,b,c;uniform float e,g,s,a;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 x=texture2D(t,u).rgb+texture2D(b,u).rgb*.16+texture2D(c,u).rgb*.20;x*=e;
x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);x=clamp(x,0.,1.);x=mix(1.055*pow(x,vec3(1./2.4))-.055,x*12.92,vec3(lessThan(x,vec3(.0031308))));
float n=h(gl_FragCoord.xy+vec2(s,s*1.7))+h(gl_FragCoord.yx*1.13+vec2(s*2.3,41.))-1.;x+=n*(.013*g+.003);gl_FragColor=vec4(x,1.);}`, U);
  const pass = (m, to) => { q.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  return { main, U, type,
    size(w, h) { main.setSize(w, h); const W = Math.max(8, w >> 2), H = Math.max(8, h >> 2); b1.setSize(W, H); b2.setSize(W, H); c1.setSize(W >> 2 || 2, H >> 2 || 2); c2.setSize(W >> 2 || 2, H >> 2 || 2); },
    run() {
      src.value = main.texture; px.value.set(1.3 / main.width, 1.3 / main.height); pass(down, b1);
      const bl = (A, B) => { src.value = A.texture; px.value.set(1 / A.width, 0); pass(blur, B); src.value = B.texture; px.value.set(0, 1 / A.height); pass(blur, A); };
      bl(b1, b2); src.value = b1.texture; px.value.set(1 / b1.width, 1 / b1.height); pass(blur, c1); bl(c1, c2); bl(c1, c2);
      pass(fin, null);
    } };
}
