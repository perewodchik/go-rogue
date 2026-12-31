import { useI18n } from '@tropa/i18n'
import { Card, Field, Icon, Portrait } from '@tropa/ui'
import { useId, useRef, useState } from 'react'
import { type HeroId } from '@tropa/content'
import { faceOf, heroChoices, NO_NAME, setHero, useSaved } from '../../../model/index.ts'
import styles from './Settings.module.css'

/** Имя и портрет. Кнопки «Сохранить» нет: выбранное сразу видно на табличке вверху. */
export function HeroForm() {
  const { t } = useI18n()
  const hero = useSaved((state) => state.hero)
  const [name, setName] = useState(hero.name === NO_NAME ? '' : hero.name)
  const keep = () => {
    const next = name.trim() || NO_NAME
    if (next !== hero.name) setHero({ name: next })
  }
  return (
    <Card>
      <h2>{t('Имя и портрет')}</h2>
      <Field
        label={t('Имя')}
        maxLength={24}
        placeholder={t('Вы')}
        value={name}
        onChange={({ target }) => setName(target.value)}
        onBlur={keep}
        onKeyDown={({ key }) => key === 'Enter' && keep()}
      />
      <FacePicker face={hero.face} />
    </Card>
  )
}

/** Виден текущий портрет, остальные под ним. Выбрали: список закрылся. */
function FacePicker({ face }: { face: HeroId }) {
  const { t } = useI18n()
  const [isOpen, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const list = useId()
  const pick = (id: HeroId) => {
    setHero({ face: id })
    setOpen(false)
    opener.current?.focus()
  }
  return (
    <>
      <button
        ref={opener}
        type="button"
        className={styles['current']}
        aria-expanded={isOpen}
        aria-controls={list}
        onClick={() => setOpen(!isOpen)}
      >
        <Portrait {...faceOf(face)} className={styles['face']} />
        <span>{t('Портрет')}</span>
        <Icon name="next" />
      </button>
      <div id={list} hidden={!isOpen} className={styles['faces']} role="radiogroup" aria-label={t('Портрет')}>
        {heroChoices(face).map((id, i) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === face}
            aria-label={t('Портрет {k}', { k: i + 1 })}
            onClick={() => pick(id)}
          >
            <Portrait {...faceOf(id)} className={styles['face']} />
          </button>
        ))}
      </div>
    </>
  )
}
