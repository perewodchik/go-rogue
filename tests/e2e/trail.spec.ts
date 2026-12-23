// Вкладка «Тропа»: шаги, карточки, соседние районы, возврат к своему шагу.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt, ROUTE } from '../support/states.ts'

const at = (id: string, extra = {}) => ({ ...progressAt(ROUTE.indexOf(id), 1), fix: [], ...extra })
const stone = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name }).first()
const card = (page: Page) => page.getByRole('main').getByRole('dialog')
const main = (page: Page) => page.getByRole('main')

test('Т-3 текущий шаг один, до него пройденные, после него закрытые', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await expect(main(page).getByRole('button', { name: /\. Следующий шаг$/ })).toHaveCount(1)
  await expect(stone(page, 'Мёртвые камни в конце партии. Следующий шаг')).toBeVisible()
  await expect(stone(page, 'Когда пасовать. Пройдено')).toBeVisible()
  await expect(stone(page, 'Два способа подсчёта и коми. Пока закрыто')).toBeVisible()
})

test('Т-5 карточка: главная кнопка, задачи по теме, страница учебника', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await stone(page, 'Захват. Пройдено').click()
  await expect(card(page).getByRole('heading', { name: 'Захват' })).toBeVisible()
  await expect(card(page).getByRole('button')).toHaveText([
    'Повторить',
    'Задачи по теме',
    'Страница учебника',
  ])
  await expect(card(page).getByRole('button').first()).toBeFocused()
  await stone(page, 'Захват. Пройдено').click()
  await expect(card(page)).toBeHidden()
  await stone(page, 'Захват. Пройдено').click()
  await card(page).getByRole('button', { name: 'Страница учебника' }).click()
  await expect(page).toHaveURL(/#book\/manual\//)
})

test('Т-5 карточка одна: другой камень и щелчок мимо её меняют', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await stone(page, 'Захват. Пройдено').click()
  await stone(page, 'Когда пасовать. Пройдено').click()
  await expect(card(page)).toHaveCount(1)
  await expect(card(page).getByRole('heading', { name: 'Когда пасовать' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card(page)).toBeHidden()
})

test('Т-6 у закрытого шага сказано, что пройти сначала', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await stone(page, 'Два способа подсчёта и коми. Пока закрыто').click()
  await expect(card(page)).toContainText('Сначала «Мёртвые камни в конце партии».')
  await expect(card(page).getByRole('button')).toHaveCount(0)
  await stone(page, 'Двойное атари. Пока закрыто').click()
  await expect(card(page)).toContainText('Сначала «Мёртвые камни в конце партии» и ещё 2 шага.')
})

test('Т-10 можно заглянуть в район, до которого не дошли', async ({ open }) => {
  const page = await open({ state: at('0.07'), hash: 'trail/temple' })
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Бамбуковый храм')
  await expect(main(page).getByRole('button', { name: /Следующий шаг$/ })).toHaveCount(0)
  await page.goto(page.url().replace(/#.*/, '#trail/market'))
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Старый рынок')
  await expect(stone(page, 'Лестница. Пока закрыто')).toBeVisible()
})

test('Т-12 «Следующий шаг» начинает урок, строка ведёт к ошибкам', async ({ open }) => {
  await test.step('колонка видна от 1240', async () => {
    const page = await open({ state: at('0.07', { fix: [{ lesson: '0.02', i: 1 }] }) })
    await page.setViewportSize({ width: 1366, height: 800 })
    await main(page)
      .getByRole('button', { name: /1 ошибка на повторение/ })
      .click()
    await expect(page.getByText('Захват').first()).toBeVisible()
    await expect(page).toHaveURL(/#trail$/)
    await page.keyboard.press('Escape')
  })
})

test('Т-12 главная кнопка колонки открывает урок', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await page.setViewportSize({ width: 1366, height: 800 })
  await main(page).getByRole('button', { name: 'Начать урок' }).click()
  await expect(page.getByText('Мёртвые камни в конце партии').first()).toBeVisible()
  expect(await savedIn(page)).toHaveProperty('done')
})

test('Т-13 кнопка возвращает к шагу на этой странице и из другого района', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await page.setViewportSize({ width: 820, height: 800 })
  const now = stone(page, 'Мёртвые камни в конце партии. Следующий шаг')
  await expect(now).toBeInViewport()
  const back = main(page).getByRole('button', { name: 'Мёртвые камни в конце партии', exact: true })
  await expect(back).toHaveAttribute('hidden')
  await main(page).evaluate((element) => element.scrollTo(0, 0))
  await expect(back).not.toHaveAttribute('hidden')
  await back.click()
  await expect(now).toBeInViewport()
  await expect(back).toHaveAttribute('hidden')
  await page.goto(page.url().replace(/#.*/, '#trail/market'))
  await back.click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Чайная у станции')
})

test('Т-16 новая ширина перекладывает дорогу', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await page.setViewportSize({ width: 1366, height: 800 })
  const now = stone(page, 'Мёртвые камни в конце партии. Следующий шаг')
  await expect(main(page).getByRole('button', { name: 'Начать урок' })).toBeVisible()
  const wide = (await now.boundingBox())!
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(main(page).getByRole('button', { name: 'Начать урок' })).toBeHidden()
  await expect.poll(async () => (await now.boundingBox())!.width).toBeLessThan(wide.width)
  const box = (await now.boundingBox())!
  expect(box.x).toBeGreaterThan(0)
  expect(box.x + box.width).toBeLessThan(390)
})
