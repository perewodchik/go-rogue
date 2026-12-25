// Обычные запросы к OGS: профиль, вызовы, законченные партии.
import { i18n } from '@tropa/i18n'
import type { OgsAsk } from '@tropa/protocol'
import { errorText, request, ServerError } from '../../../platform/index.ts'
import { renewToken } from './login.ts'
import { getKept, logout, OGS } from './session.ts'

export async function api<T>(
  path: string,
  body?: object,
  method: 'GET' | 'POST' | 'DELETE' = body ? 'POST' : 'GET',
): Promise<T> {
  if (getKept().isSite) return throughServer<T>({ method, path, ...(body && { body }) })
  if (!(await renewToken())) logout()
  const { token } = getKept()
  const response = await fetch(`${OGS}/api/v1/${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  })
  const answer: unknown = await response.json().catch(() => null)
  return read<T>(response.status, answer, !!token)
}

/** Вход лежит в cookie нашего сайта, поэтому от имени человека OGS спрашивает наш сервер. */
async function throughServer<T>(ask: OgsAsk): Promise<T> {
  try {
    const { status, answer } = await request('POST /api/ogs/ask', ask)
    return read<T>(status, answer, true)
  } catch (error) {
    if (!(error instanceof ServerError)) throw error
    if (error.code === 'auth') logout()
    throw new Error(errorText(error))
  }
}
function read<T>(status: number, answer: unknown, isLogged: boolean): T {
  if (status === 401 && isLogged) logout()
  if (status >= 200 && status < 300) return answer as T
  const { error, detail } = (answer ?? {}) as { error?: string; detail?: string }
  throw new Error(error || detail || i18n.now.t('OGS ответил {k}', { k: status }))
}
