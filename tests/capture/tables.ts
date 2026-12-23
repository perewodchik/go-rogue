// Снимки за столом и в сцене: node tests/capture/tables.ts <old|new> [часть имени].
// Лежат в .work/shots/tables-old и tables-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { serveApp, type Target } from '../support/app.ts'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { mixState, passProblem, QUESTIONS } from '../support/drills.ts'
import { readGolden } from '../support/golden.ts'
import { lessonOf } from '../support/lessons.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { passStep, Table } from '../support/table.ts'
import { SIZES } from '../support/sizes.ts'

const VIEWS = readGolden<{ id: string; views: { x0: number; y0: number }[] }[]>('lesson-steps')
type Snap = (name: string) => Promise<void>
interface Visit {
  page: Page
  table: Table
  snap: Snap
}

async function pass(table: Table, id: string, from: number, to: number) {
  const views = VIEWS.find((lesson) => lesson.id === id)!.views
  for (let i = from; i < to; i++) await passStep(table, lessonOf(id).steps[i]!, views[i]!)
}
const TOURS: Record<string, (visit: Visit) => Promise<void>> = {
  async '0.02'({ table, snap }) {
    await snap('by-hand')
    await pass(table, '0.02', 0, 3)
    await snap('solve')
    await table.tap('aa')
    await table.page.waitForTimeout(500)
    await snap('wrong')
    await pass(table, '0.02', 3, 6)
    await table.sheet.getByRole('heading', { name: 'Урок пройден' }).waitFor()
    await snap('passed')
  },
  async '0.06'({ table, snap }) {
    await table.button('Показать ещё раз').waitFor()
    await snap('shown')
    await pass(table, '0.06', 0, 2)
    await snap('choice')
    const { opts, right } = lessonOf('0.06').steps[2]!
    await table.button(opts![right ? 0 : 1]!).click()
    await snap('choice-wrong')
    await table.button(opts![right!]!).click()
    await snap('choice-right')
  },
  async '0.07'({ page, table, snap }) {
    await pass(table, '0.07', 0, 2)
    await snap('dead')
    await page.getByRole('button', { name: 'Вид', exact: true }).click()
    await snap('look-scene')
    await page.getByRole('tab', { name: 'Доска' }).click()
    await snap('look-board')
    await page.getByRole('tab', { name: 'Камни' }).click()
    await page.getByRole('checkbox', { name: 'Координаты на доске' }).check({ force: true })
    await snap('look-stones')
  },
  async '1.02'({ table, snap }) {
    await snap('market')
    await pass(table, '1.02', 0, 4)
    await snap('market-passed')
  },
  async 'st-arrive'({ page, snap }) {
    await snap('story')
    const next = page.getByRole('button', { name: 'Дальше' })
    while (await next.isVisible()) await next.click()
    await snap('story-question')
    await page.getByRole('button', { name: 'Я уже играю в го.' }).click()
    await next.click()
    await snap('story-level')
  },
}
/** То же со вкладки «Задачи»: какой прогресс и что нажать. */
const DRILLS: Record<string, { state: object; go: string; tour: (visit: Visit) => Promise<void> }> = {
  mix: {
    state: mixState(),
    go: 'Продолжить',
    async tour({ table, snap }) {
      const answer = (name: string) => table.sheet.getByRole('button', { name, exact: true }).click()
      await snap('question')
      await answer('Нужно ответить')
      await snap('named')
      await table.button('Дальше').click()
      await answer('Да, это обычный захват')
      await answer(QUESTIONS[1]!.right)
      await table.button('Дальше').click()
      await answer(QUESTIONS[2]!.right)
      await table.button('Готово').click()
      await snap('summary')
    },
  },
  // Часы стоят, поэтому поворот позиции одинаков в обоих приложениях.
  turned: {
    state: progressAt(24, 7, { skill: true }),
    go: 'Решать смесь',
    tour: ({ snap }) => snap('problem'),
  },
  topic: {
    state: progressAt(3, 1),
    go: 'Решать задачи',
    async tour({ table, snap }) {
      await snap('problem')
      await passProblem(table, '0.02', 0)
      await passProblem(table, '0.02', 1)
      await snap('summary')
    },
  },
}

async function visit(page: Page, url: string, id: string) {
  await page.clock.setFixedTime(NOW)
  const drills = DRILLS[id]
  if (drills) {
    await prepare(page, { state: drills.state, lang: 'ru', hurry: 8, chance: 0.37 })
    await page.goto(`${url}#drills`)
    await page.getByRole('button', { name: drills.go, exact: true }).click()
    return
  }
  await prepare(page, { state: progressAt(ROUTE.indexOf(id), 1), lang: 'ru', hurry: 8 })
  await page.goto(url)
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
}

async function main(which: Target, filter: string) {
  const folder = `.work/shots/tables-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, site] = await Promise.all([openBrowser(), serveApp(which)])
  const queue = SIZES.flatMap(([width, height]) =>
    [...Object.keys(TOURS), ...Object.keys(DRILLS)].map((id) => ({ width, height, id })),
  )
  const failed: string[] = []
  let count = 0
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { width, height, id } = job
      if (!`${width}-${id}`.includes(filter)) continue
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
      await Promise.all([keepFonts(context), closeOgs(context)])
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      const snap: Snap = async (name) => {
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(400)
        const path = `${folder}/${width}-${id}-${name}.png`
        await page.screenshot({ path, animations: 'disabled', caret: 'hide' })
        count++
      }
      try {
        await visit(page, site.url, id)
        const tour = DRILLS[id]?.tour ?? TOURS[id]!
        await tour({ page, table: new Table(page), snap })
      } catch (error) {
        failed.push(`${width}-${id}: ${(error as Error).message.split('\n').slice(0, 4).join(' ')}`)
      } finally {
        await context.close()
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker))
  await browser.close()
  site.close()
  console.log(`${which}: снимков ${count}, не вышло ${failed.length}\n${failed.join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
