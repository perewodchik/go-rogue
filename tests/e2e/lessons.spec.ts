// У-1, У-2: каждый урок тропы проходится от начала до конца без ошибок.
import { expect, test } from '../support/fixtures.ts'
import { lessonOf } from '../support/lessons.ts'
import { readGolden } from '../support/golden.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { passStep, Table } from '../support/table.ts'

const CROPS = Object.fromEntries(
  readGolden<{ id: string; views: { x0: number; y0: number; x1: number }[] }[]>('lesson-steps').map((x) => [
    x.id,
    x.views,
  ]),
)
const steps = ROUTE.map((id, index) => ({ id, index })).filter(({ id }) => /^\d/.test(id))

for (const { id, index } of steps)
  test(`У-1 урок ${id} от начала до конца`, async ({ open }) => {
    const page = await open({ state: progressAt(index, 1), hurry: 8 })
    await page
      .getByRole('button', { name: /Следующий шаг/ })
      .first()
      .click()
    await page.getByRole('dialog').getByRole('button', { name: 'Начать урок' }).click()
    const table = new Table(page)
    const lesson = lessonOf(id)
    for (const [i, step] of lesson.steps.entries()) {
      await expect(
        table.sheet.getByRole('img', { name: `Шаг ${i + 1} из ${lesson.steps.length}` }),
      ).toBeVisible()
      await passStep(table, step, CROPS[id]![i]!)
    }
    await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
    if (lesson.steps.some((step) => step.kind !== 'show'))
      await expect(table.sheet.getByText('Всё с первого раза.')).toBeVisible()
    const done = await page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1')!).done)
    expect(done[id]).toBe(1)
  })
