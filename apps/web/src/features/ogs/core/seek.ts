// Ждём, пока человек или бот согласится на вызов.
import { i18n } from '@tropa/i18n'
import { api } from './api.ts'
import { on, onOnline, send } from './link.ts'
import { enterGame, watchGame } from './rooms.ts'

/** Вызов. go: номер партии, когда соперник нашёлся. */
export interface Seek {
  go: Promise<number>
  /** go после этого завершится отказом null или не завершится вовсе. */
  stop(): void
}

/** Бот или человек отказался. code: причина, если её назвал бот. */
export class Refusal extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

interface Rejection {
  type?: string
  game_id?: number
  message?: string
  rejection_details?: { rejection_code?: string }
}
const KEEP_ALIVE = 1000
/** Вызов живёт, пока мы подтверждаем его каждую секунду. Согласие это начало партии. */
export function awaitAnswer(challenge: number, game: number): Seek {
  let stop = () => {}
  const go = new Promise<number>((resolve, reject) => {
    const leave = watchGame(game)
    const beat = () => send('challenge/keepalive', { challenge_id: challenge, game_id: game })
    const timer = setInterval(beat, KEEP_ALIVE)
    const end = () => {
      clearInterval(timer)
      for (const off of offs) off()
    }
    const offs = [
      on(`game/${game}/gamedata`, () => {
        end()
        // Стол успеет войти в партию раньше, чем мы из неё выйдем.
        setTimeout(leave, 3000)
        resolve(game)
      }),
      onOnline(() => enterGame(game)),
      on<Rejection>('notification', (news) => {
        if (news?.type !== 'gameOfferRejected' || news.game_id !== game) return
        end()
        leave()
        reject(
          new Refusal(
            news.message || i18n.now.t('Соперник отказался'),
            news.rejection_details?.rejection_code,
          ),
        )
      }),
    ]
    enterGame(game)
    stop = () => {
      end()
      leave()
      api(`me/challenges/${challenge}/`, undefined, 'DELETE').catch(() => {})
      // null: передумали сами.
      reject(null)
    }
  })
  return { go, stop: () => stop() }
}
