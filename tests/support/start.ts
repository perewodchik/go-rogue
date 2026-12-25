import type { Page } from '@playwright/test'
import type { Open } from './fixtures.ts'
import { lessonOf } from './lessons.ts'
import { progressAt, ROUTE } from './states.ts'
import type { Table } from './table.ts'
import { passStep } from './table.ts'

/** Камень шага. «Следующим» после урока может быть его ветка, поэтому ищем по самому шагу. */
export const stepStone = (page: Page, id: string) =>
  page.locator(`[data-step="${id}"]`).getByRole('button').first()

/** Открывает шаг тропы так, как это делает человек. */
export async function startStep(open: Open, id: string, hurry = 8): Promise<Page> {
  const page = await open({ state: progressAt(ROUTE.indexOf(id), 1), hurry })
  await stepStone(page, id).click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  return page
}
/** Проходит шаги урока с from до to без ошибок. */
export async function passSteps(table: Table, id: string, from: number, to = Infinity): Promise<void> {
  const { steps, views } = lessonOf(id)
  for (const [i, step] of steps.entries()) if (i >= from && i < to) await passStep(table, step, views[i]!)
}
export const savedIn = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('tropa.v1') ?? '{}') as Record<string, never>)
