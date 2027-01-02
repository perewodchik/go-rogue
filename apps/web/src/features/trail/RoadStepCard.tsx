// Карточка шага: что внутри, главная кнопка, ссылки. У закрытого сказано, что пройти сначала.
import { articleOf, manualIndex, route, topicOfLesson } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import {
  currentStep,
  findStep,
  isDone,
  notesAt,
  type RouteStep,
  type Saved,
  stepTitle,
} from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { noteLinks, openPage } from './book-links.ts'
import type { Frame } from './layout/frame.ts'
import type { TaggedStop } from './layout/types.ts'
import { skipStep } from './skip-action.ts'
import { StepAbout } from './StepAbout.tsx'
import { StepCard } from './StepCard.tsx'
import { actionOf } from './texts.ts'
import styles from './StepAbout.module.css'

export function RoadStepCard({ stop, state, frame }: { stop: TaggedStop; state: Saved; frame: Frame }) {
  const i18n = useI18n()
  const step = findStep(stop.id)!
  const label = actionOf(state, step, i18n)
  const skip = skipStep(state, step, i18n)
  const notes = step.kind === 'duel' && stop.notes ? noteLinks(notesAt(state, step.id).have, i18n) : []
  return (
    <StepCard
      at={stop}
      frame={frame}
      action={label === null ? null : { label, run: () => open({ kind: 'step', step: step.id }) }}
      links={skip ? [...notes, skip] : notes}
      book={bookOf(state, step, i18n)}
    >
      <StepAbout step={step} />
      {stop.notes && <NotesAbout {...stop.notes} />}
      {label === null && <p className={styles['small']}>{whatFirst(state, step, i18n)}</p>}
    </StepCard>
  )
}
function NotesAbout({ have, all, text }: NonNullable<TaggedStop['notes']>) {
  const { t } = useI18n()
  return (
    <p className={styles['small']}>
      {text}
      {have < all && `. ${t('Новую дают за победу.')}`}
    </p>
  )
}
/** «Сначала «X» и ещё N шагов». */
function whatFirst(state: Saved, step: RouteStep, { t }: Translator): string {
  const now = currentStep(state)!
  const between = route.indexOf(step) - route.indexOf(now) - 1
  const title = t(stepTitle(now))
  if (between <= 0) return t('Сначала «{t}».', { t: title })
  return t('Сначала «{t}» и ещё {n} шаг.|Сначала «{t}» и ещё {n} шага.|Сначала «{t}» и ещё {n} шагов.', {
    t: title,
    n: between,
  })
}
/** У пройденного урока есть страница справочника. */
function bookOf(state: Saved, step: RouteStep, { t }: Translator) {
  if (step.kind !== 'lesson' || !isDone(state, step.id)) return undefined
  const page = articleOf(step.id) ?? topicOfLesson(step.id)?.page
  if (!page || !manualIndex[page]) return undefined
  const isRead = !!state.read[`manual/${page}`]
  const label = isRead ? t('Страница справочника, прочитана') : t('Страница справочника')
  return { label, isRead, run: () => openPage(page) }
}
