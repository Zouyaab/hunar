/** Small building blocks used on every screen. */
import {
  Award, BookOpen, Camera, Code, Crown, Dumbbell, Languages, Link2, Megaphone, Music, Palette, Sparkles, Star, Trophy, X, Zap, type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import type { Source } from '../ai/client'
import { LEVELS } from '../domain/catalog'
import { BADGES, type BadgeId } from '../domain/reputation'
import type { CategoryId, Level, SkillEntry, Student } from '../domain/types'
import { Tile } from './Tile'

export const CATEGORY_ICON: Record<CategoryId, LucideIcon> = {
  tech: Code, design: Palette, media: Camera, business: Megaphone, language: Languages, music: Music, academic: BookOpen, life: Dumbbell,
}

const BUTTON = {
  primary: 'bg-ink text-bg hover:opacity-90',
  quiet: 'bg-sunken text-ink hover:bg-line',
  danger: 'bg-alert-soft text-alert hover:opacity-85',
} as const
type Look = keyof typeof BUTTON
const buttonClass = (look: Look, extra = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition active:scale-[0.98] disabled:opacity-50 ${BUTTON[look]} ${extra}`

export function Button({ look = 'primary', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look }) {
  return <button type="button" {...props} className={buttonClass(look, className)} />
}
export function ButtonLink({ look = 'primary', className, ...props }: LinkProps & { look?: Look }) {
  return <Link {...props} className={buttonClass(look, className)} />
}

export const AVATARS = ['#8A4B08', '#00665C', '#8E1B4B', '#274C8F', '#4D6410', '#5B3A8C']
export function Avatar({ student, size = 44 }: { student: Pick<Student, 'name' | 'avatar'>; size?: number }) {
  const initials = student.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full font-display font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38, background: AVATARS[student.avatar % AVATARS.length] }}
    >
      {initials}
    </span>
  )
}

/** Marigold when someone teaches it, teal when someone wants to learn it. */
export function SkillTag({ name, skillId, level, kind, strong }: { name: string; skillId?: string; level?: Level; kind: 'teach' | 'learn'; strong?: boolean }) {
  const look = kind === 'teach' ? 'bg-teach-soft text-teach-ink' : 'bg-learn-soft text-learn-ink'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium ${look} ${strong ? 'ring-2 ring-current ring-inset' : ''}`}>
      {skillId && <Tile skillId={skillId} tone={kind} className="size-5 rounded-sm!" />}
      {name}
      {level && <LevelDots level={level} />}
    </span>
  )
}

export function SkillTags({ entries, kind, skillName, highlight = [] }: {
  entries: SkillEntry[]
  kind: 'teach' | 'learn'
  skillName: (id: string) => string
  highlight?: string[]
}) {
  if (!entries.length) return <p className="text-sm text-muted">Nothing added yet</p>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {entries.map((e) => (
        <li key={e.skillId}><SkillTag name={skillName(e.skillId)} skillId={e.skillId} level={e.level} kind={kind} strong={highlight.includes(e.skillId)} /></li>
      ))}
    </ul>
  )
}

function LevelDots({ level }: { level: Level }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={LEVELS[level]} title={LEVELS[level]}>
      {[1, 2, 3].map((n) => <span key={n} className={`size-1.5 rounded-full bg-current ${n > level ? 'opacity-25' : ''}`} />)}
    </span>
  )
}

export function Stars({ rating, count }: { rating: number | null; count?: number }) {
  if (rating === null) return <span className="text-sm text-muted">No reviews yet</span>
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      <Star className="size-4 fill-teach text-teach" aria-hidden />
      <span>{rating.toFixed(1)}<span className="sr-only"> out of 5</span></span>
      {count !== undefined && <span className="font-normal text-muted">({count})</span>}
    </span>
  )
}

const BADGE_ICON: Record<BadgeId, LucideIcon> = {
  'first-swap': Zap, mentor: Award, polyglot: Languages, 'chain-maker': Link2, 'top-rated': Crown, 'multi-talent': Trophy,
}
export function BadgeShelf({ earned }: { earned: BadgeId[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {(Object.keys(BADGES) as BadgeId[]).map((id) => {
        const Icon = BADGE_ICON[id]
        const has = earned.includes(id)
        return (
          <li key={id} className="flex items-start gap-2.5">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full ${has ? 'bg-teach-soft text-teach-ink' : 'bg-sunken text-muted'}`}><Icon className="size-4.5" aria-hidden /></span>
            <span className="text-sm leading-snug">
              <span className={`block font-semibold ${has ? '' : 'text-muted'}`}>{BADGES[id].name}{has && <span className="sr-only"> (earned)</span>}</span>
              <span className="text-muted">{has ? 'Earned' : BADGES[id].how}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function SourceNote({ source }: { source: Source }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted">
      <Sparkles className="size-4" aria-hidden />
      {source === 'ai' ? 'Written by Claude' : 'AI offline mode: built-in template'}
    </span>
  )
}

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-2.5">
      {Array.from({ length: lines }, (_, i) => <div key={i} className="h-4 rounded bg-line" style={{ width: `${95 - ((i * 17) % 40)}%` }} />)}
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
      <span aria-hidden className="mb-5 inline-flex gap-1"><Tile skillId="graphic-design" tone="teach" className="size-12" /><span className="size-12 rounded-md border-2 border-dashed border-muted/50" /></span>
      <h2 className="text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      {children}
      {error ? <span role="alert" className="mt-1.5 block text-sm font-medium text-alert">{error}</span> : hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  )
}

/** The native <dialog> gives us focus trapping and the Escape key for free. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-label={title}
      className="m-auto max-h-[92dvh] w-[min(38rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl bg-surface p-0 text-ink shadow-2xl"
    >
      <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-2xl">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-sunken"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-4xl tracking-[-0.035em] sm:text-5xl">{title}</h1>
        {children && <p className="mt-2 text-lg text-muted">{children}</p>}
      </div>
      {action}
    </div>
  )
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })
