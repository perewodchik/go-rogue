// node tests/capture/engine.ts 9 | 13. Доски снимаются отдельно, чтобы запускать их одновременно.
// Образцы соперника: пять характеров на досках 9 и 13. Время не ограничено, предел только по числу вариантов.
import { nameOf, oldGo, type OldGo } from '../support/old-go.ts'
import { saveGolden } from '../support/golden.ts'
import { seededRandom } from '../support/random.ts'

const STYLES = ['mika', 'goro', 'toma', 'fumi', 'nao']
const LENGTHS: Record<number, number[]> = { 9: [0, 1, 7, 18, 34, 52], 13: [0, 5, 16, 40, 90] }

function position(size: number, length: number, seed: number) {
  const Go = oldGo(seed)
  const random = seededRandom(seed)
  const board = new Go.Board(size)
  const log: string[] = []
  let color = 1
  for (let tries = 0; log.length < length && tries < 2000; tries++) {
    const all = board.points()
    const point = all[Math.floor(random() * all.length)]!
    if (board.a[point] || board.play(point, color) < 0) continue
    log.push('.BW'[color]! + nameOf(board, point))
    color = 3 - color
  }
  return { board, log, color }
}

/** Доска и движок должны быть из одного экземпляра: внутри у них общие буферы. */
function replay(Go: OldGo, size: number, log: string[]) {
  const board = new Go.Board(size)
  for (const move of log) {
    const [x, y] = [...move.slice(1)].map((letter) => letter.charCodeAt(0) - 97)
    board.play(board.i(x!, y!), move[0] === 'B' ? 1 : 2)
  }
  return board
}

const moves: object[] = []
const states: object[] = []
for (const size of [Number(process.argv[2])]) {
  for (const [k, length] of LENGTHS[size]!.entries()) {
    const seed = size * 100 + k
    const { log, color } = position(size, length, seed)
    for (const style of STYLES) {
      const Go = oldGo(seed)
      const board = replay(Go, size, log)
      const result = await Go.think(board, color, size === 9 ? 0.5 : 6.5, Go.STYLES[style]!, 1e9)
      moves.push({
        size,
        style,
        seed,
        color: '.BW'[color],
        log: log.join(' '),
        move: nameOf(board, result.m),
        win: result.win,
        list: result.list.map((item) => [nameOf(board, item.m), item.n, item.win]),
      })
    }
    const Go = oldGo(seed)
    const board = replay(Go, size, log)
    const settled = Go.settle(board, color, 120)
    const owner = Go.ownership(board, color, 40)
    states.push({
      size,
      seed,
      color: '.BW'[color],
      log: log.join(' '),
      settle: { ...settled, own: undefined, dead: settled.dead.map((i) => nameOf(board, i)) },
      ownership: board.points().map((i) => Math.round(owner[i]! * 40)),
      calm: Go.calm(board, 60),
    })
  }
}
saveGolden(`engine-moves-${process.argv[2]}`, moves)
saveGolden(`engine-states-${process.argv[2]}`, states)
