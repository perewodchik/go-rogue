// Почему ход хорош или плох: словами о том, что измерено на доске.
import type { Translator } from '@tropa/i18n'
import type { Choice } from './ChoiceAsk.tsx'
import type { Option } from './positions.ts'

const PARTS = [
  'в левом верхнем углу',
  'наверху',
  'в правом верхнем углу',
  'на левой стороне',
  'в центре',
  'на правой стороне',
  'в левом нижнем углу',
  'внизу',
  'в правом нижнем углу',
]
const GROUPS = {
  lost: 'Обведённый камень тогда скорее всего погибнет.|Обведённые камни тогда скорее всего погибнут.|Обведённые камни тогда скорее всего погибнут.',
  weak: 'Обведённому камню тогда придётся туго.|Обведённым камням тогда придётся туго.|Обведённым камням тогда придётся туго.',
  free: 'Обведённый камень соперника тогда окрепнет.|Обведённые камни соперника тогда окрепнут.|Обведённые камни соперника тогда окрепнут.',
}

export function reasonOf({ t }: Translator, { point, isGood, reply, fact, best }: Option): string {
  if (best) return t('Почти не хуже, чем {point}.', { point: best })
  const first = !isGood
    ? t('Соперник ответит на {point}.', { point: reply! })
    : reply === point
      ? t('Сюда хотел пойти и соперник.')
      : t('Если уйти, соперник пойдёт на {point}.', { point: reply! })
  const { group, area } = fact!
  return [
    first,
    group && t(GROUPS[group.kind], { n: group.stones.split(' ').length }),
    area &&
      t(
        'Разница {where}: около {n} очка.|Разница {where}: около {n} очков.|Разница {where}: около {n} очков.',
        {
          where: t(PARTS[area.part]!),
          n: area.points,
        },
      ),
  ]
    .filter(Boolean)
    .join(' ')
}

export function costOf({ t }: Translator, { loss, isGood, best }: Option): string {
  if (isGood) return best ? t('Хороший ход') : t('Лучший ход')
  return lossText(t, Math.round(loss))
}
const LOSS = 'Теряет примерно {k} очко|Теряет примерно {k} очка|Теряет примерно {k} очков'
const lossText = (t: Translator['t'], n: number) => t(LOSS, { n, k: n })

/** Вариант на доске: виден ответ соперника на ошибку, спорные камни обведены. why: свои слова о ходе. */
export function choiceOf(translator: Translator, answer: Option, why?: string): Choice {
  const { point, isGood = false, reply, fact } = answer
  return {
    point,
    isGood,
    line: isGood ? point : `${point} ${reply}`,
    signs: fact?.group?.stones.split(' ') ?? [],
    verdict: costOf(translator, answer),
    why: why ?? reasonOf(translator, answer),
  }
}
