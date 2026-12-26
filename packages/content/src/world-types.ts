export type PersonId =
  | 'goro'
  | 'mika'
  | 'toma'
  | 'fumi'
  | 'ryoko'
  | 'enso'
  | 'zheng'
  | 'soyun'
  | 'kei'
  | 'aoi'
  | 'viktor'
  | 'shizuka'
  | 'lin'
  | 'leon'
  | 'arata'
  | 'nao'
export type HeroId = 'hero-a' | 'hero-b' | 'hero-c' | 'hero-d'
export type DistrictId = 'tea' | 'market' | 'temple' | 'port' | 'school' | 'salon' | 'hall'

export interface Person {
  name: string
  role: string
  /** Как играет. */
  style: string
  /**
   * Сила в кю на каждой доске, где её измерили: слабые на большой доске ещё слабее. Число больше 30
   * значит слабее любого новичка. Как мерили: docs/architecture/06-strength.md. Нао растёт вместе с игроком.
   */
  kyu?: Partial<Record<number, number>>
  color: string
  /** Хозяин доски: ставит подпись. */
  boss?: true
}

export interface LessonStop {
  kind: 'lesson'
  /** Он же номер урока. */
  id: string
}
export interface DuelStop {
  kind: 'duel'
  id: string
  title: string
  rival: PersonId
  komi?: number
  /** Размер доски, если не 9×9. */
  size?: number
  /** Играют до первого снятого камня. */
  first?: true
  boss?: true
}
export interface StoryStop {
  kind: 'story'
  id: string
  title: string
}
export type TrailStep = LessonStop | DuelStop | StoryStop

/** Остановка на ветке: задачи урока, позиция или страница учебника. */
export type BranchStop = { problems: string } | { position: number } | { page: string }

/**
 * Ветка растёт из шага at и добавляет то, чему этот шаг научил. Не больше трёх остановок.
 * Открывается, когда шаг пройден, и её предлагают следующей, но дорога её никогда не ждёт.
 * Ставьте ветки не чаще, чем через шаг:
 * на шаге с веткой дорога поворачивает, а ветка уходит внутрь поворота.
 */
export interface Branch {
  at: string
  /** Какой предмет стоит на полянке. */
  look: string
  title: string
  stops: BranchStop[]
}

export interface District {
  id: DistrictId
  name: string
  /** Ступень программы. */
  stage: number
  chapter: number
  people: PersonId[]
  teacher: PersonId
  scene: string
  picture: string
  /** Пусто: район ещё впереди. */
  steps: TrailStep[]
  branches: Branch[]
}

/** С какого места начинает тот, кто уже умеет играть. */
export type SkipLevel = 'rules' | 'tea' | 'market'
export interface StoryAnswer {
  say: string
  reply: string
  level?: SkipLevel
  then?: StoryLine
}
export type StoryLine =
  { who: PersonId; text: string; ask?: undefined } | { who: PersonId; ask: StoryAnswer[]; text?: undefined }
export interface Story {
  place: DistrictId
  lines: StoryLine[]
}

export interface TopicGroup {
  id: string
  title: string
}
/** Тема: общий ключ для навыков, веток тропы, задач и учебника. */
export interface Topic {
  id: string
  group: string
  title: string
  /** Уроки, которые уже есть на тропе. */
  lessons: string[]
  /** Районы, где тема откроется. */
  later?: DistrictId[]
  /** Уроки, у которых есть задачи на эту тему. */
  problems: string[]
  positions: number[]
  /** Главная страница учебника. */
  page: string
  /** Приём можно заметить в партии. */
  inGames?: true
}

export type LineEvent =
  | 'greet'
  | 'capture'
  | 'captured'
  | 'atari'
  | 'cut'
  | 'saved'
  | 'think'
  | 'lead'
  | 'behind'
  | 'win'
  | 'lose'
  | 'undo'
  | 'handicap'
  | 'note'
export type RivalLines = Record<LineEvent, string[]>
