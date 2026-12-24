// Замечание со снимком: node tests/capture/feedback.ts <old|new> [ширина].
// Снимки лежат в .work/shots/feedback-old и feedback-new, сравнивает их tests/tools/compare.ts.
import { mkdirSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { closeOgs, keepFonts, NOW, openBrowser, prepare } from '../support/browser.ts'
import { answerNote, FeedbackForm } from '../support/feedback.ts'
import { startServer } from '../support/server.ts'
import { SIZES } from '../support/sizes.ts'
import { progressAt } from '../support/states.ts'
import { Table } from '../support/table.ts'

type Shoot = (name: string) => Promise<void>

/** Пишет, снимает, помечает, отправляет и смотрит список. */
async function walk(page: Page, data: string, shoot: Shoot): Promise<void> {
  const feedback = new FeedbackForm(page)
  await shoot('button')
  await feedback.opener.click()
  await shoot('empty')
  await page.keyboard.type('Подпись под доской слишком мелкая. На моём экране её почти не видно.')
  await feedback.shoot()
  await shoot('shot')
  await feedback.circle(0.4, 0.4)
  await feedback.circle(0.7, 0.6, 0.05)
  await shoot('marks')
  await feedback.button('Крупнее').click()
  await page.getByRole('dialog', { name: 'Снимок страницы' }).waitFor()
  await shoot('big')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+Enter')
  await page.getByText('Записано, №').waitFor()
  const [no] = (await page.getByText('Записано, №').innerText()).match(/\d+/)!
  await shoot('toast')
  answerNote(data, Number(no), 'Сделали крупнее')
  await feedback.opener.click()
  await page.keyboard.type('Второе замечание без снимка')
  await page.keyboard.press('Control+Enter')
  await page.getByText('Записано, №').waitFor()
  await page.route('**/api/feedback', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.continue(),
  )
  await feedback.opener.click()
  await page.keyboard.type('Третье пока не ушло')
  await page.keyboard.press('Control+Enter')
  await page.getByText('Записано. Отправим чуть позже.').waitFor()
  await feedback.opener.click()
  await feedback.form.getByRole('radio', { name: 'Мои замечания' }).click()
  await feedback.form.getByText('сделано').waitFor()
  await shoot('mine')
  await feedback.button('Закрыть').click()
}
async function atTable(page: Page, shoot: Shoot): Promise<void> {
  await page.evaluate(() => void (location.hash = 'trail'))
  await page
    .getByRole('button', { name: /Следующий шаг/ })
    .first()
    .click()
  await page.getByRole('dialog').first().getByRole('button').first().click()
  await new Table(page).sheet.waitFor()
  await shoot('table')
  const feedback = new FeedbackForm(page)
  await page.keyboard.press('F2')
  await feedback.shoot()
  await feedback.button('Крупнее').click()
  await shoot('table-big')
}

async function main(which: 'old' | 'new', filter: string): Promise<void> {
  const folder = `.work/shots/feedback-${which}`
  mkdirSync(folder, { recursive: true })
  const [browser, server] = await Promise.all([
    openBrowser(),
    startServer(which === 'old' ? 8195 : 8196, { which }),
  ])
  const failed: string[] = []
  const one = async ([width, height]: readonly [number, number]) => {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
    await Promise.all([keepFonts(context), closeOgs(context)])
    const page = await context.newPage()
    page.setDefaultTimeout(12_000)
    await page.clock.setFixedTime(NOW)
    await prepare(page, { lang: 'ru', state: progressAt(24, 7), chance: 0.37 })
    const shoot: Shoot = async (name) => {
      await page.evaluate(() => document.fonts.ready)
      await page.mouse.move(1, 1)
      await page.waitForTimeout(400)
      // Номера и дни у каждого прогона свои.
      await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode())
          if (/№\d/.test(node.nodeValue!)) node.nodeValue = node.nodeValue!.replace(/№\d+/, '№5')
      })
      await page.screenshot({ path: `${folder}/${width}-${name}.png`, animations: 'disabled', caret: 'hide' })
    }
    try {
      await page.goto(`${server.url}#studio`)
      await page.getByRole('main').waitFor()
      await walk(page, server.data, shoot)
      await page.reload()
      await atTable(page, shoot)
    } catch (error) {
      failed.push(`${width}: ${String(error).split('\n').slice(0, 4).join(' ')}`)
    }
    await context.close()
  }
  const sizes = SIZES.filter(([width]) => String(width).includes(filter))
  for (let i = 0; i < sizes.length; i += 3) await Promise.all(sizes.slice(i, i + 3).map(one))
  await browser.close()
  await server.stop()
  console.log(`${which}: не вышло ${failed.length}\n${failed.join('\n')}`)
  process.exitCode = failed.length ? 1 : 0
}
const [which, filter = ''] = process.argv.slice(2)
await main(which === 'new' ? 'new' : 'old', filter)
