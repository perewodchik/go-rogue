// Партия по ссылке глазами проверки: как завести двоих за одну доску.
import { expect, type Browser, type Page } from '@playwright/test'
import { closeOgs, keepFonts, prepare } from './browser.ts'
import { Table } from './table.ts'

export async function visitor(browser: Browser, url: string): Promise<Page> {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ru-RU' })
  await keepFonts(context)
  await closeOgs(context)
  const page = await context.newPage()
  await prepare(page, { lang: 'ru' })
  await page.goto(url)
  return page
}

/** Хозяин играет чёрными. Возвращает ссылку. */
export async function invite(host: Page, name: string): Promise<string> {
  await host.getByRole('radio', { name: 'Чёрные' }).click()
  await host.getByLabel('Имя').fill(name)
  await host.getByRole('button', { name: 'Создать ссылку' }).click()
  await expect(host.getByRole('heading', { name: 'Ждём друга' })).toBeVisible()
  return (await host.getByText(/[#/]g\//).innerText()).trim()
}

export async function sit(guest: Page, name: string): Promise<void> {
  await expect(guest.getByText('Вы играете белыми')).toBeVisible()
  await guest.getByLabel('Как вас называть').fill(name)
  await new Table(guest).button('Сесть за доску').click()
  await expect(new Table(guest).button('Пас')).toBeVisible()
}
