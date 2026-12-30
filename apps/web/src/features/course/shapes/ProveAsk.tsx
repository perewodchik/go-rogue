// «Докажите»: позицию доигрывают на доске. Бывает, что ход не нужен, тогда так и говорят.
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { useMemo } from 'react'
import { Foot } from '../corners/Foot.tsx'
import { LessonBoard } from '../FigureBoard.tsx'
import type { Prove } from './lesson.ts'
import { statusOf, viewOf } from './shape.ts'
import { type Outcome, usePlay } from './use-play.ts'
import styles from '../corners/corners.module.css'

interface ProveAskProps {
  task: Prove
  count: string
  /** isClean: ни одного лишнего хода. */
  onNext(isClean: boolean): void
}
export function ProveAsk({ task, count, onNext }: ProveAskProps) {
  const { t } = useI18n()
  const play = usePlay(task)
  const { outcome, isMine, isStart, isClean, color } = play
  const view = useMemo(() => viewOf(task), [task])
  const title = color === 'B' ? t('Вы играете чёрными') : t('Вы играете белыми')
  const isWon = outcome === 'won'
  return (
    <div className={styles['row']}>
      <LessonBoard
        frames={play.frames}
        at={play.frames.length - 1}
        setup={play.setup}
        shown={view}
        label={title}
        isAsked={!isWon}
        onPick={play.pick}
        aim={(name) => (play.canPlay(name) ? color : null)}
      />
      <div className={styles['side']}>
        <div className={styles['content']}>
          <p className={styles['count']}>{count}</p>
          <h3>{title}</h3>
          <Goal task={task} />
          {outcome === 'play' && !isStart && (
            <p role="status">{isMine ? t('Ваш ход.') : t('Соперник отвечает…')}</p>
          )}
          <Verdict outcome={outcome} why={task.why} status={statusOf(task)} />
        </div>
        {isStart && outcome === 'play' && <Button onClick={play.pass}>{t('Ходить не надо')}</Button>}
        {outcome !== 'play' && !isWon && <Button onClick={play.again}>{t('Попробовать ещё раз')}</Button>}
      </div>
      <Foot onNext={isWon ? () => onNext(isClean) : undefined} />
    </div>
  )
}

function Goal({ task: { side, color = 'B' } }: { task: Prove }) {
  const { t } = useI18n()
  const text =
    side === 'own'
      ? t(
          'Ваша группа окружена. Сходите на доске так, чтобы она жила. Если ход ничего не меняет, скажите об этом.',
        )
      : color === 'B'
        ? t(
            'Чёрная группа окружена. Сходите на доске так, чтобы её убить. Если ход ничего не меняет, скажите об этом.',
          )
        : t(
            'Белая группа окружена. Сходите на доске так, чтобы её убить. Если ход ничего не меняет, скажите об этом.',
          )
  return <p>{text}</p>
}

interface VerdictProps {
  outcome: Outcome
  why: string
  status: ReturnType<typeof statusOf>
}
function Verdict({ outcome, why, status }: VerdictProps) {
  const { t } = useI18n()
  if (outcome === 'play') return null
  if (outcome === 'won')
    return (
      <NoteBox tone="ok" role="status">
        <b>{t('Верно.')}</b> {t(why)}
      </NoteBox>
    )
  const said = {
    lost: t('Так не выйдет. Посмотрите на ответ соперника и попробуйте другой ход.'),
    needed: t('Ход здесь нужен: если пропустить его, соперник пойдёт первым и всё решит.'),
    idler: status === 'dead' ? t('Группа мертва и без этого хода.') : t('Группа жива и без этого хода.'),
  }[outcome]
  return (
    <NoteBox tone="bad" role="status">
      {said}
    </NoteBox>
  )
}
