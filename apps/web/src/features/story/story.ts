// Порядок реплик в сцене. Рисует её StoryScreen.
import type { PersonId, SkipLevel, Story, StoryAnswer, StoryLine } from '@tropa/content'

export type Beat =
  | { kind: 'line'; who: PersonId; text: string; last: boolean }
  | { kind: 'question'; who: PersonId; answers: StoryAnswer[] }
export interface StoryState {
  /** null: сцена кончилась. */
  beat: Beat | null
  /** Какая по счёту строка сцены идёт. */
  at: number
  /** Вопрос, который спросят после ответа на прошлый. */
  then: StoryLine | null
  /** Кто уже говорил, по порядку появления. */
  cast: PersonId[]
  /** Чья реплика звучала последней: пока игрок отвечает, этот человек ждёт. */
  speaker: PersonId | null
  /** С какого места начать тому, кто уже играет. */
  level: SkipLevel | null
}

const isLast = (story: Story, at: number) => at === story.lines.length - 1

function show(state: StoryState, line: StoryLine, last: boolean): StoryState {
  const beat: Beat = line.ask
    ? { kind: 'question', who: line.who, answers: line.ask }
    : { kind: 'line', who: line.who, text: line.text, last }
  if (beat.kind === 'question') return { ...state, beat }
  const cast = state.cast.includes(beat.who) ? state.cast : [...state.cast, beat.who]
  return { ...state, beat, cast, speaker: beat.who }
}

export const startStory = (story: Story): StoryState =>
  show(
    { beat: null, at: 0, then: null, cast: [], speaker: null, level: null },
    story.lines[0]!,
    isLast(story, 0),
  )

/** answer: что ответил игрок, если его спросили. */
export function nextBeat(story: Story, state: StoryState, answer?: StoryAnswer): StoryState {
  const { beat, at } = state
  if (beat?.kind === 'question' && answer) {
    const then = answer.then ?? null
    const told = { ...state, then, level: answer.level ?? state.level }
    return show(told, { who: beat.who, text: answer.reply }, isLast(story, at) && !then)
  }
  if (state.then) return show({ ...state, then: null }, state.then, false)
  const line = story.lines[at + 1]
  return line ? show({ ...state, at: at + 1 }, line, isLast(story, at + 1)) : { ...state, beat: null }
}
