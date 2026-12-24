import { useState } from 'react'
import { dropSlot, keepSlot, loadSlot, readSlots } from '../../../model/index.ts'
import { Act, Group, Row, Soft } from '../parts.tsx'
import { apply } from '../redraw.ts'

/** Отложенный прогресс: сохранить место, проверить что угодно и вернуться. */
export function Slots() {
  const [slots, setSlots] = useState(readSlots)
  const change = (run: () => void) => {
    run()
    setSlots(readSlots())
  }
  const keep = () =>
    change(() => keepSlot(new Date().toLocaleString('ru', { timeStyle: 'short', dateStyle: 'short' })))
  return (
    <Group title="Отложенный прогресс" side={<Act onClick={keep}>Отложить сейчас</Act>}>
      {!slots.length && <Soft>Отложите прогресс, проверяйте что угодно и потом верните его.</Soft>}
      {slots.map((slot) => (
        <Row key={slot.at}>
          <span>{slot.title}</span>
          <Act onClick={() => apply(() => loadSlot(slot))}>Вернуть</Act>
          <Act onClick={() => change(() => dropSlot(slot.at))}>Удалить</Act>
        </Row>
      ))}
    </Group>
  )
}
