// Что стол OGS знает о партии прямо сейчас.
import type { GameShot } from '../core/OgsGame.ts'
import type { OgsLine } from '../core/types.ts'

export interface SessionState {
  stage: 'opening' | 'failed' | 'game' | 'over'
  /** Почему партия не открылась. */
  failure: string
  shot: GameShot | null
  /** Переписка с соперником. */
  talk: readonly OgsLine['line'][]
  /** Сообщение, которое держится несколько секунд. */
  flash: string
  /** Ход ушёл, сервер его ещё не вернул. */
  isSent: boolean
  /** Спросили, точно ли сдаётся. */
  isResigning: boolean
}

export const OPENING: SessionState = {
  stage: 'opening',
  failure: '',
  shot: null,
  talk: [],
  flash: '',
  isSent: false,
  isResigning: false,
}
