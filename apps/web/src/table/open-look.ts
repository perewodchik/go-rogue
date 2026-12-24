import { createContext, useContext } from 'react'

/** Открывает «Вид». Нужен, когда кнопку «Вид» экран держит у себя. */
export const OpenLook = createContext<() => void>(() => {})
export const useOpenLook = (): (() => void) => useContext(OpenLook)
