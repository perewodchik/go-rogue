// Связь со своим сервером (server/server.mjs): аккаунт, прогресс на всех устройствах, история, партии по ссылке.
//
//   T.api.on      есть ли сервер. Страница открыта файлом или обычным сервером файлов: false, и ни одного лишнего запроса
//   T.api.ready   обещание: ответ сервера получен, T.user известен
//   T.api.get('games/abc'), post, put, patch   ответ JSON; ошибка это Error с полями code и data, текст уже переведён
//   T.api.stream('games/abc/events', данные => …, связь => …)   живые обновления, возвращает функцию «закрыть»
//   T.user        { login, name, face, lang, since } или null. Меняется вместе с событием user
//
// Прогресс (T.state) у вошедшего хранится и в браузере, и на сервере. Гость, который был здесь до входа, ждёт отдельно и возвращается после выхода.
(() => {
  const T = window.Tropa, { t } = T, SYNC = 'tropa.sync', GUEST = 'tropa.guest', LEFT = 'tropa.left.';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* хранилища может не быть */ } };
  const here = /^https?:$/.test(location.protocol) && !!document.querySelector('meta[name=tropa-server]'), base = here ? new URL('api/', location.href.split(/[?#]/)[0].replace(/[^/]*$/, '')).href : ''; // метку в страницу ставит сам сервер
  T.user = null;

  // ---- ошибки: сервер присылает код, слова выбираем здесь ----
  const pause = s => s < 60 ? t('Слишком часто. Подождите {n} секунду.|Слишком часто. Подождите {n} секунды.|Слишком часто. Подождите {n} секунд.', { n: s }) : t('Слишком много попыток. Подождите {n} минуту.|Слишком много попыток. Подождите {n} минуты.|Слишком много попыток. Подождите {n} минут.', { n: Math.ceil(s / 60) });
  const WHY = {
    offline: () => t('Нет связи с сервером.'), slow: d => pause(d?.wait || 5), auth: () => t('Нужно войти в аккаунт.'), none: () => t('Не найдено.'), big: () => t('Слишком большой запрос.'), origin: () => t('Откройте сайт заново: адрес страницы изменился.'),
    login_form: () => t('От 3 до 20 знаков: буквы одного алфавита, цифры, _ и -.'), login_taken: () => t('Такой логин уже занят.'), login_bad: () => t('Логин или пароль не подходят.'), password_short: () => t('Нужно хотя бы 8 знаков.'), password_long: () => t('Не длиннее 200 знаков.'), password_weak: () => t('Такой пароль подбирают первым. Придумайте другой.'), password_bad: () => t('Пароль не подходит.'),
    turn: () => t('Сейчас не ваш ход.'), stale: () => t('На доске уже другое. Посмотрите ещё раз.'), illegal: () => t('Сюда ходить нельзя.'), phase: () => t('Сейчас этого сделать нельзя.'), time: () => t('Время вышло.'), seat: () => t('Вы не играете в этой партии.'), taken: () => t('Место уже занято.'), undo_wait: () => t('Просьба уже отправлена.'), undo_refused: () => t('Соперник не согласился вернуть ход.'), undo_none: () => t('Возвращать нечего.'), early: () => t('Партия только началась: её можно отменить.'), late: () => t('Партию уже нельзя отменить.'), many_games: () => t('Слишком много незаконченных партий. Закончите или отмените старые.'), terms: () => t('Такие условия не подходят.'),
    empty: () => t('Напишите хотя бы пару слов.'), shot_bad: () => t('Снимок не похож на картинку.'), shot_big: () => t('Снимок больше 8 МБ.'), full: () => t('Место для замечаний закончилось.'),
  };
  class Fault extends Error { constructor(code, data, status) { super(); /* с текстом здесь у ошибки появилось бы своё поле message, а слова зависят от языка */ this.code = code; this.data = data || {}; this.status = status || 0; } get message() { return (WHY[this.code] || (() => t('Сервер не справился. Попробуйте ещё раз.')))(this.data); } }

  const call = async (method, path, body) => {
    if (!here) throw new Fault('offline'); let r; const url = base + String(path).replace(/^\/?(api\/)?/, '');
    try { r = await fetch(url, { method, credentials: 'same-origin', ...(method !== 'GET' && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }) }); } catch { throw new Fault('offline'); }
    const j = await r.json().catch(() => null); if (!j) throw new Fault('offline', null, r.status); if (!r.ok) throw new Fault(j.error || 'server', j, r.status); return j;
  };
  const stream = (path, on, link = () => { }) => { // после обрыва подключается сам: сначала это делает браузер, а если сервер ответил отказом, то мы
    let es, dead = false, again = 0, wait = 1000; const open = () => { es = new EventSource(base + path); es.onopen = () => { wait = 1000; link(true); }; es.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } on(d); }; es.onerror = () => { if (dead) return; link(false); if (es.readyState === 2) { clearTimeout(again); again = setTimeout(open, wait); wait = Math.min(15000, wait * 2); } }; };
    // Ушли со страницы: браузер держит её про запас вместе с соединением, и соперник думал бы, что мы за доской.
    const hide = () => { clearTimeout(again); es.close(); }, show = e => { if (e.persisted && !dead) open(); }; addEventListener('pagehide', hide); addEventListener('pageshow', show);
    open(); return () => { dead = true; hide(); removeEventListener('pagehide', hide); removeEventListener('pageshow', show); };
  };

  // ---- прогресс: слияние двух версий. Пройденное не теряем, настройки берём те, что новее ----
  const obj = x => x && typeof x === 'object' && !Array.isArray(x), idOf = x => obj(x) ? x.id || JSON.stringify(x) : JSON.stringify(x), when = x => Array.isArray(x) ? +x[0] || 0 : +x?.at || 0;
  const unite = (a, b) => { const m = new Map(); for (const x of [...(b || []), ...(a || [])]) m.set(idOf(x), x); return [...m.values()]; };
  const deep = (a, b) => { if (b == null) return a; if (a == null) return b; if (Array.isArray(a) && Array.isArray(b)) return unite(a, b).sort((x, y) => when(x) - when(y)).slice(-200); if (obj(a) && obj(b)) { for (const k of Object.keys(b)) if (k !== '__proto__') a[k] = deep(a[k], b[k]); return a; } if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b); return a; };
  const KNOWN = new Set(['hero', 'done', 'beat', 'notes', 'read', 'fix', 'games', 'skill', 'open', 'set', 'since', 'zero']);
  function merge(a, b, fresher) { // b вливается в a. fresher: b новее, её настройки главнее. Объекты внутри a остаются теми же: на них может смотреть партия
    if (!b) return a; if ((a.zero || 0) !== (b.zero || 0)) { if ((b.zero || 0) > (a.zero || 0)) { for (const k of Object.keys(a)) delete a[k]; Object.assign(a, b); } return a; } // на одном из устройств начали с нуля: старое не возвращаем
    a.done = deep(a.done, b.done); a.read = deep(a.read, b.read); a.beat = deep(a.beat, b.beat); a.notes = [...new Set([...(a.notes || []), ...(b.notes || [])])]; a.fix = unite(a.fix, b.fix);
    a.games = unite(a.games, b.games).sort((x, y) => when(y) - when(x)).slice(0, 60);
    const step = {}; for (const [k, v] of Object.entries(b.skill || {})) if (obj(v) && (v.last || 0) > (a.skill?.[k]?.last || 0)) step[k] = v.k; a.skill = deep(a.skill, b.skill); for (const [k, v] of Object.entries(step)) a.skill[k].k = v; // срок повторения идёт вместе с последним ответом
    for (const [k, v] of Object.entries(b.open || {})) if (k !== '__proto__' && !((a.open[k]?.log?.length || 0) >= (v?.log?.length || 0))) a.open[k] = v; if (fresher) { a.hero = b.hero || a.hero; a.set = { ...a.set, ...b.set }; }
    if (b.since) a.since = Math.min(a.since || b.since, b.since); for (const k of Object.keys(b)) if (!KNOWN.has(k) && k !== '__proto__' && (fresher || a[k] === undefined)) a[k] = b[k]; return a;
  }

  // ---- отправка: через полторы секунды после изменения ----
  let rev = 0, ver = 0, timer = 0, busy = false, again = false, quiet = false, seen = Date.now();
  const meta = () => read(SYNC), mark = dirty => write(SYNC, T.user && { user: T.user.login, rev, dirty, hero: { name: T.user.name, face: T.user.face }, at: dirty ? Date.now() : meta()?.at || Date.now() });
  // Имя и портрет у аккаунта одни на все устройства. Своё значение главнее, только если его меняли здесь (base: что было на сервере в прошлый раз).
  const blend = (state, fresher, me, base) => { const h = T.state.hero, own = base && (h.name !== base.name || h.face !== base.face); merge(T.state, state, fresher); if ((T.state.zero || 0) === (state?.zero || 0) || own) T.state.hero = own ? h : { ...T.state.hero, name: me.name, face: me.face }; };
  const soon = (ms = 1500) => { clearTimeout(timer); timer = setTimeout(push, ms); };
  async function push() {
    if (!T.user) return; if (busy) { again = true; return; } busy = true; const v = ver, u = T.user; let next = 0;
    try { const h = T.state.hero; if (h.name !== u.name || h.face !== u.face) { const j = await call('PATCH', 'me', { name: h.name, face: h.face }); if (T.user === u) { T.user = j.me; h.name = j.me.name; h.face = j.me.face; T.emit('user', T.user); } }
      const j = await call('PUT', 'state', { state: T.state, rev }); rev = j.rev; if (T.user) mark(v !== ver); if (v !== ver) next = 1500; }
    catch (e) { if (e.code === 'conflict' && T.user) { const m = meta(); const was = T.user, now = { ...was, ...(e.data.state?.hero && { name: e.data.state.hero.name, face: e.data.state.hero.face }) }; silent(() => { blend(e.data.state, e.data.at > (m?.at || 0), now, was); T.save(); }); T.user = now; rev = e.data.rev; mark(true); next = 60; } else if (e.code === 'auth') ended(); else next = 20000; }
    busy = false; if (again) { again = false; next ||= 60; } if (next) soon(next);
  }
  const silent = f => { quiet = true; try { f(); } finally { quiet = false; } };
  T.on('state', () => { if (quiet || !T.user) return; ver++; mark(true); soon(); });

  // ---- вход и выход ----
  const redraw = () => { if (T.tab && !document.body.classList.contains('at-table')) T.go([T.tab, ...(T.args || [])].map(encodeURIComponent).join('/'), { replace: true }); };
  function adopt(state) { const set = T.state.set; silent(() => { T.reset('fresh'); if (state) Object.assign(T.state, state); T.state.set = { ...set, ...state?.set }; T.state.games ||= []; if (T.user) T.state.hero = { ...T.state.hero, name: T.user.name, face: T.user.face }; T.save(); }); for (const k of Object.keys(T.state.set)) if (T.state.set[k] !== set[k]) T.emit('set:' + k, T.state.set[k]); }
  function enter(j) { // вошли: гость этого браузера откладывается, на его место встаёт прогресс аккаунта
    if (!T.user) write(GUEST, T.state); T.user = j.me; rev = j.rev; adopt(j.state); const left = read(LEFT + j.me.login); if (left) { write(LEFT + j.me.login, null); merge(T.state, left.state, left.at > j.at); silent(T.save); mark(true); soon(200); } else mark(false);
    if (j.me.lang && !read('tropa.lang') && !langOf()) T.setLang(j.me.lang); T.emit('user', T.user);
  }
  const langOf = () => { try { return localStorage.getItem('tropa.lang'); } catch { return null; } };
  function out() { clearTimeout(timer); T.user = null; rev = 0; write(SYNC, null); const g = read(GUEST); write(GUEST, null); adopt(g); T.emit('user', null); }
  function ended() { const m = meta(); if (T.user && m?.dirty) write(LEFT + T.user.login, { state: T.state, at: m.at }); out(); redraw(); } // вход закончился на другом устройстве: неотправленное дождётся следующего входа

  const A = T.api = {
    on: false, here, get: p => call('GET', p), post: (p, b) => call('POST', p, b), put: (p, b) => call('PUT', p, b), patch: (p, b) => call('PATCH', p, b), stream,
    why: e => e?.message || t('Не получилось'),
    async register(x) { const j = await call('POST', 'auth/register', { lang: T.i18n.lang, state: { ...T.state, hero: { ...T.state.hero, name: x.name || x.login } }, ...x }); T.user = j.me; rev = j.rev; silent(() => { T.state.hero = { ...T.state.hero, name: j.me.name, face: j.me.face }; T.save(); }); mark(false); T.emit('user', T.user); return j.me; },
    async login(x) { enter(await call('POST', 'auth/login', x)); return T.user; },
    async logout(all) { clearTimeout(timer); if (meta()?.dirty) { await push(); clearTimeout(timer); } await call('POST', 'auth/logout', { all: !!all }); out(); },
    async password(old, fresh) { await call('POST', 'auth/password', { old, new: fresh }); }, async remove(password) { await call('POST', 'auth/delete', { password }); out(); },
    // Что осталось от гостя, который играл здесь до входа.
    get leftover() { const g = T.user && !meta()?.skip && read(GUEST); if (!g) return null; const mine = new Set(T.state.games.map(x => x.id)), lessons = Object.keys(g.done || {}).filter(k => /^\d+\.\d+$/.test(k) && !T.state.done[k]).length, games = (g.games || []).filter(x => x.rec && !mine.has(x.id)).length; return lessons + games ? { lessons, games } : null; },
    async takeGuest() { const g = read(GUEST); if (!g || !T.user) return; delete g.zero; g.games = (g.games || []).filter(x => x.rec); if (T.state.zero) g.zero = T.state.zero; merge(T.state, g, false); write(GUEST, null); T.save(); await call('POST', 'auth/claim').catch(() => { }); }, leaveGuest() { write(SYNC, { ...meta(), skip: true }); },
    info: () => A.about ||= call('GET', 'info').catch(e => { A.about = null; throw e; }),
    local: /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname),
    page: id => `${location.href.split(/[?#]/)[0].replace(/index\.html$/, '')}#g/${id}`,
  };
  // Начать с нуля: другие устройства узнают об этом и не вернут старое.
  T.startOver = mode => { const h = T.state.hero; T.reset(mode); T.state.zero = Date.now(); if (T.user) T.state.hero = h; T.save(); };
  T.state.since ||= Math.min(Date.now(), ...T.state.games.map(g => g.at || Infinity));

  // Партия закончена: запись сразу уходит в историю. Не ушла: попадёт туда вместе с прогрессом. Партии по ссылке сервер записал сам.
  T.on('game', g => { if (T.user && g.rec && ['bot', 'ogs', 'sgf'].includes(g.kind)) call('POST', 'history', g).catch(() => { }); });
  T.on('lang', l => { if (T.user && T.user.lang !== l) call('PATCH', 'me', { lang: l }).then(j => { if (T.user) T.user = j.me; }).catch(() => { }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden || !T.user || Date.now() - seen < 60000 || document.body.classList.contains('at-table')) return; seen = Date.now(); if (meta()?.dirty) return soon(0); call('GET', 'me').then(j => { if (!j.me) return ended(); if (j.rev !== rev && !meta()?.dirty) { T.user = j.me; rev = j.rev; adopt(j.state); mark(false); T.emit('user', T.user); } }).catch(() => { }); });

  A.ready = !here ? Promise.resolve(false) : call('GET', 'me').then(j => {
    A.on = true; if (T.state.demo && !j.me) { silent(() => { T.reset('fresh'); }); T.walked = null; redraw(); } // образец прогресса только для показа без сервера, на сервере новичок начинает с первого шага
    const m = meta(); if (j.me) { const same = m?.user === j.me.login; if (!same && !m?.user) write(GUEST, T.state); T.user = j.me; rev = j.rev; const was = JSON.stringify(T.state);
      if (same && m.dirty) { if (j.rev !== m.rev) silent(() => { blend(j.state, j.at > m.at, j.me, m.hero); T.save(); }); mark(true); soon(300); } else { if (!same || j.rev !== m.rev) adopt(j.state); mark(false); } T.emit('user', T.user); if (was !== JSON.stringify(T.state)) redraw(); } else if (m?.user) { if (m.dirty) write(LEFT + m.user, { state: T.state, at: m.at }); out(); redraw(); }
    return true;
  }, () => false);
})();
