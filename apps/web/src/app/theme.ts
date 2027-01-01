import { applyTheme, findTheme } from '@tropa/ui'
import { useLayoutEffect } from 'react'
import { currentDistrict, pageTheme, trailTheme, useIsNight, useSaved } from '../model/index.ts'
import { usePlace } from '../nav/index.ts'

/**
 * Красит страницу, днём и ночью по-своему. Цвет от района или один на всё приложение: выбирают в мастерской.
 * На тропе от района в любом случае остаются земля и дорога: они продолжают рисунок места.
 */
export function useAppTheme(): void {
  const { route, activity, paint } = usePlace()
  const chosen = useSaved((state) => state.set.theme)
  const here = useSaved((state) => currentDistrict(state).id)
  const district = route.screen === 'trail' ? (route.district ?? here) : here
  // Каталог дизайн-системы красит всё приложение, даже если цвета выбраны в мастерской.
  const isPainted = activity ? chosen === 'auto' : route.screen === 'dev'
  const isTrail = route.screen === 'trail' && !activity
  const theme = isTrail ? district : paint && isPainted ? paint : pageTheme(chosen, district)
  const isNight = useIsNight()
  useLayoutEffect(
    () => applyTheme(isTrail ? trailTheme(theme, isNight) : findTheme(theme, isNight)),
    [theme, isNight, isTrail, chosen],
  )
}
