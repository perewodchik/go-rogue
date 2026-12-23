import type { Score } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import { Tally } from '../../table/index.ts'
import type { Match } from './match.ts'
import { nameOf } from './texts.ts'

/** Счёт партии с персонажем: сначала человек. */
export function MatchTally({ match, score }: { match: Match; score: Score }) {
  const { me, rival } = match.game
  return (
    <Tally
      score={score}
      players={[
        { color: me, name: i18n.now.t('Вы') },
        { color: rival, name: nameOf(match.rival) },
      ]}
    />
  )
}
