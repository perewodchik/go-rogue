// «Сколько стоит ход»: человек называет разницу двух исходов, потом доска показывает оба.
import { type Color } from '@tropa/go'
import { type Translator, useI18n } from '@tropa/i18n'
import { useMemo, useState } from 'react'
import { LessonBoard } from '../FigureBoard.tsx'
import { framesOf } from '../positions.ts'
import { type AskProps, AskRow, Pick } from './AskRow.tsx'
import { leadWords, pricesAround } from './prices.ts'
import { boardOf, SIZE, split } from './table.ts'

export function PriceAsk({ position, why, count, onNext }: AskProps) {
  const { t } = useI18n()
  const { leads, price } = position
  const { gap, points, black, white } = price!
  const [said, setSaid] = useState<number>()
  const [isClean, setClean] = useState(true)
  const [first, setFirst] = useState<Color>('B')
  const isSolved = said === gap
  const letters = useMemo(() => Object.fromEntries(split(points).map((point) => [point, '×'])), [points])
  const setup = useMemo(() => boardOf(position, first), [position, first])
  const line = isSolved ? (first === 'B' ? black : white) : ''
  const frames = useMemo(() => framesOf(setup, line, SIZE), [setup, line])
  const pick = (value: number) => {
    if (isSolved) return
    setSaid(value)
    if (value !== gap) setClean(false)
  }
  const title = t('Сколько стоит ход в отмеченном месте?')
  const lead = first === 'B' ? leads[0] : leads[1]
  return (
    <AskRow
      count={count}
      title={title}
      ask={
        isSolved
          ? t('Посмотрите оба исхода.')
          : t(
              'Сыграйте место в уме дважды: первыми идут чёрные, потом белые. На сколько очков разойдётся счёт?',
            )
      }
      options={
        isSolved ? (
          <Outcomes {...{ first, setFirst }} />
        ) : (
          <Pick
            label={t('Варианты ответа')}
            list={pricesAround(gap).map((value) => ({ value, text: String(value) }))}
            chosen={said}
            onPick={pick}
          />
        )
      }
      note={said === undefined ? undefined : noteOf(t, { said, gap, lead, why })}
      onNext={isSolved ? () => onNext(isClean) : undefined}
    >
      <LessonBoard
        size={SIZE}
        frames={frames}
        at={frames.length - 1}
        setup={setup}
        label={title}
        letters={isSolved ? {} : letters}
        isAsked={!isSolved}
      />
    </AskRow>
  )
}

/** Какой из двух исходов показать. */
function Outcomes({ first, setFirst }: { first: Color; setFirst(color: Color): void }) {
  const { t } = useI18n()
  return (
    <Pick<Color>
      label={t('Кто ходит первым')}
      list={[
        { value: 'B', text: t('Первыми чёрные') },
        { value: 'W', text: t('Первыми белые') },
      ]}
      chosen={first}
      onPick={setFirst}
    />
  )
}
interface Said {
  said: number
  gap: number
  lead: number
  why: string | undefined
}
function noteOf(t: Translator['t'], { said, gap, lead, why }: Said) {
  if (said !== gap)
    return {
      tone: 'bad' as const,
      title: said < gap ? t('Больше.') : t('Меньше.'),
      text: t('Снятый камень даёт два очка: сам камень и пункт под ним.'),
    }
  return {
    tone: 'ok' as const,
    title: t('Верно: {n} очко.|Верно: {n} очка.|Верно: {n} очков.', { n: gap }),
    text: [leadWords(t, lead), why && t(why)].filter(Boolean).join(' '),
  }
}
