// Как рисуется картина: косая проекция, минеральные краски, тушь по контуру, листовое золото.
import * as T from 'three';
T.ColorManagement.enabled = false;
export { T };
const V3 = T.Vector3;
export const hex = h => new T.Color(h);
export const E = 36 * Math.PI / 180, SE = Math.sin(E), CE = Math.cos(E), K = .7; // наклон и косина мира
// Точка картины (в её координатах) -> земля
export const G = (sx, sy) => { const z = -sy / SE; return [sx + K * z, z]; };
export const toScreen = (x, y, z) => [x - K * z, y * CE - z * SE];

// ---- камера с косой параллельной проекцией ----
export class View {
  constructor(el = E, k = K) { this.el = el; this.k = k; this.cx = 0; this.cy = 0; this.h = 20; this.ox = 0; this.oy = 0; this.aspect = 1; this.cam = new T.Camera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; }
  update() {
    const s = Math.sin(this.el), c = Math.cos(this.el), D = 300, m = this.cam;
    m.matrixWorldInverse.set(1, 0, -this.k, -this.cx, 0, c, -s, -this.cy, 0, s, c, -D, 0, 0, 0, 1);
    m.matrixWorld.copy(m.matrixWorldInverse).invert();
    m.projectionMatrix.set(2 / (this.h * this.aspect), 0, 0, this.ox, 0, 2 / this.h, 0, this.oy, 0, 0, -2 / 600, -1, 0, 0, 0, 1);
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); return this;
  }
  toPicture(nx, ny) { return [this.cx + (nx - this.ox) * this.h * this.aspect / 2, this.cy + (ny - this.oy) * this.h / 2]; }
  toNdc(sx, sy) { return [(sx - this.cx) * 2 / (this.h * this.aspect) + this.ox, (sy - this.cy) * 2 / this.h + this.oy]; }
  ndcOf(x, y, z) { return this.toNdc(x - this.k * z, y * Math.cos(this.el) - z * Math.sin(this.el)); }
  plane(nx, ny, y) { const [sx, sy] = this.toPicture(nx, ny), z = (y * Math.cos(this.el) - sy) / Math.sin(this.el); return [sx + this.k * z, z]; }
}

// ---- шесть створок: время года и час ----
const P = (ga, gb, lit, shd, night) => ({ ga: hex(ga), gb: hex(gb), lit: new V3(...lit), shd: new V3(...shd), night });
export const PANELS = [
  P('#b3c08a', '#e0cf9c', [1.02, 1, .95], [.68, .73, .8], 0),
  P('#93b27c', '#decb95', [1.03, 1.02, .97], [.63, .7, .76], 0),
  P('#7fa283', '#b3ba95', [.9, .95, .95], [.56, .65, .7], .25),
  P('#b2ab80', '#dcb788', [1.03, .88, .74], [.52, .52, .66], .5),
  P('#c79f58', '#e2bd7c', [1.02, .94, .83], [.62, .58, .63], .12),
  P('#dcdcd6', '#c6c9cb', [.74, .78, .88], [.43, .47, .6], 1),
];
export const PW = 22;
const U = { // общие для всех красок
  uT: { value: 0 }, uL: { value: new V3(-.5, .92, .5).normalize() }, uSh: { value: null }, uShM: { value: new T.Matrix4() }, uShOn: { value: 1 },
  uGA: { value: PANELS.map(p => new V3(p.ga.r, p.ga.g, p.ga.b)) }, uGB: { value: PANELS.map(p => new V3(p.gb.r, p.gb.g, p.gb.b)) },
  uLit: { value: PANELS.map(p => p.lit) }, uShd: { value: PANELS.map(p => p.shd) }, uNi: { value: PANELS.map(p => p.night) },
  uPx: { value: -1 }, uDap: { value: 0 }, uLac: { value: 0 }, uGl: { value: new T.Vector2(0, 0) }, uCal: { value: new V3(1e4, 1e4, 0) }, uK: { value: K }, uSE: { value: SE },
};
export { U };
{ let s = 11; const d = new Uint8Array(256 * 256); for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s >> 8) & 255; } const t = new T.DataTexture(d, 256, 256, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.uNz = { value: t }; }

const NOISE = `
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
uniform sampler2D uNz; float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;} // шум из текстуры: шейдер собирается быстрее и считает меньше
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
`;
const VERT = `
in vec3 aCol; in vec4 aK; in vec2 aUv;
uniform float uT; uniform mat4 uShM;
out vec3 vW,vN,vC; out vec2 vU; flat out vec4 vK; out vec4 vS; out vec3 vL; flat out vec2 vM;
void main(){ vec4 w=modelMatrix*vec4(position,1.);
  if(aK.z>0.){float s=sin(uT*1.1+w.x*.35+w.z*.5)+.45*sin(uT*2.6+w.x*1.1);w.x+=s*aK.z;w.z+=s*aK.z*.35;}
  vL=position; vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vC=aCol; vU=aUv; vK=aK; vS=uShM*vec4(w.xyz+vN*.06,1.); vM=modelMatrix[3].xz;
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG_HEAD = `precision highp float; precision highp int;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;
uniform vec3 uCal; uniform float uT,uShOn,uPx,uDap,uLac,uK; uniform vec3 uL; uniform sampler2D uSh; uniform vec3 uGA[6],uGB[6],uLit[6],uShd[6]; uniform float uNi[6];
in vec3 vW,vN,vC; in vec2 vU; flat in vec4 vK; in vec4 vS; in vec3 vL; flat in vec2 vM;
${NOISE}
float ln(float x,float w,float f){float d=abs(fract(x-.5)-.5);return (1.-smoothstep(w*.5,w*.5+f*1.2,d))*smoothstep(.6,.2,f);}
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
vec2 id2(float i){float v=floor(fract(i)*65535.);return vec2(floor(v/256.),mod(v,256.))/255.;}
float shadow(){ if(uShOn<.5)return 1.; vec3 p=vS.xyz*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 1.; vec2 t=1./vec2(textureSize(uSh,0)); float s=0.;
  for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.);s+=step(p.z-.0012,textureLod(uSh,p.xy+o*t*1.1,0.).r);} return s/9.; }
int pa,pb; float pt; void panel(){ float x=(uPx>=0.?uPx:(vW.x-uK*vW.z)/${PW}.)-.5; x=clamp(x,0.,4.999); pa=int(floor(x)); pb=pa+1; pt=smoothstep(.36,.64,fract(x)); }
#define SE(a) mix(a[pa],a[pb],pt)
`;
const FRAG = FRAG_HEAD + `
void main(){ vec2 dU=fwidth(vU); float dX=fwidth(vW.x-uK*vW.z); panel(); int k=int(vK.x+.5); vec3 n=normalize(vN),c=vC; float id=vK.y,glow=0.,sh=shadow(),flatN=0.,spec=0.,gold=0.; vec2 u=vU; float ink=0.;
  float night=SE(uNi);
  float nd=dot(n,uL), wrap=smoothstep(-.05,.3,nd);
  if(k==1){ // черепица
    float a=fract(u.x/.24)-.5; c*=.86+.32*smoothstep(.5,.0,abs(a)); ink=ln(u.x/.24+.5,.12,dU.x/.24)*.75+ln(u.y/.34,.07,dU.y/.34)*.3; c*=.94+.12*h2(floor(u/vec2(.24,.34)));
  } else if(k==2){ // доски
    float b=floor(u.x/.3); c*=.88+.2*h1(b+vK.y*9.); c*=.95+.1*vn(vec2(u.x*22.,u.y*1.6+b*5.)); ink=ln(u.x/.3,.06,dU.x/.3)*.6;
  } else if(k==3){ // дранка
    float r=floor(u.y/.26); vec2 q=vec2(u.x/.42+h1(r)*3.,u.y/.26); c*=.85+.26*h2(floor(q)); ink=ln(q.y,.09,dU.y/.26)*.5+ln(q.x,.05,dU.x/.42)*.35;
  } else if(k==4){ // солома
    c*=.78+.4*vn(vec2(u.x*16.,u.y*1.4)); c*=1.-.25*ln(u.y/.55+.18*vn(u*3.),.12,dU.y/.55); 
  } else if(k==5){ // сёдзи
    c*=.97+.05*vn(u*9.); ink=max(ln(u.x/.34,.09,dU.x/.34),ln(u.y/.3,.09,dU.y/.3))*.75; glow=night*(1.-ink)*.95;
  } else if(k==6||k==16||k==20){ // земля
    vec2 p=vW.xz; float a=fb(p*.13),b=fb(p*.42+9.); vec3 ga=SE(uGA),gb=SE(uGB);
    float g=smoothstep(.38,.62,a*.7+b*.35); c=mix(gb,ga,g); float dots=smoothstep(.78,.9,vn(p*vec2(3.4,4.6)))*g; c=mix(c,ga*.72,dots*.55);
    if(k==16){ float e=abs(u.x)+.22*(vn(p*1.7)-.5); vec3 r=mix(vec3(.93,.85,.68),gb*1.06,.45); r*=.95+.09*vn(p*vec2(1.5,6.)); if(e>1.)discard; c=mix(r,r*.82,smoothstep(.8,1.,e)); }
    flatN=1.; id=k==16?.77:.11;
  } else if(k==7){ // кладка
    vec2 q=u*vec2(1.7,2.3); q.x+=.5*mod(floor(q.y),2.)+.2*vn(q); vec2 f=abs(fract(q)-.5); float e=max(f.x,f.y); c*=.8+.34*h2(floor(q)); ink=smoothstep(.41,.47,e)*.6*smoothstep(.7,.3,dU.x*1.7);
  } else if(k==8){ // вода: лазурит и линии течения
    float f=u.y*1.; float w=u.x*7.+1.3*sin(f*.55+u.x*2.)+.7*sin(f*1.3-uT*.25)+1.2*vn(vec2(u.x*2.,f*.6-uT*.18)); float L=ln(w,.11,dU.x*9.+dU.y*.6);
    c=mix(vec3(.17,.35,.52),vec3(.36,.56,.66),smoothstep(.25,1.,abs(u.x))); c=mix(c,c*vec3(.78,.84,1.),smoothstep(0.,1.,night)); c*=.94+.1*vn(vec2(u.x*3.,f*.4)); c=mix(c,vec3(.86,.9,.86),L*(.5+.3*vn(vec2(f*.7-uT*.3,u.x*4.)))); flatN=1.; id=.33;
  } else if(k==9){ // хвоя и листва: удары кистью
    vec2 q=vec2(vL.x-uK*vL.z,vL.y*.81-vL.z*.588); float s=vn(q*vec2(3.,2.)+vK.y*40.); c*=.7+.55*smoothstep(-.5,.95,n.y+(s-.5)*.7); float d=smoothstep(.62,.72,vn(vec2(q.x*15.+q.y*5.,q.y*4.6)+vK.y*9.)); float hi=smoothstep(.68,.78,vn(vec2(q.x*13.-q.y*4.,q.y*4.2)+31.)); c=mix(c,c*.52,d*.75*smoothstep(2.4,1.2,dX*15.)); c=mix(c,c*1.3+.03,hi*.6*smoothstep(-.2,.7,n.y)); n=normalize(mix(n,vec3(0,1,0),.62)); 
  } else if(k==10){ // холмы: малахит стекает в бумагу
    float h=clamp(u.y,0.,1.); vec3 gb=SE(uGB); c=mix(gb,c,smoothstep(.02,.75,h+.18*(fb(vW.xz*.5)-.5))); float d=smoothstep(.74,.86,vn(vW.xz*vec2(2.6,3.)+vW.y)); c=mix(c,c*.62,d*.45*h); ink=0.; n=normalize(mix(n,vec3(0,1,0),.4));
  } else if(k==22||k==23){ float h=clamp(u.y,0.,1.); vec3 gb=SE(uGB); float a=u.x*9.; float s=vn(vec2(a*2.2,h*2.4)); float f=smoothstep(.5,.56,vn(vec2(a*3.1+h*2.,h*3.2+7.))); vec3 base=mix(c,c*vec3(.55,.68,.74),smoothstep(.35,.7,s)); base=mix(base,base*.62,f*.5*smoothstep(.05,.4,h)); if(k==23){ float sn=smoothstep(.0,.04,h-.5-.2*vn(vec2(a*3.4,1.))); base=mix(base,vec3(.95,.95,.93)*(.86+.14*(1.-f)),sn); } c=mix(gb,base,smoothstep(.02,.42,h+.1*(s-.5))); n=normalize(mix(n,vec3(0,1,0),.25));
  } else if(k==24){ // цветы сливы
    vec2 q=vec2(vL.x-uK*vL.z,vL.y*.81-vL.z*.588)*9.; vec2 f=fract(q)-.5; float r=h2(floor(q)); c=mix(c*.9,vec3(.98,.95,.92),smoothstep(.42,.3,length(f+(r-.5)*.4))); c=mix(c,vec3(.76,.3,.3),smoothstep(.12,.06,length(f+(r-.5)*.4))*step(.45,r)); n=normalize(mix(n,vec3(0,1,0),.6));
  } else if(k==11){ // татами
    float sx=u.x; c*=.95+.07*vn(vec2(sx*2.,u.y*60.)); ink=ln(u.y*9.,.1,dU.y*9.)*.1; 
  } else if(k==12){ // кая
    float r=u.x+.05*vn(vec2(u.x*2.,u.y*.35))+.02*sin(u.y*.8); c*=.95+.07*vn(vec2(r*26.,u.y*.5)); c*=1.-.085*pow(vn(vec2(r*64.,u.y*.22)),2.); 
  } else if(k==13||k==14){ // камни
    id=.13+.6*h2(floor(vM*37.)+3.); vec3 H=normalize(uL+vec3(0.,.62,.5)); spec=smoothstep(.965,.99,dot(n,H)); wrap=smoothstep(-.3,.75,nd);
    if(k==14){ c*=.985+.03*sin((vL.x*.9+vL.z*.35)*46.+h2(vM)*9.); c*=mix(.8,1.03,smoothstep(.0,.9,n.y)); } else { c*=mix(.7,1.25,smoothstep(.2,1.,n.y)); c+=.05*vn(vL.xz*30.)*vec3(.8,.9,1.); }
  } else if(k==15){ // рисовое поле
    vec2 q=u*vec2(2.2,2.6); float r=smoothstep(.34,.12,length((fract(q)-.5)*vec2(1.,.8)))*step(.12,h2(floor(q))); c=mix(vec3(.62,.74,.72),vec3(.75,.83,.76),vn(vW.xz*.6+uT*.05)); c=mix(c,vC,r*.85); flatN=1.;
  } else if(k==17){ // ткань
    c*=.93+.1*vn(u*vec2(40.,3.)); 
  } else if(k==18){ // снаружи светится
    glow=.25+night*.75; ink=ln(u.y/.13,.1,dU.y/.13)*.35;
  } else if(k==19){ // снег на крыше и на земле
    c*=.96+.05*vn(vW.xz*2.);
  } else if(k==21){ // золото
    gold=1.; c*=.9+.2*vn(vL.xy*6.); 
  }
  float dap=1.; if(uDap>0.){ vec2 q=vW.xz*.42+vec2(.25*sin(uT*.31),.2*cos(uT*.27)); float l=fb(q*1.3+vec2(uT*.02,0.))*.7+vn(q*4.+uT*.08)*.3; dap=mix(1.,smoothstep(.36,.58,l),uDap*step(.5,n.y)); }
  if(uLac>0.&&(k==11)){ vec3 b=vec3(.075,.062,.06); vec2 q=vW.xz; float w=0.; for(int i=0;i<3;i++){float f=float(i);w=max(w,ln((q.y+.55*sin(q.x*.55+f*2.+uT*.12)+f*.31)*.62,.02+.012*f,dX*.8));} float du=step(.985,h2(floor(q*26.)))*vn(q*.8+uT*.1); vec3 lac=b+vec3(.82,.6,.26)*(w*.55*smoothstep(.2,.8,vn(q*.35+2.))+du*.9); c=mix(c,lac,uLac); ink*=1.-uLac; }
  float li=min(wrap,sh)*mix(1.,.45+.55*dap,1.); vec3 lit=SE(uLit),shd=SE(uShd);
  float gr=vn(vW.xz*31.+vW.y*23.)-.5, lo=fb(vW.xz*.8+vW.y*.6)-.5; if(k!=13&&k!=14)c*=1.+gr*.075+lo*.1;
  vec3 col=c*mix(shd,lit,li); col=mix(col,col*vec3(.33,.25,.2),ink*.8); col+=spec*(k==13?.5:.35)*max(li,.3);
  col=mix(col,vec3(1.,.8,.46)*(.9+.15*c),glow*.85);
  if(vK.w>0.)col=mix(col,vC*1.12,vK.w*(.25+.75*night));
  float sk=uPx>=0.?0.:uCal.z*smoothstep(uCal.x-1.2,uCal.x+1.2,(vW.x-uK*vW.z)+vn(vW.xz*.7)*2.-1.)*(1.-smoothstep(uCal.y-1.2,uCal.y+1.2,(vW.x-uK*vW.z)+vn(vW.xz*.7)*2.-1.));if(sk>0.){float lm=dot(col,vec3(.3,.55,.15));col=mix(col,vec3(.93,.875,.74)*(.8+.24*smoothstep(.15,.8,lm))*(1.+gr*.05),sk);}
  oC=vec4(col,gold); oN=vec4(oct(flatN>.5?vec3(0,1,0):n),id2(id)); }`;
export const pigment = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide });

const depthMat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, side: T.DoubleSide, vertexShader: `in vec4 aK; uniform float uT; void main(){vec4 w=modelMatrix*vec4(position,1.);if(aK.z>0.){float s=sin(uT*1.1+w.x*.35+w.z*.5)+.45*sin(uT*2.6+w.x*1.1);w.x+=s*aK.z;w.z+=s*aK.z*.35;}gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `precision highp float;out vec4 o;void main(){o=vec4(1);}` });

// ---- плоские фигуры, нарисованные кистью ----
export function cutout(tex, id = Math.random()) {
  return new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...U, uTex: { value: tex }, uId: { value: id }, uShow: { value: 1 }, uRect: { value: new T.Vector4(0, 0, 1, 1) } },
    vertexShader: `uniform vec4 uRect; out vec2 vU,vUu; out vec3 vW; uniform mat4 uShM; void main(){vUu=uv;vU=uRect.xy+uv*uRect.zw;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; uniform sampler2D uTex; uniform vec3 uCal; uniform float uId,uShow,uPx,uK; uniform vec3 uLit[6],uShd[6]; in vec2 vU,vUu; in vec3 vW; ${NOISE}
      void main(){vec4 t=texture(uTex,vU); if(t.a<.45)discard; float r=vn(vUu*vec2(5.,7.)+uId*20.)*.35+(1.-vUu.y)*.65; if(r>uShow)discard;
      float x=clamp((uPx>=0.?uPx:(vW.x-uK*vW.z)/${PW}.)-.5,0.,4.999);int a=int(floor(x));float f=smoothstep(.36,.64,fract(x));
      vec3 c=t.rgb*mix(uLit[a],uLit[a+1],f); c*=.96+.08*vn(vUu*60.); c=mix(vec3(.16,.12,.1),c,smoothstep(0.,.12,uShow-r)); float sk=uPx>=0.?0.:uCal.z*smoothstep(uCal.x-1.2,uCal.x+1.2,(vW.x-uK*vW.z)+vn(vW.xz*.7)*2.-1.)*(1.-smoothstep(uCal.y-1.2,uCal.y+1.2,(vW.x-uK*vW.z)+vn(vW.xz*.7)*2.-1.));c=mix(c,vec3(.93,.875,.74)*(.72+.32*dot(c,vec3(.3,.55,.15))),sk); float v=floor(uId*65535.);
      oC=vec4(c,0.); oN=vec4(.5,.5,floor(v/256.)/255.,mod(v,256.)/255.);}` });
}

// ---- золотые облака ----
const CV = `out vec2 vP; out vec3 vW; void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=vec2(w.x-${K}*w.z,-w.z*${SE.toFixed(5)});gl_Position=projectionMatrix*viewMatrix*w;}`;
const CF = `uniform vec4 uB[10]; uniform float uT,uLayer,uSeed; in vec2 vP; in vec3 vW; ${NOISE}
float lb(float d,vec2 p,vec4 b){vec2 q=p-b.xy;q.x=max(abs(q.x)-b.z,0.);float e=length(q)-b.w+step(b.w,.02)*99.;float h=clamp(.5+.5*(d-e)/.28,0.,1.);return mix(d,e,h)-.28*h*(1.-h);}
float sdf(vec2 p){float d=99.;d=lb(d,p,uB[0]);d=lb(d,p,uB[1]);d=lb(d,p,uB[2]);d=lb(d,p,uB[3]);d=lb(d,p,uB[4]);d=lb(d,p,uB[5]);d=lb(d,p,uB[6]);d=lb(d,p,uB[7]);d=lb(d,p,uB[8]);d=lb(d,p,uB[9]);return d;}`;
const cloudU = o => ({ ...U, uB: { value: o.lobes }, uSeed: { value: Math.random() * 99 } });
export class Cloud { // lobes: [{x,y,hw,r}] в координатах картины
  constructor(lobes, h = 3.4) {
    h += (Cloud.n = ((Cloud.n || 0) + 3) % 8) * .55; this.slide = 5; this.rate = 1.9;
    this.src = lobes.map(l => ({ ...l, s: 1, t: 1, ph: Math.random() * 6 })); this.lobes = lobes.map(l => new T.Vector4(l.x, l.y, l.hw, l.r)); this.h = h; this.group = new T.Group();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const l of lobes) { x0 = Math.min(x0, l.x - l.hw - l.r - 1); x1 = Math.max(x1, l.x + l.hw + l.r + 1); y0 = Math.min(y0, l.y - l.r - 1); y1 = Math.max(y1, l.y + l.r + 1); }
    const g = new T.BufferGeometry(), c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => { const [x, z] = G(a, b); return [x, 0, z]; });
    g.setAttribute('position', new T.Float32BufferAttribute([...c[0], ...c[1], ...c[2], ...c[0], ...c[2], ...c[3]], 3)); g.computeBoundingSphere();
    const u = cloudU({ lobes: this.lobes });
    u.uB.value = [...this.lobes, ...Array.from({ length: 10 - this.lobes.length }, () => new T.Vector4())]; // шейдер ждёт ровно 10
    // h поднимает облако, поэтому на картине оно съезжает вверх; возвращаем его на место
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...u, uLayer: { value: i } }, vertexShader: CV, fragmentShader: `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; uniform vec2 uGl; uniform vec3 uLit[6]; uniform float uPx; ${CF}
      void main(){ float g=uLayer*.13; float d=sdf(vP)-(uLayer>0.?.05:0.); if(d>0.)discard;
        vec2 q=vP/.86+uSeed*3.; vec2 c=floor(q),f=fract(q); float r=h2(c+uSeed); vec2 tilt=vec2(h2(c+3.7),h2(c+9.1))-.5;
        vec3 col=mix(vec3(.80,.625,.27),vec3(.90,.745,.40),r); col*=.93+.14*fb(vP*vec2(1.2,2.4)); 
        float seam=smoothstep(.055,.0,min(min(f.x,1.-f.x),min(f.y,1.-f.y))+.02*(vn(vP*9.)-.5)); col=mix(col,col*1.1+.02,seam*.7); 
        col*=1.-.2*smoothstep(.72,.86,vn(vP*vec2(7.,8.)+r*20.))*vn(vP*1.3);
        vec2 to=(uGl-vP)*.075; float sp=exp(-dot(to+tilt*.9,to+tilt*.9)*2.6); col+=vec3(.42,.34,.17)*sp*(.55+.45*vn(vP*11.));
        float x=clamp((uPx>=0.?uPx:vP.x/${PW}.)-.5,0.,4.999);int a=int(floor(x)); vec3 li=mix(uLit[a],uLit[a+1],smoothstep(.36,.64,fract(x))); col*=mix(vec3(1),li,.55);
        float rim=smoothstep(.0,.05,abs(d+.2)-.018); if(uLayer<.5){col=mix(col*.72,col,rim); col+=.09*smoothstep(-.55,-.02,d);} else col*=uLayer>1.5?.52:.7;
        oC=vec4(col,1.); oN=vec4(.5,.5,.9+uLayer*.03,h1(uSeed)); }` })); m.position.y = -i * .17; m.renderOrder = 2; this.group.add(m); }
    const [dx, dz] = G(0, 0); this.group.position.set(dx, h, dz); this.group.position.z = h * CE / SE; this.group.position.x = K * this.group.position.z;
    // координаты лепестков считаются без подъёма, поэтому компенсируем сдвиг
    this.off = [0, -this.group.position.z * SE];
    this.lobes.forEach((v, i) => { v.y = lobes[i].y + this.off[1]; });
    const sm = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...u, uLayer: { value: 0 } }, vertexShader: CV, fragmentShader: `precision highp float; out vec4 o; ${CF} void main(){if(sdf(vP)>0.)discard;o=vec4(1);}` })); sm.layers.set(2); this.group.add(sm);
  }
  part(i, on = false, dir = 0) { const l = this.src[i]; l.t = on ? 1 : 0; l.dir = dir || l.dir || (i % 2 ? 1 : -1); }
  snap() { this.src.forEach(l => l.s = l.t); }
  tick(t, dt) { let vis = false; this.src.forEach((l, i) => { l.s += (l.t - l.s) * (1 - Math.exp(-dt * this.rate)); if (Math.abs(l.t - l.s) < .002) l.s = l.t; const e = l.s * l.s * (3 - 2 * l.s), v = this.lobes[i]; v.x = l.x + Math.sin(t * .13 + l.ph) * .22 + (l.dir || 1) * (1 - e) * this.slide; v.y = l.y + this.off[1] + Math.sin(t * .1 + l.ph * 2) * .04; v.w = l.r * e; v.z = l.hw * (.35 + .65 * e); if (v.w > .02) vis = true; }); this.group.visible = vis; }
}

// ---- сборка кадра ----
export class Painter {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.autoClear = false; r.outputColorSpace = T.LinearSRGBColorSpace;
    this.sh = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.uSh.value = this.sh.depthTexture;
    this.lc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 400); this.rt = {};
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tN: { value: null }, uR: { value: new T.Vector2() }, uW: { value: 1 }, uPan: { value: new T.Vector2() }, uT: U.uT, uNz: U.uNz, uBlack: { value: 0 }, uOver: { value: 0 } },
      vertexShader: `out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `precision highp float;in vec2 v;out vec4 o;uniform sampler2D tC,tN;uniform vec2 uR,uPan;uniform float uW,uBlack,uOver; ${NOISE}
        vec3 dn(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
        void main(){vec2 px=v*uR,pp=px+uPan; vec2 wb=(vec2(vn(pp*.045/uW),vn(pp*.045/uW+40.))-.5)*1.5*uW; vec2 q=(px+wb)/uR; float th=uW*(.42+.75*vn(pp*.017/uW+9.)); vec2 e=th/uR;
        vec4 a=texture(tN,q+e*vec2(-1,-1)*.7),b=texture(tN,q+e*vec2(1,1)*.7),c=texture(tN,q+e*vec2(-1,1)*.7),d=texture(tN,q+e*vec2(1,-1)*.7);
        float id=step(.0025,abs(a.z-b.z)+abs(a.w-b.w))+step(.0025,abs(c.z-d.z)+abs(c.w-d.w)); float nn=smoothstep(.1,.35,1.-dot(dn(a.xy),dn(b.xy)))+smoothstep(.1,.35,1.-dot(dn(c.xy),dn(d.xy)));
        float ink=clamp(id*.85+nn*.6,0.,1.); vec4 t=texture(tC,v); vec3 col=t.rgb; float g=max(t.a,max(texture(tC,q+e).a,texture(tC,q-e).a));
        if(uOver>.5&&g<.02)discard; vec3 k=mix(vec3(.15,.105,.08)+col*.2,col*vec3(.45,.36,.22),clamp(g,0.,1.)); col=mix(col,k,ink*.8);
        float w=(vn(pp*vec2(.9,.07)/uW)+vn(pp*vec2(.07,.9)/uW)-1.); col*=1.+w*.045; col*=1.+(vn(pp*.5/uW)-.5)*.035; o=vec4(col*(1.-uBlack),1.);}` })); this.q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.q); this.qc = new T.Camera();
  }
  target(w, h, key) { let t = this.rt[key]; if (!t || t.width !== w || t.height !== h) { t?.dispose(); t = this.rt[key] = new T.WebGLRenderTarget(w, h, { count: 2, samples: 4, type: T.UnsignedByteType }); t.textures[1].minFilter = t.textures[1].magFilter = T.NearestFilter; } return t; }
  shadows(scene, center, R) {
    const r = this.r, L = U.uL.value, c = this.lc; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); const st = R / 1024; // привязка к сетке, чтобы тени не дрожали
    const cc = new V3(Math.round(center[0] / st) * st, 0, Math.round(center[1] / st) * st); c.position.copy(cc).addScaledVector(L, 180); c.lookAt(cc); c.updateMatrixWorld(); U.uShM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    U.uShOn.value = 0; r.setRenderTarget(this.sh); r.clear(); scene.overrideMaterial = depthMat; c.layers.set(1); r.render(scene, c); scene.overrideMaterial = null; c.layers.set(2); r.render(scene, c); U.uShOn.value = 1;
  }
  paint(scene, view, w, h, { key = 'main', to = null, ink = 1, bg = 0xd8c79a, over = 0, black = 0 } = {}) {
    const r = this.r, t = this.target(w, h, key); r.setRenderTarget(t); r.setClearColor(bg, 0); r.clear(); view.update(); view.cam.layers.set(0); view.cam.layers.enable(1); r.render(scene, view.cam);
    const u = this.q.material.uniforms; u.tC.value = t.textures[0]; u.tN.value = t.textures[1]; u.uR.value.set(w, h); u.uW.value = ink; u.uOver.value = over; u.uBlack.value = black; u.uPan.value.set(Math.round(view.cx * w / (view.h * view.aspect)), Math.round(view.cy * h / view.h));
    r.setRenderTarget(to); r.render(this.qs, this.qc);
  }
}

// ---- лепка геометрии ----
const BALLS = {};
export class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.u = []; this.m = new T.Matrix4(); this.st = []; this.w = 0; this.gl = 0; }
  at(x, y, z, fn, ry = 0, s = 1, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, rz)), typeof s === 'number' ? new V3(s, s, s) : new V3(...s))); fn(this); this.m.copy(this.st.pop()); return this; }
  tri(a, b, c, nr, col, kind, uv, id) { const pts = [a, b, c].map(q => new V3(...q).applyMatrix4(this.m)); const nm = new T.Matrix3().getNormalMatrix(this.m); pts.forEach((q, i) => { this.p.push(q.x, q.y, q.z); const n = (Array.isArray(nr[0]) ? new V3(...nr[i]) : new V3(...nr)).applyMatrix3(nm).normalize(); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.u.push(...uv[i]); this.k.push(kind, id, this.w, this.gl); }); }
  quad(a, b, c, d, col, kind = 0, o = {}) { col = typeof col === 'string' ? hex(col) : col; const id = o.id ?? Math.random(); const A = new V3(...a), e1 = new V3(...b).sub(A), e2 = new V3(...d).sub(A), n = o.n || e1.clone().cross(e2).normalize().toArray(); const W = o.uv ? o.uv[0] : e1.length(), H = o.uv ? o.uv[1] : e2.length(); this.tri(a, b, c, n, col, kind, [[0, 0], [W, 0], [W, H]], id); this.tri(a, c, d, n, col, kind, [[0, 0], [W, H], [0, H]], id); return this; }
  box(x, y, z, w, h, d, col, kind = 0, o = {}) { // x,z центр, y низ
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, id = o.id ?? Math.random(), q = { id }; const top = o.top || col, tk = o.tk ?? kind;
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], col, kind, q); this.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], col, kind, q); this.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], col, kind, q); this.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], col, kind, q); this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], top, tk, q); return this;
  }
  geo(g, col, kind = 0, o = {}) {
    col = typeof col === 'string' ? hex(col) : col; const id = o.id ?? Math.random(), P = g.attributes.position.array, N = g.attributes.normal.array, Q = g.attributes.uv?.array, I = g.index?.array, n = I ? I.length : P.length / 3, us = o.uv || [1, 1], e = this.m.elements, M = new T.Matrix3().getNormalMatrix(this.m).elements;
    for (let k = 0; k < n; k++) { const i = I ? I[k] : k, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2]; this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); const nx = M[0] * a + M[3] * b + M[6] * c, ny = M[1] * a + M[4] * b + M[7] * c, nz = M[2] * a + M[5] * b + M[8] * c, l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l); this.c.push(col.r, col.g, col.b); this.u.push(Q ? Q[i * 2] * us[0] : 0, Q ? Q[i * 2 + 1] * us[1] : 0); this.k.push(kind, id, this.w, this.gl); } return this;
  }
  cyl(x, y, z, r0, r1, h, col, kind = 0, seg = 14, o) { return this.at(x, y + h / 2, z, () => this.geo(new T.CylinderGeometry(r1, r0, h, seg), col, kind, o)); }
  ball(x, y, z, rx, ry, rz, col, kind = 0, o = {}) { const key = (o.seg || 14) * 100 + (o.seg2 || 10); if (!o.bump) return this.at(x, y, z, () => this.geo(BALLS[key] ||= new T.SphereGeometry(1, o.seg || 14, o.seg2 || 10), col, kind, o), 0, [rx, ry, rz]); const g = new T.SphereGeometry(1, o.seg || 14, o.seg2 || 10); if (o.bump) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), s = 1 + o.bump * Math.sin(a * 5 + (o.s || 0)) * Math.cos(c * 6 + b * 3 + (o.s || 0)); P.setXYZ(i, a * s, b * s, c * s); } } g.computeVertexNormals(); return this.at(x, y, z, () => this.geo(g, col, kind, o), 0, [rx, ry, rz]); }
  ribbon(pts, half, col, kind, y = 0) { // лента по точкам [x,z]; u.x -1..1 поперёк, u.y длина
    const c = typeof col === 'string' ? hex(col) : col; let L = 0; const nrm = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; }); const hw = i => typeof half === 'function' ? half(i / (pts.length - 1)) : half;
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], n = nrm[i], m = nrm[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), h0 = hw(i), h1 = hw(i + 1), a = [p[0] - n[0] * h0, y, p[1] - n[1] * h0], b = [p[0] + n[0] * h0, y, p[1] + n[1] * h0], e = [q[0] + m[0] * h1, y, q[1] + m[1] * h1], d = [q[0] - m[0] * h1, y, q[1] - m[1] * h1]; this.tri(a, b, e, [0, 1, 0], c, kind, [[-1, L], [1, L], [1, L + l]], .5); this.tri(a, e, d, [0, 1, 0], c, kind, [[-1, L], [1, L + l], [-1, L + l]], .5); L += l; } return this;
  }
  mesh(cast = true) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(this.k, 4)); g.setAttribute('aUv', new T.Float32BufferAttribute(this.u, 2)); g.computeBoundingSphere(); const m = new T.Mesh(g, pigment); if (cast) m.layers.enable(1); return m; }
}
