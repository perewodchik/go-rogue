import type { Diagram } from './types.ts'

/** Записка, которую дарит соперник. */
export interface Note {
  /** Имя в прогрессе: первое русское название. Заголовок можно менять, имя нельзя. */
  id: string
  title: string
  about: string
  /** Имя того, кто дарит. */
  giver: string
  /** За какую встречу на тропе дарят. От неё же размер доски, на которой записку можно выиграть. */
  step: string
  /** Слова при вручении. */
  words: string | null
  stage: number
  /** Страница Sensei's Library. */
  page: string
  /** Абзацы и диаграммы. Нет: записка ещё не написана. */
  parts?: (string | Diagram)[]
}

export interface ManualStep {
  /** У строки памятки: верный ход или ошибка. */
  verdict?: 'good' | 'bad'
  text: string
  diagram?: Diagram
  /** Подзаголовок и продолжение: абзацы и ещё рисунки. Только у статьи. */
  title?: string
  more?: (string | Diagram)[]
}
/** Один вопрос страницы-сравнения. Числа это шаги страницы, номер после последнего шага это частая ошибка. */
export interface ManualPair {
  title: string
  ask: string
  good?: number
  bad?: number
  /** Сравнивать не с чем: одна доска на весь разворот. */
  only?: number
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
  /** Нет: разбор по шагам. article: длинный текст с рисунками по ходу, compare: две доски рядом. */
  view?: 'article' | 'compare'
  pairs?: ManualPair[]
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
