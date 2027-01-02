// Стол ученика во весь экран: синяя ткань на рассвете, меню висит над ней.
// На нём лежит и «Практика», и разложенный сборник.
import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { artUrl, useIsNight } from '../../model/index.ts'
import styles from './PracticeDesk.module.css'

/** Ткань под рисунком. Ночью та же, приглушённая, как рисунок: см. --scene-filter. */
const CLOTH = { day: '#2c466e', night: '#131a27' }

export function PracticeDesk({ children }: { children: ReactNode }) {
  const cloth = CLOTH[useIsNight() ? 'night' : 'day']
  // Пелена под меню цвета стола.
  useEffect(() => {
    document.body.style.setProperty('--veil', cloth)
    return () => void document.body.style.removeProperty('--veil')
  }, [cloth])
  return (
    <div
      className={styles['desk']}
      style={{ '--art': `url("${artUrl('table-dawn')}")`, '--cloth-blue': cloth } as CSSProperties}
    >
      {children}
    </div>
  )
}
