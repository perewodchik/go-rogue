// Занятие 4 курса «Углы»: «К 3-4 подошли высоко». Источник каждой мысли стоит рядом с ней.
// Цены: curriculum/corners/prices.md.
import type { LineLesson } from '../line.ts'
import { HIGH_QUESTIONS } from './komoku-high-questions.ts'

export const HIGH: LineLesson = {
  id: 'komoku-high',
  ask: 'Вы играете белыми. К вашему камню 3-4 подошли на четвёртой линии. Куда пойдёте?',
  lead: 'Один из первых вариантов, которые учат начинающие. Вам достаётся угол, сопернику верх.',
  parts: [
    {
      setup: 'D4 R16 D16 Q4',
      start: 'Белый камень стоит на 3-4: к правому краю он ближе, чем к верхнему. Ход чёрных.',
      given: 1,
      known: 1,
      moves: [
        {
          point: 'P16',
          why: 'Чёрные подходят на четвёртой линии. Им важнее место снаружи, чем очки угла.',
          hint: 'Подойдите к угловому камню через один пункт, на четвёртую линию.',
          proof: { article: '34PointHighApproach', book: 'basic 31', katago: '0' },
        },
        {
          point: 'P17',
          why: 'Белые касаются чёрного камня со стороны края. Так они забирают себе весь угол.',
          hint: 'Коснитесь подошедшего камня со стороны края.',
          proof: { article: '34PointHighApproachInsideContact', book: 'basic 31', katago: '0' },
        },
        {
          point: 'O17',
          why: 'Чёрные загибают и не пускают белых дальше по верхней стороне.',
          hint: 'Загните: не дайте сопернику пройти дальше вдоль края.',
          proof: { article: '34PointHighApproachInsideContact', book: 'basic 31', katago: '0' },
        },
        {
          point: 'Q17',
          why: 'Белые отходят назад. Угол теперь их, а у чёрных появилось место, где их можно разрезать.',
          hint: 'Отойдите назад, к своему угловому камню.',
          proof: { article: '34PointHighApproachAttachDrawbackJoseki', book: 'basic 31', katago: '0' },
        },
        {
          point: 'O16',
          why: 'Чёрные плотно закрывают разрез. Теперь ломать их форму негде.',
          hint: 'Закройте место разреза, плотно.',
          proof: {
            article: '34PointHighApproachInsideContactSolidConnection',
            book: 'basic 32',
            katago: '0',
          },
        },
        {
          point: 'R14',
          why: 'Белые выходят из угла по правой стороне, чтобы их не прижали к краю.',
          hint: 'Выйдите из угла вдоль своей стороны, через один пункт.',
          proof: { article: '34PointHighApproachAttachDrawbackJoseki', book: 'basic 31', katago: '0' },
        },
        {
          point: 'K17',
          why: 'Чёрные устраиваются наверху. От стенки из двух камней растягиваются на три пункта.',
          hint: 'Растянитесь вдоль края на третьей линии: между камнями три пустых пункта.',
          proof: {
            article: '34PointHighApproachAttachDrawbackJoseki',
            book: 'basic 32; beginning 20–31',
            katago: '0',
          },
        },
      ],
      end: {
        text: 'У белых угол и выход на правую сторону, у чёрных стенка и место для глаз наверху. Ход K17 всё достроил: обе группы устроены. Следующий ход у белых, и они идут в другое место доски.',
        proof: { article: '34PointHighApproachInsideContactSolidConnection' },
      },
      branches: [
        {
          at: 1,
          moves: 'Q17 P17 R14',
          title: 'Подпереть изнутри',
          text: 'Просто и прочно. Угол белых закрыт, но он чуть меньше, а чёрные сразу стоят крепко.',
          proof: { article: '34PointHighApproachDiagonal', katago: '0' },
        },
        {
          at: 1,
          moves: 'P15 O15 Q15 N16',
          title: 'Коснуться снаружи',
          text: 'Белые смотрят не в угол, а на правую сторону и в середину. Продолжения бывают сложными.',
          proof: { article: '34PointHighApproachOutsideContact', book: 'basic 44–45', katago: '0' },
        },
        {
          at: 1,
          moves: 'M17',
          title: 'Зажать',
          text: 'Белые не отдают верх и зовут соперника в бой. Угол при этом остаётся открытым.',
          proof: { article: '34PointHighApproachTwoSpaceLowPincer', katago: '0.4' },
        },
        {
          at: 2,
          moves: 'Q16 Q17',
          title: 'Лавина',
          text: 'Чёрные толкают в сторону угла. Отсюда растут длинные и запутанные варианты, их зовут «лавина». Лучший ответ белых: Q17.',
          proof: { article: '34PointHighApproachInsideContact', katago: '0' },
        },
        {
          at: 4,
          moves: 'N16 R14 J17',
          title: 'Соединиться с просветом',
          text: 'Так можно растянуться на пункт дальше, но внутри остаётся слабое место.',
          proof: {
            article: '34PointHighApproachInsideContactHangingConnection',
            book: 'basic 31',
            katago: '0.3',
          },
        },
        {
          at: 5,
          moves: 'Q14 K16',
          title: 'Выйти выше',
          text: 'Белые больше смотрят в середину. Чёрные тоже встают на линию выше.',
          proof: { katago: '0' },
        },
      ],
    },
  ],
  ...HIGH_QUESTIONS,
  sources: [
    {
      article: '34PointHighApproachInsideContact',
      about: 'почему камня касаются изнутри и что такое лавина',
    },
    {
      article: '34PointHighApproachAttachDrawbackJoseki',
      about: 'линия этого занятия, плотное соединение и соединение с просветом',
    },
    { book: 'basic', about: 'разделы 3 и 5, страницы 31–34 и 44–45: линия и касание снаружи' },
    { book: 'beginning', about: 'страницы 20–31: на сколько пунктов растягиваться от стенки' },
  ],
}
