import type { IncomingMessage, ServerResponse } from 'node:http'

export interface Request {
  req: IncomingMessage
  res: ServerResponse
  /** Что после «?» в адресе. */
  query: URLSearchParams
  /** Адрес сайта, каким его видит браузер. */
  site: string
  secure: boolean
  /** Откуда пришли: только для ограничений частоты. */
  ip: string
}
