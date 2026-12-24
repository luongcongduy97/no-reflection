// What things are made of. Ten tileable surfaces (painted timber, oak, rusty steel, ashlar, render, slate, rope...) are computed once
// on the graphics card into two texture arrays, and one physically based material draws every model from them.
import * as THREE from 'three';
import { sea, GL_LINE } from './sea.js';
export const L = { paint: 0, wood: 1, metal: 2, stone: 3, plaster: 4, slate: 5, rope: 6, net: 7, plain: 8, rock: 9, board: 10 };
const TILE = [2, 1.6, 1.6, 3.2, 4, 2.4, .1, .5, 1, 6, 3.2], DEEP = [.004, .006, .004, .045, .014, .03, .006, .012, .0008, .5, .012], NL = TILE.length, SIZE = 512;   // tile size and relief depth in metres
const arr = a => `float[${NL}](${a.map(x => x.toFixed(5)).join()})`;
const tex = () => { const t = new THREE.WebGLArrayRenderTarget(SIZE, SIZE, NL, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }); return t; };
const RA = tex(), RN = tex();
// ---------- the surfaces ----------
const SURF = `precision highp float;precision highp int;
uint hu(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v.x;}
float h1(vec2 c,vec2 P,float s){c=mod(c,P);return float(hu(uvec2(c)+uvec2(uint(s)*131u+7u,uint(s)*71u+3u))>>8u)/16777215.;}
float n2(vec2 x,vec2 P,float s){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h1(i,P,s),h1(i+vec2(1,0),P,s),f.x),mix(h1(i+vec2(0,1),P,s),h1(i+vec2(1,1),P,s),f.x),f.y);}
float fb(vec2 x,vec2 P,float s){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*n2(x,P,s+float(i)*17.);x*=2.;P*=2.;w*=.5;}return a/.96875;}
vec4 vo(vec2 x,vec2 P,float s,float j){vec2 i=floor(x);float a=9.,b=9.,id=0.,q=0.;for(int v=-1;v<=1;v++)for(int u=-1;u<=1;u++){vec2 g=i+vec2(u,v),p=g+.5+(vec2(h1(g,P,s+1.),h1(g,P,s+2.))-.5)*j-x;float d=dot(p,p);if(d<a){b=a;a=d;id=h1(g,P,s);q=h1(g,P,s+3.);}else if(d<b)b=d;}return vec4(sqrt(a),sqrt(b),id,q);}
#define S(a,b,x) smoothstep(a,b,x)
struct Q{vec3 c;float h,r,m;};   // colour, height, roughness, how much of the vertex colour (the paint) is left
vec2 grain(vec2 u,float s){float w=fb(u*vec2(1,5),vec2(1,5),s),ring=.5+.5*sin((u.y*26.+w*2.6+.35*fb(u*vec2(2,14),vec2(2,14),s+5.))*6.2832),late=S(.5,.92,ring),fi=.6*n2(u*vec2(6,170),vec2(6,170),s+9.)+.4*n2(u*vec2(13,300),vec2(13,300),s+11.),ck=S(.80,.94,n2(u*vec2(3,64),vec2(3,64),s+13.))*S(.42,.72,n2(u*vec2(9,4),vec2(9,4),s+17.));
 return vec2(.45+.2*late+.1*fi-.4*ck,.72+.24*late-.16*fi-.5*ck+.12*w);}
Q surf(vec2 u){Q q;q.m=1.;
#if K==0||K==10
 {   // oil paint on timber: brush marks, crazing, chips down to grey wood
#if K==10
#define RR 2.
#else
#define RR 1.
#endif
  float lap=0.,seam=0.,id=0.;
#if K==10
  {float y=u.y*16.,f=fract(y);id=h1(vec2(floor(y),0.),vec2(16.),5.);lap=f;seam=1.-S(.0,.07,min(f,1.-f));}
#endif
  vec2 g=grain(u*RR+vec2(id*.37,0.),41.);float f=fb(u*4.*RR,vec2(4.)*RR,3.),e=fb(u*vec2(5,9)*RR,vec2(5,9)*RR,7.)+.22*(n2(u*vec2(26,60)*RR,vec2(26,60)*RR,9.)-.5)+.10*(n2(u*vec2(8,110)*RR,vec2(8,110)*RR,12.)-.5)+seam*.05,th=K==10?.76:.70,ch=S(th,th+.02,e),lift=S(th-.06,th,e)*(1.-ch),br=n2(u*vec2(7,150)*RR,vec2(7,150)*RR,15.),cz=S(.86,.93,n2(u*vec2(90,14)*RR,vec2(90,14)*RR,19.));
  vec3 bare=vec3(.165,.140,.110)*g.y;q.c=mix(vec3(.80+.22*f-.05*br-.12*cz)*(.92+.12*id),bare,ch);q.c*=1.-.75*seam;q.h=mix(.62+.05*br+.10*lift-.05*cz,.25+.3*g.x,ch)-.55*seam-lap*.12;q.r=mix(.40+.22*f,.86,ch);q.m=1.-ch;}
#elif K==1
 {vec2 g=grain(u,61.);float w=S(.45,.75,fb(u*3.,vec2(3.),29.));vec4 kn=vo(u*vec2(3,7),vec2(3,7),33.,.9);float k2=kn.z<.16?1.-S(.05,.22,kn.x):0.;q.c=mix(vec3(1.,.93,.84),vec3(.98,1.,1.02),w)*g.y*(1.+.12*w);q.c*=1.-.6*k2;q.h=g.x-.12*k2;q.r=.74+.14*w;}
#elif K==2
 {   // painted steel: chips, bleeding rust, pits
  float f=fb(u*5.,vec2(5.),61.),e=f+.17*(fb(u*36.,vec2(36.),63.)-.5),ch=min(1.,S(.645,.665,e)+S(.77,.79,fb(u*13.,vec2(13.),67.))),ed=S(.58,.645,e)*(1.-ch),rs=fb(u*9.,vec2(9.),71.),pit=S(.6,.8,n2(u*120.,vec2(120.),73.)),st=S(.52,.86,n2(u*vec2(44,2),vec2(44,2),79.))*S(.3,.7,n2(u*vec2(12,6),vec2(12,6),83.));
  vec3 ru=mix(vec3(.17,.065,.025),vec3(.42,.20,.085),rs)*(1.-.35*pit);q.m=(1.-ch)*(1.-.55*st)*(1.-.35*ed);q.c=mix(vec3(.80+.24*fb(u*3.,vec2(3.),89.)),ru,min(1.,(1.-q.m)*2.4));q.h=.6+.12*ed-.28*ch-.12*pit*ch;q.r=mix(.40+.14*f,.9,ch);}
#elif K==3
 {   // coursed ashlar: eight courses, broken bond, worn arrises
  float y=u.y*8.,ro=floor(y),fy=fract(y),x=u.x*4.+.5*mod(ro,2.)+.24*(h1(vec2(ro,1.),vec2(8.),3.)-.5),co=floor(x),fx=fract(x),id=h1(vec2(co,ro),vec2(4.,8.),9.),w=.03*(fb(u*14.,vec2(14.),21.)-.5);
  float d=min(min(fx,1.-fx)*.8,min(fy,1.-fy)*.4)+w,jo=1.-S(.012,.045,d),f=fb(u*10.,vec2(10.),13.),g=fb(u*44.,vec2(44.),17.),li=S(.60,.72,fb(u*7.,vec2(7.),29.)),pt=vo(u*34.,vec2(34.),23.,.9).x;
  q.c=vec3(.62+.34*id+.26*(f-.5)+.16*(g-.5))*mix(vec3(1.),vec3(1.03,1.,.94),id);q.c=mix(q.c,vec3(.80,.84,.74),li*.35);q.c*=1.-.62*jo;q.h=.55+.22*S(.0,.12,d)+.18*(id-.5)*(1.-jo)+.24*(f-.5)+.10*(g-.5)-.35*jo-.06*S(.3,.0,pt);q.r=.80+.12*g;}
#elif K==4
 {   // lime render: damp stains, hairlines, patches fallen off the rubble behind
  float f=fb(u*3.,vec2(3.),101.),g=fb(u*22.,vec2(22.),103.),e=fb(u*4.,vec2(4.),107.)+.12*(fb(u*24.,vec2(24.),109.)-.5),of=S(.70,.715,e);vec4 cr=vo(u*5.+.3*fb(u*10.,vec2(10.),111.),vec2(5.),113.,.9),rb=vo(u*vec2(13,20),vec2(13,20),117.,.8);float hl=(1.-S(.004,.02,cr.y-cr.x))*S(.5,.62,f),jo=1.-S(.03,.16,rb.y-rb.x);
  q.c=mix(vec3(.74+.30*f+.10*(g-.5)-.25*hl),vec3(.40,.38,.35)*(.6+.6*rb.z)*(1.-.6*jo),of);q.h=mix(.7+.10*g+.06*f-.25*hl,.35+.18*rb.z-.3*jo,of);q.r=.82+.1*g;q.m=1.-of*.9;}
#elif K==5
 {   // slates: rows of split stone, ragged lower edge, a few slipped
  float y=u.y*10.,ro=floor(y),x=u.x*12.+.5*mod(ro,2.),co=floor(x),id=h1(vec2(co,ro),vec2(12.,10.),5.),fx=fract(x),fy=fract(y)+.10*(id-.5)*step(.8,id)+.05*(n2(u*60.,vec2(60.),7.)-.5),sd=1.-S(.02,.07,min(fx,1.-fx)),lo=1.-S(.0,.10,fy),f=fb(u*vec2(30,12),vec2(30,12),11.),ms=S(.60,.74,fb(u*5.,vec2(5.),13.));
  q.c=vec3(.60+.42*id+.22*(f-.5))*mix(vec3(1.),vec3(.86,.97,1.08),h1(vec2(co,ro),vec2(12.,10.),8.));q.c=mix(q.c,vec3(.52,.60,.34),ms*.45);q.c*=(1.-.55*sd)*(1.-.7*lo);q.h=.85-.55*fy+.10*f+.08*id-.3*sd-.25*lo;q.r=.52+.25*f+.2*ms;}
#elif K==6
 {float a=fract(u.x*3.+u.y*2.),t=sin(a*3.14159),f=n2(vec2(u.x*3.+u.y*2.,u.y*18.-u.x*9.)*vec2(4,2),vec2(12.,36.),3.);q.c=vec3(.42+.55*t+.2*(f-.5));q.h=.2+.7*t+.15*f;q.r=.92;}
#elif K==7
 {vec2 d=abs(fract(vec2(u.x+u.y,u.x-u.y)*7.+.10*vec2(fb(u*6.,vec2(6.),3.),fb(u*6.,vec2(6.),5.)))-.5);float l=max(S(.36,.46,d.x),S(.36,.46,d.y)),k2=S(.34,.46,d.x)*S(.34,.46,d.y);q.c=vec3(.10+.75*l+.25*k2);q.h=.1+.6*l+.3*k2;q.r=.9;}
#elif K==8
 {float f=fb(u*6.,vec2(6.),3.),sc=S(.94,.98,n2(u*vec2(5,170),vec2(5,170),5.))+S(.95,.98,n2(u*vec2(150,6),vec2(150,6),8.));q.c=vec3(.86+.18*f+.10*sc);q.h=.5+.2*f-.3*sc;q.r=.42+.18*f+.1*sc;}
#else
 {   // sea rock: split planes, cracks, pits, crusts of lichen
  float f=fb(u*3.,vec2(3.),3.),g=fb(u*vec2(16,22),vec2(16,22),7.),v=fb(u*64.,vec2(64.),9.);vec4 a=vo(u*4.+.5*vec2(fb(u*6.,vec2(6.),11.),fb(u*6.,vec2(6.),12.)),vec2(4.),13.,.95),b=vo(u*vec2(11,15)+.4*g,vec2(11,15),17.,.95),p=vo(u*46.,vec2(46.),23.,.9);
  float c1=(1.-S(.0,.06,a.y-a.x))*S(.50,.64,fb(u*5.,vec2(5.),41.)),c2=(1.-S(.0,.09,b.y-b.x))*S(.50,.66,f),pt=p.z<.3?1.-S(.08,.26,p.x):0.,li=S(.60,.70,fb(u*11.,vec2(11.),29.))*S(.45,.6,f);
  q.c=vec3(.64+.34*(f-.5)+.44*(g-.5)+.22*(v-.5)+.16*(a.z-.5)+.10*(b.z-.5));q.c=mix(q.c,vec3(.86,.90,.82),li*.42);q.c*=(1.-.42*c1)*(1.-.28*c2)*(1.-.35*pt);q.h=.40+.22*f+.21*g+.055*v+.10*a.z+.06*b.z-.16*c1-.08*c2-.05*pt;q.r=.80+.12*v-.05*li;}
#endif
 return q;}`;
export function bake(renderer) {   // fills both arrays; call again if the graphics context was lost. One small program for each surface: a single big one takes some drivers many seconds to compile
  const vs = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', opt = { glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: vs }, near = THREE.NearestFilter;
  const tmp = new THREE.WebGLRenderTarget(SIZE, SIZE, { count: 2, depthBuffer: false, minFilter: near, magFilter: near, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), U = { a: { value: tmp.textures[0] }, b: { value: tmp.textures[1] }, d: { value: 0 }, w: { value: 0 } };
  const out = new THREE.ShaderMaterial({ ...opt, uniforms: U, fragmentShader: `precision highp float;in vec2 u;layout(location=0) out vec4 o;uniform sampler2D a,b;uniform float d;uniform int w;float H(vec2 e){vec4 t=texture(b,u+e/${SIZE}.);return t.r+t.g/255.;}
void main(){if(w==0){o=texture(a,u);return;}vec2 s=vec2(H(vec2(1,0))-H(vec2(-1,0)),H(vec2(0,1))-H(vec2(0,-1)))*d;o=vec4(normalize(vec3(-s,1.)).xy*.5+.5,texture(b,u).b,H(vec2(0)));}` });
  const sc = new THREE.Scene(), c = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), old = renderer.getRenderTarget(), draw = (m, rt, k) => { q.material = m; renderer.setRenderTarget(rt, k); renderer.render(sc, c); }; q.frustumCulled = false; sc.add(q);
  for (let k = 0; k < NL; k++) {
    const m = new THREE.ShaderMaterial({ ...opt, fragmentShader: `#define K ${k}\n` + SURF + `in vec2 u;layout(location=0) out vec4 o;layout(location=1) out vec4 p;void main(){Q q=surf(u);o=vec4(sqrt(clamp(q.c,0.,1.)),q.m);float h=clamp(q.h,0.,.999)*255.,i=floor(h);p=vec4(i/255.,h-i,clamp(q.r,0.,1.),1.);}` });
    draw(m, tmp); U.d.value = DEEP[k] / TILE[k] * SIZE / 2; for (const [w, rt] of [RA, RN].entries()) { rt.texture.mipmapsAutoUpdate = k === NL - 1; U.w.value = w; draw(out, rt, k); } m.dispose();
  }
  renderer.setRenderTarget(old); out.dispose(); tmp.dispose(); q.geometry.dispose();
}
// ---------- the material ----------
// the shadow map of the boat's lantern (shade.js). uLm: world to map, uLk: 1 when it is in use, 0 to fall back on the view baked into the model
export const LAMP = { tLs: { value: null }, uLm: { value: new THREE.Matrix4() }, uLk: { value: 0 } };
export const foam = { value: 1 }, G = { uW: { value: sea.uw }, uTop: sea.uTop, tA: { value: RA.texture }, tN: { value: RN.texture }, uFoam: foam, uSky: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uGlow: { value: 1 } };
const NOISE = `vec3 nrSky(vec3 d,float r){float y=d.y+r*.25;vec3 c=mix(uSky,uZen,1.-exp(-max(y,0.)*2.2));float g=max(dot(d,vec3(-.551,.341,-.762)),0.);c+=vec3(.021,.034,.041)*(pow(g,mix(9.,3.,r))*1.6)*uGlow;return mix(c,uSky*.22,smoothstep(.06,-.22+r*-.3,d.y));}`;
// tri: textures projected along the three axes (rocks have no uvs). lamp: the first point light is the boat's own lantern, and the boat stands in its own light
// town: a uniform with the brightness of the street lamps, whose light is baked on the vertices (see Kit.build, glow)
// gone: a uniform from 0 to 1 that dissolves the model grain by grain, without sorting or a second shader at the moment it starts
export function surface({ tri = false, lamp = false, town = null, gone = null, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side }); m.customProgramCacheKey = () => 'nr' + +tri + +lamp + +!!town + +!!gone;
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, G, town && { uTown: town }, gone && { uGone: gone }, lamp && LAMP); const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('shader chunk missing: ' + a); return s.replace(a, () => b); };
    let v = q.vertexShader, f = q.fragmentShader;
    v = rep(v, '#include <common>', `#include <common>
attribute vec4 aT,aS;varying float vSea;${GL_LINE}varying vec4 vT;varying vec3 vS,vWp,vWn;varying vec2 vQ;flat varying ivec2 vK;const float TS[${NL}]=${arr(TILE)};`);
    v = rep(v, '#include <project_vertex>', `#include <project_vertex>
int fl=int(aS.x+.5);vK=ivec2(fl&31,fl>>5);vQ=uv/TS[vK.x];vT=vec4(aT.rgb*aT.rgb,aT.a);vS=aS.yzw/255.;vWp=(modelMatrix*vec4(transformed,1.)).xyz;vSea=vK.y>0?swellH(vWp.xz):0.;vWn=mat3(modelMatrix)*(objectNormal/vec3(dot(modelMatrix[0],modelMatrix[0]),dot(modelMatrix[1],modelMatrix[1]),dot(modelMatrix[2],modelMatrix[2])));`);
    f = rep(f, '#include <common>', `#include <common>
precision highp sampler2DArray;uniform sampler2DArray tA,tN;varying float vSea;uniform float uTop,uFoam,uGlow${town ? ',uTown' : ''}${gone ? ',uGone' : ''};uniform vec3 uSky,uZen;varying vec4 vT;varying vec3 vS,vWp,vWn;varying vec2 vQ;flat varying ivec2 vK;` + NOISE + (lamp ? `
precision highp sampler2DShadow;uniform sampler2DShadow tLs;uniform mat4 uLm;uniform float uLk;
float lampSee(vec3 p,float baked){vec4 q=uLm*vec4(p,1.);if(uLk<.5||q.w<.42)return uLk<.5?baked:1.;vec3 c=q.xyz/q.w;if(min(c.x,c.y)<.004||max(c.x,c.y)>.996)return baked;
 float a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),s=0.,w=(.0022+.0011*min(q.w,4.));for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)*.1),t=a+float(i)*2.39996;s+=textureLod(tLs,vec3(c.xy+vec2(cos(t),sin(t))*r*w,c.z-.00035),0.);}return s*.1;}` : ''));
    f = rep(f, '#include <map_fragment>', (tri ? `vec3 wn=normalize(vWn),bw=pow(abs(wn),vec3(5.));bw/=bw.x+bw.y+bw.z;vec3 tp=vWp/${TILE[L.rock].toFixed(1)}*1.35;float ly=float(vK.x);
vec4 Ax=texture(tA,vec3(tp.zy,ly)),Ay=texture(tA,vec3(tp.xz+.37,ly)),Az=texture(tA,vec3(tp.xy+.71,ly)),Nx=texture(tN,vec3(tp.zy,ly)),Ny=texture(tN,vec3(tp.xz+.37,ly)),Nz=texture(tN,vec3(tp.xy+.71,ly));
vec4 A=Ax*bw.x+Ay*bw.y+Az*bw.z,Nm=Nx*bw.x+Ny*bw.y+Nz*bw.z;` : `vec4 A=texture(tA,vec3(vQ,float(vK.x))),Nm=texture(tN,vec3(vQ,float(vK.x)));`) + `
vec4 cT=clamp(vT,0.,1.);vec3 cS=clamp(vS,0.,1.);   // on slivers the antialiased edge is shaded outside the triangle, where these run far out of range
A.rgb*=A.rgb;float ao=cT.a,wy=vWp.y+.10*sin(vWp.x*1.7+vWp.z*.6)+.09*sin(vWp.z*2.3-vWp.x*.5)+(Nm.a-.5)*${tri ? '.35' : '.07'},wl=wy-vSea,wet=vK.y>0?1.-smoothstep(.10,.95,vK.y>1?wy-max(vSea,uTop*.55):wl):0.,ro=Nm.b*cS.x*2.;
diffuseColor.rgb*=A.rgb*mix(vec3(1.),cT.rgb,A.a);
if(vK.y>1){float w2=smoothstep(1.05,.35,wy)*smoothstep(-.6,.0,wy);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.034,.014)*(.4+1.5*Nm.a),w2*.72);float bn=smoothstep(.62,.74,fract(Nm.a*7.3+A.r*3.1))*smoothstep(.45,.8,wy)*smoothstep(1.55,1.,wy);diffuseColor.rgb+=vec3(.10,.105,.095)*bn;}
diffuseColor.rgb*=mix(1.,.46,wet);ro=mix(ro,.24+.25*Nm.a,wet*.85);ro=max(ro,min(.6,length(vViewPosition)*.0024));   // far away a sharp glint would only be a flickering dot
`);
    f = rep(f, '#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ro,.06,1.);'); f = rep(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=cS.y*A.a;');
    f = rep(f, '#include <normal_fragment_maps>', tri ? `{vec2 a=Nx.xy*2.-1.,b=Ny.xy*2.-1.,c=Nz.xy*2.-1.;vec3 w=wn+vec3(0.,a.y,a.x)*bw.x+vec3(b.x,0.,b.y)*bw.y+vec3(c.x,c.y,0.)*bw.z;normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`
      : `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ux=dFdx(vQ),uy=dFdy(vQ);vec3 a=cross(py,normal),b=cross(normal,px),t=a*ux.x+b*uy.x,s=a*ux.y+b*uy.y;float d=max(dot(t,t),dot(s,s));if(d>1e-20){vec2 n=(Nm.xy*2.-1.)*inversesqrt(d);float z=sqrt(max(0.,1.-dot(Nm.xy*2.-1.,Nm.xy*2.-1.)));normal=normalize(t*n.x+s*n.y+normal*z);}}`);
    let lc = THREE.ShaderChunk.lights_fragment_begin; if (lamp) lc = rep(lc, 'getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight );\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color*=.05+.95*lampSee(vWp+normalize(vWn)*.022,cS.z);\n#endif');
    lc = rep(lc, '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', 'vec3 warm=reflectedLight.directDiffuse;\n#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )');   // what the lamps give, before moon and sky are added
    f = rep(f, '#include <lights_fragment_begin>', lc + '\nradiance=1.5*nrSky(transformDirection2(reflect(-geometryViewDir,geometryNormal)),material.roughness);'); f = rep(f, 'void main() {', 'vec3 transformDirection2(vec3 d){return normalize((vec4(d,0.)*viewMatrix).xyz);}\nvoid main() {' + (gone ? '\nif(uGone>0.&&fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))<uGone)discard;' : ''));
    f = rep(f, '#include <lights_fragment_end>', `#include <lights_fragment_end>
vec3 al=max(diffuseColor.rgb,vec3(1e-4)),dim=mix(vec3(dot(al,vec3(.3,.59,.11))),al,.38)/al;reflectedLight.directDiffuse=warm+(reflectedLight.directDiffuse-warm)*dim;reflectedLight.indirectDiffuse*=dim;   // eyes see little colour by moonlight: paint and wood only turn warm where a lamp reaches them
reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=.3+.7*ao;reflectedLight.directSpecular*=ao;`);
    f = rep(f, '#include <opaque_fragment>', (town ? 'outgoingLight+=diffuseColor.rgb*vec3(1.,.52,.20)*(cS.z*cS.z*uTown*1.6);\n' : '') + `float fw=log2(max(length(fwidth(vWp))*160.,1.));if(vK.y>1&&wl<.9){float up=max(wl-.04,0.)/(.10+.16*uTop),fa=textureLod(tN,vec3(vWp.xz*.31+vWp.y*.23,9.),fw).a,fb=textureLod(tN,vec3(vWp.zx*.93-vWp.y*.41,9.),fw+1.5).a,wh=exp(-up*up)*smoothstep(-1.4,1.2,sin(vWp.x*.9+vWp.z*1.3)+.7*sin(vWp.z*.7-vWp.x*1.9));outgoingLight+=vec3(.075,.100,.106)*uFoam*wh*smoothstep(1.12-.74*wh,1.42-.74*wh,.5+(fa-.72)*3.4+(fb-.72)*2.6);}   // the sea leaves torn foam where it touches
vec3 ex=max(outgoingLight-1.,vec3(0.));outgoingLight=clamp(outgoingLight,vec3(0.),vec3(1.))+ex/(1.+ex*.4);gl_FragColor=vec4(outgoingLight,opacity);   // soft limit: lit edges stay smooth and no glint can overflow the half-float target
`);
    q.vertexShader = v; q.fragmentShader = f;
  };
  return m;
}
export const M = { solid: surface(), rock: surface({ tri: true }) };
// lantern glass: faint at the front, brighter at the rim, lit by the flame inside (its colour object is shared with the lamp)
export const glass = c => new THREE.ShaderMaterial({ uniforms: { c: { value: c }, s: G.uSky }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;y=uv.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;varying float y;uniform vec3 c,s;void main(){vec3 N=normalize(n),V=normalize(v);float k=1.-abs(dot(N,V)),g=pow(max(dot(reflect(-V,N),normalize(vec3(-.45,.7,.35))),0.),40.);gl_FragColor=vec4(c*(.035+.22*k*k)+s*(.10+k*k*k*1.6+g*3.),1.);}' });

// the flame: blue at the wick, white-hot inside, amber at the edge. It licks upward and leans, slowly: nothing in this game flickers fast
export const FLAME = { uT: { value: 0 }, uCalm: { value: 0 } };
export function flameMat() { const c = new THREE.Color(0, 0, 0), m = new THREE.ShaderMaterial({ uniforms: { c: { value: c }, ...FLAME }, vertexShader: `uniform float uT,uCalm;varying float y;varying vec3 n,v;void main(){vec3 p=position;y=clamp((p.y+.07)/.195,0.,1.);float o=modelMatrix[3].x*.7+modelMatrix[3].z,k=y*y*(1.-uCalm);p.x+=k*(.016*sin(uT*3.1+o)+.010*sin(uT*5.3+o*2.+y*5.));p.z+=k*(.014*sin(uT*2.7+o*1.4)+.009*sin(uT*4.6-y*6.));p.y+=k*.022*sin(uT*3.7+o);vec4 q=modelViewMatrix*vec4(p,1.);v=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}`,
  fragmentShader: `varying float y;varying vec3 n,v;uniform vec3 c;void main(){float f=abs(dot(normalize(n),normalize(v))),hot=smoothstep(.15,.95,f)*(1.-.55*y);vec3 t=mix(vec3(1.,.62,.34),vec3(1.12,1.28,1.55),hot);float lv=clamp(c.r*.5,0.,1.);t=mix(t,vec3(.42,.72,2.3),smoothstep(.22,.0,y)*.55*lv);gl_FragColor=vec4(c*t*(.80+.45*hot),1.);}` }); m.color = c; return m; }
