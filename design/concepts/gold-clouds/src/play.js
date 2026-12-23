// За доской: урок, задачи подряд, партия, разбор.
import { Board, think, settle, STYLES, B, W } from './go.js';
import { FOES } from './route.js';
const A = 'abcdefghijklmnopqrs', C = { B, W }, sleep = ms => new Promise(r => setTimeout(r, ms));
export const xy = p => [A.indexOf(p[0]), A.indexOf(p[1])]; const pt = (x, y) => A[x] + A[y];
const on = (b, p) => b.i(...xy(p)), name = (b, i) => pt(...b.xy(i));
function from(d) { const b = new Board(d.n || 19); d.b.forEach(p => b.a[on(b, p)] = B); d.w.forEach(p => b.a[on(b, p)] = W); return b; }
function crop(d) { // нужная часть доски; близкие края показываем настоящими
  if (d.n && d.n <= 9) return { n: d.n, x0: 0, y0: 0, x1: d.n - 1, y1: d.n - 1 };
  const N = d.n || 19, ps = [...d.b, ...d.w, ...(d.v || []).map(m => m.slice(1)), ...(d.l || []).map(s => s.slice(0, 2)), ...(d.m || [])].map(xy); let x0 = Math.min(...ps.map(p => p[0])) - 1, x1 = Math.max(...ps.map(p => p[0])) + 1, y0 = Math.min(...ps.map(p => p[1])) - 1, y1 = Math.max(...ps.map(p => p[1])) + 1;
  while (x1 - x0 < 6) { x0--; x1++; } while (y1 - y0 < 6) { y0--; y1++; } while (x1 - x0 < (y1 - y0) * .8) { x0--; if (x1 - x0 < (y1 - y0) * .8) x1++; } while (y1 - y0 < (x1 - x0) * .7) { y0--; if (y1 - y0 < (x1 - x0) * .7) y1++; }
  if (d.n) { const fix = (a, b) => { if (a < 0) { b = Math.min(N - 1, b - a); a = 0; } if (b > N - 1) { a = Math.max(0, a - (b - N + 1)); b = N - 1; } if (a <= 2) a = 0; if (b >= N - 3) b = N - 1; return [a, b]; };[x0, x1] = fix(x0, x1);[y0, y1] = fix(y0, y1); } else { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(18, x1); y1 = Math.min(18, y1); }
  return { n: d.n, x0, y0, x1, y1 };
}
// Проверка себя: та же позиция, отражённая и с другими цветами. Запоминается приём, а не место.
function turn(d, seed) { const n = (d.n || 19) - 1, k = 1 + seed % 7, sw = seed % 2, f = p => { let [x, y] = xy(p); if (k & 1) x = n - x; if (k & 2) y = n - y; if (k & 4) [x, y] = [y, x]; return pt(x, y); }, c = m => (sw ? (m[0] === 'B' ? 'W' : 'B') : m[0]) + f(m.slice(1)); const b = d.b.map(f), w = d.w.map(f); return { n: d.n, b: sw ? w : b, w: sw ? b : w, l: [], m: [], v: d.v.map(c), who: d.who && (sw ? (d.who === 'B' ? 'W' : 'B') : d.who) }; }

export class Play {
  constructor({ table, sheet, sound, data, lines, state, save }) { Object.assign(this, { t: table, sheet, s: sound, data, lines, state, save }); this.tok = 0; this.input = null; table.onClack = () => sound.clack(); }
  stop() { this.tok++; this.input = null; this.wake?.(null); this.wake = null; this.t.ghost(null); }
  alive(k) { return k === this.tok; }
  tap(p) { if (this.input && p) { const f = this.input; this.input = null; f(p); } }
  ask() { return new Promise(r => { this.input = r; this.wake = r; }); }
  say(foe, ev) { const l = this.lines[foe]?.[ev]; return l?.length ? l[Math.random() * l.length | 0] : ''; }
  marks(d, extra = []) { this.t.marks([...(d.l || []).map(s => ({ p: s.slice(0, 2), kind: 'text', text: s.slice(3) })), ...(d.m || []).map(p => ({ p, kind: 'dot' })), ...extra]); }
  lay(d) { this.b = from(d); this.t.territory(null); this.t.setBoard(crop(d)); this.t.setStones(d.b, d.w); this.t.resetLids(); this.marks(d); }
  async put(p, c, quick) { // ход по правилам, со снятием
    const b = this.b, before = b.a.slice(), i = on(b, p); if (b.play(i, C[c]) < 0) { b.ko = -1; if (b.play(i, C[c]) < 0) return -1; } const gone = []; before.forEach((v, q) => { if (v && v < 3 && !b.a[q]) gone.push(name(b, q)); });
    await this.t.place(p, c, { quick }); if (gone.length) await this.t.capture(gone, c); return gone.length;
  }

  // ---- урок ----
  steps(L) {
    const out = L.d.map((d, i) => ({ kind: 'show', d, text: d.t, first: !i })); if (L.trap) out.push({ kind: 'show', d: L.trap, text: L.trap.t, trap: true });
    (this.data.check[L.id] || []).forEach(([i, n, who], q) => { const s = i === 'trap' ? L.trap : L.d[i]; out.push({ kind: 'solve', d: turn({ ...s, v: s.v.slice(0, n), who }, L.id.charCodeAt(3) * 3 + q * 5 + 1), key: `${L.id}/c${q}` }); });
    (this.data.extra[L.id] || []).forEach((s, q) => out.push({ ...s, text: s.t, first: !out.length, key: `${L.id}/x${q}` }));
    (this.data.pick[L.id] || []).forEach((p, q) => out.push({ kind: 'solve', d: { n: p.n, b: p.b, w: p.w, l: [], m: [], v: p.line }, alt: p.alt, task: p.task, key: `${L.id}/p${q}`, src: p.src })); return out;
  }
  async lesson(L, only) {
    const k = ++this.tok, st = only || this.steps(L); this.t.opponent(null); let clean = true; this.chain = 0;
    for (let i = 0; i < st.length; i++) {
      const s = st[i], d = s.d, th = st.map((x, q) => q < i ? 'done' : q === i ? 'now' : ''); this.lay(d); this.s.page();
      if (s.kind === 'show') {
        const v = d.v, head = { title: L.t, thread: th, trap: s.trap }; const body = s.first ? L.idea : '';
        if (v.length && v.length <= 3) { // показать пункт, камень ставит игрок
          for (let q = 0; q < v.length; q++) { const c = v[q][0], p = v[q].slice(1); if (c === v[0][0]) { this.marks(d, [{ p, kind: 'ring' }]); this.turn = c; this.sheet({ ...head, body, note: s.text, act: `Поставьте ${c === 'B' ? 'чёрный' : 'белый'} камень на отмеченный пункт`, stone: c }); this.want = p; for (;;) { const a = await this.ask(); if (!this.alive(k)) return; if (a === p) break; this.s.wrong(); this.t.marks([{ p, kind: 'gold' }]); } this.marks(d); await this.put(p, c); } else { await sleep(420); if (!this.alive(k)) return; await this.put(p, c); } if (!this.alive(k)) return; }
          this.s.pluck(i); this.marks(d);
        } else if (v.length) { // длинный пример показывает доска
          this.sheet({ ...head, body, note: s.text }); await sleep(700); for (const m of v) { if (!this.alive(k)) return; await this.put(m.slice(1), m[0]); this.t.marks([{ p: m.slice(1), kind: 'last' }]); await sleep(520); } if (!this.alive(k)) return; this.marks(d);
        }
        this.turn = null; const again = v.length > 3; const r = await this.sheet({ ...head, body, note: s.text, go: i === st.length - 1 ? 'На дорогу' : 'Дальше', alt: again ? 'Показать ещё раз' : null }); if (!this.alive(k)) return; if (r === 'alt') { i--; continue; }
      } else { const ok = await this[s.kind](s, th, L, k); if (!this.alive(k)) return; if (!ok) { clean = false; if (!only && !this.state.knots.includes(s.key)) this.state.knots.push(s.key); } else if (only) this.state.knots = this.state.knots.filter(q => q !== s.key); this.save(); await sleep(650); if (!this.alive(k)) return; }
    }
    return { clean };
  }
  async solve(s, th, L, k) { // задача: без окон, верный ответ сразу ведёт дальше
    const v = s.d.v, me = s.d.who || v[0][0]; let miss = 0, lines = [v, ...(s.alt || [])], q = 0; this.turn = me; const name = me === 'B' ? 'чёрных' : 'белых';
    const show = (note) => this.sheet({ title: s.task ? 'Задача' : 'Проверьте себя', thread: th, body: s.task || `${L.t}: тот же приём, другое место.`, act: `Ход ${name}`, stone: me, note }); show();
    while (lines.some(l => l[q])) {
      const next = lines.find(l => l[q]); if (next[q][0] !== me) { await sleep(420); if (!this.alive(k)) return; const m = next[q]; lines = lines.filter(l => l[q] === m); await this.put(m.slice(1), m[0]); this.t.marks([{ p: m.slice(1), kind: 'last' }]); q++; continue; }
      this.want = next[q].slice(1); const p = await this.ask(); if (!this.alive(k)) return; if (this.b.a[on(this.b, p)]) continue;
      const hit = lines.filter(l => l[q]?.slice(1) === p);
      if (hit.length) { lines = hit; await this.put(p, me); if (!this.alive(k)) return; this.t.marks([{ p, kind: 'gold' }]); this.s.pluck(this.chain++); q++; show(lines.some(l => l[q]) ? 'Верно. Продолжайте.' : 'Верно.'); }
      else { miss++; this.chain = 0; await this.t.place(p, me); this.s.wrong(); await sleep(260); await this.t.lift(p); if (!this.alive(k)) return; show(miss > 1 ? 'Пункт отмечен золотом.' : 'Не сюда. Посмотрите ещё раз.'); if (miss > 1) this.t.marks([{ p: lines[0][q].slice(1), kind: 'gold' }]); }
    }
    this.turn = null; return miss === 0;
  }

  async choice(s, th, L, k) { // вопрос с ответами на листе
    for (const m of s.play || []) { await sleep(420); if (!this.alive(k)) return; await this.put(m.slice(1), m[0]); this.t.marks([{ p: m.slice(1), kind: 'last' }]); }
    let miss = 0; for (;;) { this.want = s.right; const a = await this.sheet({ title: 'Проверьте себя', thread: th, body: s.ask, note: miss ? s.why : '', opts: s.opts }); if (!this.alive(k)) return; if (+a === s.right) break; miss++; this.chain = 0; this.s.wrong(); }
    this.s.pluck(this.chain++); return miss === 0;
  }
  async dead(s, th, L, k) { // снять мёртвые камни руками
    let miss = 0; const left = new Set(s.dead); while (left.size) {
      this.want = [...left][0]; this.sheet({ title: 'Проверьте себя', thread: th, body: s.ask, act: `Осталось камней: ${left.size}`, note: miss ? s.why : '' }); const p = await this.ask(); if (!this.alive(k)) return; const i = on(this.b, p), c = this.b.a[i]; if (!c) continue;
      if (!left.has(p)) { miss++; this.chain = 0; this.s.wrong(); continue; } const g = this.b.group(i).st.map(q => name(this.b, q)); g.forEach(q => { left.delete(q); this.b.a[on(this.b, q)] = 0; }); await this.t.capture(g, c === B ? 'W' : 'B'); if (!this.alive(k)) return; this.s.pluck(this.chain++);
    } return miss === 0;
  }

  // ---- партия ----
  async duel(D, resume) {
    const k = ++this.tok, f = D.duel, foe = FOES[f], st = { ...STYLES[f] }, dr = D.drill != null ? this.data.drills[D.drill] : null, rec = this.state.beat[D.key] ||= { w: 0, l: 0 }; if (f === 'nao') st.n = 260 + 90 * Object.values(this.state.beat).reduce((s, r) => s + r.w, 0);
    let me = dr ? dr.side : 'B', c = dr ? dr.turn : 'B'; const komi = D.komi ?? 6.5, helps = D.boss ? null : { cup: 3, glass: 3, fan: 3 };
    this.b = new Board(9); if (dr) { dr.black.forEach(p => this.b.a[on(this.b, p)] = B); dr.white.forEach(p => this.b.a[on(this.b, p)] = W); }
    const ho = !dr && rec.l - rec.w >= 2 ? Math.min(5, rec.l - rec.w) : 0; if (ho) { ['gc', 'cg', 'gg', 'cc', 'ee'].slice(0, ho).forEach(p => this.b.a[on(this.b, p)] = B); c = 'W'; } if (resume) { this.b = resume.copy(); c = me; }
    const opp = me === 'B' ? 'W' : 'B', stones = v => this.b.points().filter(i => this.b.a[i] === v).map(i => name(this.b, i)); const sync = () => { this.t.setStones(stones(B), stones(W)); this.t.resetLids(this.b.cap[B], this.b.cap[W]); };
    this.t.territory(null); this.t.setBoard({ n: 9, x0: 0, y0: 0, x1: 8, y1: 8 }); sync(); this.t.marks([]); this.t.opponent(f, 'calm'); const hist = []; let line = this.say(f, ho ? 'handicap' : 'greet'), last = null, win = .5, over = null;
    const card = (o = {}) => this.sheet({ duel: true, foe: foe.name, who: foe.who, mon: f, line, goal: D.first ? 'Побеждает тот, кто первым снимет камень' : dr ? `${dr.goal}. Вы играете ${me === 'B' ? 'чёрными' : 'белыми'}` : ho ? `Фора: ${ho}` : '', stone: c === me ? me : null, act: c === me ? 'Ваш ход' : `${foe.name} думает`, helps, busy: c !== me, first: D.first, ...o });
    let pend = null; const wait = () => new Promise(r => { this.input = p => r({ p }); pend = r; this.wake = () => r(null); }); this.tool = x => { if (pend) { this.input = null; const r = pend; pend = null; r({ x }); } };
    while (!over) {
      if (!this.alive(k)) return;
      if (c === me) {
        this.turn = me; card(); const a = await wait(); if (!this.alive(k) || !a) return; this.t.ghost(null);
        if (a.x === 'flag') { over = { by: 'flag', won: false }; break; }
        if (a.x === 'glass') { const h = hist.at(-1); if (h && helps?.glass) { helps.glass--; hist.pop(); this.b = h.b.copy(); sync(); last = null; this.t.marks([]); line = this.say(f, 'undo') || line; this.s.page(); } continue; }
        if (a.x === 'cup') { if (helps?.cup) { helps.cup--; card({ act: 'Чай остывает, думаем…', busy: true }); const r = await think(this.b, C[me], komi, { ...STYLES.fumi, slack: 0 }, 900); if (!this.alive(k)) return; if (r.m >= 0) this.t.marks([...(last ? [{ p: last, kind: 'last' }] : []), ...r.list.slice(0, 1).map(x => ({ p: name(this.b, x.m), kind: 'gold' }))]); } continue; }
        if (a.x === 'fan') { if (helps?.fan) { helps.fan--; const z = settle(this.b, C[me]), d = (z.black - z.white - komi) * (me === 'B' ? 1 : -1); line = Math.abs(d) < 4 ? 'Пока почти поровну.' : d > 0 ? `Вы впереди примерно на ${Math.round(d)}.` : `${foe.name} впереди примерно на ${Math.round(-d)}.`; } continue; }
        if (a.x === 'pass') { hist.push({ b: this.b.copy(), m: null }); this.b.play(-1, C[me]); this.s.page(); if (this.b.passes >= 2 || settle(this.b, C[opp], 140).sure) { over = { by: 'count' }; break; } c = opp; continue; }
        if (!a.p) continue; const i = on(this.b, a.p); if (this.b.a[i]) continue; const t = this.b.copy(); if (t.play(i, C[me]) < 0) { line = i === this.b.ko ? 'Ко: сразу брать обратно нельзя, сначала сыграйте в другом месте.' : 'Сюда нельзя: у камня не будет дыханий.'; this.s.wrong(); continue; }
        hist.push({ b: this.b.copy(), m: a.p, was: win }); line = ''; const n = await this.put(a.p, me); last = a.p; this.t.marks([{ p: last, kind: 'last' }]); if (!this.alive(k)) return; if (n) { line = this.say(f, 'captured'); if (D.first) { over = { by: 'first', won: true }; break; } } c = opp;
      } else {
        this.turn = null; this.t.opponent(f, 'think'); card(); const t0 = performance.now(), r = await think(this.b, C[opp], komi, st, 1500); if (!this.alive(k)) return; const mine = 1 - r.win; if (hist.length) { hist.at(-1).drop = win - mine; } win = mine;
        const spread = r.list.length > 1 ? r.list[1].n / Math.max(1, r.list[0].n) : 0; await sleep(Math.max(0, 260 + spread * 450 - (performance.now() - t0))); if (!this.alive(k)) return; const mv = this.b.moves + (dr ? 12 : 0);
        const z = mv > 34 || this.b.passes ? settle(this.b, C[opp], 140) : null; this.t.opponent(f, 'calm');
        if (r.m < 0 || (z?.sure && (this.b.passes || mv > 34))) { this.b.play(-1, C[opp]); if (this.b.passes >= 2) { over = { by: 'count' }; break; } line = `${foe.name} пасует. Если выгодных ходов нет, пасуйте тоже.`; c = me; continue; }
        if (r.win < .04 && mv > 30 && !D.first && f !== 'mika') { over = { by: 'resign', won: true }; break; }
        const p = name(this.b, r.m), pre = this.b.copy(), n = await this.put(p, opp); if (!this.alive(k)) return; last = p; this.t.marks([{ p, kind: 'last' }]); let ev = null; if (n) { ev = 'capture'; if (D.first) { line = this.say(f, 'capture'); over = { by: 'first', won: false }; break; } } else if (this.b.d.some(q => this.b.a[r.m + q] === C[me] && this.b.libs(r.m + q, 2) === 1)) ev = 'atari'; else if (this.b.d.some(q => pre.a[r.m + q] === C[opp] && pre.libs(r.m + q, 2) === 1) && this.b.libs(r.m, 2) > 1) ev = 'saved'; else if (spread > .7 && Math.random() < .12) ev = 'think'; else if (hist.length && Math.random() < .06) ev = r.win > .65 ? 'lead' : r.win < .35 ? 'behind' : null;
        if (ev && (n || Math.random() < .55)) { line = this.say(f, ev); if (n) this.t.opponent(f, 'glad'); } c = me;
      }
    }
    if (!this.alive(k)) return; this.turn = null; this.input = null; let sum = ''; const found = D.first ? Promise.resolve([]) : this.moments(hist, me, opp, komi);
    if (over.by === 'count') { const z = settle(this.b, c === 'B' ? B : W), g = v => this.b.points().filter(i => z.own[i] === v).map(i => name(this.b, i)); if (z.dead.length) { const dead = z.dead.map(i => [name(this.b, i), this.b.a[i]]); for (const v of [B, W]) { const l = dead.filter(x => x[1] === v).map(x => x[0]); if (l.length) await this.t.capture(l, v === B ? 'W' : 'B'); } } this.t.marks([]); await this.t.territory({ mine: g(C[me]), theirs: g(C[opp]) }); const my = me === 'B' ? z.black : z.white, his = me === 'B' ? z.white : z.black, mk = me === 'W' ? komi : 0, hk = me === 'B' ? komi : 0, fm = (a, b) => String(a + b).replace('.', ','); over.won = my + mk > his + hk; sum = `Вы ${fm(my, mk)}, ${foe.name} ${fm(his, hk)}`; }
    else sum = { flag: 'Вы сдались', resign: `${foe.name} сдаётся`, first: over.won ? 'Первый камень снят, и он ваш' : `${foe.name} снимает камень первой` }[over.by]; if (over.by === 'first' && !over.won && (f === 'goro' || f === 'toma' || f === 'nao')) sum = `${foe.name} снимает камень первым`;
    rec[over.won ? 'w' : 'l']++; this.save(); this.t.opponent(f, over.won ? 'calm' : 'glad'); over.won ? [0, 2, 4].forEach((n, i) => setTimeout(() => this.s.pluck(n + 3), i * 160)) : this.s.bell();
    const keys = await found; if (!this.alive(k)) return; const notes = this.data.book.filter(n => n.who === foe.name && !this.state.notes.includes(n.t)); const note = notes[0]; if (note) { this.state.notes.push(note.t); this.save(); }
    return { won: over.won, sum, line: this.say(f, over.won ? 'lose' : 'win'), note, noteLine: note?.note, keys, foe, me, opp, komi, D };
  }
  async moments(hist, me, opp, komi) { // соперник играет не в полную силу, поэтому ходы на разбор перепроверяются
    const st = { ...STYLES.fumi, slack: 0 }, out = []; for (const h of hist.map((h, i) => ({ ...h, i })).filter(h => h.m && h.i > 3 && h.drop > .05).sort((a, b) => b.drop - a.drop).slice(0, 5)) {
      const r = await think(h.b, C[me], komi, st, 220), t = h.b.copy(); if (r.m < 0 || t.play(on(t, h.m), C[me]) < 0 || r.m === on(h.b, h.m)) continue; const z = await think(t, C[opp], komi, st, 220), loss = r.win - (1 - z.win); if (loss > .12) out.push({ ...h, loss });
    } return out.sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.i - b.i);
  }
  async review(res, i) { // разбор: позиция до хода, ваш ход и ход, который движок нашёл сильнее
    const k = ++this.tok, h = res.keys[i]; this.b = h.b.copy(); this.t.territory(null); const L = v => this.b.points().filter(q => this.b.a[q] === v).map(q => name(this.b, q)); this.t.setStones(L(B), L(W)); this.t.resetLids(this.b.cap[B], this.b.cap[W]); this.t.marks([{ p: h.m, kind: 'x' }]); const r = await think(this.b, C[res.me], res.komi, { ...STYLES.fumi, n: 4000 }, 1100); if (!this.alive(k)) return; const best = r.m >= 0 ? name(this.b, r.m) : null; this.t.marks([{ p: h.m, kind: 'x' }, ...(best && best !== h.m ? [{ p: best, kind: 'gold' }] : [])]); return { same: best === h.m };
  }
}
