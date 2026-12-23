/** Прогресс игрока, формат tropa.v1. Сервер хранит его целиком и заглядывает только в список партий. */
export interface SavedState {
  games?: unknown
  [field: string]: unknown
}

/** Фраза ключом и подстановками: переводит её тот, кто показывает. */
export interface Phrase {
  t: string
  v?: Record<string, string | number>
}
