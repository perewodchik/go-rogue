// Экзамен главы: задачи и теория вперемешку по темам. В зачёт идёт первый ответ, пересдают сразу.
import { type District, type ExamQuestion, findLesson, topicOfLesson } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import {
  currentStep,
  examMark,
  exerciseOf,
  finishStep,
  getSaved,
  isExamPassed,
  isPassed,
  findStep,
  judge,
  shuffle,
  skipPast,
  takeQuestions,
  type Verdict,
} from '../../model/index.ts'
import { close, markFresh, open } from '../../nav/index.ts'
import { type Desk, nextLabel, type SheetContent } from '../../table/index.ts'
import { ExamSummary, type WeakTopic } from './ExamSummary.tsx'
import { disguise, markSolved } from './exercises.ts'
import { runSteps } from './run-steps.ts'
import type { Step } from './teaching.ts'

/** Урок, который учит считать доску такого размера. */
const countingLesson = (size: number) => (size === 9 ? '2.32' : size === 13 ? '3.39' : '4.29')

export async function takeExam(desk: Desk, district: District, id: string): Promise<void> {
  for (;;) {
    const { tasks, count, theory } = takeQuestions(district)
    const seed = Date.now() % 97
    const steps: Step[] = [
      ...tasks.map((ref, i) => disguise(exerciseOf(ref)!, seed + i * 5)),
      ...(count ? [{ kind: 'count', position: count, about: countingLesson(count.size) } as const] : []),
      ...theory.map((question) => theoryStep(question, district.stage)),
    ]
    const answers: boolean[] = []
    const mix = { exam: true, onAnswer: (clean: boolean) => void answers.push(clean) } as const
    await runSteps(steps, { desk, mentor: district.teacher, mix })
    markSolved(tasks)
    const lessons = [...tasks, ...(count ? [{ lesson: countingLesson(count.size) }] : []), ...theory].map(
      ({ lesson }) => lesson,
    )
    const missed = lessons.filter((_, i) => !answers[i])
    if (!(await showResult(desk, district, id, judge(answers), weakTopics(missed)))) return
  }
}

/** Доска при вопросе пустая: положение на ней подсказало бы ответ. */
function theoryStep({ lesson, question, right, wrong, explanation }: ExamQuestion, stage: number): Step {
  const options = shuffle([right, ...wrong], Math.random)
  const size = stage < 3 ? 9 : 19
  return {
    kind: 'choice',
    position: { text: '', size, black: [], white: [], moves: [], labels: {}, marks: [] },
    before: [],
    question,
    options,
    right: options.indexOf(right),
    explanation,
    about: lesson,
  }
}

/** Две темы, где ошибок больше всего, и урок, с которого начать повторение. */
export function weakTopics(missed: string[]): WeakTopic[] {
  const found = new Map<string, WeakTopic & { misses: number }>()
  for (const id of missed) {
    const topic = topicOfLesson(id)
    if (!topic) continue
    const known = found.get(topic.id)
    if (known) known.misses++
    else found.set(topic.id, { topic, lesson: findLesson(id)!, misses: 1 })
  }
  return [...found.values()].sort((a, b) => b.misses - a.misses).slice(0, 2)
}

/** true: сдавать ещё раз. */
async function showResult(
  desk: Desk,
  district: District,
  id: string,
  verdict: Verdict,
  weak: WeakTopic[],
): Promise<boolean> {
  const { t } = i18n.now
  const { passed } = verdict
  const isFresh = passed && !isExamPassed(getSaved(), district)
  const isNew = !isPassed(getSaved(), findStep(id)!)
  if (passed) finishStep(id, examMark(district))
  // Не сдал: к хозяину всё равно пускаем, а экзамен ждёт позади открытым.
  else if (isNew) skipPast(id)
  if (isFresh) desk.cheer()
  if (passed && isNew) markFresh(id)
  const next = isNew ? currentStep(getSaved()) : undefined
  const words: SheetContent = passed
    ? {
        title: t('Экзамен сдан'),
        body: isFresh ? t('Печать района теперь стоит в сводке главы.') : '',
        go: next ? nextLabel(next) : t('На тропу'),
        ...(next && { alt: t('На тропу') }),
      }
    : {
        title: t('Пока не сдан'),
        body: t('Дорога дальше открыта и так.'),
        go: t('Сдать ещё раз'),
        alt: t('На тропу'),
      }
  const answer = await desk.ask({
    mentor: { who: district.teacher },
    ...words,
    onward: passed && !!next,
    foot: (choose) => (
      <ExamSummary verdict={verdict} weak={weak} onLearn={(lesson) => choose(`lesson:${lesson}`)} />
    ),
    pinned: true,
  })
  if (!passed && answer !== 'alt' && !String(answer).startsWith('lesson:')) return true
  close({ screen: 'trail' })
  if (typeof answer === 'string' && answer.startsWith('lesson:'))
    open({ kind: 'step', step: answer.slice(7) })
  else if (next && answer !== 'alt') open({ kind: 'step', step: next.id })
  return false
}
