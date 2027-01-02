// Экзамен главы: не сдал, увидел слабые темы, пересдал и получил печать. Дорогу он не держит.
import type { Page } from '@playwright/test'
import { districts, examTheory, route } from '../../packages/content/src/index.ts'
import { expect, type Open, test } from '../support/fixtures.ts'
import { savedIn, stepStone } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { Table } from '../support/table.ts'

const [tea] = districts
const EXAM = 'set-tea-4'
const questions = new Map(examTheory[tea!.id]!.map((one) => [one.question, one]))
const shot = async (page: Page, name: string) => {
  if (process.env['SHOT']) await page.screenshot({ path: `.work/shots/exam-${name}.png` })
}

/** Пройдено всё до экзамена чайной, сам он впереди. */
const state = () => {
  const { [EXAM]: _, ...done } = progressAt(ROUTE.indexOf('goro'), 1).done
  return { ...progressAt(ROUTE.indexOf('goro'), 1), done, fix: [] }
}

/** Каждый экзамен целиком: любая задача запаса решается, итог один. */
for (const { id, steps } of districts.slice(1)) {
  const stop = steps.at(-2)!.id
  test(`экзамен «${id}» проходится целиком`, async ({ open }) => {
    test.setTimeout(60_000)
    const walked = route.slice(
      0,
      route.findIndex((step) => step.id === stop),
    )
    const done = Object.fromEntries(walked.map((step) => [step.id, 1]))
    const page = await open({ state: { ...state(), done }, hurry: 8 })
    await stepStone(page, stop).click()
    await page.getByRole('dialog').first().getByRole('button', { name: 'Сдать экзамен' }).click()
    await autoplay(page)
    // Итог автопилот пролистывает сам, а отметка ставится только за сданный экзамен.
    await expect
      .poll(async () => Object.keys((await savedIn(page))['done'] ?? {}), { timeout: 45_000 })
      .toContain(`exam-${id}`)
  })
}
/** Панель разработчика сама отвечает на всё. */
async function autoplay(page: Page): Promise<void> {
  const panel = page.getByRole('complementary', { name: 'Отладка' })
  await expect(page.getByRole('img', { name: 'Шаг 1 из 14' })).toBeVisible()
  await page.keyboard.press('F1')
  await panel.getByRole('button', { name: 'Стол', exact: true }).click()
  await panel.getByText('Пройти до конца самому').click()
}

async function begin(open: Open): Promise<Page> {
  const page = await open({ state: state(), hurry: 8 })
  await stepStone(page, EXAM).click()
  const card = page.getByRole('dialog').first()
  await expect(card).toContainText('10 задач и 4 вопроса')
  await shot(page, 'card')
  await card.getByRole('button', { name: 'Сдать экзамен' }).click()
  return page
}
/** Отвечает панелью разработчика: задачи каждый раз другие. wrong: в скольких вопросах сначала ошибиться. */
async function answerAll(page: Page, wrong: number): Promise<void> {
  const table = new Table(page)
  const panel = page.getByRole('complementary', { name: 'Отладка' })
  const sheet = page.getByRole('complementary').filter({ hasNotText: 'Отладка' }).last()
  await expect(sheet.getByRole('img', { name: 'Шаг 1 из 14' })).toBeVisible()
  await page.keyboard.press('F1')
  await panel.getByRole('button', { name: 'Стол', exact: true }).click()
  const right = panel.getByRole('button', { name: 'Ответить верно' })
  const onward = panel.getByRole('button', { name: 'Дальше', exact: true })
  for (let at = 1; at <= 14; at++) {
    await expect(sheet.getByRole('img', { name: `Шаг ${at} из 14` })).toBeVisible()
    if (at > 10) {
      const heading = await sheet.getByRole('heading').first().textContent()
      const question = questions.get(heading!)
      expect(question, heading!).toBeTruthy()
      if (at - 10 <= wrong) {
        await sheet.getByRole('button', { name: question!.wrong[0]!, exact: true }).click()
        await expect(sheet).toContainText(question!.explanation)
      }
    }
    await expect(async () => {
      if (await right.isEnabled()) await right.click({ timeout: 300 })
      await expect(onward).toBeEnabled({ timeout: 300 })
      await expect(sheet.getByText('Верно', { exact: false }).first()).toBeVisible({ timeout: 300 })
    }).toPass({ timeout: 15_000 })
    // Тему называем, но в справочник посреди экзамена не зовём.
    await expect(sheet.getByText('Тема', { exact: true })).toBeVisible()
    await expect(sheet.getByRole('button', { name: 'Страница справочника' })).toHaveCount(0)
    if (at === 11) await shot(page, 'theory')
    await onward.click()
  }
  await page.keyboard.press('F1')
  await expect(table.sheet).toBeVisible()
}

test('не сдан: две ошибки в теории, видны слабые темы, дорога идёт дальше, пересдача даёт печать', async ({
  open,
}) => {
  test.setTimeout(60_000)
  const page = await begin(open)
  await answerAll(page, 2)
  const { sheet, button } = { sheet: new Table(page).sheet, button: (n: string) => new Table(page).button(n) }
  await expect(sheet.getByRole('heading', { name: 'Пока не сдан' })).toBeVisible()
  await expect(sheet).toContainText('10 из 10')
  await expect(sheet).toContainText('2 из 4')
  await expect(sheet.getByRole('list', { name: 'Что повторить' }).getByRole('button').first()).toBeVisible()
  await shot(page, 'failed')
  const { done } = (await savedIn(page)) as unknown as { done: Record<string, 1> }
  expect(done).toHaveProperty([`skip-${EXAM}`], 1)
  expect(done).not.toHaveProperty([EXAM])

  await button('Сдать ещё раз').click()
  await answerAll(page, 1)
  await expect(sheet.getByRole('heading', { name: 'Экзамен сдан' })).toBeVisible()
  await expect(sheet).toContainText('3 из 4')
  await shot(page, 'passed')
  expect((await savedIn(page))['done']).toHaveProperty(['exam-tea'], 1)
  await page.getByRole('button', { name: 'Закончить' }).click()
  await expect(stepStone(page, 'goro')).toBeVisible()
  await page
    .getByRole('button', { name: /^Глава пройдена на/ })
    .first()
    .click()
  const summary = page.getByRole('dialog', { name: 'Сводка главы' })
  await expect(summary.getByRole('img', { name: 'Экзамен сдан' })).toBeVisible()
  await expect(summary).toContainText('Сдан, печать ваша')
  await shot(page, 'summary')
})

test('слабая тема ведёт к уроку, а телефон вмещает итог', async ({ open }) => {
  test.setTimeout(60_000)
  const page = await begin(open)
  await answerAll(page, 3)
  await page.setViewportSize({ width: 390, height: 844 })
  const { sheet } = new Table(page)
  const weak = sheet.getByRole('list', { name: 'Что повторить' }).getByRole('button')
  await expect(weak).not.toHaveCount(0)
  await expect(new Table(page).button('Сдать ещё раз')).toBeInViewport()
  await shot(page, 'failed-phone')
  await weak.first().click()
  await expect(new Table(page).sheet.getByRole('group', { name: /^Шаг 1 из/ })).toBeVisible()
})
