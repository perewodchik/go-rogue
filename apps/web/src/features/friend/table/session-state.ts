// Что знает экран о партии по ссылке.
import type { GameView } from '@tropa/protocol'

export interface SessionState {
  game: GameView
  /** Действие ушло, ответа ещё нет. */
  isBusy: boolean
  /** Спросили, точно ли сдаётся. */
  isResigning: boolean
  /** Сообщение, которое держится несколько секунд. Важнее строки состояния. */
  flash: string
  isLinked: boolean
  /** Часы сервера впереди наших на столько миллисекунд. */
  drift: number
}
