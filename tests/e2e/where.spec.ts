// «Где ходить?»: ошибка показывает ответ белых и причину и закрывает остальные ходы.
// Хороший ход пускает дальше.
import { WHERE } from '../../apps/web/src/features/course/where/positions.ts'
import { main, press, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'

const WHOLE: [number, number, number] = [0, 0, 19]
const NEXT = ['where-key', 'where-big', 'where']
for (const [i, [id, list]] of Object.entries(WHERE).entries())
  test(`набор ${id} проходят целиком`, async ({ open }) => {
    const page = await open({ hash: `drills/course/${id}` })
    for (const [at, { answers }] of list.entries()) {
      await expect(main(page).getByRole('img', { name: `${at + 1} из 10`, exact: true })).toBeVisible()
      const wrong = answers.find(({ isGood }) => !isGood)!
      const status = main(page).getByRole('status')
      await tap(page, wrong.point, WHOLE)
      await expect(status).toContainText(`${wrong.point}. Теряет примерно`)
      await expect(status).toContainText(`Соперник ответит на ${wrong.reply}.`)
      await expect(main(page).getByRole('button', { name: 'Далее' })).toBeDisabled()
      const good = answers.find(({ isGood }) => isGood)!
      const option = main(page).getByRole('button', { name: new RegExp(`^[A-D] ${good.point}$`) })
      // Пока не нажали «Попробовать ещё раз», другой ход не выбрать ни кнопкой, ни на доске.
      await expect(option).toBeDisabled()
      await option.click({ force: true })
      await tap(page, good.point, WHOLE)
      await expect(status).toContainText(`${wrong.point}. Теряет примерно`)
      if (process.env.SHOTS && !at) await page.screenshot({ path: `.work/shots/miss-${id}.png` })
      await press(page, 'Попробовать ещё раз')
      await expect(status).toHaveCount(0)
      await expect(main(page).getByRole('button', { name: 'Попробовать ещё раз' })).toHaveCount(0)
      await option.click()
      await expect(status).toContainText('Лучший ход')
      if (process.env.SHOTS && at < 4) await page.screenshot({ path: `.work/where-${id}-${at}.png` })
      await press(page, 'Далее')
    }
    await expect(page).toHaveURL(new RegExp(`course/${NEXT[i]}$`))
  })

test.describe('на телефоне', () => {
  // Телефон настоящий: полоса прокрутки у него места не занимает.
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })
  test('варианты и «Попробовать ещё раз» стоят в одну строку', async ({ open }) => {
    const page = await open({ hash: 'drills/course/where-key' })
    const { answers } = WHERE['where-key']![0]!
    const wrong = answers.find(({ isGood }) => !isGood)!
    await main(page)
      .getByRole('button', { name: new RegExp(`^[A-D] ${wrong.point}$`) })
      .click()
    const all = main(page).getByRole('group', { name: 'Варианты ответа' }).getByRole('button')
    await expect(all).toHaveCount(answers.length + 1)
    const tops = await all.evaluateAll((list) => list.map((one) => Math.round(one.getBoundingClientRect().y)))
    if (process.env.SHOTS) await page.screenshot({ path: '.work/shots/miss-phone.png' })
    expect(new Set(tops).size).toBe(1)
  })
})
