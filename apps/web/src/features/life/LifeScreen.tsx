import type { LifeBookId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { currentDistrict, getSaved } from '../../model/index.ts'
import { DeskSheet, studyOfDesk, TableScreen, useDesk } from '../../table/index.ts'
import { useState } from 'react'
import { findLife } from './sets.ts'
import { solveSet } from './solve-set.tsx'

/** Задача сборника за столом. */
export function LifeScreen({ book, problem }: { book: LifeBookId; problem: number }) {
  const { t } = useI18n()
  const [district] = useState(() => currentDistrict(getSaved()))
  const desk = useDesk((opened) => solveSet(opened, findLife(book, problem)))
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
