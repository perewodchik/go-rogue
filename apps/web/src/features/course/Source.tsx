// Откуда цены, партии и мысли. На компьютере строка внизу белого блока, на телефоне подсказка по нажатию.
import { useI18n } from '@tropa/i18n'
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import type { Course } from './courses.ts'
import { useMedia } from '../../platform/index.ts'
import styles from './Source.module.css'

const useIsPhone = () => useMedia('(max-width: 760px)')

/** Курс целиком: кто посчитал цены и откуда партии. */
export function CourseSource({ kind }: { kind: Course['kind'] }) {
  const { t } = useI18n()
  return (
    <Tip label={t('Откуда данные')}>
      {kind === 'lines'
        ? t(
            'Варианты взяты из статей Sensei’s Library и книг, цены ходов посчитала программа KataGo. Откуда каждый ход, написано в занятии, в окне «Источники».',
          )
        : kind === 'shapes'
          ? t(
              'Формы взяты из статей Sensei’s Library и книг о жизни и смерти, ответ в каждой позиции посчитала программа. Откуда каждая форма, написано в занятии, в окне «Источники».',
            )
          : kind === 'tesuji'
            ? t(
                'Позиции взяты из задач Sensei’s Library, Open Content License, и из партий Joe’s Go Database. Верные ходы и ответы соперника посчитала программа. Откуда позиции, написано в занятии, в окне «Источники».',
              )
            : kind === 'where' || kind === 'attack'
              ? t(
                  'Позиции взяты из партий Joe’s Go Database. Цены ходов и причины посчитала программа KataGo, это оценка, а не доказательство.',
                )
              : kind === 'endgame'
                ? t(
                    'Часть позиций из партий, которые программа KataGo сыграла сама с собой, часть составлена для курса. Каждое место перебрано до конца, и KataGo отдельно проверила счёт.',
                  )
                : t(
                    'Цены ходов посчитала программа KataGo. Партии и подсчёты по ним: Joe’s Go Database. Мысль о расстояниях между камнями: книга Shape Up!, Чарльз Мэттьюс и Ким Сон Джун.',
                  )}
    </Tip>
  )
}

/** Одно занятие: статьи, с которыми сверены его мысли. */
export function LessonSource({ articles }: { articles: string[] }) {
  const { t } = useI18n()
  return (
    <Tip label={t('Статьи к занятию')}>
      {t('Сверено со статьями Sensei’s Library, они на английском:')}{' '}
      {articles.map((name, i) => (
        <Fragment key={name}>
          {i > 0 && ', '}
          <a href={`https://senseis.xmp.net/?${name}`} target="_blank" rel="noreferrer">
            {spaced(name)}
          </a>
        </Fragment>
      ))}
    </Tip>
  )
}

/** Адрес статьи словами: CuttingPoint это Cutting Point, а 44Point это 4-4 Point. */
export const spaced = (name: string) =>
  name
    .replace(/^(\d)(\d)/, '$1-$2 ')
    // Одна буква в начале это имя формы: LGroup.
    .replace(/^([A-Z])(?=[A-Z][a-z])/, '$1 ')
    .replace(/([a-z])(?=[A-Z])/g, '$1 ')
    .replace(/ A(?=[A-Z])/, ' A ')

/** На телефоне подсказка лежит поверх страницы, поэтому высота не меняется. */
function Tip({ label, children }: { label: string; children: ReactNode }) {
  const isPhone = useIsPhone()
  const root = useRef<HTMLDivElement>(null)
  const [isOpen, setOpen] = useState(false)
  if (!isPhone) return <p className={styles['line']}>{children}</p>
  return (
    <div ref={root} className={styles['tip']}>
      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        {label}
      </button>
      {isOpen && (
        <Bubble isInside={(at) => root.current!.contains(at)} onClose={() => setOpen(false)}>
          {children}
        </Bubble>
      )}
    </div>
  )
}

interface BubbleProps {
  children: ReactNode
  isInside(at: Node): boolean
  onClose(): void
}

/** Закрывается повторным нажатием, нажатием мимо и по Escape. */
function Bubble({ children, isInside, onClose }: BubbleProps) {
  useEscape(onClose)
  useEffect(() => {
    const onPointer = ({ target }: PointerEvent) => {
      if (!isInside(target as Node)) onClose()
    }
    addEventListener('pointerdown', onPointer)
    return () => removeEventListener('pointerdown', onPointer)
  })
  return <p role="status">{children}</p>
}
