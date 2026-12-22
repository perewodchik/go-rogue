// Собирает готовые уроки: node curriculum/build-lessons.mjs <каталог senseis-library>
import { writeFileSync, readFileSync } from 'node:fs'
import { stages } from './lessons.mjs'
import { texts } from './senseis/lessons-text.mjs'
import { drills } from './senseis/drills.mjs'
import { open } from './senseis-lib.mjs'
import { diagrams, show, after } from './senseis-diagrams.mjs'

const sl = open(process.argv[2])
const problems = JSON.parse(readFileSync(new URL('senseis/problems.json', import.meta.url), 'utf8'))
const index = new Map()
for (const st of stages) { let n = 0; for (const [, text] of st.modules) for (const line of text.trim().split('\n')) index.set(line.split('|')[0].trim(), { stage: st, id: `${st.id}.${String(++n).padStart(2, '0')}`, skill: line.split('|')[1].trim() }) }
const url = (p) => `https://senseis.xmp.net/?${p}`
const { diagram, used: data } = diagrams(sl)
// Партии с готовой позиции: берём позицию после показанных ходов
const colour = { Ч: ['B', 'чёрных', 'чёрными'], Б: ['W', 'белых', 'белыми'] }
const games = drills.trim().split('\n').map((line) => {
  const [title, stage, ref, turn, side, goal, lesson] = line.split('|').map((x) => x.trim())
  const l = index.get(lesson)
  if (!l || l.stage.id > +stage || !colour[turn] || !colour[side] || !goal) throw new Error(`партия: ${line}`)
  const [page, n] = ref.split('#'), d = diagram([page, +n, title])
  if (d.sgf.size !== 9) throw new Error(`не 9×9: ${title}`)
  const last = d.sgf.moves.at(-1)?.[0]
  if (last && last === colour[turn][0]) throw new Error(`дважды подряд ходят ${turn}: ${title}`)
  const b = after(d.sgf)
  const at = (c) => [...b].filter(([, v]) => v === c).map(([p]) => p).sort()
  const art = Array.from({ length: 9 }, (_, y) => `|${Array.from({ length: 9 }, (_, x) => ({ B: ' X', W: ' O' }[b.get(String.fromCharCode(97 + x, 97 + y))] ?? ' .')).join('')} |`)
  return { title, stage: +stage, page, turn: colour[turn][0], side: colour[side][0], goal, lesson, black: at('B'), white: at('W'), art: ['+-------------------+', ...art, '+-------------------+'].join('\n'), words: [colour[turn][1], colour[side][2]], ref: l }
})
let used = 0
const out = new Map(), json = []
for (const l of texts) {
  const i = index.get(l.t); if (!i) throw new Error(`нет урока ${l.t}`)
  const ds = l.d.map(diagram), trap = l.trap && diagram(l.trap)
  const pool = problems.filter((p) => (l.tag ? p.tags.includes(l.tag) : l.fam ? p.id.startsWith(l.fam) : false)).filter((p) => p.stage <= Math.max(2, i.stage.id + 1)).sort((a, b) => a.stage - b.stage).slice(0, 10)
  used += pool.length
  for (const x of l.src ?? []) if (!sl.has(x)) throw new Error(`нет статьи ${x}: ${l.t}`)
  if (l.idea.split(/\s+/).length > 60) throw new Error(`длинный урок: ${l.t}`)
  const pages = [...new Set([...[...ds, ...(trap ? [trap] : [])].map((d) => d.page), ...(l.src ?? [])])]
  if (!pages.length) throw new Error(`урок без источника: ${l.t}`)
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

writeFileSync(new URL('senseis/drills.json', import.meta.url), JSON.stringify(games.map(({ art, words, ref, ...g }) => g), null, 1) + '\n')
writeFileSync(new URL('../docs/learning/11-9x9-games.md', import.meta.url), `<!-- Файл собран: node curriculum/build-lessons.mjs -->
# Партии с готовой позиции: ${games.length}

После урока игрок не решает ещё одну задачу, а доигрывает партию 9×9 с места, где тема уже на доске. Одна партия занимает 5–10 минут. Проиграл — можно начать с той же позиции ещё раз или поменяться цветом.

Позиции взяты из Sensei's Library без изменений, поставлены после показанных там ходов. Авторы — участники Sensei's Library. Цели придуманы для игры. Файл распространяется под [Open Content License](../../curriculum/senseis/LICENSE).

**Не проверено:** насколько равны позиции и достижимы ли цели. Перед включением в игру каждую прогоняет KataGo и доигрывают соперники нужного уровня.

\`X\` чёрные, \`O\` белые.

${games.map((g) => `## ${g.title}\n\nУрок: [${g.ref.id} ${g.lesson}](08-lessons.md#${`${g.ref.id} ${g.lesson}`.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')}). Вы играете ${g.words[1]}, первый ход ${g.words[0]}.\n\n**Цель:** ${g.goal.toLowerCase()}.\n\n\`\`\`text\n${g.art}\n\`\`\`\n\n*Позиция: [${g.page}](${url(g.page)}).*\n`).join('\n')}`)
console.log('партий с позиции', games.length)
