import { ArrowLeftRight, ArrowRight, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { firstName, matchReason } from '../ai/offline'
import { CATEGORIES, SLOTS } from '../domain/catalog'
import { findChains } from '../domain/chains'
import { awaits } from '../domain/exchange'
import { matchStudents, rankMatches } from '../domain/matching'
import type { Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Avatar, Button, ButtonLink, CATEGORY_ICON } from '../ui/kit'
import { Score } from '../ui/Score'
import { MatchLabel, RequestButton, StudentCard } from '../ui/StudentCard'
import { CATEGORY_COLOUR, Tile } from '../ui/Tile'
import { TileWall } from '../ui/TileWall'
import { useApp, useTitle } from '../ui/useApp'

export function Landing() {
  useTitle('Swap skills, not money')
  const { db, me, skill, skillName } = useApp()
  const chainStart = db.students.find((s) => s.id === 'hamza')
  const chain = chainStart && findChains(chainStart, db.students)[0]
  // Signed-in students see their best matches first.
  const fit = (s: Student) => (me && matchStudents(me, s)?.score) || 0
  const people = db.students.filter((s) => s.id !== me?.id && s.offers.length).sort((a, b) => fit(b) - fit(a))

  return (
    <div className="space-y-10 pb-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_1fr] lg:gap-8">
        <div className="max-lg:order-last"><Welcome /></div>
        <Banner />
      </div>

      <SwapFinder key={me?.id} />

      <Row title={me ? 'Best matches for you' : 'Students you can learn from'} to={me ? '/matches' : '/market'}>
        {people.map((s) => <li key={s.id} className="w-[min(17.5rem,78vw)] shrink-0 snap-start"><StudentCard student={s} /></li>)}
      </Row>

      <section>
        <h2 className="mb-5 text-2xl sm:text-3xl">What do you want to learn?</h2>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {CATEGORIES.map(({ id, name }) => {
            const Icon = CATEGORY_ICON[id]
            const count = db.students.filter((s) => s.offers.some((o) => skill(o.skillId)?.category === id)).length
            return (
              <li key={id}>
                <Link to={`/market?category=${id}`} className="card flex h-full flex-col items-start gap-3 p-4 transition hover:shadow-lg sm:flex-row sm:items-center sm:gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl text-[#1b1f3a]" style={{ background: CATEGORY_COLOUR[id] }}><Icon className="size-7" aria-hidden /></span>
                  <span><span className="block text-lg leading-tight font-bold">{name}</span><span className="text-sm text-muted">{count} {count === 1 ? 'student teaches' : 'students teach'} this</span></span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {chain && (
        <section className="card grid grid-cols-1 items-center gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 className="text-2xl sm:text-3xl">No direct swap? Hunar finds a third person.</h2>
            <p className="mt-4 max-w-prose text-lg text-muted">The person who can teach you may want something you cannot offer. Hunar looks for someone who closes the loop, so all three of you teach one skill and learn one.</p>
            <p className="mt-4 text-muted">This loop is live in the demo. Switch to Hamza to see it in Matches.</p>
          </div>
          <ChainDiagram legs={chain.legs} people={chain.members} skillName={skillName} />
        </section>
      )}

      <section className="card p-5 sm:p-8">
        <h2 className="text-2xl sm:text-3xl">Finish a swap, and your tiles join the wall</h2>
        <p className="mt-2 mb-6 max-w-prose text-lg text-muted">Two skills taught, two tiles added. This is everything students here have taught each other so far.</p>
        <TileWall exchanges={db.exchanges.filter((x) => x.status === 'completed')} slots={12} />
      </section>
    </div>
  )
}

/** The greeting beside the banner: what to do next. */
function Welcome() {
  const { db, me } = useApp()
  const waiting = me ? db.exchanges.filter((x) => awaits(x, me.id)).length : 0
  const text = !me
    ? 'University students teaching each other, an hour for an hour.'
    : waiting ? `${waiting} ${waiting === 1 ? 'request is' : 'requests are'} waiting for your answer.` : 'Get matched with a student who fits your skills.'
  return (
    <section className="flex h-full flex-col items-center justify-center rounded-xl border border-line bg-sunken px-6 py-8 text-center">
      {me && <span className="mb-3"><Avatar student={me} size={56} /></span>}
      <h2 className="text-xl">{me ? `Hi ${firstName(me)},` : 'Hi there,'}</h2>
      <p className="mt-2 mb-5 text-muted">{text}</p>
      {!me ? <ButtonLink to="/join">Join Hunar</ButtonLink> : waiting ? <ButtonLink to="/exchanges">Answer now</ButtonLink> : <ButtonLink to="/matches">See my matches</ButtonLink>}
    </section>
  )
}

const WALL_ART = ['python', 'guitar', 'graphic-design', 'cooking', 'public-speaking', 'calculus']
const TRIO = [{ id: 'hamza', spot: '-top-6 left-1/2 -translate-x-1/2' }, { id: 'zara', spot: '-bottom-1 -left-4' }, { id: 'omar', spot: '-right-4 -bottom-1' }]

/** Three messages. The reader moves between them; nothing slides away on its own. */
function Banner() {
  const { student } = useApp()
  const [at, setAt] = useState(0)
  const slides: { title: string; text: string; link: string; to: string; art: ReactNode }[] = [
    {
      title: 'Swap skills, not money', text: 'Teach what you know, and learn what you want from another student.', link: 'Open the marketplace', to: '/market',
      art: (
        <>
          <Tile skillId="graphic-design" className="size-32 -rotate-8 drop-shadow-xl" />
          <span className="z-1 -mx-4 grid size-14 place-items-center rounded-full bg-white text-[#0c5c40] shadow-xl"><ArrowLeftRight className="size-7" /></span>
          <Tile skillId="python" className="size-32 rotate-8 drop-shadow-xl" />
        </>
      ),
    },
    {
      title: 'No direct swap? Try a 3-way chain', text: 'Hunar finds a third person who closes the loop, so everyone learns.', link: 'See my matches', to: '/matches',
      art: (
        <span className="relative mr-4 block size-48 rounded-full border-3 border-dashed border-white/60">
          {TRIO.map(({ id, spot }) => {
            const s = student(id)
            return s && <span key={id} className={`absolute rounded-full ring-5 ring-white/90 ${spot}`}><Avatar student={s} size={80} /></span>
          })}
        </span>
      ),
    },
    {
      title: 'Every swap adds to the wall', text: 'Two skills taught, two tiles added. See what students have taught so far.', link: 'See the wall', to: '/community',
      art: <span className="grid grid-cols-3 gap-3">{WALL_ART.map((id) => <Tile key={id} skillId={id} className="size-20 drop-shadow-lg" />)}</span>,
    },
  ]
  const slide = slides[at]
  return (
    <section aria-label="About Hunar" className="relative flex min-h-80 overflow-hidden rounded-xl bg-linear-to-r from-[#0b3b2e] to-[#12735a] md:via-[#12735a] md:to-[#3fb997] text-white">
      <div key={at} aria-live="polite" className="flex flex-1 animate-rise items-center justify-between gap-8 px-6 pt-8 pb-18 sm:px-10">
        <div className="max-w-md">
          <h1 className="text-3xl font-extrabold sm:text-[2.6rem] sm:leading-[1.08]">{slide.title}</h1>
          <p className="mt-3 text-lg">{slide.text}</p>
          <Link to={slide.to} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 font-semibold text-[#0b3b2e] hover:bg-white/90">{slide.link}<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div aria-hidden className="hidden shrink-0 items-center pr-4 md:flex">{slide.art}</div>
      </div>
      <div className="absolute bottom-4 left-4 flex sm:left-8">
        {slides.map((s, i) => (
          <button key={s.title} type="button" aria-label={`Show: ${s.title}`} aria-current={i === at} onClick={() => setAt(i)} className="group grid size-8 place-items-center">
            <span className={`size-3 rounded-full transition ${i === at ? 'bg-white' : 'bg-white/45 group-hover:bg-white/75'}`} />
          </button>
        ))}
      </div>
    </section>
  )
}

/** A panel of cards that scrolls sideways, by touch, trackpad or the two arrows. */
function Row({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null)
  const move = (direction: 1 | -1) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' })
  }
  const arrow = 'grid size-11 place-items-center rounded-full border border-line bg-surface shadow-sm hover:shadow-md'
  return (
    <section className="card overflow-hidden p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl sm:text-2xl"><Link to={to} className="group inline-flex items-center gap-2 hover:text-brand-text">{title}<ArrowRight className="size-5 transition group-hover:translate-x-1" aria-hidden /></Link></h2>
        <div className="hidden gap-2 sm:flex">
          <button type="button" aria-label="Scroll back" onClick={() => move(-1)} className={arrow}><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Scroll forward" onClick={() => move(1)} className={arrow}><ChevronRight className="size-5" /></button>
        </div>
      </div>
      <ul ref={list} className="scroll-row -m-1 flex snap-x scroll-px-1 gap-4 p-1 pb-2">{children}</ul>
    </section>
  )
}

/** A working swap. It runs the real matching engine on two choices, before anyone signs up. */
function SwapFinder() {
  const { db, me, skillName } = useApp()
  const navigate = useNavigate()
  const [teach, setTeach] = useState(me?.offers[0]?.skillId ?? 'graphic-design')
  const [learn, setLearn] = useState(me?.wants[0]?.skillId ?? 'python')

  const visitor: Student = {
    id: 'visitor', name: 'You', email: '', department: '', year: 1, bio: '', avatar: 0, joinedAt: '',
    offers: [{ skillId: teach, level: 2 }], wants: [{ skillId: learn, level: 1 }], availability: SLOTS.map((s) => s.id),
  }
  const matches = rankMatches(visitor, db.students.filter((s) => s.id !== me?.id))
  const best = matches[0]

  return (
    <section className="card grid grid-cols-1 overflow-hidden lg:grid-cols-[22rem_1fr]">
      <div className="space-y-4 border-b border-line bg-sunken p-5 sm:p-6 lg:border-r lg:border-b-0">
        <h2 className="text-xl sm:text-2xl">Pick two skills to see who fits</h2>
        <SkillPick label="I can teach" value={teach} onChange={setTeach} />
        <SkillPick label="I want to learn" value={learn} onChange={setLearn} />
      </div>
      <div className="flex min-h-52 items-center p-5 sm:p-8" aria-live="polite">
        {best ? (
          <div key={`${teach}-${learn}`} className="grid w-full animate-rise grid-cols-1 items-center gap-x-10 gap-y-5 md:grid-cols-[1fr_auto]">
            <div>
              <div className="flex items-center gap-4">
                <Avatar student={best.student} size={64} />
                <div><p className="text-xl leading-tight font-bold">{best.student.name}</p><div className="mt-1.5"><MatchLabel kind={best.kind} /></div></div>
              </div>
              <p className="mt-4 max-w-prose text-lg">{matchReason(best, skillName)}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 md:flex-col md:items-end">
              <Score match={best} large />
              {me ? <RequestButton partner={best.student} /> : (
                <Button onClick={() => navigate('/join', { state: { teach, learn } })}>{matches.length > 1 ? `Join to see all ${matches.length}` : 'Join with these skills'}<ArrowRight className="size-5" aria-hidden /></Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex w-full animate-rise flex-wrap items-center justify-between gap-5">
            <div><p className="text-xl font-bold">Nobody yet</p><p className="mt-1 max-w-prose text-lg text-muted">No one here teaches or wants these two. Try another pair, or be the first to add it.</p></div>
            {!me && <Button onClick={() => navigate('/join', { state: { teach, learn } })}>Join with these skills</Button>}
          </div>
        )}
      </div>
    </section>
  )
}

function SkillPick({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const { skills } = useApp()
  return (
    <label className="flex items-center gap-3">
      <Tile key={value} skillId={value} className="size-14 animate-set" />
      <span className="min-w-0 flex-1">
        <span className="text-sm text-muted">{label}</span>
        <span className="relative block">
          <select className="control appearance-none truncate border-muted/50! pr-9! font-semibold" value={value} onChange={(e) => onChange(e.target.value)}>
            {[...skills].sort((a, b) => a.name.localeCompare(b.name)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-5 -translate-y-1/2 text-muted" aria-hidden />
        </span>
      </span>
    </label>
  )
}
