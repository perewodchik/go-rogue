// Панель разработчика: управлять тропой, видеть партию изнутри, менять прогресс.
// Пока не нажали F1, её не видно. Второе нажатие прячет.
import { cx } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { readJson, writeJson } from '../../platform/index.ts'
import styles from './DebugPanel.module.css'
import { Act } from './parts.tsx'
import { ProgressTab } from './progress/ProgressTab.tsx'
import { TableTab } from './table/TableTab.tsx'
import { TrailTab } from './trail/TrailTab.tsx'

const TABS = { trail: 'Тропа', table: 'Стол', progress: 'Прогресс' }
interface Look {
  isRight: boolean
  tab: keyof typeof TABS
}
const KEY = 'tropa.debug.look'

export function DebugPanel() {
  const [look, setLook] = useState<Look>(() => ({
    isRight: false,
    tab: 'trail',
    ...readJson<Partial<Look>>(KEY),
  }))
  const [isOpen, setOpen] = useState(false)
  const change = (next: Partial<Look>) => setLook((old) => ({ ...old, ...next }))
  useEffect(() => writeJson(KEY, look), [look])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'F1') return
      event.preventDefault()
      setOpen((old) => !old)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  const { isRight, tab } = look
  useRoom(isOpen, isRight)
  if (!isOpen) return null
  return createPortal(
    <aside className={cx(styles['panel'], isRight && styles['right'])} aria-label="Отладка" data-own-escape>
      <header className={styles['head']}>
        {Object.entries(TABS).map(([id, title]) => (
          <Act key={id} aria-pressed={id === tab} onClick={() => change({ tab: id as Look['tab'] })}>
            {title}
          </Act>
        ))}
        <span />
        <Act title="Перенести на другую сторону" onClick={() => change({ isRight: !isRight })}>
          {isRight ? '⇤' : '⇥'}
        </Act>
        <Act title="Спрятать, F1" onClick={() => setOpen(false)}>
          ✕
        </Act>
      </header>
      <div className={styles['body']}>
        {tab === 'trail' && <TrailTab />}
        {tab === 'table' && <TableTab />}
        {tab === 'progress' && <ProgressTab />}
      </div>
    </aside>,
    document.body,
  )
}

/** На широком окне игра сдвигается и вся видна рядом с панелью. На узком панель ложится поверх. */
function useRoom(isOpen: boolean, isRight: boolean): void {
  useEffect(() => {
    if (!isOpen) return
    document.body.dataset['debug'] = isRight ? 'right' : 'left'
    dispatchEvent(new Event('resize'))
    return () => {
      delete document.body.dataset['debug']
      dispatchEvent(new Event('resize'))
    }
  }, [isOpen, isRight])
}
