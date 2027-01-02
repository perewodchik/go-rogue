// Оболочка: адреса, вкладки, сюжет, пропуск сцены.
import { expect, test } from '../support/fixtures.ts'
import { readGolden } from '../support/golden.ts'
import { STATES } from '../support/states.ts'

interface RouteSample {
  hash: string
  after: string
  heading: string
}
const state = STATES[5]!.state
/** Вход теперь на своей странице, а не в карточке обзора. Без сервера на ней пояснение. */
const MOVED: Record<string, string> = { 'me/login': 'Аккаунт', studio: 'Мастерская' }
/** Партия собрана на одном столе, записки все на одной странице, пока не открыта своя. */
const NOW: [RegExp, string][] = [
  [/^(play|g)\b/, 'Партия'],
  [/^book\/notes\b/, 'Записки'],
  [/^book\/?$/, 'Знания'],
]
/** Мастерская переехала в аккаунт. */
const placeOf = (after: string) => (after === '#studio' ? '#me/studio' : after)

for (const { hash, after, heading: old } of readGolden<RouteSample[]>('routes')) {
  const heading = MOVED[hash] ?? NOW.find(([start]) => start.test(hash))?.[1] ?? old
  test(`О-4 О-5 адрес «${hash}» открывает «${heading}»`, async ({ open }) => {
    const page = await open({ state, hash })
    await expect(page.getByRole('main').locator('h1, h2').first()).toHaveText(heading)
    await expect.poll(() => new URL(page.url()).hash).toBe(placeOf(after))
  })
}

test('О-1 О-4 вкладки меняют адрес, «Назад» и «Вперёд» работают', async ({ open }) => {
  const page = await open({ state })
  const tabs = page.getByRole('navigation')
  for (const [name, hash] of [
    ['Знания', '#book'],
    ['Практика', '#drills'],
    ['Партия', '#play'],
    ['Тропа', '#trail'],
  ] as const) {
    await tabs.getByRole('button', { name }).click()
    await expect(page).toHaveURL(new RegExp(`${hash}$`))
  }
  // Прототип затирал предыдущую вкладку тропой, находка 31.
  await page.goBack()
  await expect(page).toHaveURL(/#play$/)
  await page.goBack()
  await expect(page).toHaveURL(/#drills$/)
  await page.goForward()
  await expect(page).toHaveURL(/#play$/)
})

test('О-1 курс открыт: в меню отмечены «Знания», а сборник остаётся в «Практике»', async ({ open }) => {
  const page = await open({ state, hash: 'drills/course/joseki' })
  const here = page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current=page]')
  await expect(here).toHaveText('Знания')
  await page.evaluate(() => (location.hash = 'drills/life'))
  await expect(here).toHaveText('Практика')
})

test('С-2 С-3 первая сцена спрашивает уровень и отмечает шаги', async ({ open }) => {
  const page = await open({ state: STATES[0]!.state })
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Подойти' }).click()
  const more = page.getByRole('button', { name: /^(Дальше|В путь)$/ })
  const already = page.getByRole('button', { name: /уже играю/i })
  while (!(await already.isVisible())) await more.click()
  await already.click()
  await expect(async () => {
    if (await more.isVisible()) await more.click()
    await expect(more).toBeHidden({ timeout: 300 })
  }).toPass()
  const answers = page.locator('button:visible')
  expect(await answers.count()).toBeGreaterThan(3)
})

test('С-4 сцену можно пропустить, шаг засчитан', async ({ open }) => {
  const page = await open({ state: STATES[0]!.state })
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').getByRole('button', { name: 'Подойти' }).click()
  await page.getByRole('button', { name: 'Пропустить' }).click()
  await expect(page.getByRole('button', { name: /Доска, ходы и дыхания\. Следующий шаг/ })).toBeVisible()
})

test('О-7 рамка фокуса видна при движении клавишами и не видна при щелчке', async ({ open }) => {
  const page = await open({ state, hash: 'drills' })
  const outline = () => page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)
  await page.keyboard.press('Tab')
  expect(await outline()).toBe('solid')
  await page.getByRole('navigation').getByRole('button', { name: 'Практика' }).click()
  await page.keyboard.up('Shift')
  expect(await outline()).toBe('none')
})

test('Телефон: вкладка под пальцем не меняет размер, подпись не выделяется', async ({ open }) => {
  const page = await open({ hash: 'drills' })
  await page.setViewportSize({ width: 390, height: 844 })
  const tabs = page.getByRole('navigation', { name: 'Разделы' })
  for (const name of ['Практика', 'Знания']) {
    const tab = tabs.getByRole('button', { name })
    const paint = () => tab.evaluate((node) => getComputedStyle(node).backgroundColor)
    await page.mouse.move(195, 300)
    const calm = { box: (await tab.boundingBox())!, color: await paint() }
    expect(calm.box.y + calm.box.height).toBeLessThanOrEqual(844)
    await page.mouse.move(calm.box.x + 20, calm.box.y + 20)
    await page.mouse.down()
    await expect.poll(paint).not.toBe(calm.color)
    expect(await tab.boundingBox()).toEqual(calm.box)
    expect(await tab.evaluate((node) => getComputedStyle(node).userSelect)).toBe('none')
    await page.mouse.move(195, 300)
    await page.mouse.up()
  }
})
