import type { Diagram } from './types.ts'

/** Записка, которую дарит соперник. */
export interface Note {
  /** Имя в прогрессе: первое русское название. Заголовок можно менять, имя нельзя. */
  id: string
  title: string
  about: string
  /** Имя того, кто дарит. */
  giver: string
  /** Слова при вручении. */
  words: string | null
  stage: number
  /** Страница Sensei's Library. */
  page: string
  /** Абзацы и диаграммы. Нет: записка ещё не написана. */
  parts?: (string | Diagram)[]
}

export interface ManualStep {
  text: string
  diagram?: Diagram
}
export interface ManualPage {
  id: string
  part: string
  title: string
  /** Главная мысль. */
  lead: string
  topic?: string
  /** «14 кю и сильнее»: новичку рано. */
  from?: string
  steps: ManualStep[]
  mistake?: ManualStep
  practice: { lessons: string[]; problems: string[]; positions: number[] }
  neighbours: string[]
}
export interface ManualPart {
  id: string
  title: string
  about: string
  pages: string[]
}
export interface Manual {
  parts: ManualPart[]
  pages: ManualPage[]
}
