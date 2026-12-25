// Книга: разворот без прокрутки, выбор в оглавлении, статьи и сравнения, дорога на тропу.
import type { Locator, Page } from '@playwright/test'
import { notes } from '../../packages/content/src/index.ts'
import { ALL_NOTES, EMPTY, READER } from '../support/book.ts'
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'
import { progressAt } from '../support/states.ts'

const FULL = { width: 1920, height: 911 }
const PHONE = { width: 390, height: 844 }
const main = (page: Page) => page.getByRole('main')
const link = (page: Page, name: string | RegExp) => main(page).getByRole('link', { name })
const button = (page: Page, name: string) => main(page).getByRole('button', { name, exact: true })
const title = (page: Page, name: string) => main(page).getByRole('heading', { level: 1, name })
const read = async (page: Page) => Object.keys((await savedIn(page))['read'] ?? {})
const spill = (page: Page) => main(page).evaluate((node) => node.scrollHeight - node.clientHeight)
const middle = async (node: Locator) => {
  const { y, height } = (await node.boundingBox())!
  return y + height / 2
}

test('Замечание 10: на 1920×911 разворот помещается целиком', async ({ open }) => {
  const page = await open({ hash: 'book/manual/atari', state: READER })
  await page.setViewportSize(FULL)
  for (const id of ['atari', 'ladder', 'breath', 'side', 'r-before', 'c1', 'c2']) {
    await page.goto(page.url().replace(/#.*/, `#book/manual/${id}`))
    await expect.poll(() => spill(page), id).toBe(0)
  }
})

test('Замечания 9 и 11: полоса во всю доску, номера и кнопка на одной линии', async ({ open }) => {
  const page = await open({ hash: 'book/manual/atari', state: READER })
  await page.setViewportSize(FULL)
  const board = (await main(page).getByRole('img').first().boundingBox())!
  const bar = (await main(page).getByRole('group', { name: 'Ходы на доске' }).boundingBox())!
  expect(Math.abs(bar.width - board.width)).toBeLessThan(board.width * 0.08)
  const left = await middle(main(page).getByText('6', { exact: true }).last())
  const right = await middle(main(page).getByText('7', { exact: true }).last())
  expect(Math.abs(left - right)).toBeLessThan(1)
  expect(Math.abs(bar.y + bar.height / 2 - left)).toBeLessThan(3)
  expect(Math.abs((await middle(button(page, 'Дальше'))) - left)).toBeLessThan(3)
})

test('Замечание 12: строка оглавления выбирает страницу, второе нажатие открывает', async ({ open }) => {
  const page = await open({ hash: 'book/manual/c1', state: READER })
  const shown = main(page).getByRole('article')
  await link(page, /^Ко за две минуты/).click()
  await expect(page).toHaveURL(/#book\/manual\/c1$/)
  await expect(shown.getByRole('heading', { name: 'Ко за две минуты' })).toBeVisible()
  await link(page, /^Зачем нужны/).click()
  await expect(shown.getByRole('heading', { name: 'Зачем нужны два глаза' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#book\/manual\/eyes$/)
})

test('Замечание 12: на телефоне строка открывает страницу сразу', async ({ open }) => {
  const page = await open({ hash: 'book/manual/c1', state: READER })
  await page.setViewportSize(PHONE)
  await link(page, /^Ко за две минуты/).click()
  await expect(page).toHaveURL(/#book\/manual\/ko$/)
})

test('Замечание 15: статья листается разворотами, прочитана на последнем', async ({ open }) => {
  const page = await open({ hash: 'book/manual/breath', state: EMPTY })
  await page.setViewportSize(FULL)
  const heading = main(page).getByRole('heading', { level: 2 })
  await expect(heading.getByText('Где камень дышит')).toBeInViewport()
  await expect(link(page, /^Следующая страница/)).toHaveCount(0)
  expect(await read(page)).toEqual([])
  await page.keyboard.press('ArrowRight')
  await expect(main(page).getByText('2 из 3', { exact: true })).toBeVisible()
  await expect(heading.getByText('Где камень дышит')).not.toBeInViewport()
  await button(page, 'Дальше').click()
  await expect(heading.getByText('Попробовать')).toBeInViewport()
  await expect(link(page, /^Следующая страница/)).toBeVisible()
  expect(await read(page)).toEqual(['manual/breath'])
  await button(page, 'Назад').click()
  await expect(main(page).getByText('2 из 3', { exact: true })).toBeVisible()
})

test('Замечание 15: на телефоне статья идёт лентой, прочитана в конце', async ({ open }) => {
  const page = await open({ hash: 'book/manual/seki', state: EMPTY })
  await page.setViewportSize(PHONE)
  await page.reload()
  await expect(title(page, 'Сэки')).toBeVisible()
  expect(await read(page)).toEqual([])
  await main(page).evaluate((node) => node.scrollTo(0, node.scrollHeight))
  await expect.poll(() => read(page)).toEqual(['manual/seki'])
})

test('Замечание 15: сравнение показывает верную и неверную доски рядом', async ({ open }) => {
  const page = await open({ hash: 'book/manual/side', state: EMPTY })
  await page.setViewportSize(FULL)
  await button(page, 'У края').click()
  const good = (await main(page).getByRole('img', { name: 'К краю: пойман' }).boundingBox())!
  const bad = (await main(page).getByRole('img', { name: 'К центру: ушёл' }).boundingBox())!
  expect(good.x + good.width).toBeLessThan(bad.x)
  expect(Math.abs(good.width - bad.width)).toBeLessThan(1)
  await expect(main(page).getByText('Не так', { exact: true })).toBeVisible()
  expect(await read(page)).toEqual([])
  await button(page, 'Дальше').click()
  await expect(button(page, 'В центре')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => read(page)).toEqual(['manual/side'])
  await button(page, 'Дальше').click()
  await expect(link(page, /^Следующая страница/)).toBeVisible()
})

test('Замечание 22: «На тропу» возвращает на то же место и пропадает вне книги', async ({ open }) => {
  const page = await open({ hash: 'trail/tea', state: progressAt(12, 1) })
  const back = link(page, 'На тропу')
  const top = () => main(page).evaluate((node) => Math.round(node.scrollTop))
  /** Не там, куда тропа смотрит сама: у текущего шага. */
  const openPage = async (place: number) => {
    await main(page).getByRole('button', { name: 'Захват. Пройдено' }).first().click()
    await main(page).evaluate((node, y) => node.scrollTo(0, y), place)
    await expect.poll(top).toBe(place)
    // Место запоминается по событию прокрутки, а оно приходит со следующим кадром.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await button(page, 'Страница учебника').dispatchEvent('click')
    await expect(back).toBeVisible()
  }
  await openPage(333)
  await link(page, 'Оглавление').click()
  await expect(back).toBeVisible()
  await back.click()
  await expect(page).toHaveURL(/#trail\/tea$/)
  await expect.poll(top).toBe(333)
  await openPage(200)
  const menu = page.getByRole('navigation', { name: 'Разделы' })
  await menu.getByRole('button', { name: 'Задачи' }).click()
  await menu.getByRole('button', { name: 'Книга' }).click()
  await expect(main(page).getByRole('link').first()).toBeVisible()
  await expect(back).toHaveCount(0)
})

for (const lang of ['ru', 'en', 'zh'] as const)
  test(`Соседние записки подписаны в одну строку, ${lang}`, async ({ open }) => {
    const page = await open({ hash: 'book/notes/1', state: ALL_NOTES, lang })
    for (const width of [1920, 1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 911 })
      for (let at = 1; at <= notes.length; at++) {
        await page.evaluate((hash) => (location.hash = hash), `book/notes/${at}`)
        const tall = await main(page)
          .locator('footer a span')
          .evaluateAll((spans) =>
            spans
              .filter((span) => span.clientHeight > 1.7 * parseFloat(getComputedStyle(span).fontSize))
              .map((span) => span.textContent),
          )
        expect(tall, `${width}, записка ${at}`).toEqual([])
      }
    }
  })
