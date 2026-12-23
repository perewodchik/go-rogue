// Навыки на экране. T.skillsPane(host, { brief }) рисует в host и возвращает уборщика.
// Полный вид: одно предложение «что сейчас полезнее», шесть групп и подробности темы. Краткий: предложение и шесть строк.
// T.rank(тема) рисует четыре ступени камнями на линии: его же берут «Задачи» и листы за столом.
(() => {
  const T = window.Tropa, { $, $$, esc, el } = T, t = (...a) => T.t(...a), e = (...a) => esc(t(...a));
  // from: ступень до урока или задач. Новые камни ложатся на глазах.
  T.rank = (id, { from } = {}) => { const s = T.skills.of(id), f = s.facts[s.level], part = f && !f.off && f.need ? Math.min(1, (f.have || 0) / f.need) : 0; return `<i class="rank" role="img" aria-label="${esc(t('Ступень {k} из {m}', { k: s.level, m: s.max }))}">${Array.from({ length: s.max }, (_, i) => `<b class="${i < s.level ? 'on' : i === s.level && part ? 'part' : ''}${i === 3 ? ' own' : ''}${from != null && i >= from && i < s.level ? ' new' : ''}"${i === s.level && part ? ` style="--p:${Math.round(part * 100)}%"` : ''}></b>`).join('')}</i>`; };
  // Где откроется тема или её продолжение.
  T.topicLater = tp => { const l = tp.lessons.find(x => !T.isDone(x)), d = l ? T.route.find(s => s.lesson === l)?.d : tp.later && T.district(tp.later[0]); return { lesson: l || null, d }; };
  T.topicSoon = tp => { const { lesson, d } = T.topicLater(tp), no = lesson && d === T.here() && T.route.filter(s => s.lesson && s.d === d).findIndex(s => s.lesson === lesson) + 1; return no ? t('Урок {k}', { k: no }) : d ? t(d.name) : ''; }; // коротко: номер камня на этой улице или другая улица
  // Раскладка по столбцам с сохранением порядка: 6 групп встают в 3, 2 или 1 столбец.
  T.stack = (box, list, n) => { const k = `${n}:${list.length}`; if (box.dataset.k === k) return; box.dataset.k = k; const per = Math.floor(list.length / n), cols = Array.from({ length: n }, (_, i) => { const c = el('<div class="col"></div>'); c.append(...list.slice(i * per, i === n - 1 ? undefined : i * per + per)); return c; }); box.replaceChildren(...cols); };
  T.watchWidth = (host, f) => { let was = 0; const go = () => { const w = host.clientWidth; if (w && w !== was) { was = w; f(w); } }, o = new ResizeObserver(go); o.observe(host); go(); return () => o.disconnect(); };

  const HOW = { // что считаем случаем в партии
    atari: () => t('Считаем, когда можно снять чужие камни в атари или спасти свои.'), snap: () => t('Считаем, когда вброс ловит больше камней, чем отдаёт.'), link: () => t('Считаем, когда разрез поставил бы ваши камни в атари.'),
    eyes: () => t('Считаем свои группы от шести камней, которые дожили до подсчёта.'), finish: () => t('Считаем, не осталось ли после вашего паса захвата трёх камней и больше.'),
  };
  const nowBar = (n, small) => { const tp = n.topic; return `<section class="nowbar ${small ? 'small' : ''}"><div><p class="nowbar-lead">${esc(t('Сейчас полезнее всего'))}</p><h2>${tp ? esc(t(tp.t)) : esc(n.act.t)}</h2><p>${esc(n.why)}</p></div><button class="go" data-now>${esc(n.act.t)}</button></section>`; };

  function details(id) {
    const tp = T.topic(id), s = T.skills.of(id), names = T.skills.blank(), later = T.topicLater(tp), pos = T.skills.pos(id), left = pos.find(i => !T.isDone('pos-' + i)) ?? pos[0], can = T.skills.tasks(id).length;
    const lines = s.facts.map((f, i) => `<li class="${f.ok ? 'on' : ''} ${f.off ? 'off' : ''} ${i === 3 ? 'own' : ''}"><i></i><div><b>${esc(names[i])}</b><span>${esc(f.t)}${f.met && !f.ok ? `. ${esc(t('Засчитаем после предыдущей ступени'))}` : ''}</span></div></li>`).join('');
    const where = later.d && (later.lesson ? s.open ? t('Дальше в теме урок «{l}», {d}.', { l: t(T.lesson(later.lesson).t), d: t(later.d.name) }) : t('Откроет урок «{l}», {d}.', { l: t(T.lesson(later.lesson).t), d: t(later.d.name) }) : t('Откроется в районе «{d}».', { d: t(later.d.name) }));
    const fresh = s.due ? t('Пора освежить. Последний верный ответ был {d}.', { d: T.date(s.last) }) : s.dueAt ? t('Держится. Освежить стоит после {d}.', { d: T.date(s.dueAt) }) : '';
    return `<div class="sk-info" data-info="${id}"><h3>${esc(t(tp.t))}</h3>${fresh ? `<p class="sk-fresh ${s.due ? 'due' : ''}">${esc(fresh)}</p>` : ''}${s.open ? `<ol>${lines}</ol>` : ''}${s.open && tp.game ? `<p class="soft small">${esc(HOW[id]())}</p>` : ''}${where ? `<p class="soft small">${esc(where)}</p>` : ''}
      <div class="sk-acts">${can ? `<button class="alt" data-act="tasks">${esc(t('Задачи'))}</button>` : ''}${left != null ? `<button class="alt" data-act="pos" data-i="${left}">${esc(t('Доиграть'))}</button>` : ''}<button class="alt" data-act="page">${esc(t('Страница учебника'))}</button></div></div>`;
  }
  const act = (id, b) => b.dataset.act === 'tasks' ? T.startTopic(id) : b.dataset.act === 'pos' ? T.startPos(+b.dataset.i) : T.go('book/manual/' + T.topic(id).page);

  T.skillsPane = (host, { brief } = {}) => {
    const box = el(`<div class="sk ${brief ? 'brief' : ''}"></div>`); host.append(box); let hint, pick = null, wide = false, stop = null;
    if (brief) {
      const draw = () => { hint = T.skills.next(); box.innerHTML = `${nowBar(hint, true)}<div class="sk-sum">${T.topicGroups.map(g => { const l = T.topics.filter(x => x.g === g.id), open = l.filter(x => T.skills.of(x.id).open).length; return `<button data-all aria-label="${esc(t('{g}. Открыто тем: {k} из {n}', { g: t(g.t), k: open, n: l.length }))}"><b>${e(g.t)}</b><span>${l.map(x => { const s = T.skills.of(x.id); return `<i class="pile4 ${s.open ? '' : 'off'}" title="${e(x.t)}">${Array.from({ length: s.max }, (_, i) => `<b class="${i < s.level ? 'on' : ''}${i === 3 ? ' own' : ''}"></b>`).join('')}</i>`; }).join('')}</span></button>`; }).join('')}</div><button class="alt sk-all" data-all>${esc(t('Все темы'))}</button>`; };
      draw(); box.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if ('now' in b.dataset) hint.act.run(); else T.go('me/skills'); }; const off = T.on('state', () => { if (!document.body.classList.contains('at-table')) draw(); }); return () => { off(); box.remove(); };
    }
    const row = tp => { const s = T.skills.of(tp.id); return `<button class="sk-row ${s.open ? '' : 'off'}" data-id="${tp.id}" aria-expanded="false"><span><b>${esc(t(tp.t))}</b>${s.due ? `<small class="due">${esc(t('Пора освежить'))}</small>` : s.open ? '' : `<small>${esc(T.topicSoon(tp))}</small>`}</span>${s.open ? T.rank(tp.id) : ''}</button>`; };
    const legend = () => `<section class="sk-g sk-key"><h2>${esc(t('Как читать камни'))}</h2><ol>${T.skills.blank().map((n, i) => `<li class="on ${i === 3 ? 'own' : ''}"><i></i><div><b>${esc(n)}</b><span>${[() => esc(t('Прошли уроки темы')), () => esc(t('Решаете задачи, когда тема названа')), () => esc(t('Находите приём в смеси без подсказки')), () => esc(t('Делаете это в своих партиях'))][i]()}</span></div></li>`).join('')}</ol><p class="soft small">${esc(t('Ступени не пропадают. Если тему давно не проверяли, она попросит освежить её.'))}</p></section>`;
    const lay = w => { const n = w >= 700 ? 2 : 1; wide = w >= 1060; box.classList.toggle('wide', wide); const g = $('.sk-groups', box); T.stack(g, wide ? box.groups : [...box.groups, box.key], n); $('.sk-side', box).replaceChildren(...(wide ? [box.key] : [])); show(pick); };
    function show(id) { // подробности: на широком экране третий столбец, на узком под строкой
      pick = id; $$('.sk-info', box).forEach(x => x.remove()); if (wide && !pick) pick = hint.topic?.id || T.topics.find(x => T.skills.of(x.id).open)?.id || 'atari'; $$('.sk-row', box).forEach(r => { r.classList.toggle('at', r.dataset.id === pick); r.setAttribute('aria-expanded', r.dataset.id === pick); }); if (!pick) return;
      const d = el(details(pick)); d.setAttribute('aria-live', 'polite'); if (wide) $('.sk-side', box).prepend(d); else $(`.sk-row[data-id="${pick}"]`, box).after(d);
    }
    const draw = () => {
      stop?.(); hint = T.skills.next(); box.innerHTML = `${nowBar(hint)}<div class="sk-main"><div class="sk-groups"></div><aside class="sk-side"></aside></div>`;
      box.groups = [...T.topicGroups.map(g => el(`<section class="sk-g"><h2>${e(g.t)}</h2>${T.topics.filter(x => x.g === g.id).map(row).join('')}</section>`))]; box.key = el(legend());
      stop = T.watchWidth(box, lay);
    };
    draw(); box.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if ('now' in b.dataset) return hint.act.run(); if (b.dataset.act) return act(b.closest('.sk-info').dataset.info, b); if (b.dataset.id) show(!wide && pick === b.dataset.id ? null : b.dataset.id); };
    const off = T.on('state', () => { if (!document.body.classList.contains('at-table')) draw(); }); return () => { off(); stop?.(); box.remove(); };
  };
})();
