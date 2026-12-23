// Образец для чая и первой партии: что прототип говорит о каждом ходе и какой ход считает срочным.
// Функции лежат внутри js/ui/match.js и наружу не выходят, поэтому вырезаем их текст.
import { readFileSync } from 'node:fs'
import { readGolden, saveGolden } from '../support/golden.ts'
import { nameOf, oldGo, type OldBoard } from '../support/old-go.ts'

type Phrase = { key: string; n?: number }
interface Words {
  why(board: OldBoard, i: number, color: 'B' | 'W'): Phrase | ''
  sharp(board: OldBoard, side: 1 | 2): { m: number } | null
}
const source = readFileSync('design/concepts/tropa/js/ui/match.js', 'utf8')
const code = source.slice(source.indexOf('  const libsOf'), source.indexOf('  // ---- вход'))
const V = { B: 1, W: 2 }
const t = (key: string, values?: { n: number }): Phrase => ({ key, ...values })
const { why, sharp } = new Function('V', 't', `${code}; return { why, sharp }`)(V, t) as Words

const Go = oldGo(1)
const LETTERS = 'abcdefghijklmnopqrs'
const phrases: string[] = []
const games = readGolden<{ size: number; log: string }[]>('rules').filter(({ size }) => size === 9)

const samples = games.slice(0, 20).flatMap(({ size, log }) =>
  [0.15, 0.4, 0.75].map((share) => {
    const all = log.split(' ').filter((entry) => !entry.endsWith('-1'))
    const moves = all.slice(0, Math.floor(all.length * share)).map((entry) => entry.slice(0, 3))
    const board = new Go.Board(size)
    for (const [color, x, y] of moves)
      board.play(x ? board.i(LETTERS.indexOf(x), LETTERS.indexOf(y!)) : -1, V[color as 'B'])
    const about = (color: 'B' | 'W') =>
      board.points().flatMap((i) => {
        const phrase = board.a[i] ? '' : why(board, i, color)
        if (!phrase) return []
        if (!phrases.includes(phrase.key)) phrases.push(phrase.key)
        return [`${nameOf(board, i)}${phrases.indexOf(phrase.key)}${phrase.n ? `:${phrase.n}` : ''}`]
      })
    const urgent = (side: 1 | 2) => nameOf(board, sharp(board, side)?.m ?? -1)
    return {
      moves: moves.join(' '),
      B: about('B').join(' '),
      W: about('W').join(' '),
      urgent: [urgent(1), urgent(2)],
    }
  }),
)
saveGolden('match-moves', { phrases, samples })
