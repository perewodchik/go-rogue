// Позиции курса «Живые и мёртвые формы». Составлены нами: форма известна, окружение своё.
// Рисунки читает judge.ts, считает build.ts. Второе поле это ответ, который ждём: не совпал с расчётом, сборка падает.
import type { Point } from '../../packages/go/src/index.ts'
import type { Goal } from '../cho/judge.ts'
import type { Shape, Status } from './judge.ts'

export interface Source extends Shape {
  id: string
  status: Status
  /** Есть и дерево ответов: позицию доигрывают на доске. */
  prove?: Goal
  begin?: Point
  /** Сколько ходов соперника и ответов показать. Дальше идёт борьба за ко, её на доске не покажешь. */
  stop?: number
  /** Показ не из расчёта, а из статьи: соперник, группа, соперник. Расчёт проверяет, что после каждого ответа она жива. */
  show?: string
  /** Открытая форма: перебор её не считает, ответ проверен KataGo, см. open.ts. */
  isOpen?: true
}
type Row = [status: Status, at: Shape['at'], picture: string, prove?: Goal]

/**
 * Угол под тремя верхними линиями. К нему у каждой группы добавлено место снаружи, где она отбивается:
 * без него прямая J казалась мёртвой. Группа снимает там ханэ или грозит выйти.
 */
const CORNER = 'sa ra qa sb rb sc rc'

/**
 * Настройки перебора. J снимают долго, поэтому глубже обычного, зато бой не выходит дальше двух линий:
 * на трёх линиях ответ тот же, а считать в сорок раз дольше.
 * begin: с какого из верных ходов начать показ, если их несколько.
 */
const TUNE: Record<string, Pick<Source, 'deep' | 'reach' | 'begin' | 'stop' | 'field' | 'show' | 'isOpen'>> = {
  'door-leg': { deep: 45 },
  j: { deep: 45, reach: 2, begin: 'qa' },
  'j-live': { deep: 45, reach: 2 },
  'j-hane': { field: `${CORNER} rd se sf sg oa na ob oc`, show: 'qa rb sf sc' },
  'j-straight': { stop: 7, field: `${CORNER} sd rd sf sg pa oa na ob` },
  tripod: { isOpen: true, show: 're sc pb rb' },
  notch: { begin: 'jb' },
  'block-1': { stop: 5 },
  'corner-5': { begin: 'oa' },
  'l-short': { begin: 'se' },
  'l-long': { begin: 'pa' },
}

const LIST: Record<string, Row> = {
  // 1. Глаз из трёх и четырёх пунктов
  three: ['turn', 'center', 'XXXXX X...X XXXXX'],
  'three-bent': ['turn', 'center', 'XXXX X..X X.XX XXXX'],
  four: ['alive', 'center', 'XXXXXX X....X XXXXXX'],
  'four-bent': ['alive', 'center', 'XXXXX X...X XXX.X XXXXX'],
  'four-zigzag': ['alive', 'center', 'XXXXX X..XX XX..X XXXXX'],
  'four-t': ['turn', 'center', 'XXXXX X...X XX.XX XXXXX'],
  'four-square': ['dead', 'center', 'XXXX X..X X..X XXXX'],
  'three-side': ['turn', 'side', '..OX...XO.. ..OXXXXXO.. ..OOOOOOO..', 'live'],
  'four-side': ['alive', 'side', '..OX....XO.. ..OXXXXXXO.. ..OOOOOOOO..'],
  'square-corner': ['dead', 'corner', '..OX.. ..OX.. ..OXXX ..OOOO'],
  'three-hit': ['dead', 'side', '..OX.!.XO.. ..OXXXXXO.. ..OOOOOOO..'],
  't-side': ['turn', 'side', '..OX...XO.. ..OXX.XXO.. ..OOXXXOO.. ...OOOOO...', 'live'],
  'four-hit': ['turn', 'side', '..OX..!.XO.. ..OXXXXXXO.. ..OOOOOOOO..', 'live'],
  'three-corner': ['turn', 'corner', '..OX... ..OXXXX ..OOOOO', 'kill'],
  'bent-corner': ['turn', 'corner', '..OX.. ..OXX. ..OOXX ...OOO', 'live'],
  'square-side': ['dead', 'side', '..OX..XO.. ..OX..XO.. ..OXXXXO.. ..OOOOOO..'],
  // 2. Глаз из пяти и шести
  five: ['alive', 'center', 'XXXXXXX X.....X XXXXXXX'],
  'five-bulky': ['turn', 'center', 'XXXXX X...X X..XX XXXXX'],
  'five-cross': ['turn', 'center', 'XXXXX XX.XX X...X XX.XX XXXXX', 'kill'],
  'six-flower': ['turn', 'center', 'XXXXX XX.XX X...X X..XX XXXXX', 'live'],
  'six-block': ['alive', 'center', 'XXXXX X...X X...X XXXXX'],
  'bulky-side': ['turn', 'side', '..OX...XO.. ..OX..XXO.. ..OXXXXOO.. ..OOOOOO...', 'kill'],
  'block-side': ['alive', 'side', '..OX...XO.. ..OX...XO.. ..OXXXXXO.. ..OOOOOOO..'],
  'five-side': ['alive', 'side', '..OX.....XO.. ..OXXXXXXXO.. ..OOOOOOOOO..'],
  'bulky-hit': ['dead', 'side', '..OX.!.XO.. ..OX..XXO.. ..OXXXXOO.. ..OOOOOO...'],
  'flower-turned': ['turn', 'center', 'XXXXX XX..X X...X XX.XX XXXXX'],
  'six-long': ['alive', 'center', 'XXXXXX X....X X..XXX XXXXXX'],
  'six-hit': ['turn', 'side', '..OX.!.XO.. ..OX...XO.. ..OXXXXXO.. ..OOOOOOO..'],
  // 3. Ряд на второй линии
  'side-6': ['dead', 'side', '..OXXXXXXO.. ..OOOOOOOO..'],
  'side-7': ['turn', 'side', '..OXXXXXXXO.. ..OOOOOOOOO..', 'kill'],
  'side-8': ['alive', 'side', '..OXXXXXXXXO.. ..OOOOOOOOOO..'],
  'corner-4': ['dead', 'corner', '..OXXXX ..OOOOO'],
  'corner-5': ['turn', 'corner', '..OXXXXX ..OOOOOO', 'live'],
  'corner-6': ['alive', 'corner', '..OXXXXXX ..OOOOOOO'],
  'side-5': ['dead', 'side', '..OXXXXXO.. ..OOOOOOO..'],
  'corner-3': ['dead', 'corner', '..OXXX ..OOOO'],
  'corner-7': ['alive', 'corner', '..OXXXXXXX ..OOOOOOOO'],
  // 4. Дверь, выемка и гребень
  door: ['dead', 'side', '..OX..XO.. ..OX..XO.. ..OXXXXO.. ..OOOOOO..'],
  'door-leg': ['turn', 'side', '..OXX..XO.. ..OOX..XO.. ...OXXXXO.. ...OOOOOO..', 'live'],
  'door-legs': ['alive', 'side', '..OXX..XXO.. ..OOX..XOO.. ...OXXXXO... ...OOOOOO...'],
  notch: ['turn', 'side', '..OX...XO.. ..OXXXXXO.. ..OOOOOOO..', 'kill'],
  'notch-four': ['alive', 'side', '..OX....XO.. ..OXXXXXXO.. ..OOOOOOOO..'],
  'notch-one-4': ['dead', 'side', '...OX.XXO... ...OXXXOO... ...OOOOO....'],
  'notch-one-5': ['turn', 'side', '..OXX.XXO... ..OOXXXOO... ...OOOOO....', 'live'],
  'notch-one-6': ['turn', 'side', '..OXX.XXXO.. ..OOXXXOOO.. ...OOOOO....', 'kill'],
  'notch-one-7': ['alive', 'side', '..OXXX.XXXO.. ..OOOXXXOOO.. ....OOOOO....'],
  // Край с двух сторон пустой: соперник ещё не закрыл его.
  comb: ['alive', 'side', '...X...X... ..OX...XO.. ..OOXXXOO.. ...OOOOO...'],
  'comb-shut': ['dead', 'side', '..OX...XO.. ..OX...XO.. ..OOXXXOO.. ...OOOOO...'],
  // 5. Группа L
  l: ['dead', 'corner', '..OX.. ..OX.. ..OXX. ..OOO. ......'],
  'l-long': ['turn', 'corner', '..OXX.. ..OOX.. ...OXX. ...OOO. .......', 'live'],
  'l-short': ['turn', 'corner', '..OX.. ..OX.. ..OXX. ..OOX. ...OO. ......', 'kill'],
  'l-two': ['alive', 'corner', '..OXX.. ..OOX.. ...OXX. ...OOX. ....OO. .......'],
  // 6. Группа J
  j: ['turn', 'corner', 'O.OX.. ..OX.. ..OX.X ..OOX. ...OO. ...... ....O. ......', 'kill'],
  'j-live': ['turn', 'corner', 'O.OX.. ..OX.. ..OX.X ..OOX. ...OO. ...... ....O. ......', 'live'],
  'tripod-shut': ['dead', 'corner', '..OX.. ..OX.. ..OOX. ...OO. ......'],
  'j-hane': ['alive', 'corner', '..X... O.OX.. ..OX.. ..OX.X ...OX. ...OO. ......'],
  'j-straight': ['ko', 'corner', 'O.OX.. ..OX.. ..OX.. ...OXX ...OO. ......', 'live'],
  // Тренога: открытая, закрытая без ответа, с одним ответом и с обоими.
  tripod: ['alive', 'corner', '....... ....X.. O.OOX.. ....OX. ....O.. ....... ....O..'],
  'tripod-half': ['turn', 'corner', '...... ..OX.. ..OX.X ..OOX. ...OO. ......', 'live'],
  'tripod-both': ['alive', 'corner', '...... ..OXX. ..OX.X ..OOX. ...OO. ......'],
  // 7. Угол и дыхания
  'block-0': ['turn', 'corner', '..OX... ..OX... ..OXXXX ..OOOOO', 'live'],
  'block-1': ['ko', 'corner', '..OX... ..OX... .O.XXXX .OOOOOO', 'kill'],
  'block-2': ['alive', 'corner', '..OX... .O.X... .O.XXXX .OOOOOO'],
  'bent-four': ['ko', 'corner', '..OX... ..OXXX. ..OOOXX ....OOO', 'live'],
  'four-corner': ['alive', 'corner', '..OX.... ..OXXXXX ..OOOOOO'],
  'bulky-corner': ['turn', 'corner', '..OX... ..OXX.. ..OOXXX ...OOOO', 'live'],
}

export const POSITIONS: readonly Source[] = Object.entries(LIST).map(([id, [status, at, picture, prove]]) => ({
  ...{ id, status, at },
  rows: rowsOf(picture, isOnSecond(id)),
  ...(prove && { prove }),
  ...TUNE[id],
}))

/** Ряды, L и J записаны со второй линии: первая у них пустая. У J с ханэ на первой камень. */
function isOnSecond(id: string): boolean {
  return /^(side-|corner-|door|notch|tripod-shut|l$|l-|j$|j-(?!hane))/.test(id)
}
function rowsOf(picture: string, isLifted: boolean): string[] {
  const rows = picture.split(' ')
  return isLifted ? ['.'.repeat(rows[0]!.length), ...rows] : rows
}
