import { useI18n } from '@tropa/i18n'
import { Segmented } from '@tropa/ui'
import { setSetting, type Tone, useSettings } from '../model/index.ts'

const TONES: { value: Tone; label: string }[] = [
  { value: 'light', label: 'Светлая' },
  { value: 'dark', label: 'Тёмная' },
  { value: 'auto', label: 'Авто' },
]
/** Светлое или тёмное приложение вместе со столом. */
export function TonePicker() {
  const { t } = useI18n()
  const { tone } = useSettings()
  const options = TONES.map(({ value, label }) => ({ value, label: t(label) }))
  return (
    <Segmented
      label={t('Тема')}
      options={options}
      value={tone}
      onChange={(tone) => setSetting('tone', tone)}
    />
  )
}
