// npm run replies: KataGo читает, чем соперник ответит на неверные ходы в задачах уроков.
// Без слов дописывает только новые позиции, «npm run replies -- all» читает все заново.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { lessons, lessonSteps, positionKey, problemSteps, type SolveStep } from '@tropa/content'
import { Board, type Color, coordsOf, otherColor, type Point, pointAt } from '@tropa/go'
import { gtpOf, launchKatago, pointOf, RULES } from './katago.ts'

const FILE = new URL('../../content/src/data/replies.json', import.meta.url)
const VISITS = 30
/** Столько правдоподобных ошибок читаем поимённо, на остальные ответ общий. */
const WRONG = 5
/** Ход слабее верного меньше чем на столько очков: ошибкой его не назвать. */
const EVEN = 1.5

interface Node {
  board: Board
  me: Color
  right: Set<Point>
}

/** Все позиции, где ходит ученик. */
function nodesOf(step: SolveStep): Node[] {
  const nodes = new Map<string, Node>()
  const lines = [step.line, ...step.alternatives]
  for (const line of lines) {
    const board = Board.from(step.position)
    for (const [at, move] of line.entries()) {
      const [color, text] = [move[0] as Color, move.slice(1)]
      const point = text === '--' ? null : text
      const before = line.slice(0, at).join()
      if (color === step.answers && point && !nodes.has(before)) {
        const next = lines.filter((other) => other.slice(0, at).join() === before && other[at])
        const right = new Set(next.map((other) => other[at]!.slice(1)))
        nodes.set(before, { board: board.copy(), me: color, right })
      }
      if (!board.play({ color, point }).ok) break
    }
  }
  return [...nodes.values()]
}

/** Пустые пункты рядом с камнями: далёкие ходы к задаче не относятся. */
function nearby(board: Board, reach: number): Point[] {
  const { black, white } = board.stones()
  const found = new Set<Point>()
  for (const [x, y] of [...black, ...white].map(coordsOf))
    for (let dx = -reach; dx <= reach; dx++)
      for (let dy = -reach; dy <= reach; dy++) {
        const [u, v] = [x + dx, y + dy]
        if (u < 0 || v < 0 || u >= board.size || v >= board.size) continue
        if (!board.at(pointAt(u, v))) found.add(pointAt(u, v))
      }
  return [...found]
}

const ask = launchKatago()
async function read(board: Board, turn: Color, allowed?: Point[]) {
  const { size } = board
  const { black, white } = board.stones()
  const legal = allowed?.filter((point) => board.copy().play({ color: turn, point }).ok)
  if (legal && !legal.length) return null
  const answer = await ask({
    boardXSize: size,
    boardYSize: size,
    initialStones: [
      ...black.map((point) => ['B', gtpOf(point, size)]),
      ...white.map((point) => ['W', gtpOf(point, size)]),
    ],
    initialPlayer: turn,
    moves: [],
    komi: 7,
    rules: RULES,
    maxVisits: VISITS,
    includeOwnership: true,
    includePolicy: true,
    ...(legal && {
      allowMoves: [{ player: turn, moves: legal.map((point) => gtpOf(point, size)), untilDepth: 1 }],
    }),
  })
  const mine = (point: Point, color: Color): number => {
    const [x, y] = coordsOf(point)
    return answer.ownership[y * size + x] * (color === 'B' ? 1 : -1)
  }
  const best = answer.moveInfos.find(({ order }: { order: number }) => order === 0)
  return {
    mine,
    lead: (color: Color) => answer.rootInfo.scoreLead * (color === 'B' ? 1 : -1),
    best: best ? pointOf(best.move, size) : null,
    share: (point: Point) => {
      const [x, y] = coordsOf(point)
      return answer.policy[y * size + x] as number
    },
  }
}

async function repliesOf({ board, me, right }: Node): Promise<Record<string, string>> {
  const foe = otherColor(me)
  const after = (point: Point) => {
    const next = board.copy()
    return next.play({ color: me, point }).ok ? next : null
  }
  const [now, done] = await Promise.all([read(board, me), read(after([...right][0]!)!, foe)])
  const own = me === 'B' ? board.stones().black : board.stones().white
  const other = me === 'B' ? board.stones().white : board.stones().black
  const held = own.filter((stone) => done!.mine(stone, me) > 0.3)
  const taken = other.filter((stone) => done!.mine(stone, me) > 0.3)
  const judge = async (next: Board): Promise<string | null> => {
    const reading = await read(next, foe, nearby(next, 1))
    if (!reading?.best) return null
    if (done!.lead(me) - reading.lead(me) < EVEN) return 'f'
    const share = (stones: Point[]) =>
      stones.length ? stones.filter((stone) => reading.mine(stone, me) < -0.3).length / stones.length : 0
    const harm = share(held) >= 0.25 ? 'l' : share(taken) >= 0.25 ? 's' : 'o'
    return harm + reading.best
  }
  const wrong = nearby(board, 2)
    .filter((point) => !right.has(point) && after(point))
    .sort((a, b) => now!.share(b) - now!.share(a))
    .slice(0, WRONG)
  const answers = await Promise.all(wrong.map(async (point) => [point, await judge(after(point)!)] as const))
  const rest = await judge(board)
  const found: [string, string][] = answers.flatMap(([point, text]) => (text ? [[point, text]] : []))
  if (rest && rest !== 'f') found.push(['*', rest])
  return Object.fromEntries(found)
}

const old: Record<string, Record<string, string>> = existsSync(FILE) && !process.argv.includes('all')
  ? JSON.parse(readFileSync(FILE, 'utf8'))
  : {}
const steps = lessons.flatMap((lesson) => [...lessonSteps(lesson), ...problemSteps(lesson.id)])
const nodes = new Map<string, Node>()
for (const step of steps)
  if (step.kind === 'solve')
    for (const node of nodesOf(step)) nodes.set(positionKey(node.board.stones(), node.me), node)

const fresh = [...nodes].filter(([key]) => !old[key])
console.log(`Позиций ${nodes.size}, новых ${fresh.length}.`)
const book = Object.fromEntries(Object.entries(old).filter(([key]) => nodes.has(key)))
let count = 0
const queue = [...fresh]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [key, node] = next
      book[key] = await repliesOf(node)
      if (++count % 10 === 0) {
        console.log(`${count} из ${fresh.length}`)
        save()
      }
    }
  }),
)
save()
process.exit(0)

function save(): void {
  const lines = Object.entries(book)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, replies]) => `  ${JSON.stringify(key)}: ${flat(replies)}`)
  writeFileSync(FILE, `{\n${lines.join(',\n')}\n}\n`)
}
function flat(replies: Record<string, string>): string {
  const fields = Object.entries(replies).map(([point, text]) => `"${point}": "${text}"`)
  return fields.length ? `{ ${fields.join(', ')} }` : '{}'
}
