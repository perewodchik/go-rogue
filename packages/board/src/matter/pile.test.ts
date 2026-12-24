// Замечание 11: камни в чаше и крышке лежат горкой и целиком внутри.
import { describe, expect, it } from 'vitest'
import { grain } from './math.ts'
import { heap, INSIDE, lidful, type Lying, STONE } from './pile.ts'

const random = (seed: number) => (i: number) => grain(i * 7919 + seed)
const reach = ({ x, y }: Lying) => Math.hypot(x, y)

describe.each([11, 977])('горка, зерно %i', (seed) => {
  it('в полной чаше тридцать камней, верхние ближе к середине', () => {
    const lying = heap(random(seed))
    expect(lying).toHaveLength(30)
    const farthest = (layer: number) => Math.max(...lying.filter((one) => one.layer === layer).map(reach))
    expect(farthest(2)).toBeLessThan(farthest(1))
  })
  it('борт не режет ни одного камня', () => {
    for (const one of heap(random(seed))) expect(reach(one) + STONE.bowl).toBeLessThan(INSIDE)
    for (const one of lidful(19, random(seed))) expect(reach(one) + STONE.lid).toBeLessThan(INSIDE + 0.005)
  })
  it('пленных столько, сколько сняли, но не больше девятнадцати, и новый не сдвигает прежних', () => {
    for (let count = 0; count <= 19; count++) {
      expect(lidful(count, random(seed))).toHaveLength(count)
      expect(lidful(count, random(seed))).toEqual(lidful(count + 1, random(seed)).slice(0, count))
    }
    expect(lidful(60, random(seed))).toHaveLength(19)
  })
})
