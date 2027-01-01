// Тропа глазами сценария: прогресс до нужного шага, первый камень с задачами, столбик справа.
import type { Page } from '@playwright/test'
import { disguise } from '../../apps/web/src/features/lesson/exercises.ts'
import { exerciseOf } from '../../apps/web/src/model/skills/exercise-of.ts'
import { refOf, route } from '../../packages/content/src/index.ts'
import { NOW } from './browser.ts'
import { asShown } from './lessons.ts'
import { progressAt, ROUTE } from './states.ts'

export const before = (id: string, done: string[] = [], extra = {}) => {
  const state = progressAt(ROUTE.indexOf(id), 1)
  const marks = Object.fromEntries(done.map((one) => [one, 1]))
  // Задачи и страницы, которые заготовка раздаёт сама, здесь мешают.
  const own = Object.fromEntries(
    Object.entries(state.done).filter(([key]) => ROUTE.includes(key) || key.startsWith('set-')),
  )
  return { ...state, fix: [], read: {}, notes: [], ...extra, done: { ...own, ...marks } }
}
export const CORNER = { x0: 0, y0: 0 }
/** Первый камень с задачами. */
export const stone = route.find((step) => step.kind === 'tasks')!
export const untilStone = () => {
  const { 'set-tea-1': _, ...done } = before('0.05').done
  return done
}
/** Задача камня, какой её покажут: место и цвета зависят от времени. */
export const shownTask = (name: string, more: number) =>
  asShown(disguise(exerciseOf(refOf(name))!, (NOW % 97) + more))
export const main = (page: Page) => page.getByRole('main')
export const next = (page: Page) => main(page).locator('[data-now]').getByRole('button')
export const column = (page: Page) =>
  main(page).getByRole('complementary').filter({ hasText: 'Следующий шаг' })
