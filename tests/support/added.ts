const STAGES = ['2.', '3.', '4.']
/** Урок или задача из храма, порта или школы. */
export const isAdded = (id: string): boolean => STAGES.some((stage) => id.startsWith(stage))
