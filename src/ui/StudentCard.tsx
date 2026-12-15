import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { matchStudents, MATCH_LABEL, type MatchKind } from '../domain/matching'
import { reputationOf } from '../domain/reputation'
import type { Student } from '../domain/types'
import { Avatar, Button, SkillTags, Stars } from './kit'
import { RequestDialog } from './RequestDialog'
import { SkillStrip } from './Tile'
import { useApp } from './useApp'

const KIND_LOOK: Record<MatchKind, string> = { perfect: 'bg-ink text-bg', learn: 'bg-learn-soft text-learn-ink', teach: 'bg-teach-soft text-teach-ink' }
export const MatchLabel = ({ kind }: { kind: MatchKind }) => (
  <span className={`inline-block rounded-md px-2 py-1 text-sm font-semibold ${KIND_LOOK[kind]}`}>{MATCH_LABEL[kind]}</span>
)

export function StudentHead({ student }: { student: Student }) {
  const { db } = useApp()
  const { rating, reviews } = reputationOf(student, db.exchanges)
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar student={student} size={48} />
      <div className="min-w-0">
        <h3 className="text-lg"><Link to={`/students/${student.id}`} className="hover:underline">{student.name}</Link></h3>
        <p className="truncate text-sm text-muted">{student.department}, year {student.year}</p>
        <Stars rating={rating} count={reviews.length} />
      </div>
    </div>
  )
}

/** Opens the request dialog, or the join page for visitors. */
export function RequestButton({ partner, className }: { partner: Student; className?: string }) {
  const { me } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button className={className} onClick={() => (me ? setOpen(true) : navigate('/join', { state: { from: `/students/${partner.id}` } }))}>Request swap</Button>
      {open && me && <RequestDialog me={me} partner={partner} onClose={() => setOpen(false)} />}
    </>
  )
}

export function StudentCard({ student }: { student: Student }) {
  const { db, me, skillName } = useApp()
  const match = me ? matchStudents(me, student) : null
  const { rating, reviews } = reputationOf(student, db.exchanges)
  return (
    <article className="card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <SkillStrip teaches={student.offers.map((s) => s.skillId)} wants={student.wants.map((s) => s.skillId)} />
      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div className="relative -mt-7">
          <span className="inline-block rounded-full ring-4 ring-surface"><Avatar student={student} size={64} /></span>
          {match && <span className="absolute right-0 bottom-0"><MatchLabel kind={match.kind} /></span>}
        </div>
        <div className="-mt-1.5">
          <h3 className="text-xl"><Link to={`/students/${student.id}`} className="hover:underline">{student.name}</Link></h3>
          <p className="text-sm text-muted">{student.department}, year {student.year}</p>
          <Stars rating={rating} count={reviews.length} />
        </div>
        <div>
          <p className="mb-1.5 text-sm text-muted">Teaches</p>
          <SkillTags entries={student.offers} kind="teach" skillName={skillName} highlight={match?.canTeachMe.map((s) => s.skillId)} />
        </div>
        <div>
          <p className="mb-1.5 text-sm text-muted">Wants to learn</p>
          <SkillTags entries={student.wants} kind="learn" skillName={skillName} highlight={match?.canLearnFromMe.map((s) => s.skillId)} />
        </div>
        {me?.id !== student.id && <RequestButton partner={student} className="mt-auto w-full" />}
      </div>
    </article>
  )
}
