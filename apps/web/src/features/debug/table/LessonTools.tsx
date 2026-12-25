import { useEffect, useState } from 'react'
import type { Desk } from '../../../table/index.ts'
import { Act, Flag, Group, Row, Soft } from '../parts.tsx'
import { nameOf } from './names.ts'

/** Отвечает верно или нажимает «Дальше». Ничего не ждут: ничего и не делает. */
function step(desk: Desk): void {
  if (desk.right) desk.right.give()
  else if (desk.state.getState().content.go) desk.choose('go')
}

/** Урок и задачи: подсмотреть ответ, ответить, пройти до конца. */
export function LessonTools({ desk }: { desk: Desk }) {
  const [isAuto, setAuto] = useState(false)
  useEffect(() => {
    if (!isAuto) return
    const timer = setInterval(() => step(desk), 150)
    return () => clearInterval(timer)
  }, [isAuto, desk])
  const { steps, go } = desk.state.getState().content
  const { right, table } = desk
  const isPoint = right && /^[a-s]{2}$/.test(right.text)
  const answer = right && (isPoint ? nameOf(right.text, table.board.size) : right.text)
  return (
    <Group title={steps && steps.at < steps.count ? `Шаг ${steps.at + 1} из ${steps.count}` : 'Занятие'}>
      <Soft>{answer ? `Верный ответ: ${answer}` : 'Сейчас ни о чём не спрашивают.'}</Soft>
      <Row>
        <Act main disabled={!right && !go} onClick={() => step(desk)}>
          {right ? 'Ответить верно' : 'Дальше'}
        </Act>
        <Flag on={isAuto} onChange={setAuto}>
          Пройти до конца самому
        </Flag>
      </Row>
    </Group>
  )
}
