// Телефон: хвостик замечаний у правого края.
import { expect, test } from '../support/fixtures.ts'
import { FeedbackForm } from '../support/feedback.ts'

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })

test('хвостик водят вверх и вниз, место помнится, нажатие открывает форму', async ({ open }) => {
  const page = await open({ hash: 'drills' })
  const { opener, form } = new FeedbackForm(page)
  const box = async () => (await opener.boundingBox())!
  const before = await box()
  expect(before.x + before.width).toBe(375)
  const [x, y] = [before.x + 12, before.y + 32]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - 120, { steps: 4 })
  await page.mouse.up()
  await expect(form).toBeHidden()
  // Новое место встаёт со следующим кадром.
  await expect.poll(async () => Math.abs((await box()).y - before.y + 120)).toBeLessThan(2)
  const moved = (await box()).y
  await page.reload()
  await expect(opener).toBeVisible()
  expect(Math.abs((await box()).y - moved)).toBeLessThan(2)
  await opener.tap()
  await expect(form).toBeVisible()
  await expect(opener).toHaveCount(0)
})

test('за столом хвостик не закрывает крайнюю линию доски 19×19', async ({ open }) => {
  const page = await open({ hash: 'dev/match/ogs' })
  const tail = (await new FeedbackForm(page).opener.boundingBox())!
  const board = (await page.getByRole('application').boundingBox())!
  expect(tail.width).toBe(10)
  expect(tail.y).toBeGreaterThan(Math.min(board.y + board.width, 600))
})
