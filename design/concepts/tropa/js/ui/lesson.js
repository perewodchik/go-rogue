// Урок, задачи и смесь. Диаграммы и ходы приходят из content.js, здесь только порядок действий.
// Каждый ответ уходит событием answer { lesson, i | step, ok, first, hint, mix }, пройденный урок событием lesson { id }.
(() => {
  const T = window.Tropa, C = window.TropaContent, { esc } = T, t = (...a) => T.t(...a);
  // Проверка себя: та же позиция, отражённая и с другими цветами. Запоминается приём, а не место.
  function turned(d, seed, alt) {
    const n = (d.n || 19) - 1, k = 1 + seed % 7, sw = seed % 2, f = p => { let [x, y] = T.xy(p); if (k & 1) x = n - x; if (k & 2) y = n - y; if (k & 4) [x, y] = [y, x]; return T.pt(x, y); }, flip = c => sw ? (c === 'B' ? 'W' : 'B') : c, line = v => v.map(m => flip(m[0]) + f(m.slice(1)));
    const b = d.b.map(f), w = d.w.map(f); return { n: d.n, b: sw ? w : b, w: sw ? b : w, l: [], m: [], v: line(d.v), alt: (alt || []).map(line), who: d.who && flip(d.who), goal: d.goal };
  }
  T.lessonSteps = L => {
    const out = L.d.map((d, i) => ({ kind: 'show', d, text: d.t, first: !i })); if (L.trap) out.push({ kind: 'show', d: L.trap, text: L.trap.t, trap: true });
    (C.check[L.id] || []).forEach(([i, n, who, goal], q) => { const s = i === 'trap' ? L.trap : L.d[i]; out.push({ kind: 'solve', d: turned({ ...s, v: s.v.slice(0, n), who, goal }, L.id.charCodeAt(3) * 3 + q * 5 + 1) }); });
    (C.extra[L.id] || []).forEach(s => out.push({ ...s, text: s.t, first: !out.length }));
    if (!C.check[L.id] && C.pick[L.id]) out.push(T.drillSteps(L.id)[0]); // в каждом уроке есть хотя бы один свой ход
    out.forEach((s, step) => { if (s.kind !== 'show') s.fix ||= { lesson: L.id, step }; }); return out;
  };
  T.drillSteps = id => C.pick[id].map((p, i) => ({ kind: 'solve', d: { n: p.n, b: p.b, w: p.w, l: [], m: [], v: p.v }, alt: p.alt, task: p.task, fix: { lesson: id, i } }));

  // ---- тексты: переводим целую строку, потом убираем лишнее ----
  const dot = x => !x || /[.!?…。！？]⟧?$/.test(x) ? x : /[㐀-鿿]$/.test(x) ? x + '。' : x + '.';
  const bare = x => /^[^.。]+[.。]⟧?$/.test(x) ? x.replace(/[.。](⟧?)$/, '$1') : x; // одна фраза в заголовке стоит без точки
  const taskText = s => { const x = t(s); return bare(/^(Чёрные|Белые) ходят\. /.test(s) ? x.replace(/^(⟦?)[^.。]+[.。]\s*/, '$1') : x); }; // чей ход, написано ниже
  const turnOf = c => c === 'B' ? t('Ход чёрных') : t('Ход белых'), more = last => last ? t('Готово') : t('Дальше');
  // В смеси говорим, чего добиться, и молчим, каким приёмом. Порядок строк важен: берём первую подходящую.
  const AIMS = [
    [/не дайте сделать|[Уу]бейте|Добейте|ложным|Сузьте/, () => t('Не дайте чужой группе выжить')], [/два глаза|живой|живым|жила|Пожертвуйте/, () => t('Сделайте свою группу живой')], [/Разрежьте/, () => t('Не дайте чужим камням соединиться')],
    [/режут (бамбук|косой)|Соединитесь|Закройте (дорогу|разрез)/, () => t('Не дайте разрезать свои камни')], [/Поймайте|[Сс]нимите/, () => t('Поймайте чужие камни')], [/Спасите|Защитите|защитите/, () => t('Спасите свои камни')], [/атари|лестниц|сетью|Прижмите|Отдайте|Заберите|снимает/, () => t('Поймайте чужие камни')],
  ];

  // Ошибки ждут на вкладке «Задачи», пока их не решат с первого раза.
  const same = a => b => a.lesson === b.lesson && a.i === b.i && a.step === b.step;
  T.fixStep = f => f.step == null ? T.drillSteps(f.lesson)[f.i] : T.lessonSteps(T.lesson(f.lesson))[f.step];
  const slip = f => { if (f && !T.state.fix.some(same(f))) { T.state.fix.push({ lesson: f.lesson, ...(f.step == null ? { i: f.i } : { step: f.step }) }); T.save(); } }, clear = f => { if (f) { T.state.fix = T.state.fix.filter(x => !same(f)(x)); T.save(); } };
  const tell = (s, ui, ok, miss) => { if (s.fix) T.emit('answer', { ...s.fix, ok, first: ok ? !miss : miss === 1, hint: ok && miss > 1, mix: !!ui.mix }); };
  // Показать, чем плох ход: камень снимают или соперник занимает нужное место.
  async function refute(api, p, me, key, miss) {
    const desk = api.table, keep = desk.board.copy(), foe = me === 'B' ? 'W' : 'B', b = desk.board, i = T.idxOf(b, p); desk.marks([]); const k = await desk.put(p, me); if (api.dead) return ''; if (k < 0) { desk.marks([{ p, kind: 'x' }]); T.clack(.2); return i === b.ko ? t('Это ко: сразу брать обратно нельзя.') : t('Сюда нельзя: у камня не будет дыханий.'); }
    await T.sleep(300); if (api.dead) return ''; let text = t('Задача пока не решена. Посмотрите ещё раз.');
    if (b.libs(i, 2) === 1) { const l = b.group(i).st.flatMap(q => b.d.map(d => q + d)).find(q => b.a[q] === 0), n = await desk.put(T.nameOf(b, l), foe); if (n > 0) text = n > 1 ? t('Вашим камням не хватило дыханий, их сняли.') : t('Вашему камню не хватило дыханий, его сняли.'); }
    else if (miss > 1 && key && !desk.st.has(key) && await desk.put(key, foe) >= 0) text = t('Соперник занял важный пункт. Он обведён.');
    await T.sleep(900); if (api.dead) return ''; desk.fromBoard(keep); return text;
  }

  async function show(api, s, ui, L) {
    const desk = api.table, d = s.d, v = d.v || [], who = T.teacher(ui.mentor, s.trap ? t('Осторожно') : ''), text = dot(t(s.text)), base = { top: who, title: ui.title, body: s.first && L ? t(L.idea) : text, note: s.first && L ? text : '', steps: ui.steps };
    if (v.length && v.length <= 3) { // игрок сам ставит камни
      for (const m of v) {
        const c = m[0], p = m.slice(1); if (c !== v[0][0]) { await T.sleep(420); if (api.dead) return; await desk.put(p, c); continue; }
        desk.marks([...T.marksOf(d), { p, kind: 'ring' }]); T.sheet(api, { ...base, act: c === 'B' ? t('Поставьте чёрный камень на отмеченный пункт') : t('Поставьте белый камень на отмеченный пункт'), stone: c });
        for (;;) { const a = await desk.ask(c); if (api.dead) return; if (a === p) break; T.nope(api); } desk.marks(T.marksOf(d)); await desk.put(p, c); if (api.dead) return;
      }
    } else if (v.length) { T.sheet(api, base); await T.sleep(600); let i = 0; for (const m of v) { if (api.dead) return; await desk.put(m.slice(1), m[0]); i++; desk.marks([...T.marksOf(d), ...v.slice(0, i).map((x, k) => ({ p: x.slice(1), kind: 'text', text: k + 1 })).filter(x => desk.st.has(x.p))]); await T.sleep(430); } }
    if (api.dead) return; const r = await T.sheet(api, { ...base, go: more(ui.last), alt: v.length > 3 ? t('Показать ещё раз') : null }); if (r === 'alt') { desk.lay(d); return show(api, s, ui, L); } return true;
  }
  // После ответа в смеси: какая это была тема и где о ней прочитать.
  const named = (s, ui) => { const tp = ui.mix && T.topicOf(s.fix.lesson); return tp ? `<div class="told"><p><small>${esc(t('Тема'))}</small><b>${esc(t(tp.t))}</b></p><button class="alt" data-v="page">${esc(t('Страница учебника'))}</button></div>` : ''; };
  const closing = async (s, ui, sheet) => { const a = await sheet; if (a === 'page') { ui.read(T.topicOf(s.fix.lesson)); return null; } return a; };
  async function solve(api, s, ui) {
    const desk = api.table, v = s.d.v, me = s.d.who || v[0][0]; let miss = 0, lines = [v, ...(s.alt || [])], q = 0;
    const title = s.aim || (s.task ? taskText(s.task) : s.d.goal ? bare(t(s.d.goal)) : t('Теперь сами'));
    const body = s.aim ? t('Тему назовём после ответа.') : s.task ? '' : me === 'B' ? t('Тот же приём, другое место. Вы играете чёрными.') : t('Тот же приём, другое место. Вы играете белыми.');
    const card = (note, tone, go) => T.sheet(api, { top: T.teacher(ui.mentor), title, body: go && s.aim ? '' : body, note, tone, act: go ? '' : turnOf(me), stone: go ? null : me, steps: ui.steps, go, foot: go ? named(s, ui) : '' }); card();
    while (lines.some(l => l[q])) {
      const nx = lines.find(l => l[q])[q]; if (nx[0] !== me) { await T.sleep(420); if (api.dead) return; lines = lines.filter(l => l[q] === nx); await desk.put(nx.slice(1), nx[0]); q++; continue; }
      const p = await desk.ask(me); if (api.dead) return; if (desk.st.has(p)) { T.nope(api); continue; } const hit = lines.filter(l => l[q]?.slice(1) === p);
      if (hit.length) { lines = hit; await desk.put(p, me); if (api.dead) return; q++; desk.marks([{ p, kind: 'good' }]); if (lines.some(l => l[q])) card(t('Верно. Продолжайте.'), 'ok'); }
      else { miss++; slip(s.fix); tell(s, ui, false, miss); const key = lines[0][q].slice(1), text = await refute(api, p, me, key, miss); if (api.dead) return; desk.marks(miss > 1 ? [{ p: key, kind: 'ring' }] : [{ p, kind: 'x' }]); card(text, 'bad'); }
    }
    tell(s, ui, true, miss); ui.passed?.(!miss); const a = await closing(s, ui, card(miss ? t('Верно. Эта задача ждёт на вкладке «Задачи».') : t('Верно!'), 'ok', more(ui.last))); return a && (miss ? 'miss' : 'clean');
  }
  async function choice(api, s, ui) {
    const desk = api.table, opts = s.opts.map(o => t(o)), title = t(s.ask), why = t(s.why); for (const m of s.play || []) { await T.sleep(420); if (api.dead) return; await desk.put(m.slice(1), m[0]); } let miss = 0;
    for (;;) { const a = await T.sheet(api, { top: T.teacher(ui.mentor), title, note: miss ? why : '', tone: 'bad', opts, steps: ui.steps }); if (api.dead) return; if (+a === s.right) break; miss++; slip(s.fix); tell(s, ui, false, miss); T.clack(.2); }
    T.clack(.6); tell(s, ui, true, miss); ui.passed?.(!miss); const a = await closing(s, ui, T.sheet(api, { top: T.teacher(ui.mentor), title, note: t('Верно. {why}', { why }), tone: 'ok', steps: ui.steps, go: more(ui.last), foot: named(s, ui) })); return a && (miss ? 'miss' : 'clean');
  }
  async function dead(api, s, ui) {
    const desk = api.table, left = new Set(s.dead); let miss = 0;
    while (left.size) { T.sheet(api, { top: T.teacher(ui.mentor), title: t(s.ask), note: miss ? t(s.why) : '', tone: 'bad', act: t('Остался {n} камень|Осталось {n} камня|Осталось {n} камней', { n: left.size }), steps: ui.steps }); const p = await desk.ask(null); if (api.dead) return; if (!desk.st.has(p)) continue; if (!left.has(p)) { miss++; slip(s.fix); tell(s, ui, false, miss); T.clack(.2); desk.marks([{ p, kind: 'x' }]); continue; } const g = desk.board.group(T.idxOf(desk.board, p)).st.map(i => T.nameOf(desk.board, i)); g.forEach(x => left.delete(x)); desk.marks([]); await desk.lift(g); }
    tell(s, ui, true, miss); ui.passed?.(!miss); const a = await closing(s, ui, T.sheet(api, { top: T.teacher(ui.mentor), title: t('Доска чистая'), note: t('Верно. Теперь можно считать.'), tone: 'ok', steps: ui.steps, go: more(ui.last), foot: named(s, ui) })); return a && (miss ? 'miss' : 'clean');
  }
  const KIND = { show, solve, choice, dead };

  async function run(api, steps, ui, L) {
    let clean = 0, asked = 0; for (let i = 0; i < steps.length; i++) {
      const s = steps[i]; ui.at?.(i); api.table.lay(s.d); const r = await KIND[s.kind](api, s, { ...ui, steps: { i: i + (ui.from || 0), n: steps.length + (ui.from || 0) }, last: i === steps.length - 1 }, L); if (api.dead || !r) return null;
      if (s.kind !== 'show') { asked++; if (r === 'clean') { clean++; clear(s.fix); } }
    } return { clean, asked };
  }
  const outcome = r => !r.asked ? '' : r.clean === r.asked ? t('Всё с первого раза.') : t('Ошибки ждут на вкладке «Задачи».');
  const scene = d => ({ scene: d.scene, theme: d.id }), home = lesson => T.route.find(s => s.lesson === lesson)?.d || T.here();
  const rung = (tp, was) => tp ? `<div class="told"><p><small>${esc(t('Тема'))}</small><b>${esc(t(tp.t))}</b></p>${T.rank ? T.rank(tp.id, { from: was }) : ''}</div>` : '';

  // ---- урок ----
  T.startLesson = async step => {
    const L = T.lesson(step.lesson), d = step.d, tp = T.topicOf(step.lesson), was = tp && T.skills.of(tp.id).level, api = T.openTable(scene(d)); let steps = T.lessonSteps(L);
    if (!steps.length) steps = [{ kind: 'show', first: true, d: { n: 9, b: [], w: [], v: [] }, text: '' }];
    const r = await run(api, steps, { title: t(L.t), mentor: d.teacher }, L); if (!r) return; const fresh = !T.isDone(step.id); T.finish(step.id); T.emit('lesson', { id: step.lesson }); if (fresh) T.justDone = step.id;
    const next = fresh && T.current(), no = T.route.filter(x => x.lesson && x.d === d).findIndex(x => x.id === step.id) + 1; if (fresh) T.cheer(api);
    // Второй, негромкий выход: закрепить тему задачами, а если они решены, прочитать страницу учебника.
    const left = tp ? T.skills.tasks(tp.id).filter(q => !T.skills.has(tp.id, q)) : [], side = !tp ? null : left.length ? [t('Задачи по теме'), () => T.startTopic(tp.id)] : [t('Страница учебника'), () => api.close('book/manual/' + tp.page)];
    const a = await T.sheet(api, { top: `<div class="passed"><div class="laid"><b>${no}</b></div>${T.teacher(d.teacher)}</div>`, title: fresh ? t('Урок пройден') : t('Урок повторён'), body: dot(t(L.skill)), note: outcome(r), foot: rung(tp, was), alt: side?.[0], go: !next ? t('На тропу') : next.lesson ? t('Дальше: {s}', { s: t(T.lesson(next.lesson).t) }) : next.duel ? t('Дальше: {s}', { s: t(T.people[next.duel].name) }) : t('Дальше') });
    if (a === 'alt') return side[1](); api.close(next ? 'trail' : undefined); if (next) { T.justDone = null; T.start(next.id); }
  };

  // ---- задачи: урока, темы, ошибки ----
  const ending = (r, body) => ({ title: r.clean === r.asked ? t('Всё с первого раза') : t('С первого раза {k} из {n}', { k: r.clean, n: r.asked }), body: body || (r.clean === r.asked ? '' : t('Остальные ждут на вкладке «Задачи».')), go: t('Готово') });
  const sheetEnd = async (api, d, r, o) => { const a = await T.sheet(api, { top: T.teacher(d.teacher), ...ending(r), ...o }); if (a !== 'alt') api.close(); return a; };
  const drillDone = ls => ls.forEach(l => { if (C.pick[l] && C.pick[l].every((_, i) => T.skills.has(T.topicOf(l)?.id, { lesson: l, i })) && !T.isDone('drill-' + l)) T.finish('drill-' + l); });
  T.startDrill = async id => { T.from = `br:${id}`; const d = home(id), tp = T.topicOf(id), was = tp && T.skills.of(tp.id).level, api = T.openTable({ ...scene(d), label: t('Закончить') }), r = await run(api, T.drillSteps(id), { mentor: d.teacher }, T.lesson(id)); if (!r) return; T.finish('drill-' + id); await sheetEnd(api, d, r, { foot: rung(tp, was) }); };
  T.startTopic = async id => {
    const tp = T.topic(id), items = T.skills.tasks(id), steps = items.map(T.fixStep).filter(Boolean); if (!steps.length) return; const d = home(items[0].lesson), was = T.skills.of(id).level, api = T.openTable({ ...scene(d), label: t('Закончить') });
    const r = await run(api, steps, { mentor: d.teacher }, null); if (!r) return; drillDone([...new Set(items.map(q => q.lesson))]); const a = await sheetEnd(api, d, r, { foot: rung(tp, was), alt: t('Страница учебника') }); if (a === 'alt') api.close('book/manual/' + tp.page);
  };
  T.startFix = async () => { const st = T.state.fix.map(f => ({ s: T.fixStep(f), f })).filter(x => x.s).map(x => ({ ...x.s, fix: x.f })), d = T.here(); if (!st.length) return; const api = T.openTable({ ...scene(d), label: t('Закончить') }), r = await run(api, st, { mentor: d.teacher }, null); if (r) await sheetEnd(api, d, r); };

  // ---- смесь: темы вперемешку и без названий. Уйти можно в любой момент, остаток дождётся ----
  const kept = () => { const m = T.skills.ready().$.mix; return m?.items?.length ? m : null; };
  T.mixLeft = () => kept()?.items.length || 0;
  T.startMix = async items => {
    const old = !items && kept(), list = (old ? old.items : items?.length ? items : T.skills.mix()).filter(q => T.fixStep(q)), res = old ? old.res : [], was = old ? old.was : Object.fromEntries(T.topics.map(x => [x.id, T.skills.of(x.id).level])); if (!list.length) return;
    const from = res.length, seed = Date.now() % 97, st = list.map((q, k) => { const s = T.fixStep(q); if (s.kind !== 'solve') return s; const aim = AIMS.find(([re]) => re.test(s.task || s.d.goal || '')); if (!aim) return s; const d = turned(s.d, seed + k * 5, s.alt); return { ...s, d, alt: d.alt, task: null, aim: aim[1]() }; }), d = T.here(), api = T.openTable({ ...scene(d), label: t('Закончить') });
    const keep = n => { T.skills.ready().$.mix = n < list.length ? { items: list.slice(n), res, was } : null; T.save(); }; let at = 0; keep(0);
    const r = await run(api, st, { mentor: d.teacher, mix: true, from, at: i => { at = i; }, passed: ok => { res.push([T.topicOf(list[at].lesson)?.id, +ok]); keep(at + 1); }, read: tp => api.close('book/manual/' + tp.page) }, null); if (!r) return;
    drillDone([...new Set(list.map(q => q.lesson))]); const good = res.filter(x => x[1]).length, sum = new Map(); res.forEach(([id, ok]) => { if (!id) return; const x = sum.get(id) || [0, 0]; x[0] += ok; x[1]++; sum.set(id, x); });
    const up = [...sum.keys()].filter(id => T.skills.of(id).level > (was[id] ?? 0)), rows = [...sum].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
    const small = x => `<small>${esc(x)}</small>`, said = (id, k, n) => up.includes(id) ? small(t('Новая ступень: {s}', { s: T.skills.blank()[T.skills.of(id).level - 1] })) : k === n ? '' : small(n === 1 ? t('Не с первого раза') : t('{k} из {n} с первого раза', { k, n }));
    const foot = `<ul class="mixed">${rows.map(([id, [k, n]]) => `<li><button data-v="page:${id}"><b>${esc(t(T.topic(id).t))}</b>${said(id, k, n)}</button>${T.rank ? T.rank(id, { from: was[id] }) : ''}</li>`).join('')}</ul>`;
    const a = await T.sheet(api, { top: T.teacher(d.teacher), ...ending({ clean: good, asked: res.length }, good < res.length ? t('Темы, где вышло хуже, стоят первыми. Нажмите, чтобы открыть страницу учебника.') : ''), foot, alt: T.skills.mix().length ? t('Ещё одна смесь') : null });
    if (a === 'alt') return T.startMix(T.skills.mix()); api.close(a.startsWith('page:') ? 'book/manual/' + T.topic(a.slice(5)).page : undefined);
  };
})();
