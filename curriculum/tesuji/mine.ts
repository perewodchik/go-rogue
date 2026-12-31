// Ищет приёмы в партиях: node curriculum/tesuji/mine.ts <сколько партий> <с какой> <процессов>
// Партии: .work/sources/jgdb-games.txt.gz (npm run sources), составитель объявил их общественным достоянием.
//
// Берём позицию, только если перебор доказал всё сразу:
// — ход нужен: пропустят его, и цель потеряна;
// — верный первый ход один;
// — простое атари или спасение в один ход не берём: приём должен что-то решать.
// Найденное копится в .work/tesuji.jsonl, прерванный поиск продолжается со следующей партии.
import { fork } from 'node:child_process'
import { appendFileSync, createReadStream, existsSync, readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { createGunzip } from 'node:zlib'
import { Board, type Color, type Point } from '../../packages/go/src/index.ts'
import { BLACK, type Grid, type Side, WHITE } from '../../packages/go/src/grid.ts'
import type { Aim } from './judge.ts'
import { other, Solver, TooHard } from './solver.ts'

const GAMES = '.work/sources/jgdb-games.txt.gz'
const LOG = '.work/tesuji.jsonl'
const SIZE = 19
/** Насколько далеко от спорных камней ещё идёт бой. */
const REACH = 2
const DEEP = 3
/** Не разобрались за столько положений: берём следующую, партий хватает. */
const BUDGET = 3000
/** Каждую позицию партии смотреть незачем: соседние почти одинаковы. */
const EVERY = 7
const FROM = 30
const UNTIL = 180

export interface Mined {
  game: string
  ply: number
  aim: Aim
  /** Чей ход. */
  color: Color
  black: string
  white: string
  /** Камни, о которых спор. */
  marks: string
  best: Point
  tags: string[]
  /** Сколько своих ходов до цели. */
  length: number
}
type Task = { name: string; sgf: string }

const movesOf = (sgf: string): [Color, Point | null][] =>
  [...sgf.matchAll(/;\s*([BW])\[([a-s]{0,2})\]/g)].map(([, color, at]) => [color as Color, (at || null) as Point | null])

function around(board: Board, seeds: readonly number[]): number[] {
  const all = seeds.map((at) => board.grid.coords(at))
  return board.grid.points().filter((at) => {
    const [x, y] = board.grid.coords(at)
    return all.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= REACH)
  })
}

interface Found {
  aim: Aim
  marks: number[]
  best: number
  tags: string[]
  length: number
}
function chains(grid: Grid, side: Side) {
  const seen = new Set<number>()
  return grid.points().flatMap((at) => {
    if (grid.cells[at] !== side || seen.has(at)) return []
    const own = grid.group(at)
    for (const stone of own.stones) seen.add(stone)
    return [own]
  })
}

function study(board: Board, me: Side): Found[] {
  const { grid } = board
  const foe = other(me)
  const found: Found[] = []
  const attempt = (...args: Parameters<typeof examine>) => {
    try {
      examine(...args)
    } catch (error) {
      if (!(error instanceof TooHard)) throw error
    }
  }
  const examine = (aim: Aim, marks: number[], seeds: number[]) => {
    const isAttack = aim === 'catch' || aim === 'join'
    const area = around(board, seeds)
    if (area.filter((at) => grid.cells[at] === 0).length > 26) return
    const task = {
      grid,
      attacker: isAttack ? me : foe,
      learner: me,
      catches: aim === 'catch' || aim === 'save' ? marks.slice(0, 1) : [],
      join: aim === 'join' || aim === 'cut' ? marks : [],
      keep: [],
      area,
      budget: BUDGET,
    }
    const solver = new Solver(task)
    const good = (at: Grid, side: Side, left: number) => solver.wins(at, side, left) === isAttack
    // Ход нужен, и в один ход не решается.
    if (good(grid, foe, DEEP)) return
    if (isAttack && !solver.wins(grid, me, DEEP)) return
    if (isAttack && solver.wins(grid, me, 1)) return
    const firsts: { at: number; next: Grid }[] = []
    for (const at of solver.sorted(grid)) {
      const next = solver.move(grid, at, me)
      if (next && good(next, foe, isAttack ? DEEP - 1 : DEEP)) firsts.push({ at, next })
      if (firsts.length > 1) return
    }
    const [first] = firsts
    if (!first) return
    const length = isAttack ? [2, 3].find((left) => solver.wins(grid, me, left)) ?? DEEP : 1
    found.push({ aim, marks, best: first.at, length, tags: tagsOf(solver, grid, first.next, first.at, marks, me) })
  }
  for (const { stones, liberties } of chains(grid, foe))
    if (stones.length > 1 && liberties.size >= 2 && liberties.size <= 4) attempt('catch', stones, [...stones, ...liberties])
  const own = chains(grid, me)
  for (const { stones, liberties } of own)
    if (stones.length > 1 && liberties.size <= 3) attempt('save', stones, [...stones, ...liberties])
  for (const [aim, list] of [['join', own], ['cut', chains(grid, foe)]] as const)
    for (const [i, one] of list.entries())
      for (const two of list.slice(i + 1)) {
        if (one.stones.length < 2 || two.stones.length < 2) continue
        const shared = [...one.liberties].filter((at) => two.liberties.has(at))
        // Один общий пункт: соединиться может любой. Больше: и так связаны.
        if (shared.length > 1) continue
        const near = [...one.liberties].filter((at) => grid.around.some((step) => two.liberties.has(at + step)))
        if (shared.length + near.length === 0) continue
        const close = [...one.stones, ...two.stones].filter((at) => [...shared, ...near].some((free) => distance(grid, at, free) <= 2))
        attempt(aim, [one.stones[0]!, two.stones[0]!], [...shared, ...near, ...close.slice(0, 6)])
      }
  return found
}
const distance = (grid: Grid, a: number, b: number) => {
  const [[x, y], [i, j]] = [grid.coords(a), grid.coords(b)]
  return Math.max(Math.abs(x - i), Math.abs(y - j))
}

/** По каким приметам позиция попадёт в занятие. */
function tagsOf(solver: Solver, before: Grid, after: Grid, at: number, marks: number[], me: Side): string[] {
  const tags: string[] = []
  const [x, y] = before.coords(at)
  const { size } = after.group(at).liberties
  const target = marks[0]!
  const touches = before.around.some((step) => marks.includes(at + step))
  if (Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y) === 0) tags.push('край')
  // Общий пункт двух групп: соединиться или разрезать там догадается каждый.
  if (marks.length > 1 && before.cells[marks[0]!] === before.cells[marks[1]!] && [marks[0]!, marks[1]!].every((one) => before.group(one).liberties.has(at))) tags.push('прямо')
  if (size === 1 && after.group(at).stones.length === 1) tags.push('жертва')
  if (!touches) tags.push('издали')
  if (after.cells[target] === other(me) && after.group(target).liberties.size === 1) tags.push('атари')
  const hurt = chains(before, me).filter(({ liberties }) => liberties.size === 1)
  if (hurt.some(({ stones }) => after.cells[stones[0]!] === me && after.group(stones[0]!).liberties.size === 1)) tags.push('мимо атари')
  const weak = chains(before, me).filter(({ stones, liberties }) => stones.length > 2 && liberties.size <= 4)
  if (weak.some(({ liberties }) => [...liberties].some((free) => before.group(target).liberties.has(free)))) tags.push('гонка')
  return tags
}

function dig({ name, sgf }: Task): Mined[] {
  const board = new Board(SIZE)
  const found: Mined[] = []
  const seen = new Set<string>()
  for (const [ply, [color, point]] of movesOf(sgf).entries()) {
    if (ply >= UNTIL) break
    if (ply >= FROM && ply % EVERY === 0) {
      const { black, white } = board.stones()
      for (const one of study(board, color === 'B' ? BLACK : WHITE)) {
        // Тот же бой несколькими ходами позже.
        const key = `${one.aim} ${one.best}`
        if (seen.has(key)) continue
        seen.add(key)
        found.push({
          ...{ game: name, ply, aim: one.aim, color },
          ...{ black: black.join(' '), white: white.join(' ') },
          marks: board.names(one.marks).join(' '),
          best: board.pointOf(one.best)!,
          ...{ tags: one.tags, length: one.length },
        })
      }
    }
    if (!board.play({ color, point }).ok) break
  }
  return found
}

if (process.send) {
  process.on('message', (task: Task) => process.send!(dig(task)))
  process.on('disconnect', () => process.exit())
}
else {
  const [count = 100, from = 0, workers = 2] = process.argv.slice(2).map(Number)
  const lines = createInterface({ input: createReadStream(GAMES).pipe(createGunzip()) })[Symbol.asyncIterator]()
  let at = 0
  let total = 0
  // Уже разобранные партии второй раз не смотрим.
  const known = new Set(
    existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map((line) => (JSON.parse(line) as Mined).game) : [],
  )
  const next = async (): Promise<Task | null> => {
    for (;;) {
      const { value, done } = await lines.next()
      if (done || at >= from + count) return null
      if (at++ < from) continue
      const [name, sgf] = (value as string).split('\t')
      if (known.has(name!)) continue
      return { name: name!, sgf: sgf! }
    }
  }
  const work = async () => {
    const child = fork(import.meta.filename)
    for (let task = await next(); task; task = await next()) {
      child.send(task)
      const found = await new Promise<Mined[]>((done) => child.once('message', (own) => done(own as Mined[])))
      for (const one of found) appendFileSync(LOG, `${JSON.stringify(one)}\n`)
      total += found.length
    }
    child.kill()
  }
  await Promise.all(Array.from({ length: workers }, work))
  console.log(`Партий ${count} с ${from}, найдено ${total}`)
  process.exit()
}
