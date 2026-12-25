// Вход логином и паролем OGS. Пароль проходит через наш сервер и нигде не остаётся.
import type { OgsLogin } from '@tropa/protocol'
import { OGS, hasServer, isLocalSite, request } from '../../../platform/index.ts'
import { getKept, keepSite, keepToken } from './session.ts'

/** Страница внутри чужой рамки: соединение с OGS там закрыто. */
export function isFramed(): boolean {
  try {
    return window.top !== window.self
  } catch {
    return true
  }
}
/** Из браузера OGS паролем не пускает, поэтому без сервера не войти. */
export const canLogin = (): boolean => !isFramed() && hasServer()
/** По открытой сети пароль прочтёт любой сосед. */
export const isSafeSite = (): boolean => isLocalSite() || location.protocol === 'https:'

export async function login(login: OgsLogin): Promise<void> {
  const { user } = await request('POST /api/ogs/login', login)
  keepSite({ id: user.id, name: user.username, rank: user.ranking })
}

// Прежний вход, через приложение OGS

interface TokenAnswer {
  access_token?: string
  refresh_token?: string
  expires_in?: number
}
async function askToken(client: string, fresh: string): Promise<void> {
  const response = await fetch(`${OGS}/oauth2/token/`, {
    method: 'POST',
    body: new URLSearchParams({ client_id: client, grant_type: 'refresh_token', refresh_token: fresh }),
  })
  const answer = (await response.json()) as TokenAnswer
  if (!response.ok || !answer.access_token) throw new Error(`OGS: ${response.status}`)
  keepToken({
    token: answer.access_token,
    fresh: answer.refresh_token,
    till: Date.now() + (answer.expires_in || 3600) * 1000,
  })
}
const DAY = 86_400_000
/** Берёт новый ключ за сутки до срока. Возвращает false, если старый уже не действует, а новый не дали. */
export async function renewToken(): Promise<boolean> {
  const { fresh, client = '', till = 0 } = getKept()
  if (!fresh || till - Date.now() > DAY) return true
  try {
    await askToken(client, fresh)
    return true
  } catch {
    return till > Date.now()
  }
}
