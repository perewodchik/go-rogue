// Задачи урока, темы и повторение ошибок. От урока отличаются тем, что объяснять уже нечего.
import { type District, type ExerciseRef, findTopic, problemSteps, topicOfLesson } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { exerciseOf, finishStep } from '../../model/index.ts'
import { close } from '../../nav/index.ts'
import type { Choice, Desk, SheetContent } from '../../table/index.ts'
import { homeOf, markSolved } from './exercises.ts'
import { CountedTopic, NamedTopic } from './NamedTopic.tsx'
import { type Outcome, runSteps } from './run-steps.ts'
import { SourceNote } from './SourceNote.tsx'
import { manualPage, type Step } from './teaching.ts'

/** Заголовок итога. Ошибки уже лежат на повторении, об этом не говорим. */
export function endingOf({ asked, clean }: Outcome): SheetContent {
  const { t } = i18n.now
  return {
    title: clean === asked ? t('Всё с первого раза') : t('Все задачи решены'),
    body: clean === asked ? '' : t('Трудные ещё раз встретятся в повторении.'),
    go: t('Готово'),
  }
}
async function finish(
  desk: Desk,
  { teacher }: District,
  outcome: Outcome,
  more?: SheetContent,
): Promise<Choice> {
  const answer = await desk.ask({ mentor: { who: teacher }, ...endingOf(outcome), ...more })
  if (answer !== 'alt') close()
  return answer
}

/** Задачи одного урока: источники выводятся один раз в конце на итоговом экране. */
export async function solveLessonProblems(desk: Desk, lesson: string): Promise<void> {
  const district = homeOf(lesson)
  const topic = topicOfLesson(lesson)
  const steps = problemSteps(lesson)
  const sources = [...new Set(steps.flatMap((s) => (s.kind === 'solve' && s.source ? [s.source] : [])))]
  const outcome = await runSteps(steps, { desk, mentor: district.teacher })
  finishStep(`drill-${lesson}`)
  // Считаем решённое только в темах: здесь решено всё.
  const foot =
    topic || sources.length
      ? () => (
          <>
            {topic && <NamedTopic topic={topic} />}
            {sources.length > 0 && <SourceNote sources={sources} />}
          </>
        )
      : undefined
  await finish(desk, district, outcome, { foot })
}

/** Несколько задач одной темы. */
export async function solveTopic(desk: Desk, id: string, refs: ExerciseRef[]): Promise<void> {
  const topic = findTopic(id)!
  const district = homeOf(refs[0]!.lesson)
  const steps = refs.map(exerciseOf).filter((step) => !!step)
  const outcome = await runSteps(steps, { desk, mentor: district.teacher })
  markSolved(refs)
  const answer = await finish(desk, district, outcome, {
    foot: () => <CountedTopic topic={topic} />,
    alt: i18n.now.t('Страница справочника'),
  })
  if (answer === 'alt') close(manualPage(topic))
}

/** Всё, где ошибались и ещё не решили с первого раза. */
export async function solveMistakes(desk: Desk, district: District, refs: ExerciseRef[]): Promise<void> {
  const steps = refs.flatMap((ref): Step[] => {
    const step = exerciseOf(ref)
    return step ? [{ ...step, ref }] : []
  })
  await finish(desk, district, await runSteps(steps, { desk, mentor: district.teacher }))
}
