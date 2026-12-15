import { useSearchParams } from 'react-router-dom'
import { CATEGORIES, LEVELS, SLOTS } from '../domain/catalog'
import { matchStudents } from '../domain/matching'
import { demandAndSupply } from '../domain/reputation'
import { searchStudents, type Filters } from '../domain/search'
import type { CategoryId, Level, SlotId, Student } from '../domain/types'
import { Button, Empty, PageHead } from '../ui/kit'
import { StudentCard } from '../ui/StudentCard'
import { Tile } from '../ui/Tile'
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
  const category = CATEGORIES.find((c) => c.id === filters.category)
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
      <PageHead title={category?.name ?? 'Marketplace'}>{filters.text ? `Results for “${filters.text}”` : 'Find a skill, or the student who can teach it.'}</PageHead>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-muted/50 p-0.5" role="group" aria-label="Show">
          {(['students', 'skills'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => set({ view: v === 'skills' ? v : '' })} className={`min-h-10 rounded-[3px] px-4 font-semibold capitalize ${view === v ? 'bg-ink text-bg' : 'text-muted hover:text-ink'}`}>{v}</button>
          ))}
        </div>
        {view === 'students' && (
          <>
            <select aria-label="Teaching level" className="control min-h-11 w-auto! border-muted/50! font-semibold" value={filters.level} onChange={(e) => set({ level: e.target.value === '0' ? '' : e.target.value })}>
              <option value={0}>Any level</option>
              <option value={2}>{LEVELS[2]} or higher</option>
              <option value={3}>{LEVELS[3]} only</option>
            </select>
            <select aria-label="Availability" className="control min-h-11 w-auto! border-muted/50! font-semibold" value={filters.slot} onChange={(e) => set({ time: e.target.value })}>
              <option value="">Any time</option>
              {SLOTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </>
        )}
        {filtered && <button type="button" className="min-h-11 px-2 font-semibold text-brand-text hover:underline" onClick={() => set({ q: '', category: '', level: '', time: '' })}>Clear filters</button>}
        <p className="ml-auto text-muted" aria-live="polite">{view === 'students' ? `${found.length} ${found.length === 1 ? 'student' : 'students'}` : `${skillCards.length} ${skillCards.length === 1 ? 'skill' : 'skills'}`}</p>
      </div>

      {view === 'students' ? (
        found.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{found.map((s) => <StudentCard key={s.id} student={s} />)}</div>
        ) : (
          <Empty title="No students match these filters" action={<Button onClick={() => set({ q: '', category: '', level: '', time: '' })}>Clear filters</Button>}>Try a broader search, or add this skill to your wish list so others can see it.</Empty>
        )
      ) : skillCards.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skillCards.map((s) => (
              <button key={s.id} type="button" disabled={!s.offered} onClick={() => set({ view: '', q: s.name, category: '' })} className="card flex items-center gap-4 p-4 text-left transition enabled:hover:shadow-lg">
                <Tile skillId={s.id} className="size-16" />
                <span>
                  <span className="block font-display text-lg leading-tight font-bold">{s.name}</span>
                  <span className="text-sm text-muted">{s.offered ? `${s.offered} can teach` : 'Nobody teaches this yet'}, {s.wanted} want to learn</span>
                </span>
              </button>
          ))}
        </div>
      ) : (
        <Empty title="No skills match" action={<Button onClick={() => set({ q: '', category: '' })}>Clear filters</Button>}>Try another word or category.</Empty>
      )}
    </>
  )
}
