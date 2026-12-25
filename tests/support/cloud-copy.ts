// Копия облачного сервера. Копии с общим журналом и почтой ведут себя как функция Vercel.
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { FoxMail } from '../../apps/server/src/cloud/fox/mail.ts'
import { openCloud } from '../../apps/server/src/cloud/server.ts'
import type { Remarks } from '../../apps/server/src/feedback/remarks.ts'
import type { Address } from '../../apps/server/src/fox/Link.ts'
import { localRun } from '../../apps/server/src/journey/local.ts'
import { MemoryFoxMail } from './memory-fox-mail.ts'
import type { MemoryLedger } from './memory-ledger.ts'

const remarks: Remarks = {
  add: () => 1,
  mine: () => [],
  list: () => [],
  more: () => null,
  mark: () => null,
  edit: () => null,
  reassign: () => {},
}

export interface CopyOptions {
  fox?: { entry: Address | null; mail: FoxMail }
  streamLife?: number
}
export async function openCopy(
  ledger: MemoryLedger,
  { fox = { entry: null, mail: new MemoryFoxMail() }, ...more }: CopyOptions = {},
): Promise<{ url: string; close(): void }> {
  const folder = mkdtempSync(join(tmpdir(), 'tropa-test-'))
  const journey = localRun(folder)
  const parts = { ledger, folder, remarks, journey: journey.run, fox }
  const listener = await openCloud({ ...parts, snapshotEvery: 5, ...more })
  const server = createServer((req, res) => void listener(req, res))
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const close = () => {
    server.closeAllConnections()
    server.close()
    journey.close()
    // Базу держит открытой сама копия, поэтому на Windows папка может остаться во временных.
    try {
      rmSync(folder, { recursive: true, force: true })
    } catch {
      /* уберёт система */
    }
  }
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close }
}
