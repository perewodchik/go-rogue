// Вкладка «Разработка»: кто её видит, адреса инструментов, каталог дизайн-системы на всех окнах.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'

const PAGES = [
  'Цвет',
  'Текст',
  'Форма',
  'Движение и слои',
  'Кнопки и поля',
  'Карточки и реплики',
  'Значки и лица',
  'Доска и сцены',
]
const title = (page: Page) => page.getByRole('main').getByRole('heading', { level: 1 })
const entry = (page: Page) =>
  page.getByRole('navigation', { name: 'Разделы' }).getByRole('button', { name: 'Разработка' })
const cloth = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.querySelector('nav')!).getPropertyValue('--cloth').trim())

test('полотно видит только разработчик: с ?debug=0 нет ни его, ни адреса', async ({ open, site }) => {
  const page = await open()
  await entry(page).click()
  await expect(page).toHaveURL(/#dev$/)
  await expect(title(page)).toHaveText('Цвет')
  await expect(entry(page)).toHaveAttribute('aria-current', 'page')

  await page.goto(`${site}?debug=0#dev`)
  await expect(page.getByRole('button', { name: 'Книга' })).toBeVisible()
  await expect(entry(page)).toHaveCount(0)
  await expect(page.getByRole('tab', { name: 'Дизайн' })).toHaveCount(0)
})

test('у инструмента и страницы каталога свой адрес, старый адрес турнира ведёт на новый', async ({
  open,
}) => {
  const page = await open({ hash: 'play/bots' })
  await expect(page.getByRole('tab', { name: 'Боты' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('tab', { name: 'Дизайн' }).click()
  await page.getByRole('navigation', { name: 'Страницы каталога' }).getByText('Форма').click()
  await expect(page).toHaveURL(/#dev\/design\/shape$/)
  await page.reload()
  await expect(title(page)).toHaveText('Форма')
})

test('район красит всё приложение, пока открыт каталог', async ({ open }) => {
  const page = await open({ hash: 'dev' })
  const before = await cloth(page)
  await page.getByRole('radiogroup', { name: 'Район' }).getByRole('radio', { name: 'Салон' }).click()
  await expect.poll(() => cloth(page)).not.toBe(before)
  await page.getByRole('navigation', { name: 'Страницы каталога' }).getByText('Текст').click()
  await expect(page.getByRole('radio', { name: 'Салон' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Книга' }).click()
  await expect.poll(() => cloth(page)).toBe(before)
})

test('общая схема из мастерской: меню одно во всех главах, а земля у каждой своя', async ({ open }) => {
  const page = await open({ hash: 'me/studio' })
  const color = (name: string) =>
    page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), name)
  await page.getByText('Цвета приложения').click()
  await page
    .getByRole('radiogroup', { name: 'Цвета приложения' })
    .getByRole('radio', { name: 'Общая' })
    .click()
  const seen: string[][] = []
  for (const place of ['tea', 'port', 'school']) {
    await page.evaluate((place) => (location.hash = `trail/${place}`), place)
    await expect(page.locator(`[data-theme=${place}]`).first()).toBeAttached()
    await page.waitForTimeout(900)
    seen.push([await color('--cloth'), await color('--accent'), await color('--ground')])
  }
  expect(new Set(seen.map(([cloth, accent]) => `${cloth} ${accent}`)).size).toBe(1)
  expect(new Set(seen.map(([, , ground]) => ground)).size).toBe(3)
})

test('состояния кнопок взяты из настоящих стилей и не остаются после каталога', async ({ open }) => {
  const page = await open({ hash: 'dev/design/controls' })
  const cell = (row: string, column: number) =>
    page
      .getByRole('row', { name: new RegExp(`^${row}`) })
      .locator('td')
      .nth(column)
      .locator('button')
  const look = (row: string, column: number, property: string) =>
    cell(row, column).evaluate((button, name) => getComputedStyle(button).getPropertyValue(name), property)
  const [calm, hover, press, focus] = [0, 1, 2, 3]
  expect(await look('secondary', hover!, 'background-color')).not.toBe(
    await look('secondary', calm!, 'background-color'),
  )
  expect(await look('primary', press!, 'box-shadow')).not.toBe(await look('primary', calm!, 'box-shadow'))
  // У главной кнопки рамка нарисована тенью, у остальных это обычный контур.
  expect(await look('primary', focus!, 'box-shadow')).not.toBe(await look('primary', calm!, 'box-shadow'))
  expect(await look('secondary', focus!, 'outline-style')).toBe('solid')
  expect(await look('secondary', calm!, 'outline-style')).toBe('none')
  await page.getByRole('navigation', { name: 'Страницы каталога' }).getByText('Цвет').click()
  await expect(title(page)).toHaveText('Цвет')
  expect(await page.evaluate(() => document.adoptedStyleSheets.length)).toBe(0)
})

test('нажатие на краску кладёт переменную в буфер', async ({ open, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const page = await open({ hash: 'dev/design/color' })
  await page.getByTitle('Скопировать var(--cloth2)').click()
  await expect(page.getByRole('status')).toHaveText('скопировано')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('var(--cloth2)')
})

test('камни доезжают до края дорожки, каждый за своё время', async ({ open }) => {
  const page = await open({ hash: 'dev/design/motion' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('radio', { name: 'В 5 раз медленнее' }).click()
  const gaps = () =>
    page.locator('main li div > i').evaluateAll((runners) =>
      runners.map((runner) => {
        const track = runner.parentElement!.getBoundingClientRect()
        return Math.round(track.right - runner.firstElementChild!.getBoundingClientRect().right)
      }),
    )
  await page.getByRole('button', { name: 'Пустить камни' }).click()
  // Быстрый уже на месте, медленный ещё в пути.
  await expect.poll(async () => (await gaps())[0]).toBe(4)
  expect((await gaps()).at(-1)).toBeGreaterThan(20)
  await expect.poll(async () => (await gaps()).at(-1)).toBe(4)
})

for (const [width, height] of [
  [1920, 1080],
  [1366, 768],
  [1071, 800],
  [820, 1180],
  [390, 844],
] as const)
  test(`каталог помещается в окно ${width}×${height}`, async ({ open, page }) => {
    await page.setViewportSize({ width, height })
    await open({ hash: 'dev' })
    for (const name of PAGES) {
      await page.getByRole('navigation', { name: 'Страницы каталога' }).getByText(name).click()
      await expect(title(page)).toHaveText(name)
      const extra = await page.evaluate(() => {
        const main = document.querySelector('main')!
        return main.scrollWidth - main.clientWidth
      })
      expect(extra, `страница «${name}» не шире окна`).toBe(0)
    }
  })
