// Облако: две копии сервера с общим журналом. Игроки сидят у разных копий и видят друг друга.
import { expect, test } from 'vitest'
import { newBrowser, startCopy } from '../support/cloud.ts'
import { MemoryLedger } from '../support/memory-ledger.ts'

const TERMS = { n: 9, komi: 7, color: 'black', name: 'Аня', face: 'hero-a' }
const soon = { timeout: 8000, interval: 50 }

test('ход через одну копию виден тому, кто смотрит через другую', async () => {
  const ledger = new MemoryLedger()
  const [one, two] = await Promise.all([startCopy(ledger), startCopy(ledger)])
  const [anya, boris] = [newBrowser(), newBrowser()]
  const { game } = await anya.ask(`${one}/api/games`, TERMS)
  const at = `/api/games/${game.id}`
  const anyaSees = await anya.watch(`${one}${at}/events`)
  const joined = await boris.ask(`${two}${at}/join`, { name: 'Боря', face: 'hero-b' })
  expect(joined.game.phase).toBe('play')
  const borisSees = await boris.watch(`${two}${at}/events`)

  await expect.poll(() => anyaSees.last()?.players.W, soon).toMatchObject({ name: 'Боря', on: true })
  await expect.poll(() => borisSees.last()?.players.B, soon).toMatchObject({ name: 'Аня', on: true })
  expect((await anya.ask(`${one}${at}/do`, { type: 'move', k: 0, p: 'ee' })).status).toBe(200)
  await expect.poll(() => borisSees.last()?.moves.length, soon).toBe(1)
  // Следующий запрос человека может попасть к любой копии.
  expect((await boris.ask(`${one}${at}/do`, { type: 'move', k: 1, p: 'ef' })).status).toBe(200)
  await expect.poll(() => borisSees.last()?.moves.length, soon).toBe(2)
  await expect.poll(() => anyaSees.last()?.moves.length, soon).toBe(2)

  borisSees.close()
  await expect.poll(() => anyaSees.last()?.players.W?.on, { timeout: 15_000 }).toBe(false)
})

test('одновременные записи не теряются и не перетирают друг друга', async () => {
  const ledger = new MemoryLedger()
  const copies = await Promise.all([startCopy(ledger), startCopy(ledger), startCopy(ledger)])
  const made = await Promise.all(
    Array.from({ length: 12 }, (_, i) => newBrowser().ask(`${copies[i % 3]}/api/games`, TERMS)),
  )
  expect(made.map(({ status }) => status)).toEqual(made.map(() => 200))
  expect(ledger.log.map(({ seq }) => seq)).toEqual(ledger.log.map((_, i) => i + 1))
  for (const { game } of made)
    for (const copy of copies)
      expect((await newBrowser().ask(`${copy}/api/games/${game.id}`)).status).toBe(200)
})

test('двое садятся разом: место достаётся одному', async () => {
  const ledger = new MemoryLedger()
  const copies = await Promise.all([startCopy(ledger), startCopy(ledger)])
  const { game } = await newBrowser().ask(`${copies[0]}/api/games`, TERMS)
  const tries = await Promise.all(
    copies.map((copy) =>
      newBrowser().ask(`${copy}/api/games/${game.id}/join`, { name: 'Гость', face: 'hero-b' }),
    ),
  )
  expect(tries.map(({ status }) => status).toSorted()).toEqual([200, 409])
})

test('новая копия поднимается из снимка и журнала, старые входы и партии на месте', async () => {
  const ledger = new MemoryLedger()
  const first = await startCopy(ledger)
  const anya = newBrowser()
  const { game } = await anya.ask(`${first}/api/games`, TERMS)
  for (let i = 0; i < 12; i++) await newBrowser().ask(`${first}/api/games`, { ...TERMS, name: `Гость ${i}` })
  // По дороге сделаны снимки: журнал до последнего из них новой копии уже не нужен.
  expect((await ledger.snapshot())?.seq).toBe(10)
  ledger.log.splice(0, 10)
  const second = await startCopy(ledger)
  const seen = await anya.ask<{ items: { id: string; mine: boolean }[] }>(`${second}/api/games`)
  expect(seen.items).toMatchObject([{ id: game.id, mine: true }])
})

test('отказ не мешает следующему запросу к другой копии', async () => {
  const ledger = new MemoryLedger()
  const [one, two] = await Promise.all([startCopy(ledger), startCopy(ledger)])
  const answer = await newBrowser().ask(`${one}/api/games`, { ...TERMS, n: 10 })
  expect(answer.status).toBe(400)
  expect((await newBrowser().ask(`${two}/api/games`, TERMS)).status).toBe(200)
})

test('номер показа идёт от времени: ответ свежей копии не заслоняет поток давней', async () => {
  const ledger = new MemoryLedger()
  const copy = await startCopy(ledger)
  const anya = newBrowser()
  const { game } = await anya.ask(`${copy}/api/games`, TERMS)
  await new Promise((done) => setTimeout(done, 100))
  const now = Date.now() * 100
  expect((await anya.ask(`${copy}/api/games/${game.id}`)).game.v).toBeGreaterThanOrEqual(now)
})

test('зритель ушёл: остальные видят нынешнюю партию, а не ту, что была при его входе', async () => {
  const ledger = new MemoryLedger()
  const [one, two] = await Promise.all([startCopy(ledger), startCopy(ledger)])
  const [anya, boris] = [newBrowser(), newBrowser()]
  const { game } = await anya.ask(`${one}/api/games`, TERMS)
  const at = `/api/games/${game.id}`
  await boris.ask(`${two}${at}/join`, { name: 'Боря', face: 'hero-b' })
  const anyaSees = await anya.watch(`${one}${at}/events`)
  const guest = await newBrowser().watch(`${one}${at}/events`)
  await expect.poll(() => anyaSees.last()?.watching, soon).toBe(1)
  await anya.ask(`${two}${at}/do`, { type: 'move', k: 0, p: 'ee' })
  await expect.poll(() => anyaSees.last()?.moves.length, soon).toBe(1)
  guest.close()
  await expect.poll(() => anyaSees.last()?.watching, soon).toBe(0)
  expect(anyaSees.last()?.moves.length).toBe(1)
})
