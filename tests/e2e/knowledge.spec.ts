// Раздел «Знания»: книги на полке и курсы.
import { main } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'

const HASH = 'book'
const PLACES: [name: string, heading: string][] = [
  ['Первые 20 ходов', 'Первые 20 ходов'],
  ['Конец партии', 'Конец партии'],
  ['Справочник', 'Справочник'],
  ['Записки', 'Записки'],
]

test('на странице семь курсов, справочник и записки', async ({ open }) => {
  const page = await open({ hash: HASH })
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(['Курсы'])
  await expect(main(page).locator('li a')).toHaveCount(9)
  await expect(main(page).getByRole('region', { name: 'Книги' }).getByRole('link')).toHaveCount(2)
})

for (const [name, heading] of PLACES)
  test(`«${name}» открывается`, async ({ open }) => {
    const page = await open({ hash: HASH })
    await main(page)
      .getByRole('link', { name: new RegExp(`^${name}`) })
      .click()
    await expect(page).not.toHaveURL(/#book$/)
    await expect(main(page).getByRole('heading', { level: 1 }).first()).toContainText(heading)
  })

test('пройденное занятие это поставленный камень', async ({ open }) => {
  const page = await open({ hash: HASH, state: { read: { 'course/still-open': 1 } } })
  await expect(main(page).getByRole('link', { name: 'Конец партии' })).toContainText('1 из 7')
  await expect(main(page).locator('[data-done]')).toHaveCount(1)
})

test.describe('на телефоне', () => {
  // Телефон настоящий: полоса прокрутки у него места не занимает.
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  for (const lang of ['ru', 'en', 'zh'])
    test(`названия не вылезают за обложку, страница не шире экрана, ${lang}`, async ({ open }) => {
      const page = await open({ hash: HASH, lang })
      await expect(main(page).locator('li a')).toHaveCount(9)
      const wide = await main(page)
        .locator('li a b')
        .evaluateAll((names) => names.filter((name) => name.scrollWidth > name.clientWidth).length)
      expect(wide).toBe(0)
      expect(await main(page).evaluate((page) => page.scrollWidth)).toBe(375)
    })
})
