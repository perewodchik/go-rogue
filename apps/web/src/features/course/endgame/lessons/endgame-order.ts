// Занятие 5 курса «Конец партии»: в каком порядке брать места.
import type { EndgameLesson } from '../lesson.ts'

export const ENDGAME_ORDER: EndgameLesson = {
  id: 'endgame-order',
  lead: 'Сначала места, где соперник обязан ответить. Потом по цене, от дорогих к дешёвым.',
  ideas: [
    {
      position: 'endgame-order-1',
      title: 'Сначала сэнтэ',
      steps: [
        'Открыты два места: F5 с G5 и край на J5.',
        'Белые начинают с G5: здесь чёрным придётся ответить.',
        'Чёрные закрываются на F5.',
        'Ход снова у белых, и J5 тоже достаётся им.',
      ],
    },
    {
      position: 'endgame-order-2',
      title: 'Дорогое раньше дешёвого',
      why: 'Сначала самое дорогое.',
      steps: [
        'Ход на J7 стоит два очка, ход на F5 одно.',
        'Белые берут J7.',
        'Чёрным осталось F5. Начни белые с F5, они потеряли бы очко.',
      ],
    },
  ],
  tasks: [
    { position: 'endgame-order-3' },
    { position: 'endgame-order-4', why: 'Сначала сэнтэ: соперник ответит, и второе место тоже ваше.' },
    { position: 'endgame-order-5' },
    { position: 'endgame-order-6', why: 'Сначала сэнтэ: соперник ответит, и второе место тоже ваше.' },
    { position: 'endgame-order-7', why: 'Здесь соперник ответит, и второе место тоже останется вам.' },
    { position: 'endgame-order-8' },
  ],
  sources: [{ book: 'endgame 118–155', about: 'порядок ходов: сэнтэ, потом по цене' }],
}
