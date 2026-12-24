import type { Color, Point } from '@tropa/go'

/** Ход одной строкой: 'Bcd' чёрные в cd, 'W--' белые пасуют. */
export type MoveText = `${Color}${string}`

export interface Diagram {
  text: string
  size: number
  black: Point[]
  white: Point[]
  moves: MoveText[]
  /** Буквы на пунктах. */
  labels: Record<Point, string>
  marks: Point[]
  /** Вырезка из большой доски: показывать край нельзя, его здесь нет. */
  fragment?: true
  /** Показать территорию цветом. */
  territory?: true
}

/** Проверка себя: диаграмма урока, отражённая и с другими цветами. */
export interface Check {
  diagram: number | 'trap'
  /** Сколько первых ходов диаграммы сыграть. */
  moves: number
  /** Кто отвечает. Нет поля: тот, кто ходит первым. */
  answers?: Color
  goal: string
}

/** Шаг, придуманный для приложения. */
export type Extra =
  | { kind: 'show'; position: Diagram }
  | {
      kind: 'solve'
      position: Diagram
      answers?: Color
      /** Другие верные ответы. */
      alternatives?: MoveText[][]
      task: string
    }
  | {
      kind: 'choice'
      position: Diagram
      /** Ходы, которые доска сделает до вопроса. */
      before: MoveText[]
      question: string
      options: string[]
      right: number
      explanation: string
    }
  | { kind: 'dead'; position: Diagram; dead: Point[]; question: string; explanation: string }

export interface Lesson {
  id: string
  title: string
  /** Чему человек научился. */
  skill: string
  idea: string
  diagrams: Diagram[]
  /** Частая ошибка. */
  trap: Diagram | null
  checks: Check[]
  extras: Extra[]
  /** Страницы Sensei's Library. */
  sources: string[]
}

export interface Problem {
  id: string
  size: number
  black: Point[]
  white: Point[]
  line: MoveText[]
  /** Другие верные продолжения. */
  alternatives: MoveText[][]
  task: string
  source: string
}

/** Позиция с 9×9, которую доигрывают с соперником. В прогрессе хранится её порядковый номер. */
export interface PlayPosition {
  title: string
  stage: number
  page: string
  turn: Color
  side: Color
  goal: string
  /** Название урока, после которого она открывается. */
  lesson: string
  black: Point[]
  white: Point[]
}

/** Ступень всей программы. Готовый текст есть не у всех уроков. */
export interface Stage {
  number: number
  title: string
  exam: string
  kyu: string
  sections: { title: string; lessons: { id: string; title: string; ready: boolean }[] }[]
}
