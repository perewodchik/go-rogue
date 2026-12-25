import { expect, test } from 'vitest'
import { readGolden } from '../../../tests/support/golden.ts'
import { parseSgf, SgfError, type Rank, type SgfRecord } from './index.ts'

/** То же самое словами, как в сохранённых примерах. */
const PROBLEMS = {
  'not-sgf': 'Это не похоже на запись SGF',
  size: 'Доска такого размера не поддерживается',
  'no-moves': 'В этой записи нет ходов',
}
const SIDES = { B: 'Чёрные', W: 'Белые' }
const LOSERS = { B: 'белые', W: 'чёрные' }

const rankWords = (rank: Rank) =>
  typeof rank === 'string' ? rank : { t: rank.grade === 'dan' ? '{k} дан' : '{k} кю', v: { k: rank.level } }

function resultWords(result: SgfRecord['result']) {
  if (!result) return ''
  if (!result.winner) return { t: 'Ничья' }
  const won = `${SIDES[result.winner]} выиграли`
  if (result.by === 'score') return { t: `${won}, разница {k}`, v: { k: result.diff } }
  if (result.by === 'resign') return { t: `${won}, ${LOSERS[result.winner]} сдались` }
  return { t: result.by === 'time' ? `${won} по времени` : won }
}

const inWords = ({ setup, komi, moves, players, date, result }: SgfRecord) => ({
  n: setup.size,
  komi,
  setup: { b: setup.black, w: setup.white },
  moves: moves.map(({ color, point }) => ({ c: color, p: point })),
  black: { name: players.B.name || { t: 'Чёрные' }, rank: rankWords(players.B.rank) },
  white: { name: players.W.name || { t: 'Белые' }, rank: rankWords(players.W.rank) },
  date,
  result: resultWords(result),
})

test.each(readGolden<{ text: string; record?: object; error?: string }[]>('sgf'))(
  'Л-16 запись $text',
  ({ text, record, error }) => {
    if (record) expect(inWords(parseSgf(text))).toEqual(record)
    else
      try {
        parseSgf(text)
        expect.unreachable()
      } catch (problem) {
        expect(problem).toBeInstanceOf(SgfError)
        expect(PROBLEMS[(problem as SgfError).problem]).toBe(error)
      }
  },
)
