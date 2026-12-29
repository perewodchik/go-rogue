import { describe, expect, it } from 'vitest'
import { framesOf } from '../positions.ts'
import { APPROACH_44 as LESSON } from './approach.ts'
import { canPlay, judge, openingOf, type Turn, turnBack, turnMoves } from './line.ts'

const TURNS: Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]
const line = LESSON.moves.map(({ point }) => point)

describe('занятие с вариантом наизусть', () => {
  it.each(TURNS)('поворот %i: линию можно сыграть, пункт возвращается на место', (turn) => {
    expect(
      framesOf(openingOf(turnMoves(LESSON.setup, turn), true), turnMoves(line.join(' '), turn)),
    ).toHaveLength(6)
    for (const point of line) expect(turnBack(turnMoves(point, turn), turn)).toBe(point)
  })
  it('цвета меняются местами, метки последнего хода до начала нет', () => {
    const [start] = framesOf(openingOf('Q16', true))
    expect([start!.black, start!.white]).toEqual([[], ['pd']])
  })
  it('каждую ветку можно сыграть, и она узнаётся по первому ходу', () => {
    for (const own of LESSON.branches) {
      const setup = [LESSON.setup, ...line.slice(0, own.at)].join(' ')
      expect(framesOf(setup, own.moves)).toHaveLength(own.moves.split(' ').length + 1)
      expect(judge(LESSON, own.at, own.moves.split(' ')[0]!)).toBe(own)
    }
    expect([judge(LESSON, 0, 'R14'), judge(LESSON, 0, 'K10')]).toEqual(['right', 'wrong'])
  })
  it('у каждой позиции есть хороший ход, и все ходы возможны', () => {
    for (const { setup, answers } of [...LESSON.slips, ...LESSON.boards]) {
      expect(answers.some(({ grade }) => grade === 'good')).toBe(true)
      for (const point of answers.flatMap(({ points }) => points.split(' ')))
        expect(canPlay(setup, point), `${setup}: ${point}`).toBe(true)
    }
  })
  it('у каждой мысли есть источник', () => {
    for (const { proof } of [...LESSON.moves, ...LESSON.branches, ...LESSON.slips, ...LESSON.boards])
      expect(proof.article ?? proof.book ?? proof.katago).toBeTruthy()
  })
})
