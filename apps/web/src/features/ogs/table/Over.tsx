// Чем кончилась партия на OGS.
import { type Translator, useI18n } from '@tropa/i18n'
import { Button, ButtonLink } from '@tropa/ui'
import { phraseText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { StageKeys, StageWords } from '../../../table/index.ts'
import type { GameShot } from '../core/OgsGame.ts'
import { gameAddress, isCanceled, toReplay, winnerOf } from '../core/record.ts'

function titleOf({ data, me }: GameShot, { t }: Translator): string {
  if (isCanceled(data)) return t('Партии не было')
  if (!me) return t('Партия окончена')
  return winnerOf(data) === me ? t('Победа') : t('Не в этот раз')
}

export function Over({ id, shot }: { id: number; shot: GameShot }) {
  const i18n = useI18n()
  const body = isCanceled(shot.data) ? '' : phraseText(toReplay(id, shot).result)
  return (
    <StageWords title={titleOf(shot, i18n)} body={body}>
      <ButtonLink href={gameAddress(id)} target="_blank" rel="noopener">
        {i18n.t('Открыть на OGS')}
      </ButtonLink>
    </StageWords>
  )
}

export function OverKeys({ id, shot, onLeave }: { id: number; shot: GameShot; onLeave(): void }) {
  const { t } = useI18n()
  return (
    <StageKeys>
      {shot.moves.length > 1 && (
        <Button onClick={() => open({ kind: 'replay', replay: toReplay(id, shot) })}>
          {t('Пролистать')}
        </Button>
      )}
      <Button variant="primary" data-main onClick={onLeave}>
        {t('Дальше')}
      </Button>
    </StageKeys>
  )
}
