import { Clock } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LEVELS, SLOTS } from '../domain/catalog'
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
export function RequestButton({ partner, className, look }: { partner: Student; className?: string; look?: 'primary' | 'quiet' }) {
  const { me } = useApp()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button look={look} className={className} onClick={() => (me ? setOpen(true) : navigate('/join', { state: { from: `/students/${partner.id}` } }))}>Request swap</Button>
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
    <article className="@container card group relative flex h-full flex-col overflow-hidden transition hover:shadow-lg">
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
      <div className="flex min-h-15 items-center justify-between gap-2 border-t border-line px-3 py-2 @[14rem]:px-4">
        {match ? (
          <p className="min-w-0 leading-tight"><span className="hidden text-xs text-muted @[14rem]:block">{MATCH_LABEL[match.kind]}</span><span className="text-lg font-bold whitespace-nowrap">{match.score}<span className="text-sm font-normal text-muted"> of 100</span></span></p>
        ) : <span />}
        {me?.id !== student.id && <RequestButton partner={student} className="relative z-1 shrink-0 px-3! text-sm" />}
      </div>
    </article>
  )
}

/** The card on the landing page, for visitors: the skill is the title, then who teaches it and what they want back. */
export function IntroCard({ student }: { student: Student }) {
  const { db, skillName } = useApp()
  const { rating, reviews, badges } = reputationOf(student, db.exchanges)
  const [main, other] = student.offers
  const times = SLOTS.filter((s) => student.availability.includes(s.id))
  const pill = 'rounded-full px-2.5 py-1 text-xs font-bold'
  return (
    <article className="group relative flex h-full flex-col">
      {main && <SkillCover skillId={main.skillId} name={skillName(main.skillId)} label="I can teach" also={other?.skillId} className="aspect-[16/9.5] rounded-xl transition group-hover:shadow-xl" />}
      <p className="mt-3 flex flex-wrap gap-1.5">
        {main && <span className={`${pill} bg-sunken`}>{LEVELS[main.level]}</span>}
        {badges.includes('top-rated') && <span className={`${pill} bg-[#ffc04d] text-[#3d2600]`}>Top rated</span>}
      </p>
      {/* The link covers the whole card; the button below sits above it. */}
      <h3 className="mt-2.5 text-lg leading-snug group-hover:text-brand-text"><Link to={`/students/${student.id}`} className="after:absolute after:inset-0">{joinNames(student.offers.map((o) => skillName(o.skillId)))}<span className="sr-only">, taught by {student.name}</span></Link></h3>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Stars rating={rating} count={reviews.length} />
        {times[0] && <span className="inline-flex items-center gap-1"><Clock className="size-4 text-brand-text" aria-hidden />{times[0].name}{times.length > 1 && ` +${times.length - 1}`}</span>}
      </p>
      <p className="mt-3 flex items-center gap-2 font-semibold"><Avatar student={student} size={28} />by {student.name}</p>
      <p className="mt-1.5 line-clamp-3 text-sm text-muted">{student.bio}</p>
      <p className="mt-2.5 mb-4 text-sm">Wants <b>{joinNames(student.wants.map((w) => skillName(w.skillId)))}</b></p>
      <RequestButton partner={student} look="quiet" className="relative z-1 mt-auto self-start px-3! text-sm" />
    </article>
  )
}
