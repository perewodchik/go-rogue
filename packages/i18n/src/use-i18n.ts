import { useSyncExternalStore } from 'react'
import { i18n, type Translator } from './i18n.ts'

const now = () => i18n.now

/** Переводчик для компонента. После смены языка компонент рисуется заново. */
export const useI18n = (): Translator => useSyncExternalStore(i18n.subscribe, now, now)
