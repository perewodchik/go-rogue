// Вопрос занятия: куда пойти, какая группа слабая или на какой ход обязаны ответить.
import { type Translator, useI18n } from '@tropa/i18n'
import { useMemo } from 'react'
import { turnAfter } from '../positions.ts'
import { type Choice, ChoiceAsk } from '../where/ChoiceAsk.tsx'
import { choiceOf } from '../where/reason.ts'
import { type Answer, type Position, split } from './table.ts'

const ASKS: Record<Position['ask'], string> = {
  move: 'Куда пойдёте? Последний ход соперника отмечен точкой.',
  group: 'Буквы стоят на группах, одна заметно слабее остальных. Нажмите на неё.',
  force: 'Один из ходов соперник не может пропустить. Какой?',
}

interface AttackAskProps {
  position: Position
  why: string
  count: string
  onNext(isClean: boolean): void
}
export function AttackAsk({ position, why, count, onNext }: AttackAskProps) {
  const translator = useI18n()
  const { t } = translator
  const { ask, setup, answers } = position
  const choices = useMemo(
    () => answers.map((answer) => TELLS[ask](translator, answer, t(why))),
    [translator, t, ask, answers, why],
  )
  const isBlack = turnAfter(setup) === 'B'
  const title =
    ask === 'group'
      ? t('Какая группа слабее всех?')
      : isBlack
        ? t('Вы играете чёрными')
        : t('Вы играете белыми')
  return <ChoiceAsk {...{ setup, title, choices, count, onNext }} ask={t(ASKS[ask])} />
}

const TELLS: Record<Position['ask'], (translator: Translator, answer: Answer, why: string) => Choice> = {
  // Второй верный ход объясняет себя сам: он почти не хуже лучшего.
  move: (translator, answer, why) =>
    choiceOf(translator, answer, answer.isGood && !answer.best ? why : undefined),
  group: ({ t }, { point, isGood = false, stones }, why) => ({
    ...{ point, isGood, line: '' },
    stones: split(stones!),
    signs: split(stones!),
    verdict: isGood ? t('Верно') : t('Эта группа крепче'),
    why: isGood ? why : t('Снять обведённые камни сопернику почти не удастся. Есть группа слабее.'),
  }),
  force: ({ t }, { point, isGood = false, reply, due }, why) => {
    const n = Math.max(1, Math.round(due!))
    return {
      ...{ point, isGood, signs: [] },
      line: isGood ? `${point} ${reply}` : point,
      verdict: isGood ? t('Обязаны ответить') : t('Можно не отвечать'),
      why: isGood
        ? `${t('Пропустит ход и потеряет около {n} очка.|Пропустит ход и потеряет около {n} очков.|Пропустит ход и потеряет около {n} очков.', { n })} ${why}`
        : t(
            'Соперник уйдёт в другое место и потеряет здесь не больше {n} очка.|Соперник уйдёт в другое место и потеряет здесь не больше {n} очков.|Соперник уйдёт в другое место и потеряет здесь не больше {n} очков.',
            { n },
          ),
    }
  },
}
