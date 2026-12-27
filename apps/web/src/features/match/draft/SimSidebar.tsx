import { Button, Icon, Segmented, Switch } from '@tropa/ui'
import { useState } from 'react'
import { LookPicker, LookSwitches } from '../../../table/index.ts'
import type { BoardSize, SimMode, SimOptions } from './scenarios.ts'
import styles from './SimSidebar.module.css'

const MODES: { value: SimMode; label: string }[] = [
  { value: 'bot', label: 'Бот' },
  { value: 'friend', label: 'Друг' },
  { value: 'ogs', label: 'OGS' },
  { value: 'fox', label: 'Fox' },
]

const SIZES: { value: BoardSize; label: string }[] = [
  { value: 9, label: '9×9' },
  { value: 13, label: '13×13' },
  { value: 19, label: '19×19' },
]

const LOOK_TABS = [
  { value: 'scene', label: 'Сцена' },
  { value: 'board', label: 'Доска' },
  { value: 'stones', label: 'Камни' },
] as const

const SWITCHES = ['coords', 'land', 'light', 'sound'] as const

export interface SimSidebarProps {
  mode: SimMode
  size: BoardSize
  options: SimOptions
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onClose(): void
}

/** Сайдбар поверх стола (z-index выше сцены): режим соперника, размер доски, стрелки и подтверждение хода. */
export function SimSidebar(props: SimSidebarProps) {
  const { mode, size, options, onMode, onSize, onOptions, onClose } = props
  const [kind, setKind] = useState<'scene' | 'board' | 'stones'>('board')
  return (
    <div className={styles['backdrop']} onClick={onClose}>
      <aside className={styles['sidebar']} onClick={(event) => event.stopPropagation()}>
        <header className={styles['head']}>
          <h2>Настройки партии</h2>
          <button type="button" className={styles['close']} aria-label="Закрыть" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>

        <section className={styles['section']}>
          <h3>Режим и доска</h3>
          <div className={styles['stack']}>
            <span>Против кого</span>
            <Segmented label="Режим партии" options={MODES} value={mode} onChange={onMode} />
          </div>
          <div className={styles['row']}>
            <span>Доска</span>
            <Segmented label="Размер доски" options={SIZES} value={size} onChange={onSize} />
          </div>
        </section>

        <section className={styles['section']}>
          <h3>Управление на телефоне</h3>
          <div className={styles['switches']}>
            <Switch
              label="Клавиатура-стрелки (← ↑ ↓ →)"
              on={options.arrows}
              onChange={(arrows) => onOptions({ ...options, arrows })}
            />
            <Switch
              label="Подтверждение хода кнопкой"
              on={options.confirm}
              onChange={(confirm) => onOptions({ ...options, confirm })}
            />
          </div>
        </section>

        <section className={styles['section']}>
          <h3>Поле и звук</h3>
          <LookSwitches only={SWITCHES} className={styles['switches']} />
        </section>

        <section className={styles['section']}>
          <h3>Оформление стола</h3>
          <Segmented tabs label="Вид" options={LOOK_TABS} value={kind} onChange={setKind} />
          <LookPicker compact kind={kind} label="Оформление" />
        </section>

        <div className={styles['foot']}>
          <Button variant="primary" wide onClick={onClose}>
            Готово
          </Button>
        </div>
      </aside>
    </div>
  )
}
