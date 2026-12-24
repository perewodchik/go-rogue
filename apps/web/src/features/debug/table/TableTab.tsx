// Что происходит за столом: партия с персонажем изнутри или верный ответ на вопрос урока.
import { getPlace } from '../../../nav/index.ts'
import { currentDesk } from '../../../table/index.ts'
import { Group, Soft, useBeat } from '../parts.tsx'
import { LessonTools } from './LessonTools.tsx'
import { MatchTools } from './MatchTools.tsx'

export function TableTab() {
  useBeat()
  const desk = currentDesk()
  const kind = getPlace().activity?.kind
  if (kind === 'game' || kind === 'live')
    return (
      <Group title="Партия с человеком">
        <Soft>Здесь панель не помогает: движок в игре с живым соперником это нечестно.</Soft>
      </Group>
    )
  if (!desk)
    return (
      <Group title="За столом никого">
        <Soft>Откройте партию или урок: на вкладке «Тропа» это можно сделать с любого шага.</Soft>
      </Group>
    )
  return desk.match ? <MatchTools table={desk.table} match={desk.match} /> : <LessonTools desk={desk} />
}
