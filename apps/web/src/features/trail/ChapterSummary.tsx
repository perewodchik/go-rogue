// Сводка главы: что пройдено, а что осталось. Строка ведёт сразу к первому несделанному.
import type { District } from '@tropa/content'
import { type Translator, useI18n } from '@tropa/i18n'
import { cx, Icon, type IconName, Meter } from '@tropa/ui'
import {
  chapterFix,
  type ChapterGoal,
  chapterPercent,
  type ChapterRow,
  chapterRows,
  isExamPassed,
  type Saved,
} from '../../model/index.ts'
import { open, openStop } from '../../nav/index.ts'
import { openPage } from './book-links.ts'
import styles from './ChapterSummary.module.css'

const ICONS: Record<ChapterRow['kind'], IconName> = {
  road: 'trail',
  tasks: 'drill',
  exam: 'done',
  games: 'match',
  notes: 'note',
  pages: 'book',
  fix: 'again',
}
const nameOf = (kind: ChapterRow['kind'], { t }: Translator): string =>
  ({
    road: t('Уроки'),
    tasks: t('Задачи'),
    exam: t('Экзамен'),
    games: t('Партии'),
    notes: t('Записки'),
    pages: t('Справочник'),
    fix: t('Повторить ошибки'),
  })[kind]

function follow(goal: ChapterGoal): void {
  if ('step' in goal) open({ kind: 'step', step: goal.step })
  else if ('stop' in goal) openStop(goal.stop)
  else if ('page' in goal) openPage(goal.page)
  else open({ kind: 'mistakes' })
}

export function ChapterSummary({ district, state }: { district: District; state: Saved }) {
  const { t } = useI18n()
  const rows = chapterRows(state, district)
  const fix = chapterFix(state, district)
  const percent = chapterPercent(rows)
  const hasSeal = isExamPassed(state, district)
  return (
    <>
      <div className={cx(styles['head'], hasSeal && styles['sealed'])}>
        <h2>
          {percent === 100 ? t('Глава пройдена целиком') : t('Глава пройдена на {n} %', { n: percent })}
        </h2>
        {hasSeal && (
          <span className={styles['seal']} role="img" aria-label={t('Экзамен сдан')}>
            <Icon name="done" />
          </span>
        )}
        {percent < 100 && <Meter done={percent} of={100} />}
      </div>
      <ul className={styles['rows']}>
        {[...rows, ...(fix ? [fix] : [])].map((row) => (
          <li key={row.kind}>
            <Row row={row} />
          </li>
        ))}
      </ul>
    </>
  )
}

function Row({ row }: { row: ChapterRow }) {
  const i18n = useI18n()
  const { t } = i18n
  const { kind, done, all, next } = row
  const isWhole = done === all
  const note = next
    ? t('Дальше: {t}', { t: t(next.title) })
    : isWhole
      ? kind === 'exam'
        ? t('Сдан, печать ваша')
        : t('Всё сделано')
      : t('Впереди по дороге')
  const inside = (
    <>
      <i className={cx(isWhole && styles['whole'])}>
        <Icon name={isWhole ? 'passed' : ICONS[kind]} />
      </i>
      <span>
        <b>{nameOf(kind, i18n)}</b>
        <small>{note}</small>
      </span>
      <em>{kind === 'fix' ? all : t('{a} из {n}', { a: done, n: all })}</em>
    </>
  )
  return next ? (
    <button type="button" onClick={() => follow(next)}>
      {inside}
      <Icon name="next" />
    </button>
  ) : (
    <div>{inside}</div>
  )
}
