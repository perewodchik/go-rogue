import type { DistrictId } from '@tropa/content'
import { currentDistrict, useSaved, useSettings } from '../../model/index.ts'
import { paintAs, usePlace } from '../../nav/index.ts'

/** Чьими цветами сейчас покрашено приложение и как перекрасить его, пока открыт каталог. */
export function usePaint(): [theme: string, paint: (theme: string) => void] {
  const painted = usePlace((place) => place.paint)
  const chosen = useSettings().theme
  const here = useSaved((saved) => currentDistrict(saved).id)
  // Район и его цвета зовутся одинаково.
  return [painted ?? (chosen === 'auto' ? here : chosen), (theme) => paintAs(theme as DistrictId)]
}
