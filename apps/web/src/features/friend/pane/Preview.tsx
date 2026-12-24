import type { BoardView } from '@tropa/board'
import { wholeBoard } from '@tropa/board'
import { type Color, handicapPoints, otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { useEffect, useState } from 'react'
import { chosenName, useAccount, useSaved } from '../../../model/index.ts'
import { PlainBoard } from '../../../table/index.ts'
import { Face } from '../Face.tsx'
import { StoneOf } from '../StoneOf.tsx'
import { colorOf, useChoice, useInvite } from './choice.ts'
import styles from './Preview.module.css'

/** Доска, какой она будет: размер, фора, кто каким цветом. */
export function InvitePreview() {
  const choice = useChoice()
  const invite = useInvite((state) => state.invite)
  const { n, handicap, color } = invite ?? choice
  return <Preview size={n} handicap={handicap} mine={colorOf({ color })} />
}

export function Preview({ size, handicap, mine }: { size: number; handicap: number; mine: Color | '?' }) {
  const { t } = useI18n()
  useAccount((account) => account.user?.name)
  const { face } = useSaved((state) => state.hero)
  const [board, setBoard] = useState<BoardView | null>(null)
  useEffect(() => {
    board?.setView(wholeBoard(size))
    board?.setStones(handicap < 2 ? [] : handicapPoints(size, handicap), [])
  }, [board, size, handicap])
  return (
    <section className={styles['preview']} aria-hidden="true">
      <Seat name={t('Друг')} color={mine === '?' ? '?' : otherColor(mine)} />
      <PlainBoard ref={setBoard} className={styles['board']} pad={26} />
      <Seat name={chosenName() || t('Вы')} color={mine} face={face} />
    </section>
  )
}

function Seat({ name, color, face }: { name: string; color: Color | '?'; face?: string }) {
  return (
    <div className={styles['seat']}>
      <Face face={face} />
      <b>{name}</b>
      <StoneOf color={color} />
    </div>
  )
}
