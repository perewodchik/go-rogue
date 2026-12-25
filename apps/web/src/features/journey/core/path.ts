// Путь: события складываются в остановки. Остановка это экран или занятие, на котором человек был.
import type { JourneyStep } from '@tropa/protocol'
import { causeWords, gameWords, placeWords, sitWords, stepWords } from './words.ts'

export interface Stop {
  at: number
  /** Сколько здесь пробыл, без времени, пока вкладка была свёрнута. */
  ms: number
  kind: 'page' | 'sit'
  title: string
  /** Как сюда попал. */
  cause: string
  /** Главное, что здесь было. */
  facts: string[]
  tone?: 'ok' | 'bad'
  steps: JourneyStep[]
}

type Draft = Omit<Stop, 'ms' | 'facts' | 'tone'>

/** Что за остановка начинается с этого события. null: продолжается прежняя. */
function openStop(step: JourneyStep, last: Draft | undefined, risen: boolean): Draft | null {
  const { at, name, data = {}, page } = step
  if (name === 'page')
    return { at, kind: 'page', title: placeWords(String(data['to'])), cause: causeWords(data), steps: [] }
  if (name === 'sit') return { at, kind: 'sit', title: sitWords(data), cause: causeWords(data), steps: [] }
  // Встал из-за стола: снова тот экран, с которого ушёл заниматься.
  if (!last || risen) return { at, kind: 'page', title: placeWords(page), cause: '', steps: [] }
  return null
}

export function buildPath(steps: readonly JourneyStep[]): Stop[] {
  const drafts: Draft[] = []
  let risen = false
  for (const step of steps) {
    const isSilent = step.name === 'hide' || step.name === 'show'
    const next: Draft | null = isSilent && drafts.length ? null : openStop(step, drafts.at(-1), risen)
    if (next) drafts.push(next)
    // Открыл сайт и увидел первый экран: это одна остановка.
    if (
      next &&
      drafts.length === 2 &&
      drafts[0]!.steps.every(({ name }) => name === 'start' || name === 'profile')
    )
      next.steps.push(...drafts.shift()!.steps)
    drafts.at(-1)!.steps.push(step)
    risen = step.name === 'rise' || (risen && !next)
  }
  return joinSame(drafts).map((draft, i, drafts) => {
    const last = draft.steps.at(-1)!
    // Встал из-за стола: дальше он уже не здесь.
    const end = last.name === 'rise' ? last.at : (drafts[i + 1]?.at ?? last.at)
    return { ...draft, ms: Math.max(0, end - draft.at - hiddenIn(draft.steps, end)), ...sumUp(draft) }
  })
}

/** Обновил страницу или вернулся туда же: это одна остановка. */
function joinSame(drafts: Draft[]): Draft[] {
  const joined: Draft[] = []
  for (const draft of drafts) {
    const last = joined.at(-1)
    const isSame = last?.kind === 'page' && draft.kind === 'page' && last.title === draft.title
    if (isSame) last.steps.push(...draft.steps)
    else joined.push(draft)
  }
  return joined
}

function hiddenIn(steps: readonly JourneyStep[], end: number): number {
  let sum = 0
  let from = 0
  for (const { name, at } of steps) {
    if (name === 'hide') from ||= at
    else if (from) {
      sum += at - from
      from = 0
    }
  }
  return from ? sum + end - from : sum
}

function sumUp({ steps }: Draft): Pick<Stop, 'facts' | 'tone'> {
  const of = (name: string) => steps.filter((step) => step.name === name)
  const answers = of('answer')
  const right = answers.filter(({ data }) => data!['ok']).length
  const wrong = answers.length - right
  const step = of('step').findLast(({ data }) => data!['of'])?.data
  const games = of('game')
  const failed = [...of('error'), ...of('ask').filter(({ data }) => !data!['ok'])]
  const presses = of('press').length
  const facts = [
    step && `дошёл до шага ${step['at']} из ${step['of']}`,
    answers.length && `верно ${right}, ошибок ${wrong}`,
    !answers.length && of('stone').length && `камней ${of('stone').length}`,
    ...games.map(({ data }) => gameWords(data!)),
    of('help').length && `помощь ${of('help').length}`,
    of('done').length && 'пройдено',
    ...of('read').map(stepWords),
    ...of('gift').map(stepWords),
    ...['login', 'logout', 'skip', 'reset', 'hero', 'lang', 'level', 'resign', 'leave', 'install']
      .flatMap(of)
      .map(stepWords),
    ...of('ask').flatMap((ask) => (ask.data!['ok'] ? [stepWords(ask)] : [])),
    ...failed.map(stepWords),
    presses && `нажатий ${presses}`,
  ].filter((fact): fact is string => !!fact)
  const isGood = of('done').length > 0 || games.some(({ data }) => data!['won'] === true)
  const tone = failed.length ? 'bad' : isGood ? 'ok' : undefined
  return { facts: [...new Set(facts)], ...(tone && { tone }) }
}
