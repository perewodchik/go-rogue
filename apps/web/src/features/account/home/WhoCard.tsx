import { heroes, route } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Card, cx, Field, Portrait } from '@tropa/ui'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import {
  artUrl,
  faceOf,
  heroIds,
  isDone,
  kyuOf,
  NO_NAME,
  setHero,
  useAccount,
  usePlayerName,
  useSaved,
} from '../../../model/index.ts'
import { LangPicker } from '../../../table/index.ts'
import styles from './WhoCard.module.css'

/** Портрет, имя, сила и язык. games: сколько партий сыграно. */
export function WhoCard({ games, className }: { games: number; className?: string }) {
  const { t } = useI18n()
  const name = usePlayerName()
  const login = useAccount((account) => account.user?.login)
  const face = useSaved((state) => state.hero.face)
  const { isEditing, toggle, box } = useEditing()
  const style = { '--card-pad': 0, '--face-color': heroes[face] } as CSSProperties
  return (
    <Card ref={box} className={cx(styles['who'], className)} style={style}>
      <div className={styles['picture']}>
        <img src={artUrl(face)} alt="" />
      </div>
      <div className={styles['about']}>
        <h1>{name}</h1>
        <p className={styles['soft']}>{login ? t('Логин: {l}', { l: login }) : t('Гость на тропе')}</p>
        {isEditing ? <Edit onDone={toggle} /> : <Facts games={games} />}
        {!isEditing && <Button onClick={toggle}>{t('Изменить имя и портрет')}</Button>}
        <div className={styles['lang']}>
          <span>{t('Язык')}</span>
          <LangPicker />
        </div>
      </div>
    </Card>
  )
}

/** Курсор встаёт в поле имени, а после «Готово» возвращается на кнопку. */
function useEditing() {
  const box = useRef<HTMLElement>(null)
  const [isEditing, setEditing] = useState(false)
  const isTouched = useRef(false)
  useEffect(() => {
    if (!isTouched.current) return
    box
      .current!.querySelector<HTMLElement>(isEditing ? 'input' : 'dl + button')!
      .focus({ preventScroll: true })
  }, [isEditing])
  const toggle = () => {
    isTouched.current = true
    setEditing(!isEditing)
  }
  return { box, isEditing, toggle }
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
    [t('На тропе'), isFinite(since) ? t('с {d}', { d: date(since) }) : t('с сегодня')],
    [t('Уроки'), lessons],
    [t('Партии'), games],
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

function Edit({ onDone }: { onDone(): void }) {
  const { t } = useI18n()
  const hero = useSaved((state) => state.hero)
  const [name, setName] = useState(hero.name === NO_NAME ? '' : hero.name)
  const keep = () => {
    const next = name.trim() || NO_NAME
    if (next !== hero.name) setHero({ name: next })
  }
  return (
    <div className={styles['edit']}>
      <Field
        label={t('Имя')}
        maxLength={24}
        placeholder={t('Вы')}
        value={name}
        onChange={({ target }) => setName(target.value)}
        onBlur={keep}
        onKeyDown={({ key }) => {
          if (key !== 'Enter') return
          keep()
          onDone()
        }}
      />
      <div className={styles['faces']} role="radiogroup" aria-label={t('Портрет')}>
        {heroIds.map((id, i) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === hero.face}
            aria-label={t('Портрет {k}', { k: i + 1 })}
            onClick={() => setHero({ face: id })}
          >
            <Portrait {...faceOf(id)} className={styles['face']} />
          </button>
        ))}
      </div>
      <Button onClick={onDone}>{t('Готово')}</Button>
    </div>
  )
}
