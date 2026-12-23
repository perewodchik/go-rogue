// Партия с другом: приглашение по ссылке, стол для двоих, запись по адресу #g/<номер>.
// Правила и часы ведёт сервер (server/lib/rules.mjs). Экран получает партию целиком и сам решает, что изменилось.
//   T.friendPane(host)   вкладка «С другом», возвращает уборщика
//   T.links.g([id])      открыть партию по адресу. Откуда пришли: T.linkBack = 'me/games' перед T.go('g/…')
//   T.friendSum(g)       итог партии словами для истории: g.result и g.me
(() => {
  const T = window.Tropa, { $, $$, esc, el, t } = T, L = T.later, V = { B: 1, W: 2 }, foeOf = c => c === 'B' ? 'W' : 'B';
  const CLOCK = { none: () => t('Без часов'), '10+5': () => t('10 мин + 5 с за ход'), '20+10': () => t('20 мин + 10 с за ход') };
  const nameOf = p => !p ? '' : p.kind === 'gone' ? t('Аккаунт удалён') : p.name || t('Гость'), myName = () => T.user?.name || (T.state.hero.name === 'Вы' ? '' : T.state.hero.name), stone = c => `<i class="dotst ${c}"></i>`;
  const chips = l => l.filter(Boolean).map(x => `<span>${esc(x)}</span>`).join(''), fora = h => h === 0 ? t('Нет') : h === 1 ? t('Без коми') : t('{n} камень|{n} камня|{n} камней', { n: h });
  const terms = g => chips([`${g.n}×${g.n}`, t('Коми {k}', { k: T.num(g.komi) }), g.handicap > 1 && t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: g.handicap }), CLOCK[g.clock?.kind || (typeof g.clock === 'string' ? g.clock : 'none')]()]);
  const guestBody = name => ({ name: name ?? myName(), face: T.state.hero.face });
  const keepName = v => { v = v.trim().slice(0, 24); if (v && !T.user && v !== T.state.hero.name) { T.state.hero.name = v; T.save(); } return v; };
  const paint = (node, html) => { if (node && node.was !== html) { node.innerHTML = html; node.was = html; } }; // не трогаем то, что не изменилось: поле реплики не теряет курсор

  // ---- ссылка: какую давать другу и заработает ли она у него ----
  async function linkOf(id) {
    const own = T.api.page(id); if (!T.api.local) return { url: own, note: /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(location.hostname) ? t('Ссылка работает у тех, кто в одной сети Wi-Fi с вами.') : '' };
    const i = await T.api.info().catch(() => null), u = i?.urls?.[0]; if (u) return { url: `${u}#g/${id}`, note: t('Ссылка работает у тех, кто в одной сети Wi-Fi с вами.') };
    return { url: own, bad: true, note: t('Эту ссылку откроет только ваш компьютер. Чтобы сыграть с другом по Wi-Fi, закройте окно сервера и запустите start-lan.cmd. Партия сохранится, а ссылка здесь поменяется сама.') };
  }
  T.clip = async text => { try { await navigator.clipboard.writeText(text); return true; } catch { const a = el('<textarea style="position:fixed;opacity:0"></textarea>'), was = document.activeElement; a.value = text; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); was?.focus?.({ preventScroll: true }); return ok; } }; // по сети без https буфер обмена закрыт, поэтому есть запасной путь
  const copy = async (b, text) => { const ok = await T.clip(text), was = b.dataset.was ||= b.textContent; b.textContent = ok ? t('Скопировано') : t('Не вышло'); b.classList.toggle('done', ok); setTimeout(() => { if (b.isConnected) { b.textContent = was; b.classList.remove('done'); } }, 1800); };
  // Блок со ссылкой: одинаковый на вкладке и за столом.
  function linkBox(id) {
    const box = el('<div class="fr-link"></div>'); linkOf(id).then(l => { box.innerHTML = `<code>${esc(l.url)}</code><div class="fr-acts"><button class="go" data-copy>${esc(t('Скопировать ссылку'))}</button>${navigator.share ? `<button class="alt" data-share>${esc(t('Отправить'))}</button>` : ''}</div>${l.note ? `<p class="fr-note ${l.bad ? 'bad' : ''}">${esc(l.note)}</p>` : ''}`;
      box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('copy' in b.dataset) copy(b, l.url); else navigator.share({ title: t('Тропа го'), text: t('Сыграем в го?'), url: l.url }).catch(() => { }); }; }); return box;
  }

  // ---- вкладка «С другом» ----
  const opt = { n: 9, color: 'random', handicap: 0, komi: 6.5, clock: 'none' }; let last = null; // last: приглашение, созданное только что
  const seg = (k, label, items) => `<div class="fr-line"><span id="fr-${k}">${esc(label)}</span><div class="seg" role="radiogroup" aria-labelledby="fr-${k}">${items.map(([v, x, off]) => `<button role="radio" aria-checked="${opt[k] === v}" data-k="${k}" data-v="${v}" ${off ? 'disabled' : ''}>${esc(x)}</button>`).join('')}</div></div>`;
  const step = (k, label, text, lo, hi) => `<div class="fr-line"><span>${esc(label)}</span><div class="fr-step" role="group" aria-label="${esc(label)}"><button data-step="${k}" data-d="-1" ${opt[k] <= lo ? 'disabled' : ''} aria-label="${esc(t('Меньше'))}">−</button><output aria-live="polite">${esc(text)}</output><button data-step="${k}" data-d="1" ${opt[k] >= hi ? 'disabled' : ''} aria-label="${esc(t('Больше'))}">+</button></div></div>`;

  function noServer(host) {
    const cmd = 'node server/server.mjs --open', b = el(`<div class="fr"><section class="fr-card fr-off"><div><h1>${esc(t('Партия с другом'))}</h1><p>${esc(t('Чтобы играть по ссылке, странице нужен свой сервер. Он уже лежит в папке приложения, ставить нужно только Node.'))}</p></div>
      <ol><li>${esc(t('Откройте папку приложения и дважды щёлкните start.cmd.'))}</li><li><span>${esc(t('Или запустите одной командой:'))}</span><span class="fr-code"><code>${cmd}</code><button class="alt" data-copy>${esc(t('Скопировать'))}</button></span></li><li>${esc(t('Страница откроется сама, и здесь появится кнопка со ссылкой.'))}</li></ol>
      <p class="fr-note">${esc(t('Сыграть с живым человеком можно и сейчас, через бесплатный сервер OGS.'))}</p><button class="alt" data-ogs>${esc(t('Играть через OGS'))}</button></section></div>`);
    b.onclick = e => { const x = e.target.closest('button'); if (!x) return; if ('copy' in x.dataset) copy(x, cmd); else T.go('play/live'); }; host.append(b);
    const seat = (who, c, face) => `<div class="fr-seat">${face ? T.face(face) : '<i class="fr-empty"></i>'}<b>${esc(who)}</b><i class="dotst ${c}"></i></div>`, look = el(`<section class="fr-look" aria-hidden="true">${seat(t('Друг'), 'W')}<div class="fr-board"></div>${seat(myName() || t('Вы'), 'B', T.state.hero.face)}</section>`); b.append(look);
    const v = new T.BoardView($('.fr-board', look), { coords: false, pad: 26 }); v.setView({ n: 9, x0: 0, y0: 0, x1: 8, y1: 8 }); v.setStones([], []); return () => { v.destroy(); b.remove(); };
  }

  T.friendPane = host => {
    let dead = false, view = null, offGame = null, items = null, wait = last, fail = '', busy = false, poll = 0, name = myName(); const root = el('<div class="fr"></div>'); host.append(root); let stopEmpty = null;
    const done = () => { dead = true; clearInterval(poll); offGame?.(); view?.destroy(); offs.forEach(f => f()); stopEmpty?.(); root.remove(); }, offs = [];
    const form = () => { const h = opt.handicap > 0; return `<div><h1>${esc(t('Партия с другом'))}</h1><p>${esc(t('Выберите условия и отправьте ссылку. Другу не нужен аккаунт.'))}</p></div>
      ${seg('n', t('Доска'), [[9, '9×9'], [13, '13×13'], [19, '19×19']])}${seg('color', t('Ваш цвет'), [['black', t('Чёрные')], ['white', t('Белые')], ['random', t('Случайно'), h]])}${step('handicap', t('Фора чёрным'), fora(opt.handicap), 0, window.Go.maxHandicap(opt.n))}${step('komi', t('Коми белым'), T.num(opt.komi), .5, 20.5)}${seg('clock', t('Время'), [['none', t('Без часов')], ['10+5', t('10 минут')], ['20+10', t('20 минут')]])}
      <p class="soft small fr-hint">${esc(opt.clock === 'none' ? t('Можно играть хоть неделю: партия ждёт обоих.') : opt.clock === '10+5' ? t('Каждый ход добавляет 5 секунд. Часы пойдут после первых двух ходов.') : t('Каждый ход добавляет 10 секунд. Часы пойдут после первых двух ходов.'))}</p>
      ${T.user ? '' : `<div class="fr-line"><label for="fr-name">${esc(t('Ваше имя'))}</label><input id="fr-name" maxlength="24" autocomplete="nickname" placeholder="${esc(t('Гость'))}" value="${esc(name)}"></div>`}${fail ? `<p class="fr-note bad" role="alert">${esc(fail)}</p>` : ''}<button class="go wide" data-make ${busy ? 'disabled' : ''}>${esc(t('Создать ссылку'))}</button>`; };
    const invite = () => { const x = el(`<div class="fr-wait"><div><h1>${esc(t('Отправьте ссылку другу'))}</h1><p class="cond">${terms(wait)}</p></div><div class="fr-dots" role="status"><i class="dotst B"></i><i class="dotst W"></i><span>${esc(t('Ждём соперника. Страницу можно закрыть, партия останется в списке.'))}</span></div><div class="fr-acts"><button class="alt" data-open="${wait.id}">${esc(t('Открыть доску'))}</button><button class="alt" data-cancel>${esc(t('Отменить приглашение'))}</button></div></div>`); x.children[0].after(linkBox(wait.id)); return x; };
    const seat = (who, c, face) => `<div class="fr-seat">${face ? T.face(face) : '<i class="fr-empty"></i>'}<b>${esc(who)}</b>${c === '?' ? `<span class="fr-both">${stone('B')}${stone('W')}</span>` : stone(c)}</div>`;
    const side = () => { const o = wait || opt, c = { black: 'B', white: 'W', random: '?' }[o.color] || o.color, box = $('.fr-look', root); if (!box) return; const other = c === '?' ? '?' : foeOf(c); paint($('.fr-up', box), seat(t('Друг'), other)); paint($('.fr-low', box), seat(myName() || t('Вы'), c, T.state.hero.face));
      if (!view) view = new T.BoardView($('.fr-board', box), { coords: false, pad: 26 }); if (view.view.n !== o.n || view.view.x1 !== o.n - 1) view.setView({ n: o.n, x0: 0, y0: 0, x1: o.n - 1, y1: o.n - 1 }); view.setStones(spots(o.n, o.handicap), []); };
    const list = () => { const b = $('.fr-list', root), l = (items || []).filter(g => g.id !== wait?.id); if (!b) return; b.hidden = !l.length; paint(b, l.length ? `<h2>${esc(t('Ваши партии'))}</h2><div>${l.map(row).join('')}</div>` : ''); };
    const row = g => { const foe = g.phase === 'wait' ? (g.mine ? null : g.host) : g.players[foeOf(g.you)], turn = g.phase === 'play' && g.turn === g.you, note = g.phase === 'wait' ? (g.mine ? t('Ждёт соперника') : t('Зовёт сыграть ещё раз')) : g.phase === 'score' ? t('Считаете очки') : turn ? t('Ваш ход') : t('Ходит соперник');
      return `<button class="fr-row ${turn || (g.phase === 'wait' && !g.mine) ? 'hot' : ''}" data-open="${g.id}">${foe ? T.face(foe.face) : '<i class="fr-empty"></i>'}<span><b>${esc(foe ? nameOf(foe) : t('Приглашение'))}</b><small>${esc(g.phase === 'wait' ? `${g.n}×${g.n}` : t('{size}, ход {k}', { size: `${g.n}×${g.n}`, k: g.len + 1 }))}</small></span><em>${esc(note)}</em></button>`; };
    const card = () => { const c = $('.fr-card', root); if (!c) return; if (wait) { c.replaceChildren(invite()); c.was = ''; } else { const a = document.activeElement, key = a && c.contains(a) && (a.dataset.k ? `[data-k="${a.dataset.k}"][data-v="${a.dataset.v}"]` : a.dataset.step ? `[data-step="${a.dataset.step}"][data-d="${a.dataset.d}"]` : a.id ? '#' + a.id : ''); paint(c, form()); if (key) $(key, c)?.focus({ preventScroll: true }); } };
    const draw = () => { if (dead) return; if (!$('.fr-card', root)) root.innerHTML = '<section class="fr-card"></section><section class="fr-look" aria-hidden="true"><div class="fr-up"></div><div class="fr-board"></div><div class="fr-low"></div></section><section class="fr-list" hidden></section>'; card(); side(); list(); };
    const load = () => { if (!document.hidden && !dead) T.api.get('games').then(j => { if (dead) return; items = j.items; if (wait && !items.some(g => g.id === wait.id)) items = [...items]; list(); }).catch(() => { }); };
    const watch = () => { offGame?.(); offGame = wait && T.api.stream(`games/${wait.id}/events`, g => { if (dead || !wait) return; if (g.phase === 'play') { last = null; T.clack(); T.go('g/' + g.id); } else if (g.phase === 'end') { wait = last = null; offGame?.(); draw(); load(); } }); };
    root.innerHTML = `<section class="fr-card"><p class="soft">${esc(t('Подключаемся…'))}</p></section>`;
    T.api.ready.then(on => { if (dead) return; root.innerHTML = ''; if (!on) { stopEmpty = noServer(root); return; } if (wait) T.api.get('games/' + wait.id).then(j => { if (dead) return; if (j.game?.phase !== 'wait') { wait = last = null; } draw(); watch(); }, () => { wait = last = null; draw(); }); else draw(); load(); poll = setInterval(load, 7000); offs.push(T.on('user', () => { name = myName(); draw(); load(); })); });
    root.addEventListener('input', e => { if (e.target.id === 'fr-name') name = e.target.value; });
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fr-name') $('[data-make]', root)?.click(); });
    root.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
      if (d.k) { opt[d.k] = isNaN(d.v) ? d.v : +d.v; opt.handicap = Math.min(opt.handicap, window.Go.maxHandicap(opt.n)); return draw(); }
      if (d.step) { const was = opt[d.step]; opt[d.step] += +d.d; if (d.step === 'handicap') { if (!was) { opt.komi = .5; if (opt.color === 'random') opt.color = 'black'; } else if (!opt.handicap) opt.komi = 6.5; } return draw(); }
      if (d.open) return T.go('g/' + d.open); if (busy) return;
      if ('cancel' in d) { busy = true; const id = wait.id; await T.api.post(`games/${id}/do`, { type: 'cancel' }).catch(() => { }); busy = false; wait = last = null; offGame?.(); offGame = null; draw(); return load(); }
      if ('make' in d) { busy = true; fail = ''; const nick = T.user ? undefined : keepName(name); card(); try { const j = await T.api.post('games', { ...opt, ...guestBody(nick) }); busy = false; if (dead) return; wait = last = { ...j.game, clock: opt.clock }; draw(); watch(); $('#page').scrollTo?.({ top: 0, behavior: 'smooth' }); } catch (x) { busy = false; fail = x.message; if (!dead) draw(); } } });
    return done;
  };
  const spots = (n, k) => k < 2 ? [] : T.handicap(n, k);

  // ---- партия: доска, счёт, итог словами ----
  const boardOf = (g, k = g.moves.length) => { const b = T.boardFrom({ n: g.n, ...g.setup }); g.moves.slice(0, k).forEach(m => b.play(m.p ? T.idxOf(b, m.p) : -1, V[m.c])); return b; };
  const count = g => { const b = boardOf(g), dead = new Set(g.dead), k = b.copy(); g.dead.forEach(p => { k.a[T.idxOf(k, p)] = 0; }); const own = k.area(), r = { B: { land: 0, st: 0, komi: 0 }, W: { land: 0, st: 0, komi: g.komi }, terr: { B: [], W: [] } };
    for (const i of b.points()) { const c = own[i] === 1 ? 'B' : own[i] === 2 ? 'W' : null; if (!c) continue; if (k.a[i]) r[c].st++; else { r[c].land++; const p = T.nameOf(b, i); if (!dead.has(p)) r.terr[c].push(p); } } for (const c of ['B', 'W']) r[c].all = r[c].land + r[c].st + r[c].komi; return r; };
  // Хранится ключом с подстановками, как у остальных партий: в истории его прочтут на другом языке.
  function sum(r, me, foe) {
    if (!r) return ''; const w = r.winner; if (r.by === 'cancel') return L.t('Партию отменили'); if (!w) return L.t('Ничья');
    if (r.by === 'time') return w === 'B' ? L.t('Чёрные выиграли по времени') : L.t('Белые выиграли по времени');
    if (r.by === 'resign') return me ? (w === me ? L.t('{foe} сдаётся', { foe }) : L.t('Вы сдались')) : w === 'B' ? L.t('Чёрные выиграли, белые сдались') : L.t('Белые выиграли, чёрные сдались');
    return me && r.count ? L.t('Вы {a}, {foe} {b}', { a: r.count[me].all, foe, b: r.count[foeOf(me)].all }) : T.sideWon(w === 'B', r.diff);
  }
  T.friendSum = g => T.phrase(sum(g.result, g.me, g.gone ? t('Аккаунт удалён') : g.who || t('Гость')));
  const remember = g => { if (!g.you || g.result.by === 'cancel' || T.state.games.some(x => x.id === g.id)) return; const foe = g.players[foeOf(g.you)]; T.emit('game', { id: g.id, kind: foe.kind === 'user' ? 'friend' : 'guest', who: foe.name, face: foe.face, won: g.result.winner ? g.result.winner === g.you : null, sum: sum(g.result, g.you, nameOf(foe)), result: g.result, n: g.n, me: g.you, at: g.ended, rec: { komi: g.komi, me: g.you, setup: g.setup, log: g.moves.map(m => [m.c, m.p]) } }); };

  // ---- запись ----
  const goBack = back => () => T.go(back), exit = (api, back) => { const b = $('#stage .leave'); if (b) b.onclick = () => { api.dead = true; T.closeTable?.(); T.go(back); }; return api; };
  const showGame = (g, back) => exit(T.startRecord({ n: g.n, komi: g.komi, setup: g.setup, moves: g.moves, black: { name: nameOf(g.players.B) }, white: { name: nameOf(g.players.W) }, me: g.you, result: sum(g.result, g.you, g.you && nameOf(g.players[foeOf(g.you)])), date: g.ended ? T.date(g.ended) : '' }, 0, goBack(back)), back);
  function showRecord(g, back) { // запись из истории: своей или чужой
    const r = g.rec, mine = { name: g.by && !g.mine ? g.by.name : T.user?.name || t(T.state.hero.name) }, p = T.people[g.foe], foe = { name: p ? t(p.name) : g.who || t('Соперник') }, me = r.me || g.me;
    return exit(T.startRecord({ n: g.n, komi: r.komi, setup: { b: r.setup?.b || [], w: r.setup?.w || [] }, moves: (r.log || []).map(m => typeof m === 'string' ? { c: m[0], p: m.slice(1) || null } : { c: m[0], p: m[1] || null }), black: r.black || (me === 'W' ? foe : mine), white: r.white || (me === 'W' ? mine : foe), me, result: g.result ? sum(g.result, me, foe.name) : g.by && !g.mine && g.kind === 'bot' ? '' : g.sum, date: g.at ? T.date(g.at) : '', url: g.url }, 0, goBack(back)), back);
  }

  T.links = T.links || {};
  T.links.g = async ([id]) => {
    const back = T.linkBack || 'play/friend'; T.linkBack = null; const own = T.state.games.find(g => g.id === id), rec = own?.rec, bot = own && !['friend', 'guest'].includes(own.kind); if (rec && bot) return showRecord(own, back);
    if (!T.api.here && rec) return showRecord(own, back);
    const api = T.openTable({ scene: T.here().scene, theme: T.here().id, label: t('Выйти') }); exit(api, back); api.sheet.classList.add('net', 'frs'); const say = (title, body, go, f, foot = '') => T.sheet(api, { title, body, go, foot }).then(f);
    api.sheet.innerHTML = `<div class="say"><h2>${esc(t('Открываем партию'))}</h2></div>`; const on = await T.api.ready; if (api.dead) return;
    if (!on) return rec ? showRecord(own, back) : T.api.here ? say(t('Нет связи с сервером'), t('Партия на месте, она хранится на сервере. Проверьте, что он запущен.'), t('Попробовать ещё раз'), () => location.reload()) : say(t('Партия живёт на сервере'), t('Страница открыта без него. Дважды щёлкните start.cmd в папке приложения и откройте ссылку снова.'), t('Понятно'), () => T.go('play/friend'));
    let j; try { j = await T.api.get('games/' + encodeURIComponent(id)); } catch (e) { if (api.dead) return; if (rec) return showRecord(own, back); return e.code === 'none' ? say(t('Такой партии нет'), t('Ссылка скопирована не целиком, или приглашение отменили.'), t('К партиям'), () => T.go('play/friend')) : say(t('Не получилось'), e.message, t('Попробовать ещё раз'), () => T.links.g([id])); }
    if (api.dead) return; if (j.record) return showRecord(j.record, back); const g = j.game; if (g.phase === 'end') { if (g.result.by !== 'cancel') remember(g); if (g.result.by === 'cancel' ? false : !g.you || Date.now() + (g.clock ? g.clock.now - Date.now() : 0) - g.ended > 36e5) return showGame(g, back); } return table(api, g, back);
  };

  // ---- стол для двоих ----
  let typed = null; // имя, набранное на приглашении: переживает смену языка
  const SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const clockText = s => { const x = Math.ceil(s), m = Math.floor(x / 60), h = Math.floor(m / 60); return h ? `${h}:${String(m % 60).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` : `${m}:${String(x % 60).padStart(2, '0')}`; };
  function table(api, first, back) {
    const desk = api.table, id = first.id, phone = matchMedia('(max-width: 760px)'); let g = null, shown = null, q = Promise.resolve(), busy = false, sure = false, hot = null, drift = 0, linked = true, lost = 0, mode = '', off = null, guestName = typed ?? myName(), title = '', cheered = false, talk = 0;
    const flash = (text, ms = 5000) => { hot = { text, till: Date.now() + ms }; draw(); }, my = () => g.phase === 'play' && g.you === g.turn, foe = () => g.players[foeOf(g.you || 'B')], P = c => nameOf(g.players[c]);

    // ---- доска догоняет партию ----
    const sync = () => { const x = g; q = q.then(async () => {
      if (api.dead || x !== g) return; const want = x.moves.map(m => m.c + (m.p || '')), base = `${x.n}/${x.handicap}`, near = shown?.base === base && shown.l.length <= want.length && want.length - shown.l.length < 4 && shown.l.every((m, i) => m === want[i]);
      if (!near) { if (shown?.base !== base) desk.setView({ n: x.n, x0: 0, y0: 0, x1: x.n - 1, y1: x.n - 1 }); desk.fromBoard(boardOf(x), x.moves.at(-1)?.p || null); shown = { base, l: want }; }
      else for (const m of want.slice(shown.l.length)) { shown.l.push(m); desk.marks([]); desk.territory(null); if (m.length > 1) { if (await desk.put(m.slice(1), m[0]) < 0) desk.fromBoard(boardOf(x), m.slice(1)); } else desk.board.play(-1, V[m[0]]); if (api.dead) return; }
      desk.seats(x.you || 'B'); if (x !== g) return; const last = x.moves.at(-1)?.p;
      if (x.phase === 'score' || (x.phase === 'end' && x.result.by === 'score')) { const s = count(x); desk.territory(s.terr); desk.marks(x.dead.map(p => ({ p, kind: 'x' }))); } else { desk.territory(null); desk.marks(last ? [{ p: last, kind: 'last' }] : []); }
    }).catch(e => { console.error(e); shown = null; }); };
    const arm = () => { desk.cancel(); if (api.dead || busy) return; if (g.you && g.phase === 'score') desk.ask(null).then(p => { if (p) { if (desk.st.has(p)) { T.clack(.4); send('dead', { p }); } else arm(); } }); else if (my()) desk.ask(g.you).then(p => { if (!p || api.dead) return; const b = boardOf(g), i = T.idxOf(b, p); if (b.a[i]) return arm(); if (b.copy().play(i, V[g.you]) < 0) { T.clack(.2); flash(i === b.ko ? t('Это ко: сразу брать обратно нельзя. Сходите в другое место.') : t('Сюда нельзя: у камня не будет дыханий.')); return arm(); } move(p); }); };
    const move = p => { shown.l.push(g.you + p); desk.marks([]); const c = g.you; q = q.then(() => desk.put(p, c)); send('move', { p }); }; // камень ложится сразу; если сервер не согласится, доска вернётся
    async function send(type, x = {}) {
      if (busy) return; busy = true; sure = false; hot = null; draw(); let ng = null, err = null; try { ng = (await T.api.post(`games/${id}/do`, { type, k: g.moves.length, marks: g.marks, ...x })).game; } catch (e) { err = e; ng = e.data?.game; }
      if (api.dead) return; busy = false; if (err) { shown = null; if (!ng) ng = await T.api.get('games/' + id).then(j => j.game, () => null); if (api.dead) return; } if (ng) take(ng); else { sync(); draw(); arm(); } if (err) flash(err.message); return !err;
    }

    // ---- пришла партия: из потока или в ответ на действие ----
    function take(x) {
      if (api.dead || !x || (g && x.v <= g.v)) return; const was = g; g = x; if (x.clock) drift = x.clock.now - Date.now();
      if (was) { const o = x.you && x.players[foeOf(x.you)], before = x.you && was.players[foeOf(x.you)], more = x.moves.length - was.moves.length;
        if (was.phase === 'wait' && x.phase === 'play') { T.clack(); hot = { text: x.you ? t('{foe} за доской. Партия началась.', { foe: nameOf(o) }) : t('Место занято, вы смотрите партию.'), till: Date.now() + 6000 }; }
        else if (more > 0) { sure = false; hot = null; const m = x.moves.at(-1); if (!m.p && m.c !== x.you && x.phase === 'play') hot = { text: x.you ? t('{foe} пасует. Если выгодных ходов нет, пасуйте тоже.', { foe: P(m.c) }) : t('{foe} пасует.', { foe: P(m.c) }), till: Date.now() + 9000 }; }
        else if (more < 0) hot = { text: t('Ход вернули.'), till: Date.now() + 4000 }; else if (was.phase === 'score' && x.phase === 'play') hot = { text: t('Играем дальше.'), till: Date.now() + 5000 };
        else if (was.undo && !x.undo && x.phase === 'play' && was.undo.by === x.you) hot = { text: t('Соперник не согласился вернуть ход.'), till: Date.now() + 5000 };
        else if (o && before && x.phase !== 'end' && before.on !== o.on) hot = { text: o.on ? t('{foe} снова за доской.', { foe: nameOf(o) }) : t('{foe} сейчас не за доской. Партия ждёт.', { foe: nameOf(o) }), till: Date.now() + 6000 };
        if (x.talk.length > talk) { const m = x.talk.at(-1); if (m.c !== x.you) { T.clack(.3); if (phone.matches) hot = { text: t('{foe}: {text}', { foe: P(m.c), text: m.t }), till: Date.now() + 9000 }; } } }
      talk = x.talk.length; if (x.phase === 'end') remember(x); sync(); draw(); arm(); bell();
      if (x.phase === 'end' && was && was.phase !== 'end' && x.you && x.result.winner === x.you && !cheered) { cheered = true; q.then(() => T.cheer(api)); }
      if (x.phase === 'end' && x.result.by === 'cancel') off?.();
    }
    const bell = () => { const call = document.hidden && g.phase === 'play' && my(); if (call && !title) { title = document.title; document.title = `● ${t('Ваш ход')}`; } else if (!call && title) { document.title = title; title = ''; } }; // вкладка в стороне: зовём заголовком

    // ---- лист ----
    const btn = (cls, v, label, on = true) => `<button class="${cls}" data-v="${v}" ${on && !busy ? '' : 'disabled'}>${esc(label)}</button>`;
    const plate = (c, at, s, caps) => { const p = g.players[c], you = c === g.you, turn = g.turn === c, note = !p ? t('Место свободно') : g.phase === 'score' && g.agreed[c] ? t('Согласие есть') : !p.on && !you && g.phase !== 'end' ? t('Не за доской') : caps ? t('Взято камней: {n}', { n: caps }) : you ? t('Это вы') : p.kind === 'user' ? t('С аккаунтом') : p.kind === 'guest' ? t('Гость') : '';
      return `<div class="pl ${at} ${turn ? 'on' : ''} ${p && !p.on && !you && g.phase !== 'end' ? 'fr-away' : ''} ${g.phase === 'score' && g.agreed[c] ? 'fr-yes' : ''}" data-side="${c}"><span class="fr-face">${p ? T.face(p.face) : '<i class="fr-empty"></i>'}${stone(c)}</span><div><b>${esc(p ? nameOf(p) : t('Соперник'))}</b><small>${esc(note)}</small></div><time>${s ? esc(T.num(s[c].all)) : ''}</time></div>`; };
    const words = () => hot?.text || (!linked ? t('Связь пропала. Подключаюсь снова…') : g.phase === 'score' ? (!g.you ? t('Игроки договариваются о мёртвых камнях.') : g.agreed[g.you] ? t('Ждём согласия соперника.') : g.agreed[foeOf(g.you)] ? t('{foe} подтверждает отметки. Проверьте и вы.', { foe: nameOf(foe()) }) : g.dead.length ? t('Крестиком отмечены мёртвые камни. Если не так, нажмите на группу.') : t('Мёртвых камней нет. Если это не так, нажмите на группу.'))
      : g.undo ? (g.undo.by === g.you ? t('Просьба вернуть ход отправлена.') : g.you ? t('Соперник просит вернуть ход.') : t('Игроки обсуждают возврат хода.')) : sure ? (g.moves.length < 2 ? t('Отменить партию? Пока это можно.') : t('Сдаться? Партия закончится сразу.')) : !g.you ? t('Вы смотрите партию.') : my() ? t('Ваш ход.') : g.moves.length < 2 && !foe().on ? t('Ждём, пока {foe} вернётся за доску.', { foe: nameOf(foe()) }) : t('Ходит {foe}.', { foe: nameOf(foe()) }));
    const duo = (big, small = '') => `<div class="fr-keys">${big}${small}</div>`; // правая нижняя клетка пустая: там кнопка «Замечание»
    const foot = () => { if (!g.you) return ''; const early = g.moves.length < 2;
      if (g.phase === 'score') return duo(btn('go', 'agree', t('Согласиться'), !g.agreed[g.you]), btn('alt', 'resume', t('Играть дальше'))); if (g.undo && g.undo.by !== g.you) return duo(btn('go', 'undo-yes', t('Вернуть ход')), btn('alt', 'undo-no', t('Не возвращать')));
      if (sure) return duo(btn('go', early ? 'cancel' : 'resign', early ? t('Отменить партию') : t('Сдаться')), btn('alt', 'stay', t('Играть дальше')));
      return `<div class="fr-keys">${btn('alt', 'pass', t('Пас'), my())}${g.undo ? btn('alt', 'undo-no', t('Не просить')) : btn('alt', 'undo', t('Вернуть ход'), g.canUndo)}${btn('alt', 'ask', early ? t('Отменить') : t('Сдаться'))}</div>`; };
    const lines = () => g.talk.slice(-40).map(m => `<li class="${m.c === g.you ? 'fr-mine' : ''}"><i class="dotst ${m.c}"></i><span>${esc(m.t)}</span></li>`).join('') || `<li class="fr-hi">${(g.phase === 'end' ? [t('Спасибо за партию'), t('Хорошая игра')] : [t('Здравствуйте'), t('Хорошей игры')]).map(x => `<button class="alt" type="button" data-say="${esc(x)}">${esc(x)}</button>`).join('')}</li>`;
    const tally = s => { const a = g.you || 'B', b = foeOf(a), head = c => g.you === c ? t('Вы') : P(c), r = (x, k, cls = '') => `<tr ${cls}><th>${esc(x)}</th><td>${T.num(s[a][k])}</td><td>${T.num(s[b][k])}</td></tr>`; return `<table class="tally"><thead><tr><th></th><th>${esc(head(a))}</th><th>${esc(head(b))}</th></tr></thead><tbody>${r(t('Территория'), 'land')}${r(t('Камни на доске'), 'st')}${r(t('Коми'), 'komi')}${r(t('Всего'), 'all', 'class="all"')}</tbody></table>`; };
    const ending = () => { const r = g.result, w = r.winner, o = foe(), next = g.next && g.you; const head = r.by === 'cancel' ? t('Партии не было') : !g.you ? t('Партия окончена') : !w ? t('Ничья') : w === g.you ? t('Победа') : t('Не в этот раз');
      const body = r.by === 'cancel' ? t('Партию отменили до начала.') : T.phrase(sum(r, r.by === 'score' ? null : g.you, g.you && nameOf(o))) + '.'; return { head, body: next && !asked() ? t('{foe} зовёт сыграть ещё раз.', { foe: nameOf(o) }) : body, table: r.by === 'score' ? tally(count(g)) : '' }; };
    let nextMine = false; const asked = () => nextMine; // «Ещё раз» нажали мы

    function draw() {
      if (api.dead || !g) return; const s = g.phase === 'score' || (g.phase === 'end' && g.result.by === 'score') ? count(g) : null, kind = g.phase === 'wait' ? (g.mine ? 'host' : g.free ? 'guest' : 'full') : g.phase === 'end' ? 'end' : 'play', bottom = g.you || 'B';
      if (kind !== mode) { mode = kind; api.sheet.onclick = null; api.sheet.className = `sheet net frs fr-${kind}`; api.sheet.innerHTML = kind === 'guest' ? '<div class="fr-in"></div>' : kind === 'host' || kind === 'full' ? '<div class="vs"></div><div class="fr-in"></div>' : `<div class="vs"></div><div class="say fr-sum"></div><div class="fr-tally"></div><p class="cond"></p>${g.you ? `<div class="fr-talk"><ol aria-live="polite" aria-label="${esc(t('Разговор'))}"></ol><form><input maxlength="140" autocomplete="off" aria-label="${esc(t('Реплика'))}" placeholder="${esc(t('Написать сопернику'))}"><button aria-label="${esc(t('Отправить'))}">${SEND}</button></form></div>` : ''}<div class="fr-foot"></div>`;
        const f = $('form', api.sheet); if (f && kind !== 'guest') f.onsubmit = e => { e.preventDefault(); const i = $('input', f), v = i.value.trim(); if (v) { i.value = ''; tell(v); } }; $('.sheet', $('#stage')).scrollTop = 0; if (kind === 'host') $('.fr-in', api.sheet).append(hostCard()); if (kind === 'guest') $('.fr-in', api.sheet).append(guestCard()); }
      if (kind === 'guest') return; const caps = boardOf(g).cap, mid = kind === 'play' ? `<p class="bubble" role="status">${esc(words())}</p>` : '', up = foeOf(bottom);
      paint($('.vs', api.sheet), kind === 'host' || kind === 'full' ? '' : plate(up, 'up', s, caps[V[up]]) + mid + plate(bottom, 'low-seat', s, caps[V[bottom]])); if (kind === 'full') return paint($('.fr-in', api.sheet), `<div class="say"><h2>${esc(t('Место занято'))}</h2><p>${esc(t('Эта партия для другого игрока. Когда она начнётся, доска появится здесь.'))}</p></div>`); if (kind === 'host') return;
      const e = kind === 'end' && ending(); paint($('.fr-sum', api.sheet), e ? `<h2>${esc(e.head)}</h2><p>${esc(e.body)}</p>` : ''); paint($('.fr-tally', api.sheet), e ? e.table : ''); paint($('.cond', api.sheet), kind === 'end' ? '' : terms(g) + (g.watching ? `<span>${esc(t('Смотрят: {n}', { n: g.watching }))}</span>` : ''));
      const ol = $('.fr-talk ol', api.sheet); if (ol) { const h = lines(); if (ol.was !== h) { paint(ol, h); ol.scrollTop = 1e6; } }
      paint($('.fr-foot', api.sheet), e ? duo(g.you && g.result.by !== 'cancel' && foe().kind !== 'gone' ? btn('go', 'again', g.next && !nextMine ? t('Сесть за доску') : t('Ещё раз')) : btn('go', 'out', t('К партиям')), g.moves.length > 1 ? btn('alt', 'look', t('Пролистать')) : '') : foot()); tick();
    }
    const tick = () => { if (!g || api.dead) return; if (hot && Date.now() > hot.till) { hot = null; draw(); } if (!g.clock || g.phase !== 'play') return; for (const x of $$('.pl', api.sheet)) { const c = x.dataset.side, run = g.clock.run === c, s = Math.max(0, g.clock[c] - (run ? Date.now() + drift - g.clock.since : 0)) / 1e3, a = clockText(s), tm = $('time', x); if (tm.textContent !== a) tm.textContent = a; x.classList.toggle('low', run && s < 20); } };
    const tell = async v => { try { take((await T.api.post(`games/${id}/do`, { type: 'say', t: v })).game); } catch (e) { flash(e.message); const i = $('.fr-talk input', api.sheet); if (i && !i.value) i.value = v; } };

    function hostCard() { const x = el(`<div class="fr-hostcard"><div class="fr-dots" role="status"><i class="dotst B"></i><i class="dotst W"></i><h2>${esc(g.again ? t('Ждём соперника') : t('Ждём друга'))}</h2></div><p>${esc(g.again ? t('Приглашение уже на экране у соперника. Если страница закрыта, отправьте ссылку.') : t('Отправьте ссылку. Кто первым сядет за доску, тот и сыграет.'))}</p><p class="cond">${terms(g)}</p><div class="end">${btn('alt', 'cancel', t('Отменить приглашение'))}</div></div>`); x.children[2].after(linkBox(id)); return x; }
    function guestCard() { const h = g.host, c = g.color === '?' ? null : foeOf(g.color); const x = el(`<form class="fr-hello"><figure class="foe" style="--c:${T.faces[h.face] || 'var(--ground2)'}"><img src="${T.img(h.face)}" alt=""><figcaption>${esc(nameOf(h))}<small>${esc(g.again ? t('Зовёт сыграть ещё раз') : t('Зовёт сыграть в го'))}</small></figcaption></figure>
      <p class="fr-color">${c ? stone(c) : `<span class="fr-both">${stone('B')}${stone('W')}</span>`}<b>${esc(!c ? t('Цвет решит жребий') : c === 'B' ? t('Вы играете чёрными') : t('Вы играете белыми'))}</b></p><p class="cond">${terms(g)}</p>${T.user ? '' : `<label class="fr-field"><span>${esc(t('Как вас называть'))}</span><input maxlength="24" autocomplete="nickname" placeholder="${esc(t('Гость'))}" value="${esc(guestName)}"></label>`}<p class="fr-note bad" role="alert" hidden></p><div class="end"><button class="go wide">${esc(t('Сесть за доску'))}</button></div>${T.user ? '' : `<p class="fr-in-note soft small">${esc(t('Аккаунт не нужен. Если он есть, войдите сначала, и партия попадёт в историю.'))} <button class="link" type="button" data-v="login">${esc(t('Войти'))}</button></p>`}</form>`);
      if (T.langPicker) { const p = T.langPicker(); $$('button', p).forEach(b => { b.type = 'button'; }); x.children[0].after(p); } // внутри формы кнопка без type отправила бы её
      const i = $('input', x); if (i) i.oninput = () => { typed = guestName = i.value; }; x.onsubmit = async e => { e.preventDefault(); const b = $('.go', x); if (b.disabled) return; b.disabled = true; off?.(); off = null; /* поток открыт ещё до знакомства с сервером: после посадки нужен новый, уже от своего имени */ try { const nick = T.user ? undefined : keepName(guestName); take((await T.api.post(`games/${id}/join`, guestBody(nick))).game); } catch (y) { if (y.data?.game) take(y.data.game); b.disabled = false; const n = $('.fr-note', x); n.hidden = false; n.textContent = y.message; } if (!api.dead) listen(); }; return x; }

    api.sheet.addEventListener('click', async e => { const b = e.target.closest('[data-v], [data-say]'); if (!b || b.disabled || !g) return; if (b.dataset.say) return tell(b.dataset.say); const v = b.dataset.v;
      if (v === 'ask' || v === 'stay') { hot = null; sure = v === 'ask'; draw(); } else if (v === 'out') { api.dead = true; stop(); T.closeTable?.(); T.go(back); } else if (v === 'look') { stop(); return showGame(g, back); } else if (v === 'login') { T.linkBack = null; T.afterLogin = 'g/' + id; T.go('me/login'); }
      else if (v === 'again') { if (g.next && !nextMine) { try { const j = await T.api.post(`games/${g.next}/join`, guestBody()); if (!api.dead) T.go('g/' + j.game.id); } catch { if (!api.dead) T.go('g/' + g.next); } return; } nextMine = true; if (await send('again')) T.go('g/' + g.next); else nextMine = false; }
      else if (v === 'cancel' && g.phase === 'wait') { await send('cancel'); if (!api.dead) { stop(); T.closeTable?.(); T.go(back); } } else if (v === 'pass') { desk.cancel(); send('pass'); } else send(v); });
    const timer = setInterval(tick, 200), offLang = T.on('lang', () => { T.linkBack = back; T.go('g/' + id, { replace: true }); }), vis = () => { if (g) bell(); }; document.addEventListener('visibilitychange', vis);
    const stop = () => { clearInterval(timer); clearTimeout(lost); offLang(); document.removeEventListener('visibilitychange', vis); off?.(); off = null; if (title) { document.title = title; title = ''; } };
    const kill = T.closeTable; T.closeTable = () => { api.dead = true; stop(); kill(); };
    const listen = () => { off = T.api.stream(`games/${id}/events`, take, ok => { clearTimeout(lost); if (ok) { if (!linked) { linked = true; draw(); } } else lost = setTimeout(() => { linked = false; hot = null; draw(); }, 1500); }); };
    take(first); if (first.phase !== 'end' || first.result.by !== 'cancel') listen(); return api;
  }
})();
