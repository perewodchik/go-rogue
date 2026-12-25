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
  // Пока дорога перекладывается, камня на миг может не быть.
  const settled = async (isRight: (width: number) => boolean) => {
    let box: Awaited<ReturnType<typeof now.boundingBox>> = null
    await expect.poll(async () => isRight((box = await now.boundingBox())?.width ?? NaN)).toBe(true)
    return box!
  }
  const wide = await settled((width) => width > 0)
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(main(page).getByRole('button', { name: 'Начать урок' })).toBeHidden()
  const box = await settled((width) => width < wide.width)
  expect(box.x).toBeGreaterThan(0)
  expect(box.x + box.width).toBeLessThan(390)
})

test('Т-8 ворота закрыты до подписи босса, потом открыты', async ({ open }) => {
  const page = await open({ state: at('goro') })
  await main(page).getByRole('button', { name: 'Заглянуть вперёд' }).hover()
  await expect(
    main(page).getByText('Ворота открывает подпись. Её ставит Горо, нужны две победы.'),
  ).toBeVisible()
})

test('Т-8 с подписью ворота открыты, у последнего района ворот нет', async ({ open }) => {
  const page = await open({ state: at('st-market'), hash: 'trail/tea' })
  await expect(main(page).getByText('Подпись получена, ворота открыты.')).toBeVisible()
  await page.goto(page.url().replace(/#.*/, '#trail/salon'))
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Столичный салон')
  await expect(main(page).getByText('Дальше по дороге')).toHaveCount(0)
})

test('Т-9 сквозь ворота вперёд, назад и через несколько районов', async ({ open }) => {
  const page = await open({ state: at('0.07') })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 820, height: 800 })
  const title = main(page).getByRole('heading', { level: 1 })
  await main(page).getByRole('button', { name: 'Заглянуть вперёд' }).click()
  await expect(main(page)).toHaveJSProperty('inert', true)
  await expect(page).toHaveURL(/#trail\/market$/)
  await expect(title).toHaveText('Старый рынок')
  await expect(main(page)).toHaveJSProperty('inert', false)
  expect(await main(page).evaluate((element) => element.scrollTop)).toBe(0)

  await title.getByRole('button').click()
  await main(page)
    .getByRole('dialog')
    .getByRole('button', { name: /^Чайная у станции/ })
    .click()
  await expect(title).toHaveText('Чайная у станции')
  await expect(main(page)).toHaveJSProperty('inert', false)
  await expect(main(page).getByRole('button', { name: 'Заглянуть вперёд' })).toBeInViewport()

  await page.setViewportSize({ width: 1600, height: 800 })
  // Окно стало шире: тропа разложится заново, и справа появится следующий шаг.
  await expect(main(page).getByText('Следующий шаг', { exact: true })).toBeVisible()
  await title.getByRole('button').click()
  await main(page).getByRole('dialog').getByRole('button', { name: /^Порт/ }).click()
  await expect(title).toHaveText('Порт')
  await expect(main(page)).toHaveJSProperty('inert', false)
})

test('Т-14 на пройденный шаг ложится камень, взгляд у следующего', async ({ open }) => {
  const page = await open({ state: at('st-arrive') })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await stone(page, 'Последняя станция. Следующий шаг').click()
  await card(page).getByRole('button', { name: 'Подойти' }).click()
  // Анимация короткая, поэтому не ловим её, а записываем, у каких кнопок она началась.
  await page.evaluate(() => {
    const seen: string[] = ((window as unknown as { landed: string[] }).landed = [])
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...how) {
      seen.push(this.getAttribute('aria-label') ?? '')
      return animate.apply(this, how)
    }
  })
  await page.getByRole('button', { name: 'Пропустить' }).click()
  const laid = stone(page, 'Последняя станция. Пройдено')
  await expect(laid).toBeVisible()
  const landed = () => page.evaluate(() => (window as unknown as { landed: string[] }).landed)
  await expect.poll(landed).toContainEqual(expect.stringMatching(/^Последняя станция\. Пройдено/))
  await expect(stone(page, 'Доска, ходы и дыхания. Следующий шаг')).toBeInViewport()
})
