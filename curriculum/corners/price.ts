// Цена ходов курса «Углы» по KataGo. Запуск из корня: node curriculum/corners/price.ts
// Читает lines.json, пишет prices.md и prices.json (с ним тесты сверяют цифры в занятиях).
// Считает только новые позиции, всё заново: --all. Так любую цифру из занятий можно проверить заново.
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

interface Topic {
  start: string
  lines: Record<string, string>
  /** Что уже сыграно после start и ходы, которые сравниваем. */
  choices?: Record<string, [string, string]>
}
interface Reply {
  id: string
  error?: string
  rootInfo?: { scoreLead: number }
  moveInfos?: { move: string }[]
}
const VISITS = 300
const KOMI = 6.5
/** Меньше этого не разница, а погрешность счёта. */
const NOISE = 0.3
const HERE = 'curriculum/corners/'
const KATAGO = 'apps/server/katago/'
const topics = JSON.parse(readFileSync(`${HERE}lines.json`, 'utf8')) as Record<string, Topic>
const split = (moves: string) => moves.split(' ').filter(Boolean)

const wanted = new Set<string>()
for (const { start, lines, choices = {} } of Object.values(topics)) {
  for (const line of Object.values(lines)) {
    split(line).reduce((before, move) => (wanted.add(before), `${before} ${move}`), start)
    wanted.add(`${start} ${line}`)
  }
  for (const [before, moves] of Object.values(choices)) {
    wanted.add(`${start} ${before}`)
    for (const move of split(moves)) wanted.add(`${start} ${before} ${move}`)
  }
}

/** Счёт в пользу чёрных и лучший ход. */
type Known = Record<string, { score: number; best: string }>

async function judge(positions: Iterable<string>): Promise<Known> {
  const engine = spawn(`${KATAGO}bin/katago`, [
    'analysis',
    ...['-config', `${KATAGO}bin/analysis_example.cfg`, '-model', `${KATAGO}model.bin.gz`],
    '-override-config',
    `numAnalysisThreads=8,numSearchThreadsPerAnalysisThread=4,nnMaxBatchSize=32,reportAnalysisWinratesAs=BLACK,logDir=${tmpdir().replaceAll('\\', '/')}/katago-corners`,
  ])
  let out = ''
  engine.stdout.on('data', (part) => (out += part))
  engine.stderr.resume()
  for (const id of positions) {
    const moves = split(id).map((move, i) => [i % 2 ? 'W' : 'B', move])
    const board = { boardXSize: 19, boardYSize: 19, rules: 'japanese', komi: KOMI }
    engine.stdin.write(`${JSON.stringify({ id, moves, ...board, maxVisits: VISITS })}\n`)
  }
  engine.stdin.end()
  await new Promise((done) => engine.on('close', done))
  const found: Known = {}
  for (const line of out.trim().split('\n').filter(Boolean)) {
    const { id, error, rootInfo, moveInfos } = JSON.parse(line) as Reply
    if (error) throw new Error(`${id}: ${error}`)
    found[id] = { score: Math.round(rootInfo!.scoreLead * 100) / 100, best: moveInfos![0]!.move }
  }
  return found
}
const STORE = `${HERE}prices.json`
const old: Known =
  existsSync(STORE) && !process.argv.includes('--all') ? (JSON.parse(readFileSync(STORE, 'utf8')) as Known) : {}
const missing = [...wanted].filter((id) => !old[id])
const fresh = missing.length ? await judge(missing) : {}
const scores = new Map([...wanted].sort().map((id) => [id, (old[id] ?? fresh[id])!]))
writeFileSync(STORE, `${JSON.stringify(Object.fromEntries(scores), null, 1)}\n`)

/** Сколько очков потерял ход. */
function lossOf(before: string, move: string): number {
  const mine = split(before).length % 2 ? -1 : 1
  return (scores.get(before)!.score - scores.get(`${before} ${move}`)!.score) * mine
}
const show = (loss: number) => (loss < NOISE ? '0' : loss.toFixed(1).replace('.', ','))

const text = [
  '# Цены ходов курса «Углы»',
  '',
  `Посчитано ${new Date().toLocaleDateString('ru')} командой \`node curriculum/corners/price.ts\`. KataGo, ${VISITS} просмотров на позицию, японские правила, коми ${String(KOMI).replace('.', ',')}.`,
  '',
  `Цена это очки, которые ход теряет по сравнению с лучшим. Ноль значит меньше ${String(NOISE).replace('.', ',')}: это погрешность. В скобках ход, который программа ставит первым.`,
]
for (const [title, { start, lines, choices = {} }] of Object.entries(topics)) {
  text.push('', `## ${title}`, '', `До начала: ${start}`)
  if (Object.keys(lines).length) text.push('', '| Линия | Ходы и цена |', '|---|---|')
  for (const [name, line] of Object.entries(lines)) {
    let before = start
    const cells = split(line).map((move) => {
      const loss = show(lossOf(before, move))
      const best = scores.get(before)!.best
      before += ` ${move}`
      return loss === '0' ? move : `${move} −${loss} (${best})`
    })
    text.push(`| ${name} | ${cells.join(', ')} |`)
  }
  if (Object.keys(choices).length) text.push('', '| Выбор | После ходов | Цена |', '|---|---|---|')
  for (const [name, [line, moves]] of Object.entries(choices)) {
    const prices = split(moves).map((move) => `${move} ${show(lossOf(`${start} ${line}`, move))}`)
    text.push(`| ${name} | ${line} | ${prices.join(', ')} |`)
  }
}
writeFileSync(`${HERE}prices.md`, `${text.join('\n')}\n`)
