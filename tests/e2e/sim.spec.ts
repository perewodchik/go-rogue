// Симуляция партии в «Разработке»: раскладка на всех окнах, ход в два шага, просьбы и настройки.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { boxOf } from '../support/phone.ts'

const SIZES = {
  'маленький телефон': [320, 568],
  'телефон в браузере': [390, 664],
  телефон: [390, 844],
  'узкий и высокий': [344, 882],
  'телефон на боку': [844, 390],
  'раскрытый телефон': [768, 820],
  'планшет стоя': [820, 1180],
  'планшет лёжа': [1180, 820],
  '13 дюймов стоя': [1032, 1376],
  '13 дюймов лёжа': [1376, 1032],
  квадрат: [1000, 1000],
  ноутбук: [1366, 768],
  монитор: [1920, 1080],
  'широкий монитор': [2560, 1080],
} as const

const board = (page: Page) => page.locator('[data-scene] canvas').last().locator('..')
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
/** Нажимает на пункт доски 19×19: столбец и строка от левого верхнего угла. */
async function tap(page: Page, x: number, y: number): Promise<void> {
  const { x: left, y: top, width } = await boxOf(board(page))
  const at = (line: number) => width * (0.052 + (line * 0.896) / 18)
  await page.mouse.click(left + at(x), top + at(y))
}

/** Что вылезло за окно, легло на доску или соседа, обрезано или прокручивается. */
const flaws = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = []
    const stage = document.querySelector('[data-stage]')!
    const wood = [...stage.querySelectorAll('[data-scene] canvas')].at(-1)!.parentElement!
    const seat = wood.getBoundingClientRect()
    const parts = [...stage.querySelectorAll<HTMLElement>('[data-part]')]
    const hits = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
    const boxes = parts.map((part) => part.getBoundingClientRect())
    for (const [i, box] of boxes.entries()) {
      const name = parts[i]!.innerText.slice(0, 30)
      if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight)
        found.push(`за окном: ${name}`)
      if (hits(box, seat)) found.push(`на доске: ${name}`)
      if (boxes.some((other, j) => j > i && hits(box, other))) found.push(`на соседе: ${name}`)
    }
    for (const part of parts)
      for (const inner of [part, ...part.querySelectorAll<HTMLElement>('*')]) {
        // Счётчик сообщений нарочно висит на углу кнопки.
        if (inner.matches('button:has(> b)')) continue
        if (inner.closest('svg, ol') || inner.tagName === 'IMG' || inner.querySelector('img')) continue
        const { overflowX } = getComputedStyle(inner)
        const isWide = inner.scrollWidth > inner.clientWidth + 1 && inner.clientWidth > 0
        if (isWide && !(inner.tagName === 'SMALL' && overflowX === 'hidden'))
          found.push(`не помещается в ширину: ${inner.innerText}`)
        if (inner.scrollHeight > inner.clientHeight + 3 && inner.clientHeight > 0)
          found.push(`не помещается в высоту: ${inner.innerText}`)
      }
    return found
  })

for (const [name, [width, height]] of Object.entries(SIZES))
  test(`${name}, ${width}×${height}: ничего не налезает и не обрезано`, async ({ open }) => {
    const page = await open({ hash: 'dev/match' })
    await page.setViewportSize({ width, height })
    // Со стрелками теснее всего.
    await page.evaluate(() =>
      localStorage.setItem('tropa.sim.v3', JSON.stringify({ arrows: true, confirm: true })),
    )
    for (const mode of ['play', 'ogs', 'fox']) {
      await page.evaluate((to) => (location.hash = to), `dev/match/${mode}`)
      await expect(button(page, 'Пас')).toBeVisible()
      await expect.poll(() => flaws(page), { message: mode }).toEqual([])
      const { width: side } = await boxOf(board(page))
      expect(side, 'доска не мелкая').toBeGreaterThan(Math.min(width, height) * 0.62)
      await button(page, 'Выйти').click()
    }
  })

test('на планшете доска одной величины стоя и лёжа', async ({ open }) => {
  const page = await open({ hash: 'dev/match/ogs' })
  const sideAt = async (width: number, height: number) => {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(200)
    return (await boxOf(board(page))).width
  }
  for (const [short, long] of [
    [1032, 1376],
    [820, 1180],
    [744, 1133],
  ] as const)
    expect(Math.abs((await sideAt(short, long)) - (await sideAt(long, short)))).toBeLessThan(short * 0.02)
})

test('ход подтверждают кнопкой и на компьютере, а подтверждение можно выключить', async ({ open }) => {
  const page = await open({ hash: 'dev/match/ogs' })
  await expect(button(page, 'Выберите пункт')).toBeDisabled()
  await tap(page, 6, 6)
  await expect(page.getByText('Ход 15 ·')).toBeVisible()
  // Прицел ждёт, где бы ни была мышь, и переезжает по щелчку.
  await tap(page, 7, 6)
  await button(page, 'Поставить H13').click()
  await expect(page.getByText('Ход 17 ·')).toBeVisible({ timeout: 15_000 })

  await button(page, 'Настройки').click()
  await page.getByText('Подтверждать ход кнопкой').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Закрыть' }).click()
  await expect(button(page, 'Выберите пункт')).toHaveCount(0)
  await tap(page, 11, 11)
  await expect(page.getByText('Ход 19 ·')).toBeVisible({ timeout: 15_000 })
})

test('стрелки двигают прицел, на занятый пункт поставить нельзя', async ({ open }) => {
  const page = await open({ hash: 'dev/match/ogs' })
  await button(page, 'Настройки').click()
  await page.getByText('Стрелки для прицела').click()
  await page.keyboard.press('Escape')
  await tap(page, 10, 9)
  await expect(button(page, 'Поставить L10')).toBeEnabled()
  await button(page, 'Влево').click()
  await expect(button(page, 'K10: сюда нельзя')).toBeDisabled()
  await button(page, 'Вверх').click()
  await expect(button(page, 'Поставить K11')).toBeEnabled()
  await page.locator('[role="application"]').focus()
  await page.keyboard.press('ArrowUp')
  await expect(button(page, 'Поставить K12')).toBeEnabled()
})

test('Fox: ничья, возврат хода, подсчёт до итога', async ({ open }) => {
  const page = await open({ hash: 'dev/match/fox', hurry: 4 })
  await button(page, 'Ничья').click()
  await expect(page.getByText('Предложили ничью')).toBeVisible()
  await expect(page.getByText('отказался от ничьей')).toBeVisible()
  await button(page, 'Назад').click()
  await expect(page.getByText('Ход 13 ·')).toBeVisible()
  await button(page, 'Счёт').click()
  await expect(page.getByRole('heading', { name: 'Считаем вместе' })).toBeVisible()
  await expect(page.getByRole('row', { name: /星阵小狐/ })).toBeVisible()
  await button(page, 'Всё верно').click()
  await expect(page.getByRole('heading', { name: /Победа|Не в этот раз|Ничья/ })).toBeVisible()
  await expect(page.getByText('Новая записка')).toHaveCount(0)
})

test('в настройках всё помещается, и доска меняется, не закрывая их', async ({ open }) => {
  const page = await open({ hash: 'dev/match/play' })
  const drawer = page.getByRole('dialog', { name: 'Настройки' })
  await button(page, 'Настройки').click()
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [844, 390],
    [820, 1180],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height })
    for (const tab of ['Стол', 'Доска', 'Камни', 'Игра']) {
      await drawer.getByRole('tab', { name: tab }).click()
      const extra = await drawer.evaluate((it) => it.scrollHeight - it.clientHeight)
      expect(extra, `${tab} ${width}×${height}`).toBeLessThanOrEqual(1)
    }
  }
  await drawer.getByRole('radio', { name: '13×13' }).click()
  await expect(page.getByText('· 13×13 ·')).toBeVisible()
  await expect(drawer).toBeVisible()
})
