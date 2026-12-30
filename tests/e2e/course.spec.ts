// Курс «Первые 20 ходов» в «Практике»: оглавление, занятие, отметка о прохождении.
import { expect, test } from '../support/fixtures.ts'
import { savedIn } from '../support/start.ts'

const LESSONS = 6

test('карточка курса нажимается целиком и ведёт к списку занятий', async ({ open }) => {
  const page = await open({ hash: 'drills' })
  const main = page.getByRole('main')
  for (const [title, hash] of [
    ['Первые 20 ходов', /drills\/course$/],
    ['Углы', /drills\/course\/joseki$/],
  ] as const) {
    const card = main.getByRole('listitem').filter({ has: page.getByRole('button', { name: title }) })
    await card.click({ position: { x: 40, y: 60 } })
    await expect(page).toHaveURL(hash)
    await page.goBack()
  }
})

test('курс открывают из «Практики», занятие засчитано после последней позиции', async ({ open }) => {
  const page = await open({ hash: 'drills' })
  const main = page.getByRole('main')
  await expect(main.getByText('Пройдено занятий: 0 из 6')).toBeVisible()
  // Курсов на полке несколько, у каждого своя кнопка.
  await main.getByRole('link', { name: 'Начать курс' }).first().click()
  await expect(page).toHaveURL(/drills\/course$/)
  await expect(main.getByRole('listitem')).toHaveCount(LESSONS)

  await main.getByRole('link', { name: /Пустые углы/ }).click()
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
  await main.getByRole('link', { name: 'Практика', exact: true }).click()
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

// Замечание 56 просило на телефоне одни номера. Потом хозяин выбрал путь, где слова видны сразу.
test('на телефоне слова всех занятий видны сразу, а кнопка лежит у меню под большим пальцем', async ({
  open,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ hash: 'drills/course' })
  const main = page.getByRole('main')
  const rows = main.getByRole('listitem')
  await expect(rows).toHaveCount(LESSONS)
  for (const row of await rows.all()) await expect(row.getByRole('link')).toHaveText(/\d\S.+\./)
  const button = main.getByRole('link', { name: 'Начать курс' })
  const bar = (await page.getByRole('navigation').first().boundingBox())!
  const place = async () => {
    const { y, height } = (await button.boundingBox())!
    return bar.y - y - height
  }
  expect(await place()).toBeGreaterThan(0)
  expect(await place()).toBeLessThan(40)
  // Последнюю строку страницы кнопка не закрывает.
  const source = main.getByRole('button', { name: 'Откуда данные' })
  await source.scrollIntoViewIfNeeded()
  const last = (await source.boundingBox())!
  expect(last.y + last.height).toBeLessThanOrEqual((await button.boundingBox())!.y)
  await rows.nth(2).getByRole('link').click()
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Что срочно')
})

test('на телефоне источники спрятаны в подсказку, она не меняет высоту страницы', async ({ open, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ hash: 'drills/course' })
  const main = page.getByRole('main')
  const tip = main.getByText('KataGo')
  const button = main.getByRole('button', { name: 'Откуда данные' })
  const height = () => main.evaluate((one) => one.scrollHeight)
  await expect(tip).toBeHidden()
  const before = await height()
  await button.click()
  await expect(tip).toBeInViewport({ ratio: 1 })
  expect(await height()).toBe(before)
  await page.keyboard.press('Escape')
  await expect(tip).toBeHidden()
  await button.click()
  await expect(tip).toBeVisible()
  await main.getByRole('heading', { level: 1 }).dispatchEvent('pointerdown')
  await expect(tip).toBeHidden()
  await expect(page).toHaveURL(/drills\/course$/)
})

test('у занятия названы статьи, на которые оно опирается', async ({ open, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open({ hash: 'drills/course/urgent' })
  const main = page.getByRole('main')
  const article = main.getByRole('link', { name: '3-3 Point Invasion' })
  await expect(article).toBeHidden()
  await main.getByRole('button', { name: 'Статьи к занятию' }).click()
  await expect(article).toHaveAttribute('href', 'https://senseis.xmp.net/?33PointInvasion')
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
