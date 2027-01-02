import type { Color, Counting, Point } from '@tropa/go'

/** Ход одной строкой: 'Bcd' чёрные в cd, 'W--' белые пасуют. */
export type MoveText = `${Color}${string}`

/** Чего на доске не видно, а для счёта нужно. */
export interface Reckoning {
  /** Сколько чужих камней снял каждый. */
  prisoners: Record<Color, number>
  /** Нет: о коми ещё не спрашивают. */
  komi?: number
}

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
  /** Из чего складывается счёт: число стоит на пункте и относится к куску вокруг него. */
  parts?: Record<Point, number>
  /** Показать только кусок доски вокруг камней, а не всю. */
  part?: true
  /** Показать только этот кусок доски, края включены: слева, сверху, справа, снизу. */
  window?: readonly [x0: number, y0: number, x1: number, y1: number]
  /** Показать счёт: сколько в каждом куске и что вышло. */
  count?: Reckoning
}

/** Проверка себя: диаграмма урока, отражённая и с другими цветами. */
export interface Check {
  diagram: number | 'trap'
  /** Сколько первых ходов диаграммы сыграть. */
  moves: number
  /** Кто отвечает. Нет поля: тот, кто ходит первым. */
  answers?: Color
  /** Другие верные продолжения до поворота диаграммы. */
  alternatives?: MoveText[][]
  goal: string
  explanation?: string
}

/** Чего нет, решает размер доски: 9×9 считают по площади, доски побольше по территории. */
export interface CountTask {
  counting?: Counting
  /** Спросить только об одной стороне. Нет: об обеих. */
  side?: Color
  /** Спросить разницу: на сколько очков эта сторона впереди без коми. */
  lead?: Color
  /** На сколько можно ошибиться. */
  spare?: number
  /** Мёртвые камни ещё стоят: их снимут вместе с ответом. */
  dead?: Point[]
  /** Нет: партия окончена, назвать счёт. */
  task?: string
  /** Что нужно знать до подсчёта: стоит под вопросом. */
  given?: string
  /** Как это считают быстрее. */
  explanation?: string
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
      /** Почему этот ход: видно после ответа. */
      explanation?: string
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
  /** Назвать счёт. Пленники и коми лежат в position.count, куски для подсказки в position.parts. */
  | ({ kind: 'count'; position: Diagram } & CountTask)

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

/** Ошибка, которую доска доигрывает сама: ходы с начала задачи и слова, чем она плоха. */
export interface WrongLine {
  line: MoveText[]
  why: string
}

export interface Problem {
  id: string
  size: number
  black: Point[]
  white: Point[]
  line: MoveText[]
  /** Другие верные продолжения. */
  alternatives: MoveText[][]
  wrong?: WrongLine[]
  task: string
  explanation?: string
  /** Урок о приёме, которым она решается, если это не приём её урока. */
  about?: string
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
  kyu: string
  sections: { title: string; lessons: { id: string; title: string; ready: boolean }[] }[]
}

/** Где искать решённое неверно: задача урока или его шаг. В таком виде ошибка лежит в прогрессе. */
export type ExerciseRef = { lesson: string; i: number } | { lesson: string; step: number }

interface StepBase {
  position: Diagram
  /** Нет у шагов, где только показывают. */
  ref?: ExerciseRef
}
export interface SolveStep extends StepBase {
  kind: 'solve'
  /** Верный ход за ходом. Чужие ходы доска делает сама. */
  line: MoveText[]
  alternatives: MoveText[][]
  /** Ошибки, которые доска доигрывает до конца. */
  wrong?: WrongLine[]
  answers: Color
  /** Условие. У проверки себя вместо него goal: одна цель без слов о том, чей ход. */
  task?: string
  goal?: string
  explanation?: string
  /** Урок о приёме, которым она решается, если это не приём её урока. */
  about?: string
  /** Страница Sensei's Library, откуда взята задача. */
  source?: string
}
export type LessonStep =
  | (StepBase & { kind: 'show'; trap?: true })
  | SolveStep
  | (StepBase & Omit<Extract<Extra, { kind: 'choice' }>, 'position'>)
  | (StepBase & Omit<Extract<Extra, { kind: 'dead' }>, 'position'>)
  | (StepBase & { kind: 'count' } & CountTask)
