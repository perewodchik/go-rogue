// Что слышно: считаем ноты, которые страница отдаёт браузеру.
import type { Page } from '@playwright/test'
import { openGame } from '../support/bot.ts'
import { expect, test } from '../support/fixtures.ts'
import { finished, OPEN, RESUME, stateWith } from '../support/matches.ts'
import { Table } from '../support/table.ts'

const CHIME = [392, 494, 587, 784]
/** Стук доски складывается из пяти отзвуков, каждая нота из трёх. */
const KNOCK = 5

async function listen(page: Page): Promise<() => Promise<number[]>> {
  await page.addInitScript(() => {
    const heard: number[] = []
    Object.assign(window, { heard })
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      heard.push(Math.round(this.frequency.value))
      start.call(this, when)
    }
  })
  return () => page.evaluate(() => (window as unknown as { heard: number[] }).heard.splice(0))
}
async function sit(page: Page): Promise<Table> {
  await page.getByRole('button', { name: RESUME }).first().dispatchEvent('click')
  const table = new Table(page)
  await expect(table.button('Пас')).toBeEnabled()
  return table
}

for (const { sound, knocks } of [
  { sound: true, knocks: 2 },
  { sound: false, knocks: 0 },
])
  test(`Д-5 стук камней ${sound ? 'включён' : 'выключен'}`, async ({ page, open }) => {
    const heard = await listen(page)
    const state = stateWith(OPEN.nao1)
    await open({ state: { ...state, set: { sound } }, hurry: 8 })
    const table = await sit(page)
    await heard()
    await table.tap('hh')
    await expect.poll(async () => (await openGame(page, 'nao1'))?.log.length, { timeout: 15_000 }).toBe(10)
    await expect(table.sheet.getByText('ваш ход')).toBeVisible()
    expect(await heard()).toHaveLength(knocks * KNOCK)
  })

for (const won of [true, false])
  test(`Д-10 ${won ? 'четыре ноты после победы' : 'после поражения тихо'}`, async ({ page, open }) => {
    const heard = await listen(page)
    await open({ state: stateWith(finished(won)), hurry: 8 })
    const table = await sit(page)
    await heard()
    await table.button('Пас').click()
    await table.button(/Верно|Посчитать|Всё верно|Согласен/).click()
    await expect(table.sheet.getByRole('heading', { name: won ? 'Победа' : 'Не в этот раз' })).toBeVisible()
    const tones = await heard()
    expect(CHIME.filter((tone) => tones.includes(tone))).toEqual(won ? CHIME : [])
  })
