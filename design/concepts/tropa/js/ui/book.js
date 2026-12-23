// Книга: полка, а на ней две книги. «Записки» отдают соперники, «Учебник» открыт сразу весь.
// Адреса: #book, #book/notes, #book/notes/<номер>, #book/notes/c<глава>, #book/manual, #book/manual/<страница>.
// T.Player это доска с полосой ходов под ней, его можно взять и на другой экран.
(() => {
  const T = window.Tropa, C = window.TropaContent, { $, $$, esc, el, t } = T, V = { B: 1, W: 2 };
  const pic = (x, w = 3) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${x}</svg>`;
  const I = {
    back: pic('<path d="M14.500 5.500L8 12l6.500 6.500"/>'), fwd: pic('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'), first: pic('<path d="M17.500 6L11.500 12l6 6M7 6v12"/>'), last: pic('<path d="M6.500 6l6 6-6 6M17 6v12"/>'),
    play: pic('<path d="M8 5.500l10.500 6.500L8 18.500z" fill="currentColor"/>', 2.4), pause: pic('<path d="M8.500 6v12M15.500 6v12"/>', 3.6), again: pic('<path d="M19 12a7 7 0 11-2.300-5.200M19 4v4.500h-4.500"/>', 2.8), num: pic('<circle cx="12" cy="12" r="8.500"/><path d="M10.500 9.500l2-1.200v7.400"/>', 2.4),
    tick: pic('<path d="M5.500 12.500l4.300 4.300L18.500 8"/>', 3.4), lock: pic('<rect x="5.500" y="11" width="13" height="8.500" rx="2" fill="currentColor"/><path d="M8.500 11V8a3.500 3.500 0 017 0v3"/>', 2.6), mark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 3h11v18L12 16.500 6.500 21z" fill="currentColor"/></svg>',
    lesson: pic('<path d="M12 7C9.500 5 6.500 5 4 5.800v12c2.500-.8 5.500-.8 8 1.200 2.500-2 5.500-2 8-1.200v-12C17.500 5 14.500 5 12 7zM12 7v12"/>', 2.4), drill: pic('<path d="M12 3.500v17M3.500 12h17"/><circle cx="12" cy="12" r="4.200" fill="currentColor"/>', 2.4), pos: pic('<circle cx="8.500" cy="12" r="5" fill="currentColor"/><circle cx="16" cy="12" r="5"/>', 2.4),
  };

  // Что человек читал. Ничего, кроме закладок и отметок «прочитано», здесь нет.
  const mem = () => (T.state.book ||= { last: '', note: '', page: '', num: true });
  const keep = x => { const m = mem(); if (Object.keys(x).some(k => m[k] !== x[k])) { Object.assign(m, x); T.save(); } };
  const read = key => { if (!T.state.read[key]) { T.state.read[key] = 1; T.save(); } };
  const link = (to, cls, html, more = '') => `<a href="#${to}" data-go="${to}" class="${cls}" ${more}>${html}</a>`;

  // ---- проигрыватель ----
  // Позиции после каждого хода считает Go.Board, поэтому при шаге назад снятые камни возвращаются на место.
  const frames = d => {
    const b = T.boardFrom(d), look = () => new Map(b.points().filter(i => b.a[i] === 1 || b.a[i] === 2).map(i => [T.nameOf(b, i), b.a[i] === 1 ? 'B' : 'W'])), out = [{ at: look(), num: new Map(), gone: [] }];
    (d.v || []).forEach((m, k) => {
      const c = m[0], p = m.slice(1) === '--' ? null : m.slice(1), i = p ? T.idxOf(b, p) : -1, was = out[k]; if (b.play(i, V[c]) < 0) b.a[i] = V[c]; // в данных все ходы проверены, но страница не должна ломаться из-за одного
      const at = look(), num = new Map([...was.num].filter(([q]) => at.has(q))); if (p) num.set(p, k + 1); out.push({ at, num, gone: [...was.at.keys()].filter(q => !at.has(q)), p, c });
    });
    return out;
  };
  T.Player = class {
    // board: куда встанет доска, bar: куда полоса ходов. onmove(k, n) после каждого шага.
    constructor(board, bar, { onmove } = {}) {
      this.host = board; this.bar = bar; this.onmove = onmove; this.view = new T.BoardView(board, { coords: false }); this.tok = 0; this.k = 0; this.f = [null]; this.num = mem().num !== false; board.setAttribute('role', 'img');
      bar.classList.add('bk-bar'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', t('Ходы на доске'));
      bar.innerHTML = `<div class="bk-reel"><button data-r="0" aria-label="${esc(t('В начало'))}" title="${esc(t('В начало'))}">${I.first}</button><button data-r="-" aria-label="${esc(t('Ход назад'))}" title="${esc(t('Ход назад'))}">${I.back}</button><span></span><button data-r="+" aria-label="${esc(t('Ход вперёд'))}" title="${esc(t('Ход вперёд'))}">${I.fwd}</button><button data-r="e" aria-label="${esc(t('В конец'))}" title="${esc(t('В конец'))}">${I.last}</button></div><button class="bk-run" data-r="p"></button><button class="bk-num" data-r="n" aria-label="${esc(t('Номера ходов'))}" title="${esc(t('Номера ходов'))}">${I.num}</button>`;
      this.click = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; if (r === '+') this.fwd(); else if (r === '-') this.back(); else if (r === '0') this.jump(0); else if (r === 'e') this.jump(this.n); else if (r === 'p') this.on ? this.stop() : this.run(); else { this.num = !this.num; keep({ num: this.num }); this.marks(); this.draw(); } }; bar.addEventListener('click', this.click);
    }
    get n() { return this.f.length - 1; }
    // Показать диаграмму. at: с какого хода, 'end' сразу с последнего.
    show(d, at = 0) { this.stop(); if (d !== this.d) { this.d = d; this.f = frames(d); this.view.setView(T.crop(d)); this.host.setAttribute('aria-label', t(d.t)); } this.k = -1; this.jump(at === 'end' ? this.n : at); }
    jump(k) { this.stop(); this.k = Math.max(0, Math.min(this.n, k)); this.lay(); this.draw(); }
    lay() { const { at } = this.f[this.k]; this.view.setStones([...at.keys()].filter(p => at.get(p) === 'B'), [...at.keys()].filter(p => at.get(p) === 'W')); this.marks(); this.dirty = false; }
    // Номера сыгранных ходов стоят на камнях, будущих на пустых пунктах, как на диаграмме в печатной книге.
    marks() {
      const now = this.f[this.k], was = this.f[0], out = new Map(), base = T.marksOf(this.d).filter(m => now.at.get(m.p) === was.at.get(m.p)); if (this.num) now.num.forEach((n, p) => out.set(p, { p, kind: 'text', text: n }));
      base.filter(m => m.kind === 'text' && !out.has(m.p)).forEach(m => out.set(m.p, m)); if (this.num) this.f.slice(this.k + 1).forEach((x, j) => { if (x.p && !now.at.has(x.p) && !out.has(x.p)) out.set(x.p, { p: x.p, kind: 'text', text: this.k + 1 + j }); });
      base.forEach(m => { if (!out.has(m.p)) out.set(m.p, m); }); if (!this.num && now.p && now.at.has(now.p) && !out.has(now.p)) out.set(now.p, { p: now.p, kind: 'last' }); this.view.marks([...out.values()]);
    }
    async fwd(auto) {
      if (!auto) this.stop(); if (this.k >= this.n || this.dead) return; if (this.dirty) this.lay(); const my = ++this.tok, x = this.f[++this.k]; this.draw(); if (!x.p) return this.marks(); this.dirty = true;
      await this.view.place(x.p, x.c, { last: false }); if (my !== this.tok) return; this.marks(); if (x.gone.length) await this.view.remove(x.gone); if (my === this.tok) this.dirty = false;
    }
    async back() {
      this.stop(); if (this.k <= 0 || this.dead) return; const my = ++this.tok, x = this.f[this.k--], to = this.f[this.k]; this.draw(); if (!x.p) return this.lay(); this.dirty = true;
      const at = new Map([...to.at, [x.p, x.c]]); this.view.setStones([...at.keys()].filter(p => at.get(p) === 'B'), [...at.keys()].filter(p => at.get(p) === 'W')); this.view.marks([]); await this.view.remove([x.p]); if (my === this.tok) this.lay();
    }
    async run(wait = 0) {
      if (!this.n || this.dead) return; if (this.k >= this.n) this.jump(0); const run = this.on = {}, gap = this.n > 16 ? 140 : this.n > 8 ? 260 : 480; this.draw(); await T.sleep(wait || (this.k ? 0 : 260));
      while (this.on === run && this.k < this.n) { if (document.body.classList.contains('at-table')) break; await this.fwd(true); if (this.on !== run) return; await T.sleep(gap); } if (this.on === run) { this.on = null; this.draw(); }
    }
    stop() { if (this.on) { this.on = null; this.draw(); } }
    draw() {
      const { k, n, bar } = this; if (this.dead) return; bar.classList.toggle('k-none', !n); $('.bk-reel span', bar).textContent = !n ? '' : k && !this.f[k].p ? t('Ход {k} из {n}, пас', { k, n }) : k ? t('Ход {k} из {n}', { k, n }) : t('{n} ход|{n} хода|{n} ходов', { n });
      for (const b of $$('.bk-reel button', bar)) b.disabled = '0-'.includes(b.dataset.r) ? !k : k >= n; const p = $('.bk-run', bar), s = this.on ? 'on' : n && k >= n ? 'again' : 'go'; if (p.dataset.s !== s) { p.dataset.s = s; p.innerHTML = { on: `${I.pause}<b>${esc(t('Пауза'))}</b>`, again: `${I.again}<b>${esc(t('Повторить'))}</b>`, go: `${I.play}<b>${esc(t('Показать'))}</b>` }[s]; p.setAttribute('aria-label', $('b', p).textContent); }
      $('.bk-num', bar).setAttribute('aria-pressed', this.num); this.onmove?.(k, n);
    }
    destroy() { this.dead = true; this.on = null; this.tok++; this.bar.removeEventListener('click', this.click); this.view.destroy(); }
  };
  // Стрелки ← → на клавиатуре. pick() отдаёт проигрыватель, over(±1) вызывается, когда ходы кончились.
  const arrows = (pick, over) => { const f = e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.body.classList.contains('at-table') || e.target.closest?.('input, textarea, select, #nav')) return; const p = pick(); if (!p) return; e.preventDefault(); if (s > 0 ? p.k < p.n : p.k > 0) s > 0 ? p.fwd() : p.back(); else if (!e.repeat) over?.(s); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); };

  // ---- полка ----
  const cover = { // обложки нарисованы кодом и берут цвета темы
    notes: slips => `<svg viewBox="0 0 300 400" aria-hidden="true"><g>${slips.map((c, i) => { const n = slips.length, x = 62 + (n > 1 ? i * 168 / (n - 1) : 60), h = 26 + (i * 37) % 22, a = ((i * 53) % 17) - 8; return `<rect x="${x - 17}" y="${40 - h}" width="38" height="90" rx="3" fill="${c}" transform="rotate(${a} ${x} 60)"/>`; }).join('')}</g>
      <path d="M26 36h254a8 8 0 018 8v336a8 8 0 01-8 8H26z" fill="var(--bk-page)"/><path d="M280 46v332M272 44v336" stroke="var(--bk-page2)" stroke-width="3"/><path d="M30 30h236a12 12 0 0112 12v328a12 12 0 01-12 12H30a14 14 0 01-14-14V44a14 14 0 0114-14z" fill="var(--accent)"/><path d="M30 30h26v352H30a14 14 0 01-14-14V44a14 14 0 0114-14z" fill="var(--accent-2)"/>
      <path d="M36 56v24M36 98v24M36 140v24M36 182v24M36 224v24M36 266v24M36 308v24M36 344v14" stroke="var(--accent-ink)" stroke-width="4" stroke-linecap="round" opacity=".75"/>
      <g transform="rotate(-5 160 280)"><path d="M88 206h128l26 26v112H88z" fill="var(--bk-page)"/><path d="M216 206v26h26z" fill="var(--bk-page2)"/><path d="M106 238h84M106 258h112" stroke="var(--bk-page2)" stroke-width="7" stroke-linecap="round"/><circle cx="142" cy="304" r="24" fill="#20243A"/><circle cx="188" cy="304" r="24" fill="#FFFDF6" stroke="#C9BFA9" stroke-width="3"/><path d="M127 296a18 18 0 0112-10" stroke="#7A84A8" stroke-width="5" stroke-linecap="round" fill="none"/></g>
      <path d="M250 30h12v352h-12z" fill="var(--accent-2)"/></svg>`,
    manual: mark => { const c = 40, x0 = 92, y0 = 178, line = [0, 1, 2, 3, 4].map(i => `M${x0 + i * c} ${y0 - 22}V${y0 + 4 * c + 26}M${x0 - 34} ${y0 + i * c}H${x0 + 4 * c + 34}`).join(''), s = (x, y, b, n) => `<circle cx="${x0 + x * c}" cy="${y0 + y * c}" r="18.500" fill="${b ? '#20243A' : '#FFFDF6'}"/>${n ? `<text x="${x0 + x * c}" y="${y0 + y * c + 7.500}" text-anchor="middle" font-size="22" fill="${b ? '#fff' : '#20243A'}">${n}</text>` : ''}`;
      return `<svg viewBox="0 0 300 400" aria-hidden="true">${mark ? '<path d="M206 -6h32v60h-32z" fill="var(--accent)"/>' : ''}<path d="M26 40h256a6 6 0 016 6v336a6 6 0 01-6 6H26z" fill="var(--bk-page)"/><path d="M34 384h250M282 48v334" stroke="var(--bk-page2)" stroke-width="3"/><path d="M34 18h238a8 8 0 018 8v346a8 8 0 01-8 8H34a20 20 0 01-20-20V38a20 20 0 0120-20z" fill="var(--cloth)"/><path d="M34 18h16v362H34a20 20 0 01-20-20V38a20 20 0 0120-20z" fill="var(--cloth2)"/>
      <path d="${line}" stroke="var(--cloth-ink)" stroke-width="3" opacity=".5"/>${s(1, 0, 1)}${s(0, 1, 1)}${s(1, 1, 0)}${s(2, 1, 1, 1)}${s(1, 2, 0, 2)}${s(1, 3, 1, 3)}${s(2, 2, 0, 4)}${s(3, 2, 1, 5)}</svg>`; },
  };
  const book = () => { const m = window.TropaManual; return m?.pages?.length ? m : { parts: [], pages: [] }; }, pageOf = id => book().pages.find(g => g.id === id), partOf = g => book().parts.find(p => p.id === g.part), seen = g => !!T.state.read[`manual/${g.id}`];
  const mine = () => C.book.filter(b => b.parts && T.state.notes.includes(b.t)), who = b => T.byName[b.who], numOf = b => C.book.indexOf(b) + 1, fresh = b => !T.state.read[b.t];
  T.openPage = name => { const b = C.book.find(x => x.t === name); T.go(b ? `book/notes/${numOf(b)}` : 'book/notes'); };

  function shelf(page) {
    const m = mem(), got = mine(), news = got.filter(fresh).length, at = got.find(b => b.t === m.note), B = book(), pg = pageOf(m.page), done = B.pages.filter(seen).length, main = m.last === 'notes' && at ? 'notes' : B.pages.length ? 'manual' : 'notes';
    const one = (id, name, about, state, stop, acts) => `<section class="bk-one" data-book="${id}"><div class="bk-stand">${link(`book/${id}`, 'bk-cover', `${id === 'notes' ? cover.notes(got.slice(-12).map(b => T.people[who(b)].color)) : cover.manual(!!pg)}<b>${esc(name)}</b>`, 'tabindex="-1" aria-hidden="true"')}<img class="bk-prop" src="${T.img(id === 'notes' ? 'p-stack' : 'p-cat')}" alt=""></div><div class="bk-tag"><h2>${esc(name)}</h2><p>${esc(about)}</p><ul>${state.map(s => `<li>${esc(s)}</li>`).join('')}${stop ? `<li class="k-at">${I.mark}<span>${esc(stop)}</span></li>` : ''}</ul><div class="bk-acts">${acts}</div></div></section>`;
    const act = (to, label, isMain) => link(to, isMain ? 'go' : 'alt', esc(label));
    page.append(el(`<div class="bk bk-shelf"><h1 class="bk-hide">${esc(t('Книги'))}</h1>
      ${one('notes', t('Записки'), t('Истории, термины и находки. Страницы отдают соперники после партий.'), [got.length ? t('Собрана {n} записка|Собрано {n} записки|Собрано {n} записок', { n: got.length }) : t('Пока ни одной записки'), ...(news ? [t('{n} ещё не прочитана|{n} ещё не прочитаны|{n} ещё не прочитаны', { n: news })] : [])], at && t('Закладка: «{t}»', { t: t(at.t) }),
        at ? act(`book/notes/${numOf(at)}`, t('Читать дальше'), main === 'notes') + act('book/notes', t('Все записки')) : act('book/notes', t('Открыть'), main === 'notes'))}
      ${one('manual', t('Учебник'), t('Приёмы, группы и план партии. Открыт весь, начинать можно с любой страницы.'), B.pages.length ? [done ? t('Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц', { k: done, n: B.pages.length }) : t('{n} страница|{n} страницы|{n} страниц', { n: B.pages.length })] : [t('Страницы ещё пишутся')], pg && t('Закладка: «{t}»', { t: t(pg.t) }),
        !B.pages.length ? '' : pg ? act(`book/manual/${pg.id}`, t('Читать дальше'), main === 'manual') + act('book/manual', t('Оглавление')) : act('book/manual', t('Открыть'), main === 'manual'))}
    </div>`));
  }

  // ---- записки ----
  const HAS = { Горо: n => t('У Горо ещё {n}', { n }), Мика: n => t('У Мики ещё {n}', { n }), Нао: n => t('У Нао ещё {n}', { n }), Тома: n => t('У Томы ещё {n}', { n }), Фуми: n => t('У Фуми ещё {n}', { n }), Рёко: n => t('У Рёко ещё {n}', { n }), Энсё: n => t('У Энсё ещё {n}', { n }), Чжэн: n => t('У Чжэна ещё {n}', { n }), 'Со Юн': n => t('У Со Юн ещё {n}', { n }), Кэй: n => t('У Кэй ещё {n}', { n }), Аои: n => t('У Аои ещё {n}', { n }), Виктор: n => t('У Виктора ещё {n}', { n }), Сидзука: n => t('У Сидзуки ещё {n}', { n }) };
  const CH = [...T.districts.map(d => ({ d, name: d.name })), { d: T.districts.at(-1), name: 'Салон, второй том' }], STILL = ['p-stack', 'p-spools', 'p-bowl', 'p-crate', 'p-lamp', 'p-lantern', 'p-lantern'];
  const small = matchMedia('(max-width: 900px)');
  function notes(page, arg) {
    const got = mine(), reach = Math.max(0, ...T.route.filter(s => T.isDone(s.id)).map(s => s.d.chapter), ...got.map(b => b.stage)), asked = /^\d+$/.test(arg || '') ? C.book[arg - 1] : null, chap = /^c\d$/.test(arg || '') && CH[arg[1] - 1] ? arg[1] - 1 : null, last = got.find(b => b.t === mem().note);
    const ch = chap ?? asked?.stage ?? last?.stage ?? reach, all = C.book.filter(b => b.stage === ch), have = all.filter(b => got.includes(b)), wide = !small.matches, cur = asked ? (got.includes(asked) ? asked : null) : wide ? have.find(b => b === last) || have[0] : null, rest = {}, off = [], figs = [];
    all.filter(b => !have.includes(b)).forEach(b => { rest[b.who] = (rest[b.who] || 0) + 1; }); const showNote = wide || !!asked, next = cur && have[have.indexOf(cur) + 1];
    const list = `<section class="bk-list"><h1>${esc(t(CH[ch].name))}</h1><p class="soft">${ch > reach ? esc(ch === 6 ? t('Вторая часть салона откроется после экзамена на 4 кю.') : t('Глава откроется, когда вы дойдёте до этого района.')) : esc(t('{k} из {n} записки|{k} из {n} записок|{k} из {n} записок', { k: have.length, n: all.length }))}</p>
      ${have.length ? `<ul class="bk-notes-ul">${have.map(b => `<li>${link(`book/notes/${numOf(b)}`, 'bk-note', `${T.face(who(b))}<span><b>${esc(t(b.t))}</b><small>${esc(t(b.about))}</small></span>${fresh(b) && b !== cur ? `<em title="${esc(t('Ещё не прочитана'))}"><span class="bk-hide">${esc(t('Ещё не прочитана'))}</span></em>` : ''}`, b === cur ? 'aria-current="page"' : '')}</li>`).join('')}</ul>` : ''}
      ${Object.keys(rest).length ? `<ul class="bk-rest">${Object.entries(rest).map(([w, n]) => `<li>${T.face(T.byName[w])}<span>${esc(HAS[w]?.(n) || t(w))}</span></li>`).join('')}</ul>${ch <= reach ? `<div class="bk-how"><p>${esc(t('Записку отдают после партии, и после победы, и после поражения.'))}</p>${link('play', 'alt', esc(t('К соперникам')))}</div>` : ''}` : `<p class="bk-full">${I.tick}${esc(t('Глава собрана'))}</p>`}${STILL[ch] ? `<img class="bk-still" src="${T.img(STILL[ch])}" alt="">` : ''}</section>`;
    const body = b => { let no = 0; return b.parts.map(p => typeof p === 'string' ? `<p>${esc(t(p))}</p>` : `<figure class="bk-fig ${cropSide(p) > 11 ? 'k-big' : ''} ${p.v?.length ? '' : 'k-still'}" data-fig="${no++}"><div class="bk-board"></div><figcaption><p>${esc(t(p.t))}</p><div class="bk-ctl"></div></figcaption></figure>`).join(''); };
    const cite = b => { const a = `<a href="https://senseis.xmp.net/?${encodeURI(b.page)}" target="_blank" rel="noopener">${esc(b.page)}</a>`; return `<details class="bk-src"><summary>${esc(t('Источник'))}</summary><p>${esc(t('По статье {a}, Sensei’s Library', { a: '\u0001' })).replace('\u0001', a)}</p></details>`; };
    const note = !showNote ? '' : `<article class="bk-text">${cur ? `<header><p class="bk-quote" style="--c:${T.people[who(cur)].color}">${T.face(who(cur))}<span>${esc(t(cur.note))}</span></p><h2>${esc(t(cur.t))}</h2></header><div class="bk-body">${body(cur)}</div><footer>${cite(cur)}${next ? link(`book/notes/${numOf(next)}`, 'alt', `<span>${esc(t(next.t))}</span>${I.fwd}`) : ''}</footer>`
      : asked ? `<div class="bk-empty">${T.face(who(asked))}<h2>${esc(t(asked.t))}</h2><p>${esc(t('Этой записки у вас ещё нет. Её отдаст соперник после партии.'))}</p></div>` : `<div class="bk-empty">${ch > reach ? `<img src="${T.img(CH[ch].d.art)}" alt="">` : ''}<p>${esc(ch > reach ? t('Сюда вы ещё не дошли.') : t('Здесь появятся записки. Их отдают соперники после партии, и после победы, и после поражения.'))}</p></div>`}</article>`;
    const box = el(`<div class="bk bk-notes ${wide ? '' : asked ? 'k-one' : 'k-all'}"><div class="bk-top">${link(!wide && asked ? `book/notes/c${ch + 1}` : 'book', 'bk-back', `${I.back}<span>${esc(!wide && asked ? t(CH[ch].name) : t('Полка'))}</span>`)}<b>${esc(t('Записки'))}</b></div>
      ${wide || !asked ? `<nav class="bk-tabs" aria-label="${esc(t('Главы'))}">${CH.map((c, i) => { const q = T.themes.get(c.d.id).colors; return link(`book/notes/c${i + 1}`, i > reach ? 'k-far' : '', `<i>${i + 1}</i><span>${esc(t(c.name))}</span>`, `style="--m:${q.cloth};--mi:${q['cloth-ink']}" ${i === ch ? 'aria-current="true"' : ''} title="${esc(t(c.name))}"`); }).join('')}</nav>` : ''}
      <div class="bk-book"><div class="bk-sheet ${showNote && wide ? 'k-two' : ''}">${wide || !asked ? list : ''}${note}</div></div></div>`); page.append(box);
    if (cur && showNote) {
      const ds = cur.parts.filter(p => typeof p !== 'string'), host = $$('.bk-fig', box); let hot = null; keep({ last: 'notes', note: cur.t }); read(cur.t);
      const eye = new IntersectionObserver(es => es.forEach(e => { const i = +e.target.dataset.fig; if (e.isIntersecting && !figs[i]) { figs[i] = new T.Player($('.bk-board', e.target), $('.bk-ctl', e.target)); figs[i].show(ds[i]); } if (e.isIntersecting && e.intersectionRatio > .6 && ds[i].v?.length && !hot?.on) hot = figs[i]; }), { root: page, rootMargin: '200px 0px', threshold: [0, .65] });
      host.forEach((h, i) => { eye.observe(h); h.addEventListener('pointerdown', () => { hot = figs[i]; }); h.addEventListener('focusin', () => { hot = figs[i]; }); }); off.push(() => eye.disconnect(), arrows(() => hot));
    }
    const swap = () => T.go(['book', 'notes', ...(arg ? [arg] : [])].join('/'), { replace: true }); small.addEventListener('change', swap); off.push(() => small.removeEventListener('change', swap));
    return () => { off.forEach(f => f()); figs.forEach(p => p?.destroy()); };
  }
  const cropSide = d => { const v = T.crop(d); return v.x1 - v.x0; };

  // ---- учебник: оглавление ----
  let tocTop = 0;
  function contents(page) {
    const B = book(), at = pageOf(mem().page), done = B.pages.filter(seen).length; keep({ last: 'manual' });
    const row = (g, common) => { const d = g.steps.find(s => s.d)?.d; return `<li>${link(`book/manual/${g.id}`, `bk-row`, `<i class="bk-mini">${d ? T.mini(d, { size: 52 }) : I.lesson}</i><span><b>${esc(t(g.t))}</b>${g.from && g.from !== common ? `<small>${esc(t('для {k}', { k: t(g.from) }))}</small>` : ''}</span>${seen(g) ? `<em title="${esc(t('Прочитано'))}">${I.tick}<span class="bk-hide">${esc(t('Прочитано'))}</span></em>` : ''}`, g === at ? 'aria-current="true"' : '')}</li>`; };
    const part = (p, k) => { const l = p.pages.map(pageOf).filter(Boolean), common = l.length > 1 && l.every(g => g.from && g.from === l[0].from) ? l[0].from : null, n = l.filter(seen).length; return `<section class="bk-part" id="bk-${esc(p.id)}"><header><h2>${esc(t(p.t))}</h2><p>${esc(t(p.about))}</p>${common ? `<p class="bk-from">${esc(t('для {k}', { k: t(common) }))}</p>` : ''}${n ? `<p class="bk-n">${I.tick}${esc(t('{k} из {n}', { k: n, n: l.length }))}</p>` : ''}</header><ul>${l.map(g => row(g, common)).join('')}</ul></section>`; };
    const box = el(`<div class="bk bk-toc"><div class="bk-book"><div class="bk-sheet"><header class="bk-head">${link('book', 'bk-back', `${I.back}<span>${esc(t('Полка'))}</span>`)}<h1>${esc(t('Учебник'))}</h1><p class="soft">${!B.pages.length ? esc(t('Страницы ещё пишутся. Загляните позже.')) : esc(done ? t('Прочитано {k} из {n} страницы|Прочитано {k} из {n} страниц|Прочитано {k} из {n} страниц', { k: done, n: B.pages.length }) : t('Страницы можно открывать в любом порядке.'))}</p>${at ? link(`book/manual/${at.id}`, 'go', `${I.mark}<span>${esc(t(at.t))}</span>`, `title="${esc(t('Читать дальше'))}"`) : ''}${B.parts.length ? `<nav class="bk-jump" aria-label="${esc(t('Части'))}">${B.parts.map(p => `<button data-part="${esc(p.id)}">${esc(t(p.t))}</button>`).join('')}</nav>` : ''}</header>${B.parts.map(part).join('')}</div></div></div>`);
    page.append(box); box.addEventListener('click', e => { const p = e.target.closest('[data-part]'); if (p) $(`#bk-${CSS.escape(p.dataset.part)}`, box).scrollIntoView({ behavior: T.calm.matches ? 'auto' : 'smooth', block: 'start' }); });
    const top = tocTop; tocTop = 0; if (top) page.scrollTop = top; const f = () => { tocTop = page.scrollTop; }; page.addEventListener('scroll', f); return () => page.removeEventListener('scroll', f);
  }

  // ---- «Попробовать»: урок, задачи или позиция. Закрытое честно говорит, где откроется ----
  const lessonName = id => T.lesson(id)?.t || C.program.flatMap(p => p.sections).flatMap(s => s.l).find(x => x[0] === id)?.[1] || id;
  const areaOf = id => { const p = C.program.find(p => p.sections.some(s => s.l.some(x => x[0] === id))); return T.districts.find(d => d.stage === p?.n) || T.districts.at(-1); };
  const practice = g => [
    ...(g.try?.lessons || []).map(id => { const s = T.step(id), st = s && T.status(id), no = s && T.route.filter(x => x.lesson && x.d === s.d).indexOf(s) + 1; return { icon: 'lesson', name: t('Урок «{t}»', { t: t(lessonName(id)) }), sub: st === 'done' ? t('пройден, можно повторить') : st === 'now' ? t('ваш следующий урок на тропе') : s ? t('откроется на тропе: {d}, урок {k}', { d: t(s.d.name), k: no }) : t('появится позже: {d}', { d: t(areaOf(id).name) }), run: st && st !== 'lock' && (() => T.start(id)) }; }),
    ...(g.try?.drills || []).filter(id => C.pick[id]).map(id => { const n = C.pick[id].length, open = T.isDone(id); return { icon: 'drill', name: t('Задачи «{t}»', { t: t(lessonName(id)) }), sub: open ? t('{n} задача|{n} задачи|{n} задач', { n }) : t('откроются после урока «{t}»', { t: t(lessonName(id)) }), run: open && (() => T.startDrill(id)) }; }),
    ...(g.try?.pos || []).filter(i => C.drills[i]).map(i => { const p = C.drills[i], open = T.isDone(T.posLesson(i)); return { icon: 'pos', name: t('Позиция «{t}»', { t: t(p.title) }), sub: open ? t(p.goal) : t('откроется после урока «{t}»', { t: t(p.lesson) }), run: open && (() => T.startPos(i)) }; }),
  ];
  const tryList = l => l.length ? `<ul class="bk-try">${l.map((x, i) => `<li>${x.run ? `<button data-try="${i}">` : '<div>'}<i>${x.run ? I[x.icon] : I.lock}</i><span><b>${esc(x.name)}</b><small>${esc(x.sub)}</small></span>${x.run ? `${I.fwd}</button>` : '</div>'}</li>`).join('')}</ul>` : `<p>${esc(t('Задач по этой теме пока нет.'))}</p>`;
  let away = null, left = null; // away: ушли со страницы за стол; left: вернулись только что, и вместо полки надо открыть ту же страницу
  const tried = (box, l, id) => box.addEventListener('click', e => { const i = e.target.closest('[data-try]')?.dataset.try; if (i != null) { away = ['manual', id]; l[i].run(); } });
  const around = (g, k, l) => `<div class="bk-top">${link('book/manual', 'bk-back', `${I.back}<span>${esc(t('Оглавление'))}</span>`)}<span class="bk-where">${esc(t(partOf(g)?.t || ''))}<small>${esc(t('{k} из {n}', { k: k + 1, n: l.length }))}</small></span></div>`;
  const near = g => { const l = (g.see || []).map(pageOf).filter(Boolean); return l.length ? `<div class="bk-near"><span>${esc(t('Рядом:'))}</span>${l.map(x => link(`book/manual/${x.id}`, '', esc(t(x.t)))).join('')}</div>` : '<div class="bk-near"></div>'; };
  const onward = (g, cls) => { const l = book().parts.flatMap(p => p.pages).map(pageOf).filter(Boolean), n = l[l.indexOf(g) + 1]; return n ? link(`book/manual/${n.id}`, `${cls} bk-next`, `<span><small>${esc(t('Следующая страница'))}</small>${esc(t(n.t))}</span>${I.fwd}`) : link('book/manual', `${cls} bk-next`, `<span>${esc(t('К оглавлению'))}</span>`); };

  // ---- учебник: страница. Слева доска, справа шаги; открыт один, остальные видны названиями ----
  function lesson(page, g) {
    const part = partOf(g), l = (part?.pages || [g.id]).map(pageOf).filter(Boolean), tr = practice(g), open = tr.filter(x => x.run).length, items = [...g.steps.map((s, i) => ({ ...s, n: i + 1 })), ...(g.miss ? [{ ...g.miss, miss: true }] : []), { try: true }], real = items.length - 1, draws = items.some(s => s.d);
    items.forEach((s, i) => { s.at = s.d || items.slice(0, i).findLast(x => x.d)?.d || items.find(x => x.d)?.d; }); keep({ last: 'manual', page: g.id });
    const title = s => s.miss ? t('Частая ошибка') : s.try ? t('Попробовать') : s.d ? t(s.d.t) : '';
    const row = (s, i) => `<li class="bk-st ${s.miss ? 'k-miss' : s.try ? 'k-try' : ''} ${title(s) ? '' : 'k-bare'}"><button data-i="${i}" aria-expanded="false"><i>${s.n || (s.miss ? '!' : I.drill)}</i><b>${title(s) ? esc(title(s)) : esc(t(s.say))}</b>${s.try ? `<em>${esc(open ? t('{n} задание|{n} задания|{n} заданий', { n: open }) : tr.length ? t('пока закрыто') : t('пока нет'))}</em>` : ''}</button>${title(s) ? `<div class="bk-say"><div>${s.miss && s.d ? `<p class="bk-cap">${esc(t(s.d.t))}</p>` : ''}${s.try ? tryList(tr) : `<p>${esc(t(s.say))}</p>`}</div></div>` : ''}</li>`;
    const box = el(`<div class="bk bk-page"><div class="bk-book"><div class="bk-sheet ${draws ? 'k-duo' : 'k-solo'}"><header class="bk-lead">${around(g, l.indexOf(g), l)}<h1>${esc(t(g.t))}</h1><p>${esc(t(g.lead))}</p>${g.from ? `<p class="bk-from">${esc(t('для {k}', { k: t(g.from) }))}</p>` : ''}</header>${draws ? '<div class="bk-left"><div class="bk-board"></div><div class="bk-ctl"></div></div>' : ''}<ol class="bk-steps">${items.map(row).join('')}</ol><div class="bk-end">${near(g)}<div class="bk-foot"><button class="go bk-on">${esc(t('Дальше'))}${I.fwd}</button>${onward(g, 'go')}</div></div></div></div></div>`);
    page.append(box); const sheet = $('.bk-sheet', box), left = $('.bk-left', box), rows = $$('.bk-st', box), pl = draws ? new T.Player($('.bk-board', box), $('.bk-ctl', box)) : null, been = new Set(); let cur = -1; if (pl) $('.bk-ctl', box).classList.toggle('k-never', !items.some(s => s.d?.v?.length)); tried(box, tr, g.id);
    // Открытый шаг виден целиком: над ним на узком экране прилипает доска, под ним всегда кнопка «Дальше».
    const seen = row => {
      const lid = parseFloat(getComputedStyle(page).paddingTop) || 0, board = left && innerWidth <= 980 && getComputedStyle(left).position === 'sticky' ? left.offsetHeight : 0, r = row.getBoundingClientRect(), up = r.top - lid - board - 6, down = r.bottom - page.getBoundingClientRect().bottom + Math.max($('.bk-end', box).offsetHeight, $('.bk-foot', box).offsetHeight) + 8, by = up < 0 ? up : Math.min(up, Math.max(0, down));
      if (by) page.scrollBy({ top: by, behavior: T.calm.matches ? 'auto' : 'smooth' });
    };
    const pick = (i, end) => {
      if (i < 0 || i >= items.length || i === cur) return; const s = items[i], first = cur < 0, same = pl && pl.d === s.at; cur = i; rows.forEach((r, k) => { r.classList.toggle('k-on', k === i); r.classList.toggle('k-past', k < i); $('button', r).setAttribute('aria-expanded', k === i); }); box.classList.toggle('k-done', i === items.length - 1);
      if (pl && !(same && !s.d)) { const again = been.has(i) || end; pl.show(s.at, again ? 'end' : 0); if (!again && !T.calm.matches) pl.run(first ? 1100 : 700); } been.add(i); if (i >= g.steps.length - 1) read(`manual/${g.id}`);
      if (first) return; if (innerWidth <= 980 || T.calm.matches) seen(rows[i]); else setTimeout(() => box.isConnected && cur === i && seen(rows[i]), 240); // на широком экране сначала раскрывается строка
    };
    box.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); else if (e.target.closest('.bk-on')) pick(cur + 1); });
    // Если весь текст помещается рядом с доской, показываем его сразу, без складывания.
    const fit = () => { sheet.classList.add('k-flat', 'k-calm'); const h = [...sheet.children].filter(x => x !== left).reduce((a, x) => a + x.offsetHeight, 0); sheet.classList.toggle('k-flat', !!left && innerWidth > 980 && h <= left.offsetHeight); sheet.offsetHeight; sheet.classList.remove('k-calm'); }; pick(0); fit(); document.fonts?.ready.then(() => box.isConnected && fit()); addEventListener('resize', fit);
    const off = arrows(() => pl || { k: 0, n: 0 }, s => pick(cur + s, s < 0)); return () => { off(); removeEventListener('resize', fit); pl?.destroy(); };
  }

  // Памятка: все диаграммы сразу, как таблица на одном развороте.
  function glance(page, g) {
    const part = partOf(g), l = part.pages.map(pageOf).filter(Boolean), tr = practice(g), items = [...g.steps, ...(g.miss ? [{ ...g.miss, miss: true }] : [])], n = items.length, listed = items.some(s => !s.d), pairs = n % 2 === 0 && items.every((s, i) => s.d && (i % 2 === 0 || /Не так/.test(s.d.t))), pls = []; keep({ last: 'manual', page: g.id }); read(`manual/${g.id}`);
    const box = el(`<div class="bk bk-glance"><div class="bk-book"><div class="bk-sheet"><header class="bk-lead">${around(g, l.indexOf(g), l)}<h1>${esc(t(g.t))}</h1><p>${esc(t(g.lead))}</p></header><ol class="bk-cards n${n} ${pairs ? 'k-pairs' : ''} ${items.some(s => s.d) ? '' : 'k-words'}">${items.map((s, i) => `<li class="${s.d ? '' : 'k-bare'} ${s.miss ? 'k-miss' : ''}">${s.d ? `<div class="bk-board" data-c="${i}"></div>` : ''}<div>${s.miss ? `<em>${esc(t('Частая ошибка'))}</em>` : listed ? `<i>${i + 1}</i>` : ''}${s.d ? `<b>${esc(t(s.d.t))}</b>` : ''}${s.say ? `<p>${esc(t(s.say))}</p>` : ''}${s.d ? '<div class="bk-ctl k-tiny"></div>' : ''}</div></li>`).join('')}</ol><footer>${tr.length ? tryList(tr) : ''}${near(g)}<div class="bk-foot">${onward(g, 'go')}</div></footer></div></div></div>`);
    page.append(box); tried(box, tr, g.id); let hot = null; const eye = new IntersectionObserver(es => es.forEach(e => { const i = +e.target.dataset.c; if (e.isIntersecting && !pls[i]) { pls[i] = new T.Player(e.target, $('.bk-ctl', e.target.parentNode)); pls[i].show(items[i].d); } }), { root: page, rootMargin: '200px 0px' });
    $$('.bk-board', box).forEach(h => { eye.observe(h); h.parentNode.addEventListener('pointerdown', () => { const p = pls[h.dataset.c]; if (hot && hot !== p) hot.stop(); hot = p; }); h.addEventListener('click', () => { const p = pls[h.dataset.c]; if (p?.n) p.on ? p.stop() : p.run(); }); }); const off = arrows(() => hot);
    return () => { off(); eye.disconnect(); pls.forEach(p => p?.destroy()); };
  }

  T.ui.book = { name: 'Книга', mount(page, args) {
    if (!args.length && left) { args = left; T.args = left; const to = `book/${left.join('/')}`; queueMicrotask(() => T.setHash(to, true)); } left = null; // встали из-за стола: открываем страницу, с которой за него сели
    const click = e => { const a = e.target.closest('[data-go]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); T.go(a.dataset.go); }; page.addEventListener('click', click);
    const [kind, id] = args, g = kind === 'manual' && id && pageOf(id), off = kind === 'notes' ? notes(page, id) : kind !== 'manual' ? shelf(page) : g ? (g.part === 'glance' ? glance : lesson)(page, g) : contents(page);
    return () => { page.removeEventListener('click', click); left = away; away = null; queueMicrotask(() => { left = null; }); off?.(); };
  } };
})();
