// Обычные запросы к OGS: профиль, вызовы, законченные партии.
import { i18n } from '@tropa/i18n'
import { renewToken } from './login.ts'
import { getKept, logout, OGS } from './session.ts'

export async function api<T>(
  path: string,
  body?: object,
  method: 'GET' | 'POST' | 'DELETE' = body ? 'POST' : 'GET',
): Promise<T> {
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
  const answer = (await response.json().catch(() => null)) as (T & { error?: string; detail?: string }) | null
  if (response.status === 401 && token) logout()
  if (!response.ok)
    throw new Error(answer?.error || answer?.detail || i18n.now.t('OGS ответил {k}', { k: response.status }))
  return answer as T
}
