// Собирает js/data/content.js из curriculum/: node design/concepts/tropa/tools/build-data.mjs
// Диаграммы не меняются. Проверенные руками задачи и реплики лежат в tools/src.
import { readFileSync as rd, writeFileSync as wr } from 'node:fs';
const here = new URL('.', import.meta.url), cur = new URL('../../../../curriculum/senseis/', here);
const J = f => JSON.parse(rd(new URL(f, cur), 'utf8')), own = f => JSON.parse(rd(new URL('src/' + f, here), 'utf8'));
const S = s => ({ n: s.size || 0, b: s.black, w: s.white, l: s.labels || [], m: s.marks || [], v: s.moves.map(([c, p]) => c + p) });
const lessons = J('lessons.json').map(l => ({ id: l.id, t: l.title, skill: l.skill, idea: l.idea, d: l.diagrams.map(d => ({ t: d.text, ...S(d.sgf) })), trap: l.trap && { t: l.trap.text, ...S(l.trap.sgf) }, src: l.pages }));
// Проверка: та же позиция, отражённая и с другими цветами. [диаграмма или 'trap', сколько ходов, кто отвечает, цель]
// Цвета в цели не называем: после отражения они могут поменяться.
const check = {
  '0.02': [[0, 1, 0, 'Займите последнее дыхание и снимите камень.'], [1, 1, 0, 'Снимите три камня одним ходом.'], ['trap', 1, 0, 'Один ход снимает сразу две группы. Найдите его.']],
  '0.03': [[1, 1, 0, 'Снимите всю группу ходом внутрь.'], ['trap', 1, 0, 'Кажется, что сюда ходить нельзя. Но этот ход снимает два камня.']],
  '0.10': [[0, 1, 0, 'Одним ходом поставьте в атари две группы.'], [1, 1, 0, 'Снова двойное атари: заденьте обе группы сразу.']], '0.11': [[1, 1, 0, 'Разрежьте чужие камни, пока они не соединились.']],
  '1.01': [[0, 9, 0, 'Поймайте камень лестницей: каждый ход снова атари.']], '1.03': [[0, 1, 0, 'Поймайте камень сетью: не атари, а на шаг дальше.'], [1, 1, 0, 'Поймайте сетью два камня.'], [2, 3, 0, 'Сначала атари, потом сеть.']],
  '1.04': [[2, 1, 0, 'Ваш камень сняли. Заберите в ответ всю группу.'], ['trap', 1, 0, 'Отдайте камень, чтобы потом снять больше.']], '1.05': [[0, 1, 0, 'Поймайте группу: соединиться она не успеет.']],
  '1.12': [[0, 2, 'B', 'Ваш камень в атари. Спасите его.'], [2, 2, 'B', 'Соперник заглянул в разрез. Соединитесь.'], [3, 2, 'B', 'Соперник толкается между камнями. Закройте дорогу.']],
  '1.15': [[0, 1, 0, 'Внутри три пункта. Одним ходом не дайте сделать два глаза.']], '1.17': [[0, 3, 0, 'Сузьте место снаружи, потом займите середину.']], '1.18': [[0, 2, 'B', 'Внутри четыре пункта в ряд. Ответьте так, чтобы группа жила.']], '1.23': [[0, 1, 0, 'Начните короткую лестницу.']],
};
const { moves, drop, more, texts, unmark, land } = await import('./src/extra.mjs'), extra = {};
for (const l of lessons) {
  const src = [...l.d, l.trap].filter(Boolean);
  for (const [k, v] of Object.entries(moves[l.id] || {})) (k === 'trap' ? l.trap : l.d[k]).v = v;
  for (const [k, t] of Object.entries(texts[l.id] || {})) (k === 'trap' ? l.trap : l.d[k]).t = t;
  for (const [k, p] of Object.entries(unmark[l.id] || {})) l.d[k].m = l.d[k].m.filter(x => !p.includes(x));
  for (const k of land[l.id] || []) l.d[k].land = 1; // показать территорию цветом
  if (more[l.id]) extra[l.id] = more[l.id].map(({ at, from, without = [], n, b = [], w = [], ...s }) => {
    const far = from && lessons.find(x => x.id === from[0]).d[from[1]], d = far || (at == null ? { n, b, w, t: s.t || '' } : src[at]);
    return { ...s, d: { n: d.n, b: d.b.filter(p => !without.includes(p)), w: d.w.filter(p => !without.includes(p)), l: s.l || [], m: [], v: s.v || [], t: d.t, who: s.who } };
  });
  if (drop[l.id]) l.d = l.d.filter((_, i) => !drop[l.id].includes(i));
}
const P = new Map(J('problems.json').map(p => [p.id, p])), pts = s => s ? s.split(' ') : [];
const pick = Object.fromEntries(Object.entries(own('problems-pick.json')).map(([k, l]) => [k, l.map(q => {
  const p = P.get(q.id); return { id: q.id, n: p.size, b: pts(p.black), w: pts(p.white), v: q.line, alt: q.alt || [], task: q.task, src: p.source };
})]));
const book = J('book.json').map(p => ({ t: p.title, about: p.about, who: p.where, note: p.note, stage: p.stage, page: p.page,
  parts: p.parts?.map(x => typeof x === 'string' ? x : x.sgf ? { t: x.text || x.caption || '', ...S(x.sgf) } : x.text || '').filter(Boolean) }));
// Вся программа: ступени, разделы, уроки. Готовый текст есть не у всех.
const ready = new Set(lessons.map(l => l.id)), program = [];
for (const line of rd(new URL('../../../../docs/learning/01-program.md', here), 'utf8').split(/\r?\n/)) {
  let m;
  if ((m = line.match(/^## (\d)\. (.+)/))) program.push({ n: +m[1], t: m[2], exam: '', kyu: '', sections: [] });
  else if (!program.length) continue;
  else if ((m = line.match(/^(\d+–\d+ кю)\./))) program.at(-1).kyu = m[1];
  else if ((m = line.match(/^\*\*Экзамен:\*\* (.+)/))) program.at(-1).exam = m[1];
  else if ((m = line.match(/^### (.+)/))) program.at(-1).sections.push({ t: m[1], l: [] });
  else if ((m = line.match(/^\| (\d\.\d\d) \| (.+?) \| (.+?) \|/))) program.at(-1).sections.at(-1)?.l.push([m[1], m[2].replace(/\[(.+?)\]\(.+?\)/g, '$1'), ready.has(m[1]) ? 1 : 0]);
}
for (const s of program) s.sections = s.sections.filter(x => x.l.length);
const topics = {}; for (const p of P.values()) topics[p.topic] = (topics[p.topic] || 0) + 1;
const out = { program, lessons, check, extra, pick, book, drills: J('drills.json'), lines: own('lines.json'), topics };
wr(new URL('../js/data/content.js', here), '// Собран: tools/build-data.mjs. Материалы Sensei\'s Library, Open Content License, см. curriculum/senseis/NOTICE.md\nwindow.TropaContent = ' + JSON.stringify(out) + ';\n');
console.log(lessons.length, 'уроков,', book.length, 'страниц,', Object.values(pick).flat().length, 'задач,', program.map(s => s.t + ' ' + s.sections.reduce((a, x) => a + x.l.length, 0)).join(' | '));
