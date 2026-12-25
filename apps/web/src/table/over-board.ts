import { createContext, useContext } from 'react'

/** Лист стоит над доской: телефон, доска внизу, под большим пальцем. */
export const OverBoard = createContext(false)
export const useOverBoard = (): boolean => useContext(OverBoard)
