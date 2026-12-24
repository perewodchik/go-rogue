import type { District } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Icon } from '@tropa/ui'
import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useState } from 'react'
import { useStore } from 'zustand'
import { close, paintAs, useEscape } from '../nav/index.ts'
import { Cheer } from './Cheer.tsx'
import { sitAt } from './current.ts'
import type { Desk } from './desk.ts'
import { LookTray } from './LookTray.tsx'
import { SceneHost } from './SceneHost.tsx'
import styles from './TableScreen.module.css'

export interface TableScreenProps {
  desk: Desk
  /** Чьи стол и цвета, если человек не выбрал свои. */
  district: Pick<District, 'id' | 'scene'>
  /** Подпись выхода. Без неё «На тропу». */
  leaveLabel?: string
  onLeave?(): void
  /** Клавиши экрана: приходят раньше, чем их получит доска. */
  onKey?(event: KeyboardEvent): void
  /** Лист. */
  children: ReactNode
}

/** Экран со столом: доска и лист рядом, на узком окне лист снизу. */
export function TableScreen({ desk, district, leaveLabel, onLeave, onKey, children }: TableScreenProps) {
  const { t } = useI18n()
  const [choosing, setChoosing] = useState(false)
  const cheers = useStore(desk.state, (state) => state.cheers)
  useLayoutEffect(() => paintAs(district.id), [district.id])
  useEffect(() => sitAt(desk), [desk])
  const leave = () => {
    desk.leave()
    if (onLeave) onLeave()
    else close()
  }
  useEscape(leave)
  useEscape(choosing ? () => setChoosing(false) : null)
  return (
    <div className={styles['stage']} onKeyDownCapture={onKey}>
      {/* Первый щелчок мимо панели закрывает её, а не ставит камень. */}
      <div
        onClickCapture={(event) => {
          if (!choosing) return
          event.stopPropagation()
          setChoosing(false)
        }}
      >
        <SceneHost table={desk.table} home={district.scene} takesFocus />
      </div>
      <button type="button" className={styles['leave']} onClick={leave}>
        <Icon name="leave" />
        {leaveLabel ?? t('На тропу')}
      </button>
      <button
        type="button"
        className={styles['look']}
        aria-expanded={choosing}
        onClick={() => setChoosing(!choosing)}
      >
        <Icon name="palette" />
        {t('Вид')}
      </button>
      {/* В «Виде» стрелки выбирают образец. */}
      {choosing && (
        <div data-tray>
          <LookTray onClose={() => setChoosing(false)} />
        </div>
      )}
      <div inert={choosing}>{children}</div>
      {cheers > 0 && <Cheer key={cheers} />}
    </div>
  )
}
