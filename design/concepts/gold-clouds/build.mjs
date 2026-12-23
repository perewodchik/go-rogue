// Собирает прототип в один файл index.html: node build.mjs
import { readFileSync as rd, writeFileSync as wr } from 'node:fs';
import { build } from 'esbuild';
const here = new URL('.', import.meta.url), cur = new URL('../../../curriculum/senseis/', here);
const J = f => JSON.parse(rd(new URL(f, cur), 'utf8'));

// Уроки первых двух районов. Диаграммы не меняются, лишние поля отброшены.
const S = s => ({ n: s.size || 0, b: s.black, w: s.white, l: s.labels || [], m: s.marks || [], v: s.moves.map(([c, p]) => c + p) });
const lessons = J('lessons.json').filter(l => l.id < '2').map(l => ({
  id: l.id, t: l.title, skill: l.skill, idea: l.idea, d: l.diagrams.map(d => ({ t: d.text, ...S(d.sgf) })),
  trap: l.trap && { t: l.trap.text, ...S(l.trap.sgf) }, src: l.pages,
}));
// Проверка без подсказки: та же позиция, повёрнутая и с другими цветами. [урок, диаграмма или 'trap', сколько ходов, кто отвечает]
const CHECK = {
  '0.02': [[0, 1], [2, 1], ['trap', 1]], '0.03': [[1, 1], ['trap', 1]], '0.10': [[0, 1], [1, 1]], '0.11': [[1, 1]],
  '1.01': [[0, 9]], '1.02': [], '1.03': [[0, 1], [1, 1], [2, 3]], '1.04': [[2, 1], ['trap', 1]], '1.05': [[0, 1]],
  '1.12': [[0, 2, 'B'], [2, 2, 'B'], [3, 2, 'B']], '1.15': [[0, 1]], '1.17': [[0, 3]], '1.18': [[0, 2, 'B']], '1.23': [[0, 1]],
};
// Задачи, которые я просмотрел на доске и счёл подходящими к уроку.
const PICK = { '1.01': ['ladderexercise11', 'ladderexercise12'], '1.03': ['beginnerexercise297'], '1.05': ['beginnerexercise21'] };
const own = (f, d) => { try { return JSON.parse(rd(new URL('src/' + f, here), 'utf8')); } catch { return d; } }, picks = own('problems-pick.json', null), lines = own('lines.json', {});
const P = J('problems.json'), pts = s => s ? s.split(' ') : [];
const base = Object.fromEntries(Object.entries(PICK).map(([k, ids]) => [k, ids.map(id => ({ id, line: P.find(x => x.id === id).answers[0].moves.split(' '), task: '' }))]));
const pick = Object.fromEntries(Object.entries(picks || base).map(([k, l]) => [k, l.map(q => { const p = P.find(x => x.id === q.id); return { id: q.id, n: p.size, b: pts(p.black), w: pts(p.white), line: q.line, alt: q.alt || [], task: q.task, src: p.source }; })]));
const book = J('book.json').filter(p => p.parts).map(p => ({ t: p.title, about: p.about, who: p.where, note: p.note, stage: p.stage, page: p.page,
  parts: p.parts.map(x => typeof x === 'string' ? x : x.sgf ? { t: x.text || x.caption || '', ...S(x.sgf) } : (x.text || '')).filter(Boolean) }));
const bookAll = J('book.json').map(p => [p.title, p.where, p.stage]);
const { moves, drop, more } = await import('./src/extra.mjs'), extra = {};
for (const l of lessons) { // действия поверх диаграмм урока
  const src = [...l.d, l.trap].filter(Boolean); for (const [k, v] of Object.entries(moves[l.id] || {})) (k === 'trap' ? l.trap : l.d[k]).v = v;
  if (more[l.id]) extra[l.id] = more[l.id].map(({ at, without = [], n, ...s }) => { const d = at == null ? { n, b: [], w: [], l: [], m: [], t: s.t || '' } : src[at]; return { ...s, d: { n: d.n, b: d.b.filter(p => !without.includes(p)), w: d.w, l: s.l || [], m: [], v: s.v || [], t: d.t, who: s.who } }; });
  if (drop[l.id]) l.d = l.d.filter((_, i) => !drop[l.id].includes(i));
}
wr(new URL('src/data.json', here), JSON.stringify({ lessons, check: CHECK, extra, pick, lines, book, bookAll, drills: J('drills.json') }));

const out = await build({ entryPoints: [new URL('src/main.js', here).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, write: false, minify: true, format: 'iife', target: 'es2022', loader: { '.json': 'json' }, legalComments: 'none' });
const font = (n, w) => ['cyrillic', 'latin'].map(s => `@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${rd(new URL(`node_modules/@fontsource/${n.toLowerCase()}/files/${n.toLowerCase()}-${s}-${w}-normal.woff2`, here)).toString('base64')})format("woff2");unicode-range:${s === 'latin' ? 'U+0-2FF,U+2000-22FF' : 'U+400-4FF'}}`).join('');
const html = rd(new URL('src/page.html', here), 'utf8')
  .replace('/*FONTS*/', () => font('Underdog', 400) + font('Alegreya', 500) + font('Alegreya', 700))
  .replace('/*CSS*/', () => rd(new URL('src/style.css', here), 'utf8'))
  .replace('/*JS*/', () => out.outputFiles[0].text.replaceAll('</script', '<\\/script'));
wr(new URL('index.html', here), html);
console.log('index.html', (html.length / 1024 | 0) + ' КБ');
