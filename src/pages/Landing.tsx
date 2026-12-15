import { ArrowRight, ChevronDown, GraduationCap, HandHeart, Star, Target } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { matchReason } from '../ai/offline'
import { CATEGORIES, SLOTS } from '../domain/catalog'
import { findChains } from '../domain/chains'
import { rankMatches } from '../domain/matching'
import { demandAndSupply } from '../domain/reputation'
import type { CategoryId, Review, Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Avatar, Button, ButtonLink } from '../ui/kit'
import { Score } from '../ui/Score'
import { SearchBar } from '../ui/SearchBar'
import { IntroCard, MatchLabel } from '../ui/StudentCard'
import { Tile } from '../ui/Tile'
import { TileWall } from '../ui/TileWall'
import { useApp, useTitle } from '../ui/useApp'

/** The first page for visitors. Signed-in students see Home instead. */
export function Landing() {
  useTitle('Swap skills, not money')
  const { db, skillName } = useApp()
  const chainStart = db.students.find((s) => s.id === 'hamza')
  const chain = chainStart && findChains(chainStart, db.students)[0]

  return (
    <div className="space-y-14 pb-8 sm:space-y-20">
      <Hero />
      <StudentGrid />
      <Reasons />
      <SwapFinder />

      {chain && (
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 className="text-2xl sm:text-3xl">No direct swap? Hunar finds a third person.</h2>
            <p className="mt-4 max-w-prose text-lg text-muted">The person who can teach you may want something you cannot offer. Hunar looks for someone who closes the loop, so all three of you teach one skill and learn one.</p>
            <p className="mt-4 text-muted">This loop is live in the demo. Switch to Hamza to see it in Matches.</p>
          </div>
          <ChainDiagram legs={chain.legs} people={chain.members} skillName={skillName} />
        </section>
      )}

      <Reviews />

      <section>
        <h2 className="text-2xl sm:text-3xl">Finish a swap, and your tiles join the wall</h2>
        <p className="mt-2 mb-6 max-w-prose text-lg text-muted">Two skills taught, two tiles added. This is everything students here have taught each other so far.</p>
        <TileWall exchanges={db.exchanges.filter((x) => x.status === 'completed')} slots={12} />
      </section>
    </div>
  )
}

/** The large search, with the most wanted skills as shortcuts. */
function Hero() {
  const { db, skillName } = useApp()
  const popular = demandAndSupply(db.students).filter((d) => d.offered > 0).slice(0, 4)
  return (
    <section className="bleed relative isolate -mt-8 overflow-hidden bg-linear-to-b from-[#0b2a21] to-[#12684f] text-white">
      <HeroArt />
      <div className="mx-auto flex max-w-2xl flex-col items-center pt-12 pb-16 text-center sm:pt-18 sm:pb-24">
        <h1 className="text-[2.75rem] leading-[1.05] font-extrabold tracking-tight sm:text-6xl">Swap skills,<br />not money<span className="text-[#2fcf8b]">.</span></h1>
        <p className="mt-4 text-lg sm:text-xl">Teach what you know, and learn what you want from another student.</p>
        <SearchBar hero className="mt-8 flex w-full max-w-xl" />
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="mr-1">Popular:</span>
          {popular.map((d) => <Link key={d.skillId} to={`/market?q=${encodeURIComponent(skillName(d.skillId))}`} className="flex min-h-9 items-center rounded-full border border-white/70 px-3.5 text-sm font-medium transition hover:bg-white hover:text-[#0b2a21]">{skillName(d.skillId)}</Link>)}
        </div>
      </div>
    </section>
  )
}

/** Two students with the skills they swap, one on each side of the search. Wide screens only. */
const SIDES = [
  { id: 'ayesha', side: 'left-[4%]', tiles: [['graphic-design', 'top-[14%] left-0 size-24 -rotate-12'], ['logo-design', 'right-0 bottom-[15%] size-18 rotate-12'], ['calligraphy', 'bottom-[4%] left-[2%] size-13 -rotate-6']] },
  { id: 'bilal', side: 'right-[4%]', tiles: [['python', 'top-[14%] right-0 size-24 rotate-12'], ['data-analysis', 'bottom-[15%] left-0 size-18 -rotate-12'], ['guitar', 'right-[2%] bottom-[4%] size-13 rotate-6']] },
]
function HeroArt() {
  const { student } = useApp()
  return (
    <div aria-hidden className="absolute inset-0 -z-10 hidden xl:block">
      <span className="absolute -bottom-[70%] left-1/2 aspect-square w-[92%] -translate-x-1/2 rounded-full border-2 border-dashed border-white/15" />
      {SIDES.map(({ id, side, tiles }) => {
        const person = student(id)
        return (
          <div key={id} className={`absolute inset-y-0 w-52 ${side}`}>
            {tiles.map(([skillId, spot]) => <Tile key={skillId} skillId={skillId} className={`absolute drop-shadow-2xl ${spot}`} />)}
            {person && <span className="absolute top-1/2 left-1/2 -translate-1/2 rounded-full shadow-2xl ring-6 ring-white"><Avatar student={person} size={112} /></span>}
          </div>
        )
      })}
    </div>
  )
}

/** Category tabs over a grid of students. */
function StudentGrid() {
  const { db, skill } = useApp()
  const [category, setCategory] = useState<CategoryId | ''>('')
  const people = db.students.filter((s) => s.offers.some((o) => !category || skill(o.skillId)?.category === category)).slice(0, 8)
  return (
    <section aria-label="Students you can learn from">
      <div role="group" aria-label="Category" className="scroll-row mb-8 flex gap-6 border-b border-line lg:justify-between">
        {[{ id: '' as const, name: 'All students' }, ...CATEGORIES].map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)} className={`min-h-12 shrink-0 border-b-3 px-1 pt-0.5 font-semibold transition hover:text-ink ${category === id ? 'border-brand text-ink' : 'border-transparent text-muted'}`}>{name}</button>
        ))}
      </div>
      {people.length ? (
        <ul key={category} className="grid animate-rise grid-cols-1 gap-x-6 gap-y-11 sm:grid-cols-2 lg:grid-cols-4">{people.map((s) => <li key={s.id}><IntroCard student={s} /></li>)}</ul>
      ) : <p className="py-10 text-center text-lg text-muted">Nobody teaches this yet. You could be the first.</p>}
      <div className="mt-12 text-center"><ButtonLink look="quiet" to={category ? `/market?category=${category}` : '/market'} className="border-brand! px-6! text-brand-text!">View all students</ButtonLink></div>
    </section>
  )
}

const REASONS = [
  { icon: GraduationCap, title: 'Learn from students', text: 'Every teacher here is at your university and remembers what it was like to start.' },
  { icon: Target, title: 'Matched by fit', text: 'Each pair gets a score out of 100 for skills, levels and free time, with the reasons.' },
  { icon: HandHeart, title: 'No money at all', text: 'You teach an hour and you learn an hour. There are no fees, prices or credits.' },
]
function Reasons() {
  return (
    <section className="bleed bg-sunken py-12 sm:py-16">
      <ul className="grid gap-10 sm:grid-cols-3">
        {REASONS.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Icon className="size-10 text-brand-text" strokeWidth={1.5} aria-hidden />
            <h2 className="mt-4 text-xl sm:text-2xl">{title}</h2>
            <p className="mt-2 max-w-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The newest five-star reviews, one per student. The reader moves between them with the dots. */
function Reviews() {
  const { db, student, skillName } = useApp()
  const [at, setAt] = useState(0)
  const best: Review[] = []
  for (const r of db.exchanges.flatMap((x) => x.reviews).sort((a, b) => b.at.localeCompare(a.at))) {
    if (r.rating === 5 && r.text && best.length < 4 && !best.some((b) => b.aboutId === r.aboutId)) best.push(r)
  }
  const review = best[at] ?? best[0]
  const teacher = review && student(review.aboutId)
  if (!review || !teacher) return null
  return (
    <section aria-label="Reviews">
      <div aria-live="polite" className="grid grid-cols-1 overflow-hidden rounded-xl border border-line lg:min-h-76 lg:grid-cols-2">
        <figure key={`quote-${at}`} className="flex animate-rise flex-col justify-center p-7 sm:p-12">
          <blockquote className="text-xl leading-relaxed text-muted italic sm:text-2xl">“{review.text}”</blockquote>
          <span role="img" aria-label={`${review.rating} out of 5 stars`} className="mt-6 flex gap-1">{Array.from({ length: review.rating }, (_, i) => <Star key={i} className="size-5 fill-teach text-teach" aria-hidden />)}</span>
          <figcaption className="mt-3 font-bold">{student(review.byId)?.name ?? 'A student'}</figcaption>
        </figure>
        <div className="flex flex-col bg-[#222426] text-white">
          <div className="flex flex-1 items-center gap-6 p-7 sm:p-10">
            <Avatar student={teacher} size={104} />
            <div>
              <p className="text-xl font-bold"><Link to={`/students/${teacher.id}`} className="hover:underline">{teacher.name}</Link></p>
              <p className="text-white/75">{teacher.department}, year {teacher.year}</p>
              <p className="mt-2 text-white/90">{teacher.bio}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/25 px-7 py-5 sm:px-10">
            <span className="text-white/75">Can teach:</span>
            {teacher.offers.map((o) => <span key={o.skillId} className="inline-flex items-center gap-2 font-semibold"><Tile skillId={o.skillId} className="size-8" />{skillName(o.skillId)}</span>)}
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        {best.map((r, i) => (
          <button key={r.aboutId} type="button" aria-label={`Review ${i + 1} of ${best.length}`} aria-current={i === at} onClick={() => setAt(i)} className="group grid size-9 place-items-center">
            <span className={`size-3.5 rounded-full border-2 border-muted transition ${i === at ? 'bg-muted' : 'group-hover:bg-line'}`} />
          </button>
        ))}
      </div>
    </section>
  )
}

/** A working swap. It runs the real matching engine on two choices, before anyone signs up. */
function SwapFinder() {
  const { db, skillName } = useApp()
  const navigate = useNavigate()
  const [teach, setTeach] = useState('graphic-design')
  const [learn, setLearn] = useState('python')

  const visitor: Student = {
    id: 'visitor', name: 'You', email: '', department: '', year: 1, bio: '', avatar: 0, joinedAt: '',
    offers: [{ skillId: teach, level: 2 }], wants: [{ skillId: learn, level: 1 }], availability: SLOTS.map((s) => s.id),
  }
  const matches = rankMatches(visitor, db.students)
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
              <Button onClick={() => navigate('/join', { state: { teach, learn } })}>{matches.length > 1 ? `Join to see all ${matches.length}` : 'Join with these skills'}<ArrowRight className="size-5" aria-hidden /></Button>
            </div>
          </div>
        ) : (
          <div className="flex w-full animate-rise flex-wrap items-center justify-between gap-5">
            <div><p className="text-xl font-bold">Nobody yet</p><p className="mt-1 max-w-prose text-lg text-muted">No one here teaches or wants these two. Try another pair, or be the first to add it.</p></div>
            <Button onClick={() => navigate('/join', { state: { teach, learn } })}>Join with these skills</Button>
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
