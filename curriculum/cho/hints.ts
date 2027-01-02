// Спрашивает KataGo о позициях Чо Чикуна: node curriculum/cho/hints.ts
// Для каждой: лучшие ходы чёрных рядом с камнями и какие камни от первого хода зависят.
// Пишет .work/night/kata.json. Прервали, продолжит с того же места. Сначала те, которых в сборнике нет.
//
// Ответом это не служит, ответ доказывает перебор. Но по этому видно, за какую группу идёт бой,
// а где KataGo и перебор разошлись, на позицию стоит взглянуть.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { coordsOf, type Point, pointAt } from '../../packages/go/src/index.ts'
import { start } from '../endgame/kata.ts'

const FILE = '.work/night/kata.json'
const VISITS = Number(process.env.VISITS ?? 150)
/** Пункт меняет хозяина, если его принадлежность сдвинулась на столько (всего их два: от −1 до 1). */
const TURNED = 0.6
const SIZE = 19
type Seen = { moves: (readonly [Point, number, number])[]; black: Point[]; white: Point[] }

const read = <T>(file: string) => JSON.parse(readFileSync(file, 'utf8')) as T
mkdirSync('.work/night', { recursive: true })
const all = read<Record<string, [Point[], Point[]]>>('.work/cho-900.json')
const ready = new Set(read<{ n: number }[]>('packages/content/src/data/cho-problems.json').map(({ n }) => n))
const seen: Record<string, Seen> = existsSync(FILE) ? read(FILE) : {}
const numbers = Object.keys(all).map(Number)
const queue = [...numbers.filter((n) => !ready.has(n)), ...numbers.filter((n) => ready.has(n))].filter((n) => !seen[n]?.moves.length)
const ask = start()

async function look(n: number): Promise<Seen> {
  const [black, white] = all[n]!
  const stones = { size: SIZE, black, white }
  const places = [...black, ...white].map(coordsOf)
  const taken = new Set([...black, ...white])
  // Только рядом с камнями: на пустой доске первый ход в другом углу часто дороже всей задачи.
  const near = Array.from({ length: SIZE * SIZE }, (_, i) => pointAt(i % SIZE, Math.floor(i / SIZE))).filter((point) => {
    const [x, y] = coordsOf(point)
    return !taken.has(point) && places.some(([i, j]) => Math.max(Math.abs(i - x), Math.abs(j - y)) <= 1)
  })
  const first = await ask(stones, 'B', [], VISITS, 0, near)
  const moves = first.infos.slice(0, 4)
  const best = moves[0]?.point
  if (!best) return { moves: [], black: [], white: [] }
  const [went, passed] = await Promise.all([
    ask(stones, 'B', [['B', best]], VISITS),
    ask(stones, 'B', [['B', null]], VISITS),
  ])
  const turned = (list: Point[]) =>
    list.filter((point) => {
      const [x, y] = coordsOf(point)
      return Math.abs(went.own[y * SIZE + x]! - passed.own[y * SIZE + x]!) > TURNED
    })
  return {
    moves: moves.flatMap(({ point, lead, visits }) => (point ? [[point, Number(lead.toFixed(1)), visits] as const] : [])),
    black: turned(black),
    white: turned(white),
  }
}

const work = async () => {
  for (let n = queue.shift(); n; n = queue.shift()) {
    seen[n] = await look(n)
    writeFileSync(FILE, JSON.stringify(seen))
  }
}
await Promise.all(Array.from({ length: 8 }, work))
process.exit(0)
