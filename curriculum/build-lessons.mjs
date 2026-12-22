// Собирает готовые уроки: node curriculum/build-lessons.mjs <каталог senseis-library>
import { writeFileSync, readFileSync } from 'node:fs'
import { stages } from './lessons.mjs'
import { texts } from './senseis/lessons-text.mjs'
import { open, ascii } from './senseis-lib.mjs'

const sl = open(process.argv[2])
const problems = JSON.parse(readFileSync(new URL('senseis/problems.json', import.meta.url), 'utf8'))
const index = new Map()
for (const st of stages) { let n = 0; for (const [, text] of st.modules) for (const line of text.trim().split('\n')) index.set(line.split('|')[0].trim(), { stage: st, id: `${st.id}.${String(++n).padStart(2, '0')}`, skill: line.split('|')[1].trim() }) }
const cache = new Map(), url = (p) => `https://senseis.xmp.net/?${p}`
const data = []
function diagram([page, n, text]) {
  if (!cache.has(page)) cache.set(page, (sl.page(page) ?? (() => { throw new Error(`нет статьи ${page}`) })()).blocks.filter((b) => b.d))
  const b = cache.get(page)[n]
  if (!b) throw new Error(`нет диаграммы ${page}#${n}`)
  data.push(b.d)
  legal(b.d, `${page}#${n}`)
  const first = b.d.moves[0]?.[0]
  return { text, page, original: b.caption, art: ascii(b.d), first: first === 'B' ? 'Нечётные ходы чёрных.' : first === 'W' ? 'Нечётные ходы белых.' : '', sgf: b.d }
}
// Ходы диаграммы должны идти в пустые пункты и оставлять камню дыхание.
function legal(d, where) {
  const W = d.size, b = new Map([...d.black.map((p) => [p, 'B']), ...d.white.map((p) => [p, 'W'])])
  const near = (p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [p.charCodeAt(0) - 97 + x, p.charCodeAt(1) - 97 + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < W).map(([x, y]) => String.fromCharCode(97 + x, 97 + y))
  const group = (p) => { const s = new Set([p]); let lib = 0; for (const q of s) for (const r of near(q)) { if (!b.has(r)) lib++; else if (b.get(r) === b.get(p)) s.add(r) } return { s, lib } }
  for (const [c, p] of d.moves) {
    if (b.has(p)) throw new Error(`занятый пункт ${p}: ${where}`)
    b.set(p, c)
    for (const q of near(p)) if (b.has(q) && b.get(q) !== c) { const g = group(q); if (!g.lib) g.s.forEach((x) => b.delete(x)) }
    if (!group(p).lib) throw new Error(`ход без дыханий ${p}: ${where}`)
  }
}
let used = 0
const out = new Map(), json = []
for (const l of texts) {
  const i = index.get(l.t); if (!i) throw new Error(`нет урока ${l.t}`)
  const ds = l.d.map(diagram), trap = l.trap && diagram(l.trap)
  const pool = problems.filter((p) => (l.tag ? p.tags.includes(l.tag) : l.fam ? p.id.startsWith(l.fam) : false)).sort((a, b) => a.stage - b.stage).slice(0, 10)
  used += pool.length
  const pages = [...new Set([...ds, ...(trap ? [trap] : [])].map((d) => d.page))]
  const show = (d) => `${d.text}.${d.first ? ` ${d.first}` : ''}\n\n\`\`\`text\n${d.art}\n\`\`\`\n`.replace(/([.?!])\./, '$1')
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
