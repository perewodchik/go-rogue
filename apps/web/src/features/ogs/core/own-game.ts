// Своя партия, которая ещё идёт: к ней можно вернуться с вкладки.
import { create } from 'zustand'

export interface OwnGame {
  id: number
  foe: string
}
export const useOwnGame = create<{ game: OwnGame | null }>()(() => ({ game: null }))
export const setOwnGame = (game: OwnGame): void => useOwnGame.setState({ game })
export function forgetOwnGame(id: number): void {
  if (useOwnGame.getState().game?.id === id) useOwnGame.setState({ game: null })
}
