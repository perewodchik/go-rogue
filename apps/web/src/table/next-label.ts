import { findLesson, people, type TrailStep } from '@tropa/content'
import { i18n } from '@tropa/i18n'

/** Кнопка в конце занятия: что ждёт дальше по дороге. */
export function nextLabel(next: TrailStep): string {
  const { t } = i18n.now
  if (next.kind === 'lesson') return t('Дальше: {s}', { s: t(findLesson(next.id)!.title) })
  if (next.kind === 'tasks') return t('Дальше: {s}', { s: t(next.title) })
  return next.kind === 'duel' ? t('Дальше: {s}', { s: t(people[next.rival].name) }) : t('Дальше')
}
