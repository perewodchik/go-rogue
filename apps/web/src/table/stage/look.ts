import { useIsNight, useSettings } from '../../model/index.ts'
import { stonePaint } from './stone-paint.ts'

/** Тон стола и цвета камней. Остальные цвета приходят от района, дневные или ночные. */
export function useStageLook() {
  const isNight = useIsNight()
  const { stones } = useSettings()
  return { 'data-tone': isNight ? 'dark' : undefined, style: stonePaint(stones) }
}
