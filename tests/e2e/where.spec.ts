// «Где ходить?»: ошибка показывает ответ белых и причину, хороший ход пускает дальше.
import { WHERE } from '../../apps/web/src/features/course/where/positions.ts'
import { main, press, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'

const WHOLE: [number, number, number] = [0, 0, 19]
const NEXT = ['where-key', 'where-big', 'where']
for (const [i, [id, list]] of Object.entries(WHERE).entries())
  test(`набор ${id} проходят целиком`, async ({ open }) => {
    const page = await open({ hash: `drills/course/${id}` })
    for (const [at, { answers }] of list.entries()) {
      await expect(main(page).getByText(`${at + 1} из 10`)).toBeVisible()
      const wrong = answers.find(({ isGood }) => !isGood)!
      const status = main(page).getByRole('status')
      await tap(page, wrong.point, WHOLE)
      await expect(status).toContainText(`${wrong.point}. Теряет примерно`)
      await expect(status).toContainText(`Соперник ответит на ${wrong.reply}.`)
      await expect(main(page).getByRole('button', { name: 'Далее' })).toBeDisabled()
      const good = answers.find(({ isGood }) => isGood)!
      await main(page)
        .getByRole('button', { name: new RegExp(`^[A-D] ${good.point}$`) })
        .click()
      await expect(status).toContainText('Лучший ход')
      if (process.env.SHOTS && at < 4) await page.screenshot({ path: `.work/where-${id}-${at}.png` })
      await press(page, 'Далее')
    }
    await expect(page).toHaveURL(new RegExp(`course/${NEXT[i]}$`))
  })
