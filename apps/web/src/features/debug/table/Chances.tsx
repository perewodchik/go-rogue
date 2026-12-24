import type { MatchFacts, MatchInsight } from '../../../table/index.ts'
import { percent } from './names.ts'
import styles from './table.module.css'

const [WIDTH, HEIGHT] = [360, 64]

/** Шанс человека по ходу партии, каким его видел соперник. Щелчок возвращает к этому ходу. */
export function Chances({ match, facts }: { match: MatchInsight; facts: MatchFacts }) {
  const { chances, at, length } = facts
  const known = chances.flatMap((chance, i) => (chance === null ? [] : [{ move: i + 1, chance }]))
  if (known.length < 2) return null
  const x = (move: number) => (move / Math.max(1, length)) * WIDTH
  const y = (chance: number) => (1 - chance) * HEIGHT
  const last = known.findLast(({ move }) => move <= at)
  return (
    <figure className={styles['chances']}>
      <figcaption>
        Ваш шанс, как его видит соперник{last && `: ${percent(last.chance)} после хода ${last.move}`}
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="График шанса">
        <line x1="0" x2={WIDTH} y1={HEIGHT / 2} y2={HEIGHT / 2} />
        <polyline points={known.map(({ move, chance }) => `${x(move)},${y(chance)}`).join(' ')} />
        <line x1={x(at)} x2={x(at)} y1="0" y2={HEIGHT} data-now />
        {known.map(({ move, chance }) => (
          <circle key={move} cx={x(move)} cy={y(chance)} r="4" onClick={() => match.goTo(move)}>
            <title>{`Ход ${move}: ${percent(chance)}`}</title>
          </circle>
        ))}
      </svg>
    </figure>
  )
}
