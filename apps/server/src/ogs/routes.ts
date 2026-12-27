// Вход в OGS логином и паролем. Пароль только проходит через нас: не хранится и никуда не пишется.
import type { Endpoint, OgsAsk } from '@tropa/protocol'
import { need } from '../fault.ts'
import { type Limit } from '../http/limiter.ts'
import { readCookies, setCookie } from '../http/messages.ts'
import { isPrivate } from '../http/origin.ts'
import type { Request } from '../http/request.ts'
import type { Routes } from '../http/router.ts'
import { type OgsPass, OgsSite } from './Site.ts'

type OgsEndpoint = Extract<Endpoint, `${string} /api/ogs${string}`>

const KB = 1024
/** Вход OGS лежит только в cookie браузера: на сервере красть нечего, и копия сервера подойдёт любая. */
const COOKIE = 'tropa_o'
const DAYS = 90
const PASS = /^([\w-]{10,200})\.([\w-]{10,200})$/

/** Только то, чем пользуется вкладка OGS. */
const ALLOWED: Record<OgsAsk['method'], RegExp> = {
  GET: /^(ui\/config|ui\/overview|games\/\d+\/|players\/\?username=[\w%.~!*'()-]{1,200})$/,
  POST: /^(players\/\d+\/challenge\/|challenges\/(\d+\/accept\/)?)$/,
  DELETE: /^me\/challenges\/\d+\/$/,
}

function keep({ res, secure }: Request, { session, csrf }: OgsPass): void {
  setCookie(res, COOKIE, `${session}.${csrf}`, { secure, days: DAYS })
}
const forget = ({ res, secure }: Request) => setCookie(res, COOKIE, '', { secure, days: 0 })
function passOf({ req }: Request): OgsPass | null {
  const [, session, csrf] = PASS.exec(readCookies(req)[COOKIE] ?? '') ?? []
  return session && csrf ? { session, csrf } : null
}

export function ogsRoutes({ limit }: { limit: Limit }): Routes<OgsEndpoint> {
  const site = new OgsSite(process.env['TROPA_OGS'] || 'https://online-go.com')
  return {
    'POST /api/ogs/login': async (call) => {
      need(isPrivate(call), 'fox_open', 403)
      const { name, password } = await call.body(4 * KB)
      need(isLine(name, 100) && isLine(password, 500), 'json')
      // Подбирать пароли через нас нельзя: ни с одного адреса, ни к одному логину.
      limit(`ogs:${call.ip}`, 10, 600)
      limit(`ogs-name:${name.trim().toLowerCase()}`, 10, 600)
      const { pass, user } = await site.enter({ name: name.trim(), password })
      keep(call, pass)
      return { user }
    },
    'POST /api/ogs/logout': async (call) => {
      const pass = passOf(call)
      forget(call)
      if (pass) await site.leave(pass).catch(() => {})
      return {}
    },
    'POST /api/ogs/ask': async (call) => {
      const { method, path, body } = await call.body(4 * KB)
      need(method === 'GET' || method === 'POST' || method === 'DELETE', 'type')
      need(typeof path === 'string' && ALLOWED[method].test(path), 'type')
      const known = passOf(call)
      need(known, 'auth', 401)
      limit(`ogs-ask:${call.ip}`, 240, 60)
      const more = method === 'POST' && body && typeof body === 'object' ? { body } : {}
      const { status, answer, pass } = await site.ask({ method, path, ...more }, known)
      if (pass.session !== known.session || pass.csrf !== known.csrf) keep(call, pass)
      return { status, answer }
    },
  }
}
const isLine = (value: unknown, max: number): value is string =>
  typeof value === 'string' && !!value.trim() && value.length <= max
