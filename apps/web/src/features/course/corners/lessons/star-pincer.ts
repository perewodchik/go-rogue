// Занятие 3 курса «Углы»: «Клещи». Источник каждой мысли стоит рядом с ней.
// Цены: curriculum/corners/prices.md.
import type { LineLesson } from '../line.ts'
import { PINCER_QUESTIONS } from './star-pincer-questions.ts'

export const PINCER: LineLesson = {
  id: 'star-pincer',
  ask: 'Вы играете белыми. К углу подошли, а наверху стоит ваш камень K16. Как зажать чёрных?',
  lead: 'Клещи не дают сопернику устроиться на стороне. Обычно он в ответ забирает угол, а вы строите стену.',
  parts: [
    {
      setup: 'D4 Q16 D16 Q4 C6 K16',
      start: 'Наверху у белых есть камень K16. От него и зависит весь вариант. Ход чёрных.',
      given: 1,
      known: 2,
      moves: [
        {
          point: 'R14',
          why: 'Чёрные подходят к углу, как в первом занятии. Но теперь наверху стоит белый камень.',
          hint: 'Подойдите к угловому камню ходом коня, на третью линию.',
          proof: { article: '44PointLowApproach', book: 'basic 180', katago: '0' },
        },
        {
          point: 'R12',
          why: 'Белые зажимают чёрный камень с другой стороны. Места для глаз на стороне у него больше нет.',
          hint: 'Зажмите подошедший камень с другой стороны, через один пункт от него.',
          proof: { article: '44PointLowApproachOneSpaceLowPincer', book: 'basic 180', katago: '0' },
        },
        {
          point: 'R17',
          why: 'Чёрные не убегают, а входят на 3-3. Зажатый камень они меняют на угол.',
          hint: 'Войдите в угол на 3-3.',
          proof: { article: '44PointLowApproachOneSpaceLowPincer', book: 'basic 180', katago: '0' },
        },
        {
          point: 'Q17',
          why: 'Белые закрывают верх. Их стена будет смотреть на K16, и вместе они займут верхнюю сторону.',
          hint: 'Закройте вход с той стороны, где стоит ваш второй камень.',
          proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 180', katago: '0' },
        },
        {
          point: 'R16',
          why: 'Чёрные тянутся к своему зажатому камню. Между ним и углом остался один пункт.',
          hint: 'Сделайте шаг от 3-3 навстречу своему зажатому камню.',
          proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 180', katago: '0' },
        },
        {
          point: 'Q15',
          why: 'Главный ход варианта. Встанут сюда чёрные, и они выйдут в середину, а стены не будет.',
          hint: 'Продолжите стену, не дайте сопернику выйти в середину.',
          proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 180', katago: '0' },
        },
        {
          point: 'S14',
          why: 'Чёрные соединяют угол с зажатым камнем по второй линии.',
          hint: 'Соедините угол с зажатым камнем: встаньте вплотную к нему на вторую линию.',
          proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 182', katago: '0' },
        },
        {
          point: 'P13',
          why: 'Белые укрепляют стену. Теперь угол у чёрных, а верх, от стены до K16, у белых.',
          hint: 'Укрепите стену: продлите её ходом коня.',
          proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 182', katago: '0' },
        },
      ],
      end: {
        text: 'Чёрные взяли угол и соединились. У белых стена, и до K16 от неё как раз хорошее расстояние: вместе они держат верх. Каждый получил своё, а следующий ход у чёрных, и они идут туда, где он нужнее.',
        proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 180–182' },
      },
      branches: [
        {
          at: 1,
          moves: 'O17',
          title: 'Ответить спокойно',
          text: 'Это вариант первого занятия. Он тоже хорош: зажимать не обязательно.',
          proof: { article: '44PointLowApproach', katago: '0' },
        },
        {
          at: 1,
          moves: 'Q12',
          title: 'Зажать выше',
          text: 'Бывают и другие клещи: Q12, Q11, R11. Они давят слабее. Здесь каждые из них чуть дороже.',
          proof: { article: 'Pincer', katago: 'Q12 0.7, Q11 0.7, R11 0.7' },
        },
        {
          at: 2,
          moves: 'P14 O16 S16 R17',
          title: 'Прыгнуть в середину',
          text: 'Чёрные убегают, а не меняются на угол. Дальше будет бой. Лучше так играть, когда рядом есть свои камни.',
          proof: {
            article: '44PointLowApproachOneSpaceLowPincerOnePointJump',
            book: 'basic 183',
            katago: '0.4',
          },
        },
        {
          at: 2,
          moves: 'O17 Q14',
          title: 'Подойти с другой стороны',
          text: 'Угол белых теперь тоже под ударом. Начинается бой, похожий на шестое занятие.',
          proof: { article: '44PointLowApproachOneSpaceLowPincerLowDoubleApproach', katago: '0' },
        },
        {
          at: 2,
          moves: 'Q12 Q11',
          title: 'Коснуться зажавшего камня',
          text: 'Чёрные ищут место на стороне, но белые от этого крепнут.',
          proof: { article: '44PointLowApproachOneSpaceLowPincerUpperContact', katago: '1.1' },
        },
        {
          at: 3,
          moves: 'R16 Q17 P16 S16 S15 S17 S14 O17',
          title: 'Закрыть другую сторону',
          text: 'Белые отрезают зажатый камень и строят стену к правой стороне. Так играют, когда своего камня наверху нет.',
          proof: { article: '44PointOneSpaceLowPincerInvasionInterception', book: 'basic 184', katago: '0' },
        },
        {
          at: 6,
          moves: 'R18 Q14 S14 P12',
          title: 'Сначала укрепить угол',
          text: 'Другой конец того же варианта: белые успевают поставить Q14, и чёрные соединяются на ход позже.',
          proof: { article: '44PointOneSpaceLowPincerInvasionBlock', book: 'basic 182', katago: '0' },
        },
      ],
    },
  ],
  ...PINCER_QUESTIONS,
  sources: [
    { article: '44PointLowApproachOneSpaceLowPincer', about: 'как отвечают на эти клещи' },
    {
      article: '44PointOneSpaceLowPincerInvasionBlock',
      about: 'линия этого занятия и когда она хороша: нужен свой камень на той стороне, куда смотрит стена',
    },
    { article: '44PointOneSpaceLowPincerInvasionInterception', about: 'что делать, когда такого камня нет' },
    { book: 'basic', about: 'раздел 27, страницы 180–184: линия занятия ход в ход' },
  ],
}
