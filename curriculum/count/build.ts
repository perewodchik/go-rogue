// Собирает всё о счёте: node curriculum/count/build.ts
//
// Уроки: нарисованные доски из drawn.ts и доигранные партии. Экзамены: только партии.
// Партии берёт из .work: count.jsonl (find.ts), count-9.jsonl и count-13.jsonl (find-small.ts), count-middle.jsonl (find-middle.ts).
// Чем меньше на доске кусков и камней, тем она проще: простые достаются ранним главам.
// Пишет packages/content/src/data/counts.json и уроки в own-lessons.json.
import { readFileSync, writeFileSync } from 'node:fs'
import { Board, type Color, coordsOf, type Point, pointAt, score } from '../../packages/go/src/index.ts'
import { type Asked, type Cut, DRAWN, type Drawn, type Shown } from './drawn.ts'

const EACH = 6
interface Stones { black: Point[]; white: Point[] }
interface Found extends Stones {
  name: string
  count: { prisoners: Record<Color, number>; komi: number }
  blocks: number
  stones: number
}
interface Middle extends Stones {
  name: string
  prisoners: Record<Color, number>
  lead: number
  margin: number
  side: 'B' | 'W' | 'even'
}
type Step = { kind: string }
interface OwnLesson { id: string; idea: string; diagrams: object[]; sources?: string[]; extras: Step[] }

const landOf = (board: Board) => score(board, [], 0).territory
const rowsOf = ({ black, white }: Stones, size: number): string[] => {
  const [b, w] = [new Set(black), new Set(white)]
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => (b.has(pointAt(x, y)) ? 'X' : w.has(pointAt(x, y)) ? 'O' : '.')).join(''),
  )
}
const read = <T>(name: string) => readFileSync(`.work/${name}.jsonl`, 'utf8').trim().split('\n').map((line) => JSON.parse(line) as T)

// Нарисованные доски

function boardOf(rows: string[]): Board {
  const of = (sign: string) => rows.flatMap((row, y) => [...row].flatMap((own, x) => (own === sign ? [pointAt(x, y)] : [])))
  return Board.from({ size: rows.length, black: of('X'), white: of('O') })
}
/** Сколько очков в прямоугольнике. По площади свои камни тоже очки. */
function partsOf(rows: string[], cuts: Cut[], counting: Asked['counting']): Record<Point, number> {
  const board = boardOf(rows)
  const land = landOf(board)
  const parts: Record<Point, number> = {}
  for (const [x0, y0, width, height] of cuts) {
    const points = Array.from({ length: width * height }, (_, i) => pointAt(x0 + (i % width), y0 + Math.floor(i / width)))
    const empty = points.filter((point) => land.B.includes(point) || land.W.includes(point))
    const color = land.B.includes(empty[0]!) ? 'B' : 'W'
    const inside = counting === 'area' ? points.filter((point) => land[color].includes(point) || board.at(point) === color) : empty
    const [cx, cy] = [x0 + (width - 1) / 2, y0 + (height - 1) / 2]
    const away = (point: Point) => Math.hypot(coordsOf(point)[0] - cx, coordsOf(point)[1] - cy)
    parts[empty.reduce((best, point) => (away(point) < away(best) ? point : best))] = inside.length
  }
  return parts
}
/** На доске всё чьё-то, камни стоят по правилам, а ходов у сторон поровну. */
function check(where: string, { rows, prisoners }: Drawn): string[] {
  const lines = rows.split(' ')
  const board = boardOf(lines)
  const { black, white } = board.stones()
  const land = landOf(board)
  const fail = (why: string) => { throw new Error(`${where}: ${why}\n${lines.join('\n')}`) }
  if (lines.some((line) => line.length !== lines.length)) fail('доска не квадратная')
  if ([...black, ...white].some((point) => !board.liberties(point).length)) fail('камень без дыханий')
  if (black.length + white.length + land.B.length + land.W.length !== lines.length ** 2) fail('есть ничьи пункты')
  if (prisoners && Math.abs(black.length + prisoners.W - white.length - prisoners.B) > 1) fail(`чёрных ходов ${black.length + prisoners.W}, белых ${white.length + prisoners.B}`)
  return lines
}
function shownStep(where: string, one: Shown): object {
  const rows = check(where, one)
  return {
    text: one.text,
    rows,
    ...(one.sums ? { count: { prisoners: one.prisoners } } : { territory: true }),
    ...(one.cuts && { parts: partsOf(rows, one.cuts, 'territory') }),
  }
}
function askedStep(where: string, { cuts, prisoners, ...one }: Asked): Step {
  const { dead = [] } = one
  // Мёртвые камни уходят в пленники: проверяем доску уже без них.
  const isDead = (x: number, y: number) => dead.includes(pointAt(x, y))
  const settled = one.rows.split(' ').map((row, y) => [...row].map((sign, x) => (isDead(x, y) ? '.' : sign)).join(''))
  check(where, { rows: settled.join(' '), ...(prisoners && { prisoners: { ...prisoners, B: prisoners.B + dead.length } }) })
  const rows = one.rows.split(' ')
  return {
    kind: 'count',
    ...one,
    rows,
    spare: 0,
    ...(prisoners && { count: { prisoners } }),
    ...(cuts && { parts: partsOf(rows, cuts, one.counting) }),
  } as Step
}

// Партии

const big = read<Found>('count').sort((a, b) => a.blocks - b.blocks)
const small = read<Found>('count-9').sort((a, b) => a.stones - b.stones)
/** Много пленников сбивает: на доске мало, а счёт огромный. */
const isCalm = ({ count: { prisoners } }: Found) => Math.max(prisoners.B, prisoners.W) <= 25
const middle = read<Found>('count-13').filter(isCalm).sort((a, b) => a.stones - b.stones)
const game = (one: Found, size: number, more: object = {}): Step => ({ kind: 'count', rows: rowsOf(one, size), count: one.count, ...more })
const exam = (list: Found[], size: number) => list.splice(0, EACH).map((one) => ({ game: one.name, rows: rowsOf(one, size), ...one.count }))
const pick = (list: Found[], at: number) => list.splice(at, 1)[0]!
const land = (one: Found) => ({ B: one.black.length, W: one.white.length })

const own: Record<string, { idea: string; sources: string[]; diagrams: object[]; extras: Step[] }> = {}
for (const { id, idea, sources, shown, asked } of DRAWN)
  own[id] = {
    idea,
    sources,
    diagrams: shown.map((one, i) => shownStep(`урок ${id}, диаграмма ${i}`, one)),
    extras: asked.map((one, i) => askedStep(`урок ${id}, задание ${i}`, one)),
  }

/** Шаги с партиями в уроках, где остальное написано руками. */
const added: Record<string, Step[]> = {
  '2.32': [game(pick(small, 0), 9)],
  '4.29': [game(pick(big, 0), 19)],
  '6.19': [game(pick(big, 6), 19), game(pick(big, 12), 19)],
}
const areaOf = (one: Found, size: number) => {
  const all = landOf(Board.from({ size, black: one.black, white: one.white }))
  return { b: all.B.length + land(one).B, w: all.W.length + land(one).W }
}
const pointsOf = (one: Found) => {
  const all = landOf(Board.from({ size: 19, black: one.black, white: one.white }))
  return { B: all.B.length + one.count.prisoners.B, W: all.W.length + one.count.prisoners.W }
}
const half = pick(small, 6)
const { b, w } = areaOf(half, 9)
own['2.35'] = {
  idea: 'Китайский счёт можно сделать вдвое короче. Когда все границы закрыты, на 9×9 обе стороны вместе занимают 81 пункт. Посчитайте ту, которую легче, а другой достанется остальное. У чёрных 45, значит, у белых 36.',
  sources: ['HalfCounting', 'ChineseCounting'],
  diagrams: [{ text: `Белых посчитать легче: ${w}. Чёрным остаётся ${81 - w}`, rows: rowsOf(half, 9), territory: true }],
  extras: [6, 6, 6].map((at) => game(pick(small, at), 9, { explanation: 'Хватит одной стороны: другая это 81 без неё.' })),
}
if (b + w !== 81) throw new Error('2.35: не вся доска поделена')
own['3.39']!.extras.push(
  game(pick(middle, 0), 13),
  game(pick(middle, 0), 13),
  game(pick(middle, 0), 13, { counting: 'area', explanation: 'Хватит одной стороны: другая это 169 без неё.' }),
)
own['5.32'] = {
  idea: 'Два больших числа в голове путаются. Держите одно. Сложите куски одной стороны, а потом отнимайте от суммы куски другой. Осталось больше нуля: первая сторона впереди, и вы уже знаете, на сколько. В конце не забудьте коми.',
  sources: ['EstimatingTheScore'],
  diagrams: [{ text: 'Сложите куски чёрных и пленников, потом отнимайте куски белых. Что осталось, то и разница', rows: rowsOf(big[8]!, 19), count: pick(big, 8).count }],
  extras: [8, 9].map((at) => {
    const one = pick(big, at)
    if (pointsOf(one).B <= pointsOf(one).W) throw new Error(`5.32: в партии ${one.name} чёрные не впереди`)
    return game(one, 19, { task: 'На сколько чёрные впереди без коми?', given: 'Партия окончена.', lead: 'B', spare: 3, explanation: 'Сложите куски и пленников чёрных, потом отнимайте белых.' })
  }),
}
const OPTIONS = ['Чёрные, намного', 'Почти поровну', 'Белые, намного']
const RIGHT = { B: 0, even: 1, W: 2 }
const num = (n: number) => String(Math.abs(n)).replace('.', ',')
const talk = ({ lead, side, margin }: Middle) =>
  `KataGo: ${lead > 0 ? 'чёрные' : 'белые'} впереди на ${num(lead)}. Партия закончилась так: ${margin > 0 ? 'чёрные' : 'белые'} выиграли ${num(margin)}.${side === 'even' ? ' Такой разрыв решает один ход.' : ''}`
const going = read<Middle>('count-middle')
const taken = (['B', 'even', 'W', 'even'] as const).flatMap((side) => {
  const at = going.findIndex((one) => one.side === side && Math.abs(one.lead) >= 0.5)
  return at < 0 ? [] : going.splice(at, 1)
})
const [first, ...rest] = taken
const komiOf = new Map(['count', 'count-first'].flatMap((file) => read<Found>(file)).map((one) => [one.name, one.count.komi]))
own['6.23'] = {
  idea: 'Партия ещё идёт, а знать счёт нужно уже сейчас. Незакрытую границу продлите прямо до края. Центр не считайте, пока он не закрыт. Точного числа не выйдет, и не надо: хватит понять, кто впереди и намного ли.',
  sources: ['EstimatingTheScore', 'PositionalJudgement'],
  diagrams: [{ text: `До конца ещё восемьдесят ходов, но большие куски уже видно. ${talk(first!)}`, rows: rowsOf(first!, 19) }],
  extras: rest.map((one) => ({
    kind: 'choice',
    rows: rowsOf(one, 19),
    question: `Коми ${num(komiOf.get(one.name)!)}. Пленников у чёрных ${one.prisoners.B}, у белых ${one.prisoners.W}. Кто впереди?`,
    options: OPTIONS,
    right: RIGHT[one.side],
    explanation: talk(one),
  })),
}

const exams = { temple: exam(small, 9), port: exam(middle, 13), school: exam(big, 19), salon: exam(big, 19), hall: exam(big, 19) }
for (const [id, list] of Object.entries(exams)) if (list.length < EACH) throw new Error(`Экзамену «${id}» не хватило партий: ${list.length}`)
writeFileSync('packages/content/src/data/counts.json', `${JSON.stringify(exams, null, 2)}\n`)

const LESSONS = 'packages/content/build/source/own-lessons.json'
const lessons = (JSON.parse(readFileSync(LESSONS, 'utf8')) as OwnLesson[]).filter(({ id }) => !own[id])
for (const lesson of lessons)
  if (added[lesson.id]) lesson.extras = [...lesson.extras.filter(({ kind }) => kind !== 'count'), ...added[lesson.id]!]
for (const [id, lesson] of Object.entries(own)) lessons.push({ id, ...lesson })
writeFileSync(LESSONS, `${JSON.stringify(lessons, null, 2)}\n`)
console.log(Object.entries(own).map(([id, { diagrams, extras }]) => `${id}: ${diagrams.length} + ${extras.length}`).join(', '))
