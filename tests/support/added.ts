// Районы, которые появились после прототипа. Старые тексты и доски их уроков должны остаться на месте,
// новое проверяет chapters.test.ts.
export const ADDED_DISTRICTS = ['temple', 'port', 'school']
/** Чьи записки написаны после прототипа: в нём были только их названия. */
export const ADDED_GIVERS: (string | undefined)[] = ['Кэй', 'Аои']
const STAGES = ['2.', '3.', '4.']
/** Урок или задача из нового района. */
export const isAdded = (id: string): boolean => STAGES.some((stage) => id.startsWith(stage))
/** Шаги, которые были в прототипе: у урока нового района к ним добавлены задания. */
export const asBefore = <T>(id: string, mine: T[], old: unknown[]): T[] =>
  isAdded(id) ? mine.slice(0, old.length) : mine
/** Слова, которые стали другими: урок показывает целую доску, а не её угол. */
const CHANGED_TEXTS: Record<string, string> = {
  'У камня в углу два дыхания, у края три, в центре четыре. Это угол большой доски: справа и снизу она продолжается':
    'У камня в углу два дыхания, у края три, в центре четыре',
}
export const textNow = (old: string): string => CHANGED_TEXTS[old] ?? old
