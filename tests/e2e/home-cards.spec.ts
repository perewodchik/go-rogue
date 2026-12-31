// Обзор профиля: строки в «Навыках» и «Последних партиях» стоят одинаково.
import type { Locator } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { progressAt } from '../support/states.ts'

const game = (id: string) => ({
  id,
  kind: 'bot',
  foe: 'goro',
  won: true,
  sum: 'Победа',
  n: 40,
  at: 1_790_000_000_000,
})
const box = async (one: Locator) => (await one.boundingBox())!

for (const width of [1680, 1280, 1100, 390])
  test(`Отступы строк в карточках одинаковы, ширина ${width}`, async ({ open }) => {
    const page = await open({ state: { ...progressAt(40, 1), games: [game('a'), game('b')] }, hash: 'me' })
    await page.setViewportSize({ width, height: 1000 })
    const cardOf = (title: string) =>
      page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    const skills = cardOf('Навыки')
    const games = cardOf('Последние партии')
    const rows = [
      { card: skills, row: skills.getByRole('button', { name: /Открыто тем/ }).last() },
      { card: games, row: games.locator('li').last().locator('> *') },
    ]
    const gaps: number[] = []
    for (const { card, row } of rows) {
      await row.scrollIntoViewIfNeeded()
      const [outer, inner] = [await box(card), await box(row)]
      const title = await box(card.getByRole('heading'))
      const left = inner.x - outer.x
      const right = outer.x + outer.width - inner.x - inner.width
      const low = outer.y + outer.height - inner.y - inner.height
      expect(Math.abs(left - right)).toBeLessThan(1)
      gaps.push(left)
      // Карточки в паре одного роста: низ проверяем у той, что выше.
      expect(low).toBeGreaterThan(left - 1)
      const text = await box(row.locator('> *').first())
      expect(Math.abs(text.x - title.x)).toBeLessThan(1)
    }
    expect(gaps[0]).toBeCloseTo(gaps[1]!, 0)
    const lowest = await Promise.all(
      rows.map(async ({ card, row }) => {
        const [outer, inner] = [await box(card), await box(row)]
        return outer.y + outer.height - inner.y - inner.height
      }),
    )
    expect(Math.min(...lowest)).toBeCloseTo(gaps[0]!, 0)
    await rows[0]!.row.hover()
    if (process.env['SHOT']) await page.screenshot({ path: `.work/shots/cards-${width}.png`, fullPage: true })
  })
