// Книга: разворот без прокрутки, выбор в оглавлении, статьи и сравнения, дорога на тропу.
import type { Locator, Page } from '@playwright/test'
import { notes } from '../../packages/content/src/index.ts'
import { findTheme } from '../../packages/ui/src/themes/index.ts'
import { ALL_NOTES, edge, EMPTY, onLast, READER } from '../support/book.ts'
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

test('Замечания 11 и 48: номера на одной линии, стрелки посередине краёв, полосы внизу нет', async ({
  open,
}) => {
  const page = await open({ hash: 'book/manual/atari', state: READER })
  await page.setViewportSize(FULL)
  const left = await middle(main(page).locator('[data-number]').first())
  const right = await middle(main(page).locator('[data-number]').last())
  expect(Math.abs(left - right)).toBeLessThan(1)
  const leaf = (await main(page).locator('[data-leaves]').boundingBox())!
  for (const [to, side] of [
    ['back', leaf.x],
    ['onward', leaf.x + leaf.width],
  ] as const) {
    const box = (await edge(page, to).boundingBox())!
    expect(Math.abs(box.x + box.width / 2 - side), to).toBeLessThan(2)
    expect(Math.abs(box.y + box.height / 2 - leaf.y - leaf.height / 2), to).toBeLessThan(2)
  }
  await expect(link(page, /^Следующая страница/)).toHaveCount(0)
  await expect(main(page).getByRole('navigation')).toHaveCount(0)
})

test('Замечание 31: у книги книжные страницы, справа от оглавления вступление', async ({ open }) => {
  const page = await open({ hash: 'book/manual/c1', state: READER })
  await page.setViewportSize(FULL)
  const { width, height } = (await main(page).locator('[data-page]').first().boundingBox())!
  expect(width / height).toBeGreaterThan(0.7)
  expect(width / height).toBeLessThan(0.8)
  await expect(main(page).getByRole('article')).toContainText('ходят по очереди')
  await link(page, /^Ко за две минуты/).click()
  await expect(title(page, 'Ко за две минуты')).toBeVisible()
})

test('Замечание 12: на телефоне строка открывает страницу сразу', async ({ open }) => {
  const page = await open({ hash: 'book/manual/c1', state: READER })
  await page.setViewportSize(PHONE)
  await link(page, /^Ко за две минуты/).click()
  await expect(page).toHaveURL(/#book\/manual\/ko$/)
})

const number = (page: Page) => main(page).locator('[data-number]').first()

test('Замечания 15 и 31: глава листается разворотами, прочитана на последнем', async ({ open }) => {
  const page = await open({ hash: 'book/manual/breath', state: EMPTY })
  await page.setViewportSize(FULL)
  const heading = main(page).getByRole('heading', { level: 2 })
  await expect(heading.getByText('Где камень дышит')).toBeInViewport()
  await expect(button(page, 'Дальше')).toBeVisible()
  expect(await read(page)).toEqual([])
  const first = Number(await number(page).innerText())
  await button(page, 'Дальше').click()
  await expect(number(page)).toHaveText(`${first + 2}`)
  await expect(heading.getByText('Где камень дышит')).not.toBeInViewport()
  await onLast(page)
  await expect(heading.getByText('Попробовать')).toBeInViewport()
  expect(await read(page)).toEqual(['manual/breath'])
})

for (const [lang, size] of [
  ['ru', FULL],
  ['en', { width: 1440, height: 900 }],
  ['zh', { width: 1366, height: 768 }],
] as const)
  test(`Замечание 31: в главе ничего не вылезает за страницу, ${lang}`, async ({ open }) => {
    const page = await open({ hash: 'book/manual/breath', state: READER, lang })
    await page.setViewportSize(size)
    for (const id of ['breath', 'atari', 'worth', 'wall', 'ahead', 'r-before', 'r-capture', 'r-loss']) {
      await page.goto(page.url().replace(/#.*/, `#book/manual/${id}`))
      await expect
        .poll(
          () =>
            main(page)
              .locator('[data-flow]')
              .evaluate((flow) => {
                const low = flow.getBoundingClientRect().bottom
                return Math.max(
                  ...[...flow.children].map((node) => node.getBoundingClientRect().bottom - low),
                )
              }),
          id,
        )
        .toBeLessThan(12)
    }
  })

test('Замечание 40: страницу листают за уголок', async ({ open }) => {
  const page = await open({ hash: 'book/manual/side', state: READER })
  await page.setViewportSize(FULL)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const corner = (to: string) => main(page).locator(`[data-corner=${to}]`)
  const pull = async (by: number) => {
    const { x, y } = (await corner('onward').boundingBox())!
    await page.mouse.move(x + 30, y + 30)
    await page.mouse.down()
    await page.mouse.move(x + 30 + by, y, { steps: 6 })
    await expect(main(page).locator('[data-flip]')).toHaveCount(1)
    await page.mouse.up()
    await expect(main(page).locator('[data-flip]')).toHaveCount(0)
  }
  const first = await number(page).innerText()
  await pull(-60)
  await expect(number(page)).toHaveText(first)
  await pull(-700)
  await expect(number(page)).toHaveText(`${Number(first) + 2}`)
  await corner('back').click()
  await expect(number(page)).toHaveText(first)
  await expect(main(page).locator('[data-flip]')).toHaveCount(0)
  await corner('back').click()
  await expect(page).toHaveURL(/#book\/manual\/c2$/)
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

test('Замечание 31: вопросы сравнения стоят подзаголовками, у каждого ответа своя доска', async ({
  open,
}) => {
  const page = await open({ hash: 'book/manual/side', state: EMPTY })
  await page.setViewportSize(PHONE)
  const heading = (name: string) => main(page).getByRole('heading', { name, exact: true })
  await expect(heading('У края')).toBeVisible()
  await expect(heading('Не так')).toHaveCount(2)
  await expect(main(page).getByRole('img', { name: /К краю|К центру/ })).toHaveCount(2)
  const bar = main(page).getByRole('group', { name: 'Ходы на доске' }).first()
  await bar.getByRole('button', { name: 'Ход вперёд' }).click()
  await expect(bar).toContainText('Ход 1 из 5')
})

test('Замечание 22: «На тропу» возвращает на то же место и пропадает вне книги', async ({ open }) => {
  const page = await open({ hash: 'trail/tea', state: progressAt(12, 1) })
  const back = link(page, 'На тропу')
  const top = () => main(page).evaluate((node) => Math.round(node.scrollTop))
  /** Не там, куда тропа смотрит сама: у текущего шага. */
  const openPage = async (place: number) => {
    // Догрузился шрифт, и тропа раскладывается заново: листаем, когда она успокоилась (находка 48).
    await page.waitForLoadState('networkidle')
    await expect.poll(top).toBeGreaterThan(0)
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
    // Каждая записка на четырёх ширинах: с каждой главой их больше.
    test.slow()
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

test('Телефон: в книге меню снизу нет, а дорога назад всегда сверху', async ({ open }) => {
  const page = await open({ hash: 'book/manual/side', state: ALL_NOTES })
  await page.setViewportSize(PHONE)
  const menu = page.getByRole('navigation', { name: 'Разделы' })
  await expect(menu).toBeHidden()
  await main(page).evaluate((node) => node.scrollTo(0, 900))
  await expect.poll(async () => (await link(page, 'Оглавление').boundingBox())!.y).toBeLessThan(20)
  const next = link(page, 'Следующая страница')
  await expect(next).not.toBeInViewport()
  await main(page).evaluate((node) => node.scrollTo(0, node.scrollHeight))
  await expect(next).toBeInViewport({ ratio: 1 })
  await expect(main(page).getByText('Рядом:')).toHaveCount(0)
  await link(page, 'Оглавление').click()
  await expect(link(page, 'Оглавление')).toHaveCount(0)
  await expect(menu).toBeHidden()
  await link(page, 'Полка').click()
  await expect(menu).toBeVisible()
  await page.evaluate(() => (location.hash = 'book/notes/1'))
  await expect(menu).toBeHidden()
  await page.setViewportSize(FULL)
  await expect(menu).toBeVisible()
})

test('Строка с часами на айфоне цвета страницы под ней', async ({ open }) => {
  const page = await open({ hash: 'book/manual/side', state: ALL_NOTES })
  await page.setViewportSize(PHONE)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] })
  await page.evaluate(() => {
    const strips: string[] = ((window as never as { strips: string[] }).strips = [])
    new MutationObserver((records) => {
      for (const { addedNodes } of records)
        for (const node of addedNodes) if (node instanceof HTMLElement) strips.push(node.style.background)
    }).observe(document.body, { childList: true })
  })
  const shown = () => page.locator('meta[name=theme-color]').getAttribute('content')
  expect(await shown()).toBe(findTheme('tea').colors.ground)
  await page.evaluate(() => (location.hash = 'trail/school'))
  await expect(main(page).locator('[data-land]')).toBeVisible()
  await main(page).evaluate((node) => node.scrollTo(0, 0))
  await expect.poll(shown).toBe(findTheme('school').colors.sky)
  await main(page).evaluate((node) => node.scrollTo(0, 2000))
  await expect.poll(shown).toBe(findTheme('school').colors.ground)
  // iOS смотрит не на theme-color, а на полосу, которая появилась и сразу исчезла.
  const strips = await page.evaluate(() => (window as never as { strips: string[] }).strips.length)
  expect(strips).toBeGreaterThan(1)
  await expect(page.locator('body > div[style*="z-index: 99"]')).toHaveCount(0)
})
