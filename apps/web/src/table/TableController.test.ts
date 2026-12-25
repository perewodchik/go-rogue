import type { Scene } from '@tropa/board'
import { describe, expect, it, vi } from 'vitest'
import { TableController } from './TableController.ts'

/** Сцена, которая только запоминает, что ей показали. */
function fakeScene(moving = false) {
  const scene = {
    stones: { black: [] as readonly string[], white: [] as readonly string[] },
    marks: vi.fn(),
    setView: vi.fn(),
    setStones(black: readonly string[], white: readonly string[]) {
      scene.stones = { black, white }
    },
    place: vi.fn(() => (moving ? new Promise<void>(() => {}) : Promise.resolve())),
    remove: vi.fn(() => Promise.resolve()),
    territory: vi.fn(),
    ghost: vi.fn(),
    bowls: vi.fn(),
  }
  return { scene, asScene: scene as unknown as Scene }
}
const position = {
  text: '',
  size: 9,
  black: ['cc'],
  white: [],
  moves: [],
  labels: { dd: 'a' },
  marks: ['ee'],
}
const table = () => {
  const stop = new AbortController()
  return { stop, table: new TableController(stop.signal) }
}

describe('стол', () => {
  it('Д-2 новая сцена показывает ту же позицию и обводит последний ход', async () => {
    const { table: desk } = table()
    const first = fakeScene()
    const detach = desk.attach(first.asScene)
    desk.lay(position)
    await desk.put('dc', 'W')
    detach()
    const second = fakeScene()
    desk.attach(second.asScene)
    expect(second.scene.stones).toEqual({ black: ['cc'], white: ['dc'] })
    expect(second.scene.marks).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        { point: 'dd', kind: 'text', text: 'a' },
        { point: 'ee', kind: 'dot' },
        { point: 'dc', kind: 'last' },
      ]),
    )
  })
  it('территорию можно спрятать и показать снова, а панель разработчика видит свою всегда', () => {
    const { table: desk } = table()
    const { scene, asScene } = fakeScene()
    desk.attach(asScene)
    const land = { B: ['aa'], W: ['ss'] }
    desk.territory(land)
    desk.setLandShown(false)
    expect(scene.territory).toHaveBeenLastCalledWith(null)
    desk.overlay({ marks: [], land })
    expect(scene.territory).toHaveBeenLastCalledWith(land)
    desk.overlay(null)
    expect(scene.territory).toHaveBeenLastCalledWith(null)
    desk.setLandShown(true)
    expect(scene.territory).toHaveBeenLastCalledWith(land)
  })
  it('сцену заменили, пока камень летел: партия идёт дальше', async () => {
    const { table: desk } = table()
    const detach = desk.attach(fakeScene(true).asScene)
    const put = desk.put('dd', 'B')
    detach()
    expect(await put).toBe(0)
  })
  it('снятые камни уходят, ход без дыханий не ставится', async () => {
    const { table: desk } = table()
    desk.lay({ ...position, black: ['ab', 'bb', 'ca'], white: ['ba', 'aa'] })
    expect(desk.at('aa')).toBe('W')
    desk.lay({ ...position, black: ['ab', 'bb'], white: ['aa', 'ba'] })
    expect(await desk.put('ca', 'B')).toBe(2)
    expect(desk.at('aa')).toBeUndefined()
    desk.lay({ ...position, black: ['ab', 'ba'] })
    expect(await desk.put('aa', 'W')).toBe(-1)
  })
  it('Д-9 человек ушёл: ожидание хода прерывается, а пункт больше никому не достанется', async () => {
    const { stop, table: desk } = table()
    const asked = desk.askMove('B')
    stop.abort()
    await expect(asked).rejects.toBeDefined()
    desk.choose('dd')
    await expect(desk.askMove('B')).rejects.toBeDefined()
  })
  it('Д-4 метка ходит от середины и не выходит за край', async () => {
    const { table: desk } = table()
    expect(desk.moveCursor(1, 0)).toBe('fe')
    for (let i = 0; i < 12; i++) desk.moveCursor(1, 0)
    expect(desk.moveCursor(0, 1)).toBe('if')
    const asked = desk.askMove('B')
    expect(desk.chooseCursor()).toBe(true)
    expect(await asked).toBe('if')
  })
})
