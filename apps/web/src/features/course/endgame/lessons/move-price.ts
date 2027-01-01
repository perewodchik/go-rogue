// Занятие 2 курса «Конец партии»: цена хода.
import type { EndgameLesson } from '../lesson.ts'

export const MOVE_PRICE: EndgameLesson = {
  id: 'move-price',
  lead: 'Сыграйте место в уме дважды: первыми пошли чёрные, первыми пошли белые. Разница двух счётов и есть цена хода.',
  ideas: [
    {
      position: 'move-price-1',
      title: 'Одно очко',
      first: 'B',
      steps: [
        'Спор идёт об одном пункте: E6.',
        'Чёрные закрывают D6, и E6 становится их очком. Пойдут сюда белые, и E6 не достанется никому. Разница одно очко.',
      ],
    },
    {
      position: 'move-price-2',
      title: 'Снятый камень',
      first: 'B',
      steps: [
        'У белого камня E6 осталось одно дыхание.',
        'Чёрные снимают его: пленник и пункт под ним, два очка. Белые на этом же месте соединились бы и не отдали ничего. Разница два очка.',
      ],
    },
  ],
  tasks: [
    { position: 'move-price-3' },
    { position: 'move-price-4' },
    { position: 'move-price-5' },
    { position: 'move-price-6' },
    { position: 'move-price-7' },
    { position: 'move-price-8' },
  ],
  sources: [{ book: 'endgame 43–73', about: 'как сравнивать два исхода, цены посчитаны заново' }],
}
