// Точка входа функции Vercel. Собирает её apps/server/build/cloud.ts.
import { mkdtempSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTables, neonAsk, neonLedger, neonRun } from './neon.ts'
import { NeonRemarks } from './NeonRemarks.ts'
import { type CloudListener, openCloud } from './server.ts'

async function start(): Promise<CloudListener> {
  const connection = process.env['DATABASE_URL']
  if (!connection) throw new Error('Нет DATABASE_URL: подключите к проекту базу Neon')
  const ask = neonAsk(connection)
  await makeTables(ask)
  const folder = mkdtempSync(join(tmpdir(), 'tropa-'))
  return openCloud({ folder, ledger: neonLedger(ask), remarks: new NeonRemarks(ask), journey: neonRun(ask) })
}

let server: Promise<CloudListener> | undefined

export default async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    server ??= start()
    await (
      await server
    )(req, res)
  } catch (error) {
    // Не поднялся: следующий запрос попробует снова.
    server = undefined
    console.error(error)
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Retry-After': '3' })
    res.end(JSON.stringify({ error: 'server', text: 'Сервер просыпается, попробуйте ещё раз.' }))
  }
}
