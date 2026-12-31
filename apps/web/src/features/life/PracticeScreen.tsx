import { useI18n } from '@tropa/i18n'
import { DeskSheet, studyOfDesk, TableScreen, useDesk } from '../../table/index.ts'
import { type PracticeStop, solvePractice } from './practice.tsx'

/** Практика на тропе за столом. */
export function PracticeScreen({ stop }: { stop: PracticeStop }) {
  const { t } = useI18n()
  const desk = useDesk((opened) => solvePractice(opened, stop))
  if (!desk) return null
  return (
    <TableScreen desk={desk} district={stop.district} study={() => studyOfDesk(desk, t('Задача'))} teaches>
      <DeskSheet desk={desk} />
    </TableScreen>
  )
}
