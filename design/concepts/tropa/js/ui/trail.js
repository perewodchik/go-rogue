// Экран «Тропа». Один район это одна страница: рисунок места, дорога с шагами, внизу ворота в следующий район (js/ui/gate.js).
// Где что стоит и весь пейзаж: js/ui/land.js. Здесь состояния шагов, карточки, колонки по бокам и прогулка взгляда.
// Шаги и ветки: js/data/world.js.
(() => {
  const T = window.Tropa, { $, $$, esc, el, t } = T, C = window.TropaContent, P2 = Math.PI / 2;
  T.face = (id, extra = '') => { const p = T.people[id], c = p ? p.color : T.faces[id]; return `<i class="face ${extra}" style="--c:${c};--i:url(${T.img((p ? p.img : id) + '@s') || T.img(p ? p.img : id)})"></i>`; };
  const I = {
    talk: '<svg viewBox="0 0 40 40" fill="currentColor"><circle cx="10" cy="21" r="4.4"/><circle cx="20" cy="21" r="4.4"/><circle cx="30" cy="21" r="4.4"/></svg>',
    ok: '<svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l4 4 8-9"/></svg>',
    drill: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 4v32M4 20h32"/><circle cx="20" cy="20" r="8" fill="currentColor"/></svg>',
    pos: '<svg viewBox="0 0 40 40"><circle cx="14" cy="20" r="11" fill="currentColor"/><circle cx="26" cy="20" r="11" fill="#fff" stroke="currentColor" stroke-width="3"/></svg>',
    page: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M20 11C15 7 10 7 5 9v21c5-2 10-2 15 2 5-4 10-4 15-2V9c-5-2-10-2-15 2zM20 11v21"/></svg>',
    down: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v13M4 10l6 6 6-6"/></svg>',
    back: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.500 4l-6 6 6 6"/></svg>', next: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.500 4l6 6-6 6"/></svg>',
  };
  T.icons = I;
  const count = (n, s) => t(s, { n }), kyuText = k => t('около {k} кю', { k });

  // ---- место на странице: слева список районов, справа карточка шага, между ними дорога ----
  const frame = page => { const P = page.clientWidth, R = P >= 1240 ? 364 : 0, L = P >= 1560 ? 312 : 0; return { P, L, R, W: P - L - R, cx: Math.round(L + (P - L - R) / 2), phone: P <= 760 }; }; T.frame = frame;

  // Рисунок района: где он лежит, до какой высоты виден и где на нём кончается дорога. Дальше её продолжает js/ui/land.js.
  const seat = (d, f) => { const { cut, road: [a, b], clear, lean } = T.lands[d.id].vista, w = Math.max(f.P, f.phone ? 760 : 1000), h = w * 756 / 1344, x = Math.max(f.P - w, Math.min(0, f.cx - w * (a + b) / 2)), top = Math.max(0, Math.round((f.phone ? 116 : 236) - clear * h)); return { left: Math.round(x), top, w, h, low: Math.round(top + cut * h), x: x + w * (a + b) / 2 - f.cx, wide: w * (b - a), lean }; };
  T.seat = seat;
  T.under = n => { const rec = T.state.beat[n.id]; return n.boss ? (rec ? t('Босс, побед {a} из 2', { a: Math.min(rec.w, 2) }) : t('Босс, до двух побед')) : n.duel ? t(T.people[n.duel].name) : ''; };

  // ---- состояние ветки ----
  const lessonOfPos = i => C.lessons.find(l => l.t === C.drills[i].lesson)?.id; T.posLesson = lessonOfPos;
  const notesOf = who => { const l = C.book.filter(b => b.parts && T.byName[b.who] === who && b.stage <= Math.max(T.here().chapter, T.people[who] ? (T.route.find(s => s.duel === who)?.d.chapter ?? 0) : 0)); return { all: l, have: l.filter(b => T.state.notes.includes(b.t)) }; };
  const pageOf = id => window.TropaManual?.pages.find(p => p.id === id);
  const spurState = (q, from) => { const open = T.isDone(from); if (q.notes) { const { all, have } = notesOf(q.notes); return !have.length ? 'lock' : have.length === all.length ? 'done' : 'open'; } if (q.drill) return T.state.done['drill-' + q.drill] ? 'done' : T.isDone(q.drill) ? 'open' : 'lock'; if (q.page) return open ? 'open' : 'lock'; return T.state.done['pos-' + q.pos] ? 'done' : T.isDone(lessonOfPos(q.pos)) || open ? 'open' : 'lock'; };
  const spurName = q => q.notes ? t('Записки') : q.drill ? t('Задачи: {t}', { t: t(T.lesson(q.drill).t) }) : q.page ? t('Учебник: {t}', { t: t(pageOf(q.page)?.t || '') }) : t(C.drills[q.pos].title);

  // ---- верх района: название и рисунок ----
  const total = d => T.districtDone(d), signed = d => !!d.steps && T.isDone(d.steps.at(-1).id);
  const under = d => { const [a, b] = total(d); return d.steps ? t('{a} из {n} урока|{a} из {n} уроков|{a} из {n} уроков', { a, n: b }) : count(b, '{n} урок|{n} урока|{n} уроков'); };
  T.vista = (d, f, v) => { const k = T.districts.indexOf(d), p = T.districts[k - 1], n = T.districts[k + 1], kyu = d.id === 'salon' ? '6–2' : C.program.find(x => x.n === d.stage).kyu.replace(/\s*кю$/, ''), hop = (x, i) => x && !f.L ? `<button class="hop" data-to="${x.id}" aria-label="${esc(t(x.name))}" title="${esc(t(x.name))}">${i}</button>` : '';
    return el(`<header class="vista" style="--pl:${f.L}px;--pr:${f.R}px;height:${v.low}px"><img class="art" src="${T.img(d.art)}" alt="${esc(t('Рисунок: {t}', { t: t(d.name) }))}" style="left:${v.left}px;top:${v.top}px;width:${v.w}px;height:${v.h}px"><div class="title"><div>${hop(p, I.back)}<h1>${esc(t(d.name))}</h1>${hop(n, I.next)}</div><p>${esc(t('{k} кю', { k: kyu }))}<i></i>${esc(under(d))}</p></div></header>`); };

  const tag = (b, title, small, cls) => `<div class="tag ${cls} ${b.how}" style="--x:${Math.round(b.x)};--y:${Math.round(b.y)};--w:${Math.ceil(b.w) + 4}">${esc(title)}${small ? `<small>${esc(small)}</small>` : ''}</div>`;
  function road(d, f, v, next) {
    const q = T.lay(d, f, { x: v.x, w: v.wide, lean: v.lean }), H = Math.round(T.gateRoom(q, f, next)), p = el(`<section class="path" style="height:${H}px">${T.landscape(d, q, f, H)}</section>`); p.lay = q; let num = 0;
    p.insertAdjacentHTML('beforeend', q.signs.map(s => `<div class="sign" style="--x:${s.x};--y:${s.y};--w:${Math.round(s.w)}">${esc(t(s.t))}</div>`).join(''));
    for (const n of q.nodes) { const st = T.status(n.id), title = t(T.title(n)); if (n.lesson) num++; const small = T.under(n);
      p.insertAdjacentHTML('beforeend', `<div class="node ${n.duel ? 'duel' : n.story ? 'tale' : ''} ${n.boss ? 'boss' : ''} is-${st}" data-id="${n.id}" style="--x:${n.x};--y:${n.y};--r:${n.r}">${st === 'now' ? '<i class="ring"></i><i class="ring two"></i>' : ''}<button class="stone" aria-label="${esc(title)}. ${esc(st === 'done' ? t('Пройдено') : st === 'now' ? t('Следующий шаг') : t('Пока закрыто'))}">${n.duel ? T.face(n.duel) : n.story ? I.talk : `<b>${num}</b>`}</button>${n.duel && st === 'done' ? `<i class="won">${I.ok}</i>` : ''}</div>${tag(n.tag, title, small, 'of-' + st)}`); }
    for (const s of q.spurs) { const open = T.isDone(s.at); p.insertAdjacentHTML('beforeend', `<div class="board ${open ? '' : 'of-lock'}" style="--x:${Math.round(s.board.x)};--y:${s.board.y};--w:${Math.round(s.board.w)}">${esc(t(s.t))}</div>`);
      s.pts.forEach((n, j) => { const st = spurState(n, s.at), kind = n.notes ? 'note' : n.drill ? 'drill' : n.page ? 'pg' : 'pos'; p.insertAdjacentHTML('beforeend', `<div class="node br ${kind} is-${st}" data-from="${n.drill ? 'br:' + n.drill : n.pos != null ? 'br:pos-' + n.pos : ''}" data-br="${s.at}/${j}" style="--x:${n.x};--y:${n.y};--r:${q.z.br}"><button class="stone" aria-label="${esc(n.notes ? t('Записки: {t}', { t: t(T.people[n.notes].name) }) : spurName(n))}">${n.notes ? T.face(n.notes) : n.drill ? I.drill : n.page ? I.page : I.pos}</button></div>`); }); }
    if (next) p.append(T.gate(d, next, q, f)); return p;
  }

  // Район, в котором уроков ещё нет: что здесь будет.
  function ahead(d) { const ss = C.program.filter(p => p.n === d.stage || (d.id === 'salon' && p.n === 6)).flatMap(p => p.sections);
    return el(`<div class="ahead"><div class="folk">${d.people.map(p => `<figure>${T.face(p)}<figcaption>${esc(t(T.people[p].name))}<small>${esc(t(T.people[p].who))}</small></figcaption></figure>`).join('')}</div><h2>${esc(t('Чему здесь учат'))}</h2><div class="plan">${ss.map(s => `<article><h3>${esc(t(s.t))}</h3><ul>${s.l.map(l => `<li>${esc(t(l[1]))}</li>`).join('')}</ul></article>`).join('')}</div></div>`); }
  // Рассказ о районе лежит поверх пейзажа, дорога идёт за ним. Высоту знаем только после вставки в страницу.
  const plain = (d, f, v, next) => { const p = el('<section class="path"></section>'), a = ahead(d); p.append(a); p.fit = () => { if (!f.phone) { const r = T.spare(d, f, { x: v.x, wide: v.wide }); a.style.cssText = `width:${Math.round(r.wide)}px;margin-left:${Math.round(f.cx + r.left)}px;--top-w:${Math.round(Math.min(r.top, r.wide))}px`; } const y = a.offsetHeight, q = T.layPlain(d, f, { x: v.x, w: v.wide, lean: v.lean }, y + (next ? 0 : 40)); const H = Math.round(next ? T.gateRoom(q, f, next) : y + 40); p.lay = q; p.style.height = H + 'px'; p.insertAdjacentHTML('afterbegin', T.landscape(d, q, f, H)); if (next) p.append(T.gate(d, next, q, f)); }; return p; };

  // ---- карточка шага ----
  const action = s => { const st = T.status(s.id); return st === 'lock' ? '' : s.lesson ? (st === 'done' ? t('Повторить') : t('Начать урок')) : s.duel ? (T.unfinished?.(s.id) ? t('Продолжить партию') : st === 'done' ? t('Сыграть ещё') : t('Сесть за доску')) : st === 'done' ? t('Посмотреть снова') : t('Подойти'); };
  const about = s => { if (s.lesson) return `<h3>${esc(t(T.title(s)))}</h3><p class="soft">${esc(t(T.lesson(s.lesson).skill))}</p>`;
    if (s.duel) { const p = T.people[s.duel]; return `<div class="row">${T.face(s.duel)}<div><h3>${esc(t(p.name))}</h3><p class="small soft">${esc(t(p.who))}</p></div></div><p>${esc(s.first ? t('Побеждает тот, кто первым снимет камень.') : t(p.play) + '.')}${s.boss ? ' ' + esc(t('До двух побед, без подсказок.')) : ''}</p>`; }
    return `<div class="row"><div class="two-faces">${[...new Set(T.stories[s.id].lines.map(l => l.who))].filter(Boolean).map(f => T.face(f)).join('')}</div><h3>${esc(t(s.t))}</h3></div>`; };
  function pop(node, path, f) {
    $$('.pop').forEach(p => p.remove()); if (path.open === node) { path.open = null; return; } path.open = node;
    const x = +node.style.getPropertyValue('--x'), y = +node.style.getPropertyValue('--y'), r = +node.style.getPropertyValue('--r'), links = []; let h, act;
    if (node.dataset.br) { const [at, j] = node.dataset.br.split('/'), s = path.lay.spurs.find(s => s.at === at), n = s.pts[j], st = spurState(n, at), need = `<p class="small soft">${esc(t('Откроется после шага «{t}».', { t: t(T.title(T.step(at))) }))}</p>`;
      if (n.notes) { const { all, have } = notesOf(n.notes); h = `<h3>${esc(t(s.t))}</h3><p class="small soft">${esc(t('{a} из {n} записки|{a} из {n} записок|{a} из {n} записок', { a: have.length, n: all.length }))}. ${esc(t('Новую дают после каждой партии, даже проигранной.'))}</p>`; have.forEach(b => links.push([t(b.t), () => T.openPage(b.t)])); }
      else if (n.drill) { const l = T.lesson(n.drill), c = C.pick[n.drill].length; h = `<h3>${esc(t(l.t))}</h3><p class="small soft">${esc(count(c, '{n} задача без подсказок|{n} задачи без подсказок|{n} задач без подсказок'))}</p>`; act = st !== 'lock' && [st === 'done' ? t('Решить ещё раз') : t('Решать'), () => { T.from = 'br:' + n.drill; T.startDrill(n.drill); }]; if (!act) h += `<p class="small soft">${esc(t('Откроется после шага «{t}».', { t: t(l.t) }))}</p>`; }
      else if (n.page) { const p = pageOf(n.page); h = `<h3>${esc(t(p?.t || s.t))}</h3><p class="small soft">${esc(p ? t(p.lead) : t('Страница учебника'))}</p>`; act = [t('Открыть учебник'), () => T.go('book/manual/' + n.page)]; }
      else { const p = C.drills[n.pos]; h = `<div class="row">${T.mini({ n: 9, b: p.black, w: p.white })}<div><h3>${esc(t(p.title))}</h3><p class="small soft">${esc(t(p.goal))}</p></div></div>`; act = st !== 'lock' && [T.unfinished?.('pos-' + n.pos) ? t('Продолжить партию') : t('Доиграть'), () => { T.from = 'br:pos-' + n.pos; T.startPos(n.pos); }]; if (!act) h += need; }
    } else { const s = T.step(node.dataset.id), st = T.status(s.id); h = about(s); const a = action(s); act = a && [a, () => T.start(s.id)];
      if (!act) { const c = T.current(), gap = T.route.findIndex(r => r.id === s.id) - T.route.findIndex(r => r.id === c.id) - 1, tt = t(T.title(c)); h += `<p class="small soft">${esc(gap > 0 ? t('Сначала «{t}» и ещё {n} шаг.|Сначала «{t}» и ещё {n} шага.|Сначала «{t}» и ещё {n} шагов.', { t: tt, n: gap }) : t('Сначала «{t}».', { t: tt }))}</p>`; }
      if (s.lesson && st === 'done') { const tp = T.topicOf?.(s.lesson); if (C.pick[s.lesson]) links.push([t('Задачи по теме'), () => { T.from = s.id; T.startDrill(s.lesson); }]); if (tp?.page && pageOf(tp.page)) links.push([t('Страница учебника'), () => T.go('book/manual/' + tp.page)]); }
      if (s.duel && st === 'done') notesOf(s.duel).have.slice(-2).forEach(b => links.push([t(b.t), () => T.openPage(b.t)])); }
    const c = el(`<div class="pop" role="dialog" style="--x:${x};--y:${y + r + 20}">${h}${act ? `<button class="go wide">${esc(act[0])}</button>` : ''}${links.length ? `<div class="links">${links.map(l => `<button>${esc(l[0])}</button>`).join('')}</div>` : ''}</div>`); path.append(c); if (act) { $('.go', c).onclick = act[1]; $('.go', c).focus({ preventScroll: true }); } $$('.links button', c).forEach((b, i) => { b.onclick = links[i][1]; });
    const w = c.offsetWidth / 2, at = f.cx + x, lo = f.L ? f.L + 4 : 12, hi = f.P - (f.R ? f.R + 4 : 12), move = Math.max(lo - at + w, 0) - Math.max(at + w - hi, 0); // без учёта анимации появления
    if (move) { c.style.setProperty('--x', x + move); c.style.setProperty('--tail', `${Math.max(-130, Math.min(130, -move))}px`); }
    const end = path.getBoundingClientRect().top + c.offsetTop + c.offsetHeight, low = innerHeight - (f.phone ? 146 : 30); if (end > low) $('#page').scrollBy({ top: end - low, behavior: T.calm.matches ? 'auto' : 'smooth' });
  }

  // ---- колонки по бокам на широком экране ----
  const places = d => `<aside class="places"><div class="stick"><h2>${esc(t('Дорога в столицу'))}</h2><ol>${T.districts.map((x, i) => { const on = x === d, ok = !!x.steps && (T.here() === x || signed(x) || (i && signed(T.districts[i - 1])) || !i), boss = T.people[x.people.at(-1)]; return `<li class="${ok ? '' : 'far'} ${signed(x) ? 'won-it' : ''}"><button data-to="${x.id}" ${on ? 'aria-current="true"' : ''} style="--c:${T.themes.get(x.id).colors.cloth}"><i>${signed(x) ? I.ok : ''}</i><span>${esc(t(x.name))}<small>${esc(signed(x) ? t('Подпись: {t}', { t: t(boss.name) }) : ok ? under(x) : count(total(x)[1], '{n} урок|{n} урока|{n} уроков'))}</small></span></button></li>`; }).join('')}</ol></div></aside>`;
  const nowCard = d => { const c = T.current(), rows = []; if (!c) return ''; const here = c.d === d, open = T.openGames?.()[0], fix = T.state.fix.length, nx = T.skills?.next?.();
    if (open) rows.push(['open', T.face(open.D.foe), t('{t} ждёт за доской', { t: t(T.people[open.D.foe].name) }), t('Продолжить партию')]); if (fix) rows.push(['fix', `<i class="ic">${I.drill}</i>`, count(fix, '{n} ошибка на повторение|{n} ошибки на повторение|{n} ошибок на повторение'), t('Решить заново')]); if (nx?.topic) rows.push(['skill', `<i class="ic">${I.pos}</i>`, t(nx.topic.t || nx.topic), nx.why || t('Стоит освежить')]);
    return `<aside class="now"><div class="stick"><section class="slab"><p class="kick">${esc(here ? t('Следующий шаг') : t('Ваш шаг в другом районе'))}</p>${about(c)}<button class="go wide" data-start>${esc(here ? action(c) : t('Вернуться к нему'))}</button></section>${rows.length ? `<section class="slab rows">${rows.map(([k, i, a, b]) => `<button data-row="${k}">${i}<span><b>${esc(a)}</b><small>${esc(b)}</small></span></button>`).join('')}</section>` : ''}</div></aside>`; };

  T.start = id => { const s = T.step(id); T.from = id; if (s.lesson) T.startLesson(s); else if (s.story) T.startStory(s); else T.startDuel(s); };

  T.ui.trail = { name: 'Тропа', mount(page, args = []) {
    const back = T.justDone && T.step(T.justDone) || T.from && T.step(T.from), d = T.district(args[0]) || back?.d || T.here(), k = T.districts.indexOf(d), next = T.districts[k + 1], cur = T.current(), fresh = T.justDone; T.setHash(d === T.here() && !args[0] ? 'trail' : 'trail/' + d.id, true); T.args = d === T.here() && !args[0] ? [] : [d.id]; if (T.theme?.id !== d.id) T.applyTheme(d.id); // на тропе цвет всегда от района
    let f = frame(page), box; const now = () => $('.node.is-now', page);
    const build = () => { f = frame(page); box?.remove(); $$('.resume', page).forEach(x => x.remove()); box = el(`<div class="land" data-id="${d.id}" style="--cx:${f.cx}px"></div>`); const v = seat(d, f), body = d.steps ? road(d, f, v, next) : plain(d, f, v, next); box.append(T.vista(d, f, v), body); if (f.R) box.insertAdjacentHTML('beforeend', nowCard(d)); if (f.L) box.insertAdjacentHTML('beforeend', places(d)); page.append(box); body.fit?.();
      if (cur && !f.R) page.append(el(`<button class="go resume" hidden>${I.down}${esc(t(T.title(cur)))}</button>`)); watch(); };
    const spotOf = n => { const y = n.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop; return Math.max(0, n === $('.node', page) ? y + n.offsetHeight + 110 - page.clientHeight : y - page.clientHeight * .46); }; // у первого шага рисунок района остаётся на экране
    const goNow = smooth => { const n = now(); if (n) page.scrollTo({ top: spotOf(n), behavior: smooth ? 'smooth' : 'auto' }); };
    const watch = () => { document.body.classList.toggle('on-art', page.scrollTop < ($('.vista', page)?.offsetHeight || 0) - 130); const b = $('.resume', page); if (!b) return; const n = now(), r = n?.getBoundingClientRect(); const low = $('.ticket', page)?.getBoundingClientRect().top < innerHeight - 90; b.hidden = low || (n ? r.top > 130 && r.top < innerHeight - 60 : false); b.classList.toggle('up', n ? r.top < 130 : k > T.districts.indexOf(cur.d)); };
    build(); page.onscroll = watch; if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (page.contains(box) && T.tab === 'trail') build(); }); // подписи меряются готовым шрифтом
    page.onclick = e => { const go = e.target.closest('[data-to]'); if (go) return go.dataset.to === d.id ? page.scrollTo({ top: 0, behavior: 'smooth' }) : T.travel(d, T.district(go.dataset.to));
      const n = e.target.closest('.node'); if (n) return pop(n, n.closest('.path'), f); if (e.target.closest('.resume')) return cur.d === d ? goNow(!T.calm.matches) : T.travel(d, cur.d); if (e.target.closest('[data-start]')) return cur.d === d ? T.start(cur.id) : T.travel(d, cur.d);
      const row = e.target.closest('[data-row]')?.dataset.row; if (row === 'open') return T.resumeGame(T.openGames()[0].D.id); if (row === 'fix') return T.startFix(); if (row === 'skill') return T.go('me/skills'); if (!e.target.closest('.pop')) { $$('.pop').forEach(p => p.remove()); $$('.path').forEach(p => { p.open = null; }); } };
    let wait = 0, last = page.clientWidth; const fit = () => { if (Math.abs(page.clientWidth - last) < 2) return; clearTimeout(wait); wait = setTimeout(() => { if (T.tab !== 'trail') return; last = page.clientWidth; const at = page.scrollTop / page.scrollHeight; build(); page.scrollTop = at * page.scrollHeight; }, 160); }; addEventListener('resize', fit);
    // Первый вход: место видно целиком, потом взгляд спускается по дороге к своему камню. Любое действие останавливает.
    let walk = 0; const stop = () => { cancelAnimationFrame(walk); walk = 0; }, left = T.from && !fresh && $(`.node[data-id="${T.from}"], .node[data-from="${T.from}"]`, page), gate = $('.gate', page); T.from = null;
    const glide = (to, delay, ms) => { const from = page.scrollTop, t0 = performance.now() + delay, go = time => { const u = Math.min(1, Math.max(0, (time - t0) / ms)); if (u) page.scrollTop = from + (to - from) * (u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2); if (u < 1) walk = requestAnimationFrame(go); }; walk = requestAnimationFrame(go); for (const ev of ['wheel', 'pointerdown', 'keydown']) page.addEventListener(ev, stop, { once: true, passive: true }); };
    const mid = spotOf, signedNow = fresh && d.steps?.at(-1).id === fresh; const n0 = now();
    if (T.arrived === 'gate') page.scrollTop = page.scrollHeight; // пришли назад сквозь ворота
    else if (signedNow && gate) { const b = $(`.node[data-id="${fresh}"]`, page); page.scrollTop = mid(b); gate.classList.add('shut'); if (!T.calm.matches) { glide(page.scrollHeight - page.clientHeight, 1100, 1300); setTimeout(() => { gate.classList.remove('shut'); T.chime(); }, 2300); } else gate.classList.remove('shut'); }
    else if (left) page.scrollTop = mid(left); else if (n0 && (T.walked === d.id || T.calm.matches || document.hidden)) goNow(false); else if (n0) glide(mid(n0), T.arrived ? 1500 : 1000, 1500); T.walked = d.id; T.arrived = false; requestAnimationFrame(watch);
    if (fresh) { const n = $(`.node[data-id="${fresh}"] .stone`, page); T.justDone = null; if (n && !T.calm.matches) { n.animate([{ transform: 'translateY(-60px) scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .7 }, { transform: 'scale(.94)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.4,0,.6,1)' }); setTimeout(() => T.clack(), 330); } }
    return () => { stop(); clearTimeout(wait); document.body.classList.remove('on-art'); removeEventListener('resize', fit); page.onclick = page.onscroll = null; };
  } };
})();
