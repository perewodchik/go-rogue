// Стол: место, где играют. Помнит позицию сам, а сцена её только показывает.
// Поэтому окно с доской можно заменить посреди партии, и ничего не потеряется.
(() => {
  const T = window.Tropa, { $, $$, esc, el, t } = T, { Board, B, W } = window.Go, C = { B, W };
  T.boardFrom = d => { const b = new Board(d.n || 19); d.b.forEach(p => { b.a[b.i(...T.xy(p))] = B; }); d.w.forEach(p => { b.a[b.i(...T.xy(p))] = W; }); return b; };
  const on = (b, p) => b.i(...T.xy(p)), nm = (b, i) => T.pt(...b.xy(i));

  class Table {
    constructor(host, still) { this.host = host; this.still = still; this.st = new Map(); this.mk = []; this.terr = null; this.view = { n: 9, x0: 0, y0: 0, x1: 8, y1: 8 }; this.turn = null; this.cur = null; host.tabIndex = 0; host.setAttribute('role', 'application'); host.setAttribute('aria-label', t('Доска. Стрелки двигают метку, Enter ставит камень'));
      host.onpointermove = e => { if (this.turn && e.pointerType === 'mouse') this.s.ghost(this.free(this.s.pick(e.clientX, e.clientY)), this.turn); }; host.onpointerleave = () => this.s.ghost(null);
      host.onclick = e => { const p = this.s.pick(e.clientX, e.clientY); if (p) this.tap(p); };
      host.onkeydown = e => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], v = this.view; if (m) { e.preventDefault(); const [x, y] = this.cur ? T.xy(this.cur) : [(v.x0 + v.x1) >> 1, (v.y0 + v.y1) >> 1]; this.cur = T.pt(Math.min(v.x1, Math.max(v.x0, x + m[0])), Math.min(v.y1, Math.max(v.y0, y + m[1]))); this.s.ghost(this.cur, this.turn || 'B'); } else if (e.key === 'Enter' && this.cur) { e.preventDefault(); this.tap(this.cur); } };
      this.off = [T.on('set:scene', () => this.mount())]; }
    free(p) { return p && !this.st.has(p) ? p : null; }
    mount(id) { // поставить или заменить сцену
      if (id) this.home = id; const want = T.state.set.scene === 'auto' ? this.home || 'plain' : T.state.set.scene; this.s?.destroy();
      const def = T.scenes.get(want), last = this.last; this.s = def.mount(this.host, { still: this.still }); this.s.setView(this.view); this.sync(); this.cups(); this.last = last; T.emit('scene', def); return this;
    }
    sync() { const b = [], w = []; this.st.forEach((c, p) => (c === 'B' ? b : w).push(p)); this.s.setStones(b, w); this.ring = this.lastP && this.st.has(this.lastP) ? this.lastP : null; this.paint(); this.s.territory(this.terr); }
    paint() { this.s.marks(this.ring && !this.mk.some(m => m.p === this.ring) ? [...this.mk, { p: this.ring, kind: 'last' }] : this.mk); } // сцена новая, а кольцо последнего хода то же
    setView(v) { this.view = v; this.s.setView(v); }
    lay(d) { this.board = T.boardFrom(d); this.st = new Map([...d.b.map(p => [p, 'B']), ...d.w.map(p => [p, 'W'])]); this.terr = d.land ? landOf(this.board) : null; this.lastP = null; this.mk = T.marksOf(d); this.setView(T.crop(d)); this.sync(); }
    fromBoard(b, last = null) { this.board = b; this.lastP = last; this.st = new Map(b.points().filter(i => b.a[i]).map(i => [nm(b, i), b.a[i] === B ? 'B' : 'W'])); this.terr = null; this.mk = []; this.sync(); this.cups(); }
    marks(l) { this.mk = l; this.paint(); } territory(x) { this.terr = x; this.s.territory(x); }
    async put(p, c) { // ход по правилам. −1, если нельзя
      const b = this.board, was = b.a.slice(), i = on(b, p); if (b.play(i, C[c]) < 0) return -1;
      const gone = []; was.forEach((v, q) => { if (v && v < 3 && !b.a[q]) gone.push(nm(b, q)); });
      this.st.set(p, c); this.lastP = p; this.ring = null; await this.s.place(p, c); if (gone.length) { gone.forEach(q => this.st.delete(q)); await this.s.remove(gone); this.cups(); } return gone.length;
    }
    async lift(ps) { ps.forEach(p => { this.st.delete(p); this.board.a[on(this.board, p)] = 0; }); await this.s.remove(ps); }
    seats(me) { this.me = me; this.cups(); } // чаши игроков у доски, если сцена их умеет
    cups() { if (this.me) this.s.bowls?.({ me: this.me, foe: this.me === 'B' ? 'W' : 'B', cap: { B: this.board?.cap[B] || 0, W: this.board?.cap[W] || 0 } }); }
    ask(turn) { this.turn = turn; const a = document.activeElement; if (!a || a === document.body) this.host.focus({ preventScroll: true }); return new Promise(r => { this.wait = r; }); }
    tap(p) { if (this.wait) { const f = this.wait; this.wait = null; this.turn = null; this.s.ghost(null); f(p); } }
    cancel() { const f = this.wait; this.wait = null; this.turn = null; f?.(null); }
    destroy() { this.cancel(); this.off.forEach(f => f()); this.s?.destroy(); }
  }
  T.Table = Table;
  // Территория для диаграмм урока: пустые места, которые окружил один цвет. Открытое поле вокруг не считаем.
  const landOf = b => { const own = b.area(), r = { B: [], W: [] }, seen = new Set(); for (const p of b.points()) { if (b.a[p] || seen.has(p) || !own[p]) continue; const z = [p]; seen.add(p); for (let k = 0; k < z.length; k++) for (const d of b.d) { const j = z[k] + d; if (b.a[j] === 0 && !seen.has(j)) { seen.add(j); z.push(j); } } if (z.length < b.n * b.n * .4) z.forEach(q => r[own[q] === B ? 'B' : 'W'].push(nm(b, q))); } return r; };
  T.marksOf = d => [...(d.l || []).map(s => ({ p: s.slice(0, 2), kind: 'text', text: s.slice(3) })), ...(d.m || []).map(p => ({ p, kind: 'dot' }))];
  T.nameOf = nm; T.idxOf = on;

  T.handicap = (n, k) => window.Go.handicap(n, k).map(([x, y]) => T.pt(x, y)); // пункты форы: 2–5 на 9×9, 2–9 на 13×13 и 19×19

  // ---- фразы, которые живут дольше экрана ----
  // В записи партии лежит не готовый текст, а ключ и подставленные значения: T.later.t('Вы {a}, {foe} {b}', { a: 53, b: 17.5, foe: 'Горо' }).
  // T.phrase переводит их при показе. Числа пишет по правилам языка, имена людей с тропы переводит, ники оставляет как есть.
  T.later = { t: (x, v) => ({ t: x, v }) };
  T.phrase = x => { if (!x || typeof x !== 'object') return t(x || ''); const v = {}; for (const [k, y] of Object.entries(x.v || {})) v[k] = k === 'n' ? y : typeof y === 'number' ? T.num(y) : T.byName[y] ? t(y) : y; return t(x.t, x.v && v); };
  const L = T.later, OLD = [ // записи, сделанные до того, как у строк появились подстановки
    [/^Вы ([\d,]+), (.+) ([\d,]+)$/, m => L.t('Вы {a}, {foe} {b}', { a: +m[1].replace(',', '.'), foe: m[2], b: +m[3].replace(',', '.') })],
    [/^(.+) сдаётся$/, m => L.t('{foe} сдаётся', { foe: m[1] })], [/^(.+) снимает камень (раньше|первой)$/, m => L.t('{foe} снимает камень раньше', { foe: m[1] })],
    [/^(Чёрные|Белые) выиграли, разница ([\d,]+)$/, m => sideWon(m[1] === 'Чёрные', +m[2].replace(',', '.'))], [/^(Чёрные|Белые) выиграли, соперник сдался$/, m => m[1] === 'Чёрные' ? L.t('Чёрные выиграли, белые сдались') : L.t('Белые выиграли, чёрные сдались')],
    [/^(Чёрные|Белые) выиграли(, время вышло| по времени)$/, m => m[1] === 'Чёрные' ? L.t('Чёрные выиграли по времени') : L.t('Белые выиграли по времени')], [/^(Чёрные|Белые) выиграли/, m => m[1] === 'Чёрные' ? L.t('Чёрные выиграли') : L.t('Белые выиграли')],
  ];
  const sideWon = T.sideWon = (black, k) => black ? L.t('Чёрные выиграли, разница {k}', { k }) : L.t('Белые выиграли, разница {k}', { k });
  // Итог партии словами. Берёт запись партии или само поле sum, понимает и старые готовые строки.
  T.sumText = g => { const x = g && typeof g === 'object' && 'sum' in g ? g.sum : g; if (typeof x !== 'string') return T.phrase(x); for (const [re, f] of OLD) { const m = re.exec(x); if (m) return T.phrase(f(m)); } return t(x); };

  // ---- выбор вида: одинаковый в мастерской и за столом ----
  const thumb = {
    scenes: s => `<i class="th scene-th" style="${s.thumb ? s.thumb : s.image ? `background-image:url('${s.image}')` : `background-color:${s.color || 'var(--ground2)'}`}"></i>`,
    boards: b => `<i class="th" style="background-image:url(${T.matter.boardThumb(b)})"></i>`,
    stones: s => `<i class="th" style="background-image:url(${T.matter.stonesThumb(s)})"></i>`,
    themes: x => `<i class="th day" style="background:linear-gradient(${x.colors.sky} 0 40%,${x.colors.ground} 40%)"><b style="background:${x.colors.cloth}"></b><b style="background:${x.colors.accent}"></b></i>`,
  };
  const autos = { scenes: { id: 'auto', name: 'По району', note: 'Меняется вместе с тропой' }, themes: { id: 'auto', name: 'По району', when: 'Утро, полдень, ночь…' } }, key = { scenes: 'scene', boards: 'board', stones: 'stones', themes: 'theme' };
  T.picker = (kind, label = '') => {
    const k = key[kind], box = el(`<div class="picks" role="radiogroup" aria-label="${esc(label)}"></div>`), auto = `<i class="th many">${T.themes.all().map(x => `<b style="background:${x.colors[kind === 'themes' ? 'ground' : 'cloth']}"></b>`).join('')}</i>`;
    const draw = () => { box.innerHTML = [autos[kind], ...T[kind].all()].filter(Boolean).map(x => `<button class="pick" role="radio" aria-checked="${T.state.set[k] === x.id}" data-id="${x.id}">${x.id === 'auto' ? auto : thumb[kind](x)}<span>${esc(t(x.name))}${x.sketch ? ` <em>${esc(t('эскиз'))}</em>` : ''}<small>${esc(t(x.note || x.when || ''))}</small></span></button>`).join(''); };
    draw(); box.onclick = e => { const b = e.target.closest('.pick'); if (!b) return; T.set(k, b.dataset.id); if (k === 'theme') T.applyTheme(b.dataset.id === 'auto' ? T.here().id : b.dataset.id); const id = b.dataset.id; draw(); $(`[data-id="${id}"]`, box).focus({ preventScroll: true }); };
    return box;
  };
  T.switches = (...only) => { const all = { coords: t('Координаты на доске'), light: t('Живой свет на столе'), sound: t('Стук камней') }, box = el(`<div class="switches">${only.map(k => `<label class="switch"><input type="checkbox" data-set="${k}" ${T.state.set[k] ? 'checked' : ''}><i></i>${esc(all[k])}</label>`).join('')}</div>`); box.onchange = e => T.set(e.target.dataset.set, e.target.checked); return box; };

  // ---- экран со столом: доска и лист рядом, на узком окне лист снизу ----
  // Все строки в openTable, sheet и teacher приходят уже переведёнными.
  const PAL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 100 18c1.6 0 2.2-1 1.8-2.2-.5-1.5.3-2.8 2-2.8H18a3 3 0 003-3c0-5.500-4-10-9-10zM7 13a1.600 1.600 0 110-3.200A1.600 1.600 0 017 13zm3-5a1.600 1.600 0 110-3.200A1.600 1.600 0 0110 8zm5 0a1.600 1.600 0 110-3.200A1.600 1.600 0 0115 8z"/></svg>';
  T.openTable = ({ scene, theme, label }) => {
    const stage = $('#stage'); T.closeTable?.(); document.body.classList.add('at-table'); stage.hidden = false; $('#page').inert = $('#nav').inert = true;
    const was = T.theme?.id; if (T.state.set.theme === 'auto' && theme) T.applyTheme(theme);
    stage.innerHTML = `<div class="desk"></div><button class="leave"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>${esc(label || t('На тропу'))}</button><button class="look" aria-expanded="false">${PAL}${esc(t('Вид'))}</button><div class="tray" hidden></div><aside class="sheet" aria-live="polite"></aside>`;
    const table = new Table($('.desk', stage)).mount(scene || 'plain'), sheet = $('.sheet', stage), tray = $('.tray', stage), look = $('.look', stage);
    // Вид: одна вкладка за раз, поэтому всё помещается без прокрутки.
    const TABS = [['scenes', t('Сцена')], ['boards', t('Доска')], ['stones', t('Камни')]]; let tab = 'scenes';
    const dress = () => { const name = TABS.find(x => x[0] === tab)[1]; tray.innerHTML = `<header><div class="seg" role="tablist">${TABS.map(([k, n]) => `<button role="tab" aria-selected="${k === tab}" data-tab="${k}">${esc(n)}</button>`).join('')}</div><button class="alt" data-close>${esc(t('Готово'))}</button></header>`; tray.append(T.picker(tab, name), T.switches('coords', 'light', 'sound')); };
    tray.onclick = e => { const b = e.target.closest('header button'); if (!b) return; if ('close' in b.dataset) return look.click(); tab = b.dataset.tab; dress(); $(`[data-tab=${tab}]`, tray).focus({ preventScroll: true }); };
    look.onclick = () => { tray.hidden = !tray.hidden; look.setAttribute('aria-expanded', !tray.hidden); sheet.inert = !tray.hidden; if (!tray.hidden) dress(); };
    $('.desk', stage).addEventListener('click', e => { if (!tray.hidden) { e.stopImmediatePropagation(); look.click(); } }, true); // первый щелчок мимо панели закрывает её, а не ставит камень
    const here = () => [T.tab || 'trail', ...(T.args || [])].map(encodeURIComponent).join('/'); // возвращаемся туда, откуда сели за стол
    const close = to => { T.closeTable = null; table.destroy(); stage.hidden = true; stage.innerHTML = ''; $('#page').inert = $('#nav').inert = false; document.body.classList.remove('at-table'); if (T.state.set.theme === 'auto' && was) T.applyTheme(was); T.go(to || here()); };
    T.closeTable = () => { api.dead = true; table.destroy(); T.closeTable = null; }; const api = { table, sheet, close, dead: false }; $('.leave', stage).onclick = () => { api.dead = true; api.onleave?.(); close(); }; $('.desk', stage).focus({ preventScroll: true }); return api;
  };
  // Лист. Возвращает выбор, если на нём есть кнопки.
  T.sheet = (api, { top = '', title = '', body = '', act = '', stone, note = '', tone = '', steps, opts, go, alt, foot = '' }) => {
    if (api.dead) return new Promise(() => { });
    api.sheet.innerHTML = `${steps ? `<div class="steps" role="img" aria-label="${esc(t('Шаг {i} из {n}', { i: steps.i + 1, n: steps.n }))}">${Array.from({ length: steps.n }, (_, i) => `<i class="${i < steps.i ? 'on' : i === steps.i ? 'at' : ''}"></i>`).join('')}</div>` : ''}${top}<div class="say">${title ? `<h2>${esc(title)}</h2>` : ''}${body ? `<p>${esc(body)}</p>` : ''}${note ? `<p class="note ${tone}">${esc(note)}</p>` : ''}</div>${act ? `<p class="act">${stone ? `<i class="dotst ${stone}"></i>` : ''}${esc(act)}</p>` : ''}${opts ? `<div class="opts">${opts.map((o, i) => `<button class="opt" data-v="${i}">${esc(o)}</button>`).join('')}</div>` : ''}${foot}${go || alt ? `<div class="end">${alt ? `<button class="alt" data-v="alt">${esc(alt)}</button>` : ''}${go ? `<button class="go wide" data-v="go">${esc(go)}</button>` : ''}</div>` : ''}`;
    api.sheet.scrollTop = 0; if (go) $('.go', api.sheet).focus({ preventScroll: true });
    return new Promise(r => { api.sheet.onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled) r(b.dataset.v); }; });
  };
  // Щелчок мимо: не молчим.
  T.nope = api => { T.clack(.2); const a = $('.act', api.sheet); if (a && !T.calm.matches) a.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), 320); };
  // Победа: горсть камней взлетает над столом. Сцене об этом знать не нужно.
  T.cheer = api => {
    T.chime(); if (T.calm.matches || api.dead) return; const box = el('<div class="cheer" aria-hidden="true"></div>'), w = $('.scene-board', api.sheet.parentNode)?.getBoundingClientRect() || { left: innerWidth * .2, width: innerWidth * .4, top: 80, height: innerHeight * .8 }; api.sheet.parentNode.append(box);
    for (let i = 0; i < 26; i++) { const s = el(`<i class="dotst ${i % 5 === 4 ? 'A' : i % 2 ? 'W' : 'B'}"></i>`), a = -Math.PI / 2 + (i / 25 - .5) * 1.9, v = w.height * (.55 + (i * 37 % 19) / 42), dx = Math.cos(a) * v * .9, up = Math.sin(a) * v, z = 22 + (i * 13) % 20; s.style.cssText = `left:${w.left + w.width / 2}px;top:${w.top + w.height * .86}px;width:${z}px;height:${z}px`; box.append(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: `translate(${dx * .7}px,${up}px) scale(1)`, opacity: 1, offset: .42, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: `translate(${dx}px,${w.height * .35}px) scale(1)`, opacity: 1, offset: .92 }, { transform: `translate(${dx * 1.03}px,${w.height * .45}px) scale(.8)`, opacity: 0 }], { duration: 1500 + (i * 53) % 420, delay: (i % 6) * 34, fill: 'both' }); }
    setTimeout(() => box.remove(), 2400);
  };
  T.teacher = (id, line) => `<div class="mentor" style="--c:${T.people[id].color}">${T.face(id)}<div><b>${esc(t(T.people[id].name))}</b>${line ? `<span>${esc(line)}</span>` : ''}</div></div>`;
})();
