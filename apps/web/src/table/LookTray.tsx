import { useI18n } from '@tropa/i18n'
import { Button, Segmented } from '@tropa/ui'
import { useState } from 'react'
import { LookPicker, PiecesPicker } from './LookPicker.tsx'
import { LookSwitches } from './LookSwitches.tsx'
import styles from './LookTray.module.css'
import { TonePicker } from './TonePicker.tsx'

const SWITCHES = ['coords', 'light', 'land', 'sound'] as const
/** В уроке территорию не спрятать: по ней учат. */
const IN_LESSON = ['coords', 'light', 'sound'] as const

/** «Вид» за столом. Одна вкладка за раз, поэтому всё помещается без прокрутки. */
export function LookTray({ teaches, onClose }: { teaches?: boolean; onClose(): void }) {
  const { t } = useI18n()
  const [kind, setKind] = useState<'scene' | 'pieces'>('scene')
  const tabs = [
    { value: 'scene', label: t('Стол') },
    { value: 'pieces', label: t('Доска и камни') },
  ] as const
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
      {kind === 'scene' ? <LookPicker compact kind="scene" label={t('Стол')} /> : <PiecesPicker />}
      <LookSwitches only={teaches ? IN_LESSON : SWITCHES} className={styles['switches']} />
    </div>
  )
}
