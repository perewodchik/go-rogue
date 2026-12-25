// Собирает и проверяет учебник: node curriculum/build-textbook.mjs [--only basics,near] [--show ladder]
// Источник: curriculum/textbook/<номер>-<часть>.mjs. Содержание и правила: docs/learning/13-textbook.md
//
// export default { id, t, about, pages: [{
//   id, t, lead, topic?, from?,             // topic: тема из js/data/topics.js; from: «14 кю и сильнее», если рано новичку
//   view?: 'article' | 'compare',           // другой вид страницы, без него разбор по шагам
//   steps: [{ say, d?, t?, more? }],        // 2–5 шагов. У статьи t подзаголовок, more ещё абзацы и диаграммы
//   pairs?: [{ title, ask, good, bad }],    // у сравнения: вопрос и номера шагов от нуля, верный и неверный
//                                           // или only: одна доска. Номер после последнего шага это miss
//   miss: { say, d? }?,                     // частая ошибка
//   try: { lessons: [], drills: [], pos: [] }, see: ['id соседних страниц'] }] }
//
// Диаграмма d рисуется картой:
//   { t: 'Подпись', n: 9, at: [0, 0], map: ['. . X O .', '. X 1 O .'], turn: 'B', v: ['Bcd'], is: {...} }
//   X чёрный, O белый, . пусто, 1–9 ходы по очереди начиная с turn, a–h буквы на пустых пунктах, * точка на пустом.
//   n: размер доски (по умолчанию размер карты). at: где на доске левый верхний угол карты [столбец, строка] от нуля.
//   v: ходы после цифр или вместо них, 'Bcd' это чёрные в cd (буквы столбца и строки, как в SGF). Нужны для хода в освободившийся пункт.
//   on: { 'cd': 'a' } буква прямо на камне.
//   is: что диаграмма обещает. Сборка проверяет после всех ходов:
//     takes: { B: 1, W: 3 }   сколько камней сняли чёрные и белые
//     gone: ['cd'], stays: ['cd']   пункт пуст или занят
//     atari: ['cd'], libs: { cd: 3 }   дыхания цепочки в конце; libs0: то же до ходов
//     status: 'жива' | 'мертва' | 'решает ход' | 'ко' вместе с rows: ['XXXXO', ...] для tools/life-status.mjs, key: [[x, y]] ход, который убивает
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { status } from '../tools/life-status.mjs'

const here = new URL('.', import.meta.url), tropa = new URL('../design/concepts/tropa/', here), args = process.argv.slice(2), opt = k => args.includes(k) ? args[args.indexOf(k) + 1] : null
globalThis.window = { Tropa: {} }; for (const f of ['js/data/content.js', 'js/core/go.js', 'js/data/topics.js']) new Function('window', readFileSync(new URL(f, tropa), 'utf8'))(globalThis.window)
const { TropaContent: C, Go, Tropa: T } = globalThis.window, V = { B: 1, W: 2 }, L = 'abcdefghijklmnopqrs', pt = (x, y) => L[x] + L[y], xy = p => [L.indexOf(p[0]), L.indexOf(p[1])], errs = [], warn = []
const words = s => (s || '').split(/\s+/).filter(x => /[\p{L}\d]/u.test(x)).length

export function diagram(d, where) {
  const bad = m => errs.push(`${where}${d.t ? ` «${d.t}»` : ''}: ${m}`), rows = d.map.map(r => r.trim().split(/\s+/)), h = rows.length, w = rows[0].length, n = d.n || Math.max(w, h), [ax, ay] = d.at || [0, 0], o = { t: d.t || '', n, b: [], w: [], v: [], l: [], m: [] }, nums = []
  if (!d.t) bad('нет подписи t'); if (rows.some(r => r.length !== w)) bad(`строки разной длины: ${rows.map(r => r.length)}`); if (ax + w > n || ay + h > n) bad('карта не помещается на доске')
  rows.forEach((r, y) => r.forEach((c, x) => { const p = pt(ax + x, ay + y); if (c === 'X') o.b.push(p); else if (c === 'O') o.w.push(p); else if (/^[1-9]$/.test(c)) nums[+c] = p; else if (/^[a-h]$/.test(c)) o.l.push(`${p}:${c}`); else if (c === '*') o.m.push(p); else if (c !== '.') bad(`непонятный знак ${c}`) }))
  let turn = d.turn || 'B'; nums.slice(1).forEach((p, i) => { if (!p) return bad(`нет хода ${i + 1}`); o.v.push(turn + p); turn = turn === 'B' ? 'W' : 'B' }); o.v.push(...(d.v || [])); for (const [p, c] of Object.entries(d.on || {})) o.l.push(`${p}:${c}`)
  const b = new Go.Board(n), i = p => b.i(...xy(p)); o.b.forEach(p => { b.a[i(p)] = 1 }); o.w.forEach(p => { b.a[i(p)] = 2 })
  const free = p => b.group(i(p)).lib.size; for (const p of [...o.b, ...o.w]) if (!free(p)) { bad(`камень ${p} без дыханий`); break }
  const is = d.is || {}, libs = (want, when) => Object.entries(want || {}).forEach(([p, k]) => { if (b.a[i(p)] === 0) bad(`${when}: в ${p} нет камня`); else if (free(p) !== k) bad(`${when}: у ${p} дыханий ${free(p)}, обещано ${k}`) }); libs(is.libs0, 'до ходов')
  o.v.forEach((m, k) => { if (m.slice(1) === '--') return b.play(-1, V[m[0]]); if (b.play(i(m.slice(1)), V[m[0]]) < 0) bad(`ход ${k + 1} ${m} не по правилам`) })
  libs(is.libs, 'после ходов'); libs(Object.fromEntries((is.atari || []).map(p => [p, 1])), 'атари'); if (is.takes) for (const c of ['B', 'W']) if ((is.takes[c] || 0) !== b.cap[V[c]]) bad(`${c} снял ${b.cap[V[c]]}, обещано ${is.takes[c] || 0}`)
  for (const p of is.gone || []) if (b.a[i(p)]) bad(`${p} должен быть пуст`); for (const p of is.stays || []) if (!b.a[i(p)]) bad(`${p} должен стоять`)
  if (is.status) { if (!is.rows) bad('у status нужны rows'); else { const s = status(is.rows); if (s.name !== is.status) bad(`статус «${s.name}», обещано «${is.status}»`); if (is.key && JSON.stringify(s.kills.map(String).sort()) !== JSON.stringify(is.key.map(String).sort())) bad(`убивает ${JSON.stringify(s.kills)}, обещано ${JSON.stringify(is.key)}`) } }
  if (o.v.length && b.cap[1] + b.cap[2] && !is.takes) warn.push(`${where} «${d.t}»: ходы снимают камни (B ${b.cap[1]}, W ${b.cap[2]}), а is.takes нет`)
  return o
}
const show = o => { // карта для документа: ходы цифрами
  const all = [...o.b, ...o.w, ...o.v.map(m => m.slice(1)), ...o.l.map(s => s.slice(0, 2)), ...o.m].filter(p => p !== '--').map(xy), big = o.n > 9; let x0 = 0, y0 = 0, x1 = o.n - 1, y1 = o.n - 1; if (big) { x0 = Math.max(0, Math.min(...all.map(p => p[0])) - 1); x1 = Math.min(o.n - 1, Math.max(...all.map(p => p[0])) + 1); y0 = Math.max(0, Math.min(...all.map(p => p[1])) - 1); y1 = Math.min(o.n - 1, Math.max(...all.map(p => p[1])) + 1) }
  const g = {}; o.b.forEach(p => { g[p] = 'X' }); o.w.forEach(p => { g[p] = 'O' }); o.m.forEach(p => { g[p] = '*' }); o.l.forEach(s => { g[s.slice(0, 2)] ??= s.slice(3) }); const late = []; o.v.forEach((m, k) => { const p = m.slice(1); if (p !== '--' && !g[p]) g[p] = String(k + 1); else late.push(`${k + 1}: ${m[0] === 'B' ? 'чёрные' : 'белые'} ${p === '--' ? 'пас' : `в ${p}`}`) })
  const out = []; for (let y = y0; y <= y1; y++) out.push(Array.from({ length: x1 - x0 + 1 }, (_, k) => (g[pt(x0 + k, y)] || '.').padEnd(1)).join(' ')); return out.join('\n') + (late.length ? `\n${late.join(', ')}` : '')
}

const only = opt('--only')?.split(','), parts = []
for (const f of readdirSync(new URL('textbook/', here)).filter(f => f.endsWith('.mjs')).sort()) { const p = (await import(new URL('textbook/' + f, here))).default; if (!only || only.includes(p.id)) parts.push(p) }
const ids = new Map(); for (const p of parts) for (const g of p.pages) { if (ids.has(g.id)) errs.push(`страница ${g.id} дважды`); ids.set(g.id, g) }
const out = { parts: parts.map(p => ({ id: p.id, t: p.t, about: p.about, pages: p.pages.map(g => g.id) })), pages: [] }
for (const p of parts) for (const g of p.pages) {
  const w = `${p.id}/${g.id}`, say = (s, max, what) => { if (!s) errs.push(`${w}: пусто: ${what}`); else if (words(s) > max) warn.push(`${w}: ${what}, слов ${words(s)} из ${max}`); return s }
  if (g.topic && !T.topic(g.topic)) errs.push(`${w}: нет темы ${g.topic}`); const tr = { lessons: [], drills: [], pos: [], ...g.try }
  tr.lessons.forEach(l => { if (!C.lessons.some(x => x.id === l) && !C.program.some(q => q.sections.some(s => s.l.some(x => x[0] === l)))) errs.push(`${w}: нет урока ${l}`) }); tr.drills.forEach(l => { if (!C.pick[l]) errs.push(`${w}: нет задач ${l}`) }); tr.pos.forEach(i => { if (!C.drills[i]) errs.push(`${w}: нет позиции ${i}`) })
  if (!only) (g.see || []).forEach(s => { if (!ids.has(s)) errs.push(`${w}: нет соседней страницы ${s}`) }); if (g.steps.length < 1 || g.steps.length > 8) errs.push(`${w}: шагов ${g.steps.length}`)
  const step = (s, i, what) => { const o = { say: s.say ? say(s.say, 50, what) : '' }; if (!s.say && !s.d) errs.push(`${w}: пустой ${what}`); if (s.d) o.d = diagram(s.d, `${w} ${what}`); return o }
  out.pages.push({ id: g.id, part: p.id, t: say(g.t, 6, 'название'), lead: say(g.lead, 22, 'главная мысль'), ...(g.topic && { topic: g.topic }), ...(g.from && { from: g.from }), steps: g.steps.map((s, i) => step(s, i, `шаг ${i + 1}`)), ...(g.miss && { miss: step(g.miss, 0, 'ошибка') }), try: tr, see: g.see || [] })
}
const one = opt('--show'); if (one) for (const g of out.pages.filter(g => one.split(',').includes(g.id))) console.log(`\n### ${g.t}\n${g.lead}\n` + [...g.steps, ...(g.miss ? [g.miss] : [])].map(s => `${s.say}\n${s.d ? `${s.d.t}\n${show(s.d)}` : ''}`).join('\n\n'))
warn.forEach(m => console.log('  ?', m)); errs.forEach(m => console.log('  !!', m)); const dn = out.pages.reduce((a, g) => a + [...g.steps, g.miss].filter(s => s?.d).length, 0)
console.log(`${errs.length ? `Ошибок: ${errs.length}. Файлы не записаны.` : 'Ошибок нет.'} Частей ${parts.length}, страниц ${out.pages.length}, диаграмм ${dn}`)
if (errs.length) process.exit(1)
if (!only) {
  writeFileSync(new URL('js/data/manual.js', tropa), `// Собран: curriculum/build-textbook.mjs\nwindow.TropaManual = ${JSON.stringify(out).replaceAll('},{"id"', '},\n{"id"')};\n`)
  const slug = t => t.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-'), name = id => ids.get(id)?.t || id, les = l => C.lessons.find(x => x.id === l)?.t || C.program.flatMap(q => q.sections).flatMap(s => s.l).find(x => x[0] === l)?.[1]
  const md = ['<!-- Файл собран: node curriculum/build-textbook.mjs -->', '# Учебник: готовые страницы', '', `Страниц ${out.pages.length}, диаграмм ${dn}. Содержание и правила: [13-textbook.md](13-textbook.md). \`X\` чёрные, \`O\` белые, цифры это ходы по порядку.`, '', ...parts.map(p => `- [${p.t}](#${slug(p.t)}): ${p.pages.map(g => `[${g.t}](#${slug(g.t)})`).join(', ')}`), '']
  for (const p of parts) { md.push(`## ${p.t}`, '', p.about, ''); for (const g of p.pages) { const o = out.pages.find(x => x.id === g.id), d = s => s.d ? ['', `*${s.d.t}*`, '', '```text', show(s.d), '```'] : []; md.push(`### ${g.t}`, '', `**${g.lead}**${g.from ? ` (${g.from})` : ''}`, ''); o.steps.forEach(s => md.push(s.say, ...d(s), '')); if (o.miss) md.push(`**Частая ошибка.** ${o.miss.say}`, ...d(o.miss), ''); const t = o.try, l = [...t.lessons.map(x => `урок «${les(x)}»`), ...t.drills.map(x => `задачи «${les(x)}», ${C.pick[x].length}`), ...t.pos.map(i => `позиция «${C.drills[i].title}»`)]; md.push(`Попробовать: ${l.join('; ') || 'задач пока нет'}.${o.see.length ? ` Рядом: ${o.see.map(name).join(', ')}.` : ''}`, '') } }
  writeFileSync(new URL('../docs/learning/14-textbook-pages.md', here), md.join('\n'))
}
