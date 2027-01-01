import type { LifeBookId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { currentDistrict, getSaved } from '../../model/index.ts'
import { DeskSheet, studyOfDesk, TableScreen, useDesk } from '../../table/index.ts'
import { useState } from 'react'
import { byHundreds, bySections } from './counting.ts'
import { findLife } from './sets.ts'
import { solveSet } from './solve-set.tsx'

/** Задача сборника за столом. */
interface LifeScreenProps {
  book: LifeBookId
  problem: number
  inSections?: true
}
export function LifeScreen({ book, problem, inSections }: LifeScreenProps) {
  const { t } = useI18n()
  const [district] = useState(() => currentDistrict(getSaved()))
  const desk = useDesk((opened) =>
    solveSet(opened, findLife(book, problem), inSections ? bySections : byHundreds),
  )
  if (!desk) return null
  return (
    <TableScreen
      desk={desk}
      district={district}
      leaveLabel={t('Список')}
      study={() => studyOfDesk(desk, t('Задача'))}
      teaches
    >
      <DeskSheet desk={desk} />
    </TableScreen>
  )
}
