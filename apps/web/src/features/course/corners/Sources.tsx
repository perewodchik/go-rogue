// Откуда взята каждая мысль. Окно поверх страницы: занятие под ним не двигается.
// Нажатие мимо и Escape закрывают его сами, это делает браузер.
import { type Translator, useI18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { Fragment, useId } from 'react'
import { spaced } from '../Source.tsx'
import { pagesOf } from './books.ts'
import type { LineLesson, Proof } from './line.ts'
import styles from './Sources.module.css'

/** Ход или позиция этого шага и то, на чём они держатся. */
export interface Claim {
  /** Название. Пусто: хватает хода. */
  name: string
  /** Ход, если речь о нём. */
  at?: string
  proof: Proof
  /** Цены стоят у вариантов ответа. */
  isQuestion?: boolean
}
/** Кто считал: цены ходов KataGo, цены мест из партий или перебор всех ходов у группы. */
export type Count = 'prices' | 'games' | 'search' | 'tesuji' | 'endgame'
interface SourcesProps {
  count: Count
  sources: LineLesson['sources']
  claims: Claim[]
}

export function Sources({ sources, claims, count }: SourcesProps) {
  const translator = useI18n()
  const { t } = translator
  const id = useId()
  return (
    <>
      <button type="button" className={styles['open']} popoverTarget={id}>
        {t('Источники')}
      </button>
      <section id={id} popover="auto" className={styles['window']} aria-label={t('Источники')}>
        <h2>{t('Источники')}</h2>
        {claims.length > 0 && (
          <>
            <h3>{t('К этому шагу')}</h3>
            <ul>
              {claims.map((claim) => (
                <ClaimLine key={`${claim.at} ${claim.name}`} {...claim} />
              ))}
            </ul>
          </>
        )}
        <h3>{t('Ко всему занятию')}</h3>
        <ul>
          {sources.map(({ article, book, name, about }) => (
            <li key={article ?? book ?? name}>
              {article ? (
                <Article name={article}>{spaced(article)}</Article>
              ) : (
                <b>{name ?? bookWords(translator, book!)}</b>
              )}
              : {t(about)}.
            </li>
          ))}
          <CountLine count={count} />
        </ul>
        <Button popoverTarget={id} popoverTargetAction="hide">
          {t('Закрыть')}
        </Button>
      </section>
    </>
  )
}

function CountLine({ count }: { count: Count }) {
  const { t } = useI18n()
  if (count === 'tesuji')
    return (
      <li>
        <b>{t('Перебор')}</b>:{' '}
        {t('программа перебрала ходы обеих сторон вокруг спорных камней и доказала каждый верный ход')}.
      </li>
    )
  if (count === 'endgame')
    return (
      <li>
        <b>{t('Перебор')}</b>:{' '}
        {t(
          'программа перебрала все ходы обеих сторон в каждом открытом месте и сложила места. Позиции из партий KataGo с самой собой или составлены для курса, счёт отдельно проверила KataGo',
        )}
        .
      </li>
    )
  if (count === 'games')
    return (
      <li>
        <b>KataGo</b>:{' '}
        {t(
          'программа посчитала цену каждого хода и что после него станет с группами, не меньше 300 просмотров на ход. Это оценка, а не доказательство',
        )}
        .
      </li>
    )
  const isSearch = count === 'search'
  return (
    <li>
      <b>{isSearch ? t('Перебор') : 'KataGo'}</b>:{' '}
      {isSearch
        ? t(
            'программа перебрала ходы обеих сторон вокруг группы в каждой позиции занятия, 29.12.2026. Окружение позиций наше, из книг они не скопированы',
          )
        : t(
            'программа посчитала цену каждого хода, 300 просмотров на позицию, 29.12.2026. Разница меньше 0,3 очка это погрешность',
          )}
      .
    </li>
  )
}

const Article = ({ name, children }: { name: string; children: string }) => (
  <a href={`https://senseis.xmp.net/?${name}`} target="_blank" rel="noreferrer">
    {children}
  </a>
)

/** Книга занятия, со страницами или без. */
const bookWords = ({ t }: Translator, book: string) =>
  pagesOf(book)
    .map(({ name, pages }) => (pages ? t('{book}, с. {pages}', { book: t(name), pages }) : t(name)))
    .join('; ')

/** Цены ходов словами. Число без имени хода: цена того хода, у которого стоит источник. */
function priceWords({ t, num }: Translator, katago: string): string {
  return katago
    .split(/[;,] /)
    .map((own) => {
      const [value, point] = own.split(' ').reverse()
      const loss = Number(value)
      const words = loss ? t('теряет около {k}', { k: num(loss) }) : t('без потерь')
      return point ? `${point} ${words}` : words
    })
    .join(', ')
}

function ClaimLine({ name, at, proof: { article, book, katago }, isQuestion }: Claim) {
  const translator = useI18n()
  const { t } = translator
  const parts = [
    article && <Article name={article}>{t('статья')}</Article>,
    ...(book ? pagesOf(book) : []).map(({ name, pages }) =>
      t('{book}, с. {pages}', { book: t(name), pages }),
    ),
    katago && `KataGo: ${priceWords(translator, katago)}`,
    isQuestion && t('KataGo: цены в ответах'),
  ].filter(Boolean)
  return (
    <li>
      <b>{[at, t(name)].filter(Boolean).join(', ')}</b>:{' '}
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && '; '}
          {part}
        </Fragment>
      ))}
    </li>
  )
}
