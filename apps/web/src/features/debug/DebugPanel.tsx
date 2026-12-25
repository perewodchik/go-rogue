// Панель разработчика: управлять тропой, видеть партию изнутри, менять прогресс.
// Пока не нажали F1, её не видно. Второе нажатие прячет. Лежит поверх игры, её таскают за шапку.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@tropa/ui'
import { readJson, writeJson } from '../../platform/index.ts'
import { BookTab } from './book/BookTab.tsx'
import styles from './DebugPanel.module.css'
import { dragging, placeAt, type Spot } from './drag.ts'
import { Act } from './parts.tsx'
import { ProgressTab } from './progress/ProgressTab.tsx'
import { TableTab } from './table/TableTab.tsx'
import { TrailTab } from './trail/TrailTab.tsx'

const TABS = { trail: 'Тропа', book: 'Книга', table: 'Стол', progress: 'Прогресс' }
interface Look {
  spot: Spot
  tab: keyof typeof TABS
}
const KEY = 'tropa.debug.look'

export function DebugPanel() {
  const [look, setLook] = useState<Look>(() => ({
    spot: { x: 16, y: 16 },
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
  const { spot, tab } = look
  if (!isOpen) return null
  return createPortal(
    <aside className={styles['panel']} style={placeAt(spot)} aria-label="Отладка" data-own-escape>
      <header
        className={styles['head']}
        title="Перетащить"
        onPointerDown={dragging((spot) => change({ spot }))}
      >
        <i aria-hidden>⠿</i>
        <b>Отладка</b>
        <kbd>F1</kbd>
        <Act title="Спрятать, F1" aria-label="Спрятать" onClick={() => setOpen(false)}>
          <Icon name="close" />
        </Act>
      </header>
      <nav className={styles['tabs']} aria-label="Разделы отладки">
        {Object.entries(TABS).map(([id, title]) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === tab}
            onClick={() => change({ tab: id as Look['tab'] })}
          >
            {title}
          </button>
        ))}
      </nav>
      <div className={styles['body']}>
        {tab === 'trail' && <TrailTab />}
        {tab === 'book' && <BookTab />}
        {tab === 'table' && <TableTab />}
        {tab === 'progress' && <ProgressTab />}
      </div>
    </aside>,
    document.body,
  )
}
