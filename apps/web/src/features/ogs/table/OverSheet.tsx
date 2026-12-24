import { type Translator, useI18n } from '@tropa/i18n'
import { Button, ButtonLink } from '@tropa/ui'
import { useEffect, useRef } from 'react'
import { phraseText } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { PairSheet, Players, SheetEnd, SheetText } from '../../../table/index.ts'
import type { GameShot } from '../core/OgsGame.ts'
import { gameAddress, isCanceled, toReplay, winnerOf } from '../core/record.ts'
import { plateOf } from './GameSheet.tsx'

function titleOf({ data, me }: GameShot, { t }: Translator): string {
  if (isCanceled(data)) return t('Партии не было')
  if (!me) return t('Партия окончена')
  return winnerOf(data) === me ? t('Победа') : t('Не в этот раз')
}

/** Чем кончилась партия. */
export function OverSheet({ id, shot, onLeave }: { id: number; shot: GameShot; onLeave(): void }) {
  const i18n = useI18n()
  const { t } = i18n
  const { data, me, moves } = shot
  const sheet = useRef<HTMLElement>(null)
  useEffect(() => {
    sheet.current!.querySelector<HTMLElement>('[data-main]')!.focus({ preventScroll: true })
  }, [])
  const replay = toReplay(id, shot)
  return (
    <PairSheet ref={sheet}>
      <Players plates={{ B: plateOf(data, 'B'), W: plateOf(data, 'W') }} bottom={me ?? 'B'} />
      <SheetText>
        <h2>{titleOf(shot, i18n)}</h2>
        {!isCanceled(data) && <p>{phraseText(replay.result)}</p>}
      </SheetText>
      {moves.length > 1 && (
        <Button onClick={() => open({ kind: 'replay', replay })}>{t('Пролистать партию')}</Button>
      )}
      <ButtonLink href={gameAddress(id)} target="_blank" rel="noopener">
        {t('Открыть на OGS')}
      </ButtonLink>
      <SheetEnd>
        <Button variant="primary" wide data-main onClick={onLeave}>
          {t('Дальше')}
        </Button>
      </SheetEnd>
    </PairSheet>
  )
}
