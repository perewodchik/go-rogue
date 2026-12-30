// Чем кончилась партия на Fox.
import { type Translator, useI18n } from '@tropa/i18n'
import type { FoxGame } from '@tropa/protocol'
import { Button } from '@tropa/ui'
import { phraseText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { StageKeys, StageWords } from '../../../table/index.ts'
import { useHall } from '../core/halls.ts'
import { toReplay } from '../core/record.ts'
import { act, useFox } from '../core/session.ts'
import { resultWords } from '../core/words.ts'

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

export function Over({ game }: { game: FoxGame }) {
  const i18n = useI18n()
  return <StageWords title={titleOf(game, i18n)} body={bodyOf(game, i18n)} />
}

/** Искать ещё можно, пока мы на связи: в том же зале, что и в прошлый раз. */
function useNextHall(): number | null {
  const view = useFox((state) => state.view)
  const hall = useHall(view?.halls ?? [])
  return view?.status === 'on' && hall ? hall.id : null
}

export function OverKeys({ game, onLeave }: { game: FoxGame; onLeave(): void }) {
  const { t } = useI18n()
  const hall = useNextHall()
  return (
    <StageKeys>
      {game.moves.length > 1 && (
        <Button onClick={() => open({ kind: 'replay', replay: toReplay(game) })}>{t('Пролистать')}</Button>
      )}
      {hall !== null && (
        <Button
          onClick={() => {
            onLeave()
            // Не вышло: на вкладке будет видно почему.
            act({ type: 'find', hall }).catch(() => {})
          }}
        >
          {t('Искать ещё')}
        </Button>
      )}
      <Button variant="primary" data-main onClick={onLeave}>
        {t('Дальше')}
      </Button>
    </StageKeys>
  )
}
