import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { cx, Portrait, SignPortrait } from '@tropa/ui'
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { faceOf, rankText } from '../../../model/index.ts'
import { ladder } from '../core/bots.ts'
import type { PlayedGame } from '../core/ledger.ts'
import { isPartial, loadMeasured, type Measured, type Strength } from '../core/measured.ts'
import { anchorIds, ANCHORS, nameOf, type PlayerId } from '../core/players.ts'
import { duel } from '../core/score.ts'
import table from './CrossTable.module.css'
import { GameRows } from './GameRows.tsx'
import styles from './OgsScore.module.css'

interface OgsScoreProps {
  size: number
  opened: number | undefined
  onOpen(game: PlayedGame): void
}
/** Чьи встречи раскрыты под таблицей. */
type Pair = readonly [one: PersonId, two: PlayerId]

/** Счёт наших ботов с ботами OGS на одной доске. Нажали на клетку, и под таблицей партии этой пары. */
export function OgsScore({ size, opened, onOpen }: OgsScoreProps) {
  const { t, date } = useI18n()
  const [measured, setMeasured] = useState<Measured | null>()
  const [pair, setPair] = useState<Pair | null>(null)
  useEffect(() => {
    let isOld = false
    void loadMeasured(size).then((loaded) => isOld || setMeasured(loaded))
    return () => {
      isOld = true
    }
  }, [size])
  if (measured === undefined) return null
  if (!measured) return <NotMeasured />
  const { games, anchors, strengths } = measured
  return (
    <>
      <h2>{t('Счёт с ботами OGS')}</h2>
      <p className={table['note']}>
        {t(
          'Наши боты играли с ботами сайта OGS, у которых там есть кю на каждой доске. В клетке победы нашего бота и сколько партий сыграно. Нажмите на клетку, и откроются записи этих партий.',
        )}{' '}
        {t('Замер от {date}.', { date: date(new Date(`${measured.date}T12:00`)) })}{' '}
        {isPartial(measured) &&
          t('Замер частичный, партий пока {n}: числа ещё сдвинутся.', { n: games.length })}
      </p>
      <div className={table['scroll']} tabIndex={0} role="group" aria-label={t('Счёт с ботами OGS')}>
        <table>
          <Head anchors={anchors} />
          <tbody>
            {ladder.map((one, i) => {
              const strength = strengths[one]
              return (
                strength && (
                  <Row key={one} one={one} strength={strength} kyu={people[one].kyu?.[size]}>
                    {[...anchorIds, ladder[i - 1]].map((two) => (
                      <Score
                        key={two ?? 'none'}
                        pair={two && [one, two]}
                        games={games}
                        isOpen={pair?.[0] === one && pair[1] === two}
                        onPick={setPair}
                      />
                    ))}
                  </Row>
                )
              )
            })}
          </tbody>
        </table>
      </div>
      {pair && <Meetings pair={pair} games={games} opened={opened} onOpen={onOpen} />}
      <p className={cx(table['note'], styles['foot'])}>
        {t(
          'Под каждым числом границы, в которых сила лежит почти наверняка. Больше партий, уже границы. Слабее 30 кю рангов нет, там числа приблизительные.',
        )}
      </p>
    </>
  )
}

function NotMeasured() {
  const { t } = useI18n()
  return (
    <>
      <h2>{t('Счёт с ботами OGS')}</h2>
      <p className={table['note']}>{t('На этой доске ещё не мерили.')}</p>
    </>
  )
}

function Head({ anchors }: Pick<Measured, 'anchors'>) {
  const { t } = useI18n()
  return (
    <thead>
      <tr>
        <td />
        <th scope="col">{t('Сила по OGS')}</th>
        <th scope="col">{t('В приложении')}</th>
        {anchorIds.map((id) => (
          <th key={id} scope="col" title={ANCHORS[id].name}>
            <a href={`https://online-go.com/player/${anchors[id].ogs}`} target="_blank" rel="noreferrer">
              <SignPortrait sign={ANCHORS[id].sign} className={styles['sign']} />
              <span>{rankText(anchors[id].rank)}</span>
            </a>
          </th>
        ))}
        <th scope="col">{t('Предыдущий на тропе')}</th>
      </tr>
    </thead>
  )
}

interface RowProps {
  one: PersonId
  strength: Strength
  /** Кю, которое стоит у персонажа сейчас. */
  kyu: number | undefined
  children: ReactNode
}
function Row({ one, strength, kyu, children }: RowProps) {
  const { t } = useI18n()
  return (
    <tr>
      <th scope="row">
        <span className={styles['who']}>
          <Portrait {...faceOf(one)} />
          {t(people[one].name)}
        </span>
      </th>
      <Rank {...strength} />
      <td className={styles['plain']}>{kyu ? <RankWord rank={30 - kyu} /> : '·'}</td>
      {children}
    </tr>
  )
}

interface MeetingsProps extends Omit<OgsScoreProps, 'size'> {
  pair: Pair
  games: readonly PlayedGame[]
}
/** Все партии одной пары. */
function Meetings({ pair: [one, two], games, opened, onOpen }: MeetingsProps) {
  const { t } = useI18n()
  const met = games.filter(({ black, white }) => [black, white].includes(one) && [black, white].includes(two))
  return (
    <section className={styles['games']} aria-live="polite">
      <h3>
        {t(nameOf(one))} · {t(nameOf(two))}
      </h3>
      <GameRows games={met} opened={opened} onOpen={onOpen} />
    </section>
  )
}

/** Рангов слабее 30 кю не бывает, хотя рейтинг опускается и ниже. */
function RankWord({ rank }: { rank: number }) {
  const { t } = useI18n()
  return rank <= 0 ? t('слабее 30 кю') : rankText(rank)
}

function Rank({ rank, low, high }: Strength) {
  const { t } = useI18n()
  return (
    <td className={styles['plain']}>
      <b>
        <RankWord rank={rank} />
      </b>
      {high > 0 && (
        <small>
          {t('от {low} до {high}', {
            low: low <= 0 ? t('30 кю') : rankText(low),
            high: rankText(high),
          })}
        </small>
      )}
    </td>
  )
}

interface ScoreProps {
  /** Нет: сравнивать не с кем. */
  pair: Pair | undefined
  games: readonly PlayedGame[]
  isOpen: boolean
  onPick(pair: Pair | null): void
}
function Score({ pair, games, isOpen, onPick }: ScoreProps) {
  const { t } = useI18n()
  const { wins, games: all } = pair ? duel(games, ...pair) : { wins: 0, games: 0 }
  if (!pair || !all) return <td className={table['none']}>·</td>
  const share = wins / all
  const look = {
    '--tint': share < 0.5 ? 'var(--bad)' : 'var(--ok)',
    '--much': `${Math.round(Math.abs(share - 0.5) * 90)}%`,
  } as CSSProperties
  const label = t('{one} и {two}: побед {w} из {all}', {
    one: t(nameOf(pair[0])),
    two: t(nameOf(pair[1])),
    w: wins,
    all,
  })
  return (
    <td style={look} className={styles['score']}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={isOpen}
        onClick={() => onPick(isOpen ? null : pair)}
      >
        {wins}/{all}
      </button>
    </td>
  )
}
