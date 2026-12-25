// «Тропа» в облаке: копий сервера может быть несколько, диска у них нет, живут они недолго.
import { mkdirSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { createApi } from '../api.ts'
import type { Remarks } from '../feedback/remarks.ts'
import type { FoxLogins } from '../fox/FoxLogins.ts'
import { createListener } from '../http/listener.ts'
import { sendError } from '../http/messages.ts'
import { createServices } from '../services.ts'
import type { Run } from '../journey/Journeys.ts'
import type { Settings } from '../settings.ts'
import { type Copy, type CopyParts, LostCopy, openCopy } from './Copy.ts'
import { CloudFoxes, type CloudFoxesParts } from './fox/CloudFoxes.ts'
import type { KeptLogins } from './fox/CloudGuest.ts'
import { HeldResponse } from './HeldResponse.ts'

/** Площадка обрывает ответ на пятой минуте. Закрываем поток сами чуть раньше, браузер откроет новый. */
const STREAM_LIFE = 280e3

export type CloudListener = (req: IncomingMessage, res: ServerResponse) => Promise<void>

/**
 * Эти запросы ждут чужих серверов, а база им почти не нужна: очередь к журналу они не занимают.
 * Обработчики здесь сами обязаны писать в базу через copy.change.
 */
const APART = /^\/api\/(fox|ogs)\//

export interface CloudParts extends CopyParts {
  remarks: Remarks
  journey: Run
  fox: Pick<CloudFoxesParts, 'entry' | 'mail'>
  streamLife?: number
}

export async function openCloud(parts: CloudParts): Promise<CloudListener> {
  const { folder, remarks: feedback, journey, fox, streamLife = STREAM_LIFE } = parts
  // Приложение отдаёт сама площадка, поэтому папка сайта пустая.
  const site = join(folder, 'site')
  mkdirSync(site, { recursive: true })
  const settings: Settings = { port: 443, lan: false, proxy: true, open: false, data: folder, site }

  const copy = await openCopy(parts)
  const services = createServices(
    { store: copy.store, feedback, journey },
    true,
    (logins) => new CloudFoxes({ ...fox, streamLife, logins: throughJournal(copy, logins) }),
  )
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
      if (APART.test(req.url ?? '')) return await listener(repeat(req, body), res)
      await copy.change(
        () => {
          held = new HeldResponse(res, copy.gate)
          return listener(repeat(req, body), held as unknown as ServerResponse)
        },
        () => held?.abandon(),
      )
      if (held?.isStream) {
        const life = setTimeout(() => res.end(), streamLife)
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

/** Запомненные входы лежат в общей базе: меняет их только запись в журнал. */
function throughJournal(copy: Copy, logins: FoxLogins): KeptLogins {
  const change = async <T>(work: () => T): Promise<T> => {
    let result: T
    await copy.change(() => void (result = work()))
    return result!
  }
  return {
    read: (key) => change(() => logins.read(key)),
    keep: (key, login) => change(() => logins.keep(key, login)),
    forget: (key) => change(() => logins.forget(key)),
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
