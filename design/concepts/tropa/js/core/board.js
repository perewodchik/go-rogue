// Доска на холсте. На ней стоят все плоские сцены, уроки, книга и предпросмотр.
// Трёхмерная сцена может её не использовать: ей достаточно тех же методов (см. scenes/README.md).
(() => {
  const T = window.Tropa, A = 'abcdefghijklmnopqrs', dpr = () => Math.min(2, window.devicePixelRatio || 1);
  T.xy = p => [A.indexOf(p[0]), A.indexOf(p[1])];
  T.pt = (x, y) => A[x] + A[y];
  const STAR = { 9: [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]], 13: [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]], 19: [3, 9, 15].flatMap(x => [3, 9, 15].map(y => [x, y])) };

  // Какую часть большой доски показать, чтобы позиция урока читалась крупно.
  T.crop = d => {
    if (d.n && d.n <= 9) return { n: d.n, x0: 0, y0: 0, x1: d.n - 1, y1: d.n - 1 };
    const N = d.n || 19, ps = [...d.b, ...d.w, ...(d.v || []).map(m => m.slice(1)), ...(d.l || []).map(s => s.slice(0, 2)), ...(d.m || [])].map(T.xy);
    if (!ps.length) return { n: N, x0: 0, y0: 0, x1: N - 1, y1: N - 1 };
    let x0 = Math.min(...ps.map(p => p[0])) - 1, x1 = Math.max(...ps.map(p => p[0])) + 1, y0 = Math.min(...ps.map(p => p[1])) - 1, y1 = Math.max(...ps.map(p => p[1])) + 1;
    const grow = (a, b, min) => { while (b - a < min) { a--; if (b - a < min) b++; } return [a, b]; };
    const side = Math.max(6, x1 - x0, y1 - y0); [x0, x1] = grow(x0, x1, side); [y0, y1] = grow(y0, y1, side);
    const fix = (a, b) => { if (a < 0) { b -= a; a = 0; } if (b > N - 1) { a -= b - N + 1; b = N - 1; } a = Math.max(0, a); if (a <= 1) a = 0; if (b >= N - 2) b = N - 1; return [a, b]; };
    if (d.n) { [x0, x1] = fix(x0, x1); [y0, y1] = fix(y0, y1); } // край настоящий
    else { const f = (a, b) => { if (a < 1) { b += 1 - a; a = 1; } if (b > N - 2) { a -= b - N + 2; b = N - 2; } return [Math.max(1, a), b]; }; [x0, x1] = f(x0, x1); [y0, y1] = f(y0, y1); }
    return { n: N, x0, y0, x1, y1 };
  };

  // Камни кладут руками, поэтому каждый стоит чуть-чуть мимо пункта. Сдвиг зависит от места и не меняется.
  const hash = (p, k) => { const v = Math.sin((p.charCodeAt(0) * 12.9898 + p.charCodeAt(1) * 78.233) * (k + 1)) * 43758.5453; return v - Math.floor(v); };
  const ease = t => 1 - (1 - t) ** 3;

  class BoardView {
    // host: элемент, в который встанет доска. Размер берётся от него.
    constructor(host, opt = {}) {
      this.host = host; this.opt = opt; this.pad = opt.pad ?? 48; // холст шире доски, чтобы тень и летящие камни не обрезались
      this.view = { n: 9, x0: 0, y0: 0, x1: 8, y1: 8 };
      this.stones = new Map(); this.mk = []; this.terr = null; this.gh = null; this.last = null; this.anim = [];
      this.base = document.createElement('canvas'); this.top = document.createElement('canvas');
      this.base.className = 'bv-base'; this.top.className = 'bv-top'; host.classList.add('bv'); host.append(this.base, this.top);
      this.ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (w !== this.sw || h !== this.sh) this.resize(true); }); this.ro.observe(host);
      this.off = [T.on('set:board', () => this.paint()), T.on('set:stones', () => this.draw()), T.on('set:coords', () => this.resize()), T.on('theme', () => this.draw())];
      this.resize();
    }
    destroy() { this.ro.disconnect(); this.off.forEach(f => f()); cancelAnimationFrame(this.raf); clearTimeout(this.late); this.base.remove(); this.top.remove(); this.host.classList.remove('bv'); }
    get board() { return T.boards.get(this.opt.board || T.state.set.board); }
    get skin() { return T.stones.get(this.opt.stones || T.state.set.stones); }

    setView(v) { this.view = { ...v }; this.resize(); }
    resize(live) {
      const w = this.sw = this.host.clientWidth, h = this.sh = this.host.clientHeight; if (!w || !h) return;
      const v = this.view, d = this.d = dpr(), crd = this.crd = this.opt.coords ?? T.state.set.coords, m = crd ? 1.06 : .74, k = v.x1 - v.x0 + m * 2, j = v.y1 - v.y0 + m * 2, lip = this.opt.flat ? 0 : .036, sh = this.opt.flat ? 0 : .03;
      this.cell = Math.min(w / (k * (1 + sh)), h / (j + k * (lip + sh))); this.bw = k * this.cell; this.bh = j * this.cell; this.lip = lip * this.bw; this.bx = (w - this.bw) / 2; this.by = (h - this.bh - this.lip) / 2; this.m = m * this.cell;
      for (const c of [this.base, this.top]) { c.width = Math.round((w + this.pad * 2) * d); c.height = Math.round((h + this.pad * 2) * d); c.style.cssText = `left:${-this.pad}px;top:${-this.pad}px;width:${w + this.pad * 2}px;height:${h + this.pad * 2}px`; }
      clearTimeout(this.late); if (live && this.tex) { this.late = setTimeout(() => { this.tex = null; this.paint(); }, 160); this.paint(true); } else this.paint(); // пока окно тянут, дерево не пересчитываем
    }
    project(p) { const [x, y] = typeof p === 'string' ? T.xy(p) : p; return { x: this.bx + this.m + (x - this.view.x0) * this.cell, y: this.by + this.m + (y - this.view.y0) * this.cell, r: this.cell * .48 }; }
    seat(p) { const q = this.project(p); return { x: q.x + (hash(p, 0) - .5) * this.cell * .05, y: q.y + (hash(p, 1) - .5) * this.cell * .05, r: q.r }; }
    pick(cx, cy) { // координаты окна → пункт или null
      const b = this.host.getBoundingClientRect(), k = b.width / this.host.clientWidth || 1, v = this.view;
      const x = Math.round(((cx - b.left) / k - this.bx - this.m) / this.cell) + v.x0, y = Math.round(((cy - b.top) / k - this.by - this.m) / this.cell) + v.y0;
      return x < v.x0 || y < v.y0 || x > v.x1 || y > v.y1 ? null : T.pt(x, y);
    }

    paint(stretch) { // тело доски и линии
      if (!this.cell) return; const g = this.base.getContext('2d'), v = this.view, B = this.board, c = this.cell, d = this.d, { bx, by, bw, bh, lip } = this, rad = Math.min(9, c * .14), flat = this.opt.flat;
      if (!stretch || !this.tex) this.tex = T.matter.wood(B, bw, bh, lip, c, d); g.setTransform(d, 0, 0, d, this.pad * d, this.pad * d); g.clearRect(-this.pad, -this.pad, 1e4, 1e4);
      if (!flat) for (const [dx, dy, bl, a] of [[.004, .006, .01, .34], [.012, .02, .03, .24], [.02, .034, .07, .2]]) { g.save(); g.shadowColor = `rgba(24,14,34,${a})`; g.shadowBlur = bl * bw * d; g.shadowOffsetX = dx * bw * d; g.shadowOffsetY = dy * bw * d; g.fillStyle = B.side; rr(g, bx, by, bw, bh + lip, rad); g.fill(); g.restore(); }
      g.save(); rr(g, bx, by, bw, bh + lip, rad); g.clip(); g.drawImage(this.tex, bx, by, bw, bh + lip);
      // линии по целым точкам экрана, у края доски обрываются, у края кадра идут до конца дерева
      const L = v.x0 === 0 ? 0 : -this.m, R = v.x1 === v.n - 1 ? 0 : this.m, U = v.y0 === 0 ? 0 : -this.m, D = v.y1 === v.n - 1 ? 0 : this.m, ox = bx + this.m, oy = by + this.m, W = (v.x1 - v.x0) * c, H = (v.y1 - v.y0) * c, thin = Math.max(1, Math.round(c * .02 * d)), bold = Math.max(thin + 1, Math.round(c * .036 * d)), snap = (q, w) => (Math.round(q * d - w / 2)) / d;
      const lines = () => { for (let x = v.x0; x <= v.x1; x++) { const w = x === 0 || x === v.n - 1 ? bold : thin, X = snap(ox + (x - v.x0) * c, w); g.fillRect(X, oy + U - (U ? 0 : bold / d / 2), w / d, H + D - U + (U ? 0 : bold / d / 2) + (D ? 0 : bold / d / 2)); } for (let y = v.y0; y <= v.y1; y++) { const w = y === 0 || y === v.n - 1 ? bold : thin, Y = snap(oy + (y - v.y0) * c, w); g.fillRect(ox + L - (L ? 0 : bold / d / 2), Y, W + R - L + (L ? 0 : bold / d / 2) + (R ? 0 : bold / d / 2), w / d); }
        for (const [x, y] of STAR[v.n] || []) if (x >= v.x0 && x <= v.x1 && y >= v.y0 && y <= v.y1) { g.beginPath(); g.arc(ox + (x - v.x0) * c, oy + (y - v.y0) * c, Math.max(2.2, c * .07), 0, 7); g.fill(); } };
      g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.save(); g.translate(1 / d, 1 / d); g.globalAlpha = .2; g.fillStyle = '#fff'; lines(); g.restore(); g.globalAlpha = .94; g.fillStyle = B.line; lines(); g.globalAlpha = 1;
      if (this.crd) { g.font = `700 ${Math.max(10, Math.min(15, c * .27))}px "M PLUS Rounded 1c", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = .72; for (let x = v.x0; x <= v.x1; x++) { g.fillText('ABCDEFGHJKLMNOPQRST'[x], ox + (x - v.x0) * c, by + c * .3); g.fillText('ABCDEFGHJKLMNOPQRST'[x], ox + (x - v.x0) * c, by + bh - c * .3); } for (let y = v.y0; y <= v.y1; y++) { g.fillText(v.n - y, bx + c * .3, oy + (y - v.y0) * c); g.fillText(v.n - y, bx + bw - c * .3, oy + (y - v.y0) * c); } g.globalAlpha = 1; }
      g.restore();
      if (!flat) { // снятая фаска: светлое ребро сверху и слева, тень под передним ребром
        const e = Math.max(1, bw * .0016); g.save(); rr(g, bx, by, bw, bh + lip, rad); g.clip(); g.lineWidth = e * 2; const q = g.createLinearGradient(bx, by, bx + bw, by + bh); q.addColorStop(0, 'rgba(255,250,235,.75)'); q.addColorStop(.5, 'rgba(255,250,235,.28)'); q.addColorStop(1, 'rgba(255,250,235,.1)'); g.strokeStyle = q; rr(g, bx, by, bw, bh + lip, rad); g.stroke();
        g.fillStyle = 'rgba(255,248,228,.55)'; g.fillRect(bx, by + bh - e, bw, e); const s = g.createLinearGradient(0, by + bh, 0, by + bh + lip); s.addColorStop(0, 'rgba(30,12,4,.3)'); s.addColorStop(.25, 'rgba(30,12,4,.04)'); s.addColorStop(1, 'rgba(30,12,4,.22)'); g.fillStyle = s; g.fillRect(bx, by + bh, bw, lip); g.restore(); }
      this.draw();
    }

    // ---- камни ----
    setStones(b, w) { this.anim.forEach(a => a.done()); this.anim = []; this.stones = new Map([...b.map(p => [p, 'B']), ...w.map(p => [p, 'W'])]); this.last = null; this.draw(); }
    // from: откуда летит камень (точка внутри host). Без него камень падает из руки прямо на пункт.
    place(p, c, { last = true, from } = {}) { this.gh = null; if (last) this.last = p; this.stones.set(p, c); const ms = from ? 380 : 170, calm = T.calm.matches; calm ? T.clack() : setTimeout(() => T.clack(), ms * .86); return this.play({ p, kind: 'in', ms, from, bump: 130 }); }
    // to: куда улетают снятые камни. Без него поднимаются и исчезают.
    remove(ps, { to } = {}) { const gone = ps.map(p => [p, this.stones.get(p)]).filter(x => x[1]); ps.forEach(p => this.stones.delete(p)); if (ps.includes(this.last)) this.last = null; const lag = Math.min(45, 320 / Math.max(1, gone.length)); return this.play({ kind: 'out', gone, to, lag, one: to ? 420 : 240, ms: (to ? 420 : 240) + lag * (gone.length - 1) }); }
    marks(l) { this.mk = l || []; this.draw(); }
    territory(t) { this.terr = t; this.draw(); }
    ghost(p, c) { const k = p ? p + c : null; if (k === (this.gh && this.gh.p + this.gh.c)) return; this.gh = p ? { p, c } : null; this.draw(); }
    play(a) {
      if (T.calm.matches || !this.cell) { this.draw(); return Promise.resolve(); }
      return new Promise(res => { let said = false; a.done = () => { if (!said) { said = true; res(); } }; a.t0 = performance.now(); a.end = a.ms + (a.bump || 0); this.anim.push(a); const tick = () => { const now = performance.now(); this.anim = this.anim.filter(x => { const t = now - x.t0; if (t >= x.ms) x.done(); return t < x.end; }); this.draw(now); if (this.anim.length) this.raf = requestAnimationFrame(tick); }; cancelAnimationFrame(this.raf); tick(); setTimeout(() => { if (this.anim.includes(a)) { this.anim = this.anim.filter(x => x !== a); a.done(); this.draw(); } }, a.end + 120); });
    }
    body(g, q, p, c, lift = 0, alpha = 1) { const d = this.d, k = Math.floor(hash(p, 2) * 6), s = T.matter.stone(this.skin, c, Math.round(q.r * d), k, this.board.face), z = s.width / d * (1 + lift * .16); g.globalAlpha = alpha; g.drawImage(s, q.x - z / 2, q.y - z / 2 - lift * q.r * .4, z, z); g.globalAlpha = 1; }
    draw(now = performance.now()) {
      if (!this.cell) return; const g = this.top.getContext('2d'), c = this.cell, css = getComputedStyle(this.host), accent = css.getPropertyValue('--accent').trim() || '#f2603c', M = T.matter, tint = this.board.shade || '40,18,4';
      g.setTransform(this.d, 0, 0, this.d, this.pad * this.d, this.pad * this.d); g.clearRect(-this.pad, -this.pad, 1e4, 1e4); const vis = p => { const [x, y] = T.xy(p), v = this.view; return x >= v.x0 && x <= v.x1 && y >= v.y0 && y <= v.y1; };
      if (this.terr) for (const [who, l] of Object.entries(this.terr)) for (const p of l) if (vis(p) && !this.stones.has(p)) { const q = this.project(p), z = c * .3; g.save(); g.shadowColor = `rgba(${tint},.35)`; g.shadowBlur = c * .06 * this.d; g.shadowOffsetY = c * .03 * this.d; g.fillStyle = who === 'B' ? '#20243a' : '#fffdf6'; rr(g, q.x - z / 2, q.y - z / 2, z, z, z * .3); g.fill(); g.restore(); }
      const ent = new Map(), fly = []; for (const a of this.anim) if (a.kind === 'in') ent.set(a.p, a);
      const nudge = (p, q) => { for (const a of ent.values()) { const t = (now - a.t0 - a.ms) / a.bump; if (t <= 0 || t >= 1 || a.p === p) continue; const [x, y] = T.xy(p), [u, v] = T.xy(a.p), X = x - u, Y = y - v; if (Math.abs(X) + Math.abs(Y) === 1) { const k = Math.sin(t * Math.PI) * c * .018; q.x += X * k; q.y += Y * k; } } return q; };
      const flat = []; for (const [p, s] of this.stones) { if (!vis(p)) continue; const a = ent.get(p), t = a ? (now - a.t0) / a.ms : 1; if (t >= 1) { flat.push([nudge(p, this.seat(p)), p, s]); continue; }
        const q = this.seat(p); if (a.from) { const m = ease(Math.min(1, t / .72)); q.x = a.from.x + (q.x - a.from.x) * m; q.y = a.from.y + (q.y - a.from.y) * m; fly.push([q, p, s, t < .72 ? 1 : 1 - ((t - .72) / .28) ** 2, Math.min(1, t * 6)]); } else fly.push([q, p, s, .75 * (1 - t * t), Math.min(1, .55 + t * 2)]); }
      for (const a of this.anim) if (a.kind === 'out') a.gone.forEach(([p, s], i) => { const t = Math.min(1, Math.max(0, (now - a.t0 - i * a.lag) / a.one)); if (t >= 1 || !vis(p)) return; const q = this.seat(p); if (!t) return flat.push([q, p, s]); if (a.to) { const m = t * t * (3 - 2 * t); q.x += (a.to.x - q.x) * m; q.y += (a.to.y - q.y) * m; q.r *= 1 - .35 * m; } fly.push([q, p, s, Math.min(1, t * 3), a.to ? Math.min(1, (1 - t) * 5) : 1 - t]); });
      const gh = this.gh && !this.stones.has(this.gh.p) && vis(this.gh.p) ? this.gh : null; if (gh) { const q = this.project(gh.p); M.shadow(g, q.x, q.y, q.r, .22, tint, .7); }
      for (const [q] of flat) M.shadow(g, q.x, q.y, q.r, 0, tint); for (const [q, p, s] of flat) this.body(g, q, p, s); if (gh) this.body(g, this.project(gh.p), gh.p, gh.c, .22, .72);
      // Метка ровно одного цвета с темой, но жёлтый и оранжевый не видны на белом камне и светлом дереве: там берём тёмную пару из темы.
      const lum = x => { const [a, b, e] = x[0] === '#' ? M.rgb(x) : (x.match(/[\d.]+/g) || [0, 0, 0]).map(v => v / 255); return .3 * a + .59 * b + .11 * e; }, pale = lum(accent) > .6, deep = css.getPropertyValue('--accent-ink').trim() || accent, hue = p => pale && this.stones.get(p) !== 'B' && (this.stones.has(p) || lum(this.board.face) > .45) ? deep : accent;
      const ink = p => this.stones.get(p) === 'B' ? '#fff' : this.stones.has(p) ? '#20243a' : this.board.line, landed = p => !ent.has(p) || now - ent.get(p).t0 >= ent.get(p).ms;
      if (this.last && this.stones.has(this.last) && vis(this.last) && landed(this.last) && !this.mk.some(m => m.p === this.last)) { const q = this.seat(this.last); g.strokeStyle = hue(this.last); g.lineWidth = Math.max(2, c * .06); g.beginPath(); g.arc(q.x, q.y, q.r * .42, 0, 7); g.stroke(); }
      for (const m of this.mk) { if (!vis(m.p)) continue; const on = this.stones.has(m.p) && landed(m.p), q = on ? this.seat(m.p) : this.project(m.p), r = q.r; g.lineWidth = Math.max(2, c * .07); g.strokeStyle = g.fillStyle = m.color || ink(m.p);
        if (m.kind === 'text') { if (!on) { const f = M.rgb(this.board.face).map(x => Math.round(x * 255)).join(), z = g.createRadialGradient(q.x, q.y, r * .5, q.x, q.y, r * .9); z.addColorStop(0, `rgba(${f},.96)`); z.addColorStop(1, `rgba(${f},0)`); g.fillStyle = z; g.beginPath(); g.arc(q.x, q.y, r * .9, 0, 7); g.fill(); g.fillStyle = this.board.line; } g.font = `800 ${c * (String(m.text).length > 1 ? .4 : .5)}px "M PLUS Rounded 1c", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.text, q.x, q.y + c * .02); }
        else if (m.kind === 'dot') { g.beginPath(); g.arc(q.x, q.y, r * (on ? .26 : .22), 0, 7); if (!on) { g.fillStyle = this.board.face; g.strokeStyle = hue(m.p); g.lineWidth = Math.max(2.5, c * .06); } g.fill(); if (!on) g.stroke(); }
        else if (m.kind === 'last') { g.strokeStyle = hue(m.p); g.lineWidth = Math.max(2, c * .06); g.beginPath(); g.arc(q.x, q.y, r * .42, 0, 7); g.stroke(); }
        else if (m.kind === 'ring') { g.strokeStyle = hue(m.p); g.lineWidth = Math.max(3, c * .08); g.beginPath(); g.arc(q.x, q.y, r * .72, 0, 7); g.globalAlpha = .2; g.fillStyle = accent; g.fill(); g.globalAlpha = 1; g.stroke(); }
        else if (m.kind === 'good') { g.fillStyle = '#1f9d6b'; g.beginPath(); g.arc(q.x, q.y, r * .5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x - r * .22, q.y); g.lineTo(q.x - r * .05, q.y + r * .18); g.lineTo(q.x + r * .24, q.y - r * .18); g.stroke(); }
        else if (m.kind === 'x') { const z = r * .34; g.lineCap = 'round'; for (const [col, w] of [['rgba(255,255,255,.75)', .17], ['#d8344f', .1]]) { g.strokeStyle = col; g.lineWidth = Math.max(3, c * w); g.beginPath(); g.moveTo(q.x - z, q.y - z); g.lineTo(q.x + z, q.y + z); g.moveTo(q.x + z, q.y - z); g.lineTo(q.x - z, q.y + z); g.stroke(); } } }
      for (const [q, , , l, a] of fly) M.shadow(g, q.x, q.y, q.r, l, tint, a); for (const [q, p, s, l, a] of fly) this.body(g, q, p, s, l, a);
    }
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  T.BoardView = BoardView;

  // Маленькая доска для карточек: только форма, без дерева.
  T.mini = (d, { size = 96 } = {}) => {
    const v = T.crop(d), k = v.x1 - v.x0 + 1, c = 100 / (k + .4), at = i => (i + .7) * c, X = p => T.xy(p)[0] - v.x0, Y = p => T.xy(p)[1] - v.y0, out = [];
    const a = v.x0 ? 0 : at(0), b = v.x1 < v.n - 1 ? 100 : at(k - 1), u = v.y0 ? 0 : at(0), z = v.y1 < v.n - 1 ? 100 : at(v.y1 - v.y0);
    for (let i = 0; i < k; i++) out.push(`M${at(i).toFixed(1)} ${u.toFixed(1)}V${z.toFixed(1)}M${a.toFixed(1)} ${at(i).toFixed(1)}H${b.toFixed(1)}`);
    const s = (p, w) => `<circle cx="${at(X(p)).toFixed(1)}" cy="${at(Y(p)).toFixed(1)}" r="${(c * .46).toFixed(1)}" class="${w}"/>`;
    return `<svg class="mini" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${out.join('')}"/>${d.b.map(p => s(p, 'b')).join('')}${d.w.map(p => s(p, 'w')).join('')}</svg>`;
  };
})();
