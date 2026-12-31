// Наборы «Где ходить?» по порядку: только слова для списка.
import type { Brief } from '../lessons/index.ts'

export const WHERE_BRIEFS: readonly Brief[] = [
  {
    id: 'where-weak',
    title: 'Сначала слабые',
    about: 'Один ход спасает ваши камни, остальные красивы, но опаздывают.',
  },
  {
    id: 'where-key',
    title: 'Важная точка',
    about: 'Место, нужное обоим: кто пришёл первым, тот и сильнее.',
  },
  {
    id: 'where-big',
    title: 'Большое место',
    about: 'Никто не в беде. Какая часть доски стоит дороже?',
  },
]
