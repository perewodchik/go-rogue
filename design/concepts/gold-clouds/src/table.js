// Сцена за доской: комната без крыши, гобан, чаши, соперник напротив.
// Размер гобана постоянный, меняется шаг сетки, поэтому комната одинакова для 5×5 и 19×19.
import { T, U, View, Clay, cutout, hex, PANELS, pigment } from './gfx.js';
import { sitter } from './figures.js';

const EL = 62 * Math.PI / 180, S = Math.sin(EL), C = Math.cos(EL);
const AB = 'abcdefghijklmnopqrs', SIDE = 9.2, TOP = 1.85, BOT = .62, BID = .5; // ширина дерева, верх, низ бруска, общий номер верха доски
const FIG = 7.7, HIDE = 1.15; // ширина соперника и сколько его скрыто за доской
const xyOf = p => [AB.indexOf(p[0]), AB.indexOf(p[1])], col = c => c === 'W' || c === 2 ? 'W' : 'B';
const h01 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const ease = { out: t => 1 - (1 - t) ** 3, in: t => t * t, io: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2 };
const mix = (a, b, t) => a + (b - a) * t;

// ---- плоская метка с тем же «номером», что у доски или камня под ней: контур тушью вокруг неё не рисуется ----
// Номер камня считается по его месту, как в gfx.js (kind 13/14).
const NOTE = `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; uniform sampler2D uTex; uniform vec3 uInk,uM; in vec2 vU;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
void main(){ float a=texture(uTex,vU).a; if(a<.08)discard; oC=vec4(uInk,a); float i=uM.z>.5?.13+.6*h2(floor(uM.xy*37.)+3.):${BID.toFixed(3)}, v=floor(fract(i)*65535.); oN=vec4(.5,1.,floor(v/256.)/255.,mod(v,256.)/255.); }`;
const NOTEV = `out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`;
let glyphs = {};
function glyph(s) {
  if (glyphs[s]) return glyphs[s]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  if (s === '○') { c.lineWidth = 13; c.beginPath(); c.arc(64, 64, 44, 0, 7); c.stroke(); } else if (s === '●') { c.beginPath(); c.arc(64, 64, 27, 0, 7); c.fill(); }
  else { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${s.length > 1 ? 80 : 100}px ${/\d/.test(s) ? 'Underdog' : 'Alegreya'}, Georgia, serif`; const m = c.measureText(s); c.fillText(s, 64 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 64 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  const t = new T.CanvasTexture(cv); t.anisotropy = 8; return glyphs[s] = t;
}
const note = (s, ink, on) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { uTex: { value: glyph(s) }, uInk: { value: hex(ink) }, uM: { value: on ? new T.Vector3(on.x, on.z, 1) : new T.Vector3() } }, vertexShader: NOTEV, fragmentShader: NOTE, alphaToCoverage: true });

// ---- золотые облака по углам кадра (плоские, в плоскости экрана) ----
const HAZE = `precision highp float; layout(location=0) out vec4 oC; layout(location=1) out vec4 oN; uniform vec4 uB[5]; uniform float uL0,uSd; uniform vec2 uG; uniform vec3 uTn; in vec2 vP;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){ float d=1e3; for(int i=0;i<5;i++){vec4 b=uB[i];vec2 q=vP-b.xy;q.x=max(abs(q.x)-b.z,0.);float e=length(q)-b.w,h=clamp(.5+.5*(d-e)/.16,0.,1.);d=mix(d,e,h)-.16*h*(1.-h);} if(d>0.)discard;
 vec2 q=vP/.95+uSd*3.,c=floor(q),f=fract(q); float r=h2(c+uSd); vec2 tl=vec2(h2(c+3.7),h2(c+9.1))-.5; vec3 k=mix(vec3(.80,.625,.27),vec3(.90,.745,.40),r); k*=.93+.14*vn(vP*vec2(1.6,3.));
 float s=smoothstep(.05,0.,min(min(f.x,1.-f.x),min(f.y,1.-f.y))+.02*(vn(vP*9.)-.5)); k=mix(k,k*1.1+.02,s*.7); vec2 to=(uG-vP)*.11; k*=vec3(.95,.93,.95); k+=vec3(.26,.22,.12)*exp(-dot(to+tl*1.1,to+tl*1.1)*5.)*(.55+.45*vn(vP*11.));
 if(uL0<.5){k=mix(k*.72,k,smoothstep(0.,.05,abs(d+.16)-.014));}else k*=uL0>1.5?.52:.7; oC=vec4(k*uTn,1.); oN=vec4(.5,.5,.9+uL0*.03,uSd); }`;
class Haze {
  constructor(lobes, sx) { this.g = new T.Group(); this.sx = sx; this.u = { uB: { value: lobes.map(l => new T.Vector4(...l)) }, uSd: { value: .2 + .3 * (sx > 0) }, uG: { value: new T.Vector2() }, uTn: { value: new T.Vector3(1, 1, 1) } }; this.src = lobes;
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.PlaneGeometry(26, 12), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...this.u, uL0: { value: i } }, vertexShader: `out vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, fragmentShader: HAZE })); m.position.set(0, -i * .11, -i * .2); m.frustumCulled = false; this.g.add(m); } this.g.rotation.x = -EL; }
}

// ---- вещи комнаты ----
const lathe = (pts, seg = 36) => new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), seg);
const flat = g => g.rotateX(-Math.PI / 2);
function stoneGeo(kind) { // выпуклая линза, радиус 1
  const g = new T.SphereGeometry(1, 40, 20), P = g.attributes.position, h = .43; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setY(i, Math.sign(y) * Math.pow(Math.abs(y), 1.12) * h + h * .94); } g.computeVertexNormals();
  // шов сферы: нормали по обе стороны должны совпасть
  const N = g.attributes.normal; for (let j = 0; j <= 20; j++) { const a = j * 41, b = a + 40, v = new T.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  const c = new Clay(); c.geo(g, kind === 'B' ? '#2f2c2e' : '#f4eee0', kind === 'B' ? 13 : 14); return c.mesh().geometry;
}
const LIGHT = new T.Vector3(-.62, .76, .3).normalize();
const LID = [1.18, 1.0];
function bowl(g, x, z) { g.at(x, 0, z, () => { g.geo(lathe([[0, .02], [.7, .02], [.98, .16], [1.2, .55], [1.22, .9], [1.1, 1.22], [1.02, 1.28], [.94, 1.24], [.98, .95], [.9, .78], [0, .78]]), '#7d4630', 0); }); }
function lid(g, x, z) { g.at(x, 0, z, () => { g.geo(lathe([[0, .1], [.4, .02], [.8, .06], [LID[0], .3], [LID[0] + .03, .4], [LID[0] - .08, .42], [LID[1], .3], [1, .29]]), '#8d5138', 0); g.geo(lathe([[LID[1], .29], [.7, .2], [0, .17]]), '#6a3626', 0); }); }
const bump = (g, x, y, z, r, h, c, k, s, b = .1) => g.ball(x, y, z, r, h, r * .8, c, k, { bump: b, s, seg: 14, seg2: 10 });

function garden(p) { // полоса сада за верандой: по времени года
  const g = new Clay(), Z = -12.2; g.quad([-60, -.9, Z + 1.4], [60, -.9, Z + 1.4], [60, -.9, Z - 40], [-60, -.9, Z - 40], '#fff', 6, { n: [0, 1, 0] });
  const rock = (x, z, s, i) => g.ball(x, -.7, z, s, s * .8, s * .7, p === 5 ? '#b9bfc4' : '#9d9c8f', 0, { bump: .14, s: i, seg: 10, seg2: 7 });
  rock(-9.4, -13.2, 1.3, 1); rock(-7.6, -12.6, .7, 2); rock(8.4, -13.4, 1.1, 3); rock(14, -12.8, 1.5, 4); rock(-19, -13, 1.4, 5);
  const leaf = [['#8bab62', '#a7bd74'], ['#5b8a5a', '#86ab63'], ['#4f7f62', '#6f9a66'], ['#7d8f58', '#9aa268'], ['#c4522d', '#d98a35'], ['#f1f0ea', '#dfe4e8']][p];
  g.w = .03; for (const [x, z, r] of [[-12, -13.6, 1.5], [-5.4, -14.4, 1.2], [5.6, -14.2, 1.3], [11, -14, 1.4], [17.6, -13.4, 1.6], [-16, -14.6, 1.7], [22, -14, 1.5], [-23, -13.6, 1.6]]) for (let i = 0; i < 3; i++) bump(g, x + (i - 1) * r * .8, -.4 + (i % 2) * .35, z - (i % 2) * .5, r * .72, r * .5, leaf[i % 2], 9, x + i); g.w = 0;
  if (p === 0) { g.at(8.6, -.9, -14.6, () => g.geo(new T.CylinderGeometry(.16, .3, 3.4, 8), '#4d3a30', 2), 0, 1, .3); g.w = .02; for (let i = 0; i < 34; i++) { const a = h01(i, 1) * 6.3, r = Math.sqrt(h01(i, 2)) * 2.6; g.ball(8.2 + Math.cos(a) * r, 2 + Math.sin(a) * .8, -14.8 + Math.sin(a) * r * .5, .24, .2, .24, h01(i, 3) < .3 ? '#d98e86' : '#f3e2d8', 0, { seg: 8, seg2: 6 }); } g.w = 0; }
  if (p === 1 || p === 2) for (let i = 0; i < 9; i++) { const x = (i < 5 ? 7 : -13) + i * .9 % 4.4 + h01(i, 4), z = -13.6 - h01(i, 5) * 2; g.w = .04; g.cyl(x, -.9, z, .1, .08, 8, '#7fa05a', 0, 7); g.w = 0; }
  if (p === 3) g.quad([-60, -.86, -13.6], [60, -.86, -13.6], [60, -.86, -40], [-60, -.86, -40], '#fff', 8, { uv: [4, 60], n: [0, 1, 0] });
  // ступень и каменная чаша с водой
  g.box(-5.2, -.9, -12.3, 3, .5, 1.1, '#a7a596', 7); g.at(5, -.9, -12.9, () => { g.geo(lathe([[0, 0], [.8, 0], [1.05, .5], [1, .95], [.8, .95], [.74, .7], [0, .7]], 24), '#a7a596', 0); g.at(0, .8, 0, () => g.geo(flat(new T.CircleGeometry(.76, 24)), '#4f7f96', 0)); });
  return g.mesh();
}

// Ветка висит за кадром, в картину попадает только её тень. Она ложится на татами и обходит доску.
const LEAF = [[[0, 0], [.12, .26], [.34, .46], [.6, .4], [.84, .18], [1, 0], [.84, -.18], [.6, -.4], [.34, -.46], [.12, -.26]], [[.3, 0], [.02, .3], [.3, .28], [.26, .75], [.52, .36], [.78, .52], [.72, .2], [1.1, 0], [.72, -.2], [.78, -.52], [.52, -.36], [.26, -.75], [.3, -.28], [.02, -.3], [.3, 0]]];
function branch(p) {
  const v = [], a = [], long = p === 1 || p === 2, add = (x, y, z, L, w, rot, ph) => { const c = Math.cos(rot), s = Math.sin(rot), q = LEAF[p === 4 ? 1 : 0].map(([i, j]) => [x + (i * L) * c - j * w * s, y, z + (i * L) * s + j * w * c]); for (let k = 1; k < q.length - 1; k++) for (const u of [0, k, k + 1]) { v.push(...q[u]); a.push(ph); } };
  const twig = (x, z, dir, len, n, seed) => { let px = x, pz = z, d = dir; for (let i = 0; i < n; i++) { const l = len / n, nx = px + Math.cos(d) * l, nz = pz + Math.sin(d) * l; add(px, 9, pz, l * 1.05, .1 * (1 - i / n) + .03, d, seed); for (const s of [-1, 1]) for (let k = 0; k < (long ? 3 : 2); k++) { const r = h01(seed + i * 3.1 + k, s + 5); add(nx + (r - .5) * .4, 9 + r, nz + (h01(i + k, seed) - .5) * .4, long ? 1.5 + r * .8 : .7 + r * .45, long ? .26 : .5 + r * .16, d + s * (.5 + r * .9), seed + i + k * 2); } px = nx; pz = nz; d += (h01(seed, i) - .5) * .5; } };
  // точка на полу -> точка на высоте 9
  const F = (x, z) => [x - 9 * .62 / .76, z + 9 * .3 / .76]; for (const [x, z, d, l, n, s] of [[-15, 3.6, .1, 8, 8, 1], [-15, 6, -.1, 9, 9, 2], [-14, 8.8, .05, 11, 11, 3], [-14, .6, .3, 4.4, 5, 4], [16, -7.4, 2.7, 6, 6, 5], [15, -4.6, 3, 5.4, 6, 6], [16, 8, 3.4, 5, 6, 7]]) twig(...F(x, z), d, l, n, s);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('aPh', new T.Float32BufferAttribute(a, 1));
  const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { uT: U.uT }, vertexShader: 'in float aPh; uniform float uT; void main(){vec3 p=position;float s=sin(uT*.7+p.x*.2)*.22+sin(uT*1.7+aPh*1.3)*.07;gl_Position=projectionMatrix*viewMatrix*vec4(p+vec3(s,0.,s*.5),1.);}', fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1);}' })); m.frustumCulled = false; m.layers.set(2); return m;
}

export class Table {
  constructor(painter) {
    this.P = painter; this.s = new T.Scene(); this.v = new View(EL, 0); this.panel = 0; this.lac = 0; this.dap = 0; this.me = 'B'; this.t = 0; this.jobs = []; this.st = new Map(); this.lids = { B: [], W: [] }; this.gardens = []; this.want = null; this.W = innerWidth; this.H = innerHeight; this.rect = null;
    this.geo = { B: stoneGeo('B'), W: stoneGeo('W') }; this.gBoard = new T.Group(); this.gMarks = new T.Group(); this.gGhost = new T.Group(); this.gLeaf = new T.Group(); this.gRoom = new T.Group(); this.gLac = new T.Group(); this.gBowls = new T.Group(); this.s.add(this.gBoard, this.gMarks, this.gGhost, this.gLeaf, this.gRoom, this.gLac, this.gBowls);
    // комната: маты с тёмной каймой, веранда, столбы
    { const g = new Clay(), mat = (x0, x1, z0, z1, along) => { const w = x1 - x0, d = z1 - z0; g.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], along ? '#cdbf86' : '#c6b67a', 11, { id: .21, n: [0, 1, 0], uv: along ? [d, w] : [w, d] }); }, hem = (x, z, w, d) => g.quad([x - w / 2, .012, z + d / 2], [x + w / 2, .012, z + d / 2], [x + w / 2, .012, z - d / 2], [x - w / 2, .012, z - d / 2], '#3a4a45', 17, { n: [0, 1, 0], id: .27 });
      mat(-9.8, 13.6, -8.4, 11.4); mat(-40, -9.8, -8.4, 3); mat(-40, -9.8, 3, 30, 1); mat(13.6, 40, -8.4, 5, 1); mat(13.6, 40, 5, 30); mat(-9.8, 13.6, 11.4, 30);
      hem(1.9, -8.05, 23.4, .7); hem(1.9, 11.05, 23.4, .7); hem(-9.8, 10, .02, 40); hem(-24.9, 3, 30.2, .7); hem(26.8, 5, 26.4, .7); hem(13.6, 10, .02, 40);
      g.quad([-60, -.1, -8.4], [-60, -.1, -11.4], [60, -.1, -11.4], [60, -.1, -8.4], '#b08560', 2, { uv: [1.5, 60], n: [0, 1, 0], id: .31 }); g.box(0, -.9, -11.4, 120, .8, .16, '#7a5640', 2); g.box(0, -.3, -8.5, 120, .36, .26, '#6f4c36');
      for (const x of [-14.6, 15.4]) { g.box(x, -.1, -8.5, .62, 14, .62, '#7a5640', 2); g.box(x, -.1, -11.1, .5, 14, .5, '#7a5640', 2); }
      this.gRoom.add(g.mesh()); }
    { const g = new Clay(); g.quad([-60, 0, 40], [60, 0, 40], [60, 0, -60], [-60, 0, -60], '#1a1513', 11, { n: [0, 1, 0], id: .21 }); this.gLac.add(g.mesh()); }
    this.hz = [new Haze([[-3.4, .1, 3.6, 1.05], [-1.2, -.75, 2.3, .62], [-4.2, -1.2, 3, .7], [1.6, .35, 1.4, .6], [-6, .8, 3, 1.1]], -1), new Haze([[3.2, .2, 3.4, 1], [.9, -.45, 1.9, .55], [4.4, -.95, 2.4, .66], [-1.3, .5, 1.1, .5], [6, .8, 3, 1.1]], 1)]; this.hz.forEach(h => this.s.add(h.g));
    document.fonts && Promise.all(['700 98px Alegreya', '98px Underdog'].map(f => document.fonts.load(f, 'aд1'))).then(() => { glyphs = {}; }, () => { }); // метки до загрузки шрифта рисуются запасным
    this.bowls(); this.setBoard({ n: 9, x0: 0, y0: 0, x1: 8, y1: 8 }); this.scenery(0, 0);
  }

  // ---- доска ----
  setBoard({ n = 9, x0 = 0, y0 = 0, x1 = n - 1, y1 = n - 1 }) {
    Object.assign(this, { n, x0, y0, x1, y1 }); const nx = x1 - x0, ny = y1 - y0, L = n && x0 === 0, R = n && x1 === n - 1, A = n && y0 === 0, B = n && y1 === n - 1, m = e => e ? .82 : .95;
    const wu = nx + m(L) + m(R), hu = ny + m(A) + m(B), c = this.cell = SIDE / Math.max(wu, hu, 5), w = this.bw = wu * c, h = this.bh = hu * c; this.ox = -w / 2 + m(L) * c; this.oz = -h / 2 + m(A) * c;
    this.clearJobs(); this.gBoard.traverse(o => o.geometry?.dispose()); this.gBoard.clear(); this.st.clear(); this.marks([]); this.ghost(null); this.territory(null);
    const g = new Clay(), y = TOP, wood = '#dfb775', line = '#3a2a1e';
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.at(a * (w / 2 - 1.05), 0, b * (h / 2 - .62), () => g.geo(lathe([[0, 0], [.26, 0], [.5, .16], [.62, .38], [.52, .6], [.4, .72]], 16), '#b98a52', 0));
    g.box(0, BOT, 0, w, TOP - BOT, h, '#bf8d50', 12, { id: BID, top: wood });
    const q = (a, b, e, f) => g.quad([a, y + .006, f], [b, y + .006, f], [b, y + .006, e], [a, y + .006, e], line, 0, { id: BID, n: [0, 1, 0] }), X = i => this.ox + (i - x0) * c, Z = j => this.oz + (j - y0) * c, lw = Math.max(.026, .03 * Math.sqrt(c)), xa = L ? X(x0) : -w / 2, xb = R ? X(x1) : w / 2, za = A ? Z(y0) : -h / 2, zb = B ? Z(y1) : h / 2;
    for (let i = x0; i <= x1; i++) { const t = (n && (i === 0 || i === n - 1) ? 1.9 : 1) * lw / 2; q(X(i) - t, X(i) + t, za - (A ? lw * .95 : 0), zb + (B ? lw * .95 : 0)); }
    for (let j = y0; j <= y1; j++) { const t = (n && (j === 0 || j === n - 1) ? 1.9 : 1) * lw / 2; q(xa - (L ? lw * .95 : 0), xb + (R ? lw * .95 : 0), Z(j) - t, Z(j) + t); }
    const H = { 19: [3, 9, 15], 13: [3, 9], 9: [2, 6] }[n] || [], pts = H.flatMap(a => H.map(b => [a, b])); if (n === 13) pts.push([6, 6]); if (n === 9) pts.push([4, 4]);
    for (const [i, j] of pts) if (i >= x0 && i <= x1 && j >= y0 && j <= y1) g.at(X(i), y + .008, Z(j), () => g.geo(flat(new T.CircleGeometry(Math.max(.075, c * .085), 20)), line, 0, { id: BID }));
    this.gBoard.add(g.mesh()); this.seat(); this.relayout();
  }
  pos(p) { const [i, j] = xyOf(p); return [this.ox + (i - this.x0) * this.cell, this.oz + (j - this.y0) * this.cell]; }
  stone(c, x, y, z, s = this.cell * .485) { const m = new T.Mesh(this.geo[c], pigment); m.layers.enable(1); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = h01(x, z) * 6; m.userData.c = c; return m; }
  put(p, c) { const [x, z] = this.pos(p), j = this.cell * .018, k = h01(x + 3, z), m = this.stone(c, x + (k - .5) * j * 2, TOP, z + (h01(z, x) - .5) * j * 2); this.st.set(p, m); this.gBoard.add(m); return m; }
  setStones(b = [], w = []) { this.clearJobs(); for (const m of this.st.values()) this.gBoard.remove(m); this.st.clear(); b.forEach(p => this.put(p, 'B')); w.forEach(p => this.put(p, 'W')); }

  // ---- движение ----
  run(ms, step, end, wait = 0) { return new Promise(res => this.jobs.push({ ms, step, end: () => { end?.(); res(); }, t: -wait })); }
  clearJobs() { const l = this.jobs; this.jobs = []; l.forEach(j => { j.step(1); j.end(); }); }
  async place(p, color, { quick } = {}) {
    if (this.st.has(p)) this.gBoard.remove(this.st.get(p)); this.ghost(null); const m = this.put(p, col(color)), { x, y, z } = m.position, H = quick ? 1.5 : 2.6, r = m.rotation.y;
    m.position.y = y + H; await this.run(quick ? 95 : 170, t => { m.position.set(x, y + H * (1 - ease.in(t)), z + .5 * H * (1 - ease.io(t)) * .4); m.rotation.x = .5 * (1 - t); });
    m.position.set(x, y, z); m.rotation.set(0, r, 0); this.onClack?.(p, col(color));
    this.run(260, t => { const a = Math.sin(t * 19) * (1 - t) ** 2 * .07; m.rotation.set(a, r, a * .7); m.position.y = y + Math.abs(a) * this.cell * .35; }, () => { m.rotation.set(0, r, 0); m.position.y = y; }); await this.run(quick ? 40 : 110, () => { });
  }
  async lift(p) {
    const m = this.st.get(p); if (!m) return; this.st.delete(p); const { x, y, z } = m.position, s = m.scale.x, [tx, tz] = this.at[m.userData.c]; await this.run(210, t => { m.position.x = x + Math.sin(t * 22) * .07 * (1 - t); });
    await this.run(420, t => { const e = ease.io(t); m.position.set(mix(x, tx, e), mix(y, 1.1, e) + Math.sin(e * Math.PI) * 2.1, mix(z, tz, e)); m.scale.setScalar(mix(s, this.lidS, e)); }, () => this.gBoard.remove(m));
  }
  slot(side, i) { const [x, z] = this.lidAt[side], per = 9, k = i % per, L = i / per | 0, a = k * 2.4 + L * .7, r = k ? .3 + .38 * Math.sqrt(k / per) : 0; return [x + Math.cos(a) * r, .2 + Math.min(L, 6) * .17 + (k % 3) * .02, z + Math.sin(a) * r]; }
  async capture(list, byColor) {
    const by = col(byColor), L = this.lids[by], all = []; list.forEach((p, i) => {
      const m = this.st.get(p); if (!m) return; this.st.delete(p); this.gBoard.remove(m); this.gBowls.add(m); const from = m.position.clone(), s = m.scale.x, to = this.slot(by, L.length), rz = (h01(i, L.length) - .5) * .5; L.push(m);
      all.push(this.run(430, t => { const e = ease.io(t); m.position.set(mix(from.x, to[0], e), mix(from.y, to[1], e) + Math.sin(e * Math.PI) * 2.6, mix(from.z, to[2], e)); m.scale.setScalar(mix(s, this.lidS, e)); m.rotation.z = rz * e; }, null, Math.min(55, 700 / list.length) * i));
    }); await Promise.all(all);
  }
  resetLids(b = 0, w = 0) { for (const [s, n] of [['B', b], ['W', w]]) { this.lids[s].forEach(m => this.gBowls.remove(m)); this.lids[s] = []; for (let i = 0; i < n; i++) { const m = this.stone(s === 'B' ? 'W' : 'B', ...this.slot(s, i), this.lidS); m.rotation.z = (h01(i, 7) - .5) * .4; this.lids[s].push(m); this.gBowls.add(m); } } }
  side(c) { if (col(c) === this.me) return; this.me = col(c); const n = [this.lids.B.length, this.lids.W.length]; this.bowls(); this.resetLids(...n); } // чьи камни лежат у игрока

  bowls() { // своя чаша справа внизу, чужая слева вверху, у каждой перевёрнутая крышка для пленных
    this.gBowls.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); this.gBowls.clear(); this.lids = { B: [], W: [] }; const o = this.me === 'B' ? 'W' : 'B', X = SIDE / 2 + 1.75; this.at = { [this.me]: [X, 1.0], [o]: [-X, -1.9] }; this.lidAt = { [this.me]: [X + .1, 3.55], [o]: [-X - .1, -4.45] }; this.lidS = .4;
    const g = new Clay(); for (const c of 'BW') { bowl(g, ...this.at[c]); lid(g, ...this.lidAt[c]); } const m = g.mesh(); m.userData.own = 1; this.gBowls.add(m);
    for (const c of 'BW') for (let i = 0; i < 17; i++) { const [x, z] = this.at[c], a = i * 2.4, r = i ? .2 + .56 * Math.sqrt(i / 17) : 0; this.gBowls.add(this.stone(c, x + Math.cos(a) * r, .8 + (i % 4) * .06, z + Math.sin(a) * r, .36)); }
  }

  // ---- метки, камень-призрак, территория ----
  marks(list = []) {
    this.gMarks.traverse(o => o.geometry?.dispose()); this.gMarks.clear(); this.pulse = []; const c = this.cell;
    for (const { p, kind, text } of list) {
      const m = this.st.get(p), k = m?.userData.c, [x, z] = m ? [m.position.x, m.position.z + c * .485 * .4 * C / S] : this.pos(p), y = m ? TOP + c * .485 * .86 : TOP + .012, ink = k === 'B' ? '#f3ecdd' : '#2b211c', g = new Clay(), id = m ? Math.random() : BID, at = { id };
      const ring = (r0, r1, cl, kd = 0, o = at) => g.geo(flat(new T.RingGeometry(r0 * c, r1 * c, 40)), cl, kd, o), disk = (r, cl, kd = 0, o = at) => g.geo(flat(new T.CircleGeometry(r * c, 28)), cl, kd, o);
      const put = (s, cl, z0) => { const t = new T.Mesh(flat(new T.PlaneGeometry(z0 * c, z0 * c / (m ? 1 : S))), note(s, cl, m?.position)); t.position.set(x, y + .02, z); this.gMarks.add(t); };
      if (kind === 'ring') put('○', ink, .62); if (kind === 'dot') put('●', ink, .58); if (kind === 'last') put('●', '#d2492c', .56);
      if (kind === 'gold') { g.geo(new T.TorusGeometry(.33 * c, .055 * c, 8, 40).rotateX(Math.PI / 2), '#e2b64a', 21, { id: Math.random() }); g.geo(flat(new T.CircleGeometry(.12 * c, 20)), '#e2b64a', 21, { id: Math.random() }); }
      if (kind === 'x') for (const a of [1, -1]) g.at(0, a > 0 ? .004 : 0, 0, () => g.box(0, 0, 0, .56 * c, .03, .1 * c, '#c1402a', 0, { id: .73 }), a * Math.PI / 4);
      if (kind === 'text') { if (!m) { const i0 = g.u.length; disk(.34, '#dfb775', 12); for (let i = i0, q = 0; i < g.u.length; i += 2, q += 3) { g.u[i] = g.p[q] + x + this.bw / 2; g.u[i + 1] = this.bh / 2 - z - g.p[q + 2]; } } put(String(text), ink, .66); }
      if (g.p.length) { const q = g.mesh(false); q.position.set(x, y, z); this.gMarks.add(q); if (kind === 'gold') this.pulse.push(q); }
    }
  }
  ghost(p, color = 'B') { const key = p ? p + col(color) : ''; if (key === this.gk) return; this.gk = key; this.gGhost.clear(); if (!p || this.st.has(p)) return; const [x, z] = this.pos(p), m = this.stone(col(color), x, TOP, z, this.cell * .3); m.layers.disable(1); this.gGhost.add(m); }
  territory(d) {
    this.leafRun = (this.leafRun || 0) + 1; this.gLeaf.traverse(o => o.geometry?.dispose()); this.gLeaf.clear(); if (!d) return Promise.resolve(); const run = this.leafRun, l = [...(d.mine || []).map(p => [p, 1]), ...(d.theirs || []).map(p => [p, 0])]; const step = Math.min(42, 1900 / Math.max(1, l.length)); let i = 0;
    return Promise.all(l.map(([p, own]) => {
      const m0 = this.st.get(p), [x, z] = this.pos(p), c = this.cell, r = h01(x, z + 2), g = new Clay(), s = (m0 ? .17 : .4) * c, k = () => 1 + (h01(r, i + x) - .5) * .12; g.quad([-s * k(), 0, s * k()], [s * k(), 0, s], [s, 0, -s * k()], [-s, 0, -s], own ? (r < .5 ? '#dcae48' : '#e8c263') : (r < .5 ? '#bfc6ca' : '#d2d7d8'), own ? 21 : 17, { n: [0, 1, 0] });
      const m = g.mesh(false), y = m0 ? TOP + c * .43 : TOP + .02, a = (r - .5) * .22; m.position.set(x, y, z); m.visible = false; this.gLeaf.add(m);
      return this.run(300, t => { if (run !== this.leafRun) return; m.visible = true; const e = ease.out(t); m.position.set(x + (1 - e) * .5 * Math.sin(r * 9), y + (1 - e) * 1.9, z); m.rotation.set((1 - e) * 1.4, a + (1 - e) * 2, (1 - e) * (r - .5) * 3); }, () => { m.rotation.set(0, a, 0); if (own && run === this.leafRun) this.onLeaf?.(i); }, step * i++);
    }));
  }

  // ---- соперник и место ----
  opponent(name, mood = 'calm') {
    const was = !!this.opp; if (!name) { if (this.opp) { this.s.remove(this.opp.g); this.opp = null; this.relayout(); } return; }
    this.tex ||= {}; const tx = this.tex[name + mood] ||= sitter(name, mood); if (this.opp?.name === name) { this.opp.mat.uniforms.uTex.value = tx; return; } if (this.opp) this.s.remove(this.opp.g);
    const g = new T.Group(), mat = cutout(tx, .83), h = FIG * 760 / 900, f = new T.Mesh(new T.PlaneGeometry(FIG, h).translate(0, h / 2, 0), mat); f.rotation.x = -EL; mat.uniforms.uShow.value = 9; g.add(f);
    const c = new Clay(); c.box(0, 0, -1.9, 7, .34, 4.4, { mika: '#4f7a5f', goro: '#2f4f78', toma: '#8a5a3a', fumi: '#35586b', nao: '#7b4a3e' }[name] || '#2f4f78', 17); for (const a of [-1, 1]) for (const b of [-1, 1]) c.ball(a * 3.42, .22, -1.9 + b * 2.12, .16, .2, .16, '#d9b45a', 0, { seg: 8, seg2: 6 }); g.add(c.mesh());
    const sh = new T.Mesh(new T.SphereGeometry(1, 20, 14), this.shade ||= new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;out vec4 o;void main(){o=vec4(1);}' })); sh.scale.set(2.5, 3, 1.5); sh.position.set(0, .8, -2.4); sh.layers.set(2); g.add(sh); // только тень
    this.opp = { name, g, f, mat }; this.s.add(g); this.seat(); if (!was) this.relayout();
  }
  seat() { if (this.opp) this.opp.g.position.z = -this.bh / 2 - .35 + HIDE - TOP * C / S; } // тело начинается под дальним краем доски
  scenery(panel = 0, lacquer = 0) { this.panel = panel; this.lac = lacquer; const dark = lacquer > .5; this.gRoom.visible = !dark; this.gLac.visible = dark; if (this.gd) this.s.remove(this.gd); this.gd = dark ? null : this.gardens[panel] ||= garden(panel); if (this.gd) this.s.add(this.gd); if (this.br) this.s.remove(this.br); this.br = dark || panel === 5 ? null : (this.brs ||= [])[panel] ||= branch(panel); if (this.br) this.s.add(this.br); }

  // ---- кадр ----
  layout(rect, W, H) { this.rect = rect; this.W = W; this.H = H; this.relayout(); }
  relayout() {
    const r = this.rect || { x: 0, y: 0, w: this.W, h: this.H }, game = !!this.opp, wide = this.bw + (r.w > r.h * .92 || game ? 5.9 : .5), low = -this.bh / 2 * S - .15, far = this.bh / 2 * S + TOP * C, up = game ? this.figTop() + .15 : far + .25;
    let k = Math.min(r.w / wide, r.h / (up - low)); k = Math.min(k, 96 / this.cell); if (!game) k = Math.max(k, Math.min(r.w / (this.bw + .4), r.h / (up - low), 96 / this.cell)); this.ppu = k;
    this.v.h = this.H / k; this.v.cx = -(r.x + r.w / 2 - this.W / 2) / k; this.v.cy = (up + low) / 2 + (r.y + r.h / 2 - this.H / 2) / k; this.v.aspect = this.W / this.H;
  }
  figTop() { const k = { mika: .8, goro: 1.02, toma: .98, fumi: .96, nao: .92 }[this.opp.name] || 1, top = { fumi: 786, mika: 726 }[this.opp.name] || 724; return -this.opp.g.position.z * S + Math.min(760, top * k + 4) * FIG / 900; }
  pick(cx, cy) { this.v.aspect = this.W / this.H; const [x, z] = this.v.plane(cx / this.W * 2 - 1, 1 - cy / this.H * 2, TOP), i = Math.round((x - this.ox) / this.cell), j = Math.round((z - this.oz) / this.cell); if (i < 0 || j < 0 || i > this.x1 - this.x0 || j > this.y1 - this.y0) return null; return AB[i + this.x0] + AB[j + this.y0]; }
  screenOf(p) { const [x, z] = this.pos(p), [a, b] = this.v.ndcOf(x, TOP, z); return [(a + 1) * this.W / 2, (1 - b) * this.H / 2]; } // где пункт на экране, для подписей
  light() { // в комнате свет ровнее, чем на улице: ночью горит лампа
    const q = this.panel, k = this.lac > .5 ? .8 : .55, out = PANELS.map(() => new T.Vector3()), sh = PANELS.map(() => new T.Vector3()); PANELS.forEach((p, i) => { out[i].copy(p.lit).lerp(new T.Vector3(1.03, .97, .87), i === q ? k : k); sh[i].copy(p.shd).lerp(new T.Vector3(.66, .58, .54), k); }); return [out, sh];
  }
  render(t, dt, w, h, dpr, to = null) {
    this.t = t; const ms = Math.min(dt, .1) * 1000, end = []; for (const j of this.jobs) { j.t += ms; if (j.t < 0) continue; const e = Math.min(1, j.t / j.ms); j.step(e); if (e >= 1) end.push(j); } if (end.length) { this.jobs = this.jobs.filter(j => !end.includes(j)); end.forEach(j => j.end()); }
    if (this.opp) { const b = Math.sin(t * 1.25); this.opp.f.scale.set(1 - b * .0025, 1 + b * .0075, 1); this.opp.f.rotation.z = Math.sin(t * .43) * .006; } for (const m of this.pulse || []) m.scale.setScalar(1 + .07 * Math.sin(t * 3.4));
    const v = this.v; v.aspect = w / h; v.update(); const X = v.h * v.aspect / 2, Y = v.h / 2, keep = [U.uPx.value, U.uDap.value, U.uLac.value, U.uLit.value, U.uShd.value, U.uL.value], [lit, shd] = this.light(); U.uLit.value = lit; U.uShd.value = shd; U.uL.value = LIGHT;
    const hs = Math.min(1.25, X / 8.5); this.hz.forEach((z, i) => { const sx = v.cx + z.sx * (X - .6 * hs), sy = v.cy + Y - .55 * hs, y = 9; z.g.scale.setScalar(hs); const low = sy - 1.95 * hs, edge = z.sx < 0 ? -this.bw / 2 - (v.cx - X) : v.cx + X - this.bw / 2, reach = (z.sx < 0 ? 4.3 : 3.6) * hs, off = this.bh / 2 * S + TOP * C > low ? Math.max(0, reach - edge + .35) : 0; z.g.position.set(sx + z.sx * off + Math.sin(t * .11 + i * 2) * .12, y, (y * C - sy) / S); z.src.forEach((l, k) => { z.u.uB.value[k].x = l[0] + Math.sin(t * .13 + k * 1.7 + i) * .1; }); z.u.uG.value.set(Math.sin(t * .17 + i) * 6, 1); z.u.uTn.value.copy(lit[this.panel]).multiplyScalar(this.lac > .5 ? .86 : 1); });
    U.uPx.value = this.panel + .5; U.uDap.value = this.lac > .5 ? 0 : this.dap; U.uLac.value = this.lac;
    const lc = this.P.lc, n0 = lc.near, f0 = lc.far; lc.near = 160; lc.far = 200; this.P.shadows(this.s, [0, -1], 15); lc.near = n0; lc.far = f0; // узкая глубина, иначе тонкие камни не дают тени
    this.P.paint(this.s, v, w, h, { key: 'table', to, ink: 1.3 * dpr, bg: this.lac > .5 ? 0x15110f : 0xd8c79a }); [U.uPx.value, U.uDap.value, U.uLac.value, U.uLit.value, U.uShd.value, U.uL.value] = keep; U.uPx.value = -1; U.uDap.value = 0; U.uLac.value = 0;
  }
}
