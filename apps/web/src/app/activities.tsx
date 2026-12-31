// Какое занятие какой экран открывает. Новый вид занятия: строка в nav/places.ts и строка здесь.
import type { ReactNode } from 'react'
import { FoxScreen } from '../features/fox/index.ts'
import { FriendScreen } from '../features/friend/index.ts'
import { LessonScreen, type Studies } from '../features/lesson/index.ts'
import { LifeScreen, PracticeScreen } from '../features/life/index.ts'
import { MatchScreen } from '../features/match/index.ts'
import { LiveScreen } from '../features/ogs/index.ts'
import { LinkedGameScreen, ReplayScreen } from '../features/records/index.ts'
import { StoryScreen } from '../features/story/index.ts'
import { findStep, getSaved, hasTalkAhead } from '../model/index.ts'
import type { Activity } from '../nav/index.ts'

type Screens = { [Kind in Activity['kind']]: (activity: Extract<Activity, { kind: Kind }>) => ReactNode }

const study = (activity: Studies) => <LessonScreen activity={activity} />

const match = (activity: Activity) => <MatchScreen activity={activity} />

const SCREENS: Screens = {
  step(activity) {
    const step = findStep(activity.step)!
    const { kind } = step
    if (kind === 'story' || hasTalkAhead(getSaved(), step)) return <StoryScreen step={activity.step} />
    if (kind === 'tasks' && step.practice) return <PracticeScreen stop={step} />
    return kind === 'duel' ? match(activity) : study(activity)
  },
  problems: study,
  set: study,
  topic: study,
  mistakes: study,
  mix: study,
  life: ({ book, problem }) => <LifeScreen book={book} problem={problem} />,
  position: match,
  free: match,
  resume: match,
  game: ({ id, back }) => (
    <LinkedGameScreen
      id={id}
      back={back}
      table={(game, back, look) => <FriendScreen game={game} back={back} onLook={look} />}
    />
  ),
  live: ({ id }) => <LiveScreen id={id} />,
  fox: () => <FoxScreen />,
  replay: ({ replay, back }) => <ReplayScreen replay={replay} back={back} />,
}

export function ActivityScreen({ activity }: { activity: Activity }) {
  const show = SCREENS[activity.kind] as (activity: Activity) => ReactNode
  return show(activity)
}
