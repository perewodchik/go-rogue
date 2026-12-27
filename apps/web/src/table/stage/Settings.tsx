import { useI18n } from '@tropa/i18n'
import { Icon, Segmented, Switch } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { readJson, writeJson } from '../../platform/index.ts'
import { ChosenLook, LookPicker } from '../LookPicker.tsx'
import { LookSwitches } from '../LookSwitches.tsx'
import { TonePicker } from '../TonePicker.tsx'
import styles from './Drawer.module.css'
import { setStageOptions, useStageOptions } from './options.ts'

export type SettingsTab = 'game' | 'look' | 'extra'
const SWITCHES = ['coords', 'land', 'sound'] as const

export interface SettingsProps {
  tab: SettingsTab
  onTab(tab: SettingsTab): void
  /** Соперник живой: есть чат и часы. */
  isOnline: boolean
  /** Вкладка, которой нет в обычной партии. */
  extra?: { label: string; content: ReactNode } | undefined
}
/** Игра и вид стола. */
export function Settings({ tab, onTab, isOnline, extra }: SettingsProps) {
  const { t } = useI18n()
  return (
    <>
      <Segmented
        tabs
        label={t('Настройки')}
        className={styles['even']}
        options={[
          { value: 'game', label: t('Игра') },
          { value: 'look', label: t('Вид') },
          ...(extra ? [{ value: 'extra' as const, label: extra.label }] : []),
        ]}
        value={tab}
        onChange={onTab}
      />
      {tab === 'look' ? (
        <Looks />
      ) : tab === 'extra' && extra ? (
        <div className={styles['game']}>
          <section className={styles['sim']}>{extra.content}</section>
        </div>
      ) : (
        <GameSettings isOnline={isOnline} />
      )}
    </>
  )
}

const FOLDED = 'tropa.table.folded'
/** Всё оформление подряд. Свёрнутое остаётся свёрнутым, а выбранное видно и так. */
function Looks() {
  const { t } = useI18n()
  const [folded, setFolded] = useState(() => readJson<string[]>(FOLDED) ?? [])
  const looks = [
    { kind: 'scene', label: t('Стол') },
    { kind: 'board', label: t('Доска') },
    { kind: 'stones', label: t('Камни') },
  ] as const
  const fold = (kind: string, isOpen: boolean) => {
    const rest = folded.filter((other) => other !== kind)
    const next = isOpen ? rest : [...rest, kind]
    writeJson(FOLDED, next)
    setFolded(next)
  }
  return (
    <div className={styles['looks']}>
      <div className={styles['night']}>
        <b>{t('Тема')}</b>
        <TonePicker />
      </div>
      {looks.map(({ kind, label }) => {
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

function GameSettings({ isOnline }: { isOnline: boolean }) {
  const { t } = useI18n()
  const { arrows, confirm, letters, hurry } = useStageOptions()
  return (
    <div className={styles['game']}>
      <section>
        <h3>{t('Ход')}</h3>
        <Switch
          label={t('Подтверждать ход')}
          on={confirm}
          onChange={(confirm) => setStageOptions({ confirm, arrows: confirm && arrows })}
        />
        <Switch
          label={t('Стрелки для хода')}
          on={arrows}
          onChange={(arrows) => setStageOptions({ arrows, confirm: arrows || confirm })}
        />
        {isOnline && (
          <>
            <Switch
              label={t('Стук в конце времени')}
              on={hurry}
              onChange={(hurry) => setStageOptions({ hurry })}
            />
            <Switch
              label={t('Сообщения соперника')}
              on={letters}
              onChange={(letters) => setStageOptions({ letters })}
            />
          </>
        )}
      </section>
      <section>
        <h3>{t('Доска и звук')}</h3>
        <LookSwitches only={SWITCHES} />
      </section>
    </div>
  )
}
