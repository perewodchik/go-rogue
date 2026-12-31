// Шаг «Назовите счёт»: пустые поля, ошибка с подсказкой, запас в несколько очков, оба счёта, возврат к шагу.
import type { Page } from '@playwright/test'
import { route } from '../../packages/content/src/index.ts'
import { expect, type Open, test } from '../support/fixtures.ts'
import { lessonOf } from '../support/lessons.ts'
import { passSteps, stepStone } from '../support/start.ts'
import { progressAt } from '../support/states.ts'
import { solveStep, Table } from '../support/table.ts'

const DESKTOP = { width: 1280, height: 720 }
const PHONE = { width: 390, height: 844 }

for (const { id, size, spare, rules } of [
  { id: '4.29', size: DESKTOP, spare: 5, rules: 'Японские правила' },
  { id: '4.29', size: PHONE, spare: 5, rules: 'Японские правила' },
  { id: '2.32', size: DESKTOP, spare: 2, rules: 'Китайские правила' },
  { id: '2.32', size: PHONE, spare: 2, rules: 'Китайские правила' },
])
  test(`урок ${id}: счёт доигранной партии, ширина ${size.width}`, async ({ open }) => {
    const { steps } = lessonOf(id)
    const at = steps.findIndex((step) => step.kind === 'count')
    const { B: black = 0, W: white = 0 } = steps[at]!.score!
    const page = await openLesson(open, id)
    await page.setViewportSize(size)
    const table = new Table(page)
    const { sheet } = table
    const shot = async (what: string) => {
      if (process.env['SHOT'])
        await page.screenshot({ path: `.work/shots/score-${id}-${size.width}-${what}.png` })
    }
    await passSteps(table, id, 0, at)
    await expect(sheet.getByRole('heading', { name: 'Назовите счёт' })).toBeVisible()
    await expect(sheet).toContainText(rules)
    const [b, w] = [sheet.getByLabel('Чёрные'), sheet.getByLabel('Белые')]
    await expect(w).toBeInViewport({ ratio: 1 })
    await shot('ask')
    await table.button('Проверить').click()
    await expect(sheet).toContainText('Впишите очки обеих сторон.')

    await b.fill(`${black - spare - 1}`)
    await w.fill(`${white}x`)
    await expect(w).toHaveValue(`${white}`)
    await w.press('Enter')
    await expect(sheet).toContainText('У чёрных очков больше. Белые посчитаны верно.')
    await expect(sheet).toContainText('Территория отмечена')
    await expect(b).toHaveValue(`${black - spare - 1}`)
    await shot('first')
    await b.fill(`${black + spare + 1}`)
    await table.button('Проверить').click()
    await expect(sheet).toContainText('У чёрных очков меньше.')
    await expect(sheet).toContainText('В каждом куске стоят его очки.')
    await b.fill(`${black + spare}`)
    await table.button('Проверить').click()
    await expect(sheet.getByRole('heading', { name: 'Счёт верный' })).toBeVisible()
    await expect(sheet).toContainText(`у чёрных ${black}, у белых ${white}`)
    // Рядом тот же счёт по другим правилам.
    await expect(sheet.getByRole('radio', { name: new RegExp(rules) })).toBeChecked()
    await shot('right')

    await table.button(/^(Дальше|Готово)$/).click()
    await table.button(new RegExp(`^Шаг ${at + 1} из`)).click()
    await expect(sheet.getByRole('heading', { name: 'Счёт верный' })).toBeVisible()
    await table.button('Решить ещё раз').click()
    await expect(b).toHaveValue('')
  })

/** Новые уроки о счёте от чайной до зала: каждый проходится до конца. */
for (const id of ['0.21', '0.22', '1.27', '2.35', '3.39', '4.34', '5.32', '6.23'])
  test(`урок ${id} проходится до конца`, async ({ open }) => {
    const page = await openLesson(open, id)
    const table = new Table(page)
    const { steps } = lessonOf(id)
    for (let i = 0; i < steps.length; i++) {
      await solveStep(table, steps[i]!, { x0: 0, y0: 0 })
      if (process.env['SHOT']) await page.screenshot({ path: `.work/shots/count-${id}-${i}.png` })
      await table.button(/^(Дальше|Готово)$/).click()
    }
    await expect(table.sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  })

/** Дважды ошибиться и ответить верно: на телефоне поля и кнопка остаются на экране. */
for (const id of ['0.21', '0.22', '1.27', '2.35', '3.39', '4.34', '5.32'])
  test(`урок ${id}: две ошибки подряд на телефоне`, async ({ open }) => {
    const page = await openLesson(open, id)
    await page.setViewportSize({ width: 375, height: 667 })
    const table = new Table(page)
    const { sheet } = table
    const { steps } = lessonOf(id)
    for (let i = 0; i < steps.length; i++) {
      if (steps[i]!.kind === 'count') {
        const fields = sheet.getByRole('textbox')
        for (const time of [1, 2]) {
          for (const field of await fields.all()) await field.fill('999')
          await table.button('Проверить').click()
          await expect(sheet).toContainText(/меньше\./)
          if (time === 2) await expect(sheet).not.toContainText('Территория отмечена')
          // Кнопка прилипла к низу листа и может накрыть поле: сравниваем сами места.
          const isFree = async () => {
            const button = (await table.button('Проверить').boundingBox())!
            for (const field of await fields.all()) {
              const { y, height } = (await field.boundingBox())!
              expect(y + height).toBeLessThanOrEqual(button.y)
            }
          }
          await expect(isFree).toPass({ timeout: 2000 })
          await expect(table.button('Проверить')).toBeInViewport({ ratio: 1 })
          if (process.env['SHOT']) await page.screenshot({ path: `.work/shots/miss-${id}-${i}-${time}.png` })
        }
      }
      await solveStep(table, steps[i]!, { x0: 0, y0: 0 })
      await table.button(/^(Дальше|Готово)$/).click()
    }
    await expect(sheet.getByRole('heading', { name: 'Урок пройден' })).toBeVisible()
  })

/** В самом длинном уроке одиннадцать шагов: на телефоне они стоят в одну строку и не задевают имя учителя. */
for (const id of ['1.16', '1.23', '4.31', '6.19'])
  for (const width of [375, 1280])
    test(`урок ${id}: шаги в одну строку, ширина ${width}`, async ({ open }) => {
      const page = await openLesson(open, id)
      await page.setViewportSize({ width, height: 720 })
      const line = new Table(page).sheet.getByRole('group', { name: /^Шаг 1 из/ })
      const dots = line.locator('> *')
      await expect(dots).toHaveCount(lessonOf(id).steps.length)
      const all = await dots.evaluateAll((list) => list.map((dot) => dot.getBoundingClientRect().toJSON()))
      expect(new Set(all.map(({ y }) => Math.round(y))).size).toBe(1)
      for (const { width, height } of all) {
        expect(width).toBeGreaterThan(8)
        expect(Math.abs(width - height)).toBeLessThan(1)
      }
      if (width < 760) {
        const teacher = page
          .locator('[data-sheet] b')
          .filter({ hasText: /[а-яё]/i })
          .first()
        const own = (await teacher.boundingBox())!
        expect(all[0].x).toBeGreaterThan(own.x + own.width)
      }
      if (process.env['SHOT']) await page.screenshot({ path: `.work/shots/dots-${id}-${width}.png` })
    })

/** Кнопки над доской не налезают друг на друга и на узком телефоне. */
for (const lang of ['ru', 'en', 'zh'] as const)
  for (const width of [375, 390])
    test(`кнопки над доской не касаются друг друга: ${lang}, ширина ${width}`, async ({ open }) => {
      const page = await openLesson(open, '4.34', lang)
      await page.setViewportSize({ width, height: 700 })
      const places = await page
        .locator('[data-stage] button:has(> svg + span)')
        .evaluateAll((list) => list.map((one) => one.getBoundingClientRect().toJSON()))
      const row = places.filter(({ y, width }) => y < 20 && width > 0).sort((a, b) => a.x - b.x)
      expect(row).toHaveLength(3)
      row.slice(1).forEach((one, i) => expect(one.x - row[i].right).toBeGreaterThanOrEqual(6))
      if (process.env['SHOT']) await page.screenshot({ path: `.work/shots/bar-${lang}-${width}.png` })
    })

/** Урок впереди, всё до него пройдено. */
async function openLesson(open: Open, id: string, lang = 'ru'): Promise<Page> {
  const walked = route.slice(
    0,
    route.findIndex((step) => step.id === id),
  )
  const done = Object.fromEntries(walked.map((step) => [step.id, 1]))
  const page = await open({ state: { ...progressAt(40, 1), done }, hurry: 8, lang })
  await stepStone(page, id).click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  return page
}
