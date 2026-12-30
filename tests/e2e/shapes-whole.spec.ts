// Курс «Живые и мёртвые формы» целиком: каждое занятие до конца, «Всё вместе» и повторение на другой день.
import { lifeAnswer, lifeMoves } from '@tropa/content'
import type { Point } from '@tropa/go'
import type { Page } from '@playwright/test'
import { dayOf } from '../../apps/web/src/features/course/corners/repeat.ts'
import type { Prove, Quiz, ShapeLesson } from '../../apps/web/src/features/course/shapes/lesson.ts'
import { SHAPES, WHERE } from '../../apps/web/src/features/course/shapes/lessons/index.ts'
import { lookFor, shapeMixFor, shapesFor } from '../../apps/web/src/features/course/shapes/session.ts'
import {
  type Look,
  movesOn,
  positionOf,
  statusOf,
  viewOf,
} from '../../apps/web/src/features/course/shapes/shape.ts'
import { NOW } from '../support/browser.ts'
import { main, press, tap } from '../support/corner-lesson.ts'
import { expect, test } from '../support/fixtures.ts'

const NAMES = { alive: 'Жива', dead: 'Мертва', turn: 'Решает очередь хода', ko: 'Ко' }
const TODAY = dayOf(NOW)

async function answer(page: Page, look: Quiz | Look) {
  await press(page, NAMES[statusOf(look)])
  await expect(main(page).getByRole('status')).toContainText('Верно')
  await press(page, 'Далее')
}
/** Доиграть позицию верными ходами, соперник отвечает по дереву. */
async function prove(page: Page, task: Prove) {
  const { turns } = positionOf(task)
  if (!turns) await press(page, 'Ходить не надо')
  const { x0, y0, x1 } = viewOf(task)
  for (let node: number | undefined = turns && 0; node !== undefined;) {
    const point: Point = lifeMoves(turns![node]!)[0]!
    await tap(page, movesOn(task, point), [x0, y0, x1 - x0 + 1])
    const { next, end } = lifeAnswer(turns![node]!, point)
    node = end ? undefined : next
    if (node !== undefined) await expect(main(page).getByText('Ваш ход.')).toBeVisible()
  }
  await expect(main(page).getByRole('status')).toContainText('Верно')
  await press(page, 'Далее')
}

/** Пройти занятие от разбора до последнего шага. */
async function toProblems(page: Page, lesson: ShapeLesson) {
  for (const { position, shows } of lesson.forms)
    for (const { line } of shows) {
      const { foeLine, ownLine } = positionOf({ position })
      const moves = line ? (line === 'foe' ? foeLine : ownLine).split(' ') : []
      for (const _ of moves) await press(page, 'Следующий ход')
      await press(page, 'Далее')
    }
  for (const quiz of [...lesson.pairs, ...lesson.quiz]) await answer(page, quiz)
  for (const task of lesson.prove) await prove(page, task)
  for (let k = 0; k < lesson.forms.length * 3; k++)
    await answer(page, lookFor(lesson.forms[k % lesson.forms.length]!.position, k))
  await expect(main(page).getByRole('heading', { name: 'Порешайте' })).toBeVisible()
}

for (const [i, lesson] of SHAPES.entries())
  test(`занятие ${lesson.id} проходят целиком`, async ({ open }) => {
    test.setTimeout(90_000)
    const page = await open({ hash: `drills/course/${lesson.id}` })
    await press(page, 'Жива')
    await press(page, 'Далее')
    await toProblems(page, lesson)
    await press(page, 'Далее')
    await expect(page).toHaveURL(new RegExp(SHAPES[i + 1]?.id ?? WHERE.id))
    await expect(main(page).getByRole('link', { name: 'Живые и мёртвые формы' })).toBeVisible()
  })

test('из занятия открывают задачу сборника и возвращаются на тот же шаг', async ({ open }) => {
  test.setTimeout(90_000)
  const lesson = SHAPES.find(({ id }) => id === 'second-line')!
  const page = await open({ hash: `drills/course/${lesson.id}` })
  await press(page, 'Жива')
  await press(page, 'Далее')
  await toProblems(page, lesson)
  await expect(main(page).getByRole('button', { name: 'Задача 660' })).toBeDisabled()
  await press(page, 'Задача 14')
  await expect(page.getByText('Задача 14').first()).toBeVisible()
  await page.getByRole('button', { name: 'Список' }).click()
  await expect(main(page).getByRole('heading', { name: 'Порешайте' })).toBeVisible()
})

test('«Надо ли сюда ходить» проходят целиком', async ({ open }) => {
  const page = await open({ hash: `drills/course/${WHERE.id}` })
  for (const { title } of WHERE.points) {
    await expect(main(page).getByRole('heading', { name: title })).toBeVisible()
    await press(page, 'Далее')
  }
  for (const { answer } of WHERE.boards) {
    await press(page, answer === undefined ? 'Никакой' : 'ABC'[answer]!)
    await expect(main(page).getByRole('status')).toContainText('Верно')
    await press(page, 'Далее')
  }
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Всё вместе')
})

test('«Всё вместе»: ошибка не пускает дальше, а в конце зовёт повторить', async ({ open }) => {
  test.setTimeout(90_000)
  const page = await open({ hash: 'drills/course/shapes-mix' })
  for (const [i, item] of shapeMixFor(TODAY).entries()) {
    await expect(main(page).getByText(`${i + 1} из 12`, { exact: true })).toBeVisible()
    if (item.kind === 'prove') await prove(page, item.task)
    else {
      if (!i) {
        await press(page, statusOf(item.quiz) === 'ko' ? 'Жива' : 'Ко')
        await expect(main(page).getByRole('button', { name: 'Далее' })).toBeDisabled()
      }
      await answer(page, item.quiz)
    }
  }
  await expect(main(page).getByRole('heading', { name: 'Что повторить' })).toBeVisible()
  await expect(main(page).getByRole('listitem')).toHaveCount(1)
})

test('на другой день формы спрашивают снова, вместе с углами на одной странице', async ({ open }) => {
  const read = { 'course/second-line': 1, [`recall/second-line/${TODAY - 1}/ok`]: 1 }
  const page = await open({ hash: 'drills', state: { read } })
  await expect(main(page).getByText('Ряд на второй линии')).toBeVisible()
  await main(page).getByRole('link', { name: 'Вспомнить', exact: true }).click()
  for (const item of shapesFor(['second-line'], TODAY))
    if (item.kind === 'status') await answer(page, item.quiz)
  await expect(main(page).getByText('Всё вспомнили.', { exact: false })).toBeVisible()
  await main(page).getByRole('link', { name: 'К списку занятий' }).click()
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Живые и мёртвые формы')
})
