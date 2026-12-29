import { heightRatio, wholeBoard } from '@tropa/board'
import { type ReactNode, useEffect, useState } from 'react'
import { useSettings } from '../../model/index.ts'
import { type Study, useIsPhone, useStudy } from '../../table/index.ts'
import { FloatingWindow } from './FloatingWindow.tsx'
import type { Layout } from './place.ts'
import { StudySession } from './session.ts'
import { pressing, StudyBody } from './StudyBody.tsx'
import { StudySheet } from './StudySheet.tsx'

/** Окно анализа поверх всего: на компьютере летает, на телефоне выезжает снизу. */
export function StudyHost() {
  const study = useStudy()
  return study && <Opened key={study.id} study={study} />
}

function Opened({ study }: { study: Study }) {
  const [session, setSession] = useState<StudySession | null>(null)
  const [first] = useState(study)
  useEffect(() => {
    const opened = new StudySession(first)
    setSession(opened)
    return () => opened.close()
  }, [first])
  useEffect(() => session?.follow(study), [session, study])
  return session && <Framed session={session} />
}

function Framed({ session }: { session: StudySession }) {
  const { study, isWide } = session.use()
  const { coords } = useSettings()
  const isPhone = useIsPhone()
  const Frame = isPhone ? StudySheet : FloatingWindow
  const view = isWide ? wholeBoard(study.view.size) : study.view
  const body = (layout: Layout): ReactNode => <StudyBody session={session} layout={layout} />
  return (
    <Frame
      title={study.title}
      ratio={heightRatio(view, { coords })}
      onKeyDown={pressing(session)}
      body={body}
    />
  )
}
