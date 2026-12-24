// «Точно?» под кнопками настроек.
import { useI18n } from '@tropa/i18n'
import { Confirm } from '@tropa/ui'
import { startOver } from '../../../model/index.ts'
import { go } from '../../../nav/index.ts'

export interface QuestionProps {
  isBusy?: boolean
  onYes(): void
  onNo(): void
}
export function LeaveEverywhere({ isBusy, ...answers }: QuestionProps) {
  const { t } = useI18n()
  return (
    <Confirm
      {...answers}
      title={t('Выйти везде?')}
      text={t('На каждом устройстве понадобится войти заново.')}
      yes={t('Выйти везде')}
      no={t('Отмена')}
      busy={isBusy}
    />
  )
}
export function StartOver({ isIn, onNo }: { isIn: boolean; onNo(): void }) {
  const { t } = useI18n()
  const wipe = () => {
    startOver('blank', { keepHero: isIn })
    go({ screen: 'trail' })
  }
  const guest = t('Уроки, навыки, страницы книги и партии в этом браузере исчезнут. Вернуть их нельзя.')
  const user = t(
    'Уроки, навыки и страницы книги обнулятся на всех устройствах. История партий на сервере останется.',
  )
  return (
    <Confirm
      title={t('Стереть прогресс?')}
      text={isIn ? user : guest}
      yes={t('Стереть')}
      no={t('Отмена')}
      onYes={wipe}
      onNo={onNo}
    />
  )
}
