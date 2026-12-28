import type { Score } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { faceOf } from '../../model/index.ts'
import { Tally } from '../../table/index.ts'
import type { Match } from './match.ts'

/** Счёт партии с персонажем: сначала человек. */
export function MatchTally({ match, score }: { match: Match; score: Score }) {
  const { me, rival } = match.game
  return (
    <Tally
      score={score}
      counting={match.game.terms.counting}
      players={[
        { color: me, name: i18n.now.t('Вы') },
        { color: rival, name: match.foeName, face: <Portrait {...faceOf(match.rival)} /> },
      ]}
    />
  )
}
