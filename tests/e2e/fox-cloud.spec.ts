// Fox на сайте в облаке: каждый запрос попадает к следующей копии сервера, поток живёт несколько секунд.
import { createServer, request, type Server } from 'node:http'
import { expect, test } from '@playwright/test'
import { openCopy } from '../support/cloud-copy.ts'
import { FakeFox, FOX_LOGIN } from '../support/fake-fox.ts'
import { visitor } from '../support/friend.ts'
import { MemoryFoxMail } from '../support/memory-fox-mail.ts'
import { MemoryLedger } from '../support/memory-ledger.ts'
import { portFor, startServer } from '../support/server.ts'
import { Table } from '../support/table.ts'

/** Площадка: страницу отдаёт сама, а запросы раздаёт копиям по очереди. */
async function openPlace(site: string, copies: string[], port: number): Promise<Server> {
  let turn = 0
  const place = createServer((req, res) => {
    const isApi = req.url!.startsWith('/api/')
    const to = new URL(isApi ? copies[turn++ % copies.length]! : site)
    const headers = isApi
      ? { ...req.headers, 'x-forwarded-proto': 'http', 'x-forwarded-host': `localhost:${port}` }
      : { ...req.headers, host: to.host }
    const far = request(
      { host: to.hostname, port: to.port, path: req.url, method: req.method, headers },
      (got) => {
        res.writeHead(got.statusCode!, got.headers)
        got.pipe(res)
      },
    )
    far.on('error', () => res.destroy())
    res.on('close', () => far.destroy())
    req.pipe(far)
  })
  await new Promise<void>((ready) => place.listen(port, ready))
  return place
}

test('партия на Fox идёт через обрывы, и человек их не замечает', async ({ browser }, info) => {
  test.setTimeout(60_000)
  const fox = await FakeFox.open()
  const [host, foxPort] = fox.address.split(':')
  const options = {
    fox: { entry: { host: host!, port: Number(foxPort) }, mail: new MemoryFoxMail() },
    streamLife: 4000,
  }
  const ledger = new MemoryLedger()
  const copies = [await openCopy(ledger, options), await openCopy(ledger, options)]
  const port = portFor(info)
  const site = await startServer(port, { which: 'new' })
  const place = await openPlace(
    site.url,
    copies.map(({ url }) => url),
    port + 10,
  )
  try {
    const page = await visitor(browser, `http://localhost:${port + 10}/#play/fox`)
    await page.getByLabel('Логин Fox').fill(FOX_LOGIN.name)
    await page.getByRole('textbox', { name: 'Пароль Fox' }).fill(FOX_LOGIN.password)
    await page.getByRole('button', { name: 'Войти в Fox' }).click()
    await expect(page.getByText('3 дан')).toBeVisible()
    await page.getByRole('button', { name: 'Найти соперника' }).click()
    await expect(page.getByText('Ищем соперника')).toBeVisible()
    fox.startMatch()
    const table = new Table(page)
    await expect(table.board).toBeVisible({ timeout: 10_000 })
    // Всё, что лист говорит о связи, пока мы играем.
    await page.evaluate(() => {
      const said: string[] = []
      Object.assign(window, { said })
      new MutationObserver(() => {
        if (/Связь пропала\. |Связь с Fox|не принял/.test(document.body.innerText))
          said.push(document.body.innerText)
      }).observe(document.body, { subtree: true, childList: true, characterData: true })
    })
    const started = fox.logins
    for (let i = 0; i < 7; i++) {
      const column = String.fromCharCode(97 + i)
      await expect(table.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 10_000 })
      await table.tap(`${column}a`)
      await expect(table.sheet.getByText('Ходит 围棋爱好者.')).toBeVisible({ timeout: 10_000 })
      await page.waitForTimeout(1500)
      // Соперник ходит, даже если мы в этот миг не на связи.
      if (fox.online.size) fox.play(i, 2)
      else fox.playSilently(i, 2)
    }
    await expect(table.sheet.getByText('Ваш ход.')).toBeVisible({ timeout: 10_000 })
    expect(fox.moves).toHaveLength(14)
    expect(fox.logins - started).toBeGreaterThan(1)
    expect(fox.doubles).toBe(0)
    expect(await page.evaluate(() => (window as unknown as { said: string[] }).said)).toEqual([])
  } finally {
    place.closeAllConnections()
    place.close()
    for (const { close } of copies) close()
    await site.stop()
    await fox.close()
  }
})
