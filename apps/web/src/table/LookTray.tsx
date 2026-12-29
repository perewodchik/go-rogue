import { useI18n } from '@tropa/i18n'
import { Button, Segmented } from '@tropa/ui'
import { useState } from 'react'
import { LookPicker } from './LookPicker.tsx'
import { LookSwitches } from './LookSwitches.tsx'
import styles from './LookTray.module.css'
import { TonePicker } from './TonePicker.tsx'

const SWITCHES = ['coords', 'light', 'land', 'sound'] as const
/** В уроке территорию не спрятать: по ней учат. */
const IN_LESSON = ['coords', 'light', 'sound'] as const

/** «Вид» за столом. Одна вкладка за раз, поэтому всё помещается без прокрутки. */
export function LookTray({ teaches, onClose }: { teaches?: boolean; onClose(): void }) {
  const { t } = useI18n()
  const [kind, setKind] = useState<'scene' | 'board' | 'stones'>('scene')
  const names = { scene: t('Сцена'), board: t('Доска'), stones: t('Камни') }
  const tabs = (['scene', 'board', 'stones'] as const).map((value) => ({ value, label: names[value] }))
  return (
    <div className={styles['tray']}>
      <header>
        <Segmented tabs label={t('Вид')} options={tabs} value={kind} onChange={setKind} />
        <Button onClick={onClose}>{t('Готово')}</Button>
      </header>
      <div className={styles['tone']}>
        <b>{t('Тема')}</b>
        <TonePicker />
      </div>
      <LookPicker compact kind={kind} label={names[kind]} />
      <LookSwitches only={teaches ? IN_LESSON : SWITCHES} className={styles['switches']} />
    </div>
  )
}
