// Собирает готовые уроки: node curriculum/build-lessons.mjs <каталог senseis-library>
import { writeFileSync, readFileSync } from 'node:fs'
import { stages } from './lessons.mjs'
import { texts } from './senseis/lessons-text.mjs'
import { open } from './senseis-lib.mjs'
import { diagrams, show } from './senseis-diagrams.mjs'

const sl = open(process.argv[2])
const problems = JSON.parse(readFileSync(new URL('senseis/problems.json', import.meta.url), 'utf8'))
const index = new Map()
for (const st of stages) { let n = 0; for (const [, text] of st.modules) for (const line of text.trim().split('\n')) index.set(line.split('|')[0].trim(), { stage: st, id: `${st.id}.${String(++n).padStart(2, '0')}`, skill: line.split('|')[1].trim() }) }
const url = (p) => `https://senseis.xmp.net/?${p}`
const { diagram, used: data } = diagrams(sl)
let used = 0
const out = new Map(), json = []
for (const l of texts) {
  const i = index.get(l.t); if (!i) throw new Error(`нет урока ${l.t}`)
  const ds = l.d.map(diagram), trap = l.trap && diagram(l.trap)
  const pool = problems.filter((p) => (l.tag ? p.tags.includes(l.tag) : l.fam ? p.id.startsWith(l.fam) : false)).sort((a, b) => a.stage - b.stage).slice(0, 10)
  used += pool.length
  const pages = [...new Set([...ds, ...(trap ? [trap] : [])].map((d) => d.page))]
  const md = `## ${i.id} ${l.t}\n\n${l.idea}\n\n${ds.map(show).join('\n')}${trap ? `\n**Осторожно.** ${show(trap)}` : ''}${pool.length ? `\n**Задачи:** ${pool.map((p) => `[${p.title}](${p.source})`).join(', ')}.\n` : ''}\n*Статьи: ${pages.map((p) => `[${p}](${url(p)})`).join(', ')}.*\n`
  if (!out.has(i.stage)) out.set(i.stage, [])
  out.get(i.stage).push([i.id, md])
  json.push({ id: i.id, title: l.t, skill: i.skill, idea: l.idea, diagrams: ds.map(({ art, ...d }) => d), trap: trap ? (({ art, ...d }) => d)(trap) : null, problems: pool.map((p) => p.id), pages })
}
let md = `<!-- Файл собран: node curriculum/build-lessons.mjs -->
# Готовые уроки: ${json.length}

Диаграммы взяты из статей Sensei's Library без изменения позиций, тексты написаны заново на русском. Авторы — участники Sensei's Library, ссылки стоят под каждым уроком. Копия сайта от 21 июля 2026, обработка от 21 декабря 2026. Этот файл распространяется под [Open Content License](../../curriculum/senseis/LICENSE).

\`X\` чёрные, \`O\` белые, цифры — порядок ходов. Черта показывает край доски.
`
for (const [st, list] of [...out].sort((a, b) => a[0].id - b[0].id)) md += `\n# ${st.name}, ${st.rank}\n\n${list.sort((a, b) => a[0].localeCompare(b[0])).map((x) => x[1]).join('\n')}`
writeFileSync(new URL('../docs/learning/08-lessons.md', import.meta.url), md)
writeFileSync(new URL('senseis/lessons.json', import.meta.url), JSON.stringify(json.sort((a, b) => a.id.localeCompare(b.id)), null, 1) + '\n')
console.log('уроков', json.length, 'диаграмм', data.length, 'ссылок на задачи', used, '| без задач:', json.filter((j) => !j.problems.length).map((j) => j.id).join(' '))
