import { useState } from 'react'
import { matchReason } from '../ai/offline'
import { isProfileReady } from '../data/services'
import { findChains, type Chain } from '../domain/chains'
import { rankMatches, type Match, type MatchKind } from '../domain/matching'
import type { Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Button, ButtonLink, Empty, PageHead } from '../ui/kit'
import { ChainDialog, LegLine } from '../ui/RequestDialog'
import { Score, ScoreDetails } from '../ui/Score'
import { RequestButton, StudentHead } from '../ui/StudentCard'
import { SwapTicket } from '../ui/SwapTicket'
import { Tile } from '../ui/Tile'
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
      <div className="space-y-14">
        {sections.filter((s) => s.kind === 'perfect').map((s) => <MatchSection key={s.kind} {...s} me={me} />)}
        {chains.length > 0 && (
          <section>
            <h2 className="text-2xl sm:text-3xl">3-way chains</h2>
            <p className="mt-1 mb-4 text-muted">No direct swap covers these skills, but three of you can complete a loop.</p>
            <div className={`grid grid-cols-1 gap-4 ${chains.length > 1 ? 'lg:grid-cols-2' : ''}`}>{chains.map((c) => <ChainCard key={c.members.map((m) => m.id).join()} chain={c} me={me} wide={chains.length === 1} />)}</div>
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
      <h2 className="text-2xl sm:text-3xl">{title}</h2>
      <p className="mt-1 mb-4 text-muted">{about}</p>
      <div className={`grid grid-cols-1 gap-4 ${items.length > 1 ? 'lg:grid-cols-2' : ''}`}>{items.map((m, i) => <MatchCard key={m.student.id} match={m} index={i} wide={items.length === 1} />)}</div>
    </section>
  )
}

function MatchCard({ match, index, wide }: { match: Match; index: number; wide: boolean }) {
  const { skillName } = useApp()
  const learn = match.canTeachMe[0]
  const teach = match.canLearnFromMe[0]
  // A lone match gets the full width, with the swap on one side and the reasons on the other.
  return (
    <article className={`card animate-rise p-5 ${wide ? 'grid grid-cols-1 items-center gap-x-10 gap-y-5 sm:p-8 lg:grid-cols-[1.25fr_1fr]' : 'flex flex-col gap-4'}`} style={{ animationDelay: `${index * 50}ms` }}>
      <div className={wide ? 'space-y-6' : 'space-y-4'}>
        <div className="flex items-start justify-between gap-3">
          <StudentHead student={match.student} />
          <Score match={match} large={wide} />
        </div>
        {learn && teach ? <SwapTicket large={wide} teach={teach.skillId} learn={learn.skillId} /> : (
          <div className={`flex items-center gap-3 rounded-xl p-3 ${learn ? 'bg-learn-soft text-learn-ink' : 'bg-teach-soft text-teach-ink'}`}>
            <Tile skillId={(learn ?? teach).skillId} tone={learn ? 'learn' : 'teach'} />
            <span><span className="block text-sm">{learn ? 'You learn' : 'You teach'}</span><span className="font-display leading-tight font-bold">{skillName((learn ?? teach).skillId)}</span></span>
          </div>
        )}
      </div>
      <div className={`flex flex-1 flex-col ${wide ? 'gap-5' : 'gap-4'}`}>
        <p className={wide ? 'text-lg' : ''}>{matchReason(match, skillName)}</p>
        <ScoreDetails match={match} />
        <RequestButton partner={match.student} className="mt-auto w-full" />
      </div>
    </article>
  )
}

function ChainCard({ chain, me, wide }: { chain: Chain; me: Student; wide: boolean }) {
  const { skillName, student } = useApp()
  const [open, setOpen] = useState(false)
  return (
    <article className={`card grid grid-cols-1 items-center gap-5 p-5 ${wide ? 'lg:grid-cols-2 lg:gap-10 lg:p-7' : ''}`}>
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
