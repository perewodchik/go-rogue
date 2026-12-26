const STAGES = ['2.', '3.', '4.', '5.', '6.']
/** Урок или задача из храма, порта, школы, салона или верхнего зала. */
export const isAdded = (id: string): boolean => STAGES.some((stage) => id.startsWith(stage))
