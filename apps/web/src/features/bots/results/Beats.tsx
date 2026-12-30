import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { faceOf, rankText } from '../../../model/index.ts'
import { ladder } from '../core/bots.ts'
import { type Matchup, matchups, type Outcome } from '../core/chance.ts'
import { type LiveGame, liveGames } from '../core/live.ts'
import { isPartial, loadMeasured, type Measured } from '../core/measured.ts'
import { SIZES } from '../core/moves.ts'
import { RivalFace } from '../RivalFace.tsx'
import roster from '../stage/Roster.module.css'
import styles from './Beats.module.css'
import table from './CrossTable.module.css'

type Boards = readonly (readonly [size: number, measured: Measured | null])[]

/** Кого из ботов OGS обыгрывает выбранный бот, все доски рядом. */
export function Beats() {
  const { t } = useI18n()
  const [boards, setBoards] = useState<Boards>([])
  const [picked, setPicked] = useState<PersonId>()
  useEffect(() => {
    let isOld = false
    const all = SIZES.map(async (size) => [size, await loadMeasured(size)] as const)
    void Promise.all(all).then((loaded) => isOld || setBoards(loaded))
    return () => {
      isOld = true
    }
  }, [])
  const measured = ladder.filter((id) => boards.some(([, board]) => board?.strengths[id]))
  const who = picked ?? measured.at(-1)
  if (!who) return null
  return (
    <>
      <h2>{t('Кого обыгрывает')}</h2>
      <p className={table['note']}>
        {t(
          'Выберите нашего бота. Счёт вида «14 из 20» это сыгранные партии. Процент со знаком ≈ это расчёт по рейтингу OGS: с этими ботами в замере партий нет или их меньше шести.',
        )}
      </p>
      <div className={roster['roster']}>
        <div role="group" aria-label={t('Наш бот')}>
          {measured.map((id) => (
            <button key={id} type="button" aria-pressed={id === who} onClick={() => setPicked(id)}>
              <Portrait {...faceOf(id)} />
              <span>{t(people[id].name)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={styles['boards']}>
        {boards.map(([size, board]) => (
          <BoardColumn key={size} size={size} who={who} board={board} />
        ))}
      </div>
    </>
  )
}

interface BoardColumnProps {
  size: number
  who: PersonId
  board: Measured | null
}
function BoardColumn({ size, who, board }: BoardColumnProps) {
  const { t } = useI18n()
  const live = liveGames.filter((game) => game.bot === who && game.size === size)
  const pairs = (board ? matchups(who, board) : []).map((pair) => ({
    ...pair,
    live: live.filter(({ rival }) => rival === pair.name),
  }))
  const beaten = pairs.filter(({ outcome }) => outcome === 'wins').length
  return (
    <section aria-label={`${size}×${size}`}>
      <h3>{`${size}×${size}`}</h3>
      <p>
        {pairs.length
          ? t('Обыгрывает {k} из {n}', { k: beaten, n: pairs.length })
          : t('На этой доске ещё не мерили.')}
      </p>
      {board && isPartial(board) && (
        <p>{t('Замер частичный, партий пока {n}: числа ещё сдвинутся.', { n: board.games.length })}</p>
      )}
      <Group title={t('Обыгрывает')} outcome="wins" pairs={pairs} />
      <Group title={t('На равных')} outcome="even" pairs={pairs} />
      <Group title={t('Проигрывает')} outcome="loses" pairs={pairs} />
    </section>
  )
}

interface GroupProps {
  title: string
  outcome: Outcome
  pairs: readonly (Matchup & { live: readonly LiveGame[] })[]
}
function Group({ title, outcome, pairs }: GroupProps) {
  const { t } = useI18n()
  const own = pairs.filter((pair) => pair.outcome === outcome)
  if (!own.length) return null
  return (
    <div className={styles[outcome]}>
      <h4>{title}</h4>
      <ul>
        {own.map(({ ogs, name, rank, share, played, live }) => (
          <li key={ogs}>
            <RivalFace ogs={ogs} name={name} />
            <a href={`https://online-go.com/player/${ogs}`} target="_blank" rel="noreferrer">
              {name}
            </a>
            <small>{rank <= 0 ? t('слабее 30 кю') : rankText(rank)}</small>
            <b>
              {played
                ? t('{w} из {all}', { w: played.wins, all: played.games })
                : `≈ ${Math.round(share * 100)}%`}
            </b>
            {live.map(({ game, isWon }) => (
              <a key={game} href={`https://online-go.com/game/${game}`} target="_blank" rel="noreferrer">
                {isWon ? t('Партия на OGS: победа') : t('Партия на OGS: поражение')}
              </a>
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}
