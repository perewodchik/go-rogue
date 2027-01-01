// Стол ученика: синяя ткань на рассвете, вид сверху. На нём лежит и «Практика», и разложенный сборник.
import { cx } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { artUrl, useIsNight } from '../../../model/index.ts'
import styles from './PracticeDesk.module.css'

/** Ткань под рисунком. Ночью та же, приглушённая, как рисунок: см. --scene-filter. */
const CLOTH = { day: '#2c466e', night: '#131a27' }

interface DeskProps {
  /** Во весь экран: меню висит над столом. */
  isPage?: boolean | undefined
  children: ReactNode
}
export default function PracticeDesk({ isPage, children }: DeskProps) {
  const cloth = CLOTH[useIsNight() ? 'night' : 'day']
  // Пелена под меню цвета стола.
  useEffect(() => {
    if (!isPage) return
    document.body.style.setProperty('--veil', cloth)
    return () => void document.body.style.removeProperty('--veil')
  }, [isPage, cloth])
  return (
    <div
      className={cx(styles['desk'], isPage && styles['whole'])}
      style={{ '--art': `url("${artUrl('table-dawn')}")`, '--cloth-blue': cloth } as CSSProperties}
    >
      {children}
    </div>
  )
}
