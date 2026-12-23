// Находит обработчик по методу и адресу. Типы запросов и ответов берутся из протокола.
import type { IncomingMessage } from 'node:http'
import type { Endpoint, RequestOf, ResponseOf } from '@tropa/protocol'
import type { Visitor } from '../accounts/visitor.ts'
import { need } from '../fault.ts'
import { readJson, type Untrusted } from './messages.ts'
import type { Request } from './request.ts'

export interface Call<E extends Endpoint> extends Request {
  visitor: Visitor
  /** Номер партии из адреса. */
  id: string
  /** Тело запроса не длиннее max байт. Значениям в нём верить нельзя. */
  body(max: number): Promise<Untrusted<NonNullable<RequestOf<E>>>>
}

/** null: обработчик ответил сам, так делает живой поток. */
type Answer<E extends Endpoint> = [ResponseOf<E>] extends [never] ? null : ResponseOf<E>
export type Handler<E extends Endpoint> = (call: Call<E>) => Answer<E> | Promise<Answer<E>>
/** Обработчики одного раздела. */
export type Routes<E extends Endpoint> = { [One in E]: Handler<One> }

const GAME = /^\/api\/games\/([a-z0-9-]{4,32})(\/[a-z]+)?$/

export function findRoute(routes: Partial<Routes<Endpoint>>, method: string, path: string) {
  const game = GAME.exec(path)
  const name = game ? `${method} /api/games/:id${game[2] ?? ''}` : `${method} ${path}`
  // «:id» в самом адресе ни с чем не совпадёт: GAME его не пропускает.
  const known = !path.includes(':') && Object.hasOwn(routes, name)
  const handler = known ? routes[name as Endpoint] : undefined
  need(handler, 'none', 404)
  return { handler: handler as unknown as Handler<Endpoint>, id: game?.[1] ?? '' }
}

/** Изменить что-то может только страница этого же сайта. */
export function checkSameSite({ headers }: IncomingMessage, site: string): void {
  need(headers.origin === site, 'origin', 403)
  const from = headers['sec-fetch-site']
  need(!from || from === 'same-origin', 'origin', 403)
}

export const readBody = (req: IncomingMessage) => (max: number) => readJson(req, max)
