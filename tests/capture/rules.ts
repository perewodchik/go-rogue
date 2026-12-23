// Образцы правил: случайные партии с запрещёнными ходами, площадь, фора.
import { nameOf, oldGo, stones } from '../support/old-go.ts'
import { saveGolden } from '../support/golden.ts'
import { seededRandom } from '../support/random.ts'

const Go = oldGo(1)

function randomGame(size: number, seed: number, length: number) {
  const random = seededRandom(seed)
  const board = new Go.Board(size)
  const log: string[] = []
  const checks: object[] = []
  let color = 1
  for (let k = 1; k <= length; k++) {
    // Чаще ходим рядом с последним камнем и в ко: так больше взятий, ко и самоубийств.
    const near = board.last >= 0 && random() < 0.35 ? board.last + [1, -1, size + 2, -size - 2][k % 4]! : -1
    const all = board.points()
    let point = board.a[near] === 0 ? near : all[Math.floor(random() * all.length)]!
    if (board.ko >= 0 && random() < 0.5) point = board.ko
    if (random() < 0.01) point = -1
    const taken = board.play(point, color)
    log.push(`${'.BW'[color]}${nameOf(board, point) ?? ''}${taken}`)
    if (taken >= 0) color = 3 - color
    if (k % 40 === 0 || k === length) {
      const area = board.area()
      checks.push({
        after: k,
        stones: stones(board),
        area: board.points().reduce((text, i) => text + '.XO'[area[i]!], ''),
        ko: nameOf(board, board.ko),
        captured: board.cap.slice(1),
      })
    }
  }
  return { size, log: log.join(' '), checks }
}

const games = [5, 7, 9, 9, 9, 9, 13, 13, 13, 19, 19].flatMap((size, i) =>
  [1, 2].map((k) => randomGame(size, 100 * i + k, size * size * 2)),
)
saveGolden('rules', games)

const handicap = [5, 7, 9, 13, 19].flatMap((size) =>
  Array.from({ length: 11 }, (_, count) => ({
    size,
    count,
    max: Go.maxHandicap(size),
    points: Go.handicap(size, count).map(([x, y]) => 'abcdefghijklmnopqrs'[x]! + 'abcdefghijklmnopqrs'[y]!),
  })),
)
saveGolden('handicap', handicap)
