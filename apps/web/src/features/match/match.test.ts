import { Board, type Color } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { describe, expect, test } from 'vitest'
import { readGolden } from '../../../../../tests/support/golden.ts'
import type { DuelRecord } from '../../model/index.ts'
import { explainMove } from './explain-move.ts'
import { urgentMove } from './first-capture.ts'
import { nextHandicap } from './handicap-rule.ts'

interface Sample {
  moves: string
  B: string
  W: string
  urgent: [string | null, string | null]
}
const { phrases, samples } = readGolden<{ phrases: string[]; samples: Sample[] }>('match-moves')
/** Эти три фразы стали короче: в реплике соперника они умещаются в две строки. */
const SHORTER: Record<string, string> = {
  'Если сюда пойдёт соперник, он снимет ваши камни.': 'Иначе соперник снимет ваши камни.',
  'Если сюда пойдёт соперник, ваши камни попадут в атари.': 'Иначе ваши камни попадут в атари.',
  'Этот ход прижимает чужие камни и закрывает границу.': 'Этот ход закрывает границу.',
}
const boardOf = ({ moves }: Sample): Board => {
  const board = new Board(9)
  for (const move of moves.split(' ').filter(Boolean))
    board.play({ color: move[0] as Color, point: move.slice(1) || null })
  return board
}

test.each(samples.map((sample, i) => [i, sample] as const))(
  'о каждом ходе говорим то же, что прототип: позиция %i',
  (_, sample) => {
    const board = boardOf(sample)
    for (const color of ['B', 'W'] as const) {
      const expected = sample[color].split(' ').map((entry) => {
        const [, point, phrase, n] = /^(..)(\d+)(?::(\d+))?$/.exec(entry)!
        return `${point} ${i18n.now.t(SHORTER[phrases[Number(phrase)]!] ?? phrases[Number(phrase)]!, n ? { n: Number(n) } : undefined)}`
      })
      const said = board.points().flatMap((point) => {
        const text = board.at(point) ? '' : explainMove(board, point, color)
        return text ? [`${point} ${text}`] : []
      })
      expect(said).toEqual(expected)
    }
    expect([urgentMove(board, 'B'), urgentMove(board, 'W')]).toEqual(sample.urgent)
  },
)

describe('П-9 авто-фора', () => {
  const after = (record: Partial<DuelRecord>, won: boolean, size = 9, komi = 6.5) =>
    nextHandicap({ w: 5, l: 5, ...record }, won, size, komi)

  test('два поражения ничего не меняют, победа сбрасывает счёт', () => {
    expect(after({ s: -1 }, false)).toMatchObject({ record: { s: -2 }, changed: null })
    expect(after({ s: -2 }, true)).toMatchObject({ record: { s: 1 }, changed: null })
  })
  test.each([
    { was: 0, komi: 6.5, now: 1 },
    { was: 0, komi: 0.5, now: 2 },
    { was: 1, komi: 6.5, now: 2 },
    { was: 4, komi: 6.5, now: 5 },
  ])('третье поражение: фора $was → $now при коми $komi', ({ was, komi, now }) => {
    expect(after({ h: was, s: -2 }, false, 9, komi)).toEqual({
      record: { w: 5, l: 5, h: now, s: 0 },
      changed: { better: false, handicap: now },
    })
  })
  test.each([
    { was: 3, komi: 0.5, now: 2 },
    { was: 2, komi: 0.5, now: 0 },
    { was: 2, komi: 6.5, now: 1 },
    { was: 1, komi: 6.5, now: 0 },
  ])('третья победа: фора $was → $now при коми $komi', ({ was, komi, now }) => {
    expect(after({ h: was, s: 2 }, true, 9, komi)).toMatchObject({
      record: { h: now, s: 0 },
      changed: { better: true, handicap: now },
    })
  })
  test('больше пяти камней не дают, без форы убирать нечего', () => {
    expect(after({ h: 5, s: -2 }, false).changed).toBeNull()
    expect(after({ h: 0, s: 2 }, true)).toMatchObject({ record: { s: 3 }, changed: null })
  })
})
