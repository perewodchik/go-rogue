// Занятие 3 курса «Конец партии»: сэнтэ и готэ.
import type { EndgameLesson } from '../lesson.ts'

export const SENTE_GOTE: EndgameLesson = {
  id: 'sente-gote',
  lead: 'Сэнтэ: сопернику дороже уйти, чем ответить, и следующий ход снова ваш. Готэ: он спокойно уйдёт в другое место.',
  ideas: [
    {
      position: 'sente-gote-1',
      title: 'Ответ обязателен',
      steps: [
        'Чёрные собираются пойти на D1.',
        'После D1 второй ход чёрных отнял бы у белых ещё три очка.',
        'Белые закрываются на C2, и чёрные снова выбирают место первыми. Это сэнтэ.',
      ],
    },
    {
      position: 'sente-gote-2',
      title: 'Можно и уйти',
      steps: [
        'Теперь чёрные смотрят на F5.',
        'Граница закрыта. Второй ход здесь дал бы чёрным только одно очко.',
        'Белым незачем спешить: G5 подождёт, пока на доске есть места дороже. Это готэ.',
      ],
    },
  ],
  tasks: [
    { position: 'sente-gote-3' },
    { position: 'sente-gote-4' },
    { position: 'sente-gote-5' },
    { position: 'sente-gote-6' },
    { position: 'sente-gote-7' },
    { position: 'sente-gote-8' },
  ],
  sources: [{ book: 'endgame 55–73', about: 'чем отличаются сэнтэ и готэ' }],
}
