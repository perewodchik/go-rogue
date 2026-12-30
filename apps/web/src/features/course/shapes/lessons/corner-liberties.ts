// Занятие 7 курса «Живые и мёртвые формы»: угол и дыхания снаружи.
import type { ShapeLesson } from '../lesson.ts'

const SIX = { article: 'RectangularSixInTheCorner', book: 'death 34, 73' }
const BENT = { article: 'BentFourInTheCorner', book: 'death 34, 150' }

export const CORNER_LIBERTIES: ShapeLesson = {
  id: 'corner-liberties',
  lead: 'Шестёрка в центре жива. В углу всё иначе: иногда группе нельзя сходить, потому что у неё кончились дыхания.',
  forms: [
    {
      position: 'block-0',
      title: 'Шестёрка в углу, дыханий снаружи нет',
      rule: 'Шестёрка в углу без дыханий снаружи: решает очередь.',
      proof: SIX,
      shows: [
        {
          line: 'foe',
          text: 'Соперник идёт внутрь, а группе нельзя подойти к его камням: она сама попадёт под снятие.',
        },
        { line: 'own', text: 'Свой ход внутрь делит место, и группа жива.' },
      ],
    },
    {
      position: 'block-1',
      title: 'Шестёрка в углу, одно дыхание',
      rule: 'Одно дыхание снаружи: если соперник ходит первым, будет ко.',
      proof: SIX,
      shows: [
        {
          line: 'foe',
          text: 'Одно дыхание даёт группе лишний ход, и просто так её уже не убить. Дело доходит до ко.',
        },
      ],
    },
    {
      position: 'block-2',
      title: 'Шестёрка в углу, два дыхания',
      rule: 'Два дыхания снаружи: шестёрка в углу жива.',
      proof: SIX,
      shows: [
        {
          line: 'foe',
          text: 'Теперь группа успевает ответить на каждый ход. Два дыхания снаружи её спасли.',
        },
      ],
    },
    {
      position: 'bent-four',
      title: 'Изогнутая четвёрка в углу',
      rule: 'Изогнутая четвёрка со сгибом в углу: соперник начинает ко.',
      proof: BENT,
      shows: [
        {
          line: 'foe',
          text: 'В центре эта форма жива. А в углу соперник идёт рядом со сгибом, и начинается ко.',
        },
        { line: 'own', text: 'Если первой ходит группа, она занимает тот же пункт и живёт.' },
      ],
    },
  ],
  pairs: [
    {
      position: 'block-1',
      before: 'block-0',
      change: 'У группы открыли одно дыхание снаружи.',
      why: 'Чисто убить уже нельзя, но ко соперник получит.',
    },
    {
      position: 'block-2',
      before: 'block-1',
      turn: 3,
      change: 'Открыли ещё одно дыхание.',
      why: 'Двух дыханий хватает, чтобы ответить на любой ход.',
    },
  ],
  quiz: [
    { position: 'bent-four', color: 'W', turn: 1, why: 'Сгиб в самом углу. Соперник начнёт ко.' },
    { position: 'block-0', turn: 2, why: 'Посчитайте дыхания снаружи: их нет, значит, решает очередь.' },
    { position: 'four-corner', turn: 5, why: 'Четыре в ряд живы и в углу: сгиба здесь нет.' },
    { position: 'block-2', color: 'W', turn: 6, why: 'Дыханий снаружи два, шестёрка жива.' },
    { position: 'bulky-corner', turn: 4, why: 'Громоздкая пятёрка: и в углу решает первый ход.' },
    { position: 'block-1', color: 'W', turn: 7, why: 'Дыхание снаружи одно, будет ко.' },
  ],
  prove: [
    { position: 'block-0', side: 'own', turn: 1, why: 'Вы разделили место внутри, и глаз стало два.' },
    {
      position: 'block-1',
      side: 'foe',
      turn: 2,
      why: 'Чисто убить здесь нельзя, ко это лучшее, чего можно добиться.',
    },
    { position: 'block-2', side: 'own', color: 'W', turn: 3, why: 'Два дыхания снаружи, ходить не нужно.' },
    {
      position: 'bulky-corner',
      side: 'own',
      turn: 6,
      why: 'В углу годится только главный пункт: остальные ходы оставляют плохую четвёрку.',
    },
  ],
  sources: [
    { article: 'RectangularSixInTheCorner', about: 'шестёрка в углу: ноль, одно и два дыхания' },
    { article: 'BentFourInTheCorner', about: 'изогнутая четвёрка в углу и ко, которое из неё выходит' },
    { article: 'BulkyFive', about: 'почему в углу громоздкую пятёрку спасает один ход' },
    { book: 'death', about: 'страницы 34, 73 и 150: формы в углу и дыхания' },
  ],
}
