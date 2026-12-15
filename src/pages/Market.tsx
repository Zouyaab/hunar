import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { CATEGORIES, LEVELS, SLOTS } from '../domain/catalog'
import { matchStudents } from '../domain/matching'
import { demandAndSupply } from '../domain/reputation'
import { searchStudents, type Filters } from '../domain/search'
import type { CategoryId, Level, SlotId, Student } from '../domain/types'
import { Button, CATEGORY_ICON, Empty, PageHead } from '../ui/kit'
import { StudentCard } from '../ui/StudentCard'
import { useApp, useTitle } from '../ui/useApp'

export function Market() {
  useTitle('Marketplace')
  const { db, me, skill, skills } = useApp()
  // Filters live in the address bar, so a search can be shared or bookmarked.
  const [params, setParams] = useSearchParams()
  const filters: Filters = {
    text: params.get('q') ?? '',
    category: (params.get('category') ?? '') as CategoryId | '',
    level: Number(params.get('level') ?? 0) as Level | 0,
    slot: (params.get('time') ?? '') as SlotId | '',
  }
  const view = params.get('view') === 'skills' ? 'skills' : 'students'
  const set = (changes: Record<string, string>) =>
    setParams((old) => {
      const next = new URLSearchParams(old)
      for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key)
      return next
    }, { replace: true })

  // Signed-in students see their best matches first.
  const fit = (s: Student) => (me && matchStudents(me, s)?.score) || 0
  const found = searchStudents(db.students.filter((s) => s.id !== me?.id), filters, skill).sort((a, b) => fit(b) - fit(a))
  const filtered = Boolean(filters.text || filters.category || filters.level || filters.slot)

  const text = filters.text.trim().toLowerCase()
  const counts = new Map(demandAndSupply(db.students).map((d) => [d.skillId, d]))
  const skillCards = skills
    .filter((s) => (!filters.category || s.category === filters.category) && s.name.toLowerCase().includes(text))
    .map((s) => ({ ...s, offered: counts.get(s.id)?.offered ?? 0, wanted: counts.get(s.id)?.wanted ?? 0 }))
    .filter((s) => s.offered + s.wanted > 0)
    .sort((a, b) => b.offered - a.offered || a.name.localeCompare(b.name))

  return (
    <>
      <PageHead title="Marketplace">Find a skill, or the student who can teach it.</PageHead>

      <div className="card mb-6 space-y-4 p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Search skills, students or departments" placeholder="Search skills, students or departments" className="control pl-11" value={filters.text} onChange={(e) => set({ q: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          {CATEGORIES.map(({ id, name }) => {
            const Icon = CATEGORY_ICON[id]
            const on = filters.category === id
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => set({ category: on ? '' : id })} className={`inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition ${on ? 'bg-ink text-bg' : 'bg-sunken hover:bg-line'}`}>
                <Icon className="size-4" aria-hidden /> {name}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg bg-sunken p-1" role="group" aria-label="Show">
            {(['students', 'skills'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => set({ view: v === 'skills' ? v : '' })} className={`min-h-9 rounded-md px-4 text-sm font-semibold capitalize ${view === v ? 'bg-surface shadow-sm' : 'text-muted'}`}>{v}</button>
            ))}
          </div>
          {view === 'students' && (
            <>
              <select aria-label="Teaching level" className="control w-auto!" value={filters.level} onChange={(e) => set({ level: e.target.value === '0' ? '' : e.target.value })}>
                <option value={0}>Any level</option>
                <option value={2}>{LEVELS[2]} or higher</option>
                <option value={3}>{LEVELS[3]} only</option>
              </select>
              <select aria-label="Availability" className="control w-auto!" value={filters.slot} onChange={(e) => set({ time: e.target.value })}>
                <option value="">Any time</option>
                {SLOTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </>
          )}
          {filtered && <Button look="quiet" onClick={() => set({ q: '', category: '', level: '', time: '' })}>Clear filters</Button>}
        </div>
      </div>

      <p className="mb-4 text-muted" aria-live="polite">{view === 'students' ? `${found.length} ${found.length === 1 ? 'student' : 'students'}` : `${skillCards.length} ${skillCards.length === 1 ? 'skill' : 'skills'}`}</p>

      {view === 'students' ? (
        found.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{found.map((s) => <StudentCard key={s.id} student={s} />)}</div>
        ) : (
          <Empty title="No students match these filters" action={<Button onClick={() => set({ q: '', category: '', level: '', time: '' })}>Clear filters</Button>}>Try a broader search, or add this skill to your wish list so others can see it.</Empty>
        )
      ) : skillCards.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skillCards.map((s) => {
            const Icon = CATEGORY_ICON[s.category]
            return (
              <button key={s.id} type="button" disabled={!s.offered} onClick={() => set({ view: '', q: s.name, category: '' })} className="card flex items-center gap-4 p-4 text-left transition enabled:hover:-translate-y-0.5 enabled:hover:shadow-md">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sunken"><Icon className="size-6" aria-hidden /></span>
                <span>
                  <span className="block font-display text-lg leading-tight font-bold">{s.name}</span>
                  <span className="text-sm text-muted">{s.offered ? `${s.offered} can teach` : 'Nobody teaches this yet'}, {s.wanted} want to learn</span>
                </span>
              </button>
            )
          })}
        </div>
      ) : (
        <Empty title="No skills match" action={<Button onClick={() => set({ q: '', category: '' })}>Clear filters</Button>}>Try another word or category.</Empty>
      )}
    </>
  )
}
