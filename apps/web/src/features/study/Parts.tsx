import { useI18n } from '@tropa/i18n'
import { Segmented } from '@tropa/ui'
import { BoardPart } from './BoardPart.tsx'
import { BranchesPart } from './BranchesPart.tsx'
import { type Part, setStudyOptions, useStudyOptions } from './options.ts'
import styles from './Parts.module.css'
import { ScorePart } from './ScorePart.tsx'
import type { StudySession } from './session.ts'

const PARTS = { score: ScorePart, branches: BranchesPart, board: BoardPart }

/** Оценка, ветки и доска. Мало места: по одному разделу. Много: все подряд. */
export function Parts({ session, isRoomy }: { session: StudySession; isRoomy: boolean }) {
  const { t } = useI18n()
  const part = useStudyOptions((options) => options.part)
  if (isRoomy)
    return (
      <>
        <ScorePart session={session} />
        <BranchesPart session={session} />
        <BoardPart session={session} />
      </>
    )
  const Shown = PARTS[part]
  return (
    <>
      <Segmented<Part>
        tabs
        width="fill"
        label={t('Разделы разбора')}
        className={styles['tabs']}
        options={[
          { value: 'score', label: t('Оценка') },
          { value: 'branches', label: t('Ветки') },
          { value: 'board', label: t('Доска') },
        ]}
        value={part}
        onChange={(part) => setStudyOptions({ part })}
      />
      <Shown session={session} />
    </>
  )
}
