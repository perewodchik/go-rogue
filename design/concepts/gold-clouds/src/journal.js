// Дневник путника: складной альбом-гармошка (орихон).
// openJournal(root, { data, state, onClose, onReplay, onKnots, figure?, at? }) -> { el, close }
//   figure(имя жителя) -> canvas | null, готовая: figureFrom(W.atlas, LIFE)
//   at: { note: 'название' } или { section: 'road' | 'notes' | 'life' | 'knots' }
// onReplay и onKnots зовутся после того, как альбом закрылся; onClose в этом случае не зовётся.
const INK = '#2b211c', PAPER = '#f0e4c6', SHU = '#c14a30';
const ABC = 'abcdefghijklmnopqrs';

// Уроки по местам и партия, которая идёт следом. Порядок как на дороге.
const ROAD = [
  ['Почтовая станция', '0.01', '0.08', [['mika', 'Микой']]], ['Двор у колодца', '0.09', '0.14'], ['Мельница', '0.15', '0.18', [['nao1', 'Нао']]], ['Веранда с видом', '0.19', '0.20', [['goro', 'Горо']]],
  ['Рыбный ряд', '1.01', '1.07'], ['Двор столяра', '1.08', '1.12', [['toma', 'Томой']]], ['Мастерская дарум', '1.13', '1.18'], ['Помост борцов', '1.19', '1.23', [['nao2', 'Нао']]], ['Баня', '1.24', '1.26', [['fumi', 'Фуми']]],
];
const OF = { 'Мика': 'Мики', 'Тома': 'Томы', 'Чжэн': 'Чжэна', 'Кэй': 'Кэя', 'Виктор': 'Виктора', 'Сидзука': 'Сидзуки' };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };

// ---- печатная диаграмма: тушь на бумаге, как в старых сборниках ----
export function miniBoard(d, px = 300) {
  const P = s => [ABC.indexOf(s[0]), ABC.indexOf(s[1])], n = d.n || 0, N = n || 19;
  const lab = (d.l || []).map(s => { const [p, t] = s.split(':'); return [...P(p), t]; }), mv = (d.v || []).map(s => [...P(s.slice(1)), s[0]]);
  const all = [...(d.b || []), ...(d.w || []), ...(d.m || [])].map(P).concat(mv, lab); let x0 = 0, y0 = 0, x1 = N - 1, y1 = N - 1;
  if (!(n && n <= 9) && all.length) { // большая доска: только нужный угол, край показан, если он рядом
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]), fit = (a, b) => { a--; b++; while (b - a < 4) { b++; if (b - a < 4) a--; } if (n) { if (a < 2) a = 0; if (b > N - 3) b = N - 1; } return [Math.max(0, a), Math.min(N - 1, b)]; };
    [x0, x1] = fit(Math.min(...xs), Math.max(...xs)); [y0, y1] = fit(Math.min(...ys), Math.max(...ys));
  }
  const L = n && x0 === 0, R = n && x1 === n - 1, U = n && y0 === 0, D = n && y1 === n - 1, k = Math.min(px / (x1 - x0 + 1.16), 40), w = k * (x1 - x0 + 1.16), h = k * (y1 - y0 + 1.16);
  const cv = document.createElement('canvas'), dpr = Math.max(2, Math.min(3, globalThis.devicePixelRatio || 1)); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const c = cv.getContext('2d'); c.scale(dpr, dpr); const X = x => (x - x0 + .58) * k, Y = y => (y - y0 + .58) * k, sg = (a, b, e, f) => { c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); };
  c.strokeStyle = INK; const thin = Math.max(.7, k * .03), bold = Math.max(1.6, k * .075), lo = .56 * k;
  for (let x = x0; x <= x1; x++) { c.lineWidth = (L && x === x0) || (R && x === x1) ? bold : thin; sg(X(x), Y(y0) - (U ? bold / 2 : lo), X(x), Y(y1) + (D ? bold / 2 : lo)); }
  for (let y = y0; y <= y1; y++) { c.lineWidth = (U && y === y0) || (D && y === y1) ? bold : thin; sg(X(x0) - (L ? bold / 2 : lo), Y(y), X(x1) + (R ? bold / 2 : lo), Y(y)); }
  const star = N === 19 ? [3, 9, 15] : N === 13 ? [3, 6, 9] : N === 9 ? [2, 4, 6] : []; c.fillStyle = INK; if (n) for (const x of star) for (const y of star) if (x >= x0 && x <= x1 && y >= y0 && y <= y1) { c.beginPath(); c.arc(X(x), Y(y), Math.max(1.4, k * .075), 0, 7); c.fill(); }
  const on = new Map(), stone = (x, y, b) => { on.set(x + ',' + y, b); c.beginPath(); c.arc(X(x), Y(y), k * .465, 0, 7); c.fillStyle = b ? INK : '#fdf9ee'; c.fill(); c.lineWidth = Math.max(.9, k * .045); c.strokeStyle = INK; c.stroke(); };
  const word = (t, x, y, col, s = .6) => { c.fillStyle = col; c.font = `700 ${k * s}px Alegreya, serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(t); c.fillText(t, X(x), Y(y) + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  (d.b || []).map(P).forEach(([x, y]) => stone(x, y, true)); (d.w || []).map(P).forEach(([x, y]) => stone(x, y, false));
  const again = []; mv.forEach(([x, y, col], i) => { if (x < 0 || y < 0) return; const key = x + ',' + y, was = mv.slice(0, i).findIndex(m => m[0] === x && m[1] === y); if (was >= 0) { again.push(`${i + 1} на месте ${was + 1}`); return; } stone(x, y, col === 'B'); word(String(i + 1), x, y, col === 'B' ? '#fdf9ee' : INK, i > 8 ? .52 : .64); });
  for (const s of d.m || []) { const [x, y] = P(s), b = on.get(x + ',' + y); c.strokeStyle = b === true ? '#fdf9ee' : SHU; c.lineWidth = Math.max(1.2, k * .07); c.beginPath(); c.arc(X(x), Y(y), k * .2, 0, 7); c.stroke(); }
  for (const [x, y, t] of lab) { const b = on.get(x + ',' + y); if (b === undefined) { c.fillStyle = PAPER; c.beginPath(); c.arc(X(x), Y(y), k * .36, 0, 7); c.fill(); } word(t, x, y, b === true ? '#fdf9ee' : INK, .7); }
  cv.dataset.again = again.join(', '); return cv;
}

// ---- фигурка жителя из общего листа рисунков ----
export function figureFrom(atlas, LIFE) {
  const who = Object.fromEntries(LIFE.map(l => [l[4], l[1]]));
  return name => {
    const k = who[name], r = atlas.rect[k], cv = document.createElement('canvas'), c = cv.getContext('2d'), W = atlas.canvas.width, H = atlas.canvas.height; if (!k) return null;
    if (r) { const w = Math.round(r[2] * W), h = Math.round(r[3] * H), x = Math.round(r[0] * W), y = Math.round((1 - r[1]) * H - h); cv.width = w; cv.height = h; c.drawImage(atlas.canvas, x, y, w, h, 0, 0, w, h); return cv; }
    cv.width = 180; cv.height = 312; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; const p = (d, f) => { const q = new Path2D(d); if (f) { c.fillStyle = f; c.fill(q); } c.stroke(q); };
    if (k === 'boat') { p('M52 236 Q90 176 132 236Z', '#c2a263'); p('M8 228 Q90 262 174 220 L156 276 Q90 290 30 276Z', '#a87845'); p('M4 292 q22 -12 44 0 t44 0 t44 0 t40 0'); } else if (k === 'kite') { p('M40 60 L140 48 L146 184 L46 194Z', SHU); p('M94 86 a30 30 0 1 0 .1 0Z', '#f3ecdd'); p('M66 194 q-14 46 6 100 M122 188 q16 48 -2 100'); } else return null; return cv;
  };
}

function washi() { // бумага с волокнами, один раз на всё время
  if (washi.url) return washi.url; const s = 512, cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d'); c.fillStyle = PAPER; c.fillRect(0, 0, s, s); let q = 11; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, R = 40 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R), k = r() < .5 ? '255,250,232' : '196,170,118'; g.addColorStop(0, `rgba(${k},.13)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; for (const a of [-s, 0, s]) for (const b of [-s, 0, s]) { c.save(); c.translate(a, b); c.fillRect(x - R, y - R, 2 * R, 2 * R); c.restore(); } }
  for (let i = 0; i < 420; i++) { const x = r() * s, y = r() * s, a = r() * 6.3, l = 8 + r() * 34, b = (r() - .5) * 22; c.strokeStyle = r() < .6 ? `rgba(255,252,240,${.25 + r() * .3})` : `rgba(122,92,56,${.07 + r() * .13})`; c.lineWidth = .4 + r() * .7; for (const u of [-s, 0, s]) for (const v of [-s, 0, s]) { if (x + u < -50 || x + u > s + 50 || y + v < -50 || y + v > s + 50) continue; c.beginPath(); c.moveTo(x + u, y + v); c.quadraticCurveTo(x + u + Math.cos(a) * l * .5 - Math.sin(a) * b, y + v + Math.sin(a) * l * .5 + Math.cos(a) * b, x + u + Math.cos(a) * l, y + v + Math.sin(a) * l); c.stroke(); } }
  return washi.url = `url(${cv.toDataURL('image/jpeg', .88)})`;
}
const SEAL = `<svg class="jr-seal" viewBox="0 0 60 60" aria-hidden="true"><path d="M4 6 L55 3 L57 55 L5 57Z" fill="${SHU}"/><path d="M12 30H48M30 12V48" stroke="#f6ead0" stroke-width="3.4"/><circle cx="21" cy="21" r="7.4" fill="#f6ead0"/><circle cx="39" cy="39" r="7.4" fill="${SHU}" stroke="#f6ead0" stroke-width="3.2"/></svg>`;

function branch(n, w) { // ветка сосны, на ней узелки
  const h = w * .8, cv = document.createElement('canvas'), k = 2; cv.width = w * k; cv.height = h * k; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.scale(k * w / 360, k * w / 360); c.lineJoin = c.lineCap = 'round'; let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  const Y = x => 96 - 34 * Math.sin(x / 360 * 2.6) + 10 * Math.sin(x / 48);
  const tuft = (x, y, s) => { c.strokeStyle = '#3f6d55'; c.lineWidth = 2.2; for (let i = 0; i < 17; i++) { const a = Math.PI + (i / 16) * Math.PI; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * s * (1 + r() * .2), y + Math.sin(a) * s * .8); c.stroke(); } };
  tuft(82, Y(82) - 4, 44); tuft(196, Y(196) - 4, 52); tuft(306, Y(306) - 4, 42);
  for (const [lw, col] of [[15, INK], [9.5, '#7a5238']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-6, Y(-6) + 8); for (let x = 0; x <= 344; x += 12) c.lineTo(x, Y(x)); c.stroke(); }
  const m = Math.min(n, 11); for (let i = 0; i < m; i++) { const x = 34 + (i + .5) * (300 / m) + (r() - .5) * 8, y = Y(x) + 2, l = 66 + r() * 54, s = (r() - .5) * 16; c.fillStyle = '#fbf5e4'; c.strokeStyle = INK; c.lineWidth = 2.4; for (const d of [-1, 1]) { const p = new Path2D(`M${x - 5} ${y} L${x + d * 9 - 7 + s} ${y + l * (d > 0 ? 1 : .8)} l14 ${d * 3} L${x + 5} ${y}Z`); c.fill(p); c.stroke(p); } const t = new Path2D(`M${x - 10} ${y - 10} q10 -7 20 0 l2 17 q-12 7 -24 0Z M${x - 9} ${y + 5} L${x + 9} ${y - 7}`); c.fill(t); c.stroke(t); }
  return cv;
}

export function openJournal(root, { data, state, onClose, onReplay, onKnots, figure, at } = {}) {
  const S = { done: {}, notes: [], knots: [], wins: {}, life: [], ...state }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, back = document.activeElement;
  const box = el('div', 'jr'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Дневник путника'); box.tabIndex = -1; const paper = el('style', '', `:where(.jr) .jr-leaf:not(.jr-cover),.jr .jr-slip,.jr .jr-shut{background-image:${washi()}}`); // правилом, а не переменной: иначе каждая створка заново разбирает картинку
  const shut = el('button', 'jr-shut', 'Закрыть'), stage = el('div', 'jr-stage'), strip = el('div', 'jr-strip'), spine = el('div', 'jr-spine'), probe = el('div', 'jr-probe'); shut.type = 'button'; stage.append(strip); box.append(paper, stage, shut, spine, probe); root.append(box);
  let leaves = [], sect = [], v = 3, w = 440, h = 700, first = 0, p = 0, goal = 0, open = calm ? 1 : 0, raf = 0, dead = false, prev = 0;

  // ---- содержание альбома: кирпичики, которые потом раскладываются по створкам ----
  const button = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  function road() {
    const out = [], T = Object.fromEntries(data.lessons.map(l => [l.id, l.t])), ids = data.lessons.map(l => l.id);
    for (const [name, a, b, duels] of ROAD) { const g = el('section', 'jr-place'); g.append(el('h3', '', name)); const ul = el('ul'); for (const id of ids.filter(i => i >= a && i <= b)) { const li = el('li', S.done[id] ? 'done' : ''), row = S.done[id] ? button('jr-row', T[id], () => leave(() => onReplay?.(id))) : el('span', 'jr-row', T[id]); if (S.done[id]) row.setAttribute('aria-label', T[id] + ', открыть снова'); li.append(row); ul.append(li); } g.append(ul); for (const [k, who] of duels || []) { const n = +S.wins[k]?.w || +S.wins[k] || 0; if (n) g.append(el('p', 'jr-duel', `Партии с ${who}: ${n} ${plural(n, 'победа', 'победы', 'побед')}`)); } out.push(g); }
    return out;
  }
  function note(b, inner, tall, share) { // share: какую часть высоты створки может занять диаграмма
    const out = [], head = el('header', 'jr-note'); head.dataset.note = b.t; head.append(el('h3', '', b.t), el('p', 'jr-said', `${b.who}: «${b.note}»`)); out.push(head);
    for (const x of b.parts) { if (typeof x === 'string') { out.push(el('p', '', x)); continue; } const f = el('figure'); let c = miniBoard(x, inner); const ch = parseFloat(c.style.height), lim = tall * share; if (ch > lim) c = miniBoard(x, inner * lim / ch); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Диаграмма. ' + x.t); const cap = [x.t, c.dataset.again].filter(Boolean).join('. '); f.append(c); if (cap) f.append(el('figcaption', '', cap)); out.push(f); }
    const a = el('a', 'jr-src', 'Статья в Sensei’s Library'); a.href = 'https://senseis.xmp.net/?' + b.page; a.target = '_blank'; a.rel = 'noopener'; out.at(-1).append(a); return out;
  }
  function notes(inner, tall) {
    const out = []; for (const t of S.notes) { const b = data.book.find(x => x.t === t); if (b) out.push((b.parts.some(x => typeof x !== 'string') ? [.52, .45, .38, .32, .27] : [.5]).map(k => () => note(b, inner, tall, k))); }
    const left = {}; let far = 0; for (const [t, who, stage] of data.bookAll) { if (S.notes.includes(t)) continue; if (stage > 1) far++; else left[who] = (left[who] || 0) + 1; }
    const e = el('div', 'jr-gaps'); for (const who of ['Мика', 'Горо', 'Нао', 'Тома', 'Фуми']) if (left[who]) { const g = el('div', 'jr-gap', `У ${OF[who] || who} ещё ${left[who]}`); g.style.setProperty('--n', Math.min(3, left[who])); e.append(g); } if (far) e.append(el('p', 'jr-far', `Дальше по дороге ещё ${far}`)); if (e.childNodes.length) out.push(['jr-gaps', 'jr-gaps jr-tight'].map(k => () => { const g = e.cloneNode(true); g.className = k; return [g]; })); return out;
  }
  function life(inner) {
    const out = [], n = S.life.length, all = data.lessons.length, cols = figure ? 3 : 1; for (let i = 0; i < n; i += cols) { const r = el('div', figure ? 'jr-folk' : 'jr-list'); for (const name of S.life.slice(i, i + cols)) { const f = el('figure', 'jr-one'), c = figure?.(name); if (c) f.append(c); f.append(el('figcaption', '', name)); r.append(f); } out.push(r); }
    out.push(el('p', 'jr-far', n === 0 ? 'На ширме пока пусто. Первый житель придёт после первого урока.' : n < all ? `Придут ещё ${all - n}, по одному за урок.` : 'Все на месте.')); return out;
  }
  function knots(inner) { const n = S.knots.length, d = el('div', 'jr-knots'), c = branch(n, Math.min(inner, 380)); c.setAttribute('aria-hidden', 'true'); d.append(c, el('p', '', n ? `${n} ${plural(n, 'ошибка ждёт', 'ошибки ждут', 'ошибок ждут')} повторения. Решите задачу, и узелок развяжется.` : 'Узелков нет. Сюда привязывают позиции, в которых вы ошиблись.')); if (n) d.append(button('jr-do', 'Развязать', () => leave(() => onKnots?.()))); return [d]; }

  function build(keep) {
    const W = innerWidth, H = innerHeight; v = W >= 1240 ? 3 : W >= 700 ? 2 : 1; w = Math.floor(Math.min(470, (W - (v === 1 ? 24 : 72)) / v)); h = Math.floor(Math.min(H - 176, w * 2.25, 900)); if (H < 620) h = H - 150;
    box.style.setProperty('--w', w + 'px'); box.style.setProperty('--h', h + 'px'); box.style.setProperty('--fs', w >= 430 && h >= 660 ? '19px' : w >= 380 ? '18px' : '17px'); strip.textContent = ''; probe.textContent = ''; leaves = []; sect = [];
    const pad = w < 400 ? 30 : 38, inner = w - pad * 2; box.style.setProperty('--pad', pad + 'px');
    const leaf = cls => { const d = el('section', 'jr-leaf ' + cls), b = el('div', 'jr-in'); d.append(b); leaves.push(d); return b; };
    const cover = leaf('jr-cover'), slip = el('div', 'jr-slip'); slip.append(el('h1', '', 'Дневник путника')); slip.insertAdjacentHTML('beforeend', SEAL); cover.append(slip);
    const done = Object.keys(S.done).filter(k => S.done[k]).length, near = data.bookAll.filter(b => b[2] <= 1).length, nN = S.notes.length;
    for (const [key, title, count, make] of [['road', 'Дорога', `${done} из ${data.lessons.length}`, road], ['notes', 'Записки', nN > near ? nN : `${nN} из ${near}`, notes], ['life', 'Жители', S.life.length, life], ['knots', 'Узелки', S.knots.length, knots]]) {
      const from = leaves.length, pages = [];
      const lay = (blocks, title) => { // разложить кирпичики по створкам; заголовок не отрывается от текста
        const res = []; let b; const fresh = () => { b = el('div', 'jr-in'); probe.append(b); res.push(b); }; fresh(); if (title) b.append(el('h2', '', title)); let has = false;
        for (const x of blocks) { b.append(x); if (b.scrollHeight > h + 1 && has) { x.remove(); const last = b.lastElementChild, head = last?.tagName === 'HEADER' && b.childNodes.length > (title && res.length === 1 ? 2 : 1) ? last : null; fresh(); if (head) b.append(head); b.append(x); } has = true; }
        return res;
      };
      const hole = q => { const z = q.lastElementChild; return z ? Math.max(0, 1 - (z.offsetTop + z.offsetHeight) / (h - pad)) : 1; }, over = q => q.scrollHeight > h + 1;
      const got = make(inner, h - 2 * pad), tasks = Array.isArray(got[0]) ? got : [[() => got]];
      tasks.forEach((vars, n) => { let best = null; for (const f of vars) { const res = lay(f(), n ? '' : title), cost = res.length * 10 + res.slice(0, -1).reduce((a, q) => a + hole(q) * 6, 0) + (res.some(over) ? 50 : 0) + vars.indexOf(f) * .7; if (!best || cost < best.cost) best = { cost, res }; } pages.push(...best.res); });
      pages.forEach((q, i) => { const d = el('section', 'jr-leaf'); d.setAttribute('aria-label', `${title}, створка ${i + 1} из ${pages.length}`); d.append(q); leaves.push(d); }); sect.push({ key, title, count, from, n: pages.length });
    }
    if (leaves.length % 2 === 0) leaf('jr-blank'); leaf('jr-cover jr-back'); probe.textContent = '';
    leaves.forEach((d, i) => { d.classList.add(i % 2 ? 'odd' : 'even'); d.append(d.shade = el('i', 'jr-shade')); d.addEventListener('click', e => { if (moved || e.target.closest('a,button')) return; if (i < first) turn(-1); else if (i >= first + v) turn(1); }); }); strip.append(...leaves);
    spine.textContent = ''; for (const s of sect) { const b = button('jr-go', '', () => go(s.from)); const m = Math.max(2, s.n), W0 = Math.max(56, Math.min(innerWidth < 700 ? 84 : 150, m * 13)); let path = ''; const segs = Array.from({ length: s.n }, (_, i) => { const x = i * W0 / s.n, y = i % 2 ? 4 : 14, X = (i + 1) * W0 / s.n, Y = i % 2 ? 14 : 4; return `<path d="M${x.toFixed(1)} ${y}L${X.toFixed(1)} ${Y}"/>`; }).join(''); b.insertAdjacentHTML('beforeend', `<svg viewBox="-3 0 ${W0 + 6} 18" width="${W0 + 6}" height="18" aria-hidden="true">${segs}</svg>`); const t = el('span', '', s.title); t.append(' ', el('small', '', s.count)); b.append(t); b.setAttribute('aria-label', `${s.title}, ${s.count}`); s.b = b; s.segs = [...b.querySelectorAll('path')]; spine.append(b); }
    first = Math.min(first, top()); if (keep) { const k = leaves.findIndex(d => d.contains(keep) || (keep.dataset?.note && d.querySelector(`[data-note="${CSS.escape(keep.dataset.note)}"]`))); if (k >= 0) first = even(k); } goal = p = first + (v - 1) / 2; mark(); draw();
  }
  const top = () => Math.max(0, leaves.length - (v === 3 ? 4 : v)), even = i => v === 1 ? i : i - i % 2;
  const go = i => { const n = Math.max(0, Math.min(top(), even(i))); if (n !== first) sound?.(); first = n; goal = first + (v - 1) / 2; if (Math.abs(goal - p) > 5) p = goal - Math.sign(goal - p) * 3; mark(); run(); }; // дальний раздел: пролистываем только последние створки
  const turn = d => go(first + d * (v === 1 ? 1 : 2)); let sound = null;
  function mark() { leaves.forEach((d, i) => { const vis = i >= first && i < first + v; d.inert = !vis; d.classList.toggle('far', !vis); }); for (const s of sect) { let any = false; s.segs.forEach((q, i) => { const o = s.from + i >= first && s.from + i < first + v; q.classList.toggle('on', o); any ||= o; }); s.b.classList.toggle('on', any); if (any) s.b.setAttribute('aria-current', 'true'); else s.b.removeAttribute('aria-current'); } }

  // ---- складки: рядом с взглядом альбом почти плоский, дальше сложен в стопку ----
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function draw() {
    const n = leaves.length, ang = i => { const c = (i >> 1) * 2 + .5, d = Math.abs(c - p), t = 8.5 + 74 * sm(v / 2, v / 2 + 2.6, d); return (86 + (t - 86) * open) * Math.PI / 180; };
    const X = [0], Z = [0], A = []; for (let i = 0; i < n; i++) { const a = A[i] = ang(i), s = i % 2 ? 1 : -1; X.push(X[i] + w * Math.cos(a)); Z.push(Z[i] + s * w * Math.sin(a)); }
    const q = p + .5, i0 = Math.max(0, Math.min(n - 1, Math.floor(q))), cx = X[i0] + (X[i0 + 1] - X[i0]) * (q - i0), pair = Math.max(0, Math.min(n - 1, Math.floor(p / 2 + .25) * 2)), cz = Z[pair];
    for (let i = 0; i < n; i++) { const d = leaves[i], x = X[i] - cx, a = A[i] * 180 / Math.PI * (i % 2 ? -1 : 1), off = Math.abs(i - p) > v / 2 + 6 || x > innerWidth * .75 || X[i + 1] - cx < -innerWidth * .75; d.style.visibility = off ? 'hidden' : 'visible'; if (off) continue; d.style.transform = `translate3d(${x.toFixed(2)}px,0,${(Z[i] - cz).toFixed(2)}px) rotateY(${a.toFixed(3)}deg)`; d.shade.style.opacity = (.25 + Math.sin(A[i]) * .675).toFixed(3); }
  }
  function run() { if (calm) { p = goal; draw(); return; } if (!raf) { prev = performance.now(); raf = requestAnimationFrame(step); } }
  function step(t) { raf = 0; if (dead) return; const dt = Math.min(.2, (t - prev) / 1000 || .016); prev = t; if (!grab) p += (goal - p) * (1 - Math.exp(-dt * 8.5)); open += (1 - open) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(goal - p) < .002 && !grab) p = goal; if (open > .999) open = 1; draw(); if (p !== goal || open < 1 || grab) raf = requestAnimationFrame(step); }

  // ---- рука: тянуть, крутить, клавиши ----
  let grab = null, moved = false, wheel = 0, wt = 0;
  stage.addEventListener('pointerdown', e => { if (e.button) return; grab = null; moved = false; const s = { x: e.clientX, p, id: e.pointerId, v: 0, lx: e.clientX, lt: e.timeStamp }; const mv = ev => { if (ev.pointerId !== s.id) return; const dx = ev.clientX - s.x; if (!grab && Math.abs(dx) > 7) { grab = s; moved = true; box.classList.add('drag'); if (!calm) run(); } if (!grab) return; const dt = Math.max(1, ev.timeStamp - s.lt); s.v = .6 * s.v + .4 * (ev.clientX - s.lx) / dt; s.lx = ev.clientX; s.lt = ev.timeStamp; const lo = (v - 1) / 2, hi = top() + lo; let q = s.p - dx / w; if (q < lo) q = lo - (lo - q) * .3; if (q > hi) q = hi + (q - hi) * .3; p = q; if (calm) draw(); };
    const up = ev => { if (ev.pointerId !== s.id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); box.classList.remove('drag'); if (grab) { const stale = ev.timeStamp - s.lt > 90; grab = null; const aim = p - (v - 1) / 2 - (stale ? 0 : s.v * 1.1), st = v === 1 ? 1 : 2; let to = Math.round(aim / st) * st; const was = first; if (to === was && Math.abs(p - (v - 1) / 2 - was) > .28) to = was + Math.sign(p - (v - 1) / 2 - was) * st; first = -1; go(Math.max(0, to)); setTimeout(() => { moved = false; }, 0); } };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  stage.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } else if (e.target === stage || e.target === strip) close(); }, true); stage.addEventListener('dragstart', e => e.preventDefault());
  box.addEventListener('wheel', e => { e.preventDefault(); wheel += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; clearTimeout(wt); wt = setTimeout(() => { wheel = 0; }, 160); if (Math.abs(wheel) > 90) { turn(Math.sign(wheel)); wheel = -Math.sign(wheel) * 160; } }, { passive: false });
  const key = e => { if (dead) return; const k = e.key; e.stopPropagation(); if (k === 'Escape') { e.preventDefault(); close(); } else if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); turn(1); } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); turn(-1); } else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(leaves.length); } else if (k === 'Tab') { const f = [...box.querySelectorAll('button,a')].filter(b => !b.closest('[inert]')); const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length + (i < 0 && e.shiftKey ? 1 : 0)) % f.length]?.focus({ preventScroll: true }); } };
  addEventListener('keydown', key, true); shut.addEventListener('click', () => close());
  let rz = 0; const size = () => { clearTimeout(rz); rz = setTimeout(() => { if (dead) return; const d = leaves[first + (v === 1 || first === 0 ? 0 : 1)] || leaves[first], n = d?.querySelector('[data-note]'); build(n || null); }, 120); }; addEventListener('resize', size);
  function off() { if (dead) return false; dead = true; cancelAnimationFrame(raf); clearTimeout(rz); removeEventListener('keydown', key, true); removeEventListener('resize', size); box.classList.add('out'); setTimeout(() => box.remove(), calm ? 0 : 240); if (back?.isConnected) back.focus?.({ preventScroll: true }); return true; }
  function close() { if (off()) onClose?.(); } function leave(fn) { if (off()) fn(); }

  build(); if (at?.note) { const i = leaves.findIndex(d => d.querySelector(`[data-note="${CSS.escape(at.note)}"]`)); if (i >= 0) go(i); } else if (at?.section) { const s = sect.find(x => x.key === at.section); if (s) go(s.from); } if (at) { p = goal; draw(); }
  document.fonts?.ready.then(() => { if (!dead && !build.done) { build.done = 1; const f = first; build(); first = Math.min(f, top()); goal = p = first + (v - 1) / 2; mark(); draw(); run(); } }); box.focus({ preventScroll: true }); run();
  return { el: box, close, go: turn, set onTurn(f) { sound = f; } };
}

export const JOURNAL_CSS = `
.jr{position:fixed;inset:0;z-index:50;color:#2b211c;font:500 var(--fs,18px)/1.42 Alegreya,Georgia,serif;outline:0;background:rgba(27,20,16,.78);user-select:none;-webkit-user-select:none;animation:jr-in .3s ease-out}
.jr *{box-sizing:border-box}.jr.out{opacity:0;transition:opacity .22s;pointer-events:none}@keyframes jr-in{from{opacity:0}}
.jr button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}
.jr button:focus-visible,.jr a:focus-visible{outline:3px solid #c14a30;outline-offset:3px}
.jr-stage{position:absolute;inset:0;perspective:2600px;perspective-origin:50% 42%;overflow:hidden;touch-action:none;cursor:grab}.jr.drag .jr-stage{cursor:grabbing}
.jr-strip{position:absolute;left:50%;top:calc(50% - 18px);width:0;height:0;transform-style:preserve-3d}
.jr-leaf{position:absolute;left:0;top:calc(var(--h)/-2);width:var(--w);height:var(--h);transform-origin:0 50%;background:#f0e4c6 0 0/512px;backface-visibility:hidden;will-change:transform}
.jr-shade{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:.25;will-change:opacity}
.jr-leaf.even .jr-shade{background:linear-gradient(90deg,rgba(43,33,28,0) 55%,rgba(43,33,28,.14) 90%,rgba(43,33,28,.42)),rgba(43,33,28,.2)}
.jr-leaf.odd .jr-shade{background:linear-gradient(270deg,rgba(255,250,235,0) 60%,rgba(43,33,28,.1) 92%,rgba(43,33,28,.3)),rgba(43,33,28,.02)}
.jr-leaf::after{content:"";position:absolute;inset:0;border:solid rgba(43,33,28,.55);border-width:1.5px 0;pointer-events:none;z-index:3}.jr-leaf.even::after{border-right-width:1px}.jr-leaf.odd::after{border-right-width:1.5px}
.jr-in{position:absolute;inset:0;padding:var(--pad);overflow:hidden}.jr-leaf.far{cursor:pointer}
.jr-probe{position:absolute;left:0;top:0;width:var(--w);height:var(--h);visibility:hidden;pointer-events:none;overflow:hidden}
.jr h1,.jr h2,.jr h3{font-family:Underdog,Georgia,serif;font-weight:400;margin:0;line-height:1.1}.jr h2{font-size:38px;margin:0 0 18px}.jr h3{font-size:25px;margin:0 0 4px}.jr p{margin:0 0 12px}
.jr-cover{background:#22334f repeating-linear-gradient(0deg,rgba(255,255,255,.045) 0 1px,transparent 1px 3px);background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(0,0,0,.13) 0 1px,transparent 1px 3px)}
.jr-cover::after{border:2px solid #141d2e;inset:0}.jr-slip{position:absolute;left:var(--pad);top:var(--pad);width:62%;padding:26px 22px 22px;background:#f0e4c6;border:1.5px solid #2b211c;outline:1.5px solid #d9b45a;outline-offset:4px}.jr-slip h1{font-size:40px;margin-bottom:44px}.jr-seal{width:54px;height:54px;display:block;margin-left:auto}
.jr-place{margin:0 0 20px}.jr ul{list-style:none;margin:0;padding:0}.jr li{position:relative;border-bottom:1px solid rgba(43,33,28,.2)}
.jr-row{display:flex!important;align-items:center;width:100%;min-height:46px;padding:5px 0 5px 36px!important;color:#6b5a49;line-height:1.2}
.jr li::before{content:"";position:absolute;left:5px;top:50%;width:18px;height:18px;margin-top:-9px;border-radius:50%;border:1.6px solid #6b5a49;background:rgba(253,249,238,.55)}
.jr li.done::before{background:#2b211c;border-color:#2b211c}.jr li.done .jr-row{color:#2b211c}.jr li.done .jr-row:hover{color:#a93b23}.jr li.done:hover::before{background:#c14a30;border-color:#c14a30}
.jr-in>:last-child{margin-bottom:0}.jr-duel{margin:10px 0 0!important;font-weight:700}
.jr-note h3{font-size:30px;margin-bottom:10px}.jr-said{color:#5f4e3f;margin-bottom:16px!important}.jr figure{margin:4px 0 14px}.jr figure canvas{display:block;margin:0 auto 8px}.jr figcaption{font-size:17px;line-height:1.3;text-align:center;text-wrap:balance}
.jr-src{display:block;width:max-content;margin-top:4px;padding:10px 0;font-size:17px;color:#6b5a49}
.jr-gap{display:grid;place-items:center;min-height:82px;margin:0 0 20px;color:#5f4e3f;font-size:20px;--c:rgba(43,33,28,.5);background:linear-gradient(var(--c),var(--c)) 0 0/22px 1.5px,linear-gradient(var(--c),var(--c)) 0 0/1.5px 22px,linear-gradient(var(--c),var(--c)) 100% 0/22px 1.5px,linear-gradient(var(--c),var(--c)) 100% 0/1.5px 22px,linear-gradient(var(--c),var(--c)) 0 100%/22px 1.5px,linear-gradient(var(--c),var(--c)) 0 100%/1.5px 22px,linear-gradient(var(--c),var(--c)) 100% 100%/22px 1.5px,linear-gradient(var(--c),var(--c)) 100% 100%/1.5px 22px,rgba(122,92,56,.08);background-repeat:no-repeat}
.jr-tight .jr-gap{min-height:60px;margin-bottom:12px}.jr-far{color:#5f4e3f}
.jr-folk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}.jr-one{margin:0!important;text-align:center}.jr-one canvas{height:104px;width:auto;margin:0 auto 2px!important}.jr-one figcaption{line-height:1.15}.jr-list .jr-one{text-align:left;padding:9px 0;border-bottom:1px solid rgba(43,33,28,.2)}.jr-list .jr-one figcaption{font-size:19px}
.jr-knots canvas{display:block;margin:6px auto 18px}.jr-knots p{font-size:19px;margin-bottom:20px}
.jr .jr-do{min-height:54px;padding:10px 30px 12px;font:400 24px/1.1 Underdog,Georgia,serif;color:#fbf3df;background:#c14a30;clip-path:polygon(0 6%,2% 0,99% 3%,100% 96%,97% 100%,1% 97%)}.jr .jr-do:hover{background:#a93b23}.jr .jr-do:focus-visible{outline-offset:-6px;outline-color:#fbf3df}
.jr-shut{position:absolute!important;right:22px;top:14px;z-index:6;min-height:46px;padding:8px 20px 10px!important;font:400 21px/1.1 Underdog,Georgia,serif!important;background-color:#f0e4c6!important;border:1.5px solid #2b211c!important}.jr-shut:hover{color:#a93b23!important}
.jr-spine{position:absolute;left:0;right:0;bottom:10px;z-index:6;display:flex;justify-content:center;gap:clamp(8px,3vw,44px);color:#f0e4c6;padding:0 12px}
.jr-spine .jr-go{min-height:60px;min-width:44px;padding:6px 8px 4px;text-align:center;font:400 21px/1.15 Underdog,Georgia,serif;opacity:1;color:#d8c9a8}.jr-spine small{font:500 17px/1 Alegreya,Georgia,serif}.jr-go svg{display:block;margin:0 auto 3px;overflow:visible}.jr-go path{stroke:#b5a481;stroke-width:2.2;stroke-linecap:round;fill:none}.jr-go path.on{stroke:#e2694b;stroke-width:4.6}.jr-go.on,.jr-go:hover{color:#fbf3df!important}
.jr-spine .jr-go:focus-visible{outline-color:#f0e4c6}.jr-shut:focus-visible{outline-color:#e2694b!important}
@media(max-width:699px){.jr-spine small{display:none}.jr-spine .jr-go{font-size:18px}.jr h2{font-size:32px}.jr-slip h1{font-size:33px}}
@media(prefers-reduced-motion:reduce){.jr{animation:none}.jr.out{transition:none}}
`;
