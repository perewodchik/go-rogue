// Какое занятие какой экран открывает. Новый вид занятия: строка в nav/places.ts и строка здесь.
import { type ReactNode, useEffect } from 'react'
import { LessonScreen, type Studies } from '../features/lesson/index.ts'
import { MatchScreen } from '../features/match/index.ts'
import { StoryScreen } from '../features/story/index.ts'
import { findStep } from '../model/index.ts'
import { type Activity, close } from '../nav/index.ts'

type Screens = { [Kind in Activity['kind']]: (activity: Extract<Activity, { kind: Kind }>) => ReactNode }

const study = (activity: Studies) => <LessonScreen activity={activity} />

const match = (activity: Activity) => <MatchScreen activity={activity} />

const SCREENS: Screens = {
  step(activity) {
    const kind = findStep(activity.step)?.kind
    if (kind === 'story') return <StoryScreen step={activity.step} />
    return kind === 'lesson' ? study(activity) : match(activity)
  },
  problems: study,
  topic: study,
  mistakes: study,
  mix: study,
  position: match,
  free: match,
  resume: match,
  game: () => <Later />,
}

/** Партии по ссылке и записи появятся на этапе 8. Пока возвращаемся туда, откуда пришли. */
function Later() {
  useEffect(() => close(), [])
  return null
}

export function ActivityScreen({ activity }: { activity: Activity }) {
  const show = SCREENS[activity.kind] as (activity: Activity) => ReactNode
  return show(activity)
}
