// Итог: счёт, перелом, записка, разбор и куда дальше.
import { type Note, notes } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { Button } from '@tropa/ui'
import { canSkip, duelRecord, findStep, getSaved, phraseText, skipPast } from '../../model/index.ts'
import { close, go, open } from '../../nav/index.ts'
import { type Choice, countedLand, type SheetContent } from '../../table/index.ts'
import type { Outcome } from './finish.ts'
import { lineOf } from './lines.ts'
import type { Match } from './match.ts'
import { MatchTally } from './MatchTally.tsx'
import styles from './Result.module.css'
import { findMoments, type Moment } from './moments.ts'
import { review } from './review.ts'
import { rematch } from './terms.ts'
import { nameOf } from './texts.ts'

export async function showResult(match: Match, outcome: Outcome): Promise<void> {
  const { desk, table, game } = match
  const { terms } = game
  const parting = lineOf(match.rival, outcome.won ? 'lose' : 'win')
  const showUnder = () => match.talk([briefOf(outcome)], parting)
  const end = game.board.copy()
  /** Подписи ещё нет: главное действие это следующая партия. */
  const goesOn = terms.boss && !outcome.cleared
  showUnder()
  if (outcome.won) desk.cheer()
  // Важные места досчитываются, пока человек читает итог.
  let moments: Moment[] | null = terms.first ? [] : null
  const search = moments ? null : findMoments(match)
  search?.catch(() => {})
  for (;;) {
    const answer = desk.ask(sheetOf(match, outcome, moments, goesOn))
    const found = moments ? null : search
    const choice = await (found ? Promise.race([answer, found]) : answer)
    if (Array.isArray(choice)) moments = choice
    else if (choice === 'note') return readNote(outcome.note!)
    else if (choice === 'skip') return skipBoss(match)
    else if (choice === 'look') {
      if ((await review(match, moments!)) === 'again') return
      showUnder()
      table.show(end, game.lastPoint && end.at(game.lastPoint) ? game.lastPoint : null)
      if (outcome.score) table.territory(countedLand(table.board, terms.counting ?? 'area'))
    } else return leave(match, choice === 'alt' || !outcome.cleared)
  }
}

function leave({ game: { terms } }: Match, again: boolean): void {
  if (terms.onDone) return terms.onDone(again)
  if (!again) return close(terms.free || terms.start ? undefined : { screen: 'trail' })
  close()
  open(rematch(terms))
}
/** Подпись подождёт: дорога открывается, а вернуться можно в любой день. */
function skipBoss({ game: { terms } }: Match): void {
  skipPast(terms.id)
  close({ screen: 'trail' })
}
function readNote(note: Note): void {
  close({ screen: 'trail' })
  go({ screen: 'book', place: { shelf: 'notes', at: String(notes.indexOf(note) + 1) } })
}

function briefOf({ tie, won, margin, score, sum }: Outcome): string {
  const { t, num } = i18n.now
  if (tie) return t('Поровну')
  if (!score) return phraseText(sum)
  const values = { n: margin, k: num(margin) }
  return won
    ? t('Больше на {k} очко|Больше на {k} очка|Больше на {k} очков', values)
    : t('Меньше на {k} очко|Меньше на {k} очка|Меньше на {k} очков', values)
}

function sheetOf(match: Match, outcome: Outcome, moments: Moment[] | null, goesOn: boolean): SheetContent {
  const { t } = i18n.now
  const { score, cleared, note } = outcome
  const again = t('Ещё партию')
  const step = goesOn && !match.game.terms.simulated && findStep(match.game.terms.id)
  return {
    title: titleOf(match, outcome),
    ...(score && { foot: () => <MatchTally match={match} score={score} /> }),
    hasFoe: true,
    after: (choose) => (
      <Extras
        words={bodyOf(match, outcome, moments, goesOn)}
        note={note}
        moments={moments}
        canSkip={!!step && canSkip(getSaved(), step)}
        choose={choose}
      />
    ),
    // Уйти можно стрелкой назад: второй такой кнопки не нужно.
    go: cleared ? t('Дальше') : again,
    onward: cleared,
    alt: cleared ? again : undefined,
  }
}
function titleOf(match: Match, { signed, tie, won }: Outcome): string {
  const { t } = i18n.now
  if (signed) return t('{foe} ставит подпись', { foe: nameOf(match.rival) })
  if (tie) return t('Ничья')
  return won ? t('Победа') : t('Не в этот раз')
}
function bodyOf({ game }: Match, { won, handicap }: Outcome, moments: Moment[] | null, goesOn: boolean) {
  const { t } = i18n.now
  const worst = moments?.reduce<Moment | null>((a, b) => (a && a.loss >= b.loss ? a : b), null)
  return [
    goesOn && t('Побед {w} из 2. Для подписи нужны две.', { w: duelRecord(getSaved(), game.terms.id).w }),
    worst && !won && t('Перелом случился на ходу {k}.', { k: worst.index + 1 }),
    handicap,
  ]
    .filter(Boolean)
    .join(' ')
}

interface ExtrasProps {
  /** Сколько побед до подписи и где был перелом. */
  words: string
  note: Note | undefined
  moments: Moment[] | null
  /** Хозяин доски никак не даётся: можно идти дальше без подписи. */
  canSkip: boolean
  choose(choice: Choice): void
}
/** Что дальше: стоит под доской, прямо над кнопками. */
function Extras({ words, note, moments, canSkip, choose }: ExtrasProps) {
  const { t } = i18n.now
  const count = moments?.length
  if (!words && !note && moments && !count && !canSkip) return null
  return (
    <div className={styles['extras']}>
      {words && <p>{words}</p>}
      {note && (
        <button type="button" className={styles['slip']} onClick={() => choose('note')}>
          <i>{t('Новая записка')}</i>
          <b>{t(note.title)}</b>
          <span>{t('Записка для книги. Прочитать')}</span>
        </button>
      )}
      {!moments && <Button disabled>{t('Ищу важные ходы…')}</Button>}
      {!!count && (
        <Button onClick={() => choose('look')}>
          {t('Разобрать {n} важный ход|Разобрать {n} важных хода|Разобрать {n} важных ходов', { n: count })}
        </Button>
      )}
      {canSkip && <Button onClick={() => choose('skip')}>{t('Пропустить и идти дальше')}</Button>}
    </div>
  )
}
