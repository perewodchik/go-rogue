// Навыки: 23 темы, у каждой до четырёх ступеней. Ступень показывает не «сколько пройдено», а чем она доказана.
// Задание и таблица случаев: docs/learning/15-skills.md. Темы: js/data/topics.js.
//
//   T.skills.of('net')   → { level: 0–4, max: 3|4, facts: [{ ok, met, t, have, need }], due, dueAt, last, open }
//                          ok: ступень взята, met: условие выполнено, но ждёт предыдущую ступень
//   T.skills.next()      → { topic, why: 'готовая фраза', act: { t: 'готовая надпись кнопки', run() } }
//                          topic: запись из T.topics (topic.id, topic.t без перевода) или null, если тема тут ни при чём
//   T.skills.mix(8)      → [{ lesson, i } | { lesson, step }]  step: вопрос из самого урока, как в T.state.fix
//   T.skills.tasks('net')→ то же для одной темы, сначала нерешённые
//   T.skills.note(вид, данные)  записать доказательство: 'lesson', 'answer', 'pos', 'game'
//   T.skills.read(партия)→ случаи из партии: { atari: [1, 0, …], snap, link, finish, eyes }
//
// Доказательства лежат в T.state.skill[тема]:
//   seen { урок: когда }, ok { 'урок/номер' или 'урок:шаг': когда решено с первого раза }, mix [[когда, 1|0]], pos { номер: когда },
//   game [{ id, at, ok }], last и k: последний верный ответ и какой по счёту срок, top: высшая ступень. Она не падает.
(() => {
  const T = window.Tropa, C = window.TropaContent, G = window.Go, DAY = 864e5, WAIT = [1, 3, 7, 21, 60], t = (...a) => T.t(...a);
  const keyOf = q => q.step == null ? `${q.lesson}/${q.i}` : `${q.lesson}:${q.step}`, now = () => Date.now();

  // ---- вопросы темы: задачи и проверки в конце уроков ----
  const steps = {}, asks = id => steps[id] ||= T.lessonSteps(T.lesson(id)).map((s, step) => ({ lesson: id, step, kind: s.kind, i: s.fix?.i })).filter(q => q.kind !== 'show' && q.i == null).map(({ lesson, step, kind }) => ({ lesson, step, kind }));
  const picks = tp => tp.drills.flatMap(l => C.pick[l].map((_, i) => ({ lesson: l, i }))), quiz = tp => tp.lessons.flatMap(asks);
  const bare = ({ kind, ...q }) => q;

  // ---- хранилище ----
  const box = id => T.state.skill[id] ||= {};
  function ready() { // первый запуск: прежний прогресс превращаем в доказательства, лишнего не приписываем
    const S = T.state.skill ||= {}; if (S.$) return S; S.$ = { v: 1, read: [] }; const at = now(), bad = new Set(T.state.fix.map(keyOf));
    const from = T.state.skip ? T.route.findIndex(s => s.id === { rules: '0.05', tea: 'goro', market: 'fumi' }[T.state.skip]) : 0; // начал не с начала: пропущенные уроки открыты, но ничего не доказывают
    for (const tp of T.topics) {
      const e = {}, seen = tp.lessons.filter(l => T.isDone(l) && T.route.findIndex(s => s.id === l) >= from), ok = [...seen.flatMap(asks), ...picks(tp).filter(q => T.isDone('drill-' + q.lesson))].map(keyOf).filter(k => !bad.has(k)), pos = tp.pos.filter(i => T.isDone('pos-' + i));
      if (seen.length) e.seen = Object.fromEntries(seen.map(l => [l, at])); if (ok.length) e.ok = Object.fromEntries(ok.map(k => [k, at])); if (pos.length) e.pos = Object.fromEntries(pos.map(i => [i, at]));
      if (ok.length || pos.length) { e.last = at; e.k = 0; } if (Object.keys(e).length) { S[tp.id] = e; }
    }
    T.topics.forEach(tp => { if (S[tp.id]) S[tp.id].top = count(tp, S[tp.id]).level; }); return S;
  }
  const right = (e, at) => { e.k = e.k == null || !e.last ? 0 : at >= e.last + WAIT[e.k] * DAY ? Math.min(e.k + 1, WAIT.length - 1) : e.k; e.last = Math.max(e.last || 0, at); }; // раньше срока ответ подтверждает, но срок не растит
  const wrong = (e, at) => { e.k = 0; e.last = at; };

  // ---- ступени ----
  function count(tp, e) {
    const done = tp.lessons.filter(T.isDone).length, own = picks(tp), won = tp.pos.filter(i => e.pos?.[i] || T.isDone('pos-' + i)).length, ask = own.length || tp.pos.length ? own : quiz(tp);
    const solved = ask.filter(q => e.ok?.[keyOf(q)]).length, need = Math.min(3, ask.length), mix = (e.mix || []).filter(m => m[1]).length, game = (e.game || []).slice(-5), used = game.filter(c => c.ok).length, max = tp.game ? 4 : 3;
    const s = [
      { have: done, need: tp.lessons.length, ok: tp.lessons.length > 0 && done === tp.lessons.length, skipped: done > 0 && !Object.keys(e.seen || {}).length },
      { have: tp.pos.length && !own.length ? won : Math.min(solved, need), need: tp.pos.length && !own.length ? 1 : need, all: ask.length || tp.pos.length, solved: ask.length ? solved : won, ok: won > 0 || (need > 0 && solved >= need), kind: own.length ? 'drill' : tp.pos.length ? 'pos' : 'ask' },
      { have: Math.min(mix, 2), need: 2, ok: mix >= 2 },
      { have: used, need: 3, of: game.length, ok: !!tp.game && used >= 3, off: !tp.game },
    ];
    let level = 0; while (level < max && s[level].ok) level++; return { s, level, max };
  }
  const say = (tp, s) => [
    !tp.lessons.length ? t('Уроков пока нет') : s[0].skipped ? t('Уроки пропущены, их можно пройти в любое время') : t('Пройдено уроков: {k} из {m}', { k: s[0].have, m: s[0].need }),
    !tp.lessons.length ? t('Задачи появятся вместе с уроками') : s[1].kind === 'pos' ? (s[1].solved ? t('Доиграно с победой: {k} из {m}', { k: s[1].solved, m: s[1].all }) : t('Нужна победа хотя бы в одной позиции')) : s[1].kind === 'ask' ? t('Вопросы уроков с первого раза: {k} из {m}', { k: s[1].have, m: s[1].need }) : t('Задачи с первого раза: {k} из {m}', { k: s[1].have, m: s[1].need }),
    s[2].ok ? t('Верных ответов в смеси: {k}', { k: s[2].have }) : t('Верных ответов в смеси: {k} из {m}', { k: s[2].have, m: s[2].need }),
    s[3].off ? t('В партиях пока не отслеживаем') : s[3].of ? t('В партиях: {k} из последних {m}', { k: s[3].have, m: s[3].of }) : t('В ваших партиях такого случая ещё не было'),
  ];
  function of(id) {
    const tp = T.topic(id), e = ready()[id] || {}, { s, level: raw, max } = count(tp, e), level = Math.min(max, Math.max(raw, e.top || 0)), texts = say(tp, s);
    const last = e.last || null, dueAt = level >= 2 && last ? last + WAIT[e.k || 0] * DAY : null;
    return { id, level, max, open: tp.lessons.some(T.isDone), last, dueAt, due: !!dueAt && now() >= dueAt, facts: s.map((x, i) => ({ ok: i < level, met: x.ok, t: texts[i], have: x.have, need: x.need, of: x.of, all: x.all, solved: x.solved, kind: x.kind, off: x.off })) };
  }
  const lift = id => { const tp = T.topic(id), e = box(id); e.top = Math.max(e.top || 0, count(tp, e).level); }; // ступень не отнимаем

  // ---- что освежить и что решать дальше ----
  const openAsks = tp => { const own = picks(tp).filter(q => T.isDone(q.lesson)), all = quiz(tp).filter(q => T.isDone(q.lesson)), board = all.filter(q => q.kind !== 'choice'), l = [...own, ...board]; return (l.length ? l : all).map(bare); };
  const shuffle = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  // Сначала ошибки и то, что ещё не решали, потом решённое давно.
  const byAge = (tp, l) => { const e = ready()[tp.id] || {}, bad = new Set(T.state.fix.map(keyOf)); return shuffle(l).sort((a, b) => (bad.has(keyOf(b)) - bad.has(keyOf(a))) || ((e.ok?.[keyOf(a)] || 0) - (e.ok?.[keyOf(b)] || 0))); };
  function mix(n = 8) {
    ready(); const all = T.topics.map(tp => ({ tp, s: of(tp.id), q: openAsks(tp) })).filter(x => x.q.length); if (all.length < 2) return []; // из одной темы смеси не выйдет
    const slip = x => T.state.fix.some(f => T.topicOf(f.lesson) === x.tp), due = all.filter(x => x.s.due).sort((a, b) => a.s.dueAt - b.s.dueAt), rest = shuffle(all.filter(x => !x.s.due)), weak = rest.filter(x => slip(x) || x.s.level < 3).sort((a, b) => slip(b) - slip(a) || a.s.level - b.s.level), free = rest.filter(x => !weak.includes(x));
    const head = [...due, ...weak].slice(0, free.length ? n - 2 : n), order = [...head, ...free, ...due, ...weak].filter((x, i, a) => a.indexOf(x) === i); order.forEach(x => { x.q = byAge(x.tp, x.q); });
    const out = []; for (let k = 0; out.length < n && order.some(x => x.q[k]); k++) for (const x of order) if (x.q[k] && out.length < n) out.push(x.q[k]);
    return out;
  }
  const tasks = (id, n = 5) => { const tp = T.topic(id), own = picks(tp).filter(q => T.isDone(q.lesson)); return byAge(tp, own.length ? own : quiz(tp).filter(q => T.isDone(q.lesson)).map(bare)).slice(0, n); };
  const posOf = id => T.topic(id).pos.filter(i => T.isDone(T.posLesson(i)));
  const lessonAct = s => ({ t: t('Начать урок'), run: () => T.start(s.id) });
  function next() {
    const all = T.topics.map(tp => ({ tp, s: of(tp.id) })).filter(x => x.s.open), hand = mix(), blend = { t: t('Решать смесь'), run: () => T.startMix(hand) };
    const solve = tp => ({ t: t('Решать задачи'), run: () => T.startTopic(tp.id) });
    const due = all.filter(x => x.s.due).sort((a, b) => a.s.dueAt - b.s.dueAt)[0];
    if (due) return { topic: due.tp, why: t('Пора освежить: последний верный ответ был {d}.', { d: T.date(due.s.last) }), act: hand.length ? blend : solve(due.tp) };
    for (const { tp, s } of all) if (!s.facts[1].met && s.level < 2) { // урок пройден, второй ступени нет
      const f = s.facts[1]; if (f.kind === 'pos') { const i = posOf(tp.id).find(i => !T.isDone('pos-' + i)); if (i == null) continue; return { topic: tp, why: t('Уроки пройдены. Проверьте тему за доской: доиграйте позицию.'), act: { t: t('Доиграть позицию'), run: () => T.startPos(i) } }; }
      const left = tasks(tp.id).filter(q => !box(tp.id).ok?.[keyOf(q)]); if (!left.length) continue;
      return { topic: tp, why: f.have ? t('До второй ступени осталась {n} задача с первого раза.|До второй ступени осталось {n} задачи с первого раза.|До второй ступени осталось {n} задач с первого раза.', { n: f.need - f.have }) : t('Урок пройден, задач ещё не решали.'), act: solve(tp) };
    }
    const third = all.find(x => x.s.level === 2); if (third && hand.length) return { topic: third.tp, why: t('Задачи получаются. Теперь узнайте приём без подсказки, в смеси.'), act: blend };
    const fourth = all.find(x => x.s.level === 3 && x.s.max === 4); if (fourth) return { topic: fourth.tp, why: t('В задачах тема держится. Теперь ищите её в партии.'), act: { t: t('Выбрать соперника'), run: () => T.go('play') } };
    const step = T.route.find(s => s.lesson && !T.isDone(s.id)), cur = T.current(), tp = step && T.topicOf(step.lesson); if (!step || !cur) return { topic: null, why: t('Все открытые темы подтверждены. Дальше их проверят партии.'), act: { t: t('Выбрать соперника'), run: () => T.go('play') } };
    return cur.id === step.id ? { topic: tp || null, why: all.length ? t('Пройденное подтверждено. Следующий урок: «{l}».', { l: t(T.title(step)) }) : t('Навыки появятся после первых уроков. Начните с урока «{l}».', { l: t(T.title(step)) }), act: lessonAct(step) }
      : { topic: tp || null, why: t('Сначала шаг «{s}» на тропе, за ним урок «{l}».', { s: t(T.title(cur)), l: t(T.title(step)) }), act: { t: t('На тропу'), run: () => T.go('trail') } };
  }

  // ---- запись доказательств ----
  const NOTE = {
    lesson({ id }) { const tp = T.topicOf(id); if (!tp) return; (box(tp.id).seen ||= {})[id] = now(); return tp.id; },
    answer({ lesson, i, step, ok, first, hint, mix: blind }) {
      const tp = T.topicOf(lesson); if (!tp || !first) return; const e = box(tp.id), at = now(), good = ok && !hint;
      if (good) { (e.ok ||= {})[keyOf({ lesson, i, step })] = at; right(e, at); } else wrong(e, at);
      if (blind) { (e.mix ||= []).push([at, +!!good]); e.mix = [1, 0].flatMap(v => e.mix.filter(m => m[1] === v).slice(-4)).sort((a, b) => a[0] - b[0]); } return tp.id;
    },
    pos({ i, won }) { const tp = T.topicOfPos(i); if (!tp || !won) return; const e = box(tp.id), at = now(); (e.pos ||= {})[i] = at; right(e, at); return tp.id; },
    game({ id, at, cases }) { // повтор той же партии заменяет её случаи
      for (const [tid, l] of Object.entries(cases)) { const e = box(tid), had = e.game?.some(c => c.id === id), list = [...(e.game || []).filter(c => c.id !== id), ...l.map(ok => ({ id, at, ok }))].sort((a, b) => a.at - b.at).slice(-10); if (!list.length) continue; e.game = list; if (!had && l.some(Boolean)) right(e, Math.max(at, e.last || 0)); lift(tid); }
    },
  };
  const note = (kind, data) => { ready(); const id = NOTE[kind](data); if (id) lift(id); T.save(); return id; };
  for (const ev of ['lesson', 'answer', 'pos']) T.on?.(ev, x => note(ev, x));

  // ---- партии: считаем в паузах, порциями по 6 мс, и помним, какие уже посчитаны ----
  const mine = g => g.rec.me ?? g.me, sign = g => `${g.id}:${g.rec.log.length}`, wait = () => T.state.games.filter(g => g.id && g.rec?.log && /^[BW]$/.test(mine(g)) && !ready().$.read.includes(sign(g))).sort((a, b) => (a.at || 0) - (b.at || 0));
  const rest = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 16)); let busy = false;
  async function work() {
    if (busy) return; busy = true;
    for (let g; (g = wait()[0]);) { const S = T.state.skill, key = sign(g); let cases = {}; try { cases = await read(g, rest); } catch { /* испорченная запись ничего не доказывает */ } if (T.state.skill !== S) continue; S.$.read = [...S.$.read.filter(k => k.split(':')[0] !== g.id), key].slice(-80); note('game', { id: g.id, at: g.at || now(), cases }); }
    busy = false;
  }
  T.on?.('game', () => setTimeout(work, 1500));

  // ==== Что видно в партии ====
  // Правило для всех случаев: удача засчитывается сразу, а промах только тогда, когда он чего-то стоил:
  // соперник снял цепочку, увёл её или разрезал. Ход в другое место, который ничем не кончился, ошибкой не считаем.
  const other = c => 3 - c;
  function chains(b) { const id = new Int16Array(b.a.length).fill(-1), list = []; for (let p = b.s; p < b.a.length - b.s; p++) { const c = b.a[p]; if ((c !== 1 && c !== 2) || id[p] >= 0) continue; const st = [p], lib = new Set(), k = list.length; id[p] = k; for (let q = 0; q < st.length; q++) for (const d of b.d) { const j = st[q] + d, v = b.a[j]; if (v === 0) lib.add(j); else if (v === c && id[j] < 0) { id[j] = k; st.push(j); } } list.push({ c, st, lib: [...lib] }); } return { id, list }; }
  const chain = (b, p) => { const g = b.group(p); return { c: b.a[p], st: g.st, lib: [...g.lib] }; }, after = (b, p, c) => { const z = b.copy(); return z.play(p, c) < 0 ? null : z; };
  const nearIn = (b, x) => { const out = new Map(); for (const p of x.st) for (const d of b.d) { const j = p + d; if (b.a[j] === other(x.c)) { const y = chain(b, j); out.set(Math.min(...y.st), y); } } return [...out.values()].filter(y => y.lib.length === 1); }; // чужие соседи в атари
  // Поймают ли цепочку, если первым ходит охотник: один ход, лестница или погоня с непрерывными атари.
  function caught(b, p, left = { n: 500 }) { const x = chain(b, p), o = other(x.c); if (x.lib.length > 2 || left.n-- < 0) return false; if (x.lib.length === 1) return !!after(b, x.lib[0], o); return x.lib.some(q => { const z = after(b, q, o); return z && !flees(z, p, left); }); }
  function flees(b, p, left = { n: 500 }) { const x = chain(b, p); if (x.lib.length > 1 || left.n-- < 0) return true; return [x.lib[0], ...nearIn(b, x).map(y => y.lib[0])].some(q => { const z = after(b, q, x.c); if (!z || !z.a[p]) return false; const n = chain(z, p).lib.length; return n > 2 || (n === 2 && !caught(z, p, left)); }); }
  const saves = (b, x) => [...new Set([x.lib[0], ...nearIn(b, x).map(y => y.lib[0])])].filter(q => { const z = after(b, q, x.c); if (!z) return false; const n = chain(z, x.st[0]).lib.length; return n > 2 || (n === 2 && !caught(z, x.st[0])); });

  // Атари: снять чужую цепочку или спасти свою.
  function atariAt(b, me, { list }) { const take = [], save = []; for (const x of list) { if (x.lib.length !== 1) continue; if (x.c === me) { const m = saves(b, x); if (m.length) save.push({ p: x.st[0], size: x.st.length, m }); } else { const z = after(b, x.lib[0], me); if (z && z.ko < 0 && (x.st.length > 1 || flees(b, x.st[0]))) take.push({ p: x.st[0], size: x.st.length, m: [x.lib[0]] }); } } return { take, save }; } // взятие в ко сюда не относится, а один обречённый камень можно и не снимать
  // Обратный захват: у чужой цепочки два дыхания, вброс в одно из них ловит её при любом ответе.
  function snapAt(b, me, { list }) {
    const o = other(me), out = []; for (const x of list) { if (x.c !== o || x.lib.length !== 2) continue; for (const p of x.lib) {
      const q = x.lib.find(k => k !== p), z = after(b, p, me); if (!z || z.cap[me] > b.cap[me]) continue; const bait = chain(z, p); if (bait.lib.length !== 1 || bait.lib[0] !== q) continue;
      if (nearIn(z, chain(z, x.st[0])).some(y => !y.st.includes(p))) continue; // соперник спасётся, сняв соседей
      const u = after(z, q, o); if (!u || u.a[p]) continue; const big = chain(u, q); if (big.lib.length !== 1 || big.st.length <= bait.st.length || big.st.length < 2 || !big.st.includes(x.st[0])) continue; if (after(u, big.lib[0], me)) out.push({ m: p, p: x.st[0], size: x.st.length }); } } return out;
  }
  // Соединить: если в этот пункт сходит соперник, одна из двух цепочек окажется в атари.
  function linkAt(b, me, { id, list }) {
    const o = other(me), out = []; for (let p = b.s; p < b.a.length - b.s; p++) {
      if (b.a[p]) continue; const own = [...new Set(b.d.map(d => p + d).filter(j => b.a[j] === me).map(j => id[j]))]; if (own.length < 2 || !own.some(k => list[k].lib.length === 2)) continue;
      const z = after(b, p, o); if (!z || z.cap[o] > b.cap[o]) continue; const cut = chain(z, p); if (cut.lib.length === 1 && after(z, cut.lib[0], me)) continue; // разрезающий камень сам снимается
      const hurt = own.map(k => list[k]).filter(x => x.lib.length === 2 && chain(z, x.st[0]).lib.length === 1), u = after(b, p, me); if (!hurt.length || !u) continue; const n = chain(u, p).lib.length; if (n > 2 || (n === 2 && !caught(u, p))) out.push({ m: p, p: hurt[0].st[0], size: Math.max(...hurt.map(x => x.st.length)) });
    } return out;
  }

  async function read(g, tick = () => null) {
    const r = g.rec, V = { B: 1, W: 2 }, me = V[r.me ?? g.me], op = other(me), out = { atari: [], snap: [], link: [], finish: [], eyes: [] }, n = g.n || r.n || 19, b = new G.Board(n), at = p => b.i(...T.xy(p)); let t0 = performance.now();
    const breathe = async () => { if (performance.now() - t0 > 6) { await tick(); t0 = performance.now(); } };
    (r.setup?.b || []).forEach(p => { b.a[at(p)] = 1; }); (r.setup?.w || []).forEach(p => { b.a[at(p)] = 2; });
    const log = r.log.map(m => ({ c: V[m[0]], p: Array.isArray(m) ? m[1] : m.slice(1) })); let risk = [], traps = [], gaps = []; // что было на доске перед прошлым ходом человека и осталось без ответа
    for (const m of log) {
      const i = m.p ? at(m.p) : -1;
      if (m.c === me) {
        const all = chains(b), now = atariAt(b, me, all), snap = snapAt(b, me, all), link = linkAt(b, me, all);
        for (const x of traps) if (!snap.some(y => y.p === x.p) && b.a[x.p] === op && !caught(b, x.p)) { out.snap.push(0); break; } // соперник успел починить
        const hit = [...now.take, ...now.save].filter(x => x.m.includes(i)); if (hit.length) out.atari.push(1); if (snap.some(x => x.m === i)) out.snap.push(1); if (link.some(x => x.m === i)) out.link.push(1);
        risk = hit.length ? [] : [...now.take.map(x => ({ ...x, foe: 1 })), ...now.save].filter(x => x.size > 1); traps = snap.some(x => x.m === i) ? [] : snap; gaps = link.some(x => x.m === i) ? [] : link.filter(x => x.size > 1);
        if (b.play(i, m.c) < 0) return {}; // запись не по правилам
      } else {
        if (b.play(i, m.c) < 0) return {};
        if (risk.some(x => x.foe ? b.a[x.p] === op && chain(b, x.p).lib.length > 1 && !caught(b, x.p) : b.a[x.p] !== me)) out.atari.push(0); // увели или сняли
        if (gaps.some(x => x.m === i && b.a[x.p] === me && chain(b, x.p).lib.length === 1)) out.link.push(0); risk = []; gaps = [];
      }
      await breathe();
    }
    // Конец пасами: чем человек оставил доску.
    const end = log.slice(-2), full = chains(b).list; if (end.length < 2 || end.some(m => m.p) || full.reduce((a, x) => a + x.st.length, 0) < n * 1.5) return out;
    const mine = full.filter(x => x.c === me), whose = async (z, c) => { const s = new Float32Array(z.a.length), part = n > 13 ? 3 : n > 9 ? 6 : 15, k = Math.ceil(120 / part); for (let j = 0; j < k; j++) { const o = G.ownership(z, c, part); for (let p = 0; p < s.length; p++) s[p] += o[p] / k; await breathe(); } return x => x.st.reduce((a, p) => a + s[p], 0) / x.st.length * (me === 1 ? 1 : -1); };
    const big = mine.filter(x => x.st.length >= 6); if (big.length) { const u = await whose(b, me), v = await whose(b, op); out.eyes.push(+big.every(x => (u(x) + v(x)) / 2 > .35)); }
    let hole = 0; for (const x of mine) { // цепочку снимут, хотя один ход её спасал. Мёртвые камни, которым ход уже не помог бы, не в счёт
      if (hole || x.st.length < 3 || !caught(b, x.st[0])) continue; for (const q of x.lib) { const z = after(b, q, me); if (!z || caught(z, x.st[0])) continue; if ((await whose(z, op))(x) > .35) { hole = 1; break; } } }
    out.finish.push(1 - hole); return out;
  }

  T.skills = { of, next, mix, tasks, note, read, pos: posOf, key: keyOf, ready, watch: work, days: WAIT, blank: () => [t('Знаю'), t('Читаю'), t('Узнаю сам'), t('Применяю')], has: (id, q) => !!ready()[id]?.ok?.[keyOf(q)] };
  if (window.document) addEventListener('DOMContentLoaded', () => { const old = !T.state.skill?.$; ready(); if (old) T.save(); setTimeout(work, 2500); });
})();
