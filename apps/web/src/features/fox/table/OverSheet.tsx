import { type Translator, useI18n } from '@tropa/i18n'
import type { FoxGame } from '@tropa/protocol'
import { Button } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { phraseText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { PairSheet, type PlayerPlate, Players, SheetEnd, SheetText } from '../../../table/index.ts'
import { toReplay } from '../core/record.ts'
import { resultWords } from '../core/words.ts'
import { plateOf } from './GameSheet.tsx'

function titleOf({ result, me }: FoxGame, { t }: Translator): string {
  if (result?.by === 'void') return t('Партия не засчитана')
  if (!result?.winner) return result?.by === 'score' ? t('Ничья') : t('Партия окончена')
  return result.winner === me ? t('Победа') : t('Не в этот раз')
}
/** Про ничью всё сказано в заголовке. */
function bodyOf(game: FoxGame, { t }: Translator): string {
  const { result, valid } = game
  if (result?.by === 'void')
    return t('Fox считает партии от {n} ходов. Эта закончилась раньше.', { n: valid })
  if (result?.by === 'other' && !result.winner)
    return t('Она закончилась, пока не было связи. Итог можно посмотреть в программе Fox.')
  return result?.by === 'score' && !result.winner ? '' : phraseText(resultWords(game))
}

/** Чем кончилась партия. */
export function OverSheet({ game, onLeave }: { game: FoxGame; onLeave(): void }) {
  const i18n = useI18n()
  const { t, num } = i18n
  const { me, moves, count } = game
  const body = bodyOf(game, i18n)
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    sheet.current!.querySelector<HTMLElement>('[data-main]')!.focus({ preventScroll: true })
  }, [])
  const plate = (color: 'B' | 'W'): PlayerPlate => ({
    ...plateOf(game, color),
    time: count?.points ? num(count.points[color]) : '',
  })
  return (
    <PairSheet ref={sheet}>
      <Players plates={{ B: plate('B'), W: plate('W') }} bottom={me} />
      <SheetText>
        <h2>{titleOf(game, i18n)}</h2>
        {body && <p>{body}</p>}
      </SheetText>
      {moves.length > 1 && (
        <Button onClick={() => open({ kind: 'replay', replay: toReplay(game) })}>
          {t('Пролистать партию')}
        </Button>
      )}
      <SheetEnd>
        <Button variant="primary" wide data-main onClick={onLeave}>
          {t('Дальше')}
        </Button>
      </SheetEnd>
    </PairSheet>
  )
}
