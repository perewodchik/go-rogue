import { describe, expect, it, test } from 'vitest'
import { framesOf, toPoint, turnAfter } from '../positions.ts'
import { WHERE_BRIEFS } from './briefs.ts'
import { WHERE } from './positions.ts'

test('наборы и позиции совпадают, партии не повторяются', () => {
  expect(WHERE_BRIEFS.map(({ id }) => id)).toEqual(Object.keys(WHERE))
  const all = Object.values(WHERE).flat()
  expect(all).toHaveLength(30)
  expect(new Set(all.map(({ game }) => game)).size).toBe(30)
})
describe.each(Object.values(WHERE).flat())('позиция из $game', ({ setup, answers }) => {
  it('ход чёрных, есть один лучший ход и хотя бы одна ошибка', () => {
    expect(turnAfter(setup)).toBe('B')
    expect(answers.filter(({ isGood, best }) => isGood && !best)).toHaveLength(1)
    expect(answers.some(({ isGood }) => !isGood)).toBe(true)
    for (const { loss, isGood } of answers) expect(isGood ? loss <= 1.2 : loss >= 3).toBe(true)
  })
  it('каждый ход и ответ на него можно сыграть, а обведённые камни стоят на доске', () => {
    const [{ black, white }] = framesOf(setup) as [ReturnType<typeof framesOf>[number]]
    for (const { point, isGood, reply, best, fact } of answers) {
      expect(framesOf(setup, isGood ? point : `${point} ${reply}`).length).toBeGreaterThan(1)
      if (best) continue
      const { group, area } = fact!
      expect(!!group || !!area).toBe(true)
      const side = group?.kind === 'free' ? white : black
      for (const stone of group?.stones.split(' ') ?? []) expect(side).toContain(toPoint(stone))
    }
  })
})
