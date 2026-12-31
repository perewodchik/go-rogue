// Курс «Атака и защита»: каждое занятие проходят целиком, ошибка объясняется и возвращается в конце.
import { ATTACK } from '../../apps/web/src/features/course/attack/lessons/index.ts'
import {
  positionOf,
  turned,
  turnFor,
  type Position,
} from '../../apps/web/src/features/course/attack/table.ts'
import { main, press, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'
import type { Page } from '@playwright/test'

const WHOLE: [number, number, number] = [0, 0, 19]
const choose = (page: Page, point: string) =>
  main(page)
    .getByRole('button', { name: new RegExp(`^[A-G] ${point}$`) })
    .click()
const best = ({ answers }: Position) => answers.find(({ isGood, best }) => isGood && !best)!
const wrong = ({ answers }: Position) => answers.find(({ isGood }) => !isGood)!

for (const [i, { id, ideas, places }] of ATTACK.entries())
  test(`занятие ${id} проходят целиком`, async ({ open }) => {
    const page = await open({ hash: `drills/course/${id}` })
    const status = main(page).getByRole('status')
    if (ideas.length) {
      const first = positionOf(ideas[0]!.position)
      await tap(page, wrong(first).point, WHOLE)
      await expect(status).toContainText(`${wrong(first).point}. `)
      await expect(main(page).getByRole('button', { name: 'Далее' })).toBeDisabled()
      await press(page, 'Попробовать ещё раз')
      await choose(page, best(first).point)
      await expect(status).toContainText(ideas[0]!.why)
      await press(page, 'Далее')
      for (const { steps } of ideas) {
        for (const words of steps.slice(1)) {
          await main(page).getByRole('button', { name: 'Следующий ход' }).click()
          await expect(status).toContainText(words)
        }
        await press(page, 'Далее')
      }
      for (const { position, why } of places) {
        await tap(page, best(positionOf(position)).point, WHOLE)
        await expect(status).toContainText(why)
        await press(page, 'Далее')
      }
    }
    // Первую решаем с ошибкой: она вернётся последней.
    const list = [...places, ...ideas]
    for (const [round, { position }] of [...list, list[0]!].entries()) {
      const own = turned(positionOf(position), turnFor(round))
      if (!round) {
        await choose(page, wrong(own).point)
        await press(page, 'Попробовать ещё раз')
      }
      await choose(page, best(own).point)
      await press(page, 'Далее')
    }
    await expect(page).toHaveURL(new RegExp(`course/${ATTACK[i + 1]?.id ?? 'attack'}$`))
  })
