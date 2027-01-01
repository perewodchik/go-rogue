// Курс «Конец партии»: каждое занятие проходят целиком, ошибка объясняется и возвращается в конце.
import { dayOf } from '../../apps/web/src/features/course/corners/day.ts'
import { ENDGAME } from '../../apps/web/src/features/course/endgame/lessons/index.ts'
import { endgameMixFor } from '../../apps/web/src/features/course/endgame/mix.ts'
import { pricesAround } from '../../apps/web/src/features/course/endgame/prices.ts'
import {
  type Look,
  lookFor,
  type Position,
  positionOf,
} from '../../apps/web/src/features/course/endgame/table.ts'
import { NOW } from '../support/browser.ts'
import { main, press, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'
import type { Page } from '@playwright/test'

/** Доска 9×9 целиком: left, top, сколько линий. */
const WHOLE: [number, number, number] = [0, 10, 9]
const status = (page: Page) => main(page).getByRole('status')
const button = (page: Page, name: string | RegExp) => main(page).getByRole('button', { name, exact: true })

/** Ответить неверно там, где можно ошибиться и попробовать снова. */
async function miss(page: Page, { ask, options, price, sente, tree }: Position) {
  if (ask === 'choose') {
    await button(page, new RegExp(`^[A-Z] ${options!.find(({ loss }) => loss)!.point}$`)).click()
    await expect(status(page)).toContainText('Потеря')
    await press(page, 'Попробовать ещё раз')
  }
  if (ask === 'price') {
    await button(page, String(pricesAround(price!.gap).find((value) => value !== price!.gap))).click()
    await expect(status(page)).toContainText(/Больше|Меньше/)
  }
  if (ask === 'sente') {
    await button(page, sente!.isSente ? 'Нет, это готэ' : 'Да, это сэнтэ').click()
    await expect(status(page)).toContainText('Нет.')
  }
  if (ask === 'play') {
    await tap(page, tree![0]!.bad[0]![0], WHOLE)
    await expect(status(page)).toContainText('Потеря')
    await press(page, 'Попробовать ещё раз')
  }
}
async function solve(page: Page, { ask, options, price, sente, tree }: Position, isMissed = false) {
  if (ask === 'choose')
    await button(page, new RegExp(`^[A-Z] ${options!.find(({ loss }) => !loss)!.point}$`)).click()
  if (ask === 'price') {
    await button(page, String(price!.gap)).click()
    await expect(status(page)).toContainText('Верно')
    await press(page, 'Первыми белые')
    await expect(status(page)).toContainText('По территории')
  }
  if (ask === 'sente' && !isMissed) {
    await button(page, sente!.isSente ? 'Да, это сэнтэ' : 'Нет, это готэ').click()
    await expect(status(page)).toContainText('Верно')
  }
  if (ask === 'play')
    for (let at: number | null = 0; at !== null;) {
      const [point, , next]: readonly [string, string, number | null] = tree![at]!.good[0]!
      await expect(main(page).getByText(/^(Ваш ход\.|Возьмите всё|Соперник спасовал)/)).toBeVisible()
      await tap(page, point, WHOLE)
      at = next
    }
  await press(page, 'Далее')
}
/** Позиции на повёрнутой доске. Первую решаем с ошибкой: она вернётся последней. */
async function solveTurned(page: Page, names: string[]) {
  const looks: Look[] = [...names, names[0]!].map((name, round) => lookFor(name, round))
  for (const [round, look] of looks.entries()) {
    const own = positionOf(look)
    if (!round) await miss(page, own)
    await solve(page, own, !round)
  }
}

for (const [i, { id, ideas, tasks }] of ENDGAME.entries())
  test(`занятие ${id} проходят целиком`, async ({ open }) => {
    test.setTimeout(90_000)
    const page = await open({ hash: `drills/course/${id}` })
    const first = positionOf({ position: ideas[0]!.position })
    await miss(page, first)
    await solve(page, first, true)
    for (const { steps } of ideas) {
      for (const words of steps.slice(1)) {
        await button(page, 'Следующий ход').click()
        await expect(status(page)).toContainText(words)
      }
      await press(page, 'Далее')
    }
    for (const { position } of tasks) await solve(page, positionOf({ position }))
    await solveTurned(
      page,
      tasks.map(({ position }) => position),
    )
    await expect(page).toHaveURL(new RegExp(`course/${ENDGAME[i + 1]?.id ?? 'endgame-mix'}$`))
  })

test('занятие «Всё вместе» проходят целиком', async ({ open }) => {
  test.setTimeout(90_000)
  const page = await open({ hash: 'drills/course/endgame-mix' })
  await solveTurned(
    page,
    endgameMixFor(dayOf(NOW)).map(({ position }) => position),
  )
  await expect(page).toHaveURL(/course\/endgame$/)
})
