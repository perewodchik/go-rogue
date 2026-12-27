import { randomBytes } from 'node:crypto'
import type { Endpoint } from '@tropa/protocol'
import { need } from '../fault.ts'
import { readCookies, setCookie } from '../http/messages.ts'
import { isPrivate } from '../http/origin.ts'
import type { Request } from '../http/request.ts'
import type { Routes } from '../http/router.ts'
import { streamCounter } from '../http/stream.ts'
import type { Services } from '../services.ts'
import { makeLogin } from './enter.ts'
import { LOGIN_DAYS } from './FoxLogins.ts'

type FoxEndpoint = Extract<Endpoint, `${string} /api/fox${string}`>

const KB = 1024
const COOKIE = 'tropa_f'

/** По этому ключу узнаём браузер. С аккаунтом «Тропы» он не связан. */
function keyOf({ req, res, secure }: Request): string {
  const known = readCookies(req)[COOKIE]
  const key = known && /^[\w-]{43}$/.test(known) ? known : randomBytes(32).toString('base64url')
  // Срок каждый раз начинается заново: пока человек заходит, запомненный вход не пропадёт.
  setCookie(res, COOKIE, key, { secure, days: LOGIN_DAYS })
  return key
}

export function foxRoutes({ foxes, foxWeb, limit }: Services): Routes<FoxEndpoint> {
  const countStream = streamCounter()
  return {
    'GET /api/fox/events': (call) => {
      countStream(call)
      call.req.socket.setTimeout(0)
      foxes.watch(keyOf(call), call.res)
      return null
    },
    'POST /api/fox/login': async (call) => {
      // По открытой сети чужой пароль прочтёт любой сосед.
      need(isPrivate(call), 'fox_open', 403)
      const { saved, name, password, keep } = await call.body(4 * KB)
      limit(`fox:${call.ip}`, 20, 600)
      if (saved === true) await foxes.enterSaved(keyOf(call))
      else {
        need(isLine(name, 64) && isLine(password, 200), 'json')
        await foxes.enter(keyOf(call), makeLogin(name.trim(), password), keep === true)
      }
      return {}
    },
    'POST /api/fox/forget': async (call) => {
      await foxes.forget(keyOf(call))
      return {}
    },
    'POST /api/fox/logout': async (call) => {
      await foxes.leave(keyOf(call))
      return {}
    },
    'POST /api/fox/do': async (call) => {
      const action = await call.body(1 * KB)
      const key = keyOf(call)
      limit(`fox-do:${key}`, 240, 60)
      await foxes.act(key, action)
      return {}
    },
    'GET /api/fox/games': async ({ query, ip }) => {
      need(foxWeb, 'none', 404)
      limit(`fox-web:${ip}`, 60, 60)
      const [name, uid, after] = [query.get('name'), query.get('uid'), query.get('after')]
      need(after === null || isNumber(after), 'json')
      if (isNumber(uid)) return foxWeb.games(Number(uid), after)
      need(isLine(name, 64), 'json')
      return foxWeb.games(name.trim(), after)
    },
    'GET /api/fox/record': async ({ query, ip }) => {
      need(foxWeb, 'none', 404)
      limit(`fox-web:${ip}`, 60, 60)
      const id = query.get('id')
      need(isNumber(id), 'json')
      return { sgf: await foxWeb.record(id) }
    },
  }
}
const isNumber = (value: string | null): value is string => /^\d{1,20}$/.test(value ?? '')
const isLine = (value: unknown, max: number): value is string =>
  typeof value === 'string' && !!value.trim() && value.length <= max
