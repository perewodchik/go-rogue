// Занятие 5 курса «Углы»: «К 3-4 подошли низко». Две короткие линии. Источник каждой мысли стоит рядом с ней.
import type { LineLesson } from '../line.ts'
import { LOW_QUESTIONS } from './komoku-low-questions.ts'

export const LOW: LineLesson = {
  id: 'komoku-low',
  ask: 'Вы играете белыми. К вашему камню 3-4 подошли на третьей линии. Куда пойдёте?',
  lead: 'Здесь два коротких варианта. Первый: вы ответили. Второй: вы ушли, и вас накрыли сверху.',
  parts: [
    {
      setup: 'D4 R16 D16 Q4',
      start: 'Первый вариант: белые отвечают на подход. Ход чёрных.',
      given: 1,
      known: 1,
      moves: [
        {
          point: 'P17',
          why: 'Чёрные подходят на третьей линии. Так они ближе к очкам угла.',
          hint: 'Подойдите к угловому камню ходом коня, на третью линию.',
          proof: { article: '34PointLowApproach', book: 'basic 52', katago: '0' },
        },
        {
          point: 'Q15',
          why: 'Белые выходят наискосок. Накрыть их сверху уже нельзя, а чёрному камню стало неуютно.',
          hint: 'Выйдите из угла наискосок, в сторону середины.',
          proof: { article: '34PointLowApproachDiagonal', book: 'basic 52', katago: '0' },
        },
        {
          point: 'M17',
          why: 'Чёрные устраиваются наверху. Через два пункта камни держатся друг за друга крепко.',
          hint: 'Растянитесь вдоль края: между камнями два пустых пункта.',
          proof: { article: '34PointLowApproachDiagonal', book: 'basic 52; beginning 20–23', katago: '0' },
        },
      ],
      branches: [
        {
          at: 1,
          moves: 'Q14',
          title: 'Ответить конём',
          text: 'Белые выходят быстрее, но связь с угловым камнем слабее. Сильные игроки выбирают оба хода.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
        {
          at: 1,
          moves: 'Q17 P16 R14',
          title: 'Толкнуть камень',
          text: 'Угол сразу ваш, но чёрный камень окреп. Раньше этот ход ругали, программы считают его нормальным.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
        {
          at: 1,
          moves: 'L17',
          title: 'Зажать',
          text: 'Клещей к камню 3-4 очень много, и почти все ведут в сложный бой. Пока достаточно знать, что так бывает.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
        {
          at: 2,
          moves: 'L17',
          title: 'Растянуться шире',
          text: 'Места больше, но между камнями потом можно войти.',
          proof: { article: '34PointLowApproachDiagonal', katago: '0.4' },
        },
        {
          at: 2,
          moves: 'N16',
          title: 'Встать выше',
          text: 'Чёрные думают не о глазах, а о большом месте наверху. Лучше всего, когда там уже есть свой камень.',
          proof: { article: '34PointLowApproachDiagonal', katago: '0' },
        },
      ],
    },
    {
      setup: 'D4 R16 D16 Q4 P17 F3',
      start:
        'Второй вариант: к углу подошли, а белые сыграли в другом месте. Камень 3-4 крепкий, так можно. Ход чёрных.',
      given: 0,
      known: 0,
      moves: [
        {
          point: 'Q15',
          why: 'Чёрные накрывают угол сверху. Это тот самый пункт, куда белые вышли бы сами.',
          hint: 'Накройте угловой камень сверху, наискосок от него.',
          proof: { article: '34PointLowApproach', book: 'basic 53', katago: '0' },
        },
        {
          point: 'R15',
          why: 'Белые идут вдоль своей стороны: им нужен выход из угла.',
          hint: 'Идите вдоль своей стороны, вплотную к угловому камню.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
        {
          point: 'Q14',
          why: 'Чёрные идут следом. Их камни складываются в стену.',
          hint: 'Продолжите стену рядом с соперником.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
        {
          point: 'R13',
          why: 'Белые прыгают вперёд. Угол прижат к стороне, но выход у него есть.',
          hint: 'Прыгните вперёд через один пункт.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
      ],
      branches: [
        {
          at: 0,
          moves: 'Q14 Q15 P15 R14',
          title: 'Накрыть издалека',
          text: 'Приглашение в «тайся», один из самых запутанных вариантов. Простой выход для белых: Q15, а потом R14.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
        {
          at: 3,
          moves: 'S13',
          title: 'Скользнуть',
          text: 'Белые выходят по второй линии. Тоже хорошо, просто камень стоит ниже.',
          proof: { article: '34PointLowApproach', katago: '0' },
        },
      ],
    },
  ],
  ...LOW_QUESTIONS,
  sources: [
    {
      article: '34PointLowApproach',
      about: 'все ответы на низкий подход, можно ли уйти и что бывает, когда угол накрывают',
    },
    { article: '34PointLowApproachDiagonal', about: 'выход наискосок и на сколько растягиваться после него' },
    { article: 'ShutIn', about: 'почему не стоит давать себя запереть' },
    { book: 'basic', about: 'раздел 7, страницы 52–56: зачем выходят наискосок и когда это срочно' },
    { book: 'beginning', about: 'страницы 20–31: растяжки' },
  ],
}
