// Партия с персонажем для общего стола.
import type { Color } from '@tropa/go'
import { useI18n, type Translator } from '@tropa/i18n'
import { Portrait } from '@tropa/ui'
import { useStore } from 'zustand'
import { faceOf, phraseText } from '../../model/index.ts'
import { useMemo } from 'react'
import { type StageAction, type StageGame, type StageSide, type Study, studyOf } from '../../table/index.ts'
import { FULL_HELP, type HelpKind } from './game.ts'
import type { Match, PlayCard } from './match.ts'
import { Talk, TalkKeys } from './Talk.tsx'
import { goalOf, rulesOf } from './texts.ts'

/** Позиция для разбора. На тропе помощь это чай, песок и веер, поэтому до конца партии компьютер молчит. */
function useStudied(match: Match, title: string): Study {
  const { game, ending } = match
  const { terms, setup, komi } = game
  const line = game.log.map(({ c, p }) => c + (p ?? '')).join(' ')
  return useMemo(() => {
    const isFree = terms.free && !terms.boss
    return studyOf({
      ...{ id: `match/${terms.seat}`, title, setup, komi },
      moves: line
        ? line.split(' ').map((move) => ({ color: move[0] as Color, point: move.slice(1) || null }))
        : [],
      turn: game.opener,
      help: ending ? 'full' : isFree ? 'count' : 'own',
      until: ending ? undefined : 'game',
    })
  }, [terms, setup, komi, game, line, ending, title])
}

export function useStageGame(match: Match): StageGame {
  const i18n = useI18n()
  const { t } = i18n
  const card = useStore(match.state, (state) => state.card)
  const content = useStore(match.desk.state, (state) => state.content)
  const { me, rival, board, log, terms } = match.game
  const moves = card?.moves ?? log.length
  const size = `${board.size}×${board.size}`
  const goal = goalOf(match.game)
  // Партия кончилась: победы посчитаны в итоге, а не в шапке.
  const shown = match.ending ? rulesOf(match.game) : goal
  const isSpecial = terms.first || !!terms.start
  const question = card?.resigning ? t('Сдаться? Партия запишется как поражение.') : ''
  // Это написано и в шапке.
  const title = terms.stored.t ? phraseText(terms.stored.t) : t('С соперником с тропы')
  const study = useStudied(match, title)
  const isGreeting = card?.tip === t('Продолжаем с хода {k}.', { k: moves + 1 })
  const tip = (!isGreeting && card?.tip) || ''
  return {
    title,
    study,
    brief: (isSpecial
      ? goal
      : [!match.ending && t('Ход {k}', { k: moves + 1 }), size, ...shown].filter(Boolean)
    ).join(' · '),
    terms: [size, ...goal],
    moves,
    foe: sideOf(match, card, rival, i18n),
    me: card && sideOf(match, card, me, i18n),
    person: match.rival,
    said: card?.say ?? '',
    status: statusOf(match, card, i18n),
    news: question || tip,
    turn:
      card && !card.busy && card.turn === me
        ? { color: me, refuses: (point) => !!match.game.board.refusal(me, point) }
        : null,
    isBoardFree: !card,
    actions: card ? actionsOf(match, card, i18n) : [],
    ask: card?.resigning
      ? {
          yes: t('Сдаться'),
          no: t('Играть дальше'),
          onYes: () => match.press('flag'),
          onNo: () => match.press('stay'),
        }
      : null,
    chat: null,
    talk: card
      ? null
      : {
          key: content,
          hasFoe: content.hasFoe,
          words: <Talk match={match} content={content} />,
          keys: <TalkKeys match={match} content={content} />,
        },
  }
}

function statusOf({ game }: Match, card: PlayCard | null, { t }: Translator): string {
  if (card?.turn !== game.me) return t('Ход соперника.')
  return card.moves ? t('Ваш ход.') : t('Поставьте камень на любое пересечение линий.')
}

function sideOf(match: Match, card: PlayCard | null, color: Color, { t }: Translator): StageSide {
  const { me, board } = match.game
  const isMe = color === me
  const isActive = card?.turn === color
  const turn = isMe ? t('ваш ход') : t('думает')
  return {
    color,
    name: isMe ? t('Вы') : match.foeName,
    rank: '',
    captured: card?.captured[color] ?? board.capturedBy(color),
    isActive,
    state: isActive ? turn : card?.passed === color ? t('пас') : '',
    clock: null,
    face: !isMe && <Portrait {...faceOf(match.rival)} />,
  }
}

function actionsOf(match: Match, card: PlayCard, { t }: Translator): StageAction[] {
  const kinds: { id: HelpKind; label: string; about: string }[] = [
    { id: 'tea', label: t('Чай'), about: t('Показать ход') },
    { id: 'sand', label: t('Песок'), about: t('Ход назад') },
    { id: 'fan', label: t('Веер'), about: t('Оценить счёт') },
  ]
  const help = kinds.flatMap(({ id, ...words }): StageAction[] => {
    const count = card.help?.[id]
    if (count === undefined) return []
    const isUseless = count <= 0 || (id === 'sand' && !card.canTakeBack)
    return [
      {
        ...{ ...words, id, icon: id, place: 'row', left: { count, of: FULL_HELP } },
        disabled: card.busy || isUseless,
        press: () => match.press(id),
      },
    ]
  })
  return [
    ...help,
    {
      ...{ id: 'pass', icon: 'pass', label: t('Пас'), about: t('Пропустить ход'), place: 'row' },
      question: t('Пропустить ход?'),
      disabled: card.busy,
      press: () => match.press('pass'),
    },
    {
      ...{ id: 'resign', icon: 'resign', label: t('Сдаться'), place: 'menu', isGrave: true },
      about: t('Партия запишется как поражение'),
      press: () => match.press('resign'),
    },
  ]
}
