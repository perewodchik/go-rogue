// Путь человека по приложению: что нажал, куда перешёл, как решал и играл.

/** Подробности события. Набранного текста и паролей здесь нет никогда. */
export type StepData = Record<string, string | number | boolean | null>
export interface JourneyStep {
  /** Время, оно же номер события в заходе: двух одинаковых не бывает. */
  at: number
  /** Вид события: press, page, sit, answer… */
  name: string
  /** Адрес экрана, где это случилось. */
  page: string
  data?: StepData
}
/** С чего и как зашли. */
export type VisitInfo = StepData

/** Порция событий. Заход это одна вкладка до получаса без дела. */
export interface NewSteps {
  visit: string
  /** Случайная метка браузера: по ней заходы гостя складываются в один путь. */
  device: string
  info: VisitInfo
  steps: JourneyStep[]
}

export interface Visit {
  id: string
  device: string
  /** Ключ игрока на сервере: u7 аккаунт, g31 гость. */
  who: string | null
  login: string | null
  ip: string
  info: VisitInfo
  started: number
  seen: number
  /** Сколько в нём событий. */
  steps: number
}
export interface VisitSteps {
  visit: string
  steps: JourneyStep[]
}
