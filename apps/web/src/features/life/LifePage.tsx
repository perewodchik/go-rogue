// Сборник на жизнь и смерть: каждая сотня книги одной таблицей.
import type { LifeBookId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Banner, Icon, Page } from '@tropa/ui'
import { Hundred } from './Hundred.tsx'
import styles from './LifePage.module.css'
import { toDrills } from './links.ts'
import { sets } from './sets.ts'
import { bookWords } from './words.ts'

export function LifePage({ book }: { book: LifeBookId }) {
  const { t } = useI18n()
  const { heading, intro, credits } = bookWords(book)
  return (
    <Page className={styles['life']}>
      <a className={styles['back']} {...toDrills()}>
        <Icon name="stepBack" />
        {t('Практика')}
      </a>
      <Banner className={styles['top']}>
        <div>
          <h1>{heading}</h1>
          <p>{intro}</p>
        </div>
      </Banner>
      {sets[book].map((set) => (
        <Hundred key={set[0]!.n} set={set} />
      ))}
      <p className={styles['source']}>{credits}</p>
    </Page>
  )
}
