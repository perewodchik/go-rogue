// Какие задачи Sensei's Library стоят в курсе «Приёмы» и о каких камнях в них спор.
import type { Aim } from './judge.ts'

export interface Used {
  id: string
  aim: Aim
  /** Камень группы, о которой спор. Связать: по камню от каждой. */
  marks: string
  deep: number
}
export const USED: Used[] = [
  { id: 'beginnerexercise185', aim: 'catch', marks: 'nq', deep: 2 },
  { id: 'beginnerexercise4', aim: 'catch', marks: 'dr', deep: 2 },
  { id: 'beginnerexercise36', aim: 'catch', marks: 'kh', deep: 2 },
  { id: 'beginnerexercise281', aim: 'catch', marks: 'ji', deep: 2 },
  { id: 'beginnerexercise191', aim: 'catch', marks: 'cr', deep: 2 },
  { id: 'beginnerexercise21', aim: 'catch', marks: 'fo', deep: 2 },
  { id: 'beginnerexercise228', aim: 'catch', marks: 'fa', deep: 2 },
  { id: 'beginnerexercise95', aim: 'catch', marks: 'ap', deep: 2 },
  { id: 'kyuexercise114', aim: 'catch', marks: 'bl', deep: 2 },
  { id: 'beginnerexercise90', aim: 'catch', marks: 'ga', deep: 2 },
  { id: 'beginnerexercise167', aim: 'catch', marks: 'dq', deep: 2 },
  { id: 'gokyoshumyosection5problem21', aim: 'catch', marks: 'cb', deep: 2 },
  { id: 'beginnerexercise190', aim: 'catch', marks: 'cd', deep: 2 },
  { id: 'gokyoshumyosection5problem31', aim: 'catch', marks: 'fc', deep: 2 },
  { id: 'beginnerexercise180', aim: 'catch', marks: 'fq', deep: 4 },
  { id: 'beginnerexercise93', aim: 'catch', marks: 'kr', deep: 3 },
  { id: 'gokyoshumyosection4problem3', aim: 'save', marks: 'bc', deep: 4 },
  { id: 'snapbackproblem21', aim: 'save', marks: 'ab', deep: 4 },
  { id: 'beginnerexercise150', aim: 'save', marks: 'id', deep: 4 },
  { id: 'gokyoshumyosection5problem33', aim: 'save', marks: 'lc', deep: 4 },
  { id: 'snapbackproblem6', aim: 'save', marks: 'bb', deep: 4 },
  { id: 'beginnerexercise96', aim: 'save', marks: 'cp', deep: 4 },
  { id: 'gokyoshumyosection6problem46', aim: 'save', marks: 'fd', deep: 4 },
  { id: 'snapbackproblem11', aim: 'save', marks: 'dp', deep: 4 },
  { id: 'beginnerexercise91', aim: 'catch', marks: 'bb', deep: 2 },
  { id: 'beginnerexercise55', aim: 'save', marks: 'cc', deep: 4 },
  { id: 'xuanxuanqijingproblem205', aim: 'catch', marks: 'rb', deep: 2 },
  { id: 'beginnersendgameexercise2', aim: 'save', marks: 'jb', deep: 4 },
  { id: 'snapbackproblem27', aim: 'catch', marks: 'da', deep: 4 },
  { id: 'beginnerexercise10', aim: 'catch', marks: 'iq', deep: 3 },
  { id: 'beginnerexercise296', aim: 'catch', marks: 'kn', deep: 2 },
  { id: 'snapbackproblem34', aim: 'catch', marks: 'jp', deep: 2 },
]
