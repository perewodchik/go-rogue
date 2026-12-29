import { useEffect, useState } from 'react'
import { type Study, useIsPhone, useStudy } from '../../table/index.ts'
import { FloatingWindow } from './FloatingWindow.tsx'
import { StudySession } from './session.ts'
import { pressing, StudyBody } from './StudyBody.tsx'
import { StudySheet } from './StudySheet.tsx'

/** Окно разбора поверх всего: на компьютере летает, на телефоне выезжает снизу. */
export function StudyHost() {
  const study = useStudy()
  return study && <Opened key={study.id} study={study} />
}

function Opened({ study }: { study: Study }) {
  const [session, setSession] = useState<StudySession | null>(null)
  const [first] = useState(study)
  const isPhone = useIsPhone()
  useEffect(() => {
    const opened = new StudySession(first)
    setSession(opened)
    return () => opened.close()
  }, [first])
  useEffect(() => session?.follow(study), [session, study])
  if (!session) return null
  const Frame = isPhone ? StudySheet : FloatingWindow
  return (
    <Frame title={study.title} onKeyDown={pressing(session)}>
      <StudyBody session={session} />
    </Frame>
  )
}
