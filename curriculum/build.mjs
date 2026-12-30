// Собирает docs/learning/01-program.md и карту статей. Проверяет каталог.
import { writeFileSync, readFileSync } from 'node:fs'
import { sources, stages, slReference } from './lessons.mjs'

const out = new URL('../docs/learning/', import.meta.url)
const practice = { З: 'задачи', Ф: 'мгновенная оценка', Д: 'доигрывание', В: 'выбор хода', С: 'подсчёт', И: 'дерево ходов', Р: 'разбор', П: 'партия' }
const slUrl = (p) => `https://senseis.xmp.net/?${p}`
// Готовые уроки по статьям: node curriculum/build-lessons.mjs
const ready = new Map(JSON.parse(readFileSync(new URL('senseis/lessons.json', import.meta.url), 'utf8')).map((l) => [l.title, l]))
const slug = (l) => `${l.id} ${l.title}`.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')
const name = (l) => (ready.has(l.title) ? `[${l.title}](08-lessons.md#${slug(l)})` : l.title)
const lessons = [], fail = (m) => { throw new Error(m) }

for (const st of stages) {
  let n = 0
  for (const [module, text] of st.modules) for (const line of text.trim().split('\n')) {
    const f = line.split('|').map((s) => s.trim())
    if (f.length < 4 || f.length > 5 || f.some((x) => !x)) fail(`строка: ${line}`)
    const src = [...new Set([...f[3].split(' '), ...(ready.get(f[0])?.pages ?? []).map((p) => `sl:${encodeURIComponent(p)}`)])], pr = f[2].split(' ')
    for (const s of src) if (!s.startsWith('sl:') && !sources[s]) fail(`нет источника ${s}: ${f[0]}`)
    for (const p of pr) if (!practice[p]) fail(`нет практики ${p}: ${f[0]}`)
    lessons.push({ id: f[4] ?? `${st.id}.${String(++n).padStart(2, '0')}`, stage: st.id, module, title: f[0], skill: f[1], pr, src })
  }
}
const titles = lessons.map((l) => l.title)
for (const [t, r] of ready) if (lessons.find((l) => l.title === t)?.id !== r.id) fail(`готовый урок не совпал с программой: ${t}`)
titles.forEach((t, i) => titles.indexOf(t) === i || fail(`повтор урока: ${t}`))

const inLessons = new Map()
for (const l of lessons) for (const s of l.src) if (s.startsWith('sl:')) inLessons.set(s.slice(3), [...(inLessons.get(s.slice(3)) ?? []), l])
const ref = Object.entries(slReference).map(([k, v]) => [k, v.split(' ')])
for (const [, list] of ref) for (const p of list) if (inLessons.has(p)) fail(`статья и в уроке, и в справке: ${p}`)

const srcCell = (src) => src.map((s) => (s.startsWith('sl:') ? `[SL](${slUrl(s.slice(3))})` : s)).join(', ')
let md = `<!-- Файл собран: node curriculum/build.mjs. Править curriculum/lessons.mjs -->
# Программа: ${lessons.length} уроков

Ступени по кю показывают цель, а не измеренный результат. Знакомые уроки пропускаются проверкой, поэтому начинать с нуля не нужно.

Урок-ссылка уже написан: в нём есть текст и диаграммы. Таких ${ready.size}. Остальные пока описаны строкой в таблице.

**Практика:** ${Object.entries(practice).map(([k, v]) => `${k} — ${v}`).join(', ')}.

**Источники:** ${Object.entries(sources).map(([k, v]) => `${k} — ${v}`).join('; ')}; SL — статья Sensei's Library по теме. Лицензии разобраны в [источниках](06-sources.md).

| Ступень | Цель | Доска | Уроков |
|---|---|---|---|
${stages.map((s) => `| ${s.id}. ${s.name} | ${s.rank} | ${s.board} | ${lessons.filter((l) => l.stage === s.id).length} |`).join('\n')}
`
for (const st of stages) {
  md += `\n## ${st.id}. ${st.name}\n\n${st.rank}. Место: ${st.place}.\n\n**Экзамен:** ${st.exam}\n`
  for (const [module] of st.modules) {
    md += `\n### ${module}\n\n| № | Урок | Что умеешь после него | Практика | Источники |\n|---|---|---|---|---|\n`
    md += lessons.filter((l) => l.stage === st.id && l.module === module).map((l) => `| ${l.id} | ${name(l)} | ${l.skill} | ${l.pr.join(', ')} | ${srcCell(l.src)} |`).join('\n') + '\n'
  }
}
writeFileSync(new URL('01-program.md', out), md)

const pages = inLessons.size + ref.reduce((a, [, l]) => a + l.length, 0)
let map = `<!-- Файл собран: node curriculum/build.mjs -->
# Карта статей Sensei's Library

Здесь ${pages} страниц. Основа списка: [Beginner Study Section](${slUrl('BeginnerStudySection')}) и [Pages for Beginners](${slUrl('PagesForBeginners')}), без страниц людей и служебных. К ним добавлены статьи, из которых собраны готовые уроки.

Все страницы карты есть в официальной копии сайта. Уроки со ссылкой уже написаны по статьям, остальные пока только привязаны по теме.

## Статья и её уроки

| Статья | Уроки |
|---|---|
${[...inLessons].sort(([a], [b]) => a.localeCompare(b)).map(([p, ls]) => `| [${decodeURIComponent(p)}](${slUrl(p)}) | ${ls.map((l) => `${l.id} ${name(l)}`).join('; ')} |`).join('\n')}
`
for (const [k, list] of ref) map += `\n## ${k}\n\n${list.map((p) => `[${decodeURIComponent(p)}](${slUrl(p)})`).join(', ')}\n`
writeFileSync(new URL('07-senseis-map.md', out), map)

console.log(`уроков ${lessons.length}, по ступеням ${stages.map((s) => lessons.filter((l) => l.stage === s.id).length).join(' ')}, страниц SL ${pages}, из них в уроках ${inLessons.size}`)
export { lessons }
