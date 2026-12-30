// Партии на самом OGS: наш бот против бота сайта, без рейтинга, с аккаунта хозяина. В счёт замера не идут.
import type { PersonId } from '@tropa/content'

export interface LiveGame {
  bot: PersonId
  /** Имя соперника на OGS. */
  rival: string
  size: number
  isWon: boolean
  /** Номер партии на OGS. */
  game: number
}

export const liveGames: readonly LiveGame[] = [
  { bot: 'kei', rival: 'GnuGo', size: 9, isWon: true, game: 93788115 },
  { bot: 'kei', rival: 'Bergamot', size: 9, isWon: true, game: 93788470 },
  { bot: 'kei', rival: 'Bouvardia', size: 9, isWon: true, game: 93788471 },
  { bot: 'kei', rival: 'Carnation', size: 9, isWon: true, game: 93788557 },
  { bot: 'kei', rival: 'amybot-ddk', size: 9, isWon: true, game: 93788658 },
  { bot: 'kei', rival: 'Deutzia', size: 9, isWon: false, game: 93788659 },
  { bot: 'goro', rival: 'Amaranthus', size: 9, isWon: true, game: 93788469 },
  { bot: 'goro', rival: 'Oroton', size: 9, isWon: false, game: 93788468 },
]
