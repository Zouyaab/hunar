import { ArrowLeftRight, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { firstName } from '../ai/offline'
import { CATEGORIES } from '../domain/catalog'
import { awaits } from '../domain/exchange'
import { rankMatches } from '../domain/matching'
import { reputationOf } from '../domain/reputation'
import type { Student } from '../domain/types'
import { Avatar, ButtonLink } from '../ui/kit'
import { StudentCard } from '../ui/StudentCard'
import { Tile } from '../ui/Tile'
import { useApp, useTitle } from '../ui/useApp'
import { Landing } from './Landing'

/** The address "/" shows the landing page to visitors and this home page to students. */
export function Home() {
  const { me } = useApp()
  return me ? <MyHome key={me.id} me={me} /> : <Landing />
}

function MyHome({ me }: { me: Student }) {
  useTitle('Home')
  const { db, skill } = useApp()
  const others = db.students.filter((s) => s.id !== me.id && s.offers.length)
  const matches = rankMatches(me, others).map((m) => m.student)
  // The category of the first skill I want to learn.
  const category = CATEGORIES.find((c) => c.id === skill(me.wants[0]?.skillId ?? '')?.category) ?? CATEGORIES[0]
  const inCategory = others.filter((s) => s.offers.some((o) => skill(o.skillId)?.category === category.id))
  const rest = others.filter((s) => !matches.includes(s)).slice(0, 10)
  const praised = others.filter((s) => (reputationOf(s, db.exchanges).rating ?? 0) >= 4.5).slice(0, 5)

  return (
    <div className="space-y-10 pb-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_1fr] lg:gap-7">
        <div className="max-lg:order-last"><Welcome me={me} /></div>
        <Banner />
      </div>

      {matches.length > 0 && <Row boxed title="Best matches for you" to="/matches" people={matches} />}
      <Row title={<>Students who teach <span className="text-brand-text">{category.name}</span></>} to={`/market?category=${category.id}`} people={inCategory} />

      {rest.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl sm:text-2xl">Students you may like</h2>
          <Grid people={rest} />
        </section>
      )}

      {praised.length > 0 && (
        <section className="rounded-xl bg-sunken p-4 sm:p-6">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl">Rated highly by <span className="text-brand-text">other students</span></h2>
              <p className="mt-1 text-muted">An average of 4.5 stars or more from finished swaps.</p>
            </div>
            <Link to="/market" className="inline-flex min-h-11 shrink-0 items-center gap-1 font-semibold text-brand-text hover:underline">See all<ChevronRight className="size-4" aria-hidden /></Link>
          </div>
          <Grid people={praised} />
        </section>
      )}

      <section className="flex min-h-56 items-center justify-between gap-8 overflow-hidden rounded-xl bg-linear-to-r from-[#0b3b2e] to-[#0c7a3f] px-6 py-9 text-white sm:px-10">
        <div className="max-w-lg">
          <h2 className="text-2xl sm:text-3xl">No direct swap? Try a 3-way chain</h2>
          <p className="mt-2 text-lg">Hunar finds a third person who closes the loop, so all three of you teach one skill and learn one.</p>
          <Link to="/matches" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 font-semibold text-[#0b3b2e] hover:bg-white/90">See my matches<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div aria-hidden className="hidden shrink-0 pr-6 md:block"><Trio /></div>
      </section>
    </div>
  )
}

const Grid = ({ people }: { people: Student[] }) => (
  <ul className="grid grid-cols-1 gap-4 min-[30rem]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{people.map((s) => <li key={s.id}><StudentCard student={s} /></li>)}</ul>
)

/** The greeting beside the banner: what to do next. */
function Welcome({ me }: { me: Student }) {
  const { db } = useApp()
  const waiting = db.exchanges.filter((x) => awaits(x, me.id)).length
  return (
    <section className="flex h-full flex-col items-center justify-center rounded-xl border border-line bg-sunken px-6 py-8 text-center">
      <span className="mb-3"><Avatar student={me} size={56} /></span>
      <h1 className="text-xl">Hi {firstName(me)},</h1>
      <p className="mt-2 mb-5 text-muted">{waiting ? `${waiting} ${waiting === 1 ? 'request is' : 'requests are'} waiting for your answer.` : 'Get matched with a student who fits your skills.'}</p>
      {waiting ? <ButtonLink to="/exchanges">Answer now</ButtonLink> : <ButtonLink to="/matches">See my matches</ButtonLink>}
    </section>
  )
}

const WALL_ART = ['python', 'guitar', 'graphic-design', 'cooking', 'public-speaking', 'calculus']
const TRIO = [{ id: 'hamza', spot: '-top-6 left-1/2 -translate-x-1/2' }, { id: 'zara', spot: '-bottom-1 -left-4' }, { id: 'omar', spot: '-right-4 -bottom-1' }]

/** Three students in a loop. */
function Trio() {
  const { student } = useApp()
  return (
    <span className="relative mr-4 block size-48 rounded-full border-3 border-dashed border-white/60">
      {TRIO.map(({ id, spot }) => {
        const s = student(id)
        return s && <span key={id} className={`absolute rounded-full ring-5 ring-white/90 ${spot}`}><Avatar student={s} size={80} /></span>
      })}
    </span>
  )
}

/** Two messages. The reader moves between them; nothing slides away on its own. */
function Banner() {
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
      title: 'Every swap adds to the wall', text: 'Two skills taught, two tiles added. See what students have taught so far.', link: 'See the wall', to: '/community',
      art: <span className="grid grid-cols-3 gap-3">{WALL_ART.map((id) => <Tile key={id} skillId={id} className="size-20 drop-shadow-lg" />)}</span>,
    },
  ]
  const slide = slides[at]
  return (
    <section aria-label="About Hunar" className="relative flex min-h-80 overflow-hidden rounded-xl bg-linear-to-r from-[#0b3b2e] to-[#12735a] md:via-[#12735a] md:to-[#3fb997] text-white">
      <div key={at} aria-live="polite" className="flex flex-1 animate-rise items-center justify-between gap-8 px-6 pt-8 pb-18 sm:px-10">
        <div className="max-w-md">
          <h2 className="text-3xl font-extrabold sm:text-[2.6rem] sm:leading-[1.08]">{slide.title}</h2>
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

/** A row of cards that scrolls sideways, by touch, trackpad or the two arrows. */
function Row({ title, to, people, boxed }: { title: ReactNode; to: string; people: Student[]; boxed?: boolean }) {
  const list = useRef<HTMLUListElement>(null)
  const move = (direction: 1 | -1) => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' })
  }
  const arrow = 'grid size-11 place-items-center rounded-full border border-line bg-surface shadow-sm hover:shadow-md'
  return (
    <section className={boxed ? 'card p-4 sm:p-6' : ''}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl sm:text-2xl"><Link to={to} className="group">{title}<ArrowRight className="ml-2 inline size-5 transition group-hover:translate-x-1" aria-hidden /></Link></h2>
        {people.length > 4 && (
          <div className="hidden gap-2 sm:flex">
            <button type="button" aria-label="Scroll back" onClick={() => move(-1)} className={arrow}><ChevronLeft className="size-5" /></button>
            <button type="button" aria-label="Scroll forward" onClick={() => move(1)} className={arrow}><ChevronRight className="size-5" /></button>
          </div>
        )}
      </div>
      <ul ref={list} className="scroll-row -m-1 flex snap-x scroll-px-1 gap-4 p-1 pb-2">
        {people.map((s) => <li key={s.id} className="w-[min(15rem,74vw)] shrink-0 snap-start"><StudentCard student={s} /></li>)}
        {/* With only a few matches there is room for a hint on how to get more. */}
        {boxed && people.length < 4 && (
          <li className="flex min-w-60 flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-line p-6 text-center">
            <p className="text-lg font-bold">Want more matches?</p>
            <p className="mt-1 mb-4 max-w-64 text-muted">Each skill you add to your profile can open up new swaps.</p>
            <ButtonLink look="quiet" to="/profile">Add a skill</ButtonLink>
          </li>
        )}
      </ul>
    </section>
  )
}
