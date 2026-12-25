// Почта между копиями сервера о сеансах Fox. Сеанс держит одна копия, та, у которой открыт поток событий.
// Всё содержимое закрыто ключом из cookie браузера: прочесть его из базы нельзя.

/** Что сеанс оставляет на случай, если его продолжит другая копия. */
export interface FoxState {
  /** Вход и начатая партия. null: никто не вошёл. */
  box: string | null
  /** Что показать вкладкам, которые открыты через другие копии. */
  view: string
  /** Сколько секунд box ещё годится, если сеанс бросили. */
  life: number
}
export interface FoxHold {
  isMine: boolean
  box: string | null
  view: string | null
}

export interface FoxMail {
  /** Берёт сеанс, если его никто не держит или державший замолчал. */
  claim(browser: string, holder: string): Promise<FoxHold>
  /** Подтверждает, что сеанс ещё здесь, и забирает письма. null: его уже держит другой. */
  tend(browser: string, holder: string, state: FoxState | null): Promise<string[] | null>
  release(browser: string, holder: string, state: FoxState): Promise<void>
  /** Стирает всё о сеансе. Кто его держал, узнает об этом сам. */
  drop(browser: string): Promise<void>
  /** Письмо тому, кто держит сеанс. null: такого сеанса нет. */
  post(browser: string, letter: string): Promise<number | null>
  /** false: письмо уже забрали. */
  withdraw(no: number): Promise<boolean>
  answer(to: string, letter: string): Promise<void>
  takeAnswer(to: string): Promise<string | null>
  /** Убирает брошенное. */
  sweep(): Promise<void>
}

/** Столько секунд молчания, и сеанс может взять другая копия. */
export const SILENCE = 6
/** Письма нужны секунды, но часы у копий могут немного расходиться. */
export const LETTER_LIFE = 60
