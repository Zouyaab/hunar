import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { matchStudents, MATCH_LABEL, type MatchKind } from '../domain/matching'
import { reputationOf } from '../domain/reputation'
import type { Student } from '../domain/types'
import { Avatar, Button, Stars } from './kit'
import { RequestDialog } from './RequestDialog'
import { SkillCover } from './Tile'
import { useApp } from './useApp'

const KIND_LOOK: Record<MatchKind, string> = { perfect: 'bg-brand text-brand-ink', learn: 'bg-learn-soft text-learn-ink', teach: 'bg-teach-soft text-teach-ink' }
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

/** "Python, Excel and Guitar" */
export const joinNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? ''))

/** A marketplace card: the skill is the picture, then who teaches it, then how well it fits. */
export function StudentCard({ student }: { student: Student }) {
  const { db, me, skillName } = useApp()
  const match = me ? matchStudents(me, student) : null
  const { rating, reviews, badges } = reputationOf(student, db.exchanges)
  // Show the skill I want first, if this student teaches it.
  const main = match?.canTeachMe[0] ?? student.offers[0]
  const other = student.offers.find((o) => o.skillId !== main?.skillId)
  const topRated = badges.includes('top-rated')
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition hover:shadow-lg">
      {main && <SkillCover skillId={main.skillId} name={skillName(main.skillId)} label="I can teach" also={other?.skillId} />}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2.5">
          <Avatar student={student} size={36} />
          <div className="min-w-0">
            {/* The link covers the whole card; the button below sits above it. */}
            <h3 className="truncate text-base"><Link to={`/students/${student.id}`} className="after:absolute after:inset-0">{student.name}</Link></h3>
            <p className={`truncate text-sm ${topRated ? 'font-semibold text-teach-strong' : 'text-muted'}`}>{topRated ? 'Top rated' : `${student.department}, year ${student.year}`}</p>
          </div>
        </div>
        <p className="mt-3 leading-snug group-hover:text-brand-text">I can teach {joinNames(student.offers.map((o) => skillName(o.skillId)))}</p>
        <p className="mt-1.5 mb-2 text-sm text-muted">Wants {joinNames(student.wants.map((w) => skillName(w.skillId)))}</p>
        <div className="mt-auto"><Stars rating={rating} count={reviews.length} /></div>
      </div>
      <div className="flex min-h-15 items-center justify-between gap-2 border-t border-line px-4 py-2">
        {match ? (
          <p className="leading-tight"><span className="block text-xs text-muted">{MATCH_LABEL[match.kind]}</span><span className="text-lg font-bold">{match.score}<span className="text-sm font-normal text-muted"> of 100</span></span></p>
        ) : <span />}
        {me?.id !== student.id && <RequestButton partner={student} className="relative z-1 shrink-0 px-3! text-sm" />}
      </div>
    </article>
  )
}
