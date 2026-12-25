// Чем сервер объясняет отказ. По сети идёт код, слова на языке игрока подбирает экран.
export const ERROR_CODES = [
  // запрос
  'origin',
  'big',
  'json',
  'type',
  'none',
  'server',
  'slow',
  // аккаунт
  'auth',
  'login_form',
  'login_taken',
  'login_bad',
  'password_short',
  'password_long',
  'password_weak',
  'password_bad',
  'conflict',
  'admin_key',
  // партия
  'point',
  'turn',
  'stale',
  'illegal',
  'phase',
  'time',
  'seat',
  'taken',
  'undo_wait',
  'undo_refused',
  'undo_none',
  'early',
  'late',
  'many_games',
  'terms',
  // Fox
  'fox_off',
  'fox_lost',
  'fox_open',
  'fox_silent',
  'fox_unknown',
  // OGS
  'ogs_silent',
  'ogs_refused',
  'ogs_other',
  // замечания
  'empty',
  'shot_bad',
  'shot_big',
  'full',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]

/** Тело ответа с ошибкой. Поля сверх кода есть не у всех: пауза у slow, свежая партия у ошибок хода. */
export interface ErrorBody {
  error: ErrorCode
  /** По-русски, для того, кто смотрит ответы сервера сам. */
  text: string
  /** Сколько секунд подождать. */
  wait?: number
  /** Почему сюда нельзя: занято, ко, нет дыханий. */
  why?: 'busy' | 'ko' | 'dead'
  [more: string]: unknown
}
