// Черновик раздела «Знания» в «Разработке»: курсы досками и полка с книгами.
import { main } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'

const HASH = 'dev/knowledge'
const PLACES: [name: string, heading: string][] = [
  ['Первые 20 ходов', 'Первые 20 ходов'],
  ['Конец партии', 'Конец партии'],
  ['Справочник', 'Учебник'],
  ['Записки', 'Записки'],
]

test('на странице семь курсов, справочник и записки', async ({ open }) => {
  const page = await open({ hash: HASH })
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(['Курсы', 'Под рукой'])
  await expect(main(page).locator('li a')).toHaveCount(9)
})

for (const [name, heading] of PLACES)
  test(`«${name}» открывается`, async ({ open }) => {
    const page = await open({ hash: HASH })
    await main(page)
      .getByRole('link', { name: new RegExp(`^${name}`) })
      .click()
    await expect(page).not.toHaveURL(/dev\/knowledge/)
    await expect(main(page).getByRole('heading', { level: 1 }).first()).toContainText(heading)
  })

test('пройденное занятие это поставленный камень', async ({ open }) => {
  const page = await open({ hash: HASH, state: { read: { 'course/still-open': 1 } } })
  await expect(main(page).getByRole('link', { name: 'Конец партии' })).toContainText('1 из 7')
  await expect(main(page).locator('[data-done]')).toHaveCount(1)
})

test('на телефоне названия не вылезают за обложку, страница не шире экрана', async ({ open }) => {
  const page = await open({ hash: HASH })
  await page.setViewportSize({ width: 375, height: 740 })
  const wide = await main(page)
    .locator('li a b')
    .evaluateAll((names) => names.filter((name) => name.scrollWidth > name.clientWidth).length)
  expect(wide).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})
