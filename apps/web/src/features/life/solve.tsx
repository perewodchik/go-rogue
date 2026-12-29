// Одна задача за столом. Белые отвечают на любой ход: на верный самым упорным, на ошибку самым сильным.
// Ошибку можно доиграть и увидеть, чем она кончится, или сразу вернуть ход.
import {
  type Diagram,
  type LifeAnswer,
  lifeAnswer,
  lifeMoves,
  type LifeProblem,
  type LifeTurn,
} from '@tropa/content'
import { type Move, type Point, replay } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { ReactNode } from 'react'
import type { Choice, Desk, SheetContent } from '../../table/index.ts'
import { goalText, hintText, KO_MASTER, lostText, mentorOf, missedText, solvedText } from './words.ts'

export const diagramOf = ({ black, white }: LifeProblem): Diagram => ({
  ...{ text: '', size: 19, black, white, moves: [], labels: {}, marks: [] },
  part: true,
})

/** Столько белые думают перед ответом: видно, что это их ход, а не часть вашего. */
const REPLY = 380

/** Что вышло из хода. isAside: он в стороне от боя, такой ответ заранее не посчитан. */
type Played = LifeAnswer & { isAside?: true }

/** Положение, к которому можно вернуться: какой узел и сколько ходов сделано. */
interface Stop {
  at: number
  count: number
}

export class LifeTable {
  private readonly desk: Desk
  private readonly problem: LifeProblem
  private readonly turns: readonly LifeTurn[]
  private readonly foot: () => ReactNode
  private moves: Move[] = []
  /** Последнее положение, где всё ещё верно. */
  private safe: Stop = { at: 0, count: 0 }
  private at = 0
  private isLost = false
  /** Решили сами: без ошибок, подсказок и показа. */
  isClean = true

  constructor(desk: Desk, problem: LifeProblem, turns: readonly LifeTurn[], foot: () => ReactNode) {
    this.desk = desk
    this.problem = problem
    this.turns = turns
    this.foot = foot
  }

  /** Решает до конца. Возвращает последний ответ: по нему видно, чем кончилось. */
  async solve(): Promise<LifeAnswer> {
    const { desk } = this
    const { t } = i18n.now
    desk.table.lay(diagramOf(this.problem))
    let note: Pick<SheetContent, 'note' | 'tone'> = {}
    let isHinted = false
    for (;;) {
      const chosen = await this.ask({
        ...note,
        act: this.isLost ? t('Доиграйте или верните ход') : t('Ход чёрных'),
        stone: 'B',
        links: this.isLost
          ? [{ choice: 'show', label: t('Показать решение'), icon: 'play' }]
          : [{ choice: 'hint', label: isHinted ? t('Показать решение') : t('Подсказка'), icon: 'play' }],
        ...(this.isLost && { go: t('Вернуть ход') }),
      })
      if (chosen === 'go') {
        this.back()
        note = {}
        continue
      }
      if (chosen === 'hint' && !isHinted) {
        isHinted = true
        this.isClean = false
        note = { note: hintText(this.problem) }
        continue
      }
      if (typeof chosen !== 'object') return this.show()
      const done = await this.play(chosen.point)
      if (!done) continue
      if (done.good) {
        if (done.end) return done
        note = { note: t('Верно. Белые сопротивляются, продолжайте.'), tone: 'ok' }
        continue
      }
      if (done.end) {
        if ((await this.tellLost(done)) === 'show') return this.show()
        this.back()
        note = {}
        continue
      }
      note = { note: missedText(this.missed(done)), tone: 'bad' }
    }
  }

  /** Ход чёрных и ответ белых. null: сюда нельзя. */
  private async play(point: Point): Promise<Played | null> {
    const { desk } = this
    const { table } = desk
    if (table.board.refusal('B', point)) {
      desk.nope()
      return null
    }
    const answer = this.answerTo(point)
    if (!answer.good && !this.isLost) {
      this.isLost = true
      this.isClean = false
    }
    await table.put(point, 'B')
    this.moves.push({ color: 'B', point })
    table.marks([{ point, kind: answer.good ? 'good' : 'cross' }])
    await this.reply(answer)
    if (answer.next !== undefined) this.at = answer.next
    if (answer.good) this.safe = { at: this.at, count: this.moves.length }
    this.showEyes(answer)
    return answer
  }

  private answerTo(point: Point): Played {
    const answer = lifeAnswer(this.turns[this.at]!, point)
    const after = this.desk.table.board.copy()
    after.play({ color: 'B', point })
    return answer.reply && after.refusal('W', answer.reply) ? { end: 'lost', isAside: true } : answer
  }

  private captured = 0
  private async reply({ reply }: LifeAnswer): Promise<void> {
    this.captured = 0
    if (!reply) return void this.moves.push({ color: 'W', point: null })
    await this.desk.sleep(REPLY)
    this.captured = await this.desk.table.put(reply, 'W')
    this.moves.push({ color: 'W', point: reply })
  }
  private showEyes({ eyes }: LifeAnswer): void {
    const { table } = this.desk
    if (!eyes) return
    const color = this.problem.goal === 'kill' ? 'W' : 'B'
    // В большой комнате хватит одной метки: глаз там всё равно будет.
    table.marks(
      eyes.map((room) => ({ point: room.find((point) => !table.at(point)) ?? room[0]!, kind: 'ring' })),
    )
    table.territory({ B: [], W: [], [color]: eyes.flat() })
  }

  /** Возвращает доску туда, где ещё не ошиблись. */
  private back(): void {
    const { at, count } = this.safe
    this.at = at
    this.isLost = false
    this.moves = this.moves.slice(0, count)
    const last = this.moves.findLast(({ point }) => point)?.point ?? null
    this.desk.table.show(replay(diagramOf(this.problem), this.moves), last)
  }

  /** Показывает решение с последнего верного места. */
  private async show(): Promise<LifeAnswer> {
    const { desk } = this
    const { t } = i18n.now
    this.isClean = false
    this.back()
    desk.say({ ...this.head(), act: t('Смотрите на доску'), foot: this.foot })
    for (;;) {
      await desk.sleep(REPLY * 2)
      const [point] = lifeMoves(this.turns[this.at]!)
      const answer = (await this.play(point!))!
      if (answer.end) return answer
    }
  }

  private tellLost(answer: Played): Promise<Choice> {
    const { t } = i18n.now
    const isKo = answer.end === 'ko'
    return this.desk.ask({
      ...this.head(),
      ...(isKo && { mentor: { who: KO_MASTER } }),
      note: answer.isAside
        ? t('Этот ход в стороне от боя. Вернитесь и попробуйте ближе к группе.')
        : lostText(this.missed(answer)),
      tone: 'bad',
      foot: this.foot,
      links: [{ choice: 'show', label: t('Показать решение'), icon: 'play' }],
      go: t('Вернуть ход'),
    })
  }
  private missed(answer: LifeAnswer) {
    const isShared = !!answer.reply && lifeMoves(this.turns[this.safe.at]!).includes(answer.reply)
    return { problem: this.problem, answer, captured: this.captured, isShared }
  }

  private head(): SheetContent {
    return { mentor: { who: mentorOf(this.problem) }, title: goalText(this.problem), pinned: true }
  }
  /** Ждёт ход или кнопку. */
  private async ask(content: SheetContent): Promise<Choice | { point: Point }> {
    const { desk } = this
    const { table } = desk
    const pressed = new AbortController()
    const [right] = lifeMoves(this.turns[this.safe.at]!)
    const tapped = desk
      .expecting({ text: right!, give: () => table.choose(right!) }, table.askMove('B', pressed.signal))
      .then((point) => ({ point }))
    // Нажали кнопку: доску больше не ждём, и это не ошибка.
    tapped.catch(() => {})
    try {
      return await Promise.race([desk.ask({ ...this.head(), foot: this.foot, ...content }), tapped])
    } finally {
      pressed.abort()
    }
  }

  /** Решено: последнее слово и дорога дальше. */
  tellSolved(answer: LifeAnswer, go: string): Promise<Choice> {
    const { t } = i18n.now
    const { title, note } = solvedText(this.problem, answer)
    const isKo = answer.end === 'ko'
    return this.desk.ask({
      ...this.head(),
      ...(isKo && { mentor: { who: KO_MASTER } }),
      ...{ title, note, go, tone: 'ok', onward: true, foot: this.foot },
      alt: t('Ещё раз'),
    })
  }
}
