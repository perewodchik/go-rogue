// Книга целиком: записки по районам и страницы справочника. Открыть, отметить и вернуть обратно.
import { districts, loadManual, type Manual, type ManualPart, type Note, notes } from '@tropa/content'
import { useEffect, useState } from 'react'
import { giveAllNotes, holdNotes, holdPages, useSaved } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'
import { Act, Group, Row, Soft } from '../parts.tsx'
import { apply } from '../redraw.ts'
import { CheckRow } from './CheckRow.tsx'

const written = notes.filter((note) => note.parts)

export function BookTab() {
  const held = useSaved((state) => state.notes)
  const have = written.filter(({ id }) => held.includes(id)).length
  return (
    <>
      <Group title={`Записки: ${have} из ${written.length}`}>
        <Row>
          <Act main onClick={() => apply(giveAllNotes)}>
            Открыть все записки
          </Act>
          <Act onClick={() => apply(() => holdNotes(written, false))}>Убрать все записки</Act>
          <Act onClick={() => go({ screen: 'book', place: { shelf: 'notes' } })}>Показать полку</Act>
        </Row>
      </Group>
      {districts.map(({ id, name, chapter }) => (
        <DistrictNotes key={id} name={name} own={notes.filter(({ stage }) => stage === chapter)} />
      ))}
      <ManualPages />
    </>
  )
}

function DistrictNotes({ name, own }: { name: string; own: Note[] }) {
  const held = useSaved((state) => state.notes)
  const ready = own.filter((note) => note.parts)
  const have = ready.filter(({ id }) => held.includes(id)).length
  if (!own.length) return null
  return (
    <Folder
      title={`${name} · ${have} из ${ready.length}`}
      give={['Открыть', () => holdNotes(ready, true)]}
      take={['Убрать', () => holdNotes(ready, false)]}
    >
      {ready.map((note) => (
        <CheckRow
          key={note.id}
          name={note.title}
          note={note.giver}
          isOn={held.includes(note.id)}
          onChange={(on) => holdNotes([note], on)}
          onOpen={() =>
            go({ screen: 'book', place: { shelf: 'notes', at: String(notes.indexOf(note) + 1) } })
          }
        />
      ))}
      {own.length > ready.length && <Soft>Ещё не написано: {own.length - ready.length}</Soft>}
    </Folder>
  )
}

/** Справочник большой и загружается, только когда открыли эту вкладку. */
function ManualPages() {
  const [manual, setManual] = useState<Manual | null>(null)
  const read = useSaved((state) => state.read)
  useEffect(() => {
    let gone = false
    void loadManual().then((loaded) => !gone && setManual(loaded))
    return () => {
      gone = true
    }
  }, [])
  if (!manual) return <Soft>Справочник загружается…</Soft>
  const all = manual.pages.map(({ id }) => id)
  return (
    <>
      <Group title={`Справочник: прочитано ${countRead(read, all)} из ${all.length}`}>
        <Row>
          <Act main onClick={() => apply(() => holdPages(all, true))}>
            Прочитать весь справочник
          </Act>
          <Act onClick={() => apply(() => holdPages(all, false))}>Забыть весь справочник</Act>
        </Row>
      </Group>
      {manual.parts.map((part) => (
        <PartPages key={part.id} manual={manual} part={part} read={read} />
      ))}
    </>
  )
}
const countRead = (read: Record<string, 1>, pages: string[]) =>
  pages.filter((page) => read[`manual/${page}`]).length

function PartPages({ manual, part, read }: { manual: Manual; part: ManualPart; read: Record<string, 1> }) {
  return (
    <Folder
      title={`${part.title} · ${countRead(read, part.pages)} из ${part.pages.length}`}
      give={['Прочитать', () => holdPages(part.pages, true)]}
      take={['Забыть', () => holdPages(part.pages, false)]}
    >
      {part.pages.map((page) => (
        <CheckRow
          key={page}
          name={manual.pages.find(({ id }) => id === page)?.title ?? page}
          note={page}
          isOn={!!read[`manual/${page}`]}
          onChange={(on) => holdPages([page], on)}
          onOpen={() => go({ screen: 'book', place: { shelf: 'manual', page } })}
        />
      ))}
    </Folder>
  )
}

type Change = [title: string, change: () => void]
/** Раздел, который разворачивается в список. */
function Folder(props: { title: string; give: Change; take: Change; children: React.ReactNode }) {
  const { title, give, take, children } = props
  const [isOpen, setOpen] = useState(false)
  const side = (
    <Row>
      {[give, take].map(([name, change]) => (
        <Act key={name} aria-label={`${name}: ${title.split(' · ')[0]}`} onClick={() => apply(change)}>
          {name}
        </Act>
      ))}
      <Act aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        {isOpen ? 'Свернуть' : 'Список'}
      </Act>
    </Row>
  )
  return (
    <Group title={title} side={side}>
      {isOpen && children}
    </Group>
  )
}
