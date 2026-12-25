// Хозяин сайта. Одноразовый ключ приходит в адресе: ?admin=…
// Вошедший становится хозяином сразу, остальные сначала входят или заводят аккаунт.
import { request, setAdmin } from '../../platform/index.ts'
import { setUser, useAccount } from './identity.ts'

const KEY = 'tropa.admin-key'

/** Ключ в адресе не оставляем: его видно в истории браузера. */
function takeKey(): string | null {
  const address = new URL(location.href)
  const key = address.searchParams.get('admin')
  if (!key) return sessionStorage.getItem(KEY)
  address.searchParams.delete('admin')
  history.replaceState(null, '', address)
  sessionStorage.setItem(KEY, key)
  return key
}

/** onNeedLogin: ключ есть, а человек не вошёл. */
export function followAdmin(onNeedLogin: () => void, onAdmin: () => void): void {
  let key: string | null = null
  try {
    key = takeKey()
  } catch {
    // Хранилище закрыто: ключ можно открыть ещё раз.
  }
  const look = () => {
    const { user, server } = useAccount.getState()
    // Нет связи: пусть остаётся как было.
    if (server !== 'on') return
    setAdmin(!!user?.admin)
    if (!key) return
    if (!user) return onNeedLogin()
    const claimed = key
    key = null
    sessionStorage.removeItem(KEY)
    request('POST /api/auth/admin', { key: claimed }).then(
      ({ me }) => {
        setUser(me)
        onAdmin()
      },
      () => {},
    )
  }
  useAccount.subscribe(look)
}
