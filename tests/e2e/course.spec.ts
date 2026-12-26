// Курс «Первые 20 ходов» в «Задачах»: оглавление, занятие, отметка о прохождении.
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'

const LESSONS = 6

test('курс открывают из «Задач», занятие засчитано после последней позиции', async ({ open }) => {
  const page = await open({ hash: 'drills' })
  const main = page.getByRole('main')
  await expect(main.getByText('Пройдено занятий: 0 из 6')).toBeVisible()
  await main.getByRole('link', { name: 'Начать курс' }).click()
  await expect(page).toHaveURL(/drills\/course$/)
  await expect(main.getByRole('listitem')).toHaveCount(LESSONS)

  await main.getByRole('link', { name: 'Занятие 1', exact: true }).click()
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Пустые углы')
  const next = main.getByRole('button', { name: 'Дальше', exact: true })
  const answer = main.getByRole('button', { name: 'Пойти на A' })
  await answer.click()
  expect((await savedIn(page))['read'] ?? {}).not.toHaveProperty(['course/corners'])
  await next.click()
  await answer.click()
  await expect(main.getByRole('button', { name: 'Начать заново' })).toBeVisible()
  await expect.poll(async () => (await savedIn(page))['read']).toHaveProperty(['course/corners'])

  await main.getByRole('link', { name: 'Занятие 2', exact: true }).click()
  await expect(page).toHaveURL(/drills\/course\/approach$/)
  await main.getByRole('link', { name: 'Первые 20 ходов' }).click()
  await page.reload()
  await expect(main.getByRole('img', { name: 'Пройдено' })).toHaveCount(1)
  await main.getByRole('link', { name: 'Задачи', exact: true }).click()
  await expect(main.getByText('Пройдено занятий: 1 из 6')).toBeVisible()
  await expect(main.getByRole('link', { name: 'Продолжить курс' })).toHaveAttribute('href', /approach$/)
})

for (const [width, height] of [
  [1366, 768],
  [390, 844],
] as const)
  test(`курс помещается в окно ${width}×${height}`, async ({ open, page }) => {
    await page.setViewportSize({ width, height })
    await open({ hash: 'drills' })
    for (const hash of ['drills', 'drills/course', 'drills/course/urgent', 'drills/course/growth']) {
      await page.evaluate((hash) => void (location.hash = hash), hash)
      await expect(page.getByRole('main').getByRole('heading').first()).toBeVisible()
      const extra = await page.evaluate(() => {
        const main = document.querySelector('main')!
        return main.scrollWidth - main.clientWidth
      })
      expect(extra, hash).toBe(0)
    }
  })

for (const lang of ['en', 'zh'])
  test(`все занятия курса переведены на ${lang} вместе с ответами`, async ({ open }) => {
    const page = await open({ hash: 'drills/course', lang })
    const main = page.getByRole('main')
    for (const id of ['corners', 'approach', 'urgent', 'growth', 'leaving', 'game']) {
      await page.evaluate((id) => void (location.hash = `drills/course/${id}`), id)
      await expect(page).toHaveURL(new RegExp(`${id}$`))
      const answers = main.getByRole('button', { name: /^[ABC](?![a-z])/ })
      for (const at of [0, 1, 2]) {
        await answers.nth(at).click()
        expect((await main.innerText()).match(/[^\n]*[а-яё]{2}[^\n]*/gi), `${id}, ответ ${at}`).toBeNull()
      }
    }
  })
