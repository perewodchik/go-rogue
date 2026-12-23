// Смесь: темы вперемешку и без названий. Уйти можно в любой момент, остаток дождётся.
import { type District, findTopic, topicOfLesson, topics } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { chooseMix, exerciseOf, getSaved, type OpenMix, openMix, saveMix } from '../../model/index.ts'
import type { ExerciseRef } from '@tropa/content'
import { close, open } from '../../nav/index.ts'
import type { Desk } from '../../table/index.ts'
import { disguise, markSolved } from './exercises.ts'
import { levelOf } from './lesson.tsx'
import { type MixRow, MixSummary } from './MixSummary.tsx'
import { endingOf } from './problems.tsx'
import { runSteps } from './run-steps.ts'
import { manualPage } from './teaching.ts'

/** Смесь, которую бросили на середине, или новая. */
export function prepareMix(items?: ExerciseRef[]): OpenMix {
  const old = items ? null : openMix()
  const refs = old?.items ?? (items?.length ? items : chooseMix(getSaved(), Date.now()))
  return {
    items: refs.filter((ref) => exerciseOf(ref)),
    res: old?.res ?? [],
    was: old?.was ?? Object.fromEntries(topics.map((topic) => [topic.id, levelOf(topic)])),
  }
}

export async function solveMix(desk: Desk, { teacher }: District, mix: OpenMix): Promise<void> {
  const { items, was } = mix
  const results = [...mix.res]
  const keep = (solved: number) =>
    saveMix(solved < items.length ? { items: items.slice(solved), res: [...results], was } : null)
  const seed = Date.now() % 97
  let at = 0
  keep(0)
  await runSteps(
    items.map((ref, k) => disguise(exerciseOf(ref)!, seed + k * 5)),
    {
      desk,
      mentor: teacher,
      before: mix.res.length,
      mix: {
        onAnswer(clean) {
          results.push([topicOfLesson(items[at]!.lesson)?.id, clean ? 1 : 0])
          keep(++at)
        },
      },
    },
  )
  markSolved(items)
  await summarize(desk, teacher, results, was)
}

async function summarize(
  desk: Desk,
  who: District['teacher'],
  results: OpenMix['res'],
  was: OpenMix['was'],
): Promise<void> {
  const { t } = i18n.now
  const clean = results.filter(([, good]) => good).length
  const worse = clean < results.length
  const more = chooseMix(getSaved(), Date.now())
  const answer = await desk.ask({
    mentor: { who },
    ...endingOf({ asked: results.length, clean }),
    ...(worse && {
      body: t('Темы, где вышло хуже, стоят первыми. Нажмите, чтобы открыть страницу учебника.'),
    }),
    foot: (choose) => <MixSummary rows={rowsOf(results, was)} onRead={(id) => choose(`page:${id}`)} />,
    pinned: true,
    alt: more.length ? t('Ещё одна смесь') : undefined,
  })
  if (answer === 'alt') return open({ kind: 'mix', items: chooseMix(getSaved(), Date.now()) })
  const page = typeof answer === 'string' && answer.startsWith('page:') && findTopic(answer.slice(5))
  close(page ? manualPage(page) : undefined)
}

/** Ответы по темам: где вышло хуже, тот выше. */
function rowsOf(results: OpenMix['res'], was: OpenMix['was']): MixRow[] {
  const rows = new Map<string, MixRow>()
  for (const [id, good] of results) {
    const topic = id && findTopic(id)
    if (!topic) continue
    const row = rows.get(id) ?? { topic, clean: 0, asked: 0, was: was[id] }
    rows.set(id, { ...row, clean: row.clean + good, asked: row.asked + 1 })
  }
  return [...rows.values()].sort((a, b) => a.clean / a.asked - b.clean / b.asked)
}
