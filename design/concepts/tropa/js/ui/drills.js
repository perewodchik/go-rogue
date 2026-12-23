// Задачи. Сверху то, что нужно сейчас, и что даст следующий урок. Ниже темы, позиции и старые сборники.
(() => {
  const T = window.Tropa, C = window.TropaContent, { $, esc, el } = T, t = (...a) => T.t(...a), e = (...a) => esc(t(...a));
  const OLD = () => [[t('Гокё Сюмё'), 'классика: Гокё Сюмё'], [t('Сюаньсюань цицзин'), 'классика: Сюаньсюань цицзин'], [t('Хацуёрон'), 'классика: Хацуёрон']];

  function now() { // одна главная кнопка: начатая смесь, новая смесь, ошибки или урок
    const left = T.mixLeft(), hand = T.skills.mix(), slips = T.state.fix.filter(f => T.fixStep(f)), n = slips.length, due = T.topics.filter(x => T.skills.of(x.id).due).length;
    const again = n ? [t('Повторить {n} ошибку|Повторить {n} ошибки|Повторить {n} ошибок', { n }), () => T.startFix()] : null, pile = l => l.map(T.fixStep).filter(s => s?.d && (s.d.b.length || s.d.w.length)).slice(0, 3);
    if (left) return { h: t('Смесь не закончена'), p: t('Осталась {n} задача. Можно продолжить с того же места.|Осталось {n} задачи. Можно продолжить с того же места.|Осталось {n} задач. Можно продолжить с того же места.', { n: left }), go: [t('Продолжить'), () => T.startMix()], alt: again, pile: pile(T.skills.ready().$.mix.items) };
    if (hand.length) return { h: t('Смесь из {n} задачи|Смесь из {n} задач|Смесь из {n} задач', { n: hand.length }), p: due ? t('Начнём с темы, которую пора освежить. Название узнаете после ответа.|Начнём с {n} тем, которые пора освежить. Названия узнаете после ответа.|Начнём с {n} тем, которые пора освежить. Названия узнаете после ответа.', { n: due }) : t('Темы перемешаны, название узнаете после ответа. Так видно, находите ли вы приём сами.'), go: [t('Решать смесь'), () => T.startMix(hand)], alt: again, pile: pile(hand) };
    if (n) return { h: t('{n} задача на повторение|{n} задачи на повторение|{n} задач на повторение', { n }), p: t('Здесь то, что не получилось с первого раза.'), go: [t('Решать'), () => T.startFix()], pile: pile(slips) };
    const any = T.topics.find(x => T.skills.tasks(x.id).length); if (any) return { h: t(any.t), p: t('Когда откроется вторая тема, здесь появится смесь.'), go: [t('Решать задачи'), () => T.startTopic(any.id)], pile: pile(T.skills.tasks(any.id)) };
    const l = '0.02', k = T.route.filter(x => !T.isDone(x.id)).findIndex(x => x.lesson === l); return { first: true, h: t('Задачи приходят из уроков'), p: k > 0 ? t('Первые откроет урок «{l}», до него {n} шаг по тропе.|Первые откроет урок «{l}», до него {n} шага по тропе.|Первые откроет урок «{l}», до него {n} шагов по тропе.', { l: t(T.lesson(l).t), n: k }) : t('Первые откроет урок «{l}».', { l: t(T.lesson(l).t) }), go: [t('На тропу'), () => T.go('trail')], pile: C.pick[l].map(d => ({ d })) };
  }
  function ahead() { // что даст следующий урок
    const todo = T.route.filter(s => !T.isDone(s.id)), first = todo.find(s => s.lesson); if (!first) return null;
    const gift = l => ({ n: (C.pick[l] || []).length, pos: C.drills.filter((_, i) => T.posLesson(i) === l).length }), s = todo.find(x => x.lesson && (gift(x.lesson).n || gift(x.lesson).pos)) || first, g = gift(s.lesson), tp = T.topicOf(s.lesson), steps = todo.indexOf(s), no = T.route.filter(x => x.lesson && x.d === s.d).indexOf(s) + 1;
    return { no, s, steps, title: t(T.lesson(s.lesson).t), what: g.n ? t('Добавит {n} задачу в тему «{t}».|Добавит {n} задачи в тему «{t}».|Добавит {n} задач в тему «{t}».', { n: g.n, t: tp ? t(tp.t) : t(T.lesson(s.lesson).t) }) : g.pos ? t('Откроет {n} позицию, которую можно доиграть.|Откроет {n} позиции, которые можно доиграть.|Откроет {n} позиций, которые можно доиграть.', { n: g.pos }) : dot(t(T.lesson(s.lesson).skill)), when: steps ? t('До него {n} шаг по тропе|До него {n} шага по тропе|До него {n} шагов по тропе', { n: steps }) : t('Следующий урок') };
  }
  const dot = x => /[.!?。⟧]$/.test(x) ? x : x + '.';

  const topic = tp => {
    const s = T.skills.of(tp.id), own = tp.drills.filter(T.isDone).flatMap(l => C.pick[l].map((_, i) => ({ lesson: l, i }))), list = own.length ? own : T.skills.tasks(tp.id, 99), k = list.filter(q => T.skills.has(tp.id, q)).length;
    if (!list.length) return `<li class="dr-q off"><b>${esc(t(tp.t))}</b><small>${esc(T.topicSoon(tp))}</small></li>`;
    const see = q => { const d = T.fixStep(q).d; return d.b.length + d.w.length > 0; }, pic = list.find(q => !T.skills.has(tp.id, q) && see(q)) || list.find(see), p = C.drills[tp.pos[0]]; return `<li><button class="dr-q" data-topic="${tp.id}">${T.mini(pic ? T.fixStep(pic).d : { n: 9, b: p.black, w: p.white }, { size: 76 })}<span><b>${esc(t(tp.t))}</b>${s.due ? `<small class="due">${esc(t('Пора освежить'))}` : `<small>${esc(t('Решено {k} из {n}', { k, n: list.length }))}`}</small></span>${T.rank(tp.id)}</button></li>`;
  };
  const place = (i, next) => { const p = C.drills[i], id = T.posLesson(i), open = T.isDone(id), won = T.isDone('pos-' + i); return `<li><button class="dr-q dr-pos ${open ? '' : 'off'} ${!open && i !== next ? 'far' : ''}" data-pos="${i}" ${open ? '' : 'disabled'}>${T.mini({ n: 9, b: p.black, w: p.white }, { size: 84 })}<span><b>${esc(t(p.title))}</b><small>${open ? won ? esc(t('Доиграна с победой')) : esc(t(p.goal)) : esc(t('После урока «{l}»', { l: t(T.lesson(id).t) }))}</small></span></button></li>`; };

  T.ui.drills = { name: 'Задачи', mount(page) {
    const n = now(), a = n.first ? null : ahead(), all = C.drills.map((_, i) => i).filter(i => T.route.some(s => s.lesson === T.posLesson(i))), far = C.drills.length - all.length, // позиции следующих районов: одной строкой
      isOpen = i => +!!T.isDone(T.posLesson(i)), reach = i => T.route.findIndex(s => s.lesson === T.posLesson(i)) + 1 || 999, plays = all.sort((x, y) => isOpen(y) - isOpen(x) || reach(x) - reach(y)), next = plays.find(i => !isOpen(i));
    const box = el(`<div class="wrap drills"><div class="dr-top"><section class="nowbar"><div><h1>${esc(n.h)}</h1><p>${esc(n.p)}</p><div class="row"><button class="go" data-do="go">${esc(n.go[0])}</button>${n.alt ? `<button class="alt" data-do="alt">${esc(n.alt[0])}</button>` : ''}</div></div>${n.pile.length ? `<div class="dr-pile">${n.pile.map(s => T.mini(s.d, { size: 148 })).join('')}</div>` : ''}</section>
      ${a ? `<section class="dr-soon"><p class="nowbar-lead">${esc(a.when)}</p><div><i class="dr-num">${a.no}</i><h2>${esc(a.title)}</h2></div><p>${esc(a.what)}</p><button class="alt" data-do="soon">${a.steps ? esc(t('На тропу')) : esc(t('Начать урок'))}</button></section>` : ''}</div>
      <h2 class="dr-head">${esc(t('По темам'))}</h2><div class="dr-themes"></div>
      <h2 class="dr-head">${esc(t('Доиграть позицию'))}</h2><ul class="dr-places">${plays.map(i => place(i, next)).join('')}</ul>${far ? `<p class="dr-far">${esc(t('Ещё {n} позиция откроется в районе «{d}».|Ещё {n} позиции откроются в районе «{d}».|Ещё {n} позиций откроются в районе «{d}».', { n: far, d: t(T.district('temple').name) }))}</p>` : ''}
      <h2 class="dr-head">${esc(t('Старые сборники'))}</h2><section class="dr-olds"><ul>${OLD().map(([x, k]) => `<li><b>${esc(x)}</b><span>${esc(t('{n} задача|{n} задачи|{n} задач', { n: C.topics[k] }))}</span></li>`).join('')}</ul><p class="soft">${esc(t('Откроются в районе «{d}»: они рассчитаны на первый дан.', { d: t(T.district('salon').name) }))}</p></section></div>`); page.append(box);
    const groups = T.topicGroups.map(g => el(`<section class="dr-group"><h3>${e(g.t)}</h3><ul>${T.topics.filter(x => x.g === g.id).map(topic).join('')}</ul></section>`)), stop = T.watchWidth(box, w => { const x = getComputedStyle(box), in_ = w - parseFloat(x.paddingLeft) - parseFloat(x.paddingRight); T.stack($('.dr-themes', box), groups, in_ >= 1100 ? 3 : in_ >= 680 ? 2 : 1); });
    box.onclick = ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (d.topic) T.startTopic(d.topic); else if (d.pos) T.startPos(+d.pos); else if (d.do === 'soon') a.steps ? T.go('trail') : T.start(a.s.id); else n[d.do][1](); };
    return stop;
  } };
})();
