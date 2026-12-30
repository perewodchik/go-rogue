// Из чего состоит занятие курса. Цены ходов во всех занятиях посчитаны KataGo 25.12.2026:
// японские правила, коми 6,5, 160–500 просмотров на позицию. В тексте они округлены.

/** Рисунок занятия. Ходы записаны как на доске с координатами: 'Q16 D16', первый ход чёрных. */
export interface Figure {
  /** Что уже сыграно. Прочерк вместо хода: сторона пропустила очередь, так ставят камни одного цвета. */
  setup: string
  /** Что показывает доска. Начинает тот, чей сейчас ход. */
  line?: string
  letters?: Readonly<Record<string, string>>
  caption: string
}
export interface Block {
  /** Мелкий заголовок у доски. good и bad красят его. */
  title: string
  tone?: 'good' | 'bad'
  text: string[]
  figure: Figure
}
export interface Chapter {
  title: string
  text: string[]
  /** Новое слово и что оно значит. */
  terms?: [word: string, meaning: string][]
  blocks: Block[]
  /** Мысль, с которой уходят из главы. */
  rule: string
}
export type Grade = 'good' | 'fine' | 'weak'
export interface Task {
  setup: string
  ask: string
  answers: { point: string; grade: Grade; cost: string; why: string }[]
}
/** Занятие в списке курса. */
export interface Brief {
  /** Он же в адресе и в прогрессе: не менять. */
  id: string
  title: string
  /** Одна строка в списке занятий. */
  about: string
}
export interface Lesson extends Brief {
  /** Статьи Sensei's Library, с которыми сверены мысли занятия. Слова и позиции свои. */
  articles: string[]
  lead: string
  chapters: Chapter[]
  tasks: Task[]
  checks: [ask: string, answer: string][]
  mistakes: [mistake: string, better: string][]
}
