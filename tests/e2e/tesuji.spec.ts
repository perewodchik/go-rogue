// Курс «Приёмы»: каждое занятие до конца, а ошибка возвращает позицию.
import { lifeAnswer, lifeMoves, route } from '@tropa/content'
import type { Point } from '@tropa/go'
import type { Page } from '@playwright/test'
import { dayOf } from '../../apps/web/src/features/course/corners/day.ts'
import { TESUJI_MIX } from '../../apps/web/src/features/course/tesuji/briefs.ts'
import { TESUJI } from '../../apps/web/src/features/course/tesuji/lessons/index.ts'
import { tesujiMixFor } from '../../apps/web/src/features/course/tesuji/mix.ts'
import {
  type Look,
  lookFor,
  movesOn,
  positionOf,
  viewOf,
} from '../../apps/web/src/features/course/tesuji/table.ts'
import { NOW } from '../support/browser.ts'
import { main, press, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'
import { lessonOf } from '../support/lessons.ts'
import { stepStone } from '../support/start.ts'
import { progressAt } from '../support/states.ts'
import { passStep, Table } from '../support/table.ts'

const at = (look: Look): [number, number, number] => {
  const { x0, y0, x1 } = viewOf(look)
  return [x0, y0, x1 - x0 + 1]
}
/** Пустой пункт окна подальше от верного хода. */
function farFrom(look: Look): string {
  const { black, white, turns } = positionOf(look)
  const taken = [...black.split(' '), ...white.split(' '), lifeMoves(turns[0]!)[0]!]
  const { x0, y0, x1, y1 } = viewOf(look)
  const letters = 'abcdefghijklmnopqrs'
  for (let x = x0 + 1; x < x1; x++)
    for (let y = y0 + 1; y < y1; y++) {
      const point = `${letters[x]}${letters[y]}`
      const near = [x - 1, x, x + 1].flatMap((a) =>
        [y - 1, y, y + 1].map((b) => `${letters[a]}${letters[b]}`),
      )
      if (!near.some((own) => taken.includes(own))) return point
    }
  throw new Error('В окне нет свободного места')
}
async function solve(page: Page, look: Look) {
  const { turns } = positionOf(look)
  for (let node: number | undefined = 0; node !== undefined;) {
    const point: Point = lifeMoves(turns[node]!)[0]!
    await tap(page, movesOn(look, point), at(look))
    node = lifeAnswer(turns[node]!, point).next
    if (node !== undefined) await expect(main(page).getByText('Ваш ход.')).toBeVisible()
  }
  await expect(main(page).getByRole('status')).toContainText('Верно')
}

for (const [i, { id, tricks, tasks }] of TESUJI.entries())
  test(`занятие ${id} проходят целиком`, async ({ open }) => {
    test.setTimeout(90_000)
    const page = await open({ hash: `drills/course/${id}` })
    // Мимо: соперник отвечает, и можно попробовать ещё раз.
    const first = { position: tricks[0]!.position }
    const { turns, aim } = positionOf(first)
    // У формы любой ход, кроме верного, хуже: берём пункт в углу окна.
    const wrong =
      aim === 'form'
        ? farFrom(first)
        : Object.entries(turns[0]!)
            .find(([, { good }]) => !good)![0]
            .split(' ')[0]!
    await tap(page, movesOn(first, wrong), at(first))
    await press(page, 'Попробовать ещё раз')
    await solve(page, first)
    await press(page, 'Далее')
    for (const trick of tricks) {
      for (const _ of trick.steps.slice(1)) await press(page, 'Следующий ход')
      await press(page, 'Далее')
    }
    for (const task of tasks) {
      await solve(page, { position: task.position })
      await press(page, 'Далее')
    }
    for (const [round, { position }] of [...tasks, ...tricks].entries()) {
      await solve(page, lookFor(position, round))
      await press(page, 'Далее')
    }
    await expect(page).toHaveURL(new RegExp(`course/${TESUJI[i + 1]?.id ?? TESUJI_MIX}$`))
  })

test('«Всё вместе» проходят целиком и возвращаются к списку', async ({ open }) => {
  test.setTimeout(90_000)
  const page = await open({ hash: `drills/course/${TESUJI_MIX}` })
  for (const [round, { position }] of tesujiMixFor(dayOf(NOW)).entries()) {
    await solve(page, lookFor(position, round))
    await press(page, 'Далее')
  }
  await expect(page).toHaveURL(/course\/tesuji$/)
})

const TESUJI_LINK = 'Подробнее в курсе «Приёмы»'
const ENDGAME_LINK = 'Подробнее в курсе «Конец партии»'
const LINKS: Record<string, readonly [course: string, label: string]> = {
  '3.13': ['snapback', TESUJI_LINK],
  '3.14': ['no-link', TESUJI_LINK],
  '2.33': ['last-moves', ENDGAME_LINK],
  '4.24': ['move-price', ENDGAME_LINK],
  '5.27': ['endgame-order', ENDGAME_LINK],
}
const road = route.flatMap(({ kind, id }) => (kind === 'tasks' ? [] : [id]))
for (const [id, [course, label]] of Object.entries(LINKS))
  test(`с урока ${id} ведёт дорога в курс`, async ({ open }) => {
    const page = await open({ state: progressAt(road.indexOf(id), 1, { road }), hurry: 8 })
    await stepStone(page, id).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Начать урок' }).click()
    const table = new Table(page)
    const { steps, views } = lessonOf(id)
    for (const [i, step] of steps.entries()) {
      await expect(table.sheet.getByRole('group', { name: `Шаг ${i + 1} из ${steps.length}` })).toBeVisible()
      await passStep(table, step, views[i]!)
    }
    await table.sheet.getByRole('button', { name: label }).click()
    await expect(page).toHaveURL(new RegExp(`course/${course}$`))
  })
