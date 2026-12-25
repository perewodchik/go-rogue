import { useI18n } from '@tropa/i18n'
import { Switch } from '@tropa/ui'
import { setSetting, useSettings } from '../model/index.ts'

export type LookSwitch = 'coords' | 'light' | 'land' | 'sound'

export function LookSwitches({ only, className }: { only: readonly LookSwitch[]; className?: string }) {
  const { t } = useI18n()
  const settings = useSettings()
  const labels: Record<LookSwitch, string> = {
    coords: t('Координаты на доске'),
    light: t('Живой свет на столе'),
    land: t('Подсветка территории'),
    sound: t('Стук камней'),
  }
  return (
    <div className={className}>
      {only.map((key) => (
        <Switch key={key} label={labels[key]} on={settings[key]} onChange={(on) => setSetting(key, on)} />
      ))}
    </div>
  )
}
