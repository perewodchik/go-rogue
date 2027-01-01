// Одно задание курса «Конец партии»: вид зависит от позиции.
import { type Translator, useI18n } from '@tropa/i18n'
import { useMemo } from 'react'
import { type Choice, ChoiceAsk } from '../where/ChoiceAsk.tsx'
import { type AskProps, useYouPlay } from './AskRow.tsx'
import { PlayAsk } from './PlayAsk.tsx'
import { PriceAsk } from './PriceAsk.tsx'
import { SenteAsk } from './SenteAsk.tsx'
import { boardOf, type Kind, type Look, type Option, positionOf, SIZE } from './table.ts'

interface EndgameAskProps extends Omit<AskProps, 'position'> {
  look: Look
}
export function EndgameAsk({ look, ...rest }: EndgameAskProps) {
  const position = useMemo(() => positionOf(look), [look])
  const Ask = ASKS[position.ask]
  return <Ask position={position} {...rest} />
}

function ChooseAsk({ position, why, count, onNext }: AskProps) {
  const translator = useI18n()
  const { t } = translator
  const title = useYouPlay(position.turn)
  const choices = useMemo(
    () => position.options!.map((option) => choiceOf(translator, option, why)),
    [translator, position, why],
  )
  return (
    <ChoiceAsk
      size={SIZE}
      setup={boardOf(position)}
      ask={t('Куда пойти, чтобы не потерять ни очка?')}
      {...{ title, choices, count, onNext }}
    />
  )
}
const ASKS = { choose: ChooseAsk, price: PriceAsk, sente: SenteAsk, play: PlayAsk }

const DEAD: Record<Exclude<Kind, 'live'>, string> = {
  dame: 'Ничей пункт: очков он не даёт никому.',
  own: 'Это уже ваша земля. Ход внутрь только займёт ваше же очко.',
  foe: 'Это земля соперника. Ваш камень здесь не выживет и станет пленником.',
}
function choiceOf({ t }: Translator, { point, loss, kind, price, sente }: Option, why?: string): Choice {
  const isGood = !loss
  const worth =
    kind === 'live'
      ? [
          t(
            'Здесь разница между вашим ходом и ходом соперника {n} очко.|Здесь разница между вашим ходом и ходом соперника {n} очка.|Здесь разница между вашим ходом и ходом соперника {n} очков.',
            { n: price! },
          ),
          sente === 'mine' && t('И это ваше сэнтэ: соперник ответит.'),
          sente === 'theirs' && t('Сюда хотел пойти соперник, и вам пришлось бы отвечать.'),
        ]
      : [t(DEAD[kind])]
  return {
    ...{ point, isGood, signs: [], line: point },
    verdict: isGood ? t('Верно') : t('Потеря: {n} очко|Потеря: {n} очка|Потеря: {n} очков', { n: loss }),
    why: [...worth, isGood && why && t(why)].filter(Boolean).join(' '),
  }
}
