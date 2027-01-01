// Стол ученика: синяя ткань на рассвете, вид сверху. На нём лежит и «Практика», и разложенный сборник.
import { cx } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useEffect } from 'react'
import { artUrl } from '../../../model/index.ts'
import styles from './PracticeDesk.module.css'

const CLOTH = '#2c466e'

interface DeskProps {
  /** Во весь экран: меню висит над столом. */
  isPage?: boolean | undefined
  children: ReactNode
}
export default function PracticeDesk({ isPage, children }: DeskProps) {
  // Пелена под меню цвета стола.
  useEffect(() => {
    if (!isPage) return
    document.body.style.setProperty('--veil', CLOTH)
    return () => void document.body.style.removeProperty('--veil')
  }, [isPage])
  return (
    <div
      className={cx(styles['desk'], isPage && styles['whole'])}
      style={{ '--art': `url("${artUrl('table-dawn')}")` } as CSSProperties}
    >
      {children}
    </div>
  )
}
