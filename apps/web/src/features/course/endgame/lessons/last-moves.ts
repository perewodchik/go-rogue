// Занятие 6 курса «Конец партии»: последние ходы партии.
import type { EndgameLesson } from '../lesson.ts'

export const LAST_MOVES: EndgameLesson = {
  id: 'last-moves',
  lead: 'Посмотрите на всю границу и найдите все открытые места. Потом берите их по порядку, не пропуская ни одного.',
  ideas: [
    {
      position: 'last-moves-1',
      title: 'Три места подряд',
      steps: [
        'Открыты три места: E6, край у F1 и A4.',
        'Белые начинают с E6: здесь соперник ответит.',
        'Чёрные закрываются на D5.',
        'Теперь край, F1.',
        'Чёрные закрывают E1.',
        'Последнее очко на A4 тоже у белых.',
      ],
    },
    {
      position: 'last-moves-2',
      title: 'Поровну',
      steps: [
        'Открыты два места: D4 и край у F1. Цена у них одна.',
        'Чёрные берут D4.',
        'Белые закрывают край на F1. Больше спорить не о чем.',
      ],
    },
  ],
  tasks: [
    { position: 'last-moves-3' },
    { position: 'last-moves-4' },
    { position: 'last-moves-5' },
    { position: 'last-moves-6' },
    { position: 'last-moves-7' },
    { position: 'last-moves-8' },
  ],
  sources: [{ book: 'endgame 156–204', about: 'доиграть партию до конца, партии свои' }],
}
