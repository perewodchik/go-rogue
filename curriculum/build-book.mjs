// Собирает книгу: node curriculum/build-book.mjs <каталог senseis-library>
import { writeFileSync, readFileSync } from 'node:fs'
import { stages } from './lessons.mjs'
import { chapters, threads, tools } from './book.mjs'
import { pages } from './senseis/book-pages.mjs'
import { open } from './senseis-lib.mjs'
import { diagrams, show } from './senseis-diagrams.mjs'

const sl = open(process.argv[2]), fail = (m) => { throw new Error(m) }
const url = (p) => `https://senseis.xmp.net/?${p}`
const out = new URL('../docs/learning/', import.meta.url)
const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')
const lessonStage = new Map(stages.flatMap((s) => s.modules.flatMap(([, t]) => t.trim().split('\n').map((l) => [l.split('|')[0].trim(), s.id]))))
const inLessons = new Set(JSON.parse(readFileSync(new URL('senseis/lessons.json', import.meta.url), 'utf8')).flatMap((l) => l.pages))
// Самая ранняя глава для сложности, которую поставили авторы статьи
const earliest = { Advanced: 3, Expert: 5 }
// Страница с приёмом (не история) из Advanced появляется не раньше пятой главы
const strict = 4, conceptual = (t) => t !== 'Ч'

const data = (name) => JSON.parse(readFileSync(new URL(`../packages/content/src/data/${name}.json`, import.meta.url), 'utf8'))
const people = data('people')
// Встреча на тропе → глава и соперник: он и отдаёт записку
const duels = new Map(data('districts').flatMap((d) => d.steps.filter((s) => s.kind === 'duel').map((s) => [s.id, { stage: d.stage, where: people[s.rival].name }])))
const book = chapters.flatMap((text, stage) => text.trim().split('\n').map((line) => {
  const f = line.split('|').map((s) => s.trim())
  if (f.length !== 6 || f.some((x) => !x)) fail(`строка: ${line}`)
  const [title, about, tool, step, after, page] = f
  const duel = duels.get(step) ?? fail(`нет встречи ${step}: ${title}`)
  if (duel.stage !== stage) fail(`встреча ${step} в другой главе: ${title}`)
  if (!tools[tool]) fail(`нет инструмента ${tool}: ${title}`)
  if (after !== '-' && !(lessonStage.get(after) <= stage)) fail(`урок «${after}» позже страницы или не существует: ${title}`)
  const p = sl.has(page) ? sl.page(page) : fail(`нет статьи ${page}`)
  const size = p.blocks.filter((b) => b.p).reduce((a, b) => a + b.p.length, 0)
  if (size < 400 && !p.blocks.some((b) => b.d)) fail(`статья почти пустая: ${page}`)
  const min = conceptual(tool) && p.diff === 'Advanced' ? strict : earliest[p.diff] ?? 0
  if (stage < min) fail(`слишком рано (${p.diff}): ${title}`)
  if (inLessons.has(page)) fail(`статья уже стала уроком: ${page}`)
  return { title, about, tool, step, where: duel.where, after, page, stage }
}))
const byTitle = new Map(book.map((p) => [p.title, p]))
if (byTitle.size !== book.length || new Set(book.map((p) => p.page)).size !== book.length) fail('повтор страницы')
for (const [name, list] of Object.entries(threads)) list.reduce((a, t) => { const s = byTitle.get(t)?.stage ?? fail(`нет страницы ${t}`); if (s < a) fail(`нить «${name}» идёт назад: ${t}`); return s }, 0)

const { diagram, used } = diagrams(sl)
/** Буквы, о которых в записке ни слова, только мешают. */
const onlyNamed = (d, named) => (named === undefined ? d : { ...d, sgf: { ...d.sgf, labels: d.sgf.labels.filter((label) => named.includes(label.slice(3))) } })
const written = pages.map((p) => {
  const b = byTitle.get(p.t) ?? fail(`нет страницы ${p.t}`)
  const parts = p.parts.map((x) => (typeof x === 'string' ? x : onlyNamed(diagram(x.d), x.d[3])))
  const words = parts.map((x) => (typeof x === 'string' ? x : x.text)).join(' ').split(/\s+/).length
  if (words > 150) fail(`длинная страница, ${words} слов: ${p.t}`)
  if (!p.note) fail(`нет слов соперника: ${p.t}`)
  return { ...b, note: p.note, parts, words }
})
const ready = new Set(written.map((p) => p.title))
const name = (p) => (ready.has(p.title) ? `[${p.title}](10-book-pages.md#${slug(p.title)})` : p.title)

const rules = readFileSync(new URL('book-rules.md', import.meta.url), 'utf8').trim()
let md = `<!-- Файл собран: node curriculum/build-book.mjs. Правила: curriculum/book-rules.md, страницы: curriculum/book.mjs -->\n${rules}

## Все нити

${Object.entries(threads).map(([k, l]) => `- **${k}:** ${l.map((t) => `${t} (гл. ${byTitle.get(t).stage + 1})`).join(' → ')}`).join('\n')}

## Страницы: ${book.length}

Готовый текст пока есть у ${written.length}, их названия стоят ссылками. У остальных выбраны тема, место и статья.
`
for (const s of stages) {
  md += `\n### Глава ${s.id + 1}. ${s.place}, ${s.rank}\n\n| Страница | О чём | Инструмент | Кто отдаёт | После урока | Статья |\n|---|---|---|---|---|---|\n`
  md += book.filter((p) => p.stage === s.id).map((p) => `| ${name(p)} | ${p.about} | ${tools[p.tool]} | ${p.where} | ${p.after === '-' ? '' : p.after} | [${p.page}](${url(p.page)}) |`).join('\n') + '\n'
}
writeFileSync(new URL('09-book.md', out), md)

writeFileSync(new URL('10-book-pages.md', out), `<!-- Файл собран: node curriculum/build-book.mjs -->
# Образцы страниц книги: ${written.length}

Тексты написаны заново на русском по статьям Sensei's Library, позиции диаграмм не изменены. Авторы — участники Sensei's Library. Копия сайта от 21 июля 2026, обработка от 21 декабря 2026. Файл распространяется под [Open Content License](../../curriculum/senseis/LICENSE).

\`X\` чёрные, \`O\` белые, цифры — порядок ходов.

${written.map((p) => `## ${p.title}\n\nГлава ${p.stage + 1}, ${tools[p.tool]}. Отдаёт ${p.where}: «${p.note}»\n\n${p.parts.map((x) => (typeof x === 'string' ? x + '\n' : show(x))).join('\n')}\n*Статья: [${p.page}](${url(p.page)}).*\n`).join('\n')}`)
writeFileSync(new URL('senseis/book.json', import.meta.url), JSON.stringify(book.map((p) => ({ ...p, note: written.find((w) => w.title === p.title)?.note ?? null, parts: written.find((w) => w.title === p.title)?.parts.map((x) => { if (typeof x === 'string') return x; const { art, ...d } = x; return d }) ?? null })), null, 1) + '\n')
console.log(`страниц ${book.length} по главам ${stages.map((s) => book.filter((p) => p.stage === s.id).length).join(' ')}, готово ${written.length} (слов ${written.map((p) => p.words).join(' ')}), диаграмм ${used.length}`)
