// «Доиграйте»: соперник отвечает лучшим ходом, ход с потерей сразу видно и можно вернуть.
import { useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { LessonBoard } from '../FigureBoard.tsx'
import { type AskProps, AskRow, useYouPlay } from './AskRow.tsx'
import { leadWords } from './prices.ts'
import { SIZE } from './table.ts'
import { useEndgame } from './use-endgame.ts'

export function PlayAsk({ position, why, count, onNext }: AskProps) {
  const { t } = useI18n()
  const { slip, isOver, isStart, isMine, misses, hasPassed, ...play } = useEndgame(position)
  const title = useYouPlay(position.turn)
  const lead = position.leads[position.turn === 'B' ? 0 : 1]
  const note = slip
    ? {
        tone: 'bad' as const,
        title: t('Потеря: {n} очко.|Потеря: {n} очка.|Потеря: {n} очков.', { n: slip.loss }),
        text: t('Есть ход лучше.'),
      }
    : isOver
      ? {
          tone: 'ok' as const,
          title: misses ? t('Готово.') : t('Без потерь.'),
          text: [why && t(why), leadWords(t, lead)].filter(Boolean).join(' '),
        }
      : undefined
  const status = isMine
    ? hasPassed
      ? t('Соперник спасовал. Ваш ход.')
      : t('Ваш ход.')
    : t('Соперник отвечает…')
  return (
    <AskRow
      count={count}
      title={title}
      ask={isStart || isOver || slip ? t('Возьмите всё, что ещё осталось на границах.') : status}
      note={note}
      extra={slip && <Button onClick={play.back}>{t('Попробовать ещё раз')}</Button>}
      onNext={isOver ? () => onNext(!misses) : undefined}
    >
      <LessonBoard
        size={SIZE}
        frames={play.frames}
        at={play.frames.length - 1}
        setup={play.setup}
        label={title}
        isAsked={!isOver}
        onPick={play.pick}
        aim={(name) => (play.canPlay(name) ? position.turn : null)}
      />
    </AskRow>
  )
}
