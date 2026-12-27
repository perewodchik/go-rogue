import { Button, Chips, Segmented, Switch } from '@tropa/ui'
import { useState } from 'react'
import { LookPicker, LookSwitches } from '../../../table/index.ts'
import styles from './Drawer.module.css'
import type { BoardSize, SimMode, SimOptions } from './scenarios.ts'

const MODES: { value: SimMode; label: string }[] = [
  { value: 'bot', label: 'Бот' },
  { value: 'friend', label: 'Друг' },
  { value: 'ogs', label: 'OGS' },
  { value: 'fox', label: 'Fox' },
]
const SIZES = ([9, 13, 19] as const).map((value) => ({ value, label: `${value}×${value}` }))
const TABS = [
  { value: 'game', label: 'Игра' },
  { value: 'scene', label: 'Стол' },
  { value: 'board', label: 'Доска' },
  { value: 'stones', label: 'Камни' },
] as const
type Tab = (typeof TABS)[number]['value']
/** Живой свет в симуляции включён всегда. */
const SWITCHES = ['coords', 'land', 'sound'] as const

export interface SettingsProps {
  mode: SimMode
  size: BoardSize
  options: SimOptions
  terms: readonly string[]
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onRestart(): void
}
/** Одна вкладка за раз, поэтому всё помещается без прокрутки. */
export function Settings(props: SettingsProps) {
  const [tab, setTab] = useState<Tab>('game')
  return (
    <>
      <Segmented
        tabs
        label="Настройки"
        className={styles['even']}
        options={TABS}
        value={tab}
        onChange={setTab}
      />
      {tab === 'game' ? (
        <GameSettings {...props} />
      ) : (
        <LookPicker compact kind={tab} label={TABS.find(({ value }) => value === tab)!.label} />
      )}
    </>
  )
}

function GameSettings(props: SettingsProps) {
  const { mode, size, options, terms, onMode, onSize, onOptions, onRestart } = props
  return (
    <div className={styles['game']}>
      <section>
        <h3>Ход</h3>
        <Switch
          label="Подтверждать ход кнопкой"
          on={options.confirm}
          onChange={(confirm) => onOptions({ confirm, arrows: confirm && options.arrows })}
        />
        <Switch
          label="Стрелки для прицела"
          on={options.arrows}
          onChange={(arrows) => onOptions({ arrows, confirm: arrows || options.confirm })}
        />
      </section>
      <section>
        <h3>Доска и звук</h3>
        <LookSwitches only={SWITCHES} />
      </section>
      <section className={styles['terms']}>
        <h3>Условия</h3>
        <Chips items={terms} />
      </section>
      <section className={styles['sim']}>
        <h3>Симуляция: партия начнётся заново</h3>
        <Segmented
          label="Соперник"
          className={styles['even']}
          options={MODES}
          value={mode}
          onChange={onMode}
        />
        <Segmented label="Доска" className={styles['even']} options={SIZES} value={size} onChange={onSize} />
        <Button wide onClick={onRestart}>
          Начать заново
        </Button>
      </section>
    </div>
  )
}
