import { applyTheme, findTheme } from '@tropa/ui'
import { useLayoutEffect } from 'react'
import { currentDistrict, useSaved } from '../model/index.ts'
import { usePlace } from '../nav/index.ts'

/** Красит страницу. На тропе цвет всегда от района, в остальных местах можно выбрать свой. */
export function useAppTheme(): void {
  const { route, activity, paint } = usePlace()
  const chosen = useSaved((state) => state.set.theme)
  const here = useSaved((state) => currentDistrict(state).id)
  const own = chosen === 'auto' ? null : chosen
  const page = route.screen === 'trail' ? (route.district ?? here) : (own ?? here)
  // Каталог дизайн-системы красит всё приложение, даже если цвета выбраны в мастерской.
  const isPainted = activity ? !own : route.screen === 'dev'
  const theme = paint && isPainted ? paint : page
  useLayoutEffect(() => applyTheme(findTheme(theme)), [theme])
}
