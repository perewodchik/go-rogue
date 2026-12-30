// Занятие 6 курса «Углы»: «Подошли с двух сторон». Источник каждой мысли стоит рядом с ней.
// Цены: curriculum/corners/prices.md.
import type { LineLesson } from '../line.ts'
import { DOUBLE_QUESTIONS } from './star-double-questions.ts'

export const DOUBLE: LineLesson = {
  id: 'star-double',
  ask: 'Вы играете белыми. На первый подход вы не ответили, и теперь чёрные подошли с другой стороны. Что делать?',
  lead: 'Угол зажат с двух сторон. Сначала выйдите в середину, а угол потом.',
  parts: [
    {
      setup: 'D4 Q16 D16 Q4 R14 F3',
      start: 'Чёрные подошли к углу, а белые сыграли в другом месте. Ход чёрных.',
      given: 2,
      known: 2,
      moves: [
        {
          point: 'O17',
          why: 'Чёрные подходят с другой стороны. Белый камень остался один против двух.',
          hint: 'Подойдите к углу с другой стороны, тоже ходом коня.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 185', katago: '0' },
        },
        {
          point: 'Q14',
          why: 'Белые касаются одного из камней сверху. Книга советует тот, который сильнее: тогда слабый потом легче атаковать.',
          hint: 'Коснитесь одного из подошедших камней сверху.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 186', katago: '0' },
        },
        {
          point: 'Q13',
          why: 'Чёрные загибают, чтобы белые не прошли дальше.',
          hint: 'Загните перед камнем, который вас коснулся.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 186', katago: '0' },
        },
        {
          point: 'P14',
          why: 'Белые вытягиваются в середину. Теперь их не запереть.',
          hint: 'Вытянитесь в середину, вплотную к своему камню.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 186', katago: '0' },
        },
        {
          point: 'R16',
          why: 'Чёрные касаются углового камня и грозят разрезать белых.',
          hint: 'Коснитесь углового камня со стороны своего подхода.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 188', katago: '0' },
        },
        {
          point: 'R17',
          why: 'Белые закрывают угол. Разреза они не боятся: два камня снаружи можно и отдать.',
          hint: 'Закройте угол: загните перед камнем, который его коснулся.',
          proof: { article: 'EasyWayOutOfADoubleKakari', book: 'basic 188', katago: '0' },
        },
        {
          point: 'R15',
          why: 'Чёрные соединяются. Правая сторона теперь их.',
          hint: 'Соедините свои камни на стороне.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 188', katago: '0' },
        },
        {
          point: 'Q17',
          why: 'Белые достраивают угол. Уйти отсюда нельзя: без этого хода угол потеряет около 3 очков.',
          hint: 'Укрепите угол: соедините два своих камня.',
          proof: { article: 'EasyWayOutOfADoubleKakari', book: 'basic 188', katago: '0' },
        },
      ],
      end: {
        text: 'Белые вышли в середину и достроили угол, а чёрным досталась правая сторона. Вышло примерно поровну. Следующий ход у чёрных, и наверху ещё есть где играть: KataGo советует N16, рядом с одиноким камнем O17.',
        proof: { article: '44PointLowApproachTenuki', book: 'basic 188' },
      },
      branches: [
        {
          at: 1,
          moves: 'O16 N16 O15',
          title: 'Коснуться другого камня',
          text: 'То же самое, только отражённое. Так начинают, когда верхний чёрный камень сильнее правого.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 186', katago: '0.3' },
        },
        {
          at: 4,
          moves: 'R15 R16 L17',
          title: 'Толкнуть снизу',
          text: 'Проще всего для обоих: белые закрывают угол, чёрные устраиваются наверху.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 189', katago: '0' },
        },
        {
          at: 4,
          moves: 'S15 R17 L17',
          title: 'Скользнуть в угол',
          text: 'Чёрные не режут, а готовят место для глаз. Белые закрывают угол, и оба спокойны.',
          proof: { article: '44PointLowApproachTenuki', katago: '0' },
        },
        {
          at: 4,
          moves: 'R17 R15 Q17 R13',
          title: 'Войти на 3-3',
          text: 'Угол достаётся чёрным, а белые забирают правую сторону.',
          proof: { article: '44PointLowApproachTenuki', book: 'basic 186', katago: '0.4' },
        },
        {
          at: 5,
          moves: 'R15',
          title: 'Держаться за всё',
          text: 'Белые спасают камни снаружи, и начинается трудный бой за угол. Проще отдать два камня.',
          proof: { article: 'EasyWayOutOfADoubleKakari', book: 'basic 189', katago: '1.2' },
        },
      ],
    },
  ],
  ...DOUBLE_QUESTIONS,
  sources: [
    { article: '44PointLowApproachTenuki', about: 'что бывает, если на подход не ответить' },
    {
      article: 'EasyWayOutOfADoubleKakari',
      about: 'линия этого занятия: простой выход, если бой в углу страшен',
    },
    { article: 'DoubleApproach', about: 'какие бывают подходы с двух сторон' },
    { book: 'basic', about: 'раздел 28, страницы 185–190: какого камня касаться и что будет дальше' },
  ],
}
