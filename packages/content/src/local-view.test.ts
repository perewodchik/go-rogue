// Уроки об одном углу 19×19: доска прежняя, видна только её четверть.
import { coordsOf } from '@tropa/go'
import { expect, test } from 'vitest'
import { lessons, problems } from './index.ts'
import { LOCAL } from './local-view.ts'
import { lessonSteps, problemSteps } from './steps.ts'
import { pointsOf } from './whole-board.ts'

const all = [
  ...lessons.map((lesson) => ({ id: lesson.id, steps: lessonSteps(lesson) })),
  ...Object.keys(problems).map((id) => ({ id: `задачи ${id}`, steps: problemSteps(id) })),
]
const cut = all.flatMap(({ id, steps }) =>
  steps.flatMap((step, i) => (step.position.window ? [{ name: `${id}, ${i + 1}`, step }] : [])),
)

test('каждое занятие из списка вырезано хотя бы раз', () => {
  const found = new Set(cut.map(({ name }) => name.split(',')[0]))
  expect(Object.keys(LOCAL).filter((id) => !found.has(id))).toEqual([])
  expect(cut.length).toBeGreaterThan(100)
})

test.each(cut)(
  '$name: видны все ходы, буквы и метки, кусок квадратный и не обрывается у края',
  ({ step }) => {
    const [x0, y0, x1, y1] = step.position.window!
    expect(x1 - x0).toBe(y1 - y0)
    expect(x1 - x0).toBeLessThanOrEqual(12)
    for (const [from, to] of [
      [x0, x1],
      [y0, y1],
    ] as const) {
      expect(from === 0 || from >= 3).toBe(true)
      expect(to === 18 || to <= 15).toBe(true)
    }
    const { black, white } = step.position
    const stones = new Set([...black, ...white])
    const isShown = (point: string) => {
      const [x, y] = coordsOf(point)
      return x >= x0 && x <= x1 && y >= y0 && y <= y1
    }
    expect(pointsOf(step).filter((point) => !stones.has(point) && !isShown(point))).toEqual([])
  },
)

test('где важна вся доска, она видна целиком', () => {
  // Лестница, мойо, направление игры, толщина.
  for (const id of ['1.01', '4.03', '4.05', '4.14', '5.15', '5.16', '5.22'])
    for (const { position } of lessonSteps(lessons.find((lesson) => lesson.id === id)!))
      expect(position.window, id).toBeUndefined()
})
