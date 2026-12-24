import type { FoxFlaw, FoxGame } from '@tropa/protocol'

export interface TableState {
  /** null: партии нет, садиться не за что. */
  game: FoxGame | null
  /** Почему закрылась связь с Fox. */
  flaw: FoxFlaw | null
  isLoading: boolean
  /** Действие ушло на свой сервер, ответа ещё нет. */
  isSending: boolean
  /** Спросили, точно ли сдаётся. */
  isResigning: boolean
  /** Сообщение, которое держится несколько секунд. */
  flash: string
}
