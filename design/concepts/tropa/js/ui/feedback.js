// Замечание со снимком страницы. T.feedback() открывает и закрывает форму. F2 с любого экрана открывает её, второй F2 снимает страницу, Ctrl+Enter отправляет, Esc закрывает.
// Форма не мешает странице: её можно листать, перейти в другой раздел и дописать. Черновик лежит в IndexedDB вместе со снимком.
// Замечание сначала сохраняется в браузере, потом уходит на сервер (T.api). Нет сервера: копится и скачивается одним файлом.
(() => {
  const T = window.Tropa, { $, $$, el, esc, t } = T, touch = matchMedia('(hover: none)'), RED = '#DE1B43';
  const ico = d => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    note: ico('<path d="M4 7.500A2.500 2.500 0 016.500 5h19A2.500 2.500 0 0128 7.500v12a2.500 2.500 0 01-2.500 2.500H15l-6.500 5.500V22h-2A2.500 2.500 0 014 19.500zM16 9.500v5M16 18v.1"/>'),
    cam: ico('<path d="M4 11.500A2.500 2.500 0 016.500 9H10l2-3.500h8L22 9h3.500a2.500 2.500 0 012.500 2.500v12a2.500 2.500 0 01-2.500 2.500h-19A2.500 2.500 0 014 23.500z"/><circle cx="16" cy="17" r="4.500"/>'),
    again: ico('<path d="M26 16a10 10 0 11-3-7.100M26 4v6h-6"/>'), undo: ico('<path d="M11 6l-6 6 6 6M5 12h13a8 8 0 010 14h-5"/>'), big: ico('<path d="M19 5h8v8M13 27H5v-8M27 5l-9 9M5 27l9-9"/>'),
    off: ico('<path d="M8 8l16 16M24 8L8 24"/>'), save: ico('<path d="M16 5v15M9.500 14l6.500 6.500 6.500-6.500M5 27h22"/>'), ok: ico('<path d="M7 17l6 6 12-14"/>'),
  };

  // ---- хранилище: замечания, которые ещё не ушли, и черновик. Снимки большие, поэтому не localStorage ----
  const box = (() => {
    let db, mem = null; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('tropa-feedback', 2); r.onupgradeneeded = () => { const d = r.result; for (const [k, o] of [['notes', { keyPath: 'no', autoIncrement: true }], ['draft'], ['sent']]) if (!d.objectStoreNames.contains(k)) d.createObjectStore(k, o); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('занято')); });
    const run = async (store, mode, f) => { const d = await open(); return new Promise((ok, no) => { const x = d.transaction(store, mode), q = f(x.objectStore(store)); x.oncomplete = () => ok(q.result); x.onerror = x.onabort = () => no(x.error); }); };
    const lost = () => mem ||= { notes: [], last: 0 }; // хранилища нет: держим до закрытия страницы
    return {
      get weak() { return !!mem; },
      async add(n) { if (!mem) try { return await run('notes', 'readwrite', s => s.add(n)); } catch { lost(); } n.no = ++mem.last; mem.notes.push(n); return n.no; },
      async all() { let l = []; try { l = await run('notes', 'readonly', s => s.getAll()); } catch { lost(); } return [...l, ...(mem?.notes || [])]; },
      async drop(no) { if (mem) mem.notes = mem.notes.filter(n => n.no !== no); try { await run('notes', 'readwrite', s => s.delete(no)); } catch { /* удалять нечего */ } },
      // Сервер снимки обратно не отдаёт, поэтому последние 60 отправленных остаются здесь: номер на сервере → картинка.
      async sent(no, shot) { try { await run('sent', 'readwrite', s => s.put(shot, no)); const l = await run('sent', 'readonly', s => s.getAllKeys()); if (l.length > 60) await run('sent', 'readwrite', s => s.delete(IDBKeyRange.upperBound(l.at(-61)))); } catch { /* обойдёмся без миниатюры */ } },
      async shots() { try { const k = await run('sent', 'readonly', s => s.getAllKeys()), v = await run('sent', 'readonly', s => s.getAll()); return new Map(k.map((x, i) => [x, v[i]])); } catch { return new Map(); } },
      async draft(d) { try { return d === undefined ? await run('draft', 'readonly', s => s.get('draft')) : await run('draft', 'readwrite', s => s.put(d, 'draft')); } catch { return null; } },
    };
  })();

  // ---- что происходило на странице: уходит вместе с текстом ----
  // Экраны стола не хранят, что открыто, поэтому запоминаем, с чем их позвали. Чужие файлы при этом не меняются.
  let now = {}; const pick = o => o && typeof o === 'object' ? Object.fromEntries(['id', 'lesson', 'foe', 'n', 'komi', 'handicap', 'color', 'boss'].filter(k => ['string', 'number', 'boolean'].includes(typeof o[k])).map(k => [k, o[k]])) : { id: o };
  for (const k of ['resumeGame', 'startLesson', 'startDrill', 'startFix', 'startDuel', 'startPos', 'startFree', 'startStory', 'startLive', 'startRecord', 'startGame']) { const f = T[k]; if (f) T[k] = function (a, ...x) { now = { how: k, ...pick(a) }; return f.call(this, a, ...x); }; }
  { const f = T.openTable; T.openTable = o => { const api = f(o); now = { ...now, scene: o?.scene, api }; return api; }; }
  const said = s => { const e = $(s); return e ? T.shot.hide(e.innerText.trim().replace(/\s+/g, ' ')).slice(0, 160) : undefined; };
  const table = () => {
    if (!document.body.classList.contains('at-table')) return undefined; const { api, how, ...with_ } = now, tb = api && !api.dead ? api.table : null, saved = T.state.open[with_.id] || (how === 'startPos' ? T.state.open['pos-' + with_.id] : null), steps = $$('#stage .steps i');
    const o = { how, ...with_, title: said('#stage .sheet h2'), says: said('#stage .speech p') || said('#stage .sheet .bubble') || said('#stage .sheet .note'), step: steps.length ? `${steps.findIndex(i => i.classList.contains('at')) + 1}/${steps.length}` : undefined };
    if (tb) { const st = c => [...tb.st].filter(x => x[1] === c).map(x => x[0]).join(' '); Object.assign(o, { board: tb.board?.n, black: st('B'), white: st('W'), last: tb.lastP || undefined, turn: tb.turn || undefined }); }
    if (saved?.log) Object.assign(o, { moves: saved.log.length, log: saved.log.map(m => m.c + (m.p || '--')).join(' ') }); return o;
  };
  const context = () => { const s = T.state.set; return {
    tab: T.tab, args: T.args || [], hash: location.hash, district: T.tab === 'trail' ? T.theme?.id : undefined, scroll: Math.round($('#page').scrollTop), size: [innerWidth, innerHeight], dpr: Math.round(devicePixelRatio * 100) / 100, zoom: visualViewport?.scale, touch: matchMedia('(pointer: coarse)').matches,
    lang: T.i18n.lang, theme: T.theme?.id, tone: document.documentElement.dataset.tone, set: { theme: s.theme, scene: s.scene, board: s.board, stones: s.stones, coords: s.coords, light: s.light, sound: s.sound }, calm: T.calm.matches, browser: navigator.userAgent, server: !!T.api?.on, table: table(), at: new Date().toISOString() }; };
  const pageOf = c => { const x = c.table; return (c.hash || '#' + c.tab) + (x ? ' · ' + [x.title || x.says || t('За столом'), x.step].filter(Boolean).join(', ').slice(0, 90) : ''); };
  const placeOf = p => { const [h, more] = String(p || '').split(' · '), id = h.replace('#', '').split('/')[0], u = T.ui[id]; return [u ? t(u.name) : T.links?.[id] ? t('Партия') : '', more].filter(Boolean).join(': '); };

  // ---- черновик ----
  const fresh = () => ({ text: '', shot: null, marks: [] }); let D = fresh(), view = 'new', back = null, busy = false, lazy = 0;
  const keepDraft = () => { clearTimeout(lazy); lazy = setTimeout(() => { const { find, ...shot } = D.shot || {}; box.draft({ ...D, shot: D.shot ? shot : null }); }, 250); };
  const ready = box.draft().then(d => { if (d && !D.text && !D.shot) D = { ...fresh(), ...d }; });

  // ---- пометки на снимке: обвёл или нажал. Координаты в пикселях страницы, u это размер одного пикселя формы в них ----
  const curve = p => { let s = `M${p[0]}`; for (let i = 1; i < p.length - 1; i++) s += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2},${(p[i][1] + p[i + 1][1]) / 2}`; return s + `L${p.at(-1)}`; };
  const frameOf = (m, u) => { if (!m.pts) return [m.x - 16 * u, m.y - 16 * u, m.x + 16 * u, m.y + 16 * u]; const x = m.pts.map(p => p[0]), y = m.pts.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const ink = (s, marks, u) => marks.map((m, i) => { const r = 12 * u, [cx, cy] = m.pts ? m.pts.reduce((a, b) => b[0] - b[1] > a[0] - a[1] ? b : a) : [m.x + 11 * u, m.y - 11 * u], bx = Math.min(s.w - r - 2 * u, Math.max(r + 2 * u, cx)), by = Math.min(s.h - r - 2 * u, Math.max(r + 2 * u, cy)), shape = m.pts ? `<path d="${curve(m.pts)}"` : `<circle cx="${m.x}" cy="${m.y}" r="${16 * u}"`, line = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
    return `${shape} ${line} stroke="#fff" stroke-width="${8 * u}"/>${shape} ${line} stroke="${RED}" stroke-width="${4 * u}"/>${m.live ? '' : `<circle cx="${bx}" cy="${by}" r="${r}" fill="${RED}" stroke="#fff" stroke-width="${2 * u}"/><text x="${bx}" y="${by}" dy=".36em" text-anchor="middle" fill="#fff" font-family="Nunito, 'Segoe UI', sans-serif" font-weight="800" font-size="${15 * u}">${i + 1}</text>`}`; }).join('');
  const asImage = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };
  async function burn({ shot: s, marks }) { // пометки впечатываются в снимок, чтобы его можно было смотреть чем угодно
    if (!marks.length) return s.url; try { const i = await asImage(s.url), over = await asImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}">${ink(s, marks, Math.max(1, s.w / 1000))}</svg>`)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = i.naturalWidth; c.height = i.naturalHeight; g.drawImage(i, 0, 0); g.drawImage(over, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .86); } catch { return s.url; }
  }
  // Снимок, на котором рисуют. Один и тот же в форме и во весь экран.
  function pad(s, maxW, maxH, changed) {
    const k = Math.min(maxW / s.w, maxH / s.h, 1.5), w = Math.round(s.w * k), h = Math.round(s.h * k), u = 1 / k, p = el(`<div class="fb-pic" style="width:${w}px;height:${h}px"><img src="${s.url}" alt="${esc(t('Снимок страницы'))}" draggable="false"><svg viewBox="0 0 ${s.w} ${s.h}" aria-hidden="true"></svg></div>`), over = $('svg', p); let live = null;
    const draw = () => { over.innerHTML = ink(s, live ? [...D.marks, { pts: live, live: 1 }] : D.marks, u); }; draw(); p.redraw = draw; if (!changed) return p; p.classList.add('can');
    const at = e => { const r = p.getBoundingClientRect(); return [Math.round(Math.min(s.w, Math.max(0, (e.clientX - r.left) * u))), Math.round(Math.min(s.h, Math.max(0, (e.clientY - r.top) * u)))]; };
    p.onpointerdown = e => { if (e.button || live) return; e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch { /* палец уже убрали */ } live = [at(e)]; };
    p.onpointermove = e => { if (!live) return; const q = at(e), l = live.at(-1); if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 3 * u) { live.push(q); draw(); } };
    p.onpointercancel = () => { live = null; draw(); };
    p.onpointerup = () => { if (!live) return; const l = live, f = frameOf({ pts: l }, u), small = Math.max(f[2] - f[0], f[3] - f[1]) < 10 * u, m = small || l.length < 3 ? { x: l[0][0], y: l[0][1] } : { pts: l }; live = null; const [cx, cy] = m.pts ? [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2] : [m.x, m.y]; m.on = s.find?.(cx, cy); if (document.body.classList.contains('at-table') && /desk|bv|canvas/.test(m.on || '')) try { m.point = now.api?.table.s.pick(cx, cy) || undefined; } catch { /* доска уже другая */ } D.marks.push(m); keepDraft(); draw(); changed(); };
    return p;
  }

  // ---- форма ----
  const F = document.body.appendChild(el('<section id="fb" class="fb-at" data-noshot role="dialog" hidden></section>')), opener = document.body.appendChild(el(`<button id="fb-open" data-noshot aria-expanded="false" aria-controls="fb">${I.note}<span></span></button>`)), toast = document.body.appendChild(el('<div id="fb-toast" class="fb-at" data-noshot role="status" hidden></div>'));
  const field = () => $('textarea', F), shown = () => !F.hidden, tool = (k, icon, label, key = '') => `<button class="alt" data-fb="${k}">${I[icon]}<span>${esc(label)}</span>${key && `<kbd>${key}</kbd>`}</button>`;
  function draw() {
    F.setAttribute('aria-label', t('Замечание')); F.dataset.view = view;
    F.innerHTML = `<header><div class="seg" role="radiogroup" aria-label="${esc(t('Замечания'))}"><button role="radio" data-fb="new" aria-checked="${view === 'new'}">${esc(t('Новое'))}</button><button role="radio" data-fb="mine" aria-checked="${view === 'mine'}">${esc(t('Мои замечания'))}</button></div><button class="alt fb-x" data-fb="close" aria-label="${esc(t('Закрыть'))}" title="${esc(t('Закрыть'))} (Esc)">${I.off}</button></header>`;
    if (view === 'mine') { F.append(el('<div class="fb-list"></div>')); return mine(); }
    F.append(el(`<textarea rows="3" maxlength="4000" aria-label="${esc(t('Замечание'))}" placeholder="${esc(t('Что не так или что улучшить?'))}"></textarea>`), el('<div class="fb-shot"></div>'), el(`<footer><button class="go wide" data-fb="send">${esc(t('Отправить'))}<kbd>Ctrl Enter</kbd></button></footer>`), el(`<p class="soft fb-with">${esc(t('Вместе с текстом уйдут раздел, размер окна и ошибки страницы. Имя и пароли на снимке закрыты.'))}</p>`));
    const f = field(); f.value = D.text; f.oninput = () => { D.text = f.value; keepDraft(); }; drawShot();
  }
  function drawShot(note = '') {
    const h = $('.fb-shot', F); if (!h) return; h.innerHTML = ''; const s = D.shot;
    if (!s) { h.append(el(tool('shoot', 'cam', busy ? t('Снимаем…') : t('Снять страницу'), 'F2'))); h.firstChild.classList.add('wide'); if (note) h.append(el(`<p class="note bad">${esc(note)}</p>`)); if (note && T.shot.canScreen()) h.append(el(tool('screen', 'cam', t('Снять через браузер')))); return; }
    const tall = s.h > s.w, w = h.clientWidth || 392, room = Math.min(330, Math.max(170, (parseFloat(getComputedStyle(F).maxHeight) || innerHeight - 110) - 446)), p = pad(s, tall ? w * .5 : w, tall ? 300 : room, marked); h.classList.toggle('tall', tall);
    h.append(p, el(`<div class="fb-hint"><p class="soft"></p>${tool('undo', 'undo', t('Убрать метку'))}</div>`), el(`<div class="fb-tools">${tool('big', 'big', t('Крупнее'))}${tool('shoot', 'again', t('Переснять'))}${tool('off', 'off', t('Убрать'))}</div>`)); marked();
  }
  const marked = () => { const n = D.marks.length, p = $('.fb-hint > p', F), u = $('[data-fb=undo]', F); $('.fb-shot .fb-pic', F)?.redraw(); if (p) p.textContent = n ? t('{n} метка|{n} метки|{n} меток', { n }) : t('Обведите место или нажмите на него'); if (u) u.hidden = !n; };
  const undo = () => { D.marks.pop(); keepDraft(); marked(); };

  async function shoot(how) {
    if (busy) return; busy = true; const b = $('[data-fb=shoot] span', F), was = b?.textContent; if (b) b.textContent = t('Снимаем…'); await new Promise(r => setTimeout(r)); // надпись успевает смениться
    let note = ''; try { const ctx = context(), s = await (how || T.shot)(); D.shot = { ...s, ctx }; D.marks = []; keepDraft(); } catch (e) { console.warn(e); note = how ? '' : t('Снимок не получился. Опишите словами или снимите через браузер.'); }
    busy = false; if (b?.isConnected) b.textContent = was; drawShot(note); if (!touch.matches) field()?.focus({ preventScroll: true }); // на телефоне фокус поднял бы клавиатуру поверх снимка
  }

  function enlarge(src) { // во весь экран: свой снимок с пометками или снимок из списка
    const s = src || D.shot, d = el(`<div id="fb-big" data-noshot role="dialog" aria-modal="true" aria-label="${esc(t('Снимок страницы'))}"><div class="fb-room"></div><div class="fb-bar">${src ? '' : `<span class="soft">${esc(t('Обведите место или нажмите на него'))}</span>${tool('undo', 'undo', t('Убрать метку'))}`}<button class="go" data-fb="done">${esc(src ? t('Закрыть') : t('Готово'))}</button></div></div>`), un = $('[data-fb=undo]', d);
    document.body.append(d); const lay = () => { const r = $('.fb-room', d), p = src ? el(`<div class="fb-pic"><img src="${s.url}" alt="${esc(t('Снимок страницы'))}"></div>`) : pad(s, r.clientWidth, r.clientHeight, sync); r.replaceChildren(p); }, sync = () => { if (un) un.hidden = !D.marks.length; marked(); }; lay(); sync();
    const close = () => { removeEventListener('resize', lay); d.remove(); (field() || F).focus({ preventScroll: true }); }; addEventListener('resize', lay);
    d.onclick = e => { const k = e.target.closest('[data-fb]')?.dataset.fb; if (k === 'done' || (src && !k)) close(); else if (k === 'undo') { undo(); $('.fb-pic', d).redraw(); sync(); } }; d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const l = $$('button:not([hidden])', d), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length]?.focus(); } }; $('.go', d).focus();
  }

  // ---- отправка ----
  let line = Promise.resolve(), later = 0; // по одному и по порядку. Не вышло: ждёт в браузере и пробует снова
  const post = n => T.api.post('feedback', { text: n.text.length > 1 ? n.text : `${n.text} ${t('Снимок без текста')}`.trim(), shot: n.shot, page: n.page, ctx: n.ctx });
  const flush = () => line = line.then(() => (navigator.locks ? f => navigator.locks.request('tropa-feedback', f) : f => f())(async () => {
    const got = new Map(); if (!T.api?.on) return got; clearTimeout(later);
    for (const n of await box.all()) {
      try { const r = await post(n).catch(e => { if (!n.shot || !/^(shot_bad|shot_big|big)$/.test(e.code)) throw e; return post({ ...n, shot: null, ctx: { ...n.ctx, noShot: e.code } }); }); got.set(n.no, r.no); await box.drop(n.no); if (n.shot) await box.sent(r.no, n.shot); }
      catch (e) { console.warn('Замечание пока не ушло:', e.code || e.message); later = setTimeout(flush, Math.max(5, e.data?.wait || 60) * 1000); break; }
    } return got; })).catch(() => new Map());
  async function send() {
    const f = field(), text = f.value.trim(); if (busy) return; if (text.length < 2 && !D.shot) { f.focus(); if (!T.calm.matches) f.animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), 320); return; }
    const d = D, c = { ...(d.shot?.ctx || context()), errors: T.errors.map(e => ({ ...e, msg: T.shot.hide(e.msg) })) }; if (d.shot) Object.assign(c, { shot: { w: d.shot.w, h: d.shot.h, ms: d.shot.ms, how: d.shot.how }, marks: d.marks.map((m, i) => { const b = frameOf(m, 1).map(Math.round); return { no: i + 1, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1], on: m.on, point: m.point }; }) });
    D = fresh(); clearTimeout(lazy); box.draft(D); close(); say(t('Записываем…'));
    const key = await box.add({ text, page: pageOf(c), ctx: c, shot: d.shot ? await burn(d) : null, at: Date.now() }), sent = T.api?.on ? await Promise.race([flush(), T.sleep(6000).then(() => new Map())]) : null, no = sent?.get(key);
    if (no != null || !sent) say(t('Записано, №{no}', { no: no ?? key }), true); else say(t('Записано. Отправим чуть позже.'), true);
  }
  let gone = 0; const say = (s, more) => { clearTimeout(gone); if (shown()) return; toast.innerHTML = `<i>${I.ok}</i><b>${esc(s)}</b>${more ? `<button class="alt" data-fb="more">${esc(t('Ещё одно'))}<kbd>F2</kbd></button>` : ''}`; toast.hidden = false; const hide = () => { if (toast.matches(':hover, :focus-within')) gone = setTimeout(hide, 1500); else toast.hidden = true; }; if (more) gone = setTimeout(hide, 5000); };
  toast.onclick = e => { if (e.target.closest('button')) open(); };

  // ---- мои замечания ----
  async function mine() {
    const h = $('.fb-list', F), [here, shots] = await Promise.all([box.all(), box.shots()]), local = here.reverse(); let far = T.api?.on ? null : [], err = false;
    const row = (n, i) => `<li>${n.shot ? `<button class="fb-th" data-i="${i}" aria-label="${esc(t('Снимок к замечанию {no}', { no: n.no }))}"><img src="${esc(n.shot)}" alt="" loading="lazy"></button>` : `<i class="fb-th">${I.note}</i>`}<div><p class="fb-no">${n.wait ? '' : `<b>№${esc(n.no)}</b>`}<span class="${n.done ? 'is-done' : ''}">${esc(n.done ? t('сделано') : n.wait ? t('не отправлено') : t('ждёт'))}</span><time>${n.at ? esc(T.date(n.at)) : ''}</time></p><p>${esc(n.text || t('Снимок без текста'))}</p>${n.reply ? `<p class="fb-re">${esc(n.reply)}</p>` : ''}<small class="soft">${esc(placeOf(n.page))}</small></div></li>`;
    const put = () => { if (!h.isConnected) return; const all = [...local.map(n => ({ ...n, wait: T.api?.on })), ...(far || [])];
      h.innerHTML = all.length ? `<ol>${all.map(row).join('')}</ol>` : far ? `<p class="soft fb-none">${esc(t('Замечаний пока нет.'))}</p>` : ''; h.onclick = e => { const b = e.target.closest('[data-i]'); if (b) enlarge({ url: all[+b.dataset.i].shot }); };
      const why = err ? t('Сервер не отвечает. Показаны только неотправленные.') : !local.length ? '' : box.weak ? t('Браузер не даёт хранить данные: замечания пропадут, когда вы закроете страницу. Скачайте их.') : T.api?.on ? t('Неотправленные уйдут сами, когда сервер их примет.') : t('Замечания лежат в этом браузере. Скачайте файл и передайте разработчику.');
      $('.fb-save', F)?.remove(); if (why) F.append(el(`<div class="fb-save"><p class="soft">${esc(why)}</p>${local.length ? `<button class="alt" data-fb="save">${I.save}<span>${esc(t('Скачать все'))}</span></button>` : ''}</div>`)); };
    put(); if (far) return; try { far = ((await T.api.get('feedback')).items || []).map(n => ({ ...n, shot: typeof n.shot === 'string' ? n.shot : n.shot && shots.get(n.no) })).sort((a, b) => b.no - a.no); } catch { far = []; err = true; } put();
  }
  async function save() { // один файл: человеку это страница со снимками, программе JSON внутри неё
    const l = await box.all(), data = l.map(({ shot, ...n }) => ({ ...n, at: new Date(n.at).toISOString(), shot: shot ? `#shot-${n.no}` : null })), day = new Date().toISOString().slice(0, 10);
    const html = `<!DOCTYPE html><html lang="${T.i18n.lang === 'zh' ? 'zh-CN' : 'ru'}"><meta charset="utf-8"><title>${esc(t('Замечания к «Тропе го»'))} ${day}</title><style>body{font:17px/1.5 system-ui,sans-serif;max-width:1100px;margin:32px auto;padding:0 20px;color:#1f2a4d}article{margin:0 0 48px;padding-top:24px;border-top:3px solid #d3e2c6}h2{margin:0}p{white-space:pre-wrap;font-size:19px}img{max-width:100%;border:2px solid #d3e2c6;border-radius:12px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;background:#eef6e6;padding:16px;border-radius:12px}</style><h1>${esc(t('Замечания к «Тропе го»'))}</h1>
${l.map(n => `<article id="note-${n.no}"><h2>№${n.no}</h2><small>${new Date(n.at).toLocaleString('ru-RU')}, ${esc(n.page)}</small><p>${esc(n.text)}</p>${n.shot ? `<img id="shot-${n.no}" src="${n.shot}" alt="">` : ''}<details><summary>${esc(t('Подробности'))}</summary><pre>${esc(JSON.stringify(n.ctx, null, 1))}</pre></details></article>`).join('\n')}
<script type="application/json" id="tropa-feedback">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></html>`;
    const a = el(`<a download="tropa-zamechaniya-${day}.html"></a>`); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  }

  // ---- открыть и закрыть ----
  let left = 0, keys = false; const mark = () => { left = Date.now(); }; // человек сам ушёл из поля, а не экран забрал фокус
  function open() { ready.then(() => { if (view === 'new' && shown() && field() && !field().value && D.text) draw(); }); if (!shown()) { back = document.activeElement; keys = document.body.classList.contains('by-keys'); clearTimeout(gone); toast.hidden = true; F.hidden = false; opener.setAttribute('aria-expanded', 'true'); view = 'new'; draw(); T.shot.warm(); } const f = field(); if (f) { f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); } }
  function close() { if (!shown()) return; mark(); F.hidden = true; opener.setAttribute('aria-expanded', 'false'); document.body.classList.toggle('by-keys', keys); /* печатал в форме, а не играл с клавиатуры: рамка вокруг доски не нужна */ if (back?.isConnected && back !== document.body) back.focus({ preventScroll: true }); else document.activeElement?.blur(); back = null; }
  T.feedback = () => shown() ? close() : open(); opener.onclick = T.feedback;
  F.onclick = e => { const k = e.target.closest('[data-fb]')?.dataset.fb; if (k === 'close') close(); else if (k === 'new' || k === 'mine') { view = k; draw(); field()?.focus({ preventScroll: true }); } else if (k === 'shoot') shoot(); else if (k === 'screen') shoot(T.shot.screen); else if (k === 'undo') undo(); else if (k === 'big') enlarge(); else if (k === 'off') { D.shot = null; D.marks = []; keepDraft(); drawShot(); field().focus({ preventScroll: true }); } else if (k === 'send') send(); else if (k === 'save') save(); };
  F.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (view === 'new') send(); } else if (e.key === 'Tab') mark(); }; // Esc в форме закрывает форму, а не стол
  addEventListener('pointerdown', mark, true);
  addEventListener('keydown', e => { if (e.key !== 'F2' || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey || e.repeat) return; e.preventDefault(); if ($('#fb-big')) return; if (shown() && view === 'new') shoot(); else { if (shown()) { view = 'new'; draw(); } open(); } }, true);
  // Урок и партия ставят фокус на свои кнопки, когда меняется шаг. Пока человек пишет, поле его не отдаёт.
  F.addEventListener('focusout', e => { if (e.target.localName !== 'textarea' || Date.now() - left < 400 || !e.relatedTarget?.closest('#stage, #page')) return; queueMicrotask(() => { if (shown()) field()?.focus({ preventScroll: true }); }); });

  // Кнопка всегда в правом нижнем углу, форма растёт от неё вверх. На телефоне клавиатура закрывает низ окна: тогда форма встаёт над ней.
  const label = () => { opener.title = `${t('Замечание')} (F2)`; opener.setAttribute('aria-label', t('Замечание')); $('span', opener).textContent = t('Замечание'); };
  const fit = () => { const v = visualViewport, under = innerHeight - v.height - v.offsetTop; F.style.setProperty('--fb-kb', `${under > 80 && v.scale < 1.05 ? Math.round(under) : 0}px`); }; if (window.visualViewport) ['resize', 'scroll'].forEach(k => visualViewport.addEventListener(k, fit));
  T.on('lang', () => { label(); if (shown()) { draw(); field()?.focus({ preventScroll: true }); } }); T.i18n.ready.then(label);
  T.on('user', flush); addEventListener('online', flush); T.api?.ready?.then(flush);
})();
