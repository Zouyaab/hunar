import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { suggestSkills, type Source } from '../ai/client'
import type { Suggestions } from '../ai/offline'
import { addSkill, isProfileReady, saveProfile } from '../data/services'
import { CATEGORIES, DEPARTMENTS, LEVELS, SLOTS } from '../domain/catalog'
import { skillGaps } from '../domain/suggestions'
import type { CategoryId, Level, SkillEntry, Student } from '../domain/types'
import { AVATARS, Avatar, Button, Field, PageHead, Skeleton, SkillTag, SourceNote } from '../ui/kit'
import { toast } from '../ui/toast'
import { useApp, useTitle } from '../ui/useApp'

type Errors = Partial<Record<'name' | 'department' | 'offers' | 'wants' | 'availability', string>>

export function EditProfile() {
  useTitle('Edit profile')
  const { me } = useApp()
  const navigate = useNavigate()
  // Skills picked on the landing page arrive here, so nobody has to choose them twice.
  const picked = useLocation().state as { from?: string; teach?: string; learn?: string } | null
  const [draft, setDraft] = useState<Student>(() => ({
    ...me!,
    offers: me!.offers.length || !picked?.teach ? me!.offers : [{ skillId: picked.teach, level: 2 }],
    wants: me!.wants.length || !picked?.learn ? me!.wants : [{ skillId: picked.learn, level: 1 }],
  }))
  const [errors, setErrors] = useState<Errors>({})
  const form = useRef<HTMLFormElement>(null)
  const set = (changes: Partial<Student>) => setDraft((d) => ({ ...d, ...changes }))
  const isNew = !isProfileReady(me!)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found: Errors = {}
    if (draft.name.trim().length < 2) found.name = 'Enter your name.'
    if (!draft.department) found.department = 'Choose your department.'
    if (!draft.offers.length) found.offers = 'Add at least one skill you can teach. Beginner level counts.'
    if (!draft.wants.length) found.wants = 'Add at least one skill you want to learn.'
    if (!draft.availability.length) found.availability = 'Choose at least one time.'
    setErrors(found)
    if (Object.keys(found).length) {
      toast('A few things are missing', 'bad')
      requestAnimationFrame(() => form.current?.querySelector('[role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      return
    }
    saveProfile({ ...draft, name: draft.name.trim(), bio: draft.bio.trim() })
    toast('Profile saved')
    navigate(picked?.from ?? (isNew ? '/matches' : `/students/${draft.id}`))
  }

  return (
    <>
      <PageHead title={isNew ? 'Set up your profile' : 'Edit profile'}>The more specific you are, the better your matches.</PageHead>
      <form ref={form} onSubmit={submit} noValidate className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="card space-y-5 p-5 sm:p-7">
            <h2 className="text-xl">About you</h2>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar student={{ ...draft, name: draft.name || '?' }} size={72} />
              <fieldset>
                <legend className="mb-1 font-semibold">Avatar colour</legend>
                <div className="flex">
                  {AVATARS.map((colour, i) => (
                    <button key={colour} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={draft.avatar === i} onClick={() => set({ avatar: i })} className="grid size-11 place-items-center rounded-full">
                      <span className={`size-7 rounded-full ring-offset-2 ring-offset-surface ${draft.avatar === i ? 'ring-2 ring-ink' : ''}`} style={{ background: colour }} />
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
            <Field label="Name" error={errors.name}><input className="control" maxLength={60} value={draft.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Department" error={errors.department}>
                <select className="control" value={draft.department} onChange={(e) => set({ department: e.target.value })}>
                  <option value="" disabled>Choose one</option>
                  {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Year">
                <select className="control" value={draft.year} onChange={(e) => set({ year: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
              </Field>
            </div>
            <Field label="Bio" hint={`${draft.bio.length} of 280`}><textarea className="control min-h-24" maxLength={280} value={draft.bio} onChange={(e) => set({ bio: e.target.value })} placeholder="What have you made? What do you want to make?" /></Field>
          </section>

          <SkillEditor kind="teach" title="Skills you can teach" entries={draft.offers} blocked={draft.wants} error={errors.offers} onChange={(offers) => set({ offers })} />
          <SkillEditor kind="learn" title="Skills you want to learn" entries={draft.wants} blocked={draft.offers} error={errors.wants} onChange={(wants) => set({ wants })} />

          <section className="card p-5 sm:p-7">
            <fieldset>
              <legend className="font-display text-xl font-bold">When are you free?</legend>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {SLOTS.map((s) => {
                  const on = draft.availability.includes(s.id)
                  return (
                    <label key={s.id} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 ${on ? 'border-ink bg-sunken' : 'border-line'}`}>
                      <input type="checkbox" className="size-4 accent-learn" checked={on} onChange={() => set({ availability: on ? draft.availability.filter((x) => x !== s.id) : [...draft.availability, s.id] })} />
                      {s.name}
                    </label>
                  )
                })}
              </div>
              {errors.availability && <p role="alert" className="mt-2 text-sm font-medium text-alert">{errors.availability}</p>}
            </fieldset>
          </section>
          <Button type="submit" className="w-full sm:w-auto">Save profile</Button>
        </div>
        <SkillCoach draft={draft} onAdd={(skillId) => set({ offers: [...draft.offers, { skillId, level: 1 }] })} />
      </form>
    </>
  )
}

function SkillEditor({ kind, title, entries, blocked, error, onChange }: {
  kind: 'teach' | 'learn'; title: string; entries: SkillEntry[]; blocked: SkillEntry[]; error?: string; onChange: (entries: SkillEntry[]) => void
}) {
  const { skills, skillName } = useApp()
  const [adding, setAdding] = useState(false)
  const [custom, setCustom] = useState('')
  const [category, setCategory] = useState<CategoryId>('tech')
  const used = new Set([...entries, ...blocked].map((e) => e.skillId))
  const add = (skillId: string) => !used.has(skillId) && onChange([...entries, { skillId, level: kind === 'teach' ? 2 : 1 }])
  const addCustom = () => {
    if (custom.trim().length < 2) return
    add(addSkill(custom, category).id)
    setCustom('')
    setAdding(false)
  }
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-xl">{title}</h2>
      <ul className="mt-4 space-y-2">
        {entries.map((e) => (
          <li key={e.skillId} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="w-full sm:w-auto sm:flex-1"><SkillTag name={skillName(e.skillId)} skillId={e.skillId} kind={kind} /></span>
            <select aria-label={`${kind === 'teach' ? 'Your level in' : 'Goal for'} ${skillName(e.skillId)}`} className="control flex-1 sm:w-44 sm:flex-none" value={e.level} onChange={(ev) => onChange(entries.map((x) => (x.skillId === e.skillId ? { ...x, level: Number(ev.target.value) as Level } : x)))}>
              {([1, 2, 3] as Level[]).map((l) => <option key={l} value={l}>{kind === 'learn' ? 'Goal: ' : ''}{LEVELS[l]}</option>)}
            </select>
            <button type="button" aria-label={`Remove ${skillName(e.skillId)}`} onClick={() => onChange(entries.filter((x) => x.skillId !== e.skillId))} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-alert"><Trash2 className="size-5" /></button>
          </li>
        ))}
      </ul>
      <select aria-label={`Add to ${title.toLowerCase()}`} className="control mt-3" value="" onChange={(e) => (e.target.value === 'custom' ? setAdding(true) : add(e.target.value))}>
        <option value="" disabled>Add a skill</option>
        <option value="custom">My skill is not listed</option>
        {CATEGORIES.map((c) => (
          <optgroup key={c.id} label={c.name}>{skills.filter((s) => s.category === c.id && !used.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
        ))}
      </select>
      {adding && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input autoFocus aria-label="Skill name" placeholder="Skill name" maxLength={40} className="control min-w-40 flex-1" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }} />
          <select aria-label="Category" className="control w-auto!" value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <Button look="quiet" onClick={addCustom} disabled={custom.trim().length < 2}>Add</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-medium text-alert">{error}</p>}
    </section>
  )
}

/** Finds which extra skill would unlock two-way swaps. The data picks the options; the AI explains them. */
function SkillCoach({ draft, onAdd }: { draft: Student; onAdd: (skillId: string) => void }) {
  const { db, skillName } = useApp()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<(Suggestions & { source: Source }) | null>(null)
  const run = async () => {
    setBusy(true)
    const { answer, source } = await suggestSkills(draft, skillGaps(draft, db.students), skillName)
    setResult({ ...answer, source })
    setBusy(false)
  }
  const taken = new Set([...draft.offers, ...draft.wants].map((s) => s.skillId))
  const ideas = result?.ideas.filter((i) => !taken.has(i.skillId)) ?? []
  return (
    <aside className="card space-y-4 p-5 lg:sticky lg:top-24">
      <h2 className="text-xl">Skill coach</h2>
      <p className="text-muted">See which extra skill would open up more two-way swaps for you.</p>
      <Button look="quiet" className="w-full" onClick={run} disabled={busy || !draft.wants.length}><Sparkles className="size-4" aria-hidden />{busy ? 'Looking' : result ? 'Check again' : 'Suggest skills'}</Button>
      {!draft.wants.length && <p className="text-sm text-muted">Add a skill you want to learn first.</p>}
      {busy ? <Skeleton lines={4} /> : result && (
        <div className="space-y-4">
          {ideas.length ? ideas.map((i) => (
            <div key={i.skillId}>
              <div className="flex items-center justify-between gap-2">
                <SkillTag name={skillName(i.skillId)} skillId={i.skillId} kind="teach" />
                <Button look="quiet" className="px-3!" aria-label={`Add ${skillName(i.skillId)}`} onClick={() => onAdd(i.skillId)}><Plus className="size-4" aria-hidden /> Add</Button>
              </div>
              <p className="mt-1.5 text-sm">{i.reason}</p>
            </div>
          )) : <p className="text-sm">You already cover what your possible teachers are looking for.</p>}
          <p className="border-t border-line pt-3 text-sm">{result.bioTip}</p>
          <SourceNote source={result.source} />
        </div>
      )}
    </aside>
  )
}
