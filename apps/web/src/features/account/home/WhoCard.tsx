import { heroes, route } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Card } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { artUrl, isDone, kyuOf, useAccount, usePlayerName, useSaved } from '../../../model/index.ts'
import { TrailLine } from './TrailLine.tsx'
import styles from './WhoCard.module.css'

/** Портрет, имя, сила и место на тропе. games: сколько партий сыграно. */
export function WhoCard({ games }: { games: number }) {
  const { t } = useI18n()
  const name = usePlayerName()
  const login = useAccount((account) => account.user?.login)
  const face = useSaved((state) => state.hero.face)
  const style = { '--card-pad': 0, '--face-color': heroes[face] } as CSSProperties
  return (
    <Card className={styles['who']} style={style}>
      <div className={styles['picture']}>
        <img src={artUrl(face)} alt="" />
      </div>
      <div className={styles['about']}>
        <div className={styles['name']}>
          <h1>{name}</h1>
          <p>
            {!login
              ? t('Гость на тропе')
              : login === name
                ? t('Это ваш логин')
                : t('Логин: {l}', { l: login })}
          </p>
        </div>
        <Facts games={games} />
      </div>
      <TrailLine className={styles['trail']} />
    </Card>
  )
}

function Facts({ games }: { games: number }) {
  const { t, date } = useI18n()
  const kyu = useSaved(kyuOf)
  const lessons = useSaved(
    (state) => route.filter((step) => step.kind === 'lesson' && isDone(state, step.id)).length,
  )
  const own = useSaved((state) => state.since)
  const account = useAccount(({ user }) => user?.since)
  const since = Math.min(account || Infinity, own || Infinity)
  const facts: [string, string | number][] = [
    [t('Сила'), t('около {k} кю', { k: kyu })],
    [t('Уроки'), lessons],
    [t('Партии'), games],
    [t('На тропе'), isFinite(since) ? t('с {d}', { d: date(since) }) : t('с сегодня')],
  ]
  return (
    <dl>
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
