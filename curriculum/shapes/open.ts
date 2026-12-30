// Жива ли тренога: проверка KataGo. Запуск из корня: node curriculum/shapes/open.ts
// Точный перебор её не берёт: группа жива и потому, что может выйти, а поле перебора где-то кончается.
// Соперник по очереди делает каждый ход вокруг группы, дальше считает KataGo. Итог в open.md:
// чьей она считает группу, 1 это точно жива, −1 точно мертва.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { coordsOf, type Point } from '../../packages/go/src/index.ts'
import { placed } from './judge.ts'
import { POSITIONS } from './positions.ts'

const KATAGO = 'apps/server/katago/'
const VISITS = 1000
/** Камни берём из позиции курса: переписанные руками однажды съехали на столбец. */
const { own, foe } = placed(POSITIONS.find(({ id }) => id === 'tripod')!)
const nameOf = (point: Point) => {
  const [x, y] = coordsOf(point)
  return `${'ABCDEFGHJKLMNOPQRST'[x]}${19 - y}`
}
const GROUP = own.map(nameOf).join(' ')
const FOE = foe.map(nameOf).join(' ')
/** Остальная доска поделена и достроена: играть больше негде, и KataGo думает только про угол. Стена внизу далеко:
 * рядом с ней ползок по первой линии проходит, и тренога уже не жива, об этом есть в статье. */
const line = (from: number, to: number, name: (i: number) => string) => Array.from({ length: to - from + 1 }, (_, i) => name(from + i)).join(' ')
const WALL = `${line(1, 19, (y) => `J${y}`)} ${line(0, 9, (x) => `${'KLMNOPQRST'[x]}3`)} M14 M10 P10 M6 P6`
const LAND = `${line(1, 19, (y) => `H${y}`)} D4 D10 D16 F7 F13`
const ATTACKS =
  'T19 S19 R19 Q19 P19 O19 T18 S18 Q18 P18 O18 N18 T17 S17 O17 T16 T15 S15 T14 S14 R14 T13 S13'

interface Reply {
  id: string
  error?: string
  ownership?: number[]
  moveInfos?: { move: string }[]
}
const split = (points: string) => points.split(' ')
const all = (color: string, points: string) => split(points).map((point) => [color, point])
/** Чья группа в среднем: ownership идёт построчно сверху. */
const holds = (ownership: number[]) => {
  const values = split(GROUP).map((point) => ownership[(19 - Number(point.slice(1))) * 19 + 'ABCDEFGHJKLMNOPQRST'.indexOf(point[0]!)]!)
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

const engine = spawn(`${KATAGO}bin/katago`, [
  ...['analysis', '-config', `${KATAGO}bin/analysis_example.cfg`, '-model', `${KATAGO}model.bin.gz`],
  '-override-config',
  `numAnalysisThreads=8,numSearchThreadsPerAnalysisThread=4,nnMaxBatchSize=32,reportAnalysisWinratesAs=BLACK,logDir=${tmpdir().replaceAll('\\', '/')}/katago-shapes`,
])
let out = ''
engine.stdout.on('data', (part: Buffer) => (out += part.toString()))
engine.stderr.resume()
const board = { boardXSize: 19, boardYSize: 19, rules: 'japanese', komi: 6.5, maxVisits: VISITS, includeOwnership: true }
const ask = (id: string, moves: string[][]) =>
  engine.stdin.write(`${JSON.stringify({ id, ...board, initialStones: [...all('B', `${GROUP} ${LAND}`), ...all('W', `${FOE} ${WALL}`)], initialPlayer: 'W', moves })}\n`)
for (const attack of split(ATTACKS)) ask(attack, [['W', attack]])
// Для сравнения: группа не ответила ни на один из двух ударов.
ask('S15+Q18', [['W', 'S15'], ['B', 'pass'], ['W', 'Q18']])
engine.stdin.end()
await new Promise((done) => engine.on('close', done))

const found = new Map(out.trim().split('\n').map((line) => JSON.parse(line) as Reply).map((own) => [own.id, own]))
for (const { id, error } of found.values()) if (error) throw new Error(`${id}: ${error}`)
const cell = (id: string) => {
  const { ownership, moveInfos } = found.get(id)!
  return `${moveInfos![0]!.move} | ${holds(ownership!).toFixed(2)}`
}
const rows = [...split(ATTACKS), 'S15+Q18'].map((attack) => `| ${attack.replace('+', ', потом ')} | ${cell(attack)} |`)
writeFileSync(
  'curriculum/shapes/open.md',
  `# Тренога по KataGo

Группа ${GROUP}, соперник ${FOE}. Остальная доска поделена, см. open.ts. ${VISITS} просмотров на позицию. Число: 1 жива, −1 мертва.

| Удар | Ответ | Группа |
|---|---|---|
${rows.join('\n')}
`,
)
