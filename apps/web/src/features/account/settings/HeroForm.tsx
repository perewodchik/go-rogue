import { useI18n } from '@tropa/i18n'
import { Card, Field, Portrait } from '@tropa/ui'
import { useState } from 'react'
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
      <div className={styles['faces']} role="radiogroup" aria-label={t('Портрет')}>
        {heroChoices(hero.face).map((id, i) => (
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
    </Card>
  )
}
