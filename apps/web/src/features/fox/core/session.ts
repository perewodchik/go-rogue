// Что происходит на Fox. С Fox разговаривает наш сервер, сюда он присылает всё целиком при каждой перемене.
import type { FoxAction, FoxLogin, FoxView } from '@tropa/protocol'
import { create } from 'zustand'
import { knock } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { hasServer, isLocalSite, listen, request } from '../../../platform/index.ts'
import { rememberFoxGame } from './record.ts'

interface FoxState {
  /** null: сервер ещё не ответил. */
  view: FoxView | null
  /** Связь со своим сервером. */
  isLinked: boolean
  /** Часы сервера впереди наших на столько миллисекунд. */
  drift: number
}
export const useFox = create<FoxState>()(() => ({ view: null, isLinked: true, drift: 0 }))

/** Со вкладки за стол и обратно уходят на миг: поток из-за этого не закрываем. */
const LINGER = 5000
let holders = 0
let close: (() => void) | null = null
let closing: ReturnType<typeof setTimeout> | undefined

/** Держит связь, пока открыта вкладка или партия. Возвращает «больше не нужно». */
export function hold(): () => void {
  if (!hasServer()) return () => {}
  holders++
  clearTimeout(closing)
  close ??= listen<FoxView>('GET /api/fox/events', '', take, (isLinked) => useFox.setState({ isLinked }))
  return () => {
    if (--holders) return
    closing = setTimeout(() => {
      close?.()
      close = null
      useFox.setState({ view: null, isLinked: true })
    }, LINGER)
  }
}

function take(view: FoxView): void {
  const was = useFox.getState().view
  const { game } = view
  if (game?.phase === 'end' && (was?.game?.id !== game.id || was.game.phase !== 'end')) rememberFoxGame(game)
  useFox.setState({ view, drift: view.now - Date.now() })
  // Соперник нашёлся: часы уже идут, поэтому садимся сразу, даже если с вкладки только что ушли.
  if (was?.search && game?.phase === 'play' && was.game?.id !== game.id) {
    knock()
    open({ kind: 'fox' })
  }
}

/** По открытой сети пароль прочтёт любой сосед. */
export const isSafeSite = (): boolean => isLocalSite() || location.protocol === 'https:'

export const enter = (login: FoxLogin): Promise<unknown> => request('POST /api/fox/login', login)
export const forget = (): Promise<unknown> => request('POST /api/fox/forget')
export const leave = (): Promise<unknown> => request('POST /api/fox/logout').catch(() => {})
export const act = (action: FoxAction): Promise<unknown> => request('POST /api/fox/do', action)
/** Ушли с вкладки: играть найденную партию будет некому. */
export function dropSearch(): void {
  if (useFox.getState().view?.search) act({ type: 'stop' }).catch(() => {})
}
