// Симуляция партии: оформление, ночь, строка с часами и чат на телефоне.
import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'
import { boxOf } from '../support/phone.ts'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

test('оформление на одной вкладке, каждый раздел сворачивается', async ({ open }) => {
  const page = await open({ hash: 'dev/match/fox' })
  const drawer = page.getByRole('dialog', { name: 'Настройки' })
  await button(page, 'Настройки').click()
  await drawer.getByRole('tab', { name: 'Вид' }).click()
  for (const name of ['Стол', 'Доска', 'Камни'])
    await expect(drawer.getByRole('radiogroup', { name })).toBeVisible()
  await drawer.getByRole('button', { name: 'Доска' }).click()
  await expect(drawer.getByRole('radiogroup', { name: 'Доска' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await button(page, 'Настройки').click()
  await expect(drawer.getByRole('radiogroup', { name: 'Камни' })).toBeVisible()
  await expect(drawer.getByRole('radiogroup', { name: 'Доска' })).toHaveCount(0)
})

test('строка с часами цвета верхнего листа, а после партии снова цвета страницы', async ({ open }) => {
  const page = await open({ hash: 'dev/match' })
  await page.setViewportSize({ width: 390, height: 844 })
  const bar = () => page.locator('meta[name=theme-color]').getAttribute('content')
  await page.evaluate(() => (location.hash = 'dev/match/fox'))
  await expect(button(page, /^Пас$/)).toBeVisible()
  const paper = await page.evaluate(() => {
    const pen = document.createElement('canvas').getContext('2d')!
    pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper')
    return pen.fillStyle
  })
  await expect.poll(async () => (await bar())?.toLowerCase()).toBe(paper)
  await button(page, 'Выйти').click()
  await expect.poll(bar).not.toBe(paper)
})

test('чат: готовая фраза уходит сразу, над клавиатурой видно всё', async ({ open }) => {
  const page = await open({ hash: 'dev/match/fox' })
  await page.setViewportSize({ width: 390, height: 844 })
  await button(page, /^Чат/).click()
  const drawer = page.getByRole('dialog', { name: /Чат/ })
  await drawer.getByRole('button', { name: 'Удачи!' }).click()
  await expect(drawer.getByRole('listitem').filter({ hasText: 'Удачи!' })).toBeVisible()
  // Айфон: клавиатура забрала низ, а страницу сдвинуло вверх.
  await page.evaluate(() => {
    Object.defineProperty(visualViewport, 'height', { configurable: true, value: 410 })
    Object.defineProperty(visualViewport, 'offsetTop', { configurable: true, value: 300 })
    visualViewport!.dispatchEvent(new Event('resize'))
  })
  for (const part of [
    drawer.getByRole('heading'),
    drawer.getByRole('listitem').last(),
    drawer.getByRole('button', { name: 'Привет!' }),
    drawer.getByRole('textbox'),
  ]) {
    const { y, height } = await boxOf(part)
    expect(y).toBeGreaterThanOrEqual(300)
    expect(y + height).toBeLessThanOrEqual(710)
  }
})

test('тёмная тема: по настройке телефона, по выбору и обратно', async ({ open }) => {
  const page = await open({ hash: 'dev/match/fox' })
  await page.setViewportSize({ width: 390, height: 844 })
  const stage = page.locator('[data-stage]')
  const bar = () => page.locator('meta[name=theme-color]').getAttribute('content')
  const sheet = () =>
    stage
      .locator('[data-part]')
      .first()
      .evaluate((it) => getComputedStyle(it).backgroundColor)
  await expect(stage).not.toHaveAttribute('data-tone', 'dark')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(stage).toHaveAttribute('data-tone', 'dark')
  await expect.poll(sheet).toBe('rgb(34, 38, 51)')
  await expect.poll(bar).toBe('#222633')

  await button(page, 'Настройки').click()
  await page.getByRole('tab', { name: 'Вид' }).click()
  await page.getByRole('radio', { name: 'Нет' }).click()
  await expect(stage).not.toHaveAttribute('data-tone', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('radio', { name: 'Да', exact: true }).click()
  await expect(stage).toHaveAttribute('data-tone', 'dark')
})
