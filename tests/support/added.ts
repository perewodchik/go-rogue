const STAGES = ['2.', '3.', '4.', '5.']
/** Урок или задача из храма, порта, школы или салона. */
export const isAdded = (id: string): boolean => STAGES.some((stage) => id.startsWith(stage))
