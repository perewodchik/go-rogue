import type { SavedState } from './state.ts'

export type Lang = 'ru' | 'en' | 'zh'

export interface User {
  login: string
  name: string
  face: string
  lang: Lang
  /** Когда завёл аккаунт. */
  since: number
  /** Хозяин сайта: ему открыта «Разработка». У остальных поля нет. */
  admin?: true
}
export interface Guest {
  name: string
  face: string
}

/** Прогресс на сервере. rev растёт с каждым сохранением, по нему сервер замечает чужую правку. */
export interface StoredState {
  state: SavedState | null
  rev: number
  at: number
}

export interface Registration {
  login: string
  password: string
  name?: string
  face?: string
  lang?: Lang
  /** Прогресс гостя, который переходит в аккаунт. */
  state?: SavedState
}
