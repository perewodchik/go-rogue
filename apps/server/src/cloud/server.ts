// «Тропа» в облаке: копий сервера может быть несколько, диска у них нет, живут они недолго.
import { mkdirSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { createApi } from '../api.ts'
import type { Remarks } from '../feedback/remarks.ts'
import { createListener } from '../http/listener.ts'
import { sendError } from '../http/messages.ts'
import { createServices } from '../services.ts'
import type { Run } from '../journey/Journeys.ts'
import type { Settings } from '../settings.ts'
import { type CopyParts, LostCopy, openCopy } from './Copy.ts'
import { HeldResponse } from './HeldResponse.ts'

/** Площадка обрывает ответ на пятой минуте. Закрываем поток сами чуть раньше, браузер откроет новый. */
const STREAM_LIFE = 280e3

export type CloudListener = (req: IncomingMessage, res: ServerResponse) => Promise<void>

export async function openCloud(
  parts: CopyParts & { remarks: Remarks; journey: Run },
): Promise<CloudListener> {
  const { folder, remarks: feedback, journey } = parts
  // Приложение отдаёт сама площадка, поэтому папка сайта пустая.
  const site = join(folder, 'site')
  mkdirSync(site, { recursive: true })
  const settings: Settings = { port: 443, lan: false, proxy: true, open: false, data: folder, site }

  const copy = await openCopy(parts)
  const services = createServices({ store: copy.store, feedback, journey }, true)
  copy.attach(services.rooms)
  await copy.change(() => {
    services.sweep()
    services.rooms.table.sweep()
  })
  const listener = createListener(settings, createApi(services, settings))

  return async (req, res) => {
    let held: HeldResponse | undefined
    try {
      const body = await readAll(req)
      await copy.change(
        () => {
          held = new HeldResponse(res, copy.gate)
          return listener(repeat(req, body), held as unknown as ServerResponse)
        },
        () => held?.abandon(),
      )
      if (held?.isStream) {
        const life = setTimeout(() => res.end(), STREAM_LIFE)
        res.on('close', () => clearTimeout(life))
      }
    } catch (error) {
      held?.abandon()
      if (error instanceof LostCopy) {
        services.rooms.stop()
        throw error
      }
      sendError(res, error, `${req.method} ${(req.url ?? '').split('?')[0]}`)
    }
  }
}

async function readAll(req: IncomingMessage): Promise<Buffer> {
  const parts: Buffer[] = []
  for await (const part of req as AsyncIterable<Buffer>) parts.push(part)
  return Buffer.concat(parts)
}

/** Тело читается один раз, а запрос могут начать заново. */
function repeat({ method, url, headers, socket }: IncomingMessage, body: Buffer): IncomingMessage {
  const copy = Readable.from(body.length ? [body] : [])
  return Object.assign(copy, { method, url, headers, socket }) as unknown as IncomingMessage
}
