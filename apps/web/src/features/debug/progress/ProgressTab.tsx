// Всё остальное, что помнит приложение: записки, ошибки, незаконченные партии, запись целиком.
import { type Note, notes, people, type PersonId } from '@tropa/content'
import { useState } from 'react'
import {
  forgetMistakes,
  giveAllNotes,
  holdNote,
  openGames,
  saveOpenGame,
  startOver,
  useSaved,
} from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { Act, Flag, Group, Row, Soft } from '../parts.tsx'
import { apply } from '../redraw.ts'
import { RawText } from './RawText.tsx'
import { Slots } from './Slots.tsx'

export function ProgressTab() {
  const state = useSaved()
  return (
    <>
      <Group title="Начать заново">
        <Row>
          <Act onClick={() => apply(() => startOver('blank', { keepHero: true }))}>С нуля</Act>
          <Act onClick={() => apply(() => startOver('sample', { keepHero: true }))}>
            С образца: середина района
          </Act>
        </Row>
      </Group>
      <Slots />
      <Group title={`Ошибки на повторение: ${state.fix.length}`}>
        <Row>
          <Act disabled={!state.fix.length} onClick={() => open({ kind: 'mistakes' })}>
            Решать
          </Act>
          <Act disabled={!state.fix.length} onClick={() => apply(forgetMistakes)}>
            Забыть все
          </Act>
          <Act onClick={() => open({ kind: 'mix' })}>Открыть смесь</Act>
        </Row>
      </Group>
      <WaitingGames />
      <Notes held={state.notes} />
      <RawText />
    </>
  )
}

function WaitingGames() {
  const games = openGames(useSaved())
  return (
    <Group title={`Незаконченные партии: ${games.length}`}>
      {games.map(({ D, log }) => (
        <Row key={D.id}>
          <span>
            {people[D.foe as PersonId].name}, ходов {log.length} ({D.id})
          </span>
          <Act onClick={() => open({ kind: 'resume', game: D.id })}>Открыть</Act>
          <Act onClick={() => apply(() => saveOpenGame(D.id, null))}>Убрать</Act>
        </Row>
      ))}
    </Group>
  )
}

function Notes({ held }: { held: readonly string[] }) {
  const [isOpen, setOpen] = useState(false)
  const written = notes.filter((note) => note.parts)
  const isHeld = (note: Note) => held.includes(note.title)
  const side = <Act onClick={() => setOpen(!isOpen)}>{isOpen ? 'Свернуть' : 'Список'}</Act>
  return (
    <Group title={`Записки: ${written.filter(isHeld).length} из ${written.length}`} side={side}>
      <Row>
        <Act onClick={() => apply(giveAllNotes)}>Собрать все</Act>
        <Act onClick={() => apply(() => written.forEach((note) => holdNote(note, false)))}>Убрать все</Act>
      </Row>
      {isOpen &&
        written.map((note) => (
          <Flag key={note.page} on={isHeld(note)} onChange={(on) => apply(() => holdNote(note, on))}>
            {note.title} ({note.giver})
          </Flag>
        ))}
      {isOpen && notes.length > written.length && (
        <Soft>Ещё не написано: {notes.length - written.length}</Soft>
      )}
    </Group>
  )
}
