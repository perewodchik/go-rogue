import { applyTheme, findTheme } from '@tropa/ui'
import { useLayoutEffect } from 'react'
import { currentDistrict, trailTheme, useIsNight, useSaved } from '../model/index.ts'
import { usePlace } from '../nav/index.ts'

/** Красит страницу, днём и ночью по-своему. На тропе цвет от района, в других местах можно выбрать свой. */
export function useAppTheme(): void {
  const { route, activity, paint } = usePlace()
  const chosen = useSaved((state) => state.set.theme)
  const here = useSaved((state) => currentDistrict(state).id)
  const own = chosen === 'auto' ? null : chosen
  const page = route.screen === 'trail' ? (route.district ?? here) : (own ?? here)
  // Каталог дизайн-системы красит всё приложение, даже если цвета выбраны в мастерской.
  const isPainted = activity ? !own : route.screen === 'dev'
  const theme = paint && isPainted ? paint : page
  const isNight = useIsNight()
  const isTrail = route.screen === 'trail' && !activity
  useLayoutEffect(
    () => applyTheme(isTrail ? trailTheme(theme, isNight) : findTheme(theme, isNight)),
    [theme, isNight, isTrail],
  )
}
