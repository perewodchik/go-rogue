// Районы, которые появились после прототипа. Старые тексты и доски их уроков должны остаться на месте,
// новое проверяет chapters.test.ts.
export const ADDED_DISTRICTS = ['temple', 'port', 'school']
const STAGES = ['2.', '3.', '4.']
/** Урок или задача из нового района. */
export const isAdded = (id: string): boolean => STAGES.some((stage) => id.startsWith(stage))
/** Шаги, которые были в прототипе: у урока нового района к ним добавлены задания. */
export const asBefore = <T>(id: string, mine: T[], old: unknown[]): T[] =>
  isAdded(id) ? mine.slice(0, old.length) : mine
