// Звук прототипа. Всё синтезируется на месте, файлов нет.
// Пока start() не позван из клика, любая функция просто молчит.
const R = (a, b) => a + Math.random() * (b - a);
let C = null, out = null, amb = null, timer = 0, scene = -1, L = null;
const cache = new Map();

const LOUD = 2.4, SOFT = .9; // общая громкость звуков и фона
const live = () => C && Sound.on && C.state !== 'closed';
const now = () => C.currentTime + .004;
function env(g, t, peak, a, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(peak * .001, 1e-5), t + a + d); g.gain.setValueAtTime(0, t + a + d + .01); }
function tone(f, t, peak, d, { type = 'sine', a = .001, to = out, bend = 1 } = {}) {
  const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend !== 1) o.frequency.exponentialRampToValueAtTime(f * bend, t + a + d);
  env(g, t, peak, a, d); o.connect(g).connect(to); o.start(t); o.stop(t + a + d + .03);
}
// Шум нужной окраски: 0 белый, 1 розовый, 2 бурый
function noise(sec, colour) {
  const key = 'n' + sec + colour; if (cache.has(key)) return cache.get(key);
  const n = C.sampleRate * sec | 0, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); let p0 = 0, p1 = 0, p2 = 0, br = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (colour === 1) { p0 = .99765 * p0 + w * .099046; p1 = .963 * p1 + w * .2965164; p2 = .57 * p2 + w * 1.0526913; d[i] = (p0 + p1 + p2 + w * .1848) * .16; } else if (colour === 2) { br = (br + .02 * w) / 1.02; d[i] = br * 3.2; } else d[i] = w; }
  const f = Math.min(n >> 3, C.sampleRate * .25 | 0); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * Math.sqrt(k) + d[n - f + i] * Math.sqrt(1 - k); } // шов петли не слышен
  const cut = C.createBuffer(1, n - f, C.sampleRate); cut.copyToChannel(d.subarray(0, n - f), 0); cache.set(key, cut); return cut;
}
function burst(t, d, peak, type, f, q, to = out, a = .001) {
  const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise(2, 0); b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, peak, a, d); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 1.2, a + d + .05); return b;
}
// Струна: кольцо задержки с усреднением (Карплус-Стронг)
function string(f, sec, damp, bright) {
  const key = [f.toFixed(2), sec, damp, bright].join(); if (cache.has(key)) return cache.get(key);
  const sr = C.sampleRate, n = sec * sr | 0, b = C.createBuffer(1, n, sr), d = b.getChannelData(0), P = sr / f - .5, N = Math.floor(P), fr = P - N, ring = new Float32Array(N + 1); let lp = 0, mean = 0;
  for (let i = 0; i <= N; i++) { lp += bright * ((Math.random() * 2 - 1) - lp); ring[i] = lp; } for (let i = N; i > N * .13; i--) ring[i] -= ring[Math.max(0, i - (N * .13 | 0))] * .7; // щипок у края струны
  for (const v of ring) mean += v; mean /= N + 1; for (let i = 0; i <= N; i++) ring[i] -= mean;
  let k = 0, prev = 0, peak = 0; for (let i = 0; i < n; i++) { const a = ring[k], c = ring[(k + 1) % (N + 1)], x = a * (1 - fr) + c * fr; d[i] = a; ring[k] = (x + prev) * .5 * damp; prev = x; k = (k + 1) % (N + 1); peak = Math.max(peak, Math.abs(a)); }
  const tail = sr * .06 | 0; for (let i = 0; i < n; i++) d[i] = d[i] / (peak || 1) * Math.min(1, i / 24) * Math.min(1, (n - i) / tail); cache.set(key, b); return b;
}
function twang(f, t, peak, sec = 2.2, damp = .9965, bright = .55, cut = 5200) { const s = C.createBufferSource(), g = C.createGain(), l = C.createBiquadFilter(); s.buffer = string(f, sec, damp, bright); s.detune?.setValueAtTime(R(-5, 5), t); l.type = 'lowpass'; l.frequency.value = cut; g.gain.value = peak; s.connect(l).connect(g).connect(out); s.start(t); }

// Лад хирадзёси от ре. Мелодия кото: ступени, а не гамма, поэтому серия решений звучит как напев.
const SCALE = [0, 2, 3, 7, 8], deg = k => 293.66 * 2 ** ((SCALE[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)) / 12);
const TUNE = [0, 2, 3, 2, 4, 3, 5, 3, 5, 7, 6, 5, 3, 4, 3, 2, 3, 5, 7, 8, 7, 5, 6, 5, 3, 2, 4, 3, 1, 2, 0, -2];

// Что слышно на каждой створке. Числа это громкость слоя.
const SCENES = [
  { wind: .1, water: .05, birds: 'uguisu', every: [7, 16] }, { wind: .07, water: .05, birds: 'sparrow', every: [4, 11] }, { wind: .06, rain: .14, water: .03, birds: 'drop', every: [.25, 1.4] },
  { wind: .1, waves: .2, birds: 'gull', every: [14, 32] }, { wind: .15, birds: 'cricket', every: [2.6, 6] }, { wind: .11, birds: 'far', every: [22, 45] },
];
function layer(colour, sec, type, f, q) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), m = C.createGain(); s.buffer = noise(sec, colour); s.loop = true; s.playbackRate.value = R(.93, 1.07); b.type = type; b.frequency.value = f; b.Q.value = q; m.gain.value = .6; g.gain.value = 0; s.connect(b).connect(m).connect(g).connect(amb); s.start(0, Math.random() * sec * .8); return { b, g, m, f, next: 0 }; }
function voice(kind) {
  const t = now(), pan = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); if (pan.pan) pan.pan.value = R(-.7, .7); const far = C.createGain(); far.gain.value = R(.35, 1); far.connect(pan).connect(amb);
  const whistle = (f0, f1, at, d, p) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + d); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(p, at + d * .3); g.gain.linearRampToValueAtTime(0, at + d); o.connect(g).connect(far); o.start(at); o.stop(at + d + .02); };
  if (kind === 'uguisu') { const f = R(1500, 1750); whistle(f, f * 1.01, t, R(.7, 1), .035); whistle(f * 1.5, f * 2.1, t + 1.05, .1, .05); whistle(f * 2.2, f * 1.35, t + 1.17, .13, .05); whistle(f * 1.4, f * 1.75, t + 1.33, .22, .04); }
  if (kind === 'sparrow') { let at = t; for (let i = 0, n = R(2, 6) | 0; i < n; i++) { const f = R(3300, 4400); whistle(f, f * R(.72, 1.2), at, R(.05, .1), .022); at += R(.12, .34); } }
  if (kind === 'drop') { const f = R(900, 2300); whistle(f, f * 1.25, t, R(.03, .06), R(.008, .03)); }
  if (kind === 'gull') { let at = t; for (let i = 0, n = R(1, 4) | 0; i < n; i++) { const f = R(1000, 1200); whistle(f, f * .74, at, R(.3, .45), .014); at += R(.5, .75); } }
  if (kind === 'cricket') { const f = R(4100, 4600); let at = t; for (let i = 0, n = R(8, 20) | 0; i < n; i++) { whistle(f, f, at, .035, .012); at += .062; } }
  if (kind === 'far') { for (const [k, p, d] of [[1, .05, 5], [2.02, .025, 3.6], [2.74, .016, 2.4], [4.1, .008, 1.4]]) tone(174 * k, t, p, d, { to: far, a: .02 }); }
}
function drift() { // слои плывут случайно, поэтому петли не слышно
  if (!C || scene < 0) return; const t = C.currentTime, s = SCENES[scene];
  if (Sound.on && C.state === 'running') {
    for (const [k, l] of Object.entries(L)) if (t >= l.next) {
      const slow = k === 'waves' ? R(2.6, 4.4) : k === 'water' ? R(.5, 1.6) : R(2, 5.5); l.up = !l.up; const lv = k === 'waves' ? (l.up ? R(.75, 1) : R(.12, .25)) : k === 'rain' ? R(.75, 1) : R(.3, 1);
      l.m.gain.setTargetAtTime(lv, t, slow * .38); l.b.frequency.setTargetAtTime(l.f * (k === 'waves' ? (l.up ? 1.35 : .7) : R(.72, 1.35)), t, slow * .5); l.next = t + slow; }
    if (!L.bird) Object.defineProperty(L, 'bird', { value: t + R(1.5, 5), writable: true, enumerable: false }); if (t >= L.bird) { voice(s.birds); L.bird = t + R(...s.every); }
  }
  timer = setTimeout(drift, 200);
}

export const Sound = {
  on: true,
  start() { // зовётся из первого клика, повторный вызов безопасен
    try {
      if (!C) {
        const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return false; C = new A();
        const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; out = C.createGain(); out.gain.value = LOUD; amb = C.createGain(); amb.gain.value = SOFT; out.connect(comp); amb.connect(comp); comp.connect(C.destination);
        document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) C.suspend().catch(() => { }); else if (Sound.on) C.resume().catch(() => { }); });
        if (scene >= 0) { const s = scene; scene = -1; Sound.ambience(s); }
      }
      if (Sound.on && C.state === 'suspended') C.resume().catch(() => { }); return true;
    } catch { C = null; return false; }
  },
  toggle() { // возвращает новое состояние
    Sound.on = !Sound.on; try { if (Sound.on) { Sound.start(); if (C) { out.gain.setTargetAtTime(LOUD, C.currentTime, .05); amb.gain.setTargetAtTime(SOFT, C.currentTime, .4); } } else if (C) { out.gain.setTargetAtTime(0, C.currentTime, .03); amb.gain.setTargetAtTime(0, C.currentTime, .12); setTimeout(() => { if (!Sound.on) C?.suspend().catch(() => { }); }, 700); } } catch { } return Sound.on;
  },
  clack(strong = false) { if (!live()) return; const t = now(), k = R(.95, 1.06), v = strong ? 1 : .62; burst(t, .009, .55 * v, 'bandpass', 3400 * k, .9); burst(t + .001, .022, .3 * v, 'bandpass', 1500 * k, 2.2); for (const [f, p, d] of [[415, .3, .07], [760, .2, .042], [1190, .13, .026], [2050, .06, .014]]) tone(f * k, t, p * v, d); if (strong) { tone(150 * k, t, .34, .12, { bend: .8 }); burst(t + .034, .02, .05, 'bandpass', 1200, 1); } },
  pluck(step = 0) { if (!live()) return; const t = now(), i = ((step | 0) % TUNE.length + TUNE.length) % TUNE.length, k = TUNE[i]; twang(deg(k), t, .34); if (i % 8 === 7) twang(deg(k - 5), t + .07, .24, 2.6); else if (i % 4 === 3) twang(deg(k - 3), t + .055, .13); },
  wrong() { if (!live()) return; const t = now(); twang(deg(-5), t, .22, .5, .962, .22, 900); tone(98, t, .07, .16, { a: .004 }); },
  page() { if (!live()) return; const t = now(); for (let i = 0, at = 0; i < 7; i++) { burst(t + at, R(.03, .09), R(.03, .085), 'bandpass', R(2200, 5200), .8, out, .012); at += R(.02, .055); } const b = burst(t, .3, .05, 'bandpass', 1300, .7, out, .06); b.frequency.linearRampToValueAtTime(3800, t + .3); },
  cloud() { if (!live()) return; const t = now(), s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise(5, 1); f.type = 'bandpass'; f.Q.value = .6; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(1100, t + .55); f.frequency.exponentialRampToValueAtTime(320, t + 1.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.17, t + .5); g.gain.linearRampToValueAtTime(0, t + 1.5); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 2, 1.6); },
  bell() { if (!live()) return; const t = now(), f = 1318 * R(.995, 1.005); for (const [k, p, d] of [[1, .13, 1.9], [1.003, .06, 1.7], [2.41, .06, .9], [3.9, .035, .5], [5.6, .018, .25]]) tone(f * k, t, p, d, { a: .002 }); },
  ambience(panel) {
    const p = Math.max(0, Math.min(5, panel | 0)); if (p === scene) return; scene = p; if (!C) return;
    try {
      L ||= { wind: layer(2, 13, 'lowpass', 620, .3), water: layer(1, 7, 'bandpass', 950, .8), rain: layer(0, 5, 'highpass', 3200, .2), waves: layer(1, 11, 'lowpass', 720, .2) };
      const G = { wind: 1.5, water: 1.1, rain: .22, waves: .9 }, t = C.currentTime; for (const [k, l] of Object.entries(L)) l.g.gain.setTargetAtTime((SCENES[p][k] || 0) * G[k], t, 1.3); clearTimeout(timer); drift();
    } catch { }
  },
};
