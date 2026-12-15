import { useState } from 'react'
import { matchReason } from '../ai/offline'
import { isProfileReady } from '../data/services'
import { findChains, type Chain } from '../domain/chains'
import { rankMatches, type Match, type MatchKind } from '../domain/matching'
import type { Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Button, ButtonLink, Empty, PageHead } from '../ui/kit'
import { ChainDialog, LegLine } from '../ui/RequestDialog'
import { MatchLabel, RequestButton, StudentHead } from '../ui/StudentCard'
import { SwapTicket } from '../ui/SwapTicket'
import { useApp, useTitle } from '../ui/useApp'

const GROUPS: { kind: MatchKind; title: string; about: string }[] = [
  { kind: 'perfect', title: 'Perfect swaps', about: 'You each teach what the other wants to learn.' },
  { kind: 'learn', title: 'People you can learn from', about: 'They teach what you want. Offer them something new in return.' },
  { kind: 'teach', title: 'People who want your skill', about: 'You teach what they want. See what they could teach you.' },
]

export function Matches() {
  useTitle('Matches')
  const { db, me } = useApp()
  if (!me) return null
  if (!isProfileReady(me))
    return <Empty title="Finish your profile to see matches" action={<ButtonLink to="/profile">Finish my profile</ButtonLink>}>Matching needs your department, at least one skill you teach, one you want, and when you are free.</Empty>

  const matches = rankMatches(me, db.students)
  const chains = findChains(me, db.students).slice(0, 2)
  if (!matches.length && !chains.length)
    return <Empty title="No matches yet" action={<ButtonLink to="/profile">Add more skills</ButtonLink>}>Nobody overlaps with your skills right now. Adding one more skill to either list usually helps.</Empty>

  const sections = GROUPS.map((g) => ({ ...g, items: matches.filter((m) => m.kind === g.kind) })).filter((g) => g.items.length)
  return (
    <>
      <PageHead title="Your matches" action={<ButtonLink look="quiet" to="/profile">Edit my skills</ButtonLink>}>Ranked by how well your skills, levels and free time fit together.</PageHead>
      <div className="space-y-12">
        {sections.filter((s) => s.kind === 'perfect').map((s) => <MatchSection key={s.kind} {...s} me={me} />)}
        {chains.length > 0 && (
          <section>
            <h2 className="text-2xl">3-way chains</h2>
            <p className="mt-1 mb-4 text-muted">No direct swap covers these skills, but three of you can complete a loop.</p>
            <div className={`grid gap-4 ${chains.length > 1 ? 'lg:grid-cols-2' : ''}`}>{chains.map((c) => <ChainCard key={c.members.map((m) => m.id).join()} chain={c} me={me} wide={chains.length === 1} />)}</div>
          </section>
        )}
        {sections.filter((s) => s.kind !== 'perfect').map((s) => <MatchSection key={s.kind} {...s} me={me} />)}
      </div>
    </>
  )
}

function MatchSection({ title, about, items }: { title: string; about: string; items: Match[]; me: Student }) {
  return (
    <section>
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-1 mb-4 text-muted">{about}</p>
      <div className={`grid gap-4 ${items.length > 1 ? 'lg:grid-cols-2' : ''}`}>{items.map((m, i) => <MatchCard key={m.student.id} match={m} index={i} />)}</div>
    </section>
  )
}

function MatchCard({ match, index }: { match: Match; index: number }) {
  const { skillName } = useApp()
  const learn = match.canTeachMe[0]
  const teach = match.canLearnFromMe[0]
  return (
    <article className="card flex animate-rise flex-col gap-4 p-5" style={{ animationDelay: `${index * 50}ms` }}>
      <div className="flex items-start justify-between gap-3">
        <StudentHead student={match.student} />
        <p className="text-right font-display text-4xl leading-none font-extrabold">{match.score}<span className="block font-sans text-sm font-normal text-muted">out of 100</span></p>
      </div>
      {learn && teach ? <SwapTicket teach={skillName(teach.skillId)} learn={skillName(learn.skillId)} /> : <div><MatchLabel kind={match.kind} /></div>}
      <p>{matchReason(match, skillName)}</p>
      <details className="group rounded-xl bg-sunken px-4">
        <summary className="min-h-11 py-2.5 font-semibold">How this score adds up</summary>
        <ul className="space-y-2.5 pb-4">
          {match.breakdown.map((b) => (
            <li key={b.label} className="text-sm">
              <span className="flex justify-between"><span>{b.label}</span><span className="tabular-nums">{Math.round(b.points * 10) / 10} of {b.max}</span></span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-learn" style={{ width: `${(b.points / b.max) * 100}%` }} /></span>
            </li>
          ))}
        </ul>
      </details>
      <RequestButton partner={match.student} className="mt-auto w-full" />
    </article>
  )
}

function ChainCard({ chain, me, wide }: { chain: Chain; me: Student; wide: boolean }) {
  const { skillName, student } = useApp()
  const [open, setOpen] = useState(false)
  return (
    <article className={`card grid items-center gap-5 p-5 ${wide ? 'lg:grid-cols-2 lg:gap-10 lg:p-7' : ''}`}>
      <ChainDiagram legs={chain.legs} people={chain.members} skillName={skillName} meId={me.id} />
      <div>
        <ul className={`space-y-1 ${wide ? 'text-lg' : ''}`}>
        {chain.legs.map((l) => <li key={l.teacherId}><LegLine teacher={student(l.teacherId)} learner={student(l.learnerId)} skill={skillName(l.skillId)} meId={me.id} /></li>)}
      </ul>
      <Button className="mt-5 w-full" onClick={() => setOpen(true)}>Invite both</Button>
      </div>
      {open && <ChainDialog me={me} chain={chain} onClose={() => setOpen(false)} />}
    </article>
  )
}
