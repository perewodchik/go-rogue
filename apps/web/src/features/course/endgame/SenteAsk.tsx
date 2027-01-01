// «Сэнтэ или готэ»: ответит ли соперник на отмеченный ход.
import { useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import { type AskProps, AskRow, Pick, useYouPlay } from './AskRow.tsx'
import { boardOf, SIZE } from './table.ts'

export function SenteAsk({ position, why, count, onNext }: AskProps) {
  const { t } = useI18n()
  const { point, isSente, due, line } = position.sente!
  const [said, setSaid] = useState<'sente' | 'gote'>()
  const setup = useMemo(() => boardOf(position), [position])
  const frames = useMemo(() => framesOf(setup, said ? line : '', SIZE), [setup, said, line])
  const isRight = said === (isSente ? 'sente' : 'gote')
  const title = useYouPlay(position.turn)
  const verdict = isSente ? t('Это сэнтэ.') : t('Это готэ.')
  const reason = isSente
    ? t(
        'Не ответит, и следующий ваш ход отнимет ещё {n} очко. Поэтому соперник закрывается, и очередь снова ваша.|Не ответит, и следующий ваш ход отнимет ещё {n} очка. Поэтому соперник закрывается, и очередь снова ваша.|Не ответит, и следующий ваш ход отнимет ещё {n} очков. Поэтому соперник закрывается, и очередь снова ваша.',
        { n: due },
      )
    : due
      ? t(
          'Угрозы почти нет: второй ход здесь даст вам только {n} очко. Соперник уйдёт в другое место.|Угрозы почти нет: второй ход здесь даст вам только {n} очка. Соперник уйдёт в другое место.|Угрозы почти нет: второй ход здесь даст вам только {n} очков. Соперник уйдёт в другое место.',
          { n: due },
        )
      : t('Угрозы нет: второй ход здесь ничего не даст. Соперник уйдёт в другое место.')
  return (
    <AskRow
      count={count}
      title={title}
      ask={t('Вы пойдёте на {point}. Придётся ли сопернику отвечать?', { point })}
      options={
        <Pick
          label={t('Варианты ответа')}
          list={[
            { value: 'sente' as const, text: t('Да, это сэнтэ') },
            { value: 'gote' as const, text: t('Нет, это готэ') },
          ]}
          chosen={said}
          onPick={(value) => said ?? setSaid(value)}
        />
      }
      note={
        said && {
          tone: isRight ? 'ok' : 'bad',
          title: `${isRight ? t('Верно.') : t('Нет.')} ${verdict}`,
          text: [reason, why && t(why)].filter(Boolean).join(' '),
        }
      }
      onNext={said ? () => onNext(isRight) : undefined}
    >
      <LessonBoard
        size={SIZE}
        frames={frames}
        at={frames.length - 1}
        setup={setup}
        label={title}
        letters={said ? {} : { [point]: 'A' }}
        isAsked={!said}
      />
    </AskRow>
  )
}
