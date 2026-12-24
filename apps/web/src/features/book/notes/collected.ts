// Записки, которые человек собрал. В адресе записка стоит под номером, считая с единицы.
import { type Note, notes, people, personByName, type PersonId } from '@tropa/content'
import type { Saved } from '../../../model/index.ts'

export const collected = ({ notes: have }: Saved): Note[] =>
  notes.filter((note) => note.parts && have.includes(note.title))
export const numberOf = (note: Note): number => notes.indexOf(note) + 1
export const giverOf = (note: Note): PersonId => personByName(note.giver)!
export const colorOf = (note: Note): string => people[giverOf(note)].color
export const isFresh = ({ read }: Saved, note: Note): boolean => !read[note.title]
