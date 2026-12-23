// Общая подготовка сценариев. TROPA_APP=old гоняет их на прототипе, TROPA_APP=new на новой сборке.
import { test as base, type Page } from '@playwright/test'
import { serveApp } from './app.ts'
import { closeOgs, keepFonts, NOW, prepare, type Setup } from './browser.ts'

interface OpenOptions extends Setup {
  hash?: string
}
export type Open = (options?: OpenOptions) => Promise<Page>

export const test = base.extend<{ open: Open }, { site: string }>({
  site: [
    async ({}, use) => {
      const site = await serveApp()
      await use(site.url)
      site.close()
    },
    { scope: 'worker' },
  ],
  open: async ({ page, context, site }, use) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await keepFonts(context)
    await closeOgs(context)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await use(async ({ hash = '', lang = 'ru', ...setup } = {}) => {
      await page.clock.setFixedTime(NOW)
      await prepare(page, { lang, ...setup })
      await page.goto(`${site}${hash && '#'}${hash}`)
      await page.getByRole('main').waitFor()
      return page
    })
    base.expect(errors, 'на странице не было ошибок').toEqual([])
  },
})
export { expect } from '@playwright/test'
