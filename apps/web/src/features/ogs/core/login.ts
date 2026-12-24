// Вход: OAuth2 с PKCE, секрета у приложения нет.
// Пароль вводят только на сайте OGS, сюда приходит временный ключ.
import { i18n } from '@tropa/i18n'
import { fullAddress } from '../../../nav/index.ts'
import { getKept, keepToken, OGS, returnAddress, useOgs } from './session.ts'

const PROOF = 'tropa.pkce'
interface Proof {
  v: string
  st: string
}

/** Страница внутри чужой рамки: соединение с OGS там закрыто. */
export function isFramed(): boolean {
  try {
    return window.top !== window.self
  } catch {
    return true
  }
}
/** Возвращаться после входа можно только на адрес, поэтому из файла не войти. */
export const canLogin = (): boolean =>
  !isFramed() && location.protocol !== 'file:' && !!(window.crypto as Partial<Crypto>).subtle

const toText = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
const secret = (length: number) => toText(crypto.getRandomValues(new Uint8Array(length)))

/** Уводит на сайт OGS. Оттуда человек вернётся с кодом в адресе. */
export async function login(): Promise<void> {
  const proof: Proof = { v: secret(48), st: secret(18) }
  sessionStorage.setItem(PROOF, JSON.stringify(proof))
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof.v))
  const query = new URLSearchParams({
    client_id: useOgs.getState().client,
    response_type: 'code',
    redirect_uri: returnAddress(),
    scope: 'read write',
    state: proof.st,
    code_challenge: toText(new Uint8Array(hash)),
    code_challenge_method: 'S256',
  })
  location.href = `${OGS}/oauth2/authorize/?${query}`
}

interface TokenAnswer {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  error?: string
  error_description?: string
}
async function askToken(body: Record<string, string>): Promise<void> {
  const response = await fetch(`${OGS}/oauth2/token/`, {
    method: 'POST',
    body: new URLSearchParams({ client_id: useOgs.getState().client, ...body }),
  })
  const answer = (await response.json().catch(() => ({}))) as TokenAnswer
  if (!response.ok || !answer.access_token)
    throw new Error(
      answer.error_description || answer.error || i18n.now.t('OGS ответил {k}', { k: response.status }),
    )
  keepToken({
    token: answer.access_token,
    fresh: answer.refresh_token,
    till: Date.now() + (answer.expires_in || 3600) * 1000,
  })
}
const DAY = 86_400_000
/** Берёт новый ключ за сутки до срока. Возвращает false, если старый уже не действует, а новый не дали. */
export async function renewToken(): Promise<boolean> {
  const { fresh, till = 0 } = getKept()
  if (!fresh || till - Date.now() > DAY) return true
  try {
    await askToken({ grant_type: 'refresh_token', refresh_token: fresh })
    return true
  } catch {
    return till > Date.now()
  }
}

/** Страницу открыл сайт OGS: в адресе код или отказ. */
export const isLoginAnswer = (): boolean => {
  const query = new URLSearchParams(location.search)
  return !!query.get('state') && !!(query.get('code') || query.get('error'))
}
/** Меняет код из адреса на ключ. Адрес становится обычным сразу, до ответа. */
export async function finishLogin(): Promise<void> {
  const { t } = i18n.now
  const query = new URLSearchParams(location.search)
  const proof = takeProof()
  history.replaceState(null, '', fullAddress('play/live'))
  let fault = ''
  if (proof?.st !== query.get('state')) fault = t('Вход начали в другом окне. Попробуйте ещё раз.')
  else if (query.get('error')) fault = t('OGS не дал доступ. Можно попробовать ещё раз.')
  else
    try {
      await askToken({
        grant_type: 'authorization_code',
        code: query.get('code')!,
        redirect_uri: returnAddress(),
        code_verifier: proof.v,
      })
    } catch (error) {
      fault = t('Войти не вышло: {why}', { why: (error as Error).message })
    }
  useOgs.setState({ fault })
}
function takeProof(): Proof | null {
  try {
    const proof = JSON.parse(sessionStorage.getItem(PROOF) ?? 'null') as Proof | null
    sessionStorage.removeItem(PROOF)
    return proof
  } catch {
    return null
  }
}
