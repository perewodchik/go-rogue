// Правила го, подсчёт и временный соперник: поиск по дереву со случайными доигрываниями.
// Это заглушка. В игре её место займут KataGo и модели go-ai, интерфейс think() останется тем же.
window.Go = (() => {
const B = 1, W = 2;
const other = c => 3 - c;

class Board {
  constructor(n = 9) {
    this.n = n; this.s = n + 2;
    this.a = new Int8Array(this.s * this.s).fill(3);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.a[this.i(x, y)] = 0;
    this.ko = -1; this.last = -1; this.cap = [0, 0, 0]; this.passes = 0; this.moves = 0;
    this.d = [1, -1, this.s, -this.s];
  }
  i(x, y) { return (y + 1) * this.s + x + 1; }
  xy(i) { return [(i % this.s) - 1, ((i / this.s) | 0) - 1]; }
  copy() {
    const b = Object.create(Board.prototype);
    b.n = this.n; b.s = this.s; b.a = this.a.slice(); b.ko = this.ko; b.last = this.last;
    b.cap = this.cap.slice(); b.passes = this.passes; b.moves = this.moves; b.d = this.d;
    return b;
  }
  group(i) { // камни группы и её дыхания
    const c = this.a[i], st = [i], seen = new Set([i]), lib = new Set();
    for (let k = 0; k < st.length; k++) for (const d of this.d) {
      const j = st[k] + d, v = this.a[j];
      if (v === 0) lib.add(j); else if (v === c && !seen.has(j)) { seen.add(j); st.push(j); }
    }
    return { st, lib };
  }
  // Сколько дыханий, но не больше max. Быстрая версия для доигрываний.
  libs(i, max) {
    const a = this.a, c = a[i], st = STK, d = this.d; let top = 0, end = 0, n = 0;
    MARK++; if (MARK > 2e9) { SEEN.fill(0); MARK = 1; }
    st[end++] = i; SEEN[i] = MARK;
    while (top < end) {
      const p = st[top++];
      for (let k = 0; k < 4; k++) {
        const j = p + d[k]; if (SEEN[j] === MARK) continue; const v = a[j];
        if (v === 0) { SEEN[j] = MARK; LIB = j; if (++n >= max) return n; }
        else if (v === c) { SEEN[j] = MARK; st[end++] = j; }
      }
    }
    GEND = end; return n;
  }
  play(i, c) { // -1, если ход невозможен; иначе сколько камней снято
    if (i < 0) { this.ko = -1; this.last = -1; this.passes++; this.moves++; return 0; }
    const a = this.a; if (a[i] !== 0 || i === this.ko) return -1;
    a[i] = c; const o = 3 - c; let taken = 0, one = -1;
    for (let k = 0; k < 4; k++) {
      const j = i + this.d[k];
      if (a[j] === o && this.libs(j, 1) === 0) { const e = GEND; for (let q = 0; q < e; q++) a[STK[q]] = 0; taken += e; one = j; }
    }
    if (!taken && this.libs(i, 1) === 0) { a[i] = 0; return -1; }
    this.ko = -1;
    if (taken === 1) { let alone = true; for (let k = 0; k < 4; k++) if (a[i + this.d[k]] === c) alone = false; if (alone && this.libs(i, 2) === 1) this.ko = one; }
    this.cap[c] += taken; this.last = i; this.passes = 0; this.moves++;
    return taken;
  }
  eye(i, c) {
    const a = this.a, o = 3 - c; for (let k = 0; k < 4; k++) { const v = a[i + this.d[k]]; if (v !== c && v !== 3) return false; }
    let bad = 0, edge = 0; const s = this.s;
    for (const q of [i - s - 1, i - s + 1, i + s - 1, i + s + 1]) { if (a[q] === o) bad++; else if (a[q] === 3) edge = 1; }
    return bad + edge < 2;
  }
  points() { const r = []; for (let y = 0; y < this.n; y++) for (let x = 0; x < this.n; x++) r.push(this.i(x, y)); return r; }
  area() { // подсчёт площади, когда мёртвые уже сняты: 1 чёрные, 2 белые, 0 ничьё
    const own = new Int8Array(this.a.length), seen = new Set();
    for (const p of this.points()) {
      if (this.a[p]) { own[p] = this.a[p]; continue; } if (seen.has(p)) continue;
      const st = [p]; seen.add(p); let m = 0;
      for (let k = 0; k < st.length; k++) for (const d of this.d) { const j = st[k] + d, v = this.a[j]; if (v === 0) { if (!seen.has(j)) { seen.add(j); st.push(j); } } else if (v < 3) m |= v; }
      if (m === 1 || m === 2) for (const q of st) own[q] = m;
    }
    return own;
  }
}
const STK = new Int32Array(500), SEEN = new Int32Array(500); let MARK = 0, LIB = -1, GEND = 0;
const EMP = new Int32Array(400);

function playout(b, c, amaf) {
  const a = b.a; let lim = b.n * b.n * 2.4 | 0, pass = 0;
  while (lim-- > 0 && pass < 2) {
    let mv = -1; const l = b.last;
    if (l >= 0) { // ответ на атари и съедение соседей
      for (let k = 0; k < 4 && mv < 0; k++) { const j = l + b.d[k]; if (a[j] === 3 - c && b.libs(j, 2) === 1 && Math.random() < .9) mv = LIB; }
      if (mv < 0 && a[l] === 3 - c && b.libs(l, 2) === 1) mv = LIB;
      if (mv < 0) for (let k = 0; k < 4 && mv < 0; k++) { const j = l + b.d[k]; if (a[j] === c && b.libs(j, 2) === 1 && Math.random() < .8) { const q = LIB; a[q] = c; const n = b.libs(q, 2); a[q] = 0; if (n > 1) mv = q; } }
      if (mv >= 0 && b.play(mv, c) < 0) mv = -1;
    }
    if (mv < 0) {
      let n = 0; for (let p = b.s; p < a.length - b.s; p++) if (a[p] === 0) EMP[n++] = p;
      while (n) { const r = Math.random() * n | 0, p = EMP[r]; EMP[r] = EMP[--n]; if (b.eye(p, c)) continue; if (b.play(p, c) >= 0) { mv = p; break; } }
    }
    if (mv < 0) { b.play(-1, c); pass++; } else { pass = 0; if (amaf && !amaf[mv]) amaf[mv] = c; }
    c = 3 - c;
  }
}
function finalScore(b) { // разница площади в пользу чёрных на заполненной доске
  let s = 0; const a = b.a;
  for (let p = b.s; p < a.length - b.s; p++) { const v = a[p]; if (v === 1) s++; else if (v === 2) s--; else if (v === 0) { let m = 0; for (let k = 0; k < 4; k++) { const q = a[p + b.d[k]]; if (q < 3) m |= q; } if (m === 1) s++; else if (m === 2) s--; } }
  return s;
}
function ownership(b, c, n = 300) { // -1..1: чей пункт в конце
  const o = new Float32Array(b.a.length);
  for (let i = 0; i < n; i++) { const t = b.copy(); t.last = -1; playout(t, c, null); for (const p of b.points()) { let v = t.a[p]; if (!v) for (const d of b.d) { const q = t.a[p + d]; if (q === 1 || q === 2) v = q; } o[p] += v === 1 ? 1 : v === 2 ? -1 : 0; } }
  for (let i = 0; i < o.length; i++) o[i] /= n; return o;
}
function settle(b, toMove, n = 400) { // снять мёртвых и посчитать
  const o = ownership(b, toMove, n), t = b.copy(), dead = [], seen = new Set();
  for (const p of b.points()) if (b.a[p] && !seen.has(p)) { const g = b.group(p); let s = 0; g.st.forEach(q => { seen.add(q); s += o[q]; }); s /= g.st.length; if (b.a[p] === 1 ? s < -.35 : s > .35) dead.push(...g.st); }
  dead.forEach(p => t.a[p] = 0);
  const own = t.area(); let bl = 0, wh = 0; for (const p of b.points()) { if (own[p] === 1) bl++; else if (own[p] === 2) wh++; }
  const open = b.points().filter(p => Math.abs(o[p]) <= .62); // спорными могут остаться ко и пара ничьих пунктов, играть дальше незачем
  return { dead, own, black: bl, white: wh, open: open.length, sure: open.length <= 3 && open.filter(p => b.a[p]).length <= 1 };
}

// Можно ли считать: исход одинаков, кто бы ни ходил следующим.
function calm(b, n = 160) { const k = b.n * .8, x = settle(b, 1, n); if (x.open > k) return false; const y = settle(b, 2, n); return y.open <= k && x.dead.length === y.dead.length && Math.abs(x.black - y.black) <= 2; }

// Характер соперника: сколько думает и к каким ходам тянется.
function prior(b, p, c, st) {
  let v = 0; const o = 3 - c, a = b.a; let own = 0, opp = 0;
  for (const d of b.d) { const q = p + d; if (a[q] === o) { opp++; const n = b.libs(q, 3); if (n === 1) v += 3; if (n === 2) v += st.atari; } else if (a[q] === c) { own++; if (b.libs(q, 2) === 1) v += 2; } }
  const s = b.s, di = [p - s - 1, p - s + 1, p + s - 1, p + s + 1]; let od = 0, wd = 0; for (const q of di) { if (a[q] === o) od++; if (a[q] === c) wd++; }
  if (opp >= 2 || (opp && od)) v += st.cut; if (own && wd) v += st.solid; if (wd && opp) v += .5;
  const [x, y] = b.xy(p), e = Math.min(x, y, b.n - 1 - x, b.n - 1 - y); if (e === 0 && !own && !opp) v -= 3; else if (e === 1 && b.moves < 12 && !opp) v -= 1; if (e >= 2 && b.moves < 8) v += .8;
  return v;
}
const STYLES = {
  mika: { n: 60, atari: 4, cut: 1, solid: 0, slack: .5 }, goro: { n: 420, atari: 0, cut: 0, solid: 2, slack: .12 },
  toma: { n: 700, atari: 1, cut: 4, solid: -1, slack: .1 }, fumi: { n: 2200, atari: .5, cut: 1, solid: .5, slack: 0 }, nao: { n: 420, atari: .6, cut: .8, solid: .5, slack: .1 },
};
// Куда в начале партии ходить незачем: край без камней рядом и, на большой доске, пустота вдали от всех.
function idle(b, p) {
  const n = b.n, s = b.s, [x, y] = b.xy(p), e = Math.min(x, y, n - 1 - x, n - 1 - y); if (b.moves > (n > 9 ? n * 6 : 14)) return false;
  for (const q of [p - s - 1, p - s, p - s + 1, p - 1, p + 1, p + s - 1, p + s, p + s + 1]) if (b.a[q] === 1 || b.a[q] === 2) return false;
  return e < (n > 9 ? 2 : 1) || (n > 9 && e > 4 && b.moves < n * 2);
}
// На 13×13 и 19×19 первыми занимают пустые углы: перебором этого не найти.
function corner(b, c) {
  if (b.n < 13 || b.moves > b.n) return -1; if (b.last >= 0) for (const d of b.d) if (b.a[b.last + d] === c) return -1;
  const n = b.n, z = n > 13 ? 7 : 5, free = [[0, 0], [1, 0], [0, 1], [1, 1]].filter(([u, v]) => { for (let y = 0; y < z; y++) for (let x = 0; x < z; x++) if (b.a[b.i(u ? n - 1 - x : x, v ? n - 1 - y : y)]) return false; return true; }); if (!free.length) return -1;
  const [u, v] = free[Math.random() * free.length | 0], [x, y] = [[3, 3], [3, 3], [2, 3], [3, 2]][Math.random() * 4 | 0]; return b.i(u ? n - 1 - x : x, v ? n - 1 - y : y);
}
function expand(nd, b, c, st) { nd.k = []; const all = b.points(), busy = all.filter(p => !idle(b, p)); for (const p of busy.length ? busy : all) { if (b.a[p] || p === b.ko || b.eye(p, c)) continue; const t = b.copy(); if (t.play(p, c) < 0) continue; const v = prior(b, p, c, st), w = .5 + Math.max(-.4, Math.min(.42, v * .07)); nd.k.push({ m: p, n: 0, w: 0, rn: 12, rw: 12 * w, k: null }); } }
function sim(root, b0, c0, komi, st) {
  const b = b0.copy(), path = [root]; let nd = root, c = c0; const am = new Int8Array(b.a.length), seq = [];
  while (nd.k && nd.k.length) {
    let best = null, bv = -1; const lg = Math.log(nd.n + 1);
    for (const k of nd.k) { const be = k.rn / (k.rn + k.n + k.rn * k.n / 400 + 1e-6), q = k.n ? k.w / k.n : .5, v = (1 - be) * q + be * (k.rw / k.rn) + .28 * Math.sqrt(lg / (k.n + 1)) * .5; if (v > bv) { bv = v; best = k; } }
    b.play(best.m, c); if (!am[best.m]) am[best.m] = c; seq.push(best.m); path.push(best); nd = best; c = 3 - c;
  }
  if (nd.n > 1 && !nd.k) expand(nd, b, c, st);
  playout(b, c, am);
  const win = finalScore(b) - komi > 0 ? 1 : 2;
  let cc = c0; for (let i = 0; i < path.length; i++) { const x = path[i]; x.n++; if (i) { if (win === 3 - cc) x.w++; } if (x.k) for (const k of x.k) if (am[k.m] === cc) { k.rn++; if (win === cc) k.rw++; } if (i || true) cc = 3 - cc; }
}
// Думает порциями, чтобы картинка не останавливалась. Возвращает лучший ход и шанс того, кто ходит.
// Канал вместо setTimeout: браузер не растягивает паузы, соперник думает ровно столько, сколько нужно.
const wait = [], port = typeof MessageChannel === 'undefined' ? null : new MessageChannel(); if (port) { port.port1.onmessage = () => wait.shift()?.(); port.port1.unref?.(); }
const breathe = () => new Promise(r => { if (port) { wait.push(r); port.port2.postMessage(0); } else setTimeout(r); });
async function think(b, c, komi, st, ms = 1400, tick = breathe) {
  const first = corner(b, c); if (first >= 0) return { m: first, win: .5, list: [{ m: first, n: 1, win: .5 }] };
  const root = { n: 0, w: 0, k: null }; expand(root, b, c, st); const t0 = performance.now(); let slice = t0;
  while (root.n < st.n && performance.now() - t0 < ms) { sim(root, b, c, komi, st); if (performance.now() - slice > 7) { await tick(); slice = performance.now(); } }
  if (!root.k.length) return { m: -1, win: .5, list: [] };
  root.k.sort((x, y) => y.n - x.n); let i = 0;
  if (st.slack) while (i < 3 && root.k[i + 1] && root.k[i + 1].n > root.k[0].n * .35 && Math.random() < st.slack) i++;
  const k = root.k[i], best = root.k[0];
  return { m: k.m, win: best.n ? best.w / best.n : .5, list: root.k.slice(0, 5).map(x => ({ m: x.m, n: x.n, win: x.n ? x.w / x.n : .5 })) };
}

// Камни форы по обычным пунктам: два по диагонали, четыре угла, потом середины сторон и центр. Фора 1 это первый ход без коми, камней на доске нет.
const maxHandicap = n => n < 13 ? 5 : 9;
function handicap(n, k) {
  if (k < 2) return []; const q = n < 13 ? 2 : 3, z = n - 1 - q, c = (n - 1) / 2, mid = [c, c];
  const all = [[z, q], [q, z], [z, z], [q, q], [q, c], [z, c], [c, q], [c, z]]; k = Math.min(k, maxHandicap(n));
  return k > 4 && k % 2 ? [...all.slice(0, k - 1), mid] : all.slice(0, k);
}

return { B, W, other, Board, think, settle, calm, ownership, handicap, maxHandicap, STYLES };
})();
