// Складная ширма: титул и карта. Мир пишется на холст и натягивается на шесть створок.
import { T, View, PW } from './gfx.js';
const N = 6, HH = 57, W0 = PW * N;
export class Byobu {
  constructor(painter) {
    this.p = painter; this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, 1, 2000); this.fold = 1; this.view = new View(); this.view.cx = W0 / 2; this.view.cy = 0; this.view.h = HH; this.view.aspect = W0 / HH; this.pan = []; this.hover = -1; this.k = 0;
    const mat = (i, mir) => new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, transparent: false, uniforms: { t: { value: null }, r: { value: new T.Vector2(i / N, 1 / N) }, a: { value: 0 }, m: { value: mir }, h: { value: 0 }, f: { value: 1 }, T: { value: 0 } }, vertexShader: `out vec2 v; out vec3 w; void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `precision highp float; in vec2 v; in vec3 w; out vec4 o; uniform sampler2D t; uniform vec2 r; uniform float a,m,h,f,T;
      void main(){ vec2 e=vec2(v.x,v.y); float bx=.022*f, by=.0085*f; vec2 q=(e-vec2(bx,by))/(1.-2.*vec2(bx,by)); vec3 c; bool frame=q.x<0.||q.x>1.||q.y<0.||q.y>1.;
        vec2 uvw=mix(e,q,1.); c=texture(t,vec2(r.x+clamp(uvw.x,0.,1.)*r.y,clamp(uvw.y,0.,1.))).rgb;
        float edge=min(min(e.x*22.,(1.-e.x)*22.),min(e.y*57.,(1.-e.y)*57.)); if(frame){ c=edge<.2?vec3(.06,.045,.04):mix(vec3(.33,.13,.10),vec3(.62,.45,.2),step(.72,fract((e.x*22.+e.y*57.)*1.7))*step(.5,fract((e.x*22.-e.y*57.)*1.7))); }
        float fl=.97+.03*sin(T*2.1)*sin(T*3.7+1.); float li=mix(1.,(.86+a*.22)*fl,f); float vg=mix(1.,1.02-.34*pow(abs(w.x)/80.,2.)-.12*smoothstep(10.,-30.,w.y),f); float cr=mix(1.,.8+.2*smoothstep(0.,.05,a>0.?1.-v.x:v.x),f); c*=li*vg*cr; c+=h*vec3(.07,.055,.02);
        if(m>.5){ float d=(-w.y-28.5)/30.; c=mix(vec3(.055,.042,.036),c*.5,clamp(.62-d*1.15,0.,1.)); } o=vec4(c,1.); }` });
    for (let i = 0; i < N; i++) { const g = new T.PlaneGeometry(PW, HH), a = new T.Mesh(g, mat(i, 0)), b = new T.Mesh(g, mat(i, 1)); b.scale.y = -1; const o = new T.Group(); o.add(a, b); b.position.y = -HH; this.s.add(o); this.pan.push({ o, a, b }); }
    const fl = new T.Mesh(new T.PlaneGeometry(900, 500), new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: `out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy/vec2(450.,250.),.9999,1.);}`, fragmentShader: `precision highp float;in vec2 v;out vec4 o;void main(){float g=exp(-pow(distance(v,vec2(.5,.62))*1.7,2.));vec3 c=mix(vec3(.05,.038,.034),vec3(.235,.165,.115),g*smoothstep(.12,.42,v.y));o=vec4(c,1.);}` })); fl.frustumCulled = false; fl.renderOrder = -1; fl.material.depthWrite = false; this.s.add(fl);
  }
  layout(aspect) { // отступ, при котором видна вся ширма
    const w = W0 * Math.cos(.42 * this.fold) + 8, tan = Math.tan(this.cam.fov * Math.PI / 360); return Math.max(w / 2 / tan / aspect, (HH + 31) / 2 / tan) + 6;
  }
  render(scene, rw, rh, aspect, t, dt, zoom) { // zoom: {k 0..1, cx, cy, h} приближение к месту
    const f = this.fold = 1 - (zoom?.k || 0) ** .8, ang = .42 * f, c = Math.cos(ang), s = Math.sin(ang), P = this.p, big = Math.min(1, rw / 1500), tw = Math.round(2640 * big), th = Math.round(1140 * big);
    if (!this.rt || this.rt.width !== tw) { this.rt?.dispose(); this.rt = new T.WebGLRenderTarget(tw, th, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); this.rt.texture.anisotropy = 8; this.k = 0; }
    if (this.k++ % 3 === 0) { P.shadows(scene, this.view.plane(0, 0, 0), 96); P.paint(scene, this.view, tw, th, { key: 'over', to: this.rt, ink: 1.0 * big }); }
    this.pan.forEach(({ o, a, b }, i) => { const dir = i % 2 ? 1 : -1; o.position.set((i - 2.5) * PW * c, 0, 0); o.rotation.y = dir * ang; o.position.z = 0; for (const m of [a, b]) { const u = m.material.uniforms; u.t.value = this.rt.texture; u.a.value = -dir * s / .41; u.f.value = f; u.T.value = t; u.h.value += ((this.hover === i ? 1 : 0) - u.h.value) * Math.min(1, dt * 8); } b.visible = f > .02; });
    const cam = this.cam; cam.aspect = aspect; const D = this.layout(aspect), tan = Math.tan(cam.fov * Math.PI / 360), k = zoom?.k || 0, e = k * k * (3 - 2 * k), px = this.px = (this.px || 0) + ((this.mx || 0) - (this.px || 0)) * Math.min(1, dt * 3);
    const tx = zoom ? zoom.cx - W0 / 2 : 0, ty = zoom ? zoom.cy : 0, td = zoom ? zoom.h / 2 / tan : D; cam.position.set((px * 14) * (1 - e) + tx * e, (6) * (1 - e) + ty * e, Math.exp(Math.log(D) * (1 - e) + Math.log(td) * e)); cam.lookAt(tx * e, -4.5 * (1 - e) + ty * e, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    P.r.setRenderTarget(null); P.r.setClearColor(0x0d0a09, 1); P.r.clear(); P.r.render(this.s, cam);
  }
  panelAt(nx, ny) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(nx, ny), this.cam); const h = r.intersectObjects(this.pan.map(p => p.a))[0]; return h ? this.pan.findIndex(p => p.a === h.object) : -1; }
  foot(i) { const v = new T.Vector3(0, -HH / 2 - 1.6, 0).applyMatrix4(this.pan[i].o.matrixWorld).project(this.cam); return [v.x, v.y]; }
}
