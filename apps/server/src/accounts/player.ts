/** Ключ игрока в партиях и истории: 'u12' аккаунт, 'g7' гость. */
export type PlayerKey = string
export const userKey = (id: number): PlayerKey => `u${id}`
export const guestKey = (id: number): PlayerKey => `g${id}`

/** Тот, кто садится за доску. */
export interface Player {
  who: PlayerKey
  name: string
  face: string
}
