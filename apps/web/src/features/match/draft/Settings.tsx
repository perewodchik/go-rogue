import { Button, Icon, Segmented, Switch } from '@tropa/ui'
import { useState } from 'react'
import { readJson, writeJson } from '../../../platform/index.ts'
import { ChosenLook, LookPicker, LookSwitches } from '../../../table/index.ts'
import styles from './Drawer.module.css'
import type { BoardSize, NightChoice, SimMode, SimOptions } from './scenarios.ts'

const MODES: { value: SimMode; label: string }[] = [
  { value: 'bot', label: 'Бот' },
  { value: 'friend', label: 'Друг' },
  { value: 'ogs', label: 'OGS' },
  { value: 'fox', label: 'Fox' },
]
const SIZES = ([9, 13, 19] as const).map((value) => ({ value, label: `${value}×${value}` }))
const TABS = [
  { value: 'game', label: 'Игра' },
  { value: 'look', label: 'Вид' },
  { value: 'sim', label: 'Тест' },
] as const
export type SettingsTab = (typeof TABS)[number]['value']
/** Живой свет в симуляции включён всегда. */
const SWITCHES = ['coords', 'land', 'sound'] as const

export interface SettingsProps {
  /** Живёт дольше партии: на вкладке «Тест» её меняют. */
  tab: SettingsTab
  onTab(tab: SettingsTab): void
  mode: SimMode
  size: BoardSize
  options: SimOptions
  onMode(mode: SimMode): void
  onSize(size: BoardSize): void
  onOptions(next: SimOptions): void
  onRestart(): void
}
/** Игра, вид стола и выбор партии для пробы. */
export function Settings(props: SettingsProps) {
  const { tab, onTab } = props
  return (
    <>
      <Segmented
        tabs
        label="Настройки"
        className={styles['even']}
        options={TABS}
        value={tab}
        onChange={onTab}
      />
      {tab === 'game' ? (
        <GameSettings {...props} />
      ) : tab === 'sim' ? (
        <SimSettings {...props} />
      ) : (
        <Looks {...props} />
      )}
    </>
  )
}

const LOOKS = [
  { kind: 'scene', label: 'Стол' },
  { kind: 'board', label: 'Доска' },
  { kind: 'stones', label: 'Камни' },
] as const
const NIGHTS: { value: NightChoice; label: string }[] = [
  { value: 'auto', label: 'Авто' },
  { value: 'on', label: 'Да' },
  { value: 'off', label: 'Нет' },
]
const FOLDED = 'tropa.sim.folded'

/** Всё оформление подряд. Свёрнутое остаётся свёрнутым, а выбранное видно и так. */
function Looks({ options, onOptions }: SettingsProps) {
  const [folded, setFolded] = useState(() => readJson<string[]>(FOLDED) ?? [])
  const fold = (kind: string, isOpen: boolean) => {
    const rest = folded.filter((other) => other !== kind)
    const next = isOpen ? rest : [...rest, kind]
    writeJson(FOLDED, next)
    setFolded(next)
  }
  return (
    <div className={styles['looks']}>
      <div className={styles['night']}>
        <b>Тёмная тема</b>
        <Segmented
          label="Тёмная тема"
          options={NIGHTS}
          value={options.night}
          onChange={(night) => onOptions({ ...options, night })}
        />
      </div>
      {LOOKS.map(({ kind, label }) => {
        const isOpen = !folded.includes(kind)
        return (
          <section key={kind}>
            <h3>
              <button type="button" aria-expanded={isOpen} onClick={() => fold(kind, !isOpen)}>
                <Icon name="next" />
                <span>{label}</span>
                {!isOpen && <ChosenLook kind={kind} />}
              </button>
            </h3>
            {isOpen && <LookPicker compact kind={kind} label={label} />}
          </section>
        )
      })}
    </div>
  )
}

function GameSettings(props: SettingsProps) {
  const { mode, options, onOptions } = props
  return (
    <div className={styles['game']}>
      <section>
        <h3>Ход</h3>
        <Switch
          label="Подтверждать ход"
          on={options.confirm}
          onChange={(confirm) => onOptions({ ...options, confirm, arrows: confirm && options.arrows })}
        />
        <Switch
          label="Стрелки для хода"
          on={options.arrows}
          onChange={(arrows) => onOptions({ ...options, arrows, confirm: arrows || options.confirm })}
        />
        {mode !== 'bot' && (
          <Switch
            label="Стук в конце времени"
            on={options.hurry}
            onChange={(hurry) => onOptions({ ...options, hurry })}
          />
        )}
        {mode !== 'bot' && (
          <Switch
            label="Сообщения соперника"
            on={options.letters}
            onChange={(letters) => onOptions({ ...options, letters })}
          />
        )}
      </section>
      <section>
        <h3>Доска и звук</h3>
        <LookSwitches only={SWITCHES} />
      </section>
    </div>
  )
}

/** Чего в настоящей партии не будет: с кем и на какой доске пробуем. */
function SimSettings({ mode, size, onMode, onSize, onRestart }: SettingsProps) {
  return (
    <div className={styles['game']}>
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
