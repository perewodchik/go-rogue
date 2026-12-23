// Какое занятие какой экран открывает. Новый вид занятия: строка в nav/places.ts и строка здесь.
import { type ReactNode, useEffect } from 'react'
import { LessonScreen, type Studies } from '../features/lesson/index.ts'
import { StoryScreen } from '../features/story/index.ts'
import { findStep } from '../model/index.ts'
import { type Activity, close } from '../nav/index.ts'

type Screens = { [Kind in Activity['kind']]: (activity: Extract<Activity, { kind: Kind }>) => ReactNode }

const study = (activity: Studies) => <LessonScreen activity={activity} />

const SCREENS: Screens = {
  step(activity) {
    const kind = findStep(activity.step)?.kind
    if (kind === 'story') return <StoryScreen step={activity.step} />
    return kind === 'lesson' ? study(activity) : <Later />
  },
  problems: study,
  topic: study,
  mistakes: study,
  mix: study,
  position: () => <Later />,
  free: () => <Later />,
  resume: () => <Later />,
  game: () => <Later />,
}

/** Партии появятся на этапах 6 и 8. Пока возвращаемся туда, откуда пришли. */
function Later() {
  useEffect(() => close(), [])
  return null
}

export function ActivityScreen({ activity }: { activity: Activity }) {
  const show = SCREENS[activity.kind] as (activity: Activity) => ReactNode
  return show(activity)
}
