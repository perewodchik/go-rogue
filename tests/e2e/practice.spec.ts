// Черновик новой «Практики» в «Разработке».
import { topics } from '../../packages/content/src/index.ts'
import { FIGURES } from '../../apps/web/src/features/drills/draft/figures.ts'
import { main } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

const HASH = 'dev/practice'
const state = progressAt(60, 1)
const PARTS = ['Сборники задач', 'По темам', 'Доиграть позицию']

test('у каждой темы есть своя фигура', () => {
  expect(Object.keys(FIGURES).toSorted()).toEqual(topics.map(({ id }) => id).toSorted())
})

test('разминка, сборники, темы и позиции открываются', async ({ open }) => {
  const page = await open({ hash: HASH, state })
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(PARTS)
  const menu = page.getByRole('navigation', { name: 'Разделы' })
  for (const name of ['Начать разминку', /^Сеть/, /^Две слабые группы/]) {
    await main(page).getByRole('button', { name }).click()
    // За столом меню уезжает.
    await expect(menu).toBeHidden()
    await page.goBack()
    await expect(menu).toBeVisible()
  }
  await main(page)
    .getByRole('button', { name: /^Убить или спасти/ })
    .click()
  await expect(page).toHaveURL(/drills\/life/)
})

test('новичку видны только сборники и дорога на тропу', async ({ open }) => {
  const page = await open({ hash: HASH })
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(PARTS.slice(0, 1))
  await main(page).getByRole('button', { name: 'На тропу' }).click()
  await expect(page).toHaveURL(/trail/)
})

test('на телефоне страница не шире экрана', async ({ open }) => {
  const page = await open({ hash: HASH, state })
  await page.setViewportSize({ width: 375, height: 740 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})
