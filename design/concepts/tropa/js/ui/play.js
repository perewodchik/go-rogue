// Партия: соперники с тропы (#play), друг по ссылке (#play/friend), OGS и записи (#play/live). Экран доски у них один и тот же.
(() => {
  const T = window.Tropa, C = window.TropaContent, { $, $$, esc, el, t } = T; let who = null, want = null; const opt = { n: 9, color: 'B', handicap: 0 };
  // Из других разделов: T.livePlay() сразу открывает OGS, даже если следом позовут T.go('play').
  T.livePlay = () => { want = 'live'; setTimeout(() => { want = null; }); T.go('play/live'); };
  const met = T.met = id => T.route.some(s => s.duel === id && (T.isDone(s.id) || T.current()?.id === s.id)) || Object.keys(T.state.beat).some(k => T.step(k)?.duel === id);
  const seg = (k, label, items, cls = '') => `<div class="pick-row ${cls}"><span>${esc(label)}</span><div class="seg" role="radiogroup" aria-label="${esc(label)}">${items.map(([v, x]) => `<button role="radio" aria-checked="${opt[k] === v}" data-k="${k}" data-v="${v}">${esc(x)}</button>`).join('')}</div></div>`;
  // Что значит выбранная фора, словами: где камни, кто ходит первым и какое коми.
  const hint = () => { const h = opt.handicap, b = opt.color === 'B', k = T.num(h ? .5 : 6.5);
    if (!h) return b ? t('Вы ходите первыми, поэтому соперник получает {k} очка коми.', { k }) : t('Вы ходите вторыми и получаете за это {k} очка коми.', { k });
    if (h === 1) return b ? t('Вы ходите первыми, а коми всего {k}. Камень заранее не ставится.', { k }) : t('Соперник ходит первым, а коми всего {k}. Камень заранее не ставится.', { k });
    return b ? t('{n} ваш камень уже стоит на доске, первым ходит соперник. Коми {k}.|{n} ваших камня уже стоят на доске, первым ходит соперник. Коми {k}.|{n} ваших камней уже стоят на доске, первым ходит соперник. Коми {k}.', { n: h, k }) : t('{n} камень соперника уже стоит на доске, первыми ходите вы. Коми {k}.|{n} камня соперника уже стоят на доске, первыми ходите вы. Коми {k}.|{n} камней соперника уже стоят на доске, первыми ходите вы. Коми {k}.', { n: h, k }); };

  T.ui.play = { name: 'Партия', mount(page, args = []) {
    who = who && met(who) ? who : Object.keys(T.people).findLast(met) || 'mika'; let mode = want || (['friend', 'live'].includes(args[0]) ? args[0] : 'bots'), stop = null; const box = el('<div class="wrap play"></div>'); page.append(box);
    const modes = () => `<div class="modes" role="tablist" aria-label="${esc(t('С кем играть'))}">${[['bots', t('Соперники')], ['friend', t('С другом')], ['live', t('OGS и записи')]].map(([m, x]) => `<button role="tab" aria-selected="${mode === m}" data-m="${m}">${esc(x)}</button>`).join('')}</div>`;
    const far = id => met(id) ? '' : `disabled title="${esc(t('Вы ещё не встретились'))}"`;
    const seat = id => { const p = T.people[id]; return `<button class="seat" data-who="${id}" aria-pressed="${id === who}" ${far(id)} style="--c:${p.color}"><img src="${T.img(p.img)}" alt=""><b>${esc(t(p.name))}</b></button>`; };
    const waits = () => { const l = T.openGames(); return l.length ? `<div class="waits">${l.map(o => `<button class="slip back" data-open="${esc(o.D.id)}">${T.face(o.D.foe)}<span><b>${esc(t('{foe} ждёт за доской', { foe: t(T.people[o.D.foe].name) }))}</b>${esc(t('{size}, ход {k}. Продолжить', { size: `${o.D.n || 9}×${o.D.n || 9}`, k: o.log.length + 1 }))}</span></button>`).join('')}</div>` : ''; };
    // В каждом районе двое, поэтому карточки ровные. Нао идёт той же дорогой и сидит отдельно.
    const crowd = () => { const nao = T.people.nao; return `<div class="crowd">${T.districts.map(d => { const c = T.themes.get(d.id).colors; return `<section style="--g:${c.ground};--gi:${c.ink}"><h3>${esc(t(d.name))}</h3>${d.people.some(met) ? '' : `<small>${esc(t('ещё впереди'))}</small>`}<div>${d.people.map(seat).join('')}</div></section>`; }).join('')}<button class="seat nao" data-who="nao" aria-pressed="${who === 'nao'}" ${far('nao')} style="--c:${nao.color}"><img src="${T.img(nao.img)}" alt=""><span><b>${esc(t(nao.name))}</b><small>${esc(t(nao.who))}</small></span><small>${esc(t(nao.play))}</small></button></div>`; };
    const versus = () => { const P = T.people[who], rec = T.state.games.filter(g => g.foe === who && g.won != null), max = window.Go.maxHandicap(opt.n);
      return `<div class="pic"><p class="bubble">${esc(t(C.lines[who]?.greet?.[0] || 'Прошу.'))}</p><img src="${T.img(P.img)}" alt=""></div><div class="terms"><div class="bio"><h1>${esc(t(P.name))}</h1><p>${esc(t(P.who))}</p><p class="soft">${esc(t(P.play))}</p><p class="cond"><span>${esc(t('Около {k} кю', { k: P.kyu || T.kyu() - 1 }))}</span>${rec.length ? `<span>${esc(t('Ваших побед: {w} из {all}', { w: rec.filter(g => g.won).length, all: rec.length }))}</span>` : ''}</p></div>
        ${seg('n', t('Доска'), [[9, '9×9'], [13, '13×13']])}${seg('color', t('Ваш цвет'), [['B', t('Чёрные')], ['W', t('Белые')]])}${seg('handicap', t('Фора'), [[0, t('Нет')], ...Array.from({ length: max }, (_, i) => [i + 1, String(i + 1)])], `ho n${opt.n}`)}<p class="hint">${esc(hint())}</p><button class="go wide" data-start>${esc(t('Сесть за доску'))}</button></div>`; };
    const card = () => { const v = $('.versus', box); v.style.setProperty('--c', T.people[who].color); v.innerHTML = versus(); $$('.seat', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.who === who)); };
    const draw = () => { stop?.(); stop = null; box.dataset.mode = mode; box.innerHTML = mode === 'bots' ? `<div class="hall"><div class="rivals"><div class="bar">${modes()}${waits()}</div>${crowd()}</div><aside class="versus"></aside></div>` : `${modes()}<div class="pane"></div>`; if (mode === 'bots') return card(); const pane = $('.pane', box);
      if (mode === 'live') stop = T.livePane(pane); else if (T.friendPane) stop = T.friendPane(pane, args.slice(1)); else pane.innerHTML = `<section class="slab soon"><h1>${esc(t('Скоро'))}</h1><p>${esc(t('Здесь можно будет позвать друга по ссылке.'))}</p></section>`; };
    draw(); if (want) queueMicrotask(() => { T.args = ['live']; T.setHash('play/live', true); });
    box.onclick = e => { const b = e.target.closest('button'); if (!b || !b.isConnected || b.closest('.pane')) return; /* вкладка могла уже перерисовать себя: такой клик не наш */ const s = b.dataset;
      if (s.open) return T.resumeGame(s.open); if ('start' in s) return T.startFree({ foe: who, ...opt, komi: opt.handicap ? .5 : 6.5 });
      if (s.m) { if (s.m === mode) return; mode = s.m; T.args = args = mode === 'bots' ? [] : [mode]; T.setHash(['play', ...args].join('/')); draw(); return $(`[data-m=${mode}]`, box).focus({ preventScroll: true }); }
      if (s.who) { who = s.who; card(); if (box.clientWidth < 900) page.scrollTo({ top: 0, behavior: T.calm.matches ? 'auto' : 'smooth' }); return; }
      if (s.k) { opt[s.k] = isNaN(s.v) ? s.v : +s.v; opt.handicap = Math.min(opt.handicap, window.Go.maxHandicap(opt.n)); card(); $(`.versus [data-k="${s.k}"][data-v="${s.v}"]`, box).focus({ preventScroll: true }); } };
    return () => stop?.();
  } };
})();
