// Занятие 8 курса «Живые и мёртвые формы»: вся доска, несколько групп сразу.
// Ответ у каждой группы посчитал curriculum/shapes, как и в остальных занятиях.
import type { BoardsLesson } from '../lesson.ts'

export const WHERE: BoardsLesson = {
  id: 'where-to-play',
  points: [
    {
      title: 'Живую группу не чинят',
      text: 'Группа и без вас переживёт первый ход соперника. Ваш лишний ход внутри ничего не меняет, а соперник в это время сходит в другом месте.',
      look: { position: 'side-8' },
      proof: { article: 'SixDieButEightLive' },
    },
    {
      title: 'Мёртвую группу не спасают',
      text: 'Если форма мертва, каждый ход внутри только теряет время. Оставьте её: угрозы для ко ещё пригодятся.',
      look: { position: 'l', turn: 1 },
      proof: { article: 'LGroup', book: 'death 90–105' },
    },
    {
      title: 'Ходят туда, где решает очередь',
      text: 'Один ход здесь стоит целой группы. Свою надо спасти, чужую убить, и сделать это раньше соперника.',
      look: { position: 'side-7' },
      proof: { article: 'SixDieButEightLive' },
    },
    {
      title: 'Знать: квадрат плотника',
      text: 'Пустой квадрат три на три в углу. Разбирать его рано, запомните одно: если соперник ходит первым, почти всегда выходит ко.',
      stones: {
        black: 'Q18 Q17 Q16 R16 S16',
        white: 'P18 P17 P16 Q15 R15 S15 O17 R14',
      },
      proof: { article: 'CarpentersSquare', book: 'death 118' },
    },
    {
      title: 'Знать: длинная L',
      text: 'Это L, которая длиннее на один камень. С дыханием снаружи она жива. Без дыханий соперник добивается ко, но невыгодного для себя.',
      stones: {
        black: 'R18 R17 R16 R15 S15',
        white: 'Q18 Q17 Q16 Q15 Q14 R14 S14',
      },
      proof: { article: 'LongLGroup', book: 'death 126' },
    },
  ],
  boards: [
    {
      color: 'B',
      groups: [
        { position: 'l' },
        { position: 'side-7', turn: 2 },
        { position: 'corner-6', color: 'W', turn: 1 },
      ],
      answer: 1,
      black: 'D4',
      white: 'Q4',
      why: 'Семь камней на стороне решает очередь, и группа ваша. L мертва, а шесть чужих камней у угла живы.',
    },
    {
      color: 'W',
      groups: [
        { position: 'door', color: 'W', turn: 2 },
        { position: 'block-2', color: 'W', turn: 1 },
        { position: 'j' },
      ],
      answer: 2,
      black: 'Q4',
      white: 'D4',
      why: 'Группу J решает очередь, и вы успели первыми. Дверь уже не спасти, а шестёрка с двумя дыханиями жива.',
    },
    {
      color: 'B',
      groups: [
        { position: 'l', color: 'W', turn: 3 },
        { position: 'corner-6' },
        { position: 'door', turn: 6 },
      ],
      black: 'D16',
      white: 'Q4',
      why: 'Здесь всё решено: L и дверь мертвы, шесть камней у угла живы. Ход пригодится в другом месте.',
    },
    {
      color: 'W',
      groups: [
        { position: 'side-8' },
        { position: 'l-short', color: 'W', turn: 2 },
        { position: 'tripod-shut', turn: 3 },
      ],
      answer: 1,
      black: 'C10',
      white: 'Q10',
      why: 'У вашей L есть ножка: первый ход её спасает. Восемь камней на стороне живы, тренога закрыта с двух сторон и мертва.',
    },
    {
      color: 'B',
      groups: [
        { position: 'l-two', color: 'W' },
        { position: 'l', turn: 1 },
        { position: 'notch', color: 'W', turn: 2 },
      ],
      answer: 2,
      black: 'Q4',
      white: 'D4',
      why: 'Выемку в три пункта решает очередь, и сейчас ваш ход. L с двумя ножками не убить, а вашу L не спасти.',
    },
    {
      color: 'W',
      groups: [
        { position: 'door-legs', turn: 2 },
        { position: 'l', color: 'W', turn: 1 },
        { position: 'side-6', color: 'W', turn: 6 },
      ],
      black: 'D4',
      white: 'Q4',
      why: 'Дверь с двумя ножками жива, L и шесть камней на стороне мертвы. Играйте в другом месте.',
    },
  ],
  sources: [
    { article: 'CarpentersSquare', about: 'квадрат плотника, для любопытных' },
    { article: 'LongLGroup', about: 'длинная L и необычное ко' },
    { book: 'death', about: 'страницы 6–9: сначала понять, что с группой, потом решать, ходить ли' },
  ],
}
